import React, { useMemo, useState } from 'react';
import {
  Archive,
  Briefcase,
  Car,
  Dumbbell,
  GraduationCap,
  Lock,
  Pencil,
  Plus,
  Shield,
  Trash2,
  Unlock,
  Wallet,
} from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { CURRENCIES, formatMoney, formatShortDate, generateSafeId } from '../lib/currency';
import type { CurrencyCode, Fund, FundCategory, LockType, TransactionType } from '../types/finance';
import { Card, EmptyState, ModalSheet, PageHeading, ProgressRing, WealthBar } from '../components/ui/Primitives';

function getFundIcon(cat: FundCategory) {
  if (cat === 'business') return <Briefcase className="w-5 h-5" />;
  if (cat === 'transport') return <Car className="w-5 h-5" />;
  if (cat === 'health') return <Dumbbell className="w-5 h-5" />;
  if (cat === 'education') return <GraduationCap className="w-5 h-5" />;
  if (cat === 'emergency') return <Shield className="w-5 h-5" />;
  return <Wallet className="w-5 h-5" />;
}

interface Props {
  onOpenAddForFund: (type: TransactionType, fundId: string) => void;
}

export function FundsView({ onOpenAddForFund }: Props) {
  const {
    funds,
    transactions,
    reportingCurrency,
    hideBalances,
    createFund,
    updateFund,
    deleteFund,
    seedStarterFundsForUser,
    authMode,
  } = useFinance();

  const [showArchived, setShowArchived] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFund, setEditingFund] = useState<Fund | null>(null);

  // Create / edit form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FundCategory>('custom');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(reportingCurrency);
  const [targetAmount, setTargetAmount] = useState('');
  const [lockType, setLockType] = useState<LockType>('none');
  const [maturityDate, setMaturityDate] = useState('');

  // Allocation pocket form
  const [newAllocName, setNewAllocName] = useState('');
  const [newAllocTarget, setNewAllocTarget] = useState('');

  const visibleFunds = useMemo(
    () => funds.filter((f) => Boolean(f.archived) === showArchived),
    [funds, showArchived]
  );

  const activeFund = useMemo(() => {
    if (selectedId) {
      const found = visibleFunds.find((f) => f.id === selectedId);
      if (found) return found;
    }
    return visibleFunds[0] || null;
  }, [visibleFunds, selectedId]);

  const fundTransactions = useMemo(() => {
    if (!activeFund) return [];
    return transactions
      .filter((t) => t.fundId === activeFund.id || t.targetFundId === activeFund.id)
      .slice(0, 12);
  }, [transactions, activeFund]);

  const openCreateModal = () => {
    setEditingFund(null);
    setName('');
    setCategory('custom');
    setDescription('');
    setCurrency(reportingCurrency);
    setTargetAmount('500000');
    setLockType('none');
    setMaturityDate('');
    setModalOpen(true);
  };

  const openEditModal = (fund: Fund) => {
    setEditingFund(fund);
    setName(fund.name);
    setCategory(fund.category);
    setDescription(fund.description || '');
    setCurrency(fund.currency);
    setTargetAmount(String(fund.targetAmount));
    setLockType(fund.lockType);
    setMaturityDate(fund.maturityDate || '');
    setModalOpen(true);
  };

  const handleSaveFund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editingFund) {
      await updateFund(editingFund.id, {
        name,
        description,
        currency,
        targetAmount: Number(targetAmount) || 0,
        lockType,
        maturityDate: lockType === 'none' ? '' : maturityDate,
      });
    } else {
      await createFund({
        name,
        category,
        description,
        currency,
        balance: 0,
        targetAmount: Number(targetAmount) || 0,
        lockType,
        maturityDate: lockType === 'none' ? '' : maturityDate,
        archived: false,
        allocations: [],
      });
    }
    setModalOpen(false);
  };

  const handleAddAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFund || !newAllocName.trim()) return;
    const next = [
      ...activeFund.allocations,
      {
        id: generateSafeId('al'),
        name: newAllocName.trim().slice(0, 60),
        description: 'Custom allocation pocket',
        amount: 0,
        target: Math.max(0, Number(newAllocTarget) || 0),
      },
    ];
    await updateFund(activeFund.id, { allocations: next });
    setNewAllocName('');
    setNewAllocTarget('');
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="INDEPENDENT FUND MANAGEMENT"
        title="Individual"
        emphasis="Funds"
        subtitle="Manage separate balances, targets, currencies, allocation sub-pockets, and Strict or Protected savings locks."
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowArchived(!showArchived)}
              className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6]/85 hover:bg-white/5 flex items-center gap-1.5 cursor-pointer"
            >
              <Archive className="w-3.5 h-3.5" />
              {showArchived ? 'Active Funds' : 'Archived'}
            </button>
            <button
              onClick={openCreateModal}
              className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Fund
            </button>
          </div>
        }
      />

      {visibleFunds.length === 0 ? (
        <EmptyState
          icon={<Wallet className="w-6 h-6" />}
          title={showArchived ? 'No archived funds' : 'No funds yet'}
          description={
            showArchived
              ? 'Funds you archive will remain safely stored here.'
              : 'Create a custom fund or launch the 5 standard K Labs Tracker starter funds at zero balance.'
          }
          actionLabel={!showArchived && authMode === 'authenticated' ? 'Create 5 Starter Funds' : 'Create Custom Fund'}
          onAction={!showArchived && authMode === 'authenticated' ? seedStarterFundsForUser : openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Fund selector list */}
          <div className="lg:col-span-4 space-y-2.5">
            {visibleFunds.map((f) => {
              const pct = f.targetAmount > 0 ? Math.min(100, Math.round((f.balance / f.targetAmount) * 100)) : 0;
              const isActive = activeFund?.id === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setSelectedId(f.id)}
                  className={`w-full text-left p-4 rounded-2xl transition-colors cursor-pointer space-y-2.5 ${
                    isActive
                      ? 'bg-[#0B6B3A]/25 gold-border'
                      : 'bg-[#0C0F0D] border border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-[#D4A017]/12 text-[#D4A017] flex items-center justify-center shrink-0">
                        {getFundIcon(f.category)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[#FFF3E6] truncate">{f.name}</p>
                        <p className="text-xs text-[#FFF3E6]/55">
                          {f.currency} · {f.lockType === 'none' ? 'Unlocked' : `${f.lockType === 'strict' ? 'Strict' : 'Protected'} lock`}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-num text-xs text-[#E5BC4F] shrink-0">{pct}%</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono-num">
                    <span className="text-[#FFF3E6]">
                      {formatMoney(f.balance, f.currency, { hideValue: hideBalances })}
                    </span>
                    <span className="text-[#FFF3E6]/50">
                      Target {formatMoney(f.targetAmount, f.currency, { compact: true, hideValue: hideBalances })}
                    </span>
                  </div>
                  <WealthBar percent={pct} />
                </button>
              );
            })}
          </div>

          {/* Active fund detail workspace */}
          {activeFund && (
            <div className="lg:col-span-8 space-y-5">
              <Card accent="gold">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="space-y-1.5 min-w-0">
                    <p className="text-xs text-[#D4A017] tracking-[0.12em]">
                      {activeFund.category.toUpperCase()} FUND · {activeFund.currency}
                    </p>
                    <h2 className="font-display text-3xl font-semibold text-white">
                      {activeFund.name}
                    </h2>
                    {activeFund.description && (
                      <p className="text-xs text-[#FFF3E6]/65 max-w-lg">{activeFund.description}</p>
                    )}
                    <p className="font-mono-num text-3xl sm:text-4xl font-semibold text-[#FFF3E6] pt-2">
                      {formatMoney(activeFund.balance, activeFund.currency, { hideValue: hideBalances })}
                    </p>
                    <p className="text-xs text-[#FFF3E6]/55">
                      Goal: {formatMoney(activeFund.targetAmount, activeFund.currency, { hideValue: hideBalances })}
                      {activeFund.lockType !== 'none' && activeFund.maturityDate
                        ? ` · ${activeFund.lockType === 'strict' ? 'Strict Lock' : 'Protected Lock'} until ${formatShortDate(activeFund.maturityDate)}`
                        : ' · Flexible withdrawals enabled'}
                    </p>
                  </div>

                  <ProgressRing
                    percent={
                      activeFund.targetAmount > 0
                        ? (activeFund.balance / activeFund.targetAmount) * 100
                        : 0
                    }
                    size={104}
                    stroke={8}
                    sublabel="funded"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5 mt-5 pt-5 border-t border-white/[0.08]">
                  <button
                    onClick={() => onOpenAddForFund('income', activeFund.id)}
                    className="min-h-[40px] px-4 rounded-xl gold-cta text-xs font-semibold cursor-pointer"
                  >
                    + Add Funds
                  </button>
                  <button
                    onClick={() => onOpenAddForFund('transfer', activeFund.id)}
                    className="min-h-[40px] px-4 rounded-xl bg-white/[0.06] border border-white/15 text-xs font-medium text-[#FFF3E6] cursor-pointer"
                  >
                    Transfer Out
                  </button>
                  <button
                    onClick={() => openEditModal(activeFund)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-[#FFF3E6]/85 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit / Lock
                  </button>
                  <button
                    onClick={() => updateFund(activeFund.id, { archived: !activeFund.archived })}
                    className="min-h-[40px] px-3.5 rounded-xl bg-white/[0.04] border border-white/15 text-xs text-[#FFF3E6]/85 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" /> {activeFund.archived ? 'Restore' : 'Archive'}
                  </button>
                  <button
                    onClick={() => deleteFund(activeFund.id)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-rose-500/10 border border-rose-400/25 text-xs text-rose-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                </div>
              </Card>

              {/* Lock status explainer */}
              <Card accent={activeFund.lockType === 'none' ? 'neutral' : 'emerald'}>
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#D4A017]/15 text-[#D4A017] flex items-center justify-center shrink-0">
                    {activeFund.lockType === 'none' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  </div>
                  <div className="text-xs leading-relaxed text-[#FFF3E6]/80">
                    {activeFund.lockType === 'strict' && (
                      <>
                        <p className="font-semibold text-[#FFF3E6] text-sm">Strict Lock Protection</p>
                        <p className="mt-0.5">
                          Withdrawals and transfers out are blocked until{' '}
                          <span className="text-[#E5BC4F]">{formatShortDate(activeFund.maturityDate || '')}</span>.
                        </p>
                      </>
                    )}
                    {activeFund.lockType === 'protected' && (
                      <>
                        <p className="font-semibold text-[#FFF3E6] text-sm">Protected Lock Active</p>
                        <p className="mt-0.5">
                          Early withdrawal before{' '}
                          <span className="text-[#E5BC4F]">{formatShortDate(activeFund.maturityDate || '')}</span>{' '}
                          requires explicit confirmation, PIN verification, and creates an immutable audit record.
                        </p>
                      </>
                    )}
                    {activeFund.lockType === 'none' && (
                      <>
                        <p className="font-semibold text-[#FFF3E6] text-sm">Unlocked Flexible Savings</p>
                        <p className="mt-0.5">
                          Use Edit / Lock to protect this fund with a Strict or Protected lock maturity date.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </Card>

              {/* Allocation Sub-pockets */}
              <Card>
                <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-1">
                  Fund Allocations
                </h3>
                <p className="text-xs text-[#FFF3E6]/55 mb-4">
                  Organise this fund into purposeful sub-pockets (maximum 12 per fund).
                </p>
                {activeFund.allocations.length === 0 ? (
                  <p className="text-xs text-[#FFF3E6]/50 py-3">No sub-pockets configured yet.</p>
                ) : (
                  <div className="space-y-4 mb-5">
                    {activeFund.allocations.map((al) => {
                      const pct = al.target > 0 ? Math.min(100, Math.round((al.amount / al.target) * 100)) : 0;
                      return (
                        <div key={al.id} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-3 text-sm">
                            <div className="min-w-0">
                              <p className="text-[#FFF3E6] font-medium truncate">{al.name}</p>
                              <p className="text-[11px] text-[#FFF3E6]/50 truncate">{al.description}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono-num text-xs text-[#FFF3E6]">
                                {formatMoney(al.amount, activeFund.currency, { hideValue: hideBalances })}
                              </p>
                              <p className="font-mono-num text-[11px] text-[#E5BC4F]">{pct}% of target</p>
                            </div>
                          </div>
                          <WealthBar percent={pct} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeFund.allocations.length < 12 && (
                  <form onSubmit={handleAddAllocation} className="grid grid-cols-1 sm:grid-cols-[1fr_140px_auto] gap-2.5 pt-3 border-t border-white/[0.07]">
                    <input
                      type="text"
                      maxLength={60}
                      placeholder="New pocket name..."
                      value={newAllocName}
                      onChange={(e) => setNewAllocName(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-xs"
                    />
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="Target"
                      value={newAllocTarget}
                      onChange={(e) => setNewAllocTarget(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-[#050505] border border-white/15 text-white font-mono-num text-xs"
                    />
                    <button
                      type="submit"
                      className="h-10 px-4 rounded-xl bg-[#0B6B3A]/45 border border-[#1FA34A]/45 text-xs font-medium text-white cursor-pointer"
                    >
                      Add Pocket
                    </button>
                  </form>
                )}
              </Card>

              {/* Fund History */}
              <Card>
                <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-3">
                  Fund Activity History
                </h3>
                {fundTransactions.length === 0 ? (
                  <p className="text-xs text-[#FFF3E6]/55 py-4">
                    Transactions linked to {activeFund.name} will appear here.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06]">
                    {fundTransactions.map((tx) => (
                      <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <p className="text-[#FFF3E6] truncate">{tx.title}</p>
                          <p className="text-xs text-[#FFF3E6]/50">
                            {formatShortDate(tx.date)} · {tx.type}
                          </p>
                        </div>
                        <span className="font-mono-num text-xs text-[#E5BC4F] shrink-0">
                          {formatMoney(tx.amount, tx.currency, { hideValue: hideBalances })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Fund Modal */}
      <ModalSheet
        open={modalOpen}
        title={editingFund ? 'Edit Fund & Lock' : 'Create New Fund'}
        subtitle="Each fund tracks its own currency, target, allocations, and optional savings lock."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveFund} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Fund Name</span>
            <input
              type="text"
              required
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Solar Upgrade Reserve"
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Category</span>
              <select
                value={category}
                disabled={Boolean(editingFund)}
                onChange={(e) => setCategory(e.target.value as FundCategory)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm disabled:opacity-60"
              >
                <option value="business">Business & Growth</option>
                <option value="transport">Car & Transport</option>
                <option value="health">Health & Gym</option>
                <option value="education">Education & Skills</option>
                <option value="emergency">Emergency Fund</option>
                <option value="custom">Custom Fund</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Target Amount ({currency})</span>
            <input
              type="number"
              min="0"
              step="any"
              required
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Purpose / Notes</span>
            <textarea
              rows={2}
              maxLength={240}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/[0.08]">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Savings Lock Type</span>
              <select
                value={lockType}
                onChange={(e) => setLockType(e.target.value as LockType)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              >
                <option value="none">No lock (flexible)</option>
                <option value="protected">Protected Lock (PIN + confirm)</option>
                <option value="strict">Strict Lock (no early withdrawal)</option>
              </select>
            </label>
            {lockType !== 'none' && (
              <label className="block">
                <span className="text-xs text-[#FFF3E6]/65 block mb-1">Maturity Date</span>
                <input
                  type="date"
                  required
                  value={maturityDate}
                  onChange={(e) => setMaturityDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
                />
              </label>
            )}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              {editingFund ? 'Save Changes' : 'Create Fund'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
