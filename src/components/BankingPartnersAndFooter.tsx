import { useRef, useState } from 'react';
import { ArrowUp, Pause, Play } from 'lucide-react';
import { useInViewOnce } from '../hooks/useMotion';
import { BrandMark } from './BrandMark';
import { AnimatedScriptText, LineStretch, Reveal } from './Motion';

function BankLogosGroup({ decorative = false }: { decorative?: boolean }) {
  return (
    <div
      className="flex items-center gap-10 md:gap-14 shrink-0"
      aria-hidden={decorative || undefined}
    >
      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 150 32"
        aria-label={decorative ? undefined : 'HDFC Bank'}
      >
        <rect x="0" y="4" width="24" height="24" fill="#004C8F" />
        <rect x="6" y="10" width="12" height="12" fill="#FFFFFF" />
        <rect x="9" y="13" width="6" height="6" fill="#ED232A" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#004C8F"
        >
          HDFC BANK
        </text>
      </svg>

      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 145 32"
        aria-label={decorative ? undefined : 'ICICI Bank'}
      >
        <circle cx="14" cy="16" r="12" fill="#F37E20" />
        <path d="M10 11H18V21H10Z" fill="#9E1B32" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#9E1B32"
        >
          ICICI Bank
        </text>
      </svg>

      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 120 32"
        aria-label={decorative ? undefined : 'SBI'}
      >
        <circle cx="14" cy="16" r="12" fill="#00A9E0" />
        <circle cx="14" cy="16" r="4" fill="#FFFFFF" />
        <rect x="12.5" y="18" width="3" height="10" fill="#FFFFFF" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="16"
          fontWeight="600"
          fill="#280071"
        >
          SBI
        </text>
      </svg>

      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 145 32"
        aria-label={decorative ? undefined : 'Axis Bank'}
      >
        <path d="M14 4L26 26H20L14 14L8 26H2L14 4Z" fill="#97144D" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#97144D"
        >
          AXIS BANK
        </text>
      </svg>

      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 145 32"
        aria-label={decorative ? undefined : 'Kotak Bank'}
      >
        <circle cx="14" cy="16" r="12" fill="#ED1C24" />
        <circle cx="14" cy="16" r="5" fill="#FFFFFF" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#003366"
        >
          Kotak Bank
        </text>
      </svg>

      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 145 32"
        aria-label={decorative ? undefined : 'IndusInd Bank'}
      >
        <rect x="2" y="8" width="24" height="16" rx="2" fill="#98272A" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#98272A"
        >
          IndusInd Bank
        </text>
      </svg>

      <svg
        className="h-6 md:h-7 w-auto"
        viewBox="0 0 140 32"
        aria-label={decorative ? undefined : 'Yes Bank'}
      >
        <rect x="2" y="6" width="24" height="20" rx="4" fill="#00529C" />
        <path d="M8 12L14 19L20 12" stroke="#FFFFFF" strokeWidth="2.2" fill="none" />
        <text
          x="34"
          y="22"
          fontFamily="Inter, sans-serif"
          fontSize="15"
          fontWeight="600"
          fill="#00529C"
        >
          YES BANK
        </text>
      </svg>
    </div>
  );
}

export function BankingPartnersAndFooter() {
  const [paused, setPaused] = useState(false);
  const footerRef = useRef<HTMLElement | null>(null);
  const footerInView = useInViewOnce(footerRef, 0.12);
  const currentYear = new Date().getFullYear();

  return (
    <>
      {/* Banking Partners Marquee (Pure White Background) */}
      <section
        id="banking-partners"
        className="bg-pure-white text-charcoal py-9 md:py-12 border-t border-border-subtle"
      >
        <div className="max-w-7xl mx-auto px-5 md:px-8 mb-5 md:mb-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-md-mobile md:text-headline-md text-charcoal">
              Our Banking Partners
            </h2>
            <p className="hidden sm:block font-body text-body-sm text-text-secondary">
              Collaborating with trusted banking and financial institutions.
            </p>
          </div>
          <button
            type="button"
            aria-pressed={paused}
            onClick={() => setPaused((prev) => !prev)}
            className="inline-flex items-center gap-1.5 border border-border-subtle hover:border-charcoal px-3.5 py-1.5 rounded-full font-body text-label-sm text-charcoal transition-colors duration-state-change cursor-pointer"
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
          <div className="pointer-events-none absolute left-5 md:left-8 top-0 bottom-0 w-10 md:w-16 z-10 bg-gradient-to-r from-pure-white to-transparent" />
          <div className="pointer-events-none absolute right-5 md:right-8 top-0 bottom-0 w-10 md:w-16 z-10 bg-gradient-to-l from-pure-white to-transparent" />
          <div className="marquee-viewport py-2">
            <div
              className={`marquee-track flex items-center gap-10 md:gap-14 ${
                paused ? 'is-paused' : ''
              }`}
            >
              <BankLogosGroup />
              <BankLogosGroup decorative />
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
                    SA Service
                  </span>
                </div>
                <p className="font-body text-label-md uppercase tracking-wider text-[#C4C4C4]">
                  ESTABLISHED 2018 · 15+ YEARS OF INDUSTRY EXPERIENCE
                </p>
                <p className="font-body text-body-sm text-[#C4C4C4] max-w-md">
                  Built on over 15 years of professional financial expertise, SA Service brings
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
                    aria-label="SA Service on LinkedIn"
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
                    aria-label="SA Service on Instagram"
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
                    aria-label="SA Service on X"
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
                  <span>© {currentYear} SA Service. All rights reserved.</span>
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
