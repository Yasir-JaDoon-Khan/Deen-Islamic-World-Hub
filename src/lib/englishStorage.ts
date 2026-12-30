import { ProgressState, RecentFeedbackItem, SavedPhrase } from '../types/english';

const PROGRESS_KEY = 'speakfluent_progress_v1';
const THEME_KEY = 'speakfluent_theme_v1';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDefaultProgress(): ProgressState {
  return {
    totalTurns: 0,
    pronunciationChecks: 0,
    streakDays: 0,
    lastPracticeDate: '',
    scenariosCompleted: [],
    savedPhrases: [],
    recentFeedback: [],
  };
}

export function loadProgress(): ProgressState {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return getDefaultProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      totalTurns: Number(parsed.totalTurns) || 0,
      pronunciationChecks: Number(parsed.pronunciationChecks) || 0,
      streakDays: Number(parsed.streakDays) || 0,
      lastPracticeDate: typeof parsed.lastPracticeDate === 'string' ? parsed.lastPracticeDate : '',
      scenariosCompleted: Array.isArray(parsed.scenariosCompleted) ? parsed.scenariosCompleted : [],
      savedPhrases: Array.isArray(parsed.savedPhrases) ? parsed.savedPhrases : [],
      recentFeedback: Array.isArray(parsed.recentFeedback) ? parsed.recentFeedback : [],
    };
  } catch {
    return getDefaultProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function updateStreak(prev: ProgressState): { streakDays: number; lastPracticeDate: string } {
  const today = getTodayKey();
  if (prev.lastPracticeDate === today) {
    return { streakDays: Math.max(1, prev.streakDays), lastPracticeDate: today };
  }
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yKey = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, '0')}-${String(yesterdayDate.getDate()).padStart(2, '0')}`;
  if (prev.lastPracticeDate === yKey) {
    return { streakDays: prev.streakDays + 1, lastPracticeDate: today };
  }
  return { streakDays: 1, lastPracticeDate: today };
}

export function appendFeedback(
  prev: ProgressState,
  item: Omit<RecentFeedbackItem, 'id' | 'createdAt'>
): RecentFeedbackItem[] {
  const next: RecentFeedbackItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  return [next, ...prev.recentFeedback].slice(0, 20);
}

export function toggleSavedPhrase(
  prev: ProgressState,
  phrase: string,
  context: string
): SavedPhrase[] {
  const clean = phrase.trim();
  const exists = prev.savedPhrases.some((p) => p.phrase.toLowerCase() === clean.toLowerCase());
  if (exists) {
    return prev.savedPhrases.filter((p) => p.phrase.toLowerCase() !== clean.toLowerCase());
  }
  return [
    {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      phrase: clean,
      context,
      savedAt: new Date().toISOString(),
    },
    ...prev.savedPhrases,
  ];
}

export function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore
  }
  return 'light';
}

export function saveTheme(theme: 'light' | 'dark'): void {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}
