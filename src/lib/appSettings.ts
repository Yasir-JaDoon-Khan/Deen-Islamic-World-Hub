import { ChatMessage, CompanionMode } from '../types';

// ─────────────────────── App Appearance & Accessibility Settings ───────────────────────
export type FontScale = 'sm' | 'md' | 'lg' | 'xl';

export interface AccessibilityPrefs {
  fontScale: FontScale;
  highContrast: boolean;
  reduceMotion: boolean;
  readingComfort: boolean;
  screenReaderAnnouncements: boolean;
  appPasscodeEnabled: boolean;
  appPasscodeHash?: string;
}

const A11Y_KEY = 'noor_accessibility_v1';

export const DEFAULT_A11Y_PREFS: AccessibilityPrefs = {
  fontScale: 'md',
  highContrast: false,
  reduceMotion: false,
  readingComfort: false,
  screenReaderAnnouncements: true,
  appPasscodeEnabled: false,
};

export function loadAccessibilityPrefs(): AccessibilityPrefs {
  if (typeof window === 'undefined') return DEFAULT_A11Y_PREFS;
  try {
    const raw = window.localStorage.getItem(A11Y_KEY);
    if (!raw) return DEFAULT_A11Y_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    const validScale: FontScale =
      parsed.fontScale === 'sm' ||
      parsed.fontScale === 'md' ||
      parsed.fontScale === 'lg' ||
      parsed.fontScale === 'xl'
        ? parsed.fontScale
        : 'md';
    return {
      fontScale: validScale,
      highContrast: Boolean(parsed.highContrast),
      reduceMotion: Boolean(parsed.reduceMotion),
      readingComfort: Boolean(parsed.readingComfort),
      screenReaderAnnouncements:
        parsed.screenReaderAnnouncements !== undefined
          ? Boolean(parsed.screenReaderAnnouncements)
          : true,
      appPasscodeEnabled: Boolean(parsed.appPasscodeEnabled),
      appPasscodeHash:
        typeof parsed.appPasscodeHash === 'string' ? parsed.appPasscodeHash : undefined,
    };
  } catch {
    return DEFAULT_A11Y_PREFS;
  }
}

export function saveAccessibilityPrefs(prefs: AccessibilityPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(A11Y_KEY, JSON.stringify(prefs));
  } catch {
    // ignore quota errors
  }
}

export function applyAccessibilityPrefs(prefs: AccessibilityPrefs): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.fontScale = prefs.fontScale;
  root.classList.toggle('a11y-high-contrast', prefs.highContrast);
  root.classList.toggle('a11y-reduce-motion', prefs.reduceMotion);
  root.classList.toggle('a11y-reading-comfort', prefs.readingComfort);
}

// ─────────────────────── Local Accounts & Authentication (Salted SHA-256) ───────────────────────
export interface LocalAccountRecord {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  role: 'member' | 'admin';
  createdAt: string;
  lastLoginAt: string;
}

export type PublicAccountProfile = Omit<LocalAccountRecord, 'salt' | 'passwordHash'>;

const ACCOUNTS_KEY = 'noor_accounts_v1';
const SESSION_KEY = 'noor_session_v1';

function toPublic(rec: LocalAccountRecord): PublicAccountProfile {
  return {
    id: rec.id,
    name: rec.name,
    email: rec.email,
    role: rec.role,
    createdAt: rec.createdAt,
    lastLoginAt: rec.lastLoginAt,
  };
}

function loadRawAccounts(): LocalAccountRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalAccountRecord[]) : [];
  } catch {
    return [];
  }
}

function saveRawAccounts(list: LocalAccountRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
  } catch {
    // ignore quota errors
  }
}

export function generateSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function hashSecret(secret: string, salt: string): Promise<string> {
  const text = `${salt}:${secret}`;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoded = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Safe deterministic fallback if subtle crypto unavailable on insecure context
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb-${(h >>> 0).toString(16)}`;
}

export function getActiveAccount(): PublicAccountProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const id = window.localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const match = loadRawAccounts().find((a) => a.id === id);
    return match ? toPublic(match) : null;
  } catch {
    return null;
  }
}

export function getAllAccountsMeta(): PublicAccountProfile[] {
  return loadRawAccounts().map(toPublic);
}

export async function registerLocalAccount(params: {
  name: string;
  email: string;
  password: string;
}): Promise<{ ok: true; profile: PublicAccountProfile } | { ok: false; error: string }> {
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  const password = params.password;

  if (name.length < 2) return { ok: false, error: 'Please enter your name (at least 2 characters).' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = loadRawAccounts();
  if (accounts.some((a) => a.email === email)) {
    return { ok: false, error: 'An account with this email already exists on this device.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashSecret(password, salt);
  const nowIso = new Date().toISOString();
  const record: LocalAccountRecord = {
    id: `acct-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name,
    email,
    salt,
    passwordHash,
    role: accounts.length === 0 ? 'admin' : 'member',
    createdAt: nowIso,
    lastLoginAt: nowIso,
  };

  saveRawAccounts([...accounts, record]);
  window.localStorage.setItem(SESSION_KEY, record.id);
  return { ok: true, profile: toPublic(record) };
}

export async function loginLocalAccount(params: {
  email: string;
  password: string;
}): Promise<{ ok: true; profile: PublicAccountProfile } | { ok: false; error: string }> {
  const email = params.email.trim().toLowerCase();
  const password = params.password;
  if (!email || !password) {
    return { ok: false, error: 'Please enter both email and password.' };
  }
  const accounts = loadRawAccounts();
  const idx = accounts.findIndex((a) => a.email === email);
  if (idx === -1) {
    return { ok: false, error: 'No local account found for that email on this device.' };
  }
  const candidate = await hashSecret(password, accounts[idx].salt);
  if (candidate !== accounts[idx].passwordHash) {
    return { ok: false, error: 'Incorrect password. Please try again.' };
  }
  accounts[idx] = { ...accounts[idx], lastLoginAt: new Date().toISOString() };
  saveRawAccounts(accounts);
  window.localStorage.setItem(SESSION_KEY, accounts[idx].id);
  return { ok: true, profile: toPublic(accounts[idx]) };
}

export function logoutLocalAccount(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function updateLocalAccountProfile(params: {
  name: string;
  email: string;
}): { ok: true; profile: PublicAccountProfile } | { ok: false; error: string } {
  const id = window.localStorage.getItem(SESSION_KEY);
  if (!id) return { ok: false, error: 'No active account.' };
  const name = params.name.trim();
  const email = params.email.trim().toLowerCase();
  if (name.length < 2) return { ok: false, error: 'Name must be at least 2 characters.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const accounts = loadRawAccounts();
  const idx = accounts.findIndex((a) => a.id === id);
  if (idx === -1) return { ok: false, error: 'Account not found.' };
  if (accounts.some((a, i) => i !== idx && a.email === email)) {
    return { ok: false, error: 'Another local account already uses this email.' };
  }
  accounts[idx] = { ...accounts[idx], name, email };
  saveRawAccounts(accounts);
  return { ok: true, profile: toPublic(accounts[idx]) };
}

export async function changeLocalAccountPassword(params: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = window.localStorage.getItem(SESSION_KEY);
  if (!id) return { ok: false, error: 'Sign in first to change your password.' };
  if (params.newPassword.length < 6) {
    return { ok: false, error: 'New password must be at least 6 characters.' };
  }
  const accounts = loadRawAccounts();
  const idx = accounts.findIndex((a) => a.id === id);
  if (idx === -1) return { ok: false, error: 'Account not found.' };
  const oldHash = await hashSecret(params.currentPassword, accounts[idx].salt);
  if (oldHash !== accounts[idx].passwordHash) {
    return { ok: false, error: 'Current password is incorrect.' };
  }
  const newSalt = generateSalt();
  const newHash = await hashSecret(params.newPassword, newSalt);
  accounts[idx] = { ...accounts[idx], salt: newSalt, passwordHash: newHash };
  saveRawAccounts(accounts);
  return { ok: true };
}

export function deleteLocalAccountById(accountId: string): void {
  const accounts = loadRawAccounts().filter((a) => a.id !== accountId);
  saveRawAccounts(accounts);
  if (window.localStorage.getItem(SESSION_KEY) === accountId) {
    window.localStorage.removeItem(SESSION_KEY);
  }
}

export function toggleLocalAccountRole(accountId: string): PublicAccountProfile[] {
  const accounts = loadRawAccounts().map((a) =>
    a.id === accountId ? { ...a, role: a.role === 'admin' ? ('member' as const) : ('admin' as const) } : a
  );
  saveRawAccounts(accounts);
  return accounts.map(toPublic);
}

// ─────────────────────── Saved AI Conversations (Chat History) ───────────────────────
export interface SavedConversation {
  id: string;
  title: string;
  mode: CompanionMode;
  messages: ChatMessage[];
  pinned?: boolean;
  updatedAt: string;
  createdAt: string;
}

const CHAT_HISTORY_KEY = 'noor_chat_history_v1';

export function loadSavedConversations(): SavedConversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHAT_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedConversation[]) : [];
  } catch {
    return [];
  }
}

export function saveSavedConversations(items: SavedConversation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore quota errors
  }
}

// ─────────────────────── Quran Reading Tracker ───────────────────────
export interface QuranTrackerState {
  completedSurahs: number[];
  lastReadSurah: number;
  lastReadAt: string;
  dailyGoalMinutes: number;
  loggedMinutesByDay: Record<string, number>;
  notes: Record<number, string>;
}

const QURAN_TRACKER_KEY = 'noor_quran_tracker_v1';

export const DEFAULT_QURAN_TRACKER: QuranTrackerState = {
  completedSurahs: [],
  lastReadSurah: 1,
  lastReadAt: '',
  dailyGoalMinutes: 15,
  loggedMinutesByDay: {},
  notes: {},
};

export function loadQuranTracker(): QuranTrackerState {
  if (typeof window === 'undefined') return DEFAULT_QURAN_TRACKER;
  try {
    const raw = window.localStorage.getItem(QURAN_TRACKER_KEY);
    if (!raw) return DEFAULT_QURAN_TRACKER;
    const p = JSON.parse(raw) as Partial<QuranTrackerState>;
    return {
      completedSurahs: Array.isArray(p.completedSurahs)
        ? p.completedSurahs.filter((n) => typeof n === 'number' && n >= 1 && n <= 114)
        : [],
      lastReadSurah:
        typeof p.lastReadSurah === 'number' && p.lastReadSurah >= 1 && p.lastReadSurah <= 114
          ? p.lastReadSurah
          : 1,
      lastReadAt: typeof p.lastReadAt === 'string' ? p.lastReadAt : '',
      dailyGoalMinutes:
        typeof p.dailyGoalMinutes === 'number' && p.dailyGoalMinutes >= 5 && p.dailyGoalMinutes <= 180
          ? p.dailyGoalMinutes
          : 15,
      loggedMinutesByDay:
        p.loggedMinutesByDay && typeof p.loggedMinutesByDay === 'object'
          ? p.loggedMinutesByDay
          : {},
      notes: p.notes && typeof p.notes === 'object' ? p.notes : {},
    };
  } catch {
    return DEFAULT_QURAN_TRACKER;
  }
}

export function saveQuranTracker(state: QuranTrackerState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QURAN_TRACKER_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

// ─────────────────────── Quiz & Arabic Learning Progress ───────────────────────
export interface QuizProgressState {
  totalAnswered: number;
  totalCorrect: number;
  bestScoreByTopic: Record<string, number>;
  streakDays: number;
  lastPlayedDate: string;
}

const QUIZ_KEY = 'noor_quiz_progress_v1';

export function loadQuizProgress(): QuizProgressState {
  if (typeof window === 'undefined') {
    return { totalAnswered: 0, totalCorrect: 0, bestScoreByTopic: {}, streakDays: 0, lastPlayedDate: '' };
  }
  try {
    const raw = window.localStorage.getItem(QUIZ_KEY);
    if (!raw) {
      return { totalAnswered: 0, totalCorrect: 0, bestScoreByTopic: {}, streakDays: 0, lastPlayedDate: '' };
    }
    const p = JSON.parse(raw) as Partial<QuizProgressState>;
    return {
      totalAnswered: Number(p.totalAnswered) || 0,
      totalCorrect: Number(p.totalCorrect) || 0,
      bestScoreByTopic: p.bestScoreByTopic && typeof p.bestScoreByTopic === 'object' ? p.bestScoreByTopic : {},
      streakDays: Number(p.streakDays) || 0,
      lastPlayedDate: typeof p.lastPlayedDate === 'string' ? p.lastPlayedDate : '',
    };
  } catch {
    return { totalAnswered: 0, totalCorrect: 0, bestScoreByTopic: {}, streakDays: 0, lastPlayedDate: '' };
  }
}

export function saveQuizProgress(state: QuizProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUIZ_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export interface ArabicProgressState {
  masteredLetters: string[];
  masteredWords: string[];
}

const ARABIC_KEY = 'noor_arabic_progress_v1';

export function loadArabicProgress(): ArabicProgressState {
  if (typeof window === 'undefined') return { masteredLetters: [], masteredWords: [] };
  try {
    const raw = window.localStorage.getItem(ARABIC_KEY);
    if (!raw) return { masteredLetters: [], masteredWords: [] };
    const p = JSON.parse(raw) as Partial<ArabicProgressState>;
    return {
      masteredLetters: Array.isArray(p.masteredLetters) ? p.masteredLetters : [],
      masteredWords: Array.isArray(p.masteredWords) ? p.masteredWords : [],
    };
  } catch {
    return { masteredLetters: [], masteredWords: [] };
  }
}

export function saveArabicProgress(state: ArabicProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ARABIC_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function exportAllLocalWorkspaceData(): string {
  const payload: Record<string, unknown> = {
    app: 'Islamic AI Hub',
    version: '2.5.0',
    exportedAt: new Date().toISOString(),
    data: {} as Record<string, unknown>,
  };
  const bucket = payload.data as Record<string, unknown>;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith('noor_')) continue;
      // Exclude raw password hashes/salts from plain export
      if (key === ACCOUNTS_KEY) {
        bucket[key] = getAllAccountsMeta();
        continue;
      }
      const raw = window.localStorage.getItem(key);
      if (raw === null) continue;
      try {
        bucket[key] = JSON.parse(raw);
      } catch {
        bucket[key] = raw;
      }
    }
  } catch {
    // ignore
  }
  return JSON.stringify(payload, null, 2);
}

export function downloadWorkspaceBackup(): { ok: boolean; filename: string; error?: string } {
  const filename = `islamic-ai-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
  try {
    const json = exportAllLocalWorkspaceData();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    window.setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch {
        // ignore
      }
      URL.revokeObjectURL(url);
    }, 1500);
    return { ok: true, filename };
  } catch (err) {
    return {
      ok: false,
      filename,
      error: err instanceof Error ? err.message : 'Unable to download backup file.',
    };
  }
}

export async function wipeAllLocalWorkspaceData(): Promise<void> {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('noor_')) toRemove.push(key);
    }
    for (const key of toRemove) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore
  }
  try {
    if ('caches' in window) {
      await caches.delete('noor-offline-naat-v1');
    }
  } catch {
    // ignore
  }
}
