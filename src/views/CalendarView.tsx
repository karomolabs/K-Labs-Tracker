import React, { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';
import { useFinance } from '../context/FinanceContext';
import { useWealth } from '../context/WealthContext';
import { CURRENCIES, daysUntil, formatMoney } from '../lib/currency';
import { Card, EmptyState, ModalSheet, PageHeading } from '../components/ui/Primitives';
import type { CalendarEventType, CurrencyCode } from '../types/finance';

export function CalendarView() {
  const { reportingCurrency, hideBalances, convert } = useFinance();
  const { state, upsertCalendarEvent, toggleCalendarEvent, deleteCalendarEvent } = useWealth();

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<CalendarEventType>('bill');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('');
  const [cur, setCur] = useState<CurrencyCode>(reportingCurrency);
  const [reminderDays, setReminderDays] = useState(3);
  const [note, setNote] = useState('');

  const fmt = (n: number, c: CurrencyCode = reportingCurrency) =>
    hideBalances ? '••••••' : formatMoney(n, c);

  const sorted = useMemo(
    () => [...state.calendarEvents].sort((a, b) => a.date.localeCompare(b.date)),
    [state.calendarEvents],
  );

  const next30 = useMemo(() => {
    let incoming = 0;
    let outgoing = 0;
    for (const ev of sorted) {
      if (ev.completed) continue;
      const d = daysUntil(ev.date);
      if (d !== null && d >= 0 && d <= 30) {
        const val = convert(ev.amount, ev.currency, reportingCurrency).convertedAmount;
        if (ev.type === 'income' || ev.type === 'maturity' || ev.type === 'coupon') incoming += val;
        else outgoing += val;
      }
    }
    return { incoming, outgoing };
  }, [sorted, convert, reportingCurrency]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    upsertCalendarEvent({
      title: title.trim(),
      type,
      date,
      amount: Number(amount) || 0,
      currency: cur,
      recurring: false,
      completed: false,
      reminderDaysBefore: reminderDays,
      note: note.trim() || undefined,
    });
    setTitle('');
    setAmount('');
    setNote('');
    setOpen(false);
  };

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="SCHEDULE & REMINDERS"
        title="Financial"
        emphasis="Calendar"
        subtitle="Track income dates, rent, bills, school fees, loan repayments, SACCO contributions, bond coupons, and investment maturities."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="min-h-[42px] px-4 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Event
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card accent="emerald">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Expected In (30d)</p>
          <p className="font-mono-num text-2xl font-semibold text-[#1FA34A] mt-1">{fmt(next30.incoming)}</p>
        </Card>
        <Card>
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Scheduled Out (30d)</p>
          <p className="font-mono-num text-2xl font-semibold text-rose-400 mt-1">{fmt(next30.outgoing)}</p>
        </Card>
        <Card accent="gold">
          <p className="text-[11px] text-[#FFF3E6]/60 uppercase tracking-wider">Net Upcoming (30d)</p>
          <p className="font-mono-num text-2xl font-semibold text-[#E5BC4F] mt-1">{fmt(next30.incoming - next30.outgoing)}</p>
        </Card>
      </div>

      {sorted.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="w-5 h-5" />}
          title="No upcoming financial events"
          description="Schedule bills, rent, school fees, T-bill maturities, bond coupon dates, or SACCO deadlines."
          actionLabel="Add Event"
          onAction={() => setOpen(true)}
        />
      ) : (
        <div className="space-y-2.5">
          {sorted.map((ev) => {
            const dLeft = daysUntil(ev.date);
            const isIncome = ev.type === 'income' || ev.type === 'maturity' || ev.type === 'coupon';
            return (
              <Card key={ev.id} className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleCalendarEvent(ev.id)}
                    className="mt-0.5 cursor-pointer shrink-0"
                    aria-label="Toggle completed"
                  >
                    {ev.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-[#1FA34A]" />
                    ) : (
                      <Circle className="w-5 h-5 text-[#FFF3E6]/40" />
                    )}
                  </button>
                  <div className="min-w-0">
                    <p className={`text-sm font-medium truncate ${ev.completed ? 'line-through text-[#FFF3E6]/45' : 'text-[#FFF3E6]'}`}>
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-[#FFF3E6]/55 capitalize">
                      {ev.type.replace('_', ' ')} · {ev.date}
                      {dLeft !== null && !ev.completed && (
                        <span className={dLeft <= ev.reminderDaysBefore ? ' text-amber-400 font-semibold' : ''}>
                          {' '}· {dLeft < 0 ? `${Math.abs(dLeft)}d overdue` : dLeft === 0 ? 'Today' : `In ${dLeft}d`}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className={`font-mono-num text-sm font-semibold ${isIncome ? 'text-[#1FA34A]' : 'text-[#E5BC4F]'}`}>
                    {fmt(ev.amount, ev.currency)}
                  </span>
                  <button type="button" onClick={() => deleteCalendarEvent(ev.id)} className="text-[#FFF3E6]/45 hover:text-rose-400 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ModalSheet open={open} title="Add Calendar Event" onClose={() => setOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3">
          <input required placeholder="Event title (e.g., Term 2 School Fees, FXD Coupon)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <div className="grid grid-cols-2 gap-3">
            <select value={type} onChange={(e) => setType(e.target.value as CalendarEventType)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              <option value="income">Income Date</option>
              <option value="bill">Bill Payment</option>
              <option value="rent">Rent</option>
              <option value="loan">Loan Repayment</option>
              <option value="school_fees">School Fees</option>
              <option value="maturity">Investment Maturity</option>
              <option value="coupon">Bond Coupon</option>
              <option value="sacco">SACCO Contribution</option>
              <option value="savings_deadline">Savings Deadline</option>
              <option value="other">Other</option>
            </select>
            <input required type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
            <input type="number" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
            <select value={cur} onChange={(e) => setCur(e.target.value as CurrencyCode)} className="min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]">
              {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.code}</option>)}
            </select>
          </div>
          <label className="block text-xs text-[#FFF3E6]/70">Remind Days Before
            <input type="number" min={0} max={60} value={reminderDays} onChange={(e) => setReminderDays(Math.max(0, Number(e.target.value) || 0))} className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm font-mono-num text-[#FFF3E6]" />
          </label>
          <input placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} className="w-full min-h-[40px] px-3 rounded-xl bg-[#050505] border border-white/15 text-sm text-[#FFF3E6]" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl gold-cta text-sm font-semibold cursor-pointer">Save Event</button>
        </form>
      </ModalSheet>
    </div>
  );
}
