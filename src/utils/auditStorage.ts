import { DEFAULT_CUSTOM_PROFILE } from '../data/presets';
import { WorkflowProfile } from '../types/audit';

export interface SavedAudit {
  id: string;
  name: string;
  notes: string;
  savedAt: string;
  updatedAt: string;
  profile: WorkflowProfile;
  baselineProfile: WorkflowProfile;
}

interface ExportPayloadV1 {
  format: 'reglens-audit';
  version: 1;
  exportedAt: string;
  audits: SavedAudit[];
}

const STORAGE_KEY = 'reglens-saved-audits-v1';
const DRAFT_KEY = 'reglens-active-draft-v1';

export interface ActiveDraft {
  profile: WorkflowProfile;
  baselineProfile: WorkflowProfile;
  activeSavedAuditId: string | null;
  activePresetId: string | null;
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Merge unknown/partial profile safely with defaults so older/imported JSON never crashes */
export function sanitizeProfile(raw: unknown): WorkflowProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const merged: WorkflowProfile = {
    ...DEFAULT_CUSTOM_PROFILE,
  };
  for (const key of Object.keys(DEFAULT_CUSTOM_PROFILE) as (keyof WorkflowProfile)[]) {
    if (key in obj && typeof obj[key] === typeof DEFAULT_CUSTOM_PROFILE[key]) {
      (merged as unknown as Record<string, unknown>)[key] = obj[key];
    }
  }
  return merged;
}

export function loadSavedAudits(): SavedAudit[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const clean: SavedAudit[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const profile = sanitizeProfile(item.profile);
      if (!profile) continue;
      const baselineProfile = sanitizeProfile(item.baselineProfile) ?? { ...profile };
      clean.push({
        id: typeof item.id === 'string' && item.id ? item.id : generateId(),
        name:
          typeof item.name === 'string' && item.name.trim()
            ? item.name.trim()
            : profile.name,
        notes: typeof item.notes === 'string' ? item.notes : '',
        savedAt:
          typeof item.savedAt === 'string'
            ? item.savedAt
            : new Date().toISOString(),
        updatedAt:
          typeof item.updatedAt === 'string'
            ? item.updatedAt
            : new Date().toISOString(),
        profile,
        baselineProfile,
      });
    }
    return clean.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function persistSavedAudits(audits: SavedAudit[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(audits));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function createSavedAuditRecord(
  name: string,
  notes: string,
  profile: WorkflowProfile,
  baselineProfile: WorkflowProfile
): SavedAudit {
  const now = new Date().toISOString();
  const cleanName = name.trim() || profile.name.trim() || 'Untitled Audit';
  return {
    id: generateId(),
    name: cleanName,
    notes: notes.trim(),
    savedAt: now,
    updatedAt: now,
    profile: { ...profile, name: cleanName },
    baselineProfile: { ...baselineProfile },
  };
}

export function loadActiveDraft(): ActiveDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const profile = sanitizeProfile(parsed.profile);
    if (!profile) return null;
    const baselineProfile = sanitizeProfile(parsed.baselineProfile) ?? { ...profile };
    return {
      profile,
      baselineProfile,
      activeSavedAuditId:
        typeof parsed.activeSavedAuditId === 'string'
          ? parsed.activeSavedAuditId
          : null,
      activePresetId:
        typeof parsed.activePresetId === 'string' ? parsed.activePresetId : null,
    };
  } catch {
    return null;
  }
}

export function saveActiveDraft(draft: ActiveDraft): void {
  try {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export function downloadAuditsJson(audits: SavedAudit[], filenameBase: string): void {
  const payload: ExportPayloadV1 = {
    format: 'reglens-audit',
    version: 1,
    exportedAt: new Date().toISOString(),
    audits,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeBase = filenameBase
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'reglens-audit';
  a.href = url;
  a.download = `${safeBase}.reglens.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseImportedAuditsJson(rawText: string): SavedAudit[] {
  const parsed = JSON.parse(rawText);
  const candidates: unknown[] = [];

  if (parsed && typeof parsed === 'object' && Array.isArray(parsed.audits)) {
    candidates.push(...parsed.audits);
  } else if (Array.isArray(parsed)) {
    candidates.push(...parsed);
  } else if (parsed && typeof parsed === 'object' && 'profile' in parsed) {
    candidates.push(parsed);
  } else if (parsed && typeof parsed === 'object' && 'euNexus' in parsed) {
    // Allow importing a raw WorkflowProfile JSON directly
    candidates.push({ profile: parsed, name: (parsed as Record<string, unknown>).name });
  }

  const now = new Date().toISOString();
  const imported: SavedAudit[] = [];

  for (const item of candidates) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const profile = sanitizeProfile(obj.profile);
    if (!profile) continue;
    const baselineProfile = sanitizeProfile(obj.baselineProfile) ?? { ...profile };
    const name =
      typeof obj.name === 'string' && obj.name.trim()
        ? obj.name.trim()
        : profile.name || 'Imported Audit';

    imported.push({
      id: generateId(),
      name,
      notes: typeof obj.notes === 'string' ? obj.notes : '',
      savedAt: typeof obj.savedAt === 'string' ? obj.savedAt : now,
      updatedAt: now,
      profile: { ...profile, name },
      baselineProfile,
    });
  }

  return imported;
}
