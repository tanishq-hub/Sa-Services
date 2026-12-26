import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, Scale } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { VERIFIED_BANKING_PARTNERS } from '../data/consultancy';
import { calculateLoanBreakdown, formatINR } from '../utils/finance';

export interface LenderOfferRecord {
  _id: string;
  bankName: string;
  bankCode: string;
  category: string;
  interestRate: number;
  processingFee: string;
  minAmount: number;
  maxAmount: number;
  minTenure: number;
  maxTenure: number;
  prepaymentConditions: string;
  generalEligibility: string;
  lastUpdated: string;
}

export function CompareLendersPage() {
  const [offers, setOffers] = useState<LenderOfferRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiUnavailable, setApiUnavailable] = useState(false);

  const [categoryFilter, setCategoryFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'rate' | 'updated'>('rate');
  const [loanAmount, setLoanAmount] = useState(2500000);
  const [tenureYears, setTenureYears] = useState(15);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/lenders')
      .then(async (res) => {
        if (!res.ok) throw new Error('Backend unavailable');
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        setOffers(Array.isArray(data.lenders) ? data.lenders : []);
      })
      .catch(() => {
        if (active) setApiUnavailable(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(offers.map((o) => o.category));
    return ['All', ...Array.from(set)];
  }, [offers]);

  const filteredOffers = useMemo(() => {
    const list =
      categoryFilter === 'All'
        ? offers
        : offers.filter((o) => o.category === categoryFilter);
    return [...list].sort((a, b) => {
      if (sortBy === 'rate') return a.interestRate - b.interestRate;
      return new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime();
    });
  }, [offers, categoryFilter, sortBy]);

  const selectedSideBySide = useMemo(
    () => offers.filter((o) => compareIds.includes(o._id)).slice(0, 2),
    [offers, compareIds],
  );

  function toggleCompare(id: string) {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  return (
    <PageShell
      title="Bank Loan Comparison"
      description="Compare verified lender offers managed in the SA Services database, or review our banking and financial institution directory."
      eyebrow="Verified Lender Comparison"
      heading="Bank Loan Comparison"
      subtitle="Compare verified lender terms side-by-side based on your borrowing amount and preferred tenure."
    >
      {/* Controls */}
      <div className="bg-pure-white border border-border-subtle rounded-2xl p-5 md:p-6 mb-8 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <label className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-text-secondary">
            Comparison Loan Amount (₹)
          </span>
          <input
            type="number"
            min={100000}
            step={100000}
            value={loanAmount}
            onChange={(e) => setLoanAmount(Math.max(100000, Number(e.target.value) || 100000))}
            className="rounded-lg border border-border-subtle bg-off-white px-3.5 py-2 font-body text-body-sm tabular-nums"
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
            className="rounded-lg border border-border-subtle bg-off-white px-3.5 py-2 font-body text-body-sm tabular-nums"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-text-secondary">Loan Category</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border border-border-subtle bg-off-white px-3.5 py-2 font-body text-body-sm"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => setSortBy((prev) => (prev === 'rate' ? 'updated' : 'rate'))}
          className="h-[38px] rounded-lg border border-border-subtle hover:border-mint-deep bg-off-white px-4 font-body text-label-md text-charcoal inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <ArrowUpDown className="w-4 h-4 text-mint-deep" />
          <span>Sort: {sortBy === 'rate' ? 'Lowest Rate' : 'Recently Updated'}</span>
        </button>
      </div>

      {/* Side-by-Side Selected Comparison */}
      {selectedSideBySide.length === 2 && (
        <div className="mb-8 bg-charcoal text-pure-white rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-mint-primary">
              <Scale className="w-5 h-5" />
              <h2 className="font-headline text-title-lg">Side-by-Side Comparison</h2>
            </div>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="font-body text-label-sm text-pure-white/75 hover:text-mint-primary cursor-pointer"
            >
              Clear Selection
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {selectedSideBySide.map((offer) => {
              const calc = calculateLoanBreakdown(loanAmount, offer.interestRate, tenureYears);
              return (
                <div
                  key={offer._id}
                  className="bg-pure-white/5 border border-pure-white/15 rounded-xl p-5 space-y-2 font-body text-body-sm"
                >
                  <div className="flex justify-between items-baseline">
                    <h3 className="font-headline text-title-md text-mint-primary">
                      {offer.bankName}
                    </h3>
                    <span className="text-pure-white/70">{offer.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-pure-white/75">Verified Interest Rate</span>
                    <span className="font-semibold">{offer.interestRate}% p.a.</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-pure-white/75">Processing Fee</span>
                    <span>{offer.processingFee}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-pure-white/75">Estimated Monthly EMI</span>
                    <span className="text-mint-primary font-semibold tabular-nums">
                      {formatINR(calc.monthlyEmi)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-pure-white/75">Estimated Total Repayment</span>
                    <span className="tabular-nums">{formatINR(calc.totalRepayment)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Database Lender Offers OR Verified Banking Partner Directory (Zero Invented Rates) */}
      {loading ? (
        <div className="bg-pure-white border border-border-subtle rounded-2xl p-8 text-center font-body text-body-md text-text-secondary">
          Loading verified lender offers...
        </div>
      ) : filteredOffers.length > 0 ? (
        <div className="space-y-4">
          {filteredOffers.map((offer) => {
            const calc = calculateLoanBreakdown(loanAmount, offer.interestRate, tenureYears);
            const isSelected = compareIds.includes(offer._id);
            return (
              <div
                key={offer._id}
                className={`bg-pure-white border rounded-2xl p-5 md:p-6 transition-colors ${
                  isSelected ? 'border-mint-deep' : 'border-border-subtle'
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
                  <div className="lg:col-span-3">
                    <span className="inline-block rounded-full bg-mint-light text-mint-deep px-3 py-0.5 font-body text-label-sm mb-1.5">
                      {offer.category}
                    </span>
                    <h3 className="font-headline text-title-lg text-charcoal">{offer.bankName}</h3>
                    <p className="font-body text-body-sm text-text-secondary mt-0.5">
                      Updated: {new Date(offer.lastUpdated).toLocaleDateString('en-IN')}
                    </p>
                  </div>

                  <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-4 gap-4 font-body text-body-sm">
                    <div>
                      <span className="block text-text-secondary text-label-sm">Interest Rate</span>
                      <span className="font-headline text-title-md text-charcoal tabular-nums">
                        {offer.interestRate}% p.a.
                      </span>
                    </div>
                    <div>
                      <span className="block text-text-secondary text-label-sm">Processing Fee</span>
                      <span className="font-medium text-charcoal">{offer.processingFee}</span>
                    </div>
                    <div>
                      <span className="block text-text-secondary text-label-sm">Est. EMI</span>
                      <span className="font-headline text-title-md text-mint-deep tabular-nums">
                        {formatINR(calc.monthlyEmi)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-text-secondary text-label-sm">
                        Total Repayment
                      </span>
                      <span className="font-medium text-charcoal tabular-nums">
                        {formatINR(calc.totalRepayment)}
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-3 flex flex-wrap lg:justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => toggleCompare(offer._id)}
                      className={`rounded-full px-4 py-2 font-body text-label-md border cursor-pointer ${
                        isSelected
                          ? 'border-mint-deep bg-mint-light text-mint-deep'
                          : 'border-border-subtle text-charcoal hover:border-charcoal'
                      }`}
                    >
                      {isSelected ? 'Selected' : 'Compare'}
                    </button>
                    <Link
                      to={`/apply?service=${encodeURIComponent(offer.category)}`}
                      className="rounded-full bg-charcoal text-pure-white px-5 py-2 font-body text-label-md"
                    >
                      Apply
                    </Link>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border-subtle grid grid-cols-1 md:grid-cols-3 gap-3 font-body text-body-sm text-text-secondary">
                  <p>
                    <strong className="text-charcoal">Amount Range:</strong>{' '}
                    {formatINR(offer.minAmount)} – {formatINR(offer.maxAmount)}
                  </p>
                  <p>
                    <strong className="text-charcoal">Prepayment:</strong>{' '}
                    {offer.prepaymentConditions}
                  </p>
                  <p>
                    <strong className="text-charcoal">Eligibility:</strong>{' '}
                    {offer.generalEligibility}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 space-y-2">
            <h2 className="font-headline text-title-lg text-charcoal">
              Verified Banking Partner Directory
            </h2>
            <p className="font-body text-body-sm text-text-secondary">
              {apiUnavailable
                ? 'The lender database API is currently offline. Verified partner banks are listed below without invented interest rates — request a verified quote or manage live lender entries via the Admin Dashboard.'
                : 'No active lender rate cards have been published in the Admin Dashboard yet. Verified partner banks are listed below without invented interest rates.'}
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
                    Verified Partner
                  </span>
                  <h3 className="font-headline text-title-lg text-charcoal">{bank.name}</h3>
                  <p className="font-body text-body-sm text-text-secondary mt-1">
                    Interest rates, fees, and tenure eligibility are confirmed against current
                    institutional circulars upon consultation.
                  </p>
                </div>
                <div className="flex gap-2.5 pt-2">
                  <Link
                    to="/apply"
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
        </div>
      )}
    </PageShell>
  );
}
