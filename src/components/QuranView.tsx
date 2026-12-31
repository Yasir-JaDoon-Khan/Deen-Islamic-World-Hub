import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageCircle,
  Pause,
  Play,
  Repeat,
  Search,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { BookmarkItem, CompanionMode } from '../types';
import { getSurahAudioUrl, RECITERS, type ReciterId } from './SurahAudioButton';

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

interface SurahAyahDetail {
  numberInSurah: number;
  arabic: string;
  translation: string;
  transliteration: string;
}

interface SurahDetail {
  meta: SurahMeta;
  ayahs: SurahAyahDetail[];
}

interface QuranViewProps {
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const QuranView: React.FC<QuranViewProps> = ({
  bookmarks,
  onToggleBookmark,
  onAskAi,
}) => {
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [revFilter, setRevFilter] = useState<'All' | 'Meccan' | 'Medinan'>('All');

  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [detail, setDetail] = useState<SurahDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  // Shared reciter & audio state for BOTH the Surah list and detail reader
  const [reciter, setReciter] = useState<ReciterId>('sd.sudais');
  const [playingSurahNumber, setPlayingSurahNumber] = useState<number | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loop, setLoop] = useState(false);

  const [showTranslit, setShowTranslit] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState<'sm' | 'md' | 'lg'>('md');

  const [lastReadNumber, setLastReadNumber] = useState<number | null>(() => {
    try {
      const saved = Number(window.localStorage.getItem('noor_quran_last_read_v1'));
      return Number.isInteger(saved) && saved >= 1 && saved <= 114 ? saved : null;
    } catch {
      return null;
    }
  });
  const [isSurahCached, setIsSurahCached] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const selectedReciterMeta = RECITERS.find((r) => r.id === reciter) ?? RECITERS[0];

  useEffect(() => {
    let active = true;
    setListError(null);

    // Load cached Surah directory immediately for instant & offline browsing
    try {
      const cachedRaw = window.localStorage.getItem('noor_quran_dir_v1');
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as SurahMeta[];
        if (Array.isArray(parsed) && parsed.length === 114) {
          setSurahs(parsed);
          setListLoading(false);
        }
      }
    } catch {
      // ignore corrupted cache
    }

    fetch('https://api.alquran.cloud/v1/surah')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load the list of Surahs.');
        return res.json();
      })
      .then((json: { data?: SurahMeta[] }) => {
        if (!active) return;
        if (!Array.isArray(json.data)) throw new Error('Unexpected Quran directory response.');
        setSurahs(json.data);
        try {
          window.localStorage.setItem('noor_quran_dir_v1', JSON.stringify(json.data));
        } catch {
          // ignore quota error
        }
      })
      .catch((err) => {
        if (!active) return;
        setSurahs((prev) => {
          if (prev.length === 0) {
            setListError(err instanceof Error ? err.message : 'Unable to load Quran Surahs.');
          }
          return prev;
        });
      })
      .finally(() => {
        if (active) setListLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (selectedNumber === null) {
      setDetail(null);
      setIsSurahCached(false);
      return;
    }

    setLastReadNumber(selectedNumber);
    try {
      window.localStorage.setItem('noor_quran_last_read_v1', String(selectedNumber));
    } catch {
      // ignore
    }

    let active = true;
    setDetailError(null);

    const cacheKey = `noor_quran_surah_v1_${selectedNumber}`;
    let loadedFromCache = false;
    try {
      const cachedRaw = window.localStorage.getItem(cacheKey);
      if (cachedRaw) {
        const cachedDetail = JSON.parse(cachedRaw) as SurahDetail;
        if (cachedDetail?.meta && Array.isArray(cachedDetail.ayahs) && cachedDetail.ayahs.length > 0) {
          setDetail(cachedDetail);
          setIsSurahCached(true);
          setDetailLoading(false);
          loadedFromCache = true;
        }
      }
    } catch {
      // ignore corrupted cache
    }

    if (!loadedFromCache) {
      setDetailLoading(true);
      setIsSurahCached(false);
    }

    fetch(
      `https://api.alquran.cloud/v1/surah/${selectedNumber}/editions/quran-uthmani,en.sahih,en.transliteration`
    )
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load this Surah.');
        return res.json();
      })
      .then(
        (json: {
          data?: Array<{
            number: number;
            name: string;
            englishName: string;
            englishNameTranslation: string;
            numberOfAyahs: number;
            revelationType: 'Meccan' | 'Medinan';
            ayahs: Array<{ numberInSurah: number; text: string }>;
          }>;
        }) => {
          if (!active) return;
          const editions = json.data;
          if (!Array.isArray(editions) || editions.length < 2) {
            throw new Error('Surah text was unavailable.');
          }
          const arabicEd = editions[0];
          const transEd = editions[1];
          const translitEd = editions[2];

          const ayahs: SurahAyahDetail[] = arabicEd.ayahs.map((ayah, idx) => ({
            numberInSurah: ayah.numberInSurah,
            arabic: ayah.text,
            translation: transEd.ayahs[idx]?.text ?? '',
            transliteration: translitEd?.ayahs[idx]?.text ?? '',
          }));

          const nextDetail: SurahDetail = {
            meta: {
              number: arabicEd.number,
              name: arabicEd.name,
              englishName: arabicEd.englishName,
              englishNameTranslation: arabicEd.englishNameTranslation,
              numberOfAyahs: arabicEd.numberOfAyahs,
              revelationType: arabicEd.revelationType,
            },
            ayahs,
          };

          setDetail(nextDetail);
          setIsSurahCached(true);

          try {
            window.localStorage.setItem(cacheKey, JSON.stringify(nextDetail));
            const indexRaw = window.localStorage.getItem('noor_quran_surah_idx_v1');
            const indexList = indexRaw ? (JSON.parse(indexRaw) as number[]) : [];
            const updatedIndex = [
              selectedNumber,
              ...indexList.filter((n) => n !== selectedNumber),
            ];
            while (updatedIndex.length > 10) {
              const evicted = updatedIndex.pop();
              if (typeof evicted === 'number') {
                window.localStorage.removeItem(`noor_quran_surah_v1_${evicted}`);
              }
            }
            window.localStorage.setItem('noor_quran_surah_idx_v1', JSON.stringify(updatedIndex));
          } catch {
            // ignore quota errors gracefully
          }
        }
      )
      .catch((err) => {
        if (!active) return;
        if (!loadedFromCache) {
          setDetailError(
            err instanceof Error
              ? err.message
              : 'Unable to load Surah text while offline. Open it once online to save it.'
          );
        }
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedNumber]);

  const activeSurahNumber = playingSurahNumber ?? selectedNumber;
  const activeAudioUrl = activeSurahNumber ? getSurahAudioUrl(activeSurahNumber, reciter) : undefined;

  const startSurahPlayback = async (surahNumber: number, reciterOverride?: ReciterId) => {
    const audio = audioRef.current;
    const chosenReciter = reciterOverride ?? reciter;
    const targetUrl = getSurahAudioUrl(surahNumber, chosenReciter);

    setAudioError(null);
    setPlayingSurahNumber(surahNumber);

    if (!audio) return;

    if (audio.getAttribute('src') !== targetUrl) {
      audio.src = targetUrl;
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
      setAudioError('Could not stream recitation audio. Check your connection and try again.');
    } finally {
      setAudioLoading(false);
    }
  };

  const handleToggleSurahPlay = (surahNumber: number) => {
    const audio = audioRef.current;
    if (playingSurahNumber === surahNumber && isPlaying) {
      audio?.pause();
      setIsPlaying(false);
      return;
    }
    void startSurahPlayback(surahNumber);
  };

  const handleSelectReciter = (nextReciter: ReciterId) => {
    setReciter(nextReciter);
    if (playingSurahNumber !== null && isPlaying) {
      void startSurahPlayback(playingSurahNumber, nextReciter);
    } else if (playingSurahNumber !== null && audioRef.current) {
      const nextUrl = getSurahAudioUrl(playingSurahNumber, nextReciter);
      audioRef.current.src = nextUrl;
      audioRef.current.load();
      setCurrentTime(0);
      setDuration(0);
      setAudioError(null);
    }
  };

  const handleStopAudio = () => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setPlayingSurahNumber(null);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);
  };

  const handleStepSurah = (delta: -1 | 1) => {
    const current = playingSurahNumber ?? selectedNumber ?? 1;
    const next = Math.min(114, Math.max(1, current + delta));
    if (selectedNumber !== null) {
      setSelectedNumber(next);
    }
    void startSurahPlayback(next);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return surahs.filter((s) => {
      if (revFilter !== 'All' && s.revelationType !== revFilter) return false;
      if (!q) return true;
      return (
        s.englishName.toLowerCase().includes(q) ||
        s.englishNameTranslation.toLowerCase().includes(q) ||
        String(s.number) === q
      );
    });
  }, [surahs, query, revFilter]);

  const arabicClass =
    arabicSize === 'sm'
      ? 'text-2xl sm:text-[28px]'
      : arabicSize === 'lg'
        ? 'text-4xl sm:text-[42px]'
        : 'text-3xl sm:text-[34px]';

  const playingMeta =
    playingSurahNumber !== null
      ? surahs.find((s) => s.number === playingSurahNumber) ?? null
      : null;

  const sharedAudioElement = (
    <audio
      ref={audioRef}
      src={activeAudioUrl}
      loop={loop}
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
        if (!loop) {
          if (playingSurahNumber !== null && playingSurahNumber < 114 && selectedNumber === null) {
            void startSurahPlayback(playingSurahNumber + 1);
          } else {
            setIsPlaying(false);
            setCurrentTime(0);
          }
        }
      }}
      onError={() => {
        setAudioLoading(false);
        setIsPlaying(false);
        if (playingSurahNumber !== null) {
          setAudioError('Audio stream failed to load. Please try another reciter.');
        }
      }}
    />
  );

  // Detail reader view
  if (selectedNumber !== null) {
    const meta = detail?.meta ?? surahs.find((s) => s.number === selectedNumber);
    const isThisPlaying = playingSurahNumber === selectedNumber && isPlaying;

    return (
      <div className="animate-fade-in space-y-6">
        {sharedAudioElement}

        {/* Back & Prev/Next Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedNumber(null)}
            className="min-h-[40px] px-3 rounded-lg text-sm font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All 114 Surahs
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedNumber <= 1}
              onClick={() => setSelectedNumber((n) => (n && n > 1 ? n - 1 : n))}
              className="min-h-[38px] px-3 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={selectedNumber >= 114}
              onClick={() => setSelectedNumber((n) => (n && n < 114 ? n + 1 : n))}
              className="min-h-[38px] px-3 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Audio Player Card */}
        <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              {meta && (
                <p className="text-xs text-[#56635F] dark:text-[#98A6A1] mb-1">
                  Surah {meta.number} · {meta.englishNameTranslation} · {meta.numberOfAyahs} verses · {meta.revelationType}
                  {isSurahCached ? ' · Saved offline' : ''}
                </p>
              )}
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  {meta?.englishName || `Surah ${selectedNumber}`}
                </h2>
                {meta?.name && (
                  <span className="font-arabic text-2xl text-[#967232] dark:text-[#C9A45C]" dir="rtl">
                    {meta.name}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] mt-1">
                {selectedReciterMeta.label} · {selectedReciterMeta.note}
              </p>
            </div>
          </div>

          {/* Reciter selector */}
          <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl overflow-x-auto max-w-full">
            {RECITERS.map((r) => (
              <button
                key={r.id}
                type="button"
                title={r.label}
                onClick={() => handleSelectReciter(r.id)}
                className={`min-h-[34px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  reciter === r.id
                    ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                    : 'text-[#56635F] dark:text-[#98A6A1]'
                }`}
              >
                {r.shortLabel}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleToggleSurahPlay(selectedNumber)}
              className="min-h-[44px] px-5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {audioLoading && playingSurahNumber === selectedNumber ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isThisPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              {audioLoading && playingSurahNumber === selectedNumber
                ? 'Loading…'
                : isThisPlaying
                  ? 'Pause'
                  : 'Play Surah'}
            </button>

            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <Volume2 className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={playingSurahNumber === selectedNumber ? currentTime : 0}
                onChange={handleSeek}
                aria-label="Seek Surah audio"
                className="flex-1 accent-[#0F5149] dark:accent-[#5FA89A] h-1.5 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums shrink-0">
                {formatClock(playingSurahNumber === selectedNumber ? currentTime : 0)} /{' '}
                {formatClock(playingSurahNumber === selectedNumber ? duration : 0)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLoop((v) => !v)}
              aria-label="Toggle repeat"
              className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                loop
                  ? 'border-[#0F5149] dark:border-[#5FA89A] text-[#0F5149] dark:text-[#74B8AB] bg-[#E7F0EE] dark:bg-[#5FA89A]/15'
                  : 'border-black/10 dark:border-white/15 text-[#56635F] dark:text-[#98A6A1]'
              }`}
            >
              <Repeat className="w-3.5 h-3.5" />
              Repeat
            </button>
          </div>

          {audioError && (
            <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{audioError}</p>
          )}

          {/* Reader controls */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-black/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setShowTranslit((v) => !v)}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTranslit
                  ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149]/25'
                  : 'border-black/10 dark:border-white/15 text-[#56635F] dark:text-[#98A6A1]'
              }`}
            >
              Transliteration {showTranslit ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTranslation
                  ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149]/25'
                  : 'border-black/10 dark:border-white/15 text-[#56635F] dark:text-[#98A6A1]'
              }`}
            >
              Meaning {showTranslation ? 'On' : 'Off'}
            </button>
            <div className="flex items-center p-0.5 rounded-lg bg-[#EFF2F0] dark:bg-[#1B2724] ml-auto">
              {(['sm', 'md', 'lg'] as Array<'sm' | 'md' | 'lg'>).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setArabicSize(size)}
                  className={`min-h-[30px] min-w-[32px] px-2 text-xs font-medium rounded-md cursor-pointer ${
                    arabicSize === size
                      ? 'bg-white dark:bg-[#141E1B] text-[#17211E] dark:text-[#ECF0EE] shadow-xs'
                      : 'text-[#56635F] dark:text-[#98A6A1]'
                  }`}
                >
                  {size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Ayahs */}
        {detailLoading ? (
          <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-10 text-center text-sm text-[#56635F] dark:text-[#98A6A1]">
            Loading Surah text…
          </div>
        ) : detailError ? (
          <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-10 text-center space-y-3">
            <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5]">{detailError}</p>
            <button
              type="button"
              onClick={() => setSelectedNumber(null)}
              className="min-h-[38px] px-4 rounded-lg bg-[#EFF2F0] dark:bg-[#1B2724] text-xs font-medium cursor-pointer"
            >
              Back to Surah list
            </button>
          </div>
        ) : (
          detail && (
            <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1]">
              {detail.ayahs.map((ayah) => {
                const bmId = `quran-${detail.meta.number}-${ayah.numberInSurah}`;
                const saved = bookmarks.some((b) => b.id === bmId);
                return (
                  <article key={ayah.numberInSurah} className="p-6 sm:p-8 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium">
                        {detail.meta.number}:{ayah.numberInSurah}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark({
                              id: bmId,
                              kind: 'verse',
                              title: `${detail.meta.englishName} (${detail.meta.number}:${ayah.numberInSurah})`,
                              arabic: ayah.arabic,
                              transliteration: ayah.transliteration,
                              content: ayah.translation,
                              source: `Surah ${detail.meta.englishName}`,
                            })
                          }
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark verse'}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] cursor-pointer"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              saved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `Explain the meaning and reflection for Surah ${detail.meta.englishName} (${detail.meta.number}:${ayah.numberInSurah}): "${ayah.translation}"`,
                              'quran'
                            )
                          }
                          className="min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Reflect
                        </button>
                      </div>
                    </div>

                    <p
                      dir="rtl"
                      className={`font-arabic text-right text-[#17211E] dark:text-[#ECF0EE] leading-[2.25] ${arabicClass}`}
                    >
                      {ayah.arabic}
                    </p>

                    {showTranslit && ayah.transliteration && (
                      <p className="text-[14px] italic text-[#0F5149] dark:text-[#74B8AB] leading-relaxed">
                        {ayah.transliteration}
                      </p>
                    )}

                    {showTranslation && ayah.translation && (
                      <p className="text-[15px] text-[#32403C] dark:text-[#CFD7D4] leading-relaxed max-w-3xl">
                        {ayah.translation}
                      </p>
                    )}
                  </article>
                );
              })}
            </div>
          )
        )}
      </div>
    );
  }

  // All 114 Surahs list view with 1-tap audio & most beautiful tilawat selector
  return (
    <div className="animate-fade-in space-y-5 pb-6">
      {sharedAudioElement}

      {/* Header */}
      <div className="border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
          Full Quran · All 114 Surahs · Beautiful Tilawat Audio
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
          Read &amp; listen to the Quran
        </h1>
        <p className="mt-2 text-sm text-[#56635F] dark:text-[#98A6A1]">
          Tap the play button on any Surah for world-renowned tilawat by Imam-e-Kaaba (As-Sudais, Yasser Al-Dosari, Al-Muaiqly, Al-Shuraim), Mishary Alafasy, Saad Al-Ghamdi, Nasser Al-Qatami, or Abdul Basit.
        </p>
      </div>

      {/* Continue Reading Banner */}
      {lastReadNumber !== null && (() => {
        const lastMeta = surahs.find((s) => s.number === lastReadNumber);
        return (
          <div className="rounded-2xl bg-[#E7F0EE] dark:bg-[#142622] border border-[#0F5149]/20 dark:border-[#5FA89A]/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#0F5149] dark:text-[#74B8AB]">
                Continue Reading
              </p>
              <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE] truncate">
                {lastMeta
                  ? `Surah ${lastMeta.number} · ${lastMeta.englishName} (${lastMeta.englishNameTranslation})`
                  : `Surah ${lastReadNumber}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedNumber(lastReadNumber);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="active-press min-h-[38px] px-4 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Surah
            </button>
          </div>
        );
      })()}

      {/* World's Most Beautiful Tilawat Reciter Selector */}
      <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
            <span className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Tilawat Voice: {selectedReciterMeta.label}
            </span>
          </div>
          <span className="text-[11px] text-[#967232] dark:text-[#C9A45C] font-medium">
            {selectedReciterMeta.note}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {RECITERS.map((r) => {
            const active = reciter === r.id;
            return (
              <button
                key={r.id}
                type="button"
                title={r.label}
                onClick={() => handleSelectReciter(r.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 border cursor-pointer ${
                  active
                    ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] border-transparent'
                    : 'bg-[#F6F7F5] dark:bg-[#1B2724] text-[#32403C] dark:text-[#CFD7D4] border-black/[0.06] dark:border-white/[0.08] hover:border-[#0F5149]/40'
                }`}
              >
                {r.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Now Playing Bar (when a Surah is active) */}
      {playingMeta && (
        <div className="sticky top-[60px] sm:top-[68px] z-20 rounded-2xl bg-[#0F5149] dark:bg-[#16342F] text-white p-4 shadow-lg border border-white/10 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedNumber(playingMeta.number);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="min-w-0 text-left cursor-pointer"
            >
              <div className="flex items-baseline gap-2.5">
                <p className="font-display text-xl sm:text-2xl font-semibold truncate">
                  {playingMeta.number}. {playingMeta.englishName}
                </p>
                <span dir="rtl" className="font-arabic text-lg text-[#E2C27E] shrink-0">
                  {playingMeta.name.replace(/^سُورَةُ\s*/u, '')}
                </span>
              </div>
              <p className="text-xs text-white/75 truncate">{selectedReciterMeta.label}</p>
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleStepSurah(-1)}
                disabled={playingMeta.number <= 1}
                aria-label="Previous Surah"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <SkipBack className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleToggleSurahPlay(playingMeta.number)}
                aria-label={isPlaying ? 'Pause Surah' : 'Play Surah'}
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
                onClick={() => handleStepSurah(1)}
                disabled={playingMeta.number >= 114}
                aria-label="Next Surah"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <SkipForward className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setLoop((v) => !v)}
                aria-label="Toggle repeat"
                className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center cursor-pointer ${
                  loop ? 'bg-[#E2C27E] text-[#0D1412]' : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleStopAudio}
                aria-label="Stop audio"
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeek}
              aria-label="Seek Surah audio"
              className="flex-1 accent-[#E2C27E] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-[11px] text-white/80 tabular-nums shrink-0">
              {formatClock(currentTime)} / {formatClock(duration)}
            </span>
          </div>

          {audioError && <p className="text-xs text-[#FCA5A5]">{audioError}</p>}
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#56635F] dark:text-[#98A6A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Surah name, meaning, or number…"
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl w-fit">
          {(['All', 'Meccan', 'Medinan'] as const).map((rev) => (
            <button
              key={rev}
              type="button"
              onClick={() => setRevFilter(rev)}
              className={`min-h-[36px] px-3.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                revFilter === rev
                  ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                  : 'text-[#56635F] dark:text-[#98A6A1]'
              }`}
            >
              {rev}
            </button>
          ))}
        </div>
      </div>

      {/* Surah List with 1-tap Tilawat Play Button on Every Card */}
      {listLoading ? (
        <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-12 text-center text-sm text-[#56635F] dark:text-[#98A6A1]">
          Loading all 114 Surahs…
        </div>
      ) : listError ? (
        <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-12 text-center space-y-3">
          <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5]">{listError}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((s) => {
            const isThisActive = playingSurahNumber === s.number;
            const isThisPlaying = isThisActive && isPlaying;
            return (
              <div
                key={s.number}
                className={`p-3.5 sm:p-4 rounded-2xl bg-white dark:bg-[#141E1B] border flex items-center justify-between gap-2.5 transition-colors ${
                  isThisActive
                    ? 'border-[#0F5149] dark:border-[#5FA89A] bg-[#E7F0EE]/40 dark:bg-[#5FA89A]/10'
                    : 'border-black/[0.08] dark:border-white/[0.1] hover:border-[#0F5149]/60 dark:hover:border-[#5FA89A]/60'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setSelectedNumber(s.number);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                >
                  <span className="font-mono-num text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] w-8 h-8 rounded-lg bg-[#E7F0EE] dark:bg-[#5FA89A]/15 flex items-center justify-center shrink-0">
                    {s.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE] truncate">
                      {s.englishName}
                    </p>
                    <p className="text-xs text-[#56635F] dark:text-[#98A6A1] truncate">
                      {s.englishNameTranslation} · {s.numberOfAyahs} verses
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="hidden sm:inline font-arabic text-xl text-[#967232] dark:text-[#C9A45C] shrink-0"
                    dir="rtl"
                  >
                    {s.name.replace(/^سُورَةُ\s*/u, '')}
                  </span>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNumber(s.number);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="active-press min-h-[34px] px-2.5 rounded-lg border border-black/10 dark:border-white/15 bg-[#F6F7F5] dark:bg-[#1B2724] text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] hover:border-[#0F5149]/50 cursor-pointer shrink-0"
                  >
                    Read
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleSurahPlay(s.number)}
                    aria-label={
                      isThisPlaying
                        ? `Pause Surah ${s.englishName}`
                        : `Play Surah ${s.englishName} with ${selectedReciterMeta.shortLabel}`
                    }
                    title={`Play with ${selectedReciterMeta.label}`}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                      isThisPlaying
                        ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                        : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#0F5149] hover:text-white dark:hover:bg-[#5FA89A] dark:hover:text-[#0D1412]'
                    }`}
                  >
                    {isThisActive && audioLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isThisPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
