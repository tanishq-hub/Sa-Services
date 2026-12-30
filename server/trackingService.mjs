import { createHmac, randomBytes, randomInt } from 'node:crypto';

import { parseTrackingId, WORKFLOWS, serviceCodeFor } from '../shared/tracking.mjs';
const TOKEN = /^[a-f0-9]{64}$/;
const ACTIONS = ['recover', 'recover-verify', 'initiate', 'verify', 'progress', 'refresh'];
const limits = new Map();

function failure(status, error) {
  return { status, body: { ok: false, error } };
}

// Cheap local limit before contacting Google. Apps Script also enforces shared
// limits under a lock so parallel serverless invocations cannot reset attempts.
function allowed(clientIp) {
  const now = Date.now();
  if (limits.size > 1000) {
    for (const [ip, bucket] of limits) if (bucket.until <= now) limits.delete(ip);
  }
  let bucket = limits.get(clientIp);
  if (!bucket || bucket.until <= now) {
    if (limits.size >= 10000) return false;
    bucket = { count: 0, until: now + 60000 };
    limits.set(clientIp, bucket);
  }
  return ++bucket.count <= 20;
}

function publicProgress(data, id) {
  if (data?.enquiryId !== id) return null;
  const result = { enquiryId: id };
  for (const key of ['selectedService', 'submittedDate', 'status', 'progressStage',
    'customerUpdate', 'lastUpdated', 'followUpDate']) {
    if (typeof data[key] !== 'string') return null;
    result[key] = data[key];
  }
  const stages = WORKFLOWS[parseTrackingId(id).code || serviceCodeFor(result.selectedService)];
  if (stages && Array.isArray(data.timeline)) {
    const recorded = stages.flatMap(label => {
      const stage = data.timeline.find(s => s?.label === label);
      if (!stage || !['current','pending','completed'].includes(stage.state)) return [];
      if ((stage.state === 'current') !== (label === result.progressStage)) return [];
      return [{ label, state: stage.state }];
    });
    if (recorded.length > 1 && recorded.some(s => s.state === 'current')) result.timeline = recorded;
  }
  return result;
}

export async function processTracking({
  action, body, clientIp, authorization, fetchImpl = globalThis.fetch, env = process.env,
}) {
  if (!ACTIONS.includes(action)) return failure(404, 'invalid_request');
  if (!allowed(clientIp)) return failure(429, 'limited');
  const recovery = action === 'recover' || action === 'recover-verify';
  const initiating = action === 'initiate' || action === 'recover';
  const verifying = action === 'verify' || action === 'recover-verify';
  const id = parseTrackingId(body?.enquiryId)?.id;
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (recovery) {
    if (email.length > 160 || !/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email)) return failure(400, 'invalid_email');
  } else if (!id) return failure(400, 'invalid_id');

  const url = env.APPS_SCRIPT_WEBHOOK_URL?.trim();
  const secret = env.APPS_SCRIPT_SECRET?.trim();
  const trackingSecret = env.TRACKING_SECRET?.trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) ||
      !secret || !TOKEN.test(trackingSecret) || secret === trackingSecret) {
    return failure(503, 'unavailable');
  }

  const digest = value => createHmac('sha256', trackingSecret).update(value).digest('hex');
  const token = () => randomBytes(32).toString('hex');
  const request = {
    secret, trackingSecret, trackingAction: action, ...(recovery ? {email} : {enquiryId: id}),
    clientKey: digest('client:' + clientIp),
  };
  let session;
  if (initiating) {
    request.code = String(randomInt(1000000)).padStart(6, '0');
    request.challenge = token();
  } else if (verifying) {
    if (typeof body.challenge !== 'string' || !TOKEN.test(body.challenge) ||
        typeof body.code !== 'string' || !/^\d{6}$/.test(body.code)) {
      return failure(401, 'invalid_code');
    }
    request.challenge = body.challenge;
    request.code = body.code;
    session = token();
    request.sessionHash = digest('session:' + session);
  } else {
    const bearer = /^Bearer ([a-f0-9]{64})$/.exec(authorization || '');
    if (!bearer) return failure(401, 'expired_session');
    request.sessionHash = digest('session:' + bearer[1]);
  }

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: AbortSignal.timeout(18000),
      cache: 'no-store',
    });
    if (!response.ok) return failure(502, 'unavailable');
    const data = await response.json();
    if (data?.ok !== true) {
      if (data?.error === 'limited') return failure(429, 'limited');
      if (verifying && data?.error === 'invalid_code') return failure(401, 'invalid_code');
      if (action === 'progress' || action === 'refresh') {
        if (data?.error === 'expired_session') return failure(401, 'expired_session');
        if (data?.error === 'missing') return failure(404, 'missing');
      }
      return failure(503, 'unavailable');
    }
    if (initiating && data.result === 'accepted') {
      return { status: 202, body: { ok: true, challenge: request.challenge } };
    }
    if (action === 'recover-verify' && data.result === 'references' && Array.isArray(data.references)) {
      const references = data.references.flatMap(row => {
        const parsed = parseTrackingId(row?.enquiryId);
        if (!parsed || typeof row.selectedService !== 'string' || typeof row.submittedDate !== 'string') return [];
        return [{ enquiryId: parsed.id, selectedService: row.selectedService, submittedDate: row.submittedDate }];
      });
      return { status: 200, body: { ok: true, references } };
    }
    if (action === 'verify' && data.result === 'verified' && Number.isSafeInteger(data.expires)) {
      const expiresIn = Math.min(600000, data.expires - Date.now());
      if (expiresIn <= 0) return failure(401, 'expired_session');
      return { status: 200, body: { ok: true, session, expiresIn } };
    }
    if ((action === 'progress' || action === 'refresh') && data.result === 'progress') {
      const progress = publicProgress(data.progress, id);
      if (progress) return { status: 200, body: { ok: true, progress } };
    }
  } catch {
    // Never log a provider response, authorization header, code or request body.
  }
  return failure(502, 'unavailable');
}

export async function trackingHandler(req, res, action, clientIp) {
  res.setHeader('Cache-Control', 'private, no-store');
  const reject = (status) => res.status(status).json({ ok: false, error: 'invalid_request' });
  if (req.method !== 'POST') return reject(405);
  if (!/^application\/json(?:;|$)/i.test(req.headers['content-type'] || '')) return reject(415);
  const origin = req.headers.origin;
  const origins = (process.env.ALLOWED_ORIGINS || '').split(',').map(o => o.trim().replace(/\/$/, ''));
  if (origin && !origins.includes(origin) && origin !== 'https://' + req.headers.host &&
      origin !== 'http://' + req.headers.host) return reject(403);
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body || Buffer.byteLength(JSON.stringify(body)) > 1024) return reject(400);
    const result = await processTracking({
      body, action, authorization: req.headers.authorization, clientIp: clientIp || 'unknown',
    });
    return res.status(result.status).json(result.body);
  } catch {
    return reject(400);
  }
}
