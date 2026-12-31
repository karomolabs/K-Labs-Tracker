import React, { useState } from 'react';
import { Lock, Plus, Trash2, Users } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, formatMoney, generateSafeId } from '../lib/currency';
import { Card, EmptyState, ModalSheet, PageHeading, WealthBar } from '../components/ui/Primitives';
import type { CurrencyCode, FamilyRole, FamilySharedPlan } from '../types/finance';

export function FamilyPlanningView() {
  const { reportingCurrency, hideBalances } = useFinance();
  const { state, upsertFamilyPlan, deleteFamilyPlan } = useWealth();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [cat, setCat] = useState<FamilySharedPlan['category']>('household_budget');
  const [cur, setCur] = useState<CurrencyCode>(reportingCurrency);
  const [target, setTarget] = useState('');
  const [contrib, setContrib] = useState('0');
  const [memberName, setMemberName] = useState('');
  const [memberRel, setMemberRel] = useState('Spouse');
  const [memberRole, setMemberRole] = useState<FamilyRole>('viewer');

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const members: FamilySharedPlan['members'] = [
      { id: generateSafeId('fm'), name: 'You', relationship: 'Owner', role: 'owner', accessGranted: true },
    ];
    if (memberName.trim()) {
      members.push({
        id: generateSafeId('fm'),
        name: memberName.trim(),
        relationship: memberRel.trim() || 'Family',
        role: memberRole,
        accessGranted: false,
      });
    }
    upsertFamilyPlan({
      title: title.trim(),
      category: cat,
      currency: cur,
      targetAmount: Number(target) || 0,
      contributedAmount: Number(contrib) || 0,
      members,
    });
    setTitle('');
    setTarget('');
    setContrib('0');
    setMemberName('');
    setOpen(false);
  };

  const toggleMemberAccess = (plan: FamilySharedPlan, memberId: string) => {
    upsertFamilyPlan({
      ...plan,
      members: plan.members.map((m) =>
        m.id === memberId && m.role !== 'owner' ? { ...m, accessGranted: !m.accessGranted } : m,
      ),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="PERMISSION-CONTROLLED"
        title="Family Financial"
        emphasis="Planning"
        subtitle="Plan shared household budgets and family goals with explicit owner, editor, and viewer permissions."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Shared Plan
          </button>
        }
      />

      <Card accent="emerald" className="py-3 px-4 flex items-start gap-2.5 text-xs text-[#FFF3E6]/75">
        <Lock className="w-4 h-4 text-[#1FA34A] shrink-0 mt-0.5" />
        <p>
          <strong className="text-[#FFF3E6]">Privacy First:</strong> Private personal transactions, debts, and accounts are never exposed here. Invited family members remain inactive until explicitly authorized.
        </p>
      </Card>

      {state.familyPlans.length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No shared family plans yet"
          description="Create a household budget, school-fees pool, or shared family goal with explicit role controls."
          actionLabel="Create Shared Plan"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.familyPlans.map((p) => {
            const pct = p.targetAmount > 0 ? Math.min(100, (p.contributedAmount / p.targetAmount) * 100) : 0;
            return (
              <Card key={p.id} className="space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D4A017]">
                      {p.category.replace('_', ' ')}
                    </p>
                    <h3 className="font-display text-xl font-semibold text-[#FFF3E6]">{p.title}</h3>
                  </div>
                  <button type="button" onClick={() => deleteFamilyPlan(p.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex justify-between text-xs font-mono-num">
                  <span className="text-[#1FA34A]">{fmt(p.contributedAmount, p.currency)}</span>
                  <span className="text-[#FFF3E6]/65">of {fmt(p.targetAmount, p.currency)} ({pct.toFixed(0)}%)</span>
                </div>
                <WealthBar percent={pct} tone="blend" />
                <div className="pt-2 border-t border-white/[0.08] space-y-2">
                  <p className="text-[10px] uppercase tracking-wider text-[#FFF3E6]/50">Member Permissions</p>
                  {p.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-xs">
                      <span className="text-[#FFF3E6]/85">
                        {m.name} <span className="text-[#FFF3E6]/45">({m.relationship} · {m.role})</span>
                      </span>
                      {m.role === 'owner' ? (
                        <span className="text-[10px] text-[#E5BC4F]">Owner</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleMemberAccess(p, m.id)}
                          className={`text-[10px] px-2 py-0.5 rounded-lg border cursor-pointer ${
                            m.accessGranted
                              ? 'border-[#1FA34A]/50 text-[#1FA34A] bg-[#0B6B3A]/20'
                              : 'border-white/15 text-[#FFF3E6]/55'
                          }`}
                        >
                          {m.accessGranted ? 'Authorized' : 'Pending — Grant'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalSheet open={open} title="Create Shared Family Plan" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3">
          <input required placeholder="Plan title (e.g., Monthly Household Budget)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={cat} onChange={(e) => setCat(e.target.value as FamilySharedPlan['category'])} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="household_budget">Household Budget</option>
              <option value="shared_goal">Shared Goal</option>
              <option value="school_fees">School Fees</option>
              <option value="emergency">Family Emergency</option>
              <option value="event">Family Event</option>
            </select>
            <select value={cur} onChange={(e) => setCur(e.target.value as CurrencyCode)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
            <input required type="number" step="0.01" placeholder="Target amount" value={target} onChange={(e) => setTarget(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <input type="number" step="0.01" placeholder="Saved so far" value={contrib} onChange={(e) => setContrib(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </div>
          <div className="pt-2 border-t border-white/[0.08] space-y-2">
            <p className="text-xs text-[#FFF3E6]/70">Optional Member Access Record</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input placeholder="Name" value={memberName} onChange={(e) => setMemberName(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
              <input placeholder="Relation" value={memberRel} onChange={(e) => setMemberRel(e.target.value)} className="min-h-[42px] px-3 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]" />
              <select value={memberRole} onChange={(e) => setMemberRole(e.target.value as FamilyRole)} className="min-h-[42px] px-2.5 rounded-xl bg-[#050505] border border-white/15 text-xs text-[#FFF3E6]">
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Shared Plan</button>
        </form>
      </ModalSheet>
    </div>
  );
}
