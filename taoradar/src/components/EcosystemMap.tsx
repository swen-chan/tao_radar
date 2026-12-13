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
const SECTOR_EDGES: [SubnetCategory, SubnetCategory][] = [
  ['Compute & Infra', 'Inference & LLM'],
  ['Compute & Infra', 'Training & RL'],
  ['Training & RL', 'Inference & LLM'],
  ['Training & RL', 'Agents & Coding'],
  ['Inference & LLM', 'Agents & Coding'],
  ['Data & Search', 'Training & RL'],
  ['Data & Search', 'DeFi & Trading'],
  ['Security & Privacy', 'Agents & Coding'],
  ['Inference & LLM', 'Media & Vision'],
  ['Training & RL', 'Science & Robotics'],
  ['Compute & Infra', 'Science & Robotics'],
];

// Clean deterministic orbital positions in an 800x400 SVG canvas
const SECTOR_COORDS: Record<SubnetCategory, { x: number; y: number }> = {
  'Inference & LLM': { x: 255, y: 112 },
  'Compute & Infra': { x: 545, y: 112 },
  'Training & RL': { x: 400, y: 74 },
  'Agents & Coding': { x: 145, y: 205 },
  'DeFi & Trading': { x: 655, y: 205 },
  'Data & Search': { x: 245, y: 300 },
  'Science & Robotics': { x: 555, y: 300 },
  'Media & Vision': { x: 145, y: 92 },
  'Security & Privacy': { x: 400, y: 332 },
  Unclassified: { x: 675, y: 95 },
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

  // Scale radius bounds by item count so canvas stays airy and readable
  const maxR = count <= 10 ? 54 : count <= 18 ? 46 : 40;
  const minR = count <= 10 ? 18 : count <= 18 ? 15 : 13;

  const radii = sorted.map((s) => {
    const mc = Math.max(0, s.market_cap_usd ?? 0);
    // Area-proportional: radius ~ sqrt(mc)
    return minR + Math.sqrt(mc / maxMc) * (maxR - minR);
  });

  const cx = 400;
  const cy = 200;
  const padding = 8;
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

    // Golden-angle Archimedean spiral search, slightly wider horizontally for 800x400 canvas
    for (let step = 1; step < 900; step++) {
      const angle = step * 0.42 + i * 2.39996;
      const dist = 10 + step * 0.42;
      const candX = cx + Math.cos(angle) * dist * 1.48;
      const candY = cy + Math.sin(angle) * dist * 0.88;

      if (
        candX - r < 24 ||
        candX + r > 776 ||
        candY - r < 24 ||
        candY + r > 376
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
    for (const [a, b] of SECTOR_EDGES) {
      if (a === hoveredSector) set.add(b);
      if (b === hoveredSector) set.add(a);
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
                {activeCategory}
              </h2>
              <span className="font-mono text-[11px] text-[#8B949E] tabular-nums">
                {activeSectorInfo?.items.length ?? 0} subnets · MC{' '}
                {formatUsdCompact(activeSectorInfo?.mcUsd)}
              </span>
            </>
          ) : (
            <>
              <h2 className="text-[12px] font-medium uppercase tracking-[0.06em] text-[#C9D1D9]">
                Bittensor Ecosystem Map
              </h2>
              <InfoTooltip
                term="MC"
                custom={{
                  title: '全网生态交互网络图',
                  body: '按子网提供的核心 AI 服务/商品划分 10 大赛道并连接产业链关系。节点面积与流通市值（MC）成正比：点击任意赛道可下钻查看内部所有子网，点击子网气泡直接进入官网。',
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
              Bubble size ∝ Market Cap · Click sector to explore
            </span>
          )}
        </div>
      </div>

      {/* Main Interactive SVG Canvas */}
      <div className="relative flex-1 bg-[#0C0F15]">
        {/* Subtle technical dot grid background */}
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              'radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        <svg
          viewBox="0 0 800 400"
          className="relative z-10 h-[320px] w-full select-none sm:h-[370px]"
          role="img"
          aria-label={
            activeCategory
              ? `${activeCategory} subnet market cap network`
              : 'Bittensor ecosystem sector network map'
          }
        >
          {!activeCategory ? (
            /* ================= LEVEL 1: MACRO SECTOR NETWORK ================= */
            <g>
              {/* Subtle concentric radar rings */}
              <circle
                cx="400"
                cy="200"
                r="110"
                fill="none"
                stroke="rgba(255,255,255,0.035)"
                strokeDasharray="3 4"
              />
              <circle
                cx="400"
                cy="200"
                r="185"
                fill="none"
                stroke="rgba(255,255,255,0.03)"
                strokeDasharray="3 5"
              />

              {/* Root-to-sector radial spokes */}
              {sectorStats.list.map(({ category }) => {
                const pos = SECTOR_COORDS[category];
                const isLit =
                  !hoveredSector || connectedSectors.has(category);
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
                        : 'rgba(255,255,255,0.07)'
                    }
                    strokeOpacity={isLit ? 0.45 : 0.08}
                    strokeWidth={hoveredSector === category ? 1.5 : 1}
                    className="transition-all duration-200"
                  />
                );
              })}

              {/* Inter-sector ecosystem value-chain edges */}
              {SECTOR_EDGES.map(([a, b]) => {
                const pa = SECTOR_COORDS[a];
                const pb = SECTOR_COORDS[b];
                const isActiveEdge =
                  hoveredSector === a || hoveredSector === b;
                const isDimmed = hoveredSector !== null && !isActiveEdge;
                const mx = (pa.x + pb.x) / 2;
                const my = (pa.y + pb.y) / 2 - 14;
                return (
                  <path
                    key={`${a}-${b}`}
                    d={`M ${pa.x} ${pa.y} Q ${mx} ${my} ${pb.x} ${pb.y}`}
                    fill="none"
                    stroke={
                      isActiveEdge
                        ? CATEGORY_ACCENT[hoveredSector!]
                        : 'rgba(255,255,255,0.1)'
                    }
                    strokeOpacity={isDimmed ? 0.06 : isActiveEdge ? 0.65 : 0.22}
                    strokeWidth={isActiveEdge ? 1.6 : 1}
                    strokeDasharray={isActiveEdge ? undefined : '3 3'}
                    className="transition-all duration-200"
                  />
                );
              })}

              {/* Central Bittensor Root Hub */}
              <g>
                <circle
                  cx={400}
                  cy={200}
                  r={34}
                  fill="#11141B"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.5"
                />
                <circle
                  cx={400}
                  cy={200}
                  r={27}
                  fill="none"
                  stroke="rgba(52,211,153,0.22)"
                  strokeWidth="1"
                />
                <text
                  x={400}
                  y={197}
                  textAnchor="middle"
                  fill="#F0F6FC"
                  fontSize="15"
                  fontWeight="600"
                  fontFamily="JetBrains Mono, monospace"
                >
                  τ Finney
                </text>
                <text
                  x={400}
                  y={213}
                  textAnchor="middle"
                  fill="#8B949E"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatUsdCompact(totalMcUsd)}
                </text>
              </g>

              {/* 10 Sector Nodes (size proportional to sqrt(sector MC)) */}
              {sectorStats.list.map(({ category, items, mcUsd }) => {
                const pos = SECTOR_COORDS[category];
                const color = CATEGORY_ACCENT[category];
                const r =
                  26 +
                  Math.sqrt(mcUsd / sectorStats.maxSectorMc) * 22;
                const isHovered = hoveredSector === category;
                const isRelated =
                  !hoveredSector || connectedSectors.has(category);
                const labelOutside = r < 33;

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
                    style={{ opacity: isRelated ? 1 : 0.25 }}
                  >
                    {/* Subtle outer glow on hover */}
                    {isHovered && (
                      <circle
                        r={r + 7}
                        fill={color}
                        fillOpacity="0.10"
                        stroke={color}
                        strokeOpacity="0.35"
                        strokeWidth="1"
                      />
                    )}

                    {/* Main Sector Bubble */}
                    <circle
                      r={r}
                      fill="#11141B"
                      stroke={color}
                      strokeOpacity={isHovered ? 0.9 : 0.52}
                      strokeWidth={isHovered ? 2 : 1.3}
                    />
                    <circle
                      r={Math.max(r - 2, 4)}
                      fill={color}
                      fillOpacity={isHovered ? 0.16 : 0.08}
                    />

                    {/* Orbiting micro-dots for up to 12 member subnets colored by Risk */}
                    {items.slice(0, 12).map((sub, idx) => {
                      const angle =
                        (idx / Math.min(items.length, 12)) * Math.PI * 2 -
                        Math.PI / 2;
                      const dx = Math.cos(angle) * (r + 3.5);
                      const dy = Math.sin(angle) * (r + 3.5);
                      const dotColor =
                        RISK_STYLES[sub.risk_level]?.dot ?? '#8B949E';
                      return (
                        <circle
                          key={sub.netuid}
                          cx={dx}
                          cy={dy}
                          r={1.7}
                          fill={dotColor}
                          fillOpacity={isHovered ? 0.95 : 0.65}
                        />
                      );
                    })}

                    {/* Sector Label & MC */}
                    {labelOutside ? (
                      <>
                        <text
                          y={3.5}
                          textAnchor="middle"
                          fill="#F0F6FC"
                          fontSize="10"
                          fontWeight="600"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {items.length}
                        </text>
                        <text
                          y={r + 14}
                          textAnchor="middle"
                          fill="#E6EDF3"
                          fontSize="9.5"
                          fontWeight="500"
                          fontFamily="Inter, sans-serif"
                        >
                          {CATEGORY_SHORT[category]}
                        </text>
                        <text
                          y={r + 25}
                          textAnchor="middle"
                          fill="#8B949E"
                          fontSize="8.5"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {formatUsdCompact(mcUsd)}
                        </text>
                      </>
                    ) : (
                      <>
                        <text
                          y={-3}
                          textAnchor="middle"
                          fill="#F0F6FC"
                          fontSize="10.5"
                          fontWeight="600"
                          fontFamily="Inter, sans-serif"
                        >
                          {CATEGORY_SHORT[category]}
                        </text>
                        <text
                          y={10}
                          textAnchor="middle"
                          fill="#8B949E"
                          fontSize="8.8"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {items.length} · {formatUsdCompact(mcUsd)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          ) : (
            /* ================= LEVEL 2: SECTOR DRILL-DOWN SUBNET NETWORK ================= */
            <g>
              {/* Soft hub connection lines */}
              {drilledNodes.map((node, idx) => {
                if (idx === 0) return null;
                const center = drilledNodes[0];
                const isLit = hoveredSubnet?.netuid === node.subnet.netuid;
                return (
                  <line
                    key={`link-${node.subnet.netuid}`}
                    x1={center.x}
                    y1={center.y}
                    x2={node.x}
                    y2={node.y}
                    stroke={
                      isLit
                        ? CATEGORY_ACCENT[activeCategory]
                        : 'rgba(255,255,255,0.06)'
                    }
                    strokeOpacity={isLit ? 0.6 : 0.35}
                    strokeWidth={isLit ? 1.4 : 0.9}
                  />
                );
              })}

              {/* Subnet Bubbles (Area proportional to Market Cap; click opens official website) */}
              {drilledNodes.map(({ subnet, x, y, r }) => {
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
                      {isHovered && (
                        <circle
                          r={r + 5}
                          fill={risk.dot}
                          fillOpacity="0.12"
                          stroke={risk.dot}
                          strokeOpacity="0.5"
                          strokeWidth="1"
                        />
                      )}

                      <circle
                        r={r}
                        fill="#11141B"
                        stroke={risk.dot}
                        strokeOpacity={isHovered ? 0.95 : 0.58}
                        strokeWidth={isHovered ? 2 : 1.3}
                      />
                      <circle
                        r={Math.max(r - 1.5, 4)}
                        fill={risk.dot}
                        fillOpacity={isHovered ? 0.2 : 0.1}
                      />

                      {/* Label sizing adapts cleanly to bubble radius */}
                      {r >= 30 ? (
                        <>
                          <text
                            y={-7}
                            textAnchor="middle"
                            fill="#8B949E"
                            fontSize="9"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            SN{subnet.netuid}
                          </text>
                          <text
                            y={5}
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
                            fontSize="9"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            {formatUsdCompact(subnet.market_cap_usd)}
                          </text>
                        </>
                      ) : r >= 20 ? (
                        <>
                          <text
                            y={-1}
                            textAnchor="middle"
                            fill="#F0F6FC"
                            fontSize="9.5"
                            fontWeight="600"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            SN{subnet.netuid}
                          </text>
                          <text
                            y={10}
                            textAnchor="middle"
                            fill="#8B949E"
                            fontSize="8"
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
                          fontSize="8.5"
                          fontWeight="500"
                          fontFamily="JetBrains Mono, monospace"
                        >
                          {subnet.netuid}
                        </text>
                      )}
                    </g>
                  </a>
                );
              })}
            </g>
          )}
        </svg>

        {/* Bottom HUD Telemetry Bar inside the map */}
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
                    {hoveredSectorInfo.category}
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
                  Click to drill down →
                </span>
              </>
            ) : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#6E7681]">
                <span>
                  Hover a sector to highlight ecosystem links · Click to inspect internal subnets
                </span>
                <span className="tabular-nums text-[#8B949E]">
                  10 Sectors · {subnets.length} Active Subnets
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
              <div className="flex items-center gap-2 font-mono text-[10px] text-[#8B949E]">
                <span className="inline-flex items-center gap-1">
                  <ExternalLink className="h-3 w-3" />
                  Click bubble → Website
                </span>
              </div>
            </>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[#6E7681]">
                Click any bubble to open official website · Bubble area ∝ Market Cap
              </span>
              {/* Quick inspect top subnet evidence button */}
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
