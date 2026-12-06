import type {
  AthleteEventPair,
  AthleteMaster,
  AthleteReport,
  AthleteStatus,
  AthleteSummary,
  DominantStance,
  Gender,
  ReportPhase
} from '../types/kumite';
import { computeAthleteAnalytics, createBlankAthleteReport, round1 } from './scoring';

export function slugifyId(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || fallback;
}

/**
 * Generates canonical track-record label matching the coach's convention:
 * e.g. "Pra-Open Daerah 2026 Yasfi" or "Laga-Open Daerah 2026 Yasfi".
 */
export function formatRecordLabel(
  phase: ReportPhase,
  eventName: string,
  athleteName: string
): string {
  const prefix = phase === 'Pra-Pertandingan' ? 'Pra' : 'Laga';
  const cleanEvent = (eventName || 'Pertandingan').trim().replace(/\s+/g, ' ');
  const cleanAthlete = (athleteName || 'Atlet').trim().replace(/\s+/g, ' ');
  return `${prefix}-${cleanEvent} ${cleanAthlete}`.slice(0, 180);
}

export function deriveAthleteIdFromName(name: string): string {
  return `ath-${slugifyId(name, 'atlet')}`;
}

export function normalizeReportIdentity(report: AthleteReport): AthleteReport {
  const athleteId =
    report.athleteId && /^[a-zA-Z0-9_\-]+$/.test(report.athleteId)
      ? report.athleteId
      : deriveAthleteIdFromName(report.profile.name);
  const recordLabel = formatRecordLabel(
    report.profile.phase,
    report.profile.targetEvent,
    report.profile.name
  );
  return {
    ...report,
    athleteId,
    recordLabel
  };
}

export function normalizeEventKey(eventName: string): string {
  return (eventName || 'Pertandingan Tanpa Nama').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function deriveAthletesFromReports(
  reports: AthleteReport[],
  existingAthletes: AthleteMaster[] = []
): AthleteMaster[] {
  const byId = new Map<string, AthleteMaster>();

  for (const ath of existingAthletes) {
    byId.set(ath.id, { ...ath });
  }

  // Sort reports oldest-to-newest so newest profile info fills in defaults when missing
  const sorted = [...reports]
    .map(normalizeReportIdentity)
    .sort((a, b) => (a.profile.testDate || '').localeCompare(b.profile.testDate || ''));

  for (const rep of sorted) {
    const id = rep.athleteId!;
    if (!byId.has(id)) {
      byId.set(id, {
        id,
        name: rep.profile.name || 'Atlet Baru',
        gender: rep.profile.gender,
        weightClass: rep.profile.weightClass || '-67kg Senior Putra',
        dominantStance: rep.profile.dominantStance,
        heightCm: rep.profile.heightCm,
        weightKg: rep.profile.weightKg,
        coachName: rep.profile.coachName || '',
        notes: '',
        status: 'Aktif',
        updatedAt: rep.updatedAt
      });
    }
  }

  return Array.from(byId.values()).sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));
}

export function groupAthleteEvents(
  athleteId: string,
  reports: AthleteReport[]
): AthleteEventPair[] {
  const athleteReports = reports
    .map(normalizeReportIdentity)
    .filter((r) => r.athleteId === athleteId);

  const map = new Map<string, AthleteEventPair>();

  for (const rep of athleteReports) {
    const eventName = (rep.profile.targetEvent || 'Pertandingan Dojo').trim();
    const key = normalizeEventKey(eventName);
    const analytics = computeAthleteAnalytics(rep);

    let pair = map.get(key);
    if (!pair) {
      pair = {
        eventKey: key,
        eventName,
        latestDate: rep.profile.testDate || '',
        praRecord: null,
        lagaRecord: null,
        praReadiness: null,
        lagaReadiness: null,
        readinessDelta: null
      };
      map.set(key, pair);
    }

    if ((rep.profile.testDate || '') > pair.latestDate) {
      pair.latestDate = rep.profile.testDate || '';
    }

    if (rep.profile.phase === 'Pra-Pertandingan') {
      if (!pair.praRecord || (rep.updatedAt || '') >= (pair.praRecord.updatedAt || '')) {
        pair.praRecord = rep;
        pair.praReadiness = analytics.readinessIndex;
      }
    } else {
      if (!pair.lagaRecord || (rep.updatedAt || '') >= (pair.lagaRecord.updatedAt || '')) {
        pair.lagaRecord = rep;
        pair.lagaReadiness = analytics.readinessIndex;
      }
    }
  }

  const pairs = Array.from(map.values()).map((pair) => ({
    ...pair,
    readinessDelta:
      pair.praReadiness !== null && pair.lagaReadiness !== null
        ? round1(pair.lagaReadiness - pair.praReadiness)
        : null
  }));

  return pairs.sort((a, b) => b.latestDate.localeCompare(a.latestDate));
}

export function buildAthleteSummaries(
  athletes: AthleteMaster[],
  reports: AthleteReport[]
): AthleteSummary[] {
  const normalizedReports = reports.map(normalizeReportIdentity);

  return athletes.map((athlete) => {
    const records = normalizedReports
      .filter((r) => r.athleteId === athlete.id)
      .sort((a, b) => {
        const byDate = (b.profile.testDate || '').localeCompare(a.profile.testDate || '');
        if (byDate !== 0) return byDate;
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      });

    const events = groupAthleteEvents(athlete.id, records);
    const praCount = records.filter((r) => r.profile.phase === 'Pra-Pertandingan').length;
    const lagaCount = records.filter((r) => r.profile.phase === 'Evaluasi Pertandingan').length;
    const latestRecord = records[0] ?? null;
    const latestReadiness = latestRecord
      ? computeAthleteAnalytics(latestRecord).readinessIndex
      : null;

    return {
      athlete,
      records,
      events,
      praCount,
      lagaCount,
      latestReadiness,
      latestRecord
    };
  });
}

export function createNewAthleteMaster(input: {
  name: string;
  gender: Gender;
  weightClass: string;
  dominantStance: DominantStance;
  heightCm?: number | null;
  weightKg?: number | null;
  coachName?: string;
  notes?: string;
  status?: AthleteStatus;
}): AthleteMaster {
  const cleanName = input.name.trim() || 'Atlet Baru';
  const id = `ath-${slugifyId(cleanName, 'atlet')}-${Math.random().toString(36).slice(2, 6)}`;
  return {
    id,
    name: cleanName.slice(0, 100),
    gender: input.gender,
    weightClass: (input.weightClass.trim() || '-67kg Senior Putra').slice(0, 60),
    dominantStance: input.dominantStance,
    heightCm:
      typeof input.heightCm === 'number' && Number.isFinite(input.heightCm)
        ? input.heightCm
        : null,
    weightKg:
      typeof input.weightKg === 'number' && Number.isFinite(input.weightKg)
        ? input.weightKg
        : null,
    coachName: (input.coachName ?? '').trim().slice(0, 100),
    notes: (input.notes ?? '').trim().slice(0, 600),
    status: input.status ?? 'Aktif',
    updatedAt: new Date().toISOString()
  };
}

export function createRecordForAthlete(
  athlete: AthleteMaster,
  eventName: string,
  phase: ReportPhase,
  testDate?: string,
  baselineFrom?: AthleteReport | null
): AthleteReport {
  const cleanEvent = (eventName.trim() || 'Pertandingan Dojo').slice(0, 120);
  const dateStr =
    testDate && /^\d{4}-\d{2}-\d{2}$/.test(testDate)
      ? testDate
      : new Date().toISOString().slice(0, 10);

  const prefix = phase === 'Pra-Pertandingan' ? 'pra' : 'laga';
  const recordId = `${prefix}-${slugifyId(cleanEvent, 'event').slice(0, 36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;

  const base = baselineFrom ? structuredClone(baselineFrom) : createBlankAthleteReport(1);

  return {
    ...base,
    id: recordId,
    athleteId: athlete.id,
    recordLabel: formatRecordLabel(phase, cleanEvent, athlete.name),
    updatedAt: new Date().toISOString(),
    profile: {
      ...base.profile,
      name: athlete.name,
      gender: athlete.gender,
      weightClass: athlete.weightClass,
      dominantStance: athlete.dominantStance,
      heightCm: athlete.heightCm,
      weightKg: athlete.weightKg,
      coachName: athlete.coachName || base.profile.coachName,
      phase,
      targetEvent: cleanEvent,
      testDate: dateStr
    },
    savedGamePlan: null
  };
}

export function syncAthleteProfileToReports(
  athlete: AthleteMaster,
  reports: AthleteReport[]
): AthleteReport[] {
  return reports.map((raw) => {
    const rep = normalizeReportIdentity(raw);
    if (rep.athleteId !== athlete.id) return rep;
    return {
      ...rep,
      athleteId: athlete.id,
      recordLabel: formatRecordLabel(rep.profile.phase, rep.profile.targetEvent, athlete.name),
      profile: {
        ...rep.profile,
        name: athlete.name,
        gender: athlete.gender,
        weightClass: athlete.weightClass,
        dominantStance: athlete.dominantStance,
        heightCm: athlete.heightCm,
        weightKg: athlete.weightKg,
        coachName: athlete.coachName || rep.profile.coachName
      }
    };
  });
}

export function sanitizeAthleteForFirestore(athlete: AthleteMaster, uid: string) {
  const heightCm =
    typeof athlete.heightCm === 'number' &&
    Number.isFinite(athlete.heightCm) &&
    athlete.heightCm >= 80 &&
    athlete.heightCm <= 240
      ? athlete.heightCm
      : null;

  const weightKg =
    typeof athlete.weightKg === 'number' &&
    Number.isFinite(athlete.weightKg) &&
    athlete.weightKg >= 20 &&
    athlete.weightKg <= 180
      ? athlete.weightKg
      : null;

  return {
    name: (athlete.name.trim() || 'Atlet').slice(0, 100),
    gender: athlete.gender === 'Putri' ? 'Putri' : 'Putra',
    weightClass: (athlete.weightClass.trim() || '-67kg Senior Putra').slice(0, 60),
    dominantStance:
      athlete.dominantStance === 'Kanan di Depan' ? 'Kanan di Depan' : 'Kiri di Depan',
    heightCm,
    weightKg,
    coachName: (athlete.coachName || '').trim().slice(0, 100),
    notes: (athlete.notes || '').trim().slice(0, 600),
    status:
      athlete.status === 'Pemulihan' || athlete.status === 'Nonaktif' ? athlete.status : 'Aktif',
    createdBy: uid
  };
}

export function sanitizeRecordForFirestore(report: AthleteReport, athleteId: string, uid: string) {
  const normalized = normalizeReportIdentity({ ...report, athleteId });
  const analytics = computeAthleteAnalytics(normalized);
  const testDate = /^\d{4}-\d{2}-\d{2}$/.test(normalized.profile.testDate)
    ? normalized.profile.testDate
    : new Date().toISOString().slice(0, 10);
  const eventName = (normalized.profile.targetEvent.trim() || 'Pertandingan Dojo').slice(0, 120);
  const recordLabel = formatRecordLabel(
    normalized.profile.phase,
    eventName,
    normalized.profile.name
  );

  return {
    athleteId,
    eventName,
    phase: normalized.profile.phase,
    recordLabel,
    testDate,
    coachName: (normalized.profile.coachName || '').trim().slice(0, 100),
    generalNotes: (normalized.profile.generalNotes || '').trim().slice(0, 1000),
    readinessIndex: Math.min(100, Math.max(0, analytics.readinessIndex)),
    matchStats: normalized.matchStats,
    physical: normalized.physical,
    techniques: normalized.techniques,
    movement: normalized.movement,
    cardio: normalized.cardio,
    savedGamePlan: normalized.savedGamePlan ?? null,
    createdBy: uid
  };
}
