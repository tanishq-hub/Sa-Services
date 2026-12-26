import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import {
  calculateBalanceTransfer,
  calculateCompoundInterest,
  calculateFdReturns,
  calculateLoanBreakdown,
  calculateLoanEligibility,
  calculateLumpsumReturns,
  calculatePrepaymentSavings,
  calculateRdReturns,
  calculateSipReturns,
  formatINR,
} from '../utils/finance';

type CalculatorKey =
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

interface CalcMeta {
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

const CALCULATORS: CalcMeta[] = [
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

function DonutChart({
  primaryPercent,
  primaryLabel,
  secondaryLabel,
}: {
  primaryPercent: number;
  primaryLabel: string;
  secondaryLabel: string;
}) {
  const clamped = Math.min(100, Math.max(0, primaryPercent));
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="flex items-center gap-5">
      <svg width="132" height="132" viewBox="0 0 132 132" className="shrink-0" aria-hidden="true">
        <circle cx="66" cy="66" r={radius} fill="none" stroke="#383838" strokeWidth="14" />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="#6CE3A3"
          strokeWidth="14"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform="rotate(-90 66 66)"
        />
        <text
          x="66"
          y="64"
          textAnchor="middle"
          fill="#FFFFFF"
          fontFamily="Inter, sans-serif"
          fontSize="18"
          fontWeight="600"
        >
          {clamped}%
        </text>
        <text
          x="66"
          y="80"
          textAnchor="middle"
          fill="#B8C0BC"
          fontFamily="Inter, sans-serif"
          fontSize="10"
        >
          {primaryLabel}
        </text>
      </svg>
      <div className="space-y-2 text-body-sm">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-mint-primary inline-block" />
          <span className="text-pure-white">
            {primaryLabel}: {clamped}%
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-sm bg-pure-white/30 inline-block" />
          <span className="text-pure-white/80">
            {secondaryLabel}: {100 - clamped}%
          </span>
        </div>
      </div>
    </div>
  );
}

export function ToolsHubPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialParam = searchParams.get('calc') as CalculatorKey | null;
  const activeMeta = CALCULATORS.find((c) => c.id === initialParam) ?? CALCULATORS[0];

  const [selectedId, setSelectedId] = useState<CalculatorKey>(activeMeta.id);
  const meta = CALCULATORS.find((c) => c.id === selectedId) ?? CALCULATORS[0];

  const [amount, setAmount] = useState(meta.defaultAmount);
  const [rate, setRate] = useState(meta.defaultRate);
  const [tenure, setTenure] = useState(meta.defaultTenure);
  const [existingEmi, setExistingEmi] = useState(12000);
  const [extraMonthly, setExtraMonthly] = useState(5000);
  const [lumpSumPrepay, setLumpSumPrepay] = useState(200000);
  const [newRate, setNewRate] = useState(8.75);
  const [switchFee, setSwitchFee] = useState(0.5);
  const [compounding, setCompounding] = useState(1);

  function selectCalculator(next: CalcMeta) {
    setSelectedId(next.id);
    setAmount(next.defaultAmount);
    setRate(next.defaultRate);
    setTenure(next.defaultTenure);
    setSearchParams({ calc: next.id });
  }

  function handleReset() {
    setAmount(meta.defaultAmount);
    setRate(meta.defaultRate);
    setTenure(meta.defaultTenure);
    setExistingEmi(12000);
    setExtraMonthly(5000);
    setLumpSumPrepay(200000);
    setNewRate(8.75);
    setSwitchFee(0.5);
    setCompounding(1);
  }

  const output = useMemo(() => {
    switch (selectedId) {
      case 'eligibility': {
        const res = calculateLoanEligibility(amount, existingEmi, rate, tenure);
        return {
          headlineLabel: 'Estimated Borrowing Capacity',
          headlineValue: formatINR(res.estimatedLoanCapacity),
          rows: [
            ['Affordable Monthly EMI', formatINR(res.affordableMonthlyEmi)],
            ['FOIR Benchmark Used', `${Math.round(res.foirRatioUsed * 100)}%`],
            ['Existing EMI Considered', formatINR(existingEmi)],
          ],
          chartPrimary: Math.round(res.foirRatioUsed * 100),
          chartPrimaryLabel: 'FOIR Cap',
          chartSecondaryLabel: 'Living Buffer',
        };
      }
      case 'prepayment': {
        const res = calculatePrepaymentSavings(amount, rate, tenure, extraMonthly, lumpSumPrepay);
        const savedPct =
          res.baseTotalInterest > 0
            ? Math.round((res.interestSaved / res.baseTotalInterest) * 100)
            : 0;
        return {
          headlineLabel: 'Total Interest Saved',
          headlineValue: formatINR(res.interestSaved),
          rows: [
            ['Base Monthly EMI', formatINR(res.baseEmi)],
            ['Tenure Reduced', `${res.monthsSaved} months`],
            ['New Total Interest', formatINR(res.newTotalInterest)],
          ],
          chartPrimary: Math.min(100, Math.max(0, 100 - savedPct)),
          chartPrimaryLabel: 'Remaining Int.',
          chartSecondaryLabel: 'Saved Int.',
        };
      }
      case 'balance-transfer': {
        const res = calculateBalanceTransfer(amount, rate, newRate, tenure, switchFee);
        return {
          headlineLabel: 'Estimated Net Transfer Savings',
          headlineValue: formatINR(res.netSavings),
          rows: [
            ['Current Monthly EMI', formatINR(res.currentEmi)],
            ['New Monthly EMI', formatINR(res.newEmi)],
            ['Monthly EMI Difference', formatINR(res.monthlySavings)],
          ],
          chartPrimary:
            res.currentTotalRemaining > 0
              ? Math.min(100, Math.round((res.newTotalCostWithFee / res.currentTotalRemaining) * 100))
              : 100,
          chartPrimaryLabel: 'New Cost',
          chartSecondaryLabel: 'Net Margin',
        };
      }
      case 'sip': {
        const res = calculateSipReturns(amount, rate, tenure);
        return {
          headlineLabel: 'Estimated Maturity Value',
          headlineValue: formatINR(res.totalValue),
          rows: [
            ['Total Invested', formatINR(res.investedAmount)],
            ['Estimated Wealth Gain', formatINR(res.estimatedReturns)],
            ['Investment Horizon', `${tenure} years`],
          ],
          chartPrimary: res.investedPercent,
          chartPrimaryLabel: 'Invested',
          chartSecondaryLabel: 'Est. Returns',
        };
      }
      case 'lumpsum': {
        const res = calculateLumpsumReturns(amount, rate, tenure);
        return {
          headlineLabel: 'Estimated Future Value',
          headlineValue: formatINR(res.totalValue),
          rows: [
            ['Initial Investment', formatINR(res.investedAmount)],
            ['Estimated Growth', formatINR(res.estimatedReturns)],
            ['Horizon', `${tenure} years`],
          ],
          chartPrimary: res.investedPercent,
          chartPrimaryLabel: 'Principal',
          chartSecondaryLabel: 'Est. Growth',
        };
      }
      case 'fd': {
        const res = calculateFdReturns(amount, rate, tenure, 4);
        return {
          headlineLabel: 'Estimated FD Maturity',
          headlineValue: formatINR(res.totalValue),
          rows: [
            ['Deposit Amount', formatINR(res.investedAmount)],
            ['Interest Earned', formatINR(res.estimatedReturns)],
            ['Compounding', 'Quarterly'],
          ],
          chartPrimary: res.investedPercent,
          chartPrimaryLabel: 'Principal',
          chartSecondaryLabel: 'Interest',
        };
      }
      case 'rd': {
        const res = calculateRdReturns(amount, rate, tenure);
        return {
          headlineLabel: 'Estimated RD Maturity',
          headlineValue: formatINR(res.totalValue),
          rows: [
            ['Total Deposits', formatINR(res.investedAmount)],
            ['Interest Earned', formatINR(res.estimatedReturns)],
            ['Duration', `${tenure * 12} months`],
          ],
          chartPrimary: res.investedPercent,
          chartPrimaryLabel: 'Deposited',
          chartSecondaryLabel: 'Interest',
        };
      }
      case 'compound-interest': {
        const res = calculateCompoundInterest(amount, rate, tenure, compounding);
        return {
          headlineLabel: 'Total Compounded Value',
          headlineValue: formatINR(res.totalValue),
          rows: [
            ['Principal', formatINR(res.investedAmount)],
            ['Compound Interest', formatINR(res.estimatedReturns)],
            ['Compounding / Yr', `${compounding}×`],
          ],
          chartPrimary: res.investedPercent,
          chartPrimaryLabel: 'Principal',
          chartSecondaryLabel: 'Interest',
        };
      }
      default: {
        const res = calculateLoanBreakdown(amount, rate, tenure);
        return {
          headlineLabel: 'Estimated Monthly EMI',
          headlineValue: formatINR(res.monthlyEmi),
          rows: [
            ['Principal Amount', formatINR(res.principal)],
            ['Total Interest Payable', formatINR(res.totalInterest)],
            ['Total Repayment', formatINR(res.totalRepayment)],
          ],
          chartPrimary: res.principalPercent,
          chartPrimaryLabel: 'Principal',
          chartSecondaryLabel: 'Interest',
        };
      }
    }
  }, [selectedId, amount, rate, tenure, existingEmi, extraMonthly, lumpSumPrepay, newRate, switchFee, compounding]);

  const amountLabel =
    selectedId === 'eligibility'
      ? 'Monthly Net Income (₹)'
      : selectedId === 'sip' || selectedId === 'rd'
        ? 'Monthly Contribution (₹)'
        : selectedId === 'fd' || selectedId === 'lumpsum' || selectedId === 'compound-interest'
          ? 'Investment Amount (₹)'
          : 'Loan Amount (₹)';

  const rateLabel =
    selectedId === 'balance-transfer'
      ? 'Current Annual Rate (%)'
      : meta.group === 'investment'
        ? 'Expected Annual Return / Rate (%)'
        : 'Annual Interest Rate (%)';

  return (
    <PageShell
      title="Financial Calculator Hub"
      description="Explore 13 interactive loan and investment calculators from SA Services with Indian currency formatting and transparent breakdowns."
      eyebrow="13 Interactive Financial Tools"
      heading="Financial Calculator Hub"
      subtitle="Model loan EMIs, eligibility, prepayments, balance transfers, and investment returns with transparent assumptions."
    >
      {/* Calculator Category Selector */}
      <div className="space-y-4 mb-8">
        <div>
          <p className="font-headline text-label-md uppercase tracking-wider text-text-secondary mb-2">
            Loan Calculators
          </p>
          <div className="flex flex-wrap gap-2">
            {CALCULATORS.filter((c) => c.group === 'loan').map((calc) => (
              <button
                key={calc.id}
                type="button"
                onClick={() => selectCalculator(calc)}
                className={`px-4 py-2 rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer ${
                  selectedId === calc.id
                    ? 'bg-charcoal text-pure-white'
                    : 'bg-pure-white border border-border-subtle text-charcoal hover:border-mint-deep'
                }`}
              >
                {calc.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="font-headline text-label-md uppercase tracking-wider text-text-secondary mb-2">
            Investment Calculators
          </p>
          <div className="flex flex-wrap gap-2">
            {CALCULATORS.filter((c) => c.group === 'investment').map((calc) => (
              <button
                key={calc.id}
                type="button"
                onClick={() => selectCalculator(calc)}
                className={`px-4 py-2 rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer ${
                  selectedId === calc.id
                    ? 'bg-charcoal text-pure-white'
                    : 'bg-pure-white border border-border-subtle text-charcoal hover:border-mint-deep'
                }`}
              >
                {calc.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Calculator Surface */}
      <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-4">
            <div>
              <h2 className="font-headline text-headline-md text-charcoal">{meta.label}</h2>
              <p className="font-body text-body-sm text-text-secondary mt-1">{meta.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle hover:border-charcoal px-3.5 py-1.5 font-body text-label-sm text-charcoal shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <SliderInput
            id="hub-amount"
            label={amountLabel}
            value={amount}
            min={meta.group === 'investment' ? 500 : 10000}
            max={meta.maxAmount}
            step={meta.stepAmount}
            onChange={setAmount}
          />

          <SliderInput
            id="hub-rate"
            label={rateLabel}
            value={rate}
            min={0}
            max={30}
            step={0.1}
            onChange={setRate}
          />

          <SliderInput
            id="hub-tenure"
            label="Duration (Years)"
            value={tenure}
            min={1}
            max={meta.maxTenure}
            step={1}
            onChange={setTenure}
          />

          {selectedId === 'eligibility' && (
            <SliderInput
              id="hub-existing-emi"
              label="Existing Monthly EMI Obligations (₹)"
              value={existingEmi}
              min={0}
              max={500000}
              step={1000}
              onChange={setExistingEmi}
            />
          )}

          {selectedId === 'prepayment' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SliderInput
                id="hub-extra-emi"
                label="Extra Monthly Payment (₹)"
                value={extraMonthly}
                min={0}
                max={200000}
                step={1000}
                onChange={setExtraMonthly}
              />
              <SliderInput
                id="hub-lumpsum-prepay"
                label="One-Time Lump-Sum Prepayment (₹)"
                value={lumpSumPrepay}
                min={0}
                max={5000000}
                step={25000}
                onChange={setLumpSumPrepay}
              />
            </div>
          )}

          {selectedId === 'balance-transfer' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SliderInput
                id="hub-new-rate"
                label="Proposed New Rate (%)"
                value={newRate}
                min={0}
                max={24}
                step={0.1}
                onChange={setNewRate}
              />
              <SliderInput
                id="hub-switch-fee"
                label="Processing / Switching Fee (%)"
                value={switchFee}
                min={0}
                max={3}
                step={0.05}
                onChange={setSwitchFee}
              />
            </div>
          )}

          {selectedId === 'compound-interest' && (
            <div>
              <label className="block font-body text-label-md text-charcoal mb-2">
                Compounding Frequency
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Annually', value: 1 },
                  { label: 'Semi-Annual', value: 2 },
                  { label: 'Quarterly', value: 4 },
                  { label: 'Monthly', value: 12 },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCompounding(opt.value)}
                    className={`px-3.5 py-1.5 rounded-full font-body text-label-sm cursor-pointer ${
                      compounding === opt.value
                        ? 'bg-mint-primary text-charcoal font-medium'
                        : 'bg-off-white border border-border-subtle text-charcoal'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="font-body text-body-sm text-text-secondary bg-off-white border border-border-subtle rounded-lg p-3">
            Disclaimer: Figures displayed are mathematical estimates for planning only and do not
            constitute a formal sanction, rate commitment, or regulated investment advice.
          </p>
        </div>

        {/* Result & Visualization Panel */}
        <div className="lg:col-span-5 bg-charcoal text-pure-white rounded-2xl p-6 md:p-7 space-y-6">
          <div>
            <span className="font-body text-label-md uppercase tracking-wider text-pure-white/70 block">
              {output.headlineLabel}
            </span>
            <div className="font-body font-semibold text-[32px] md:text-[40px] leading-tight text-mint-primary tabular-nums mt-1">
              {output.headlineValue}
            </div>
          </div>

          <DonutChart
            primaryPercent={output.chartPrimary}
            primaryLabel={output.chartPrimaryLabel}
            secondaryLabel={output.chartSecondaryLabel}
          />

          <div className="border-t border-pure-white/15 pt-4 space-y-2.5">
            {output.rows.map(([label, val]) => (
              <div key={label} className="flex justify-between font-body text-body-sm md:text-body-md">
                <span className="text-pure-white/75">{label}</span>
                <span className="text-pure-white font-medium tabular-nums">{val}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <Link
              to="/apply"
              className="flex-1 text-center rounded-full bg-mint-primary hover:bg-mint-deep hover:text-pure-white text-charcoal px-5 py-3 font-body text-label-lg font-medium transition-colors duration-state-change"
            >
              Start Application
            </Link>
            <Link
              to="/#contact"
              className="flex-1 text-center rounded-full border border-pure-white/30 hover:border-mint-primary text-pure-white px-5 py-3 font-body text-label-lg transition-colors duration-state-change"
            >
              Consult Advisor
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

interface SliderInputProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

function SliderInput({ id, label, value, min, max, step, onChange }: SliderInputProps) {
  return (
    <div>
      <div className="flex justify-between items-center mb-2 gap-3">
        <label htmlFor={id} className="font-body text-label-md text-charcoal font-medium">
          {label}
        </label>
        <input
          id={id}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(Number.isFinite(parsed) ? Math.max(min, parsed) : min);
          }}
          className="w-32 text-right rounded-md border border-border-subtle bg-off-white text-charcoal px-3 py-1.5 font-body text-body-sm tabular-nums"
        />
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        className="mint-slider"
      />
    </div>
  );
}
