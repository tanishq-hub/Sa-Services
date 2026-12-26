import crypto from 'node:crypto';
import dotenv from 'dotenv';
import express from 'express';
import cookieParser from 'cookie-parser';
import { connectToMongo, getMongoStatus, isMongoConnected } from './db.mjs';
import {
  hashPassword,
  requireAdmin,
  SESSION_COOKIE,
  SESSION_TTL_MS,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
} from './auth.mjs';
import {
  AdminUser,
  APPLICATION_STATUSES,
  Application,
  Article,
  BankingPartner,
  Enquiry,
  LenderOffer,
  ServiceConfig,
} from './models/index.mjs';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5050);

app.use(express.json({ limit: '256kb' }));
app.use(cookieParser());

function requireDb(_req, res, next) {
  if (!isMongoConnected()) {
    return res.status(503).json({
      error:
        'Database connection is unavailable. Configure MONGODB_URI and ensure MongoDB is running.',
    });
  }
  next();
}

function generateReference(prefix) {
  const year = new Date().getFullYear();
  const code = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${prefix}-${year}-${code}`;
}

function normalizePhone(phone) {
  return String(phone || '').replace(/\D/g, '').slice(-10);
}

function containsSensitiveCredentials(text) {
  const str = String(text || '');
  // Reject obvious PAN (ABCDE1234F) or 12-digit Aadhaar patterns in free-text fields
  const panPattern = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
  const aadhaarPattern = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  return panPattern.test(str) || aadhaarPattern.test(str);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, mongo: getMongoStatus() });
});

// Public read endpoints
app.get('/api/lenders', async (_req, res) => {
  if (!isMongoConnected()) return res.status(503).json({ error: 'MongoDB not connected.' });
  const lenders = await LenderOffer.find({ active: true }).sort({ interestRate: 1 }).lean();
  res.json({ lenders });
});

app.get('/api/services', async (_req, res) => {
  if (!isMongoConnected()) return res.status(503).json({ error: 'MongoDB not connected.' });
  const services = await ServiceConfig.find({ active: true }).sort({ number: 1 }).lean();
  res.json({ services });
});

app.get('/api/partners', async (_req, res) => {
  if (!isMongoConnected()) return res.status(503).json({ error: 'MongoDB not connected.' });
  const partners = await BankingPartner.find({ active: true }).sort({ name: 1 }).lean();
  res.json({ partners });
});

app.get('/api/articles', async (_req, res) => {
  if (!isMongoConnected()) return res.status(503).json({ error: 'MongoDB not connected.' });
  const articles = await Article.find({ published: true }).sort({ publishedAt: -1 }).lean();
  res.json({ articles });
});

// Public Enquiry / Callback submission
app.post('/api/enquiries', requireDb, async (req, res) => {
  const { fullName, mobile, email, service, message, type, consent } = req.body || {};

  if (!fullName?.trim() || !mobile?.trim() || !email?.trim() || !service?.trim()) {
    return res.status(400).json({ error: 'Full name, mobile, email, and service are required.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (consent !== true) {
    return res.status(400).json({ error: 'Customer consent is required.' });
  }
  if (containsSensitiveCredentials(message)) {
    return res.status(400).json({
      error: 'Please do not enter Aadhaar, PAN, or confidential credentials in public forms.',
    });
  }

  const enquiry = await Enquiry.create({
    referenceId: generateReference('ENQ'),
    fullName: fullName.trim(),
    mobile: mobile.trim(),
    email: email.trim().toLowerCase(),
    service: service.trim(),
    message: String(message || '').trim(),
    type: type === 'callback' ? 'callback' : 'enquiry',
    consent: true,
  });

  res.status(201).json({
    referenceId: enquiry.referenceId,
    createdAt: enquiry.createdAt,
  });
});

// Public 5-Step Loan Application Submission
app.post('/api/applications', requireDb, async (req, res) => {
  const { service, requirements, contact, consent } = req.body || {};

  if (!service?.trim()) {
    return res.status(400).json({ error: 'Please select a financial service.' });
  }
  if (
    !requirements ||
    typeof requirements.amount !== 'number' ||
    requirements.amount < 10000 ||
    typeof requirements.tenureYears !== 'number' ||
    requirements.tenureYears < 1 ||
    !['salaried', 'self-employed', 'business'].includes(requirements.employmentType) ||
    !requirements.city?.trim()
  ) {
    return res.status(400).json({ error: 'Valid loan requirements and city are required.' });
  }
  if (
    !contact?.fullName?.trim() ||
    normalizePhone(contact?.mobile).length < 10 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(contact?.email || '').trim())
  ) {
    return res.status(400).json({ error: 'Valid contact name, 10-digit mobile, and email are required.' });
  }
  if (consent?.accepted !== true) {
    return res.status(400).json({ error: 'Explicit privacy consent is required before submission.' });
  }
  if (containsSensitiveCredentials(requirements.notes)) {
    return res.status(400).json({
      error: 'Please do not include Aadhaar, PAN, or bank credentials in application notes.',
    });
  }

  const referenceNumber = generateReference('SA');
  const application = await Application.create({
    referenceNumber,
    service: service.trim(),
    requirements: {
      amount: requirements.amount,
      tenureYears: requirements.tenureYears,
      employmentType: requirements.employmentType,
      city: requirements.city.trim(),
      notes: String(requirements.notes || '').trim(),
    },
    contact: {
      fullName: contact.fullName.trim(),
      mobile: contact.mobile.trim(),
      email: contact.email.trim().toLowerCase(),
    },
    consent: {
      accepted: true,
      acceptedAt: new Date(),
      policyVersion: '2026-v1',
    },
    status: 'Enquiry Received',
    assignedConsultant: 'Unassigned',
    timeline: [
      {
        status: 'Enquiry Received',
        note: 'Application logged securely in SA Services consultancy queue.',
        updatedAt: new Date(),
      },
    ],
  });

  res.status(201).json({
    referenceNumber: application.referenceNumber,
    status: application.status,
    submittedAt: application.createdAt,
  });
});

// Public Application Status Tracker (requires matching reference + registered mobile or email)
app.get('/api/applications/track', requireDb, async (req, res) => {
  const ref = String(req.query.ref || '').trim().toUpperCase();
  const contact = String(req.query.contact || '').trim();

  if (!ref || !contact) {
    return res.status(400).json({
      error: 'Reference number and registered mobile number or email are required.',
    });
  }

  const application = await Application.findOne({ referenceNumber: ref }).lean();
  if (!application) {
    return res.status(404).json({ error: 'No matching application found.' });
  }

  const normalizedQueryPhone = normalizePhone(contact);
  const matchesPhone =
    normalizedQueryPhone.length >= 10 &&
    normalizePhone(application.contact.mobile) === normalizedQueryPhone;
  const matchesEmail = application.contact.email === contact.toLowerCase();

  if (!matchesPhone && !matchesEmail) {
    return res.status(403).json({
      error: 'Contact verification did not match the registered mobile number or email.',
    });
  }

  res.json({
    application: {
      referenceNumber: application.referenceNumber,
      service: application.service,
      applicantName: application.contact.fullName,
      amount: application.requirements.amount,
      tenureYears: application.requirements.tenureYears,
      status: application.status,
      assignedConsultant: application.assignedConsultant,
      timeline: application.timeline,
      updatedAt: application.updatedAt,
    },
  });
});

// =========================================================================
// ADMIN AUTHENTICATION & MANAGEMENT ROUTES
// =========================================================================
app.post('/api/admin/login', requireDb, async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  const admin = await AdminUser.findOne({ email: String(email).trim().toLowerCase() }).lean();
  if (!admin || !verifyPassword(String(password), admin.passwordHash)) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = signSessionToken({
    sub: String(admin._id),
    email: admin.email,
    name: admin.name,
    role: admin.role,
  });

  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SESSION_TTL_MS,
  });

  res.json({ user: { email: admin.email, name: admin.name, role: admin.role } });
});

app.post('/api/admin/logout', (_req, res) => {
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});

app.get('/api/admin/me', (req, res) => {
  const session = verifySessionToken(req.cookies?.[SESSION_COOKIE]);
  if (!session) return res.status(401).json({ error: 'Not authenticated.' });
  res.json({ user: { email: session.email, name: session.name, role: session.role } });
});

app.get('/api/admin/analytics', requireDb, requireAdmin, async (_req, res) => {
  const [totalApplications, totalEnquiries, totalCallbacks, totalLenders, statusBreakdown] =
    await Promise.all([
      Application.countDocuments(),
      Enquiry.countDocuments({ type: 'enquiry' }),
      Enquiry.countDocuments({ type: 'callback' }),
      LenderOffer.countDocuments({ active: true }),
      Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    ]);

  res.json({
    totalApplications,
    totalEnquiries,
    totalCallbacks,
    totalLenders,
    statusBreakdown,
  });
});

app.get('/api/admin/applications', requireDb, requireAdmin, async (_req, res) => {
  const applications = await Application.find().sort({ createdAt: -1 }).lean();
  res.json({ applications });
});

app.patch('/api/admin/applications/:id', requireDb, requireAdmin, async (req, res) => {
  const { status, assignedConsultant, note } = req.body || {};
  const application = await Application.findById(req.params.id);
  if (!application) return res.status(404).json({ error: 'Application not found.' });

  if (status && APPLICATION_STATUSES.includes(status)) {
    application.status = status;
    application.timeline.push({
      status,
      note: String(note || `Status updated to ${status}.`),
      updatedAt: new Date(),
    });
  }
  if (typeof assignedConsultant === 'string' && assignedConsultant.trim()) {
    application.assignedConsultant = assignedConsultant.trim();
  }

  await application.save();
  res.json({ application });
});

app.get('/api/admin/enquiries', requireDb, requireAdmin, async (_req, res) => {
  const enquiries = await Enquiry.find().sort({ createdAt: -1 }).lean();
  res.json({ enquiries });
});

app.patch('/api/admin/enquiries/:id', requireDb, requireAdmin, async (req, res) => {
  const { status, assignedConsultant } = req.body || {};
  const update = {};
  if (['New', 'Contacted', 'Closed'].includes(status)) update.status = status;
  if (typeof assignedConsultant === 'string') update.assignedConsultant = assignedConsultant.trim();
  const enquiry = await Enquiry.findByIdAndUpdate(req.params.id, update, { new: true }).lean();
  if (!enquiry) return res.status(404).json({ error: 'Enquiry not found.' });
  res.json({ enquiry });
});

app.get('/api/admin/lenders', requireDb, requireAdmin, async (_req, res) => {
  const lenders = await LenderOffer.find().sort({ lastUpdated: -1 }).lean();
  res.json({ lenders });
});

app.post('/api/admin/lenders', requireDb, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const created = await LenderOffer.create({
    bankName: String(body.bankName || '').trim(),
    bankCode: String(body.bankCode || '').trim().toUpperCase(),
    category: String(body.category || '').trim(),
    interestRate: Number(body.interestRate),
    processingFee: String(body.processingFee || '').trim(),
    minAmount: Number(body.minAmount),
    maxAmount: Number(body.maxAmount),
    minTenure: Number(body.minTenure),
    maxTenure: Number(body.maxTenure),
    prepaymentConditions: String(body.prepaymentConditions || '').trim(),
    generalEligibility: String(body.generalEligibility || '').trim(),
    active: body.active !== false,
    lastUpdated: new Date(),
  });
  res.status(201).json({ lender: created });
});

app.delete('/api/admin/lenders/:id', requireDb, requireAdmin, async (req, res) => {
  await LenderOffer.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});

app.get('/api/admin/services', requireDb, requireAdmin, async (_req, res) => {
  const services = await ServiceConfig.find().sort({ number: 1 }).lean();
  res.json({ services });
});

app.post('/api/admin/services', requireDb, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const created = await ServiceConfig.findOneAndUpdate(
    { slug: String(body.slug || '').trim() },
    {
      slug: String(body.slug || '').trim(),
      number: String(body.number || '').trim(),
      label: String(body.label || '').trim(),
      value: String(body.value || '').trim(),
      description: String(body.description || '').trim(),
      active: body.active !== false,
    },
    { upsert: true, new: true },
  );
  res.status(201).json({ service: created });
});

app.get('/api/admin/partners', requireDb, requireAdmin, async (_req, res) => {
  const partners = await BankingPartner.find().sort({ name: 1 }).lean();
  res.json({ partners });
});

app.post('/api/admin/partners', requireDb, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const partner = await BankingPartner.findOneAndUpdate(
    { code: String(body.code || '').trim().toUpperCase() },
    {
      name: String(body.name || '').trim(),
      code: String(body.code || '').trim().toUpperCase(),
      verified: body.verified !== false,
      active: body.active !== false,
    },
    { upsert: true, new: true },
  );
  res.status(201).json({ partner });
});

app.get('/api/admin/articles', requireDb, requireAdmin, async (_req, res) => {
  const articles = await Article.find().sort({ publishedAt: -1 }).lean();
  res.json({ articles });
});

app.post('/api/admin/articles', requireDb, requireAdmin, async (req, res) => {
  const body = req.body || {};
  const article = await Article.findOneAndUpdate(
    { slug: String(body.slug || '').trim() },
    {
      slug: String(body.slug || '').trim(),
      title: String(body.title || '').trim(),
      category: String(body.category || 'Personal Finance').trim(),
      publishedAt: String(body.publishedAt || new Date().toISOString().slice(0, 10)),
      summary: String(body.summary || '').trim(),
      sections: Array.isArray(body.sections) ? body.sections : [],
      calculatorRoute: String(body.calculatorRoute || '/tools'),
      calculatorLabel: String(body.calculatorLabel || 'Open Calculator'),
      published: body.published !== false,
    },
    { upsert: true, new: true },
  );
  res.status(201).json({ article });
});

async function seedAdminAccount() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword || !isMongoConnected()) return;

  const existing = await AdminUser.findOne({ email: adminEmail.toLowerCase() });
  if (!existing) {
    await AdminUser.create({
      email: adminEmail.toLowerCase(),
      name: process.env.ADMIN_NAME || 'SA Services Admin',
      role: 'admin',
      passwordHash: hashPassword(adminPassword),
    });
    console.log(`[SA Services API] Seeded admin account for ${adminEmail}`);
  }
}

async function start() {
  await connectToMongo();
  await seedAdminAccount();
  app.listen(PORT, () => {
    console.log(`[SA Services API] Listening on http://localhost:${PORT}`);
  });
}

start();
