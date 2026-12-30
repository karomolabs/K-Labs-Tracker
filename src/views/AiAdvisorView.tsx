import React, { useState } from 'react';
import { ExternalLink, Loader2, Send, ShieldAlert, Sparkles } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { Card, PageHeading } from '../components/ui/Primitives';

interface CitationSource {
  title: string;
  url: string;
}

interface AdvisorTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  sources?: CitationSource[];
  fetchedAt?: string;
  grounded?: boolean;
  notice?: string;
  error?: boolean;
}

const QUICK_PROMPTS = [
  'Compare Kenyan 91-day T-Bills vs Money Market Funds including withholding tax and liquidity.',
  'How do SACCO dividends work in Kenya and what risks should members check?',
  'Explain diversification across stocks, ETFs, bonds, and real estate for a beginner.',
  'What is the difference between projected returns and guaranteed returns?',
];

export function AiAdvisorView() {
  const { metrics, reportingCurrency } = useFinance();
  const { state: wealthState } = useWealth();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [includeContext, setIncludeContext] = useState(false);
  const [aiMode, setAiMode] = useState<'education' | 'research' | 'analysis' | 'teaching' | 'protection'>('education');
  const [learnerLevel, setLearnerLevel] = useState<'rookie' | 'beginner' | 'intermediate' | 'advanced' | 'professional' | 'architect'>(wealthState.learningLevel);
  const [turns, setTurns] = useState<AdvisorTurn[]>([]);

  const askAdvisor = async (promptText: string) => {
    const q = promptText.trim();
    if (!q || loading) return;

    const userMsg: AdvisorTurn = { id: `u_${Date.now()}`, role: 'user', text: q };
    setTurns((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);

    const contextSummary = includeContext
      ? `Reporting currency: ${reportingCurrency}. Savings rate: ${metrics.savingsRatePct.toFixed(1)}%. Monthly income approx ${Math.round(metrics.monthlyIncome)} ${reportingCurrency}, monthly expenses approx ${Math.round(metrics.monthlyExpenses)} ${reportingCurrency}.`
      : '';

    try {
      const res = await fetch('/api/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, contextSummary, mode: aiMode, level: learnerLevel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTurns((prev) => [
          ...prev,
          {
            id: `e_${Date.now()}`,
            role: 'assistant',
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
          text: 'Network error contacting the server research endpoint. Please check your connection and retry.',
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="EDUCATIONAL RESEARCH"
        title="AI Investment"
        emphasis="Advisor"
        subtitle="Ask plain-English questions about savings, Treasury bills, bonds, SACCOs, MMFs, stocks, ETFs, global markets, real estate, and risks."
      />

      <Card accent="gold" className="py-3.5 px-4 flex items-start gap-3">
        <ShieldAlert className="w-4 h-4 text-[#D4A017] shrink-0 mt-0.5" />
        <p className="text-xs text-[#FFF3E6]/75 leading-relaxed">
          Educational information only — <strong className="text-[#FFF3E6]">not regulated personalised investment advice</strong>. Never guarantees returns, never invents live market prices, and cannot execute trades or move money. Exact math lives in the G.O.A.T Calculator.
        </p>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="text-xs text-[#FFF3E6]/70">
          Capability Mode
          <select
            value={aiMode}
            onChange={(e) => setAiMode(e.target.value as typeof aiMode)}
            className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#0C0F0D] border border-white/15 text-xs text-[#FFF3E6]"
          >
            <option value="education">1. Foundational Financial Education</option>
            <option value="research">2. Financial Research</option>
            <option value="analysis">3. Investment Analysis</option>
            <option value="teaching">4. Interactive Teaching &amp; Exercises</option>
            <option value="protection">5. Wealth Protection Education</option>
          </select>
        </label>
        <label className="text-xs text-[#FFF3E6]/70">
          Your Experience Level (Zero Judgment)
          <select
            value={learnerLevel}
            onChange={(e) => setLearnerLevel(e.target.value as typeof learnerLevel)}
            className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#0C0F0D] border border-white/15 text-xs text-[#FFF3E6]"
          >
            <option value="rookie">Level 1 — Rookie (Start from KSh 10)</option>
            <option value="beginner">Level 2 — Beginner Investor</option>
            <option value="intermediate">Level 3 — Intermediate Investor</option>
            <option value="advanced">Level 4 — Advanced Investor</option>
            <option value="professional">Level 5 — Professional Concepts</option>
            <option value="architect">Level 6 — Wealth Architect</option>
          </select>
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            type="button"
            onClick={() => askAdvisor(qp)}
            disabled={loading}
            className="text-left text-xs px-3 py-2 rounded-xl bg-[#0C0F0D] border border-white/10 text-[#FFF3E6]/80 hover:border-[#D4A017]/50 hover:text-white cursor-pointer disabled:opacity-50"
          >
            {qp}
          </button>
        ))}
      </div>

      <Card className="space-y-4 min-h-[340px] flex flex-col justify-between">
        <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1">
          {turns.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-[#D4A017] mx-auto" />
              <p className="font-display text-xl text-[#FFF3E6]">Ask a financial research question</p>
              <p className="text-xs text-[#FFF3E6]/55 max-w-md mx-auto">
                Powered server-side with web-grounded sources and timestamps when configured. No API keys ever touch your browser.
              </p>
            </div>
          ) : (
            turns.map((turn) => (
              <div
                key={turn.id}
                className={`rounded-2xl p-4 text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-[#0B6B3A]/25 border border-[#1FA34A]/35 ml-6 text-[#FFF3E6]'
                    : turn.error
                    ? 'bg-rose-950/30 border border-rose-500/40 mr-6 text-rose-200'
                    : 'bg-white/[0.03] border border-white/[0.09] mr-6 text-[#FFF3E6]/90'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4A017]">
                    {turn.role === 'user' ? 'You' : turn.error ? 'Service Notice' : 'Research Assistant'}
                  </span>
                  {turn.fetchedAt && (
                    <span className="text-[10px] text-[#FFF3E6]/45 font-mono-num">
                      {turn.grounded ? 'Grounded · ' : 'Educational Mode · '}
                      {new Date(turn.fetchedAt).toLocaleString()}
                    </span>
                  )}
                </div>
                {turn.notice && (
                  <p className="mb-2.5 text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/25 rounded-lg px-2.5 py-1.5">
                    {turn.notice}
                  </p>
                )}
                <p className="whitespace-pre-wrap">{turn.text}</p>
                {turn.sources && turn.sources.length > 0 && (
                  <div className="mt-3 pt-2.5 border-t border-white/[0.08] space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#FFF3E6]/50">Sources</p>
                    <div className="flex flex-wrap gap-2">
                      {turn.sources.map((s) => (
                        <a
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[#E5BC4F] hover:underline bg-[#D4A017]/10 px-2 py-1 rounded-lg border border-[#D4A017]/25"
                        >
                          <span className="truncate max-w-[200px]">{s.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-[#FFF3E6]/65 px-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D4A017]" />
              Researching grounded sources...
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            askAdvisor(question);
          }}
          className="pt-3 border-t border-white/[0.08] space-y-2.5"
        >
          <label className="inline-flex items-center gap-2 text-xs text-[#FFF3E6]/65 cursor-pointer">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="accent-[#1FA34A]"
            />
            Include summarized ratios (savings %, monthly cash flow) for tailored education
          </label>
          <div className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask about Treasury bills, SACCOs, MMFs, ETFs, risks..."
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6] placeholder:text-[#FFF3E6]/35"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="min-h-[44px] px-5 rounded-xl gold-cta text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" /> Ask
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
