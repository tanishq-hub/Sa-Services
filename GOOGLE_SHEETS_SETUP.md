# Google Sheets Enquiry Management Setup Guide

This guide configures the automated Google Sheets enquiry backend for **SA Services** using [google-apps-script/Code.gs](google-apps-script/Code.gs), [server/enquiryService.mjs](server/enquiryService.mjs), and either local Express ([server/index.mjs](server/index.mjs)) or serverless deployment ([api/enquiries.js](api/enquiries.js)).

See [Chatbot setup](CHATBOT_SETUP.md) for reference codes, sequence rules and release checks.

## Upgrade an existing enquiry sheet

For a bound script, the deployment owner can run step 4 by reloading the original spreadsheet and selecting **SA Services → Enable email tracking → OK**. If the menu is unavailable, open **Extensions → Apps Script**, select **Code.gs**, then choose **setupEnquiryTracking** beside **Run**. The setup function is first in the file.

Use the existing spreadsheet, Apps Script project and web app deployment. **Do not make a second production spreadsheet.** For a new installation, complete sections 1–10 first.

1. Make a private backup. Check the existing project and spreadsheet both use `Asia/Kolkata`. Keep the sheet restricted. Only trusted staff may edit the workbook, especially the reference, registered email and public update columns. Limit access to the Apps Script project and its secrets. A standalone script owned by a restricted account is preferable if sheet editors should not have script access.
2. Replace the enquiry integration in the existing Apps Script editor with the entire [Code.gs](google-apps-script/Code.gs). Save. Keep unrelated scripts and existing sequence properties. Confirm **Script Properties** contains `SPREADSHEET_ID` equal to the server's `GOOGLE_SPREADSHEET_ID`, and `WEBHOOK_SECRET` equal to `APPS_SCRIPT_SECRET`.
3. Set **`TRACKING_SECRET`** in Script Properties to the independent 64-character lowercase hex value in the server's private `.env`. If absent, generate it with `openssl rand -hex 32` and store the same value on both sides. Use a different secret from `WEBHOOK_SECRET`. Never put either secret in cells, frontend code, a `VITE_` variable, screenshots or logs.
4. In the Apps Script toolbar select **`setupEnquiryTracking`** and click **Run** as the deployment owner. Authorise Sheets, triggers and [MailApp](https://developers.google.com/apps-script/reference/mail/mail-app). Run this even if the headers are already present. No test email is sent.
5. Verify the monthly headers, the filter range and the two owner triggers described below. Always sort complete rows.
6. **Deploy → Manage deployments → Edit → New version → Deploy**. Complete any new permission prompts. Use the existing `/exec` URL. Saving the editor alone does not update the deployed code. Restart the local API after server environment changes. In Vercel, set the same server variables in the intended environment and redeploy the website. Use separate secrets, deployment and a private test workbook for staging.
7. Follow the acceptance test below with a test inbox you control before announcing tracking. Staff then work exclusively in Sheets.

### What the setup function does

- `migrateMonthlyTabs` upgrades only English monthly tabs such as December 2026. It adds missing columns at the right edge, reapplies dropdowns and formatting, and extends the original filter across the row. Existing row values, custom columns, IDs and notes stay in place. No historical updates or timestamps are invented. If a required original header is missing or duplicated, correct it and rerun.
- `setupTrackingEditTrigger` installs the spreadsheet edit trigger calling `onTrackingEdit`. `setupDailyMonthlyTabTrigger` installs the daily tab check calling `ensureCurrentMonthTab`. Future tabs use the full schema. Check both under **Triggers** and run setup from only one owner account to avoid duplicates.
- After checking quota and completing setup, it sets the script property `TRACKING_PROVIDER=mailapp`. Removing this property disables tracking, including current sessions, while submissions remain available. There is no SMS or test-code fallback. Check [Apps Script quotas](https://developers.google.com/apps-script/guides/services/quotas) before rollout.

### Staff guide

| Column | What to enter |
| --- | --- |
| Status | Choose New Enquiry, Contacted, Follow-up Required, In Progress, Completed, Closed or Cancelled. |
| Progress Stage | Choose an accurate stage or type a service-specific one. A warning on a custom stage is allowed. Leave blank if unknown. |
| Customer Update | Public text for the verified customer. Preserve line breaks. Never enter bank details, contact details, credentials, confidential figures, formulas or private notes here. |
| Follow-up Date | Optional real date, formatted as day/month/year. Clear if none is scheduled. |
| Internal Remarks and legacy Remarks | Staff-only notes. Neither field is copied to Customer Update or sent to the customer. |
| Last Updated | Automatically written in IST. Historical blanks mean no tracking edit was recorded. |

New submissions record **New Enquiry** and **Enquiry Received**. Stage choices include Initial Consultation, Information Requested, Documents Under Review, Application Processing, Awaiting Confirmation and Service Completed. Choose only stages that apply to this service. There is no assumed sequence or percentage. Use plain values in public fields. The script rejects public formulas and withholds reports containing detected sensitive identifiers. Staff still need to review all text before publication.

Editing Status, Progress Stage, Customer Update or Follow-up Date stamps the affected enquiry rows, including multi-row pastes. Edits to staff notes alone leave the timestamp unchanged. Use paste values only to retain dropdowns. [Google's edit triggers](https://developers.google.com/apps-script/guides/triggers/installable) do not run for programmatic writes. After Apps Script writes to those fields call `stampTrackingRows(sheet, firstRow, lastRow)` using inclusive 1-based rows. A Sheets API writer must write Last Updated as a date/time in the same batch, using the spreadsheet's Asia/Kolkata time zone. The website submission path already sets this value. Refreshing never writes to the enquiry.

### Tracking API and privacy

The assistant uses same-origin JSON POST requests. Both Express and Vercel use [trackingService.mjs](server/trackingService.mjs). Use HTTPS in production. Preserve the Authorization header through proxies, disable response caching, and avoid request-body and token logging.

| Endpoint | Input and response |
| --- | --- |
| `/api/tracking/initiate` | Send `enquiryId`. Returns a random challenge with the same response for an unknown ID, a suppressed send or a submitted email. |
| `/api/tracking/verify` | Send `enquiryId`, `challenge` and the six-digit `code` as strings. Successful verification returns a short-lived bearer session and remaining milliseconds. |
| `/api/tracking/progress` | Send `enquiryId` and an `Authorization: Bearer <session>` header. Only the verified reference can be read. |
| `/api/tracking/refresh` | Same authentication and body. Reads the current row again without caching or continuous polling. |

Only the monthly tab identified by the ID is consulted. A matching row must be unique. Only its registered email can receive the code. No address, OTP or private remarks are returned by these routes. The browser keeps its token in memory, scoped to this conversation. Restarting the conversation, tracking another enquiry or reloading clears local access. The server session expires after 10 minutes and a changed registered email invalidates access.

Codes last five minutes with five attempts and are consumed once. A new successfully sent code supersedes the previous one. Limits include one send per minute, three requests per ID and five sends per recipient per 15 minutes. Per-client limits include 20 requests per minute locally, plus 10 code requests and 60 other calls per 10 minutes across instances. Shared state lives in Script Properties under `SA_TRACK_` with expiry checked on use and cleanup during activity. The script lock serialises verification. Express uses the connecting socket address, so callers behind a shared proxy share a limit. Vercel uses the platform's [forwarded client address](https://vercel.com/docs/headers/request-headers). Use an edge rate limit for high-volume deployments.

### Acceptance test

- Run `npm test` and `npm run build`. For the isolated browser test install Playwright locally without modifying the lockfile (`npm install --no-save --package-lock=false playwright`) and run `node tests/chatbot.browser.mjs` with Google Chrome installed. The tests use synthetic Sheets and capture the outbound MailApp argument in the test process. They exercise the real verification logic but cannot confirm live mail delivery or trigger installation.
- On staging, submit a synthetic enquiry with an inbox you control through **Submit Enquiry**. Check the reference against the new monthly row, serial, service, dates, initial status and timestamp.
- In Sheets set Status to Contacted, add a suitable stage, a multi-line Customer Update, a follow-up date and distinct dummy staff notes. Confirm Last Updated changed. Check a multi-row paste and an edit to staff notes only.
- Open the assistant, select **Track My Enquiry**, enter the reference and submit the emailed code. Check the selected service, submission date, status, stage, exact update, timestamp and follow-up date. Confirm both notes and contact details are absent from the network response. Change the update and status in Sheets, then click **Refresh Status**. Confirm the new data appears without a new code or page reload. Clear Customer Update and Follow-up Date to verify the default message and absent follow-up.
- Check **Track Another Enquiry**, **Contact Our Team** and **Back to Main Menu**. Test a historical December record after January submissions. Check a malformed ID, an unknown reference, a wrong or expired code, five failed attempts, code reuse, a different reference with the same session, and expiry after ten minutes. On staging only, disconnect the script to confirm that an error replaces the report.

### Troubleshooting

Run `node scripts/checkTracking.mjs` from the project root with the private server environment configured. This checks the deployed script without sending mail or reading a customer row. The check uses the local server credentials. It cannot confirm Vercel settings or inbox delivery.

- If `keyConfigured`, `keyMatches` or `workbookMatches` fails, compare server settings with Script Properties privately.
- If `providerEnabled`, `editTrigger` or `monthlyTrigger` fails, run `setupEnquiryTracking` in the editor as the deployment owner and review its execution log. The presence of tracking columns alone does not prove setup finished.
- If `mailAvailable` fails, check the owner's mail permission and remaining send quota.

- **HTML 401** means Google denied the webhook before the script returned JSON. Verify the correct deployment URL ends in `/exec`, executes as the owner and permits Anyone. Keep the sheet private.
- **JSON Unauthorized request** means the shared webhook secret did not match. Quote values containing `#` in local dotenv files. In Script Properties and Vercel enter the raw value without wrapping quotes. Restart the API or redeploy after edits.
- **Tracking unavailable** can indicate an older script deployment, mismatched secrets, missing provider authorisation, exhausted quotas or a connection problem. Check the owner's Apps Script executions. A successful health endpoint alone does not test mail. For missing mail, review spam, cooldowns, the registered email and duplicate IDs privately. Never ask a customer for their code.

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
APPS_SCRIPT_SECRET='YOUR_WEBHOOK_SECRET'
# Optional until email tracking is enabled
TRACKING_SECRET=
GOOGLE_SPREADSHEET_ID=YOUR_SPREADSHEET_ID
ALLOWED_ORIGINS=http://localhost:5173,https://your-production-domain.com
SPAM_HONEYPOT_FIELD=companyWebsite
RATE_LIMIT_WINDOW_MS=600000
RATE_LIMIT_MAX=15
```

For production (e.g. Vercel **Project Settings → Environment Variables**), add `APPS_SCRIPT_WEBHOOK_URL`, `APPS_SCRIPT_SECRET`, `GOOGLE_SPREADSHEET_ID`, and `ALLOWED_ORIGINS` (`https://your-production-domain.com`), and add `TRACKING_SECRET` for tracking. Redeploy after changes.

---

## 11. Test the First Enquiry
1. Start the site (`npm run dev:full` locally or open your staging URL — use a **test spreadsheet** for initial QA).
2. Submit a synthetic test enquiry from the Homepage Contact Form (e.g. `Test Client`, `+91 9800000001`, `test@example.com`).
3. Confirm:
   - The website displays the assigned tracking ID. The first Home Loans request in December 2026 uses `SA-HLD01-26`.
   - The current month tab (e.g. `December 2026`) contains Row 2 with `Sr. No. = 1`, `Enquiry ID = SA-HLD01-26`, formatted `DD/MM/YYYY` date and `HH:MM:SS AM/PM` time, `#212121` bold header row, frozen row 1, filters, and green/light-blue **`New Enquiry`** conditional badge.

---

## 12. Test Automatic Monthly Tab Creation
1. Temporarily test with a synthetic `now = new Date('2027-01-01T00:01:00+05:30')` inside a test copy of your script or invoke `getOrCreateMonthlySheet(ss, 'January 2027')` in Apps Script on your test spreadsheet.
2. Submit the first Home Loans enquiry in the test month. Verify that `January 2027` is created cleanly with fresh `Sr. No.` `1` and `Enquiry ID` `SA-HLJ01-27`, without altering `December 2026`.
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
3. Grant **Editor** access only to authorised SA Services staff Google accounts so they can maintain the tracking columns described above.
4. Leave `Code.gs` header protection warning enabled so headers are not accidentally overwritten.
