import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckSquare, ShieldAlert } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { SERVICES } from '../data/consultancy';

type EmploymentProfile = 'salaried' | 'self-employed' | 'business';

const PROFILE_DOCS: Record<EmploymentProfile, string[]> = {
  salaried: [
    'Recent 3 months salary slips and Form 16 / annual tax summary',
    'Last 6 months primary salary bank account statements',
    'Current employment verification / corporate ID copy (for lender verification)',
  ],
  'self-employed': [
    'Last 2–3 years Income Tax Returns with computation of income',
    'Last 6–12 months primary operating bank account statements',
    'Professional qualification / practice registration certificate',
  ],
  business: [
    'Business registration, GST registration, or incorporation documents',
    'Audited / CA-certified financial statements and GST return summaries',
    'Last 12 months business current account statements',
  ],
};

export function DocumentChecklistPage() {
  const [searchParams] = useSearchParams();
  const initialSlug = searchParams.get('service') ?? SERVICES[0].slug;
  const matched = SERVICES.find((s) => s.slug === initialSlug) ?? SERVICES[0];

  const [serviceSlug, setServiceSlug] = useState(matched.slug);
  const [profile, setProfile] = useState<EmploymentProfile>('salaried');

  const selectedService = useMemo(
    () => SERVICES.find((s) => s.slug === serviceSlug) ?? SERVICES[0],
    [serviceSlug],
  );

  const combinedDocs = useMemo(
    () => [...selectedService.documents, ...PROFILE_DOCS[profile]],
    [selectedService, profile],
  );

  return (
    <PageShell
      title="Document Checklist"
      description="View general documentation requirements by financial service and employment profile before applying."
      eyebrow="Preparation Guide"
      heading="Document Checklist"
      subtitle="Review typical documentation expectations for your selected service and employment profile."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-body text-label-md text-charcoal font-medium">
              Select Financial Service
            </span>
            <select
              value={serviceSlug}
              onChange={(e) => setServiceSlug(e.target.value)}
              className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
            >
              {SERVICES.map((s) => (
                <option key={s.id} value={s.slug}>
                  {s.number} — {s.value}
                </option>
              ))}
            </select>
          </label>

          <div>
            <span className="block font-body text-label-md text-charcoal font-medium mb-2">
              Employment / Applicant Type
            </span>
            <div className="space-y-2">
              {[
                { id: 'salaried', label: 'Salaried Individual' },
                { id: 'self-employed', label: 'Self-Employed Professional' },
                { id: 'business', label: 'Business Entity / MSME' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setProfile(opt.id as EmploymentProfile)}
                  className={`w-full px-4 py-2.5 rounded-xl border text-left font-body text-body-sm cursor-pointer ${
                    profile === opt.id
                      ? 'border-mint-deep bg-mint-light font-medium text-charcoal'
                      : 'border-border-subtle bg-off-white text-charcoal'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-mint-light/70 border border-mint-deep/25 p-4 flex gap-3 items-start">
            <ShieldAlert className="w-5 h-5 text-mint-deep shrink-0 mt-0.5" aria-hidden="true" />
            <p className="font-body text-body-sm text-charcoal">
              <strong>Security Notice:</strong> SA Services never collects Aadhaar numbers, PAN
              numbers, net-banking credentials, or OTPs on public website forms.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-6">
          <div>
            <span className="font-headline text-label-md text-mint-deep uppercase tracking-wider">
              {selectedService.value}
            </span>
            <h2 className="font-headline text-headline-md text-charcoal mt-1">
              General Document Checklist ({profile.replace('-', ' ')})
            </h2>
          </div>

          <ul className="space-y-3">
            {combinedDocs.map((doc) => (
              <li
                key={doc}
                className="flex items-start gap-3 p-3.5 rounded-xl bg-off-white border border-border-subtle"
              >
                <CheckSquare className="w-5 h-5 text-mint-deep shrink-0 mt-0.5" aria-hidden="true" />
                <span className="font-body text-body-md text-charcoal">{doc}</span>
              </li>
            ))}
          </ul>

          <p className="font-body text-body-sm text-text-secondary">
            Note: Actual documentation requirements depend on the participating lender, property or
            business structure, and individual assessment criteria.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to={`/apply?service=${encodeURIComponent(selectedService.value)}`}
              className="rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg"
            >
              Proceed to Application
            </Link>
            <Link
              to={`/services/${selectedService.slug}`}
              className="rounded-full border border-charcoal text-charcoal hover:bg-mint-light px-6 py-3 font-body text-label-lg"
            >
              View Service Overview
            </Link>
          </div>
        </div>
      </div>
    </PageShell>
  );
}
