import type { ScanMeta } from '../types/subnet';
import { formatUsdCompact } from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

export type ActiveTab = 'radar' | 'participate';

interface NavbarProps {
  meta: ScanMeta;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
}

export function Navbar({ meta, activeTab, onTabChange }: NavbarProps) {
  const networkLabel =
    meta.network === 'finney' ? 'Finney Mainnet' : meta.network || 'Mainnet';

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0C10]/88 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Brand + Primary Navigation Tabs */}
        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => onTabChange('radar')}
            className="flex cursor-pointer items-center gap-2.5 focus:outline-none"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.12] bg-[#11141B]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 40 40"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id="navSweepA"
                    x1="20"
                    y1="20"
                    x2="34"
                    y2="6"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#34D399" stopOpacity="0.36" />
                    <stop offset="100%" stopColor="#34D399" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <circle
                  cx="20"
                  cy="20"
                  r="15.5"
                  stroke="#E6EDF3"
                  strokeOpacity="0.2"
                  strokeWidth="1.5"
                />
                <circle
                  cx="20"
                  cy="20"
                  r="10"
                  stroke="#E6EDF3"
                  strokeOpacity="0.1"
                  strokeWidth="1.2"
                />
                <path
                  d="M20 20 L20 4.5 A15.5 15.5 0 0 1 33.4 12.2 Z"
                  fill="url(#navSweepA)"
                />
                <line
                  x1="20"
                  y1="20"
                  x2="31"
                  y2="9"
                  stroke="#34D399"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <path
                  d="M13.5 15.5 H26.5 M20 15.5 V26.5 C20 27.6 20.9 28.4 22.1 28.4"
                  stroke="#F0F6FC"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="29.2" cy="10.8" r="2.3" fill="#34D399" />
              </svg>
            </div>
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#F0F6FC]">
              TaoRadar
            </span>
            <span className="hidden rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] tracking-wider text-[#8B949E] sm:inline-block">
              v0.1
            </span>
          </button>

          {/* Subtle Navigation Tabs */}
          <nav
            className="flex items-center rounded-lg border border-white/[0.08] bg-[#11141B] p-0.5"
            aria-label="Primary sections"
          >
            <button
              type="button"
              onClick={() => onTabChange('radar')}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-[12px] font-medium transition-all duration-150 ${
                activeTab === 'radar'
                  ? 'bg-[#1D2330] text-[#F0F6FC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              Finney Radar
            </button>
            <button
              type="button"
              onClick={() => onTabChange('participate')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-[12px] font-medium transition-all duration-150 ${
                activeTab === 'participate'
                  ? 'bg-[#1D2330] text-[#F0F6FC] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              <span>Participate</span>
              <span className="hidden rounded bg-[#10B981]/14 px-1 py-0.2 font-mono text-[9.5px] text-[#34D399] sm:inline-block">
                Testnet
              </span>
            </button>
          </nav>
        </div>

        {/* Right: Objective on-chain metadata */}
        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#11141B] px-3 py-1 font-mono text-[12px] text-[#8B949E] tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]/80" />
          <InfoTooltip term="Finney_Mainnet">
            <span className="text-[#C9D1D9] underline decoration-white/15 decoration-dotted underline-offset-4">
              {networkLabel}
            </span>
          </InfoTooltip>
          <span className="hidden text-white/20 sm:inline">·</span>
          <span className="hidden sm:inline">Block #{meta.head_block}</span>
          <span className="hidden text-white/20 md:inline">·</span>
          <span className="hidden md:inline">
            {meta.total_active_subnets} Subnets
          </span>
          {typeof meta.total_market_cap_usd === 'number' && (
            <>
              <span className="hidden text-white/20 lg:inline">·</span>
              <InfoTooltip term="MC">
                <span className="hidden text-[#C9D1D9] underline decoration-white/15 decoration-dotted underline-offset-4 lg:inline">
                  MC {formatUsdCompact(meta.total_market_cap_usd)}
                </span>
              </InfoTooltip>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
