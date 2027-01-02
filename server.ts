import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeReadableStream } from 'node:stream/web';
import { fileURLToPath } from 'url';
import zlib from 'zlib';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-3.5-flash-lite';
const TTS_MODEL_NAME = 'gemini-3.8-flash-lite-tts';
const TRANSCRIBE_MODEL_NAME = 'gemini-3.5-transcribe';
const MAX_TTS_CACHE = 96;
const MAX_TEXT_CACHE = 128;
const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Zephyr']);

let aiClient: GoogleGenAI | null = null;
let searchAiClient: GoogleGenAI | null = null;
let audioAiClient: GoogleGenAI | null = null;
let googleSearchCooldownUntil = 0;
const askAnswerCache = new Map<
  string,
  { text: string; sources: Array<{ url: string; title?: string }>; expiresAt: number }
>();
const ttsCache = new Map<string, Buffer>();
const reflectCache = new Map<string, string>();
const bayanCache = new Map<string, Record<string, string>>();
const duaCache = new Map<string, { data: Record<string, string>; expiresAt: number }>();
const resourceCache = new Map<
  string,
  { expiresAt: number; snippets: string[]; sources: Array<{ url: string; title?: string }> }
>();

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 15000,
        retryOptions: { attempts: 1 },
      },
    });
  }
  return aiClient;
}

function getSearchAiClient(): GoogleGenAI {
  if (!searchAiClient) {
    searchAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
        timeout: 4500,
        retryOptions: { attempts: 1 },
      },
    });
  }
  return searchAiClient;
}

function getAudioAiClient(): GoogleGenAI {
  if (!audioAiClient) {
    // Transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
    audioAiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return audioAiClient;
}

const STOP_WORDS = new Set([
  'what', 'when', 'where', 'which', 'who', 'whom', 'whose', 'why', 'how',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'am', 'do', 'does', 'did',
  'the', 'a', 'an', 'in', 'on', 'at', 'of', 'to', 'for', 'with', 'about',
  'tell', 'me', 'explain', 'give', 'can', 'you', 'please', 'say', 'mean',
  'meaning', 'and', 'or', 'from', 'that', 'this', 'my', 'your', 'it',
  'short', 'best', 'simple', 'good', 'daily', 'five', 'six', 'one', 'two', 'three', 'four', 'ten',
]);

const IRRELEVANT_WIKI_RE = /\b(lipa|album|song|discography|film|movie|tv series|episode|actress|singer|rapper|video game|footballer)\b/i;
const ISLAMIC_TERM_RE = /\b(islam|allah|quran|qur'an|hadith|sunnah|salah|salat|namaz|dua|supplication|dhikr|tasbih|wudu|ghusl|zakat|sawm|ramadan|hajj|umrah|prophet|muhammad|surah|ayah|fiqh|masjid|mosque|imam|eid|jummah|halal|haram|iman|taqwa|bismillah|ibn|shaykh|sheikh)\b/i;

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSearchKeyword(question: string): string {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return words.slice(0, 3).join(' ') || question.trim().slice(0, 40);
}

interface CuratedTopic {
  match: RegExp;
  title: string;
  summary: string;
  url: string;
}

const CURATED_ISLAMIC_RESOURCES: CuratedTopic[] = [
  {
    match: /\b(what is islam|about islam|meaning of islam|define islam)\b/i,
    title: 'Quran.com — Core Teaching of Islam',
    summary:
      'Islam is a monotheistic faith meaning peaceful submission to the one God (Allah), revealed through the Quran to Prophet Muhammad (peace be upon him) and practiced through the Five Pillars: Shahadah, Salah, Zakat, Sawm, and Hajj.',
    url: 'https://quran.com/3/19',
  },
  {
    match: /\b(five pillars|5 pillars|arkaan|arkan)\b/i,
    title: 'Sunnah.com — Hadith on the Five Pillars',
    summary:
      'The Five Pillars of Islam are: (1) Shahadah (testimony of faith), (2) Salah (five daily prayers), (3) Zakat (obligatory charity), (4) Sawm (fasting in Ramadan), and (5) Hajj (pilgrimage to Makkah once in a lifetime if able).',
    url: 'https://sunnah.com/bukhari:8',
  },
  {
    match: /\b(six articles|6 articles|pillars of faith|articles of faith)\b/i,
    title: 'Sunnah.com — Articles of Faith (Iman)',
    summary:
      'The six articles of faith are belief in Allah, His angels, His revealed books, His messengers, the Last Day, and divine decree (Qadar).',
    url: 'https://sunnah.com/muslim:8a',
  },
  {
    match: /\b(quran|qur'an|koran)\b/i,
    title: 'Quran.com — The Noble Quran',
    summary:
      'The Quran is the final revealed word of Allah sent to Prophet Muhammad (peace be upon him) through Angel Jibreel, consisting of 114 surahs in Arabic.',
    url: 'https://quran.com',
  },
  {
    match: /\b(salah|salat|namaz|right way of salah|how to pray)\b/i,
    title: 'Quran.com — Establishment of Prayer',
    summary:
      'Perform wudu, face the Qibla, make intention, say Allahu Akbar, recite Surah Al-Fatihah and a surah, bow (ruku), rise, prostrate twice (sujud), sit for Tashahhud, and end with Salam to both sides. There are 5 daily prayers: Fajr (2), Dhuhr (4), Asr (4), Maghrib (3), and Isha (4).',
    url: 'https://quran.com/2/43',
  },
  {
    match: /\b(wudu|ablution|wuzu)\b/i,
    title: 'Quran.com — How to Perform Wudu',
    summary:
      'Make intention, say Bismillah, wash hands 3x, rinse mouth and nose 3x, wash face 3x, wash arms to elbows 3x, wipe head and ears once, and wash feet to ankles 3x.',
    url: 'https://quran.com/5/6',
  },
  {
    match: /\b(dua.*anxiety|anxiety|worry|worried|stress|grief|sad|depressed)\b/i,
    title: 'Sunnah.com — Dua for Anxiety & Grief',
    summary:
      'Prophetic dua: "Allahumma inni a‘udhu bika minal-hammi wal-hazan..." (O Allah, I seek refuge in You from anxiety and sorrow, weakness and laziness, cowardice and miserliness, and being overwhelmed by debt and oppression).',
    url: 'https://sunnah.com/bukhari:6369',
  },
  {
    match: /\b(shahadah|shahada|declaration of faith|convert to islam|revert)\b/i,
    title: 'Sunnah.com — The Shahadah',
    summary:
      'Ash-hadu an la ilaha illallah, wa ash-hadu anna Muhammadan rasulullah — "I bear witness that there is no deity worthy of worship except Allah, and Muhammad is the Messenger of Allah."',
    url: 'https://sunnah.com/bukhari:8',
  },
  {
    match: /\b(fatihah|fatiha|al-fatihah|opening surah)\b/i,
    title: 'Quran.com — Surah Al-Fatihah (1:1–7)',
    summary:
      'Surah Al-Fatihah is the opening chapter of the Quran recited in every rak‘ah of Salah, praising Allah as Lord of all worlds and asking guidance to the straight path.',
    url: 'https://quran.com/1',
  },
  {
    match: /\b(ayat al-?kursi|ayatul kursi|throne verse|2:255)\b/i,
    title: 'Quran.com — Ayat al-Kursi (2:255)',
    summary:
      'Ayat al-Kursi (Surah Al-Baqarah 2:255) affirms Allah’s absolute oneness, eternal life, knowledge, and sovereignty over the heavens and the earth.',
    url: 'https://quran.com/2/255',
  },
  {
    match: /\b(zakat|charity|sadaqah)\b/i,
    title: 'Quran.com — Zakat & Charity',
    summary:
      'Zakat is an obligatory annual charity (typically 2.5% of qualifying savings held for one lunar year above the nisab threshold) given to those in need.',
    url: 'https://quran.com/9/60',
  },
  {
    match: /\b(ramadan|fasting|sawm|roza)\b/i,
    title: 'Quran.com — Fasting in Ramadan',
    summary:
      'During Ramadan, able adult Muslims fast from dawn (Fajr) until sunset (Maghrib), refraining from food and drink while increasing prayer, charity, and Quran recitation.',
    url: 'https://quran.com/2/183',
  },
  {
    match: /\b(hajj|pilgrimage|kaaba|makkah)\b/i,
    title: 'Quran.com — Hajj Pilgrimage',
    summary:
      'Hajj is the annual pilgrimage to Makkah in Dhul-Hijjah, obligatory once in a lifetime for every adult Muslim who is physically and financially able.',
    url: 'https://quran.com/3/97',
  },
  {
    match: /\b(tasbih|dhikr|zikr|subhanallah|alhamdulillah|astaghfirullah)\b/i,
    title: 'Sunnah.com — Daily Dhikr (Tasbih Fatimah)',
    summary:
      'After obligatory prayers, recite SubhanAllah 33 times, Alhamdulillah 33 times, and Allahu Akbar 33 times, completing 100 with La ilaha illallah wahdahu la sharika lah.',
    url: 'https://sunnah.com/muslim:597a',
  },
];

function matchCuratedIslamicResources(question: string): {
  snippets: string[];
  sources: Array<{ url: string; title?: string }>;
} {
  const snippets: string[] = [];
  const sources: Array<{ url: string; title?: string }> = [];
  const seenUrls = new Set<string>();
  for (const topic of CURATED_ISLAMIC_RESOURCES) {
    if (topic.match.test(question)) {
      snippets.push(`${topic.title}: ${topic.summary}`);
      if (!seenUrls.has(topic.url) && sources.length < 4) {
        seenUrls.add(topic.url);
        sources.push({ url: topic.url, title: topic.title });
      }
    }
  }
  return { snippets, sources };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 1100): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'DeenIslamWorldHub/1.0 (https://quran.com)',
        Accept: 'application/json',
      },
    });
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchLiveResources(question: string): Promise<{
  snippets: string[];
  sources: Array<{ url: string; title?: string }>;
}> {
  const cacheKey = question.trim().toLowerCase().slice(0, 160);
  const cached = resourceCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { snippets: cached.snippets, sources: cached.sources };
  }

  const curated = matchCuratedIslamicResources(question);
  // Instant zero-network return when curated verified sources already answer the topic
  if (curated.snippets.length > 0) {
    const result = {
      snippets: curated.snippets.slice(0, 4),
      sources: curated.sources,
    };
    resourceCache.set(cacheKey, {
      expiresAt: Date.now() + 10 * 60_000,
      ...result,
    });
    return result;
  }

  const snippets: string[] = [];
  const sources: Array<{ url: string; title?: string }> = [];
  const seenUrls = new Set<string>();
  const addSource = (url: string, title: string) => {
    if (!url || seenUrls.has(url) || sources.length >= 5) return;
    seenUrls.add(url);
    sources.push({ url, title });
  };

  const keyword = extractSearchKeyword(question);
  const wikiQuery = ISLAMIC_TERM_RE.test(question)
    ? `${question.slice(0, 100)} Islam`
    : question.slice(0, 120);
  const wikiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    wikiQuery
  )}&format=json&srlimit=3&utf8=1`;
  const quranUrl = `https://api.alquran.cloud/v1/search/${encodeURIComponent(
    keyword.split(' ')[0] || 'islam'
  )}/all/en.sahih`;

  const [wikiData, quranData] = await Promise.all([
    fetchJsonWithTimeout(wikiUrl, 1100),
    fetchJsonWithTimeout(quranUrl, 1100),
  ]);

  const wikiResults = (
    wikiData as { query?: { search?: Array<{ title?: string; snippet?: string }> } } | null
  )?.query?.search;
  if (Array.isArray(wikiResults)) {
    let addedWiki = 0;
    for (const item of wikiResults) {
      const title = item?.title?.trim();
      const snippet = item?.snippet ? stripHtmlTags(item.snippet) : '';
      if (!title || !snippet) continue;
      if (ISLAMIC_TERM_RE.test(question) && IRRELEVANT_WIKI_RE.test(`${title} ${snippet}`)) {
        continue;
      }
      snippets.push(`Wikipedia (${title}): ${snippet}`);
      addSource(
        `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
        `Wikipedia · ${title}`
      );
      addedWiki += 1;
      if (addedWiki >= 2) break;
    }
  }

  const quranMatches = (
    quranData as {
      data?: {
        matches?: Array<{
          text?: string;
          numberInSurah?: number;
          surah?: { number?: number; englishName?: string };
        }>;
      };
    } | null
  )?.data?.matches;
  if (Array.isArray(quranMatches) && quranMatches.length > 0) {
    const match = quranMatches[0];
    const surahName = match?.surah?.englishName;
    const surahNo = match?.surah?.number;
    const ayahNo = match?.numberInSurah;
    const verseText = match?.text?.trim();
    if (surahName && surahNo && ayahNo && verseText) {
      snippets.push(`Quran (${surahName} ${surahNo}:${ayahNo}): "${verseText.slice(0, 260)}"`);
      addSource(`https://quran.com/${surahNo}/${ayahNo}`, `Quran ${surahName} ${surahNo}:${ayahNo}`);
    }
  }

  const result = { snippets: snippets.slice(0, 5), sources };
  if (resourceCache.size >= MAX_TEXT_CACHE) {
    const firstKey = resourceCache.keys().next().value;
    if (firstKey) resourceCache.delete(firstKey);
  }
  resourceCache.set(cacheKey, {
    expiresAt: Date.now() + 10 * 60_000,
    ...result,
  });
  return result;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

function getApiErrorDetails(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; message?: string; code?: string };
  const rawMessage = err?.message || 'Unable to reach the AI service right now.';
  const status =
    typeof err?.status === 'number' && err.status >= 400 && err.status < 600 ? err.status : 500;

  if (
    rawMessage.includes('API_KEY_INVALID') ||
    status === 403 ||
    rawMessage.includes('PERMISSION_DENIED')
  ) {
    return {
      status: 403,
      message:
        'Please check that your Gemini API key is configured correctly in Settings > Secrets.',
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
  app.use(express.json({ limit: '12mb' }));
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('Permissions-Policy', 'microphone=(self)');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Strictly allow-listed same-origin streaming proxy for Bayan & Naat MP3 playback/offline saving
  app.get('/api/audio-proxy', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).json({ error: 'Audio URL is required.' });
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid audio URL.' });
      return;
    }

    if (parsed.protocol !== 'https:') {
      res.status(400).json({ error: 'Only HTTPS audio URLs are allowed.' });
      return;
    }

    const host = parsed.hostname.toLowerCase();
    const allowed =
      host === 'archive.org' ||
      host.endsWith('.archive.org') ||
      host === 'www.naatsharif.com' ||
      host === 'naatsharif.com' ||
      host === 'everyayah.com';

    if (!allowed) {
      res.status(403).json({ error: 'Audio host is not allowed.' });
      return;
    }

    const controller = new AbortController();
    const headerTimer = setTimeout(() => controller.abort(), 20000);
    const upstreamHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (compatible; NoorApp/1.0)',
    };
    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === 'string' && /^bytes=\d*-\d*$/.test(rangeHeader.trim())) {
      upstreamHeaders.Range = rangeHeader.trim();
    }

    try {
      const upstream = await fetch(parsed.toString(), {
        redirect: 'follow',
        signal: controller.signal,
        headers: upstreamHeaders,
      });
      clearTimeout(headerTimer);

      if ((!upstream.ok && upstream.status !== 206) || !upstream.body) {
        res.status(upstream.status || 502).json({ error: 'Could not fetch audio file.' });
        return;
      }

      const contentType = upstream.headers.get('content-type') || 'audio/mpeg';
      const contentLength = upstream.headers.get('content-length');
      const contentRange = upstream.headers.get('content-range');
      const acceptRanges = upstream.headers.get('accept-ranges');

      if (contentLength && Number(contentLength) > 150_000_000) {
        res.status(413).json({ error: 'Audio file is too large to cache offline.' });
        return;
      }

      res.status(upstream.status === 206 ? 206 : 200);
      res.setHeader(
        'Content-Type',
        contentType.startsWith('audio/') || contentType.includes('octet-stream')
          ? contentType
          : 'audio/mpeg'
      );
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);
      res.setHeader('Accept-Ranges', acceptRanges || 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=86400');

      const nodeStream = Readable.fromWeb(upstream.body as unknown as NodeReadableStream<Uint8Array>);
      const onClose = () => {
        if (!nodeStream.destroyed) nodeStream.destroy();
        controller.abort();
      };
      req.on('close', onClose);
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).json({ error: 'Audio stream interrupted.' });
        } else {
          res.end();
        }
      });
      nodeStream.on('end', () => {
        req.off('close', onClose);
      });
      nodeStream.pipe(res);
    } catch (err) {
      clearTimeout(headerTimer);
      if (!res.headersSent) {
        const isAbort = err instanceof Error && err.name === 'AbortError';
        res
          .status(isAbort ? 504 : 502)
          .json({ error: isAbort ? 'Audio host timed out.' : 'Failed to download audio file.' });
      }
    }
  });

  // Noor AI Companion — streaming Islamic Q&A (SSE)
  app.post('/api/ask', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { messages, mode, useWebSearch, preferredLanguage } = req.body as {
      messages?: ChatMessageInput[];
      mode?: string;
      useWebSearch?: boolean;
      preferredLanguage?: string;
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Please enter a question first.' });
      return;
    }

    const sanitized = messages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 2000) }))
      .filter((m) => m.content.length > 0)
      .slice(-10);

    if (sanitized.length === 0) {
      res.status(400).json({ error: 'Your question cannot be empty.' });
      return;
    }

    const modeGuidance: Record<string, string> = {
      quran: 'Focus on Quranic meaning and verse reference.',
      dua: 'Give the authentic Arabic dua with short transliteration and clear meaning.',
      fiqh: 'Give a direct, practical ruling answer (briefly note madhhab difference only if needed).',
      history: 'Give a brief, accurate Seerah or Islamic history answer.',
      general: 'Give a direct, respectful, accurate answer.',
    };

    const cleanPreferredLang =
      typeof preferredLanguage === 'string' && preferredLanguage.trim()
        ? preferredLanguage.trim().slice(0, 40)
        : '';

    const systemInstruction = [
      'You are Islamic AI Hub.',
      modeGuidance[mode || 'general'] || modeGuidance.general,
      'Give the answer IMMEDIATELY from the provided verified reference sources in 1-2 short, direct sentences (or at most 3 tiny bullets). Zero intro, zero filler, no meta commentary.',
      'Only include Arabic + transliteration + short meaning when quoting a verse or dua.',
      cleanPreferredLang && cleanPreferredLang.toLowerCase() !== 'english'
        ? `Reply in ${cleanPreferredLang} (unless the user explicitly wrote in another language).`
        : '',
    ]
      .filter(Boolean)
      .join(' ');

    const transcript = sanitized
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'User' : 'Islamic AI Hub'}: ${m.content}`)
      .join('\n\n');

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) closed = true;
    });

    const extractSources = (steps: unknown): Array<{ url: string; title?: string }> => {
      const seen = new Set<string>();
      const list: Array<{ url: string; title?: string }> = [];
      if (!Array.isArray(steps)) return list;
      for (const step of steps) {
        if (step && typeof step === 'object' && (step as { type?: string }).type === 'model_output') {
          const content = (step as { content?: unknown[] }).content;
          if (!Array.isArray(content)) continue;
          for (const block of content) {
            if (block && typeof block === 'object' && (block as { type?: string }).type === 'text') {
              const annotations = (block as { annotations?: unknown[] }).annotations;
              if (!Array.isArray(annotations)) continue;
              for (const ann of annotations) {
                if (
                  ann &&
                  typeof ann === 'object' &&
                  (ann as { type?: string }).type === 'url_citation' &&
                  typeof (ann as { url?: string }).url === 'string'
                ) {
                  const url = (ann as { url: string }).url;
                  if (seen.has(url)) continue;
                  seen.add(url);
                  const title = (ann as { title?: string }).title;
                  list.push({ url, ...(title ? { title } : {}) });
                  if (list.length >= 5) return list;
                }
              }
            }
          }
        }
      }
      return list;
    };

    const lastUserQuestion =
      [...sanitized].reverse().find((m) => m.role === 'user')?.content || sanitized[0].content;

    // Fast path: serve identical single-turn questions from short-TTL in-memory cache (<10ms)
    const isSingleTurn = sanitized.length === 1;
    const answerCacheKey = `${mode || 'general'}|${(cleanPreferredLang || 'en').toLowerCase()}|${lastUserQuestion.trim().toLowerCase()}`;
    if (isSingleTurn) {
      const cachedAnswer = askAnswerCache.get(answerCacheKey);
      if (cachedAnswer && Date.now() < cachedAnswer.expiresAt) {
        if (cachedAnswer.sources.length > 0) {
          res.write(`data: ${JSON.stringify({ type: 'sources', sources: cachedAnswer.sources })}\n\n`);
        }
        res.write(`data: ${JSON.stringify({ type: 'delta', text: cachedAnswer.text })}\n\n`);
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        res.end();
        return;
      }
    }

    let emittedSourcesKey = '';
    const emitSourcesNow = (sources: Array<{ url: string; title?: string }>) => {
      if (closed || sources.length === 0) return;
      const key = sources.map((s) => s.url).join('|');
      if (key === emittedSourcesKey) return;
      emittedSourcesKey = key;
      res.write(`data: ${JSON.stringify({ type: 'sources', sources })}\n\n`);
    };

    const runStream = async (
      enableSearch: boolean,
      resourceContext?: string[]
    ): Promise<{ emitted: boolean; text: string; sources: Array<{ url: string; title?: string }> }> => {
      const client = enableSearch ? getSearchAiClient() : getAiClient();
      const groundedInput =
        resourceContext && resourceContext.length > 0
          ? `Verified sources:\n${resourceContext.map((s) => `- ${s}`).join('\n')}\n\nQuestion:\n${transcript}`
          : transcript;

      const stream = await client.interactions.create(
        {
          model: MODEL_NAME,
          input: groundedInput,
          system_instruction: systemInstruction,
          ...(enableSearch ? { tools: [{ type: 'google_search' as const }] } : {}),
          stream: true,
          store: false,
        },
        {
          maxRetries: 0,
          timeout: enableSearch ? 1400 : 8000,
        }
      );

      let emitted = false;
      let fullText = '';
      let sources: Array<{ url: string; title?: string }> = [];
      for await (const event of stream) {
        if (closed) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          emitted = true;
          fullText += event.delta.text;
          res.write(`data: ${JSON.stringify({ type: 'delta', text: event.delta.text })}\n\n`);
        }
        if (event.event_type === 'interaction.completed' && event.interaction?.steps) {
          sources = extractSources(event.interaction.steps);
        }
      }
      return { emitted, text: fullText, sources };
    };

    try {
      const wantsSearch = useWebSearch !== false;
      let result: { emitted: boolean; text: string; sources: Array<{ url: string; title?: string }> } = {
        emitted: false,
        text: '',
        sources: [],
      };

      // 1. Instant source-first path: curated verified sources resolve in 0ms
      const curated = matchCuratedIslamicResources(lastUserQuestion);
      const resourcePromise =
        curated.snippets.length > 0
          ? Promise.resolve(curated)
          : fetchLiveResources(lastUserQuestion);

      let resources =
        curated.snippets.length > 0
          ? curated
          : await Promise.race([
              resourcePromise,
              new Promise<{ snippets: string[]; sources: Array<{ url: string; title?: string }> }>((resolve) =>
                setTimeout(() => resolve({ snippets: [], sources: [] }), 900)
              ),
            ]);

      // Emit verified sources IMMEDIATELY so the user sees them while the answer streams
      if (resources.sources.length > 0) {
        emitSourcesNow(resources.sources);
      }

      // 2. Stream directly from verified sources (skips slow Google Search roundtrips/429s)
      if (!closed) {
        try {
          const groundedResult = await runStream(false, resources.snippets);
          result = {
            emitted: groundedResult.emitted,
            text: groundedResult.text,
            sources:
              groundedResult.sources.length > 0 ? groundedResult.sources : resources.sources,
          };
        } catch {
          const settled = resources.snippets.length > 0 ? resources : await resourcePromise;
          if (settled.sources.length > 0) {
            emitSourcesNow(settled.sources);
          }
          const curatedText = settled.snippets
            .slice(0, 2)
            .map((line) => line.replace(/^[^:]+:\s*/, ''))
            .join(' ');
          if (curatedText) {
            res.write(`data: ${JSON.stringify({ type: 'delta', text: curatedText })}\n\n`);
            result = { emitted: true, text: curatedText, sources: settled.sources };
          }
        }
      }

      // 3. Only try Google Search if the direct fast stream failed to emit anything
      if (!result.emitted && !closed && wantsSearch && Date.now() >= googleSearchCooldownUntil) {
        try {
          result = await runStream(true);
        } catch (searchErr) {
          const msg = searchErr instanceof Error ? searchErr.message : '';
          const status = (searchErr as { status?: number })?.status;
          if (
            status === 429 ||
            status === 400 ||
            status === 408 ||
            msg.includes('429') ||
            msg.includes('too_many_requests') ||
            msg.includes('RESOURCE_EXHAUSTED') ||
            msg.toLowerCase().includes('timeout') ||
            msg.toLowerCase().includes('abort')
          ) {
            googleSearchCooldownUntil = Date.now() + 300_000;
          } else {
            googleSearchCooldownUntil = Date.now() + 60_000;
          }
        }
      }

      // If no sources were sent yet, attach any late-resolved live sources before closing
      if (!closed && result.sources.length === 0) {
        const late = await Promise.race([
          resourcePromise,
          new Promise<{ snippets: string[]; sources: Array<{ url: string; title?: string }> }>((resolve) =>
            setTimeout(() => resolve({ snippets: [], sources: [] }), 150)
          ),
        ]);
        if (late.sources.length > 0) {
          result.sources = late.sources;
        }
      }

      if (!closed) {
        if (!result.emitted) {
          res.write(
            `data: ${JSON.stringify({
              type: 'delta',
              text: 'I could not reach live AI right now. Please try again in a moment.',
            })}\n\n`
          );
        } else if (isSingleTurn && result.text.trim()) {
          if (askAnswerCache.size > 150) {
            const firstKey = askAnswerCache.keys().next().value;
            if (firstKey) askAnswerCache.delete(firstKey);
          }
          askAnswerCache.set(answerCacheKey, {
            text: result.text,
            sources: result.sources,
            expiresAt: Date.now() + 600_000,
          });
        }
        emitSourcesNow(result.sources);
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        res.end();
      }
    } catch (error) {
      if (!closed) {
        const details = getApiErrorDetails(error);
        res.write(`data: ${JSON.stringify({ type: 'error', message: details.message })}\n\n`);
        res.end();
      }
    }
  });

  // Noor — Verse of the Day reflection
  app.post('/api/reflect', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { reference, arabic, translation } = req.body as {
      reference?: string;
      arabic?: string;
      translation?: string;
    };

    if (!translation || typeof translation !== 'string') {
      res.status(400).json({ error: 'Verse translation is required.' });
      return;
    }

    const refKey = crypto
      .createHash('sha256')
      .update(`${reference || ''}|${translation}`)
      .digest('hex');
    const cachedReflection = reflectCache.get(refKey);
    if (cachedReflection) {
      res.json({ reflection: cachedReflection });
      return;
    }

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Write a gentle, serene 2-paragraph reflection on ${String(reference || 'this Quran verse').slice(0, 120)}:\n${String(arabic || '').slice(0, 500)}\n"${translation.slice(0, 600)}"\nOffer one small practical action to live by it today.`,
        system_instruction:
          'You are Islamic AI Hub, a warm and grounded Islamic companion. Write calm, clear, non-preachy reflections in plain prose.',
        store: false,
      });

      const reflection = interaction.output_text?.trim() || '';
      if (reflection) {
        if (reflectCache.size >= MAX_TEXT_CACHE) {
          const oldest = reflectCache.keys().next().value;
          if (oldest) reflectCache.delete(oldest);
        }
        reflectCache.set(refKey, reflection);
      }
      res.json({ reflection });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Noor — Personal Dua Finder
  app.post('/api/dua', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { situation, preferredLanguage } = req.body as {
      situation?: string;
      preferredLanguage?: string;
    };
    const cleanSituation = typeof situation === 'string' ? situation.trim().slice(0, 500) : '';
    const cleanPreferredLang =
      typeof preferredLanguage === 'string' && preferredLanguage.trim()
        ? preferredLanguage.trim().slice(0, 40)
        : 'English';
    if (!cleanSituation) {
      res.status(400).json({ error: 'Please describe what you would like to pray for.' });
      return;
    }

    const safeParseJsonObject = (raw?: string | null): Record<string, string> => {
      if (!raw) return {};
      const cleaned = raw
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      try {
        const val = JSON.parse(cleaned);
        return val && typeof val === 'object' ? (val as Record<string, string>) : {};
      } catch {
        return {};
      }
    };

    const duaCacheKey = `${cleanPreferredLang.toLowerCase()}::${cleanSituation.toLowerCase()}`;
    const cachedDua = duaCache.get(duaCacheKey);
    if (cachedDua && Date.now() < cachedDua.expiresAt) {
      res.json(cachedDua.data);
      return;
    }

    try {
      const interaction = await getAiClient().interactions.create(
        {
          model: MODEL_NAME,
          input: `Give one short, authentic Islamic dua for: "${cleanSituation}". Title, translation, and 1-sentence reflection in ${cleanPreferredLang}.`,
          system_instruction:
            'You are Islamic AI Hub. Return concise valid JSON matching the schema. Prefer authentic Quranic or Prophetic duas.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                arabic: { type: 'string' },
                transliteration: { type: 'string' },
                translation: { type: 'string' },
                source: { type: 'string' },
                reflection: { type: 'string' },
              },
              required: ['title', 'arabic', 'transliteration', 'translation', 'source', 'reflection'],
            },
          },
          store: false,
        },
        { maxRetries: 0, timeout: 9000 }
      );

      const parsed = safeParseJsonObject(interaction.output_text);
      const result = {
        title: parsed.title || 'Supplication for Ease',
        arabic: parsed.arabic || '',
        transliteration: parsed.transliteration || '',
        translation: parsed.translation || '',
        source: parsed.source || 'Quranic & Prophetic tradition',
        reflection: parsed.reflection || '',
      };
      if (result.arabic || result.translation) {
        if (duaCache.size >= MAX_TEXT_CACHE) {
          const oldest = duaCache.keys().next().value;
          if (oldest) duaCache.delete(oldest);
        }
        duaCache.set(duaCacheKey, { data: result, expiresAt: Date.now() + 600_000 });
      }
      res.json(result);
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Fast cached translation endpoint for all world languages (Duas, reflections, UI texts)
  const worldTranslationCache = new Map<string, string>();
  app.post('/api/translate', async (req: Request, res: Response) => {
    const { text, targetLanguage } = req.body as {
      text?: string;
      targetLanguage?: string;
    };
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 2000) : '';
    const cleanTarget =
      typeof targetLanguage === 'string' && targetLanguage.trim()
        ? targetLanguage.trim().slice(0, 48)
        : 'English';

    if (!cleanText) {
      res.status(400).json({ error: 'Please provide text to translate.' });
      return;
    }
    if (cleanTarget.toLowerCase() === 'english') {
      res.json({ translated: cleanText });
      return;
    }

    const cacheKey = `${cleanTarget.toLowerCase()}::${cleanText}`;
    const cached = worldTranslationCache.get(cacheKey);
    if (cached) {
      res.json({ translated: cached });
      return;
    }

    if (!ensureApiKey(res)) return;

    try {
      const interaction = await getAiClient().interactions.create(
        {
          model: MODEL_NAME,
          input: `Translate the following Islamic text accurately and respectfully into natural ${cleanTarget}. Return ONLY the translated text with no quotes, intro, or notes:\n\n${cleanText}`,
          system_instruction:
            'You are a careful, respectful translator for Islamic prayers and texts. Preserve religious meaning accurately and output strictly the translated text in the requested language script.',
          store: false,
        },
        { maxRetries: 1, timeout: 12000 }
      );
      const translated = (interaction.output_text || '').trim() || cleanText;
      if (worldTranslationCache.size > 400) {
        const firstKey = worldTranslationCache.keys().next().value;
        if (firstKey) worldTranslationCache.delete(firstKey);
      }
      worldTranslationCache.set(cacheKey, translated);
      res.json({ translated });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Noor — Multilingual recitation & Bayanat TTS
  app.post('/api/tts', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { text, lang, voice } = req.body as { text?: string; lang?: string; voice?: string };
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 1500) : '';
    if (!cleanText) {
      res.status(400).json({ error: 'Text is required for audio recitation.' });
      return;
    }

    const langMap: Record<string, string> = {
      ar: 'ar-SA',
      ur: 'ur-PK',
      ps: 'ps-AF',
      en: 'en-US',
      tr: 'tr-TR',
      ms: 'ms-MY',
      id: 'id-ID',
      bn: 'bn-BD',
      hi: 'hi-IN',
      fr: 'fr-FR',
      de: 'de-DE',
    };
    const safeLang = (lang && langMap[lang]) || 'ar-SA';
    const safeVoice = voice && ALLOWED_VOICES.has(voice) ? voice : 'Charon';
    const cacheKey = crypto
      .createHash('sha256')
      .update(`noor|${safeLang}|${safeVoice}|${cleanText}`)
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
                style:
                  safeLang === 'ar-SA'
                    ? 'Recite slowly, reverently, and very clearly in Classical Arabic for a Muslim listener.'
                    : 'Deliver warmly, calmly, and respectfully like a gentle Islamic scholar giving a peaceful reminder (bayan).',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: safeLang, voice: safeVoice }],
        },
        store: false,
      });

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        res.status(502).json({ error: 'Audio recitation could not be generated.' });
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

  // Noor — Ultra-fast streaming PCM voice answer (24kHz mono 16-bit LE)
  app.post('/api/tts/stream', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { text, lang, voice } = req.body as { text?: string; lang?: string; voice?: string };
    const cleanText = typeof text === 'string' ? text.trim().slice(0, 1200) : '';
    if (!cleanText) {
      res.status(400).json({ error: 'Text is required for voice reply.' });
      return;
    }

    const langMap: Record<string, string> = {
      ar: 'ar-SA',
      ur: 'ur-PK',
      ps: 'ps-AF',
      en: 'en-US',
      tr: 'tr-TR',
      ms: 'ms-MY',
      id: 'id-ID',
      bn: 'bn-BD',
      hi: 'hi-IN',
      fr: 'fr-FR',
      de: 'de-DE',
    };
    const safeLang = (lang && langMap[lang]) || 'en-US';
    const safeVoice = voice && ALLOWED_VOICES.has(voice) ? voice : 'Charon';

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Sample-Rate', '24000');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    let closed = false;
    res.on('close', () => {
      if (!res.writableEnded) closed = true;
    });

    try {
      const stream = await getAudioAiClient().interactions.create({
        model: TTS_MODEL_NAME,
        input: [
          {
            type: 'text',
            text: cleanText,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Speak warmly, calmly, and clearly like a friendly, respectful Muslim companion answering a question.',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: safeLang, voice: safeVoice }],
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (closed) break;
        if (event.event_type === 'step.delta' && event.delta?.type === 'audio' && event.delta.data) {
          res.write(Buffer.from(event.delta.data, 'base64'));
        }
      }
      if (!closed) res.end();
    } catch {
      if (!closed) res.end();
    }
  });

  // Noor — Bayanat (Islamic reminders) tailored for any country & language
  app.post('/api/bayan', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { country, language, topic, scholarStyle } = req.body as {
      country?: string;
      language?: string;
      topic?: string;
      scholarStyle?: string;
    };

    const cleanCountry = typeof country === 'string' ? country.trim().slice(0, 80) : 'Pakistan';
    const cleanLanguage = typeof language === 'string' ? language.trim().slice(0, 40) : 'Urdu';
    const cleanTopic = typeof topic === 'string' ? topic.trim().slice(0, 180) : 'Respect, Barakah, and Character';
    const cleanStyle =
      typeof scholarStyle === 'string' && scholarStyle.trim()
        ? scholarStyle.trim().slice(0, 120)
        : 'warm, serene Friday khutbah reminder';

    const bayanKey = crypto
      .createHash('sha256')
      .update(`${cleanCountry}|${cleanLanguage}|${cleanTopic}`.toLowerCase())
      .digest('hex');
    const cachedBayan = bayanCache.get(bayanKey);
    if (cachedBayan) {
      res.json(cachedBayan);
      return;
    }

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Write a heartfelt, authentic short Islamic bayan (reminder) in ${cleanLanguage} suited for listeners in ${cleanCountry} on the topic: "${cleanTopic}". Style: ${cleanStyle}. Also provide a concise English summary and one practical takeaway.`,
        system_instruction:
          'You are Islamic AI Hub, a serene and respectful Islamic companion. Write a moving, dignified 2-3 paragraph Islamic bayan in the requested language script (starting with Bismillah or Assalamu Alaikum). Do not fabricate specific hadith numbers or impersonate a living scholar; keep it authentic, gentle, and spiritually uplifting. Return valid JSON matching the schema.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              scriptText: {
                type: 'string',
                description: 'Full 2-3 paragraph spoken bayan in the requested language script.',
              },
              englishSummary: {
                type: 'string',
                description: 'Short 2-3 sentence summary in simple English.',
              },
              takeaway: {
                type: 'string',
                description: 'One short practical action for today in English.',
              },
            },
            required: ['title', 'scriptText', 'englishSummary', 'takeaway'],
          },
        },
        store: false,
      });

      const rawBayan = (interaction.output_text || '')
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '');
      let parsed: Record<string, string> = {};
      try {
        const val = JSON.parse(rawBayan || '{}');
        if (val && typeof val === 'object') parsed = val as Record<string, string>;
      } catch {
        parsed = {};
      }
      const result = {
        title: parsed.title || cleanTopic,
        scriptText: parsed.scriptText || '',
        englishSummary: parsed.englishSummary || '',
        takeaway: parsed.takeaway || '',
      };
      if (result.scriptText) {
        if (bayanCache.size >= MAX_TEXT_CACHE) {
          const oldest = bayanCache.keys().next().value;
          if (oldest) bayanCache.delete(oldest);
        }
        bayanCache.set(bayanKey, result);
      }
      res.json(result);
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Noor — Multilingual voice transcription for Ask Noor (English, Urdu, Pashto, Arabic)
  app.post('/api/noor/transcribe', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { audioBase64, mimeType } = req.body as {
      audioBase64?: string;
      mimeType?: string;
    };

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Audio recording data is required.' });
      return;
    }

    const rawMime =
      typeof mimeType === 'string' && /^audio\/[a-z0-9.+-]+/i.test(mimeType)
        ? mimeType.split(';')[0].trim().toLowerCase()
        : 'audio/webm';
    const mimeAliases: Record<string, string> = {
      'audio/x-m4a': 'audio/mp4',
      'audio/m4a': 'audio/mp4',
      'audio/x-wav': 'audio/wav',
      'audio/wave': 'audio/wav',
      'audio/mp3': 'audio/mpeg',
    };
    const cleanMime = mimeAliases[rawMime] || rawMime;
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1].trim() : audioBase64.trim();

    try {
      const interaction = await getAudioAiClient().interactions.create({
        model: TRANSCRIBE_MODEL_NAME,
        input: [
          {
            type: 'audio',
            data: cleanBase64,
            mime_type: cleanMime,
          },
          {
            type: 'text',
            text: 'Transcribe the spoken question verbatim in whatever language was spoken (English, Urdu, Pashto, or Arabic). Return only the spoken words with natural punctuation, nothing else.',
          },
        ],
        store: false,
      });

      const transcript = interaction.output_text?.trim() || '';
      res.json({ transcript });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Conversational English Coach with structured grammar & phrasing feedback
  app.post('/api/english/chat', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { messages, scenarioTitle, scenarioPrompt, level, hintLanguage } = req.body as {
      messages?: ChatMessageInput[];
      scenarioTitle?: string;
      scenarioPrompt?: string;
      level?: 'Beginner' | 'Intermediate' | 'Advanced';
      hintLanguage?: 'en' | 'ur' | 'ps';
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Please say or type a message first.' });
      return;
    }

    const sanitized = messages
      .filter(
        (m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
      )
      .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1500) }))
      .filter((m) => m.content.length > 0)
      .slice(-14);

    if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
      res.status(400).json({ error: 'Your latest message cannot be empty.' });
      return;
    }

    const activeLevel =
      level === 'Beginner' || level === 'Advanced' ? level : 'Intermediate';
    const contextLine = scenarioPrompt
      ? `Roleplay scenario: ${String(scenarioTitle || 'Everyday English').slice(0, 120)}. ${String(scenarioPrompt).slice(0, 500)}`
      : 'Free everyday English conversation practice.';

    const hintRule =
      hintLanguage === 'ur'
        ? 'In `tip`, give the short English tip followed by a brief friendly Urdu explanation in Urdu script.'
        : hintLanguage === 'ps'
          ? 'In `tip`, give the short English tip followed by a brief friendly Pashto explanation in Pashto script.'
          : 'Write `tip` in clear, simple English.';

    const systemInstruction = [
      'You are an encouraging, natural native-level English speaking coach on SpeakFluent.',
      contextLine,
      `Learner level: ${activeLevel}. Match your vocabulary and sentence length to this level.`,
      'Respond naturally to the learner in 1–2 short spoken sentences in `reply`, ending with one simple follow-up question for fast speaking practice.',
      'Carefully review ONLY the learner’s latest message for real grammar, word choice, or phrasing improvements.',
      'If the learner’s latest message is already completely natural, set `corrected` to an empty string and praise briefly in `tip`.',
      hintRule,
      'Return valid JSON matching the schema.',
    ].join(' ');

    const transcript = sanitized
      .map((m) => `${m.role === 'user' ? 'Learner' : 'Coach'}: ${m.content}`)
      .join('\n');

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Conversation so far:\n${transcript}\n\nRespond as the Coach and give brief helpful feedback on the Learner's latest message.`,
        system_instruction: systemInstruction,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: {
                type: 'string',
                description: 'Natural 1-2 short spoken sentences continuing the conversation.',
              },
              corrected: {
                type: 'string',
                description:
                  'A cleaner, natural version of the learner’s latest message. Empty string if already natural.',
              },
              tip: {
                type: 'string',
                description: 'One short, encouraging grammar or word-choice tip.',
              },
              betterPhrases: {
                type: 'array',
                items: { type: 'string' },
                description: '1 to 2 natural alternative ways a fluent speaker might say this.',
              },
              scores: {
                type: 'object',
                properties: {
                  grammar: { type: 'integer', description: '1 to 5 score' },
                  vocabulary: { type: 'integer', description: '1 to 5 score' },
                  clarity: { type: 'integer', description: '1 to 5 score' },
                },
                required: ['grammar', 'vocabulary', 'clarity'],
              },
            },
            required: ['reply', 'corrected', 'tip', 'betterPhrases', 'scores'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as {
        reply?: string;
        corrected?: string;
        tip?: string;
        betterPhrases?: string[];
        scores?: { grammar?: number; vocabulary?: number; clarity?: number };
      };

      const clamp = (n: unknown) => {
        const v = Number(n);
        if (!Number.isFinite(v)) return 4;
        return Math.min(5, Math.max(1, Math.round(v)));
      };

      res.json({
        reply: String(parsed.reply || 'That sounds great — tell me a little more about that.'),
        corrected: typeof parsed.corrected === 'string' ? parsed.corrected.trim() : '',
        tip: String(parsed.tip || 'Nice clarity! Keep practicing full sentences.'),
        betterPhrases: Array.isArray(parsed.betterPhrases)
          ? parsed.betterPhrases.map(String).filter(Boolean).slice(0, 3)
          : [],
        scores: {
          grammar: clamp(parsed.scores?.grammar),
          vocabulary: clamp(parsed.scores?.vocabulary),
          clarity: clamp(parsed.scores?.clarity),
        },
      });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Speech-to-text transcription using gemini-3.5-transcribe on v1beta
  app.post('/api/english/transcribe', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { audioBase64, mimeType } = req.body as {
      audioBase64?: string;
      mimeType?: string;
    };

    if (!audioBase64 || typeof audioBase64 !== 'string') {
      res.status(400).json({ error: 'Audio recording data is required.' });
      return;
    }

    const rawMime =
      typeof mimeType === 'string' && /^audio\/[a-z0-9.+-]+/i.test(mimeType)
        ? mimeType.split(';')[0].trim().toLowerCase()
        : 'audio/webm';
    const mimeAliases: Record<string, string> = {
      'audio/x-m4a': 'audio/mp4',
      'audio/m4a': 'audio/mp4',
      'audio/x-wav': 'audio/wav',
      'audio/wave': 'audio/wav',
      'audio/mp3': 'audio/mpeg',
    };
    const cleanMime = mimeAliases[rawMime] || rawMime;

    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1].trim() : audioBase64.trim();

    try {
      const interaction = await getAudioAiClient().interactions.create({
        model: TRANSCRIBE_MODEL_NAME,
        input: [
          {
            type: 'audio',
            data: cleanBase64,
            mime_type: cleanMime,
          },
          {
            type: 'text',
            text: 'Transcribe the English speech verbatim with natural punctuation. Return only the spoken words, nothing else.',
          },
        ],
        store: false,
      });

      const transcript = interaction.output_text?.trim() || '';
      res.json({ transcript });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Natural English Text-to-Speech using gemini-3.8-flash-lite-tts on v1beta
  app.post('/api/english/tts', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { text, voice, slow, accent } = req.body as {
      text?: string;
      voice?: string;
      slow?: boolean;
      accent?: string;
    };

    const cleanText =
      typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 1000) : '';

    if (!cleanText) {
      res.status(400).json({ error: 'Text is required to generate speech.' });
      return;
    }

    const safeVoice = voice && ALLOWED_VOICES.has(voice) ? voice : 'Kore';
    const safeAccent: 'en-US' | 'en-GB' = accent === 'en-GB' ? 'en-GB' : 'en-US';
    const accentLabel = safeAccent === 'en-GB' ? 'British English (UK)' : 'American English (US)';
    const paceStyle = slow
      ? `Speak slowly, warmly, and very clearly in ${accentLabel}, enunciating every syllable for an English language learner.`
      : `Speak naturally, warmly, and clearly in ${accentLabel} like a friendly native English coach.`;

    const cacheKey = crypto
      .createHash('sha256')
      .update(`${TTS_MODEL_NAME}|${safeAccent}|${safeVoice}|${slow ? 'slow' : 'normal'}|${cleanText}`)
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
                style: paceStyle,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: safeAccent,
              voice: safeVoice,
            },
          ],
        },
        store: false,
      });

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        res.status(502).json({ error: 'Voice audio could not be generated. Please try again.' });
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

  // Pronunciation & shadowing feedback comparing target sentence with learner transcript
  app.post('/api/english/pronounce', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { targetSentence, spokenTranscript, focusSound } = req.body as {
      targetSentence?: string;
      spokenTranscript?: string;
      focusSound?: string;
    };

    const target = typeof targetSentence === 'string' ? targetSentence.trim().slice(0, 500) : '';
    const spoken = typeof spokenTranscript === 'string' ? spokenTranscript.trim().slice(0, 500) : '';

    if (!target || !spoken) {
      res.status(400).json({ error: 'Target sentence and spoken transcript are required.' });
      return;
    }

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Target sentence: "${target}"\nLearner actually said: "${spoken}"\nFocus sound: "${String(focusSound || 'General clarity').slice(0, 80)}"\n\nCompare the two fairly, ignoring trivial punctuation/capitalization differences.`,
        system_instruction:
          'You are an encouraging English pronunciation coach. Give honest, practical word-by-word comparison and syllable-stress or mouth-position guidance. Return valid JSON matching the schema.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              accuracyPercent: {
                type: 'integer',
                description: 'Estimated accuracy from 0 to 100 based on matched words.',
              },
              summary: {
                type: 'string',
                description: 'One concise encouraging sentence summarizing how it sounded.',
              },
              wordsToPractice: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    word: { type: 'string' },
                    hint: {
                      type: 'string',
                      description: 'Short pronunciation or syllable-stress tip.',
                    },
                  },
                  required: ['word', 'hint'],
                },
              },
              rhythmTip: {
                type: 'string',
                description: 'One practical tip on linking, stress, or tongue placement.',
              },
            },
            required: ['accuracyPercent', 'summary', 'wordsToPractice', 'rhythmTip'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as {
        accuracyPercent?: number;
        summary?: string;
        wordsToPractice?: Array<{ word?: string; hint?: string }>;
        rhythmTip?: string;
      };

      const accuracy = Math.min(100, Math.max(0, Math.round(Number(parsed.accuracyPercent) || 0)));

      res.json({
        accuracyPercent: accuracy,
        summary: String(parsed.summary || 'Good effort — try shadowing the slow audio once more.'),
        wordsToPractice: Array.isArray(parsed.wordsToPractice)
          ? parsed.wordsToPractice
              .filter((item) => item && item.word)
              .slice(0, 5)
              .map((item) => ({
                word: String(item.word),
                hint: String(item.hint || 'Break it into clear syllables and stress the main vowel.'),
              }))
          : [],
        rhythmTip: String(
          parsed.rhythmTip || 'Pause briefly at commas and stress the key content words.'
        ),
      });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  // Instant sentence translation for learners (Urdu, Pashto, Hindi, Arabic, Spanish, French, English)
  app.post('/api/english/translate', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { text, targetLanguage, sourceLanguage } = req.body as {
      text?: string;
      targetLanguage?: string;
      sourceLanguage?: string;
    };

    const cleanText = typeof text === 'string' ? text.trim().slice(0, 1200) : '';
    if (!cleanText) {
      res.status(400).json({ error: 'Please enter a sentence to translate.' });
      return;
    }

    const allowedLanguages = new Set([
      'English',
      'Urdu',
      'Pashto',
      'Hindi',
      'Arabic',
      'Spanish',
      'French',
    ]);
    const target = targetLanguage && allowedLanguages.has(targetLanguage) ? targetLanguage : 'Urdu';
    const source =
      sourceLanguage && allowedLanguages.has(sourceLanguage) ? sourceLanguage : 'auto-detect';

    try {
      const interaction = await getAiClient().interactions.create({
        model: MODEL_NAME,
        input: `Translate this text from ${source} into natural, everyday ${target}:\n\n"${cleanText}"`,
        system_instruction:
          'You are an accurate, friendly language translator for English learners. Provide a natural translation in the target script, plus a short Roman/phonetic pronunciation hint when translating into Urdu, Pashto, Hindi, or Arabic (or empty string otherwise), and one short spoken example or usage tip in English.',
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translated: { type: 'string', description: 'Natural translated sentence.' },
              pronunciation: {
                type: 'string',
                description: 'Simple phonetic/Roman reading guide or empty string.',
              },
              note: {
                type: 'string',
                description: 'Brief helpful usage note in simple English.',
              },
            },
            required: ['translated', 'pronunciation', 'note'],
          },
        },
        store: false,
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as {
        translated?: string;
        pronunciation?: string;
        note?: string;
      };

      res.json({
        translated: String(parsed.translated || '').trim() || cleanText,
        pronunciation: typeof parsed.pronunciation === 'string' ? parsed.pronunciation.trim() : '',
        note: typeof parsed.note === 'string' ? parsed.note.trim() : '',
      });
    } catch (error) {
      const details = getApiErrorDetails(error);
      res.status(details.status).json({ error: details.message });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const indexHtmlPath = path.join(distPath, 'index.html');
  const isExplicitDev = process.env.NODE_ENV === 'development';
  const isProd =
    !isExplicitDev &&
    (process.env.NODE_ENV === 'production' ||
      ((Boolean(process.env.K_SERVICE) || Boolean(process.env.K_REVISION)) &&
        fs.existsSync(indexHtmlPath)));

  if (!isProd) {
    app.use('/api', (_req: Request, res: Response) => {
      res.status(404).json({ error: 'API route not found.' });
    });
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(indexHtmlPath)) {
    const compressibleExt = /\.(js|mjs|css|json|svg|html|txt|xml)$/i;
    const gzipCache = new Map<string, { mtimeMs: number; data: Buffer }>();
    app.use((req: Request, res: Response, next) => {
      if (
        req.method !== 'GET' ||
        req.path.startsWith('/api/') ||
        !compressibleExt.test(req.path) ||
        !/\bgzip\b/i.test(String(req.headers['accept-encoding'] || ''))
      ) {
        next();
        return;
      }
      const safeRel = path.normalize(req.path).replace(/^(\.\.(\/|\\|$))+/, '');
      const fullPath = path.join(distPath, safeRel);
      if (!fullPath.startsWith(distPath) || !fs.existsSync(fullPath)) {
        next();
        return;
      }
      try {
        const stat = fs.statSync(fullPath);
        if (!stat.isFile() || stat.size < 1024) {
          next();
          return;
        }
        let cached = gzipCache.get(fullPath);
        if (!cached || cached.mtimeMs !== stat.mtimeMs) {
          const raw = fs.readFileSync(fullPath);
          const gz = zlib.gzipSync(raw, { level: 6 });
          if (gzipCache.size > 80) {
            const firstKey = gzipCache.keys().next().value;
            if (firstKey) gzipCache.delete(firstKey);
          }
          cached = { mtimeMs: stat.mtimeMs, data: gz };
          gzipCache.set(fullPath, cached);
        }
        if (req.path.startsWith('/assets/')) {
          res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        } else if (req.path.startsWith('/data/')) {
          res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
        } else {
          res.setHeader('Cache-Control', 'no-cache');
        }
        res.type(path.extname(fullPath));
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(cached.data.length));
        res.send(cached.data);
      } catch {
        next();
      }
    });
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (filePath.includes(`${path.sep}data${path.sep}`)) {
            res.setHeader('Cache-Control', 'public, max-age=3600, stale-while-revalidate=86400');
          } else if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.use((req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      if (!fs.existsSync(indexHtmlPath)) {
        res.status(503).send('Application is rebuilding. Please refresh in a moment.');
        return;
      }
      res.sendFile(indexHtmlPath, (err) => {
        if (err && !res.headersSent) {
          res.status(503).send('Application is temporarily unavailable. Please refresh.');
        }
      });
    });
  } else {
    app.use((_req: Request, res: Response) => {
      res.status(503).send('Application build not found.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Islamic AI Hub server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
