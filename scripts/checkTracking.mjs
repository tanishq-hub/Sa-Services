// Read only deployment flags. Do not print credentials, response bodies or URLs.
import { config } from 'dotenv';

config({ quiet: true });
const env = process.env;
const url = env.APPS_SCRIPT_WEBHOOK_URL?.trim();
const secret = env.APPS_SCRIPT_SECRET?.trim();
const trackingSecret = env.TRACKING_SECRET?.trim();
const spreadsheetId = env.GOOGLE_SPREADSHEET_ID?.trim();

if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url) ||
    !secret || !spreadsheetId || !/^[a-f0-9]{64}$/.test(trackingSecret) || trackingSecret === secret) {
  console.error('Check the webhook URL, sheet ID and two independent secrets in the server environment.');
  process.exit(1);
}

const flags = ['keyConfigured', 'keyMatches', 'workbookMatches', 'providerEnabled', 'mailAvailable', 'editTrigger', 'monthlyTrigger'];
try {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, trackingSecret, spreadsheetId, trackingAction: 'readiness' }),
    signal: AbortSignal.timeout(30000),
  });
  const data = await response.json();
  if (!response.ok || !data?.ok || !flags.every(name => typeof data.checks?.[name] === 'boolean')) {
    throw new Error();
  }
  for (const name of flags) {
    console.log(data.checks[name] ? 'PASS' : 'CHECK', name);
    if (!data.checks[name]) process.exitCode = 1;
  }
} catch {
  console.error('No authenticated status report. Check the deployed version, access settings and webhook secret.');
  process.exitCode = 1;
}
