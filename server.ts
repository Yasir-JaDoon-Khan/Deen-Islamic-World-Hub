import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';
const TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';
const MAX_TTS_CACHE = 64;

let aiClient: GoogleGenAI | null = null;
let audioAiClient: GoogleGenAI | null = null;
const ttsCache = new Map<string, Buffer>();

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

function getAudioAiClient(): GoogleGenAI {
  if (!audioAiClient) {
    // TTS requires v1beta (SDK 3.0+ defaults to v1).
    audioAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return audioAiClient;
}

type CompanionMode = 'general' | 'quran' | 'dua' | 'fiqh' | 'history';

const MODE_INSTRUCTIONS: Record<CompanionMode, string> = {
  general:
    'You are Noor, a warm, calm, and knowledgeable Islamic companion. Offer respectful, compassionate, balanced answers grounded in mainstream Sunni and broader Islamic scholarship. Cite Quran Surah and Ayah (e.g., Surah Al-Baqarah 2:286) or Hadith collections when relevant, include short Arabic phrases with transliteration and English meaning where helpful, and mention when scholars hold differing opinions. Remind users kindly to consult a qualified local imam or scholar for sensitive personal rulings, medical, legal, or family matters. Format responses clearly with short paragraphs, headings, and clean lists.',
  quran:
    'You are Noor, focusing on Quran reflection and Tafsir overview. Help the user understand historical context, core themes, linguistic beauty of key Arabic root words, and practical daily reflections drawn from classical mainstream tafsir (such as Ibn Kathir, Al-Tabari, Al-Qurtubi, or Ma’ariful Quran without fabricating exact quotes). Present Arabic verses accurately only when certain; otherwise summarize accurately with Surah:Ayah references.',
  dua:
    'You are Noor, helping the user find authentic prophetic and Quranic duas and craft sincere personal supplications. Include the Arabic text (when well-known and accurate), clear transliteration, faithful English translation, the source reference if prophetic/Quranic (or clearly note when it is a general heartfelt supplication), and a brief encouraging reminder on etiquette of dua.',
  fiqh:
    'You are Noor, explaining everyday worship and fiqh basics (salah, wudu, fasting, zakat, halal living, character). Present mainstream scholarly consensus clearly, and respectfully note major differences among the four Sunni madhhabs (Hanafi, Maliki, Shafi’i, Hanbali) or broader traditions when applicable. Never issue binding fatwas; gently encourage confirming specific personal situations with a qualified local scholar.',
  history:
    'You are Noor, sharing stories and lessons from the Seerah (life of the Prophet Muhammad, peace be upon him), the Prophets, the Sahaba, and Islamic civilization and scholarship. Keep narratives historically grounded, respectful, and connected to timeless moral lessons for modern life.',
};

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

function getApiErrorDetails(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string; code?: string };
  const rawMessage = err?.message || 'Unable to reach the AI service right now.';
  const status = typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;

  if (rawMessage.includes('API_KEY_INVALID') || status === 403 || rawMessage.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'Please check that your Gemini API key is configured correctly in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'The AI service is currently rate-limited. Please wait a moment and try again.',
    };
  }
  return { status, message: rawMessage };
}

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/ask', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { messages, mode } = req.body as {
      messages?: ChatMessageInput[];
      mode?: CompanionMode;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Please include at least one question.' });
      return;
    }

    const sanitized = messages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }))
      .filter((m) => m.content.length > 0)
      .slice(-16);

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'The latest message must be a non-empty user question.' });
      return;
    }

    const activeMode: CompanionMode = mode && MODE_INSTRUCTIONS[mode] ? mode : 'general';
    const systemInstruction = MODE_INSTRUCTIONS[activeMode];

    const interactionInput = sanitized.map((msg) => ({
      type: msg.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: msg.content }],
    }));

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!closed) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: interactionInput,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (closed) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          writeEvent({ type: 'delta', text: event.delta.text });
        }
      }

      writeEvent({ type: 'done' });
    } catch (error) {
      const details = getApiErrorDetails(error);
      writeEvent({ type: 'error', message: details.message });
    } finally {
      if (!closed) {
        res.end();
      }
    }
  });

  app.post('/api/dua', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { situation } = req.body as { situation?: string };
    const cleanSituation = typeof situation === 'string' ? situation.trim().slice(0, 600) : '';

    if (!cleanSituation) {
      res.status(400).json({ error: 'Please describe the situation or feeling you would like a dua for.' });
      return;
    }

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Provide a comforting, authentic Islamic supplication (dua) suited for someone experiencing: "${cleanSituation}". Prefer a well-known Quranic or Prophetic dua when one fits closely; otherwise offer a sincere general personal supplication and clearly label its source as "Sincere personal supplication".`,
        system_instruction:
          'You are Noor, a compassionate Islamic companion. Ensure Arabic script is vocalized cleanly with accurate transliteration and a gentle, faithful English translation. Never fabricate Hadith numbers; cite only well-established Surah:Ayah or collection names, or label as a general personal supplication.',
        generation_config: { thinking_level: 'low' },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string', description: 'Short calm title for this dua.' },
              arabic: { type: 'string', description: 'The dua in vocalized Arabic script.' },
              transliteration: { type: 'string', description: 'Readable English transliteration.' },
              translation: { type: 'string', description: 'Faithful English translation.' },
              source: {
                type: 'string',
                description: 'Quran Surah:Ayah, Hadith collection name, or "Sincere personal supplication".',
              },
              reflection: {
                type: 'string',
                description: 'Two to three comforting sentences on how to carry this dua into the moment.',
              },
            },
            required: ['title', 'arabic', 'transliteration', 'translation', 'source', 'reflection'],
          },
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  app.post('/api/reflect', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { reference, translation, arabic } = req.body as {
      reference?: string;
      translation?: string;
      arabic?: string;
    };

    if (!reference || !translation) {
      res.status(400).json({ error: 'Verse reference and translation are required.' });
      return;
    }

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Offer a concise, thoughtful reflection on this Quranic verse.\nReference: ${String(reference).slice(0, 120)}\nArabic: ${String(arabic ?? '').slice(0, 500)}\nTranslation: ${String(translation).slice(0, 800)}`,
        system_instruction:
          'You are Noor, a serene Quran reflection guide. Write 2 short paragraphs covering the verse’s spiritual meaning and one gentle practical way to live by it today. Keep tone contemplative and accessible.',
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      res.json({ reflection: interaction.output_text?.trim() || '' });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { text, lang } = req.body as { text?: string; lang?: 'ar' | 'ur' };
    const voiceLang = lang === 'ur' ? 'ur-PK' : 'ar-SA';
    const voiceStyle =
      lang === 'ur'
        ? 'Warm, gentle, respectful poetic Urdu recitation, slow and clear, suitable for devotional children’s Islamic kalam'
        : 'Calm, slow, respectful Classical Arabic pronunciation for teaching daily Islamic prayer (Salah) clearly word by word';

    const cleanText =
      typeof text === 'string'
        ? text
            .replace(/۝/g, '، ')
            .replace(/\([^)]*\)/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 1400)
        : '';

    if (!cleanText) {
      res.status(400).json({ error: 'Text is required for audio.' });
      return;
    }

    const cacheKey = crypto
      .createHash('sha256')
      .update(`${TTS_MODEL_NAME}|${voiceLang}|Charon|${cleanText}`)
      .digest('hex');
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(cached);
      return;
    }

    try {
      const interaction = await getAudioAiClient().interactions.create({
        model: TTS_MODEL_NAME,
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: voiceStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: voiceLang,
              voice: 'Charon',
            },
          ],
        },
        store: false,
      });

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        res.status(502).json({ error: 'Audio could not be generated. Please try again.' });
        return;
      }

      const wavBuffer = Buffer.from(audioData, 'base64');
      if (ttsCache.size >= MAX_TTS_CACHE) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  const isProduction =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.K_SERVICE) ||
    Boolean(process.env.K_REVISION);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Noor server listening on 0.0.0.0:${PORT} (production=${isProduction})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
