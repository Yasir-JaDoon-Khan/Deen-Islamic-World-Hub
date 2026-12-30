import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Crown,
  Flame,
  Gamepad2,
  Headphones,
  Languages,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Send,
  Settings,
  Square,
  Star,
  TrendingUp,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { COACH_VOICES } from '../data/englishData';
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
import { EnglishLessonsModal } from './EnglishLessonsModal';
import { HumanoidRobotStage, HumanoidRobotState } from './HumanoidRobotStage';
import { MicrophoneControls, MicrophoneLevelBar } from './MicrophoneControls';
import { SpeakingGamesModal } from './SpeakingGamesModal';
import {
  SpeakButton,
  playTextWithAiVoice,
  stopActiveSpeech,
  unlockSharedAudio,
} from './SpeakButton';
import { TranslatorModal } from './TranslatorModal';

interface EnglishRobotViewProps {
  level: EnglishLevel;
  setLevel: (level: EnglishLevel) => void;
  voice: CoachVoiceId;
  setVoice: (voice: CoachVoiceId) => void;
  accent: VoiceAccent;
  setAccent: (accent: VoiceAccent) => void;
  hintLanguage: HintLanguage;
  setHintLanguage: (lang: HintLanguage) => void;
  darkMode: boolean;
  messages: PracticeMessage[];
  onSendTurn: (
    userText: string,
    scenario: SpeakingScenario | null,
    level: EnglishLevel
  ) => Promise<CoachFeedback | null>;
  onResetChat: () => void;
  onOpenPractice: () => void;
  onOpenScenarios: () => void;
  onOpenProgress: () => void;
  isSending: boolean;
  chatError: string | null;
  progress: ProgressState;
  onToggleSavePhrase: (phrase: string, context: string) => void;
}

interface RobotPersonality {
  id: string;
  label: string;
  greeting: string;
  prompt: string;
}

const PERSONALITIES: RobotPersonality[] = [
  {
    id: 'buddy',
    label: 'Friendly Buddy',
    greeting: "Hello! I'm your AI English Teacher. Let's start learning together!",
    prompt:
      'You are a warm, friendly talking AI English teacher. Reply in 1–2 short spoken sentences and end with one easy question.',
  },
  {
    id: 'tutor',
    label: 'Daily Tutor',
    greeting: 'Hello! What topic would you like to practice in English today?',
    prompt:
      'You are a patient AI English tutor. Keep replies short (1–2 spoken sentences) and ask one follow-up question.',
  },
  {
    id: 'grammar',
    label: 'Grammar Coach',
    greeting: 'Tell me what you did yesterday in two short sentences and I will polish them.',
    prompt:
      'You are a kind AI English grammar coach. Keep replies brief (1–2 spoken sentences) and share one quick phrasing tip.',
  },
  {
    id: 'vocab',
    label: 'Vocabulary',
    greeting: 'Today’s phrase is “figure out.” Can you use it in one short sentence?',
    prompt:
      'You are a lively AI English vocabulary coach. Teach one practical word or idiom in 1–2 short spoken sentences.',
  },
  {
    id: 'interview',
    label: 'Interview',
    greeting: "Let's warm up for an interview. Could you introduce yourself in two sentences?",
    prompt:
      'You are a supportive AI interview coach. Ask one realistic interview question per reply in 1–2 short sentences.',
  },
  {
    id: 'travel',
    label: 'Travel Guide',
    greeting: 'Welcome to the airport! Where are you flying to today?',
    prompt:
      'You are a cheerful AI travel coach helping practice airport, hotel, and dining English in 1–2 short spoken sentences.',
  },
];

interface PopularCourse {
  id: string;
  title: string;
  badge: EnglishLevel;
  badgeClass: string;
  subtitle: string;
  image: string;
  alt: string;
  fallbackGradient: string;
  prompt: string;
}

const HERO_TEACHER_IMAGE = '/src/assets/images/hero_ai_teacher_1798552586437.jpg';

const POPULAR_COURSES: PopularCourse[] = [
  {
    id: 'basic',
    title: 'Basic English',
    badge: 'Beginner',
    badgeClass: 'bg-[#2563EB] text-white',
    subtitle: 'Start from scratch',
    image: '/src/assets/images/course_london_basic_1798552587362.jpg',
    alt: 'London Big Ben under a bright blue sky for Basic English',
    fallbackGradient: 'from-[#1D4ED8] to-[#0EA5E9]',
    prompt:
      'Start a Basic English lesson with me. Teach one simple everyday sentence and ask me to reply.',
  },
  {
    id: 'daily',
    title: 'Daily English',
    badge: 'Intermediate',
    badgeClass: 'bg-[#16A34A] text-white',
    subtitle: 'Improve your skills',
    image: '/src/assets/images/course_daily_skyline_1798552586739.jpg',
    alt: 'Modern waterfront city skyline for Daily English',
    fallbackGradient: 'from-[#0284C7] to-[#10B981]',
    prompt:
      'Start a Daily English speaking session. Ask me an easy question about my routine or weekend.',
  },
  {
    id: 'business',
    title: 'Business English',
    badge: 'Advanced',
    badgeClass: 'bg-[#7C3AED] text-white',
    subtitle: 'Speak like a pro',
    image: '/src/assets/images/course_business_dubai_1798552587843.jpg',
    alt: 'Dubai Burj Khalifa skyline for Business English',
    fallbackGradient: 'from-[#4F46E5] to-[#7C3AED]',
    prompt:
      'Start a Business English practice session. Ask me to introduce my work or give a short project update.',
  },
];

const WAVEFORM_BARS = [
  14, 24, 18, 32, 22, 40, 28, 16, 36, 48, 30, 22, 44, 56, 34, 20, 42, 30, 24, 38, 18, 28, 16, 22,
  12,
];

const NAME_STORAGE_KEY = 'speakfluent_learner_name';
const LEVELS: EnglishLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

function loadLearnerName(): string {
  try {
    const saved = window.localStorage.getItem(NAME_STORAGE_KEY);
    return saved && saved.trim() ? saved.trim() : 'Yasir Jadoon';
  } catch {
    return 'Yasir Jadoon';
  }
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const EnglishRobotView: React.FC<EnglishRobotViewProps> = ({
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
  onOpenScenarios,
  onOpenProgress,
  isSending,
  chatError,
  progress,
  onToggleSavePhrase,
}) => {
  const [learnerName, setLearnerName] = useState<string>(() => loadLearnerName());
  const [personalityId, setPersonalityId] = useState<string>('buddy');
  const [slowMode, setSlowMode] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [isExpandedRoom, setIsExpandedRoom] = useState(false);
  const [showTranslator, setShowTranslator] = useState(false);
  const [translatorInitialText, setTranslatorInitialText] = useState('');
  const [showLessons, setShowLessons] = useState(false);
  const [showGames, setShowGames] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingVoice, setIsLoadingVoice] = useState(false);
  const [voiceBlocked, setVoiceBlocked] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Daily goal timer (default 15 minutes matching screenshot, toggleable 5m / 15m)
  const [goalMinutes, setGoalMinutes] = useState<5 | 15>(15);
  const [goalRemaining, setGoalRemaining] = useState(15 * 60);
  const [goalRunning, setGoalRunning] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, learnerName.trim() || 'Yasir Jadoon');
    } catch {
      // ignore storage errors
    }
  }, [learnerName]);

  useEffect(() => {
    if (!goalRunning) return;
    if (goalRemaining <= 0) {
      setGoalRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setGoalRemaining((prev) => {
        if (prev <= 1) {
          setGoalRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [goalRunning, goalRemaining]);

  const lastSeenAssistantIdRef = useRef<string | null>(
    [...messages].reverse().find((m) => m.role === 'assistant')?.id ?? null
  );
  const mountedRef = useRef(true);
  const recorder = useVoiceRecorder();

  const personality = PERSONALITIES.find((p) => p.id === personalityId) || PERSONALITIES[0];
  const avatarVariant: 'female' | 'male' =
    voice === 'Puck' || voice === 'Charon' ? 'male' : 'female';

  const robotScenario: SpeakingScenario = {
    id: `robot-${personality.id}`,
    title: `AI Teacher · ${personality.label}`,
    category:
      personality.id === 'interview'
        ? 'Career'
        : personality.id === 'travel'
          ? 'Travel'
          : 'Daily Life',
    level,
    durationMinutes: 5,
    goal: 'Speak freely with your AI English teacher.',
    starterLine: personality.greeting,
    systemPrompt: personality.prompt,
  };

  const latestAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
  const latestUser = [...messages].reverse().find((m) => m.role === 'user');
  const spokenText = latestAssistant?.content || personality.greeting;

  // Overall progress percentage computed cleanly from persisted progress
  const overallPct = Math.min(
    100,
    Math.round(
      (Math.min(progress.totalTurns, 30) / 30) * 50 +
        (Math.min(progress.scenariosCompleted.length, 8) / 8) * 30 +
        (Math.min(progress.savedPhrases.length, 10) / 10) * 20
    )
  );
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - overallPct / 100);

  const lessonsCount = progress.scenariosCompleted.length;
  const accuracyPercent = useMemo(() => {
    if (messages.length > 0) {
      const scored = messages.filter((m) => m.role === 'user' && m.feedback?.scores);
      if (scored.length > 0) {
        const sum = scored.reduce((acc, m) => {
          const s = m.feedback!.scores;
          return acc + (s.grammar + s.vocabulary + s.clarity) / 15;
        }, 0);
        return Math.round((sum / scored.length) * 100);
      }
    }
    if (progress.totalTurns > 0) {
      const cleanTurns = progress.recentFeedback.filter((item) => !item.corrected).length;
      const totalSample = Math.max(1, progress.recentFeedback.length);
      return Math.min(100, Math.max(40, Math.round(60 + (cleanTurns / totalSample) * 40)));
    }
    return 0;
  }, [messages, progress.recentFeedback, progress.totalTurns]);
  const certificatesCount = Math.floor(lessonsCount / 3);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopActiveSpeech();
    };
  }, []);

  useEffect(() => {
    if (!isExpandedRoom) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpandedRoom(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpandedRoom]);

  const stopSpeech = () => {
    stopActiveSpeech();
    setIsSpeaking(false);
    setIsLoadingVoice(false);
  };

  const speakText = async (text: string, slow = slowMode) => {
    setVoiceError(null);
    setVoiceBlocked(false);

    const res = await playTextWithAiVoice(text, voice, slow, {
      onLoading: () => {
        if (mountedRef.current) setIsLoadingVoice(true);
      },
      onStart: () => {
        if (mountedRef.current) {
          setIsLoadingVoice(false);
          setIsSpeaking(true);
          setVoiceBlocked(false);
        }
      },
      onEnd: () => {
        if (mountedRef.current) {
          setIsLoadingVoice(false);
          setIsSpeaking(false);
        }
      },
      onBlocked: () => {
        if (mountedRef.current) {
          setIsLoadingVoice(false);
          setIsSpeaking(false);
          setVoiceBlocked(true);
        }
      },
    });

    if (mountedRef.current && res.status === 'failed') {
      setIsLoadingVoice(false);
      setIsSpeaking(false);
      setVoiceError('Could not play AI voice right now. Please tap Listen to retry.');
    }
  };

  useEffect(() => {
    const latestId = latestAssistant?.id ?? null;
    if (!latestId || latestId === lastSeenAssistantIdRef.current) return;
    lastSeenAssistantIdRef.current = latestId;
    if (!autoSpeak) return;
    void speakText(latestAssistant!.content, slowMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestAssistant?.id]);

  const handleSendText = async (text?: string) => {
    const clean = (text ?? draft).trim();
    if (!clean || isSending) return;
    unlockSharedAudio();
    stopSpeech();
    setVoiceError(null);
    setVoiceBlocked(false);
    setDraft('');
    await onSendTurn(clean, robotScenario, level);
  };

  const handleMicToggle = async () => {
    unlockSharedAudio();
    setVoiceError(null);
    setVoiceBlocked(false);
    if (recorder.isRecording) {
      const transcript = await recorder.stopRecordingAndTranscribe();
      if (transcript) {
        await handleSendText(transcript);
      }
      return;
    }
    stopSpeech();
    await recorder.startRecording();
  };

  const handleEnableMic = async () => {
    unlockSharedAudio();
    setVoiceError(null);
    await recorder.enableMicrophone();
  };

  const openSpeakingRoom = (options?: { autoGreeting?: boolean; startMic?: boolean }) => {
    unlockSharedAudio();
    setIsExpandedRoom(true);
    if (options?.startMic && !recorder.isRecording) {
      stopSpeech();
      void recorder.startRecording();
      return;
    }
    if (options?.autoGreeting && autoSpeak && !isSpeaking && !isSending) {
      void speakText(spokenText, slowMode);
    }
  };

  const openTranslatorWith = (initial = '') => {
    setTranslatorInitialText(initial);
    setShowTranslator(true);
  };

  const showEnableMicButton =
    Boolean(recorder.error) &&
    (recorder.permissionState === 'denied' ||
      recorder.permissionState === 'prompt' ||
      recorder.permissionState === 'unknown');

  const robotState: HumanoidRobotState = recorder.isRecording
    ? 'listening'
    : recorder.isTranscribing || isSending || isLoadingVoice
      ? 'thinking'
      : isSpeaking
        ? 'speaking'
        : 'idle';

  const statusText = recorder.isRecording
    ? `Listening · ${formatTimer(recorder.recordingSeconds)}`
    : recorder.isTranscribing
      ? 'Understanding your voice…'
      : isSending
        ? 'Thinking of a reply…'
        : isLoadingVoice
          ? 'Preparing AI voice…'
          : isSpeaking
            ? `Speaking · ${voice}`
            : `Ready · ${personality.label}`;

  const totalGoalSeconds = goalMinutes * 60;
  const goalProgressPct = Math.round(((totalGoalSeconds - goalRemaining) / totalGoalSeconds) * 100);

  const isPhraseSaved = (phrase: string) =>
    progress.savedPhrases.some((p) => p.phrase.toLowerCase() === phrase.trim().toLowerCase());

  const markImageBroken = (key: string) => {
    setBrokenImages((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  return (
    <div className="animate-fade-in max-w-6xl mx-auto pb-8">
      {/* Unified Deep Royal-Navy Front Page Studio */}
      <div className="rounded-3xl bg-gradient-to-b from-[#04102A] via-[#06183D] to-[#040E24] text-white border border-[#38BDF8]/20 shadow-2xl overflow-hidden">
        {/* TOP UTILITY BAR: Brand greeting strip with Translate & Settings in corner */}
        <div className="px-4 sm:px-8 lg:px-10 pt-4 pb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crown className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-[#E2E8F0] truncate">
              AI English Studio
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openTranslatorWith('')}
              aria-label="Open sentence translator"
              className="min-h-[36px] px-3 rounded-xl bg-[#0B204A]/90 hover:bg-[#13326D] border border-[#38BDF8]/35 text-xs font-semibold text-[#7DD3FC] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
            >
              <Languages className="w-3.5 h-3.5" />
              <span>Translate</span>
            </button>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  lastSeenAssistantIdRef.current = null;
                  onResetChat();
                }}
                aria-label="Reset conversation"
                className="min-h-[36px] px-2.5 rounded-xl bg-[#0B204A]/90 hover:bg-[#13326D] border border-white/15 text-xs font-medium text-white inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">New</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowSettings((v) => !v)}
              aria-expanded={showSettings}
              aria-label="Open voice and learning settings"
              className={`min-h-[36px] px-3 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap ${
                showSettings
                  ? 'bg-[#38BDF8] text-[#04102A] border-transparent'
                  : 'bg-[#0B204A]/90 hover:bg-[#13326D] text-white border-white/15'
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>

        {/* Collapsible Settings Drawer (American / British Accent Switch ONLY inside Settings) */}
        {showSettings && (
          <section className="mx-4 sm:mx-8 lg:mx-10 mt-2 mb-4 rounded-2xl bg-[#0B204A]/95 border border-[#38BDF8]/30 p-4 sm:p-5 space-y-4 shadow-lg">
            <div className="flex flex-wrap items-center gap-3">
              {/* Learner Name */}
              <div className="flex items-center gap-2">
                <label htmlFor="learner-name" className="text-xs text-[#CBD5E1]">
                  Name:
                </label>
                <input
                  id="learner-name"
                  type="text"
                  value={learnerName}
                  onChange={(e) => setLearnerName(e.target.value)}
                  maxLength={32}
                  placeholder="Your name"
                  className="min-h-[34px] w-36 px-2.5 rounded-lg bg-[#04102A] border border-white/15 text-xs font-medium text-white"
                />
              </div>

              {/* American / British Accent Switch */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-[#CBD5E1]">Accent:</span>
                <div className="flex items-center gap-1 p-1 bg-[#04102A] rounded-lg border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      unlockSharedAudio();
                      setAccent('en-US');
                    }}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      accent === 'en-US'
                        ? 'bg-[#38BDF8] text-[#04102A]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    American (US)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unlockSharedAudio();
                      setAccent('en-GB');
                    }}
                    className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      accent === 'en-GB'
                        ? 'bg-[#38BDF8] text-[#04102A]'
                        : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    British (UK)
                  </button>
                </div>
              </div>

              {/* Voice Selector + Test Voice */}
              <div className="flex items-center gap-1.5">
                <label htmlFor="robot-voice" className="text-xs text-[#CBD5E1]">
                  Voice:
                </label>
                <select
                  id="robot-voice"
                  value={voice}
                  onChange={(e) => setVoice(e.target.value as CoachVoiceId)}
                  className="min-h-[34px] px-2 rounded-lg bg-[#04102A] border border-white/15 text-xs font-medium text-white"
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
                    const accentWord = accent === 'en-GB' ? 'British' : 'American';
                    void speakText(
                      `Hello! I am ${voice}, speaking in a clear ${accentWord} English voice.`,
                      slowMode
                    );
                  }}
                  className="min-h-[34px] px-3 rounded-lg bg-[#38BDF8]/20 text-[#7DD3FC] border border-[#38BDF8]/35 text-xs font-semibold hover:bg-[#38BDF8]/30 cursor-pointer whitespace-nowrap"
                >
                  Test voice
                </button>
              </div>

              {/* Level Selector */}
              <div className="flex items-center gap-1 p-1 bg-[#04102A] rounded-lg border border-white/10">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setLevel(lvl)}
                    className={`min-h-[30px] px-2.5 rounded-md text-xs font-medium cursor-pointer ${
                      level === lvl ? 'bg-[#2563EB] text-white' : 'text-[#CBD5E1] hover:text-white'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  unlockSharedAudio();
                  if (autoSpeak) stopSpeech();
                  setAutoSpeak((v) => !v);
                }}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium border inline-flex items-center gap-1.5 cursor-pointer ${
                  autoSpeak
                    ? 'bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/35'
                    : 'bg-[#04102A] text-[#CBD5E1] border-white/15'
                }`}
              >
                {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                Auto-speak {autoSpeak ? 'on' : 'off'}
              </button>

              <button
                type="button"
                onClick={() => setSlowMode((v) => !v)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  slowMode
                    ? 'bg-[#38BDF8]/20 text-[#7DD3FC] border-[#38BDF8]/35'
                    : 'bg-[#04102A] text-[#CBD5E1] border-white/15'
                }`}
              >
                0.8× Slow
              </button>

              <MicrophoneControls
                compact
                align="left"
                recorder={recorder}
                onTranscriptFromFile={(t) => {
                  setIsExpandedRoom(true);
                  void handleSendText(t);
                }}
              />

              <select
                aria-label="Tip language"
                value={hintLanguage}
                onChange={(e) => setHintLanguage(e.target.value as HintLanguage)}
                className="min-h-[34px] px-2 rounded-lg bg-[#04102A] border border-white/15 text-xs font-medium text-white"
              >
                <option value="en">Tips: English</option>
                <option value="ur">Tips: + Urdu</option>
                <option value="ps">Tips: + Pashto</option>
              </select>
            </div>
          </section>
        )}

        <div className="px-4 sm:px-8 lg:px-10 pt-2 pb-6 sm:pb-9 space-y-5 sm:space-y-6">
          {/* WELCOME BACK BANNER — exact card requested from uploaded screenshot */}
          <section className="rounded-2xl bg-gradient-to-r from-[#0A2255] via-[#0B2A66] to-[#081C44] border border-[#38BDF8]/35 p-3.5 sm:p-5 flex items-center justify-between gap-3 sm:gap-5 shadow-lg">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <button
                type="button"
                onClick={() => openSpeakingRoom({ autoGreeting: true })}
                aria-label="Open live AI English teacher"
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-[#38BDF8]/40 shrink-0 cursor-pointer hover:scale-105 transition-transform"
              >
                {!brokenImages.hero ? (
                  <img
                    src={HERO_TEACHER_IMAGE}
                    alt="Smiling AI English Teacher"
                    referrerPolicy="no-referrer"
                    onError={() => markImageBroken('hero')}
                    className="w-full h-full object-cover object-[center_14%]"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#0E3A8A] to-[#04102A]" />
                )}
              </button>

              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[#FACC15] shrink-0" />
                  <span className="text-[11px] font-medium text-[#7DD3FC]">
                    Welcome Back
                  </span>
                </div>
                <h1 className="font-display text-lg sm:text-2xl font-bold leading-tight text-white truncate">
                  Welcome Back, {learnerName.trim() || 'Yasir Jadoon'}!
                </h1>
                <p className="text-xs sm:text-sm text-[#CBD5E1] truncate">
                  Keep going! You&apos;re doing great!
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenProgress}
              aria-label="Open my progress details"
              className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
            >
              <div className="relative w-16 h-16 sm:w-20 sm:h-20">
                <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="font-mono-num text-sm sm:text-base font-bold text-white tabular-nums">
                    {overallPct}%
                  </span>
                </div>
              </div>
              <span className="text-[10px] sm:text-[11px] text-[#CBD5E1] group-hover:text-white whitespace-nowrap">
                Your Progress
              </span>
            </button>
          </section>

          {/* DAILY GOAL BAR — exact blue bar from screenshot with live 15m/5m countdown */}
          <section className="rounded-2xl bg-gradient-to-r from-[#0369A1] via-[#2563EB] to-[#0EA5E9] border border-[#7DD3FC]/40 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0 space-y-1 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                    Daily Goal
                  </p>
                  <span className="font-mono-num text-xs font-semibold text-white/95 tabular-nums">
                    {formatTimer(goalRemaining)}
                  </span>
                </div>
                <p className="text-xs text-white/90 truncate">
                  {goalRemaining === 0
                    ? `Daily ${goalMinutes}-minute goal complete!`
                    : `Practice for ${goalMinutes} minutes today`}
                </p>
                <div className="h-1.5 rounded-full bg-white/25 overflow-hidden max-w-xs">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-300"
                    style={{ width: `${goalProgressPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next: 5 | 15 = goalMinutes === 15 ? 5 : 15;
                  setGoalRunning(false);
                  setGoalMinutes(next);
                  setGoalRemaining(next * 60);
                }}
                className="min-h-[36px] px-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-semibold cursor-pointer"
              >
                {goalMinutes}m
              </button>

              <button
                type="button"
                onClick={() => {
                  if (goalRemaining === 0) setGoalRemaining(goalMinutes * 60);
                  setGoalRunning((r) => !r);
                }}
                className="min-h-[40px] px-4 sm:px-5 rounded-full bg-white hover:bg-[#E0F2FE] text-[#1D4ED8] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow cursor-pointer whitespace-nowrap"
              >
                {goalRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    Pause
                  </>
                ) : (
                  <>
                    <span>{goalRemaining === 0 ? 'Restart' : 'Start Now'}</span>
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </>
                )}
              </button>
            </div>
          </section>

          {/* 6 COLORFUL FEATURE TILES — AI Conversation | English Lessons | Speaking Games | Listening Practice | Translation | My Progress */}
          <section aria-label="Learning tools" className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => openSpeakingRoom({ autoGreeting: true })}
              className="rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#4F46E5] border border-white/15 hover:brightness-110 p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[112px] shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Mic className="w-7 h-7 text-white mb-0.5" />
              <span className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                AI Conversation
              </span>
              <span className="text-[11px] sm:text-xs text-white/85">Talk Freely</span>
            </button>

            <button
              type="button"
              onClick={() => setShowLessons(true)}
              className="rounded-2xl bg-gradient-to-br from-[#0D9488] to-[#047857] border border-white/15 hover:brightness-110 p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[112px] shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <BookOpen className="w-7 h-7 text-white mb-0.5" />
              <span className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                English Lessons
              </span>
              <span className="text-[11px] sm:text-xs text-white/85">Learn Grammar</span>
            </button>

            <button
              type="button"
              onClick={() => setShowGames(true)}
              className="rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] border border-white/15 hover:brightness-110 p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[112px] shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Gamepad2 className="w-7 h-7 text-white mb-0.5" />
              <span className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                Speaking Games
              </span>
              <span className="text-[11px] sm:text-xs text-white/90">Have Fun</span>
            </button>

            <button
              type="button"
              onClick={onOpenScenarios}
              className="rounded-2xl bg-gradient-to-br from-[#E11D48] to-[#BE123C] border border-white/15 hover:brightness-110 p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[112px] shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Headphones className="w-7 h-7 text-white mb-0.5" />
              <span className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                Listening Practice
              </span>
              <span className="text-[11px] sm:text-xs text-white/85">Understand Better</span>
            </button>

            <button
              type="button"
              onClick={() => openTranslatorWith('')}
              className="rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#0891B2] border border-white/15 hover:brightness-110 p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[112px] shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Languages className="w-7 h-7 text-white mb-0.5" />
              <span className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                Translation
              </span>
              <span className="text-[11px] sm:text-xs text-white/85">Translate Sentences</span>
            </button>

            <button
              type="button"
              onClick={onOpenProgress}
              className="rounded-2xl bg-gradient-to-br from-[#4F46E5] to-[#2563EB] border border-white/15 hover:brightness-110 p-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1.5 min-h-[112px] shadow-lg transition-all active:scale-[0.98] cursor-pointer"
            >
              <Star className="w-7 h-7 text-white fill-white/25 mb-0.5" />
              <span className="font-display text-sm sm:text-base font-bold text-white leading-tight">
                My Progress
              </span>
              <span className="text-[11px] sm:text-xs text-white/85">Track Growth</span>
            </button>
          </section>

          {/* POPULAR COURSES — See All → */}
          <section id="popular-courses" className="space-y-3.5 scroll-mt-20">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Popular Courses
              </h2>
              <button
                type="button"
                onClick={onOpenScenarios}
                className="text-xs sm:text-sm font-semibold text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>See All</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex overflow-x-auto snap-x snap-mandatory sm:grid sm:grid-cols-3 gap-3 sm:gap-4 pb-1 -mx-1 px-1">
              {POPULAR_COURSES.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  disabled={isSending}
                  onClick={() => {
                    setLevel(course.badge);
                    unlockSharedAudio();
                    setIsExpandedRoom(true);
                    void handleSendText(course.prompt);
                  }}
                  className="group relative min-w-[200px] sm:min-w-0 w-[68%] sm:w-auto shrink-0 snap-start rounded-2xl overflow-hidden border border-[#38BDF8]/25 bg-[#08193A] text-left cursor-pointer hover:border-[#38BDF8]/65 transition-all disabled:opacity-60"
                >
                  <div className="relative h-36 sm:h-44 overflow-hidden">
                    {!brokenImages[course.id] ? (
                      <img
                        src={course.image}
                        alt={course.alt}
                        referrerPolicy="no-referrer"
                        onError={() => markImageBroken(course.id)}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className={`w-full h-full bg-gradient-to-br ${course.fallbackGradient}`} />
                    )}

                    <span
                      className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shadow-sm ${course.badgeClass}`}
                    >
                      {course.badge}
                    </span>

                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#04102A] via-[#04102A]/75 to-transparent" />

                    <div className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm sm:text-base font-bold text-white leading-tight truncate">
                          {course.title}
                        </h3>
                        <p className="text-[11px] sm:text-xs text-[#CBD5E1] truncate mt-0.5">
                          {course.subtitle}
                        </p>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-[#2563EB] group-hover:bg-[#3B82F6] text-white flex items-center justify-center shrink-0 shadow-md transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* SPEAKING PRACTICE BANNER */}
          <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#2E1065] via-[#3B21A8] to-[#1E3A8A] border border-[#8B5CF6]/45 px-4 py-4 sm:px-6 sm:py-5 shadow-xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 bottom-0 h-12 flex items-end justify-center gap-1 opacity-30"
            >
              {WAVEFORM_BARS.map((h, i) => (
                <span
                  key={i}
                  className="w-1 rounded-full bg-gradient-to-t from-[#38BDF8] to-[#A855F7]"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>

            <div className="relative z-10 flex items-center justify-between gap-3 sm:gap-5">
              <div className="flex items-center gap-3.5 sm:gap-5 min-w-0">
                <button
                  type="button"
                  onClick={() => openSpeakingRoom({ startMic: true })}
                  aria-label="Start live microphone speaking practice"
                  className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#2563EB] ring-4 ring-[#A78BFA]/35 shadow-[0_0_26px_rgba(139,92,246,0.65)] flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
                >
                  <Mic className="w-7 h-7 text-white" />
                </button>

                <div className="min-w-0 space-y-0.5">
                  <h2 className="font-display text-base sm:text-xl font-bold text-white leading-tight">
                    Speaking Practice
                  </h2>
                  <p className="text-xs sm:text-sm text-[#E2E8F0] leading-snug max-w-md">
                    Talk with your AI teacher and improve your pronunciation.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => openSpeakingRoom({ autoGreeting: true })}
                className="min-h-[42px] px-4 sm:px-6 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:brightness-110 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-lg whitespace-nowrap shrink-0 cursor-pointer transition-all"
              >
                <span>Start Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* YOUR ACHIEVEMENTS */}
          <section className="space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white tracking-tight">
                Your Achievements
              </h2>
              <button
                type="button"
                onClick={onOpenProgress}
                className="text-xs sm:text-sm font-semibold text-[#38BDF8] hover:text-[#7DD3FC] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>View All</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3.5">
              <button
                type="button"
                onClick={onOpenProgress}
                className="rounded-2xl bg-[#0A1E47]/90 border border-[#38BDF8]/25 hover:border-[#38BDF8]/55 py-3.5 px-1 sm:py-4 sm:px-3 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer"
              >
                <Trophy className="w-6 h-6 sm:w-7 sm:h-7 text-[#FBBF24]" />
                <span className="font-mono-num text-base sm:text-xl font-bold text-white tabular-nums leading-none mt-1">
                  {lessonsCount}
                </span>
                <span className="text-[11px] sm:text-xs text-[#CBD5E1] font-medium">Lessons</span>
              </button>

              <button
                type="button"
                onClick={onOpenProgress}
                className="rounded-2xl bg-[#0A1E47]/90 border border-[#38BDF8]/25 hover:border-[#38BDF8]/55 py-3.5 px-1 sm:py-4 sm:px-3 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer"
              >
                <Star className="w-6 h-6 sm:w-7 sm:h-7 text-[#FACC15] fill-[#FACC15]" />
                <span className="font-mono-num text-base sm:text-xl font-bold text-white tabular-nums leading-none mt-1">
                  {accuracyPercent}%
                </span>
                <span className="text-[11px] sm:text-xs text-[#CBD5E1] font-medium">Accuracy</span>
              </button>

              <button
                type="button"
                onClick={onOpenProgress}
                className="rounded-2xl bg-[#0A1E47]/90 border border-[#38BDF8]/25 hover:border-[#38BDF8]/55 py-3.5 px-1 sm:py-4 sm:px-3 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer"
              >
                <Flame className="w-6 h-6 sm:w-7 sm:h-7 text-[#FB923C]" />
                <span className="font-mono-num text-base sm:text-xl font-bold text-white tabular-nums leading-none mt-1">
                  {progress.streakDays}
                </span>
                <span className="text-[11px] sm:text-xs text-[#CBD5E1] font-medium">Streak</span>
              </button>

              <button
                type="button"
                onClick={onOpenProgress}
                className="rounded-2xl bg-[#0A1E47]/90 border border-[#38BDF8]/25 hover:border-[#38BDF8]/55 py-3.5 px-1 sm:py-4 sm:px-3 flex flex-col items-center justify-center gap-1 text-center transition-colors cursor-pointer"
              >
                <Award className="w-6 h-6 sm:w-7 sm:h-7 text-[#F59E0B]" />
                <span className="font-mono-num text-base sm:text-xl font-bold text-white tabular-nums leading-none mt-1">
                  {certificatesCount}
                </span>
                <span className="text-[11px] sm:text-xs text-[#CBD5E1] font-medium">
                  Certificate
                </span>
              </button>
            </div>
          </section>

          {/* Optional Conversation Log */}
          {messages.length > 0 && (
            <section className="space-y-2.5">
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="text-xs font-medium text-[#7DD3FC] hover:underline cursor-pointer"
              >
                {showHistory
                  ? 'Hide conversation log'
                  : `Show conversation log (${messages.length})`}
              </button>

              {showHistory && (
                <div className="rounded-2xl bg-[#081A3E]/90 border border-white/12 divide-y divide-white/10">
                  {messages.map((m) => (
                    <div key={m.id} className="p-3.5 flex flex-col gap-1">
                      <p className="text-[11px] font-medium text-[#94A3B8]">
                        {m.role === 'user' ? 'You' : `AI Teacher (${voice})`}
                      </p>
                      <p className="text-sm text-white">{m.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Full-Screen Expanded AI Teacher Speaking Room (animated talking mouth + live mic) */}
      {isExpandedRoom && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen AI Teacher speaking room"
          className="fixed inset-0 z-50 bg-gradient-to-b from-[#040B1A] via-[#081733] to-[#0B234A] text-white flex flex-col justify-between p-4 sm:p-6 overflow-y-auto"
        >
          <div className="w-full max-w-2xl mx-auto flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setIsExpandedRoom(false)}
              className="min-h-[40px] px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <span className="text-xs font-medium text-[#7DD3FC] truncate">
              {personality.label} · {voice}
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openTranslatorWith(spokenText)}
                aria-label="Translate reply"
                className="min-h-[34px] px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#7DD3FC] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <Languages className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Translate</span>
              </button>
              <SpeakButton text={spokenText} voice={voice} slow={false} compact label="Listen" />
              <SpeakButton text={spokenText} voice={voice} slow compact label="0.8×" />
            </div>
          </div>

          <div className="w-full max-w-2xl mx-auto flex flex-col items-center gap-4 my-3 flex-1 justify-center">
            <HumanoidRobotStage
              state={robotState}
              variant={avatarVariant}
              statusText={statusText}
              inputLevel={recorder.inputLevel}
              className="w-full max-w-sm sm:max-w-md aspect-square max-h-[48vh]"
            />

            <p className="font-display text-lg sm:text-2xl font-medium leading-snug text-center text-white max-w-xl text-balance">
              “{spokenText}”
            </p>

            <div className="max-w-full overflow-x-auto pb-1">
              <div className="inline-flex items-center gap-1.5 min-w-max">
                {PERSONALITIES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      unlockSharedAudio();
                      stopSpeech();
                      setPersonalityId(p.id);
                      if (autoSpeak) void speakText(p.greeting, slowMode);
                    }}
                    className={`min-h-[32px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      personalityId === p.id
                        ? 'bg-[#38BDF8]/25 text-[#7DD3FC] border border-[#38BDF8]/40'
                        : 'bg-white/8 text-[#CBD5E1] border border-transparent hover:bg-white/15'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {voiceBlocked && (
              <button
                type="button"
                onClick={() => {
                  unlockSharedAudio();
                  void speakText(spokenText, slowMode);
                }}
                className="min-h-[36px] px-4 rounded-xl bg-[#38BDF8]/20 text-[#7DD3FC] border border-[#38BDF8]/35 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Tap to hear reply
              </button>
            )}

            {/* Complete Suggested Polish card inside the AI Teacher speaking room */}
            {latestUser?.feedback && (
              <div className="w-full max-w-xl rounded-2xl bg-[#0A1E47]/95 border border-[#38BDF8]/25 p-4 text-left space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#34D399]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {latestUser.feedback.corrected ? 'Suggested polish' : 'Sounds natural'}
                  </span>
                  <span className="font-mono-num text-[#CBD5E1] tabular-nums">
                    Grammar {latestUser.feedback.scores.grammar}/5 · Vocab{' '}
                    {latestUser.feedback.scores.vocabulary}/5 · Clarity{' '}
                    {latestUser.feedback.scores.clarity}/5
                  </span>
                </div>

                {latestUser.feedback.corrected && (
                  <div className="space-y-2">
                    <p className="text-sm sm:text-base font-medium text-white">
                      “{latestUser.feedback.corrected}”
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <SpeakButton
                        text={latestUser.feedback.corrected}
                        voice={voice}
                        compact
                        label="Hear"
                      />
                      <button
                        type="button"
                        onClick={() => openTranslatorWith(latestUser.feedback!.corrected)}
                        className="min-h-[32px] px-2.5 rounded-lg text-xs font-medium bg-[#04102A] border border-white/15 text-[#7DD3FC] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Languages className="w-3.5 h-3.5" />
                        Translate
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onToggleSavePhrase(latestUser.feedback!.corrected, robotScenario.title)
                        }
                        className="min-h-[32px] px-2.5 rounded-lg text-xs font-medium bg-[#04102A] border border-white/15 text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        {isPhraseSaved(latestUser.feedback.corrected) ? (
                          <>
                            <BookmarkCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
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

                {latestUser.feedback.tip && (
                  <p className="text-xs leading-relaxed text-[#CBD5E1]">
                    {latestUser.feedback.tip}
                  </p>
                )}

                {latestUser.feedback.betterPhrases.length > 0 && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <p className="text-xs font-medium text-[#94A3B8]">
                      Another natural way to say it
                    </p>
                    <div className="space-y-2">
                      {latestUser.feedback.betterPhrases.map((phrase) => (
                        <div key={phrase} className="space-y-1.5">
                          <p className="text-sm text-white">“{phrase}”</p>
                          <div className="flex items-center gap-2">
                            <SpeakButton text={phrase} voice={voice} compact label="Listen" />
                            <button
                              type="button"
                              onClick={() => onToggleSavePhrase(phrase, robotScenario.title)}
                              className="min-h-[30px] px-2.5 rounded-lg text-xs font-medium text-[#7DD3FC] hover:text-white cursor-pointer"
                            >
                              {isPhraseSaved(phrase) ? 'Saved' : 'Save'}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="w-full max-w-2xl mx-auto space-y-2.5 pt-3 border-t border-white/10">
            {recorder.isRecording && (
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-[#FCA5A5] whitespace-nowrap tabular-nums">
                  Mic On · {formatTimer(recorder.recordingSeconds)}
                </span>
                <div className="flex-1">
                  <MicrophoneLevelBar level={recorder.inputLevel} active />
                </div>
              </div>
            )}

            {recorder.liveTranscript && (
              <p className="text-xs text-[#E2E8F0] truncate text-center">
                “{recorder.liveTranscript}”
              </p>
            )}

            {(recorder.error || chatError || voiceError) && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <p className="text-xs text-[#FCA5A5] text-center">
                  {recorder.error || chatError || voiceError}
                </p>
                {showEnableMicButton && (
                  <button
                    type="button"
                    onClick={() => void handleEnableMic()}
                    className="min-h-[32px] px-3 rounded-lg bg-[#38BDF8] text-[#071526] text-xs font-semibold cursor-pointer"
                  >
                    Enable Mic
                  </button>
                )}
              </div>
            )}

            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendText();
              }}
            >
              <button
                type="button"
                onClick={() => void handleMicToggle()}
                disabled={isSending || recorder.isTranscribing}
                aria-label={recorder.isRecording ? 'Stop and send' : 'Turn microphone on'}
                className={`min-h-[52px] px-5 rounded-2xl text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                  recorder.isRecording
                    ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                    : 'bg-[#2563EB] hover:bg-[#3B82F6] text-white shadow-lg shadow-blue-600/35'
                }`}
              >
                {recorder.isTranscribing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Listening…</span>
                  </>
                ) : recorder.isRecording ? (
                  <>
                    <Square className="w-4 h-4 fill-current" />
                    <span>Send</span>
                  </>
                ) : (
                  <>
                    <Mic className="w-5 h-5" />
                    <span>Mic</span>
                  </>
                )}
              </button>

              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                disabled={isSending || recorder.isRecording}
                placeholder="Speak or type to AI teacher…"
                className="flex-1 min-w-0 min-h-[52px] px-4 rounded-2xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-[#CBD5E1]/75 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/60"
              />

              <button
                type="submit"
                disabled={!draft.trim() || isSending || recorder.isRecording}
                aria-label="Send message"
                className="min-h-[52px] min-w-[52px] rounded-2xl bg-white hover:bg-[#E2E8F0] text-[#071526] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-40"
              >
                {isSending ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Modals: Translation, English Lessons, Speaking Games */}
      <TranslatorModal
        open={showTranslator}
        onClose={() => setShowTranslator(false)}
        voice={voice}
        initialText={translatorInitialText}
      />

      <EnglishLessonsModal
        open={showLessons}
        onClose={() => setShowLessons(false)}
        voice={voice}
        initialLevel={level}
        onPracticeLesson={(prompt, lessonLevel) => {
          setLevel(lessonLevel);
          unlockSharedAudio();
          setIsExpandedRoom(true);
          void handleSendText(prompt);
        }}
        onTranslateText={(txt) => {
          setShowLessons(false);
          openTranslatorWith(txt);
        }}
      />

      <SpeakingGamesModal
        open={showGames}
        onClose={() => setShowGames(false)}
        voice={voice}
      />
    </div>
  );
};
