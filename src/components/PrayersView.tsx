import React, { useState } from 'react';
import { Bookmark, Check, Copy, MessageCircle, CheckCircle2, Circle } from 'lucide-react';
import {
  DAILY_PRAYER_GUIDES,
  ESSENTIAL_SURAHS,
  SALAH_STEPS,
  SPECIAL_WRITTEN_PRAYERS,
} from '../data/salahData';
import { BookmarkItem, CompanionMode, PrayerName, PrayerTimesResult } from '../types';
import { formatTime } from '../lib/prayerTimes';

type PrayersSubTab = 'steps' | 'daily' | 'surahs' | 'special';
type ArabicSize = 'sm' | 'md' | 'lg';

interface PrayersViewProps {
  prayerTimes: PrayerTimesResult;
  completedPrayers: Record<PrayerName, boolean>;
  onTogglePrayer: (name: PrayerName) => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}

export const PrayersView: React.FC<PrayersViewProps> = ({
  prayerTimes,
  completedPrayers,
  onTogglePrayer,
  bookmarks,
  onToggleBookmark,
  onAskAi,
}) => {
  const [subTab, setSubTab] = useState<PrayersSubTab>('steps');
  const [showTranslit, setShowTranslit] = useState(true);
  const [showTranslation, setShowTranslation] = useState(true);
  const [arabicSize, setArabicSize] = useState<ArabicSize>('md');
  const [copiedId, setCopiedId] = useState<string | null>(null);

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
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between border-b border-black/[0.08] dark:border-white/[0.1] pb-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-2">
            Written Salah & Recitations
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#17211E] dark:text-[#ECF0EE] text-balance">
            Every prayer, written clearly to read and learn
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#56635F] dark:text-[#98A6A1]">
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
                ? 'bg-[#0F5149] text-white border-[#0F5149] dark:bg-[#5FA89A] dark:text-[#0D1412] dark:border-[#5FA89A]'
                : 'bg-white dark:bg-[#141E1B] text-[#56635F] dark:text-[#98A6A1] border-black/10 dark:border-white/15 hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
            }`}
          >
            Transliteration {showTranslit ? 'On' : 'Off'}
          </button>
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showTranslation
                ? 'bg-[#0F5149] text-white border-[#0F5149] dark:bg-[#5FA89A] dark:text-[#0D1412] dark:border-[#5FA89A]'
                : 'bg-white dark:bg-[#141E1B] text-[#56635F] dark:text-[#98A6A1] border-black/10 dark:border-white/15 hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
            }`}
          >
            Meaning {showTranslation ? 'On' : 'Off'}
          </button>
          <div
            className="flex items-center p-1 rounded-lg bg-[#EFF2F0] dark:bg-[#1B2724]"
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
                    ? 'bg-white dark:bg-[#141E1B] text-[#17211E] dark:text-[#ECF0EE] shadow-xs'
                    : 'text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
                }`}
              >
                {size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl overflow-x-auto max-w-full w-fit">
        {(
          [
            { id: 'steps', label: 'Step-by-Step Salah' },
            { id: 'daily', label: '5 Daily Prayers' },
            { id: 'surahs', label: 'Short Surahs' },
            { id: 'special', label: 'Qunoot & Kursi' },
          ] as Array<{ id: PrayersSubTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSubTab(tab.id)}
            className={`min-h-[40px] px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              subTab === tab.id
                ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                : 'text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Step-by-Step Salah */}
      {subTab === 'steps' && (
        <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1]">
          {SALAH_STEPS.map((step) => {
            const saved = isSaved(step.id);
            const fullCopy = `${step.title}\n${step.arabic}\n${step.transliteration}\n${step.translation}`;
            return (
              <article key={step.id} className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#56635F] dark:text-[#98A6A1] mb-1.5">
                      <span className="font-mono-num text-[#0F5149] dark:text-[#74B8AB] font-medium">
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
                    <h2 className="font-display text-2xl sm:text-[28px] font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                      {step.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#56635F] dark:text-[#98A6A1]">
                      {step.whenToSay}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(step.id, fullCopy)}
                      aria-label={`Copy ${step.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] hover:text-[#17211E] dark:hover:text-[#ECF0EE] transition-colors"
                    >
                      {copiedId === step.id ? <Check className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB]" /> : <Copy className="w-4 h-4" />}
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
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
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
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Explain
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className={`font-arabic text-right text-[#17211E] dark:text-[#ECF0EE] leading-[2.2] ${arabicClass}`}
                >
                  {step.arabic}
                </p>

                <div className="space-y-2.5 max-w-3xl">
                  {showTranslit && (
                    <p className="text-[15px] italic text-[#0F5149] dark:text-[#74B8AB] leading-relaxed">
                      {step.transliteration}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-[15px] text-[#32403C] dark:text-[#CFD7D4] leading-relaxed">
                      {step.translation}
                    </p>
                  )}
                  {step.note && (
                    <p className="pt-1 text-xs text-[#56635F] dark:text-[#98A6A1] leading-relaxed">
                      {step.note}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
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
                className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-6 sm:p-7 flex flex-col justify-between gap-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#56635F] dark:text-[#98A6A1] mb-1">
                        <span className="font-mono-num text-[#0F5149] dark:text-[#74B8AB]">
                          {formatTime(prayerTimes[guide.name])}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{guide.timeWindow}</span>
                      </div>
                      <div className="flex items-baseline gap-3">
                        <h2 className="font-display text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                          {guide.name}
                        </h2>
                        <span className="font-arabic text-xl text-[#967232] dark:text-[#C9A45C]" dir="rtl">
                          {guide.arabicName}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTogglePrayer(guide.name)}
                      className={`min-h-[40px] px-3.5 py-2 flex items-center gap-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        done
                          ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 text-[#0F5149] dark:text-[#74B8AB] border-[#0F5149]/25 dark:border-[#5FA89A]/35'
                          : 'bg-transparent text-[#56635F] dark:text-[#98A6A1] border-black/10 dark:border-white/15 hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
                      {done ? 'Prayed' : 'Mark prayed'}
                    </button>
                  </div>

                  <p className="text-[14px] text-[#56635F] dark:text-[#98A6A1] leading-relaxed">
                    {guide.description}
                  </p>

                  <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border-t border-b border-black/[0.06] dark:border-white/[0.08]">
                    {guide.rakaat.map((r) => (
                      <div
                        key={r.label}
                        className="py-2.5 flex items-center justify-between text-sm"
                      >
                        <span className="text-[#17211E] dark:text-[#ECF0EE] font-medium">
                          {r.label}
                        </span>
                        <span className="text-xs text-[#56635F] dark:text-[#98A6A1] tabular-nums">
                          {r.type}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="text-xs text-[#56635F] dark:text-[#98A6A1] leading-relaxed">
                    {guide.recitationStyle}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs font-medium text-[#17211E] dark:text-[#ECF0EE]">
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
                    className="min-h-[38px] px-3 flex items-center gap-1.5 text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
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
        <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1]">
          {ESSENTIAL_SURAHS.map((surah) => {
            const saved = isSaved(surah.id);
            const fullCopy = `${surah.name} (${surah.number})\n${surah.arabic}\n${surah.transliteration}\n${surah.translation}`;
            return (
              <article key={surah.id} className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#56635F] dark:text-[#98A6A1] mb-1">
                      <span className="font-mono-num text-[#0F5149] dark:text-[#74B8AB]">
                        Surah {surah.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{surah.meaning}</span>
                      <span aria-hidden="true">·</span>
                      <span>{surah.versesCount}</span>
                    </div>
                    <div className="flex items-baseline gap-3">
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                        {surah.name}
                      </h2>
                      <span className="font-arabic text-xl text-[#967232] dark:text-[#C9A45C]" dir="rtl">
                        {surah.arabicName}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(surah.id, fullCopy)}
                      aria-label={`Copy ${surah.name}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                    >
                      {copiedId === surah.id ? <Check className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB]" /> : <Copy className="w-4 h-4" />}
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
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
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
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Reflect
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className={`font-arabic text-right text-[#17211E] dark:text-[#ECF0EE] leading-[2.25] ${arabicClass}`}
                >
                  {surah.arabic}
                </p>

                <div className="space-y-2.5 max-w-3xl">
                  {showTranslit && (
                    <p className="text-[15px] italic text-[#0F5149] dark:text-[#74B8AB] leading-relaxed">
                      {surah.transliteration}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-[15px] text-[#32403C] dark:text-[#CFD7D4] leading-relaxed">
                      {surah.translation}
                    </p>
                  )}
                  <p className="pt-1 text-xs text-[#56635F] dark:text-[#98A6A1]">
                    {surah.usageNote}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Dua Qunoot, Ayatul Kursi & Post-Salah */}
      {subTab === 'special' && (
        <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1]">
          {SPECIAL_WRITTEN_PRAYERS.map((item) => {
            const saved = isSaved(item.id);
            const fullCopy = `${item.title}\n${item.arabic}\n${item.transliteration}\n${item.translation}`;
            return (
              <article key={item.id} className="p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#56635F] dark:text-[#98A6A1] mb-1">
                      <span className="font-mono-num text-[#0F5149] dark:text-[#74B8AB]">
                        {item.stepNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{item.posture}</span>
                    </div>
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-[#56635F] dark:text-[#98A6A1]">
                      {item.whenToSay}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(item.id, fullCopy)}
                      aria-label={`Copy ${item.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                    >
                      {copiedId === item.id ? <Check className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB]" /> : <Copy className="w-4 h-4" />}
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
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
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
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] hover:bg-[#E7F0EE] dark:hover:bg-[#5FA89A]/15 transition-colors whitespace-nowrap shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Explain
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className={`font-arabic text-right text-[#17211E] dark:text-[#ECF0EE] leading-[2.3] ${arabicClass}`}
                >
                  {item.arabic}
                </p>

                <div className="space-y-2.5 max-w-3xl">
                  {showTranslit && (
                    <p className="text-[15px] italic text-[#0F5149] dark:text-[#74B8AB] leading-relaxed">
                      {item.transliteration}
                    </p>
                  )}
                  {showTranslation && (
                    <p className="text-[15px] text-[#32403C] dark:text-[#CFD7D4] leading-relaxed">
                      {item.translation}
                    </p>
                  )}
                  {item.note && (
                    <p className="pt-1 text-xs text-[#56635F] dark:text-[#98A6A1]">
                      {item.note}
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
