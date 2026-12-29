import { type FormEvent, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { SERVICES } from '../data/consultancy';
import {
  containsSensitivePII,
  createIdempotencyKey,
  getServiceCategoryAndSource,
  submitEnquiry,
} from '../utils/enquiryClient';

interface QuickEnquiryFormProps {
  defaultService: string;
  enquirySource: string;
  defaultCustomerType?: string;
  heading?: string;
  subtitle?: string;
  initialMessage?: string;
}

export function QuickEnquiryForm({
  defaultService,
  enquirySource,
  defaultCustomerType = '',
  heading = 'Request a Consultation',
  subtitle = 'Share your contact details and our consultancy team will get in touch.',
  initialMessage = '',
}: QuickEnquiryFormProps) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [selectedService, setSelectedService] = useState(defaultService);
  const [customerType, setCustomerType] = useState(defaultCustomerType);
  const [enquiryMessage, setEnquiryMessage] = useState(initialMessage);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');

  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedId, setConfirmedId] = useState('');

  useEffect(() => {
    setSelectedService(defaultService);
  }, [defaultService]);

  useEffect(() => {
    if (defaultCustomerType) setCustomerType(defaultCustomerType);
  }, [defaultCustomerType]);

  function resetDraftKeyOnEdit() {
    if (confirmedId) setConfirmedId('');
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage('');

    const name = fullName.trim();
    const phone = mobile.trim();
    const mail = email.trim();

    if (!name || phone.replace(/\D/g, '').length < 10 || !mail) {
      setErrorMessage('Please enter your full name, a valid 10-digit mobile number, and email.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!consent) {
      setErrorMessage('Please confirm consent so our consultancy team can contact you.');
      return;
    }
    if (containsSensitivePII(enquiryMessage) || containsSensitivePII(city)) {
      setErrorMessage('Please do not include Aadhaar, PAN, or banking credentials.');
      return;
    }

    const meta = getServiceCategoryAndSource(selectedService);

    setSubmitting(true);
    const res = await submitEnquiry({
      fullName: name,
      mobile: phone,
      email: mail,
      city: city.trim(),
      serviceCategory: meta.category,
      selectedService,
      customerType: customerType.trim(),
      enquiryMessage: enquiryMessage.trim(),
      enquirySource,
      consent: true,
      idempotencyKey,
      companyWebsite: honeypot,
    });
    setSubmitting(false);

    if (!res.ok) {
      setErrorMessage(res.error);
      return;
    }

    setConfirmedId(res.enquiryId);
    setFullName('');
    setMobile('');
    setEmail('');
    setCity('');
    setEnquiryMessage('');
    setConsent(false);
    setHoneypot('');
    setIdempotencyKey(createIdempotencyKey());
  }

  return (
    <div className="bg-pure-white border border-border-subtle rounded-2xl p-6 md:p-8 space-y-4">
      <div>
        <h2 className="font-headline text-headline-md text-charcoal">{heading}</h2>
        <p className="font-body text-body-sm text-text-secondary mt-1">{subtitle}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {/* Honeypot anti-spam trap */}
        <input
          type="text"
          name="companyWebsite"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-body text-label-md text-charcoal">Full Name *</span>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => {
                resetDraftKeyOnEdit();
                setFullName(e.target.value);
              }}
              placeholder="Your full name"
              className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-body text-label-md text-charcoal">Mobile Number *</span>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => {
                resetDraftKeyOnEdit();
                setMobile(e.target.value);
              }}
              placeholder="+91 98000 00000"
              className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-body text-label-md text-charcoal">Email Address *</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => {
                resetDraftKeyOnEdit();
                setEmail(e.target.value);
              }}
              placeholder="name@company.com"
              className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-body text-label-md text-charcoal">Service</span>
            <select
              value={selectedService}
              onChange={(e) => {
                resetDraftKeyOnEdit();
                setSelectedService(e.target.value);
              }}
              className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
            >
              {SERVICES.map((s) => (
                <option key={s.id} value={s.value}>
                  {s.value}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1">
            <span className="font-body text-label-md text-charcoal">City (Optional)</span>
            <input
              type="text"
              value={city}
              onChange={(e) => {
                resetDraftKeyOnEdit();
                setCity(e.target.value);
              }}
              placeholder="Mumbai"
              className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-body text-label-md text-charcoal">Customer Type (Optional)</span>
            <select
              value={customerType}
              onChange={(e) => setCustomerType(e.target.value)}
              className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2.5 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
            >
              <option value="">Select profile</option>
              <option value="Salaried">Salaried</option>
              <option value="Self-Employed">Self-Employed Professional</option>
              <option value="Business">Business / Corporate</option>
            </select>
          </label>
        </div>

        <label className="flex flex-col gap-1">
          <span className="font-body text-label-md text-charcoal">Enquiry Details (Optional)</span>
          <textarea
            rows={2}
            value={enquiryMessage}
            onChange={(e) => setEnquiryMessage(e.target.value)}
            placeholder="Describe your requirement (do not enter Aadhaar, PAN, or passwords)"
            className="rounded-md border border-border-subtle bg-off-white px-3.5 py-2 font-body text-body-md text-charcoal focus:border-mint-deep focus:bg-pure-white focus:outline-none"
          />
        </label>

        <label className="flex items-start gap-2.5 cursor-pointer">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
            className="mt-1 rounded border-border-subtle accent-[#459F72]"
          />
          <span className="font-body text-body-sm text-text-secondary">
            I consent to SA Services contacting me regarding this enquiry.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-charcoal hover:bg-charcoal/90 disabled:opacity-60 text-pure-white px-6 py-2.5 font-body text-label-lg cursor-pointer transition-colors"
        >
          {submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}
        </button>

        {errorMessage && (
          <p role="alert" className="sa-msg-enter font-body text-body-sm text-red-700">
            {errorMessage}
          </p>
        )}

        {confirmedId && (
          <div
            role="status"
            className="sa-msg-enter rounded-xl bg-mint-light/70 border border-mint-deep/30 p-4 space-y-1 font-body text-body-sm text-charcoal"
          >
            <div className="flex items-center gap-2 text-mint-deep">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Thank you for connecting with SA Services.</span>
            </div>
            <p className="text-text-secondary">
              Your enquiry has been received successfully. Our team will get in touch with you
              shortly.
            </p>
            <p className="tabular-nums">
              Your Enquiry Reference: <span className="text-mint-deep">{confirmedId}</span>
            </p>
          </div>
        )}
      </form>
    </div>
  );
}
