import { AsrJuristic, CalculationMethodId, PrayerName, PrayerTimesResult } from '../types';

export interface CalculationMethodConfig {
  id: CalculationMethodId;
  label: string;
  fajrAngle: number;
  ishaAngle?: number;
  ishaMinutes?: number;
}

export const CALCULATION_METHODS: Record<CalculationMethodId, CalculationMethodConfig> = {
  MWL: { id: 'MWL', label: 'Muslim World League', fajrAngle: 18, ishaAngle: 17 },
  ISNA: { id: 'ISNA', label: 'ISNA (North America)', fajrAngle: 15, ishaAngle: 15 },
  UMM_AL_QURA: { id: 'UMM_AL_QURA', label: 'Umm al-Qura (Makkah)', fajrAngle: 18.5, ishaMinutes: 90 },
  EGYPT: { id: 'EGYPT', label: 'Egyptian General Authority', fajrAngle: 19.5, ishaAngle: 17.5 },
  KARACHI: { id: 'KARACHI', label: 'Univ. of Islamic Sciences, Karachi', fajrAngle: 18, ishaAngle: 18 },
};

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function fixAngle(angle: number): number {
  const a = angle - 360 * Math.floor(angle / 360);
  return a < 0 ? a + 360 : a;
}

function fixHour(hour: number): number {
  const h = hour - 24 * Math.floor(hour / 24);
  return h < 0 ? h + 24 : h;
}

function sinD(d: number): number {
  return Math.sin(d * DEG_TO_RAD);
}

function cosD(d: number): number {
  return Math.cos(d * DEG_TO_RAD);
}

function tanD(d: number): number {
  return Math.tan(d * DEG_TO_RAD);
}

function asinD(x: number): number {
  return Math.asin(Math.max(-1, Math.min(1, x))) * RAD_TO_DEG;
}

function acosD(x: number): number {
  return Math.acos(Math.max(-1, Math.min(1, x))) * RAD_TO_DEG;
}

function atanD(x: number): number {
  return Math.atan(x) * RAD_TO_DEG;
}

function atan2D(y: number, x: number): number {
  return Math.atan2(y, x) * RAD_TO_DEG;
}

function julianDate(year: number, month: number, day: number): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + B - 1524.5;
}

function sunPosition(jd: number): { declination: number; equationOfTime: number } {
  const D = jd - 2451545.0;
  const g = fixAngle(357.529 + 0.98560028 * D);
  const q = fixAngle(280.459 + 0.98564736 * D);
  const L = fixAngle(q + 1.915 * sinD(g) + 0.02 * sinD(2 * g));
  const e = 23.439 - 0.00000036 * D;
  const RA = atan2D(cosD(e) * sinD(L), cosD(L)) / 15;
  const eqt = q / 15 - fixHour(RA);
  const decl = asinD(sinD(e) * sinD(L));
  return { declination: decl, equationOfTime: eqt };
}

function hourAngleForElevation(angle: number, lat: number, decl: number): number {
  const num = -sinD(angle) - sinD(lat) * sinD(decl);
  const den = cosD(lat) * cosD(decl);
  const ratio = num / den;
  if (ratio > 1 || ratio < -1) {
    // High-latitude fallback clamp
    return ratio > 1 ? 0 : 12;
  }
  return acosD(ratio) / 15;
}

function asrHourAngle(factor: number, lat: number, decl: number): number {
  const angle = -atanD(1 / (factor + tanD(Math.abs(lat - decl))));
  return hourAngleForElevation(angle, lat, decl);
}

function hoursToDate(baseDate: Date, hours: number): Date {
  const date = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0);
  const totalMinutes = Math.round(fixHour(hours) * 60);
  date.setMinutes(totalMinutes);
  return date;
}

export function calculatePrayerTimes(
  date: Date,
  lat: number,
  lng: number,
  tzOffsetHours: number,
  methodId: CalculationMethodId,
  asrJuristic: AsrJuristic
): PrayerTimesResult {
  const method = CALCULATION_METHODS[methodId];
  const jd = julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) - lng / (15 * 24);
  const { declination, equationOfTime } = sunPosition(jd + 0.5);

  const dhuhrHours = fixHour(12 + tzOffsetHours - lng / 15 - equationOfTime);
  const sunriseOffset = hourAngleForElevation(0.833, lat, declination);
  const fajrOffset = hourAngleForElevation(method.fajrAngle, lat, declination);
  const asrFactor = asrJuristic === 'HANAFI' ? 2 : 1;
  const asrOffset = asrHourAngle(asrFactor, lat, declination);

  const sunriseHours = dhuhrHours - sunriseOffset;
  const fajrHours = dhuhrHours - fajrOffset;
  const asrHours = dhuhrHours + asrOffset;
  const maghribHours = dhuhrHours + sunriseOffset;
  const ishaHours = method.ishaMinutes
    ? maghribHours + method.ishaMinutes / 60
    : dhuhrHours + hourAngleForElevation(method.ishaAngle ?? 17, lat, declination);

  return {
    Fajr: hoursToDate(date, fajrHours),
    Sunrise: hoursToDate(date, sunriseHours),
    Dhuhr: hoursToDate(date, dhuhrHours),
    Asr: hoursToDate(date, asrHours),
    Maghrib: hoursToDate(date, maghribHours),
    Isha: hoursToDate(date, ishaHours),
  };
}

export function isIslamabadLocation(loc?: { id?: string; name?: string }): boolean {
  if (!loc) return false;
  return (
    loc.id === 'islamabad' || (typeof loc.name === 'string' && loc.name.toLowerCase().includes('islamabad'))
  );
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function toTimeInputValue(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function applyPrayerAdjustments(
  base: PrayerTimesResult,
  baseDate: Date,
  manualTimes?: Partial<Record<PrayerName, string>>,
  timeOffsets?: Partial<Record<PrayerName, number>>
): PrayerTimesResult {
  const names: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const result: PrayerTimesResult = { ...base };

  for (const name of names) {
    const manual = manualTimes?.[name];
    if (manual && /^\d{1,2}:\d{2}$/.test(manual)) {
      const [hStr, mStr] = manual.split(':');
      const h = Number(hStr);
      const m = Number(mStr);
      if (Number.isInteger(h) && Number.isInteger(m) && h >= 0 && h <= 23 && m >= 0 && m <= 59) {
        result[name] = new Date(
          baseDate.getFullYear(),
          baseDate.getMonth(),
          baseDate.getDate(),
          h,
          m,
          0,
          0
        );
        continue;
      }
    }

    const offsetMin = timeOffsets?.[name] ?? 0;
    if (offsetMin !== 0) {
      result[name] = new Date(base[name].getTime() + offsetMin * 60_000);
    }
  }

  return result;
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabi’ al-Awwal',
  'Rabi’ al-Thani',
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  'Sha’ban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qi’dah',
  'Dhu al-Hijjah',
];

function computeFallbackHijriDate(date: Date): string {
  // Kuwaiti/tabular Islamic calendar conversion (deterministic fallback when Intl lacks Islamic calendar data)
  const jd = Math.floor(julianDate(date.getFullYear(), date.getMonth() + 1, date.getDate()) + 0.5);
  let l = jd - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  const day = l - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  const monthName = HIJRI_MONTHS[Math.max(0, Math.min(11, month - 1))];
  return `${monthName} ${day}, ${year} AH`;
}

export function formatHijriDate(date: Date): string {
  const locales = ['en-US-u-ca-islamic-umalqura', 'en-US-u-ca-islamic'];
  for (const locale of locales) {
    try {
      const formatter = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      });
      const resolvedCalendar = formatter.resolvedOptions().calendar || '';
      if (!resolvedCalendar.includes('islamic')) {
        continue;
      }
      const parts = formatter.formatToParts(date);
      const monthRaw = parts.find((p) => p.type === 'month')?.value || '';
      const monthNum = parseInt(monthRaw, 10);
      const day = parts.find((p) => p.type === 'day')?.value;
      const year = parts.find((p) => p.type === 'year')?.value;
      if (!Number.isNaN(monthNum) && monthNum >= 1 && monthNum <= 12 && day && year) {
        return `${HIJRI_MONTHS[monthNum - 1]} ${day}, ${year} AH`;
      }
    } catch {
      // Try next locale or fallback algorithm
    }
  }
  return computeFallbackHijriDate(date);
}

export function getNextPrayer(
  times: PrayerTimesResult,
  now: Date
): { name: PrayerName; time: Date; remainingMs: number } {
  const order: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  for (const name of order) {
    if (times[name].getTime() > now.getTime()) {
      return {
        name,
        time: times[name],
        remainingMs: times[name].getTime() - now.getTime(),
      };
    }
  }
  // After Isha -> next Fajr is approximately tomorrow's Fajr
  const tomorrowFajr = new Date(times.Fajr.getTime() + 24 * 60 * 60 * 1000);
  return {
    name: 'Fajr',
    time: tomorrowFajr,
    remainingMs: tomorrowFajr.getTime() - now.getTime(),
  };
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const KAABA_LAT = 21.422487;
const KAABA_LNG = 39.826206;

export function calculateQiblaBearing(lat: number, lng: number): number {
  const phi1 = lat * DEG_TO_RAD;
  const phi2 = KAABA_LAT * DEG_TO_RAD;
  const deltaLambda = (KAABA_LNG - lng) * DEG_TO_RAD;

  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);
  return fixAngle(Math.atan2(y, x) * RAD_TO_DEG);
}

export function calculateDistanceToKaabaKm(lat: number, lng: number): number {
  const R = 6371;
  const dLat = (KAABA_LAT - lat) * DEG_TO_RAD;
  const dLng = (KAABA_LNG - lng) * DEG_TO_RAD;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat * DEG_TO_RAD) * Math.cos(KAABA_LAT * DEG_TO_RAD) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function bearingToCardinal(deg: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const idx = Math.round(fixAngle(deg) / 22.5) % 16;
  return directions[idx];
}
