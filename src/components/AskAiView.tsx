import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ExternalLink,
  Globe,
  Loader2,
  Mic,
  RotateCcw,
  Search,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { BookmarkItem, ChatMessage, ChatSource, CompanionMode } from '../types';
import { AI_STARTERS_BY_MODE } from '../data/islamicData';
import { RichText } from './RichText';

const MODES: Array<{ id: CompanionMode; label: string; description: string }> = [
  { id: 'general', label: 'General', description: 'Everyday guidance & Islam basics' },
  { id: 'quran', label: 'Quran', description: 'Reflections & Tafsir themes' },
  { id: 'dua', label: 'Dua', description: 'Written prayers & supplications' },
  { id: 'fiqh', label: 'Worship', description: 'Salah, wudu, zakat & fasting' },
  { id: 'history', label: 'Seerah', description: 'Prophetic stories & heritage' },
];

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
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  // Voice playback (streaming PCM via AudioContext + WAV fallback)
  const [autoSpeak, setAutoSpeak] = useState(true);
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
    setVoiceNote(null);
    setInput('');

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

    const historyPayload = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyPayload, mode: activeMode, useWebSearch }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let serverError = 'Unable to connect to the AI companion.';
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

      if (autoSpeak && fullReply.trim()) {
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
      if ((err as Error).name === 'AbortError') {
        // user stopped stream
      } else {
        const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
        setErrorMsg(message);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0));
      }
    } finally {
      setIsStreaming(false);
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

  const starters = AI_STARTERS_BY_MODE[mode] || AI_STARTERS_BY_MODE.general;
  const activeModeInfo = MODES.find((m) => m.id === mode) || MODES[0];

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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-black/[0.08] dark:border-white/[0.1] pb-4">
        <div>
          <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
            AI Islamic Companion · Search &amp; Voice
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
            Ask Noor
          </h1>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1] mt-1">
            {activeModeInfo.description} · Type or tap the mic to ask in English, Urdu, Pashto, or Arabic.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              stopSpeech();
              setMessages([]);
              setErrorMsg(null);
            }}
            className="min-h-[38px] px-3.5 py-2 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New chat
          </button>
        )}
      </div>

      {/* Top Always-Visible Search + Voice Ask AI Bar */}
      <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-[#0F5149]/25 dark:border-[#5FA89A]/35 p-3 sm:p-3.5 shadow-sm space-y-2.5">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search or ask AI any Islamic question…"
              className="w-full min-h-[46px] pl-10 pr-9 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm sm:text-[15px] text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 dark:placeholder:text-[#98A6A1]/70 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35 dark:focus:ring-[#5FA89A]/40"
            />
            {input && (
              <button
                type="button"
                onClick={() => setInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#56635F] hover:text-[#17211E] dark:text-[#98A6A1] cursor-pointer"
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
                : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2] dark:hover:bg-[#5FA89A]/30'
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
              className="min-h-[46px] px-4 rounded-xl bg-[#17211E] dark:bg-[#ECF0EE] text-white dark:text-[#0D1412] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="min-h-[46px] px-4 sm:px-5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Ask
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="min-h-[20px]">
            {voiceNote && (
              <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] inline-flex items-center gap-2">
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
                  ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB]'
                  : 'bg-[#EFF2F0] dark:bg-[#1B2724] text-[#56635F] dark:text-[#98A6A1]'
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
              className="min-h-[30px] px-2 rounded-lg bg-[#EFF2F0] dark:bg-[#1B2724] text-xs font-medium text-[#32403C] dark:text-[#CFD7D4] border border-black/[0.06] dark:border-white/[0.08] focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30 cursor-pointer"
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
                  ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB]'
                  : 'bg-[#EFF2F0] dark:bg-[#1B2724] text-[#56635F] dark:text-[#98A6A1]'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5" />
              Voice reply {autoSpeak ? 'On' : 'Off'}
            </button>
          </div>
        </div>
      </section>

      {/* Mode Selector */}
      <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl overflow-x-auto max-w-full w-fit">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              mode === item.id
                ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                : 'text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Conversation Area */}
      <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] min-h-[380px] flex flex-col">
        <div className="flex-1 p-5 sm:p-8 space-y-6 overflow-y-auto max-h-[62vh]">
          {messages.length === 0 ? (
            <div className="py-4 space-y-6">
              <div className="space-y-2 max-w-xl">
                <p className="font-arabic text-2xl text-[#967232] dark:text-[#C9A45C]" dir="rtl">
                  السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  How may I help you today?
                </h2>
                <p className="text-sm text-[#56635F] dark:text-[#98A6A1] leading-relaxed">
                  Use the search bar or voice mic above to ask about Salah, Quran meanings, duas, respect, barakah, or daily Muslim life.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
                  Suggested questions
                </p>
                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border-t border-b border-black/[0.06] dark:border-white/[0.08]">
                  {starters.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void sendMessage(starter, mode)}
                      className="w-full py-3.5 text-left text-sm text-[#17211E] dark:text-[#ECF0EE] hover:text-[#0F5149] dark:hover:text-[#74B8AB] transition-colors flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <span>{starter}</span>
                      <Send className="w-3.5 h-3.5 opacity-45 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const saved = bookmarks.some((b) => b.id === msg.id);
              const isSpeakingThis = speakingMsgId === msg.id;
              const isLoadingSpeech = loadingSpeechId === msg.id;
              return (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'flex justify-end'
                      : 'border-b border-black/[0.06] dark:border-white/[0.08] pb-5 last:border-b-0 last:pb-0'
                  }
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] px-4 py-3 text-[15px] leading-relaxed">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#56635F] dark:text-[#98A6A1]">
                        <span className="font-medium text-[#0F5149] dark:text-[#74B8AB]">
                          Noor · {msg.timestamp}
                        </span>
                        {msg.content && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleToggleSpeak(msg)}
                              aria-label={isSpeakingThis ? 'Stop voice answer' : 'Listen to answer'}
                              className={`min-h-[34px] px-2.5 rounded-lg inline-flex items-center gap-1 text-xs font-medium transition-colors cursor-pointer ${
                                isSpeakingThis
                                  ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                                  : 'hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] text-[#0F5149] dark:text-[#74B8AB]'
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
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors cursor-pointer"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-[#0F5149] dark:text-[#74B8AB]" />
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
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors cursor-pointer"
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${
                                  saved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
                                }`}
                              />
                            </button>
                          </div>
                        )}
                      </div>

                      {msg.content ? (
                        <>
                          <RichText text={msg.content} />
                          {msg.sources && msg.sources.length > 0 && (
                            <div className="pt-2 flex flex-wrap items-center gap-1.5">
                              <span className="text-[11px] font-medium text-[#56635F] dark:text-[#98A6A1]">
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
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/[0.08] dark:border-white/[0.1] text-[11px] text-[#0F5149] dark:text-[#74B8AB] hover:underline max-w-[200px]"
                                  >
                                    <span className="truncate">{label}</span>
                                    <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </>
                      ) : (
                        <div
                          className="inline-flex items-center gap-2 py-0.5 text-sm text-[#56635F] dark:text-[#98A6A1]"
                          role="status"
                          aria-live="polite"
                          aria-label="Searching for an answer"
                        >
                          <span>Searching</span>
                          <span className="inline-flex items-end gap-1 h-4" aria-hidden="true">
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#0F5149] dark:bg-[#74B8AB] animate-wave-dot"
                              style={{ animationDelay: '0ms' }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#0F5149] dark:bg-[#74B8AB] animate-wave-dot"
                              style={{ animationDelay: '160ms' }}
                            />
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[#0F5149] dark:bg-[#74B8AB] animate-wave-dot"
                              style={{ animationDelay: '320ms' }}
                            />
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#451A1A]/40 border border-[#FECACA] dark:border-[#991B1B]/50 text-sm text-[#991B1B] dark:text-[#FCA5A5]">
              {errorMsg}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Bottom Reply Composer with Voice */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-black/[0.08] dark:border-white/[0.1] p-3.5 sm:p-4 flex items-end gap-2"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input, mode);
              }
            }}
            placeholder="Ask a follow-up question…"
            className="flex-1 min-h-[44px] max-h-36 resize-none px-4 py-2.5 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm sm:text-[15px] text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 dark:placeholder:text-[#98A6A1]/70 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35 dark:focus:ring-[#5FA89A]/40"
          />
          <button
            type="button"
            onClick={() => void handleToggleVoice()}
            disabled={isTranscribing || isStreaming}
            aria-label={isRecording ? 'Stop recording' : 'Voice question'}
            className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
              isRecording
                ? 'bg-[#B91C1C] text-white animate-pulse'
                : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB]'
            }`}
          >
            {isTranscribing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : isRecording ? (
              <Square className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>
          <button
            type="submit"
            disabled={!input.trim() || isStreaming}
            className="min-h-[44px] px-4 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
};
