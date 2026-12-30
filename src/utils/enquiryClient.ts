import { serviceCodeFor } from '../../shared/tracking.mjs';
export const ENQUIRY_ERROR_MESSAGE =
  "We couldn't submit your enquiry at the moment. Please try again shortly or contact us directly.";

export interface EnquirySubmissionInput {
  fullName: string;
  mobile: string;
  email: string;
  city?: string;
  serviceCategory: string;
  selectedService: string;
  customerType?: string;
  enquiryMessage?: string;
  enquirySource: string;
  consent: boolean;
  idempotencyKey: string;
  consultation?: { date: string; time: string; mode: string };
  companyWebsite?: string; // Honeypot field
}

export interface EnquirySubmissionResult {
  ok: true;
  enquiryId: string;
  monthTab?: string;
  submittedDate?: string;
  submittedTime?: string;
}

export interface EnquirySubmissionFailure {
  ok: false;
  error: string;
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sa-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function containsSensitivePII(text: string): boolean {
  const str = String(text || '');
  if (!str) return false;
  const panPattern = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const credentialPattern = /\b(netbanking|mpin|cvv|atm\s*pin|password)\b/i;
  return panPattern.test(str) || aadhaarPattern.test(str) || credentialPattern.test(str);
}

export function getServiceCategoryAndSource(slugOrValue: string): {
  category: string;
  source: string;
} {
  const key = String(slugOrValue || '').toLowerCase();
  if (key.includes('personal')) return { category: 'Loans', source: 'Loan Services Page' };
  if (key.includes('business-loan') || key === 'business loans') {
    return { category: 'Loans', source: 'Loan Services Page' };
  }
  if (key.includes('home')) return { category: 'Loans', source: 'Loan Services Page' };
  if (key.includes('property')) return { category: 'Loans', source: 'Loan Services Page' };
  if (key.includes('insurance')) return { category: 'Insurance', source: 'Insurance Page' };
  if (key.includes('investment')) return { category: 'Investments', source: 'Investment Page' };
  if (key.includes('taxation')) {
    return { category: 'Taxation & Financial Planning', source: 'Taxation Services Page' };
  }
  if (key.includes('corporate')) {
    return { category: 'Corporate Consultancy', source: 'Corporate Financial Consultancy Page' };
  }
  if (key.includes('account') || key.includes('ca')) {
    return { category: 'CA & Accounting', source: 'CA & Accounting Page' };
  }
  return { category: 'Financial Consultancy', source: 'Website Enquiry Form' };
}

function appendCampaignAttribution(baseSource: string): string {
  if (typeof window === 'undefined') return baseSource;
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source');
    const utmCampaign = params.get('utm_campaign');
    const parts = [utmSource, utmCampaign].filter(Boolean);
    if (parts.length > 0 && !baseSource.includes('[')) {
      return `${baseSource} [${parts.join(' / ')}]`;
    }
  } catch {
    // Ignore malformed query strings
  }
  return baseSource;
}

export async function submitEnquiry(
  input: EnquirySubmissionInput,
): Promise<EnquirySubmissionResult | EnquirySubmissionFailure> {
  try {
    const response = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...input,
        serviceCode: serviceCodeFor(input.selectedService, input.serviceCategory),
        enquirySource: appendCampaignAttribution(input.enquirySource),
      }),
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data || data.ok !== true || !data.enquiryId) {
      return {
        ok: false,
        error: (data && typeof data.error === 'string' && data.error) || ENQUIRY_ERROR_MESSAGE,
      };
    }

    return {
      ok: true,
      enquiryId: data.enquiryId,
      monthTab: data.monthTab,
      submittedDate: data.submittedDate,
      submittedTime: data.submittedTime,
    };
  } catch {
    return {
      ok: false,
      error: ENQUIRY_ERROR_MESSAGE,
    };
  }
}
