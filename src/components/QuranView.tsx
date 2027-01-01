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
import { QuranSurahFrame } from './QuranSurahFrame';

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

const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
function toArabicDigits(num: number): string {
  return String(num)
    .split('')
    .map((ch) => ARABIC_INDIC_DIGITS[Number(ch)] ?? ch)
    .join('');
}

// api.alquran.cloud prepends Bismillah to ayah 1 for Surahs other than 1 and 9.
// Strip it when rendering our own centered Bismillah header so it never appears twice.
function stripLeadingBismillah(text: string, surahNumber: number, ayahNumber: number): string {
  if (surahNumber === 1 || surahNumber === 9 || ayahNumber !== 1) return text;
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/);
  if (words.length <= 4) return trimmed;
  const firstFour = words.slice(0, 4).join(' ');
  const normalized = firstFour
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/\u0671/g, '\u0627');
  if (normalized === 'بسم الله الرحمن الرحيم') {
    return words.slice(4).join(' ').trim();
  }
  return trimmed;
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
  const [reciter, setReciter] = useState<ReciterId>('sd.islam');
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
  const [readingMode, setReadingMode] = useState<'mushaf' | 'verses'>('verses');
  const [selectedAyahNumber, setSelectedAyahNumber] = useState<number | null>(null);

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
    setSelectedAyahNumber(null);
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
      ? 'text-[22px] sm:text-[26px]'
      : arabicSize === 'lg'
        ? 'text-[30px] sm:text-[36px]'
        : 'text-[25px] sm:text-[30px]';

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
            className="min-h-[40px] px-3 rounded-lg text-sm font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All 114 Surahs
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedNumber <= 1}
              onClick={() => setSelectedNumber((n) => (n && n > 1 ? n - 1 : n))}
              className="min-h-[38px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={selectedNumber >= 114}
              onClick={() => setSelectedNumber((n) => (n && n < 114 ? n + 1 : n))}
              className="min-h-[38px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Audio Player Card */}
        <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              {meta && (
                <p className="text-xs text-[#526258] dark:text-[#A6B9AF] mb-1">
                  Surah {meta.number} · {meta.englishNameTranslation} · {meta.numberOfAyahs} verses · {meta.revelationType}
                  {isSurahCached ? ' · Saved offline' : ''}
                </p>
              )}
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  {meta?.englishName || `Surah ${selectedNumber}`}
                </h2>
                {meta?.name && (
                  <span className="font-arabic text-2xl text-[#8E6312] dark:text-[#E6BD58]" dir="rtl">
                    {meta.name}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] mt-1">
                {selectedReciterMeta.label} · {selectedReciterMeta.note}
              </p>
            </div>
          </div>

          {/* Reciter selector */}
          <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-xl overflow-x-auto max-w-full">
            {RECITERS.map((r) => (
              <button
                key={r.id}
                type="button"
                title={r.label}
                onClick={() => handleSelectReciter(r.id)}
                className={`min-h-[34px] px-3 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  reciter === r.id
                    ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                    : 'text-[#526258] dark:text-[#A6B9AF]'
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
              className="min-h-[44px] px-5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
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
              <Volume2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={playingSurahNumber === selectedNumber ? currentTime : 0}
                onChange={handleSeek}
                aria-label="Seek Surah audio"
                className="flex-1 accent-[#073F2C] dark:accent-[#E6BD58] h-1.5 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums shrink-0">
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
                  ? 'border-[#073F2C] dark:border-[#E6BD58] text-[#073F2C] dark:text-[#F6DC84] bg-[#E6EFE9] dark:bg-[#E6BD58]/15'
                  : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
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
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
            <div className="flex items-center p-0.5 rounded-lg bg-[#F1E8D3] dark:bg-[#0F3125]">
              <button
                type="button"
                onClick={() => setReadingMode('verses')}
                className={`min-h-[30px] px-2.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  readingMode === 'verses'
                    ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                    : 'text-[#526258] dark:text-[#A6B9AF]'
                }`}
              >
                Verses
              </button>
              <button
                type="button"
                onClick={() => setReadingMode('mushaf')}
                className={`min-h-[30px] px-2.5 text-xs font-medium rounded-md cursor-pointer transition-colors whitespace-nowrap ${
                  readingMode === 'mushaf'
                    ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                    : 'text-[#526258] dark:text-[#A6B9AF]'
                }`}
              >
                Mushaf Lines
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowTranslit((v) => !v)}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTranslit
                  ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/25'
                  : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              Transliteration {showTranslit ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => setShowTranslation((v) => !v)}
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showTranslation
                  ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/25'
                  : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              Meaning {showTranslation ? 'On' : 'Off'}
            </button>
            <div className="flex items-center p-0.5 rounded-lg bg-[#F1E8D3] dark:bg-[#0F3125] ml-auto">
              {(['sm', 'md', 'lg'] as Array<'sm' | 'md' | 'lg'>).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setArabicSize(size)}
                  className={`min-h-[30px] min-w-[32px] px-2 text-xs font-medium rounded-md cursor-pointer ${
                    arabicSize === size
                      ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#0F2B21] dark:text-[#F7F1E2] shadow-xs'
                      : 'text-[#526258] dark:text-[#A6B9AF]'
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
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-10 text-center text-sm text-[#526258] dark:text-[#A6B9AF]">
            Loading Surah text…
          </div>
        ) : detailError ? (
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-10 text-center space-y-3">
            <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5]">{detailError}</p>
            <button
              type="button"
              onClick={() => setSelectedNumber(null)}
              className="min-h-[38px] px-4 rounded-lg bg-[#F1E8D3] dark:bg-[#0F3125] text-xs font-medium cursor-pointer"
            >
              Back to Surah list
            </button>
          </div>
        ) : (
          detail && readingMode === 'mushaf' ? (
            <div className="space-y-4">
              {/* Continuous Mushaf Lines Page */}
              <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#8E6312]/25 dark:border-[#E6BD58]/25 px-4 py-5 sm:px-8 sm:py-7 space-y-4">
                {detail.meta.number !== 1 && detail.meta.number !== 9 && (
                  <p
                    dir="rtl"
                    className="font-arabic text-center text-2xl sm:text-3xl text-[#8E6312] dark:text-[#E6BD58] pb-2 border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16"
                  >
                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                  </p>
                )}

                <p
                  dir="rtl"
                  className={`font-arabic text-justify text-[#0F2B21] dark:text-[#F7F1E2] ${
                    arabicSize === 'sm'
                      ? 'text-[22px] sm:text-[26px] leading-[2.1]'
                      : arabicSize === 'lg'
                        ? 'text-[30px] sm:text-[36px] leading-[2.3]'
                        : 'text-[25px] sm:text-[30px] leading-[2.2]'
                  }`}
                >
                  {detail.ayahs.map((ayah) => {
                    const isPicked = selectedAyahNumber === ayah.numberInSurah;
                    return (
                      <span
                        key={ayah.numberInSurah}
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          setSelectedAyahNumber((prev) =>
                            prev === ayah.numberInSurah ? null : ayah.numberInSurah
                          )
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedAyahNumber((prev) =>
                              prev === ayah.numberInSurah ? null : ayah.numberInSurah
                            );
                          }
                        }}
                        className={`cursor-pointer rounded-md transition-colors px-0.5 ${
                          isPicked
                            ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/25 text-[#073F2C] dark:text-[#B9E2D9]'
                            : 'hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125]'
                        }`}
                      >
                        {stripLeadingBismillah(ayah.arabic, detail.meta.number, ayah.numberInSurah)}{' '}
                        <span className="inline-block text-[#8E6312] dark:text-[#E6BD58] text-[0.76em] whitespace-nowrap mx-0.5">
                          ﴿{toArabicDigits(ayah.numberInSurah)}﴾
                        </span>{' '}
                      </span>
                    );
                  })}
                </p>

                <p className="text-[11px] text-center text-[#526258] dark:text-[#A6B9AF] pt-1 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
                  Tap any verse above to view, bookmark, or reflect on it · {detail.ayahs.length} verses in continuous lines
                </p>
              </div>

              {/* Selected Ayah quick panel */}
              {selectedAyahNumber !== null && (() => {
                const picked = detail.ayahs.find((a) => a.numberInSurah === selectedAyahNumber);
                if (!picked) return null;
                const bmId = `quran-${detail.meta.number}-${picked.numberInSurah}`;
                const saved = bookmarks.some((b) => b.id === bmId);
                return (
                  <div className="bg-[#E6EFE9]/70 dark:bg-[#162723] rounded-2xl border border-[#073F2C]/25 dark:border-[#E6BD58]/35 px-4 py-3.5 sm:px-5 sm:py-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-num text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84]">
                        {detail.meta.englishName} · {detail.meta.number}:{picked.numberInSurah}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleBookmark({
                              id: bmId,
                              kind: 'verse',
                              title: `${detail.meta.englishName} (${detail.meta.number}:${picked.numberInSurah})`,
                              arabic: stripLeadingBismillah(
                                picked.arabic,
                                detail.meta.number,
                                picked.numberInSurah
                              ),
                              transliteration: picked.transliteration,
                              content: picked.translation,
                              source: `Surah ${detail.meta.englishName}`,
                            })
                          }
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark verse'}
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-white/60 dark:hover:bg-[#0F3125] cursor-pointer"
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              saved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                            }`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `Explain the meaning and reflection for Surah ${detail.meta.englishName} (${detail.meta.number}:${picked.numberInSurah}): "${picked.translation}"`,
                              'quran'
                            )
                          }
                          className="min-h-[34px] px-2.5 flex items-center gap-1 rounded-lg text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-white/60 dark:hover:bg-[#0F3125] whitespace-nowrap cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Reflect
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedAyahNumber(null)}
                          aria-label="Close selected verse"
                          className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-white/60 dark:hover:bg-[#0F3125] cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                    {picked.transliteration && (
                      <p className="text-[13px] italic text-[#073F2C] dark:text-[#F6DC84] leading-relaxed">
                        {picked.transliteration}
                      </p>
                    )}
                    {picked.translation && (
                      <p className="text-[14px] text-[#0F2B21] dark:text-[#F7F1E2] leading-relaxed">
                        {picked.translation}
                      </p>
                    )}
                  </div>
                );
              })()}

              {/* Compact Translations / Transliteration block below Mushaf lines */}
              {(showTranslit || showTranslation) && (
                <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18">
                  {detail.ayahs.map((ayah) => (
                    <div
                      key={ayah.numberInSurah}
                      className="px-4 py-2.5 sm:px-5 sm:py-3 flex items-baseline gap-2.5 text-[13px] leading-relaxed"
                    >
                      <span className="font-mono-num text-[11px] font-semibold text-[#073F2C] dark:text-[#F6DC84] shrink-0 tabular-nums">
                        {detail.meta.number}:{ayah.numberInSurah}
                      </span>
                      <div className="min-w-0 space-y-0.5">
                        {showTranslit && ayah.transliteration && (
                          <p className="italic text-[#073F2C] dark:text-[#F6DC84]">
                            {ayah.transliteration}
                          </p>
                        )}
                        {showTranslation && ayah.translation && (
                          <p className="text-[#234135] dark:text-[#E5DEC9]">{ayah.translation}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            detail && (
              <QuranSurahFrame
                meta={detail.meta}
                ayahs={detail.ayahs}
                arabicClass={arabicClass}
                showTranslit={showTranslit}
                showTranslation={showTranslation}
                selectedAyahNumber={selectedAyahNumber}
                onSelectAyah={(num) =>
                  setSelectedAyahNumber((prev) => (prev === num ? null : num))
                }
                bookmarks={bookmarks}
                onToggleBookmark={onToggleBookmark}
                onAskAi={onAskAi}
                stripLeadingBismillah={stripLeadingBismillah}
                toArabicDigits={toArabicDigits}
              />
            )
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
      <div className="border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-5">
        <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-1">
          Full Quran · All 114 Surahs · Beautiful Tilawat Audio
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
          Read &amp; listen to the Quran
        </h1>
        <p className="mt-2 text-sm text-[#526258] dark:text-[#A6B9AF]">
          Tap play on any Surah for serene tilawat by Islam Sobhi, Hazza Al-Balushi, Raad Al-Kurdi, Idris Abkar, Abdurrahman Al-Ossi, Muhammad Al-Luhaidan, Imam-e-Kaaba reciters, and more.
        </p>
      </div>

      {/* Continue Reading Banner */}
      {lastReadNumber !== null && (() => {
        const lastMeta = surahs.find((s) => s.number === lastReadNumber);
        return (
          <div className="rounded-2xl bg-[#E6EFE9] dark:bg-[#142622] border border-[#073F2C]/20 dark:border-[#E6BD58]/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#073F2C] dark:text-[#F6DC84]">
                Continue Reading
              </p>
              <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">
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
              className="active-press min-h-[38px] px-4 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              Open Surah
            </button>
          </div>
        );
      })()}

      {/* World's Most Beautiful Tilawat Reciter Selector */}
      <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
            <span className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              Tilawat Voice: {selectedReciterMeta.label}
            </span>
          </div>
          <span className="text-[11px] text-[#8E6312] dark:text-[#E6BD58] font-medium">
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
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                    : 'bg-[#F8F2E4] dark:bg-[#0F3125] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/18 dark:border-[#E6BD58]/16 hover:border-[#073F2C]/40'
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
        <div className="sticky top-[60px] sm:top-[68px] z-20 rounded-2xl bg-[#073F2C] dark:bg-[#16342F] text-white p-4 shadow-lg border border-white/10 space-y-3">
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
                  loop ? 'bg-[#E2C27E] text-[#041710]' : 'bg-white/10 hover:bg-white/20 text-white'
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
          <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Surah name, meaning, or number…"
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-xl w-fit">
          {(['All', 'Meccan', 'Medinan'] as const).map((rev) => (
            <button
              key={rev}
              type="button"
              onClick={() => setRevFilter(rev)}
              className={`min-h-[36px] px-3.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                revFilter === rev
                  ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                  : 'text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              {rev}
            </button>
          ))}
        </div>
      </div>

      {/* Surah List with 1-tap Tilawat Play Button on Every Card */}
      {listLoading ? (
        <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-12 text-center text-sm text-[#526258] dark:text-[#A6B9AF]">
          Loading all 114 Surahs…
        </div>
      ) : listError ? (
        <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-12 text-center space-y-3">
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
                className={`p-3.5 sm:p-4 rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border flex items-center justify-between gap-2.5 transition-colors ${
                  isThisActive
                    ? 'border-[#073F2C] dark:border-[#E6BD58] bg-[#E6EFE9]/40 dark:bg-[#E6BD58]/10'
                    : 'border-[#C9962F]/25 dark:border-[#E6BD58]/22 hover:border-[#073F2C]/60 dark:hover:border-[#E6BD58]/60'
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
                  <span className="font-mono-num text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] w-8 h-8 rounded-lg bg-[#E6EFE9] dark:bg-[#E6BD58]/15 flex items-center justify-center shrink-0">
                    {s.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                      {s.englishName}
                    </p>
                    <p className="text-xs text-[#526258] dark:text-[#A6B9AF] truncate">
                      {s.englishNameTranslation} · {s.numberOfAyahs} verses
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className="hidden sm:inline font-arabic text-xl text-[#8E6312] dark:text-[#E6BD58] shrink-0"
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
                    className="active-press min-h-[34px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 bg-[#F8F2E4] dark:bg-[#0F3125] text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] hover:border-[#073F2C]/50 cursor-pointer shrink-0"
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
                        ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                        : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#073F2C] hover:text-white dark:hover:bg-[#E6BD58] dark:hover:text-[#041710]'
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
