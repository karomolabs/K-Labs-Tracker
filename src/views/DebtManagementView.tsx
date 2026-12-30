import React, { useMemo, useState } from 'react';
import { CreditCard, Plus, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, formatMoney } from '../lib/currency';
import { Card, EmptyState, ModalSheet, PageHeading, WealthBar } from '../components/ui/Primitives';
import type { CurrencyCode, DebtRecord } from '../types/finance';

function simulatePayoffPlan(
  debts: { balance: number; ratePct: number; minPay: number }[],
  extraMonthly: number,
  strategy: 'avalanche' | 'snowball',
) {
  const active = debts
    .filter((d) => d.balance > 0)
    .map((d) => ({ ...d, rem: d.balance }));
  if (active.length === 0) return { months: 0, totalInterest: 0 };

  let months = 0;
  let totalInterest = 0;
  while (active.some((d) => d.rem > 0.01) && months < 600) {
    months += 1;
    // Apply monthly interest and minimum payments
    for (const d of active) {
      if (d.rem <= 0) continue;
      const int = d.rem * (d.ratePct / 100 / 12);
      totalInterest += int;
      d.rem += int;
      const pay = Math.min(d.rem, d.minPay);
      d.rem -= pay;
    }
    // Sort remaining debts for extra payment
    const order = [...active].filter((d) => d.rem > 0.01);
    order.sort((a, b) =>
      strategy === 'avalanche' ? b.ratePct - a.ratePct : a.rem - b.rem,
    );
    let extra = extraMonthly;
    for (const target of order) {
      if (extra <= 0) break;
      const pay = Math.min(target.rem, extra);
      target.rem -= pay;
      extra -= pay;
    }
  }
  return { months, totalInterest: Math.round(totalInterest * 100) / 100 };
}

export function DebtManagementView() {
  const { reportingCurrency, hideBalances, convert } = useFinance();
  const { state, upsertDebt, recordDebtPayment, deleteDebt, personalTotals } = useWealth();

  const [addOpen, setAddOpen] = useState(false);
  const [payDebtId, setPayDebtId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');

  const [extraMonthly, setExtraMonthly] = useState(5000);
  const [strategy, setStrategy] = useState<'avalanche' | 'snowball'>('avalanche');

  const [title, setTitle] = useState('');
  const [lender, setLender] = useState('');
  const [borrower, setBorrower] = useState('Me');
  const [direction, setDirection] = useState<DebtRecord['direction']>('owed_by_me');
  const [cur, setCur] = useState<CurrencyCode>(reportingCurrency);
  const [origAmt, setOrigAmt] = useState('');
  const [outAmt, setOutAmt] = useState('');
  const [rate, setRate] = useState('');
  const [freq, setFreq] = useState<DebtRecord['repaymentFrequency']>('monthly');
  const [minPay, setMinPay] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const planStats = useMemo(() => {
    const owed = state.debts
      .filter((d) => d.direction === 'owed_by_me' && d.outstandingAmount > 0)
      .map((d) => ({
        balance: convert(d.outstandingAmount, d.currency, reportingCurrency).convertedAmount,
        ratePct: d.interestRatePct,
        minPay: Math.max(
          1,
          convert(d.minimumPayment, d.currency, reportingCurrency).convertedAmount,
        ),
      }));
    return {
      avalanche: simulatePayoffPlan(owed, extraMonthly, 'avalanche'),
      snowball: simulatePayoffPlan(owed, extraMonthly, 'snowball'),
      baseline: simulatePayoffPlan(owed, 0, 'avalanche'),
    };
  }, [state.debts, extraMonthly, convert, reportingCurrency]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const o = Number(origAmt) || 0;
    const rem = outAmt ? Number(outAmt) : o;
    if (!title.trim() || o <= 0) return;
    upsertDebt({
      title: title.trim(),
      lender: lender.trim() || 'Unspecified',
      borrower: borrower.trim() || 'Me',
      direction,
      currency: cur,
      originalAmount: o,
      outstandingAmount: rem,
      interestRatePct: Number(rate) || 0,
      repaymentFrequency: freq,
      minimumPayment: Number(minPay) || Math.round(rem / 12),
      dueDate,
    });
    setTitle('');
    setLender('');
    setOrigAmt('');
    setOutAmt('');
    setRate('');
    setMinPay('');
    setAddOpen(false);
  };

  const handleLogPayment = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(payAmount);
    if (!payDebtId || !Number.isFinite(amt) || amt <= 0) return;
    recordDebtPayment(payDebtId, {
      date: new Date().toISOString().slice(0, 10),
      amount: amt,
      note: payNote.trim() || undefined,
    });
    setPayAmount('');
    setPayNote('');
    setPayDebtId(null);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="PAYOFF & OBLIGATIONS"
        title="Debt"
        emphasis="Management"
        subtitle="Track loans, repayment history, interest rates, due dates, and compare Avalanche vs Snowball debt-reduction plans."
        action={
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Debt
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Owed By Me</p>
          <p className="font-mono-num text-2xl font-semibold text-rose-400 mt-1">
            {fmt(personalTotals.totalDebtsOwedByMe)}
          </p>
        </Card>
        <Card accent="emerald">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Owed To Me</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1FA34A] mt-1">
            {fmt(personalTotals.totalDebtsOwedToMe)}
          </p>
        </Card>
        <Card accent="gold">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Monthly Debt Service</p>
          <p className="font-mono-num text-2xl font-semibold text-[#E5BC4F] mt-1">
            {fmt(personalTotals.totalMonthlyDebtService)}
          </p>
        </Card>
      </div>

      {/* Payoff Strategy Planner */}
      <Card accent="gold" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">Repayment Strategy Simulator</h2>
            <p className="text-xs text-[#FFF3E6]/60">Avalanche tackles highest interest first; Snowball clears smallest balance first.</p>
          </div>
          <div className="flex gap-1.5">
            {(['avalanche', 'snowball'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStrategy(s)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer border ${
                  strategy === s
                    ? 'bg-[#D4A017]/20 border-[#D4A017]/60 text-[#E5BC4F]'
                    : 'border-white/10 text-[#FFF3E6]/65'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
          <label className="text-xs text-[#FFF3E6]/75">
            Extra Monthly Payment ({reportingCurrency})
            <input
              type="number"
              min={0}
              value={extraMonthly}
              onChange={(e) => setExtraMonthly(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]"
            />
          </label>
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
            <p className="text-[11px] text-[#FFF3E6]/55">Projected Payoff ({strategy})</p>
            <p className="font-mono-num text-lg font-semibold text-[#1FA34A]">
              {planStats[strategy].months} months
            </p>
          </div>
          <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
            <p className="text-[11px] text-[#FFF3E6]/55">Est. Interest Saved vs Minimums</p>
            <p className="font-mono-num text-lg font-semibold text-[#E5BC4F]">
              {fmt(Math.max(0, planStats.baseline.totalInterest - planStats[strategy].totalInterest))}
            </p>
          </div>
        </div>
      </Card>

      {/* Debt List */}
      {state.debts.length === 0 ? (
        <EmptyState
          icon={<CreditCard className="w-5 h-5" />}
          title="No debts tracked yet"
          description="Add loans owed by you or money owed to you to track repayments and plan debt freedom."
          actionLabel="Add Debt"
          onAction={() => setAddOpen(true)}
        />
      ) : (
        <div className="space-y-3">
          {state.debts.map((d) => {
            const paidPct =
              d.originalAmount > 0
                ? Math.min(100, ((d.originalAmount - d.outstandingAmount) / d.originalAmount) * 100)
                : 0;
            return (
              <Card key={d.id} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-semibold text-[#FFF3E6]">
                      {d.title}{' '}
                      <span className={`text-[10px] uppercase tracking-wider ml-2 ${d.direction === 'owed_by_me' ? 'text-rose-400' : 'text-[#1FA34A]'}`}>
                        {d.direction === 'owed_by_me' ? 'Owed by me' : 'Owed to me'}
                      </span>
                    </p>
                    <p className="text-xs text-[#FFF3E6]/60 mt-0.5">
                      Lender: {d.lender} · Borrower: {d.borrower} · {d.interestRatePct}% p.a. · Due {d.dueDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono-num text-base font-semibold text-[#E5BC4F]">
                      {fmt(d.outstandingAmount, d.currency)}
                    </span>
                    {d.outstandingAmount > 0 && (
                      <button
                        type="button"
                        onClick={() => setPayDebtId(d.id)}
                        className="min-h-[34px] px-3 rounded-lg emerald-cta text-[11px] font-semibold cursor-pointer"
                      >
                        Log Payment
                      </button>
                    )}
                    <button type="button" onClick={() => deleteDebt(d.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <WealthBar percent={paidPct} tone="emerald" />
                <div className="flex flex-wrap justify-between text-[11px] text-[#FFF3E6]/55">
                  <span>{paidPct.toFixed(1)}% repaid of {fmt(d.originalAmount, d.currency)}</span>
                  <span>Min {fmt(d.minimumPayment, d.currency)} / {d.repaymentFrequency}</span>
                </div>
                {d.payments.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] space-y-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#FFF3E6]/45">Recent Payments</p>
                    {d.payments.slice(0, 3).map((p) => (
                      <p key={p.id} className="text-xs text-[#FFF3E6]/70 flex justify-between">
                        <span>{p.date}{p.note ? ` · ${p.note}` : ''}</span>
                        <span className="font-mono-num text-[#1FA34A]">{fmt(p.amount, d.currency)}</span>
                      </p>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <ModalSheet open={addOpen} title="Add Debt Record" onClose={() => setAddOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3">
          <input required placeholder="Debt title (e.g., SACCO Loan, Car Finance)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={direction} onChange={(e) => setDirection(e.target.value as DebtRecord['direction'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="owed_by_me">Owed by me</option>
              <option value="owed_to_me">Owed to me</option>
            </select>
            <select value={cur} onChange={(e) => setCur(e.target.value as CurrencyCode)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
            <input placeholder="Lender" value={lender} onChange={(e) => setLender(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input placeholder="Borrower" value={borrower} onChange={(e) => setBorrower(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input required type="number" step="0.01" placeholder="Original amount" value={origAmt} onChange={(e) => setOrigAmt(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" step="0.01" placeholder="Outstanding amount" value={outAmt} onChange={(e) => setOutAmt(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" step="0.1" placeholder="Interest % p.a." value={rate} onChange={(e) => setRate(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" step="0.01" placeholder="Minimum payment" value={minPay} onChange={(e) => setMinPay(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <select value={freq} onChange={(e) => setFreq(e.target.value as DebtRecord['repaymentFrequency'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
              <option value="biweekly">Biweekly</option>
              <option value="quarterly">Quarterly</option>
              <option value="custom">Custom</option>
            </select>
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          </div>
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Debt Record</button>
        </form>
      </ModalSheet>

      <ModalSheet open={Boolean(payDebtId)} title="Log Debt Payment" onClose={() => setPayDebtId(null)}>
        <form onSubmit={handleLogPayment} className="space-y-3">
          <input required type="number" step="0.01" placeholder="Payment amount" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          <input placeholder="Note / reference (optional)" value={payNote} onChange={(e) => setPayNote(e.target.value)} className="w-full min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl emerald-cta text-sm font-semibold cursor-pointer">Record Payment</button>
        </form>
      </ModalSheet>
    </div>
  );
}
