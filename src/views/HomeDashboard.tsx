import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  Calculator,
  CalendarDays,
  ExternalLink,
  Globe,
  HelpCircle,
  Lightbulb,
  LineChart,
  Lock,
  PiggyBank,
  ShieldAlert,
  SlidersHorizontal,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { ASSETS } from '../lib/demoData';
import { LEARNING_LEVELS } from '../lib/glossary';
import { formatMoney, formatShortDate } from '../lib/currency';
import { apiUrl } from '../lib/runtime';
import type { DashboardSectionPrefs, NavSection, NewsArticle, ReportingPeriod, TransactionType } from '../types/finance';
import { Card, EmptyState, ModalSheet, ProgressRing, SafeImage, WealthBar } from '../components/ui/Primitives';
import { UserAvatarCircle } from '../components/AppShell';
import { HelpTooltip } from '../components/HelpTooltip';

const PERIODS: { id: ReportingPeriod; label: string }[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'quarter', label: 'Quarter' },
  { id: 'year', label: 'Year' },
  { id: 'all', label: 'All Time' },
];

const SLICE_COLORS = ['#1FA34A', '#D4A017', '#0B6B3A', '#E5BC4F', '#6B8F71', '#A97C0E'];

interface Props {
  onNavigate: (s: NavSection) => void;
  onOpenAdd: (type?: TransactionType) => void;
}

export function HomeDashboard({ onNavigate, onOpenAdd }: Props) {
  const {
    authMode,
    profile,
    funds,
    goals,
    transactions,
    filteredTransactions,
    metrics,
    reportingCurrency,
    period,
    setPeriod,
    hideBalances,
    convert,
    seedStarterFundsForUser,
    toggleSurvivalMode,
  } = useFinance();

  const {
    state: wealthState,
    personalTotals,
    updateDashboardPrefs,
  } = useWealth();

  const [customiseOpen, setCustomiseOpen] = useState(false);
  const [headlines, setHeadlines] = useState<NewsArticle[]>([]);
  const [newsMode, setNewsMode] = useState<'loading' | 'live' | 'cached' | 'unavailable'>('loading');

  useEffect(() => {
    let alive = true;
    fetch(apiUrl('/api/news?limit=4'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('offline'))))
      .then((d: { articles?: NewsArticle[]; mode?: 'live' | 'cached' | 'unavailable' }) => {
        if (!alive) return;
        const approved = (d.articles || []).filter((a) => a.status === 'approved').slice(0, 3);
        setHeadlines(approved);
        setNewsMode(d.mode || (approved.length ? 'cached' : 'unavailable'));
      })
      .catch(() => {
        if (!alive) return;
        setHeadlines([]);
        setNewsMode('unavailable');
      });
    return () => {
      alive = false;
    };
  }, []);

  const fmt = (val: number, compact = false) =>
    formatMoney(val, reportingCurrency, { compact, hideValue: hideBalances });

  const survivalMode = Boolean(profile?.survivalMode);
  const prefs = wealthState.dashboardPrefs;

  const greetingPhrase = useMemo(() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const currentLevel = useMemo(
    () => LEARNING_LEVELS.find((l) => l.id === wealthState.learningLevel) || LEARNING_LEVELS[1],
    [wealthState.learningLevel],
  );

  const estimatedNetWorth = useMemo(() => {
    const assets =
      metrics.availableBalance +
      metrics.totalSavingsInFunds +
      metrics.totalInvestments +
      personalTotals.extraAssetsValue +
      personalTotals.kenyanInvestmentsValue;
    return assets - personalTotals.personalLiabilitiesValue;
  }, [metrics, personalTotals]);

  const upcomingEvents = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return wealthState.calendarEvents
      .filter((ev) => !ev.completed && ev.date >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  }, [wealthState.calendarEvents]);

  const encouragingMessage = useMemo(() => {
    if (metrics.totalIncome === 0 && metrics.totalSavingsInFunds === 0) {
      return 'Your savings journey starts with one decision.';
    }
    if (survivalMode) {
      return 'Focus on essentials first—steady steps protect your tomorrow.';
    }
    if (metrics.savingsRatePct >= 20) {
      return 'Strong consistency—your discipline is compounding in your favour.';
    }
    if (metrics.savingsRatePct > 0 || metrics.totalSavingsInFunds > 0) {
      return 'Every shilling you manage wisely is progress.';
    }
    return 'Small beginnings can build meaningful wealth.';
  }, [metrics, survivalMode]);

  // Spending breakdown by category (strictly excludes transfers & savings)
  const spendingBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    filteredTransactions
      .filter((t) => t.type === 'expense' && t.status === 'completed')
      .forEach((t) => {
        const base = convert(t.amount, t.currency, reportingCurrency).convertedAmount;
        map.set(t.category, (map.get(t.category) || 0) + base);
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [filteredTransactions, reportingCurrency, convert]);

  // Monthly cash flow chart (last 6 months from recorded transactions)
  const monthlySeries = useMemo(() => {
    const map = new Map<string, { month: string; Income: number; Spending: number; Investment: number }>();
    transactions
      .filter((t) => t.status === 'completed' && t.type !== 'transfer' && t.type !== 'savings')
      .forEach((t) => {
        const key = t.date.slice(0, 7);
        const cur = map.get(key) || { month: key, Income: 0, Spending: 0, Investment: 0 };
        const base = convert(t.amount, t.currency, reportingCurrency).convertedAmount;
        if (t.type === 'income') cur.Income += base;
        if (t.type === 'expense') cur.Spending += base;
        if (t.type === 'investment') cur.Investment += base;
        map.set(key, cur);
      });
    return Array.from(map.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6)
      .map((row) => ({
        ...row,
        label: new Date(`${row.month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short' }),
        Income: Math.round(row.Income),
        Spending: Math.round(row.Spending),
        Investment: Math.round(row.Investment),
      }));
  }, [transactions, reportingCurrency, convert]);

  const totalGoalTarget = goals.reduce(
    (s, g) => s + convert(g.targetAmount, g.currency, reportingCurrency).convertedAmount,
    0
  );
  const totalGoalSaved = goals.reduce(
    (s, g) => s + convert(g.savedAmount, g.currency, reportingCurrency).convertedAmount,
    0
  );
  const goalProgressPct = totalGoalTarget > 0 ? Math.min(100, Math.round((totalGoalSaved / totalGoalTarget) * 100)) : 0;

  const primaryGoal = useMemo(() => {
    const savingsGoal = goals.find((g) => g.module === 'savings');
    return savingsGoal || goals[0] || null;
  }, [goals]);

  const primaryGoalPct =
    primaryGoal && primaryGoal.targetAmount > 0
      ? Math.min(100, Math.round((primaryGoal.savedAmount / primaryGoal.targetAmount) * 100))
      : 0;

  // 70 / 10 / 10 / 10 model from monthly income
  const allocation70101010 = useMemo(() => {
    const base = metrics.monthlyIncome;
    return [
      { label: 'Living & Essentials', pct: 70, target: base * 0.7, actual: metrics.monthlyExpenses, color: 'text-[#FFF3E6]', bar: 'blend' as const },
      { label: 'Savings', pct: 10, target: base * 0.1, actual: metrics.monthlySavings, color: 'text-[#1FA34A]', bar: 'emerald' as const },
      { label: 'Investments', pct: 10, target: base * 0.1, actual: metrics.monthlyInvestments, color: 'text-[#E5BC4F]', bar: 'emerald' as const },
      { label: 'Giving & Growth', pct: 10, target: base * 0.1, actual: 0, color: 'text-[#D4A017]', bar: 'blend' as const },
    ];
  }, [metrics]);

  // Plain-language insight grounded in real numbers
  const insightLine = useMemo(() => {
    if (metrics.totalIncome === 0 && metrics.totalExpenses === 0) {
      return 'Record your first entry to unlock clear guidance built from your actual numbers.';
    }
    if (metrics.totalIncome > 0) {
      const spendPct = Math.round((metrics.totalExpenses / metrics.totalIncome) * 100);
      const remainPct = Math.max(0, 100 - spendPct);
      return `You have spent ${spendPct}% of your recorded income in this period, leaving ${remainPct}% for savings, investments, or upcoming plans.`;
    }
    return `You have logged ${fmt(metrics.totalExpenses)} in spending this period with no income recorded yet.`;
  }, [metrics, reportingCurrency, hideBalances]);

  const activeFunds = funds.filter((f) => !f.archived);

  return (
    <div className="space-y-6">
      {/* Greeting Header with Logo, Avatar & Survival Mode */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <UserAvatarCircle size="lg" onClick={() => onNavigate('profiles')} />
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <SafeImage
                src={ASSETS.logo}
                alt="KAROMO LABS"
                className="w-5 h-5 rounded object-cover border border-[#D4A017]/40"
              />
              <p className="text-[11px] font-semibold text-[#D4A017] tracking-[0.14em] truncate">
                KAROMO LABS · INVEST. GROW. LEAD.
              </p>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-white leading-tight truncate">
              {greetingPhrase},{' '}
              <span className="italic text-[#E5BC4F]">
                {profile?.displayName?.split(' ')[0] || 'Member'}
              </span>
            </h1>
            <p className="text-sm text-[#FFF3E6]/75 mt-1">{insightLine}</p>
            <p className="text-xs text-[#1FA34A] mt-0.5 font-medium">{encouragingMessage}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCustomiseOpen(true)}
            className="min-h-[38px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 border bg-white/[0.04] border-white/12 text-[#FFF3E6]/80 hover:text-white cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4A017]" />
            Customise
          </button>

          <button
            type="button"
            onClick={toggleSurvivalMode}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap ${
              survivalMode
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-white/[0.04] border-white/12 text-[#FFF3E6]/75 hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {survivalMode ? 'Survival Mode ON' : 'Survival Mode'}
          </button>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08] overflow-x-auto max-w-full">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id)}
                className={`min-h-[32px] px-2.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  period === p.id
                    ? 'bg-[#0B6B3A]/55 text-white border border-[#1FA34A]/50'
                    : 'text-[#FFF3E6]/65 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Survival Mode Banner */}
      {survivalMode && (
        <Card accent="gold" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold tracking-[0.12em] text-amber-300 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4" /> SURVIVAL MODE ACTIVE
            </p>
            <p className="text-sm text-[#FFF3E6]">
              Focus strictly on essential expenses and protecting your cash runway. Safe daily spend target:
              <span className="font-mono-num font-semibold text-[#E5BC4F] ml-1.5">
                {fmt(Math.max(0, metrics.moneyLeftToday))} / day
              </span>{' '}
              for the next {metrics.daysLeftInMonth} day{metrics.daysLeftInMonth === 1 ? '' : 's'}.
            </p>
          </div>
          <button
            onClick={() => onNavigate('budgets')}
            className="min-h-[40px] px-4 rounded-xl border border-[#D4A017]/50 text-xs font-semibold text-[#E5BC4F] shrink-0 cursor-pointer hover:bg-[#D4A017]/10"
          >
            Review Essentials
          </button>
        </Card>
      )}

      {/* Dominant Hero Balance Card + Money Left Today */}
      <div className="relative overflow-hidden rounded-2xl gold-border bg-[#0C0F0D] kl-always-dark">
        <SafeImage
          src={ASSETS.banner}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-55 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/95 via-[#050505]/78 to-[#050505]/40 pointer-events-none" />
        <div className="relative p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs text-[#FFF3E6]/65 tracking-[0.1em]">
              TOTAL BALANCE ({reportingCurrency})
            </p>
            <p className="font-mono-num text-3xl sm:text-5xl font-semibold text-[#FFF3E6] tracking-tight">
              {fmt(metrics.availableBalance)}
            </p>
            <p className="text-xs text-[#FFF3E6]/60">
              Income − Spending − Savings − Investments · Transfers excluded
            </p>

            {/* 4 Core Shortcuts */}
            <div className="flex flex-wrap items-center gap-2 pt-3">
              <button
                onClick={() => onOpenAdd('income')}
                className="min-h-[40px] px-3.5 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" /> Add Income
              </button>
              <button
                onClick={() => onOpenAdd('expense')}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-medium text-[#FFF3E6] hover:bg-white/10 flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowUpRight className="w-3.5 h-3.5 text-rose-300" /> Add Expense
              </button>
              <button
                onClick={() => onOpenAdd('savings')}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#0B6B3A]/40 border border-[#1FA34A]/45 text-xs font-medium text-[#FFF3E6] hover:bg-[#0B6B3A]/60 flex items-center gap-1.5 cursor-pointer"
              >
                <PiggyBank className="w-3.5 h-3.5 text-[#1FA34A]" /> Add Savings
              </button>
              <button
                onClick={() => onNavigate('reports')}
                className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-medium text-[#FFF3E6] hover:bg-white/10 flex items-center gap-1.5 cursor-pointer"
              >
                <BarChart3 className="w-3.5 h-3.5 text-[#E5BC4F]" /> View Reports
              </button>
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <ProgressRing
              percent={metrics.savingsRatePct}
              size={104}
              stroke={8}
              label={`${metrics.savingsRatePct}%`}
              sublabel="retained"
            />
            <div className="text-sm space-y-1.5">
              <div>
                <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Money Left Today</p>
                <p
                  className={`font-mono-num text-xl font-semibold ${
                    metrics.moneyLeftToday >= 0 ? 'text-[#1FA34A]' : 'text-rose-300'
                  }`}
                >
                  {fmt(metrics.moneyLeftToday)}
                </p>
                <p className="text-[11px] text-[#FFF3E6]/50">
                  {metrics.daysLeftInMonth} day{metrics.daysLeftInMonth === 1 ? '' : 's'} left this month
                </p>
              </div>
              <p className="text-xs text-[#E5BC4F]">
                {activeFunds.length} active {activeFunds.length === 1 ? 'fund' : 'funds'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Monthly KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card accent="emerald">
          <div className="flex items-center justify-between text-xs text-[#FFF3E6]/65 mb-2">
            <span>Monthly Income</span>
            <ArrowDownLeft className="w-4 h-4 text-[#1FA34A]" />
          </div>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-white">
            {fmt(metrics.monthlyIncome, true)}
          </p>
          <p className="text-[11px] text-[#1FA34A] mt-1">Current calendar month</p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-[#FFF3E6]/65 mb-2">
            <span>Monthly Expenses</span>
            <ArrowUpRight className="w-4 h-4 text-rose-400" />
          </div>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-white">
            {fmt(metrics.monthlyExpenses, true)}
          </p>
          <p className="text-[11px] text-[#FFF3E6]/55 mt-1">
            {metrics.monthlyIncome > 0
              ? `${Math.round((metrics.monthlyExpenses / metrics.monthlyIncome) * 100)}% of monthly income`
              : 'No monthly income yet'}
          </p>
        </Card>

        <Card accent="gold">
          <div className="flex items-center justify-between text-xs text-[#FFF3E6]/65 mb-2">
            <span>Total Savings</span>
            <Wallet className="w-4 h-4 text-[#D4A017]" />
          </div>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#FFF3E6]">
            {fmt(metrics.totalSavingsInFunds, true)}
          </p>
          <p className="text-[11px] text-[#E5BC4F] mt-1">
            +{fmt(metrics.monthlySavings, true)} logged this month
          </p>
        </Card>

        <Card>
          <div className="flex items-center justify-between text-xs text-[#FFF3E6]/65 mb-2">
            <span>Total Investments</span>
            <TrendingUp className="w-4 h-4 text-[#1FA34A]" />
          </div>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-white">
            {fmt(metrics.totalInvestments, true)}
          </p>
          <button
            onClick={() => onNavigate('investments')}
            className="text-[11px] text-[#E5BC4F] hover:underline mt-1 cursor-pointer"
          >
            Open Investment Tracker
          </button>
        </Card>
      </div>

      {/* Financial Health & Net Worth Overview Strip */}
      {prefs.showHealthOverview && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 klabs-fade-in">
          <Card accent="gold" className="klabs-card-hover flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider flex items-center gap-1.5">
                Est. Net Worth <HelpTooltip termId="net_worth" />
              </p>
              <p
                className={`font-mono-num text-xl font-semibold mt-1 truncate ${
                  estimatedNetWorth >= 0 ? 'text-[#E5BC4F]' : 'text-rose-400'
                }`}
              >
                {fmt(estimatedNetWorth, true)}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('net_worth')}
                className="text-[11px] text-[#FFF3E6]/60 hover:text-[#E5BC4F] mt-0.5 cursor-pointer"
              >
                Open All-Time Net Worth →
              </button>
            </div>
            <LineChart className="w-7 h-7 text-[#D4A017]/75 shrink-0" />
          </Card>

          <Card accent="emerald" className="klabs-card-hover flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider flex items-center gap-1.5">
                Financial Health <HelpTooltip termId="emergency_fund" />
              </p>
              <p className="font-mono-num text-xl font-semibold text-[#1FA34A] mt-1">
                {metrics.savingsRatePct}% retained
              </p>
              <p className="text-[11px] text-[#FFF3E6]/60 mt-0.5 truncate">
                {survivalMode
                  ? 'Survival Mode protecting essentials'
                  : metrics.savingsRatePct >= 20
                  ? 'Strong savings momentum'
                  : 'Steady habits build momentum'}
              </p>
            </div>
            <PiggyBank className="w-7 h-7 text-[#1FA34A]/80 shrink-0" />
          </Card>

          <Card className="klabs-card-hover flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">
                Learning Level
              </p>
              <p className="font-display text-xl font-semibold text-[#FFF3E6] mt-0.5 truncate">
                L{currentLevel.num}: {currentLevel.label}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('academy')}
                className="text-[11px] text-[#E5BC4F] hover:underline mt-0.5 cursor-pointer"
              >
                Continue 6-Level Academy →
              </button>
            </div>
            <BookOpen className="w-7 h-7 text-[#D4A017]/75 shrink-0" />
          </Card>
        </div>
      )}

      {/* Quick Shortcuts to Frequently Used Features */}
      {prefs.showQuickShortcuts && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 klabs-fade-in">
          {[
            { id: 'calculator' as NavSection, label: 'Calculator', icon: <Calculator className="w-4 h-4 text-[#E5BC4F]" /> },
            { id: 'net_worth' as NavSection, label: 'Net Worth', icon: <LineChart className="w-4 h-4 text-[#1FA34A]" /> },
            { id: 'markets' as NavSection, label: 'Market News', icon: <Globe className="w-4 h-4 text-[#D4A017]" /> },
            { id: 'academy' as NavSection, label: 'Academy', icon: <BookOpen className="w-4 h-4 text-[#1FA34A]" /> },
            { id: 'help' as NavSection, label: 'Help Centre', icon: <HelpCircle className="w-4 h-4 text-[#E5BC4F]" /> },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onNavigate(s.id)}
              className="min-h-[44px] px-3 rounded-xl bg-[#0C0F0D] border border-white/[0.09] klabs-card-hover flex items-center gap-2.5 text-xs font-medium text-[#FFF3E6] cursor-pointer active:scale-[0.98]"
            >
              {s.icon}
              <span className="truncate">{s.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* Primary Savings Goal Progress Bar + 70/10/10/10 Allocation Model */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card accent="emerald" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Savings Goal Progress
              </h2>
              <p className="text-xs text-[#FFF3E6]/55">
                {primaryGoal ? primaryGoal.title : 'Create your first goal to track progress'}
              </p>
            </div>
            <button
              onClick={() => onNavigate('goals')}
              className="text-xs text-[#E5BC4F] hover:underline cursor-pointer shrink-0"
            >
              Manage goals
            </button>
          </div>
          {primaryGoal ? (
            <div className="space-y-2.5">
              <div className="flex items-end justify-between gap-2">
                <div>
                  <p className="font-mono-num text-2xl font-semibold text-[#FFF3E6]">
                    {formatMoney(primaryGoal.savedAmount, primaryGoal.currency, { hideValue: hideBalances })}
                  </p>
                  <p className="text-xs text-[#FFF3E6]/55">
                    of {formatMoney(primaryGoal.targetAmount, primaryGoal.currency, { hideValue: hideBalances })} target
                  </p>
                </div>
                <span className="font-mono-num text-lg font-semibold text-[#1FA34A]">
                  {primaryGoalPct}%
                </span>
              </div>
              <WealthBar percent={primaryGoalPct} tone="emerald" />
              <p className="text-xs text-[#FFF3E6]/60">
                Overall across {goals.length} active goals: {goalProgressPct}% funded.
              </p>
            </div>
          ) : (
            <button
              onClick={() => onNavigate('goals')}
              className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold cursor-pointer"
            >
              Create Savings Goal
            </button>
          )}
        </Card>

        {prefs.showAllocation70101010 && (
          <Card accent="gold" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] flex items-center gap-2">
                  70 / 10 / 10 / 10 Model <HelpTooltip termId="model_70_10_10_10" />
                </h2>
                <p className="text-xs text-[#FFF3E6]/55">
                  Suggested split of your monthly income ({fmt(metrics.monthlyIncome)})
                </p>
              </div>
              <span className="text-[11px] font-mono-num text-[#E5BC4F]">Irregular-safe</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {allocation70101010.map((bucket) => {
                const pct = bucket.target > 0 ? Math.min(100, Math.round((bucket.actual / bucket.target) * 100)) : 0;
                return (
                  <div key={bucket.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#FFF3E6]/80 truncate">
                        {bucket.pct}% {bucket.label}
                      </span>
                      <span className={`font-mono-num font-medium shrink-0 ${bucket.color}`}>
                        {fmt(bucket.target, true)}
                      </span>
                    </div>
                    <WealthBar percent={pct} tone={bucket.bar} />
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>

      {/* Prompt clean authenticated account to add starter funds if empty */}
      {authMode === 'authenticated' && activeFunds.length === 0 && (
        <EmptyState
          icon={<Wallet className="w-6 h-6" />}
          title="Ready to organise your funds"
          description="Your real account starts clean with zero demo balances. Create the 5 core KAROMO LABS funds (Business, Transport, Health, Education, Emergency) starting at 0, or create custom funds anytime."
          actionLabel="Create 5 Starter Funds (0 Balance)"
          onAction={seedStarterFundsForUser}
        />
      )}

      {/* Charts Row: Monthly Performance + Spending Breakdown */}
      {prefs.showCharts && (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Monthly Performance
              </h2>
              <p className="text-xs text-[#FFF3E6]/55">
                Income vs Spending vs Investment ({reportingCurrency})
              </p>
            </div>
            <button
              onClick={() => onNavigate('reports')}
              className="text-xs text-[#E5BC4F] hover:underline cursor-pointer"
            >
              Full reports
            </button>
          </div>
          {monthlySeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[#FFF3E6]/50">
              No completed transactions recorded yet.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} barGap={6}>
                  <XAxis dataKey="label" stroke="#8C9990" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#8C9990" fontSize={11} tickLine={false} axisLine={false} width={52} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C0F0D',
                      border: '1px solid rgba(212,160,23,0.35)',
                      borderRadius: 12,
                      color: '#FFF3E6',
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="Income" fill="#1FA34A" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Spending" fill="#E05263" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Investment" fill="#D4A017" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
            Spending Breakdown
          </h2>
          <p className="text-xs text-[#FFF3E6]/55 mb-3">Top categories in selected period</p>
          {spendingBreakdown.length === 0 ? (
            <div className="h-52 flex items-center justify-center text-sm text-[#FFF3E6]/50 text-center">
              Expenses will appear here once recorded.
            </div>
          ) : (
            <>
              <div className="h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={spendingBreakdown}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={44}
                      outerRadius={68}
                      paddingAngle={3}
                    >
                      {spendingBreakdown.map((entry, idx) => (
                        <Cell key={entry.name} fill={SLICE_COLORS[idx % SLICE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0C0F0D',
                        border: '1px solid rgba(212,160,23,0.35)',
                        borderRadius: 12,
                        color: '#FFF3E6',
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 mt-2">
                {spendingBreakdown.slice(0, 4).map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-[#FFF3E6]/80 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: SLICE_COLORS[idx % SLICE_COLORS.length] }}
                      />
                      {item.name}
                    </span>
                    <span className="font-mono-num text-[#FFF3E6]">{fmt(item.value, true)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>
      )}

      {/* Helpful Tip & Live Market Headlines + Upcoming Commitments */}
      {(prefs.showTipsAndHeadlines || prefs.showUpcomingCommitments) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 klabs-fade-in">
          {prefs.showTipsAndHeadlines && (
            <Card accent="emerald" className="space-y-4">
              <div className="p-3.5 rounded-xl bg-[#0B6B3A]/15 border border-[#1FA34A]/30 flex items-start gap-2.5">
                <Lightbulb className="w-4 h-4 text-[#E5BC4F] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#1FA34A]">
                    Tip for {currentLevel.label} Level
                  </p>
                  <p className="text-xs text-[#FFF3E6]/85 mt-0.5 leading-relaxed">{currentLevel.tip}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#D4A017]" /> Market Headlines
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('markets')}
                    className="text-xs text-[#E5BC4F] hover:underline cursor-pointer"
                  >
                    Open centre →
                  </button>
                </div>
                {newsMode === 'loading' ? (
                  <p className="text-xs text-[#FFF3E6]/50 py-2">Checking approved news sources...</p>
                ) : headlines.length === 0 ? (
                  <p className="text-xs text-[#FFF3E6]/55 py-2">
                    No live headlines loaded right now (offline or refresh pending). Open Market Intelligence to refresh sources—no fake headlines are shown.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {headlines.map((art) => (
                      <a
                        key={art.id}
                        href={art.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] hover:border-[#D4A017]/40 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-medium text-[#FFF3E6] leading-snug line-clamp-2">
                            {art.title}
                          </p>
                          <ExternalLink className="w-3.5 h-3.5 text-[#D4A017] shrink-0 mt-0.5" />
                        </div>
                        <p className="text-[10px] text-[#FFF3E6]/50 mt-1">
                          {art.publisher} · {art.region === 'kenya' ? 'Kenya' : 'Global'} · {newsMode}
                        </p>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          )}

          {prefs.showUpcomingCommitments && (
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#D4A017]" /> Upcoming Commitments
                </h2>
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className="text-xs text-[#E5BC4F] hover:underline cursor-pointer"
                >
                  Open Calendar →
                </button>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-[#FFF3E6]/55 py-6 text-center">
                  No upcoming bills, school fees, rent, or maturity dates scheduled. Add commitments in Financial Calendar.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.06]">
                  {upcomingEvents.map((ev) => (
                    <div key={ev.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-medium text-[#FFF3E6] truncate">{ev.title}</p>
                        <p className="text-[11px] text-[#FFF3E6]/50 capitalize">
                          {ev.type.replace('_', ' ')} · Due {formatShortDate(ev.date)}
                        </p>
                      </div>
                      <span className="font-mono-num font-semibold text-[#E5BC4F] shrink-0">
                        {formatMoney(ev.amount, ev.currency, { hideValue: hideBalances })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </div>
      )}

      {/* 5 Latest Transactions */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
              5 Latest Transactions
            </h2>
            <p className="text-xs text-[#FFF3E6]/55">
              Original currencies and payment methods preserved
            </p>
          </div>
          <button
            onClick={() => onNavigate('tracker')}
            className="text-xs text-[#E5BC4F] hover:underline cursor-pointer"
          >
            Open Tracker
          </button>
        </div>
        {transactions.length === 0 ? (
          <p className="text-sm text-[#FFF3E6]/55 py-8 text-center">
            No transactions recorded yet. Tap Add Income or Add Expense to get started.
          </p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {transactions.slice(0, 5).map((tx) => {
              const isIn = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              const isSavings = tx.type === 'savings';
              return (
                <div
                  key={tx.id}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isIn
                          ? 'bg-[#0B6B3A]/35 text-[#1FA34A]'
                          : isSavings
                          ? 'bg-[#1FA34A]/20 text-[#1FA34A]'
                          : isTransfer
                          ? 'bg-[#D4A017]/15 text-[#D4A017]'
                          : tx.type === 'investment'
                          ? 'bg-emerald-950 text-[#E5BC4F]'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : isSavings ? (
                        <PiggyBank className="w-4 h-4" />
                      ) : isTransfer ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : tx.type === 'investment' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#FFF3E6] truncate">{tx.title}</p>
                      <p className="text-xs text-[#FFF3E6]/55 truncate">
                        {tx.category} · {formatShortDate(tx.date)}
                        {tx.time ? ` ${tx.time}` : ''}
                        {tx.paymentMethod ? ` · ${tx.paymentMethod.toUpperCase()}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono-num text-sm font-semibold ${
                        isIn || isSavings ? 'text-[#1FA34A]' : isTransfer ? 'text-[#E5BC4F]' : 'text-[#FFF3E6]'
                      }`}
                    >
                      {isIn ? '+' : isTransfer || isSavings ? '' : '-'}
                      {formatMoney(tx.amount, tx.currency, { hideValue: hideBalances })}
                    </p>
                    {tx.currency !== reportingCurrency && (
                      <p className="text-[11px] font-mono-num text-[#FFF3E6]/45">
                        ≈ {fmt(convert(tx.amount, tx.currency).convertedAmount)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Active Funds Overview */}
      {prefs.showActiveFunds && activeFunds.length > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Savings Funds
              </h2>
              <p className="text-xs text-[#FFF3E6]/55">Independent funds and lock status</p>
            </div>
            <button
              onClick={() => onNavigate('funds')}
              className="text-xs text-[#E5BC4F] hover:underline cursor-pointer"
            >
              Manage funds
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeFunds.slice(0, 4).map((f) => {
              const pct = f.targetAmount > 0 ? Math.min(100, Math.round((f.balance / f.targetAmount) * 100)) : 0;
              return (
                <div key={f.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-[#FFF3E6] font-medium flex items-center gap-1.5 truncate">
                      {f.name}
                      {f.lockType !== 'none' && (
                        <Lock className="w-3.5 h-3.5 text-[#D4A017] shrink-0" />
                      )}
                    </span>
                    <span className="font-mono-num text-xs text-[#FFF3E6]/75 shrink-0">
                      {formatMoney(f.balance, f.currency, { compact: true, hideValue: hideBalances })} /{' '}
                      {formatMoney(f.targetAmount, f.currency, { compact: true, hideValue: hideBalances })}
                    </span>
                  </div>
                  <WealthBar percent={pct} />
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Customise Dashboard Modal */}
      <ModalSheet
        open={customiseOpen}
        title="Customise Dashboard"
        subtitle="Choose which sections appear on your home screen. Changes save automatically on this device."
        onClose={() => setCustomiseOpen(false)}
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          {(
            [
              ['showHealthOverview', 'Financial Health & Net Worth overview'],
              ['showQuickShortcuts', 'Quick Shortcuts bar'],
              ['showAllocation70101010', '70 / 10 / 10 / 10 Income Model'],
              ['showCharts', 'Monthly Performance & Spending charts'],
              ['showTipsAndHeadlines', 'Learning tips & Market Headlines'],
              ['showUpcomingCommitments', 'Upcoming financial commitments'],
              ['showActiveFunds', 'Savings Funds overview'],
            ] as [keyof DashboardSectionPrefs, string][]
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] cursor-pointer"
            >
              <span className="text-sm text-[#FFF3E6]/90">{label}</span>
              <input
                type="checkbox"
                checked={prefs[key]}
                onChange={(e) => updateDashboardPrefs({ [key]: e.target.checked })}
                className="w-4 h-4 accent-[#1FA34A]"
              />
            </label>
          ))}
        </div>
      </ModalSheet>
    </div>
  );
}
