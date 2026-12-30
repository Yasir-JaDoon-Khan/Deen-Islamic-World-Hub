import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Languages, X } from 'lucide-react';
import { ENGLISH_LESSONS } from '../data/englishLessonsData';
import { CoachVoiceId, EnglishLevel } from '../types/english';
import { SpeakButton } from './SpeakButton';

interface EnglishLessonsModalProps {
  open: boolean;
  onClose: () => void;
  voice: CoachVoiceId;
  initialLevel: EnglishLevel;
  onPracticeLesson: (prompt: string, level: EnglishLevel) => void;
  onTranslateText: (text: string) => void;
}

const LEVELS: EnglishLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const EnglishLessonsModal: React.FC<EnglishLessonsModalProps> = ({
  open,
  onClose,
  voice,
  initialLevel,
  onPracticeLesson,
  onTranslateText,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<EnglishLevel>(initialLevel);

  useEffect(() => {
    if (open) setSelectedLevel(initialLevel);
  }, [open, initialLevel]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const filtered = ENGLISH_LESSONS.filter((l) => l.level === selectedLevel);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="English Grammar and Speaking Lessons"
      className="fixed inset-0 z-50 bg-[#040B1A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[88vh] bg-gradient-to-b from-[#07183B] to-[#040E24] text-white rounded-3xl border border-[#38BDF8]/30 shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#10B981]/20 text-[#34D399] flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">English Lessons</h2>
              <p className="text-[11px] text-[#CBD5E1]">Learn grammar &amp; speaking patterns</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close English lessons"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Level Tabs */}
        <div className="px-5 py-3 border-b border-white/10 flex items-center gap-1.5">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={`min-h-[34px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                selectedLevel === lvl
                  ? 'bg-[#10B981] text-[#04102A]'
                  : 'bg-white/8 text-[#CBD5E1] hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {filtered.map((lesson) => (
            <article
              key={lesson.id}
              className="rounded-2xl bg-[#0B204A]/90 border border-white/12 p-4 sm:p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#34D399]">
                  {lesson.topic} · {lesson.level}
                </span>
              </div>
              <h3 className="font-display text-lg sm:text-xl font-semibold text-white">
                {lesson.title}
              </h3>
              <p className="text-sm leading-relaxed text-[#CBD5E1]">{lesson.rule}</p>

              <div className="rounded-xl bg-[#04102A] border border-[#38BDF8]/25 px-3.5 py-2 text-xs font-mono-num text-[#7DD3FC]">
                Pattern: {lesson.pattern}
              </div>

              <div className="space-y-2">
                {lesson.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl bg-white/5 border border-white/8 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-medium text-white">“{ex.en}”</p>
                      <p className="text-[11px] text-[#94A3B8]">{ex.tip}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <SpeakButton text={ex.en} voice={voice} compact label="Listen" />
                      <button
                        type="button"
                        onClick={() => onTranslateText(ex.en)}
                        className="min-h-[30px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#7DD3FC] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Languages className="w-3 h-3" />
                        Translate
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onPracticeLesson(lesson.practicePrompt, lesson.level);
                }}
                className="min-h-[38px] px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] text-[#04102A] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                Practice with AI Teacher
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
};
