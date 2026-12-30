export type EnglishTab = 'practice' | 'scenarios' | 'pronunciation' | 'robot' | 'progress';

export type EnglishLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type CoachVoiceId = 'Kore' | 'Puck' | 'Charon' | 'Zephyr';

export type VoiceAccent = 'en-US' | 'en-GB';

export type HintLanguage = 'en' | 'ur' | 'ps';

export interface CoachVoiceOption {
  id: CoachVoiceId;
  label: string;
  accentNote: string;
}

export interface SpeakingScenario {
  id: string;
  title: string;
  category: 'Daily Life' | 'Career' | 'Travel' | 'Exams';
  level: EnglishLevel;
  durationMinutes: number;
  goal: string;
  starterLine: string;
  systemPrompt: string;
}

export interface SpeakingScores {
  grammar: number;
  vocabulary: number;
  clarity: number;
}

export interface CoachFeedback {
  corrected: string;
  tip: string;
  betterPhrases: string[];
  scores: SpeakingScores;
}

export interface PracticeMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  feedback?: CoachFeedback;
}

export interface PronunciationDrill {
  id: string;
  group: 'TH Sounds' | 'R & L' | 'V & W' | 'Stress & Linking';
  level: EnglishLevel;
  sentence: string;
  stressGuide: string;
  tip: string;
}

export interface PronunciationResult {
  targetSentence: string;
  spokenTranscript: string;
  accuracyPercent: number;
  summary: string;
  wordsToPractice: Array<{ word: string; hint: string }>;
  rhythmTip: string;
}

export interface SavedPhrase {
  id: string;
  phrase: string;
  context: string;
  savedAt: string;
}

export interface RecentFeedbackItem {
  id: string;
  said: string;
  corrected: string;
  tip: string;
  scenarioTitle: string;
  createdAt: string;
}

export interface ProgressState {
  totalTurns: number;
  pronunciationChecks: number;
  streakDays: number;
  lastPracticeDate: string;
  scenariosCompleted: string[];
  savedPhrases: SavedPhrase[];
  recentFeedback: RecentFeedbackItem[];
}
