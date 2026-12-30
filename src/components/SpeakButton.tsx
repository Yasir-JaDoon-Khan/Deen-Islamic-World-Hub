import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Volume2 } from 'lucide-react';
import { CoachVoiceId, VoiceAccent } from '../types/english';

interface SpeakButtonProps {
  text: string;
  voice: CoachVoiceId;
  slow?: boolean;
  label?: string;
  compact?: boolean;
  className?: string;
}

const ACCENT_STORAGE_KEY = 'speakfluent_voice_accent';
const MAX_CLIENT_AUDIO_CACHE = 64;
const clientAudioCache = new Map<string, string>();
let activeStopCallback: (() => void) | null = null;
let sharedAudioEl: HTMLAudioElement | null = null;
let activePlayToken = 0;

function loadStoredAccent(): VoiceAccent {
  if (typeof window === 'undefined') return 'en-US';
  try {
    return window.localStorage.getItem(ACCENT_STORAGE_KEY) === 'en-GB' ? 'en-GB' : 'en-US';
  } catch {
    return 'en-US';
  }
}

let preferredAccent: VoiceAccent = loadStoredAccent();

export function getPreferredAccent(): VoiceAccent {
  return preferredAccent;
}

export function setPreferredAccent(accent: VoiceAccent): void {
  preferredAccent = accent;
  try {
    window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

// Tiny silent WAV used purely to unlock browser autoplay on the first user click
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function getSharedAudio(): HTMLAudioElement {
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = 'auto';
  }
  return sharedAudioEl;
}

/**
 * Call synchronously inside a click/tap handler (Talk, Send, Listen)
 * so subsequent async AI replies can autoplay reliably in Safari, mobile, and iframes.
 */
export function unlockSharedAudio(): void {
  if (typeof window === 'undefined') return;
  try {
    const audio = getSharedAudio();
    if (!audio.src) {
      audio.src = SILENT_WAV_DATA_URI;
      audio.volume = 0.01;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
        }).catch(() => {
          audio.volume = 1;
        });
      } else {
        audio.volume = 1;
      }
    }
    if (window.speechSynthesis && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
    }
  } catch {
    // Ignore autoplay unlock quirks in restricted browsers.
  }
}

export function registerActiveSpeech(stopFn: () => void): void {
  if (activeStopCallback && activeStopCallback !== stopFn) {
    activeStopCallback();
  }
  activeStopCallback = stopFn;
}

export function clearActiveSpeech(stopFn: () => void): void {
  if (activeStopCallback === stopFn) {
    activeStopCallback = null;
  }
}

export function stopActiveSpeech(): void {
  activePlayToken += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore cancel errors.
    }
  }
  if (sharedAudioEl) {
    try {
      sharedAudioEl.pause();
      sharedAudioEl.onended = null;
      sharedAudioEl.onerror = null;
      sharedAudioEl.onplay = null;
    } catch {
      // Ignore pause errors.
    }
  }
  if (activeStopCallback) {
    const fn = activeStopCallback;
    activeStopCallback = null;
    fn();
  }
}

export async function fetchSpeechBlobUrl(
  text: string,
  voice: CoachVoiceId,
  slow: boolean,
  signal?: AbortSignal,
  accent: VoiceAccent = preferredAccent
): Promise<string> {
  const key = `${accent}|${voice}|${slow ? 'slow' : 'normal'}|${text.trim()}`;
  const existing = clientAudioCache.get(key);
  if (existing) return existing;

  const response = await fetch('/api/english/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice, slow, accent }),
    signal,
  });

  if (!response.ok) {
    let message = 'Voice playback is unavailable right now.';
    try {
      const err = (await response.json()) as { error?: string };
      if (err.error) message = err.error;
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }

  const blob = await response.blob();
  if (blob.size < 200) {
    throw new Error('Generated audio was empty.');
  }
  const url = URL.createObjectURL(blob);
  if (clientAudioCache.size >= MAX_CLIENT_AUDIO_CACHE) {
    const oldest = clientAudioCache.entries().next().value;
    if (oldest) {
      URL.revokeObjectURL(oldest[1]);
      clientAudioCache.delete(oldest[0]);
    }
  }
  clientAudioCache.set(key, url);
  return url;
}

function pickBrowserVoice(
  voice: CoachVoiceId,
  accent: VoiceAccent = preferredAccent
): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) => /^en(-|_)/i.test(v.lang));
  if (!englishVoices.length) return null;

  const accentRegex = accent === 'en-GB' ? /^en(-|_)gb/i : /^en(-|_)us/i;
  const accentPool = englishVoices.filter((v) => accentRegex.test(v.lang));
  const pool = accentPool.length > 0 ? accentPool : englishVoices;

  const preferFemale = voice === 'Kore' || voice === 'Zephyr';
  const maleHints = /male|david|daniel|mark|alex|fred|google uk english male|guy|ryan|oliver|george/i;
  const femaleHints = /female|samantha|victoria|karen|zira|aria|jenny|ava|google us english|google uk english female|serena|martha/i;

  const matched = pool.find((v) =>
    preferFemale ? femaleHints.test(v.name) : maleHints.test(v.name)
  );
  return matched || pool.find((v) => /natural|google|neural/i.test(v.name)) || pool[0];
}

function speakWithBrowserFallback(
  text: string,
  voice: CoachVoiceId,
  slow: boolean,
  token: number,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
  },
  accent: VoiceAccent = preferredAccent
): Promise<'played' | 'failed'> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve('failed');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = accent;
      utter.rate = slow ? 0.78 : 0.98;
      utter.pitch = voice === 'Zephyr' ? 1.05 : voice === 'Charon' ? 0.92 : 1;
      const chosen = pickBrowserVoice(voice, accent);
      if (chosen) utter.voice = chosen;

      utter.onstart = () => {
        if (token === activePlayToken) callbacks?.onStart?.();
      };
      utter.onend = () => {
        if (token === activePlayToken) callbacks?.onEnd?.();
        resolve('played');
      };
      utter.onerror = () => {
        if (token === activePlayToken) callbacks?.onEnd?.();
        resolve('failed');
      };
      window.speechSynthesis.speak(utter);
    } catch {
      resolve('failed');
    }
  });
}

export interface PlayVoiceResult {
  status: 'played' | 'blocked' | 'cancelled' | 'failed';
  source?: 'ai' | 'browser';
}

/**
 * Plays English speech reliably using the shared unlocked <audio> element
 * backed by Studio AI TTS (/api/english/tts), with seamless automatic fallback
 * to Web Speech API if the server TTS is unreachable or times out.
 */
export async function playTextWithAiVoice(
  text: string,
  voice: CoachVoiceId,
  slow: boolean,
  callbacks?: {
    onLoading?: () => void;
    onStart?: () => void;
    onEnd?: () => void;
    onBlocked?: () => void;
  }
): Promise<PlayVoiceResult> {
  const clean = text.trim();
  if (!clean) return { status: 'failed' };

  stopActiveSpeech();
  const token = ++activePlayToken;
  const stopSelf = () => {
    if (token === activePlayToken) {
      callbacks?.onEnd?.();
    }
  };
  registerActiveSpeech(stopSelf);
  callbacks?.onLoading?.();

  // Attempt 1: Studio Gemini AI Voice (/api/english/tts)
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 9000);
  try {
    const url = await fetchSpeechBlobUrl(clean, voice, slow, controller.signal);
    window.clearTimeout(timeout);
    if (token !== activePlayToken) return { status: 'cancelled' };

    const audio = getSharedAudio();
    audio.volume = 1;
    audio.src = url;
    audio.currentTime = 0;

    let started = false;
    audio.onplay = () => {
      if (token === activePlayToken) {
        started = true;
        callbacks?.onStart?.();
      }
    };
    audio.onended = () => {
      if (token === activePlayToken) {
        clearActiveSpeech(stopSelf);
        callbacks?.onEnd?.();
      }
    };
    audio.onerror = () => {
      if (token === activePlayToken) {
        clearActiveSpeech(stopSelf);
        callbacks?.onEnd?.();
      }
    };

    try {
      await audio.play();
      if (!started && token === activePlayToken) callbacks?.onStart?.();
      return { status: 'played', source: 'ai' };
    } catch (playErr) {
      if (token !== activePlayToken) return { status: 'cancelled' };
      const name = playErr instanceof Error ? playErr.name : '';
      if (name === 'AbortError') return { status: 'cancelled' };
      if (name === 'NotAllowedError') {
        clearActiveSpeech(stopSelf);
        callbacks?.onEnd?.();
        callbacks?.onBlocked?.();
        return { status: 'blocked' };
      }
      // Media decoding glitch -> try browser speech fallback
    }
  } catch {
    window.clearTimeout(timeout);
    if (token !== activePlayToken) return { status: 'cancelled' };
    // Server TTS failed or timed out -> seamless browser voice fallback
  }

  // Attempt 2: Instant browser English SpeechSynthesis fallback
  const fallbackResult = await speakWithBrowserFallback(clean, voice, slow, token, {
    onStart: callbacks?.onStart,
    onEnd: () => {
      clearActiveSpeech(stopSelf);
      callbacks?.onEnd?.();
    },
  });
  if (token !== activePlayToken) return { status: 'cancelled' };
  if (fallbackResult === 'played') return { status: 'played', source: 'browser' };

  clearActiveSpeech(stopSelf);
  callbacks?.onEnd?.();
  return { status: 'failed' };
}

export const SpeakButton: React.FC<SpeakButtonProps> = ({
  text,
  voice,
  slow = false,
  label,
  compact = false,
  className = '',
}) => {
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const handleToggle = async () => {
    if (playing || loading) {
      stopActiveSpeech();
      setLoading(false);
      setPlaying(false);
      return;
    }

    unlockSharedAudio();
    setError(null);

    const result = await playTextWithAiVoice(text, voice, slow, {
      onLoading: () => {
        if (mountedRef.current) setLoading(true);
      },
      onStart: () => {
        if (mountedRef.current) {
          setLoading(false);
          setPlaying(true);
        }
      },
      onEnd: () => {
        if (mountedRef.current) {
          setLoading(false);
          setPlaying(false);
        }
      },
      onBlocked: () => {
        if (mountedRef.current) setError('Tap again to allow audio.');
      },
    });

    if (mountedRef.current && result.status === 'failed') {
      setLoading(false);
      setPlaying(false);
      setError('Voice unavailable.');
    }
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => void handleToggle()}
        title={error || (slow ? 'Play slowly' : 'Play natural AI voice')}
        className={`inline-flex items-center gap-1.5 font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]/40 ${
          compact
            ? 'min-h-[32px] px-2.5 py-1 rounded-lg text-xs'
            : 'min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm'
        } ${
          playing
            ? 'bg-[#1D4ED8] dark:bg-[#60A5FA] text-white dark:text-[#0C1220]'
            : 'bg-[#F1F5F9] dark:bg-[#1C263F] text-[#0F172A] dark:text-[#F1F5F9] hover:bg-[#E2E8F0] dark:hover:bg-[#273555]'
        } ${className}`}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : playing ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Volume2 className="w-3.5 h-3.5" />
        )}
        {label || (slow ? '0.8× Slow' : 'Listen')}
      </button>
      {error && !compact && (
        <span className="text-[11px] text-[#B91C1C] dark:text-[#FCA5A5]">{error}</span>
      )}
    </span>
  );
};
