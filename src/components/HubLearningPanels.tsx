import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Loader2,
  MessageCircle,
  Play,
  RotateCcw,
  Search,
  Square,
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

const arabicAudioUrlCache = new Map<string, string>();

function speakWithBrowserFallback(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve(false);
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voices = window.speechSynthesis.getVoices();
      const arabicVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ar'));
      if (arabicVoice) {
        utterance.voice = arabicVoice;
        utterance.lang = arabicVoice.lang;
      } else {
        utterance.lang = 'ar-SA';
      }
      utterance.rate = 0.85;
      utterance.pitch = 1;
      utterance.onend = () => resolve(true);
      utterance.onerror = () => resolve(false);
      window.speechSynthesis.speak(utterance);
      // Safety fallback in case a mobile browser swallows onend
      window.setTimeout(() => {
        if (!window.speechSynthesis.speaking) resolve(true);
      }, 4500);
    } catch {
      resolve(false);
    }
  });
}

function speakArabic(text: string) {
  void speakWithBrowserFallback(text);
}

/* ─────────────────────── 1. AUTHENTIC HADITH LIBRARY (300+ VERIFIED) ─────────────────────── */
interface VerifiedHadithEntry {
  id: string;
  collection: string;
  number: number;
  reference: string;
  section: string;
  arabic: string;
  translation: string;
}

let cachedVerifiedHadiths300: VerifiedHadithEntry[] | null = null;
const HADITH_PAGE_SIZE = 20;

export const HadithLibraryPanel: React.FC<{
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}> = ({ bookmarks, onToggleBookmark, onAskAi }) => {
  const [libraryScope, setLibraryScope] = useState<'all' | 'featured' | 'nawawi' | 'bukhari'>('all');
  const [sectionFilter, setSectionFilter] = useState<string>('All');
  const [category, setCategory] = useState<'All' | HadithCategory>('All');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(HADITH_PAGE_SIZE);

  const [verified300, setVerified300] = useState<VerifiedHadithEntry[]>(
    () => cachedVerifiedHadiths300 ?? []
  );
  const [loading300, setLoading300] = useState<boolean>(() => !cachedVerifiedHadiths300);
  const [load300Error, setLoad300Error] = useState<string | null>(null);

  useEffect(() => {
    if (cachedVerifiedHadiths300) return;
    let active = true;
    setLoading300(true);
    setLoad300Error(null);
    fetch('/data/verified-hadiths-300.json')
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<VerifiedHadithEntry[]>;
      })
      .then((data) => {
        if (!active) return;
        const safe = Array.isArray(data) ? data : [];
        cachedVerifiedHadiths300 = safe;
        setVerified300(safe);
      })
      .catch(() => {
        if (!active) return;
        setLoad300Error('Could not load the extended 300-Hadith archive right now. Showing curated narrations.');
      })
      .finally(() => {
        if (active) setLoading300(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const availableSections = useMemo(() => {
    const names = Array.from(new Set(verified300.map((h) => h.section).filter(Boolean)));
    return ['All', ...names];
  }, [verified300]);

  const { nawawiCount, bukhariCount } = useMemo(() => {
    let nawawi = 0;
    let bukhari = 0;
    for (const h of verified300) {
      const col = h.collection.toLowerCase();
      if (col.includes('nawawi')) nawawi += 1;
      else if (col.includes('bukhari')) bukhari += 1;
    }
    return { nawawiCount: nawawi || 39, bukhariCount: bukhari || 261 };
  }, [verified300]);

  const filteredFeatured = useMemo(() => {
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

  const filtered300 = useMemo(() => {
    const q = query.trim().toLowerCase();
    return verified300.filter((h) => {
      if (libraryScope === 'nawawi' && !h.collection.toLowerCase().includes('nawawi')) return false;
      if (libraryScope === 'bukhari' && !h.collection.toLowerCase().includes('bukhari')) return false;
      if (sectionFilter !== 'All' && h.section !== sectionFilter) return false;
      if (!q) return true;
      return (
        h.reference.toLowerCase().includes(q) ||
        h.collection.toLowerCase().includes(q) ||
        h.section.toLowerCase().includes(q) ||
        h.translation.toLowerCase().includes(q) ||
        String(h.number) === q ||
        h.arabic.includes(query.trim())
      );
    });
  }, [verified300, libraryScope, sectionFilter, query]);

  const showFeaturedOnly = libraryScope === 'featured';
  const totalMatches = showFeaturedOnly ? filteredFeatured.length : filtered300.length;
  const shown300 = filtered300.slice(0, visibleCount);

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
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#E6EFE9]/80 dark:bg-[#142521] border border-[#073F2C]/15 dark:border-[#F6DC84]/20 p-3.5 sm:p-4 text-xs text-[#26413B] dark:text-[#CBE3DD] leading-relaxed">
        <strong className="font-semibold">300+ Verified Authentic Narrations:</strong> Includes{' '}
        <strong>{verified300.length || 300}</strong> verbatim narrations (Arabic &amp; English) from{' '}
        <em>Al-Arba&apos;in an-Nawawiyyah</em> ({nawawiCount}) and <em>Sahih al-Bukhari</em> ({bukhariCount}: Books 1–5: Revelation, Belief, Knowledge, Wudu&apos;, Ghusl) plus{' '}
        <strong>{AUTHENTIC_HADITHS.length}</strong> featured narrations with transliteration &amp; scholarly notes. Every reference number is authentic and stored for offline access.
      </div>

      {/* Collection Scope Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {([
          ['all', `All Verified (${verified300.length || 300})`],
          ['featured', `Featured (${AUTHENTIC_HADITHS.length})`],
          ['nawawi', `An-Nawawi (${nawawiCount})`],
          ['bukhari', `Sahih al-Bukhari (${bukhariCount})`],
        ] as const).map(([scopeId, label]) => (
          <button
            key={scopeId}
            type="button"
            onClick={() => {
              setLibraryScope(scopeId);
              setSectionFilter('All');
              setVisibleCount(HADITH_PAGE_SIZE);
            }}
            className={`min-h-[34px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              libraryScope === scopeId
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/25 dark:border-[#E6BD58]/22'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Search & Book/Category Filters */}
      <div className="flex flex-col gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(HADITH_PAGE_SIZE);
            }}
            placeholder="Search 300 Hadiths by topic, keyword, Arabic text, or number (e.g. Bukhari 50, Nawawi 13)…"
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
          />
        </div>

        {showFeaturedOnly ? (
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(['All', ...HADITH_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/25 dark:border-[#E6BD58]/22'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        ) : (
          availableSections.length > 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {availableSections.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setSectionFilter(sec);
                    setVisibleCount(HADITH_PAGE_SIZE);
                  }}
                  className={`min-h-[32px] px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    sectionFilter === sec
                      ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                      : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/25 dark:border-[#E6BD58]/22'
                  }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          )
        )}
      </div>

      {load300Error && (
        <div className="rounded-xl border border-[#C9962F]/40 bg-[#FDF6E1] dark:bg-[#0F3125] p-3 text-xs text-[#6B4A0E] dark:text-[#F6DC84]">
          {load300Error}
        </div>
      )}

      <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
        {loading300 && !showFeaturedOnly
          ? 'Loading 300 verified narrations…'
          : showFeaturedOnly
            ? `Showing ${totalMatches} featured narrations`
            : `Showing ${shown300.length} of ${totalMatches} verified narrations`}
      </p>

      {showFeaturedOnly ? (
        <div className="grid grid-cols-1 gap-3.5">
          {filteredFeatured.map((h) => {
            const saved = bookmarks.some((b) => b.id === h.id);
            return (
              <article
                key={h.id}
                className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 sm:p-5 space-y-3.5"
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
                  <span className="text-xs font-mono-num text-[#073F2C] dark:text-[#F6DC84] bg-[#E6EFE9] dark:bg-[#E6BD58]/15 px-3 py-1 rounded-lg">
                    {h.reference}
                  </span>
                </div>

                <p dir="rtl" className="font-arabic text-right text-2xl sm:text-3xl leading-[2.05] text-[#0F2B21] dark:text-[#F7F1E2]">
                  {h.arabic}
                </p>
                <p className="text-xs italic text-[#073F2C] dark:text-[#F6DC84]">{h.transliteration}</p>
                <p className="text-sm text-[#26322F] dark:text-[#DDE4E1] leading-relaxed">
                  “{h.translation}”
                </p>

                <p className="text-xs text-[#526258] dark:text-[#A6B9AF] pt-2.5 border-t border-[#C9962F]/18 dark:border-[#E6BD58]/16 leading-relaxed">
                  <span className="font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">Scholarly context: </span>
                  {h.reflectionNote}
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => speakArabic(h.arabic)}
                    className="min-h-[34px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 hover:border-[#073F2C]/50 cursor-pointer"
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
                    className="min-h-[34px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 hover:border-[#073F2C]/50 cursor-pointer"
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
                    className="min-h-[34px] px-3 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 hover:border-[#073F2C]/50 cursor-pointer"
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
                    className="min-h-[34px] px-3.5 rounded-lg bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 ml-auto cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Explain with AI
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {loading300 ? (
            <div className="space-y-3">
              <div className="h-36 rounded-2xl bg-[#EAE0C8]/65 dark:bg-[#0D3024]/70 animate-pulse" />
              <div className="h-36 rounded-2xl bg-[#EAE0C8]/50 dark:bg-[#0D3024]/50 animate-pulse" />
            </div>
          ) : shown300.length === 0 ? (
            <div className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 p-6 text-center text-sm text-[#526258] dark:text-[#A6B9AF]">
              No Hadiths matched your search. Try clearing the search box or switching collections.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-3.5">
                {shown300.map((h) => {
                  const saved = bookmarks.some((b) => b.id === h.id);
                  return (
                    <article
                      key={h.id}
                      className="rounded-2xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold text-[#8E6312] dark:text-[#E6BD58]">
                            {h.collection} · {h.section}
                          </p>
                          <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                            {h.reference}
                          </h3>
                        </div>
                        <span className="text-xs font-mono-num text-[#073F2C] dark:text-[#F6DC84] bg-[#E6EFE9] dark:bg-[#E6BD58]/15 px-2.5 py-1 rounded-lg">
                          #{h.number}
                        </span>
                      </div>

                      <p dir="rtl" className="font-arabic text-right text-xl sm:text-2xl leading-[2.0] text-[#0F2B21] dark:text-[#F7F1E2]">
                        {h.arabic}
                      </p>
                      <p className="text-sm text-[#26322F] dark:text-[#DDE4E1] leading-relaxed">
                        {h.translation}
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#C9962F]/15 dark:border-[#E6BD58]/15">
                        <button
                          type="button"
                          onClick={() => speakArabic(h.arabic)}
                          className="min-h-[32px] px-2.5 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Listen
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(h.id, `${h.arabic}\n\n"${h.translation}"\n— ${h.reference}`)
                          }
                          className="min-h-[32px] px-2.5 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 cursor-pointer"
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
                              title: h.reference,
                              arabic: h.arabic,
                              transliteration: '',
                              content: h.translation,
                              source: h.reference,
                            })
                          }
                          className="min-h-[32px] px-2.5 rounded-lg bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-[#8E6312] text-[#8E6312]' : ''}`} />
                          {saved ? 'Saved' : 'Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAskAi(
                              `Please explain this authentic Hadith (${h.reference}): "${h.translation}" clearly and respectfully, separating the Hadith text from scholarly commentary and AI explanation.`,
                              'general'
                            )
                          }
                          className="min-h-[32px] px-3 rounded-lg bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-1.5 ml-auto cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Explain
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {visibleCount < totalMatches && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + HADITH_PAGE_SIZE)}
                    className="min-h-[40px] px-5 rounded-xl bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] text-xs sm:text-sm font-semibold cursor-pointer active-press"
                  >
                    Load {Math.min(HADITH_PAGE_SIZE, totalMatches - visibleCount)} More Hadiths ({totalMatches - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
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

const HIJRI_MONTH_NAMES: readonly string[] = [
  'Muharram',
  'Safar',
  'Rabi’ al-Awwal',
  'Rabi’ al-Thani',
  'Jumada al-Ula',
  'Jumada al-Thani',
  'Rajab',
  'Sha’ban',
  'Ramadan',
  'Shawwal',
  'Dhu al-Qi’dah',
  'Dhu al-Hijjah',
];

function getHijriParts(date: Date, dayOffset = 0): HijriDateParts {
  const adjusted = new Date(date.getTime() + dayOffset * 86_400_000);
  try {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    });
    const parts = fmt.formatToParts(adjusted);
    const day = Number(parts.find((p) => p.type === 'day')?.value || 1);
    const month = Number(parts.find((p) => p.type === 'month')?.value || 1);
    const year = Number(parts.find((p) => p.type === 'year')?.value || 1448);
    const monthName = HIJRI_MONTH_NAMES[Math.max(0, Math.min(11, month - 1))] || 'Muharram';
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

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const playAllCancelledRef = useRef(true);
  const playbackTokenRef = useRef(0);

  const stopAudio = (clearNotice = false) => {
    playbackTokenRef.current += 1;
    playAllCancelledRef.current = true;
    abortRef.current?.abort();
    abortRef.current = null;
    if (audioElRef.current) {
      audioElRef.current.onended = null;
      audioElRef.current.onerror = null;
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
    setLoadingId(null);
    setPlayingId(null);
    setPlayingAll(false);
    if (clearNotice) setAudioNotice(null);
  };

  useEffect(() => {
    return () => {
      playAllCancelledRef.current = true;
      abortRef.current?.abort();
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    };
  }, []);

  const playArabicClip = async (
    id: string,
    text: string,
    token: number
  ): Promise<'played' | 'stopped' | 'error'> => {
    const cacheKey = `${id}:${text}`;
    setLoadingId(id);
    setPlayingId(null);

    try {
      let blobUrl = arabicAudioUrlCache.get(cacheKey);
      if (!blobUrl) {
        const controller = new AbortController();
        abortRef.current = controller;
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, lang: 'ar', voice: 'Charon' }),
          signal: controller.signal,
        });
        if (!res.ok) {
          throw new Error(`TTS unavailable (${res.status})`);
        }
        const blob = await res.blob();
        if (blob.size < 200) {
          throw new Error('Empty audio response');
        }
        blobUrl = URL.createObjectURL(blob);
        arabicAudioUrlCache.set(cacheKey, blobUrl);
      }

      if (playbackTokenRef.current !== token) return 'stopped';

      const audio = audioElRef.current ?? new Audio();
      audioElRef.current = audio;
      audio.src = blobUrl;
      audio.preload = 'auto';

      setLoadingId(null);
      setPlayingId(id);

      const finished = await new Promise<'played' | 'stopped' | 'error'>((resolve) => {
        audio.onended = () => resolve('played');
        audio.onerror = () => resolve('error');
        audio.play().catch(() => resolve('error'));
      });

      if (playbackTokenRef.current !== token) return 'stopped';
      setPlayingId(null);
      return finished;
    } catch (err) {
      if (playbackTokenRef.current !== token) return 'stopped';
      if (err instanceof DOMException && err.name === 'AbortError') return 'stopped';

      // Fallback to device Arabic speech synthesis when server TTS is unavailable/offline
      setLoadingId(null);
      setPlayingId(id);
      const ok = await speakWithBrowserFallback(text);
      if (playbackTokenRef.current !== token) return 'stopped';
      setPlayingId(null);
      if (ok) {
        setAudioNotice('Playing with your device’s built-in Arabic voice.');
        return 'played';
      }
      setAudioNotice('Audio could not play on this device. Please check your internet connection or try again.');
      return 'error';
    }
  };

  const handleTogglePlaySingle = async (id: string, text: string) => {
    if (playingId === id || loadingId === id) {
      stopAudio(true);
      return;
    }
    stopAudio(true);
    const token = ++playbackTokenRef.current;
    playAllCancelledRef.current = true;
    await playArabicClip(id, text, token);
  };

  const handlePlayAllAlphabet = async () => {
    if (playingAll) {
      stopAudio(true);
      return;
    }
    stopAudio(true);
    playAllCancelledRef.current = false;
    setPlayingAll(true);
    const token = ++playbackTokenRef.current;

    for (const item of ARABIC_ALPHABET) {
      if (playAllCancelledRef.current || playbackTokenRef.current !== token) break;
      const result = await playArabicClip(item.id, `${item.arabicName}، ${item.exampleWord}`, token);
      if (result !== 'played' || playAllCancelledRef.current || playbackTokenRef.current !== token) {
        break;
      }
      await new Promise((r) => window.setTimeout(r, 280));
    }

    if (playbackTokenRef.current === token) {
      setPlayingAll(false);
      setPlayingId(null);
      setLoadingId(null);
    }
  };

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
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              stopAudio(true);
              setSubTab('alphabet');
            }}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'alphabet'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
            }`}
          >
            Arabic Alphabet ({progress.masteredLetters.length}/28)
          </button>
          <button
            type="button"
            onClick={() => {
              stopAudio(true);
              setSubTab('vocab');
            }}
            className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold cursor-pointer ${
              subTab === 'vocab'
                ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                : 'bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25'
            }`}
          >
            Quranic Words ({progress.masteredWords.length}/{QURANIC_VOCABULARY.length})
          </button>

          {subTab === 'alphabet' && (
            <button
              type="button"
              onClick={() => void handlePlayAllAlphabet()}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                playingAll
                  ? 'bg-[#C9962F] text-[#041710]'
                  : 'bg-[#F1E8D3] dark:bg-[#0F3125] border border-[#C9962F]/35 dark:border-[#E6BD58]/35 text-[#073F2C] dark:text-[#F6DC84] hover:border-[#C9962F]'
              }`}
            >
              {playingAll ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  Stop Audio
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  Play All 28
                </>
              )}
            </button>
          )}
        </div>
        <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
          Tap any letter or Listen button to hear clear Classical Arabic pronunciation.
        </p>
      </div>

      {audioNotice && (
        <div
          role="status"
          className="rounded-xl border border-[#C9962F]/35 bg-[#F8F2E4] dark:bg-[#09241B] px-3.5 py-2 text-xs text-[#6B4A0E] dark:text-[#F6DC84] flex items-center justify-between gap-2"
        >
          <span>{audioNotice}</span>
          <button
            type="button"
            onClick={() => setAudioNotice(null)}
            className="text-[11px] font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {subTab === 'alphabet' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2.5">
          {ARABIC_ALPHABET.map((item) => {
            const done = progress.masteredLetters.includes(item.id);
            const isLoading = loadingId === item.id;
            const isPlaying = playingId === item.id;
            const clipText = `${item.arabicName}، ${item.exampleWord}`;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-3 flex flex-col items-center text-center gap-1.5 transition-all ${
                  isPlaying || isLoading
                    ? 'bg-[#FDF6E1] dark:bg-[#0F3125] border-[#C9962F] dark:border-[#F6DC84] ring-2 ring-[#E6BD58]/40 shadow-sm'
                    : done
                      ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/35 dark:border-[#F6DC84]/45'
                      : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/25 dark:border-[#E6BD58]/22'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleTogglePlaySingle(item.id, clipText)}
                  aria-label={`Play pronunciation for ${item.name}`}
                  className="w-full flex flex-col items-center gap-1 cursor-pointer active-press"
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
                </button>
                <div className="flex items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleTogglePlaySingle(item.id, clipText)}
                    aria-label={
                      isPlaying
                        ? `Stop ${item.name}`
                        : isLoading
                          ? `Loading audio for ${item.name}`
                          : `Listen to ${item.name}`
                    }
                    className={`min-h-[28px] px-2 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      isPlaying || isLoading
                        ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                        : 'border-[#C9962F]/35 dark:border-[#E6BD58]/30 text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : isPlaying ? (
                      <Square className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Volume2 className="w-3 h-3" />
                    )}
                    <span>{isPlaying ? 'Stop' : isLoading ? 'Wait' : 'Play'}</span>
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
            const isLoading = loadingId === word.id;
            const isPlaying = playingId === word.id;
            return (
              <div
                key={word.id}
                className={`rounded-2xl border p-4 space-y-3 transition-all ${
                  isPlaying || isLoading
                    ? 'bg-[#FDF6E1] dark:bg-[#0F3125] border-[#C9962F] dark:border-[#F6DC84] ring-2 ring-[#E6BD58]/40 shadow-sm'
                    : done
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
                    onClick={() => void handleTogglePlaySingle(word.id, word.arabic)}
                    className={`min-h-[30px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      isPlaying || isLoading
                        ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                        : 'border-[#C9962F]/35 dark:border-[#E6BD58]/30 text-[#073F2C] dark:text-[#F6DC84]'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : isPlaying ? (
                      <Square className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Volume2 className="w-3 h-3" />
                    )}
                    {isPlaying ? 'Stop' : isLoading ? 'Loading…' : 'Listen'}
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
