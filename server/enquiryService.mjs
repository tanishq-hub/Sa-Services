import { serviceCodeFor, parseTrackingId } from '../shared/tracking.mjs';
import crypto from 'node:crypto';

const GENERIC_ERROR_MESSAGE =
  "We couldn't submit your enquiry at the moment. Please try again shortly or contact us directly.";

const DEFAULT_RATE_WINDOW_MS = 10 * 60 * 1000;
const DEFAULT_RATE_MAX = 15;
const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000;

const rateBucket = new Map();
const idempotencyStore = new Map();

function pruneStores(now) {
  for (const [key, entry] of rateBucket.entries()) {
    if (now - entry.windowStart > DEFAULT_RATE_WINDOW_MS) {
      rateBucket.delete(key);
    }
  }
  for (const [key, entry] of idempotencyStore.entries()) {
    if (now - entry.storedAt > IDEMPOTENCY_TTL_MS) {
      idempotencyStore.delete(key);
    }
  }
}

export function containsSensitiveCredentials(text) {
  const str = String(text || '');
  if (!str) return false;
  const panPattern = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  const passwordPattern = /\b(netbanking|mpin|cvv|atm\s*pin|password)\b/i;
  return panPattern.test(str) || aadhaarPattern.test(str) || passwordPattern.test(str);
}

export function sanitizeText(value, maxLen = 1000) {
  return String(value || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

function getAllowedOrigins() {
  const raw = String(process.env.ALLOWED_ORIGINS || '').trim();
  if (!raw) return [];
  return raw
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
}

export function isOriginAllowed(originHeader, hostHeader) {
  const allowed = getAllowedOrigins();
  if (allowed.length === 0 || !originHeader) return true;
  const normalized = String(originHeader).trim().replace(/\/$/, '');
  if (allowed.includes(normalized)) return true;
  if (hostHeader) {
    const cleanHost = String(hostHeader).trim().toLowerCase();
    try {
      const parsed = new URL(normalized);
      if (parsed.host.toLowerCase() === cleanHost) return true;
    } catch {
      // Ignore malformed Origin headers
    }
  }
  return false;
}

function checkRateLimit(clientIp) {
  const now = Date.now();
  pruneStores(now);

  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS || DEFAULT_RATE_WINDOW_MS);
  const maxRequests = Number(process.env.RATE_LIMIT_MAX || DEFAULT_RATE_MAX);
  const ip = String(clientIp || 'unknown');

  const existing = rateBucket.get(ip);
  if (!existing || now - existing.windowStart > windowMs) {
    rateBucket.set(ip, { windowStart: now, count: 1 });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

export async function processEnquirySubmission({
  body,
  origin,
  host,
  clientIp,
  fetchImpl = globalThis.fetch,
}) {
  if (!isOriginAllowed(origin, host)) {
    return { status: 403, body: { ok: false, error: 'Origin not allowed.' } };
  }

  if (!checkRateLimit(clientIp)) {
    return {
      status: 429,
      body: {
        ok: false,
        error: 'Too many requests. Please wait a few minutes before trying again.',
      },
    };
  }

  const payload = body && typeof body === 'object' ? body : {};

  // Honeypot spam trap
  const honeypotField = process.env.SPAM_HONEYPOT_FIELD || 'companyWebsite';
  if (String(payload[honeypotField] || payload.website || '').trim() !== '') {
    return { status: 400, body: { ok: false, error: 'Invalid submission detected.' } };
  }

  const fullName = sanitizeText(payload.fullName, 120);
  const mobile = sanitizeText(payload.mobile, 24);
  const email = sanitizeText(payload.email, 160).toLowerCase();
  const city = sanitizeText(payload.city, 100);
  const serviceCategory = sanitizeText(payload.serviceCategory || payload.selectedService, 120);
  const selectedService = sanitizeText(payload.selectedService || payload.serviceCategory, 140);
  const customerType = sanitizeText(payload.customerType, 60);
  const enquiryMessage = sanitizeText(payload.enquiryMessage || payload.message, 1500);
  const enquirySource = sanitizeText(payload.enquirySource || 'Website Form', 140);
  const consent = payload.consent === true;

  if (!fullName || !mobile || !email || !selectedService) {
    return {
      status: 400,
      body: {
        ok: false,
        error: 'Full name, mobile number, email address, and service are required.',
      },
    };
  }

  if (mobile.replace(/\D/g, '').length < 10) {
    return {
      status: 400,
      body: { ok: false, error: 'Please provide a valid 10-digit mobile number.' },
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      status: 400,
      body: { ok: false, error: 'Please provide a valid email address.' },
    };
  }

  if (!consent) {
    return {
      status: 400,
      body: { ok: false, error: 'Customer privacy consent is required.' },
    };
  }

  if (containsSensitiveCredentials(enquiryMessage) || containsSensitiveCredentials(city)) {
    return {
      status: 400,
      body: {
        ok: false,
        error: 'Please do not share Aadhaar, PAN, or banking credentials in public enquiry forms.',
      },
    };
  }

  const serviceCode = serviceCodeFor(selectedService, serviceCategory);
  const consultation = payload.consultation;
  if (consultation !== undefined) {
    const date = consultation?.date;
    const time = consultation?.time;
    const when = Date.parse(date + 'T' + time + ':00+05:30');
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        typeof time !== 'string' || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ||
        !Number.isFinite(when) || when <= Date.now() ||
        new Date(when + 330 * 60000).toISOString().slice(0, 10) !== date ||
        !['Phone', 'Email', 'WhatsApp'].includes(consultation.mode)) {
      return { status: 400, body: { ok: false, error: 'Choose a valid future consultation time in IST and contact method.' } };
    }
  }

  const idempotencyKey = crypto.createHash('sha256').update(JSON.stringify([
    sanitizeText(payload.idempotencyKey, 80), mobile, email, selectedService,
    fullName, city, customerType, enquiryMessage, consultation?.date, consultation?.time, consultation?.mode,
  ])).digest('hex');

  const cached = idempotencyStore.get(idempotencyKey);
  if (cached && Date.now() - cached.storedAt < IDEMPOTENCY_TTL_MS) {
    return { status: 201, body: cached.response };
  }

  const webhookUrl = String(process.env.APPS_SCRIPT_WEBHOOK_URL || '').trim();
  const webhookSecret = String(process.env.APPS_SCRIPT_SECRET || '').trim();
  const spreadsheetId = String(process.env.GOOGLE_SPREADSHEET_ID || '').trim();

  if (!webhookUrl || !webhookSecret) {
    console.error('[SA Services API] Google Apps Script integration URL is not configured.');
    return {
      status: 503,
      body: { ok: false, error: GENERIC_ERROR_MESSAGE },
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);

  try {
    const scriptRes = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      redirect: 'follow',
      signal: controller.signal,
      body: JSON.stringify({
        secret: webhookSecret,
        spreadsheetId,
        idempotencyKey,
        fullName,
        mobile,
        email,
        city,
        serviceCategory,
        serviceCode,
        consultation: consultation && {date: consultation.date, time: consultation.time, mode: consultation.mode},
        selectedService,
        customerType,
        // Older Sheets deployments only store the message and ignore consultation fields.
        enquiryMessage: consultation
          ? `Preferred appointment: ${consultation.date} ${consultation.time} IST (${consultation.mode})\n${enquiryMessage}`
          : enquiryMessage,
        enquirySource,
        consent: true,
      }),
    });

    const rawText = await scriptRes.text();
    let scriptData = null;
    try {
      scriptData = JSON.parse(rawText);
    } catch {
      scriptData = null;
    }

    if (!scriptRes.ok || !scriptData || scriptData.ok !== true || !parseTrackingId(scriptData.enquiryId)) {
      if (!scriptData && /<html/i.test(rawText)) {
        console.error(
          `[SA Services API] Apps Script returned HTML instead of JSON (status=${scriptRes.status}). Check that APPS_SCRIPT_WEBHOOK_URL ends in /exec and Web App access is set to "Anyone".`,
        );
      } else {
        console.error(
          `[SA Services API] Apps Script returned error status=${scriptRes.status} reason=${scriptData?.error || 'invalid_response'}`,
        );
      }
      return {
        status: 502,
        body: { ok: false, error: GENERIC_ERROR_MESSAGE },
      };
    }

    const clientResponse = {
      ok: true,
      enquiryId: scriptData.enquiryId,
      srNo: scriptData.srNo,
      monthTab: scriptData.monthTab,
      submittedDate: scriptData.submittedDate,
      submittedTime: scriptData.submittedTime,
      status: scriptData.status || 'New Enquiry',
    };

    idempotencyStore.set(idempotencyKey, {
      storedAt: Date.now(),
      response: clientResponse,
    });

    return { status: 201, body: clientResponse };
  } catch (err) {
    console.error(
      '[SA Services API] Failed forwarding enquiry to Google Apps Script:',
      err instanceof Error ? err.name : 'UnknownError',
    );
    return {
      status: 502,
      body: { ok: false, error: GENERIC_ERROR_MESSAGE },
    };
  } finally {
    clearTimeout(timeout);
  }
}

export function resetEnquiryServiceStoresForTest() {
  rateBucket.clear();
  idempotencyStore.clear();
}
