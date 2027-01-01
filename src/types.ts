export type ViewTab = 'today' | 'prayers' | 'quran' | 'naat' | 'bayanat' | 'ask' | 'duas' | 'tasbih' | 'qibla' | 'saved' | 'hub' | 'policies';

export type CompanionMode = 'general' | 'quran' | 'dua' | 'fiqh' | 'history';

export type CalculationMethodId = 'MWL' | 'ISNA' | 'UMM_AL_QURA' | 'EGYPT' | 'KARACHI';

export type AsrJuristic = 'STANDARD' | 'HANAFI';

export type PrayerName = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface CityLocation {
  id: string;
  name: string;
  country: string;
  lat: number;
  lng: number;
  tzOffset: number; // hours from UTC
}

export interface PrayerTimesResult {
  Fajr: Date;
  Sunrise: Date;
  Dhuhr: Date;
  Asr: Date;
  Maghrib: Date;
  Isha: Date;
}

export interface QuranVerse {
  id: string;
  surah: string;
  ayah: string;
  arabic: string;
  transliteration: string;
  translation: string;
  theme: string;
}

export interface DuaItem {
  id: string;
  category:
    | 'Morning & Evening'
    | 'Protection'
    | 'Gratitude'
    | 'Forgiveness'
    | 'Ease & Anxiety'
    | 'Travel'
    | 'Family & Parents'
    | 'Before Sleep';
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  source: string;
}

export interface DhikrPreset {
  id: string;
  arabic: string;
  transliteration: string;
  meaning: string;
  defaultTarget: number;
  category?: 'Essential' | 'Respect & Honor' | 'Barakah' | 'Peace & Protection';
}

export interface ChatSource {
  url: string;
  title?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  mode: CompanionMode;
  timestamp: string;
  sources?: ChatSource[];
}

export interface BookmarkItem {
  id: string;
  kind: 'verse' | 'dua' | 'reflection';
  title: string;
  arabic?: string;
  transliteration?: string;
  content: string;
  source: string;
  savedAt: string;
}

export type AzanVoiceId = 'makkah' | 'madinah' | 'classic';

export interface AzanPreferences {
  enabled: boolean;
  autoPlay: boolean;
  voice: AzanVoiceId;
  prayers: Record<PrayerName, boolean>;
}

export interface PrayerPreferences {
  location: CityLocation;
  method: CalculationMethodId;
  asrJuristic: AsrJuristic;
  manualTimes?: Partial<Record<PrayerName, string>>;
  timeOffsets?: Partial<Record<PrayerName, number>>;
  azan?: AzanPreferences;
}

export interface TasbihState {
  presetId: string;
  count: number;
  target: number;
  lifetimeTotal: number;
  soundEnabled: boolean;
}

export interface ReminderPreferences {
  prayerNotifications: boolean;
  dailyDuaReminder: boolean;
  dailyDuaTime: string; // HH:MM 24-hour local time
  lastDuaNotifiedDate: string; // YYYY-MM-DD
}

