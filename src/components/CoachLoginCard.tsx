import React, { useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  UserPlus,
  X
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';

interface CoachLoginCardProps {
  mode: 'modal' | 'page';
  onClose?: () => void;
  onGoToCalendar?: () => void;
  onSuccessLogin?: () => void;
}

export const CoachLoginCard: React.FC<CoachLoginCardProps> = ({
  mode,
  onClose,
  onGoToCalendar,
  onSuccessLogin
}) => {
  const {
    user,
    isCoach,
    isHeadCoach,
    authLoading,
    authError,
    coachStatusMessage,
    loginAsCoach,
    logout
  } = useAuth();

  // Head Coach assistant registration state
  const [newCoachUid, setNewCoachUid] = useState('');
  const [newCoachName, setNewCoachName] = useState('');
  const [newCoachEmail, setNewCoachEmail] = useState('');
  const [savingCoach, setSavingCoach] = useState(false);
  const [coachFeedback, setCoachFeedback] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    const ok = await loginAsCoach();
    if (ok && onSuccessLogin) {
      onSuccessLogin();
    }
  };

  const handleAddAssistantCoach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isHeadCoach) return;
    const uid = newCoachUid.trim();
    const coachName = newCoachName.trim().slice(0, 100);
    const email = newCoachEmail.trim().slice(0, 160);
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(uid) || coachName.length < 2 || !email.includes('@')) {
      setCoachFeedback('Pastikan UID (alfanumerik), Nama Pelatih (min. 2 huruf), dan Email valid.');
      return;
    }

    setSavingCoach(true);
    setCoachFeedback(null);
    const path = `coaches/${uid}`;
    try {
      await setDoc(doc(db, 'coaches', uid), {
        coachName,
        email,
        active: true,
        addedBy: user.uid,
        createdAt: serverTimestamp()
      });
      setNewCoachUid('');
      setNewCoachName('');
      setNewCoachEmail('');
      setCoachFeedback(`Pelatih ${coachName} berhasil ditambahkan ke daftar akses.`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, path);
      } catch {
        setCoachFeedback('Gagal menyimpan pelatih baru. Periksa izin akun Pelatih Kepala.');
      }
    } finally {
      setSavingCoach(false);
    }
  };

  const cardBody = (
    <div className="overflow-hidden rounded-[15px] border border-[#ffffff] bg-[#000000] text-[#ffffff]">
      {/* Carbon Header Strip */}
      <div className="flex items-start justify-between gap-4 border-b border-[#333333] bg-[#29292a] p-6">
        <div>
          <span className="inline-block rounded-[10px] border border-[#ee1f66] bg-[#000000] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee1f66]">
            PORTAL PELATIH
          </span>
          <h2 className="mt-3 text-lg font-bold uppercase tracking-[0.14em] text-[#ffffff]">
            {isCoach ? 'AKUN PELATIH TERVERIFIKASI' : 'LOGIN KHUSUS PELATIH'}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#ffffff]/70">
            {isCoach
              ? 'Anda memiliki akses penuh ke Database Atlet, Rapot, Penilaian 5 Modul, Cetak PDF A4, dan Manajemen Jadwal.'
              : 'Masuk dengan akun Google terdaftar untuk membuka Workspace Pelatih (Database Atlet, Rapot, Penilaian, SOP & Jadwal).'}
          </p>
        </div>
        {mode === 'modal' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela login pelatih"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ffffff] hover:border-[#ee1f66] hover:text-[#ee1f66]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="p-6">
        {/* Auth Error Alert */}
        {authError && (
          <div className="mb-4 flex items-start gap-2 rounded-[10px] border border-[#ee1f66] bg-[#29292a] p-3.5 text-xs font-semibold text-[#ee1f66]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{authError}</span>
          </div>
        )}

        {/* Signed-in state */}
        {user ? (
          <div className="space-y-4">
            <div className="rounded-[15px] border border-[#ffffff]/70 bg-[#29292a] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-[#ffffff]">
                    {user.displayName || 'Pengguna Terautentikasi'}
                  </div>
                  <div className="truncate text-xs text-[#ffffff]/70">{user.email}</div>
                  <div className="mt-1 font-mono-tabular text-[11px] text-[#ffffff]/55">
                    UID: {user.uid}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[10px] border border-[#ee1f66] bg-[#000000] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ee1f66] whitespace-nowrap">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {isHeadCoach ? 'PELATIH KEPALA' : isCoach ? 'PELATIH' : 'AKSES ATLET'}
                </span>
              </div>

              {coachStatusMessage && (
                <p className="mt-3 border-t border-[#333333] pt-2.5 text-xs leading-relaxed text-[#ffffff]/80">
                  {coachStatusMessage}
                </p>
              )}
            </div>

            {/* Head Coach Assistant Coach Registration */}
            {isHeadCoach && (
              <form
                onSubmit={handleAddAssistantCoach}
                className="space-y-3 rounded-[15px] border border-[#333333] bg-[#000000] p-4"
              >
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff]">
                  <UserPlus className="h-4 w-4 text-[#ee1f66]" />
                  <span>TAMBAHKAN ASISTEN PELATIH (PELATIH KEPALA)</span>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <input
                    type="text"
                    value={newCoachUid}
                    onChange={(e) => setNewCoachUid(e.target.value)}
                    placeholder="UID Firebase Pelatih"
                    aria-label="UID Firebase Pelatih"
                    className="min-h-[38px] rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3 py-1.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={newCoachName}
                    onChange={(e) => setNewCoachName(e.target.value)}
                    placeholder="Nama Pelatih"
                    aria-label="Nama Pelatih"
                    className="min-h-[38px] rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3 py-1.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={newCoachEmail}
                    onChange={(e) => setNewCoachEmail(e.target.value)}
                    placeholder="Email Google"
                    aria-label="Email Google Pelatih"
                    className="min-h-[38px] rounded-[10px] border border-[#ffffff]/70 bg-[#000000] px-3 py-1.5 text-xs text-[#ffffff] placeholder:text-[#ffffff]/40 focus:border-[#ee1f66] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#ffffff]/65">
                    {coachFeedback || 'Asisten pelatih dapat login untuk mengelola jadwal & database.'}
                  </span>
                  <button
                    type="submit"
                    disabled={savingCoach}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[10px] bg-[#ee1f66] px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffffff] hover:bg-[#ee1f66]/85 disabled:opacity-60 whitespace-nowrap"
                  >
                    {savingCoach && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>DAFTARKAN PELATIH</span>
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
              {onGoToCalendar && (
                <button
                  type="button"
                  onClick={onGoToCalendar}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] border border-[#ffffff] bg-[#000000] px-4 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#29292a]"
                >
                  <Calendar className="h-4 w-4" />
                  <span>BUKA KALENDER ATLET</span>
                </button>
              )}

              <button
                type="button"
                onClick={logout}
                disabled={authLoading}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-[#ee1f66] px-5 py-2 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#ee1f66]/85 disabled:opacity-60"
              >
                <LogOut className="h-4 w-4" />
                <span>KELUAR</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="space-y-3 rounded-[15px] border border-[#333333] bg-[#29292a] p-4 text-xs text-[#ffffff]">
              <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ee1f66]">
                FITUR KHUSUS MODE PELATIH
              </div>
              <ul className="space-y-2.5 text-[#ffffff]/85">
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ee1f66]">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span>Database Atlet Terpadu (Rekam Jejak Pra &amp; Laga Per Pertandingan)</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ee1f66]">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span>Rapot Atlet, 5 Modul Input Penilaian, Game Plan AI &amp; Cetak PDF A4</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[50px] border border-[#ffffff] bg-[#000000] text-[#ee1f66]">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span>Kelola Jadwal Pertandingan, SOP Tes Fisik &amp; Matriks 10 Otot</span>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authLoading}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[10px] bg-[#ee1f66] px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#ffffff] transition-colors hover:bg-[#ee1f66]/85 disabled:opacity-60"
              >
                {authLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4" />
                )}
                <span>{authLoading ? 'MENGHUBUNGKAN GOOGLE...' : 'MASUK PELATIH DENGAN GOOGLE'}</span>
              </button>

              {onGoToCalendar && (
                <button
                  type="button"
                  onClick={onGoToCalendar}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] border border-[#ffffff] bg-[#000000] px-5 py-2.5 text-[12px] font-bold uppercase tracking-[0.1em] text-[#ffffff] hover:bg-[#29292a]"
                >
                  <Calendar className="h-4 w-4" />
                  <span>KALENDER ATLET</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-[#ffffff]/60">
              Para atlet dapat langsung melihat jadwal pertandingan di{' '}
              <strong className="text-[#ffffff]">Kalender Atlet</strong> tanpa perlu login.
            </p>
          </div>
        )}
      </div>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Login Pelatih KUMITE PRO"
      >
        <div className="w-full max-w-xl">{cardBody}</div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#000000] px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-xl">{cardBody}</div>
    </div>
  );
};
