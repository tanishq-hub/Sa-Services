import { useCopy } from '../hooks/useCopy';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { calculateLoanEligibility, formatINR } from '../utils/finance';

export function EligibilityCheckerPage() {
  const t = useCopy();
  const [step, setStep] = useState(1);
  const [loanType, setLoanType] = useState('Home Loans');
  const [ageRange, setAgeRange] = useState('25–35');
  const [employmentType, setEmploymentType] = useState<'salaried' | 'self-employed' | 'business'>(
    'salaried',
  );
  const [monthlyIncome, setMonthlyIncome] = useState(100000);
  const [existingEmi, setExistingEmi] = useState(10000);
  const [desiredAmount, setDesiredAmount] = useState(3500000);
  const [tenureYears, setTenureYears] = useState(15);

  const indicativeRate =
    loanType === 'Home Loans'
      ? 9.0
      : loanType === 'Loan Against Property'
        ? 9.8
        : loanType === 'Business Loans'
          ? 13.0
          : 11.5;

  const estimate = calculateLoanEligibility(
    monthlyIncome,
    existingEmi,
    indicativeRate,
    tenureYears,
    employmentType,
  );

  return (
    <PageShell
      title="Loan Eligibility Checker"
      description="Estimate preliminary borrowing capacity and affordable monthly EMI based on income, existing obligations, and preferred tenure."
      eyebrow="Preliminary Eligibility Assessment"
      heading="Loan Eligibility Checker"
      subtitle="Answer a few structured questions to receive a preliminary borrowing estimate before submitting a formal application."
    >
      <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-10 max-w-4xl mx-auto">
        {/* Progress Header */}
        <div className="flex items-center justify-between border-b border-border-subtle pb-4 mb-6">
          <span className="font-headline text-label-lg text-charcoal">
            Step {step} of 3
          </span>
          <div className="flex gap-2">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className={`h-2 w-10 rounded-full ${
                  step >= n ? 'bg-mint-deep' : 'bg-border-subtle'
                }`}
              />
            ))}
          </div>
        </div>

        {step === 1 && (
          <div key="elig-step-1" className="sa-step-enter space-y-6">
            <div>
              <label className="block font-headline text-title-md text-charcoal mb-3">
                1. Required Loan Category
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {['Personal Loans', 'Business Loans', 'Home Loans', 'Loan Against Property'].map(
                  (option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setLoanType(option)}
                      className={`px-4 py-3 rounded-xl border text-left font-body text-body-md transition-colors cursor-pointer ${
                        loanType === option
                          ? 'border-mint-deep bg-mint-light text-charcoal font-medium'
                          : 'border-border-subtle bg-off-white text-charcoal hover:border-mint-primary'
                      }`}
                    >
                      {option}
                    </button>
                  ),
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block font-body text-label-md text-charcoal font-medium mb-2">
                  {t("Applicant Age Range")}
                </label>
                <select
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value)}
                  className="w-full rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                >
                  <option value="21–24">21 – 24 years</option>
                  <option value="25–35">25 – 35 years</option>
                  <option value="36–50">36 – 50 years</option>
                  <option value="51–60">51 – 60 years</option>
                </select>
              </div>

              <div>
                <label className="block font-body text-label-md text-charcoal font-medium mb-2">
                  {t("Employment Profile")}
                </label>
                <select
                  value={employmentType}
                  onChange={(e) =>
                    setEmploymentType(e.target.value as 'salaried' | 'self-employed' | 'business')
                  }
                  className="w-full rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                >
                  <option value="salaried">Salaried Professional</option>
                  <option value="self-employed">{t("Self-Employed Professional")}</option>
                  <option value="business">Business Owner / MSME</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg cursor-pointer"
              >
                <span>{t("Continue")}</span>
                <ArrowRight className="w-4 h-4 text-mint-primary" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div key="elig-step-2" className="sa-step-enter space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  {t("Monthly Net Income (₹)")}
                </span>
                <input
                  type="number"
                  min={15000}
                  step={5000}
                  value={monthlyIncome}
                  onChange={(e) => setMonthlyIncome(Math.max(0, Number(e.target.value) || 0))}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  {t("Existing Monthly EMIs (₹)")}
                </span>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={existingEmi}
                  onChange={(e) => setExistingEmi(Math.max(0, Number(e.target.value) || 0))}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  {t("Desired Loan Amount (₹)")}
                </span>
                <input
                  type="number"
                  min={50000}
                  step={50000}
                  value={desiredAmount}
                  onChange={(e) => setDesiredAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  {t("Preferred Repayment Tenure (Years)")}
                </span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal px-5 py-2.5 font-body text-label-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{t("Back")}</span>
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg cursor-pointer"
              >
                <span>{t("View Preliminary Estimate")}</span>
                <ArrowRight className="w-4 h-4 text-mint-primary" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div key="elig-step-3" className="sa-step-enter space-y-6">
            <div className="bg-charcoal text-pure-white rounded-2xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-primary/20 text-mint-primary px-3 py-1 font-body text-label-sm mb-3">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {t("Preliminary Estimate Only")}
                </span>
                <p className="font-body text-label-md text-pure-white/75">
                  Estimated Borrowing Capacity ({loanType})
                </p>
                <p className="font-body font-semibold text-[32px] md:text-[40px] leading-tight text-mint-primary tabular-nums mt-1">
                  {formatINR(estimate.estimatedLoanCapacity)}
                </p>
              </div>
              <div className="space-y-2.5 border-t md:border-t-0 md:border-l border-pure-white/15 pt-4 md:pt-0 md:pl-6 font-body text-body-sm">
                <div className="flex justify-between">
                  <span className="text-pure-white/75">Affordable Monthly EMI</span>
                  <span className="font-semibold text-pure-white tabular-nums">
                    {formatINR(estimate.affordableMonthlyEmi)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pure-white/75">Requested Amount</span>
                  <span className="text-pure-white tabular-nums">{formatINR(desiredAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pure-white/75">Assumed Illustrative Rate</span>
                  <span className="text-pure-white tabular-nums">{indicativeRate}% p.a.</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-pure-white/75">Profile / Age</span>
                  <span className="text-pure-white capitalize">
                    {employmentType} ({ageRange})
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-off-white border border-border-subtle rounded-xl p-4 font-body text-body-sm text-text-secondary space-y-1">
              <p>
                <strong className="text-charcoal">Calculation Assumptions:</strong> Based on a{' '}
                {Math.round(estimate.foirRatioUsed * 100)}% Fixed Obligation to Income Ratio
                (FOIR) net of {formatINR(existingEmi)} existing EMIs over {tenureYears} years.
              </p>
              <p>
                Actual loan eligibility, sanction amount, and interest rates are determined solely by
                participating lending institutions after credit and document verification.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal px-5 py-2.5 font-body text-label-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Adjust Inputs</span>
              </button>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/compare"
                  className="rounded-full border border-charcoal text-charcoal hover:bg-mint-light px-5 py-2.5 font-body text-label-lg"
                >
                  {t("Compare Options")}
                </Link>
                <Link
                  to={`/apply?service=${encodeURIComponent(loanType)}`}
                  className="rounded-full bg-charcoal text-pure-white px-6 py-2.5 font-body text-label-lg"
                >
                  {t("Proceed to Application")}
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
