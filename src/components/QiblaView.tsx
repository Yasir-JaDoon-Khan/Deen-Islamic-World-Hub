import React, { useEffect, useState } from 'react';
import { Compass, LocateFixed, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  AsrJuristic,
  CalculationMethodId,
  PrayerName,
  PrayerPreferences,
  PrayerTimesResult,
} from '../types';
import { LocationPicker } from './LocationPicker';
import { AzanSettingsPanel } from './AzanSettingsPanel';
import {
  bearingToCardinal,
  CALCULATION_METHODS,
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  formatTime,
  toTimeInputValue,
} from '../lib/prayerTimes';

interface QiblaViewProps {
  preferences: PrayerPreferences;
  setPreferences: React.Dispatch<React.SetStateAction<PrayerPreferences>>;
  prayerTimes: PrayerTimesResult;
  completedPrayers: Record<PrayerName, boolean>;
  onTogglePrayer: (name: PrayerName) => void;
  onTestAzan: (prayerName?: PrayerName) => void;
}

const DISPLAY_ORDER: Array<{ key: keyof PrayerTimesResult; label: string; fard: boolean }> = [
  { key: 'Fajr', label: 'Fajr', fard: true },
  { key: 'Sunrise', label: 'Sunrise (Shuruq)', fard: false },
  { key: 'Dhuhr', label: 'Dhuhr', fard: true },
  { key: 'Asr', label: 'Asr', fard: true },
  { key: 'Maghrib', label: 'Maghrib', fard: true },
  { key: 'Isha', label: 'Isha', fard: true },
];

export const QiblaView: React.FC<QiblaViewProps> = ({
  preferences,
  setPreferences,
  prayerTimes,
  completedPrayers,
  onTogglePrayer,
  onTestAzan,
}) => {
  const { location, method, asrJuristic, manualTimes, timeOffsets } = preferences;
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const [editingTimes, setEditingTimes] = useState(false);

  const hasCustomTimes =
    Object.values(manualTimes || {}).some(Boolean) ||
    Object.values(timeOffsets || {}).some((v) => (v ?? 0) !== 0);

  const handleSetManualTime = (name: PrayerName, value: string) => {
    if (!value) return;
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}), [name]: value };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      delete nextOffsets[name];
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const handleNudgeMinutes = (name: PrayerName, delta: number) => {
    setPreferences((prev) => {
      const currentManual = prev.manualTimes?.[name];
      if (currentManual && /^\d{1,2}:\d{2}$/.test(currentManual)) {
        const [h, m] = currentManual.split(':').map(Number);
        const total = (h * 60 + m + delta + 1440) % 1440;
        const nh = String(Math.floor(total / 60)).padStart(2, '0');
        const nm = String(total % 60).padStart(2, '0');
        return {
          ...prev,
          manualTimes: { ...(prev.manualTimes || {}), [name]: `${nh}:${nm}` },
        };
      }
      const nextOffset = (prev.timeOffsets?.[name] ?? 0) + delta;
      return {
        ...prev,
        timeOffsets: { ...(prev.timeOffsets || {}), [name]: nextOffset },
      };
    });
  };

  const handleResetPrayerTime = (name: PrayerName) => {
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      delete nextManual[name];
      delete nextOffsets[name];
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const handleResetAllTimes = () => {
    setPreferences((prev) => ({ ...prev, manualTimes: {}, timeOffsets: {} }));
  };

  const handleNudgeAllMinutes = (delta: number) => {
    const names: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    setPreferences((prev) => {
      const nextManual = { ...(prev.manualTimes || {}) };
      const nextOffsets = { ...(prev.timeOffsets || {}) };
      for (const name of names) {
        const currentManual = nextManual[name];
        if (currentManual && /^\d{1,2}:\d{2}$/.test(currentManual)) {
          const [h, m] = currentManual.split(':').map(Number);
          const total = (h * 60 + m + delta + 1440) % 1440;
          const nh = String(Math.floor(total / 60)).padStart(2, '0');
          const nm = String(total % 60).padStart(2, '0');
          nextManual[name] = `${nh}:${nm}`;
        } else {
          nextOffsets[name] = (nextOffsets[name] ?? 0) + delta;
        }
      }
      return { ...prev, manualTimes: nextManual, timeOffsets: nextOffsets };
    });
  };

  const qiblaBearing = calculateQiblaBearing(location.lat, location.lng);
  const distanceKm = calculateDistanceToKaabaKm(location.lat, location.lng);
  const cardinal = bearingToCardinal(qiblaBearing);

  const handleUseLocation = () => {
    if (!('geolocation' in navigator)) {
      setGeoStatus('Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus('Detecting location…');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tzOffset = -new Date().getTimezoneOffset() / 60;
        setPreferences((prev) => ({
          ...prev,
          location: {
            id: 'current-location',
            name: 'Current Location',
            country: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            tzOffset,
          },
        }));
        setGeoStatus('Location updated.');
      },
      () => {
        setGeoStatus('Permission denied. Please choose a city from the list below.');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  useEffect(() => {
    if (!compassActive) return;
    let receivedAbsolute = false;
    const handleOrientation = (event: DeviceOrientationEvent, isAbsolute: boolean) => {
      if (!isAbsolute && receivedAbsolute) return;
      if (isAbsolute) receivedAbsolute = true;
      const webkitHeading = (event as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && Number.isFinite(webkitHeading)) {
        setHeading(webkitHeading);
      } else if (typeof event.alpha === 'number' && Number.isFinite(event.alpha)) {
        setHeading((360 - event.alpha) % 360);
      }
    };
    const onAbs = (e: Event) => handleOrientation(e as DeviceOrientationEvent, true);
    const onRel = (e: DeviceOrientationEvent) => handleOrientation(e, false);
    window.addEventListener('deviceorientationabsolute', onAbs);
    window.addEventListener('deviceorientation', onRel);
    return () => {
      window.removeEventListener('deviceorientationabsolute', onAbs);
      window.removeEventListener('deviceorientation', onRel);
    };
  }, [compassActive]);

  const handleToggleCompass = async () => {
    if (compassActive) {
      setCompassActive(false);
      setHeading(null);
      return;
    }
    const devOri = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOri?.requestPermission === 'function') {
      try {
        const state = await devOri.requestPermission();
        if (state === 'granted') {
          setCompassActive(true);
        } else {
          setGeoStatus('Compass sensor permission was declined.');
        }
      } catch {
        setGeoStatus('Unable to enable device compass on this device.');
      }
    } else {
      setCompassActive(true);
    }
  };

  const dialRotation = heading !== null ? -heading : 0;
  const needleRotation = qiblaBearing + dialRotation;
  const deltaToQibla =
    heading !== null ? Math.abs((((qiblaBearing - heading) + 540) % 360) - 180) : null;
  const isAligned = deltaToQibla !== null && deltaToQibla <= 6;

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div className="border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-5">
        <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-1">
          Qibla & Prayer Schedule
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
          Direction & daily times
        </h1>
        <p className="mt-2 text-sm text-[#526258] dark:text-[#A6B9AF]">
          Accurate great-circle bearing to Makkah and astronomical prayer times for {location.name}.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Qibla Compass */}
        <section className="lg:col-span-5 bg-[#FFFDF7] dark:bg-[#09241B] rounded-3xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-7 sm:p-9 flex flex-col items-center text-center space-y-6">
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center">
            <svg viewBox="0 0 280 280" className="w-full h-full">
              {/* Outer ring */}
              <circle
                cx="140"
                cy="140"
                r="128"
                fill="none"
                className="stroke-black/10 dark:stroke-white/15"
                strokeWidth="1.5"
              />
              <circle
                cx="140"
                cy="140"
                r="112"
                fill="none"
                className="stroke-black/[0.06] dark:stroke-white/[0.08]"
                strokeWidth="1"
              />

              {/* Rotating compass dial */}
              <g style={{ transform: `rotate(${dialRotation}deg)`, transformOrigin: '140px 140px', transition: 'transform 160ms ease-out' }}>
                {Array.from({ length: 36 }).map((_, i) => {
                  const angle = i * 10;
                  const major = i % 9 === 0;
                  return (
                    <line
                      key={angle}
                      x1="140"
                      y1={major ? '16' : '22'}
                      x2="140"
                      y2="30"
                      className={major ? 'stroke-[#073F2C] dark:stroke-[#F6DC84]' : 'stroke-black/20 dark:stroke-white/25'}
                      strokeWidth={major ? '2.5' : '1'}
                      transform={`rotate(${angle} 140 140)`}
                    />
                  );
                })}
                <text x="140" y="48" textAnchor="middle" className="fill-[#073F2C] dark:fill-[#F6DC84] text-sm font-semibold">N</text>
                <text x="234" y="145" textAnchor="middle" className="fill-[#526258] dark:fill-[#A6B9AF] text-xs font-medium">E</text>
                <text x="140" y="242" textAnchor="middle" className="fill-[#526258] dark:fill-[#A6B9AF] text-xs font-medium">S</text>
                <text x="46" y="145" textAnchor="middle" className="fill-[#526258] dark:fill-[#A6B9AF] text-xs font-medium">W</text>
              </g>

              {/* Qibla Needle */}
              <g style={{ transform: `rotate(${needleRotation}deg)`, transformOrigin: '140px 140px', transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}>
                <line x1="140" y1="140" x2="140" y2="54" className="stroke-[#8E6312] dark:stroke-[#E6BD58]" strokeWidth="3" strokeLinecap="round" />
                <polygon points="140,36 131,58 149,58" className="fill-[#8E6312] dark:fill-[#E6BD58]" />
                <rect x="133" y="12" width="14" height="14" rx="2" className="fill-[#0F2B21] dark:fill-[#F7F1E2]" />
              </g>

              {/* Center pin */}
              <circle cx="140" cy="140" r="6" className="fill-[#073F2C] dark:fill-[#E6BD58]" />
            </svg>
          </div>

          <div className="space-y-1.5">
            <p className="font-mono-num text-3xl font-medium text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
              {qiblaBearing.toFixed(1)}° {cardinal}
            </p>
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums">
              {distanceKm.toLocaleString()} km to Masjid al-Haram, Makkah
            </p>
            {compassActive && deltaToQibla !== null && (
              <p
                className={`text-xs font-semibold ${
                  isAligned
                    ? 'text-[#073F2C] dark:text-[#F6DC84]'
                    : 'text-[#8E6312] dark:text-[#E2C27E]'
                }`}
              >
                {isAligned
                  ? 'Aligned with Qibla'
                  : `Turn ${Math.round(deltaToQibla)}° toward the green Kaaba needle`}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => void handleToggleCompass()}
            className="min-h-[42px] px-5 py-2.5 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-2"
          >
            <Compass className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" />
            {compassActive ? 'Stop Live Compass' : 'Enable Device Compass'}
          </button>
          <p className="text-xs text-[#526258] dark:text-[#A6B9AF] max-w-xs leading-relaxed">
            Face {qiblaBearing.toFixed(0)}° clockwise from true north ({cardinal}). Live compass uses your phone’s orientation sensor when supported.
          </p>
        </section>

        {/* Settings & Schedule */}
        <section className="lg:col-span-7 space-y-6">
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                Location & Calculation
              </h2>
              <button
                type="button"
                onClick={handleUseLocation}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                Use GPS
              </button>
            </div>

            {geoStatus && (
              <p className="text-xs text-[#073F2C] dark:text-[#F6DC84]">{geoStatus}</p>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
                  Address / City (Pakistan & Muslim Countries)
                </span>
                <LocationPicker
                  selected={location}
                  onSelect={(city) => {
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
                    setGeoStatus(null);
                  }}
                />
              </div>

              <label className="block space-y-1.5 text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
                <span>Calculation method</span>
                <select
                  value={method}
                  onChange={(e) =>
                    setPreferences((prev) => ({
                      ...prev,
                      method: e.target.value as CalculationMethodId,
                    }))
                  }
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
                >
                  {Object.values(CALCULATION_METHODS).map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
                Asr juristic method
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-lg">
                {(
                  [
                    { id: 'STANDARD', label: 'Standard (Shafi’i/Maliki/Hanbali)' },
                    { id: 'HANAFI', label: 'Hanafi' },
                  ] as Array<{ id: AsrJuristic; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreferences((prev) => ({ ...prev, asrJuristic: opt.id }))}
                    className={`min-h-[34px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      asrJuristic === opt.id
                        ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                        : 'text-[#526258] dark:text-[#A6B9AF]'
                    }`}
                  >
                    {opt.id === 'STANDARD' ? 'Standard' : 'Hanafi'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Prayer Schedule Table */}
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 overflow-hidden">
            <div className="px-6 py-4 border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                Today’s Schedule
              </h3>
              <div className="flex items-center gap-2 shrink-0">
                {hasCustomTimes && (
                  <button
                    type="button"
                    onClick={handleResetAllTimes}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset all
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditingTimes((v) => !v)}
                  className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    editingTimes
                      ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                      : 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {editingTimes ? 'Done editing' : 'Edit times'}
                </button>
              </div>
            </div>
            {editingTimes && (
              <div className="px-6 py-3 bg-[#F8F2E4] dark:bg-[#041710]/60 border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
                  Shift all prayers
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[-30, -15, 15, 30].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      onClick={() => handleNudgeAllMinutes(delta)}
                      className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 bg-[#FFFDF7] dark:bg-[#09241B] text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 hover:text-[#073F2C] dark:hover:text-[#F6DC84] transition-colors whitespace-nowrap shrink-0"
                    >
                      {delta > 0 ? `+${delta}m` : `${delta}m`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18">
              {DISPLAY_ORDER.map((row) => {
                const isFard = row.fard;
                const prayerName = row.key as PrayerName;
                const done = isFard ? completedPrayers[prayerName] : false;
                const hasManual = isFard && Boolean(manualTimes?.[prayerName]);
                const offsetMin = isFard ? (timeOffsets?.[prayerName] ?? 0) : 0;
                const isCustomized = hasManual || offsetMin !== 0;

                return (
                  <div
                    key={row.key}
                    className="px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2]">
                        {row.label}
                      </span>
                      {hasManual && (
                        <span className="text-xs text-[#8E6312] dark:text-[#E6BD58]">Custom</span>
                      )}
                      {!hasManual && offsetMin !== 0 && (
                        <span className="text-xs font-mono-num text-[#8E6312] dark:text-[#E6BD58]">
                          {offsetMin > 0 ? `+${offsetMin}m` : `${offsetMin}m`}
                        </span>
                      )}
                    </div>

                    {editingTimes && isFard ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleNudgeMinutes(prayerName, -30)}
                          aria-label={`Subtract 30 minutes from ${row.label}`}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] whitespace-nowrap shrink-0"
                        >
                          -30m
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNudgeMinutes(prayerName, -1)}
                          aria-label={`Subtract 1 minute from ${row.label}`}
                          className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] whitespace-nowrap shrink-0"
                        >
                          -1m
                        </button>
                        <input
                          type="time"
                          value={toTimeInputValue(prayerTimes[row.key])}
                          onChange={(e) => handleSetManualTime(prayerName, e.target.value)}
                          aria-label={`${row.label} time`}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/35 dark:border-[#E6BD58]/32 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
                        />
                        <button
                          type="button"
                          onClick={() => handleNudgeMinutes(prayerName, 1)}
                          aria-label={`Add 1 minute to ${row.label}`}
                          className="min-h-[34px] min-w-[34px] px-2 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] whitespace-nowrap shrink-0"
                        >
                          +1m
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNudgeMinutes(prayerName, 30)}
                          aria-label={`Add 30 minutes to ${row.label}`}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-mono-num text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] whitespace-nowrap shrink-0"
                        >
                          +30m
                        </button>
                        {isCustomized && (
                          <button
                            type="button"
                            onClick={() => handleResetPrayerTime(prayerName)}
                            aria-label={`Reset ${row.label} time`}
                            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <span className="font-mono-num text-sm text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
                          {formatTime(prayerTimes[row.key])}
                        </span>
                        {isFard ? (
                          <button
                            type="button"
                            onClick={() => onTogglePrayer(prayerName)}
                            className={`min-h-[34px] min-w-[82px] px-3 rounded-lg text-xs font-medium transition-colors ${
                              done
                                ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84]'
                                : 'bg-[#F8F2E4] dark:bg-[#0F3125] text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
                            }`}
                          >
                            {done ? 'Prayed' : 'Mark'}
                          </button>
                        ) : (
                          <span className="min-w-[82px] text-right text-xs text-[#526258] dark:text-[#A6B9AF]">
                            Solar marker
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <AzanSettingsPanel
            azan={preferences.azan}
            onChange={(nextAzan) => setPreferences((prev) => ({ ...prev, azan: nextAzan }))}
            onTestAlert={() => onTestAzan('Dhuhr')}
          />
        </section>
      </div>
    </div>
  );
};
