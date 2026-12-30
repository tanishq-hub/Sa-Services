import { useCopy } from '../hooks/useCopy';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { QuickEnquiryForm } from '../components/QuickEnquiryForm';
import { SERVICES } from '../data/consultancy';

export function ProductFinderPage() {
  const t = useCopy();
  const [objective, setObjective] = useState<'borrowing' | 'protection' | 'wealth' | 'corporate'>(
    'borrowing',
  );
  const [employment, setEmployment] = useState<'salaried' | 'self-employed' | 'business'>(
    'salaried',
  );
  const [borrowingNeed, setBorrowingNeed] = useState<'personal' | 'property' | 'expansion'>(
    'personal',
  );
  const [duration, setDuration] = useState<'short' | 'medium' | 'long'>('medium');

  const recommendations = useMemo(() => {
    const matchedIds: string[] = [];

    if (objective === 'borrowing') {
      if (borrowingNeed === 'property') {
        matchedIds.push(duration === 'long' ? 'home-loans' : 'loan-against-property');
        matchedIds.push('home-loans');
      } else if (borrowingNeed === 'expansion' || employment === 'business') {
        matchedIds.push('business-loans', 'loan-against-property');
      } else {
        matchedIds.push('personal-loans');
      }
    } else if (objective === 'protection') {
      matchedIds.push('insurance-solutions', 'taxation-planning');
    } else if (objective === 'wealth') {
      matchedIds.push('investment-services', 'taxation-planning');
    } else {
      matchedIds.push('corporate-consultancy', 'business-loans');
    }

    const uniqueIds = Array.from(new Set(matchedIds));
    return SERVICES.filter((s) => uniqueIds.includes(s.id));
  }, [objective, employment, borrowingNeed, duration]);

  return (
    <PageShell
      title="Smart Financial Product Finder"
      description="Rule-based questionnaire to match your objectives, employment profile, and horizon to relevant SA Services categories."
      eyebrow="Rule-Based Discovery"
      heading="Smart Financial Product Finder"
      subtitle="Select your primary objective and profile to explore relevant SA Services consultancy segments."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-6">
          <div>
            <p className="font-headline text-title-md text-charcoal mb-3">
              1. Primary Financial Objective
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { id: 'borrowing', label: 'Borrowing / Loan Facility' },
                { id: 'protection', label: 'Life & Health Protection' },
                { id: 'wealth', label: 'Wealth & Tax Planning' },
                { id: 'corporate', label: 'Enterprise / Corporate Debt' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    setObjective(opt.id as 'borrowing' | 'protection' | 'wealth' | 'corporate')
                  }
                  className={`px-4 py-3 rounded-xl border text-left font-body text-body-sm cursor-pointer ${
                    objective === opt.id
                      ? 'border-mint-deep bg-mint-light font-medium text-charcoal'
                      : 'border-border-subtle bg-off-white text-charcoal'
                  }`}
                >
                  {t(opt.label)}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-charcoal font-medium">
                2. Employment / Entity Type
              </span>
              <select
                value={employment}
                onChange={(e) =>
                  setEmployment(e.target.value as 'salaried' | 'self-employed' | 'business')
                }
                className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
              >
                <option value="salaried">{t("Salaried Individual")}</option>
                <option value="self-employed">{t("Self-Employed Professional")}</option>
                <option value="business">{t("Business Owner / Corporate")}</option>
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-charcoal font-medium">
                3. Purpose / Capital Focus
              </span>
              <select
                value={borrowingNeed}
                onChange={(e) =>
                  setBorrowingNeed(e.target.value as 'personal' | 'property' | 'expansion')
                }
                className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
              >
                <option value="personal">Personal / Household Needs</option>
                <option value="property">Home Purchase / Property Collateral</option>
                <option value="expansion">Working Capital / Expansion</option>
              </select>
            </label>
          </div>

          <div>
            <p className="font-body text-label-md text-charcoal font-medium mb-2">
              4. Preferred Duration / Horizon
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'short', label: '1 – 3 Years' },
                { id: 'medium', label: '3 – 7 Years' },
                { id: 'long', label: '7+ Years' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDuration(opt.id as 'short' | 'medium' | 'long')}
                  className={`px-4 py-2 rounded-full font-body text-label-md cursor-pointer ${
                    duration === opt.id
                      ? 'bg-charcoal text-pure-white'
                      : 'bg-off-white border border-border-subtle text-charcoal'
                  }`}
                >
                  {t(opt.label)}
                </button>
              ))}
            </div>
          </div>

          <p className="font-body text-body-sm text-text-secondary bg-off-white border border-border-subtle rounded-lg p-3">
            Disclaimer: Results identify relevant SA Services consultancy categories based on your
            selections and do not constitute regulated investment advice or guaranteed product
            recommendations.
          </p>
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="bg-charcoal text-pure-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-mint-primary">
              <Compass className="w-5 h-5" />
              <span className="font-headline text-label-lg uppercase tracking-wider">
                Relevant Service Segments
              </span>
            </div>
            <div className="space-y-3">
              {recommendations.map((service) => (
                <div
                  key={service.id}
                  className="bg-pure-white/5 border border-pure-white/15 rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-headline text-title-md text-pure-white">
                      {service.number} — {t(service.value)}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-pure-white/75">{t(service.description)}</p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link
                      to={`/services/${service.slug}`}
                      className="font-body text-label-md text-mint-primary hover:underline inline-flex items-center gap-1"
                    >
                      <span>{t("View Service")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`/apply?service=${encodeURIComponent(service.value)}`}
                      className="font-body text-label-md text-pure-white hover:text-mint-primary"
                    >
                      Apply Now →
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Link
            to="/#contact"
            className="block text-center rounded-full bg-mint-primary hover:bg-mint-deep hover:text-pure-white text-charcoal px-6 py-3.5 font-body text-label-lg font-medium transition-colors"
          >
            {t("Speak to a Consultant")}
          </Link>

          <QuickEnquiryForm
            defaultService={recommendations[0]?.value || 'Personal Loans'}
            defaultCustomerType={
              employment === 'salaried'
                ? 'Salaried'
                : employment === 'self-employed'
                  ? 'Self-Employed'
                  : 'Business'
            }
            enquirySource="Financial Service Finder"
            heading="Enquire Based on Your Results"
            subtitle="Submit your contact details to discuss the matched segments above."
          />
        </div>
      </div>
    </PageShell>
  );
}
