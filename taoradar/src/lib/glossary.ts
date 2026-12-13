export interface GlossaryEntry {
  title: string;
  body: string;
  benchmark?: string;
}

export const GLOSSARY: Record<string, GlossaryEntry> = {
  MC: {
    title: 'Market Cap (MC)',
    body: 'Circulating subnet Alpha supply (alpha_out) multiplied by the live dTAO pool spot price, denominated in USD or TAO. Reflects the market valuation of the subnet.',
    benchmark: 'Mega ≥ $50M · Large $10M–$50M · Mid $2M–$10M · Small < $2M',
  },
  dTAO_Pool: {
    title: 'dTAO Pool (Liquidity Depth · tao_in)',
    body: 'Real TAO locked inside the subnet AMM liquidity pool. Deeper pools mean lower slippage on large stakes/exits and stronger resistance to price manipulation.',
    benchmark: 'Deep > 50,000 τ · Medium 5,000–50,000 τ · Shallow < 5,000 τ',
  },
  Health_Score: {
    title: 'Health Score (0–100)',
    body: 'Objective staker-perspective score combining decentralization (Top 3 & HHI), anti-sybil controls, IP independence, owner capture, and liquidity depth.',
    benchmark: 'Healthy 80–100 · Medium 55–79 · Challenge 40–65 · High Risk 0–45',
  },
  Miner_Score: {
    title: 'Miner Entry Score (0–100)',
    body: 'Measures how accessible the subnet is for new independent miners to join and earn meaningful incentives without being crowded out by oligopolies or owner burn.',
    benchmark: 'Open 75–100 · Competitive 36–74 · Closed 0–35',
  },
  HHI_Index: {
    title: 'HHI Index (Herfindahl–Hirschman Index)',
    body: 'Standard economic measure of market concentration, computed as the sum of squared coldkey incentive shares (0–10,000). Lower values mean healthier decentralization.',
    benchmark: '< 1,500 Competitive · 1,500–2,500 Moderate · > 2,500 Concentrated · 10,000 Monopoly',
  },
  Top3_Coldkey: {
    title: 'Top 3 Coldkey Share',
    body: 'Combined share of total miner incentives captured by the top 3 owner wallets (coldkeys). Grouping by coldkey exposes multi-UID sybil farms hidden behind many miner slots.',
    benchmark: '≤ 50% Decentralized · > 50% Concentrated or Sybil Risk',
  },
  Owner_Share: {
    title: 'Owner Share (Subnet Owner Capture)',
    body: 'Percentage of total miner incentives flowing directly to the subnet owner_coldkey. May represent intentional deflationary alpha burning or unverified self-harvesting.',
    benchmark: '≥ 40% triggers Challenge Needed for optimistic burn-proof verification',
  },
  Routing_Mode: {
    title: 'Routing Mode (Miner Network Architecture)',
    body: 'Distinguishes whether miners publish public server IPs on-chain (Onchain_Axon) or coordinate via off-chain gateways, model hubs, or commitments (Offchain_Routing, neutral).',
  },
  Coldkeys: {
    title: 'Unique Coldkeys',
    body: 'Count of distinct owner wallets behind all active incentivized miners. One coldkey can operate many miner UIDs; far more miners than coldkeys indicates multi-accounting.',
  },
  UIDs_Per_Coldkey: {
    title: 'UIDs / Coldkey (Multi-Account Ratio)',
    body: 'Active miners divided by unique coldkeys. 1.00× means strict one-wallet-one-miner participation; higher ratios indicate multi-slot farming by the same entities.',
    benchmark: '≥ 1.50× with Top 3 > 50% triggers Sybil_Farm flag',
  },
  Max_UIDs_CK: {
    title: 'Max UIDs / Coldkey',
    body: 'Maximum number of active miner UIDs controlled simultaneously by a single coldkey on this subnet.',
    benchmark: '≥ 10 active UIDs under one coldkey triggers Sybil_Farm',
  },
  Miners_Coldkeys: {
    title: 'Miners / Coldkeys',
    body: 'Active incentivized miner UIDs (incentive > 0) vs. unique coldkeys behind them. A wide gap between the two numbers signals heavy multi-account farming.',
  },
  Access: {
    title: 'Miner Access Grade',
    body: 'Evaluates entry competitiveness for external miners: Open (fair decentralized entry), Competitive (tight slots or higher barrier), or Closed (captured by owner/oligopoly).',
  },
  Open: {
    title: 'Open Access',
    body: 'Healthy miner count (≥ 15), balanced incentives (Top 3 < 45%), and no sybil/IP-cluster/owner capture flags. External miners have a fair competitive path.',
  },
  Competitive: {
    title: 'Competitive Access',
    body: 'Active external competition exists, but higher concentration, fewer winning slots, or elevated technical barriers make entry more demanding.',
  },
  Closed: {
    title: 'Closed Access',
    body: 'Owner share ≥ 80%, Top 3 coldkeys ≥ 85%, or ≤ 4 active miners. Practically zero accessible emission headroom for new external miners.',
  },
  Risk: {
    title: 'Risk Level (dTAO Staker Rating)',
    body: 'Deterministic 4-tier on-chain risk classification: Healthy (green), Medium Risk (yellow), Challenge Needed (orange), and High Risk (red).',
  },
  Healthy: {
    title: 'Healthy',
    body: 'Liquidity ≥ 5,000 τ, Top 3 coldkeys ≤ 50%, no sybil farm, no IP cluster, and no heavy owner capture.',
  },
  'Medium Risk': {
    title: 'Medium Risk',
    body: 'No hard sybil/IP-cluster evidence, but exhibits shallow liquidity (< 5,000 τ), hardware oligopoly (≤ 6 distinct high-compute nodes), or Top 3 concentration > 50%.',
  },
  'Challenge Needed': {
    title: 'Challenge Needed',
    body: 'Subnet owner_coldkey captures ≥ 40% of miner emissions. Placed in optimistic challenge status until on-chain Burn proofs distinguish deflationary burning from self-dealing.',
  },
  'High Risk': {
    title: 'High Risk',
    body: 'Hard on-chain anomaly detected: heavy multi-UID sybil farming (Sybil_Farm), datacenter/fake IP clustering (IP_Cluster), or non-owner single-wallet monopoly > 80% in a non-deep pool.',
  },
  Flags: {
    title: 'Rule Flags',
    body: 'Objective on-chain structural tags triggered deterministically from raw metagraph telemetry—zero manual or subjective overrides.',
  },
  Sybil_Farm: {
    title: 'Sybil_Farm',
    body: 'A single coldkey controls ≥ 10 active miner UIDs, or Top 3 coldkeys capture > 50% while averaging ≥ 1.5× UIDs per coldkey.',
  },
  IP_Cluster: {
    title: 'IP_Cluster',
    body: 'Among subnets with ≥ 5 valid on-chain Axon IPs, unique IP ratio is < 40% or a single IP hosts ≥ 10 active miners (indicating datacenter clustering or dummy IPs).',
  },
  Owner_Dominated_Challenge_Needed: {
    title: 'Owner_Dominated',
    body: 'The subnet owner_coldkey directly captures ≥ 40% of active miner incentives, requiring optimistic burn-proof verification.',
  },
  Hardware_Oligopoly: {
    title: 'Hardware_Oligopoly',
    body: '≤ 6 active miners with near 1:1 unique coldkeys and no owner capture—typically high-barrier compute nodes rather than sybil farming (neutral tag).',
  },
  Offchain_Routing: {
    title: 'Offchain_Routing',
    body: 'Fewer than 5 active miners broadcast on-chain Axon IPs. Modern Bittensor subnets often coordinate via off-chain APIs, model hubs, or commitments—treated as neutral, not penalized.',
  },
  Onchain_Axon: {
    title: 'Onchain_Axon',
    body: 'At least 5 active miners serve valid public Axon IPs on-chain, enabling objective IP uniqueness and clustering verification.',
  },
  IP_Uniqueness: {
    title: 'IP Uniqueness',
    body: 'Unique valid IPs divided by miners serving valid IPs. 100% means every miner runs on a distinct public IP; below 40% triggers IP_Cluster.',
  },
  Max_IP_Count: {
    title: 'Max Miners / IP',
    body: 'Highest number of active miners sharing the exact same IP address. ≥ 10 miners on one IP triggers the IP_Cluster flag.',
  },
  dTAO_Staker: {
    title: 'dTAO Staker Perspective',
    body: 'Prioritizes Market Cap, dTAO liquidity depth, and risk ratings to help stakers avoid sybil sell pressure and shallow-pool traps.',
  },
  Miner_Access: {
    title: 'Miner Access Perspective',
    body: 'Ranks subnets by miner entry score so Open, decentralized subnets appear first for prospective miners.',
  },
  Finney_Mainnet: {
    title: 'Finney Mainnet',
    body: 'Bittensor production mainnet. All metrics on this dashboard are fetched directly from public Finney Subtensor RPC nodes without black-box intermediaries.',
  },
  Alpha_Price: {
    title: 'Alpha Spot Price',
    body: 'Instantaneous price of the subnet Alpha token denominated in TAO, derived directly from pool reserves (tao_in ÷ alpha_in).',
  },
  Optimistic_Challenge: {
    title: 'Optimistic Challenge',
    body: 'L2BEAT-inspired verification flow: when a subnet owner captures ≥ 40% of emissions, challengers can bond TAO to require verifiable on-chain Burn proofs within a 72-hour window.',
  },
};
