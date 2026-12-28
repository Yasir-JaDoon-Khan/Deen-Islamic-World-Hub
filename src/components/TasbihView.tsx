import React, { useEffect, useRef } from 'react';
import { RotateCcw, Undo2, Volume2, VolumeX } from 'lucide-react';
import { DHIKR_PRESETS } from '../data/islamicData';
import { TasbihState } from '../types';

interface TasbihViewProps {
  tasbih: TasbihState;
  setTasbih: React.Dispatch<React.SetStateAction<TasbihState>>;
}

function playSoftClick() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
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

export const TasbihView: React.FC<TasbihViewProps> = ({ tasbih, setTasbih }) => {
  const activePreset = DHIKR_PRESETS.find((d) => d.id === tasbih.presetId) || DHIKR_PRESETS[0];
  const progress = Math.min(1, tasbih.target > 0 ? tasbih.count / tasbih.target : 0);
  const radius = 112;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progress);
  const tapBtnRef = useRef<HTMLButtonElement | null>(null);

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
    setTasbih((prev) => ({
      ...prev,
      presetId,
      count: 0,
      target: defaultTarget,
    }));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA' && document.activeElement?.tagName !== 'BUTTON') {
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
    <div className="animate-fade-in max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <div>
          <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
            Digital Tasbih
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
            {tasbih.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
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
              {activePreset.arabic}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#0F5149] dark:text-[#74B8AB]">
              {activePreset.transliteration}
            </h2>
            <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">{activePreset.meaning}</p>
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
            Tap the circle or press Space on your keyboard to count.
          </p>
        </div>

        {/* Dhikr Presets */}
        <div className="lg:col-span-5 bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] divide-y divide-black/[0.06] dark:divide-white/[0.08]">
          {DHIKR_PRESETS.map((preset) => {
            const active = preset.id === tasbih.presetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => selectPreset(preset.id, preset.defaultTarget)}
                className={`w-full p-4 sm:px-5 text-left transition-colors flex items-center justify-between gap-4 ${
                  active
                    ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/15'
                    : 'hover:bg-[#F6F7F5] dark:hover:bg-[#1B2724]'
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                    {preset.transliteration}
                  </p>
                  <p className="text-xs text-[#56635F] dark:text-[#98A6A1] truncate">
                    {preset.meaning} · {preset.defaultTarget}×
                  </p>
                </div>
                <p
                  dir="rtl"
                  className="font-arabic text-xl text-[#0F5149] dark:text-[#74B8AB] shrink-0"
                >
                  {preset.arabic}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
