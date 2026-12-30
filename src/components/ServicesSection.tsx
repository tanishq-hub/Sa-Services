import { useCopy } from '../hooks/useCopy';
import { openAssistant } from '../utils/assistant';
import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Calculator, CheckCircle2, FileText, Wallet, Building2, House, Landmark, ShieldCheck, TrendingUp, ReceiptText, BriefcaseBusiness } from 'lucide-react';
import { SERVICES, type ServiceItem } from '../data/consultancy';
import { useInViewOnce } from '../hooks/useMotion';
import { AnimatedScriptText, ImageReveal, LineStretch, MaskedLine, Reveal } from './Motion';

const serviceIcons = [Wallet, Building2, House, Landmark, ShieldCheck, TrendingUp, ReceiptText, BriefcaseBusiness];

interface ServicesSectionProps {
  selectedService: ServiceItem | null;
  onSelectService: (service: ServiceItem) => void;
}

export function ServicesSection({ selectedService, onSelectService }: ServicesSectionProps) {
  const t = useCopy();
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewOnce(sectionRef, 0.16);

  return (
    <section
      id="services"
      ref={sectionRef}
      className="bg-pure-white border border-border-subtle rounded-2xl p-5 sm:p-7 md:p-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 md:gap-8 mb-6 md:mb-8">
        <div>
          <h2 className="font-headline font-medium text-headline-lg text-charcoal">
            <MaskedLine active={inView}>
              {t("Our")}{' '}
              <AnimatedScriptText
                active={inView}
                delayMs={240}
                durationMs={1100}
                className="text-section-script text-script-green"
              >
                {t("Services")}
              </AnimatedScriptText>
            </MaskedLine>
          </h2>
        </div>
        <Reveal active={inView} delayMs={140} durationMs={650} y={10}>
          <p className="font-body text-body-sm md:text-body-md text-text-secondary max-w-md">
            {t("Comprehensive consultancy across eight core financial segments, tailored to individual and enterprise requirements.")}
          </p>
        </Reveal>
      </div>

      <LineStretch active={inView} delayMs={180} className="h-[1px] w-full bg-border-subtle mb-6 md:mb-8" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8 items-start">
        {/* 2 Columns x 4 Rows Compact Outlined Containers */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
          {SERVICES.map((service, index) => {
            const Icon = serviceIcons[index] ?? BriefcaseBusiness;
            const isSelected = selectedService?.id === service.id;
            const rowDelay = Math.floor(index / 2) * 110 + (index % 2) * 60;
            return (
              <Reveal key={service.id} active={inView} delayMs={180 + rowDelay} durationMs={600} y={12}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectService(service);
                    if (matchMedia('(max-width:1023px)').matches) {
                      requestAnimationFrame(() => document.getElementById('service-selection')?.focus());
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`sa-service w-full group border px-3 sm:px-4 py-3.5 md:py-4 flex items-center justify-between gap-3 text-left transition-all duration-state-change cursor-pointer ${
                    isSelected
                      ? 'border-mint-deep bg-mint-light/70'
                      : 'border-border-subtle hover:border-mint-primary bg-off-white/60 hover:bg-mint-light/35'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="sa-symbol"><Icon size={22} aria-hidden/></span>
                    <span className="font-headline font-medium text-service-title text-charcoal">
                      {t(service.label)}
                    </span>
                  </span>
                  <ArrowUpRight
                    className={`w-4 h-4 shrink-0 transition-transform duration-200 sa-ease ${
                      isSelected
                        ? 'text-mint-deep translate-x-0.5 -translate-y-0.5'
                        : 'text-text-secondary group-hover:text-mint-deep group-hover:translate-x-1 group-hover:-translate-y-1'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </Reveal>
            );
          })}
        </div>

        {/* Editorial Photo + Expandable Service Detail Panel + Charcoal CTA */}
        <div className="lg:col-span-4 space-y-4">
          <ImageReveal active={inView} delayMs={260} className="hidden sm:block">
            <div className="overflow-hidden rounded-lg border border-border-subtle">
              <img
                src="/images/services-advisory.jpg"
                alt="SA Services advisory environment"
                loading="lazy"
                className="w-full h-44 object-cover grayscale contrast-110 hover:scale-[1.03] transition-transform duration-500 sa-ease block"
              />
            </div>
          </ImageReveal>

          {selectedService && (
            <div id="service-selection" tabIndex={-1} aria-live="polite" key={selectedService.id} className="sa-msg-enter bg-off-white border border-border-subtle rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-headline font-medium text-title-md text-charcoal">
                  {t(selectedService.value)}
                </span>
                <Link
                  to={`/services/${selectedService.slug}`}
                  className="font-body text-label-md text-mint-deep hover:underline shrink-0"
                >
                  {t("Full Details →")}
                </Link>
              </div>
              <p className="font-body text-body-sm text-text-secondary">
                {t(selectedService.description)}
              </p>
              <div className="pt-2 border-t border-border-subtle flex flex-wrap gap-2">
                <Link
                  to={`/tools?calc=${selectedService.calculatorId}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-pure-white border border-border-subtle hover:border-mint-deep px-3 py-1 font-body text-label-sm text-charcoal transition-colors duration-state-change"
                >
                  <Calculator className="w-3.5 h-3.5 text-mint-deep" aria-hidden="true" />
                  <span>{selectedService.calculatorLabel}</span>
                </Link>
                <Link
                  to={`/documents?service=${selectedService.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-pure-white border border-border-subtle hover:border-mint-deep px-3 py-1 font-body text-label-sm text-charcoal transition-colors duration-state-change"
                >
                  <FileText className="w-3.5 h-3.5 text-mint-deep" aria-hidden="true" />
                  <span>{t("Documents")}</span>
                </Link>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-1.5 rounded-full bg-charcoal hover:bg-charcoal/90 text-pure-white px-3 py-1 font-body text-label-sm transition-colors duration-state-change"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-mint-primary" aria-hidden="true" />
                  <span>{t("Enquire Now")}</span>
                </a>
              </div>
            </div>
          )}

          <Reveal active={inView} delayMs={360} durationMs={650} y={12}>
            <button
              type="button"
              onClick={() => openAssistant('consultation', selectedService?.value)}
              className="group block w-full text-left cursor-pointer bg-charcoal hover:bg-charcoal/90 text-pure-white rounded-xl p-4 md:p-5 transition-colors duration-state-change"
            >
              <span className="font-headline font-medium text-title-md text-mint-primary block mb-1">
                {t("Need financial guidance?")}
              </span>
              <span className="font-body text-body-sm flex items-center justify-between text-pure-white">
                <span>{t("Speak to our consultant.")}</span>
                <ArrowRight
                  className="w-4 h-4 text-mint-primary transition-transform duration-200 sa-ease group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
