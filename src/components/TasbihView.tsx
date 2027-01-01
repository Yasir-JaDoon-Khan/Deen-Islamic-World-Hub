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

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Arabic diacritics & tatweel
    .replace(/['’‘`-]/g, '')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/\s+/g, ' ')
    .trim();
}

const NAME_QUICK_MEANINGS = [
  'Mercy',
  'Forgiveness',
  'Peace',
  'Rizq',
  'Protection',
  'Guidance',
  'Love',
  'Patience',
  'Strength',
  'Wisdom',
];

const MEANING_SYNONYMS: Record<string, number[]> = {
  mercy: [1, 2, 83, 79, 30],
  merciful: [1, 2, 83],
  compassion: [1, 2, 83],
  kind: [30, 79, 83, 42],
  forgive: [14, 34, 80, 82, 32],
  forgiveness: [14, 34, 80, 82],
  pardon: [80, 82, 14, 34],
  sin: [14, 34, 80, 82],
  sins: [14, 34, 80, 82],
  repent: [80, 14, 34],
  peace: [5, 6, 30, 68],
  calm: [5, 6, 32, 99],
  anxiety: [5, 6, 52, 68, 99, 55],
  worry: [5, 6, 52, 68, 44],
  fear: [5, 6, 7, 38, 55],
  safe: [5, 6, 7, 38],
  safety: [5, 6, 7, 38],
  protect: [6, 7, 38, 55, 52, 90],
  protection: [6, 7, 38, 55, 52, 90],
  guard: [7, 38, 43, 55],
  rizq: [17, 39, 16, 88, 89, 21, 18],
  provision: [17, 39, 16, 88, 89],
  wealth: [88, 89, 17, 16, 21],
  money: [88, 89, 17, 16, 21],
  job: [17, 18, 39, 52, 89],
  sustenance: [17, 39, 63],
  help: [44, 52, 55, 68, 18],
  dua: [44, 26, 43, 19],
  answer: [44, 26],
  listen: [26],
  hear: [26],
  see: [27, 43, 50],
  watch: [43, 27, 50],
  love: [47, 1, 2, 30, 83],
  loving: [47, 83],
  guide: [94, 98, 93],
  guidance: [94, 98, 93, 46, 19],
  lost: [94, 98, 93, 64],
  light: [93, 94],
  patience: [99, 32],
  patient: [99, 32],
  sabr: [99, 32],
  strength: [8, 9, 53, 54, 69, 37],
  strong: [8, 53, 54, 69],
  power: [8, 9, 15, 53, 69, 70],
  heal: [5, 9, 59, 60, 92],
  healing: [5, 9, 59, 60, 92],
  health: [5, 60, 92, 59],
  sick: [5, 60, 92, 44],
  wisdom: [46, 19, 31, 98],
  wise: [46, 98],
  knowledge: [19, 31, 46, 57],
  know: [19, 31],
  create: [11, 12, 13, 58, 95],
  creator: [11, 12, 13, 58, 95],
  king: [3, 84, 77, 10],
  ruler: [3, 84, 77],
  judge: [28, 29, 40, 86],
  justice: [28, 29, 86],
  fair: [29, 86],
  truth: [51, 29],
  generous: [42, 16, 85, 92],
  thank: [35, 56],
  grateful: [35, 56],
  gratitude: [35, 56],
  trust: [52, 6, 55, 68],
  open: [18, 21],
  success: [18, 23, 24, 92, 98],
  honor: [24, 23, 41, 42, 85],
  honour: [24, 23, 41, 42, 85],
  respect: [24, 23, 41, 85],
  humble: [22, 25],
  life: [60, 62, 63],
  death: [61, 49],
  forever: [62, 96, 68, 73, 74],
  eternal: [62, 68, 96, 73, 74],
  one: [66, 67],
  unique: [67, 66, 95],
  refuge: [68, 55, 52],
  majestic: [41, 33, 48, 85],
  great: [33, 37, 10, 36],
  high: [36, 78, 23],
  holy: [4],
  pure: [4],
  praise: [56, 48, 35],
  beauty: [13, 95],
  restore: [59, 9],
  good: [79, 92, 42],
  benefit: [92],
};

interface IndexedAllahName {
  item: AllahName;
  normTranslit: string;
  compactTranslit: string;
  normMeaning: string;
  meaningWords: string[];
  normArabic: string;
}

const INDEXED_ALLAH_NAMES: IndexedAllahName[] = ASMA_UL_HUSNA.map((item) => {
  const normTranslit = normalizeText(item.transliteration);
  const normMeaning = normalizeText(item.meaning);
  return {
    item,
    normTranslit,
    compactTranslit: normTranslit.replace(/\s+/g, ''),
    normMeaning,
    meaningWords: normMeaning.split(' ').filter(Boolean),
    normArabic: normalizeText(item.arabic),
  };
});

function searchAllahNames(rawQuery: string): AllahName[] {
  const trimmed = rawQuery.trim();
  if (!trimmed) return ASMA_UL_HUSNA;

  const q = normalizeText(trimmed);
  const compactQ = q.replace(/\s+/g, '');
  const tokens = q.split(' ').filter((t) => t.length >= 2 && t !== 'the' && t !== 'of' && t !== 'and');
  const numericQuery = /^\d{1,2}$/.test(trimmed) ? Number(trimmed) : null;

  // Gather synonym bonus IDs for immediate meaning matching
  const synonymRanks = new Map<number, number>();
  const addSyn = (list: number[]) => {
    list.forEach((num, idx) => {
      const rankBonus = Math.max(20, 48 - idx * 4);
      if ((synonymRanks.get(num) ?? 0) < rankBonus) {
        synonymRanks.set(num, rankBonus);
      }
    });
  };
  if (MEANING_SYNONYMS[q]) {
    addSyn(MEANING_SYNONYMS[q]);
  }
  for (const tok of tokens) {
    if (MEANING_SYNONYMS[tok]) {
      addSyn(MEANING_SYNONYMS[tok]);
    } else {
      for (const [key, list] of Object.entries(MEANING_SYNONYMS)) {
        if (tok.length >= 3 && key.startsWith(tok)) {
          addSyn(list);
        }
      }
    }
  }

  const scored: Array<{ item: AllahName; score: number }> = [];
  for (const entry of INDEXED_ALLAH_NAMES) {
    let score = 0;
    const { item, normTranslit, compactTranslit, normMeaning, meaningWords, normArabic } = entry;

    if (numericQuery !== null && item.number === numericQuery) {
      score += 200;
    } else if (numericQuery !== null && String(item.number).startsWith(String(numericQuery))) {
      score += 80;
    }

    if (normArabic && normArabic.includes(q)) {
      score += 150;
    }

    if (compactTranslit === compactQ || normTranslit === q) {
      score += 160;
    } else if (compactTranslit.startsWith(compactQ) || normTranslit.replace(/^(al|ar|as|ash|ad|an|at|az) /, '').startsWith(q)) {
      score += 120;
    } else if (compactTranslit.includes(compactQ)) {
      score += 90;
    }

    if (normMeaning === q) {
      score += 140;
    } else if (meaningWords.some((w) => w === q)) {
      score += 110;
    } else if (meaningWords.some((w) => w.startsWith(q))) {
      score += 85;
    } else if (normMeaning.includes(q)) {
      score += 65;
    }

    if (tokens.length > 0) {
      for (const tok of tokens) {
        if (meaningWords.some((w) => w.startsWith(tok))) score += 28;
        else if (normMeaning.includes(tok)) score += 18;
        if (compactTranslit.includes(tok)) score += 24;
      }
    }

    const synBonus = synonymRanks.get(item.number);
    if (synBonus) {
      score += synBonus;
    }

    if (score > 0) {
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.number - b.item.number);
  return scored.map((s) => s.item);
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

  const filteredNames = useMemo(() => searchAllahNames(nameQuery), [nameQuery]);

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
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-5">
        <div>
          <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-1">
            Digital Tasbih · 99 Names of Allah
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
            Remembrance with stillness
          </h1>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#526258] dark:text-[#A6B9AF]">
          <span className="tabular-nums">Total recorded: {tasbih.lifetimeTotal}</span>
          <button
            type="button"
            onClick={() => setTasbih((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
            aria-label={tasbih.soundEnabled ? 'Mute tap sound' : 'Enable tap sound'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 bg-[#FFFDF7] dark:bg-[#09241B] text-[#0F2B21] dark:text-[#F7F1E2]"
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
        <div className="lg:col-span-7 bg-[#FFFDF7] dark:bg-[#09241B] rounded-3xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-8 sm:p-10 flex flex-col items-center text-center space-y-6">
          <div className="space-y-2">
            <p
              dir="rtl"
              className="font-arabic text-4xl sm:text-5xl text-[#0F2B21] dark:text-[#F7F1E2] leading-loose"
            >
              {activeDisplay.arabic}
            </p>
            <h2 className="font-display text-2xl font-semibold text-[#073F2C] dark:text-[#F6DC84]">
              {activeDisplay.transliteration}
            </h2>
            <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">{activeDisplay.meaning}</p>
          </div>

          {/* Interactive Ring Button */}
          <button
            ref={tapBtnRef}
            type="button"
            onClick={handleIncrement}
            aria-label="Tap to count dhikr"
            className="relative w-64 h-64 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-4 focus-visible:ring-[#073F2C]/30 active:scale-[0.98] transition-transform select-none cursor-pointer"
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 256 256">
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                className="stroke-[#F1E8D3] dark:stroke-[#0F3125]"
                strokeWidth="10"
              />
              <circle
                cx="128"
                cy="128"
                r={radius}
                fill="none"
                className={
                  completedGoal
                    ? 'stroke-[#8E6312] dark:stroke-[#E6BD58] transition-all duration-200'
                    : 'stroke-[#073F2C] dark:stroke-[#E6BD58] transition-all duration-200'
                }
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="relative flex flex-col items-center justify-center space-y-1">
              <span className="font-mono-num text-6xl font-medium text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
                {tasbih.count}
              </span>
              <span className="text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums">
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
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Undo
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={tasbih.count === 0}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 disabled:opacity-40"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
            <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-xl">
              {[33, 34, 99, 100].map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => setTasbih((prev) => ({ ...prev, target }))}
                  className={`min-h-[34px] px-3 rounded-lg text-xs font-mono-num transition-colors ${
                    tasbih.target === target
                      ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                      : 'text-[#526258] dark:text-[#A6B9AF]'
                  }`}
                >
                  {target}
                </button>
              ))}
            </div>
          </div>
          <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
            Tap the circle, press Space, or pick any of the 99 Names of Allah below.
          </p>
        </div>

        {/* Dhikr Presets */}
        <div className="lg:col-span-5 bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 overflow-hidden flex flex-col">
          <div className="p-3 border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 flex items-center gap-1.5 overflow-x-auto">
            {(
              ['All', 'Respect & Honor', 'Barakah', 'Essential', 'Peace & Protection'] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setDhikrCategory(cat)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  dhikrCategory === cat
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                    : 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
                }`}
              >
                {cat === 'Peace & Protection' ? 'Peace' : cat}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18 max-h-[540px] overflow-y-auto">
            {filteredPresets.map((preset) => {
              const active = !selectedName && preset.id === tasbih.presetId;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectPreset(preset.id, preset.defaultTarget)}
                  className={`w-full p-4 sm:px-5 text-left transition-colors flex items-center justify-between gap-3 cursor-pointer ${
                    active
                      ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15'
                      : 'hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125]'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                      {preset.transliteration}
                    </p>
                    <p className="text-xs text-[#526258] dark:text-[#A6B9AF] leading-snug">
                      {preset.meaning} · {preset.defaultTarget}×
                    </p>
                    {preset.category && preset.category !== 'Essential' && (
                      <p className="text-[11px] font-medium text-[#8E6312] dark:text-[#E6BD58] mt-0.5">
                        {preset.category}
                      </p>
                    )}
                  </div>
                  <p
                    dir="rtl"
                    className="font-arabic text-xl text-[#073F2C] dark:text-[#F6DC84] shrink-0 text-right max-w-[44%] leading-relaxed"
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
        <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#073F2C]/20 dark:border-[#E6BD58]/30 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
                Asma ul Husna · Traditional Human Recitation
              </p>
              <div className="flex flex-wrap items-baseline gap-3">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  All 99 Names of Allah
                </h2>
                <span
                  dir="rtl"
                  className="font-arabic text-xl text-[#8E6312] dark:text-[#E6BD58]"
                >
                  أسماء الله الحسنى
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF]">
                Listen to the full human audio recitation while reciting, or tap any name below to count it on your Tasbih.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsPlayingNames((prev) => !prev)}
                className="min-h-[44px] px-5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/35 text-[#073F2C] dark:text-[#F6DC84]'
                    : 'border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
                }`}
              >
                <Repeat className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.5}
              value={currentTime}
              onChange={handleSeekAudio}
              aria-label="Seek 99 Names audio"
              className="flex-1 accent-[#073F2C] dark:accent-[#E6BD58] h-1.5 cursor-pointer"
            />
            <span className="font-mono-num text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums shrink-0">
              {formatClock(currentTime)} / {duration > 0 ? formatClock(duration) : '03:36'}
            </span>
          </div>

          {audioError && <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{audioError}</p>}
        </div>

        {/* Search Names */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-3">
            <div className="relative flex-1 sm:max-w-md" role="search">
              <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && nameQuery) {
                    setNameQuery('');
                  } else if (e.key === 'Enter' && filteredNames.length > 0) {
                    handleSelectName(filteredNames[0]);
                  }
                }}
                placeholder="Search name, meaning (mercy, peace, rizq), or 1–99…"
                aria-label="Search the 99 Names of Allah by name, meaning, Arabic, or number"
                className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-black/12 dark:border-white/15 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 dark:placeholder:text-[#A6B9AF]/70 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35 dark:focus:ring-[#E6BD58]/40 transition-shadow"
              />
              {nameQuery && (
                <button
                  type="button"
                  onClick={() => setNameQuery('')}
                  aria-label="Clear name search"
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[34px] min-h-[34px] flex items-center justify-center rounded-lg text-[#526258] hover:bg-[#F1E8D3] hover:text-[#0F2B21] dark:text-[#A6B9AF] dark:hover:bg-[#0F3125] dark:hover:text-[#F7F1E2] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <p
              aria-live="polite"
              className="text-xs font-medium text-[#526258] dark:text-[#A6B9AF] tabular-nums shrink-0"
            >
              {nameQuery.trim()
                ? `${filteredNames.length} ${filteredNames.length === 1 ? 'name' : 'names'} matched`
                : '99 names · Instant search'}
            </p>
          </div>

          {/* Quick Meaning Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {NAME_QUICK_MEANINGS.map((chip) => {
              const activeChip = nameQuery.trim().toLowerCase() === chip.toLowerCase();
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setNameQuery(activeChip ? '' : chip)}
                  className={`min-h-[32px] px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeChip
                      ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-[#073F2C] dark:border-[#E6BD58]'
                      : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:bg-[#E6EFE9] dark:hover:bg-[#0F3125]'
                  }`}
                >
                  {chip}
                </button>
              );
            })}
          </div>
        </div>

        {/* 99 Names Grid */}
        {filteredNames.length === 0 ? (
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-6 text-center space-y-3">
            <p className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2]">
              No name matched “{nameQuery.trim()}”.
            </p>
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
              Try searching a meaning like mercy, forgiveness, peace, rizq, guidance, love, or a number from 1 to 99.
            </p>
            <button
              type="button"
              onClick={() => setNameQuery('')}
              className="min-h-[38px] px-4 rounded-lg bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold cursor-pointer"
            >
              Show all 99 names
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredNames.map((item) => {
              const active = selectedName?.number === item.number;
              return (
                <button
                  key={item.number}
                  type="button"
                  onClick={() => handleSelectName(item)}
                  className={`p-4 rounded-2xl border text-left transition-all duration-150 flex items-center justify-between gap-3 cursor-pointer active-press ${
                    active
                      ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 border-[#073F2C]/40 dark:border-[#E6BD58]/45'
                      : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/25 dark:border-[#E6BD58]/22 hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125]'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-mono-num text-[11px] text-[#526258] dark:text-[#A6B9AF] tabular-nums">
                      {String(item.number).padStart(2, '0')}
                    </p>
                    <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">
                      {item.transliteration}
                    </p>
                    <p className="text-xs text-[#526258] dark:text-[#A6B9AF] line-clamp-2">
                      {item.meaning}
                    </p>
                  </div>
                  <p
                    dir="rtl"
                    className="font-arabic text-2xl text-[#073F2C] dark:text-[#F6DC84] shrink-0"
                  >
                    {item.arabic}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
