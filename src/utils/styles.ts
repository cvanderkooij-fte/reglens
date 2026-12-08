import { AiActRiskTier, EdgeRelationType, PillarId, RuleSeverity } from '../types/audit';

export const PILLAR_META: Record<
  PillarId,
  {
    label: string;
    shortLabel: string;
    bg: string;
    text: string;
    border: string;
    dot: string;
    hex: string;
    hexBg: string;
  }
> = {
  'ai-act': {
    label: 'EU AI Act (2024/1689 + Omnibus 2026)',
    shortLabel: 'EU AI Act',
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
    dot: 'bg-indigo-600',
    hex: '#3730A3',
    hexBg: '#EEF2FF',
  },
  gdpr: {
    label: 'GDPR / AVG & Automated Decisions',
    shortLabel: 'GDPR / AVG',
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
    dot: 'bg-teal-600',
    hex: '#0F766E',
    hexBg: '#F0FDFA',
  },
  transfers: {
    label: 'Transfers, CLOUD Act & Sovereignty',
    shortLabel: 'Transfers & CLOUD Act',
    bg: 'bg-rose-50',
    text: 'text-rose-800',
    border: 'border-rose-200',
    dot: 'bg-rose-600',
    hex: '#9D174D',
    hexBg: '#FDF2F8',
  },
  'ip-scraping': {
    label: 'EU Database Rights & TDM / IP',
    shortLabel: 'IP & Scraping',
    bg: 'bg-violet-50',
    text: 'text-violet-800',
    border: 'border-violet-200',
    dot: 'bg-violet-600',
    hex: '#6D28D9',
    hexBg: '#F5F3FF',
  },
};

export const SEVERITY_META: Record<
  RuleSeverity,
  { label: string; badge: string; borderLeft: string }
> = {
  prohibited: {
    label: 'PROHIBITED BAN',
    badge: 'bg-red-700 text-white border-red-800',
    borderLeft: 'border-l-red-700',
  },
  critical: {
    label: 'CRITICAL',
    badge: 'bg-red-50 text-red-800 border-red-200',
    borderLeft: 'border-l-red-500',
  },
  high: {
    label: 'HIGH',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    borderLeft: 'border-l-amber-500',
  },
  moderate: {
    label: 'MODERATE',
    badge: 'bg-sky-50 text-sky-800 border-sky-200',
    borderLeft: 'border-l-sky-500',
  },
  low: {
    label: 'LOW / PROCEDURAL',
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    borderLeft: 'border-l-slate-400',
  },
};

export const RISK_TIER_STYLE: Record<AiActRiskTier, string> = {
  PROHIBITED: 'bg-red-700 text-white border-red-800',
  HIGH_RISK: 'bg-amber-100 text-amber-900 border-amber-300',
  EXEMPT_ANNEX_III: 'bg-sky-100 text-sky-900 border-sky-300',
  LIMITED_RISK: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  MINIMAL_RISK: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  OUT_OF_SCOPE: 'bg-slate-100 text-slate-700 border-slate-300',
};

export const EDGE_RELATION_META: Record<
  EdgeRelationType,
  { label: string; stroke: string; badgeClass: string; dashed?: boolean }
> = {
  triggers: {
    label: 'Triggers',
    stroke: '#4F46E5',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  },
  reclassifies: {
    label: 'Reclassifies Role',
    stroke: '#D97706',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  overrides: {
    label: 'Overrides / Blocks',
    stroke: '#DC2626',
    badgeClass: 'bg-red-50 text-red-800 border-red-200',
  },
  conflicts: {
    label: 'Legal Conflict',
    stroke: '#BE123C',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dashed: true,
  },
  feeds_into: {
    label: 'Cross-Ref / Feeds Into',
    stroke: '#0D9488',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  mitigates: {
    label: 'Mitigates / Exits',
    stroke: '#16A34A',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dashed: true,
  },
};
