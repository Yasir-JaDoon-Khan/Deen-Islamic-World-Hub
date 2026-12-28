import React, { useMemo, useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import { BookmarkItem, ViewTab } from '../types';
import { RichText } from './RichText';

interface SavedViewProps {
  bookmarks: BookmarkItem[];
  onRemove: (id: string) => void;
  onNavigate: (tab: ViewTab) => void;
}

export const SavedView: React.FC<SavedViewProps> = ({ bookmarks, onRemove, onNavigate }) => {
  const [filter, setFilter] = useState<'all' | BookmarkItem['kind']>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'all') return bookmarks;
    return bookmarks.filter((item) => item.kind === filter);
  }, [bookmarks, filter]);

  const handleCopy = async (item: BookmarkItem) => {
    const text = [item.title, item.arabic, item.transliteration, item.content].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(item.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="animate-fade-in max-w-4xl mx-auto space-y-6">
      <div className="border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
          Personal Collection
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
          Saved prayers & reflections
        </h1>
      </div>

      <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl w-fit">
        {(
          [
            { id: 'all', label: `All (${bookmarks.length})` },
            { id: 'dua', label: 'Prayers & Duas' },
            { id: 'verse', label: 'Verses' },
            { id: 'reflection', label: 'AI Notes' },
          ] as Array<{ id: 'all' | BookmarkItem['kind']; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[38px] px-4 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                : 'text-[#56635F] dark:text-[#98A6A1]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] p-12 text-center space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
            Nothing saved here yet
          </h2>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1] max-w-md mx-auto">
            Tap the bookmark icon on any written prayer, Surah, dua, or AI answer to keep it close for daily reading.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('prayers')}
              className="min-h-[42px] px-5 rounded-xl bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] text-xs font-semibold"
            >
              Browse Written Prayers
            </button>
            <button
              type="button"
              onClick={() => onNavigate('duas')}
              className="min-h-[42px] px-5 rounded-xl border border-black/10 dark:border-white/15 text-xs font-medium text-[#17211E] dark:text-[#ECF0EE]"
            >
              Open Duas Library
            </button>
          </div>
        </div>
      ) : (
        <div className="divide-y divide-black/[0.08] dark:divide-white/[0.1] bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1]">
          {filtered.map((item) => (
            <article key={item.id} className="p-6 sm:p-8 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs text-[#56635F] dark:text-[#98A6A1] mb-1">
                    {item.kind === 'dua' ? 'Prayer / Dua' : item.kind === 'verse' ? 'Quran' : 'AI Note'} · {item.source}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                    {item.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    aria-label="Copy saved item"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724]"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB]" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemove(item.id)}
                    aria-label="Remove saved item"
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[#56635F] dark:text-[#98A6A1] hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-[#FEF2F2] dark:hover:bg-[#451A1A]/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {item.arabic && (
                <p
                  dir="rtl"
                  className="font-arabic text-right text-3xl text-[#17211E] dark:text-[#ECF0EE] leading-[2.2]"
                >
                  {item.arabic}
                </p>
              )}

              {item.transliteration && (
                <p className="text-[15px] italic text-[#0F5149] dark:text-[#74B8AB]">
                  {item.transliteration}
                </p>
              )}

              {item.kind === 'reflection' ? (
                <RichText text={item.content} />
              ) : (
                <p className="text-[15px] text-[#32403C] dark:text-[#CFD7D4] leading-relaxed">
                  {item.content}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
