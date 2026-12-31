import {
  BookmarkItem,
  PrayerName,
  PrayerPreferences,
  ReminderPreferences,
  TasbihState,
} from '../types';
import { ALL_LOCATIONS } from '../data/locationsData';
import { DEFAULT_AZAN_PREFERENCES, resolveAzanPreferences } from './azan';

const KEYS = {
  prayerLog: 'noor_prayer_log_v1',
  prefs: 'noor_preferences_v2',
  dhuhrDefaultFlag: 'noor_dhuhr_1pm_v1',
  asrDefaultFlag: 'noor_asr_330pm_v1',
  maghribDefaultFlag: 'noor_maghrib_515pm_v1',
  bookmarks: 'noor_bookmarks_v1',
  tasbih: 'noor_tasbih_v1',
  theme: 'noor_theme_v1',
  reminders: 'noor_notifications_v1',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPrayerLog(): Record<string, Record<PrayerName, boolean>> {
  return safeRead<Record<string, Record<PrayerName, boolean>>>(KEYS.prayerLog, {});
}

export function savePrayerLog(log: Record<string, Record<PrayerName, boolean>>): void {
  safeWrite(KEYS.prayerLog, log);
}

export function loadPreferences(): PrayerPreferences {
  const defaultCity = ALL_LOCATIONS.find((c) => c.id === 'islamabad') ?? ALL_LOCATIONS[0];
  const saved = safeRead<PrayerPreferences>(KEYS.prefs, {
    location: defaultCity,
    method: 'KARACHI',
    asrJuristic: 'HANAFI',
    manualTimes: { Dhuhr: '13:00', Asr: '15:30', Maghrib: '17:15' },
    azan: DEFAULT_AZAN_PREFERENCES,
  });

  let nextManualTimes = { ...(saved.manualTimes || {}) };
  try {
    if (window.localStorage.getItem(KEYS.dhuhrDefaultFlag) !== '1') {
      nextManualTimes = { ...nextManualTimes, Dhuhr: '13:00' };
      window.localStorage.setItem(KEYS.dhuhrDefaultFlag, '1');
    }
    if (window.localStorage.getItem(KEYS.asrDefaultFlag) !== '1') {
      nextManualTimes = { ...nextManualTimes, Asr: '15:30' };
      window.localStorage.setItem(KEYS.asrDefaultFlag, '1');
    }
    if (window.localStorage.getItem(KEYS.maghribDefaultFlag) !== '1') {
      nextManualTimes = { ...nextManualTimes, Maghrib: '17:15' };
      window.localStorage.setItem(KEYS.maghribDefaultFlag, '1');
    }
  } catch {
    if (!nextManualTimes.Dhuhr) {
      nextManualTimes.Dhuhr = '13:00';
    }
    if (!nextManualTimes.Asr) {
      nextManualTimes.Asr = '15:30';
    }
    if (!nextManualTimes.Maghrib) {
      nextManualTimes.Maghrib = '17:15';
    }
  }

  return {
    ...saved,
    manualTimes: nextManualTimes,
    azan: resolveAzanPreferences(saved.azan),
  };
}

export function savePreferences(prefs: PrayerPreferences): void {
  safeWrite(KEYS.prefs, prefs);
}

export function loadBookmarks(): BookmarkItem[] {
  return safeRead<BookmarkItem[]>(KEYS.bookmarks, []);
}

export function saveBookmarks(items: BookmarkItem[]): void {
  safeWrite(KEYS.bookmarks, items);
}

export function loadTasbih(): TasbihState {
  return safeRead<TasbihState>(KEYS.tasbih, {
    presetId: 'subhanallah',
    count: 0,
    target: 33,
    lifetimeTotal: 0,
    soundEnabled: true,
  });
}

export function saveTasbih(state: TasbihState): void {
  safeWrite(KEYS.tasbih, state);
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = window.localStorage.getItem(KEYS.theme);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    window.localStorage.setItem(KEYS.theme, theme);
  } catch {
    // ignore
  }
}

export const DEFAULT_REMINDER_PREFS: ReminderPreferences = {
  prayerNotifications: false,
  dailyDuaReminder: false,
  dailyDuaTime: '07:30',
  lastDuaNotifiedDate: '',
};

export function loadReminderPrefs(): ReminderPreferences {
  const saved = safeRead<Partial<ReminderPreferences>>(KEYS.reminders, {});
  return {
    prayerNotifications: Boolean(saved.prayerNotifications),
    dailyDuaReminder: Boolean(saved.dailyDuaReminder),
    dailyDuaTime:
      typeof saved.dailyDuaTime === 'string' && /^\d{2}:\d{2}$/.test(saved.dailyDuaTime)
        ? saved.dailyDuaTime
        : DEFAULT_REMINDER_PREFS.dailyDuaTime,
    lastDuaNotifiedDate:
      typeof saved.lastDuaNotifiedDate === 'string' ? saved.lastDuaNotifiedDate : '',
  };
}

export function saveReminderPrefs(prefs: ReminderPreferences): void {
  safeWrite(KEYS.reminders, prefs);
}

