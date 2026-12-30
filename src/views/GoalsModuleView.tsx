import React, { useMemo, useState } from 'react';
import {
  Building2,
  Calendar,
  Download,
  HeartHandshake,
  Plane,
  Plus,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useFinance } from '../context/FinanceContext';
import { ASSETS } from '../lib/demoData';
import {
  CURRENCIES,
  daysUntil,
  exportRowsToCsv,
  formatMoney,
  formatShortDate,
  generateSafeId,
} from '../lib/currency';
import type { CurrencyCode, FinancialGoal, GoalLineItem, GoalModule } from '../types/finance';
import { Card, EmptyState, ModalSheet, PageHeading, ProgressRing, SafeImage, WealthBar } from '../components/ui/Primitives';

interface Props {
  section: 'travel' | 'property' | 'family' | 'charity';
}

function defaultItemsForModule(module: GoalModule): GoalLineItem[] {
  if (module === 'travel') {
    return [
      { id: generateSafeId('i'), name: 'Transport', description: 'Flights & transfers', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Accommodation', description: 'Lodging & nights', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Food', description: 'Meals & dining', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Activities', description: 'Tours & experiences', allocated: 0, spent: 0, status: 'upcoming' },
    ];
  }
  if (module === 'property') {
    return [
      { id: generateSafeId('i'), name: 'Land Costs', description: 'Plot purchase & title', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Materials', description: 'Blocks, cement & steel', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Labour', description: 'Artisans & supervision', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Utilities', description: 'Water, power & drainage', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Finishing', description: 'Roofing, tiles & paint', allocated: 0, spent: 0, status: 'upcoming' },
    ];
  }
  if (module === 'parents') {
    return [
      { id: generateSafeId('i'), name: 'Medical Support', description: 'Clinic & prescriptions', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Housing', description: 'Upkeep & utilities', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Food', description: 'Monthly groceries', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Education', description: 'Family learning support', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Family Savings', description: 'Reserve fund', allocated: 0, spent: 0, status: 'upcoming' },
    ];
  }
  if (module === 'adoption') {
    return [
      { id: generateSafeId('i'), name: 'Legal Expenses', description: 'Agency & court fees', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Home Preparation', description: 'Furnishing & safety', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Child Education', description: 'Schooling reserve', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Healthcare', description: 'Medical & cover', allocated: 0, spent: 0, status: 'upcoming' },
      { id: generateSafeId('i'), name: 'Long-Term Savings', description: 'Future trust reserve', allocated: 0, spent: 0, status: 'upcoming' },
    ];
  }
  return [
    { id: generateSafeId('i'), name: 'Education Giving', description: 'Scholarships & schools', allocated: 0, spent: 0, status: 'upcoming' },
    { id: generateSafeId('i'), name: 'Health Trust', description: 'Community healthcare', allocated: 0, spent: 0, status: 'upcoming' },
    { id: generateSafeId('i'), name: 'Family Relief', description: 'Direct household aid', allocated: 0, spent: 0, status: 'upcoming' },
  ];
}

export function GoalsModuleView({ section }: Props) {
  const {
    goals,
    transactions,
    reportingCurrency,
    hideBalances,
    upsertGoal,
    contributeToGoal,
    spendFromGoal,
    pushToast,
  } = useFinance();

  const [familyTab, setFamilyTab] = useState<'parents' | 'adoption'>('parents');
  const activeModule: GoalModule = section === 'family' ? familyTab : section;

  const activeGoal = useMemo(
    () => goals.find((g) => g.module === activeModule) || null,
    [goals, activeModule]
  );

  // Create/edit goal modal
  const [goalModal, setGoalModal] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [location, setLocation] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(reportingCurrency);
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [givingPercent, setGivingPercent] = useState('10');

  // Action modal (contribute or spend)
  const [actionMode, setActionMode] = useState<'contribute' | 'spend' | null>(null);
  const [actionAmount, setActionAmount] = useState('');
  const [actionItemId, setActionItemId] = useState('');
  const [actionNote, setActionNote] = useState('');

  // Compound projection parameter for adoption / long-term view
  const [annualYield, setAnnualYield] = useState(7.5);

  const openGoalEditor = (existing?: FinancialGoal | null) => {
    if (existing) {
      setTitle(existing.title);
      setSubtitle(existing.subtitle || '');
      setLocation(existing.locationOrBeneficiary || '');
      setCurrency(existing.currency);
      setTargetAmount(String(existing.targetAmount));
      setTargetDate(existing.targetDate || '');
      setGivingPercent(String(existing.givingPercent ?? 10));
    } else {
      setTitle(
        activeModule === 'travel'
          ? 'Next Coastal Trip'
          : activeModule === 'property'
          ? 'Home Construction Project'
          : activeModule === 'parents'
          ? "Parents' Wealth & Support"
          : activeModule === 'adoption'
          ? 'Adoption & Family Future Fund'
          : 'Charity & Trust Giving'
      );
      setSubtitle('');
      setLocation('');
      setCurrency(reportingCurrency);
      setTargetAmount(activeModule === 'property' ? '3500000' : '250000');
      setTargetDate('');
      setGivingPercent('10');
    }
    setGoalModal(true);
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const tAmt = Number(targetAmount);
    if (!title.trim() || !Number.isFinite(tAmt) || tAmt <= 0) return;
    await upsertGoal({
      id: activeGoal?.id || generateSafeId(`goal_${activeModule}`),
      module: activeModule,
      title,
      subtitle,
      locationOrBeneficiary: location,
      currency,
      targetAmount: tAmt,
      savedAmount: activeGoal?.savedAmount || 0,
      spentAmount: activeGoal?.spentAmount || 0,
      targetDate,
      givingPercent: activeModule === 'charity' ? Number(givingPercent) || 0 : undefined,
      items: activeGoal?.items || defaultItemsForModule(activeModule),
    });
    setGoalModal(false);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoal) return;
    const amt = Number(actionAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    if (actionMode === 'contribute') {
      await contributeToGoal(activeGoal.id, amt, actionItemId || undefined, actionNote);
    } else if (actionMode === 'spend') {
      await spendFromGoal(activeGoal.id, amt, actionItemId || undefined, actionNote);
    }
    setActionAmount('');
    setActionNote('');
    setActionMode(null);
  };

  const handleExportGiving = () => {
    if (!activeGoal) return;
    exportRowsToCsv(
      `klabs_giving_report_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Category / Beneficiary', 'Allocated', 'Given', 'Status', 'Currency'],
      activeGoal.items.map((it) => [it.name, it.allocated, it.spent, it.status, activeGoal.currency])
    );
    pushToast({ title: 'Giving report exported', detail: 'CSV downloaded.', tone: 'success' });
  };

  const projectionData = useMemo(() => {
    if (!activeGoal || activeModule !== 'adoption') return [];
    const start = activeGoal.savedAmount;
    const years = 8;
    const rows = [];
    for (let y = 0; y <= years; y++) {
      const value = Math.round(start * Math.pow(1 + annualYield / 100, y));
      rows.push({
        year: `${new Date().getFullYear() + y}`,
        Projected: value,
      });
    }
    return rows;
  }, [activeGoal, activeModule, annualYield]);

  const linkedTxs = useMemo(() => {
    if (!activeGoal) return [];
    return transactions.filter((t) => t.goalId === activeGoal.id).slice(0, 8);
  }, [transactions, activeGoal]);

  const meta = {
    travel: {
      kicker: 'TRAVEL & LIFESTYLE',
      title: 'Trips and Travel',
      emphasis: 'Savings',
      sub: 'Plan destinations, dates, daily savings pace, and itemized trip readiness.',
      icon: <Plane className="w-6 h-6" />,
      hero: ASSETS.diani,
    },
    property: {
      kicker: 'PROPERTY & ASSETS',
      title: 'Property and House',
      emphasis: 'Building',
      sub: 'Track land, materials, labour, utilities, finishing stages, and remaining build budget.',
      icon: <Building2 className="w-6 h-6" />,
      hero: ASSETS.house,
    },
    family: {
      kicker: 'FAMILY & DEPENDANTS',
      title: 'Family Care and',
      emphasis: 'Future Fund',
      sub: 'Configure monthly support for parents and long-term adoption & child education milestones.',
      icon: <Users className="w-6 h-6" />,
      hero: ASSETS.banner,
    },
    charity: {
      kicker: 'CHARITY & TRUST GIVING',
      title: 'Charity and',
      emphasis: 'Trust Giving',
      sub: 'Track monthly donations, annual pledges, giving percentage, beneficiaries, and annual reports.',
      icon: <HeartHandshake className="w-6 h-6" />,
      hero: ASSETS.banner,
    },
  }[section];

  const savedPct =
    activeGoal && activeGoal.targetAmount > 0
      ? Math.min(100, Math.round((activeGoal.savedAmount / activeGoal.targetAmount) * 100))
      : 0;
  const remaining = activeGoal ? Math.max(0, activeGoal.targetAmount - activeGoal.savedAmount) : 0;
  const daysLeft = activeGoal?.targetDate ? daysUntil(activeGoal.targetDate) : null;
  const savePerDay = daysLeft && daysLeft > 0 ? Math.ceil(remaining / daysLeft) : null;

  return (
    <div className="space-y-6">
      <PageHeading
        kicker={meta.kicker}
        title={meta.title}
        emphasis={meta.emphasis}
        subtitle={meta.sub}
        action={
          activeGoal && (
            <div className="flex items-center gap-2">
              {activeModule === 'charity' && (
                <button
                  onClick={handleExportGiving}
                  className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6] flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Annual Report
                </button>
              )}
              <button
                onClick={() => openGoalEditor(activeGoal)}
                className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs text-[#FFF3E6] cursor-pointer"
              >
                Configure
              </button>
              <button
                onClick={() => {
                  setActionMode('contribute');
                  setActionItemId('');
                }}
                className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {activeModule === 'charity' ? 'Log Giving' : 'Add Savings'}
              </button>
            </div>
          )
        }
      />

      {section === 'family' && (
        <div className="inline-flex p-1 rounded-xl bg-white/[0.04] border border-white/[0.08]">
          <button
            onClick={() => setFamilyTab('parents')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              familyTab === 'parents'
                ? 'bg-[#0B6B3A]/55 text-white border border-[#1FA34A]/50'
                : 'text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            Parents' Wealth & Support
          </button>
          <button
            onClick={() => setFamilyTab('adoption')}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
              familyTab === 'adoption'
                ? 'bg-[#0B6B3A]/55 text-white border border-[#1FA34A]/50'
                : 'text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            Adoption & Family Future Fund
          </button>
        </div>
      )}

      {!activeGoal ? (
        <EmptyState
          icon={meta.icon}
          title={`Set up your ${activeModule === 'parents' ? "Parents' Support" : activeModule === 'adoption' ? 'Adoption Future' : meta.title} plan`}
          description="This module is independently configurable. Set your own target, currency, dates, and line items with zero hardcoded figures."
          actionLabel="Configure Plan"
          onAction={() => openGoalEditor(null)}
        />
      ) : (
        <div className="space-y-5">
          {/* Hero banner card */}
          <div className="relative overflow-hidden rounded-2xl gold-border bg-[#0C0F0D] kl-always-dark">
            <SafeImage
              src={meta.hero}
              alt={activeGoal.title}
              className="absolute inset-0 w-full h-full object-cover opacity-50 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/75 to-[#050505]/30 pointer-events-none" />
            <div className="relative p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2">
                <p className="text-xs text-[#E5BC4F] tracking-[0.12em]">
                  {activeGoal.locationOrBeneficiary || activeModule.toUpperCase()}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white">
                  {activeGoal.title}
                </h2>
                {activeGoal.subtitle && (
                  <p className="text-sm text-[#FFF3E6]/75 max-w-xl">{activeGoal.subtitle}</p>
                )}
                <div className="pt-2 flex flex-wrap items-baseline gap-x-6 gap-y-2">
                  <div>
                    <p className="text-[11px] text-[#FFF3E6]/60">
                      {activeModule === 'charity' ? 'TOTAL GIVEN' : 'SAVED SO FAR'}
                    </p>
                    <p className="font-mono-num text-3xl font-semibold text-[#FFF3E6]">
                      {formatMoney(activeGoal.savedAmount, activeGoal.currency, { hideValue: hideBalances })}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#FFF3E6]/60">
                      {activeModule === 'charity' ? 'ANNUAL PLEDGE' : 'TARGET BUDGET'}
                    </p>
                    <p className="font-mono-num text-xl font-semibold text-[#E5BC4F]">
                      {formatMoney(activeGoal.targetAmount, activeGoal.currency, { hideValue: hideBalances })}
                    </p>
                  </div>
                  {activeModule === 'property' && (
                    <div>
                      <p className="text-[11px] text-[#FFF3E6]/60">ACTUAL SPENT</p>
                      <p className="font-mono-num text-xl font-semibold text-rose-300">
                        {formatMoney(activeGoal.spentAmount, activeGoal.currency, { hideValue: hideBalances })}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <ProgressRing percent={savedPct} size={96} stroke={8} sublabel="funded" />
                {activeGoal.targetDate && (
                  <div className="text-xs space-y-1">
                    <p className="text-[#FFF3E6]/60 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#D4A017]" /> Target Date
                    </p>
                    <p className="font-medium text-[#FFF3E6]">{formatShortDate(activeGoal.targetDate)}</p>
                    {daysLeft !== null && (
                      <p className="text-[#1FA34A]">
                        {daysLeft > 0 ? `${daysLeft} days left` : 'Target date reached'}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Plain-language guidance strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card>
              <p className="text-xs text-[#FFF3E6]/60">Remaining to Goal</p>
              <p className="font-mono-num text-xl font-semibold text-white mt-1">
                {formatMoney(remaining, activeGoal.currency, { hideValue: hideBalances })}
              </p>
            </Card>
            <Card>
              <p className="text-xs text-[#FFF3E6]/60">
                {activeModule === 'charity'
                  ? 'Configured Giving Rate'
                  : savePerDay
                  ? 'Suggested Daily Pace'
                  : 'Spent / Disbursed'}
              </p>
              <p className="font-mono-num text-xl font-semibold text-[#E5BC4F] mt-1">
                {activeModule === 'charity'
                  ? `${activeGoal.givingPercent ?? 0}% of income`
                  : savePerDay
                  ? `${formatMoney(savePerDay, activeGoal.currency, { hideValue: hideBalances })}/day`
                  : formatMoney(activeGoal.spentAmount, activeGoal.currency, { hideValue: hideBalances })}
              </p>
            </Card>
            <Card accent="emerald">
              <p className="text-xs text-[#FFF3E6]/60">Quick Disbursement</p>
              <button
                onClick={() => {
                  setActionMode('spend');
                  setActionItemId('');
                }}
                className="mt-1 text-sm font-medium text-[#1FA34A] hover:underline cursor-pointer"
              >
                Record expense or payout from plan
              </button>
            </Card>
          </div>

          {/* Breakdown Items / Construction Stages */}
          <Card>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                  {activeModule === 'property'
                    ? 'Construction Stages & Costs'
                    : activeModule === 'charity'
                    ? 'Beneficiaries & Giving Categories'
                    : 'Breakdown & Progress'}
                </h3>
                <p className="text-xs text-[#FFF3E6]/55">
                  Actual recorded progress clearly separated from targets.
                </p>
              </div>
            </div>
            <div className="space-y-4">
              {activeGoal.items.map((item) => {
                const denom = activeGoal.targetAmount > 0 ? Math.max(item.allocated, activeGoal.targetAmount / Math.max(1, activeGoal.items.length)) : 1;
                const pct =
                  item.allocated > 0
                    ? activeModule === 'property' || activeModule === 'charity' || activeModule === 'parents'
                      ? Math.min(100, Math.round((item.spent / item.allocated) * 100))
                      : Math.min(100, Math.round((item.allocated / denom) * 100))
                    : 0;
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#FFF3E6] truncate">{item.name}</p>
                        <p className="text-xs text-[#FFF3E6]/50">
                          {item.description} · {item.status.replace('_', ' ')}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-num text-xs text-[#FFF3E6]">
                          {activeModule === 'property' || activeModule === 'charity'
                            ? `${formatMoney(item.spent, activeGoal.currency, { hideValue: hideBalances })} / ${formatMoney(item.allocated, activeGoal.currency, { hideValue: hideBalances })}`
                            : formatMoney(item.allocated, activeGoal.currency, { hideValue: hideBalances })}
                        </p>
                        <button
                          onClick={() => {
                            setActionItemId(item.id);
                            setActionMode(activeModule === 'charity' ? 'spend' : 'contribute');
                          }}
                          className="text-[11px] text-[#E5BC4F] hover:underline cursor-pointer"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                    <WealthBar percent={pct} tone={item.status === 'completed' ? 'emerald' : 'blend'} />
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Adoption Projection Chart (explicitly marked Projected) */}
          {activeModule === 'adoption' && projectionData.length > 0 && (
            <Card>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="font-display text-2xl font-semibold text-[#FFF3E6]">
                    Illustrative Growth Projection
                  </h3>
                  <p className="text-xs text-[#FFF3E6]/55">
                    Projected future value assuming {annualYield}% annual compounding (distinct from actual balance).
                  </p>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#FFF3E6]/75">
                  <span>Annual rate</span>
                  <input
                    type="number"
                    min="1"
                    max="25"
                    step="0.5"
                    value={annualYield}
                    onChange={(e) => setAnnualYield(Number(e.target.value) || 0)}
                    className="w-18 h-9 px-2 rounded-lg bg-[#050505] border border-white/15 font-mono-num text-white"
                  />
                  <span>%</span>
                </label>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={projectionData}>
                    <defs>
                      <linearGradient id="projGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1FA34A" stopOpacity={0.45} />
                        <stop offset="95%" stopColor="#1FA34A" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="year" stroke="#8C9990" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#8C9990" fontSize={11} tickLine={false} axisLine={false} width={60} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0C0F0D',
                        border: '1px solid rgba(212,160,23,0.35)',
                        borderRadius: 12,
                        color: '#FFF3E6',
                        fontSize: 12,
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="Projected"
                      stroke="#D4A017"
                      strokeWidth={2}
                      strokeDasharray="5 4"
                      fill="url(#projGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>
          )}

          {/* Linked History */}
          {linkedTxs.length > 0 && (
            <Card>
              <h3 className="font-display text-2xl font-semibold text-[#FFF3E6] mb-3">
                Payment & Contribution History
              </h3>
              <div className="divide-y divide-white/[0.06]">
                {linkedTxs.map((tx) => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="text-[#FFF3E6] truncate">{tx.title}</p>
                      <p className="text-xs text-[#FFF3E6]/50">{formatShortDate(tx.date)} · {tx.category}</p>
                    </div>
                    <span className="font-mono-num text-xs text-[#E5BC4F]">
                      {formatMoney(tx.amount, tx.currency, { hideValue: hideBalances })}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}

      {/* Goal Configuration Modal */}
      <ModalSheet
        open={goalModal}
        title={activeGoal ? 'Configure Goal Plan' : 'Create Goal Plan'}
        onClose={() => setGoalModal(false)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Title</span>
            <input
              type="text"
              required
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Destination / Beneficiary / Location</span>
            <input
              type="text"
              maxLength={120}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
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
                min="1"
                step="any"
                required
                value={targetAmount}
                onChange={(e) => setTargetAmount(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Target Date</span>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          {activeModule === 'charity' && (
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Giving Rate (% of income)</span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={givingPercent}
                onChange={(e) => setGivingPercent(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white font-mono-num text-sm"
              />
            </label>
          )}
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Subtitle / Summary</span>
            <input
              type="text"
              maxLength={160}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setGoalModal(false)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              Save Plan
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* Contribute / Spend Modal */}
      <ModalSheet
        open={actionMode !== null}
        title={actionMode === 'spend' ? 'Record Disbursement / Expense' : 'Add Contribution'}
        subtitle={activeGoal?.title}
        onClose={() => setActionMode(null)}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleActionSubmit} className="space-y-4">
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">
              Amount ({activeGoal?.currency})
            </span>
            <input
              type="number"
              min="0.01"
              step="any"
              required
              value={actionAmount}
              onChange={(e) => setActionAmount(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] gold-border text-white font-mono-num text-lg"
            />
          </label>
          {activeGoal && activeGoal.items.length > 0 && (
            <label className="block">
              <span className="text-xs text-[#FFF3E6]/65 block mb-1">Line item / Stage</span>
              <select
                value={actionItemId}
                onChange={(e) => setActionItemId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
              >
                <option value="">— General plan balance —</option>
                {activeGoal.items.map((it) => (
                  <option key={it.id} value={it.id}>{it.name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className="text-xs text-[#FFF3E6]/65 block mb-1">Note (optional)</span>
            <input
              type="text"
              maxLength={180}
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#050505] border border-white/15 text-white text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActionMode(null)} className="min-h-[42px] px-4 rounded-xl border border-white/15 text-sm text-[#FFF3E6]/80 cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="min-h-[42px] px-5 rounded-xl gold-cta text-sm font-semibold cursor-pointer">
              {actionMode === 'spend' ? 'Record Payout' : 'Add to Goal'}
            </button>
          </div>
        </form>
      </ModalSheet>
    </div>
  );
}
