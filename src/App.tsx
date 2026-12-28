import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  HandHeart,
  Home,
  Moon,
  Sun,
  Music,
  CircleDot,
  ScrollText,
} from 'lucide-react';
import {
  BookmarkItem,
  ChatMessage,
  CompanionMode,
  PrayerName,
  PrayerPreferences,
  TasbihState,
  ViewTab,
} from './types';
import { DAILY_VERSES } from './data/islamicData';
import { applyPrayerAdjustments, calculatePrayerTimes, formatDateKey } from './lib/prayerTimes';
import {
  loadBookmarks,
  loadPrayerLog,
  loadPreferences,
  loadTasbih,
  loadTheme,
  saveBookmarks,
  savePrayerLog,
  savePreferences,
  saveTasbih,
  saveTheme,
} from './lib/storage';
import { TodayView } from './components/TodayView';
import { PrayersView } from './components/PrayersView';
import { QuranView } from './components/QuranView';
import { UrduNaatView } from './components/UrduNaatView';
import { AskAiView } from './components/AskAiView';
import { DuasView } from './components/DuasView';
import { TasbihView } from './components/TasbihView';
import { QiblaView } from './components/QiblaView';
import { SavedView } from './components/SavedView';

const NAV_LINKS: Array<{ id: ViewTab; label: string }> = [
  { id: 'today', label: 'Today' },
  { id: 'prayers', label: 'Prayers' },
  { id: 'quran', label: 'Quran' },
  { id: 'duas', label: 'Duas' },
  { id: 'tasbih', label: 'Tasbih' },
  { id: 'qibla', label: 'Qibla' },
  { id: 'naat', label: 'Naat' },
];

const MOBILE_TABS: Array<{ id: ViewTab; label: string; icon: typeof Home }> = [
  { id: 'today', label: 'Today', icon: Home },
  { id: 'prayers', label: 'Prayers', icon: ScrollText },
  { id: 'quran', label: 'Quran', icon: BookOpen },
  { id: 'duas', label: 'Duas', icon: HandHeart },
  { id: 'tasbih', label: 'Tasbih', icon: CircleDot },
  { id: 'naat', label: 'Naat', icon: Music },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ViewTab>('today');
  const [now, setNow] = useState<Date>(() => new Date());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => loadTheme());
  const [preferences, setPreferences] = useState<PrayerPreferences>(() => loadPreferences());
  const [prayerLog, setPrayerLog] = useState<Record<string, Record<PrayerName, boolean>>>(() =>
    loadPrayerLog()
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [tasbih, setTasbih] = useState<TasbihState>(() => loadTasbih());

  // AI chat state persisted in session memory
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatMode, setChatMode] = useState<CompanionMode>('general');
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  // Keep date/next-prayer state fresh without re-rendering the entire app every second
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Apply theme class to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveTheme(theme);
  }, [theme]);

  useEffect(() => savePreferences(preferences), [preferences]);
  useEffect(() => savePrayerLog(prayerLog), [prayerLog]);
  useEffect(() => saveBookmarks(bookmarks), [bookmarks]);
  useEffect(() => saveTasbih(tasbih), [tasbih]);

  const dateKey = formatDateKey(now);
  const todayCompleted: Record<PrayerName, boolean> = useMemo(
    () =>
      prayerLog[dateKey] || {
        Fajr: false,
        Dhuhr: false,
        Asr: false,
        Maghrib: false,
        Isha: false,
      },
    [prayerLog, dateKey]
  );

  const prayerTimes = useMemo(() => {
    const base = calculatePrayerTimes(
      now,
      preferences.location.lat,
      preferences.location.lng,
      preferences.location.tzOffset,
      preferences.method,
      preferences.asrJuristic
    );
    return applyPrayerAdjustments(base, now, preferences.manualTimes, preferences.timeOffsets);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey, preferences]);

  const dailyVerse = useMemo(() => {
    const start = new Date(now.getFullYear(), 0, 0);
    const diff = now.getTime() - start.getTime();
    const dayOfYear = Math.floor(diff / 86400000);
    return DAILY_VERSES[dayOfYear % DAILY_VERSES.length];
  }, [now]);

  const handleTogglePrayer = (name: PrayerName) => {
    setPrayerLog((prev) => {
      const current = prev[dateKey] || {
        Fajr: false,
        Dhuhr: false,
        Asr: false,
        Maghrib: false,
        Isha: false,
      };
      return {
        ...prev,
        [dateKey]: {
          ...current,
          [name]: !current[name],
        },
      };
    });
  };

  const handleToggleBookmark = (item: Omit<BookmarkItem, 'savedAt'>) => {
    setBookmarks((prev) => {
      if (prev.some((b) => b.id === item.id)) {
        return prev.filter((b) => b.id !== item.id);
      }
      return [{ ...item, savedAt: new Date().toISOString() }, ...prev];
    });
  };

  const handleAskAi = (prompt: string, mode: CompanionMode) => {
    setChatMode(mode);
    setPendingPrompt(prompt);
    setActiveTab('ask');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (tab: ViewTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F5] dark:bg-[#0D1412] text-[#17211E] dark:text-[#ECF0EE] transition-colors">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#F6F7F5]/90 dark:bg-[#0D1412]/90 backdrop-blur-md border-b border-black/[0.08] dark:border-white/[0.1]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark only */}
          <button
            type="button"
            onClick={() => handleNavigate('today')}
            className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#0F5149] dark:text-[#ECF0EE] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Noor
          </button>

          {/* Zone 2: concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-5 lg:gap-6" aria-label="Primary navigation">
            {NAV_LINKS.map((link) => {
              const active = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleNavigate(link.id)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149] dark:border-[#74B8AB]'
                      : 'text-[#56635F] dark:text-[#98A6A1] border-transparent hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
                  }`}
                >
                  {link.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => handleNavigate('ask')}
            className={`min-h-[38px] px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'ask'
                ? 'bg-[#0B3F39] dark:bg-[#74B8AB] text-white dark:text-[#0D1412]'
                : 'bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412]'
            }`}
          >
            Ask AI
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-24 md:pb-16">
        {activeTab === 'today' && (
          <TodayView
            now={now}
            preferences={preferences}
            setPreferences={setPreferences}
            prayerTimes={prayerTimes}
            completedPrayers={todayCompleted}
            onTogglePrayer={handleTogglePrayer}
            dailyVerse={dailyVerse}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onNavigate={handleNavigate}
            onAskAi={handleAskAi}
          />
        )}

        {activeTab === 'prayers' && (
          <PrayersView
            prayerTimes={prayerTimes}
            completedPrayers={todayCompleted}
            onTogglePrayer={handleTogglePrayer}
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

        {activeTab === 'naat' && <UrduNaatView />}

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

        {activeTab === 'duas' && (
          <DuasView
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onAskAi={handleAskAi}
          />
        )}

        {activeTab === 'tasbih' && <TasbihView tasbih={tasbih} setTasbih={setTasbih} />}

        {activeTab === 'qibla' && (
          <QiblaView
            preferences={preferences}
            setPreferences={setPreferences}
            prayerTimes={prayerTimes}
            completedPrayers={todayCompleted}
            onTogglePrayer={handleTogglePrayer}
          />
        )}

        {activeTab === 'saved' && (
          <SavedView
            bookmarks={bookmarks}
            onRemove={(id) => setBookmarks((prev) => prev.filter((b) => b.id !== id))}
            onNavigate={handleNavigate}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden md:block border-t border-black/[0.08] dark:border-white/[0.1] py-8 px-8">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#56635F] dark:text-[#98A6A1]">
          <div className="flex items-center gap-4">
            <span className="font-display text-lg font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Noor
            </span>
            <span>Daily Islamic companion & written prayers</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('prayers')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors"
            >
              Written Prayers
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('quran')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors"
            >
              Quran Audio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('naat')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors"
            >
              Naat &amp; Nasheed
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('qibla')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors inline-flex items-center gap-1"
            >
              <Compass className="w-3.5 h-3.5" />
              Qibla
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('saved')}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors"
            >
              Saved ({bookmarks.length})
            </button>
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
              className="hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors inline-flex items-center gap-1.5"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              {theme === 'light' ? 'Dark mode' : 'Light mode'}
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 dark:bg-[#141E1B]/95 backdrop-blur-md border-t border-black/[0.08] dark:border-white/[0.1] grid grid-cols-6"
      >
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleNavigate(tab.id)}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] px-0.5 transition-colors ${
                active
                  ? 'text-[#0F5149] dark:text-[#74B8AB]'
                  : 'text-[#56635F] dark:text-[#98A6A1]'
              }`}
            >
              <Icon className="w-[18px] h-[18px]" />
              <span className="text-[10px] font-medium whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
