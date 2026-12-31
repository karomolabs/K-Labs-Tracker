import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Lock,
  PiggyBank,
  Plus,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  INVESTMENT_CATEGORIES,
  PAYMENT_METHODS,
  SAVINGS_CATEGORIES,
} from '../lib/demoData';
import { CURRENCIES, formatMoney } from '../lib/currency';
import type { CurrencyCode, PaymentMethod, RecurrenceRule, TransactionType } from '../types/finance';
import { ModalSheet } from './ui/Primitives';

interface Props {
  open: boolean;
  initialType?: TransactionType;
  initialFundId?: string;
  onClose: () => void;
}

export function QuickAddModal({
  open,
  initialType = 'income',
  initialFundId = '',
  onClose,
}: Props) {
  const {
    funds,
    goals,
    customCategories,
    addCustomCategory,
    reportingCurrency,
    addTransaction,
    convert,
    verifyLockOverridePin,
  } = useFinance();

  const defaultCategoryFor = (t: TransactionType) => {
    if (t === 'expense') return EXPENSE_CATEGORIES[0];
    if (t === 'savings') return SAVINGS_CATEGORIES[0];
    if (t === 'investment') return INVESTMENT_CATEGORIES[0];
    if (t === 'transfer') return 'Internal Transfer';
    return INCOME_CATEGORIES[0];
  };

  const [type, setType] = useState<TransactionType>(initialType);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(reportingCurrency);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(() => defaultCategoryFor(initialType));
  const [customCatOpen, setCustomCatOpen] = useState(false);
  const [customCatInput, setCustomCatInput] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('mpesa');
  const [fundId, setFundId] = useState(initialFundId);
  const [targetFundId, setTargetFundId] = useState('');
  const [allocationName, setAllocationName] = useState('');
  const [goalId, setGoalId] = useState('');
  const [note, setNote] = useState('');
  const [receiptRef, setReceiptRef] = useState('');
  const [recurring, setRecurring] = useState(false);
  const [recurrenceRule, setRecurrenceRule] = useState<RecurrenceRule>('monthly');
  const [status, setStatus] = useState<'completed' | 'scheduled'>('completed');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [needsOverride, setNeedsOverride] = useState(false);
  const [overridePin, setOverridePin] = useState('');
  const [overrideConfirmed, setOverrideConfirmed] = useState(false);

  const activeFunds = useMemo(() => funds.filter((f) => !f.archived), [funds]);
  const selectedFund = useMemo(() => activeFunds.find((f) => f.id === fundId), [activeFunds, fundId]);

  const categories = useMemo(() => {
    if (type === 'income') return Array.from(new Set([...INCOME_CATEGORIES, ...customCategories.income]));
    if (type === 'expense') return Array.from(new Set([...EXPENSE_CATEGORIES, ...customCategories.expense]));
    if (type === 'savings') return Array.from(new Set([...SAVINGS_CATEGORIES, ...customCategories.savings]));
    if (type === 'investment') return Array.from(new Set([...INVESTMENT_CATEGORIES, ...customCategories.investment]));
    return ['Internal Transfer'];
  }, [type, customCategories]);

  const handleTypeSwitch = (next: TransactionType) => {
    setType(next);
    setErrorMsg('');
    setNeedsOverride(false);
    setCustomCatOpen(false);
    setCategory(defaultCategoryFor(next));
  };

  const handleAddCustomCategory = () => {
    const clean = customCatInput.trim().slice(0, 40);
    if (!clean || type === 'transfer') return;
    addCustomCategory(type, clean);
    setCategory(clean);
    setCustomCatInput('');
    setCustomCatOpen(false);
  };

  const conversionPreview = useMemo(() => {
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0 || currency === reportingCurrency) return null;
    return convert(num, currency, reportingCurrency);
  }, [amount, currency, reportingCurrency, convert]);

  const selectedFundLocked = useMemo(() => {
    if ((type !== 'expense' && type !== 'transfer') || !selectedFund) return null;
    if (selectedFund.lockType === 'none' || !selectedFund.maturityDate) return null;
    const todayIso = new Date().toISOString().slice(0, 10);
    if (selectedFund.maturityDate <= todayIso) return null;
    return selectedFund.lockType;
  }, [type, selectedFund]);

  const resetAndClose = () => {
    setAmount('');
    setTitle('');
    setNote('');
    setReceiptRef('');
    setErrorMsg('');
    setNeedsOverride(false);
    setOverridePin('');
    setOverrideConfirmed(false);
    setCustomCatOpen(false);
    setCustomCatInput('');
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg('');
    const num = Number(amount);
    if (!amount.trim() || !Number.isFinite(num) || num <= 0) {
      setErrorMsg('Please enter an amount greater than 0.');
      return;
    }
    const cleanTitle = title.trim() || `${category}`;

    if (selectedFundLocked === 'strict') {
      setErrorMsg(
        `${selectedFund?.name} is under a Strict Lock until ${selectedFund?.maturityDate}. Withdrawals are blocked until maturity.`
      );
      return;
    }

    let allowProtected = false;
    if (selectedFundLocked === 'protected') {
      if (!needsOverride) {
        setNeedsOverride(true);
        return;
      }
      if (!overrideConfirmed) {
        setErrorMsg('Please confirm that you want to make an early withdrawal.');
        return;
      }
      const pinValid = await verifyLockOverridePin(overridePin);
      if (!pinValid) {
        setErrorMsg('Verification failed. Enter your security PIN (minimum 4 digits if unset).');
        return;
      }
      allowProtected = true;
    }

    setSubmitting(true);
    try {
      const res = await addTransaction({
        type,
        amount: num,
        currency,
        category,
        title: cleanTitle,
        note,
        date,
        time,
        paymentMethod,
        fundId: fundId || undefined,
        targetFundId: type === 'transfer' ? targetFundId || undefined : undefined,
        allocationName: allocationName || undefined,
        goalId: goalId || undefined,
        recurring,
        recurrenceRule: recurring ? recurrenceRule : 'none',
        status,
        receiptRef: receiptRef || undefined,
        overrideProtectedLock: allowProtected,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not save entry.');
        return;
      }
      resetAndClose();
    } finally {
      setSubmitting(false);
    }
  };

  const tabs: { id: TransactionType; label: string; icon: React.ReactNode }[] = [
    { id: 'income', label: 'Income', icon: <ArrowDownLeft className="w-3.5 h-3.5" /> },
    { id: 'expense', label: 'Expense', icon: <ArrowUpRight className="w-3.5 h-3.5" /> },
    { id: 'savings', label: 'Savings', icon: <PiggyBank className="w-3.5 h-3.5" /> },
    { id: 'investment', label: 'Invest', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'transfer', label: 'Transfer', icon: <ArrowLeftRight className="w-3.5 h-3.5" /> },
  ];

  return (
    <ModalSheet
      open={open}
      title="Record Entry"
      subtitle="All totals calculate directly from your recorded transactions. Savings and transfers are kept separate from spending."
      onClose={resetAndClose}
    >
      <div className="grid grid-cols-5 gap-1 p-1 bg-white/[0.04] rounded-xl mb-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => handleTypeSwitch(t.id)}
            className={`min-h-[44px] min-w-0 px-0.5 sm:px-2 rounded-lg text-[10px] sm:text-xs font-medium flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1 transition-colors cursor-pointer ${
              type === t.id
                ? t.id === 'expense'
                  ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                  : t.id === 'transfer'
                  ? 'bg-[#D4A017]/20 text-[#E5BC4F] border border-[#D4A017]/40'
                  : t.id === 'savings'
                  ? 'bg-[#1FA34A]/20 text-[#1FA34A] border border-[#1FA34A]/45'
                  : 'bg-[#0B6B3A]/45 text-white border border-[#1FA34A]/50'
                : 'text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            {t.icon}
            <span className="truncate max-w-full">{t.label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-3">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Currency</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full h-12 px-3 rounded-xl bg-[#050505] gold-border text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D4A017]/50"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Amount</span>
            <input
              type="number"
              step="any"
              min="0.01"
              required
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-12 px-4 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-2xl font-semibold focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/60"
            />
          </label>
        </div>

        {conversionPreview && (
          <div className="text-xs text-[#E5BC4F] bg-[#D4A017]/10 border border-[#D4A017]/25 rounded-xl px-3 py-2">
            Converts to{' '}
            <span className="font-mono-num font-semibold">
              {formatMoney(conversionPreview.convertedAmount, reportingCurrency)}
            </span>{' '}
            using rate {conversionPreview.rate} ({conversionPreview.source} ·{' '}
            {conversionPreview.effectiveDate}). Original {currency} amount is preserved.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Description</span>
            <input
              type="text"
              maxLength={120}
              placeholder={
                type === 'transfer'
                  ? 'e.g. Move reserve to Health Fund'
                  : type === 'savings'
                  ? 'e.g. Daily savings deposit'
                  : 'e.g. Monthly salary, groceries...'
              }
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            />
          </label>
          <div className="block">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-[#FFF3E6]/65">Category</span>
              {type !== 'transfer' && (
                <button
                  type="button"
                  onClick={() => setCustomCatOpen((v) => !v)}
                  className="text-[11px] text-[#E5BC4F] hover:underline flex items-center gap-0.5 cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Custom
                </button>
              )}
            </div>
            {customCatOpen ? (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  maxLength={40}
                  placeholder="New category..."
                  value={customCatInput}
                  onChange={(e) => setCustomCatInput(e.target.value)}
                  className="flex-1 h-11 px-3 rounded-xl bg-[#050505] gold-border text-white text-sm"
                />
                <button
                  type="button"
                  onClick={handleAddCustomCategory}
                  className="h-11 px-3 rounded-xl emerald-cta text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
            ) : (
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={type === 'transfer'}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50 disabled:opacity-60"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Date</span>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Time</span>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Payment Method</span>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">
              {type === 'transfer' ? 'From fund (required)' : 'Linked fund (optional)'}
            </span>
            <select
              value={fundId}
              required={type === 'transfer'}
              onChange={(e) => {
                setFundId(e.target.value);
                setAllocationName('');
                setNeedsOverride(false);
              }}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            >
              <option value="">— No fund —</option>
              {activeFunds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.currency} {f.balance.toLocaleString()})
                  {f.lockType !== 'none' ? ` · ${f.lockType} lock` : ''}
                </option>
              ))}
            </select>
          </label>

          {type === 'transfer' ? (
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">
                Destination fund (required)
              </span>
              <select
                value={targetFundId}
                required
                onChange={(e) => setTargetFundId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
              >
                <option value="">— Choose destination —</option>
                {activeFunds
                  .filter((f) => f.id !== fundId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.currency})
                    </option>
                  ))}
              </select>
            </label>
          ) : selectedFund && selectedFund.allocations.length > 0 ? (
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">
                Allocation pocket (optional)
              </span>
              <select
                value={allocationName}
                onChange={(e) => setAllocationName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
              >
                <option value="">— General fund balance —</option>
                {selectedFund.allocations.map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">
                Linked goal (optional)
              </span>
              <select
                value={goalId}
                onChange={(e) => setGoalId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
              >
                <option value="">— None —</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Status</span>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'completed' | 'scheduled')}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            >
              <option value="completed">Completed</option>
              <option value="scheduled">Scheduled</option>
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Receipt / M-Pesa Ref</span>
            <input
              type="text"
              maxLength={180}
              placeholder="e.g. SL94K2X..."
              value={receiptRef}
              onChange={(e) => setReceiptRef(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
            />
          </label>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 h-11 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={recurring}
                onChange={(e) => setRecurring(e.target.checked)}
                className="w-4 h-4 accent-[#1FA34A]"
              />
              <span className="text-xs text-[#FFF3E6]/85">Recurring</span>
            </label>
            {recurring && (
              <select
                value={recurrenceRule}
                onChange={(e) => setRecurrenceRule(e.target.value as RecurrenceRule)}
                className="flex-1 h-11 px-2 rounded-xl bg-[#050505] border border-white/15 text-white text-xs"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            )}
          </div>
        </div>

        <label className="block">
          <span className="text-xs text-[#FFF3E6]/65 block mb-1">Notes (optional)</span>
          <textarea
            rows={2}
            maxLength={400}
            placeholder="Context for your future self..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#050505] border border-white/15 text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1FA34A]/50"
          />
        </label>

        {selectedFundLocked === 'strict' && (
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-500/10 border border-amber-400/35 text-xs text-amber-200">
            <Lock className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
            <div>
              <strong>Strict Lock Active:</strong> {selectedFund?.name} cannot be withdrawn before{' '}
              {selectedFund?.maturityDate}. Choose another source fund to continue.
            </div>
          </div>
        )}

        {needsOverride && selectedFundLocked === 'protected' && (
          <div className="p-4 rounded-xl bg-[#D4A017]/10 border border-[#D4A017]/40 space-y-3">
            <div className="flex items-start gap-2.5 text-xs text-[#FFF3E6]">
              <ShieldAlert className="w-4 h-4 shrink-0 text-[#D4A017] mt-0.5" />
              <p>
                <strong>Protected Lock Verification:</strong> {selectedFund?.name} matures on{' '}
                {selectedFund?.maturityDate}. Early withdrawal will be recorded in your Audit Log.
              </p>
            </div>
            <label className="flex items-center gap-2 text-xs text-[#FFF3E6]/85 cursor-pointer">
              <input
                type="checkbox"
                checked={overrideConfirmed}
                onChange={(e) => setOverrideConfirmed(e.target.checked)}
                className="accent-[#D4A017]"
              />
              I understand this withdraws protected savings before maturity.
            </label>
            <input
              type="password"
              inputMode="numeric"
              placeholder="Enter Security PIN (4+ digits)"
              value={overridePin}
              onChange={(e) => setOverridePin(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white text-sm"
            />
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-400/35 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={resetAndClose}
            className="min-h-[44px] px-5 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || selectedFundLocked === 'strict'}
            className="min-h-[44px] px-6 rounded-xl gold-cta text-sm font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-transform active:scale-[0.98]"
          >
            {submitting
              ? 'Saving...'
              : needsOverride
              ? 'Verify & Withdraw'
              : type === 'transfer'
              ? 'Complete Transfer'
              : `Save ${type.charAt(0).toUpperCase() + type.slice(1)}`}
          </button>
        </div>
      </form>
    </ModalSheet>
  );
}
