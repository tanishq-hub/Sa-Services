import { type FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, RotateCcw, X } from 'lucide-react';
import { CONTACT_INFO, SERVICES } from '../data/consultancy';
import {
  containsSensitivePII,
  createIdempotencyKey,
  getServiceCategoryAndSource,
  submitEnquiry,
} from '../utils/enquiryClient';

const INITIAL_MESSAGE =
  'Hello! Welcome to SA Services. Choose a topic below and I will direct you to the right financial tool or consultant.';

interface QuickAction {
  label: string;
  reply: string;
  route?: string;
  externalUrl?: string;
  openEnquiryForm?: boolean;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: 'Check Loan Eligibility',
    reply: 'Opening our interactive Loan Eligibility Checker to estimate your borrowing range.',
    route: '/eligibility',
  },
  {
    label: 'Calculate EMI',
    reply: 'Opening the Financial Calculator Hub with EMI, prepayment, and investment tools.',
    route: '/tools',
  },
  {
    label: 'Compare Loans',
    reply: 'Opening our Banking & Financial Institutions Comparison.',
    route: '/compare',
  },
  {
    label: 'Required Documents',
    reply: 'Opening the dynamic Document Checklist based on loan type and profile.',
    route: '/documents',
  },
  {
    label: 'Find Financial Services',
    reply: 'Opening our Smart Financial Product Finder questionnaire.',
    route: '/finder',
  },
  {
    label: 'Submit Enquiry',
    reply: 'Please fill out your details below so our team can assist you.',
    openEnquiryForm: true,
  },
  {
    label: 'Request Callback',
    reply: `Please share your details below to schedule a callback — or call ${CONTACT_INFO.phone}.`,
    openEnquiryForm: true,
  },
  {
    label: 'Connect on WhatsApp',
    reply: 'Opening WhatsApp to connect directly with an SA Services consultant.',
    externalUrl: CONTACT_INFO.whatsappUrl,
  },
];

interface FinancialAssistantProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function FinancialAssistant({ open: controlledOpen, onOpenChange }: FinancialAssistantProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [messages, setMessages] = useState<string[]>([INITIAL_MESSAGE]);
  const [showEnquiryForm, setShowEnquiryForm] = useState(false);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [selectedService, setSelectedService] = useState(SERVICES[0].value);
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [consent, setConsent] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const navigate = useNavigate();

  const isOpen = controlledOpen ?? internalOpen;
  const setOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    const resolved = typeof next === 'function' ? next(isOpen) : next;
    if (onOpenChange) {
      onOpenChange(resolved);
    } else {
      setInternalOpen(resolved);
    }
  };

  function handleAction(action: QuickAction) {
    setMessages((prev) => [...prev, action.reply]);

    if (action.openEnquiryForm) {
      setShowEnquiryForm(true);
      setFormError('');
      return;
    }

    if (action.externalUrl) {
      window.open(action.externalUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (action.route) {
      setOpen(false);
      navigate(action.route);
    }
  }

  async function handleChatEnquirySubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');

    const name = fullName.trim();
    const phone = mobile.trim();
    const mail = email.trim();

    if (!name || phone.replace(/\D/g, '').length < 10 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
      setFormError('Enter your name, 10-digit mobile number, and valid email.');
      return;
    }
    if (!consent) {
      setFormError('Please confirm consent before submitting.');
      return;
    }
    if (containsSensitivePII(enquiryMessage)) {
      setFormError('Do not enter Aadhaar, PAN, or banking credentials.');
      return;
    }

    const meta = getServiceCategoryAndSource(selectedService);

    setSubmitting(true);
    const result = await submitEnquiry({
      fullName: name,
      mobile: phone,
      email: mail,
      serviceCategory: meta.category,
      selectedService,
      enquiryMessage: enquiryMessage.trim(),
      enquirySource: 'SA Financial Assistant',
      consent: true,
      idempotencyKey,
    });
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.error);
      return;
    }

    setMessages((prev) => [
      ...prev,
      `Thank you for connecting with SA Services. Your enquiry has been received successfully. Your Enquiry Reference: ${result.enquiryId}`,
    ]);
    setShowEnquiryForm(false);
    setFullName('');
    setMobile('');
    setEmail('');
    setEnquiryMessage('');
    setConsent(false);
    setIdempotencyKey(createIdempotencyKey());
  }

  return (
    <div className="fixed bottom-4 right-4 md:bottom-6 md:right-6 z-50 flex flex-col items-end">
      {/* Smooth animated expand/collapse dialog */}
      <div
        role="dialog"
        aria-label="SA Financial Assistant"
        aria-hidden={!isOpen}
        className={`mb-3 w-72 sm:w-80 bg-pure-white border border-border-subtle rounded-2xl shadow-xl overflow-hidden origin-bottom-right transition-all duration-300 sa-ease ${
          isOpen
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-95 translate-y-3 pointer-events-none h-0 mb-0 border-0'
        }`}
      >
        <div className="bg-charcoal text-pure-white px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-mint-primary" aria-hidden="true" />
            <span className="font-body font-medium text-label-lg">SA Financial Assistant</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              aria-label="Restart conversation"
              onClick={() => {
                setMessages([INITIAL_MESSAGE]);
                setShowEnquiryForm(false);
                setFormError('');
              }}
              className="p-1 rounded hover:bg-pure-white/10 text-pure-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
              className="p-1 rounded hover:bg-pure-white/10 text-pure-white cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-3.5 space-y-2 max-h-56 overflow-y-auto bg-off-white">
          {messages.map((msg, idx) => (
            <div
              key={`${idx}-${msg.slice(0, 12)}`}
              className="sa-msg-enter bg-pure-white border border-border-subtle rounded-xl p-2.5 font-body text-body-sm text-charcoal"
            >
              {msg}
            </div>
          ))}

          {showEnquiryForm && (
            <form
              onSubmit={handleChatEnquirySubmit}
              noValidate
              className="sa-msg-enter bg-pure-white border border-border-subtle rounded-xl p-3 space-y-2"
            >
              <input
                type="text"
                placeholder="Full Name *"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-md border border-border-subtle bg-off-white px-2.5 py-1.5 font-body text-[12px] text-charcoal"
              />
              <input
                type="tel"
                placeholder="Mobile Number *"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full rounded-md border border-border-subtle bg-off-white px-2.5 py-1.5 font-body text-[12px] text-charcoal"
              />
              <input
                type="email"
                placeholder="Email Address *"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-md border border-border-subtle bg-off-white px-2.5 py-1.5 font-body text-[12px] text-charcoal"
              />
              <select
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                className="w-full rounded-md border border-border-subtle bg-off-white px-2.5 py-1.5 font-body text-[12px] text-charcoal"
              >
                {SERVICES.map((s) => (
                  <option key={s.id} value={s.value}>
                    {s.value}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Brief requirement (optional)"
                value={enquiryMessage}
                onChange={(e) => setEnquiryMessage(e.target.value)}
                className="w-full rounded-md border border-border-subtle bg-off-white px-2.5 py-1.5 font-body text-[12px] text-charcoal"
              />
              <label className="flex items-start gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 rounded border-border-subtle accent-[#459F72]"
                />
                <span className="font-body text-[11px] text-text-secondary">
                  I consent to SA Services contacting me.
                </span>
              </label>
              {formError && (
                <p role="alert" className="font-body text-[11px] text-red-700">
                  {formError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-full bg-charcoal text-pure-white py-1.5 font-body text-[11px] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Sending...' : 'Send Enquiry'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEnquiryForm(false)}
                  className="rounded-full border border-border-subtle px-3 py-1.5 font-body text-[11px] text-text-secondary cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <p className="font-body text-[11px] text-text-secondary px-1">
            Note: Do not share Aadhaar, PAN, or bank credentials here.
          </p>
        </div>

        <div className="p-3 bg-pure-white border-t border-border-subtle flex flex-wrap gap-1.5">
          {QUICK_ACTIONS.map((action, index) => (
            <button
              key={action.label}
              type="button"
              tabIndex={isOpen ? 0 : -1}
              style={{ transitionDelay: isOpen ? `${index * 35}ms` : '0ms' }}
              onClick={() => handleAction(action)}
              className={`px-2.5 py-1.5 rounded-full border border-border-subtle bg-off-white hover:border-mint-deep hover:bg-mint-light font-body text-[11px] font-medium text-charcoal transition-all duration-200 sa-ease cursor-pointer ${
                isOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
              }`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      <button
        type="button"
        aria-expanded={isOpen}
        aria-label="Open SA Financial Assistant"
        onClick={() => setOpen((prev) => !prev)}
        className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-mint-primary hover:bg-mint-deep hover:text-pure-white text-charcoal border border-charcoal/15 inline-flex items-center justify-center shadow-lg transition-all duration-state-change active:scale-[0.96] cursor-pointer"
      >
        <MessageSquare className="w-5 h-5 md:w-6 md:h-6" aria-hidden="true" />
      </button>
    </div>
  );
}
