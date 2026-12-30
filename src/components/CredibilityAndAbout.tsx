import { useCopy } from '../hooks/useCopy';
import { useEffect, useRef, useState } from 'react';
import { CREDIBILITY_ITEMS } from '../data/consultancy';
import { usePrefersReducedMotion } from '../hooks/useMotion';
import { ImageReveal, LineStretch, MaskedLine, Reveal } from './Motion';

export function CredibilityAndAbout() {
  const t = useCopy();
  const aboutRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [parallaxOffset, setParallaxOffset] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setParallaxOffset(0);
      return;
    }

    const desktopQuery = window.matchMedia('(min-width: 1024px) and (pointer: fine)');
    if (!desktopQuery.matches) return;

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const el = aboutRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const centerDelta = (rect.top + rect.height / 2 - vh / 2) / vh;
      const clamped = Math.max(-1, Math.min(1, centerDelta));
      setParallaxOffset(clamped * -12);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateParallax);
    };

    updateParallax();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [reducedMotion]);

  return (
    <>
      {/* 01 / Company Credibility Strip */}
      <section aria-label="Company Credibility" className="mt-6 md:mt-8">
        <div className="bg-pure-white border border-border-subtle rounded-2xl px-5 md:px-8 py-4 md:py-5 grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-6 items-center">
          {CREDIBILITY_ITEMS.map((item, idx) => (
            <Reveal key={item} delayMs={idx * 90} durationMs={600} y={10}>
              <div className="flex items-center gap-2.5 md:gap-3">
                <span className="w-2 h-2 rounded-full bg-mint-primary shrink-0" aria-hidden="true" />
                <span className="font-body text-label-sm md:text-label-lg text-charcoal font-medium">
                  {item}
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 02 / About SA Service */}
      <section id="about" ref={aboutRef} className="py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-end mb-8 md:mb-10">
          <div className="md:col-span-7">
            <h2 className="font-headline font-medium text-headline-lg text-charcoal max-w-2xl">
              <MaskedLine>{t("Turning Financial Goals")}</MaskedLine>
              <MaskedLine delayMs={120}>{t("Into Possibilities.")}</MaskedLine>
            </h2>
          </div>
          <Reveal delayMs={200} durationMs={650} y={12} className="md:col-span-5 space-y-3">
            <p className="font-body text-body-sm md:text-body-md text-text-secondary">
              {t("Established in 2018 and backed by over 15 years of professional industry experience, SA Services brings together financial intelligence, specialised expertise and personalised solutions under one roof.")}
            </p>
            <p className="font-body text-body-sm md:text-body-md text-text-secondary">
              {t("Our approach combines years of industry knowledge with modern financial solutions, helping individuals and businesses navigate their financial journey with clarity, confidence and trust.")}
            </p>
            <LineStretch delayMs={320} className="h-[2px] w-24 bg-mint-primary" />
          </Reveal>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-stretch">
          <div className="md:col-span-8 relative">
            <ImageReveal delayMs={120} className="h-full">
              <div className="overflow-hidden rounded-lg border border-border-subtle h-full relative">
                <img
                  src="/images/about-workspace.jpg"
                  alt="SA Services corporate consultancy workspace"
                  loading="lazy"
                  style={{
                    transform: `translate3d(0, ${parallaxOffset}px, 0) scale(1.04)`,
                  }}
                  className="w-full h-56 sm:h-64 md:h-[360px] object-cover grayscale contrast-110 block transition-transform duration-150 ease-out"
                />
                <div className="bg-mint-primary text-charcoal px-4 md:px-5 py-2 md:py-2.5 rounded-md font-body text-label-sm uppercase tracking-wider font-semibold absolute bottom-4 left-4 z-10">
                  {t("YOUR FINANCIAL CONSULTANCY PARTNER")}
                </div>
              </div>
            </ImageReveal>
          </div>
          <div className="hidden md:block md:col-span-4">
            <ImageReveal delayMs={260} className="h-full">
              <div className="overflow-hidden rounded-lg border border-border-subtle h-full">
                <img
                  src="/images/advisor-review.jpg"
                  alt="Financial advisor reviewing documentation"
                  loading="lazy"
                  className="w-full h-[360px] object-cover object-top grayscale contrast-110 block"
                />
              </div>
            </ImageReveal>
          </div>
        </div>
      </section>
    </>
  );
}
