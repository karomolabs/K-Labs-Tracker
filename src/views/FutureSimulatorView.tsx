import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { formatMoney } from '../lib/currency';
import { calculateWealthScenarios } from '../lib/financialEngine';
import { Card, PageHeading } from '../components/ui/Primitives';

export function FutureSimulatorView() {
  const { reportingCurrency, hideBalances } = useFinance();

  const [initialAmount, setInitialAmount] = useState(150000);
  const [monthlyContribution, setMonthlyContribution] = useState(15000);
  const [irregularBonus, setIrregularBonus] = useState(50000);
  const [annualFeePct, setAnnualFeePct] = useState(1.2);
  const [annualInflationPct, setAnnualInflationPct] = useState(6.0);
  const [conservativeRate, setConservativeRate] = useState(6);
  const [moderateRate, setModerateRate] = useState(11);
  const [optimisticRate, setOptimisticRate] = useState(16);
  const [showReal, setShowReal] = useState(false);

  const fmt = (n: number) => (hideBalances ? '••••••' : formatMoney(n, reportingCurrency));

  const rows = useMemo(
    () =>
      calculateWealthScenarios({
        initialAmount,
        monthlyContribution,
        irregularAnnualBonus: irregularBonus,
        annualFeePct,
        annualInflationPct,
        rates: {
          conservative: conservativeRate,
          moderate: moderateRate,
          optimistic: optimisticRate,
        },
        maxYears: 20,
      }),
    [
      initialAmount,
      monthlyContribution,
      irregularBonus,
      annualFeePct,
      annualInflationPct,
      conservativeRate,
      moderateRate,
      optimisticRate,
    ],
  );

  const chartData = useMemo(
    () =>
      rows.map((r) => ({
        year: `Yr ${r.year}`,
        Conservative: showReal ? r.conservativeReal : r.conservativeNominal,
        Moderate: showReal ? r.moderateReal : r.moderateNominal,
        Optimistic: showReal ? r.optimisticReal : r.optimisticNominal,
        Contributed: r.totalContributed,
      })),
    [rows, showReal],
  );

  const horizons = [1, 5, 10, 20];

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="SCENARIO MODELING"
        title="Future Wealth"
        emphasis="Simulator"
        subtitle="Explore 1, 5, 10, and 20-year wealth scenarios with regular savings, irregular bonuses, fees, and inflation adjustment."
      />

      <Card accent="gold" className="py-3 px-4 text-xs text-[#FFF3E6]/75">
        <strong className="text-[#E5BC4F]">Assumptions Only — Not Guarantees.</strong> Conservative, Moderate, and Optimistic lines show mathematical projections from the annual rates you enter below, net of fees.
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Simulation Inputs</h2>
          <label className="block text-xs text-[#FFF3E6]/70">Starting Amount ({reportingCurrency})
            <input type="number" value={initialAmount} onChange={(e) => setInitialAmount(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </label>
          <label className="block text-xs text-[#FFF3E6]/70">Regular Monthly Savings ({reportingCurrency})
            <input type="number" value={monthlyContribution} onChange={(e) => setMonthlyContribution(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </label>
          <label className="block text-xs text-[#FFF3E6]/70">Annual Irregular Bonus / Side Income
            <input type="number" value={irregularBonus} onChange={(e) => setIrregularBonus(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs text-[#FFF3E6]/70">Annual Fee (%)
              <input type="number" step="0.1" value={annualFeePct} onChange={(e) => setAnnualFeePct(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            </label>
            <label className="text-xs text-[#FFF3E6]/70">Inflation (%)
              <input type="number" step="0.1" value={annualInflationPct} onChange={(e) => setAnnualInflationPct(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/[0.08]">
            <label className="text-[11px] text-[#FFF3E6]/65">Conserv %
              <input type="number" step="0.5" value={conservativeRate} onChange={(e) => setConservativeRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-2.5 rounded-lg bg-[#050505] border border-white/15 text-xs font-mono-num text-[#FFF3E6]" />
            </label>
            <label className="text-[11px] text-[#FFF3E6]/65">Moderate %
              <input type="number" step="0.5" value={moderateRate} onChange={(e) => setModerateRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-2.5 rounded-lg bg-[#050505] border border-white/15 text-xs font-mono-num text-[#FFF3E6]" />
            </label>
            <label className="text-[11px] text-[#FFF3E6]/65">Optimistic %
              <input type="number" step="0.5" value={optimisticRate} onChange={(e) => setOptimisticRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[42px] px-2.5 rounded-lg bg-[#050505] border border-white/15 text-xs font-mono-num text-[#FFF3E6]" />
            </label>
          </div>
        </Card>

        <Card accent="emerald" className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">20-Year Trajectory</h2>
            <button
              type="button"
              onClick={() => setShowReal((v) => !v)}
              className="min-h-[34px] px-3 rounded-lg border border-[#D4A017]/40 text-xs text-[#E5BC4F] cursor-pointer"
            >
              {showReal ? 'Showing Inflation-Adjusted (Real)' : 'Showing Nominal Values'}
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="year" stroke="rgba(255,243,230,0.45)" fontSize={11} />
                <YAxis stroke="rgba(255,243,230,0.45)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0C0F0D',
                    border: '1px solid rgba(212,160,23,0.4)',
                    borderRadius: '10px',
                    color: '#FFF3E6',
                  }}
                />
                <Legend />
                <Line type="monotone" dataKey="Optimistic" stroke="#1FA34A" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="Moderate" stroke="#D4A017" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="Conservative" stroke="#60A5FA" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Contributed" stroke="rgba(255,243,230,0.45)" strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-white/[0.09] text-[#FFF3E6]/55">
                  <th className="py-2 pr-3">Horizon</th>
                  <th className="py-2 px-2">Contributed</th>
                  <th className="py-2 px-2 text-blue-300">Conservative</th>
                  <th className="py-2 px-2 text-[#E5BC4F]">Moderate</th>
                  <th className="py-2 pl-2 text-[#1FA34A]">Optimistic</th>
                </tr>
              </thead>
              <tbody>
                {horizons.map((h) => {
                  const r = rows[h];
                  return (
                    <tr key={h} className="border-b border-white/[0.05] font-mono-num">
                      <td className="py-2.5 pr-3 text-[#FFF3E6] font-sans font-medium">{h} yr{h > 1 ? 's' : ''}</td>
                      <td className="py-2.5 px-2 text-[#FFF3E6]/75">{fmt(r.totalContributed)}</td>
                      <td className="py-2.5 px-2 text-blue-300">{fmt(showReal ? r.conservativeReal : r.conservativeNominal)}</td>
                      <td className="py-2.5 px-2 text-[#E5BC4F]">{fmt(showReal ? r.moderateReal : r.moderateNominal)}</td>
                      <td className="py-2.5 pl-2 text-[#1FA34A]">{fmt(showReal ? r.optimisticReal : r.optimisticNominal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
