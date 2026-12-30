// Run after npm run build with the same Playwright installation as chatbot.browser.mjs.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const app = express();
app.use(express.static('dist'));
app.get('/{*path}', (_, res) => res.sendFile('index.html', { root: 'dist' }));
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  for (const width of [320, 375, 1024, 1280]) {
    const mobile = width < 1024;
    const lang = width === 375 || width === 1280 ? 'hi' : 'mr';
    const page = await browser.newPage({
      viewport: { width, height: 800 }, colorScheme: 'light', reducedMotion: 'no-preference',
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    await page.goto(origin);
    await page.getByRole('button', { name: 'Use dark mode' }).click();
    const settings = page.locator('.sa-settings');
    const openSettings = () => page.locator('.sa-controls button[aria-haspopup=dialog]').click();
    await openSettings();
    for (const name of ['Larger text', 'High contrast', 'Reduce motion']) {
      await settings.getByRole('switch', { name }).click();
    }
    await settings.locator('button[lang=' + lang + ']').click();
    await page.keyboard.press('Escape');
    await page.reload();
    await page.locator('html.sa-large.sa-contrast.sa-reduce[data-theme=dark][lang=' + lang + ']').waitFor();
    assert.equal(await page.locator('#reviews-title, .sa-intro, #home canvas').count(), 0);
    assert.equal(await page.locator('.sa-mobile').isVisible(), mobile);
    const fits = async () => {
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), width + 'px ' + page.url());
      assert.ok(await page.locator('nav[data-primary]').evaluate(el => el.scrollWidth <= el.clientWidth), 'header at ' + width);
    };
    await fits();
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.sa-skip:focus').count());
    await page.keyboard.press('Enter');
    await page.locator('main:focus').waitFor();
    const goals = page.locator('.sa-goal-list button');
    const choices = ['Home Loans', 'Business Loans', 'Investment Services', 'Insurance Solutions'];
    const links = ['/tools?calc=home-emi', '/tools?calc=business-emi', '/tools?calc=sip', '/documents?service=insurance-solutions'];
    for (const [i, value] of choices.entries()) {
      await goals.nth(i).click();
      await page.waitForFunction(expected => document.querySelector('#service-select').value === expected, value);
      assert.equal(await page.locator('#goal-actions a').first().getAttribute('href'), links[i]);
      assert.match(await page.locator('#goal-actions p').innerText(), /[\u0900-\u097F]/);
      await fits();
    }
    await page.locator('#goal-actions button').click();
    const chat = page.locator('dialog.sa-assistant');
    assert.equal(await chat.locator('select[name=service]').inputValue(), choices[3]);
    await page.keyboard.press('Escape');
    await page.locator(mobile ? '.sa-mobile button:first-of-type' : '.sa-track').click();
    await chat.locator('input[placeholder="SA-HLD01-26"]').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('.sa-service').nth(2).click();
    await page.locator('#service-selection').waitFor();
    await openSettings();
    await settings.locator('[lang=en]').click();
    await settings.getByRole('button', { name: 'Done' }).click();
    assert.equal(await page.locator('#service-select').inputValue(), choices[0]);
    if (mobile) {
      await page.locator('.sa-mobile a[href="/tools"]').click();
      await page.waitForURL('**/tools');
      await page.locator('#hub-amount').waitFor();
      await fits();
    }
    assert.deepEqual(errors, []);
    console.log('Passed preferences, goals, navigation and tracking at ' + width + 'px');
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
