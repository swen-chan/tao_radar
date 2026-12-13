<p align="center">
  <img src="./taoradar/public/favicon.svg" width="88" height="88" alt="TaoRadar Logo" />
</p>

<h1 align="center">TaoRadar</h1>

<p align="center">
  <strong>Bittensor On-Chain Subnet Risk, Anti-Sybil Telemetry &amp; Interactive Ecosystem Map</strong><br />
  Live Finney Mainnet Forensics · 137 Active Subnets · Deterministic Risk Classification &amp; Optimistic Challenge Flow
</p>

<p align="center">
  <a href="https://tao-radar.vercel.app/"><img src="https://img.shields.io/badge/Live_Demo-tao--radar.vercel.app-10B981?style=flat-square&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/Version-v0.1-161B24?style=flat-square" alt="Version v0.1" />
  <img src="https://img.shields.io/badge/Network-Bittensor_Finney-34D399?style=flat-square" alt="Bittensor Finney" />
  <img src="https://img.shields.io/badge/Subnets_Indexed-137-0F172A?style=flat-square" alt="137 Subnets" />
  <img src="https://img.shields.io/badge/Stack-Python_SDK_+_React_Vite_Tailwind-38BDF8?style=flat-square" alt="Tech Stack" />
</p>

---

## Why TaoRadar?

In the **dTAO** era, Bittensor has expanded to **137 active subnets** representing over **\$517M** in circulating market cap. Yet on-chain due diligence remains fragmented and opaque:
- Subnets appearing active with 200+ miners can hide **multi-UID sybil farms** operated by a handful of coldkeys, or dozens of miners clustered behind a single datacenter IP or dummy RFC test IP.
- Over **27%** of active subnets see **40%–100%** of miner incentives captured directly by `owner_coldkey`, making it difficult for stakers and miners to tell intentional **deflationary Burn** apart from unverified **self-harvesting**.
- Newcomers exploring Bittensor face raw NetUIDs and dense terminology (`MC`, `dTAO Pool`, `HHI`, `Coldkey`, `Offchain_Routing`) with no intuitive map of what each subnet actually builds.

**TaoRadar** connects directly to public Bittensor `finney` RPC nodes to fetch raw `metagraph`, `SubnetIdentitiesV3`, and AMM pool reserves—turning verifiable chain state into a live interactive ecosystem map and anti-sybil screening terminal with zero black-box scoring.

---

## Key Features

- **Interactive Live Ecosystem Map**
  - Groups all 137 active subnets into **9 AI service sectors + Other** (*Inference & LLM*, *Compute & Infra*, *Training & RL*, *Agents & Coding*, *DeFi & Trading*, *Science & Robotics*, *Media & Vision*, *Data & Search*, *Security & Privacy*) with animated value-chain flow lines.
  - **Two-Level Drill-Down**: Click any sector orb to explore its internal subnet network. Every bubble's area is strictly proportional to its real on-chain **Market Cap (MC)**—click any subnet bubble to jump straight to its official website.
- **Interactive Risk Overview Donut**
  - Visual breakdown of `Healthy`, `Medium Risk`, `Challenge Needed`, and `High Risk` across the entire mainnet, with clickable slices and legend rows synced directly to the screening table.
- **Multi-Dimensional Filtering & Dual Perspectives**
  - Seamlessly switch between **`dTAO Staker`** and **`Miner Access`** perspectives.
  - Combine filters across **Market Cap (MC)**, **Sector**, **Risk Level**, **dTAO Liquidity Tier**, **Miner Access**, **IP Routing Mode**, **Rule Flags**, and custom numeric thresholds (`Min MC`, `Min Pool τ`, `Max Top 3 %`, `Min Miners`).
- **Objective On-Chain Evidence Drawer & Optimistic Challenge Flow**
  - Click any subnet row to inspect raw on-chain telemetry: copyable Top Coldkey concentration bars, conditional Onchain Axon IP clustering (correctly treating modern `Offchain_Routing` subnets as neutral), verbatim `SubnetIdentitiesV3` descriptions, and direct Website / GitHub / Taostats links.
  - Includes an L2BEAT-inspired **`Initiate Optimistic Challenge`** workflow for `Challenge Needed` subnets specifying bond size, 72-hour challenge window, and verifiable Burn proof items.
- **Universal Plain-English Glossary Tooltips (`i`)**
  - Every metric card, table header, risk badge, access grade, and rule flag features hoverable plain-English explanations so anyone—from first-time users to validators—can interpret on-chain telemetry effortlessly.

---

## Finney Mainnet Empirical Snapshot (Block `#9711215`)

| Risk Level | Subnets | Share | Deterministic On-Chain Criteria |
| :--- | :---: | :---: | :--- |
| **🟢 Healthy** | **10** | **7.30%** | Pool ≥ 5,000 τ, Top 3 coldkeys ≤ 50%, no sybil farm, IP cluster, or heavy owner capture |
| **🟡 Medium Risk** | **30** | **21.90%** | Shallow pool (< 5,000 τ), hardware oligopoly (e.g., SN4 Targon), or deep-pool concentration > 50% |
| **🟠 Challenge Needed** | **37** | **27.01%** | `owner_coldkey` captures ≥ 40% of miner emissions—pending optimistic Burn proof verification |
| **🔴 High Risk** | **60** | **43.80%** | Triggers `Sybil_Farm` or `IP_Cluster`, or non-owner single-wallet monopoly > 80% in a non-deep pool |

> **Key Finding**: **86.13% (118/137)** of active subnets operate under `Offchain_Routing` (off-chain gateways, model hubs, or commitments with `< 5` valid on-chain Axon IPs). TaoRadar isolates IP clustering strictly to `Onchain_Axon` subnets (19 total), catching real anomalies such as **SN83 CliqueAI** (229 miners behind 7 coldkeys & 7 IPs), **SN33** (235 miners reporting RFC documentation IP `192.0.2.1`), and **SN5 Hone** (125 miners packed into 3 datacenter IPs).

---

## Architecture

```mermaid
flowchart LR
    A["Bittensor Finney Mainnet<br/>(Public Subtensor RPC)"] --> B["Python Telemetry Scanner<br/>subnet_health_scan_v2.py"]
    A --> C["On-Chain Identity & Reserves<br/>enrich_identities.py + enrich_marketcap.py"]
    B --> D["subnets_v2_data.json<br/>(137 Active Subnets Telemetry)"]
    C --> D
    D --> E["TaoRadar Web App<br/>React 19 + TypeScript + Vite + Tailwind v4"]
    E --> F["Vercel Native CI/CD<br/>https://tao-radar.vercel.app"]
```

---

## Quick Start

### 1. Run Frontend Locally

```bash
cd taoradar
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # TypeScript check + production bundle
```

### 2. Refresh On-Chain Finney Mainnet Data

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 1. Scan all active non-root subnets on Finney (auto-syncs to taoradar/src/data/)
python subnet_health_scan_v2.py

# 2. Enrich live on-chain SubnetIdentitiesV3 URLs, descriptions & sector tags
python enrich_identities.py

# 3. Compute live circulating Market Cap from SubnetAlphaIn/Out & TaoUsdPrice
python enrich_marketcap.py
```

### 3. Deploy via GitHub + Vercel CI/CD

Configure **Root Directory** to `taoradar` (Framework Preset: `Vite`) in Vercel. Every push to `main` automatically rebuilds and updates [tao-radar.vercel.app](https://tao-radar.vercel.app/):

```bash
git add . && git commit -m "chore: refresh finney mainnet telemetry" && git push
```

---

## Repository Structure

```text
TaoRadar/
├── subnet_health_scan_v2.py          # Async full-network Finney scanner & dual-perspective scorer
├── enrich_identities.py              # On-chain SubnetIdentitiesV3 URL/description & sector classifier
├── enrich_marketcap.py               # Live circulating Market Cap calculator (TAO & USD)
├── subnet_health_scan.py             # Initial 20-subnet benchmark screening script
├── subnets_v2_data.json              # Latest 137-subnet on-chain snapshot
├── bittensor_subnet_health_report.md # Initial 20-subnet forensic validation report
├── requirements.txt                  # Python dependencies (bittensor, numpy, pandas)
└── taoradar/                         # Static web frontend (Vercel Root Directory)
    ├── public/favicon.svg            # Tau-Sweep brand mark & favicon
    ├── vercel.json                   # Vercel SPA routing rules
    └── src/
        ├── App.tsx                   # State management & multi-dimensional AND/OR filter engine
        ├── components/
        │   ├── EcosystemMap.tsx      # Animated sector constellation & MC-proportioned drill-down map
        │   ├── RiskDonutChart.tsx    # Interactive risk distribution donut chart
        │   ├── FilterBar.tsx         # 1-click sector strip & multi-dimensional filter panel
        │   ├── SubnetTable.tsx       # 7-column radar table with outbound links & tooltips
        │   ├── EvidenceDrawer.tsx    # Slide-over objective on-chain evidence panel
        │   ├── ChallengeModal.tsx    # L2BEAT-style Optimistic Challenge simulation modal
        │   └── InfoTooltip.tsx       # Portal-based viewport-aware tooltip component
        ├── lib/
        │   ├── glossary.ts           # Plain-English dictionary for 34+ on-chain terms
        │   └── format.ts             # Formatting helpers & low-saturation visual tokens
        └── data/subnets_v2_data.json # Frontend static telemetry bundle
```

---

## Roadmap

- [x] **v0.1** — Full Finney mainnet scan (137 subnets), animated MC-proportioned Ecosystem Map, interactive Risk Donut, multi-dimensional filters, plain-English glossary tooltips, and automated Vercel CI/CD
- [ ] **v0.2** — Bittensor EVM Testnet (Chain ID `945`) challenge contract integration for on-chain tTAO-bonded Optimistic Challenges
- [ ] **v0.3** — Automated GitHub Actions multi-epoch snapshots with 7d/30d concentration drift charts and anomaly alerts
