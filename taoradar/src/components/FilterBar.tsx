import { RotateCcw, X } from 'lucide-react';
import type {
  FlagFilterKey,
  IpRoutingMode,
  LiquidityTier,
  McTier,
  MinerEntryGrade,
  MultiFilterState,
  RiskLevel,
  ScanMeta,
  SubnetCategory,
} from '../types/subnet';
import {
  CATEGORY_ACCENT,
  CATEGORY_ORDER,
  RISK_ORDER,
  RISK_STYLES,
} from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

interface FilterBarProps {
  meta: ScanMeta;
  filters: MultiFilterState;
  expanded: boolean;
  onChange: (next: MultiFilterState) => void;
  onReset: () => void;
}

const MC_TIER_OPTIONS: { key: McTier; label: string }[] = [
  { key: 'Mega', label: 'Mega (≥$50M)' },
  { key: 'Large', label: 'Large ($10M–$50M)' },
  { key: 'Mid', label: 'Mid ($2M–$10M)' },
  { key: 'Small', label: 'Small (<$2M)' },
];

const LIQUIDITY_OPTIONS: { key: LiquidityTier; label: string }[] = [
  { key: 'Deep', label: 'Deep (>50k τ)' },
  { key: 'Medium', label: 'Medium (5k–50k τ)' },
  { key: 'Shallow', label: 'Shallow (<5k τ)' },
];

const ACCESS_OPTIONS: MinerEntryGrade[] = ['Open', 'Competitive', 'Closed'];

const ROUTING_OPTIONS: { key: IpRoutingMode; label: string }[] = [
  { key: 'Onchain_Axon', label: 'Onchain_Axon' },
  { key: 'Offchain_Routing', label: 'Offchain_Routing' },
];

const FLAG_OPTIONS: { key: FlagFilterKey; label: string; glossary?: string }[] = [
  { key: 'Sybil_Farm', label: 'Sybil_Farm', glossary: 'Sybil_Farm' },
  { key: 'IP_Cluster', label: 'IP_Cluster', glossary: 'IP_Cluster' },
  {
    key: 'Owner_Dominated_Challenge_Needed',
    label: 'Owner_Dominated',
    glossary: 'Owner_Dominated_Challenge_Needed',
  },
  {
    key: 'Hardware_Oligopoly',
    label: 'Hardware_Oligopoly',
    glossary: 'Hardware_Oligopoly',
  },
  { key: 'NO_RISK_FLAGS', label: 'No Risk Flags' },
];

function toggleItem<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

export function countActiveFilters(f: MultiFilterState): number {
  let count =
    f.risks.length +
    f.categories.length +
    f.mcTiers.length +
    f.liquidityTiers.length +
    f.accessGrades.length +
    f.routingModes.length +
    f.flags.length;
  if (f.minMcUsdM.trim() !== '') count += 1;
  if (f.minTaoIn.trim() !== '') count += 1;
  if (f.maxTop3Pct.trim() !== '') count += 1;
  if (f.minActiveMiners.trim() !== '') count += 1;
  return count;
}

export function FilterBar({
  meta,
  filters,
  expanded,
  onChange,
  onReset,
}: FilterBarProps) {
  const activeCount = countActiveFilters(filters);
  const catDist = meta.category_distribution ?? {};

  return (
    <div className="space-y-2.5">
      {/* Compact 1-click Sector / Category Strip (always visible) */}
      <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
        <button
          type="button"
          onClick={() => onChange({ ...filters, categories: [] })}
          className={`shrink-0 cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
            filters.categories.length === 0
              ? 'border-white/[0.18] bg-[#161B24] text-[#F0F6FC]'
              : 'border-white/[0.06] bg-[#11141B] text-[#8B949E] hover:border-white/[0.14] hover:text-[#E6EDF3]'
          }`}
        >
          All Sectors
        </button>

        {CATEGORY_ORDER.map((cat) => {
          const count = catDist[cat]?.count ?? 0;
          if (count === 0) return null;
          const selected = filters.categories.includes(cat);
          const dotColor = CATEGORY_ACCENT[cat];

          return (
            <button
              key={cat}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  categories: toggleItem(filters.categories, cat),
                })
              }
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition-all ${
                selected
                  ? 'border-white/[0.24] bg-[#1A202C] text-[#F0F6FC]'
                  : 'border-white/[0.06] bg-[#11141B] text-[#8B949E] hover:border-white/[0.14] hover:bg-[#161B24] hover:text-[#E6EDF3]'
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: dotColor, opacity: selected ? 1 : 0.7 }}
              />
              <span>{cat === 'Unclassified' ? 'Other' : cat}</span>
              <span className="font-mono text-[10px] text-[#6E7681] tabular-nums">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable Multi-Dimensional Filter Panel */}
      {expanded && (
        <div className="rounded-xl border border-white/[0.08] bg-[#11141B] p-4">
          <div className="mb-3.5 flex items-center justify-between border-b border-white/[0.06] pb-2.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8B949E]">
              Multi-Dimensional Filters (AND across groups · OR within group)
            </span>
            {activeCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#C9D1D9] transition-colors hover:bg-white/[0.08] hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset all ({activeCount})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {/* Market Cap (MC) Tier */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8B949E]">
                <span>Market Cap (MC)</span>
                <InfoTooltip term="MC" iconOnly />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {MC_TIER_OPTIONS.map((opt) => {
                  const active = filters.mcTiers.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          mcTiers: toggleItem(filters.mcTiers, opt.key),
                        })
                      }
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        active
                          ? 'border-white/[0.24] bg-[#1C2331] text-[#F0F6FC]'
                          : 'border-white/[0.08] bg-[#0D1016] text-[#8B949E] hover:border-white/[0.16] hover:text-[#E6EDF3]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Risk Level */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8B949E]">
                <span>Risk Level</span>
                <InfoTooltip term="Risk" iconOnly />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {RISK_ORDER.map((risk) => {
                  const active = filters.risks.includes(risk);
                  const style = RISK_STYLES[risk];
                  return (
                    <InfoTooltip key={risk} term={risk}>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            risks: toggleItem(filters.risks, risk),
                          })
                        }
                        style={
                          active
                            ? {
                                backgroundColor: style.bg,
                                borderColor: style.border,
                                color: style.text,
                              }
                            : undefined
                        }
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] transition-colors ${
                          active
                            ? ''
                            : 'border-white/[0.08] bg-[#0D1016] text-[#8B949E] hover:border-white/[0.16] hover:text-[#E6EDF3]'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: style.dot }}
                        />
                        <span>{risk}</span>
                      </button>
                    </InfoTooltip>
                  );
                })}
              </div>
            </div>

            {/* Liquidity Tier */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8B949E]">
                <span>dTAO Liquidity Tier</span>
                <InfoTooltip term="dTAO_Pool" iconOnly />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {LIQUIDITY_OPTIONS.map((opt) => {
                  const active = filters.liquidityTiers.includes(opt.key);
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          liquidityTiers: toggleItem(filters.liquidityTiers, opt.key),
                        })
                      }
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        active
                          ? 'border-white/[0.24] bg-[#1C2331] text-[#F0F6FC]'
                          : 'border-white/[0.08] bg-[#0D1016] text-[#8B949E] hover:border-white/[0.16] hover:text-[#E6EDF3]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Miner Access */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8B949E]">
                <span>Miner Access</span>
                <InfoTooltip term="Access" iconOnly />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ACCESS_OPTIONS.map((grade) => {
                  const active = filters.accessGrades.includes(grade);
                  return (
                    <InfoTooltip key={grade} term={grade}>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            accessGrades: toggleItem(filters.accessGrades, grade),
                          })
                        }
                        className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                          active
                            ? 'border-white/[0.24] bg-[#1C2331] text-[#F0F6FC]'
                            : 'border-white/[0.08] bg-[#0D1016] text-[#8B949E] hover:border-white/[0.16] hover:text-[#E6EDF3]'
                        }`}
                      >
                        {grade}
                      </button>
                    </InfoTooltip>
                  );
                })}
              </div>
            </div>

            {/* Routing Mode */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8B949E]">
                <span>IP Routing Architecture</span>
                <InfoTooltip term="Routing_Mode" iconOnly />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROUTING_OPTIONS.map((opt) => {
                  const active = filters.routingModes.includes(opt.key);
                  return (
                    <InfoTooltip key={opt.key} term={opt.key}>
                      <button
                        type="button"
                        onClick={() =>
                          onChange({
                            ...filters,
                            routingModes: toggleItem(filters.routingModes, opt.key),
                          })
                        }
                        className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                          active
                            ? 'border-white/[0.24] bg-[#1C2331] text-[#F0F6FC]'
                            : 'border-white/[0.08] bg-[#0D1016] text-[#8B949E] hover:border-white/[0.16] hover:text-[#E6EDF3]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    </InfoTooltip>
                  );
                })}
              </div>
            </div>

            {/* Rule Flags */}
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-[#8B949E]">
                <span>Rule Flags</span>
                <InfoTooltip term="Flags" iconOnly />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FLAG_OPTIONS.map((opt) => {
                  const active = filters.flags.includes(opt.key);
                  const btn = (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...filters,
                          flags: toggleItem(filters.flags, opt.key),
                        })
                      }
                      className={`cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                        active
                          ? 'border-white/[0.24] bg-[#1C2331] text-[#F0F6FC]'
                          : 'border-white/[0.08] bg-[#0D1016] text-[#8B949E] hover:border-white/[0.16] hover:text-[#E6EDF3]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                  return opt.glossary ? (
                    <InfoTooltip key={opt.key} term={opt.glossary}>
                      {btn}
                    </InfoTooltip>
                  ) : (
                    <span key={opt.key}>{btn}</span>
                  );
                })}
              </div>
            </div>

            {/* Numeric Thresholds (Full-width row with Min MC $M) */}
            <div className="md:col-span-2 lg:col-span-3">
              <div className="mb-2 text-[11px] font-medium text-[#8B949E]">
                Numeric Thresholds
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <label className="block">
                  <span className="mb-1 flex items-center gap-1 font-mono text-[10px] text-[#6E7681]">
                    <span>Min MC ($M)</span>
                    <InfoTooltip term="MC" iconOnly />
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="e.g. 5"
                    value={filters.minMcUsdM}
                    onChange={(e) =>
                      onChange({ ...filters, minMcUsdM: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-white/[0.08] bg-[#0D1016] px-2.5 font-mono text-[11px] text-[#E6EDF3] placeholder-[#484F58] tabular-nums focus:border-white/[0.22] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 flex items-center gap-1 font-mono text-[10px] text-[#6E7681]">
                    <span>Min Pool (τ)</span>
                    <InfoTooltip term="dTAO_Pool" iconOnly />
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="e.g. 5000"
                    value={filters.minTaoIn}
                    onChange={(e) =>
                      onChange({ ...filters, minTaoIn: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-white/[0.08] bg-[#0D1016] px-2.5 font-mono text-[11px] text-[#E6EDF3] placeholder-[#484F58] tabular-nums focus:border-white/[0.22] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 flex items-center gap-1 font-mono text-[10px] text-[#6E7681]">
                    <span>Max Top3 CK (%)</span>
                    <InfoTooltip term="Top3_Coldkey" iconOnly />
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="5"
                    placeholder="e.g. 50"
                    value={filters.maxTop3Pct}
                    onChange={(e) =>
                      onChange({ ...filters, maxTop3Pct: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-white/[0.08] bg-[#0D1016] px-2.5 font-mono text-[11px] text-[#E6EDF3] placeholder-[#484F58] tabular-nums focus:border-white/[0.22] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 flex items-center gap-1 font-mono text-[10px] text-[#6E7681]">
                    <span>Min Miners</span>
                    <InfoTooltip term="Miners_Coldkeys" iconOnly />
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="5"
                    placeholder="e.g. 15"
                    value={filters.minActiveMiners}
                    onChange={(e) =>
                      onChange({ ...filters, minActiveMiners: e.target.value })
                    }
                    className="h-8 w-full rounded-md border border-white/[0.08] bg-[#0D1016] px-2.5 font-mono text-[11px] text-[#E6EDF3] placeholder-[#484F58] tabular-nums focus:border-white/[0.22] focus:outline-none"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Active filter summary chips (when collapsed) */}
      {activeCount > 0 && !expanded && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-[11px] text-[#6E7681]">Active:</span>
          {filters.mcTiers.map((m) => (
            <ActiveChip
              key={`mc-${m}`}
              label={`MC: ${m}`}
              onRemove={() =>
                onChange({
                  ...filters,
                  mcTiers: filters.mcTiers.filter((x) => x !== m),
                })
              }
            />
          ))}
          {filters.risks.map((r: RiskLevel) => (
            <ActiveChip
              key={`r-${r}`}
              label={`Risk: ${r}`}
              onRemove={() =>
                onChange({
                  ...filters,
                  risks: filters.risks.filter((x) => x !== r),
                })
              }
            />
          ))}
          {filters.categories.map((c: SubnetCategory) => (
            <ActiveChip
              key={`c-${c}`}
              label={`Sector: ${c}`}
              onRemove={() =>
                onChange({
                  ...filters,
                  categories: filters.categories.filter((x) => x !== c),
                })
              }
            />
          ))}
          {filters.liquidityTiers.map((l) => (
            <ActiveChip
              key={`l-${l}`}
              label={`Pool: ${l}`}
              onRemove={() =>
                onChange({
                  ...filters,
                  liquidityTiers: filters.liquidityTiers.filter((x) => x !== l),
                })
              }
            />
          ))}
          {filters.accessGrades.map((g) => (
            <ActiveChip
              key={`g-${g}`}
              label={`Access: ${g}`}
              onRemove={() =>
                onChange({
                  ...filters,
                  accessGrades: filters.accessGrades.filter((x) => x !== g),
                })
              }
            />
          ))}
          {filters.routingModes.map((m) => (
            <ActiveChip
              key={`m-${m}`}
              label={m}
              onRemove={() =>
                onChange({
                  ...filters,
                  routingModes: filters.routingModes.filter((x) => x !== m),
                })
              }
            />
          ))}
          {filters.flags.map((fl) => (
            <ActiveChip
              key={`fl-${fl}`}
              label={`Flag: ${fl === 'Owner_Dominated_Challenge_Needed' ? 'Owner_Dominated' : fl === 'NO_RISK_FLAGS' ? 'No Risk Flags' : fl}`}
              onRemove={() =>
                onChange({
                  ...filters,
                  flags: filters.flags.filter((x) => x !== fl),
                })
              }
            />
          ))}
          {filters.minMcUsdM.trim() !== '' && (
            <ActiveChip
              label={`MC ≥ $${filters.minMcUsdM}M`}
              onRemove={() => onChange({ ...filters, minMcUsdM: '' })}
            />
          )}
          {filters.minTaoIn.trim() !== '' && (
            <ActiveChip
              label={`Pool ≥ ${filters.minTaoIn} τ`}
              onRemove={() => onChange({ ...filters, minTaoIn: '' })}
            />
          )}
          {filters.maxTop3Pct.trim() !== '' && (
            <ActiveChip
              label={`Top3 ≤ ${filters.maxTop3Pct}%`}
              onRemove={() => onChange({ ...filters, maxTop3Pct: '' })}
            />
          )}
          {filters.minActiveMiners.trim() !== '' && (
            <ActiveChip
              label={`Miners ≥ ${filters.minActiveMiners}`}
              onRemove={() => onChange({ ...filters, minActiveMiners: '' })}
            />
          )}
          <button
            type="button"
            onClick={onReset}
            className="ml-1 cursor-pointer font-mono text-[11px] text-[#8B949E] underline decoration-white/20 underline-offset-2 hover:text-[#F0F6FC]"
          >
            Reset all
          </button>
        </div>
      )}
    </div>
  );
}

function ActiveChip({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.1] bg-[#161B24] px-2 py-0.5 font-mono text-[11px] text-[#C9D1D9]">
      <span>{label}</span>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove filter ${label}`}
        className="cursor-pointer text-[#6E7681] hover:text-[#F0F6FC]"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}
