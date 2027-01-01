import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Globe,
  Loader2,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { FAMOUS_NAAT_TRACKS, type NaatKind, type NaatTrack } from '../data/urduNaatData';
import {
  getOfflineAudioBlobUrl,
  getSavedOfflineIds,
  removeAudioOffline,
  saveAudioOffline,
} from '../lib/offlineAudio';

type FilterTab = 'All' | NaatKind | 'Pashto' | 'Offline';
const KIND_TABS: FilterTab[] = ['All', 'Naat', 'Nasheed', 'Hamd', 'Pashto', 'Offline'];

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const UrduNaatView: React.FC = () => {
  const [kind, setKind] = useState<FilterTab>('All');
  const [country, setCountry] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [expandedTextId, setExpandedTextId] = useState<string | null>(
    'main-bhi-madarse-jaunga-roohani'
  );
  const [expandedEmbedId, setExpandedEmbedId] = useState<string | null>(
    'main-bhi-madarse-jaunga-roohani'
  );
  const [selectedYoutubeVersion, setSelectedYoutubeVersion] = useState<Record<string, number>>({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeat, setRepeat] = useState(false);
  const [offlineIds, setOfflineIds] = useState<Set<string>>(() => new Set());
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set());
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    void getSavedOfflineIds(FAMOUS_NAAT_TRACKS).then((ids) => setOfflineIds(ids));
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  const countryOptions = useMemo(() => {
    const counts = new Map<string, { flag: string; count: number }>();
    for (const track of FAMOUS_NAAT_TRACKS) {
      const prev = counts.get(track.country);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(track.country, { flag: track.flag, count: 1 });
      }
    }
    return Array.from(counts.entries())
      .map(([name, info]) => ({ name, flag: info.flag, count: info.count }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, []);

  const pashtoCount = useMemo(
    () => FAMOUS_NAAT_TRACKS.filter((t) => t.language.toLowerCase().includes('pashto')).length,
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAMOUS_NAAT_TRACKS.filter((track) => {
      if (kind === 'Offline') {
        if (!offlineIds.has(track.id)) return false;
      } else if (kind === 'Pashto') {
        if (!track.language.toLowerCase().includes('pashto')) return false;
      } else if (kind !== 'All' && track.kind !== kind) {
        return false;
      }
      if (country !== 'All' && track.country !== country) return false;
      if (!q) return true;
      return (
        track.title.toLowerCase().includes(q) ||
        track.arabicOrUrduTitle.toLowerCase().includes(q) ||
        track.reciter.toLowerCase().includes(q) ||
        track.country.toLowerCase().includes(q) ||
        track.language.toLowerCase().includes(q) ||
        track.note.toLowerCase().includes(q)
      );
    });
  }, [kind, country, query, offlineIds]);

  const playableTracks = useMemo(
    () => filtered.filter((t) => Boolean(t.audioUrl)),
    [filtered]
  );

  const activeTrack: NaatTrack | null = useMemo(
    () => FAMOUS_NAAT_TRACKS.find((t) => t.id === activeTrackId && Boolean(t.audioUrl)) ?? null,
    [activeTrackId]
  );

  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (!audio || !activeTrack || !activeTrack.audioUrl) return;

    const loadAndPlay = async () => {
      setError(null);
      if (!isPlaying) {
        audio.pause();
        setLoading(false);
        return;
      }

      const remoteUrl = activeTrack.audioUrl;
      if (!remoteUrl) return;
      setLoading(true);

      const loadedKey = audio.dataset.trackId;
      if (loadedKey !== activeTrack.id) {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }
        const offlineBlobUrl = await getOfflineAudioBlobUrl(remoteUrl);
        if (cancelled) return;
        const resolvedUrl = offlineBlobUrl || remoteUrl;
        if (offlineBlobUrl) blobUrlRef.current = offlineBlobUrl;
        audio.dataset.trackId = activeTrack.id;
        audio.src = resolvedUrl;
        audio.load();
        setCurrentTime(0);
        setDuration(0);
      }

      try {
        await audio.play();
        if (!cancelled) setLoading(false);
      } catch (err) {
        if (cancelled) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'AbortError') return;
        setLoading(false);
        setIsPlaying(false);
        setError(
          offlineIds.has(activeTrack.id)
            ? 'Unable to play cached audio right now.'
            : 'Unable to stream right now. Save it offline when connected to play without internet.'
        );
      }
    };

    void loadAndPlay();

    return () => {
      cancelled = true;
    };
  }, [activeTrack, isPlaying, offlineIds]);

  const handleToggleOffline = async (track: NaatTrack) => {
    if (!track.audioUrl || savingIds.has(track.id)) return;
    setOfflineNotice(null);

    if (offlineIds.has(track.id)) {
      await removeAudioOffline(track.audioUrl);
      setOfflineIds((prev) => {
        const next = new Set(prev);
        next.delete(track.id);
        return next;
      });
      setOfflineNotice(`Removed "${track.title}" from offline storage.`);
      return;
    }

    setSavingIds((prev) => new Set(prev).add(track.id));
    try {
      await saveAudioOffline(track.audioUrl);
      setOfflineIds((prev) => new Set(prev).add(track.id));
      setOfflineNotice(`Saved "${track.title}" — you can now play it without internet.`);
    } catch (err) {
      setOfflineNotice(
        err instanceof Error ? err.message : 'Could not save this audio offline right now.'
      );
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev);
        next.delete(track.id);
        return next;
      });
    }
  };

  const handleSelectTrack = (track: NaatTrack) => {
    if (!track.audioUrl) {
      if (track.youtubeEmbedUrl) {
        audioRef.current?.pause();
        setIsPlaying(false);
        setExpandedEmbedId((prev) => (prev === track.id ? null : track.id));
      } else {
        setExpandedTextId((prev) => (prev === track.id ? null : track.id));
      }
      return;
    }
    if (activeTrackId === track.id) {
      setIsPlaying((prev) => !prev);
      return;
    }
    setActiveTrackId(track.id);
    setIsPlaying(true);
  };

  const handleStep = (direction: -1 | 1) => {
    const pool =
      playableTracks.length > 0
        ? playableTracks
        : FAMOUS_NAAT_TRACKS.filter((t) => Boolean(t.audioUrl));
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

  const audioCount = useMemo(
    () => FAMOUS_NAAT_TRACKS.filter((t) => Boolean(t.audioUrl)).length,
    []
  );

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
      <div className="flex flex-col gap-3 border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-6 max-w-3xl">
        <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
          World Naat, Nasheed &amp; Hamd · {countryOptions.length} Countries &amp; Regions
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F2B21] dark:text-[#F7F1E2] text-balance">
          Most famous Naat and Nasheed
        </h1>
        <p className="text-[15px] leading-relaxed text-[#526258] dark:text-[#A6B9AF]">
          {audioCount} verified original human recordings from across the Muslim world — including {pashtoCount} Pashto Naats, Ilahi, Sholawat, Gojol, and Madih. Tap <strong>Save Offline</strong> on any MP3 track to play it without internet, or tap <strong>Video</strong> to watch online.
        </p>
        {offlineNotice && (
          <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
            {offlineNotice}
          </p>
        )}
      </div>

      {/* Active Player */}
      {activeTrack && (
        <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#073F2C]/25 dark:border-[#E6BD58]/35 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] font-medium mb-1">
                {activeTrack.flag} {activeTrack.country} · {activeTrack.kind} · {activeTrack.language}
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  {activeTrack.title}
                </h2>
                <span
                  dir="rtl"
                  className="font-arabic text-xl text-[#8E6312] dark:text-[#E6BD58]"
                >
                  {activeTrack.arabicOrUrduTitle}
                </span>
              </div>
              <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">{activeTrack.reciter}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                aria-label="Previous track"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 flex items-center justify-center text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsPlaying((v) => !v)}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="min-h-[44px] px-5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                aria-label="Next track"
                className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 flex items-center justify-center text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setRepeat((v) => !v)}
                aria-label="Toggle repeat"
                className={`min-h-[40px] min-w-[40px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  repeat
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/35 text-[#073F2C] dark:text-[#F6DC84]'
                    : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Seek audio position"
              className="flex-1 accent-[#073F2C] dark:accent-[#E6BD58] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums shrink-0">
              {formatClock(currentTime)} /{' '}
              {duration > 0 ? formatClock(duration) : activeTrack.durationLabel}
            </span>
          </div>

          {error && <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{error}</p>}
        </section>
      )}

      {/* Search, Type & Country Filters */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-xl overflow-x-auto max-w-full w-fit">
            {KIND_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setKind(tab)}
                className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  kind === tab
                    ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                    : 'text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
                }`}
              >
                {tab === 'All'
                  ? `All (${FAMOUS_NAAT_TRACKS.length})`
                  : tab === 'Pashto'
                    ? `Pashto (${pashtoCount})`
                    : tab === 'Offline'
                      ? `Offline (${offlineIds.size})`
                      : tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Naat, Pashto, country, reciter…"
              className="w-full min-h-[42px] pl-9 pr-9 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526258] hover:text-[#0F2B21] dark:text-[#A6B9AF] dark:hover:text-[#F7F1E2]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Country selector strip */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#526258] dark:text-[#A6B9AF] whitespace-nowrap shrink-0 mr-1">
            <Globe className="w-3.5 h-3.5" />
            Country:
          </span>
          <button
            type="button"
            onClick={() => setCountry('All')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
              country === 'All'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]'
            }`}
          >
            All ({FAMOUS_NAAT_TRACKS.length})
          </button>
          {countryOptions.map((c) => {
            const active = country === c.name;
            return (
              <button
                key={c.name}
                type="button"
                onClick={() => setCountry(c.name)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors border cursor-pointer ${
                  active
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]'
                }`}
              >
                {c.flag} {c.name} ({c.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Tracks List */}
      <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 divide-y divide-black/[0.08] dark:divide-white/[0.1]">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-[#526258] dark:text-[#A6B9AF]">
            No Naat or Nasheed matched your filter. Try clearing the search or choosing All countries.
          </div>
        ) : (
          filtered.map((track, idx) => {
            const active = activeTrackId === track.id;
            const hasPlayableAudio = Boolean(track.audioUrl);
            const hasYoutubeEmbed = Boolean(track.youtubeEmbedUrl);
            const isEmbedOpen = expandedEmbedId === track.id;
            const isExpanded = expandedTextId === track.id;
            return (
              <div
                key={track.id}
                className={`p-5 sm:p-6 transition-colors ${
                  active
                    ? 'bg-[#E6EFE9]/60 dark:bg-[#E6BD58]/10'
                    : 'hover:bg-[#F8F2E4]/60 dark:hover:bg-[#0F3125]/50'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4 min-w-0">
                    <span className="font-mono-num text-xs text-[#526258] dark:text-[#A6B9AF] w-6 pt-1 shrink-0 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
                        {track.flag} {track.country} · {track.language}
                      </p>
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                          {track.title}
                        </h3>
                        <span
                          dir="rtl"
                          className="font-arabic text-lg text-[#8E6312] dark:text-[#E6BD58]"
                        >
                          {track.arabicOrUrduTitle}
                        </span>
                      </div>
                      <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                        {track.reciter} · {track.kind}
                      </p>
                      <p className="text-xs sm:text-sm text-[#234135] dark:text-[#E5DEC9]">
                        {track.note}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 pl-10 sm:pl-0">
                    <span className="font-mono-num text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums">
                      {track.durationLabel}
                    </span>
                    {track.openingLines && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedTextId((prev) => (prev === track.id ? null : track.id))
                        }
                        className="min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#F3EDE0] dark:bg-[#E6BD58]/15 text-[#7A5B22] dark:text-[#E2C27E] hover:bg-[#EAE0CC] dark:hover:bg-[#E6BD58]/25"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        {isExpanded ? 'Hide' : 'Lines'}
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    {hasYoutubeEmbed && (
                      <button
                        type="button"
                        onClick={() => {
                          audioRef.current?.pause();
                          setIsPlaying(false);
                          setExpandedEmbedId((prev) => (prev === track.id ? null : track.id));
                        }}
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isEmbedOpen
                            ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                            : 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#234135] dark:text-[#E5DEC9] hover:bg-[#E1E7E4] dark:hover:bg-[#24332F]'
                        }`}
                      >
                        <Video className="w-3.5 h-3.5" />
                        {isEmbedOpen ? 'Hide Video' : 'Video'}
                      </button>
                    )}
                    {hasPlayableAudio && (() => {
                      const isSavedOffline = offlineIds.has(track.id);
                      const isSavingOffline = savingIds.has(track.id);
                      return (
                        <button
                          type="button"
                          onClick={() => void handleToggleOffline(track)}
                          disabled={isSavingOffline}
                          title={
                            isSavedOffline
                              ? 'Saved on device — tap to remove offline copy'
                              : 'Save audio to play without internet'
                          }
                          className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
                            isSavedOffline
                              ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/25 text-[#073F2C] dark:text-[#F6DC84]'
                              : 'bg-[#F8F2E4] dark:bg-[#0F3125] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:text-[#073F2C] dark:hover:text-[#F6DC84]'
                          }`}
                        >
                          {isSavingOffline ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isSavedOffline ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          {isSavingOffline ? 'Saving…' : isSavedOffline ? 'Saved Offline' : 'Save Offline'}
                        </button>
                      );
                    })()}
                    {hasPlayableAudio && (
                      <button
                        type="button"
                        onClick={() => handleSelectTrack(track)}
                        className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          active && isPlaying
                            ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                            : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#D8E6DD] dark:hover:bg-[#E6BD58]/25'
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
                    )}
                  </div>
                </div>

                {isEmbedOpen && track.youtubeEmbedUrl && (() => {
                  const versionIdx = selectedYoutubeVersion[track.id] ?? 0;
                  const activeEmbedSrc =
                    track.youtubeVersions?.[versionIdx]?.embedUrl ?? track.youtubeEmbedUrl;
                  return (
                    <div className="mt-4 sm:ml-10 space-y-2.5 max-w-xl">
                      {track.youtubeVersions && track.youtubeVersions.length > 1 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {track.youtubeVersions.map((ver, vIdx) => (
                            <button
                              key={ver.label}
                              type="button"
                              onClick={() =>
                                setSelectedYoutubeVersion((prev) => ({
                                  ...prev,
                                  [track.id]: vIdx,
                                }))
                              }
                              className={`min-h-[32px] px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                                versionIdx === vIdx
                                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                                  : 'bg-[#F8F2E4] dark:bg-[#0F3125] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/50'
                              }`}
                            >
                              {ver.label}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="rounded-xl overflow-hidden border border-[#C9962F]/25 dark:border-[#E6BD58]/22 bg-black aspect-video w-full">
                        <iframe
                          key={activeEmbedSrc}
                          src={activeEmbedSrc}
                          title={track.title}
                          loading="lazy"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                          referrerPolicy="strict-origin-when-cross-origin"
                          className="w-full h-full border-0"
                        />
                      </div>
                    </div>
                  );
                })()}

                {isExpanded && track.openingLines && (
                  <div className="mt-4 sm:ml-10 p-4 rounded-xl bg-[#F8F2E4] dark:bg-[#041710]/70 border border-[#C9962F]/18 dark:border-[#E6BD58]/16 space-y-1.5">
                    <p className="text-[11px] font-medium text-[#073F2C] dark:text-[#F6DC84] mb-2">
                      Original opening lines
                    </p>
                    {track.openingLines.map((line, i) => (
                      <p
                        key={i}
                        className="text-sm leading-relaxed text-[#0F2B21] dark:text-[#F7F1E2]"
                      >
                        {line}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
