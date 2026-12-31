import React, { useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Globe,
  LayoutDashboard,
  LineChart,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import { ASSETS } from '../lib/demoData';
import { SafeImage } from './ui/Primitives';

interface Props {
  open: boolean;
  onFinish: () => void;
  onSkip: () => void;
}

interface TutorialStep {
  num: number;
  title: string;
  subtitle: string;
  description: string;
  icon: React.ReactNode;
  demoLabel: string;
  demoBody: React.ReactNode;
  tip: string;
}

const SAMPLE_STEPS_NOTE = 'Sample demonstration only — never added to your real accounts.';

export function OnboardingTutorialModal({ open, onFinish, onSkip }: Props) {
  const [idx, setIdx] = useState(0);
  const [sampleIncome, setSampleIncome] = useState(10000);
  const [sampleRate, setSampleRate] = useState(10);
  const [sampleGoalSaved, setSampleGoalSaved] = useState(40);

  if (!open) return null;

  const steps: TutorialStep[] = [
    {
      num: 1,
      title: 'Welcome to KAROMO LABS TRACKER',
      subtitle: 'INNOVATE • EMPOWER • TRANSFORM',
      description:
        'This short guide welcomes you to your personal money companion. You do not need any finance background to start—we explain everything in simple English.',
      icon: (
        <SafeImage
          src={ASSETS.logo}
          alt="KAROMO LABS logo"
          className="w-12 h-12 rounded-xl object-cover border border-[#D4A017]/60"
        />
      ),
      demoLabel: 'INVEST. GROW. LEAD.',
      demoBody: (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-[#0B6B3A]/20 border border-[#1FA34A]/30">
            <p className="text-xs font-semibold text-[#1FA34A]">Track</p>
            <p className="text-[10px] text-[#FFF3E6]/65 mt-0.5">Every shilling clearly</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#D4A017]/15 border border-[#D4A017]/35">
            <p className="text-xs font-semibold text-[#E5BC4F]">Learn</p>
            <p className="text-[10px] text-[#FFF3E6]/65 mt-0.5">6 levels at your pace</p>
          </div>
          <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/10">
            <p className="text-xs font-semibold text-[#FFF3E6]">Protect</p>
            <p className="text-[10px] text-[#FFF3E6]/65 mt-0.5">PIN, backups &amp; vault</p>
          </div>
        </div>
      ),
      tip: 'You can skip anytime and restart this tutorial later from Help Centre or Settings.',
    },
    {
      num: 2,
      title: 'What This App Helps You Achieve',
      subtitle: 'From your first KSh 10 to generational wealth',
      description:
        'See where your money comes from, where it goes, how fast your savings grow, what your net worth is, and how global and Kenyan market news affects everyday people.',
      icon: <Sparkles className="w-7 h-7 text-[#D4A017]" />,
      demoLabel: 'Your 4 pillars',
      demoBody: (
        <ul className="space-y-1.5 text-xs text-[#FFF3E6]/80">
          <li>• <strong className="text-[#1FA34A]">Daily clarity:</strong> Income, spending, budgets &amp; irregular income</li>
          <li>• <strong className="text-[#E5BC4F]">Goal focus:</strong> Emergency fund, school fees, land, travel &amp; charity</li>
          <li>• <strong className="text-[#FFF3E6]">Smarter investing:</strong> T-bills, bonds, SACCOs, MMFs, stocks &amp; ETFs</li>
          <li>• <strong className="text-[#D4A017]">Peace of mind:</strong> Live sourced news, education &amp; offline access</li>
        </ul>
      ),
      tip: 'Start with Beginner Mode in the sidebar—switch to Advanced Mode anytime.',
    },
    {
      num: 3,
      title: 'How to Record Income',
      subtitle: 'Salary, business sales, freelance, or irregular cash',
      description:
        'Tap the gold + button (bottom centre on mobile, top right on desktop), choose Income, enter the amount and source, and pick your payment method (M-Pesa, Bank, Cash, or Card).',
      icon: <ArrowDownLeft className="w-7 h-7 text-[#1FA34A]" />,
      demoLabel: 'Interactive sample — try splitting income',
      demoBody: (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#FFF3E6]/75">Sample Income</span>
            <span className="font-mono-num text-[#1FA34A] font-semibold">
              KSh {sampleIncome.toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={500}
            max={50000}
            step={500}
            value={sampleIncome}
            onChange={(e) => setSampleIncome(Number(e.target.value))}
            className="w-full accent-[#1FA34A]"
            aria-label="Sample income slider"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-center text-[10px]">
            <div className="p-2 rounded-lg bg-white/[0.04]">
              <p className="text-[#FFF3E6]/60">70% Living</p>
              <p className="font-mono-num text-[#FFF3E6] font-semibold">{Math.round(sampleIncome * 0.7).toLocaleString()}</p>
            </div>
            <div className="p-2 rounded-lg bg-[#0B6B3A]/25">
              <p className="text-[#1FA34A]">10% Save</p>
              <p className="font-mono-num text-[#FFF3E6] font-semibold">{Math.round(sampleIncome * 0.1).toLocaleString()}</p>
            </div>
            <div className="p-2 rounded-lg bg-[#D4A017]/20">
              <p className="text-[#E5BC4F]">10% Invest</p>
              <p className="font-mono-num text-[#FFF3E6] font-semibold">{Math.round(sampleIncome * 0.1).toLocaleString()}</p>
            </div>
            <div className="p-2 rounded-lg bg-white/[0.04]">
              <p className="text-[#D4A017]">10% Give</p>
              <p className="font-mono-num text-[#FFF3E6] font-semibold">{Math.round(sampleIncome * 0.1).toLocaleString()}</p>
            </div>
          </div>
        </div>
      ),
      tip: 'Every shilling you manage wisely is progress—even small, irregular earnings count.',
    },
    {
      num: 4,
      title: 'How to Record Expenses',
      subtitle: 'Understand where your money actually goes',
      description:
        'Use the + button and pick Expenses. Categorise items like Food, Rent, Transport, or Airtime. Red highlights spending movement so you spot leaks fast—without guilt.',
      icon: <ArrowUpRight className="w-7 h-7 text-rose-400" />,
      demoLabel: 'Sample expense entry',
      demoBody: (
        <div className="p-3 rounded-xl bg-[#050505] border border-white/10 flex items-center justify-between text-xs">
          <div>
            <p className="font-medium text-[#FFF3E6]">Groceries — Sample Market</p>
            <p className="text-[11px] text-[#FFF3E6]/50">Food · M-Pesa · Today</p>
          </div>
          <span className="font-mono-num font-semibold text-rose-400">− KSh 1,250</span>
        </div>
      ),
      tip: 'Moving cash between your own M-Pesa and Bank? Use Transfer instead so spending stays accurate.',
    },
    {
      num: 5,
      title: 'How to Create Savings Goals',
      subtitle: 'Give every shilling a clear purpose',
      description:
        'Open Savings Goals to set targets for an emergency buffer, laptop, school fees, trip, or land. Track how close you are with clear progress bars.',
      icon: <Target className="w-7 h-7 text-[#E5BC4F]" />,
      demoLabel: 'Interactive sample — try moving goal progress',
      demoBody: (
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-[#FFF3E6]">Sample Emergency Fund</span>
            <span className="font-mono-num text-[#1FA34A]">{sampleGoalSaved}%</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full wealth-gradient-bar transition-[width] duration-200"
              style={{ width: `${sampleGoalSaved}%` }}
            />
          </div>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSampleGoalSaved((v) => Math.max(10, v - 15))}
              className="flex-1 min-h-[32px] rounded-lg border border-white/10 text-[11px] text-[#FFF3E6]/75 cursor-pointer"
            >
              − Reset step
            </button>
            <button
              type="button"
              onClick={() => setSampleGoalSaved((v) => Math.min(100, v + 15))}
              className="flex-1 min-h-[32px] rounded-lg bg-[#0B6B3A]/45 border border-[#1FA34A]/50 text-[11px] text-[#FFF3E6] cursor-pointer"
            >
              + Add sample deposit
            </button>
          </div>
        </div>
      ),
      tip: 'Your savings journey starts with one decision—consistent small deposits build real security.',
    },
    {
      num: 6,
      title: 'How to Record Investments',
      subtitle: 'T-bills, bonds, SACCOs, MMFs, stocks & ETFs',
      description:
        'Use Investment Tracker for general investments and Kenya Investments for Treasury bills/bonds, SACCO shares vs deposits, MMFs, and NSE/global holdings. Manual entries are clearly labelled.',
      icon: <TrendingUp className="w-7 h-7 text-[#1FA34A]" />,
      demoLabel: 'Sample portfolio snapshot',
      demoBody: (
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-[#050505] border border-white/10">
            <p className="text-[10px] text-[#FFF3E6]/50">Sample MMF (Liquid)</p>
            <p className="font-mono-num text-[#1FA34A] font-semibold mt-0.5">KSh 25,000</p>
          </div>
          <div className="p-2.5 rounded-xl bg-[#050505] border border-white/10">
            <p className="text-[10px] text-[#FFF3E6]/50">Sample 91-Day T-Bill</p>
            <p className="font-mono-num text-[#E5BC4F] font-semibold mt-0.5">KSh 50,000</p>
          </div>
        </div>
      ),
      tip: 'Always check fees, taxes, liquidity, and risks—returns are never guaranteed unless verified.',
    },
    {
      num: 7,
      title: 'Understanding Your Dashboard',
      subtitle: 'Everything important at a calm glance',
      description:
        'Green shows positive inflows and growth, red shows spending, and gold highlights key targets. You can hide balances with the eye icon or customise which dashboard sections appear.',
      icon: <LayoutDashboard className="w-7 h-7 text-[#D4A017]" />,
      demoLabel: 'Quick visual key',
      demoBody: (
        <div className="flex flex-wrap gap-2 text-[11px]">
          <span className="px-2.5 py-1 rounded-lg bg-[#0B6B3A]/25 border border-[#1FA34A]/40 text-[#1FA34A]">
            Green = Income &amp; growth
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/35 text-rose-300">
            Red = Expenses &amp; loss
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#D4A017]/15 border border-[#D4A017]/40 text-[#E5BC4F]">
            Gold = Goals &amp; highlights
          </span>
        </div>
      ),
      tip: 'Use the small ? icons beside financial terms anytime for plain-English explanations.',
    },
    {
      num: 8,
      title: 'Using the Financial Calculator',
      subtitle: 'See how money grows before committing',
      description:
        'The G.O.A.T Calculator checks compound interest, recurring deposits, inflation, loan repayments, and income splits—using tested formulas.',
      icon: <Calculator className="w-7 h-7 text-[#E5BC4F]" />,
      demoLabel: 'Interactive sample — 5-year compounding',
      demoBody: (
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[#FFF3E6]/70">Illustrative annual return: {sampleRate}%</span>
            <span className="font-mono-num text-[#E5BC4F] font-semibold">
              KSh {Math.round(10000 * Math.pow(1 + sampleRate / 100, 5)).toLocaleString()}
            </span>
          </div>
          <input
            type="range"
            min={2}
            max={18}
            value={sampleRate}
            onChange={(e) => setSampleRate(Number(e.target.value))}
            className="w-full accent-[#D4A017]"
            aria-label="Illustrative annual return slider"
          />
          <p className="text-[10px] text-[#FFF3E6]/50">
            Starting from KSh 10,000 (illustrative only, before fees, taxes, or inflation).
          </p>
        </div>
      ),
      tip: 'Always compare projected returns against inflation to see real purchasing power.',
    },
    {
      num: 9,
      title: 'Understanding Net Worth',
      subtitle: 'The true scoreboard of wealth',
      description:
        'Net worth equals everything you own (assets) minus everything you owe (liabilities). Save snapshots inside All-Time Net Worth to track progress over months and years.',
      icon: <LineChart className="w-7 h-7 text-[#1FA34A]" />,
      demoLabel: 'Simple formula',
      demoBody: (
        <div className="p-3 rounded-xl bg-[#050505] border border-white/10 text-center space-y-1">
          <p className="font-mono-num text-xs text-[#FFF3E6]">
            <span className="text-[#1FA34A]">Assets (180,000)</span> −{' '}
            <span className="text-rose-300">Liabilities (30,000)</span> ={' '}
            <span className="text-[#E5BC4F] font-semibold">Net Worth (150,000)</span>
          </p>
          <p className="text-[10px] text-[#FFF3E6]/50">Sample illustration in KSh</p>
        </div>
      ),
      tip: 'Paying down debt increases your net worth just like adding savings does.',
    },
    {
      num: 10,
      title: 'Financial Education & Market News',
      subtitle: 'Stay informed, never overwhelmed',
      description:
        'Open Market Intelligence for Kenya-first (NSE, CBK, T-bills, SACCOs, MMFs) and global news with original source links, simple AI explanations, and links to the 6-Level Academy.',
      icon: <Globe className="w-7 h-7 text-[#D4A017]" />,
      demoLabel: 'Connected learning loop',
      demoBody: (
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#FFF3E6]/80">
          <div className="flex-1 p-2 rounded-lg bg-white/[0.04] text-center">Read Headline</div>
          <ChevronRight className="w-3.5 h-3.5 text-[#D4A017] shrink-0" />
          <div className="flex-1 p-2 rounded-lg bg-[#0B6B3A]/25 text-center text-[#1FA34A]">Explain Simply</div>
          <ChevronRight className="w-3.5 h-3.5 text-[#D4A017] shrink-0" />
          <div className="flex-1 p-2 rounded-lg bg-[#D4A017]/15 text-center text-[#E5BC4F]">Academy Lesson</div>
        </div>
      ),
      tip: 'Confirmed facts, analyst opinions, preliminary reports, and speculation are always labelled clearly.',
    },
    {
      num: 11,
      title: 'Protecting Your Financial Information',
      subtitle: 'Privacy, PIN lock, backups & encrypted Vault',
      description:
        'Keep your records safe with a 4-digit PIN (auto-locks after 2 idle minutes), verified JSON backups in Security Centre, and AES-256-GCM encryption for private estate documents in the Vault.',
      icon: <ShieldCheck className="w-7 h-7 text-[#1FA34A]" />,
      demoLabel: 'Safety reminders',
      demoBody: (
        <ul className="text-xs text-[#FFF3E6]/75 space-y-1">
          <li>• Never share your M-Pesa PIN, OTP, or password with anyone</li>
          <li>• Vault documents encrypt on your device before saving</li>
          <li>• Guest sample data is completely separated from cloud accounts</li>
        </ul>
      ),
      tip: 'Visit Financial Safety & Scam Awareness anytime to verify Kenyan regulators (CMA, CBK, SASRA, IRA).',
    },
    {
      num: 12,
      title: 'Using the App Offline',
      subtitle: 'Built to keep working even with weak internet',
      description:
        'Your everyday tracker, calculators, glossary, Academy lessons, and tutorials keep running smoothly offline. Live news, AI explanations, and cloud sync resume automatically when you reconnect.',
      icon: <WifiOff className="w-7 h-7 text-[#E5BC4F]" />,
      demoLabel: 'Offline ready',
      demoBody: (
        <div className="p-3 rounded-xl bg-[#0B6B3A]/15 border border-[#1FA34A]/35 flex items-center gap-2.5 text-xs text-[#FFF3E6]/85">
          <BookOpen className="w-4 h-4 text-[#1FA34A] shrink-0" />
          <span>You are all set! Open Help Centre in the menu anytime to revisit guides or adjust your learning level.</span>
        </div>
      ),
      tip: 'Small beginnings can build meaningful wealth. Ready to begin?',
    },
  ];

  const current = steps[idx];
  const progressPct = ((idx + 1) / steps.length) * 100;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="First-time interactive tutorial"
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#0C0F0D] gold-border shadow-2xl p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-4 klabs-fade-in">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold tracking-[0.16em] text-[#D4A017] uppercase">
            Tutorial · Step {current.num} of {steps.length}
          </span>
          <button
            type="button"
            onClick={onSkip}
            className="text-xs text-[#FFF3E6]/60 hover:text-white inline-flex items-center gap-1 cursor-pointer"
          >
            Skip tutorial <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress indicator */}
        <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full wealth-gradient-bar transition-[width] duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Header & illustration */}
        <div className="flex items-start gap-3.5 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-[#050505] border border-[#D4A017]/30 flex items-center justify-center shrink-0">
            {current.icon}
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-semibold text-white leading-tight">
              {current.title}
            </h2>
            <p className="text-[11px] font-medium text-[#D4A017] mt-0.5">{current.subtitle}</p>
          </div>
        </div>

        <p className="text-sm text-[#FFF3E6]/82 leading-relaxed">{current.description}</p>

        {/* Interactive sample box */}
        <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#1FA34A]">
              {current.demoLabel}
            </span>
          </div>
          {current.demoBody}
          <p className="text-[10px] text-[#FFF3E6]/45 pt-1 border-t border-white/[0.06]">
            {SAMPLE_STEPS_NOTE}
          </p>
        </div>

        {/* Encouraging tip */}
        <p className="text-xs text-[#E5BC4F]/90 bg-[#D4A017]/10 border border-[#D4A017]/25 rounded-xl px-3 py-2">
          {current.tip}
        </p>

        {/* Navigation controls */}
        <div className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setIdx((v) => Math.max(0, v - 1))}
            className="min-h-[42px] px-4 rounded-xl border border-white/15 text-xs font-medium text-[#FFF3E6] flex items-center gap-1 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <div className="flex items-center gap-1" aria-hidden="true">
            {steps.map((s, i) => (
              <span
                key={s.num}
                className={`h-1.5 rounded-full transition-all ${
                  i === idx ? 'w-4 bg-[#D4A017]' : i < idx ? 'w-1.5 bg-[#1FA34A]' : 'w-1.5 bg-white/15'
                }`}
              />
            ))}
          </div>

          {idx < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setIdx((v) => Math.min(steps.length - 1, v + 1))}
              className="min-h-[42px] px-5 rounded-xl gold-cta text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onFinish}
              className="min-h-[42px] px-5 rounded-xl emerald-cta text-xs font-semibold cursor-pointer"
            >
              Start Using App
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
