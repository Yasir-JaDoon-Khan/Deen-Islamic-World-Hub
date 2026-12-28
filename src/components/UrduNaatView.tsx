import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { URDU_NAAT_TRACKS, type UrduNaatKind, type UrduNaatTrack } from '../data/urduNaatData';

const KIND_TABS: Array<'All' | UrduNaatKind> = ['All', 'Naat', 'Hamd'];

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const UrduNaatView: React.FC = () => {
  const [kind, setKind] = useState<'All' | UrduNaatKind>('All');
  const [query, setQuery] = useState('');
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeat, setRepeat] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return URDU_NAAT_TRACKS.filter((track) => {
      if (kind !== 'All' && track.kind !== kind) return false;
      if (!q) return true;
      return (
        track.title.toLowerCase().includes(q) ||
        track.urduTitle.toLowerCase().includes(q) ||
        track.reciter.toLowerCase().includes(q) ||
        track.note.toLowerCase().includes(q)
      );
    });
  }, [kind, query]);

  const activeTrack: UrduNaatTrack | null = useMemo(
    () => URDU_NAAT_TRACKS.find((t) => t.id === activeTrackId) ?? null,
    [activeTrackId]
  );

  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (!audio || !activeTrack) return;

    if (audio.getAttribute('src') !== activeTrack.audioUrl) {
      audio.src = activeTrack.audioUrl;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    setError(null);
    if (isPlaying) {
      setLoading(true);
      audio
        .play()
        .then(() => {
          if (!cancelled) setLoading(false);
        })
        .catch((err) => {
          if (cancelled) return;
          const name = err instanceof Error ? err.name : '';
          if (name === 'AbortError') return;
          setLoading(false);
          setIsPlaying(false);
          setError('Unable to stream this track right now. Please try again.');
        });
    } else {
      audio.pause();
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };
  }, [activeTrack, isPlaying]);

  const handleSelectTrack = (track: UrduNaatTrack) => {
    if (activeTrackId === track.id) {
      setIsPlaying((prev) => !prev);
      return;
    }
    setActiveTrackId(track.id);
    setIsPlaying(true);
  };

  const handleStep = (direction: -1 | 1) => {
    const pool = filtered.length > 0 ? filtered : URDU_NAAT_TRACKS;
    if (pool.length === 0) return;
    const idx = pool.findIndex((t) => t.id === activeTrackId);
    const nextIdx = idx === -1 ? 0 : (idx + direction + pool.length) % pool.length;
    setActiveTrackId(pool[nextIdx].id);
    setIsPlaying(true);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  return (
    <div className="animate-fade-in space-y-8">
      <audio
        ref={audioRef}
        preload="none"
        loop={repeat}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onWaiting={() => setLoading(true)}
        onPlaying={() => {
          setLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (repeat) return;
          handleStep(1);
        }}
        onError={() => {
          setLoading(false);
          setIsPlaying(false);
          if (activeTrack) {
            setError('Could not load audio stream for this track right now.');
          }
        }}
      />

      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-black/[0.08] dark:border-white/[0.1] pb-6 max-w-3xl">
        <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB]">
          Urdu Naat &amp; Hamd
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#17211E] dark:text-[#ECF0EE] text-balance">
          Listen to classic Urdu Naat and Hamd
        </h1>
        <p className="text-[15px] leading-relaxed text-[#56635F] dark:text-[#98A6A1]">
          Curated Urdu recitations in praise of Allah and the Prophet ﷺ — tap any Naat to stream with continuous playback.
        </p>
      </div>

      {/* Active Player */}
      {activeTrack && (
        <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-[#0F5149]/25 dark:border-[#5FA89A]/35 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium mb-1">
                Urdu {activeTrack.kind}
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  {activeTrack.title}
                </h2>
                <span
                  dir="rtl"
                  className="font-arabic text-xl text-[#967232] dark:text-[#C9A45C]"
                >
                  {activeTrack.urduTitle}
                </span>
              </div>
              <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">{activeTrack.reciter}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous Naat"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-black/10 dark:border-white/15 flex items-center justify-center text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="min-h-[44px] px-5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                {loading ? 'Loading…' : isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => handleStep(1)}
                aria-label="Next Naat"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-black/10 dark:border-white/15 flex items-center justify-center text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRepeat((v) => !v)}
                aria-label="Toggle repeat"
                className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  repeat
                    ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 border-[#0F5149]/35 text-[#0F5149] dark:text-[#74B8AB]'
                    : 'border-black/10 dark:border-white/15 text-[#56635F] dark:text-[#98A6A1]'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Seek audio position"
              className="flex-1 accent-[#0F5149] dark:accent-[#5FA89A] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums shrink-0">
              {formatClock(currentTime)} / {duration > 0 ? formatClock(duration) : activeTrack.durationLabel}
            </span>
          </div>

          {error && <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{error}</p>}
        </section>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl overflow-x-auto max-w-full w-fit">
          {KIND_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setKind(tab)}
              className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                kind === tab
                  ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                  : 'text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
              }`}
            >
              {tab === 'All' ? `All (${URDU_NAAT_TRACKS.length})` : tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#56635F] dark:text-[#98A6A1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Urdu Naat or reciter…"
            className="w-full min-h-[42px] pl-9 pr-9 rounded-xl bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#56635F] hover:text-[#17211E] dark:text-[#98A6A1] dark:hover:text-[#ECF0EE]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Tracks List */}
      <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] divide-y divide-black/[0.08] dark:divide-white/[0.1]">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#56635F] dark:text-[#98A6A1]">
            No Urdu Naats matched “{query}”. Try clearing the search.
          </div>
        ) : (
          filtered.map((track, idx) => {
            const active = activeTrackId === track.id;
            return (
              <div
                key={track.id}
                className={`p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  active ? 'bg-[#E7F0EE]/60 dark:bg-[#5FA89A]/10' : 'hover:bg-[#F6F7F5]/60 dark:hover:bg-[#1B2724]/50'
                }`}
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="font-mono-num text-xs text-[#56635F] dark:text-[#98A6A1] w-6 pt-1 shrink-0 tabular-nums">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                        {track.title}
                      </h3>
                      <span
                        dir="rtl"
                        className="font-arabic text-lg text-[#967232] dark:text-[#C9A45C]"
                      >
                        {track.urduTitle}
                      </span>
                    </div>
                    <p className="text-xs text-[#56635F] dark:text-[#98A6A1]">
                      {track.reciter} · Urdu {track.kind}
                    </p>
                    <p className="text-xs sm:text-sm text-[#32403C] dark:text-[#CFD7D4]">
                      {track.note}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0 pl-10 sm:pl-0">
                  <span className="font-mono-num text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums">
                    {track.durationLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectTrack(track)}
                    className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active && isPlaying
                        ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                        : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2] dark:hover:bg-[#5FA89A]/25'
                    }`}
                  >
                    {active && loading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : active && isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    {active && isPlaying ? 'Pause' : 'Listen'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
