<p align="center">
  <img src="./taoradar/public/favicon.svg" width="88" height="88" alt="TaoRadar Logo" />
</p>

<h1 align="center">TaoRadar</h1>

<p align="center">
  <strong>Bittensor 全网子网生态雷达与链上反女巫排雷终端</strong><br />
  直连 Bittensor Finney 主网实时取证 · 137 个活跃子网全景网络图 · 客观链上风控与乐观挑战核验
</p>

<p align="center">
  <a href="https://taoradar-three.vercel.app/"><img src="https://img.shields.io/badge/Live_Demo-taoradar--three.vercel.app-10B981?style=flat-square&logo=vercel&logoColor=white" alt="Live Demo" /></a>
  <img src="https://img.shields.io/badge/Version-v0.1-161B24?style=flat-square" alt="Version v0.1" />
  <img src="https://img.shields.io/badge/Network-Bittensor_Finney-34D399?style=flat-square" alt="Bittensor Finney" />
  <img src="https://img.shields.io/badge/Subnets_Indexed-137-0F172A?style=flat-square" alt="137 Subnets" />
  <img src="https://img.shields.io/badge/Stack-Python_SDK_+_React_Vite_Tailwind-38BDF8?style=flat-square" alt="Tech Stack" />
</p>

---

## 为什么做 TaoRadar？

随着 Bittensor 进入 **dTAO** 时代，主网已衍生出 **137 个活跃子网**（总流通市值超 **\$517M**）。但链上信息极度分散且充斥隐蔽风险：
- 许多表面拥有 200+ 矿工的“繁荣子网”，背后其实是**极少数冷钱包批量多开的女巫农场**，或是几十个矿工挤在同一个机房 IP / RFC 测试假 IP 上刷取排放；
- 超过 **27%** 的子网存在项目方冷钱包（`owner_coldkey`）直接吃掉 40%–100% 矿工排放的现象，普通质押者与矿工很难分清这是**官方通缩销毁（Burn）**还是**停摆自肥**；
- 新用户面对海量 NetUID 和晦涩指标（`HHI`、`dTAO Pool`、`Coldkey`、`Offchain_Routing`）无从下手，看不清每个子网到底提供什么 AI 服务。

**TaoRadar** 拒绝黑盒主观打分，直接从 Bittensor `finney` 公开节点拉取原始 `metagraph`、`SubnetIdentitiesV3` 与 AMM 池储备数据，用一套可复现、可验证的链上客观框架，把整个 Bittensor 生态透明地呈现在一张交互式雷达图与取证终端中。

---

## 核心特性

- **动态全网生态星图（Interactive Ecosystem Map）**
  - 按链上真实业务将 137 个子网归纳为 **9 大 AI 赛道 + Other**（Inference & LLM、Compute & Infra、Training & RL、Agents & Coding、DeFi & Trading、Science & Robotics、Media & Vision、Data & Search、Security & Privacy），动态呈现赛道间的 AI 产业链关联。
  - **两级下钻交互**：点击任意赛道进入内部子网网络，每个子网气泡面积与真实链上流通市值（**Market Cap**）成正比，点击子网气泡即可直跳官网/子网页。
- **交互式风险环形饼图（Risk Overview Donut）**
  - 一览全网 `Healthy` / `Medium Risk` / `Challenge Needed` / `High Risk` 四维分布，支持点击切片或图例双向联动筛选主表。
- **多维度组合筛选 & 双视角切换**
  - 支持 **`dTAO Staker`（质押避坑视角）** 与 **`Miner Access`（矿工入场视角）** 一键切换；
  - 支持 **Market Cap (MC)**、赛道、风险等级、流动性池深度、矿工准入、路由架构、规则标签及自定义数值阈值多维组合过滤（跨维度 AND · 同维度 OR）。
- **客观链上取证抽屉 + L2BEAT 风格乐观挑战**
  - 点击任意子网滑出原始链上证据面板：Coldkey 控号与激励占比进度条（支持一键复制）、Onchain Axon IP 扎堆明细（同时正确识别 `Offchain_Routing` 链下调度架构，避免误杀 Chutes/Affine 等现代子网）、`SubnetIdentitiesV3` 链上简介与官网/GitHub/Taostats 直链。
  - 针对 `Challenge Needed` 子网提供 **`Initiate Optimistic Challenge`** 交互流程，清晰展示保证金、72 小时挑战期与可验证 Burn 举证项。
- **全站新手友好悬浮术语百科（`i` Glossary Tooltips）**
  - 全站 30+ 专业名词（含 `MC`、`dTAO Pool`、`HHI Index`、`Top 3 Coldkey`、`Sybil_Farm`、`IP_Cluster`、`Offchain_Routing` 等）均配备防裁切悬浮中文解释，降低生态参与门槛。

---

## 主网实测全景快照（Finney Block `#9711215`）

| 风险评级 | 子网数量 | 全网占比 | 典型链上判定规则 |
| :--- | :---: | :---: | :--- |
| **🟢 Healthy** | **10** | **7.30%** | 池深 ≥ 5,000 τ、Top 3 冷钱包 ≤ 50%、无女巫/IP扎堆/Owner截留 |
| **🟡 Medium Risk** | **30** | **21.90%** | 浅池（< 5,000 τ）、高门槛硬件寡头（如 SN4 Targon），或深池高集中度 |
| **🟠 Challenge Needed** | **37** | **27.01%** | `owner_coldkey` 拿走 ≥ 40% 矿工激励，待乐观挑战核验 Burn 证明 |
| **🔴 High Risk** | **60** | **43.80%** | 触发 `Sybil_Farm` / `IP_Cluster` 或非深池单冷钱包独吞 > 80% |

> **关键发现**：全网 **86.13%（118/137）** 的子网已采用 `Offchain_Routing`（链下网关/仓库调度，无链上 Axon IP），因此 TaoRadar 仅对 `Onchain_Axon`（19 个）子网触发 IP 聚类检测，精准命中如 **SN83 CliqueAI**（229 矿工仅 7 钱包 7 IP）、**SN33**（235 矿工共用 RFC 测试假 IP `192.0.2.1`）、**SN5 Hone**（前 3 机房 IP 塞入 125 矿工）等真实异常。

---

## 系统架构

```mermaid
flowchart LR
    A["Bittensor Finney Mainnet<br/>(Public Subtensor RPC)"] --> B["Python Data Pipeline<br/>subnet_health_scan_v2.py"]
    A --> C["On-Chain Identity & Reserves<br/>enrich_identities.py + enrich_marketcap.py"]
    B --> D["subnets_v2_data.json<br/>(137 Active Subnets Telemetry)"]
    C --> D
    D --> E["TaoRadar Frontend<br/>React 19 + TypeScript + Vite + Tailwind v4"]
    E --> F["Vercel Native CI/CD<br/>(Root Directory: taoradar)"]
```

---

## 快速开始与数据刷新

### 1. 本地运行前端

```bash
cd taoradar
pnpm install
pnpm dev      # http://localhost:5173
pnpm build    # TypeScript 类型检查 + 生产构建
```

### 2. 重新拉取 Finney 主网最新链上数据

```bash
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# 1. 全网 137+ 子网反女巫/集中度/IP 扫描（自动同步至前端 data 目录）
python subnet_health_scan_v2.py

# 2. 拉取实时链上 AMM 池储备与 TAO 现货价，更新 Market Cap
python enrich_marketcap.py
```

### 3. 自动部署（GitHub + Vercel CI/CD）

本仓库已接入 Vercel 原生 CI/CD（**Root Directory** 设置为 `taoradar`，Framework Preset 为 `Vite`）。每次刷新数据或迭代界面后只需推送即可自动上线：

```bash
git add . && git commit -m "chore: refresh finney mainnet telemetry" && git push
```

---

## 仓库目录结构

```text
TaoRadar/
├── subnet_health_scan_v2.py          # v0.1 全网异步并发扫描与双视角评级引擎
├── enrich_identities.py              # SubnetIdentitiesV3 链上官网/简介提取与赛道分类
├── enrich_marketcap.py               # SubnetAlphaIn/Out + TaoUsdPrice 链上市值计算
├── subnet_health_scan.py             # 初版 20 子网对照验证脚本
├── subnets_v2_data.json              # 最新全网 137 子网链上快照数据
├── bittensor_subnet_health_report.md # 20 子网初测深度取证分析报告
├── requirements.txt                  # Python 依赖（bittensor, numpy, pandas）
└── taoradar/                         # 前端静态 Web 应用（Vercel Root Directory）
    ├── public/favicon.svg            # Tau-Sweep 品牌图标
    ├── vercel.json                   # Vercel SPA 路由配置
    └── src/
        ├── App.tsx                   # 主应用状态与多维 AND/OR 筛选引擎
        ├── components/
        │   ├── EcosystemMap.tsx      # 动态全网生态星图 & 赛道下钻 MC 气泡网络
        │   ├── RiskDonutChart.tsx    # 交互式风险环形饼图
        │   ├── FilterBar.tsx         # 1-Click 赛道条 & 多维条件筛选面板（含 MC）
        │   ├── SubnetTable.tsx       # 7 列子网雷达主表（直跳官网 + 术语悬浮）
        │   ├── EvidenceDrawer.tsx    # 右侧滑出式客观链上证据抽屉
        │   ├── ChallengeModal.tsx    # L2BEAT 风格乐观挑战交互弹窗
        │   └── InfoTooltip.tsx       # React Portal 防裁切悬浮解释组件
        ├── lib/
        │   ├── glossary.ts           # 全站 30+ 专业名词中文大白话词典
        │   └── format.ts             # 格式化与视觉 Token
        └── data/subnets_v2_data.json # 前端直接绑定的静态快照数据
```

---

## Roadmap

- [x] **v0.1**：直连 Finney 主网扫描全网 137 子网、动态生态网络图（MC 比例气泡）、风险环形饼图、多维条件筛选、全站专业名词 `i` 悬浮解释与 Vercel 自动 CI/CD
- [ ] **v0.2**：接入 **Bittensor EVM Testnet（Chain ID 945）** 极简挑战合约，支持 MetaMask 真实质押 tTAO 发起链上 Optimistic Challenge 并返回区块浏览器 Tx Hash
- [ ] **v0.3**：GitHub Actions 定时自动抓取主网多 Epoch 历史快照，支持 7 日/30 日集中度异动趋势曲线与 Webhook 排雷预警
