import { trackingHandler } from '../../server/trackingService.mjs';

export default function handler(req, res) {
  const ip = String(req.headers['x-vercel-forwarded-for'] || '').split(',')[0].trim();
  return trackingHandler(req, res, req.query.action, ip || req.socket?.remoteAddress);
}
