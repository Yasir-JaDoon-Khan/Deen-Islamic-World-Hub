import React, { useState } from 'react';
import {
  Bell,
  BellOff,
  Bookmark,
  Compass,
  Globe,
  MapPin,
  Moon,
  RotateCcw,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import { useLanguage } from '../lib/i18n';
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
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendNoorNotification,
} from '../lib/notifications';
import { AzanSettingsPanel } from './AzanSettingsPanel';
import { LocationPicker } from './LocationPicker';
import { PWAInstallButton } from './PWAInstallButton';

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

function toTimeInputValue(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  preferences: PrayerPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<PrayerPreferences>>;
  reminderPrefs: ReminderPreferences;
  setReminderPrefs: React.Dispatch<React.SetStateAction<ReminderPreferences>>;
  prayerTimes: PrayerTimesResult;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  bookmarkCount: number;
  onNavigate: (tab: ViewTab) => void;
  onTestAzan: (prayerName?: PrayerName) => void;
  onOpenLanguagePicker?: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  preferences,
  setPreferences,
  reminderPrefs,
  setReminderPrefs,
  prayerTimes,
  theme,
  onToggleTheme,
  bookmarkCount,
  onNavigate,
  onTestAzan,
  onOpenLanguagePicker,
}) => {
  const { language, t } = useLanguage();
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);
  const [permissionState, setPermissionState] = useState(() => getNotificationPermission());

  if (!open) return null;

  const ensurePermission = async (): Promise<boolean> => {
    const state = await requestNotificationPermission();
    setPermissionState(state);
    if (state === 'granted') {
      setNotifFeedback(null);
      return true;
    }
    if (state === 'denied') {
      setNotifFeedback('Notifications are blocked in your browser settings.');
    } else if (state === 'unsupported') {
      setNotifFeedback('This browser does not support notifications.');
    } else {
      setNotifFeedback('Please allow notifications when prompted to receive reminders.');
    }
    return false;
  };

  const handleTogglePrayerNotif = async () => {
    if (reminderPrefs.prayerNotifications) {
      setReminderPrefs((prev) => ({ ...prev, prayerNotifications: false }));
      setNotifFeedback(null);
      return;
    }
    const granted = await ensurePermission();
    if (granted) {
      setReminderPrefs((prev) => ({ ...prev, prayerNotifications: true }));
      setNotifFeedback('Prayer reminders enabled.');
    }
  };

  const handleToggleDuaNotif = async () => {
    if (reminderPrefs.dailyDuaReminder) {
      setReminderPrefs((prev) => ({ ...prev, dailyDuaReminder: false }));
      setNotifFeedback(null);
      return;
    }
    const granted = await ensurePermission();
    if (granted) {
      setReminderPrefs((prev) => ({ ...prev, dailyDuaReminder: true }));
      setNotifFeedback(`Daily Dua reminder set for ${reminderPrefs.dailyDuaTime}.`);
    }
  };

  const handleSendTestNotification = async () => {
    const granted = await ensurePermission();
    if (!granted) return;
    const sent = await sendNoorNotification({
      title: 'Deen Islam World Hub — Daily Dua Reminder',
      body: 'Bismillah: "O Allah, I ask You for beneficial knowledge, good provision, and accepted deeds."',
      tag: 'noor-test-reminder',
      url: '/?tab=duas',
    });
    setNotifFeedback(
      sent
        ? 'Test notification sent.'
        : 'Could not display notification in this window.'
    );
  };

  const handleSelectCity = (city: PrayerPreferences['location']) => {
    setPreferences((prev) => ({
      ...prev,
      location: city,
      method: city.country === 'Pakistan' ? 'KARACHI' : prev.method,
      asrJuristic: city.country === 'Pakistan' ? 'HANAFI' : prev.asrJuristic,
      manualTimes:
        city.id === 'islamabad' || city.name.toLowerCase().includes('islamabad')
          ? { ...(prev.manualTimes || {}), Dhuhr: '13:00', Asr: '15:30', Maghrib: '17:15' }
          : prev.manualTimes,
    }));
  };

  const handleManualTime = (name: PrayerName, value: string) => {
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      if (!value) {
        delete nextManual[name];
      } else {
        nextManual[name] = value;
      }
      return {
        ...prev,
        manualTimes: nextManual,
      };
    });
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

  const handleResetTimes = () => {
    setPreferences((prev) => ({
      ...prev,
      manualTimes: {},
      timeOffsets: {},
    }));
  };

  const handleAzanChange = (nextAzan: AzanPreferences) => {
    setPreferences((prev) => ({
      ...prev,
      azan: nextAzan,
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="App settings"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/[0.1] dark:border-white/[0.12] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 sm:px-7 py-4 bg-[#F6F7F5]/95 dark:bg-[#0D1412]/95 backdrop-blur-md border-b border-black/[0.08] dark:border-white/[0.1]">
          <div>
            <p className="text-[11px] font-medium text-[#0F5149] dark:text-[#74B8AB]">
              Deen Islam World Hub Preferences
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#141E1B] flex items-center justify-center text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Quick Links & Theme */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {onOpenLanguagePicker && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLanguagePicker();
                }}
                className="p-4 rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 text-left hover:border-[#0F5149]/50 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                    {t.language}
                  </p>
                  <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1] truncate">
                    {language.flag} {language.nativeName}
                  </p>
                </div>
                <Globe className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="p-4 rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 text-left hover:border-[#0F5149]/50 transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  Appearance
                </p>
                <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                  {theme === 'light' ? 'Light mode' : 'Dark mode'}
                </p>
              </div>
              {theme === 'light' ? (
                <Moon className="w-4 h-4 text-[#0F5149]" />
              ) : (
                <Sun className="w-4 h-4 text-[#E2C27E]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('qibla');
              }}
              className="p-4 rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 text-left hover:border-[#0F5149]/50 transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  Qibla Compass
                </p>
                <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                  Direction &amp; times
                </p>
              </div>
              <Compass className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB]" />
            </button>

            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('saved');
              }}
              className="p-4 rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 text-left hover:border-[#0F5149]/50 transition-colors cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  Saved Items
                </p>
                <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                  {bookmarkCount} bookmarks
                </p>
              </div>
              <Bookmark className="w-4 h-4 text-[#967232] dark:text-[#C9A45C]" />
            </button>
          </section>

          {/* Location & Calculation */}
          <section className="rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[#0F5149] dark:text-[#74B8AB]">
              <MapPin className="w-4 h-4" />
              <h3 className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                Location &amp; Prayer Calculation
              </h3>
            </div>

            <div className="space-y-3">
              <div className="space-y-1.5">
                <span className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
                  Change City
                </span>
                <LocationPicker
                  selected={preferences.location}
                  onSelect={handleSelectCity}
                />
              </div>

              <label className="space-y-1.5 block">
                <span className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
                  Calculation Method
                </span>
                <select
                  value={preferences.method}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      method: e.target.value as CalculationMethodId,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] focus:outline-none focus:ring-2 focus:ring-[#0F5149]/30"
                >
                  {Object.values(CALCULATION_METHODS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1] mr-1">
                Asr School:
              </span>
              {(['STANDARD', 'HANAFI'] as AsrJuristic[]).map((juristic) => (
                <button
                  key={juristic}
                  type="button"
                  onClick={() =>
                    setPreferences((prev) => ({ ...prev, asrJuristic: juristic }))
                  }
                  className={`min-h-[34px] px-3.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                    preferences.asrJuristic === juristic
                      ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] border-transparent'
                      : 'bg-[#F6F7F5] dark:bg-[#0D1412] text-[#32403C] dark:text-[#CFD7D4] border-black/10 dark:border-white/15'
                  }`}
                >
                  {juristic === 'STANDARD' ? 'Standard (Shafi’i)' : 'Hanafi'}
                </button>
              ))}
            </div>
          </section>

          {/* Adjust Prayer Times */}
          <section className="rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  Adjust Prayer Times
                </h3>
                <p className="text-xs text-[#56635F] dark:text-[#98A6A1]">
                  Match your local masjid schedule. Reset restores defaults for {preferences.location.name}.
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetTimes}
                className="min-h-[34px] px-3 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/[0.06] dark:border-white/[0.08]">
              <span className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
                Shift all prayers
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[-30, -15, 15, 30].map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => handleShiftAll(delta)}
                    className="min-h-[32px] px-2.5 rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-[#141E1B] text-xs font-mono-num text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 hover:text-[#0F5149] dark:hover:text-[#74B8AB] cursor-pointer"
                  >
                    {delta > 0 ? `+${delta}m` : `${delta}m`}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PRAYER_ORDER.map((name) => (
                <label
                  key={name}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/[0.06] dark:border-white/[0.08]"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                      {name}
                    </p>
                    <p className="font-mono-num text-[11px] text-[#0F5149] dark:text-[#74B8AB]">
                      {formatTime(prayerTimes[name])}
                    </p>
                  </div>
                  <input
                    type="time"
                    value={preferences.manualTimes?.[name] ?? toTimeInputValue(prayerTimes[name])}
                    onChange={(e) => handleManualTime(name, e.target.value)}
                    aria-label={`${name} prayer time`}
                    className="min-h-[36px] px-2.5 rounded-lg bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 font-mono-num text-xs text-[#17211E] dark:text-[#ECF0EE]"
                  />
                </label>
              ))}
            </div>
          </section>

          {/* Offline App & Reminder Notifications */}
          <section className="rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[#0F5149] dark:text-[#74B8AB]">
                <Smartphone className="w-4 h-4" />
                <h3 className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  Install App &amp; Reminders
                </h3>
              </div>
              <PWAInstallButton />
            </div>

            <div className="space-y-3 pt-1 border-t border-black/[0.06] dark:border-white/[0.08]">
              {/* Prayer Notifications Toggle */}
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                    Prayer Time Notifications
                  </p>
                  <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                    Receive a native alert when each enabled prayer arrives.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={reminderPrefs.prayerNotifications}
                  onClick={handleTogglePrayerNotif}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer shrink-0 ${
                    reminderPrefs.prayerNotifications
                      ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] border-transparent'
                      : 'bg-[#F6F7F5] dark:bg-[#0D1412] text-[#32403C] dark:text-[#CFD7D4] border-black/10 dark:border-white/15'
                  }`}
                >
                  {reminderPrefs.prayerNotifications ? (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      On
                    </>
                  ) : (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      Off
                    </>
                  )}
                </button>
              </div>

              {/* Daily Dua Reminder Toggle + Time */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-[180px] flex-1">
                  <p className="text-xs font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                    Daily Dua Reminder
                  </p>
                  <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                    Get one gentle daily supplication at your chosen time.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="time"
                    value={reminderPrefs.dailyDuaTime}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (/^\d{2}:\d{2}$/.test(val)) {
                        setReminderPrefs((prev) => ({ ...prev, dailyDuaTime: val }));
                      }
                    }}
                    aria-label="Daily Dua reminder time"
                    className="min-h-[34px] px-2.5 rounded-lg bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 font-mono-num text-xs text-[#17211E] dark:text-[#ECF0EE]"
                  />
                  <button
                    type="button"
                    role="switch"
                    aria-checked={reminderPrefs.dailyDuaReminder}
                    onClick={handleToggleDuaNotif}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer shrink-0 ${
                      reminderPrefs.dailyDuaReminder
                        ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] border-transparent'
                        : 'bg-[#F6F7F5] dark:bg-[#0D1412] text-[#32403C] dark:text-[#CFD7D4] border-black/10 dark:border-white/15'
                    }`}
                  >
                    {reminderPrefs.dailyDuaReminder ? (
                      <>
                        <Bell className="w-3.5 h-3.5" />
                        On
                      </>
                    ) : (
                      <>
                        <BellOff className="w-3.5 h-3.5" />
                        Off
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Test & Permission Hint */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleSendTestNotification}
                  className="min-h-[34px] px-3 rounded-lg border border-black/10 dark:border-white/15 bg-[#F6F7F5] dark:bg-[#0D1412] text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 hover:text-[#0F5149] dark:hover:text-[#74B8AB] transition-colors cursor-pointer"
                >
                  Send test notification
                </button>
                {notifFeedback ? (
                  <p className="text-[11px] text-[#0F5149] dark:text-[#74B8AB]">{notifFeedback}</p>
                ) : permissionState === 'denied' ? (
                  <p className="text-[11px] text-[#991B1B] dark:text-[#FCA5A5]">
                    Browser notifications blocked. Enable in site settings.
                  </p>
                ) : permissionState === 'unsupported' ? (
                  <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                    Notifications unsupported in this browser.
                  </p>
                ) : null}
              </div>
            </div>
          </section>

          {/* Azan Alert Settings */}
          <section className="rounded-2xl bg-white dark:bg-[#141E1B] border border-black/[0.08] dark:border-white/[0.1] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
              Azan Alert &amp; Voice
            </h3>
            <AzanSettingsPanel
              azan={preferences.azan}
              onChange={handleAzanChange}
              onTestAlert={() => {
                onClose();
                onTestAzan('Dhuhr');
              }}
            />
          </section>
        </div>
      </div>
    </div>
  );
};

