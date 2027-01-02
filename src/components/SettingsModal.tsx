import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  Compass,
  Download,
  FileText,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Moon,
  Palette,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  User,
  UserCog,
  X,
} from 'lucide-react';
import { useLanguage, WORLD_LANGUAGES } from '../lib/i18n';
import {
  AsrJuristic,
  AzanPreferences,
  CalculationMethodId,
  PrayerName,
  PrayerPreferences,
  PrayerTimesResult,
  ReminderPreferences,
  ViewTab,
} from '../types';
import { CALCULATION_METHODS, formatTime } from '../lib/prayerTimes';
import { TOTAL_UNIQUE_COUNTRIES } from '../data/locationsData';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendNoorNotification,
} from '../lib/notifications';
import {
  applyAccessibilityPrefs,
  changeLocalAccountPassword,
  deleteLocalAccountById,
  exportAllLocalWorkspaceData,
  getActiveAccount,
  loadAccessibilityPrefs,
  loginLocalAccount,
  logoutLocalAccount,
  registerLocalAccount,
  saveAccessibilityPrefs,
  updateLocalAccountProfile,
  wipeAllLocalWorkspaceData,
  type AccessibilityPrefs,
  type FontScale,
  type PublicAccountProfile,
} from '../lib/appSettings';
import { AzanSettingsPanel } from './AzanSettingsPanel';
import { LocationPicker } from './LocationPicker';
import { PWAInstallButton } from './PWAInstallButton';

export type SettingsSectionId =
  | 'account'
  | 'language'
  | 'appearance'
  | 'notifications'
  | 'location'
  | 'privacy'
  | 'accessibility'
  | 'support'
  | 'about'
  | 'legal'
  | 'manage';

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

const SETTINGS_SECTIONS: Array<{
  id: SettingsSectionId;
  num: string;
  label: string;
  desc: string;
  icon: typeof User;
}> = [
  { id: 'account', num: '01', label: 'Account Settings', desc: 'Profile, name, email & password', icon: User },
  { id: 'language', num: '02', label: 'Language Settings', desc: 'Urdu, English, Arabic & 4,000 languages', icon: Globe },
  { id: 'appearance', num: '03', label: 'Appearance Settings', desc: 'Dark mode, light mode & font size', icon: Palette },
  { id: 'notifications', num: '04', label: 'Notifications', desc: 'Alerts, daily Dua reminder & Azan', icon: Bell },
  { id: 'location', num: '05', label: 'Prayer & Location', desc: 'All 251 countries, method & adjustments', icon: MapPin },
  { id: 'privacy', num: '06', label: 'Privacy & Security', desc: 'Privacy controls & local data protection', icon: Lock },
  { id: 'accessibility', num: '07', label: 'Accessibility', desc: 'Text size, contrast & screen reader', icon: Accessibility },
  { id: 'support', num: '08', label: 'Help & Support', desc: 'FAQs, contact support & report issue', icon: HelpCircle },
  { id: 'about', num: '09', label: 'About Islamic AI Hub', desc: 'Version, mission & source integrity', icon: Info },
  { id: 'legal', num: '10', label: 'Legal Information', desc: 'Privacy Policy, Terms & all 20 policies', icon: FileText },
  { id: 'manage', num: '11', label: 'Account Management', desc: 'Export data, log out & delete account', icon: UserCog },
];

const HELP_FAQS: Array<{ q: string; a: string }> = [
  {
    q: 'Are prayer times accurate for my country?',
    a: 'Yes. Choose from all 251 countries and territories (or use GPS), pick your preferred calculation method (MWL, ISNA, Umm al-Qura, Egypt, Karachi), and adjust any time manually to match your local masjid.',
  },
  {
    q: 'How does the 4,000-language translation work?',
    a: 'Pick any of the 4,000 living ISO 639 languages inside the Language Picker. Core navigation is built in for major languages, and Duas, reflections, and Ask AI translate live into your selected language.',
  },
  {
    q: 'Where are my account, chats, and bookmarks stored?',
    a: 'To protect your privacy, your local profile (salted SHA-256 password hash), saved AI chats, prayer logs, Quran tracker, and bookmarks are stored directly on this device. You can export or delete everything anytime.',
  },
  {
    q: 'How does Islamic AI Hub handle religious sources?',
    a: 'We separate verified Quran verses, authenticated Hadith references (Sahih al-Bukhari, Sahih Muslim, At-Tirmidhi, An-Nawawi), scholarly context, and AI-generated explanations so you always know what is scripture vs. reflection.',
  },
];

function toTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

interface SectionHeaderProps {
  num: string;
  icon: typeof User;
  title: string;
  subtitle: string;
}

const SectionHeader: React.FC<SectionHeaderProps> = ({ num, icon: Icon, title, subtitle }) => (
  <div className="flex items-start gap-3">
    <div className="shrink-0 w-9 h-9 rounded-xl bg-[#E6EFE9] dark:bg-[#0D3B2A] text-[#073F2C] dark:text-[#F6DC84] flex items-center justify-center relative">
      <Icon className="w-4 h-4" />
    </div>
    <div className="min-w-0">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-[#8E6312] dark:text-[#E6BD58]">
        Section {num}
      </p>
      <h3 className="font-display text-2xl font-semibold leading-tight text-[#0F2B21] dark:text-[#F7F1E2]">
        {title}
      </h3>
      <p className="text-xs text-[#526258] dark:text-[#A6B9AF] mt-0.5">{subtitle}</p>
    </div>
  </div>
);

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  initialSection?: SettingsSectionId;
  preferences: PrayerPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<PrayerPreferences>>;
  reminderPrefs: ReminderPreferences;
  setReminderPrefs: React.Dispatch<React.SetStateAction<ReminderPreferences>>;
  prayerTimes: PrayerTimesResult;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  bookmarkCount: number;
  onNavigate: (tab: ViewTab) => void;
  onOpenPolicy: (policyId?: string) => void;
  onTestAzan: (prayerName?: PrayerName) => void;
  onOpenLanguagePicker?: () => void;
  onLocalDataCleared?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  initialSection = 'account',
  preferences,
  setPreferences,
  reminderPrefs,
  setReminderPrefs,
  prayerTimes,
  theme,
  onToggleTheme,
  bookmarkCount,
  onNavigate,
  onOpenPolicy,
  onTestAzan,
  onOpenLanguagePicker,
  onLocalDataCleared,
}) => {
  const { language, setLanguageByCode } = useLanguage();
  const [section, setSection] = useState<SettingsSectionId>(initialSection);
  const [jumpMenuOpen, setJumpMenuOpen] = useState(false);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState(() => getNotificationPermission());
  const [a11y, setA11y] = useState<AccessibilityPrefs>(() => loadAccessibilityPrefs());

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Partial<Record<SettingsSectionId, HTMLElement | null>>>({});

  // Local account auth state
  const [activeAccount, setActiveAccount] = useState<PublicAccountProfile | null>(() => getActiveAccount());
  const [authTab, setAuthTab] = useState<'login' | 'register'>('register');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [editName, setEditName] = useState(activeAccount?.name || '');
  const [editEmail, setEditEmail] = useState(activeAccount?.email || '');
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Support / report form
  const [supportTopic, setSupportTopic] = useState('General Support');
  const [supportText, setSupportText] = useState('');
  const [supportMsg, setSupportMsg] = useState<string | null>(null);

  // Delete confirmation
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [manageMsg, setManageMsg] = useState<string | null>(null);

  const scrollToSection = useCallback((id: SettingsSectionId, behavior: ScrollBehavior = 'smooth') => {
    setSection(id);
    setJumpMenuOpen(false);
    const el = sectionRefs.current[id];
    const container = scrollContainerRef.current;
    if (el && container) {
      const top = Math.max(0, el.offsetTop - 16);
      container.scrollTo({ top, behavior });
    }
  }, []);

  useEffect(() => {
    if (!open) {
      setJumpMenuOpen(false);
      return;
    }
    setSection(initialSection);
    const raf = requestAnimationFrame(() => {
      scrollToSection(initialSection, 'auto');
    });
    return () => cancelAnimationFrame(raf);
  }, [open, initialSection, scrollToSection]);

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const scrollPos = container.scrollTop + 72;
    let activeId: SettingsSectionId = 'account';
    for (const s of SETTINGS_SECTIONS) {
      const el = sectionRefs.current[s.id];
      if (el && el.offsetTop <= scrollPos) {
        activeId = s.id;
      }
    }
    setSection((prev) => (prev === activeId ? prev : activeId));
  };

  const storageInfo = useMemo(() => {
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
  }, [open, manageMsg, supportMsg, authMsg]);

  if (!open) return null;

  const activeMeta = SETTINGS_SECTIONS.find((s) => s.id === section) || SETTINGS_SECTIONS[0];
  const ActiveMetaIcon = activeMeta.icon;

  const updateA11y = (patch: Partial<AccessibilityPrefs>) => {
    const next = { ...a11y, ...patch };
    setA11y(next);
    saveAccessibilityPrefs(next);
    applyAccessibilityPrefs(next);
  };

  const ensurePermission = async (): Promise<boolean> => {
    const state = await requestNotificationPermission();
    setPermissionState(state);
    if (state === 'granted') {
      setNotifFeedback(null);
      return true;
    }
    if (state === 'denied') setNotifFeedback('Notifications are blocked in your browser settings.');
    else if (state === 'unsupported') setNotifFeedback('This browser does not support notifications.');
    else setNotifFeedback('Please allow notifications when prompted.');
    return false;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await registerLocalAccount({ name: authName, email: authEmail, password: authPassword });
    if (res.ok) {
      setActiveAccount(res.profile);
      setEditName(res.profile.name);
      setEditEmail(res.profile.email);
      setAuthPassword('');
      setAuthMsg({ ok: true, text: `Welcome, ${res.profile.name}! Your local account is ready.` });
    } else {
      setAuthMsg({ ok: false, text: res.error });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await loginLocalAccount({ email: authEmail, password: authPassword });
    if (res.ok) {
      setActiveAccount(res.profile);
      setEditName(res.profile.name);
      setEditEmail(res.profile.email);
      setAuthPassword('');
      setAuthMsg({ ok: true, text: `Signed in as ${res.profile.name}.` });
    } else {
      setAuthMsg({ ok: false, text: res.error });
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateLocalAccountProfile({ name: editName, email: editEmail });
    if (res.ok) {
      setActiveAccount(res.profile);
      setAuthMsg({ ok: true, text: 'Profile updated.' });
    } else {
      setAuthMsg({ ok: false, text: res.error });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await changeLocalAccountPassword({ currentPassword: curPw, newPassword: newPw });
    if (res.ok) {
      setCurPw('');
      setNewPw('');
      setPwMsg({ ok: true, text: 'Password updated securely.' });
    } else {
      setPwMsg({ ok: false, text: res.error });
    }
  };

  const handleLogout = () => {
    logoutLocalAccount();
    setActiveAccount(null);
    setAuthMsg({ ok: true, text: 'Signed out cleanly.' });
    setManageMsg('Signed out cleanly.');
  };

  const handleExportData = () => {
    const json = exportAllLocalWorkspaceData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `islamic-ai-hub-data-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setManageMsg('Downloaded your complete local data backup (JSON).');
  };

  const handleDeleteAccountOnly = () => {
    if (!activeAccount) return;
    deleteLocalAccountById(activeAccount.id);
    setActiveAccount(null);
    setManageMsg('Local account removed. Worship bookmarks and prayer logs remain intact.');
  };

  const handleDeleteAllData = async () => {
    await wipeAllLocalWorkspaceData();
    setActiveAccount(null);
    setConfirmDelete(false);
    setManageMsg('All local data, accounts, saved chats, and offline audio caches have been deleted.');
    onLocalDataCleared?.();
  };

  const handleSubmitSupport = (e: React.FormEvent) => {
    e.preventDefault();
    if (supportText.trim().length < 5) {
      setSupportMsg('Please enter at least a short description of your question or issue.');
      return;
    }
    try {
      const raw = window.localStorage.getItem('noor_feedback_log_v1');
      const existing = raw ? JSON.parse(raw) : [];
      const next = [
        {
          id: `fb-${Date.now()}`,
          name: activeAccount?.name || 'Guest',
          topic: supportTopic,
          message: supportText.trim(),
          createdAt: new Date().toISOString(),
        },
        ...(Array.isArray(existing) ? existing : []),
      ];
      window.localStorage.setItem('noor_feedback_log_v1', JSON.stringify(next));
      setSupportText('');
      setSupportMsg('Saved locally in Support & Admin tickets! You can also review or manage it in Hub → Admin.');
    } catch {
      setSupportMsg('Could not save report on this browser.');
    }
  };

  const handleShiftAll = (delta: number) => {
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      for (const name of PRAYER_ORDER) {
        const cur = nextManual[name];
        if (cur && /^\d{1,2}:\d{2}$/.test(cur)) {
          const [h, m] = cur.split(':').map(Number);
          const total = (h * 60 + m + delta + 1440) % 1440;
          nextManual[name] = `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(
            total % 60
          ).padStart(2, '0')}`;
        } else {
          nextOffsets[name] = (nextOffsets[name] ?? 0) + delta;
        }
      }
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const handleManualTime = (name: PrayerName, value: string) => {
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      if (!value) delete nextManual[name];
      else nextManual[name] = value;
      return { ...prev, manualTimes: nextManual };
    });
  };

  const handleAzanChange = (nextAzan: AzanPreferences) => {
    setPreferences((prev) => ({ ...prev, azan: nextAzan }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Islamic AI Hub settings"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-5xl h-[92dvh] sm:h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/30 dark:border-[#E6BD58]/28 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Royal Emerald Header */}
        <div className="royal-header relative flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#E8BF55]/60 shrink-0">
          <div className="royal-lattice-overlay pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
          <div className="relative flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to previous page"
              title="Back"
              className="royal-back-btn w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 sm:w-[18px] sm:h-[18px]" strokeWidth={2.2} />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#F6DC84] truncate">
                Islamic AI Hub · Settings Center
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#FFFDF7] leading-tight">
                Settings
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="relative gold-icon-ring min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mobile Vertical Quick-Jump Accordion (replaces horizontal pill scroller) */}
        <div className="md:hidden bg-[#FFFDF7] dark:bg-[#09241B] border-b border-[#C9962F]/22 dark:border-[#E6BD58]/18 shrink-0">
          <button
            type="button"
            onClick={() => setJumpMenuOpen((v) => !v)}
            aria-expanded={jumpMenuOpen}
            className="w-full px-5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-6 h-6 rounded-lg bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] flex items-center justify-center shrink-0">
                <ActiveMetaIcon className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                  {activeMeta.num}. {activeMeta.label}
                </p>
                <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
                  Scroll down for all {SETTINGS_SECTIONS.length} sections or tap to jump
                </p>
              </div>
            </div>
            {jumpMenuOpen ? (
              <ChevronUp className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] shrink-0" />
            )}
          </button>

          {jumpMenuOpen && (
            <nav
              aria-label="Jump to settings section"
              className="max-h-[45vh] overflow-y-auto px-3 pb-3 pt-1 space-y-1 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16"
            >
              {SETTINGS_SECTIONS.map((s) => {
                const Icon = s.icon;
                const active = section === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => scrollToSection(s.id)}
                    className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                        : 'text-[#234135] dark:text-[#E5DEC9] hover:bg-[#E6EFE9] dark:hover:bg-[#0F3125]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">
                        {s.num}. {s.label}
                      </p>
                      <p
                        className={`text-[10px] truncate ${
                          active ? 'text-white/80 dark:text-[#041710]/75' : 'text-[#526258] dark:text-[#A6B9AF]'
                        }`}
                      >
                        {s.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </nav>
          )}
        </div>

        {/* Body: Vertical Sidebar (desktop) + All Sections Stacked Top-to-Bottom */}
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <aside className="hidden md:flex flex-col w-64 shrink-0 bg-[#FAF4E6]/90 dark:bg-[#061D15]/90 border-r border-[#C9962F]/22 dark:border-[#E6BD58]/18 p-3 gap-1 overflow-y-auto">
            {SETTINGS_SECTIONS.map((s) => {
              const Icon = s.icon;
              const active = section === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => scrollToSection(s.id)}
                  className={`w-full min-h-[42px] px-3.5 py-2 rounded-xl text-left flex items-center gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                      : 'text-[#234135] dark:text-[#E5DEC9] hover:bg-[#E6EFE9] dark:hover:bg-[#0F3125]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-semibold truncate">
                    {s.num}. {s.label}
                  </span>
                </button>
              );
            })}
          </aside>

          <div
            ref={scrollContainerRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-10 relative scroll-smooth"
          >
            {/* 01. ACCOUNT SETTINGS */}
            <section
              id="settings-account"
              ref={(el) => {
                sectionRefs.current.account = el;
              }}
              className="space-y-4 scroll-mt-4"
            >
              <SectionHeader
                num="01"
                icon={User}
                title="Account Settings"
                subtitle="Create or manage your personal profile securely on this device (passwords are salted & hashed with SHA-256)."
              />
              {authMsg && (
                <div
                  className={`rounded-xl px-4 py-2.5 text-xs font-medium ${
                    authMsg.ok
                      ? 'bg-[#E6EFE9] text-[#073F2C] dark:bg-[#0D3B2A] dark:text-[#F6DC84]'
                      : 'bg-[#FEF2F2] text-[#991B1B]'
                  }`}
                >
                  {authMsg.text}
                </div>
              )}

              {!activeAccount ? (
                <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthTab('register')}
                      className={`min-h-[36px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                        authTab === 'register'
                          ? 'bg-[#073F2C] text-white'
                          : 'bg-[#F8F2E4] dark:bg-[#041710] text-[#234135] dark:text-[#E5DEC9]'
                      }`}
                    >
                      Create Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthTab('login')}
                      className={`min-h-[36px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
                        authTab === 'login'
                          ? 'bg-[#073F2C] text-white'
                          : 'bg-[#F8F2E4] dark:bg-[#041710] text-[#234135] dark:text-[#E5DEC9]'
                      }`}
                    >
                      Sign In
                    </button>
                  </div>
                  <form onSubmit={authTab === 'register' ? handleRegister : handleLogin} className="space-y-3">
                    {authTab === 'register' && (
                      <label className="block space-y-1">
                        <span className="text-xs font-medium">Full Name</span>
                        <input
                          type="text"
                          required
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          placeholder="Your name"
                          className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                        />
                      </label>
                    )}
                    <label className="block space-y-1">
                      <span className="text-xs font-medium">Email Address</span>
                      <input
                        type="email"
                        required
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-medium">Password (min 6 characters)</span>
                      <input
                        type="password"
                        required
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                      />
                    </label>
                    <button
                      type="submit"
                      className="min-h-[42px] px-5 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold cursor-pointer"
                    >
                      {authTab === 'register' ? 'Create Local Account' : 'Sign In'}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-4">
                  <form
                    onSubmit={handleSaveProfile}
                    className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-11 h-11 rounded-full bg-[#073F2C] text-white flex items-center justify-center font-display text-xl font-semibold shrink-0">
                          {activeAccount.name.charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate">{activeAccount.name}</p>
                          <p className="text-xs text-[#8E6312] dark:text-[#E6BD58] capitalize truncate">
                            {activeAccount.role} · Local Device Account
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Log out
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <label className="space-y-1">
                        <span className="text-xs font-medium">Name</span>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-medium">Email</span>
                        <input
                          type="email"
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 rounded-xl bg-[#073F2C] text-white text-xs font-semibold cursor-pointer"
                    >
                      Save Profile
                    </button>
                  </form>

                  <form
                    onSubmit={handleChangePassword}
                    className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3"
                  >
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" />
                      <h4 className="text-sm font-semibold">Change Password</h4>
                    </div>
                    {pwMsg && (
                      <p className={`text-xs ${pwMsg.ok ? 'text-[#073F2C] dark:text-[#F6DC84]' : 'text-[#B91C1C]'}`}>
                        {pwMsg.text}
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="password"
                        value={curPw}
                        onChange={(e) => setCurPw(e.target.value)}
                        placeholder="Current password"
                        className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                      />
                      <input
                        type="password"
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="New password (min 6)"
                        className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm"
                      />
                    </div>
                    <button
                      type="submit"
                      className="min-h-[38px] px-4 rounded-xl border border-[#C9962F]/35 dark:border-[#E6BD58]/28 text-xs font-semibold cursor-pointer"
                    >
                      Update Password
                    </button>
                  </form>
                </div>
              )}
            </section>

            {/* 02. LANGUAGE SETTINGS */}
            <section
              id="settings-language"
              ref={(el) => {
                sectionRefs.current.language = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="02"
                icon={Globe}
                title="Language Settings"
                subtitle={`Choose from ${WORLD_LANGUAGES.length.toLocaleString()} living world languages for Duas, reflections, and AI translation.`}
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
                <p className="text-xs">
                  Current language: <strong>{language.flag} {language.nativeName} ({language.name})</strong>
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ['en', '🇬🇧 English'],
                    ['ur', '🇵🇰 اردو (Urdu)'],
                    ['ar', '🇸🇦 العربية (Arabic)'],
                    ['ps', '🇦🇫 پښتو (Pashto)'],
                    ['tr', '🇹🇷 Türkçe'],
                    ['id', '🇮🇩 Bahasa Indonesia'],
                    ['bn', '🇧🇩 বাংলা'],
                  ].map(([code, label]) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLanguageByCode(code)}
                      className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                        language.code === code
                          ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                          : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {onOpenLanguagePicker && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLanguagePicker();
                    }}
                    className="min-h-[42px] px-5 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Globe className="w-4 h-4" />
                    Browse All {WORLD_LANGUAGES.length.toLocaleString()} Languages
                  </button>
                )}
              </div>
            </section>

            {/* 03. APPEARANCE SETTINGS */}
            <section
              id="settings-appearance"
              ref={(el) => {
                sectionRefs.current.appearance = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="03"
                icon={Palette}
                title="Appearance Settings"
                subtitle="Switch between serene light and dark themes and adjust global reading font size."
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">Color Theme</p>
                    <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                      Currently using {theme === 'light' ? 'Light' : 'Dark'} mode
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleTheme}
                    className="min-h-[40px] px-4 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    Switch to {theme === 'light' ? 'Dark' : 'Light'}
                  </button>
                </div>
                <div className="space-y-2 pt-3 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
                  <p className="text-sm font-semibold">Global Font Size</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {([
                      ['sm', 'Small'],
                      ['md', 'Normal'],
                      ['lg', 'Large'],
                      ['xl', 'Extra Large'],
                    ] as Array<[FontScale, string]>).map(([scale, label]) => (
                      <button
                        key={scale}
                        type="button"
                        onClick={() => updateA11y({ fontScale: scale })}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                          a11y.fontScale === scale
                            ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                            : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 04. NOTIFICATIONS & REMINDERS */}
            <section
              id="settings-notifications"
              ref={(el) => {
                sectionRefs.current.notifications = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="04"
                icon={Bell}
                title="Notifications"
                subtitle="Manage prayer notifications, daily Dua reminders, offline install, and Azan alerts."
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-[#073F2C] dark:text-[#F6DC84]">
                    <Smartphone className="w-4 h-4" />
                    <h4 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                      Install App &amp; Reminders
                    </h4>
                  </div>
                  <PWAInstallButton />
                </div>
                <div className="space-y-3 pt-2 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">Prayer Time Notifications</p>
                      <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
                        Receive a native alert when each enabled prayer arrives.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={reminderPrefs.prayerNotifications}
                      onClick={async () => {
                        if (reminderPrefs.prayerNotifications) {
                          setReminderPrefs((p) => ({ ...p, prayerNotifications: false }));
                        } else if (await ensurePermission()) {
                          setReminderPrefs((p) => ({ ...p, prayerNotifications: true }));
                          setNotifFeedback('Prayer reminders enabled.');
                        }
                      }}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer shrink-0 ${
                        reminderPrefs.prayerNotifications
                          ? 'bg-[#073F2C] text-white border-transparent'
                          : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                      }`}
                    >
                      {reminderPrefs.prayerNotifications ? (
                        <Bell className="w-3.5 h-3.5" />
                      ) : (
                        <BellOff className="w-3.5 h-3.5" />
                      )}
                      {reminderPrefs.prayerNotifications ? 'On' : 'Off'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold">Daily Dua Reminder</p>
                      <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
                        One daily supplication at your chosen time.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={reminderPrefs.dailyDuaTime}
                        onChange={(e) => {
                          if (/^\d{2}:\d{2}$/.test(e.target.value)) {
                            setReminderPrefs((p) => ({ ...p, dailyDuaTime: e.target.value }));
                          }
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 font-mono-num text-xs"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (reminderPrefs.dailyDuaReminder) {
                            setReminderPrefs((p) => ({ ...p, dailyDuaReminder: false }));
                          } else if (await ensurePermission()) {
                            setReminderPrefs((p) => ({ ...p, dailyDuaReminder: true }));
                            setNotifFeedback(`Daily Dua reminder set for ${reminderPrefs.dailyDuaTime}.`);
                          }
                        }}
                        className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer ${
                          reminderPrefs.dailyDuaReminder
                            ? 'bg-[#073F2C] text-white border-transparent'
                            : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                        }`}
                      >
                        {reminderPrefs.dailyDuaReminder ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={async () => {
                        if (!(await ensurePermission())) return;
                        const sent = await sendNoorNotification({
                          title: 'Islamic AI Hub — Daily Dua Reminder',
                          body: 'Bismillah: "O Allah, grant us beneficial knowledge and peaceful hearts."',
                          tag: 'noor-test-reminder',
                          url: '/?tab=duas',
                        });
                        setNotifFeedback(
                          sent ? 'Test notification sent.' : 'Could not display notification in this window.'
                        );
                      }}
                      className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium cursor-pointer"
                    >
                      Send test notification
                    </button>
                    {(notifFeedback || permissionState === 'denied') && (
                      <p className="text-[11px] text-[#073F2C] dark:text-[#F6DC84]">
                        {notifFeedback || 'Notifications blocked in browser settings.'}
                      </p>
                    )}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3">
                <h4 className="text-sm font-semibold">Azan Alert &amp; Voice</h4>
                <AzanSettingsPanel
                  azan={preferences.azan}
                  onChange={handleAzanChange}
                  onTestAlert={() => {
                    onClose();
                    onTestAzan('Dhuhr');
                  }}
                />
              </div>
            </section>

            {/* 05. PRAYER & LOCATION */}
            <section
              id="settings-location"
              ref={(el) => {
                sectionRefs.current.location = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="05"
                icon={MapPin}
                title="Prayer & Location"
                subtitle={`Select from all ${TOTAL_UNIQUE_COUNTRIES} countries and territories, calculation method, and manual time offsets.`}
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
                <h4 className="text-sm font-semibold">
                  Location Across All {TOTAL_UNIQUE_COUNTRIES} Countries &amp; Territories
                </h4>
                <LocationPicker
                  selected={preferences.location}
                  onSelect={(city) =>
                    setPreferences((prev) => ({
                      ...prev,
                      location: city,
                      method: city.country === 'Pakistan' ? 'KARACHI' : prev.method,
                      asrJuristic: city.country === 'Pakistan' ? 'HANAFI' : prev.asrJuristic,
                      manualTimes:
                        city.id === 'islamabad' || city.name.toLowerCase().includes('islamabad')
                          ? { ...(prev.manualTimes || {}), Dhuhr: '13:00', Asr: '15:30', Maghrib: '17:15' }
                          : prev.manualTimes,
                    }))
                  }
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
                      Calculation Method
                    </span>
                    <select
                      value={preferences.method}
                      onChange={(e) =>
                        setPreferences((p) => ({ ...p, method: e.target.value as CalculationMethodId }))
                      }
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs"
                    >
                      {Object.values(CALCULATION_METHODS).map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div className="space-y-1">
                    <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF] block">
                      Asr School
                    </span>
                    <div className="flex gap-2">
                      {(['STANDARD', 'HANAFI'] as AsrJuristic[]).map((j) => (
                        <button
                          key={j}
                          type="button"
                          onClick={() => setPreferences((p) => ({ ...p, asrJuristic: j }))}
                          className={`flex-1 min-h-[40px] rounded-xl text-xs font-semibold border cursor-pointer ${
                            preferences.asrJuristic === j
                              ? 'bg-[#073F2C] text-white border-transparent'
                              : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                          }`}
                        >
                          {j === 'STANDARD' ? 'Standard' : 'Hanafi'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold">Adjust Prayer Times</h4>
                  <button
                    type="button"
                    onClick={() => setPreferences((p) => ({ ...p, manualTimes: {}, timeOffsets: {} }))}
                    className="text-xs inline-flex items-center gap-1 cursor-pointer text-[#073F2C] dark:text-[#F6DC84]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Reset
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[-30, -15, 15, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleShiftAll(d)}
                      className="min-h-[30px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num cursor-pointer"
                    >
                      {d > 0 ? `+${d}m` : `${d}m`}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PRAYER_ORDER.map((name) => (
                    <label
                      key={name}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/18 dark:border-[#E6BD58]/16"
                    >
                      <span className="text-xs font-semibold">
                        {name} · {formatTime(prayerTimes[name])}
                      </span>
                      <input
                        type="time"
                        value={preferences.manualTimes?.[name] ?? toTimeInputValue(prayerTimes[name])}
                        onChange={(e) => handleManualTime(name, e.target.value)}
                        className="min-h-[34px] px-2 rounded-lg bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 font-mono-num text-xs"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </section>

            {/* 06. PRIVACY & SECURITY */}
            <section
              id="settings-privacy"
              ref={(el) => {
                sectionRefs.current.privacy = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="06"
                icon={Lock}
                title="Privacy & Security"
                subtitle="No advertising trackers. Your worship history and local profile remain under your control on this device."
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3 text-xs">
                <p>
                  Local records stored:{' '}
                  <strong className="font-mono-num">
                    {storageInfo.keys} keys ({storageInfo.kb} KB)
                  </strong>
                </p>
                <p>
                  Saved bookmarks: <strong className="font-mono-num">{bookmarkCount}</strong>
                </p>
                <p>
                  Password protection: <strong>Salted SHA-256 hashing via Web Crypto API</strong>
                </p>
                <p>
                  Cloud tracking / ad cookies: <strong>None</strong>
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleExportData}
                    className="min-h-[38px] px-4 rounded-xl bg-[#073F2C] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export My Data (JSON)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPolicy('privacy-policy');
                    }}
                    className="min-h-[38px] px-4 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium cursor-pointer"
                  >
                    Read Privacy Policy
                  </button>
                </div>
              </div>
            </section>

            {/* 07. ACCESSIBILITY */}
            <section
              id="settings-accessibility"
              ref={(el) => {
                sectionRefs.current.accessibility = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="07"
                icon={Accessibility}
                title="Accessibility"
                subtitle="Customize text size, contrast, reading spacing, motion, and screen reader support."
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
                <div className="space-y-2">
                  <p className="text-xs font-semibold">Text Size</p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['sm', 'md', 'lg', 'xl'] as FontScale[]).map((sc) => (
                      <button
                        key={sc}
                        type="button"
                        onClick={() => updateA11y({ fontScale: sc })}
                        className={`min-h-[38px] rounded-xl text-xs font-semibold border cursor-pointer ${
                          a11y.fontScale === sc
                            ? 'bg-[#073F2C] text-white border-transparent'
                            : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                        }`}
                      >
                        {sc === 'sm' ? 'Small' : sc === 'md' ? 'Normal' : sc === 'lg' ? 'Large' : 'XL'}
                      </button>
                    ))}
                  </div>
                </div>
                {([
                  [
                    'highContrast',
                    'High Contrast Mode',
                    'Stronger text and border contrast for bright or low-vision reading.',
                  ],
                  [
                    'readingComfort',
                    'Relaxed Reading Spacing',
                    'Increases line height and gentle letter spacing across articles.',
                  ],
                  [
                    'reduceMotion',
                    'Reduce Motion',
                    'Minimizes UI transitions and animations for comfort.',
                  ],
                  [
                    'screenReaderAnnouncements',
                    'Screen Reader Hints',
                    'Enables aria-live status announcements where supported.',
                  ],
                ] as const).map(([key, title, desc]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 pt-2 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16"
                  >
                    <div>
                      <p className="text-xs font-semibold">{title}</p>
                      <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">{desc}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={a11y[key]}
                      onClick={() => updateA11y({ [key]: !a11y[key] })}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer shrink-0 ${
                        a11y[key]
                          ? 'bg-[#073F2C] text-white'
                          : 'bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                      }`}
                    >
                      {a11y[key] ? 'On' : 'Off'}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* 08. HELP & SUPPORT */}
            <section
              id="settings-support"
              ref={(el) => {
                sectionRefs.current.support = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="08"
                icon={HelpCircle}
                title="Help & Support"
                subtitle="Quick answers, contact support, and problem reporting."
              />
              <div className="space-y-2">
                {HELP_FAQS.map((item) => (
                  <details
                    key={item.q}
                    className="rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4"
                  >
                    <summary className="text-xs font-semibold cursor-pointer">{item.q}</summary>
                    <p className="text-xs text-[#526258] dark:text-[#A6B9AF] mt-2 leading-relaxed">
                      {item.a}
                    </p>
                  </details>
                ))}
              </div>
              <form
                onSubmit={handleSubmitSupport}
                className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3"
              >
                <h4 className="text-sm font-semibold">Contact Support / Report a Problem</h4>
                {supportMsg && (
                  <p className="text-xs text-[#073F2C] dark:text-[#F6DC84]">{supportMsg}</p>
                )}
                <select
                  value={supportTopic}
                  onChange={(e) => setSupportTopic(e.target.value)}
                  className="w-full min-h-[38px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs"
                >
                  <option>General Support</option>
                  <option>Report a Bug / Audio Issue</option>
                  <option>Quran / Hadith Reference Question</option>
                  <option>Language / Country Request</option>
                </select>
                <textarea
                  rows={3}
                  value={supportText}
                  onChange={(e) => setSupportText(e.target.value)}
                  placeholder="Describe how we can help…"
                  className="w-full p-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl bg-[#073F2C] text-white text-xs font-semibold cursor-pointer"
                >
                  Save Support Ticket
                </button>
              </form>
            </section>

            {/* 09. ABOUT ISLAMIC AI HUB */}
            <section
              id="settings-about"
              ref={(el) => {
                sectionRefs.current.about = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="09"
                icon={Info}
                title="About Islamic AI Hub"
                subtitle="Platform version, mission, founder stewardship, and religious source integrity."
              />
              <div className="royal-emerald-card relative overflow-hidden rounded-2xl text-[#FFFDF7] p-6 space-y-2">
                <div className="royal-lattice-overlay pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
                <div className="relative space-y-2">
                  <p className="text-xs text-[#F6DC84] font-semibold">Version 2.5.0</p>
                  <h4 className="font-display text-3xl font-semibold">Islamic AI Hub</h4>
                  <p className="text-xs text-[#EFE6CF]/90 leading-relaxed">
                    A calm, respectful, offline-capable Islamic AI companion uniting the Noble Quran (114 Surahs
                    with tilawat), authentic Hadith references, prayer times across all {TOTAL_UNIQUE_COUNTRIES}{' '}
                    countries and territories, {WORLD_LANGUAGES.length.toLocaleString()} world languages, Hijri
                    calendar, daily duas, digital tasbih, Arabic learning, quizzes, Bayanat, and Naat.
                  </p>
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-2 text-xs text-[#526258] dark:text-[#A6B9AF]">
                <p className="font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Founder &amp; Stewardship</p>
                <p>
                  Created by the Islamic AI Hub team to provide accessible, ad-free, source-transparent Islamic
                  learning and daily worship tools for Muslims worldwide.
                </p>
                <p className="pt-2 font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Source Integrity</p>
                <p>
                  Islamic AI Hub clearly distinguishes Quranic text, verified Hadith references, classical
                  scholarly commentary, and AI-generated explanations. For personal rulings (fiqh/fatwa), always
                  consult a qualified scholar.
                </p>
              </div>
            </section>

            {/* 10. LEGAL INFORMATION */}
            <section
              id="settings-legal"
              ref={(el) => {
                sectionRefs.current.legal = el;
              }}
              className="space-y-4 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="10"
                icon={FileText}
                title="Legal Information"
                subtitle="Privacy Policy, Terms & Conditions, Disclaimers, and all 20 website policies."
              />
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" />
                  <h4 className="text-sm font-semibold">Core Legal Policies</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    ['privacy-policy', 'Privacy Policy'],
                    ['terms-and-conditions', 'Terms & Conditions'],
                    ['disclaimer', 'Disclaimer'],
                    ['cookie-policy', 'Cookie Policy'],
                    ['data-protection-policy', 'Data Protection'],
                    ['account-deletion-policy', 'Account Deletion'],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenPolicy(id);
                      }}
                      className="min-h-[34px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium cursor-pointer"
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPolicy('privacy-policy');
                  }}
                  className="text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84] hover:underline cursor-pointer"
                >
                  Open All 20 Website Policies →
                </button>
              </div>
            </section>

            {/* 11. ACCOUNT MANAGEMENT */}
            <section
              id="settings-manage"
              ref={(el) => {
                sectionRefs.current.manage = el;
              }}
              className="space-y-4 pt-6 pb-4 border-t border-black/[0.08] dark:border-white/[0.08] scroll-mt-4"
            >
              <SectionHeader
                num="11"
                icon={UserCog}
                title="Account Management"
                subtitle="Export your backup, jump to Dashboard & Admin, log out, or delete your account and local data."
              />
              {manageMsg && (
                <div className="rounded-xl bg-[#E6EFE9] dark:bg-[#0D3B2A] px-4 py-2.5 text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
                  {manageMsg}
                </div>
              )}
              <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportData}
                    className="min-h-[38px] px-4 rounded-xl bg-[#E6EFE9] dark:bg-[#0D3B2A] text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Export Data (JSON)
                  </button>
                  {activeAccount && (
                    <>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="min-h-[38px] px-4 rounded-xl border border-[#C9962F]/35 dark:border-[#E6BD58]/28 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Log Out
                      </button>
                      <button
                        type="button"
                        onClick={handleDeleteAccountOnly}
                        className="min-h-[38px] px-4 rounded-xl border border-[#B91C1C]/40 text-[#B91C1C] text-xs font-semibold cursor-pointer"
                      >
                        Delete Account Only
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigate('hub');
                    }}
                    className="min-h-[38px] px-4 rounded-xl border border-[#C9962F]/35 dark:border-[#E6BD58]/28 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" /> Open Dashboard &amp; Admin
                  </button>
                </div>

                <div className="pt-3 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="min-h-[38px] px-4 rounded-xl bg-[#FEF2F2] text-[#991B1B] border border-[#FECACA] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Delete Account &amp; All Local Data
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[#991B1B] font-medium">
                        Are you sure? This cannot be undone.
                      </span>
                      <button
                        type="button"
                        onClick={handleDeleteAllData}
                        className="min-h-[34px] px-3 rounded-lg bg-[#991B1B] text-white text-xs font-semibold cursor-pointer"
                      >
                        Yes, Wipe Everything
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/35 dark:border-[#E6BD58]/28 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
