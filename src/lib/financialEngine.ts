/**
 * Pure, deterministic financial calculation engine for KAROMO LABS TRACKER.
 * Zero side effects, zero AI calls — every formula is independently unit-tested.
 */

export interface CompoundInterestInput {
  principal: number;
  annualRatePct: number;
  years: number;
  compoundsPerYear?: number;
  monthlyContribution?: number;
}

export interface CompoundInterestPoint {
  year: number;
  balance: number;
  totalContributed: number;
  interestEarned: number;
}

export interface CompoundInterestResult {
  futureValue: number;
  totalContributed: number;
  interestEarned: number;
  effectiveAnnualRatePct: number;
  schedule: CompoundInterestPoint[];
}

export function round2(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function clampNonNegative(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function calculateCompoundInterest(input: CompoundInterestInput): CompoundInterestResult {
  const principal = clampNonNegative(input.principal);
  const annualRate = clampNonNegative(input.annualRatePct) / 100;
  const years = Math.max(0, Math.min(100, input.years));
  const n = Math.max(1, Math.round(input.compoundsPerYear ?? 12));
  const monthlyContribution = clampNonNegative(input.monthlyContribution ?? 0);

  const schedule: CompoundInterestPoint[] = [];
  const totalMonths = Math.round(years * 12);
  // Equivalent monthly rate derived from compounding frequency n
  const monthlyRate = annualRate === 0 ? 0 : Math.pow(1 + annualRate / n, n / 12) - 1;

  let balance = principal;
  let contributed = principal;

  schedule.push({
    year: 0,
    balance: round2(balance),
    totalContributed: round2(contributed),
    interestEarned: 0,
  });

  for (let m = 1; m <= totalMonths; m++) {
    balance = balance * (1 + monthlyRate) + monthlyContribution;
    contributed += monthlyContribution;
    if (m % 12 === 0 || m === totalMonths) {
      schedule.push({
        year: round2(m / 12),
        balance: round2(balance),
        totalContributed: round2(contributed),
        interestEarned: round2(balance - contributed),
      });
    }
  }

  const ear = annualRate === 0 ? 0 : (Math.pow(1 + annualRate / n, n) - 1) * 100;

  return {
    futureValue: round2(balance),
    totalContributed: round2(contributed),
    interestEarned: round2(balance - contributed),
    effectiveAnnualRatePct: round2(ear),
    schedule,
  };
}

export function calculateRecurringDeposit(input: {
  periodicAmount: number;
  annualRatePct: number;
  years: number;
  periodsPerYear?: number;
}): { futureValue: number; totalDeposited: number; interestEarned: number } {
  const pmt = clampNonNegative(input.periodicAmount);
  const rAnnual = clampNonNegative(input.annualRatePct) / 100;
  const m = Math.max(1, Math.round(input.periodsPerYear ?? 12));
  const totalPeriods = Math.max(0, Math.round(clampNonNegative(input.years) * m));
  const r = rAnnual / m;
  const totalDeposited = pmt * totalPeriods;

  if (totalPeriods === 0) {
    return { futureValue: 0, totalDeposited: 0, interestEarned: 0 };
  }
  const fv = r === 0 ? totalDeposited : pmt * ((Math.pow(1 + r, totalPeriods) - 1) / r);
  return {
    futureValue: round2(fv),
    totalDeposited: round2(totalDeposited),
    interestEarned: round2(fv - totalDeposited),
  };
}

export function calculateInflationAdjusted(
  nominalValue: number,
  annualInflationPct: number,
  years: number,
): number {
  const nominal = clampNonNegative(nominalValue);
  const infl = clampNonNegative(annualInflationPct) / 100;
  const t = clampNonNegative(years);
  if (infl === 0 || t === 0) return round2(nominal);
  return round2(nominal / Math.pow(1 + infl, t));
}

export interface LoanScheduleResult {
  monthlyPayment: number;
  totalInterest: number;
  totalPaid: number;
  payoffMonths: number;
  baselineMonths: number;
  baselineInterest: number;
  interestSaved: number;
  monthsSaved: number;
}

export function calculateLoanSchedule(input: {
  principal: number;
  annualRatePct: number;
  months: number;
  extraMonthlyPayment?: number;
}): LoanScheduleResult {
  const principal = clampNonNegative(input.principal);
  const r = clampNonNegative(input.annualRatePct) / 100 / 12;
  const months = Math.max(1, Math.round(clampNonNegative(input.months)));
  const extra = clampNonNegative(input.extraMonthlyPayment ?? 0);

  if (principal === 0) {
    return {
      monthlyPayment: 0,
      totalInterest: 0,
      totalPaid: 0,
      payoffMonths: 0,
      baselineMonths: months,
      baselineInterest: 0,
      interestSaved: 0,
      monthsSaved: 0,
    };
  }

  const basePayment =
    r === 0 ? principal / months : (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);

  const simulate = (paymentPerMonth: number) => {
    let balance = principal;
    let totalInterest = 0;
    let totalPaid = 0;
    let m = 0;
    while (balance > 0.005 && m < 1200) {
      m += 1;
      const interest = balance * r;
      const pay = Math.min(balance + interest, paymentPerMonth);
      balance = balance + interest - pay;
      totalInterest += interest;
      totalPaid += pay;
    }
    return { months: m, totalInterest: round2(totalInterest), totalPaid: round2(totalPaid) };
  };

  const baseline = simulate(basePayment);
  const actual = simulate(basePayment + extra);

  return {
    monthlyPayment: round2(basePayment),
    totalInterest: actual.totalInterest,
    totalPaid: actual.totalPaid,
    payoffMonths: actual.months,
    baselineMonths: baseline.months,
    baselineInterest: baseline.totalInterest,
    interestSaved: round2(Math.max(0, baseline.totalInterest - actual.totalInterest)),
    monthsSaved: Math.max(0, baseline.months - actual.months),
  };
}

/**
 * Kenyan Treasury Bill calculation (91, 182, or 364 days, 365-day year convention).
 * Standard withholding tax on discount earnings is 15% unless tax-exempt.
 */
export function calculateTreasuryBill(input: {
  faceValue: number;
  annualDiscountRatePct: number;
  days: number;
  withholdingTaxPct?: number;
}): {
  purchasePrice: number;
  grossDiscount: number;
  withholdingTax: number;
  netEarnings: number;
  maturityProceeds: number;
  effectiveAnnualYieldPct: number;
} {
  const fv = clampNonNegative(input.faceValue);
  const rate = clampNonNegative(input.annualDiscountRatePct) / 100;
  const days = Math.max(1, Math.round(clampNonNegative(input.days)));
  const whtRate = clampNonNegative(input.withholdingTaxPct ?? 15) / 100;

  // Kenya CBK discount formula: Price = FV / (1 + r * t/365)
  const purchasePrice = fv / (1 + (rate * days) / 365);
  const grossDiscount = fv - purchasePrice;
  const withholdingTax = grossDiscount * whtRate;
  const netEarnings = grossDiscount - withholdingTax;
  const maturityProceeds = purchasePrice + netEarnings;
  const effectiveAnnualYield = purchasePrice > 0 ? (netEarnings / purchasePrice) * (365 / days) * 100 : 0;

  return {
    purchasePrice: round2(purchasePrice),
    grossDiscount: round2(grossDiscount),
    withholdingTax: round2(withholdingTax),
    netEarnings: round2(netEarnings),
    maturityProceeds: round2(maturityProceeds),
    effectiveAnnualYieldPct: round2(effectiveAnnualYield),
  };
}

/**
 * Kenyan Treasury Bond calculation (semi-annual coupons; WHT typically 10% for >10yr or 15% for shorter, 0% IFB).
 */
export function calculateTreasuryBond(input: {
  faceValue: number;
  annualCouponRatePct: number;
  yearsToMaturity: number;
  marketPrice?: number;
  withholdingTaxPct?: number;
}): {
  semiAnnualGrossCoupon: number;
  semiAnnualNetCoupon: number;
  annualNetIncome: number;
  totalNetCoupons: number;
  totalReturnWithPrincipal: number;
  approximateYtmPct: number;
} {
  const fv = clampNonNegative(input.faceValue);
  const couponRate = clampNonNegative(input.annualCouponRatePct) / 100;
  const years = Math.max(0.5, clampNonNegative(input.yearsToMaturity));
  const price = clampNonNegative(input.marketPrice ?? fv) || fv;
  const whtRate = clampNonNegative(input.withholdingTaxPct ?? 10) / 100;

  const annualGrossCoupon = fv * couponRate;
  const semiAnnualGrossCoupon = annualGrossCoupon / 2;
  const semiAnnualNetCoupon = semiAnnualGrossCoupon * (1 - whtRate);
  const annualNetIncome = semiAnnualNetCoupon * 2;
  const numCoupons = Math.round(years * 2);
  const totalNetCoupons = semiAnnualNetCoupon * numCoupons;
  const totalReturnWithPrincipal = fv + totalNetCoupons - price;

  // Approximate YTM formula on net coupons
  const avgPrice = (fv + price) / 2;
  const approxYtm = avgPrice > 0 ? ((annualNetIncome + (fv - price) / years) / avgPrice) * 100 : 0;

  return {
    semiAnnualGrossCoupon: round2(semiAnnualGrossCoupon),
    semiAnnualNetCoupon: round2(semiAnnualNetCoupon),
    annualNetIncome: round2(annualNetIncome),
    totalNetCoupons: round2(totalNetCoupons),
    totalReturnWithPrincipal: round2(totalReturnWithPrincipal),
    approximateYtmPct: round2(approxYtm),
  };
}

export function calculateEmergencyFund(input: {
  monthlyEssentialExpenses: number;
  currentSavings: number;
  targetMonths?: number;
}): {
  targetAmount: number;
  monthsCovered: number;
  remainingTarget: number;
  coveragePct: number;
  suggestedMonthly6m: number;
  suggestedMonthly12m: number;
} {
  const monthly = clampNonNegative(input.monthlyEssentialExpenses);
  const current = clampNonNegative(input.currentSavings);
  const targetMonths = Math.max(1, clampNonNegative(input.targetMonths ?? 6));
  const targetAmount = monthly * targetMonths;
  const monthsCovered = monthly > 0 ? current / monthly : 0;
  const remainingTarget = Math.max(0, targetAmount - current);
  const coveragePct = targetAmount > 0 ? Math.min(100, (current / targetAmount) * 100) : 0;

  return {
    targetAmount: round2(targetAmount),
    monthsCovered: round2(monthsCovered),
    remainingTarget: round2(remainingTarget),
    coveragePct: round2(coveragePct),
    suggestedMonthly6m: round2(remainingTarget / 6),
    suggestedMonthly12m: round2(remainingTarget / 12),
  };
}

export function calculateDebtToIncome(monthlyDebtPayments: number, monthlyIncome: number): {
  ratioPct: number;
  status: 'healthy' | 'moderate' | 'elevated' | 'no_income';
} {
  const debt = clampNonNegative(monthlyDebtPayments);
  const inc = clampNonNegative(monthlyIncome);
  if (inc === 0) {
    return { ratioPct: debt > 0 ? 100 : 0, status: 'no_income' };
  }
  const ratio = (debt / inc) * 100;
  const status = ratio <= 20 ? 'healthy' : ratio <= 36 ? 'moderate' : 'elevated';
  return { ratioPct: round2(ratio), status };
}

export function calculateFiProgress(input: {
  netWorth: number;
  monthlyExpenses: number;
  safeWithdrawalRatePct?: number;
  annualSavings?: number;
  expectedAnnualReturnPct?: number;
}): {
  fiNumber: number;
  progressPct: number;
  remainingToFi: number;
  estimatedYearsToFi: number | null;
} {
  const nw = input.netWorth;
  const annualExpenses = clampNonNegative(input.monthlyExpenses) * 12;
  const swr = Math.max(1, clampNonNegative(input.safeWithdrawalRatePct ?? 4)) / 100;
  const fiNumber = annualExpenses / swr;
  const progressPct = fiNumber > 0 ? Math.max(0, Math.min(100, (nw / fiNumber) * 100)) : 0;
  const remainingToFi = Math.max(0, fiNumber - nw);

  let estimatedYearsToFi: number | null = null;
  const annualSave = clampNonNegative(input.annualSavings ?? 0);
  const r = clampNonNegative(input.expectedAnnualReturnPct ?? 8) / 100;
  if (fiNumber > 0 && nw >= fiNumber) {
    estimatedYearsToFi = 0;
  } else if (fiNumber > 0 && (annualSave > 0 || (nw > 0 && r > 0))) {
    let bal = Math.max(0, nw);
    for (let y = 1; y <= 80; y++) {
      bal = bal * (1 + r) + annualSave;
      if (bal >= fiNumber) {
        estimatedYearsToFi = y;
        break;
      }
    }
  }

  return {
    fiNumber: round2(fiNumber),
    progressPct: round2(progressPct),
    remainingToFi: round2(remainingToFi),
    estimatedYearsToFi,
  };
}

export interface PortfolioRatiosResult {
  netCashFlow: number;
  savingsPct: number;
  investmentPct: number;
  spendingPct: number;
  incomeGrowthPct: number | null;
}

export function calculatePortfolioRatios(input: {
  income: number;
  spending: number;
  savings: number;
  investments: number;
  previousIncome?: number;
}): PortfolioRatiosResult {
  const income = clampNonNegative(input.income);
  const spending = clampNonNegative(input.spending);
  const savings = clampNonNegative(input.savings);
  const investments = clampNonNegative(input.investments);
  const netCashFlow = income - spending - savings - investments;

  const pct = (part: number) => (income > 0 ? round2((part / income) * 100) : 0);
  const prev = input.previousIncome;
  const incomeGrowthPct =
    prev !== undefined && prev > 0 ? round2(((income - prev) / prev) * 100) : null;

  return {
    netCashFlow: round2(netCashFlow),
    savingsPct: pct(savings),
    investmentPct: pct(investments),
    spendingPct: pct(spending),
    incomeGrowthPct,
  };
}

export interface ScenarioRow {
  year: number;
  conservativeNominal: number;
  conservativeReal: number;
  moderateNominal: number;
  moderateReal: number;
  optimisticNominal: number;
  optimisticReal: number;
  totalContributed: number;
}

export function calculateWealthScenarios(input: {
  initialAmount: number;
  monthlyContribution: number;
  irregularAnnualBonus?: number;
  annualFeePct?: number;
  annualInflationPct?: number;
  rates: {
    conservative: number;
    moderate: number;
    optimistic: number;
  };
  maxYears?: number;
}): ScenarioRow[] {
  const init = clampNonNegative(input.initialAmount);
  const monthly = clampNonNegative(input.monthlyContribution);
  const bonus = clampNonNegative(input.irregularAnnualBonus ?? 0);
  const fee = clampNonNegative(input.annualFeePct ?? 0);
  const infl = clampNonNegative(input.annualInflationPct ?? 6);
  const maxYears = Math.max(1, Math.min(40, Math.round(input.maxYears ?? 20)));

  const projectRate = (nominalAnnualPct: number, year: number): number => {
    const netAnnualRate = Math.max(-0.5, (nominalAnnualPct - fee) / 100);
    const rMonthly = netAnnualRate / 12;
    let bal = init;
    for (let y = 1; y <= year; y++) {
      for (let m = 1; m <= 12; m++) {
        bal = bal * (1 + rMonthly) + monthly;
      }
      bal += bonus;
    }
    return bal;
  };

  const rows: ScenarioRow[] = [];
  for (let y = 0; y <= maxYears; y++) {
    const contributed = init + (monthly * 12 + bonus) * y;
    const cNom = y === 0 ? init : projectRate(input.rates.conservative, y);
    const mNom = y === 0 ? init : projectRate(input.rates.moderate, y);
    const oNom = y === 0 ? init : projectRate(input.rates.optimistic, y);
    rows.push({
      year: y,
      conservativeNominal: round2(cNom),
      conservativeReal: calculateInflationAdjusted(cNom, infl, y),
      moderateNominal: round2(mNom),
      moderateReal: calculateInflationAdjusted(mNom, infl, y),
      optimisticNominal: round2(oNom),
      optimisticReal: calculateInflationAdjusted(oNom, infl, y),
      totalContributed: round2(contributed),
    });
  }
  return rows;
}

// ── Module 7: Investment Decision Simulator ──
export function calculateInvestmentSim(input: {
  units: number;
  entryPrice: number;
  exitPrice: number;
  dividendsPerUnit?: number;
  reinvestDividends?: boolean;
  entryFeePct?: number;
  exitFeePct?: number;
  taxPctOnGain?: number;
  years?: number;
}): {
  grossCost: number;
  grossProceeds: number;
  totalFees: number;
  totalDividends: number;
  estimatedTax: number;
  netProfit: number;
  netReturnPct: number;
  annualizedReturnPct: number;
} {
  const units = clampNonNegative(input.units);
  const entry = clampNonNegative(input.entryPrice);
  const exit = clampNonNegative(input.exitPrice);
  const divPerUnit = clampNonNegative(input.dividendsPerUnit ?? 0);
  const entryFee = clampNonNegative(input.entryFeePct ?? 0) / 100;
  const exitFee = clampNonNegative(input.exitFeePct ?? 0) / 100;
  const taxRate = clampNonNegative(input.taxPctOnGain ?? 0) / 100;
  const years = Math.max(0.1, clampNonNegative(input.years ?? 1));

  const principal = units * entry;
  const buyFee = principal * entryFee;
  const grossCost = principal + buyFee;

  const baseDiv = units * divPerUnit * years;
  const reinvestedExtra = input.reinvestDividends && exit > entry ? baseDiv * ((exit - entry) / Math.max(entry, 0.01)) * 0.5 : 0;
  const totalDividends = baseDiv + reinvestedExtra;

  const saleGross = units * exit;
  const sellFee = saleGross * exitFee;
  const grossProceeds = saleGross - sellFee + totalDividends;

  const preTaxProfit = grossProceeds - grossCost;
  const estimatedTax = preTaxProfit > 0 ? preTaxProfit * taxRate : 0;
  const netProfit = preTaxProfit - estimatedTax;
  const netReturnPct = grossCost > 0 ? (netProfit / grossCost) * 100 : 0;
  const annualizedReturnPct =
    grossCost > 0 && grossCost + netProfit > 0
      ? (Math.pow((grossCost + netProfit) / grossCost, 1 / years) - 1) * 100
      : -100;

  return {
    grossCost: round2(grossCost),
    grossProceeds: round2(grossProceeds),
    totalFees: round2(buyFee + sellFee),
    totalDividends: round2(totalDividends),
    estimatedTax: round2(estimatedTax),
    netProfit: round2(netProfit),
    netReturnPct: round2(netReturnPct),
    annualizedReturnPct: round2(annualizedReturnPct),
  };
}

// ── Module 8: Leverage & Capital Management ──
export function calculateLeverageScenario(input: {
  ownEquity: number;
  borrowedAmount: number;
  annualInterestRatePct: number;
  assetReturnPct: number;
  maintenanceLtvPct?: number;
}): {
  totalAssetValue: number;
  ltvPct: number;
  interestCost: number;
  upsideEndingEquity: number;
  upsideRoePct: number;
  adverseEndingEquity: number;
  adverseRoePct: number;
  marginCallDropPct: number | null;
} {
  const equity = clampNonNegative(input.ownEquity);
  const debt = clampNonNegative(input.borrowedAmount);
  const interestRate = clampNonNegative(input.annualInterestRatePct) / 100;
  const ret = input.assetReturnPct / 100;
  const maintLtv = Math.min(0.99, Math.max(0.1, (input.maintenanceLtvPct ?? 80) / 100));

  const totalAssetValue = equity + debt;
  const ltvPct = totalAssetValue > 0 ? (debt / totalAssetValue) * 100 : 0;
  const interestCost = debt * interestRate;

  const upsideAsset = totalAssetValue * (1 + Math.abs(ret));
  const upsideEndingEquity = upsideAsset - debt - interestCost;
  const upsideRoePct = equity > 0 ? ((upsideEndingEquity - equity) / equity) * 100 : 0;

  const adverseAsset = totalAssetValue * (1 - Math.abs(ret));
  const adverseEndingEquity = adverseAsset - debt - interestCost;
  const adverseRoePct = equity > 0 ? ((adverseEndingEquity - equity) / equity) * 100 : 0;

  // Drop in asset value before LTV hits maintenance threshold: debt / (V * (1 - drop)) = maintLtv
  const marginCallDropPct =
    debt > 0 && totalAssetValue > 0
      ? Math.max(0, (1 - debt / (totalAssetValue * maintLtv)) * 100)
      : null;

  return {
    totalAssetValue: round2(totalAssetValue),
    ltvPct: round2(ltvPct),
    interestCost: round2(interestCost),
    upsideEndingEquity: round2(upsideEndingEquity),
    upsideRoePct: round2(upsideRoePct),
    adverseEndingEquity: round2(adverseEndingEquity),
    adverseRoePct: round2(adverseRoePct),
    marginCallDropPct: marginCallDropPct === null ? null : round2(marginCallDropPct),
  };
}

// ── Module 10: Retirement & Withdrawal Sustainability ──
export function calculateRetirementPlan(input: {
  currentAge: number;
  retirementAge: number;
  currentSavings: number;
  monthlyContribution: number;
  expectedAnnualReturnPct: number;
  annualInflationPct: number;
  desiredMonthlyIncomeToday: number;
  monthlyPensionToday?: number;
  withdrawalRatePct?: number;
}): {
  yearsToRetirement: number;
  projectedNominalNestEgg: number;
  projectedRealNestEgg: number;
  targetRealNestEgg: number;
  monthlyGapAfterPension: number;
  surplusOrShortfallReal: number;
  sustainableYears: number;
} {
  const years = Math.max(0, Math.round(input.retirementAge - input.currentAge));
  const rNom = input.expectedAnnualReturnPct / 100;
  const infl = clampNonNegative(input.annualInflationPct) / 100;
  const pension = clampNonNegative(input.monthlyPensionToday ?? 0);
  const swr = Math.max(1, clampNonNegative(input.withdrawalRatePct ?? 4)) / 100;

  const monthlyGap = Math.max(0, clampNonNegative(input.desiredMonthlyIncomeToday) - pension);
  const targetRealNestEgg = (monthlyGap * 12) / swr;

  const proj = calculateCompoundInterest({
    principal: input.currentSavings,
    annualRatePct: input.expectedAnnualReturnPct,
    years,
    compoundsPerYear: 12,
    monthlyContribution: input.monthlyContribution,
  });

  const projectedRealNestEgg = calculateInflationAdjusted(
    proj.futureValue,
    input.annualInflationPct,
    years,
  );

  // Real return rate during drawdown (Fisher approximation)
  const realReturn = (1 + rNom) / (1 + infl) - 1;
  let bal = projectedRealNestEgg;
  const annualDraw = monthlyGap * 12;
  let sustainableYears = 0;
  if (annualDraw === 0 && bal > 0) {
    sustainableYears = 60;
  } else {
    while (bal > 0 && sustainableYears < 60) {
      bal = bal * (1 + realReturn) - annualDraw;
      if (bal >= 0) sustainableYears += 1;
    }
  }

  return {
    yearsToRetirement: years,
    projectedNominalNestEgg: proj.futureValue,
    projectedRealNestEgg,
    targetRealNestEgg: round2(targetRealNestEgg),
    monthlyGapAfterPension: round2(monthlyGap),
    surplusOrShortfallReal: round2(projectedRealNestEgg - targetRealNestEgg),
    sustainableYears,
  };
}

// ── Module 12: Educational Company Valuation ──
export function calculateCompanyValuation(input: {
  annualRevenue: number;
  annualNetProfit: number;
  totalAssets: number;
  totalLiabilities: number;
  revenueMultiple?: number;
  earningsMultiple?: number;
  discountRatePct?: number;
  growthRatePct?: number;
}): {
  bookValue: number;
  revenueValuation: number;
  earningsValuation: number;
  simpleDcf5Yr: number;
  illustrativeRangeLow: number;
  illustrativeRangeHigh: number;
} {
  const rev = clampNonNegative(input.annualRevenue);
  const profit = input.annualNetProfit;
  const bookValue = input.totalAssets - input.totalLiabilities;
  const revMult = clampNonNegative(input.revenueMultiple ?? 1.5);
  const peMult = clampNonNegative(input.earningsMultiple ?? 6);
  const dRate = Math.max(0.05, clampNonNegative(input.discountRatePct ?? 15) / 100);
  const gRate = Math.max(-0.2, Math.min(0.4, (input.growthRatePct ?? 8) / 100));

  const revenueValuation = rev * revMult;
  const earningsValuation = profit > 0 ? profit * peMult : 0;

  let dcf = 0;
  if (profit > 0) {
    let cf = profit;
    for (let y = 1; y <= 5; y++) {
      cf *= 1 + gRate;
      dcf += cf / Math.pow(1 + dRate, y);
    }
    const terminal = (cf * (1 + Math.min(gRate, 0.03))) / Math.max(0.04, dRate - Math.min(gRate, 0.03));
    dcf += terminal / Math.pow(1 + dRate, 5);
  }

  const candidates = [bookValue, revenueValuation, earningsValuation, dcf].filter((v) => v > 0);
  const low = candidates.length > 0 ? Math.min(...candidates) : 0;
  const high = candidates.length > 0 ? Math.max(...candidates) : 0;

  return {
    bookValue: round2(bookValue),
    revenueValuation: round2(revenueValuation),
    earningsValuation: round2(earningsValuation),
    simpleDcf5Yr: round2(dcf),
    illustrativeRangeLow: round2(low),
    illustrativeRangeHigh: round2(high),
  };
}

