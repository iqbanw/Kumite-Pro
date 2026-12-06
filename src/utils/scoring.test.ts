import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDropOffPct,
  calculateFatigueDeltaPct,
  calculateStanceAsymmetryPct,
  computeAthleteAnalytics,
  createBlankAthleteReport,
  duplicateReportToOppositePhase,
  generateDeterministicGamePlan,
  scorePhysicalTest
} from './scoring';
import { SEED_ATHLETES } from '../data/seedAthletes';

test('physical test scoring respects gender norms and ignores empty inputs without NaN', () => {
  assert.equal(scorePhysicalTest('broadJump', null, 'Putra'), null);
  assert.equal(scorePhysicalTest('broadJump', undefined, 'Putri'), null);
  assert.equal(scorePhysicalTest('broadJump', 270, 'Putra'), 100);
  assert.equal(scorePhysicalTest('broadJump', 195, 'Putra'), 40);
  // Lower is better for sprint 10m
  assert.equal(scorePhysicalTest('sprint10m', 1.65, 'Putra'), 100);
  assert.equal(scorePhysicalTest('sprint10m', 2.15, 'Putra'), 40);
  // Gender difference check: 225cm is 100 for Putri, lower for Putra
  assert.equal(scorePhysicalTest('broadJump', 225, 'Putri'), 100);
  assert.ok((scorePhysicalTest('broadJump', 225, 'Putra') ?? 0) < 75);
});

test('blank report with all empty physical inputs never produces NaN', () => {
  const blank = createBlankAthleteReport(1);
  const analytics = computeAthleteAnalytics(blank);
  assert.equal(analytics.physicalTestedCount, 0);
  assert.equal(analytics.physicalAvg, null);
  assert.equal(Number.isNaN(analytics.readinessIndex), false);
  assert.ok(analytics.readinessIndex > 0 && analytics.readinessIndex <= 100);
});

test('Raka Pratama seed data triggers Second Wind badge, Asymmetry warning, and Hip Abductors diagnosis', () => {
  const raka = SEED_ATHLETES[0];
  const analytics = computeAthleteAnalytics(raka);

  assert.equal(analytics.isSecondWind, true);
  assert.ok(analytics.fatigueDeltaPct > 20);
  assert.equal(analytics.asymmetryWarning, true);
  assert.ok(analytics.stanceAsymmetryPct > 15);
  assert.ok(
    analytics.diagnoses.some((d) => d.muscle.id === 'hip-abductors'),
    'Expected Hip Abductors to be diagnosed for weak retreat (6.5)'
  );
  assert.ok(analytics.stressRecommendation.warmupTitle.includes('High-Intensity Priming Warm-up'));
});

test('Nadia Kusuma seed data triggers Diafragma/Cardio diagnosis and Front Runner strategy', () => {
  const nadia = SEED_ATHLETES[1];
  const analytics = computeAthleteAnalytics(nadia);

  assert.equal(analytics.isSecondWind, false);
  assert.ok(analytics.fatigueDeltaPct < -20);
  assert.equal(analytics.asymmetryWarning, false);
  assert.ok(
    analytics.diagnoses.some((d) => d.muscle.id === 'diaphragm-respiratory'),
    'Expected Diafragma & Otot Pernapasan to be diagnosed for KSAT 690s and 24% drop-off'
  );
  assert.equal(analytics.totalPointsScored, 4); // 2 Yuko + 1 Waza-Ari
});

test('30-sec drop-off calculator and fatigue delta handle zero safely', () => {
  assert.equal(calculateDropOffPct(25, 19), 24);
  assert.equal(calculateDropOffPct(0, 10), null);
  assert.equal(calculateFatigueDeltaPct(7.0, 8.5), 21.4);
  assert.equal(calculateFatigueDeltaPct(0, 8.5), 0);
  assert.equal(calculateStanceAsymmetryPct(9.0, 6.5), 27.8);
});

test('phase duplication switches Pra-Pertandingan to Evaluasi Pertandingan without mutating original', () => {
  const raka = SEED_ATHLETES[0];
  const dup = duplicateReportToOppositePhase(raka);
  assert.notEqual(dup.id, raka.id);
  assert.equal(raka.profile.phase, 'Pra-Pertandingan');
  assert.equal(dup.profile.phase, 'Evaluasi Pertandingan');
  assert.equal(dup.profile.name, raka.profile.name);
});

test('deterministic game plan generates structured tactical plan cleanly', () => {
  const raka = SEED_ATHLETES[0];
  const analytics = computeAthleteAnalytics(raka);
  const plan = generateDeterministicGamePlan(raka, analytics);
  assert.equal(plan.source, 'local-engine');
  assert.equal(plan.taper7Days.length, 3);
  assert.equal(plan.matchTactics.length, 3);
  assert.ok(plan.summary.includes('Raka Pratama'));
});
