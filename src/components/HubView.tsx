import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  Languages,
  LayoutDashboard,
  MessageCircle,
  ScrollText,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import { BookmarkItem, CompanionMode, PrayerName, ViewTab } from '../types';
import {
  exportAllLocalWorkspaceData,
  getActiveAccount,
  getAllAccountsMeta,
  loadArabicProgress,
  loadQuizProgress,
  loadQuranTracker,
  loadSavedConversations,
  toggleLocalAccountRole,
  type PublicAccountProfile,
} from '../lib/appSettings';
import { AUTHENTIC_HADITHS } from '../data/hadithLibraryData';
import { ISLAMIC_QUIZ_QUESTIONS, ARABIC_ALPHABET } from '../data/islamicLearningData';
import { WEBSITE_POLICIES } from '../data/policiesData';
import { TOTAL_UNIQUE_COUNTRIES } from '../data/locationsData';
import { WORLD_LANGUAGES } from '../lib/i18n';
import { formatHijriDate } from '../lib/prayerTimes';
import {
  ArabicLearningPanel,
  HadithLibraryPanel,
  HijriCalendarPanel,
  IslamicQuizPanel,
  QuranTrackerPanel,
} from './HubLearningPanels';

export type HubSection =
  | 'dashboard'
  | 'hadith'
  | 'hijri'
  | 'tracker'
  | 'quiz'
  | 'arabic'
  | 'admin';

interface HubViewProps {
  initialSection?: HubSection;
  completedPrayers: Record<PrayerName, boolean>;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onNavigate: (tab: ViewTab) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
  onOpenSettings: (section?: string) => void;
  onOpenPolicy: (policyId?: string) => void;
}

const HUB_TABS: Array<{ id: HubSection; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'hadith', label: 'Hadith Library', icon: ScrollText },
  { id: 'hijri', label: 'Hijri Calendar', icon: Calendar },
  { id: 'tracker', label: 'Quran Tracker', icon: BookOpen },
  { id: 'quiz', label: 'Quizzes', icon: Award },
  { id: 'arabic', label: 'Arabic', icon: Languages },
  { id: 'admin', label: 'Admin', icon: Shield },
];

interface FeedbackEntry {
  id: string;
  name?: string;
  topic: string;
  message: string;
  createdAt: string;
  resolved?: boolean;
}

function loadFeedbackEntries(): FeedbackEntry[] {
  try {
    const raw = window.localStorage.getItem('noor_feedback_log_v1');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FeedbackEntry[]) : [];
  } catch {
    return [];
  }
}

export const HubView: React.FC<HubViewProps> = ({
  initialSection = 'dashboard',
  completedPrayers,
  bookmarks,
  onToggleBookmark,
  onNavigate,
  onAskAi,
  onOpenSettings,
  onOpenPolicy,
}) => {
  const [section, setSection] = useState<HubSection>(initialSection);

  React.useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  const [accounts, setAccounts] = useState<PublicAccountProfile[]>(() => getAllAccountsMeta());
  const [feedbackItems, setFeedbackItems] = useState<FeedbackEntry[]>(() => loadFeedbackEntries());
  const [healthStatus, setHealthStatus] = useState<string | null>(null);
  const [adminMessage, setAdminMessage] = useState<string | null>(null);

  const activeAccount = getActiveAccount();
  const prayersDone = (['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as PrayerName[]).filter(
    (p) => completedPrayers[p]
  ).length;
  const quranTracker = loadQuranTracker();
  const quizProgress = loadQuizProgress();
  const arabicProgress = loadArabicProgress();
  const savedConversations = loadSavedConversations();

  const storageSummary = useMemo(() => {
    let keys = 0;
    let bytes = 0;
    try {
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (!k || !k.startsWith('noor_')) continue;
        keys++;
        bytes += k.length + (window.localStorage.getItem(k)?.length || 0);
      }
    } catch {
      // ignore
    }
    return { keys, kb: (bytes / 1024).toFixed(1) };
  }, [section, feedbackItems]);

  const handleCheckHealth = async () => {
    setHealthStatus('Checking…');
    try {
      const start = performance.now();
      const res = await fetch('/api/health');
      const ms = Math.round(performance.now() - start);
      setHealthStatus(res.ok ? `Healthy (HTTP ${res.status} · ${ms}ms)` : `Issue (HTTP ${res.status})`);
    } catch {
      setHealthStatus('Offline or unreachable');
    }
  };

  const handleExportBackup = () => {
    const json = exportAllLocalWorkspaceData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `islamic-ai-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAdminMessage('Backup JSON downloaded.');
  };

  const handleClearTxCache = () => {
    try {
      window.localStorage.removeItem('noor_tx_cache_v1');
      setAdminMessage('Translation cache cleared.');
    } catch {
      setAdminMessage('Could not clear cache.');
    }
  };

  const handleDeleteFeedback = (id: string) => {
    const next = feedbackItems.filter((f) => f.id !== id);
    setFeedbackItems(next);
    try {
      window.localStorage.setItem('noor_feedback_log_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleToggleResolveFeedback = (id: string) => {
    const next = feedbackItems.map((f) => (f.id === id ? { ...f, resolved: !f.resolved } : f));
    setFeedbackItems(next);
    try {
      window.localStorage.setItem('noor_feedback_log_v1', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-[#8E6312] dark:text-[#E6BD58]">
          Islamic AI Hub · Knowledge &amp; Personal Workspace
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] leading-tight">
          Learn, track, and manage your journey
        </h1>
        <p className="text-sm text-[#526258] dark:text-[#A6B9AF] max-w-2xl">
          Access your personal dashboard, verified Hadith library, Hijri calendar, Quran reading tracker, Islamic quizzes, Arabic lessons, and workspace admin controls.
        </p>
      </div>

      {/* Section Navigation */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-3">
        {HUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`min-h-[40px] px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                  : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. PERSONAL DASHBOARD */}
      {section === 'dashboard' && (
        <div className="space-y-6">
          <div className="royal-emerald-card relative overflow-hidden rounded-3xl text-[#FFFDF7] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div className="royal-lattice-overlay pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
            <div className="relative space-y-1.5">
              <p className="text-xs text-[#F6DC84] font-semibold">
                Assalamu Alaikum · {formatHijriDate(new Date())}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold">
                {activeAccount ? `Welcome back, ${activeAccount.name}` : 'Your Personal Islamic Dashboard'}
              </h2>
              <p className="text-xs sm:text-sm text-[#EFE6CF]/85 max-w-xl">
                {activeAccount
                  ? `Signed in locally as ${activeAccount.email} (${activeAccount.role}). All records are private to this device.`
                  : 'Sign in or create a local profile inside Settings to personalize your dashboard, save preferences, and manage your account.'}
              </p>
            </div>
            <div className="relative flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onOpenSettings('account')}
                className="active-press gold-btn min-h-[42px] px-4 rounded-full text-xs font-semibold cursor-pointer"
              >
                {activeAccount ? 'Manage Account' : 'Sign In / Register'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('ask')}
                className="active-press emerald-outline-btn min-h-[42px] px-4 rounded-full text-xs font-semibold cursor-pointer"
              >
                Ask AI Assistant
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button type="button" onClick={() => onNavigate('prayers')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left hover:border-[#073F2C]/40 transition-colors cursor-pointer space-y-1">
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Today’s Prayers</p>
              <p className="font-mono-num text-3xl font-semibold text-[#073F2C] dark:text-[#F6DC84]">{prayersDone}/5</p>
              <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">Daily Salah log</p>
            </button>
            <button type="button" onClick={() => setSection('tracker')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left hover:border-[#073F2C]/40 transition-colors cursor-pointer space-y-1">
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Quran Completed</p>
              <p className="font-mono-num text-3xl font-semibold text-[#073F2C] dark:text-[#F6DC84]">{quranTracker.completedSurahs.length}/114</p>
              <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">Surah tracker</p>
            </button>
            <button type="button" onClick={() => onNavigate('saved')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left hover:border-[#073F2C]/40 transition-colors cursor-pointer space-y-1">
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Saved Bookmarks</p>
              <p className="font-mono-num text-3xl font-semibold text-[#8E6312] dark:text-[#E6BD58]">{bookmarks.length}</p>
              <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">Verses, Duas &amp; Hadith</p>
            </button>
            <button type="button" onClick={() => onNavigate('ask')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left hover:border-[#073F2C]/40 transition-colors cursor-pointer space-y-1">
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Saved AI Chats</p>
              <p className="font-mono-num text-3xl font-semibold text-[#073F2C] dark:text-[#F6DC84]">{savedConversations.length}</p>
              <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">History &amp; threads</p>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button type="button" onClick={() => setSection('hadith')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left space-y-2 hover:border-[#073F2C]/40 cursor-pointer">
              <ScrollText className="w-5 h-5 text-[#073F2C] dark:text-[#F6DC84]" />
              <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Authentic Hadith</h3>
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">{AUTHENTIC_HADITHS.length} verified narrations with Sahih references and AI explanation.</p>
            </button>
            <button type="button" onClick={() => setSection('quiz')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left space-y-2 hover:border-[#073F2C]/40 cursor-pointer">
              <Award className="w-5 h-5 text-[#8E6312] dark:text-[#E6BD58]" />
              <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Islamic Quizzes</h3>
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                {quizProgress.totalCorrect}/{quizProgress.totalAnswered} answered right · {quizProgress.streakDays}d streak.
              </p>
            </button>
            <button type="button" onClick={() => setSection('arabic')} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 text-left space-y-2 hover:border-[#073F2C]/40 cursor-pointer">
              <Languages className="w-5 h-5 text-[#073F2C] dark:text-[#F6DC84]" />
              <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Arabic Learning</h3>
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                {arabicProgress.masteredLetters.length}/28 letters · {arabicProgress.masteredWords.length} Quranic words mastered.
              </p>
            </button>
          </div>
        </div>
      )}

      {section === 'hadith' && (
        <HadithLibraryPanel
          bookmarks={bookmarks}
          onToggleBookmark={onToggleBookmark}
          onAskAi={onAskAi}
        />
      )}

      {section === 'hijri' && <HijriCalendarPanel />}

      {section === 'tracker' && <QuranTrackerPanel bookmarks={bookmarks} onNavigate={onNavigate} />}

      {section === 'quiz' && <IslamicQuizPanel />}

      {section === 'arabic' && <ArabicLearningPanel />}

      {/* 7. ADMIN DASHBOARD (Honest Local Workspace Controls) */}
      {section === 'admin' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#FDF8EC] dark:bg-[#262012] border border-[#E6BD58]/40 p-4 text-xs text-[#4C3A14] dark:text-[#F0DFAF]">
            <strong>Workspace Admin Console:</strong> Displays real live statistics, registered local accounts, support tickets, content catalog counts, and system health for <strong>this device’s</strong> Islamic AI Hub workspace.
          </div>

          {adminMessage && (
            <div className="rounded-xl bg-[#E6EFE9] dark:bg-[#0D3B2A] px-4 py-2.5 text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
              {adminMessage}
            </div>
          )}

          {/* Content Registry Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              ['Surahs', '114'],
              ['World Languages', WORLD_LANGUAGES.length.toLocaleString()],
              ['Countries', TOTAL_UNIQUE_COUNTRIES.toString()],
              ['Website Policies', WEBSITE_POLICIES.length.toString()],
              ['Verified Hadiths', AUTHENTIC_HADITHS.length.toString()],
              ['Arabic Letters', ARABIC_ALPHABET.length.toString()],
            ].map(([label, val]) => (
              <div key={label} className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4">
                <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">{label}</p>
                <p className="font-mono-num text-2xl font-semibold text-[#073F2C] dark:text-[#F6DC84]">{val}</p>
              </div>
            ))}
          </div>

          {/* System Health & Maintenance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
              <div className="flex items-center gap-2 text-[#073F2C] dark:text-[#F6DC84]">
                <Activity className="w-4 h-4" />
                <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">System Health &amp; Storage</h3>
              </div>
              <div className="text-xs space-y-1.5 text-[#526258] dark:text-[#A6B9AF]">
                <p>Local storage keys: <strong className="font-mono-num text-[#0F2B21] dark:text-[#F7F1E2]">{storageSummary.keys}</strong></p>
                <p>Estimated local usage: <strong className="font-mono-num text-[#0F2B21] dark:text-[#F7F1E2]">{storageSummary.kb} KB</strong></p>
                <p>Saved AI conversations: <strong className="font-mono-num text-[#0F2B21] dark:text-[#F7F1E2]">{savedConversations.length}</strong></p>
                <p>Quiz questions indexed: <strong className="font-mono-num text-[#0F2B21] dark:text-[#F7F1E2]">{ISLAMIC_QUIZ_QUESTIONS.length}</strong></p>
                {healthStatus && (
                  <p className="text-[#073F2C] dark:text-[#F6DC84] font-medium pt-1">API Status: {healthStatus}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={handleCheckHealth} className="min-h-[36px] px-3.5 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold cursor-pointer">
                  Check API Health
                </button>
                <button type="button" onClick={handleExportBackup} className="min-h-[36px] px-3.5 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer">
                  <Download className="w-3.5 h-3.5" />
                  Export Backup
                </button>
                <button type="button" onClick={handleClearTxCache} className="min-h-[36px] px-3.5 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium cursor-pointer">
                  Clear TX Cache
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
              <div className="flex items-center gap-2 text-[#073F2C] dark:text-[#F6DC84]">
                <Users className="w-4 h-4" />
                <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  Local Registered Accounts ({accounts.length})
                </h3>
              </div>
              {accounts.length === 0 ? (
                <div className="text-xs text-[#526258] dark:text-[#A6B9AF] space-y-2">
                  <p>No local accounts created yet on this device.</p>
                  <button type="button" onClick={() => onOpenSettings('account')} className="text-[#073F2C] dark:text-[#F6DC84] font-semibold hover:underline cursor-pointer">
                    Create your first admin account →
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {accounts.map((acct) => (
                    <div key={acct.id} className="rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/18 dark:border-[#E6BD58]/16 p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                          {acct.name} ({acct.role})
                        </p>
                        <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF] truncate">{acct.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAccounts(toggleLocalAccountRole(acct.id))}
                        className="min-h-[30px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[11px] font-medium cursor-pointer shrink-0"
                      >
                        Switch Role
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Support / Feedback Queue */}
          <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[#073F2C] dark:text-[#F6DC84]">
                <MessageCircle className="w-4 h-4" />
                <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  Feedback &amp; Support Tickets ({feedbackItems.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onOpenPolicy('contact-us')}
                className="text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84] hover:underline cursor-pointer"
              >
                Open Help &amp; Contact Form
              </button>
            </div>
            {feedbackItems.length === 0 ? (
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                No local feedback or problem reports submitted yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {feedbackItems.map((item) => (
                  <div key={item.id} className="rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/18 dark:border-[#E6BD58]/16 p-3.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                        {item.topic} {item.name ? `· ${item.name}` : ''}
                      </p>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${item.resolved ? 'bg-[#E6EFE9] text-[#073F2C]' : 'bg-[#FDF8EC] text-[#8E6312]'}`}>
                        {item.resolved ? 'Resolved' : 'Open'}
                      </span>
                    </div>
                    <p className="text-xs text-[#234135] dark:text-[#E5DEC9]">{item.message}</p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleResolveFeedback(item.id)}
                        className="min-h-[28px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {item.resolved ? 'Reopen' : 'Mark Resolved'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteFeedback(item.id)}
                        className="min-h-[28px] px-2.5 rounded-lg text-[11px] text-[#B91C1C] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
