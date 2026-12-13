export type RiskLevel =
  | 'Healthy'
  | 'Medium Risk'
  | 'Challenge Needed'
  | 'High Risk';

export type MinerEntryGrade = 'Open' | 'Competitive' | 'Closed';

export type LiquidityTier = 'Deep' | 'Medium' | 'Shallow';

export type McTier = 'Mega' | 'Large' | 'Mid' | 'Small';

export type IpRoutingMode = 'Offchain_Routing' | 'Onchain_Axon';

export type SubnetCategory =
  | 'Inference & LLM'
  | 'Training & RL'
  | 'Compute & Infra'
  | 'Agents & Coding'
  | 'DeFi & Trading'
  | 'Data & Search'
  | 'Media & Vision'
  | 'Security & Privacy'
  | 'Science & Robotics'
  | 'Unclassified';

export type FlagFilterKey =
  | 'Sybil_Farm'
  | 'IP_Cluster'
  | 'Owner_Dominated_Challenge_Needed'
  | 'Hardware_Oligopoly'
  | 'NO_RISK_FLAGS';

export type PerspectiveMode = 'staker' | 'miner';

export type SortKey =
  | 'netuid'
  | 'health_score'
  | 'market_cap_usd'
  | 'tao_in'
  | 'top3_coldkey_share'
  | 'miner_entry_score';

export type SortDirection = 'asc' | 'desc';

export interface MultiFilterState {
  risks: RiskLevel[];
  categories: SubnetCategory[];
  mcTiers: McTier[];
  liquidityTiers: LiquidityTier[];
  accessGrades: MinerEntryGrade[];
  routingModes: IpRoutingMode[];
  flags: FlagFilterKey[];
  minMcUsdM: string;
  minTaoIn: string;
  maxTop3Pct: string;
  minActiveMiners: string;
}

export interface DistributionBucket {
  count: number;
  pct: number;
}

export interface TopColdkeyEvidence {
  coldkey: string;
  uids_count: number;
  incentive_share: number;
  is_owner: boolean;
  sample_uids?: number[];
}

export interface ClusteredIpEvidence {
  ip: string;
  miner_count: number;
  miner_share: number;
  incentive_share: number;
}

export interface SubnetRecord {
  netuid: number;
  name: string;
  symbol?: string;
  category?: SubnetCategory;
  website_url?: string | null;
  github_repo?: string | null;
  taostats_url?: string | null;
  description?: string | null;
  owner_coldkey: string;
  block: number;
  total_uids: number;
  active_miners: number;
  unique_coldkeys: number;
  tao_in: number;
  liquidity_tier: LiquidityTier;
  alpha_in?: number;
  alpha_out?: number;
  alpha_price_tao?: number;
  market_cap_tao?: number;
  market_cap_usd?: number;
  mc_tier?: McTier;
  top1_coldkey_share: number;
  top3_coldkey_share: number;
  top5_miner_share: number;
  hhi_coldkey: number;
  uids_per_coldkey: number;
  max_uids_single_coldkey: number;
  valid_ip_miners: number;
  unique_valid_ips: number;
  valid_ip_uniqueness: number | null;
  max_ip_miner_count: number;
  ip_routing_mode: IpRoutingMode;
  owner_incentive_share: number;
  owner_active_uids: number;
  tags: string[];
  health_score: number;
  risk_level: RiskLevel;
  miner_entry_score: number;
  miner_entry_grade: MinerEntryGrade;
  top_evidence?: {
    top_coldkeys?: TopColdkeyEvidence[];
    clustered_ips?: ClusteredIpEvidence[];
  };
}

export interface ScanMeta {
  version: string;
  network: string;
  endpoints?: string[];
  bittensor_version: string;
  head_block: number;
  scanned_at_utc: string;
  elapsed_seconds: number;
  total_registered_subnets: number;
  total_active_subnets: number;
  inactive_zero_incentive_netuids?: number[];
  failed_rpc_netuids?: number[];
  risk_distribution: Record<RiskLevel, DistributionBucket>;
  miner_entry_distribution: Record<MinerEntryGrade, DistributionBucket>;
  architecture_distribution: Record<IpRoutingMode, DistributionBucket>;
  liquidity_distribution?: Record<LiquidityTier, DistributionBucket>;
  category_distribution?: Record<string, DistributionBucket>;
  mc_distribution?: Record<McTier, DistributionBucket>;
  tao_usd_price?: number;
  total_market_cap_tao?: number;
  total_market_cap_usd?: number;
  tag_counts?: Record<string, number>;
}

export interface SubnetsV2Payload {
  meta: ScanMeta;
  subnets: SubnetRecord[];
}
