import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Search,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DHIKR_PRESETS } from '../data/islamicData';
import {
  ASMA_UL_HUSNA,
  ASMA_UL_HUSNA_AUDIO_URL,
  type AllahName,
} from '../data/asmaUlHusnaData';
import { TasbihState } from '../types';

interface TasbihViewProps {
  tasbih: TasbihState;
  setTasbih: React.Dispatch<React.SetStateAction<TasbihState>>;
}

let tasbihAudioCtx: AudioContext | null = null;

function playSoftClick() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!tasbihAudioCtx) {
      tasbihAudioCtx = new AudioCtx();
    }
    const ctx = tasbihAudioCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.055);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.06);
  } catch {
    // ignore audio errors
  }
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const TasbihView: React.FC<TasbihViewProps> = ({ tasbih, setTasbih }) => {
  const [selectedName, setSelectedName] = useState<AllahName | null>(null);
  const [nameQuery, setNameQuery] = useState('');
  const [isPlayingNames, setIsPlayingNames] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeatAudio, setRepeatAudio] = useState(false);
  const [dhikrCategory, setDhikrCategory] = useState<
    'All' | 'Essential' | 'Respect & Honor' | 'Barakah' | 'Peace & Protection'
  >('All');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tapBtnRef = useRef<HTMLButtonElement | null>(null);

  const activePreset = DHIKR_PRESETS.find((d) => d.id === tasbih.presetId) || DHIKR_PRESETS[0];
  const activeDisplay = selectedName
    ? {
        arabic: selectedName.arabic,
        transliteration: `Ya ${selectedName.transliteration}`,
        meaning: `#${selectedName.number} · ${selectedName.meaning}`,
      }
    : {
        arabic: activePreset.arabic,
        transliteration: activePreset.transliteration,
        meaning: activePreset.meaning,
      };

  const progress = Math.min(1, tasbih.target > 0 ? tasbih.count / tasbih.target : 0);
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);

  const filteredPresets = useMemo(() => {
    if (dhikrCategory === 'All') return DHIKR_PRESETS;
    return DHIKR_PRESETS.filter((p) => p.category === dhikrCategory);
  }, [dhikrCategory]);

  const filteredNames = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    if (!q) return ASMA_UL_HUSNA;
    return ASMA_UL_HUSNA.filter(
      (n) =>
        String(n.number) === q ||
        n.transliteration.toLowerCase().includes(q) ||
        n.meaning.toLowerCase().includes(q) ||
        n.arabic.includes(q)
    );
  }, [nameQuery]);

  useEffect(() => {
    let cancelled = false;
    const audio = audioRef.current;
    if (!audio) return;

    setAudioError(null);
    if (isPlayingNames) {
      if (audio.getAttribute('src') !== ASMA_UL_HUSNA_AUDIO_URL) {
        audio.src = ASMA_UL_HUSNA_AUDIO_URL;
        audio.load();
      }
      setLoadingAudio(true);
      audio
        .play()
        .then(() => {
          if (!cancelled) setLoadingAudio(false);
        })
        .catch((err) => {
          if (cancelled) return;
          const name = err instanceof Error ? err.name : '';
          if (name === 'AbortError') return;
          setLoadingAudio(false);
          setIsPlayingNames(false);
          setAudioError('Unable to stream the 99 Names audio right now. Please try again.');
        });
    } else {
      audio.pause();
      setLoadingAudio(false);
    }

    return () => {
      cancelled = true;
    };
  }, [isPlayingNames]);

  const handleIncrement = () => {
    if (tasbih.soundEnabled) playSoftClick();
    if ('vibrate' in navigator) {
      try {
        navigator.vibrate(12);
      } catch {
        // ignore
      }
    }
    setTasbih((prev) => ({
      ...prev,
      count: prev.count + 1,
      lifetimeTotal: prev.lifetimeTotal + 1,
    }));
  };

  const handleUndo = () => {
    setTasbih((prev) => {
      if (prev.count <= 0) return prev;
      return {
        ...prev,
        count: prev.count - 1,
        lifetimeTotal: Math.max(0, prev.lifetimeTotal - 1),
      };
    });
  };

  const handleReset = () => {
    setTasbih((prev) => ({ ...prev, count: 0 }));
  };

  const selectPreset = (presetId: string, defaultTarget: number) => {
    setSelectedName(null);
    setTasbih((prev) => ({
      ...prev,
      presetId,
      count: 0,
      target: defaultTarget,
    }));
  };

  const handleSelectName = (name: AllahName) => {
    setSelectedName(name);
    setTasbih((prev) => ({ ...prev, count: 0, target: 99 }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSeekAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = Number(e.target.value);
    if (audioRef.current && Number.isFinite(next)) {
      audioRef.current.currentTime = next;
      setCurrentTime(next);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'Space' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'BUTTON'
      ) {
        e.preventDefault();
        handleIncrement();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasbih.soundEnabled]);

  const completedGoal = tasbih.count >= tasbih.target;

  return (
    <div className="animate-fade-in max-w-5xl mx-auto space-y-10">
      <audio
        ref={audioRef}
        preload="none"
        loop={repeatAudio}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onWaiting={() => setLoadingAudio(true)}
        onPlaying={() => {
          setLoadingAudio(false);
          setIsPlayingNames(true);
        }}
        onPause={() => setIsPlayingNames(false)}
        onEnded={() => {
          if (!repeatAudio) setIsPlayingNames(false);
        }}
        onError={() => {
          setLoadingAudio(false);
          setIsPlayingNames(false);
          setAudioError('Could not load the 99 Names audio stream right now.');
        }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <div>
          <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
            Digital Tasbih · 99 Names of Allah
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
            Remembrance with stillness
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#56635F] dark:text-[#98A6A1]">
          <span className="tabular-nums">Total recorded: {tasbih.lifetimeTotal}</span>
          <button
            type="button"
            onClick={() => setTasbih((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
            aria-label={tasbih.soundEnabled ? 'Mute tap sound' : 'Enable tap sound'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-black/10 dark:border-white/15 bg-white dark:bg-[#141E1B] text-[#17211E] dark:text-[#ECF0EE]"
          >
            {tasbih.soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main Counter Stage */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-[#141E1B] rounded-3xl border border-black/[0.08] dark:border-white/[0.1] p-8 sm:p-10 flex flex-col items-center text-center space-y-6">
          <div className="space-y-2">
            <p
              dir="rtl"
              className="font-arabic text-4xl sm:text-5xl text-[#17211E] dark:text-[#ECF0EE] leading-loose"
            >
              {activeDisplay.arabic}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#0F5149] dark:text-[#74B8AB]">
              {activeDisplay.transliteration}
            </h2>
            <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">{activeDisplay.meaning}</p>
          </div>

          {/* Interactive Ring Button */}
          <button
            ref={tapBtnRef}
            type="button"
            onClick={handleIncrement}
            aria-label="Tap to count dhikr"
            className="relative w-64 h-64 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-[#0F5149]/30 active:scale-[0.98] transition-transform select-none cursor-pointer"
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 256 256">
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                className="stroke-[#EFF2F0] dark:stroke-[#1B2724]"
                strokeWidth="10"
              />
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                className={
                  completedGoal
                    ? 'stroke-[#967232] dark:stroke-[#C9A45C] transition-all duration-200'
                    : 'stroke-[#0F5149] dark:stroke-[#5FA89A] transition-all duration-200'
                }
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="relative flex flex-col items-center justify-center space-y-1">
              <span className="font-mono-num text-6xl font-medium text-[#17211E] dark:text-[#ECF0EE] tabular-nums">
                {tasbih.count}
              </span>
              <span className="text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums">
                {completedGoal ? 'Goal reached · keep going' : `of ${tasbih.target}`}
              </span>
            </div>
          </button>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={tasbih.count === 0}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={tasbih.count === 0}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl">
              {[33, 34, 99, 100].map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => setTasbih((prev) => ({ ...prev, target }))}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-mono-num transition-colors ${
                    tasbih.target === target
                      ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                      : 'text-[#56635F] dark:text-[#98A6A1]'
                  }`}
                >
                  {target}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#56635F] dark:text-[#98A6A1]">
            Tap the circle, press Space, or pick any of the 99 Names of Allah below.
          </p>
        </div>

        {/* Dhikr Presets */}
        <div className="lg:col-span-5 bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] overflow-hidden flex flex-col">
          <div className="p-3 border-b border-black/[0.08] dark:border-white/[0.1] flex items-center gap-1.5 overflow-x-auto">
            {(
              ['All', 'Respect & Honor', 'Barakah', 'Essential', 'Peace & Protection'] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setDhikrCategory(cat)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  dhikrCategory === cat
                    ? 'bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412]'
                    : 'bg-[#EFF2F0] dark:bg-[#1B2724] text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
                }`}
              >
                {cat === 'Peace & Protection' ? 'Peace' : cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] max-h-[540px] overflow-y-auto">
            {filteredPresets.map((preset) => {
              const active = !selectedName && preset.id === tasbih.presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id, preset.defaultTarget)}
                  className={`w-full p-4 sm:px-5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    active
                      ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15'
                      : 'hover:bg-[#F6F7F5] dark:hover:bg-[#1B2724]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                      {preset.transliteration}
                    </p>
                    <p className="text-xs text-[#56635F] dark:text-[#98A6A1] leading-snug">
                      {preset.meaning} · {preset.defaultTarget}×
                    </p>
                    {preset.category && preset.category !== 'Essential' && (
                      <p className="text-[11px] font-medium text-[#967232] dark:text-[#C9A45C] mt-0.5">
                        {preset.category}
                      </p>
                    )}
                  </div>
                  <p
                    dir="rtl"
                    className="font-arabic text-xl text-[#0F5149] dark:text-[#74B8AB] shrink-0 text-right max-w-[44%] leading-relaxed"
                  >
                    {preset.arabic}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* All 99 Names of Allah (Asma ul Husna) with Human Audio */}
      <section className="space-y-5 pt-2">
        <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-[#0F5149]/20 dark:border-[#5FA89A]/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB]">
                Asma ul Husna · Traditional Human Recitation
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  All 99 Names of Allah
                </h2>
                <span
                  dir="rtl"
                  className="font-arabic text-xl text-[#967232] dark:text-[#C9A45C]"
                >
                  أسماء الله الحسنى
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#56635F] dark:text-[#98A6A1]">
                Listen to the full human audio recitation while reciting, or tap any name below to count it on your Tasbih.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPlayingNames((prev) => !prev)}
                className="min-h-[44px] px-5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {loadingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlayingNames ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
                {loadingAudio ? 'Loading…' : isPlayingNames ? 'Pause Audio' : 'Play All 99 Names'}
              </button>
              <button
                type="button"
                onClick={() => setRepeatAudio((v) => !v)}
                aria-label="Repeat 99 Names audio"
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                  repeatAudio
                    ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 border-[#0F5149]/35 text-[#0F5149] dark:text-[#74B8AB]'
                    : 'border-black/10 dark:border-white/15 text-[#56635F] dark:text-[#98A6A1]'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeekAudio}
              aria-label="Seek 99 Names audio"
              className="flex-1 accent-[#0F5149] dark:accent-[#5FA89A] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums shrink-0">
              {formatClock(currentTime)} / {duration > 0 ? formatClock(duration) : '03:36'}
            </span>
          </div>

          {audioError && <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{audioError}</p>}
        </div>

        {/* Search Names */}
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#56635F] dark:text-[#98A6A1] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
            placeholder="Search name, meaning, or number (1–99)…"
            className="w-full min-h-[42px] pl-9 pr-9 rounded-xl bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35"
          />
          {nameQuery && (
            <button
              type="button"
              onClick={() => setNameQuery('')}
              aria-label="Clear name search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#56635F] hover:text-[#17211E] dark:text-[#98A6A1] dark:hover:text-[#ECF0EE]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* 99 Names Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredNames.map((item) => {
            const active = selectedName?.number === item.number;
            return (
              <button
                key={item.number}
                type="button"
                onClick={() => handleSelectName(item)}
                className={`p-4 rounded-2xl border text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15 border-[#0F5149]/40 dark:border-[#5FA89A]/45'
                    : 'bg-white dark:bg-[#141E1B] border-black/[0.08] dark:border-white/[0.1] hover:bg-[#F6F7F5] dark:hover:bg-[#1B2724]'
                }`}
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-mono-num text-[11px] text-[#56635F] dark:text-[#98A6A1] tabular-nums">
                    {String(item.number).padStart(2, '0')}
                  </p>
                  <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE] truncate">
                    {item.transliteration}
                  </p>
                  <p className="text-xs text-[#56635F] dark:text-[#98A6A1] truncate">
                    {item.meaning}
                  </p>
                </div>
                <p
                  dir="rtl"
                  className="font-arabic text-2xl text-[#0F5149] dark:text-[#74B8AB] shrink-0"
                >
                  {item.arabic}
                </p>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
