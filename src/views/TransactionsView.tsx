import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Download,
  Pencil,
  PiggyBank,
  Plus,
  Search,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { exportRowsToCsv, formatMoney, formatShortDate, generateSafeId } from '../lib/currency';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../lib/demoData';
import type { PaymentMethod, Transaction, TransactionType } from '../types/finance';
import { Card, EmptyState, ModalSheet, PageHeading, WealthBar } from '../components/ui/Primitives';

interface Props {
  mode: 'tracker' | 'income' | 'expenses' | 'overview' | 'savings' | 'budgets';
  onOpenAdd: (type?: TransactionType) => void;
}

export function TransactionsView({ mode, onOpenAdd }: Props) {
  const {
    filteredTransactions,
    transactions,
    funds,
    budgets,
    customCategories,
    reportingCurrency,
    hideBalances,
    convert,
    updateTransaction,
    deleteTransaction,
    upsertBudget,
    deleteBudget,
    pushToast,
  } = useFinance();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const [editing, setEditing] = useState<Transaction | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAmount, setEditAmount] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editMethod, setEditMethod] = useState<PaymentMethod>('cash');

  // Confirm-before-delete modal state
  const [pendingDelete, setPendingDelete] = useState<Transaction | null>(null);

  // Personal budget dialog
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [budgetCat, setBudgetCat] = useState(EXPENSE_CATEGORIES[0]);
  const [budgetLimit, setBudgetLimit] = useState('');
  const [budgetAlertPct, setBudgetAlertPct] = useState('80');

  const allExpenseCategories = useMemo(
    () => Array.from(new Set([...EXPENSE_CATEGORIES, ...customCategories.expense])),
    [customCategories.expense]
  );

  const scoped = useMemo(() => {
    const sourceList = mode === 'tracker' ? transactions : filteredTransactions;
    const base = sourceList.filter((t) => {
      if (mode === 'income') return t.type === 'income';
      if (mode === 'expenses' || mode === 'budgets') return t.type === 'expense';
      if (mode === 'savings') return t.type === 'savings' || t.type === 'investment' || t.type === 'transfer';
      if (typeFilter !== 'all') return t.type === typeFilter;
      return true;
    });

    return base.filter((t) => {
      if (catFilter !== 'all' && t.category !== catFilter) return false;
      if (methodFilter !== 'all' && (t.paymentMethod || 'cash') !== methodFilter) return false;
      if (dateFrom && t.date < dateFrom) return false;
      if (dateTo && t.date > dateTo) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          (t.note || '').toLowerCase().includes(q) ||
          (t.receiptRef || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, filteredTransactions, mode, typeFilter, catFilter, methodFilter, dateFrom, dateTo, search]);

  const categoriesAvailable = useMemo(() => {
    const set = new Set<string>();
    (mode === 'tracker' ? transactions : filteredTransactions).forEach((t) => set.add(t.category));
    return Array.from(set).sort();
  }, [transactions, filteredTransactions, mode]);

  const totalAmount = useMemo(
    () =>
      scoped
        .filter((t) => t.status === 'completed')
        .reduce(
          (sum, t) =>
            sum + convert(t.amount, t.currency, reportingCurrency).convertedAmount,
          0
        ),
    [scoped, convert, reportingCurrency]
  );

  // Current month budget utilisation
  const currentMonthKey = new Date().toISOString().slice(0, 7);
  const budgetRows = useMemo(() => {
    return budgets
      .filter((b) => b.monthKey === currentMonthKey)
      .map((b) => {
        const spent = transactions
          .filter(
            (t) =>
              t.type === 'expense' &&
              t.status === 'completed' &&
              t.category === b.category &&
              t.date.startsWith(currentMonthKey)
          )
          .reduce((acc, t) => acc + convert(t.amount, t.currency, b.currency).convertedAmount, 0);
        const pct = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
        return { ...b, spent, pct, remaining: Math.max(0, b.limitAmount - spent) };
      });
  }, [budgets, transactions, currentMonthKey, convert]);

  const openEdit = (tx: Transaction) => {
    setEditing(tx);
    setEditTitle(tx.title);
    setEditAmount(String(tx.amount));
    setEditCategory(tx.category);
    setEditNote(tx.note || '');
    setEditDate(tx.date);
    setEditTime(tx.time || '');
    setEditMethod(tx.paymentMethod || 'cash');
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const amt = Number(editAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    await updateTransaction(editing.id, {
      title: editTitle,
      amount: amt,
      category: editCategory,
      note: editNote,
      date: editDate,
      time: editTime,
      paymentMethod: editMethod,
    });
    setEditing(null);
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteTransaction(pendingDelete.id);
    setPendingDelete(null);
  };

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    const limitVal = Number(budgetLimit);
    if (!Number.isFinite(limitVal) || limitVal <= 0) return;
    await upsertBudget({
      id: generateSafeId('bud'),
      monthKey: currentMonthKey,
      category: budgetCat,
      currency: reportingCurrency,
      limitAmount: limitVal,
      alertThresholdPct: Math.min(100, Math.max(10, Number(budgetAlertPct) || 80)),
    });
    setBudgetLimit('');
    setBudgetModalOpen(false);
  };

  const handleExport = () => {
    exportRowsToCsv(
      `karomo_labs_${mode}_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Date', 'Time', 'Type', 'Method', 'Title', 'Category', 'Amount', 'Currency', `Converted (${reportingCurrency})`, 'Rate Used', 'Rate Source', 'Status', 'Receipt', 'Note'],
      scoped.map((t) => [
        t.date,
        t.time || '',
        t.type,
        t.paymentMethod || 'cash',
        t.title,
        t.category,
        t.amount,
        t.currency,
        convert(t.amount, t.currency, reportingCurrency).convertedAmount,
        t.exchangeRateUsed,
        t.rateSource,
        t.status,
        t.receiptRef || '',
        t.note || '',
      ])
    );
    pushToast({ title: 'CSV exported', detail: `${scoped.length} rows downloaded.`, tone: 'success' });
  };

  const headerMeta = {
    tracker: {
      kicker: 'TRANSACTION TRACKER',
      title: 'All',
      emphasis: 'Transactions',
      sub: 'Filter by type, payment method, category, or date range. Latest entries appear first.',
      addType: 'income' as TransactionType,
      addLabel: 'Add Entry',
    },
    income: {
      kicker: 'INCOME ENGINE',
      title: 'Income',
      emphasis: 'Streams',
      sub: 'Track salary, business revenue, sales, gifts, and investment profits in their original currencies.',
      addType: 'income' as TransactionType,
      addLabel: 'Add Income',
    },
    expenses: {
      kicker: 'EXPENSE & BUDGET ENGINE',
      title: 'Expenses and',
      emphasis: 'Personal Budget',
      sub: 'Monitor daily spending, recurring bills, and monthly budget thresholds with clear remaining balances.',
      addType: 'expense' as TransactionType,
      addLabel: 'Add Expense',
    },
    budgets: {
      kicker: 'BUDGET TRACKER',
      title: 'Monthly',
      emphasis: 'Budgets',
      sub: 'Set spending limits per category with automatic 80% warnings and over-budget alerts.',
      addType: 'expense' as TransactionType,
      addLabel: 'Log Expense',
    },
    overview: {
      kicker: 'FULL LEDGER',
      title: 'Financial',
      emphasis: 'Overview',
      sub: 'Search and audit every recorded transaction. Internal transfers and savings are always separated from spending.',
      addType: 'income' as TransactionType,
      addLabel: 'Add Entry',
    },
    savings: {
      kicker: 'SAVINGS & INVESTMENTS',
      title: 'Savings and',
      emphasis: 'Investments',
      sub: 'Monitor savings deposits, investment contributions, fund transfers, and total reserves held in active funds.',
      addType: 'savings' as TransactionType,
      addLabel: 'Add Savings',
    },
  }[mode];

  return (
    <div className="space-y-6">
      <PageHeading
        kicker={headerMeta.kicker}
        title={headerMeta.title}
        emphasis={headerMeta.emphasis}
        subtitle={headerMeta.sub}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              onClick={() => onOpenAdd(headerMeta.addType)}
              className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {headerMeta.addLabel}
            </button>
          </div>
        }
      />

      {/* Summary Bar */}
      <Card accent={mode === 'income' ? 'emerald' : 'gold'} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-[#FFF3E6]/60 tracking-[0.08em]">
            FILTERED TOTAL ({scoped.filter((t) => t.status === 'completed').length} COMPLETED ENTRIES)
          </p>
          <p className="font-mono-num text-3xl font-semibold text-[#FFF3E6] mt-1">
            {formatMoney(totalAmount, reportingCurrency, { hideValue: hideBalances })}
          </p>
        </div>
        {mode === 'savings' && (
          <div className="text-left sm:text-right">
            <p className="text-xs text-[#FFF3E6]/60">Total Held in Active Funds</p>
            <p className="font-mono-num text-2xl font-semibold text-[#E5BC4F]">
              {formatMoney(
                funds
                  .filter((f) => !f.archived)
                  .reduce((s, f) => s + convert(f.balance, f.currency, reportingCurrency).convertedAmount, 0),
                reportingCurrency,
                { hideValue: hideBalances }
              )}
            </p>
          </div>
        )}
      </Card>

      {/* Personal Budget Module (shown in budgets & expenses) */}
      {(mode === 'expenses' || mode === 'budgets') && (
        <Card>
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                Monthly Personal Budget ({currentMonthKey})
              </h2>
              <p className="text-xs text-[#FFF3E6]/60">
                Warns automatically at 80% used and highlights categories over budget.
              </p>
            </div>
            <button
              onClick={() => setBudgetModalOpen(true)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#0B6B3A]/40 border border-[#1FA34A]/40 text-xs font-medium text-white cursor-pointer"
            >
              + Set Budget
            </button>
          </div>
          {budgetRows.length === 0 ? (
            <p className="text-sm text-[#FFF3E6]/55 py-4">
              No monthly budget limits set yet. Add a category budget to monitor your spending pace.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {budgetRows.map((b) => {
                const isOver = b.pct >= 100;
                const isWarn = b.pct >= b.alertThresholdPct && !isOver;
                return (
                  <div
                    key={b.id}
                    className={`p-4 rounded-xl bg-[#050505] border space-y-2 ${
                      isOver
                        ? 'border-rose-500/50'
                        : isWarn
                        ? 'border-amber-400/50'
                        : 'border-white/[0.08]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#FFF3E6]">{b.category}</span>
                        {isOver && (
                          <span className="text-[10px] font-semibold text-rose-300 uppercase tracking-wider">
                            Over Budget
                          </span>
                        )}
                        {isWarn && (
                          <span className="text-[10px] font-semibold text-amber-300 uppercase tracking-wider">
                            Warning
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => deleteBudget(b.id)}
                        aria-label={`Remove ${b.category} budget`}
                        className="text-xs text-[#FFF3E6]/40 hover:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <WealthBar
                      percent={b.pct}
                      tone={isOver || isWarn ? 'warning' : 'emerald'}
                    />
                    <p className="text-xs text-[#FFF3E6]/75 leading-relaxed">
                      {isOver ? (
                        <>You have used {b.pct}% of your {b.category} budget (exceeded limit of {formatMoney(b.limitAmount, b.currency, { hideValue: hideBalances })}).</>
                      ) : (
                        <>
                          You have used {b.pct}% of your monthly {b.category} budget. You have{' '}
                          <span className="text-[#1FA34A] font-medium">
                            {100 - b.pct}% ({formatMoney(b.remaining, b.currency, { hideValue: hideBalances })}) remaining
                          </span>.
                        </>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Filters & Search */}
      <div className="space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#FFF3E6]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search description, category, receipt, or note..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#0C0F0D] border border-white/12 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#D4A017]/40"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="h-11 px-3 rounded-xl bg-[#0C0F0D] border border-white/12 text-sm text-white"
          >
            <option value="all">All categories</option>
            {categoriesAvailable.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value as 'all' | PaymentMethod)}
            className="h-11 px-3 rounded-xl bg-[#0C0F0D] border border-white/12 text-sm text-white"
          >
            <option value="all">All methods</option>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm.id} value={pm.id}>{pm.label}</option>
            ))}
          </select>
          {(mode === 'overview' || mode === 'tracker') && (
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
              className="h-11 px-3 rounded-xl bg-[#0C0F0D] border border-white/12 text-sm text-white"
            >
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="savings">Savings</option>
              <option value="investment">Investment</option>
              <option value="transfer">Transfer</option>
            </select>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-[#FFF3E6]/50">Date range:</span>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-[#0C0F0D] border border-white/12 text-xs text-white"
          />
          <span className="text-[#FFF3E6]/45">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-9 px-2.5 rounded-lg bg-[#0C0F0D] border border-white/12 text-xs text-white"
          />
          {(dateFrom || dateTo || search || catFilter !== 'all' || typeFilter !== 'all' || methodFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setDateFrom('');
                setDateTo('');
                setSearch('');
                setCatFilter('all');
                setTypeFilter('all');
                setMethodFilter('all');
              }}
              className="text-xs text-[#E5BC4F] hover:underline ml-2 cursor-pointer"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* Ledger list */}
      {scoped.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No matching records"
          description="Try clearing your search filter or add a new entry."
          actionLabel={headerMeta.addLabel}
          onAction={() => onOpenAdd(headerMeta.addType)}
        />
      ) : (
        <Card className="p-0 overflow-hidden">
          <div className="divide-y divide-white/[0.06]">
            {scoped.map((tx) => {
              const isIn = tx.type === 'income';
              const isSavings = tx.type === 'savings';
              const isTransfer = tx.type === 'transfer';
              return (
                <div
                  key={tx.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02] transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                        isIn
                          ? 'bg-[#0B6B3A]/35 text-[#1FA34A]'
                          : isSavings
                          ? 'bg-[#1FA34A]/20 text-[#1FA34A]'
                          : isTransfer
                          ? 'bg-[#D4A017]/15 text-[#D4A017]'
                          : tx.type === 'investment'
                          ? 'bg-emerald-950 text-[#E5BC4F]'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {isIn ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : isSavings ? (
                        <PiggyBank className="w-4 h-4" />
                      ) : isTransfer ? (
                        <ArrowLeftRight className="w-4 h-4" />
                      ) : tx.type === 'investment' ? (
                        <TrendingUp className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#FFF3E6] truncate">{tx.title}</p>
                      <p className="text-xs text-[#FFF3E6]/55">
                        {tx.category} · {formatShortDate(tx.date)}
                        {tx.time ? ` ${tx.time}` : ''} · {tx.type}
                        {tx.paymentMethod ? ` · ${tx.paymentMethod.toUpperCase()}` : ''}
                        {tx.recurring ? ` · Recurring (${tx.recurrenceRule})` : ''}
                        {tx.status === 'scheduled' ? ' · Scheduled' : ''}
                      </p>
                      {(tx.note || tx.receiptRef) && (
                        <p className="text-xs text-[#FFF3E6]/45 mt-1 truncate">
                          {tx.receiptRef ? `Ref: ${tx.receiptRef}` : ''}
                          {tx.receiptRef && tx.note ? ' · ' : ''}
                          {tx.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 pl-13 sm:pl-0">
                    <div className="text-left sm:text-right">
                      <p
                        className={`font-mono-num text-sm font-semibold ${
                          isIn || isSavings ? 'text-[#1FA34A]' : isTransfer ? 'text-[#E5BC4F]' : 'text-[#FFF3E6]'
                        }`}
                      >
                        {isIn ? '+' : isTransfer || isSavings ? '' : '-'}
                        {formatMoney(tx.amount, tx.currency, { hideValue: hideBalances })}
                      </p>
                      {tx.currency !== reportingCurrency && (
                        <p className="text-[11px] font-mono-num text-[#FFF3E6]/45">
                          ≈ {formatMoney(convert(tx.amount, tx.currency).convertedAmount, reportingCurrency, { hideValue: hideBalances })}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEdit(tx)}
                        aria-label={`Edit ${tx.title}`}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#FFF3E6]/55 hover:text-[#E5BC4F] hover:bg-white/5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setPendingDelete(tx)}
                        aria-label={`Delete ${tx.title}`}
                        className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[#FFF3E6]/55 hover:text-rose-300 hover:bg-white/5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Confirm Delete Modal */}
      <ModalSheet
        open={Boolean(pendingDelete)}
        title="Delete Transaction?"
        subtitle="This action cannot be undone and will be logged in your Audit Log."
        onClose={() => setPendingDelete(null)}
        maxWidth="max-w-sm"
      >
        {pendingDelete && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#050505] border border-white/10 text-sm">
              <p className="font-medium text-[#FFF3E6]">{pendingDelete.title}</p>
              <p className="text-xs text-[#FFF3E6]/60 mt-1">
                {pendingDelete.category} · {formatMoney(pendingDelete.amount, pendingDelete.currency)} · {formatShortDate(pendingDelete.date)}
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="min-h-[42px] px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      {/* Edit Transaction Modal */}
      <ModalSheet
        open={Boolean(editing)}
        title="Edit Transaction"
        subtitle="Changes are logged automatically in your immutable Audit Log."
        onClose={() => setEditing(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={saveEdit} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Description</span>
            <input
              type="text"
              required
              maxLength={120}
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Amount ({editing?.currency})</span>
              <input
                type="number"
                step="any"
                min="0.01"
                required
                value={editAmount}
                onChange={(e) => setEditAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Payment Method</span>
              <select
                value={editMethod}
                onChange={(e) => setEditMethod(e.target.value as PaymentMethod)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>{pm.label}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Date</span>
              <input
                type="date"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Time</span>
              <input
                type="time"
                value={editTime}
                onChange={(e) => setEditTime(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Category</span>
            <input
              type="text"
              required
              maxLength={64}
              value={editCategory}
              onChange={(e) => setEditCategory(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Note</span>
            <textarea
              rows={2}
              maxLength={400}
              value={editNote}
              onChange={(e) => setEditNote(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              Save Changes
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Budget Modal */}
      <ModalSheet
        open={budgetModalOpen}
        title="Set Monthly Category Budget"
        subtitle={`Applies to ${currentMonthKey} in ${reportingCurrency}.`}
        onClose={() => setBudgetModalOpen(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Category</span>
            <select
              value={budgetCat}
              onChange={(e) => setBudgetCat(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            >
              {allExpenseCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Monthly limit ({reportingCurrency})</span>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={budgetLimit}
              onChange={(e) => setBudgetLimit(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Alert me at (%)</span>
            <input
              type="number"
              min="10"
              max="100"
              value={budgetAlertPct}
              onChange={(e) => setBudgetAlertPct(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setBudgetModalOpen(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              Save Budget
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
