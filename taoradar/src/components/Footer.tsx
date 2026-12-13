import { ExternalLink } from 'lucide-react';
import type { ScanMeta } from '../types/subnet';

interface FooterProps {
  meta: ScanMeta;
}

export function Footer({ meta }: FooterProps) {
  return (
    <footer className="border-t border-white/[0.08] bg-[#0A0C10]">
      <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        {/* Left: Brand + Objective Telemetry Attribution */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="font-semibold tracking-[-0.01em] text-[#E6EDF3]">
              TaoRadar
            </span>
            <span className="rounded border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.2 font-mono text-[10px] text-[#8B949E]">
              v0.1
            </span>
            <span className="text-white/15">·</span>
            <span className="text-[#8B949E]">
              Open-Source Bittensor On-Chain Telemetry
            </span>
          </div>
          <p className="font-mono text-[11px] text-[#6E7681] tabular-nums">
            Finney Block #{meta.head_block} · {meta.total_active_subnets} Subnets Indexed · Objective chain data only, not financial advice.
          </p>
        </div>

        {/* Right: Social & Open-Source Links */}
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="https://x.com/SwenChan"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#11141B] px-3 py-1.5 font-mono text-[11px] text-[#C9D1D9] transition-colors hover:border-white/[0.18] hover:bg-[#161B24] hover:text-white"
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            <span>@SwenChan</span>
            <ExternalLink className="h-3 w-3 text-[#6E7681]" />
          </a>

          <a
            href="https://github.com/swen-chan/tao_radar"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#11141B] px-3 py-1.5 font-mono text-[11px] text-[#C9D1D9] transition-colors hover:border-white/[0.18] hover:bg-[#161B24] hover:text-white"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                clipRule="evenodd"
                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
              />
            </svg>
            <span>GitHub · Open Source</span>
            <ExternalLink className="h-3 w-3 text-[#6E7681]" />
          </a>
        </div>
      </div>
    </footer>
  );
}
