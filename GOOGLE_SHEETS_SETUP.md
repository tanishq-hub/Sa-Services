# Google Sheets Enquiry Management Setup Guide

This guide configures the automated Google Sheets enquiry backend for **SA Services** using [google-apps-script/Code.gs](google-apps-script/Code.gs), [server/enquiryService.mjs](server/enquiryService.mjs), and either local Express ([server/index.mjs](server/index.mjs)) or serverless deployment ([api/enquiries.js](api/enquiries.js)).

---

## 1. Create the Google Spreadsheet
1. Open [Google Sheets](https://sheets.google.com/) using your authorised SA Services Google Workspace or corporate Google account.
2. Create a new blank spreadsheet and name it exactly:
   `SA Service — Customer Enquiries`
3. Copy the **Spreadsheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`
4. Keep the spreadsheet **private** (`Restricted` — do not share publicly or enable "Anyone with the link").

---

## 2. Open Google Apps Script
1. Inside the spreadsheet, click **Extensions → Apps Script** (or create a standalone Apps Script project at [script.google.com](https://script.google.com/)).
2. Rename the project to `SA Service Enquiry Receiver`.

---

## 3. Add the Generated Apps Script Code
1. Open the default `Code.gs` file inside the Apps Script editor.
2. Delete any boilerplate function inside it and paste the full contents of [google-apps-script/Code.gs](google-apps-script/Code.gs).
3. Click **Save** (`Ctrl+S` / `Cmd+S`).

---

## 4. Configure the Spreadsheet ID
1. Open **Project Settings** (gear icon on the left sidebar) → scroll to **Script Properties** → click **Add script property**.
2. Add:
   - **Property:** `SPREADSHEET_ID`
   - **Value:** `<your copied Spreadsheet ID>`

---

## 5. Set the `Asia/Kolkata` Timezone
1. In **Project Settings** inside Apps Script:
   - Set **Time zone** to **`(GMT+05:30) India Standard Time - Kolkata` (`Asia/Kolkata`)**.
   - Optionally inspect `appsscript.json` (enable **Show "appsscript.json" manifest file in editor**) and verify `"timeZone": "Asia/Kolkata"`.
2. In your Google Sheet (`File → Settings`), set **Time zone** to `(GMT+05:30) Kolkata` and **Locale** to `India` so `DD/MM/YYYY` formatting behaves cleanly.

---

## 6. Configure Secure Script Properties
1. Generate a strong random secret (for example, `openssl rand -hex 32`).
2. In Apps Script **Project Settings → Script Properties**, add:
   - **Property:** `WEBHOOK_SECRET`
   - **Value:** `<your generated random secret>`

*(Never commit this secret to Git or place it in frontend `src/` files.)*

---

## 7. Deploy the Apps Script Web Application
1. Click **Deploy → New deployment**.
2. Click the gear icon next to **Select type** and choose **Web app**.
3. Configure:
   - **Description:** `SA Service Enquiry Receiver v1`
   - **Execute as:** `Me` (the authorised spreadsheet owner)
   - **Who has access:** `Anyone` *(required so server-side webhooks reach `doPost` cleanly; access to spreadsheet writes is still enforced by `WEBHOOK_SECRET` inside `Code.gs`)*
4. Click **Deploy**, complete the Google permissions consent prompt, and copy the **Web app URL** ending in `/exec`.

---

## 8. Create the Scheduled Monthly Tab Trigger
1. In the Apps Script editor toolbar, select the function **`setupDailyMonthlyTabTrigger`** and click **Run**.
2. Approve trigger permissions if prompted.
3. Verify under **Triggers** (alarm clock icon) that a daily time-driven trigger calling `ensureCurrentMonthTab` (around `00:05 Asia/Kolkata`) is listed AND that the current monthly tab (e.g. `December 2026`) was immediately created and formatted in your spreadsheet.

---

## 9. Connect the Website Submission Endpoint
All public website forms (`ContactSection`, `/apply`, `/services/:slug`, `/finder`, and `FinancialAssistant`) submit to **`POST /api/enquiries`**:
- **Local Development:** `npm run dev:full` runs Express ([server/index.mjs](server/index.mjs)) on port `5050` with Vite proxying `/api`.
- **Production / Serverless (Vercel):** [api/enquiries.js](api/enquiries.js) exposes `POST /api/enquiries` directly via [server/enquiryService.mjs](server/enquiryService.mjs) — no Express daemon or database required.

---

## 10. Configure Environment Variables
For local testing, copy [.env.example](.env.example) to `.env` and fill in your real values:

```env
PORT=5050
APPS_SCRIPT_WEBHOOK_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
APPS_SCRIPT_SECRET=YOUR_WEBHOOK_SECRET
GOOGLE_SPREADSHEET_ID=YOUR_SPREADSHEET_ID
ALLOWED_ORIGINS=http://localhost:5173,https://your-production-domain.com
SPAM_HONEYPOT_FIELD=companyWebsite
RATE_LIMIT_WINDOW_MS=600000
RATE_LIMIT_MAX=15
```

For production (e.g. Vercel **Project Settings → Environment Variables**), add `APPS_SCRIPT_WEBHOOK_URL`, `APPS_SCRIPT_SECRET`, `GOOGLE_SPREADSHEET_ID`, and `ALLOWED_ORIGINS` (`https://your-production-domain.com`), then redeploy.

---

## 11. Test the First Enquiry
1. Start the site (`npm run dev:full` locally or open your staging URL — use a **test spreadsheet** for initial QA).
2. Submit a synthetic test enquiry from the Homepage Contact Form (e.g. `Test Client`, `+91 9800000001`, `test@example.com`).
3. Confirm:
   - The website displays `Your Enquiry Reference: SA-YYYYMM-0001`.
   - The current month tab (e.g. `December 2026`) contains Row 2 with `Sr. No. = 1`, `Enquiry ID = SA-YYYYMM-0001`, formatted `DD/MM/YYYY` date and `HH:MM:SS AM/PM` time, `#212121` bold header row, frozen row 1, filters, and green/light-blue **`New Enquiry`** conditional badge.

---

## 12. Test Automatic Monthly Tab Creation
1. Temporarily test with a synthetic `now = new Date('2027-01-01T00:01:00+05:30')` inside a test copy of your script or invoke `getOrCreateMonthlySheet(ss, 'January 2027')` in Apps Script on your test spreadsheet.
2. Verify that `January 2027` is created cleanly with fresh `Sr. No.` `1` and `Enquiry ID` `SA-202701-0001`, without altering `December 2026`.
3. Also verify staff dropdown editing on `Status` (`New Enquiry`, `Contacted`, `Follow-up Required`, `In Progress`, `Completed`, `Closed`, `Cancelled`), `Follow-up Date`, and `Remarks`.

---

## 13. Updating the Deployment When `Code.gs` Changes
Whenever you edit [google-apps-script/Code.gs](google-apps-script/Code.gs):
1. Save your changes in the Apps Script editor.
2. Click **Deploy → Manage deployments** → click the pencil (**Edit**) icon on your active Web App deployment.
3. Under **Version**, choose **New version** *(critical — updating "Head" alone will not update the `/exec` URL!)*.
4. Click **Deploy**. Your `/exec` URL stays the same, so no frontend or `.env` change is required.

---

## 14. Manage Spreadsheet Access for Authorised Staff
1. In Google Sheets, click **Share**.
2. Keep **General access** set to **Restricted**.
3. Grant **Editor** access only to authorised SA Services staff Google accounts so they can update `Status`, `Follow-up Date`, and `Remarks`.
4. Leave `Code.gs` header protection warning enabled so headers are not accidentally overwritten.
