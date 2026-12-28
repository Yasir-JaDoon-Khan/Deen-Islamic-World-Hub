import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  Pause,
  Play,
  Repeat,
  Search,
  Volume2,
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

  const [reciter, setReciter] = useState<ReciterId>('sd.sudais');
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [loop, setLoop] = useState(false);

  const [showTranslit, setShowTranslit] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState<'sm' | 'md' | 'lg'>('md');

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    let active = true;
    setListLoading(true);
    setListError(null);
    fetch('https://api.alquran.cloud/v1/surah')
      .then((res) => {
        if (!res.ok) throw new Error('Unable to load the list of Surahs.');
        return res.json();
      })
      .then((json: { data?: SurahMeta[] }) => {
        if (!active) return;
        if (!Array.isArray(json.data)) throw new Error('Unexpected Quran directory response.');
        setSurahs(json.data);
      })
      .catch((err) => {
        if (!active) return;
        setListError(err instanceof Error ? err.message : 'Unable to load Quran Surahs.');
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
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setAudioError(null);
      return;
    }

    let active = true;
    setDetailLoading(true);
    setDetailError(null);
    setCurrentTime(0);
    setDuration(0);
    setAudioError(null);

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

          setDetail({
            meta: {
              number: arabicEd.number,
              name: arabicEd.name,
              englishName: arabicEd.englishName,
              englishNameTranslation: arabicEd.englishNameTranslation,
              numberOfAyahs: arabicEd.numberOfAyahs,
              revelationType: arabicEd.revelationType,
            },
            ayahs,
          });
        }
      )
      .catch((err) => {
        if (!active) return;
        setDetailError(err instanceof Error ? err.message : 'Unable to load Surah text.');
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedNumber]);

  const handleTogglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || selectedNumber === null) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }
    setAudioError(null);
    setAudioLoading(true);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setAudioError('Could not play recitation audio. Check your connection and try again.');
      setIsPlaying(false);
    } finally {
      setAudioLoading(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (!audio || selectedNumber === null) return;

    const nextUrl = getSurahAudioUrl(selectedNumber, reciter);
    if (audio.getAttribute('src') !== nextUrl) {
      audio.src = nextUrl;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }

    if (isPlaying) {
      setAudioError(null);
      setAudioLoading(true);
      audio
        .play()
        .then(() => {
          if (!cancelled) setAudioLoading(false);
        })
        .catch((err) => {
          if (cancelled) return;
          const name = err instanceof Error ? err.name : '';
          if (name === 'AbortError') return;
          setAudioLoading(false);
          setIsPlaying(false);
          setAudioError('Could not stream audio for this reciter.');
        });
    }

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciter, selectedNumber]);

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

  if (selectedNumber !== null) {
    const audioUrl = getSurahAudioUrl(selectedNumber, reciter);
    const meta = detail?.meta ?? surahs.find((s) => s.number === selectedNumber);

    return (
      <div className="animate-fade-in space-y-6">
        <audio
          ref={audioRef}
          src={audioUrl}
          loop={loop}
          preload="metadata"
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
              setIsPlaying(false);
              setCurrentTime(0);
            }
          }}
          onError={() => {
            setAudioLoading(false);
            setIsPlaying(false);
            setAudioError('Audio stream failed to load.');
          }}
        />

        {/* Back & Prev/Next Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedNumber(null)}
            className="min-h-[40px] px-3 rounded-lg text-sm font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            All 114 Surahs
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={selectedNumber <= 1}
              onClick={() => setSelectedNumber((n) => (n && n > 1 ? n - 1 : n))}
              className="min-h-[38px] px-3 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={selectedNumber >= 114}
              onClick={() => setSelectedNumber((n) => (n && n < 114 ? n + 1 : n))}
              className="min-h-[38px] px-3 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] inline-flex items-center gap-1 disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sticky Audio Player Card */}
        <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              {meta && (
                <p className="text-xs text-[#56635F] dark:text-[#98A6A1] mb-1">
                  Surah {meta.number} · {meta.englishNameTranslation} · {meta.numberOfAyahs} verses · {meta.revelationType}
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
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
              <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-lg overflow-x-auto max-w-full">
                {RECITERS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    title={r.label}
                    onClick={() => setReciter(r.id)}
                    className={`min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      reciter === r.id
                        ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                        : 'text-[#56635F] dark:text-[#98A6A1]'
                    }`}
                  >
                    {r.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => void handleTogglePlay()}
              className="min-h-[44px] px-5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
              {audioLoading ? 'Loading…' : isPlaying ? 'Pause' : 'Play Surah'}
            </button>

            <div className="flex items-center gap-3 flex-1 min-w-[200px]">
              <Volume2 className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={currentTime}
                onChange={handleSeek}
                aria-label="Seek Surah audio"
                className="flex-1 accent-[#0F5149] dark:accent-[#5FA89A] h-1.5 cursor-pointer"
              />
              <span className="font-mono-num text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums shrink-0">
                {formatClock(currentTime)} / {formatClock(duration)}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setLoop((v) => !v)}
              aria-label="Toggle repeat"
              className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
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
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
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
              className={`min-h-[34px] px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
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
                  className={`min-h-[30px] min-w-[32px] px-2 text-xs font-medium rounded-md ${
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
              className="min-h-[38px] px-4 rounded-lg bg-[#EFF2F0] dark:bg-[#1B2724] text-xs font-medium"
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
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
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
                          className="min-h-[36px] px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 whitespace-nowrap shrink-0"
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

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header */}
      <div className="border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
          Full Quran · All 114 Surahs
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
          Read & listen to the Quran
        </h1>
        <p className="mt-2 text-sm text-[#56635F] dark:text-[#98A6A1]">
          Select any Surah to read Arabic script, transliteration, and English meaning with Mishary Alafasy or Abdul Basit audio recitation.
        </p>
      </div>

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
              className={`min-h-[36px] px-3.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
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

      {/* List */}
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
          {filtered.map((s) => (
            <button
              key={s.number}
              type="button"
              onClick={() => {
                setSelectedNumber(s.number);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] hover:border-[#0F5149] dark:hover:border-[#5FA89A] text-left flex items-center justify-between gap-4 transition-colors"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="font-mono-num text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] w-8 h-8 rounded-lg bg-[#E7F0EE] dark:bg-[#5FA89A]/15 flex items-center justify-center shrink-0">
                  {s.number}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE] truncate">
                    {s.englishName}
                  </p>
                  <p className="text-xs text-[#56635F] dark:text-[#98A6A1] truncate">
                    {s.englishNameTranslation} · {s.numberOfAyahs} verses
                  </p>
                </div>
              </div>
              <span className="font-arabic text-xl text-[#967232] dark:text-[#C9A45C] shrink-0" dir="rtl">
                {s.name.replace(/^سُورَةُ\s*/u, '')}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
