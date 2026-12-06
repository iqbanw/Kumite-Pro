import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMonthGrid,
  formatIndonesianDate,
  getDaysUntilDate,
  getMatchesForDate,
  getNextUpcomingMatch,
  validateAndSanitizeMatchInput
} from './calendar';
import { SEED_MATCH_SCHEDULES } from '../data/seedMatches';

test('buildMonthGrid generates Monday-first grid covering all days of December 2026', () => {
  const grid = buildMonthGrid(2026, 11, '2026-12-05'); // December 2026
  assert.ok(grid.length === 35 || grid.length === 42);
  // Dec 1, 2026 is Tuesday -> Monday is Nov 30, 2026
  assert.equal(grid[0].dateStr, '2026-11-30');
  assert.equal(grid[0].isCurrentMonth, false);
  assert.equal(grid[1].dateStr, '2026-12-01');
  assert.equal(grid[1].isCurrentMonth, true);
  const todayCell = grid.find((c) => c.dateStr === '2026-12-05');
  assert.equal(todayCell?.isToday, true);
});

test('getMatchesForDate spans multi-day tournaments accurately', () => {
  const day1 = getMatchesForDate(SEED_MATCH_SCHEDULES, '2026-12-12');
  const day2 = getMatchesForDate(SEED_MATCH_SCHEDULES, '2026-12-13');
  assert.ok(day1.some((m) => m.id === 'kejuaraan-open-daerah-2026'));
  assert.ok(day2.some((m) => m.id === 'kejuaraan-open-daerah-2026'));
});

test('getDaysUntilDate and getNextUpcomingMatch calculate countdown accurately', () => {
  assert.equal(getDaysUntilDate('2026-12-12', '2026-12-05'), 7);
  assert.equal(getDaysUntilDate('2026-12-05', '2026-12-05'), 0);
  const next = getNextUpcomingMatch(SEED_MATCH_SCHEDULES, '2026-12-05');
  assert.ok(next !== null);
  assert.ok(next.startDate >= '2026-12-05');
});

test('formatIndonesianDate formats dates cleanly in Indonesian', () => {
  assert.equal(formatIndonesianDate('2026-12-12'), '12 Desember 2026');
});

test('validateAndSanitizeMatchInput enforces blueprint boundaries and rejects invalid payloads', () => {
  const badDate = validateAndSanitizeMatchInput({
    title: 'Kejuaraan Open Daerah',
    category: 'Kejuaraan',
    startDate: '2026-12-15',
    endDate: '2026-12-12',
    startTime: '08:00',
    weighInDate: '',
    location: 'GOR Olahraga Daerah',
    tatamiInfo: 'Tatami 1',
    weightClasses: ['-67kg Senior Putra'],
    athletes: ['Raka Pratama'],
    coachBrief: 'Siapkan priming warm-up',
    status: 'Terjadwal',
    isPublished: true
  });
  assert.equal(badDate.valid, false);

  const oversized = validateAndSanitizeMatchInput({
    title: '  Kejuaraan Karate Open Daerah  ',
    category: 'Kejuaraan',
    startDate: '2026-12-12',
    endDate: '2026-12-14',
    startTime: '08:30',
    weighInDate: '11 Desember 2026 (14:00)',
    location: 'GOR Olahraga Daerah',
    tatamiInfo: 'Tatami 1 & 2',
    weightClasses: Array.from({ length: 18 }, (_, i) => `Kelas ${i}`),
    athletes: Array.from({ length: 25 }, (_, i) => `Atlet ${i}`),
    coachBrief: 'A'.repeat(700),
    status: 'Terjadwal',
    isPublished: true
  });
  assert.equal(oversized.valid, true);
  assert.equal(oversized.sanitized?.weightClasses.length, 12);
  assert.equal(oversized.sanitized?.athletes.length, 20);
  assert.equal(oversized.sanitized?.coachBrief.length, 600);
});
