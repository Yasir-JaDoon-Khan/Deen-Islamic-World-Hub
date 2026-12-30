import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Compass,
  Loader2,
  MessageSquareText,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Settings,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import heroStudioImg from '../assets/images/hero_speaking_studio_1798547562540.jpg';
import { COACH_VOICES, DAILY_VOCAB_ITEMS } from '../data/englishData';
import { useVoiceRecorder } from '../hooks/useVoiceRecorder';
import {
  CoachFeedback,
  CoachVoiceId,
  EnglishLevel,
  HintLanguage,
  PracticeMessage,
  ProgressState,
  SpeakingScenario,
  VoiceAccent,
} from '../types/english';
import { MicrophoneControls, MicrophoneLevelBar } from './MicrophoneControls';
import {
  SpeakButton,
  playTextWithAiVoice,
  stopActiveSpeech,
  unlockSharedAudio,
} from './SpeakButton';

interface EnglishPracticeViewProps {
  activeScenario: SpeakingScenario | null;
  onClearScenario: () => void;
  onOpenScenarios: () => void;
  onOpenPronunciation: () => void;
  level: EnglishLevel;
  setLevel: (level: EnglishLevel) => void;
  voice: CoachVoiceId;
  setVoice: (voice: CoachVoiceId) => void;
  accent: VoiceAccent;
  setAccent: (accent: VoiceAccent) => void;
  hintLanguage: HintLanguage;
  setHintLanguage: (lang: HintLanguage) => void;
  messages: PracticeMessage[];
  onSendTurn: (
    userText: string,
    scenario: SpeakingScenario | null,
    level: EnglishLevel
  ) => Promise<CoachFeedback | null>;
  onResetChat: () => void;
  isSending: boolean;
  chatError: string | null;
  progress: ProgressState;
  onToggleSavePhrase: (phrase: string, context: string) => void;
}

const LEVELS: EnglishLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

interface LearningTrack {
  id: string;
  badge: string;
  title: string;
  level: EnglishLevel;
  description: string;
  focus: string;
  prompt: string;
}

const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'foundations',
    badge: 'A1–A2',
    title: 'Foundations',
    level: 'Beginner',
    description: 'Build clear everyday sentences, greetings, and core present and past tenses.',
    focus: '12 guided lessons · Slow audio',
    prompt: 'Start an A1–A2 Foundations English lesson with me. Teach me one simple everyday sentence pattern and ask me to reply.',
  },
  {
    id: 'fluency',
    badge: 'B1',
    title: 'Everyday Fluency',
    level: 'Intermediate',
    description: 'Speak naturally about daily life, opinions, travel, and plans without pausing.',
    focus: '15 guided lessons · Natural pace',
    prompt: 'Start a B1 Everyday Fluency speaking lesson. Ask me an engaging question about my week and help me sound more natural.',
  },
  {
    id: 'career',
    badge: 'B2',
    title: 'Career & Business',
    level: 'Intermediate',
    description: 'Run meetings, handle job interviews, negotiate politely, and present clearly.',
    focus: '10 guided lessons · Workplace focus',
    prompt: 'Start a B2 Career & Business English session. Let us practice a concise interview answer or workplace update.',
  },
  {
    id: 'ielts',
    badge: 'Band 7+',
    title: 'IELTS Prep',
    level: 'Advanced',
    description: 'Practice Part 1, 2, and 3 answers with stronger vocabulary and clear structure.',
    focus: '8 mock sets · Scoring tips',
    prompt: 'Act as an IELTS Speaking examiner and start a Band 7+ practice session by asking me a Part 1 question.',
  },
];

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const EnglishPracticeView: React.FC<EnglishPracticeViewProps> = ({
  activeScenario,
  onClearScenario,
  onOpenScenarios,
  onOpenPronunciation,
  level,
  setLevel,
  voice,
  setVoice,
  accent,
  setAccent,
  hintLanguage,
  setHintLanguage,
  messages,
  onSendTurn,
  onResetChat,
  isSending,
  chatError,
  progress,
  onToggleSavePhrase,
}) => {
  const [draft, setDraft] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [voiceBlocked, setVoiceBlocked] = useState(false);
  const [autoSpeakError, setAutoSpeakError] = useState<string | null>(null);
  const [vocabIndex, setVocabIndex] = useState(0);
  const [showSettings, setShowSettings] = useState(false);

  const lastSeenIdRef = useRef<string | null>(
    [...messages].reverse().find((m) => m.role === 'assistant')?.id ?? null
  );
  const endRef = useRef<HTMLDivElement | null>(null);
  const mountedRef = useRef(true);

  const recorder = useVoiceRecorder();
  const activeVocab = DAILY_VOCAB_ITEMS[vocabIndex % DAILY_VOCAB_ITEMS.length];

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  const speakCoachReply = async (text: string) => {
    setAutoSpeakError(null);
    setVoiceBlocked(false);
    const res = await playTextWithAiVoice(text, voice, false, {
      onBlocked: () => {
        if (mountedRef.current) setVoiceBlocked(true);
      },
    });
    if (mountedRef.current && res.status === 'failed') {
      setAutoSpeakError('Tap Listen on the reply to hear voice playback.');
    }
  };

  // Automatically play newly received assistant replies when Auto-speak is enabled
  useEffect(() => {
    if (messages.length === 0) return;
    const latest = messages[messages.length - 1];
    if (latest.role !== 'assistant' || latest.id === lastSeenIdRef.current) return;

    lastSeenIdRef.current = latest.id;
    if (!autoSpeak) return;
    void speakCoachReply(latest.content);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [messages]);

  const handleSubmitText = async (textToSend?: string) => {
    const clean = (textToSend ?? draft).trim();
    if (!clean || isSending) return;
    unlockSharedAudio();
    stopActiveSpeech();
    setDraft('');
    await onSendTurn(clean, activeScenario, level);
  };

  const handleMicToggle = async () => {
    unlockSharedAudio();
    if (recorder.isRecording) {
      const transcript = await recorder.stopRecordingAndTranscribe();
      if (transcript) {
        await handleSubmitText(transcript);
      }
      return;
    }
    stopActiveSpeech();
    await recorder.startRecording();
  };

  const isPhraseSaved = (phrase: string) =>
    progress.savedPhrases.some((p) => p.phrase.toLowerCase() === phrase.trim().toLowerCase());

  const showEnableMicButton =
    Boolean(recorder.error) &&
    (recorder.permissionState === 'denied' ||
      recorder.permissionState === 'prompt' ||
      recorder.permissionState === 'unknown');

  const handleEnableMic = async () => {
    unlockSharedAudio();
    await recorder.enableMicrophone();
  };

  const showLandingHero = messages.length === 0 && !activeScenario;
  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="animate-fade-in space-y-10">
      {/* Studio Overview Hero */}
      {showLandingHero && (
        <section className="space-y-10">
          <div className="rounded-3xl border border-[#0F172A]/8 dark:border-white/10 bg-gradient-to-br from-[#EFF6FF] via-white to-[#F8FAFC] dark:from-[#142342] dark:via-[#11192B] dark:to-[#0C1220] p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
              <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                AI voice coach · Real-life roleplays · Instant grammar feedback
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.06] tracking-tight text-[#0F172A] dark:text-[#F1F5F9] text-balance">
                Speak English with calm, everyday confidence
              </h1>
              <p className="text-[15px] sm:text-base leading-relaxed text-[#475569] dark:text-[#94A3B8] max-w-xl">
                Hold real spoken conversations, build daily vocabulary, practice pronunciation, and hear natural corrections in a clear AI voice.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void handleMicToggle()}
                  disabled={isSending || recorder.isTranscribing}
                  className={`min-h-[48px] px-5 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-sm ${
                    recorder.isRecording
                      ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#60A5FA] dark:hover:bg-[#93C5FD] text-white dark:text-[#0C1220]'
                  }`}
                >
                  {recorder.isTranscribing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Transcribing…
                    </>
                  ) : recorder.isRecording ? (
                    <>
                      <Square className="w-4 h-4 fill-current" />
                      Mic On · Send ({formatTimer(recorder.recordingSeconds)})
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4" />
                      Start speaking now
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenScenarios}
                  className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#F1F5F9] dark:hover:bg-white text-white dark:text-[#0F172A] text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                >
                  <Compass className="w-4 h-4" />
                  Browse roleplays
                </button>
              </div>

              {(recorder.isRecording || recorder.liveTranscript || recorder.error) && (
                <div className="space-y-2 max-w-md">
                  <MicrophoneLevelBar level={recorder.inputLevel} active={recorder.isRecording} />
                  {recorder.liveTranscript && (
                    <p className="text-xs text-[#0F172A] dark:text-[#E2E8F0]">
                      “{recorder.liveTranscript}”
                    </p>
                  )}
                  {recorder.error && (
                    <div className="space-y-2">
                      <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5] leading-relaxed">
                        {recorder.error}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {showEnableMicButton && (
                          <button
                            type="button"
                            onClick={() => void handleEnableMic()}
                            className="min-h-[36px] px-3.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#60A5FA] text-white dark:text-[#0C1220] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            Enable Mic
                          </button>
                        )}
                        <MicrophoneControls
                          compact
                          recorder={recorder}
                          onTranscriptFromFile={(t) => void handleSubmitText(t)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#475569] dark:text-[#94A3B8] pt-1">
                <span className="tabular-nums font-medium">{progress.totalTurns} turns practiced</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-medium">{progress.streakDays} day streak</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums font-medium">{progress.savedPhrases.length} saved phrases</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[270px] sm:min-h-[340px] rounded-2xl overflow-hidden bg-[#E2E8F0] dark:bg-[#1C263F] border border-[#0F172A]/10 dark:border-white/10 shadow-md">
                <img
                  src={heroStudioImg}
                  alt="Minimalist language learning studio desk with a microphone and notebook"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Curated English Practice Studio Grid */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Choose how you want to practice
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                Every mode gives you clear AI voice audio and instant speaking feedback.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <button
                type="button"
                onClick={onOpenScenarios}
                className="group text-left bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 hover:border-[#1D4ED8]/45 dark:hover:border-[#60A5FA]/45 p-5 space-y-3 transition-all hover:shadow-sm cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center">
                  <Compass className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Real-Life Roleplay
                  </h3>
                  <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    Cafes, airports, doctor visits, job interviews, and IELTS speaking.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] group-hover:translate-x-0.5 transition-transform">
                  Browse 8 scenes <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={onOpenPronunciation}
                className="group text-left bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 hover:border-[#1D4ED8]/45 dark:hover:border-[#60A5FA]/45 p-5 space-y-3 transition-all hover:shadow-sm cursor-pointer"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center">
                  <AudioLines className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Pronunciation Lab
                  </h3>
                  <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    Master TH, R &amp; L, V &amp; W, and sentence rhythm with slow audio.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] group-hover:translate-x-0.5 transition-transform">
                  Practice sounds <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleSubmitText(
                    'Please check my grammar in this sentence: Yesterday I go to the market and buy some fruits.'
                  )
                }
                disabled={isSending}
                className="group text-left bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 hover:border-[#1D4ED8]/45 dark:hover:border-[#60A5FA]/45 p-5 space-y-3 transition-all hover:shadow-sm cursor-pointer disabled:opacity-50"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center">
                  <MessageSquareText className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                    Grammar Fixer
                  </h3>
                  <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                    Say or paste any sentence to get natural native phrasing instantly.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] group-hover:translate-x-0.5 transition-transform">
                  Try an example <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          </div>

          {/* Daily Vocabulary & Expression Spotlight */}
          <div className="bg-white dark:bg-[#131B2E] rounded-3xl border border-[#0F172A]/10 dark:border-white/10 p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#1D4ED8] dark:text-[#60A5FA] font-medium">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Daily English Expression · {activeVocab.level}</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-3">
                <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  {activeVocab.word}
                </h3>
                <span className="font-mono-num text-xs text-[#475569] dark:text-[#94A3B8]">
                  {activeVocab.phonetic}
                </span>
              </div>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">{activeVocab.meaning}</p>
              <p className="text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                “{activeVocab.example}”
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <SpeakButton text={activeVocab.example} voice={voice} label="Hear example" />
              <SpeakButton text={activeVocab.example} voice={voice} slow label="0.8×" compact />
              <button
                type="button"
                onClick={() =>
                  void handleSubmitText(
                    `Can we practice using the phrase "${activeVocab.word}" in a conversation?`
                  )
                }
                disabled={isSending}
                className="min-h-[40px] px-4 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#F1F5F9] dark:hover:bg-white text-white dark:text-[#0F172A] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                Practice it
              </button>
              <button
                type="button"
                onClick={() => onToggleSavePhrase(activeVocab.example, 'Daily Expression')}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#0F172A]/12 dark:border-white/15 bg-[#F8FAFC] dark:bg-[#0C1220] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1.5 hover:border-[#1D4ED8]/40 dark:hover:border-[#60A5FA]/40 cursor-pointer"
              >
                {isPhraseSaved(activeVocab.example) ? (
                  <>
                    <BookmarkCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    Saved
                  </>
                ) : (
                  <>
                    <Bookmark className="w-3.5 h-3.5" />
                    Save
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setVocabIndex((i) => (i + 1) % DAILY_VOCAB_ITEMS.length)}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] cursor-pointer"
              >
                Next phrase
              </button>
            </div>
          </div>

          {/* Structured Learning Tracks */}
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
                Structured learning tracks
              </h2>
              <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                Follow a step-by-step path matched to your English level and speaking goal.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LEARNING_TRACKS.map((track) => (
                <button
                  key={track.id}
                  type="button"
                  disabled={isSending}
                  onClick={() => {
                    setLevel(track.level);
                    void handleSubmitText(track.prompt);
                  }}
                  className="group text-left bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 hover:border-[#1D4ED8]/45 dark:hover:border-[#60A5FA]/45 p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-sm cursor-pointer disabled:opacity-50"
                >
                  <div className="space-y-2.5">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] text-[11px] font-semibold font-mono-num">
                      {track.badge}
                    </span>
                    <h3 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                      {track.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-[#475569] dark:text-[#94A3B8]">
                      {track.description}
                    </p>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-[#0F172A]/8 dark:border-white/8">
                    <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{track.focus}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] group-hover:translate-x-0.5 transition-transform">
                      Start track <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Compact Settings Toggle + Collapsible Panel */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowSettings((v) => !v)}
            aria-expanded={showSettings}
            className="min-h-[40px] px-4 rounded-xl bg-white dark:bg-[#131B2E] border border-[#0F172A]/12 dark:border-white/15 hover:border-[#1D4ED8]/40 dark:hover:border-[#60A5FA]/40 text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
            {showSettings ? 'Hide settings' : 'Settings'}
            <span className="text-[11px] text-[#475569] dark:text-[#94A3B8] font-normal">
              · {level} · {voice}
            </span>
          </button>

          {activeScenario && (
            <button
              type="button"
              onClick={onClearScenario}
              className="min-h-[38px] px-3.5 rounded-lg text-xs font-medium border border-[#0F172A]/12 dark:border-white/15 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to free talk
            </button>
          )}
        </div>

        {showSettings && (
          <div className="bg-white dark:bg-[#131B2E] rounded-2xl border border-[#0F172A]/10 dark:border-white/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* American / British Accent Switch inside Settings */}
              <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#1C263F] rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    unlockSharedAudio();
                    setAccent('en-US');
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    accent === 'en-US'
                      ? 'bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#06111F]'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  US Accent
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockSharedAudio();
                    setAccent('en-GB');
                  }}
                  className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    accent === 'en-GB'
                      ? 'bg-[#1D4ED8] dark:bg-[#38BDF8] text-white dark:text-[#06111F]'
                      : 'text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  UK Accent
                </button>
              </div>
          {/* Level Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-[#F1F5F9] dark:bg-[#1C263F] rounded-xl">
            {LEVELS.map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  level === lvl
                    ? 'bg-white dark:bg-[#131B2E] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                    : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {/* Voice selector + Test AI Voice */}
          <div className="flex flex-wrap items-center gap-2">
            <label
              htmlFor="coach-voice-select"
              className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] whitespace-nowrap"
            >
              Voice:
            </label>
            <select
              id="coach-voice-select"
              value={voice}
              onChange={(e) => setVoice(e.target.value as CoachVoiceId)}
              className="min-h-[38px] px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0C1220] border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/35"
            >
              {COACH_VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} ({v.accentNote})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                unlockSharedAudio();
                void speakCoachReply(`Hello! I am ${voice}, ready to practice English with you.`);
              }}
              className="min-h-[38px] px-3 rounded-lg bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-semibold hover:bg-[#DBEAFE] dark:hover:bg-[#60A5FA]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Test voice
            </button>
          </div>

          {/* Direct Microphone On/Off Toggle + Settings */}
          <button
            type="button"
            onClick={() => void handleMicToggle()}
            disabled={isSending || recorder.isTranscribing}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
              recorder.isRecording
                ? 'bg-[#DC2626] text-white border-[#DC2626]'
                : 'bg-white dark:bg-[#131B2E] text-[#0F172A] dark:text-[#F1F5F9] border-[#0F172A]/12 dark:border-white/15 hover:bg-[#EFF6FF] dark:hover:bg-[#1C263F]'
            }`}
          >
            {recorder.isRecording ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
            {recorder.isRecording ? 'Mic On' : 'Mic Off'}
          </button>

          <MicrophoneControls
            align="left"
            recorder={recorder}
            onTranscriptFromFile={(t) => void handleSubmitText(t)}
          />

          <div className="flex items-center gap-1.5">
            <label
              htmlFor="practice-hint-lang"
              className="text-xs font-medium text-[#475569] dark:text-[#94A3B8] whitespace-nowrap"
            >
              Tips:
            </label>
            <select
              id="practice-hint-lang"
              value={hintLanguage}
              onChange={(e) => setHintLanguage(e.target.value as HintLanguage)}
              className="min-h-[38px] px-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0C1220] border border-[#0F172A]/12 dark:border-white/15 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="en">English</option>
              <option value="ur">English + Urdu</option>
              <option value="ps">English + Pashto</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              unlockSharedAudio();
              if (autoSpeak) stopActiveSpeech();
              setAutoSpeak((prev) => !prev);
            }}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              autoSpeak
                ? 'bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] border-[#1D4ED8]/25 dark:border-[#60A5FA]/30'
                : 'bg-white dark:bg-[#131B2E] text-[#475569] dark:text-[#94A3B8] border-[#0F172A]/12 dark:border-white/15'
            }`}
          >
            {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            AI Voice {autoSpeak ? 'on' : 'off'}
          </button>

          {activeScenario && (
            <button
              type="button"
              onClick={onClearScenario}
              className="min-h-[38px] px-3.5 rounded-lg text-xs font-medium border border-[#0F172A]/12 dark:border-white/15 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Switch to free talk
            </button>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                lastSeenIdRef.current = null;
                onResetChat();
              }}
              className="min-h-[38px] px-3.5 rounded-lg text-xs font-medium border border-[#0F172A]/12 dark:border-white/15 text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              New session
            </button>
          )}
            </div>
          </div>
        )}
      </section>

      {/* Active Scenario Context */}
      {activeScenario && (
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#0F172A]/10 dark:border-white/10">
          <div>
            <p className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
              Roleplay · {activeScenario.category} · {activeScenario.level}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              {activeScenario.title}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#94A3B8]">{activeScenario.goal}</p>
          </div>
        </section>
      )}

      {/* Conversation Stage */}
      <section className="bg-white dark:bg-[#131B2E] rounded-3xl border border-[#0F172A]/10 dark:border-white/10 flex flex-col overflow-hidden shadow-xs">
        {(messages.length > 0 || isSending || (voiceBlocked && latestAssistant) || autoSpeakError) && (
          <div className="p-5 sm:p-7 space-y-6 max-h-[540px] overflow-y-auto">
            {messages.map((msg) => (
              <div key={msg.id} className="space-y-3">
                {msg.role === 'user' ? (
                  <div className="flex flex-col items-end gap-2">
                    <div className="max-w-2xl rounded-2xl rounded-tr-sm bg-[#1D4ED8] dark:bg-[#2563EB] text-white px-5 py-3.5 text-[15px] leading-relaxed">
                      <p className="text-[11px] font-medium text-white/75 mb-1">You said</p>
                      <p>{msg.content}</p>
                    </div>

                    {/* Inline Grammar & Natural Phrasing Feedback */}
                    {msg.feedback && (
                      <div className="w-full max-w-2xl rounded-xl bg-[#F8FAFC] dark:bg-[#0C1220] border border-[#0F172A]/10 dark:border-white/10 p-4 space-y-2.5 text-left">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669] dark:text-[#34D399]">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {msg.feedback.corrected ? 'Suggested polish' : 'Sounds natural'}
                          </span>
                          <span className="font-mono-num text-[#475569] dark:text-[#94A3B8] tabular-nums">
                            Grammar {msg.feedback.scores.grammar}/5 · Vocab{' '}
                            {msg.feedback.scores.vocabulary}/5 · Clarity{' '}
                            {msg.feedback.scores.clarity}/5
                          </span>
                        </div>

                        {msg.feedback.corrected && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                              “{msg.feedback.corrected}”
                            </p>
                            <div className="flex items-center gap-1.5">
                              <SpeakButton
                                text={msg.feedback.corrected}
                                voice={voice}
                                compact
                                label="Hear"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleSavePhrase(
                                    msg.feedback!.corrected,
                                    activeScenario?.title || 'Free Talk'
                                  )
                                }
                                className="min-h-[32px] px-2.5 rounded-lg text-xs font-medium bg-white dark:bg-[#131B2E] border border-[#0F172A]/10 dark:border-white/15 text-[#0F172A] dark:text-[#F1F5F9] inline-flex items-center gap-1 hover:bg-[#F1F5F9] dark:hover:bg-[#1C263F] cursor-pointer"
                              >
                                {isPhraseSaved(msg.feedback.corrected) ? (
                                  <>
                                    <BookmarkCheck className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                                    Saved
                                  </>
                                ) : (
                                  <>
                                    <Bookmark className="w-3.5 h-3.5" />
                                    Save
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        )}

                        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8] leading-relaxed">
                          {msg.feedback.tip}
                        </p>

                        {msg.feedback.betterPhrases.length > 0 && (
                          <div className="pt-1 space-y-1.5">
                            <p className="text-[11px] font-medium text-[#475569] dark:text-[#94A3B8]">
                              Another natural way to say it
                            </p>
                            {msg.feedback.betterPhrases.map((phrase) => (
                              <div
                                key={phrase}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#0F172A] dark:text-[#E2E8F0]"
                              >
                                <span>“{phrase}”</span>
                                <div className="flex items-center gap-1.5">
                                  <SpeakButton text={phrase} voice={voice} compact label="Listen" />
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onToggleSavePhrase(
                                        phrase,
                                        activeScenario?.title || 'Free Talk'
                                      )
                                    }
                                    className="min-h-[30px] px-2 rounded-lg text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                                  >
                                    {isPhraseSaved(phrase) ? 'Saved' : 'Save'}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-start gap-2">
                    <div className="max-w-2xl rounded-2xl rounded-tl-sm bg-[#F1F5F9] dark:bg-[#1C263F] text-[#0F172A] dark:text-[#F1F5F9] px-5 py-3.5 text-[15px] leading-relaxed space-y-3">
                      <p className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
                        Coach ({voice})
                      </p>
                      <p>{msg.content}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <SpeakButton text={msg.content} voice={voice} compact label="Listen" />
                        <SpeakButton
                          text={msg.content}
                          voice={voice}
                          slow
                          compact
                          label="0.8× Slow"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

          {isSending && (
            <div className="flex items-center gap-2 text-sm text-[#475569] dark:text-[#94A3B8]">
              <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8] dark:text-[#60A5FA]" />
              Coach is replying and preparing feedback…
            </div>
          )}

          {voiceBlocked && latestAssistant && (
            <button
              type="button"
              onClick={() => {
                unlockSharedAudio();
                void speakCoachReply(latestAssistant.content);
              }}
              className="min-h-[34px] px-3.5 rounded-lg bg-[#EFF6FF] dark:bg-[#60A5FA]/15 text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              Tap to hear latest reply
            </button>
          )}

          {autoSpeakError && (
            <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{autoSpeakError}</p>
          )}
          <div ref={endRef} />
        </div>
        )}

        {/* Input & Microphone Dock */}
        <div className="border-t border-[#0F172A]/10 dark:border-white/10 p-4 sm:p-5 bg-[#F8FAFC] dark:bg-[#0C1220] space-y-3">
          {(recorder.isRecording || recorder.liveTranscript) && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <MicrophoneLevelBar level={recorder.inputLevel} active={recorder.isRecording} />
              {recorder.liveTranscript && (
                <p className="text-xs text-[#0F172A] dark:text-[#E2E8F0] truncate">
                  “{recorder.liveTranscript}”
                </p>
              )}
            </div>
          )}

          {(chatError || recorder.error) && (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                {recorder.error || chatError}
              </p>
              {showEnableMicButton && (
                <button
                  type="button"
                  onClick={() => void handleEnableMic()}
                  className="min-h-[30px] px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#60A5FA] text-white dark:text-[#0C1220] text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  Enable Mic
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => void handleMicToggle()}
              disabled={isSending || recorder.isTranscribing}
              className={`min-h-[48px] px-5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                recorder.isRecording
                  ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                  : 'bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#60A5FA] dark:hover:bg-[#93C5FD] text-white dark:text-[#0C1220]'
              }`}
            >
              {recorder.isTranscribing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Transcribing…
                </>
              ) : recorder.isRecording ? (
                <>
                  <Square className="w-4 h-4 fill-current" />
                  Stop ({formatTimer(recorder.recordingSeconds)})
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  Speak
                </>
              )}
            </button>

            <form
              className="flex-1 flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void handleSubmitText();
              }}
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={isSending || recorder.isRecording}
                placeholder="Or type your reply in English…"
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-white dark:bg-[#131B2E] border border-[#0F172A]/12 dark:border-white/15 text-sm text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#475569]/75 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/35 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!draft.trim() || isSending || recorder.isRecording}
                aria-label="Send message"
                className="min-h-[48px] min-w-[48px] rounded-xl bg-[#0F172A] hover:bg-[#1E293B] dark:bg-[#F1F5F9] dark:hover:bg-white text-white dark:text-[#0F172A] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
};
