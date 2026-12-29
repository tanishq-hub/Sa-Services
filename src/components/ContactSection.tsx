import { type FormEvent, useEffect, useRef, useState } from 'react';
import { CONTACT_INFO, SERVICES } from '../data/consultancy';
import { useInViewOnce } from '../hooks/useMotion';
import {
  containsSensitivePII,
  createIdempotencyKey,
  getServiceCategoryAndSource,
  submitEnquiry,
} from '../utils/enquiryClient';
import { ImageReveal, MaskedLine, Reveal } from './Motion';

interface ContactSectionProps {
  selectedServiceValue: string;
  onServiceValueChange: (value: string) => void;
}

export function ContactSection({
  selectedServiceValue,
  onServiceValueChange,
}: ContactSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const inView = useInViewOnce(sectionRef, 0.14);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [service, setService] = useState(selectedServiceValue);
  const [message, setMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmedEnquiryId, setConfirmedEnquiryId] = useState('');

  useEffect(() => {
    setService(selectedServiceValue);
  }, [selectedServiceValue]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage('');
    setConfirmedEnquiryId('');

    const trimmedName = fullName.trim();
    const trimmedMobile = mobile.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || trimmedMobile.replace(/\D/g, '').length < 10 || !trimmedEmail) {
      setErrorMessage('Please enter your full name, valid 10-digit mobile number, and email address.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }

    if (!consent) {
      setErrorMessage('Please confirm consent so a consultant can contact you.');
      return;
    }

    if (containsSensitivePII(message)) {
      setErrorMessage('Please do not enter Aadhaar, PAN, or banking credentials in public forms.');
      return;
    }

    const meta = getServiceCategoryAndSource(service);

    setSubmitting(true);
    const result = await submitEnquiry({
      fullName: trimmedName,
      mobile: trimmedMobile,
      email: trimmedEmail,
      serviceCategory: meta.category,
      selectedService: service,
      enquiryMessage: message.trim(),
      enquirySource: 'Homepage Contact Form',
      consent: true,
      idempotencyKey,
      companyWebsite: honeypot,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMessage(result.error);
      return;
    }

    setConfirmedEnquiryId(result.enquiryId);
    setFullName('');
    setMobile('');
    setEmail('');
    setMessage('');
    setConsent(false);
    setHoneypot('');
    setIdempotencyKey(createIdempotencyKey());
  }

  return (
    <section
      id="contact"
      ref={sectionRef}
      className="py-12 md:py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-10 items-start"
    >
      <div className="lg:col-span-7">
        <h2 className="font-headline font-medium text-headline-lg text-charcoal mb-2 md:mb-3">
          <MaskedLine active={inView}>Let&apos;s Talk Finance.</MaskedLine>
        </h2>
        <Reveal active={inView} delayMs={120} durationMs={600} y={10}>
          <p className="font-body text-body-sm md:text-body-md text-text-secondary mb-6 md:mb-8 max-w-xl">
            Take the next step towards your financial goals with professional guidance from SA Services.
          </p>
        </Reveal>

        <Reveal active={inView} delayMs={180} durationMs={650} y={12}>
          <form
            onSubmit={handleSubmit}
            className="bg-pure-white border border-border-subtle rounded-2xl p-5 sm:p-6 md:p-8 space-y-4 md:space-y-5"
            noValidate
          >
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
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">Full Name</span>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="rounded-md border border-border-subtle bg-off-white text-charcoal placeholder:text-text-secondary px-4 py-2.5 font-body text-body-md transition-colors duration-200 focus:border-mint-deep focus:bg-pure-white focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  Mobile Number
                </span>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98000 00000"
                  className="rounded-md border border-border-subtle bg-off-white text-charcoal placeholder:text-text-secondary px-4 py-2.5 font-body text-body-md transition-colors duration-200 focus:border-mint-deep focus:bg-pure-white focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  Email Address
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="rounded-md border border-border-subtle bg-off-white text-charcoal placeholder:text-text-secondary px-4 py-2.5 font-body text-body-md transition-colors duration-200 focus:border-mint-deep focus:bg-pure-white focus:outline-none"
                />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-charcoal font-medium">
                  Required Financial Service
                </span>
                <select
                  id="service-select"
                  value={service}
                  onChange={(e) => {
                    setService(e.target.value);
                    onServiceValueChange(e.target.value);
                  }}
                  className="rounded-md border border-border-subtle bg-off-white text-charcoal px-4 py-2.5 font-body text-body-md transition-colors duration-200 focus:border-mint-deep focus:bg-pure-white focus:outline-none"
                >
                  {SERVICES.map((item) => (
                    <option key={item.id} value={item.value}>
                      {item.value}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-charcoal font-medium">Message</span>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Briefly describe your requirement (do not share Aadhaar, PAN, or bank credentials)"
                className="rounded-md border border-border-subtle bg-off-white text-charcoal placeholder:text-text-secondary px-4 py-2.5 font-body text-body-md transition-colors duration-200 focus:border-mint-deep focus:bg-pure-white focus:outline-none"
              />
            </label>

            <label className="flex items-start sm:items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                required
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-1 sm:mt-0 rounded border-border-subtle text-mint-deep accent-[#459F72]"
              />
              <span className="font-body text-body-sm text-text-secondary">
                I consent to SA Services contacting me regarding this enquiry.
              </span>
            </label>

            <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 md:gap-4 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-charcoal hover:bg-charcoal/90 disabled:opacity-60 text-pure-white px-7 py-3 font-body font-medium text-label-lg transition-all duration-state-change active:scale-[0.98] text-center cursor-pointer"
              >
                {submitting ? 'Submitting...' : 'Submit Enquiry'}
              </button>
              <a
                href={CONTACT_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-charcoal hover:bg-mint-light text-charcoal px-6 py-3 font-body font-medium text-label-lg transition-all duration-state-change active:scale-[0.98] text-center"
              >
                WhatsApp Enquiry
              </a>
            </div>

            {errorMessage && (
              <p role="alert" className="sa-msg-enter font-body text-body-sm text-red-700 pt-1">
                {errorMessage}
              </p>
            )}
            {confirmedEnquiryId && (
              <div
                role="status"
                className="sa-msg-enter rounded-xl bg-mint-light/70 border border-mint-deep/30 p-4 space-y-1 font-body text-body-sm text-charcoal"
              >
                <p className="text-mint-deep">Thank you for connecting with SA Services.</p>
                <p className="text-text-secondary">
                  Your enquiry has been received successfully. Our team will get in touch with you
                  shortly.
                </p>
                <p className="tabular-nums">
                  Your Enquiry Reference:{' '}
                  <span className="text-mint-deep">{confirmedEnquiryId}</span>
                </p>
              </div>
            )}
          </form>
        </Reveal>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <ImageReveal active={inView} delayMs={220} className="hidden md:block">
          <div className="overflow-hidden rounded-2xl border border-border-subtle">
            <img
              src="/images/advisor-review.jpg"
              alt="SA Services consultant"
              loading="lazy"
              className="w-full h-80 object-cover object-top grayscale contrast-110 block"
            />
          </div>
        </ImageReveal>
        <Reveal active={inView} delayMs={320} durationMs={650} y={10}>
          <div className="bg-pure-white border border-border-subtle rounded-2xl p-5 md:p-6 space-y-2 font-body text-body-sm text-text-secondary">
            <p>
              <strong className="text-charcoal">Telephone:</strong> {CONTACT_INFO.phone}
            </p>
            <p className="break-all">
              <strong className="text-charcoal">Email:</strong> {CONTACT_INFO.email}
            </p>
            <p>
              <strong className="text-charcoal">Office:</strong> {CONTACT_INFO.address}
            </p>
            <p>
              <strong className="text-charcoal">Hours:</strong> {CONTACT_INFO.hours}
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
