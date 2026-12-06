import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User
} from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  HEAD_COACH_EMAIL,
  OperationType
} from '../firebase';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  authLoading: boolean;
  isCoach: boolean;
  isHeadCoach: boolean;
  coachStatusMessage: string | null;
  authError: string | null;
  loginAsCoach: () => Promise<boolean>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncPrivateUserProfile(user: User): Promise<void> {
  if (!user.email || !user.emailVerified) return;
  const userPath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email.split('@')[0] || 'Pelatih').slice(0, 100);
    const email = user.email.slice(0, 160);
    const photoURL = (user.photoURL || '').slice(0, 500);

    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    } else {
      await updateDoc(ref, {
        displayName,
        email,
        ...(photoURL ? { photoURL } : {}),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

async function resolveCoachRole(user: User): Promise<{
  isCoach: boolean;
  isHeadCoach: boolean;
  message: string | null;
}> {
  if (!user.emailVerified) {
    return {
      isCoach: false,
      isHeadCoach: false,
      message: 'Email akun Google belum terverifikasi. Gunakan akun Google terverifikasi untuk akses Pelatih.'
    };
  }

  if (user.email?.toLowerCase() === HEAD_COACH_EMAIL.toLowerCase()) {
    return {
      isCoach: true,
      isHeadCoach: true,
      message: 'Terverifikasi sebagai Pelatih Kepala (Head Coach).'
    };
  }

  const coachPath = `coaches/${user.uid}`;
  try {
    const coachSnap = await getDoc(doc(db, 'coaches', user.uid));
    if (coachSnap.exists() && coachSnap.data()?.active === true) {
      return {
        isCoach: true,
        isHeadCoach: false,
        message: 'Terverifikasi sebagai Pelatih Dojo.'
      };
    }
    return {
      isCoach: false,
      isHeadCoach: false,
      message: `Akun ${user.email} terdaftar sebagai pengunjung/atlet. Hubungi Pelatih Kepala untuk menambahkan UID Anda (${user.uid}) sebagai Pelatih.`
    };
  } catch {
    return {
      isCoach: false,
      isHeadCoach: false,
      message: `Akun ${user.email} belum terdaftar di daftar Pelatih terverifikasi.`
    };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [isCoach, setIsCoach] = useState(false);
  const [isHeadCoach, setIsHeadCoach] = useState(false);
  const [coachStatusMessage, setCoachStatusMessage] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setIsCoach(false);
        setIsHeadCoach(false);
        setCoachStatusMessage(null);
        setAuthReady(true);
        return;
      }

      try {
        await syncPrivateUserProfile(firebaseUser);
      } catch {
        // Non-blocking profile sync log already emitted by handleFirestoreError
      }

      const role = await resolveCoachRole(firebaseUser);
      setIsCoach(role.isCoach);
      setIsHeadCoach(role.isHeadCoach);
      setCoachStatusMessage(role.message);
      setAuthReady(true);
    });

    return unsubscribe;
  }, []);

  const loginAsCoach = async (): Promise<boolean> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const role = await resolveCoachRole(cred.user);
      setIsCoach(role.isCoach);
      setIsHeadCoach(role.isHeadCoach);
      setCoachStatusMessage(role.message);
      return role.isCoach;
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Jendela login Google ditutup sebelum selesai.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError('Popup login diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.');
      } else {
        setAuthError('Gagal masuk dengan akun Google. Periksa koneksi internet dan coba kembali.');
      }
      return false;
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async (): Promise<void> => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signOut(auth);
      setIsCoach(false);
      setIsHeadCoach(false);
      setCoachStatusMessage(null);
    } catch {
      setAuthError('Gagal keluar dari sesi pelatih.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        authLoading,
        isCoach,
        isHeadCoach,
        coachStatusMessage,
        authError,
        loginAsCoach,
        logout,
        clearAuthError: () => setAuthError(null)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
