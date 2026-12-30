import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gamepad2, RotateCcw, Trophy, X } from 'lucide-react';
import { WORD_ORDER_GAMES } from '../data/englishLessonsData';
import { CoachVoiceId } from '../types/english';
import { SpeakButton } from './SpeakButton';

interface SpeakingGamesModalProps {
  open: boolean;
  onClose: () => void;
  voice: CoachVoiceId;
}

export const SpeakingGamesModal: React.FC<SpeakingGamesModalProps> = ({ open, onClose, voice }) => {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const [points, setPoints] = useState(0);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const game = WORD_ORDER_GAMES[index];
  const builtSentence = picked.map((i) => game.words[i]).join(' ');

  const handleToggleWord = (wordIdx: number) => {
    if (status === 'correct') return;
    setStatus('playing');
    setPicked((prev) =>
      prev.includes(wordIdx) ? prev.filter((i) => i !== wordIdx) : [...prev, wordIdx]
    );
  };

  const handleCheck = () => {
    const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    if (clean(builtSentence) === clean(game.answer)) {
      setStatus('correct');
      setPoints((p) => p + 25);
    } else {
      setStatus('wrong');
    }
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % WORD_ORDER_GAMES.length);
    setPicked([]);
    setStatus('playing');
  };

  const handleResetRound = () => {
    setPicked([]);
    setStatus('playing');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Speaking Games sentence builder"
      className="fixed inset-0 z-50 bg-[#040B1A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-gradient-to-b from-[#07183B] to-[#040E24] text-white rounded-3xl border border-[#F59E0B]/35 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F59E0B]/20 text-[#FBBF24] flex items-center justify-center">
              <Gamepad2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">Speaking Games</h2>
              <p className="text-[11px] text-[#CBD5E1]">Tap words in order to build the sentence</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#FBBF24] tabular-nums">
              <Trophy className="w-3.5 h-3.5" />
              {points} pts
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close speaking games"
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
            <span>
              Round {index + 1} of {WORD_ORDER_GAMES.length} · {game.level}
            </span>
            <SpeakButton text={game.answer} voice={voice} compact label="Hear answer" />
          </div>

          <p className="text-sm font-medium text-[#7DD3FC]">Goal: {game.hint}</p>

          {/* Answer Box */}
          <div
            className={`min-h-[68px] rounded-2xl border p-3.5 flex flex-wrap items-center gap-2 ${
              status === 'correct'
                ? 'bg-[#064E3B]/40 border-[#10B981]/60'
                : status === 'wrong'
                  ? 'bg-[#7F1D1D]/30 border-[#EF4444]/60'
                  : 'bg-[#04102A] border-white/15'
            }`}
          >
            {picked.length === 0 ? (
              <span className="text-xs text-[#94A3B8]">Tap the words below in order…</span>
            ) : (
              picked.map((wordIdx) => (
                <button
                  key={wordIdx}
                  type="button"
                  onClick={() => handleToggleWord(wordIdx)}
                  className="min-h-[34px] px-3 rounded-xl bg-[#2563EB] text-white text-sm font-medium cursor-pointer"
                >
                  {game.words[wordIdx]}
                </button>
              ))
            )}
          </div>

          {/* Word Bank */}
          <div className="flex flex-wrap gap-2">
            {game.words.map((word, wordIdx) => {
              const used = picked.includes(wordIdx);
              return (
                <button
                  key={`${word}-${wordIdx}`}
                  type="button"
                  disabled={used}
                  onClick={() => handleToggleWord(wordIdx)}
                  className={`min-h-[38px] px-3.5 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                    used
                      ? 'bg-white/5 border-white/5 text-white/25 cursor-default'
                      : 'bg-[#0B204A] hover:bg-[#13326D] border-[#38BDF8]/30 text-white'
                  }`}
                >
                  {word}
                </button>
              );
            })}
          </div>

          {status === 'correct' && (
            <div className="flex items-center gap-2 text-sm text-[#34D399] font-medium">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Great job! +25 points — try saying it out loud!</span>
            </div>
          )}

          {status === 'wrong' && (
            <p className="text-xs text-[#FCA5A5]">
              Almost there! Tap Clear or rearrange the words to match the natural order.
            </p>
          )}

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetRound}
              className="min-h-[40px] px-3.5 rounded-xl border border-white/15 text-xs font-medium text-[#CBD5E1] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Clear
            </button>

            {status === 'correct' ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[42px] px-5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#04102A] text-sm font-semibold cursor-pointer"
              >
                Next Round →
              </button>
            ) : (
              <button
                type="button"
                disabled={picked.length !== game.words.length}
                onClick={handleCheck}
                className="min-h-[42px] px-5 rounded-xl bg-[#F59E0B] hover:bg-[#D97706] text-[#04102A] text-sm font-semibold cursor-pointer disabled:opacity-40"
              >
                Check Answer
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
