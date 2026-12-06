import type {
  PhysicalTestKey,
  TechniqueKey,
  MovementKey,
  CardioSliderKey,
  StressProfileType,
  Gender
} from '../types/kumite';

export interface PhysicalTestMeta {
  key: PhysicalTestKey;
  order: number;
  label: string;
  shortLabel: string;
  unit: string;
  placeholder: string;
  higherIsBetter: boolean;
  norms: Record<Gender, [number, number]>; // [floorNorm, eliteNorm]
  description: string;
  equipment: string;
  protocol: string[];
  biomechanicsLink: string;
}

export const PHYSICAL_TEST_META: PhysicalTestMeta[] = [
  {
    key: 'reactionTime',
    order: 1,
    label: 'Visual Reaction Time',
    shortLabel: 'Reaksi Visual',
    unit: 'ms',
    placeholder: 'cth. 205',
    higherIsBetter: false,
    norms: { Putra: [300, 160], Putri: [300, 160] },
    description: 'Kecepatan pemrosesan stimulus visual ke respons motorik (non-fatiguing — tes pertama).',
    equipment: 'Aplikasi reaction light / BlazePod / timer reaksi visual pada HP/tablet.',
    protocol: [
      'Lakukan saat sistem saraf masih 100% segar setelah pemanasan ringan 5 menit.',
      'Atlet berdiri dalam posisi kamae (guard) berjarak 1 jangkauan Kizami dari sensor/layar.',
      'Ambil 5 percobaan valid (abaikan false start), catat rata-rata 3 waktu terbaik dalam milidetik (ms).'
    ],
    biomechanicsLink: 'Kesiapan sistem saraf pusat, aktivasi betis/Achilles & antisipasi counter Deai.'
  },
  {
    key: 'broadJump',
    order: 2,
    label: 'Standing Broad Jump',
    shortLabel: 'Broad Jump',
    unit: 'cm',
    placeholder: 'cth. 248',
    higherIsBetter: true,
    norms: { Putra: [195, 270], Putri: [160, 225] },
    description: 'Daya ledak horizontal ekstremitas bawah untuk explosive entry jarak jauh.',
    equipment: 'Matras rata anti-selip, meteran gulung, lakban garis start.',
    protocol: [
      'Kedua ujung kaki sejajar tepat di belakang garis start (boleh mengayunkan lengan).',
      'Lompat sejauh mungkin ke depan dan mendarat stabil dengan kedua kaki tanpa jatuh ke belakang.',
      'Ukur dari garis start ke bagian tumit paling belakang. Ambil hasil terbaik dari 3 kali percobaan (istirahat 60 detik).'
    ],
    biomechanicsLink: 'Posterior Chain (Gluteus Maximus & Hamstrings) + produksi gaya horizontal.'
  },
  {
    key: 'medBallChest',
    order: 3,
    label: 'Med Ball Chest Pass 3kg',
    shortLabel: 'MB Chest Pass',
    unit: 'meter',
    placeholder: 'cth. 6.8',
    higherIsBetter: true,
    norms: { Putra: [4.2, 8.2], Putri: [3.2, 6.4] },
    description: 'Daya dorong eksplosif bahu, dada, serratus anterior, dan triceps pada akselerasi Tsuki.',
    equipment: 'Medicine ball 3 kg, meteran 15 meter, bidang datar.',
    protocol: [
      'Atlet duduk bersandar tegak di tembok (atau split-stance terkunci tanpa melangkah maju) agar momentum hanya dari tubuh atas.',
      'Dorong bola 3 kg eksplosif lurus ke depan dari dada dengan kedua tangan.',
      'Ukur jarak titik jatuh pertama bola (meter). Ambil yang terjauh dari 3 percobaan.'
    ],
    biomechanicsLink: 'Serratus Anterior, Anterior Deltoid & Triceps (penetrasi Kizami/Gyaku).'
  },
  {
    key: 'medBallRotation',
    order: 4,
    label: 'Med Ball Rotational Throw 3kg',
    shortLabel: 'MB Rotasi',
    unit: 'meter',
    placeholder: 'cth. 10.2',
    higherIsBetter: true,
    norms: { Putra: [6.5, 12.2], Putri: [4.8, 9.6] },
    description: 'Transfer daya ledak rotasi pinggul-ke-tangan spesifik mekanika Gyaku Tsuki.',
    equipment: 'Medicine ball 3 kg, meteran 15 meter, garis batas kaki.',
    protocol: [
      'Atlet berdiri menyamping (posisi bladed stance kumite) sejajar garis lempar.',
      'Putar pinggul dan core secara eksplosif lalu lempar bola 3 kg sejauh mungkin ke depan (tanpa melewati garis).',
      'Uji sisi dominan 3× (boleh catat rata-rata terbaik atau bandingkan dua sisi).'
    ],
    biomechanicsLink: 'Rotational Core (Obliques & Transverse Abdominis) & torsi pinggul Gyaku Tsuki.'
  },
  {
    key: 'sprint10m',
    order: 5,
    label: 'Akselerasi Sprint 10m',
    shortLabel: 'Sprint 10m',
    unit: 'detik',
    placeholder: 'cth. 1.82',
    higherIsBetter: false,
    norms: { Putra: [2.15, 1.65], Putri: [2.35, 1.80] },
    description: 'Akselerasi awal jarak pendek untuk menutup maai dan mengejar poin di detik akhir.',
    equipment: 'Lintasan 15m (10m tes + 5m pengereman), timing gate / stopwatch presisi / video 60fps.',
    protocol: [
      'Start berdiri dari posisi kamae kumite (kaki depan tepat di belakang garis 0m).',
      'Waktu mulai saat gerakan pertama (atau aba-aba bunyi konsisten) dan berhenti saat torso melintasi garis 10m.',
      'Lakukan 2–3 kali dengan istirahat penuh 2–3 menit, ambil waktu tercepat.'
    ],
    biomechanicsLink: 'Posterior Chain & kekakuan Tendon Achilles (akselerasi 2–5m pertama).'
  },
  {
    key: 'proAgility',
    order: 6,
    label: 'Pro Agility 5-10-5 / Lateral Cut',
    shortLabel: 'Pro Agility',
    unit: 'detik',
    placeholder: 'cth. 4.65',
    higherIsBetter: false,
    norms: { Putra: [5.30, 4.20], Putri: [5.70, 4.50] },
    description: 'Kelincahan perubahan arah, deselerasi tajam, dan dorongan lateral abductor/adductor.',
    equipment: '3 cone sejajar berjarak 5 yard / 4.57m (atau 5m konsisten), stopwatch.',
    protocol: [
      'Atlet mulai di cone tengah dalam posisi siap rendah.',
      'Lari lateral/sprint ke kanan sentuh garis 5m, berbalik penuh ke kiri sentuh garis 10m, lalu sprint kembali melewati garis tengah.',
      'Lakukan 2 percobaan (1 mulai kanan, 1 mulai kiri), istirahat 2 menit, catat waktu terbaik.'
    ],
    biomechanicsLink: 'Hip Abductors (retreat/side-step), Hip Adductors & Quadriceps Eksentrik (deceleration).'
  },
  {
    key: 'fatigueDropOff',
    order: 7,
    label: '30-Sec Technical Fatigue Drop-off',
    shortLabel: 'Drop-off 30s',
    unit: '%',
    placeholder: 'cth. 14.5',
    higherIsBetter: false,
    norms: { Putra: [34, 6], Putri: [34, 6] },
    description: 'Persentase penurunan output pukulan antara 10 detik awal vs 10 detik akhir pada tes 30 detik intensitas maksimal.',
    equipment: 'Target makiwara/samsak/mitt, stopwatch 30 detik (pakai Widget Timer Dojo), penghitung pukulan.',
    protocol: [
      'Atlet melontarkan kombinasi Kizami-Gyaku maksimal tanpa henti ke target selama 30 detik penuh.',
      'Pelatih/asisten menghitung jumlah pukulan sah pada 10 detik pertama (0–10s) dan 10 detik terakhir (20–30s).',
      'Rumus: ((Pukulan 10s Awal − Pukulan 10s Akhir) / Pukulan 10s Awal) × 100%. Semakin kecil %, daya tahan anaerobik-teknik semakin elit.'
    ],
    biomechanicsLink: 'Toleransi laktat lokal, Diafragma & daya tahan kime di menit akhir.'
  },
  {
    key: 'ksat',
    order: 8,
    label: 'KSAT (Karate Specific Aerobic Test)',
    shortLabel: 'KSAT',
    unit: 'detik',
    placeholder: 'cth. 860',
    higherIsBetter: true,
    norms: { Putra: [620, 1050], Putri: [520, 920] },
    description: 'Tes daya tahan aerobik-intermiten khusus karate (dikerjakan paling akhir karena maksimal/melelahkan). Norma Putra: Regional ~840s, Nasional ~1030s.',
    equipment: 'Heavy bag / samsak, sinyal audio interval KSAT (kerja 7 detik kombinatif, jeda aktif bertahap makin singkat).',
    protocol: [
      'Lakukan paling akhir dalam sesi tes fisik (atau hari terpisah) setelah pemulihan penuh.',
      'Atlet melakukan siklus 2 set kombinasi tetap (Kizami-Gyaku-Mawashi atau 4 pukulan-tendangan standar KSAT) dalam jendela waktu 7 detik per siklus.',
      'Interval istirahat aktif antar siklus berkurang bertahap tiap level (mulai dari jeda panjang hingga sangat singkat).',
      'Tes dihentikan ketika atlet 2 kali berturut-turut gagal menyelesaikan kombinasi dalam 7 detik atau kualitas teknik kolaps. Catat total waktu bertahan dalam detik.'
    ],
    biomechanicsLink: 'Kapasitas aerobik spesifik kumite, Diafragma & kecepatan recovery HR antar pertukaran.'
  }
];

export interface TechniqueMeta {
  key: TechniqueKey;
  label: string;
  shortLabel: string;
  cue: string;
}

export const TECHNIQUE_META: TechniqueMeta[] = [
  {
    key: 'kizamiTsuki',
    label: 'Kizami Tsuki (Jodan)',
    shortLabel: 'Kizami Tsuki',
    cue: 'Anti-telegraphing, penetrasi jarak jauh, hikite'
  },
  {
    key: 'gyakuChudan',
    label: 'Gyaku Tsuki Chudan',
    shortLabel: 'Gyaku Chudan',
    cue: 'Rotasi pinggul, penetrasi, kime'
  },
  {
    key: 'gyakuJodan',
    label: 'Gyaku Tsuki Jodan',
    shortLabel: 'Gyaku Jodan',
    cue: 'Sudut elevasi, kontrol kontak, proteksi dagu'
  },
  {
    key: 'kombinasiTangan',
    label: 'Kombinasi Tangan (Kizami-Gyaku / Ren Tsuki)',
    shortLabel: 'Kombinasi Tangan',
    cue: 'Aliran tanpa jeda & variasi level'
  },
  {
    key: 'mawashiGeri',
    label: 'Mawashi Geri (Chudan / Jodan)',
    shortLabel: 'Mawashi Geri',
    cue: 'Chamber lutut cepat, snap pinggul, stabilitas tumpuan'
  },
  {
    key: 'uraUshiroMawashi',
    label: 'Ura Mawashi / Ushiro Mawashi Geri',
    shortLabel: 'Ura / Ushiro Geri',
    cue: 'Fleksibilitas & akurasi skor 3 poin'
  },
  {
    key: 'tendanganDepan',
    label: 'Tendangan Kaki Depan (Kizami Mawashi / Mae / Yoko)',
    shortLabel: 'Tendangan Depan',
    cue: 'Stopper & pengganggu ritme'
  },
  {
    key: 'ashiBaraiNage',
    label: 'Ashi Barai & Nage Waza',
    shortLabel: 'Ashi Barai / Nage',
    cue: 'Timing sapuan/bantingan + follow-up 3 poin'
  },
  {
    key: 'timingCounter',
    label: 'Timing Counter (Deai / Sen no Sen / Go no Sen)',
    shortLabel: 'Timing Counter',
    cue: 'Memotong serangan lawan dengan presisi'
  },
  {
    key: 'pertahananGuard',
    label: 'Pertahanan, Elakan & Guard Recovery',
    shortLabel: 'Pertahanan & Guard',
    cue: 'Uke/parrying & kecepatan tutup guard usai serang'
  }
];

export interface MovementMeta {
  key: MovementKey;
  label: string;
  shortLabel: string;
  cue: string;
}

export const MOVEMENT_META: MovementMeta[] = [
  {
    key: 'footworkBounce',
    label: 'Footwork Bounce & Efisiensi Gerak',
    shortLabel: 'Footwork Bounce',
    cue: 'Elastisitas tumit, tidak flat-footed'
  },
  {
    key: 'explosiveEntry',
    label: 'Explosive Entry',
    shortLabel: 'Explosive Entry',
    cue: 'Kecepatan menutup jarak (maai) mendadak'
  },
  {
    key: 'explosiveRetreat',
    label: 'Explosive Retreat & Exit',
    shortLabel: 'Explosive Retreat',
    cue: 'Kecepatan dorongan mundur keluar jarak serang'
  },
  {
    key: 'maaiManagement',
    label: 'Maai Management',
    shortLabel: 'Maai Management',
    cue: 'Penguasaan jarak ideal serang & aman'
  },
  {
    key: 'ringControl',
    label: 'Ring Control & Cutting Angles',
    shortLabel: 'Ring Control',
    cue: 'Dominasi tengah tatami & memotong jalur lawan'
  },
  {
    key: 'feintingBaiting',
    label: 'Feinting, Baiting & Pemecah Ritme',
    shortLabel: 'Feinting & Baiting',
    cue: 'Efektivitas tipuan membuka guard lawan'
  },
  {
    key: 'adaptasiTaktis',
    label: 'Adaptasi Taktis & Match IQ',
    shortLabel: 'Adaptasi & Match IQ',
    cue: 'Membaca lawan & mengubah strategi di tengah laga'
  },
  {
    key: 'zanshinPenjualan',
    label: 'Kualitas Zanshin & Penjualan Poin',
    shortLabel: 'Zanshin & Poin',
    cue: 'Kejelasan eksekusi ke sudut pandang 4 juri'
  }
];

export interface CardioSliderMeta {
  key: CardioSliderKey;
  label: string;
  cue: string;
}

export const CARDIO_SLIDER_META: CardioSliderMeta[] = [
  {
    key: 'breathRecovery',
    label: 'Recovery Napas Antar Pertukaran / Ronde',
    cue: 'Kecepatan penurunan napas saat jeda Yame (10–15 detik)'
  },
  {
    key: 'lateSharpness',
    label: 'Ketajaman Teknik di Menit ke-2 & ke-3 (Toleransi Laktat)',
    cue: 'Kecepatan snap & kime tetap terjaga walau otot penuh laktat'
  },
  {
    key: 'decisionClarity',
    label: 'Kejernihan Keputusan di Tekanan Tinggi',
    cue: 'Tidak panik/ngawur saat ditekan lawan atau wasit'
  },
  {
    key: 'atoshiBaraku',
    label: 'Performa Detik Kritis (<15 dtk / Atoshi Baraku)',
    cue: 'Eksekusi taktik mengunci keunggulan atau mencuri poin akhir'
  },
  {
    key: 'mentalComeback',
    label: 'Mental Comeback Saat Tertinggal Poin',
    cue: 'Tetap disiplin jarak & agresif terukur saat tertinggal 0–2 atau 0–3'
  }
];

export const STRESS_PROFILES: {
  value: StressProfileType;
  label: string;
  shortLabel: string;
  summary: string;
}[] = [
  {
    value: 'diesel-second-wind',
    label: 'Diesel Engine / Bangkit Saat Agak Lelah ("Second Wind")',
    shortLabel: 'Diesel / Second Wind',
    summary: 'Butuh suhu tubuh & HR tinggi untuk menyala; makin tajam setelah melewati fase awal.'
  },
  {
    value: 'clutch-fighter',
    label: 'High-Stress Clutch Fighter (Makin Tajam Saat Tertekan)',
    shortLabel: 'Clutch Fighter',
    summary: 'Adrenalin pertandingan justru meningkatkan fokus visual dan keberanian mengambil counter.'
  },
  {
    value: 'front-runner',
    label: 'Front Runner (Meledak Awal, Rentan Drop Akhir)',
    shortLabel: 'Front Runner',
    summary: 'Sangat berbahaya di menit ke-1 (berpotensi Senshu), tetapi rentan turun output di menit ke-3.'
  },
  {
    value: 'consistent-metronome',
    label: 'Consistent Metronome (Stabil Menit 1–3)',
    shortLabel: 'Consistent Metronome',
    summary: 'Tempo, jarak, dan presisi stabil sepanjang pertandingan tanpa fluktuasi ekstrem.'
  },
  {
    value: 'pressure-sensitive',
    label: 'Pressure-Sensitive (Rentan Kaku di Tekanan)',
    shortLabel: 'Pressure-Sensitive',
    summary: 'Teknik bagus di latihan namun cenderung tegang/over-thinking saat skor ketat atau babak penentuan.'
  }
];

export const COMPETITION_WEIGHT_CLASSES: string[] = [
  '-50kg Senior Putri',
  '-55kg Senior Putri',
  '-61kg Senior Putri',
  '-68kg Senior Putri',
  '+68kg Senior Putri',
  '-60kg Senior Putra',
  '-67kg Senior Putra',
  '-75kg Senior Putra',
  '-84kg Senior Putra',
  '+84kg Senior Putra',
  '-50kg U-21 Putri',
  '-55kg U-21 Putri',
  '-61kg U-21 Putri',
  '-68kg U-21 Putri',
  '-60kg U-21 Putra',
  '-67kg U-21 Putra',
  '-75kg U-21 Putra',
  '-53kg Junior Putri',
  '-59kg Junior Putri',
  '-61kg Junior Putra',
  '-68kg Junior Putra',
  '-76kg Junior Putra'
];

export const TECHNIQUE_RUBRIC_BANDS = [
  {
    range: '9.0 – 10.0',
    label: 'Elit / Siap Juara',
    color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    criteria:
      'Tanpa telegraphing pada rekaman 60fps; kime tajam & kontrol skin-touch bersih; hikite dan guard recovery instan (<0.25s); konsisten mencetak poin melawan lawan setara.'
  },
  {
    range: '7.5 – 8.5',
    label: 'Baik / Kompetitif Nasional',
    color: 'text-blue-700 bg-blue-50 border-blue-200',
    criteria:
      'Mekanika benar dan kecepatan tinggi; sesekali ada kebocoran kecil pada jarak terlalu rapat atau saat mulai lelah; 3 dari 4 juri mudah membaca poin.'
  },
  {
    range: '5.5 – 7.0',
    label: 'Cukup / Perlu Koreksi Teknis',
    color: 'text-amber-700 bg-amber-50 border-amber-200',
    criteria:
      'Masih tampak telegraphing (bahu naik / kaki menggeser dulu), kurang penetrasi pinggul, atau guard turun seusai eksekusi sehingga rawan terkena counter.'
  },
  {
    range: '< 5.5',
    label: 'Prioritas Intervensi',
    color: 'text-red-700 bg-red-50 border-red-200',
    criteria:
      'Eksekusi belum otomatis (terutama di Weak Stance), sering meleset/kehilangan keseimbangan, atau berisiko tinggi pelanggaran C1/C2 di pertandingan.'
  }
];
