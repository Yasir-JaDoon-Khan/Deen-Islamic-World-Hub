import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { CoachVoiceId, ProgressState } from '../types/english';
import { SpeakButton } from './SpeakButton';

interface EnglishProgressViewProps {
  progress: ProgressState;
  voice: CoachVoiceId;
  onRemovePhrase: (phrase: string) => void;
  onResetProgress: () => void;
}

export const EnglishProgressView: React.FC<EnglishProgressViewProps> = ({
  progress,
  voice,
  onRemovePhrase,
  onResetProgress,
}) => {
  const [query, setQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [noteFilter, setNoteFilter] = useState<'all' | 'mistakes'>('all');

  const filteredPhrases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return progress.savedPhrases;
    return progress.savedPhrases.filter(
      (p) => p.phrase.toLowerCase().includes(q) || p.context.toLowerCase().includes(q)
    );
  }, [progress.savedPhrases, query]);

  const mistakesList = useMemo(
    () => progress.recentFeedback.filter((entry) => Boolean(entry.corrected?.trim())),
    [progress.recentFeedback]
  );

  const visibleNotes = noteFilter === 'mistakes' ? mistakesList : progress.recentFeedback;

  // Overall progress percentage (based on turns, scenarios, and saved phrases milestones)
  const overallPct = Math.min(
    100,
    Math.round(
      ((Math.min(progress.totalTurns, 30) / 30) * 50 +
        (Math.min(progress.scenariosCompleted.length, 8) / 8) * 30 +
        (Math.min(progress.savedPhrases.length, 10) / 10) * 20)
    )
  );
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - overallPct / 100);

  const handleDownloadMistakes = () => {
    const items = mistakesList.length > 0 ? mistakesList : progress.recentFeedback;
    if (items.length === 0) return;

    const lines: string[] = [
      'SpeakFluent — Saved English Mistakes & Corrections',
      `Exported: ${new Date().toLocaleDateString()}`,
      '==================================================',
      '',
    ];

    items.forEach((entry, idx) => {
      lines.push(`${idx + 1}. ${entry.scenarioTitle} (${new Date(entry.createdAt).toLocaleDateString()})`);
      lines.push(`   You said: "${entry.said}"`);
      if (entry.corrected) {
        lines.push(`   Better:   "${entry.corrected}"`);
      }
      if (entry.tip) {
        lines.push(`   Tip:      ${entry.tip}`);
      }
      lines.push('');
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'speakfluent-mistakes.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#0F172A]/10 dark:border-white/10 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#7DD3FC]">
            Student Dashboard
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            Track your progress
          </h1>
        </div>
        {(progress.totalTurns > 0 || progress.savedPhrases.length > 0) &&
          (confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetProgress();
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#475569] dark:text-[#94A3B8] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#B91C1C] dark:hover:text-[#FCA5A5] inline-flex items-center gap-1.5 w-fit cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset stats
            </button>
          ))}
      </div>

      {/* Deep-Navy Dashboard Summary matching uploaded My Progress mockup */}
      <section className="rounded-3xl bg-gradient-to-br from-[#061128] via-[#0B1E42] to-[#0E2B5C] border border-[#38BDF8]/25 p-5 sm:p-7 text-white space-y-6 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative w-24 h-24 shrink-0">
            <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="9"
              />
              <circle
                cx="50"
                cy="50"
                r={ringRadius}
                fill="none"
                stroke="#22D3EE"
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono-num text-xl font-bold tabular-nums">{overallPct}%</span>
            </div>
          </div>

          <div className="space-y-1">
            <p className="font-display text-2xl font-bold text-[#34D399]">
              {overallPct >= 80
                ? 'Excellent!'
                : overallPct >= 40
                  ? 'Great progress!'
                  : 'Getting started!'}
            </p>
            <p className="text-sm text-[#CBD5E1]">
              {overallPct >= 40
                ? "You're on track — keep speaking every day."
                : 'Complete a speaking turn or lesson to build your score.'}
            </p>
          </div>
        </div>

        {/* 3 Highlight Stat Cards: Day Streak · Total Practice · Points */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#071636]/90 border border-white/10 p-3.5 text-center space-y-0.5">
            <p className="font-mono-num text-xl sm:text-2xl font-bold tabular-nums text-[#FB923C]">
              {progress.streakDays}
            </p>
            <p className="text-[11px] sm:text-xs text-[#CBD5E1]">Day Streak</p>
          </div>

          <div className="rounded-2xl bg-[#071636]/90 border border-white/10 p-3.5 text-center space-y-0.5">
            <p className="font-mono-num text-xl sm:text-2xl font-bold tabular-nums text-[#38BDF8]">
              {Math.max(0, ((progress.totalTurns * 2 + progress.pronunciationChecks) / 60)).toFixed(1)}h
            </p>
            <p className="text-[11px] sm:text-xs text-[#CBD5E1]">Total Practice</p>
          </div>

          <div className="rounded-2xl bg-[#071636]/90 border border-white/10 p-3.5 text-center space-y-0.5">
            <p className="font-mono-num text-xl sm:text-2xl font-bold tabular-nums text-[#FACC15]">
              {progress.totalTurns * 15 +
                progress.scenariosCompleted.length * 30 +
                progress.pronunciationChecks * 10 +
                progress.savedPhrases.length * 5}
            </p>
            <p className="text-[11px] sm:text-xs text-[#CBD5E1]">Points</p>
          </div>
        </div>

        {/* Your Skills Horizontal Progress Bars */}
        <div className="space-y-3 pt-1 border-t border-white/10">
          <h2 className="font-display text-lg font-semibold text-white">Your Skills</h2>
          <div className="space-y-2.5">
            {[
              {
                label: 'Speaking',
                pct: Math.min(100, progress.totalTurns * 6 + progress.scenariosCompleted.length * 8),
                color: 'from-[#0EA5E9] to-[#2563EB]',
              },
              {
                label: 'Listening',
                pct: Math.min(
                  100,
                  progress.scenariosCompleted.length * 12 + progress.pronunciationChecks * 8
                ),
                color: 'from-[#22C55E] to-[#10B981]',
              },
              {
                label: 'Grammar',
                pct: Math.min(
                  100,
                  progress.recentFeedback.length > 0
                    ? Math.round(
                        (progress.recentFeedback.filter((f) => !f.corrected).length /
                          progress.recentFeedback.length) *
                          100
                      )
                    : 0
                ),
                color: 'from-[#F97316] to-[#F59E0B]',
              },
              {
                label: 'Vocabulary',
                pct: Math.min(100, progress.savedPhrases.length * 12 + progress.totalTurns * 4),
                color: 'from-[#A855F7] to-[#6366F1]',
              },
            ].map((skill) => (
              <div key={skill.label} className="grid grid-cols-[84px_1fr_42px] items-center gap-3">
                <span className="text-xs sm:text-sm text-[#E2E8F0]">{skill.label}</span>
                <div className="h-2.5 rounded-full bg-white/12 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${skill.color} transition-all duration-500`}
                    style={{ width: `${skill.pct}%` }}
                  />
                </div>
                <span className="font-mono-num text-xs text-[#CBD5E1] text-right tabular-nums">
                  {skill.pct}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Saved Mistake List & Coaching Notes with Download */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Mistake review &amp; coaching notes
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Review your corrected sentences or download them for offline study.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#0D1A33] rounded-xl">
              <button
                type="button"
                onClick={() => setNoteFilter('all')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  noteFilter === 'all'
                    ? 'bg-white dark:bg-[#2563EB] text-[#0F172A] dark:text-white shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                All notes ({progress.recentFeedback.length})
              </button>
              <button
                type="button"
                onClick={() => setNoteFilter('mistakes')}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                  noteFilter === 'mistakes'
                    ? 'bg-white dark:bg-[#2563EB] text-[#0F172A] dark:text-white shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                Mistakes ({mistakesList.length})
              </button>
            </div>

            {progress.recentFeedback.length > 0 && (
              <button
                type="button"
                onClick={handleDownloadMistakes}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Download list
              </button>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0D1A33] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 divide-y divide-[#0F172A]/8 dark:divide-white/8">
          {visibleNotes.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
              {noteFilter === 'mistakes'
                ? 'No grammar corrections logged yet. Keep speaking with your AI teacher!'
                : 'Start a speaking session and your latest grammar tips will appear here.'}
            </div>
          ) : (
            visibleNotes.slice(0, 20).map((entry) => (
              <div key={entry.id} className="p-5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {entry.scenarioTitle} · {new Date(entry.createdAt).toLocaleDateString()}
                  </p>
                  {entry.corrected && (
                    <SpeakButton text={entry.corrected} voice={voice} compact label="Hear polish" />
                  )}
                </div>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  You said:{' '}
                  <span className="text-[#0F172A] dark:text-[#F1F5F9]">“{entry.said}”</span>
                </p>
                {entry.corrected && (
                  <p className="text-sm font-medium text-[#059669] dark:text-[#34D399]">
                    Better: “{entry.corrected}”
                  </p>
                )}
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{entry.tip}</p>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Saved Phrasebook */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Saved phrasebook
            </h2>
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
              Replay natural expressions from your conversations and pronunciation drills.
            </p>
          </div>
          {progress.savedPhrases.length > 0 && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#475569] dark:text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search saved phrases…"
                className="w-full min-h-[40px] pl-9 pr-9 rounded-xl bg-white dark:bg-[#0D1A33] border border-[#0F172A]/12 dark:border-white/15 text-sm text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/35"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#475569] dark:text-[#94A3B8]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#0D1A33] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 divide-y divide-[#0F172A]/8 dark:divide-white/8">
          {filteredPhrases.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#475569] dark:text-[#94A3B8]">
              {progress.savedPhrases.length === 0
                ? 'No saved phrases yet. Tap Save on any suggested phrase during Practice or Pronunciation.'
                : `No saved phrases matched “${query}”.`}
            </div>
          ) : (
            filteredPhrases.map((item) => (
              <div
                key={item.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <p className="text-[15px] font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    “{item.phrase}”
                  </p>
                  <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                    {item.context} · {new Date(item.savedAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <SpeakButton text={item.phrase} voice={voice} compact label="Listen" />
                  <SpeakButton text={item.phrase} voice={voice} slow compact label="0.8×" />
                  <button
                    type="button"
                    onClick={() => onRemovePhrase(item.phrase)}
                    aria-label="Remove saved phrase"
                    className="min-h-[32px] min-w-[32px] rounded-lg border border-[#0F172A]/10 dark:border-white/15 flex items-center justify-center text-[#475569] hover:text-[#B91C1C] dark:text-[#94A3B8] dark:hover:text-[#FCA5A5] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
