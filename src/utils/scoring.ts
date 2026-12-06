import type {
  AthleteAnalytics,
  AthleteReport,
  DiagnosisTrigger,
  GamePlanResult,
  Gender,
  MuscleDiagnosis,
  PhysicalScoreDetail,
  PhysicalTestKey,
  ReadinessStatus,
  ScoreCategory
} from '../types/kumite';
import { MUSCLE_DATABASE } from '../data/muscles';
import { CARDIO_SLIDER_META, MOVEMENT_META, PHYSICAL_TEST_META, TECHNIQUE_META } from '../data/sopData';

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

export function round1(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value * 10) / 10;
}

/**
 * Converts a raw physical test value into a 0-100 score based on gender norms.
 * Floor norm maps to 40, Elite norm maps to 100. Values below floor scale linearly down to 0.
 * Returns null if rawValue is null, undefined, or non-finite (never NaN).
 */
export function scorePhysicalTest(
  key: PhysicalTestKey,
  rawValue: number | null | undefined,
  gender: Gender
): number | null {
  if (rawValue === null || rawValue === undefined || !Number.isFinite(rawValue)) {
    return null;
  }
  const meta = PHYSICAL_TEST_META.find((m) => m.key === key);
  if (!meta) return null;

  const [floorNorm, eliteNorm] = meta.norms[gender];
  const span = Math.abs(eliteNorm - floorNorm);
  if (span === 0) return 50;

  let ratio: number;
  if (meta.higherIsBetter) {
    ratio = (rawValue - floorNorm) / (eliteNorm - floorNorm);
  } else {
    ratio = (floorNorm - rawValue) / (floorNorm - eliteNorm);
  }

  const rawScore = 40 + ratio * 60;
  return round1(clamp(rawScore, 0, 100));
}

export function getScoreCategory(score: number | null): ScoreCategory {
  if (score === null || !Number.isFinite(score)) return 'Belum Dites';
  if (score >= 85) return 'Elit';
  if (score >= 75) return 'Baik';
  if (score >= 60) return 'Cukup';
  return 'Prioritas';
}

export function calculateDropOffPct(first10Sec: number, last10Sec: number): number | null {
  if (!Number.isFinite(first10Sec) || !Number.isFinite(last10Sec) || first10Sec <= 0) {
    return null;
  }
  const drop = ((first10Sec - last10Sec) / first10Sec) * 100;
  return round1(Math.max(0, drop));
}

export function calculateFatigueDeltaPct(fresh: number, fatigued: number): number {
  if (!Number.isFinite(fresh) || !Number.isFinite(fatigued) || fresh <= 0) {
    return 0;
  }
  return round1(((fatigued - fresh) / fresh) * 100);
}

export function calculateStanceAsymmetryPct(dominant: number, weak: number): number {
  if (!Number.isFinite(dominant) || !Number.isFinite(weak) || dominant <= 0) {
    return 0;
  }
  return round1(((dominant - weak) / dominant) * 100);
}

export function getReadinessStatus(index: number): ReadinessStatus {
  if (index >= 80) return 'SIAP TEMPUR';
  if (index >= 68) return 'SIAP DENGAN CATATAN';
  return 'BUTUH INTERVENSI';
}

export function getStressRecommendation(
  report: AthleteReport,
  fatigueDeltaPct: number
): AthleteAnalytics['stressRecommendation'] {
  if (fatigueDeltaPct >= 0 || report.cardio.stressProfile === 'diesel-second-wind') {
    return {
      title: 'Profil Second Wind / Diesel Engine — Aktivasi Saraf Awal',
      warmupTitle: 'High-Intensity Priming Warm-up (10–12 Menit Pra-Tanding)',
      warmupDetail:
        'Lakukan pemanasan bertahap hingga HR menyentuh 155–165 bpm (3×20 detik pad-work kecepatan 90% + 4× explosive entry) 8 menit sebelum naik tatami agar sistem saraf & suhu otot sudah "menyala" sejak detik pertama.',
      gamePlanCue:
        'Jangan tunggu kebobolan baru panas — gunakan 20 detik awal untuk menekan tengah tatami dan mengamankan Senshu sebelum masuk fase dominasi menit ke-2 & ke-3.'
    };
  }

  switch (report.cardio.stressProfile) {
    case 'front-runner':
      return {
        title: 'Profil Front Runner — Manajemen Energi & Kunci Senshu',
        warmupTitle: 'Moderate Neural Activation + Nasal Pacing Warm-up',
        warmupDetail:
          'Pemanasan fokus kecepatan reaksi & akurasi teknik 8 menit tanpa membakar glikogen berlebihan (HR jaga di 135–145 bpm), ditutup 2 menit pernapasan diafragma untuk efisiensi oksigen.',
        gamePlanCue:
          'Ambil keunggulan Senshu di 60 detik pertama, lalu ubah tempo di menit ke-2 menjadi kontrol jarak (maai) & counter hemat energi; gunakan setiap jeda Yame untuk 2 tarik napas hidung dalam.'
      };
    case 'clutch-fighter':
      return {
        title: 'Profil Clutch Fighter — Pemanfaatan Tekanan Kompetitif',
        warmupTitle: 'Reactive Partner Sparring Warm-up (8–10 Menit)',
        warmupDetail:
          'Simulasikan tekanan kontak mata & timing counter langsung di area pemanasan agar adrenalin kompetitif terkalibrasi sejak awal.',
        gamePlanCue:
          'Pertahankan skor tetap rapat di menit awal dan manfaatkan ketajaman counter Deai pada momen lawan terburu-buru mengejar angka.'
      };
    case 'pressure-sensitive':
      return {
        title: 'Profil Pressure-Sensitive — Regulasi Napas & Rutinitas Sederhana',
        warmupTitle: 'Structured Rhythm Warm-up + Box Breathing (4-4-4-4)',
        warmupDetail:
          'Bangun rasa percaya diri lewat pola teknik andalan yang 100% dikuasai, lalu turunkan ketegangan bahu lewat 4 siklus napas diafragma sebelum dipanggil wasit.',
        gamePlanCue:
          'Sederhanakan pilihan serangan menjadi maksimal 2 pola utama; fokus pada proses jarak dan zanshin daripada terus melihat papan skor.'
      };
    case 'consistent-metronome':
    default:
      return {
        title: 'Profil Consistent Metronome — Dominasi Tempo 3 Menit',
        warmupTitle: 'Standard Progressive Kumite Warm-up (10 Menit)',
        warmupDetail:
          'Mobilisasi pinggul-pergelangan kaki, bounce ritmis progresif, dan 3 set kombinasi kecepatan bertahap untuk menjaga konsistensi output.',
        gamePlanCue:
          'Paksa lawan mengikuti tempo stabil dan tekanan tengah tatami secara konstan; tambah akselerasi terukur pada 30 detik terakhir saat lawan mulai lelah.'
      };
  }
}

export function computeAthleteAnalytics(report: AthleteReport): AthleteAnalytics {
  // 1. Physical Tests (strictly ignoring null/empty values — NEVER NaN)
  const physicalDetails: PhysicalScoreDetail[] = PHYSICAL_TEST_META.map((meta) => {
    const rawValue = report.physical[meta.key];
    const score = scorePhysicalTest(meta.key, rawValue, report.profile.gender);
    const [normMin, normMax] = meta.norms[report.profile.gender];
    return {
      key: meta.key,
      label: meta.label,
      unit: meta.unit,
      rawValue: rawValue !== null && Number.isFinite(rawValue) ? rawValue : null,
      score,
      category: getScoreCategory(score),
      normMin,
      normMax,
      higherIsBetter: meta.higherIsBetter
    };
  });

  const validPhysicalScores = physicalDetails
    .map((d) => d.score)
    .filter((s): s is number => s !== null && Number.isFinite(s));

  const physicalTestedCount = validPhysicalScores.length;
  const physicalAvg =
    physicalTestedCount > 0
      ? round1(validPhysicalScores.reduce((acc, v) => acc + v, 0) / physicalTestedCount)
      : null;

  // 2. Technique Dominant vs Weak Stance
  const techValues = TECHNIQUE_META.map((m) => report.techniques[m.key]);
  const dominantAvg = round1(
    techValues.reduce((acc, t) => acc + (Number.isFinite(t.dominant) ? t.dominant : 0), 0) /
      techValues.length
  );
  const weakAvg = round1(
    techValues.reduce((acc, t) => acc + (Number.isFinite(t.weak) ? t.weak : 0), 0) /
      techValues.length
  );
  const dominantScore100 = round1(dominantAvg * 10);
  const weakScore100 = round1(weakAvg * 10);
  const stanceAsymmetryPct = calculateStanceAsymmetryPct(dominantAvg, weakAvg);
  const asymmetryWarning = Math.abs(stanceAsymmetryPct) > 15;

  // 3. Tatami Movement & Game Control
  const movementVals = MOVEMENT_META.map((m) => report.movement[m.key]);
  const movementAvg = round1(
    movementVals.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0) / movementVals.length
  );
  const movementScore100 = round1(movementAvg * 10);

  // 4. Cardio & Stress
  const fatigueDeltaPct = calculateFatigueDeltaPct(
    report.cardio.freshPerformance,
    report.cardio.fatiguedPerformance
  );
  const isSecondWind = fatigueDeltaPct >= 0;

  const cardioSliderVals = CARDIO_SLIDER_META.map((m) => report.cardio.sliders[m.key]);
  const sliderAvg =
    cardioSliderVals.reduce((acc, v) => acc + (Number.isFinite(v) ? v : 0), 0) /
    cardioSliderVals.length;
  const cardioAvg = round1(sliderAvg * 0.75 + report.cardio.fatiguedPerformance * 0.25);
  const cardioScore100 = round1(clamp(cardioAvg * 10, 0, 100));

  // 5. Readiness Index (re-normalizing weights if physical tests are empty)
  const weightedParts: { score: number; weight: number }[] = [
    { score: dominantScore100, weight: 0.25 },
    { score: weakScore100, weight: 0.15 },
    { score: movementScore100, weight: 0.2 },
    { score: cardioScore100, weight: 0.2 }
  ];
  if (physicalAvg !== null) {
    weightedParts.push({ score: physicalAvg, weight: 0.2 });
  }
  const totalWeight = weightedParts.reduce((acc, p) => acc + p.weight, 0);
  const readinessIndex = round1(
    weightedParts.reduce((acc, p) => acc + p.score * p.weight, 0) / totalWeight
  );
  const readinessStatus = getReadinessStatus(readinessIndex);

  // 6. Match total points
  const totalPointsScored =
    (report.matchStats.yuko || 0) * 1 +
    (report.matchStats.wazaAri || 0) * 2 +
    (report.matchStats.ippon || 0) * 3;

  // 7. Automatic Biomechanics Diagnosis & Muscle Prescription Engine
  const physMap = new Map<PhysicalTestKey, PhysicalScoreDetail>(
    physicalDetails.map((d) => [d.key, d])
  );

  const diagnoses: MuscleDiagnosis[] = [];

  const checkMuscle = (
    muscleId: string,
    evaluator: (addTrigger: (metricLabel: string, valueLabel: string, deficitPoints: number) => void) => void
  ) => {
    const muscle = MUSCLE_DATABASE.find((m) => m.id === muscleId);
    if (!muscle) return;
    const triggers: DiagnosisTrigger[] = [];
    let priorityScore = 0;

    evaluator((metricLabel, valueLabel, deficitPoints) => {
      triggers.push({
        metricLabel,
        valueLabel,
        severity: deficitPoints >= 15 ? 'Kritis' : 'Prioritas'
      });
      priorityScore += deficitPoints;
    });

    if (triggers.length > 0) {
      diagnoses.push({ muscle, triggers, priorityScore });
    }
  };

  // Helper to evaluate physical score < 75
  const evalPhys = (
    key: PhysicalTestKey,
    add: (m: string, v: string, d: number) => void
  ) => {
    const d = physMap.get(key);
    if (d && d.score !== null && d.score < 75) {
      add(d.label, `Skor ${d.score}/100 (${d.rawValue} ${d.unit})`, 75 - d.score);
    }
  };

  // Helper to evaluate 1-10 metric < 7.5
  const eval10 = (
    label: string,
    val: number,
    add: (m: string, v: string, d: number) => void
  ) => {
    if (Number.isFinite(val) && val < 7.5) {
      add(label, `${val.toFixed(1)}/10`, (7.5 - val) * 10);
    }
  };

  // 1. Hip Abductors
  checkMuscle('hip-abductors', (add) => {
    eval10('Explosive Retreat & Exit', report.movement.explosiveRetreat, add);
    eval10('Ring Control & Cutting Angles', report.movement.ringControl, add);
    evalPhys('proAgility', add);
  });

  // 2. Hip Adductors
  checkMuscle('hip-adductors', (add) => {
    if (asymmetryWarning) {
      add(
        'Gap Asimetri Stance (Dominan vs Weak)',
        `${stanceAsymmetryPct.toFixed(1)}% (Batas ≤15%)`,
        Math.min(30, stanceAsymmetryPct - 10)
      );
    }
    eval10('Ashi Barai & Nage Waza (Dominan)', report.techniques.ashiBaraiNage.dominant, add);
    evalPhys('proAgility', add);
  });

  // 3. Posterior Chain
  checkMuscle('posterior-chain', (add) => {
    eval10('Explosive Entry', report.movement.explosiveEntry, add);
    evalPhys('broadJump', add);
    evalPhys('sprint10m', add);
  });

  // 4. Calves & Achilles
  checkMuscle('calves-achilles', (add) => {
    eval10('Footwork Bounce & Efisiensi', report.movement.footworkBounce, add);
    evalPhys('reactionTime', add);
    evalPhys('sprint10m', add);
  });

  // 5. Rotational Core
  checkMuscle('rotational-core', (add) => {
    eval10('Gyaku Tsuki Chudan', report.techniques.gyakuChudan.dominant, add);
    eval10('Gyaku Tsuki Jodan', report.techniques.gyakuJodan.dominant, add);
    eval10('Kombinasi Tangan', report.techniques.kombinasiTangan.dominant, add);
    evalPhys('medBallRotation', add);
  });

  // 6. Serratus, Anterior Delt & Triceps
  checkMuscle('serratus-triceps', (add) => {
    eval10('Kizami Tsuki (Dominan)', report.techniques.kizamiTsuki.dominant, add);
    eval10('Kizami Tsuki (Weak Stance)', report.techniques.kizamiTsuki.weak, add);
    evalPhys('medBallChest', add);
  });

  // 7. Lats, Rear Delt & Rhomboids
  checkMuscle('lats-rear-delt', (add) => {
    eval10('Pertahanan & Guard Recovery', report.techniques.pertahananGuard.dominant, add);
    eval10('Zanshin & Penjualan Poin', report.movement.zanshinPenjualan, add);
    eval10('Gyaku Tsuki Jodan (Kontrol Kontak)', report.techniques.gyakuJodan.dominant, add);
  });

  // 8. Hip Flexors
  checkMuscle('hip-flexors', (add) => {
    eval10('Mawashi Geri', report.techniques.mawashiGeri.dominant, add);
    eval10('Ura / Ushiro Mawashi Geri', report.techniques.uraUshiroMawashi.dominant, add);
    eval10('Tendangan Kaki Depan', report.techniques.tendanganDepan.dominant, add);
  });

  // 9. Quadriceps Eksentrik & VMO
  checkMuscle('quadriceps-vmo', (add) => {
    eval10('Feinting & Baiting', report.movement.feintingBaiting, add);
    eval10('Maai Management', report.movement.maaiManagement, add);
    eval10('Timing Counter', report.techniques.timingCounter.dominant, add);
  });

  // 10. Diafragma & Otot Pernapasan
  checkMuscle('diaphragm-respiratory', (add) => {
    evalPhys('ksat', add);
    evalPhys('fatigueDropOff', add);
    eval10('Recovery Napas Antar Pertukaran', report.cardio.sliders.breathRecovery, add);
    eval10('Ketajaman Menit ke-2 & ke-3', report.cardio.sliders.lateSharpness, add);
    eval10('Performa Atoshi Baraku (<15s)', report.cardio.sliders.atoshiBaraku, add);
    if (fatigueDeltaPct <= -15) {
      add(
        'Fatigue-Performance Delta',
        `${fatigueDeltaPct.toFixed(1)}% (Drop Signifikan Saat Lelah)`,
        Math.min(35, Math.abs(fatigueDeltaPct))
      );
    }
  });

  diagnoses.sort((a, b) => b.priorityScore - a.priorityScore);

  const stressRecommendation = getStressRecommendation(report, fatigueDeltaPct);

  return {
    physicalDetails,
    physicalAvg,
    physicalTestedCount,
    dominantAvg,
    weakAvg,
    dominantScore100,
    weakScore100,
    stanceAsymmetryPct,
    asymmetryWarning,
    movementAvg,
    movementScore100,
    fatigueDeltaPct,
    isSecondWind,
    cardioAvg,
    cardioScore100,
    readinessIndex,
    readinessStatus,
    totalPointsScored,
    diagnoses,
    stressRecommendation
  };
}

export function generateDeterministicGamePlan(
  report: AthleteReport,
  analytics: AthleteAnalytics
): GamePlanResult {
  const topMuscles = analytics.diagnoses.slice(0, 3).map((d) => d.muscle.name);
  const weakTechs = TECHNIQUE_META.map((m) => ({
    label: m.shortLabel,
    dom: report.techniques[m.key].dominant,
    weak: report.techniques[m.key].weak,
    gap: calculateStanceAsymmetryPct(report.techniques[m.key].dominant, report.techniques[m.key].weak)
  })).sort((a, b) => a.dom - b.dom);

  const strongestTech = [...weakTechs].sort((a, b) => b.dom - a.dom)[0];
  const biggestAsym = [...weakTechs].sort((a, b) => b.gap - a.gap)[0];

  const isPra = report.profile.phase === 'Pra-Pertandingan';

  const summary = isPra
    ? `${report.profile.name} (${report.profile.weightClass}) berada pada Indeks Kesiapan ${analytics.readinessIndex}/100 (${analytics.readinessStatus}). Senjata utama berada pada ${strongestTech.label} (${strongestTech.dom.toFixed(1)}/10), sedangkan prioritas pembenahan 7 hari terakhir diarahkan ke ${topMuscles.length > 0 ? topMuscles.join(', ') : 'pemeliharaan ketajaman kecepatan & recovery'}.`
    : `Evaluasi pasca-laga ${report.profile.name} (${report.profile.targetEvent}): mencetak ${analytics.totalPointsScored} poin vs kebobolan ${report.matchStats.pointsConceded} poin (Senshu: ${report.matchStats.senshu}). Fokus siklus latihan berikutnya adalah menutup defisit pada ${topMuscles.length > 0 ? topMuscles.join(', ') : 'konsistensi performa 3 menit penuh'}.`;

  const taper7Days: string[] = [
    `H-7 s/d H-5 (Tajamkan Kelemahan Utama): ${
      topMuscles.length > 0
        ? `Aktivasi S&C eksplosif volume rendah untuk ${topMuscles.slice(0, 2).join(' & ')} dipadukan drill situasi tanding.`
        : 'Pertahankan latihan kecepatan reaksi dan kombinasi poin berintensitas tinggi dengan istirahat penuh.'
    }`,
    `H-4 s/d H-3 (Koreksi Taktik & Stance): ${
      analytics.asymmetryWarning
        ? `Tambahkan 20 menit drill ${biggestAsym.label} dari Weak Stance (gap saat ini ${biggestAsym.gap.toFixed(1)}%) agar lawan gagal membaca sudut masuk.`
        : 'Simulasi skenario Atoshi Baraku (<15 detik) dalam kondisi unggul 1 poin dan tertinggal 2 poin.'
    }`,
    `H-2 s/d H-1 (Tapering & Priming Saraf): Turunkan volume latihan 55%, pertahankan intensitas snap 95% (durasi singkat 15–20 menit), jaga hidrasi dan tidur ≥ 8 jam untuk puncak kesegaran otot.`
  ];

  const matchTactics: string[] = [
    `Menit 1 (Perebutan Senshu): ${
      analytics.isSecondWind
        ? 'Pastikan pemanasan priming sudah memicu HR >155 bpm sebelum masuk tatami; langsung tekan tengah untuk membuka jalur ' +
          strongestTech.label +
          '.'
        : 'Manfaatkan kesegaran awal dengan feint pendek untuk memancing celah ' +
          strongestTech.label +
          ' dan mengamankan Senshu secepat mungkin.'
    }`,
    `Menit 2 (Kontrol Tatami & Exit): ${
      report.movement.explosiveRetreat < 7.5
        ? 'Setiap selesai menyerang, wajib langsung dorong keluar lateral (side-step + guard rapat) agar tidak terperangkap counter di dalam maai.'
        : 'Pertahankan dominasi garis tengah dan paksa lawan mundur ke sudut tatami sambil memvariasikan level Chudan-Jodan.'
    }`,
    `Menit 3 & Atoshi Baraku: ${
      analytics.fatigueDeltaPct < -15
        ? 'Waspadai drop laktat — gunakan setiap jeda Yame untuk 2 tarik napas hidung dalam, kunci jarak aman bila unggul, dan hindari jual-beli pukulan terbuka.'
        : 'Naikkan tekanan ritme saat lawan mulai lambat; eksekusi serangan penentu dengan zanshin dan kiai jelas menghadap 4 juri.'
    }`
  ];

  return {
    source: 'local-engine',
    generatedAt: new Date().toISOString(),
    summary,
    taper7Days,
    matchTactics,
    warmupProtocol: `${analytics.stressRecommendation.warmupTitle}: ${analytics.stressRecommendation.warmupDetail}`,
    mentalCue: analytics.stressRecommendation.gamePlanCue
  };
}

export function createBlankAthleteReport(index = 1): AthleteReport {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `rapot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    updatedAt: new Date().toISOString(),
    profile: {
      name: `Atlet Baru ${index}`,
      gender: 'Putra',
      weightClass: '-67kg Senior Putra',
      dominantStance: 'Kiri di Depan',
      phase: 'Pra-Pertandingan',
      targetEvent: 'Kejuaraan Karate Open Daerah',
      testDate: today,
      heightCm: null,
      weightKg: null,
      coachName: '',
      generalNotes: ''
    },
    matchStats: {
      yuko: 0,
      wazaAri: 0,
      ippon: 0,
      pointsConceded: 0,
      penalties: 0,
      senshu: 'Simulasi',
      matchNotes: ''
    },
    physical: {
      broadJump: null,
      sprint10m: null,
      proAgility: null,
      reactionTime: null,
      medBallChest: null,
      medBallRotation: null,
      ksat: null,
      fatigueDropOff: null
    },
    techniques: {
      kizamiTsuki: { dominant: 7.5, weak: 6.5 },
      gyakuChudan: { dominant: 7.5, weak: 6.5 },
      gyakuJodan: { dominant: 7.0, weak: 6.0 },
      kombinasiTangan: { dominant: 7.5, weak: 6.5 },
      mawashiGeri: { dominant: 7.5, weak: 6.5 },
      uraUshiroMawashi: { dominant: 7.0, weak: 6.0 },
      tendanganDepan: { dominant: 7.0, weak: 6.5 },
      ashiBaraiNage: { dominant: 7.0, weak: 6.0 },
      timingCounter: { dominant: 7.5, weak: 6.5 },
      pertahananGuard: { dominant: 7.5, weak: 7.0 }
    },
    movement: {
      footworkBounce: 7.5,
      explosiveEntry: 7.5,
      explosiveRetreat: 7.5,
      maaiManagement: 7.5,
      ringControl: 7.5,
      feintingBaiting: 7.0,
      adaptasiTaktis: 7.5,
      zanshinPenjualan: 7.5
    },
    cardio: {
      freshPerformance: 7.5,
      fatiguedPerformance: 7.5,
      sliders: {
        breathRecovery: 7.5,
        lateSharpness: 7.5,
        decisionClarity: 7.5,
        atoshiBaraku: 7.5,
        mentalComeback: 7.5
      },
      stressProfile: 'consistent-metronome',
      stressNotes: ''
    },
    savedGamePlan: null
  };
}

export function duplicateReportToOppositePhase(source: AthleteReport): AthleteReport {
  const nextPhase =
    source.profile.phase === 'Pra-Pertandingan' ? 'Evaluasi Pertandingan' : 'Pra-Pertandingan';
  const today = new Date().toISOString().slice(0, 10);
  const prefix = nextPhase === 'Pra-Pertandingan' ? 'Pra' : 'Laga';
  const cleanEvent = (source.profile.targetEvent || 'Pertandingan').trim();
  const cleanName = (source.profile.name || 'Atlet').trim();
  return {
    ...structuredClone(source),
    id: `${prefix.toLowerCase()}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    athleteId: source.athleteId,
    recordLabel: `${prefix}-${cleanEvent} ${cleanName}`.slice(0, 180),
    updatedAt: new Date().toISOString(),
    profile: {
      ...source.profile,
      phase: nextPhase,
      testDate: today
    },
    savedGamePlan: null
  };
}
