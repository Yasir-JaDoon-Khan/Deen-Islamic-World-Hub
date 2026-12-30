import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Headphones,
  Languages,
  Mic,
  RotateCcw,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import scenarioImg from '../assets/images/scenario_conversation_1798547561862.jpg';
import airportImg from '../assets/images/scene_airport_hotel_1798551761108.jpg';
import interviewImg from '../assets/images/scene_job_interview_1798551761108.jpg';
import doctorImg from '../assets/images/scene_doctor_visit_1798551761610.jpg';
import restaurantImg from '../assets/images/scene_restaurant_dining_1798551761019.jpg';
import studyStudioImg from '../assets/images/hero_speaking_studio_1798547562540.jpg';
import { QUICK_ENGLISH_QUIZ, SPEAKING_SCENARIOS } from '../data/englishData';
import { SCENARIO_DIALOGUES } from '../data/scenarioDialogues';
import { CoachVoiceId, EnglishLevel, SpeakingScenario } from '../types/english';
import { playTextWithAiVoice, SpeakButton, stopActiveSpeech, unlockSharedAudio } from './SpeakButton';
import { TranslatorModal } from './TranslatorModal';

const TEACHER_AVATAR = '/src/assets/images/hero_ai_teacher_1798552586437.jpg';

const SCENARIO_IMAGES: Record<string, { src: string; alt: string }> = {
  'coffee-shop': {
    src: scenarioImg,
    alt: 'Warm neighborhood cafe table with two coffees for waiter and woman dialogue',
  },
  'daily-small-talk': {
    src: restaurantImg,
    alt: 'Friendly people chatting warmly and smiling over casual conversation',
  },
  'airport-checkin': {
    src: airportImg,
    alt: 'Traveler handing a passport at a bright international airport check-in counter',
  },
  'doctor-visit': {
    src: doctorImg,
    alt: 'Friendly doctor and patient speaking comfortably in a modern clinic',
  },
  'dining-out': {
    src: restaurantImg,
    alt: 'Server taking an order from smiling guests at a cozy restaurant table',
  },
  'job-interview': {
    src: interviewImg,
    alt: 'Two smiling professionals talking across a desk during a job interview',
  },
  'business-qa': {
    src: interviewImg,
    alt: 'Colleagues discussing plans and questions inside a bright glass office',
  },
  'ielts-part-2': {
    src: studyStudioImg,
    alt: 'Clean speaking desk with microphone and notebook for IELTS exam prep',
  },
};

const MINI_WAVEFORM = [12, 22, 16, 28, 18, 24, 14, 20, 12];

interface EnglishScenariosViewProps {
  level?: EnglishLevel;
  voice: CoachVoiceId;
  completedIds: string[];
  onStartScenario: (scenario: SpeakingScenario) => void;
}

export const EnglishScenariosView: React.FC<EnglishScenariosViewProps> = ({
  level = 'Intermediate',
  voice,
  completedIds,
  onStartScenario,
}) => {
  const [section, setSection] = useState<'roleplay' | 'quiz'>('roleplay');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [openDialogueId, setOpenDialogueId] = useState<string | null>(null);
  const [readerTab, setReaderTab] = useState<'lines' | 'paragraph'>('lines');
  const [showTranslator, setShowTranslator] = useState(false);
  const [translatorText, setTranslatorText] = useState('');
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  const openTranslatorWith = (text = '') => {
    setTranslatorText(text);
    setShowTranslator(true);
  };

  const openDialogue = (id: string, tab: 'lines' | 'paragraph' = 'lines') => {
    setReaderTab(tab);
    setOpenDialogueId(id);
    setSpeakingIdx(null);
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = QUICK_ENGLISH_QUIZ.filter((q) => answers[q.id] === q.correctIndex).length;

  const coffeeDialogue = SCENARIO_DIALOGUES['coffee-shop'];
  const coffeeScript = coffeeDialogue?.byLevel[level];

  const activeScenario = openDialogueId
    ? SPEAKING_SCENARIOS.find((s) => s.id === openDialogueId) || null
    : null;
  const activeDialogue = openDialogueId ? SCENARIO_DIALOGUES[openDialogueId] || null : null;
  const activeScript = useMemo(
    () => (activeDialogue ? activeDialogue.byLevel[level] : null),
    [activeDialogue, level]
  );

  const handlePlayLine = async (text: string, idx: number) => {
    unlockSharedAudio();
    if (speakingIdx === idx) {
      stopActiveSpeech();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    await playTextWithAiVoice(text, voice, false, {
      onEnd: () => setSpeakingIdx((curr) => (curr === idx ? null : curr)),
      onBlocked: () => setSpeakingIdx(null),
    });
  };

  const handleListenAgain = async () => {
    if (!activeScript) return;
    unlockSharedAudio();
    const targetIdx = speakingIdx !== null ? speakingIdx : 0;
    const text =
      readerTab === 'paragraph'
        ? activeScript.paragraph
        : activeScript.lines[targetIdx]?.text || activeScript.paragraph;
    setSpeakingIdx(readerTab === 'paragraph' ? -1 : targetIdx);
    await playTextWithAiVoice(text, voice, false, {
      onEnd: () => setSpeakingIdx(null),
      onBlocked: () => setSpeakingIdx(null),
    });
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header Split */}
      <section className="rounded-3xl border border-[#0F172A]/8 dark:border-white/10 bg-gradient-to-br from-[#EFF6FF] via-white to-[#F8FAFC] dark:from-[#142342] dark:via-[#11192B] dark:to-[#0C1220] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch shadow-xs">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
              Level: {level} (change inside Settings)
            </p>
            <button
              type="button"
              onClick={() => openTranslatorWith('')}
              className="min-h-[34px] px-3 rounded-xl bg-[#EFF6FF] dark:bg-[#2563EB]/20 border border-[#2563EB]/25 text-xs font-semibold text-[#1D4ED8] dark:text-[#7DD3FC] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Languages className="w-3.5 h-3.5" />
              Translate
            </button>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
            Practice real-life English conversations
          </h1>
          <p className="text-[15px] leading-relaxed text-[#475569] dark:text-[#94A3B8] max-w-2xl">
            Tap any scenario card to open its ordered two-person dialogue with audio playback and matching speaking paragraph.
          </p>
        </div>

        <div className="lg:col-span-5">
          <div className="h-full min-h-[200px] rounded-2xl overflow-hidden bg-[#E2E8F0] dark:bg-[#1C263F] border border-[#0F172A]/10 dark:border-white/10">
            <img
              src={scenarioImg}
              alt="Sunlit cafe table with two lattes and a notebook for conversation practice"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Section Switcher (Beginner/Intermediate/Advanced selector moved to Settings only) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#1C263F] rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setSection('roleplay')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              section === 'roleplay'
                ? 'bg-white dark:bg-[#131B2E] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            Roleplay ({SPEAKING_SCENARIOS.length})
          </button>
          <button
            type="button"
            onClick={() => setSection('quiz')}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              section === 'quiz'
                ? 'bg-white dark:bg-[#131B2E] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            Quick Quiz ({QUICK_ENGLISH_QUIZ.length})
          </button>
        </div>

        {section === 'quiz' && (
          <div className="flex items-center gap-3 text-xs sm:text-sm">
            <span className="font-mono-num text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
              Score: {correctCount}/{QUICK_ENGLISH_QUIZ.length}
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="min-h-[36px] px-3 rounded-lg border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset quiz
              </button>
            )}
          </div>
        )}
      </div>

      {/* Featured Coffee Shop Dialogue Spotlight (tap to open full ordered dialogue) */}
      {section === 'roleplay' && coffeeDialogue && coffeeScript && (
        <section
          role="button"
          tabIndex={0}
          onClick={() => openDialogue('coffee-shop', 'lines')}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              openDialogue('coffee-shop', 'lines');
            }
          }}
          className="rounded-3xl bg-gradient-to-br from-[#061128] via-[#0B1E42] to-[#0E2B5C] border border-[#38BDF8]/25 hover:border-[#38BDF8]/60 p-5 sm:p-7 text-white grid grid-cols-1 lg:grid-cols-12 gap-6 items-center shadow-lg cursor-pointer transition-all"
        >
          <div className="lg:col-span-5 space-y-3">
            <div className="h-52 sm:h-60 rounded-2xl overflow-hidden border border-white/10">
              <img
                src={scenarioImg}
                alt="Waiter and woman speaking about coffee in a sunlit cafe"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="rounded-xl bg-[#040E24]/80 border border-white/10 px-3.5 py-2.5 space-y-1 text-xs text-[#E2E8F0]">
              {coffeeScript.lines.slice(0, 2).map((line, i) => (
                <p key={i} className="leading-snug">
                  <span className="font-semibold text-[#7DD3FC]">{line.speaker}.</span> “{line.text}”
                </p>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3.5">
            <p className="text-xs font-medium text-[#7DD3FC]">
              {level} · {coffeeScript.lines.length} sentences + paragraph
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              {coffeeDialogue.title}
            </h2>
            <p className="text-sm leading-relaxed text-[#CBD5E1]">{coffeeScript.paragraph}</p>
            <div
              className="flex flex-wrap items-center gap-2.5 pt-1"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => openDialogue('coffee-shop', 'lines')}
                className="min-h-[42px] px-4 rounded-xl bg-[#2563EB] hover:bg-[#3B82F6] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <BookOpenText className="w-4 h-4" />
                Open {coffeeScript.lines.length}-line dialogue
              </button>
              <SpeakButton text={coffeeScript.paragraph} voice={voice} label="Hear paragraph" />
            </div>
          </div>
        </section>
      )}

      {/* Roleplay Grid — tapping any card opens its ordered dialogue chat directly */}
      {section === 'roleplay' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {SPEAKING_SCENARIOS.map((scenario, idx) => {
            const done = completedIds.includes(scenario.id);
            const sceneVisual = SCENARIO_IMAGES[scenario.id] || {
              src: scenarioImg,
              alt: scenario.title,
            };
            const dialogue = SCENARIO_DIALOGUES[scenario.id];
            const levelScript = dialogue?.byLevel[level];
            const openingLine = levelScript?.lines[0];

            return (
              <article
                key={scenario.id}
                role="button"
                tabIndex={0}
                onClick={() => openDialogue(scenario.id, 'lines')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openDialogue(scenario.id, 'lines');
                  }
                }}
                className="bg-white dark:bg-[#0D1A33] rounded-2xl overflow-hidden border border-[#0F172A]/10 dark:border-white/10 hover:border-[#2563EB]/55 dark:hover:border-[#38BDF8]/55 flex flex-col justify-between transition-all hover:shadow-md cursor-pointer"
              >
                <div className="relative h-44 sm:h-52 w-full overflow-hidden bg-[#E2E8F0] dark:bg-[#132544]">
                  <img
                    src={sceneVisual.src}
                    alt={sceneVisual.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-lg bg-[#04102A]/80 backdrop-blur-sm text-white text-xs font-semibold tabular-nums">
                    {idx + 1}. {scenario.category}
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                      <span className="font-medium text-[#1D4ED8] dark:text-[#7DD3FC]">
                        {level}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{scenario.durationMinutes} min</span>
                      {levelScript && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="tabular-nums">{levelScript.lines.length} sentences</span>
                        </>
                      )}
                      {done && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#059669] dark:text-[#34D399] font-medium">
                            Practiced
                          </span>
                        </>
                      )}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {scenario.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {scenario.goal}
                    </p>
                    {openingLine && (
                      <p className="text-xs text-[#475569] dark:text-[#CBD5E1] pt-1">
                        <span className="font-semibold text-[#0F172A] dark:text-white">
                          {openingLine.speaker}.
                        </span>{' '}
                        “{openingLine.text}”
                      </p>
                    )}
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => openDialogue(scenario.id, 'lines')}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <BookOpenText className="w-4 h-4" />
                      Open dialogue
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onStartScenario({
                          ...scenario,
                          level,
                          starterLine: openingLine ? openingLine.text : scenario.starterLine,
                        })
                      }
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EFF6FF] dark:bg-[#2563EB]/20 hover:bg-[#DBEAFE] dark:hover:bg-[#2563EB]/30 text-[#1D4ED8] dark:text-[#7DD3FC] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      Practice live
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {QUICK_ENGLISH_QUIZ.map((q, idx) => {
            const picked = answers[q.id];
            const hasAnswered = typeof picked === 'number';
            const correctLine = q.options[q.correctIndex];
            return (
              <article
                key={q.id}
                className="bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 p-6 space-y-4"
              >
                <div className="space-y-1">
                  <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                    Question {idx + 1} of {QUICK_ENGLISH_QUIZ.length}
                  </p>
                  <h2 className="font-display text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    {q.situation}
                  </h2>
                </div>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = picked === optIdx;
                    const isCorrect = optIdx === q.correctIndex;
                    let cls =
                      'bg-[#F8FAFC] dark:bg-[#0C1220] border-[#0F172A]/10 dark:border-white/12 hover:border-[#1D4ED8]/40 text-[#0F172A] dark:text-[#F1F5F9]';
                    if (hasAnswered) {
                      if (isCorrect) {
                        cls =
                          'bg-[#ECFDF5] dark:bg-[#064E3B]/40 border-[#059669]/40 text-[#065F46] dark:text-[#6EE7B7]';
                      } else if (isSelected) {
                        cls =
                          'bg-[#FEF2F2] dark:bg-[#7F1D1D]/35 border-[#DC2626]/40 text-[#991B1B] dark:text-[#FCA5A5]';
                      } else {
                        cls =
                          'bg-[#F8FAFC] dark:bg-[#0C1220] border-[#0F172A]/8 dark:border-white/8 text-[#475569] dark:text-[#94A3B8] opacity-75';
                      }
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                        className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl border text-left text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${cls}`}
                      >
                        <span>{opt}</span>
                        {hasAnswered && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        )}
                        {hasAnswered && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {hasAnswered && (
                  <div className="pt-2 border-t border-[#0F172A]/8 dark:border-white/8 space-y-2.5">
                    <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {q.explanation}
                    </p>
                    <SpeakButton text={correctLine} voice={voice} compact label="Hear best answer" />
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Full-Screen Royal-Navy Ordered Dialogue Reader (matches Screenshot_20261229-191732) */}
      {activeScenario && activeDialogue && activeScript && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeDialogue.title}
          className="fixed inset-0 z-50 bg-gradient-to-b from-[#040E24] via-[#071A40] to-[#040B1A] text-white flex flex-col"
        >
          {/* Top Bar */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-[#7DD3FC]">
                {level} · {activeDialogue.participants[0]} &amp; {activeDialogue.participants[1]} ·{' '}
                {activeScript.lines.length} lines
              </p>
              <h2 className="font-display text-base sm:text-xl font-semibold truncate">
                {activeDialogue.title}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => openTranslatorWith(activeScript.paragraph)}
                aria-label="Translate dialogue"
                className="min-h-[36px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-[#7DD3FC] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Translate</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopActiveSpeech();
                  setSpeakingIdx(null);
                  setOpenDialogueId(null);
                }}
                aria-label="Close dialogue"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Script / Paragraph Toggle */}
          <div className="px-4 sm:px-6 pt-3 pb-2 flex items-center justify-center shrink-0">
            <div className="flex items-center gap-1 p-1 bg-white/8 rounded-xl border border-white/10">
              <button
                type="button"
                onClick={() => setReaderTab('lines')}
                className={`min-h-[32px] px-4 rounded-lg text-xs font-semibold cursor-pointer ${
                  readerTab === 'lines' ? 'bg-[#2563EB] text-white' : 'text-[#CBD5E1]'
                }`}
              >
                Ordered Dialogue ({activeScript.lines.length})
              </button>
              <button
                type="button"
                onClick={() => setReaderTab('paragraph')}
                className={`min-h-[32px] px-4 rounded-lg text-xs font-semibold cursor-pointer ${
                  readerTab === 'paragraph' ? 'bg-[#2563EB] text-white' : 'text-[#CBD5E1]'
                }`}
              >
                Speaking Paragraph
              </button>
            </div>
          </div>

          {/* Scrollable Alternating Chat Bubbles matching Screenshot_20261229-191732 */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-3.5 max-w-2xl w-full mx-auto">
            {readerTab === 'lines' ? (
              activeScript.lines.map((line, idx) => {
                const isFirstSpeaker = line.speaker === activeDialogue.participants[0];
                const isActive = speakingIdx === idx;
                return (
                  <div
                    key={`${level}-${idx}`}
                    className={`flex items-end gap-2.5 ${
                      isFirstSpeaker ? 'justify-start' : 'justify-end'
                    }`}
                  >
                    {isFirstSpeaker && (
                      <div className="w-9 h-9 rounded-full overflow-hidden border border-[#7DD3FC]/50 shrink-0 bg-[#0B204A]">
                        <img
                          src={TEACHER_AVATAR}
                          alt={line.speaker}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-[center_14%]"
                        />
                      </div>
                    )}

                    <div
                      className={`max-w-[78%] sm:max-w-[72%] rounded-2xl px-4 py-2.5 flex items-center gap-3 shadow-md ${
                        isFirstSpeaker
                          ? 'bg-[#ECEBF8] text-[#0F172A] rounded-bl-sm'
                          : 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white rounded-br-sm'
                      } ${isActive ? 'ring-2 ring-[#38BDF8]' : ''}`}
                    >
                      <p className="text-sm sm:text-[15px] leading-snug flex-1">
                        <span
                          className={`font-semibold ${
                            isFirstSpeaker ? 'text-[#1D4ED8]' : 'text-[#BAE6FD]'
                          }`}
                        >
                          {line.speaker}.
                        </span>{' '}
                        {line.text}
                      </p>

                      <button
                        type="button"
                        onClick={() => void handlePlayLine(line.text, idx)}
                        aria-label={`Play line ${idx + 1}`}
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 ${
                          isFirstSpeaker
                            ? 'bg-[#93B4F5] hover:bg-[#7BA4F3] text-[#0B1E42]'
                            : 'bg-white/25 hover:bg-white/35 text-white'
                        }`}
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>

                    {!isFirstSpeaker && (
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#38BDF8] to-[#1D4ED8] border border-white/35 flex items-center justify-center text-xs font-bold text-white shrink-0">
                        {line.speaker.slice(0, 1)}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="rounded-3xl bg-[#0A1E47]/90 border border-[#38BDF8]/30 p-5 sm:p-6 space-y-4">
                <p className="text-xs font-medium text-[#7DD3FC]">
                  {level} speaking paragraph · {activeDialogue.title}
                </p>
                <p className="text-base sm:text-lg leading-relaxed text-white">
                  {activeScript.paragraph}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <SpeakButton
                    text={activeScript.paragraph}
                    voice={voice}
                    label="Listen to paragraph"
                  />
                  <SpeakButton
                    text={activeScript.paragraph}
                    voice={voice}
                    slow
                    compact
                    label="0.8× Slow"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Bottom Dock matching Screenshot: Listen Again + glowing circular Mic ("Tap to speak") */}
          <div className="px-4 sm:px-6 pt-3 pb-5 border-t border-white/10 bg-[#040D21]/95 shrink-0">
            <div className="max-w-xl mx-auto flex items-center justify-center gap-4 sm:gap-6">
              <button
                type="button"
                onClick={() => void handleListenAgain()}
                className="min-h-[54px] px-4 sm:px-5 rounded-2xl bg-[#0B204A] hover:bg-[#13326D] border border-[#38BDF8]/35 flex flex-col items-center justify-center gap-1 text-xs font-medium text-white cursor-pointer shrink-0"
              >
                <Headphones className="w-5 h-5 text-[#7DD3FC]" />
                <span>Listen Again</span>
              </button>

              <div className="hidden sm:flex items-center gap-1 opacity-70" aria-hidden="true">
                {MINI_WAVEFORM.map((h, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full bg-gradient-to-t from-[#0284C7] to-[#38BDF8]"
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const opening = activeScript.lines[0]?.text || activeScenario.starterLine;
                  stopActiveSpeech();
                  setOpenDialogueId(null);
                  onStartScenario({
                    ...activeScenario,
                    level,
                    starterLine: opening,
                  });
                }}
                aria-label="Tap to speak live in this scenario"
                className="flex flex-col items-center gap-1.5 cursor-pointer group shrink-0"
              >
                <span className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full bg-gradient-to-br from-[#0EA5E9] to-[#2563EB] ring-4 ring-[#38BDF8]/40 shadow-[0_0_28px_rgba(14,165,233,0.65)] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Mic className="w-8 h-8 text-white" />
                </span>
                <span className="text-[11px] font-medium text-[#E2E8F0]">Tap to speak</span>
              </button>

              <div className="hidden sm:flex items-center gap-1 opacity-70" aria-hidden="true">
                {[...MINI_WAVEFORM].reverse().map((h, i) => (
                  <span
                    key={i}
                    className="w-1 rounded-full bg-gradient-to-t from-[#0284C7] to-[#38BDF8]"
                    style={{ height: `${h}px` }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <TranslatorModal
        open={showTranslator}
        onClose={() => setShowTranslator(false)}
        voice={voice}
        initialText={translatorText}
      />
    </div>
  );
};
