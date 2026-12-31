import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// ── Simple in-memory rate limiter & cache (server-side only) ──
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQ = 24;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return next();
  }
  if (bucket.count >= RATE_MAX_REQ) {
    return res.status(429).json({
      error: 'Too many requests. Please wait a minute before trying again.',
    });
  }
  bucket.count += 1;
  return next();
}

interface CitationSource {
  title: string;
  url: string;
}

interface ResearchCacheEntry {
  text: string;
  sources: CitationSource[];
  fetchedAt: string;
  expiresAt: number;
}

const MARKET_CACHE_TTL_MS = 10 * 60_000; // 10 minutes
const marketCache = new Map<string, ResearchCacheEntry>();

// ── Live Financial News & Automated Refresh Store (approved public RSS sources) ──
interface NewsSourceConfig {
  id: string;
  name: string;
  url: string;
  region: 'kenya' | 'global';
  defaultPublisher: string;
}

interface NewsArticleServer {
  id: string;
  title: string;
  publisher: string;
  sourceFeed: string;
  url: string;
  publishedAt: string;
  region: 'kenya' | 'global';
  categories: string[];
  summary: string;
  whyItMatters: string;
  investorImplications: string;
  classification: 'confirmed_fact' | 'reported' | 'analyst_opinion' | 'speculation';
  possibleConflict: boolean;
  status: 'approved' | 'withdrawn';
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

const APPROVED_NEWS_SOURCES: NewsSourceConfig[] = [
  {
    id: 'gnews_ke',
    name: 'Google News Kenya Finance',
    url: 'https://news.google.com/rss/search?q=Kenya+NSE+OR+CBK+OR+SACCO+OR+%22Treasury+bills%22+OR+%22money+market+fund%22+OR+dividend&hl=en-KE&gl=KE&ceid=KE:en',
    region: 'kenya',
    defaultPublisher: 'Kenya Market Press',
  },
  {
    id: 'capital_fm',
    name: 'Capital FM Business',
    url: 'https://www.capitalfm.co.ke/business/feed/',
    region: 'kenya',
    defaultPublisher: 'Capital FM Business',
  },
  {
    id: 'kbc_biz',
    name: 'KBC Business',
    url: 'https://www.kbc.co.ke/category/business/feed/',
    region: 'kenya',
    defaultPublisher: 'KBC Business',
  },
  {
    id: 'allafrica_ke',
    name: 'AllAfrica Kenya',
    url: 'https://allafrica.com/tools/headlines/rdf/kenya/headlines.rdf',
    region: 'kenya',
    defaultPublisher: 'AllAfrica Kenya',
  },
  {
    id: 'bbc_biz',
    name: 'BBC Business',
    url: 'https://feeds.bbci.co.uk/news/business/rss.xml',
    region: 'global',
    defaultPublisher: 'BBC Business',
  },
  {
    id: 'cnbc_markets',
    name: 'CNBC Markets',
    url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258',
    region: 'global',
    defaultPublisher: 'CNBC',
  },
  {
    id: 'marketwatch',
    name: 'MarketWatch',
    url: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
    region: 'global',
    defaultPublisher: 'MarketWatch',
  },
  {
    id: 'gnews_global',
    name: 'Google News Global Markets',
    url: 'https://news.google.com/rss/search?q=global+stock+markets+OR+central+bank+interest+rates+OR+gold+oil+ETF&hl=en-US&gl=US&ceid=US:en',
    region: 'global',
    defaultPublisher: 'Global Market Press',
  },
];

const NEWS_REFRESH_INTERVAL_MS = 30 * 60_000; // 30 minutes
const newsStore: {
  articles: NewsArticleServer[];
  withdrawnIds: Set<string>;
  sources: NewsSourceHealth[];
  lastRefreshAt: string | null;
  lastRefreshMs: number;
  refreshing: boolean;
} = {
  articles: [],
  withdrawnIds: new Set(),
  sources: APPROVED_NEWS_SOURCES.map((s) => ({
    id: s.id,
    name: s.name,
    region: s.region,
    lastCheckedAt: null,
    ok: false,
    itemCount: 0,
  })),
  lastRefreshAt: null,
  lastRefreshMs: 0,
  refreshing: false,
};

function decodeXmlEntities(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#039;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, n) => String.fromCharCode(Number(n)))
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? decodeXmlEntities(m[1]) : '';
}

function classifyNewsCategories(text: string, region: 'kenya' | 'global'): string[] {
  const t = text.toLowerCase();
  const cats = new Set<string>();
  if (region === 'kenya' || /\b(kenya|nairobi|cbk|nse|sasra|cma|kra|ksh|shilling|safaricom|kcb|equity bank|co-op)\b/.test(t)) {
    cats.add('Kenya');
  }
  if (/\b(nse|nairobi securities exchange|listed|safaricom|eabl|kcb|equity group|coop bank)\b/.test(t)) {
    cats.add('NSE');
  }
  if (/\b(stock|stocks|share|shares|equity|equities|etf|s&p|nasdaq|dow|dividend|earnings|ipo)\b/.test(t)) {
    cats.add('Stocks');
  }
  if (/\b(bond|bonds|treasury|t-bill|t-bills|yield|coupon|auction|fixed income|debt)\b/.test(t)) {
    cats.add('Bonds');
  }
  if (/\b(sacco|saccos|sasra|cooperative)\b/.test(t)) {
    cats.add('SACCOs');
  }
  if (/\b(mmf|money market fund|unit trust|fund manager|cma)\b/.test(t)) {
    cats.add('Money Market Funds');
  }
  if (/\b(bank|banks|banking|lender|lenders|central bank|cbk|fed|ecb|interest rate|cbr|mortgage|loan)\b/.test(t)) {
    cats.add('Banking');
  }
  if (/\b(economy|economic|inflation|gdp|budget|tax|fiscal|currency|forex|shilling|dollar|euro|oil|gold|commodity|commodities)\b/.test(t)) {
    cats.add('Economy');
  }
  if (region === 'global' || /\b(global|world|us |europe|asia|china|fed|wall street|ftse|nikkei|imf|world bank)\b/.test(t)) {
    cats.add('Global Markets');
  }
  if (/\b(crisis|crash|recession|default|collapse|failure|panic|downturn|plunge|scandal|fraud|warning)\b/.test(t)) {
    cats.add('Financial Crises');
  }
  if (/\b(business|company|corporate|msme|sme|startup|investment|investor|revenue|profit|deal|merger|acquisition)\b/.test(t) || cats.size === 0) {
    cats.add('Business and Investment');
  }
  return Array.from(cats);
}

function classifyEpistemic(title: string, summary: string): NewsArticleServer['classification'] {
  const txt = `${title} ${summary}`.toLowerCase();
  if (/\b(rumou?r|unconfirmed|speculat|sources say|allegedly|might crash|could surge)\b/.test(txt)) {
    return 'speculation';
  }
  if (/\b(opinion|column|analysis|commentary|analyst|strategist|forecast|outlook|expects|predict|view:)\b/.test(txt)) {
    return 'analyst_opinion';
  }
  if (/\b(announced|reported|declares|publishes|official|data shows|posts|lifts|holds rate|approves|launches|cbk|nse|treasury)\b/.test(txt)) {
    return 'confirmed_fact';
  }
  return 'reported';
}

function buildContextNotes(categories: string[], region: 'kenya' | 'global'): { whyItMatters: string; investorImplications: string } {
  if (categories.includes('SACCOs')) {
    return {
      whyItMatters: 'SACCO rules and performance affect millions of Kenyan savers, dividend payouts, and member loan access.',
      investorImplications: 'Verify SASRA licensing, separate share capital from withdrawable deposits, and review governance reports before committing funds.',
    };
  }
  if (categories.includes('Bonds')) {
    return {
      whyItMatters: 'Government bond and Treasury bill movements influence borrowing costs, savings yields, and fixed-income returns.',
      investorImplications: 'Compare net-of-tax yields and duration risk. Remember: rising rates tend to push existing fixed-rate bond prices down.',
    };
  }
  if (categories.includes('Money Market Funds')) {
    return {
      whyItMatters: 'MMF developments affect liquid emergency buffers and everyday short-term savers.',
      investorImplications: 'Check net yield after management fees and withholding tax, plus fund manager CMA licensing and withdrawal speed.',
    };
  }
  if (categories.includes('Banking')) {
    return {
      whyItMatters: 'Banking and central bank policy shifts influence loan interest rates, savings returns, and business credit.',
      investorImplications: 'Review both deposit rates and borrowing costs before taking new credit or refinancing loans.',
    };
  }
  if (categories.includes('Financial Crises')) {
    return {
      whyItMatters: 'Market stress and instability test household emergency buffers and reveal hidden leverage risks.',
      investorImplications: 'Stay calm, verify facts from official regulators, protect essential cash, and avoid assuming every downturn is automatically a buying opportunity.',
    };
  }
  if (categories.includes('NSE') || categories.includes('Stocks')) {
    return {
      whyItMatters: 'Company results, dividends, and index shifts shape equity investor returns and pension fund balances.',
      investorImplications: 'Distinguish short-term headlines from long-term fundamentals, diversification, fees, and your personal time horizon.',
    };
  }
  return {
    whyItMatters:
      region === 'kenya'
        ? 'Kenyan economic and business shifts affect household purchasing power, jobs, and local investments.'
        : 'Global macro shifts ripple into currencies (including USD/KES), imports, commodities, and international ETFs.',
    investorImplications: 'Read the original publisher report before reacting and evaluate how any change fits your written financial goals.',
  };
}

function normTitle(t: string): string {
  return t
    .toLowerCase()
    .replace(/ - [^-]{2,45}$/, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'that', 'from', 'into', 'over', 'after', 'amid', 'new', 'says', 'will', 'this', 'more', 'kenya', 'market', 'markets']);
const POS_WORDS = ['surge', 'rally', 'rise', 'rises', 'jump', 'gain', 'growth', 'record', 'boost', 'profit'];
const NEG_WORDS = ['fall', 'falls', 'drop', 'drops', 'plunge', 'slump', 'loss', 'cut', 'warn', 'crisis', 'scandal'];

async function refreshNewsFeed(): Promise<{ ok: boolean; count: number; checkedAt: string }> {
  if (newsStore.refreshing) {
    return { ok: true, count: newsStore.articles.length, checkedAt: newsStore.lastRefreshAt || new Date().toISOString() };
  }
  newsStore.refreshing = true;
  const checkedAt = new Date().toISOString();
  const collected: NewsArticleServer[] = [];
  const nextHealth: NewsSourceHealth[] = [];

  try {
    await Promise.all(
      APPROVED_NEWS_SOURCES.map(async (src) => {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 7000);
        try {
          const resp = await fetch(src.url, {
            signal: ctrl.signal,
            headers: { 'User-Agent': 'KaromoLabsTracker/2.0 (Financial Education Reader)' },
          });
          clearTimeout(timer);
          if (!resp.ok) {
            nextHealth.push({
              id: src.id,
              name: src.name,
              region: src.region,
              lastCheckedAt: checkedAt,
              ok: false,
              itemCount: 0,
              error: `HTTP ${resp.status}`,
            });
            return;
          }
          const xml = await resp.text();
          const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
          let added = 0;
          for (const block of blocks.slice(0, 18)) {
            const rawTitle = extractTag(block, 'title');
            const link = extractTag(block, 'link');
            if (!rawTitle || !link || !/^https?:\/\//i.test(link)) continue;

            const sourceTag = extractTag(block, 'source');
            let publisher = sourceTag || src.defaultPublisher;
            let title = rawTitle;
            if (!sourceTag && src.id.startsWith('gnews_')) {
              const dashIdx = rawTitle.lastIndexOf(' - ');
              if (dashIdx > 18) {
                publisher = rawTitle.slice(dashIdx + 3).trim();
                title = rawTitle.slice(0, dashIdx).trim();
              }
            }

            // Exclude social media posts; only retain reputable news/financial publishers
            if (/\b(facebook|instagram|tiktok|twitter|reddit|youtube|linkedin|whatsapp|telegram|x\.com)\b/i.test(publisher)) {
              continue;
            }
            // Strip non-standard math/bold unicode stylised characters if any slip through
            if (/[\u{1D400}-\u{1D7FF}]/u.test(title)) {
              continue;
            }

            const pubRaw = extractTag(block, 'pubDate');
            const parsedDate = pubRaw ? new Date(pubRaw) : null;
            const publishedAt =
              parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : checkedAt;

            const rawDesc = extractTag(block, 'description');
            const summary =
              rawDesc && rawDesc.length > 25 && !rawDesc.toLowerCase().startsWith(title.toLowerCase().slice(0, 20))
                ? rawDesc.slice(0, 260)
                : `Reported by ${publisher}. Open the original source for the full verified article.`;

            const categories = classifyNewsCategories(`${title} ${summary}`, src.region);
            const classification = classifyEpistemic(title, summary);
            const { whyItMatters, investorImplications } = buildContextNotes(categories, src.region);
            const id = crypto
              .createHash('sha1')
              .update(`${normTitle(title)}|${publisher.toLowerCase()}`)
              .digest('hex')
              .slice(0, 14);

            collected.push({
              id,
              title,
              publisher,
              sourceFeed: src.name,
              url: link,
              publishedAt,
              region: categories.includes('Kenya') ? 'kenya' : src.region,
              categories,
              summary,
              whyItMatters,
              investorImplications,
              classification,
              possibleConflict: false,
              status: newsStore.withdrawnIds.has(id) ? 'withdrawn' : 'approved',
            });
            added += 1;
          }
          nextHealth.push({
            id: src.id,
            name: src.name,
            region: src.region,
            lastCheckedAt: checkedAt,
            ok: true,
            itemCount: added,
          });
        } catch (err) {
          clearTimeout(timer);
          nextHealth.push({
            id: src.id,
            name: src.name,
            region: src.region,
            lastCheckedAt: checkedAt,
            ok: false,
            itemCount: 0,
            error: err instanceof Error ? err.message.slice(0, 80) : 'Fetch failed',
          });
        }
      }),
    );

    // Deduplicate by normalized title & URL
    const seenTitle = new Set<string>();
    const seenUrl = new Set<string>();
    const deduped: NewsArticleServer[] = [];
    collected.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    for (const art of collected) {
      const nt = normTitle(art.title);
      if (seenTitle.has(nt) || seenUrl.has(art.url)) continue;
      seenTitle.add(nt);
      seenUrl.add(art.url);
      deduped.push(art);
    }

    // Simple conflicting-sentiment heuristic across distinct publishers
    const tokenized = deduped.map((a) => {
      const words = normTitle(a.title)
        .split(' ')
        .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
      const set = new Set(words);
      const pos = POS_WORDS.some((w) => set.has(w));
      const neg = NEG_WORDS.some((w) => set.has(w));
      return { art: a, words, pos, neg };
    });
    for (let i = 0; i < Math.min(tokenized.length, 60); i++) {
      for (let j = i + 1; j < Math.min(tokenized.length, 60); j++) {
        const A = tokenized[i];
        const B = tokenized[j];
        if (A.art.publisher === B.art.publisher) continue;
        if ((A.pos && B.neg) || (A.neg && B.pos)) {
          const overlap = A.words.filter((w) => B.words.includes(w)).length;
          if (overlap >= 3) {
            A.art.possibleConflict = true;
            B.art.possibleConflict = true;
          }
        }
      }
    }

    // Only replace store if we got at least one article; preserve cache on total outage
    if (deduped.length > 0) {
      newsStore.articles = deduped.slice(0, 120);
      newsStore.lastRefreshAt = checkedAt;
      newsStore.lastRefreshMs = Date.now();
    }
    newsStore.sources = nextHealth.sort((a, b) => (a.region === b.region ? 0 : a.region === 'kenya' ? -1 : 1));
    return { ok: deduped.length > 0, count: newsStore.articles.length, checkedAt };
  } finally {
    newsStore.refreshing = false;
  }
}

const SEARCH_COOLDOWN_MS = 15 * 60_000; // 15 minutes after a 429 on google_search
let searchCooldownUntil = 0;

function getHttpStatus(err: unknown): number | undefined {
  const e = err as { statusCode?: number; status?: number; data$?: { httpMeta?: { response?: { status?: number } } } };
  return e?.statusCode ?? e?.status ?? e?.data$?.httpMeta?.response?.status;
}

function getCleanErrorMessage(err: unknown): string {
  const e = err as { message?: string; data$?: { error?: { message?: string } } };
  const raw = e?.data$?.error?.message || e?.message || 'Unexpected upstream error.';
  return String(raw).replace(/\s+/g, ' ').trim().slice(0, 240);
}

function isQuotaError(err: unknown): boolean {
  const status = getHttpStatus(err);
  const msg = getCleanErrorMessage(err).toLowerCase();
  return status === 429 || msg.includes('quota') || msg.includes('rate limit') || msg.includes('resource_exhausted');
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getMarketApiKey(): string | null {
  const key = (process.env.ALPHA_VANTAGE_API_KEY || process.env.MARKET_DATA_API_KEY || '').trim();
  if (!key) return null;
  return key;
}

function extractUrlCitations(interaction: unknown): CitationSource[] {
  const seen = new Set<string>();
  const sources: CitationSource[] = [];
  const obj = interaction as {
    steps?: Array<{
      type?: string;
      content?: Array<{
        type?: string;
        annotations?: Array<{ type?: string; url?: string; title?: string }>;
      }>;
    }>;
  };
  if (!Array.isArray(obj?.steps)) return sources;
  for (const step of obj.steps) {
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (const block of step.content) {
      if (block?.type !== 'text' || !Array.isArray(block.annotations)) continue;
      for (const ann of block.annotations) {
        if (ann?.type === 'url_citation' && ann.url && /^https?:\/\//i.test(ann.url)) {
          if (!seen.has(ann.url)) {
            seen.add(ann.url);
            sources.push({
              title: ann.title?.trim() || ann.url,
              url: ann.url,
            });
          }
        }
      }
    }
  }
  return sources.slice(0, 12);
}

const ADVISOR_SYSTEM_INSTRUCTION = `You are the KAROMO LABS Financial Education & Research Assistant.
Rules you must strictly follow:
1. Clearly explain concepts in plain, simple English suitable for both Kenyan and global learners.
2. Cover savings, budgeting, Treasury bills, Treasury bonds, SACCOs, money market funds (MMFs), fixed deposits, stocks, ETFs, global markets, real estate, business investments, diversification, and risks.
3. Always use Google Search grounding when referencing current rates, regulations, tax rules, Central Bank of Kenya announcements, NSE developments, or market news. Include approximate dates when citing sourced information.
4. Distinguish clearly between projected/historical returns and guaranteed returns. Never guarantee investment profits.
5. Never invent market prices, yields, interest rates, or news. If live or verified data is unavailable from search results, say so clearly.
6. Explain relevant risks, liquidity constraints, fees, and taxes (e.g., withholding tax) when verified.
7. Never instruct executing trades or transferring funds directly inside this app.
8. End briefly with a reminder that this is educational research, not regulated personalised investment advice.`;

const ADVISOR_EDUCATIONAL_SYSTEM_INSTRUCTION = `You are the KAROMO LABS Financial Education Assistant.
Live web search is temporarily unavailable, so follow these rules strictly:
1. Explain financial concepts clearly in plain, simple English suitable for Kenyan and global learners.
2. Cover timeless principles: savings, budgeting, 70/10/10/10 allocation, how Treasury bills/bonds work mechanically, SACCO share capital vs deposits, money market funds, fixed deposits, stocks, ETFs, real estate, diversification, fees, and risks.
3. NEVER quote today's specific interest rates, T-bill/bond auction yields, stock prices, FX rates, inflation numbers, or recent news headlines — explicitly state that live current figures cannot be verified right now and direct the user to official sources (CBK, CMA, NSE, SASRA, or their licensed provider).
4. Distinguish clearly between projected/illustrative returns and guaranteed returns. Never guarantee profits.
5. Never instruct executing trades or transferring funds inside this app.
6. End briefly with a reminder that this is general financial education, not regulated personalised investment advice.`;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // ── Health & Feed Configuration Status (never exposes keys) ──
  app.get('/api/markets/status', (_req, res) => {
    res.json({
      aiAdvisorConfigured: Boolean(getGeminiClient()),
      livePriceFeedConfigured: Boolean(getMarketApiKey()),
      newsArticlesCached: newsStore.articles.length,
      newsLastRefreshAt: newsStore.lastRefreshAt,
      checkedAt: new Date().toISOString(),
    });
  });

  // ── Live Financial News & Market Intelligence Feed (approved public RSS sources) ──
  app.get('/api/news', async (req, res) => {
    const region = typeof req.query.region === 'string' ? req.query.region.toLowerCase() : 'all';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : 'All';
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const includeWithdrawn = req.query.includeWithdrawn === '1';
    const limit = Math.min(80, Math.max(1, Number(req.query.limit || 40)));

    const isStale = Date.now() - newsStore.lastRefreshMs > NEWS_REFRESH_INTERVAL_MS;
    if (newsStore.articles.length === 0 || isStale) {
      await refreshNewsFeed();
    }

    const filtered = newsStore.articles.filter((a) => {
      if (!includeWithdrawn && a.status === 'withdrawn') return false;
      if (region === 'kenya' && a.region !== 'kenya') return false;
      if (region === 'global' && a.region !== 'global') return false;
      if (category && category !== 'All' && !a.categories.includes(category)) return false;
      if (q) {
        const hay = `${a.title} ${a.publisher} ${a.summary} ${a.categories.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // Kenya-first ordering when viewing "all"
    const ordered =
      region === 'all'
        ? [...filtered].sort((a, b) => {
            if (a.region !== b.region) return a.region === 'kenya' ? -1 : 1;
            return b.publishedAt.localeCompare(a.publishedAt);
          })
        : filtered;

    const anySourceOk = newsStore.sources.some((s) => s.ok);
    const mode =
      newsStore.articles.length === 0
        ? 'unavailable'
        : anySourceOk && Date.now() - newsStore.lastRefreshMs < 5 * 60_000
        ? 'live'
        : 'cached';

    return res.json({
      articles: ordered.slice(0, limit),
      total: ordered.length,
      sources: newsStore.sources,
      lastRefreshAt: newsStore.lastRefreshAt,
      mode,
      refreshNote:
        'Refreshes approved public news sources on a scheduled 30-minute cycle. This is a retrieval system—it does not retrain the underlying AI model.',
    });
  });

  app.post('/api/news/refresh', rateLimit, async (_req, res) => {
    const result = await refreshNewsFeed();
    return res.status(result.ok ? 200 : 503).json({
      ...result,
      sources: newsStore.sources,
      message: result.ok
        ? `Checked approved sources and indexed ${result.count} deduplicated articles.`
        : 'Could not reach approved news sources right now. Cached items (if any) remain visible.',
    });
  });

  app.post('/api/news/admin/status', rateLimit, (req, res) => {
    const id = typeof req.body?.id === 'string' ? req.body.id.trim() : '';
    const status = req.body?.status === 'withdrawn' ? 'withdrawn' : 'approved';
    const art = newsStore.articles.find((a) => a.id === id);
    if (!art) {
      return res.status(404).json({ error: 'Article not found in current cache.' });
    }
    art.status = status;
    if (status === 'withdrawn') newsStore.withdrawnIds.add(id);
    else newsStore.withdrawnIds.delete(id);
    return res.json({ ok: true, id, status });
  });

  app.post('/api/news/explain', rateLimit, async (req, res) => {
    try {
      const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 260) : '';
      const publisher = typeof req.body?.publisher === 'string' ? req.body.publisher.trim().slice(0, 120) : 'Unknown publisher';
      const summary = typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 400) : '';
      const level = typeof req.body?.level === 'string' ? req.body.level : 'beginner';

      if (!title) {
        return res.status(400).json({ error: 'Missing article headline.' });
      }
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error: 'AI news explanations require a server-side GEMINI_API_KEY.',
        });
      }

      const prompt = `Explain this financial news headline in plain English for a "${level}" level learner (rookie | beginner | intermediate | advanced | professional | architect).
Headline: ${title}
Publisher: ${publisher}
Available snippet: ${summary}

Structure your short, calm response into 4 bullet headings:
- What happened (only what the headline/snippet actually states — do NOT invent figures, quotes, or unseen article body details)
- What may contribute to this type of move (general economic principles)
- Who could be affected (savers, borrowers, businesses, or investors)
- What to verify before deciding (remind user to read the full source and never claim every downturn is a buying opportunity)

Explicitly label whether the headline reads as confirmed fact, preliminary report, analyst opinion, or speculation. End with one brief educational disclaimer.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: prompt,
        system_instruction: ADVISOR_EDUCATIONAL_SYSTEM_INSTRUCTION,
        store: false,
      });

      const text = interaction.output_text || '';
      if (!text.trim()) {
        return res.status(502).json({ error: 'Empty explanation returned.' });
      }
      return res.json({
        text,
        fetchedAt: new Date().toISOString(),
        mode: 'educational',
      });
    } catch (err) {
      const msg = getCleanErrorMessage(err);
      console.warn(`[/api/news/explain] failed: ${msg}`);
      return res.status(isQuotaError(err) ? 429 : 502).json({
        error: isQuotaError(err)
          ? 'AI quota is temporarily busy. Try again in a moment.'
          : `Could not explain headline: ${msg}`,
      });
    }
  });

  // ── AI Investment Advisor (server-side Gemini Interactions + adaptive level & mode) ──
  app.post('/api/advisor', rateLimit, async (req, res) => {
    try {
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const contextSummary =
        typeof req.body?.contextSummary === 'string' ? req.body.contextSummary.trim().slice(0, 1200) : '';
      const aiMode = typeof req.body?.mode === 'string' ? req.body.mode : 'education';
      const userLevel = typeof req.body?.level === 'string' ? req.body.level : 'beginner';

      if (!question || question.length < 3 || question.length > 1500) {
        return res.status(400).json({
          error: 'Please enter a financial question between 3 and 1,500 characters.',
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'The AI research assistant is currently unavailable because no server-side GEMINI_API_KEY is configured.',
          configured: false,
        });
      }

      const framing = `Capability Mode: ${aiMode} (education | research | analysis | teaching | protection). Learner Level: ${userLevel} (rookie | beginner | intermediate | advanced | professional | architect). Never ridicule basic questions; include simple examples and a short reflection exercise when helpful.`;
      const prompt = contextSummary
        ? `${framing}\nUser educational context (tailor explanation only, never reveal internal IDs):\n${contextSummary}\n\nQuestion:\n${question}`
        : `${framing}\n\nQuestion:\n${question}`;

      let interaction;
      let usedGrounding = false;
      let notice: string | undefined;

      if (Date.now() >= searchCooldownUntil) {
        try {
          interaction = await ai.interactions.create({
            model: 'gemini-helium',
            input: prompt,
            system_instruction: ADVISOR_SYSTEM_INSTRUCTION,
            tools: [{ type: 'google_search' }],
            store: false,
          });
          usedGrounding = true;
        } catch (searchErr) {
          if (isQuotaError(searchErr)) {
            searchCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
            console.warn('[/api/advisor] google_search quota hit (429); using educational mode without live search.');
            notice =
              'Live web search quota is temporarily unavailable; this response provides general financial education only without live market rates or current news.';
            interaction = await ai.interactions.create({
              model: 'gemini-helium',
              input: prompt,
              system_instruction: ADVISOR_EDUCATIONAL_SYSTEM_INSTRUCTION,
              store: false,
            });
          } else {
            throw searchErr;
          }
        }
      } else {
        notice =
          'Live web search quota is temporarily unavailable; this response provides general financial education only without live market rates or current news.';
        interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction: ADVISOR_EDUCATIONAL_SYSTEM_INSTRUCTION,
          store: false,
        });
      }

      const text = interaction.output_text || '';
      if (!text.trim()) {
        return res.status(502).json({
          error: 'The research assistant returned an empty response. Please try rephrasing your question.',
        });
      }

      const sources = usedGrounding ? extractUrlCitations(interaction) : [];
      return res.json({
        text,
        sources,
        fetchedAt: new Date().toISOString(),
        model: 'gemini-helium',
        grounded: usedGrounding && sources.length > 0,
        mode: usedGrounding ? 'grounded' : 'educational',
        notice,
      });
    } catch (err) {
      const status = getHttpStatus(err);
      const message = getCleanErrorMessage(err);
      console.warn(`[/api/advisor] request failed (${status ?? 'err'}): ${message}`);
      return res.status(isQuotaError(err) ? 429 : 502).json({
        error: isQuotaError(err)
          ? 'The AI service quota is temporarily exhausted. Please try again shortly.'
          : `AI research request failed: ${message}`,
      });
    }
  });

  // ── Live Market Event Classroom (10-point structured breakdown) ──
  app.post('/api/events/explain', rateLimit, async (req, res) => {
    try {
      const eventTopic = typeof req.body?.topic === 'string' ? req.body.topic.trim().slice(0, 300) : '';
      if (!eventTopic || eventTopic.length < 3) {
        return res.status(400).json({ error: 'Please enter a market event or concept to analyze.' });
      }
      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({ error: 'Server-side GEMINI_API_KEY is not configured.' });
      }
      const structuredPrompt = `Explain this market event or financial event type using this exact numbered 10-point classroom format:
1. What happened?
2. When did it happen (or typical timeline if general concept)?
3. Which markets or companies were affected?
4. What caused it?
5. What financial principles explain it?
6. What happened historically in comparable situations?
7. Who benefited?
8. Who experienced losses?
9. What risks remain?
10. What can investors learn?
Clearly separate confirmed facts from preliminary reporting and speculation. End with one quick reflection exercise. Event/Topic: ${eventTopic}`;

      let interaction;
      let usedGrounding = false;
      let notice: string | undefined;

      if (Date.now() >= searchCooldownUntil) {
        try {
          interaction = await ai.interactions.create({
            model: 'gemini-helium',
            input: structuredPrompt,
            system_instruction: ADVISOR_SYSTEM_INSTRUCTION,
            tools: [{ type: 'google_search' }],
            store: false,
          });
          usedGrounding = true;
        } catch (searchErr) {
          if (isQuotaError(searchErr)) {
            searchCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
            notice =
              'Live web search quota is temporarily paused; this breakdown explains historical principles and mechanics only without claiming live news verification.';
            interaction = await ai.interactions.create({
              model: 'gemini-helium',
              input: structuredPrompt,
              system_instruction: ADVISOR_EDUCATIONAL_SYSTEM_INSTRUCTION,
              store: false,
            });
          } else {
            throw searchErr;
          }
        }
      } else {
        notice =
          'Live web search quota is temporarily paused; this breakdown explains historical principles and mechanics only without claiming live news verification.';
        interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: structuredPrompt,
          system_instruction: ADVISOR_EDUCATIONAL_SYSTEM_INSTRUCTION,
          store: false,
        });
      }

      return res.json({
        text: interaction.output_text || '',
        sources: usedGrounding ? extractUrlCitations(interaction) : [],
        fetchedAt: new Date().toISOString(),
        grounded: usedGrounding,
        notice,
      });
    } catch (err) {
      const msg = getCleanErrorMessage(err);
      console.warn(`[/api/events/explain] failed: ${msg}`);
      return res.status(502).json({ error: `Could not explain event: ${msg}` });
    }
  });

  // ── Market Intelligence Grounded Briefings (cached 10 min) ──
  app.post('/api/markets/research', rateLimit, async (req, res) => {
    try {
      const region = req.body?.region === 'global' ? 'global' : 'kenya';
      const topic = typeof req.body?.topic === 'string' ? req.body.topic.trim().slice(0, 120) : '';
      const cacheKey = `${region}::${topic.toLowerCase()}`;
      const now = Date.now();

      const cached = marketCache.get(cacheKey);
      if (cached && now < cached.expiresAt) {
        return res.json({
          text: cached.text,
          sources: cached.sources,
          fetchedAt: cached.fetchedAt,
          mode: 'cached',
        });
      }

      const ai = getGeminiClient();
      if (!ai) {
        return res.status(503).json({
          error:
            'Grounded market briefings require a configured server-side GEMINI_API_KEY. Live market-data APIs are also not configured.',
          configured: false,
          mode: 'unavailable',
        });
      }

      const focusPrompt =
        region === 'kenya'
          ? `Provide a concise, factual market intelligence briefing for KENYAN markets${topic ? ` focusing on ${topic}` : ''}. Cover verified recent updates only on: Nairobi Securities Exchange (NSE), Kenyan Treasury bills (91/182/364-day), Treasury bonds, Central Bank of Kenya (CBK) CBR/announcements, licensed Money Market Funds (MMFs), SACCO developments, and key Kenyan economic/corporate news. If a specific current number or date cannot be verified from search results, explicitly state "unverified" instead of guessing. Include dates for cited events.`
          : `Provide a concise, factual market intelligence briefing for GLOBAL markets${topic ? ` focusing on ${topic}` : ''}. Cover verified recent updates only on: US, European, and Asian equity indices, major ETFs, government bonds/yields, key commodities (gold, oil), major FX pairs (USD, EUR, GBP, KES if found), and central bank/macroeconomic developments. Never invent prices or percentages; explicitly state if a metric is unavailable. Include dates for cited events.`;

      if (Date.now() < searchCooldownUntil) {
        return res.status(503).json({
          configured: true,
          mode: 'unavailable',
          error:
            'Live web-grounded market briefings are temporarily paused because the server search grounding quota is exhausted. No unverified market prices or headlines are shown.',
        });
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: focusPrompt,
        system_instruction:
          'You are a careful financial market briefing analyst. Summarize only verifiable facts found via Google Search. Never invent prices, yields, or headlines. State dates clearly and keep output well-structured with concise sections and bullet points.',
        tools: [{ type: 'google_search' }],
        store: false,
      });

      const text = interaction.output_text || '';
      const sources = extractUrlCitations(interaction);
      const fetchedAt = new Date().toISOString();

      marketCache.set(cacheKey, {
        text,
        sources,
        fetchedAt,
        expiresAt: now + MARKET_CACHE_TTL_MS,
      });

      return res.json({
        text,
        sources,
        fetchedAt,
        mode: 'grounded',
      });
    } catch (err) {
      const status = getHttpStatus(err);
      const message = getCleanErrorMessage(err);
      if (isQuotaError(err)) {
        searchCooldownUntil = Date.now() + SEARCH_COOLDOWN_MS;
        console.warn('[/api/markets/research] google_search quota hit (429); pausing grounded briefings briefly.');
        return res.status(503).json({
          configured: true,
          mode: 'unavailable',
          error:
            'Live web-grounded market briefings are temporarily paused because the server search grounding quota is exhausted. No unverified market prices or headlines are shown.',
        });
      }
      console.warn(`[/api/markets/research] request failed (${status ?? 'err'}): ${message}`);
      return res.status(502).json({
        error: 'Could not fetch grounded market briefing right now. Please try again shortly.',
        mode: 'unavailable',
      });
    }
  });

  // ── Optional Live Ticker Quote Proxy (Alpha Vantage) ──
  app.get('/api/markets/quote', rateLimit, async (req, res) => {
    const symbolRaw = typeof req.query.symbol === 'string' ? req.query.symbol.trim().toUpperCase() : '';
    if (!/^[A-Z0-9.\-^]{1,12}$/.test(symbolRaw)) {
      return res.status(400).json({ error: 'Invalid ticker symbol.' });
    }

    const apiKey = getMarketApiKey();
    if (!apiKey) {
      return res.status(503).json({
        configured: false,
        mode: 'unavailable',
        symbol: symbolRaw,
        message:
          'No licensed live market-data API key (ALPHA_VANTAGE_API_KEY / MARKET_DATA_API_KEY) is configured on the server. Live ticker prices are unavailable.',
      });
    }

    try {
      const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(
        symbolRaw,
      )}&apikey=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url);
      if (!response.ok) {
        return res.status(502).json({
          configured: true,
          mode: 'unavailable',
          error: 'Upstream market quote provider returned an error.',
        });
      }
      const data = (await response.json()) as {
        'Global Quote'?: Record<string, string>;
        Note?: string;
        Information?: string;
      };
      const q = data['Global Quote'];
      if (!q || !q['05. price']) {
        return res.status(404).json({
          configured: true,
          mode: 'delayed',
          symbol: symbolRaw,
          message:
            data.Note ||
            data.Information ||
            `No quote returned for symbol "${symbolRaw}". Verify the ticker symbol or provider quota.`,
        });
      }
      return res.json({
        configured: true,
        mode: 'delayed',
        symbol: q['01. symbol'] || symbolRaw,
        price: Number(q['05. price']),
        change: Number(q['09. change'] || 0),
        changePercent: q['10. change percent'] || '0%',
        latestTradingDay: q['07. latest trading day'] || '',
        fetchedAt: new Date().toISOString(),
        provider: 'Alpha Vantage',
      });
    } catch (err) {
      console.error('[/api/markets/quote error]', err);
      return res.status(502).json({
        configured: true,
        mode: 'unavailable',
        error: 'Unable to contact live quote provider.',
      });
    }
  });

  // ── Live Online Wallpaper Explorer (keyless Wikimedia Commons proxy + cache) ──
  const WALLPAPER_CACHE_TTL_MS = 15 * 60_000;
  const wallpaperCache = new Map<string, { payload: unknown; expiresAt: number }>();
  const EXCLUDED_WALLPAPER_TITLE_RE =
    /\b(map|locator|coat of arms|flag of|logo|icon|seal|diagram|chart|graph|blueprint|floor ?plan|stamp|coin|banknote|currency|signature|portrait of|mugshot|newspaper|book|manuscript|poster|pamphlet|document|screenshot|plaque|grave|cemetery|war|battle|soldier|wreck|accident|protest|sketch|drawing|svg|vector)\b/i;

  function cleanCommonsTitleServer(rawTitle: string): string {
    return rawTitle
      .replace(/^File:/i, '')
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/[_]+/g, ' ')
      .replace(/\s*\([^)]{1,40}\)\s*$/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 64);
  }

  function stripHtmlServer(value?: string): string {
    if (!value) return '';
    return value.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  app.get('/api/wallpapers', rateLimit, async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : 'dramatic landscape sunset nature photography';
    const category = typeof req.query.category === 'string' ? req.query.category.trim().slice(0, 40) : 'Trending';
    const offset = Math.max(0, Math.min(5000, Number(req.query.offset) || 0));
    const limit = Math.min(24, Math.max(8, Number(req.query.limit) || 16));
    const cacheKey = `${q.toLowerCase()}|${offset}|${limit}`;
    const now = Date.now();

    const cached = wallpaperCache.get(cacheKey);
    if (cached && now < cached.expiresAt) {
      return res.json(cached.payload);
    }

    try {
      const params = new URLSearchParams({
        action: 'query',
        format: 'json',
        generator: 'search',
        gsrnamespace: '6',
        gsrlimit: String(Math.min(40, limit * 2)),
        gsroffset: String(offset),
        gsrsearch: `${q} filetype:bitmap`,
        prop: 'imageinfo',
        iiprop: 'url|size|mime|extmetadata',
        iiurlwidth: '1280',
      });

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const upstream = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'KaromoLabsTracker/2.0 (Financial Wallpaper Library)' },
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        return res.status(502).json({ error: `Wallpaper library returned HTTP ${upstream.status}.` });
      }

      const data = (await upstream.json()) as {
        query?: {
          pages?: Record<
            string,
            {
              pageid?: number;
              title?: string;
              index?: number;
              imageinfo?: Array<{
                url?: string;
                thumburl?: string;
                width?: number;
                height?: number;
                mime?: string;
                descriptionurl?: string;
                extmetadata?: {
                  Artist?: { value?: string };
                  LicenseShortName?: { value?: string };
                };
              }>;
            }
          >;
        };
        continue?: { gsroffset?: number };
      };

      const pages = Object.values(data.query?.pages || {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0));
      const seen = new Set<string>();
      const items = [];

      for (const page of pages) {
        const info = page.imageinfo?.[0];
        if (!info || !page.title) continue;
        if (!/^image\/(jpeg|webp|png)$/i.test(info.mime || '')) continue;
        if (EXCLUDED_WALLPAPER_TITLE_RE.test(page.title)) continue;
        const w = info.width || 0;
        const h = info.height || 0;
        if (w < 960 || h < 540) continue;
        const ratio = w / h;
        if (ratio < 1.1 || ratio > 2.6) continue;

        const fullUrl = info.thumburl || info.url || '';
        if (!fullUrl || !/^https:\/\//i.test(fullUrl) || seen.has(fullUrl)) continue;
        seen.add(fullUrl);

        const thumbUrl = fullUrl.replace(/\/\d+px-/, '/640px-');
        const artist = stripHtmlServer(info.extmetadata?.Artist?.value).slice(0, 40);
        const license = stripHtmlServer(info.extmetadata?.LicenseShortName?.value).slice(0, 24);
        const credit = [artist || 'Wikimedia Commons', license].filter(Boolean).join(' · ');

        items.push({
          id: `wm_${page.pageid ?? items.length}`,
          title: cleanCommonsTitleServer(page.title) || category,
          thumbUrl: thumbUrl || fullUrl,
          fullUrl,
          width: w,
          height: h,
          category,
          credit,
          pageUrl: info.descriptionurl || 'https://commons.wikimedia.org',
        });
      }

      const payload = {
        items,
        nextOffset: typeof data.continue?.gsroffset === 'number' ? data.continue.gsroffset : null,
        source: 'Wikimedia Commons',
      };

      if (wallpaperCache.size > 120) {
        const oldestKey = wallpaperCache.keys().next().value;
        if (oldestKey) wallpaperCache.delete(oldestKey);
      }
      wallpaperCache.set(cacheKey, { payload, expiresAt: now + WALLPAPER_CACHE_TTL_MS });

      return res.json(payload);
    } catch (err) {
      const msg = err instanceof Error ? err.message.slice(0, 120) : 'Network error';
      console.warn('[/api/wallpapers] failed:', msg);
      return res.status(502).json({ error: 'Could not reach online wallpaper library right now.' });
    }
  });

  // ── Vite Middleware (dev) or Static Dist (production) ──
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, '.');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(indexPath);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KAROMO LABS server running on http://0.0.0.0:${PORT}`);
    // Initial non-blocking warm-up + scheduled 30-minute refresh of approved public RSS feeds
    setTimeout(() => {
      refreshNewsFeed().catch((err) => console.warn('[news warmup]', err instanceof Error ? err.message : err));
    }, 1500);
    setInterval(() => {
      refreshNewsFeed().catch((err) => console.warn('[news scheduled refresh]', err instanceof Error ? err.message : err));
    }, NEWS_REFRESH_INTERVAL_MS);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
