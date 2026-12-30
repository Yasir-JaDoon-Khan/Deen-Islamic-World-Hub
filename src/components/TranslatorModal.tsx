import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, Languages, Loader2, X } from 'lucide-react';
import { CoachVoiceId } from '../types/english';
import { SpeakButton } from './SpeakButton';

export const TRANSLATION_LANGUAGES = [
  'Urdu',
  'Pashto',
  'English',
  'Hindi',
  'Arabic',
  'Spanish',
  'French',
] as const;

interface TranslatorModalProps {
  open: boolean;
  onClose: () => void;
  voice: CoachVoiceId;
  initialText?: string;
}

export const TranslatorModal: React.FC<TranslatorModalProps> = ({
  open,
  onClose,
  voice,
  initialText = '',
}) => {
  const [sourceLang, setSourceLang] = useState<string>('English');
  const [targetLang, setTargetLang] = useState<string>('Urdu');
  const [text, setText] = useState<string>(initialText);
  const [result, setResult] = useState<{
    translated: string;
    pronunciation: string;
    note: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialText) {
      setText(initialText);
      setResult(null);
      setError(null);
    }
  }, [open, initialText]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    if (result?.translated) {
      setText(result.translated);
      setResult(null);
    }
  };

  const handleTranslate = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = text.trim();
    if (!clean || loading) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/english/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          sourceLanguage: sourceLang,
          targetLanguage: targetLang,
        }),
      });
      const data = (await response.json()) as {
        translated?: string;
        pronunciation?: string;
        note?: string;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || 'Could not translate right now.');
      }
      setResult({
        translated: data.translated || '',
        pronunciation: data.pronunciation || '',
        note: data.note || '',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to translate right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sentence translator"
      className="fixed inset-0 z-50 bg-[#040B1A]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-gradient-to-b from-[#07183B] to-[#040E24] text-white rounded-3xl border border-[#38BDF8]/30 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0EA5E9]/20 text-[#7DD3FC] flex items-center justify-center">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold leading-tight">Translation</h2>
              <p className="text-[11px] text-[#CBD5E1]">Translate sentences with AI</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close translator"
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleTranslate(e)} className="p-5 space-y-4">
          {/* Language Pair Row */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <select
              aria-label="Source language"
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl bg-[#0B204A] border border-white/15 text-sm text-white"
            >
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleSwap}
              aria-label="Swap languages"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-[#7DD3FC] flex items-center justify-center cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <select
              aria-label="Target language"
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="min-h-[40px] px-3 rounded-xl bg-[#0B204A] border border-white/15 text-sm text-white"
            >
              {TRANSLATION_LANGUAGES.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            placeholder={`Type a ${sourceLang} sentence to translate…`}
            className="w-full rounded-2xl bg-[#0B204A]/80 border border-white/15 p-3.5 text-sm text-white placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/55 resize-none"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {text.trim() && sourceLang === 'English' && (
                <SpeakButton text={text} voice={voice} compact label="Listen" />
              )}
              {text && (
                <button
                  type="button"
                  onClick={() => {
                    setText('');
                    setResult(null);
                    setError(null);
                  }}
                  className="min-h-[36px] px-3 rounded-lg text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!text.trim() || loading}
              className="min-h-[42px] px-5 rounded-xl bg-gradient-to-r from-[#0284C7] to-[#2563EB] hover:brightness-110 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Translating…
                </>
              ) : (
                <>
                  <Languages className="w-4 h-4" />
                  Translate
                </>
              )}
            </button>
          </div>

          {error && <p className="text-xs text-[#FCA5A5]">{error}</p>}

          {result && (
            <div className="rounded-2xl bg-[#0A2552] border border-[#38BDF8]/35 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#7DD3FC]">{targetLang}</span>
                {targetLang === 'English' && (
                  <SpeakButton text={result.translated} voice={voice} compact label="Listen" />
                )}
              </div>
              <p
                dir={
                  targetLang === 'Urdu' || targetLang === 'Pashto' || targetLang === 'Arabic'
                    ? 'rtl'
                    : 'ltr'
                }
                className="text-lg font-medium leading-relaxed text-white"
              >
                {result.translated}
              </p>
              {result.pronunciation && (
                <p className="text-xs text-[#7DD3FC] italic">{result.pronunciation}</p>
              )}
              {result.note && <p className="text-xs text-[#CBD5E1]">{result.note}</p>}
            </div>
          )}
        </form>
      </div>
    </div>
  );
};
