import assert from 'node:assert/strict';
import {chromium} from 'playwright-core';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {example} from '../src/example.mjs';

const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || (process.platform==='win32'?'msedge':'chrome')});
try {
  const page = await browser.newPage({viewport:{width:1120,height:890},reducedMotion:'reduce'});
  page.setDefaultTimeout(6000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{ if(m.type()==='error') errors.push(m.text()); });
  const live = process.argv[2] === '--live';
  const url = live ? 'https://mil-orb.github.io/looplint/' :
    pathToFileURL(resolve(process.argv[2] || 'dist/looplint.html')).href;
  page.on('request',r=>{ if(/^https?:/.test(r.url()) && r.url()!==url) errors.push(r.url()); });
  if (live) {
    assert.ok(readFileSync('README.md','utf8').includes('('+url+')'));
    const expected = readFileSync('dist/looplint.html');
    for (let i=0; i<12; i++) {
      const response = await page.request.get(url,{headers:{'Cache-Control':'no-cache'}});
      if (response.ok() && (await response.body()).equals(expected)) break;
      if (i===11) throw Error('The public page differs from the tested build.');
      await new Promise(done=>setTimeout(done,5000));
    }
  }
  const response = await page.goto(url,{timeout:30000});
  if (live) {
    assert.equal(response.status(),200);
    assert.equal(page.url(),url);
    assert.match(response.headers()['content-type'],/^text\/html/);
    assert.ok((await response.body()).equals(readFileSync('dist/looplint.html')));
  }
  await page.waitForFunction(()=>!document.querySelector('#results').hidden || document.querySelector('#status').textContent.includes('support'));
  assert.equal(await page.textContent('#hold'),'160');
  assert.equal(await page.textContent('#kind'),'Matching endpoints');
  if (process.env.CAPTURE) await page.screenshot({path:'docs/example.png',fullPage:true});
  await page.click('#prev');
  assert.equal(await page.textContent('#counter'),'Frame 13 / 13');
  await page.focus('#seek');
  await page.keyboard.press('Home');
  assert.equal(await page.textContent('#counter'),'Frame 1 / 13');
  await page.click('#play');
  await page.waitForFunction(()=>document.querySelector('#seek').value !== '0');
  await page.click('#play');
  const download = page.waitForEvent('download');
  await page.click('#save');
  const report = JSON.parse(readFileSync(await (await download).path(),'utf8'));
  assert.deepEqual(report.frameNumbers,[13,1]);
  assert.equal(report.holdMs,160);
  await page.setViewportSize({width:360,height:780});
  if (process.env.CAPTURE) await page.screenshot({path:'dist/mobile.png',fullPage:true});
  assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth));
  await page.setInputFiles('#file',{name:'<img src=x onerror=alert(1)>.gif',mimeType:'image/gif',buffer:example([0,1])});
  await page.waitForFunction(()=>!document.querySelector('#open').disabled);
  assert.equal(await page.textContent('#name'),'<img src=x onerror=alert(1)>.gif');
  assert.equal(await page.locator('#name img').count(),0);
  const open = async buffer => {
    await page.setInputFiles('#file',{name:'input.gif',mimeType:'image/gif',buffer});
    await page.waitForFunction(()=>!document.querySelector('#open').disabled);
  };
  await open(example([0,1,2]));
  assert.equal(await page.textContent('#kind'),'Distinct endpoints');
  await open(example([0,0,2,0]));
  assert.equal(await page.textContent('#hold'),'240');
  await open(example([1,1]));
  assert.equal(await page.textContent('#kind'),'Still image');
  // A two-pixel canvas. Later frames repaint just the left pixel.
  const patch = (delay, width, lo, hi) =>
    [33,249,4,4,delay,0,0,0,44,0,0,0,0,width,0,1,0,0,2,2,lo,hi,0];
  await open(Buffer.from([...Buffer.from('GIF89a'),2,0,1,0,128,0,0,0,0,0,255,255,255,
    ...patch(2,2,4,10),...patch(5,1,76,1),...patch(7,1,68,1),59]));
  assert.equal(await page.textContent('#kind'),'Matching endpoints');
  assert.equal(await page.textContent('#hold'),'90');
  assert.match(await page.textContent('#note'),/No known loop marker/);
  await open(Buffer.from('bad file'));
  assert.equal(await page.textContent('#status'),'Choose a GIF file.');
  assert.ok(await page.locator('#results').isHidden());
  await page.click('#demo');
  await page.waitForSelector('#results');
  const unsupported = await browser.newPage();
  await unsupported.addInitScript(()=>Object.defineProperty(window,'ImageDecoder',{value:undefined}));
  await unsupported.goto(url);
  await unsupported.getByText(/ImageDecoder support/).waitFor();
  await unsupported.close();
  assert.deepEqual(errors,[]);
  console.log('Browser checks passed on',browser.version());
} finally { await browser.close(); }
