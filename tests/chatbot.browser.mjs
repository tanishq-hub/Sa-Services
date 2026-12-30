// Run after npm run build. Load Playwright from a local developer installation.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import { fixture } from './googleFixture.mjs';
import enquiries from '../api/enquiries.js';
import tracking from '../api/tracking/[action].js';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const f = fixture();
Object.assign(process.env, f.env);
f.props.TRACKING_PROVIDER = 'mailapp';
globalThis.fetch = f.fetchImpl;
const app = express();
app.use(express.json());
app.post('/api/enquiries', enquiries);
app.post('/api/tracking/:action', (req, res) => tracking({
  method: req.method, headers: req.headers, body: req.body, query: req.params, socket: req.socket,
}, res));
app.use(express.static('dist'));
app.get('/services/:slug', (_, res) => res.sendFile('index.html', { root: 'dist' }));
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const width of [375, 1280]) {
    const page = await browser.newPage({
      viewport: { width, height: width < 500 ? 667 : 850 },
      reducedMotion: width < 500 ? 'reduce' : 'no-preference',
    });
    await page.route('**/*', route => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
    await page.goto(url);
    await page.getByRole('button', { name: 'Open SA Financial Assistant', exact: true }).last().click();
    const chat = page.getByRole('dialog', { name: 'SA Financial Assistant' });
    const click = name => chat.getByRole('button', { name, exact: true }).click();
    const visible = text => chat.getByText(text, { exact: true }).waitFor();
    if (process.env.CHAT_SCREENSHOT) await chat.screenshot({ path: process.env.CHAT_SCREENSHOT + 'menu-' + width + '.png' });
    await click('Submit New Enquiry');
    await chat.getByLabel('Financial service').selectOption('Home Loans');
    await chat.getByLabel('City').fill('Mumbai');
    await chat.getByLabel('Full name').fill('Synthetic Client');
    await chat.getByLabel('Mobile number').fill('0000000000');
    await chat.getByLabel('Email address').fill('customer' + width + '@example.invalid');
    await chat.getByRole('checkbox').check();
    await click('Send Enquiry');
    await chat.getByText(/Your Tracking ID/).waitFor();
    const sheet = [...f.sheets.values()][0];
    const row = sheet.rows.at(-1);
    const id = row[1];
    row[15] = 'In Progress';
    row[24] = 'Enquiry Received';
    row[25] = 'Documents Requested';
    row[16] = 'Initial Consultation';
    row[17] = 'Your consultation is booked.';
    row[18] = 'Private staff note';
    const update = () => f.app.onTrackingEdit({ range: sheet.getRange(sheet.rows.length, 15, 1, 5) });
    update();
    await click('Track My Enquiry');
    const input = chat.getByLabel('Tracking ID');
    await input.fill('SA-202613-0001');
    await click('Send Email Code');
    await chat.getByRole('alert').waitFor();
    await input.fill(id);
    await click('Send Email Code');
    await chat.getByLabel('Verification code').waitFor();
    await chat.getByLabel('Verification code').fill(f.code());
    await click('Verify & View Status');
    await visible(row[17]);
    await visible('In Progress');
    assert.doesNotMatch(await chat.innerText(), /private note|Private staff/);
    f.advance(62000);
    row[17] = 'First line.\nSecond line.';
    row[15] = 'Completed';
    row[16] = 'Service Completed';
    update();
    await click('Refresh Status');
    await visible('Completed');
    assert.equal(await chat.getByText(/First line/).innerText(), row[17]);
    assert.ok(await chat.evaluate(el => el.scrollWidth <= el.clientWidth));
    const box = await chat.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width);
    if (width < 500) assert.equal(await chat.locator('article').evaluate(el => getComputedStyle(el).animationName), 'none');
    if (process.env.CHAT_SCREENSHOT) await chat.screenshot({ path: process.env.CHAT_SCREENSHOT + width + '.png' });
    await click('Contact Our Team');
    await chat.locator('a[href^="mailto:"]').waitFor();
    await click('Back to Main Menu');
    await click('Track My Enquiry');
    await visible('Completed');
    if (width < 500) {
      const open = f.app.SpreadsheetApp.openById;
      f.app.SpreadsheetApp.openById = () => { throw Error('Test outage'); };
      await click('Refresh Status');
      await chat.getByText(/Tracking is temporarily unavailable/).waitFor();
      assert.equal(await chat.locator('article').count(), 0);
      f.app.SpreadsheetApp.openById = open;
      row[17] = '';
      await click('Refresh Status');
      await chat.getByText(/Our team is currently reviewing/).waitFor();
      await click('Track Another Enquiry');
      assert.equal(await input.inputValue(), '');
    } else {
      f.advance(600001);
      await click('Refresh Status');
      await chat.getByText(/Your session has expired/).waitFor();
      assert.equal(await chat.locator('article').count(), 0);
    }
    await click('Back to Main Menu');
    await visible('Welcome to SA Service.');
    await click('Explore Financial Services');
    await click('Home Loans');
    await chat.getByText('Typical documents').click();
    await click('Book a Consultation');
    assert.equal(await chat.getByLabel('Financial service').inputValue(), 'Home Loans');
    await chat.getByLabel('Full name').fill('Test consultation');
    await chat.getByLabel('City').fill('Mumbai');
    await chat.getByLabel('Mobile number').fill('0000000000');
    await chat.getByLabel('Email address').fill('consult' + width + '@example.invalid');
    await chat.getByLabel('Preferred date').fill('2099-01-15');
    await chat.getByLabel('Time (IST)').fill('14:30');
    await chat.getByRole('checkbox').check();
    await click('Request Consultation');
    await chat.getByText(/Our team will contact you to confirm/).waitFor();
    assert.equal(sheet.rows.at(-1)[22], '14:30');
    await chat.getByRole('button',{name:'Back to Main Menu'}).last().click();
    const ask = async msg => {
      await chat.getByLabel('Ask SA Financial Assistant').fill(msg);
      await chat.getByLabel('Send message').click();
    };
    await ask('I forgot my tracking ID');
    await chat.getByLabel('Registered email').fill('customer' + width + '@example.invalid');
    await click('Send Email Code');
    await chat.getByLabel('Verification code').waitFor();
    await chat.getByLabel('Verification code').fill(f.code());
    await click('Verify & Recover IDs');
    await visible('Your tracking IDs');
    assert.ok((await chat.innerText()).includes(id));
    await click('Back to Main Menu');
    await click('Frequently Asked Questions');
    await chat.getByText(/How do I keep my information/).click();
    await ask('I need a home loan');
    await chat.getByRole('heading',{name:'Home Loans'}).waitFor();
    await ask('I want to speak with someone');
    await chat.locator('a[href^="mailto:"]').waitFor();
    await click('Request a callback');
    await chat.getByLabel('Full name').waitFor();
    await click('Restart conversation');
    await ask('  sa-hld01-26  ');
    assert.equal(await input.inputValue(), 'SA-HLD01-26');
    await click('Back to Main Menu');
    await click('Financial Calculators');
    await chat.getByRole('button',{name:/Home Loan EMI/}).click();
    await page.waitForURL('**/tools?calc=home-emi');
    assert.deepEqual(errors, []);
    await page.close();
    console.log('Chatbot flow passed at ' + width + 'px');
  }
  const services = [
    ['personal-loans', 'Personal Loans'],
    ['business-loans', 'Business Loans'],
    ['home-loans', 'Home Loans'],
    ['loan-against-property', 'Loan Against Property'],
    ['insurance-solutions', 'Insurance Solutions'],
    ['investment-services', 'Investment Services'],
    ['taxation-planning', 'Taxation and Financial Planning'],
    ['corporate-consultancy', 'Corporate Financial Consultancy'],
  ];
  const page = await browser.newPage({ reducedMotion: 'reduce' });
  await page.route('**/*', route => route.request().url().startsWith(url + '/') ? route.continue() : route.abort());
  page.setDefaultTimeout(8000);
  for (const [slug, service] of services) {
    await page.goto(url + '/services/' + slug);
    const form = page.locator('form').filter({ has: page.getByPlaceholder('Your full name') });
    assert.equal(await form.locator('select').first().inputValue(), service);
    await form.getByPlaceholder('Your full name').fill('Synthetic Client');
    await form.locator('input[type="tel"]').fill('0000000000');
    await form.locator('input[type="email"]').fill('service@example.invalid');
    await form.getByRole('checkbox').check();
    await form.getByRole('button', { name: 'Submit Enquiry' }).click();
    await form.getByText(/Your Tracking ID/).waitFor();
    const row = [...f.sheets.values()][0].rows.at(-1);
    assert.equal(row[9], service);
    assert.ok((await form.getByRole('status').innerText()).includes(row[1]));
    console.log('Service form passed for ' + service);
  }
  await page.close();
} finally {
  await browser?.close();
  server.close();
}
