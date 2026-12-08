import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  FlaskConical,
  FolderOpen,
  GitBranch,
  Globe,
  Scale,
  SlidersHorizontal,
} from 'lucide-react';
import { InterconnectionMap } from './components/InterconnectionMap';
import { OverviewAndOptimizer } from './components/OverviewAndOptimizer';
import { SavedAuditsDrawer } from './components/SavedAuditsDrawer';
import { StepWizard } from './components/StepWizard';
import { PRESET_SCENARIOS } from './data/presets';
import { PRESET_SCENARIOS_NL } from './data/presets.nl';
import { evaluateWorkflow } from './engine/auditEngine';
import { UI_COPY } from './i18n/translations';
import { Locale } from './i18n/types';
import { WorkflowProfile } from './types/audit';
import {
  createSavedAuditRecord,
  loadActiveDraft,
  loadSavedAudits,
  persistSavedAudits,
  saveActiveDraft,
  SavedAudit,
} from './utils/auditStorage';

type ActiveTab = 'audit' | 'overview' | 'graph';

export function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = window.localStorage.getItem('reglens-locale');
      return saved === 'en' ? 'en' : 'nl';
    } catch {
      return 'nl';
    }
  });

  const presets = locale === 'nl' ? PRESET_SCENARIOS_NL : PRESET_SCENARIOS;
  const copy = UI_COPY[locale];

  const [initialDraft] = useState(() => loadActiveDraft());
  const [savedAudits, setSavedAudits] = useState<SavedAudit[]>(() =>
    loadSavedAudits()
  );
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>('audit');
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialDraft ? initialDraft.activePresetId : PRESET_SCENARIOS_NL[0].id
  );
  const [activeSavedAuditId, setActiveSavedAuditId] = useState<string | null>(
    initialDraft?.activeSavedAuditId ?? null
  );
  const [profile, setProfile] = useState<WorkflowProfile>(
    initialDraft?.profile ?? PRESET_SCENARIOS_NL[0].profile
  );
  const [baselineProfile, setBaselineProfile] = useState<WorkflowProfile>(
    initialDraft?.baselineProfile ?? PRESET_SCENARIOS_NL[0].profile
  );
  const [focusedGraphNodeId, setFocusedGraphNodeId] = useState<string | null>(
    null
  );

  // Persist locale
  useEffect(() => {
    document.title = copy.docTitle;
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem('reglens-locale', locale);
    } catch {
      // ignore storage restrictions
    }
  }, [locale, copy.docTitle]);

  // Auto-save working draft on every change so refreshing preserves progress
  useEffect(() => {
    saveActiveDraft({
      profile,
      baselineProfile,
      activeSavedAuditId,
      activePresetId,
    });
  }, [profile, baselineProfile, activeSavedAuditId, activePresetId]);

  const handleToggleLocale = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    const prevPresets = locale === 'nl' ? PRESET_SCENARIOS_NL : PRESET_SCENARIOS;
    const nextPresets = nextLocale === 'nl' ? PRESET_SCENARIOS_NL : PRESET_SCENARIOS;
    const matchedPrev = prevPresets.find((p) => p.profile.name === profile.name);
    const matchedNext = matchedPrev
      ? nextPresets.find((p) => p.id === matchedPrev.id)
      : undefined;

    setLocale(nextLocale);
    if (matchedNext) {
      setProfile((prev) => ({ ...prev, name: matchedNext.profile.name }));
      setBaselineProfile((prev) => ({ ...prev, name: matchedNext.profile.name }));
    }
  };

  const auditResult = useMemo(
    () => evaluateWorkflow(profile, locale),
    [profile, locale]
  );

  const handleUpdateProfile = (patch: Partial<WorkflowProfile>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectPreset = (presetId: string) => {
    const found = presets.find((s) => s.id === presetId);
    if (!found) return;
    setActivePresetId(presetId);
    setActiveSavedAuditId(null);
    setProfile({ ...found.profile });
    setBaselineProfile({ ...found.profile });
  };

  const handleSaveAsNew = (name: string, notes: string) => {
    const record = createSavedAuditRecord(name, notes, profile, baselineProfile);
    setSavedAudits((prev) => {
      const next = [record, ...prev];
      persistSavedAudits(next);
      return next;
    });
    setProfile((prev) => ({ ...prev, name: record.name }));
    setActiveSavedAuditId(record.id);
    setActivePresetId(null);
  };

  const handleUpdateExisting = (id: string, name: string, notes: string) => {
    const now = new Date().toISOString();
    const cleanName = name.trim() || profile.name;
    setSavedAudits((prev) => {
      const next = prev
        .map((a) =>
          a.id === id
            ? {
                ...a,
                name: cleanName,
                notes: notes.trim(),
                updatedAt: now,
                profile: { ...profile, name: cleanName },
                baselineProfile: { ...baselineProfile },
              }
            : a
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      persistSavedAudits(next);
      return next;
    });
    setProfile((prev) => ({ ...prev, name: cleanName }));
  };

  const handleLoadAudit = (audit: SavedAudit) => {
    setProfile({ ...audit.profile });
    setBaselineProfile({ ...audit.baselineProfile });
    setActiveSavedAuditId(audit.id);
    setActivePresetId(null);
  };

  const handleDeleteAudit = (id: string) => {
    setSavedAudits((prev) => {
      const next = prev.filter((a) => a.id !== id);
      persistSavedAudits(next);
      return next;
    });
    if (activeSavedAuditId === id) {
      setActiveSavedAuditId(null);
    }
  };

  const handleImportAudits = (imported: SavedAudit[]) => {
    setSavedAudits((prev) => {
      const next = [...imported, ...prev].sort((a, b) =>
        b.updatedAt.localeCompare(a.updatedAt)
      );
      persistSavedAudits(next);
      return next;
    });
    if (imported.length === 1) {
      handleLoadAudit(imported[0]);
    }
  };

  const handleInspectNodeOnGraph = (nodeId: string) => {
    setFocusedGraphNodeId(nodeId);
    setActiveTab('graph');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToStep = (stepId: number) => {
    setCurrentStep(stepId);
    setActiveTab('audit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#141923]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 border-b border-[#E5E2DA] bg-[#F7F6F2]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#141923] text-white shadow-xs">
              <Scale className="h-5 w-5 text-indigo-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-[#141923]">
                  RegLens
                </h1>
                <span className="rounded-md bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 font-mono-code text-[10px] font-semibold text-indigo-800">
                  {copy.brandBadge}
                </span>
              </div>
              <p className="text-[11px] text-[#5A6475]">{copy.brandSub}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Primary 3-Tab Switcher */}
            <nav className="flex items-center rounded-xl border border-[#E5E2DA] bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveTab('audit')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'audit'
                    ? 'bg-[#141923] text-white shadow-xs'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {copy.tabAudit}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('overview')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'overview'
                    ? 'bg-[#141923] text-white shadow-xs'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                {copy.tabOverview}
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.2 font-mono-code text-[10px] font-bold ${
                    activeTab === 'overview'
                      ? 'bg-indigo-500 text-white'
                      : auditResult.criticalOrProhibitedCount > 0
                        ? 'bg-red-100 text-red-700'
                        : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {auditResult.triggeredCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('graph')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'graph'
                    ? 'bg-[#141923] text-white shadow-xs'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                <GitBranch className="h-3.5 w-3.5" />
                {copy.tabGraph}
              </button>
            </nav>

            {/* Save / Load Audits Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-xs transition ${
                activeSavedAuditId
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-900 hover:bg-indigo-100'
                  : 'border-[#E5E2DA] bg-white text-[#141923] hover:bg-[#F4F2EC]'
              }`}
              title={
                locale === 'nl'
                  ? 'Audits opslaan, laden of als JSON exporteren/importeren'
                  : 'Save, load, or export/import audits as JSON'
              }
            >
              <FolderOpen className="h-3.5 w-3.5 text-indigo-600" />
              <span>{locale === 'nl' ? 'Opslaan / Laden' : 'Save / Load'}</span>
              {savedAudits.length > 0 && (
                <span className="rounded-full bg-[#141923] px-1.5 py-0.2 font-mono-code text-[10px] font-bold text-white">
                  {savedAudits.length}
                </span>
              )}
            </button>

            {/* Language Switcher (NL / EN) */}
            <div
              className="inline-flex items-center rounded-xl border border-[#E5E2DA] bg-white p-1 shadow-xs"
              role="group"
              aria-label="Language"
            >
              <Globe className="mx-1.5 h-3.5 w-3.5 text-[#5A6475]" />
              <button
                type="button"
                onClick={() => handleToggleLocale('nl')}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  locale === 'nl'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                NL
              </button>
              <button
                type="button"
                onClick={() => handleToggleLocale('en')}
                className={`rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                  locale === 'en'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                EN
              </button>
            </div>
          </div>
        </div>

        {/* Compact Preset Scenarios Bar */}
        <div className="border-t border-[#ECE9E0] bg-white/70">
          <div className="mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto px-4 py-2 sm:px-6">
            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#5A6475]">
              <FlaskConical className="h-3.5 w-3.5 text-indigo-600" />
              {copy.testPresets}
            </span>
            {presets.map((preset) => {
              const isSelected = activePresetId === preset.id;
              const dotColor = {
                red: 'bg-red-500',
                amber: 'bg-amber-500',
                emerald: 'bg-emerald-500',
                slate: 'bg-slate-500',
              }[preset.badgeColor];

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-semibold'
                      : 'border-[#E5E2DA] bg-white text-[#465062] hover:border-[#C9C5B9]'
                  }`}
                  title={preset.tagline}
                >
                  <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                  <span>{preset.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {activeTab === 'audit' && (
          <StepWizard
            locale={locale}
            profile={profile}
            auditResult={auditResult}
            currentStep={currentStep}
            onStepChange={setCurrentStep}
            onUpdateProfile={handleUpdateProfile}
            onFinishToOverview={() => {
              setActiveTab('overview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'overview' && (
          <OverviewAndOptimizer
            locale={locale}
            profile={profile}
            baselineProfile={baselineProfile}
            auditResult={auditResult}
            onUpdateProfile={handleUpdateProfile}
            onPinBaseline={() => setBaselineProfile({ ...profile })}
            onRevertToBaseline={() => setProfile({ ...baselineProfile })}
            onOpenSaveLoad={() => setIsDrawerOpen(true)}
            onInspectNodeOnGraph={handleInspectNodeOnGraph}
            onJumpToStep={handleJumpToStep}
          />
        )}

        {activeTab === 'graph' && (
          <InterconnectionMap
            key={`${locale}-${focusedGraphNodeId ?? 'default'}`}
            locale={locale}
            auditResult={auditResult}
            initialSelectedNodeId={focusedGraphNodeId}
            onJumpToStep={handleJumpToStep}
          />
        )}
      </main>

      {/* Saved Audits Slide-Over Drawer */}
      <SavedAuditsDrawer
        isOpen={isDrawerOpen}
        locale={locale}
        currentProfile={profile}
        savedAudits={savedAudits}
        activeSavedAuditId={activeSavedAuditId}
        onClose={() => setIsDrawerOpen(false)}
        onSaveAsNew={handleSaveAsNew}
        onUpdateExisting={handleUpdateExisting}
        onLoadAudit={handleLoadAudit}
        onDeleteAudit={handleDeleteAudit}
        onImportAudits={handleImportAudits}
      />
    </div>
  );
}

export default App;
