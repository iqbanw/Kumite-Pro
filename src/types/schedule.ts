export type MatchCategory =
  | 'Kejuaraan'
  | 'Seleksi Daerah/Nasional'
  | 'Uji Tanding'
  | 'Timbang Badan';

export type MatchStatus = 'Terjadwal' | 'Berlangsung' | 'Selesai';

export interface MatchSchedule {
  id: string;
  title: string;
  category: MatchCategory;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  weighInDate?: string;
  location: string;
  tatamiInfo?: string;
  weightClasses: string[];
  athletes: string[];
  coachBrief?: string;
  status: MatchStatus;
  isPublished: boolean;
  createdBy: string;
  coachName: string;
  isDemoPreview?: boolean;
}

export interface MatchScheduleInput {
  title: string;
  category: MatchCategory;
  startDate: string;
  endDate: string;
  startTime: string;
  weighInDate: string;
  location: string;
  tatamiInfo: string;
  weightClasses: string[];
  athletes: string[];
  coachBrief: string;
  status: MatchStatus;
  isPublished: boolean;
}
