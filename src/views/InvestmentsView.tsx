import React, { useMemo, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Trash2, TrendingUp } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCIES, formatMoney, formatShortDate, generateSafeId } from '../lib/currency';
import type { CurrencyCode, InvestmentItem } from '../types/finance';
import { Card, EmptyState, ModalSheet, PageHeading } from '../components/ui/Primitives';

export function InvestmentsView() {
  const {
    investments,
    reportingCurrency,
    hideBalances,
    convert,
    upsertInvestment,
    completeInvestment,
    deleteInvestment,
  } = useFinance();

  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InvestmentItem | null>(null);
  const [name, setName] = useState('');
  const [amountInvested, setAmountInvested] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(reportingCurrency);
  const [dateInvested, setDateInvested] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedProfit, setExpectedProfit] = useState('0');
  const [currentValue, setCurrentValue] = useState('');
  const [status, setStatus] = useState<'active' | 'completed'>('active');
  const [note, setNote] = useState('');

  const [completing, setCompleting] = useState<InvestmentItem | null>(null);
  const [finalVal, setFinalVal] = useState('');
  const [pendingDelete, setPendingDelete] = useState<InvestmentItem | null>(null);

  const scoped = useMemo(
    () => investments.filter((inv) => filter === 'all' || inv.status === filter),
    [investments, filter]
  );

  // Strictly distinguish Projected Profit vs Realised Profit
  const summary = useMemo(() => {
    let totalInvested = 0;
    let totalCurrent = 0;
    let projectedProfit = 0;
    let realisedProfit = 0;
    investments.forEach((inv) => {
      const investedBase = convert(inv.amountInvested, inv.currency, reportingCurrency).convertedAmount;
      const currentBase = convert(inv.currentValue, inv.currency, reportingCurrency).convertedAmount;
      const expectedBase = convert(inv.expectedProfit, inv.currency, reportingCurrency).convertedAmount;
      totalInvested += investedBase;
      totalCurrent += currentBase;
      if (inv.status === 'active') {
        projectedProfit += expectedBase;
      } else {
        realisedProfit += currentBase - investedBase;
      }
    });
    return {
      totalInvested,
      totalCurrent,
      netProfitLoss: totalCurrent - totalInvested,
      projectedProfit,
      realisedProfit,
    };
  }, [investments, convert, reportingCurrency]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setAmountInvested('');
    setCurrency(reportingCurrency);
    setDateInvested(new Date().toISOString().slice(0, 10));
    setExpectedProfit('0');
    setCurrentValue('');
    setStatus('active');
    setNote('');
    setModalOpen(true);
  };

  const openEdit = (inv: InvestmentItem) => {
    setEditing(inv);
    setName(inv.name);
    setAmountInvested(String(inv.amountInvested));
    setCurrency(inv.currency);
    setDateInvested(inv.dateInvested);
    setExpectedProfit(String(inv.expectedProfit));
    setCurrentValue(String(inv.currentValue));
    setStatus(inv.status);
    setNote(inv.note || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const invAmt = Number(amountInvested);
    if (!name.trim() || !Number.isFinite(invAmt) || invAmt <= 0) return;
    const curVal = currentValue.trim() === '' ? invAmt : Math.max(0, Number(currentValue) || 0);
    await upsertInvestment({
      id: editing ? editing.id : generateSafeId('inv'),
      name: name.trim(),
      amountInvested: invAmt,
      currency,
      dateInvested,
      expectedProfit: Number(expectedProfit) || 0,
      currentValue: curVal,
      status,
      note: note.trim(),
    });
    setModalOpen(false);
  };

  const fmt = (v: number) => formatMoney(v, reportingCurrency, { hideValue: hideBalances });

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="INVESTMENT TRACKER"
        title="Investment"
        emphasis="Portfolio"
        subtitle="Track active and completed investments. Projected profit is always separated clearly from realised profit."
        action={
          <button
            onClick={openCreate}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Investment
          </button>
        }
      />

      {/* KPI Strip: clearly separates Projected vs Realised */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <p className="text-xs text-[#FFF3E6]/60">Total Invested</p>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-white mt-1">
            {fmt(summary.totalInvested)}
          </p>
          <p className="text-[11px] text-[#FFF3E6]/50 mt-1">{investments.length} positions</p>
        </Card>
        <Card accent="gold">
          <p className="text-xs text-[#FFF3E6]/60">Current Value</p>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#E5BC4F] mt-1">
            {fmt(summary.totalCurrent)}
          </p>
          <p
            className={`text-[11px] font-mono-num mt-1 ${
              summary.netProfitLoss >= 0 ? 'text-[#1FA34A]' : 'text-rose-300'
            }`}
          >
            P/L: {summary.netProfitLoss >= 0 ? '+' : ''}
            {fmt(summary.netProfitLoss)}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[#FFF3E6]/60">Projected Profit (Active)</p>
          <p className="font-mono-num text-xl sm:text-2xl font-semibold text-[#FFF3E6] mt-1">
            +{fmt(summary.projectedProfit)}
          </p>
          <p className="text-[11px] text-[#D4A017] mt-1">Estimate — not yet realised</p>
        </Card>
        <Card accent="emerald">
          <p className="text-xs text-[#FFF3E6]/60">Realised Profit (Completed)</p>
          <p
            className={`font-mono-num text-xl sm:text-2xl font-semibold mt-1 ${
              summary.realisedProfit >= 0 ? 'text-[#1FA34A]' : 'text-rose-300'
            }`}
          >
            {summary.realisedProfit >= 0 ? '+' : ''}
            {fmt(summary.realisedProfit)}
          </p>
          <p className="text-[11px] text-[#1FA34A] mt-1">Locked-in returns</p>
        </Card>
      </div>

      {/* Filter pills */}
      <div className="inline-flex gap-1 p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
        {(['all', 'active', 'completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`min-h-[36px] px-4 rounded-lg text-xs font-medium capitalize cursor-pointer ${
              filter === f
                ? 'bg-[#0B6B3A]/55 text-white border border-[#1FA34A]/50'
                : 'text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {scoped.length === 0 ? (
        <EmptyState
          icon={<TrendingUp className="w-6 h-6" />}
          title="No investments in this view"
          description="Add MMFs, shares, SACCO deposits, business ventures, or property flips to monitor real profit and loss."
          actionLabel="Add First Investment"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scoped.map((inv) => {
            const pl = inv.currentValue - inv.amountInvested;
            const roiPct = inv.amountInvested > 0 ? ((pl / inv.amountInvested) * 100).toFixed(1) : '0.0';
            const isCompleted = inv.status === 'completed';

            return (
              <Card key={inv.id} accent={isCompleted ? 'emerald' : 'gold'} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] truncate">
                        {inv.name}
                      </h3>
                      <span
                        className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                          isCompleted
                            ? 'text-[#1FA34A] border-[#1FA34A]/40 bg-[#0B6B3A]/25'
                            : 'text-[#E5BC4F] border-[#D4A017]/40 bg-[#D4A017]/10'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#FFF3E6]/55 mt-0.5">
                      Invested {formatShortDate(inv.dateInvested)} · {inv.currency}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(inv)}
                      aria-label={`Edit ${inv.name}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-[#FFF3E6]/55 hover:text-[#E5BC4F] hover:bg-white/5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setPendingDelete(inv)}
                      aria-label={`Delete ${inv.name}`}
                      className="min-w-[34px] min-h-[34px] rounded-lg flex items-center justify-center text-[#FFF3E6]/55 hover:text-rose-300 hover:bg-white/5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06] text-xs">
                  <div>
                    <p className="text-[#FFF3E6]/50">Invested</p>
                    <p className="font-mono-num text-sm font-medium text-white mt-0.5">
                      {formatMoney(inv.amountInvested, inv.currency, { compact: true, hideValue: hideBalances })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#FFF3E6]/50">Current Value</p>
                    <p className="font-mono-num text-sm font-medium text-[#E5BC4F] mt-0.5">
                      {formatMoney(inv.currentValue, inv.currency, { compact: true, hideValue: hideBalances })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#FFF3E6]/50">{isCompleted ? 'Realised P/L' : 'Current P/L'}</p>
                    <p
                      className={`font-mono-num text-sm font-semibold mt-0.5 ${
                        pl >= 0 ? 'text-[#1FA34A]' : 'text-rose-300'
                      }`}
                    >
                      {pl >= 0 ? '+' : ''}
                      {formatMoney(pl, inv.currency, { compact: true, hideValue: hideBalances })} ({roiPct}%)
                    </p>
                  </div>
                </div>

                {!isCompleted && (
                  <p className="text-xs text-[#FFF3E6]/60">
                    Projected profit target:{' '}
                    <span className="font-mono-num text-[#E5BC4F]">
                      +{formatMoney(inv.expectedProfit, inv.currency, { hideValue: hideBalances })}
                    </span>{' '}
                    (not yet realised)
                  </p>
                )}

                {inv.note && (
                  <p className="text-xs text-[#FFF3E6]/50 leading-relaxed">{inv.note}</p>
                )}

                {!isCompleted && (
                  <button
                    onClick={() => {
                      setCompleting(inv);
                      setFinalVal(String(inv.currentValue));
                    }}
                    className="w-full min-h-[40px] rounded-xl emerald-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Mark Completed &amp; Realise Profit
                  </button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Add / Edit Investment Modal */}
      <ModalSheet
        open={modalOpen}
        title={editing ? 'Update Investment' : 'Add Investment'}
        subtitle="Profit/Loss is calculated automatically as Current Value − Amount Invested."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Investment Name</span>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. CIC Money Market Fund, Safaricom Shares..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white text-sm"
              >
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Amount Invested</span>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={amountInvested}
                onChange={(e) => setAmountInvested(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Current Value</span>
              <input
                type="number"
                step="any"
                min="0"
                placeholder="Defaults to invested"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white font-mono-num text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Expected Profit (Projected)</span>
              <input
                type="number"
                step="any"
                value={expectedProfit}
                onChange={(e) => setExpectedProfit(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white font-mono-num text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Date Invested</span>
              <input
                type="date"
                required
                value={dateInvested}
                onChange={(e) => setDateInvested(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'completed')}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Note (optional)</span>
            <textarea
              rows={2}
              maxLength={320}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              {editing ? 'Save Changes' : 'Add Investment'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Complete Investment Modal */}
      <ModalSheet
        open={Boolean(completing)}
        title="Complete Investment"
        subtitle={completing?.name}
        onClose={() => setCompleting(null)}
        maxWidth="max-w-sm"
      >
        {completing && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await completeInvestment(completing.id, Number(finalVal) || 0);
              setCompleting(null);
            }}
            className="space-y-4"
          >
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">
                Final Value Received ({completing.currency})
              </span>
              <input
                type="number"
                step="any"
                min="0"
                required
                value={finalVal}
                onChange={(e) => setFinalVal(e.target.value)}
                className="w-full h-12 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-xl"
              />
            </label>
            <p className="text-xs text-[#FFF3E6]/60">
              Realised P/L will be recorded as{' '}
              <span className="font-mono-num text-[#1FA34A]">
                {formatMoney((Number(finalVal) || 0) - completing.amountInvested, completing.currency)}
              </span>.
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCompleting(null)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
                Complete
              </button>
            </div>
          </form>
        )}
      </ModalSheet>

      {/* Confirm Delete Modal */}
      <ModalSheet
        open={Boolean(pendingDelete)}
        title="Delete Investment?"
        subtitle="This removes the position from your portfolio permanently."
        onClose={() => setPendingDelete(null)}
        maxWidth="max-w-sm"
      >
        {pendingDelete && (
          <div className="space-y-4">
            <p className="text-sm text-[#FFF3E6]">
              Remove <strong>{pendingDelete.name}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPendingDelete(null)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteInvestment(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[42px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
