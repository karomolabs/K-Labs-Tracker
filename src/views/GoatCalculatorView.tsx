import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CalendarRange,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, formatMoney } from '../lib/currency';
import {
  calculateCompoundInterest,
  calculateDebtToIncome,
  calculateEmergencyFund,
  calculateFiProgress,
  calculateInflationAdjusted,
  calculateLoanSchedule,
  calculatePortfolioRatios,
  calculateRecurringDeposit,
} from '../lib/financialEngine';
import { Card, PageHeading, WealthBar } from '../components/ui/Primitives';
import { HelpTooltip } from '../components/HelpTooltip';
import type { CurrencyCode } from '../types/finance';

type PeriodKey = 'daily' | 'weekly' | 'monthly' | 'annual' | 'custom';
type CalcTab = 'overview' | 'compound' | 'recurring' | 'inflation' | 'loan';

export function GoatCalculatorView() {
  const {
    transactions,
    funds,
    investments,
    reportingCurrency,
    hideBalances,
    profile,
    convert,
    toggleSurvivalMode,
  } = useFinance();
  const { personalTotals, state } = useWealth();

  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>(reportingCurrency);
  const [period, setPeriod] = useState<PeriodKey>('monthly');
  const [customDays, setCustomDays] = useState(90);
  const [tab, setTab] = useState<CalcTab>('overview');

  // Adjustable allocation percentages (default 70/10/10/10)
  const [allocSpend, setAllocSpend] = useState(70);
  const [allocSave, setAllocSave] = useState(10);
  const [allocInvest, setAllocInvest] = useState(10);
  const [allocBuffer, setAllocBuffer] = useState(10);

  // Compound Interest inputs
  const [ciPrincipal, setCiPrincipal] = useState(100000);
  const [ciMonthly, setCiMonthly] = useState(10000);
  const [ciRate, setCiRate] = useState(12);
  const [ciYears, setCiYears] = useState(5);
  const [ciFreq, setCiFreq] = useState(12);

  // Recurring Deposit inputs
  const [rdAmount, setRdAmount] = useState(5000);
  const [rdRate, setRdRate] = useState(11);
  const [rdYears, setRdYears] = useState(3);
  const [rdPerYear, setRdPerYear] = useState(12);

  // Inflation inputs
  const [infValue, setInfValue] = useState(1000000);
  const [infRate, setInfRate] = useState(6.5);
  const [infYears, setInfYears] = useState(10);

  // Loan inputs
  const [loanPrincipal, setLoanPrincipal] = useState(500000);
  const [loanRate, setLoanRate] = useState(14);
  const [loanMonths, setLoanMonths] = useState(24);
  const [loanExtra, setLoanExtra] = useState(0);

  const fmt = (amount: number, cur: CurrencyCode = displayCurrency) =>
    hideBalances ? '••••••' : formatMoney(amount, cur);

  const cnv = (amount: number, from: CurrencyCode) =>
    convert(amount, from, displayCurrency).convertedAmount;

  const periodDays =
    period === 'daily'
      ? 1
      : period === 'weekly'
      ? 7
      : period === 'monthly'
      ? 30
      : period === 'annual'
      ? 365
      : Math.max(1, customDays);

  const summary = useMemo(() => {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - periodDays);
    const cutoffStr = cutoff.toISOString().slice(0, 10);

    const prevStart = new Date(cutoff);
    prevStart.setDate(prevStart.getDate() - periodDays);
    const prevStartStr = prevStart.toISOString().slice(0, 10);

    let income = 0;
    let spending = 0;
    let savings = 0;
    let invested = 0;
    let prevIncome = 0;

    for (const tx of transactions) {
      if (tx.status === 'scheduled') continue;
      const val = cnv(tx.amount, tx.currency);
      if (tx.date >= cutoffStr) {
        if (tx.type === 'income') income += val;
        else if (tx.type === 'expense') spending += val;
        else if (tx.type === 'savings') savings += val;
        else if (tx.type === 'investment') invested += val;
      } else if (tx.date >= prevStartStr && tx.date < cutoffStr && tx.type === 'income') {
        prevIncome += val;
      }
    }

    const totalFundCash = funds.reduce((s, f) => s + cnv(f.balance, f.currency), 0);
    const totalTrackedInv = investments.reduce(
      (s, i) => s + cnv(i.currentValue || i.amountInvested, i.currency),
      0,
    );
    const extraAssets = cnv(personalTotals.extraAssetsValue, reportingCurrency);
    const kenyaInv = cnv(personalTotals.kenyanInvestmentsValue, reportingCurrency);
    const liabilities = cnv(personalTotals.personalLiabilitiesValue, reportingCurrency);
    const netWorth = totalFundCash + totalTrackedInv + extraAssets + kenyaInv - liabilities;

    const monthlyScale = 30 / periodDays;
    const estMonthlyIncome = income * monthlyScale;
    const estMonthlySpending = spending * monthlyScale;
    const estMonthlyDebt = cnv(personalTotals.totalMonthlyDebtService, reportingCurrency);

    const emergencyCash = funds
      .filter((f) => f.category === 'emergency')
      .reduce((s, f) => s + cnv(f.balance, f.currency), 0);

    const ratios = calculatePortfolioRatios({
      income,
      spending,
      savings,
      investments: invested,
      previousIncome: prevIncome,
    });
    const dti = calculateDebtToIncome(estMonthlyDebt, estMonthlyIncome);
    const emergency = calculateEmergencyFund({
      monthlyEssentialExpenses: state.essentialMonthlyOverride ?? Math.max(estMonthlySpending, 1),
      currentSavings: emergencyCash,
      targetMonths: 6,
    });
    const fi = calculateFiProgress({
      netWorth,
      monthlyExpenses: Math.max(estMonthlySpending, 1),
      safeWithdrawalRatePct: 4,
      annualSavings: Math.max(0, (savings + invested) * (365 / periodDays)),
      expectedAnnualReturnPct: 10,
    });

    const monthlyProjNet = ratios.netCashFlow * monthlyScale;
    const yearlyProjNet = monthlyProjNet * 12;

    return {
      income,
      spending,
      savings,
      invested,
      totalFundCash,
      totalInvestmentsAll: totalTrackedInv + kenyaInv,
      netWorth,
      liabilities,
      ratios,
      dti,
      emergency,
      fi,
      monthlyProjNet,
      yearlyProjNet,
    };
  }, [transactions, funds, investments, personalTotals, displayCurrency, periodDays, reportingCurrency, state.essentialMonthlyOverride]);

  const allocTotal = allocSpend + allocSave + allocInvest + allocBuffer;

  const ciRes = useMemo(
    () =>
      calculateCompoundInterest({
        principal: ciPrincipal,
        annualRatePct: ciRate,
        years: ciYears,
        compoundsPerYear: ciFreq,
        monthlyContribution: ciMonthly,
      }),
    [ciPrincipal, ciRate, ciYears, ciFreq, ciMonthly],
  );

  const rdRes = useMemo(
    () =>
      calculateRecurringDeposit({
        periodicAmount: rdAmount,
        annualRatePct: rdRate,
        years: rdYears,
        periodsPerYear: rdPerYear,
      }),
    [rdAmount, rdRate, rdYears, rdPerYear],
  );

  const infReal = useMemo(
    () => calculateInflationAdjusted(infValue, infRate, infYears),
    [infValue, infRate, infYears],
  );

  const loanRes = useMemo(
    () =>
      calculateLoanSchedule({
        principal: loanPrincipal,
        annualRatePct: loanRate,
        months: loanMonths,
        extraMonthlyPayment: loanExtra,
      }),
    [loanPrincipal, loanRate, loanMonths, loanExtra],
  );

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="FINANCIAL ENGINE"
        title="G.O.A.T Financial"
        emphasis="Calculator"
        subtitle="Deterministic multi-currency calculations built directly on your real records. Every formula is unit-tested and separated from AI prose."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
              aria-label="Calculator reporting currency"
              className="min-h-[40px] px-3 rounded-xl bg-[#0C0F0D] border border-[#D4A017]/35 text-xs text-[#FFF3E6] cursor-pointer"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} — {c.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={toggleSurvivalMode}
              className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
                profile?.survivalMode
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-[#0C0F0D] border-white/15 text-[#FFF3E6]/75 hover:bg-white/5'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              {profile?.survivalMode ? 'Survival Mode ON' : 'Survival Mode'}
            </button>
          </div>
        }
      />

      {/* Period & Module Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['overview', 'Live Engine'],
              ['compound', 'Compound Interest'],
              ['recurring', 'Recurring Deposit'],
              ['inflation', 'Inflation'],
              ['loan', 'Loan Repayment'],
            ] as [CalcTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium cursor-pointer border transition-colors ${
                tab === id
                  ? 'bg-[#0B6B3A]/40 border-[#1FA34A]/60 text-[#FFF3E6]'
                  : 'bg-[#0C0F0D] border-white/10 text-[#FFF3E6]/65 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'overview' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(['daily', 'weekly', 'monthly', 'annual', 'custom'] as PeriodKey[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] capitalize cursor-pointer border ${
                  period === p
                    ? 'border-[#D4A017]/60 bg-[#D4A017]/15 text-[#E5BC4F]'
                    : 'border-white/10 text-[#FFF3E6]/60 hover:text-white'
                }`}
              >
                {p}
              </button>
            ))}
            {period === 'custom' && (
              <input
                type="number"
                min={1}
                max={3650}
                value={customDays}
                onChange={(e) => setCustomDays(Math.max(1, Number(e.target.value) || 30))}
                className="w-20 min-h-[34px] px-2 rounded-lg bg-[#050505] border border-white/15 text-xs text-[#FFF3E6] font-mono-num"
                aria-label="Custom period in days"
              />
            )}
          </div>
        )}
      </div>

      {tab === 'overview' && (
        <>
          {profile?.survivalMode && (
            <Card accent="gold" className="bg-amber-950/20">
              <div className="flex items-start gap-3">
                <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-200">
                    Survival Mode Active — Essential Cash Preservation
                  </p>
                  <p className="text-xs text-[#FFF3E6]/70 mt-1">
                    Discretionary targets are paused mentally so you can prioritize rent, food, transport, and emergency runway ({summary.emergency.monthsCovered.toFixed(1)} months covered).
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Core Metrics Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <Card accent="emerald">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Income ({periodDays}d)</p>
              <p className="font-mono-num text-xl font-semibold text-[#1FA34A] mt-1">
                {fmt(summary.income)}
              </p>
              <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
                Growth:{' '}
                {summary.ratios.incomeGrowthPct === null
                  ? 'No prior period'
                  : `${summary.ratios.incomeGrowthPct > 0 ? '+' : ''}${summary.ratios.incomeGrowthPct}%`}
              </p>
            </Card>
            <Card>
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Spending ({periodDays}d)</p>
              <p className="font-mono-num text-xl font-semibold text-rose-400 mt-1">
                {fmt(summary.spending)}
              </p>
              <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
                {summary.ratios.spendingPct}% of income
              </p>
            </Card>
            <Card>
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Savings ({periodDays}d)</p>
              <p className="font-mono-num text-xl font-semibold text-[#E5BC4F] mt-1">
                {fmt(summary.savings)}
              </p>
              <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
                {summary.ratios.savingsPct}% of income
              </p>
            </Card>
            <Card accent="gold">
              <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Investments Total</p>
              <p className="font-mono-num text-xl font-semibold text-[#FFF3E6] mt-1">
                {fmt(summary.totalInvestmentsAll)}
              </p>
              <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
                {summary.ratios.investmentPct}% logged in period
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card accent="gold" className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">
                  Health &amp; Projection Ratios
                </h2>
                <CalendarRange className="w-4 h-4 text-[#D4A017]" />
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Net Cash Flow</p>
                  <p className="font-mono-num text-base font-semibold text-[#FFF3E6] mt-0.5">
                    {fmt(summary.ratios.netCashFlow)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Personal Net Worth</p>
                  <p className="font-mono-num text-base font-semibold text-[#E5BC4F] mt-0.5">
                    {fmt(summary.netWorth)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Monthly Projection</p>
                  <p className="font-mono-num text-base font-semibold text-[#1FA34A] mt-0.5">
                    {fmt(summary.monthlyProjNet)}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Yearly Projection</p>
                  <p className="font-mono-num text-base font-semibold text-[#1FA34A] mt-0.5">
                    {fmt(summary.yearlyProjNet)}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.07]">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#FFF3E6]/75">Emergency Fund Coverage (6m target)</span>
                    <span className="font-mono-num text-[#E5BC4F]">
                      {summary.emergency.monthsCovered.toFixed(1)} mo ({summary.emergency.coveragePct.toFixed(0)}%)
                    </span>
                  </div>
                  <WealthBar percent={summary.emergency.coveragePct} tone="emerald" />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#FFF3E6]/75">Debt-to-Income Ratio ({summary.dti.status.replace('_', ' ')})</span>
                    <span className="font-mono-num text-[#FFF3E6]">{summary.dti.ratioPct}%</span>
                  </div>
                  <WealthBar
                    percent={summary.dti.ratioPct}
                    tone={summary.dti.status === 'elevated' ? 'warning' : 'gold'}
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#FFF3E6]/75">Financial Independence Progress (4% SWR)</span>
                    <span className="font-mono-num text-[#1FA34A]">
                      {summary.fi.progressPct.toFixed(1)}% · Target {fmt(summary.fi.fiNumber)}
                    </span>
                  </div>
                  <WealthBar percent={summary.fi.progressPct} tone="blend" />
                </div>
              </div>
            </Card>

            {/* Adjustable 70/10/10/10 Allocation Model */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">
                    Allocation Model (70/10/10/10)
                  </h2>
                  <p className="text-xs text-[#FFF3E6]/55">
                    Adjust splits to plan your income allocation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAllocSpend(70);
                    setAllocSave(10);
                    setAllocInvest(10);
                    setAllocBuffer(10);
                  }}
                  className="text-[11px] text-[#D4A017] hover:underline cursor-pointer"
                >
                  Reset 70/10/10/10
                </button>
              </div>

              {(
                [
                  ['Living & Spending', allocSpend, setAllocSpend, 'text-rose-300'],
                  ['Savings Reserve', allocSave, setAllocSave, 'text-[#1FA34A]'],
                  ['Investments', allocInvest, setAllocInvest, 'text-[#E5BC4F]'],
                  ['Emergency / Giving / Buffer', allocBuffer, setAllocBuffer, 'text-[#FFF3E6]'],
                ] as [string, number, React.Dispatch<React.SetStateAction<number>>, string][]
              ).map(([label, val, setter, tone]) => (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#FFF3E6]/80">{label}</span>
                    <span className={`font-mono-num font-semibold ${tone}`}>
                      {val}% · {fmt((summary.income * val) / 100)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full accent-[#D4A017] cursor-pointer"
                  />
                </div>
              ))}

              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-[#FFF3E6]/65">Total Allocation</span>
                <span
                  className={`font-mono-num font-semibold ${
                    allocTotal === 100 ? 'text-[#1FA34A]' : 'text-amber-400'
                  }`}
                >
                  {allocTotal}% {allocTotal === 100 ? '· Balanced' : '· Adjust to 100%'}
                </span>
              </div>
            </Card>
          </div>
        </>
      )}

      {tab === 'compound' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="space-y-3.5">
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">
              Compound Interest Inputs
            </h2>
            <label className="block text-xs text-[#FFF3E6]/70">
              Starting Principal ({displayCurrency})
              <input
                type="number"
                value={ciPrincipal}
                onChange={(e) => setCiPrincipal(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
              />
            </label>
            <label className="block text-xs text-[#FFF3E6]/70">
              Monthly Contribution ({displayCurrency})
              <input
                type="number"
                value={ciMonthly}
                onChange={(e) => setCiMonthly(Number(e.target.value) || 0)}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-[#FFF3E6]/70">
                Annual Rate (%)
                <input
                  type="number"
                  step="0.1"
                  value={ciRate}
                  onChange={(e) => setCiRate(Number(e.target.value) || 0)}
                  className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
                />
              </label>
              <label className="block text-xs text-[#FFF3E6]/70">
                Years
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={ciYears}
                  onChange={(e) => setCiYears(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
                />
              </label>
            </div>
            <label className="block text-xs text-[#FFF3E6]/70">
              Compounding Frequency
              <select
                value={ciFreq}
                onChange={(e) => setCiFreq(Number(e.target.value))}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]"
              >
                <option value={12}>Monthly (12/yr)</option>
                <option value={4}>Quarterly (4/yr)</option>
                <option value={2}>Semi-annual (2/yr)</option>
                <option value={1}>Annual (1/yr)</option>
                <option value={365}>Daily (365/yr)</option>
              </select>
            </label>
          </Card>

          <Card accent="gold" className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <p className="text-[11px] text-[#FFF3E6]/55">Future Value</p>
                <p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">{fmt(ciRes.futureValue)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#FFF3E6]/55">Contributed</p>
                <p className="font-mono-num text-lg font-semibold text-[#FFF3E6]">{fmt(ciRes.totalContributed)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#FFF3E6]/55">Interest Earned</p>
                <p className="font-mono-num text-lg font-semibold text-[#1FA34A]">{fmt(ciRes.interestEarned)}</p>
              </div>
              <div>
                <p className="text-[11px] text-[#FFF3E6]/55">Effective Rate</p>
                <p className="font-mono-num text-lg font-semibold text-[#FFF3E6]">{ciRes.effectiveAnnualRatePct}%</p>
              </div>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={ciRes.schedule}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="year" stroke="rgba(255,243,230,0.45)" fontSize={11} />
                  <YAxis stroke="rgba(255,243,230,0.45)" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0C0F0D',
                      border: '1px solid rgba(212,160,23,0.4)',
                      borderRadius: '12px',
                      color: '#FFF3E6',
                    }}
                  />
                  <Area type="monotone" dataKey="balance" name="Projected Balance" stroke="#D4A017" fill="#D4A017" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="totalContributed" name="Contributed" stroke="#1FA34A" fill="#1FA34A" fillOpacity={0.18} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <p className="text-[11px] text-[#FFF3E6]/50">
              Projected math based solely on your entered annual rate assumption. Actual investment returns are not guaranteed.
            </p>
          </Card>
        </div>
      )}

      {tab === 'recurring' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3.5">
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Recurring Deposit</h2>
            <label className="block text-xs text-[#FFF3E6]/70">
              Deposit Amount per Period ({displayCurrency})
              <input type="number" value={rdAmount} onChange={(e) => setRdAmount(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block text-xs text-[#FFF3E6]/70">
                Rate (%)
                <input type="number" step="0.1" value={rdRate} onChange={(e) => setRdRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
              <label className="block text-xs text-[#FFF3E6]/70">
                Years
                <input type="number" value={rdYears} onChange={(e) => setRdYears(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
              <label className="block text-xs text-[#FFF3E6]/70">
                Freq/Yr
                <select value={rdPerYear} onChange={(e) => setRdPerYear(Number(e.target.value))} className="mt-1 w-full min-h-[42px] px-2 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
                  <option value={12}>12 (Mo)</option>
                  <option value={52}>52 (Wk)</option>
                  <option value={4}>4 (Qtr)</option>
                </select>
              </label>
            </div>
          </Card>
          <Card accent="emerald" className="flex flex-col justify-center gap-4">
            <div className="flex items-center gap-2 text-[#D4A017]">
              <TrendingUp className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wider">Projected Outcome</span>
            </div>
            <div>
              <p className="text-xs text-[#FFF3E6]/60">Maturity Value</p>
              <p className="font-mono-num text-3xl font-semibold text-[#FFF3E6]">{fmt(rdRes.futureValue)}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm pt-3 border-t border-white/[0.08]">
              <div>
                <p className="text-xs text-[#FFF3E6]/60">Total Deposited</p>
                <p className="font-mono-num font-semibold text-[#FFF3E6]">{fmt(rdRes.totalDeposited)}</p>
              </div>
              <div>
                <p className="text-xs text-[#FFF3E6]/60">Estimated Interest</p>
                <p className="font-mono-num font-semibold text-[#1FA34A]">{fmt(rdRes.interestEarned)}</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'inflation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3.5">
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              Inflation Purchasing Power <HelpTooltip termId="inflation" />
            </h2>
            <label className="block text-xs text-[#FFF3E6]/70">
              Future Nominal Amount ({displayCurrency})
              <input type="number" value={infValue} onChange={(e) => setInfValue(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs text-[#FFF3E6]/70">
                Annual Inflation (%)
                <input type="number" step="0.1" value={infRate} onChange={(e) => setInfRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
              <label className="block text-xs text-[#FFF3E6]/70">
                Years Ahead
                <input type="number" value={infYears} onChange={(e) => setInfYears(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
            </div>
          </Card>
          <Card accent="gold" className="flex flex-col justify-center gap-3">
            <p className="text-xs text-[#FFF3E6]/60">Equivalent Value in Today&apos;s Money</p>
            <p className="font-mono-num text-3xl font-semibold text-[#E5BC4F]">{fmt(infReal)}</p>
            <p className="text-xs text-[#FFF3E6]/65 leading-relaxed">
              At {infRate}% assumed annual inflation over {infYears} years, {fmt(infValue)} loses{' '}
              <span className="font-mono-num text-rose-400 font-semibold">
                {fmt(Math.max(0, infValue - infReal))}
              </span>{' '}
              in real purchasing power.
            </p>
          </Card>
        </div>
      )}

      {tab === 'loan' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="space-y-3.5">
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#D4A017]" /> Loan Repayment Calculator
            </h2>
            <label className="block text-xs text-[#FFF3E6]/70">
              Loan Principal ({displayCurrency})
              <input type="number" value={loanPrincipal} onChange={(e) => setLoanPrincipal(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block text-xs text-[#FFF3E6]/70">
                Rate p.a. (%)
                <input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
              <label className="block text-xs text-[#FFF3E6]/70">
                Months
                <input type="number" value={loanMonths} onChange={(e) => setLoanMonths(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
              <label className="block text-xs text-[#FFF3E6]/70">
                Extra/Mo
                <input type="number" value={loanExtra} onChange={(e) => setLoanExtra(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
            </div>
          </Card>
          <Card accent="gold" className="space-y-4 flex flex-col justify-center">
            <div>
              <p className="text-xs text-[#FFF3E6]/60">Base Monthly Repayment</p>
              <p className="font-mono-num text-3xl font-semibold text-[#E5BC4F]">{fmt(loanRes.monthlyPayment)}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm pt-3 border-t border-white/[0.08]">
              <div>
                <p className="text-xs text-[#FFF3E6]/60">Total Interest</p>
                <p className="font-mono-num font-semibold text-rose-400">{fmt(loanRes.totalInterest)}</p>
              </div>
              <div>
                <p className="text-xs text-[#FFF3E6]/60">Total Paid</p>
                <p className="font-mono-num font-semibold text-[#FFF3E6]">{fmt(loanRes.totalPaid)}</p>
              </div>
              <div>
                <p className="text-xs text-[#FFF3E6]/60">Payoff Duration</p>
                <p className="font-mono-num font-semibold text-[#FFF3E6]">{loanRes.payoffMonths} months</p>
              </div>
              <div>
                <p className="text-xs text-[#FFF3E6]/60">Interest Saved</p>
                <p className="font-mono-num font-semibold text-[#1FA34A]">{fmt(loanRes.interestSaved)}</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
