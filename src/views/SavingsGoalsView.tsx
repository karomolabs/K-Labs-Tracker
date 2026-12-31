import React, { useMemo, useState } from 'react';
import { CheckCircle2, Minus, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCIES, daysUntil, formatMoney, formatShortDate, generateSafeId } from '../lib/currency';
import type { CurrencyCode, FinancialGoal } from '../types/finance';
import { Card, EmptyState, ModalSheet, PageHeading, WealthBar } from '../components/ui/Primitives';

export function SavingsGoalsView() {
  const {
    goals,
    reportingCurrency,
    hideBalances,
    convert,
    upsertGoal,
    deleteGoal,
    addTransaction,
  } = useFinance();

  const [showAllModules, setShowAllModules] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialGoal | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [savedAmount, setSavedAmount] = useState('0');
  const [currency, setCurrency] = useState<CurrencyCode>(reportingCurrency);
  const [targetDate, setTargetDate] = useState('');

  // Quick deposit / withdrawal dialog
  const [adjustGoal, setAdjustGoal] = useState<FinancialGoal | null>(null);
  const [adjustMode, setAdjustMode] = useState<'add' | 'remove'>('add');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [logLedger, setLogLedger] = useState(true);

  const [pendingDelete, setPendingDelete] = useState<FinancialGoal | null>(null);

  const visibleGoals = useMemo(() => {
    if (showAllModules) return goals;
    return goals.filter((g) => g.module === 'savings');
  }, [goals, showAllModules]);

  const summary = useMemo(() => {
    let target = 0;
    let saved = 0;
    let completed = 0;
    visibleGoals.forEach((g) => {
      target += convert(g.targetAmount, g.currency, reportingCurrency).convertedAmount;
      saved += convert(g.savedAmount, g.currency, reportingCurrency).convertedAmount;
      if (g.targetAmount > 0 && g.savedAmount >= g.targetAmount) completed++;
    });
    return { target, saved, completed, pct: target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0 };
  }, [visibleGoals, convert, reportingCurrency]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setSubtitle('');
    setTargetAmount('');
    setSavedAmount('0');
    setCurrency(reportingCurrency);
    setTargetDate('');
    setModalOpen(true);
  };

  const openEdit = (g: FinancialGoal) => {
    setEditing(g);
    setTitle(g.title);
    setSubtitle(g.subtitle || '');
    setTargetAmount(String(g.targetAmount));
    setSavedAmount(String(g.savedAmount));
    setCurrency(g.currency);
    setTargetDate(g.targetDate || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(targetAmount);
    const saved = Math.max(0, Number(savedAmount) || 0);
    if (!title.trim() || !Number.isFinite(target) || target <= 0) return;
    await upsertGoal({
      id: editing ? editing.id : generateSafeId('goal'),
      module: editing ? editing.module : 'savings',
      title: title.trim(),
      subtitle: subtitle.trim(),
      locationOrBeneficiary: editing?.locationOrBeneficiary || '',
      currency,
      targetAmount: target,
      savedAmount: saved,
      spentAmount: editing?.spentAmount || 0,
      targetDate,
      givingPercent: editing?.givingPercent,
      items: editing?.items || [],
    });
    setModalOpen(false);
  };

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustGoal) return;
    const amt = Number(adjustAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    const nextSaved =
      adjustMode === 'add'
        ? Number((adjustGoal.savedAmount + amt).toFixed(2))
        : Math.max(0, Number((adjustGoal.savedAmount - amt).toFixed(2)));
    await upsertGoal({
      ...adjustGoal,
      savedAmount: nextSaved,
    });
    if (logLedger && adjustMode === 'add') {
      await addTransaction({
        type: 'savings',
        amount: amt,
        currency: adjustGoal.currency,
        category: 'Goal Contribution',
        title: `Saved toward ${adjustGoal.title}`,
        note: 'Linked savings goal contribution (excluded from spending).',
        date: new Date().toISOString().slice(0, 10),
        goalId: adjustGoal.id,
        paymentMethod: 'mpesa',
      });
    }
    setAdjustGoal(null);
    setAdjustAmount('');
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="SAVINGS GOALS"
        title="Financial"
        emphasis="Goals"
        subtitle="Create clear targets, add or remove savings anytime, and watch progress grow without double counting your expenses."
        action={
          <button
            onClick={openCreate}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Goal
          </button>
        }
      />

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card accent="emerald">
          <p className="text-xs text-[#FFF3E6]/60">Total Saved Across Goals</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#1FA34A] mt-1">
            {formatMoney(summary.saved, reportingCurrency, { hideValue: hideBalances })}
          </p>
          <p className="text-[11px] text-[#FFF3E6]/50 mt-1">{summary.pct}% of combined targets</p>
        </Card>
        <Card accent="gold">
          <p className="text-xs text-[#FFF3E6]/60">Combined Target</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-[#E5BC4F] mt-1">
            {formatMoney(summary.target, reportingCurrency, { hideValue: hideBalances })}
          </p>
          <p className="text-[11px] text-[#FFF3E6]/50 mt-1">
            Remaining: {formatMoney(Math.max(0, summary.target - summary.saved), reportingCurrency, { hideValue: hideBalances })}
          </p>
        </Card>
        <Card>
          <p className="text-xs text-[#FFF3E6]/60">Completed Goals</p>
          <p className="font-mono-num text-2xl sm:text-3xl font-semibold text-white mt-1">
            {summary.completed} / {visibleGoals.length}
          </p>
          <label className="inline-flex items-center gap-2 text-[11px] text-[#FFF3E6]/60 mt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={showAllModules}
              onChange={(e) => setShowAllModules(e.target.checked)}
              className="accent-[#1FA34A]"
            />
            Include Travel, Property &amp; Family plans
          </label>
        </Card>
      </div>

      {visibleGoals.length === 0 ? (
        <EmptyState
          icon={<Target className="w-6 h-6" />}
          title="No savings goals yet"
          description="Set your first savings goal — whether it is an emergency cushion, a new laptop, land, or school fees."
          actionLabel="Create First Goal"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleGoals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.savedAmount / g.targetAmount) * 100)) : 0;
            const remaining = Math.max(0, g.targetAmount - g.savedAmount);
            const completed = g.targetAmount > 0 && g.savedAmount >= g.targetAmount;
            const dLeft = g.targetDate ? daysUntil(g.targetDate) : null;

            return (
              <Card key={g.id} accent={completed ? 'emerald' : 'neutral'} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] truncate">
                        {g.title}
                      </h3>
                      {completed && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1FA34A]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                        </span>
                      )}
                    </div>
                    {g.subtitle && (
                      <p className="text-xs text-[#FFF3E6]/60 mt-0.5 line-clamp-2">{g.subtitle}</p>
                    )}
                    <p className="text-[11px] text-[#D4A017]/80 mt-1 capitalize">
                      {g.module} goal
                      {g.targetDate
                        ? ` · Due ${formatShortDate(g.targetDate)} (${dLeft !== null ? (dLeft >= 0 ? `${dLeft}d left` : 'Past deadline') : ''})`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => openEdit(g)}
                      aria-label={`Edit ${g.title}`}
                      className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#FFF3E6]/55 hover:text-[#E5BC4F] hover:bg-white/5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setPendingDelete(g)}
                      aria-label={`Delete ${g.title}`}
                      className="min-w-[40px] min-h-[40px] rounded-lg flex items-center justify-center text-[#FFF3E6]/55 hover:text-rose-300 hover:bg-white/5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-end justify-between gap-2 text-sm">
                    <span className="font-mono-num text-xl font-semibold text-white">
                      {formatMoney(g.savedAmount, g.currency, { hideValue: hideBalances })}
                    </span>
                    <span className="font-mono-num text-xs text-[#FFF3E6]/65">
                      of {formatMoney(g.targetAmount, g.currency, { hideValue: hideBalances })} ({pct}%)
                    </span>
                  </div>
                  <WealthBar percent={pct} tone={completed ? 'emerald' : 'blend'} />
                  <p className="text-xs text-[#FFF3E6]/55">
                    {completed
                      ? 'Goal target achieved. Well done.'
                      : `${formatMoney(remaining, g.currency, { hideValue: hideBalances })} remaining to reach target.`}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      setAdjustGoal(g);
                      setAdjustMode('add');
                      setAdjustAmount('');
                      setLogLedger(true);
                    }}
                    className="flex-1 min-h-[40px] px-3 rounded-xl emerald-cta text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Money
                  </button>
                  <button
                    onClick={() => {
                      setAdjustGoal(g);
                      setAdjustMode('remove');
                      setAdjustAmount('');
                    }}
                    className="min-h-[40px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" /> Withdraw
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <ModalSheet
        open={modalOpen}
        title={editing ? 'Edit Savings Goal' : 'Create Savings Goal'}
        subtitle="Track targets with clear progress and realistic deadlines."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Goal Name</span>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="e.g. Emergency Reserve, New Laptop..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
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
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>{c.code}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Target Amount</span>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-sm"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Already Saved</span>
              <input
                type="number"
                step="any"
                min="0"
                value={savedAmount}
                onChange={(e) => setSavedAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white font-mono-num text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Deadline</span>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Description (optional)</span>
            <textarea
              rows={2}
              maxLength={160}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              {editing ? 'Update Goal' : 'Save Goal'}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Add / Remove Money Modal */}
      <ModalSheet
        open={Boolean(adjustGoal)}
        title={adjustMode === 'add' ? 'Add Money to Goal' : 'Remove Money from Goal'}
        subtitle={adjustGoal?.title}
        onClose={() => setAdjustGoal(null)}
        maxWidth="max-w-sm"
      >
        {adjustGoal && (
          <form onSubmit={handleAdjust} className="space-y-4">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">
                Amount ({adjustGoal.currency})
              </span>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                className="w-full h-12 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-xl"
              />
            </label>
            {adjustMode === 'add' && (
              <label className="flex items-start gap-2.5 text-xs text-[#FFF3E6]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={logLedger}
                  onChange={(e) => setLogLedger(e.target.checked)}
                  className="mt-0.5 accent-[#1FA34A]"
                />
                <span>
                  Also record a <strong>Savings</strong> entry in your ledger (kept separate from spending so nothing is double counted).
                </span>
              </label>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setAdjustGoal(null)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
                {adjustMode === 'add' ? 'Add Savings' : 'Confirm Removal'}
              </button>
            </div>
          </form>
        )}
      </ModalSheet>

      {/* Confirm Delete Modal */}
      <ModalSheet
        open={Boolean(pendingDelete)}
        title="Delete Goal?"
        subtitle="Your recorded ledger transactions remain safe and untouched."
        onClose={() => setPendingDelete(null)}
        maxWidth="max-w-sm"
      >
        {pendingDelete && (
          <div className="space-y-4">
            <p className="text-sm text-[#FFF3E6]">
              Remove <strong>{pendingDelete.title}</strong>?
            </p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPendingDelete(null)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await deleteGoal(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[42px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Delete Goal
              </button>
            </div>
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
