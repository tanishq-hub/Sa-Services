import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import express from 'express';
import { PDFDocument } from 'pdf-lib';

const {chromium} = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const app = express();
app.use(express.static('dist'));
app.get('/{*path}',(_,res)=>res.sendFile('index.html',{root:'dist'}));
const server = app.listen(0,'127.0.0.1');
await once(server,'listening');
const origin = 'http://127.0.0.1:'+server.address().port;
let browser;
try {
  browser = await chromium.launch({channel:'chrome',headless:true});
  for (const [width,language] of [[1280,'en'],[320,'mr'],[390,'hi']]) {
    const page = await browser.newPage({viewport:{width,height:860},reducedMotion:'reduce'});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url = route.request().url();
      if (!url.startsWith(origin+'/') || url.includes('/api/')) {
        errors.push(url.split('?')[0]);
        return route.abort();
      }
      return route.continue();
    });
    await page.addInitScript(language=>localStorage.setItem('sa.display', JSON.stringify({
      language,theme:language==='en'?'light':'dark',larger:language==='mr'
    })),language);
    const loc = s => page.locator(s);
    async function fits() {
      await page.evaluate(()=>document.fonts.ready);
      const size = await page.evaluate(()=>document.documentElement.scrollWidth);
      assert.ok(size<=width,page.url()+' '+size+' > '+width);
    }
    async function go(path) {
      await page.goto(origin+path,{waitUntil:'domcontentloaded'});
      await loc('main').waitFor();
      await fits();
    }
    async function download(selector) {
      await loc(selector).scrollIntoViewIfNeeded();
      const [file] = await Promise.all([page.waitForEvent('download', {timeout:30000}),loc(selector).click()]);
      return fs.readFile(await file.path());
    }
    async function pdf() {
      const doc = await PDFDocument.load(await download('.pl-reports .pl-primary:not(a)'));
      assert.ok(doc.getPageCount()>0);
      assert.match(doc.getTitle(),/SA Services/);
    }
    await go('/plan');
    await loc('.pl-field input').first().fill('90000');
    assert.match(await loc('.pl-summary strong').innerText(),/33,000/);
    await loc('.pl-actions button').nth(1).click();
    await loc('.pl-field input').first().fill('100000');
    await loc('.pl-actions button').nth(1).click();
    await loc('.pl-actions button').nth(2).click();
    const share = loc('dialog.pl-modal a');
    await share.waitFor();
    assert.match(decodeURIComponent(await share.getAttribute('href')),/43,000/);
    await page.keyboard.press('Escape');
    for(const id of ['health','goal','emergency','saved']) {
      await loc('.pl-tabs a[href="/plan?tool='+id+'"]').click();
      await loc('.pl-tabs a[href="/plan?tool='+id+'"][aria-current]').waitFor();
      await fits();
    }
    await page.reload({waitUntil:'domcontentloaded'});
    await loc('.pl-saved input').first().check();
    await loc('.pl-saved input').last().check();
    assert.equal(await loc('.pl-table thead th').count(),3);
    await loc('.pl-saved button').first().click();
    assert.equal(await loc('.pl-saved').count(),1);
    await go('/compare');
    await loc('.pl-card > .pl-spread button').first().click();
    assert.equal(await loc('.pl-offer').count(),3);
    await loc('.pl-offer').last().locator('input').first().fill('0');
    assert.equal(await loc('.pl-offer').last().getAttribute('data-lowest'),'true');
    await loc('.pl-offer button').last().click();
    await fits();
    if(language==='en') await pdf();
    await go('/tools?calc=prepayment');
    await loc('.pl-trend input').press('Home');
    assert.equal(await loc('.pl-trend input').inputValue(),'0');
    const csv = await download('.pl-timeline h2 + button');
    assert.ok(csv.toString().includes('200000'));
    await loc('#hub-lumpsum-prepay').fill('3000000');
    assert.equal(await loc('.pl-table').count(),0);
    await go('/tools?calc=sip');
    await loc('.pl-trend').waitFor();
    await go('/documents');
    await loc('.pl-check input').first().check();
    assert.equal(await loc('main progress').getAttribute('value'),'1');
    await pdf();
    assert.deepEqual(errors,[]);
    console.log('Passed planning and local exports',width,language);
    await page.close();
  }
} finally {
  await browser?.close();
  server.close();
}
