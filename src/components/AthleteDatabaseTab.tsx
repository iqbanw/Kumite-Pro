import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardEdit,
  Cloud,
  FileBarChart2,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  Users,
  X
} from 'lucide-react';
import type {
  AthleteMaster,
  AthleteReport,
  AthleteStatus,
  DominantStance,
  Gender,
  ReportPhase
} from '../types/kumite';
import { COMPETITION_WEIGHT_CLASSES } from '../data/sopData';
import { buildAthleteSummaries, formatRecordLabel } from '../utils/athleteDb';

interface AthleteDatabaseTabProps {
  athletes: AthleteMaster[];
  reports: AthleteReport[];
  activeReportId: string;
  cloudSyncStatus: string | null;
  isSyncingCloud: boolean;
  onSyncAllToCloud: () => void;
  onCreateAthlete: (
    athleteInput: {
      name: string;
      gender: Gender;
      weightClass: string;
      dominantStance: DominantStance;
      heightCm: number | null;
      weightKg: number | null;
      coachName: string;
      notes: string;
      status: AthleteStatus;
    },
    initialEvent?: { eventName: string; phase: ReportPhase; testDate: string }
  ) => void;
  onUpdateAthlete: (athlete: AthleteMaster) => void;
  onDeleteAthlete: (athleteId: string) => void;
  onCreateRecordForAthlete: (
    athlete: AthleteMaster,
    eventName: string,
    phase: ReportPhase,
    testDate: string,
    baselineFrom?: AthleteReport | null,
    openTarget?: 'dashboard' | 'input'
  ) => void;
  onOpenRecord: (reportId: string, targetTab: 'dashboard' | 'input') => void;
  onDeleteRecord: (reportId: string) => void;
}

const STATUS_BADGE: Record<AthleteStatus, string> = {
  Aktif: 'border-[#ee1f66] text-[#ee1f66] bg-[#000000]',
  Pemulihan: 'border-[#ffffff] text-[#ffffff] bg-[#000000]',
  Nonaktif: 'border-[#333333] text-[#ffffff]/55 bg-[#000000]'
};

export const AthleteDatabaseTab: React.FC<AthleteDatabaseTabProps> = ({
  athletes,
  reports,
  activeReportId,
  cloudSyncStatus,
  isSyncingCloud,
  onSyncAllToCloud,
  onCreateAthlete,
  onUpdateAthlete,
  onDeleteAthlete,
  onCreateRecordForAthlete,
  onOpenRecord,
  onDeleteRecord
}) => {
  const summaries = useMemo(
    () => buildAthleteSummaries(athletes, reports),
    [athletes, reports]
  );

  const activeReportAthleteId = useMemo(
    () => reports.find((r) => r.id === activeReportId)?.athleteId ?? summaries[0]?.athlete.id ?? '',
    [reports, activeReportId, summaries]
  );

  const [selectedAthleteId, setSelectedAthleteId] = useState<string>(activeReportAthleteId);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'Semua' | AthleteStatus>('Semua');

  // Create new athlete form state
  const [showNewAthleteForm, setShowNewAthleteForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<Gender>('Putra');
  const [newWeightClass, setNewWeightClass] = useState('-67kg Senior Putra');
  const [newStance, setNewStance] = useState<DominantStance>('Kiri di Depan');
  const [newHeight, setNewHeight] = useState('');
  const [newWeight, setNewWeight] = useState('');
  const [newCoach, setNewCoach] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newFirstEvent, setNewFirstEvent] = useState('');
  const [newFirstPhase, setNewFirstPhase] = useState<ReportPhase>('Pra-Pertandingan');

  // Edit master profile state
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editDraft, setEditDraft] = useState<AthleteMaster | null>(null);

  // Add new competition record form state
  const [showNewRecordForm, setShowNewRecordForm] = useState(false);
  const [recEventName, setRecEventName] = useState('');
  const [recPhase, setRecPhase] = useState<ReportPhase>('Pra-Pertandingan');
  const [recDate, setRecDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [copyLatestBaseline, setCopyLatestBaseline] = useState(true);

  // Inline delete confirmations
  const [confirmDeleteAthleteId, setConfirmDeleteAthleteId] = useState<string | null>(null);
  const [confirmDeleteRecordId, setConfirmDeleteRecordId] = useState<string | null>(null);

  const filteredSummaries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return summaries.filter((item) => {
      if (statusFilter !== 'Semua' && item.athlete.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.athlete.name.toLowerCase().includes(q) ||
        item.athlete.weightClass.toLowerCase().includes(q) ||
        item.events.some((ev) => ev.eventName.toLowerCase().includes(q))
      );
    });
  }, [summaries, searchQuery, statusFilter]);

  const selectedSummary = useMemo(() => {
    return (
      summaries.find((s) => s.athlete.id === selectedAthleteId) ??
      filteredSummaries[0] ??
      summaries[0] ??
      null
    );
  }, [summaries, filteredSummaries, selectedAthleteId]);

  const totalPra = useMemo(
    () => reports.filter((r) => r.profile.phase === 'Pra-Pertandingan').length,
    [reports]
  );
  const totalLaga = useMemo(
    () => reports.filter((r) => r.profile.phase === 'Evaluasi Pertandingan').length,
    [reports]
  );

  const handleSubmitNewAthlete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const heightNum = newHeight.trim() ? Number(newHeight) : null;
    const weightNum = newWeight.trim() ? Number(newWeight) : null;

    onCreateAthlete(
      {
        name: newName.trim(),
        gender: newGender,
        weightClass: newWeightClass.trim() || '-67kg Senior Putra',
        dominantStance: newStance,
        heightCm: heightNum !== null && Number.isFinite(heightNum) ? heightNum : null,
        weightKg: weightNum !== null && Number.isFinite(weightNum) ? weightNum : null,
        coachName: newCoach.trim(),
        notes: newNotes.trim(),
        status: 'Aktif'
      },
      newFirstEvent.trim()
        ? {
            eventName: newFirstEvent.trim(),
            phase: newFirstPhase,
            testDate: new Date().toISOString().slice(0, 10)
          }
        : undefined
    );

    setNewName('');
    setNewHeight('');
    setNewWeight('');
    setNewNotes('');
    setNewFirstEvent('');
    setShowNewAthleteForm(false);
  };

  const handleStartEditProfile = () => {
    if (!selectedSummary) return;
    setEditDraft({ ...selectedSummary.athlete });
    setIsEditingProfile(true);
  };

  const handleSaveEditProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdateAthlete({
      ...editDraft,
      name: editDraft.name.trim(),
      weightClass: editDraft.weightClass.trim() || '-67kg Senior Putra',
      updatedAt: new Date().toISOString()
    });
    setIsEditingProfile(false);
    setEditDraft(null);
  };

  const handleSubmitNewRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSummary || !recEventName.trim()) return;
    const baseline = copyLatestBaseline ? selectedSummary.latestRecord : null;
    onCreateRecordForAthlete(
      selectedSummary.athlete,
      recEventName.trim(),
      recPhase,
      recDate,
      baseline,
      'input'
    );
    setRecEventName('');
    setShowNewRecordForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Unified Database Header */}
      <section className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ffffff]/70 bg-[#29292a] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                <Users className="h-3.5 w-3.5 text-[#ee1f66]" />
                <span>DATABASE ATLET TERPADU</span>
              </span>
              {cloudSyncStatus && (
                <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#000000] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ee1f66]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>{cloudSyncStatus}</span>
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold uppercase leading-[1.2] tracking-[0.2em] text-[#ffffff] sm:text-[28px]">
              <span className="text-[#ee1f66]">DATABASE</span> ATLET
            </h1>
            <p className="max-w-2xl text-xs leading-[1.8] text-[#ffffff]/75">
              Status <strong className="text-[#ffffff]">Pra-Pertandingan</strong> dan{' '}
              <strong className="text-[#ffffff]">Evaluasi Laga</strong> tersimpan dalam 1 database
              atlet yang sama dengan jejak per kejuaraan (contoh:{' '}
              <span className="font-mono-tabular font-bold text-[#ee1f66]">
                Pra-Open Daerah Yasfi
              </span>{' '}
              &amp;{' '}
              <span className="font-mono-tabular font-bold text-[#ffffff]">
                Laga-Open Daerah Yasfi
              </span>
              ).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onSyncAllToCloud}
              disabled={isSyncingCloud}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#29292a] disabled:opacity-60 whitespace-nowrap"
            >
              <Cloud className="h-4 w-4 text-[#ee1f66]" />
              <span>{isSyncingCloud ? 'MENYINKRONKAN...' : 'SIMPAN KE CLOUD'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNewAthleteForm((prev) => !prev)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-[10px] bg-[#ee1f66] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 whitespace-nowrap"
            >
              <UserPlus className="h-4 w-4" />
              <span>TAMBAH ATLET BARU</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-3 gap-3 sm:max-w-lg">
          <div className="rounded-[15px] border border-[#333333] bg-[#29292a] px-4 py-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/65">
              TOTAL ATLET
            </div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#ffffff]">
              {athletes.length}
            </div>
          </div>
          <div className="rounded-[15px] border border-[#333333] bg-[#29292a] px-4 py-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/65">
              REKAM PRA
            </div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#ffffff]">
              {totalPra}
            </div>
          </div>
          <div className="rounded-[15px] border border-[#333333] bg-[#29292a] px-4 py-3">
            <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ee1f66]">
              REKAM LAGA
            </div>
            <div className="mt-1 font-mono-tabular text-2xl font-bold text-[#ee1f66]">
              {totalLaga}
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible New Athlete Registration Form */}
      {showNewAthleteForm && (
        <form
          onSubmit={handleSubmitNewAthlete}
          className="rounded-[15px] border border-[#ee1f66] bg-[#29292a] p-5"
        >
          <div className="mb-4 flex items-center justify-between gap-2 border-b border-[#333333] pb-3">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#ffffff]">
                DAFTARKAN ATLET BARU KE DATABASE
              </h2>
              <p className="mt-0.5 text-xs text-[#ffffff]/65">
                Profil ini menjadi induk bagi seluruh riwayat Pra &amp; Laga atlet tersebut.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewAthleteForm(false)}
              aria-label="Tutup form tambah atlet"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ee1f66]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Nama Atlet *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: Yasfi"
                className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Gender
              </label>
              <select
                value={newGender}
                onChange={(e) => setNewGender(e.target.value as Gender)}
                className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
              >
                <option value="Putra">Putra</option>
                <option value="Putri">Putri</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Kelas Berat
              </label>
              <input
                type="text"
                list="db-weight-classes"
                value={newWeightClass}
                onChange={(e) => setNewWeightClass(e.target.value)}
                placeholder="-67kg Senior Putra"
                className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
              />
              <datalist id="db-weight-classes">
                {COMPETITION_WEIGHT_CLASSES.map((wc) => (
                  <option key={wc} value={wc} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Dominant Stance
              </label>
              <select
                value={newStance}
                onChange={(e) => setNewStance(e.target.value as DominantStance)}
                className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
              >
                <option value="Kiri di Depan">Kiri di Depan</option>
                <option value="Kanan di Depan">Kanan di Depan</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Tinggi (cm)
              </label>
              <input
                type="number"
                value={newHeight}
                onChange={(e) => setNewHeight(e.target.value)}
                placeholder="172"
                className="w-full rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Berat (kg)
              </label>
              <input
                type="number"
                step="0.1"
                value={newWeight}
                onChange={(e) => setNewWeight(e.target.value)}
                placeholder="66.5"
                className="w-full rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Nama Pelatih
              </label>
              <input
                type="text"
                value={newCoach}
                onChange={(e) => setNewCoach(e.target.value)}
                placeholder="Sensei Hendra"
                className="w-full rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Event Pertama (Opsional)
              </label>
              <input
                type="text"
                value={newFirstEvent}
                onChange={(e) => setNewFirstEvent(e.target.value)}
                placeholder="Contoh: Open Provinsi 2026"
                className="w-full rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
              />
            </div>
          </div>

          {newFirstEvent.trim() && (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-[10px] border border-[#333333] bg-[#000000] px-4 py-2.5 text-xs">
              <span className="font-bold uppercase tracking-[0.08em] text-[#ffffff]/75">
                FASE AWAL:
              </span>
              <label className="inline-flex items-center gap-1.5 font-semibold text-[#ffffff]">
                <input
                  type="radio"
                  name="firstPhase"
                  checked={newFirstPhase === 'Pra-Pertandingan'}
                  onChange={() => setNewFirstPhase('Pra-Pertandingan')}
                  className="accent-[#ee1f66]"
                />
                <span>Pra-Pertandingan</span>
              </label>
              <label className="inline-flex items-center gap-1.5 font-semibold text-[#ffffff]">
                <input
                  type="radio"
                  name="firstPhase"
                  checked={newFirstPhase === 'Evaluasi Pertandingan'}
                  onChange={() => setNewFirstPhase('Evaluasi Pertandingan')}
                  className="accent-[#ee1f66]"
                />
                <span>Evaluasi Laga</span>
              </label>
              <span className="ml-auto font-mono-tabular text-[11px] font-bold text-[#ee1f66]">
                {formatRecordLabel(newFirstPhase, newFirstEvent, newName || 'Atlet')}
              </span>
            </div>
          )}

          <div className="mt-4 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowNewAthleteForm(false)}
              className="rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#333333]"
            >
              BATAL
            </button>
            <button
              type="submit"
              className="rounded-[10px] bg-[#ee1f66] px-5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#ee1f66]/85"
            >
              SIMPAN ATLET KE DATABASE
            </button>
          </div>
        </form>
      )}

      {/* Main 2-Column Database Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Unified Athlete Roster */}
        <aside className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 lg:col-span-4">
          <div className="space-y-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ffffff]/55" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari atlet, kelas, atau event..."
                className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] py-2 pl-9 pr-3.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/45 focus:border-[#ee1f66] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['Semua', 'Aktif', 'Pemulihan', 'Nonaktif'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-[10px] border px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] transition-colors ${
                    statusFilter === st
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {filteredSummaries.length === 0 ? (
              <p className="rounded-[15px] border border-dashed border-[#333333] p-4 text-center text-xs text-[#ffffff]/60">
                Tidak ada atlet yang cocok dengan pencarian.
              </p>
            ) : (
              filteredSummaries.map((item) => {
                const isSelected = selectedSummary?.athlete.id === item.athlete.id;
                return (
                  <button
                    key={item.athlete.id}
                    type="button"
                    onClick={() => {
                      setSelectedAthleteId(item.athlete.id);
                      setIsEditingProfile(false);
                      setShowNewRecordForm(false);
                      setConfirmDeleteAthleteId(null);
                    }}
                    className={`w-full rounded-[15px] border p-3.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#ee1f66] bg-[#29292a]'
                        : 'border-[#333333] bg-[#000000] hover:border-[#ffffff]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-[#ffffff]">
                          {item.athlete.name}
                        </div>
                        <div className="mt-0.5 truncate text-[11px] text-[#ffffff]/65">
                          {item.athlete.weightClass} · {item.athlete.gender}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-[8px] border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${
                          STATUS_BADGE[item.athlete.status]
                        }`}
                      >
                        {item.athlete.status}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#333333] pt-2 text-[11px]">
                      <span className="text-[#ffffff]/75">
                        {item.events.length} Event ({item.praCount} Pra · {item.lagaCount} Laga)
                      </span>
                      {item.latestReadiness !== null && (
                        <span className="rounded-[8px] border border-[#ffffff]/60 bg-[#000000] px-2 py-0.5 font-mono-tabular font-bold text-[#ee1f66]">
                          {item.latestReadiness.toFixed(1)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right: Selected Athlete Master Card & Competition History */}
        <div className="space-y-5 lg:col-span-8">
          {!selectedSummary ? (
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-8 text-center text-xs text-[#ffffff]/70">
              Pilih atlet di sebelah kiri atau tambahkan atlet baru untuk mulai merekam riwayat pertandingan.
            </div>
          ) : (
            <>
              {/* Master Athlete Profile Card */}
              <section className="rounded-[15px] border border-[#ffffff] bg-[#29292a] p-5">
                {isEditingProfile && editDraft ? (
                  <form onSubmit={handleSaveEditProfile} className="space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#333333] pb-3">
                      <h2 className="text-sm font-bold uppercase tracking-[0.12em] text-[#ffffff]">
                        EDIT PROFIL MASTER ATLET
                      </h2>
                      <span className="text-[11px] font-semibold text-[#ee1f66]">
                        Otomatis sinkron ke semua rekam Pra &amp; Laga
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]">
                          Nama Atlet
                        </label>
                        <input
                          type="text"
                          required
                          value={editDraft.name}
                          onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]">
                          Gender
                        </label>
                        <select
                          value={editDraft.gender}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, gender: e.target.value as Gender })
                          }
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        >
                          <option value="Putra">Putra</option>
                          <option value="Putri">Putri</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]">
                          Status
                        </label>
                        <select
                          value={editDraft.status}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, status: e.target.value as AthleteStatus })
                          }
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        >
                          <option value="Aktif">Aktif</option>
                          <option value="Pemulihan">Pemulihan</option>
                          <option value="Nonaktif">Nonaktif</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]">
                          Kelas Berat
                        </label>
                        <input
                          type="text"
                          list="db-weight-classes"
                          value={editDraft.weightClass}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, weightClass: e.target.value })
                          }
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]">
                          Dominant Stance
                        </label>
                        <select
                          value={editDraft.dominantStance}
                          onChange={(e) =>
                            setEditDraft({
                              ...editDraft,
                              dominantStance: e.target.value as DominantStance
                            })
                          }
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        >
                          <option value="Kiri di Depan">Kiri di Depan</option>
                          <option value="Kanan di Depan">Kanan di Depan</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]">
                          Nama Pelatih
                        </label>
                        <input
                          type="text"
                          value={editDraft.coachName}
                          onChange={(e) =>
                            setEditDraft({ ...editDraft, coachName: e.target.value })
                          }
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingProfile(false);
                          setEditDraft(null);
                        }}
                        className="rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 py-1.5 text-[11px] font-bold uppercase text-[#ffffff]"
                      >
                        BATAL
                      </button>
                      <button
                        type="submit"
                        className="rounded-[10px] bg-[#ee1f66] px-4 py-1.5 text-[11px] font-bold uppercase text-[#ffffff] hover:bg-[#ee1f66]/85"
                      >
                        SIMPAN PERUBAHAN
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-xl font-bold uppercase tracking-[0.1em] text-[#ffffff]">
                          {selectedSummary.athlete.name}
                        </h2>
                        <span
                          className={`rounded-[8px] border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
                            STATUS_BADGE[selectedSummary.athlete.status]
                          }`}
                        >
                          {selectedSummary.athlete.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#ffffff]/75">
                        <strong className="text-[#ffffff]">
                          {selectedSummary.athlete.weightClass}
                        </strong>
                        <span>·</span>
                        <span>{selectedSummary.athlete.gender}</span>
                        <span>·</span>
                        <span>Dominan: {selectedSummary.athlete.dominantStance}</span>
                        {(selectedSummary.athlete.heightCm || selectedSummary.athlete.weightKg) && (
                          <>
                            <span>·</span>
                            <span className="font-mono-tabular">
                              {selectedSummary.athlete.heightCm ?? '-'} cm /{' '}
                              {selectedSummary.athlete.weightKg ?? '-'} kg
                            </span>
                          </>
                        )}
                      </div>
                      {selectedSummary.athlete.coachName && (
                        <div className="text-xs text-[#ffffff]/65">
                          Pelatih:{' '}
                          <strong className="text-[#ffffff]">
                            {selectedSummary.athlete.coachName}
                          </strong>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowNewRecordForm((prev) => !prev)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 whitespace-nowrap"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>CATAT PERTANDINGAN</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleStartEditProfile}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#333333] whitespace-nowrap"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>EDIT PROFIL</span>
                      </button>

                      {athletes.length > 1 &&
                        (confirmDeleteAthleteId === selectedSummary.athlete.id ? (
                          <div className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#000000] px-3 py-1 text-[11px] font-bold">
                            <span>HAPUS?</span>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteAthlete(selectedSummary.athlete.id);
                                setConfirmDeleteAthleteId(null);
                              }}
                              className="rounded-[8px] bg-[#ee1f66] px-2 py-0.5 text-[#ffffff]"
                            >
                              YA
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAthleteId(null)}
                              className="rounded-[8px] border border-[#ffffff]/60 bg-[#000000] px-2 py-0.5 text-[#ffffff]"
                            >
                              BATAL
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAthleteId(selectedSummary.athlete.id)}
                            aria-label={`Hapus atlet ${selectedSummary.athlete.name}`}
                            className="inline-flex min-h-[38px] items-center justify-center rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-2.5 py-1.5 text-[#ffffff] hover:border-[#ee1f66] hover:text-[#ee1f66]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ))}
                    </div>
                  </div>
                )}

                {/* Inline New Competition Record Form */}
                {showNewRecordForm && (
                  <form
                    onSubmit={handleSubmitNewRecord}
                    className="mt-4 rounded-[15px] border border-[#ee1f66] bg-[#000000] p-4"
                  >
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff]">
                        REKAM PERTANDINGAN BARU — {selectedSummary.athlete.name}
                      </h3>
                      <span className="font-mono-tabular text-[11px] font-bold text-[#ee1f66]">
                        {formatRecordLabel(
                          recPhase,
                          recEventName || 'Nama Pertandingan',
                          selectedSummary.athlete.name
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]/80">
                          Nama Pertandingan *
                        </label>
                        <input
                          type="text"
                          required
                          value={recEventName}
                          onChange={(e) => setRecEventName(e.target.value)}
                          placeholder="Contoh: Open Provinsi 2026"
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40"
                        />
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]/80">
                          Fase Rekam Jejak
                        </label>
                        <select
                          value={recPhase}
                          onChange={(e) => setRecPhase(e.target.value as ReportPhase)}
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 text-xs text-[#ffffff]"
                        >
                          <option value="Pra-Pertandingan">Pra-Pertandingan (Pra)</option>
                          <option value="Evaluasi Pertandingan">Evaluasi Pertandingan (Laga)</option>
                        </select>
                      </div>

                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-[#ffffff]/80">
                          Tanggal Tes / Laga
                        </label>
                        <input
                          type="date"
                          value={recDate}
                          onChange={(e) => setRecDate(e.target.value)}
                          className="w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 font-mono-tabular text-xs text-[#ffffff]"
                        />
                      </div>
                    </div>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5">
                      <label className="inline-flex items-center gap-2 text-xs text-[#ffffff]/85">
                        <input
                          type="checkbox"
                          checked={copyLatestBaseline}
                          onChange={(e) => setCopyLatestBaseline(e.target.checked)}
                          className="accent-[#ee1f66]"
                        />
                        <span>Salin nilai fisik &amp; teknik terakhir sebagai baseline</span>
                      </label>

                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setShowNewRecordForm(false)}
                          className="rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-1.5 text-[11px] font-bold uppercase text-[#ffffff]"
                        >
                          BATAL
                        </button>
                        <button
                          type="submit"
                          className="rounded-[10px] bg-[#ee1f66] px-4 py-1.5 text-[11px] font-bold uppercase text-[#ffffff] hover:bg-[#ee1f66]/85"
                        >
                          BUAT &amp; ISI PENILAIAN
                        </button>
                      </div>
                    </div>
                  </form>
                )}
              </section>

              {/* Per-Event Track Record List (Paired Pra vs Laga per Competition) */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#333333] pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                    JEJAK REKAM PER PERTANDINGAN ({selectedSummary.events.length})
                  </h3>
                  <span className="text-[11px] text-[#ffffff]/60">
                    Pra &amp; Laga terhubung per event
                  </span>
                </div>

                {selectedSummary.events.length === 0 ? (
                  <div className="rounded-[15px] border border-dashed border-[#333333] bg-[#000000] p-6 text-center">
                    <p className="text-xs text-[#ffffff]/70">
                      Belum ada riwayat pertandingan tercatat untuk {selectedSummary.athlete.name}.
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowNewRecordForm(true)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:bg-[#ee1f66]/85"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>CATAT PERTANDINGAN PERTAMA</span>
                    </button>
                  </div>
                ) : (
                  selectedSummary.events.map((ev) => (
                    <article
                      key={ev.eventKey}
                      className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 sm:p-5"
                    >
                      {/* Event Title + Readiness Progression Badge */}
                      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#333333] pb-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#29292a]">
                            <Award className="h-4 w-4 text-[#ee1f66]" />
                          </span>
                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-bold text-[#ffffff]">
                              {ev.eventName}
                            </h4>
                            <div className="font-mono-tabular text-[11px] text-[#ffffff]/60">
                              Update terakhir: {ev.latestDate || '-'}
                            </div>
                          </div>
                        </div>

                        {ev.readinessDelta !== null && (
                          <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#29292a] px-3 py-1 font-mono-tabular text-[11px] font-bold text-[#ffffff]">
                            {ev.readinessDelta >= 0 ? (
                              <TrendingUp className="h-3.5 w-3.5 text-[#ee1f66]" />
                            ) : (
                              <TrendingDown className="h-3.5 w-3.5 text-[#ee1f66]" />
                            )}
                            <span>
                              PRA → LAGA: {ev.readinessDelta >= 0 ? '+' : ''}
                              {ev.readinessDelta.toFixed(1)} PTS
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Paired Pra & Laga Wireframe Cards */}
                      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                        {/* PRA SLOT */}
                        {ev.praRecord ? (
                          <div className="flex flex-col justify-between gap-3 rounded-[15px] border border-[#ffffff]/70 bg-[#29292a] p-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-[8px] border border-[#ffffff] bg-[#000000] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                                  PRA-PERTANDINGAN
                                </span>
                                <span className="font-mono-tabular text-[11px] text-[#ffffff]/65">
                                  {ev.praRecord.profile.testDate}
                                </span>
                              </div>
                              <div className="mt-2.5 font-mono-tabular text-xs font-bold text-[#ffffff]">
                                {ev.praRecord.recordLabel ||
                                  formatRecordLabel(
                                    'Pra-Pertandingan',
                                    ev.eventName,
                                    selectedSummary.athlete.name
                                  )}
                              </div>
                              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#ffffff]/80">
                                <span>
                                  Kesiapan:{' '}
                                  <strong className="font-mono-tabular text-[#ffffff]">
                                    {ev.praReadiness?.toFixed(1) ?? '-'}/100
                                  </strong>
                                </span>
                                <span>
                                  Simulasi:{' '}
                                  <strong className="font-mono-tabular text-[#ffffff]">
                                    Y:{ev.praRecord.matchStats.yuko} W:
                                    {ev.praRecord.matchStats.wazaAri} I:
                                    {ev.praRecord.matchStats.ippon}
                                  </strong>
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#333333] pt-3">
                              <button
                                type="button"
                                onClick={() => onOpenRecord(ev.praRecord!.id, 'dashboard')}
                                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:bg-[#333333]"
                              >
                                <FileBarChart2 className="h-3.5 w-3.5 text-[#ee1f66]" />
                                <span>BUKA RAPOT</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenRecord(ev.praRecord!.id, 'input')}
                                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ffffff]/50 bg-[#000000] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:border-[#ffffff]"
                              >
                                <ClipboardEdit className="h-3.5 w-3.5" />
                                <span>EDIT</span>
                              </button>
                              {reports.length > 1 &&
                                (confirmDeleteRecordId === ev.praRecord.id ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteRecord(ev.praRecord!.id);
                                      setConfirmDeleteRecordId(null);
                                    }}
                                    className="ml-auto rounded-[10px] bg-[#ee1f66] px-2.5 py-1 text-[10px] font-bold uppercase text-[#ffffff]"
                                  >
                                    KONFIRMASI HAPUS
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteRecordId(ev.praRecord!.id)}
                                    aria-label={`Hapus ${ev.praRecord.recordLabel}`}
                                    className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-[50px] border border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ee1f66] hover:text-[#ee1f66]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2.5 rounded-[15px] border border-dashed border-[#333333] bg-[#000000] p-4 text-center">
                            <span className="text-[11px] uppercase tracking-[0.08em] text-[#ffffff]/55">
                              Belum ada rekam Pra-Pertandingan
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onCreateRecordForAthlete(
                                  selectedSummary.athlete,
                                  ev.eventName,
                                  'Pra-Pertandingan',
                                  new Date().toISOString().slice(0, 10),
                                  ev.lagaRecord,
                                  'input'
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#ffffff] hover:bg-[#29292a]"
                            >
                              <Plus className="h-3.5 w-3.5 text-[#ee1f66]" />
                              <span>BUAT PRA-{ev.eventName.slice(0, 18)}</span>
                            </button>
                          </div>
                        )}

                        {/* LAGA SLOT */}
                        {ev.lagaRecord ? (
                          <div className="flex flex-col justify-between gap-3 rounded-[15px] border border-[#ee1f66] bg-[#29292a] p-4">
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="rounded-[8px] bg-[#ee1f66] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                                  EVALUASI LAGA
                                </span>
                                <span className="font-mono-tabular text-[11px] text-[#ffffff]/65">
                                  {ev.lagaRecord.profile.testDate}
                                </span>
                              </div>
                              <div className="mt-2.5 font-mono-tabular text-xs font-bold text-[#ffffff]">
                                {ev.lagaRecord.recordLabel ||
                                  formatRecordLabel(
                                    'Evaluasi Pertandingan',
                                    ev.eventName,
                                    selectedSummary.athlete.name
                                  )}
                              </div>
                              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[#ffffff]/80">
                                <span>
                                  Kesiapan:{' '}
                                  <strong className="font-mono-tabular text-[#ee1f66]">
                                    {ev.lagaReadiness?.toFixed(1) ?? '-'}/100
                                  </strong>
                                </span>
                                <span>
                                  Senshu:{' '}
                                  <strong className="text-[#ffffff]">
                                    {ev.lagaRecord.matchStats.senshu}
                                  </strong>
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 border-t border-[#333333] pt-3">
                              <button
                                type="button"
                                onClick={() => onOpenRecord(ev.lagaRecord!.id, 'dashboard')}
                                className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:bg-[#ee1f66]/85"
                              >
                                <FileBarChart2 className="h-3.5 w-3.5" />
                                <span>BUKA RAPOT</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpenRecord(ev.lagaRecord!.id, 'input')}
                                className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:border-[#ffffff]"
                              >
                                <ClipboardEdit className="h-3.5 w-3.5" />
                                <span>EDIT</span>
                              </button>
                              {reports.length > 1 &&
                                (confirmDeleteRecordId === ev.lagaRecord.id ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onDeleteRecord(ev.lagaRecord!.id);
                                      setConfirmDeleteRecordId(null);
                                    }}
                                    className="ml-auto rounded-[10px] bg-[#ee1f66] px-2.5 py-1 text-[10px] font-bold uppercase text-[#ffffff]"
                                  >
                                    KONFIRMASI HAPUS
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteRecordId(ev.lagaRecord!.id)}
                                    aria-label={`Hapus ${ev.lagaRecord.recordLabel}`}
                                    className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded-[50px] border border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ee1f66] hover:text-[#ee1f66]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2.5 rounded-[15px] border border-dashed border-[#333333] bg-[#000000] p-4 text-center">
                            <span className="text-[11px] uppercase tracking-[0.08em] text-[#ffffff]/55">
                              Belum ada Evaluasi Laga untuk event ini
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                onCreateRecordForAthlete(
                                  selectedSummary.athlete,
                                  ev.eventName,
                                  'Evaluasi Pertandingan',
                                  new Date().toISOString().slice(0, 10),
                                  ev.praRecord,
                                  'input'
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-[#ffffff] hover:bg-[#ee1f66]/85"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                              <span>REKAM LAGA (SALIN PRA)</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
