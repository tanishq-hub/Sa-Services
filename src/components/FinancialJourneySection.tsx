import { useCopy } from '../hooks/useCopy';
import { useReducedMotion } from '../hooks/preferences';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Compass, Handshake, Lightbulb } from 'lucide-react';
import { AnimatedScriptText } from './Motion';

interface JourneyStep {
  number: string;
  title: string;
  description: string;
  icon: typeof Compass;
}

const JOURNEY_STEPS: JourneyStep[] = [
  {
    number: '01',
    title: 'Discover',
    description: 'Understand your financial requirements.',
    icon: Compass,
  },
  {
    number: '02',
    title: 'Consult',
    description: 'Connect with the appropriate financial professional.',
    icon: Handshake,
  },
  {
    number: '03',
    title: 'Resolve',
    description: 'Find a suitable solution for your requirements.',
    icon: Lightbulb,
  },
  {
    number: '04',
    title: 'Track & Support',
    description: 'Receive progress updates and continued assistance.',
    icon: Activity,
  },
];

// Continuous S-shaped serpentine SVG path (1000x540)
// Starts at Step 01 (210, 85), curves right at Step 02 (845, 170),
// returns left and curves at Step 03 (155, 340), finishes at Step 04 (760, 425).
const DESKTOP_PATH =
  'M 210 85 L 760 85 A 85 85 0 0 1 760 255 L 240 255 A 85 85 0 0 0 240 425 L 760 425';

// Exact geometric arc lengths along DESKTOP_PATH:
// Seg 1 (210 -> 760): 550
// Curve 1 half-arc to (845, 170): pi * 85 * 0.5 ≈ 133.52 -> d2 ≈ 683.52
// Curve 1 second half: 133.52 -> 817.04
// Seg 2 (760 -> 240): 520 -> 1337.04
// Curve 2 half-arc to (155, 340): 133.52 -> d3 ≈ 1470.56
// Curve 2 second half: 133.52 -> 1604.07
// Seg 3 (240 -> 760): 520 -> total ≈ 2124.07
const DESKTOP_FRACTIONS = {
  s1: 0,
  s2: 683.52 / 2124.07,
  s3: 1470.56 / 2124.07,
  s4: 1,
};

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function FinancialJourneySection() {
  const t = useCopy();
  const sectionRef = useRef<HTMLElement | null>(null);
  const desktopPathRef = useRef<SVGPathElement | null>(null);
  const hasPlayedRef = useRef(false);

  const [desktopLength, setDesktopLength] = useState(2124.07);
  const mobileLength = 420;

  // Normalized progress [0..1] along the S-path (and mobile vertical timeline)
  const reduceMotion = useReducedMotion();
  const [lineFraction, setLineFraction] = useState(0);
  const [activeMilestone, setActiveMilestone] = useState(0);
  const [ctaVisible, setCtaVisible] = useState(false);

  useEffect(() => {
    if (desktopPathRef.current) {
      const measured = desktopPathRef.current.getTotalLength();
      if (measured > 0) setDesktopLength(measured);
    }

    if (reduceMotion) {
      hasPlayedRef.current = true;
      setLineFraction(1);
      setActiveMilestone(4);
      setCtaVisible(true);
      return;
    }

    let rafId = 0;

    const startSequentialAnimation = () => {
      if (hasPlayedRef.current) return;
      hasPlayedRef.current = true;

      const startTime = performance.now();

      // Fast sequential timing schedule (ms, ~1.65s total):
      // 0 - 80: Step 01 initial activation
      // 80 - 530: Line stretches Step 01 -> Step 02 (450ms)
      // 530 - 620: Brief beat at Step 02 (90ms)
      // 620 - 1070: Line stretches Step 02 -> Step 03 (450ms)
      // 1070 - 1160: Brief beat at Step 03 (90ms)
      // 1160 - 1610: Line stretches Step 03 -> Step 04 (450ms)
      // 1610 - 1650: Step 04 active & Get Started CTA reveal
      const T1_ACTIVATE = 80;
      const T2_START = 80;
      const T2_END = 530;
      const T3_START = 620;
      const T3_END = 1070;
      const T4_START = 1160;
      const T4_END = 1610;
      const T_CTA = 1650;

      const stepFrame = (now: number) => {
        const elapsed = now - startTime;

        if (elapsed < T1_ACTIVATE) {
          setActiveMilestone(1);
          setLineFraction(0);
        } else if (elapsed <= T2_END) {
          const p = easeInOutCubic((elapsed - T2_START) / (T2_END - T2_START));
          const frac = DESKTOP_FRACTIONS.s1 + (DESKTOP_FRACTIONS.s2 - DESKTOP_FRACTIONS.s1) * p;
          setLineFraction(frac);
          setActiveMilestone(elapsed >= T2_END - 20 ? 2 : 1);
        } else if (elapsed < T3_START) {
          setLineFraction(DESKTOP_FRACTIONS.s2);
          setActiveMilestone(2);
        } else if (elapsed <= T3_END) {
          const p = easeInOutCubic((elapsed - T3_START) / (T3_END - T3_START));
          const frac = DESKTOP_FRACTIONS.s2 + (DESKTOP_FRACTIONS.s3 - DESKTOP_FRACTIONS.s2) * p;
          setLineFraction(frac);
          setActiveMilestone(elapsed >= T3_END - 20 ? 3 : 2);
        } else if (elapsed < T4_START) {
          setLineFraction(DESKTOP_FRACTIONS.s3);
          setActiveMilestone(3);
        } else if (elapsed <= T4_END) {
          const p = easeInOutCubic((elapsed - T4_START) / (T4_END - T4_START));
          const frac = DESKTOP_FRACTIONS.s3 + (DESKTOP_FRACTIONS.s4 - DESKTOP_FRACTIONS.s3) * p;
          setLineFraction(frac);
          setActiveMilestone(elapsed >= T4_END - 20 ? 4 : 3);
        } else {
          setLineFraction(1);
          setActiveMilestone(4);
          if (elapsed >= T_CTA) {
            setCtaVisible(true);
            return;
          }
        }

        rafId = requestAnimationFrame(stepFrame);
      };

      setActiveMilestone(1);
      rafId = requestAnimationFrame(stepFrame);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          startSequentialAnimation();
          observer.disconnect();
        }
      },
      { threshold: 0.15 },
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduceMotion]);

  const desktopDashOffset = desktopLength * (1 - lineFraction);
  const mobileFraction =
    lineFraction <= DESKTOP_FRACTIONS.s2
      ? (lineFraction / DESKTOP_FRACTIONS.s2) * (1 / 3)
      : lineFraction <= DESKTOP_FRACTIONS.s3
        ? 1 / 3 +
          ((lineFraction - DESKTOP_FRACTIONS.s2) / (DESKTOP_FRACTIONS.s3 - DESKTOP_FRACTIONS.s2)) *
            (1 / 3)
        : 2 / 3 +
          ((lineFraction - DESKTOP_FRACTIONS.s3) / (1 - DESKTOP_FRACTIONS.s3)) * (1 / 3);
  const mobileDashOffset = mobileLength * (1 - mobileFraction);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="journey-heading"
      className="relative overflow-hidden bg-off-white pt-10 md:pt-12 pb-14 md:pb-18 px-5 md:px-8 border-y border-border-subtle mt-0 mb-10 md:mb-14"
    >
      {/* Subtle SA Service Watermark */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 flex items-center justify-center overflow-hidden"
      >
        <span className="font-display text-[90px] sm:text-[140px] lg:text-[210px] font-normal tracking-tight text-charcoal opacity-[0.03] whitespace-nowrap">
          SA SERVICES
        </span>
      </div>

      <div className="relative z-10 max-w-7xl mx-auto">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-14">
          <h2
            id="journey-heading"
            className="font-headline font-medium text-headline-lg text-charcoal"
          >
            {t("Discover. Connect.")}{' '}
            <AnimatedScriptText
              active={activeMilestone >= 1}
              delayMs={50}
              durationMs={650}
              className="text-section-script text-script-green"
            >
              {t("Resolve.")}
            </AnimatedScriptText>
          </h2>
          <p className="font-body text-body-md text-text-secondary mt-2.5">
            {t("Your financial journey made simpler.")}
          </p>
        </div>

        {/* Desktop & Tablet Horizontal S-Shaped Pathway */}
        <div className="hidden md:block relative max-w-5xl mx-auto aspect-[1000/540]">
          <svg
            viewBox="0 0 1000 540"
            fill="none"
            className="w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="sa-pathway-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6CE3A3" />
                <stop offset="100%" stopColor="#212121" />
              </linearGradient>
            </defs>

            {/* Subdued Background Track */}
            <path
              d={DESKTOP_PATH}
              stroke="#E1E1E1"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Sequentially Drawn Gradient Pathway */}
            <path
              ref={desktopPathRef}
              d={DESKTOP_PATH}
              stroke="url(#sa-pathway-gradient)"
              strokeWidth="3.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={desktopLength}
              strokeDashoffset={desktopDashOffset}
            />
          </svg>

          {/* 01 — Discover (Upper Left: 21%, 15.74%) */}
          <DesktopMilestone
            step={JOURNEY_STEPS[0]}
            active={activeMilestone >= 1}
            dotStyle={{ left: '21%', top: '15.74%' }}
            contentClassName="left-[12%] top-[23%] w-[26%] text-left"
          />

          {/* 02 — Consult (Middle Right: 84.5%, 31.48%) */}
          <DesktopMilestone
            step={JOURNEY_STEPS[1]}
            active={activeMilestone >= 2}
            dotStyle={{ left: '84.5%', top: '31.48%' }}
            contentClassName="right-[21%] top-[23%] w-[28%] text-right"
          />

          {/* 03 — Resolve (Lower Left: 15.5%, 62.96%) */}
          <DesktopMilestone
            step={JOURNEY_STEPS[2]}
            active={activeMilestone >= 3}
            dotStyle={{ left: '15.5%', top: '62.96%' }}
            contentClassName="left-[21.5%] top-[55%] w-[28%] text-left"
          />

          {/* 04 — Track & Support (Bottom Right: 76%, 78.7%) */}
          <DesktopMilestone
            step={JOURNEY_STEPS[3]}
            active={activeMilestone >= 4}
            dotStyle={{ left: '76%', top: '78.7%' }}
            contentClassName="right-[10%] top-[85%] w-[28%] text-right"
          />
        </div>

        {/* Mobile Continuous Vertical Timeline */}
        <div className="md:hidden relative pl-12 space-y-8 max-w-md mx-auto">
          <svg
            className="absolute left-5 top-4 bottom-4 w-2 h-[calc(100%-2rem)] overflow-visible"
            viewBox="0 0 8 420"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="sa-mobile-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6CE3A3" />
                <stop offset="100%" stopColor="#212121" />
              </linearGradient>
            </defs>
            <line
              x1="4"
              y1="0"
              x2="4"
              y2="420"
              stroke="#E1E1E1"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <line
              x1="4"
              y1="0"
              x2="4"
              y2="420"
              stroke="url(#sa-mobile-gradient)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={mobileLength}
              strokeDashoffset={mobileDashOffset}
            />
          </svg>

          {JOURNEY_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const active = activeMilestone >= idx + 1;
            return (
              <div
                key={step.number}
                className={`relative transition-all duration-200 ease-out ${
                  active ? 'opacity-100 translate-y-0' : 'opacity-45 translate-y-1.5'
                }`}
              >
                <div
                  className={`absolute -left-11 top-1 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 ${
                    active
                      ? 'bg-charcoal shadow-[0_0_0_6px_rgba(108,227,163,0.3)]'
                      : 'bg-charcoal/65'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${active ? 'text-mint-primary' : 'text-pure-white/75'}`}
                    aria-hidden="true"
                  />
                </div>

                <div className="relative pl-1">
                  <span
                    aria-hidden="true"
                    className="font-display text-4xl font-normal text-mint-primary/30 select-none leading-none block -mb-3"
                  >
                    {step.number}
                  </span>
                  <h3 className="font-headline font-medium text-title-lg text-charcoal">
                    <span className="font-body text-label-md text-mint-deep font-semibold mr-1.5 tabular-nums">
                      {step.number} —
                    </span>
                    {t(step.title)}
                  </h3>
                  <p className="font-body text-body-sm text-text-secondary mt-1">
                    {t(step.description)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Get Started CTA Revealed After Final Milestone */}
        <div
          className={`mt-10 md:mt-14 text-center transition-all duration-200 ease-out ${
            ctaVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <Link
            to="/eligibility"
            className="inline-flex items-center gap-2 rounded-full bg-charcoal hover:bg-charcoal/90 text-pure-white px-8 py-3.5 font-body text-label-lg transition-colors duration-state-change"
          >
            <span>{t("Get Started")}</span>
            <ArrowRight className="w-4 h-4 text-mint-primary" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

interface DesktopMilestoneProps {
  step: JourneyStep;
  active: boolean;
  dotStyle: { left: string; top: string };
  contentClassName: string;
}

function DesktopMilestone({ step, active, dotStyle, contentClassName }: DesktopMilestoneProps) {
  const t = useCopy();
  const Icon = step.icon;

  return (
    <>
      <div
        style={dotStyle}
        className={`absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12 lg:w-14 lg:h-14 rounded-full flex items-center justify-center transition-all duration-200 ease-out ${
          active
            ? 'bg-charcoal scale-100 opacity-100 shadow-[0_0_0_8px_rgba(108,227,163,0.3)]'
            : 'bg-charcoal/65 scale-95 opacity-70'
        }`}
      >
        <Icon
          className={`w-5 h-5 lg:w-6 lg:h-6 transition-colors duration-200 ${
            active ? 'text-mint-primary' : 'text-pure-white/75'
          }`}
          aria-hidden="true"
        />
      </div>

      <div
        className={`absolute transition-all duration-200 ease-out ${contentClassName} ${
          active ? 'opacity-100 translate-y-0' : 'opacity-50 translate-y-1.5'
        }`}
      >
        <div className="relative">
          <span
            aria-hidden="true"
            className="font-display text-5xl lg:text-6xl font-normal text-mint-primary/30 select-none leading-none block -mb-4"
          >
            {step.number}
          </span>
          <h3 className="font-headline font-medium text-headline-md-mobile lg:text-title-lg text-charcoal relative z-10">
            <span className="font-body text-label-md text-mint-deep font-semibold mr-1.5 tabular-nums">
              {step.number} —
            </span>
            {t(step.title)}
          </h3>
          <p className="font-body text-body-sm text-text-secondary mt-1 relative z-10">
            {t(step.description)}
          </p>
        </div>
      </div>
    </>
  );
}
