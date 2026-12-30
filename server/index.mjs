import dotenv from 'dotenv';
import express from 'express';
import { trackingHandler } from './trackingService.mjs';
import { isOriginAllowed, processEnquirySubmission } from './enquiryService.mjs';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5050);

app.set('trust proxy', 1);
app.all('/api/tracking/:action', express.json({ limit: '1kb' }), (req, res) =>
  trackingHandler(req, res, req.params.action, req.socket.remoteAddress),
);
app.use('/api/tracking', (err, req, res, next) => {
  res.set('Cache-Control', 'private, no-store').status(400).json({ ok: false, error: 'invalid_request' });
});
app.use(express.json({ limit: '64kb' }));

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin && isOriginAllowed(origin, host)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    integration: 'google-sheets-apps-script',
    configured: Boolean(process.env.APPS_SCRIPT_WEBHOOK_URL),
  });
});

app.post('/api/enquiries', async (req, res) => {
  const result = await processEnquirySubmission({
    body: req.body,
    origin: req.headers.origin,
    host: req.headers.host,
    clientIp: req.ip || req.socket?.remoteAddress || 'unknown',
  });
  res.status(result.status).json(result.body);
});

app.listen(PORT, () => {
  console.log(`[SA Services API] Enquiry gateway listening on http://localhost:${PORT}`);
});
