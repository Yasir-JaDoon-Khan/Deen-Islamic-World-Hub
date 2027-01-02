import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BellRing,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Circle,
  Clock,
  Compass,
  Languages,
  LayoutDashboard,
  MapPin,
  MessageCircle,
  RotateCcw,
  ScrollText,
  Settings,
  Shield,
} from 'lucide-react';
import { getCountryFlag } from '../data/locationsData';
import {
  GoldOrnamentDivider,
  NextPrayerDomeArt,
} from './IslamicOrnaments';
import {
  BookmarkItem,
  CompanionMode,
  PrayerName,
  PrayerPreferences,
  PrayerTimesResult,
  QuranVerse,
  ViewTab,
} from '../types';
import {
  formatCountdown,
  formatHijriDate,
  formatTime,
  getNextPrayer,
  toTimeInputValue,
} from '../lib/prayerTimes';
import { SALAH_STEPS } from '../data/salahData';
import { CURATED_DUAS } from '../data/islamicData';
import { LocationPicker } from './LocationPicker';
import { AzanSettingsPanel } from './AzanSettingsPanel';
import { resolveAzanPreferences } from '../lib/azan';
import heroCourtyardImg from '../assets/images/hero_courtyard_1798453514305.jpg';
import quranDeskImg from '../assets/images/quran_desk_1798453514611.jpg';
import geometricDetailImg from '../assets/images/geometric_detail_1798453514901.jpg';

const HERO_IMG = heroCourtyardImg;
const QURAN_IMG = quranDeskImg;
const GEOMETRIC_IMG = geometricDetailImg;

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const LiveCountdownTiles: React.FC<{ prayerTimes: PrayerTimesResult }> = ({ prayerTimes }) => {
  const [tick, setTick] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const next = getNextPrayer(prayerTimes, tick);
  const totalSec = Math.max(0, Math.floor(next.remainingMs / 1000));
  const hrs = String(Math.floor(totalSec / 3600)).padStart(2, '0');
  const mins = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');

  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0" aria-label={`Time left: ${formatCountdown(next.remainingMs)}`}>
      {([
        [hrs, 'Hours'],
        [mins, 'Minutes'],
        [secs, 'Seconds'],
      ] as const).map(([val, label]) => (
        <div key={label} className="flex flex-col items-center gap-0.5 sm:gap-1">
          <div className="gold-tile min-w-[33px] sm:min-w-[48px] h-[33px] sm:h-[46px] rounded-lg sm:rounded-xl flex items-center justify-center font-mono-num text-[15px] sm:text-xl font-semibold leading-none tabular-nums">
            {val}
          </div>
          <span className="text-[8px] sm:text-[10px] font-medium text-[#F5ECD6]/90 leading-none tracking-tight">
            {label}
          </span>
        </div>
      ))}
    </div>
  );
};

interface TodayViewProps {
  now: Date;
  preferences: PrayerPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<PrayerPreferences>>;
  prayerTimes: PrayerTimesResult;
  completedPrayers: Record<PrayerName, boolean>;
  onTogglePrayer: (name: PrayerName) => void;
  onSetAllPrayers: (done: boolean) => void;
  dailyVerse: QuranVerse;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onNavigate: (tab: ViewTab) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
  onTestAzan: (prayerName?: PrayerName) => void;
  onOpenSettings: () => void;
  onOpenHub?: (section: 'dashboard' | 'hadith' | 'hijri' | 'tracker' | 'quiz' | 'arabic' | 'admin') => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  now,
  preferences,
  setPreferences,
  prayerTimes,
  completedPrayers,
  onTogglePrayer,
  onSetAllPrayers,
  dailyVerse,
  bookmarks,
  onToggleBookmark,
  onNavigate,
  onAskAi,
  onTestAzan,
  onOpenSettings,
  onOpenHub,
}) => {
  const { location, manualTimes, timeOffsets } = preferences;
  const azanPrefs = resolveAzanPreferences(preferences.azan);
  const [editingTimes, setEditingTimes] = useState(false);
  const [showAzanPanel, setShowAzanPanel] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);

  const hasCustomTimes =
    Object.values(manualTimes || {}).some(Boolean) ||
    Object.values(timeOffsets || {}).some((v) => (v ?? 0) !== 0);

  const handleSetManualTime = (name: PrayerName, value: string) => {
    if (!value) return;
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}), [name]: value };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      delete nextOffsets[name];
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const handleNudgeMinutes = (name: PrayerName, delta: number) => {
    setPreferences((prev) => {
      const currentManual = prev.manualTimes?.[name];
      if (currentManual && /^\d{1,2}:\d{2}$/.test(currentManual)) {
        const [h, m] = currentManual.split(':').map(Number);
        const total = (h * 60 + m + delta + 1440) % 1440;
        const nh = String(Math.floor(total / 60)).padStart(2, '0');
        const nm = String(total % 60).padStart(2, '0');
        return {
          ...prev,
          manualTimes: { ...(prev.manualTimes || {}), [name]: `${nh}:${nm}` },
        };
      }
      const nextOffset = (prev.timeOffsets?.[name] ?? 0) + delta;
      return {
        ...prev,
        timeOffsets: { ...(prev.timeOffsets || {}), [name]: nextOffset },
      };
    });
  };

  const handleNudgeAllMinutes = (delta: number) => {
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      for (const name of PRAYER_ORDER) {
        const currentManual = nextManual[name];
        if (currentManual && /^\d{1,2}:\d{2}$/.test(currentManual)) {
          const [h, m] = currentManual.split(':').map(Number);
          const total = (h * 60 + m + delta + 1440) % 1440;
          const nh = String(Math.floor(total / 60)).padStart(2, '0');
          const nm = String(total % 60).padStart(2, '0');
          nextManual[name] = `${nh}:${nm}`;
        } else {
          nextOffsets[name] = (nextOffsets[name] ?? 0) + delta;
        }
      }
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const handleResetPrayerTime = (name: PrayerName) => {
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      delete nextManual[name];
      delete nextOffsets[name];
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const handleResetAllTimes = () => {
    setPreferences((prev) => ({ ...prev, manualTimes: {}, timeOffsets: {} }));
  };
  const [reflection, setReflection] = useState<string | null>(null);
  const [reflectLoading, setReflectLoading] = useState(false);
  const [reflectError, setReflectError] = useState<string | null>(null);
  const [heroError, setHeroError] = useState(false);
  const [quranError, setQuranError] = useState(false);
  const [geoError, setGeoError] = useState(false);

  const nextPrayer = getNextPrayer(prayerTimes, now);
  const completedCount = PRAYER_ORDER.filter((p) => completedPrayers[p]).length;
  const allPrayersDone = completedCount === 5;
  const prayerProgressPct = Math.round((completedCount / 5) * 100);
  const dayOfYear = Math.floor(
    (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000
  );
  const dailyDua = CURATED_DUAS[dayOfYear % CURATED_DUAS.length];
  const dailyDuaSaved = bookmarks.some((b) => b.id === dailyDua.id);
  const hijriDate = formatHijriDate(now);
  const gregorianDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const verseSaved = bookmarks.some((b) => b.id === dailyVerse.id);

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
    <div className="animate-fade-in space-y-2.5 sm:space-y-4">
      {/* Royal Emerald & Gold Hero Banner */}
      <section className="relative overflow-hidden rounded-[18px] sm:rounded-[24px] border border-[#E4B84D]/75 shadow-[0_10px_24px_rgba(4,38,25,0.18)] min-h-[168px] sm:min-h-[248px] flex flex-col justify-center bg-[#063927]">
        {!heroError ? (
          <img
            src={HERO_IMG}
            alt="Serene limestone mosque courtyard beside a still reflecting pool at dawn"
            referrerPolicy="no-referrer"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            onError={() => setHeroError(true)}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#073E2B] via-[#0B4D35] to-[#04281B]" />
        )}
        {/* Rich emerald gradient scrim flowing from left so headline reads crisp & golden */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#042C1E]/95 via-[#063B28]/78 to-[#063B28]/20" />
        <div className="royal-lattice-overlay pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-65" aria-hidden="true" />

        <div className="relative z-10 p-3.5 sm:p-6 lg:p-8 flex flex-col justify-center max-w-xl space-y-1.5 sm:space-y-2.5">
          {/* Date & Location */}
          <div className="space-y-0.5 text-[10px] sm:text-xs text-[#F5EBD2]">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <Calendar className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F2D174] shrink-0" />
              <span>{hijriDate}</span>
              <span aria-hidden="true" className="text-[#E8BF55]/70">·</span>
              <span>{gregorianDate}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowLocationPicker((v) => !v)}
              className="inline-flex items-center gap-1 sm:gap-1.5 hover:text-[#FBE69B] transition-colors cursor-pointer"
            >
              <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F2D174] shrink-0" />
              <span className="font-medium">
                {location.name}, {location.country} {getCountryFlag(location.country)}
              </span>
            </button>
          </div>

          <GoldOrnamentDivider className="w-28 sm:w-44 h-2.5" />

          {/* Headline */}
          <h1 className="font-display text-[20px] sm:text-3xl lg:text-[38px] font-semibold text-[#FFFDF7] tracking-tight leading-[1.12] text-balance drop-shadow-sm">
            Peace be upon you.{' '}
            <span className="block italic text-[#F8DF8A] font-medium mt-0.5">
              Read, reflect, and pray with calm clarity.
            </span>
          </h1>

          {/* Signature Buttons */}
          <div className="pt-1 flex flex-row flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="active-press gold-btn min-h-[31px] sm:min-h-[38px] px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10.5px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Read Written Prayers</span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ask')}
              className="active-press emerald-outline-btn min-h-[31px] sm:min-h-[38px] px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[10.5px] sm:text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer backdrop-blur-xs"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#F2D174] shrink-0" />
              <span>Ask AI Companion</span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F2D174] shrink-0" />
            </button>
          </div>
        </div>
      </section>

      {/* Next Prayer Royal Emerald Countdown Banner */}
      <section className="royal-emerald-card relative overflow-hidden rounded-[14px] sm:rounded-[18px] px-2.5 py-2 sm:px-5 sm:py-3.5 text-[#FFFDF7]">
        <div className="royal-lattice-overlay pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
        <div className="relative flex flex-row items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <NextPrayerDomeArt className="w-[46px] h-[38px] sm:w-22 sm:h-17 shrink-0" />
            <div className="text-left space-y-0 min-w-0">
              <p className="text-[9px] sm:text-[11px] font-medium text-[#EFE6CF]/90 leading-tight">Next Prayer</p>
              <h2 className="font-display text-lg sm:text-2xl font-semibold text-[#FFFDF7] leading-tight truncate">
                {nextPrayer.name}
              </h2>
              <p className="text-[9.5px] sm:text-xs font-medium text-[#F5DB84] inline-flex items-center gap-1 whitespace-nowrap">
                <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0" />
                At {formatTime(nextPrayer.time)}
              </p>
            </div>
          </div>

          <span aria-hidden="true" className="w-px h-9 sm:h-12 bg-gradient-to-b from-transparent via-[#E8BF55]/65 to-transparent shrink-0" />

          <LiveCountdownTiles prayerTimes={prayerTimes} />
        </div>
      </section>

      {/* Quick Access Hub Tiles: Dashboard, Hadith Library, Hijri Calendar + Quran Tracker, Quizzes, Arabic, Admin */}
      <section
        aria-label="Quick Islamic Hub tools"
        className="space-y-1.5 sm:space-y-2.5 lg:space-y-0 lg:grid lg:grid-cols-7 lg:gap-2.5"
      >
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 lg:contents">
          {([
            {
              label: 'Dashboard',
              icon: <LayoutDashboard className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('dashboard') : onNavigate('hub')),
            },
            {
              label: 'Hadith Library',
              icon: <ScrollText className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('hadith') : onNavigate('hub')),
            },
            {
              label: 'Hijri Calendar',
              icon: <Calendar className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('hijri') : onNavigate('hub')),
            },
          ] as const).map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={tile.onClick}
              className="active-press royal-ivory-card rounded-xl sm:rounded-2xl px-1.5 py-2 sm:py-2.5 flex flex-col items-center justify-center gap-1 text-center hover:border-[#D4A43C] transition-colors cursor-pointer min-h-[52px] sm:min-h-[66px]"
            >
              {tile.icon}
              <span className="text-[10.5px] sm:text-xs font-semibold text-[#0B3526] dark:text-[#F6EEDB] leading-tight whitespace-nowrap">
                {tile.label}
              </span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 lg:contents">
          {([
            {
              label: 'Quran Tracker',
              icon: <BookOpen className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('tracker') : onNavigate('hub')),
            },
            {
              label: 'Quizzes',
              icon: <Award className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('quiz') : onNavigate('hub')),
            },
            {
              label: 'Arabic',
              icon: <Languages className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('arabic') : onNavigate('hub')),
            },
            {
              label: 'Admin',
              icon: <Shield className="w-[18px] h-[18px] sm:w-5 sm:h-5 text-[#073F2C] dark:text-[#F6DC84]" strokeWidth={1.9} />,
              onClick: () => (onOpenHub ? onOpenHub('admin') : onNavigate('hub')),
            },
          ] as const).map((tile) => (
            <button
              key={tile.label}
              type="button"
              onClick={tile.onClick}
              className="active-press royal-ivory-card rounded-xl sm:rounded-2xl px-1 py-2 sm:py-2.5 flex flex-col items-center justify-center gap-1 text-center hover:border-[#D4A43C] transition-colors cursor-pointer min-h-[52px] sm:min-h-[66px]"
            >
              {tile.icon}
              <span className="text-[9.5px] sm:text-xs font-semibold text-[#0B3526] dark:text-[#F6EEDB] leading-tight whitespace-nowrap">
                {tile.label}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Daily 5 Prayers Row */}
      <section className="space-y-3 sm:space-y-4 pt-1">
        <div className="flex flex-wrap items-end justify-between gap-2 sm:gap-3">
          <div>
            <h2 className="font-display text-xl sm:text-3xl font-semibold text-[#0B3526] dark:text-[#F6DC84]">
              Today’s Prayers
            </h2>
            <p className="text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF]">
              Tap any prayer to mark it completed, or adjust times to match your local masjid.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSetAllPrayers(!allPrayersDone)}
              className={`active-press min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                allPrayersDone
                  ? 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#234135] dark:text-[#E5DEC9] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                  : 'bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {allPrayersDone ? 'Clear all 5' : 'Mark all 5 done'}
            </button>
            {hasCustomTimes && (
              <button
                type="button"
                onClick={handleResetAllTimes}
                className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset all
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#D8E6DD] dark:hover:bg-[#E6BD58]/25"
            >
              <Settings className="w-3.5 h-3.5" />
              Settings
            </button>
            <button
              type="button"
              onClick={() => {
                setShowAzanPanel((v) => !v);
                setEditingTimes(false);
                setShowLocationPicker(false);
              }}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAzanPanel
                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                  : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84]'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              Azan {azanPrefs.enabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('qibla')}
              className="text-sm font-medium text-[#073F2C] dark:text-[#F6DC84] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Qibla
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Daily Prayer Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#526258] dark:text-[#A6B9AF]">
            <span className="font-medium">
              {allPrayersDone ? 'MashaAllah — all 5 prayers completed today!' : `${completedCount} of 5 prayers done`}
            </span>
            <span className="font-mono-num text-[#073F2C] dark:text-[#F6DC84] font-medium">
              {prayerProgressPct}%
            </span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-[#F1E8D3] dark:bg-[#0F3125] overflow-hidden"
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={5}
            aria-label="Today's prayer progress"
          >
            <div
              className="h-full rounded-full bg-[#073F2C] dark:bg-[#E6BD58] transition-all duration-300"
              style={{ width: `${prayerProgressPct}%` }}
            />
          </div>
        </div>

        {showAzanPanel && (
          <AzanSettingsPanel
            azan={preferences.azan}
            onChange={(nextAzan) => setPreferences((prev) => ({ ...prev, azan: nextAzan }))}
            onTestAlert={() => onTestAzan(nextPrayer.name)}
          />
        )}

        {showLocationPicker && (
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
                Choose your city across all 251 countries &amp; territories worldwide
              </span>
              <button
                type="button"
                onClick={() => setShowLocationPicker(false)}
                className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:underline"
              >
                Done
              </button>
            </div>
            <LocationPicker
              defaultOpen
              selected={location}
              onSelect={(loc) => {
                setPreferences((prev) => ({
                  ...prev,
                  location: loc,
                  method: loc.country === 'Pakistan' ? 'KARACHI' : prev.method,
                  asrJuristic: loc.country === 'Pakistan' ? 'HANAFI' : prev.asrJuristic,
                  manualTimes:
                    loc.id === 'islamabad' || loc.name.toLowerCase().includes('islamabad')
                      ? { ...(prev.manualTimes || {}), Dhuhr: '13:00', Asr: '15:30', Maghrib: '17:15' }
                      : prev.manualTimes,
                }));
                setShowLocationPicker(false);
              }}
            />
          </div>
        )}

        {editingTimes && (
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
              Shift all prayers
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[-30, -15, 15, 30].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => handleNudgeAllMinutes(delta)}
                  className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 bg-[#F8F2E4] dark:bg-[#041710] text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 hover:text-[#073F2C] dark:hover:text-[#F6DC84] transition-colors whitespace-nowrap shrink-0"
                >
                  {delta > 0 ? `+${delta}m` : `${delta}m`}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`grid gap-3 sm:gap-4 ${editingTimes ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'}`}>
          {PRAYER_ORDER.map((name) => {
            const done = !!completedPrayers[name];
            const isNext = nextPrayer.name === name;
            const hasManual = Boolean(manualTimes?.[name]);
            const offsetMin = timeOffsets?.[name] ?? 0;
            const isCustomized = hasManual || offsetMin !== 0;

            if (editingTimes) {
              return (
                <div
                  key={name}
                  className="p-4 rounded-2xl border bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/30 dark:border-[#E6BD58]/28 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                      {name}
                    </span>
                    {isCustomized && (
                      <button
                        type="button"
                        onClick={() => handleResetPrayerTime(name)}
                        aria-label={`Reset ${name} time`}
                        className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-md text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <input
                    type="time"
                    value={toTimeInputValue(prayerTimes[name])}
                    onChange={(e) => handleSetManualTime(name, e.target.value)}
                    aria-label={`${name} time`}
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/35 dark:border-[#E6BD58]/32 text-sm font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, -30)}
                      className="min-h-[32px] rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                    >
                      -30m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, 30)}
                      className="min-h-[32px] rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                    >
                      +30m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, -1)}
                      className="min-h-[32px] rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                    >
                      -1m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, 1)}
                      className="min-h-[32px] rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                    >
                      +1m
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <button
                key={name}
                type="button"
                onClick={() => onTogglePrayer(name)}
                className={`min-h-[96px] p-4 rounded-2xl border text-left flex flex-col justify-between transition-colors ${
                  done
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 border-[#073F2C]/30 dark:border-[#E6BD58]/40'
                    : isNext
                      ? 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#073F2C] dark:border-[#E6BD58]'
                      : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/25 dark:border-[#E6BD58]/22 hover:border-black/20 dark:hover:border-white/25'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                    {name}
                  </span>
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#526258]/50 dark:text-[#A6B9AF]/50 shrink-0" />
                  )}
                </div>
                <div>
                  <p className="font-mono-num text-lg font-medium text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
                    {formatTime(prayerTimes[name])}
                  </p>
                  <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                    {done ? 'Completed' : isNext ? 'Upcoming' : 'Mark prayed'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Daily Dua Reminder */}
      <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#8E6312] dark:text-[#E6BD58]">
              Daily Reminder · {dailyDua.category}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              {dailyDua.title}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="active-press min-h-[36px] px-3 rounded-lg bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BellRing className="w-3.5 h-3.5" />
              Reminder settings
            </button>
            <button
              type="button"
              onClick={() =>
                onToggleBookmark({
                  id: dailyDua.id,
                  kind: 'dua',
                  title: dailyDua.title,
                  arabic: dailyDua.arabic,
                  transliteration: dailyDua.transliteration,
                  content: dailyDua.translation,
                  source: dailyDua.source,
                })
              }
              className="active-press min-h-[36px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#526258] dark:text-[#A6B9AF] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  dailyDuaSaved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                }`}
              />
              {dailyDuaSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
        <p dir="rtl" className="font-arabic text-right text-2xl sm:text-3xl leading-[2.1] text-[#0F2B21] dark:text-[#F7F1E2]">
          {dailyDua.arabic}
        </p>
        <p className="text-xs italic text-[#073F2C] dark:text-[#F6DC84]">{dailyDua.transliteration}</p>
        <p className="text-sm text-[#234135] dark:text-[#E5DEC9] leading-relaxed">
          “{dailyDua.translation}” <span className="text-xs text-[#526258] dark:text-[#A6B9AF]">— {dailyDua.source}</span>
        </p>
      </section>

      {/* Verse of the Day Split + Written Salah Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Verse of the Day */}
        <article className="lg:col-span-7 bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 overflow-hidden flex flex-col">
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
              <div className="w-full h-full bg-gradient-to-br from-[#073F2C]/80 to-[#182924]" />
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
                className="font-arabic text-right text-3xl sm:text-[34px] text-[#0F2B21] dark:text-[#F7F1E2] leading-[2.2]"
              >
                {dailyVerse.arabic}
              </p>
              <p className="text-sm italic text-[#073F2C] dark:text-[#F6DC84]">
                {dailyVerse.transliteration}
              </p>
              <p className="text-[16px] leading-relaxed text-[#1D392E] dark:text-[#EFE8D5]">
                “{dailyVerse.translation}”
              </p>

              {reflection && (
                <div className="pt-4 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 space-y-2">
                  <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
                    AI Reflection
                  </p>
                  <p className="text-sm leading-relaxed text-[#234135] dark:text-[#E5DEC9] whitespace-pre-line">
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
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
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
                className="min-h-[40px] px-4 py-2 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors whitespace-nowrap shrink-0"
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
                className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 transition-colors ml-auto whitespace-nowrap shrink-0"
              >
                <Bookmark
                  className={`w-4 h-4 ${
                    verseSaved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                  }`}
                />
                {verseSaved ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </article>

        {/* Written Salah Quick Reader */}
        <article className="lg:col-span-5 bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 overflow-hidden flex flex-col">
          <div className="relative h-48 sm:h-56 overflow-hidden bg-[#063927]">
            {!geoError ? (
              <img
                src={GEOMETRIC_IMG}
                alt="Carved limestone and deep emerald geometric zellige tilework"
                referrerPolicy="no-referrer"
                onError={() => setGeoError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#073F2C] to-[#1A2F2A]" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent" />
            <div className="absolute bottom-4 left-6 right-6 text-white">
              <p className="text-xs text-white/80">Written Salah Guide</p>
              <p className="font-display text-2xl font-semibold">12 Steps of Prayer</p>
            </div>
          </div>

          <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-5">
            <div className="divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18">
              {SALAH_STEPS.slice(0, 5).map((step) => (
                <div key={step.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono-num text-xs text-[#073F2C] dark:text-[#F6DC84] shrink-0">
                      {step.stepNumber}
                    </span>
                    <span className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                      {step.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#526258] dark:text-[#A6B9AF] whitespace-nowrap shrink-0">
                    {step.posture.split(' ')[0]}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('prayers')}
                className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
              >
                Open Full Written Prayers
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('saved')}
                className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2] whitespace-nowrap shrink-0"
              >
                Saved ({bookmarks.length})
              </button>
            </div>
          </div>
        </article>
      </section>

      {/* Secondary Quick Links Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 pt-8">
        <button
          type="button"
          onClick={() => onNavigate('quran')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] font-medium">Quran &amp; Audio</p>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] group-hover:text-[#073F2C] dark:group-hover:text-[#F6DC84] transition-colors flex items-center gap-2">
            All 114 Surahs
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            One-tap tilawat by Imam-e-Kaaba (Sudais, Al-Dosari, Al-Muaiqly, Shuraim), Alafasy, Al-Ghamdi, Al-Qatami &amp; Abdul Basit.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('naat')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] font-medium">Audio Recitation</p>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] group-hover:text-[#073F2C] dark:group-hover:text-[#F6DC84] transition-colors flex items-center gap-2">
            Naat &amp; Nasheed
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            54 verified streams across 21 countries, including Ayatul Kursi, 13 Pashto Naats &amp; Main Banunga Hafiz-e-Quran audio.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('duas')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] font-medium">Duas & Adhkar</p>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] group-hover:text-[#073F2C] dark:group-hover:text-[#F6DC84] transition-colors flex items-center gap-2">
            Written supplications
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            Authentic daily prayers for morning, anxiety, gratitude, parents, and travel—plus AI dua finder.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('tasbih')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] font-medium">Digital Tasbih</p>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] group-hover:text-[#073F2C] dark:group-hover:text-[#F6DC84] transition-colors flex items-center gap-2">
            Calm dhikr counter
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            Track SubhanAllah, Alhamdulillah, Allahu Akbar, and Salawat with quiet focus.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('qibla')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#073F2C] dark:text-[#F6DC84] font-medium flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            Qibla & Schedule
          </p>
          <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] group-hover:text-[#073F2C] dark:group-hover:text-[#F6DC84] transition-colors flex items-center gap-2">
            Direction to Makkah
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            Great-circle compass bearing, distance to the Kaaba, and customizable prayer methods.
          </p>
        </button>
      </section>

      {/* Islamic AI Hub: Learn, Track & Manage */}
      <section className="rounded-3xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#8E6312] dark:text-[#E6BD58]">
              Islamic AI Hub · Knowledge &amp; Personal Workspace
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              Learn, track &amp; personalize your faith journey
            </h2>
          </div>
          <button
            type="button"
            onClick={() => (onOpenHub ? onOpenHub('dashboard') : onNavigate('hub'))}
            className="min-h-[38px] px-4 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            Open Full Hub
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {([
            ['hadith', 'Authentic Hadith Library', 'Sahih al-Bukhari, Muslim, Tirmidhi & 40 Hadith with verified references.'],
            ['hijri', 'Hijri Calendar', 'Umm al-Qura calendar with moon-sighting offset and key Islamic dates.'],
            ['tracker', 'Quran Tracker & Bookmarks', 'Track all 114 Surahs, daily reading minutes, and saved verses.'],
            ['quiz', 'Quizzes & Arabic Learning', 'Interactive Islamic quizzes, 28 Arabic letters & Quranic words.'],
          ] as const).map(([sec, title, desc]) => (
            <button
              key={title}
              type="button"
              onClick={() => (onOpenHub ? onOpenHub(sec) : onNavigate('hub'))}
              className="rounded-2xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/22 dark:border-[#E6BD58]/20 hover:border-[#073F2C]/40 p-4 text-left space-y-1.5 transition-colors cursor-pointer"
            >
              <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">{title}</h3>
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF] leading-relaxed">{desc}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
