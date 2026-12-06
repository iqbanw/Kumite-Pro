import type { MatchSchedule } from '../types/schedule';

export const SEED_MATCH_SCHEDULES: MatchSchedule[] = [
  {
    id: 'uji-tanding-high-stress-des',
    title: 'Uji Tanding Simulasi High-Stress & Kontrol Stance',
    category: 'Uji Tanding',
    startDate: '2026-12-08',
    endDate: '2026-12-08',
    startTime: '16:00',
    weighInDate: 'Cek berat aktual di dojo pukul 15:30',
    location: 'Dojo Utama — Matras Tatami',
    tatamiInfo: 'Tatami A (Kamera 60fps Aktif)',
    weightClasses: ['-67kg Senior Putra', '-55kg U-21 Putri', '-75kg Senior Putra'],
    athletes: ['Raka Pratama', 'Nadia Kusuma', 'Dimas Saputra'],
    coachBrief:
      'Simulasi 3 menit penuh dengan protokol tertinggal 0–2 pada 45 detik terakhir. Wajib bawa pelindung lengkap (Aka & Ao), mouthguard, dan sabuk merah-biru.',
    status: 'Terjadwal',
    isPublished: true,
    createdBy: 'demo-seed',
    coachName: 'Sensei Hendra Wijaya',
    isDemoPreview: true
  },
  {
    id: 'timbang-badan-open-daerah-2026',
    title: 'Timbang Badan & Technical Meeting Open Daerah',
    category: 'Timbang Badan',
    startDate: '2026-12-11',
    endDate: '2026-12-11',
    startTime: '13:30',
    weighInDate: '11 Desember 2026 · 13:30 – 17:00 WIB',
    location: 'GOR Olahraga Daerah — Ruang Registrasi',
    tatamiInfo: 'Meja Verifikasi & Timbangan Digital',
    weightClasses: ['-67kg Senior Putra', '-55kg U-21 Putri', '-60kg Senior Putra'],
    athletes: ['Raka Pratama', 'Nadia Kusuma'],
    coachBrief:
      'Bawa kartu identitas atau kartu pelajar, dan pastikan berat badan sudah masuk batas toleransi kelas sejak pagi hari. Hidrasi elektrolit segera usai sah timbang badan.',
    status: 'Terjadwal',
    isPublished: true,
    createdBy: 'demo-seed',
    coachName: 'Sensei Hendra Wijaya',
    isDemoPreview: true
  },
  {
    id: 'kejuaraan-open-daerah-2026',
    title: 'Kejuaraan Karate Open Daerah & Antar Dojo',
    category: 'Kejuaraan',
    startDate: '2026-12-12',
    endDate: '2026-12-14',
    startTime: '08:00',
    weighInDate: '11 Desember 2026 (H-1)',
    location: 'GOR Olahraga Daerah',
    tatamiInfo: 'Tatami 1 (Putra -67kg) & Tatami 3 (Putri -55kg)',
    weightClasses: ['-67kg Senior Putra', '-55kg U-21 Putri'],
    athletes: ['Raka Pratama', 'Nadia Kusuma'],
    coachBrief:
      'Atlet tipe Second Wind (Raka) wajib jalani High-Intensity Priming Warm-up 12 menit sebelum panggilan call-room (HR >155 bpm). Nadia fokus pacing napas hidung di jeda Yame.',
    status: 'Terjadwal',
    isPublished: true,
    createdBy: 'demo-seed',
    coachName: 'Sensei Hendra Wijaya',
    isDemoPreview: true
  },
  {
    id: 'evaluasi-ksat-akhir-des',
    title: 'Tes Pemetaan Fisik KSAT & Drop-off 30 Detik',
    category: 'Seleksi Daerah/Nasional',
    startDate: '2026-12-20',
    endDate: '2026-12-20',
    startTime: '07:30',
    weighInDate: 'Tanpa timbang badan resmi',
    location: 'Dojo Utama & Lapangan Latihan',
    tatamiInfo: 'Pos 1–8 Tes Fisik Kumite',
    weightClasses: ['Semua Kelas Senior & U-21'],
    athletes: ['Raka Pratama', 'Nadia Kusuma', 'Bagas Pratama', 'Siti Rahma'],
    coachBrief:
      'Urutan tes dimulai dari Visual Reaction Time dan Broad Jump saat saraf segar, ditutup dengan KSAT. Pastikan tidur minimal 8 jam pada malam sebelumnya.',
    status: 'Terjadwal',
    isPublished: true,
    createdBy: 'demo-seed',
    coachName: 'Sensei Hendra Wijaya',
    isDemoPreview: true
  },
  {
    id: 'sirkuit-karate-open-jan-2027',
    title: 'Sirkuit Karate Terbuka Regional',
    category: 'Kejuaraan',
    startDate: '2027-01-09',
    endDate: '2027-01-11',
    startTime: '08:30',
    weighInDate: '8 Januari 2027 · 14:00 WIB',
    location: 'GOR Pemuda Kota',
    tatamiInfo: 'Tatami 2 & Tatami 4',
    weightClasses: ['-55kg U-21 Putri', '-67kg Senior Putra'],
    athletes: ['Nadia Kusuma', 'Raka Pratama'],
    coachBrief:
      'Event pembuka awal tahun. Pastikan karategi bersih, pelindung dada/kaki lengkap (merah & biru), dan fokus menjaga keunggulan Senshu di 15 detik terakhir.',
    status: 'Terjadwal',
    isPublished: true,
    createdBy: 'demo-seed',
    coachName: 'Sensei Hendra Wijaya',
    isDemoPreview: true
  }
];
