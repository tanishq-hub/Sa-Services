import { useCopy } from '../hooks/useCopy';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Calculator, CheckCircle2, FileText } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { QuickEnquiryForm } from '../components/QuickEnquiryForm';
import { SERVICES } from '../data/consultancy';
import { getServiceCategoryAndSource } from '../utils/enquiryClient';

export function ServiceDetailPage() {
  const t = useCopy();
  const { slug } = useParams<{ slug: string }>();
  const service = SERVICES.find((s) => s.slug === slug) ?? SERVICES[0];
  const { source } = getServiceCategoryAndSource(service.slug);

  return (
    <PageShell
      title={service.value}
      description={service.description}
      eyebrow={`Service ${service.number}`}
      heading={service.value}
      subtitle={service.description}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 space-y-8">
          <section className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-3">
            <h2 className="font-headline text-headline-md text-charcoal">{t("Service Overview")}</h2>
            <p className="font-body text-body-md text-text-secondary">{service.overview}</p>
          </section>

          <section className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-4">
            <h2 className="font-headline text-headline-md text-charcoal">
              {t("General Eligibility Criteria")}
            </h2>
            <ul className="space-y-2.5">
              {service.eligibility.map((item) => (
                <li key={item} className="flex items-start gap-2.5 font-body text-body-md text-text-secondary">
                  <CheckCircle2 className="w-5 h-5 text-mint-deep shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-headline text-headline-md text-charcoal">
                {t("Typical Documentation")}
              </h2>
              <Link
                to={`/documents?service=${service.slug}`}
                className="font-body text-label-md text-mint-deep hover:underline inline-flex items-center gap-1"
              >
                <FileText className="w-4 h-4" />
                <span>{t("Full Document Checklist")}</span>
              </Link>
            </div>
            <ul className="space-y-2.5">
              {service.documents.map((doc) => (
                <li key={doc} className="font-body text-body-md text-text-secondary flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-mint-primary mt-2 shrink-0" />
                  <span>{doc}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-4">
            <h2 className="font-headline text-headline-md text-charcoal">
              {t("Frequently Asked Questions")}
            </h2>
            <div className="divide-y divide-border-subtle">
              {service.faqs.map((faq) => (
                <div key={faq.question} className="py-4 first:pt-0 last:pb-0">
                  <h3 className="font-headline text-title-md text-charcoal">{faq.question}</h3>
                  <p className="font-body text-body-sm text-text-secondary mt-1">{faq.answer}</p>
                </div>
              ))}
            </div>
          </section>

          <QuickEnquiryForm
            defaultService={service.value}
            enquirySource={source}
            heading={`Enquire About ${t(service.label)}`}
            subtitle="Submit your requirement directly and our team will assist you with personalised guidance."
          />
        </div>

        <aside className="lg:col-span-4 space-y-5">
          <div className="bg-charcoal text-pure-white rounded-2xl p-6 space-y-4">
            <h3 className="font-headline text-title-lg text-mint-primary">
              Ready to Explore {t(service.label)}?
            </h3>
            <p className="font-body text-body-sm text-pure-white/80">
              Estimate your numbers first or submit an application request with an SA Services
              consultant.
            </p>
            <div className="space-y-2.5 pt-1">
              <Link
                to={`/apply?service=${encodeURIComponent(service.value)}&source=${encodeURIComponent(source)}`}
                className="w-full rounded-full bg-mint-primary hover:bg-mint-deep hover:text-pure-white text-charcoal px-5 py-3 font-body text-label-lg font-medium inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{t("Enquire / Apply Now")}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={`/tools?calc=${service.calculatorId}`}
                className="w-full rounded-full border border-pure-white/30 hover:border-mint-primary text-pure-white px-5 py-3 font-body text-label-lg inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Calculator className="w-4 h-4 text-mint-primary" />
                <span>{t(service.calculatorLabel)}</span>
              </Link>
            </div>
          </div>

          <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-3">
            <h3 className="font-headline text-title-md text-charcoal">{t("Other Services")}</h3>
            <div className="space-y-1.5">
              {SERVICES.filter((s) => s.slug !== service.slug).map((other) => (
                <Link
                  key={other.id}
                  to={`/services/${other.slug}`}
                  className="flex items-center justify-between py-1.5 font-body text-body-sm text-text-secondary hover:text-mint-deep"
                >
                  <span>{other.value}</span>
                  <span className="font-headline text-label-sm">{other.number}</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}
