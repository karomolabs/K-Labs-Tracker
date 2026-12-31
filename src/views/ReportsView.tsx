import React, { useMemo, useState } from 'react';
import { Award, Calculator, Download, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { CURRENCIES, exportRowsToCsv, formatMoney } from '../lib/currency';
import type { CurrencyCode } from '../types/finance';
import { Card, PageHeading, WealthBar } from '../components/ui/Primitives';

type ReportTab = 'cashflow' | 'funds' | 'goals' | 'calculators';
type BucketMode = 'daily' | 'weekly' | 'monthly' | 'annual';

const PIE_COLORS = ['#1FA34A', '#D4A017', '#E05263', '#0B6B3A', '#E5BC4F', '#6B8F71', '#A97C0E'];

export function ReportsView() {
  const {
    transactions,
    funds,
    goals,
    reportingCurrency,
    hideBalances,
    convert,
    pushToast,
    recordBackup,
  } = useFinance();

  const [tab, setTab] = useState<ReportTab>('cashflow');
  const [bucket, setBucket] = useState<BucketMode>('monthly');
  const [reportCur, setReportCur] = useState<CurrencyCode>(reportingCurrency);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Compound Growth & Loan Calculators (explicitly labeled as projections)
  const [principal, setPrincipal] = useState('500000');
  const [annualRate, setAnnualRate] = useState('12');
  const [years, setYears] = useState('5');
  const [loanAmount, setLoanAmount] = useState('300000');
  const [loanRate, setLoanRate] = useState('14');
  const [loanMonths, setLoanMonths] = useState('24');

  const filteredTx = useMemo(
    () =>
      transactions.filter((t) => {
        if (t.status !== 'completed' || t.type === 'transfer') return false;
        if (dateFrom && t.date < dateFrom) return false;
        if (dateTo && t.date > dateTo) return false;
        return true;
      }),
    [transactions, dateFrom, dateTo]
  );

  const bucketedSeries = useMemo(() => {
    const map = new Map<
      string,
      { period: string; Income: number; Expenses: number; Savings: number; Investments: number }
    >();

    filteredTx.forEach((t) => {
      let key = t.date;
      if (bucket === 'monthly') key = t.date.slice(0, 7);
      else if (bucket === 'annual') key = t.date.slice(0, 4);
      else if (bucket === 'weekly') {
        const d = new Date(`${t.date}T00:00:00`);
        const start = new Date(d);
        start.setDate(d.getDate() - d.getDay());
        key = `W ${start.toISOString().slice(5, 10)}`;
      }

      const cur = map.get(key) || { period: key, Income: 0, Expenses: 0, Savings: 0, Investments: 0 };
      const amt = convert(t.amount, t.currency, reportCur).convertedAmount;
      if (t.type === 'income') cur.Income += amt;
      if (t.type === 'expense') cur.Expenses += amt;
      if (t.type === 'savings') cur.Savings += amt;
      if (t.type === 'investment') cur.Investments += amt;
      map.set(key, cur);
    });

    return Array.from(map.values())
      .sort((a, b) => a.period.localeCompare(b.period))
      .slice(-12)
      .map((r) => ({
        ...r,
        Income: Math.round(r.Income),
        Expenses: Math.round(r.Expenses),
        Savings: Math.round(r.Savings),
        Investments: Math.round(r.Investments),
        NetSaved: Math.round(Math.max(0, r.Income - r.Expenses)),
      }));
  }, [filteredTx, bucket, convert, reportCur]);

  const expensesByCategory = useMemo(() => {
    const map = new Map<string, number>();
    filteredTx
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const amt = convert(t.amount, t.currency, reportCur).convertedAmount;
        map.set(t.category, (map.get(t.category) || 0) + amt);
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTx, convert, reportCur]);

  const incomeByCategory = useMemo(() => {
    const map = new Map<string, number>();
    filteredTx
      .filter((t) => t.type === 'income')
      .forEach((t) => {
        const amt = convert(t.amount, t.currency, reportCur).convertedAmount;
        map.set(t.category, (map.get(t.category) || 0) + amt);
      });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value: Math.round(value) }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTx, convert, reportCur]);

  // Best saving month across filtered data
  const bestSavingMonth = useMemo(() => {
    const map = new Map<string, number>();
    filteredTx.forEach((t) => {
      const m = t.date.slice(0, 7);
      const amt = convert(t.amount, t.currency, reportCur).convertedAmount;
      if (t.type === 'income') map.set(m, (map.get(m) || 0) + amt);
      if (t.type === 'expense') map.set(m, (map.get(m) || 0) - amt);
    });
    let best: { month: string; amount: number } | null = null;
    map.forEach((amount, month) => {
      if (!best || amount > best.amount) best = { month, amount };
    });
    return best as { month: string; amount: number } | null;
  }, [filteredTx, convert, reportCur]);

  // Cumulative Savings over time series
  const savingsOverTime = useMemo(() => {
    let running = 0;
    return bucketedSeries.map((r) => {
      running += r.Savings + r.NetSaved;
      return { period: r.period, Total: Math.round(running) };
    });
  }, [bucketedSeries]);

  const totals = useMemo(() => {
    return bucketedSeries.reduce(
      (acc, r) => ({
        income: acc.income + r.Income,
        expenses: acc.expenses + r.Expenses,
        savings: acc.savings + r.Savings,
        investments: acc.investments + r.Investments,
      }),
      { income: 0, expenses: 0, savings: 0, investments: 0 }
    );
  }, [bucketedSeries]);

  const compoundFuture = useMemo(() => {
    const p = Math.max(0, Number(principal) || 0);
    const r = Math.max(0, Number(annualRate) || 0) / 100;
    const n = Math.max(1, Number(years) || 1);
    const fv = p * Math.pow(1 + r / 12, 12 * n);
    return { principal: p, fv, interest: fv - p };
  }, [principal, annualRate, years]);

  const loanSummary = useMemo(() => {
    const p = Math.max(0, Number(loanAmount) || 0);
    const rMonthly = Math.max(0, Number(loanRate) || 0) / 100 / 12;
    const m = Math.max(1, Number(loanMonths) || 1);
    if (rMonthly === 0) {
      return { monthly: p / m, total: p, interest: 0 };
    }
    const monthly = (p * rMonthly * Math.pow(1 + rMonthly, m)) / (Math.pow(1 + rMonthly, m) - 1);
    const total = monthly * m;
    return { monthly, total, interest: total - p };
  }, [loanAmount, loanRate, loanMonths]);

  const handleExportReport = async () => {
    exportRowsToCsv(
      `karomo_labs_${tab}_${bucket}_${new Date().toISOString().slice(0, 10)}.csv`,
      tab === 'cashflow'
        ? ['Period', `Income (${reportCur})`, `Expenses (${reportCur})`, `Savings (${reportCur})`, `Investments (${reportCur})`]
        : tab === 'funds'
        ? ['Fund', 'Currency', 'Balance', 'Target', 'Progress %', 'Lock Type']
        : ['Goal', 'Module', 'Currency', 'Saved', 'Target', 'Spent'],
      tab === 'cashflow'
        ? bucketedSeries.map((r) => [r.period, r.Income, r.Expenses, r.Savings, r.Investments])
        : tab === 'funds'
        ? funds.map((f) => [
            f.name,
            f.currency,
            f.balance,
            f.targetAmount,
            f.targetAmount > 0 ? Math.round((f.balance / f.targetAmount) * 100) : 0,
            f.lockType,
          ])
        : goals.map((g) => [g.title, g.module, g.currency, g.savedAmount, g.targetAmount, g.spentAmount])
    );
    await recordBackup(`CSV ${tab} report`, 'csv', tab === 'cashflow' ? bucketedSeries.length : tab === 'funds' ? funds.length : goals.length, `csv_${Date.now()}`);
    pushToast({ title: 'Report exported', detail: 'CSV downloaded and logged.', tone: 'success' });
  };

  const fmt = (v: number) => formatMoney(v, reportCur, { hideValue: hideBalances });

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="REPORTS & ANALYTICS"
        title="Financial"
        emphasis="Reports"
        subtitle="Real transaction insights converted transparently into your chosen reporting currency."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Report currency"
              value={reportCur}
              onChange={(e) => setReportCur(e.target.value as CurrencyCode)}
              className="min-h-[42px] px-3 rounded-xl bg-[#0C0F0D] gold-border text-xs text-white"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
            {tab !== 'calculators' && (
              <button
                onClick={handleExportReport}
                className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" /> Export CSV
              </button>
            )}
          </div>
        }
      />

      {/* Tabs */}
      <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
        {[
          { id: 'cashflow', label: 'Cash Flow & Charts' },
          { id: 'funds', label: 'Fund Performance' },
          { id: 'goals', label: 'Goal Progress' },
          { id: 'calculators', label: 'Projections & Loans' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as ReportTab)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              tab === t.id
                ? 'bg-[#0B6B3A]/55 text-white border border-[#1FA34A]/50'
                : 'text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'cashflow' && (
        <div className="space-y-5">
          {/* Date & Bucket Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#0C0F0D] border border-white/12 text-xs text-white"
              />
              <span className="text-[#FFF3E6]/45">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 px-2.5 rounded-lg bg-[#0C0F0D] border border-white/12 text-xs text-white"
              />
              {(dateFrom || dateTo) && (
                <button
                  onClick={() => { setDateFrom(''); setDateTo(''); }}
                  className="text-xs text-[#E5BC4F] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="inline-flex gap-1 p-1 rounded-lg bg-[#0C0F0D] border border-white/10">
              {(['daily', 'weekly', 'monthly', 'annual'] as BucketMode[]).map((b) => (
                <button
                  key={b}
                  onClick={() => setBucket(b)}
                  className={`px-3 py-1.5 rounded-md text-xs capitalize cursor-pointer ${
                    bucket === b ? 'bg-[#D4A017]/20 text-[#E5BC4F]' : 'text-[#FFF3E6]/60'
                  }`}
                >
                  {b === 'annual' ? 'Yearly' : b}
                </button>
              ))}
            </div>
          </div>

          {/* 3 Smart Insight Highlights */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            <Card accent="gold">
              <div className="flex items-center gap-2 text-xs text-[#FFF3E6]/65 mb-1">
                <TrendingDown className="w-4 h-4 text-rose-400" />
                Biggest Expense Category
              </div>
              <p className="font-display text-2xl font-semibold text-white truncate">
                {expensesByCategory[0]?.name || '—'}
              </p>
              <p className="font-mono-num text-xs text-rose-300 mt-0.5">
                {expensesByCategory[0] ? fmt(expensesByCategory[0].value) : 'No expenses yet'}
              </p>
            </Card>
            <Card accent="emerald">
              <div className="flex items-center gap-2 text-xs text-[#FFF3E6]/65 mb-1">
                <TrendingUp className="w-4 h-4 text-[#1FA34A]" />
                Biggest Income Category
              </div>
              <p className="font-display text-2xl font-semibold text-white truncate">
                {incomeByCategory[0]?.name || '—'}
              </p>
              <p className="font-mono-num text-xs text-[#1FA34A] mt-0.5">
                {incomeByCategory[0] ? fmt(incomeByCategory[0].value) : 'No income yet'}
              </p>
            </Card>
            <Card>
              <div className="flex items-center gap-2 text-xs text-[#FFF3E6]/65 mb-1">
                <Award className="w-4 h-4 text-[#D4A017]" />
                Best Saving Month
              </div>
              <p className="font-display text-2xl font-semibold text-[#E5BC4F] truncate">
                {bestSavingMonth ? bestSavingMonth.month : '—'}
              </p>
              <p className="font-mono-num text-xs text-[#FFF3E6]/70 mt-0.5">
                {bestSavingMonth ? `${fmt(bestSavingMonth.amount)} net retained` : 'No data yet'}
              </p>
            </Card>
          </div>

          {/* 4 Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card accent="emerald">
              <p className="text-xs text-[#FFF3E6]/60">Total Income</p>
              <p className="font-mono-num text-xl font-semibold text-[#1FA34A] mt-1">{fmt(totals.income)}</p>
            </Card>
            <Card>
              <p className="text-xs text-[#FFF3E6]/60">Total Expenses</p>
              <p className="font-mono-num text-xl font-semibold text-rose-300 mt-1">{fmt(totals.expenses)}</p>
            </Card>
            <Card>
              <p className="text-xs text-[#FFF3E6]/60">Logged Savings</p>
              <p className="font-mono-num text-xl font-semibold text-[#1FA34A] mt-1">{fmt(totals.savings)}</p>
            </Card>
            <Card accent="gold">
              <p className="text-xs text-[#FFF3E6]/60">Total Investments</p>
              <p className="font-mono-num text-xl font-semibold text-[#E5BC4F] mt-1">{fmt(totals.investments)}</p>
            </Card>
          </div>

          {/* Chart 1: Income vs Expenses */}
          <Card>
            <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
              Income vs Expenses
            </h2>
            <p className="text-xs text-[#FFF3E6]/55 mb-4">Grouped by {bucket} ({reportCur})</p>
            {bucketedSeries.length === 0 ? (
              <p className="py-12 text-center text-sm text-[#FFF3E6]/55">
                No completed records to chart yet.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bucketedSeries}>
                    <XAxis dataKey="period" stroke="#8C9990" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#8C9990" fontSize={11} tickLine={false} axisLine={false} width={58} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0C0F0D',
                        border: '1px solid rgba(212,160,23,0.35)',
                        borderRadius: 12,
                        color: '#FFF3E6',
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="Income" fill="#1FA34A" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="Expenses" fill="#E05263" radius={[5, 5, 0, 0]} />
                    <Bar dataKey="Investments" fill="#D4A017" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </Card>

          {/* Chart 2 & Chart 3: Expenses by Category + Savings Over Time */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
                Expenses by Category
              </h2>
              <p className="text-xs text-[#FFF3E6]/55 mb-4">Breakdown of spending ({reportCur})</p>
              {expensesByCategory.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#FFF3E6]/55">No expenses recorded yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={expensesByCategory.slice(0, 7)}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={42}
                          outerRadius={70}
                          paddingAngle={3}
                        >
                          {expensesByCategory.slice(0, 7).map((entry, idx) => (
                            <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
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
                  <div className="space-y-2">
                    {expensesByCategory.slice(0, 6).map((cat, idx) => (
                      <div key={cat.name} className="flex items-center justify-between text-xs gap-2">
                        <span className="flex items-center gap-2 text-[#FFF3E6]/85 truncate">
                          <span
                            className="w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                          />
                          {cat.name}
                        </span>
                        <span className="font-mono-num text-[#FFF3E6] shrink-0">{fmt(cat.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <Card>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
                Savings Over Time
              </h2>
              <p className="text-xs text-[#FFF3E6]/55 mb-4">Cumulative net retained + savings deposits ({reportCur})</p>
              {savingsOverTime.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#FFF3E6]/55">No savings trend yet.</p>
              ) : (
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={savingsOverTime}>
                      <defs>
                        <linearGradient id="savGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#1FA34A" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#1FA34A" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="period" stroke="#8C9990" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#8C9990" fontSize={11} tickLine={false} axisLine={false} width={54} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0C0F0D',
                          border: '1px solid rgba(212,160,23,0.35)',
                          borderRadius: 12,
                          color: '#FFF3E6',
                          fontSize: 12,
                        }}
                      />
                      <Area type="monotone" dataKey="Total" stroke="#1FA34A" strokeWidth={2} fill="url(#savGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>
          </div>

          {bucketedSeries.length > 0 && (
            <Card className="p-0 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-[#FFF3E6]/55">
                    <th className="py-3 px-4 font-medium">Period</th>
                    <th className="py-3 px-4 font-medium text-right">Income</th>
                    <th className="py-3 px-4 font-medium text-right">Expenses</th>
                    <th className="py-3 px-4 font-medium text-right">Savings</th>
                    <th className="py-3 px-4 font-medium text-right">Investments</th>
                    <th className="py-3 px-4 font-medium text-right">Net Retained</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono-num text-xs">
                  {bucketedSeries.map((r) => (
                    <tr key={r.period} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4 font-sans text-[#FFF3E6]">{r.period}</td>
                      <td className="py-3 px-4 text-right text-[#1FA34A]">{fmt(r.Income)}</td>
                      <td className="py-3 px-4 text-right text-rose-300">{fmt(r.Expenses)}</td>
                      <td className="py-3 px-4 text-right text-[#1FA34A]">{fmt(r.Savings)}</td>
                      <td className="py-3 px-4 text-right text-[#E5BC4F]">{fmt(r.Investments)}</td>
                      <td className="py-3 px-4 text-right text-white">
                        {fmt(r.Income - r.Expenses - r.Savings - r.Investments)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      )}

      {tab === 'funds' && (
        <Card className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
            Fund Performance Summary
          </h2>
          {funds.length === 0 ? (
            <p className="text-sm text-[#FFF3E6]/55 py-6">No funds created yet.</p>
          ) : (
            <div className="space-y-4">
              {funds.map((f) => {
                const pct = f.targetAmount > 0 ? Math.min(100, Math.round((f.balance / f.targetAmount) * 100)) : 0;
                return (
                  <div key={f.id} className="space-y-1.5 pb-3 border-b border-white/[0.06] last:border-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#FFF3E6] font-medium">
                        {f.name}{' '}
                        <span className="text-xs text-[#FFF3E6]/45">
                          · {f.lockType === 'none' ? 'Unlocked' : `${f.lockType} lock`}
                          {f.archived ? ' · Archived' : ''}
                        </span>
                      </span>
                      <span className="font-mono-num text-xs text-[#E5BC4F]">
                        {formatMoney(f.balance, f.currency, { hideValue: hideBalances })} /{' '}
                        {formatMoney(f.targetAmount, f.currency, { hideValue: hideBalances })} ({pct}%)
                      </span>
                    </div>
                    <WealthBar percent={pct} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'goals' && (
        <Card className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
            Goal Progress Summary
          </h2>
          {goals.length === 0 ? (
            <p className="text-sm text-[#FFF3E6]/55 py-6">No goals configured yet.</p>
          ) : (
            <div className="space-y-4">
              {goals.map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0;
                return (
                  <div key={g.id} className="space-y-1.5 pb-3 border-b border-white/[0.06] last:border-0">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[#FFF3E6] font-medium">{g.title}</span>
                      <span className="font-mono-num text-xs text-[#E5BC4F]">
                        {formatMoney(g.savedAmount, g.currency, { hideValue: hideBalances })} /{' '}
                        {formatMoney(g.targetAmount, g.currency, { hideValue: hideBalances })} ({pct}%)
                      </span>
                    </div>
                    <WealthBar percent={pct} tone="emerald" />
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {tab === 'calculators' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card accent="emerald" className="space-y-4">
            <div className="flex items-center gap-2 text-[#D4A017]">
              <Calculator className="w-5 h-5" />
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Compound Interest Projection
              </h2>
            </div>
            <p className="text-xs text-[#FFF3E6]/60">
              Projection only — illustrates monthly compounding and is not counted in your actual balances.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="block">
                <span className="text-[11px] text-[#FFF3E6]/60 block mb-1">Principal</span>
                <input
                  type="number"
                  value={principal}
                  onChange={(e) => setPrincipal(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-xs text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-[#FFF3E6]/60 block mb-1">Rate (% p.a.)</span>
                <input
                  type="number"
                  step="0.5"
                  value={annualRate}
                  onChange={(e) => setAnnualRate(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-xs text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-[#FFF3E6]/60 block mb-1">Years</span>
                <input
                  type="number"
                  min="1"
                  max="40"
                  value={years}
                  onChange={(e) => setYears(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-xs text-white"
                />
              </label>
            </div>
            <div className="pt-3 border-t border-white/[0.08] space-y-1.5 text-sm">
              <p className="text-xs text-[#FFF3E6]/60">Estimated Future Value</p>
              <p className="font-mono-num text-3xl font-semibold text-[#E5BC4F]">
                {formatMoney(compoundFuture.fv, reportCur)}
              </p>
              <p className="text-xs text-[#1FA34A]">
                Projected interest earned: +{formatMoney(compoundFuture.interest, reportCur)}
              </p>
            </div>
          </Card>

          <Card accent="gold" className="space-y-4">
            <div className="flex items-center gap-2 text-[#D4A017]">
              <Calculator className="w-5 h-5" />
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Loan &amp; SACCO Calculator
              </h2>
            </div>
            <p className="text-xs text-[#FFF3E6]/60">
              Estimate reducing-balance monthly repayments before borrowing.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <label className="block">
                <span className="text-[11px] text-[#FFF3E6]/60 block mb-1">Loan Amount</span>
                <input
                  type="number"
                  value={loanAmount}
                  onChange={(e) => setLoanAmount(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-xs text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-[#FFF3E6]/60 block mb-1">Rate (% p.a.)</span>
                <input
                  type="number"
                  step="0.5"
                  value={loanRate}
                  onChange={(e) => setLoanRate(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-xs text-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] text-[#FFF3E6]/60 block mb-1">Months</span>
                <input
                  type="number"
                  min="1"
                  max="360"
                  value={loanMonths}
                  onChange={(e) => setLoanMonths(e.target.value)}
                  className="w-full h-11 px-2.5 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-xs text-white"
                />
              </label>
            </div>
            <div className="pt-3 border-t border-white/[0.08] space-y-1.5 text-sm">
              <p className="text-xs text-[#FFF3E6]/60">Monthly Repayment</p>
              <p className="font-mono-num text-3xl font-semibold text-white">
                {formatMoney(loanSummary.monthly, reportCur)}
              </p>
              <p className="text-xs text-[#FFF3E6]/60">
                Total repayable: {formatMoney(loanSummary.total, reportCur)} · Interest:{' '}
                {formatMoney(loanSummary.interest, reportCur)}
              </p>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
