import type { AthleteMaster, AthleteReport } from '../types/kumite';
import { SEED_ATHLETES } from '../data/seedAthletes';
import { deriveAthletesFromReports, normalizeReportIdentity } from './athleteDb';

const STORAGE_KEY = 'kumite_pro_wkf_reports_v1';
const ATHLETES_KEY = 'kumite_pro_athletes_master_v1';
const ACTIVE_ID_KEY = 'kumite_pro_wkf_active_id_v1';

export function loadStoredReports(): AthleteReport[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = structuredClone(SEED_ATHLETES).map(normalizeReportIdentity);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(isValidReportShape)) {
      return parsed.map(normalizeReportIdentity);
    }
  } catch {
    // Fallback cleanly to seed data if storage is unavailable or corrupted
  }
  return structuredClone(SEED_ATHLETES).map(normalizeReportIdentity);
}

export function saveStoredReports(reports: AthleteReport[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports));
    return true;
  } catch {
    return false;
  }
}

export function loadStoredAthletes(reports: AthleteReport[]): AthleteMaster[] {
  try {
    const raw = window.localStorage.getItem(ATHLETES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const valid = parsed.filter(isValidAthleteMasterShape);
        return deriveAthletesFromReports(reports, valid);
      }
    }
  } catch {
    // Derive cleanly from reports
  }
  const derived = deriveAthletesFromReports(reports);
  saveStoredAthletes(derived);
  return derived;
}

export function saveStoredAthletes(athletes: AthleteMaster[]): boolean {
  try {
    window.localStorage.setItem(ATHLETES_KEY, JSON.stringify(athletes));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveReportId(reports: AthleteReport[]): string {
  try {
    const stored = window.localStorage.getItem(ACTIVE_ID_KEY);
    if (stored && reports.some((r) => r.id === stored)) {
      return stored;
    }
  } catch {
    // Ignore storage read error
  }
  return reports[0]?.id ?? '';
}

export function saveActiveReportId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // Ignore storage write error
  }
}

export function isValidAthleteMasterShape(item: unknown): item is AthleteMaster {
  if (!item || typeof item !== 'object') return false;
  const a = item as Partial<AthleteMaster>;
  return (
    typeof a.id === 'string' &&
    a.id.length > 0 &&
    typeof a.name === 'string' &&
    (a.gender === 'Putra' || a.gender === 'Putri')
  );
}

export function isValidReportShape(item: unknown): item is AthleteReport {
  if (!item || typeof item !== 'object') return false;
  const r = item as Partial<AthleteReport>;
  return (
    typeof r.id === 'string' &&
    Boolean(r.profile && typeof r.profile.name === 'string') &&
    Boolean(r.physical && typeof r.physical === 'object') &&
    Boolean(r.techniques && typeof r.techniques === 'object') &&
    Boolean(r.movement && typeof r.movement === 'object') &&
    Boolean(r.cardio && typeof r.cardio === 'object') &&
    Boolean(r.matchStats && typeof r.matchStats === 'object')
  );
}

export function exportReportsAsJson(
  reports: AthleteReport[],
  singleReport?: AthleteReport,
  athletes?: AthleteMaster[]
): void {
  const payload = singleReport
    ? {
        app: 'KUMITE PRO — Database & Rapot Atlet Karate',
        exportedAt: new Date().toISOString(),
        version: 2,
        reports: [singleReport]
      }
    : {
        app: 'KUMITE PRO — Database & Rapot Atlet Karate',
        exportedAt: new Date().toISOString(),
        version: 2,
        athletes: athletes ?? deriveAthletesFromReports(reports),
        reports
      };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = singleReport
    ? singleReport.profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    : 'database-atlet';
  a.href = url;
  a.download = `kumite-pro-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedReportsJson(jsonText: string): {
  athletes: AthleteMaster[];
  reports: AthleteReport[];
  error: string | null;
} {
  try {
    const parsed = JSON.parse(jsonText);
    const list: unknown[] = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.reports)
      ? parsed.reports
      : isValidReportShape(parsed)
      ? [parsed]
      : [];

    const validReports = list.filter(isValidReportShape).map(normalizeReportIdentity);
    const rawAthletes: unknown[] = Array.isArray(parsed?.athletes) ? parsed.athletes : [];
    const validAthletes = rawAthletes.filter(isValidAthleteMasterShape);

    if (validReports.length === 0 && validAthletes.length === 0) {
      return {
        athletes: [],
        reports: [],
        error: 'Format JSON tidak sesuai struktur database/rapot KUMITE PRO.'
      };
    }
    return {
      athletes: deriveAthletesFromReports(validReports, validAthletes),
      reports: validReports,
      error: null
    };
  } catch {
    return {
      athletes: [],
      reports: [],
      error: 'File JSON rusak atau tidak dapat dibaca.'
    };
  }
}
