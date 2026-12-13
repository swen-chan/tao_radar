import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Copy, ShieldAlert, X } from 'lucide-react';
import type { SubnetRecord } from '../types/subnet';
import { formatPct, formatTao, shortenAddress } from '../lib/format';
import { InfoTooltip } from './InfoTooltip';

interface ChallengeModalProps {
  subnet: SubnetRecord | null;
  onClose: () => void;
  onCopy: (value: string, label: string) => void;
}

export function ChallengeModal({
  subnet,
  onClose,
  onCopy,
}: ChallengeModalProps) {
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setSubmitted(false);
  }, [subnet?.netuid]);

  useEffect(() => {
    if (!subnet) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [subnet, onClose]);

  if (!subnet) return null;

  const ownerEvidence = subnet.top_evidence?.top_coldkeys?.find((c) => c.is_owner);
  const sampleOwnerUid = ownerEvidence?.sample_uids?.[0];
  const challengeId = `CHG-${subnet.netuid}-${String(subnet.block).slice(-5)}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Optimistic Challenge Simulation"
    >
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-[3px]"
      />

      {/* Modal card */}
      <div className="animate-modal-in relative w-full max-w-[480px] overflow-hidden rounded-xl border border-white/[0.12] bg-[#11141B] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md border border-[#FB923C]/30 bg-[#F97316]/12">
              <ShieldAlert className="h-4 w-4 text-[#FB923C]" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-[14px] font-semibold text-[#F0F6FC]">
                  Optimistic Challenge · SN{subnet.netuid} {subnet.name}
                </h3>
                <InfoTooltip term="Optimistic_Challenge" iconOnly />
              </div>
              <p className="font-mono text-[11px] text-[#8B949E] tabular-nums">
                Owner Share {formatPct(subnet.owner_incentive_share, 2)} · Pool{' '}
                {formatTao(subnet.tao_in, 1)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-md border border-white/[0.08] p-1 text-[#8B949E] transition-colors hover:bg-white/[0.08] hover:text-[#F0F6FC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 px-5 py-4">
          {/* Challenge Parameters */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-[#6E7681]">
                Challenge Bond
              </div>
              <div className="mt-1 font-mono text-[14px] font-semibold text-[#F0F6FC] tabular-nums">
                50.00 τ
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#6E7681]">
                Slashed if burn proof valid
              </div>
            </div>

            <div className="rounded-lg border border-white/[0.08] bg-[#0D1016] px-3 py-2.5">
              <div className="text-[10px] uppercase tracking-[0.05em] text-[#6E7681]">
                Challenge Window
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-[14px] font-semibold text-[#FB923C] tabular-nums">
                <Clock className="h-3.5 w-3.5" />
                <span>72 Hours</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-[#6E7681] tabular-nums">
                21,600 Finney blocks
              </div>
            </div>
          </div>

          {/* Target Owner Coldkey */}
          <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-[#0D1016] px-3 py-2 font-mono text-[11px]">
            <span className="text-[#6E7681]">Target Owner Coldkey</span>
            <button
              type="button"
              onClick={() =>
                onCopy(subnet.owner_coldkey, 'Owner coldkey copied')
              }
              className="inline-flex cursor-pointer items-center gap-1.5 text-[#E6EDF3] hover:text-white"
            >
              <span>{shortenAddress(subnet.owner_coldkey, 8, 6)}</span>
              <Copy className="h-3 w-3 text-[#6E7681]" />
            </button>
          </div>

          {/* Required Burn Verification Proof Items */}
          <div className="rounded-lg border border-white/[0.08] bg-[#0D1016] p-3.5">
            <div className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.05em] text-[#8B949E]">
              Required On-Chain Burn Proof Items
            </div>
            <ul className="space-y-2 font-mono text-[11px] text-[#C9D1D9]">
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FB923C]" />
                <span>
                  Emission destination trace for Owner UID{' '}
                  {sampleOwnerUid !== undefined ? `#${sampleOwnerUid}` : '(active)'} (
                  {formatPct(subnet.owner_incentive_share, 2)} share)
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FB923C]" />
                <span>
                  Verifiable{' '}
                  <code className="rounded bg-white/[0.06] px-1 py-0.5 text-[#F0F6FC]">
                    burn_alpha
                  </code>{' '}
                  / recycle extrinsic hashes across trailing 30 epochs
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#FB923C]" />
                <span>
                  Signed{' '}
                  <code className="rounded bg-white/[0.06] px-1 py-0.5 text-[#F0F6FC]">
                    owner_coldkey
                  </code>{' '}
                  attestation binding UID emission policy
                </span>
              </li>
            </ul>
          </div>

          {/* Simulation Status */}
          {submitted && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#34D399]/25 bg-[#10B981]/10 px-3.5 py-3 font-mono text-[11px] text-[#34D399]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-0.5">
                <div className="font-semibold">
                  Challenge Queued (Simulation) · {challengeId}
                </div>
                <div className="text-[#8B949E] tabular-nums">
                  Bond locked: 50.00 τ · Expiry block: #{subnet.block + 21600}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] bg-[#0E1117] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-white/[0.08] bg-transparent px-3.5 py-2 text-[12px] font-medium text-[#8B949E] transition-colors hover:bg-white/[0.05] hover:text-[#E6EDF3]"
          >
            Close
          </button>
          {!submitted && (
            <button
              type="button"
              onClick={() => setSubmitted(true)}
              className="cursor-pointer rounded-lg border border-[#FB923C]/40 bg-[#F97316]/16 px-4 py-2 text-[12px] font-medium text-[#FB923C] transition-colors hover:border-[#FB923C]/60 hover:bg-[#F97316]/25"
            >
              Lock 50 τ &amp; Submit Challenge
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
