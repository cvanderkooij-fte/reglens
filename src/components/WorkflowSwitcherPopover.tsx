import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Clock,
  Download,
  FileJson,
  FlaskConical,
  FolderOpen,
  Save,
  Trash2,
} from 'lucide-react';
import { evaluateWorkflow, formatRiskTierLabel } from '../engine/auditEngine';
import { Locale } from '../i18n/types';
import { PresetScenario, WorkflowProfile } from '../types/audit';
import { downloadAuditsJson, SavedAudit } from '../utils/auditStorage';
import { RISK_TIER_STYLE } from '../utils/styles';

interface WorkflowSwitcherPopoverProps {
  locale: Locale;
  presets: PresetScenario[];
  savedAudits: SavedAudit[];
  currentProfile: WorkflowProfile;
  activePresetId: string | null;
  activeSavedAuditId: string | null;
  onSelectPreset: (presetId: string) => void;
  onLoadAudit: (audit: SavedAudit) => void;
  onDeleteAudit: (id: string) => void;
  onOpenSaveDrawer: () => void;
}

type PopoverTab = 'presets' | 'saved';

export const WorkflowSwitcherPopover: React.FC<WorkflowSwitcherPopoverProps> = ({
  locale,
  presets,
  savedAudits,
  currentProfile,
  activePresetId,
  activeSavedAuditId,
  onSelectPreset,
  onLoadAudit,
  onDeleteAudit,
  onOpenSaveDrawer,
}) => {
  const isNl = locale === 'nl';
  const L = (nl: string, en: string) => (isNl ? nl : en);

  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<PopoverTab>('presets');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const activePreset = presets.find((p) => p.id === activePresetId) ?? null;
  const activeSaved =
    savedAudits.find((a) => a.id === activeSavedAuditId) ?? null;

  const dotColor = activeSaved
    ? 'bg-indigo-600'
    : activePreset
      ? {
          red: 'bg-red-500',
          amber: 'bg-amber-500',
          emerald: 'bg-emerald-500',
          slate: 'bg-slate-500',
        }[activePreset.badgeColor]
      : 'bg-indigo-500';

  const triggerLabel = activeSaved
    ? activeSaved.name
    : activePreset
      ? activePreset.name
      : currentProfile.name;

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(isNl ? 'nl-NL' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Compact Header Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold shadow-xs transition ${
          isOpen
            ? 'border-indigo-600 bg-indigo-50 text-indigo-950 ring-2 ring-indigo-600/15'
            : 'border-[#E5E2DA] bg-white text-[#141923] hover:border-[#C9C5B9] hover:bg-[#FAF9F6]'
        }`}
      >
        <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
        <span className="hidden sm:inline text-[#5A6475] font-medium">
          {activeSaved ? L('Audit:', 'Audit:') : L('Scenario:', 'Scenario:')}
        </span>
        <span className="max-w-[140px] sm:max-w-[190px] truncate">
          {triggerLabel}
        </span>
        {savedAudits.length > 0 && (
          <span
            className="rounded-full bg-[#141923] px-1.5 py-0.2 font-mono-code text-[10px] font-bold text-white"
            title={L(
              `${savedAudits.length} opgeslagen audits`,
              `${savedAudits.length} saved audits`
            )}
          >
            {savedAudits.length}
          </span>
        )}
        <ChevronDown
          className={`h-3.5 w-3.5 shrink-0 text-[#5A6475] transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Rich Dropdown Popover (Option A + Option C hybrid) */}
      {isOpen && (
        <div className="absolute right-0 mt-2 z-50 w-[min(94vw,540px)] rounded-2xl border border-[#DDD9CE] bg-white shadow-2xl overflow-hidden">
          {/* Popover Header with 2-Tab Switch */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECE9E0] bg-[#FAF9F6] px-4 py-3">
            <div className="inline-flex rounded-xl border border-[#E5E2DA] bg-white p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setTab('presets')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                  tab === 'presets'
                    ? 'bg-[#141923] text-white'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {L(`Voorbeeldscenario's (${presets.length})`, `Test Presets (${presets.length})`)}
              </button>
              <button
                type="button"
                onClick={() => setTab('saved')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                  tab === 'saved'
                    ? 'bg-[#141923] text-white'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5" />
                {L(`Opgeslagen Audits (${savedAudits.length})`, `Saved Audits (${savedAudits.length})`)}
              </button>
            </div>
          </div>

          {/* Popover Body */}
          <div className="p-3.5 max-h-[65vh] overflow-y-auto">
            {tab === 'presets' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {presets.map((preset) => {
                  const isSelected = activePresetId === preset.id;
                  const pDot = {
                    red: 'bg-red-500',
                    amber: 'bg-amber-500',
                    emerald: 'bg-emerald-500',
                    slate: 'bg-slate-500',
                  }[preset.badgeColor];
                  const badgeCls = {
                    red: 'bg-red-50 text-red-700 border-red-200',
                    amber: 'bg-amber-50 text-amber-800 border-amber-200',
                    emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
                    slate: 'bg-slate-100 text-slate-700 border-slate-200',
                  }[preset.badgeColor];

                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onSelectPreset(preset.id);
                        setIsOpen(false);
                      }}
                      className={`text-left rounded-xl border p-3 transition flex flex-col justify-between gap-2 ${
                        isSelected
                          ? 'border-indigo-600 bg-indigo-50/45 ring-1 ring-indigo-600/20'
                          : 'border-[#E5E2DA] bg-white hover:border-indigo-300 hover:bg-[#FAF9F6]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${pDot}`}
                            />
                            <span className="text-xs font-bold text-[#141923] leading-snug">
                              {preset.name}
                            </span>
                          </div>
                          {isSelected && (
                            <Check className="h-4 w-4 shrink-0 text-indigo-600" />
                          )}
                        </div>
                        <p className="text-[11px] leading-relaxed text-[#5A6475]">
                          {preset.tagline}
                        </p>
                      </div>
                      <div>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeCls}`}
                        >
                          {preset.badge}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : savedAudits.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D6D2C7] bg-[#FAF9F6] p-6 text-center space-y-2">
                <FileJson className="mx-auto h-7 w-7 text-slate-400" />
                <div className="text-xs font-bold text-[#141923]">
                  {L('Nog geen opgeslagen audits', 'No saved audits yet')}
                </div>
                <p className="text-[11px] text-[#5A6475] max-w-xs mx-auto">
                  {L(
                    'Sla je huidige workflow op of importeer een .reglens.json-bestand om audits hier direct te kunnen laden.',
                    'Save your current workflow or import a .reglens.json file to switch between your audits here.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onOpenSaveDrawer();
                  }}
                  className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-[#141923] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#252D3F] transition"
                >
                  <Save className="h-3.5 w-3.5" />
                  {L('Huidige Audit Opslaan', 'Save Current Audit')}
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {savedAudits.map((audit) => {
                  const preview = evaluateWorkflow(audit.profile, locale);
                  const isActive = audit.id === activeSavedAuditId;
                  return (
                    <div
                      key={audit.id}
                      className={`rounded-xl border p-3 transition ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50/40'
                          : 'border-[#E5E2DA] bg-white hover:border-[#CBC6BA]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold text-[#141923]">
                              {audit.name}
                            </span>
                            {isActive && (
                              <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                {L('ACTIEF', 'ACTIVE')}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[10px] text-[#5A6475]">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatTimestamp(audit.updatedAt)}
                            </span>
                            <span
                              className={`rounded-full border px-1.5 py-0.2 font-bold ${RISK_TIER_STYLE[preview.aiActRiskTier]}`}
                            >
                              {formatRiskTierLabel(preview.aiActRiskTier, locale)}
                            </span>
                            <span className="font-mono-code font-bold text-[#141923]">
                              {preview.burdenScore}/100
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onLoadAudit(audit);
                              setIsOpen(false);
                            }}
                            className="rounded-lg bg-[#141923] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#252D3F] transition"
                          >
                            {L('Laden', 'Load')}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadAuditsJson([audit], audit.name)
                            }
                            className="rounded-lg border border-[#DDD9CE] bg-white p-1.5 text-[#465062] hover:bg-[#F4F2EC] transition"
                            title={L('Exporteer JSON', 'Export JSON')}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteAudit(audit.id)}
                            className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50 transition"
                            title={L('Verwijderen', 'Delete')}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Popover Footer */}
          <div className="flex items-center justify-between gap-2 border-t border-[#ECE9E0] bg-[#FAF9F6] px-4 py-2.5">
            <span className="text-[11px] text-[#5A6475]">
              {L(
                'Opslaan, notities & .reglens.json import/export',
                'Save snapshots, notes & .reglens.json import/export'
              )}
            </span>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenSaveDrawer();
              }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              <Save className="h-3.5 w-3.5" />
              {L('Opslaan / Beheren…', 'Save / Manage…')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
