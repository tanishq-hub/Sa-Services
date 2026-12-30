/**
 * SA Service — Customer Enquiries (Google Apps Script Integration)
 *
 * Spreadsheet: "SA Service — Customer Enquiries"
 * Timezone: Asia/Kolkata
 * Monthly Tabs: "MMMM yyyy" (e.g., "December 2026", "January 2027")
 * Tracking ID: SA-HLD01-26 (legacy SA-YYYYMM-0001 supported)
 *
 * Required Script Properties (Project Settings -> Script Properties):
 *   - SPREADSHEET_ID: Google Spreadsheet ID (optional if bound to spreadsheet)
 *   - WEBHOOK_SECRET: Shared secret matching server-side APPS_SCRIPT_SECRET
 * Tracking also requires SPREADSHEET_ID, an independent TRACKING_SECRET
 * and the owner's setupEnquiryTracking() authorisation.
 */

var TIMEZONE = 'Asia/Kolkata';

var HEADERS = [
  'Sr. No.', 'Tracking ID', 'Submission Date', 'Submission Time',
  'Full Name', 'Mobile Number', 'Email Address', 'City', 'Service Category',
  'Selected Service', 'Service Code', 'Customer Type', 'Enquiry Message',
  'Enquiry Source', 'Consent', 'Status', 'Progress Stage', 'Customer Update',
  'Internal Remarks', 'Follow-up Date', 'Last Updated',
  'Preferred Date', 'Preferred Time', 'Consultation Mode',
  'Completed Stages', 'Pending Stages', 'Submission Key'
];

var STAGE_OPTIONS = [
  'Enquiry Received', 'Initial Consultation', 'Information Requested',
  'Documents Under Review', 'Application Processing', 'Awaiting Confirmation',
  'Service Completed',
];
var TRACKED_FIELDS = ['Status', 'Progress Stage', 'Customer Update', 'Follow-up Date', 'Completed Stages', 'Pending Stages'];
var TIMESTAMP_FORMAT = 'd mmmm yyyy, h:mm AM/PM "IST"';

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
  80, 175, 140, 140, 190, 150, 220, 140, 190, 210, 125, 150, 340, 185,
  100, 170, 235, 340, 260, 145, 235, 145, 140, 180, 250, 250, 160
];

// Keep this first in the editor. The deployment owner runs it from the editor or bound sheet.
function setupEnquiryTracking() {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('TRACKING_SECRET');
  if (!/^[a-f0-9]{64}$/.test(key || '') || key === props.getProperty('WEBHOOK_SECRET') ||
      !props.getProperty('WEBHOOK_SECRET') || !props.getProperty('SPREADSHEET_ID')) {
    throw new Error('Configure SPREADSHEET_ID and two independent secrets first.');
  }
  if (MailApp.getRemainingDailyQuota() < 1) throw new Error('Email is unavailable.');
  migrateMonthlyTabs();
  setupTrackingEditTrigger();
  setupDailyMonthlyTabTrigger();
  props.setProperty('TRACKING_PROVIDER', 'mailapp');
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('SA Services')
    .addItem('Enable email tracking', 'enableTrackingFromSheet')
    .addToUi();
}

function enableTrackingFromSheet() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet();
  var props = PropertiesService.getScriptProperties();
  if (!sheet || sheet.getId() !== props.getProperty('SPREADSHEET_ID')) {
    throw new Error('Open the original SA Services enquiry spreadsheet as its owner.');
  }
  var ui = SpreadsheetApp.getUi();
  if (ui.alert('Enable email tracking', 'Continue only as the deployment owner. This updates monthly tabs and installs the two tracking triggers. No test email is sent.', ui.ButtonSet.OK_CANCEL) !== ui.Button.OK) return;
  setupEnquiryTracking();
  sheet.toast('Email tracking enabled. Both triggers were installed.', 'SA Services', 10);
}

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
    var payload = JSON.parse(e.postData.contents);
    var props = PropertiesService.getScriptProperties();
    var expectedSecret = props.getProperty('WEBHOOK_SECRET');
    if (!expectedSecret || !constantTimeEquals(String(payload.secret || ''), expectedSecret)) {
      return buildJsonResponse({ ok: false, error: 'Unauthorized request.' });
    }

    // Private deployment check. Never return property values or look up a customer.
    if (payload.trackingAction === 'readiness') {
      var trackingKey = props.getProperty('TRACKING_SECRET') || '';
      var checks = {
        keyConfigured: /^[a-f0-9]{64}$/.test(trackingKey) && trackingKey !== expectedSecret,
        keyMatches: !!trackingKey && constantTimeEquals(String(payload.trackingSecret || ''), trackingKey),
        workbookMatches: !!payload.spreadsheetId && props.getProperty('SPREADSHEET_ID') === payload.spreadsheetId,
        providerEnabled: props.getProperty('TRACKING_PROVIDER') === 'mailapp',
        mailAvailable: false,
        editTrigger: false,
        monthlyTrigger: false,
      };
      try { checks.mailAvailable = MailApp.getRemainingDailyQuota() > 0; } catch (ignored) {}
      try {
        ScriptApp.getProjectTriggers().forEach(function(trigger) {
          if (trigger.getHandlerFunction() === 'onTrackingEdit') checks.editTrigger = true;
          if (trigger.getHandlerFunction() === 'ensureCurrentMonthTab') checks.monthlyTrigger = true;
        });
      } catch (ignored) {}
      return buildJsonResponse({ ok: true, checks: checks });
    }

    lock.waitLock(12000);
    if (payload.trackingAction) {
      return buildJsonResponse(handleTracking(payload, props));
    }

    // Validate required customer fields
    var validationError = validateEnquiryPayload(payload);
    if (validationError) {
      return buildJsonResponse({ ok: false, error: validationError });
    }

    // Duplicate / idempotency check
    var idempotencyKey = String(payload.idempotencyKey || '').trim();
    if (!/^[a-zA-Z0-9_-]{8,80}$/.test(idempotencyKey)) {
      return buildJsonResponse({ ok: false, error: 'Invalid submission key.' });
    }
    var service = payload.selectedService || payload.serviceCategory;
    var code = serviceCodeFor(service, payload.serviceCategory);
    if (payload.serviceCode && payload.serviceCode !== code) {
      return buildJsonResponse({ ok: false, error: 'Incorrect service code.' });
    }
    if (idempotencyKey) {
      var cached = getIdempotentResult(idempotencyKey);
      if (cached) {
        return buildJsonResponse(cached);
      }
    }

    var ss = getTargetSpreadsheet(payload.spreadsheetId);
    var prior = savedSubmission(ss, idempotencyKey);
    if (prior) return buildJsonResponse(prior);
    ss.setSpreadsheetTimeZone(TIMEZONE);

    var now = new Date();
    var monthTabName = getMonthlyTabName(now);
    var yearMonthKey = getYearMonthKey(now);
    var dateDisplay = Utilities.formatDate(now, TIMEZONE, 'dd/MM/yyyy');
    var timeDisplay = Utilities.formatDate(now, TIMEZONE, 'hh:mm:ss a');

    var sheet = getOrCreateMonthlySheet(ss, monthTabName);
    var columns = ensureTrackingColumns(sheet);
    var srNo = getNextSerialNumber(sheet, columns['Sr. No.']);
    var enquiryId = generateUniqueEnquiryId(sheet, yearMonthKey, columns['Tracking ID'], code);

    var appointment = payload.consultation || {};
    var rowValues = [
      srNo, enquiryId, createKolkataDateValue(now), timeDisplay,
      sanitizeCell(payload.fullName), "'" + cleanMobile(payload.mobile),
      sanitizeCell(String(payload.email).toLowerCase()), sanitizeCell(payload.city),
      sanitizeCell(payload.serviceCategory), sanitizeCell(service), code,
      sanitizeCell(payload.customerType), sanitizeCell(payload.enquiryMessage),
      sanitizeCell(payload.enquirySource), 'Yes', 'New Enquiry', 'Enquiry Received',
      '', '', '', now, sanitizeCell(appointment.date), sanitizeCell(appointment.time),
      sanitizeCell(appointment.mode), '', '', 'req_' + idempotencyKey
    ];

    var targetRow = sheet.getLastRow() + 1;
    if (targetRow > sheet.getMaxRows()) sheet.insertRowsAfter(targetRow - 1, 1);
    // Match by header even when staff have moved columns or added their own.
    var ordered = new Array(sheet.getLastColumn()).fill('');
    HEADERS.forEach(function(name, index) {
      ordered[columns[name] - 1] = rowValues[index];
    });
    sheet.getRange(targetRow, 1, 1, ordered.length).setValues([ordered]).setVerticalAlignment('middle');
    function cell(name) { return sheet.getRange(targetRow, columns[name]); }
    cell('Sr. No.').setNumberFormat('0').setHorizontalAlignment('center');
    cell('Submission Date').setNumberFormat('dd/MM/yyyy').setHorizontalAlignment('center');
    cell('Submission Time').setNumberFormat('@').setHorizontalAlignment('center');
    cell('Mobile Number').setNumberFormat('@');
    cell('Enquiry Message').setWrap(true);
    cell('Consent').setHorizontalAlignment('center');
    cell('Status').setHorizontalAlignment('center');
    cell('Follow-up Date').setNumberFormat('dd/MM/yyyy').setHorizontalAlignment('center');
    cell('Internal Remarks').setWrap(true);
    cell('Last Updated').setNumberFormat(TIMESTAMP_FORMAT);
    applyStatusValidation(cell('Status'));
    applyStageValidation(cell('Progress Stage'), code);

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

    // Delivery failure must never turn a stored enquiry into a failed submission.
    if (props.getProperty('TRACKING_PROVIDER') === 'mailapp' && validMailbox(payload.email)) {
      try {
        var binding = trackingDigest(String(payload.email).toLowerCase(), expectedSecret);
        if (allowTrackingRequest(props, 'receipt_' + binding, now.getTime(), 3, 3600000, 0) &&
            MailApp.getRemainingDailyQuota() > 0) {
          MailApp.sendEmail(payload.email, 'SA Service tracking reference',
            'Your Tracking ID: ' + enquiryId + '. Use this reference in the SA Financial Assistant.' +
            (payload.consultation ? ' Our team will contact you to confirm your appointment.' : ''));
        }
      } catch (ignored) { /* The stored reference is returned in the browser. */ }
    }
    return buildJsonResponse(successResponse);
  } catch (err) {
    // Do not log request contents, provider errors, contact details or codes.
    return buildJsonResponse({
      ok: false,
      error: 'Unable to record enquiry in Google Sheets right now.',
    });
  } finally {
    if (lock.hasLock()) lock.releaseLock();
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
    pruneTrackingState(PropertiesService.getScriptProperties(), Date.now());
    var monthTabName = getMonthlyTabName(new Date());
    getOrCreateMonthlySheet(ss, monthTabName);
  } finally {
    if (lock.hasLock()) lock.releaseLock();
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
  if (sheet.getMaxColumns() < HEADERS.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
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
  sheet.getRange(2, 22, 999, 2).setNumberFormat('@');
  sheet.getRange(2, 13, 999, 1).setWrap(true);
  sheet.getRange(2, 17, 999, 1).setWrap(true);

  // 3. Freeze header row and enable filter
  sheet.setFrozenRows(1);
  if (!sheet.getFilter()) {
    sheet.getRange(1, 1, sheet.getMaxRows(), HEADERS.length).createFilter();
  }

  // 4. Alternating white & subtle off-white rows
  var bandRange = sheet.getRange(1, 1, 1000, HEADERS.length);
  var banding = bandRange.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, true, false);
  banding
    .setHeaderRowColor('#212121')
    .setFirstRowColor('#FFFFFF')
    .setSecondRowColor('#F5F7F6');

  // 5. Status dropdown validation & conditional formatting
  var statusColumnRange = sheet.getRange(2, 16, 999, 1);
  applyStatusConditionalFormatting(sheet, statusColumnRange);
  formatTrackingColumns(sheet, readColumns(sheet));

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

function getNextSerialNumber(sheet, serialColumn) {
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return 1;
  var values = sheet.getRange(2, serialColumn, lastRow - 1, 1).getValues();
  var maxSr = 0;
  for (var i = 0; i < values.length; i++) {
    var n = Number(values[i][0]);
    if (!isNaN(n) && n > maxSr) {
      maxSr = n;
    }
  }
  return maxSr + 1;
}

// Called inside doPost's script lock, only after validation and retry checks.
// Persist the high-water mark before writing. Failed writes can leave gaps.
function generateUniqueEnquiryId(sheet, yearMonthKey, idColumn, code) {
  if (!/^20\d{2}(0[1-9]|1[0-2])$/.test(yearMonthKey)) throw new Error('Unsupported date');
  var props = PropertiesService.getScriptProperties();
  var key = 'SEQ_SERVICE_' + yearMonthKey + '_' + code;
  var high = Number(props.getProperty(key) || 0);
  var prefix = 'SA-' + code + MONTH_CODES[Number(yearMonthKey.slice(4)) - 1];
  var year = yearMonthKey.slice(2, 4);
  if (sheet.getLastRow() > 1) {
    var ids = sheet.getRange(2, idColumn, sheet.getLastRow() - 1, 1).getValues();
    ids.forEach(function(row) {
      var parsed = parseTrackingId(row[0]);
      if (parsed && parsed.code === code && parsed.tab === sheet.getName()) high = Math.max(high, parsed.sequence);
    });
  }
  var next = high + 1;
  if (!Number.isSafeInteger(next) || next > 999999999999) throw new Error('Invalid sequence');
  props.setProperty(key, String(next));
  return prefix + String(next).padStart(2, '0') + '-' + year;
}

// A durable key on the same row handles cache eviction and retries after midnight.
// Only submission deduplication uses a workbook-wide key search. Tracking is tab-specific.
function savedSubmission(ss, key) {
  var marker = 'req_' + key;
  var hits = ss.createTextFinder(marker).matchEntireCell(true).matchCase(true).findAll();
  for (var i = 0; i < hits.length; i++) {
    var sheet = hits[i].getSheet();
    if (!isMonthlySheet(sheet) || hits[i].getRow() < 2) continue;
    var cols = readColumns(sheet);
    if (cols['Submission Key'] !== hits[i].getColumn()) continue;
    var row = sheet.getRange(hits[i].getRow(), 1, 1, sheet.getLastColumn()).getValues()[0];
    var parsed = parseTrackingId(row[cols['Tracking ID'] - 1]);
    if (!parsed || row[cols['Submission Key'] - 1] !== marker) throw new Error('Check saved reference');
    return {ok: true, enquiryId: parsed.id, srNo: row[cols['Sr. No.'] - 1], monthTab: sheet.getName()};
  }
  return null;
}

function validMailbox(email) {
  return /^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/i.test(String(email || ''));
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
  if (!validMailbox(email)) {
    return 'Please provide a valid email address.';
  }
  if (payload.consultation) {
    var pref = payload.consultation;
    var when = Date.parse(pref.date + 'T' + pref.time + ':00+05:30');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pref.date) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(pref.time) ||
        !isFinite(when) || when <= Date.now() || ['Phone','Email','WhatsApp'].indexOf(pref.mode) < 0) {
      return 'Choose a valid future consultation time.';
    }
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

// Monthly schema and staff edits
function isMonthlySheet(sheet) {
  var parts = sheet.getName().split(' ');
  return parts.length === 2 && MONTHS.indexOf(parts[0]) !== -1 && /^\d{4}$/.test(parts[1]);
}

function readColumns(sheet) {
  var columns = Object.create(null);
  var names = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  names.forEach(function(value, i) {
    var name = String(value).trim();
    if (name === 'Enquiry ID') name = 'Tracking ID';
    if (HEADERS.indexOf(name) === -1) return;
    if (columns[name]) throw new Error('Duplicate enquiry header in ' + sheet.getName());
    columns[name] = i + 1;
  });
  return columns;
}

function ensureTrackingColumns(sheet) {
  var columns = readColumns(sheet);
  if (columns['Tracking ID']) {
    var header = sheet.getRange(1, columns['Tracking ID']);
    if (header.getValue() === 'Enquiry ID') header.setValue('Tracking ID');
  }
  var missing = HEADERS.filter(function(name) { return !columns[name]; });
  if (!missing.length) return columns;
  if (!columns['Tracking ID'] || !columns['Email Address'] || !columns['Submission Date']) {
    throw new Error('Check the original enquiry headers in ' + sheet.getName());
  }
  var last = sheet.getLastColumn();
  if (last + missing.length > sheet.getMaxColumns()) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), last + missing.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, last + 1, 1, missing.length).setValues([missing])
    .setBackground('#212121').setFontColor('#FFFFFF').setFontWeight('bold')
    .setFontFamily('Inter').setVerticalAlignment('middle');
  missing.forEach(function(name, i) {
    columns[name] = last + i + 1;
    sheet.setColumnWidth(columns[name], COLUMN_WIDTHS[HEADERS.indexOf(name)]);
  });
  formatTrackingColumns(sheet, columns);
  return columns;
}

function applyStageValidation(range, code) {
  range.setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(WORKFLOWS[code] || STAGE_OPTIONS, true).setAllowInvalid(true).build());
}

function formatTrackingColumns(sheet, columns) {
  function data(name) { return sheet.getRange(2, columns[name], sheet.getMaxRows() - 1, 1); }
  applyStatusValidation(data('Status'));
  applyStageValidation(data('Progress Stage'));
  ['Preferred Date','Preferred Time','Submission Key'].forEach(function(name) { data(name).setNumberFormat('@'); });
  data('Customer Update').setWrap(true).setNumberFormat('@');
  data('Internal Remarks').setWrap(true).setNumberFormat('@');
  data('Follow-up Date').setNumberFormat('dd/MM/yyyy');
  data('Last Updated').setNumberFormat(TIMESTAMP_FORMAT);
}

// Run once on upgrade. No historical values, remarks or dates are backfilled.
function migrateMonthlyTabs() {
  var ss = getTargetSpreadsheet('');
  ss.setSpreadsheetTimeZone(TIMEZONE);
  ss.getSheets().filter(isMonthlySheet).forEach(function(sheet) {
    var lock = LockService.getScriptLock();
    lock.waitLock(25000);
    try {
      var columns = ensureTrackingColumns(sheet);
      formatTrackingColumns(sheet, columns);
      if (sheet.getLastRow() > 1) {
        var records = sheet.getRange(2, 1, sheet.getLastRow() - 1, sheet.getLastColumn()).getValues();
        records.forEach(function(row, index) {
          var ref = parseTrackingId(row[columns['Tracking ID'] - 1]);
          if (!ref) return;
          var code = ref.code || serviceCodeFor(row[columns['Selected Service'] - 1], row[columns['Service Category'] - 1]);
          var existing = sheet.getRange(index + 2, columns['Service Code']);
          if (existing.isBlank()) existing.setValue(code);
          if (WORKFLOWS[code]) applyStageValidation(sheet.getRange(index + 2, columns['Progress Stage']), code);
        });
      }
      // Extend the original header-only filter so sorts keep the whole record together.
      var filter = sheet.getFilter();
      if (filter && filter.getRange().getRow() === 1 && filter.getRange().getColumn() === 1 &&
          filter.getRange().getLastColumn() < sheet.getLastColumn()) {
        var criteria = [];
        var filterWidth = filter.getRange().getLastColumn();
        for (var i = 1; i <= filterWidth; i++) {
          criteria[i] = filter.getColumnFilterCriteria(i);
        }
        filter.remove();
        var expanded = sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getLastColumn()).createFilter();
        criteria.forEach(function(rule, index) {
          if (rule) expanded.setColumnFilterCriteria(index, rule);
        });
      }
      SpreadsheetApp.flush();
    } finally {
      lock.releaseLock();
    }
  });
}

function setupTrackingEditTrigger() {
  var ss = getTargetSpreadsheet('');
  ScriptApp.getProjectTriggers().forEach(function(trigger) {
    if (trigger.getHandlerFunction() === 'onTrackingEdit') ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger('onTrackingEdit').forSpreadsheet(ss).onEdit().create();
}

function onTrackingEdit(e) {
  var range = e.range;
  var sheet = range.getSheet();
  if (!isMonthlySheet(sheet) || range.getLastRow() < 2) return;
  var columns = readColumns(sheet);
  if (!TRACKED_FIELDS.some(function(name) {
    return columns[name] >= range.getColumn() && columns[name] <= range.getLastColumn();
  })) return;
  stampTrackingRows(sheet, Math.max(2, range.getRow()), range.getLastRow());
}

// Also call this explicitly after script writes. External API writers must set
// Last Updated in their own batch. Never timestamp blank or header rows.
function stampTrackingRows(sheet, first, last) {
  var columns = readColumns(sheet);
  first = Math.max(2, first);
  last = Math.min(last, sheet.getLastRow());
  if (first > last) return;
  var ids = sheet.getRange(first, columns['Tracking ID'], last - first + 1, 1).getValues();
  var now = new Date();
  var start = 0;
  for (var i = 0; i <= ids.length; i++) {
    if (i < ids.length && ids[i][0]) continue;
    if (i > start) {
      sheet.getRange(first + start, columns['Last Updated'], i - start, 1)
        .setValue(now).setNumberFormat(TIMESTAMP_FORMAT);
    }
    start = i + 1;
  }
}

// Private tracking. Script Properties and the doPost script lock are shared
// across all website instances. No raw codes or session tokens are stored.
var STATE_PREFIX = 'SA_TRACK_';
var MINUTE = 60000;
function trackingDigest(value, secret) {
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(value, secret));
}

function readState(props, key, now) {
  var raw = props.getProperty(STATE_PREFIX + key);
  if (!raw) return null;
  var state = JSON.parse(raw);
  return state.expires > now ? state : null;
}

function writeState(props, key, state) {
  props.setProperty(STATE_PREFIX + key, JSON.stringify(state));
}

function pruneTrackingState(props, now) {
  if (readState(props, 'cleanup', now)) return;
  var all = props.getProperties();
  Object.keys(all).forEach(function(key) {
    if (key.indexOf(STATE_PREFIX) === 0 && JSON.parse(all[key]).expires <= now) {
      props.deleteProperty(key);
    }
  });
  writeState(props, 'cleanup', { expires: now + 5 * MINUTE });
}

function allowTrackingRequest(props, key, now, limit, windowMs, cooldown) {
  var state = readState(props, key, now) || { count: 0, last: 0, expires: now + windowMs };
  if (state.count >= limit || now - state.last < cooldown) return false;
  state.count++;
  state.last = now;
  writeState(props, key, state);
  return true;
}

function handleTracking(payload, props) {
  var secret = props.getProperty('TRACKING_SECRET') || '';
  var id = String(payload.enquiryId || '');
  var action = payload.trackingAction;
  var recovery = action === 'recover' || action === 'recover-verify';
  var parsed = parseTrackingId(id);
  if (recovery) {
    if (!validMailbox(payload.email)) return {ok: false, error: 'invalid_email'};
    id = 'recovery_' + trackingDigest(payload.email, secret);
  } else if (!parsed || parsed.id !== id) return { ok: false, error: 'invalid_id' };
  if (!/^[a-f0-9]{64}$/.test(secret) || !constantTimeEquals(payload.trackingSecret || '', secret) ||
      props.getProperty('TRACKING_PROVIDER') !== 'mailapp' || !props.getProperty('SPREADSHEET_ID') ||
      !/^[a-f0-9]{64}$/.test(payload.clientKey)) {
    return { ok: false, error: 'unavailable' };
  }
  var now = Date.now();
  pruneTrackingState(props, now);
  var initiating = action === 'initiate' || action === 'recover';
  if (!allowTrackingRequest(props, (initiating ? 'send_' : 'read_') + payload.clientKey,
      now, initiating ? 10 : 60, 10 * MINUTE, 0)) {
    return { ok: false, error: 'limited' };
  }

  var challengeKey = 'otp_' + id;
  var sessionKey = 'session_' + payload.sessionHash;
  var accepted = { ok: true, result: 'accepted' };
  var invalid = { ok: false, error: 'invalid_code' };
  var expired = { ok: false, error: 'expired_session' };
  if (initiating) {
    if (!/^\d{6}$/.test(payload.code) || !/^[a-f0-9]{64}$/.test(payload.challenge) ||
        MailApp.getRemainingDailyQuota() < 1) return { ok: false, error: 'unavailable' };
    // Unknown IDs, missing recipients, per-record limits and rejected addresses
    // all use the same public response as a successful send.
    if (!allowTrackingRequest(props, 'id_' + id, now, 3, 15 * MINUTE, MINUTE)) return accepted;
    var recipient = recovery
      ? (matchingReferences(payload.email, true).length ? {email: payload.email} : null)
      : findEnquiry(id, false);
    if (!recipient) return accepted;
    var binding = trackingDigest(recipient.email, secret);
    if (!allowTrackingRequest(props, 'mail_' + binding, now, 5, 15 * MINUTE, MINUTE)) return accepted;
    try {
      MailApp.sendEmail(recipient.email, 'Your SA Service verification code',
        'Your code for ' + (recovery ? 'tracking ID recovery' : id) + ' is ' + payload.code +
        '. It expires in 5 minutes. Never share this code. If you did not request it, ignore this email.');
    } catch (error) {
      return accepted;
    }
    writeState(props, challengeKey, {
      challenge: payload.challenge,
      proof: trackingDigest(id + ':' + payload.challenge + ':' + payload.code, secret),
      binding: binding, attempts: 0, expires: now + 5 * MINUTE
    });
    return accepted;
  }

  if (!/^[a-f0-9]{64}$/.test(payload.sessionHash)) return expired;
  if (action === 'verify' || action === 'recover-verify') {
    var state = readState(props, challengeKey, now);
    if (!state || state.challenge !== payload.challenge || state.attempts >= 5) return invalid;
    state.attempts++;
    writeState(props, challengeKey, state);
    if (!constantTimeEquals(state.proof,
        trackingDigest(id + ':' + payload.challenge + ':' + payload.code, secret))) return invalid;
    props.deleteProperty(STATE_PREFIX + challengeKey);
    if (recovery) {
      return {ok: true, result: 'references', references: matchingReferences(payload.email, false)};
    }
    var expires = now + 10 * MINUTE;
    writeState(props, sessionKey, { id: id, binding: state.binding, expires: expires });
    return { ok: true, result: 'verified', expires: expires };
  }

  if (action !== 'progress' && action !== 'refresh') return expired;
  var session = readState(props, sessionKey, now);
  if (!session || session.id !== id) return expired;
  var record = findEnquiry(id, true);
  if (!record) return { ok: false, error: 'missing' };
  if (!constantTimeEquals(session.binding, trackingDigest(record.email, secret))) {
    props.deleteProperty(STATE_PREFIX + sessionKey);
    return expired;
  }
  return { ok: true, result: 'progress', progress: record.progress };
}

// Read only the ID column of the indicated month, then one matching row.
// Recheck the reference in the same snapshot as the email and public fields.
function findEnquiry(id, includeProgress) {
  var parsed = parseTrackingId(id);
  var sheet = getTargetSpreadsheet('').getSheetByName(parsed.tab);
  if (!sheet || sheet.getLastRow() < 2) return null;
  var columns = readColumns(sheet);
  var matches = sheet.getRange(2, columns['Tracking ID'], sheet.getLastRow() - 1, 1)
    .createTextFinder(id).matchEntireCell(true).matchCase(true).findAll();
  if (matches.length !== 1) return null;
  var rowNumber = matches[0].getRow();
  var idCol = columns['Tracking ID'];
  var emailCol = columns['Email Address'];
  var first = includeProgress ? 1 : Math.min(idCol, emailCol);
  var end = includeProgress ? sheet.getLastColumn() : Math.max(idCol, emailCol);
  var range = sheet.getRange(rowNumber, first, 1, end - first + 1);
  var row = range.getValues()[0];
  var formulas = range.getFormulas()[0];
  if (row[idCol - first] !== id || formulas[idCol - first] || formulas[emailCol - first]) return null;
  var email = String(row[emailCol - first] || '').trim().toLowerCase();
  // MailApp accepts comma-separated recipients. Only permit a single mailbox.
  if (!/^[a-z0-9._%+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(email)) return null;
  if (!includeProgress) return { email: email };

  // Never publish formulas pointing at staff notes or contact cells.
  function field(name) {
    var index = columns[name] - 1;
    if (formulas[index]) throw new Error('Public fields must contain literal values.');
    return row[index];
  }
  function displayDate(name, time) {
    var value = field(name);
    if (!(value instanceof Date)) {
      return /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(value) && !time ? value : '';
    }
    return Utilities.formatDate(value, TIMEZONE, time ? "d MMMM yyyy, h:mm a 'IST'" : 'd MMMM yyyy');
  }
  var status = field('Status');
  var service = String(field('Selected Service') || field('Service Category') || '');
  var stage = String(field('Progress Stage') || '');
  var update = String(field('Customer Update') == null ? '' : field('Customer Update'));
  var text = [service, stage, update].join('\n');
  var mobile = String(row[columns['Mobile Number'] - 1] || '').replace(/\D/g, '');
  if (containsSensitiveData(text) || text.toLowerCase().indexOf(email) >= 0 ||
      (mobile.length >= 10 && text.replace(/\D/g, '').indexOf(mobile.slice(-10)) >= 0) ||
      /docs\.google\.com\/spreadsheets|script\.google\.com\/macros/i.test(text)) {
    return null;
  }
  return {
    email: email,
    progress: {
      enquiryId: id,
      selectedService: service,
      submittedDate: displayDate('Submission Date', false),
      status: STATUS_OPTIONS.indexOf(status) === -1 ? '' : status,
      progressStage: stage,
      customerUpdate: update,
      lastUpdated: displayDate('Last Updated', true),
      followUpDate: displayDate('Follow-up Date', false),
      timeline: recordedStages(parsed.code || serviceCodeFor(service), stage, field('Completed Stages'), field('Pending Stages'))
    }
  };
}

function recordedStages(code, current, completed, pending) {
  var workflow = WORKFLOWS[code];
  if (!workflow || workflow.indexOf(current) < 0) return [];
  function list(value) { return String(value || '').split(/[,;\n]/).map(function(s) { return s.trim(); }); }
  var done = list(completed);
  var waiting = list(pending);
  var stages = [];
  workflow.forEach(function(label) {
    var finished = done.indexOf(label) >= 0;
    var planned = waiting.indexOf(label) >= 0;
    if (label === current) stages.push({label: label, state: 'current'});
    else if (finished !== planned) stages.push({label: label, state: finished ? 'completed' : 'pending'});
  });
  return stages;
}

// Recovery has no ID to route on. Only inspect the registered-email columns
// and recheck the contact and ID in each matching row before releasing summaries.
function matchingReferences(email, firstOnly) {
  var sheets = getTargetSpreadsheet('').getSheets().filter(isMonthlySheet);
  var results = [];
  for (var i = 0; i < sheets.length; i++) {
    var sheet = sheets[i];
    if (sheet.getLastRow() < 2) continue;
    var cols = readColumns(sheet);
    if (!cols['Email Address'] || !cols['Tracking ID']) continue;
    var matches = sheet.getRange(2, cols['Email Address'], sheet.getLastRow() - 1, 1)
      .createTextFinder(email).matchEntireCell(true).matchCase(false).findAll();
    for (var j = 0; j < matches.length; j++) {
      var range = sheet.getRange(matches[j].getRow(), 1, 1, sheet.getLastColumn());
      var row = range.getValues()[0];
      var formulas = range.getFormulas()[0];
      var contact = String(row[cols['Email Address'] - 1] || '').trim().toLowerCase();
      var id = row[cols['Tracking ID'] - 1];
      var ref = parseTrackingId(id);
      if (!ref || ref.tab !== sheet.getName() || id !== ref.id || contact !== email ||
          formulas[cols['Email Address'] - 1] || formulas[cols['Tracking ID'] - 1]) continue;
      if (firstOnly) return [true];
      var service = String(row[cols['Selected Service'] - 1] || '');
      var date = row[cols['Submission Date'] - 1];
      if (formulas[cols['Selected Service'] - 1] || containsSensitiveData(service) ||
          /@|https?:|\d{10}/i.test(service)) service = '';
      results.push({ enquiryId: ref.id, selectedService: service,
        submittedDate: date instanceof Date ? Utilities.formatDate(date, TIMEZONE, 'd MMMM yyyy') : '' });
    }
  }
  return results;
}

// Generated by scripts/syncTracking.mjs
// Single source for browser, Node and the generated section of Code.gs.
// The first label is also the option used in the assistant.
var SERVICES_BY_CODE = {
  HL: ['Home Loans', 'Home Loan', 'Housing Loan'],
  PL: ['Personal Loans', 'Personal Loan'],
  BL: ['Business Loans', 'Business Loan'],
  LAP: ['Loan Against Property', 'LAP'],
  CA: ['CA Services', 'Chartered Accountant', 'CA & Accounting'],
  AC: ['Accounting Services', 'Accounting', 'Bookkeeping'],
  TX: ['Taxation and Financial Planning', 'Taxation Services', 'Taxation & Planning', 'Taxation Planning', 'Taxation', 'Income Tax', 'GST'],
  IW: ['Investment Services', 'Investment & Wealth', 'Investments', 'Investment', 'Wealth Management'],
  IS: ['Insurance Solutions', 'Insurance'],
  BR: ['Business Registration', 'Company Registration'],
  CC: ['Corporate Compliance'],
  AA: ['Audit & Assurance', 'Audit'],
  FP: ['Financial Planning'],
  CD: ['Credit & Debt Management', 'Debt Management', 'Credit Management'],
  CFA: ['Corporate Financial Consultancy', 'Corporate Financial Advisory', 'Corporate Consultancy'],
  GS: ['Government Schemes & Subsidies', 'Government Schemes', 'Subsidies'],
  GE: ['General Enquiry', 'Financial Consultancy']
};
var MONTH_CODES = ['J','F','MR','AP','MY','JN','JL','AU','S','O','N','D'];
var MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
var WORKFLOWS = {
  HL: ['Enquiry Received','Initial Consultation','Eligibility Assessment','Documents Requested','Documents Under Review','Application Processing','Awaiting Lender Decision','Service Completed'],
  TX: ['Enquiry Received','Initial Consultation','Information Collection','Document Review','Tax Preparation','Filing or Service Completion'],
  IS: ['Enquiry Received','Requirement Assessment','Plan Consultation','Application Processing','Awaiting Insurer Confirmation','Service Completed']
};
function serviceCodeFor(service, category) {
  function normal(value) {
    return String(value || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function lookup(value) {
    var key = normal(value);
    return Object.keys(SERVICES_BY_CODE).find(function(code) {
      return SERVICES_BY_CODE[code].some(function(label) { return normal(label) === key; });
    });
  }
  return lookup(service) || lookup(category) || 'GE';
}

function parseTrackingId(input) {
  if (typeof input !== 'string') return null;
  var id = input.trim().toUpperCase();
  var legacy = /^SA-([1-9]\d{3})(0[1-9]|1[0-2])-(?!0000$)(\d{4}|[1-9]\d{4,11})$/.exec(id);
  if (legacy) return { id: id, tab: MONTHS[Number(legacy[2])-1] + ' ' + legacy[1], code: '', sequence: Number(legacy[3]) };
  var match = /^SA-([A-Z]{3,5})(0[1-9]|[1-9]\d{1,11})-(\d{2})$/.exec(id);
  if (!match) return null;
  for (var code of Object.keys(SERVICES_BY_CODE)) {
    if (!match[1].startsWith(code)) continue;
    var month = MONTH_CODES.indexOf(match[1].slice(code.length));
    if (month >= 0) return { id: id, tab: MONTHS[month] + ' 20' + match[3], code: code, sequence: Number(match[2]) };
  }
  return null;
}
