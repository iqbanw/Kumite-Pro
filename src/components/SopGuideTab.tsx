import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  ClipboardList,
  Flag,
  Flame,
  Move,
  Pause,
  Play,
  RotateCcw,
  Swords,
  Timer,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { AthleteReport } from '../types/kumite';
import { PHYSICAL_TEST_META, TECHNIQUE_RUBRIC_BANDS } from '../data/sopData';
import { calculateDropOffPct, getScoreCategory, scorePhysicalTest } from '../utils/scoring';

type SopSectionId = 'timer' | 'fisik' | 'teknik' | 'tatami' | 'stres';
type TimerMode = 'stopwatch' | 'countdown';

interface SopGuideTabProps {
  activeReport: AthleteReport;
  onApplyDropOffToReport: (dropOffPct: number) => void;
}

const SOP_TABS: {
  id: SopSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'timer', label: '1. TIMER DOJO & KALKULATOR', icon: Timer },
  { id: 'fisik', label: '2. SOP 8 TES FISIK', icon: ClipboardList },
  { id: 'teknik', label: '3. RUBRIK TEKNIK', icon: Swords },
  { id: 'tatami', label: '4. TATAMI & KONTROL', icon: Move },
  { id: 'stres', label: '5. PROTOKOL STRES', icon: Flame }
];

function formatMs(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSeconds = Math.floor(clamped / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centis = Math.floor((clamped % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function playBeepTone(freq = 880, durationSec = 0.25) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
  } catch {
    // Ignore audio context autoplay errors silently
  }
}

export const SopGuideTab: React.FC<SopGuideTabProps> = ({
  activeReport,
  onApplyDropOffToReport
}) => {
  const [section, setSection] = useState<SopSectionId>('timer');

  // Dojo Stopwatch / Countdown state
  const [timerMode, setTimerMode] = useState<TimerMode>('countdown');
  const [presetMs, setPresetMs] = useState<number>(30_000);
  const [displayMs, setDisplayMs] = useState<number>(30_000);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [laps, setLaps] = useState<string[]>([]);
  const lastTickRef = useRef<number | null>(null);
  const beepedAtoshiRef = useRef<boolean>(false);

  // Drop-off Calculator state
  const [first10Punches, setFirst10Punches] = useState<string>('25');
  const [last10Punches, setLast10Punches] = useState<string>('21');
  const [appliedNotice, setAppliedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (!isRunning) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = now - (lastTickRef.current ?? now);
      lastTickRef.current = now;

      setDisplayMs((prev) => {
        if (timerMode === 'stopwatch') {
          return prev + delta;
        }
        const next = Math.max(0, prev - delta);
        if (presetMs >= 60_000 && next <= 15_000 && next > 0 && !beepedAtoshiRef.current) {
          beepedAtoshiRef.current = true;
          if (soundEnabled) playBeepTone(660, 0.2);
        }
        if (next === 0) {
          setIsRunning(false);
          if (soundEnabled) playBeepTone(1040, 0.45);
        }
        return next;
      });
    }, 33);

    return () => window.clearInterval(intervalId);
  }, [isRunning, timerMode, presetMs, soundEnabled]);

  const selectPreset = (mode: TimerMode, durationMs: number) => {
    setIsRunning(false);
    setTimerMode(mode);
    setPresetMs(durationMs);
    setDisplayMs(mode === 'stopwatch' ? 0 : durationMs);
    setLaps([]);
    beepedAtoshiRef.current = false;
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setDisplayMs(timerMode === 'stopwatch' ? 0 : presetMs);
    setLaps([]);
    beepedAtoshiRef.current = false;
  };

  const handleRecordLap = () => {
    setLaps((prev) => [`#${prev.length + 1} — ${formatMs(displayMs)}`, ...prev].slice(0, 6));
  };

  const firstNum = Number(first10Punches);
  const lastNum = Number(last10Punches);
  const computedDropOff =
    first10Punches.trim() !== '' && last10Punches.trim() !== ''
      ? calculateDropOffPct(firstNum, lastNum)
      : null;
  const computedDropScore = scorePhysicalTest(
    'fatigueDropOff',
    computedDropOff,
    activeReport.profile.gender
  );
  const computedDropCategory = getScoreCategory(computedDropScore);

  const isAtoshiZone =
    timerMode === 'countdown' && presetMs >= 60_000 && displayMs <= 15_000 && displayMs > 0;

  return (
    <div className="space-y-5">
      {/* Sub-navigation */}
      <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-3.5">
        <div
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0"
          role="tablist"
          aria-label="Panduan Tes dan SOP Pelatih"
        >
          {SOP_TABS.map((t) => {
            const Icon = t.icon;
            const active = section === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(t.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-[10px] border px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                    : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff] hover:bg-[#29292a]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== 1. WIDGET DOJO TIMER & DROP-OFF CALCULATOR ==================== */}
      {section === 'timer' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Dojo Stopwatch / Countdown Instrument */}
          <div className="overflow-hidden rounded-[15px] border border-[#ffffff] bg-[#000000] lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#333333] bg-[#29292a] px-5 py-4">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#ffffff]">
                  <span className="text-[#ee1f66]">STOPWATCH</span> &amp; COUNTDOWN TIMER DOJO
                </h2>
                <p className="mt-0.5 text-xs text-[#ffffff]/65">
                  Preset cepat untuk Tes Drop-off 30s, Simulasi Kumite 3 Menit, dan Sprint/Agility
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                aria-label={soundEnabled ? 'Matikan bunyi alarm timer' : 'Nyalakan bunyi alarm timer'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ee1f66] hover:text-[#ee1f66]"
              >
                {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
            </div>

            <div className="p-5">
              {/* Preset Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => selectPreset('countdown', 30_000)}
                  className={`min-h-[36px] rounded-[10px] border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    timerMode === 'countdown' && presetMs === 30_000
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                  }`}
                >
                  30 DETIK (DROP-OFF)
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset('countdown', 180_000)}
                  className={`min-h-[36px] rounded-[10px] border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    timerMode === 'countdown' && presetMs === 180_000
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                  }`}
                >
                  3 MENIT (KUMITE)
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset('countdown', 90_000)}
                  className={`min-h-[36px] rounded-[10px] border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    timerMode === 'countdown' && presetMs === 90_000
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                  }`}
                >
                  90 DETIK (PRE-FATIGUE)
                </button>
                <button
                  type="button"
                  onClick={() => selectPreset('stopwatch', 0)}
                  className={`min-h-[36px] rounded-[10px] border px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] transition-colors ${
                    timerMode === 'stopwatch'
                      ? 'border-[#ee1f66] bg-[#ee1f66] text-[#ffffff]'
                      : 'border-[#ffffff]/50 bg-[#000000] text-[#ffffff] hover:border-[#ffffff]'
                  }`}
                >
                  STOPWATCH BEBAS
                </button>
              </div>

              {/* Segmented Readout Display */}
              <div
                className={`mt-5 rounded-[15px] border px-4 py-8 text-center transition-colors ${
                  isAtoshiZone || (displayMs === 0 && timerMode === 'countdown')
                    ? 'border-[#ee1f66] bg-[#29292a]'
                    : 'border-[#ffffff] bg-[#000000]'
                }`}
              >
                <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ffffff]/65">
                  {timerMode === 'stopwatch'
                    ? 'MODE STOPWATCH (MAJU)'
                    : isAtoshiZone
                    ? 'ATOSHI BARAKU — 15 DETIK TERAKHIR'
                    : displayMs === 0
                    ? 'WAKTU HABIS (YAME)'
                    : `COUNTDOWN (${presetMs / 1000} DETIK)`}
                </div>
                <div
                  data-testid="dojo-timer-display"
                  className={`mt-2 font-mono-tabular text-5xl font-bold tracking-[0.08em] sm:text-6xl ${
                    isAtoshiZone ? 'text-[#ee1f66]' : 'text-[#ffffff]'
                  }`}
                >
                  {formatMs(displayMs)}
                </div>
                {timerMode === 'countdown' && presetMs === 30_000 && (
                  <div className="mt-2.5 text-xs text-[#ffffff]/70">
                    {displayMs > 20_000
                      ? 'Zona Hitung: 10 Detik Awal (0–10s)'
                      : displayMs > 10_000
                      ? 'Zona Transisi Tengah (10–20s)'
                      : displayMs > 0
                      ? 'Zona Hitung: 10 Detik Akhir (20–30s)'
                      : 'Masukkan hasil hitungan pukulan ke kalkulator di samping.'}
                  </div>
                )}
              </div>

              {/* Timer Controls */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (timerMode === 'countdown' && displayMs === 0) {
                      setDisplayMs(presetMs);
                      beepedAtoshiRef.current = false;
                    }
                    setIsRunning((r) => !r);
                  }}
                  className="inline-flex min-h-[44px] min-w-[140px] items-center justify-center gap-2 rounded-[10px] bg-[#ee1f66] px-5 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85"
                >
                  {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  <span>{isRunning ? 'JEDA' : 'MULAI'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleResetTimer}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#29292a]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>RESET</span>
                </button>

                <button
                  type="button"
                  onClick={handleRecordLap}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-4 py-2.5 text-xs font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:border-[#ffffff] hover:bg-[#29292a]"
                >
                  <Flag className="h-4 w-4 text-[#ee1f66]" />
                  <span>CATAT SPLIT</span>
                </button>
              </div>

              {laps.length > 0 && (
                <div className="mt-4 border-t border-[#333333] pt-3">
                  <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/60">
                    CATATAN SPLIT WAKTU:
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2 font-mono-tabular text-xs text-[#ffffff]">
                    {laps.map((lap, idx) => (
                      <span
                        key={idx}
                        className="rounded-[8px] border border-[#333333] bg-[#29292a] px-2.5 py-1"
                      >
                        {lap}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 30-Sec Drop-off Calculator */}
          <div className="rounded-[15px] border border-[#ffffff] bg-[#29292a] p-5 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Calculator className="h-5 w-5 text-[#ee1f66]" />
              <h2 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff]">
                KALKULATOR 30-SEC FATIGUE DROP-OFF
              </h2>
            </div>
            <p className="mt-1.5 text-xs text-[#ffffff]/65">
              Hitung persentase penurunan jumlah pukulan antara 10 detik awal (0–10s) vs 10 detik akhir (20–30s).
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="calc-first-10" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Jumlah Pukulan Sah — 10 Detik Awal (0–10s)
                </label>
                <input
                  id="calc-first-10"
                  type="number"
                  min={1}
                  value={first10Punches}
                  onChange={(e) => {
                    setFirst10Punches(e.target.value);
                    setAppliedNotice(false);
                  }}
                  className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 font-mono-tabular text-base font-bold text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="calc-last-10" className="block text-[11px] font-bold uppercase text-[#ffffff]">
                  Jumlah Pukulan Sah — 10 Detik Akhir (20–30s)
                </label>
                <input
                  id="calc-last-10"
                  type="number"
                  min={0}
                  value={last10Punches}
                  onChange={(e) => {
                    setLast10Punches(e.target.value);
                    setAppliedNotice(false);
                  }}
                  className="mt-1.5 min-h-[42px] w-full rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-2 font-mono-tabular text-base font-bold text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                />
              </div>

              <div className="rounded-[15px] border border-[#ffffff]/70 bg-[#000000] p-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-bold uppercase text-[#ffffff]/70">
                    HASIL FATIGUE DROP-OFF
                  </span>
                  <span
                    data-testid="dropoff-calc-result"
                    className="font-mono-tabular text-2xl font-bold text-[#ee1f66]"
                  >
                    {computedDropOff !== null ? `${computedDropOff.toFixed(1)}%` : '—'}
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between border-t border-[#333333] pt-2.5 text-xs">
                  <span className="text-[#ffffff]/60">Auto-Skor Norma (34% – 6%)</span>
                  <span className="font-mono-tabular font-bold text-[#ffffff]">
                    {computedDropScore !== null
                      ? `${computedDropScore.toFixed(1)} / 100 (${computedDropCategory})`
                      : '—'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={computedDropOff === null}
                onClick={() => {
                  if (computedDropOff !== null) {
                    onApplyDropOffToReport(computedDropOff);
                    setAppliedNotice(true);
                  }
                }}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#ee1f66] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>SIMPAN KE RAPOT {activeReport.profile.name}</span>
              </button>

              {appliedNotice && (
                <p className="text-center text-xs font-bold text-[#ee1f66]">
                  Nilai Drop-off ({computedDropOff?.toFixed(1)}%) berhasil disimpan ke rapot{' '}
                  {activeReport.profile.name}.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. SOP 8 ITEM TES FISIK & NORMA ==================== */}
      {section === 'fisik' && (
        <div className="space-y-5">
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
              <span className="text-[#ee1f66]">URUTAN BAKU</span> 8 TES FISIK KUMITE (NON-FATIGUING → FATIGUING)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[#ffffff]/70">
              Urutan ini wajib ditaati agar kelelahan laktat dari tes aerobik/anaerobik tidak merusak akurasi tes reaksi visual dan daya ledak saraf (CNS). Berikan jeda istirahat minimal 3–5 menit antar pos.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#333333] text-[10px] uppercase tracking-[0.08em] text-[#ffffff]/60">
                    <th className="px-3 py-2.5 font-bold">Urutan</th>
                    <th className="px-3 py-2.5 font-bold">Item Tes</th>
                    <th className="px-3 py-2.5 text-right font-bold">Norma Putra (Dasar – Elit)</th>
                    <th className="px-3 py-2.5 text-right font-bold">Norma Putri (Dasar – Elit)</th>
                    <th className="px-3 py-2.5 font-bold">Arah Skor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333]">
                  {PHYSICAL_TEST_META.map((m) => (
                    <tr key={m.key} className="hover:bg-[#29292a]/60">
                      <td className="px-3 py-2.5 font-mono-tabular font-bold text-[#ee1f66]">
                        #{m.order}
                      </td>
                      <td className="px-3 py-2.5 font-bold text-[#ffffff]">{m.label}</td>
                      <td className="px-3 py-2.5 text-right font-mono-tabular text-[#ffffff]/80">
                        {m.norms.Putra[0]} – {m.norms.Putra[1]} {m.unit}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-tabular text-[#ffffff]/80">
                        {m.norms.Putri[0]} – {m.norms.Putri[1]} {m.unit}
                      </td>
                      <td className="px-3 py-2.5 text-[#ffffff]/70">
                        {m.higherIsBetter ? 'Makin Besar Makin Baik' : 'Makin Kecil Makin Baik'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {PHYSICAL_TEST_META.map((m) => (
              <article
                key={m.key}
                className="rounded-[15px] border border-[#ffffff]/70 bg-[#29292a] p-5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                    {m.order}. {m.label} ({m.unit})
                  </h3>
                  <span className="font-mono-tabular text-[11px] font-bold text-[#ee1f66]">
                    {m.higherIsBetter ? '↑ TINGGI = ELIT' : '↓ RENDAH = ELIT'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-[#ffffff]/75">{m.description}</p>
                <div className="mt-3 text-xs">
                  <strong className="text-[#ffffff]">Alat:</strong>{' '}
                  <span className="text-[#ffffff]/75">{m.equipment}</span>
                </div>
                <ol className="mt-2.5 list-decimal space-y-1 pl-4 text-xs leading-relaxed text-[#ffffff]/80">
                  {m.protocol.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
                <div className="mt-3 border-t border-[#333333] pt-2.5 text-[11px] text-[#ffffff]/65">
                  <strong className="text-[#ee1f66]">Kaitan Biomekanika:</strong> {m.biomechanicsLink}
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* ==================== 3. RUBRIK PENILAIAN TEKNIK KUMITE ==================== */}
      {section === 'teknik' && (
        <div className="space-y-5">
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
              <span className="text-[#ee1f66]">PROTOKOL</span> PENGUJIAN TEKNIK 3 TAHAP
            </h2>
            <p className="mt-1.5 text-xs text-[#ffffff]/70">
              Setiap dari 10 teknik wajib dinilai terpisah pada Dominant Stance dan Weak Stance. Gap asimetri &gt;15% menunjukkan lawan dapat memprediksi sudut serang atlet.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ee1f66]">
                  TAHAP 1 — TARGET PAD / MITT
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#ffffff]/80">
                  Uji 5 repetisi eksplosif per stance pada target statis. Cek kemurnian mekanika dasar: kecepatan snap, rotasi pinggul, jangkauan protraksi bahu, dan kime tanpa tekanan lawan.
                </p>
              </div>
              <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  TAHAP 2 — PARTNER DRILL REAKTIF
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#ffffff]/80">
                  Partner memberi celah acak (buka guard / maju langkah). Evaluasi kontrol jarak (maai), kontrol kontak skin-touch pada target Jodan, serta kecepatan tarik hikite dan guard recovery.
                </p>
              </div>
              <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                  TAHAP 3 — VIDEO SPARRING 60FPS
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#ffffff]/80">
                  Rekam ronde uji tanding pada 60fps lalu putar frame-by-frame. Deteksi tanda telegraphing tersembunyi (bahu terangkat, tumit turun, atau kepala mundur sebelum menendang).
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-5">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ee1f66]">
                CHECKLIST AUDIT VIDEO 60FPS
              </h3>
              <ul className="mt-3 space-y-3 text-xs leading-relaxed text-[#ffffff]/80">
                <li>
                  <strong className="text-[#ffffff]">Anti-Telegraphing Tangan:</strong> Tangan depan langsung meluncur lurus ke target tanpa menarik siku ke belakang atau mengangkat bahu terlebih dahulu.
                </li>
                <li>
                  <strong className="text-[#ffffff]">Anti-Telegraphing Tendangan:</strong> Lutut naik vertikal cepat (chamber) sementara bahu dan kepala tetap stabil — tidak langsung rebah ke belakang.
                </li>
                <li>
                  <strong className="text-[#ffffff]">Kime &amp; Skin-Touch Control:</strong> Kontraksi maksimal tepat di titik kontak dengan pengereman eksentrik bersih (bebas C1) dan suara kiai sinkron.
                </li>
                <li>
                  <strong className="text-[#ffffff]">Hikite &amp; Guard Recovery:</strong> Tangan tarik kembali rapat ke posisi guard dalam &lt;0.25 detik sambil tubuh segera keluar jarak counter.
                </li>
              </ul>
            </div>

            <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-7">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff]">
                DEFINISI SKALA SKOR RUBRIK TEKNIK (1.0 – 10.0)
              </h3>
              <div className="mt-3 space-y-3">
                {TECHNIQUE_RUBRIC_BANDS.map((band) => (
                  <div
                    key={band.range}
                    className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-tabular text-xs font-bold text-[#ffffff]">
                        SKOR {band.range}
                      </span>
                      <span className="rounded-[8px] border border-[#ee1f66] bg-[#000000] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ee1f66]">
                        {band.label}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">{band.criteria}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 4. TATAMI & GAME CONTROL ==================== */}
      {section === 'tatami' && (
        <div className="space-y-5 rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
              <span className="text-[#ee1f66]">INDIKATOR</span> OBSERVASI TATAMI &amp; GAME CONTROL
            </h2>
            <p className="mt-1.5 text-xs text-[#ffffff]/70">
              Gunakan 3 tolok ukur objektif berikut saat mengamati uji tanding 3 menit agar penilaian konsisten antar pelatih.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#ee1f66]">
                1. DOMINASI ZONA TENGAH VS PINGGIR
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Hitung estimasi persentase waktu atlet menguasai area 4×4m tengah tatami. Atlet skor 8.5+ memegang kontrol tengah &gt;65% waktu laga, memotong sudut (cutting angles), dan tidak terdesak mundur ke garis Jogai.
              </p>
            </div>

            <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                2. EVALUASI 0.5 DETIK PASCA-SERANG
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Amati tepat 0.5 detik setelah pukulan/tendangan mendarat. Apakah kaki depan segera mendorong tubuh mundur/lateral keluar jarak aman (indikator Hip Abductors), atau atlet berhenti di dalam maai?
              </p>
            </div>

            <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
              <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                3. FEINTING &amp; PENJUALAN POIN
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Catat rasio keberhasilan tipuan (feint/baiting) yang memancing reaksi lawan (&ge;50% berhasil = skor &ge;8.0) serta arah sudut serangan &amp; zanshin ke pandangan minimal 3 dari 4 juri sudut.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 5. PROTOKOL SIMULASI STRES TINGGI ==================== */}
      {section === 'stres' && (
        <div className="space-y-5 rounded-[15px] border border-[#ffffff] bg-[#000000] p-5">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#ffffff]">
              <span className="text-[#ee1f66]">PROTOKOL 4 LANGKAH:</span> SIMULASI STRES &amp; SECOND WIND
            </h2>
            <p className="mt-1.5 text-xs text-[#ffffff]/70">
              Protokol ini digunakan untuk mengisi Modul E (Fatigue-Performance Shift) dan membedakan atlet tipe Diesel / Second Wind dari tipe Front Runner secara objektif di dojo.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                LANGKAH 1 — BASELINE SEGAR (90 DETIK)
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Setelah pemanasan ringan (HR dijaga &lt;140 bpm), atlet menjalani sparring/drill reaktif terkontrol selama 90 detik melawan partner setara. Pelatih memberi skor <strong className="text-[#ffffff]">Performa Saat SEGAR (1–10)</strong>.
              </p>
            </div>

            <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                LANGKAH 2 — PRE-FATIGUE CIRCUIT (90 DETIK)
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Tanpa jeda panjang, atlet langsung menjalani sirkuit kumite berintensitas maksimal 90 detik hingga denyut jantung menembus &gt;85% HRmax dan laktat mulai terasa berat.
              </p>
            </div>

            <div className="rounded-[15px] border border-[#ee1f66] bg-[#29292a] p-4">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ee1f66]">
                LANGKAH 3 — 2 MENIT HIGH-STRESS BOUT
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Hanya 20 detik setelah sirkuit, masukkan <strong className="text-[#ffffff]">partner baru yang 100% segar</strong>. Tetapkan skenario tertinggal 0–2, 45 detik terakhir dengan teriakan skor &amp; peluit Atoshi Baraku. Nilai <strong className="text-[#ffffff]">Performa Saat LELAH (1–10)</strong>.
              </p>
            </div>

            <div className="rounded-[15px] border border-[#333333] bg-[#29292a] p-4">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff]">
                LANGKAH 4 — FATIGUE DELTA &amp; AKSI
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80">
                Hitung <code className="text-[#ee1f66]">((Lelah − Segar) / Segar) × 100%</code>. Jika <strong className="text-[#ffffff]">Delta &ge; 0%</strong>, atlet bertipe <strong className="text-[#ee1f66]">Second Wind</strong> — wajib terapkan <em>High-Intensity Priming Warm-up (10–12 menit)</em> sebelum naik tatami.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
