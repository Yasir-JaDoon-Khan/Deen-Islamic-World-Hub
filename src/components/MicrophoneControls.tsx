import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Mic,
  MicOff,
  RefreshCw,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { UseVoiceRecorderReturn } from '../hooks/useVoiceRecorder';

interface MicrophoneControlsProps {
  recorder: UseVoiceRecorderReturn;
  onTranscriptFromFile?: (transcript: string) => void;
  compact?: boolean;
  align?: 'left' | 'right';
}

export const MicrophoneLevelBar: React.FC<{ level: number; active: boolean }> = ({
  level,
  active,
}) => {
  if (!active) return null;
  const pct = Math.max(6, Math.round(level * 100));
  return (
    <div
      className="w-full max-w-xs h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1C263F] overflow-hidden"
      aria-label="Live microphone input level"
    >
      <div
        className="h-full rounded-full bg-[#1D4ED8] dark:bg-[#60A5FA] transition-[width] duration-75"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
};

export const MicrophoneControls: React.FC<MicrophoneControlsProps> = ({
  recorder,
  onTranscriptFromFile,
  compact = false,
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
        recorder.stopMicTest();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        recorder.stopMicTest();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, recorder]);

  const isBlocked = recorder.permissionState === 'denied';
  const isReady = recorder.permissionState === 'granted';

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setOpen(false);
    const transcript = await recorder.transcribeAudioFile(file);
    if (transcript && onTranscriptFromFile) {
      onTranscriptFromFile(transcript);
    }
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((prev) => {
            const next = !prev;
            if (!next) recorder.stopMicTest();
            if (next) void recorder.refreshDevices();
            return next;
          });
        }}
        aria-expanded={open}
        className={`${
          compact ? 'min-h-[36px] px-3 text-xs' : 'min-h-[38px] px-3.5 text-xs'
        } rounded-lg border font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
          isBlocked
            ? 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border-[#DC2626]/30 text-[#B91C1C] dark:text-[#FCA5A5]'
            : open
              ? 'bg-[#EFF6FF] dark:bg-[#60A5FA]/15 border-[#1D4ED8]/30 dark:border-[#60A5FA]/35 text-[#1D4ED8] dark:text-[#60A5FA]'
              : 'bg-white dark:bg-[#131B2E] border-[#0F172A]/12 dark:border-white/15 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
        }`}
      >
        {isBlocked ? (
          <MicOff className="w-3.5 h-3.5" />
        ) : (
          <SlidersHorizontal className="w-3.5 h-3.5" />
        )}
        <span>{isBlocked ? 'Mic blocked' : 'Mic options'}</span>
        <span
          aria-hidden="true"
          className={`w-1.5 h-1.5 rounded-full ${
            isBlocked
              ? 'bg-[#DC2626]'
              : isReady
                ? 'bg-[#059669] dark:bg-[#34D399]'
                : 'bg-[#94A3B8]'
          }`}
        />
      </button>

      {open && (
        <div
          className={`absolute ${
            align === 'right' ? 'right-0' : 'left-0'
          } mt-2 w-[300px] sm:w-[328px] max-w-[calc(100vw-2rem)] z-50 bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/12 dark:border-white/15 shadow-xl p-4 space-y-4 text-left`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Microphone settings
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                recorder.stopMicTest();
                setOpen(false);
              }}
              aria-label="Close microphone settings"
              className="p-1 rounded-lg text-[#475569] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1C263F] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {isBlocked && (
            <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#7F1D1D]/25 border border-[#DC2626]/20 p-3 text-xs text-[#991B1B] dark:text-[#FCA5A5] leading-relaxed">
              Microphone access is blocked by your browser. Click the lock/mic icon in your address
              bar, set Microphone to Allow, then press Test microphone below.
            </div>
          )}

          {/* Device selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="mic-device-select"
                className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
              >
                Input device
              </label>
              <button
                type="button"
                onClick={() => void recorder.refreshDevices()}
                className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                Refresh
              </button>
            </div>
            <select
              id="mic-device-select"
              value={recorder.selectedDeviceId}
              onChange={(e) => recorder.setSelectedDeviceId(e.target.value)}
              className="w-full min-h-[38px] px-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0C1220] border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="">System default microphone</option>
              {recorder.devices.map((d) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>

          {/* Recording mode */}
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
              Listening mode
            </p>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F1F5F9] dark:bg-[#1C263F] rounded-xl">
              <button
                type="button"
                onClick={() => recorder.setMicMode('recorder')}
                className={`min-h-[34px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  recorder.micMode === 'recorder'
                    ? 'bg-white dark:bg-[#131B2E] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                AI Recorder
              </button>
              <button
                type="button"
                disabled={!recorder.browserSpeechSupported}
                onClick={() => recorder.setMicMode('browser')}
                className={`min-h-[34px] px-2 rounded-lg text-xs font-medium transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                  recorder.micMode === 'browser'
                    ? 'bg-white dark:bg-[#131B2E] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                Live Speech
              </button>
            </div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8] leading-snug">
              {recorder.micMode === 'browser'
                ? 'Shows words live as you speak using your browser microphone.'
                : recorder.browserSpeechSupported
                  ? 'Best accuracy for accents. Switch to Live Speech if recording has trouble.'
                  : 'Records audio and transcribes accurately with AI.'}
            </p>
          </div>

          {/* Live Mic Test */}
          <div className="space-y-2 pt-1 border-t border-[#0F172A]/8 dark:border-white/8">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  if (recorder.isTestingMic) {
                    recorder.stopMicTest();
                  } else {
                    void recorder.testMicrophone();
                  }
                }}
                className="min-h-[36px] px-3 rounded-lg bg-[#EFF6FF] dark:bg-[#60A5FA]/15 hover:bg-[#DBEAFE] dark:hover:bg-[#60A5FA]/25 text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                {recorder.isTestingMic ? 'Stop test' : 'Test microphone'}
              </button>

              {recorder.micTestPassed && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#059669] dark:text-[#34D399]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Sound detected
                </span>
              )}
            </div>

            {recorder.isTestingMic && (
              <div className="space-y-1">
                <MicrophoneLevelBar level={recorder.inputLevel} active />
                <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
                  Speak a word now — you should see the bar move.
                </p>
              </div>
            )}
          </div>

          {/* Voice clip upload fallback */}
          {onTranscriptFromFile && (
            <div className="pt-2 border-t border-[#0F172A]/8 dark:border-white/8">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => void handleFileChange(e)}
              />
              <button
                type="button"
                disabled={recorder.isTranscribing}
                onClick={() => fileInputRef.current?.click()}
                className="w-full min-h-[36px] px-3 rounded-lg border border-[#0F172A]/12 dark:border-white/15 hover:bg-[#F8FAFC] dark:hover:bg-[#1C263F] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                Or upload a voice clip
              </button>
            </div>
          )}

          {recorder.error && (
            <p className="text-[11px] text-[#B91C1C] dark:text-[#FCA5A5] leading-snug">
              {recorder.error}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
