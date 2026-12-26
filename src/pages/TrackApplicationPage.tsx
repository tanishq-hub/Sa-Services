import { type FormEvent, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Search } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { formatINR } from '../utils/finance';

const STAGES = [
  'Enquiry Received',
  'Consultant Assigned',
  'Documents Pending',
  'Under Review',
  'Submitted to Lender',
  'Lender Decision Received',
  'Completed',
] as const;

interface TrackedApplication {
  referenceNumber: string;
  service: string;
  applicantName: string;
  amount: number;
  tenureYears: number;
  status: string;
  assignedConsultant: string;
  timeline: { status: string; note: string; updatedAt: string }[];
  updatedAt: string;
}

export function TrackApplicationPage() {
  const [searchParams] = useSearchParams();
  const [refNumber, setRefNumber] = useState(searchParams.get('ref') || '');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [application, setApplication] = useState<TrackedApplication | null>(null);

  async function handleTrack(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage('');
    setApplication(null);

    if (!refNumber.trim() || !contact.trim()) {
      setErrorMessage('Please enter both your reference number and registered mobile or email.');
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({
        ref: refNumber.trim(),
        contact: contact.trim(),
      });
      const response = await fetch(`/api/applications/track?${params.toString()}`);
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.error || 'Could not retrieve application status.');
        return;
      }
      setApplication(data.application);
    } catch {
      setErrorMessage('Status tracker server is currently unavailable. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  }

  const currentStageIndex = application
    ? STAGES.indexOf(application.status as (typeof STAGES)[number])
    : -1;

  return (
    <PageShell
      title="Application Status Tracker"
      description="Track your SA Services consultancy application securely using your reference number and verified contact details."
      eyebrow="Live Status Verification"
      heading="Application Status Tracker"
      subtitle="Enter your application reference number along with your registered mobile number or email address."
    >
      <div className="max-w-3xl mx-auto space-y-8">
        <form
          onSubmit={handleTrack}
          className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
        >
          <label className="md:col-span-5 flex flex-col gap-1.5">
            <span className="font-body text-label-md text-charcoal font-medium">
              Reference Number
            </span>
            <input
              type="text"
              value={refNumber}
              onChange={(e) => setRefNumber(e.target.value)}
              placeholder="SA-2026-XXXXXX"
              className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md uppercase"
            />
          </label>

          <label className="md:col-span-5 flex flex-col gap-1.5">
            <span className="font-body text-label-md text-charcoal font-medium">
              Registered Mobile or Email
            </span>
            <input
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="+91 98000 00000 or email"
              className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="md:col-span-2 h-[44px] rounded-full bg-charcoal text-pure-white font-body text-label-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Search className="w-4 h-4 text-mint-primary" />
            <span>{loading ? '...' : 'Track'}</span>
          </button>
        </form>

        {errorMessage && (
          <p role="alert" className="font-body text-body-sm text-red-700 bg-red-50 border border-red-200 rounded-xl p-4">
            {errorMessage}
          </p>
        )}

        {application && (
          <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-6">
            <div className="flex flex-wrap justify-between gap-4 border-b border-border-subtle pb-4">
              <div>
                <span className="font-body text-label-sm text-text-secondary">Reference</span>
                <h2 className="font-headline text-headline-md text-charcoal">
                  {application.referenceNumber}
                </h2>
                <p className="font-body text-body-sm text-text-secondary">
                  {application.service} · {formatINR(application.amount)} ({application.tenureYears}{' '}
                  yrs)
                </p>
              </div>
              <div className="text-left sm:text-right">
                <span className="font-body text-label-sm text-text-secondary block">
                  Assigned Consultant
                </span>
                <span className="font-headline text-title-md text-charcoal">
                  {application.assignedConsultant}
                </span>
              </div>
            </div>

            {/* Connected 7-Stage Progress Timeline */}
            <div className="space-y-4">
              {STAGES.map((stage, idx) => {
                const isCompleted = idx < currentStageIndex;
                const isCurrent = idx === currentStageIndex;
                const matchedEvent = application.timeline.find((t) => t.status === stage);

                return (
                  <div key={stage} className="flex items-start gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          isCompleted
                            ? 'bg-mint-primary text-charcoal'
                            : isCurrent
                              ? 'bg-charcoal text-mint-primary ring-4 ring-mint-light'
                              : 'bg-border-subtle text-text-secondary'
                        }`}
                      >
                        {isCompleted ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <span className="font-headline text-label-sm">{idx + 1}</span>
                        )}
                      </div>
                      {idx < STAGES.length - 1 && (
                        <div
                          className={`w-0.5 h-8 my-1 ${
                            isCompleted ? 'bg-mint-primary' : 'bg-border-subtle'
                          }`}
                        />
                      )}
                    </div>

                    <div className="pt-1">
                      <p
                        className={`font-headline text-title-md ${
                          isCurrent
                            ? 'text-charcoal font-semibold'
                            : isCompleted
                              ? 'text-mint-deep'
                              : 'text-text-secondary'
                        }`}
                      >
                        {stage}
                      </p>
                      {matchedEvent && (
                        <p className="font-body text-body-sm text-text-secondary mt-0.5">
                          {matchedEvent.note} ·{' '}
                          {new Date(matchedEvent.updatedAt).toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}
