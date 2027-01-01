import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileText,
  Printer,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  POLICY_CATEGORIES,
  WEBSITE_POLICIES,
  type PolicyCategory,
  type PolicyDocument,
} from '../data/policiesData';

interface FeedbackEntry {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}

const FEEDBACK_STORAGE_KEY = 'noor_feedback_log_v1';
const OFFLINE_CACHE_NAME = 'noor-offline-naat-v1';

interface PoliciesViewProps {
  initialPolicyId?: string | null;
  onDataCleared?: () => void;
}

function loadFeedbackLog(): FeedbackEntry[] {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as FeedbackEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function countLocalKeys(): { keyCount: number; approxKb: number } {
  try {
    let keyCount = 0;
    let totalChars = 0;
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key && key.startsWith('noor_')) {
        keyCount += 1;
        totalChars += key.length + (window.localStorage.getItem(key)?.length || 0);
      }
    }
    return { keyCount, approxKb: Math.max(1, Math.round((totalChars * 2) / 1024)) };
  } catch {
    return { keyCount: 0, approxKb: 0 };
  }
}

export const PoliciesView: React.FC<PoliciesViewProps> = ({
  initialPolicyId,
  onDataCleared,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | PolicyCategory>('All');
  const [selectedId, setSelectedId] = useState<string>(
    () =>
      initialPolicyId && WEBSITE_POLICIES.some((p) => p.id === initialPolicyId)
        ? initialPolicyId
        : WEBSITE_POLICIES[0].id
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Storage & data rights state
  const [storageInfo, setStorageInfo] = useState(() => countLocalKeys());
  const [offlineCacheCount, setOfflineCacheCount] = useState<number>(0);
  const [confirmClear, setConfirmClear] = useState(false);
  const [dataNotice, setDataNotice] = useState<string | null>(null);

  // Contact / Feedback form state
  const [fbName, setFbName] = useState('');
  const [fbEmail, setFbEmail] = useState('');
  const [fbTopic, setFbTopic] = useState('General Feedback');
  const [fbMessage, setFbMessage] = useState('');
  const [fbError, setFbError] = useState<string | null>(null);
  const [fbSavedNotice, setFbSavedNotice] = useState<string | null>(null);
  const [feedbackLog, setFeedbackLog] = useState<FeedbackEntry[]>(() => loadFeedbackLog());

  useEffect(() => {
    if (initialPolicyId && WEBSITE_POLICIES.some((p) => p.id === initialPolicyId)) {
      setSelectedId(initialPolicyId);
      setCategory('All');
    }
  }, [initialPolicyId]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    void window.caches
      .open(OFFLINE_CACHE_NAME)
      .then((cache) => cache.keys())
      .then((keys) => setOfflineCacheCount(keys.length))
      .catch(() => setOfflineCacheCount(0));
  }, [dataNotice]);

  const filteredPolicies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WEBSITE_POLICIES.filter((policy) => {
      if (category !== 'All' && policy.category !== category) return false;
      if (!q) return true;
      if (
        policy.title.toLowerCase().includes(q) ||
        policy.summary.toLowerCase().includes(q) ||
        policy.category.toLowerCase().includes(q)
      ) {
        return true;
      }
      return policy.sections.some(
        (s) =>
          s.heading.toLowerCase().includes(q) ||
          s.body.toLowerCase().includes(q) ||
          s.bullets?.some((b) => b.toLowerCase().includes(q))
      );
    });
  }, [category, query]);

  const activePolicy: PolicyDocument =
    filteredPolicies.find((p) => p.id === selectedId) ??
    filteredPolicies[0] ??
    WEBSITE_POLICIES.find((p) => p.id === selectedId) ??
    WEBSITE_POLICIES[0];

  const handleCopyPolicy = async (policy: PolicyDocument) => {
    const lines = [
      `Islamic AI Hub — ${policy.title}`,
      `Last updated: ${policy.lastUpdated}`,
      '',
      policy.summary,
      '',
      ...policy.sections.flatMap((s) => [
        s.heading,
        s.body,
        ...(s.bullets ? s.bullets.map((b) => `• ${b}`) : []),
        '',
      ]),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n').trim());
      setCopiedId(policy.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  const handleExportData = () => {
    try {
      const payload: Record<string, unknown> = {
        exportedAt: new Date().toISOString(),
        app: 'Islamic AI Hub',
        data: {},
      };
      const inner: Record<string, unknown> = {};
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('noor_')) {
          const raw = window.localStorage.getItem(key);
          try {
            inner[key] = raw ? JSON.parse(raw) : raw;
          } catch {
            inner[key] = raw;
          }
        }
      }
      payload.data = inner;
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `deen-islam-world-hub-data-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDataNotice('Your local data copy has been downloaded.');
    } catch {
      setDataNotice('Could not export local data in this browser.');
    }
  };

  const handleClearAllData = async () => {
    try {
      const keysToDelete: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('noor_')) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach((k) => window.localStorage.removeItem(k));
      if ('caches' in window) {
        await window.caches.delete(OFFLINE_CACHE_NAME).catch(() => false);
      }
      setFeedbackLog([]);
      setStorageInfo(countLocalKeys());
      setOfflineCacheCount(0);
      setConfirmClear(false);
      setDataNotice(
        'All locally stored preferences, bookmarks, prayer logs, feedback notes, and offline audio caches have been deleted.'
      );
      onDataCleared?.();
    } catch {
      setDataNotice('Could not clear all browser storage automatically.');
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMsg = fbMessage.trim();
    if (cleanMsg.length < 8) {
      setFbError('Please write at least a short message (8+ characters).');
      return;
    }
    setFbError(null);
    const entry: FeedbackEntry = {
      id: `fb-${Date.now()}`,
      name: fbName.trim() || 'Reader',
      email: fbEmail.trim(),
      topic: fbTopic,
      message: cleanMsg,
      createdAt: new Date().toLocaleString(),
    };
    const next = [entry, ...feedbackLog].slice(0, 20);
    setFeedbackLog(next);
    try {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
    setStorageInfo(countLocalKeys());
    setFbMessage('');
    setFbSavedNotice(
      'Thank you — your message has been saved to your local support log on this device so you can keep a record or copy it anytime.'
    );
  };

  const handleCopyFeedback = async (entry: FeedbackEntry) => {
    try {
      await navigator.clipboard.writeText(
        `[${entry.topic}] from ${entry.name}${entry.email ? ` (${entry.email})` : ''}\n${entry.message}`
      );
      setFbSavedNotice('Message copied to clipboard.');
    } catch {
      // ignore
    }
  };

  return (
    <div className="animate-fade-in space-y-6 pb-8">
      {/* Header */}
      <div className="border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-5">
        <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84] mb-1 inline-flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          Trust, Transparency &amp; Support · {WEBSITE_POLICIES.length} Policies
        </p>
        <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2] text-balance">
          Policies &amp; Support Center
        </h1>
        <p className="mt-2 text-sm text-[#526258] dark:text-[#A6B9AF] max-w-2xl">
          Every policy for Islamic AI Hub in one clear, searchable place — including privacy controls, data export, instant local data deletion, help answers, and feedback.
        </p>
      </div>

      {/* Search & Category Tabs */}
      <div className="space-y-3">
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-[#526258] dark:text-[#A6B9AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all 20 policies (e.g. privacy, refund, copyright, delete data)…"
            aria-label="Search policies"
            className="w-full min-h-[44px] pl-10 pr-10 rounded-xl bg-[#FFFDF7] dark:bg-[#09241B] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] placeholder:text-[#526258]/75 focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[32px] min-w-[32px] rounded-lg flex items-center justify-center text-[#526258] hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {POLICY_CATEGORIES.map((cat) => {
            const active = category === cat;
            const count =
              cat === 'All'
                ? WEBSITE_POLICIES.length
                : WEBSITE_POLICIES.filter((p) => p.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#073F2C] dark:bg-[#E6BD58] text-white dark:text-[#041710] border-transparent'
                    : 'bg-[#FFFDF7] dark:bg-[#09241B] text-[#234135] dark:text-[#E5DEC9] border-[#C9962F]/28 dark:border-[#E6BD58]/25 hover:border-[#073F2C]/40'
                }`}
              >
                {cat} · {count}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Split Layout: Index + Reader */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Directory (all matching policies) */}
        <aside className="lg:col-span-4 bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 overflow-hidden">
          <div className="px-4 py-3 border-b border-[#C9962F]/18 dark:border-[#E6BD58]/16 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              Complete Policy List
            </span>
            <span className="font-mono-num text-[11px] text-[#526258] dark:text-[#A6B9AF] tabular-nums">
              {filteredPolicies.length} / {WEBSITE_POLICIES.length}
            </span>
          </div>

          {filteredPolicies.length === 0 ? (
            <div className="p-5 text-sm text-[#526258] dark:text-[#A6B9AF] space-y-2">
              <p>No policies matched “{query}”.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('All');
                }}
                className="min-h-[34px] px-3 rounded-lg bg-[#E6EFE9] dark:bg-[#E6BD58]/15 text-[#073F2C] dark:text-[#F6DC84] text-xs font-semibold cursor-pointer"
              >
                Reset search
              </button>
            </div>
          ) : (
            <nav
              aria-label="Website policies"
              className="max-h-[300px] lg:max-h-[680px] overflow-y-auto divide-y divide-black/[0.05] dark:divide-white/[0.07]"
            >
              {filteredPolicies.map((policy, index) => {
                const isActive = activePolicy.id === policy.id;
                return (
                  <button
                    key={policy.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(policy.id);
                      setDataNotice(null);
                      setFbSavedNotice(null);
                    }}
                    className={`w-full min-h-[46px] px-4 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#B9E2D9]'
                        : 'text-[#0F2B21] dark:text-[#F7F1E2] hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold truncate">
                        <span className="font-mono-num text-[11px] opacity-65 mr-1.5 tabular-nums">
                          {String(index + 1).padStart(2, '0')}
                        </span>
                        {policy.title}
                      </p>
                      <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF] truncate">
                        {policy.category}
                      </p>
                    </div>
                    <FileText
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#073F2C] dark:text-[#F6DC84]' : 'opacity-35'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>
          )}
        </aside>

        {/* Right Active Policy Reader */}
        <article className="lg:col-span-8 bg-[#FFFDF7] dark:bg-[#09241B] rounded-2xl border border-[#C9962F]/25 dark:border-[#E6BD58]/22 p-5 sm:p-8 space-y-6">
          <header className="space-y-2 border-b border-[#C9962F]/25 dark:border-[#E6BD58]/22 pb-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]">
                {activePolicy.category} · Updated {activePolicy.lastUpdated}
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyPolicy(activePolicy)}
                  className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#234135] dark:text-[#E5DEC9] hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {copiedId === activePolicy.id ? (
                    <Check className="w-3.5 h-3.5 text-[#073F2C] dark:text-[#F6DC84]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === activePolicy.id ? 'Copied' : 'Copy'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[34px] px-3 rounded-lg border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#234135] dark:text-[#E5DEC9] hover:bg-[#F8F2E4] dark:hover:bg-[#0F3125] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
            </div>

            <h2 className="font-display text-2xl sm:text-4xl font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
              {activePolicy.title}
            </h2>
            <p className="text-sm text-[#526258] dark:text-[#A6B9AF] leading-relaxed">
              {activePolicy.summary}
            </p>
          </header>

          {/* Policy Body Sections */}
          <div className="space-y-5">
            {activePolicy.sections.map((section) => (
              <section key={section.heading} className="space-y-2">
                <h3 className="text-base font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  {section.heading}
                </h3>
                <p className="text-[14.5px] leading-relaxed text-[#234135] dark:text-[#E5DEC9]">
                  {section.body}
                </p>
                {section.bullets && (
                  <ul className="space-y-1.5 pt-1 pl-5 list-disc text-[14px] leading-relaxed text-[#234135] dark:text-[#E5DEC9]">
                    {section.bullets.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {/* Interactive Storage Overview (Privacy & Cookie Policies) */}
          {activePolicy.interactiveWidget === 'storage' && (
            <section className="pt-5 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 space-y-3">
              <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                Current Device Storage Summary
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710]">
                  <p className="text-[#526258] dark:text-[#A6B9AF]">Saved Preference Keys</p>
                  <p className="font-mono-num text-lg font-semibold text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
                    {storageInfo.keyCount}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710]">
                  <p className="text-[#526258] dark:text-[#A6B9AF]">Local Data Size</p>
                  <p className="font-mono-num text-lg font-semibold text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
                    ~{storageInfo.approxKb} KB
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710]">
                  <p className="text-[#526258] dark:text-[#A6B9AF]">Offline Audio Files</p>
                  <p className="font-mono-num text-lg font-semibold text-[#0F2B21] dark:text-[#F7F1E2] tabular-nums">
                    {offlineCacheCount}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Interactive Data Rights Controls (Data Protection, Account Deletion, User Rights) */}
          {activePolicy.interactiveWidget === 'data-rights' && (
            <section className="pt-5 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 space-y-3">
              <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                Manage Your Local Data
              </h3>
              <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                Stored right now: {storageInfo.keyCount} preference items (~{storageInfo.approxKb} KB) and {offlineCacheCount} offline audio file{offlineCacheCount === 1 ? '' : 's'}.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportData}
                  className="min-h-[42px] px-4 rounded-xl bg-[#E6EFE9] dark:bg-[#E6BD58]/20 text-[#073F2C] dark:text-[#B9E2D9] hover:bg-[#D8E6DD] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download My Data (JSON)
                </button>

                {!confirmClear ? (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="min-h-[42px] px-4 rounded-xl border border-[#991B1B]/30 dark:border-[#FCA5A5]/30 text-[#991B1B] dark:text-[#FCA5A5] hover:bg-[#991B1B]/5 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete All My Local Data
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleClearAllData()}
                      className="min-h-[42px] px-4 rounded-xl bg-[#991B1B] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      Confirm Permanent Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="min-h-[42px] px-3 rounded-xl border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-xs font-medium text-[#526258] dark:text-[#A6B9AF] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>

              {dataNotice && (
                <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]" role="status">
                  {dataNotice}
                </p>
              )}
            </section>
          )}

          {/* Interactive Contact & Feedback Form */}
          {activePolicy.interactiveWidget === 'contact' && (
            <section className="pt-5 border-t border-[#C9962F]/25 dark:border-[#E6BD58]/22 space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                  Write a Support Note or Feedback
                </h3>
                <p className="text-xs text-[#526258] dark:text-[#A6B9AF]">
                  Save a detailed message locally on this device so you can keep track of suggestions or copy it easily.
                </p>
              </div>

              <form onSubmit={handleSubmitFeedback} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={fbName}
                    onChange={(e) => setFbName(e.target.value)}
                    placeholder="Your name (optional)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
                  />
                  <input
                    type="email"
                    value={fbEmail}
                    onChange={(e) => setFbEmail(e.target.value)}
                    placeholder="Email (optional)"
                    className="min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
                  />
                </div>
                <select
                  value={fbTopic}
                  onChange={(e) => setFbTopic(e.target.value)}
                  aria-label="Message topic"
                  className="w-full min-h-[42px] px-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
                >
                  {[
                    'General Feedback',
                    'Broken Audio or Stream',
                    'Prayer Time Correction',
                    'Copyright or Attribution',
                    'Privacy or Policy Question',
                    'Feature Request',
                  ].map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                <textarea
                  value={fbMessage}
                  onChange={(e) => setFbMessage(e.target.value)}
                  rows={3}
                  placeholder="Describe your question, correction, or suggestion…"
                  className="w-full p-3.5 rounded-xl bg-[#F8F2E4] dark:bg-[#041710] border border-[#C9962F]/28 dark:border-[#E6BD58]/25 text-sm text-[#0F2B21] dark:text-[#F7F1E2] focus:outline-none focus:ring-2 focus:ring-[#073F2C]/30"
                />
                {fbError && <p className="text-xs text-[#991B1B] dark:text-[#FCA5A5]">{fbError}</p>}
                {fbSavedNotice && (
                  <p className="text-xs font-medium text-[#073F2C] dark:text-[#F6DC84]" role="status">
                    {fbSavedNotice}
                  </p>
                )}
                <button
                  type="submit"
                  className="min-h-[42px] px-5 rounded-xl bg-[#073F2C] hover:bg-[#052E20] dark:bg-[#E6BD58] dark:hover:bg-[#F6DC84] text-white dark:text-[#041710] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Save Message
                </button>
              </form>

              {feedbackLog.length > 0 && (
                <div className="pt-2 space-y-2">
                  <p className="text-xs font-semibold text-[#526258] dark:text-[#A6B9AF]">
                    Saved Local Messages ({feedbackLog.length})
                  </p>
                  <div className="divide-y divide-[#C9962F]/18 dark:divide-[#E6BD58]/18 rounded-xl border border-black/[0.07] dark:border-white/[0.1] overflow-hidden">
                    {feedbackLog.slice(0, 5).map((item) => (
                      <div key={item.id} className="p-3.5 flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="text-xs font-semibold text-[#0F2B21] dark:text-[#F7F1E2]">
                            {item.topic} · {item.name}
                          </p>
                          <p className="text-xs text-[#234135] dark:text-[#E5DEC9] break-words">
                            {item.message}
                          </p>
                          <p className="text-[11px] text-[#526258] dark:text-[#A6B9AF]">
                            {item.createdAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyFeedback(item)}
                          aria-label="Copy message"
                          className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-[#F1E8D3] dark:hover:bg-[#0F3125] flex items-center justify-center text-[#526258] shrink-0 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
        </article>
      </div>
    </div>
  );
};
