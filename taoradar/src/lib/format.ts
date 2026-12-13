import type { MinerEntryGrade, RiskLevel } from '../types/subnet';

export const RISK_ORDER: RiskLevel[] = [
  'Healthy',
  'Medium Risk',
  'Challenge Needed',
  'High Risk',
];

export interface RiskVisualToken {
  label: RiskLevel;
  bg: string;
  text: string;
  border: string;
  dot: string;
  bar: string;
  barHover: string;
}

export const RISK_STYLES: Record<RiskLevel, RiskVisualToken> = {
  Healthy: {
    label: 'Healthy',
    bg: 'rgba(16,185,129,0.12)',
    text: '#34D399',
    border: 'rgba(16,185,129,0.24)',
    dot: '#34D399',
    bar: '#10B981',
    barHover: '#34D399',
  },
  'Medium Risk': {
    label: 'Medium Risk',
    bg: 'rgba(245,158,11,0.12)',
    text: '#FBBF24',
    border: 'rgba(245,158,11,0.24)',
    dot: '#FBBF24',
    bar: '#D97706',
    barHover: '#F59E0B',
  },
  'Challenge Needed': {
    label: 'Challenge Needed',
    bg: 'rgba(249,115,22,0.12)',
    text: '#FB923C',
    border: 'rgba(249,115,22,0.24)',
    dot: '#FB923C',
    bar: '#EA580C',
    barHover: '#F97316',
  },
  'High Risk': {
    label: 'High Risk',
    bg: 'rgba(239,68,68,0.12)',
    text: '#F87171',
    border: 'rgba(239,68,68,0.24)',
    dot: '#F87171',
    bar: '#DC2626',
    barHover: '#EF4444',
  },
};

export const ACCESS_STYLES: Record<
  MinerEntryGrade,
  { bg: string; text: string; border: string }
> = {
  Open: {
    bg: 'rgba(16,185,129,0.10)',
    text: '#34D399',
    border: 'rgba(16,185,129,0.20)',
  },
  Competitive: {
    bg: 'rgba(245,158,11,0.10)',
    text: '#FBBF24',
    border: 'rgba(245,158,11,0.20)',
  },
  Closed: {
    bg: 'rgba(255,255,255,0.04)',
    text: '#8B949E',
    border: 'rgba(255,255,255,0.09)',
  },
};

export interface FlagMeta {
  shortLabel: string;
  fullLabel: string;
  bg: string;
  text: string;
  border: string;
  priority: number;
}

const FLAG_CATALOG: Record<string, FlagMeta> = {
  Sybil_Farm: {
    shortLabel: 'Sybil_Farm',
    fullLabel: 'Sybil_Farm',
    bg: 'rgba(239,68,68,0.10)',
    text: '#F87171',
    border: 'rgba(239,68,68,0.22)',
    priority: 1,
  },
  IP_Cluster: {
    shortLabel: 'IP_Cluster',
    fullLabel: 'IP_Cluster',
    bg: 'rgba(239,68,68,0.10)',
    text: '#F87171',
    border: 'rgba(239,68,68,0.22)',
    priority: 2,
  },
  Owner_Dominated_Challenge_Needed: {
    shortLabel: 'Owner_Dominated',
    fullLabel: 'Owner_Dominated_Challenge_Needed',
    bg: 'rgba(249,115,22,0.10)',
    text: '#FB923C',
    border: 'rgba(249,115,22,0.22)',
    priority: 3,
  },
  Hardware_Oligopoly: {
    shortLabel: 'Hardware_Oligopoly',
    fullLabel: 'Hardware_Oligopoly',
    bg: 'rgba(245,158,11,0.10)',
    text: '#FBBF24',
    border: 'rgba(245,158,11,0.20)',
    priority: 4,
  },
  Offchain_Routing: {
    shortLabel: 'Offchain_Routing',
    fullLabel: 'Offchain_Routing (Valid Axon IPs < 5)',
    bg: 'rgba(255,255,255,0.04)',
    text: '#8B949E',
    border: 'rgba(255,255,255,0.08)',
    priority: 5,
  },
};

export function getFlagMeta(tag: string): FlagMeta {
  return (
    FLAG_CATALOG[tag] ?? {
      shortLabel: tag,
      fullLabel: tag,
      bg: 'rgba(255,255,255,0.04)',
      text: '#8B949E',
      border: 'rgba(255,255,255,0.08)',
      priority: 99,
    }
  );
}

export function formatTao(value: number | null | undefined, decimals = 1): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return `${value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} τ`;
}

export function formatPct(
  ratio: number | null | undefined,
  decimals = 1
): string {
  if (typeof ratio !== 'number' || Number.isNaN(ratio)) return '—';
  return `${(ratio * 100).toFixed(decimals)}%`;
}

export function formatNumber(
  value: number | null | undefined,
  decimals = 0
): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function shortenAddress(addr: string | null | undefined, head = 8, tail = 5): string {
  if (!addr) return '—';
  if (addr.length <= head + tail + 3) return addr;
  return `${addr.slice(0, head)}…${addr.slice(-tail)}`;
}
