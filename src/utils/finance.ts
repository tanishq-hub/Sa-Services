export interface EmiBreakdown {
  principal: number;
  monthlyEmi: number;
  totalInterest: number;
  totalRepayment: number;
  processingFee: number;
  totalCostWithFee: number;
  principalPercent: number;
}

export interface EligibilityResult {
  affordableMonthlyEmi: number;
  estimatedLoanCapacity: number;
  foirRatioUsed: number;
  effectiveNetIncome: number;
}

export interface PrepaymentResult {
  baseEmi: number;
  baseTotalInterest: number;
  newTotalInterest: number;
  interestSaved: number;
  baseMonths: number;
  newMonths: number;
  monthsSaved: number;
}

export interface BalanceTransferResult {
  currentEmi: number;
  newEmi: number;
  monthlySavings: number;
  currentTotalRemaining: number;
  newTotalCostWithFee: number;
  netSavings: number;
}

export interface InvestmentResult {
  investedAmount: number;
  estimatedReturns: number;
  totalValue: number;
  investedPercent: number;
}

export function formatINR(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  return '₹' + Math.round(value).toLocaleString('en-IN');
}

export function formatCompactINR(value: number): string {
  if (!Number.isFinite(value)) return '₹0';
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  return formatINR(value);
}

export function calculateLoanBreakdown(
  principalInput: number,
  annualRateInput: number,
  tenureYearsInput: number,
  processingFeePercent = 0,
): EmiBreakdown {
  const principal = Math.max(0, Number.isFinite(principalInput) ? principalInput : 0);
  const annualRate = Math.max(0, Number.isFinite(annualRateInput) ? annualRateInput : 0);
  const tenureYears = Math.max(1, Number.isFinite(tenureYearsInput) ? tenureYearsInput : 1);
  const months = Math.round(tenureYears * 12);
  const monthlyRate = annualRate / 12 / 100;

  let monthlyEmi = 0;
  if (principal > 0) {
    if (monthlyRate === 0) {
      monthlyEmi = principal / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
    }
  }

  const totalRepayment = monthlyEmi * months;
  const totalInterest = Math.max(0, totalRepayment - principal);
  const feeRate = Math.max(0, Number.isFinite(processingFeePercent) ? processingFeePercent : 0);
  const processingFee = principal * (feeRate / 100);
  const totalCostWithFee = totalRepayment + processingFee;
  const principalPercent =
    totalRepayment > 0
      ? Math.min(100, Math.max(0, Math.round((principal / totalRepayment) * 100)))
      : 100;

  return {
    principal,
    monthlyEmi,
    totalInterest,
    totalRepayment,
    processingFee,
    totalCostWithFee,
    principalPercent,
  };
}

export function calculateLoanEligibility(
  monthlyNetIncomeInput: number,
  existingMonthlyEmiInput: number,
  annualRateInput: number,
  tenureYearsInput: number,
  employmentType: 'salaried' | 'self-employed' | 'business' = 'salaried',
): EligibilityResult {
  const income = Math.max(0, Number.isFinite(monthlyNetIncomeInput) ? monthlyNetIncomeInput : 0);
  const existingEmi = Math.max(
    0,
    Number.isFinite(existingMonthlyEmiInput) ? existingMonthlyEmiInput : 0,
  );
  const annualRate = Math.max(0, Number.isFinite(annualRateInput) ? annualRateInput : 0);
  const tenureYears = Math.max(1, Number.isFinite(tenureYearsInput) ? tenureYearsInput : 1);

  // Conservative FOIR benchmark based on income bracket & employment profile
  let foirRatioUsed = 0.5;
  if (income >= 150000) foirRatioUsed = 0.55;
  if (employmentType === 'business') foirRatioUsed = Math.max(0.45, foirRatioUsed - 0.05);

  const maxAllowedTotalEmi = income * foirRatioUsed;
  const affordableMonthlyEmi = Math.max(0, maxAllowedTotalEmi - existingEmi);
  const months = Math.round(tenureYears * 12);
  const monthlyRate = annualRate / 12 / 100;

  let estimatedLoanCapacity = 0;
  if (affordableMonthlyEmi > 0) {
    if (monthlyRate === 0) {
      estimatedLoanCapacity = affordableMonthlyEmi * months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      estimatedLoanCapacity = (affordableMonthlyEmi * (factor - 1)) / (monthlyRate * factor);
    }
  }

  return {
    affordableMonthlyEmi,
    estimatedLoanCapacity,
    foirRatioUsed,
    effectiveNetIncome: income,
  };
}

export function calculatePrepaymentSavings(
  principalInput: number,
  annualRateInput: number,
  tenureYearsInput: number,
  extraMonthlyPaymentInput: number,
  lumpSumPrepaymentInput = 0,
): PrepaymentResult {
  const principal = Math.max(0, Number.isFinite(principalInput) ? principalInput : 0);
  const annualRate = Math.max(0, Number.isFinite(annualRateInput) ? annualRateInput : 0);
  const tenureYears = Math.max(1, Number.isFinite(tenureYearsInput) ? tenureYearsInput : 1);
  const extraMonthly = Math.max(
    0,
    Number.isFinite(extraMonthlyPaymentInput) ? extraMonthlyPaymentInput : 0,
  );
  const lumpSum = Math.max(
    0,
    Number.isFinite(lumpSumPrepaymentInput) ? lumpSumPrepaymentInput : 0,
  );

  const base = calculateLoanBreakdown(principal, annualRate, tenureYears);
  const baseMonths = Math.round(tenureYears * 12);
  const monthlyRate = annualRate / 12 / 100;

  let balance = Math.max(0, principal - lumpSum);
  let newMonths = 0;
  let newTotalInterest = 0;

  while (balance > 0.5 && newMonths < baseMonths + 120) {
    const interest = balance * monthlyRate;
    const payment = Math.min(balance + interest, base.monthlyEmi + extraMonthly);
    if (payment <= interest && monthlyRate > 0) {
      newMonths = baseMonths;
      newTotalInterest = base.totalInterest;
      break;
    }
    newTotalInterest += interest;
    balance = balance + interest - payment;
    newMonths += 1;
  }

  return {
    baseEmi: base.monthlyEmi,
    baseTotalInterest: base.totalInterest,
    newTotalInterest,
    interestSaved: Math.max(0, base.totalInterest - newTotalInterest),
    baseMonths,
    newMonths,
    monthsSaved: Math.max(0, baseMonths - newMonths),
  };
}

export function calculateBalanceTransfer(
  outstandingPrincipalInput: number,
  currentRateInput: number,
  newRateInput: number,
  remainingYearsInput: number,
  switchingFeePercentInput = 0.5,
): BalanceTransferResult {
  const current = calculateLoanBreakdown(
    outstandingPrincipalInput,
    currentRateInput,
    remainingYearsInput,
    0,
  );
  const next = calculateLoanBreakdown(
    outstandingPrincipalInput,
    newRateInput,
    remainingYearsInput,
    switchingFeePercentInput,
  );

  return {
    currentEmi: current.monthlyEmi,
    newEmi: next.monthlyEmi,
    monthlySavings: Math.max(0, current.monthlyEmi - next.monthlyEmi),
    currentTotalRemaining: current.totalRepayment,
    newTotalCostWithFee: next.totalCostWithFee,
    netSavings: current.totalRepayment - next.totalCostWithFee,
  };
}

export function calculateSipReturns(
  monthlyAmountInput: number,
  annualReturnInput: number,
  yearsInput: number,
): InvestmentResult {
  const monthly = Math.max(0, Number.isFinite(monthlyAmountInput) ? monthlyAmountInput : 0);
  const annual = Math.max(0, Number.isFinite(annualReturnInput) ? annualReturnInput : 0);
  const years = Math.max(1, Number.isFinite(yearsInput) ? yearsInput : 1);
  const months = Math.round(years * 12);
  const r = annual / 12 / 100;

  const investedAmount = monthly * months;
  let totalValue = investedAmount;
  if (r > 0 && monthly > 0) {
    totalValue = monthly * ((Math.pow(1 + r, months) - 1) / r) * (1 + r);
  }
  const estimatedReturns = Math.max(0, totalValue - investedAmount);
  const investedPercent =
    totalValue > 0 ? Math.min(100, Math.round((investedAmount / totalValue) * 100)) : 100;

  return { investedAmount, estimatedReturns, totalValue, investedPercent };
}

export function calculateLumpsumReturns(
  principalInput: number,
  annualReturnInput: number,
  yearsInput: number,
): InvestmentResult {
  const investedAmount = Math.max(0, Number.isFinite(principalInput) ? principalInput : 0);
  const annual = Math.max(0, Number.isFinite(annualReturnInput) ? annualReturnInput : 0);
  const years = Math.max(1, Number.isFinite(yearsInput) ? yearsInput : 1);

  const totalValue = investedAmount * Math.pow(1 + annual / 100, years);
  const estimatedReturns = Math.max(0, totalValue - investedAmount);
  const investedPercent =
    totalValue > 0 ? Math.min(100, Math.round((investedAmount / totalValue) * 100)) : 100;

  return { investedAmount, estimatedReturns, totalValue, investedPercent };
}

export function calculateFdReturns(
  depositInput: number,
  annualRateInput: number,
  yearsInput: number,
  compoundingPerYear = 4,
): InvestmentResult {
  const investedAmount = Math.max(0, Number.isFinite(depositInput) ? depositInput : 0);
  const rate = Math.max(0, Number.isFinite(annualRateInput) ? annualRateInput : 0) / 100;
  const years = Math.max(1, Number.isFinite(yearsInput) ? yearsInput : 1);
  const n = Math.max(1, compoundingPerYear);

  const totalValue = investedAmount * Math.pow(1 + rate / n, n * years);
  const estimatedReturns = Math.max(0, totalValue - investedAmount);
  const investedPercent =
    totalValue > 0 ? Math.min(100, Math.round((investedAmount / totalValue) * 100)) : 100;

  return { investedAmount, estimatedReturns, totalValue, investedPercent };
}

export function calculateRdReturns(
  monthlyDepositInput: number,
  annualRateInput: number,
  yearsInput: number,
): InvestmentResult {
  const monthly = Math.max(0, Number.isFinite(monthlyDepositInput) ? monthlyDepositInput : 0);
  const annual = Math.max(0, Number.isFinite(annualRateInput) ? annualRateInput : 0) / 100;
  const years = Math.max(1, Number.isFinite(yearsInput) ? yearsInput : 1);
  const months = Math.round(years * 12);
  const investedAmount = monthly * months;

  // Quarterly compounding approximation standard in Indian bank RDs
  let totalValue = 0;
  if (annual === 0) {
    totalValue = investedAmount;
  } else {
    const quarterlyRate = annual / 4;
    for (let m = 0; m < months; m++) {
      const remainingQuarters = (months - m) / 3;
      totalValue += monthly * Math.pow(1 + quarterlyRate, remainingQuarters);
    }
  }

  const estimatedReturns = Math.max(0, totalValue - investedAmount);
  const investedPercent =
    totalValue > 0 ? Math.min(100, Math.round((investedAmount / totalValue) * 100)) : 100;

  return { investedAmount, estimatedReturns, totalValue, investedPercent };
}

export function calculateCompoundInterest(
  principalInput: number,
  annualRateInput: number,
  yearsInput: number,
  compoundingPerYear = 1,
): InvestmentResult {
  return calculateFdReturns(principalInput, annualRateInput, yearsInput, compoundingPerYear);
}
