import { useCopy } from '../hooks/useCopy';
import { lazy, Suspense, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import {
  AnimatedHeading,
  AnimatedScriptText,
  AnimatedSectionLabel,
  Reveal,
} from './Motion';
import { openAssistant } from '../utils/assistant';
import { Navbar } from './Navbar';
import { StaticRobotFallback } from './StaticRobotFallback';
import { usePreferences } from '../hooks/preferences';
const RobotHeroCanvas = lazy(() => import('./RobotHeroCanvas').then(m => ({ default: m.RobotHeroCanvas })));

interface HeroSectionProps {
  onOpenAssistant: () => void;
  introReady?: boolean;
}

export function HeroSection({ onOpenAssistant, introReady = true }: HeroSectionProps) {
  const t = useCopy();
  const { reduceMotion } = usePreferences();
  const still = <button type="button" aria-label={t("Open SA Financial Assistant")} onClick={onOpenAssistant}
    className="w-64 sm:w-72 md:w-[330px] lg:w-[345px] h-[270px] sm:h-[300px] md:h-[345px] lg:h-[365px] cursor-pointer">
    <StaticRobotFallback/>
  </button>;
  const heroRef = useRef<HTMLElement | null>(null);

  return (
    <section
      id="home"
      ref={heroRef}
      className="bg-pure-white text-text-primary rounded-b-2xl pt-4 md:pt-5 pb-7 md:pb-9 px-5 md:px-8 border-b border-border-subtle relative"
    >
      <div className="max-w-7xl mx-auto">
        <div className="mb-5 md:mb-6">
          <Navbar />
        </div>

        {/* 1. Section Positioning Label */}
        <AnimatedSectionLabel active={introReady} delayMs={40} durationMs={450} className="text-center mb-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-mint-light border border-border-subtle px-3.5 py-1 font-body font-medium text-label-sm uppercase tracking-[0.14em] text-mint-deep">
            <span className="w-1.5 h-1.5 rounded-full bg-mint-deep" aria-hidden="true" />
            {t("Financial consultancy")}
          </span>
        </AnimatedSectionLabel>

        {/* 2, 3 & 4. Hero Headline (Cormorant Garamond) + Cursive Signature (Great Vibes) */}
        <div className="text-center max-w-5xl mx-auto mb-5 md:mb-6">
          <h1 className="font-display font-medium text-hero text-charcoal">
            <AnimatedHeading
              lines={['One Platform.', 'Every Financial'].map(t)}
              active={introReady}
              baseDelayMs={100}
              staggerMs={130}
              durationMs={800}
            />
            <AnimatedScriptText
              active={introReady}
              delayMs={360}
              durationMs={1150}
              className="text-hero-script text-script-green block mt-0.5"
            >
              {t("Solution.")}
            </AnimatedScriptText>
          </h1>
        </div>

        {/* Main Hero Composition: Single 3-Column Grid (25% / 50% / 25% on Desktop) */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)] items-center gap-6 md:gap-4 lg:gap-6">
          {/* 5. Left Column (Desktop/Tablet) */}
          <Reveal
            active={introReady}
            delayMs={500}
            durationMs={680}
            y={12}
            className="hidden md:flex flex-col items-start text-left max-w-[300px] gap-4"
          >
            <p className="font-body text-body-md text-text-secondary">
              {t("Our advisors help individuals and businesses plan for loans, insurance, investments and tax.")}
            </p>
            <a
              href="#services"
              className="group inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal hover:bg-charcoal hover:text-pure-white px-5 py-2.5 font-body font-medium text-label-lg transition-colors duration-state-change active:scale-[0.98]"
            >
              <span>{t("Explore Our Services")}</span>
              <ArrowRight
                className="w-4 h-4 transition-transform duration-200 sa-ease group-hover:translate-x-1"
                aria-hidden="true"
              />
            </a>
          </Reveal>

          {/* 4. Centre Column: Interactive 3D Robot */}
          <Reveal
            active={introReady}
            delayMs={440}
            durationMs={850}
            y={10}
            className="flex justify-center"
          >
            {reduceMotion ? still : <Suspense fallback={still}>
              <RobotHeroCanvas heroRef={heroRef} onRobotClick={onOpenAssistant} />
            </Suspense>}
          </Reveal>

          {/* 6. Right Column (Desktop/Tablet) */}
          <Reveal
            active={introReady}
            delayMs={540}
            durationMs={680}
            y={12}
            className="hidden md:flex flex-col items-end text-right gap-3 justify-self-end"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full bg-mint-light border border-border-subtle px-4 py-2">
              <span className="w-2.5 h-2.5 rounded-full bg-mint-deep inline-block" aria-hidden="true" />
              <span className="font-body font-medium text-title-md text-charcoal">
                {t("Established in 2018")}
              </span>
            </div>
            <p className="font-body text-body-sm text-text-secondary max-w-[220px]">
              {t("Backed by 15+ Years of Financial Expertise.")}
            </p>
          </Reveal>
        </div>

        {/* 7. Separate Centred Primary CTA Row */}
        <Reveal
          active={introReady}
          delayMs={620}
          durationMs={650}
          y={12}
          className="mt-4 md:mt-5 flex flex-col sm:flex-row justify-center items-center gap-3 md:gap-4"
        >
          <Link
            to="/eligibility"
            className="group w-full sm:w-auto h-11 px-6 rounded-full border border-transparent bg-charcoal hover:bg-charcoal/90 text-pure-white inline-flex items-center justify-center gap-2 font-body font-medium text-label-lg transition-all duration-state-change active:scale-[0.98] whitespace-nowrap"
          >
            <span>{t("Check Loan Eligibility")}</span>
            <ArrowRight
              className="w-4 h-4 text-mint-primary transition-transform duration-200 sa-ease group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
          <button
            type="button"
            onClick={() => openAssistant('consultation')}
            className="w-full sm:w-auto h-11 px-6 rounded-full border border-charcoal text-charcoal hover:bg-mint-light inline-flex items-center justify-center font-body font-medium text-label-lg transition-colors duration-state-change active:scale-[0.98] whitespace-nowrap"
          >
            {t("Speak to a Consultant")}
          </button>
        </Reveal>

        {/* Mobile Supporting Details */}
        <div className="md:hidden mt-6 pt-5 border-t border-border-subtle flex flex-col items-center text-center gap-5">
          <div className="flex flex-col items-center gap-3 max-w-[300px]">
            <p className="font-body text-body-sm text-text-secondary">
              {t("Our advisors help individuals and businesses plan for loans, insurance, investments and tax.")}
            </p>
            <a
              href="#services"
              className="inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal hover:bg-charcoal hover:text-pure-white px-5 py-2 font-body font-medium text-label-md transition-colors duration-state-change"
            >
              <span>{t("Explore Our Services")}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-mint-light border border-border-subtle px-3.5 py-1.5">
              <span className="w-2 h-2 rounded-full bg-mint-deep" aria-hidden="true" />
              <span className="font-body font-medium text-label-lg text-charcoal">
                {t("Established in 2018")}
              </span>
            </div>
            <p className="font-body text-body-sm text-text-secondary">
              {t("Backed by 15+ Years of Financial Expertise.")}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
