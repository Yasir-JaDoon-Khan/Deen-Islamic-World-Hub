import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Globe,
  Loader2,
  Mic,
  Pause,
  Play,
  Repeat,
  Search,
  Volume2,
  X,
} from 'lucide-react';
import { BookmarkItem } from '../types';
import {
  BAYAN_COUNTRIES,
  VERIFIED_BAYAN_AUDIOS,
  type CountryBayanProfile,
  type VerifiedBayanAudio,
} from '../data/bayanatData';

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
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeat, setRepeat] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ttsCacheRef = useRef<Map<string, string>>(new Map());

  useEffect(() => {
    const cache = ttsCacheRef.current;
    return () => {
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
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
    if (selectedCountryId === 'all') {
      return Array.from(new Set(VERIFIED_BAYAN_AUDIOS.map((b) => b.speaker)));
    }
    return activeCountry.scholars;
  }, [activeCountry.scholars, selectedCountryId]);

  const matchingVerifiedAudios = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    return VERIFIED_BAYAN_AUDIOS.filter((b) => {
      const countryMatch =
        selectedCountryId === 'all' ||
        b.country.toLowerCase() === activeCountry.country.toLowerCase();
      if (!countryMatch) return false;
      const scholarMatch = selectedScholar === 'all' || b.speaker === selectedScholar;
      if (!scholarMatch) return false;
      if (!q) return true;
      if (selectedCountryId !== 'all') return true;
      return (
        b.country.toLowerCase().includes(q) ||
        b.speaker.toLowerCase().includes(q) ||
        b.language.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.note.toLowerCase().includes(q)
      );
    });
  }, [activeCountry.country, countrySearch, selectedCountryId, selectedScholar]);

  useEffect(() => {
    setVisibleLimit(30);
  }, [selectedCountryId, selectedScholar, countrySearch]);

  const visibleVerifiedAudios = useMemo(
    () => matchingVerifiedAudios.slice(0, visibleLimit),
    [matchingVerifiedAudios, visibleLimit]
  );

  const playUrl = async (id: string, title: string, subtitle: string, src: string) => {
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

    if (audio.getAttribute('src') !== src) {
      audio.src = src;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    setAudioLoading(true);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return;
      setIsPlaying(false);
      setAudioError('Could not stream audio right now. Please check your connection.');
    } finally {
      setAudioLoading(false);
    }
  };

  const handlePlayVerified = (track: VerifiedBayanAudio) => {
    void playUrl(
      track.id,
      track.title,
      `${track.flag} ${track.country} · ${track.speaker} · ${track.language}`,
      track.audioUrl
    );
  };

  const handleListenGenerated = async (bayan: GeneratedBayan) => {
    const cached = ttsCacheRef.current.get(bayan.id);
    if (cached) {
      void playUrl(
        bayan.id,
        bayan.title,
        `${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`,
        cached
      );
      return;
    }

    setAudioError(null);
    setActiveAudioId(bayan.id);
    setActiveAudioTitle(bayan.title);
    setActiveAudioSub(`${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`);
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
      await playUrl(
        bayan.id,
        bayan.title,
        `${bayan.flag} ${bayan.country} · ${bayan.language} Reminder`,
        blobUrl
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
    if (audioRef.current) audioRef.current.currentTime = 0;
    setIsPlaying(false);
    setActiveAudioId(null);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  };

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
        onWaiting={() => setAudioLoading(true)}
        onPlaying={() => {
          setAudioLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          if (!repeat) {
            setIsPlaying(false);
            setCurrentTime(0);
          }
        }}
        onError={() => {
          setAudioLoading(false);
          setIsPlaying(false);
          setAudioError('Could not load audio stream right now.');
        }}
      />

      {/* Header */}
      <div className="border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1 inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5" />
          Global Bayanat · {BAYAN_COUNTRIES.length} Countries · {VERIFIED_BAYAN_AUDIOS.length} Scholar Recordings
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
          Bayanat of every country
        </h1>
        <p className="mt-2 text-sm text-[#56635F] dark:text-[#98A6A1] max-w-2xl">
          Stream full audio bayanat from respected scholars across all {BAYAN_COUNTRIES.length} countries — Pakistan, Afghanistan, Saudi Arabia, India, Bangladesh, UAE, Qatar, Kuwait, Egypt, Turkey, Malaysia, Indonesia, Morocco, Jordan, UK, USA, Canada, South Africa, Nigeria, and Germany — plus on-demand spoken reminders in each country’s local language.
        </p>
      </div>

      {/* Sticky Audio Player */}
      {activeAudioId && (
        <div className="sticky top-[60px] sm:top-[68px] z-20 rounded-2xl bg-[#0F5149] dark:bg-[#16342F] text-white p-4 shadow-lg border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-display text-xl sm:text-2xl font-semibold truncate">
                {activeAudioTitle}
              </p>
              <p className="text-xs text-white/75 truncate">{activeAudioSub}</p>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const audio = audioRef.current;
                  if (!audio) return;
                  if (isPlaying) {
                    audio.pause();
                    setIsPlaying(false);
                  } else {
                    void audio.play().catch(() => setIsPlaying(false));
                  }
                }}
                aria-label={isPlaying ? 'Pause bayan' : 'Play bayan'}
                className="min-h-[40px] min-w-[40px] rounded-full bg-white text-[#0F5149] hover:bg-[#EFF2F0] flex items-center justify-center cursor-pointer"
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
                  repeat ? 'bg-[#E2C27E] text-[#0D1412]' : 'bg-white/10 hover:bg-white/20 text-white'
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
          {audioError && <p className="text-xs text-[#FCA5A5]">{audioError}</p>}
        </div>
      )}

      {/* Search & Country Strip */}
      <div className="space-y-3">
        <div className="relative max-w-lg">
          <Search className="w-4 h-4 text-[#56635F] dark:text-[#98A6A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={countrySearch}
            onChange={(e) => setCountrySearch(e.target.value)}
            placeholder="Search country, scholar, or language (e.g. Tariq Jameel, Mufti Menk, Egypt)…"
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCountryId('all');
              setSelectedScholar('all');
            }}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
              selectedCountryId === 'all'
                ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] border-transparent'
                : 'bg-white dark:bg-[#141E1B] text-[#32403C] dark:text-[#CFD7D4] border-black/10 dark:border-white/15 hover:border-[#0F5149]/50'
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
                    ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] border-transparent'
                    : 'bg-white dark:bg-[#141E1B] text-[#32403C] dark:text-[#CFD7D4] border-black/10 dark:border-white/15 hover:border-[#0F5149]/50'
                }`}
              >
                {c.flag} {c.country} · {audioCount}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Country Bayanat Section */}
      <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#967232] dark:text-[#C9A45C]">
              {selectedCountryId === 'all'
                ? `🌍 All ${BAYAN_COUNTRIES.length} Countries · Worldwide Scholars`
                : `${activeCountry.flag} ${activeCountry.country} · ${activeCountry.language}`}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              {selectedCountryId === 'all'
                ? 'World Scholar Bayanat'
                : `${activeCountry.country} Bayanat`}
            </h2>
            <p className="text-xs sm:text-sm text-[#56635F] dark:text-[#98A6A1] mt-0.5">
              {selectedCountryId === 'all'
                ? 'Browse every scholar recording across all countries or filter by speaker below.'
                : activeCountry.traditionNote}
            </p>
          </div>
        </div>

        {/* Scholar Filter Row */}
        {availableScholars.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#56635F] dark:text-[#98A6A1]">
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
                    ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149]/35 dark:border-[#5FA89A]/40'
                    : 'bg-transparent text-[#56635F] dark:text-[#98A6A1] border-black/10 dark:border-white/15 hover:border-[#0F5149]/40'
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
                        ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149]/35 dark:border-[#5FA89A]/40'
                        : 'bg-transparent text-[#32403C] dark:text-[#CFD7D4] border-black/10 dark:border-white/15 hover:border-[#0F5149]/40'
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
            <p className="text-xs font-semibold text-[#0F5149] dark:text-[#74B8AB]">
              Full Audio Bayanat ({matchingVerifiedAudios.length}) · Direct MP3 Streams
            </p>
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] rounded-xl border border-black/[0.07] dark:border-white/[0.1] overflow-hidden">
              {visibleVerifiedAudios.map((track) => {
                const active = activeAudioId === track.id;
                return (
                  <div
                    key={track.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      active ? 'bg-[#E7F0EE]/60 dark:bg-[#5FA89A]/10' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                        {track.title}
                      </p>
                      <p className="text-xs text-[#56635F] dark:text-[#98A6A1]">
                        {track.flag}{' '}
                        {selectedCountryId === 'all' ? `${track.country} · ` : ''}
                        {track.speaker} · {track.language} — {track.note}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handlePlayVerified(track)}
                      className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                        active && isPlaying
                          ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                          : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2]'
                      }`}
                    >
                      {active && audioLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : active && isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-current" />
                      )}
                      {active && isPlaying ? 'Pause' : 'Play Bayan'}
                    </button>
                  </div>
                );
              })}
            </div>
            {matchingVerifiedAudios.length > visibleLimit && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => setVisibleLimit((n) => n + 30)}
                  className="min-h-[40px] px-5 rounded-xl bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2] dark:hover:bg-[#5FA89A]/25 text-xs font-semibold cursor-pointer"
                >
                  Show more bayanat ({matchingVerifiedAudios.length - visibleLimit} remaining)
                </button>
              </div>
            )}
          </div>
        )}

        {matchingVerifiedAudios.length === 0 && (
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1] py-4">
            No recordings match that filter yet. Try clearing the search or picking another scholar.
          </p>
        )}

        {/* Spoken On-Demand Reminders in Native Language */}
        {selectedCountryId !== 'all' && (
          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#0F5149] dark:text-[#74B8AB]">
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
                  className="p-4 rounded-xl border border-black/[0.08] dark:border-white/[0.1] hover:border-[#0F5149] dark:hover:border-[#5FA89A] bg-[#F6F7F5]/60 dark:bg-[#0D1412]/50 text-left flex items-center justify-between gap-3 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <span
                    dir={activeCountry.rtl ? 'rtl' : 'ltr'}
                    className="text-sm font-medium text-[#17211E] dark:text-[#ECF0EE]"
                  >
                    {topic}
                  </span>
                  <span className="w-8 h-8 rounded-full bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] flex items-center justify-center shrink-0">
                    <Mic className="w-3.5 h-3.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {generating && (
          <div className="p-5 rounded-xl bg-[#E7F0EE]/60 dark:bg-[#5FA89A]/10 flex items-center gap-3 text-sm text-[#0F5149] dark:text-[#74B8AB]">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            Preparing a calm bayan reminder in {activeCountry.language}…
          </div>
        )}

        {genError && (
          <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{genError}</p>
        )}

        {/* Active Generated Bayan Reader + Play Audio */}
        {generatedBayan && (
          <article className="rounded-2xl border border-[#0F5149]/25 dark:border-[#5FA89A]/35 bg-[#F6F7F5] dark:bg-[#0D1412] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-[#967232] dark:text-[#C9A45C]">
                  {generatedBayan.flag} {generatedBayan.country} · {generatedBayan.language}
                </p>
                <h3
                  dir={generatedBayan.rtl ? 'rtl' : 'ltr'}
                  className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]"
                >
                  {generatedBayan.title}
                </h3>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleListenGenerated(generatedBayan)}
                  className="min-h-[40px] px-4 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
                  className="min-h-[40px] min-w-[40px] rounded-xl border border-black/10 dark:border-white/15 flex items-center justify-center text-[#56635F] dark:text-[#98A6A1] cursor-pointer"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      isGeneratedSaved
                        ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]'
                        : ''
                    }`}
                  />
                </button>
              </div>
            </div>

            <p
              dir={generatedBayan.rtl ? 'rtl' : 'ltr'}
              className={`text-[15px] leading-relaxed text-[#17211E] dark:text-[#ECF0EE] whitespace-pre-line ${
                generatedBayan.rtl ? 'font-arabic text-xl leading-[2]' : ''
              }`}
            >
              {generatedBayan.scriptText}
            </p>

            <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.1] space-y-1.5 text-xs sm:text-sm text-[#56635F] dark:text-[#98A6A1]">
              <p>
                <strong className="text-[#17211E] dark:text-[#ECF0EE]">English Summary:</strong>{' '}
                {generatedBayan.englishSummary}
              </p>
              <p>
                <strong className="text-[#0F5149] dark:text-[#74B8AB]">Today’s Action:</strong>{' '}
                {generatedBayan.takeaway}
              </p>
            </div>
          </article>
        )}
      </section>

      {/* Custom Any Country Bayan Form */}
      <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-7 space-y-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
            Request a Bayan for any other country
          </h2>
          <p className="text-xs sm:text-sm text-[#56635F] dark:text-[#98A6A1]">
            Type any country and topic to generate a peaceful spoken reminder in your chosen language.
          </p>
        </div>

        <form onSubmit={handleCustomSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <input
            type="text"
            value={customCountry}
            onChange={(e) => setCustomCountry(e.target.value)}
            placeholder="Country (e.g. France, Bosnia, Somalia)"
            className="sm:col-span-4 min-h-[42px] px-3.5 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30"
          />
          <select
            value={customLanguage}
            onChange={(e) => setCustomLanguage(e.target.value)}
            aria-label="Language"
            className="sm:col-span-3 min-h-[42px] px-3 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30"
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
            className="sm:col-span-3 min-h-[42px] px-3.5 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30"
          />
          <button
            type="submit"
            disabled={generating}
            className="sm:col-span-2 min-h-[42px] px-4 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs font-semibold transition-colors disabled:opacity-50 whitespace-nowrap cursor-pointer"
          >
            {generating ? 'Loading…' : 'Open Bayan'}
          </button>
        </form>
      </section>
    </div>
  );
};
