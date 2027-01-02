import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Download,
  ExternalLink,
  Globe,
  History,
  Loader2,
  Mic,
  Pin,
  RotateCcw,
  Search,
  Send,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { BookmarkItem, ChatMessage, ChatSource, CompanionMode } from '../types';
import { useLanguage } from '../lib/i18n';
import {
  downloadWorkspaceBackup,
  loadSavedConversations,
  saveSavedConversations,
  type SavedConversation,
} from '../lib/appSettings';
import { RichText } from './RichText';
import { AUTHENTIC_HADITHS } from '../data/hadithLibraryData';
import { CURATED_DUAS, DAILY_VERSES } from '../data/islamicData';

const ASK_CACHE_KEY = 'noor_ask_cache_v1';
const MAX_ASK_CACHE = 40;

interface CachedAnswer {
  key: string;
  content: string;
  sources?: ChatSource[];
  savedAt: string;
}

function normalizePromptKey(prompt: string, mode: CompanionMode, lang: string): string {
  return `${mode}|${lang.toLowerCase()}|${prompt.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, '').replace(/\s+/g, ' ').trim()}`;
}

function loadAskCache(): CachedAnswer[] {
  try {
    const raw = window.localStorage.getItem(ASK_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CachedAnswer[]) : [];
  } catch {
    return [];
  }
}

function saveAskCache(entry: CachedAnswer) {
  try {
    const next = [entry, ...loadAskCache().filter((item) => item.key !== entry.key)].slice(0, MAX_ASK_CACHE);
    window.localStorage.setItem(ASK_CACHE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function isSlowNetwork(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (!navigator.onLine) return true;
  const conn = (navigator as unknown as { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!conn) return false;
  return Boolean(conn.saveData || conn.effectiveType === 'slow-2g' || conn.effectiveType === '2g' || conn.effectiveType === '3g');
}

function buildOfflineReferenceReply(prompt: string): string {
  const tokens = prompt
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['what', 'when', 'where', 'with', 'about', 'does', 'that', 'this', 'from', 'how', 'why', 'can', 'you', 'the', 'and', 'for', 'are', 'islam', 'islamic'].includes(w));

  const isWhatIsIslam = /what\s+is\s+islam|about\s+islam|pillars\s+of\s+islam|basics\s+of\s+islam|who\s+is\s+allah/i.test(prompt);

  const lines: string[] = [
    '**Offline Reference (Saved on This Device)**',
    '',
    'The live AI server could not be reached right now due to weak or offline internet. Below is verified Islamic reference material built directly into Islamic AI Hub — tap **Retry** when your connection improves for a full live answer.',
    '',
  ];

  if (isWhatIsIslam) {
    lines.push(
      '**Foundations of Islam (Authentic Hadith — Sahih al-Bukhari 8 · Sahih Muslim 16):**',
      'Islam means peaceful submission to the One God (Allah). The Prophet Muhammad (peace be upon him) summarized its five core pillars:',
      '1. **Shahadah** — Testifying there is no deity worthy of worship except Allah, and Muhammad is His Messenger.',
      '2. **Salah** — Establishing the five daily prayers (Fajr, Dhuhr, Asr, Maghrib, Isha).',
      '3. **Zakah** — Giving purifying charity to those in need.',
      '4. **Sawm** — Fasting during the month of Ramadan.',
      '5. **Hajj** — Pilgrimage to the Kaaba in Makkah for those able to make the journey.',
      '',
      '**From the Noble Quran (Al-Ikhlas 112:1–4):**',
      'Say, “He is Allah, [who is] One, Allah, the Eternal Refuge. He neither begets nor is born, nor is there to Him any equivalent.”'
    );
    return lines.join('\n');
  }

  const matchedHadiths = AUTHENTIC_HADITHS.filter((h) => {
    const hay = `${h.title} ${h.translation} ${h.category} ${h.reflectionNote}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  }).slice(0, 2);

  const matchedVerses = DAILY_VERSES.filter((v) => {
    const hay = `${v.surah} ${v.translation} ${v.theme || ''}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  }).slice(0, 2);

  const matchedDuas = CURATED_DUAS.filter((d) => {
    const hay = `${d.title} ${d.translation} ${d.category}`.toLowerCase();
    return tokens.some((t) => hay.includes(t));
  }).slice(0, 1);

  if (matchedVerses.length === 0 && matchedHadiths.length === 0 && matchedDuas.length === 0) {
    const sample = AUTHENTIC_HADITHS[0];
    const verse = DAILY_VERSES[0];
    lines.push(
      `**Verified Reminder (${verse.surah} ${verse.ayah}):**`,
      `“${verse.translation}”`,
      ''
    );
    if (sample) {
      lines.push(
        `**Authentic Hadith (${sample.reference}):**`,
        `“${sample.translation}”`
      );
    }
    return lines.join('\n');
  }

  for (const v of matchedVerses) {
    lines.push(
      `**Quran — ${v.surah} (${v.ayah}):**`,
      `“${v.translation}”`,
      ''
    );
  }
  for (const h of matchedHadiths) {
    lines.push(
      `**Hadith — ${h.reference} (${h.title}):**`,
      `“${h.translation}”`,
      ''
    );
  }
  for (const d of matchedDuas) {
    lines.push(
      `**Dua — ${d.title} (${d.source}):**`,
      `“${d.translation}”`
    );
  }

  return lines.join('\n').trim();
}

interface AskAiViewProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  mode: CompanionMode;
  setMode: (m: CompanionMode) => void;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
}

const VOICE_OPTIONS = [
  { id: 'Charon', label: 'Charon (Warm)' },
  { id: 'Kore', label: 'Kore (Calm)' },
  { id: 'Zephyr', label: 'Zephyr (Gentle)' },
  { id: 'Puck', label: 'Puck (Clear)' },
] as const;

type AiVoiceId = (typeof VOICE_OPTIONS)[number]['id'];

function detectSpeechLang(text: string): string {
  if (/[\u0679\u0688\u0691\u06BA\u06D2\u06C1]/.test(text)) return 'ur';
  if (/[\u0681\u0685\u0689\u0693\u0696\u069A\u06BC\u06CD\u06D0]/.test(text)) return 'ps';
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) || []).length;
  const latinChars = (text.match(/[A-Za-z]/g) || []).length;
  if (arabicChars > 0 && arabicChars >= latinChars) return 'ar';
  return 'en';
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/[*_#`>~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 600);
}

export const AskAiView: React.FC<AskAiViewProps> = ({
  messages,
  setMessages,
  mode,
  setMode,
  pendingPrompt,
  onClearPendingPrompt,
  bookmarks,
  onToggleBookmark,
}) => {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryStatus, setRetryStatus] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<{ prompt: string; mode: CompanionMode } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [backupSaved, setBackupSaved] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyQuery, setHistoryQuery] = useState('');
  const [savedConvs, setSavedConvs] = useState<SavedConversation[]>(() => loadSavedConversations());

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Voice playback (streaming PCM via AudioContext + WAV fallback)
  const [autoSpeak, setAutoSpeak] = useState(true);
  const { language } = useLanguage();
  const [useWebSearch, setUseWebSearch] = useState(true);
  const [selectedVoice, setSelectedVoice] = useState<AiVoiceId>('Charon');
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [loadingSpeechId, setLoadingSpeechId] = useState<string | null>(null);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const pcmCacheRef = useRef<Map<string, Float32Array>>(new Map());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const speechSessionRef = useRef<number>(0);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const scrollRafRef = useRef<number | null>(null);

  useEffect(() => {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      bottomRef.current?.scrollIntoView({
        behavior: isStreaming ? 'auto' : 'smooth',
        block: 'end',
      });
    });
  }, [messages, isStreaming]);

  useEffect(() => {
    const cache = ttsCacheRef.current;
    const pcmCache = pcmCacheRef.current;
    return () => {
      abortRef.current?.abort();
      ttsAbortRef.current?.abort();
      activeSourcesRef.current.forEach((s) => {
        try {
          s.stop();
        } catch {
          // ignore
        }
      });
      activeSourcesRef.current = [];
      void audioCtxRef.current?.close().catch(() => {});
      ttsAudioRef.current?.pause();
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
      pcmCache.clear();
    };
  }, []);

  const ensureAudioContext = (): AudioContext | null => {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx({ sampleRate: 24000 });
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  };

  const stopSpeech = () => {
    speechSessionRef.current += 1;
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    activeSourcesRef.current.forEach((src) => {
      try {
        src.onended = null;
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current = [];
    ttsAudioRef.current?.pause();
    if (ttsAudioRef.current) {
      ttsAudioRef.current.currentTime = 0;
    }
    setSpeakingMsgId(null);
    setLoadingSpeechId(null);
  };

  const schedulePcmFloat32 = (
    ctx: AudioContext,
    samples: Float32Array,
    nextStartRef: { time: number },
    sessionId: number
  ) => {
    if (samples.length === 0 || sessionId !== speechSessionRef.current) return;
    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    const startAt = Math.max(ctx.currentTime + 0.04, nextStartRef.time);
    nextStartRef.time = startAt + buffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (sessionId === speechSessionRef.current && activeSourcesRef.current.length === 0) {
        setSpeakingMsgId(null);
      }
    };
    source.start(startAt);
  };

  const playWavFallback = async (
    msgId: string,
    clean: string,
    lang: string,
    voice: AiVoiceId,
    silentAutoplay?: boolean
  ) => {
    const audio = ttsAudioRef.current;
    if (!audio) return;
    const cacheKey = `${msgId}|${voice}`;
    const cached = ttsCacheRef.current.get(cacheKey);
    if (cached) {
      audio.src = cached;
      setSpeakingMsgId(msgId);
      await audio.play();
      return;
    }
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, lang, voice }),
    });
    if (!res.ok) {
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(payload.error || 'Could not play voice answer right now.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    ttsCacheRef.current.set(cacheKey, url);
    audio.src = url;
    setSpeakingMsgId(msgId);
    try {
      await audio.play();
    } catch (err) {
      setSpeakingMsgId(null);
      const errName = err instanceof Error ? err.name : '';
      if (silentAutoplay && (errName === 'NotAllowedError' || errName === 'AbortError')) {
        return;
      }
      throw err;
    }
  };

  const handleToggleSpeak = async (msg: ChatMessage, options?: { silentAutoplay?: boolean }) => {
    if (speakingMsgId === msg.id || loadingSpeechId === msg.id) {
      stopSpeech();
      return;
    }
    stopSpeech();

    const sessionId = speechSessionRef.current;
    const voice = selectedVoice;
    const cacheKey = `${msg.id}|${voice}`;
    const clean = stripMarkdownForSpeech(msg.content);
    if (!clean) return;
    const lang = detectSpeechLang(clean);

    const ctx = ensureAudioContext();
    const cachedPcm = pcmCacheRef.current.get(cacheKey);
    if (ctx && cachedPcm && cachedPcm.length > 0) {
      const nextStartRef = { time: ctx.currentTime + 0.04 };
      setSpeakingMsgId(msg.id);
      schedulePcmFloat32(ctx, cachedPcm, nextStartRef, sessionId);
      return;
    }

    setLoadingSpeechId(msg.id);
    if (!options?.silentAutoplay) {
      setErrorMsg(null);
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;

    try {
      if (ctx) {
        const res = await fetch('/api/tts/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: clean, lang, voice }),
          signal: controller.signal,
        });

        if (res.ok && res.body) {
          const reader = res.body.getReader();
          const nextStartRef = { time: ctx.currentTime + 0.05 };
          let leftover = new Uint8Array(0);
          const allFloatParts: Float32Array[] = [];
          let totalSamples = 0;
          let started = false;

          while (true) {
            const { done, value } = await reader.read();
            if (done || sessionId !== speechSessionRef.current) break;
            if (!value || value.length === 0) continue;

            const combined = new Uint8Array(leftover.length + value.length);
            combined.set(leftover, 0);
            combined.set(value, leftover.length);

            const sampleCount = Math.floor(combined.length / 2);
            const usedBytes = sampleCount * 2;
            leftover = combined.slice(usedBytes);

            if (sampleCount > 0) {
              const view = new DataView(combined.buffer, combined.byteOffset, usedBytes);
              const floats = new Float32Array(sampleCount);
              for (let i = 0; i < sampleCount; i++) {
                floats[i] = view.getInt16(i * 2, true) / 32768;
              }
              allFloatParts.push(floats);
              totalSamples += sampleCount;
              if (!started) {
                started = true;
                setLoadingSpeechId(null);
                setSpeakingMsgId(msg.id);
              }
              schedulePcmFloat32(ctx, floats, nextStartRef, sessionId);
            }
          }

          if (started && sessionId === speechSessionRef.current && totalSamples > 0) {
            const merged = new Float32Array(totalSamples);
            let offset = 0;
            for (const part of allFloatParts) {
              merged.set(part, offset);
              offset += part.length;
            }
            pcmCacheRef.current.set(cacheKey, merged);
            return;
          }
          if (sessionId !== speechSessionRef.current) return;
        }
      }

      // Fallback to standard WAV endpoint
      await playWavFallback(msg.id, clean, lang, voice, options?.silentAutoplay);
    } catch (err) {
      if (sessionId !== speechSessionRef.current) return;
      setSpeakingMsgId(null);
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'AbortError' || (options?.silentAutoplay && errName === 'NotAllowedError')) {
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Unable to play voice answer right now.');
    } finally {
      if (sessionId === speechSessionRef.current) {
        setLoadingSpeechId(null);
      }
    }
  };

  const sendMessage = async (rawPrompt: string, activeMode: CompanionMode) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isStreaming) return;

    // Unlock AudioContext right inside the user gesture so autoSpeak plays smoothly after streaming
    if (autoSpeak) {
      ensureAudioContext();
    }

    stopSpeech();
    setErrorMsg(null);
    setRetryStatus(null);
    setLastFailedPrompt(null);
    setVoiceNote(null);
    setInput('');

    const slowNet = isSlowNetwork();
    const cacheKey = normalizePromptKey(prompt, activeMode, language.name);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      mode: activeMode,
      timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };

    const assistantId = `a-${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      mode: activeMode,
      timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };

    // Keep payload compact on low internet so requests stay fast & small
    const maxHistoryMsgs = slowNet ? 6 : 14;
    const historyPayload = [...messages, userMsg].slice(-maxHistoryMsgs).map((m) => ({
      role: m.role,
      content: m.content.slice(0, 1200),
    }));

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    // If completely offline, immediately serve cached answer or verified built-in reference
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const cached = loadAskCache().find((item) => item.key === cacheKey);
      const fallbackContent = cached
        ? `${cached.content}\n\n*— Saved on this device (you appear to be offline).*`
        : buildOfflineReferenceReply(prompt);
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, content: fallbackContent, sources: cached?.sources }
            : m
        )
      );
      setLastFailedPrompt({ prompt, mode: activeMode });
      setErrorMsg('You are currently offline. Showing verified content saved on this device — tap Retry when back online.');
      setIsStreaming(false);
      abortRef.current = null;
      return;
    }

    try {
      const maxAttempts = 3;
      let response: Response | null = null;
      let lastFetchError: unknown = null;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        if (controller.signal.aborted) break;

        // Automatically use lightweight mode (no web search) on slow networks or retry attempts
        const attemptUseSearch = attempt === 1 && !slowNet && useWebSearch;
        if (attempt > 1) {
          setRetryStatus(`Weak connection — retrying (${attempt}/${maxAttempts}) in lightweight mode…`);
          await new Promise((r) => window.setTimeout(r, 900 * attempt));
          if (controller.signal.aborted) break;
        } else if (slowNet && useWebSearch) {
          setRetryStatus('Low internet detected — using lightweight mode…');
        }

        const attemptController = new AbortController();
        const timeoutMs = slowNet ? 35000 : 25000;
        const timeoutId = window.setTimeout(() => attemptController.abort(), timeoutMs);
        const onUserAbort = () => attemptController.abort();
        controller.signal.addEventListener('abort', onUserAbort, { once: true });

        try {
          const res = await fetch('/api/ask', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: historyPayload,
              mode: activeMode,
              useWebSearch: attemptUseSearch,
              preferredLanguage: language.name,
            }),
            signal: attemptController.signal,
          });
          window.clearTimeout(timeoutId);
          controller.signal.removeEventListener('abort', onUserAbort);

          if (res.ok) {
            response = res;
            break;
          }
          // Retry transient 5xx / 429 / 408 errors; stop immediately on 4xx client errors
          if (res.status >= 500 || res.status === 429 || res.status === 408) {
            lastFetchError = new Error('The server is taking longer than usual. Please retry.');
            response = res;
            continue;
          }
          response = res;
          break;
        } catch (fetchErr) {
          window.clearTimeout(timeoutId);
          controller.signal.removeEventListener('abort', onUserAbort);
          if (controller.signal.aborted) {
            throw fetchErr;
          }
          lastFetchError = fetchErr;
        }
      }

      setRetryStatus(null);

      if (!response) {
        throw lastFetchError || new Error('Unable to connect right now. Please check your connection and try again.');
      }

      if (!response.ok) {
        let serverError = 'Unable to connect right now. Please check your connection and try again.';
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) serverError = data.error;
        } catch {
          // ignore
        }
        throw new Error(serverError);
      }

      if (!response.body) {
        throw new Error('Streaming response unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullReply = '';
      let collectedSources: ChatSource[] | undefined;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const evt = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              message?: string;
              sources?: ChatSource[];
            };
            if (evt.type === 'delta' && evt.text) {
              fullReply += evt.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + evt.text } : m
                )
              );
            } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
              collectedSources = evt.sources;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, sources: evt.sources } : m
                )
              );
            } else if (evt.type === 'error') {
              throw new Error(evt.message || 'An error occurred while generating the answer.');
            }
          } catch (parseErr) {
            if (!(parseErr instanceof SyntaxError)) {
              throw parseErr;
            }
          }
        }
      }

      const trailing = buffer.trim();
      if (trailing.startsWith('data:')) {
        const jsonStr = trailing.slice(5).trim();
        if (jsonStr) {
          try {
            const evt = JSON.parse(jsonStr) as {
              type: string;
              text?: string;
              sources?: ChatSource[];
            };
            if (evt.type === 'delta' && evt.text) {
              fullReply += evt.text;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + evt.text } : m
                )
              );
            } else if (evt.type === 'sources' && Array.isArray(evt.sources)) {
              collectedSources = evt.sources;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, sources: evt.sources } : m
                )
              );
            }
          } catch {
            // ignore partial trailing chunk
          }
        }
      }

      if (fullReply.trim()) {
        saveAskCache({
          key: cacheKey,
          content: fullReply,
          sources: collectedSources,
          savedAt: new Date().toISOString(),
        });
      }

      if (autoSpeak && fullReply.trim() && !slowNet) {
        void handleToggleSpeak(
          {
            id: assistantId,
            role: 'assistant',
            content: fullReply,
            mode: activeMode,
            timestamp: '',
          },
          { silentAutoplay: true }
        );
      }
    } catch (err) {
      setRetryStatus(null);
      if ((err as Error).name === 'AbortError' && controller.signal.aborted) {
        // user stopped stream
      } else {
        const cached = loadAskCache().find((item) => item.key === cacheKey);
        const fallbackContent = cached
          ? `${cached.content}\n\n*— Saved on this device (live connection unavailable right now).*`
          : buildOfflineReferenceReply(prompt);

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId && m.content.trim().length === 0
              ? { ...m, content: fallbackContent, sources: cached?.sources }
              : m
          )
        );
        setLastFailedPrompt({ prompt, mode: activeMode });
        setErrorMsg(
          cached
            ? 'Connection was weak, so your saved answer was loaded from this device.'
            : 'Live AI could not be reached on this connection. Showing verified reference content saved on your device — tap Retry when signal improves.'
        );
      }
    } finally {
      setIsStreaming(false);
      setRetryStatus(null);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (pendingPrompt && !isStreaming) {
      const promptToSend = pendingPrompt;
      onClearPendingPrompt();
      void sendMessage(promptToSend, mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const stopRecordingStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const transcribeBlobAndAsk = async (blob: Blob) => {
    setIsTranscribing(true);
    setVoiceNote('Converting your voice to text…');
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onloadend = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Could not read audio recording.'));
        reader.readAsDataURL(blob);
      });

      const resp = await fetch('/api/noor/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: blob.type || 'audio/webm',
        }),
      });
      const data = (await resp.json()) as { transcript?: string; error?: string };
      if (!resp.ok) {
        throw new Error(data.error || 'Could not understand the voice recording.');
      }

      const spoken = (data.transcript || '').trim();
      if (!spoken) {
        setVoiceNote('No speech was heard. Tap the mic and try speaking clearly.');
        return;
      }

      setInput(spoken);
      setVoiceNote(null);
      void sendMessage(spoken, mode);
    } catch (err) {
      setVoiceNote(null);
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to transcribe your voice question right now.'
      );
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleToggleVoice = async () => {
    if (isTranscribing || isStreaming) return;

    if (isRecording && mediaRecorderRef.current) {
      if (autoSpeak) ensureAudioContext();
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    if (autoSpeak) ensureAudioContext();
    setErrorMsg(null);
    setVoiceNote(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setErrorMsg('Microphone recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeOptions = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const chosenMime =
        typeof MediaRecorder !== 'undefined'
          ? mimeOptions.find((m) => MediaRecorder.isTypeSupported?.(m)) || ''
          : '';

      const recorder = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mime });
        stopRecordingStream();
        if (blob.size > 400) {
          void transcribeBlobAndAsk(blob);
        } else {
          setVoiceNote('Recording was too short. Tap the mic, speak your question, then tap again.');
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setVoiceNote('Listening… speak in English, Urdu, Pashto, or Arabic, then tap mic again.');
    } catch {
      stopRecordingStream();
      setErrorMsg('Microphone permission was denied. Please allow mic access and try again.');
    }
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input, mode);
  };


  return (
    <div className="animate-fade-in max-w-4xl mx-auto space-y-5">
      <audio
        ref={ttsAudioRef}
        onEnded={() => setSpeakingMsgId(null)}
        onPause={() => setSpeakingMsgId(null)}
        onError={() => {
          setSpeakingMsgId(null);
          setLoadingSpeechId(null);
        }}
      />

      {/* Unified Ask AI Card */}
      <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 shadow-sm overflow-hidden">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 pt-4 pb-3 border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16">
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] leading-tight">
              Ask Islamic AI Hub
            </h1>
            <p className="text-[11px] sm:text-xs text-[#526258] dark:text-[#A6B9AF] mt-0.5">
              Ask in any language by text or voice.
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                const res = downloadWorkspaceBackup();
                if (res.ok) {
                  setBackupSaved(true);
                  window.setTimeout(() => setBackupSaved(false), 2400);
                } else {
                  setErrorMsg(res.error || 'Could not export backup on this device.');
                }
              }}
              title="Download backup of chats & saved data"
              aria-label="Backup data"
              className="min-h-[34px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              {backupSaved ? <Check className="w-3.5 h-3.5 text-[#073F2C] dark:text-[#F6DC84]" /> : <Download className="w-3.5 h-3.5" />}
              <span>{backupSaved ? 'Saved' : 'Backup'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSavedConvs(loadSavedConversations());
                setHistoryOpen((v) => !v);
              }}
              className={`min-h-[34px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                historyOpen
                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                  : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              History
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  abortRef.current?.abort();
                  stopSpeech();
                  setMessages([]);
                  setErrorMsg(null);
                }}
                className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                New chat
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Saved Conversations / Chat History Panel */}
        {historyOpen && (
          <div className="px-4 sm:px-6 py-4 bg-[#F8F2E4] dark:bg-[#041710] border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                Saved Conversations ({savedConvs.length})
              </p>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close chat history"
                className="p-1 text-[#526258] hover:text-[#0F2B21] dark:text-[#A6B9AF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {savedConvs.length > 0 && (
              <input
                type="text"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Search saved conversations…"
                className="w-full min-h-[36px] px-3 rounded-lg bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs"
              />
            )}
            {savedConvs.length === 0 ? (
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF] py-2">
                No saved conversations yet. Ask a question below and it will be saved automatically on this device.
              </p>
            ) : (
              <div className="max-h-56 overflow-y-auto space-y-1.5">
                {[...savedConvs]
                  .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0))
                  .filter((c) => {
                    const q = historyQuery.trim().toLowerCase();
                    if (!q) return true;
                    return c.title.toLowerCase().includes(q) || c.mode.toLowerCase().includes(q);
                  })
                  .map((conv) => (
                    <div
                      key={conv.id}
                      className="rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-black/[0.07] dark:border-white/[0.1] px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          abortRef.current?.abort();
                          stopSpeech();
                          setMode(conv.mode);
                          setMessages(conv.messages);
                          setHistoryOpen(false);
                        }}
                        className="min-w-0 flex-1 text-left cursor-pointer"
                      >
                        <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                          {conv.pinned ? '★ ' : ''}
                          {conv.title}
                        </p>
                        <p className="text-[10px] text-[#526258] dark:text-[#A6B9AF]">
                          {conv.mode} · {conv.messages.length} msgs
                        </p>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            const next = savedConvs.map((c) =>
                              c.id === conv.id ? { ...c, pinned: !c.pinned } : c
                            );
                            setSavedConvs(next);
                            saveSavedConversations(next);
                          }}
                          aria-label={conv.pinned ? 'Unpin conversation' : 'Pin conversation'}
                          className={`min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center cursor-pointer ${
                            conv.pinned ? 'text-[#8E6312]' : 'text-[#526258] dark:text-[#A6B9AF]'
                          }`}
                        >
                          <Pin className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = savedConvs.filter((c) => c.id !== conv.id);
                            setSavedConvs(next);
                            saveSavedConversations(next);
                          }}
                          aria-label="Delete conversation"
                          className="min-h-[28px] min-w-[28px] rounded-lg flex items-center justify-center text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Single Search + Voice Ask AI Bar & Compact Controls */}
        <div className="p-3.5 sm:p-5 space-y-2.5">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask any question…"
              className="w-full min-h-[44px] pl-9 pr-8 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs sm:text-[15px] text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 dark:placeholder:text-[#A6B9AF]/70 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35 dark:focus:ring-[#E6BD58]/40"
            />
            {input && (
              <button
                type="button"
                onClick={() => setInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526258] hover:text-[#0F2B21] dark:text-[#A6B9AF] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleToggleVoice()}
            disabled={isTranscribing || isStreaming}
            aria-label={isRecording ? 'Stop recording voice question' : 'Ask with voice microphone'}
            title={isRecording ? 'Tap to stop & ask' : 'Ask with voice'}
            className={`min-h-[46px] min-w-[46px] px-3 rounded-xl flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
              isRecording
                ? 'bg-[#B91C1C] text-white animate-pulse'
                : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#D8E6DD] dark:hover:bg-[#E6BD58]/30'
            }`}
          >
            {isTranscribing ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : isRecording ? (
              <Square className="w-4 h-4 fill-current" />
            ) : (
              <Mic className="w-5 h-5" />
            )}
          </button>

          {isStreaming ? (
            <button
              type="button"
              onClick={handleStopStream}
              className="min-h-[46px] px-4 rounded-xl bg-[#0F2B21] dark:bg-[#F7F1E2] text-white dark:text-[#041710] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="min-h-[46px] px-4 sm:px-5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="min-h-[20px]">
            {voiceNote && (
              <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] inline-flex items-center gap-2">
                {isRecording && <span className="w-2 h-2 rounded-full bg-[#B91C1C] animate-pulse" />}
                {voiceNote}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setUseWebSearch((v) => !v)}
              className={`min-h-[30px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                useWebSearch
                  ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84]'
                  : 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Google Search {useWebSearch ? 'On' : 'Off'}
            </button>
            <select
              value={selectedVoice}
              onChange={(e) => {
                stopSpeech();
                setSelectedVoice(e.target.value as AiVoiceId);
              }}
              aria-label="Choose AI voice"
              className="min-h-[30px] px-2 rounded-lg bg-[#F1E8D3] dark:bg-[#0F3125] text-xs font-medium text-[#234135] dark:text-[#E5DEC9] border border-[#C9962F]/18 dark:border-[#E6BD58]/16 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30 cursor-pointer"
            >
              {VOICE_OPTIONS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                if (autoSpeak) stopSpeech();
                else ensureAudioContext();
                setAutoSpeak((v) => !v);
              }}
              className={`min-h-[30px] px-2.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                autoSpeak
                  ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84]'
                  : 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              Voice reply {autoSpeak ? 'On' : 'Off'}
            </button>
          </div>
        </div>
        </div>

        {/* Conversation Area inside the same unified card */}
        {(messages.length > 0 || errorMsg) && (
          <div className="border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16 p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[62vh]">
            {messages.map((msg) => {
              const saved = bookmarks.some((b) => b.id === msg.id);
              const isSpeakingThis = speakingMsgId === msg.id;
              const isLoadingSpeech = loadingSpeechId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'flex justify-end'
                      : 'border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16 pb-5 last:border-b-0 last:pb-0'
                  }
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] px-4 py-3 text-[15px] leading-relaxed">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#526258] dark:text-[#A6B9AF]">
                        <span className="font-medium text-[#073F2C] dark:text-[#F6DC84]">
                          Islamic AI Hub · {msg.timestamp}
                        </span>
                        {msg.content && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleToggleSpeak(msg)}
                              aria-label={isSpeakingThis ? 'Stop voice answer' : 'Listen to answer'}
                              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
                                isSpeakingThis
                                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                                  : 'hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] text-[#073F2C] dark:text-[#F6DC84]'
                              }`}
                            >
                              {isLoadingSpeech ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : isSpeakingThis ? (
                                <Square className="w-3 h-3 fill-current" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                              {isSpeakingThis ? 'Stop' : 'Listen'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              aria-label="Copy answer"
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-[#073F2C] dark:text-[#F6DC84]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleBookmark({
                                  id: msg.id,
                                  kind: 'reflection',
                                  title: `AI Reflection (${msg.mode})`,
                                  content: msg.content,
                                  source: `Saved ${msg.timestamp}`,
                                })
                              }
                              aria-label={saved ? 'Remove saved answer' : 'Save answer'}
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors cursor-pointer"
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${
                                  saved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                                }`}
                              />
                            </button>
                          </div>
                        )}
                      </div>

                      {msg.content ? (
                        <RichText text={msg.content} />
                      ) : (
                        <div
                          className="inline-flex items-center gap-2 py-0.5 text-sm text-[#526258] dark:text-[#A6B9AF]"
                          role="status"
                          aria-live="polite"
                          aria-label={
                            msg.sources && msg.sources.length > 0
                              ? 'Answering from source'
                              : 'Searching for an answer'
                          }
                        >
                          <span>
                            {retryStatus
                              ? retryStatus
                              : msg.sources && msg.sources.length > 0
                                ? 'Answering from source'
                                : 'Searching'}
                          </span>
                          <span className="inline-flex items-end gap-1 h-4" aria-hidden="true">
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#073F2C] dark:bg-[#F6DC84] animate-wave-dot"
                              style={{ animationDelay: '0ms' }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#073F2C] dark:bg-[#F6DC84] animate-wave-dot"
                              style={{ animationDelay: '160ms' }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#073F2C] dark:bg-[#F6DC84] animate-wave-dot"
                              style={{ animationDelay: '320ms' }}
                            />
                          </span>
                        </div>
                      )}

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="pt-2 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-medium text-[#526258] dark:text-[#A6B9AF]">
                            Sources:
                          </span>
                          {msg.sources.map((src) => {
                            let label = src.title || src.url;
                            if (!src.title) {
                              try {
                                label = new URL(src.url).hostname.replace(/^www\./, '');
                              } catch {
                                label = 'Source';
                              }
                            }
                            return (
                              <a
                                key={src.url}
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 text-[11px] text-[#073F2C] dark:text-[#F6DC84] hover:underline max-w-[200px]"
                              >
                                <span className="truncate">{label}</span>
                                <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                              </a>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-[#FDF6E1] dark:bg-[#0F3125] border border-[#C9962F]/40 dark:border-[#E6BD58]/35 text-xs sm:text-sm text-[#5F410A] dark:text-[#F6DC84] flex flex-wrap items-center justify-between gap-2.5">
                <span className="min-w-0 flex-1 leading-relaxed">{errorMsg}</span>
                {lastFailedPrompt && !isStreaming && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void sendMessage(lastFailedPrompt.prompt, lastFailedPrompt.mode)}
                      className="min-h-[32px] px-3 rounded-lg bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Retry
                    </button>
                    {useWebSearch && (
                      <button
                        type="button"
                        onClick={() => {
                          setUseWebSearch(false);
                          void sendMessage(lastFailedPrompt.prompt, lastFailedPrompt.mode);
                        }}
                        className="min-h-[32px] px-2.5 rounded-lg border border-[#C9962F]/45 text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84] cursor-pointer"
                      >
                        Lite Mode
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </section>
    </div>
  );
};
