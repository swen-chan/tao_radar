import { useCallback, useMemo, useRef, useState } from 'react';
import rawData from './data/subnets_v2_data.json';
import type {
  MultiFilterState,
  PerspectiveMode,
  RiskLevel,
  SortDirection,
  SortKey,
  SubnetCategory,
  SubnetRecord,
  SubnetsV2Payload,
} from './types/subnet';
import { Navbar } from './components/Navbar';
import { RiskDistributionBar } from './components/RiskDistributionBar';
import { Toolbar } from './components/Toolbar';
import { FilterBar, countActiveFilters } from './components/FilterBar';
import { SubnetTable } from './components/SubnetTable';
import { EvidenceDrawer } from './components/EvidenceDrawer';
import { ChallengeModal } from './components/ChallengeModal';
import { Toast } from './components/Toast';

const payload = rawData as unknown as SubnetsV2Payload;

const EMPTY_FILTERS: MultiFilterState = {
  risks: [],
  categories: [],
  liquidityTiers: [],
  accessGrades: [],
  routingModes: [],
  flags: [],
  minTaoIn: '',
  maxTop3Pct: '',
  minActiveMiners: '',
};

const RISK_FLAG_NAMES = new Set([
  'Sybil_Farm',
  'IP_Cluster',
  'Owner_Dominated_Challenge_Needed',
  'Hardware_Oligopoly',
]);

export default function App() {
  const [filters, setFilters] = useState<MultiFilterState>(EMPTY_FILTERS);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [perspective, setPerspective] = useState<PerspectiveMode>('staker');
  const [sortKey, setSortKey] = useState<SortKey>('tao_in');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [activeSubnet, setActiveSubnet] = useState<SubnetRecord | null>(null);
  const [challengeSubnet, setChallengeSubnet] = useState<SubnetRecord | null>(
    null
  );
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

  const activeFilterCount = useMemo(() => countActiveFilters(filters), [filters]);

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

  const handleToggleRisk = useCallback((risk: RiskLevel) => {
    setFilters((prev) => ({
      ...prev,
      risks: prev.risks.includes(risk)
        ? prev.risks.filter((r) => r !== risk)
        : [...prev.risks, risk],
    }));
  }, []);

  const handleClearRisks = useCallback(() => {
    setFilters((prev) => ({ ...prev, risks: [] }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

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

    const minTao =
      filters.minTaoIn.trim() !== '' ? Number(filters.minTaoIn) : null;
    const maxTop3 =
      filters.maxTop3Pct.trim() !== '' ? Number(filters.maxTop3Pct) / 100 : null;
    const minMiners =
      filters.minActiveMiners.trim() !== ''
        ? Number(filters.minActiveMiners)
        : null;

    const filtered = subnets.filter((s) => {
      // 1. Risk multi-select (OR within group)
      if (filters.risks.length > 0 && !filters.risks.includes(s.risk_level)) {
        return false;
      }

      // 2. Category / Sector multi-select (OR within group)
      const cat: SubnetCategory = s.category ?? 'Unclassified';
      if (filters.categories.length > 0 && !filters.categories.includes(cat)) {
        return false;
      }

      // 3. Liquidity tier multi-select
      if (
        filters.liquidityTiers.length > 0 &&
        !filters.liquidityTiers.includes(s.liquidity_tier)
      ) {
        return false;
      }

      // 4. Miner access multi-select
      if (
        filters.accessGrades.length > 0 &&
        !filters.accessGrades.includes(s.miner_entry_grade)
      ) {
        return false;
      }

      // 5. Routing architecture multi-select
      if (
        filters.routingModes.length > 0 &&
        !filters.routingModes.includes(s.ip_routing_mode)
      ) {
        return false;
      }

      // 6. Rule flags multi-select (OR within selected flag conditions)
      if (filters.flags.length > 0) {
        const sTags = Array.isArray(s.tags) ? s.tags : [];
        const hasAnyRiskFlag = sTags.some((t) => RISK_FLAG_NAMES.has(t));
        const matchesFlag = filters.flags.some((fl) => {
          if (fl === 'NO_RISK_FLAGS') return !hasAnyRiskFlag;
          return sTags.includes(fl);
        });
        if (!matchesFlag) return false;
      }

      // 7. Numeric thresholds
      if (minTao !== null && !Number.isNaN(minTao) && s.tao_in < minTao) {
        return false;
      }
      if (
        maxTop3 !== null &&
        !Number.isNaN(maxTop3) &&
        s.top3_coldkey_share > maxTop3
      ) {
        return false;
      }
      if (
        minMiners !== null &&
        !Number.isNaN(minMiners) &&
        s.active_miners < minMiners
      ) {
        return false;
      }

      // 8. Free-text search (NetUID, name, category, on-chain description)
      if (!q) return true;
      const nameMatch = (s.name || '').toLowerCase().includes(q);
      const catMatch = cat.toLowerCase().includes(q);
      const descMatch = (s.description || '').toLowerCase().includes(q);
      const idStr = String(s.netuid);
      const idMatch =
        idStr === q ||
        idStr === qStripped ||
        `sn${idStr}`.includes(q) ||
        (qStripped.length > 0 && idStr.includes(qStripped));
      return nameMatch || catMatch || descMatch || idMatch;
    });

    const mult = sortDir === 'desc' ? -1 : 1;
    return [...filtered].sort((a, b) => {
      const aVal = Number(a[sortKey] ?? 0);
      const bVal = Number(b[sortKey] ?? 0);
      if (aVal !== bVal) return (aVal - bVal) * mult;
      if (a.tao_in !== b.tao_in) return b.tao_in - a.tao_in;
      return a.netuid - b.netuid;
    });
  }, [subnets, filters, searchQuery, sortKey, sortDir]);

  return (
    <div className="min-h-screen bg-[#0A0C10] text-[#E6EDF3]">
      <Navbar meta={payload.meta} />

      <main className="mx-auto max-w-[1280px] space-y-4 px-4 pb-16 pt-6 sm:px-6">
        <RiskDistributionBar
          meta={payload.meta}
          selectedRisks={filters.risks}
          onToggleRisk={handleToggleRisk}
          onClearRisks={handleClearRisks}
        />

        <Toolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          perspective={perspective}
          onPerspectiveChange={handlePerspectiveChange}
          filtersExpanded={filtersExpanded}
          onToggleFilters={() => setFiltersExpanded((v) => !v)}
          activeFilterCount={activeFilterCount}
          subnetsById={subnetsById}
          activeNetuid={activeSubnet?.netuid ?? null}
          onQuickOpen={(subnet) => setActiveSubnet(subnet)}
        />

        <FilterBar
          meta={payload.meta}
          filters={filters}
          expanded={filtersExpanded}
          onChange={setFilters}
          onReset={handleResetFilters}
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
