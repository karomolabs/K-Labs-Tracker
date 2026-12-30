import React, { useMemo, useState } from 'react';
import { Briefcase, Plus, Trash2, TrendingUp } from 'lucide-react';
import {
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, formatMoney } from '../lib/currency';
import { calculateFiProgress } from '../lib/financialEngine';
import { Card, EmptyState, ModalSheet, PageHeading, WealthBar } from '../components/ui/Primitives';
import type { AssetCategory, CurrencyCode, LiabilityItem } from '../types/finance';

const PIE_COLORS = ['#1FA34A', '#D4A017', '#3B82F6', '#A855F7', '#F97316', '#EC4899'];

export function WealthManagementView() {
  const { funds, investments, reportingCurrency, hideBalances, convert, metrics } = useFinance();
  const {
    state,
    personalTotals,
    upsertAsset,
    deleteAsset,
    upsertLiability,
    deleteLiability,
  } = useWealth();

  const [scope, setScope] = useState<'personal' | 'business'>('personal');
  const [assetModal, setAssetModal] = useState(false);
  const [liabModal, setLiabModal] = useState(false);

  const [aName, setAName] = useState('');
  const [aCat, setACat] = useState<AssetCategory>('property');
  const [aCur, setACur] = useState<CurrencyCode>(reportingCurrency);
  const [aVal, setAVal] = useState('');
  const [aInst, setAInst] = useState('');

  const [lName, setLName] = useState('');
  const [lCat, setLCat] = useState<LiabilityItem['category']>('loan');
  const [lCur, setLCur] = useState<CurrencyCode>(reportingCurrency);
  const [lBal, setLBal] = useState('');
  const [lLender, setLLender] = useState('');
  const [lRate, setLRate] = useState('');

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const scopedAssets = useMemo(
    () => state.assets.filter((a) => a.scope === scope),
    [state.assets, scope],
  );
  const scopedLiabs = useMemo(
    () => state.liabilities.filter((l) => l.scope === scope),
    [state.liabilities, scope],
  );

  const fundCash = useMemo(
    () => funds.reduce((s, f) => s + convert(f.balance, f.currency, reportingCurrency).convertedAmount, 0),
    [funds, convert, reportingCurrency],
  );
  const trackedInv = useMemo(
    () =>
      investments.reduce(
        (s, i) => s + convert(i.currentValue || i.amountInvested, i.currency, reportingCurrency).convertedAmount,
        0,
      ),
    [investments, convert, reportingCurrency],
  );

  const scopedAssetTotal = scopedAssets.reduce(
    (s, a) => s + convert(a.currentValue, a.currency, reportingCurrency).convertedAmount,
    0,
  );
  const scopedLiabTotal = scopedLiabs.reduce(
    (s, l) => s + convert(l.balance, l.currency, reportingCurrency).convertedAmount,
    0,
  );

  const totalAssets =
    scope === 'personal'
      ? fundCash + trackedInv + personalTotals.kenyanInvestmentsValue + scopedAssetTotal
      : scopedAssetTotal;

  const totalLiabilities =
    scope === 'personal' ? personalTotals.personalLiabilitiesValue : scopedLiabTotal;

  const netWorth = totalAssets - totalLiabilities;

  const fi = useMemo(
    () =>
      calculateFiProgress({
        netWorth,
        monthlyExpenses: Math.max(metrics.monthlyExpenses, 1),
        safeWithdrawalRatePct: 4,
        annualSavings: Math.max(0, (metrics.monthlySavings + metrics.monthlyInvestments) * 12),
        expectedAnnualReturnPct: 10,
      }),
    [netWorth, metrics],
  );

  const diversificationData = useMemo(() => {
    const map = new Map<string, number>();
    if (scope === 'personal') {
      if (fundCash > 0) map.set('Cash & Funds', fundCash);
      if (trackedInv > 0) map.set('Tracked Investments', trackedInv);
      if (personalTotals.kenyanInvestmentsValue > 0) {
        map.set('Kenyan Investments', personalTotals.kenyanInvestmentsValue);
      }
    }
    for (const a of scopedAssets) {
      const label = a.category.charAt(0).toUpperCase() + a.category.slice(1);
      const val = convert(a.currentValue, a.currency, reportingCurrency).convertedAmount;
      map.set(label, (map.get(label) || 0) + val);
    }
    return Array.from(map.entries()).map(([name, value]) => ({ name, value: Math.round(value) }));
  }, [scope, fundCash, trackedInv, personalTotals.kenyanInvestmentsValue, scopedAssets, convert, reportingCurrency]);

  const handleSaveAsset = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(aVal);
    if (!aName.trim() || !Number.isFinite(val) || val < 0) return;
    upsertAsset({
      name: aName.trim(),
      category: aCat,
      currency: aCur,
      currentValue: val,
      institution: aInst.trim() || undefined,
      scope,
    });
    setAName('');
    setAVal('');
    setAInst('');
    setAssetModal(false);
  };

  const handleSaveLiab = (e: React.FormEvent) => {
    e.preventDefault();
    const bal = Number(lBal);
    if (!lName.trim() || !Number.isFinite(bal) || bal < 0) return;
    upsertLiability({
      name: lName.trim(),
      category: lCat,
      currency: lCur,
      balance: bal,
      lender: lLender.trim() || undefined,
      interestRatePct: lRate ? Number(lRate) : undefined,
      scope,
    });
    setLName('');
    setLBal('');
    setLLender('');
    setLRate('');
    setLiabModal(false);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="BALANCE SHEET"
        title="Net Worth &"
        emphasis="Wealth"
        subtitle="Track assets, liabilities, portfolio diversification, and financial independence progress with personal and business wealth separated."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setAssetModal(true)}
              className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Asset
            </button>
            <button
              type="button"
              onClick={() => setLiabModal(true)}
              className="min-h-[40px] px-4 rounded-xl border border-white/15 bg-[#0C0F0D] text-xs font-medium text-[#FFF3E6] flex items-center gap-1.5 cursor-pointer hover:bg-white/5"
            >
              <Plus className="w-4 h-4" /> Add Liability
            </button>
          </div>
        }
      />

      {/* Personal vs Business Toggle */}
      <div className="inline-flex rounded-xl p-1 bg-[#0C0F0D] border border-white/10">
        {(['personal', 'business'] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScope(s)}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-semibold capitalize cursor-pointer flex items-center gap-1.5 ${
              scope === s ? 'bg-[#0B6B3A]/45 text-[#FFF3E6]' : 'text-[#FFF3E6]/60 hover:text-white'
            }`}
          >
            {s === 'business' && <Briefcase className="w-3.5 h-3.5" />}
            {s} Wealth
          </button>
        ))}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card accent="emerald">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Total Assets</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1FA34A] mt-1">{fmt(totalAssets)}</p>
          <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
            {scope === 'personal' ? 'Includes funds, investments & manual assets' : 'Strictly isolated business assets'}
          </p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Total Liabilities</p>
          <p className="font-mono-num text-2xl font-semibold text-rose-400 mt-1">{fmt(totalLiabilities)}</p>
          <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
            {scope === 'personal' ? 'Includes debts, SACCO loans & manual liabilities' : 'Strictly isolated business obligations'}
          </p>
        </Card>
        <Card accent="gold">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Net Worth ({scope})</p>
          <p className="font-mono-num text-2xl font-semibold text-[#E5BC4F] mt-1">{fmt(netWorth)}</p>
          <p className="text-[11px] text-[#FFF3E6]/50 mt-1">Reporting in {reportingCurrency}</p>
        </Card>
      </div>

      {/* Diversification & FI */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Portfolio Diversification</h2>
          {diversificationData.length === 0 ? (
            <p className="text-sm text-[#FFF3E6]/55 py-10 text-center">
              Add assets or funds to visualize your diversification breakdown.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={diversificationData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                      {diversificationData.map((d, i) => (
                        <Cell key={d.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0C0F0D',
                        border: '1px solid rgba(212,160,23,0.4)',
                        borderRadius: '10px',
                        color: '#FFF3E6',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {diversificationData.map((d, i) => {
                  const pct = totalAssets > 0 ? ((d.value / totalAssets) * 100).toFixed(1) : '0';
                  return (
                    <div key={d.name} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-[#FFF3E6]/80 truncate">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        {d.name}
                      </span>
                      <span className="font-mono-num text-[#FFF3E6] shrink-0">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>

        <Card accent="gold" className="space-y-4 flex flex-col justify-center">
          <div className="flex items-center gap-2 text-[#D4A017]">
            <TrendingUp className="w-4 h-4" />
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Financial Independence Target</h2>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#FFF3E6]/70">Progress (4% Safe Withdrawal Rule)</span>
              <span className="font-mono-num text-[#E5BC4F] font-semibold">{fi.progressPct.toFixed(1)}%</span>
            </div>
            <WealthBar percent={fi.progressPct} tone="blend" height="h-3" />
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm pt-2">
            <div>
              <p className="text-[11px] text-[#FFF3E6]/55">FI Number</p>
              <p className="font-mono-num font-semibold text-[#FFF3E6]">{fmt(fi.fiNumber)}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#FFF3E6]/55">Est. Years to FI</p>
              <p className="font-mono-num font-semibold text-[#1FA34A]">
                {fi.estimatedYearsToFi === null ? 'Add savings pace' : `${fi.estimatedYearsToFi} yrs`}
              </p>
            </div>
          </div>
          <p className="text-[11px] text-[#FFF3E6]/50">
            Estimates assume a 10% annual return and your current monthly savings rate. Adjust assumptions in Future Simulator.
          </p>
        </Card>
      </div>

      {/* Assets & Liabilities Lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">
            {scope === 'personal' ? 'Personal' : 'Business'} Assets Register
          </h3>
          {scopedAssets.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="w-5 h-5" />}
              title="No assets registered yet"
              description="Track property, vehicles, business equity, land, or external accounts."
              actionLabel="Add Asset"
              onAction={() => setAssetModal(true)}
            />
          ) : (
            <div className="space-y-2.5">
              {scopedAssets.map((a) => (
                <Card key={a.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#FFF3E6] truncate">{a.name}</p>
                    <p className="text-[11px] text-[#FFF3E6]/55 capitalize">
                      {a.category}{a.institution ? ` · ${a.institution}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-num text-sm font-semibold text-[#1FA34A]">
                      {fmt(a.currentValue, a.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteAsset(a.id)}
                      aria-label="Delete asset"
                      className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">
            {scope === 'personal' ? 'Personal' : 'Business'} Liabilities Register
          </h3>
          {scopedLiabs.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-5 h-5" />}
              title="No manual liabilities"
              description="Record mortgages, credit cards, supplier balances, or business loans."
              actionLabel="Add Liability"
              onAction={() => setLiabModal(true)}
            />
          ) : (
            <div className="space-y-2.5">
              {scopedLiabs.map((l) => (
                <Card key={l.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#FFF3E6] truncate">{l.name}</p>
                    <p className="text-[11px] text-[#FFF3E6]/55 capitalize">
                      {l.category}{l.lender ? ` · ${l.lender}` : ''}{l.interestRatePct ? ` · ${l.interestRatePct}%` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="font-mono-num text-sm font-semibold text-rose-400">
                      {fmt(l.balance, l.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => deleteLiability(l.id)}
                      aria-label="Delete liability"
                      className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <ModalSheet open={assetModal} title={`Add ${scope} asset`} onClose={() => setAssetModal(false)}>
        <form onSubmit={handleSaveAsset} className="space-y-3.5">
          <input required placeholder="Asset name (e.g., Kiambu Plot, Delivery Van)" value={aName} onChange={(e) => setAName(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={aCat} onChange={(e) => setACat(e.target.value as AssetCategory)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="property">Property / Land</option>
              <option value="vehicle">Vehicle</option>
              <option value="business">Business Equity</option>
              <option value="investment">Investment Account</option>
              <option value="sacco">SACCO</option>
              <option value="mmf">Money Market Fund</option>
              <option value="cash">Cash / Bank</option>
              <option value="other">Other</option>
            </select>
            <select value={aCur} onChange={(e) => setACur(e.target.value as CurrencyCode)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <input required type="number" step="0.01" placeholder="Current estimated value" value={aVal} onChange={(e) => setAVal(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          <input placeholder="Institution / Location (optional)" value={aInst} onChange={(e) => setAInst(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Asset</button>
        </form>
      </ModalSheet>

      <ModalSheet open={liabModal} title={`Add ${scope} liability`} onClose={() => setLiabModal(false)}>
        <form onSubmit={handleSaveLiab} className="space-y-3.5">
          <input required placeholder="Liability name (e.g., Mortgage, Credit Card)" value={lName} onChange={(e) => setLName(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={lCat} onChange={(e) => setLCat(e.target.value as LiabilityItem['category'])} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="loan">Loan</option>
              <option value="mortgage">Mortgage</option>
              <option value="credit">Credit Card</option>
              <option value="supplier">Supplier Payable</option>
              <option value="other">Other</option>
            </select>
            <select value={lCur} onChange={(e) => setLCur(e.target.value as CurrencyCode)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input required type="number" step="0.01" placeholder="Outstanding balance" value={lBal} onChange={(e) => setLBal(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" step="0.1" placeholder="Interest % p.a." value={lRate} onChange={(e) => setLRate(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </div>
          <input placeholder="Lender (optional)" value={lLender} onChange={(e) => setLLender(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Liability</button>
        </form>
      </ModalSheet>
    </div>
  );
}
