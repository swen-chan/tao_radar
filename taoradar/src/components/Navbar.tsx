import type { ScanMeta } from '../types/subnet';

interface NavbarProps {
  meta: ScanMeta;
}

export function Navbar({ meta }: NavbarProps) {
  const networkLabel =
    meta.network === 'finney' ? 'Finney Mainnet' : meta.network || 'Mainnet';

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0A0C10]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md border border-white/[0.1] bg-[#11141B]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <circle
                cx="12"
                cy="12"
                r="9"
                stroke="#8B949E"
                strokeWidth="1.4"
                strokeOpacity="0.65"
              />
              <circle
                cx="12"
                cy="12"
                r="4.5"
                stroke="#8B949E"
                strokeWidth="1.2"
                strokeOpacity="0.45"
              />
              <line
                x1="12"
                y1="12"
                x2="18.2"
                y2="5.8"
                stroke="#E6EDF3"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="12" cy="12" r="1.7" fill="#E6EDF3" />
            </svg>
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.02em] text-[#F0F6FC]">
            TaoRadar
          </span>
          <span className="hidden rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-[#8B949E] sm:inline-block">
            {meta.version || 'v2'}
          </span>
        </div>

        {/* Objective on-chain metadata */}
        <div className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#11141B] px-3 py-1 font-mono text-[12px] text-[#8B949E] tabular-nums">
          <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]/80" />
          <span className="text-[#C9D1D9]">{networkLabel}</span>
          <span className="text-white/20">·</span>
          <span>Block #{meta.head_block}</span>
          <span className="hidden text-white/20 sm:inline">·</span>
          <span className="hidden sm:inline">{meta.total_active_subnets} Subnets</span>
        </div>
      </div>
    </header>
  );
}
