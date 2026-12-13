# TaoRadar — Bittensor Subnet Risk & Anti-Sybil Telemetry

On-chain health, anti-sybil, IP clustering, and owner-dominance telemetry across all active Bittensor (`finney`) subnets, paired with a minimalist static web dashboard (`taoradar/`).

## Repository Structure

```text
TaoRadar/
├── subnet_health_scan_v2.py        # v2 full-network Bittensor finney scanner (SN1–SN137+)
├── subnet_health_scan.py           # v1 20-subnet benchmark prototype scanner
├── subnets_v2_data.json            # Latest on-chain scan output (auto-synced to frontend)
├── requirements.txt                # Python 3.12 dependencies (bittensor, numpy, pandas)
├── bittensor_subnet_health_report.md
└── taoradar/                       # React + TypeScript + Vite + Tailwind CSS v4 frontend
    ├── src/data/subnets_v2_data.json
    ├── vercel.json
    └── package.json
```

## Deploy to Vercel (GitHub CI/CD)

1. Push this repository to GitHub.
2. Open **Vercel Dashboard → Add New → Project** and import the GitHub repo.
3. Configure:
   - **Root Directory**: `taoradar`
   - **Framework Preset**: `Vite` (auto-detected)
   - **Build Command**: `pnpm build` (or default `vite build`)
   - **Output Directory**: `dist`
4. Click **Deploy**. Every subsequent `git push` automatically rebuilds and updates your live public URL.

## Local Development

### Frontend (`taoradar/`)
```bash
cd taoradar
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # TypeScript check + production build
```

### Refresh On-Chain Data (Bittensor `finney`)
Running `subnet_health_scan_v2.py` scans all registered non-root subnets on `finney` and updates both `./subnets_v2_data.json` and `./taoradar/src/data/subnets_v2_data.json`:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python subnet_health_scan_v2.py
```

Then commit and push to trigger an automatic Vercel deployment:
```bash
git add subnets_v2_data.json taoradar/src/data/subnets_v2_data.json
git commit -m "chore: refresh finney mainnet telemetry"
git push
```
