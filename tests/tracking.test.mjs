import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { processEnquirySubmission } from '../server/enquiryService.mjs';
import { processTracking } from '../server/trackingService.mjs';
import { fixture, makeSheet } from './googleFixture.mjs';

const sample = {
  fullName: 'Synthetic Client', mobile: '0000000000', email: 'test@example.invalid',
  selectedService: 'Accounting', consent: true, enquiryMessage: 'Confidential question',
};

function setup() {
  const f = fixture();
  f.props.TRACKING_PROVIDER = 'mailapp';
  Object.assign(process.env, f.env);
  const clientIp = randomUUID();
  async function submit() {
    const result = await processEnquirySubmission({
      body: { ...sample, idempotencyKey: randomUUID() }, clientIp, fetchImpl: f.fetchImpl,
    });
    assert.equal(result.status, 201);
    return result.body.enquiryId;
  }
  const call = (action, enquiryId, extra = {}, token = '', overrides = {}) => processTracking({
    action, body: { enquiryId, ...extra }, clientIp, authorization: token && 'Bearer ' + token,
    fetchImpl: f.fetchImpl, env: f.env, ...overrides,
  });
  async function initiate(id) {
    const response = await call('initiate', id);
    assert.equal(response.status, 202);
    return { challenge: response.body.challenge, code: f.code() };
  }
  async function verify(id, proof) {
    const result = await call('verify', id, proof);
    assert.equal(result.status, 200);
    return result.body.session;
  }
  return { ...f, submit, call, initiate, verify };
}

test('submission, staff edits, OTP, allowlisted report and fresh refresh', async () => {
  const f = setup();
  const id = await f.submit();
  const sheet = [...f.sheets.values()][0];
  const [names, row] = sheet.rows;
  const col = key => names.indexOf(key);
  assert.equal(row[col('Tracking ID')], id);
  assert.equal(row[col('Progress Stage')], 'Enquiry Received');
  const original = row[col('Last Updated')];
  f.advance(61000);
  row[col('Remarks')] = 'Legacy private';
  row[col('Internal Remarks')] = 'Private staff';
  row[col('Status')] = 'Contacted';
  row[col('Progress Stage')] = 'Ledger review';
  row[col('Customer Update')] = '  Please confirm.\nNext line.  ';
  row[col('Follow-up Date')] = new f.app.Date('2027-01-12T00:00:00+05:30');
  f.app.onTrackingEdit({ range: sheet.getRange(2, 16, 1, 4) });
  assert.ok(row[col('Last Updated')] > original);
  const proof = await f.initiate(id);
  assert.equal(f.outbound[0].to, sample.email);
  assert.match(proof.code, /^\d{6}$/);
  const token = await f.verify(id, proof);
  assert.equal((await f.call('verify', id, proof)).status, 401);
  const first = (await f.call('progress', id, {}, token)).body.progress;
  assert.deepEqual(first, { enquiryId: id, selectedService: 'Accounting',
    submittedDate: f.app.Utilities.formatDate(row[2], 'Asia/Kolkata', 'd MMMM yyyy'),
    status: 'Contacted', progressStage: 'Ledger review', customerUpdate: '  Please confirm.\nNext line.  ',
    lastUpdated: first.lastUpdated, followUpDate: '12 January 2027' });
  assert.match(first.lastUpdated, /IST$/);
  f.advance(120000);
  row[col('Status')] = 'Completed';
  row[col('Customer Update')] = 'Your review is complete.';
  f.app.stampTrackingRows(sheet, 2, 2);
  const next = (await f.call('refresh', id, {}, token)).body.progress;
  assert.notEqual(next.lastUpdated, first.lastUpdated);
  assert.equal(next.customerUpdate, row[col('Customer Update')]);
  assert.equal(next.status, 'Completed');
  assert.equal(f.outbound.length, 1);
  assert.equal((await f.call('progress', id.replace('01-', '02-'), {}, token)).status, 401);
  f.advance(600001);
  assert.equal((await f.call('refresh', id, {}, token)).status, 401);
});

test('historical lookup only reads its own tab across the IST year boundary', async () => {
  const f = setup();
  f.setTime('2026-12-31T18:29:59Z');
  const id = await f.submit();
  assert.equal(id, 'SA-ACD01-26');
  f.advance(1000);
  assert.equal(await f.submit(), 'SA-ACJ01-27');
  assert.equal(await f.submit(), 'SA-ACJ02-27');
  assert.equal(f.sheets.get('January 2027').rows[2][0], 2);
  f.setTime(new Date(Date.now() + 1000).toISOString());
  f.reads.length = 0;
  const token = await f.verify(id, await f.initiate(id));
  const result = await f.call('progress', id, {}, token);
  assert.equal(result.body.progress.customerUpdate, '');
  assert.deepEqual(f.reads, ['December 2026', 'December 2026']);
});

test('invalid IDs, no session, disabled provider, wrong secret, outage, missing record', async () => {
  const f = setup();
  for (const id of ['SA-202613-0001','SA-202600-0001','SA-202612-0000','SA-202612-01','',123]) {
    assert.equal((await f.call('initiate', id)).status, 400);
  }
  const id = await f.submit();
  assert.equal((await f.call('refresh', id)).status, 401);
  assert.equal((await f.call('progress', id, {}, 'a'.repeat(64))).status, 401);
  assert.equal((await f.call('initiate', id, {}, '', { env: {} })).status, 503);
  assert.equal((await f.call('initiate', id, {}, '', { env: { ...f.env, APPS_SCRIPT_SECRET: 'wrong' } })).status, 503);
  delete f.props.TRACKING_PROVIDER;
  assert.equal((await f.call('initiate', id)).status, 503);
  assert.equal(f.outbound.length, 0);
  f.props.TRACKING_PROVIDER = 'mailapp';
  const token = await f.verify(id, await f.initiate(id));
  for (const fetchImpl of [async () => { throw Error('private'); }, async () => new Response('<html>private</html>')]) {
    const res = await f.call('refresh', id, {}, token, { fetchImpl });
    assert.deepEqual(res.body, { ok: false, error: 'unavailable' });
  }
  f.sheets.clear();
  assert.equal((await f.call('progress', id, {}, token)).body.error, 'missing');
});

test('unknown ID, cooldown, maximum attempts and OTP expiry', async () => {
  const f = setup();
  const id = await f.submit();
  const unknown = await f.call('initiate', 'SA-201501-0001');
  assert.equal(unknown.status, 202);
  assert.deepEqual(Object.keys(unknown.body), ['ok', 'challenge']);
  assert.equal(f.outbound.length, 0);
  const proof = await f.initiate(id);
  await f.initiate(id);
  assert.equal(f.outbound.length, 1);
  const wrong = proof.code === '000000' ? '999999' : '000000';
  for (let i = 0; i < 5; i++) {
    assert.equal((await f.call('verify', id, { ...proof, code: wrong })).status, 401);
  }
  assert.equal((await f.call('verify', id, proof)).status, 401);
  f.advance(61000);
  const next = await f.initiate(id);
  f.advance(300001);
  assert.equal((await f.call('verify', id, next)).status, 401);
});

test('failed provider cannot grant access and contact changes revoke progress', async () => {
  const f = setup();
  const id = await f.submit();
  const send = f.app.MailApp.sendEmail;
  f.app.MailApp.sendEmail = (...args) => { send(...args); throw Error('Send rejected'); };
  assert.equal((await f.call('verify', id, await f.initiate(id))).status, 401);
  f.advance(61000);
  f.app.MailApp.sendEmail = send;
  const session = await f.verify(id, await f.initiate(id));
  const sheet = [...f.sheets.values()][0];
  sheet.rows[1][6] = 'different@example.invalid';
  assert.equal((await f.call('refresh', id, {}, session)).status, 401);
});

test('migration preserves reordered and extra columns, multi-row edits skip blank rows and staff notes', () => {
  const f = setup();
  const names = [...f.app.HEADERS.slice(0, 10), 'Customer Type', 'Enquiry Message', 'Enquiry Source', 'Consent', 'Status', 'Follow-up Date', 'Remarks', 'Custom', 'Customer Update'];
  names[1] = 'Enquiry ID';
  const rows = [names, [1, 'SA-202501-0001'], [], [2, 'SA-202501-0002']];
  rows[1][16] = 'Old private note';
  rows[1][17] = 'Keep me';
  const sheet = makeSheet('January 2025', rows);
  f.sheets.set(sheet.getName(), sheet);
  f.sheets.set('Other', makeSheet('Other', [['Unrelated']]));
  f.app.migrateMonthlyTabs();
  f.app.migrateMonthlyTabs();
  assert.equal(new Set(names).size, names.length);
  assert.equal(names.length, f.app.HEADERS.length + 2);
  assert.deepEqual(rows[1].slice(16, 18), ['Old private note', 'Keep me']);
  const stamp = names.indexOf('Last Updated');
  f.app.onTrackingEdit({ range: sheet.getRange(2, 17) });
  assert.equal(rows[1][stamp], undefined);
  f.app.onTrackingEdit({ range: sheet.getRange(1, 18, 4, 2) });
  assert.equal(rows[1][stamp], rows[3][stamp]);
  assert.ok(rows[1][stamp] instanceof Date);
  assert.equal(rows[2][stamp], undefined);
});

test('private references, contact details, duplicate rows and unexpected upstream keys stay private', async () => {
  const f = setup();
  const id = await f.submit();
  const session = await f.verify(id, await f.initiate(id));
  const sheet = [...f.sheets.values()][0];
  const row = sheet.rows[1];
  const refresh = () => f.call('refresh', id, {}, session);
  for (const text of [sample.email, sample.mobile, '=Q2', 'ABCDE1234F']) {
    row[17] = text;
    assert.notEqual((await refresh()).status, 200);
  }
  row[17] = 'Approved public text';
  const progress = (await refresh()).body.progress;
  const fetchImpl = async () => Response.json({ ok: true, result: 'progress',
    progress: { ...progress, email: sample.email, internalRemarks: 'secret' } });
  assert.deepEqual((await f.call('refresh', id, {}, session, { fetchImpl })).body.progress, progress);
  sheet.rows.push([...row]);
  assert.equal((await refresh()).status, 404);
});

test('per-client send limits persist across gateway requests', async () => {
  const f = setup();
  for (let i = 1; i <= 10; i++) {
    const res = await f.call('initiate', 'SA-202501-' + String(i).padStart(4, '0'));
    assert.equal(res.status, 202);
  }
  assert.equal((await f.call('initiate', 'SA-202501-0011')).status, 429);
});

test('deployment check is authenticated, read-only and returns only flags', () => {
  const f = fixture();
  const check = secret => JSON.parse(f.app.doPost({ postData: { contents: JSON.stringify({
    trackingAction: 'readiness', secret, trackingSecret: f.env.TRACKING_SECRET, spreadsheetId: 'fixture',
  }) } }));
  assert.equal(check('invalid').checks, undefined);
  const before = { ...f.props };
  assert.deepEqual(check(f.env.APPS_SCRIPT_SECRET).checks, {
    keyConfigured: true, keyMatches: true, workbookMatches: true,
    providerEnabled: false, mailAvailable: true, editTrigger: false, monthlyTrigger: false,
  });
  assert.deepEqual(f.props, before);
  assert.equal(f.outbound.length, 0);
  assert.equal(f.reads.length, 0);
});

test('sheet menu confirms owner action, rejects copies and never sends a code during setup', () => {
  const f = fixture();
  let handler, answer, toast;
  const ui = {
    Button: { OK: 'ok' }, ButtonSet: { OK_CANCEL: 'choice' },
    alert: () => answer,
    createMenu(name) { assert.equal(name, 'SA Services'); return this; },
    addItem(label, action) { assert.equal(label, 'Enable email tracking'); handler = action; return this; },
    addToUi() {},
  };
  f.app.SpreadsheetApp.getUi = () => ui;
  f.app.onOpen();
  f.app.SpreadsheetApp.getActiveSpreadsheet = () => ({getId: () => 'copy'});
  assert.throws(() => f.app[handler](), /original/);
  f.app.SpreadsheetApp.getActiveSpreadsheet = () => ({getId: () => 'fixture', toast: text => { toast = text; }});
  f.app[handler]();
  assert.equal(f.props.TRACKING_PROVIDER, undefined);
  answer = 'ok';
  f.app[handler]();
  assert.equal(f.props.TRACKING_PROVIDER, 'mailapp');
  assert.match(toast, /enabled/);
  assert.equal(f.outbound.length, 0);
});

test('owner setup requires independent secrets and mail quota, then provisions the current month', () => {
  const f = fixture();
  f.setTime('2026-12-31T18:30:00Z');
  f.props.TRACKING_SECRET = f.props.WEBHOOK_SECRET;
  assert.throws(() => f.app.setupEnquiryTracking());
  f.props.TRACKING_SECRET = f.env.TRACKING_SECRET;
  f.app.MailApp.getRemainingDailyQuota = () => 0;
  assert.throws(() => f.app.setupEnquiryTracking());
  assert.equal(f.props.TRACKING_PROVIDER, undefined);
  f.app.MailApp.getRemainingDailyQuota = () => 10;
  f.app.setupEnquiryTracking();
  assert.equal(f.props.TRACKING_PROVIDER, 'mailapp');
  assert.equal(f.outbound.length, 0);
  assert.equal(f.sheets.get('January 2027').rows[0].length, 27);
});

test('17 service codes, all month codes, valid parsing and rejection of malformed IDs', async () => {
  const {SERVICES_BY_CODE, MONTH_CODES, MONTHS, parseTrackingId, serviceCodeFor} = await import('../shared/tracking.mjs');
  assert.equal(Object.keys(SERVICES_BY_CODE).join(' '), 'HL PL BL LAP CA AC TX IW IS BR CC AA FP CD CFA GS GE');
  assert.equal(MONTH_CODES.join(' '), 'J F MR AP MY JN JL AU S O N D');
  const f = setup();
  f.setTime('2026-12-04T10:00:00+05:30');
  const ids = new Set();
  for (const [code, names] of Object.entries(SERVICES_BY_CODE)) {
    for (const name of names) assert.equal(serviceCodeFor(name),code);
    const res = await processEnquirySubmission({body:{...sample, selectedService:names[0], serviceCode:'bogus', idempotencyKey:randomUUID()}, clientIp:randomUUID(), fetchImpl:f.fetchImpl});
    assert.equal(res.body.enquiryId, 'SA-' + code + 'D01-26');
    for (let m = 0; m < 12; m++) {
      const id = 'SA-' + code + MONTH_CODES[m] + '101-26';
      assert.deepEqual(parseTrackingId(' ' + id.toLowerCase() + ' '), {id, code, tab:MONTHS[m] + ' 2026', sequence:101});
      ids.add(id);
    }
  }
  assert.equal(ids.size,204);
  for (const bad of ['SA-HLD00-26','SA-HLD1-26','SA-HLM01-26','SA-HLD001-26','SA-XYZD01-26','SA-BLJ05-2027']) assert.equal(parseTrackingId(bad),null);
});

test('parallel requests, independent counters, durable retries, row deletion, 99 to 100 and rollover', async () => {
  const f = setup();
  f.setTime('2026-12-31T18:29:00Z');
  const submit = (service, key=randomUUID()) => processEnquirySubmission({
    body:{...sample,selectedService:service,idempotencyKey:key}, clientIp:randomUUID(), fetchImpl:f.fetchImpl,
  }).then(r => r.body.enquiryId);
  const key=randomUUID();
  const refs = await Promise.all([submit('Home Loans',key),submit('Personal Loans'),submit('Business Loans'),submit('Home Loans'),submit('Home Loans',key)]);
  assert.deepEqual(refs,['SA-HLD01-26','SA-PLD01-26','SA-BLD01-26','SA-HLD02-26','SA-HLD01-26']);
  const sheet = f.sheets.get('December 2026');
  assert.equal(sheet.rows.length,5);
  sheet.rows.pop();
  assert.equal(await submit('Home Loan'),'SA-HLD03-26');
  f.props.SEQ_SERVICE_202612_HL = '98';
  assert.equal(await submit('Home Loans'),'SA-HLD99-26');
  assert.equal(await submit('Home Loans'),'SA-HLD100-26');
  f.advance(60000);
  assert.equal(await submit('Home Loans'),'SA-HLJ01-27');
  const {resetEnquiryServiceStoresForTest} = await import('../server/enquiryService.mjs');
  resetEnquiryServiceStoresForTest();
  assert.equal(await submit('Home Loans',key),'SA-HLD01-26');
  assert.equal(f.sheets.get('January 2027').rows.length,2);
  f.advance(31*86400000);
  assert.equal(await submit('Home Loans'),'SA-HLF01-27');
});

test('legacy lookup and recovery prove control of one email and exclude other customers', async () => {
  const f=setup();
  const id=await f.submit();
  const sheet=[...f.sheets.values()][0];
  const legacy='SA-201912-0007';
  const names=[...sheet.rows[0]];
  names[1]='Enquiry ID';
  const row = [...sheet.rows[1]];
  row[1]=legacy;
  row[17]='Legacy update';
  const other=[...row];
  other[1]='SA-201912-0008';
  other[6]='different@example.invalid';
  f.sheets.set('December 2019', makeSheet('December 2019',[names,row,other]));
  const token=await f.verify(legacy,await f.initiate(legacy));
  assert.equal((await f.call('progress',legacy,{},token)).body.progress.customerUpdate,'Legacy update');
  f.advance(61000);
  const email=sample.email;
  const sent=await f.call('recover',null,{email});
  assert.deepEqual(Object.keys(sent.body),['ok','challenge']);
  const proof={email,code:f.code(),challenge:sent.body.challenge};
  assert.equal((await f.call('recover-verify',null,{...proof,email:other[6]})).status,401);
  assert.equal((await f.call('verify',id,proof)).status,401);
  const verified=await f.call('recover-verify',null,proof);
  assert.deepEqual(verified.body.references.map(r=>r.enquiryId),[id,legacy]);
  assert.deepEqual(Object.keys(verified.body.references[0]),['enquiryId','selectedService','submittedDate']);
  assert.equal((await f.call('recover-verify',null,proof)).status,401);
  const count=f.outbound.length;
  assert.equal((await f.call('recover',null,{email:'unknown@example.invalid'})).status,202);
  assert.equal(f.outbound.length,count);
});

test('consultation validation, timestamps, formula protection and explicit workflow evidence', async () => {
  const f=setup();
  const send=consultation=>processEnquirySubmission({body:{...sample, selectedService:'Home Loan', fullName:'=demo', consultation, idempotencyKey:randomUUID()}, clientIp:randomUUID(), fetchImpl:f.fetchImpl});
  const booking={date:'2099-10-01',time:'10:15',mode:'Phone'};
  assert.equal((await send({...booking,date:'2001-01-01'})).status,400);
  assert.equal((await send({...booking,time:'25:01'})).status,400);
  const res=await send(booking);
  assert.equal(res.status,201);
  const sheet=[...f.sheets.values()][0];
  const row=sheet.rows[1];
  assert.equal(row[4],"'=demo");
  assert.equal(row[12], `Preferred appointment: 2099-10-01 10:15 IST (Phone)\n${sample.enquiryMessage}`);
  assert.deepEqual(row.slice(21,24),[booking.date,booking.time,booking.mode]);
  const id=res.body.enquiryId;
  const token=await f.verify(id,await f.initiate(id));
  const report=async ()=>(await f.call('refresh',id,{},token)).body.progress;
  row[16]='Application Processing';
  assert.equal((await report()).timeline,undefined);
  row[24]='Enquiry Received; unrelated';
  row[25]='Awaiting Lender Decision';
  assert.deepEqual((await report()).timeline,[
    {label:'Enquiry Received',state:'completed'},
    {label:'Application Processing',state:'current'},
    {label:'Awaiting Lender Decision',state:'pending'},
  ]);
});
