import { useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Eye, Filter } from 'lucide-react';
import type { SubnetCategory, SubnetRecord } from '../types/subnet';
import {
  CATEGORY_ACCENT,
  CATEGORY_ORDER,
  CATEGORY_SHORT,
  RISK_STYLES,
  formatTao,
  formatUsdCompact,
  getSubnetPrimaryUrl,
} from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

interface EcosystemMapProps {
  subnets: SubnetRecord[];
  totalMcUsd: number;
  onFilterByCategory: (cat: SubnetCategory) => void;
  onInspectSubnet: (subnet: SubnetRecord) => void;
}

// Curated Bittensor AI value-chain links between sectors
const SECTOR_EDGES: { from: SubnetCategory; to: SubnetCategory; dur: number }[] = [
  { from: 'Compute & Infra', to: 'Inference & LLM', dur: 4.2 },
  { from: 'Compute & Infra', to: 'Training & RL', dur: 5.0 },
  { from: 'Training & RL', to: 'Inference & LLM', dur: 4.6 },
  { from: 'Training & RL', to: 'Agents & Coding', dur: 5.4 },
  { from: 'Inference & LLM', to: 'Agents & Coding', dur: 4.8 },
  { from: 'Data & Search', to: 'Training & RL', dur: 5.8 },
  { from: 'Data & Search', to: 'DeFi & Trading', dur: 6.2 },
  { from: 'Security & Privacy', to: 'Agents & Coding', dur: 5.2 },
  { from: 'Inference & LLM', to: 'Media & Vision', dur: 4.4 },
  { from: 'Training & RL', to: 'Science & Robotics', dur: 5.6 },
  { from: 'Compute & Infra', to: 'Science & Robotics', dur: 6.0 },
];

// Balanced constellation layout in 800x400 SVG canvas (ample spacing so zero bubbles collide)
const SECTOR_COORDS: Record<SubnetCategory, { x: number; y: number }> = {
  'Training & RL': { x: 400, y: 66 },
  'Inference & LLM': { x: 248, y: 112 },
  'Compute & Infra': { x: 552, y: 112 },
  'Media & Vision': { x: 118, y: 86 },
  Unclassified: { x: 688, y: 86 },
  'Agents & Coding': { x: 146, y: 214 },
  'DeFi & Trading': { x: 654, y: 214 },
  'Data & Search': { x: 248, y: 318 },
  'Science & Robotics': { x: 552, y: 318 },
  'Security & Privacy': { x: 400, y: 340 },
};

interface PackedNode {
  subnet: SubnetRecord;
  x: number;
  y: number;
  r: number;
}

/** Deterministic non-overlapping circle packing around canvas center (400, 200) */
function packSubnets(items: SubnetRecord[]): PackedNode[] {
  if (items.length === 0) return [];
  const sorted = [...items].sort(
    (a, b) => (b.market_cap_usd ?? 0) - (a.market_cap_usd ?? 0)
  );
  const maxMc = Math.max(...sorted.map((s) => s.market_cap_usd ?? 0), 1);
  const count = sorted.length;

  const maxR = count <= 10 ? 54 : count <= 18 ? 46 : 41;
  const minR = count <= 10 ? 20 : count <= 18 ? 17 : 15;

  const radii = sorted.map((s) => {
    const mc = Math.max(0, s.market_cap_usd ?? 0);
    return minR + Math.sqrt(mc / maxMc) * (maxR - minR);
  });

  const cx = 400;
  const cy = 200;
  const padding = 9;
  const placed: PackedNode[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const r = radii[i];
    if (i === 0) {
      placed.push({ subnet: sorted[i], x: cx, y: cy, r });
      continue;
    }

    let bestX = cx;
    let bestY = cy;
    let found = false;

    for (let step = 1; step < 900; step++) {
      const angle = step * 0.42 + i * 2.39996;
      const dist = 12 + step * 0.42;
      const candX = cx + Math.cos(angle) * dist * 1.48;
      const candY = cy + Math.sin(angle) * dist * 0.88;

      if (
        candX - r < 26 ||
        candX + r > 774 ||
        candY - r < 26 ||
        candY + r > 374
      ) {
        continue;
      }

      let collides = false;
      for (const p of placed) {
        const dx = candX - p.x;
        const dy = candY - p.y;
        const minDist = r + p.r + padding;
        if (dx * dx + dy * dy < minDist * minDist) {
          collides = true;
          break;
        }
      }

      if (!collides) {
        bestX = candX;
        bestY = candY;
        found = true;
        break;
      }
    }

    if (!found) {
      const fallbackAngle = (i / sorted.length) * Math.PI * 2;
      bestX = Math.max(40, Math.min(760, cx + Math.cos(fallbackAngle) * 260));
      bestY = Math.max(40, Math.min(360, cy + Math.sin(fallbackAngle) * 130));
    }

    placed.push({ subnet: sorted[i], x: bestX, y: bestY, r });
  }

  return placed;
}

export function EcosystemMap({
  subnets,
  totalMcUsd,
  onFilterByCategory,
  onInspectSubnet,
}: EcosystemMapProps) {
  const [activeCategory, setActiveCategory] = useState<SubnetCategory | null>(
    null
  );
  const [hoveredSector, setHoveredSector] = useState<SubnetCategory | null>(
    null
  );
  const [hoveredSubnet, setHoveredSubnet] = useState<SubnetRecord | null>(null);

  const sectorStats = useMemo(() => {
    const map = new Map<
      SubnetCategory,
      {
        category: SubnetCategory;
        items: SubnetRecord[];
        mcUsd: number;
        healthyCount: number;
        highRiskCount: number;
      }
    >();

    for (const cat of CATEGORY_ORDER) {
      map.set(cat, {
        category: cat,
        items: [],
        mcUsd: 0,
        healthyCount: 0,
        highRiskCount: 0,
      });
    }

    for (const s of subnets) {
      const cat: SubnetCategory = s.category ?? 'Unclassified';
      const entry = map.get(cat);
      if (!entry) continue;
      entry.items.push(s);
      entry.mcUsd += s.market_cap_usd ?? 0;
      if (s.risk_level === 'Healthy') entry.healthyCount += 1;
      if (s.risk_level === 'High Risk') entry.highRiskCount += 1;
    }

    const list = Array.from(map.values()).filter((x) => x.items.length > 0);
    const maxSectorMc = Math.max(...list.map((x) => x.mcUsd), 1);

    return { map, list, maxSectorMc };
  }, [subnets]);

  const connectedSectors = useMemo(() => {
    const set = new Set<SubnetCategory>();
    if (!hoveredSector) return set;
    set.add(hoveredSector);
    for (const edge of SECTOR_EDGES) {
      if (edge.from === hoveredSector) set.add(edge.to);
      if (edge.to === hoveredSector) set.add(edge.from);
    }
    return set;
  }, [hoveredSector]);

  const drilledNodes = useMemo(() => {
    if (!activeCategory) return [];
    const items = sectorStats.map.get(activeCategory)?.items ?? [];
    return packSubnets(items);
  }, [activeCategory, sectorStats]);

  const activeSectorInfo = activeCategory
    ? sectorStats.map.get(activeCategory)
    : null;
  const hoveredSectorInfo = hoveredSector
    ? sectorStats.map.get(hoveredSector)
    : null;

  const displaySectorTitle = (cat: SubnetCategory) =>
    cat === 'Unclassified' ? 'Other (Unclassified)' : cat;

  return (
    <section className="flex flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#11141B]">
      {/* Top Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          {activeCategory ? (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(null);
                  setHoveredSubnet(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-white/[0.1] bg-white/[0.04] px-2 py-1 text-[11px] font-medium text-[#E6EDF3] transition-colors hover:bg-white/[0.09]"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>All Sectors</span>
              </button>
              <span className="text-white/20">/</span>
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: CATEGORY_ACCENT[activeCategory] }}
              />
              <h2 className="text-[13px] font-semibold text-[#F0F6FC]">
                {displaySectorTitle(activeCategory)}
              </h2>
              <span className="font-mono text-[11px] text-[#8B949E] tabular-nums">
                {activeSectorInfo?.items.length ?? 0} subnets · MC{' '}
                {formatUsdCompact(activeSectorInfo?.mcUsd)}
              </span>
            </>
          ) : (
            <>
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#34D399] opacity-55" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#34D399]" />
              </span>
              <h2 className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#E6EDF3]">
                Bittensor Live Ecosystem Map
              </h2>
              <InfoTooltip
                term="MC"
                custom={{
                  title: 'Live Bittensor Ecosystem Map',
                  body: 'Groups all 137 active subnets into 9 AI service sectors plus Other (unclassified/empty-metadata subnets) with animated value-chain links. Bubble area is proportional to Market Cap (MC): click any sector to drill into its subnets, then click any subnet bubble to visit its website.',
                }}
                iconOnly
              />
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {activeCategory ? (
            <button
              type="button"
              onClick={() => onFilterByCategory(activeCategory)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/[0.1] bg-[#161B24] px-2.5 py-1 text-[11px] font-medium text-[#C9D1D9] transition-colors hover:border-white/[0.2] hover:text-white"
            >
              <Filter className="h-3 w-3" />
              <span>Filter Table</span>
            </button>
          ) : (
            <span className="font-mono text-[11px] text-[#6E7681]">
              Area ∝ Market Cap · Click sector to drill down
            </span>
          )}
        </div>
      </div>

      {/* Main Interactive SVG Canvas */}
      <div className="relative flex-1 overflow-hidden bg-[#0A0D13]">
        {/* Ambient radial depth vignette */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(52, 211, 153, 0.055) 0%, rgba(17, 20, 27, 0.25) 48%, rgba(10, 12, 16, 0.85) 100%)',
          }}
        />
        {/* Subtle technical dot matrix */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.12) 0.85px, transparent 0.85px)',
            backgroundSize: '26px 26px',
          }}
        />

        <svg
          viewBox="0 0 800 400"
          className="relative z-10 h-[330px] w-full select-none sm:h-[380px]"
          role="img"
          aria-label={
            activeCategory
              ? `${activeCategory} subnet market cap network`
              : 'Bittensor live ecosystem sector network map'
          }
        >
          <defs>
            {/* Radar Sweep Conic-Like Wedge Gradient */}
            <linearGradient id="radarSweepBeam" x1="400" y1="200" x2="540" y2="55" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.16" />
              <stop offset="65%" stopColor="#34D399" stopOpacity="0.04" />
              <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
            </linearGradient>

            {/* Hub Core Gradient */}
            <radialGradient id="hubOrbGrad" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#1F2937" />
              <stop offset="60%" stopColor="#11141B" />
              <stop offset="100%" stopColor="#090C11" />
            </radialGradient>

            {/* Soft Glow Filter for hovered/active elements */}
            <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>

            {/* Per-category dimensional radial gradients */}
            {CATEGORY_ORDER.map((cat) => {
              const color = CATEGORY_ACCENT[cat];
              const safeId = `orb-${cat.replace(/[^a-zA-Z0-9]/g, '')}`;
              return (
                <radialGradient key={safeId} id={safeId} cx="32%" cy="28%" r="72%">
                  <stop offset="0%" stopColor={color} stopOpacity="0.30" />
                  <stop offset="58%" stopColor="#131822" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#0B0E14" stopOpacity="0.98" />
                </radialGradient>
              );
            })}
          </defs>

          {!activeCategory ? (
            /* ================= LEVEL 1: DYNAMIC MACRO SECTOR NETWORK ================= */
            <g>
              {/* Concentric telemetry radar rings */}
              <circle
                cx="400"
                cy="200"
                r="92"
                fill="none"
                stroke="rgba(255,255,255,0.045)"
                strokeDasharray="2 5"
              />
              <circle
                cx="400"
                cy="200"
                r="165"
                fill="none"
                stroke="rgba(255,255,255,0.04)"
                strokeDasharray="3 6"
              />
              <circle
                cx="400"
                cy="200"
                r="245"
                fill="none"
                stroke="rgba(255,255,255,0.025)"
              />

              {/* Rotating ambient radar sweep beam */}
              <g className="animate-radar-spin">
                <path
                  d="M 400 200 L 400 18 A 182 182 0 0 1 555 105 Z"
                  fill="url(#radarSweepBeam)"
                />
                <line
                  x1="400"
                  y1="200"
                  x2="555"
                  y2="105"
                  stroke="#34D399"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
              </g>

              {/* Root-to-sector radial links */}
              {sectorStats.list.map(({ category }) => {
                const pos = SECTOR_COORDS[category];
                const isLit = !hoveredSector || connectedSectors.has(category);
                return (
                  <line
                    key={`root-${category}`}
                    x1={400}
                    y1={200}
                    x2={pos.x}
                    y2={pos.y}
                    stroke={
                      hoveredSector === category
                        ? CATEGORY_ACCENT[category]
                        : 'rgba(255,255,255,0.075)'
                    }
                    strokeOpacity={isLit ? 0.5 : 0.08}
                    strokeWidth={hoveredSector === category ? 1.5 : 0.9}
                    className="transition-all duration-200"
                  />
                );
              })}

              {/* Inter-sector ecosystem value-chain curves + animated data pulses */}
              {SECTOR_EDGES.map((edge, idx) => {
                const pa = SECTOR_COORDS[edge.from];
                const pb = SECTOR_COORDS[edge.to];
                const isActiveEdge =
                  hoveredSector === edge.from || hoveredSector === edge.to;
                const isDimmed = hoveredSector !== null && !isActiveEdge;
                const mx = (pa.x + pb.x) / 2;
                const my = (pa.y + pb.y) / 2 - 16;
                const pathD = `M ${pa.x} ${pa.y} Q ${mx} ${my} ${pb.x} ${pb.y}`;
                const pulseColor = isActiveEdge
                  ? CATEGORY_ACCENT[hoveredSector!]
                  : CATEGORY_ACCENT[edge.from];

                return (
                  <g key={`${edge.from}-${edge.to}`}>
                    <path
                      d={pathD}
                      fill="none"
                      stroke={
                        isActiveEdge
                          ? CATEGORY_ACCENT[hoveredSector!]
                          : 'rgba(255,255,255,0.12)'
                      }
                      strokeOpacity={isDimmed ? 0.05 : isActiveEdge ? 0.72 : 0.24}
                      strokeWidth={isActiveEdge ? 1.6 : 1}
                      strokeDasharray={isActiveEdge ? undefined : '3 4'}
                      className="transition-all duration-200"
                    />
                    {!isDimmed && (
                      <circle
                        r={isActiveEdge ? 2.4 : 1.7}
                        fill={pulseColor}
                        fillOpacity={isActiveEdge ? 0.95 : 0.55}
                      >
                        <animateMotion
                          dur={`${edge.dur}s`}
                          begin={`${(idx * 0.45).toFixed(2)}s`}
                          repeatCount="indefinite"
                          path={pathD}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Central Bittensor Root Hub with expanding pulse */}
              <g>
                <circle
                  cx={400}
                  cy={200}
                  r={34}
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="1.2"
                  className="animate-hub-pulse"
                />
                <circle
                  cx={400}
                  cy={200}
                  r={36}
                  fill="url(#hubOrbGrad)"
                  stroke="rgba(255,255,255,0.22)"
                  strokeWidth="1.4"
                />
                <circle
                  cx={400}
                  cy={200}
                  r={29}
                  fill="none"
                  stroke="rgba(52,211,153,0.28)"
                  strokeWidth="1"
                  strokeDasharray="2 3"
                />
                <text
                  x={400}
                  y={197}
                  textAnchor="middle"
                  fill="#F0F6FC"
                  fontSize="14.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  τ Finney
                </text>
                <text
                  x={400}
                  y={213}
                  textAnchor="middle"
                  fill="#34D399"
                  fontSize="9.5"
                  fontWeight="500"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatUsdCompact(totalMcUsd)}
                </text>
              </g>

              {/* 10 Sector Orbs (every single orb clearly named — NEVER bare numbers!) */}
              {sectorStats.list.map(({ category, items, mcUsd }, idx) => {
                const pos = SECTOR_COORDS[category];
                const color = CATEGORY_ACCENT[category];
                const safeGradId = `orb-${category.replace(/[^a-zA-Z0-9]/g, '')}`;
                const r =
                  28 + Math.sqrt(mcUsd / sectorStats.maxSectorMc) * 20;
                const isHovered = hoveredSector === category;
                const isRelated =
                  !hoveredSector || connectedSectors.has(category);
                const shortName = CATEGORY_SHORT[category];

                return (
                  <g
                    key={category}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onMouseEnter={() => setHoveredSector(category)}
                    onMouseLeave={() => setHoveredSector(null)}
                    onClick={() => {
                      setActiveCategory(category);
                      setHoveredSector(null);
                    }}
                    className="cursor-pointer transition-opacity duration-200"
                    style={{ opacity: isRelated ? 1 : 0.22 }}
                  >
                    <g
                      className="animate-node-float"
                      style={{ animationDelay: `${(idx * 0.45).toFixed(2)}s` }}
                    >
                      {/* Hover halo */}
                      {isHovered && (
                        <circle
                          r={r + 8}
                          fill={color}
                          fillOpacity="0.12"
                          stroke={color}
                          strokeOpacity="0.45"
                          strokeWidth="1.1"
                          filter="url(#softGlow)"
                        />
                      )}

                      {/* Dimensional glass orb */}
                      <circle
                        r={r}
                        fill={`url(#${safeGradId})`}
                        stroke={color}
                        strokeOpacity={isHovered ? 0.95 : 0.55}
                        strokeWidth={isHovered ? 1.9 : 1.25}
                      />
                      {/* Specular inner rim */}
                      <circle
                        r={r - 2.2}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="0.75"
                      />

                      {/* Subtle orbiting risk-colored micro-dots around rim */}
                      {items.slice(0, 12).map((sub, sIdx) => {
                        const angle =
                          (sIdx / Math.min(items.length, 12)) * Math.PI * 2 -
                          Math.PI / 2;
                        const dx = Math.cos(angle) * (r + 4);
                        const dy = Math.sin(angle) * (r + 4);
                        const dotColor =
                          RISK_STYLES[sub.risk_level]?.dot ?? '#8B949E';
                        return (
                          <circle
                            key={sub.netuid}
                            cx={dx}
                            cy={dy}
                            r={1.7}
                            fill={dotColor}
                            fillOpacity={isHovered ? 0.95 : 0.62}
                          />
                        );
                      })}

                      {/* Crisp readable Category Name + MC · count inside EVERY orb */}
                      <text
                        y={-3}
                        textAnchor="middle"
                        fill="#F0F6FC"
                        fontSize={r >= 35 ? '11' : '9.8'}
                        fontWeight="600"
                        fontFamily="Inter, sans-serif"
                      >
                        {shortName}
                      </text>
                      <text
                        y={10}
                        textAnchor="middle"
                        fill="#9DA7B3"
                        fontSize={r >= 35 ? '9' : '8.2'}
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {formatUsdCompact(mcUsd)} · {items.length}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          ) : (
            /* ================= LEVEL 2: SECTOR DRILL-DOWN SUBNET NETWORK ================= */
            <g>
              {/* Soft hub connection lines + live flow particles */}
              {drilledNodes.map((node, idx) => {
                if (idx === 0) return null;
                const center = drilledNodes[0];
                const isLit = hoveredSubnet?.netuid === node.subnet.netuid;
                const pathD = `M ${center.x} ${center.y} L ${node.x} ${node.y}`;
                return (
                  <g key={`link-${node.subnet.netuid}`}>
                    <line
                      x1={center.x}
                      y1={center.y}
                      x2={node.x}
                      y2={node.y}
                      stroke={
                        isLit
                          ? CATEGORY_ACCENT[activeCategory]
                          : 'rgba(255,255,255,0.08)'
                      }
                      strokeOpacity={isLit ? 0.7 : 0.35}
                      strokeWidth={isLit ? 1.5 : 0.9}
                    />
                    {idx <= 8 && (
                      <circle
                        r="1.5"
                        fill={CATEGORY_ACCENT[activeCategory]}
                        fillOpacity="0.65"
                      >
                        <animateMotion
                          dur={`${3.5 + (idx % 4) * 0.7}s`}
                          begin={`${(idx * 0.3).toFixed(2)}s`}
                          repeatCount="indefinite"
                          path={pathD}
                        />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* Subnet Bubbles (Area proportional to Market Cap; click opens official website) */}
              {drilledNodes.map(({ subnet, x, y, r }, idx) => {
                const risk =
                  RISK_STYLES[subnet.risk_level] ?? RISK_STYLES['Medium Risk'];
                const isHovered = hoveredSubnet?.netuid === subnet.netuid;
                const primaryLink = getSubnetPrimaryUrl(subnet);

                return (
                  <a
                    key={subnet.netuid}
                    href={primaryLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setHoveredSubnet(subnet)}
                    onMouseLeave={() => setHoveredSubnet(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <g transform={`translate(${x}, ${y})`}>
                      <g
                        className="animate-bubble-enter"
                        style={{ animationDelay: `${Math.min(idx * 22, 320)}ms` }}
                      >
                        {isHovered && (
                          <circle
                            r={r + 6}
                            fill={risk.dot}
                            fillOpacity="0.14"
                            stroke={risk.dot}
                            strokeOpacity="0.55"
                            strokeWidth="1.2"
                            filter="url(#softGlow)"
                          />
                        )}

                        <circle
                          r={r}
                          fill="#11141B"
                          stroke={risk.dot}
                          strokeOpacity={isHovered ? 0.96 : 0.6}
                          strokeWidth={isHovered ? 2 : 1.3}
                        />
                        <circle
                          r={Math.max(r - 1.5, 4)}
                          fill={risk.dot}
                          fillOpacity={isHovered ? 0.22 : 0.1}
                        />

                        {r >= 31 ? (
                          <>
                            <text
                              y={-8}
                              textAnchor="middle"
                              fill="#8B949E"
                              fontSize="8.8"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              SN{subnet.netuid}
                            </text>
                            <text
                              y={4.5}
                              textAnchor="middle"
                              fill="#F0F6FC"
                              fontSize="10.5"
                              fontWeight="600"
                              fontFamily="Inter, sans-serif"
                            >
                              {(subnet.name || `SN${subnet.netuid}`).slice(0, 11)}
                            </text>
                            <text
                              y={17}
                              textAnchor="middle"
                              fill={risk.text}
                              fontSize="8.8"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {formatUsdCompact(subnet.market_cap_usd)}
                            </text>
                          </>
                        ) : r >= 21 ? (
                          <>
                            <text
                              y={-1}
                              textAnchor="middle"
                              fill="#F0F6FC"
                              fontSize="9.2"
                              fontWeight="600"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              SN{subnet.netuid}
                            </text>
                            <text
                              y={10}
                              textAnchor="middle"
                              fill="#8B949E"
                              fontSize="7.8"
                              fontFamily="JetBrains Mono, monospace"
                            >
                              {formatUsdCompact(subnet.market_cap_usd)}
                            </text>
                          </>
                        ) : (
                          <text
                            y={3.5}
                            textAnchor="middle"
                            fill="#E6EDF3"
                            fontSize="8.2"
                            fontWeight="600"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            SN{subnet.netuid}
                          </text>
                        )}
                      </g>
                    </g>
                  </a>
                );
              })}
            </g>
          )}
        </svg>

        {/* Bottom HUD Telemetry Bar */}
        <div className="relative z-10 flex min-h-[44px] flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-[#0E1117]/95 px-4 py-2 text-[11px]">
          {!activeCategory ? (
            hoveredSectorInfo ? (
              <>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor:
                        CATEGORY_ACCENT[hoveredSectorInfo.category],
                    }}
                  />
                  <span className="font-medium text-[#F0F6FC]">
                    {displaySectorTitle(hoveredSectorInfo.category)}
                  </span>
                  <span className="font-mono text-[#8B949E] tabular-nums">
                    {hoveredSectorInfo.items.length} subnets · MC{' '}
                    <span className="text-[#E6EDF3]">
                      {formatUsdCompact(hoveredSectorInfo.mcUsd)}
                    </span>
                  </span>
                  <span className="font-mono text-[#34D399] tabular-nums">
                    {hoveredSectorInfo.healthyCount} Healthy
                  </span>
                  <span className="font-mono text-[#F87171] tabular-nums">
                    {hoveredSectorInfo.highRiskCount} High Risk
                  </span>
                </div>
                <span className="font-mono text-[10px] text-[#6E7681]">
                  Click orb to drill down →
                </span>
              </>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#6E7681]">
                <span>
                  Hover any sector to trace AI value-chain links · Click to explore subnets
                </span>
                <span className="tabular-nums text-[#8B949E]">
                  9 Sectors + Other · {subnets.length} Subnets
                </span>
              </div>
            )
          ) : hoveredSubnet ? (
            <>
              <div className="flex min-w-0 flex-wrap items-center gap-2.5">
                <span className="rounded border border-white/[0.12] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[11px] text-[#F0F6FC]">
                  SN{hoveredSubnet.netuid}
                </span>
                <span className="font-medium text-[#F0F6FC]">
                  {hoveredSubnet.name}
                </span>
                <span className="font-mono text-[#C9D1D9] tabular-nums">
                  MC {formatUsdCompact(hoveredSubnet.market_cap_usd)} (
                  {formatTao(hoveredSubnet.market_cap_tao, 0)})
                </span>
                <span
                  className="font-mono text-[11px]"
                  style={{
                    color:
                      RISK_STYLES[hoveredSubnet.risk_level]?.text ?? '#8B949E',
                  }}
                >
                  {hoveredSubnet.risk_level}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#8B949E]">
                <ExternalLink className="h-3 w-3" />
                Click bubble → Website
              </span>
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#6E7681]">
                Click any bubble to open official website · Bubble area ∝ Market Cap
              </span>
              {drilledNodes[0] && (
                <button
                  type="button"
                  onClick={() => onInspectSubnet(drilledNodes[0].subnet)}
                  className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] text-[#8B949E] hover:text-[#F0F6FC]"
                >
                  <Eye className="h-3 w-3" />
                  <span>Inspect top MC (SN{drilledNodes[0].subnet.netuid})</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
