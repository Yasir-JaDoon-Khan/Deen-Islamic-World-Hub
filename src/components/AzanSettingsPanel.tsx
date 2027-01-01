import React, { useEffect, useRef, useState } from 'react';
import { Bell, BellOff, BellRing, Loader2, Pause, Play, Volume2 } from 'lucide-react';
import { AzanPreferences, AzanVoiceId, PrayerName } from '../types';
import { AZAN_VOICES, getAzanVoice, resolveAzanPreferences } from '../lib/azan';

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

interface AzanSettingsPanelProps {
  azan?: AzanPreferences;
  onChange: (next: AzanPreferences) => void;
  onTestAlert: () => void;
}

export const AzanSettingsPanel: React.FC<AzanSettingsPanelProps> = ({
  azan,
  onChange,
  onTestAlert,
}) => {
  const prefs = resolveAzanPreferences(azan);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [notifStatus, setNotifStatus] = useState<string | null>(null);

  const selectedVoice = getAzanVoice(prefs.voice);

  useEffect(() => {
    return () => {
      previewAudioRef.current?.pause();
    };
  }, []);

  const handleTogglePreview = async () => {
    const audio = previewAudioRef.current;
    if (!audio) return;
    if (previewing) {
      audio.pause();
      audio.currentTime = 0;
      setPreviewing(false);
      return;
    }
    setPreviewError(null);
    if (audio.getAttribute('src') !== selectedVoice.url) {
      audio.src = selectedVoice.url;
      audio.load();
    }
    setLoadingPreview(true);
    try {
      await audio.play();
      setPreviewing(true);
    } catch {
      setPreviewing(false);
      setPreviewError('Could not play Azan preview right now. Please try again.');
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSelectVoice = (voiceId: AzanVoiceId) => {
    onChange({ ...prefs, voice: voiceId });
    const audio = previewAudioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.src = getAzanVoice(voiceId).url;
      audio.load();
    }
    setPreviewing(false);
    setPreviewError(null);
  };

  const handleTogglePrayer = (name: PrayerName) => {
    onChange({
      ...prefs,
      prayers: {
        ...prefs.prayers,
        [name]: !prefs.prayers[name],
      },
    });
  };

  const handleEnableBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setNotifStatus('Browser notifications are not supported on this device.');
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifStatus(
        result === 'granted'
          ? 'Notifications enabled for prayer time alerts.'
          : 'Notification permission was declined.'
      );
    } catch {
      setNotifStatus('Could not request notification permission.');
    }
  };

  return (
    <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
      <audio
        ref={previewAudioRef}
        src={selectedVoice.url}
        preload="none"
        onEnded={() => setPreviewing(false)}
        onPause={() => setPreviewing(false)}
        onError={() => {
          setLoadingPreview(false);
          setPreviewing(false);
          setPreviewError('Could not stream preview audio.');
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-2">
            {prefs.enabled ? (
              <BellRing className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" />
            ) : (
              <BellOff className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF]" />
            )}
            Azan Alert When Prayer Time Arrives
          </p>
          <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
            Automatically shows the Azan prompt and optional audio when the prayer countdown reaches 00:00:00.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...prefs, enabled: !prefs.enabled })}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            prefs.enabled
              ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
              : 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#526258] dark:text-[#A6B9AF]'
          }`}
        >
          Azan {prefs.enabled ? 'On' : 'Off'}
        </button>
      </div>

      {/* Voice choice + Preview */}
      <div className="space-y-2.5 pt-3 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF] inline-flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[#073F2C] dark:text-[#F6DC84]" />
            Azan Voice: {selectedVoice.label} ({selectedVoice.note})
          </span>
          <button
            type="button"
            onClick={() => void handleTogglePreview()}
            className="min-h-[34px] px-3 rounded-lg bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loadingPreview ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : previewing ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            {previewing ? 'Stop preview' : 'Preview Azan'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F1E8D3] dark:bg-[#0F3125]">
          {AZAN_VOICES.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => handleSelectVoice(v.id)}
              className={`min-h-[34px] px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                prefs.voice === v.id
                  ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                  : 'text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              {v.shortLabel}
            </button>
          ))}
        </div>

        {previewError && (
          <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{previewError}</p>
        )}
      </div>

      {/* Per-prayer toggles */}
      <div className="space-y-2 pt-3 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
        <p className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF]">
          Play Azan option for:
        </p>
        <div className="flex flex-wrap gap-2">
          {PRAYER_ORDER.map((name) => {
            const active = prefs.prayers[name];
            return (
              <button
                key={name}
                type="button"
                onClick={() => handleTogglePrayer(name)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/30 dark:border-[#E6BD58]/40'
                    : 'bg-transparent text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                }`}
              >
                {name} {active ? '✓' : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Auto-play & actions */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onChange({ ...prefs, autoPlay: !prefs.autoPlay })}
            className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              prefs.autoPlay
                ? 'border-[#073F2C]/30 bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84]'
                : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
            }`}
          >
            Auto-play Audio {prefs.autoPlay ? 'On' : 'Off'}
          </button>

          {typeof Notification !== 'undefined' && Notification.permission !== 'granted' && (
            <button
              type="button"
              onClick={() => void handleEnableBrowserNotifications()}
              className="min-h-[36px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              Enable alert notice
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            previewAudioRef.current?.pause();
            setPreviewing(false);
            onTestAlert();
          }}
          className="min-h-[36px] px-4 rounded-lg bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BellRing className="w-3.5 h-3.5" />
          Test Azan Alert
        </button>
      </div>

      {notifStatus && (
        <p className="text-xs text-[#073F2C] dark:text-[#F6DC84]">{notifStatus}</p>
      )}
    </div>
  );
};
