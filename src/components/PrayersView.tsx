import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  MessageCircle,
  CheckCircle2,
  Circle,
  Pause,
  Play,
} from 'lucide-react';
import {
  DAILY_PRAYER_GUIDES,
  ESSENTIAL_SURAHS,
  SALAH_STEPS,
  SPECIAL_WRITTEN_PRAYERS,
} from '../data/salahData';
import { BookmarkItem, CompanionMode, PrayerName, PrayerTimesResult } from '../types';
import { formatTime } from '../lib/prayerTimes';
import {
  getAyatulKursiAudioUrl,
  getBismillahAudioUrl,
  getRabbanaAtinaAudioUrl,
  getSurahAudioUrl,
  getTaawwudhAudioMeta,
  RECITERS,
  SurahAudioButton,
  type ReciterId,
} from './SurahAudioButton';
import { PrayerAudioButton } from './PrayerAudioButton';
import { QuranView } from './QuranView';
import { UrduNaatView } from './UrduNaatView';

// Verified real human Arabic recitations (transcribed & matched from Hisnul Muslim Audio)
const VERIFIED_SALAH_HUMAN_AUDIO: Record<string, { url: string; label: string }> = {
  takbir: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n222.mp3',
    label: 'Allahu Akbar (Human Audio)',
  },
  sana: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n24.mp3',
    label: 'Sana (Human Audio)',
  },
  ruku: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n29.mp3',
    label: 'Ruku (Human Audio)',
  },
  'qiyam-rise': {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n35.mp3',
    label: 'Rabbana lakal-hamd (Human)',
  },
  sujood: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n37.mp3',
    label: 'Sujood (Human Audio)',
  },
  jalsah: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n44.mp3',
    label: 'Jalsah (Human Audio)',
  },
  tashahhud: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n48.mp3',
    label: 'At-Tahiyyat (Human Audio)',
  },
  durood: {
    url: 'https://archive.org/download/HisnulMuslimAudio_201510/n49.mp3',
    label: 'Durood Ibrahim (Human)',
  },
};

type PrayersSubTab = 'steps' | 'daily' | 'surahs' | 'special' | 'quran' | 'naat';
type ArabicSize = 'sm' | 'md' | 'lg';

const PRAYER_ORDER: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

interface PrayersViewProps {
  prayerTimes: PrayerTimesResult;
  completedPrayers: Record<PrayerName, boolean>;
  prayerLog: Record<string, Record<PrayerName, boolean>>;
  todayKey: string;
  onTogglePrayer: (name: PrayerName) => void;
  onSetAllPrayers: (done: boolean) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}

export const PrayersView: React.FC<PrayersViewProps> = ({
  prayerTimes,
  completedPrayers,
  prayerLog,
  todayKey,
  onTogglePrayer,
  onSetAllPrayers,
  bookmarks,
  onToggleBookmark,
  onAskAi,
}) => {
  const completedCount = PRAYER_ORDER.filter((p) => completedPrayers[p]).length;
  const allDone = completedCount === 5;
  const progressPct = Math.round((completedCount / 5) * 100);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    const entry = prayerLog[key];
    const count = entry ? PRAYER_ORDER.filter((p) => entry[p]).length : 0;
    const label = d.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
    return { key, label, count, isToday: key === todayKey };
  });
  const [subTab, setSubTab] = useState<PrayersSubTab>('steps');
  const [showTranslit, setShowTranslit] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState<ArabicSize>('md');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [reciter, setReciter] = useState<ReciterId>('sd.sudais');
  const [activeAudioSurah, setActiveAudioSurah] = useState<number | null>(null);
  const [activePrayerAudioId, setActivePrayerAudioId] = useState<string | null>(null);
  const [autoAdvanceSteps, setAutoAdvanceSteps] = useState(true);
  const selectedReciterMeta = RECITERS.find((r) => r.id === reciter) ?? RECITERS[0];

  const handleStepEnded = (stepIndex: number) => {
    if (!autoAdvanceSteps) {
      setActivePrayerAudioId(null);
      return;
    }
    const nextStep = SALAH_STEPS[stepIndex + 1];
    if (nextStep) {
      setActivePrayerAudioId(nextStep.id);
    } else {
      setActivePrayerAudioId(null);
    }
  };

  const isPlayingSalahSequence =
    activePrayerAudioId !== null && SALAH_STEPS.some((s) => s.id === activePrayerAudioId);

  const arabicClass =
    arabicSize === 'sm'
      ? 'text-2xl sm:text-[28px]'
      : arabicSize === 'lg'
        ? 'text-4xl sm:text-[42px]'
        : 'text-3xl sm:text-[34px]';

  const isSaved = (id: string) => bookmarks.some((b) => b.id === id);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-2">
            Written Salah & Recitations
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F2B21] dark:text-[#F7F1E2] text-balance">
            Every prayer, written clearly to read and learn
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#526258] dark:text-[#A6B9AF]">
            Follow Salah word for word in Arabic script, pronunciation transliteration, and English meaning—from the opening Takbir to closing Salam.
          </p>
        </div>

        {/* Reading Controls */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowTranslit((v) => !v)}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showTranslit
                ? 'bg-[#073F2C] text-white border-[#073F2C] dark:bg-[#E6BD58] dark:text-[#041710] dark:border-[#E6BD58]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
            }`}
          >
            Transliteration {showTranslit ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showTranslation
                ? 'bg-[#073F2C] text-white border-[#073F2C] dark:bg-[#E6BD58] dark:text-[#041710] dark:border-[#E6BD58]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
            }`}
          >
            Meaning {showTranslation ? 'On' : 'Off'}
          </button>
          <div
            className="flex items-center p-1 rounded-lg bg-[#F1E8D3] dark:bg-[#0F3125]"
            role="group"
            aria-label="Arabic text size"
          >
            {(['sm', 'md', 'lg'] as ArabicSize[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setArabicSize(size)}
                className={`min-h-[32px] min-w-[34px] px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  arabicSize === size
                    ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#0F2B21] dark:text-[#F7F1E2] shadow-xs'
                    : 'text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
                }`}
              >
                {size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Today's 5 Prayer Progress & Mark All Done */}
      <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
              Today’s Progress · Saved Automatically
            </p>
            <h2 className="text-lg font-semibold text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
              {completedCount} of 5 prayers completed ({progressPct}%)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onSetAllPrayers(!allDone)}
            className={`active-press min-h-[38px] px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              allDone
                ? 'bg-[#F1E8D3] dark:bg-[#0F3125] text-[#234135] dark:text-[#E5DEC9] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                : 'bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {allDone ? 'Clear all 5' : 'Mark all 5 done'}
          </button>
        </div>

        {/* Progress Bar */}
        <div
          className="h-2.5 w-full rounded-full bg-[#F1E8D3] dark:bg-[#0F3125] overflow-hidden"
          role="progressbar"
          aria-valuenow={completedCount}
          aria-valuemin={0}
          aria-valuemax={5}
          aria-label="Daily prayer progress"
        >
          <div
            className="h-full rounded-full bg-[#073F2C] dark:bg-[#E6BD58] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Quick 5 toggles + 7-day history */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap gap-2">
            {PRAYER_ORDER.map((name) => {
              const done = !!completedPrayers[name];
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onTogglePrayer(name)}
                  className={`active-press min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    done
                      ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/30 dark:border-[#E6BD58]/40'
                      : 'bg-[#F8F2E4] dark:bg-[#041710] text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                  }`}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : <Circle className="w-3 h-3" />}
                  {name}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] font-medium text-[#526258] dark:text-[#A6B9AF]">
              Last 7 days:
            </span>
            <div className="flex items-center gap-1.5">
              {last7Days.map((day) => (
                <div
                  key={day.key}
                  title={`${day.label}: ${day.count}/5 prayers`}
                  className={`w-7 h-7 rounded-lg flex flex-col items-center justify-center text-[9px] font-medium border ${
                    day.count === 5
                      ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                      : day.count > 0
                        ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/25'
                        : 'bg-[#F8F2E4] dark:bg-[#041710] text-[#526258] dark:text-[#A6B9AF] border-black/10 dark:border-white/10'
                  } ${day.isToday ? 'ring-1 ring-[#073F2C] dark:ring-[#F6DC84]' : ''}`}
                >
                  <span>{day.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-xl overflow-x-auto max-w-full w-fit">
        {(
          [
            { id: 'steps', label: 'Step-by-Step Salah' },
            { id: 'daily', label: '5 Daily Prayers' },
            { id: 'surahs', label: 'Short Surahs (Audio)' },
            { id: 'special', label: 'Qunoot & Kursi' },
            { id: 'quran', label: 'Full Quran (114)' },
            { id: 'naat', label: 'Naat & Nasheed' },
          ] as Array<{ id: PrayersSubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveAudioSurah(null);
              setActivePrayerAudioId(null);
              setSubTab(tab.id);
            }}
            className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === tab.id
                ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                : 'text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Step-by-Step Salah */}
      {subTab === 'steps' && (
        <div className="space-y-4">
          <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 px-5 py-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[#0F2B21] dark:text-[#F7F1E2]">
                  Prayer Way Audio Guide · Real Human Recitations
                </p>
                <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                  Real human audio for Sana, Ruku, Sujood, Jalsah, At-Tahiyyat, Durood Ibrahim, and {selectedReciterMeta.label}’s recitation — with 0.8× slow speed to learn clearly.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAutoAdvanceSteps((v) => !v)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    autoAdvanceSteps
                      ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/15 border-[#073F2C]/25 dark:border-[#E6BD58]/35 text-[#073F2C] dark:text-[#F6DC84]'
                      : 'bg-transparent border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
                  }`}
                >
                  Auto-next {autoAdvanceSteps ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveAudioSurah(null);
                    setActivePrayerAudioId(isPlayingSalahSequence ? null : SALAH_STEPS[0].id);
                  }}
                  className="min-h-[36px] px-4 rounded-lg text-xs font-semibold bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isPlayingSalahSequence ? (
                    <>
                      <Pause className="w-3.5 h-3.5 fill-current" />
                      Stop audio
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Play steps 01–12
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
              <span className="text-[11px] font-medium text-[#526258] dark:text-[#A6B9AF] shrink-0">
                Imam-e-Kaaba / Qari voice:
              </span>
              <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-lg overflow-x-auto max-w-full">
                {RECITERS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    title={r.label}
                    onClick={() => {
                      setActivePrayerAudioId(null);
                      setReciter(r.id);
                    }}
                    className={`min-h-[30px] px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      reciter === r.id
                        ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                        : 'text-[#526258] dark:text-[#A6B9AF]'
                    }`}
                  >
                    {r.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22">
            {SALAH_STEPS.map((step, stepIndex) => {
              const saved = isSaved(step.id);
              const fullCopy = `${step.title}\n${step.arabic}\n${step.transliteration}\n${step.translation}`;
              return (
              <article key={step.id} className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#526258] dark:text-[#A6B9AF] mb-1.5">
                      <span className="font-mono-num text-[#073F2C] dark:text-[#F6DC84] font-medium">
                        {step.stepNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{step.posture}</span>
                      {step.repetitions && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{step.repetitions}</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                      {step.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF]">
                      {step.whenToSay}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(step.id, fullCopy)}
                      aria-label={`Copy ${step.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2] transition-colors"
                    >
                      {copiedId === step.id ? <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: step.id,
                          kind: 'dua',
                          title: step.title,
                          arabic: step.arabic,
                          transliteration: step.transliteration,
                          content: step.translation,
                          source: `Salah Step ${step.stepNumber} · ${step.posture}`,
                        })
                      }
                      aria-label={saved ? 'Remove bookmark' : 'Save prayer step'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Explain the meaning, pronunciation tips, and spiritual significance of "${step.title}" in Salah: ${step.transliteration}`,
                          'fiqh'
                        )
                      }
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Explain
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className={`font-arabic text-right text-[#0F2B21] dark:text-[#F7F1E2] leading-[2.2] ${arabicClass}`}
                >
                  {step.arabic}
                </p>

                <div className="space-y-2.5 max-w-3xl">
                  {showTranslit && (
                    <p className="text-[15px] italic text-[#073F2C] dark:text-[#F6DC84] leading-relaxed">
                      {step.transliteration}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-[15px] text-[#234135] dark:text-[#E5DEC9] leading-relaxed">
                      {step.translation}
                    </p>
                  )}
                  {step.note && (
                    <p className="pt-1 text-xs text-[#526258] dark:text-[#A6B9AF] leading-relaxed">
                      {step.note}
                    </p>
                  )}
                  {step.id === 'fatihah' ? (
                    <PrayerAudioButton
                      id={step.id}
                      label={`Al-Fatihah (${selectedReciterMeta.shortLabel})`}
                      audioUrl={getSurahAudioUrl(1, reciter)}
                      activeId={activePrayerAudioId}
                      onActivate={(nextId) => {
                        setActiveAudioSurah(null);
                        setActivePrayerAudioId(nextId);
                      }}
                      onEnded={() => handleStepEnded(stepIndex)}
                    />
                  ) : step.id === 'taawwudh-tasmiyah' ? (
                    (() => {
                      const taawwudhMeta = getTaawwudhAudioMeta(reciter);
                      return (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <PrayerAudioButton
                            id={`${step.id}-taawwudh`}
                            label={`Ta’awwudh (${taawwudhMeta.reciterLabel})`}
                            audioUrl={taawwudhMeta.url}
                            activeId={activePrayerAudioId}
                            onActivate={(nextId) => {
                              setActiveAudioSurah(null);
                              setActivePrayerAudioId(nextId);
                            }}
                            onEnded={() => {
                              setActiveAudioSurah(null);
                              setActivePrayerAudioId(step.id);
                            }}
                          />
                          <PrayerAudioButton
                            id={step.id}
                            label={`Bismillah (${selectedReciterMeta.shortLabel})`}
                            audioUrl={getBismillahAudioUrl(reciter)}
                            activeId={activePrayerAudioId}
                            onActivate={(nextId) => {
                              setActiveAudioSurah(null);
                              setActivePrayerAudioId(nextId);
                            }}
                            onEnded={() => handleStepEnded(stepIndex)}
                          />
                        </div>
                      );
                    })()
                  ) : step.id === 'dua-before-salam' ? (
                    <PrayerAudioButton
                      id={step.id}
                      label={`Rabbana Atina (${selectedReciterMeta.shortLabel})`}
                      audioUrl={getRabbanaAtinaAudioUrl(reciter)}
                      activeId={activePrayerAudioId}
                      onActivate={(nextId) => {
                        setActiveAudioSurah(null);
                        setActivePrayerAudioId(nextId);
                      }}
                      onEnded={() => handleStepEnded(stepIndex)}
                    />
                  ) : VERIFIED_SALAH_HUMAN_AUDIO[step.id] ? (
                    <PrayerAudioButton
                      id={step.id}
                      label={VERIFIED_SALAH_HUMAN_AUDIO[step.id].label}
                      audioUrl={VERIFIED_SALAH_HUMAN_AUDIO[step.id].url}
                      activeId={activePrayerAudioId}
                      onActivate={(nextId) => {
                        setActiveAudioSurah(null);
                        setActivePrayerAudioId(nextId);
                      }}
                      onEnded={() => handleStepEnded(stepIndex)}
                    />
                  ) : (
                    <PrayerAudioButton
                      id={step.id}
                      label={`Step ${step.stepNumber}`}
                      arabicText={step.arabic}
                      activeId={activePrayerAudioId}
                      onActivate={(nextId) => {
                        setActiveAudioSurah(null);
                        setActivePrayerAudioId(nextId);
                      }}
                      onEnded={() => handleStepEnded(stepIndex)}
                    />
                  )}
                </div>
              </article>
            );
          })}
          </div>
        </div>
      )}

      {/* 5 Daily Prayers Rak'at Breakdown */}
      {subTab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {DAILY_PRAYER_GUIDES.map((guide) => {
            const done = !!completedPrayers[guide.name];
            return (
              <article
                key={guide.name}
                className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#526258] dark:text-[#A6B9AF] mb-1">
                        <span className="font-mono-num text-[#073F2C] dark:text-[#F6DC84]">
                          {formatTime(prayerTimes[guide.name])}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{guide.timeWindow}</span>
                      </div>
                      <div className="flex items-baseline gap-3">
                        <h2 className="font-display text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                          {guide.name}
                        </h2>
                        <span className="font-arabic text-xl text-[#8E6312] dark:text-[#E6BD58]" dir="rtl">
                          {guide.arabicName}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTogglePrayer(guide.name)}
                      className={`min-h-[40px] px-3.5 py-2 flex items-center gap-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        done
                          ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#F6DC84] border-[#073F2C]/25 dark:border-[#E6BD58]/35'
                          : 'bg-transparent text-[#526258] dark:text-[#A6B9AF] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                      {done ? 'Prayed' : 'Mark prayed'}
                    </button>
                  </div>

                  <p className="text-[14px] text-[#526258] dark:text-[#A6B9AF] leading-relaxed">
                    {guide.description}
                  </p>

                  <div className="divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18 border-t border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16">
                    {guide.rakaat.map((r) => (
                      <div
                        key={r.label}
                        className="py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="text-[#0F2B21] dark:text-[#F7F1E2] font-medium">
                          {r.label}
                        </span>
                        <span className="text-xs text-[#526258] dark:text-[#A6B9AF] tabular-nums">
                          {r.type}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-[#526258] dark:text-[#A6B9AF] leading-relaxed">
                    {guide.recitationStyle}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2]">
                    {guide.totalSummary}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onAskAi(
                        `Walk me gently through praying ${guide.name} (${guide.totalSummary}), including what is recited aloud or silently and any differences across madhhabs.`,
                        'fiqh'
                      )
                    }
                    className="min-h-[38px] px-3 flex items-center gap-1.5 text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Ask AI guide
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Short Surahs for Prayer */}
      {subTab === 'surahs' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
              Imam-e-Kaaba &amp; Qari audio for Short Surahs
            </p>
            <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-lg overflow-x-auto max-w-full">
              {RECITERS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  title={r.label}
                  onClick={() => setReciter(r.id)}
                  className={`min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    reciter === r.id
                      ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                      : 'text-[#526258] dark:text-[#A6B9AF]'
                  }`}
                >
                  {r.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22">
            {ESSENTIAL_SURAHS.map((surah) => {
              const saved = isSaved(surah.id);
              const fullCopy = `${surah.name} (${surah.number})\n${surah.arabic}\n${surah.transliteration}\n${surah.translation}`;
              return (
                <article key={surah.id} className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#526258] dark:text-[#A6B9AF] mb-1">
                      <span className="font-mono-num text-[#073F2C] dark:text-[#F6DC84]">
                        Surah {surah.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{surah.meaning}</span>
                      <span aria-hidden="true">·</span>
                      <span>{surah.versesCount}</span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                        {surah.name}
                      </h2>
                      <span className="font-arabic text-xl text-[#8E6312] dark:text-[#E6BD58]" dir="rtl">
                        {surah.arabicName}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(surah.id, fullCopy)}
                      aria-label={`Copy ${surah.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors"
                    >
                      {copiedId === surah.id ? <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: surah.id,
                          kind: 'verse',
                          title: surah.name,
                          arabic: surah.arabic,
                          transliteration: surah.transliteration,
                          content: surah.translation,
                          source: `Surah ${surah.number} · ${surah.meaning}`,
                        })
                      }
                      aria-label={saved ? 'Remove bookmark' : 'Save Surah'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Share a brief reflection and key themes of ${surah.name} (Surah ${surah.number}: ${surah.meaning}).`,
                          'quran'
                        )
                      }
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Reflect
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className={`font-arabic text-right text-[#0F2B21] dark:text-[#F7F1E2] leading-[2.25] ${arabicClass}`}
                >
                  {surah.arabic}
                </p>

                <div className="space-y-2.5 max-w-3xl">
                  {showTranslit && (
                    <p className="text-[15px] italic text-[#073F2C] dark:text-[#F6DC84] leading-relaxed">
                      {surah.transliteration}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-[15px] text-[#234135] dark:text-[#E5DEC9] leading-relaxed">
                      {surah.translation}
                    </p>
                  )}
                  <p className="pt-1 text-xs text-[#526258] dark:text-[#A6B9AF]">
                    {surah.usageNote}
                  </p>
                  <SurahAudioButton
                    surahNumber={Number(surah.number)}
                    label={surah.name.replace(/^Surah\s+/, '')}
                    reciter={reciter}
                    activeSurah={activeAudioSurah}
                    onActivate={setActiveAudioSurah}
                  />
                </div>
              </article>
            );
          })}
          </div>
        </div>
      )}

      {/* Full Quran (All 114 Surahs) with Audio */}
      {subTab === 'quran' && (
        <QuranView
          bookmarks={bookmarks}
          onToggleBookmark={onToggleBookmark}
          onAskAi={onAskAi}
        />
      )}

      {/* Famous Naat, Nasheed & Hamd */}
      {subTab === 'naat' && <UrduNaatView />}

      {/* Dua Qunoot, Ayatul Kursi & Post-Salah */}
      {subTab === 'special' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
              Imam-e-Kaaba voice for Ayatul Kursi
            </p>
            <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-lg overflow-x-auto max-w-full">
              {RECITERS.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  title={r.label}
                  onClick={() => {
                    setActivePrayerAudioId(null);
                    setReciter(r.id);
                  }}
                  className={`min-h-[30px] px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    reciter === r.id
                      ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                      : 'text-[#526258] dark:text-[#A6B9AF]'
                  }`}
                >
                  {r.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22">
          {SPECIAL_WRITTEN_PRAYERS.map((item) => {
            const saved = isSaved(item.id);
            const fullCopy = `${item.title}\n${item.arabic}\n${item.transliteration}\n${item.translation}`;
            return (
              <article key={item.id} className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#526258] dark:text-[#A6B9AF] mb-1">
                      <span className="font-mono-num text-[#073F2C] dark:text-[#F6DC84]">
                        {item.stepNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.posture}</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#526258] dark:text-[#A6B9AF]">
                      {item.whenToSay}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, fullCopy)}
                      aria-label={`Copy ${item.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors"
                    >
                      {copiedId === item.id ? <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: item.id,
                          kind: 'dua',
                          title: item.title,
                          arabic: item.arabic,
                          transliteration: item.transliteration,
                          content: item.translation,
                          source: item.posture,
                        })
                      }
                      aria-label={saved ? 'Remove bookmark' : 'Save prayer'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Explain the meaning and tradition of reciting ${item.title}.`,
                          'dua'
                        )
                      }
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Explain
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className={`font-arabic text-right text-[#0F2B21] dark:text-[#F7F1E2] leading-[2.3] ${arabicClass}`}
                >
                  {item.arabic}
                </p>

                <div className="space-y-2.5 max-w-3xl">
                  {showTranslit && (
                    <p className="text-[15px] italic text-[#073F2C] dark:text-[#F6DC84] leading-relaxed">
                      {item.transliteration}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-[15px] text-[#234135] dark:text-[#E5DEC9] leading-relaxed">
                      {item.translation}
                    </p>
                  )}
                  {item.note && (
                    <p className="pt-1 text-xs text-[#526258] dark:text-[#A6B9AF]">
                      {item.note}
                    </p>
                  )}
                  {item.id === 'ayatul-kursi' ? (
                    <PrayerAudioButton
                      id={item.id}
                      label={`Ayatul Kursi (${selectedReciterMeta.shortLabel})`}
                      audioUrl={getAyatulKursiAudioUrl(reciter)}
                      activeId={activePrayerAudioId}
                      onActivate={(nextId) => {
                        setActiveAudioSurah(null);
                        setActivePrayerAudioId(nextId);
                      }}
                    />
                  ) : (
                    <PrayerAudioButton
                      id={item.id}
                      label={item.id === 'dua-qunoot' ? 'Dua Qunoot' : 'Tasbih Fatimah'}
                      arabicText={
                        item.id === 'post-salah-tasbih'
                          ? 'أَسْتَغْفِرُ اللَّهَ. سُبْحَانَ اللَّهِ. الْحَمْدُ لِلَّهِ. اللَّهُ أَكْبَرُ.'
                          : item.arabic
                      }
                      activeId={activePrayerAudioId}
                      onActivate={(nextId) => {
                        setActiveAudioSurah(null);
                        setActivePrayerAudioId(nextId);
                      }}
                    />
                  )}
                </div>
              </article>
            );
          })}
          </div>
        </div>
      )}
    </div>
  );
};
