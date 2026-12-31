import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Circle,
  Compass,
  MapPin,
  MessageCircle,
  RotateCcw,
  Settings,
  SlidersHorizontal,
} from 'lucide-react';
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

const LiveCountdown: React.FC<{ prayerTimes: PrayerTimesResult }> = ({ prayerTimes }) => {
  const [tick, setTick] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const next = getNextPrayer(prayerTimes, tick);
  return (
    <p className="font-mono-num text-3xl sm:text-4xl font-medium tracking-tight tabular-nums">
      {formatCountdown(next.remainingMs)}
    </p>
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
}) => {
  const { location, manualTimes, timeOffsets } = preferences;
  const azanPrefs = resolveAzanPreferences(preferences.azan);
  const [editingTimes, setEditingTimes] = useState(false);
  const [showAzanPanel, setShowAzanPanel] = useState(false);
  const [showLocationPicker, setShowLocationPicker] = useState(false);
  const [quickQuestion, setQuickQuestion] = useState('');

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
                onClick={() => setShowLocationPicker((v) => !v)}
                className="inline-flex items-center gap-1 hover:text-white underline-offset-4 hover:underline transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                {location.name}, {location.country}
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
            <LiveCountdown prayerTimes={prayerTimes} />
            <p className="text-xs text-white/70 tabular-nums">
              {completedCount} of 5 prayers logged today
            </p>
          </div>
        </div>
      </section>

      {/* Daily 5 Prayers Row */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Today’s Prayers
            </h2>
            <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
              Tap any prayer to mark it completed, or adjust times to match your local masjid.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onSetAllPrayers(!allPrayersDone)}
              className={`active-press min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                allPrayersDone
                  ? 'bg-[#EFF2F0] dark:bg-[#1B2724] text-[#32403C] dark:text-[#CFD7D4] border border-black/10 dark:border-white/15'
                  : 'bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {allPrayersDone ? 'Clear all 5' : 'Mark all 5 done'}
            </button>
            {hasCustomTimes && (
              <button
                type="button"
                onClick={handleResetAllTimes}
                className="min-h-[38px] px-3 rounded-lg text-xs font-medium text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset all
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[38px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#D7E6E2] dark:hover:bg-[#5FA89A]/25"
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
                  ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                  : 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB]'
              }`}
            >
              <BellRing className="w-3.5 h-3.5" />
              Azan {azanPrefs.enabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('qibla')}
              className="text-sm font-medium text-[#0F5149] dark:text-[#74B8AB] hover:underline underline-offset-4 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Qibla
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Daily Prayer Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-[#56635F] dark:text-[#98A6A1]">
            <span className="font-medium">
              {allPrayersDone ? 'MashaAllah — all 5 prayers completed today!' : `${completedCount} of 5 prayers done`}
            </span>
            <span className="font-mono-num text-[#0F5149] dark:text-[#74B8AB] font-medium">
              {prayerProgressPct}%
            </span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-[#EFF2F0] dark:bg-[#1B2724] overflow-hidden"
            role="progressbar"
            aria-valuenow={completedCount}
            aria-valuemin={0}
            aria-valuemax={5}
            aria-label="Today's prayer progress"
          >
            <div
              className="h-full rounded-full bg-[#0F5149] dark:bg-[#5FA89A] transition-all duration-300"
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
          <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
                Choose your city across all Muslim countries &amp; Pakistan
              </span>
              <button
                type="button"
                onClick={() => setShowLocationPicker(false)}
                className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:underline"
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
          <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
              Shift all prayers
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[-30, -15, 15, 30].map((delta) => (
                <button
                  key={delta}
                  type="button"
                  onClick={() => handleNudgeAllMinutes(delta)}
                  className="min-h-[34px] px-3 rounded-lg border border-black/10 dark:border-white/15 bg-[#F6F7F5] dark:bg-[#0D1412] text-xs font-mono-num text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 hover:text-[#0F5149] dark:hover:text-[#74B8AB] transition-colors whitespace-nowrap shrink-0"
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
                  className="p-4 rounded-2xl border bg-white dark:bg-[#141E1B] border-black/[0.1] dark:border-white/[0.14] flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                      {name}
                    </span>
                    {isCustomized && (
                      <button
                        type="button"
                        onClick={() => handleResetPrayerTime(name)}
                        aria-label={`Reset ${name} time`}
                        className="min-h-[28px] min-w-[28px] flex items-center justify-center rounded-md text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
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
                    className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/15 dark:border-white/20 text-sm font-mono-num text-[#17211E] dark:text-[#ECF0EE] focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, -30)}
                      className="min-h-[32px] rounded-lg border border-black/10 dark:border-white/15 text-xs font-mono-num text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
                    >
                      -30m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, 30)}
                      className="min-h-[32px] rounded-lg border border-black/10 dark:border-white/15 text-xs font-mono-num text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
                    >
                      +30m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, -1)}
                      className="min-h-[32px] rounded-lg border border-black/10 dark:border-white/15 text-xs font-mono-num text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
                    >
                      -1m
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNudgeMinutes(name, 1)}
                      className="min-h-[32px] rounded-lg border border-black/10 dark:border-white/15 text-xs font-mono-num text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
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

      {/* Daily Dua Reminder */}
      <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#967232] dark:text-[#C9A45C]">
              Daily Reminder · {dailyDua.category}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              {dailyDua.title}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSettings}
              className="active-press min-h-[36px] px-3 rounded-lg bg-[#E7F0EE] dark:bg-[#5FA89A]/15 text-[#0F5149] dark:text-[#74B8AB] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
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
              className="active-press min-h-[36px] px-3 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#56635F] dark:text-[#98A6A1] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  dailyDuaSaved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
                }`}
              />
              {dailyDuaSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
        <p dir="rtl" className="font-arabic text-right text-2xl sm:text-3xl leading-[2.1] text-[#17211E] dark:text-[#ECF0EE]">
          {dailyDua.arabic}
        </p>
        <p className="text-xs italic text-[#0F5149] dark:text-[#74B8AB]">{dailyDua.transliteration}</p>
        <p className="text-sm text-[#32403C] dark:text-[#CFD7D4] leading-relaxed">
          “{dailyDua.translation}” <span className="text-xs text-[#56635F] dark:text-[#98A6A1]">— {dailyDua.source}</span>
        </p>
      </section>

      {/* Ask Deen Islam World Hub Quick Bar */}
      <section className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center gap-6">
          <div className="lg:w-1/3 space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Ask Deen Islam World Hub anything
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
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 border-t border-black/[0.08] dark:border-white/[0.1] pt-8">
        <button
          type="button"
          onClick={() => onNavigate('quran')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium">Quran &amp; Audio</p>
          <h3 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE] group-hover:text-[#0F5149] dark:group-hover:text-[#74B8AB] transition-colors flex items-center gap-2">
            All 114 Surahs
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
            One-tap tilawat by Imam-e-Kaaba (Sudais, Al-Dosari, Al-Muaiqly, Shuraim), Alafasy, Al-Ghamdi, Al-Qatami &amp; Abdul Basit.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('naat')}
          className="text-left group space-y-1.5"
        >
          <p className="text-xs text-[#0F5149] dark:text-[#74B8AB] font-medium">Audio Recitation</p>
          <h3 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE] group-hover:text-[#0F5149] dark:group-hover:text-[#74B8AB] transition-colors flex items-center gap-2">
            Naat &amp; Nasheed
            <ArrowRight className="w-4 h-4 opacity-60 group-hover:translate-x-0.5 transition-transform" />
          </h3>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
            54 verified streams across 21 countries, including Ayatul Kursi, 13 Pashto Naats &amp; Main Banunga Hafiz-e-Quran audio.
          </p>
        </button>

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
