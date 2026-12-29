import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { SERVICES } from '../data/consultancy';
import {
  containsSensitivePII,
  createIdempotencyKey,
  getServiceCategoryAndSource,
  submitEnquiry,
} from '../utils/enquiryClient';
import { formatINR } from '../utils/finance';

export function ApplyPage() {
  const [searchParams] = useSearchParams();
  const initialService = searchParams.get('service') || SERVICES[0].value;
  const sourceParam = searchParams.get('source') || '';

  const [step, setStep] = useState(1);
  const [service, setService] = useState(
    SERVICES.some((s) => s.value === initialService) ? initialService : SERVICES[0].value,
  );
  const [amount, setAmount] = useState(2500000);
  const [tenureYears, setTenureYears] = useState(15);
  const [employmentType, setEmploymentType] = useState<'salaried' | 'self-employed' | 'business'>(
    'salaried',
  );
  const [city, setCity] = useState('Mumbai');
  const [notes, setNotes] = useState('');

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [honeypot] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedRef, setConfirmedRef] = useState<{
    referenceNumber: string;
  } | null>(null);

  function validateStep(currentStep: number): string {
    if (currentStep === 2) {
      if (amount < 10000 || tenureYears < 1 || !city.trim()) {
        return 'Please enter a valid amount, tenure, and city.';
      }
      if (containsSensitivePII(notes) || containsSensitivePII(city)) {
        return 'Please do not include Aadhaar, PAN, or banking credentials in notes.';
      }
    }
    if (currentStep === 3) {
      if (!fullName.trim()) return 'Full name is required.';
      if (mobile.replace(/\D/g, '').length < 10) return 'Please enter a valid 10-digit mobile number.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        return 'Please enter a valid email address.';
      }
    }
    return '';
  }

  function handleNext(nextStep: number) {
    const err = validateStep(step);
    if (err) {
      setErrorMessage(err);
      return;
    }
    setErrorMessage('');
    setStep(nextStep);
  }

  async function handleSubmit() {
    if (!consentAccepted) {
      setErrorMessage('Please confirm consent before submitting your application.');
      return;
    }
    if (containsSensitivePII(notes) || containsSensitivePII(city)) {
      setErrorMessage('Please do not include Aadhaar, PAN, or banking credentials.');
      return;
    }

    const meta = getServiceCategoryAndSource(service);
    const enquirySummary = [
      `Indicative Amount: ${formatINR(amount)}`,
      `Tenure: ${tenureYears} Years`,
      notes.trim() ? `Notes: ${notes.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' | ');

    setErrorMessage('');
    setSubmitting(true);

    const result = await submitEnquiry({
      fullName: fullName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      city: city.trim(),
      serviceCategory: meta.category,
      selectedService: service,
      customerType:
        employmentType === 'salaried'
          ? 'Salaried'
          : employmentType === 'self-employed'
            ? 'Self-Employed'
            : 'Business',
      enquiryMessage: enquirySummary,
      enquirySource: sourceParam || meta.source,
      consent: true,
      idempotencyKey,
      companyWebsite: honeypot,
    });

    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setConfirmedRef({
      referenceNumber: result.enquiryId,
    });
    setFullName('');
    setMobile('');
    setEmail('');
    setNotes('');
    setConsentAccepted(false);
    setIdempotencyKey(createIdempotencyKey());
    setStep(5);
  }

  return (
    <PageShell
      title="Loan & Service Application"
      description="Submit a structured five-step financial consultancy application with SA Services and receive a tracking reference number."
      eyebrow="Five-Step Application"
      heading="Submit Your Financial Application"
      subtitle="Complete each step cleanly. Enquiry references are issued only after confirmed storage in our enquiry system."
    >
      <div className="max-w-3xl mx-auto bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-10 space-y-6">
        {/* Stepper Indicator */}
        <div className="grid grid-cols-5 gap-2 border-b border-border-subtle pb-4">
          {['Service', 'Requirements', 'Contact', 'Review', 'Confirmed'].map((label, index) => {
            const stepNum = index + 1;
            const active = step >= stepNum;
            return (
              <div key={label} className="text-center space-y-1.5">
                <div
                  className={`h-1.5 rounded-full ${
                    active ? 'bg-mint-deep' : 'bg-border-subtle'
                  }`}
                />
                <span
                  className={`block font-body text-[11px] sm:text-label-sm ${
                    step === stepNum ? 'text-charcoal font-semibold' : 'text-text-secondary'
                  }`}
                >
                  {stepNum}. {label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Step 1: Select Financial Service */}
        {step === 1 && (
          <div key="apply-step-1" className="sa-step-enter space-y-5">
            <h2 className="font-headline text-headline-md text-charcoal">
              Step 1 — Select Financial Service
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SERVICES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setService(item.value)}
                  className={`px-4 py-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    service === item.value
                      ? 'border-mint-deep bg-mint-light font-medium text-charcoal'
                      : 'border-border-subtle bg-off-white text-charcoal hover:border-mint-primary'
                  }`}
                >
                  <span className="font-headline text-label-md text-mint-deep mr-2">
                    {item.number}
                  </span>
                  <span className="font-body text-body-md">{item.value}</span>
                </button>
              ))}
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleNext(2)}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4 text-mint-primary" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Enter Basic Requirements */}
        {step === 2 && (
          <div key="apply-step-2" className="sa-step-enter space-y-5">
            <h2 className="font-headline text-headline-md text-charcoal">
              Step 2 — Enter Basic Requirements
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  Required Amount (₹)
                </span>
                <input
                  type="number"
                  min={10000}
                  step={25000}
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  Preferred Tenure (Years)
                </span>
                <input
                  type="number"
                  min={1}
                  max={35}
                  value={tenureYears}
                  onChange={(e) => setTenureYears(Math.max(1, Number(e.target.value) || 1))}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md tabular-nums"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  Employment Profile
                </span>
                <select
                  value={employmentType}
                  onChange={(e) =>
                    setEmploymentType(e.target.value as 'salaried' | 'self-employed' | 'business')
                  }
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                >
                  <option value="salaried">Salaried Individual</option>
                  <option value="self-employed">Self-Employed Professional</option>
                  <option value="business">Business Owner / Corporate</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">City</span>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                />
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-charcoal font-medium">
                Requirement Notes (Optional)
              </span>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share general context (never include Aadhaar, PAN, or bank passwords)"
                className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
              />
            </label>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal px-5 py-2.5 font-body text-label-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => handleNext(3)}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4 text-mint-primary" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Enter Contact Information */}
        {step === 3 && (
          <div key="apply-step-3" className="sa-step-enter space-y-5">
            <h2 className="font-headline text-headline-md text-charcoal">
              Step 3 — Enter Contact Information
            </h2>

            <div className="space-y-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">Full Name</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Applicant full name"
                  className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-charcoal font-medium">
                    Mobile Number
                  </span>
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="+91 98000 00000"
                    className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-charcoal font-medium">
                    Email Address
                  </span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="rounded-lg border border-border-subtle bg-off-white px-4 py-2.5 font-body text-body-md"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-xl bg-mint-light/70 border border-mint-deep/25 p-4 flex gap-3 items-start">
              <ShieldAlert className="w-5 h-5 text-mint-deep shrink-0 mt-0.5" />
              <p className="font-body text-body-sm text-charcoal">
                Your contact information is used exclusively to assign a consultant and verify status
                tracking requests.
              </p>
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal px-5 py-2.5 font-body text-label-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                onClick={() => handleNext(4)}
                className="inline-flex items-center gap-2 rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg cursor-pointer"
              >
                <span>Review Application</span>
                <ArrowRight className="w-4 h-4 text-mint-primary" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Review & Consent */}
        {step === 4 && (
          <div key="apply-step-4" className="sa-step-enter space-y-5">
            <h2 className="font-headline text-headline-md text-charcoal">
              Step 4 — Review Information and Provide Consent
            </h2>

            <div className="bg-off-white border border-border-subtle rounded-xl p-5 space-y-2.5 font-body text-body-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">Selected Service</span>
                <span className="font-medium text-charcoal">{service}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Amount &amp; Tenure</span>
                <span className="font-medium text-charcoal">
                  {formatINR(amount)} · {tenureYears} Years
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Profile &amp; City</span>
                <span className="font-medium text-charcoal capitalize">
                  {employmentType} · {city}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Applicant</span>
                <span className="font-medium text-charcoal">{fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">Contact</span>
                <span className="font-medium text-charcoal">
                  {mobile} · {email}
                </span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-1 rounded border-border-subtle accent-[#459F72]"
              />
              <span className="font-body text-body-sm text-text-secondary">
                I confirm the details above are accurate and consent to SA Services reviewing my
                consultancy request and contacting me regarding next steps.
              </span>
            </label>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 rounded-full border border-charcoal text-charcoal px-5 py-2.5 font-body text-label-lg cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="rounded-full bg-charcoal hover:bg-charcoal/90 disabled:opacity-60 text-pure-white px-7 py-3 font-body text-label-lg cursor-pointer"
              >
                {submitting ? 'Submitting to Server...' : 'Step 5 — Submit Application'}
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Confirmed (Only shown after genuine Google Sheets backend confirmation) */}
        {step === 5 && confirmedRef && (
          <div key="apply-step-5" className="sa-step-enter text-center py-6 space-y-4">
            <div className="w-14 h-14 rounded-full bg-mint-light text-mint-deep inline-flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-headline text-headline-md text-charcoal">
              Thank you for connecting with SA Services.
            </h2>
            <p className="font-body text-body-md text-text-secondary max-w-md mx-auto">
              Your enquiry has been received successfully. Our team will get in touch with you
              shortly.
            </p>
            <div className="inline-block bg-charcoal text-pure-white rounded-xl px-6 py-4">
              <span className="block font-body text-label-sm text-pure-white/70">
                Your Enquiry Reference
              </span>
              <span className="font-body font-semibold text-headline-md-mobile text-mint-primary tracking-wider tabular-nums">
                {confirmedRef.referenceNumber}
              </span>
            </div>
            <div className="pt-4 flex flex-wrap justify-center gap-3">
              <Link
                to="/tools"
                className="rounded-full bg-charcoal text-pure-white px-6 py-3 font-body text-label-lg"
              >
                Explore Financial Tools
              </Link>
              <Link
                to="/"
                className="rounded-full border border-charcoal text-charcoal px-6 py-3 font-body text-label-lg"
              >
                Return Home
              </Link>
            </div>
          </div>
        )}

        {errorMessage && (
          <p role="alert" className="font-body text-body-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
            {errorMessage}
          </p>
        )}
      </div>
    </PageShell>
  );
}
