import React, { useMemo, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import { useLanguage, WORLD_LANGUAGES, type WorldLanguage } from '../lib/i18n';
import { TOTAL_UNIQUE_COUNTRIES } from '../data/locationsData';

const REGION_TABS: Array<'All' | WorldLanguage['region']> = [
  'All',
  'South Asia',
  'Middle East',
  'Southeast Asia',
  'Africa',
  'Central Asia',
  'East Asia',
  'Europe',
  'Global',
];

interface LanguageModalProps {
  open: boolean;
  onClose: () => void;
}

const PAGE_SIZE = 120;

export const LanguageModal: React.FC<LanguageModalProps> = ({ open, onClose }) => {
  const { language, setLanguageByCode, t } = useLanguage();
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState<'All' | WorldLanguage['region']>('All');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD_LANGUAGES.filter((lang) => {
      if (region !== 'All' && lang.region !== region) return false;
      if (!q) return true;
      return (
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q)
      );
    });
  }, [query, region]);

  if (!open) return null;

  const shown = filtered.slice(0, visibleCount);
  const remaining = filtered.length - shown.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseLanguage}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[86vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/30 dark:border-[#E6BD58]/28 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="royal-header relative flex items-center justify-between px-5 sm:px-6 py-4 border-b border-[#E8BF55]/60">
          <div className="royal-lattice-overlay pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
          <div className="relative flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-full gold-icon-ring flex items-center justify-center">
              <Globe className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#FFFDF7]">
                {t.chooseLanguage}
              </h2>
              <p className="text-[11px] text-[#F6DC84]/90">
                {WORLD_LANGUAGES.length.toLocaleString()} living languages · {TOTAL_UNIQUE_COUNTRIES} countries &amp; territories · Duas &amp; Ask AI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language picker"
            className="relative gold-icon-ring min-h-[38px] min-w-[38px] rounded-full flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-3 space-y-2.5 border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16 bg-white/60 dark:bg-[#09241B]/60">
          <div className="relative">
            <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder={`Search ${WORLD_LANGUAGES.length.toLocaleString()} languages (e.g. Urdu, Arabic, English, Swahili)…`}
              autoFocus
              className="w-full min-h-[42px] pl-10 pr-9 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/35"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setVisibleCount(PAGE_SIZE);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#526258] hover:text-[#0F2B21] dark:text-[#A6B9AF] dark:hover:text-[#F7F1E2] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {REGION_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setRegion(tab);
                  setVisibleCount(PAGE_SIZE);
                }}
                className={`min-h-[30px] px-3 text-[11px] font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  region === tab
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710]'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#526258] dark:text-[#A6B9AF] border border-[#C9962F]/25 dark:border-[#E6BD58]/22'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
            Showing {shown.length.toLocaleString()} of {filtered.length.toLocaleString()} matching languages
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-[#526258] dark:text-[#A6B9AF] py-10">
              No matching languages found.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {shown.map((lang) => {
                  const selected = lang.code === language.code;
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() => {
                        setLanguageByCode(lang.code);
                        onClose();
                      }}
                      className={`min-h-[52px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 border-[#073F2C]/40 dark:border-[#F6DC84]/50'
                          : 'bg-[#FFFDF7] dark:bg-[#09241B] border-[#C9962F]/22 dark:border-[#E6BD58]/18 hover:border-[#073F2C]/35'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-lg shrink-0" aria-hidden="true">
                          {lang.flag}
                        </span>
                        <div className="min-w-0">
                          <p
                            dir={lang.rtl ? 'rtl' : 'ltr'}
                            className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2] truncate"
                          >
                            {lang.nativeName}
                          </p>
                          <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF] truncate">
                            {lang.name} · {lang.code.toUpperCase()}
                          </p>
                        </div>
                      </div>
                      {selected && (
                        <Check className="w-4 h-4 text-[#073F2C] dark:text-[#F6DC84] shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {remaining > 0 && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="min-h-[38px] px-5 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-semibold text-[#073F2C] dark:text-[#F6DC84] hover:bg-[#E6EFE9] dark:hover:bg-[#E6BD58]/15 cursor-pointer"
                  >
                    Load more languages ({remaining.toLocaleString()} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
