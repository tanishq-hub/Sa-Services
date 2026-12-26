import mongoose from 'mongoose';

export const APPLICATION_STATUSES = [
  'Enquiry Received',
  'Consultant Assigned',
  'Documents Pending',
  'Under Review',
  'Submitted to Lender',
  'Lender Decision Received',
  'Completed',
];

const applicationSchema = new mongoose.Schema(
  {
    referenceNumber: { type: String, required: true, unique: true, index: true },
    service: { type: String, required: true, trim: true },
    requirements: {
      amount: { type: Number, required: true, min: 10000 },
      tenureYears: { type: Number, required: true, min: 1, max: 35 },
      employmentType: {
        type: String,
        enum: ['salaried', 'self-employed', 'business'],
        required: true,
      },
      city: { type: String, required: true, trim: true },
      notes: { type: String, default: '', trim: true },
    },
    contact: {
      fullName: { type: String, required: true, trim: true },
      mobile: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true, lowercase: true },
    },
    consent: {
      accepted: { type: Boolean, required: true },
      acceptedAt: { type: Date, required: true },
      policyVersion: { type: String, default: '2026-v1' },
    },
    status: {
      type: String,
      enum: APPLICATION_STATUSES,
      default: 'Enquiry Received',
    },
    assignedConsultant: { type: String, default: 'Unassigned', trim: true },
    timeline: [
      {
        status: { type: String, required: true },
        note: { type: String, default: '' },
        updatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

const enquirySchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, unique: true },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    service: { type: String, required: true, trim: true },
    message: { type: String, default: '', trim: true },
    type: { type: String, enum: ['enquiry', 'callback'], default: 'enquiry' },
    consent: { type: Boolean, required: true },
    status: { type: String, enum: ['New', 'Contacted', 'Closed'], default: 'New' },
    assignedConsultant: { type: String, default: 'Unassigned', trim: true },
  },
  { timestamps: true },
);

const lenderOfferSchema = new mongoose.Schema(
  {
    bankName: { type: String, required: true, trim: true },
    bankCode: { type: String, required: true, trim: true, uppercase: true },
    category: { type: String, required: true, trim: true },
    interestRate: { type: Number, required: true, min: 0, max: 40 },
    processingFee: { type: String, required: true, trim: true },
    minAmount: { type: Number, required: true, min: 0 },
    maxAmount: { type: Number, required: true, min: 0 },
    minTenure: { type: Number, required: true, min: 1 },
    maxTenure: { type: Number, required: true, min: 1 },
    prepaymentConditions: { type: String, required: true, trim: true },
    generalEligibility: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true },
    lastUpdated: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

const serviceConfigSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    number: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const bankingPartnerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    verified: { type: Boolean, default: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const articleSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    publishedAt: { type: String, required: true },
    readTime: { type: String, default: '4 min read' },
    summary: { type: String, required: true },
    sections: [
      {
        heading: { type: String, required: true },
        body: { type: String, required: true },
      },
    ],
    calculatorRoute: { type: String, default: '/tools' },
    calculatorLabel: { type: String, default: 'Open Calculator' },
    relatedSlugs: [{ type: String }],
    published: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const adminUserSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['admin', 'consultant'], default: 'admin' },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

export const Application =
  mongoose.models.Application || mongoose.model('Application', applicationSchema);
export const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema);
export const LenderOffer =
  mongoose.models.LenderOffer || mongoose.model('LenderOffer', lenderOfferSchema);
export const ServiceConfig =
  mongoose.models.ServiceConfig || mongoose.model('ServiceConfig', serviceConfigSchema);
export const BankingPartner =
  mongoose.models.BankingPartner || mongoose.model('BankingPartner', bankingPartnerSchema);
export const Article = mongoose.models.Article || mongoose.model('Article', articleSchema);
export const AdminUser =
  mongoose.models.AdminUser || mongoose.model('AdminUser', adminUserSchema);
