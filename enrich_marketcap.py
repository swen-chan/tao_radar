#!/usr/bin/env python3
"""
Fetch real on-chain Bittensor dTAO pool reserves (SubnetTAO, SubnetAlphaIn, SubnetAlphaOut)
and TAO/USD price to compute exact circulating Market Cap (in TAO and USD) for all 137 subnets,
and enrich both root subnets_v2_data.json and taoradar/src/data/subnets_v2_data.json.
"""

from __future__ import annotations

import asyncio
import json
import urllib.request
from collections import Counter
from pathlib import Path

import bittensor as bt
from bittensor._generated import storage as st


def fetch_tao_usd_http() -> float | None:
    """Fallback public spot TAO/USD price from CoinGecko or Binance."""
    urls = [
        ("https://api.binance.com/api/v3/ticker/price?symbol=TAOUSDT", lambda d: float(d["price"])),
        ("https://api.coingecko.com/api/v3/simple/price?ids=bittensor&vs_currencies=usd", lambda d: float(d["bittensor"]["usd"])),
    ]
    for url, parser in urls:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "TaoRadar/2.0"})
            with urllib.request.urlopen(req, timeout=10) as resp:
                data = json.loads(resp.read().decode("utf-8"))
                price = parser(data)
                if 1.0 < price < 100000.0:
                    return price
        except Exception:
            continue
    return None


def decode_price_value(raw) -> float | None:
    if raw is None:
        return None
    if isinstance(raw, (int, float)):
        v = float(raw)
        # Handle rao/fixed-point scales if present
        if v > 1e12:
            return v / 1e18
        if v > 1e6:
            return v / 1e9
        if 1.0 < v < 100000.0:
            return v
    if isinstance(raw, dict):
        for k in ("bits", "price", "value"):
            if k in raw:
                return decode_price_value(raw[k])
    return None


async def fetch_onchain_mc():
    c = bt.Client(
        "finney",
        fallback_endpoints=[
            "wss://lite.chain.opentensor.ai:443",
            "wss://bittensor-finney.api.onfinality.io/public-ws",
        ],
    )
    await c.connect()
    try:
        tao_rows, ain_rows, aout_rows, oracle_raw = await asyncio.gather(
            c.query_map(st.SubtensorModule.SubnetTAO),
            c.query_map(st.SubtensorModule.SubnetAlphaIn),
            c.query_map(st.SubtensorModule.SubnetAlphaOut),
            c.query(st.SubtensorModule.TaoUsdPrice),
        )
        tao_map = {int(k): int(v or 0) / 1e9 for k, v in tao_rows}
        ain_map = {int(k): int(v or 0) / 1e9 for k, v in ain_rows}
        aout_map = {int(k): int(v or 0) / 1e9 for k, v in aout_rows}
        print("Raw on-chain TaoUsdPrice:", oracle_raw)
        return tao_map, ain_map, aout_map, oracle_raw
    finally:
        await c.close()


def classify_mc_tier(mc_usd: float) -> str:
    if mc_usd >= 50_000_000:
        return "Mega"
    if mc_usd >= 10_000_000:
        return "Large"
    if mc_usd >= 2_000_000:
        return "Mid"
    return "Small"


def main() -> None:
    repo_dir = Path(__file__).resolve().parent
    v2_path = repo_dir / "subnets_v2_data.json"
    frontend_path = repo_dir / "taoradar" / "src" / "data" / "subnets_v2_data.json"

    tao_map, ain_map, aout_map, oracle_raw = asyncio.run(fetch_onchain_mc())
    tao_usd = fetch_tao_usd_http()
    if tao_usd is None:
        tao_usd = decode_price_value(oracle_raw)
    if tao_usd is None:
        raise RuntimeError("Could not retrieve TAO/USD price from HTTP or on-chain oracle.")

    print(f"Using live TAO/USD spot price: ${tao_usd:.2f}")

    payload = json.loads(v2_path.read_text(encoding="utf-8"))
    tier_counts: Counter = Counter()
    total_mc_tao = 0.0
    total_mc_usd = 0.0

    for s in payload["subnets"]:
        nuid = int(s["netuid"])
        tao_in = tao_map.get(nuid, float(s.get("tao_in") or 0.0))
        alpha_in = ain_map.get(nuid, 0.0)
        alpha_out = aout_map.get(nuid, 0.0)

        alpha_price_tao = (tao_in / alpha_in) if alpha_in > 0 else 0.0
        mc_tao = alpha_out * alpha_price_tao
        mc_usd = mc_tao * tao_usd
        mc_tier = classify_mc_tier(mc_usd)

        s["alpha_in"] = round(alpha_in, 2)
        s["alpha_out"] = round(alpha_out, 2)
        s["alpha_price_tao"] = round(alpha_price_tao, 6)
        s["market_cap_tao"] = round(mc_tao, 2)
        s["market_cap_usd"] = round(mc_usd, 2)
        s["mc_tier"] = mc_tier

        tier_counts[mc_tier] += 1
        total_mc_tao += mc_tao
        total_mc_usd += mc_usd

    total = len(payload["subnets"])
    payload["meta"]["tao_usd_price"] = round(tao_usd, 2)
    payload["meta"]["total_market_cap_tao"] = round(total_mc_tao, 2)
    payload["meta"]["total_market_cap_usd"] = round(total_mc_usd, 2)
    payload["meta"]["mc_distribution"] = {
        t: {
            "count": int(tier_counts.get(t, 0)),
            "pct": round((tier_counts.get(t, 0) / total) * 100.0, 2) if total else 0.0,
        }
        for t in ["Mega", "Large", "Mid", "Small"]
    }

    serialized = json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False)
    v2_path.write_text(serialized, encoding="utf-8")
    frontend_path.write_text(serialized, encoding="utf-8")

    top10 = sorted(payload["subnets"], key=lambda x: x["market_cap_usd"], reverse=True)[:10]
    print(f"\nTotal Ecosystem Circulating MC: {total_mc_tao:,.1f} τ (${total_mc_usd/1e6:,.2f}M)")
    print("MC Tiers:", dict(tier_counts))
    print("\nTop 10 Subnets by Market Cap:")
    for s in top10:
        print(
            f"  SN{s['netuid']:<3} {s['name']:<18} | MC={s['market_cap_tao']:>11,.1f} τ (${s['market_cap_usd']/1e6:>6.2f}M) "
            f"| tier={s['mc_tier']:<5} | price={s['alpha_price_tao']:.5f} τ | pool={s['tao_in']:,.1f} τ"
        )


if __name__ == "__main__":
    main()
