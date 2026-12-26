import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { ArrowUp, Pause, Play } from 'lucide-react';
import { FINANCIAL_INSTITUTION_DIRECTORY } from '../data/consultancy';
import { useInViewOnce, usePrefersReducedMotion } from '../hooks/useMotion';
import { BrandMark } from './BrandMark';
import { AnimatedScriptText, LineStretch, Reveal } from './Motion';

const MARQUEE_SPEED_PX_PER_SEC = 52;
const RESUME_DELAY_MS = 850;
const RESUME_RAMP_MS = 650;

function InstitutionLogosTrack({ decorative = false }: { decorative?: boolean }) {
  return (
    <div
      className="flex items-center gap-6 sm:gap-8 md:gap-10 pr-6 sm:pr-8 md:pr-10 shrink-0"
      aria-hidden={decorative || undefined}
    >
      {FINANCIAL_INSTITUTION_DIRECTORY.map((institution) => (
        <div
          key={`${decorative ? 'dup-' : ''}${institution.name}`}
          className="w-[116px] sm:w-[132px] md:w-[144px] h-9 md:h-10 shrink-0 flex items-center justify-center"
        >
          <img
            src={institution.logoPath}
            alt={decorative ? '' : institution.name}
            width={144}
            height={40}
            loading="eager"
            decoding="async"
            draggable={false}
            className="max-h-8 md:max-h-9 max-w-full w-auto h-auto object-contain select-none pointer-events-none"
          />
        </div>
      ))}
    </div>
  );
}

export function BankingPartnersAndFooter() {
  const [paused, setPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [sectionInView, setSectionInView] = useState(true);
  const reducedMotion = usePrefersReducedMotion();

  const marqueeSectionRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const footerInView = useInViewOnce(footerRef, 0.12);

  // Continuous pixel-per-second animation state
  const virtualScrollRef = useRef(0);
  const draggingRef = useRef(false);
  const dragStartXRef = useRef(0);
  const dragStartScrollRef = useRef(0);
  const manualPauseUntilRef = useRef(0);
  const resumeStartTimeRef = useRef(0);

  const currentYear = new Date().getFullYear();

  // Pause animation loop when marquee is offscreen
  useEffect(() => {
    const el = marqueeSectionRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setSectionInView(entry.isIntersecting),
      { rootMargin: '120px 0px' },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Constant pixel-per-second loop with seamless wrap & smooth resume after manual interaction
  useEffect(() => {
    if (paused || reducedMotion || !sectionInView) return;

    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    virtualScrollRef.current = viewport.scrollLeft;
    let lastTime = performance.now();
    let rafId = 0;

    const wrapPosition = (pos: number, halfWidth: number) => {
      if (halfWidth <= 0) return 0;
      const wrapped = pos % halfWidth;
      return wrapped < 0 ? wrapped + halfWidth : wrapped;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const halfWidth = track.scrollWidth / 2;

      if (halfWidth > 0 && !draggingRef.current) {
        if (now < manualPauseUntilRef.current) {
          virtualScrollRef.current = viewport.scrollLeft;
          resumeStartTimeRef.current = 0;
        } else {
          if (resumeStartTimeRef.current === 0) {
            resumeStartTimeRef.current = now;
            virtualScrollRef.current = viewport.scrollLeft;
          }
          const rampProgress = Math.min(1, (now - resumeStartTimeRef.current) / RESUME_RAMP_MS);
          // Smooth ease-out velocity ramp back to steady speed
          const velocityFactor = 1 - Math.pow(1 - rampProgress, 2);

          virtualScrollRef.current = wrapPosition(
            virtualScrollRef.current + MARQUEE_SPEED_PX_PER_SEC * dt * velocityFactor,
            halfWidth,
          );
          viewport.scrollLeft = virtualScrollRef.current;
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, reducedMotion, sectionInView]);

  const handleManualActivity = () => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (viewport && track) {
      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > 0) {
        if (viewport.scrollLeft >= halfWidth) {
          viewport.scrollLeft -= halfWidth;
        } else if (viewport.scrollLeft <= 1) {
          viewport.scrollLeft += halfWidth;
        }
      }
      virtualScrollRef.current = viewport.scrollLeft;
    }
    manualPauseUntilRef.current = performance.now() + RESUME_DELAY_MS;
    resumeStartTimeRef.current = 0;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') {
      handleManualActivity();
      return;
    }
    const viewport = viewportRef.current;
    if (!viewport) return;
    draggingRef.current = true;
    setIsDragging(true);
    dragStartXRef.current = e.clientX;
    dragStartScrollRef.current = viewport.scrollLeft;
    manualPauseUntilRef.current = performance.now() + RESUME_DELAY_MS;
    resumeStartTimeRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;

    const halfWidth = track.scrollWidth / 2;
    const deltaX = dragStartXRef.current - e.clientX;
    let nextScroll = dragStartScrollRef.current + deltaX;
    if (halfWidth > 0) {
      while (nextScroll < 0) {
        nextScroll += halfWidth;
        dragStartScrollRef.current += halfWidth;
      }
      while (nextScroll >= halfWidth) {
        nextScroll -= halfWidth;
        dragStartScrollRef.current -= halfWidth;
      }
    }
    viewport.scrollLeft = nextScroll;
    virtualScrollRef.current = nextScroll;
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    manualPauseUntilRef.current = performance.now() + RESUME_DELAY_MS;
    resumeStartTimeRef.current = 0;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <>
      {/* Financial Institutions Directory Marquee (Pure White Background) */}
      <section
        id="banking-partners"
        ref={marqueeSectionRef}
        className="bg-pure-white text-charcoal py-9 md:py-12 border-t border-border-subtle"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-8 mb-5 md:mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-md-mobile md:text-headline-md text-charcoal">
              Banking &amp; Financial Institutions Directory
            </h2>
            <p className="hidden sm:block font-body text-body-sm text-text-secondary">
              Connecting you with trusted banking and financial institutions for comprehensive
              financial solutions.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 border border-border-subtle hover:border-charcoal px-3.5 py-1.5 rounded-full font-body text-label-sm text-charcoal transition-colors duration-state-change cursor-pointer shrink-0"
          >
            {paused ? (
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </button>
        </div>

        <div className="relative max-w-7xl mx-auto px-5 md:px-8">
          <div
            ref={viewportRef}
            onWheel={() => handleManualActivity()}
            onTouchStart={() => handleManualActivity()}
            onTouchMove={() => handleManualActivity()}
            onScroll={() => {
              if (!draggingRef.current && performance.now() < manualPauseUntilRef.current) {
                handleManualActivity();
              }
            }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            aria-label="Banking and financial institutions logo directory"
            className={`marquee-viewport py-2 select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            <div ref={trackRef} className="marquee-track flex items-center">
              <InstitutionLogosTrack />
              <InstitutionLogosTrack decorative />
            </div>
          </div>
        </div>
      </section>

      {/* Responsive Spacing (16px mobile, 24px tablet, 32px desktop above; 16-24px below) */}
      <div className="bg-off-white pt-4 md:pt-6 lg:pt-8 pb-4 md:pb-6 px-2 md:px-4">
        <footer ref={footerRef} className="bg-[#212121] text-[#FFFFFF] rounded-2xl py-8 md:py-9">
          <div className="max-w-7xl mx-auto px-3 md:px-4 xl:px-8">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-7 md:gap-10 items-start md:items-end pb-6">
              {/* Left Column: SA Service Logo, Subtitle & Short Description */}
              <Reveal active={footerInView} delayMs={60} durationMs={650} y={12} className="md:col-span-7 space-y-2.5">
                <div className="flex items-center gap-3">
                  <BrandMark variant="on-dark" size={34} />
                  <span className="font-headline font-medium text-headline-md text-[#FFFFFF] tracking-tight">
                    SA Services
                  </span>
                </div>
                <p className="font-body text-label-md uppercase tracking-wider text-[#C4C4C4]">
                  ESTABLISHED 2018 · 15+ YEARS OF INDUSTRY EXPERIENCE
                </p>
                <p className="font-body text-body-sm text-[#C4C4C4] max-w-md">
                  Built on over 15 years of professional financial expertise, SA Services brings
                  comprehensive financial solutions under one roof, empowering individuals and
                  businesses with clarity, confidence and trust.
                </p>
              </Reveal>

              {/* Right Column: Statement & Verified Social Accounts */}
              <Reveal active={footerInView} delayMs={180} durationMs={650} y={12} className="md:col-span-5 flex flex-col md:items-end md:text-right gap-4">
                <p className="font-display font-medium text-headline-md text-[#FFFFFF]">
                  Trust. Plan.{' '}
                  <AnimatedScriptText
                    active={footerInView}
                    delayMs={260}
                    durationMs={1150}
                    className="text-[34px] md:text-[42px] text-[#6CE3A3]"
                  >
                    Prosper.
                  </AnimatedScriptText>
                </p>
                <div className="flex items-center gap-2.5" aria-label="Verified social accounts">
                  <a
                    href="https://www.linkedin.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="SA Services on LinkedIn"
                    className="w-9 h-9 rounded-full border border-[#454545] text-[#FFFFFF] hover:text-[#6CE3A3] hover:border-[#6CE3A3] hover:bg-[#383838] hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect width="4" height="12" x="2" y="9" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  </a>
                  <a
                    href="https://www.instagram.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="SA Services on Instagram"
                    className="w-9 h-9 rounded-full border border-[#454545] text-[#FFFFFF] hover:text-[#6CE3A3] hover:border-[#6CE3A3] hover:bg-[#383838] hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </a>
                  <a
                    href="https://x.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="SA Services on X"
                    className="w-9 h-9 rounded-full border border-[#454545] text-[#FFFFFF] hover:text-[#6CE3A3] hover:border-[#6CE3A3] hover:bg-[#383838] hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  >
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 4l16 16" />
                      <path d="M20 4L4 20" />
                    </svg>
                  </a>
                </div>
              </Reveal>
            </div>

            <LineStretch active={footerInView} delayMs={240} durationMs={800} className="h-[1px] w-full bg-[#454545]" />

            {/* Bottom Legal Bar & Back to Top */}
            <Reveal active={footerInView} delayMs={300} durationMs={600} y={8}>
              <div className="pt-4 pr-14 md:pr-16 2xl:pr-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-label-sm text-[#C4C4C4]">
                  <span>© {currentYear} SA Services. All rights reserved.</span>
                  <span aria-hidden="true" className="text-[#454545]">
                    ·
                  </span>
                  <span className="transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#6CE3A3]">
                    Privacy Policy
                  </span>
                  <span aria-hidden="true" className="text-[#454545]">
                    ·
                  </span>
                  <span className="transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#6CE3A3]">
                    Terms &amp; Conditions
                  </span>
                  <span aria-hidden="true" className="text-[#454545]">
                    ·
                  </span>
                  <span className="transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#6CE3A3]">
                    Financial Disclaimer
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  aria-label="Back to top"
                  title="Back to top"
                  className="group w-9 h-9 rounded-full border border-[#454545] text-[#FFFFFF] hover:text-[#6CE3A3] hover:border-[#6CE3A3] hover:bg-[#383838] hover:-translate-y-0.5 inline-flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.96] shrink-0 self-end sm:self-auto cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5" aria-hidden="true" />
                </button>
              </div>
            </Reveal>
          </div>
        </footer>
      </div>
    </>
  );
}
