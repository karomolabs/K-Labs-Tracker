import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Circle, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useWealth } from '../context/WealthContext';
import { Card, PageHeading, WealthBar } from '../components/ui/Primitives';

interface AcademyLevel {
  num: number;
  name: string;
  subtitle: string;
  lessons: {
    id: string;
    category: string;
    title: string;
    summary: string;
    exercise: string;
  }[];
  caseStudy: string;
  quizQuestion: string;
  quizOptions: string[];
  correctIdx: number;
}

const LEVELS: AcademyLevel[] = [
  {
    num: 1,
    name: 'Rookie',
    subtitle: 'What money is, banking, saving, income, expenses, budgeting, debt & inflation',
    lessons: [
      {
        id: 'l1_money_bank',
        category: 'Money & Banking',
        title: 'How Money & Banks Actually Work',
        summary: 'Money stores value and enables exchange. Banks accept deposits safely and lend part of them at higher rates while paying interest to savers.',
        exercise: 'List every account you hold (Cash, M-Pesa, Bank, SACCO) and note whether each earns interest or charges fees.',
      },
      {
        id: 'l1_budget_70',
        category: 'Budgeting',
        title: 'From KSh 10 to Control (70/10/10/10)',
        summary: 'Habit beats size. Splitting even small income consistently builds financial discipline and separates needs from savings and investments.',
        exercise: 'Apply 70/10/10/10 to your last income entry inside the G.O.A.T Calculator.',
      },
      {
        id: 'l1_debt_infl',
        category: 'Debt & Inflation',
        title: 'Costly Debt vs Silent Inflation',
        summary: 'Inflation slowly reduces what idle cash can buy; high-interest debt drains tomorrow’s income to pay for today’s spending.',
        exercise: 'Test KSh 100,000 over 10 years at 6% inflation in the Calculator’s Inflation tab.',
      },
    ],
    caseStudy: 'A first-job earner on KSh 25,000 sets aside 10% (KSh 2,500) every payday before discretionary spending, preventing payday-to-zero cycles.',
    quizQuestion: 'If prices rise 6% per year and idle cash earns 0%, what happens to purchasing power?',
    quizOptions: ['It increases by 6%', 'It stays the same', 'It falls over time'],
    correctIdx: 2,
  },
  {
    num: 2,
    name: 'Beginner Investor',
    subtitle: 'Compound interest, T-bills, T-bonds, SACCOs, MMFs, fixed deposits, risk & return',
    lessons: [
      {
        id: 'l2_compound',
        category: 'Compounding',
        title: 'Compound Interest & Time Horizon',
        summary: 'Reinvesting returns allows earnings to generate their own earnings. Starting early multiplies outcomes more powerfully than chasing hype.',
        exercise: 'Compare 5-year vs 15-year compounding at an illustrative 11% return.',
      },
      {
        id: 'l2_fixed_inc',
        category: 'Kenya Fixed Income',
        title: 'T-Bills, T-Bonds, MMFs & Fixed Deposits',
        summary: 'T-bills (91/182/364d) are short-term discount securities; T-bonds pay semi-annual coupons; MMFs offer daily liquidity via CMA-licensed fund managers.',
        exercise: 'Compute net-of-WHT earnings for a 91-day T-bill inside Kenya Investments.',
      },
      {
        id: 'l2_sacco',
        category: 'SACCOs',
        title: 'Share Capital, Deposits & SASRA Oversight',
        summary: 'Share capital buys membership equity (usually non-withdrawable); deposits back savings and loan eligibility. Always verify SASRA licensing.',
        exercise: 'Record your SACCO membership or review dividend vs loan-rate trade-offs.',
      },
    ],
    caseStudy: 'An investor keeps a 3-month emergency buffer in a liquid MMF rather than locking 100% of cash into a 10-year bond.',
    quizQuestion: 'What is the standard withholding tax rate on Kenyan Treasury bill discount earnings for individuals?',
    quizOptions: ['0%', '15%', '50%'],
    correctIdx: 1,
  },
  {
    num: 3,
    name: 'Intermediate Investor',
    subtitle: 'Stocks, dividends, ETFs, financial statements, market cap, diversification & valuation',
    lessons: [
      {
        id: 'l3_stocks_etf',
        category: 'Equities',
        title: 'Stocks, Dividends & Broad ETFs',
        summary: 'Buying a share means owning a slice of a business. ETFs bundle dozens or hundreds of companies in one liquid fund to reduce single-company risk.',
        exercise: 'Simulate a 3-year dividend-reinvested ETF hold inside the Decision Simulator.',
      },
      {
        id: 'l3_statements',
        category: 'Financial Statements',
        title: 'Reading Income Statement, Balance Sheet & Cash Flow',
        summary: 'Profit on paper is not cash in the bank. Check revenue growth, net margin, debt load, and operating cash flow together.',
        exercise: 'Compare operating cash flow against net profit for any public company report.',
      },
      {
        id: 'l3_div_val',
        category: 'Diversification',
        title: 'Market Cap & Basic Valuation Multiples',
        summary: 'Market cap = share price × total shares. P/E compares share price to annual earnings per share — cheap multiples still need quality checks.',
        exercise: 'Review your asset-class mix in Net Worth & Wealth Management.',
      },
    ],
    caseStudy: 'Holding 100% of savings in a single dividend stock exposes the investor to sharp income cuts if one sector faces a downturn.',
    quizQuestion: 'Why do investors use ETFs for diversification?',
    quizOptions: ['They guarantee zero losses', 'They spread risk across many holdings in one instrument', 'They remove all fees'],
    correctIdx: 1,
  },
  {
    num: 4,
    name: 'Advanced Investor',
    subtitle: 'Company valuation, cash flow, macroeconomics, bond valuation, yield curves & capital allocation',
    lessons: [
      {
        id: 'l4_dcf_val',
        category: 'Valuation',
        title: 'Intrinsic Value & Discounted Cash Flow (DCF)',
        summary: 'A business is worth the present value of future cash flows it generates, discounted for risk and the time value of money.',
        exercise: 'Run book value, revenue multiple, earnings multiple, and 5-yr DCF in Business Finance.',
      },
      {
        id: 'l4_bonds_yc',
        category: 'Bonds & Macro',
        title: 'Bond Prices, Interest Rates & Yield Curves',
        summary: 'Existing bond prices generally fall when market interest rates rise. An inverted yield curve often signals macro growth concerns.',
        exercise: 'Analyze a central bank rate hike in the Market Event Classroom.',
      },
      {
        id: 'l4_cap_alloc',
        category: 'Capital Allocation',
        title: 'Risk-Adjusted Portfolio Management',
        summary: 'Measure return relative to volatility and drawdown, rebalance periodically, and preserve liquidity for opportunistic buying.',
        exercise: 'Compare Conservative, Moderate, and Optimistic fee-adjusted paths in Future Simulator.',
      },
    ],
    caseStudy: 'When interest rates spike sharply, long-duration fixed-rate bonds drop more in secondary market price than short-dated T-bills.',
    quizQuestion: 'Generally, when market interest rates rise sharply, existing fixed-coupon bond prices tend to:',
    quizOptions: ['Fall', 'Double automatically', 'Remain legally fixed'],
    correctIdx: 0,
  },
  {
    num: 5,
    name: 'Professional Knowledge',
    subtitle: 'Equity research, fundamental & technical analysis, financial modelling, derivatives & liquidity',
    lessons: [
      {
        id: 'l5_research',
        category: 'Equity Research',
        title: 'Fundamental vs Technical Analysis',
        summary: 'Fundamental research studies business economics and competitive moats; technical analysis studies price/volume trends. Never mistake charts for certainty.',
        exercise: 'Write a 3-point investment thesis + 3 ways it could fail for a company on your watchlist.',
      },
      {
        id: 'l5_risk_adj',
        category: 'Institutional Metrics',
        title: 'Sharpe, Drawdown, Leverage & Liquidity Risk',
        summary: 'Professional managers prioritize survival first: max drawdown, position sizing, leverage limits, and ability to exit without crashing the price.',
        exercise: 'Test a -20% adverse shock with 50% LTV in the Leverage & Capital module.',
      },
      {
        id: 'l5_derivs',
        category: 'Derivatives',
        title: 'Options, Futures & Margin Hazards',
        summary: 'Derivatives derive value from underlying assets and can hedge risk or multiply losses rapidly when leveraged improperly.',
        exercise: 'Identify one legitimate hedging use-case (e.g., FX exposure) vs speculation.',
      },
    ],
    caseStudy: 'High-leverage funds collapse during sudden liquidity crunches when margin calls force selling at distressed prices.',
    quizQuestion: 'What happens to equity return volatility when an investment is financed with 50% debt?',
    quizOptions: ['Losses disappear', 'Both upside and downside swings are magnified', 'Interest rates fall to zero'],
    correctIdx: 1,
  },
  {
    num: 6,
    name: 'Wealth Architect',
    subtitle: 'Wealth preservation, business ownership, trusts, estate planning, insurance & generational wealth',
    lessons: [
      {
        id: 'l6_preserve',
        category: 'Preservation',
        title: 'Shifting From Growth to Generational Stewardship',
        summary: 'Building wealth requires focus and growth; keeping it requires diversification, adequate insurance, legal clarity, and low uncompensated risk.',
        exercise: 'Audit your insurance gaps and record encrypted document locations in the Vault.',
      },
      {
        id: 'l6_trust_est',
        category: 'Trusts & Estates',
        title: 'Wills, Trusts, Succession & Governance',
        summary: 'Clear legal structures (wills, family trusts, shareholder agreements) protect beneficiaries and prevent destructive disputes during transitions.',
        exercise: 'Complete the Readiness Checklist inside Wealth Protection & Legal Intelligence.',
      },
      {
        id: 'l6_gov',
        category: 'Family Governance',
        title: 'Teaching Next Generations Responsibility',
        summary: 'Generational wealth survives when heirs inherit financial literacy, ethics, clear governance rules, and stewardship — not just assets.',
        exercise: 'Draft a shared family goal inside Family Financial Planning with explicit role access.',
      },
    ],
    caseStudy: 'A founder separates business equity from personal liquidity, documents shareholder buy-sell terms, maintains insurance, and stores encrypted estate records.',
    quizQuestion: 'Which role manages trust assets strictly for the benefit of beneficiaries under fiduciary duty?',
    quizOptions: ['Trustee', 'Tenant', 'Borrower'],
    correctIdx: 0,
  },
];

const SAFETY_TOPICS = [
  {
    title: 'Unrealistic "Guaranteed" Returns',
    body: 'Be skeptical of any scheme promising guaranteed high monthly/weekly profits with "zero risk." Legitimate investments carry risk proportional to return.',
  },
  {
    title: 'Ponzi & Pyramid Schemes',
    body: 'If payouts depend primarily on recruiting new members rather than verified productive business revenue or licensed assets, walk away immediately.',
  },
  {
    title: 'Verifying Regulators in Kenya',
    body: 'Independently verify licensing on official regulator registers — CMA (MMFs/brokers), CBK (banks/digital lenders), SASRA (deposit-taking SACCOs), and IRA (insurers).',
  },
  {
    title: 'Fake Investment Apps & Cloned Websites',
    body: 'Watch for misspelled domains, unofficial APK downloads via WhatsApp/Telegram, and dashboards showing fake profits that block withdrawals until "release fees" are paid.',
  },
  {
    title: 'Phishing & Social-Engineering Impersonation',
    body: 'Never share M-Pesa PINs, OTP codes, CVVs, or passwords over phone or chat — even if the caller claims to be your bank, telecom, or regulator.',
  },
  {
    title: 'Unsafe & Predatory Lending',
    body: 'Check annualised interest rates, hidden rollover penalties, and data/contact-access permissions before borrowing from any digital lender.',
  },
];

export function AcademySafetyView({ section }: { section: 'academy' | 'safety' }) {
  const { state, toggleLessonComplete } = useWealth();
  const levelMap: Record<string, number> = {
    rookie: 1,
    beginner: 2,
    intermediate: 3,
    advanced: 4,
    professional: 5,
    architect: 6,
  };
  const [selectedLevel, setSelectedLevel] = useState(levelMap[state.learningLevel] || 1);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  if (section === 'safety') {
    return (
      <div className="space-y-6">
        <PageHeading
          kicker="FRAUD PREVENTION"
          title="Financial Safety &"
          emphasis="Scam Awareness"
          subtitle="Practical checklists to spot investment fraud, protect credentials, and verify licensed institutions independently."
        />
        <Card accent="gold" className="py-3.5 px-4 flex items-start gap-2.5 text-xs text-[#FFF3E6]/75">
          <ShieldAlert className="w-4 h-4 text-[#D4A017] shrink-0 mt-0.5" />
          <p>Educational safety guide only. Always confirm current licensing directly with official regulator registries before investing or transferring money.</p>
        </Card>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAFETY_TOPICS.map((item) => (
            <Card key={item.title} className="space-y-2">
              <div className="flex items-center gap-2 text-[#E5BC4F]">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <h2 className="font-display text-xl font-semibold text-[#FFF3E6]">{item.title}</h2>
              </div>
              <p className="text-sm text-[#FFF3E6]/75 leading-relaxed">{item.body}</p>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  const allLessonIds = LEVELS.flatMap((lv) => lv.lessons.map((l) => l.id));
  const doneSet = new Set(state.completedLessons);
  const doneCount = allLessonIds.filter((id) => doneSet.has(id)).length;
  const pct = (doneCount / allLessonIds.length) * 100;
  const activeLevel = LEVELS.find((l) => l.num === selectedLevel) || LEVELS[0];
  const chosenQuiz = quizAnswers[activeLevel.num];

  return (
    <div className="space-y-6">
      <PageHeading
        kicker="6-LEVEL CURRICULUM"
        title="Financial Education"
        emphasis="Academy"
        subtitle="From KSh 10 Rookie to Wealth Architect — lessons, exercises, case studies, and knowledge checks."
      />

      <Card accent="emerald" className="space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-2 text-[#FFF3E6]/80 font-medium">
            <BookOpen className="w-4 h-4 text-[#D4A017]" /> Overall Mastery Progress
          </span>
          <span className="font-mono-num text-[#E5BC4F] font-semibold">
            {doneCount} / {allLessonIds.length} lessons ({Math.round(pct)}%)
          </span>
        </div>
        <WealthBar percent={pct} tone="blend" height="h-2.5" />
      </Card>

      <div className="flex flex-wrap gap-1.5">
        {LEVELS.map((lv) => (
          <button
            key={lv.num}
            type="button"
            onClick={() => setSelectedLevel(lv.num)}
            className={`min-h-[38px] px-3 rounded-xl text-xs font-medium cursor-pointer border ${
              selectedLevel === lv.num
                ? 'bg-[#0B6B3A]/45 border-[#1FA34A]/65 text-[#FFF3E6]'
                : 'bg-[#0C0F0D] border-white/10 text-[#FFF3E6]/65 hover:text-white'
            }`}
          >
            L{lv.num}: {lv.name}
          </button>
        ))}
      </div>

      <div className="space-y-1">
        <h2 className="font-display text-2xl font-semibold text-[#E5BC4F]">
          Level {activeLevel.num}: {activeLevel.name}
        </h2>
        <p className="text-xs text-[#FFF3E6]/65">{activeLevel.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {activeLevel.lessons.map((lesson) => {
          const done = doneSet.has(lesson.id);
          return (
            <Card key={lesson.id} accent={done ? 'emerald' : 'neutral'} className="space-y-3 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#D4A017]">{lesson.category}</span>
                  <button type="button" onClick={() => toggleLessonComplete(lesson.id)} className="inline-flex items-center gap-1 text-[11px] cursor-pointer text-[#FFF3E6]/80">
                    {done ? <CheckCircle2 className="w-4 h-4 text-[#1FA34A]" /> : <Circle className="w-4 h-4 text-[#FFF3E6]/40" />}
                    {done ? 'Done' : 'Complete'}
                  </button>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#FFF3E6]">{lesson.title}</h3>
                <p className="text-xs text-[#FFF3E6]/75 leading-relaxed">{lesson.summary}</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07] text-[11px] text-[#FFF3E6]/70">
                <strong className="text-[#E5BC4F]">Exercise:</strong> {lesson.exercise}
              </div>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card accent="gold" className="space-y-2">
          <p className="text-[10px] uppercase tracking-wider text-[#D4A017] font-semibold">Case Study</p>
          <p className="text-sm text-[#FFF3E6]/85 leading-relaxed">{activeLevel.caseStudy}</p>
        </Card>

        <Card className="space-y-3">
          <p className="text-[10px] uppercase tracking-wider text-[#1FA34A] font-semibold">Level {activeLevel.num} Assessment Check</p>
          <p className="text-sm font-medium text-[#FFF3E6]">{activeLevel.quizQuestion}</p>
          <div className="space-y-1.5">
            {activeLevel.quizOptions.map((opt, idx) => {
              const picked = chosenQuiz === idx;
              const isCorrect = idx === activeLevel.correctIdx;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setQuizAnswers((prev) => ({ ...prev, [activeLevel.num]: idx }))}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs border cursor-pointer ${
                    picked
                      ? isCorrect
                        ? 'bg-[#0B6B3A]/35 border-[#1FA34A] text-[#FFF3E6]'
                        : 'bg-rose-950/35 border-rose-500 text-rose-200'
                      : 'bg-white/[0.02] border-white/10 text-[#FFF3E6]/75 hover:bg-white/[0.05]'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          {chosenQuiz !== undefined && (
            <p className={`text-xs ${chosenQuiz === activeLevel.correctIdx ? 'text-[#1FA34A]' : 'text-amber-300'}`}>
              {chosenQuiz === activeLevel.correctIdx
                ? 'Correct — solid grasp of this level!'
                : 'Not quite. Review the lessons above and try again.'}
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
