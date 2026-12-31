import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  GraduationCap,
  LineChart,
  Loader2,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { ASSETS } from '../lib/demoData';
import { apiUrl } from '../lib/runtime';
import { SafeImage } from '../components/ui/Primitives';

interface CitationSource {
  title: string;
  url: string;
}

interface AdvisorTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  modeLabel?: string;
  sources?: CitationSource[];
  fetchedAt?: string;
  grounded?: boolean;
  notice?: string;
  error?: boolean;
}

type AdvisorModeId = 'education' | 'research' | 'analysis' | 'teaching' | 'protection';
type LearnerLevelId =
  | 'rookie'
  | 'beginner'
  | 'intermediate'
  | 'advanced'
  | 'professional'
  | 'architect';

const ADVISOR_MODES: {
  id: AdvisorModeId;
  label: string;
  shortDesc: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'education',
    label: 'Education',
    shortDesc: 'Clear fundamentals in plain English',
    icon: <GraduationCap className="w-4 h-4" />,
  },
  {
    id: 'research',
    label: 'Research',
    shortDesc: 'Grounded public sources & context',
    icon: <Search className="w-4 h-4" />,
  },
  {
    id: 'analysis',
    label: 'Analysis',
    shortDesc: 'Weigh risk, liquidity, tax & fees',
    icon: <LineChart className="w-4 h-4" />,
  },
  {
    id: 'teaching',
    label: 'Teaching',
    shortDesc: 'Worked examples & practice prompts',
    icon: <Sparkles className="w-4 h-4" />,
  },
  {
    id: 'protection',
    label: 'Protection',
    shortDesc: 'Scam checks & capital preservation',
    icon: <ShieldCheck className="w-4 h-4" />,
  },
];

const LEARNER_LEVELS: { id: LearnerLevelId; label: string; hint: string }[] = [
  { id: 'rookie', label: 'Level 1 · Rookie', hint: 'Starting from KSh 10 — zero jargon' },
  { id: 'beginner', label: 'Level 2 · Beginner', hint: 'Simple steps for new savers & investors' },
  { id: 'intermediate', label: 'Level 3 · Intermediate', hint: 'Asset allocation, tax & compounding' },
  { id: 'advanced', label: 'Level 4 · Advanced', hint: 'Valuation, macro cycles & hedging' },
  { id: 'professional', label: 'Level 5 · Professional', hint: 'Portfolio theory & fixed-income math' },
  { id: 'architect', label: 'Level 6 · Wealth Architect', hint: 'Generational structures & stewardship' },
];

const STARTER_PROMPTS: {
  category: string;
  title: string;
  prompt: string;
  mode: AdvisorModeId;
}[] = [
  {
    category: 'Kenya Fixed Income',
    title: 'T-Bills vs Money Market Funds',
    prompt:
      'Compare Kenyan 91-day T-Bills vs Money Market Funds including withholding tax and liquidity.',
    mode: 'analysis',
  },
  {
    category: 'Cooperatives',
    title: 'How SACCO dividends really work',
    prompt:
      'How do SACCO dividends work in Kenya and what risks should members check before contributing?',
    mode: 'education',
  },
  {
    category: 'Portfolio Basics',
    title: 'Build a balanced beginner portfolio',
    prompt:
      'Explain diversification across stocks, ETFs, bonds, and real estate for a beginner with simple examples.',
    mode: 'teaching',
  },
  {
    category: 'Wealth Protection',
    title: 'Spot guaranteed-return red flags',
    prompt:
      'What is the difference between projected returns and guaranteed returns, and how do I spot high-yield scams?',
    mode: 'protection',
  },
];

export function AiAdvisorView() {
  const { metrics, reportingCurrency } = useFinance();
  const { state: wealthState } = useWealth();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [includeContext, setIncludeContext] = useState(false);
  const [aiMode, setAiMode] = useState<AdvisorModeId>('education');
  const [learnerLevel, setLearnerLevel] = useState<LearnerLevelId>(wealthState.learningLevel);
  const [turns, setTurns] = useState<AdvisorTurn[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const streamEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeModeObj = ADVISOR_MODES.find((m) => m.id === aiMode) || ADVISOR_MODES[0];
  const activeLevelObj = LEARNER_LEVELS.find((l) => l.id === learnerLevel) || LEARNER_LEVELS[1];

  useEffect(() => {
    if (turns.length > 0 || loading) {
      streamEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [turns.length, loading]);

  const askAdvisor = async (promptText: string, modeOverride?: AdvisorModeId) => {
    const q = promptText.trim();
    if (!q || loading) return;

    const chosenMode = modeOverride ?? aiMode;
    if (modeOverride) setAiMode(modeOverride);
    const chosenModeLabel = ADVISOR_MODES.find((m) => m.id === chosenMode)?.label || 'Education';

    const userMsg: AdvisorTurn = { id: `u_${Date.now()}`, role: 'user', text: q };
    setTurns((prev) => [...prev, userMsg]);
    setQuestion('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    setLoading(true);

    const contextSummary = includeContext
      ? `Reporting currency: ${reportingCurrency}. Savings rate: ${metrics.savingsRatePct.toFixed(1)}%. Monthly income approx ${Math.round(metrics.monthlyIncome)} ${reportingCurrency}, monthly expenses approx ${Math.round(metrics.monthlyExpenses)} ${reportingCurrency}.`
      : '';

    try {
      const res = await fetch(apiUrl('/api/advisor'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, contextSummary, mode: chosenMode, level: learnerLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTurns((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
            modeLabel: chosenModeLabel,
            text: data?.error || 'Could not reach the research assistant right now.',
            error: true,
          },
        ]);
      } else {
        setTurns((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: 'assistant',
            modeLabel: chosenModeLabel,
            text: data.text,
            sources: Array.isArray(data.sources) ? data.sources : [],
            fetchedAt: data.fetchedAt,
            grounded: Boolean(data.grounded),
            notice: typeof data.notice === 'string' ? data.notice : undefined,
          },
        ]);
      }
    } catch {
      setTurns((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          modeLabel: chosenModeLabel,
          text: 'Network error contacting the research endpoint. Please check your connection and retry.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleRetryLast = () => {
    const lastUser = [...turns].reverse().find((t) => t.role === 'user');
    if (lastUser) askAdvisor(lastUser.text);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard unavailable on restricted WebViews
    }
  };

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setQuestion(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 136)}px`;
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      askAdvisor(question);
    }
  };

  return (
    <div className="space-y-5 pb-6 klabs-fade-in">
      {/* Editorial Glass Hero Header */}
      <section className="kl-card gold-border relative overflow-hidden">
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full pointer-events-none opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--kl-accent) 0%, transparent 70%)' }}
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full pointer-events-none opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, var(--kl-positive) 0%, transparent 70%)' }}
          aria-hidden="true"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl border border-[#D4A017]/50 bg-[#050805]/80 flex items-center justify-center shrink-0 p-1.5 shadow-lg">
              <SafeImage
                src={ASSETS.logoTransparent}
                alt="KAROMO LABS emblem"
                className="w-full h-full object-contain"
                fallbackIcon={<span className="font-display text-2xl font-bold text-[#E5BC4F]">K</span>}
              />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-[#D4A017]">
                Karomo Labs · Wealth Intelligence
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight text-balance">
                AI Wealth <span className="italic font-medium text-[#E5BC4F]">Advisor</span>
              </h1>
              <p className="text-sm text-[#FFF3E6]/75 mt-1 max-w-2xl leading-relaxed">
                Calm, plain-English research on Kenyan and global markets — T-Bills, bonds, SACCOs, MMFs, ETFs, real estate, and risk discipline.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="text-xs text-[#FFF3E6]/70 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#D4A017] shrink-0" />
              <span className="max-w-[230px] leading-snug">
                Educational research only — never guarantees returns or moves money.
              </span>
            </div>
            {turns.length > 0 && (
              <button
                type="button"
                onClick={() => setTurns([])}
                className="min-h-[38px] px-3.5 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6]/80 hover:text-white hover:bg-white/[0.06] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clear chat
              </button>
            )}
          </div>
        </div>

        {/* Mode & Experience Level Controls */}
        <div className="relative mt-5 pt-5 border-t border-white/[0.09] grid grid-cols-1 xl:grid-cols-12 gap-4 items-end">
          <div className="xl:col-span-8 space-y-2">
            <p className="text-xs font-medium text-[#FFF3E6]/70">
              Mode <span aria-hidden="true">·</span>{' '}
              <span className="text-[#E5BC4F]">{activeModeObj.shortDesc}</span>
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {ADVISOR_MODES.map((m) => {
                const selected = aiMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAiMode(m.id)}
                    className={`min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer min-w-0 ${
                      selected
                        ? 'border-[#D4A017]/70 bg-[#D4A017]/15 text-[#E5BC4F] shadow-sm'
                        : 'border-white/10 bg-white/[0.03] text-[#FFF3E6]/75 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className={selected ? 'text-[#D4A017]' : 'text-[#FFF3E6]/55'}>{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label className="xl:col-span-4 space-y-2 block">
            <span className="text-xs font-medium text-[#FFF3E6]/70 block">
              Experience level <span aria-hidden="true">·</span>{' '}
              <span className="text-[#FFF3E6]/55 font-normal">{activeLevelObj.hint}</span>
            </span>
            <select
              value={learnerLevel}
              onChange={(e) => setLearnerLevel(e.target.value as LearnerLevelId)}
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-white/15 bg-white/[0.04] text-xs font-medium text-[#FFF3E6] focus:border-[#D4A017]/70 cursor-pointer"
              style={{ backdropFilter: 'blur(8px)' }}
            >
              {LEARNER_LEVELS.map((lv) => (
                <option key={lv.id} value={lv.id}>
                  {lv.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Main Conversation Workspace */}
      <section className="kl-card border border-white/[0.12] flex flex-col min-h-[440px] sm:min-h-[500px] justify-between gap-5">
        <div className="flex-1 space-y-5 overflow-y-auto max-h-[58vh] pr-1">
          {turns.length === 0 ? (
            <div className="py-4 sm:py-6 space-y-6">
              <div className="text-center max-w-xl mx-auto space-y-2">
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-white text-balance">
                  What would you like to understand today?
                </h2>
                <p className="text-sm text-[#FFF3E6]/65 leading-relaxed">
                  Choose a starter question below or type your own. When live search is configured, answers include timestamped public references.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 max-w-4xl mx-auto">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    disabled={loading}
                    onClick={() => askAdvisor(item.prompt, item.mode)}
                    className="group text-left p-4 sm:p-5 rounded-2xl border border-white/12 bg-white/[0.03] hover:bg-white/[0.07] hover:border-[#D4A017]/50 transition-all cursor-pointer disabled:opacity-50 space-y-1.5"
                    style={{ backdropFilter: 'blur(8px)' }}
                  >
                    <p className="text-[11px] font-medium text-[#D4A017] tracking-[0.04em]">
                      {item.category} <span aria-hidden="true">·</span> {ADVISOR_MODES.find((m) => m.id === item.mode)?.label}
                    </p>
                    <p className="font-display text-xl font-semibold text-white group-hover:text-[#E5BC4F] transition-colors">
                      {item.title}
                    </p>
                    <p className="text-xs text-[#FFF3E6]/65 leading-relaxed line-clamp-2">
                      {item.prompt}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {turns.map((turn) => (
                <article
                  key={turn.id}
                  className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`rounded-2xl p-4 sm:p-5 max-w-[92%] sm:max-w-[82%] space-y-2.5 border ${
                      turn.role === 'user'
                        ? 'bg-[#0B6B3A]/28 border-[#1FA34A]/40 text-[#FFF3E6]'
                        : turn.error
                        ? 'bg-rose-950/35 border-rose-500/40 text-rose-200'
                        : 'bg-white/[0.045] border-white/[0.12] text-[#FFF3E6]'
                    }`}
                    style={{ backdropFilter: 'blur(10px)' }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-[#D4A017]">
                        {turn.role === 'user'
                          ? 'You'
                          : turn.error
                          ? 'Service Notice'
                          : `Karomo Advisor · ${turn.modeLabel || 'Education'}`}
                      </span>
                      <div className="flex items-center gap-3">
                        {turn.fetchedAt && (
                          <span className="text-[#FFF3E6]/50 font-mono-num">
                            {turn.grounded ? 'Grounded' : 'Educational'} ·{' '}
                            {new Date(turn.fetchedAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                        {turn.role === 'assistant' && !turn.error && (
                          <button
                            type="button"
                            onClick={() => handleCopy(turn.id, turn.text)}
                            className="inline-flex items-center gap-1 text-[#FFF3E6]/60 hover:text-white cursor-pointer"
                            aria-label="Copy response"
                          >
                            {copiedId === turn.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#1FA34A]" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" /> Copy
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {turn.notice && (
                      <p className="text-xs text-amber-200 bg-amber-500/15 border border-amber-400/30 rounded-xl px-3 py-2 leading-relaxed">
                        {turn.notice}
                      </p>
                    )}

                    <p className="text-sm leading-relaxed whitespace-pre-wrap max-w-[72ch]">
                      {turn.text}
                    </p>

                    {turn.error && (
                      <button
                        type="button"
                        onClick={handleRetryLast}
                        className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#E5BC4F] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Retry last question
                      </button>
                    )}

                    {turn.sources && turn.sources.length > 0 && (
                      <div className="pt-3 border-t border-white/[0.1] space-y-2">
                        <p className="text-[11px] font-medium text-[#FFF3E6]/55">
                          Referenced public sources
                        </p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                          {turn.sources.map((s) => (
                            <a
                              key={s.url}
                              href={s.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-[#E5BC4F] hover:underline"
                            >
                              <span className="truncate max-w-[240px]">{s.title}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl border border-[#D4A017]/25 bg-white/[0.04] max-w-sm">
              <Loader2 className="w-4 h-4 animate-spin text-[#D4A017] shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#FFF3E6]">Preparing your answer...</p>
                <p className="text-[11px] text-[#FFF3E6]/55 truncate">
                  Checking sources for {activeModeObj.label.toLowerCase()} mode
                </p>
              </div>
            </div>
          )}
          <div ref={streamEndRef} />
        </div>

        {/* Floating Glass Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAdvisor(question);
          }}
          className="pt-4 border-t border-white/[0.1] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 text-xs text-[#FFF3E6]/75 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="accent-[#1FA34A] w-4 h-4 rounded"
              />
              Include my savings rate &amp; monthly cash-flow summary for tailored examples
            </label>
            <span className="text-[11px] font-mono-num text-[#FFF3E6]/45">
              {question.length}/1500
            </span>
          </div>

          <div
            className="flex items-end gap-2.5 p-2 rounded-2xl border border-white/15 bg-white/[0.04] focus-within:border-[#D4A017]/65 transition-colors"
            style={{ backdropFilter: 'blur(10px)' }}
          >
            <textarea
              ref={textareaRef}
              rows={1}
              maxLength={1500}
              value={question}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask about Treasury bills, SACCOs, MMFs, ETFs, compounding, or risk..."
              className="flex-1 min-h-[44px] max-h-[136px] px-3 py-2.5 bg-transparent text-sm text-[#FFF3E6] placeholder:text-[#FFF3E6]/45 resize-none focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="min-h-[44px] px-5 rounded-xl gold-cta text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 shrink-0 transition-transform active:scale-[0.98]"
            >
              <Send className="w-4 h-4" />
              <span>Ask</span>
            </button>
          </div>

          <p className="text-[11px] text-[#FFF3E6]/50 text-center">
            Exact compound math lives in the G.O.A.T Calculator · No API keys ever touch your device.
          </p>
        </form>
      </section>
    </div>
  );
}
