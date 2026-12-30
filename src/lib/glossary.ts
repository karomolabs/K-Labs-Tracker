export interface GlossaryTerm {
  id: string;
  term: string;
  category: 'Core' | 'Kenya Investments' | 'Markets & Wealth' | 'Safety & Offline';
  simple: string;
  advanced: string;
  example?: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    id: 'net_worth',
    term: 'Net Worth',
    category: 'Core',
    simple: 'Everything you own (cash, savings, property, investments) minus everything you owe (loans and debts).',
    advanced: 'Assets minus liabilities measured at a consistent reporting currency and valuation date. Internal transfers between your own accounts move assets around without increasing true net worth.',
    example: 'If you own KSh 200,000 in assets and owe KSh 50,000 in loans, your net worth is KSh 150,000.',
  },
  {
    id: 'compound_interest',
    term: 'Compound Interest',
    category: 'Core',
    simple: 'Earning interest not just on your original money, but also on the interest you already earned.',
    advanced: 'Exponential growth where periodic earnings are reinvested: FV = P(1 + r/n)^(nt). Starting earlier often outweighs saving larger sums late, though real returns must account for fees, taxes, and inflation.',
    example: 'Earning 10% on KSh 10,000 gives KSh 1,000 in year 1; in year 2 you earn 10% on KSh 11,000 = KSh 1,100.',
  },
  {
    id: 'investment_return',
    term: 'Investment Return',
    category: 'Markets & Wealth',
    simple: 'How much money an investment gains or loses compared to what you put in.',
    advanced: 'Total return combines income (dividends, interest, coupons) plus capital gain/loss, divided by initial cost. Always compare nominal return against fees, withholding tax, inflation, and risk taken.',
  },
  {
    id: 'emergency_fund',
    term: 'Emergency Fund',
    category: 'Core',
    simple: 'Cash kept safe and easy to reach for surprise costs like medical bills, job loss, or urgent repairs.',
    advanced: 'Typically 3 to 6 months of essential living expenses (higher for irregular or single-income households) held in liquid, low-volatility instruments rather than volatile stocks or locked land.',
  },
  {
    id: 'treasury_bill',
    term: 'Treasury Bill (T-Bill)',
    category: 'Kenya Investments',
    simple: 'A short-term loan you give the government (91, 182, or 364 days). You buy it below face value and get paid the full amount at maturity.',
    advanced: 'Discounted sovereign debt issued by Central Bank of Kenya (CBK). Return equals face value minus purchase price, subject to withholding tax (15% standard in Kenya unless exempt) on discount earned.',
  },
  {
    id: 'bond_coupon',
    term: 'Bond Coupon',
    category: 'Kenya Investments',
    simple: 'The regular interest payment a bond pays you—usually twice a year—for lending money to a government or company.',
    advanced: 'Fixed percentage of face value paid periodically until maturity. Bond prices move inversely to prevailing market interest rates; infrastructure bonds in Kenya have distinct tax treatment verified per prospectus.',
  },
  {
    id: 'sacco',
    term: 'SACCO',
    category: 'Kenya Investments',
    simple: 'A member-owned savings and credit cooperative where members pool savings and borrow fairly.',
    advanced: 'Distinguish Share Capital (permanent ownership equity, normally non-withdrawable) from Deposits (savings that earn rebates/interest and anchor loan multipliers). Verify deposit-taking SACCO licensing via SASRA.',
  },
  {
    id: 'mmf',
    term: 'Money Market Fund (MMF)',
    category: 'Kenya Investments',
    simple: 'A low-risk savings fund managed by licensed professionals that puts money into safe, short-term bills and deposits.',
    advanced: 'Collective investment scheme regulated by CMA in Kenya. Check net yield AFTER management fees and withholding tax, liquidity turnaround (T+0 to T+3), and asset concentration. Returns fluctuate daily and are not fixed.',
  },
  {
    id: 'diversification',
    term: 'Diversification',
    category: 'Markets & Wealth',
    simple: 'Spreading your money across different types of savings and investments so one bad event does not wipe you out.',
    advanced: 'Combining uncorrelated or low-correlation assets (cash, fixed income, equities, real estate, currencies) to improve risk-adjusted returns and lower maximum portfolio drawdown.',
  },
  {
    id: 'inflation',
    term: 'Inflation',
    category: 'Core',
    simple: 'When everyday prices rise over time, meaning the same shilling buys less than it did before.',
    advanced: 'Measured via CPI. Real return ≈ Nominal return − Inflation. Cash earning below inflation steadily loses purchasing power even if its nominal balance stays flat.',
  },
  {
    id: 'model_70_10_10_10',
    term: '70 / 10 / 10 / 10 Model',
    category: 'Core',
    simple: 'A simple habit: use 70% for living costs, 10% for savings, 10% for investments, and 10% for giving or personal growth.',
    advanced: 'Percentage-based allocation adapts smoothly to irregular income—unlike rigid fixed-amount budgets—and can be overridden via Survival Mode during tough months.',
  },
  {
    id: 'survival_mode',
    term: 'Survival Mode',
    category: 'Core',
    simple: 'A temporary safety focus that trims extras and protects essentials when money is tight.',
    advanced: 'Shifts dashboard guidance toward essential living runway and safe daily spend caps until cash flow stabilizes.',
  },
  {
    id: 'dividend',
    term: 'Dividend',
    category: 'Markets & Wealth',
    simple: 'A slice of company profit shared with shareholders as cash or extra shares.',
    advanced: 'Dividends are declared by a company board and are not guaranteed. Check dividend sustainability (payout ratio and free cash flow), ex-dividend date, and applicable withholding tax.',
  },
  {
    id: 'wht',
    term: 'Withholding Tax (WHT)',
    category: 'Kenya Investments',
    simple: 'Tax automatically deducted from interest or dividend earnings before you receive the payout.',
    advanced: 'Deducted at source by issuers/brokers under local tax law. Always evaluate net-of-tax yield rather than headline gross rates when comparing T-bills, bonds, MMFs, fixed deposits, and dividends.',
  },
  {
    id: 'offline_storage',
    term: 'Offline & Local Storage',
    category: 'Safety & Offline',
    simple: 'Your everyday tracker, calculators, glossary, and tutorials keep working even without internet.',
    advanced: 'Core records cache in your browser (and sync privately with Firebase Cloud when signed in online). Live market headlines, grounded briefings, and AI explanations require an active internet connection.',
  },
];

export const LEARNING_LEVELS: {
  id: 'rookie' | 'beginner' | 'intermediate' | 'advanced' | 'professional' | 'architect';
  num: number;
  label: string;
  shortDesc: string;
  tip: string;
}[] = [
  {
    id: 'rookie',
    num: 1,
    label: 'Rookie',
    shortDesc: 'Simple everyday money habits, starting from zero.',
    tip: 'Track every shilling for 7 days first—clarity always beats perfection.',
  },
  {
    id: 'beginner',
    num: 2,
    label: 'Beginner',
    shortDesc: 'Emergency funds, MMFs, SACCOs, T-bills & compounding.',
    tip: 'Keep your emergency buffer in a liquid, low-risk account before chasing higher returns.',
  },
  {
    id: 'intermediate',
    num: 3,
    label: 'Intermediate',
    shortDesc: 'Stocks, ETFs, dividends, diversification & financial statements.',
    tip: 'Compare net-of-fee, net-of-tax returns instead of headline gross percentages.',
  },
  {
    id: 'advanced',
    num: 4,
    label: 'Advanced',
    shortDesc: 'Valuation, DCF, yield curves, macro rates & allocation.',
    tip: 'Rising interest rates usually push existing fixed-coupon bond prices down—check duration.',
  },
  {
    id: 'professional',
    num: 5,
    label: 'Professional',
    shortDesc: 'Equity research, liquidity risk, drawdowns & capital discipline.',
    tip: 'Survival comes first: size positions around worst-case drawdown, not best-case upside.',
  },
  {
    id: 'architect',
    num: 6,
    label: 'Wealth Architect',
    shortDesc: 'Preservation, trusts, insurance, business equity & legacy.',
    tip: 'Generational wealth endures when heirs inherit governance and literacy alongside assets.',
  },
];
