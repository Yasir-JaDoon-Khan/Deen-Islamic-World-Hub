import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  MapPin,
  MessageCircle,
} from 'lucide-react';
import {
  BookmarkItem,
  CityLocation,
  CompanionMode,
  PrayerName,
  PrayerTimesResult,
  QuranVerse,
  ViewTab,
} from '../types';
import {
  formatCountdown,
  formatHijriDate,
  formatTime,
  getNextPrayer,
} from '../lib/prayerTimes';
import { SALAH_STEPS } from '../data/salahData';

const HERO_IMG = '/src/assets/images/hero_courtyard_1798453514305.jpg';
const QURAN_IMG = '/src/assets/images/quran_desk_1798453514611.jpg';
const GEOMETRIC_IMG = '/src/assets/images/geometric_detail_1798453514901.jpg';

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

interface TodayViewProps {
  now: Date;
  location: CityLocation;
  prayerTimes: PrayerTimesResult;
  completedPrayers: Record<PrayerName, boolean>;
  onTogglePrayer: (name: PrayerName) => void;
  dailyVerse: QuranVerse;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onNavigate: (tab: ViewTab) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  now,
  location,
  prayerTimes,
  completedPrayers,
  onTogglePrayer,
  dailyVerse,
  bookmarks,
  onToggleBookmark,
  onNavigate,
  onAskAi,
}) => {
  const [quickQuestion, setQuickQuestion] = useState('');
  const [reflection, setReflection] = useState<string | null>(null);
  const [reflectLoading, setReflectLoading] = useState(false);
  const [reflectError, setReflectError] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);
  const [quranError, setQuranError] = useState(false);
  const [geoError, setGeoError] = useState(false);

  const nextPrayer = getNextPrayer(prayerTimes, now);
  const completedCount = PRAYER_ORDER.filter((p) => completedPrayers[p]).length;
  const hijriDate = formatHijriDate(now);
  const gregorianDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const verseSaved = bookmarks.some((b) => b.id === dailyVerse.id);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickQuestion.trim();
    if (!trimmed) {
      onNavigate('ask');
      return;
    }
    setQuickQuestion('');
    onAskAi(trimmed, 'general');
  };

  const handleGenerateReflection = async () => {
    if (reflectLoading) return;
    setReflectLoading(true);
    setReflectError(null);
    try {
      const res = await fetch('/api/reflect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference: `Surah ${dailyVerse.surah} ${dailyVerse.ayah}`,
          arabic: dailyVerse.arabic,
          translation: dailyVerse.translation,
        }),
      });
      const data = (await res.json()) as { reflection?: string; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not load reflection.');
      }
      setReflection(data.reflection || '');
    } catch (err) {
      setReflectError(err instanceof Error ? err.message : 'Unable to reach AI reflection service.');
    } finally {
      setReflectLoading(false);
    }
  };

  return (
    <div className="animate-fade-in space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl min-h-[300px] sm:min-h-[360px] flex flex-col justify-end bg-[#102622]">
        {!heroError ? (
          <img
            src={HERO_IMG}
            alt="Serene limestone mosque courtyard beside a still reflecting pool at dawn"
            referrerPolicy="no-referrer"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0F5149] via-[#133832] to-[#0D1A17]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A1815]/90 via-[#0A1815]/48 to-[#0A1815]/20" />

        <div className="relative z-10 p-6 sm:p-10 lg:p-12 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-xl space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-white/80">
              <span>{hijriDate}</span>
              <span aria-hidden="true">·</span>
              <span>{gregorianDate}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('qibla')}
                className="inline-flex items-center gap-1 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                {location.name}
              </button>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold text-white tracking-tight leading-[1.1] text-balance">
              Peace be upon you. Read, reflect, and pray with calm clarity.
            </h1>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('prayers')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-[#0F3D36] text-sm font-semibold hover:bg-[#EFF2F0] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                Read Written Prayers
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ask')}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white/15 text-white border border-white/25 backdrop-blur-xs text-sm font-medium hover:bg-white/25 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                Ask AI Companion
              </button>
            </div>
          </div>

          <div className="lg:text-right text-white shrink-0 space-y-1">
            <p className="text-xs text-white/75">
              Next prayer · {nextPrayer.name} at {formatTime(nextPrayer.time)}
            </p>
            <p className="font-mono-num text-3xl sm:text-4xl font-medium tracking-tight tabular-nums">
              {formatCountdown(nextPrayer.remainingMs)}
            </p>
            <p className="text-xs text-white/70 tabular-nums">
              {completedCount} of 5 prayers logged today
            </p>
          </div>
        </div>
      </section>

      {/* Daily 5 Prayers Row */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Today’s Prayers
            </h2>
            <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
              Tap any prayer to mark it completed, or open the full written Salah guide.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('qibla')}
            className="text-sm font-medium text-[#0F5149] dark:text-[#74B8AB] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            Times & Qibla
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          {PRAYER_ORDER.map((name) => {
            const done = !!completedPrayers[name];
            const isNext = nextPrayer.name === name;
            return (
              <button
                key={name}
                type="button"
                onClick={() => onTogglePrayer(name)}
                className={`min-h-[96px] p-4 rounded-2xl border text-left flex flex-col justify-between transition-colors ${
                  done
                    ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 border-[#0F5149]/30 dark:border-[#5FA89A]/40'
                    : isNext
                      ? 'bg-white dark:bg-[#141E1B] border-[#0F5149] dark:border-[#5FA89A]'
                      : 'bg-white dark:bg-[#141E1B] border-black/[0.08] dark:border-white/[0.1] hover:border-black/20 dark:hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                    {name}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#56635F]/50 dark:text-[#98A6A1]/50 shrink-0" />
                  )}
                </div>
                <div>
                  <p className="font-mono-num text-lg font-medium text-[#17211E] dark:text-[#ECF0EE] tabular-nums">
                    {formatTime(prayerTimes[name])}
                  </p>
                  <p className="text-xs text-[#56635F] dark:text-[#98A6A1]">
                    {done ? 'Completed' : isNext ? 'Upcoming' : 'Mark prayed'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Ask Noor Quick Bar */}
      <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="lg:w-1/3 space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Ask Noor anything
            </h2>
            <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
              Questions about Salah steps, Quran meanings, daily duas, or Islamic etiquette.
            </p>
          </div>
          <form onSubmit={handleQuickSubmit} className="flex-1 flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={quickQuestion}
              onChange={(e) => setQuickQuestion(e.target.value)}
              placeholder="e.g., Write out what to recite in the final sitting of Maghrib"
              className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 dark:placeholder:text-[#98A6A1]/70 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35 dark:focus:ring-[#5FA89A]/40"
            />
            <button
              type="submit"
              className="min-h-[46px] px-6 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Ask Companion
            </button>
          </form>
        </div>
      </section>

      {/* Verse of the Day Split + Written Salah Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Verse of the Day */}
        <article className="lg:col-span-7 bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] overflow-hidden flex flex-col">
          <div className="relative h-48 sm:h-56 overflow-hidden bg-[#1D2D28]">
            {!quranError ? (
              <img
                src={QURAN_IMG}
                alt="Open book on a carved walnut stand bathed in morning window shadows"
                referrerPolicy="no-referrer"
                onError={() => setQuranError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F5149]/80 to-[#182924]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 flex items-center justify-between text-white text-xs">
              <span>
                Verse of the day · Surah {dailyVerse.surah} {dailyVerse.ayah}
              </span>
              <span>{dailyVerse.theme}</span>
            </div>
          </div>

          <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p
                dir="rtl"
                className="font-arabic text-right text-3xl sm:text-[34px] text-[#17211E] dark:text-[#ECF0EE] leading-[2.2]"
              >
                {dailyVerse.arabic}
              </p>
              <p className="text-sm italic text-[#0F5149] dark:text-[#74B8AB]">
                {dailyVerse.transliteration}
              </p>
              <p className="text-[16px] leading-relaxed text-[#2A3531] dark:text-[#DCE3E0]">
                “{dailyVerse.translation}”
              </p>

              {reflection && (
                <div className="pt-4 border-t border-black/[0.08] dark:border-white/[0.1] space-y-2">
                  <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB]">
                    AI Reflection
                  </p>
                  <p className="text-sm leading-relaxed text-[#32403C] dark:text-[#CFD7D4] whitespace-pre-line">
                    {reflection}
                  </p>
                </div>
              )}

              {reflectError && (
                <p className="text-xs text-[#B91C1C] dark:text-[#F87171]">{reflectError}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleGenerateReflection}
                disabled={reflectLoading}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {reflectLoading ? 'Reflecting…' : reflection ? 'Refresh Reflection' : 'Reflect with AI'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    `Help me understand Surah ${dailyVerse.surah} (${dailyVerse.ayah}): "${dailyVerse.translation}" and how to live by it today.`,
                    'quran'
                  )
                }
                className="min-h-[40px] px-4 py-2 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors whitespace-nowrap shrink-0"
              >
                Discuss in chat
              </button>
              <button
                type="button"
                onClick={() =>
                  onToggleBookmark({
                    id: dailyVerse.id,
                    kind: 'verse',
                    title: `Surah ${dailyVerse.surah} ${dailyVerse.ayah}`,
                    arabic: dailyVerse.arabic,
                    transliteration: dailyVerse.transliteration,
                    content: dailyVerse.translation,
                    source: dailyVerse.theme,
                  })
                }
                aria-label={verseSaved ? 'Remove verse bookmark' : 'Bookmark verse'}
                className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] inline-flex items-center gap-1.5 transition-colors ml-auto whitespace-nowrap shrink-0"
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    verseSaved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
                  }`}
                />
                {verseSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </article>

        {/* Written Salah Quick Reader */}
        <article className="lg:col-span-5 bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] overflow-hidden flex flex-col">
          <div className="relative h-48 sm:h-56 overflow-hidden bg-[#102622]">
            {!geoError ? (
              <img
                src={GEOMETRIC_IMG}
                alt="Carved limestone and deep emerald geometric zellige tilework"
                referrerPolicy="no-referrer"
                onError={() => setGeoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F5149] to-[#1A2F2A]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 text-white">
              <p className="text-xs text-white/80">Written Salah Guide</p>
              <p className="font-display text-2xl font-semibold">12 Steps of Prayer</p>
            </div>
          </div>

          <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-5">
            <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
              {SALAH_STEPS.slice(0, 5).map((step) => (
                <div key={step.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono-num text-xs text-[#0F5149] dark:text-[#74B8AB] shrink-0">
                      {step.stepNumber}
                    </span>
                    <span className="text-sm font-medium text-[#17211E] dark:text-[#ECF0EE] truncate">
                      {step.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#56635F] dark:text-[#98A6A1] whitespace-nowrap shrink-0">
                    {step.posture.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('prayers')}
                className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                Open Full Written Prayers
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('saved')}
                className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE] whitespace-nowrap shrink-0"
              >
                Saved ({bookmarks.length})
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Secondary Quick Links Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-black/[0.08] dark:border-white/[0.1] pt-8">
        <button
          type="button"
          onClick={() => onNavigate('duas')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium">Duas & Adhkar</p>
          <h3 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE] group-hover:text-[#0F5149] dark:group-hover:text-[#74B8AB] transition-colors flex items-center gap-2">
            Written supplications
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
            Authentic daily prayers for morning, anxiety, gratitude, parents, and travel—plus AI dua finder.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tasbih')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium">Digital Tasbih</p>
          <h3 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE] group-hover:text-[#0F5149] dark:group-hover:text-[#74B8AB] transition-colors flex items-center gap-2">
            Calm dhikr counter
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
            Track SubhanAllah, Alhamdulillah, Allahu Akbar, and Salawat with quiet focus.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('qibla')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            Qibla & Schedule
          </p>
          <h3 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE] group-hover:text-[#0F5149] dark:group-hover:text-[#74B8AB] transition-colors flex items-center gap-2">
            Direction to Makkah
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
            Great-circle compass bearing, distance to the Kaaba, and customizable prayer methods.
          </p>
        </button>
      </section>
    </div>
  );
};
