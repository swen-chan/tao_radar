#!/usr/bin/env python3
"""
Bittensor Mainnet (finney) v2 Full-Network Subnet Health & Anti-Sybil Scanner.

Dynamically discovers all registered non-root subnets on Bittensor finney mainnet,
fetches live metagraphs concurrently (semaphore=5 across a 2-client pool with retries),
applies v2 anti-sybil, IP routing/clustering, hardware-oligopoly, and owner-dominance
rules, exports frontend-ready `subnets_v2_data.json`, and prints a concise summary.
"""

from __future__ import annotations

import asyncio
import json
import math
import sys
import time
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import bittensor as bt

INVALID_IPS = {"", "0.0.0.0", "::", "None", "null"}

FINNEY_CANDIDATES = [
    "finney",
    "wss://entrypoint-finney.opentensor.ai:443",
    "wss://lite.chain.opentensor.ai:443",
    "wss://bittensor-finney.api.onfinality.io/public-ws",
]

FALLBACK_ENDPOINTS = [
    "wss://lite.chain.opentensor.ai:443",
    "wss://bittensor-finney.api.onfinality.io/public-ws",
]


def extract_ip(axon: Optional[str]) -> Optional[str]:
    """Extract normalized IP (without port) from axon string like '1.2.3.4:8091' or '[::1]:8091'."""
    if not axon or not isinstance(axon, str):
        return None
    s = axon.strip()
    if not s:
        return None
    if s.startswith("["):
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


def clamp_int(val: float, low: int, high: int) -> int:
    return int(round(max(low, min(high, val))))


def analyze_subnet_v2(
    netuid: int,
    mg: Any,
    identity_names: dict[int, str],
) -> Optional[dict[str, Any]]:
    """Compute all v2 metrics, tags, dual-perspective ratings, and evidence for one subnet."""
    neurons = list(getattr(mg, "neurons", []) or [])
    active_neurons = [n for n in neurons if float(n.incentive) > 0.0]
    if not active_neurons:
        return None

    total_incentive = sum(float(n.incentive) for n in active_neurons)
    if total_incentive <= 0.0:
        return None

    onchain_name = (getattr(mg, "name", "") or "").strip()
    id_name = (identity_names.get(netuid) or "").strip()
    if not id_name and isinstance(getattr(mg, "identity", None), dict):
        raw_id_name = mg.identity.get("subnet_name")
        if isinstance(raw_id_name, str):
            id_name = raw_id_name.strip()
    name = onchain_name or id_name or f"SN{netuid}"
    symbol = (getattr(mg, "symbol", "") or "").strip()
    owner_coldkey = str(getattr(mg, "owner_coldkey", "") or "")
    block = int(getattr(mg, "block", 0) or 0)
    total_uids = len(neurons)

    # Liquidity (tao_in in TAO)
    raw = getattr(mg, "raw", {}) or {}
    tao_in_rao = raw.get("tao_in")
    tao_in = round(float(int(tao_in_rao)) / 1e9, 2) if tao_in_rao is not None else 0.0
    if tao_in > 50000.0:
        liquidity_tier = "Deep"
    elif tao_in >= 5000.0:
        liquidity_tier = "Medium"
    else:
        liquidity_tier = "Shallow"

    # Coldkey aggregation
    ck_incentive: dict[str, float] = defaultdict(float)
    ck_uids: dict[str, list[int]] = defaultdict(list)
    for n in active_neurons:
        ck = str(n.coldkey)
        ck_incentive[ck] += float(n.incentive)
        ck_uids[ck].append(int(n.uid))

    active_miners = len(active_neurons)
    unique_coldkeys = len(ck_incentive)
    raw_uids_per_ck = active_miners / unique_coldkeys
    uids_per_coldkey = round(raw_uids_per_ck, 2)
    max_uids_single_coldkey = max(len(uids) for uids in ck_uids.values())

    sorted_cks = sorted(ck_incentive.items(), key=lambda x: x[1], reverse=True)
    top1_coldkey_share = sorted_cks[0][1] / total_incentive
    top3_coldkey_share = sum(v for _, v in sorted_cks[:3]) / total_incentive

    sorted_neurons = sorted(active_neurons, key=lambda n: float(n.incentive), reverse=True)
    top5_miner_share = sum(float(n.incentive) for n in sorted_neurons[:5]) / total_incentive

    # HHI on 0-10000 scale
    hhi_coldkey = 10000.0 * sum((v / total_incentive) ** 2 for v in ck_incentive.values())

    # Owner capture (exact across ALL active miners)
    owner_incentive_share = ck_incentive.get(owner_coldkey, 0.0) / total_incentive
    owner_active_uids = len(ck_uids.get(owner_coldkey, []))
    is_owner_dominated = owner_incentive_share >= 0.4

    # Sybil Farm vs Hardware Oligopoly
    is_sybil_farm = (max_uids_single_coldkey >= 10) or (
        top3_coldkey_share > 0.5 and raw_uids_per_ck >= 1.5
    )
    is_hardware_oligopoly = (
        (active_miners <= 6)
        and (raw_uids_per_ck <= 1.2)
        and (not is_owner_dominated)
        and (not is_sybil_farm)
    )

    # IP architecture & conditional clustering
    valid_ips: list[str] = []
    ip_incentive: dict[str, float] = defaultdict(float)
    for n in active_neurons:
        ip = extract_ip(getattr(n, "axon", None))
        if ip is not None:
            valid_ips.append(ip)
            ip_incentive[ip] += float(n.incentive)

    valid_ip_miners = len(valid_ips)
    ip_counter = Counter(valid_ips)
    unique_valid_ips = len(ip_counter)
    max_ip_miner_count = ip_counter.most_common(1)[0][1] if ip_counter else 0

    if valid_ip_miners < 5:
        ip_routing_mode = "Offchain_Routing"
        valid_ip_uniqueness: Optional[float] = (
            round(unique_valid_ips / valid_ip_miners, 4) if valid_ip_miners > 0 else None
        )
        is_ip_cluster = False
    else:
        ip_routing_mode = "Onchain_Axon"
        raw_ip_uniq = unique_valid_ips / valid_ip_miners
        valid_ip_uniqueness = round(raw_ip_uniq, 4)
        is_ip_cluster = (raw_ip_uniq < 0.4) or (max_ip_miner_count >= 10)

    # Assemble tags
    tags: list[str] = []
    if is_sybil_farm:
        tags.append("Sybil_Farm")
    if is_ip_cluster:
        tags.append("IP_Cluster")
    if is_owner_dominated:
        tags.append("Owner_Dominated_Challenge_Needed")
    if is_hardware_oligopoly:
        tags.append("Hardware_Oligopoly")
    if ip_routing_mode == "Offchain_Routing":
        tags.append("Offchain_Routing")

    # dTAO Staker Risk Level (strict precedence)
    non_deep_single_monopoly = (liquidity_tier != "Deep") and (top1_coldkey_share > 0.8)
    if is_sybil_farm or is_ip_cluster:
        risk_level = "High Risk"
    elif is_owner_dominated:
        risk_level = "Challenge Needed"
    elif non_deep_single_monopoly:
        risk_level = "High Risk"
    elif (liquidity_tier == "Shallow") or is_hardware_oligopoly or (top3_coldkey_share > 0.5):
        risk_level = "Medium Risk"
    else:
        risk_level = "Healthy"

    # dTAO Health Score (0-100, monotonic & band-aligned with risk_level)
    if risk_level == "Healthy":
        # Band 80-100: reward low top3_coldkey_share, low HHI, deep tao_in, broad unique_coldkeys
        decentral_pts = max(0.0, (0.50 - top3_coldkey_share) / 0.50) * 10.0
        liq_pts = min(6.0, max(0.0, (math.log10(max(tao_in, 1.0)) - 3.7) * 3.5))
        breadth_pts = min(4.0, math.log10(max(unique_coldkeys, 1)) * 2.2)
        health_score = clamp_int(80.0 + decentral_pts + liq_pts + breadth_pts, 80, 100)
    elif risk_level == "Medium Risk":
        # Band 55-79
        base = 78.0
        if liquidity_tier == "Deep":
            base += 3.0
        elif liquidity_tier == "Shallow":
            base -= 9.0
        if is_hardware_oligopoly:
            base -= 6.0
        else:
            base -= min(18.0, max(0.0, (top3_coldkey_share - 0.50) * 32.0))
        base -= min(6.0, (hhi_coldkey / 10000.0) * 6.0)
        health_score = clamp_int(base, 55, 79)
    elif risk_level == "Challenge Needed":
        # Band 40-65: lower when owner takes 100%, slightly higher if deep pool / partial owner share
        base = 63.0 - max(0.0, (owner_incentive_share - 0.40) / 0.60) * 18.0
        if liquidity_tier == "Deep":
            base += 4.0
        elif liquidity_tier == "Shallow":
            base -= 5.0
        health_score = clamp_int(base, 40, 65)
    else:
        # High Risk: Band 0-45
        base = 42.0
        if is_sybil_farm:
            base -= 14.0 + min(10.0, max(0.0, (max_uids_single_coldkey - 10) * 0.25))
        if is_ip_cluster:
            base -= 12.0 + min(8.0, max(0.0, (max_ip_miner_count - 10) * 0.20))
        if non_deep_single_monopoly:
            base -= 14.0 + min(8.0, (top1_coldkey_share - 0.80) * 40.0)
        if is_owner_dominated:
            base -= 6.0
        if liquidity_tier == "Shallow":
            base -= 4.0
        health_score = clamp_int(base, 0, 45)

    # Miner Entry Perspective (grade + 0-100 score)
    if (owner_incentive_share >= 0.80) or (top3_coldkey_share >= 0.85) or (active_miners <= 4):
        miner_entry_grade = "Closed"
        m_score = 30.0 - (owner_incentive_share * 15.0) - (top3_coldkey_share * 15.0)
        miner_entry_score = clamp_int(m_score, 0, 35)
    elif (
        (top3_coldkey_share >= 0.45)
        or is_sybil_farm
        or is_ip_cluster
        or is_owner_dominated
        or (active_miners < 15)
    ):
        miner_entry_grade = "Competitive"
        m_score = 72.0 - max(0.0, (top3_coldkey_share - 0.30) * 35.0)
        if is_sybil_farm:
            m_score -= 10.0
        if is_ip_cluster:
            m_score -= 8.0
        if is_owner_dominated:
            m_score -= 10.0
        miner_entry_score = clamp_int(m_score, 36, 74)
    else:
        miner_entry_grade = "Open"
        m_score = (
            76.0
            + max(0.0, (0.45 - top3_coldkey_share) / 0.45) * 16.0
            + min(8.0, math.log10(max(unique_coldkeys, 1)) * 4.5)
        )
        miner_entry_score = clamp_int(m_score, 75, 100)

    # Evidence for frontend popup
    top_coldkeys_ev = [
        {
            "coldkey": ck,
            "uids_count": len(ck_uids[ck]),
            "incentive_share": round(val / total_incentive, 4),
            "is_owner": (ck == owner_coldkey),
            "sample_uids": sorted(ck_uids[ck])[:10],
        }
        for ck, val in sorted_cks[:3]
    ]

    clustered_ips_ev: list[dict[str, Any]] = []
    if valid_ip_miners >= 5:
        for ip, cnt in ip_counter.most_common(3):
            if is_ip_cluster or cnt >= 2:
                clustered_ips_ev.append(
                    {
                        "ip": ip,
                        "miner_count": cnt,
                        "miner_share": round(cnt / active_miners, 4),
                        "incentive_share": round(ip_incentive[ip] / total_incentive, 4),
                    }
                )

    return {
        "netuid": netuid,
        "name": name,
        "symbol": symbol,
        "owner_coldkey": owner_coldkey,
        "block": block,
        "total_uids": total_uids,
        "active_miners": active_miners,
        "unique_coldkeys": unique_coldkeys,
        "tao_in": tao_in,
        "liquidity_tier": liquidity_tier,
        "top1_coldkey_share": round(top1_coldkey_share, 4),
        "top3_coldkey_share": round(top3_coldkey_share, 4),
        "top5_miner_share": round(top5_miner_share, 4),
        "hhi_coldkey": round(hhi_coldkey, 1),
        "uids_per_coldkey": uids_per_coldkey,
        "max_uids_single_coldkey": max_uids_single_coldkey,
        "valid_ip_miners": valid_ip_miners,
        "unique_valid_ips": unique_valid_ips,
        "valid_ip_uniqueness": valid_ip_uniqueness,
        "max_ip_miner_count": max_ip_miner_count,
        "ip_routing_mode": ip_routing_mode,
        "owner_incentive_share": round(owner_incentive_share, 4),
        "owner_active_uids": owner_active_uids,
        "tags": tags,
        "health_score": health_score,
        "risk_level": risk_level,
        "miner_entry_score": miner_entry_score,
        "miner_entry_grade": miner_entry_grade,
        "top_evidence": {
            "top_coldkeys": top_coldkeys_ev,
            "clustered_ips": clustered_ips_ev,
        },
    }


async def create_client(preferred_endpoints: list[str]) -> bt.Client:
    last_err: Optional[Exception] = None
    for ep in preferred_endpoints:
        try:
            client = bt.Client(ep, fallback_endpoints=FALLBACK_ENDPOINTS)
            await asyncio.wait_for(client.connect(), timeout=25.0)
            return client
        except Exception as exc:
            last_err = exc
            print(f"[WARN] Endpoint {ep} failed: {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
            await asyncio.sleep(1.0)
    raise RuntimeError(f"Could not connect to any finney endpoint: {last_err}")


async def discover_netuids(client: bt.Client) -> tuple[list[int], dict[int, str]]:
    """Dynamically discover all registered non-root subnets and on-chain identity names."""
    identity_names: dict[int, str] = {}
    try:
        names = await asyncio.wait_for(client.read("subnet_names"), timeout=25.0)
        if isinstance(names, dict):
            identity_names = {int(k): str(v) for k, v in names.items() if v}
    except Exception as exc:
        print(f"[WARN] subnet_names read skipped: {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)

    try:
        infos = await asyncio.wait_for(client.subnets.all(), timeout=30.0)
        netuids = sorted(int(info.netuid) for info in infos if int(info.netuid) > 0)
        if netuids:
            print(f"Discovered {len(netuids)} registered non-root subnets (range SN{netuids[0]}–SN{netuids[-1]}).", flush=True)
            return netuids, identity_names
    except Exception as exc:
        print(f"[WARN] subnets.all() failed ({type(exc).__name__}: {exc}), falling back to 1..128", file=sys.stderr, flush=True)

    return list(range(1, 129)), identity_names


async def fetch_one_subnet(
    clients: list[bt.Client],
    netuid: int,
    identity_names: dict[int, str],
    idx: int,
    timeout_sec: float = 30.0,
    retries: int = 3,
) -> tuple[str, int, Optional[dict[str, Any]], Optional[str]]:
    """Returns (status, netuid, analyzed_dict_or_none, error_or_none)."""
    last_err: Optional[str] = None
    for attempt in range(retries):
        client = clients[(idx + attempt) % len(clients)]
        try:
            mg = await asyncio.wait_for(
                client.subnets.metagraph(netuid, commitments=False),
                timeout=timeout_sec,
            )
            if mg is None:
                return ("not_found", netuid, None, None)
            analyzed = analyze_subnet_v2(netuid, mg, identity_names)
            if analyzed is None:
                return ("inactive", netuid, None, None)
            return ("ok", netuid, analyzed, None)
        except asyncio.TimeoutError:
            last_err = f"Timeout after {timeout_sec}s"
        except Exception as exc:
            last_err = f"{type(exc).__name__}: {exc}"
        if attempt < retries - 1:
            await asyncio.sleep(1.5 * (attempt + 1))

    print(f"[ERR] SN{netuid} failed after {retries} attempts: {last_err}", file=sys.stderr, flush=True)
    return ("error", netuid, None, last_err)


def pct_dist(counts: Counter, keys: list[str], total: int) -> dict[str, dict[str, Any]]:
    return {
        k: {
            "count": int(counts.get(k, 0)),
            "pct": round((counts.get(k, 0) / total) * 100.0, 2) if total > 0 else 0.0,
        }
        for k in keys
    }


async def run_full_scan() -> dict[str, Any]:
    t0 = time.monotonic()
    print(f"Starting v2 full-network scan with bittensor=={bt.__version__}...", flush=True)

    # Create a 2-client pool for throughput and resilience
    c1 = await create_client(FINNEY_CANDIDATES)
    clients = [c1]
    try:
        c2 = await create_client(
            [
                "wss://lite.chain.opentensor.ai:443",
                "wss://entrypoint-finney.opentensor.ai:443",
                "wss://bittensor-finney.api.onfinality.io/public-ws",
            ]
        )
        clients.append(c2)
    except Exception as exc:
        print(f"[WARN] Second pooled client skipped ({exc}); continuing with 1 client.", file=sys.stderr, flush=True)

    try:
        head_block = int(await asyncio.wait_for(c1.block(), timeout=20.0))
        endpoints = [c.endpoint for c in clients]
        print(f"Connected ({len(clients)} clients: {endpoints}) | Head block: #{head_block}", flush=True)

        netuids, identity_names = await discover_netuids(c1)

        sem = asyncio.Semaphore(5)
        done_count = 0
        total_count = len(netuids)

        async def worker(i: int, nuid: int):
            nonlocal done_count
            async with sem:
                res = await fetch_one_subnet(clients, nuid, identity_names, i)
                done_count += 1
                if done_count % 20 == 0 or done_count == total_count:
                    print(f"Progress: {done_count}/{total_count} subnets processed ({time.monotonic() - t0:.1f}s)", flush=True)
                return res

        raw_results = await asyncio.gather(*(worker(i, nuid) for i, nuid in enumerate(netuids)))
    finally:
        for c in clients:
            try:
                await c.close()
            except Exception:
                pass

    active_subnets: list[dict[str, Any]] = []
    inactive_netuids: list[int] = []
    failed_netuids: list[int] = []

    for status, nuid, obj, _err in raw_results:
        if status == "ok" and obj is not None:
            active_subnets.append(obj)
        elif status == "inactive":
            inactive_netuids.append(nuid)
        elif status == "error":
            failed_netuids.append(nuid)

    active_subnets.sort(key=lambda x: x["netuid"])
    inactive_netuids.sort()
    failed_netuids.sort()

    total_active = len(active_subnets)
    risk_counts = Counter(s["risk_level"] for s in active_subnets)
    miner_counts = Counter(s["miner_entry_grade"] for s in active_subnets)
    arch_counts = Counter(s["ip_routing_mode"] for s in active_subnets)
    liq_counts = Counter(s["liquidity_tier"] for s in active_subnets)
    tag_counts = Counter(tag for s in active_subnets for tag in s["tags"])

    elapsed = round(time.monotonic() - t0, 2)
    payload = {
        "meta": {
            "version": "v2",
            "network": "finney",
            "endpoints": endpoints,
            "bittensor_version": bt.__version__,
            "head_block": head_block,
            "scanned_at_utc": datetime.now(timezone.utc).isoformat(),
            "elapsed_seconds": elapsed,
            "total_registered_subnets": len(netuids),
            "total_active_subnets": total_active,
            "inactive_zero_incentive_netuids": inactive_netuids,
            "failed_rpc_netuids": failed_netuids,
            "risk_distribution": pct_dist(
                risk_counts, ["Healthy", "Medium Risk", "Challenge Needed", "High Risk"], total_active
            ),
            "miner_entry_distribution": pct_dist(
                miner_counts, ["Open", "Competitive", "Closed"], total_active
            ),
            "architecture_distribution": pct_dist(
                arch_counts, ["Offchain_Routing", "Onchain_Axon"], total_active
            ),
            "liquidity_distribution": pct_dist(
                liq_counts, ["Deep", "Medium", "Shallow"], total_active
            ),
            "tag_counts": {
                k: int(tag_counts.get(k, 0))
                for k in [
                    "Sybil_Farm",
                    "IP_Cluster",
                    "Owner_Dominated_Challenge_Needed",
                    "Hardware_Oligopoly",
                    "Offchain_Routing",
                ]
            },
        },
        "subnets": active_subnets,
    }
    return payload


def print_summary(payload: dict[str, Any]) -> None:
    meta = payload["meta"]
    subnets = payload["subnets"]
    print("\n" + "=" * 96)
    print(
        f"v2 Scan Complete in {meta['elapsed_seconds']}s | Head Block #{meta['head_block']} | "
        f"Registered={meta['total_registered_subnets']} | Active={meta['total_active_subnets']} | "
        f"Inactive(0 inc)={len(meta['inactive_zero_incentive_netuids'])} | Failed={len(meta['failed_rpc_netuids'])}"
    )
    print("=" * 96)
    print("Risk Distribution:", json.dumps(meta["risk_distribution"], ensure_ascii=False))
    print("Miner Entry Dist :", json.dumps(meta["miner_entry_distribution"], ensure_ascii=False))
    print("Architecture Dist:", json.dumps(meta["architecture_distribution"], ensure_ascii=False))
    print("Tag Counts       :", json.dumps(meta["tag_counts"], ensure_ascii=False))

    # Red list (Top 5 Healthy)
    healthy = [s for s in subnets if s["risk_level"] == "Healthy"]
    healthy.sort(key=lambda s: (s["health_score"], s["tao_in"], -s["top3_coldkey_share"]), reverse=True)
    print("\n--- TOP 5 HEALTHY ---")
    for s in healthy[:10]:
        print(
            f"SN{s['netuid']:<3} {s['name']:<18} | score={s['health_score']:>3} | tao_in={s['tao_in']:>10,.1f} | "
            f"act/ck={s['active_miners']}/{s['unique_coldkeys']} | top3={s['top3_coldkey_share']*100:5.2f}% | "
            f"miner={s['miner_entry_grade']} | tags={s['tags']}"
        )

    # Black list (Top 5 worst Sybil / IP_Cluster)
    sybil_bad = [
        s for s in subnets
        if s["risk_level"] == "High Risk" and ("Sybil_Farm" in s["tags"] or "IP_Cluster" in s["tags"])
    ]
    sybil_bad.sort(
        key=lambda s: (
            ("Sybil_Farm" in s["tags"]) and ("IP_Cluster" in s["tags"]),
            s["max_uids_single_coldkey"] + s["max_ip_miner_count"],
            s["tao_in"],
        ),
        reverse=True,
    )
    print("\n--- TOP 10 WORST SYBIL / IP_CLUSTER ---")
    for s in sybil_bad[:10]:
        top_ck = s["top_evidence"]["top_coldkeys"][0] if s["top_evidence"]["top_coldkeys"] else {}
        top_ip = s["top_evidence"]["clustered_ips"][0] if s["top_evidence"]["clustered_ips"] else {}
        print(
            f"SN{s['netuid']:<3} {s['name']:<18} | score={s['health_score']:>2} | tao_in={s['tao_in']:>10,.1f} | "
            f"act/ck={s['active_miners']}/{s['unique_coldkeys']} (max_ck_uids={s['max_uids_single_coldkey']}) | "
            f"vip={s['valid_ip_miners']}/{s['unique_valid_ips']} (max_ip={s['max_ip_miner_count']}) | "
            f"top1_ck={top_ck.get('incentive_share', 0)*100:.1f}% | top_ip={top_ip.get('ip', '-')}({top_ip.get('miner_count', 0)}) | tags={s['tags']}"
        )

    # Disputed list (Top 5 Owner Dominated / Challenge Needed)
    disputed = [s for s in subnets if "Owner_Dominated_Challenge_Needed" in s["tags"]]
    disputed.sort(
        key=lambda s: (s["risk_level"] == "Challenge Needed", s["tao_in"], s["owner_incentive_share"]),
        reverse=True,
    )
    print("\n--- TOP 10 OWNER DOMINATED / CHALLENGE NEEDED ---")
    for s in disputed[:10]:
        print(
            f"SN{s['netuid']:<3} {s['name']:<18} | level={s['risk_level']:<16} | tao_in={s['tao_in']:>10,.1f} | "
            f"owner_share={s['owner_incentive_share']*100:6.2f}% (uids={s['owner_active_uids']}) | "
            f"act={s['active_miners']} | owner={s['owner_coldkey']}"
        )


def main() -> None:
    out_dir = Path(__file__).resolve().parent
    out_path = out_dir / "subnets_v2_data.json"
    frontend_data_path = out_dir / "taoradar" / "src" / "data" / "subnets_v2_data.json"
    payload = asyncio.run(run_full_scan())
    serialized = json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False)
    out_path.write_text(serialized, encoding="utf-8")
    if frontend_data_path.parent.exists():
        frontend_data_path.write_text(serialized, encoding="utf-8")
        print(f"Synced frontend data to: {frontend_data_path}", flush=True)
    print(f"\nSaved JSON to: {out_path} ({out_path.stat().st_size:,} bytes)", flush=True)
    print_summary(payload)


if __name__ == "__main__":
    main()
