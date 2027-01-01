import React, { useEffect, useRef, useState } from 'react';
import { BellRing, CheckCircle2, Loader2, Pause, Play, Volume2, X } from 'lucide-react';
import { AzanVoiceId, PrayerName } from '../types';
import { AZAN_VOICES, getAzanArabicName, getAzanVoice } from '../lib/azan';
import { formatTime } from '../lib/prayerTimes';

interface AzanAlertModalProps {
  prayerName: PrayerName;
  prayerTime: Date;
  voice: AzanVoiceId;
  autoPlay: boolean;
  onChangeVoice: (voice: AzanVoiceId) => void;
  onMarkPrayed: (prayerName: PrayerName) => void;
  onDismiss: () => void;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const AzanAlertModal: React.FC<AzanAlertModalProps> = ({
  prayerName,
  prayerTime,
  voice,
  autoPlay,
  onChangeVoice,
  onMarkPrayed,
  onDismiss,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const selectedVoice = getAzanVoice(voice);

  const playAzan = async (srcOverride?: string) => {
    const audio = audioRef.current;
    if (!audio) return;
    const targetSrc = srcOverride ?? selectedVoice.url;
    if (audio.getAttribute('src') !== targetSrc) {
      audio.src = targetSrc;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
    }
    setAudioNote(null);
    setLoading(true);
    try {
      await audio.play();
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
      setAudioNote('Tap "Play Azan" below to start the audio on your device.');
    } finally {
      setLoading(false);
    }
  };

  const stopAzan = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    setIsPlaying(false);
    setCurrentTime(0);
  };

  useEffect(() => {
    if (autoPlay) {
      void playAzan(selectedVoice.url);
    }
    return () => {
      audioRef.current?.pause();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectVoice = (next: AzanVoiceId) => {
    onChangeVoice(next);
    const nextUrl = getAzanVoice(next).url;
    if (isPlaying) {
      void playAzan(nextUrl);
    } else if (audioRef.current) {
      audioRef.current.src = nextUrl;
      audioRef.current.load();
      setCurrentTime(0);
      setDuration(0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071411]/75 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="azan-modal-title"
    >
      <audio
        ref={audioRef}
        src={selectedVoice.url}
        preload="auto"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onPlaying={() => {
          setLoading(false);
          setIsPlaying(true);
        }}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setLoading(false);
          setIsPlaying(false);
          setAudioNote('Could not stream Azan audio. Please check your internet connection.');
        }}
      />

      <div className="w-full max-w-md rounded-3xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#073F2C]/25 dark:border-[#E6BD58]/35 shadow-2xl overflow-hidden">
        {/* Top emerald banner */}
        <div className="relative bg-gradient-to-br from-[#073F2C] via-[#13423B] to-[#0A2521] text-white px-6 pt-6 pb-7 text-center space-y-2">
          <button
            type="button"
            onClick={() => {
              stopAzan();
              onDismiss();
            }}
            aria-label="Close Azan alert"
            className="absolute top-4 right-4 min-h-[36px] min-w-[36px] rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-12 h-12 rounded-2xl bg-white/15 mx-auto flex items-center justify-center mb-1">
            <BellRing className={`w-6 h-6 text-[#E2C27E] ${isPlaying ? 'animate-pulse' : ''}`} />
          </div>

          <p className="text-xs font-medium uppercase tracking-wider text-white/75">
            Prayer Time Has Arrived
          </p>
          <p dir="rtl" className="font-arabic text-3xl text-[#E2C27E]">
            {getAzanArabicName(prayerName)}
          </p>
          <h2 id="azan-modal-title" className="font-display text-4xl font-semibold">
            Time for {prayerName}
          </h2>
          <p className="font-mono-num text-sm text-white/80">
            {formatTime(prayerTime)} · حيّ على الصلاة
          </p>
        </div>

        {/* Controls */}
        <div className="p-6 space-y-5">
          {/* Voice switcher */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF] text-center">
              Choose Azan Recitation
            </p>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F1E8D3] dark:bg-[#0F3125]">
              {AZAN_VOICES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => handleSelectVoice(v.id)}
                  className={`min-h-[36px] px-2 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                    voice === v.id
                      ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                      : 'text-[#526258] dark:text-[#A6B9AF]'
                  }`}
                >
                  {v.shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Primary Play / Stop Azan button */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                if (isPlaying) {
                  stopAzan();
                } else {
                  void playAzan();
                }
              }}
              className="w-full min-h-[48px] px-5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
              {loading ? 'Loading Azan…' : isPlaying ? 'Stop Azan' : `Play ${selectedVoice.label}`}
            </button>

            {(isPlaying || currentTime > 0) && (
              <div className="flex items-center gap-2.5 px-1">
                <Volume2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
                <input
                  type="range"
                  min={0}
                  max={duration || 100}
                  step={0.5}
                  value={currentTime}
                  onChange={handleSeek}
                  aria-label="Seek Azan audio"
                  className="flex-1 accent-[#073F2C] dark:accent-[#E6BD58] h-1.5 cursor-pointer"
                />
                <span className="font-mono-num text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums shrink-0">
                  {formatClock(currentTime)} / {formatClock(duration)}
                </span>
              </div>
            )}

            {audioNote && (
              <p className="text-xs text-center text-[#8E6312] dark:text-[#E2C27E]">{audioNote}</p>
            )}
          </div>

          {/* Action options */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                stopAzan();
                onMarkPrayed(prayerName);
                onDismiss();
              }}
              className="min-h-[42px] px-3 rounded-xl bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#D8E6DD] dark:hover:bg-[#E6BD58]/30 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Mark Prayed
            </button>
            <button
              type="button"
              onClick={() => {
                stopAzan();
                onDismiss();
              }}
              className="min-h-[42px] px-3 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF] text-xs font-medium hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
