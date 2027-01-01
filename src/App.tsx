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
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  HeaderGoldWave,
  MosqueBrandEmblem,
  MosqueSkylineBorder,
} from './components/IslamicOrnaments';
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

import {
  applyAccessibilityPrefs,
  loadAccessibilityPrefs,
  loadSavedConversations,
  saveSavedConversations,
} from './lib/appSettings';
import type { SettingsSectionId } from './components/SettingsModal';
import type { HubSection } from './components/HubView';

const PoliciesView = lazy(() => import('./components/PoliciesView').then((m) => ({ default: m.PoliciesView })));
const HubView = lazy(() => import('./components/HubView').then((m) => ({ default: m.HubView })));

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
  'hub',
  'policies',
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

const MOBILE_DOCK: Array<{ id: ViewTab; label: string; icon: typeof Home }> = [
  { id: 'today', label: 'Home', icon: Home },
  { id: 'quran', label: 'Quran', icon: BookOpen },
  { id: 'duas', label: 'Duas', icon: HandHeart },
  { id: 'prayers', label: 'Prayers', icon: ScrollText },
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
  const [settingsSection, setSettingsSection] = useState<SettingsSectionId>('account');
  const [hubSection, setHubSection] = useState<HubSection>('dashboard');
  const [languageOpen, setLanguageOpen] = useState(false);
  const [selectedPolicyId, setSelectedPolicyId] = useState<string | null>(null);
  const { language, t } = useLanguage();

  const triggeredKeysRef = useRef<Set<string>>(new Set());

  const handleOpenSettings = (section?: string) => {
    setSettingsSection((section as SettingsSectionId) || 'account');
    setSettingsOpen(true);
  };

  const handleOpenHub = (section: HubSection = 'dashboard') => {
    setHubSection(section);
    setActiveTab('hub');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPolicy = (policyId?: string) => {
    setSelectedPolicyId(policyId ?? 'privacy-policy');
    setActiveTab('policies');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLocalDataCleared = () => {
    setBookmarks([]);
    setPrayerLog({});
    setChatMessages([]);
    setPreferences(loadPreferences());
    setReminderPrefs(loadReminderPrefs());
    setTasbih(loadTasbih());
    setTheme(loadTheme());
    applyAccessibilityPrefs(loadAccessibilityPrefs());
  };

  // Apply saved accessibility preferences on startup
  useEffect(() => {
    applyAccessibilityPrefs(loadAccessibilityPrefs());
  }, []);

  // Auto-save active AI conversation into chat history for Dashboard / History
  useEffect(() => {
    if (chatMessages.length === 0) return;
    const firstUser = chatMessages.find((m) => m.role === 'user');
    const title = (firstUser?.content || 'Islamic AI Conversation').slice(0, 60);
    const id = `conv-${chatMessages[0].id}`;
    const existing = loadSavedConversations().filter((c) => c.id !== id);
    const nowIso = new Date().toISOString();
    saveSavedConversations([
      {
        id,
        title,
        mode: chatMode,
        messages: chatMessages,
        updatedAt: nowIso,
        createdAt: nowIso,
      },
      ...existing,
    ]);
  }, [chatMessages, chatMode]);

  // Sync theme + native browser status bar color
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColor = theme === 'dark' ? '#041710' : '#053322';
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
                body: `${name} (${formatTime(prayerDate)}) has arrived. Tap to open Islamic AI Hub.`,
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
    <div className="min-h-[100dvh] flex flex-col bg-[#F8F2E4] dark:bg-[#041710] text-[#0F2B21] dark:text-[#F7F1E2] transition-colors">
      {/* Top Royal Emerald Header with Gold Arch Emblem & Slim Gold Trim */}
      <header className="sticky top-0 z-30 pt-safe royal-header relative">
        <div className="royal-lattice-overlay pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
        <div className="relative max-w-7xl mx-auto h-[50px] sm:h-16 px-2.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
          <button
            type="button"
            onClick={() => handleNavigate('today')}
            className="active-press inline-flex items-center gap-1.5 sm:gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MosqueBrandEmblem className="w-7 h-6 sm:w-10 sm:h-9 shrink-0" />
            <span className="font-display text-[17px] sm:text-2xl lg:text-[26px] font-semibold tracking-tight leading-none text-[#FBF5E6]">
              Islamic AI Hub
            </span>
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
                      ? 'text-[#F6DC84] border-[#E8BF55]'
                      : 'text-[#EAE2CF]/85 border-transparent hover:text-[#FBE69B]'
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
              className="active-press gold-icon-ring min-h-[32px] min-w-[32px] sm:min-h-[38px] sm:min-w-[38px] px-2 sm:px-2.5 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
            >
              <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="hidden sm:inline uppercase">{language.code}</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('ask')}
              className="active-press gold-btn min-h-[32px] sm:min-h-[38px] px-2.5 sm:px-4 py-1 sm:py-1.5 rounded-full text-[11px] sm:text-sm font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 sm:gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0 fill-current" />
              {t.askAi}
            </button>
            <button
              type="button"
              onClick={() => handleOpenSettings('account')}
              aria-label={t.settings}
              title={t.settings}
              className="active-press gold-icon-ring min-h-[32px] min-w-[32px] sm:min-h-[38px] sm:min-w-[38px] rounded-full inline-flex items-center justify-center cursor-pointer shrink-0"
            >
              <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          </div>
        </div>
        <HeaderGoldWave />
      </header>

      {/* Main Content with smooth native-style view transition & lazy chunk loading */}
      <main
        key={activeTab}
        className="animate-app-view flex-1 w-full max-w-7xl mx-auto px-3 sm:px-8 pt-3.5 sm:pt-7 pb-20 md:pb-14"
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
            onOpenSettings={() => handleOpenSettings('location')}
            onOpenHub={handleOpenHub}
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

        {activeTab === 'hub' && (
          <HubView
            initialSection={hubSection}
            completedPrayers={completedPrayers}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onNavigate={handleNavigate}
            onAskAi={handleAskAi}
            onOpenSettings={handleOpenSettings}
            onOpenPolicy={handleOpenPolicy}
          />
        )}

        {activeTab === 'policies' && (
          <PoliciesView
            initialPolicyId={selectedPolicyId}
            onDataCleared={handleLocalDataCleared}
          />
        )}
        </Suspense>

        {/* Compact Mobile Policies, Hub & Settings Strip */}
        <div className="md:hidden mt-10 pt-5 border-t border-[#C9962F]/25 text-center space-y-2.5 text-xs text-[#526258] dark:text-[#A6B9AF]">
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <button type="button" onClick={() => handleOpenHub('dashboard')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Learn &amp; Hub
            </button>
            <button type="button" onClick={() => handleOpenSettings('account')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Settings
            </button>
            <button type="button" onClick={() => handleOpenHub('admin')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Admin
            </button>
            <button type="button" onClick={() => handleOpenPolicy('privacy-policy')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Privacy Policy
            </button>
            <button type="button" onClick={() => handleOpenPolicy('terms-and-conditions')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Terms
            </button>
            <button type="button" onClick={() => handleOpenPolicy('help-and-support')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Help
            </button>
            <button type="button" onClick={() => handleOpenPolicy('contact-us')} className="hover:text-[#073F2C] dark:hover:text-[#F6DC84] cursor-pointer">
              Contact
            </button>
          </div>
          <button
            type="button"
            onClick={() => handleOpenPolicy('privacy-policy')}
            className="text-[11px] font-semibold text-[#073F2C] dark:text-[#F6DC84] hover:underline cursor-pointer"
          >
            View All 20 Website Policies &amp; Data Controls
          </button>
        </div>
      </main>

      {/* Ornamental Islamic Mosque Skyline Silhouette */}
      <div className="pointer-events-none w-full overflow-hidden -mb-px pb-14 md:pb-0">
        <MosqueSkylineBorder className="w-full h-12 sm:h-16 md:h-20" />
      </div>

      {/* Royal Emerald & Gold Footer */}
      <footer className="hidden md:block royal-footer py-8 px-8">
        <div className="max-w-7xl mx-auto space-y-5 text-xs text-[#DFD7C4]/90">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <MosqueBrandEmblem className="w-8 h-7 shrink-0" />
              <span className="font-display text-xl font-semibold text-[#F6DC84]">
                Islamic AI Hub
              </span>
              <span className="text-[#EAE2CF]/70">Quran, Prayer Times, Azan, Duas, Bayanat &amp; Naat</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => handleOpenHub('dashboard')}
                className="hover:text-[#FBE69B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Dashboard &amp; Hub
              </button>
              <button
                type="button"
                onClick={() => handleOpenHub('admin')}
                className="hover:text-[#FBE69B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('qibla')}
                className="hover:text-[#FBE69B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Qibla &amp; Times
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('saved')}
                className="hover:text-[#FBE69B] transition-colors cursor-pointer whitespace-nowrap"
              >
                Saved ({bookmarks.length})
              </button>
              <button
                type="button"
                onClick={() => setLanguageOpen(true)}
                className="hover:text-[#FBE69B] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-3.5 h-3.5 text-[#E8BF55]" />
                {language.nativeName}
              </button>
              <button
                type="button"
                onClick={() => handleOpenSettings('account')}
                className="hover:text-[#FBE69B] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Settings className="w-3.5 h-3.5 text-[#E8BF55]" />
                {t.settings}
              </button>
              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                className="hover:text-[#FBE69B] transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {theme === 'light' ? (
                  <Moon className="w-3.5 h-3.5 text-[#E8BF55]" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#E8BF55]" />
                )}
                {theme === 'light' ? t.darkMode : t.lightMode}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8BF55]/25 flex flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {[
                ['privacy-policy', 'Privacy Policy'],
                ['terms-and-conditions', 'Terms & Conditions'],
                ['disclaimer', 'Disclaimer'],
                ['about-us', 'About Us'],
                ['contact-us', 'Contact Us'],
                ['help-and-support', 'Help & Support'],
                ['copyright-policy', 'Copyright'],
                ['cookie-policy', 'Cookies'],
                ['account-deletion-policy', 'Delete Data'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleOpenPolicy(id)}
                  className="hover:text-[#FBE69B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => handleOpenPolicy('privacy-policy')}
              className="font-semibold text-[#F6DC84] hover:underline cursor-pointer whitespace-nowrap"
            >
              All 20 Policies &amp; Support
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Dock — Slim Royal Emerald & Fine Gold Lines */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 pb-safe royal-dock rounded-t-2xl"
      >
        <div className="h-[54px] grid grid-cols-7 items-stretch px-1 py-1">
          {MOBILE_DOCK.map((tab, idx) => {
            const Icon = tab.icon;
            const active = !settingsOpen && activeTab === tab.id;
            return (
              <div key={tab.id} className="relative flex items-center justify-center min-w-0">
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-2.5 bottom-2.5 w-px bg-[#E8BF55]/25"
                  />
                )}
                <button
                  type="button"
                  onClick={() => handleNavigate(tab.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`active-press w-full h-full mx-[1px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-colors cursor-pointer min-w-0 ${
                    active
                      ? 'gold-dock-active text-[#062B1D]'
                      : 'text-[#F6E29C] hover:text-[#FFF0B8]'
                  }`}
                >
                  <Icon className="w-[15px] h-[15px] shrink-0" strokeWidth={active ? 2.2 : 1.75} />
                  <span className="text-[8.5px] font-medium leading-none whitespace-nowrap tracking-tight">
                    {tab.label}
                  </span>
                </button>
              </div>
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
            initialSection={settingsSection}
            preferences={preferences}
            setPreferences={setPreferences}
            reminderPrefs={reminderPrefs}
            setReminderPrefs={setReminderPrefs}
            prayerTimes={prayerTimes}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
            bookmarkCount={bookmarks.length}
            onNavigate={handleNavigate}
            onOpenPolicy={handleOpenPolicy}
            onTestAzan={handleTestAzan}
            onOpenLanguagePicker={() => setLanguageOpen(true)}
            onLocalDataCleared={handleLocalDataCleared}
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

