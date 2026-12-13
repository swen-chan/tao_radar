import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { PerspectiveMode, SubnetRecord } from '../types/subnet';
import { RISK_STYLES } from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

export interface QuickPreset {
  netuid: number;
  label: string;
}

export const QUICK_BENCHMARKS: QuickPreset[] = [
  { netuid: 61, label: 'SN61 RedTeam' },
  { netuid: 5, label: 'SN5 Hone' },
  { netuid: 83, label: 'SN83 CliqueAI' },
  { netuid: 33, label: 'SN33' },
  { netuid: 44, label: 'SN44 Score' },
];

interface ToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  perspective: PerspectiveMode;
  onPerspectiveChange: (mode: PerspectiveMode) => void;
  filtersExpanded: boolean;
  onToggleFilters: () => void;
  activeFilterCount: number;
  subnetsById: Map<number, SubnetRecord>;
  activeNetuid: number | null;
  onQuickOpen: (subnet: SubnetRecord) => void;
}

export function Toolbar({
  searchQuery,
  onSearchChange,
  perspective,
  onPerspectiveChange,
  filtersExpanded,
  onToggleFilters,
  activeFilterCount,
  subnetsById,
  activeNetuid,
  onQuickOpen,
}: ToolbarProps) {
  return (
    <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
      {/* Left: Search + Perspective Pill + Multi-Filter Toggle */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:w-[240px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6E7681]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter NetUID, name, sector..."
            aria-label="Search subnets by NetUID, name, or sector"
            className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#11141B] pl-8.5 pr-8 text-[13px] text-[#E6EDF3] placeholder-[#6E7681] transition-colors focus:border-white/[0.2] focus:bg-[#141821] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#6E7681] hover:text-[#C9D1D9]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Capsule Perspective Toggle with hover explanations */}
        <div
          className="inline-flex h-9 items-center rounded-lg border border-white/[0.08] bg-[#11141B] p-0.5"
          role="tablist"
          aria-label="Evaluation perspective"
        >
          <InfoTooltip term="dTAO_Staker">
            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'staker'}
              onClick={() => onPerspectiveChange('staker')}
              className={`h-8 cursor-pointer rounded-md px-3 text-[12px] font-medium transition-all duration-150 ${
                perspective === 'staker'
                  ? 'bg-[#1D2330] text-[#F0F6FC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#8B949E] hover:text-[#C9D1D9]'
              }`}
            >
              dTAO Staker
            </button>
          </InfoTooltip>
          <InfoTooltip term="Miner_Access">
            <button
              type="button"
              role="tab"
              aria-selected={perspective === 'miner'}
              onClick={() => onPerspectiveChange('miner')}
              className={`h-8 cursor-pointer rounded-md px-3 text-[12px] font-medium transition-all duration-150 ${
                perspective === 'miner'
                  ? 'bg-[#1D2330] text-[#F0F6FC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#8B949E] hover:text-[#C9D1D9]'
              }`}
            >
              Miner Access
            </button>
          </InfoTooltip>
        </div>

        {/* Multi-Dimensional Filter Toggle Button */}
        <button
          type="button"
          onClick={onToggleFilters}
          aria-expanded={filtersExpanded}
          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border px-3 text-[12px] font-medium transition-all duration-150 ${
            filtersExpanded || activeFilterCount > 0
              ? 'border-white/[0.2] bg-[#161B24] text-[#F0F6FC]'
              : 'border-white/[0.08] bg-[#11141B] text-[#8B949E] hover:border-white/[0.16] hover:bg-[#161B24] hover:text-[#E6EDF3]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="rounded bg-white/[0.1] px-1.5 py-0.2 font-mono text-[10px] text-[#F0F6FC] tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Right: 5 understated quick benchmark jump chips */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-[11px] font-medium text-[#6E7681]">
          Inspect:
        </span>
        {QUICK_BENCHMARKS.map((preset) => {
          const record = subnetsById.get(preset.netuid);
          if (!record) return null;
          const dotColor = RISK_STYLES[record.risk_level]?.dot ?? '#8B949E';
          const isOpen = activeNetuid === preset.netuid;

          return (
            <button
              key={preset.netuid}
              type="button"
              onClick={() => onQuickOpen(record)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-all duration-150 ${
                isOpen
                  ? 'border-white/[0.22] bg-[#161B24] text-[#F0F6FC]'
                  : 'border-white/[0.07] bg-[#11141B] text-[#8B949E] hover:border-white/[0.15] hover:bg-[#161B24] hover:text-[#E6EDF3]'
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: dotColor }}
              />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
