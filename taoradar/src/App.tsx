import { useCallback, useMemo, useRef, useState } from 'react';
import rawData from './data/subnets_v2_data.json';
import type {
  McTier,
  MultiFilterState,
  PerspectiveMode,
  RiskLevel,
  SortDirection,
  SortKey,
  SubnetCategory,
  SubnetRecord,
  SubnetsV2Payload,
} from './types/subnet';
import { Navbar, type ActiveTab } from './components/Navbar';
import { EcosystemMap } from './components/EcosystemMap';
import { RiskDonutChart } from './components/RiskDonutChart';
import { Toolbar } from './components/Toolbar';
import { FilterBar, countActiveFilters } from './components/FilterBar';
import { SubnetTable } from './components/SubnetTable';
import { ParticipateTab } from './components/ParticipateTab';
import { Footer } from './components/Footer';
import { EvidenceDrawer } from './components/EvidenceDrawer';
import { ChallengeModal } from './components/ChallengeModal';
import { Toast } from './components/Toast';

const payload = rawData as unknown as SubnetsV2Payload;

const EMPTY_FILTERS: MultiFilterState = {
  risks: [],
  categories: [],
  mcTiers: [],
  liquidityTiers: [],
  accessGrades: [],
  routingModes: [],
  flags: [],
  minMcUsdM: '',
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
  const [activeTab, setActiveTab] = useState<ActiveTab>('radar');
  const [filters, setFilters] = useState<MultiFilterState>(EMPTY_FILTERS);
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [perspective, setPerspective] = useState<PerspectiveMode>('staker');
  const [sortKey, setSortKey] = useState<SortKey>('market_cap_usd');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [activeSubnet, setActiveSubnet] = useState<SubnetRecord | null>(null);
  const [challengeSubnet, setChallengeSubnet] = useState<SubnetRecord | null>(
    null
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const tableSectionRef = useRef<HTMLDivElement | null>(null);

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

  const totalMcUsd = useMemo(() => {
    if (typeof payload.meta.total_market_cap_usd === 'number') {
      return payload.meta.total_market_cap_usd;
    }
    return subnets.reduce((acc, s) => acc + (s.market_cap_usd ?? 0), 0);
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

  const handleFilterByCategoryFromMap = useCallback((cat: SubnetCategory) => {
    setFilters((prev) => ({ ...prev, categories: [cat] }));
    tableSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const handlePerspectiveChange = useCallback((mode: PerspectiveMode) => {
    setPerspective(mode);
    if (mode === 'staker') {
      setSortKey('market_cap_usd');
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

    const minMcUsd =
      filters.minMcUsdM.trim() !== ''
        ? Number(filters.minMcUsdM) * 1_000_000
        : null;
    const minTao =
      filters.minTaoIn.trim() !== '' ? Number(filters.minTaoIn) : null;
    const maxTop3 =
      filters.maxTop3Pct.trim() !== '' ? Number(filters.maxTop3Pct) / 100 : null;
    const minMiners =
      filters.minActiveMiners.trim() !== ''
        ? Number(filters.minActiveMiners)
        : null;

    const filtered = subnets.filter((s) => {
      if (filters.risks.length > 0 && !filters.risks.includes(s.risk_level)) {
        return false;
      }

      const cat: SubnetCategory = s.category ?? 'Unclassified';
      if (filters.categories.length > 0 && !filters.categories.includes(cat)) {
        return false;
      }

      const mcTier: McTier = s.mc_tier ?? 'Small';
      if (filters.mcTiers.length > 0 && !filters.mcTiers.includes(mcTier)) {
        return false;
      }

      if (
        filters.liquidityTiers.length > 0 &&
        !filters.liquidityTiers.includes(s.liquidity_tier)
      ) {
        return false;
      }

      if (
        filters.accessGrades.length > 0 &&
        !filters.accessGrades.includes(s.miner_entry_grade)
      ) {
        return false;
      }

      if (
        filters.routingModes.length > 0 &&
        !filters.routingModes.includes(s.ip_routing_mode)
      ) {
        return false;
      }

      if (filters.flags.length > 0) {
        const sTags = Array.isArray(s.tags) ? s.tags : [];
        const hasAnyRiskFlag = sTags.some((t) => RISK_FLAG_NAMES.has(t));
        const matchesFlag = filters.flags.some((fl) => {
          if (fl === 'NO_RISK_FLAGS') return !hasAnyRiskFlag;
          return sTags.includes(fl);
        });
        if (!matchesFlag) return false;
      }

      if (
        minMcUsd !== null &&
        !Number.isNaN(minMcUsd) &&
        (s.market_cap_usd ?? 0) < minMcUsd
      ) {
        return false;
      }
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
      if ((a.market_cap_usd ?? 0) !== (b.market_cap_usd ?? 0)) {
        return (b.market_cap_usd ?? 0) - (a.market_cap_usd ?? 0);
      }
      return a.netuid - b.netuid;
    });
  }, [subnets, filters, searchQuery, sortKey, sortDir]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0A0C10] text-[#E6EDF3]">
      <Navbar
        meta={payload.meta}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-5 px-4 pb-16 pt-5 sm:px-6">
        {activeTab === 'participate' ? (
          <ParticipateTab
            sn32={subnetsById.get(32)}
            headBlock={payload.meta.head_block}
            onCopy={handleCopy}
          />
        ) : (
          <>
            {/* Top Hero: Interactive Ecosystem Map (8 cols) + Risk Donut Chart (4 cols) */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <EcosystemMap
                  subnets={subnets}
                  totalMcUsd={totalMcUsd}
                  onFilterByCategory={handleFilterByCategoryFromMap}
                  onInspectSubnet={(subnet) => setActiveSubnet(subnet)}
                />
              </div>
              <div className="lg:col-span-4">
                <RiskDonutChart
                  meta={payload.meta}
                  selectedRisks={filters.risks}
                  onToggleRisk={handleToggleRisk}
                  onClearRisks={handleClearRisks}
                />
              </div>
            </div>

            {/* Explorer Section: Search / Perspective / Multi-Filters + Full Radar Table */}
            <div ref={tableSectionRef} className="space-y-3.5 pt-1">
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
            </div>
          </>
        )}
      </main>

      <Footer meta={payload.meta} />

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
