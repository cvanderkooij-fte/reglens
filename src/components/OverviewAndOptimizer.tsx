import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  GitBranch,
  RotateCcw,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  Zap,
} from 'lucide-react';
import {
  evaluateWorkflow,
  formatRiskTierLabel,
  formatRoleLabel,
  generateMarkdownReport,
  simulatePatch,
} from '../engine/auditEngine';
import {
  PILLAR_LABELS,
  SEVERITY_LABELS,
  UI_COPY,
} from '../i18n/translations';
import { Locale } from '../i18n/types';
import {
  AuditResult,
  EvaluatedRule,
  PillarId,
  WorkflowProfile,
} from '../types/audit';
import { PILLAR_META, RISK_TIER_STYLE, SEVERITY_META } from '../utils/styles';

interface OverviewAndOptimizerProps {
  locale: Locale;
  profile: WorkflowProfile;
  baselineProfile: WorkflowProfile;
  auditResult: AuditResult;
  onUpdateProfile: (patch: Partial<WorkflowProfile>) => void;
  onPinBaseline: () => void;
  onRevertToBaseline: () => void;
  onOpenSaveLoad: () => void;
  onInspectNodeOnGraph: (nodeId: string) => void;
  onJumpToStep: (stepId: number) => void;
}

export const OverviewAndOptimizer: React.FC<OverviewAndOptimizerProps> = ({
  locale,
  profile,
  baselineProfile,
  auditResult,
  onUpdateProfile,
  onPinBaseline,
  onRevertToBaseline,
  onOpenSaveLoad,
  onInspectNodeOnGraph,
  onJumpToStep,
}) => {
  const copy = UI_COPY[locale];
  const pillarLabels = PILLAR_LABELS[locale];
  const severityLabels = SEVERITY_LABELS[locale];
  const isNl = locale === 'nl';

  const [selectedPillar, setSelectedPillar] = useState<PillarId | 'all'>('all');
  const [showAvoided, setShowAvoided] = useState<boolean>(false);
  const [openWhatIfRuleId, setOpenWhatIfRuleId] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);

  const baselineResult = useMemo(
    () => evaluateWorkflow(baselineProfile, locale),
    [baselineProfile, locale]
  );

  const diffFromBaseline = useMemo(() => {
    const baseIds = new Set(
      baselineResult.rules
        .filter((r) => r.status === 'triggered')
        .map((r) => r.id)
    );
    const currIds = new Set(
      auditResult.rules
        .filter((r) => r.status === 'triggered')
        .map((r) => r.id)
    );
    const eliminated = baselineResult.rules.filter(
      (r) => baseIds.has(r.id) && !currIds.has(r.id)
    );
    const newlyTriggered = auditResult.rules.filter(
      (r) => currIds.has(r.id) && !baseIds.has(r.id)
    );
    const scoreDelta = auditResult.burdenScore - baselineResult.burdenScore;
    const hasChanges =
      JSON.stringify(profile) !== JSON.stringify(baselineProfile);
    return { eliminated, newlyTriggered, scoreDelta, hasChanges };
  }, [profile, baselineProfile, auditResult, baselineResult]);

  const ruleTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of auditResult.rules) {
      map.set(r.id, r.shortTitle);
    }
    return map;
  }, [auditResult.rules]);

  const severityOrder: Record<EvaluatedRule['severity'], number> = {
    prohibited: 0,
    critical: 1,
    high: 2,
    moderate: 3,
    low: 4,
  };

  const triggeredRules = useMemo(
    () =>
      auditResult.rules
        .filter((r) => r.status === 'triggered')
        .filter((r) => selectedPillar === 'all' || r.pillar === selectedPillar)
        .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]),
    [auditResult.rules, selectedPillar]
  );

  const avoidedRules = useMemo(
    () =>
      auditResult.rules
        .filter((r) => r.status !== 'triggered')
        .filter((r) => selectedPillar === 'all' || r.pillar === selectedPillar),
    [auditResult.rules, selectedPillar]
  );

  const pillarCounts = useMemo(() => {
    const counts: Record<PillarId, number> = {
      'ai-act': 0,
      gdpr: 0,
      transfers: 0,
      'ip-scraping': 0,
    };
    for (const r of auditResult.rules) {
      if (r.status === 'triggered') counts[r.pillar] += 1;
    }
    return counts;
  }, [auditResult.rules]);

  const handleCopyReport = async () => {
    const md = generateMarkdownReport(profile, auditResult, locale);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      handleDownloadReport();
    }
  };

  const handleDownloadReport = () => {
    const md = generateMarkdownReport(profile, auditResult, locale);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-audit-${locale}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sovereigntyLabel = {
    DIRECT_US_CONFLICT: {
      text: copy.sovDirectUs,
      cls: 'text-red-700 bg-red-50 border-red-200',
    },
    CLOUD_ACT_RESIDUAL: {
      text: copy.sovResidualUs,
      cls: 'text-amber-800 bg-amber-50 border-amber-200',
    },
    SOVEREIGN_EU: {
      text: copy.sovEu,
      cls: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    },
    NO_TRANSFER: {
      text: copy.sovNone,
      cls: 'text-emerald-800 bg-emerald-50 border-emerald-200',
    },
  }[auditResult.sovereigntyStatus];

  return (
    <div className="space-y-6 pb-12">
      {/* Executive Header & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#5A6475]">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            {copy.overviewKicker}
          </div>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-[#141923]">
            {profile.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenSaveLoad}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 transition"
          >
            <Save className="h-3.5 w-3.5 text-indigo-600" />
            {isNl ? 'Audit Opslaan / Laden' : 'Save / Load Audit'}
          </button>
          <button
            type="button"
            onClick={onPinBaseline}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD9CE] bg-white px-3 py-2 text-xs font-semibold text-[#141923] hover:bg-[#F4F2EC] transition"
          >
            <Bookmark className="h-3.5 w-3.5 text-indigo-600" />
            {copy.pinBaseline}
          </button>
          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#DDD9CE] bg-white px-3 py-2 text-xs font-semibold text-[#141923] hover:bg-[#F4F2EC] transition"
          >
            <Copy className="h-3.5 w-3.5" />
            {copiedReport ? copy.copiedMarkdown : copy.copyBrief}
          </button>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#141923] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#252D3F] transition"
          >
            <Download className="h-3.5 w-3.5" />
            {copy.exportReport}
          </button>
        </div>
      </div>

      {/* Live Baseline Comparison Delta Banner */}
      {diffFromBaseline.hasChanges && (
        <div
          className={`rounded-2xl border p-4 shadow-xs transition-all ${
            diffFromBaseline.scoreDelta <= 0
              ? 'border-emerald-300 bg-emerald-50/80'
              : 'border-amber-300 bg-amber-50/80'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  diffFromBaseline.scoreDelta <= 0
                    ? 'bg-emerald-600 text-white'
                    : 'bg-amber-600 text-white'
                }`}
              >
                <TrendingDown className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-[#141923]">
                    {copy.deltaTitle}
                  </span>
                  <span
                    className={`font-mono-code rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      diffFromBaseline.scoreDelta < 0
                        ? 'bg-emerald-700 text-white'
                        : diffFromBaseline.scoreDelta > 0
                          ? 'bg-red-700 text-white'
                          : 'bg-slate-200 text-slate-800'
                    }`}
                  >
                    {diffFromBaseline.scoreDelta > 0 ? '+' : ''}
                    {diffFromBaseline.scoreDelta} {copy.burdenPts}
                  </span>
                  {baselineResult.aiActRiskTier !== auditResult.aiActRiskTier && (
                    <span className="rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#141923]">
                      {formatRiskTierLabel(baselineResult.aiActRiskTier, locale)} →{' '}
                      {formatRiskTierLabel(auditResult.aiActRiskTier, locale)}
                    </span>
                  )}
                </div>

                <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
                  {diffFromBaseline.eliminated.length > 0 && (
                    <span className="font-medium text-emerald-900">
                      {copy.eliminated} ({diffFromBaseline.eliminated.length}):{' '}
                      {diffFromBaseline.eliminated
                        .map((r) => r.shortTitle)
                        .join(', ')}
                    </span>
                  )}
                  {diffFromBaseline.newlyTriggered.length > 0 && (
                    <span className="font-medium text-red-800">
                      · {copy.added} ({diffFromBaseline.newlyTriggered.length}):{' '}
                      {diffFromBaseline.newlyTriggered
                        .map((r) => r.shortTitle)
                        .join(', ')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRevertToBaseline}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-[#141923] hover:bg-slate-50 transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.revertBaseline}
            </button>
          </div>
        </div>
      )}

      {/* Executive KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E2DA] bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6475]">
            {copy.kpiClassification}
          </div>
          <div className="mt-2">
            <span
              className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${RISK_TIER_STYLE[auditResult.aiActRiskTier]}`}
            >
              {formatRiskTierLabel(auditResult.aiActRiskTier, locale)}
            </span>
          </div>
          <div className="mt-2.5 text-xs text-[#465062]">
            {copy.rolePrefix}{' '}
            <strong className="text-[#141923]">
              {formatRoleLabel(auditResult.effectiveRole, locale)}
            </strong>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E2DA] bg-white p-4 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6475]">
              {copy.kpiBurden}
            </span>
            <span className="font-mono-code text-xs font-bold text-[#141923]">
              {copy.kpiRules(auditResult.triggeredCount)}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-[#141923]">
              {auditResult.burdenScore}
            </span>
            <span className="text-xs font-medium text-[#5A6475]">/ 100</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ECE9E0]">
            <div
              className={`h-full transition-all duration-300 ${
                auditResult.burdenScore >= 65
                  ? 'bg-red-600'
                  : auditResult.burdenScore >= 35
                    ? 'bg-amber-500'
                    : 'bg-emerald-600'
              }`}
              style={{ width: `${auditResult.burdenScore}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5E2DA] bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6475]">
            {copy.kpiExposure}
          </div>
          <div className="mt-2 text-lg font-bold text-[#141923] leading-snug">
            {auditResult.maxFineHeadline}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-[#5A6475]">
            {auditResult.maxFineDetail}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E2DA] bg-white p-4 shadow-xs">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6475]">
            {copy.kpiSovereignty}
          </div>
          <div className="mt-2">
            <span
              className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${sovereigntyLabel.cls}`}
            >
              {sovereigntyLabel.text}
            </span>
          </div>
          <p className="mt-2 text-[11px] font-medium text-[#465062]">
            {auditResult.primaryDeadline}
          </p>
        </div>
      </div>

      {/* Main Split: Left Quick Optimization Sandbox (4 cols) + Right Rule Cards (8 cols) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-[#E5E2DA] bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-[#ECE9E0]">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#141923] text-white">
                <SlidersHorizontal className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#141923]">
                  {copy.sandboxTitle}
                </h3>
                <p className="text-[11px] text-[#5A6475]">
                  {copy.sandboxSubtitle}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              {/* Lever 1: Mechanism */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[#141923]">
                    {isNl ? 'AI-mechanisme (Art. 3(1))' : 'AI Mechanism (Art. 3(1))'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onJumpToStep(1)}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline"
                  >
                    {copy.stepLink(1)}
                  </button>
                </div>
                <select
                  value={profile.systemMechanism}
                  onChange={(e) =>
                    onUpdateProfile({
                      systemMechanism: e.target.value as WorkflowProfile['systemMechanism'],
                    })
                  }
                  className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                >
                  <option value="ai_agent_gpai">
                    {isNl ? 'AI-agent / LLM-pijplijn' : 'AI Agent / LLM Pipeline'}
                  </option>
                  <option value="ai_inference">
                    {isNl ? 'ML / Voorspellende AI' : 'ML / Predictive AI'}
                  </option>
                  <option value="deterministic_rules">
                    {isNl
                      ? 'Alleen deterministische regels (Buiten AI-verord.)'
                      : 'Deterministic Rules Only (Exits AI Act)'}
                  </option>
                </select>
              </div>

              {/* Lever 2: HR Beneficiary */}
              {profile.domain === 'employment_hr' && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-[#141923]">
                      {isNl ? 'HR / Matching-besturingsmodel' : 'HR / Matching Control Model'}
                    </label>
                    <button
                      type="button"
                      onClick={() => onJumpToStep(3)}
                      className="text-[10px] font-semibold text-indigo-600 hover:underline"
                    >
                      {copy.stepLink(3)}
                    </button>
                  </div>
                  <select
                    value={profile.employmentRole}
                    onChange={(e) =>
                      onUpdateProfile({
                        employmentRole: e.target.value as WorkflowProfile['employmentRole'],
                      })
                    }
                    className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                  >
                    <option value="employer_platform_matching">
                      {isNl
                        ? 'Werkgever / Platform Matching (Hoog-Risico)'
                        : 'Employer / Platform Matching (High-Risk)'}
                    </option>
                    <option value="workforce_management">
                      {isNl
                        ? 'Personeelsbeheer / Monitoring (Hoog-Risico)'
                        : 'Workforce Management (High-Risk)'}
                    </option>
                    <option value="candidate_self_controlled">
                      {isNl
                        ? 'Kandidaat-bestuurde Assistent (Geen Hoog-Risico)'
                        : 'Candidate-Controlled Assistant (Not High-Risk)'}
                    </option>
                  </select>
                </div>
              )}

              {/* Lever 3: Profiling & Art. 6(3) */}
              <div className="rounded-xl border border-[#ECE9E0] bg-[#FAF9F6] p-3 space-y-2.5">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <div>
                    <div className="font-semibold text-[#141923]">
                      {isNl
                        ? 'Profileert / Scoort Individuen'
                        : 'Profiles / Scores Individuals'}
                    </div>
                    <div className="text-[10px] text-[#5A6475]">
                      {isNl
                        ? 'Blokkeert Art. 6(3) & triggert DPIA'
                        : 'Blocks Art. 6(3) & triggers DPIA'}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={profile.performsProfiling}
                    onChange={(e) =>
                      onUpdateProfile({ performsProfiling: e.target.checked })
                    }
                    className="h-4 w-4 accent-indigo-600"
                  />
                </label>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#465062]">
                    {isNl ? 'Art. 6(3) Taakreikwijdte' : 'Art. 6(3) Task Scope'}
                  </label>
                  <select
                    value={profile.art63TaskType}
                    onChange={(e) =>
                      onUpdateProfile({
                        art63TaskType: e.target.value as WorkflowProfile['art63TaskType'],
                      })
                    }
                    className="w-full rounded-lg border border-[#DDD9CE] bg-white px-2.5 py-1.5 text-xs font-medium text-[#141923]"
                  >
                    <option value="substantive_evaluation">
                      {isNl
                        ? 'Inhoudelijke evaluatie / Ranking'
                        : 'Substantive Evaluation / Ranking'}
                    </option>
                    <option value="preparatory_only">
                      {isNl
                        ? 'Alleen voorbereidend (Parsen / Vertalen)'
                        : 'Preparatory Only (Parse / Translate)'}
                    </option>
                    <option value="narrow_procedural">
                      {isNl ? 'Beperkte procedurele taak' : 'Narrow Procedural Task'}
                    </option>
                    <option value="improves_human_work">
                      {isNl
                        ? 'Verbetert eerder menselijk werk'
                        : 'Improves Prior Human Work'}
                    </option>
                  </select>
                </div>
              </div>

              {/* Lever 4: Value Chain Role */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[#141923]">
                    {isNl
                      ? 'Bouw- / Integratierol (Art. 25)'
                      : 'Build / Integration Role (Art. 25)'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onJumpToStep(4)}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline"
                  >
                    {copy.stepLink(4)}
                  </button>
                </div>
                <select
                  value={profile.integrationModel}
                  onChange={(e) =>
                    onUpdateProfile({
                      integrationModel: e.target.value as WorkflowProfile['integrationModel'],
                    })
                  }
                  className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                >
                  <option value="gpai_api_wrapper">
                    {isNl
                      ? 'GPAI-API wrapper (Art. 25-valkuil bij HR)'
                      : 'GPAI API Wrapper (Art. 25 Trap if HR)'}
                  </option>
                  <option value="off_the_shelf_as_intended">
                    {isNl
                      ? 'Kant-en-klaar zoals beoogd (Blijft Gebruiker)'
                      : 'Off-the-Shelf As Intended (Stays Deployer)'}
                  </option>
                  <option value="fine_tune_small">
                    {isNl ? 'Fine-tuning <1/3 rekenkracht' : 'Fine-Tuning <1/3 Compute'}
                  </option>
                  <option value="fine_tune_heavy">
                    {isNl
                      ? 'Zware hertraining >1/3 rekenkracht (Art. 53)'
                      : 'Heavy Retraining >1/3 Compute (Art. 53)'}
                  </option>
                  <option value="built_from_scratch_or_self_hosted">
                    {isNl ? 'Zelf gebouwd / Self-hosted' : 'Built In-House / Self-Hosted'}
                  </option>
                </select>
              </div>

              {/* Lever 5: Personal Data Minimization */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[#141923]">
                    {isNl ? 'Persoonsgegevens naar AI' : 'Personal Data Sent to AI'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onJumpToStep(5)}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline"
                  >
                    {copy.stepLink(5)}
                  </button>
                </div>
                <select
                  value={profile.personalDataLevel}
                  onChange={(e) =>
                    onUpdateProfile({
                      personalDataLevel: e.target.value as WorkflowProfile['personalDataLevel'],
                    })
                  }
                  className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                >
                  <option value="identifiable_personal">
                    {isNl ? 'Ruwe herleidbare PII / cv’s' : 'Raw Identifiable PII / CVs'}
                  </option>
                  <option value="pseudonymized_eu_keys">
                    {isNl
                      ? 'Lokaal gepseudonimiseerd (EU-sleutels)'
                      : 'Locally Pseudonymized (EU Keys)'}
                  </option>
                  <option value="truly_anonymized">
                    {isNl
                      ? 'Lokaal echt geanonimiseerd (Buiten AVG)'
                      : 'Truly Anonymized Locally (Exits GDPR)'}
                  </option>
                  <option value="no_personal_data">
                    {isNl ? 'Geen persoonsgegevens' : 'No Personal Data'}
                  </option>
                </select>
              </div>

              {/* Lever 6: Human Oversight */}
              <div className="space-y-1">
                <label className="font-semibold text-[#141923]">
                  {isNl
                    ? 'Menselijk Toezicht (AVG Art. 22)'
                    : 'Human Oversight (GDPR Art. 22)'}
                </label>
                <select
                  value={profile.humanOversightLevel}
                  onChange={(e) =>
                    onUpdateProfile({
                      humanOversightLevel: e.target.value as WorkflowProfile['humanOversightLevel'],
                    })
                  }
                  className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                >
                  <option value="solely_automated_or_rubber_stamp">
                    {isNl
                      ? 'Uitsluitend geautomatiseerd / Afgestempeld'
                      : 'Solely Automated / Rubber-Stamped'}
                  </option>
                  <option value="meaningful_human_intervention">
                    {isNl
                      ? 'Betekenisvol menselijk toezicht (CNIL 3-stappen)'
                      : 'Meaningful Human Review (CNIL 3-Part)'}
                  </option>
                  <option value="no_significant_individual_effect">
                    {isNl
                      ? 'Geen aanmerkelijk individueel effect'
                      : 'No Significant Individual Effect'}
                  </option>
                </select>
              </div>

              {/* Lever 7: Cloud Sovereignty */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[#141923]">
                    {isNl
                      ? 'Cloud & Juridische Jurisdictie'
                      : 'Cloud & Legal Jurisdiction'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onJumpToStep(6)}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline"
                  >
                    {copy.stepLink(6)}
                  </button>
                </div>
                <select
                  value={profile.cloudJurisdiction}
                  onChange={(e) =>
                    onUpdateProfile({
                      cloudJurisdiction: e.target.value as WorkflowProfile['cloudJurisdiction'],
                    })
                  }
                  className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                >
                  <option value="us_hq_us_servers">
                    {isNl
                      ? 'VS-aanbieder op VS-servers (Claude/OpenAI)'
                      : 'US Vendor on US Servers (Claude/OpenAI)'}
                  </option>
                  <option value="us_hq_eu_residency">
                    {isNl
                      ? 'VS-hyperscaler in EU-regio (CLOUD Act!)'
                      : 'US Hyperscaler in EU Region (CLOUD Act!)'}
                  </option>
                  <option value="eu_sovereign_provider">
                    {isNl
                      ? 'EU-soevereine aanbieder (Geen VS-moeder)'
                      : 'EU-Sovereign Provider (No US Parent)'}
                  </option>
                  <option value="on_premise_local_eu">
                    {isNl
                      ? 'On-premise / Lokaal EER-model'
                      : 'On-Premise / Local EEA Model'}
                  </option>
                </select>
              </div>

              {/* Lever 8: Scraping */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-[#141923]">
                    {isNl ? 'Externe Databronnen' : 'External Data Sourcing'}
                  </label>
                  <button
                    type="button"
                    onClick={() => onJumpToStep(7)}
                    className="text-[10px] font-semibold text-indigo-600 hover:underline"
                  >
                    {copy.stepLink(7)}
                  </button>
                </div>
                <select
                  value={profile.scrapingSourceMode}
                  onChange={(e) =>
                    onUpdateProfile({
                      scrapingSourceMode: e.target.value as WorkflowProfile['scrapingSourceMode'],
                      ...(e.target.value === 'user_or_licensed_api'
                        ? { retainsScrapedContactPii: false }
                        : {}),
                    })
                  }
                  className="w-full rounded-lg border border-[#DDD9CE] bg-[#FAF9F6] px-2.5 py-2 text-xs font-medium text-[#141923]"
                >
                  <option value="user_or_licensed_api">
                    {isNl
                      ? 'Gelicentieerde API / Gebruikersinvoer'
                      : 'Licensed API / Direct User Input'}
                  </option>
                  <option value="public_web_scraping">
                    {isNl
                      ? 'Openbare webscraping (Vacaturesites)'
                      : 'Public Web Scraping (Job Boards)'}
                  </option>
                  <option value="gated_portal_scraping">
                    {isNl
                      ? 'Afgeschermde / Login-portaal scraping'
                      : 'Gated / Login Portal Scraping'}
                  </option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT: Triggered Rules & Per-Rule What-If Simulator */}
        <div className="lg:col-span-8 space-y-4">
          {/* Pillar Filter Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E2DA] bg-white p-2.5 shadow-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPillar('all')}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  selectedPillar === 'all'
                    ? 'bg-[#141923] text-white'
                    : 'text-[#5A6475] hover:bg-[#F4F2EC]'
                }`}
              >
                {copy.allActive(auditResult.triggeredCount)}
              </button>
              {(['ai-act', 'gdpr', 'transfers', 'ip-scraping'] as PillarId[]).map(
                (pid) => (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => setSelectedPillar(pid)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      selectedPillar === pid
                        ? `${PILLAR_META[pid].bg} ${PILLAR_META[pid].text} border ${PILLAR_META[pid].border}`
                        : 'text-[#5A6475] hover:bg-[#F4F2EC]'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${PILLAR_META[pid].dot}`}
                    />
                    {pillarLabels[pid].shortLabel} ({pillarCounts[pid]})
                  </button>
                )
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowAvoided((v) => !v)}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 px-2 py-1"
            >
              {showAvoided
                ? copy.hideAvoided(avoidedRules.length)
                : copy.showAvoided(avoidedRules.length)}
            </button>
          </div>

          {triggeredRules.length === 0 ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-emerald-600" />
              <h3 className="mt-3 text-lg font-bold text-emerald-950">
                {copy.zeroRulesTitle}
              </h3>
              <p className="mt-1 text-sm text-emerald-800 max-w-md mx-auto">
                {copy.zeroRulesDesc}
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {triggeredRules.map((rule) => {
                const pillar = PILLAR_META[rule.pillar];
                const sev = SEVERITY_META[rule.severity];
                const isWhatIfOpen = openWhatIfRuleId === rule.id;

                return (
                  <div
                    key={rule.id}
                    className={`rounded-2xl border border-[#E5E2DA] border-l-4 ${sev.borderLeft} bg-white p-5 shadow-xs transition`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wide ${sev.badge}`}
                          >
                            {severityLabels[rule.severity]}
                          </span>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${pillar.bg} ${pillar.text} ${pillar.border}`}
                          >
                            {pillarLabels[rule.pillar].shortLabel}
                          </span>
                          <span className="font-mono-code rounded bg-[#F4F2EC] px-2 py-0.5 text-[11px] font-medium text-[#465062]">
                            {rule.citation}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-[#141923] pt-0.5">
                          {rule.title}
                        </h4>
                      </div>

                      {rule.graphNodeIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectNodeOnGraph(rule.graphNodeIds[0])
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-[#E5E2DA] bg-[#FAF9F6] px-2.5 py-1 text-[11px] font-semibold text-[#465062] hover:border-indigo-300 hover:text-indigo-700 transition"
                        >
                          <GitBranch className="h-3 w-3" />
                          {copy.seeOnMap}
                        </button>
                      )}
                    </div>

                    <div className="mt-3 rounded-xl bg-[#FAF9F6] border border-[#ECE9E0] p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-[#5A6475] mb-1">
                        {copy.whyApplies}
                      </div>
                      <p className="text-xs leading-relaxed text-[#222938]">
                        {rule.whyStatus}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#5A6475]">
                      <span>
                        <strong className="text-[#141923]">
                          {copy.timingLabel}
                        </strong>{' '}
                        {rule.enforcementStatus}
                      </span>
                      <span>
                        <strong className="text-[#141923]">
                          {copy.exposureLabel}
                        </strong>{' '}
                        {rule.fineExposure}
                      </span>
                    </div>

                    {rule.obligations.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {rule.obligations.map((ob, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-[#2E3647]"
                          >
                            {rule.severity === 'prohibited' ? (
                              <AlertOctagon className="h-3.5 w-3.5 shrink-0 text-red-600 mt-0.5" />
                            ) : (
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-indigo-500 mt-0.5" />
                            )}
                            <span className="leading-relaxed">{ob}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {rule.whatIfFixes.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-[#ECE9E0]">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenWhatIfRuleId(isWhatIfOpen ? null : rule.id)
                          }
                          className="inline-flex items-center gap-2 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 transition"
                        >
                          <Zap className="h-3.5 w-3.5 text-indigo-600" />
                          {copy.whatIfButton(rule.whatIfFixes.length)}
                          {isWhatIfOpen ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {isWhatIfOpen && (
                          <div className="mt-3 space-y-2.5">
                            {rule.whatIfFixes.map((fix) => {
                              const sim = simulatePatch(profile, fix, locale);
                              return (
                                <div
                                  key={fix.id}
                                  className="rounded-xl border border-emerald-200 bg-emerald-50/45 p-3.5"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="space-y-1 flex-1 min-w-[220px]">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-xs font-bold text-[#141923]">
                                          {fix.label}
                                        </span>
                                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-700 px-2 py-0.5 font-mono-code text-[10px] font-bold text-white">
                                          <ArrowDownRight className="h-3 w-3" />
                                          {sim.scoreDelta}{' '}
                                          {isNl ? 'ptn' : 'pts'}
                                        </span>
                                      </div>
                                      <p className="text-xs leading-relaxed text-[#3F4A5C]">
                                        {fix.description}
                                      </p>

                                      <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                                        {sim.tierChanged && (
                                          <span className="rounded-md bg-white border border-emerald-300 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                                            {copy.tierShift}{' '}
                                            {formatRiskTierLabel(
                                              sim.before.aiActRiskTier,
                                              locale
                                            )}{' '}
                                            →{' '}
                                            {formatRiskTierLabel(
                                              sim.after.aiActRiskTier,
                                              locale
                                            )}
                                          </span>
                                        )}
                                        {sim.roleChanged && (
                                          <span className="rounded-md bg-white border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-900">
                                            {copy.roleShift}{' '}
                                            {formatRoleLabel(
                                              sim.after.effectiveRole,
                                              locale
                                            )}
                                          </span>
                                        )}
                                        {sim.removedRuleIds.length > 0 && (
                                          <span className="text-[11px] font-semibold text-emerald-900">
                                            {copy.alsoEliminates(
                                              sim.removedRuleIds.length
                                            )}{' '}
                                            {sim.removedRuleIds
                                              .map(
                                                (id) =>
                                                  ruleTitleById.get(id) ?? id
                                              )
                                              .join(' · ')}
                                          </span>
                                        )}
                                        {sim.addedRuleIds.length > 0 && (
                                          <span className="text-[11px] font-medium text-amber-800 flex items-center gap-1">
                                            <AlertTriangle className="h-3 w-3" />
                                            {copy.addsLabel}{' '}
                                            {sim.addedRuleIds
                                              .map(
                                                (id) =>
                                                  ruleTitleById.get(id) ?? id
                                              )
                                              .join(', ')}
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={() => {
                                        onUpdateProfile(fix.patch);
                                        setOpenWhatIfRuleId(null);
                                      }}
                                      className="shrink-0 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-800 transition"
                                    >
                                      {copy.applyChange}
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {showAvoided && avoidedRules.length > 0 && (
            <div className="space-y-2.5 pt-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {copy.avoidedHeading(avoidedRules.length)}
              </div>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {avoidedRules.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-950">
                        {r.shortTitle}
                      </span>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {r.status === 'mitigated'
                          ? copy.mitigatedBadge
                          : copy.avoidedBadge}
                      </span>
                    </div>
                    <div className="font-mono-code text-[10px] text-emerald-800/80 mt-0.5">
                      {r.citation}
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-[#3F4A5C]">
                      {r.whyStatus}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
