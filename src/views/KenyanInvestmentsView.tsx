import React, { useState } from 'react';
import { AlertCircle, Plus, Trash2 } from 'lucide-react';
import { useWealth } from '../context/WealthContext';
import { formatMoney } from '../lib/currency';
import { calculateTreasuryBill, calculateTreasuryBond } from '../lib/financialEngine';
import { Card, PageHeading } from '../components/ui/Primitives';
import { HelpTooltip } from '../components/HelpTooltip';

type KenyaTab = 'tbills' | 'tbonds' | 'saccos' | 'mmfs' | 'stocks';

export function KenyanInvestmentsView() {
  const {
    state,
    upsertTbillBond,
    deleteTbillBond,
    upsertSacco,
    deleteSacco,
    upsertMmf,
    deleteMmf,
    upsertHolding,
    deleteHolding,
  } = useWealth();

  const [tab, setTab] = useState<KenyaTab>('tbills');

  // T-Bill calculator / entry
  const [tbCode, setTbCode] = useState('TBILL-91');
  const [tbFace, setTbFace] = useState(100000);
  const [tbRate, setTbRate] = useState(15);
  const [tbDays, setTbDays] = useState(91);
  const [tbWht, setTbWht] = useState(15);

  // T-Bond calculator / entry
  const [bdCode, setBdCode] = useState('FXD1/2026/10');
  const [bdFace, setBdFace] = useState(100000);
  const [bdCoupon, setBdCoupon] = useState(14);
  const [bdYears, setBdYears] = useState(10);
  const [bdPrice, setBdPrice] = useState(100000);
  const [bdWht, setBdWht] = useState(10);

  // SACCO form
  const [scName, setScName] = useState('');
  const [scShares, setScShares] = useState('');
  const [scDeposits, setScDeposits] = useState('');
  const [scMonthly, setScMonthly] = useState('');
  const [scDiv, setScDiv] = useState('');
  const [scLoan, setScLoan] = useState('');
  const [scRate, setScRate] = useState('12');

  // MMF form
  const [mmfProv, setMmfProv] = useState('');
  const [mmfDep, setMmfDep] = useState('');
  const [mmfWdr, setMmfWdr] = useState('');
  const [mmfVal, setMmfVal] = useState('');
  const [mmfYield, setMmfYield] = useState('');
  const [mmfFee, setMmfFee] = useState('2');

  // Stock / ETF form
  const [stSym, setStSym] = useState('');
  const [stName, setStName] = useState('');
  const [stExch, setStExch] = useState('NSE');
  const [stType, setStType] = useState<'stock' | 'etf'>('stock');
  const [stShares, setStShares] = useState('');
  const [stBuy, setStBuy] = useState('');
  const [stCurr, setStCurr] = useState('');
  const [stRealised, setStRealised] = useState('0');

  const tbCalc = calculateTreasuryBill({
    faceValue: tbFace,
    annualDiscountRatePct: tbRate,
    days: tbDays,
    withholdingTaxPct: tbWht,
  });

  const bdCalc = calculateTreasuryBond({
    faceValue: bdFace,
    annualCouponRatePct: bdCoupon,
    yearsToMaturity: bdYears,
    marketPrice: bdPrice,
    withholdingTaxPct: bdWht,
  });

  const saveTbill = () => {
    const today = new Date();
    const mat = new Date(today);
    mat.setDate(today.getDate() + tbDays);
    upsertTbillBond({
      kind: 'tbill',
      issueCode: tbCode.trim() || `TBILL-${tbDays}`,
      currency: 'KES',
      faceValue: tbFace,
      ratePct: tbRate,
      tenorDaysOrYears: tbDays,
      purchasePrice: tbCalc.purchasePrice,
      withholdingTaxPct: tbWht,
      purchaseDate: today.toISOString().slice(0, 10),
      maturityDate: mat.toISOString().slice(0, 10),
    });
  };

  const saveTbond = () => {
    const today = new Date();
    const mat = new Date(today);
    mat.setFullYear(today.getFullYear() + Math.round(bdYears));
    upsertTbillBond({
      kind: 'tbond',
      issueCode: bdCode.trim() || `TBOND-${bdYears}Y`,
      currency: 'KES',
      faceValue: bdFace,
      ratePct: bdCoupon,
      tenorDaysOrYears: bdYears,
      purchasePrice: bdPrice,
      withholdingTaxPct: bdWht,
      purchaseDate: today.toISOString().slice(0, 10),
      maturityDate: mat.toISOString().slice(0, 10),
    });
  };

  const saveSacco = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scName.trim()) return;
    upsertSacco({
      saccoName: scName.trim(),
      currency: 'KES',
      shareCapital: Number(scShares) || 0,
      deposits: Number(scDeposits) || 0,
      monthlyContribution: Number(scMonthly) || 0,
      lastDividend: Number(scDiv) || 0,
      loanBalance: Number(scLoan) || 0,
      loanRatePct: Number(scRate) || 0,
    });
    setScName('');
    setScShares('');
    setScDeposits('');
    setScMonthly('');
    setScDiv('');
    setScLoan('');
  };

  const saveMmf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mmfProv.trim()) return;
    upsertMmf({
      provider: mmfProv.trim(),
      currency: 'KES',
      deposited: Number(mmfDep) || 0,
      withdrawn: Number(mmfWdr) || 0,
      currentValue: Number(mmfVal) || 0,
      publishedYieldPct: Number(mmfYield) || 0,
      managementFeePct: Number(mmfFee) || 0,
      lastUpdatedDate: new Date().toISOString().slice(0, 10),
    });
    setMmfProv('');
    setMmfDep('');
    setMmfWdr('');
    setMmfVal('');
    setMmfYield('');
  };

  const saveHolding = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stSym.trim() || !stShares) return;
    upsertHolding({
      symbol: stSym.trim().toUpperCase(),
      name: stName.trim() || stSym.trim().toUpperCase(),
      exchange: stExch.trim().toUpperCase() || 'NSE',
      assetType: stType,
      currency: stExch.trim().toUpperCase() === 'NSE' ? 'KES' : 'USD',
      shares: Number(stShares) || 0,
      avgBuyPrice: Number(stBuy) || 0,
      currentPrice: Number(stCurr) || Number(stBuy) || 0,
      realisedProfit: Number(stRealised) || 0,
    });
    setStSym('');
    setStName('');
    setStShares('');
    setStBuy('');
    setStCurr('');
    setStRealised('0');
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="KENYA WEALTH HUB"
        title="Kenyan Investment"
        emphasis="Centre"
        subtitle="Track Treasury bills, Treasury bonds, SACCOs, money market funds, stocks, and ETFs with verified Kenyan tax & coupon formulas."
      />

      <Card accent="gold" className="py-3 px-4 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-[#D4A017] shrink-0 mt-0.5" />
        <p className="text-xs text-[#FFF3E6]/75 leading-relaxed">
          <strong className="text-[#FFF3E6]">Manual Entry — Not Live Market Data.</strong> Rates, yields, dividends, and prices entered here are stored for your personal tracking only and are not pulled from live CBK, NSE, or fund-manager feeds.
        </p>
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {(
          [
            ['tbills', 'Treasury Bills'],
            ['tbonds', 'Treasury Bonds'],
            ['saccos', 'SACCOs'],
            ['mmfs', 'Money Market Funds'],
            ['stocks', 'Stocks & ETFs'],
          ] as [KenyaTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-[38px] px-3.5 rounded-xl text-xs font-medium cursor-pointer border ${
              tab === id
                ? 'bg-[#0B6B3A]/40 border-[#1FA34A]/60 text-[#FFF3E6]'
                : 'bg-[#0C0F0D] border-white/10 text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'tbills' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
                T-Bill Calculator (Manual Rate) <HelpTooltip termId="treasury_bill" />
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[#FFF3E6]/70">Issue Label
                  <input value={tbCode} onChange={(e) => setTbCode(e.target.value)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Tenor (Days)
                  <select value={tbDays} onChange={(e) => setTbDays(Number(e.target.value))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
                    <option value={91}>91-Day</option>
                    <option value={182}>182-Day</option>
                    <option value={364}>364-Day</option>
                  </select>
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Face Value (KES)
                  <input type="number" value={tbFace} onChange={(e) => setTbFace(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Discount Rate (%)
                  <input type="number" step="0.01" value={tbRate} onChange={(e) => setTbRate(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
              </div>
              <label className="block text-xs text-[#FFF3E6]/70">Withholding Tax (%) — typically 15%
                <input type="number" step="0.5" value={tbWht} onChange={(e) => setTbWht(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              </label>
              <button type="button" onClick={saveTbill} className="w-full min-h-[42px] rounded-xl gold-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Save Manual T-Bill Entry
              </button>
            </Card>
            <Card accent="emerald" className="grid grid-cols-2 gap-3 content-center">
              <div><p className="text-[11px] text-[#FFF3E6]/55">Purchase Price</p><p className="font-mono-num text-lg font-semibold text-[#FFF3E6]">{formatMoney(tbCalc.purchasePrice, 'KES')}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Gross Discount</p><p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">{formatMoney(tbCalc.grossDiscount, 'KES')}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">WHT Deduction ({tbWht}%)</p><p className="font-mono-num text-lg font-semibold text-rose-400">-{formatMoney(tbCalc.withholdingTax, 'KES')}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Net Earnings</p><p className="font-mono-num text-lg font-semibold text-[#1FA34A]">{formatMoney(tbCalc.netEarnings, 'KES')}</p></div>
              <div className="col-span-2 pt-3 border-t border-white/[0.08] flex justify-between text-xs">
                <span className="text-[#FFF3E6]/65">Net Effective Annual Yield</span>
                <span className="font-mono-num font-semibold text-[#E5BC4F]">{tbCalc.effectiveAnnualYieldPct}% p.a.</span>
              </div>
            </Card>
          </div>
          {state.tbillBonds.filter((x) => x.kind === 'tbill').map((tb) => (
            <Card key={tb.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#FFF3E6]">{tb.issueCode} <span className="text-[10px] text-[#D4A017] ml-2">Manual Entry</span></p>
                <p className="text-[11px] text-[#FFF3E6]/55">{tb.tenorDaysOrYears}d · {tb.ratePct}% · Matures {tb.maturityDate}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-sm font-semibold text-[#1FA34A]">{formatMoney(tb.faceValue, tb.currency)}</span>
                <button type="button" onClick={() => deleteTbillBond(tb.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'tbonds' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="space-y-3">
              <h2 className="font-display text-xl font-semibold text-[#FFF3E6] flex items-center gap-2">
                Treasury Bond Calculator <HelpTooltip termId="bond_coupon" />
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[#FFF3E6]/70">Bond Code
                  <input value={bdCode} onChange={(e) => setBdCode(e.target.value)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Years to Maturity
                  <input type="number" value={bdYears} onChange={(e) => setBdYears(Math.max(1, Number(e.target.value) || 1))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Face Value (KES)
                  <input type="number" value={bdFace} onChange={(e) => setBdFace(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Market / Cost Price
                  <input type="number" value={bdPrice} onChange={(e) => setBdPrice(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">Coupon Rate (%)
                  <input type="number" step="0.01" value={bdCoupon} onChange={(e) => setBdCoupon(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
                <label className="text-xs text-[#FFF3E6]/70">WHT (%) — 0% IFB / 10-15% FXD
                  <input type="number" step="0.5" value={bdWht} onChange={(e) => setBdWht(Number(e.target.value) || 0)} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
                </label>
              </div>
              <button type="button" onClick={saveTbond} className="w-full min-h-[42px] rounded-xl gold-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer">
                <Plus className="w-4 h-4" /> Save Manual Bond Entry
              </button>
            </Card>
            <Card accent="gold" className="grid grid-cols-2 gap-3 content-center">
              <div><p className="text-[11px] text-[#FFF3E6]/55">Semi-Annual Net Coupon</p><p className="font-mono-num text-lg font-semibold text-[#1FA34A]">{formatMoney(bdCalc.semiAnnualNetCoupon, 'KES')}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Annual Net Income</p><p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">{formatMoney(bdCalc.annualNetIncome, 'KES')}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Total Net Coupons</p><p className="font-mono-num text-lg font-semibold text-[#FFF3E6]">{formatMoney(bdCalc.totalNetCoupons, 'KES')}</p></div>
              <div><p className="text-[11px] text-[#FFF3E6]/55">Approx Net YTM</p><p className="font-mono-num text-lg font-semibold text-[#1FA34A]">{bdCalc.approximateYtmPct}%</p></div>
            </Card>
          </div>
          {state.tbillBonds.filter((x) => x.kind === 'tbond').map((bd) => (
            <Card key={bd.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#FFF3E6]">{bd.issueCode} <span className="text-[10px] text-[#D4A017] ml-2">Manual Entry</span></p>
                <p className="text-[11px] text-[#FFF3E6]/55">{bd.tenorDaysOrYears} yrs · {bd.ratePct}% coupon · Matures {bd.maturityDate}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-sm font-semibold text-[#E5BC4F]">{formatMoney(bd.faceValue, bd.currency)}</span>
                <button type="button" onClick={() => deleteTbillBond(bd.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'saccos' && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={saveSacco} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required placeholder="SACCO name" value={scName} onChange={(e) => setScName(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
              <input type="number" placeholder="Share Capital (KES)" value={scShares} onChange={(e) => setScShares(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" placeholder="Deposits / BOSA (KES)" value={scDeposits} onChange={(e) => setScDeposits(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" placeholder="Monthly Contribution" value={scMonthly} onChange={(e) => setScMonthly(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" placeholder="Last Dividend Received" value={scDiv} onChange={(e) => setScDiv(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" placeholder="SACCO Loan Balance" value={scLoan} onChange={(e) => setScLoan(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" step="0.1" placeholder="Loan Rate %" value={scRate} onChange={(e) => setScRate(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <button type="submit" className="sm:col-span-2 min-h-[40px] rounded-xl gold-cta text-xs font-semibold cursor-pointer">Save SACCO Record (Manual)</button>
            </form>
          </Card>
          {state.saccos.map((s) => (
            <Card key={s.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#FFF3E6]">{s.saccoName} <span className="text-[10px] text-[#D4A017] ml-2">Manual Entry</span></p>
                <p className="text-xs text-[#FFF3E6]/60 mt-0.5">
                  Shares: {formatMoney(s.shareCapital, 'KES')} · Deposits: {formatMoney(s.deposits, 'KES')} · Last Dividend: {formatMoney(s.lastDividend, 'KES')}
                </p>
                {s.loanBalance > 0 && (
                  <p className="text-xs text-rose-400 mt-0.5">
                    Loan Balance: {formatMoney(s.loanBalance, 'KES')} @ {s.loanRatePct}% p.a.
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono-num text-sm font-semibold text-[#1FA34A]">{formatMoney(s.shareCapital + s.deposits, 'KES')}</span>
                <button type="button" onClick={() => deleteSacco(s.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'mmfs' && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={saveMmf} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input required placeholder="MMF Provider" value={mmfProv} onChange={(e) => setMmfProv(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
              <input type="number" placeholder="Total Deposited (KES)" value={mmfDep} onChange={(e) => setMmfDep(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" placeholder="Total Withdrawn (KES)" value={mmfWdr} onChange={(e) => setMmfWdr(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input required type="number" placeholder="Current Balance (KES)" value={mmfVal} onChange={(e) => setMmfVal(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" step="0.01" placeholder="Published Yield % (manual)" value={mmfYield} onChange={(e) => setMmfYield(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" step="0.01" placeholder="Mgmt Fee %" value={mmfFee} onChange={(e) => setMmfFee(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <button type="submit" className="sm:col-span-3 min-h-[40px] rounded-xl gold-cta text-xs font-semibold cursor-pointer">Save MMF Holding (Manual)</button>
            </form>
          </Card>
          {state.mmfs.map((m) => {
            const netGain = m.currentValue - (m.deposited - m.withdrawn);
            return (
              <Card key={m.id} className="p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#FFF3E6]">{m.provider} <span className="text-[10px] text-[#D4A017] ml-2">Manual Entry</span></p>
                  <p className="text-xs text-[#FFF3E6]/60">
                    Yield: {m.publishedYieldPct}% · Fee: {m.managementFeePct}% · Net gain: {formatMoney(netGain, 'KES')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-sm font-semibold text-[#1FA34A]">{formatMoney(m.currentValue, 'KES')}</span>
                  <button type="button" onClick={() => deleteMmf(m.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === 'stocks' && (
        <div className="space-y-4">
          <Card>
            <form onSubmit={saveHolding} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input required placeholder="Ticker (e.g., SCOM, VOO)" value={stSym} onChange={(e) => setStSym(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
              <input placeholder="Company / ETF Name" value={stName} onChange={(e) => setStName(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
              <input placeholder="Exchange (NSE / NYSE)" value={stExch} onChange={(e) => setStExch(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
              <select value={stType} onChange={(e) => setStType(e.target.value as 'stock' | 'etf')} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
                <option value="stock">Stock</option>
                <option value="etf">ETF</option>
              </select>
              <input required type="number" step="0.0001" placeholder="Shares" value={stShares} onChange={(e) => setStShares(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input required type="number" step="0.01" placeholder="Avg Buy Price" value={stBuy} onChange={(e) => setStBuy(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input required type="number" step="0.01" placeholder="Current Price (manual)" value={stCurr} onChange={(e) => setStCurr(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <input type="number" step="0.01" placeholder="Realised Profit" value={stRealised} onChange={(e) => setStRealised(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
              <button type="submit" className="sm:col-span-4 min-h-[40px] rounded-xl gold-cta text-xs font-semibold cursor-pointer">Save Holding (Manual Price)</button>
            </form>
          </Card>
          {state.holdings.map((h) => {
            const val = h.shares * h.currentPrice;
            const unrealised = (h.currentPrice - h.avgBuyPrice) * h.shares;
            return (
              <Card key={h.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[#FFF3E6]">
                    {h.symbol} · {h.name} <span className="text-[10px] text-[#D4A017] ml-2">Manual Price</span>
                  </p>
                  <p className="text-xs text-[#FFF3E6]/60">
                    {h.exchange} · {h.shares} shares · Unrealised:{' '}
                    <span className={unrealised >= 0 ? 'text-[#1FA34A]' : 'text-rose-400'}>
                      {formatMoney(unrealised, h.currency)}
                    </span>{' '}
                    · Realised: {formatMoney(h.realisedProfit, h.currency)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-num text-sm font-semibold text-[#E5BC4F]">{formatMoney(val, h.currency)}</span>
                  <button type="button" onClick={() => deleteHolding(h.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
