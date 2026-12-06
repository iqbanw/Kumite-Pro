import type { MatchCategory, MatchSchedule, MatchScheduleInput, MatchStatus } from '../types/schedule';

export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
];

export const INDONESIAN_DAYS_SHORT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const MATCH_CATEGORIES: MatchCategory[] = [
  'Kejuaraan',
  'Seleksi Daerah/Nasional',
  'Uji Tanding',
  'Timbang Badan'
];

export const MATCH_STATUSES: MatchStatus[] = ['Terjadwal', 'Berlangsung', 'Selesai'];

export const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
export const TIME_PATTERN = /^\d{2}:\d{2}$/;

export interface CalendarDayCell {
  dateStr: string;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function toDateStr(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getTodayDateStr(now = new Date()): string {
  return toDateStr(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Builds a Monday-first calendar grid (35 or 42 cells) for a given year & 0-based monthIndex.
 */
export function buildMonthGrid(
  year: number,
  monthIndex: number,
  todayStr = getTodayDateStr()
): CalendarDayCell[] {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDayOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayDate = new Date(year, monthIndex, 1 - startOffset + i);
    const dateStr = toDateStr(dayDate.getFullYear(), dayDate.getMonth(), dayDate.getDate());
    cells.push({
      dateStr,
      dayNumber: dayDate.getDate(),
      isCurrentMonth: dayDate.getMonth() === monthIndex && dayDate.getFullYear() === year,
      isToday: dateStr === todayStr
    });
  }
  return cells;
}

/**
 * Returns matches whose [startDate, endDate] range covers dateStr.
 */
export function getMatchesForDate(matches: MatchSchedule[], dateStr: string): MatchSchedule[] {
  return matches
    .filter((m) => dateStr >= m.startDate && dateStr <= (m.endDate || m.startDate))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
}

/**
 * Computes day difference between fromDateStr and targetDateStr.
 */
export function getDaysUntilDate(targetDateStr: string, fromDateStr = getTodayDateStr()): number {
  if (!DATE_PATTERN.test(targetDateStr) || !DATE_PATTERN.test(fromDateStr)) return 0;
  const [ty, tm, td] = targetDateStr.split('-').map(Number);
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const tUtc = Date.UTC(ty, tm - 1, td);
  const fUtc = Date.UTC(fy, fm - 1, fd);
  return Math.round((tUtc - fUtc) / (1000 * 60 * 60 * 24));
}

export function formatIndonesianDate(dateStr: string): string {
  if (!DATE_PATTERN.test(dateStr)) return dateStr || '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const monthName = INDONESIAN_MONTHS[m - 1] ?? '';
  return `${d} ${monthName} ${y}`;
}

export function formatDateRange(startDate: string, endDate: string): string {
  if (!endDate || endDate === startDate) {
    return formatIndonesianDate(startDate);
  }
  return `${formatIndonesianDate(startDate)} – ${formatIndonesianDate(endDate)}`;
}

export function getNextUpcomingMatch(
  matches: MatchSchedule[],
  todayStr = getTodayDateStr()
): MatchSchedule | null {
  const upcoming = matches
    .filter((m) => (m.endDate || m.startDate) >= todayStr && m.status !== 'Selesai')
    .sort((a, b) => a.startDate.localeCompare(b.startDate) || a.startTime.localeCompare(b.startTime));
  return upcoming[0] ?? null;
}

/**
 * Validates and sanitizes incoming coach form input strictly matching firebase-blueprint.json boundaries.
 */
export function validateAndSanitizeMatchInput(input: MatchScheduleInput): {
  valid: boolean;
  error: string | null;
  sanitized: MatchScheduleInput | null;
} {
  const title = input.title.trim().slice(0, 120);
  if (title.length < 3) {
    return { valid: false, error: 'Nama kejuaraan/agenda minimal 3 karakter.', sanitized: null };
  }

  if (!MATCH_CATEGORIES.includes(input.category)) {
    return { valid: false, error: 'Kategori pertandingan tidak valid.', sanitized: null };
  }

  const startDate = input.startDate.trim();
  const endDate = (input.endDate || input.startDate).trim();
  if (!DATE_PATTERN.test(startDate) || !DATE_PATTERN.test(endDate)) {
    return { valid: false, error: 'Format tanggal wajib YYYY-MM-DD.', sanitized: null };
  }
  if (endDate < startDate) {
    return {
      valid: false,
      error: 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.',
      sanitized: null
    };
  }

  const startTime = input.startTime.trim();
  if (!TIME_PATTERN.test(startTime)) {
    return { valid: false, error: 'Format jam mulai wajib HH:MM (contoh 08:30).', sanitized: null };
  }

  const location = input.location.trim().slice(0, 140);
  if (location.length < 2) {
    return { valid: false, error: 'Lokasi GOR / venue wajib diisi (minimal 2 karakter).', sanitized: null };
  }

  if (!MATCH_STATUSES.includes(input.status)) {
    return { valid: false, error: 'Status pertandingan tidak valid.', sanitized: null };
  }

  const weightClasses = input.weightClasses
    .map((w) => w.trim().slice(0, 80))
    .filter((w) => w.length > 0)
    .slice(0, 12);

  const athletes = input.athletes
    .map((a) => a.trim().slice(0, 80))
    .filter((a) => a.length > 0)
    .slice(0, 20);

  return {
    valid: true,
    error: null,
    sanitized: {
      title,
      category: input.category,
      startDate,
      endDate,
      startTime,
      weighInDate: input.weighInDate.trim().slice(0, 30),
      location,
      tatamiInfo: input.tatamiInfo.trim().slice(0, 80),
      weightClasses,
      athletes,
      coachBrief: input.coachBrief.trim().slice(0, 600),
      status: input.status,
      isPublished: Boolean(input.isPublished)
    }
  };
}
