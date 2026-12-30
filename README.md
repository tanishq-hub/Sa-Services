# SA Services — Financial Consultancy Platform

**One Platform. Every Financial Solution.**

SA Services is a financial consultancy web platform established in **2018** and backed by **15+ years** of professional industry experience. Built with React 19, TypeScript, Tailwind CSS v4, Three.js, and an automated Google Sheets enquiry backend via Google Apps Script, it brings together interactive 3D hero storytelling, financial calculators, eligibility estimation, lender comparison, enquiry workflows, and educational guides without requiring a separate admin dashboard.

---

## Key Features

### Public Website & Editorial Experience
- **Interactive 3D Hero (`RobotHeroCanvas`):** Three.js robot model with smooth interpolated head/eye cursor tracking on pointer devices, gentle idle float/blinking, viewport visibility pausing, reduced-motion support, and click-to-open financial assistant.
- **Sequential S-Shaped Financial Journey (`FinancialJourneySection`):** Continuous SVG serpentine pathway (`Discover → Consult → Resolve → Track & Support`) using `getTotalLength()` with progressive `stroke-dasharray` / `stroke-dashoffset` line animation and responsive mobile vertical timeline.
- **Experience & Team Showcase (`TeamSection`):** Scroll-triggered `0→15+` experience counter alongside an editorial 4-column (`2×2` on mobile/tablet) team gallery with inline bottom glassmorphic profile cards.
- **Financial Services Directory (`ServicesSection` & `/services/:slug`):** Two-column interactive directory covering eight core segments (Personal Loans, Business Loans, Home Loans, Loan Against Property, Insurance Solutions, Investment Services, Taxation & Financial Planning, and Corporate Financial Consultancy), each with service overview, eligibility, documentation checklists, FAQs, calculators, and direct consultation enquiry.
- **Banking & Financial Institutions Directory Marquee (`BankingPartnersAndFooter`):** Continuous pixel-per-second marquee supporting drag, horizontal trackpad scroll, and mobile swipe with pure white background and a `#212121` charcoal two-column footer.
- **Rule-Based SA Financial Assistant (`FinancialAssistant`):** Floating chatbot launcher connecting to financial tools, calculators, WhatsApp, and an explicit in-chat enquiry form.

### Financial Tools & Automated Google Sheets Enquiry Management
- **Financial Calculator Hub (`/tools` & home preview):** 13 loan and investment calculators running independently in the browser with Indian currency formatting (`₹`) and tabular numerals (`tabular-nums`).
- **Loan Eligibility Checker (`/eligibility`):** Multi-step preliminary borrowing capacity estimator.
- **Loan comparison (`/compare`)** lets visitors edit two or three example offers for the same principal. It compares fixed monthly payments and one upfront percentage fee. The institution directory is separate from these estimates.
- **Money planner (`/plan`)** shares inputs across the monthly budget, goal planner, emergency fund and personal financial health check. The score gives equal weight to savings, debt payments and reserve coverage against the visitor’s chosen targets.
- **Reports and privacy**. PDF summaries and CSV repayment schedules are generated locally. WhatsApp opens only after preview and confirmation. Choosing Save on device stores up to 12 results in this browser. Anyone using that browser profile can view, compare or delete them at `/plan?tool=saved`.
- **Smart Financial Product Finder (`/finder`):** Rule-based discovery questionnaire paired with a direct consultation form.
- **Document checklist (`/documents`)** lets visitors tick off items for their service and employment profile, then download a PDF with their progress. No documents are uploaded.
- **Multi-Step Service Enquiry (`/apply`):** 5-step validated application & appointment workflow recording structured enquiries into Google Sheets.
- **Automated Google Sheets Backend (`google-apps-script/Code.gs`, `server/enquiryService.mjs`, `api/enquiries.js`):**
  - Central spreadsheet **SA Service — Customer Enquiries** with automatic monthly tabs (`December 2026`, `January 2027`, etc.) in `Asia/Kolkata` timezone.
  - Sequential per-month serial numbers (`1, 2, 3...`), [service-based tracking IDs](CHATBOT_SETUP.md) such as `SA-HLD01-26`, `#212121`/`#6CE3A3` formatted headers, frozen row 1, filters, status dropdowns with conditional formatting, formula-injection sanitization, rate limiting, honeypot spam protection, and idempotency retry protection.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Tailwind CSS v4 |
| 3D & Icons | Three.js (`GLTFLoader`), Lucide React |
| Fonts | `@fontsource/cormorant-garamond`, `@fontsource/great-vibes`, `@fontsource/inter` |
| Backend | Node.js, Express 5 (`server/index.mjs`) / Vercel Serverless (`api/enquiries.js`), Google Apps Script (`google-apps-script/Code.gs`) |

---

## Project Structure

```text
SA-Services/
├── api/
│   └── enquiries.js            # Serverless POST /api/enquiries handler (Vercel-compatible)
├── google-apps-script/
│   └── Code.gs                 # Google Apps Script webhook, formatting, monthly tab & trigger logic
├── GOOGLE_SHEETS_SETUP.md      # Complete 14-step Google Sheets & Apps Script setup instructions
├── .env.example                # Root environment variable template
├── index.html                  # Document metadata, Open Graph, FinancialService JSON-LD schema
├── public/
│   ├── images/                 # Brand and editorial photography assets
│   ├── logos/                  # Verified local institutional logos (SVG/PNG/WebP/JPG)
│   ├── models/                 # Optimised 3D robot GLB asset
│   ├── robots.txt
│   └── sitemap.xml
├── server/
│   ├── .env.example            # Server environment variable template
│   ├── enquiryService.mjs      # Validation, rate limit, honeypot, PII guard, idempotency, webhook relay
│   └── index.mjs               # Minimal Express enquiry gateway for local dev
└── src/
    ├── App.tsx                 # Public routes & layout shell
    ├── main.tsx                # Fontsource imports & React root mount
    ├── index.css               # Tailwind v4 @theme tokens & custom animations
    ├── components/             # Hero, 3D robot, Journey, Team, Tools, QuickEnquiryForm, Chatbot, Footer
    ├── data/                   # Services, team, directory, FAQ, and article data definitions
    ├── hooks/                  # Motion & viewport observer hooks
    ├── pages/                  # Tools, Eligibility, Compare, Finder, Documents, Apply, Knowledge, ServiceDetail
    └── utils/                  # Financial math formulas, INR formatters, enquiry API client
```

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- A configured Google Spreadsheet + Apps Script Web App deployment (see [GOOGLE_SHEETS_SETUP.md](GOOGLE_SHEETS_SETUP.md))

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy [.env.example](.env.example) to `.env` in the repository root and set `APPS_SCRIPT_WEBHOOK_URL`, `APPS_SCRIPT_SECRET`, `GOOGLE_SPREADSHEET_ID`, and `ALLOWED_ORIGINS`.

> Do not commit `.env` or secret tokens to version control.

### 3. Run Development Servers
```bash
npm run dev        # Starts Express (:5050) + Vite (:5173). dev:full also works.
```

Or run separately:
```bash
npm run server     # Express enquiry gateway on :5050
npm run dev:frontend  # Vite only. Enquiries require the Express process above.
```

### 4. Production Build & Preview
```bash
npm run build      # Runs TypeScript check (tsc --noEmit) and builds dist/
npm run preview    # Serves the built production bundle locally
```

---

## Disclaimer
All financial calculator results, eligibility estimates, and lender comparisons presented on the platform are preliminary and indicative in nature. Final loan approval, applicable interest rates, fees, and documentation requirements remain at the sole discretion of the respective lending institutions.
