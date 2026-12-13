import { useState } from 'react';
import { X } from 'lucide-react';
import type { RiskLevel, ScanMeta } from '../types/subnet';
import { RISK_ORDER, RISK_STYLES } from '../lib/format';

interface RiskDistributionBarProps {
  meta: ScanMeta;
  selectedRisks: RiskLevel[];
  onToggleRisk: (risk: RiskLevel) => void;
  onClearRisks: () => void;
}

export function RiskDistributionBar({
  meta,
  selectedRisks,
  onToggleRisk,
  onClearRisks,
}: RiskDistributionBarProps) {
  const [hoveredRisk, setHoveredRisk] = useState<RiskLevel | null>(null);

  const total = meta.total_active_subnets || 1;
  const offchainPct = meta.architecture_distribution?.Offchain_Routing?.pct ?? 0;
  const onchainPct = meta.architecture_distribution?.Onchain_Axon?.pct ?? 0;
  const hasSelection = selectedRisks.length > 0;

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#11141B] p-4 sm:p-5">
      {/* Header row */}
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#8B949E]">
            Network Risk Distribution
          </h2>
          {hasSelection && (
            <button
              type="button"
              onClick={onClearRisks}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[11px] text-[#C9D1D9] transition-colors hover:bg-white/[0.08]"
            >
              <span>Risk: {selectedRisks.join(', ')}</span>
              <X className="h-3 w-3 text-[#8B949E]" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px] text-[#8B949E] tabular-nums">
          <span>
            Offchain_Routing{' '}
            <span className="text-[#C9D1D9]">{offchainPct.toFixed(1)}%</span>
          </span>
          <span className="text-white/15">|</span>
          <span>
            Onchain_Axon{' '}
            <span className="text-[#C9D1D9]">{onchainPct.toFixed(1)}%</span>
          </span>
        </div>
      </div>

      {/* Horizontal segmented progress bar */}
      <div
        className="flex h-3 w-full overflow-hidden rounded-full bg-white/[0.04] p-[1px]"
        role="group"
        aria-label="Filter subnets by risk level"
      >
        <div className="flex h-full w-full gap-[2px] overflow-hidden rounded-full">
          {RISK_ORDER.map((risk) => {
            const bucket = meta.risk_distribution?.[risk] ?? { count: 0, pct: 0 };
            const widthPct = (bucket.count / total) * 100;
            const style = RISK_STYLES[risk];
            const isSelected = selectedRisks.includes(risk);
            const isHovered = hoveredRisk === risk;
            const isDimmed = hasSelection && !isSelected;

            return (
              <button
                key={risk}
                type="button"
                onClick={() => onToggleRisk(risk)}
                onMouseEnter={() => setHoveredRisk(risk)}
                onMouseLeave={() => setHoveredRisk(null)}
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: isHovered || isSelected ? style.barHover : style.bar,
                  opacity: isDimmed ? 0.28 : isHovered || isSelected ? 1 : 0.82,
                }}
                title={`${risk}: ${bucket.count} subnets (${bucket.pct.toFixed(1)}%) — Click to toggle filter`}
                className={`h-full cursor-pointer transition-all duration-200 focus:outline-none ${
                  isSelected ? 'ring-1 ring-inset ring-white/50' : ''
                }`}
              />
            );
          })}
        </div>
      </div>

      {/* Interactive legend row */}
      <div className="mt-3.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {RISK_ORDER.map((risk) => {
          const bucket = meta.risk_distribution?.[risk] ?? { count: 0, pct: 0 };
          const style = RISK_STYLES[risk];
          const isSelected = selectedRisks.includes(risk);
          const isHovered = hoveredRisk === risk;

          return (
            <button
              key={risk}
              type="button"
              onClick={() => onToggleRisk(risk)}
              onMouseEnter={() => setHoveredRisk(risk)}
              onMouseLeave={() => setHoveredRisk(null)}
              style={{
                borderColor: isSelected
                  ? style.border
                  : isHovered
                    ? 'rgba(255,255,255,0.14)'
                    : 'rgba(255,255,255,0.06)',
                backgroundColor: isSelected
                  ? style.bg
                  : isHovered
                    ? '#161B24'
                    : 'rgba(255,255,255,0.015)',
              }}
              className="group flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left transition-all duration-150"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full transition-transform duration-150 group-hover:scale-110"
                  style={{ backgroundColor: style.dot }}
                />
                <span
                  className="truncate text-[12px] font-medium transition-colors"
                  style={{ color: isSelected ? style.text : '#C9D1D9' }}
                >
                  {risk}
                </span>
              </div>

              <div className="ml-2 flex shrink-0 items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-[13px] font-semibold text-[#F0F6FC]">
                  {bucket.count}
                </span>
                <span className="text-[11px] text-[#8B949E]">
                  {bucket.pct.toFixed(1)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
