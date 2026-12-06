import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAthleteSummaries,
  createNewAthleteMaster,
  createRecordForAthlete,
  deriveAthletesFromReports,
  formatRecordLabel,
  groupAthleteEvents,
  sanitizeAthleteForFirestore,
  sanitizeRecordForFirestore,
  syncAthleteProfileToReports
} from './athleteDb';
import { SEED_ATHLETES } from '../data/seedAthletes';

test('formatRecordLabel formats Pra and Laga event labels cleanly (e.g. Pra-Open Yasfi & Laga-Open Yasfi)', () => {
  assert.equal(
    formatRecordLabel('Pra-Pertandingan', 'Open Provinsi 2026', 'Yasfi'),
    'Pra-Open Provinsi 2026 Yasfi'
  );
  assert.equal(
    formatRecordLabel('Evaluasi Pertandingan', 'Open Provinsi 2026', 'Yasfi'),
    'Laga-Open Provinsi 2026 Yasfi'
  );
});

test('unified athlete database merges Pra and Laga records under 1 athlete and computes readiness delta', () => {
  const yasfi = createNewAthleteMaster({
    name: 'Yasfi',
    gender: 'Putra',
    weightClass: '-67kg Senior Putra',
    dominantStance: 'Kiri di Depan',
    heightCm: 172,
    weightKg: 66.5,
    coachName: 'Sensei Hendra'
  });

  const praRec = createRecordForAthlete(yasfi, 'Open Daerah 2026', 'Pra-Pertandingan', '2026-12-01');
  const lagaRec = createRecordForAthlete(
    yasfi,
    'Open Daerah 2026',
    'Evaluasi Pertandingan',
    '2026-12-14',
    praRec
  );
  // Simulate improved movement scores in Laga record
  lagaRec.movement.explosiveRetreat = 9.0;
  lagaRec.movement.ringControl = 9.0;

  assert.equal(praRec.athleteId, yasfi.id);
  assert.equal(lagaRec.athleteId, yasfi.id);
  assert.equal(praRec.recordLabel, 'Pra-Open Daerah 2026 Yasfi');
  assert.equal(lagaRec.recordLabel, 'Laga-Open Daerah 2026 Yasfi');

  const events = groupAthleteEvents(yasfi.id, [praRec, lagaRec]);
  assert.equal(events.length, 1);
  assert.equal(events[0].eventName, 'Open Daerah 2026');
  assert.ok(events[0].praRecord);
  assert.ok(events[0].lagaRecord);
  assert.ok(events[0].readinessDelta !== null && events[0].readinessDelta > 0);

  const summaries = buildAthleteSummaries([yasfi], [praRec, lagaRec]);
  assert.equal(summaries.length, 1);
  assert.equal(summaries[0].praCount, 1);
  assert.equal(summaries[0].lagaCount, 1);
});

test('syncAthleteProfileToReports updates master profile changes across all Pra and Laga records of the athlete', () => {
  const athletes = deriveAthletesFromReports(SEED_ATHLETES);
  const raka = athletes.find((a) => a.name === 'Raka Pratama');
  assert.ok(raka);

  const updatedRaka = { ...raka, name: 'Raka Pratama Putra', weightClass: '-75kg Senior Putra' };
  const synced = syncAthleteProfileToReports(updatedRaka, SEED_ATHLETES);
  const rakaRecords = synced.filter((r) => r.athleteId === updatedRaka.id);
  assert.ok(rakaRecords.length >= 1);
  for (const rec of rakaRecords) {
    assert.equal(rec.profile.name, 'Raka Pratama Putra');
    assert.equal(rec.profile.weightClass, '-75kg Senior Putra');
    assert.ok(rec.recordLabel?.includes('Raka Pratama Putra'));
  }
});

test('Firestore sanitizers enforce firebase-blueprint.json bounds and valid formats', () => {
  const yasfi = createNewAthleteMaster({
    name: 'Yasfi '.repeat(40),
    gender: 'Putra',
    weightClass: '-67kg Senior Putra',
    dominantStance: 'Kiri di Depan',
    heightCm: 999,
    weightKg: 10
  });
  const athPayload = sanitizeAthleteForFirestore(yasfi, 'coach-uid-1');
  assert.ok(athPayload.name.length <= 100);
  assert.equal(athPayload.heightCm, null);
  assert.equal(athPayload.weightKg, null);
  assert.equal(athPayload.createdBy, 'coach-uid-1');

  const rec = createRecordForAthlete(yasfi, 'Open Daerah 2026', 'Pra-Pertandingan', 'bad-date');
  const recPayload = sanitizeRecordForFirestore(rec, yasfi.id, 'coach-uid-1');
  assert.match(recPayload.testDate, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(recPayload.athleteId, yasfi.id);
  assert.ok(recPayload.recordLabel.length <= 180);
  assert.ok(recPayload.readinessIndex >= 0 && recPayload.readinessIndex <= 100);
});
