import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  Globe,
  Loader2,
  Mic,
  Pause,
  Play,
  Repeat,
  Search,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import { BookmarkItem } from '../types';
import {
  BAYAN_COUNTRIES,
  VERIFIED_BAYAN_AUDIOS,
  type CountryBayanProfile,
  type VerifiedBayanAudio,
} from '../data/bayanatData';
import {
  getOfflineAudioBlobUrl,
  getSavedOfflineIds,
  removeAudioOffline,
  saveAudioOffline,
  saveBlobOffline,
} from '../lib/offlineAudio';

interface GeneratedBayan {
  id: string;
  country: string;
  flag: string;
  language: string;
  ttsLang: string;
  rtl: boolean;
  title: string;
  scriptText: string;
  englishSummary: string;
  takeaway: string;
}

interface BayanatViewProps {
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatBayanTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.includes(' ') || trimmed.length < 22) return trimmed;
  return trimmed
    .replace(/[-_]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Za-z])(\d{4})/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function getGeneratedOfflineKey(id: string): string {
  return `https://local.noor/bayan/${encodeURIComponent(id)}`;
}

export const BayanatView: React.FC<BayanatViewProps> = ({ bookmarks, onToggleBookmark }) => {
  const [selectedCountryId, setSelectedCountryId] = useState<string>('pakistan');
  const [selectedScholar, setSelectedScholar] = useState<string>('all');
  const [countrySearch, setCountrySearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState<number>(30);
  const [customCountry, setCustomCountry] = useState('');
  const [customLanguage, setCustomLanguage] = useState('Urdu');
  const [customTopic, setCustomTopic] = useState('');

  const [generatedBayan, setGeneratedBayan] = useState<GeneratedBayan | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  // Shared player for verified MP3 bayanat OR spoken AI bayan
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [activeAudioTitle, setActiveAudioTitle] = useState('');
  const [activeAudioSub, setActiveAudioSub] = useState('');
  const [activeRemoteUrl, setActiveRemoteUrl] = useState<string | null>(null);
  const [activeIsOffline, setActiveIsOffline] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeat, setRepeat] = useState(false);

  // Offline saved bayanat state
  const [offlineIds, setOfflineIds] = useState<Set<string>>(() => new Set());
  const [savingIds, setSavingIds] = useState<Set<string>>(() => new Set());
  const [saveProgress, setSaveProgress] = useState<Record<string, number | null>>({});
  const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());
  const activeBlobUrlRef = useRef<string | null>(null);
  const sourceStageRef = useRef<'offline' | 'direct' | 'proxy' | 'tts'>('direct');
  const activeRemoteUrlRef = useRef<string | null>(null);
  const fallbackAttemptedRef = useRef<string | null>(null);

  useEffect(() => {
    void getSavedOfflineIds(VERIFIED_BAYAN_AUDIOS).then((ids) => setOfflineIds(ids));
    const cache = ttsCacheRef.current;
    return () => {
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
      if (activeBlobUrlRef.current) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
    };
  }, []);

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return BAYAN_COUNTRIES;
    return BAYAN_COUNTRIES.filter(
      (c) =>
        c.country.toLowerCase().includes(q) ||
        c.language.toLowerCase().includes(q) ||
        c.traditionNote.toLowerCase().includes(q) ||
        c.scholars.some((s) => s.toLowerCase().includes(q))
    );
  }, [countrySearch]);

  const activeCountry: CountryBayanProfile =
    BAYAN_COUNTRIES.find((c) => c.id === selectedCountryId) ?? BAYAN_COUNTRIES[0];

  const countByCountry = useMemo(() => {
    const counts = new Map<string, number>();
    for (const track of VERIFIED_BAYAN_AUDIOS) {
      const key = track.country.toLowerCase();
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return counts;
  }, []);

  const availableScholars = useMemo(() => {
    if (selectedCountryId === 'offline') {
      return Array.from(
        new Set(VERIFIED_BAYAN_AUDIOS.filter((b) => offlineIds.has(b.id)).map((b) => b.speaker))
      );
    }
    if (selectedCountryId === 'all') {
      return Array.from(new Set(VERIFIED_BAYAN_AUDIOS.map((b) => b.speaker)));
    }
    return activeCountry.scholars;
  }, [activeCountry.scholars, offlineIds, selectedCountryId]);

  const matchingVerifiedAudios = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return VERIFIED_BAYAN_AUDIOS.filter((b) => {
      if (selectedCountryId === 'offline') {
        if (!offlineIds.has(b.id)) return false;
      } else {
        const countryMatch =
          selectedCountryId === 'all' ||
          b.country.toLowerCase() === activeCountry.country.toLowerCase();
        if (!countryMatch) return false;
      }
      const scholarMatch = selectedScholar === 'all' || b.speaker === selectedScholar;
      if (!scholarMatch) return false;
      if (!q) return true;
      if (selectedCountryId !== 'all' && selectedCountryId !== 'offline') return true;
      return (
        b.country.toLowerCase().includes(q) ||
        b.speaker.toLowerCase().includes(q) ||
        b.language.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.note.toLowerCase().includes(q)
      );
    });
  }, [activeCountry.country, countrySearch, offlineIds, selectedCountryId, selectedScholar]);

  useEffect(() => {
    setVisibleLimit(30);
  }, [selectedCountryId, selectedScholar, countrySearch]);

  const visibleVerifiedAudios = useMemo(
    () => matchingVerifiedAudios.slice(0, visibleLimit),
    [matchingVerifiedAudios, visibleLimit]
  );

  const releaseActiveBlobUrl = () => {
    if (activeBlobUrlRef.current) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
  };

  const tryProxyFallback = async (remoteUrl: string): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio || !remoteUrl || fallbackAttemptedRef.current === remoteUrl) return false;
    fallbackAttemptedRef.current = remoteUrl;
    sourceStageRef.current = 'proxy';
    const proxied = `/api/audio-proxy?url=${encodeURIComponent(remoteUrl)}`;
    audio.src = proxied;
    audio.load();
    setAudioLoading(true);
    setAudioError(null);
    try {
      await audio.play();
      setIsPlaying(true);
      setAudioLoading(false);
      return true;
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return true;
      setIsPlaying(false);
      setAudioLoading(false);
      return false;
    }
  };

  const playUrl = async (
    id: string,
    title: string,
    subtitle: string,
    src: string,
    options?: {
      remoteUrl?: string | null;
      stage?: 'offline' | 'direct' | 'proxy' | 'tts';
      isOffline?: boolean;
      ownsBlob?: boolean;
    }
  ) => {
    const audio = audioRef.current;
    if (!audio) return;

    if (activeAudioId === id && isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    setAudioError(null);
    setActiveAudioId(id);
    setActiveAudioTitle(title);
    setActiveAudioSub(subtitle);
    setActiveRemoteUrl(options?.remoteUrl ?? null);
    activeRemoteUrlRef.current = options?.remoteUrl ?? null;
    setActiveIsOffline(Boolean(options?.isOffline));
    sourceStageRef.current = options?.stage ?? 'direct';

    const switchingTrack = audio.dataset.bayanId !== id || audio.getAttribute('src') !== src;
    if (switchingTrack) {
      if (!options?.ownsBlob) {
        releaseActiveBlobUrl();
      }
      fallbackAttemptedRef.current = null;
      audio.dataset.bayanId = id;
      audio.src = src;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    setAudioLoading(true);
    try {
      await audio.play();
      setIsPlaying(true);
      setAudioLoading(false);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return;

      // Retry direct remote streams once via same-origin proxy before reporting failure
      if (options?.stage === 'direct' && options.remoteUrl) {
        const ok = await tryProxyFallback(options.remoteUrl);
        if (ok) return;
      }

      setIsPlaying(false);
      setAudioLoading(false);
      setAudioError(
        options?.isOffline
          ? 'Could not play saved offline audio. Try saving it again.'
          : 'Could not stream audio right now. Save it offline when connected to play without internet.'
      );
    }
  };

  const handlePlayVerified = async (track: VerifiedBayanAudio) => {
    if (activeAudioId === track.id && isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    const displayTitle = formatBayanTitle(track.title);
    const subtitle = `${track.flag} ${track.country} · ${track.speaker} · ${track.language}`;

    // Always prefer saved offline copy first for instant & offline playback
    const offlineBlobUrl = await getOfflineAudioBlobUrl(track.audioUrl);
    if (offlineBlobUrl) {
      releaseActiveBlobUrl();
      activeBlobUrlRef.current = offlineBlobUrl;
      void playUrl(track.id, displayTitle, subtitle, offlineBlobUrl, {
        remoteUrl: track.audioUrl,
        stage: 'offline',
        isOffline: true,
        ownsBlob: true,
      });
      return;
    }

    // If the user is offline and track isn't saved, give an immediate helpful message
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setActiveAudioId(track.id);
      setActiveAudioTitle(displayTitle);
      setActiveAudioSub(subtitle);
      setActiveRemoteUrl(track.audioUrl);
      activeRemoteUrlRef.current = track.audioUrl;
      setActiveIsOffline(false);
      setIsPlaying(false);
      setAudioLoading(false);
      setAudioError(
        'You are offline. Tap Save Offline while connected to listen to this bayan without internet.'
      );
      return;
    }

    void playUrl(track.id, displayTitle, subtitle, track.audioUrl, {
      remoteUrl: track.audioUrl,
      stage: 'direct',
      isOffline: false,
    });
  };

  const handleToggleOffline = async (track: VerifiedBayanAudio) => {
    if (savingIds.has(track.id)) return;
    setOfflineNotice(null);
    const displayTitle = formatBayanTitle(track.title);

    if (offlineIds.has(track.id)) {
      await removeAudioOffline(track.audioUrl);
      setOfflineIds((prev) => {
        const next = new Set(prev);
        next.delete(track.id);
        return next;
      });
      if (activeAudioId === track.id) setActiveIsOffline(false);
      setOfflineNotice(`Removed "${displayTitle}" from offline storage.`);
      return;
    }

    setSavingIds((prev) => new Set(prev).add(track.id));
    setSaveProgress((prev) => ({ ...prev, [track.id]: 0 }));
    try {
      await saveAudioOffline(track.audioUrl, (pct) => {
        setSaveProgress((prev) => ({ ...prev, [track.id]: pct }));
      });
      setOfflineIds((prev) => new Set(prev).add(track.id));
      if (activeAudioId === track.id) setActiveIsOffline(true);
      setOfflineNotice(`Saved "${displayTitle}" — ready to play offline anytime.`);
    } catch (err) {
      setOfflineNotice(
        err instanceof Error ? err.message : 'Could not save this bayan offline right now.'
      );
    } finally {
      setSavingIds((prev) => {
        const next = new Set(prev);
        next.delete(track.id);
        return next;
      });
      setSaveProgress((prev) => {
        const next = { ...prev };
        delete next[track.id];
        return next;
      });
    }
  };

  const handleListenGenerated = async (bayan: GeneratedBayan) => {
    const offlineKey = getGeneratedOfflineKey(bayan.id);
    const cached = ttsCacheRef.current.get(bayan.id);
    if (cached) {
      void playUrl(
        bayan.id,
        bayan.title,
        `${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`,
        cached,
        { stage: 'tts', isOffline: offlineIds.has(bayan.id) }
      );
      return;
    }

    const savedBlobUrl = await getOfflineAudioBlobUrl(offlineKey);
    if (savedBlobUrl) {
      ttsCacheRef.current.set(bayan.id, savedBlobUrl);
      void playUrl(
        bayan.id,
        bayan.title,
        `${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`,
        savedBlobUrl,
        { stage: 'offline', isOffline: true }
      );
      return;
    }

    setAudioError(null);
    setActiveAudioId(bayan.id);
    setActiveAudioTitle(bayan.title);
    setActiveAudioSub(`${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`);
    setActiveRemoteUrl(null);
    activeRemoteUrlRef.current = null;
    setActiveIsOffline(false);
    setAudioLoading(true);

    try {
      const resp = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: bayan.scriptText,
          lang: bayan.ttsLang,
        }),
      });
      if (!resp.ok) {
        const payload = (await resp.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || 'Could not generate spoken audio right now.');
      }
      const blob = await resp.blob();
      const blobUrl = URL.createObjectURL(blob);
      ttsCacheRef.current.set(bayan.id, blobUrl);
      await saveBlobOffline(offlineKey, blob).catch(() => undefined);
      setOfflineIds((prev) => new Set(prev).add(bayan.id));
      await playUrl(
        bayan.id,
        bayan.title,
        `${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`,
        blobUrl,
        { stage: 'tts', isOffline: true }
      );
    } catch (err) {
      setAudioLoading(false);
      setIsPlaying(false);
      setAudioError(err instanceof Error ? err.message : 'Unable to play spoken bayan right now.');
    }
  };

  const handleGenerateTopic = async (
    country: string,
    flag: string,
    language: string,
    ttsLang: string,
    rtl: boolean,
    topic: string,
    traditionNote?: string
  ) => {
    const cleanTopic = topic.trim();
    if (!cleanTopic || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const res = await fetch('/api/bayan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          country,
          language,
          topic: cleanTopic,
          scholarStyle: traditionNote,
        }),
      });
      const data = (await res.json()) as {
        title?: string;
        scriptText?: string;
        englishSummary?: string;
        takeaway?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Could not prepare this bayan right now.');
      }
      const next: GeneratedBayan = {
        id: `bayan-${Date.now()}`,
        country,
        flag,
        language,
        ttsLang,
        rtl,
        title: data.title || cleanTopic,
        scriptText: data.scriptText || '',
        englishSummary: data.englishSummary || '',
        takeaway: data.takeaway || '',
      };
      setGeneratedBayan(next);
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Unable to reach Bayan service.');
    } finally {
      setGenerating(false);
    }
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCountry = customCountry.trim() || activeCountry.country;
    const targetTopic = customTopic.trim() || 'Respect, Barakah, and Good Character';
    const matched = BAYAN_COUNTRIES.find(
      (c) => c.country.toLowerCase() === targetCountry.toLowerCase()
    );
    const lang = matched ? matched.language : customLanguage;
    const langToCode: Record<string, { code: string; rtl: boolean }> = {
      Urdu: { code: 'ur', rtl: true },
      Pashto: { code: 'ps', rtl: true },
      Arabic: { code: 'ar', rtl: true },
      English: { code: 'en', rtl: false },
      Turkish: { code: 'tr', rtl: false },
      Malay: { code: 'ms', rtl: false },
      Indonesian: { code: 'id', rtl: false },
      Bengali: { code: 'bn', rtl: false },
      Hindi: { code: 'hi', rtl: false },
      French: { code: 'fr', rtl: false },
      German: { code: 'de', rtl: false },
    };
    const meta = langToCode[lang] ?? { code: 'en', rtl: false };
    void handleGenerateTopic(
      targetCountry,
      matched?.flag ?? '🌍',
      lang,
      meta.code,
      meta.rtl,
      targetTopic,
      matched?.traditionNote
    );
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  const handleStopAudio = () => {
    audioRef.current?.pause();
    if (audioRef.current) {
      audioRef.current.currentTime = 0;
      delete audioRef.current.dataset.bayanId;
    }
    releaseActiveBlobUrl();
    setIsPlaying(false);
    setActiveAudioId(null);
    setActiveRemoteUrl(null);
    activeRemoteUrlRef.current = null;
    setActiveIsOffline(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
    fallbackAttemptedRef.current = null;
  };

  const activeTrackObj = useMemo(
    () => (activeAudioId ? VERIFIED_BAYAN_AUDIOS.find((b) => b.id === activeAudioId) ?? null : null),
    [activeAudioId]
  );

  const savedVerifiedCount = useMemo(
    () => VERIFIED_BAYAN_AUDIOS.filter((b) => offlineIds.has(b.id)).length,
    [offlineIds]
  );

  const isGeneratedSaved = generatedBayan
    ? bookmarks.some((b) => b.id === generatedBayan.id)
    : false;

  return (
    <div className="animate-fade-in space-y-7 pb-6">
      <audio
        ref={audioRef}
        loop={repeat}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onCanPlay={() => setAudioLoading(false)}
        onWaiting={() => setAudioLoading(true)}
        onPlaying={() => {
          setAudioLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => {
          setAudioLoading(false);
          setIsPlaying(false);
        }}
        onEnded={() => {
          if (!repeat) {
            setIsPlaying(false);
            setCurrentTime(0);
          }
        }}
        onError={() => {
          const remote = activeRemoteUrlRef.current;
          if (sourceStageRef.current === 'direct' && remote) {
            void tryProxyFallback(remote).then((ok) => {
              if (!ok) {
                setAudioLoading(false);
                setIsPlaying(false);
                setAudioError(
                  'Could not stream audio right now. Save it offline when connected to play without internet.'
                );
              }
            });
            return;
          }
          setAudioLoading(false);
          setIsPlaying(false);
          setAudioError(
            sourceStageRef.current === 'offline'
              ? 'Could not play saved offline audio. Try saving it again.'
              : 'Could not stream audio right now. Save it offline when connected to play without internet.'
          );
        }}
      />

      {/* Header */}
      <div className="border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-5">
        <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-1 inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          Global Bayanat · {BAYAN_COUNTRIES.length} Countries · {VERIFIED_BAYAN_AUDIOS.length} Scholar Recordings
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
          Bayanat of every country
        </h1>
        <p className="mt-2 text-sm text-[#526258] dark:text-[#A6B9AF] max-w-2xl">
          Stream full audio bayanat from respected scholars across all {BAYAN_COUNTRIES.length} countries — or tap <strong>Save Offline</strong> on any bayan to listen anytime without internet.
        </p>
        {offlineNotice && (
          <p className="mt-2 text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]" role="status">
            {offlineNotice}
          </p>
        )}
      </div>

      {/* Sticky Audio Player */}
      {activeAudioId && (
        <div className="sticky top-[60px] sm:top-[68px] z-20 rounded-2xl bg-[#073F2C] dark:bg-[#16342F] text-white p-4 shadow-lg border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-xl sm:text-2xl font-semibold truncate">
                {activeAudioTitle}
              </p>
              <p className="text-xs text-white/75 truncate">{activeAudioSub}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {activeTrackObj && (
                <button
                  type="button"
                  onClick={() => void handleToggleOffline(activeTrackObj)}
                  disabled={savingIds.has(activeTrackObj.id)}
                  aria-label={
                    offlineIds.has(activeTrackObj.id)
                      ? 'Saved offline — tap to remove'
                      : 'Save bayan offline'
                  }
                  className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-70 ${
                    offlineIds.has(activeTrackObj.id)
                      ? 'bg-[#E2C27E] text-[#041710]'
                      : 'bg-white/15 hover:bg-white/25 text-white'
                  }`}
                >
                  {savingIds.has(activeTrackObj.id) ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : offlineIds.has(activeTrackObj.id) ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span className="hidden sm:inline">
                    {savingIds.has(activeTrackObj.id)
                      ? saveProgress[activeTrackObj.id] != null
                        ? `${saveProgress[activeTrackObj.id]}%`
                        : 'Saving…'
                      : offlineIds.has(activeTrackObj.id)
                        ? 'Offline'
                        : 'Save'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  const audio = audioRef.current;
                  if (!audio) return;
                  if (isPlaying) {
                    audio.pause();
                    setIsPlaying(false);
                  } else if (activeTrackObj) {
                    void handlePlayVerified(activeTrackObj);
                  } else {
                    void audio.play().catch(() => setIsPlaying(false));
                  }
                }}
                aria-label={isPlaying ? 'Pause bayan' : 'Play bayan'}
                className="min-h-[40px] min-w-[40px] rounded-full bg-white text-[#073F2C] hover:bg-[#F1E8D3] flex items-center justify-center cursor-pointer"
              >
                {audioLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setRepeat((v) => !v)}
                aria-label="Toggle repeat"
                className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer ${
                  repeat ? 'bg-[#E2C27E] text-[#041710]' : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleStopAudio}
                aria-label="Close player"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-4 h-4 text-[#E2C27E] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Seek bayan audio"
              className="flex-1 accent-[#E2C27E] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-[11px] text-white/80 tabular-nums shrink-0">
              {formatClock(currentTime)} / {formatClock(duration)}
            </span>
          </div>
          {activeIsOffline && !audioError && (
            <p className="text-[11px] text-[#E2C27E] inline-flex items-center gap-1.5">
              <WifiOff className="w-3 h-3" />
              Playing offline from your device
            </p>
          )}
          {audioError && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#FCA5A5]">{audioError}</p>
              {activeRemoteUrl && activeTrackObj && !offlineIds.has(activeTrackObj.id) && (
                <button
                  type="button"
                  onClick={() => void handleToggleOffline(activeTrackObj)}
                  disabled={savingIds.has(activeTrackObj.id)}
                  className="text-[11px] font-semibold text-[#E2C27E] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Save offline
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Search & Country Strip */}
      <div className="space-y-3">
        <div className="relative max-w-lg">
          <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="Search country, scholar, or language (e.g. Tariq Jameel, Mufti Menk, Egypt)…"
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setSelectedCountryId('offline');
              setSelectedScholar('all');
            }}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              selectedCountryId === 'offline'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/50'
            }`}
          >
            <WifiOff className="w-3.5 h-3.5" />
            Offline · {savedVerifiedCount}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCountryId('all');
              setSelectedScholar('all');
            }}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              selectedCountryId === 'all'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/50'
            }`}
          >
            🌍 All {BAYAN_COUNTRIES.length} Countries · {VERIFIED_BAYAN_AUDIOS.length}
          </button>
          {filteredCountries.map((c) => {
            const active = selectedCountryId === c.id;
            const audioCount = countByCountry.get(c.country.toLowerCase()) || 0;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelectedCountryId(c.id);
                  setSelectedScholar('all');
                }}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/50'
                }`}
              >
                {c.flag} {c.country} · {audioCount}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Country Bayanat Section */}
      <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#8E6312] dark:text-[#E6BD58]">
              {selectedCountryId === 'offline'
                ? `Saved on this device · ${savedVerifiedCount} offline bayanat`
                : selectedCountryId === 'all'
                  ? `🌍 All ${BAYAN_COUNTRIES.length} Countries · Worldwide Scholars`
                  : `${activeCountry.flag} ${activeCountry.country} · ${activeCountry.language}`}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              {selectedCountryId === 'offline'
                ? 'Offline Bayanat'
                : selectedCountryId === 'all'
                  ? 'World Scholar Bayanat'
                  : `${activeCountry.country} Bayanat`}
            </h2>
            <p className="text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF] mt-0.5">
              {selectedCountryId === 'offline'
                ? 'Saved bayanat play anytime without an internet connection.'
                : selectedCountryId === 'all'
                  ? 'Browse every scholar recording across all countries or filter by speaker below.'
                  : activeCountry.traditionNote}
            </p>
          </div>
        </div>

        {/* Scholar Filter Row */}
        {availableScholars.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#526258] dark:text-[#A6B9AF]">
              {selectedCountryId === 'all'
                ? 'Filter by Scholar'
                : `Scholars from ${activeCountry.country}`}
            </p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedScholar('all')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  selectedScholar === 'all'
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/35 dark:border-[#E6BD58]/40'
                    : 'bg-transparent text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/40'
                }`}
              >
                All Scholars
              </button>
              {availableScholars.map((scholar) => {
                const isSelected = selectedScholar === scholar;
                return (
                  <button
                    key={scholar}
                    type="button"
                    onClick={() => setSelectedScholar(scholar)}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/35 dark:border-[#E6BD58]/40'
                        : 'bg-transparent text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/40'
                    }`}
                  >
                    {scholar}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Verified MP3 Audio Bayanat */}
        {matchingVerifiedAudios.length > 0 && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84]">
              {selectedCountryId === 'offline'
                ? `Ready to Play Offline (${matchingVerifiedAudios.length})`
                : `Full Audio Bayanat (${matchingVerifiedAudios.length}) · Stream or Play Offline`}
            </p>
            <div className="divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18 rounded-xl border border-black/[0.07] dark:border-white/[0.1] overflow-hidden">
              {visibleVerifiedAudios.map((track) => {
                const active = activeAudioId === track.id;
                const isSaved = offlineIds.has(track.id);
                const isSaving = savingIds.has(track.id);
                const pct = saveProgress[track.id];
                const displayTitle = formatBayanTitle(track.title);
                return (
                  <div
                    key={track.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      active ? 'bg-[#E6EFE9]/60 dark:bg-[#E6BD58]/10' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] break-words">
                        {displayTitle}
                      </p>
                      <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                        {track.flag}{' '}
                        {selectedCountryId === 'all' || selectedCountryId === 'offline'
                          ? `${track.country} · `
                          : ''}
                        {track.speaker} · {track.language} — {track.note}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handlePlayVerified(track)}
                        className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                          active && isPlaying
                            ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                            : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#D8E6DD]'
                        }`}
                      >
                        {active && audioLoading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : active && isPlaying ? (
                          <Pause className="w-3.5 h-3.5 fill-current" />
                        ) : (
                          <Play className="w-3.5 h-3.5 fill-current" />
                        )}
                        {active && isPlaying
                          ? 'Pause'
                          : isSaved
                            ? 'Play Offline'
                            : 'Play Bayan'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleOffline(track)}
                        disabled={isSaving}
                        aria-label={
                          isSaved
                            ? `Remove ${displayTitle} from offline storage`
                            : `Save ${displayTitle} for offline playback`
                        }
                        className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer disabled:opacity-70 ${
                          isSaved
                            ? 'bg-[#8E6312]/10 dark:bg-[#E6BD58]/15 text-[#7A5B23] dark:text-[#E2C27E] border-[#8E6312]/30 dark:border-[#E6BD58]/30'
                            : 'bg-transparent text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/40 hover:text-[#073F2C] dark:hover:text-[#F6DC84]'
                        }`}
                      >
                        {isSaving ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : isSaved ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        {isSaving
                          ? pct != null
                            ? `${pct}%`
                            : 'Saving…'
                          : isSaved
                            ? 'Saved Offline'
                            : 'Save Offline'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            {matchingVerifiedAudios.length > visibleLimit && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 30)}
                  className="min-h-[40px] px-5 rounded-xl bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#D8E6DD] dark:hover:bg-[#E6BD58]/25 text-xs font-semibold cursor-pointer"
                >
                  Show more bayanat ({matchingVerifiedAudios.length - visibleLimit} remaining)
                </button>
              </div>
            )}
          </div>
        )}

        {matchingVerifiedAudios.length === 0 && (
          <div className="py-6 space-y-2">
            <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
              {selectedCountryId === 'offline'
                ? 'No bayanat saved offline yet. Open any country and tap "Save Offline" on a bayan to listen anytime without internet.'
                : 'No recordings match that filter yet. Try clearing the search or picking another scholar.'}
            </p>
            {selectedCountryId === 'offline' && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCountryId('all');
                  setSelectedScholar('all');
                }}
                className="min-h-[36px] px-4 rounded-xl bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold cursor-pointer"
              >
                Browse All Bayanat
              </button>
            )}
          </div>
        )}

        {/* Spoken On-Demand Reminders in Native Language */}
        {selectedCountryId !== 'all' && selectedCountryId !== 'offline' && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84]">
              Tap any topic to open &amp; listen in {activeCountry.language}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeCountry.topics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={generating}
                  onClick={() =>
                    void handleGenerateTopic(
                      activeCountry.country,
                      activeCountry.flag,
                      activeCountry.language,
                      activeCountry.ttsLang,
                      activeCountry.rtl,
                      topic,
                      activeCountry.traditionNote
                    )
                  }
                  className="p-4 rounded-xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 hover:border-[#073F2C] dark:hover:border-[#E6BD58] bg-[#F8F2E4]/60 dark:bg-[#041710]/50 text-left flex items-center justify-between gap-3 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span
                    dir={activeCountry.rtl ? 'rtl' : 'ltr'}
                    className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2]"
                  >
                    {topic}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] flex items-center justify-center shrink-0">
                    <Mic className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {generating && (
          <div className="p-5 rounded-xl bg-[#E6EFE9]/60 dark:bg-[#E6BD58]/10 flex items-center gap-3 text-sm text-[#073F2C] dark:text-[#F6DC84]">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            Preparing a calm bayan reminder in {activeCountry.language}…
          </div>
        )}

        {genError && (
          <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{genError}</p>
        )}

        {/* Active Generated Bayan Reader + Play Audio */}
        {generatedBayan && (
          <article className="rounded-2xl border border-[#073F2C]/25 dark:border-[#E6BD58]/35 bg-[#F8F2E4] dark:bg-[#041710] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#8E6312] dark:text-[#E6BD58]">
                  {generatedBayan.flag} {generatedBayan.country} · {generatedBayan.language}
                </p>
                <h3
                  dir={generatedBayan.rtl ? 'rtl' : 'ltr'}
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]"
                >
                  {generatedBayan.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleListenGenerated(generatedBayan)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {activeAudioId === generatedBayan.id && audioLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : activeAudioId === generatedBayan.id && isPlaying ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current" />
                  )}
                  {activeAudioId === generatedBayan.id && isPlaying
                    ? 'Pause'
                    : `Listen in ${generatedBayan.language}`}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      id: generatedBayan.id,
                      kind: 'reflection',
                      title: `${generatedBayan.flag} ${generatedBayan.title}`,
                      content: `${generatedBayan.scriptText}\n\nSummary: ${generatedBayan.englishSummary}`,
                      source: `${generatedBayan.country} Bayan (${generatedBayan.language})`,
                    })
                  }
                  aria-label={isGeneratedSaved ? 'Remove saved bayan' : 'Save bayan'}
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 flex items-center justify-center text-[#526258] dark:text-[#A6B9AF] cursor-pointer"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      isGeneratedSaved
                        ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]'
                        : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            <p
              dir={generatedBayan.rtl ? 'rtl' : 'ltr'}
              className={`text-[15px] leading-relaxed text-[#0F2B21] dark:text-[#F7F1E2] whitespace-pre-line ${
                generatedBayan.rtl ? 'font-arabic text-xl leading-[2]' : ''
              }`}
            >
              {generatedBayan.scriptText}
            </p>

            <div className="pt-3 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 space-y-1.5 text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF]">
              <p>
                <strong className="text-[#0F2B21] dark:text-[#F7F1E2]">English Summary:</strong>{' '}
                {generatedBayan.englishSummary}
              </p>
              <p>
                <strong className="text-[#073F2C] dark:text-[#F6DC84]">Today’s Action:</strong>{' '}
                {generatedBayan.takeaway}
              </p>
            </div>
          </article>
        )}
      </section>

      {/* Custom Any Country Bayan Form */}
      <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-7 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
            Request a Bayan for any other country
          </h2>
          <p className="text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF]">
            Type any country and topic to generate a peaceful spoken reminder in your chosen language.
          </p>
        </div>

        <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={customCountry}
            onChange={(e) => setCustomCountry(e.target.value)}
            placeholder="Country (e.g. France, Bosnia, Somalia)"
            className="sm:col-span-4 min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
          />
          <select
            value={customLanguage}
            onChange={(e) => setCustomLanguage(e.target.value)}
            aria-label="Language"
            className="sm:col-span-3 min-h-[42px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
          >
            {[
              'Urdu',
              'Pashto',
              'Arabic',
              'English',
              'Turkish',
              'Malay',
              'Indonesian',
              'Bengali',
              'Hindi',
              'French',
              'German',
            ].map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="Topic (e.g. Respect, Barakah, Sabar)"
            className="sm:col-span-3 min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
          />
          <button
            type="submit"
            disabled={generating}
            className="sm:col-span-2 min-h-[42px] px-4 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {generating ? 'Loading…' : 'Open Bayan'}
          </button>
        </form>
      </section>
    </div>
  );
};
