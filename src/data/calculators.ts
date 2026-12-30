export type CalculatorKey =
  | 'personal-emi'
  | 'home-emi'
  | 'business-emi'
  | 'education-emi'
  | 'lap-emi'
  | 'eligibility'
  | 'prepayment'
  | 'balance-transfer'
  | 'sip'
  | 'lumpsum'
  | 'fd'
  | 'rd'
  | 'compound-interest';

export interface CalcMeta {
  id: CalculatorKey;
  group: 'loan' | 'investment';
  label: string;
  subtitle: string;
  defaultAmount: number;
  maxAmount: number;
  stepAmount: number;
  defaultRate: number;
  defaultTenure: number;
  maxTenure: number;
}

export const CALCULATORS: CalcMeta[] = [
  {
    id: 'personal-emi',
    group: 'loan',
    label: 'Personal Loan EMI',
    subtitle: 'Estimate monthly repayments for unsecured personal credit.',
    defaultAmount: 500000,
    maxAmount: 5000000,
    stepAmount: 25000,
    defaultRate: 11.5,
    defaultTenure: 4,
    maxTenure: 7,
  },
  {
    id: 'home-emi',
    group: 'loan',
    label: 'Home Loan EMI',
    subtitle: 'Plan long-tenure residential purchase or construction EMIs.',
    defaultAmount: 4500000,
    maxAmount: 50000000,
    stepAmount: 100000,
    defaultRate: 8.75,
    defaultTenure: 20,
    maxTenure: 30,
  },
  {
    id: 'business-emi',
    group: 'loan',
    label: 'Business Loan EMI',
    subtitle: 'Evaluate term-loan and working-capital repayment schedules.',
    defaultAmount: 2000000,
    maxAmount: 25000000,
    stepAmount: 50000,
    defaultRate: 13.0,
    defaultTenure: 5,
    maxTenure: 10,
  },
  {
    id: 'education-emi',
    group: 'loan',
    label: 'Education Loan EMI',
    subtitle: 'Estimate repayments for domestic or international higher education.',
    defaultAmount: 1500000,
    maxAmount: 15000000,
    stepAmount: 50000,
    defaultRate: 10.2,
    defaultTenure: 10,
    maxTenure: 15,
  },
  {
    id: 'lap-emi',
    group: 'loan',
    label: 'Loan Against Property EMI',
    subtitle: 'Calculate EMIs when unlocking capital against real estate.',
    defaultAmount: 3500000,
    maxAmount: 50000000,
    stepAmount: 100000,
    defaultRate: 9.75,
    defaultTenure: 15,
    maxTenure: 20,
  },
  {
    id: 'eligibility',
    group: 'loan',
    label: 'Loan Eligibility',
    subtitle: 'Estimate preliminary borrowing capacity from monthly income and EMIs.',
    defaultAmount: 100000,
    maxAmount: 1500000,
    stepAmount: 5000,
    defaultRate: 9.25,
    defaultTenure: 15,
    maxTenure: 30,
  },
  {
    id: 'prepayment',
    group: 'loan',
    label: 'Loan Prepayment',
    subtitle: 'Measure interest and tenure saved via extra monthly or lump-sum payments.',
    defaultAmount: 3000000,
    maxAmount: 50000000,
    stepAmount: 50000,
    defaultRate: 9.0,
    defaultTenure: 15,
    maxTenure: 30,
  },
  {
    id: 'balance-transfer',
    group: 'loan',
    label: 'Balance Transfer',
    subtitle: 'Compare current loan interest against a lower refinancing rate and fee.',
    defaultAmount: 3000000,
    maxAmount: 50000000,
    stepAmount: 50000,
    defaultRate: 10.2,
    defaultTenure: 12,
    maxTenure: 30,
  },
  {
    id: 'sip',
    group: 'investment',
    label: 'SIP Calculator',
    subtitle: 'Project disciplined monthly systematic investment growth.',
    defaultAmount: 15000,
    maxAmount: 500000,
    stepAmount: 500,
    defaultRate: 12.0,
    defaultTenure: 10,
    maxTenure: 35,
  },
  {
    id: 'lumpsum',
    group: 'investment',
    label: 'Lumpsum Calculator',
    subtitle: 'Estimate future value of a one-time investment allocation.',
    defaultAmount: 500000,
    maxAmount: 25000000,
    stepAmount: 25000,
    defaultRate: 11.5,
    defaultTenure: 10,
    maxTenure: 35,
  },
  {
    id: 'fd',
    group: 'investment',
    label: 'Fixed Deposit (FD)',
    subtitle: 'Calculate quarterly compounded maturity value for term deposits.',
    defaultAmount: 500000,
    maxAmount: 25000000,
    stepAmount: 25000,
    defaultRate: 7.0,
    defaultTenure: 5,
    maxTenure: 20,
  },
  {
    id: 'rd',
    group: 'investment',
    label: 'Recurring Deposit (RD)',
    subtitle: 'Estimate maturity proceeds for fixed monthly deposit savings.',
    defaultAmount: 10000,
    maxAmount: 300000,
    stepAmount: 1000,
    defaultRate: 6.75,
    defaultTenure: 5,
    maxTenure: 15,
  },
  {
    id: 'compound-interest',
    group: 'investment',
    label: 'Compound Interest',
    subtitle: 'Evaluate wealth compounding across custom annual frequencies.',
    defaultAmount: 250000,
    maxAmount: 25000000,
    stepAmount: 10000,
    defaultRate: 8.5,
    defaultTenure: 10,
    maxTenure: 35,
  },
];
