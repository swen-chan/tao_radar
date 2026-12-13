import { useCallback, useMemo, useRef, useState } from 'react';
import rawData from './data/subnets_v2_data.json';
import type {
  PerspectiveMode,
  RiskLevel,
  SortDirection,
  SortKey,
  SubnetRecord,
  SubnetsV2Payload,
} from './types/subnet';
import { Navbar } from './components/Navbar';
import { RiskDistributionBar } from './components/RiskDistributionBar';
import { Toolbar } from './components/Toolbar';
import { SubnetTable } from './components/SubnetTable';
import { EvidenceDrawer } from './components/EvidenceDrawer';
import { ChallengeModal } from './components/ChallengeModal';
import { Toast } from './components/Toast';

const payload = rawData as unknown as SubnetsV2Payload;

export default function App() {
  const [selectedRisk, setSelectedRisk] = useState<RiskLevel | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [perspective, setPerspective] = useState<PerspectiveMode>('staker');
  const [sortKey, setSortKey] = useState<SortKey>('tao_in');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [activeSubnet, setActiveSubnet] = useState<SubnetRecord | null>(null);
  const [challengeSubnet, setChallengeSubnet] = useState<SubnetRecord | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);

  const subnets = useMemo<SubnetRecord[]>(
    () => (Array.isArray(payload.subnets) ? payload.subnets : []),
    []
  );

  const subnetsById = useMemo(() => {
    const map = new Map<number, SubnetRecord>();
    for (const s of subnets) {
      map.set(s.netuid, s);
    }
    return map;
  }, [subnets]);

  const showToast = useCallback((message: string) => {
    setToastMsg(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
    }, 2000);
  }, []);

  const handleCopy = useCallback(
    async (value: string, label: string) => {
      try {
        await navigator.clipboard.writeText(value);
        showToast(label);
      } catch {
        // Fallback for non-HTTPS local contexts
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast(label);
      }
    },
    [showToast]
  );

  const handlePerspectiveChange = useCallback((mode: PerspectiveMode) => {
    setPerspective(mode);
    if (mode === 'staker') {
      setSortKey('tao_in');
      setSortDir('desc');
    } else {
      setSortKey('miner_entry_score');
      setSortDir('desc');
    }
  }, []);

  const handleSort = useCallback(
    (key: SortKey) => {
      if (sortKey === key) {
        setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
      } else {
        setSortKey(key);
        setSortDir(key === 'netuid' ? 'asc' : 'desc');
      }
    },
    [sortKey]
  );

  const filteredAndSortedSubnets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qStripped = q.startsWith('sn') ? q.slice(2).trim() : q;

    const filtered = subnets.filter((s) => {
      if (selectedRisk && s.risk_level !== selectedRisk) return false;
      if (!q) return true;
      const nameMatch = (s.name || '').toLowerCase().includes(q);
      const idStr = String(s.netuid);
      const idMatch =
        idStr === q ||
        idStr === qStripped ||
        `sn${idStr}`.includes(q) ||
        (qStripped.length > 0 && idStr.includes(qStripped));
      return nameMatch || idMatch;
    });

    const mult = sortDir === 'desc' ? -1 : 1;
    return [...filtered].sort((a, b) => {
      const aVal = Number(a[sortKey] ?? 0);
      const bVal = Number(b[sortKey] ?? 0);
      if (aVal !== bVal) return (aVal - bVal) * mult;
      // Tie-breaker: deeper tao_in first, then lower netuid
      if (a.tao_in !== b.tao_in) return b.tao_in - a.tao_in;
      return a.netuid - b.netuid;
    });
  }, [subnets, selectedRisk, searchQuery, sortKey, sortDir]);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#E6EDF3]">
      <Navbar meta={payload.meta} />

      <main className="mx-auto max-w-[1280px] space-y-5 px-4 pb-16 pt-6 sm:px-6">
        <RiskDistributionBar
          meta={payload.meta}
          selectedRisk={selectedRisk}
          onSelectRisk={setSelectedRisk}
        />

        <Toolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          perspective={perspective}
          onPerspectiveChange={handlePerspectiveChange}
          subnetsById={subnetsById}
          activeNetuid={activeSubnet?.netuid ?? null}
          onQuickOpen={(subnet) => setActiveSubnet(subnet)}
        />

        <SubnetTable
          subnets={filteredAndSortedSubnets}
          totalCount={subnets.length}
          perspective={perspective}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={handleSort}
          activeNetuid={activeSubnet?.netuid ?? null}
          onSelectSubnet={(subnet) => setActiveSubnet(subnet)}
        />
      </main>

      <EvidenceDrawer
        subnet={activeSubnet}
        onClose={() => setActiveSubnet(null)}
        onCopy={handleCopy}
        onInitiateChallenge={(subnet) => setChallengeSubnet(subnet)}
      />

      <ChallengeModal
        subnet={challengeSubnet}
        onClose={() => setChallengeSubnet(null)}
        onCopy={handleCopy}
      />

      <Toast message={toastMsg} />
    </div>
  );
}
