import React, { useMemo, useState } from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { formatMoney } from '../lib/currency';
import { calculateEmergencyFund } from '../lib/financialEngine';
import { Card, PageHeading, ProgressRing, WealthBar } from '../components/ui/Primitives';

const ESSENTIAL_KEYWORDS = ['rent', 'food', 'grocer', 'water', 'electric', 'power', 'transport', 'health', 'medical', 'school', 'fuel', 'utility'];

export function EmergencyPlannerView() {
  const {
    transactions,
    funds,
    reportingCurrency,
    hideBalances,
    profile,
    convert,
    toggleSurvivalMode,
  } = useFinance();
  const { state, setEssentialMonthlyOverride } = useWealth();

  const [targetMonths, setTargetMonths] = useState(6);

  const fmt = (n: number) => (hideBalances ? '••••••' : formatMoney(n, reportingCurrency));

  const autoEssentialMonthly = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    const cutoffStr = cutoff.toISOString().slice(0, 10);
    let total = 0;
    for (const tx of transactions) {
      if (tx.type !== 'expense' || tx.date < cutoffStr) continue;
      const hay = `${tx.category} ${tx.title}`.toLowerCase();
      if (ESSENTIAL_KEYWORDS.some((k) => hay.includes(k))) {
        total += convert(tx.amount, tx.currency, reportingCurrency).convertedAmount;
      }
    }
    if (total === 0) {
      // Fall back to all recent monthly expenses if categories aren't tagged with essential keywords
      for (const tx of transactions) {
        if (tx.type !== 'expense' || tx.date < cutoffStr) continue;
        total += convert(tx.amount, tx.currency, reportingCurrency).convertedAmount;
      }
    }
    return Math.round(total / 3);
  }, [transactions, convert, reportingCurrency]);

  const emergencySavings = useMemo(
    () =>
      funds
        .filter((f) => f.category === 'emergency' || f.name.toLowerCase().includes('emergency'))
        .reduce((s, f) => s + convert(f.balance, f.currency, reportingCurrency).convertedAmount, 0),
    [funds, convert, reportingCurrency],
  );

  const essentialMonthly = state.essentialMonthlyOverride ?? autoEssentialMonthly;

  const plan = useMemo(
    () =>
      calculateEmergencyFund({
        monthlyEssentialExpenses: essentialMonthly,
        currentSavings: emergencySavings,
        targetMonths,
      }),
    [essentialMonthly, emergencySavings, targetMonths],
  );

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="RESILIENCE & RUNWAY"
        title="Emergency Fund"
        emphasis="Planner"
        subtitle="Built from your actual essential monthly spending with direct Survival Mode integration."
        action={
          <button
            type="button"
            onClick={toggleSurvivalMode}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 border cursor-pointer ${
              profile?.survivalMode
                ? 'bg-amber-500/20 border-amber-400/55 text-amber-200'
                : 'bg-[#0C0F0D] border-[#1FA34A]/45 text-[#1FA34A]'
            }`}
          >
            {profile?.survivalMode ? <ShieldAlert className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
            {profile?.survivalMode ? 'Survival Mode Active' : 'Enable Survival Mode'}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card accent="emerald" className="flex flex-col items-center justify-center text-center gap-3">
          <ProgressRing
            percent={plan.coveragePct}
            size={140}
            stroke={11}
            label={`${plan.monthsCovered.toFixed(1)} mo`}
            sublabel={`of ${targetMonths} mo`}
          />
          <div>
            <p className="text-xs text-[#FFF3E6]/60">Current Emergency Savings</p>
            <p className="font-mono-num text-2xl font-semibold text-[#FFF3E6]">{fmt(emergencySavings)}</p>
          </div>
        </Card>

        <Card accent="gold" className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="text-xs text-[#FFF3E6]/75">
              Essential Monthly Expenses ({reportingCurrency})
              <input
                type="number"
                min={0}
                value={state.essentialMonthlyOverride ?? autoEssentialMonthly}
                onChange={(e) => {
                  const v = e.target.value;
                  setEssentialMonthlyOverride(v === '' ? null : Math.max(0, Number(v) || 0));
                }}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
              />
              <span className="text-[10px] text-[#FFF3E6]/45 block mt-1">
                Auto-estimated from your last 90 days: {fmt(autoEssentialMonthly)}/mo
              </span>
            </label>
            <label className="text-xs text-[#FFF3E6]/75">
              Target Runway (Months)
              <select
                value={targetMonths}
                onChange={(e) => setTargetMonths(Number(e.target.value))}
                className="mt-1 w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]"
              >
                <option value={3}>3 Months (Starter)</option>
                <option value={6}>6 Months (Recommended)</option>
                <option value={9}>9 Months (Irregular Income)</option>
                <option value={12}>12 Months (Full Fortress)</option>
              </select>
            </label>
          </div>

          <div className="space-y-2 pt-2">
            <div className="flex justify-between text-xs">
              <span className="text-[#FFF3E6]/75">Progress to {targetMonths}-month target</span>
              <span className="font-mono-num text-[#E5BC4F]">{plan.coveragePct.toFixed(1)}%</span>
            </div>
            <WealthBar percent={plan.coveragePct} tone="blend" height="h-3" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <p className="text-[11px] text-[#FFF3E6]/55">Target Reserve</p>
              <p className="font-mono-num text-base font-semibold text-[#FFF3E6]">{fmt(plan.targetAmount)}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <p className="text-[11px] text-[#FFF3E6]/55">Remaining Gap</p>
              <p className="font-mono-num text-base font-semibold text-amber-400">{fmt(plan.remainingTarget)}</p>
            </div>
            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <p className="text-[11px] text-[#FFF3E6]/55">Suggested / Mo (12m)</p>
              <p className="font-mono-num text-base font-semibold text-[#1FA34A]">{fmt(plan.suggestedMonthly12m)}</p>
            </div>
          </div>
          {state.essentialMonthlyOverride !== null && (
            <button
              type="button"
              onClick={() => setEssentialMonthlyOverride(null)}
              className="text-xs text-[#D4A017] hover:underline cursor-pointer"
            >
              Reset to auto-estimated monthly essentials
            </button>
          )}
        </Card>
      </div>

      <Card className="space-y-2">
        <h3 className="font-display text-lg font-semibold text-[#FFF3E6]">Survival Mode Guidance</h3>
        <p className="text-xs text-[#FFF3E6]/70 leading-relaxed">
          When cash flow drops unexpectedly or your emergency coverage falls below 3 months, turn on <strong className="text-[#E5BC4F]">Survival Mode</strong>.
          It focuses your dashboard on preserving essentials ({fmt(essentialMonthly)}/month), daily runway ({fmt(essentialMonthly / 30)}/day), and pausing non-essential goals until income stabilizes.
        </p>
      </Card>
    </div>
  );
}
