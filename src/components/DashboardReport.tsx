import React, { useMemo, useRef, useState } from 'react';
import { useReactToPrint } from 'react-to-print';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardEdit,
  Flame,
  Loader2,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import type { AthleteAnalytics, AthleteReport, GamePlanResult } from '../types/kumite';
import { MOVEMENT_META, STRESS_PROFILES, TECHNIQUE_META } from '../data/sopData';
import { generateDeterministicGamePlan } from '../utils/scoring';
import { formatRecordLabel } from '../utils/athleteDb';

interface DashboardReportProps {
  report: AthleteReport;
  analytics: AthleteAnalytics;
  canDelete: boolean;
  onSaveGamePlan: (plan: GamePlanResult) => void;
  onDeleteReport: () => void;
  onGoToInput: () => void;
}

function isValidGamePlan(plan: GamePlanResult | null | undefined): plan is GamePlanResult {
  return Boolean(
    plan &&
      typeof plan.summary === 'string' &&
      plan.summary.trim().length > 0 &&
      Array.isArray(plan.taper7Days) &&
      plan.taper7Days.length > 0 &&
      Array.isArray(plan.matchTactics) &&
      plan.matchTactics.length > 0
  );
}

export const DashboardReport: React.FC<DashboardReportProps> = ({
  report,
  analytics,
  canDelete,
  onSaveGamePlan,
  onDeleteReport,
  onGoToInput
}) => {
  const printRef = useRef<HTMLDivElement | null>(null);
  const gamePlanRef = useRef<HTMLElement | null>(null);
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planNotice, setPlanNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const safeFileName = `Rapot-Kumite-${report.profile.name.replace(/\s+/g, '-')}-${report.profile.testDate}`;

  const handlePrintPdf = useReactToPrint({
    contentRef: printRef,
    documentTitle: safeFileName,
    pageStyle: `
      @page { size: A4 portrait; margin: 10mm; }
      @media print {
        body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; background: #ffffff !important; color: #000000 !important; }
      }
    `
  });

  const automaticBaselinePlan = useMemo(
    () => generateDeterministicGamePlan(report, analytics),
    [report, analytics]
  );

  const activePlan = isValidGamePlan(report.savedGamePlan)
    ? report.savedGamePlan
    : automaticBaselinePlan;
  const isAiPlan = isValidGamePlan(report.savedGamePlan) && report.savedGamePlan.source === 'gemini';

  const handleGenerateGamePlan = async (shouldScroll = false) => {
    setIsGeneratingPlan(true);
    setPlanNotice(null);

    if (shouldScroll) {
      gamePlanRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 45000);

    try {
      const response = await fetch('/api/gameplan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ report, analytics }),
        signal: controller.signal
      });

      if (!response.ok) {
        throw new Error(`Status ${response.status}`);
      }

      const data = (await response.json()) as GamePlanResult;
      if (!isValidGamePlan(data)) {
        throw new Error('Respons Game Plan kosong');
      }

      onSaveGamePlan(data);
      setPlanNotice('Game Plan berhasil diperbarui oleh AI Coach.');
    } catch {
      const fallbackPlan = generateDeterministicGamePlan(report, analytics);
      onSaveGamePlan(fallbackPlan);
      setPlanNotice(
        'Mode sport science lokal aktif — Game Plan disusun otomatis dari metrik atlet.'
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsGeneratingPlan(false);
    }
  };

  const radarData = [
    { pillar: 'Fisik', nilai: analytics.physicalAvg ?? 0, fullMark: 100 },
    { pillar: 'Dominan', nilai: analytics.dominantScore100, fullMark: 100 },
    { pillar: 'Weak Stance', nilai: analytics.weakScore100, fullMark: 100 },
    { pillar: 'Tatami', nilai: analytics.movementScore100, fullMark: 100 },
    { pillar: 'Cardio & Stres', nilai: analytics.cardioScore100, fullMark: 100 }
  ];

  const techniqueBarData = TECHNIQUE_META.map((t) => ({
    name: t.shortLabel,
    Dominan: report.techniques[t.key].dominant,
    Weak: report.techniques[t.key].weak
  }));

  const stressMeta = STRESS_PROFILES.find((s) => s.value === report.cardio.stressProfile);

  const gaugeRadius = 42;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeOffset =
    gaugeCircumference -
    (Math.min(100, Math.max(0, analytics.readinessIndex)) / 100) * gaugeCircumference;

  const readinessColor =
    analytics.readinessStatus === 'SIAP TEMPUR' ? '#ffffff' : '#ee1f66';

  const phaseTag =
    report.profile.phase === 'Pra-Pertandingan' ? 'PRA-PERTANDINGAN' : 'EVALUASI PERTANDINGAN';

  const canonicalLabel =
    report.recordLabel ||
    formatRecordLabel(report.profile.phase, report.profile.targetEvent, report.profile.name);

  const categoryColorClass = (cat: string) => {
    switch (cat) {
      case 'Elit':
        return 'text-[#ffffff] font-bold print:text-black';
      case 'Baik':
        return 'text-[#ffffff]/85 font-semibold print:text-black';
      case 'Cukup':
        return 'text-[#ffffff]/70 print:text-black';
      case 'Prioritas':
        return 'text-[#ee1f66] font-bold';
      default:
        return 'text-[#ffffff]/40 print:text-black/50';
    }
  };

  return (
    <div className="space-y-5">
      {/* Interactive Toolbar (Hidden in Print / PDF) */}
      <div className="no-print flex flex-col gap-3 rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="min-w-0">
          <h1 className="text-base font-bold uppercase tracking-[0.16em] text-[#ffffff]">
            <span className="text-[#ee1f66]">RAPOT</span> ANALISIS &amp; KESIAPAN ATLET
          </h1>
          <p className="mt-1 text-xs text-[#ffffff]/65">
            Format siap cetak A4 Portrait · Navigasi &amp; tombol otomatis disembunyikan saat ekspor PDF
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoToInput}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#29292a] whitespace-nowrap"
          >
            <ClipboardEdit className="h-4 w-4" />
            <span>EDIT DATA</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateGamePlan(true)}
            disabled={isGeneratingPlan}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 disabled:opacity-60 whitespace-nowrap"
          >
            {isGeneratingPlan ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Bot className="h-4 w-4" />
            )}
            <span>{isGeneratingPlan ? 'MENYUSUN GAME PLAN...' : 'GENERATE GAME PLAN AI'}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePrintPdf()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#29292a] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#333333] whitespace-nowrap"
          >
            <Printer className="h-4 w-4 text-[#ee1f66]" />
            <span>CETAK / PDF (A4)</span>
          </button>

          {canDelete &&
            (confirmDelete ? (
              <div className="flex items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#29292a] px-3 py-1">
                <span className="text-[11px] font-bold text-[#ffffff]">HAPUS?</span>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    onDeleteReport();
                  }}
                  className="rounded-[8px] bg-[#ee1f66] px-2.5 py-0.5 text-[11px] font-bold text-[#ffffff]"
                >
                  YA
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-[8px] border border-[#ffffff]/60 bg-[#000000] px-2.5 py-0.5 text-[11px] font-bold text-[#ffffff]"
                >
                  BATAL
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                aria-label={`Hapus rapot ${report.profile.name}`}
                className="inline-flex min-h-[38px] items-center justify-center rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-2.5 py-1.5 text-[#ffffff] transition-colors hover:border-[#ee1f66] hover:text-[#ee1f66]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            ))}
        </div>
      </div>

      {planNotice && (
        <div className="no-print flex items-center gap-2 rounded-[10px] border border-[#ee1f66] bg-[#29292a] px-4 py-2.5 text-xs font-semibold text-[#ffffff]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#ee1f66]" />
          <span>{planNotice}</span>
        </div>
      )}

      {/* ==================== PRINTABLE A4 REPORT CONTAINER ==================== */}
      <div
        ref={printRef}
        className="print-container space-y-5 bg-[#000000] text-[#ffffff] print:space-y-3.5 print:bg-white print:text-black"
      >
        {/* 1. KUMITE PRO ATHLETE HEADER BANNER */}
        <section className="print-break-avoid overflow-hidden rounded-[15px] border border-[#ffffff] bg-[#29292a] text-[#ffffff] print:rounded-lg print:border-black print:bg-white print:text-black">
          <div className="h-[3px] w-full bg-[#ee1f66]" />
          <div className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center print:flex-row print:p-4">
            <div className="min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[#ffffff]/75 print:text-black/75">
                <span className="text-[#ee1f66]">KUMITE PRO</span>
                <span aria-hidden="true">//</span>
                <span className="text-[#ffffff] print:text-black">{phaseTag}</span>
                <span aria-hidden="true">//</span>
                <span className="font-mono-tabular">{report.profile.testDate || '-'}</span>
              </div>

              <h2 className="text-2xl font-bold uppercase tracking-[0.12em] text-[#ffffff] sm:text-3xl print:text-2xl print:text-black">
                {report.profile.name || 'Nama Atlet Belum Diisi'}
              </h2>

              <div className="inline-block rounded-[8px] border border-[#ee1f66] bg-[#000000] px-2.5 py-0.5 font-mono-tabular text-[11px] font-bold text-[#ee1f66] print:border-black print:bg-white print:text-black">
                {canonicalLabel}
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#ffffff]/80 print:text-black/80">
                <span className="font-bold text-[#ffffff] print:text-black">
                  {report.profile.weightClass}
                </span>
                <span aria-hidden="true">/</span>
                <span>{report.profile.gender}</span>
                <span aria-hidden="true">/</span>
                <span>Dominan: {report.profile.dominantStance}</span>
                {(report.profile.heightCm || report.profile.weightKg) && (
                  <>
                    <span aria-hidden="true">/</span>
                    <span className="font-mono-tabular">
                      {report.profile.heightCm ? `${report.profile.heightCm} cm` : '-'} ·{' '}
                      {report.profile.weightKg ? `${report.profile.weightKg} kg` : '-'}
                    </span>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-[#ffffff]/70 print:text-black/70">
                <span>
                  Event Target:{' '}
                  <strong className="text-[#ffffff] print:text-black">
                    {report.profile.targetEvent || '-'}
                  </strong>
                </span>
                <span>
                  Pelatih:{' '}
                  <strong className="text-[#ffffff] print:text-black">
                    {report.profile.coachName || '-'}
                  </strong>
                </span>
              </div>
            </div>

            {/* Readiness Index Circular Gauge */}
            <div className="flex shrink-0 items-center gap-4 border-t border-[#333333] pt-4 md:border-l md:border-t-0 md:pl-5 md:pt-0 print:border-l print:border-t-0 print:border-black/20 print:pl-5 print:pt-0">
              <div className="relative flex h-24 w-24 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r={gaugeRadius}
                    fill="none"
                    stroke="#333333"
                    strokeWidth="8"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={gaugeRadius}
                    fill="none"
                    stroke={readinessColor}
                    strokeWidth="8"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={gaugeOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono-tabular text-xl font-bold leading-none text-[#ffffff] print:text-black">
                    {analytics.readinessIndex.toFixed(1)}
                  </span>
                  <span className="mt-0.5 text-[10px] text-[#ffffff]/60 print:text-black/60">
                    / 100
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/65 print:text-black/65">
                  INDEKS KESIAPAN TANDING
                </div>
                <div className="text-sm font-bold uppercase tracking-[0.1em] text-[#ee1f66]">
                  {analytics.readinessStatus}
                </div>
                <div className="text-[11px] text-[#ffffff]/70 print:text-black/70">
                  {analytics.diagnoses.length > 0
                    ? `${analytics.diagnoses.length} area otot prioritas`
                    : 'Semua pilar di atas standar'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. FIVE KPI SUMMARY CARDS */}
        <section className="print-break-avoid grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 print:grid-cols-5 print:gap-2">
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 print:rounded-lg print:border-black print:bg-white print:p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/65 print:text-black/65">
              FISIK SPESIFIK
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-2xl font-bold text-[#ffffff] print:text-xl print:text-black">
                {analytics.physicalAvg !== null ? analytics.physicalAvg.toFixed(1) : '—'}
              </span>
              <span className="text-xs text-[#ffffff]/45 print:text-black/50">/ 100</span>
            </div>
            <div className="mt-1 text-[11px] text-[#ffffff]/65 print:text-black/65">
              {analytics.physicalTestedCount}/8 item terisi
            </div>
          </div>

          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 print:rounded-lg print:border-black print:bg-white print:p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ee1f66]">
              TEKNIK DOMINAN
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-2xl font-bold text-[#ffffff] print:text-xl print:text-black">
                {analytics.dominantScore100.toFixed(1)}
              </span>
              <span className="text-xs text-[#ffffff]/45 print:text-black/50">/ 100</span>
            </div>
            <div className="mt-1 font-mono-tabular text-[11px] text-[#ffffff]/65 print:text-black/65">
              Rata-rata {analytics.dominantAvg.toFixed(1)} / 10
            </div>
          </div>

          <div
            className={`rounded-[15px] border p-4 print:rounded-lg print:border-black print:bg-white print:p-2.5 ${
              analytics.asymmetryWarning
                ? 'border-[#ee1f66] bg-[#29292a]'
                : 'border-[#ffffff] bg-[#000000]'
            }`}
          >
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/75 print:text-black/75">
              WEAK STANCE
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-2xl font-bold text-[#ffffff] print:text-xl print:text-black">
                {analytics.weakScore100.toFixed(1)}
              </span>
              <span className="text-xs text-[#ffffff]/45 print:text-black/50">/ 100</span>
            </div>
            <div
              className={`mt-1 flex items-center gap-1 font-mono-tabular text-[11px] font-bold ${
                analytics.asymmetryWarning
                  ? 'text-[#ee1f66]'
                  : 'text-[#ffffff]/65 print:text-black/65'
              }`}
            >
              {analytics.asymmetryWarning && <AlertTriangle className="h-3.5 w-3.5 shrink-0" />}
              <span>Gap {analytics.stanceAsymmetryPct.toFixed(1)}%</span>
            </div>
          </div>

          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 print:rounded-lg print:border-black print:bg-white print:p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/65 print:text-black/65">
              TATAMI &amp; KONTROL
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-2xl font-bold text-[#ffffff] print:text-xl print:text-black">
                {analytics.movementScore100.toFixed(1)}
              </span>
              <span className="text-xs text-[#ffffff]/45 print:text-black/50">/ 100</span>
            </div>
            <div className="mt-1 font-mono-tabular text-[11px] text-[#ffffff]/65 print:text-black/65">
              Rata-rata {analytics.movementAvg.toFixed(1)} / 10
            </div>
          </div>

          <div className="col-span-2 rounded-[15px] border border-[#ffffff] bg-[#000000] p-4 sm:col-span-1 print:col-span-1 print:rounded-lg print:border-black print:bg-white print:p-2.5">
            <div className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#ffffff]/65 print:text-black/65">
              CARDIO &amp; STRES
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono-tabular text-2xl font-bold text-[#ffffff] print:text-xl print:text-black">
                {analytics.cardioScore100.toFixed(1)}
              </span>
              <span className="text-xs text-[#ffffff]/45 print:text-black/50">/ 100</span>
            </div>
            <div
              className="mt-1 truncate text-[11px] font-bold text-[#ee1f66] print:text-black"
              title={stressMeta?.label}
            >
              {stressMeta?.shortLabel ?? report.cardio.stressProfile}
            </div>
          </div>
        </section>

        {/* 3. TWO INTERACTIVE CHARTS */}
        <section className="print-break-avoid grid grid-cols-1 gap-4 lg:grid-cols-12 print:grid-cols-12 print:gap-3">
          {/* Radar Chart */}
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-5 print:col-span-5 print:rounded-lg print:border-black print:bg-white print:p-3">
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
                  RADAR 5 PILAR KUMITE
                </h3>
                <p className="mt-0.5 text-[11px] text-[#ffffff]/60 print:text-black/60">
                  Keseimbangan performa skala 0–100
                </p>
              </div>
              <span className="font-mono-tabular text-[11px] text-[#ffffff]/60 print:text-black/60">
                0–100
              </span>
            </div>
            <div className="h-[270px] w-full print:h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart
                  cx="50%"
                  cy="50%"
                  outerRadius="64%"
                  margin={{ top: 8, right: 20, bottom: 8, left: 20 }}
                  data={radarData}
                >
                  <PolarGrid stroke="#333333" />
                  <PolarAngleAxis
                    dataKey="pillar"
                    tick={{ fill: '#ffffff', fontSize: 10, fontWeight: 700 }}
                  />
                  <PolarRadiusAxis
                    angle={90}
                    domain={[0, 100]}
                    tick={{ fill: '#888888', fontSize: 10 }}
                  />
                  <Radar
                    name={report.profile.name}
                    dataKey="nilai"
                    stroke="#ee1f66"
                    strokeWidth={2}
                    fill="#ee1f66"
                    fillOpacity={0.28}
                    isAnimationActive={false}
                  />
                  <Tooltip
                    formatter={(val) => [
                      typeof val === 'number' ? `${val.toFixed(1)} / 100` : `${val ?? '-'}`,
                      'Skor'
                    ]}
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#000000',
                      borderColor: '#ffffff',
                      color: '#ffffff'
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Grouped Bar Chart Dominant vs Weak Stance */}
          <div className="rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-7 print:col-span-7 print:rounded-lg print:border-black print:bg-white print:p-3">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
                  10 TEKNIK: DOMINANT (PINK) VS WEAK STANCE (PUTIH)
                </h3>
                <p className="mt-0.5 text-[11px] text-[#ffffff]/60 print:text-black/60">
                  Gap keseluruhan:{' '}
                  <span className="font-mono-tabular font-bold text-[#ee1f66]">
                    {analytics.stanceAsymmetryPct.toFixed(1)}%
                  </span>
                  {analytics.asymmetryWarning
                    ? ' — Peringatan asimetri tinggi (>15%)'
                    : ' — Keseimbangan stance terjaga'}
                </p>
              </div>
            </div>
            <div className="h-[270px] w-full print:h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={techniqueBarData}
                  margin={{ top: 8, right: 8, left: -16, bottom: 40 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#333333" vertical={false} />
                  <XAxis
                    dataKey="name"
                    angle={-32}
                    textAnchor="end"
                    interval={0}
                    height={54}
                    tick={{ fill: '#ffffff', fontSize: 10 }}
                  />
                  <YAxis domain={[0, 10]} tick={{ fill: '#999999', fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{
                      fontSize: '12px',
                      borderRadius: '10px',
                      backgroundColor: '#000000',
                      borderColor: '#ffffff',
                      color: '#ffffff'
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '4px', color: '#ffffff' }} />
                  <Bar
                    dataKey="Dominan"
                    name="Dominant Stance"
                    fill="#ee1f66"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="Weak"
                    name="Weak Stance"
                    fill="#ffffff"
                    radius={[4, 4, 0, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </section>

        {/* 4. CARDIO, FATIGUE DELTA & STRESS STRATEGY PANEL */}
        <section className="print-break-avoid rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 print:rounded-lg print:border-black print:bg-white print:p-3.5">
          <div className="flex flex-col justify-between gap-2.5 border-b border-[#333333] pb-3 sm:flex-row sm:items-center print:border-black/20">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
                CARDIO, FATIGUE-PERFORMANCE SHIFT &amp; STRATEGI STRES TINGGI
              </h3>
              <p className="mt-1 text-xs text-[#ffffff]/65 print:text-black/70">
                Klasifikasi Profil:{' '}
                <strong className="text-[#ffffff] print:text-black">{stressMeta?.label}</strong>
              </p>
            </div>

            {analytics.isSecondWind ? (
              <div className="inline-flex w-fit items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#29292a] px-3 py-1 text-[11px] font-bold uppercase text-[#ee1f66] print:bg-white">
                <Flame className="h-3.5 w-3.5" />
                <span>
                  SECOND WIND ({analytics.fatigueDeltaPct >= 0 ? '+' : ''}
                  {analytics.fatigueDeltaPct.toFixed(1)}%)
                </span>
              </div>
            ) : (
              <div className="inline-flex w-fit items-center gap-1.5 rounded-[10px] border border-[#ffffff]/60 bg-[#29292a] px-3 py-1 font-mono-tabular text-[11px] font-bold text-[#ffffff] print:border-black print:bg-white print:text-black">
                <TrendingDown className="h-3.5 w-3.5 text-[#ee1f66]" />
                <span>Fatigue Delta: {analytics.fatigueDeltaPct.toFixed(1)}%</span>
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12 print:grid-cols-12">
            <div className="space-y-3 lg:col-span-5 print:col-span-5">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#ffffff] print:text-black">
                    Performa Saat SEGAR (HR &lt;140)
                  </span>
                  <span className="font-mono-tabular font-bold text-[#ffffff] print:text-black">
                    {report.cardio.freshPerformance.toFixed(1)} / 10
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-[6px] border border-[#333333] bg-[#29292a] print:border-black print:bg-gray-100">
                  <div
                    className="h-full bg-[#ffffff] print:bg-black"
                    style={{ width: `${(report.cardio.freshPerformance / 10) * 100}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-bold text-[#ffffff] print:text-black">
                    Performa Saat LELAH &amp; STRES TINGGI
                  </span>
                  <span className="font-mono-tabular font-bold text-[#ee1f66]">
                    {report.cardio.fatiguedPerformance.toFixed(1)} / 10
                  </span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-[6px] border border-[#333333] bg-[#29292a] print:border-black print:bg-gray-100">
                  <div
                    className="h-full bg-[#ee1f66]"
                    style={{ width: `${(report.cardio.fatiguedPerformance / 10) * 100}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#333333] pt-2.5 text-xs print:border-black/20">
                <span className="text-[#ffffff]/65 print:text-black/70">
                  Pergeseran Performa (Delta)
                </span>
                <span className="inline-flex items-center gap-1 font-mono-tabular font-bold text-[#ee1f66]">
                  {analytics.isSecondWind ? (
                    <TrendingUp className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingDown className="h-3.5 w-3.5" />
                  )}
                  {analytics.fatigueDeltaPct >= 0 ? '+' : ''}
                  {analytics.fatigueDeltaPct.toFixed(1)}%
                </span>
              </div>

              {report.cardio.stressNotes && (
                <p className="text-xs leading-relaxed text-[#ffffff]/75 print:text-black/80">
                  <strong className="text-[#ffffff] print:text-black">
                    Pemicu Psikofisiologis:
                  </strong>{' '}
                  {report.cardio.stressNotes}
                </p>
              )}
            </div>

            <div className="space-y-2.5 rounded-[15px] border border-[#333333] bg-[#29292a] p-4 lg:col-span-7 print:col-span-7 print:rounded-md print:border-black print:bg-white print:p-3">
              <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ee1f66] print:text-black">
                REKOMENDASI PEMANASAN: {analytics.stressRecommendation.warmupTitle}
              </div>
              <p className="text-xs leading-relaxed text-[#ffffff]/80 print:text-black/80">
                {analytics.stressRecommendation.warmupDetail}
              </p>
              <div className="border-t border-[#333333] pt-2.5 print:border-black/20">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#ffffff] print:text-black">
                  ARAHAN TAKTIS PROFIL STRES
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#ffffff]/80 print:text-black/80">
                  {analytics.stressRecommendation.gamePlanCue}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. PHYSICAL TEST TABLE + TATAMI MOVEMENT BARS + MATCH STATS */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12 print:grid-cols-12 print:gap-3">
          <div className="print-break-avoid rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 lg:col-span-7 print:col-span-7 print:rounded-lg print:border-black print:bg-white print:p-3.5">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
                TES FISIK SPESIFIK KUMITE ({report.profile.gender})
              </h3>
              <span className="font-mono-tabular text-xs font-bold text-[#ee1f66] print:text-black">
                Rata-rata:{' '}
                {analytics.physicalAvg !== null
                  ? `${analytics.physicalAvg.toFixed(1)} / 100`
                  : 'Belum dites'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#333333] text-[10px] uppercase tracking-[0.08em] text-[#ffffff]/60 print:border-black/25 print:text-black/70">
                    <th className="py-2 pr-2 font-bold">Item Tes</th>
                    <th className="px-2 py-2 text-right font-bold">Hasil</th>
                    <th className="px-2 py-2 text-right font-bold">Norma</th>
                    <th className="px-2 py-2 text-right font-bold">Skor</th>
                    <th className="py-2 pl-2 text-right font-bold">Kategori</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#333333] print:divide-black/15">
                  {analytics.physicalDetails.map((item) => (
                    <tr key={item.key} className="hover:bg-[#29292a]/60 print:hover:bg-transparent">
                      <td className="py-2 pr-2 text-[#ffffff] print:text-black">{item.label}</td>
                      <td className="px-2 py-2 text-right font-mono-tabular font-bold text-[#ffffff] print:text-black">
                        {item.rawValue !== null ? `${item.rawValue} ${item.unit}` : '—'}
                      </td>
                      <td className="px-2 py-2 text-right font-mono-tabular text-[#ffffff]/60 print:text-black/60">
                        {item.normMin}–{item.normMax}
                      </td>
                      <td className="px-2 py-2 text-right font-mono-tabular font-bold text-[#ffffff] print:text-black">
                        {item.score !== null ? item.score.toFixed(1) : '—'}
                      </td>
                      <td className={`py-2 pl-2 text-right ${categoryColorClass(item.category)}`}>
                        {item.category}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-4 lg:col-span-5 print:col-span-5 print:space-y-3">
            {/* Tatami Movement Bars */}
            <div className="print-break-avoid rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 print:rounded-lg print:border-black print:bg-white print:p-3.5">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
                  TATAMI &amp; GAME CONTROL
                </h3>
                <span className="font-mono-tabular text-xs font-bold text-[#ee1f66] print:text-black">
                  {analytics.movementAvg.toFixed(1)} / 10
                </span>
              </div>
              <div className="space-y-2.5">
                {MOVEMENT_META.map((m) => {
                  const val = report.movement[m.key];
                  const isLow = val < 7.5;
                  return (
                    <div key={m.key}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span
                          className={
                            isLow
                              ? 'font-bold text-[#ee1f66]'
                              : 'text-[#ffffff]/80 print:text-black/80'
                          }
                        >
                          {m.shortLabel}
                        </span>
                        <span
                          className={`font-mono-tabular font-bold ${
                            isLow ? 'text-[#ee1f66]' : 'text-[#ffffff] print:text-black'
                          }`}
                        >
                          {val.toFixed(1)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-[6px] border border-[#333333] bg-[#29292a] print:border-black/30 print:bg-gray-100">
                        <div
                          className={`h-full ${isLow ? 'bg-[#ee1f66]' : 'bg-[#ffffff] print:bg-black'}`}
                          style={{ width: `${(val / 10) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Match Statistics Summary */}
            <div className="print-break-avoid rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 print:rounded-lg print:border-black print:bg-white print:p-3.5">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
                  STATISTIK LAGA / SIMULASI
                </h3>
                <span className="rounded-[8px] border border-[#ffffff] bg-[#29292a] px-2.5 py-0.5 text-[10px] font-bold uppercase text-[#ffffff] print:border-black print:bg-white print:text-black">
                  SENSHU: {report.matchStats.senshu}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 border-y border-[#333333] py-2.5 text-center print:border-black/20">
                <div>
                  <div className="text-[10px] uppercase text-[#ffffff]/60 print:text-black/60">
                    Yuko (1)
                  </div>
                  <div className="font-mono-tabular text-lg font-bold text-[#ffffff] print:text-black">
                    {report.matchStats.yuko}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#ffffff]/60 print:text-black/60">
                    Waza-Ari (2)
                  </div>
                  <div className="font-mono-tabular text-lg font-bold text-[#ffffff] print:text-black">
                    {report.matchStats.wazaAri}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase text-[#ffffff]/60 print:text-black/60">
                    Ippon (3)
                  </div>
                  <div className="font-mono-tabular text-lg font-bold text-[#ffffff] print:text-black">
                    {report.matchStats.ippon}
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  Dicetak:{' '}
                  <strong className="font-mono-tabular text-[#ffffff] print:text-black">
                    {analytics.totalPointsScored}
                  </strong>
                </span>
                <span>
                  Kebobolan:{' '}
                  <strong className="font-mono-tabular text-[#ee1f66]">
                    {report.matchStats.pointsConceded}
                  </strong>
                </span>
                <span>
                  Pelanggaran:{' '}
                  <strong className="font-mono-tabular text-[#ffffff] print:text-black">
                    {report.matchStats.penalties}
                  </strong>
                </span>
              </div>

              {report.matchStats.matchNotes && (
                <p className="mt-2.5 border-t border-[#333333] pt-2.5 text-xs leading-relaxed text-[#ffffff]/75 print:border-black/15 print:text-black/80">
                  {report.matchStats.matchNotes}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* 6. AUTOMATIC BIOMECHANICS DIAGNOSIS & MUSCLE PRESCRIPTION ENGINE */}
        <section className="print-break-avoid rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 print:rounded-lg print:border-black print:bg-white print:p-3.5">
          <div className="mb-4 flex flex-col justify-between gap-2 border-b border-[#333333] pb-3 sm:flex-row sm:items-center print:border-black/20">
            <div className="min-w-0">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#ffffff] print:text-black">
                DIAGNOSIS BIOMEKANIKA &amp; OTOT KUNCI PRIORITAS
              </h3>
              <p className="mt-1 text-xs text-[#ffffff]/65 print:text-black/65">
                Terdeteksi otomatis dari skor teknik/movement &lt;7.5, tes fisik &lt;75, atau gap asimetri &gt;15%
              </p>
            </div>
            <span className="w-fit shrink-0 rounded-[10px] border border-[#ee1f66] bg-[#29292a] px-3 py-1 font-mono-tabular text-[11px] font-bold uppercase text-[#ee1f66] print:border-black print:bg-white print:text-black">
              {analytics.diagnoses.length} OTOT PRIORITAS
            </span>
          </div>

          {analytics.diagnoses.length === 0 ? (
            <div className="flex items-start gap-3 rounded-[15px] border border-[#333333] bg-[#29292a] p-4 text-xs text-[#ffffff] print:border-black print:bg-white print:text-black">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#ee1f66]" />
              <div>
                <div className="font-bold uppercase tracking-[0.08em]">
                  Profil Biomekanika Sangat Seimbang
                </div>
                <p className="mt-1 text-[#ffffff]/75 print:text-black/75">
                  Tidak ada metrik yang berada di bawah ambang standar (&lt;7.5 / &lt;75). Pertahankan volume latihan eksplosif dan fokus pada tapering pra-tanding.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 print:grid-cols-2 print:gap-3">
              {analytics.diagnoses.map((diag) => (
                <article
                  key={diag.muscle.id}
                  className="print-break-avoid flex min-w-0 flex-col justify-between gap-3 rounded-[15px] border border-[#333333] bg-[#29292a] p-4 print:rounded-md print:border-black print:bg-white print:p-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-[#ffffff] print:text-black">
                          {diag.muscle.name}
                        </h4>
                        <p className="mt-0.5 text-[11px] text-[#ffffff]/60 print:text-black/60">
                          {diag.muscle.anatomy}
                        </p>
                      </div>
                      <span className="shrink-0 rounded-[8px] border border-[#ee1f66] bg-[#000000] px-2 py-0.5 text-[10px] font-bold text-[#ee1f66] print:border-black print:bg-white print:text-black">
                        {diag.muscle.category}
                      </span>
                    </div>

                    <div className="border-y border-[#333333] py-2 print:border-black/20">
                      <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#ffffff]/60 print:text-black/65">
                        INDIKATOR PEMICU:
                      </div>
                      <ul className="mt-1 space-y-1 text-xs">
                        {diag.triggers.map((tr, i) => (
                          <li key={i} className="flex items-baseline justify-between gap-2">
                            <span className="min-w-0 text-[#ffffff]/80 print:text-black/80">
                              {tr.metricLabel}
                            </span>
                            <span className="shrink-0 font-mono-tabular font-bold text-[#ee1f66] whitespace-nowrap">
                              {tr.valueLabel}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="text-xs leading-relaxed text-[#ffffff]/80 print:text-black/80">
                      <strong className="text-[#ffffff] print:text-black">Dampak Gameplay:</strong>{' '}
                      {diag.muscle.gameplayImpact}
                    </p>
                  </div>

                  <div className="border-t border-[#333333] pt-2.5 print:border-black/20">
                    <div className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#ee1f66] print:text-black">
                      LATIHAN S&amp;C PRIORITAS:
                    </div>
                    <ul className="mt-1 space-y-1 text-xs text-[#ffffff]/80 print:text-black/80">
                      {diag.muscle.exercises.slice(0, 2).map((ex, idx) => (
                        <li key={idx}>
                          <strong className="text-[#ffffff] print:text-black">{ex.name}</strong> —{' '}
                          <span className="font-mono-tabular text-[#ffffff]/65 print:text-black/65">
                            {ex.dosage}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* 7. GAME PLAN PRA-LAGA 7 HARI & TAKTIK TANDING (ALWAYS VISIBLE) */}
        <section
          ref={gamePlanRef}
          className="print-break-avoid scroll-mt-24 rounded-[15px] border border-[#ee1f66] bg-[#29292a] p-5 print:rounded-lg print:border-black print:bg-white print:p-3.5"
        >
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#333333] pb-3 print:border-black/20">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[50px] border border-[#ee1f66] bg-[#000000] text-[#ee1f66] print:border-black print:bg-white print:text-black">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#ffffff] print:text-black">
                  GAME PLAN PRA-LAGA 7 HARI &amp; TAKTIK TANDING
                </h3>
                <p className="mt-0.5 text-[11px] text-[#ffffff]/65 print:text-black/65">
                  {isAiPlan
                    ? 'Disusun oleh AI Coach'
                    : 'Rekomendasi Otomatis Sport Science — siap diperkaya AI Coach'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleGenerateGamePlan(false)}
              disabled={isGeneratingPlan}
              className="no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:border-[#ee1f66] disabled:opacity-60 whitespace-nowrap"
            >
              {isGeneratingPlan ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#ee1f66]" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#ee1f66]" />
              )}
              <span>{isGeneratingPlan ? 'MENYUSUN...' : 'PERBARUI AI COACH'}</span>
            </button>
          </div>

          <p className="rounded-[15px] border border-[#333333] bg-[#000000] p-4 text-xs leading-relaxed text-[#ffffff] print:border-black print:bg-white print:text-black">
            {activePlan.summary}
          </p>

          <div className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-2 print:grid-cols-2">
            <div className="rounded-[15px] border border-[#333333] bg-[#000000] p-4 print:border-black print:bg-white">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#ee1f66] print:text-black">
                RENCANA 7 HARI TERAKHIR (TAPERING)
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#ffffff]/80 print:text-black/80">
                {activePlan.taper7Days.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[15px] border border-[#333333] bg-[#000000] p-4 print:border-black print:bg-white">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#ee1f66] print:text-black">
                TAKTIK PERTANDINGAN PER MENIT
              </h4>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#ffffff]/80 print:text-black/80">
                {activePlan.matchTactics.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-2 print:grid-cols-2">
            <div className="rounded-[15px] border border-[#333333] bg-[#000000] p-4 text-xs leading-relaxed text-[#ffffff]/80 print:border-black print:bg-white print:text-black">
              <strong className="text-[#ffffff] print:text-black">Protokol Warm-up:</strong>{' '}
              {activePlan.warmupProtocol}
            </div>
            <div className="rounded-[15px] border border-[#ee1f66] bg-[#000000] p-4 text-xs leading-relaxed text-[#ffffff] print:border-black print:bg-white print:text-black">
              <strong className="text-[#ee1f66] print:text-black">
                Kalimat Kunci Pinggir Tatami:
              </strong>{' '}
              &ldquo;{activePlan.mentalCue}&rdquo;
            </div>
          </div>
        </section>

        {/* 8. COACH GENERAL NOTES & OFFICIAL A4 SIGNATURE BLOCK */}
        <section className="print-break-avoid rounded-[15px] border border-[#ffffff] bg-[#000000] p-5 print:rounded-lg print:border-black print:bg-white print:p-4">
          <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#ffffff] print:text-black">
            CATATAN UMUM PELATIH
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-[#ffffff]/80 print:text-black/80">
            {report.profile.generalNotes || 'Belum ada catatan tambahan dari pelatih.'}
          </p>

          <div className="mt-5 border-t border-[#333333] pt-4 print:mt-6 print:border-black/20">
            <div className="mb-3 text-right text-xs text-[#ffffff]/65 print:text-black/65">
              Tanggal Penilaian:{' '}
              <span className="font-mono-tabular font-bold text-[#ffffff] print:text-black">
                {report.profile.testDate || '____ / ____ / ______'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-center text-xs sm:gap-6">
              <div className="flex min-w-0 flex-col items-center">
                <div className="font-bold text-[#ffffff]/75 print:text-black/75">
                  Pelatih Kepala / Penilai
                </div>
                <div className="mt-10 w-full max-w-[180px] border-b border-[#ffffff]/60 print:mt-14 print:border-black" />
                <div className="mt-1.5 font-bold text-[#ffffff] print:text-black">
                  {report.profile.coachName || '( .................................... )'}
                </div>
                <div className="text-[11px] text-[#ffffff]/60 print:text-black/60">
                  Pelatih Karate Kumite
                </div>
              </div>

              <div className="flex min-w-0 flex-col items-center">
                <div className="font-bold text-[#ffffff]/75 print:text-black/75">
                  Atlet Bersangkutan
                </div>
                <div className="mt-10 w-full max-w-[180px] border-b border-[#ffffff]/60 print:mt-14 print:border-black" />
                <div className="mt-1.5 font-bold text-[#ffffff] print:text-black">
                  {report.profile.name || '( .................................... )'}
                </div>
                <div className="text-[11px] text-[#ffffff]/60 print:text-black/60">
                  {report.profile.weightClass}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
