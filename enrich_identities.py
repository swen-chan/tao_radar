#!/usr/bin/env python3
"""
Enrich subnets_v2_data.json with real on-chain SubnetIdentitiesV3 metadata
(website_url, github_repo, taostats_url, description) and deterministic sector categories.
"""

from __future__ import annotations

import json
from collections import Counter
from pathlib import Path
from typing import Optional

CATEGORIES = [
    "Inference & LLM",
    "Training & RL",
    "Compute & Infra",
    "Agents & Coding",
    "DeFi & Trading",
    "Data & Search",
    "Media & Vision",
    "Security & Privacy",
    "Science & Robotics",
    "Unclassified",
]

# Explicit verified overrides for subnets whose on-chain description is brief/ambiguous
EXPLICIT_CATEGORY_MAP: dict[int, str] = {
    1: "Inference & LLM",       # Apex - general intelligence platform
    2: "Inference & LLM",       # DaniLabs - Distributed Accelerated Neural intelligence
    3: "Training & RL",         # Teutonic - Coordinated Learning
    4: "Compute & Infra",       # Targon - Compute Marketplace TVM
    5: "Training & RL",         # Hone - RLVR training data
    6: "DeFi & Trading",        # Numinous - forecasting protocol
    7: "DeFi & Trading",        # Tensorader - AI Trading Intelligence
    8: "DeFi & Trading",        # Vanta - liquidity & execution engine for prop firms/traders
    9: "Training & RL",         # iota - liquid training
    10: "Inference & LLM",      # Pareton - AI Inference
    11: "Training & RL",        # TrajectoryRL - Agentic RL
    12: "Compute & Infra",      # Horde - ComputeHorde / FactoryHorde
    13: "Data & Search",        # Data Universe - scraping social media data
    14: "Inference & LLM",      # Cacheon - optimized kernels for inference speed
    15: "Agents & Coding",      # ORO - AI commerce agents
    17: "Media & Vision",       # 404-GEN - 3D content generation
    18: "Science & Robotics",   # Zeus - weather forecasts
    19: "Compute & Infra",      # blockmachine - self-optimizing infrastructure
    20: "Media & Vision",       # Witness - video understanding
    21: "Data & Search",        # AdTAO - advertising impact prediction
    22: "Data & Search",        # Desearch - decentralized search engine
    23: "Training & RL",        # Trishool - AI alignment protocol
    24: "Compute & Infra",      # ms.computer - internet's computer
    25: "Security & Privacy",   # UR - Privacy Protocol
    26: "Agents & Coding",      # Pocket - Personal AI agents
    27: "Compute & Infra",      # Komms - decentralised communication layer
    28: "Inference & LLM",      # SayGM - access to Claude, GPT, Gemini
    29: "Inference & LLM",      # hotfloat - Inference optimization
    30: "Security & Privacy",   # Endure Network - risk intelligence
    31: "Data & Search",        # rec4ll - decentralized RAG & memory API
    32: "Security & Privacy",   # ItsAI - AI detection for texts
    34: "Inference & LLM",      # Yugos - decision models for inference
    35: "Data & Search",        # TTedu - teaching / tutoring
    36: "Compute & Infra",      # Weir - GPU compute marketplace
    37: "Training & RL",        # Aurelius - Decentralized Alignment
    38: "Training & RL",        # ChronoLLM - LLM training
    39: "DeFi & Trading",       # Kokoah - Hyperliquid trading
    40: "Inference & LLM",      # Ralph - model compression into GGUFs
    41: "DeFi & Trading",       # Almanac - Prediction market intelligence
    42: "Media & Vision",       # CADmind - Prompt to print 3D CAD
    44: "Media & Vision",       # Score - camera intelligence / computer vision
    45: "DeFi & Trading",       # AlphaRidge.ai - real-time market intelligence
    46: "Inference & LLM",      # Instant - Uncensored Inference
    48: "Compute & Infra",      # Quantum Compute
    49: "Science & Robotics",   # Nepher Robotics
    50: "DeFi & Trading",       # Synth - Predictive intelligence for financial markets
    51: "Compute & Infra",      # lium.io - GPU cloud
    53: "Inference & LLM",      # engy - Verified inference
    54: "Security & Privacy",   # Yanez - synthetic identities / humanhood detection
    55: "Science & Robotics",   # NIOME - genomic intelligence
    56: "Training & RL",        # Gradients - AutoML platform
    57: "Agents & Coding",      # Roa - AI agents
    58: "Science & Robotics",   # Attune - robot intelligence
    59: "Agents & Coding",      # agent-arena
    60: "Security & Privacy",   # Bitsec.ai - find and fix exploits
    61: "Security & Privacy",   # RedTeam - cybersecurity red teaming
    62: "Agents & Coding",      # Ridges - Software Engineering Agents
    63: "Security & Privacy",   # Enigma - security / breaking today
    64: "Inference & LLM",      # Chutes - Serverless Compute for AI inference
    65: "Inference & LLM",      # True Performance Network - model compression/optimization
    66: "Science & Robotics",   # conjectures - mathematical conjectures
    67: "Data & Search",        # Harnyx - Deep research
    68: "Science & Robotics",   # NOVA - drug discovery
    69: "Data & Search",        # Herald - Mainstream Media / PR
    70: "Inference & LLM",      # Fugal - LLM routers
    71: "Agents & Coding",      # Leadpoet - AI for sales teams
    72: "Agents & Coding",      # coldev - Collaborative development
    73: "Media & Vision",       # Elenost - evaluating visual AI
    74: "Agents & Coding",      # Gittensor - autonomous software development
    75: "Compute & Infra",      # Hippius - cloud storage & VMs
    76: "Agents & Coding",      # Ormas - Outcomes API for coding work
    77: "DeFi & Trading",       # Liquidity - Uniswap liquidity
    78: "Security & Privacy",   # Sentinel - Confidential MCP / Intel TDX enclaves
    79: "DeFi & Trading",       # MVTRX - SOTA Exchange for dTAO
    80: "Science & Robotics",   # OpenRoboto - robotics models & datasets
    81: "Training & RL",        # Reliquary - RL layer of Bittensor
    83: "Science & Robotics",   # CliqueAI - Maximum Clique Solver
    84: "Media & Vision",       # Soren - audio & music AI
    85: "Media & Vision",       # Vidaio - Video Processing AI
    87: "Agents & Coding",      # Provenonce - verified execution of agentic workflows
    88: "DeFi & Trading",       # Investing - Decentralized AUM
    89: "DeFi & Trading",       # InfiniteQuant - Trading signals
    90: "Compute & Infra",      # KubeTEE - Confidential Computing TEE K8s
    91: "DeFi & Trading",       # cascade - Time Series Foundation Models
    92: "Inference & LLM",      # REAX - Verified decision-model inference
    93: "Data & Search",        # Bitcast - Creators Economy
    94: "Training & RL",        # Cathedral - CPU sandboxes for RL
    95: "Inference & LLM",      # Actual - Heterogeneous inference network
    96: "Inference & LLM",      # Verathos - Verified AI inference and training
    97: "Inference & LLM",      # Ingot - Open models, cast small
    98: "Agents & Coding",      # NeverPlayAlone - AI Companions
    99: "Training & RL",        # Axonry - decentralized training
    100: "Science & Robotics",  # Cortex - autonomous research
    101: "Data & Search",       # Tag101 - social post tagging
    102: "Training & RL",       # ConnitoAI - train specialized expert modules
    103: "Inference & LLM",     # Terza Inference
    104: "DeFi & Trading",      # TAOstatus - Predictive Intelligence for Bittensor
    105: "Compute & Infra",     # Beam - Decentralized bandwidth
    106: "Compute & Infra",     # Nodexo - tokenized AI compute
    107: "Science & Robotics",  # Minos - Genomics
    108: "Compute & Infra",     # ChipForge - silicon design
    110: "Compute & Infra",     # Green Compute - Enterprise Inference Hardware
    111: "Science & Robotics",  # Claims - scientific literature graph
    112: "Science & Robotics",  # THOR - Open Source Robotics
    113: "Agents & Coding",     # Elo - browser built for AI agents
    114: "Agents & Coding",     # bitts.io - Agents
    115: "Media & Vision",      # MoirAI - AIGC Harness
    116: "Science & Robotics",  # Carbon - engineering physics simulations
    117: "Media & Vision",      # everyframe.studio - video/frame craft
    118: "Agents & Coding",     # Ditto - Open-Source Claude Cowork
    119: "Training & RL",       # CapabilityForge Next - training-data improvements
    120: "Training & RL",       # Affine - Reason Mining
    121: "Agents & Coding",     # sundae_bar - enterprise AI solutions
    122: "Compute & Infra",     # CookingTAO - Democratizing Bittensor Mining
    123: "DeFi & Trading",      # MANTIS - cooperative prediction
    125: "Training & RL",       # Refinery - pretraining algorithms
    126: "Media & Vision",      # Attelier - Generative Video Platform
    127: "Inference & LLM",     # Zils - Small fast decision models
    128: "Compute & Infra",     # ByteLeap - Cloud & Blockchain
    129: "Training & RL",       # Microtensor - fine-tune task-specific small models
    130: "Compute & Infra",     # Atlas - Dedicated-core CPU servers
    131: "Science & Robotics",  # Unidroid - robotics datasets / Physical AI
    132: "Inference & LLM",     # kitani - Uncensored language models
    133: "Inference & LLM",     # signet - AI translation
    135: "Compute & Infra",     # Layer 1 - physical layer / compute
    137: "Inference & LLM",     # Prexon AI - speculative decoding draft heads
}


def normalize_url(raw: str | None) -> Optional[str]:
    if not raw:
        return None
    s = raw.strip()
    if not s or " " in s or "." not in s:
        return None
    if s.startswith(("http://", "https://")):
        return s
    return f"https://{s}"


def classify_subnet(netuid: int, name: str, desc: str) -> str:
    if netuid in EXPLICIT_CATEGORY_MAP:
        return EXPLICIT_CATEGORY_MAP[netuid]
    text = f"{name} {desc}".lower()
    if not desc.strip() or "for subnet sale" in text:
        return "Unclassified"
    if any(k in text for k in ["robot", "genom", "drug", "physics", "weather", "scientific", "conjecture"]):
        return "Science & Robotics"
    if any(k in text for k in ["security", "exploit", "redteam", "privacy", "humanhood", "ai detection", "enclave", "confidential"]):
        return "Security & Privacy"
    if any(k in text for k in ["video", "audio", "music", "3d", "visual", "camera", "aigc", "cad"]):
        return "Media & Vision"
    if any(k in text for k in ["trading", "liquidity", "exchange", "aum", "prediction market", "financial", "quant", "forecast"]):
        return "DeFi & Trading"
    if any(k in text for k in ["agent", "software", "coding", "browser", "cowork", "sales"]):
        return "Agents & Coding"
    if any(k in text for k in ["gpu", "cpu", "compute", "storage", "bandwidth", "cloud", "k8s", "silicon", "hardware"]):
        return "Compute & Infra"
    if any(k in text for k in ["rl", "reinforcement", "training", "pretraining", "fine-tun", "automl", "alignment", "reason"]):
        return "Training & RL"
    if any(k in text for k in ["inference", "llm", "language model", "gguf", "speculative", "translation", "router"]):
        return "Inference & LLM"
    if any(k in text for k in ["scraping", "search", "rag", "tagging", "research", "media", "advertising"]):
        return "Data & Search"
    return "Unclassified"


def main() -> None:
    repo_dir = Path(__file__).resolve().parent
    ids_path = Path(
        "/Users/Zhuanz/.gemini/antigravity/brain/272e5739-aab9-4c3d-9a41-83b315134d65/scratch/subnet_identities.json"
    )
    identities = json.loads(ids_path.read_text(encoding="utf-8"))

    v2_path = repo_dir / "subnets_v2_data.json"
    frontend_path = repo_dir / "taoradar" / "src" / "data" / "subnets_v2_data.json"
    payload = json.loads(v2_path.read_text(encoding="utf-8"))

    cat_counts: Counter = Counter()
    with_website = 0

    for s in payload["subnets"]:
        nuid = int(s["netuid"])
        info = identities.get(str(nuid), {})
        website_url = normalize_url(info.get("subnet_url"))
        github_repo = normalize_url(info.get("github_repo"))
        taostats_url = f"https://taostats.io/subnets/{nuid}"
        desc = (info.get("description") or "").strip() or None
        category = classify_subnet(nuid, s.get("name", ""), desc or "")

        s["category"] = category
        s["website_url"] = website_url
        s["github_repo"] = github_repo
        s["taostats_url"] = taostats_url
        s["description"] = desc

        cat_counts[category] += 1
        if website_url:
            with_website += 1

    total = len(payload["subnets"])
    payload["meta"]["category_distribution"] = {
        cat: {
            "count": int(cat_counts.get(cat, 0)),
            "pct": round((cat_counts.get(cat, 0) / total) * 100.0, 2) if total else 0.0,
        }
        for cat in CATEGORIES
        if cat_counts.get(cat, 0) > 0
    }

    serialized = json.dumps(payload, indent=2, ensure_ascii=False, allow_nan=False)
    v2_path.write_text(serialized, encoding="utf-8")
    frontend_path.write_text(serialized, encoding="utf-8")

    print(f"Enriched {total} subnets ({with_website} with official website_url, {total} with taostats_url fallback).")
    for cat in CATEGORIES:
        if cat_counts[cat]:
            print(f"  {cat:<20}: {cat_counts[cat]:>3} ({cat_counts[cat]/total*100:5.1f}%)")


if __name__ == "__main__":
    main()
