import { BookmarkItem, PrayerName, PrayerPreferences, TasbihState } from '../types';
import { ALL_LOCATIONS } from '../data/locationsData';

const KEYS = {
  prayerLog: 'noor_prayer_log_v1',
  prefs: 'noor_preferences_v2',
  bookmarks: 'noor_bookmarks_v1',
  tasbih: 'noor_tasbih_v1',
  theme: 'noor_theme_v1',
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
  return safeRead<PrayerPreferences>(KEYS.prefs, {
    location: defaultCity,
    method: 'KARACHI',
    asrJuristic: 'HANAFI',
  });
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
