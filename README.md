# SA Services — Financial Consultancy Platform

**One Platform. Every Financial Solution.**

SA Services is a full-stack financial consultancy web platform established in **2018** and backed by **15+ years** of professional industry experience. Built with React 19, TypeScript, Tailwind CSS v4, Three.js, and an Express + MongoDB backend, it brings together interactive 3D hero storytelling, financial calculators, eligibility estimation, lender comparison, application submission and tracking, educational guides, and a role-based staff admin portal.

---

## Key Features

### Public Website & Editorial Experience
- **Interactive 3D Hero (`RobotHeroCanvas`):** Three.js robot model with smooth interpolated head/eye cursor tracking on pointer devices, gentle idle float/blinking, viewport visibility pausing, reduced-motion support, and click-to-open financial assistant.
- **Sequential S-Shaped Financial Journey (`FinancialJourneySection`):** Continuous SVG serpentine pathway (`Discover → Consult → Resolve → Track & Support`) using `getTotalLength()` with progressive `stroke-dasharray` / `stroke-dashoffset` line animation and responsive mobile vertical timeline.
- **Experience & Team Showcase (`TeamSection`):** Scroll-triggered `0→15+` experience counter alongside an editorial 4-column (`2×2` on mobile/tablet) team gallery with black-and-white to colour hover transitions.
- **Financial Services Directory (`ServicesSection` & `/services/:slug`):** Two-column interactive directory covering eight core segments (Personal Loans, Business Loans, Home Loans, Loan Against Property, Insurance Solutions, Investment Services, Taxation & Financial Planning, and Corporate Financial Consultancy), each linking to detailed eligibility, required documents, FAQs, and calculators.
- **Banking Partners Marquee & Charcoal Footer (`BankingPartnersAndFooter`):** Infinite continuous marquee with manual scroll support and pause/play control, paired with a compact `#212121` charcoal two-column footer featuring `#6CE3A3` mint accents and Back to Top navigation.
- **Rule-Based SA Financial Assistant (`FinancialAssistant`):** Floating chatbot launcher with quick actions connecting directly to calculators, eligibility estimation, lender comparison, document checklists, application tracking, and WhatsApp enquiry.

### Financial Tools & Customer Workflows
- **Financial Calculator Hub (`/tools` & home preview):**
  - *Loan Calculators:* Personal Loan EMI, Home Loan EMI, Business Loan EMI, Education Loan EMI, Loan Against Property EMI, Loan Eligibility, Loan Prepayment, and Balance Transfer calculators.
  - *Investment Calculators:* SIP, Lumpsum, Fixed Deposit, Recurring Deposit, and Compound Interest calculators.
  - Formatted with Indian numbering (`₹`) and tabular numerals (`tabular-nums`), real-time breakdowns, and SVG visualisations.
- **Loan Eligibility Checker (`/eligibility`):** Multi-step preliminary borrowing capacity and affordable EMI estimator.
- **Verified Bank Loan Comparison (`/compare`):** Filterable and sortable comparison of lender offers with estimated EMI and total repayment calculations.
- **Smart Financial Product Finder (`/finder`):** Rule-based product discovery questionnaire mapping financial goals and tenure preferences to service categories.
- **Dynamic Document Checklist (`/documents`):** Service- and employment-type-based document preparation checklists (no sensitive Aadhaar/PAN/bank uploads collected on public forms).
- **Multi-Step Loan Application (`/apply`):** 5-step validated application workflow with consent confirmation and genuine backend-generated application reference numbers.
- **Application Status Tracker (`/track`):** Connected timeline (`Enquiry Received → Consultant Assigned → Documents Pending → Under Review → Submitted to Lender → Lender Decision Received → Completed`) backed by MongoDB.
- **Financial Knowledge Centre (`/knowledge` & `/knowledge/:slug`):** Categorised educational articles across Personal Finance, Home Loans, Business Finance, Credit Score Awareness, Investment Education, Taxation, and Financial Planning.
- **Enquiry & Consultation Form (`ContactSection`):** Validated consultation request submission stored in MongoDB with WhatsApp enquiry integration.

### Staff Admin Portal (`/admin`)
- Cookie-session-authenticated administrative dashboard for managing customer enquiries, loan applications, status transitions, consultant assignments, lender offers, services, banking partners, articles, and summary analytics.

---

## Visual & Typography System

- **Palette:** Charcoal (`#212121`), Primary Mint Green (`#6CE3A3`), Deep Green (`#459F72`), Dark Surface (`#383838`), Off-White (`#F5F5F5`), Pure White (`#FFFFFF`), Light Mint (`#E5F8EE`), and Subtle Border (`#E1E1E1`).
- **Self-Hosted WOFF2 Typography (`@fontsource/*`):**
  - Headings & editorial statements: **Cormorant Garamond**
  - Cursive signature accents (`AnimatedScriptText`): **Great Vibes**
  - UI, navigation, forms, tables & calculators: **Inter** (with `tabular-nums` for numerical outputs)
- **Motion System (`Motion.tsx`):** Unified `cubic-bezier(0.22, 1, 0.36, 1)` easing, `IntersectionObserver` one-time reveals (`useInViewOnce`), left-to-right cursive clip-masking (`AnimatedScriptText`), and full `prefers-reduced-motion` support.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Tailwind CSS v4 |
| 3D & Icons | Three.js (`GLTFLoader`), Lucide React |
| Fonts | `@fontsource/cormorant-garamond`, `@fontsource/great-vibes`, `@fontsource/inter` |
| Backend | Node.js, Express 5, Mongoose 9 (MongoDB / MongoDB Atlas), `cookie-parser`, `dotenv` |

---

## Project Structure

```text
SA-Services/
├── index.html                  # Document metadata, Open Graph, FinancialService JSON-LD schema
├── public/
│   ├── images/                 # Brand and editorial photography assets
│   ├── models/                 # Optimised 3D robot GLB asset
│   ├── robots.txt
│   └── sitemap.xml
├── server/
│   ├── .env.example            # Environment variable template
│   ├── auth.mjs                # Password hashing & signed cookie session helpers
│   ├── db.mjs                  # MongoDB connection setup
│   ├── index.mjs               # Express API routes & admin seeding
│   └── models/index.mjs        # Mongoose schemas (Applications, Enquiries, Lenders, Services, etc.)
└── src/
    ├── App.tsx                 # Route definitions & layout shell
    ├── main.tsx                # Fontsource imports & React root mount
    ├── index.css               # Tailwind v4 @theme design tokens & custom animations
    ├── components/             # Hero, 3D robot, Journey, Team, Tools, Chatbot, Footer, Motion
    ├── data/                   # Services, team, lender, FAQ, and article data definitions
    ├── hooks/                  # Motion & viewport observer hooks
    ├── pages/                  # Tools, Eligibility, Compare, Finder, Documents, Apply, Track, Knowledge, Admin
    └── utils/                  # Financial math formulas & INR formatters
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas connection string)

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy [server/.env.example](server/.env.example) to `.env` in the repository root and fill in your values:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/sa_service
PORT=5050
SESSION_SECRET=replace-with-strong-random-secret
ADMIN_EMAIL=admin@saservice.in
ADMIN_NAME=SA Services Administrator
ADMIN_PASSWORD=replace-with-strong-admin-password
```

> Do not commit `.env` or real credentials to version control.

### 3. Run Development Servers
Start both the Express API server (`http://localhost:5050`) and the Vite dev server (`http://localhost:5173`, which proxies `/api` requests to port `5050`):

```bash
npm run dev:full
```

Or run them separately:
```bash
npm run server   # Express + MongoDB backend on :5050
npm run dev      # Vite frontend dev server on :5173
```

### 4. Production Build & Preview
```bash
npm run build    # Runs TypeScript check (tsc --noEmit) and builds dist/
npm run preview  # Serves the built production bundle locally
```

---

## Backend API Routes (`server/index.mjs`)

- **Public Endpoints:**
  - `GET /api/health` — Service and database health status
  - `GET /api/lenders`, `/api/services`, `/api/partners`, `/api/articles` — Public catalogue feeds
  - `POST /api/enquiries` — Submit consultation enquiry
  - `POST /api/applications` — Submit loan/service application and generate reference number
  - `GET /api/applications/track` — Secure application status lookup by reference number and verified contact details
- **Admin Endpoints (Authenticated):**
  - `POST /api/admin/login`, `POST /api/admin/logout`, `GET /api/admin/me`
  - `GET /api/admin/analytics`
  - `GET / POST / PATCH / DELETE` endpoints for `/api/admin/applications`, `/api/admin/enquiries`, `/api/admin/lenders`, `/api/admin/services`, `/api/admin/partners`, and `/api/admin/articles`

---

## Disclaimer
All financial calculator results, eligibility estimates, and lender comparisons presented on the platform are preliminary and indicative in nature. Final loan approval, applicable interest rates, fees, and documentation requirements remain at the sole discretion of the respective lending institutions.
