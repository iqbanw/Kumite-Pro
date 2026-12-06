import type { AthleteReport } from '../types/kumite';

export const SEED_ATHLETES: AthleteReport[] = [
  {
    id: 'pra-open-daerah-raka-01',
    athleteId: 'ath-raka-pratama',
    recordLabel: 'Pra-Kejuaraan Karate Open Daerah & Antar Dojo Raka Pratama',
    updatedAt: '2026-12-01T09:30:00.000Z',
    profile: {
      name: 'Raka Pratama',
      gender: 'Putra',
      weightClass: '-67kg Senior Putra',
      dominantStance: 'Kiri di Depan',
      phase: 'Pra-Pertandingan',
      targetEvent: 'Kejuaraan Karate Open Daerah & Antar Dojo',
      testDate: '2026-12-01',
      heightCm: 174,
      weightKg: 66.8,
      coachName: 'Sensei Hendra Wijaya',
      generalNotes:
        'Ledakan Kizami dominan sudah masuk level medali nasional. Fokus 7 hari terakhir: aktivasi priming warm-up sebelum tanding agar tidak telat panas, perbaikan dorongan lateral retreat (Hip Abductors), serta penutupan gap Weak Stance.'
    },
    matchStats: {
      yuko: 5,
      wazaAri: 1,
      ippon: 0,
      pointsConceded: 3,
      penalties: 1,
      senshu: 'Simulasi',
      matchNotes:
        'Dalam 3 ronde uji tanding simulasi, Raka tertinggal 0-2 di 45 detik pertama karena terlalu dingin, lalu membalikkan skor menjadi 7-3 di menit ke-2 dan ke-3 lewat Kizami & Gyaku cepat. Sempat kena 2 poin counter akibat lambat keluar jarak (retreat).'
    },
    physical: {
      broadJump: 254,
      sprint10m: 1.78,
      proAgility: 4.92,
      reactionTime: 188,
      medBallChest: 7.4,
      medBallRotation: 10.6,
      ksat: 920,
      fatigueDropOff: 11.5
    },
    techniques: {
      kizamiTsuki: { dominant: 9.0, weak: 6.5 },
      gyakuChudan: { dominant: 8.5, weak: 6.5 },
      gyakuJodan: { dominant: 8.0, weak: 6.0 },
      kombinasiTangan: { dominant: 8.5, weak: 6.5 },
      mawashiGeri: { dominant: 8.0, weak: 6.5 },
      uraUshiroMawashi: { dominant: 7.5, weak: 5.5 },
      tendanganDepan: { dominant: 8.0, weak: 6.5 },
      ashiBaraiNage: { dominant: 7.5, weak: 6.0 },
      timingCounter: { dominant: 8.5, weak: 6.5 },
      pertahananGuard: { dominant: 8.0, weak: 6.5 }
    },
    movement: {
      footworkBounce: 8.0,
      explosiveEntry: 8.5,
      explosiveRetreat: 6.5,
      maaiManagement: 8.0,
      ringControl: 7.5,
      feintingBaiting: 8.0,
      adaptasiTaktis: 8.5,
      zanshinPenjualan: 8.0
    },
    cardio: {
      freshPerformance: 7.0,
      fatiguedPerformance: 8.5,
      sliders: {
        breathRecovery: 8.5,
        lateSharpness: 8.5,
        decisionClarity: 8.5,
        atoshiBaraku: 9.0,
        mentalComeback: 9.0
      },
      stressProfile: 'diesel-second-wind',
      stressNotes:
        'Baru mencapai ketajaman penuh saat HR > 160 bpm dan keringat sudah keluar deras. Jika pemanasan di call-room kurang intens, 40 detik awal cenderung pasif dan rawan kehilangan Senshu.'
    },
    savedGamePlan: null
  },
  {
    id: 'laga-sirkuit-regional-nadia-02',
    athleteId: 'ath-nadia-kusuma',
    recordLabel: 'Laga-Sirkuit Karate Terbuka Regional Nadia Kusuma',
    updatedAt: '2026-12-03T16:15:00.000Z',
    profile: {
      name: 'Nadia Kusuma',
      gender: 'Putri',
      weightClass: '-55kg U-21 Putri',
      dominantStance: 'Kanan di Depan',
      phase: 'Evaluasi Pertandingan',
      targetEvent: 'Sirkuit Karate Terbuka Regional',
      testDate: '2026-12-03',
      heightCm: 163,
      weightKg: 54.4,
      coachName: 'Sensei Hendra Wijaya',
      generalNotes:
        'Kualitas teknik dua sisi (Dominant & Weak Stance) dan kontrol tengah tatami sangat matang. Kekalahan tipis 4-5 di final terjadi murni karena penurunan kapasitas aerobik-laktat di 50 detik terakhir.'
    },
    matchStats: {
      yuko: 2,
      wazaAri: 1,
      ippon: 0,
      pointsConceded: 5,
      penalties: 2,
      senshu: 'Ya',
      matchNotes:
        'Unggul cepat 4-1 hingga menit 1:45 berkat Senshu Kizami dan Waza-Ari Chudan Mawashi. Memasuki 45 detik terakhir napas terengah (chest breathing), tempo bounce turun flat-footed, kena 2 kali Gyaku dan 1 pelanggaran C2/Jogai di Atoshi Baraku.'
    },
    physical: {
      broadJump: 208,
      sprint10m: 1.94,
      proAgility: 4.82,
      reactionTime: 192,
      medBallChest: 5.7,
      medBallRotation: 8.4,
      ksat: 690,
      fatigueDropOff: 24.0
    },
    techniques: {
      kizamiTsuki: { dominant: 8.5, weak: 8.0 },
      gyakuChudan: { dominant: 8.5, weak: 8.0 },
      gyakuJodan: { dominant: 8.0, weak: 7.5 },
      kombinasiTangan: { dominant: 8.5, weak: 8.0 },
      mawashiGeri: { dominant: 9.0, weak: 8.5 },
      uraUshiroMawashi: { dominant: 8.5, weak: 7.5 },
      tendanganDepan: { dominant: 8.5, weak: 8.0 },
      ashiBaraiNage: { dominant: 8.0, weak: 7.5 },
      timingCounter: { dominant: 8.5, weak: 8.0 },
      pertahananGuard: { dominant: 8.0, weak: 7.5 }
    },
    movement: {
      footworkBounce: 8.0,
      explosiveEntry: 8.5,
      explosiveRetreat: 8.0,
      maaiManagement: 9.0,
      ringControl: 9.0,
      feintingBaiting: 8.5,
      adaptasiTaktis: 8.5,
      zanshinPenjualan: 8.5
    },
    cardio: {
      freshPerformance: 9.0,
      fatiguedPerformance: 6.5,
      sliders: {
        breathRecovery: 6.0,
        lateSharpness: 6.0,
        decisionClarity: 6.5,
        atoshiBaraku: 6.0,
        mentalComeback: 7.0
      },
      stressProfile: 'front-runner',
      stressNotes:
        'Sangat eksplosif dan presisi di 90 detik pertama (hampir selalu menang Senshu). Saat laktat menumpuk di menit akhir, cenderung menahan napas ketika bertahan dan kehilangan kejernihan mengelola keunggulan di 15 detik terakhir.'
    },
    savedGamePlan: null
  },
  {
    id: 'laga-open-daerah-raka-03',
    athleteId: 'ath-raka-pratama',
    recordLabel: 'Laga-Kejuaraan Karate Open Daerah & Antar Dojo Raka Pratama',
    updatedAt: '2026-12-14T18:10:00.000Z',
    profile: {
      name: 'Raka Pratama',
      gender: 'Putra',
      weightClass: '-67kg Senior Putra',
      dominantStance: 'Kiri di Depan',
      phase: 'Evaluasi Pertandingan',
      targetEvent: 'Kejuaraan Karate Open Daerah & Antar Dojo',
      testDate: '2026-12-14',
      heightCm: 174,
      weightKg: 66.5,
      coachName: 'Sensei Hendra Wijaya',
      generalNotes:
        'Peningkatan signifikan pasca-priming warm-up: Raka berhasil mengamankan Senshu di 35 detik pertama dan menjaga retreat lateral lebih rapi hingga babak final.'
    },
    matchStats: {
      yuko: 4,
      wazaAri: 2,
      ippon: 0,
      pointsConceded: 2,
      penalties: 0,
      senshu: 'Ya',
      matchNotes:
        'Menang 8-2 di semifinal dan 5-2 di final. Priming HR 160 bpm di call-room membuat start menit pertama jauh lebih tajam; retreat lateral hanya kebobolan 1 kali counter.'
    },
    physical: {
      broadJump: 256,
      sprint10m: 1.76,
      proAgility: 4.86,
      reactionTime: 184,
      medBallChest: 7.5,
      medBallRotation: 10.8,
      ksat: 940,
      fatigueDropOff: 10.5
    },
    techniques: {
      kizamiTsuki: { dominant: 9.0, weak: 7.0 },
      gyakuChudan: { dominant: 8.5, weak: 7.0 },
      gyakuJodan: { dominant: 8.5, weak: 6.5 },
      kombinasiTangan: { dominant: 8.5, weak: 7.0 },
      mawashiGeri: { dominant: 8.5, weak: 7.0 },
      uraUshiroMawashi: { dominant: 7.5, weak: 6.0 },
      tendanganDepan: { dominant: 8.0, weak: 7.0 },
      ashiBaraiNage: { dominant: 7.5, weak: 6.5 },
      timingCounter: { dominant: 9.0, weak: 7.0 },
      pertahananGuard: { dominant: 8.5, weak: 7.0 }
    },
    movement: {
      footworkBounce: 8.5,
      explosiveEntry: 8.5,
      explosiveRetreat: 7.5,
      maaiManagement: 8.5,
      ringControl: 8.0,
      feintingBaiting: 8.5,
      adaptasiTaktis: 8.5,
      zanshinPenjualan: 8.5
    },
    cardio: {
      freshPerformance: 8.0,
      fatiguedPerformance: 9.0,
      sliders: {
        breathRecovery: 8.5,
        lateSharpness: 9.0,
        decisionClarity: 8.5,
        atoshiBaraku: 9.0,
        mentalComeback: 9.0
      },
      stressProfile: 'diesel-second-wind',
      stressNotes:
        'Priming 10 menit sebelum naik tatami berhasil menghilangkan telat panas di menit awal sambil mempertahankan keunggulan Second Wind di menit akhir.'
    },
    savedGamePlan: null
  },
  {
    id: 'pra-sirkuit-regional-nadia-04',
    athleteId: 'ath-nadia-kusuma',
    recordLabel: 'Pra-Sirkuit Karate Terbuka Regional Nadia Kusuma',
    updatedAt: '2026-11-24T10:00:00.000Z',
    profile: {
      name: 'Nadia Kusuma',
      gender: 'Putri',
      weightClass: '-55kg U-21 Putri',
      dominantStance: 'Kanan di Depan',
      phase: 'Pra-Pertandingan',
      targetEvent: 'Sirkuit Karate Terbuka Regional',
      testDate: '2026-11-24',
      heightCm: 163,
      weightKg: 54.8,
      coachName: 'Sensei Hendra Wijaya',
      generalNotes:
        'Simulasi pra-laga menunjukkan akurasi Mawashi dan Kizami sangat tajam. Fokus utama menjelang hari-H: pacing napas hidung di jeda Yame agar tidak drop di 45 detik terakhir.'
    },
    matchStats: {
      yuko: 3,
      wazaAri: 1,
      ippon: 0,
      pointsConceded: 3,
      penalties: 1,
      senshu: 'Simulasi',
      matchNotes:
        'Dominan di 2 menit awal simulasi 3 ronde, namun mulai kehilangan bounce pada 30 detik terakhir.'
    },
    physical: {
      broadJump: 206,
      sprint10m: 1.95,
      proAgility: 4.85,
      reactionTime: 194,
      medBallChest: 5.6,
      medBallRotation: 8.3,
      ksat: 675,
      fatigueDropOff: 25.5
    },
    techniques: {
      kizamiTsuki: { dominant: 8.5, weak: 8.0 },
      gyakuChudan: { dominant: 8.5, weak: 8.0 },
      gyakuJodan: { dominant: 8.0, weak: 7.5 },
      kombinasiTangan: { dominant: 8.5, weak: 8.0 },
      mawashiGeri: { dominant: 9.0, weak: 8.5 },
      uraUshiroMawashi: { dominant: 8.0, weak: 7.5 },
      tendanganDepan: { dominant: 8.5, weak: 8.0 },
      ashiBaraiNage: { dominant: 8.0, weak: 7.5 },
      timingCounter: { dominant: 8.5, weak: 8.0 },
      pertahananGuard: { dominant: 8.0, weak: 7.5 }
    },
    movement: {
      footworkBounce: 8.0,
      explosiveEntry: 8.5,
      explosiveRetreat: 8.0,
      maaiManagement: 8.5,
      ringControl: 9.0,
      feintingBaiting: 8.5,
      adaptasiTaktis: 8.0,
      zanshinPenjualan: 8.5
    },
    cardio: {
      freshPerformance: 9.0,
      fatiguedPerformance: 6.5,
      sliders: {
        breathRecovery: 6.0,
        lateSharpness: 6.0,
        decisionClarity: 6.5,
        atoshiBaraku: 6.0,
        mentalComeback: 7.0
      },
      stressProfile: 'front-runner',
      stressNotes:
        'Perlu disiplin jeda napas diafragma setiap Yame agar kapasitas laktat terjaga hingga akhir ronde.'
    },
    savedGamePlan: null
  }
];
