import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2 } from 'lucide-react';

const clientAudioCache = new Map<string, string>();

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface PrayerAudioButtonProps {
  id: string;
  label: string;
  arabicText?: string;
  audioUrl?: string;
  activeId: string | null;
  onActivate: (id: string | null) => void;
  onEnded?: () => void;
}

export const PrayerAudioButton: React.FC<PrayerAudioButtonProps> = ({
  id,
  label,
  arabicText,
  audioUrl,
  activeId,
  onActivate,
  onEnded,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(() => {
    if (audioUrl) return audioUrl;
    return clientAudioCache.get(id) ?? null;
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState<0.8 | 1>(1);

  const isActive = activeId === id;

  useEffect(() => {
    if (!audioUrl) return;
    setResolvedUrl(audioUrl);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    const el = audioRef.current;
    if (el && el.getAttribute('src') !== audioUrl) {
      el.src = audioUrl;
      el.load();
    }
  }, [audioUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.playbackRate = playbackRate;
    }
  }, [playbackRate, resolvedUrl]);

  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;

    if (!isActive) {
      audio?.pause();
      setLoading(false);
      return;
    }

    const startPlayback = async () => {
      setError(null);

      let src = audioUrl || clientAudioCache.get(id) || resolvedUrl;
      if (!src && arabicText) {
        setLoading(true);
        const controller = new AbortController();
        const timeoutId = window.setTimeout(() => controller.abort(), 12000);
        try {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: arabicText, lang: 'ar' }),
            signal: controller.signal,
          });
          if (!res.ok) {
            const payload = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(payload.error || 'Could not generate prayer audio right now.');
          }
          const blob = await res.blob();
          src = URL.createObjectURL(blob);
          clientAudioCache.set(id, src);
          if (!cancelled) {
            setResolvedUrl(src);
          }
        } catch (err) {
          if (!cancelled) {
            setLoading(false);
            const isAbort = err instanceof Error && err.name === 'AbortError';
            setError(
              isAbort
                ? 'Audio took too long to load. Tap again to retry.'
                : err instanceof Error
                  ? err.message
                  : 'Audio unavailable right now.'
            );
            onActivate(null);
          }
          return;
        } finally {
          window.clearTimeout(timeoutId);
        }
      }

      if (cancelled || !src) return;

      const el = audioRef.current;
      if (!el) return;
      if (el.src !== src && el.getAttribute('src') !== src) {
        el.src = src;
      }
      el.playbackRate = playbackRate;
      setLoading(true);
      try {
        await el.play();
        if (!cancelled) setLoading(false);
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        setLoading(false);
        if (name === 'AbortError') return;
        setError(
          name === 'NotAllowedError'
            ? 'Tap Listen to allow audio playback.'
            : 'Could not play audio. Tap again to retry.'
        );
        onActivate(null);
      }
    };

    void startPlayback();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, audioUrl]);

  const handleToggle = () => {
    if (isActive) {
      onActivate(null);
    } else {
      onActivate(id);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5 pt-1">
      <audio
        ref={audioRef}
        src={resolvedUrl ?? undefined}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onLoadedData={() => setLoading(false)}
        onCanPlay={() => setLoading(false)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onPause={() => setLoading(false)}
        onEnded={() => {
          setCurrentTime(0);
          setLoading(false);
          if (onEnded) {
            onEnded();
          } else {
            onActivate(null);
          }
        }}
        onError={() => {
          setLoading(false);
          if (isActive) {
            setError('Audio stream unavailable right now.');
            onActivate(null);
          }
        }}
      />

      <button
        type="button"
        onClick={handleToggle}
        className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          isActive
            ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
            : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2] dark:hover:bg-[#5FA89A]/25'
        }`}
      >
        {loading && isActive ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : isActive ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current" />
        )}
        {loading && isActive ? 'Loading audio…' : isActive ? 'Pause audio' : `Listen · ${label}`}
      </button>

      {isActive && (
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[200px] max-w-md">
          <div className="flex items-center gap-2 flex-1 min-w-[140px]">
            <Volume2 className="w-3.5 h-3.5 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.2}
              value={currentTime}
              onChange={handleSeek}
              aria-label={`Seek ${label}`}
              className="flex-1 accent-[#0F5149] dark:accent-[#5FA89A] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-[11px] text-[#56635F] dark:text-[#98A6A1] tabular-nums shrink-0">
              {formatClock(currentTime)}
              {duration > 0 ? ` / ${formatClock(duration)}` : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPlaybackRate((r) => (r === 1 ? 0.8 : 1))}
            className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-mono-num font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              playbackRate === 0.8
                ? 'bg-[#0F5149]/10 dark:bg-[#5FA89A]/20 border-[#0F5149]/30 dark:border-[#5FA89A]/40 text-[#0F5149] dark:text-[#74B8AB]'
                : 'bg-white dark:bg-[#141E1B] border-black/10 dark:border-white/15 text-[#56635F] dark:text-[#98A6A1]'
            }`}
          >
            {playbackRate === 0.8 ? '0.8× Slow' : '1× Normal'}
          </button>
        </div>
      )}

      {error && <span className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{error}</span>}
    </div>
  );
};
