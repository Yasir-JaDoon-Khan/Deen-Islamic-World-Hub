import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Copy, Globe, Loader2, MessageCircle, Search } from 'lucide-react';
import { CURATED_DUAS, DUA_CATEGORIES } from '../data/islamicData';
import { translateRemoteText, useLanguage } from '../lib/i18n';
import { BookmarkItem, CompanionMode, DuaItem } from '../types';

interface GeneratedDua {
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  source: string;
  reflection: string;
}

interface DuasViewProps {
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
  onAskAi: (prompt: string, mode: CompanionMode) => void;
}

const duaResultCache = new Map<string, GeneratedDua>();

const DUA_SYNONYMS: Record<string, string[]> = {
  health: ['heal', 'healing', 'sick', 'ill', 'illness', 'pain', 'cure', 'shifa', 'recovery', 'disease', 'wellbeing', 'strong'],
  anxiety: ['anxious', 'worry', 'worried', 'stress', 'stressed', 'fear', 'grief', 'sad', 'depressed', 'panic', 'overwhelmed', 'peace'],
  forgiveness: ['forgive', 'sin', 'sins', 'istighfar', 'repent', 'tawbah', 'mistake', 'mercy'],
  guidance: ['guide', 'decision', 'confused', 'path', 'wisdom', 'exam', 'study', 'knowledge', 'job', 'work', 'rizq', 'sustenance'],
  travel: ['journey', 'safar', 'trip', 'flight', 'drive', 'driving', 'safe'],
  family: ['parents', 'mother', 'father', 'kids', 'children', 'marriage', 'spouse', 'home', 'leaving'],
  debt: ['money', 'loan', 'poor', 'financial', 'provision', 'rizq', 'barakah', 'wealth'],
  sleep: ['night', 'insomnia', 'rest', 'wake', 'morning', 'evening', 'protection'],
  gratitude: ['thank', 'thanks', 'grateful', 'blessing', 'blessings', 'alhamdulillah'],
};

function findBestCuratedDua(input: string): GeneratedDua | null {
  const q = input.toLowerCase().trim();
  if (!q) return null;
  const rawWords = q
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 3 &&
        !['for', 'the', 'and', 'with', 'dua', 'need', 'want', 'give', 'please', 'help', 'make', 'find', 'about', 'that', 'this', 'from'].includes(w)
    );
  if (rawWords.length === 0) return null;

  const expanded = new Set<string>(rawWords);
  for (const w of rawWords) {
    for (const [key, list] of Object.entries(DUA_SYNONYMS)) {
      if (w === key || list.includes(w)) {
        expanded.add(key);
        list.forEach((s) => expanded.add(s));
      }
    }
  }

  let best: DuaItem | null = null;
  let bestScore = 0;
  for (const dua of CURATED_DUAS) {
    const hay = `${dua.title} ${dua.category} ${dua.translation} ${dua.transliteration}`.toLowerCase();
    let score = 0;
    for (const term of expanded) {
      if (dua.title.toLowerCase().includes(term)) score += 4;
      else if (dua.category.toLowerCase().includes(term)) score += 3;
      else if (hay.includes(term)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = dua;
    }
  }

  if (!best || bestScore < 3) return null;
  return {
    title: best.title,
    arabic: best.arabic,
    transliteration: best.transliteration,
    translation: best.translation,
    source: best.source,
    reflection: `Matched immediately from the authentic ${best.category} collection.`,
  };
}

export const DuasView: React.FC<DuasViewProps> = ({
  bookmarks,
  onToggleBookmark,
  onAskAi,
}) => {
  const { language, t, isRtl } = useLanguage();
  const [category, setCategory] = useState<'All' | DuaItem['category']>('All');
  const [query, setQuery] = useState('');
  const [showTranslit, setShowTranslit] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});
  const [translatingId, setTranslatingId] = useState<string | null>(null);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const [situation, setSituation] = useState('');
  const [aiDua, setAiDua] = useState<GeneratedDua | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const handleTranslateDua = async (dua: DuaItem) => {
    const key = `${dua.id}::${language.code}`;
    if (translatedMap[key]) {
      setTranslatedMap((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      return;
    }
    setTranslatingId(dua.id);
    setTranslateError(null);
    try {
      const translated = await translateRemoteText(dua.translation, language.name);
      setTranslatedMap((prev) => ({ ...prev, [key]: translated }));
    } catch (err) {
      setTranslateError(
        err instanceof Error ? err.message : 'Unable to translate right now.'
      );
    } finally {
      setTranslatingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURATED_DUAS.filter((dua) => {
      if (category !== 'All' && dua.category !== category) return false;
      if (!q) return true;
      return (
        dua.title.toLowerCase().includes(q) ||
        dua.translation.toLowerCase().includes(q) ||
        dua.transliteration.toLowerCase().includes(q) ||
        dua.category.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const handleFindAiDua = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = situation.trim();
    if (!trimmed || aiLoading) return;
    setAiError(null);

    const cacheKey = `${language.code}::${trimmed.toLowerCase()}`;
    const cached = duaResultCache.get(cacheKey);
    if (cached) {
      setAiDua(cached);
      return;
    }

    // Instant 0ms match from verified Quranic & Prophetic duas when English is selected
    if (language.code === 'en') {
      const instantMatch = findBestCuratedDua(trimmed);
      if (instantMatch) {
        duaResultCache.set(cacheKey, instantMatch);
        setAiDua(instantMatch);
        return;
      }
    }

    setAiLoading(true);
    try {
      const res = await fetch('/api/dua', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ situation: trimmed, preferredLanguage: language.name }),
      });
      const data = (await res.json()) as GeneratedDua & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate a dua right now.');
      }
      duaResultCache.set(cacheKey, data);
      setAiDua(data);
    } catch (err) {
      const fallback = findBestCuratedDua(trimmed);
      if (fallback) {
        setAiDua(fallback);
      } else {
        setAiError(err instanceof Error ? err.message : 'Unable to reach AI Dua Finder.');
      }
    } finally {
      setAiLoading(false);
    }
  };

  const isSaved = (id: string) => bookmarks.some((b) => b.id === id);

  return (
    <div className="animate-fade-in space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-6">
        <div className="max-w-2xl" dir={isRtl ? 'rtl' : 'ltr'}>
          <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-2">
            {t.duasEyebrow}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-[#0F2B21] dark:text-[#F7F1E2]">
            {t.duasHeading}
          </h1>
          <p className="mt-2 text-[15px] text-[#526258] dark:text-[#A6B9AF]">
            {t.duasSubtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTranslit((v) => !v)}
          className="min-h-[40px] px-4 py-2 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2] bg-[#FFFDF7] dark:bg-[#09241B] self-start md:self-auto whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.transliteration} {showTranslit ? 'On' : 'Off'}
        </button>
      </div>

      {translateError && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] dark:bg-[#451A1A]/40 border border-[#FECACA] dark:border-[#991B1B]/50 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
          {translateError}
        </div>
      )}

      {/* AI Personal Dua Finder */}
      <section className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-6 sm:p-8 space-y-5">
        <div className="space-y-1" dir={isRtl ? 'rtl' : 'ltr'}>
          <h2 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
            {t.duasFinderTitle}
          </h2>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            Describe what you are feeling or facing, and Islamic AI Hub will prepare a written dua with Arabic, transliteration, and meaning.
          </p>
        </div>

        <form onSubmit={handleFindAiDua} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
            placeholder={t.duasFinderPlaceholder}
            className="flex-1 min-h-[46px] px-4 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 dark:placeholder:text-[#A6B9AF]/70 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35 dark:focus:ring-[#E6BD58]/40"
          />
          <button
            type="submit"
            disabled={aiLoading || !situation.trim()}
            className="min-h-[46px] px-6 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-sm font-semibold transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {aiLoading ? 'Preparing dua…' : t.duasFindBtn}
          </button>
        </form>

        {aiError && (
          <p className="text-sm text-[#991B1B] dark:text-[#FCA5A5]">{aiError}</p>
        )}

        {aiDua && (
          <div className="pt-5 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#526258] dark:text-[#A6B9AF] mb-0.5">
                  AI Recommendation · {aiDua.source}
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  {aiDua.title}
                </h3>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      'ai-dua',
                      `${aiDua.title}\n${aiDua.arabic}\n${aiDua.transliteration}\n${aiDua.translation}`
                    )
                  }
                  aria-label="Copy generated dua"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                >
                  {copiedId === 'ai-dua' ? (
                    <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleBookmark({
                      id: `ai-dua-${aiDua.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
                      kind: 'dua',
                      title: aiDua.title,
                      arabic: aiDua.arabic,
                      transliteration: aiDua.transliteration,
                      content: aiDua.translation,
                      source: aiDua.source,
                    })
                  }
                  aria-label="Save generated dua"
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                >
                  <Bookmark
                    className={`w-4 h-4 ${
                      isSaved(`ai-dua-${aiDua.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`)
                        ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]'
                        : ''
                    }`}
                  />
                </button>
              </div>
            </div>
            <p
              dir="rtl"
              className="font-arabic text-right text-3xl text-[#0F2B21] dark:text-[#F7F1E2] leading-[2.2]"
            >
              {aiDua.arabic}
            </p>
            {showTranslit && (
              <p className="text-[15px] italic text-[#073F2C] dark:text-[#F6DC84]">
                {aiDua.transliteration}
              </p>
            )}
            <p className="text-[15px] text-[#1D392E] dark:text-[#EFE8D5] leading-relaxed">
              {aiDua.translation}
            </p>
            <p className="text-xs text-[#526258] dark:text-[#A6B9AF] leading-relaxed">
              {aiDua.reflection}
            </p>
          </div>
        )}
      </section>

      {/* Search & Category Filters */}
      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.duasSearchPlaceholder}
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30 dark:focus:ring-[#E6BD58]/35"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F1E8D3] dark:bg-[#0F3125] rounded-xl overflow-x-auto max-w-full">
          {DUA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[38px] px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                category === cat
                  ? 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#073F2C] dark:text-[#F6DC84] shadow-xs'
                  : 'text-[#526258] dark:text-[#A6B9AF] hover:text-[#0F2B21] dark:hover:text-[#F7F1E2]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Duas List */}
      {filtered.length === 0 ? (
        <div className="bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-12 text-center space-y-3">
          <p className="font-display text-2xl text-[#0F2B21] dark:text-[#F7F1E2]">No matching duas found</p>
          <p className="text-sm text-[#526258] dark:text-[#A6B9AF]">
            Try another keyword or use the Personal Dua Finder above.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#F1E8D3] dark:bg-[#0F3125] text-xs font-medium text-[#0F2B21] dark:text-[#F7F1E2]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22">
          {filtered.map((dua) => {
            const saved = isSaved(dua.id);
            const fullCopy = `${dua.title}\n${dua.arabic}\n${dua.transliteration}\n${dua.translation} (${dua.source})`;
            return (
              <article key={dua.id} className="p-6 sm:p-8 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#526258] dark:text-[#A6B9AF] mb-1">
                      <span>{dua.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{dua.source}</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                      {dua.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(dua.id, fullCopy)}
                      aria-label={`Copy ${dua.title}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                    >
                      {copiedId === dua.id ? (
                        <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onToggleBookmark({
                          id: dua.id,
                          kind: 'dua',
                          title: dua.title,
                          arabic: dua.arabic,
                          transliteration: dua.transliteration,
                          content: dua.translation,
                          source: dua.source,
                        })
                      }
                      aria-label={saved ? 'Remove bookmark' : 'Save dua'}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#526258] dark:text-[#A6B9AF] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125]"
                    >
                      <Bookmark
                        className={`w-4 h-4 ${
                          saved ? 'fill-[#8E6312] text-[#8E6312] dark:fill-[#E6BD58] dark:text-[#E6BD58]' : ''
                        }`}
                      />
                    </button>
                    {language.code !== 'en' && (
                      <button
                        type="button"
                        onClick={() => void handleTranslateDua(dua)}
                        disabled={translatingId === dua.id}
                        className="min-h-[40px] px-2.5 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        {translatingId === dua.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Globe className="w-3.5 h-3.5" />
                        )}
                        {translatingId === dua.id
                          ? t.translating
                          : translatedMap[`${dua.id}::${language.code}`]
                            ? t.showOriginal
                            : t.translate}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Explain the background and spiritual meaning of this dua (${dua.source}): "${dua.translation}"`,
                          'dua'
                        )
                      }
                      className="min-h-[40px] px-3 flex items-center gap-1.5 rounded-lg text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      {t.explain}
                    </button>
                  </div>
                </div>

                <p
                  dir="rtl"
                  className="font-arabic text-right text-3xl text-[#0F2B21] dark:text-[#F7F1E2] leading-[2.2]"
                >
                  {dua.arabic}
                </p>

                {showTranslit && (
                  <p className="text-[15px] italic text-[#073F2C] dark:text-[#F6DC84]">
                    {dua.transliteration}
                  </p>
                )}

                <p
                  dir={translatedMap[`${dua.id}::${language.code}`] && isRtl ? 'rtl' : 'ltr'}
                  className="text-[15px] text-[#234135] dark:text-[#E5DEC9] leading-relaxed max-w-3xl"
                >
                  {translatedMap[`${dua.id}::${language.code}`] || dua.translation}
                </p>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
