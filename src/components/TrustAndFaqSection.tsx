import { useCopy } from '../hooks/useCopy';
import { useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { FAQ_ITEMS, WHY_CHOOSE_ITEMS } from '../data/consultancy';
import { useInViewOnce } from '../hooks/useMotion';
import { AnimatedScriptText, LineStretch, MaskedLine, Reveal } from './Motion';

export function StatementBanner() {
  const t = useCopy();
  const bannerRef = useRef<HTMLElement | null>(null);
  const inView = useInViewOnce(bannerRef, 0.25);

  return (
    <section ref={bannerRef} className="py-6 md:py-8 text-center">
      <Reveal active={inView} durationMs={750} y={12}>
        <p className="font-display font-medium text-display-xl text-charcoal">
          {t("Trust")} <span className="text-mint-deep mx-1.5 md:mx-3">·</span> {t("Plan")}{' '}
          <span className="text-mint-deep mx-1.5 md:mx-3">·</span>{' '}
          <AnimatedScriptText
            active={inView}
            delayMs={220}
            durationMs={1150}
            className="text-section-script text-script-green"
          >
            {t("Prosper.")}
          </AnimatedScriptText>
        </p>
      </Reveal>
    </section>
  );
}

export function TrustAndFaqSection() {
  const t = useCopy();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const whyRef = useRef<HTMLElement | null>(null);
  const faqRef = useRef<HTMLElement | null>(null);
  const whyInView = useInViewOnce(whyRef, 0.16);
  const faqInView = useInViewOnce(faqRef, 0.16);

  return (
    <>
      {/* 20 / Why Choose SA Service */}
      <section ref={whyRef} className="py-12 md:py-16 border-b border-border-subtle">
        <h2 className="font-headline font-medium text-headline-lg text-charcoal mb-8 md:mb-10">
          <MaskedLine active={whyInView}>{t("Why Choose SA Services")}</MaskedLine>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-6">
          {WHY_CHOOSE_ITEMS.map((item, idx) => (
            <Reveal key={item.number} active={whyInView} delayMs={100 + idx * 80} durationMs={600} y={10}>
              <div className="pb-5 flex gap-4">
                <span className="font-body text-label-lg text-mint-deep font-semibold tabular-nums pt-0.5">
                  {item.number}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-headline font-medium text-title-lg text-charcoal">
                    {t(item.title)}
                  </h3>
                  <p className="font-body text-body-sm text-text-secondary mt-1 mb-4">
                    {t(item.description)}
                  </p>
                  <LineStretch
                    active={whyInView}
                    delayMs={200 + idx * 80}
                    durationMs={700}
                    className="h-[1px] w-full bg-border-subtle"
                  />
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* 21 / Frequently Asked Questions */}
      <section
        ref={faqRef}
        className="py-12 md:py-16 border-b border-border-subtle grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10"
      >
        <div className="md:col-span-4">
          <h2 className="font-headline font-medium text-headline-lg text-charcoal">
            <MaskedLine active={faqInView}>{t("Frequently Asked Questions")}</MaskedLine>
          </h2>
          <Reveal active={faqInView} delayMs={140} durationMs={600} y={10}>
            <p className="font-body text-body-md text-text-secondary mt-2">
              {t("Clear answers regarding our consultancy process, calculators, and application tracking.")}
            </p>
          </Reveal>
        </div>

        <div className="md:col-span-8 divide-y divide-border-subtle border-t border-b border-border-subtle">
          {FAQ_ITEMS.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <Reveal key={t(faq.question)} active={faqInView} delayMs={100 + idx * 70} durationMs={550} y={8}>
                <div className="py-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between text-left gap-4 cursor-pointer"
                  >
                    <span
                      className={`font-headline font-medium text-title-md md:text-title-lg transition-colors duration-state-change ${
                        isOpen ? 'text-mint-deep' : 'text-charcoal hover:text-mint-deep'
                      }`}
                    >
                      {t(faq.question)}
                    </span>
                    <Plus
                      className={`w-5 h-5 shrink-0 transition-transform duration-300 sa-ease ${
                        isOpen ? 'rotate-45 text-mint-deep' : 'rotate-0 text-charcoal'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 sa-ease ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="pt-3 font-body text-body-md text-text-secondary">
                        {t(faq.answer)}
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>
    </>
  );
}
