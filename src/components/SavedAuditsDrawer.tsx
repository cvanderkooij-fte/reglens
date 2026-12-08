import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Clock,
  Download,
  FileJson,
  FolderOpen,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { evaluateWorkflow, formatRiskTierLabel } from '../engine/auditEngine';
import { Locale } from '../i18n/types';
import { WorkflowProfile } from '../types/audit';
import {
  downloadAuditsJson,
  parseImportedAuditsJson,
  SavedAudit,
} from '../utils/auditStorage';
import { RISK_TIER_STYLE } from '../utils/styles';

interface SavedAuditsDrawerProps {
  isOpen: boolean;
  locale: Locale;
  currentProfile: WorkflowProfile;
  savedAudits: SavedAudit[];
  activeSavedAuditId: string | null;
  onClose: () => void;
  onSaveAsNew: (name: string, notes: string) => void;
  onUpdateExisting: (id: string, name: string, notes: string) => void;
  onLoadAudit: (audit: SavedAudit) => void;
  onDeleteAudit: (id: string) => void;
  onImportAudits: (audits: SavedAudit[]) => void;
}

export const SavedAuditsDrawer: React.FC<SavedAuditsDrawerProps> = ({
  isOpen,
  locale,
  currentProfile,
  savedAudits,
  activeSavedAuditId,
  onClose,
  onSaveAsNew,
  onUpdateExisting,
  onLoadAudit,
  onDeleteAudit,
  onImportAudits,
}) => {
  const isNl = locale === 'nl';
  const L = (nl: string, en: string) => (isNl ? nl : en);

  const activeAudit =
    savedAudits.find((a) => a.id === activeSavedAuditId) ?? null;

  const [nameInput, setNameInput] = useState(currentProfile.name);
  const [notesInput, setNotesInput] = useState(activeAudit?.notes ?? '');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setNameInput(currentProfile.name);
      setNotesInput(activeAudit?.notes ?? '');
      setFeedback(null);
    }
  }, [isOpen, currentProfile.name, activeAudit?.notes]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showFeedback = (type: 'success' | 'error', message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleSaveNew = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim() || currentProfile.name.trim();
    if (!cleanName) {
      showFeedback(
        'error',
        L('Vul een naam in voor de audit.', 'Please enter a name for the audit.')
      );
      return;
    }
    onSaveAsNew(cleanName, notesInput);
    showFeedback(
      'success',
      L(`Audit "${cleanName}" opgeslagen.`, `Saved audit "${cleanName}".`)
    );
  };

  const handleUpdateCurrent = () => {
    if (!activeAudit) return;
    const cleanName = nameInput.trim() || activeAudit.name;
    onUpdateExisting(activeAudit.id, cleanName, notesInput);
    showFeedback(
      'success',
      L(`Audit "${cleanName}" bijgewerkt.`, `Updated audit "${cleanName}".`)
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedAuditsJson(text);
      if (imported.length === 0) {
        showFeedback(
          'error',
          L(
            'Geen geldige RegLens-audit gevonden in dit JSON-bestand.',
            'No valid RegLens audit found in this JSON file.'
          )
        );
      } else {
        onImportAudits(imported);
        showFeedback(
          'success',
          L(
            `${imported.length} ${imported.length === 1 ? 'audit' : 'audits'} geïmporteerd${imported.length === 1 ? ' en geladen' : ''}.`,
            `Imported ${imported.length} ${imported.length === 1 ? 'audit' : 'audits'}${imported.length === 1 ? ' and loaded it' : ''}.`
          )
        );
      }
    } catch {
      showFeedback(
        'error',
        L(
          'Kon JSON-bestand niet lezen. Controleer of het een geldige export is.',
          'Could not read JSON file. Please make sure it is a valid export.'
        )
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const formatTimestamp = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(isNl ? 'nl-NL' : 'en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#141923]/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#E5E2DA] bg-[#F7F6F2] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E5E2DA] bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#141923] text-white">
              <FolderOpen className="h-4 w-4 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[#141923]">
                {L('Audits Opslaan & Laden', 'Save & Load Audits')}
              </h2>
              <p className="text-[11px] text-[#5A6475]">
                {L(
                  'Lokaal in je browser + exporteerbaar als .reglens.json',
                  'Stored in your browser + portable .reglens.json files'
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5A6475] hover:bg-[#F4F2EC] hover:text-[#141923] transition"
            aria-label={L('Sluiten', 'Close')}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                feedback.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              {feedback.type === 'success' ? (
                <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {/* Save Current Workflow Card */}
          <form
            onSubmit={handleSaveNew}
            className="rounded-2xl border border-[#E5E2DA] bg-white p-4 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                {L('Huidige Audit Opslaan', 'Save Current Audit')}
              </span>
              {activeAudit && (
                <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 truncate max-w-[170px]">
                  {L('Geladen:', 'Loaded:')} {activeAudit.name}
                </span>
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#465062]">
                {L('Auditnaam', 'Audit Name')}
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={L(
                  'bijv. HR CV-Matcher v2 (EU-soeverein)',
                  'e.g., HR CV Matcher v2 (EU-Sovereign)'
                )}
                className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2 text-xs font-medium text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#465062]">
                {L('Notitie (optioneel)', 'Notes (optional)')}
              </label>
              <textarea
                rows={2}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder={L(
                  'bijv. Situatie vóór lokale anonimisering / besproken met FG',
                  'e.g., Baseline before local anonymization / DPO review'
                )}
                className="w-full rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2 text-xs text-[#141923] focus:border-indigo-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600/15 resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {activeAudit && (
                <button
                  type="button"
                  onClick={handleUpdateCurrent}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <Save className="h-3.5 w-3.5" />
                  {L('Overschrijf Huidige', 'Update Loaded')}
                </button>
              )}
              <button
                type="submit"
                className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  activeAudit
                    ? 'border border-[#DDD9CE] bg-white text-[#141923] hover:bg-[#F4F2EC]'
                    : 'bg-[#141923] text-white hover:bg-[#252D3F]'
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                {L('Opslaan als Nieuw', 'Save as New')}
              </button>
            </div>
          </form>

          {/* Saved Audits List */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5A6475]">
                {L(
                  `Opgeslagen Audits (${savedAudits.length})`,
                  `Saved Audits (${savedAudits.length})`
                )}
              </span>
              <span className="text-[10px] text-[#5A6475]">
                {L('Incl. gepinde nulmeting', 'Includes pinned baseline')}
              </span>
            </div>

            {savedAudits.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D6D2C7] bg-white/60 p-6 text-center space-y-1.5">
                <FileJson className="mx-auto h-7 w-7 text-slate-400" />
                <div className="text-xs font-bold text-[#141923]">
                  {L('Nog geen opgeslagen audits', 'No saved audits yet')}
                </div>
                <p className="text-[11px] leading-relaxed text-[#5A6475]">
                  {L(
                    'Sla je huidige workflow hierboven op om varianten te vergelijken, of importeer een eerder geëxporteerd .reglens.json-bestand.',
                    'Save your current workflow above to compare variants later, or import a previously exported .reglens.json file.'
                  )}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {savedAudits.map((audit) => {
                  const preview = evaluateWorkflow(audit.profile, locale);
                  const isActive = audit.id === activeSavedAuditId;
                  return (
                    <div
                      key={audit.id}
                      className={`rounded-2xl border p-3.5 transition ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50/40 shadow-xs'
                          : 'border-[#E5E2DA] bg-white hover:border-[#CBC6BA]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="truncate text-xs font-bold text-[#141923]">
                              {audit.name}
                            </h4>
                            {isActive && (
                              <span className="shrink-0 rounded-full bg-indigo-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
                                {L('ACTIEF', 'ACTIVE')}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#5A6475]">
                            <Clock className="h-3 w-3" />
                            <span>{formatTimestamp(audit.updatedAt)}</span>
                          </div>
                        </div>

                        <span className="font-mono-code shrink-0 rounded-lg bg-[#F4F2EC] px-2 py-0.5 text-[11px] font-bold text-[#141923]">
                          {preview.burdenScore}/100
                        </span>
                      </div>

                      {audit.notes && (
                        <p className="mt-2 text-[11px] leading-relaxed text-[#465062] line-clamp-2">
                          {audit.notes}
                        </p>
                      )}

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${RISK_TIER_STYLE[preview.aiActRiskTier]}`}
                        >
                          {formatRiskTierLabel(preview.aiActRiskTier, locale)}
                        </span>
                        <span className="text-[10px] font-medium text-[#5A6475]">
                          · {preview.triggeredCount}{' '}
                          {L('regels actief', 'active rules')}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center gap-1.5 border-t border-[#ECE9E0] pt-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            onLoadAudit(audit);
                            showFeedback(
                              'success',
                              L(
                                `Audit "${audit.name}" geladen.`,
                                `Loaded audit "${audit.name}".`
                              )
                            );
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#141923] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#252D3F] transition"
                        >
                          <FolderOpen className="h-3 w-3" />
                          {L('Laden', 'Load')}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadAuditsJson([audit], audit.name)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#DDD9CE] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#465062] hover:bg-[#F4F2EC] transition"
                          title={L(
                            'Exporteer als .reglens.json',
                            'Export as .reglens.json'
                          )}
                        >
                          <Download className="h-3 w-3" />
                          JSON
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteAudit(audit.id)}
                          className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50 transition"
                          title={L('Verwijderen', 'Delete')}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer: Portable JSON Import & Backup */}
        <div className="border-t border-[#E5E2DA] bg-white p-4 space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD9CE] bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#141923] hover:bg-[#EFECE4] transition"
            >
              <Upload className="h-3.5 w-3.5 text-indigo-600" />
              {L('Importeer (.json)', 'Import (.json)')}
            </button>
            <button
              type="button"
              disabled={savedAudits.length === 0}
              onClick={() =>
                downloadAuditsJson(
                  savedAudits,
                  `reglens-backup-${new Date().toISOString().split('T')[0]}`
                )
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#DDD9CE] bg-white px-3 py-2 text-xs font-semibold text-[#141923] hover:bg-[#F4F2EC] disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              <Download className="h-3.5 w-3.5 text-indigo-600" />
              {L('Exporteer Alles', 'Export All')}
            </button>
          </div>
          <p className="text-[10px] text-center text-[#5A6475]">
            {L(
              'Deel .reglens.json-bestanden met collega’s of bewaar ze bij je projectdocumentatie.',
              'Share .reglens.json files with colleagues or commit them alongside your project docs.'
            )}
          </p>
        </div>
      </aside>
    </div>
  );
};
