import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type DocumentData,
  type Unsubscribe
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { AthleteMaster, AthleteReport } from '../types/kumite';
import {
  formatRecordLabel,
  normalizeReportIdentity,
  sanitizeAthleteForFirestore,
  sanitizeRecordForFirestore
} from '../utils/athleteDb';

function mapAthleteDoc(id: string, data: DocumentData): AthleteMaster {
  return {
    id,
    name: String(data.name || 'Atlet'),
    gender: data.gender === 'Putri' ? 'Putri' : 'Putra',
    weightClass: String(data.weightClass || '-67kg Senior Putra'),
    dominantStance: data.dominantStance === 'Kanan di Depan' ? 'Kanan di Depan' : 'Kiri di Depan',
    heightCm: typeof data.heightCm === 'number' ? data.heightCm : null,
    weightKg: typeof data.weightKg === 'number' ? data.weightKg : null,
    coachName: String(data.coachName || ''),
    notes: String(data.notes || ''),
    status: data.status === 'Pemulihan' || data.status === 'Nonaktif' ? data.status : 'Aktif',
    updatedAt:
      typeof data.updatedAt?.toDate === 'function'
        ? data.updatedAt.toDate().toISOString()
        : new Date().toISOString()
  };
}

function mapRecordDoc(id: string, athlete: AthleteMaster, rd: DocumentData): AthleteReport {
  const phase =
    rd.phase === 'Evaluasi Pertandingan' ? 'Evaluasi Pertandingan' : 'Pra-Pertandingan';
  const eventName = String(rd.eventName || 'Pertandingan Dojo');

  return normalizeReportIdentity({
    id,
    athleteId: athlete.id,
    recordLabel:
      typeof rd.recordLabel === 'string' && rd.recordLabel.length >= 3
        ? rd.recordLabel
        : formatRecordLabel(phase, eventName, athlete.name),
    updatedAt:
      typeof rd.updatedAt?.toDate === 'function'
        ? rd.updatedAt.toDate().toISOString()
        : new Date().toISOString(),
    profile: {
      name: athlete.name,
      gender: athlete.gender,
      weightClass: athlete.weightClass,
      dominantStance: athlete.dominantStance,
      phase,
      targetEvent: eventName,
      testDate: String(rd.testDate || new Date().toISOString().slice(0, 10)),
      heightCm: athlete.heightCm,
      weightKg: athlete.weightKg,
      coachName: String(rd.coachName || athlete.coachName || ''),
      generalNotes: String(rd.generalNotes || '')
    },
    matchStats: rd.matchStats,
    physical: rd.physical,
    techniques: rd.techniques,
    movement: rd.movement,
    cardio: rd.cardio,
    savedGamePlan: null
  });
}

export async function fetchCoachAthleteDatabase(): Promise<{
  athletes: AthleteMaster[];
  records: AthleteReport[];
}> {
  const athletesPath = 'athletes';
  try {
    const athQuery = query(collection(db, athletesPath), orderBy('name', 'asc'), limit(60));
    const athSnap = await getDocs(athQuery);

    const athletes: AthleteMaster[] = [];
    const records: AthleteReport[] = [];

    for (const docSnap of athSnap.docs) {
      const athlete = mapAthleteDoc(docSnap.id, docSnap.data());
      athletes.push(athlete);

      const recPath = `athletes/${athlete.id}/records`;
      const recQuery = query(collection(db, recPath), orderBy('testDate', 'desc'), limit(40));
      const recSnap = await getDocs(recQuery);

      for (const rDoc of recSnap.docs) {
        records.push(mapRecordDoc(rDoc.id, athlete, rDoc.data()));
      }
    }

    return { athletes, records };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, athletesPath);
  }
}

export function subscribeAthletesInFirestore(
  onUpdate: (athletes: AthleteMaster[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const athletesPath = 'athletes';
  const athQuery = query(collection(db, athletesPath), orderBy('name', 'asc'), limit(60));
  return onSnapshot(
    athQuery,
    (snap) => {
      const list = snap.docs.map((docSnap) => mapAthleteDoc(docSnap.id, docSnap.data()));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, athletesPath);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export function subscribeAthleteRecordsInFirestore(
  athlete: AthleteMaster,
  onUpdate: (records: AthleteReport[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const recPath = `athletes/${athlete.id}/records`;
  const recQuery = query(collection(db, recPath), orderBy('testDate', 'desc'), limit(40));
  return onSnapshot(
    recQuery,
    (snap) => {
      const list = snap.docs.map((rDoc) => mapRecordDoc(rDoc.id, athlete, rDoc.data()));
      onUpdate(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, recPath);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    }
  );
}

export async function upsertAthleteInFirestore(
  athlete: AthleteMaster,
  uid: string
): Promise<void> {
  const path = `athletes/${athlete.id}`;
  const ref = doc(db, 'athletes', athlete.id);
  const sanitized = sanitizeAthleteForFirestore(athlete, uid);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      const { createdBy: _omit, ...updatable } = sanitized;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function upsertAthleteRecordInFirestore(
  athlete: AthleteMaster,
  report: AthleteReport,
  uid: string
): Promise<void> {
  // Master Gate: ensure parent athlete document exists first
  await upsertAthleteInFirestore(athlete, uid);

  const path = `athletes/${athlete.id}/records/${report.id}`;
  const ref = doc(db, 'athletes', athlete.id, 'records', report.id);
  const sanitized = sanitizeRecordForFirestore(report, athlete.id, uid);

  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      const { createdBy: _omitBy, athleteId: _omitAth, ...updatable } = sanitized;
      await updateDoc(ref, {
        ...updatable,
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAthleteRecordInFirestore(
  athleteId: string,
  recordId: string
): Promise<void> {
  const path = `athletes/${athleteId}/records/${recordId}`;
  try {
    await deleteDoc(doc(db, 'athletes', athleteId, 'records', recordId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteAthleteAndRecordsInFirestore(
  athleteId: string,
  recordIds: string[]
): Promise<void> {
  for (const recordId of recordIds) {
    await deleteAthleteRecordInFirestore(athleteId, recordId);
  }
  const path = `athletes/${athleteId}`;
  try {
    await deleteDoc(doc(db, 'athletes', athleteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
