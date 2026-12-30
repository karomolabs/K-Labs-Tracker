import React, { useMemo, useState } from 'react';
import { Camera, CheckCircle2, Info, Trash2, TrendingUp } from 'lucide-react';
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
import { formatMoney } from '../lib/currency';
import { Card, PageHeading, WealthBar } from '../components/ui/Primitives';
import { HelpTooltip } from '../components/HelpTooltip';
import type { ValuationTrust } from '../types/finance';

export function AllTimeNetWorthView() {
  const { funds, investments, transactions, reportingCurrency, hideBalances, convert } = useFinance();
  const { state, personalTotals, addNetWorthSnapshot, deleteNetWorthSnapshot } = useWealth();

  const [trustLevel, setTrustLevel] = useState<ValuationTrust>('manual');
  const [snapNote, setSnapNote] = useState('');

  const fmt = (n: number) => (hideBalances ? '••••••' : formatMoney(n, reportingCurrency));

  const currentTotals = useMemo(() => {
    const fundCash = funds.reduce(
      (s, f) => s + convert(f.balance, f.currency, reportingCurrency).convertedAmount,
      0,
    );
    const trackedInv = investments.reduce(
      (s, i) =>
        s +
        convert(i.currentValue || i.amountInvested, i.currency, reportingCurrency).convertedAmount,
      0,
    );
    const totalAssets =
      fundCash + trackedInv + personalTotals.kenyanInvestmentsValue + personalTotals.extraAssetsValue;
    const totalLiabilities = personalTotals.personalLiabilitiesValue;
    const netWorth = totalAssets - totalLiabilities;

    // Count excluded internal transfers for transparency
    const transferCount = transactions.filter((t) => t.type === 'transfer').length;

    const firstTxDate =
      transactions.length > 0
        ? [...transactions].sort((a, b) => a.date.localeCompare(b.date))[0].date
        : new Date().toISOString().slice(0, 10);

    const totalDebtOrig = state.debts
      .filter((d) => d.direction === 'owed_by_me')
      .reduce((s, d) => s + convert(d.originalAmount, d.currency, reportingCurrency).convertedAmount, 0);
    const totalDebtReduced = Math.max(0, totalDebtOrig - personalTotals.totalDebtsOwedByMe);

    return {
      fundCash,
      trackedInv,
      totalAssets,
      totalLiabilities,
      netWorth,
      transferCount,
      firstTxDate,
      totalDebtReduced,
    };
  }, [funds, investments, transactions, personalTotals, convert, reportingCurrency, state.debts]);

  const history = useMemo(() => {
    const convertedSnaps = state.netWorthSnapshots.map((sn) => ({
      id: sn.id,
      date: sn.date,
      netWorth: convert(sn.netWorth, sn.currency, reportingCurrency).convertedAmount,
      assets: convert(sn.totalAssets, sn.currency, reportingCurrency).convertedAmount,
      liabilities: convert(sn.totalLiabilities, sn.currency, reportingCurrency).convertedAmount,
      trustLevel: sn.trustLevel,
      exchangeRateNote: sn.exchangeRateNote,
      note: sn.note,
    }));

    const initial = convertedSnaps.length > 0 ? convertedSnaps[0].netWorth : currentTotals.netWorth;
    const highest = Math.max(
      currentTotals.netWorth,
      ...convertedSnaps.map((s) => s.netWorth),
    );
    const lifetimeGrowth = currentTotals.netWorth - initial;

    // Monthly & annual growth from nearest snapshot
    const today = new Date();
    const d30 = new Date(today);
    d30.setDate(today.getDate() - 30);
    const d365 = new Date(today);
    d365.setFullYear(today.getFullYear() - 1);

    const refMonthly = [...convertedSnaps].reverse().find((s) => s.date <= d30.toISOString().slice(0, 10));
    const refAnnual = [...convertedSnaps].reverse().find((s) => s.date <= d365.toISOString().slice(0, 10));

    return {
      snaps: convertedSnaps,
      initial,
      highest,
      lifetimeGrowth,
      monthlyGrowth: refMonthly ? currentTotals.netWorth - refMonthly.netWorth : null,
      annualGrowth: refAnnual ? currentTotals.netWorth - refAnnual.netWorth : null,
      chartSeries: [
        ...convertedSnaps.map((s) => ({ date: s.date, NetWorth: Math.round(s.netWorth), Assets: Math.round(s.assets) })),
        { date: 'Today', NetWorth: Math.round(currentTotals.netWorth), Assets: Math.round(currentTotals.totalAssets) },
      ],
    };
  }, [state.netWorthSnapshots, currentTotals, convert, reportingCurrency]);

  const handleSaveSnapshot = () => {
    const rateSample = convert(1, 'USD', reportingCurrency);
    addNetWorthSnapshot({
      date: new Date().toISOString().slice(0, 10),
      currency: reportingCurrency,
      exchangeRateNote: `1 USD = ${rateSample.rate.toFixed(2)} ${reportingCurrency} (${rateSample.source})`,
      totalAssets: currentTotals.totalAssets,
      totalLiabilities: currentTotals.totalLiabilities,
      netWorth: currentTotals.netWorth,
      realisedGains: personalTotals.realisedStockProfit,
      unrealisedGains: personalTotals.unrealisedStockProfit,
      trustLevel,
      note: snapNote.trim() || undefined,
    });
    setSnapNote('');
  };

  const assetSharePct =
    currentTotals.totalAssets + currentTotals.totalLiabilities > 0
      ? (currentTotals.totalAssets / (currentTotals.totalAssets + currentTotals.totalLiabilities)) * 100
      : 100;

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="LIFETIME LEDGER"
        title="All-Time Net Worth"
        emphasis="Engine"
        subtitle="NET WORTH = TOTAL ASSETS − TOTAL LIABILITIES. Internal account transfers are excluded so moving your own money never counts as new wealth."
      />

      {/* Valuation Integrity & Transfers Rule Banner */}
      <Card accent="emerald" className="py-3 px-4 flex items-start gap-2.5 text-xs text-[#FFF3E6]/75">
        <Info className="w-4 h-4 text-[#1FA34A] shrink-0 mt-0.5" />
        <p>
          Tracking since <strong className="text-[#FFF3E6]">{currentTotals.firstTxDate}</strong> · Reporting currency{' '}
          <strong className="text-[#FFF3E6]">{reportingCurrency}</strong> ·{' '}
          <strong className="text-[#1FA34A]">{currentTotals.transferCount}</strong> internal account transfer(s) safely excluded from wealth creation.
        </p>
      </Card>

      {/* Core KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card accent="gold">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Current Net Worth</p>
          <p className="font-mono-num text-2xl font-semibold text-[#E5BC4F] mt-1">{fmt(currentTotals.netWorth)}</p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Initial Snapshot</p>
          <p className="font-mono-num text-xl font-semibold text-[#FFF3E6] mt-1">{fmt(history.initial)}</p>
        </Card>
        <Card accent="emerald">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Highest Recorded</p>
          <p className="font-mono-num text-xl font-semibold text-[#1FA34A] mt-1">{fmt(history.highest)}</p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Lifetime Growth</p>
          <p className={`font-mono-num text-xl font-semibold mt-1 ${history.lifetimeGrowth >= 0 ? 'text-[#1FA34A]' : 'text-rose-400'}`}>
            {history.lifetimeGrowth >= 0 ? '+' : ''}
            {fmt(history.lifetimeGrowth)}
          </p>
        </Card>
      </div>

      {/* Gains, Debt Reduction, Monthly/Annual */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
        <Card className="p-4">
          <p className="text-[#FFF3E6]/55">Realised Gains (Stocks)</p>
          <p className="font-mono-num text-base font-semibold text-[#1FA34A] mt-1">{fmt(personalTotals.realisedStockProfit)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[#FFF3E6]/55">Unrealised Gains / Losses</p>
          <p className={`font-mono-num text-base font-semibold mt-1 ${personalTotals.unrealisedStockProfit >= 0 ? 'text-[#E5BC4F]' : 'text-rose-400'}`}>
            {fmt(personalTotals.unrealisedStockProfit)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[#FFF3E6]/55">Debt Reduced</p>
          <p className="font-mono-num text-base font-semibold text-[#1FA34A] mt-1">{fmt(currentTotals.totalDebtReduced)}</p>
        </Card>
        <Card className="p-4">
          <p className="text-[#FFF3E6]/55">Monthly / Annual Delta</p>
          <p className="font-mono-num text-sm font-semibold text-[#FFF3E6] mt-1">
            {history.monthlyGrowth === null ? 'Need 30d snap' : fmt(history.monthlyGrowth)} /{' '}
            {history.annualGrowth === null ? 'Need 1y snap' : fmt(history.annualGrowth)}
          </p>
        </Card>
      </div>

      {/* Asset vs Liability Ratio + Historical Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
            Assets vs Liabilities <HelpTooltip termId="net_worth" />
          </h2>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-[#FFF3E6]/75">Total Assets</span>
              <span className="font-mono-num text-[#1FA34A] font-semibold">{fmt(currentTotals.totalAssets)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#FFF3E6]/75">Total Liabilities</span>
              <span className="font-mono-num text-rose-400 font-semibold">{fmt(currentTotals.totalLiabilities)}</span>
            </div>
            <WealthBar percent={assetSharePct} tone="blend" height="h-3" />
            <p className="text-[11px] text-[#FFF3E6]/50">
              Assets represent {assetSharePct.toFixed(1)}% of gross balance sheet.
            </p>
          </div>

          <div className="pt-3 border-t border-white/[0.08] space-y-2.5">
            <p className="text-xs font-semibold text-[#E5BC4F] flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5" /> Record Historical Snapshot
            </p>
            <select
              value={trustLevel}
              onChange={(e) => setTrustLevel(e.target.value as ValuationTrust)}
              className="w-full min-h-[38px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]"
            >
              <option value="verified">Verified Balance (Statement Checked)</option>
              <option value="estimate">Estimated Valuation</option>
              <option value="manual">Manual Entry</option>
            </select>
            <input
              value={snapNote}
              onChange={(e) => setSnapNote(e.target.value)}
              placeholder="Snapshot note (e.g., Q4 review)"
              className="w-full min-h-[38px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]"
            />
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="w-full min-h-[40px] rounded-xl gold-cta text-xs font-semibold cursor-pointer"
            >
              Save Today&apos;s Snapshot
            </button>
          </div>
        </Card>

        <Card accent="gold" className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#D4A017]" /> Historical Net Worth Curve
            </h2>
            <span className="text-[11px] text-[#FFF3E6]/50">{history.snaps.length} saved snapshot(s)</span>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history.chartSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" stroke="rgba(255,243,230,0.45)" fontSize={11} />
                <YAxis stroke="rgba(255,243,230,0.45)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0C0F0D',
                    border: '1px solid rgba(212,160,23,0.4)',
                    borderRadius: '10px',
                    color: '#FFF3E6',
                  }}
                />
                <Area type="monotone" dataKey="Assets" stroke="#1FA34A" fill="#1FA34A" fillOpacity={0.14} />
                <Area type="monotone" dataKey="NetWorth" name="Net Worth" stroke="#D4A017" fill="#D4A017" fillOpacity={0.22} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Snapshot Ledger */}
      {history.snaps.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">Historical Valuation Snapshots</h3>
          {[...history.snaps].reverse().map((s) => (
            <Card key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-[#FFF3E6] flex items-center gap-2">
                  {s.date}
                  <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md border ${
                    s.trustLevel === 'verified'
                      ? 'border-[#1FA34A]/50 text-[#1FA34A]'
                      : s.trustLevel === 'estimate'
                      ? 'border-amber-400/50 text-amber-300'
                      : 'border-[#D4A017]/50 text-[#E5BC4F]'
                  }`}>
                    {s.trustLevel === 'verified' && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                    {s.trustLevel}
                  </span>
                </p>
                <p className="text-[11px] text-[#FFF3E6]/55 mt-0.5">
                  {s.exchangeRateNote}{s.note ? ` · ${s.note}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-sm font-semibold text-[#E5BC4F]">{fmt(s.netWorth)}</span>
                <button type="button" onClick={() => deleteNetWorthSnapshot(s.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
