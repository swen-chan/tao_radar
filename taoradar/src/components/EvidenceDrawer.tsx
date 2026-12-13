import { useEffect } from 'react';
import { Copy, ExternalLink, ShieldAlert, X } from 'lucide-react';
import type { SubnetCategory, SubnetRecord } from '../types/subnet';
import {
  ACCESS_STYLES,
  CATEGORY_ACCENT,
  RISK_STYLES,
  formatNumber,
  formatPct,
  formatTao,
  formatUsdCompact,
  getFlagMeta,
  shortenAddress,
} from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

interface EvidenceDrawerProps {
  subnet: SubnetRecord | null;
  onClose: () => void;
  onCopy: (value: string, label: string) => void;
  onInitiateChallenge: (subnet: SubnetRecord) => void;
}

export function EvidenceDrawer({
  subnet,
  onClose,
  onCopy,
  onInitiateChallenge,
}: EvidenceDrawerProps) {
  useEffect(() => {
    if (!subnet) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [subnet, onClose]);

  const isOpen = subnet !== null;
  const riskStyle = subnet
    ? (RISK_STYLES[subnet.risk_level] ?? RISK_STYLES['Medium Risk'])
    : RISK_STYLES.Healthy;
  const accessStyle = subnet
    ? (ACCESS_STYLES[subnet.miner_entry_grade] ?? ACCESS_STYLES.Closed)
    : ACCESS_STYLES.Closed;

  const category: SubnetCategory = subnet?.category ?? 'Unclassified';
  const catColor = CATEGORY_ACCENT[category] ?? '#6E7681';
  const topColdkeys = subnet?.top_evidence?.top_coldkeys ?? [];
  const clusteredIps = subnet?.top_evidence?.clustered_ips ?? [];
  const tags = subnet?.tags ?? [];
  const taostatsUrl =
    subnet?.taostats_url ||
    (subnet ? `https://taostats.io/subnets/${subnet.netuid}` : '');

  return (
    <div
      className={`fixed inset-0 z-40 transition-opacity duration-200 ${
        isOpen ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
      }`}
      aria-hidden={!isOpen}
    >
      {/* Frosted backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
      />

      {/* Slide-over panel */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={subnet ? `Evidence for SN${subnet.netuid}` : 'Subnet Evidence'}
        className={`absolute right-0 top-0 flex h-full w-full max-w-[540px] flex-col border-l border-white/[0.08] bg-[#11141B] shadow-2xl transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {subnet && (
          <>
            {/* Drawer Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-5 py-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-white/[0.12] bg-white/[0.04] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#F0F6FC] tabular-nums">
                    SN{subnet.netuid}
                  </span>
                  <h2 className="truncate text-[16px] font-semibold tracking-[-0.01em] text-[#F0F6FC]">
                    {subnet.name || `SN${subnet.netuid}`}
                  </h2>
                  <InfoTooltip term={subnet.risk_level}>
                    <span
                      style={{
                        backgroundColor: riskStyle.bg,
                        color: riskStyle.text,
                        borderColor: riskStyle.border,
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: riskStyle.dot }}
                      />
                      {subnet.risk_level}
                    </span>
                  </InfoTooltip>
                  <InfoTooltip term={subnet.miner_entry_grade}>
                    <span
                      style={{
                        backgroundColor: accessStyle.bg,
                        color: accessStyle.text,
                        borderColor: accessStyle.border,
                      }}
                      className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px]"
                    >
                      {subnet.miner_entry_grade}
                    </span>
                  </InfoTooltip>
                </div>

                {/* Category + External Links */}
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded border border-white/[0.08] bg-white/[0.02] px-2 py-0.5 text-[11px] text-[#C9D1D9]">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: catColor }}
                    />
                    <span>{category}</span>
                  </span>

                  {subnet.website_url && (
                    <a
                      href={subnet.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#161B24] px-2 py-0.5 font-mono text-[11px] text-[#C9D1D9] transition-colors hover:border-white/[0.18] hover:text-white"
                    >
                      <span>Website</span>
                      <ExternalLink className="h-3 w-3 text-[#8B949E]" />
                    </a>
                  )}

                  {subnet.github_repo && (
                    <a
                      href={subnet.github_repo}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#161B24] px-2 py-0.5 font-mono text-[11px] text-[#C9D1D9] transition-colors hover:border-white/[0.18] hover:text-white"
                    >
                      <span>GitHub</span>
                      <ExternalLink className="h-3 w-3 text-[#8B949E]" />
                    </a>
                  )}

                  <a
                    href={taostatsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#161B24] px-2 py-0.5 font-mono text-[11px] text-[#8B949E] transition-colors hover:border-white/[0.18] hover:text-[#E6EDF3]"
                  >
                    <span>Taostats</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* Objective block + owner coldkey */}
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#8B949E] tabular-nums">
                  <span>Block #{subnet.block}</span>
                  <span className="text-white/15">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      onCopy(subnet.owner_coldkey, 'Owner coldkey copied')
                    }
                    title={subnet.owner_coldkey}
                    className="inline-flex cursor-pointer items-center gap-1 text-[#8B949E] transition-colors hover:text-[#E6EDF3]"
                  >
                    <span>Owner: {shortenAddress(subnet.owner_coldkey, 6, 5)}</span>
                    <Copy className="h-3 w-3 text-[#6E7681]" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close evidence drawer"
                className="rounded-md border border-white/[0.08] bg-white/[0.02] p-1.5 text-[#8B949E] transition-colors hover:bg-white/[0.08] hover:text-[#F0F6FC]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {/* Verbatim On-Chain Identity Description */}
              {subnet.description && (
                <section className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-3.5 py-2.5">
                  <div className="mb-1 font-mono text-[10px] uppercase tracking-[0.05em] text-[#6E7681]">
                    SubnetIdentitiesV3 · On-Chain Description
                  </div>
                  <p className="text-[12px] leading-relaxed text-[#C9D1D9]">
                    {subnet.description}
                  </p>
                </section>
              )}

              {/* 1. Core Metrics Grid (Every card has its own 'i' tooltip!) */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <h3 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8B949E]">
                    On-Chain Telemetry
                  </h3>
                  <span className="font-mono text-[11px] text-[#6E7681] tabular-nums">
                    UIDs {subnet.active_miners}/{subnet.total_uids} active
                  </span>
                </div>

                {/* Top 2 Market Valuation & Pool cards */}
                <div className="mb-2.5 grid grid-cols-2 gap-2.5">
                  <MetricCell
                    label="Market Cap (MC)"
                    term="MC"
                    value={formatUsdCompact(subnet.market_cap_usd)}
                    sub={`${formatTao(subnet.market_cap_tao, 0)} · ${subnet.mc_tier ?? '—'}`}
                  />
                  <MetricCell
                    label="dTAO Pool"
                    term="dTAO_Pool"
                    value={formatTao(subnet.tao_in, 1)}
                    sub={`${subnet.liquidity_tier} · α = ${subnet.alpha_price_tao !== undefined ? subnet.alpha_price_tao.toFixed(4) : '—'} τ`}
                  />
                </div>

                {/* 6 Core Anti-Sybil & Health Telemetry cards */}
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <MetricCell
                    label="Health Score"
                    term="Health_Score"
                    value={`${subnet.health_score}`}
                    sub={`Miner Score ${subnet.miner_entry_score}/100`}
                    valueColor={riskStyle.text}
                  />
                  <MetricCell
                    label="HHI Index"
                    term="HHI_Index"
                    value={formatNumber(subnet.hhi_coldkey, 1)}
                    sub="Scale 0–10,000"
                  />
                  <MetricCell
                    label="Top 3 Coldkey"
                    term="Top3_Coldkey"
                    value={formatPct(subnet.top3_coldkey_share, 2)}
                    sub={`Top 1: ${formatPct(subnet.top1_coldkey_share, 2)}`}
                  />
                  <MetricCell
                    label="Owner Share"
                    term="Owner_Share"
                    value={formatPct(subnet.owner_incentive_share, 2)}
                    sub={`${subnet.owner_active_uids} active UID${subnet.owner_active_uids === 1 ? '' : 's'}`}
                    valueColor={
                      subnet.owner_incentive_share >= 0.4 ? '#FB923C' : undefined
                    }
                  />
                  <MetricCell
                    label="Routing Mode"
                    term="Routing_Mode"
                    value={
                      subnet.ip_routing_mode === 'Onchain_Axon'
                        ? 'Onchain_Axon'
                        : 'Offchain_Routing'
                    }
                    sub={`Valid IPs: ${subnet.valid_ip_miners}`}
                    compactValue
                  />
                  <MetricCell
                    label="Alpha Price"
                    term="Alpha_Price"
                    value={
                      typeof subnet.alpha_price_tao === 'number'
                        ? `${subnet.alpha_price_tao.toFixed(4)} τ`
                        : '—'
                    }
                    sub="Spot tao_in / alpha_in"
                  />
                </div>

                {/* Secondary exact ratios (each with 'i' tooltip!) */}
                <div className="mt-2.5 grid grid-cols-3 divide-x divide-white/[0.06] rounded-lg border border-white/[0.08] bg-[#0D1016] py-2 font-mono text-[11px] tabular-nums">
                  <div className="px-3">
                    <div className="flex items-center justify-between text-[10px] text-[#6E7681]">
                      <span>Coldkeys</span>
                      <InfoTooltip term="Coldkeys" iconOnly />
                    </div>
                    <div className="mt-0.5 text-[#E6EDF3]">
                      {subnet.unique_coldkeys}
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="flex items-center justify-between text-[10px] text-[#6E7681]">
                      <span>UIDs / Coldkey</span>
                      <InfoTooltip term="UIDs_Per_Coldkey" iconOnly />
                    </div>
                    <div className="mt-0.5 text-[#E6EDF3]">
                      {subnet.uids_per_coldkey.toFixed(2)}×
                    </div>
                  </div>
                  <div className="px-3">
                    <div className="flex items-center justify-between text-[10px] text-[#6E7681]">
                      <span>Max UIDs / CK</span>
                      <InfoTooltip term="Max_UIDs_CK" iconOnly />
                    </div>
                    <div
                      className={`mt-0.5 ${
                        subnet.max_uids_single_coldkey >= 10
                          ? 'text-[#F87171]'
                          : 'text-[#E6EDF3]'
                      }`}
                    >
                      {subnet.max_uids_single_coldkey}
                    </div>
                  </div>
                </div>

                {/* Rule Flags with hover explanations */}
                {tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {tags.map((tag) => {
                      const meta = getFlagMeta(tag);
                      return (
                        <InfoTooltip key={tag} term={tag}>
                          <span
                            style={{
                              backgroundColor: meta.bg,
                              color: meta.text,
                              borderColor: meta.border,
                            }}
                            className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px]"
                          >
                            <span>{tag}</span>
                          </span>
                        </InfoTooltip>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* 2. Coldkey Concentration Breakdown */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8B949E]">
                      Coldkey Concentration
                    </h3>
                    <InfoTooltip term="Top3_Coldkey" iconOnly />
                  </div>
                  <span className="font-mono text-[11px] text-[#6E7681] tabular-nums">
                    Top {topColdkeys.length} of {subnet.unique_coldkeys} coldkeys
                  </span>
                </div>

                <div className="space-y-2 rounded-xl border border-white/[0.08] bg-[#0D1016] p-3.5">
                  {topColdkeys.length === 0 ? (
                    <div className="py-3 text-center font-mono text-[12px] text-[#6E7681]">
                      No active coldkey entries
                    </div>
                  ) : (
                    topColdkeys.map((ck, idx) => {
                      const pct = Math.min(100, Math.max(0, ck.incentive_share * 100));
                      const barColor = ck.is_owner
                        ? '#F97316'
                        : ck.uids_count >= 10 || ck.incentive_share > 0.5
                          ? '#EF4444'
                          : '#34D399';

                      return (
                        <div
                          key={`${ck.coldkey}-${idx}`}
                          className="rounded-lg border border-white/[0.05] bg-[#11141B] p-2.5 transition-colors hover:border-white/[0.1]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="font-mono text-[10px] text-[#6E7681] tabular-nums">
                                #{idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onCopy(
                                    ck.coldkey,
                                    `Copied ${shortenAddress(ck.coldkey, 6, 4)}`
                                  )
                                }
                                title={`${ck.coldkey} (click to copy)`}
                                className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[12px] text-[#E6EDF3] transition-colors hover:text-white"
                              >
                                <span>{shortenAddress(ck.coldkey, 8, 6)}</span>
                                <Copy className="h-3 w-3 text-[#6E7681]" />
                              </button>
                              {ck.is_owner && (
                                <InfoTooltip term="Owner_Share">
                                  <span className="rounded border border-[#FB923C]/30 bg-[#F97316]/12 px-1.5 py-0.2 font-mono text-[10px] text-[#FB923C]">
                                    OWNER
                                  </span>
                                </InfoTooltip>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-3 font-mono text-[12px] tabular-nums">
                              <span
                                className={`text-[11px] ${
                                  ck.uids_count >= 10
                                    ? 'text-[#F87171]'
                                    : 'text-[#8B949E]'
                                }`}
                              >
                                {ck.uids_count} UID{ck.uids_count === 1 ? '' : 's'}
                              </span>
                              <span className="w-[56px] text-right font-medium text-[#F0F6FC]">
                                {formatPct(ck.incentive_share, 2)}
                              </span>
                            </div>
                          </div>

                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${Math.max(pct, 1.2)}%`,
                                backgroundColor: barColor,
                                opacity: 0.82,
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* 3. IP Distribution Breakdown */}
              <section>
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8B949E]">
                      IP Distribution
                    </h3>
                    <InfoTooltip term="IP_Cluster" iconOnly />
                  </div>
                  <span className="font-mono text-[11px] text-[#6E7681] tabular-nums">
                    {subnet.ip_routing_mode}
                  </span>
                </div>

                {subnet.ip_routing_mode === 'Offchain_Routing' ? (
                  <div className="rounded-xl border border-white/[0.08] bg-[#0D1016] px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#C9D1D9]">
                        <span>Offchain_Routing (Valid Axon IPs &lt; 5)</span>
                        <InfoTooltip term="Offchain_Routing" iconOnly />
                      </span>
                      <span className="rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#8B949E]">
                        NEUTRAL
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-4 font-mono text-[11px] text-[#6E7681] tabular-nums">
                      <span>
                        Valid Axon IPs: {subnet.valid_ip_miners} / {subnet.active_miners}
                      </span>
                      <span>Unique IPs: {subnet.unique_valid_ips}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#0D1016] p-3.5">
                    <div className="grid grid-cols-3 gap-2 font-mono text-[11px] tabular-nums">
                      <div className="rounded-md border border-white/[0.06] bg-[#11141B] px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-[10px] text-[#6E7681]">
                          <span>Unique / Valid</span>
                          <InfoTooltip term="Onchain_Axon" iconOnly />
                        </div>
                        <div className="mt-0.5 text-[#E6EDF3]">
                          {subnet.unique_valid_ips} / {subnet.valid_ip_miners}
                        </div>
                      </div>
                      <div className="rounded-md border border-white/[0.06] bg-[#11141B] px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-[10px] text-[#6E7681]">
                          <span>Uniqueness</span>
                          <InfoTooltip term="IP_Uniqueness" iconOnly />
                        </div>
                        <div
                          className={`mt-0.5 ${
                            subnet.valid_ip_uniqueness !== null &&
                            subnet.valid_ip_uniqueness < 0.4
                              ? 'text-[#F87171]'
                              : 'text-[#34D399]'
                          }`}
                        >
                          {formatPct(subnet.valid_ip_uniqueness, 1)}
                        </div>
                      </div>
                      <div className="rounded-md border border-white/[0.06] bg-[#11141B] px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-[10px] text-[#6E7681]">
                          <span>Max / IP</span>
                          <InfoTooltip term="Max_IP_Count" iconOnly />
                        </div>
                        <div
                          className={`mt-0.5 ${
                            subnet.max_ip_miner_count >= 10
                              ? 'text-[#F87171]'
                              : 'text-[#E6EDF3]'
                          }`}
                        >
                          {subnet.max_ip_miner_count}
                        </div>
                      </div>
                    </div>

                    {clusteredIps.length === 0 ? (
                      <div className="rounded-lg border border-[#34D399]/20 bg-[#10B981]/[0.07] px-3 py-2.5 font-mono text-[12px] text-[#34D399] tabular-nums">
                        100.0% Unique Axon IPs · {subnet.unique_valid_ips} /{' '}
                        {subnet.valid_ip_miners} (Max 1 miner / IP)
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {clusteredIps.map((item, idx) => {
                          const sharePct = Math.min(
                            100,
                            Math.max(0, item.miner_share * 100)
                          );
                          const isHeavy = item.miner_count >= 10;

                          return (
                            <div
                              key={`${item.ip}-${idx}`}
                              className="rounded-lg border border-white/[0.05] bg-[#11141B] p-2.5 transition-colors hover:border-white/[0.1]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onCopy(item.ip, `Copied IP ${item.ip}`)
                                  }
                                  title={`${item.ip} (click to copy)`}
                                  className="inline-flex cursor-pointer items-center gap-1.5 font-mono text-[12px] text-[#E6EDF3] transition-colors hover:text-white"
                                >
                                  <span>{item.ip}</span>
                                  <Copy className="h-3 w-3 text-[#6E7681]" />
                                </button>

                                <div className="flex shrink-0 items-center gap-2.5 font-mono text-[11px] tabular-nums">
                                  <span
                                    className={
                                      isHeavy
                                        ? 'font-medium text-[#F87171]'
                                        : 'text-[#C9D1D9]'
                                    }
                                  >
                                    {item.miner_count} miners (
                                    {formatPct(item.miner_share, 1)})
                                  </span>
                                  <span className="text-[#6E7681]">
                                    {formatPct(item.incentive_share, 1)} inc
                                  </span>
                                </div>
                              </div>

                              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.05]">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${Math.max(sharePct, 1.5)}%`,
                                    backgroundColor: isHeavy ? '#EF4444' : '#F59E0B',
                                    opacity: 0.82,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* Sticky Footer for Challenge Needed subnets */}
            {subnet.risk_level === 'Challenge Needed' && (
              <div className="border-t border-white/[0.08] bg-[#0E1117] px-5 py-4">
                <button
                  type="button"
                  onClick={() => onInitiateChallenge(subnet)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#FB923C]/35 bg-[#F97316]/14 px-4 py-2.5 text-[13px] font-medium text-[#FB923C] transition-all duration-150 hover:border-[#FB923C]/55 hover:bg-[#F97316]/22"
                >
                  <ShieldAlert className="h-4 w-4" />
                  <span>Initiate Optimistic Challenge</span>
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}

interface MetricCellProps {
  label: string;
  term: string;
  value: string;
  sub?: string;
  valueColor?: string;
  compactValue?: boolean;
}

function MetricCell({
  label,
  term,
  value,
  sub,
  valueColor,
  compactValue = false,
}: MetricCellProps) {
  return (
    <div className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-3 py-2.5">
      <div className="flex items-center justify-between gap-1">
        <span className="truncate text-[10px] font-medium uppercase tracking-[0.04em] text-[#6E7681]">
          {label}
        </span>
        <InfoTooltip term={term} iconOnly />
      </div>
      <div
        style={valueColor ? { color: valueColor } : undefined}
        className={`mt-1 truncate font-mono font-semibold tabular-nums ${
          compactValue ? 'text-[12px]' : 'text-[14px]'
        } ${valueColor ? '' : 'text-[#F0F6FC]'}`}
        title={value}
      >
        {value}
      </div>
      {sub && (
        <div className="mt-0.5 truncate font-mono text-[10px] text-[#6E7681] tabular-nums">
          {sub}
        </div>
      )}
    </div>
  );
}
