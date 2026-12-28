import React, { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Copy, Send, Square, RotateCcw } from 'lucide-react';
import { BookmarkItem, ChatMessage, CompanionMode } from '../types';
import { AI_STARTERS_BY_MODE } from '../data/islamicData';
import { RichText } from './RichText';

const MODES: Array<{ id: CompanionMode; label: string; description: string }> = [
  { id: 'general', label: 'General', description: 'Everyday guidance & Islam basics' },
  { id: 'quran', label: 'Quran', description: 'Reflections & Tafsir themes' },
  { id: 'dua', label: 'Dua', description: 'Written prayers & supplications' },
  { id: 'fiqh', label: 'Worship', description: 'Salah, wudu, zakat & fasting' },
  { id: 'history', label: 'Seerah', description: 'Prophetic stories & heritage' },
];

interface AskAiViewProps {
  messages: ChatMessage[];
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  mode: CompanionMode;
  setMode: (m: CompanionMode) => void;
  pendingPrompt: string | null;
  onClearPendingPrompt: () => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (item: Omit<BookmarkItem, 'savedAt'>) => void;
}

export const AskAiView: React.FC<AskAiViewProps> = ({
  messages,
  setMessages,
  mode,
  setMode,
  pendingPrompt,
  onClearPendingPrompt,
  bookmarks,
  onToggleBookmark,
}) => {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isStreaming]);

  const sendMessage = async (rawPrompt: string, activeMode: CompanionMode) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isStreaming) return;

    setErrorMsg(null);
    setInput('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: prompt,
      mode: activeMode,
      timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };

    const assistantId = `a-${Date.now() + 1}`;
    const assistantMsg: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      mode: activeMode,
      timestamp: new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
    };

    const historyPayload = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: historyPayload, mode: activeMode }),
        signal: controller.signal,
      });

      if (!response.ok) {
        let serverError = 'Unable to connect to the AI companion.';
        try {
          const data = (await response.json()) as { error?: string };
          if (data.error) serverError = data.error;
        } catch {
          // ignore
        }
        throw new Error(serverError);
      }

      if (!response.body) {
        throw new Error('Streaming response unavailable.');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const parts = buffer.split('\n\n');
        buffer = parts.pop() || '';

        for (const chunk of parts) {
          const line = chunk.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          try {
            const evt = JSON.parse(jsonStr) as { type: string; text?: string; message?: string };
            if (evt.type === 'delta' && evt.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: m.content + evt.text } : m
                )
              );
            } else if (evt.type === 'error') {
              throw new Error(evt.message || 'An error occurred while generating the answer.');
            }
          } catch (parseErr) {
            if (parseErr instanceof Error && parseErr.message && !parseErr.message.includes('JSON')) {
              throw parseErr;
            }
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        // user stopped stream
      } else {
        const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
        setErrorMsg(message);
        setMessages((prev) => prev.filter((m) => m.id !== assistantId || m.content.trim().length > 0));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (pendingPrompt && !isStreaming) {
      const promptToSend = pendingPrompt;
      onClearPendingPrompt();
      void sendMessage(promptToSend, mode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input, mode);
  };

  const starters = AI_STARTERS_BY_MODE[mode] || AI_STARTERS_BY_MODE.general;
  const activeModeInfo = MODES.find((m) => m.id === mode) || MODES[0];

  return (
    <div className="animate-fade-in max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/[0.08] dark:border-white/[0.1] pb-5">
        <div>
          <p className="text-xs font-medium text-[#0F5149] dark:text-[#74B8AB] mb-1">
            AI Islamic Companion
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
            Ask Noor
          </h1>
          <p className="text-sm text-[#56635F] dark:text-[#98A6A1] mt-1">
            {activeModeInfo.description} · For personal rulings, please also consult a qualified local scholar.
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              setMessages([]);
              setErrorMsg(null);
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-black/10 dark:border-white/15 text-xs font-medium text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New conversation
          </button>
        )}
      </div>

      {/* Mode Selector */}
      <div className="flex items-center gap-1 p-1 bg-[#EFF2F0] dark:bg-[#1B2724] rounded-xl overflow-x-auto max-w-full w-fit">
        {MODES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setMode(item.id)}
            className={`min-h-[38px] px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              mode === item.id
                ? 'bg-white dark:bg-[#141E1B] text-[#0F5149] dark:text-[#74B8AB] shadow-xs'
                : 'text-[#56635F] dark:text-[#98A6A1] hover:text-[#17211E] dark:hover:text-[#ECF0EE]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Conversation Area */}
      <div className="bg-white dark:bg-[#141E1B] rounded-2xl border border-black/[0.08] dark:border-white/[0.1] min-h-[420px] flex flex-col">
        <div className="flex-1 p-5 sm:p-8 space-y-6 overflow-y-auto max-h-[62vh]">
          {messages.length === 0 ? (
            <div className="py-6 space-y-6">
              <div className="space-y-2 max-w-xl">
                <p className="font-arabic text-2xl text-[#967232] dark:text-[#C9A45C]" dir="rtl">
                  السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17211E] dark:text-[#ECF0EE]">
                  How may I help you today?
                </h2>
                <p className="text-sm text-[#56635F] dark:text-[#98A6A1] leading-relaxed">
                  Ask for written prayers, Salah explanations, Quranic verse reflections, or thoughtful answers about daily Muslim life.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#56635F] dark:text-[#98A6A1]">
                  Suggested questions
                </p>
                <div className="divide-y divide-black/[0.06] dark:divide-white/[0.08] border-t border-b border-black/[0.06] dark:border-white/[0.08]">
                  {starters.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => void sendMessage(starter, mode)}
                      className="w-full py-3.5 text-left text-sm text-[#17211E] dark:text-[#ECF0EE] hover:text-[#0F5149] dark:hover:text-[#74B8AB] transition-colors flex items-center justify-between gap-4"
                    >
                      <span>{starter}</span>
                      <Send className="w-3.5 h-3.5 opacity-45 shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const saved = bookmarks.some((b) => b.id === msg.id);
              return (
                <div
                  key={msg.id}
                  className={
                    msg.role === 'user'
                      ? 'flex justify-end'
                      : 'border-b border-black/[0.06] dark:border-white/[0.08] pb-5 last:border-b-0 last:pb-0'
                  }
                >
                  {msg.role === 'user' ? (
                    <div className="max-w-[85%] rounded-2xl rounded-br-md bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] px-4 py-3 text-[15px] leading-relaxed">
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#56635F] dark:text-[#98A6A1]">
                        <span className="font-medium text-[#0F5149] dark:text-[#74B8AB]">
                          Noor · {msg.timestamp}
                        </span>
                        {msg.content && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              aria-label="Copy answer"
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <Check className="w-3.5 h-3.5 text-[#0F5149] dark:text-[#74B8AB]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onToggleBookmark({
                                  id: msg.id,
                                  kind: 'reflection',
                                  title: `AI Reflection (${msg.mode})`,
                                  content: msg.content,
                                  source: `Saved ${msg.timestamp}`,
                                })
                              }
                              aria-label={saved ? 'Remove saved answer' : 'Save answer'}
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg hover:bg-[#EFF2F0] dark:hover:bg-[#1B2724] transition-colors"
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 ${
                                  saved ? 'fill-[#967232] text-[#967232] dark:fill-[#C9A45C] dark:text-[#C9A45C]' : ''
                                }`}
                              />
                            </button>
                          </div>
                        )}
                      </div>

                      {msg.content ? (
                        <RichText text={msg.content} />
                      ) : (
                        <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">Reflecting…</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-[#FEF2F2] dark:bg-[#451A1A]/40 border border-[#FECACA] dark:border-[#991B1B]/50 text-sm text-[#991B1B] dark:text-[#FCA5A5]">
              {errorMsg}
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t border-black/[0.08] dark:border-white/[0.1] p-4 flex items-end gap-3"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input, mode);
              }
            }}
            placeholder="Ask a question or request a written prayer…"
            className="flex-1 min-h-[46px] max-h-36 resize-none px-4 py-3 rounded-xl bg-[#F6F7F5] dark:bg-[#0D1412] border border-black/10 dark:border-white/15 text-[15px] text-[#17211E] dark:text-[#ECF0EE] placeholder:text-[#56635F]/75 dark:placeholder:text-[#98A6A1]/70 focus:outline-none focus:ring-2 focus:ring-[#0F5149]/35 dark:focus:ring-[#5FA89A]/40"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={handleStop}
              className="min-h-[46px] px-4 rounded-xl bg-[#17211E] dark:bg-[#ECF0EE] text-white dark:text-[#0D1412] text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim()}
              className="min-h-[46px] px-5 rounded-xl bg-[#0F5149] hover:bg-[#0B3F39] dark:bg-[#5FA89A] dark:hover:bg-[#74B8AB] text-white dark:text-[#0D1412] text-sm font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
