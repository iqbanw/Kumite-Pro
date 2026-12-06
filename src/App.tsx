import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AthleteMaster,
  AthleteReport,
  AthleteStatus,
  DominantStance,
  Gender,
  ReportPhase
} from './types/kumite';
import {
  computeAthleteAnalytics,
  createBlankAthleteReport,
  duplicateReportToOppositePhase
} from './utils/scoring';
import {
  exportReportsAsJson,
  loadActiveReportId,
  loadStoredAthletes,
  loadStoredReports,
  parseImportedReportsJson,
  saveActiveReportId,
  saveStoredAthletes,
  saveStoredReports
} from './utils/storage';
import {
  createNewAthleteMaster,
  createRecordForAthlete,
  deriveAthletesFromReports,
  formatRecordLabel,
  normalizeReportIdentity,
  syncAthleteProfileToReports
} from './utils/athleteDb';
import {
  deleteAthleteAndRecordsInFirestore,
  deleteAthleteRecordInFirestore,
  fetchCoachAthleteDatabase,
  subscribeAthleteRecordsInFirestore,
  subscribeAthletesInFirestore,
  upsertAthleteInFirestore,
  upsertAthleteRecordInFirestore
} from './services/athleteFirestore';
import { useAuth } from './context/AuthContext';
import { HeaderBar, type MainTabId } from './components/HeaderBar';
import { DashboardReport } from './components/DashboardReport';
import { AssessmentInput } from './components/AssessmentInput';
import { SopGuideTab } from './components/SopGuideTab';
import { BiomechanicsMatrixTab } from './components/BiomechanicsMatrixTab';
import { AthleteCalendarDashboard } from './components/AthleteCalendarDashboard';
import { AthleteDatabaseTab } from './components/AthleteDatabaseTab';
import { CoachLoginCard } from './components/CoachLoginCard';

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export default function App() {
  const { user, isCoach, isHeadCoach, clearAuthError } = useAuth();

  const [reports, setReports] = useState<AthleteReport[]>(() => loadStoredReports());
  const [athletes, setAthletes] = useState<AthleteMaster[]>(() =>
    loadStoredAthletes(loadStoredReports())
  );
  const [activeId, setActiveId] = useState<string>(() => loadActiveReportId(loadStoredReports()));
  const [activeTab, setActiveTab] = useState<MainTabId>('calendar');
  const [loginModalOpen, setLoginModalOpen] = useState<boolean>(false);
  const [lastSavedText, setLastSavedText] = useState<string>('Tersimpan otomatis');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<string | null>(null);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);

  const fetchedCoachUidRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);

  const activeReport = useMemo(
    () => reports.find((r) => r.id === activeId) ?? reports[0],
    [reports, activeId]
  );

  // Persist reports & athletes locally
  useEffect(() => {
    const okReports = saveStoredReports(reports);
    saveStoredAthletes(athletes);
    if (okReports) {
      setLastSavedText(`Tersimpan ${formatTimeNow()}`);
    }
  }, [reports, athletes]);

  useEffect(() => {
    if (activeReport?.id) {
      saveActiveReportId(activeReport.id);
    }
  }, [activeReport?.id]);

  // Reset to public calendar if user logs out while on a coach-only tab
  useEffect(() => {
    if (!isCoach && activeTab !== 'calendar') {
      setActiveTab('calendar');
    }
  }, [isCoach, activeTab]);

  // Real-time Firestore sync when authenticated as Coach:
  // 1) Initial full hydrate + live /athletes subscription
  useEffect(() => {
    if (!isCoach || !user?.uid) {
      fetchedCoachUidRef.current = null;
      return;
    }

    let cancelled = false;
    if (fetchedCoachUidRef.current !== user.uid) {
      fetchedCoachUidRef.current = user.uid;
      (async () => {
        try {
          const remote = await fetchCoachAthleteDatabase();
          if (cancelled) return;
          if (remote.athletes.length > 0 || remote.records.length > 0) {
            setReports((prevReports) => {
              const mergedMap = new Map<string, AthleteReport>(prevReports.map((r) => [r.id, r]));
              for (const rec of remote.records) {
                mergedMap.set(rec.id, rec);
              }
              const mergedReports = Array.from(mergedMap.values());
              setAthletes((prevAthletes) =>
                deriveAthletesFromReports(mergedReports, [...prevAthletes, ...remote.athletes])
              );
              return mergedReports;
            });
            setCloudSyncStatus(`Live Firestore (${remote.athletes.length} atlet)`);
          }
        } catch {
          // Keep local cache cleanly if Firestore is empty or offline
        }
      })();
    }

    const unsubscribeAthletes = subscribeAthletesInFirestore(
      (remoteAthletes) => {
        if (cancelled || remoteAthletes.length === 0) return;
        setAthletes((prev) => {
          const merged = new Map<string, AthleteMaster>(prev.map((a) => [a.id, a]));
          for (const ath of remoteAthletes) {
            merged.set(ath.id, ath);
          }
          return Array.from(merged.values()).sort((a, b) => a.name.localeCompare(b.name, 'id-ID'));
        });
        setCloudSyncStatus(`Live Firestore (${remoteAthletes.length} atlet)`);
      },
      () => {
        // Non-blocking: local cache remains available
      }
    );

    return () => {
      cancelled = true;
      unsubscribeAthletes();
    };
  }, [isCoach, user?.uid]);

  const activeAthlete = useMemo(
    () => athletes.find((a) => a.id === activeReport?.athleteId) ?? null,
    [athletes, activeReport?.athleteId]
  );

  // 2) Live /athletes/{activeAthleteId}/records subscription for real-time report updates
  useEffect(() => {
    if (!isCoach || !user?.uid || !activeAthlete) return;

    const unsubscribeRecords = subscribeAthleteRecordsInFirestore(
      activeAthlete,
      (remoteRecords) => {
        if (remoteRecords.length === 0) return;
        setReports((prev) => {
          const merged = new Map<string, AthleteReport>(prev.map((r) => [r.id, r]));
          for (const rec of remoteRecords) {
            merged.set(rec.id, rec);
          }
          return Array.from(merged.values());
        });
      },
      () => {
        // Non-blocking: local cache remains available
      }
    );

    return () => {
      unsubscribeRecords();
    };
  }, [isCoach, user?.uid, activeAthlete?.id]);

  const scheduleCloudUpsert = (athlete: AthleteMaster | undefined, report: AthleteReport) => {
    if (!isCoach || !user?.uid || !athlete) return;
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(async () => {
      try {
        await upsertAthleteRecordInFirestore(athlete, report, user.uid);
        setCloudSyncStatus(`Cloud OK ${formatTimeNow()}`);
      } catch {
        // Non-blocking: local storage still holds latest state
      }
    }, 1200);
  };

  const analytics = useMemo(() => computeAthleteAnalytics(activeReport), [activeReport]);

  const handleUpdateActiveReport = (updater: (prev: AthleteReport) => AthleteReport) => {
    let updatedItem: AthleteReport | null = null;
    let syncedAthlete: AthleteMaster | undefined;

    setReports((prevList) =>
      prevList.map((item) => {
        if (item.id !== activeReport.id) return item;
        const nextRaw = updater(item);
        const nextNormalized: AthleteReport = {
          ...nextRaw,
          recordLabel: formatRecordLabel(
            nextRaw.profile.phase,
            nextRaw.profile.targetEvent,
            nextRaw.profile.name
          )
        };
        updatedItem = nextNormalized;
        return nextNormalized;
      })
    );

    if (updatedItem) {
      const latest: AthleteReport = updatedItem;
      setAthletes((prevAth) =>
        prevAth.map((ath) => {
          if (ath.id !== latest.athleteId) return ath;
          const nextAth: AthleteMaster = {
            ...ath,
            name: latest.profile.name || ath.name,
            gender: latest.profile.gender,
            weightClass: latest.profile.weightClass,
            dominantStance: latest.profile.dominantStance,
            heightCm: latest.profile.heightCm,
            weightKg: latest.profile.weightKg,
            coachName: latest.profile.coachName || ath.coachName,
            updatedAt: new Date().toISOString()
          };
          syncedAthlete = nextAth;
          return nextAth;
        })
      );
      const fallbackAth =
        syncedAthlete ?? athletes.find((a) => a.id === latest.athleteId);
      scheduleCloudUpsert(fallbackAth, latest);
    }
  };

  const handleCreateNew = () => {
    const fresh = normalizeReportIdentity(createBlankAthleteReport(reports.length + 1));
    const nextReports = [fresh, ...reports];
    const nextAthletes = deriveAthletesFromReports(nextReports, athletes);
    setReports(nextReports);
    setAthletes(nextAthletes);
    setActiveId(fresh.id);
    setActiveTab('input');
    setImportFeedback(`Rapot baru "${fresh.recordLabel}" dibuat.`);

    const parent = nextAthletes.find((a) => a.id === fresh.athleteId);
    scheduleCloudUpsert(parent, fresh);
  };

  const handleDuplicatePhase = () => {
    const duplicated = duplicateReportToOppositePhase(activeReport);
    setReports((prev) => [duplicated, ...prev]);
    setActiveId(duplicated.id);
    setImportFeedback(`Disalin ke ${duplicated.recordLabel}.`);

    const parent = athletes.find((a) => a.id === duplicated.athleteId);
    scheduleCloudUpsert(parent, duplicated);
  };

  const handleDeleteRecordById = async (recordId: string) => {
    if (reports.length <= 1) return;
    const target = reports.find((r) => r.id === recordId);
    if (!target) return;

    const remaining = reports.filter((r) => r.id !== recordId);
    setReports(remaining);
    if (activeId === recordId) {
      setActiveId(remaining[0].id);
    }
    setImportFeedback(`Rekam "${target.recordLabel}" dihapus.`);

    if (isCoach && user?.uid && target.athleteId) {
      try {
        await deleteAthleteRecordInFirestore(target.athleteId, target.id);
      } catch {
        // Ignore if doc did not exist remotely
      }
    }
  };

  const handleDeleteActive = () => {
    void handleDeleteRecordById(activeReport.id);
  };

  const handleCreateAthlete = async (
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
  ) => {
    const master = createNewAthleteMaster(athleteInput);
    setAthletes((prev) => [master, ...prev]);

    if (initialEvent && initialEvent.eventName.trim()) {
      const firstRecord = createRecordForAthlete(
        master,
        initialEvent.eventName.trim(),
        initialEvent.phase,
        initialEvent.testDate,
        null
      );
      setReports((prev) => [firstRecord, ...prev]);
      setActiveId(firstRecord.id);
      setImportFeedback(`Atlet "${master.name}" + rekam "${firstRecord.recordLabel}" disimpan.`);
      if (isCoach && user?.uid) {
        try {
          await upsertAthleteRecordInFirestore(master, firstRecord, user.uid);
          setCloudSyncStatus(`Tersimpan di Cloud ${formatTimeNow()}`);
        } catch {
          // Non-blocking
        }
      }
    } else {
      setImportFeedback(`Profil master atlet "${master.name}" ditambahkan ke database.`);
      if (isCoach && user?.uid) {
        try {
          await upsertAthleteInFirestore(master, user.uid);
          setCloudSyncStatus(`Tersimpan di Cloud ${formatTimeNow()}`);
        } catch {
          // Non-blocking
        }
      }
    }
  };

  const handleUpdateAthlete = async (updatedAthlete: AthleteMaster) => {
    setAthletes((prev) =>
      prev.map((ath) => (ath.id === updatedAthlete.id ? updatedAthlete : ath))
    );
    const syncedReports = syncAthleteProfileToReports(updatedAthlete, reports);
    setReports(syncedReports);
    setImportFeedback(
      `Profil "${updatedAthlete.name}" disinkronkan ke seluruh rekam Pra & Laga.`
    );

    if (isCoach && user?.uid) {
      try {
        await upsertAthleteInFirestore(updatedAthlete, user.uid);
        const linked = syncedReports.filter((r) => r.athleteId === updatedAthlete.id);
        for (const rec of linked) {
          await upsertAthleteRecordInFirestore(updatedAthlete, rec, user.uid);
        }
        setCloudSyncStatus(`Profil & rekam sinkron ${formatTimeNow()}`);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleDeleteAthlete = async (athleteId: string) => {
    if (athletes.length <= 1) return;
    const target = athletes.find((a) => a.id === athleteId);
    const removedRecordIds = reports
      .filter((r) => r.athleteId === athleteId)
      .map((r) => r.id);
    const remainingAthletes = athletes.filter((a) => a.id !== athleteId);
    let remainingReports = reports.filter((r) => r.athleteId !== athleteId);

    if (remainingReports.length === 0 && remainingAthletes[0]) {
      const fallbackRec = createRecordForAthlete(
        remainingAthletes[0],
        'Evaluasi Dojo',
        'Pra-Pertandingan',
        new Date().toISOString().slice(0, 10),
        null
      );
      remainingReports = [fallbackRec];
    }

    setAthletes(remainingAthletes);
    setReports(remainingReports);
    if (!remainingReports.some((r) => r.id === activeId) && remainingReports[0]) {
      setActiveId(remainingReports[0].id);
    }
    setImportFeedback(`Atlet "${target?.name ?? athleteId}" beserta riwayatnya dihapus.`);

    if (isCoach && user?.uid) {
      try {
        await deleteAthleteAndRecordsInFirestore(athleteId, removedRecordIds);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleCreateRecordForAthlete = async (
    athlete: AthleteMaster,
    eventName: string,
    phase: ReportPhase,
    testDate: string,
    baselineFrom?: AthleteReport | null,
    openTarget?: 'dashboard' | 'input'
  ) => {
    const newRecord = createRecordForAthlete(
      athlete,
      eventName,
      phase,
      testDate,
      baselineFrom ?? null
    );
    setReports((prev) => [newRecord, ...prev]);
    setActiveId(newRecord.id);
    if (openTarget) {
      setActiveTab(openTarget);
    }
    setImportFeedback(`Rekam "${newRecord.recordLabel}" dibuat.`);

    if (isCoach && user?.uid) {
      try {
        await upsertAthleteRecordInFirestore(athlete, newRecord, user.uid);
        setCloudSyncStatus(`Rekam tersimpan di Cloud ${formatTimeNow()}`);
      } catch {
        // Non-blocking
      }
    }
  };

  const handleSyncAllToCloud = async () => {
    if (!isCoach || !user?.uid) return;
    setIsSyncingCloud(true);
    setCloudSyncStatus('Menyinkronkan ke Firestore...');
    try {
      for (const ath of athletes) {
        await upsertAthleteInFirestore(ath, user.uid);
      }
      for (const rep of reports) {
        const parent = athletes.find((a) => a.id === rep.athleteId);
        if (parent) {
          await upsertAthleteRecordInFirestore(parent, rep, user.uid);
        }
      }
      setCloudSyncStatus(
        `Cloud OK: ${athletes.length} atlet · ${reports.length} rekam (${formatTimeNow()})`
      );
    } catch {
      setCloudSyncStatus('Gagal sinkronisasi ke Cloud. Periksa koneksi / izin pelatih.');
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const handleExportJson = () => {
    exportReportsAsJson(reports, undefined, athletes);
    setImportFeedback(
      `Export ${athletes.length} atlet & ${reports.length} rekam JSON berhasil diunduh.`
    );
  };

  const handleImportFile = async (file: File) => {
    try {
      const text = await file.text();
      const { athletes: importedAth, reports: importedRep, error } =
        parseImportedReportsJson(text);
      if (error || (importedRep.length === 0 && importedAth.length === 0)) {
        setImportFeedback(error ?? 'File JSON tidak valid.');
        return;
      }

      const mergedRepMap = new Map<string, AthleteReport>(reports.map((r) => [r.id, r]));
      for (const rep of importedRep) {
        mergedRepMap.set(rep.id, rep);
      }
      const nextReports = Array.from(mergedRepMap.values());
      const nextAthletes = deriveAthletesFromReports(nextReports, [...athletes, ...importedAth]);

      setReports(nextReports);
      setAthletes(nextAthletes);
      if (importedRep[0]) {
        setActiveId(importedRep[0].id);
      }
      setImportFeedback(
        `Impor berhasil: ${importedAth.length} atlet & ${importedRep.length} rekam.`
      );
    } catch {
      setImportFeedback('Gagal membaca file JSON.');
    }
  };


  const handleApplyDropOffToReport = (dropOffPct: number) => {
    handleUpdateActiveReport((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      physical: {
        ...prev.physical,
        fatigueDropOff: dropOffPct
      }
    }));
  };

  const isCoachOnlyTab = activeTab !== 'calendar';

  return (
    <div className="flex min-h-screen flex-col bg-[#000000] text-[#ffffff] print:bg-white print:text-black">
      <HeaderBar
        athletes={athletes}
        reports={reports}
        activeReport={activeReport}
        activeTab={activeTab}
        lastSavedText={lastSavedText}
        importFeedback={importFeedback}
        isCoach={isCoach}
        isHeadCoach={isHeadCoach}
        coachDisplayName={user?.displayName ?? null}
        onOpenCoachLogin={() => {
          clearAuthError();
          setLoginModalOpen(true);
        }}
        onSelectReport={(id) => {
          setActiveId(id);
          setImportFeedback(null);
        }}
        onChangeTab={(tab) => setActiveTab(tab)}
        onCreateNew={handleCreateNew}
        onDuplicatePhase={handleDuplicatePhase}
        onExportJson={handleExportJson}
        onImportFile={handleImportFile}
      />

      <main className="flex-1 print:p-0">
        {activeTab === 'calendar' && <AthleteCalendarDashboard />}

        {isCoachOnlyTab && !isCoach && (
          <CoachLoginCard
            mode="page"
            onGoToCalendar={() => setActiveTab('calendar')}
          />
        )}

        {isCoach && activeTab === 'database' && (
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
            <AthleteDatabaseTab
              athletes={athletes}
              reports={reports}
              activeReportId={activeReport.id}
              cloudSyncStatus={cloudSyncStatus}
              isSyncingCloud={isSyncingCloud}
              onSyncAllToCloud={handleSyncAllToCloud}
              onCreateAthlete={handleCreateAthlete}
              onUpdateAthlete={handleUpdateAthlete}
              onDeleteAthlete={handleDeleteAthlete}
              onCreateRecordForAthlete={handleCreateRecordForAthlete}
              onOpenRecord={(reportId, targetTab) => {
                setActiveId(reportId);
                setActiveTab(targetTab);
              }}
              onDeleteRecord={(recordId) => {
                void handleDeleteRecordById(recordId);
              }}
            />
          </div>
        )}

        {isCoach && activeTab === 'dashboard' && (
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 print:max-w-none print:p-0">
            <DashboardReport
              report={activeReport}
              analytics={analytics}
              canDelete={reports.length > 1}
              onDeleteReport={handleDeleteActive}
              onGoToInput={() => setActiveTab('input')}
            />
          </div>
        )}

        {isCoach && activeTab === 'input' && (
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
            <AssessmentInput
              report={activeReport}
              analytics={analytics}
              onUpdateReport={handleUpdateActiveReport}
              onGoToDashboard={() => setActiveTab('dashboard')}
            />
          </div>
        )}

        {isCoach && activeTab === 'sop' && (
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
            <SopGuideTab
              activeReport={activeReport}
              onApplyDropOffToReport={handleApplyDropOffToReport}
            />
          </div>
        )}

        {isCoach && activeTab === 'biomechanics' && (
          <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
            <BiomechanicsMatrixTab
              athleteName={activeReport.profile.name}
              analytics={analytics}
            />
          </div>
        )}
      </main>

      {loginModalOpen && (
        <CoachLoginCard
          mode="modal"
          onClose={() => setLoginModalOpen(false)}
          onGoToCalendar={() => {
            setLoginModalOpen(false);
            setActiveTab('calendar');
          }}
          onSuccessLogin={() => {
            setLoginModalOpen(false);
          }}
        />
      )}

      <footer className="no-print border-t border-[#333333] bg-[#000000] py-6">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#ffffff]/70 sm:flex-row sm:px-6">
          <span>KUMITE PRO // RAPOT ATLET, BIOMEKANIKA &amp; JADWAL KARATE</span>
          <span className="text-[#ffffff]/50">PORTAL ATLET &amp; WORKSPACE PELATIH</span>
        </div>
      </footer>
    </div>
  );
}
