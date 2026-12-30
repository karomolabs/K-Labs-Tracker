import assert from 'node:assert/strict';
import {
  calculateCompoundInterest,
  calculateDebtToIncome,
  calculateEmergencyFund,
  calculateFiProgress,
  calculateInflationAdjusted,
  calculateLoanSchedule,
  calculatePortfolioRatios,
  calculateRecurringDeposit,
  calculateTreasuryBill,
  calculateTreasuryBond,
  calculateWealthScenarios,
  calculateInvestmentSim,
  calculateLeverageScenario,
  calculateRetirementPlan,
  calculateCompanyValuation,
} from './financialEngine';

function approxEqual(actual: number, expected: number, tolerance = 1, label = '') {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `${label}: expected ~${expected}, got ${actual} (diff ${Math.abs(actual - expected).toFixed(4)})`,
  );
}

// 1. Compound Interest (100,000 at 12% p.a. compounded monthly for 5 years, no monthly contrib)
const ci = calculateCompoundInterest({
  principal: 100_000,
  annualRatePct: 12,
  years: 5,
  compoundsPerYear: 12,
  monthlyContribution: 0,
});
approxEqual(ci.futureValue, 181_669.67, 0.5, 'Compound interest FV');
approxEqual(ci.interestEarned, 81_669.67, 0.5, 'Compound interest earned');
approxEqual(ci.effectiveAnnualRatePct, 12.68, 0.05, 'EAR');

// 2. Recurring Deposit (10,000/month at 12% nominal monthly for 1 year)
const rd = calculateRecurringDeposit({
  periodicAmount: 10_000,
  annualRatePct: 12,
  years: 1,
  periodsPerYear: 12,
});
approxEqual(rd.totalDeposited, 120_000, 0.01, 'RD total deposited');
approxEqual(rd.futureValue, 126_825.03, 0.5, 'RD future value');

// 3. Inflation adjustment
const realVal = calculateInflationAdjusted(200_000, 6, 10);
approxEqual(realVal, 111_678.96, 1, 'Inflation adjusted real value');

// 4. Loan repayment (500,000 at 14% p.a. over 24 months)
const loan = calculateLoanSchedule({
  principal: 500_000,
  annualRatePct: 14,
  months: 24,
  extraMonthlyPayment: 0,
});
approxEqual(loan.monthlyPayment, 24_006.44, 0.5, 'Loan monthly payment');
assert.equal(loan.payoffMonths, 24, 'Baseline loan payoff months');

// Extra payment saves interest & months
const loanExtra = calculateLoanSchedule({
  principal: 500_000,
  annualRatePct: 14,
  months: 24,
  extraMonthlyPayment: 5_000,
});
assert.ok(loanExtra.payoffMonths < 24, 'Extra payment shortens loan');
assert.ok(loanExtra.interestSaved > 0, 'Extra payment saves interest');

// 5. Kenyan 91-day Treasury Bill (100,000 face value, 15% discount rate, 15% WHT)
const tbill = calculateTreasuryBill({
  faceValue: 100_000,
  annualDiscountRatePct: 15,
  days: 91,
  withholdingTaxPct: 15,
});
approxEqual(tbill.purchasePrice, 96_395.21, 1, 'T-Bill purchase price');
approxEqual(tbill.grossDiscount, 3_604.79, 1, 'T-Bill gross discount');
approxEqual(tbill.withholdingTax, 540.72, 1, 'T-Bill WHT 15%');
approxEqual(tbill.netEarnings, 3_064.07, 1, 'T-Bill net earnings');

// 6. Kenyan Treasury Bond (100,000 FV, 14% coupon, 10 yrs, 10% WHT)
const tbond = calculateTreasuryBond({
  faceValue: 100_000,
  annualCouponRatePct: 14,
  yearsToMaturity: 10,
  marketPrice: 100_000,
  withholdingTaxPct: 10,
});
assert.equal(tbond.semiAnnualGrossCoupon, 7_000);
assert.equal(tbond.semiAnnualNetCoupon, 6_300);
assert.equal(tbond.annualNetIncome, 12_600);
assert.equal(tbond.totalNetCoupons, 126_000);

// 7. Emergency fund planner
const ef = calculateEmergencyFund({
  monthlyEssentialExpenses: 40_000,
  currentSavings: 100_000,
  targetMonths: 6,
});
assert.equal(ef.targetAmount, 240_000);
assert.equal(ef.monthsCovered, 2.5);
assert.equal(ef.remainingTarget, 140_000);

// 8. Debt-to-income ratio
assert.deepEqual(calculateDebtToIncome(18_000, 100_000), { ratioPct: 18, status: 'healthy' });
assert.deepEqual(calculateDebtToIncome(30_000, 100_000), { ratioPct: 30, status: 'moderate' });
assert.deepEqual(calculateDebtToIncome(45_000, 100_000), { ratioPct: 45, status: 'elevated' });

// 9. Financial Independence progress
const fi = calculateFiProgress({
  netWorth: 1_500_000,
  monthlyExpenses: 50_000,
  safeWithdrawalRatePct: 4,
  annualSavings: 360_000,
  expectedAnnualReturnPct: 10,
});
assert.equal(fi.fiNumber, 15_000_000);
assert.equal(fi.progressPct, 10);
assert.ok(fi.estimatedYearsToFi !== null && fi.estimatedYearsToFi > 0);

// 10. Portfolio ratios
const pr = calculatePortfolioRatios({
  income: 100_000,
  spending: 70_000,
  savings: 10_000,
  investments: 10_000,
  previousIncome: 80_000,
});
assert.equal(pr.netCashFlow, 10_000);
assert.equal(pr.spendingPct, 70);
assert.equal(pr.savingsPct, 10);
assert.equal(pr.investmentPct, 10);
assert.equal(pr.incomeGrowthPct, 25);

// 11. Wealth scenarios ordering
const scenarios = calculateWealthScenarios({
  initialAmount: 100_000,
  monthlyContribution: 10_000,
  irregularAnnualBonus: 20_000,
  annualFeePct: 1,
  annualInflationPct: 6,
  rates: { conservative: 6, moderate: 11, optimistic: 16 },
  maxYears: 20,
});
const yr20 = scenarios[20];
assert.ok(yr20.conservativeNominal < yr20.moderateNominal, 'Conservative < Moderate');
assert.ok(yr20.moderateNominal < yr20.optimisticNominal, 'Moderate < Optimistic');
assert.ok(yr20.moderateReal < yr20.moderateNominal, 'Real < Nominal under positive inflation');

// 12. Investment Decision Simulator
const sim = calculateInvestmentSim({
  units: 100,
  entryPrice: 100,
  exitPrice: 130,
  dividendsPerUnit: 5,
  entryFeePct: 1,
  exitFeePct: 1,
  taxPctOnGain: 5,
  years: 2,
});
assert.ok(sim.grossCost === 10100, 'Gross cost includes entry fee');
assert.ok(sim.netProfit > 0, 'Profitable sim returns positive net profit');
assert.ok(sim.estimatedTax > 0, 'Tax applied on positive gain');

// 13. Leverage & Capital Management
const lev = calculateLeverageScenario({
  ownEquity: 500_000,
  borrowedAmount: 500_000,
  annualInterestRatePct: 14,
  assetReturnPct: 20,
  maintenanceLtvPct: 80,
});
assert.equal(lev.totalAssetValue, 1_000_000);
assert.equal(lev.ltvPct, 50);
assert.equal(lev.interestCost, 70_000);
assert.ok(lev.adverseEndingEquity < lev.upsideEndingEquity, 'Adverse scenario is worse than upside');
assert.ok(lev.marginCallDropPct !== null && lev.marginCallDropPct > 0, 'Margin drop threshold computed');

// 14. Retirement & Withdrawal Sustainability
const ret = calculateRetirementPlan({
  currentAge: 30,
  retirementAge: 60,
  currentSavings: 200_000,
  monthlyContribution: 15_000,
  expectedAnnualReturnPct: 10,
  annualInflationPct: 5,
  desiredMonthlyIncomeToday: 60_000,
  monthlyPensionToday: 15_000,
  withdrawalRatePct: 4,
});
assert.equal(ret.yearsToRetirement, 30);
assert.equal(ret.monthlyGapAfterPension, 45_000);
assert.ok(ret.projectedRealNestEgg < ret.projectedNominalNestEgg, 'Real nest egg discounted for inflation');
assert.ok(ret.sustainableYears > 0, 'Sustainable years calculated');

// 15. Company Valuation
const val = calculateCompanyValuation({
  annualRevenue: 10_000_000,
  annualNetProfit: 2_000_000,
  totalAssets: 8_000_000,
  totalLiabilities: 3_000_000,
  revenueMultiple: 1.5,
  earningsMultiple: 5,
});
assert.equal(val.bookValue, 5_000_000);
assert.equal(val.revenueValuation, 15_000_000);
assert.equal(val.earningsValuation, 10_000_000);
assert.ok(val.simpleDcf5Yr > 0, 'DCF positive');

console.log('All KAROMO LABS financial engine tests passed successfully.');
