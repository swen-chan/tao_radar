import { useEffect, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Copy,
  Cpu,
  Play,
  RotateCcw,
  Scale,
  ShieldCheck,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { SubnetRecord } from '../types/subnet';
import { formatPct } from '../lib/format';

interface ParticipateTabProps {
  sn32: SubnetRecord | undefined;
  headBlock: number;
  onCopy: (value: string, label: string) => void;
}

const MINER_COMMANDS = `btcli subnet register --netuid <NETUID> --subtensor.network test
python subnet/miner.py --netuid <NETUID> --subtensor.network test`;

const VALIDATOR_COMMANDS = `btcli subnet register --netuid <NETUID> --subtensor.network test
python subnet/validator.py --netuid <NETUID> --subtensor.network test`;

const VALIDATOR_SCORING = [
  {
    label: 'On-chain Accuracy',
    weight: 40,
    desc: 'Exact match against Finney metagraph ground truth (Coldkey shares, HHI, Axon IP counts).',
    color: '#34D399',
  },
  {
    label: 'Proof Replay',
    weight: 35,
    desc: 'Deterministic reproducibility of submitted Sybil/IP cluster proofs and Canary probe traces.',
    color: '#60A5FA',
  },
  {
    label: 'Challenge Bounty',
    weight: 25,
    desc: 'Bonus weight for surfacing newly formed Sybil farms or winning Optimistic Burn challenges.',
    color: '#FB923C',
  },
];

export function ParticipateTab({
  sn32,
  headBlock,
  onCopy,
}: ParticipateTabProps) {
  const [synapseOpen, setSynapseOpen] = useState(false);
  const [copiedCard, setCopiedCard] = useState<'miner' | 'validator' | null>(null);

  // Interactive 3-step audit simulation state: 0 = idle, 1 = commit-reveal, 2 = verify, 3 = set_weights
  const [simStep, setSimStep] = useState<0 | 1 | 2 | 3>(0);
  const [simRunning, setSimRunning] = useState(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  // Ground-truth SN32 numbers pulled dynamically from live JSON snapshot
  const sn32Block = sn32?.block ?? headBlock;
  const sn32Active = sn32?.active_miners ?? 239;
  const sn32Coldkeys = sn32?.unique_coldkeys ?? 76;
  const sn32Top3Share = sn32?.top3_coldkey_share ?? 0.6656;
  const sn32MaxCkUids = sn32?.max_uids_single_coldkey ?? 58;
  const sn32ValidIps = sn32?.valid_ip_miners ?? 238;
  const sn32UniqueIps = sn32?.unique_valid_ips ?? 10;
  const sn32IpUniq = sn32?.valid_ip_uniqueness ?? 0.042;
  const sn32TopIp =
    sn32?.top_evidence?.clustered_ips?.[0]?.ip ?? '209.159.154.66';
  const sn32TopIpCount =
    sn32?.top_evidence?.clustered_ips?.[0]?.miner_count ?? 58;

  const synapseInputJson = JSON.stringify(
    {
      synapse: 'TaoRadarAuditSynapse',
      target_netuid: 32,
      snapshot_block: sn32Block,
      commit_window_blocks: 20,
      checks: ['coldkey_concentration', 'axon_ip_cluster', 'canary_liveness'],
    },
    null,
    2
  );

  const synapseOutputJson = JSON.stringify(
    {
      target_netuid: 32,
      snapshot_block: sn32Block,
      metrics: {
        active_miners: sn32Active,
        unique_coldkeys: sn32Coldkeys,
        top3_coldkey_share: Number(sn32Top3Share.toFixed(4)),
        max_uids_single_coldkey: sn32MaxCkUids,
        valid_ip_uniqueness: Number(sn32IpUniq.toFixed(4)),
        top_clustered_ip: { ip: sn32TopIp, miner_count: sn32TopIpCount },
      },
      flags: ['Sybil_Farm', 'IP_Cluster'],
      risk_level: 'High Risk',
      proof_hash: '0x9a4f7c2b18e3...d401',
    },
    null,
    2
  );

  const handleCopySnippet = (kind: 'miner' | 'validator', text: string) => {
    onCopy(
      text,
      kind === 'miner' ? 'Copied Miner CLI commands' : 'Copied Validator CLI commands'
    );
    setCopiedCard(kind);
    window.setTimeout(() => {
      setCopiedCard((curr) => (curr === kind ? null : curr));
    }, 1800);
  };

  const handleRunSimulation = () => {
    clearTimers();
    setSimRunning(true);
    setSimStep(1);

    const t1 = window.setTimeout(() => {
      setSimStep(2);
    }, 900);

    const t2 = window.setTimeout(() => {
      setSimStep(3);
      setSimRunning(false);
    }, 1850);

    timersRef.current = [t1, t2];
  };

  const handleResetSimulation = () => {
    clearTimers();
    setSimRunning(false);
    setSimStep(0);
  };

  return (
    <div className="space-y-6">
      {/* Section Header & Phase 2 Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-[#151A23] px-3 py-1 font-mono text-[11px] text-[#C9D1D9]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
            <span>Phase 2 · Bittensor Testnet Ready</span>
          </div>
          <h1 className="mt-2.5 text-[20px] font-semibold tracking-[-0.02em] text-[#F0F6FC]">
            Decentralized Audit Network Participation
          </h1>
          <p className="mt-1 text-[13px] text-[#8B949E]">
            Incentivize verifiable on-chain Sybil forensics and off-chain liveness probes through Yuma Consensus.
          </p>
        </div>

        <div className="rounded-lg border border-white/[0.08] bg-[#11141B] px-3.5 py-2 font-mono text-[11px] text-[#8B949E] tabular-nums">
          Ground Truth Reference: <span className="text-[#E6EDF3]">Finney #{headBlock}</span>
        </div>
      </div>

      {/* ================= MODULE 1: MINER & VALIDATOR CARDS ================= */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Left Card: Join as a Miner (Audit Agent) */}
        <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11141B] p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#34D399]/25 bg-[#10B981]/10">
                  <Cpu className="h-4 w-4 text-[#34D399]" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#F0F6FC]">
                    Join as a Miner (Audit Agent)
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#8B949E]">
                    Run on-chain Sybil/IP scans &amp; off-chain Canary probes to earn emissions.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#8B949E]">
                MINER
              </span>
            </div>

            {/* CLI Code Block */}
            <div className="mt-4 overflow-hidden rounded-lg border border-white/[0.08] bg-[#0B0E14]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#6E7681]">
                  <Terminal className="h-3 w-3" />
                  <span>bash · testnet</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopySnippet('miner', MINER_COMMANDS)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-[#8B949E] transition-colors hover:bg-white/[0.06] hover:text-[#F0F6FC]"
                >
                  {copiedCard === 'miner' ? (
                    <>
                      <Check className="h-3 w-3 text-[#34D399]" />
                      <span className="text-[#34D399]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-relaxed text-[#E6EDF3]">
                <code>{MINER_COMMANDS}</code>
              </pre>
            </div>
          </div>

          {/* Collapsible TaoRadarAuditSynapse JSON Schema */}
          <div className="mt-4 border-t border-white/[0.06] pt-3.5">
            <button
              type="button"
              onClick={() => setSynapseOpen((v) => !v)}
              aria-expanded={synapseOpen}
              className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-white/[0.07] bg-[#151A23] px-3 py-2 text-left font-mono text-[11px] text-[#C9D1D9] transition-colors hover:border-white/[0.14] hover:text-white"
            >
              <span>TaoRadarAuditSynapse · Standard JSON Input / Output</span>
              {synapseOpen ? (
                <ChevronDown className="h-3.5 w-3.5 text-[#8B949E]" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 text-[#8B949E]" />
              )}
            </button>

            {synapseOpen && (
              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div className="overflow-hidden rounded-lg border border-white/[0.07] bg-[#0B0E14]">
                  <div className="border-b border-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#6E7681]">
                    Request Input
                  </div>
                  <pre className="overflow-x-auto p-2.5 font-mono text-[10.5px] leading-relaxed text-[#9DA7B3]">
                    <code>{synapseInputJson}</code>
                  </pre>
                </div>
                <div className="overflow-hidden rounded-lg border border-white/[0.07] bg-[#0B0E14]">
                  <div className="border-b border-white/[0.06] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#34D399]">
                    Miner Output (Commit-Reveal)
                  </div>
                  <pre className="overflow-x-auto p-2.5 font-mono text-[10.5px] leading-relaxed text-[#C9D1D9]">
                    <code>{synapseOutputJson}</code>
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Card: Join as a Validator (Referee) */}
        <div className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#11141B] p-5">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#FB923C]/25 bg-[#F97316]/10">
                  <Scale className="h-4 w-4 text-[#FB923C]" />
                </div>
                <div>
                  <h2 className="text-[15px] font-semibold text-[#F0F6FC]">
                    Join as a Validator (Referee)
                  </h2>
                  <p className="mt-0.5 text-[12px] text-[#8B949E]">
                    Verify on-chain ground truth, replay fraud proofs, and set Yuma weights.
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-[#8B949E]">
                VALIDATOR
              </span>
            </div>

            {/* CLI Code Block */}
            <div className="mt-4 overflow-hidden rounded-lg border border-white/[0.08] bg-[#0B0E14]">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-[#6E7681]">
                  <Terminal className="h-3 w-3" />
                  <span>bash · testnet</span>
                </span>
                <button
                  type="button"
                  onClick={() => handleCopySnippet('validator', VALIDATOR_COMMANDS)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] text-[#8B949E] transition-colors hover:bg-white/[0.06] hover:text-[#F0F6FC]"
                >
                  {copiedCard === 'validator' ? (
                    <>
                      <Check className="h-3 w-3 text-[#34D399]" />
                      <span className="text-[#34D399]">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto p-3.5 font-mono text-[12px] leading-relaxed text-[#E6EDF3]">
                <code>{VALIDATOR_COMMANDS}</code>
              </pre>
            </div>
          </div>

          {/* 3 Core Validator Scoring Dimensions */}
          <div className="mt-4 border-t border-white/[0.06] pt-3.5">
            <div className="mb-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.06em] text-[#8B949E]">
              <span>Yuma Scoring Dimensions</span>
              <span>Total 100%</span>
            </div>
            <div className="space-y-2.5">
              {VALIDATOR_SCORING.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-white/[0.06] bg-[#151A23] px-3 py-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#E6EDF3]">
                      {item.label}
                    </span>
                    <span
                      className="font-mono text-[12px] font-semibold tabular-nums"
                      style={{ color: item.color }}
                    >
                      {item.weight}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.weight}%`,
                        backgroundColor: item.color,
                        opacity: 0.85,
                      }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#8B949E]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= MODULE 2: INTERACTIVE CONSENSUS PREVIEW ================= */}
      <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#11141B]">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#0E1117] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] bg-[#151A23]">
              <ShieldCheck className="h-4 w-4 text-[#34D399]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[14px] font-semibold text-[#F0F6FC]">
                  Interactive Consensus Preview
                </h2>
                <span className="rounded border border-[#F87171]/25 bg-[#EF4444]/10 px-2 py-0.5 font-mono text-[10px] text-[#F87171]">
                  Target: SN32 ItsAI
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-[#8B949E] tabular-nums">
                Replaying 3-step audit game against live Finney Block #{sn32Block} telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {simStep > 0 && (
              <button
                type="button"
                onClick={handleResetSimulation}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#151A23] px-3 py-2 text-[12px] font-medium text-[#8B949E] transition-colors hover:border-white/[0.16] hover:text-[#E6EDF3]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRunSimulation}
              disabled={simRunning}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-[12px] font-medium transition-all duration-150 ${
                simRunning
                  ? 'border-[#34D399]/30 bg-[#10B981]/10 text-[#34D399] opacity-80'
                  : 'border-[#34D399]/40 bg-[#10B981]/16 text-[#34D399] hover:border-[#34D399]/65 hover:bg-[#10B981]/24'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>
                {simRunning
                  ? 'Running Audit Round...'
                  : simStep === 3
                    ? 'Replay Audit Round'
                    : 'Run Simulated Audit Round'}
              </span>
            </button>
          </div>
        </div>

        {/* 3-Step Timeline Body */}
        <div className="p-5">
          {simStep === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/[0.1] bg-[#0B0E14] px-6 py-10 text-center">
              <div className="font-mono text-[12px] text-[#C9D1D9]">
                Ready to simulate a Yuma Consensus audit round on{' '}
                <span className="text-[#F0F6FC]">SN32 (ItsAI)</span>
              </div>
              <p className="mt-1.5 max-w-[540px] text-[12px] text-[#8B949E]">
                Watch how an honest audit miner submitting real Coldkey &amp; IP cluster evidence defeats a lazy miner submitting a fabricated &ldquo;Healthy&rdquo; report during Commit-Reveal, Validator Verification, and Yuma <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[11px] text-[#E6EDF3]">set_weights</code>.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Step 1: Commit-Reveal */}
              <div className="animate-modal-in rounded-xl border border-white/[0.08] bg-[#0B0E14] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#34D399]/35 bg-[#10B981]/12 font-mono text-[11px] font-semibold text-[#34D399]">
                      1
                    </span>
                    <h3 className="text-[13px] font-semibold text-[#F0F6FC]">
                      Commit-Reveal
                    </h3>
                    <span className="font-mono text-[11px] text-[#6E7681]">
                      · Miners reveal salted audit payloads for SN32
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[#34D399]">
                    REVEALED
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {/* Honest Miner */}
                  <div className="rounded-lg border border-[#34D399]/20 bg-[#11141B] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[12px] font-semibold text-[#F0F6FC]">
                        UID 1 · Honest Miner
                      </span>
                      <span className="rounded border border-[#F87171]/25 bg-[#EF4444]/10 px-2 py-0.5 font-mono text-[10px] text-[#F87171]">
                        Report: High Risk
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1 font-mono text-[11px] text-[#C9D1D9] tabular-nums">
                      <div>
                        Top 3 Coldkey:{' '}
                        <span className="text-[#F0F6FC]">
                          {formatPct(sn32Top3Share, 2)}
                        </span>{' '}
                        (Max {sn32MaxCkUids} UIDs/CK)
                      </div>
                      <div>
                        Axon IPs:{' '}
                        <span className="text-[#F0F6FC]">
                          {sn32UniqueIps} / {sn32ValidIps}
                        </span>{' '}
                        ({formatPct(sn32IpUniq, 1)} unique)
                      </div>
                      <div>
                        Top Cluster:{' '}
                        <span className="text-[#F87171]">
                          {sn32TopIp} ({sn32TopIpCount} miners)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Lazy Miner */}
                  <div className="rounded-lg border border-white/[0.08] bg-[#11141B] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[12px] font-semibold text-[#F0F6FC]">
                        UID 2 · Lazy Miner
                      </span>
                      <span className="rounded border border-[#34D399]/25 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[10px] text-[#34D399]">
                        Report: Healthy (Forged)
                      </span>
                    </div>
                    <div className="mt-2.5 space-y-1 font-mono text-[11px] text-[#8B949E] tabular-nums">
                      <div>
                        Top 3 Coldkey: <span className="text-[#C9D1D9]">22.10%</span>{' '}
                        (Max 2 UIDs/CK)
                      </div>
                      <div>
                        Axon IPs: <span className="text-[#C9D1D9]">234 / 238</span>{' '}
                        (98.3% unique)
                      </div>
                      <div>
                        Top Cluster:{' '}
                        <span className="text-[#C9D1D9]">None detected</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Validator Verification */}
              {simStep >= 2 && (
                <div className="animate-modal-in rounded-xl border border-white/[0.08] bg-[#0B0E14] p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#34D399]/35 bg-[#10B981]/12 font-mono text-[11px] font-semibold text-[#34D399]">
                        2
                      </span>
                      <h3 className="text-[13px] font-semibold text-[#F0F6FC]">
                        Validator Verification
                      </h3>
                      <span className="font-mono text-[11px] text-[#6E7681]">
                        · Replayed against Finney Block #{sn32Block} metagraph
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#34D399]">
                      VERIFIED
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    <div className="flex items-start gap-2.5 rounded-lg border border-[#34D399]/25 bg-[#10B981]/[0.07] p-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34D399]" />
                      <div className="font-mono text-[11px] tabular-nums">
                        <div className="font-semibold text-[#34D399]">
                          UID 1 Passed Ground-Truth Audit
                        </div>
                        <div className="mt-1 text-[#C9D1D9]">
                          On-chain delta: 0.00% · Proof replay: Deterministic match · Flags confirmed (Sybil_Farm, IP_Cluster)
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5 rounded-lg border border-[#F87171]/25 bg-[#EF4444]/[0.07] p-3">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
                      <div className="font-mono text-[11px] tabular-nums">
                        <div className="font-semibold text-[#F87171]">
                          UID 2 Flagged for Cheating / Lazy Submission
                        </div>
                        <div className="mt-1 text-[#C9D1D9]">
                          Coldkey error: -44.46% · IP uniqueness error: +94.1% · Proof hash replay failed
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Yuma set_weights */}
              {simStep >= 3 && (
                <div className="animate-modal-in rounded-xl border border-white/[0.08] bg-[#0B0E14] p-4">
                  <div className="mb-3.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-[#34D399]/35 bg-[#10B981]/12 font-mono text-[11px] font-semibold text-[#34D399]">
                        3
                      </span>
                      <h3 className="text-[13px] font-semibold text-[#F0F6FC]">
                        Yuma <code className="font-mono text-[12px] text-[#34D399]">set_weights</code>
                      </h3>
                      <span className="font-mono text-[11px] text-[#6E7681]">
                        · Normalized validator weight vector committed on-chain
                      </span>
                    </div>
                    <span className="font-mono text-[10px] text-[#34D399]">
                      WEIGHTS SET
                    </span>
                  </div>

                  <div className="space-y-3">
                    {/* UID 1: 1.00 (Rewarded) */}
                    <div className="rounded-lg border border-[#34D399]/20 bg-[#11141B] p-3">
                      <div className="flex items-center justify-between font-mono text-[12px] tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F0F6FC]">
                            UID 1 (Honest Miner)
                          </span>
                          <span className="rounded border border-[#34D399]/30 bg-[#10B981]/12 px-2 py-0.5 text-[10px] text-[#34D399]">
                            Rewarded
                          </span>
                        </div>
                        <span className="font-semibold text-[#34D399]">
                          1.00 (100%)
                        </span>
                      </div>
                      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-[#10B981] transition-all duration-500"
                          style={{ width: '100%' }}
                        />
                      </div>
                    </div>

                    {/* UID 2: 0.00 (Slashed) */}
                    <div className="rounded-lg border border-[#F87171]/20 bg-[#11141B] p-3">
                      <div className="flex items-center justify-between font-mono text-[12px] tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F0F6FC]">
                            UID 2 (Lazy Miner)
                          </span>
                          <span className="rounded border border-[#F87171]/30 bg-[#EF4444]/12 px-2 py-0.5 text-[10px] text-[#F87171]">
                            Slashed
                          </span>
                        </div>
                        <span className="font-semibold text-[#F87171]">
                          0.00 (0%)
                        </span>
                      </div>
                      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="h-full rounded-full bg-[#EF4444]/75 transition-all duration-500"
                          style={{ width: '2%' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
