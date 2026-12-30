import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
} from 'lucide-react';
import { PRONUNCIATION_DRILLS } from '../data/englishData';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import { MicrophoneControls, MicrophoneLevelBar } from './MicrophoneControls';
import {
  CoachVoiceId,
  PronunciationDrill,
  PronunciationResult,
} from '../types/english';
import { SpeakButton, unlockSharedAudio } from './SpeakButton';

interface EnglishPronunciationViewProps {
  voice: CoachVoiceId;
  savedPhrases: string[];
  onToggleSavePhrase: (phrase: string, context: string) => void;
  onRecordCheck: () => void;
}

const SOUND_GROUPS: Array<'All' | PronunciationDrill['group']> = [
  'All',
  'TH Sounds',
  'R & L',
  'V & W',
  'Stress & Linking',
];

export const EnglishPronunciationView: React.FC<EnglishPronunciationViewProps> = ({
  voice,
  savedPhrases,
  onToggleSavePhrase,
  onRecordCheck,
}) => {
  const [groupFilter, setGroupFilter] = useState<'All' | PronunciationDrill['group']>('All');
  const [selectedDrillId, setSelectedDrillId] = useState<string>(PRONUNCIATION_DRILLS[0].id);
  const [customSentence, setCustomSentence] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [result, setResult] = useState<PronunciationResult | null>(null);

  const recorder = useVoiceRecorder();

  const filteredDrills = useMemo(
    () =>
      groupFilter === 'All'
        ? PRONUNCIATION_DRILLS
        : PRONUNCIATION_DRILLS.filter((d) => d.group === groupFilter),
    [groupFilter]
  );

  const activeDrill =
    PRONUNCIATION_DRILLS.find((d) => d.id === selectedDrillId) || PRONUNCIATION_DRILLS[0];

  const targetSentence = useCustom && customSentence.trim() ? customSentence.trim() : activeDrill.sentence;
  const focusLabel = useCustom ? 'Custom Sentence' : activeDrill.group;

  const isSaved = savedPhrases.some(
    (p) => p.toLowerCase() === targetSentence.toLowerCase()
  );

  const evaluateTranscript = async (spokenTranscript: string) => {
    setChecking(true);
    setCheckError(null);
    try {
      const resp = await fetch('/api/english/pronounce', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetSentence,
          spokenTranscript,
          focusSound: focusLabel,
        }),
      });
      const data = (await resp.json()) as {
        accuracyPercent?: number;
        summary?: string;
        wordsToPractice?: Array<{ word: string; hint: string }>;
        rhythmTip?: string;
        error?: string;
      };
      if (!resp.ok) throw new Error(data.error || 'Could not evaluate pronunciation.');

      setResult({
        targetSentence,
        spokenTranscript,
        accuracyPercent: data.accuracyPercent ?? 0,
        summary: data.summary || '',
        wordsToPractice: data.wordsToPractice || [],
        rhythmTip: data.rhythmTip || '',
      });
      onRecordCheck();
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Pronunciation check failed.');
    } finally {
      setChecking(false);
    }
  };

  const handleRecordAndEvaluate = async () => {
    unlockSharedAudio();
    setCheckError(null);
    if (recorder.isRecording) {
      const spokenTranscript = await recorder.stopRecordingAndTranscribe();
      if (!spokenTranscript) return;
      await evaluateTranscript(spokenTranscript);
      return;
    }

    setResult(null);
    await recorder.startRecording();
  };

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div className="rounded-3xl border border-[#0F172A]/8 dark:border-white/10 bg-gradient-to-br from-[#EFF6FF] via-white to-[#F8FAFC] dark:from-[#142342] dark:via-[#11192B] dark:to-[#0C1220] p-6 sm:p-8 shadow-xs space-y-2">
        <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
          Pronunciation &amp; Shadowing Lab
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
          Train clear sounds and natural rhythm
        </h1>
        <p className="text-[15px] leading-relaxed text-[#475569] dark:text-[#94A3B8] max-w-2xl">
          Listen at normal or slow speed, turn your microphone on to repeat the sentence, and get instant syllable-stress feedback.
        </p>
      </div>

      {/* Sound Group Filter */}
      <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#1C263F] rounded-xl overflow-x-auto max-w-full w-fit">
        {SOUND_GROUPS.map((group) => (
          <button
            key={group}
            type="button"
            onClick={() => setGroupFilter(group)}
            className={`min-h-[38px] px-4 py-1.5 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              groupFilter === group
                ? 'bg-white dark:bg-[#131B2E] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
            }`}
          >
            {group}
          </button>
        ))}
      </div>

      {/* Two-Zone Sandbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Active Practice Stage */}
        <section className="lg:col-span-7 bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
            <span>
              {focusLabel}
              {!useCustom && ` · ${activeDrill.level}`}
            </span>
            <button
              type="button"
              onClick={() => {
                setUseCustom((prev) => !prev);
                setResult(null);
              }}
              className="text-[#1D4ED8] dark:text-[#60A5FA] font-medium hover:underline cursor-pointer"
            >
              {useCustom ? 'Use guided drill' : 'Practice your own sentence'}
            </button>
          </div>

          {useCustom ? (
            <div className="space-y-2">
              <label
                htmlFor="custom-pronounce-input"
                className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]"
              >
                Enter any English sentence to listen and shadow
              </label>
              <textarea
                id="custom-pronounce-input"
                rows={3}
                value={customSentence}
                onChange={(e) => setCustomSentence(e.target.value)}
                placeholder="Example: I am excited to join the team and contribute right away."
                className="w-full p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0C1220] border border-[#0F172A]/12 dark:border-white/15 text-base text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569]/70 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/35"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <p className="font-display text-2xl sm:text-3xl font-semibold leading-snug text-[#0F172A] dark:text-[#F1F5F9]">
                “{activeDrill.sentence}”
              </p>
              <p className="font-mono-num text-xs sm:text-sm text-[#1D4ED8] dark:text-[#60A5FA]">
                Stress guide: {activeDrill.stressGuide}
              </p>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                {activeDrill.tip}
              </p>
            </div>
          )}

          {/* Action Controls */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <SpeakButton text={targetSentence} voice={voice} label="Listen (1×)" />
            <SpeakButton text={targetSentence} voice={voice} slow label="Slow (0.8×)" />
            <button
              type="button"
              onClick={() => void handleRecordAndEvaluate()}
              disabled={checking || recorder.isTranscribing || (useCustom && !customSentence.trim())}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                recorder.isRecording
                  ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#60A5FA] dark:hover:bg-[#93C5FD] text-white dark:text-[#0C1220]'
              }`}
            >
              {checking || recorder.isTranscribing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking…
                </>
              ) : recorder.isRecording ? (
                <>
                  <Mic className="w-4 h-4" />
                  Mic On · Check ({recorder.recordingSeconds}s)
                </>
              ) : (
                <>
                  <MicOff className="w-4 h-4" />
                  Mic Off · Record
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => onToggleSavePhrase(targetSentence, focusLabel)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#0F172A]/12 dark:border-white/15 text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 hover:bg-[#F1F5F9] dark:hover:bg-[#1C263F] cursor-pointer"
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  Saved
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" />
                  Save phrase
                </>
              )}
            </button>
            <MicrophoneControls
              recorder={recorder}
              onTranscriptFromFile={(t) => {
                setResult(null);
                void evaluateTranscript(t);
              }}
            />
          </div>

          {(recorder.isRecording || recorder.liveTranscript) && (
            <div className="space-y-1.5">
              <MicrophoneLevelBar level={recorder.inputLevel} active={recorder.isRecording} />
              {recorder.liveTranscript && (
                <p className="text-xs text-[#0F172A] dark:text-[#E2E8F0]">
                  Hearing: “{recorder.liveTranscript}”
                </p>
              )}
            </div>
          )}

          {(recorder.error || checkError) && (
            <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
              {recorder.error || checkError}
            </p>
          )}

          {/* Feedback Output */}
          {result && (
            <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0C1220] border border-[#0F172A]/10 dark:border-white/10 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#059669] dark:text-[#34D399]">
                  <CheckCircle2 className="w-4 h-4" />
                  Pronunciation feedback
                </span>
                <span className="font-mono-num text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums">
                  {result.accuracyPercent}% match
                </span>
              </div>

              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                <strong className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">We heard:</strong>{' '}
                “{result.spokenTranscript}”
              </p>

              <p className="text-sm text-[#0F172A] dark:text-[#F1F5F9] leading-relaxed">
                {result.summary}
              </p>

              {result.wordsToPractice.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[#475569] dark:text-[#94A3B8]">
                    Words to practice again
                  </p>
                  <ul className="space-y-1.5">
                    {result.wordsToPractice.map((item, i) => (
                      <li key={`${item.word}-${i}`} className="text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                        <span className="font-semibold">{item.word}:</span>{' '}
                        <span className="text-[#475569] dark:text-[#94A3B8]">{item.hint}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-[#475569] dark:text-[#94A3B8] pt-1 border-t border-[#0F172A]/8 dark:border-white/8">
                Rhythm tip: {result.rhythmTip}
              </p>
            </div>
          )}
        </section>

        {/* Right: Drill Deck */}
        <aside className="lg:col-span-5 bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 divide-y divide-[#0F172A]/8 dark:divide-white/8">
          {filteredDrills.map((drill, idx) => {
            const active = !useCustom && drill.id === activeDrill.id;
            return (
              <button
                key={drill.id}
                type="button"
                onClick={() => {
                  setUseCustom(false);
                  setSelectedDrillId(drill.id);
                  setResult(null);
                  setCheckError(null);
                }}
                className={`w-full p-4 text-left transition-colors cursor-pointer space-y-1 ${
                  active
                    ? 'bg-[#EFF6FF] dark:bg-[#60A5FA]/15'
                    : 'hover:bg-[#F8FAFC] dark:hover:bg-[#1C263F]'
                }`}
              >
                <p className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] tabular-nums">
                  {String(idx + 1).padStart(2, '0')} · {drill.group} · {drill.level}
                </p>
                <p
                  className={`text-sm leading-snug ${
                    active
                      ? 'font-semibold text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'text-[#0F172A] dark:text-[#F1F5F9]'
                  }`}
                >
                  {drill.sentence}
                </p>
              </button>
            );
          })}
        </aside>
      </div>
    </div>
  );
};
