import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CircleDot,
  Globe,
  HandHeart,
  Home,
  Moon,
  Music,
  ScrollText,
  Settings,
  Sun,
} from 'lucide-react';
import {
  AzanVoiceId,
  BookmarkItem,
  ChatMessage,
  CompanionMode,
  PrayerName,
  PrayerPreferences,
  ReminderPreferences,
  TasbihState,
  ViewTab,
} from './types';
import { CURATED_DUAS, DAILY_VERSES } from './data/islamicData';
import {
  applyPrayerAdjustments,
  calculatePrayerTimes,
  formatDateKey,
  formatTime,
  isIslamabadLocation,
} from './lib/prayerTimes';
import {
  loadBookmarks,
  loadPrayerLog,
  loadPreferences,
  loadReminderPrefs,
  loadTasbih,
  loadTheme,
  saveBookmarks,
  savePrayerLog,
  savePreferences,
  saveReminderPrefs,
  saveTasbih,
  saveTheme,
} from './lib/storage';
import { resolveAzanPreferences } from './lib/azan';
import { sendNoorNotification } from './lib/notifications';
import { TodayView } from './components/TodayView';
import { PrayersView } from './components/PrayersView';
import { DuasView } from './components/DuasView';
import { TasbihView } from './components/TasbihView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { useLanguage } from './lib/i18n';

const QuranView = lazy(() => import('./components/QuranView').then((m) => ({ default: m.QuranView })));
const UrduNaatView = lazy(() => import('./components/UrduNaatView').then((m) => ({ default: m.UrduNaatView })));
const QiblaView = lazy(() => import('./components/QiblaView').then((m) => ({ default: m.QiblaView })));
const SavedView = lazy(() => import('./components/SavedView').then((m) => ({ default: m.SavedView })));
const AskAiView = lazy(() => import('./components/AskAiView').then((m) => ({ default: m.AskAiView })));
const BayanatView = lazy(() => import('./components/BayanatView').then((m) => ({ default: m.BayanatView })));
const AzanAlertModal = lazy(() => import('./components/AzanAlertModal').then((m) => ({ default: m.AzanAlertModal })));
const SettingsModal = lazy(() => import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })));
const LanguageModal = lazy(() => import('./components/LanguageModal').then((m) => ({ default: m.LanguageModal })));

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const VALID_TABS: ViewTab[] = [
  'today',
  'prayers',
  'quran',
  'naat',
  'bayanat',
  'ask',
  'duas',
  'tasbih',
  'qibla',
  'saved',
];

function getInitialTabFromUrl(): ViewTab {
  if (typeof window === 'undefined') return 'today';
  try {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param && VALID_TABS.includes(param as ViewTab)) {
      return param as ViewTab;
    }
  } catch {
    // ignore invalid URL
  }
  return 'today';
}

const DESKTOP_NAV: Array<{ id: ViewTab; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'prayers', label: 'Prayers' },
  { id: 'quran', label: 'Quran' },
  { id: 'duas', label: 'Duas' },
  { id: 'tasbih', label: 'Tasbih' },
  { id: 'bayanat', label: 'Bayanat' },
  { id: 'naat', label: 'Naat' },
  { id: 'qibla', label: 'Qibla' },
];

const MOBILE_NAV: Array<{ id: ViewTab; label: string; icon: typeof Home }> = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'prayers', label: 'Prayers', icon: ScrollText },
  { id: 'quran', label: 'Quran', icon: BookOpen },
  { id: 'duas', label: 'Duas', icon: HandHeart },
  { id: 'tasbih', label: 'Tasbih', icon: CircleDot },
  { id: 'bayanat', label: 'Bayanat', icon: Globe },
  { id: 'naat', label: 'Naat', icon: Music },
];

const EMPTY_DAY: Record<PrayerName, boolean> = {
  Fajr: false,
  Dhuhr: false,
  Asr: false,
  Maghrib: false,
  Isha: false,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>(() => getInitialTabFromUrl());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [now, setNow] = useState<Date>(() => new Date());

  const [preferences, setPreferences] = useState<PrayerPreferences>(() => loadPreferences());
  const [reminderPrefs, setReminderPrefs] = useState<ReminderPreferences>(() =>
    loadReminderPrefs()
  );
  const [prayerLog, setPrayerLog] = useState<Record<string, Record<PrayerName, boolean>>>(() =>
    loadPrayerLog()
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [tasbih, setTasbih] = useState<TasbihState>(() => loadTasbih());

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatMode, setChatMode] = useState<CompanionMode>('general');
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const [activeAzanAlert, setActiveAzanAlert] = useState<{
    prayerName: PrayerName;
    prayerTime: Date;
    isTest?: boolean;
  } | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [languageOpen, setLanguageOpen] = useState(false);
  const { language, t } = useLanguage();

  const triggeredKeysRef = useRef<Set<string>>(new Set());

  // Sync theme + native browser status bar color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColor = theme === 'dark' ? '#0D1412' : '#F6F7F5';
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      if (!meta.getAttribute('media')) {
        meta.setAttribute('content', themeColor);
      }
    });
    saveTheme(theme);
  }, [theme]);

  // Persist user preferences, prayer logs, bookmarks, tasbih
  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    savePrayerLog(prayerLog);
  }, [prayerLog]);

  useEffect(() => {
    saveBookmarks(bookmarks);
  }, [bookmarks]);

  useEffect(() => {
    saveTasbih(tasbih);
  }, [tasbih]);

  useEffect(() => {
    saveReminderPrefs(reminderPrefs);
  }, [reminderPrefs]);

  const basePrayerTimes = useMemo(() => {
    const calculated = calculatePrayerTimes(
      now,
      preferences.location.lat,
      preferences.location.lng,
      preferences.location.tzOffset,
      preferences.method,
      preferences.asrJuristic
    );
    if (isIslamabadLocation(preferences.location)) {
      return {
        ...calculated,
        Dhuhr: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 13, 0, 0, 0),
        Asr: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 15, 30, 0, 0),
        Maghrib: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 15, 0, 0),
      };
    }
    return calculated;
  }, [
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    preferences.location,
    preferences.method,
    preferences.asrJuristic,
  ]);

  const prayerTimes = useMemo(
    () =>
      applyPrayerAdjustments(
        basePrayerTimes,
        now,
        preferences.manualTimes,
        preferences.timeOffsets
      ),
    [basePrayerTimes, now, preferences.manualTimes, preferences.timeOffsets]
  );

  const azanPrefs = useMemo(() => resolveAzanPreferences(preferences.azan), [preferences.azan]);

  // Clock tick (minute-granularity state updates to prevent 60x/min full-app re-renders)
  // while still checking Azan and Daily Dua triggers every 5 seconds.
  const lastMinuteRef = useRef<number>(now.getMinutes());
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const current = new Date();
      if (current.getMinutes() !== lastMinuteRef.current) {
        lastMinuteRef.current = current.getMinutes();
        setNow(current);
      }

      const dayKey = formatDateKey(current);
      const currentMs = current.getTime();

      // 1. Check Prayer Time arrival (Azan modal + optional browser notification)
      if (azanPrefs.enabled || reminderPrefs.prayerNotifications) {
        for (const name of PRAYER_ORDER) {
          if (!azanPrefs.prayers[name]) continue;
          const prayerDate = prayerTimes[name];
          const diffMs = currentMs - prayerDate.getTime();
          const triggerKey = `${dayKey}-${name}-${prayerDate.getHours()}:${prayerDate.getMinutes()}`;

          if (diffMs >= 0 && diffMs < 60_000 && !triggeredKeysRef.current.has(triggerKey)) {
            triggeredKeysRef.current.add(triggerKey);
            if (azanPrefs.enabled) {
              setActiveAzanAlert({ prayerName: name, prayerTime: prayerDate });
            }
            if (reminderPrefs.prayerNotifications || azanPrefs.enabled) {
              void sendNoorNotification({
                title: `Time for ${name} Prayer`,
                body: `${name} (${formatTime(prayerDate)}) has arrived. Tap to open Deen Islam World Hub.`,
                tag: `noor-prayer-${dayKey}-${name}`,
                url: '/?tab=prayers',
              });
            }
            break;
          }
        }
      }

      // 2. Check Daily Dua reminder (fires once per day at chosen HH:MM)
      if (
        reminderPrefs.dailyDuaReminder &&
        reminderPrefs.lastDuaNotifiedDate !== dayKey &&
        CURATED_DUAS.length > 0
      ) {
        const currentHHMM = `${String(current.getHours()).padStart(2, '0')}:${String(
          current.getMinutes()
        ).padStart(2, '0')}`;
        const duaTriggerKey = `dua-${dayKey}-${reminderPrefs.dailyDuaTime}`;
        if (
          currentHHMM === reminderPrefs.dailyDuaTime &&
          !triggeredKeysRef.current.has(duaTriggerKey)
        ) {
          triggeredKeysRef.current.add(duaTriggerKey);
          const dayOfYear = Math.floor(
            (current.getTime() - new Date(current.getFullYear(), 0, 0).getTime()) / 86_400_000
          );
          const dua = CURATED_DUAS[dayOfYear % CURATED_DUAS.length];
          setReminderPrefs((prev) => ({ ...prev, lastDuaNotifiedDate: dayKey }));
          void sendNoorNotification({
            title: `Daily Dua · ${dua.title}`,
            body: dua.translation,
            tag: `noor-daily-dua-${dayKey}`,
            url: '/?tab=duas',
          });
        }
      }
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [azanPrefs, prayerTimes, reminderPrefs]);

  const todayKey = formatDateKey(now);
  const completedPrayers = prayerLog[todayKey] ?? EMPTY_DAY;

  const dailyVerse = useMemo(() => {
    const dayOfYear = Math.floor(
      (now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000
    );
    return DAILY_VERSES[dayOfYear % DAILY_VERSES.length];
  }, [now.getFullYear(), now.getMonth(), now.getDate()]);

  const handleTogglePrayer = (name: PrayerName) => {
    setPrayerLog((prev) => {
      const existing = prev[todayKey] ?? EMPTY_DAY;
      return {
        ...prev,
        [todayKey]: {
          ...existing,
          [name]: !existing[name],
        },
      };
    });
  };

  const handleMarkPrayerDone = (name: PrayerName) => {
    setPrayerLog((prev) => {
      const existing = prev[todayKey] ?? EMPTY_DAY;
      return {
        ...prev,
        [todayKey]: {
          ...existing,
          [name]: true,
        },
      };
    });
  };

  const handleSetAllPrayers = (done: boolean) => {
    setPrayerLog((prev) => ({
      ...prev,
      [todayKey]: {
        Fajr: done,
        Dhuhr: done,
        Asr: done,
        Maghrib: done,
        Isha: done,
      },
    }));
  };

  const handleToggleBookmark = (item: Omit<BookmarkItem, 'savedAt'>) => {
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === item.id)) {
        return prev.filter((b) => b.id !== item.id);
      }
      return [{ ...item, savedAt: new Date().toISOString() }, ...prev];
    });
  };

  const handleRemoveBookmark = (id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const handleNavigate = (tab: ViewTab) => {
    if (tab !== activeTab && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(8);
      } catch {
        // ignore if haptics blocked
      }
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAi = (prompt: string, mode: CompanionMode) => {
    setChatMode(mode);
    setPendingPrompt(prompt);
    handleNavigate('ask');
  };

  const handleTestAzan = (prayerName: PrayerName = 'Dhuhr') => {
    setActiveAzanAlert({
      prayerName,
      prayerTime: prayerTimes[prayerName],
      isTest: true,
    });
  };

  const handleChangeAzanVoice = (voice: AzanVoiceId) => {
    setPreferences((prev) => ({
      ...prev,
      azan: {
        ...resolveAzanPreferences(prev.azan),
        voice,
      },
    }));
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F6F7F5] dark:bg-[#0D1412] text-[#17211E] dark:text-[#ECF0EE] transition-colors">
      {/* Top App Bar */}
      <header className="sticky top-0 z-30 pt-safe bg-[#F6F7F5]/95 dark:bg-[#0D1412]/95 backdrop-blur-lg border-b border-black/[0.08] dark:border-white/[0.1]">
        <div className="max-w-7xl mx-auto h-14 sm:h-16 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-3 sm:gap-4 lg:gap-6">
          <button
            type="button"
            onClick={() => handleNavigate('today')}
            className="active-press font-display text-xl sm:text-2xl lg:text-[26px] font-semibold tracking-tight leading-none text-[#0F5149] dark:text-[#74B8AB] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Deen Islam World Hub
          </button>

          <nav
            className="hidden md:flex items-center gap-3 lg:gap-5 xl:gap-6"
            aria-label="Primary navigation"
          >
            {DESKTOP_NAV.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`active-press text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149] dark:border-[#74B8AB]'
                      : 'text-[#56635F] dark:text-[#98A6A1] border-transparent hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
                  }`}
                >
                  {t.nav[item.id] || item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLanguageOpen(true)}
              aria-label={`${t.language}: ${language.name}`}
              title={`${t.language}: ${language.nativeName}`}
              className="active-press min-h-[38px] px-2.5 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline uppercase">{language.code}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('ask')}
              className="active-press min-h-[38px] px-3.5 sm:px-4 py-2 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer"
            >
              {t.askAi}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content with smooth native-style view transition & lazy chunk loading */}
      <main
        key={activeTab}
        className="animate-app-view flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-28 md:pb-16"
      >
        <Suspense fallback={<div className="h-32" aria-busy="true" />}>
        {activeTab === 'today' && (
          <TodayView
            now={now}
            preferences={preferences}
            setPreferences={setPreferences}
            prayerTimes={prayerTimes}
            completedPrayers={completedPrayers}
            onTogglePrayer={handleTogglePrayer}
            onSetAllPrayers={handleSetAllPrayers}
            dailyVerse={dailyVerse}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onNavigate={handleNavigate}
            onAskAi={handleAskAi}
            onTestAzan={handleTestAzan}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'prayers' && (
          <PrayersView
            prayerTimes={prayerTimes}
            completedPrayers={completedPrayers}
            prayerLog={prayerLog}
            todayKey={todayKey}
            onTogglePrayer={handleTogglePrayer}
            onSetAllPrayers={handleSetAllPrayers}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onAskAi={handleAskAi}
          />
        )}

        {activeTab === 'quran' && (
          <QuranView
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onAskAi={handleAskAi}
          />
        )}

        {activeTab === 'duas' && (
          <DuasView
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onAskAi={handleAskAi}
          />
        )}

        {activeTab === 'tasbih' && <TasbihView tasbih={tasbih} setTasbih={setTasbih} />}

        {activeTab === 'naat' && <UrduNaatView />}

        {activeTab === 'bayanat' && (
          <BayanatView
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
          />
        )}

        {activeTab === 'qibla' && (
          <QiblaView
            preferences={preferences}
            setPreferences={setPreferences}
            prayerTimes={prayerTimes}
            completedPrayers={completedPrayers}
            onTogglePrayer={handleTogglePrayer}
            onTestAzan={handleTestAzan}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            bookmarks={bookmarks}
            onRemove={handleRemoveBookmark}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab === 'ask' && (
          <AskAiView
            messages={chatMessages}
            setMessages={setChatMessages}
            mode={chatMode}
            setMode={setChatMode}
            pendingPrompt={pendingPrompt}
            onClearPendingPrompt={() => setPendingPrompt(null)}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
          />
        )}
        </Suspense>
      </main>

      {/* Quiet Footer */}
      <footer className="hidden md:block border-t border-black/[0.08] dark:border-white/[0.1] py-8 px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#56635F] dark:text-[#98A6A1]">
          <div className="flex items-center gap-4">
            <span className="font-display text-lg font-semibold text-[#0F5149] dark:text-[#74B8AB]">
              Deen Islam World Hub
            </span>
            <span>Quran, Prayer Times, Azan, Duas, Bayanat &amp; Naat</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('qibla')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors cursor-pointer"
            >
              Qibla &amp; Times
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('saved')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors cursor-pointer"
            >
              Saved ({bookmarks.length})
            </button>
            <button
              type="button"
              onClick={() => setLanguageOpen(true)}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" />
              {language.nativeName}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
              {t.settings}
            </button>
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
            >
              {theme === 'light' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
              {theme === 'light' ? t.darkMode : t.lightMode}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar — native-style active pill & safe-area inset */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe bg-white/95 dark:bg-[#141E1B]/95 backdrop-blur-lg border-t border-black/[0.08] dark:border-white/[0.1] shadow-[0_-4px_20px_rgba(0,0,0,0.04)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)]"
      >
        <div className="h-16 grid grid-cols-7 px-0.5">
          {MOBILE_NAV.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleNavigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`active-press relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#0F5149] dark:text-[#74B8AB]'
                    : 'text-[#56635F] dark:text-[#98A6A1]'
                }`}
              >
                <span
                  className={`flex items-center justify-center w-10 h-6 rounded-full transition-colors ${
                    active ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.25 : 1.85} />
                </span>
                <span
                  className={`text-[10px] leading-tight whitespace-nowrap ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {t.nav[tab.id] || tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Live Azan Alert Modal when prayer time completes */}
      <Suspense fallback={null}>
        {activeAzanAlert && (
          <AzanAlertModal
            prayerName={activeAzanAlert.prayerName}
            prayerTime={activeAzanAlert.prayerTime}
            voice={azanPrefs.voice}
            autoPlay={azanPrefs.autoPlay}
            onChangeVoice={handleChangeAzanVoice}
            onMarkPrayed={handleMarkPrayerDone}
            onDismiss={() => setActiveAzanAlert(null)}
          />
        )}

        {/* Settings Modal */}
        {settingsOpen && (
          <SettingsModal
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            preferences={preferences}
            setPreferences={setPreferences}
            reminderPrefs={reminderPrefs}
            setReminderPrefs={setReminderPrefs}
            prayerTimes={prayerTimes}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            bookmarkCount={bookmarks.length}
            onNavigate={handleNavigate}
            onTestAzan={handleTestAzan}
            onOpenLanguagePicker={() => setLanguageOpen(true)}
          />
        )}

        {/* World Languages Modal */}
        {languageOpen && (
          <LanguageModal open={languageOpen} onClose={() => setLanguageOpen(false)} />
        )}
      </Suspense>

      {/* Subtle Offline / Back-Online Status Badge */}
      <OfflineIndicator />
    </div>
  );
}

