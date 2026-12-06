import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit3,
  List,
  Loader2,
  MapPin,
  Medal,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  X
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where
} from 'firebase/firestore';
import type { MatchCategory, MatchSchedule, MatchScheduleInput, MatchStatus } from '../types/schedule';
import { SEED_MATCH_SCHEDULES } from '../data/seedMatches';
import {
  buildMonthGrid,
  formatDateRange,
  formatIndonesianDate,
  getDaysUntilDate,
  getMatchesForDate,
  getNextUpcomingMatch,
  getTodayDateStr,
  INDONESIAN_DAYS_SHORT,
  INDONESIAN_MONTHS,
  MATCH_CATEGORIES,
  MATCH_STATUSES,
  validateAndSanitizeMatchInput
} from '../utils/calendar';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { useAuth } from '../context/AuthContext';

const CATEGORY_STYLES: Record<
  MatchCategory,
  { chip: string; dot: string }
> = {
  'Kejuaraan': {
    chip: 'bg-[#ee1f66] text-[#ffffff] border border-[#ee1f66]',
    dot: 'bg-[#ee1f66]'
  },
  'Seleksi Daerah/Nasional': {
    chip: 'bg-[#000000] text-[#ffffff] border border-[#ffffff]',
    dot: 'bg-[#ffffff]'
  },
  'Uji Tanding': {
    chip: 'bg-[#29292a] text-[#ffffff] border border-[#ffffff]/60',
    dot: 'bg-[#ffffff]/60'
  },
  'Timbang Badan': {
    chip: 'bg-[#000000] text-[#ffffff]/85 border border-dashed border-[#ffffff]/70',
    dot: 'border border-[#ffffff] bg-[#000000]'
  }
};

function createEmptyForm(defaultDate: string): MatchScheduleInput {
  return {
    title: '',
    category: 'Kejuaraan',
    startDate: defaultDate,
    endDate: defaultDate,
    startTime: '08:00',
    weighInDate: '',
    location: '',
    tatamiInfo: '',
    weightClasses: [],
    athletes: [],
    coachBrief: '',
    status: 'Terjadwal',
    isPublished: true
  };
}

export const AthleteCalendarDashboard: React.FC = () => {
  const { user, authReady, isCoach, isHeadCoach } = useAuth();

  const todayStr = useMemo(() => getTodayDateStr(), []);
  const initialDate = useMemo(() => new Date(), []);

  const [viewYear, setViewYear] = useState<number>(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | MatchCategory>('Semua');
  const [searchText, setSearchText] = useState<string>('');

  // Firestore synced schedules
  const [liveMatches, setLiveMatches] = useState<MatchSchedule[]>([]);
  const [loadingMatches, setLoadingMatches] = useState<boolean>(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Coach schedule editor state
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editingMatchId, setEditingMatchId] = useState<string | null>(null);
  const [formState, setFormState] = useState<MatchScheduleInput>(() => createEmptyForm(todayStr));
  const [weightClassesText, setWeightClassesText] = useState<string>('');
  const [athletesText, setAthletesText] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savingMatch, setSavingMatch] = useState<boolean>(false);
  const [seedingDemo, setSeedingDemo] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Subscribe to Firestore /matches collection cleanly
  useEffect(() => {
    if (!authReady) return;
    setLoadingMatches(true);

    const matchesCol = collection(db, 'matches');
    const q = isCoach
      ? query(matchesCol, limit(50))
      : query(matchesCol, where('isPublished', '==', true), limit(50));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs: MatchSchedule[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || ''),
            category: String(data.category || '').startsWith('Kejuaraan')
              ? 'Kejuaraan'
              : ((data.category as MatchCategory) || 'Kejuaraan'),
            startDate: String(data.startDate || ''),
            endDate: String(data.endDate || data.startDate || ''),
            startTime: String(data.startTime || '08:00'),
            weighInDate: data.weighInDate ? String(data.weighInDate) : '',
            location: String(data.location || ''),
            tatamiInfo: data.tatamiInfo ? String(data.tatamiInfo) : '',
            weightClasses: Array.isArray(data.weightClasses) ? data.weightClasses.map(String) : [],
            athletes: Array.isArray(data.athletes) ? data.athletes.map(String) : [],
            coachBrief: data.coachBrief ? String(data.coachBrief) : '',
            status: (data.status as MatchStatus) || 'Terjadwal',
            isPublished: Boolean(data.isPublished),
            createdBy: String(data.createdBy || ''),
            coachName: String(data.coachName || 'Pelatih')
          };
        });
        docs.sort((a, b) => a.startDate.localeCompare(b.startDate) || a.startTime.localeCompare(b.startTime));
        setLiveMatches(docs);
        setLoadingMatches(false);
      },
      (error) => {
        setLoadingMatches(false);
        try {
          handleFirestoreError(error, OperationType.LIST, 'matches');
        } catch {
          setSyncNotice('Menampilkan jadwal contoh offline — sinkronisasi Firestore menunggu koneksi.');
        }
      }
    );

    return unsubscribe;
  }, [authReady, isCoach]);

  const usingDemoPreview = !loadingMatches && liveMatches.length === 0;
  const allMatches = usingDemoPreview ? SEED_MATCH_SCHEDULES : liveMatches;

  const filteredMatches = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allMatches.filter((m) => {
      if (categoryFilter !== 'Semua' && m.category !== categoryFilter) return false;
      if (!q) return true;
      const haystack = [
        m.title,
        m.location,
        m.tatamiInfo || '',
        m.category,
        ...m.weightClasses,
        ...m.athletes
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allMatches, categoryFilter, searchText]);

  const monthCells = useMemo(
    () => buildMonthGrid(viewYear, viewMonth, todayStr),
    [viewYear, viewMonth, todayStr]
  );

  const nextUpcoming = useMemo(
    () => getNextUpcomingMatch(allMatches, todayStr),
    [allMatches, todayStr]
  );

  const nextChampionship = useMemo(
    () =>
      allMatches.find(
        (m) => m.category === 'Kejuaraan' && m.endDate >= todayStr && m.status !== 'Selesai'
      ) ?? null,
    [allMatches, todayStr]
  );

  const nextWeighIn = useMemo(
    () =>
      allMatches.find(
        (m) =>
          (m.category === 'Timbang Badan' || Boolean(m.weighInDate)) &&
          m.endDate >= todayStr &&
          m.status !== 'Selesai'
      ) ?? null,
    [allMatches, todayStr]
  );

  const selectedDateMatches = useMemo(
    () => getMatchesForDate(filteredMatches, selectedDate),
    [filteredMatches, selectedDate]
  );

  const focusedMatch = useMemo(() => {
    if (selectedMatchId) {
      const found = filteredMatches.find((m) => m.id === selectedMatchId);
      if (found) return found;
    }
    if (selectedDateMatches.length > 0) return selectedDateMatches[0];
    return nextUpcoming ?? filteredMatches[0] ?? null;
  }, [selectedMatchId, filteredMatches, selectedDateMatches, nextUpcoming]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToday = () => {
    const now = new Date();
    setViewYear(now.getFullYear());
    setViewMonth(now.getMonth());
    setSelectedDate(todayStr);
    setSelectedMatchId(null);
  };

  const scrollToCalendarSection = (targetMode?: 'calendar' | 'list') => {
    if (targetMode) setViewMode(targetMode);
    const el = document.getElementById('kalender-utama');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const openCreateModal = () => {
    setEditingMatchId(null);
    const blank = createEmptyForm(selectedDate || todayStr);
    setFormState(blank);
    setWeightClassesText('-67kg Senior Putra, -55kg U-21 Putri');
    setAthletesText('Raka Pratama, Nadia Kusuma');
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditModal = (match: MatchSchedule) => {
    setEditingMatchId(match.id);
    setFormState({
      title: match.title,
      category: match.category,
      startDate: match.startDate,
      endDate: match.endDate,
      startTime: match.startTime,
      weighInDate: match.weighInDate || '',
      location: match.location,
      tatamiInfo: match.tatamiInfo || '',
      weightClasses: match.weightClasses,
      athletes: match.athletes,
      coachBrief: match.coachBrief || '',
      status: match.status,
      isPublished: match.isPublished
    });
    setWeightClassesText(match.weightClasses.join(', '));
    setAthletesText(match.athletes.join(', '));
    setFormError(null);
    setEditorOpen(true);
  };

  const handleSaveMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isCoach) return;

    const rawInput: MatchScheduleInput = {
      ...formState,
      weightClasses: weightClassesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      athletes: athletesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    };

    const validation = validateAndSanitizeMatchInput(rawInput);
    if (!validation.valid || !validation.sanitized) {
      setFormError(validation.error || 'Data jadwal tidak valid.');
      return;
    }

    const clean = validation.sanitized;
    setSavingMatch(true);
    setFormError(null);

    const coachName = (user.displayName || user.email?.split('@')[0] || 'Pelatih').slice(0, 100);
    const matchId =
      editingMatchId && !editingMatchId.startsWith('demo')
        ? editingMatchId
        : `match-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const path = `matches/${matchId}`;

    try {
      if (editingMatchId) {
        await updateDoc(doc(db, 'matches', matchId), {
          ...clean,
          coachName,
          updatedAt: serverTimestamp()
        });
        setSyncNotice(`Jadwal "${clean.title}" berhasil diperbarui.`);
      } else {
        await setDoc(doc(db, 'matches', matchId), {
          ...clean,
          createdBy: user.uid,
          coachName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        setSyncNotice(`Jadwal "${clean.title}" berhasil dipublikasikan ke kalender atlet.`);
      }
      setEditorOpen(false);
      setSelectedDate(clean.startDate);
      setSelectedMatchId(matchId);
    } catch (error) {
      try {
        handleFirestoreError(error, editingMatchId ? OperationType.UPDATE : OperationType.CREATE, path);
      } catch {
        setFormError('Gagal menyimpan jadwal ke Firestore. Pastikan akun Anda terverifikasi sebagai Pelatih.');
      }
    } finally {
      setSavingMatch(false);
    }
  };

  const handleDeleteMatch = async (match: MatchSchedule) => {
    if (!user || !isCoach || match.isDemoPreview) return;
    const path = `matches/${match.id}`;
    try {
      await deleteDoc(doc(db, 'matches', match.id));
      setConfirmDeleteId(null);
      if (selectedMatchId === match.id) setSelectedMatchId(null);
      setSyncNotice(`Jadwal "${match.title}" telah dihapus.`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, path);
      } catch {
        setSyncNotice('Gagal menghapus jadwal dari database.');
      }
    }
  };

  const handleSeedDemoMatches = async () => {
    if (!user || !isCoach) return;
    setSeedingDemo(true);
    setSyncNotice(null);
    const coachName = (user.displayName || 'Sensei Hendra Wijaya').slice(0, 100);
    try {
      for (const item of SEED_MATCH_SCHEDULES) {
        await setDoc(doc(db, 'matches', item.id), {
          title: item.title,
          category: item.category,
          startDate: item.startDate,
          endDate: item.endDate,
          startTime: item.startTime,
          weighInDate: item.weighInDate || '',
          location: item.location,
          tatamiInfo: item.tatamiInfo || '',
          weightClasses: item.weightClasses,
          athletes: item.athletes,
          coachBrief: item.coachBrief || '',
          status: item.status,
          isPublished: true,
          createdBy: user.uid,
          coachName,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      setSyncNotice('5 jadwal contoh kejuaraan berhasil dipublikasikan ke Firestore.');
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.WRITE, 'matches');
      } catch {
        setSyncNotice('Gagal memuat jadwal contoh ke database.');
      }
    } finally {
      setSeedingDemo(false);
    }
  };

  const countdownDays = nextUpcoming ? getDaysUntilDate(nextUpcoming.startDate, todayStr) : null;

  return (
    <div className="w-full bg-[#000000] text-[#ffffff]">
      {/* =====================================================================
          BAND 1 — KIPPO VOID BLACK HERO WITH TWO-TONE DISPLAY & SUNSET FRAME
         ===================================================================== */}
      <section className="border-b border-[#333333] bg-[#000000] py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left Column: Monospace Boot Header + Two-Tone Display + Outlined Actions */}
            <div className="lg:col-span-7">
              <div className="mb-5 flex flex-wrap items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.14em]">
                <span className="rounded-[10px] border border-[#ffffff] px-3 py-1 text-[#ffffff]">
                  KARATE KUMITE
                </span>
                <span className="rounded-[10px] border border-[#333333] bg-[#29292a] px-3 py-1 text-[#ffffff]/80">
                  PORTAL ATLET
                </span>
                {usingDemoPreview && (
                  <span className="rounded-[10px] border border-[#ee1f66] px-3 py-1 text-[#ee1f66]">
                    PRATINJAU CONTOH
                  </span>
                )}
              </div>

              <h1 className="text-[32px] font-bold uppercase leading-[1.19] tracking-[0.22em] text-[#ffffff] sm:text-[42px] sm:tracking-[0.28em]">
                <span className="text-[#ee1f66]">JADWAL</span>
                <br />
                LAGA DOJO
              </h1>

              <p className="mt-6 max-w-xl text-sm font-normal leading-[1.85] text-[#ffffff]/80 sm:text-[15px]">
                Kalender resmi pertandingan Karate Kumite, timbang badan, seleksi daerah, dan uji tanding dojo dalam satu terminal atlet.
              </p>

              {/* Ghost White Outlined Buttons (Kippo 10px radius, zero pills) */}
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToCalendarSection('calendar')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#ffffff] bg-[#000000] px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#29292a] whitespace-nowrap"
                >
                  <CalendarIcon className="h-4 w-4 text-[#ee1f66]" />
                  <span>BUKA KALENDER</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToCalendarSection('list')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:border-[#ffffff] hover:bg-[#29292a] whitespace-nowrap"
                >
                  <List className="h-4 w-4" />
                  <span>DAFTAR LAGA</span>
                </button>
                {isCoach && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] bg-[#ee1f66] px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    <span>TAMBAH JADWAL</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Column: Sunset Gradient Atmospheric Frame holding Black Wireframe Countdown Card */}
            <div className="lg:col-span-5">
              <div className="kippo-sunset-frame rounded-[15px] p-[2px]">
                <div className="rounded-[13px] bg-[#000000] p-5 sm:p-6">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-stretch">
                    {/* Countdown Readout Panel */}
                    <div className="flex shrink-0 flex-col items-center justify-center rounded-[15px] border border-[#ffffff] bg-[#29292a] px-5 py-5 text-center sm:w-[144px]">
                      <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffffff]/70">
                        HITUNG MUNDUR
                      </span>
                      <span className="mt-2 font-mono-tabular text-[36px] font-bold leading-none text-[#ee1f66]">
                        {countdownDays === null
                          ? '—'
                          : countdownDays === 0
                          ? 'H-0'
                          : countdownDays > 0
                          ? `H-${countdownDays}`
                          : 'END'}
                      </span>
                      <span className="mt-3 rounded-[10px] border border-[#ffffff]/40 bg-[#000000] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]">
                        {countdownDays !== null && countdownDays > 0
                          ? 'MENUJU LAGA'
                          : countdownDays === 0
                          ? 'HARI INI'
                          : 'AGENDA'}
                      </span>
                    </div>

                    {/* Next Match Details */}
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      {nextUpcoming ? (
                        <>
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee1f66]">
                              AGENDA TERDEKAT // {nextUpcoming.category}
                            </div>
                            <h2 className="mt-2 text-base font-bold leading-snug text-[#ffffff]">
                              {nextUpcoming.title}
                            </h2>

                            <div className="mt-4 space-y-2 text-xs text-[#ffffff]/80">
                              <div className="flex items-center gap-2">
                                <CalendarIcon className="h-3.5 w-3.5 shrink-0 text-[#ee1f66]" />
                                <span>{formatDateRange(nextUpcoming.startDate, nextUpcoming.endDate)}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Clock className="h-3.5 w-3.5 shrink-0 text-[#ffffff]/70" />
                                <span className="font-mono-tabular">{nextUpcoming.startTime} WIB</span>
                              </div>
                              <div className="flex items-start gap-2">
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffffff]/70" />
                                <span>{nextUpcoming.location}</span>
                              </div>
                            </div>
                          </div>

                          {nextUpcoming.athletes.length > 0 && (
                            <div className="mt-4 border-t border-[#333333] pt-3 text-[11px] text-[#ffffff]/75">
                              <span className="uppercase tracking-[0.08em] text-[#ffffff]/55">ATLET: </span>
                              <span className="font-bold text-[#ffffff]">
                                {nextUpcoming.athletes.join(' · ')}
                              </span>
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="flex flex-1 flex-col justify-center">
                          <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee1f66]">
                            AGENDA DOJO
                          </div>
                          <p className="mt-2 text-sm font-semibold text-[#ffffff]">
                            Belum ada pertandingan mendatang yang dijadwalkan.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Coach-only quick seed action when Firestore has 0 documents */}
                  {isCoach && usingDemoPreview && (
                    <div className="mt-5 border-t border-[#333333] pt-4">
                      <button
                        type="button"
                        onClick={handleSeedDemoMatches}
                        disabled={seedingDemo}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#ee1f66] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 disabled:opacity-60"
                      >
                        {seedingDemo ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                        <span>PUBLIKASIKAN 5 JADWAL CONTOH KE FIRESTORE</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 2 — INTERACTIVE WIREFRAME CALENDAR & SELECTED DETAIL PANEL
         ===================================================================== */}
      <section id="kalender-utama" className="bg-[#000000] py-12 sm:py-16">
        <div className="mx-auto max-w-[1200px] space-y-6 px-4 sm:px-6">
          {syncNotice && (
            <div className="flex items-center justify-between gap-3 rounded-[15px] border border-[#ee1f66] bg-[#29292a] px-5 py-3 text-xs font-semibold text-[#ffffff]">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ee1f66]" />
                <span>{syncNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSyncNotice(null)}
                aria-label="Tutup pemberitahuan"
                className="flex h-7 w-7 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ee1f66]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Filter, Search & View Toggle Bar */}
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 sm:p-5">
            <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
              {/* Category Filters */}
              <div
                className="flex flex-wrap items-center gap-2"
                role="group"
                aria-label="Filter kategori jadwal"
              >
                {(['Semua', ...MATCH_CATEGORIES] as const).map((cat) => {
                  const active = categoryFilter === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`min-h-[38px] rounded-[10px] border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                          : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff] hover:bg-[#29292a]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {/* Search + Calendar/List Switch */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative min-w-[210px] flex-1 sm:w-64 sm:flex-initial">
                  <label htmlFor="calendar-search" className="sr-only">
                    Cari kejuaraan, atlet, atau lokasi
                  </label>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ffffff]/60" />
                  <input
                    id="calendar-search"
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Cari atlet, kelas, event..."
                    className="min-h-[40px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] py-2 pl-10 pr-4 text-xs text-[#ffffff] placeholder:text-[#ffffff]/45 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div className="inline-flex rounded-[10px] border border-[#ffffff] bg-[#000000] p-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('calendar')}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors ${
                      viewMode === 'calendar'
                        ? 'bg-[#ee1f66] text-[#ffffff]'
                        : 'text-[#ffffff]/75 hover:text-[#ffffff]'
                    }`}
                  >
                    <CalendarIcon className="h-3.5 w-3.5" />
                    <span>KALENDER</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#ee1f66] text-[#ffffff]'
                        : 'text-[#ffffff]/75 hover:text-[#ffffff]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>DAFTAR</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Main Split: Calendar Grid (8 cols) + Carbon Detail Panel (4 cols) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Interactive Calendar OR Agenda List */}
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 sm:p-6 lg:col-span-8">
              {viewMode === 'calendar' ? (
                <>
                  {/* Month Navigation Header */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#333333] pb-4">
                    <div>
                      <h2
                        data-testid="calendar-month-heading"
                        className="text-xl font-bold uppercase tracking-[0.16em] text-[#ffffff] sm:text-2xl"
                      >
                        {INDONESIAN_MONTHS[viewMonth]} {viewYear}
                      </h2>
                      <p className="mt-1 text-xs text-[#ffffff]/65">
                        Klik tanggal atau label jadwal untuk melihat lokasi, tatami, dan arahan pelatih.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handlePrevMonth}
                        aria-label="Bulan sebelumnya"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] transition-colors hover:border-[#ee1f66] hover:text-[#ee1f66]"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleGoToday}
                        className="min-h-[40px] rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#29292a] whitespace-nowrap"
                      >
                        BULAN INI
                      </button>
                      <button
                        type="button"
                        onClick={handleNextMonth}
                        aria-label="Bulan berikutnya"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] transition-colors hover:border-[#ee1f66] hover:text-[#ee1f66]"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Weekday Headers */}
                  <div className="grid grid-cols-7 pb-2 text-center text-[11px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/70">
                    {INDONESIAN_DAYS_SHORT.map((day) => (
                      <div key={day} className="py-1.5">
                        {day}
                      </div>
                    ))}
                  </div>

                  {/* Calendar Day Grid */}
                  <div
                    data-testid="athlete-calendar-grid"
                    className="grid grid-cols-7 gap-px overflow-hidden rounded-[15px] border border-[#ffffff] bg-[#333333]"
                  >
                    {monthCells.map((cell) => {
                      const dayMatches = getMatchesForDate(filteredMatches, cell.dateStr);
                      const isSelected = selectedDate === cell.dateStr;

                      return (
                        <button
                          key={cell.dateStr}
                          type="button"
                          data-date={cell.dateStr}
                          onClick={() => {
                            setSelectedDate(cell.dateStr);
                            setSelectedMatchId(dayMatches[0]?.id ?? null);
                          }}
                          aria-label={`Tanggal ${formatIndonesianDate(cell.dateStr)}${
                            dayMatches.length > 0 ? `, ${dayMatches.length} jadwal pertandingan` : ''
                          }`}
                          className={`group flex min-h-[82px] flex-col items-stretch justify-start p-1.5 text-left transition-colors sm:min-h-[104px] sm:p-2 ${
                            isSelected
                              ? 'bg-[#29292a] ring-1 ring-inset ring-[#ee1f66]'
                              : cell.isCurrentMonth
                              ? 'bg-[#000000] hover:bg-[#29292a]/70'
                              : 'bg-[#000000] text-[#ffffff]/30 hover:bg-[#29292a]/40'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className={`inline-flex h-7 w-7 items-center justify-center rounded-[8px] font-mono-tabular text-xs font-bold ${
                                cell.isToday
                                  ? 'bg-[#ee1f66] text-[#ffffff]'
                                  : isSelected
                                  ? 'border border-[#ffffff] bg-[#000000] text-[#ffffff]'
                                  : cell.isCurrentMonth
                                  ? 'text-[#ffffff]'
                                  : 'text-[#ffffff]/30'
                              }`}
                            >
                              {cell.dayNumber}
                            </span>
                            {dayMatches.length > 0 && (
                              <span className="font-mono-tabular text-[10px] font-bold text-[#ee1f66] sm:hidden">
                                {dayMatches.length}
                              </span>
                            )}
                          </div>

                          {/* Event Tags inside cell */}
                          <div className="mt-1.5 flex flex-col gap-1">
                            {dayMatches.slice(0, 2).map((ev) => {
                              const style = CATEGORY_STYLES[ev.category];
                              return (
                                <div
                                  key={ev.id}
                                  className={`truncate rounded-[6px] px-1.5 py-0.5 text-[10px] font-bold leading-tight ${style.chip}`}
                                  title={ev.title}
                                >
                                  <span className="hidden sm:inline">{ev.title}</span>
                                  <span className="sm:hidden">{ev.category.split(' ')[0]}</span>
                                </div>
                              );
                            })}
                            {dayMatches.length > 2 && (
                              <span className="px-1 text-[10px] font-bold text-[#ffffff]/70">
                                +{dayMatches.length - 2} lagi
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Category Legend */}
                  <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#ffffff]/75">
                    {MATCH_CATEGORIES.map((cat) => (
                      <span key={cat} className="inline-flex items-center gap-2">
                        <span className={`h-2.5 w-2.5 rounded-[3px] ${CATEGORY_STYLES[cat].dot}`} />
                        <span>{cat}</span>
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                /* Agenda List View */
                <div className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#333333] pb-3.5">
                    <h2 className="text-base font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                      DAFTAR JADWAL PERTANDINGAN ({filteredMatches.length})
                    </h2>
                    <span className="text-[11px] text-[#ffffff]/60">
                      Diurutkan berdasarkan tanggal terdekat
                    </span>
                  </div>

                  {filteredMatches.length === 0 ? (
                    <div className="rounded-[15px] border border-[#333333] bg-[#29292a] py-10 text-center text-xs text-[#ffffff]/75">
                      Tidak ada jadwal pertandingan yang cocok dengan filter saat ini.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredMatches.map((m) => {
                        const style = CATEGORY_STYLES[m.category];
                        const isFocused = focusedMatch?.id === m.id;
                        const days = getDaysUntilDate(m.startDate, todayStr);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedDate(m.startDate);
                              setSelectedMatchId(m.id);
                            }}
                            className={`flex w-full flex-col justify-between gap-3 rounded-[15px] border p-4 text-left transition-colors sm:flex-row sm:items-center ${
                              isFocused
                                ? 'border-[#ee1f66] bg-[#29292a]'
                                : 'border-[#ffffff]/60 bg-[#000000] hover:border-[#ffffff] hover:bg-[#29292a]/60'
                            }`}
                          >
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                                <span className={`rounded-[8px] px-2.5 py-0.5 uppercase tracking-[0.06em] ${style.chip}`}>
                                  {m.category}
                                </span>
                                <span className="font-mono-tabular text-[#ffffff]/80">
                                  {formatDateRange(m.startDate, m.endDate)} · {m.startTime} WIB
                                </span>
                                {!m.isPublished && (
                                  <span className="rounded-[8px] border border-[#ee1f66] px-2 py-0.5 text-[#ee1f66]">
                                    DRAFT PELATIH
                                  </span>
                                )}
                              </div>
                              <div className="text-sm font-bold text-[#ffffff]">{m.title}</div>
                              <div className="text-xs text-[#ffffff]/65">
                                {m.location} {m.tatamiInfo ? `· ${m.tatamiInfo}` : ''}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 sm:flex-col sm:items-end shrink-0">
                              <span className="rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-1 font-mono-tabular text-xs font-bold text-[#ee1f66]">
                                {days > 0 ? `H-${days}` : days === 0 ? 'HARI INI' : m.status}
                              </span>
                              <span className="text-[11px] text-[#ffffff]/65">
                                {m.athletes.length} atlet
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right: Selected Event Detail Panel — Carbon #29292a with 1px White Wireframe */}
            <aside className="lg:col-span-4">
              <div className="rounded-[15px] border border-[#ffffff] bg-[#29292a] p-5 sm:p-6">
                <div className="flex items-baseline justify-between border-b border-[#333333] pb-3.5">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee1f66]">
                      DETAIL AGENDA TERPILIH
                    </div>
                    <h3 className="mt-1 text-base font-bold text-[#ffffff]">
                      {formatIndonesianDate(selectedDate)}
                    </h3>
                  </div>
                  <span className="rounded-[10px] border border-[#ffffff] bg-[#000000] px-2.5 py-1 font-mono-tabular text-[11px] font-bold text-[#ffffff]">
                    {selectedDateMatches.length} agenda
                  </span>
                </div>

                {selectedDateMatches.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {selectedDateMatches.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedMatchId(m.id)}
                        className={`rounded-[10px] border px-3 py-1 text-[11px] font-bold ${
                          focusedMatch?.id === m.id
                            ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                            : 'border-[#ffffff]/60 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                        }`}
                      >
                        {m.title}
                      </button>
                    ))}
                  </div>
                )}

                {focusedMatch ? (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-[15px] border border-[#ffffff]/70 bg-[#000000] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                        <span
                          className={`rounded-[8px] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.08em] ${CATEGORY_STYLES[focusedMatch.category].chip}`}
                        >
                          {focusedMatch.category}
                        </span>
                        <span className="text-[11px] uppercase tracking-[0.08em] text-[#ffffff]/75">
                          {focusedMatch.status}
                        </span>
                      </div>

                      <h4 className="mt-3 text-base font-bold leading-snug text-[#ffffff]">
                        {focusedMatch.title}
                      </h4>

                      {selectedDateMatches.length === 0 && (
                        <p className="mt-1.5 text-[11px] text-[#ffffff]/60">
                          Tidak ada agenda tepat pada {formatIndonesianDate(selectedDate)} — menampilkan agenda terdekat.
                        </p>
                      )}

                      <div className="mt-4 space-y-3 border-t border-[#333333] pt-3.5 text-xs text-[#ffffff]">
                        <div className="flex items-start gap-2.5">
                          <CalendarIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#ee1f66]" />
                          <div>
                            <div className="font-bold">
                              {formatDateRange(focusedMatch.startDate, focusedMatch.endDate)}
                            </div>
                            <div className="font-mono-tabular text-[#ffffff]/70">
                              Mulai pukul {focusedMatch.startTime} WIB
                            </div>
                          </div>
                        </div>

                        <div className="flex items-start gap-2.5">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#ffffff]/75" />
                          <div>
                            <div className="font-bold">{focusedMatch.location}</div>
                            {focusedMatch.tatamiInfo && (
                              <div className="text-[#ffffff]/70">{focusedMatch.tatamiInfo}</div>
                            )}
                          </div>
                        </div>

                        {focusedMatch.weighInDate && (
                          <div className="flex items-start gap-2.5">
                            <Trophy className="mt-0.5 h-4 w-4 shrink-0 text-[#ffffff]/75" />
                            <div>
                              <div className="font-bold">Timbang Badan</div>
                              <div className="text-[#ffffff]/75">{focusedMatch.weighInDate}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Weight Classes & Assigned Athletes */}
                    {(focusedMatch.weightClasses.length > 0 || focusedMatch.athletes.length > 0) && (
                      <div className="space-y-3 rounded-[15px] border border-[#333333] bg-[#000000] p-4">
                        {focusedMatch.weightClasses.length > 0 && (
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/60">
                              KELAS BERAT
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#ffffff]">
                              {focusedMatch.weightClasses.join(' · ')}
                            </p>
                          </div>
                        )}

                        {focusedMatch.athletes.length > 0 && (
                          <div className="border-t border-[#333333] pt-3">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/60">
                              <Users className="h-3.5 w-3.5 text-[#ee1f66]" />
                              <span>ATLET DIJADWALKAN ({focusedMatch.athletes.length})</span>
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#ffffff]">
                              {focusedMatch.athletes.join(', ')}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {focusedMatch.coachBrief && (
                      <div className="rounded-[15px] border border-[#ee1f66] bg-[#000000] p-4">
                        <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ee1f66]">
                          ARAHAN PELATIH ({focusedMatch.coachName})
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/85">
                          {focusedMatch.coachBrief}
                        </p>
                      </div>
                    )}

                    {/* Coach Edit / Delete Controls */}
                    {isCoach && !focusedMatch.isDemoPreview && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {(focusedMatch.status !== 'Selesai' || isHeadCoach) && (
                          <button
                            type="button"
                            onClick={() => openEditModal(focusedMatch)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:bg-[#333333]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>EDIT JADWAL</span>
                          </button>
                        )}

                        {confirmDeleteId === focusedMatch.id ? (
                          <div className="flex items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#000000] px-3 py-1.5">
                            <span className="text-[11px] font-bold text-[#ffffff]">HAPUS?</span>
                            <button
                              type="button"
                              onClick={() => handleDeleteMatch(focusedMatch)}
                              className="rounded-[8px] bg-[#ee1f66] px-2.5 py-0.5 text-[11px] font-bold text-[#ffffff]"
                            >
                              YA
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-[8px] border border-[#ffffff]/60 bg-[#000000] px-2.5 py-0.5 text-[11px] font-bold text-[#ffffff]"
                            >
                              BATAL
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(focusedMatch.id)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#000000] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ee1f66] hover:bg-[#ee1f66] hover:text-[#ffffff]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>HAPUS</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="mt-4 rounded-[15px] border border-[#333333] bg-[#000000] p-4 text-xs text-[#ffffff]/75">
                    Pilih salah satu tanggal bertanda pada kalender untuk melihat rincian pertandingan.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* =====================================================================
          BAND 3 — SIAP TANDING OVERVIEW WITH TERMINAL CYAN ACCENT BAR
         ===================================================================== */}
      <section className="border-t border-[#333333] bg-[#000000] py-14 sm:py-16">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {/* Thin Decorative Terminal Cyan Gradient Accent Bar */}
          <div className="kippo-terminal-cyan-bar mb-8 h-[3px] w-full rounded-full" aria-hidden="true" />

          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-[10px] border border-[#ffffff]/60 bg-[#29292a] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                <span>RINGKASAN MUSIM 2026/2027</span>
              </div>
              <h2 className="text-[28px] font-bold uppercase leading-[1.19] tracking-[0.22em] text-[#ffffff] sm:text-[38px]">
                <span className="text-[#ee1f66]">SIAP</span> TANDING
              </h2>
            </div>

            <p className="max-w-md text-xs leading-[1.85] text-[#ffffff]/75 sm:text-sm">
              Pantau target kejuaraan utama, jadwal timbang badan, dan kesiapan seluruh atlet dojo dalam satu tampilan.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
            {/* Summary Wireframe Card 1 */}
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-6">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffffff]/70">
                  TOTAL AGENDA
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#29292a] text-[#ee1f66]">
                  <CalendarIcon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-4 font-mono-tabular text-[40px] font-bold leading-none text-[#ffffff]">
                {allMatches.length}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-[#ffffff]/70">
                Agenda kejuaraan, seleksi, timbang badan, dan uji tanding terjadwal di kalender atlet.
              </p>
            </div>

            {/* Summary Wireframe Card 2 */}
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-6">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee1f66]">
                  KEJUARAAN TERDEKAT
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#29292a] text-[#ffffff]">
                  <Trophy className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-4 text-base font-bold leading-snug text-[#ffffff]">
                {nextChampionship ? nextChampionship.title : 'Belum dijadwalkan'}
              </div>
              <p className="mt-2 font-mono-tabular text-xs text-[#ffffff]/70">
                {nextChampionship
                  ? `${formatDateRange(nextChampionship.startDate, nextChampionship.endDate)} · ${nextChampionship.location}`
                  : 'Menunggu publikasi jadwal kejuaraan dari pelatih.'}
              </p>
            </div>

            {/* Summary Wireframe Card 3 */}
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-6">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffffff]/70">
                  PENGINGAT TIMBANG BADAN
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#29292a] text-[#ffffff]">
                  <Medal className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-4 text-base font-bold leading-snug text-[#ffffff]">
                {nextWeighIn ? nextWeighIn.title : 'Belum ada jadwal timbang'}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/70">
                {nextWeighIn
                  ? nextWeighIn.weighInDate || formatIndonesianDate(nextWeighIn.startDate)
                  : 'Pastikan berat badan aktual sesuai kelas tanding H-3 sebelum laga.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          COACH CREATE / EDIT SCHEDULE MODAL (Kippo Dark Wireframe Modal)
         ===================================================================== */}
      {editorOpen && isCoach && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingMatchId ? 'Edit Jadwal Pertandingan' : 'Tambah Jadwal Pertandingan'}
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[15px] border border-[#ffffff] bg-[#000000]">
            <div className="flex items-center justify-between border-b border-[#333333] bg-[#29292a] px-6 py-4">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                  {editingMatchId ? 'EDIT JADWAL PERTANDINGAN' : 'TAMBAH JADWAL PERTANDINGAN BARU'}
                </h2>
                <p className="mt-0.5 text-xs text-[#ffffff]/65">
                  Jadwal yang dipublikasikan langsung tampil di kalender seluruh atlet.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                aria-label="Tutup form jadwal"
                className="flex h-9 w-9 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ee1f66] hover:text-[#ee1f66]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMatch} className="space-y-4 p-6">
              {formError && (
                <div className="rounded-[10px] border border-[#ee1f66] bg-[#29292a] px-4 py-2.5 text-xs font-bold text-[#ee1f66]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="match-title" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Nama Kejuaraan / Agenda *
                  </label>
                  <input
                    id="match-title"
                    type="text"
                    required
                    maxLength={120}
                    value={formState.title}
                    onChange={(e) => setFormState((s) => ({ ...s, title: e.target.value }))}
                    placeholder="cth. Kejuaraan Karate Open Daerah / Antar Dojo"
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="match-category" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Kategori Agenda
                  </label>
                  <select
                    id="match-category"
                    value={formState.category}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, category: e.target.value as MatchCategory }))
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                  >
                    {MATCH_CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-[#000000] text-[#ffffff]">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="match-status" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Status Pelaksanaan
                  </label>
                  <select
                    id="match-status"
                    value={formState.status}
                    onChange={(e) =>
                      setFormState((s) => ({ ...s, status: e.target.value as MatchStatus }))
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                  >
                    {MATCH_STATUSES.map((st) => (
                      <option key={st} value={st} className="bg-[#000000] text-[#ffffff]">
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="match-start-date" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Tanggal Mulai *
                  </label>
                  <input
                    id="match-start-date"
                    type="date"
                    required
                    value={formState.startDate}
                    onChange={(e) =>
                      setFormState((s) => ({
                        ...s,
                        startDate: e.target.value,
                        endDate: s.endDate < e.target.value ? e.target.value : s.endDate
                      }))
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="match-end-date" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Tanggal Selesai *
                  </label>
                  <input
                    id="match-end-date"
                    type="date"
                    required
                    min={formState.startDate}
                    value={formState.endDate}
                    onChange={(e) => setFormState((s) => ({ ...s, endDate: e.target.value }))}
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="match-time" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Jam Mulai (WIB) *
                  </label>
                  <input
                    id="match-time"
                    type="time"
                    required
                    value={formState.startTime}
                    onChange={(e) => setFormState((s) => ({ ...s, startTime: e.target.value }))}
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="match-weighin" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Jadwal Timbang Badan
                  </label>
                  <input
                    id="match-weighin"
                    type="text"
                    maxLength={80}
                    value={formState.weighInDate}
                    onChange={(e) => setFormState((s) => ({ ...s, weighInDate: e.target.value }))}
                    placeholder="cth. 11 Des 2026 · 13:30 WIB"
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="match-location" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Lokasi / Venue *
                  </label>
                  <input
                    id="match-location"
                    type="text"
                    required
                    maxLength={160}
                    value={formState.location}
                    onChange={(e) => setFormState((s) => ({ ...s, location: e.target.value }))}
                    placeholder="cth. GOR POPKI Cibubur, Jakarta Timur"
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="match-tatami" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Informasi Tatami / Gelanggang
                  </label>
                  <input
                    id="match-tatami"
                    type="text"
                    maxLength={100}
                    value={formState.tatamiInfo}
                    onChange={(e) => setFormState((s) => ({ ...s, tatamiInfo: e.target.value }))}
                    placeholder="cth. Tatami 1 (Putra -67kg) & Tatami 3 (Putri -55kg)"
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="match-weights" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Kelas Berat (pisahkan koma)
                  </label>
                  <input
                    id="match-weights"
                    type="text"
                    value={weightClassesText}
                    onChange={(e) => setWeightClassesText(e.target.value)}
                    placeholder="-67kg Senior Putra, -55kg U-21 Putri"
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="match-athletes" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Atlet Dijadwalkan (pisahkan koma)
                  </label>
                  <input
                    id="match-athletes"
                    type="text"
                    value={athletesText}
                    onChange={(e) => setAthletesText(e.target.value)}
                    placeholder="Raka Pratama, Nadia Kusuma"
                    className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="match-brief" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    Instruksi Persiapan Pelatih
                  </label>
                  <textarea
                    id="match-brief"
                    rows={3}
                    maxLength={1000}
                    value={formState.coachBrief}
                    onChange={(e) => setFormState((s) => ({ ...s, coachBrief: e.target.value }))}
                    placeholder="Catatan perlengkapan tanding, pemanasan, atau fokus taktik sebelum bertanding..."
                    className="mt-1.5 w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#ffffff]">
                    <input
                      type="checkbox"
                      checked={formState.isPublished}
                      onChange={(e) =>
                        setFormState((s) => ({ ...s, isPublished: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-[#ffffff] accent-[#ee1f66]"
                    />
                    <span>Publikasikan langsung ke Kalender Atlet</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#333333] pt-4">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="min-h-[42px] rounded-[10px] border border-[#ffffff] bg-[#000000] px-5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#29292a]"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  disabled={savingMatch}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-[#ee1f66] px-6 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#ee1f66]/85 disabled:opacity-60"
                >
                  {savingMatch && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingMatchId ? 'SIMPAN PERUBAHAN' : 'PUBLIKASIKAN JADWAL'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
