import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  HeartPulse,
  Move,
  Ruler,
  Swords,
  UserCircle2
} from 'lucide-react';
import type {
  AthleteAnalytics,
  AthleteReport,
  CardioSliderKey,
  DominantStance,
  Gender,
  MovementKey,
  PhysicalTestKey,
  ReportPhase,
  SenshuStatus,
  StressProfileType,
  TechniqueKey
} from '../types/kumite';
import {
  CARDIO_SLIDER_META,
  COMPETITION_WEIGHT_CLASSES,
  MOVEMENT_META,
  PHYSICAL_TEST_META,
  STRESS_PROFILES,
  TECHNIQUE_META
} from '../data/sopData';
import { calculateStanceAsymmetryPct, getScoreCategory, scorePhysicalTest } from '../utils/scoring';

type InputSubTab = 'profil' | 'fisik' | 'teknik' | 'tatami' | 'cardio';

interface AssessmentInputProps {
  report: AthleteReport;
  analytics: AthleteAnalytics;
  onUpdateReport: (updater: (prev: AthleteReport) => AthleteReport) => void;
  onGoToDashboard: () => void;
}

const SUB_TABS: {
  id: InputSubTab;
  code: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'profil', code: 'A', label: 'PROFIL & LAGA', icon: UserCircle2 },
  { id: 'fisik', code: 'B', label: 'TES FISIK (8)', icon: Ruler },
  { id: 'teknik', code: 'C', label: 'TEKNIK 2 STANCE (10)', icon: Swords },
  { id: 'tatami', code: 'D', label: 'TATAMI & KONTROL (8)', icon: Move },
  { id: 'cardio', code: 'E', label: 'CARDIO & STRES', icon: HeartPulse }
];

export const AssessmentInput: React.FC<AssessmentInputProps> = ({
  report,
  analytics,
  onUpdateReport,
  onGoToDashboard
}) => {
  const [subTab, setSubTab] = useState<InputSubTab>('profil');

  const updateProfile = <K extends keyof AthleteReport['profile']>(
    field: K,
    value: AthleteReport['profile'][K]
  ) => {
    onUpdateReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      profile: { ...prev.profile, [field]: value }
    }));
  };

  const updateMatchStats = <K extends keyof AthleteReport['matchStats']>(
    field: K,
    value: AthleteReport['matchStats'][K]
  ) => {
    onUpdateReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      matchStats: { ...prev.matchStats, [field]: value }
    }));
  };

  const updatePhysical = (key: PhysicalTestKey, rawStr: string) => {
    const trimmed = rawStr.trim();
    const parsed = trimmed === '' ? null : Number(trimmed);
    const cleanVal = parsed !== null && Number.isFinite(parsed) ? parsed : null;
    onUpdateReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      physical: { ...prev.physical, [key]: cleanVal }
    }));
  };

  const updateTechnique = (key: TechniqueKey, side: 'dominant' | 'weak', val: number) => {
    onUpdateReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      techniques: {
        ...prev.techniques,
        [key]: { ...prev.techniques[key], [side]: val }
      }
    }));
  };

  const updateMovement = (key: MovementKey, val: number) => {
    onUpdateReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      movement: { ...prev.movement, [key]: val }
    }));
  };

  const updateCardioSlider = (key: CardioSliderKey, val: number) => {
    onUpdateReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cardio: {
        ...prev.cardio,
        sliders: { ...prev.cardio.sliders, [key]: val }
      }
    }));
  };

  const categoryStyle = (cat: string) => {
    switch (cat) {
      case 'Elit':
        return 'text-[#ffffff] font-bold';
      case 'Baik':
        return 'text-[#ffffff]/85';
      case 'Cukup':
        return 'text-[#ffffff]/65';
      case 'Prioritas':
        return 'text-[#ee1f66] font-bold';
      default:
        return 'text-[#ffffff]/40';
    }
  };

  const inputBase =
    'mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none';

  return (
    <div className="space-y-5">
      {/* Sub-Tab Selector Bar */}
      <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-3.5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
            role="tablist"
            aria-label="Modul Input Penilaian"
          >
            {SUB_TABS.map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff] hover:bg-[#29292a]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>
                    {t.code}. {t.label}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onGoToDashboard}
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#29292a] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:bg-[#333333] whitespace-nowrap shrink-0"
          >
            <span>LIHAT HASIL RAPOT</span>
            <ArrowRight className="h-3.5 w-3.5 text-[#ee1f66]" />
          </button>
        </div>
      </div>

      {/* ==================== SUB-TAB A: PROFIL & STATISTIK LAGA ==================== */}
      {subTab === 'profil' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-7">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
              <span className="text-[#ee1f66]">A1.</span> IDENTITAS ATLET &amp; KONTEKS RAPOT
            </h2>
            <p className="mt-1 text-xs text-[#ffffff]/65">
              Pemilihan Gender (Putra/Putri) otomatis menyesuaikan seluruh tabel norma tes fisik kumite.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="profile-name" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Nama Lengkap Atlet
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={report.profile.name}
                  onChange={(e) => updateProfile('name', e.target.value)}
                  className={inputBase}
                  placeholder="cth. Raka Pratama"
                />
              </div>

              <div>
                <label htmlFor="profile-gender" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Gender (Norma Tes Fisik)
                </label>
                <select
                  id="profile-gender"
                  value={report.profile.gender}
                  onChange={(e) => updateProfile('gender', e.target.value as Gender)}
                  className={inputBase}
                >
                  <option value="Putra">Putra</option>
                  <option value="Putri">Putri</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-weight-class" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Kelas Berat
                </label>
                <input
                  id="profile-weight-class"
                  list="competition-weight-classes"
                  type="text"
                  value={report.profile.weightClass}
                  onChange={(e) => updateProfile('weightClass', e.target.value)}
                  className={inputBase}
                  placeholder="cth. -67kg Senior Putra"
                />
                <datalist id="competition-weight-classes">
                  {COMPETITION_WEIGHT_CLASSES.map((cls) => (
                    <option key={cls} value={cls} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="profile-stance" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Dominant Stance
                </label>
                <select
                  id="profile-stance"
                  value={report.profile.dominantStance}
                  onChange={(e) => updateProfile('dominantStance', e.target.value as DominantStance)}
                  className={inputBase}
                >
                  <option value="Kiri di Depan">Kiri di Depan (Hidari Kamae)</option>
                  <option value="Kanan di Depan">Kanan di Depan (Migi Kamae)</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-phase" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Fase Rapot
                </label>
                <select
                  id="profile-phase"
                  value={report.profile.phase}
                  onChange={(e) => updateProfile('phase', e.target.value as ReportPhase)}
                  className={inputBase}
                >
                  <option value="Pra-Pertandingan">Pra-Pertandingan (Peak Readiness)</option>
                  <option value="Evaluasi Pertandingan">Evaluasi Pertandingan (Post-Match Review)</option>
                </select>
              </div>

              <div>
                <label htmlFor="profile-event" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Event Target / Kejuaraan
                </label>
                <input
                  id="profile-event"
                  type="text"
                  value={report.profile.targetEvent}
                  onChange={(e) => updateProfile('targetEvent', e.target.value)}
                  className={inputBase}
                />
              </div>

              <div>
                <label htmlFor="profile-date" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Tanggal Tes / Evaluasi
                </label>
                <input
                  id="profile-date"
                  type="date"
                  value={report.profile.testDate}
                  onChange={(e) => updateProfile('testDate', e.target.value)}
                  className={`${inputBase} font-mono-tabular`}
                />
              </div>

              <div>
                <label htmlFor="profile-height" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Tinggi Badan (cm)
                </label>
                <input
                  id="profile-height"
                  type="number"
                  step="0.5"
                  value={report.profile.heightCm ?? ''}
                  onChange={(e) =>
                    updateProfile('heightCm', e.target.value === '' ? null : Number(e.target.value))
                  }
                  placeholder="cth. 174"
                  className={`${inputBase} font-mono-tabular`}
                />
              </div>

              <div>
                <label htmlFor="profile-weight" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Berat Badan Aktual (kg)
                </label>
                <input
                  id="profile-weight"
                  type="number"
                  step="0.1"
                  value={report.profile.weightKg ?? ''}
                  onChange={(e) =>
                    updateProfile('weightKg', e.target.value === '' ? null : Number(e.target.value))
                  }
                  placeholder="cth. 66.8"
                  className={`${inputBase} font-mono-tabular`}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-coach" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Nama Pelatih Penilai
                </label>
                <input
                  id="profile-coach"
                  type="text"
                  value={report.profile.coachName}
                  onChange={(e) => updateProfile('coachName', e.target.value)}
                  placeholder="cth. Sensei Hendra Wijaya"
                  className={inputBase}
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="profile-notes" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Catatan Umum Pelatih (Tampil di Rapot PDF)
                </label>
                <textarea
                  id="profile-notes"
                  rows={3}
                  value={report.profile.generalNotes}
                  onChange={(e) => updateProfile('generalNotes', e.target.value)}
                  className="mt-1.5 w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  placeholder="Ringkasan kesiapan, fokus evaluasi, atau instruksi khusus..."
                />
              </div>
            </div>
          </div>

          <div className="rounded-[15px] border border-[#ffffff] bg-[#29292a] p-5 lg:col-span-5">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                <span className="text-[#ee1f66]">A2.</span> STATISTIK LAGA
              </h2>
              <span className="font-mono-tabular text-xs font-bold text-[#ee1f66]">
                TOTAL POIN: {analytics.totalPointsScored}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#ffffff]/65">
              Catat perolehan skor kumite, poin kebobolan, pelanggaran, dan status Senshu.
            </p>

            <div className="mt-4 grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="stat-yuko" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Yuko (1)
                </label>
                <input
                  id="stat-yuko"
                  type="number"
                  min={0}
                  value={report.matchStats.yuko}
                  onChange={(e) => updateMatchStats('yuko', Math.max(0, Number(e.target.value) || 0))}
                  className={`${inputBase} text-center font-mono-tabular text-base font-bold`}
                />
              </div>

              <div>
                <label htmlFor="stat-wazaari" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Waza-Ari (2)
                </label>
                <input
                  id="stat-wazaari"
                  type="number"
                  min={0}
                  value={report.matchStats.wazaAri}
                  onChange={(e) =>
                    updateMatchStats('wazaAri', Math.max(0, Number(e.target.value) || 0))
                  }
                  className={`${inputBase} text-center font-mono-tabular text-base font-bold`}
                />
              </div>

              <div>
                <label htmlFor="stat-ippon" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Ippon (3)
                </label>
                <input
                  id="stat-ippon"
                  type="number"
                  min={0}
                  value={report.matchStats.ippon}
                  onChange={(e) => updateMatchStats('ippon', Math.max(0, Number(e.target.value) || 0))}
                  className={`${inputBase} text-center font-mono-tabular text-base font-bold`}
                />
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="stat-conceded" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Poin Kebobolan
                </label>
                <input
                  id="stat-conceded"
                  type="number"
                  min={0}
                  value={report.matchStats.pointsConceded}
                  onChange={(e) =>
                    updateMatchStats('pointsConceded', Math.max(0, Number(e.target.value) || 0))
                  }
                  className={`${inputBase} font-mono-tabular font-bold text-[#ee1f66]`}
                />
              </div>

              <div>
                <label htmlFor="stat-penalties" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Pelanggaran (C1/C2)
                </label>
                <input
                  id="stat-penalties"
                  type="number"
                  min={0}
                  value={report.matchStats.penalties}
                  onChange={(e) =>
                    updateMatchStats('penalties', Math.max(0, Number(e.target.value) || 0))
                  }
                  className={`${inputBase} font-mono-tabular font-bold`}
                />
              </div>
            </div>

            <div className="mt-4">
              <span className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Status Senshu
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['Ya', 'Tidak', 'Simulasi'] as SenshuStatus[]).map((status) => {
                  const active = report.matchStats.senshu === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => updateMatchStats('senshu', status)}
                      className={`min-h-[40px] rounded-[10px] border text-[11px] font-bold uppercase tracking-[0.08em] transition-colors ${
                        active
                          ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                          : 'border-[#ffffff]/60 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="stat-match-notes" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                Catatan Jalannya Pertandingan
              </label>
              <textarea
                id="stat-match-notes"
                rows={4}
                value={report.matchStats.matchNotes}
                onChange={(e) => updateMatchStats('matchNotes', e.target.value)}
                className="mt-1.5 w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                placeholder="Kronologi poin, pola lawan, penyebab kebobolan, atau momen kunci..."
              />
            </div>
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB B: TES FISIK SPESIFIK KUMITE ==================== */}
      {subTab === 'fisik' && (
        <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
          <div className="flex flex-col justify-between gap-2 border-b border-[#333333] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                <span className="text-[#ee1f66]">B.</span> TES FISIK KUMITE — NORMA{' '}
                {report.profile.gender.toUpperCase()}
              </h2>
              <p className="mt-1 text-xs text-[#ffffff]/65">
                Boleh dikosongkan jika item belum dites — item kosong otomatis diabaikan.
              </p>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/60">
                RATA-RATA FISIK ({analytics.physicalTestedCount}/8)
              </div>
              <div className="font-mono-tabular text-xl font-bold text-[#ee1f66]">
                {analytics.physicalAvg !== null ? `${analytics.physicalAvg.toFixed(1)} / 100` : 'Belum Dites'}
              </div>
            </div>
          </div>

          <div className="mt-3 divide-y divide-[#333333]">
            {PHYSICAL_TEST_META.map((meta) => {
              const rawVal = report.physical[meta.key];
              const score = scorePhysicalTest(meta.key, rawVal, report.profile.gender);
              const category = getScoreCategory(score);
              const [minN, maxN] = meta.norms[report.profile.gender];

              return (
                <div
                  key={meta.key}
                  className="grid grid-cols-1 items-center gap-3 py-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-5">
                    <label
                      htmlFor={`phys-${meta.key}`}
                      className="block text-xs font-bold text-[#ffffff]"
                    >
                      {meta.order}. {meta.label} ({meta.unit})
                    </label>
                    <p className="mt-0.5 text-[11px] text-[#ffffff]/60">
                      Norma {report.profile.gender}:{' '}
                      <span className="font-mono-tabular text-[#ffffff]">
                        {minN} – {maxN} {meta.unit}
                      </span>{' '}
                      · {meta.higherIsBetter ? 'Lebih besar lebih baik' : 'Lebih kecil lebih baik'}
                    </p>
                  </div>

                  <div className="sm:col-span-3">
                    <div className="relative flex items-center">
                      <input
                        id={`phys-${meta.key}`}
                        type="number"
                        step="any"
                        value={rawVal === null ? '' : rawVal}
                        onChange={(e) => updatePhysical(meta.key, e.target.value)}
                        placeholder={meta.placeholder}
                        className="min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-2 pr-14 font-mono-tabular text-sm font-bold text-[#ffffff] placeholder:text-[#ffffff]/35 focus:border-[#ee1f66] focus:outline-none"
                      />
                      <span className="pointer-events-none absolute right-3 text-[11px] text-[#ffffff]/55">
                        {meta.unit}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:col-span-4 sm:justify-end">
                    <div className="w-28">
                      <div className="h-2 w-full overflow-hidden rounded-[6px] border border-[#333333] bg-[#29292a]">
                        <div
                          className={`h-full transition-all ${
                            score === null
                              ? 'bg-[#333333]'
                              : score < 75
                              ? 'bg-[#ee1f66]'
                              : 'bg-[#ffffff]'
                          }`}
                          style={{ width: `${score ?? 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="min-w-[110px] text-right">
                      <div className="font-mono-tabular text-sm font-bold text-[#ffffff]">
                        {score !== null ? `${score.toFixed(1)} / 100` : '—'}
                      </div>
                      <div className={`text-[11px] ${categoryStyle(category)}`}>{category}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB C: DETAIL TEKNIK KUMITE ==================== */}
      {subTab === 'teknik' && (
        <div className="space-y-4">
          <div
            className={`flex flex-col justify-between gap-3 rounded-[15px] border p-5 sm:flex-row sm:items-center ${
              analytics.asymmetryWarning
                ? 'border-[#ee1f66] bg-[#29292a]'
                : 'border-[#ffffff] bg-[#000000]'
            }`}
          >
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                <span className="text-[#ee1f66]">C.</span> TEKNIK KUMITE — DOMINANT VS WEAK STANCE
              </h2>
              <p className="mt-1 text-xs text-[#ffffff]/65">
                Skala 1.0–10.0 (step 0.5) · Pink = Dominant ({report.profile.dominantStance}) · Putih = Weak Stance
              </p>
            </div>

            <div className="flex items-center gap-5">
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-[#ee1f66]">DOMINAN</div>
                <div className="font-mono-tabular text-lg font-bold text-[#ffffff]">
                  {analytics.dominantAvg.toFixed(1)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase text-[#ffffff]/70">WEAK</div>
                <div className="font-mono-tabular text-lg font-bold text-[#ffffff]">
                  {analytics.weakAvg.toFixed(1)}
                </div>
              </div>
              <div className="border-l border-[#333333] pl-4 text-right">
                <div className="text-[10px] font-bold uppercase text-[#ffffff]/60">GAP ASIMETRI</div>
                <div
                  className={`flex items-center justify-end gap-1 font-mono-tabular text-lg font-bold ${
                    analytics.asymmetryWarning ? 'text-[#ee1f66]' : 'text-[#ffffff]'
                  }`}
                >
                  {analytics.asymmetryWarning && <AlertTriangle className="h-4 w-4" />}
                  <span>{analytics.stanceAsymmetryPct.toFixed(1)}%</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {TECHNIQUE_META.map((tech, idx) => {
              const scoreObj = report.techniques[tech.key];
              const itemGap = calculateStanceAsymmetryPct(scoreObj.dominant, scoreObj.weak);
              const itemWarn = Math.abs(itemGap) > 15;

              return (
                <div
                  key={tech.key}
                  className={`rounded-[15px] border p-4 ${
                    itemWarn ? 'border-[#ee1f66] bg-[#29292a]' : 'border-[#ffffff]/70 bg-[#000000]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                        {idx + 1}. {tech.label}
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#ffffff]/60">{tech.cue}</p>
                    </div>
                    <span
                      className={`font-mono-tabular text-[11px] font-bold whitespace-nowrap ${
                        itemWarn ? 'text-[#ee1f66]' : 'text-[#ffffff]/65'
                      }`}
                    >
                      Gap {itemGap.toFixed(0)}%
                    </span>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <label
                          htmlFor={`tech-dom-${tech.key}`}
                          className="font-bold text-[#ee1f66]"
                        >
                          Dominant Stance
                        </label>
                        <span className="font-mono-tabular font-bold text-[#ffffff]">
                          {scoreObj.dominant.toFixed(1)} / 10
                        </span>
                      </div>
                      <input
                        id={`tech-dom-${tech.key}`}
                        type="range"
                        min={1}
                        max={10}
                        step={0.5}
                        value={scoreObj.dominant}
                        onChange={(e) => updateTechnique(tech.key, 'dominant', Number(e.target.value))}
                        className="slider-aka h-2 w-full cursor-pointer rounded-lg bg-[#333333]"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <label
                          htmlFor={`tech-weak-${tech.key}`}
                          className="font-bold text-[#ffffff]/80"
                        >
                          Weak Stance
                        </label>
                        <span className="font-mono-tabular font-bold text-[#ffffff]">
                          {scoreObj.weak.toFixed(1)} / 10
                        </span>
                      </div>
                      <input
                        id={`tech-weak-${tech.key}`}
                        type="range"
                        min={1}
                        max={10}
                        step={0.5}
                        value={scoreObj.weak}
                        onChange={(e) => updateTechnique(tech.key, 'weak', Number(e.target.value))}
                        className="slider-ao h-2 w-full cursor-pointer rounded-lg bg-[#333333]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB D: PERGERAKAN TATAMI ==================== */}
      {subTab === 'tatami' && (
        <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
          <div className="flex flex-col justify-between gap-2 border-b border-[#333333] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                <span className="text-[#ee1f66]">D.</span> PERGERAKAN TATAMI &amp; GAME CONTROL
              </h2>
              <p className="mt-1 text-xs text-[#ffffff]/65">
                Skor di bawah 7.5 otomatis memicu diagnosis biomekanika otot terkait.
              </p>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/60">
                RATA-RATA PILAR TATAMI
              </div>
              <div className="font-mono-tabular text-xl font-bold text-[#ee1f66]">
                {analytics.movementAvg.toFixed(1)} / 10
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {MOVEMENT_META.map((item, idx) => {
              const val = report.movement[item.key];
              const isPriority = val < 7.5;
              return (
                <div
                  key={item.key}
                  className={`rounded-[15px] border p-4 ${
                    isPriority ? 'border-[#ee1f66] bg-[#29292a]' : 'border-[#333333] bg-[#000000]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <label
                      htmlFor={`mov-${item.key}`}
                      className="text-xs font-bold uppercase tracking-[0.06em] text-[#ffffff]"
                    >
                      {idx + 1}. {item.label}
                    </label>
                    <span
                      className={`font-mono-tabular text-base font-bold ${
                        isPriority ? 'text-[#ee1f66]' : 'text-[#ffffff]'
                      }`}
                    >
                      {val.toFixed(1)}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#ffffff]/60">{item.cue}</p>
                  <input
                    id={`mov-${item.key}`}
                    type="range"
                    min={1}
                    max={10}
                    step={0.5}
                    value={val}
                    onChange={(e) => updateMovement(item.key, Number(e.target.value))}
                    className="slider-slate mt-3 h-2 w-full cursor-pointer rounded-lg bg-[#333333]"
                  />
                  <div className="mt-1 flex justify-between font-mono-tabular text-[10px] text-[#ffffff]/45">
                    <span>1.0</span>
                    <span>5.5</span>
                    <span>7.5 (Standar)</span>
                    <span>10.0</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== SUB-TAB E: CARDIO & STRES ==================== */}
      {subTab === 'cardio' && (
        <div className="space-y-5">
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
            <div className="flex flex-col justify-between gap-3 border-b border-[#333333] pb-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                  <span className="text-[#ee1f66]">E1.</span> TES DELTA KELELAHAN (FATIGUE SHIFT)
                </h2>
                <p className="mt-1 text-xs text-[#ffffff]/65">
                  Rumus otomatis: ((Performa Lelah − Performa Segar) / Performa Segar) × 100%
                </p>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/60">
                  FATIGUE DELTA
                </div>
                <div className="font-mono-tabular text-2xl font-bold text-[#ee1f66]">
                  {analytics.fatigueDeltaPct >= 0 ? '+' : ''}
                  {analytics.fatigueDeltaPct.toFixed(1)}%
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="cardio-fresh" className="font-bold text-[#ffffff]">
                    Performa Saat SEGAR / HR &lt;140 (1–10)
                  </label>
                  <span className="font-mono-tabular text-base font-bold text-[#ffffff]">
                    {report.cardio.freshPerformance.toFixed(1)}
                  </span>
                </div>
                <input
                  id="cardio-fresh"
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={report.cardio.freshPerformance}
                  onChange={(e) =>
                    onUpdateReport((prev) => ({
                      ...prev,
                      updatedAt: new Date().toISOString(),
                      cardio: { ...prev.cardio, freshPerformance: Number(e.target.value) }
                    }))
                  }
                  className="slider-ao h-2.5 w-full cursor-pointer rounded-lg bg-[#333333]"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <label htmlFor="cardio-fatigued" className="font-bold text-[#ee1f66]">
                    Performa Saat LELAH &amp; STRES TINGGI (1–10)
                  </label>
                  <span className="font-mono-tabular text-base font-bold text-[#ee1f66]">
                    {report.cardio.fatiguedPerformance.toFixed(1)}
                  </span>
                </div>
                <input
                  id="cardio-fatigued"
                  type="range"
                  min={1}
                  max={10}
                  step={0.5}
                  value={report.cardio.fatiguedPerformance}
                  onChange={(e) =>
                    onUpdateReport((prev) => ({
                      ...prev,
                      updatedAt: new Date().toISOString(),
                      cardio: { ...prev.cardio, fatiguedPerformance: Number(e.target.value) }
                    }))
                  }
                  className="slider-aka h-2.5 w-full cursor-pointer rounded-lg bg-[#333333]"
                />
              </div>
            </div>

            {analytics.isSecondWind && (
              <div className="mt-4 rounded-[15px] border border-[#ee1f66] bg-[#29292a] p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-[#ee1f66]">
                  <Flame className="h-4 w-4" />
                  <span>BANGKIT SAAT LELAH / SECOND WIND TERDETEKSI</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#ffffff]/85">
                  <strong className="text-[#ffffff]">Rekomendasi Wajib — High-Intensity Priming Warm-up:</strong>{' '}
                  Lakukan pemanasan intens selama 10–12 menit sebelum bertanding (pad-work cepat + explosive entry hingga HR 155–165 bpm) agar sistem saraf menyala sejak detik pertama.
                </p>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff]">
                <span className="text-[#ee1f66]">E2.</span> DAYA TAHAN &amp; KETAHANAN MENTAL
              </h3>
              <div className="mt-4 space-y-4">
                {CARDIO_SLIDER_META.map((item, idx) => {
                  const val = report.cardio.sliders[item.key];
                  return (
                    <div key={item.key}>
                      <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                        <label htmlFor={`cs-${item.key}`} className="font-semibold text-[#ffffff]">
                          {idx + 1}. {item.label}
                        </label>
                        <span
                          className={`font-mono-tabular font-bold ${
                            val < 7.5 ? 'text-[#ee1f66]' : 'text-[#ffffff]'
                          }`}
                        >
                          {val.toFixed(1)} / 10
                        </span>
                      </div>
                      <p className="mb-1.5 text-[11px] text-[#ffffff]/60">{item.cue}</p>
                      <input
                        id={`cs-${item.key}`}
                        type="range"
                        min={1}
                        max={10}
                        step={0.5}
                        value={val}
                        onChange={(e) => updateCardioSlider(item.key, Number(e.target.value))}
                        className="slider-slate h-2 w-full cursor-pointer rounded-lg bg-[#333333]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-6">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff]">
                <span className="text-[#ee1f66]">E3.</span> PROFIL STRES &amp; PEMICU PSIKOFISIOLOGIS
              </h3>
              <fieldset className="mt-3 space-y-2.5">
                <legend className="sr-only">Pilih Klasifikasi Profil Stres</legend>
                {STRESS_PROFILES.map((sp) => {
                  const checked = report.cardio.stressProfile === sp.value;
                  return (
                    <label
                      key={sp.value}
                      className={`flex cursor-pointer items-start gap-3 rounded-[15px] border p-3.5 transition-colors ${
                        checked
                          ? 'border-[#ee1f66] bg-[#29292a]'
                          : 'border-[#333333] bg-[#000000] hover:border-[#ffffff]/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="stressProfile"
                        value={sp.value}
                        checked={checked}
                        onChange={() =>
                          onUpdateReport((prev) => ({
                            ...prev,
                            updatedAt: new Date().toISOString(),
                            cardio: { ...prev.cardio, stressProfile: sp.value as StressProfileType }
                          }))
                        }
                        className="mt-0.5 h-4 w-4 accent-[#ee1f66]"
                      />
                      <div>
                        <div className="text-xs font-bold text-[#ffffff]">{sp.label}</div>
                        <div className="mt-0.5 text-[11px] text-[#ffffff]/65">{sp.summary}</div>
                      </div>
                    </label>
                  );
                })}
              </fieldset>

              <div className="mt-4">
                <label htmlFor="stress-notes" className="block text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  Catatan Pemicu Psikofisiologis Spesifik Atlet
                </label>
                <textarea
                  id="stress-notes"
                  rows={3}
                  value={report.cardio.stressNotes}
                  onChange={(e) =>
                    onUpdateReport((prev) => ({
                      ...prev,
                      updatedAt: new Date().toISOString(),
                      cardio: { ...prev.cardio, stressNotes: e.target.value }
                    }))
                  }
                  placeholder="cth. Respons HR di call-room, pola napas saat tertinggal poin, atau trigger mental spesifik..."
                  className="mt-1.5 w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
