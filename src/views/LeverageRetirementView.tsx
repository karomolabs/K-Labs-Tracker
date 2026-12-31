import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, Plus, Scale, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, formatMoney } from '../lib/currency';
import { calculateLeverageScenario, calculateRetirementPlan } from '../lib/financialEngine';
import { Card, PageHeading, WealthBar } from '../components/ui/Primitives';
import type { CurrencyCode, PassiveIncomeItem } from '../types/finance';

export function LeverageRetirementView({ initialTab = 'retirement' }: { initialTab?: 'leverage' | 'retirement' }) {
  const { reportingCurrency, hideBalances, convert } = useFinance();
  const { state, upsertPassiveIncome, deletePassiveIncome, personalTotals } = useWealth();

  const [tab, setTab] = useState<'leverage' | 'retirement'>(initialTab);

  // Leverage state
  const [equity, setEquity] = useState(500000);
  const [borrowed, setBorrowed] = useState(500000);
  const [loanRate, setLoanRate] = useState(14);
  const [movePct, setMovePct] = useState(20);
  const [maintLtv, setMaintLtv] = useState(80);

  // Retirement state
  const [currentAge, setCurrentAge] = useState(30);
  const [retireAge, setRetireAge] = useState(60);
  const [curSavings, setCurSavings] = useState(250000);
  const [monthlySave, setMonthlySave] = useState(15000);
  const [expReturn, setExpReturn] = useState(10);
  const [inflation, setInflation] = useState(6);
  const [desiredMonthly, setDesiredMonthly] = useState(80000);
  const [pensionMonthly, setPensionMonthly] = useState(15000);
  const [swr, setSwr] = useState(4);

  // Passive income form
  const [piName, setPiName] = useState('');
  const [piType, setPiType] = useState<PassiveIncomeItem['sourceType']>('dividend');
  const [piAmt, setPiAmt] = useState('');
  const [piCur, setPiCur] = useState<CurrencyCode>(reportingCurrency);

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const lev = useMemo(
    () =>
      calculateLeverageScenario({
        ownEquity: equity,
        borrowedAmount: borrowed,
        annualInterestRatePct: loanRate,
        assetReturnPct: movePct,
        maintenanceLtvPct: maintLtv,
      }),
    [equity, borrowed, loanRate, movePct, maintLtv],
  );

  const ret = useMemo(
    () =>
      calculateRetirementPlan({
        currentAge,
        retirementAge: retireAge,
        currentSavings: curSavings,
        monthlyContribution: monthlySave,
        expectedAnnualReturnPct: expReturn,
        annualInflationPct: inflation,
        desiredMonthlyIncomeToday: desiredMonthly,
        monthlyPensionToday: pensionMonthly,
        withdrawalRatePct: swr,
      }),
    [currentAge, retireAge, curSavings, monthlySave, expReturn, inflation, desiredMonthly, pensionMonthly, swr],
  );

  const handleAddPassive = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(piAmt);
    if (!piName.trim() || !Number.isFinite(amt) || amt <= 0) return;
    upsertPassiveIncome({
      name: piName.trim(),
      sourceType: piType,
      currency: piCur,
      monthlyAmount: amt,
    });
    setPiName('');
    setPiAmt('');
  };

  const passiveCoveragePct =
    desiredMonthly > 0 ? Math.min(100, (personalTotals.totalPassiveMonthly / desiredMonthly) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="CAPITAL & LONGEVITY"
        title={tab === 'leverage' ? 'Leverage & Capital' : 'Retirement &'}
        emphasis={tab === 'leverage' ? 'Management' : 'Financial Independence'}
        subtitle={
          tab === 'leverage'
            ? 'Understand loan-to-value (LTV), interest drag, liquidation risk, and how borrowing magnifies BOTH gains and losses.'
            : 'Plan pension offsets, inflation-adjusted retirement targets, passive income streams, and withdrawal sustainability.'
        }
      />

      <div className="inline-flex rounded-xl p-1 bg-[#0C0F0D] border border-white/10">
        <button
          type="button"
          onClick={() => setTab('retirement')}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            tab === 'retirement' ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'
          }`}
        >
          <Clock className="w-3.5 h-3.5" /> Retirement &amp; FI
        </button>
        <button
          type="button"
          onClick={() => setTab('leverage')}
          className={`min-h-[38px] px-4 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
            tab === 'leverage' ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60'
          }`}
        >
          <Scale className="w-3.5 h-3.5" /> Leverage &amp; Margin
        </button>
      </div>

      {tab === 'leverage' && (
        <div className="space-y-4">
          <Card accent="gold" className="py-3 px-4 flex items-start gap-2.5 text-xs text-amber-200/90">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <p>
              <strong>Borrowing Risk Warning:</strong> Never borrow to invest without verifying repayment capacity, emergency reserves, and whether you can survive the adverse loss scenario shown below.
            </p>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Leverage Inputs</h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[#FFF3E6]/70">Your Own Equity ({reportingCurrency})
                  <input type="number" value={equity} onChange={(e) => setEquity(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Borrowed Amount ({reportingCurrency})
                  <input type="number" value={borrowed} onChange={(e) => setBorrowed(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Annual Interest (%)
                  <input type="number" step="0.1" value={loanRate} onChange={(e) => setLoanRate(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Price Swing (±%)
                  <input type="number" step="1" value={movePct} onChange={(e) => setMovePct(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
              </div>
              <label className="block text-xs text-[#FFF3E6]/70">Maintenance LTV Threshold (%)
                <input type="number" min={20} max={95} value={maintLtv} onChange={(e) => setMaintLtv(Math.min(95, Math.max(20, Number(e.target.value) || 80)))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
            </Card>

            <Card accent="gold" className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="p-2.5 rounded-xl bg-white/[0.03]">
                  <p className="text-[10px] text-[#FFF3E6]/55">Total Position</p>
                  <p className="font-mono-num text-sm font-semibold text-[#FFF3E6]">{fmt(lev.totalAssetValue)}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03]">
                  <p className="text-[10px] text-[#FFF3E6]/55">Initial LTV</p>
                  <p className="font-mono-num text-sm font-semibold text-[#E5BC4F]">{lev.ltvPct}%</p>
                </div>
                <div className="p-2.5 rounded-xl bg-white/[0.03]">
                  <p className="text-[10px] text-[#FFF3E6]/55">Annual Interest</p>
                  <p className="font-mono-num text-sm font-semibold text-rose-400">{fmt(lev.interestCost)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl bg-[#0B6B3A]/20 border border-[#1FA34A]/40">
                  <p className="text-[11px] text-[#1FA34A] font-semibold">Upside (+{movePct}%)</p>
                  <p className="font-mono-num text-lg font-semibold text-[#FFF3E6] mt-1">{fmt(lev.upsideEndingEquity)}</p>
                  <p className="text-xs text-[#1FA34A] font-mono-num">{lev.upsideRoePct.toFixed(1)}% ROE</p>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40">
                  <p className="text-[11px] text-rose-300 font-semibold">Adverse (-{movePct}%)</p>
                  <p className="font-mono-num text-lg font-semibold text-[#FFF3E6] mt-1">{fmt(lev.adverseEndingEquity)}</p>
                  <p className="text-xs text-rose-400 font-mono-num">{lev.adverseRoePct.toFixed(1)}% ROE</p>
                </div>
              </div>

              <p className="text-xs text-[#FFF3E6]/70">
                {lev.marginCallDropPct !== null ? (
                  <>
                    Liquidation / Margin-call risk: an asset drop of{' '}
                    <span className="font-mono-num font-semibold text-amber-300">{lev.marginCallDropPct.toFixed(1)}%</span>{' '}
                    pushes LTV to {maintLtv}%.
                  </>
                ) : (
                  'Zero borrowed debt — no margin-call liquidation risk.'
                )}
              </p>
            </Card>
          </div>
        </div>
      )}

      {tab === 'retirement' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Retirement Planner</h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[#FFF3E6]/70">Current Age
                  <input type="number" value={currentAge} onChange={(e) => setCurrentAge(Math.max(15, Number(e.target.value) || 30))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Retire Age
                  <input type="number" value={retireAge} onChange={(e) => setRetireAge(Math.max(currentAge + 1, Number(e.target.value) || 60))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Saved Now
                  <input type="number" value={curSavings} onChange={(e) => setCurSavings(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Save / Mo
                  <input type="number" value={monthlySave} onChange={(e) => setMonthlySave(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Return %
                  <input type="number" step="0.5" value={expReturn} onChange={(e) => setExpReturn(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Inflation %
                  <input type="number" step="0.5" value={inflation} onChange={(e) => setInflation(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Goal / Mo (Today)
                  <input type="number" value={desiredMonthly} onChange={(e) => setDesiredMonthly(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Pension / Mo
                  <input type="number" value={pensionMonthly} onChange={(e) => setPensionMonthly(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
              </div>
              <label className="block text-xs text-[#FFF3E6]/70">Safe Withdrawal Rate (%)
                <input type="number" step="0.25" value={swr} onChange={(e) => setSwr(Math.max(1, Number(e.target.value) || 4))} className="mt-1 w-full min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
            </Card>

            <Card accent="emerald" className="lg:col-span-2 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-white/[0.03]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Years Remaining</p>
                  <p className="font-mono-num text-xl font-semibold text-[#FFF3E6]">{ret.yearsToRetirement} yrs</p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Projected Real Nest Egg</p>
                  <p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">{fmt(ret.projectedRealNestEgg)}</p>
                </div>
                <div className="p-3 rounded-xl bg-white/[0.03]">
                  <p className="text-[11px] text-[#FFF3E6]/55">Target Real Nest Egg</p>
                  <p className="font-mono-num text-lg font-semibold text-[#FFF3E6]">{fmt(ret.targetRealNestEgg)}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#FFF3E6]/75">Projected Withdrawal Sustainability</span>
                  <span className="font-mono-num font-semibold text-[#1FA34A]">
                    {ret.sustainableYears >= 60 ? '60+ years' : `${ret.sustainableYears} years`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#FFF3E6]/75">Gap vs Target (Today&apos;s Money)</span>
                  <span className={`font-mono-num font-semibold ${ret.surplusOrShortfallReal >= 0 ? 'text-[#1FA34A]' : 'text-amber-300'}`}>
                    {ret.surplusOrShortfallReal >= 0 ? '+' : ''}
                    {fmt(ret.surplusOrShortfallReal)}
                  </span>
                </div>
                <p className="text-[11px] text-[#FFF3E6]/50">
                  Nominal future value: {fmt(ret.projectedNominalNestEgg)} (discounted for {inflation}% annual inflation).
                </p>
              </div>

              {/* Passive Income Tracker */}
              <div className="pt-3 border-t border-white/[0.08] space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#E5BC4F]">Passive Income Tracker</span>
                  <span className="font-mono-num text-[#1FA34A]">
                    {fmt(personalTotals.totalPassiveMonthly)}/mo ({passiveCoveragePct.toFixed(0)}% of goal)
                  </span>
                </div>
                <WealthBar percent={passiveCoveragePct} tone="emerald" />
                <form onSubmit={handleAddPassive} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <input required placeholder="Source name" value={piName} onChange={(e) => setPiName(e.target.value)} className="min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
                  <select value={piType} onChange={(e) => setPiType(e.target.value as PassiveIncomeItem['sourceType'])} className="min-h-[38px] px-2 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]">
                    <option value="dividend">Dividends</option>
                    <option value="bond_coupon">Bond Coupons</option>
                    <option value="mmf">MMF Yield</option>
                    <option value="rental">Rental Income</option>
                    <option value="pension">Pension</option>
                    <option value="business">Business Distribution</option>
                    <option value="other">Other</option>
                  </select>
                  <input required type="number" step="0.01" placeholder="Monthly amount" value={piAmt} onChange={(e) => setPiAmt(e.target.value)} className="min-h-[38px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs font-mono-num text-[#FFF3E6]" />
                  <button type="submit" className="min-h-[38px] rounded-xl gold-cta text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer">
                    <Plus className="w-3.5 h-3.5" /> Add
                  </button>
                </form>
                <div className="hidden">
                  <select value={piCur} onChange={(e) => setPiCur(e.target.value as CurrencyCode)}>
                    {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
                  </select>
                </div>
                {state.passiveIncomeItems.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                    <span>{p.name} <span className="text-[#FFF3E6]/45 capitalize">· {p.sourceType.replace('_', ' ')}</span></span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono-num text-[#1FA34A]">{fmt(convert(p.monthlyAmount, p.currency, reportingCurrency).convertedAmount)}/mo</span>
                      <button type="button" onClick={() => deletePassiveIncome(p.id)} className="text-[#FFF3E6]/40 hover:text-rose-400 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
