import React, { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  BookOpen,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  MessageCircle,
  RotateCcw,
  Search,
  Volume2,
} from 'lucide-react';
import { AUTHENTIC_HADITHS, HADITH_CATEGORIES, type HadithCategory } from '../data/hadithLibraryData';
import {
  ARABIC_ALPHABET,
  ISLAMIC_QUIZ_QUESTIONS,
  QUIZ_TOPICS,
  QURANIC_VOCABULARY,
  type QuizTopic,
} from '../data/islamicLearningData';
import { BookmarkItem, CompanionMode, ViewTab } from '../types';
import {
  loadArabicProgress,
  loadQuizProgress,
  loadQuranTracker,
  saveArabicProgress,
  saveQuizProgress,
  saveQuranTracker,
  type ArabicProgressState,
  type QuizProgressState,
  type QuranTrackerState,
} from '../lib/appSettings';
import { formatDateKey } from '../lib/prayerTimes';

const SURAH_NAMES_SHORT: readonly string[] = [
  'Al-Fatihah', 'Al-Baqarah', 'Ali \'Imran', 'An-Nisa', 'Al-Ma\'idah', 'Al-An\'am', 'Al-A\'raf', 'Al-Anfal',
  'At-Tawbah', 'Yunus', 'Hud', 'Yusuf', 'Ar-Ra\'d', 'Ibrahim', 'Al-Hijr', 'An-Nahl',
  'Al-Isra', 'Al-Kahf', 'Maryam', 'Taha', 'Al-Anbiya', 'Al-Hajj', 'Al-Mu\'minun', 'An-Nur',
  'Al-Furqan', 'Ash-Shu\'ara', 'An-Naml', 'Al-Qasas', 'Al-\'Ankabut', 'Ar-Rum', 'Luqman', 'As-Sajdah',
  'Al-Ahzab', 'Saba', 'Fatir', 'Ya-Sin', 'As-Saffat', 'Sad', 'Az-Zumar', 'Ghafir',
  'Fussilat', 'Ash-Shura', 'Az-Zukhruf', 'Ad-Dukhan', 'Al-Jathiyah', 'Al-Ahqaf', 'Muhammad', 'Al-Fath',
  'Al-Hujurat', 'Qaf', 'Adh-Dhariyat', 'At-Tur', 'An-Najm', 'Al-Qamar', 'Ar-Rahman', 'Al-Waqi\'ah',
  'Al-Hadid', 'Al-Mujadila', 'Al-Hashr', 'Al-Mumtahanah', 'As-Saff', 'Al-Jumu\'ah', 'Al-Munafiqun', 'At-Taghabun',
  'At-Talaq', 'At-Tahrim', 'Al-Mulk', 'Al-Qalam', 'Al-Haqqah', 'Al-Ma\'arij', 'Nuh', 'Al-Jinn',
  'Al-Muzzammil', 'Al-Muddaththir', 'Al-Qiyamah', 'Al-Insan', 'Al-Mursalat', 'An-Naba', 'An-Nazi\'at', '\'Abasa',
  'At-Takwir', 'Al-Infitar', 'Al-Mutaffifin', 'Al-Inshiqaq', 'Al-Buruj', 'At-Tariq', 'Al-A\'la', 'Al-Ghashiyah',
  'Al-Fajr', 'Al-Balad', 'Ash-Shams', 'Al-Layl', 'Ad-Duha', 'Ash-Sharh', 'At-Tin', 'Al-\'Alaq',
  'Al-Qadr', 'Al-Bayyinah', 'Az-Zalzalah', 'Al-\'Adiyat', 'Al-Qari\'ah', 'At-Takathur', 'Al-\'Asr', 'Al-Humazah',
  'Al-Fil', 'Quraysh', 'Al-Ma\'un', 'Al-Kawthar', 'Al-Kafirun', 'An-Nasr', 'Al-Masad', 'Al-Ikhlas',
  'Al-Falaq', 'An-Nas',
];

function speakArabic(text: string) {
  try {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'ar-SA';
    u.rate = 0.85;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

/* ─────────────────────── 1. AUTHENTIC HADITH LIBRARY ─────────────────────── */
export const HadithLibraryPanel: React.FC<{
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}> = ({ bookmarks, onToggleBookmark, onAskAi }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | HadithCategory>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return AUTHENTIC_HADITHS.filter((h) => {
      if (category !== 'All' && h.category !== category) return false;
      if (!q) return true;
      return (
        h.title.toLowerCase().includes(q) ||
        h.translation.toLowerCase().includes(q) ||
        h.reference.toLowerCase().includes(q) ||
        h.collection.toLowerCase().includes(q) ||
        h.narrator.toLowerCase().includes(q) ||
        h.arabic.includes(query.trim())
      );
    });
  }, [query, category]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#E6EFE9]/80 dark:bg-[#142521] border border-[#073F2C]/15 dark:border-[#F6DC84]/20 p-4 text-xs text-[#26413B] dark:text-[#CBE3DD] leading-relaxed">
        <strong className="font-semibold">Source Distinction:</strong> Each narration below is from verified classical collections (Sahih al-Bukhari, Sahih Muslim, Jami&apos; at-Tirmidhi, Sunan Abi Dawud, and An-Nawawi&apos;s 40 Hadith) with exact reference numbers. Scholarly notes and AI explanations are clearly separated from the Hadith text.
      </div>

      <div className="flex flex-col gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search authentic Hadith by meaning, narrator, or reference (e.g. Bukhari 1)…"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
          />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(['All', ...HADITH_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[34px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                category === cat
                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                  : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/25 dark:border-[#E6BD58]/22'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
        Showing {filtered.length} verified narrations
      </p>

      <div className="grid grid-cols-1 gap-4">
        {filtered.map((h) => {
          const saved = bookmarks.some((b) => b.id === h.id);
          return (
            <article
              key={h.id}
              className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-[#8E6312] dark:text-[#E6BD58]">
                    Hadith · {h.grade} · {h.category}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                    {h.title}
                  </h3>
                  <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                    Narrated by {h.narrator}
                  </p>
                </div>
                <span className="text-xs font-mono-num text-[#073F2C] dark:text-[#F6DC84] bg-[#E6EFE9] dark:bg-[#E6BD58]/15 px-3 py-1.5 rounded-lg">
                  {h.reference}
                </span>
              </div>

              <p dir="rtl" className="font-arabic text-right text-2xl sm:text-3xl leading-[2.1] text-[#0F2B21] dark:text-[#F7F1E2]">
                {h.arabic}
              </p>
              <p className="text-xs italic text-[#073F2C] dark:text-[#F6DC84]">{h.transliteration}</p>
              <p className="text-sm sm:text-[15px] text-[#26322F] dark:text-[#DDE4E1] leading-relaxed">
                “{h.translation}”
              </p>

              <p className="text-xs text-[#526258] dark:text-[#A6B9AF] pt-3 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16 leading-relaxed">
                <span className="font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Scholarly context: </span>
                {h.reflectionNote}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakArabic(h.arabic)}
                  className="min-h-[36px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 hover:border-[#073F2C]/50 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Listen Arabic
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      h.id,
                      `${h.title}\n${h.arabic}\n"${h.translation}"\n— ${h.reference} (Narrated by ${h.narrator})`
                    )
                  }
                  className="min-h-[36px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 hover:border-[#073F2C]/50 cursor-pointer"
                >
                  {copiedId === h.id ? <Check className="w-3.5 h-3.5 text-[#073F2C]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedId === h.id ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      id: h.id,
                      kind: 'reflection',
                      title: h.title,
                      arabic: h.arabic,
                      transliteration: h.transliteration,
                      content: h.translation,
                      source: h.reference,
                    })
                  }
                  className="min-h-[36px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 hover:border-[#073F2C]/50 cursor-pointer"
                >
                  <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#8E6312] text-[#8E6312]' : ''}`} />
                  {saved ? 'Saved' : 'Save'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onAskAi(
                      `Please give a clear, grounded AI-generated explanation of this Hadith (${h.reference}): "${h.translation}" and practical ways to apply it today. Clearly separate Hadith text from scholarly commentary and AI explanation.`,
                      'general'
                    )
                  }
                  className="min-h-[36px] px-3.5 rounded-lg bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 ml-auto cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Explain with AI
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────── 2. HIJRI CALENDAR ─────────────────────── */
interface HijriDateParts {
  day: number;
  month: number;
  year: number;
  monthName: string;
}

function getHijriParts(date: Date, dayOffset = 0): HijriDateParts {
  const adjusted = new Date(date.getTime() + dayOffset * 86_400_000);
  try {
    const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value || 1448);
    const monthName = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      month: 'long',
    }).format(adjusted);
    return { day, month, year, monthName };
  } catch {
    return { day: 1, month: 1, year: 1448, monthName: 'Muharram' };
  }
}

const ISLAMIC_EVENTS: Array<{ month: number; day: number; name: string; note: string }> = [
  { month: 1, day: 1, name: 'Islamic New Year', note: '1st Muharram — commemorates the Hijrah.' },
  { month: 1, day: 10, name: 'Day of Ashura', note: '10th Muharram — recommended voluntary fast.' },
  { month: 3, day: 12, name: 'Mawlid / 12th Rabi’ al-Awwal', note: 'Remembering the life & character of the Prophet ﷺ.' },
  { month: 7, day: 27, name: 'Isra’ and Mi’raj (Commemorated)', note: 'Night Journey remembered by many communities.' },
  { month: 8, day: 15, name: 'Mid-Sha’ban', note: '15th Sha’ban — approaching Ramadan.' },
  { month: 9, day: 1, name: 'Start of Ramadan', note: 'Month of fasting, Quran, and mercy.' },
  { month: 9, day: 27, name: 'Odd Nights (Laylat al-Qadr)', note: 'Seek Laylat al-Qadr across the last 10 odd nights.' },
  { month: 10, day: 1, name: 'Eid al-Fitr', note: 'Celebration marking the end of Ramadan.' },
  { month: 12, day: 9, name: 'Day of Arafah', note: 'Pinnacle of Hajj; recommended fast for non-pilgrims.' },
  { month: 12, day: 10, name: 'Eid al-Adha', note: 'Festival of Sacrifice.' },
];

export const HijriCalendarPanel: React.FC = () => {
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [adjustment, setAdjustment] = useState<number>(0);

  const today = useMemo(() => new Date(), []);
  const todayHijri = useMemo(() => getHijriParts(today, adjustment), [today, adjustment]);

  const monthData = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startWeekday = first.getDay();
    const cells: Array<{ date: Date | null; hijri: HijriDateParts | null }> = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ date: null, hijri: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      cells.push({ date: dt, hijri: getHijriParts(dt, adjustment) });
    }
    return {
      label: first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      hijriSpan: `${getHijriParts(first, adjustment).monthName} ${getHijriParts(first, adjustment).year} AH`,
      cells,
    };
  }, [cursorDate, adjustment]);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#073F2C] dark:bg-[#132C27] text-white p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-white/75 flex items-center gap-1.5">
            <CalendarIcon className="w-3.5 h-3.5" />
            Today (Umm al-Qura Calendar)
          </p>
          <h3 className="font-display text-3xl sm:text-4xl font-semibold">
            {todayHijri.day} {todayHijri.monthName} {todayHijri.year} AH
          </h3>
          <p className="text-xs text-white/80">
            {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </p>
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] text-white/75">Moon-sighting adjustment</p>
          <div className="flex items-center gap-1">
            {[-2, -1, 0, 1, 2].map((off) => (
              <button
                key={off}
                type="button"
                onClick={() => setAdjustment(off)}
                className={`min-h-[32px] px-2.5 rounded-lg text-xs font-mono-num cursor-pointer transition-colors ${
                  adjustment === off
                    ? 'bg-[#E6BD58] text-[#041710] font-semibold'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {off > 0 ? `+${off}` : off}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              {monthData.label}
            </h4>
            <p className="text-xs text-[#8E6312] dark:text-[#E6BD58]">{monthData.hijriSpan}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCursorDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
              aria-label="Previous month"
              className="min-h-[36px] min-w-[36px] rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 flex items-center justify-center hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursorDate(new Date())}
              className="min-h-[36px] px-3 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setCursorDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
              aria-label="Next month"
              className="min-h-[36px] min-w-[36px] rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 flex items-center justify-center hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#526258] dark:text-[#A6B9AF]">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1.5">{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {monthData.cells.map((cell, i) => {
            if (!cell.date || !cell.hijri) {
              return <div key={`empty-${i}`} className="h-14 sm:h-16 rounded-xl bg-transparent" />;
            }
            const isToday = cell.date.toDateString() === today.toDateString();
            const ev = ISLAMIC_EVENTS.find(
              (e) => e.month === cell.hijri?.month && e.day === cell.hijri?.day
            );
            return (
              <div
                key={cell.date.toISOString()}
                title={ev ? `${ev.name}: ${ev.note}` : undefined}
                className={`h-14 sm:h-16 rounded-xl p-1.5 border flex flex-col justify-between transition-colors ${
                  isToday
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                    : ev
                      ? 'bg-[#FDF8EC] dark:bg-[#2B2415] border-[#E6BD58]/50'
                      : 'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/18 dark:border-[#E6BD58]/16'
                }`}
              >
                <span className="text-xs font-semibold font-mono-num">{cell.date.getDate()}</span>
                <span
                  className={`text-[10px] font-mono-num text-right ${
                    isToday ? 'text-white/90 dark:text-[#041710]/80 font-semibold' : 'text-[#8E6312] dark:text-[#E6BD58]'
                  }`}
                >
                  {cell.hijri.day}
                </span>
              </div>
            );
          })}
        </div>
        <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
          Note: Hijri dates are calculated astronomically (Umm al-Qura) and may differ by 1–2 days based on local moon sighting. Use the adjustment buttons above to match your local announcement.
        </p>
      </div>

      <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3">
        <h4 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
          Key Islamic Calendar Dates
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ISLAMIC_EVENTS.map((ev) => (
            <div
              key={`${ev.month}-${ev.day}`}
              className="rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/18 dark:border-[#E6BD58]/16 p-3"
            >
              <p className="text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84]">
                Month {ev.month}, Day {ev.day} · {ev.name}
              </p>
              <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF] mt-0.5">{ev.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────── 3. QURAN READING TRACKER ─────────────────────── */
export const QuranTrackerPanel: React.FC<{
  bookmarks: BookmarkItem[];
  onNavigate: (tab: ViewTab) => void;
}> = ({ bookmarks, onNavigate }) => {
  const [tracker, setTracker] = useState<QuranTrackerState>(() => loadQuranTracker());
  const [filter, setFilter] = useState<'all' | 'todo' | 'done'>('all');
  const todayKey = formatDateKey(new Date());
  const todayMins = tracker.loggedMinutesByDay[todayKey] || 0;
  const pct = Math.round((tracker.completedSurahs.length / 114) * 100);
  const quranBookmarks = bookmarks.filter((b) => b.kind === 'verse');

  const updateTracker = (next: QuranTrackerState) => {
    setTracker(next);
    saveQuranTracker(next);
  };

  const toggleSurah = (num: number) => {
    const exists = tracker.completedSurahs.includes(num);
    const nextList = exists
      ? tracker.completedSurahs.filter((n) => n !== num)
      : [...tracker.completedSurahs, num].sort((a, b) => a - b);
    updateTracker({
      ...tracker,
      completedSurahs: nextList,
      lastReadSurah: num,
      lastReadAt: new Date().toISOString(),
    });
  };

  const addMinutes = (mins: number) => {
    updateTracker({
      ...tracker,
      loggedMinutesByDay: {
        ...tracker.loggedMinutesByDay,
        [todayKey]: Math.max(0, todayMins + mins),
      },
    });
  };

  const displayed = SURAH_NAMES_SHORT.map((name, idx) => ({ num: idx + 1, name })).filter((s) => {
    const done = tracker.completedSurahs.includes(s.num);
    if (filter === 'done') return done;
    if (filter === 'todo') return !done;
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#073F2C] dark:bg-[#132C27] text-white p-5 space-y-2">
          <p className="text-xs text-white/75">Surahs Completed</p>
          <p className="font-mono-num text-3xl font-semibold">
            {tracker.completedSurahs.length} <span className="text-base text-white/70">/ 114</span>
          </p>
          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full bg-[#E6BD58] rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-[11px] text-white/80">{pct}% of the Noble Quran tracked on this device</p>
        </div>

        <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Today’s Reading Time</p>
            <span className="text-xs font-mono-num text-[#073F2C] dark:text-[#F6DC84]">
              Goal: {tracker.dailyGoalMinutes}m
            </span>
          </div>
          <p className="font-mono-num text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
            {todayMins} <span className="text-sm font-normal text-[#526258]">min</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[5, 10, 15, 30].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => addMinutes(m)}
                className="min-h-[30px] px-2.5 rounded-lg bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#B9E2D9] text-xs font-semibold cursor-pointer"
              >
                +{m}m
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Saved Quran Bookmarks</p>
            <p className="font-mono-num text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              {quranBookmarks.length}
            </p>
            <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF] mt-1">
              Last marked: Surah {tracker.lastReadSurah} ({SURAH_NAMES_SHORT[tracker.lastReadSurah - 1]})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('quran')}
              className="min-h-[36px] px-3.5 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              Open Quran
            </button>
            <button
              type="button"
              onClick={() => onNavigate('saved')}
              className="min-h-[36px] px-3 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium cursor-pointer"
            >
              Bookmarks
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {([
            ['all', 'All 114'],
            ['todo', `Remaining (${114 - tracker.completedSurahs.length})`],
            ['done', `Completed (${tracker.completedSurahs.length})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium cursor-pointer ${
                filter === id
                  ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                  : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 text-[#526258] dark:text-[#A6B9AF]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-[#526258] dark:text-[#A6B9AF]">
          Daily goal:
          <select
            value={tracker.dailyGoalMinutes}
            onChange={(e) => updateTracker({ ...tracker, dailyGoalMinutes: Number(e.target.value) })}
            className="min-h-[34px] px-2.5 rounded-lg bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs text-[#0F2B21] dark:text-[#F7F1E2]"
          >
            {[10, 15, 20, 30, 45, 60].map((m) => (
              <option key={m} value={m}>{m} min/day</option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
        {displayed.map((s) => {
          const done = tracker.completedSurahs.includes(s.num);
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => toggleSurah(s.num)}
              className={`min-h-[52px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                done
                  ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/35 dark:border-[#F6DC84]/45'
                  : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/22 dark:border-[#E6BD58]/20 hover:border-[#073F2C]/35'
              }`}
            >
              <div className="min-w-0">
                <p className="text-[10px] font-mono-num text-[#8E6312] dark:text-[#E6BD58]">Surah {s.num}</p>
                <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate">{s.name}</p>
              </div>
              {done && <CheckCircle2 className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ─────────────────────── 4. ISLAMIC LEARNING & QUIZZES ─────────────────────── */
export const IslamicQuizPanel: React.FC = () => {
  const [topic, setTopic] = useState<'All' | QuizTopic>('All');
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionTotal, setSessionTotal] = useState(0);
  const [progress, setProgress] = useState<QuizProgressState>(() => loadQuizProgress());

  const pool = useMemo(
    () => (topic === 'All' ? ISLAMIC_QUIZ_QUESTIONS : ISLAMIC_QUIZ_QUESTIONS.filter((q) => q.topic === topic)),
    [topic]
  );

  const current = pool[index % pool.length];
  const accuracy =
    progress.totalAnswered > 0 ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100) : 0;

  const handleAnswer = (optIdx: number) => {
    if (picked !== null) return;
    setPicked(optIdx);
    const isRight = optIdx === current.correctIndex;
    setSessionTotal((t) => t + 1);
    if (isRight) setSessionCorrect((c) => c + 1);

    const todayKey = formatDateKey(new Date());
    const nextStreak =
      progress.lastPlayedDate === todayKey ? progress.streakDays : Math.max(1, progress.streakDays + 1);
    const nextProgress: QuizProgressState = {
      totalAnswered: progress.totalAnswered + 1,
      totalCorrect: progress.totalCorrect + (isRight ? 1 : 0),
      bestScoreByTopic: {
        ...progress.bestScoreByTopic,
        [current.topic]: (progress.bestScoreByTopic[current.topic] || 0) + (isRight ? 1 : 0),
      },
      streakDays: nextStreak,
      lastPlayedDate: todayKey,
    };
    setProgress(nextProgress);
    saveQuizProgress(nextProgress);
  };

  const handleNext = () => {
    setPicked(null);
    setIndex((i) => (i + 1) % pool.length);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4">
          <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">All-time Score</p>
          <p className="font-mono-num text-2xl font-semibold text-[#073F2C] dark:text-[#F6DC84]">
            {progress.totalCorrect} / {progress.totalAnswered} ({accuracy}%)
          </p>
        </div>
        <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4">
          <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">This Session</p>
          <p className="font-mono-num text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
            {sessionCorrect} / {sessionTotal}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 flex items-center gap-3">
          <Award className="w-6 h-6 text-[#E6BD58] shrink-0" />
          <div>
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">Learning Streak</p>
            <p className="font-mono-num text-xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              {progress.streakDays} {progress.streakDays === 1 ? 'day' : 'days'}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        {(['All', ...QUIZ_TOPICS] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTopic(t);
              setIndex(0);
              setPicked(null);
            }}
            className={`min-h-[34px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
              topic === t
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 text-[#526258] dark:text-[#A6B9AF]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-7 space-y-5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#8E6312] dark:text-[#E6BD58]">{current.topic}</span>
          <span className="font-mono-num text-[#526258] dark:text-[#A6B9AF]">
            Question {(index % pool.length) + 1} of {pool.length}
          </span>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] leading-snug">
          {current.question}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {current.options.map((opt, i) => {
            const isCorrect = i === current.correctIndex;
            const isPicked = picked === i;
            let style =
              'bg-[#F8F2E4] dark:bg-[#041710] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/50';
            if (picked !== null) {
              if (isCorrect) style = 'bg-[#E6EFE9] dark:bg-[#0D3B2A] border-[#073F2C] text-[#073F2C] dark:text-[#F6DC84]';
              else if (isPicked) style = 'bg-[#FEF2F2] dark:bg-[#2F1616] border-[#B91C1C] text-[#991B1B] dark:text-[#FCA5A5]';
            }
            return (
              <button
                key={opt}
                type="button"
                onClick={() => handleAnswer(i)}
                disabled={picked !== null}
                className={`min-h-[52px] px-4 py-3 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer ${style}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div className="rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 space-y-2">
            <p className="text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84]">
              {picked === current.correctIndex ? 'Correct! MashaAllah.' : 'Good effort — here is the verified answer:'}
            </p>
            <p className="text-sm text-[#26322F] dark:text-[#EFE8D5] leading-relaxed">
              {current.explanation}
            </p>
            <p className="text-[11px] font-mono-num text-[#8E6312] dark:text-[#E6BD58]">
              Source: {current.source}
            </p>
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[38px] px-4 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold cursor-pointer"
              >
                Next Question
              </button>
              <button
                type="button"
                onClick={() => {
                  setSessionCorrect(0);
                  setSessionTotal(0);
                  setPicked(null);
                  setIndex(0);
                }}
                className="min-h-[38px] px-3 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ─────────────────────── 5. ARABIC LANGUAGE LEARNING ─────────────────────── */
export const ArabicLearningPanel: React.FC = () => {
  const [subTab, setSubTab] = useState<'alphabet' | 'vocab'>('alphabet');
  const [progress, setProgress] = useState<ArabicProgressState>(() => loadArabicProgress());
  const [flippedId, setFlippedId] = useState<string | null>(null);

  const toggleLetter = (id: string) => {
    const exists = progress.masteredLetters.includes(id);
    const next: ArabicProgressState = {
      ...progress,
      masteredLetters: exists
        ? progress.masteredLetters.filter((x) => x !== id)
        : [...progress.masteredLetters, id],
    };
    setProgress(next);
    saveArabicProgress(next);
  };

  const toggleWord = (id: string) => {
    const exists = progress.masteredWords.includes(id);
    const next: ArabicProgressState = {
      ...progress,
      masteredWords: exists
        ? progress.masteredWords.filter((x) => x !== id)
        : [...progress.masteredWords, id],
    };
    setProgress(next);
    saveArabicProgress(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('alphabet')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'alphabet'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
            }`}
          >
            Arabic Alphabet ({progress.masteredLetters.length}/28)
          </button>
          <button
            type="button"
            onClick={() => setSubTab('vocab')}
            className={`min-h-[38px] px-4 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'vocab'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
            }`}
          >
            Quranic Words ({progress.masteredWords.length}/{QURANIC_VOCABULARY.length})
          </button>
        </div>
        <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
          Tap Listen to hear pronunciation, or mark each item learned.
        </p>
      </div>

      {subTab === 'alphabet' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {ARABIC_ALPHABET.map((item) => {
            const done = progress.masteredLetters.includes(item.id);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3 flex flex-col items-center text-center gap-1.5 transition-colors ${
                  done
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/35 dark:border-[#F6DC84]/45'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/25 dark:border-[#E6BD58]/22'
                }`}
              >
                <span className="font-arabic text-4xl leading-tight text-[#073F2C] dark:text-[#F6DC84]">
                  {item.letter}
                </span>
                <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  {item.name}
                </p>
                <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">/{item.sound}/</p>
                <p dir="rtl" className="font-arabic text-base text-[#8E6312] dark:text-[#E6BD58]">
                  {item.exampleWord}
                </p>
                <p className="text-[10px] text-[#526258] dark:text-[#A6B9AF]">{item.exampleMeaning}</p>
                <div className="flex items-center gap-1 pt-1">
                  <button
                    type="button"
                    onClick={() => speakArabic(`${item.arabicName}، ${item.exampleWord}`)}
                    aria-label={`Listen to ${item.name}`}
                    className="min-h-[28px] min-w-[28px] rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 flex items-center justify-center hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleLetter(item.id)}
                    aria-label={`Mark ${item.name} learned`}
                    className={`min-h-[28px] px-2 rounded-lg text-[10px] font-semibold cursor-pointer ${
                      done
                        ? 'bg-[#073F2C] text-white'
                        : 'border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[#526258] dark:text-[#A6B9AF]'
                    }`}
                  >
                    {done ? 'Done' : 'Learn'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {QURANIC_VOCABULARY.map((word) => {
            const flipped = flippedId === word.id;
            const done = progress.masteredWords.includes(word.id);
            return (
              <div
                key={word.id}
                className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                  done
                    ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/35 dark:border-[#F6DC84]/45'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/25 dark:border-[#E6BD58]/22'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] text-[#8E6312] dark:text-[#E6BD58] font-semibold">
                  <span>{word.category}</span>
                  <span>{word.exampleRef}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setFlippedId(flipped ? null : word.id)}
                  className="w-full py-4 text-center cursor-pointer space-y-1.5"
                >
                  <p dir="rtl" className="font-arabic text-4xl text-[#0F2B21] dark:text-[#F7F1E2]">
                    {word.arabic}
                  </p>
                  <p className="text-xs italic text-[#073F2C] dark:text-[#F6DC84]">
                    {word.transliteration}
                  </p>
                  {flipped ? (
                    <p className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] pt-1">
                      {word.meaning}
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
                      Tap card to reveal meaning
                    </p>
                  )}
                </button>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16">
                  <button
                    type="button"
                    onClick={() => speakArabic(word.arabic)}
                    className="min-h-[30px] px-2.5 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-[11px] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    Listen
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWord(word.id)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      done
                        ? 'bg-[#073F2C] text-white'
                        : 'bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
                    }`}
                  >
                    {done ? 'Mastered' : 'Mark learned'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
