import member02Portrait from '../../Team Images/CA Santosh Kumar Yadav.png';

export interface ServiceFaq {
  question: string;
  answer: string;
}

export interface ServiceItem {
  id: string;
  slug: string;
  number: string;
  label: string;
  value: string;
  description: string;
  overview: string;
  eligibility: string[];
  documents: string[];
  calculatorId: string;
  calculatorLabel: string;
  faqs: ServiceFaq[];
}

export interface PillarItem {
  number: string;
  title: string;
  description: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface KnowledgeArticle {
  slug: string;
  title: string;
  category:
    | 'Personal Finance'
    | 'Home Loans'
    | 'Business Finance'
    | 'Credit Score Awareness'
    | 'Investment Education'
    | 'Taxation'
    | 'Financial Planning';
  publishedAt: string;
  readTime: string;
  summary: string;
  sections: { heading: string; body: string }[];
  calculatorRoute: string;
  calculatorLabel: string;
  relatedSlugs: string[];
}

export interface FutureIntegrationSpec {
  id: string;
  title: string;
  description: string;
  status: 'planned';
  complianceNote: string;
}

export interface TeamMember {
  id: string;
  name: string;
  designation?: 'Director' | 'Chartered Accountant';
  photoUrl?: string;
  photoAlt: string;
  biography: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'director',
    name: 'SA Services Leadership',
    designation: 'Director',
    photoAlt: 'SA Services Director portrait',
    biography:
      'Directs client advisory strategy and institutional coordination at SA Services, drawing on over 15 years of financial industry experience across retail, property, and corporate solutions. Focused on clarity, transparent documentation readiness, and enduring client relationships, every engagement aligns borrowing capacity, business cash flows, and multi-segment financial planning under one dedicated consultancy roof.',
  },
  {
    id: 'chartered-accountant',
    name: 'CA Suresh Kumar Yadav',
    designation: 'Chartered Accountant',
    photoUrl: member02Portrait,
    photoAlt: 'CA Suresh Kumar Yadav portrait',
    biography:
      'With 20+ years of professional experience in taxation, accounting, and financial structuring, CA Suresh Kumar Yadav leads taxation, accounting, and financial advisory guidance at SA Services. Supporting individuals, professionals, and growing enterprises across direct taxation, audited financial reporting, and institutional credit assessment preparation, his approach translates complex regulatory and balance-sheet considerations into clear, compliant, and actionable financial decisions.',
  },
  {
    id: 'advisory-credit',
    name: 'SA Services Credit Advisory',
    photoAlt: 'SA Services credit advisory team portrait',
    biography:
      'Supports SA Services residential and commercial credit advisory workflows across home loans, loans against property, and balance transfer evaluations. Working closely with applicants from preliminary eligibility estimation through lender documentation and coordination, the focus remains on simplifying institutional criteria, keeping processing organised, and ensuring clients understand terms clearly at every step.',
  },
  {
    id: 'advisory-planning',
    name: 'SA Services Advisory Desk',
    photoAlt: 'SA Services advisory desk portrait',
    biography:
      'Supports SA Services personalised financial planning, protection, and investment consultancy initiatives for individuals and families. By reviewing existing obligations alongside long-term liquidity and protection goals, each client recommendation is structured around transparent calculations, disciplined risk awareness, and steady follow-through under one comprehensive financial consultancy framework.',
  },
];

export const CREDIBILITY_ITEMS: string[] = [
  'Established in 2018',
  'Multi-Segment Consultancy',
  'Personalised Financial Guidance',
  'Customer-Focused Approach',
];

export const SERVICES: ServiceItem[] = [
  {
    id: 'personal-loans',
    slug: 'personal-loans',
    number: '01',
    label: 'Personal Loans',
    value: 'Personal Loans',
    description:
      'Structured advisory on unsecured personal credit facilities, obligation consolidation, and flexible repayment tenures.',
    overview:
      'SA Services helps salaried professionals and self-employed individuals evaluate personal credit options for medical needs, family milestones, education support, or debt consolidation without unnecessary friction.',
    eligibility: [
      'Salaried or self-employed applicant within standard institutional age criteria (typically 21–60 years).',
      'Stable monthly income and manageable existing EMI-to-income obligations.',
      'Satisfactory repayment history and verifiable residential/employment records.',
    ],
    documents: [
      'Standard identity and address verification (submitted directly to the authorised institution).',
      'Recent salary slips or income tax returns and bank account statements.',
      'Employment or business continuity proof.',
    ],
    calculatorId: 'personal-emi',
    calculatorLabel: 'Personal Loan EMI Calculator',
    faqs: [
      {
        question: 'How does SA Services help with Personal Loans?',
        answer:
          'We evaluate your income profile and existing obligations first, then help you compare suitable lender structures and prepare complete documentation.',
      },
      {
        question: 'Is personal loan approval guaranteed?',
        answer:
          'No. Final sanction, interest rate, and tenure depend strictly on the lending institution’s credit evaluation.',
      },
    ],
  },
  {
    id: 'business-loans',
    slug: 'business-loans',
    number: '02',
    label: 'Business Loans',
    value: 'Business Loans',
    description:
      'Working capital facilities, term loans, and enterprise expansion funding aligned with your cash-flow cycle.',
    overview:
      'We advise proprietors, partnerships, LLPs, and private limited companies on working capital lines, equipment financing, and growth capital structured around business turnover and seasonality.',
    eligibility: [
      'Active business vintage meeting institutional minimum operating history.',
      'Audited or certified financial statements, GST filings, and steady banking turnover.',
      'Clean commercial and promoter credit standing.',
    ],
    documents: [
      'Business registration, partnership deed, or incorporation records.',
      'Financial statements, GST summaries, and primary current account statements.',
      'Promoter identity and address verification (handled securely during institutional processing).',
    ],
    calculatorId: 'business-emi',
    calculatorLabel: 'Business Loan EMI Calculator',
    faqs: [
      {
        question: 'Can new enterprises apply for business funding?',
        answer:
          'Eligibility varies significantly by lender and product type. A consultant can review your business vintage and recommend realistic options.',
      },
    ],
  },
  {
    id: 'home-loans',
    slug: 'home-loans',
    number: '03',
    label: 'Home Loans',
    value: 'Home Loans',
    description:
      'End-to-end guidance for residential purchases, home construction, and existing housing facility balance transfers.',
    overview:
      'From initial borrowing-capacity estimation to property legal/technical coordination and balance transfer assessments, SA Services simplifies long-tenure residential financing.',
    eligibility: [
      'Salaried, professional, or self-employed applicants with verifiable repayment capacity.',
      'Co-applicant options available to strengthen combined household eligibility.',
      'Clear property title and approved construction documentation.',
    ],
    documents: [
      'Income verification (salary slips, Form 16, or ITRs with financials).',
      'Property agreement, title chain, and approved building plan copies.',
      'Existing loan statement and sanction letter (for balance transfers).',
    ],
    calculatorId: 'home-emi',
    calculatorLabel: 'Home Loan EMI Calculator',
    faqs: [
      {
        question: 'Should I check a balance transfer on an existing Home Loan?',
        answer:
          'You can use our Balance Transfer Calculator to estimate whether rate differences outweigh switching fees over your remaining tenure.',
      },
    ],
  },
  {
    id: 'loan-against-property',
    slug: 'loan-against-property',
    number: '04',
    label: 'Loan Against Property',
    value: 'Loan Against Property',
    description:
      'Capital unlocking against residential or commercial real estate with transparent valuation and tenure planning.',
    overview:
      'Unlock long-term liquidity against self-occupied, rented, or commercial property for business expansion, restructuring high-cost debt, or major capital commitments.',
    eligibility: [
      'Marketable residential or commercial property with clear, unencumbered title.',
      'Demonstrable cash flow or rental/business income supporting proposed EMI.',
    ],
    documents: [
      'Property ownership deeds, municipal tax receipts, and occupancy records.',
      'Income and banking records for the primary applicant and co-owners.',
    ],
    calculatorId: 'lap-emi',
    calculatorLabel: 'LAP EMI Calculator',
    faqs: [
      {
        question: 'What property types are typically considered?',
        answer:
          'Residential flats, independent houses, and select commercial properties subject to the lender’s technical and legal assessment.',
      },
    ],
  },
  {
    id: 'insurance-solutions',
    slug: 'insurance-solutions',
    number: '05',
    label: 'Insurance Solutions',
    value: 'Insurance Solutions',
    description:
      'Objective protection advisory spanning term life, family health, and commercial asset coverage.',
    overview:
      'Protect household stability and business continuity with structured life, health, and liability protection aligned with dependents, liabilities, and inflation.',
    eligibility: [
      'Individual, family floater, or corporate group coverage tailored to age and underwriting guidelines.',
      'Transparent disclosure of health and occupation details during policy issuance.',
    ],
    documents: [
      'Standard proposer identity and age proof.',
      'Income proof (for higher sum-assured term plans) and medical evaluation where requested by the insurer.',
    ],
    calculatorId: 'compound-interest',
    calculatorLabel: 'Compound Interest Calculator',
    faqs: [
      {
        question: 'How do you help evaluate coverage amounts?',
        answer:
          'We review existing liabilities, household expenses, and dependents to outline appropriate protection ranges.',
      },
    ],
  },
  {
    id: 'investment-services',
    slug: 'investment-services',
    number: '06',
    label: 'Investment Services',
    value: 'Investment Services',
    description:
      'Disciplined portfolio structuring and long-term wealth planning aligned with your risk horizon.',
    overview:
      'Goal-based investment guidance designed around time horizon, liquidity needs, and balanced asset allocation—helping clients plan systematically for retirement, education, and reserves.',
    eligibility: [
      'Available to resident individuals, families, and corporate treasuries with compliant KYC.',
    ],
    documents: [
      'Standard KYC and bank mandate verification completed through regulated platforms.',
    ],
    calculatorId: 'sip',
    calculatorLabel: 'SIP Calculator',
    faqs: [
      {
        question: 'Are investment returns guaranteed?',
        answer:
          'Market-linked investments carry risk and returns are not guaranteed. Calculator outputs are purely illustrative.',
      },
    ],
  },
  {
    id: 'taxation-planning',
    slug: 'taxation-planning',
    number: '07',
    label: 'Taxation & Planning',
    value: 'Taxation and Financial Planning',
    description:
      'Practical tax structuring, compliance readiness, and personal financial planning for individuals and firms.',
    overview:
      'Integrated cash-flow planning, deduction optimisation, advance tax awareness, and financial record readiness for salaried individuals, consultants, and MSMEs.',
    eligibility: [
      'Individuals, HUFs, professionals, and small-to-medium enterprises seeking structured annual planning.',
    ],
    documents: [
      'Income summaries, investment proofs, and prior financial year statements.',
    ],
    calculatorId: 'fd',
    calculatorLabel: 'Fixed Deposit Calculator',
    faqs: [
      {
        question: 'When should annual tax planning start?',
        answer:
          'Beginning at the start of the financial year allows smoother cash-flow allocation instead of last-quarter decisions.',
      },
    ],
  },
  {
    id: 'corporate-consultancy',
    slug: 'corporate-consultancy',
    number: '08',
    label: 'Corporate Consultancy',
    value: 'Corporate Financial Consultancy',
    description:
      'Dedicated institutional advisory for debt restructuring, multi-bank coordination, and corporate credit lines.',
    overview:
      'Bespoke corporate debt advisory covering project finance, working capital enhancement, covenant review, and structured balance-sheet optimisation.',
    eligibility: [
      'Established corporate entities and mid-market enterprises with audited financials.',
    ],
    documents: [
      'Three-year audited balance sheets, CMA projections, shareholding structure, and existing sanction facilities.',
    ],
    calculatorId: 'business-emi',
    calculatorLabel: 'Business Loan EMI Calculator',
    faqs: [
      {
        question: 'Does SA Services coordinate multi-lender proposals?',
        answer:
          'Yes, our corporate advisory desk assists with financial information memorandums and structured institution coordination.',
      },
    ],
  },
];

export const WHY_CHOOSE_ITEMS: PillarItem[] = [
  {
    number: '01',
    title: 'Personalised Financial Guidance',
    description:
      'Recommendations shaped around your financial profile, cash flow, and documentation readiness.',
  },
  {
    number: '02',
    title: 'Comprehensive Financial Solutions',
    description:
      'Coordinated consultancy across personal, business, property, insurance, and corporate requirements.',
  },
  {
    number: '03',
    title: 'Transparent Processes',
    description:
      'Clear explanation of terms, institutional criteria, and timelines before any formal step.',
  },
  {
    number: '04',
    title: 'Professional Consultancy',
    description:
      'Experienced support in preparing clean documentation and comparing institutional structures.',
  },
  {
    number: '05',
    title: 'Customer-Focused Approach',
    description:
      'Dedicated points of contact who keep your requirements moving without unnecessary friction.',
  },
  {
    number: '06',
    title: 'Long-Term Relationships',
    description:
      'Ongoing support beyond initial placement as your personal or business needs evolve.',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What financial consultancy services does SA Services provide?',
    answer:
      'We advise across Personal Loans, Business Loans, Home Loans, Loan Against Property, Insurance Solutions, Investment Services, Taxation & Financial Planning, and Corporate Financial Consultancy.',
  },
  {
    question: 'How does the preliminary Loan Eligibility Checker work?',
    answer:
      'It estimates indicative borrowing capacity using your monthly net income, existing EMI obligations, and preferred tenure. Actual eligibility always depends on lender verification.',
  },
  {
    question: 'What general documents are typically required?',
    answer:
      'Standard identity/address verification, income or financial statements, and property or business records depending on the selected segment. Never submit Aadhaar, PAN, or bank passwords on public forms.',
  },
  {
    question: 'How does the enquiry and consultation process work?',
    answer:
      'Estimate eligibility or explore services, submit your enquiry to receive a unique Enquiry ID (such as SA-202612-0001), and our consultancy team will contact you to guide documentation and next steps.',
  },
  {
    question: 'Are the financial calculators free to use?',
    answer:
      'Yes. All 13 loan and investment calculators on SA Services run instantaneously for planning and comparison purposes.',
  },
  {
    question: 'How can I follow up on a submitted enquiry?',
    answer:
      'Keep your Enquiry ID (for example SA-202612-0001) handy when calling or messaging our consultancy desk so our team can assist you promptly.',
  },
];

export interface InstitutionLogo {
  name: string;
  logoPath: string;
}

export const VERIFIED_BANKING_PARTNERS = [
  { name: 'HDFC Bank', code: 'HDFC' },
  { name: 'ICICI Bank', code: 'ICICI' },
  { name: 'SBI', code: 'SBI' },
  { name: 'Axis Bank', code: 'AXIS' },
  { name: 'Kotak Bank', code: 'KOTAK' },
  { name: 'IndusInd Bank', code: 'INDUSIND' },
  { name: 'YES BANK', code: 'YES' },
];

// Active verified Indian banking and financial institutions directory
// (deduplicated; merged/discontinued entities such as Capital First, DHFL, HDFC Ltd.,
// and retail Citibank India omitted; Indiabulls updated to Sammaan Capital).
export const FINANCIAL_INSTITUTION_DIRECTORY: InstitutionLogo[] = [
  { name: 'State Bank of India', logoPath: '/logos/sbi.svg' },
  { name: 'HDFC Bank', logoPath: '/logos/hdfc-bank.svg' },
  { name: 'ICICI Bank', logoPath: '/logos/icici-bank.svg' },
  { name: 'Axis Bank', logoPath: '/logos/axis-bank.svg' },
  { name: 'Kotak Mahindra Bank', logoPath: '/logos/kotak-mahindra-bank.svg' },
  { name: 'IndusInd Bank', logoPath: '/logos/indusind-bank.svg' },
  { name: 'YES BANK', logoPath: '/logos/yes-bank.svg' },
  { name: 'Aadhar Housing Finance', logoPath: '/logos/aadhar-housing-finance.jpg' },
  { name: 'Aavas Financiers', logoPath: '/logos/aavas-financiers.png' },
  { name: 'Aditya Birla Finance', logoPath: '/logos/aditya-birla-finance.svg' },
  { name: 'Aditya Birla Housing Finance', logoPath: '/logos/aditya-birla-housing-finance.svg' },
  { name: 'Arka Fincap', logoPath: '/logos/arka-fincap.png' },
  { name: 'ART Housing Finance', logoPath: '/logos/art-housing-finance.png' },
  { name: 'AU Small Finance Bank', logoPath: '/logos/au-small-finance-bank.png' },
  { name: 'Auxilo', logoPath: '/logos/auxilo.svg' },
  { name: 'Avanse Financial Services', logoPath: '/logos/avanse-financial-services.svg' },
  { name: 'Bajaj Finserv', logoPath: '/logos/bajaj-finserv.svg' },
  { name: 'Bank of Baroda', logoPath: '/logos/bank-of-baroda.svg' },
  { name: 'Bank of India', logoPath: '/logos/bank-of-india.png' },
  { name: 'Bank of Maharashtra', logoPath: '/logos/bank-of-maharashtra.svg' },
  { name: 'Bhanix Finance', logoPath: '/logos/bhanix-finance.png' },
  { name: 'Canara Bank', logoPath: '/logos/canara-bank.svg' },
  { name: 'Capri Global Capital', logoPath: '/logos/capri-global-capital.svg' },
  { name: 'Cholamandalam Finance', logoPath: '/logos/cholamandalam-finance.svg' },
  { name: 'Clix Capital', logoPath: '/logos/clix-capital.png' },
  { name: 'Credila', logoPath: '/logos/credila.svg' },
  { name: 'CreditSea', logoPath: '/logos/creditsea.svg' },
  { name: 'DCB Bank', logoPath: '/logos/dcb-bank.svg' },
  { name: 'SMEcorner', logoPath: '/logos/smecorner.png' },
  { name: 'Edelweiss', logoPath: '/logos/edelweiss.svg' },
  { name: 'Fi Money', logoPath: '/logos/fi-money.svg' },
  { name: 'FatakPay', logoPath: '/logos/fatakpay.png' },
  { name: 'Federal Bank', logoPath: '/logos/federal-bank.svg' },
  { name: 'ftcash', logoPath: '/logos/ftcash.png' },
  { name: 'Godrej Housing Finance', logoPath: '/logos/godrej-housing-finance.png' },
  { name: 'HDFC Sales', logoPath: '/logos/hdfc-sales.svg' },
  { name: 'Hero FinCorp', logoPath: '/logos/hero-fincorp.png' },
  { name: 'Hero Housing Finance', logoPath: '/logos/hero-housing-finance.png' },
  { name: 'Home First Finance', logoPath: '/logos/home-first-finance.svg' },
  { name: 'HSBC', logoPath: '/logos/hsbc.svg' },
  { name: 'IDBI Bank', logoPath: '/logos/idbi-bank.svg' },
  { name: 'IDFC FIRST Bank', logoPath: '/logos/idfc-first-bank.svg' },
  { name: 'IIFL Finance', logoPath: '/logos/iifl-finance.svg' },
  { name: 'InCred', logoPath: '/logos/incred.jpg' },
  { name: 'Sammaan Capital', logoPath: '/logos/sammaan-capital.png' },
  { name: 'Indian Bank', logoPath: '/logos/indian-bank.png' },
  { name: 'Indifi', logoPath: '/logos/indifi.png' },
];

export const KNOWLEDGE_ARTICLES: KnowledgeArticle[] = [
  {
    slug: 'understanding-foir-before-applying-for-a-loan',
    title: 'Understanding Debt-to-Income (FOIR) Before Applying for a Loan',
    category: 'Personal Finance',
    publishedAt: '2026-11-18',
    readTime: '4 min read',
    summary:
      'How lenders evaluate your Fixed Obligation to Income Ratio and practical steps to keep monthly EMIs comfortable.',
    sections: [
      {
        heading: 'What FOIR Measures',
        body: 'Financial institutions look at the share of your monthly net income already committed to EMIs and recurring credit obligations. Keeping total obligations balanced preserves cash-flow resilience.',
      },
      {
        heading: 'Preparing Before You Apply',
        body: 'Closing small short-term facilities or consolidating scattered obligations before submitting a formal loan request often creates a cleaner financial profile.',
      },
    ],
    calculatorRoute: '/eligibility',
    calculatorLabel: 'Check Loan Eligibility',
    relatedSlugs: ['home-loan-balance-transfer-when-switching-makes-sense', 'why-credit-history-shapes-borrowing-terms'],
  },
  {
    slug: 'home-loan-balance-transfer-when-switching-makes-sense',
    title: 'Home Loan Balance Transfer: Evaluating Real Net Savings',
    category: 'Home Loans',
    publishedAt: '2026-11-04',
    readTime: '5 min read',
    summary:
      'Why comparing total remaining interest against switching and legal costs matters more than headline rate differences alone.',
    sections: [
      {
        heading: 'Look Beyond the Interest Rate Gap',
        body: 'A balance transfer delivers meaningful value earlier in a home loan’s tenure when the interest component of your EMI is highest. Late in the tenure, processing and administrative charges can outweigh small rate differences.',
      },
      {
        heading: 'Prepayment vs Refinancing',
        body: 'Sometimes making periodic principal prepayments with your existing lender yields comparable savings without documentation overhead.',
      },
    ],
    calculatorRoute: '/tools?calc=balance-transfer',
    calculatorLabel: 'Balance Transfer Calculator',
    relatedSlugs: ['understanding-foir-before-applying-for-a-loan', 'working-capital-discipline-for-growing-msmes'],
  },
  {
    slug: 'working-capital-discipline-for-growing-msmes',
    title: 'Working Capital Discipline for Growing MSMEs',
    category: 'Business Finance',
    publishedAt: '2026-10-22',
    readTime: '5 min read',
    summary:
      'Matching short-term cash-credit lines and term debt to receivable cycles so expansion does not strain liquidity.',
    sections: [
      {
        heading: 'Separate Short-Term and Long-Term Capital',
        body: 'Using short-tenure credit for long-life equipment creates cash crunches. Match asset life and receivables velocity to the right credit instrument.',
      },
      {
        heading: 'Keep Financial Reporting Clean',
        body: 'Consistent GST filings, reconciled bank statements, and timely financial audits streamline institutional credit assessment.',
      },
    ],
    calculatorRoute: '/tools?calc=business-emi',
    calculatorLabel: 'Business Loan EMI Calculator',
    relatedSlugs: ['home-loan-balance-transfer-when-switching-makes-sense', 'tax-planning-habits-for-salaried-and-consultants'],
  },
  {
    slug: 'why-credit-history-shapes-borrowing-terms',
    title: 'How Credit Discipline Shapes Borrowing Terms Over Time',
    category: 'Credit Score Awareness',
    publishedAt: '2026-10-10',
    readTime: '4 min read',
    summary:
      'Practical habits—on-time payments, moderate credit utilisation, and avoiding multiple simultaneous applications.',
    sections: [
      {
        heading: 'Consistency Over Quick Fixes',
        body: 'Repayment punctuality across cards and existing loans, combined with restrained revolving credit usage, builds durable creditworthiness.',
      },
      {
        heading: 'Avoid Unnecessary Hard Enquiries',
        body: 'Submitting scattered applications simultaneously signals credit hunger. Using preliminary eligibility estimates first protects your credit profile.',
      },
    ],
    calculatorRoute: '/eligibility',
    calculatorLabel: 'Run Preliminary Eligibility Check',
    relatedSlugs: ['understanding-foir-before-applying-for-a-loan', 'emergency-fund-and-sip-sequencing'],
  },
  {
    slug: 'emergency-fund-and-sip-sequencing',
    title: 'Sequencing Liquidity Reserves Before Long-Term SIPs',
    category: 'Investment Education',
    publishedAt: '2026-09-28',
    readTime: '4 min read',
    summary:
      'Building a 6-month liquid cushion alongside systematic investments so short-term shocks do not interrupt compounding.',
    sections: [
      {
        heading: 'Why Liquidity Comes First',
        body: 'When unexpected expenses arise without an emergency reserve, investors are forced to redeem long-term assets at unfavourable times.',
      },
      {
        heading: 'Power of Consistent Compounding',
        body: 'Once baseline reserves and insurance cover are in place, steady monthly contributions can compound calmly across market cycles.',
      },
    ],
    calculatorRoute: '/tools?calc=sip',
    calculatorLabel: 'SIP Calculator',
    relatedSlugs: ['building-a-practical-family-financial-roadmap', 'tax-planning-habits-for-salaried-and-consultants'],
  },
  {
    slug: 'tax-planning-habits-for-salaried-and-consultants',
    title: 'Year-Round Tax Planning Habits for Professionals & Firms',
    category: 'Taxation',
    publishedAt: '2026-09-12',
    readTime: '4 min read',
    summary:
      'Avoiding last-minute March investments by aligning tax-saving instruments with genuine financial goals.',
    sections: [
      {
        heading: 'Align Deductions with Objectives',
        body: 'Tax efficiency should support—not override—your liquidity needs, retirement timeline, and protection requirements.',
      },
    ],
    calculatorRoute: '/tools?calc=fd',
    calculatorLabel: 'Fixed Deposit Calculator',
    relatedSlugs: ['emergency-fund-and-sip-sequencing', 'building-a-practical-family-financial-roadmap'],
  },
  {
    slug: 'building-a-practical-family-financial-roadmap',
    title: 'Building a Practical Multi-Year Family Financial Roadmap',
    category: 'Financial Planning',
    publishedAt: '2026-08-30',
    readTime: '5 min read',
    summary:
      'Coordinating protection cover, debt reduction, and goal-based savings into one annual review checklist.',
    sections: [
      {
        heading: 'Four Pillars of Household Resilience',
        body: 'Review emergency liquidity, health and term protection, active borrowing costs, and long-term goal contributions at least once each year.',
      },
    ],
    calculatorRoute: '/finder',
    calculatorLabel: 'Try Product Finder',
    relatedSlugs: ['emergency-fund-and-sip-sequencing', 'understanding-foir-before-applying-for-a-loan'],
  },
];

export const FUTURE_INTEGRATIONS: FutureIntegrationSpec[] = [
  {
    id: 'credit-score',
    title: 'Authorised Credit Bureau Check',
    description:
      'Consent-driven credit report retrieval via an authorised Indian credit bureau partner.',
    status: 'planned',
    complianceNote: 'Disabled until authorised bureau API credentials and explicit user consent flow are provisioned.',
  },
  {
    id: 'credit-cards',
    title: 'Credit Card Comparison',
    description: 'Verified issuer comparison across reward, travel, and business cards.',
    status: 'planned',
    complianceNote: 'Inactive until verified issuer partner feeds are onboarded.',
  },
  {
    id: 'live-lenders',
    title: 'Live Lender Rate Feeds',
    description: 'Real-time institutional rate & eligibility sync from banking partners.',
    status: 'planned',
    complianceNote: 'Inactive until verified banking partner APIs are integrated.',
  },
  {
    id: 'mutual-funds',
    title: 'Mutual Fund Information Desk',
    description: 'Regulated scheme fact-sheets and category performance data.',
    status: 'planned',
    complianceNote: 'Inactive until regulated AMFI/RTA data feed integration is enabled.',
  },
  {
    id: 'customer-dashboard',
    title: 'Customer Account Dashboard',
    description: 'Authenticated client portal for saved calculations and application documents.',
    status: 'planned',
    complianceNote: 'Direct enquiries and consultation requests are open without login.',
  },
];

export const CONTACT_INFO = {
  phone: '+91 22 4000 1820',
  whatsappUrl:
    'https://wa.me/912240001820?text=Hello%20SA%20Service%2C%20I%20would%20like%20to%20enquire%20about%20your%20financial%20consultancy%20services.',
  email: 'enquiries@saservice.in',
  address: '402 Commerce House, Fort, Mumbai 400001',
  shortAddress: 'Fort, Mumbai 400001',
  hours: 'Monday – Saturday, 9:30 AM – 6:30 PM',
};
