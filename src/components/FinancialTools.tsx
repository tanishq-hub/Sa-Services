import { useCopy } from '../hooks/useCopy';
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calculator,
  ChevronRight,
  GraduationCap,
  Home,
  Percent,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useInViewOnce } from '../hooks/useMotion';
import { calculateLoanBreakdown, formatCompactINR, formatINR } from '../utils/finance';
import { AnimatedScriptText, MaskedLine, Reveal } from './Motion';

interface CalculatorTile {
  title: string;
  description: string;
  to: string;
  icon: typeof Calculator;
  popular?: boolean;
}

const CALCULATOR_TILES: CalculatorTile[] = [
  {
    title: 'Personal Loan EMI Calculator',
    description: 'Calculate your EMIs and plan your repayments in advance',
    to: '/tools?calc=personal-emi',
    icon: Wallet,
    popular: true,
  },
  {
    title: 'Personal Loan Eligibility Calculator',
    description: 'Check how much personal loan you can borrow in just a few clicks.',
    to: '/eligibility',
    icon: UserCheck,
  },
  {
    title: 'Personal Loan Prepayment Calculator',
    description: 'Estimate savings and adjust your prepayments easily.',
    to: '/tools?calc=prepayment',
    icon: Percent,
  },
  {
    title: 'Home Loan EMI Calculator',
    description: 'Work out your monthly home loan EMI quickly and accurately',
    to: '/tools?calc=home-emi',
    icon: Home,
  },
  {
    title: 'Home Loan Eligibility Calculator',
    description: 'Discover your home loan eligibility and plan your budget.',
    to: '/tools?calc=eligibility',
    icon: Calculator,
  },
  {
    title: 'Education Loan EMI Calculator',
    description: 'Discover your study loan EMI and plan your budget.',
    to: '/tools?calc=education-emi',
    icon: GraduationCap,
  },
];

export function FinancialTools() {
  const t = useCopy();
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewOnce(sectionRef, 0.14);
  const [amount, setAmount] = useState(5000000);
  const [tenure, setTenure] = useState(20);
  const [rate, setRate] = useState(8.5);

  const emiResult = useMemo(
    () => calculateLoanBreakdown(Math.max(50000, amount), Math.max(0, rate), Math.max(1, tenure)),
    [amount, rate, tenure],
  );

  // SVG Donut ring geometry
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const principalRatio = emiResult.principalPercent / 100;
  const principalDashOffset = circumference * (1 - principalRatio);

  return (
    <section
      id="tools"
      ref={sectionRef}
      aria-labelledby="financial-calculators-heading"
      className="bg-[#141917] text-pure-white py-14 md:py-20 px-5 md:px-8 my-10 md:my-14"
    >
      <div className="max-w-7xl mx-auto">
        {/* Centered Heading & Subtitle */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
          <h2
            id="financial-calculators-heading"
            className="font-headline font-medium text-headline-lg text-pure-white"
          >
            <MaskedLine active={inView}>
              {t("Financial")}{' '}
              <AnimatedScriptText
                active={inView}
                delayMs={220}
                durationMs={1100}
                className="text-section-script text-mint-primary"
              >
                {t("Calculators")}
              </AnimatedScriptText>
            </MaskedLine>
          </h2>
          <Reveal active={inView} delayMs={120} durationMs={600} y={10}>
            <p className="font-body text-body-md text-pure-white/70 mt-2.5">
              Plan EMIs, SIPs and taxes — from borrowing to investing, in a few clicks.
            </p>
          </Reveal>
        </div>

        {/* Two-Column Interactive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-7 items-stretch">
          {/* Left Column: Live EMI Calculator Panel */}
          <Reveal active={inView} delayMs={140} durationMs={700} y={14} className="lg:col-span-5 flex">
            <div className="w-full bg-[#1B221F] border border-mint-primary/25 rounded-2xl p-6 md:p-7 flex flex-col justify-between gap-6 relative overflow-hidden">
            {/* Subtle top-right mint ambient tint */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-mint-primary/10 blur-2xl"
            />

            <div className="relative z-10 space-y-5">
              <div className="text-center space-y-2">
                <span className="inline-block rounded-full bg-mint-deep/20 border border-mint-primary/30 px-3.5 py-1 font-body text-label-sm uppercase tracking-wider text-mint-primary">
                  {t("TRY IT LIVE · EMI CALCULATOR")}
                </span>
                <h3 className="font-headline font-medium text-headline-md-mobile text-pure-white">
                  {t("EMI Calculators")}
                </h3>
              </div>

              {/* Inputs */}
              <div className="space-y-3.5">
                <label className="block space-y-1.5">
                  <span className="block font-body text-label-sm uppercase tracking-wider text-pure-white/65">
                    {t("LOAN AMOUNT")}
                  </span>
                  <div className="flex items-center gap-2 rounded-xl bg-dark-surface/80 border border-pure-white/10 px-4 py-3 focus-within:border-mint-primary">
                    <span className="font-body font-semibold text-title-lg text-mint-primary">₹</span>
                    <input
                      id="emi-amount-num"
                      type="number"
                      min={50000}
                      max={100000000}
                      step={50000}
                      value={amount}
                      onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full bg-transparent text-pure-white font-body font-semibold text-title-lg tabular-nums focus:outline-none"
                    />
                  </div>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block space-y-1.5">
                    <span className="block font-body text-label-sm uppercase tracking-wider text-pure-white/65">
                      {t("TENURE")}
                    </span>
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-dark-surface/80 border border-pure-white/10 px-3.5 py-2.5 focus-within:border-mint-primary">
                      <input
                        id="emi-tenure-num"
                        type="number"
                        min={1}
                        max={30}
                        step={1}
                        value={tenure}
                        onChange={(e) => setTenure(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                        className="w-full bg-transparent text-pure-white font-body font-semibold text-title-md tabular-nums focus:outline-none"
                      />
                      <span className="font-body text-body-sm text-pure-white/55 shrink-0">
                        {t("Years")}
                      </span>
                    </div>
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block font-body text-label-sm uppercase tracking-wider text-pure-white/65">
                      {t("INTEREST RATE")}
                    </span>
                    <div className="flex items-center justify-between gap-2 rounded-xl bg-dark-surface/80 border border-pure-white/10 px-3.5 py-2.5 focus-within:border-mint-primary">
                      <input
                        id="emi-rate-num"
                        type="number"
                        min={0}
                        max={36}
                        step={0.1}
                        value={rate}
                        onChange={(e) => setRate(Math.max(0, Number(e.target.value) || 0))}
                        className="w-full bg-transparent text-pure-white font-body font-semibold text-title-md tabular-nums focus:outline-none"
                      />
                      <span className="font-body text-body-sm text-pure-white/55 shrink-0">
                        % p.a.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Donut Chart with Centered Monthly EMI */}
              <div className="flex justify-center py-2">
                <div className="relative w-40 h-40 flex items-center justify-center">
                  <svg
                    width="160"
                    height="160"
                    viewBox="0 0 160 160"
                    className="w-full h-full"
                    aria-hidden="true"
                  >
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="#E1E1E1"
                      strokeWidth="16"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r={radius}
                      fill="none"
                      stroke="#6CE3A3"
                      strokeWidth="16"
                      strokeDasharray={circumference}
                      strokeDashoffset={principalDashOffset}
                      strokeLinecap="butt"
                      transform="rotate(-90 80 80)"
                      className="transition-all duration-300 ease-out"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
                    <span className="font-body font-semibold text-title-lg text-pure-white tabular-nums leading-tight">
                      {formatINR(emiResult.monthlyEmi)}
                    </span>
                    <span className="font-body text-label-md text-pure-white/60 mt-0.5">
                      {t("month")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Breakdown Summary */}
              <div className="space-y-2.5 pt-1 font-body text-body-sm">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-pure-white/75">
                    <span className="w-2.5 h-2.5 rounded-full bg-mint-primary inline-block" />
                    {t("Principal")}
                  </span>
                  <span className="font-semibold text-pure-white tabular-nums">
                    {formatCompactINR(emiResult.principal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-pure-white/75">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#E1E1E1] inline-block" />
                    {t("Interest")}
                  </span>
                  <span className="font-semibold text-pure-white tabular-nums">
                    {formatCompactINR(emiResult.totalInterest)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2.5 border-t border-pure-white/10">
                  <span className="font-medium text-label-md uppercase tracking-wider text-mint-primary">
                    {t("TOTAL PAYABLE")}
                  </span>
                  <span className="font-semibold text-mint-primary tabular-nums">
                    {formatCompactINR(emiResult.totalRepayment)}
                  </span>
                </div>
              </div>
            </div>

            <Link
              to="/eligibility"
              className="relative z-10 w-full rounded-full bg-mint-primary hover:bg-mint-deep hover:text-pure-white text-charcoal py-3 px-6 font-body font-medium text-label-lg inline-flex items-center justify-center gap-1.5 transition-all duration-state-change active:scale-[0.98]"
            >
              <span>{t("Check your eligibility")}</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            </div>
          </Reveal>

          {/* Right Column: 2x3 Grid of 6 Quick-Access Calculator Cards */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              {CALCULATOR_TILES.map((tile, idx) => {
                const Icon = tile.icon;
                return (
                  <Reveal
                    key={tile.title}
                    active={inView}
                    delayMs={180 + idx * 70}
                    durationMs={600}
                    y={12}
                    className="flex"
                  >
                    <Link
                      to={tile.to}
                      className="w-full group relative bg-[#1B221F] hover:bg-[#222B27] border border-pure-white/10 hover:border-mint-primary/45 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors duration-state-change"
                    >
                      {tile.popular && (
                        <span className="absolute top-3.5 right-3.5 rounded-full bg-mint-primary text-charcoal px-2.5 py-0.5 font-body font-medium text-[11px]">
                          {t("Popular")}
                        </span>
                      )}

                      <div className="space-y-3.5">
                        <div className="w-11 h-11 rounded-xl bg-pure-white text-charcoal flex items-center justify-center">
                          <Icon className="w-5 h-5 text-mint-deep" aria-hidden="true" />
                        </div>

                        <div className="space-y-1.5 pr-4">
                          <h3 className="font-headline font-medium text-title-lg text-pure-white leading-snug">
                            {t(tile.title)}
                          </h3>
                          <p className="font-body text-body-sm text-pure-white/65 leading-relaxed">
                            {t(tile.description)}
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex items-center gap-1.5 font-body font-medium text-label-lg text-mint-primary transition-transform duration-200 sa-ease group-hover:translate-x-1">
                        <span>{t("Open")}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </span>
                    </Link>
                  </Reveal>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="font-body text-[12px] text-pure-white/50">
                {t("Illustrative estimates for financial planning purposes only.")}
              </p>
              <Link to="/plan" className="text-mint-primary text-label-lg hover:underline">{t("Money planner")} →</Link>
              <Link
                to="/tools"
                className="inline-flex items-center gap-1.5 font-body font-medium text-label-lg text-mint-primary hover:underline"
              >
                <span>{t("Explore all 13 Financial Calculators")}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
