import { AzanPreferences, AzanVoiceId, PrayerName } from '../types';

export interface AzanVoiceOption {
  id: AzanVoiceId;
  label: string;
  shortLabel: string;
  note: string;
  url: string;
}

export const AZAN_VOICES: AzanVoiceOption[] = [
  {
    id: 'makkah',
    label: 'Makkah Azan',
    shortLabel: 'Makkah',
    note: 'Masjid al-Haram style',
    url: 'https://www.islamcan.com/audio/adhan/azan1.mp3',
  },
  {
    id: 'madinah',
    label: 'Madinah Azan',
    shortLabel: 'Madinah',
    note: 'Masjid an-Nabawi style',
    url: 'https://www.islamcan.com/audio/adhan/azan2.mp3',
  },
  {
    id: 'classic',
    label: 'Melodious Azan',
    shortLabel: 'Melodious',
    note: 'Calm traditional call',
    url: 'https://www.islamcan.com/audio/adhan/azan3.mp3',
  },
];

export const DEFAULT_AZAN_PREFERENCES: AzanPreferences = {
  enabled: true,
  autoPlay: true,
  voice: 'makkah',
  prayers: {
    Fajr: true,
    Dhuhr: true,
    Asr: true,
    Maghrib: true,
    Isha: true,
  },
};

export function resolveAzanPreferences(azan?: AzanPreferences): AzanPreferences {
  if (!azan) return DEFAULT_AZAN_PREFERENCES;
  return {
    enabled: typeof azan.enabled === 'boolean' ? azan.enabled : true,
    autoPlay: typeof azan.autoPlay === 'boolean' ? azan.autoPlay : true,
    voice:
      azan.voice === 'makkah' || azan.voice === 'madinah' || azan.voice === 'classic'
        ? azan.voice
        : 'makkah',
    prayers: {
      Fajr: azan.prayers?.Fajr ?? true,
      Dhuhr: azan.prayers?.Dhuhr ?? true,
      Asr: azan.prayers?.Asr ?? true,
      Maghrib: azan.prayers?.Maghrib ?? true,
      Isha: azan.prayers?.Isha ?? true,
    },
  };
}

export function getAzanVoice(id: AzanVoiceId): AzanVoiceOption {
  return AZAN_VOICES.find((v) => v.id === id) ?? AZAN_VOICES[0];
}

export function getAzanArabicName(name: PrayerName): string {
  switch (name) {
    case 'Fajr':
      return 'الفجر';
    case 'Dhuhr':
      return 'الظهر';
    case 'Asr':
      return 'العصر';
    case 'Maghrib':
      return 'المغرب';
    case 'Isha':
      return 'العشاء';
  }
}
