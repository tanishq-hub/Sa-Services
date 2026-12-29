/**
 * SA Service — Customer Enquiries (Google Apps Script Integration)
 *
 * Spreadsheet: "SA Service — Customer Enquiries"
 * Timezone: Asia/Kolkata
 * Monthly Tabs: "MMMM yyyy" (e.g., "December 2026", "January 2027")
 * Enquiry ID Format: SA-YYYYMM-0001
 *
 * Required Script Properties (Project Settings -> Script Properties):
 *   - SPREADSHEET_ID: Google Spreadsheet ID (optional if bound to spreadsheet)
 *   - WEBHOOK_SECRET: Shared secret matching server-side APPS_SCRIPT_SECRET
 */

var TIMEZONE = 'Asia/Kolkata';

var HEADERS = [
  'Sr. No.',
  'Enquiry ID',
  'Submission Date',
  'Submission Time',
  'Full Name',
  'Mobile Number',
  'Email Address',
  'City',
  'Service Category',
  'Selected Service',
  'Customer Type',
  'Enquiry Message',
  'Enquiry Source',
  'Consent',
  'Status',
  'Follow-up Date',
  'Remarks',
];

var STATUS_OPTIONS = [
  'New Enquiry',
  'Contacted',
  'Follow-up Required',
  'In Progress',
  'Completed',
  'Closed',
  'Cancelled',
];

var COLUMN_WIDTHS = [
  80,  // 1. Sr. No.
  155, // 2. Enquiry ID
  130, // 3. Submission Date
  130, // 4. Submission Time
  190, // 5. Full Name
  150, // 6. Mobile Number
  220, // 7. Email Address
  140, // 8. City
  190, // 9. Service Category
  210, // 10. Selected Service
  150, // 11. Customer Type
  340, // 12. Enquiry Message
  210, // 13. Enquiry Source
  100, // 14. Consent
  165, // 15. Status
  135, // 16. Follow-up Date
  260, // 17. Remarks
];

/**
 * Health check endpoint (returns no sensitive spreadsheet data).
 */
function doGet() {
  return buildJsonResponse({
    ok: true,
    service: 'SA Service — Customer Enquiries',
    timezone: TIMEZONE,
  });
}

/**
 * Main webhook receiver for validated website form enquiries.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
  } catch (lockErr) {
    return buildJsonResponse({
      ok: false,
      error: 'Service is busy handling concurrent requests. Please retry shortly.',
    });
  }

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return buildJsonResponse({ ok: false, error: 'Missing request payload.' });
    }

    var payload = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();

    // Verify request authentication secret
    var expectedSecret = props.getProperty('WEBHOOK_SECRET');
    if (expectedSecret && !constantTimeEquals(String(payload.secret || ''), expectedSecret)) {
      return buildJsonResponse({ ok: false, error: 'Unauthorized request.' });
    }

    // Validate required customer fields
    var validationError = validateEnquiryPayload(payload);
    if (validationError) {
      return buildJsonResponse({ ok: false, error: validationError });
    }

    // Duplicate / idempotency check
    var idempotencyKey = String(payload.idempotencyKey || '').trim();
    if (idempotencyKey) {
      var cached = getIdempotentResult(idempotencyKey);
      if (cached) {
        return buildJsonResponse(cached);
      }
    }

    var ss = getTargetSpreadsheet(payload.spreadsheetId);
    ss.setSpreadsheetTimeZone(TIMEZONE);

    var now = new Date();
    var monthTabName = getMonthlyTabName(now);
    var yearMonthKey = getYearMonthKey(now);
    var dateDisplay = Utilities.formatDate(now, TIMEZONE, 'dd/MM/yyyy');
    var timeDisplay = Utilities.formatDate(now, TIMEZONE, 'hh:mm:ss a');

    var sheet = getOrCreateMonthlySheet(ss, monthTabName);
    var srNo = getNextSerialNumber(sheet);
    var enquiryId = generateUniqueEnquiryId(sheet, yearMonthKey);

    // Format date & time using spreadsheet-friendly Asia/Kolkata values
    var dateCell = createKolkataDateValue(now);

    var rowValues = [
      srNo,
      enquiryId,
      dateCell,
      timeDisplay,
      sanitizeCell(payload.fullName),
      "'" + cleanMobile(payload.mobile), // Preserve mobile number strictly as text
      sanitizeCell(String(payload.email || '').toLowerCase()),
      sanitizeCell(payload.city),
      sanitizeCell(payload.serviceCategory),
      sanitizeCell(payload.selectedService),
      sanitizeCell(payload.customerType),
      sanitizeCell(payload.enquiryMessage),
      sanitizeCell(payload.enquirySource),
      payload.consent === true ? 'Yes' : 'No',
      'New Enquiry',
      '', // Follow-up Date
      '', // Remarks
    ];

    var targetRow = sheet.getLastRow() + 1;
    var rowRange = sheet.getRange(targetRow, 1, 1, HEADERS.length);
    rowRange.setValues([rowValues]);

    // Apply per-cell alignment, wrapping, and number formatting
    sheet.getRange(targetRow, 1).setNumberFormat('0').setHorizontalAlignment('center');
    sheet.getRange(targetRow, 3).setNumberFormat('dd/MM/yyyy').setHorizontalAlignment('center');
    sheet.getRange(targetRow, 4).setNumberFormat('@').setHorizontalAlignment('center');
    sheet.getRange(targetRow, 6).setNumberFormat('@');
    sheet.getRange(targetRow, 12).setWrap(true);
    sheet.getRange(targetRow, 14).setHorizontalAlignment('center');
    sheet.getRange(targetRow, 15).setHorizontalAlignment('center');
    sheet.getRange(targetRow, 16).setNumberFormat('dd/MM/yyyy').setHorizontalAlignment('center');
    sheet.getRange(targetRow, 17).setWrap(true);
    rowRange.setVerticalAlignment('middle');

    // Keep Status dropdown validation intact on the new row
    applyStatusValidation(sheet.getRange(targetRow, 15));

    SpreadsheetApp.flush();

    var successResponse = {
      ok: true,
      enquiryId: enquiryId,
      srNo: srNo,
      monthTab: monthTabName,
      submittedDate: dateDisplay,
      submittedTime: timeDisplay,
      status: 'New Enquiry',
    };

    if (idempotencyKey) {
      storeIdempotentResult(idempotencyKey, successResponse);
    }

    return buildJsonResponse(successResponse);
  } catch (err) {
    Logger.log('SA Service Apps Script Error: ' + (err && err.stack ? err.stack : String(err)));
    return buildJsonResponse({
      ok: false,
      error: 'Unable to record enquiry in Google Sheets right now.',
    });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Scheduled daily trigger target: ensures current Asia/Kolkata month tab exists.
 */
function ensureCurrentMonthTab() {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    var ss = getTargetSpreadsheet('');
    ss.setSpreadsheetTimeZone(TIMEZONE);
    var monthTabName = getMonthlyTabName(new Date());
    getOrCreateMonthlySheet(ss, monthTabName);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Run once manually in the Apps Script editor to install the daily trigger.
 */
function setupDailyMonthlyTabTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'ensureCurrentMonthTab') {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }
  ScriptApp.newTrigger('ensureCurrentMonthTab')
    .timeBased()
    .everyDays(1)
    .atHour(0)
    .nearMinute(5)
    .inTimezone(TIMEZONE)
    .create();

  ensureCurrentMonthTab();
}

function getTargetSpreadsheet(overrideId) {
  var props = PropertiesService.getScriptProperties();
  var id = String(overrideId || props.getProperty('SPREADSHEET_ID') || '').trim();
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  var active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('SPREADSHEET_ID script property is not configured.');
  }
  return active;
}

function getMonthlyTabName(dateObj) {
  return Utilities.formatDate(dateObj, TIMEZONE, 'MMMM yyyy');
}

function getYearMonthKey(dateObj) {
  return Utilities.formatDate(dateObj, TIMEZONE, 'yyyyMM');
}

function createKolkataDateValue(dateObj) {
  var y = Number(Utilities.formatDate(dateObj, TIMEZONE, 'yyyy'));
  var m = Number(Utilities.formatDate(dateObj, TIMEZONE, 'MM')) - 1;
  var d = Number(Utilities.formatDate(dateObj, TIMEZONE, 'dd'));
  return new Date(y, m, d, 0, 0, 0);
}

function getOrCreateMonthlySheet(ss, tabName) {
  var sheet = ss.getSheetByName(tabName);
  if (sheet) {
    return sheet;
  }
  sheet = ss.insertSheet(tabName);
  formatNewMonthlySheet(sheet);
  return sheet;
}

function formatNewMonthlySheet(sheet) {
  // 1. Add headers
  var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  headerRange.setValues([HEADERS]);
  headerRange
    .setBackground('#212121')
    .setFontColor('#FFFFFF')
    .setFontWeight('bold')
    .setFontFamily('Inter')
    .setFontSize(10)
    .setVerticalAlignment('middle')
    .setHorizontalAlignment('left');
  headerRange.setBorder(
    false,
    false,
    true,
    false,
    false,
    false,
    '#6CE3A3',
    SpreadsheetApp.BorderStyle.SOLID_MEDIUM,
  );
  sheet.setRowHeight(1, 36);

  // 2. Column widths and column defaults
  for (var i = 0; i < COLUMN_WIDTHS.length; i++) {
    sheet.setColumnWidth(i + 1, COLUMN_WIDTHS[i]);
  }
  sheet.getRange(2, 6, 999, 1).setNumberFormat('@');
  sheet.getRange(2, 3, 999, 1).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(2, 16, 999, 1).setNumberFormat('dd/MM/yyyy');
  sheet.getRange(2, 12, 999, 1).setWrap(true);
  sheet.getRange(2, 17, 999, 1).setWrap(true);

  // 3. Freeze header row and enable filter
  sheet.setFrozenRows(1);
  if (!sheet.getFilter()) {
    sheet.getRange(1, 1, 1, HEADERS.length).createFilter();
  }

  // 4. Alternating white & subtle off-white rows
  var bandRange = sheet.getRange(1, 1, 1000, HEADERS.length);
  var banding = bandRange.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
  banding
    .setHeaderRowColor('#212121')
    .setFirstRowColor('#FFFFFF')
    .setSecondRowColor('#F5F7F6');

  // 5. Status dropdown validation & conditional formatting
  var statusColumnRange = sheet.getRange(2, 15, 999, 1);
  applyStatusValidation(statusColumnRange);
  applyStatusConditionalFormatting(sheet, statusColumnRange);

  // 6. Protect header row with warning guard so staff can freely edit statuses/follow-ups/remarks
  try {
    var protection = headerRange.protect().setDescription('SA Service Header Row');
    protection.setWarningOnly(true);
  } catch (protErr) {
    // Non-fatal if sheet protection cannot be set under delegated user permissions
  }
}

function applyStatusValidation(range) {
  var rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(STATUS_OPTIONS, true)
    .setAllowInvalid(false)
    .build();
  range.setDataValidation(rule);
}

function applyStatusConditionalFormatting(sheet, range) {
  var rulesConfig = [
    { label: 'New Enquiry', bg: '#E3F2FD', fg: '#0D47A1' },
    { label: 'Contacted', bg: '#F3E5F5', fg: '#4A148C' },
    { label: 'Follow-up Required', bg: '#FFF3E0', fg: '#E65100' },
    { label: 'In Progress', bg: '#FFFDE7', fg: '#827717' },
    { label: 'Completed', bg: '#E8F5E9', fg: '#1B5E20' },
    { label: 'Closed', bg: '#EEEEEE', fg: '#424242' },
    { label: 'Cancelled', bg: '#FFEBEE', fg: '#B71C1C' },
  ];

  var rules = sheet.getConditionalFormatRules();
  for (var i = 0; i < rulesConfig.length; i++) {
    var cfg = rulesConfig[i];
    var rule = SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo(cfg.label)
      .setBackground(cfg.bg)
      .setFontColor(cfg.fg)
      .setBold(true)
      .setRanges([range])
      .build();
    rules.push(rule);
  }
  sheet.setConditionalFormatRules(rules);
}

function getNextSerialNumber(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;
  var values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  var maxSr = 0;
  for (var i = 0; i < values.length; i++) {
    var n = Number(values[i][0]);
    if (!isNaN(n) && n > maxSr) {
      maxSr = n;
    }
  }
  return maxSr + 1;
}

function generateUniqueEnquiryId(sheet, yearMonthKey) {
  var props = PropertiesService.getScriptProperties();
  var propKey = 'SEQ_ENQ_' + yearMonthKey;
  var storedSeq = Number(props.getProperty(propKey) || '0');
  var sheetMaxSeq = 0;

  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var ids = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
    var pattern = new RegExp('^SA-' + yearMonthKey + '-(\\d+)$');
    for (var i = 0; i < ids.length; i++) {
      var m = String(ids[i][0] || '').trim().match(pattern);
      if (m) {
        var seq = Number(m[1]);
        if (!isNaN(seq) && seq > sheetMaxSeq) {
          sheetMaxSeq = seq;
        }
      }
    }
  }

  var nextSeq = Math.max(storedSeq, sheetMaxSeq) + 1;
  props.setProperty(propKey, String(nextSeq));

  var padded = ('0000' + String(nextSeq)).slice(-4);
  if (nextSeq > 9999) {
    padded = String(nextSeq);
  }
  return 'SA-' + yearMonthKey + '-' + padded;
}

function validateEnquiryPayload(payload) {
  var fullName = String(payload.fullName || '').trim();
  var mobile = cleanMobile(payload.mobile);
  var email = String(payload.email || '').trim();
  var selectedService = String(payload.selectedService || payload.serviceCategory || '').trim();

  if (!fullName || !mobile || !email || !selectedService) {
    return 'Full name, mobile number, email address, and service are required.';
  }
  if (mobile.replace(/\D/g, '').length < 10) {
    return 'Please provide a valid mobile number.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Please provide a valid email address.';
  }
  if (payload.consent !== true) {
    return 'Customer privacy consent is required.';
  }
  if (containsSensitiveData(payload.enquiryMessage) || containsSensitiveData(payload.city)) {
    return 'Please do not include Aadhaar, PAN, or banking credentials in enquiry forms.';
  }
  return '';
}

function containsSensitiveData(value) {
  var str = String(value || '');
  if (!str) return false;
  var panRegex = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
  var aadhaarRegex = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
  return panRegex.test(str) || aadhaarRegex.test(str);
}

function cleanMobile(mobile) {
  return String(mobile || '').replace(/[\r\n\t]/g, '').trim();
}

function sanitizeCell(value) {
  var str = String(value || '').replace(/\r\n/g, '\n').trim();
  if (!str) return '';
  // Prevent spreadsheet formula injection (=, +, -, @)
  if (/^[=+\-@]/.test(str)) {
    return "'" + str;
  }
  return str;
}

function constantTimeEquals(a, b) {
  if (a.length !== b.length) return false;
  var diff = 0;
  for (var i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function getIdempotentResult(key) {
  try {
    var raw = CacheService.getScriptCache().get('IDEMP_' + key);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function storeIdempotentResult(key, responseObj) {
  try {
    CacheService.getScriptCache().put('IDEMP_' + key, JSON.stringify(responseObj), 1800);
  } catch (e) {
    // Cache is best-effort
  }
}

function buildJsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}
