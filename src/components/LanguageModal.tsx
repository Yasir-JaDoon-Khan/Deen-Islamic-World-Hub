import React, { useMemo, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import { useLanguage, WORLD_LANGUAGES } from '../lib/i18n';

interface LanguageModalProps {
  open: boolean;
  onClose: () => void;
}

export const LanguageModal: React.FC<LanguageModalProps> = ({ open, onClose }) => {
  const { language, setLanguageByCode, t } = useLanguage();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES;
    return WORLD_LANGUAGES.filter(
      (lang) =>
        lang.name.toLowerCase().includes(q) ||
        lang.nativeName.toLowerCase().includes(q) ||
        lang.code.toLowerCase().includes(q) ||
        lang.region.toLowerCase().includes(q)
    );
  }, [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.chooseLanguage}
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[85vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/[0.1] dark:border-white/[0.12] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 bg-[#F6F7F5] dark:bg-[#0D1412] border-b border-black/[0.08] dark:border-white/[0.1]">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E7F0EE] dark:bg-[#5FA89A]/20 flex items-center justify-center text-[#0F5149] dark:text-[#74B8AB]">
              <Globe className="w-4 h-4" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                {t.chooseLanguage}
              </h2>
              <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1]">
                {WORLD_LANGUAGES.length} languages · 100 countries · Navigation, Duas &amp; Ask AI
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close language picker"
            className="min-h-[38px] min-w-[38px] rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#141E1B] flex items-center justify-center text-[#17211E] dark:text-[#ECF0EE] hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 sm:px-6 py-3 border-b border-black/[0.06] dark:border-white/[0.08] bg-white/60 dark:bg-[#141E1B]/60">
          <div className="relative">
            <Search className="w-4 h-4 text-[#56635F] dark:text-[#98A6A1] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchLanguage}
              autoFocus
              className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white dark:bg-[#141E1B] border border-black/10 dark:border-white/15 text-sm text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {filtered.length === 0 ? (
            <p className="text-center text-sm text-[#56635F] dark:text-[#98A6A1] py-10">
              No matching languages found.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {filtered.map((lang) => {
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
                        ? 'bg-[#E7F0EE] dark:bg-[#5FA89A]/20 border-[#0F5149]/40 dark:border-[#74B8AB]/50'
                        : 'bg-white dark:bg-[#141E1B] border-black/[0.07] dark:border-white/[0.08] hover:border-[#0F5149]/35'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-lg shrink-0" aria-hidden="true">
                        {lang.flag}
                      </span>
                      <div className="min-w-0">
                        <p
                          dir={lang.rtl ? 'rtl' : 'ltr'}
                          className="text-sm font-semibold text-[#17211E] dark:text-[#ECF0EE] truncate"
                        >
                          {lang.nativeName}
                        </p>
                        <p className="text-[11px] text-[#56635F] dark:text-[#98A6A1] truncate">
                          {lang.name}
                        </p>
                      </div>
                    </div>
                    {selected && (
                      <Check className="w-4 h-4 text-[#0F5149] dark:text-[#74B8AB] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
