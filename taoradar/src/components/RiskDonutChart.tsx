import { useState } from 'react';
import { X } from 'lucide-react';
import type { RiskLevel, ScanMeta } from '../types/subnet';
import { RISK_ORDER, RISK_STYLES } from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

interface RiskDonutChartProps {
  meta: ScanMeta;
  selectedRisks: RiskLevel[];
  onToggleRisk: (risk: RiskLevel) => void;
  onClearRisks: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const gap = 1.6;
  const s = startAngle + gap / 2;
  const e = Math.max(s + 0.5, endAngle - gap / 2);
  const largeArc = e - s > 180 ? 1 : 0;

  const p1 = polarToCartesian(cx, cy, outerR, s);
  const p2 = polarToCartesian(cx, cy, outerR, e);
  const p3 = polarToCartesian(cx, cy, innerR, e);
  const p4 = polarToCartesian(cx, cy, innerR, s);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

export function RiskDonutChart({
  meta,
  selectedRisks,
  onToggleRisk,
  onClearRisks,
}: RiskDonutChartProps) {
  const [hoveredRisk, setHoveredRisk] = useState<RiskLevel | null>(null);

  const total = meta.total_active_subnets || 1;
  const offchainPct = meta.architecture_distribution?.Offchain_Routing?.pct ?? 0;
  const onchainPct = meta.architecture_distribution?.Onchain_Axon?.pct ?? 0;
  const hasSelection = selectedRisks.length > 0;

  // Compute slice angles
  let cursor = 0;
  const slices = RISK_ORDER.map((risk) => {
    const bucket = meta.risk_distribution?.[risk] ?? { count: 0, pct: 0 };
    const sweep = (bucket.count / total) * 360;
    const startAngle = cursor;
    const endAngle = cursor + sweep;
    cursor = endAngle;
    return { risk, bucket, startAngle, endAngle };
  });

  // Center display priority: hovered slice -> single selected slice -> network total
  const focusedRisk =
    hoveredRisk ?? (selectedRisks.length === 1 ? selectedRisks[0] : null);
  const focusedBucket = focusedRisk
    ? (meta.risk_distribution?.[focusedRisk] ?? { count: 0, pct: 0 })
    : null;
  const focusedStyle = focusedRisk ? RISK_STYLES[focusedRisk] : null;

  return (
    <section className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11141B] p-4 sm:p-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <h2 className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#C9D1D9]">
            Risk Overview
          </h2>
          <InfoTooltip term="Risk" iconOnly />
        </div>

        {hasSelection ? (
          <button
            type="button"
            onClick={onClearRisks}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[11px] text-[#C9D1D9] transition-colors hover:bg-white/[0.08]"
          >
            <span>Clear ({selectedRisks.length})</span>
            <X className="h-3 w-3 text-[#8B949E]" />
          </button>
        ) : (
          <span className="font-mono text-[10px] text-[#6E7681]">
            Click slice to filter
          </span>
        )}
      </div>

      {/* Interactive Donut Pie Chart */}
      <div className="my-3 flex items-center justify-center">
        <div className="relative h-[184px] w-[184px]">
          <svg
            viewBox="0 0 200 200"
            className="h-full w-full overflow-visible"
            role="img"
            aria-label="Subnet risk distribution donut chart"
          >
            {slices.map(({ risk, startAngle, endAngle }) => {
              const style = RISK_STYLES[risk];
              const isSelected = selectedRisks.includes(risk);
              const isHovered = hoveredRisk === risk;
              const isDimmed = hasSelection && !isSelected && !isHovered;

              const outerR = isHovered || isSelected ? 88 : 83;
              const innerR = 59;
              const path = describeDonutArc(
                100,
                100,
                innerR,
                outerR,
                startAngle,
                endAngle
              );

              return (
                <path
                  key={risk}
                  d={path}
                  fill={isHovered || isSelected ? style.barHover : style.bar}
                  fillOpacity={isDimmed ? 0.25 : isHovered || isSelected ? 0.96 : 0.82}
                  stroke={isSelected ? 'rgba(255,255,255,0.45)' : 'none'}
                  strokeWidth={isSelected ? 1.2 : 0}
                  onMouseEnter={() => setHoveredRisk(risk)}
                  onMouseLeave={() => setHoveredRisk(null)}
                  onClick={() => onToggleRisk(risk)}
                  className="cursor-pointer transition-all duration-200"
                />
              );
            })}
          </svg>

          {/* Center Readout */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            {focusedRisk && focusedBucket && focusedStyle ? (
              <>
                <span
                  className="font-mono text-[24px] font-semibold leading-none tabular-nums"
                  style={{ color: focusedStyle.text }}
                >
                  {focusedBucket.pct.toFixed(1)}%
                </span>
                <span className="mt-1.5 text-[11px] font-medium text-[#E6EDF3]">
                  {focusedRisk}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-[#8B949E] tabular-nums">
                  {focusedBucket.count} / {total}
                </span>
              </>
            ) : (
              <>
                <span className="font-mono text-[26px] font-semibold leading-none text-[#F0F6FC] tabular-nums">
                  {total}
                </span>
                <span className="mt-1.5 text-[11px] text-[#8B949E]">
                  Active Subnets
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 4 Interactive Risk Breakdown Rows (each with 'i' tooltip) */}
      <div className="space-y-1.5">
        {RISK_ORDER.map((risk) => {
          const bucket = meta.risk_distribution?.[risk] ?? { count: 0, pct: 0 };
          const style = RISK_STYLES[risk];
          const isSelected = selectedRisks.includes(risk);
          const isHovered = hoveredRisk === risk;

          return (
            <div
              key={risk}
              onMouseEnter={() => setHoveredRisk(risk)}
              onMouseLeave={() => setHoveredRisk(null)}
              onClick={() => onToggleRisk(risk)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleRisk(risk);
                }
              }}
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
              className="flex cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 transition-all duration-150"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: style.dot }}
                />
                <span
                  className="truncate text-[12px] font-medium"
                  style={{ color: isSelected ? style.text : '#C9D1D9' }}
                >
                  {risk}
                </span>
                <InfoTooltip term={risk} iconOnly />
              </div>

              <div className="ml-2 flex shrink-0 items-baseline gap-2 font-mono tabular-nums">
                <span className="text-[12px] font-semibold text-[#F0F6FC]">
                  {bucket.count}
                </span>
                <span className="w-[40px] text-right text-[11px] text-[#8B949E]">
                  {bucket.pct.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Architecture Footer with Tooltips */}
      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 font-mono text-[10px] text-[#8B949E] tabular-nums">
        <span className="inline-flex items-center gap-1">
          <span>Offchain_Routing</span>
          <InfoTooltip term="Offchain_Routing" iconOnly />
          <span className="text-[#C9D1D9]">{offchainPct.toFixed(1)}%</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <span>Onchain_Axon</span>
          <InfoTooltip term="Onchain_Axon" iconOnly />
          <span className="text-[#C9D1D9]">{onchainPct.toFixed(1)}%</span>
        </span>
      </div>
    </section>
  );
}
