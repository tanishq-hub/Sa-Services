import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageShell } from '../components/PageShell';
import { FINANCIAL_INSTITUTION_DIRECTORY, VERIFIED_BANKING_PARTNERS } from '../data/consultancy';
import { formatINR } from '../utils/finance';

export function CompareLendersPage() {
  const [loanAmount, setLoanAmount] = useState(2500000);
  const [tenureYears, setTenureYears] = useState(15);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredDirectory = FINANCIAL_INSTITUTION_DIRECTORY.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  return (
    <PageShell
      title="Banking & Lender Comparison"
      description="Explore SA Services partner banks and our verified banking & financial institution directory without simulated or invented interest rates."
      eyebrow="Institution Directory"
      heading="Bank Loan Comparison"
      subtitle="Specify your indicative borrowing requirements and request verified institutional terms during consultation."
    >
      {/* Indicative Requirement Parameters */}
      <div className="bg-pure-white border border-border-subtle rounded-2xl p-5 md:p-6 mb-8 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        <label className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-text-secondary">
            Indicative Loan Amount (₹)
          </span>
          <input
            type="number"
            min={50000}
            step={50000}
            value={loanAmount}
            onChange={(e) => setLoanAmount(Math.max(50000, Number(e.target.value) || 50000))}
            className="rounded-lg border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-text-secondary">
            Preferred Tenure (Years)
          </span>
          <input
            type="number"
            min={1}
            max={30}
            value={tenureYears}
            onChange={(e) =>
              setTenureYears(Math.max(1, Math.min(30, Number(e.target.value) || 1)))
            }
            className="rounded-lg border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-text-secondary">Filter Institutions</span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search banks or NBFCs..."
            className="rounded-lg border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md"
          />
        </label>
      </div>

      <div className="space-y-8">
        <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-2">
          <h2 className="font-headline text-title-lg text-charcoal">
            Verified Banking &amp; Financial Institution Quotes
          </h2>
          <p className="font-body text-body-sm text-text-secondary">
            Rather than displaying synthetic or outdated interest rates, our consultancy confirms live
            institutional terms, processing fees, and eligibility directly for{' '}
            <strong className="text-charcoal">{formatINR(loanAmount)}</strong> over{' '}
            <strong className="text-charcoal">{tenureYears} years</strong>.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {VERIFIED_BANKING_PARTNERS.map((bank) => (
            <div
              key={bank.code}
              className="bg-pure-white border border-border-subtle rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <span className="inline-block rounded-full bg-mint-light text-mint-deep px-3 py-0.5 font-body text-label-sm mb-2">
                  Banking Partner
                </span>
                <h3 className="font-headline text-title-lg text-charcoal">{bank.name}</h3>
                <p className="font-body text-body-sm text-text-secondary mt-1">
                  Interest rates, processing fees, and tenure terms are verified against current
                  institutional circulars during consultation.
                </p>
              </div>
              <div className="flex gap-2.5 pt-2">
                <Link
                  to={`/apply?source=${encodeURIComponent('Loan Services Page')}`}
                  className="rounded-full bg-charcoal text-pure-white px-4 py-2 font-body text-label-md"
                >
                  Request Quote
                </Link>
                <Link
                  to="/tools"
                  className="rounded-full border border-border-subtle text-charcoal hover:border-charcoal px-4 py-2 font-body text-label-md"
                >
                  Estimate EMI
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-headline text-title-lg text-charcoal">
                Active Banking &amp; Financial Institutions Directory
              </h2>
              <p className="font-body text-body-sm text-text-secondary">
                Reference directory of active Indian banks, housing finance companies, and NBFCs.
              </p>
            </div>
            <Link
              to="/tools"
              className="font-body text-label-md text-mint-deep hover:underline"
            >
              Calculate Indicative EMI →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {filteredDirectory.map((inst) => (
              <div
                key={inst.name}
                className="border border-border-subtle rounded-xl bg-pure-white p-3 flex flex-col items-center justify-center gap-2 text-center"
              >
                <img
                  src={inst.logoPath}
                  alt={inst.name}
                  loading="lazy"
                  className="h-8 w-auto max-w-full object-contain"
                />
                <span className="font-body text-[11px] text-text-secondary">{inst.name}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
