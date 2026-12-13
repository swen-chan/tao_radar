import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronRight,
  ExternalLink,
} from 'lucide-react';
import type {
  PerspectiveMode,
  SortDirection,
  SortKey,
  SubnetCategory,
  SubnetRecord,
} from '../types/subnet';
import {
  ACCESS_STYLES,
  CATEGORY_ACCENT,
  CATEGORY_SHORT,
  RISK_STYLES,
  formatPct,
  formatTao,
  formatUsdCompact,
  getFlagMeta,
  getSubnetPrimaryUrl,
} from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

interface SubnetTableProps {
  subnets: SubnetRecord[];
  totalCount: number;
  perspective: PerspectiveMode;
  sortKey: SortKey;
  sortDir: SortDirection;
  onSort: (key: SortKey) => void;
  activeNetuid: number | null;
  onSelectSubnet: (subnet: SubnetRecord) => void;
}

interface SortIconProps {
  active: boolean;
  dir: SortDirection;
}

function SortIcon({ active, dir }: SortIconProps) {
  if (!active) {
    return (
      <ArrowUpDown className="h-3 w-3 text-[#484F58] transition-colors group-hover:text-[#8B949E]" />
    );
  }
  return dir === 'desc' ? (
    <ArrowDown className="h-3 w-3 text-[#E6EDF3]" />
  ) : (
    <ArrowUp className="h-3 w-3 text-[#E6EDF3]" />
  );
}

export function SubnetTable({
  subnets,
  totalCount,
  perspective,
  sortKey,
  sortDir,
  onSort,
  activeNetuid,
  onSelectSubnet,
}: SubnetTableProps) {
  const isStaker = perspective === 'staker';
  const isMiner = perspective === 'miner';

  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#11141B]">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[960px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.08] bg-[#0E1117] text-[11px] font-medium uppercase tracking-[0.05em] text-[#8B949E]">
              {/* 1. Subnet + Sector */}
              <th className="w-[21%] py-3 pl-5 pr-3">
                <button
                  type="button"
                  onClick={() => onSort('netuid')}
                  className="group inline-flex cursor-pointer items-center gap-1.5 hover:text-[#E6EDF3]"
                >
                  <span>Subnet</span>
                  <SortIcon active={sortKey === 'netuid'} dir={sortDir} />
                </button>
              </th>

              {/* 2. Risk */}
              <th
                className={`w-[16%] px-3 py-3 transition-colors duration-200 ${
                  isStaker ? 'text-[#C9D1D9]' : ''
                }`}
              >
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSort('health_score')}
                    className="group inline-flex cursor-pointer items-center gap-1 hover:text-[#E6EDF3]"
                  >
                    <span>Risk</span>
                    <SortIcon active={sortKey === 'health_score'} dir={sortDir} />
                  </button>
                  <InfoTooltip term="Risk" iconOnly />
                </div>
              </th>

              {/* 3. Market Cap (MC) */}
              <th
                className={`w-[12%] px-3 py-3 text-right transition-colors duration-200 ${
                  isStaker ? 'text-[#C9D1D9]' : ''
                }`}
              >
                <div className="inline-flex items-center justify-end gap-1.5">
                  <InfoTooltip term="MC" iconOnly />
                  <button
                    type="button"
                    onClick={() => onSort('market_cap_usd')}
                    className="group inline-flex cursor-pointer items-center gap-1 hover:text-[#E6EDF3]"
                  >
                    <span>MC</span>
                    <SortIcon active={sortKey === 'market_cap_usd'} dir={sortDir} />
                  </button>
                </div>
              </th>

              {/* 4. dTAO Pool */}
              <th
                className={`w-[13%] px-3 py-3 text-right transition-colors duration-200 ${
                  isStaker ? 'text-[#C9D1D9]' : ''
                }`}
              >
                <div className="inline-flex items-center justify-end gap-1.5">
                  <InfoTooltip term="dTAO_Pool" iconOnly />
                  <button
                    type="button"
                    onClick={() => onSort('tao_in')}
                    className="group inline-flex cursor-pointer items-center gap-1 hover:text-[#E6EDF3]"
                  >
                    <span>dTAO Pool</span>
                    <SortIcon active={sortKey === 'tao_in'} dir={sortDir} />
                  </button>
                </div>
              </th>

              {/* 5. Miners / Coldkeys */}
              <th
                className={`w-[14%] px-3 py-3 text-right transition-colors duration-200 ${
                  isMiner ? 'text-[#C9D1D9]' : ''
                }`}
              >
                <div className="inline-flex items-center justify-end gap-1.5">
                  <InfoTooltip term="Miners_Coldkeys" iconOnly />
                  <button
                    type="button"
                    onClick={() => onSort('top3_coldkey_share')}
                    title="Sort by Top 3 Coldkey Share"
                    className="group inline-flex cursor-pointer items-center gap-1 hover:text-[#E6EDF3]"
                  >
                    <span>Miners / CK</span>
                    <SortIcon active={sortKey === 'top3_coldkey_share'} dir={sortDir} />
                  </button>
                </div>
              </th>

              {/* 6. Access */}
              <th
                className={`w-[10%] px-3 py-3 transition-colors duration-200 ${
                  isMiner ? 'text-[#C9D1D9]' : ''
                }`}
              >
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSort('miner_entry_score')}
                    className="group inline-flex cursor-pointer items-center gap-1 hover:text-[#E6EDF3]"
                  >
                    <span>Access</span>
                    <SortIcon active={sortKey === 'miner_entry_score'} dir={sortDir} />
                  </button>
                  <InfoTooltip term="Access" iconOnly />
                </div>
              </th>

              {/* 7. Flags */}
              <th className="w-[14%] py-3 pl-3 pr-5">
                <div className="inline-flex items-center gap-1.5">
                  <span>Flags</span>
                  <InfoTooltip term="Flags" iconOnly />
                </div>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.06]">
            {subnets.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-16 text-center font-mono text-[13px] text-[#6E7681]"
                >
                  No subnets match the current filters.
                </td>
              </tr>
            ) : (
              subnets.map((subnet) => {
                const riskStyle =
                  RISK_STYLES[subnet.risk_level] ?? RISK_STYLES['Medium Risk'];
                const accessStyle =
                  ACCESS_STYLES[subnet.miner_entry_grade] ?? ACCESS_STYLES.Closed;
                const isSelected = activeNetuid === subnet.netuid;
                const category: SubnetCategory = subnet.category ?? 'Unclassified';
                const catColor = CATEGORY_ACCENT[category] ?? '#6E7681';
                const catLabel = CATEGORY_SHORT[category] ?? category;
                const primaryLink = getSubnetPrimaryUrl(subnet);

                const allTags = Array.isArray(subnet.tags) ? subnet.tags : [];
                const riskTags = allTags.filter((t) => t !== 'Offchain_Routing');
                const visibleTags = (riskTags.length > 0 ? riskTags : allTags)
                  .map((rawTag) => ({ rawTag, meta: getFlagMeta(rawTag) }))
                  .sort((a, b) => a.meta.priority - b.meta.priority);

                return (
                  <tr
                    key={subnet.netuid}
                    onClick={() => onSelectSubnet(subnet)}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectSubnet(subnet);
                      }
                    }}
                    className={`group h-[60px] cursor-pointer transition-colors duration-150 focus:outline-none ${
                      isSelected ? 'bg-[#161B24]' : 'hover:bg-[#161B24]'
                    }`}
                  >
                    {/* 1. Subnet */}
                    <td className="py-2 pl-5 pr-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`inline-flex w-11 shrink-0 items-center justify-center rounded border py-0.5 font-mono text-[11px] font-medium tabular-nums transition-colors ${
                            isSelected
                              ? 'border-white/[0.2] bg-white/[0.07] text-[#F0F6FC]'
                              : 'border-white/[0.08] bg-white/[0.02] text-[#8B949E] group-hover:border-white/[0.14] group-hover:text-[#C9D1D9]'
                          }`}
                        >
                          SN{subnet.netuid}
                        </span>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <a
                              href={primaryLink.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title={
                                primaryLink.isOfficial
                                  ? `Open official website: ${primaryLink.url}`
                                  : `Open on Taostats: ${primaryLink.url}`
                              }
                              className="group/link inline-flex max-w-[165px] items-center gap-1 truncate text-[13px] font-medium text-[#E6EDF3] transition-colors hover:text-white hover:underline hover:decoration-white/30 hover:underline-offset-2"
                            >
                              <span className="truncate">
                                {subnet.name || `SN${subnet.netuid}`}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0 text-[#484F58] transition-colors group-hover/link:text-[#C9D1D9]" />
                            </a>
                          </div>

                          <div className="mt-0.5 flex items-center gap-1.5">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: catColor, opacity: 0.75 }}
                            />
                            <span className="truncate text-[11px] text-[#8B949E]">
                              {catLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Risk */}
                    <td
                      className={`px-3 py-2.5 transition-opacity duration-200 ${
                        isStaker ? 'opacity-100' : 'opacity-85'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <InfoTooltip term={subnet.risk_level}>
                          <span
                            style={{
                              backgroundColor: riskStyle.bg,
                              color: riskStyle.text,
                              borderColor: riskStyle.border,
                            }}
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: riskStyle.dot }}
                            />
                            {subnet.risk_level}
                          </span>
                        </InfoTooltip>
                        <InfoTooltip term="Health_Score">
                          <span className="font-mono text-[11px] text-[#6E7681] tabular-nums">
                            {subnet.health_score}
                          </span>
                        </InfoTooltip>
                      </div>
                    </td>

                    {/* 3. Market Cap (MC) */}
                    <td
                      className={`px-3 py-2.5 text-right transition-colors duration-200 ${
                        isStaker ? 'text-[#F0F6FC]' : 'text-[#C9D1D9]'
                      }`}
                    >
                      <div className="font-mono text-[13px] font-medium tabular-nums">
                        {formatUsdCompact(subnet.market_cap_usd)}
                      </div>
                      <div className="font-mono text-[10px] text-[#6E7681] tabular-nums">
                        {subnet.mc_tier ?? '—'}
                      </div>
                    </td>

                    {/* 4. dTAO Pool */}
                    <td
                      className={`px-3 py-2.5 text-right transition-colors duration-200 ${
                        isStaker ? 'text-[#C9D1D9]' : 'text-[#8B949E]'
                      }`}
                    >
                      <div className="font-mono text-[12px] tabular-nums">
                        {formatTao(subnet.tao_in, 1)}
                      </div>
                      <div className="font-mono text-[10px] text-[#6E7681]">
                        {subnet.liquidity_tier}
                      </div>
                    </td>

                    {/* 5. Miners / Coldkeys */}
                    <td className="px-3 py-2.5 text-right">
                      <div
                        className={`font-mono text-[13px] tabular-nums transition-colors duration-200 ${
                          isMiner ? 'font-medium text-[#F0F6FC]' : 'text-[#C9D1D9]'
                        }`}
                      >
                        <span>{subnet.active_miners}</span>
                        <span className="mx-1 text-[#484F58]">/</span>
                        <span className="text-[#8B949E]">
                          {subnet.unique_coldkeys}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-[#6E7681] tabular-nums">
                        Top3 {formatPct(subnet.top3_coldkey_share, 1)}
                      </div>
                    </td>

                    {/* 6. Access */}
                    <td
                      className={`px-3 py-2.5 transition-opacity duration-200 ${
                        isMiner ? 'opacity-100' : 'opacity-85'
                      }`}
                    >
                      <InfoTooltip term={subnet.miner_entry_grade}>
                        <span
                          style={{
                            backgroundColor: accessStyle.bg,
                            color: accessStyle.text,
                            borderColor: accessStyle.border,
                          }}
                          className="inline-flex items-center rounded border px-2 py-0.5 font-mono text-[11px] font-medium"
                        >
                          {subnet.miner_entry_grade}
                        </span>
                      </InfoTooltip>
                    </td>

                    {/* 7. Flags */}
                    <td className="py-2.5 pl-3 pr-4">
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          {visibleTags.length === 0 ? (
                            <span className="font-mono text-[11px] text-[#484F58]">
                              —
                            </span>
                          ) : (
                            visibleTags.slice(0, 2).map(({ rawTag, meta }) => (
                              <InfoTooltip key={rawTag} term={rawTag}>
                                <span
                                  style={{
                                    backgroundColor: meta.bg,
                                    color: meta.text,
                                    borderColor: meta.border,
                                  }}
                                  className="inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap"
                                >
                                  {meta.shortLabel}
                                </span>
                              </InfoTooltip>
                            ))
                          )}
                          {visibleTags.length > 2 && (
                            <span className="font-mono text-[10px] text-[#6E7681] tabular-nums">
                              +{visibleTags.length - 2}
                            </span>
                          )}
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#484F58] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#8B949E]" />
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Subtle table footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-[#0E1117] px-5 py-2.5 font-mono text-[11px] text-[#6E7681] tabular-nums">
        <span>
          Showing <span className="text-[#C9D1D9]">{subnets.length}</span> of{' '}
          {totalCount} active subnets
        </span>
        <span>
          Hover any metric or badge for plain-language explanations · Click row for evidence
        </span>
      </div>
    </div>
  );
}
