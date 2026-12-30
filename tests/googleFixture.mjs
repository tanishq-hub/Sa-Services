// Isolated Apps Script service adapters. No network calls, accounts or live rows.
// Capture the outbound MailApp argument to exercise the actual OTP checks.
import { createHmac, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../google-apps-script/Code.gs', import.meta.url), 'utf8');

function chain() {
  return new Proxy({}, { get: () => () => chain() });
}

export function makeSheet(name, rows = []) {
  const sheet = {
    rows,
    getName: () => name,
    getLastColumn: () => rows[0]?.length || 0,
    getLastRow: () => rows.length,
    getMaxColumns: () => 30,
    getMaxRows: () => 1000,
    getFilter: () => null,
    getConditionalFormatRules: () => [],
    setConditionalFormatRules() {},
    setColumnWidth() {},
    setRowHeight() {},
    setFrozenRows() {},
    getRange(r, c, height = 1, width = 1) {
      if (!c || !r || height < 1 || !width) throw Error('Invalid range');
      const range = {
        getSheet: () => sheet,
        getColumn: () => c,
        getRow: () => r,
        getLastColumn: () => c + width - 1,
        getLastRow: () => r + height - 1,
        getValues: () => Array.from({ length: height }, (_, i) =>
          Array.from({ length: width }, (_, j) => rows[r + i - 1]?.[c + j - 1] ?? '')),
        getValue: () => range.getValues()[0][0],
        isBlank: () => range.getValue() === '',
        getFormulas: () => range.getValues().map(row =>
          row.map(v => typeof v === 'string' && v.startsWith('=') ? v : '')),
        setValues(values) {
          values.forEach((row, i) => {
            const cells = rows[r + i - 1] ??= [];
            row.forEach((v, j) => { cells[c + j - 1] = v; });
          });
          return chain();
        },
        setValue: value => range.setValues(Array.from({ length: height }, () => [value])),
        createTextFinder(id) {
          return {
            matchCase() { return this; }, matchEntireCell() { return this; },
            findAll: () => range.getValues().flatMap(([v], i) => v === id ? [sheet.getRange(r + i, c)] : []),
          };
        },
      };
      return Object.setPrototypeOf(range, chain());
    },
  };
  return sheet;
}

export function fixture() {
  const env = {
    APPS_SCRIPT_WEBHOOK_URL: 'https://script.google.com/macros/s/test/exec',
    APPS_SCRIPT_SECRET: randomBytes(32).toString('hex'),
    TRACKING_SECRET: randomBytes(32).toString('hex'),
  };
  const props = {
    SPREADSHEET_ID: 'fixture', WEBHOOK_SECRET: env.APPS_SCRIPT_SECRET,
    TRACKING_SECRET: env.TRACKING_SECRET,
  };
  const sheets = new Map();
  const reads = [];
  const outbound = [];
  let clock = Date.now();
  class Clock extends Date {
    constructor(...args) { super(...(args.length ? args : [clock])); }
    static now() { return clock; }
  }
  const ss = {
    getSheets: () => [...sheets.values()],
    createTextFinder: key => ({
      matchEntireCell() { return this; }, matchCase() { return this; },
      findAll: () => [...sheets.values()].flatMap(sheet => sheet.rows.flatMap((row, i) =>
        row.includes(key) ? [sheet.getRange(i + 1, row.indexOf(key) + 1)] : [])),
    }),
    getSheetByName(name) { reads.push(name); return sheets.get(name); },
    insertSheet(name) { sheets.set(name, makeSheet(name)); return sheets.get(name); },
    setSpreadsheetTimeZone() {},
  };
  const app = vm.createContext({
    Date: Clock,
    PropertiesService: { getScriptProperties: () => ({
      getProperties: () => ({ ...props }),
      getProperty: k => props[k] || null,
      setProperty: (k, v) => { props[k] = v; },
      deleteProperty: k => { delete props[k]; },
    }) },
    SpreadsheetApp: {
      openById: () => ss, flush() {}, newDataValidation: chain, newConditionalFormatRule: chain,
      BorderStyle: {}, BandingTheme: {},
    },
    LockService: { getScriptLock: chain },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: chain },
    ContentService: { MimeType: {}, createTextOutput: s => ({ setMimeType: () => s }) },
    MailApp: {
      getRemainingDailyQuota: () => 50,
      sendEmail: (to, subject, body) => { if (subject.includes('verification')) outbound.push({ to, subject, body }); },
    },
    Utilities: {
      computeHmacSha256Signature: (v, k) => createHmac('sha256', k).update(v).digest(),
      base64EncodeWebSafe: v => v.toString('base64url'),
      formatDate(date, zone, format) {
        if (zone !== 'Asia/Kolkata') throw Error('Wrong timezone');
        const local = new Date(date.getTime() + 330 * 60000);
        const [y, m, d] = local.toISOString().slice(0, 10).split('-');
        const month = local.toLocaleString('en', { month: 'long', timeZone: 'UTC' });
        const time = local.toLocaleString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
        const day = Number(d) + ' ' + month + ' ' + y;
        return { yyyy: y, MM: m, dd: d, yyyyMM: y + m, 'MMMM yyyy': month + ' ' + y,
          'dd/MM/yyyy': [d, m, y].join('/'), 'd MMMM yyyy': day,
          "d MMMM yyyy, h:mm a 'IST'": day + ', ' + time + ' IST' }[format] || time;
      },
    },
  });
  vm.runInContext(source, app);
  const fetchImpl = async (_, options) => new Response(app.doPost({ postData: { contents: options.body } }));
  return { env, app, props, sheets, reads, outbound, fetchImpl,
    code: () => outbound.at(-1)?.body.match(/ is (\d{6})\./)?.[1],
    advance(ms) { clock += ms; }, setTime(date) { clock = Date.parse(date); } };
}
