import type { MuscleItem } from '../types/kumite';

export const MUSCLE_DATABASE: MuscleItem[] = [
  {
    id: 'hip-abductors',
    name: 'Hip Abductors',
    anatomy: 'Gluteus Medius, Gluteus Minimus & Tensor Fasciae Latae (TFL)',
    category: 'Footwork & Retreat',
    mechanism:
      'Karena kuda-kuda Kumite modern bersifat menyamping (bladed stance), gerak mundur cepat (explosive retreat) dan side-step bukan dihasilkan oleh dorongan fleksi-ekstensi lurus biasa, melainkan dari dorongan lateral kaki depan menggunakan kontraksi eksplosif otot abductor pinggul.',
    gameplayImpact:
      'Mempercepat fase hit-and-out (masuk serang lalu keluar maai dalam <0.4 detik), mengunci sudut potong (cutting angles), dan mencegah atlet terkena serangan balik (go no sen / counter) setelah Kizami atau Gyaku Tsuki.',
    weaknessSigns: [
      'Atlet sering "terjebak" di dalam jarak serang lawan usai melontarkan pukulan.',
      'Lutut kaki depan kolaps ke dalam (valgus) saat mengubah arah lateral atau mundur.',
      'Waktu tes Pro Agility 5-10-5 lambat atau sering terdesak mundur ke garis Jogai.'
    ],
    exercises: [
      {
        name: 'Lateral Banded Push-Off / Skater Bound',
        dosage: '4 set × 6 rep/sisi (istirahat 90 detik)',
        focus: 'Daya ledak dorongan lateral dari posisi bladed stance'
      },
      {
        name: 'Copenhagen Side Plank + Hip Abduction',
        dosage: '3 set × 10 rep/sisi',
        focus: 'Stabilitas panggul & kekuatan isometrik-konsentrik Glute Medius'
      },
      {
        name: 'Single-Leg Lateral Hurdle Hop (Stick Landing)',
        dosage: '3 set × 5 rep/sisi',
        focus: 'Reaktivitas dorongan keluar jarak & anti-valgus lutut'
      }
    ]
  },
  {
    id: 'hip-adductors',
    name: 'Hip Adductors',
    anatomy: 'Adductor Magnus, Longus, Brevis, Pectineus & Gracilis',
    category: 'Footwork & Retreat',
    mechanism:
      'Bekerja secara eksentrik untuk menahan pelebaran kuda-kuda saat lunge dalam (Kizami/Gyaku jarak jauh) dan berkontraksi konsentrik cepat untuk menarik kaki kembali ke pusat gravitasi serta mengeksekusi switch-stance.',
    gameplayImpact:
      'Menjaga pemulihan kuda-kuda super cepat pasca-lunge, menajamkan transisi pergantian kuda-kuda (Dominant ↔ Weak Stance), dan melindungi area pangkal paha saat melakukan Ashi Barai.',
    weaknessSigns: [
      'Kuda-kuda terlalu lebar dan "terkunci" di lantai setelah lunge Kizami jauh.',
      'Gap asimetri antara Dominant Stance dan Weak Stance lebar (>15%) akibat ragu berganti sisi.',
      'Mudah kehilangan keseimbangan saat disapu lawan (Ashi Barai).'
    ],
    exercises: [
      {
        name: 'Copenhagen Adductor Plank (Short/Long Lever)',
        dosage: '3 set × 20–30 detik/sisi',
        focus: 'Kekuatan eksentrik-isometrik selangkangan & stabilitas kuda-kuda'
      },
      {
        name: 'Sliding Lateral Lunge Pull-Back',
        dosage: '3 set × 8 rep/sisi',
        focus: 'Kecepatan tarikan kaki kembali ke posisi siap usai lunge'
      },
      {
        name: 'Rapid Switch-Stance Pogos',
        dosage: '4 set × 12 detik',
        focus: 'Transisi bilateral cepat & refleks adduksi pinggul'
      }
    ]
  },
  {
    id: 'posterior-chain',
    name: 'Posterior Chain',
    anatomy: 'Gluteus Maximus, Biceps Femoris, Semitendinosus & Semimembranosus',
    category: 'Footwork & Retreat',
    mechanism:
      'Menghasilkan gaya dorong horizontal (horizontal force production) dari kaki belakang melalui ekstensi pinggul eksplosif saat explosive entry, sekaligus menjadi penggerak snap penarikan tumit pada tendangan.',
    gameplayImpact:
      'Menentukan akselerasi 2–3 meter pertama saat menutup jarak (maai) secara mendadak untuk mencuri Yuko/Senshu, serta menambah kecepatan lecutan akhir pada Mawashi dan Ura Mawashi Geri.',
    weaknessSigns: [
      'Serangan Kizami/Gyaku terasa pendek dan sering tidak sampai (short reach).',
      'Skor Standing Broad Jump dan Sprint 10m di bawah norma kelas berat.',
      'Start gerakan lambat sehingga sering didahului counter Deai lawan.'
    ],
    exercises: [
      {
        name: 'Broad Jump to Immediate Sprint 5m',
        dosage: '4 set × 4 rep (istirahat penuh 2 menit)',
        focus: 'Transfer proyeksi horizontal murni untuk explosive entry'
      },
      {
        name: 'Trap Bar / Kettlebell Explosive Swing',
        dosage: '4 set × 6 rep (kecepatan maksimal)',
        focus: 'Rate of Force Development (RFD) ekstensi pinggul'
      },
      {
        name: 'Nordic Hamstring Lowering / Razor Curl',
        dosage: '3 set × 5 rep',
        focus: 'Kekuatan eksentrik hamstring & pencegahan cedera saat tendangan tinggi'
      }
    ]
  },
  {
    id: 'calves-achilles',
    name: 'Betis & Tendon Achilles (SSC)',
    anatomy: 'Gastrocnemius, Soleus & Tendon Achilles (Stretch-Shortening Cycle)',
    category: 'Footwork & Retreat',
    mechanism:
      'Memanfaatkan energi elastis tendon Achilles melalui siklus regang-pendek (Stretch-Shortening Cycle) agar kaki memantul di atas tatami dengan waktu kontak tanah (ground contact time) di bawah 180 milidetik.',
    gameplayImpact:
      'Menciptakan bounce footwork yang ringan, ritmis, dan hemat energi sepanjang 3 menit laga; mencegah atlet terlihat flat-footed (tumit menempel penuh) saat lelah.',
    weaknessSigns: [
      'Tumit jatuh rata ke matras (flat-footed) setelah menit pertama pertandingan.',
      'Gerakan bounce terlihat berat/terlalu tinggi (wasted vertical bounce) bukan responsif.',
      'Telat bereaksi terhadap sinyal visual serangan mendadak lawan.'
    ],
    exercises: [
      {
        name: 'Ankle Stiffness Pogo Jumps (Minimal Ground Contact)',
        dosage: '4 set × 15 kontak',
        focus: 'Kekakuan tendon Achilles & waktu kontak tatami ultra-singkat'
      },
      {
        name: 'Seated Bent-Knee Soleus Calf Raise (Heavy)',
        dosage: '3 set × 10 rep',
        focus: 'Daya tahan otot Soleus yang aktif pada posisi lutut sedikit ditekuk'
      },
      {
        name: 'Reactive Split-Stance Drop & Go',
        dosage: '4 set × 5 rep/sisi',
        focus: 'Transisi instan dari bounce ke akselerasi serang'
      }
    ]
  },
  {
    id: 'rotational-core',
    name: 'Rotational Core',
    anatomy: 'Internal & External Obliques, Transverse Abdominis & Quadratus Lumborum',
    category: 'Core & Stres',
    mechanism:
      'Berperan sebagai jembatan transfer torsi kinetik (kinetic chain) dari rotasi pinggul ke bahu dan tinju pada Gyaku Tsuki, sekaligus mengunci stabilitas anti-rotasi saat pukulan mencapai kime.',
    gameplayImpact:
      'Menghasilkan ledakan Gyaku Tsuki Chudan/Jodan yang tajam dan meyakinkan 4 juri (tenaga + zanshin), serta menjaga kelancaran kombinasi tangan beruntun (Kizami-Gyaku / Ren Tsuki) tanpa bocor tenaga.',
    weaknessSigns: [
      'Pukulan Gyaku Tsuki terasa "hanya tenaga tangan" (arm-punching), pinggul tidak ikut mengunci.',
      'Skor Med Ball Rotational Throw 3kg rendah dibandingkan massa tubuh.',
      'Badan miring atau kehilangan postur saat melakukan kombinasi 2–3 pukulan cepat.'
    ],
    exercises: [
      {
        name: 'Rotational Med Ball Wall Slam (3kg, Stance Kumite)',
        dosage: '4 set × 6 rep/sisi (eksplosif)',
        focus: 'Kecepatan torsi pinggul-ke-tangan spesifik Gyaku Tsuki'
      },
      {
        name: 'Cable / Band Anti-Rotation Pallof Press Explosive',
        dosage: '3 set × 10 rep/sisi',
        focus: 'Kuncian core instan saat kime & kontrol kontak'
      },
      {
        name: 'Half-Kneeling Landmine Rotation',
        dosage: '3 set × 8 rep/sisi',
        focus: 'Kontrol deselerasi rotasi pinggul-toraks'
      }
    ]
  },
  {
    id: 'serratus-triceps',
    name: 'Serratus Anterior, Anterior Deltoid & Triceps',
    anatomy: 'Serratus Anterior, Deltoideus Anterior & Triceps Brachii',
    category: 'Pukulan/Tsuki',
    mechanism:
      'Serratus anterior menggerakkan protraksi skapula (mendorong tulang belikat maju) yang menambah jangkauan pukulan 4–7 cm secara efektif, sementara Anterior Deltoid dan Triceps mengekstensi siku tanpa mengangkat bahu terlebih dahulu.',
    gameplayImpact:
      'Meningkatkan jangkauan penetrasi Kizami Tsuki dan Gyaku Tsuki, menghilangkan telegraphing (gerakan bahu naik/siku melebar sebelum memukul), dan meningkatkan kecepatan pukulan pertama.',
    weaknessSigns: [
      'Bahu terangkat atau lengan ditarik ke belakang dulu sebelum melontarkan Kizami Tsuki.',
      'Hasil Med Ball Chest Pass 3kg lemah atau pukulan melambat di sepertiga jarak terakhir.',
      'Siku melebar keluar (chicken wing) saat melakukan Kizami-Gyaku cepat.'
    ],
    exercises: [
      {
        name: 'Explosive Med Ball Chest Pass (3kg, Split Stance)',
        dosage: '4 set × 6 rep',
        focus: 'Daya dorong horizontal bahu-triceps & protraksi skapula'
      },
      {
        name: 'Serratus Wall Slide + Banded Punch-Out (Protraction)',
        dosage: '3 set × 12 rep/sisi',
        focus: 'Aktivasi protraksi skapula tanpa elevasi bahu (anti-telegraphing)'
      },
      {
        name: 'Plyometric Clap / Incline Speed Push-Up',
        dosage: '4 set × 5 rep',
        focus: 'Kecepatan ekstensi triceps untuk snap pukulan'
      }
    ]
  },
  {
    id: 'lats-rear-delt',
    name: 'Latissimus Dorsi, Rear Deltoid & Rhomboids',
    anatomy: 'Latissimus Dorsi, Deltoideus Posterior, Rhomboid Major & Minor',
    category: 'Pukulan/Tsuki',
    mechanism:
      'Berfungsi sebagai rem eksentrik presisi (kontrol skin-touch) untuk menghentikan tinju tepat di depan target wajah tanpa berlebihan, lalu menarik lengan kembali (hikite & guard recovery) dengan kecepatan tinggi.',
    gameplayImpact:
      'Meminimalkan pelanggaran C1 (excessive contact) saat Gyaku Tsuki Jodan, mempercepat penutupan guard pasca-serang, dan mempertajam visual kime serta zanshin di mata juri.',
    weaknessSigns: [
      'Sering terkena pelanggaran C1 (Mubobi/Contact) karena gagal mengerem pukulan Jodan.',
      'Tangan depan menggantung rendah setelah memukul, membuka rahang untuk counter lawan.',
      'Hikite terlihat lemah atau tidak sinkron sehingga juri ragu mengangkat bendera.'
    ],
    exercises: [
      {
        name: 'Banded Rapid Hikite & Guard Snap Pull',
        dosage: '4 set × 10 rep/sisi',
        focus: 'Kecepatan retraksi siku & penutupan guard instan'
      },
      {
        name: 'Explosive Medicine Ball Overhead-to-Floor Slam',
        dosage: '3 set × 8 rep',
        focus: 'Daya ledak Latissimus Dorsi & pengereman ekstensi bahu'
      },
      {
        name: 'Face Pull + External Rotation (Band/Cable)',
        dosage: '3 set × 15 rep',
        focus: 'Kestabilan bahu belakang & pengereman eksentrik kontrol kontak'
      }
    ]
  },
  {
    id: 'hip-flexors',
    name: 'Hip Flexors',
    anatomy: 'Iliopsoas (Psoas Major, Iliacus) & Rectus Femoris',
    category: 'Tendangan/Geri',
    mechanism:
      'Mengangkat lutut (chambering / hiki-ashi) secara vertikal-eksplosif di atas garis pinggang tanpa harus menjatuhkan bahu ke belakang sebagai kompensasi momentum.',
    gameplayImpact:
      'Menghilangkan telegraphing pada Mawashi Geri Jodan, Ura Mawashi, dan Kizami Mawashi kaki depan; mempercepat akselerasi tendangan 3 poin (Ippon) bahkan dari jarak rapat.',
    weaknessSigns: [
      'Bahu langsung rebah ke belakang setiap kali hendak menendang kepala (mudah dibaca lawan).',
      'Tendangan Jodan terasa lambat atau sulit melewati bahu lawan yang tinggi.',
      'Tendangan kaki depan (stopper) kehilangan ketinggian di menit ke-2 dan ke-3.'
    ],
    exercises: [
      {
        name: 'Banded Explosive Knee Drive (Standing Chamber Drill)',
        dosage: '4 set × 8 rep/kaki',
        focus: 'Kecepatan chamber lutut tinggi dengan torso tetap tegak'
      },
      {
        name: 'Hanging Strict Knee-to-Chest Raise',
        dosage: '3 set × 10 rep',
        focus: 'Kekuatan Iliopsoas di rentang fleksi pinggul penuh (>90°)'
      },
      {
        name: 'Seated Straight-Leg Lift Over Mini Hurdle',
        dosage: '3 set × 10 rep/kaki',
        focus: 'Mobilitas aktif & daya tahan hip flexor untuk Ura Mawashi'
      }
    ]
  },
  {
    id: 'quadriceps-vmo',
    name: 'Quadriceps Eksentrik & VMO',
    anatomy: 'Vastus Medialis Oblique (VMO), Vastus Lateralis & Quadriceps Femoris',
    category: 'Tendangan/Geri',
    mechanism:
      'Menyerap gaya inersia horizontal secara mendadak (deceleration) melalui kontraksi eksentrik lutut depan agar atlet bisa berhenti total di depan lawan lalu memantul mundur atau mengubah sudut.',
    gameplayImpact:
      'Mencegah atlet kebablasan menabrak lawan (clinch/C2) atau keluar batas matras (Jogai), mempertajam efek tipuan (feint/baiting) dengan rem mendadak, dan menjaga kestabilan kaki tumpu.',
    weaknessSigns: [
      'Sering menabrak tubuh lawan setelah melontarkan Kizami/Gyaku (berujung C2 atau clinch).',
      'Feint tidak dipercaya lawan karena tubuh tidak punya perubahan kecepatan (stop-and-go) tajam.',
      'Sulit mengerem langkah di dekat garis batas tatami (sering kena Jogai).'
    ],
    exercises: [
      {
        name: 'Split-Squat Eccentric Drop & Freeze (3-sec Iso)',
        dosage: '4 set × 5 rep/sisi',
        focus: 'Pengereman eksentrik mendadak & stabilitas lutut VMO'
      },
      {
        name: 'Forward Sprint 3m to Hard Stop + Feint',
        dosage: '4 set × 5 rep',
        focus: 'Kontrol deselerasi spesifik maai & ketajaman baiting'
      },
      {
        name: 'Poliquin Step-Up / Slant Board Split Squat',
        dosage: '3 set × 10 rep/kaki',
        focus: 'Penguatan spesifik VMO & ketahanan tendon patela'
      }
    ]
  },
  {
    id: 'diaphragm-respiratory',
    name: 'Diafragma & Otot Pernapasan',
    anatomy: 'Diafragma, Intercostalis Internal/Eksternal & Otot Bantu Napas',
    category: 'Core & Stres',
    mechanism:
      'Mengatur tekanan intra-abdomen (IAP), efisiensi pertukaran O₂/CO₂ saat detak jantung >180 bpm, dan aktivasi sistem saraf parasimpatis (vagal brake) untuk pembuangan laktat cepat saat jeda Yame.',
    gameplayImpact:
      'Mencegah drop teknik di menit ke-2 dan ke-3 (menekan 30-Sec Fatigue Drop-off), menjaga kejernihan taktik di detik kritis Atoshi Baraku (<15 detik), dan meredam ketegangan otot akibat stres tinggi.',
    weaknessSigns: [
      'Napas pendek terengah di dada atas (chest breathing) saat jeda Yame, bahu naik-turun cepat.',
      '30-Sec Technical Fatigue Drop-off > 18% atau KSAT jauh di bawah target kompetitif.',
      'Kualitas keputusan menurun drastis dan gerakan kaku saat tertinggal poin di menit akhir.'
    ],
    exercises: [
      {
        name: 'Interval Kumite + Nasal Recovery Breathing (30s Work : 15s Yame)',
        dosage: '6–8 ronde × 30 detik intensitas 95%',
        focus: 'Pembuangan laktat & penurunan HR cepat selama jeda Yame'
      },
      {
        name: '90/90 Diaphragmatic Crocodile Breathing + Brace',
        dosage: '3 set × 8 napas dalam terkontrol (4-2-6 detik)',
        focus: 'Efisiensi diafragma & stabilitas tekanan intra-abdomen'
      },
      {
        name: 'CO₂ Tolerance / Breath-Hold Shadow Footwork',
        dosage: '4 set × 20 detik (istirahat 60 detik)',
        focus: 'Ketahanan psikofisiologis & kejernihan otak di kondisi asidosis'
      }
    ]
  }
];
