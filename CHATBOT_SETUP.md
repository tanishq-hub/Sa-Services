# SA Financial Assistant

Open the assistant and select **Track My Enquiry** to check work status. **Forgot Tracking ID** starts email verification for recovery. The website and the Google backend have separate deployments.

## Tracking references

In `SA-HLD01-26`, HL means Home Loans, D means December, 01 is the first Home Loans reference that month and 26 means 2026. The script assigns references in the order requests obtain its write lock. Each service starts at 01 each month in Asia/Kolkata. The next number exceeds both the saved counter and the largest matching reference in that tab. It expands past 99. Failed writes can leave gaps. A retry with the same saved request key returns the original ID. The monthly row serial counts all services together.

| Code | Service |
| --- | --- |
| HL | Home Loans |
| PL | Personal Loans |
| BL | Business Loans |
| LAP | Loan Against Property |
| CA | CA Services |
| AC | Accounting Services |
| TX | Taxation and Financial Planning |
| IW | Investment Services |
| IS | Insurance Solutions |
| BR | Business Registration |
| CC | Corporate Compliance |
| AA | Audit & Assurance |
| FP | Financial Planning |
| CD | Credit & Debt Management |
| CFA | Corporate Financial Consultancy |
| GS | Government Schemes & Subsidies |
| GE | General Enquiry |

| Month | Code |
| --- | --- |
| January | J |
| February | F |
| March | MR |
| April | AP |
| May | MY |
| June | JN |
| July | JL |
| August | AU |
| September | S |
| October | O |
| November | N |
| December | D |

Keep older references such as `SA-202612-0001` unchanged. Both formats route to the relevant monthly tab. Edit service aliases and workflow stages in [shared/tracking.mjs](shared/tracking.mjs), then run `node scripts/syncTracking.mjs` to refresh the shared section of Code.gs.

## Connect Google Sheets and email

1. Follow the [Google Sheets upgrade guide](GOOGLE_SHEETS_SETUP.md#upgrade-an-existing-enquiry-sheet) on a private test copy first. Back up existing data and script properties. Use separate credentials for each environment.
2. Set the server variables from [.env.example](.env.example) in a private local `.env` and in Vercel. Match `GOOGLE_SPREADSHEET_ID` to the script property `SPREADSHEET_ID`, `APPS_SCRIPT_SECRET` to `WEBHOOK_SECRET` and `TRACKING_SECRET` to the same independent 64-character lowercase hex key on both sides. Set `ALLOWED_ORIGINS` to the intended site origins. Keep secrets out of browser code and Git.
3. Save [Code.gs](google-apps-script/Code.gs) and run `setupEnquiryTracking` as the owner. Grant Sheets, trigger and MailApp permissions. The function extends existing monthly tabs, installs the edit and daily month checks and enables the email provider. Verify both triggers and the new headers. Keep each historical tab and its original IDs.
4. Deploy a new version of the web app as the owner with access set to **Anyone**. Keep the spreadsheet restricted. Point `APPS_SCRIPT_WEBHOOK_URL` at the deployed `/exec` URL. Restart the API or redeploy Vercel after configuration changes.

## Staff updates and release checks

Staff edit Status, Progress Stage, Customer Update and Follow-up Date in Sheets. Only enter customer-safe text there. Use Internal Remarks for staff notes. Record actual Completed Stages and Pending Stages to show a timeline where supported. Check Last Updated after editing. Customers can use **Refresh Status** during their verified session.

Run `npm ci`, `node scripts/syncTracking.mjs --check`, `npm test` and `npm run build`. With Playwright and Chrome installed, run `node tests/chatbot.browser.mjs`. These checks simulate Google services.

Before enabling tracking for customers, use `npm run dev:full` or staging with a private test sheet. Submit a test enquiry to an inbox you control. Match the reference to its row, verify the emailed code, refresh after a staff edit and test ID recovery. Check that a wrong or expired code reveals no data. Repeat the [acceptance checks](GOOGLE_SHEETS_SETUP.md#acceptance-test) for the intended deployment. Publishing the website alone leaves the deployed Google code unchanged.
