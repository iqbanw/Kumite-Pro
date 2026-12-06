import React, { useMemo, useRef } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  CopyPlus,
  Download,
  Plus,
  ShieldCheck,
  Upload
} from 'lucide-react';
import type { AthleteMaster, AthleteReport } from '../types/kumite';
import { formatRecordLabel } from '../utils/athleteDb';

export type MainTabId =
  | 'calendar'
  | 'database'
  | 'dashboard'
  | 'input'
  | 'sop'
  | 'biomechanics';

interface HeaderBarProps {
  athletes: AthleteMaster[];
  reports: AthleteReport[];
  activeReport: AthleteReport;
  activeTab: MainTabId;
  lastSavedText: string;
  importFeedback: string | null;
  isCoach: boolean;
  isHeadCoach: boolean;
  coachDisplayName: string | null;
  onOpenCoachLogin: () => void;
  onSelectReport: (id: string) => void;
  onChangeTab: (tab: MainTabId) => void;
  onCreateNew: () => void;
  onDuplicatePhase: () => void;
  onExportJson: () => void;
  onImportFile: (file: File) => void;
}

const NAV_TABS: {
  id: MainTabId;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'calendar', label: 'JADWAL', shortLabel: 'JADWAL' },
  { id: 'database', label: 'DATABASE', shortLabel: 'ATLET' },
  { id: 'dashboard', label: 'RAPOT', shortLabel: 'RAPOT' },
  { id: 'input', label: 'PENILAIAN', shortLabel: 'INPUT' },
  { id: 'sop', label: 'SOP TES', shortLabel: 'SOP' },
  { id: 'biomechanics', label: 'BIOMEKANIKA', shortLabel: 'OTOT' }
];

export const HeaderBar: React.FC<HeaderBarProps> = ({
  athletes,
  reports,
  activeReport,
  activeTab,
  lastSavedText,
  importFeedback,
  isCoach,
  isHeadCoach,
  coachDisplayName,
  onOpenCoachLogin,
  onSelectReport,
  onChangeTab,
  onCreateNew,
  onDuplicatePhase,
  onExportJson,
  onImportFile
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const groupedOptions = useMemo(() => {
    const byAthlete = new Map<string, { label: string; items: AthleteReport[] }>();
    for (const ath of athletes) {
      byAthlete.set(ath.id, {
        label: `${ath.name} (${ath.weightClass})`,
        items: []
      });
    }
    for (const rep of reports) {
      const athKey = rep.athleteId || `ath-${rep.id}`;
      const group = byAthlete.get(athKey);
      if (group) {
        group.items.push(rep);
      } else {
        byAthlete.set(athKey, {
          label: `${rep.profile.name} (${rep.profile.weightClass})`,
          items: [rep]
        });
      }
    }
    return Array.from(byAthlete.entries()).filter(([, g]) => g.items.length > 0);
  }, [athletes, reports]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
      e.target.value = '';
    }
  };

  const oppositePhaseShort =
    activeReport.profile.phase === 'Pra-Pertandingan' ? 'Evaluasi Laga' : 'Pra-Pertandingan';

  return (
    <>
      {/* Persistent Sticky Kippo Top Navbar: Logo Left · Coach Nav Center (only when logged in) · Single CTA Right */}
      <header className="no-print sticky top-0 z-40 border-b border-[#333333] bg-[#000000]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onChangeTab('calendar')}
            className="inline-flex items-center gap-3 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee1f66]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#ffffff] bg-[#000000] text-sm font-bold text-[#ee1f66]">
              KP
            </span>
            <span className="text-sm font-bold uppercase tracking-[0.22em] text-[#ffffff]">
              KUMITE PRO
            </span>
          </button>

          {/* Zone 2: Coach Workspace Navigation — Hidden completely before Coach Login */}
          {isCoach && (
            <nav
              className="order-3 flex w-full items-center gap-5 overflow-x-auto pb-1 md:order-2 md:w-auto md:pb-0"
              role="tablist"
              aria-label="Navigasi Workspace Pelatih KUMITE PRO"
            >
              {NAV_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => onChangeTab(tab.id)}
                    className={`inline-flex min-h-[36px] items-center border-b-2 px-1 py-1.5 text-[12px] font-bold uppercase tracking-[0.1em] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ee1f66] ${
                      isActive
                        ? 'border-[#ee1f66] text-[#ffffff]'
                        : 'border-transparent text-[#ffffff]/65 hover:text-[#ffffff]'
                    }`}
                  >
                    <span className="hidden sm:inline">{tab.label}</span>
                    <span className="sm:hidden">{tab.shortLabel}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Single Primary Action Button */}
          <div className="order-2 flex items-center shrink-0 md:order-3">
            <button
              type="button"
              onClick={onOpenCoachLogin}
              className={`inline-flex min-h-[40px] items-center gap-2 rounded-[10px] px-4 py-2 text-[12px] font-bold uppercase tracking-[0.1em] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ffffff] ${
                isCoach
                  ? 'border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:bg-[#29292a]'
                  : 'bg-[#ee1f66] text-[#ffffff] hover:bg-[#ee1f66]/85'
              }`}
            >
              {isCoach ? (
                <>
                  <ShieldCheck className="h-4 w-4 text-[#ee1f66]" />
                  <span>{isHeadCoach ? 'PELATIH KEPALA' : coachDisplayName || 'AKUN PELATIH'}</span>
                </>
              ) : (
                <span>LOGIN PELATIH</span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Coach-Only Workspace Action Strip (Carbon #29292a) */}
      {isCoach && (
        <div className="no-print border-b border-[#333333] bg-[#29292a]">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <label htmlFor="athlete-report-selector" className="sr-only">
                Pilih Atlet dan Jejak Rekam Pertandingan
              </label>
              <div className="relative w-full sm:w-auto sm:min-w-[260px] sm:max-w-[330px]">
                <select
                  id="athlete-report-selector"
                  aria-label="Pilih Atlet dan Jejak Rekam Pertandingan"
                  value={activeReport.id}
                  onChange={(e) => onSelectReport(e.target.value)}
                  className="min-h-[38px] w-full appearance-none truncate rounded-[10px] border border-[#ffffff] bg-[#000000] py-1.5 pl-3.5 pr-9 text-xs font-semibold text-[#ffffff] focus:border-[#ee1f66] focus:outline-none"
                >
                  {groupedOptions.map(([athleteId, group]) => (
                    <optgroup key={athleteId} label={group.label} className="bg-[#000000] text-[#ffffff]">
                      {group.items.map((rep) => {
                        const label =
                          rep.recordLabel ||
                          formatRecordLabel(
                            rep.profile.phase,
                            rep.profile.targetEvent,
                            rep.profile.name
                          );
                        return (
                          <option key={rep.id} value={rep.id} className="bg-[#000000] text-[#ffffff]">
                            {label} ({rep.profile.testDate})
                          </option>
                        );
                      })}
                    </optgroup>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#ffffff]"
                />
              </div>

              <button
                type="button"
                onClick={onCreateNew}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>RAPOT BARU</span>
              </button>

              <button
                type="button"
                onClick={onDuplicatePhase}
                title={`Salin data atlet ini ke fase ${oppositePhaseShort}`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff] bg-[#000000] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:bg-[#333333] whitespace-nowrap shrink-0"
              >
                <CopyPlus className="h-3.5 w-3.5" />
                <span>SALIN FASE</span>
              </button>

              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:border-[#ffffff] hover:bg-[#333333] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>EXPORT</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[#ffffff]/60 bg-[#000000] px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] transition-colors hover:border-[#ffffff] hover:bg-[#333333] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>IMPORT</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
                aria-label="Unggah file JSON database atlet"
              />
            </div>

            <div className="flex items-center gap-3 text-[11px] font-semibold text-[#ffffff]/80">
              {importFeedback && (
                <span className="rounded-[10px] border border-[#ee1f66] bg-[#000000] px-3 py-1 text-[#ffffff]">
                  {importFeedback}
                </span>
              )}
              <span
                className="inline-flex items-center gap-1.5 font-mono-tabular whitespace-nowrap"
                aria-live="polite"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#ee1f66]" />
                {lastSavedText}
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
