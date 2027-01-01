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
  const proxyTriedRef = useRef(false);

  const isActive = activeId === id;

  useEffect(() => {
    if (!audioUrl) return;
    proxyTriedRef.current = false;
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
        if (name === 'AbortError') {
          setLoading(false);
          return;
        }
        // Retry allowed external audio URLs once via same-origin proxy
        if (
          audioUrl &&
          !proxyTriedRef.current &&
          /^https:\/\/([a-z0-9-]+\.)?(archive\.org|everyayah\.com)\//i.test(audioUrl)
        ) {
          proxyTriedRef.current = true;
          const proxied = `/api/audio-proxy?url=${encodeURIComponent(audioUrl)}`;
          el.src = proxied;
          el.playbackRate = playbackRate;
          setResolvedUrl(proxied);
          try {
            await el.play();
            if (!cancelled) setLoading(false);
            return;
          } catch {
            // fall through to error
          }
        }
        setLoading(false);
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
          if (
            isActive &&
            audioUrl &&
            !proxyTriedRef.current &&
            /^https:\/\/([a-z0-9-]+\.)?(archive\.org|everyayah\.com)\//i.test(audioUrl)
          ) {
            proxyTriedRef.current = true;
            const proxied = `/api/audio-proxy?url=${encodeURIComponent(audioUrl)}`;
            setResolvedUrl(proxied);
            const el = audioRef.current;
            if (el) {
              el.src = proxied;
              void el.play().catch(() => {
                setLoading(false);
                setError('Audio stream unavailable right now.');
                onActivate(null);
              });
            }
            return;
          }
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
            ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
            : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#D8E6DD] dark:hover:bg-[#E6BD58]/25'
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
            <Volume2 className="w-3.5 h-3.5 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.2}
              value={currentTime}
              onChange={handleSeek}
              aria-label={`Seek ${label}`}
              className="flex-1 accent-[#073F2C] dark:accent-[#E6BD58] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-[11px] text-[#526258] dark:text-[#A6B9AF] tabular-nums shrink-0">
              {formatClock(currentTime)}
              {duration > 0 ? ` / ${formatClock(duration)}` : ''}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setPlaybackRate((r) => (r === 1 ? 0.8 : 1))}
            className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-mono-num font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              playbackRate === 0.8
                ? 'bg-[#073F2C]/10 dark:bg-[#E6BD58]/20 border-[#073F2C]/30 dark:border-[#E6BD58]/40 text-[#073F2C] dark:text-[#F6DC84]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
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
