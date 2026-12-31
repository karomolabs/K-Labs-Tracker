import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useWealth } from '../context/WealthContext';
import { Card, ModalSheet, PageHeading } from '../components/ui/Primitives';
import { HelpTooltip } from '../components/HelpTooltip';
import { apiUrl } from '../lib/runtime';
import type { MarketAlert, MarketWatchItem, NewsArticle } from '../types/finance';

interface MarketStatus {
  aiAdvisorConfigured: boolean;
  livePriceFeedConfigured: boolean;
  newsArticlesCached?: number;
  newsLastRefreshAt?: string | null;
  checkedAt: string;
}

interface NewsSourceHealth {
  id: string;
  name: string;
  region: 'kenya' | 'global';
  lastCheckedAt: string | null;
  ok: boolean;
  itemCount: number;
  error?: string;
}

interface ResearchResult {
  text: string;
  sources: { title: string; url: string }[];
  fetchedAt: string;
  mode: 'grounded' | 'cached' | 'unavailable';
}

interface QuoteResult {
  configured: boolean;
  mode: string;
  symbol?: string;
  price?: number;
  change?: number;
  changePercent?: string;
  latestTradingDay?: string;
  provider?: string;
  message?: string;
  error?: string;
}

const NEWS_CATEGORIES = [
  'All',
  'Kenya',
  'NSE',
  'Stocks',
  'Bonds',
  'SACCOs',
  'Money Market Funds',
  'Banking',
  'Economy',
  'Global Markets',
  'Financial Crises',
  'Business and Investment',
];

const CLASS_LABELS: Record<NewsArticle['classification'], { label: string; cls: string }> = {
  confirmed_fact: {
    label: 'Confirmed / Official',
    cls: 'bg-[#0B6B3A]/30 border-[#1FA34A]/50 text-[#1FA34A]',
  },
  reported: {
    label: 'Reported',
    cls: 'bg-white/[0.06] border-white/15 text-[#FFF3E6]/80',
  },
  analyst_opinion: {
    label: 'Analyst Opinion',
    cls: 'bg-[#D4A017]/15 border-[#D4A017]/40 text-[#E5BC4F]',
  },
  speculation: {
    label: 'Speculation / Unconfirmed',
    cls: 'bg-rose-500/15 border-rose-400/40 text-rose-300',
  },
};

interface Props {
  onLearnEvent?: (topic: string) => void;
}

export function MarketIntelligenceView({ onLearnEvent }: Props) {
  const {
    state,
    addWatchItem,
    deleteWatchItem,
    addMarketAlert,
    toggleMarketAlert,
    deleteMarketAlert,
  } = useWealth();

  const [region, setRegion] = useState<'all' | 'kenya' | 'global'>('all');
  const [category, setCategory] = useState('All');
  const [newsQuery, setNewsQuery] = useState('');
  const [status, setStatus] = useState<MarketStatus | null>(null);

  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [sources, setSources] = useState<NewsSourceHealth[]>([]);
  const [newsMode, setNewsMode] = useState<'live' | 'cached' | 'unavailable'>('cached');
  const [lastRefreshAt, setLastRefreshAt] = useState<string | null>(null);
  const [refreshNote, setRefreshNote] = useState('');
  const [loadingNews, setLoadingNews] = useState(true);
  const [refreshingNews, setRefreshingNews] = useState(false);
  const [showSources, setShowSources] = useState(false);
  const [newsError, setNewsError] = useState('');

  // AI Explain modal for any news article
  const [explainArticle, setExplainArticle] = useState<NewsArticle | null>(null);
  const [explainText, setExplainText] = useState('');
  const [explainError, setExplainError] = useState('');
  const [explainLoading, setExplainLoading] = useState(false);

  // Briefings & Quotes (preserved)
  const [briefRegion, setBriefRegion] = useState<'kenya' | 'global'>('kenya');
  const [topic, setTopic] = useState('');
  const [briefing, setBriefing] = useState<ResearchResult | null>(null);
  const [briefError, setBriefError] = useState('');
  const [loadingBrief, setLoadingBrief] = useState(false);

  const [quoteSymbol, setQuoteSymbol] = useState('AAPL');
  const [quoteResult, setQuoteResult] = useState<QuoteResult | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  const [wSym, setWSym] = useState('');
  const [wName, setWName] = useState('');
  const [wClass, setWClass] = useState<MarketWatchItem['assetClass']>('stock');

  const [alSym, setAlSym] = useState('');
  const [alCond, setAlCond] = useState<MarketAlert['condition']>('news');
  const [alNote, setAlNote] = useState('');

  const loadNews = async (reg = region, cat = category, q = newsQuery) => {
    setLoadingNews(true);
    setNewsError('');
    try {
      const params = new URLSearchParams({
        region: reg,
        category: cat,
        q: q.trim(),
        limit: '36',
      });
      const r = await fetch(apiUrl(`/api/news?${params.toString()}`));
      if (!r.ok) throw new Error('Unable to reach news service');
      const d = (await r.json()) as {
        articles: NewsArticle[];
        sources: NewsSourceHealth[];
        lastRefreshAt: string | null;
        mode: 'live' | 'cached' | 'unavailable';
        refreshNote?: string;
      };
      setArticles(d.articles || []);
      setSources(d.sources || []);
      setLastRefreshAt(d.lastRefreshAt || null);
      setNewsMode(d.mode || 'unavailable');
      setRefreshNote(d.refreshNote || '');
    } catch {
      setNewsError('Offline or news service unreachable. Cached updates resume automatically when online.');
      setNewsMode('unavailable');
    } finally {
      setLoadingNews(false);
    }
  };

  useEffect(() => {
    fetch(apiUrl('/api/markets/status'))
      .then((r) => r.json())
      .then((d: MarketStatus) => setStatus(d))
      .catch(() => setStatus(null));
  }, []);

  useEffect(() => {
    loadNews(region, category, newsQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [region, category]);

  const handleManualRefresh = async () => {
    setRefreshingNews(true);
    setNewsError('');
    try {
      const r = await fetch(apiUrl('/api/news/refresh'), { method: 'POST' });
      const d = await r.json();
      if (!r.ok) {
        setNewsError(d?.message || 'Could not reach news providers right now.');
      }
      await loadNews(region, category, newsQuery);
    } catch {
      setNewsError('Network unavailable — cannot refresh approved news sources while offline.');
    } finally {
      setRefreshingNews(false);
    }
  };

  const handleToggleWithdraw = async (art: NewsArticle) => {
    const nextStatus = art.status === 'withdrawn' ? 'approved' : 'withdrawn';
    try {
      const r = await fetch(apiUrl('/api/news/admin/status'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: art.id, status: nextStatus }),
      });
      if (r.ok) {
        setArticles((prev) => prev.filter((a) => a.id !== art.id));
      }
    } catch {
      // Ignore network failure gracefully
    }
  };

  const handleExplainArticle = async (art: NewsArticle) => {
    setExplainArticle(art);
    setExplainText('');
    setExplainError('');
    setExplainLoading(true);
    try {
      const r = await fetch(apiUrl('/api/news/explain'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: art.title,
          publisher: art.publisher,
          summary: art.summary,
          level: state.learningLevel,
        }),
      });
      const d = await r.json();
      if (!r.ok) {
        setExplainError(d?.error || 'Could not generate explanation right now.');
      } else {
        setExplainText(d.text || '');
      }
    } catch {
      setExplainError('You appear to be offline. Connect to the internet for AI news explanations.');
    } finally {
      setExplainLoading(false);
    }
  };

  const fetchBriefing = async (targetRegion = briefRegion) => {
    setLoadingBrief(true);
    setBriefError('');
    try {
      const res = await fetch(apiUrl('/api/markets/research'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region: targetRegion, topic: topic.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBriefError(data?.error || 'Could not load grounded market briefing.');
        setBriefing(null);
      } else {
        setBriefing(data as ResearchResult);
      }
    } catch {
      setBriefError('Network error loading market briefing.');
      setBriefing(null);
    } finally {
      setLoadingBrief(false);
    }
  };

  const fetchQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteSymbol.trim()) return;
    setLoadingQuote(true);
    setQuoteResult(null);
    try {
      const res = await fetch(apiUrl(`/api/markets/quote?symbol=${encodeURIComponent(quoteSymbol.trim())}`));
      const data = (await res.json()) as QuoteResult;
      setQuoteResult(data);
    } catch {
      setQuoteResult({ configured: false, mode: 'unavailable', message: 'Network error checking quote feed.' });
    } finally {
      setLoadingQuote(false);
    }
  };

  const handleAddWatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wSym.trim()) return;
    addWatchItem({
      symbol: wSym.trim().toUpperCase(),
      name: wName.trim() || wSym.trim().toUpperCase(),
      market: briefRegion,
      assetClass: wClass,
    });
    setWSym('');
    setWName('');
  };

  const handleAddAlert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alSym.trim() || !alNote.trim()) return;
    addMarketAlert({
      symbol: alSym.trim().toUpperCase(),
      condition: alCond,
      targetNote: alNote.trim(),
      active: true,
    });
    setAlSym('');
    setAlNote('');
  };

  const filteredArticles = useMemo(() => {
    const q = newsQuery.trim().toLowerCase();
    if (!q) return articles;
    return articles.filter((a) =>
      `${a.title} ${a.publisher} ${a.summary} ${a.categories.join(' ')}`.toLowerCase().includes(q),
    );
  }, [articles, newsQuery]);

  const healthySourcesCount = sources.filter((s) => s.ok).length;

  return (
    <div className="space-y-6 klabs-fade-in">
      <PageHeading
        kicker="KENYA FIRST · GLOBAL MARKETS"
        title="Market"
        emphasis="Intelligence"
        subtitle="Approved, source-linked financial news covering NSE, CBK, Treasury bills & bonds, SACCOs, MMFs, banking, and major global markets."
        action={
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshingNews}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {refreshingNews ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
            Refresh Sources
          </button>
        }
      />

      {/* Transparent Feed Status & Honesty Banner */}
      <Card accent={newsMode === 'live' ? 'emerald' : 'gold'} className="py-3.5 px-4 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2.5">
            {newsMode === 'live' ? (
              <CheckCircle2 className="w-4 h-4 text-[#1FA34A] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[#D4A017] shrink-0 mt-0.5" />
            )}
            <div className="text-xs text-[#FFF3E6]/80 leading-relaxed">
              <strong className="text-[#FFF3E6]">News Status:</strong>{' '}
              <span className={newsMode === 'live' ? 'text-[#1FA34A] font-semibold' : 'text-[#E5BC4F] font-semibold'}>
                {newsMode === 'live'
                  ? 'LIVE PUBLIC FEEDS'
                  : newsMode === 'cached'
                  ? 'CACHED'
                  : 'UNAVAILABLE'}
              </span>
              {lastRefreshAt && (
                <span className="ml-2 font-mono-num text-[#FFF3E6]/55">
                  Last checked {new Date(lastRefreshAt).toLocaleString()}
                </span>
              )}
              {' · '}
              <span>
                {healthySourcesCount}/{sources.length || 8} approved feeds reachable
              </span>
              {' · '}
              <span>
                Ticker prices:{' '}
                {status?.livePriceFeedConfigured ? 'Delayed licensed feed active' : 'Unavailable (no licensed API key)'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowSources((v) => !v)}
            className="text-[11px] text-[#E5BC4F] hover:underline shrink-0 cursor-pointer text-left sm:text-right"
          >
            {showSources ? 'Hide sources' : 'View source checks'}
          </button>
        </div>

        {refreshNote && (
          <p className="text-[11px] text-[#FFF3E6]/50">{refreshNote}</p>
        )}

        {showSources && sources.length > 0 && (
          <div className="pt-2.5 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {sources.map((s) => (
              <div key={s.id} className="p-2 rounded-lg bg-[#050505] border border-white/[0.07] text-[11px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-medium text-[#FFF3E6] truncate">{s.name}</span>
                  <span className={s.ok ? 'text-[#1FA34A]' : 'text-rose-400'}>
                    {s.ok ? `${s.itemCount} items` : 'Err'}
                  </span>
                </div>
                <p className="text-[10px] text-[#FFF3E6]/45 mt-0.5 capitalize">
                  {s.region} · {s.lastCheckedAt ? new Date(s.lastCheckedAt).toLocaleTimeString() : 'Not checked'}
                </p>
                {s.error && <p className="text-[10px] text-rose-300 truncate">{s.error}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Live News Controls: Region Switcher + Search + 11 Category Chips */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl p-1 bg-[#0C0F0D] border border-white/10 self-start">
            {(
              [
                ['all', 'Kenya First (All)'],
                ['kenya', 'Kenya'],
                ['global', 'Global'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRegion(id)}
                className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  region === id ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:max-w-sm">
            <Search className="w-4 h-4 text-[#FFF3E6]/40 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={newsQuery}
              onChange={(e) => setNewsQuery(e.target.value)}
              placeholder="Search headline, CBK, Safaricom, gold..."
              aria-label="Search financial news"
              className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#0C0F0D] border border-white/15 text-xs text-[#FFF3E6]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="group" aria-label="News category filters">
          {NEWS_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[32px] px-3 rounded-lg text-[11px] font-medium border cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[#D4A017]/20 border-[#D4A017]/60 text-[#E5BC4F]'
                  : 'bg-[#0C0F0D] border-white/10 text-[#FFF3E6]/65 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* News Feed Grid */}
      {newsError && (
        <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/35 text-xs text-rose-200">
          {newsError}
        </div>
      )}

      {loadingNews ? (
        <Card className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[#FFF3E6]/60">
          <Loader2 className="w-5 h-5 animate-spin text-[#D4A017]" />
          Loading approved Kenyan and global financial feeds...
        </Card>
      ) : filteredArticles.length === 0 ? (
        <Card className="py-10 text-center space-y-2">
          <Newspaper className="w-6 h-6 text-[#D4A017] mx-auto" />
          <p className="font-display text-xl text-[#FFF3E6]">No matching verified articles</p>
          <p className="text-xs text-[#FFF3E6]/60 max-w-md mx-auto">
            Try switching to &ldquo;All&rdquo; categories or clearing your search. When offline, no fabricated headlines are shown.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredArticles.map((art) => {
            const clsInfo = CLASS_LABELS[art.classification] || CLASS_LABELS.reported;
            return (
              <Card key={art.id} className="klabs-card-hover flex flex-col justify-between gap-3.5">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                          art.region === 'kenya'
                            ? 'bg-[#0B6B3A]/25 border-[#1FA34A]/45 text-[#1FA34A]'
                            : 'bg-white/[0.05] border-white/15 text-[#FFF3E6]/75'
                        }`}
                      >
                        {art.region === 'kenya' ? 'Kenya' : 'Global'}
                      </span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${clsInfo.cls}`}>
                        {clsInfo.label}
                      </span>
                      {art.possibleConflict && (
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded border bg-amber-500/15 border-amber-400/45 text-amber-300">
                          Conflicting Reports
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleWithdraw(art)}
                      title="Withdraw article from view (QC review)"
                      className="text-[10px] text-[#FFF3E6]/35 hover:text-rose-400 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div>
                    <h3 className="font-display text-xl font-semibold text-[#FFF3E6] leading-snug">
                      {art.title}
                    </h3>
                    <p className="text-[11px] text-[#FFF3E6]/55 mt-1">
                      <strong className="text-[#E5BC4F]">{art.publisher}</strong> ·{' '}
                      {new Date(art.publishedAt).toLocaleString()}
                    </p>
                  </div>

                  <p className="text-xs text-[#FFF3E6]/80 leading-relaxed">{art.summary}</p>

                  <div className="p-3 rounded-xl bg-[#050505] border border-white/[0.07] space-y-1.5 text-[11px] leading-relaxed">
                    <p className="text-[#FFF3E6]/80">
                      <strong className="text-[#1FA34A]">Why it matters:</strong> {art.whyItMatters}
                    </p>
                    <p className="text-[#FFF3E6]/75">
                      <strong className="text-[#E5BC4F]">Possible implications:</strong> {art.investorImplications}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {art.categories.slice(0, 4).map((c) => (
                      <span
                        key={c}
                        className="text-[10px] text-[#FFF3E6]/55 bg-white/[0.04] px-2 py-0.5 rounded"
                      >
                        #{c}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.07]">
                  <a
                    href={art.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[36px] px-3 rounded-xl border border-[#D4A017]/40 text-xs font-medium text-[#E5BC4F] hover:bg-[#D4A017]/10 inline-flex items-center gap-1.5"
                  >
                    Open Source <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => handleExplainArticle(art)}
                    className="min-h-[36px] px-3 rounded-xl bg-[#0B6B3A]/35 border border-[#1FA34A]/45 text-xs font-medium text-[#FFF3E6] hover:bg-[#0B6B3A]/55 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#1FA34A]" /> Explain Simply (AI)
                  </button>
                  {onLearnEvent && (
                    <button
                      type="button"
                      onClick={() => onLearnEvent(art.title)}
                      className="min-h-[36px] px-3 rounded-xl border border-white/12 text-xs text-[#FFF3E6]/80 hover:text-white hover:bg-white/[0.05] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#D4A017]" /> Learn This Event
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Grounded Research Briefing (preserved) */}
      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              On-Demand Grounded Research Briefing <HelpTooltip termId="treasury_bill" />
            </h2>
            <p className="text-xs text-[#FFF3E6]/55">
              Optional AI web-grounded topic summary (requires live server search quota).
            </p>
          </div>
          <div className="inline-flex rounded-xl p-1 bg-[#050505] border border-white/10">
            {(['kenya', 'global'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setBriefRegion(r)}
                className={`min-h-[32px] px-3 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  briefRegion === r ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder={
              briefRegion === 'kenya'
                ? 'Topic (e.g., CBK rate, 91-day T-bill)'
                : 'Topic (e.g., S&P 500, gold, USD/KES)'
            }
            className="w-full sm:flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]"
          />
          <button
            type="button"
            onClick={() => fetchBriefing(briefRegion)}
            disabled={loadingBrief}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            {loadingBrief ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
            Load Briefing
          </button>
        </div>

        {briefError && (
          <div className="p-3 rounded-xl bg-amber-950/25 border border-amber-400/35 text-xs text-amber-200">
            {briefError}
          </div>
        )}
        {briefing && (
          <div className="space-y-3 pt-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1FA34A]">
              {briefing.mode} · {new Date(briefing.fetchedAt).toLocaleString()}
            </p>
            <p className="text-sm text-[#FFF3E6]/88 whitespace-pre-wrap leading-relaxed">
              {briefing.text}
            </p>
            {briefing.sources.length > 0 && (
              <div className="pt-2 border-t border-white/[0.08] flex flex-wrap gap-2">
                {briefing.sources.map((s) => (
                  <a
                    key={s.url}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-[#E5BC4F] hover:underline bg-[#D4A017]/10 px-2.5 py-1 rounded-lg border border-[#D4A017]/25"
                  >
                    <span className="truncate max-w-[200px]">{s.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Live Quote Lookup (Honest Proxy) */}
      <Card className="space-y-3">
        <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Ticker Quote Lookup</h2>
        <form onSubmit={fetchQuote} className="flex flex-col sm:flex-row gap-2">
          <input
            value={quoteSymbol}
            onChange={(e) => setQuoteSymbol(e.target.value.toUpperCase())}
            placeholder="Symbol (e.g., AAPL, VOO, MSFT)"
            className="w-full sm:flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
          />
          <button
            type="submit"
            disabled={loadingQuote}
            className="min-h-[42px] px-4 rounded-xl emerald-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <Search className="w-3.5 h-3.5" /> Check Quote
          </button>
        </form>
        {quoteResult && (
          <div className={`p-3.5 rounded-xl border text-xs ${quoteResult.price ? 'bg-[#0B6B3A]/20 border-[#1FA34A]/40' : 'bg-white/[0.03] border-white/10 text-[#FFF3E6]/75'}`}>
            {quoteResult.price !== undefined ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-[#FFF3E6] text-sm">{quoteResult.symbol} · {quoteResult.provider}</p>
                  <p className="text-[11px] text-[#FFF3E6]/55">Delayed quote · Trading day: {quoteResult.latestTradingDay}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">{quoteResult.price.toFixed(2)}</p>
                  <p className={`font-mono-num ${Number(quoteResult.change || 0) >= 0 ? 'text-[#1FA34A]' : 'text-rose-400'}`}>
                    {quoteResult.change} ({quoteResult.changePercent})
                  </p>
                </div>
              </div>
            ) : (
              <p>{quoteResult.message || quoteResult.error || 'Quote unavailable.'}</p>
            )}
          </div>
        )}
      </Card>

      {/* Watchlist & Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">Personal Watchlist</h3>
          <form onSubmit={handleAddWatch} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input required placeholder="Symbol" value={wSym} onChange={(e) => setWSym(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
            <input placeholder="Name" value={wName} onChange={(e) => setWName(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
            <select value={wClass} onChange={(e) => setWClass(e.target.value as MarketWatchItem['assetClass'])} className="min-h-[42px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]">
              <option value="stock">Stock</option>
              <option value="etf">ETF</option>
              <option value="tbill">T-Bill</option>
              <option value="tbond">T-Bond</option>
              <option value="mmf">MMF</option>
              <option value="commodity">Commodity</option>
              <option value="fx">FX</option>
            </select>
            <button type="submit" className="sm:col-span-3 min-h-[42px] rounded-xl border border-[#D4A017]/40 text-xs font-semibold text-[#E5BC4F] hover:bg-[#D4A017]/10 cursor-pointer flex items-center justify-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add to Watchlist
            </button>
          </form>
          <div className="space-y-2">
            {state.watchlist.length === 0 ? (
              <p className="text-xs text-[#FFF3E6]/50">No symbols saved yet.</p>
            ) : (
              state.watchlist.map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs">
                  <div className="min-w-0">
                    <span className="font-mono-num font-semibold text-[#FFF3E6]">{w.symbol}</span>
                    <span className="text-[#FFF3E6]/60 ml-2">{w.name}</span>
                    <span className="text-[10px] text-[#D4A017] ml-2 uppercase">{w.market} · {w.assetClass}</span>
                  </div>
                  <button type="button" aria-label={`Remove ${w.symbol} from watchlist`} onClick={() => deleteWatchItem(w.id)} className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center shrink-0 text-[#FFF3E6]/45 hover:text-rose-400 hover:bg-white/[0.05] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#D4A017]" /> Market Alert Notes
          </h3>
          <form onSubmit={handleAddAlert} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input required placeholder="Symbol" value={alSym} onChange={(e) => setAlSym(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
            <select value={alCond} onChange={(e) => setAlCond(e.target.value as MarketAlert['condition'])} className="min-h-[42px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]">
              <option value="news">News Watch</option>
              <option value="above">Price Above</option>
              <option value="below">Price Below</option>
            </select>
            <input required placeholder="Target / Note" value={alNote} onChange={(e) => setAlNote(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
            <button type="submit" className="sm:col-span-3 min-h-[42px] rounded-xl border border-[#1FA34A]/40 text-xs font-semibold text-[#1FA34A] hover:bg-[#0B6B3A]/20 cursor-pointer">
              Save Alert Reminder
            </button>
          </form>
          <p className="text-[11px] text-[#FFF3E6]/45">
            Local alert reminders only — automated background price push notifications require a licensed market feed.
          </p>
          <div className="space-y-2">
            {state.marketAlerts.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-xs">
                <button type="button" onClick={() => toggleMarketAlert(a.id)} className="text-left cursor-pointer min-w-0 flex-1 py-1">
                  <span className={`font-semibold ${a.active ? 'text-[#E5BC4F]' : 'text-[#FFF3E6]/40 line-through'}`}>
                    {a.symbol} ({a.condition})
                  </span>
                  <span className="text-[#FFF3E6]/65 ml-2 break-words">{a.targetNote}</span>
                </button>
                <button type="button" aria-label={`Delete alert for ${a.symbol}`} onClick={() => deleteMarketAlert(a.id)} className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center shrink-0 text-[#FFF3E6]/45 hover:text-rose-400 hover:bg-white/[0.05] cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* AI Plain-English News Explainer Modal */}
      <ModalSheet
        open={Boolean(explainArticle)}
        title="Plain-English Breakdown"
        subtitle={
          explainArticle
            ? `${explainArticle.publisher} · Adapted to ${state.learningLevel} level`
            : undefined
        }
        onClose={() => setExplainArticle(null)}
        maxWidth="max-w-lg"
      >
        {explainArticle && (
          <div className="space-y-3.5">
            <p className="text-sm font-semibold text-[#FFF3E6] leading-snug">
              {explainArticle.title}
            </p>
            {explainLoading && (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#FFF3E6]/65">
                <Loader2 className="w-4 h-4 animate-spin text-[#D4A017]" />
                Preparing simple explanation...
              </div>
            )}
            {explainError && (
              <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/35 text-xs text-rose-200">
                {explainError}
              </div>
            )}
            {explainText && (
              <div className="p-3.5 rounded-xl bg-[#050505] border border-white/10 text-xs text-[#FFF3E6]/88 whitespace-pre-wrap leading-relaxed">
                {explainText}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.08]">
              <a
                href={explainArticle.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3.5 rounded-xl border border-[#D4A017]/40 text-xs font-medium text-[#E5BC4F] inline-flex items-center gap-1.5"
              >
                Read Full Original <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {onLearnEvent && (
                <button
                  type="button"
                  onClick={() => {
                    const t = explainArticle.title;
                    setExplainArticle(null);
                    onLearnEvent(t);
                  }}
                  className="min-h-[38px] px-3.5 rounded-xl emerald-cta text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" /> Open in Event Classroom
                </button>
              )}
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
