// Screenshot cepat untuk review visual selama pengembangan.
import { chromium } from 'playwright';
const URL = process.env.URL || 'http://localhost:8765/index.html';
const [w, h] = (process.argv[2] || '390x844').split('x').map(Number);
const out = process.argv[3] || 'screenshots/peek';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 900, isMobile: w < 900 });
const errs = []; p.on('console', m => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', e => errs.push(String(e)));
await p.goto(URL + '?' + (process.env.Q || '')); await p.waitForTimeout(400);
await p.screenshot({ path: out + '-start.png' });
await p.click('#btn-daily'); await p.waitForTimeout(500);
await p.screenshot({ path: out + '-play.png' });
await p.fill('#offer', '20000').catch(()=>{});
await p.evaluate(() => { const r = document.querySelector('#offer'); r.value = Math.round(r.max*0.3/1000)*1000; r.dispatchEvent(new Event('input')); });
await p.click('#btn-tawar'); await p.waitForTimeout(600);
await p.screenshot({ path: out + '-react.png' });
const sc = await p.evaluate(() => [document.documentElement.scrollHeight, innerHeight, [...document.querySelectorAll('.scr:not([hidden]) *')].filter(e => { const r = e.getBoundingClientRect(); return r.bottom > innerHeight + 1 || r.right > innerWidth + 1; }).map(e => e.id || e.className).slice(0, 8)]);
console.log(w + 'x' + h, 'scroll', sc, 'errors', errs);
await b.close();
