import React, { useMemo, useState } from 'react';
import { Briefcase, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { calculateCompanyValuation } from '../lib/financialEngine';
import { CURRENCIES, formatMoney } from '../lib/currency';
import { Card, EmptyState, ModalSheet, PageHeading } from '../components/ui/Primitives';
import type { BusinessEntryType, CurrencyCode } from '../types/finance';

export function BusinessFinanceView() {
  const { reportingCurrency, hideBalances, convert } = useFinance();
  const {
    state,
    upsertBusinessAccount,
    deleteBusinessAccount,
    upsertBusinessRecord,
    toggleBusinessSettled,
    deleteBusinessRecord,
    upsertBusinessEntity,
    deleteBusinessEntity,
  } = useWealth();

  const [accModal, setAccModal] = useState(false);
  const [recModal, setRecModal] = useState(false);
  const [entModal, setEntModal] = useState(false);

  const [entName, setEntName] = useState('');
  const [entSector, setEntSector] = useState('');
  const [entOwn, setEntOwn] = useState('100');
  const [entShares, setEntShares] = useState('1000');
  const [entRev, setEntRev] = useState('');
  const [entProfit, setEntProfit] = useState('');
  const [entAssets, setEntAssets] = useState('');
  const [entLiab, setEntLiab] = useState('');
  const [entDiv, setEntDiv] = useState('0');

  const [accName, setAccName] = useState('');
  const [accCur, setAccCur] = useState<CurrencyCode>(reportingCurrency);
  const [accBal, setAccBal] = useState('0');

  const [recAccId, setRecAccId] = useState('');
  const [recType, setRecType] = useState<BusinessEntryType>('revenue');
  const [recTitle, setRecTitle] = useState('');
  const [recParty, setRecParty] = useState('');
  const [recAmt, setRecAmt] = useState('');
  const [recCur, setRecCur] = useState<CurrencyCode>(reportingCurrency);
  const [recDate, setRecDate] = useState(new Date().toISOString().slice(0, 10));
  const [recSettled, setRecSettled] = useState(true);

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const pnl = useMemo(() => {
    let revenue = 0;
    let expenses = 0;
    let inventory = 0;
    let suppliers = 0;
    let receivables = 0;
    let reserves = 0;
    for (const r of state.businessRecords) {
      const v = convert(r.amount, r.currency, reportingCurrency).convertedAmount;
      if (r.type === 'revenue') revenue += v;
      else if (r.type === 'expense' || r.type === 'operating_cost') expenses += v;
      else if (r.type === 'inventory') inventory += v;
      else if (r.type === 'supplier_payment') suppliers += v;
      else if (r.type === 'customer_receivable' && !r.settled) receivables += v;
      else if (r.type === 'business_saving' || r.type === 'business_investment') reserves += v;
    }
    const netProfit = revenue - expenses - inventory - suppliers;
    return { revenue, expenses, inventory, suppliers, receivables, reserves, netProfit };
  }, [state.businessRecords, convert, reportingCurrency]);

  const handleSaveAcc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accName.trim()) return;
    upsertBusinessAccount({
      name: accName.trim(),
      currency: accCur,
      openingBalance: Number(accBal) || 0,
    });
    setAccName('');
    setAccBal('0');
    setAccModal(false);
  };

  const handleSaveRec = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(recAmt);
    const chosenAcc = recAccId || state.businessAccounts[0]?.id || 'default_biz';
    if (!recTitle.trim() || !Number.isFinite(amt) || amt <= 0) return;
    upsertBusinessRecord({
      accountId: chosenAcc,
      type: recType,
      title: recTitle.trim(),
      counterparty: recParty.trim() || undefined,
      amount: amt,
      currency: recCur,
      date: recDate,
      settled: recSettled,
    });
    setRecTitle('');
    setRecParty('');
    setRecAmt('');
    setRecModal(false);
  };

  const handleSaveEntity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entName.trim()) return;
    upsertBusinessEntity({
      name: entName.trim(),
      sector: entSector.trim() || 'General',
      currency: reportingCurrency,
      ownershipPct: Math.min(100, Math.max(0, Number(entOwn) || 100)),
      totalShares: Number(entShares) || 0,
      annualRevenueEst: Number(entRev) || 0,
      annualProfitEst: Number(entProfit) || 0,
      totalAssetsEst: Number(entAssets) || 0,
      totalLiabilitiesEst: Number(entLiab) || 0,
      dividendsPaidYtd: Number(entDiv) || 0,
    });
    setEntName('');
    setEntSector('');
    setEntRev('');
    setEntProfit('');
    setEntAssets('');
    setEntLiab('');
    setEntDiv('0');
    setEntModal(false);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="SEPARATED LEDGER"
        title="Business Finance"
        emphasis="Mode"
        subtitle="Revenue, operating costs, inventory, supplier payments, customer receivables, and P&L — strictly separated from personal records."
        action={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEntModal(true)}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#D4A017]/40 bg-[#0C0F0D] text-xs font-medium text-[#E5BC4F] cursor-pointer"
            >
              + Company / Valuation
            </button>
            <button
              type="button"
              onClick={() => setAccModal(true)}
              className="min-h-[40px] px-3.5 rounded-xl border border-white/15 bg-[#0C0F0D] text-xs font-medium text-[#FFF3E6] cursor-pointer"
            >
              + Business Account
            </button>
            <button
              type="button"
              onClick={() => setRecModal(true)}
              className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Log Entry
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card accent="emerald">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Revenue</p>
          <p className="font-mono-num text-xl font-semibold text-[#1FA34A] mt-1">{fmt(pnl.revenue)}</p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Costs &amp; Inventory</p>
          <p className="font-mono-num text-xl font-semibold text-rose-400 mt-1">{fmt(pnl.expenses + pnl.inventory + pnl.suppliers)}</p>
        </Card>
        <Card accent="gold">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Net P&amp;L</p>
          <p className={`font-mono-num text-xl font-semibold mt-1 ${pnl.netProfit >= 0 ? 'text-[#E5BC4F]' : 'text-rose-400'}`}>
            {fmt(pnl.netProfit)}
          </p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Unpaid Receivables</p>
          <p className="font-mono-num text-xl font-semibold text-amber-300 mt-1">{fmt(pnl.receivables)}</p>
        </Card>
      </div>

      {state.businessAccounts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {state.businessAccounts.map((acc) => (
            <Card key={acc.id} className="p-4 flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-[#FFF3E6]">{acc.name}</p>
                <p className="text-[11px] text-[#FFF3E6]/55">Opening: {fmt(acc.openingBalance, acc.currency)}</p>
              </div>
              <button type="button" onClick={() => deleteBusinessAccount(acc.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </Card>
          ))}
        </div>
      )}

      {state.businessEntities.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">
            Business Ownership &amp; Educational Valuation
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {state.businessEntities.map((ent) => {
              const val = calculateCompanyValuation({
                annualRevenue: ent.annualRevenueEst,
                annualNetProfit: ent.annualProfitEst,
                totalAssets: ent.totalAssetsEst,
                totalLiabilities: ent.totalLiabilitiesEst,
              });
              const myStakeLow = (val.illustrativeRangeLow * ent.ownershipPct) / 100;
              const myStakeHigh = (val.illustrativeRangeHigh * ent.ownershipPct) / 100;
              return (
                <Card key={ent.id} accent="gold" className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#FFF3E6]">
                        {ent.name} <span className="text-[10px] text-[#D4A017] ml-1">{ent.sector}</span>
                      </p>
                      <p className="text-[11px] text-[#FFF3E6]/55">
                        Ownership: {ent.ownershipPct}% · Shares: {ent.totalShares} · Dividends YTD: {fmt(ent.dividendsPaidYtd, ent.currency)}
                      </p>
                    </div>
                    <button type="button" onClick={() => deleteBusinessEntity(ent.id)} className="text-[#FFF3E6]/40 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[11px] pt-2 border-t border-white/[0.07]">
                    <div><p className="text-[#FFF3E6]/50">Book Value</p><p className="font-mono-num text-[#FFF3E6]">{fmt(val.bookValue, ent.currency)}</p></div>
                    <div><p className="text-[#FFF3E6]/50">Earnings (6x)</p><p className="font-mono-num text-[#1FA34A]">{fmt(val.earningsValuation, ent.currency)}</p></div>
                    <div><p className="text-[#FFF3E6]/50">5y DCF Est.</p><p className="font-mono-num text-[#E5BC4F]">{fmt(val.simpleDcf5Yr, ent.currency)}</p></div>
                  </div>
                  <p className="text-[10px] text-[#FFF3E6]/55">
                    Illustrative {ent.ownershipPct}% stake range: {fmt(myStakeLow, ent.currency)} – {fmt(myStakeHigh, ent.currency)} (educational estimate only).
                  </p>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {state.businessRecords.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="w-5 h-5" />}
          title="No business entries yet"
          description="Log sales, operating costs, inventory purchases, supplier payments, or unpaid customer debts without mixing personal spending."
          actionLabel="Log First Entry"
          onAction={() => setRecModal(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {state.businessRecords.map((r) => {
            const isIn = r.type === 'revenue' || r.type === 'customer_receivable';
            return (
              <Card key={r.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button type="button" onClick={() => toggleBusinessSettled(r.id)} className="mt-0.5 cursor-pointer shrink-0" aria-label="Toggle settled">
                    {r.settled ? <CheckCircle2 className="w-4 h-4 text-[#1FA34A]" /> : <Circle className="w-4 h-4 text-amber-400" />}
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#FFF3E6] truncate">{r.title}</p>
                    <p className="text-[11px] text-[#FFF3E6]/55 capitalize">
                      {r.type.replace(/_/g, ' ')} · {r.date}{r.counterparty ? ` · ${r.counterparty}` : ''} · {r.settled ? 'Settled' : 'Pending'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`font-mono-num text-sm font-semibold ${isIn ? 'text-[#1FA34A]' : 'text-rose-400'}`}>
                    {fmt(r.amount, r.currency)}
                  </span>
                  <button type="button" onClick={() => deleteBusinessRecord(r.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalSheet open={accModal} title="Add Business Account" onClose={() => setAccModal(false)}>
        <form onSubmit={handleSaveAcc} className="space-y-3">
          <input required placeholder="Account name (e.g., Shop Till, Business Bank)" value={accName} onChange={(e) => setAccName(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={accCur} onChange={(e) => setAccCur(e.target.value as CurrencyCode)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
            <input type="number" step="0.01" placeholder="Opening balance" value={accBal} onChange={(e) => setAccBal(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </div>
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Create Account</button>
        </form>
      </ModalSheet>

      <ModalSheet open={recModal} title="Log Business Entry" onClose={() => setRecModal(false)}>
        <form onSubmit={handleSaveRec} className="space-y-3">
          <select value={recType} onChange={(e) => setRecType(e.target.value as BusinessEntryType)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
            <option value="revenue">Revenue / Sales</option>
            <option value="expense">Business Expense</option>
            <option value="operating_cost">Operating Cost</option>
            <option value="inventory">Inventory Purchase</option>
            <option value="supplier_payment">Supplier Payment</option>
            <option value="customer_receivable">Customer Receivable (Owed to Business)</option>
            <option value="business_saving">Business Savings</option>
            <option value="business_investment">Business Investment</option>
          </select>
          <input required placeholder="Description" value={recTitle} onChange={(e) => setRecTitle(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="number" step="0.01" placeholder="Amount" value={recAmt} onChange={(e) => setRecAmt(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <select value={recCur} onChange={(e) => setRecCur(e.target.value as CurrencyCode)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
            <input placeholder="Customer / Supplier" value={recParty} onChange={(e) => setRecParty(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input type="date" value={recDate} onChange={(e) => setRecDate(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          </div>
          {state.businessAccounts.length > 0 && (
            <select value={recAccId} onChange={(e) => setRecAccId(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {state.businessAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          )}
          <label className="inline-flex items-center gap-2 text-xs text-[#FFF3E6]/75 cursor-pointer">
            <input type="checkbox" checked={recSettled} onChange={(e) => setRecSettled(e.target.checked)} className="accent-[#1FA34A]" />
            Cash settled
          </label>
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Business Entry</button>
        </form>
      </ModalSheet>

      <ModalSheet open={entModal} title="Add Business Entity & Valuation" onClose={() => setEntModal(false)}>
        <form onSubmit={handleSaveEntity} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Company / Business Name" value={entName} onChange={(e) => setEntName(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input placeholder="Sector (e.g., Retail, Agri)" value={entSector} onChange={(e) => setEntSector(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input type="number" step="0.1" placeholder="Ownership %" value={entOwn} onChange={(e) => setEntOwn(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" placeholder="Total Shares" value={entShares} onChange={(e) => setEntShares(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" placeholder="Annual Revenue Est." value={entRev} onChange={(e) => setEntRev(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" placeholder="Annual Net Profit Est." value={entProfit} onChange={(e) => setEntProfit(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" placeholder="Company Assets Est." value={entAssets} onChange={(e) => setEntAssets(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" placeholder="Company Liabilities Est." value={entLiab} onChange={(e) => setEntLiab(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </div>
          <input type="number" placeholder="Dividends Paid YTD" value={entDiv} onChange={(e) => setEntDiv(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Company &amp; Estimate Value</button>
        </form>
      </ModalSheet>
    </div>
  );
}
