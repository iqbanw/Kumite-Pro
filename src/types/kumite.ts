export type Gender = 'Putra' | 'Putri';
export type DominantStance = 'Kiri di Depan' | 'Kanan di Depan';
export type ReportPhase = 'Pra-Pertandingan' | 'Evaluasi Pertandingan';
export type SenshuStatus = 'Ya' | 'Tidak' | 'Simulasi';

export type StressProfileType =
  | 'diesel-second-wind'
  | 'clutch-fighter'
  | 'front-runner'
  | 'consistent-metronome'
  | 'pressure-sensitive';

export type PhysicalTestKey =
  | 'broadJump'
  | 'sprint10m'
  | 'proAgility'
  | 'reactionTime'
  | 'medBallChest'
  | 'medBallRotation'
  | 'ksat'
  | 'fatigueDropOff';

export type TechniqueKey =
  | 'kizamiTsuki'
  | 'gyakuChudan'
  | 'gyakuJodan'
  | 'kombinasiTangan'
  | 'mawashiGeri'
  | 'uraUshiroMawashi'
  | 'tendanganDepan'
  | 'ashiBaraiNage'
  | 'timingCounter'
  | 'pertahananGuard';

export type MovementKey =
  | 'footworkBounce'
  | 'explosiveEntry'
  | 'explosiveRetreat'
  | 'maaiManagement'
  | 'ringControl'
  | 'feintingBaiting'
  | 'adaptasiTaktis'
  | 'zanshinPenjualan';

export type CardioSliderKey =
  | 'breathRecovery'
  | 'lateSharpness'
  | 'decisionClarity'
  | 'atoshiBaraku'
  | 'mentalComeback';

export type MuscleCategory =
  | 'Footwork & Retreat'
  | 'Pukulan/Tsuki'
  | 'Tendangan/Geri'
  | 'Core & Stres';

export interface AthleteProfile {
  name: string;
  gender: Gender;
  weightClass: string;
  dominantStance: DominantStance;
  phase: ReportPhase;
  targetEvent: string;
  testDate: string;
  heightCm: number | null;
  weightKg: number | null;
  coachName: string;
  generalNotes: string;
}

export interface MatchStats {
  yuko: number;
  wazaAri: number;
  ippon: number;
  pointsConceded: number;
  penalties: number;
  senshu: SenshuStatus;
  matchNotes: string;
}

export type PhysicalTests = Record<PhysicalTestKey, number | null>;

export interface TechniqueScore {
  dominant: number;
  weak: number;
}

export type TechniqueScores = Record<TechniqueKey, TechniqueScore>;
export type MovementScores = Record<MovementKey, number>;

export interface CardioStressData {
  freshPerformance: number;
  fatiguedPerformance: number;
  sliders: Record<CardioSliderKey, number>;
  stressProfile: StressProfileType;
  stressNotes: string;
}

export interface GamePlanResult {
  source: 'gemini' | 'offline';
  generatedAt: string;
  summary: string;
  taper7Days: string[];
  matchTactics: string[];
  warmupProtocol: string;
  mentalCue: string;
}

export type AthleteStatus = 'Aktif' | 'Pemulihan' | 'Nonaktif';

export interface AthleteMaster {
  id: string;
  name: string;
  gender: Gender;
  weightClass: string;
  dominantStance: DominantStance;
  heightCm: number | null;
  weightKg: number | null;
  coachName: string;
  notes: string;
  status: AthleteStatus;
  updatedAt: string;
}

export interface AthleteReport {
  id: string;
  athleteId?: string;
  recordLabel?: string;
  updatedAt: string;
  profile: AthleteProfile;
  matchStats: MatchStats;
  physical: PhysicalTests;
  techniques: TechniqueScores;
  movement: MovementScores;
  cardio: CardioStressData;
  savedGamePlan?: GamePlanResult | null;
}

export interface AthleteEventPair {
  eventKey: string;
  eventName: string;
  latestDate: string;
  praRecord: AthleteReport | null;
  lagaRecord: AthleteReport | null;
  praReadiness: number | null;
  lagaReadiness: number | null;
  readinessDelta: number | null;
}

export interface AthleteSummary {
  athlete: AthleteMaster;
  records: AthleteReport[];
  events: AthleteEventPair[];
  praCount: number;
  lagaCount: number;
  latestReadiness: number | null;
  latestRecord: AthleteReport | null;
}

export interface MuscleItem {
  id: string;
  name: string;
  anatomy: string;
  category: MuscleCategory;
  mechanism: string;
  gameplayImpact: string;
  weaknessSigns: string[];
  exercises: {
    name: string;
    dosage: string;
    focus: string;
  }[];
}

export type ScoreCategory = 'Elit' | 'Baik' | 'Cukup' | 'Prioritas' | 'Belum Dites';
export type ReadinessStatus = 'SIAP TEMPUR' | 'SIAP DENGAN CATATAN' | 'BUTUH INTERVENSI';

export interface PhysicalScoreDetail {
  key: PhysicalTestKey;
  label: string;
  unit: string;
  rawValue: number | null;
  score: number | null;
  category: ScoreCategory;
  normMin: number;
  normMax: number;
  higherIsBetter: boolean;
}

export interface DiagnosisTrigger {
  metricLabel: string;
  valueLabel: string;
  severity: 'Kritis' | 'Prioritas';
}

export interface MuscleDiagnosis {
  muscle: MuscleItem;
  triggers: DiagnosisTrigger[];
  priorityScore: number;
}

export interface AthleteAnalytics {
  physicalDetails: PhysicalScoreDetail[];
  physicalAvg: number | null;
  physicalTestedCount: number;
  dominantAvg: number; // 0-10
  weakAvg: number; // 0-10
  dominantScore100: number; // 0-100
  weakScore100: number; // 0-100
  stanceAsymmetryPct: number; // percentage gap
  asymmetryWarning: boolean;
  movementAvg: number; // 0-10
  movementScore100: number; // 0-100
  fatigueDeltaPct: number;
  isSecondWind: boolean;
  cardioAvg: number; // 0-10
  cardioScore100: number; // 0-100
  readinessIndex: number; // 0-100
  readinessStatus: ReadinessStatus;
  totalPointsScored: number;
  diagnoses: MuscleDiagnosis[];
  stressRecommendation: {
    title: string;
    warmupTitle: string;
    warmupDetail: string;
    gamePlanCue: string;
  };
}
