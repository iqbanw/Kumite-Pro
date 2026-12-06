import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/gameplan', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
      res.status(503).json({
        error: 'AI_UNAVAILABLE',
        message: 'Kunci Gemini API tidak tersedia di lingkungan server; gunakan mode offline.'
      });
      return;
    }

    const { report, analytics } = req.body ?? {};
    if (!report?.profile?.name || !analytics) {
      res.status(400).json({
        error: 'INVALID_PAYLOAD',
        message: 'Data rapot atlet tidak lengkap.'
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });

      const diagnosedMuscles = Array.isArray(analytics.diagnoses)
        ? analytics.diagnoses
            .slice(0, 4)
            .map(
              (d: { muscle: { name: string }; triggers: { metricLabel: string; valueLabel: string }[] }) =>
                `${d.muscle.name} (${d.triggers.map((t) => `${t.metricLabel}: ${t.valueLabel}`).join(', ')})`
            )
            .join('; ')
        : 'Tidak ada defisit kritis';

      const prompt = `Kamu adalah Pelatih Kepala Karate Kumite & Spesialis Sport Science.
Susun strategi tajam, ringkas, dan praktis dalam Bahasa Indonesia berdasarkan data rapot atlet berikut:

Nama: ${report.profile.name} (${report.profile.gender}, ${report.profile.weightClass})
Fase Rapot: ${report.profile.phase}
Event Target: ${report.profile.targetEvent}
Dominant Stance: ${report.profile.dominantStance}
Indeks Kesiapan Tanding: ${analytics.readinessIndex}/100 (${analytics.readinessStatus})
Pilar: Fisik=${analytics.physicalAvg ?? 'Belum dites'}, Teknik Dominan=${analytics.dominantScore100}, Weak Stance=${analytics.weakScore100} (Gap Asimetri ${analytics.stanceAsymmetryPct}%), Tatami=${analytics.movementScore100}, Cardio & Stres=${analytics.cardioScore100}
Fatigue-Performance Shift: Segar ${report.cardio.freshPerformance}/10 -> Lelah ${report.cardio.fatiguedPerformance}/10 (Delta ${analytics.fatigueDeltaPct}%, Second Wind: ${analytics.isSecondWind ? 'YA' : 'TIDAK'})
Profil Stres: ${report.cardio.stressProfile}
Catatan Stres: ${report.cardio.stressNotes || '-'}
Statistik Laga: Yuko ${report.matchStats.yuko}, Waza-Ari ${report.matchStats.wazaAri}, Ippon ${report.matchStats.ippon}, Kebobolan ${report.matchStats.pointsConceded}, Pelanggaran ${report.matchStats.penalties}, Senshu: ${report.matchStats.senshu}
Catatan Laga: ${report.matchStats.matchNotes || '-'}
Otot Prioritas Hasil Diagnosis Biomekanika: ${diagnosedMuscles}

Berikan output JSON sesuai skema:
- summary: 2-3 kalimat ringkasan kondisi dan fokus utama atlet.
- taper7Days: tepat 3 poin konkret rencana 7 hari terakhir (H-7 s/d H-5, H-4 s/d H-3, H-2 s/d H-1).
- matchTactics: tepat 3 poin taktik pertandingan (Menit 1 / Senshu, Menit 2 / Kontrol Tatami, Menit 3 & Atoshi Baraku).
- warmupProtocol: 1 paragraf singkat protokol pemanasan pra-tanding spesifik profil stres atlet.
- mentalCue: 1 kalimat kunci psikologis yang diucapkan pelatih di pinggir tatami.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          taper7Days: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          matchTactics: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          warmupProtocol: { type: Type.STRING },
          mentalCue: { type: Type.STRING }
        },
        required: ['summary', 'taper7Days', 'matchTactics', 'warmupProtocol', 'mentalCue']
      };

      const systemInstruction =
        'Jawab khusus dalam Bahasa Indonesia profesional bidang kepelatihan Karate Kumite dan sport science. Hindari bahasa klise, fokus pada instruksi taktis dan biomekanika terukur.';

      const attempts: Array<{ model: string; useLowThinking: boolean }> = [
        { model: 'gemini-4-hydrogen', useLowThinking: true },
        { model: 'gemini-3.1-flash-lite', useLowThinking: false }
      ];

      let response = null;
      let lastError: unknown = null;

      for (const attempt of attempts) {
        try {
          response = await ai.models.generateContent({
            model: attempt.model,
            contents: prompt,
            config: {
              ...(attempt.useLowThinking
                ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
                : {}),
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema
            }
          });
          if (response?.text && response.text.trim().length > 0) {
            break;
          }
        } catch (err) {
          lastError = err;
        }
      }

      if (!response?.text) {
        throw lastError ?? new Error('Gagal menerima respons dari layanan Gemini.');
      }

      const rawText = response.text.trim();
      const parsed = JSON.parse(rawText);

      res.json({
        source: 'gemini',
        generatedAt: new Date().toISOString(),
        summary: String(parsed.summary || ''),
        taper7Days: Array.isArray(parsed.taper7Days) ? parsed.taper7Days.map(String) : [],
        matchTactics: Array.isArray(parsed.matchTactics) ? parsed.matchTactics.map(String) : [],
        warmupProtocol: String(parsed.warmupProtocol || ''),
        mentalCue: String(parsed.mentalCue || '')
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal menghubungi layanan Gemini.';
      res.status(502).json({
        error: 'GEMINI_ERROR',
        message
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KUMITE PRO server running on http://localhost:${PORT}`);
  });
}

startServer();
