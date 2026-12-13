#!/usr/bin/env python3
"""
Bittensor Mainnet (finney) Subnet Health & Anti-Sybil Screening Script.

Connects directly to the public Bittensor finney mainnet (no API key required),
fetches live on-chain metagraphs for 20 target subnets (4 benchmark + 16 mid/long-tail),
computes anti-sybil / concentration / IP-diversity / oligopoly metrics + dTAO pool tao_in,
and outputs a sorted Markdown report plus detailed JSON/CSV forensic artifacts.
"""

from __future__ import annotations

import asyncio
import json
import sys
import time
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import bittensor as bt
import numpy as np
import pandas as pd

# Target subnets: 4 benchmark subnets + 16 mid/long-tail sampled subnets
BENCHMARK_SUBNETS: dict[int, str] = {
    4: "Targon",
    19: "Nineteen",
    64: "Chutes",
    51: "lium.io",
}

SAMPLE_NETUIDS: list[int] = [
    10, 15, 25, 32, 38, 45, 52, 60,
    71, 80, 88, 95, 107, 110, 114, 120,
]

ALL_NETUIDS: list[int] = list(BENCHMARK_SUBNETS.keys()) + SAMPLE_NETUIDS

INVALID_IPS = {"", "0.0.0.0", "::", "None", "null"}


def extract_ip(axon: Optional[str]) -> Optional[str]:
    """Extract normalized IP (without port) from axon string like '1.2.3.4:8091' or '[::1]:8091'."""
    if not axon or not isinstance(axon, str):
        return None
    s = axon.strip()
    if not s:
        return None
    if s.startswith("["):
        # IPv6 format: [addr]:port
        end = s.find("]")
        ip = s[1:end] if end != -1 else s
    elif ":" in s:
        ip = s.rsplit(":", 1)[0]
    else:
        ip = s
    ip = ip.strip()
    if ip in INVALID_IPS:
        return None
    return ip


def classify_risks(
    active_miners: int,
    top3_coldkey_pct: float,
    unique_ip_rate_pct: float,
    top5_miner_pct: float,
) -> list[str]:
    """Apply risk tagging rules defined in the screening spec."""
    if active_miners == 0:
        return ["⚠️ 无活跃矿工"]

    flags: list[str] = []
    if top3_coldkey_pct > 50.0:
        flags.append("高女巫集中")
    if unique_ip_rate_pct < 40.0:
        flags.append("IP扎堆/空壳")
    if top5_miner_pct > 70.0:
        flags.append("寡头垄断")
    if not flags:
        flags.append("✅ 相对健康")
    return flags


def analyze_metagraph(netuid: int, mg: Any) -> dict[str, Any]:
    """Compute all 4 core metrics (+ dTAO tao_in & forensic evidence) from a Metagraph object."""
    group = "标杆对照组" if netuid in BENCHMARK_SUBNETS else "中长尾抽样"
    onchain_name = getattr(mg, "name", "") or ""
    label_name = BENCHMARK_SUBNETS.get(netuid) or onchain_name or f"SN{netuid}"
    block = int(getattr(mg, "block", 0) or 0)
    owner_coldkey = str(getattr(mg, "owner_coldkey", "") or "")

    # Extract dTAO pool tao_in (in TAO) from mg.raw if available
    raw = getattr(mg, "raw", {}) or {}
    tao_in_rao = raw.get("tao_in")
    tao_in: Optional[float] = None
    if tao_in_rao is not None:
        try:
            tao_in = float(int(tao_in_rao)) / 1e9
        except Exception:
            tao_in = None

    neurons = list(getattr(mg, "neurons", []) or [])
    total_uids = len(neurons)

    # Filter Active Miners: incentive > 0
    active_neurons = [n for n in neurons if float(n.incentive) > 0.0]
    active_count = len(active_neurons)

    if active_count == 0:
        flags = classify_risks(0, 0.0, 0.0, 0.0)
        return {
            "netuid": netuid,
            "name": label_name,
            "onchain_name": onchain_name,
            "group": group,
            "block": block,
            "total_uids": total_uids,
            "active_miners": 0,
            "top3_coldkey_pct": 0.0,
            "unique_ip_rate_pct": 0.0,
            "top5_miner_pct": 0.0,
            "tao_in": tao_in,
            "risk_flags": flags,
            "risk_str": " / ".join(flags),
            "status": "ok",
            "error": None,
            "forensics": {
                "owner_coldkey": owner_coldkey,
                "valid_ip_miners": 0,
                "invalid_ip_miners": 0,
                "unique_valid_ips": 0,
                "top_coldkeys": [],
                "top_ips": [],
                "top_miners": [],
            },
        }

    incentives = np.array([float(n.incentive) for n in active_neurons], dtype=np.float64)
    total_incentive = float(np.sum(incentives))

    # 1. Top 3 Coldkey Concentration (anti-sybil)
    ck_incentive: dict[str, float] = defaultdict(float)
    ck_uids: dict[str, list[int]] = defaultdict(list)
    for n in active_neurons:
        ck_incentive[n.coldkey] += float(n.incentive)
        ck_uids[n.coldkey].append(int(n.uid))

    sorted_cks = sorted(ck_incentive.items(), key=lambda x: x[1], reverse=True)
    top3_ck_sum = sum(val for _, val in sorted_cks[:3])
    top3_coldkey_pct = (top3_ck_sum / total_incentive) * 100.0 if total_incentive > 0 else 0.0

    # 2. Unique IP Rate (anti-cluster / hollow node)
    valid_ips: list[str] = []
    ip_to_uids: dict[str, list[int]] = defaultdict(list)
    ip_incentive: dict[str, float] = defaultdict(float)
    invalid_ip_miners = 0

    for n in active_neurons:
        ip = extract_ip(getattr(n, "axon", None))
        if ip is None:
            invalid_ip_miners += 1
        else:
            valid_ips.append(ip)
            ip_to_uids[ip].append(int(n.uid))
            ip_incentive[ip] += float(n.incentive)

    unique_valid_ips = len(set(valid_ips))
    unique_ip_rate_pct = (unique_valid_ips / active_count) * 100.0

    # 3. Top 5 Miner Oligopoly Share
    sorted_neurons = sorted(active_neurons, key=lambda n: float(n.incentive), reverse=True)
    top5_sum = sum(float(n.incentive) for n in sorted_neurons[:5])
    top5_miner_pct = (top5_sum / total_incentive) * 100.0 if total_incentive > 0 else 0.0

    flags = classify_risks(
        active_miners=active_count,
        top3_coldkey_pct=top3_coldkey_pct,
        unique_ip_rate_pct=unique_ip_rate_pct,
        top5_miner_pct=top5_miner_pct,
    )

    # Forensic details for anomaly deep-dive
    top_coldkeys = [
        {
            "coldkey": ck,
            "is_subnet_owner": (ck == owner_coldkey),
            "miner_count": len(ck_uids[ck]),
            "incentive_pct": round((val / total_incentive) * 100.0, 2),
            "uids_sample": ck_uids[ck][:10],
        }
        for ck, val in sorted_cks[:5]
    ]

    ip_counter = Counter(valid_ips)
    top_ips = [
        {
            "ip": ip,
            "miner_count": cnt,
            "miner_share_pct": round((cnt / active_count) * 100.0, 2),
            "incentive_pct": round((ip_incentive[ip] / total_incentive) * 100.0, 2),
        }
        for ip, cnt in ip_counter.most_common(5)
    ]

    top_miners = [
        {
            "uid": int(n.uid),
            "coldkey": n.coldkey,
            "ip": extract_ip(getattr(n, "axon", None)) or "0.0.0.0/None",
            "incentive_pct": round((float(n.incentive) / total_incentive) * 100.0, 2),
        }
        for n in sorted_neurons[:5]
    ]

    return {
        "netuid": netuid,
        "name": label_name,
        "onchain_name": onchain_name,
        "group": group,
        "block": block,
        "total_uids": total_uids,
        "active_miners": active_count,
        "top3_coldkey_pct": round(top3_coldkey_pct, 2),
        "unique_ip_rate_pct": round(unique_ip_rate_pct, 2),
        "top5_miner_pct": round(top5_miner_pct, 2),
        "tao_in": round(tao_in, 2) if tao_in is not None else None,
        "risk_flags": flags,
        "risk_str": " / ".join(flags),
        "status": "ok",
        "error": None,
        "forensics": {
            "owner_coldkey": owner_coldkey,
            "total_coldkeys": len(sorted_cks),
            "valid_ip_miners": len(valid_ips),
            "invalid_ip_miners": invalid_ip_miners,
            "unique_valid_ips": unique_valid_ips,
            "top_coldkeys": top_coldkeys,
            "top_ips": top_ips,
            "top_miners": top_miners,
        },
    }


async def fetch_single_subnet(
    client: bt.Client,
    netuid: int,
    timeout_sec: float = 35.0,
    retries: int = 2,
) -> dict[str, Any]:
    """Fetch and analyze a single subnet with timeout and retry fault tolerance."""
    last_err: Optional[str] = None
    for attempt in range(1, retries + 1):
        t0 = time.monotonic()
        try:
            mg = await asyncio.wait_for(
                client.subnets.metagraph(netuid, commitments=False),
                timeout=timeout_sec,
            )
            elapsed = time.monotonic() - t0
            if mg is None:
                return {
                    "netuid": netuid,
                    "name": BENCHMARK_SUBNETS.get(netuid, f"SN{netuid}"),
                    "onchain_name": "",
                    "group": "标杆对照组" if netuid in BENCHMARK_SUBNETS else "中长尾抽样",
                    "block": 0,
                    "total_uids": 0,
                    "active_miners": 0,
                    "top3_coldkey_pct": np.nan,
                    "unique_ip_rate_pct": np.nan,
                    "top5_miner_pct": np.nan,
                    "tao_in": None,
                    "risk_flags": ["子网不存在"],
                    "risk_str": "子网不存在",
                    "status": "not_found",
                    "error": "Metagraph returned None",
                    "forensics": {},
                }
            res = analyze_metagraph(netuid, mg)
            print(
                f"[OK] SN{netuid:<3d} ({res['name']:<16s}) | active={res['active_miners']:<4d} "
                f"| top3_ck={res['top3_coldkey_pct']:6.2f}% | uniq_ip={res['unique_ip_rate_pct']:6.2f}% "
                f"| top5_uid={res['top5_miner_pct']:6.2f}% | tao_in={str(res['tao_in']):>10s} "
                f"| {res['risk_str']} ({elapsed:.1f}s)",
                flush=True,
            )
            return res
        except asyncio.TimeoutError:
            last_err = f"RPC timeout after {timeout_sec}s (attempt {attempt}/{retries})"
            print(f"[WARN] SN{netuid}: {last_err}", file=sys.stderr, flush=True)
        except Exception as exc:
            last_err = f"{type(exc).__name__}: {exc}"
            print(f"[WARN] SN{netuid} attempt {attempt}/{retries} failed: {last_err}", file=sys.stderr, flush=True)
        await asyncio.sleep(1.5)

    return {
        "netuid": netuid,
        "name": BENCHMARK_SUBNETS.get(netuid, f"SN{netuid}"),
        "onchain_name": "",
        "group": "标杆对照组" if netuid in BENCHMARK_SUBNETS else "中长尾抽样",
        "block": 0,
        "total_uids": 0,
        "active_miners": 0,
        "top3_coldkey_pct": np.nan,
        "unique_ip_rate_pct": np.nan,
        "top5_miner_pct": np.nan,
        "tao_in": None,
        "risk_flags": ["RPC失败"],
        "risk_str": f"RPC失败: {last_err}",
        "status": "error",
        "error": last_err,
        "forensics": {},
    }


FINNEY_ENDPOINTS = [
    "finney",
    "wss://entrypoint-finney.opentensor.ai:443",
    "wss://lite.chain.opentensor.ai:443",
    "wss://bittensor-finney.api.onfinality.io/public-ws",
]


async def connect_finney() -> bt.Client:
    """Connect to Bittensor finney mainnet with endpoint fallbacks and retries."""
    fallbacks = [
        "wss://lite.chain.opentensor.ai:443",
        "wss://bittensor-finney.api.onfinality.io/public-ws",
    ]
    last_err: Optional[Exception] = None
    for ep in FINNEY_ENDPOINTS:
        try:
            print(f"Trying endpoint: {ep} ...", flush=True)
            client = bt.Client(ep, fallback_endpoints=fallbacks)
            await client.connect()
            return client
        except Exception as exc:
            last_err = exc
            print(f"[WARN] Failed to connect to {ep}: {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
            await asyncio.sleep(1.0)
    raise RuntimeError(f"All finney endpoints failed. Last error: {last_err}")


async def run_scan() -> list[dict[str, Any]]:
    """Connect to finney mainnet and scan all 20 target subnets."""
    print(f"Connecting to Bittensor mainnet (finney) with bittensor=={bt.__version__}...", flush=True)
    client = await connect_finney()
    try:
        head_block = await asyncio.wait_for(client.block(), timeout=20.0)
        print(f"Connected to {client.endpoint} | Current head block: {head_block}\n", flush=True)

        # Fetch with polite concurrency=2 to avoid public RPC rate limits / proxy resets
        sem = asyncio.Semaphore(2)

        async def bounded_fetch(nuid: int) -> dict[str, Any]:
            async with sem:
                return await fetch_single_subnet(client, nuid)

        results = await asyncio.gather(*(bounded_fetch(nuid) for nuid in ALL_NETUIDS))
        return list(results)
    finally:
        await client.close()


def main() -> None:
    out_dir = Path(__file__).resolve().parent
    t_start = time.monotonic()
    results = asyncio.run(run_scan())
    elapsed_total = time.monotonic() - t_start

    # Sort descending by Top 3 Coldkey Concentration (NaNs at bottom)
    df = pd.DataFrame(results)
    df_sorted = df.sort_values(
        by=["top3_coldkey_pct", "top5_miner_pct"],
        ascending=[False, False],
        na_position="last",
    ).reset_index(drop=True)

    # Save CSV and full JSON artifacts
    csv_cols = [
        "netuid", "name", "onchain_name", "group", "block", "total_uids",
        "active_miners", "top3_coldkey_pct", "unique_ip_rate_pct",
        "top5_miner_pct", "tao_in", "risk_str", "status", "error",
    ]
    csv_path = out_dir / "subnet_health_results.csv"
    json_path = out_dir / "subnet_health_results.json"

    df_sorted[csv_cols].to_csv(csv_path, index=False)

    # Order JSON records identically to df_sorted
    order_map = {int(r["netuid"]): idx for idx, r in df_sorted.iterrows()}
    results_sorted = sorted(results, key=lambda r: order_map[int(r["netuid"])])

    payload = {
        "scanned_at_utc": datetime.now(timezone.utc).isoformat(),
        "bittensor_version": bt.__version__,
        "elapsed_seconds": round(elapsed_total, 2),
        "subnets": results_sorted,
    }
    json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False), encoding="utf-8")

    # Print Markdown Summary Table
    print("\n" + "=" * 100)
    print(f"Scan finished in {elapsed_total:.1f}s | Saved CSV: {csv_path} | JSON: {json_path}")
    print("=" * 100 + "\n")

    print("| 子网 | 名称 | 分组 | 活跃矿工数 | Top3 冷钱包集中度 | 独立 IP 率 | Top5 矿工占比 | dTAO 池深度 (TAO) | 风险标记 |")
    print("| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |")
    for _, row in df_sorted.iterrows():
        sn = f"SN{int(row['netuid'])}"
        name = row["name"]
        if row["onchain_name"] and row["onchain_name"].lower() != str(name).lower():
            name = f"{name} ({row['onchain_name']})"
        if row["status"] != "ok":
            print(f"| {sn} | {name} | {row['group']} | - | - | - | - | - | {row['risk_str']} |")
            continue
        tao_str = f"{row['tao_in']:,.1f} τ" if pd.notna(row["tao_in"]) else "N/A"
        print(
            f"| {sn} | {name} | {row['group']} | {int(row['active_miners'])} "
            f"| {row['top3_coldkey_pct']:.2f}% | {row['unique_ip_rate_pct']:.2f}% "
            f"| {row['top5_miner_pct']:.2f}% | {tao_str} | {row['risk_str']} |"
        )


if __name__ == "__main__":
    main()
