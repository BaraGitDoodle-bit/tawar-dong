// Tes nyata di Chromium headless. Jalankan: node tests/e2e.mjs (server statis di URL).
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';

const URL = process.env.URL || 'http://localhost:8765/index.html';
const SHOT = 'screenshots';
mkdirSync(SHOT, { recursive: true });
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log('  PASS', name); } else { fail++; console.log('  FAIL', name); } };

const browser = await chromium.launch();

async function page(vp, opts = {}) {
  const ctx = await browser.newContext({
    viewport: vp, deviceScaleFactor: 2, hasTouch: vp.width < 900, isMobile: vp.width < 900,
    reducedMotion: opts.reducedMotion || 'no-preference', acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write']
  });
  const p = await ctx.newPage();
  p.errors = [];
  p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); });
  p.on('pageerror', (e) => p.errors.push(String(e)));
  p.on('requestfailed', (r) => p.errors.push('requestfailed ' + r.url()));
  if (opts.init) await p.addInitScript(opts.init);
  await p.goto(URL + (opts.query || ''));
  await p.waitForFunction(() => window.TawarDong && window.TawarDong.app);
  p.ctx = ctx;
  return p;
}
const noScroll = (p) => p.evaluate(() => {
  const vis = [...document.querySelectorAll('.scr:not([hidden]) *')].filter((e) => {
    const r = e.getBoundingClientRect(); return r.width && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.top < -1 || r.left < -1);
  });
  return document.documentElement.scrollHeight <= innerHeight && document.body.scrollHeight <= innerHeight && vis.length === 0
    ? true : vis.map((e) => e.id || e.className).join(',');
});
const G = (p) => p.evaluate(() => { const g = window.TawarDong.app.G; return { screen: g.screen, i: g.i, phase: g.phase, code: g.code, st: g.states[g.i], lapak: g.market && { p0: g.market[g.i].p0, floor: g.market[g.i].floor, insult: g.market[g.i].insult } }; });
async function setOffer(p, v) {
  await p.evaluate((v) => { const r = document.querySelector('#offer'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, v);
}
async function waitIdle(p) { await p.waitForFunction(() => window.TawarDong.app.G.phase !== 'reacting'); }

// ---------------- 1. Engine ----------------
console.log('Engine');
{
  const p = await page({ width: 390, height: 844 });
  const r = await p.evaluate(() => {
    const E = window.TawarDong.engine;
    const out = {};
    const a = E.makeMarket('20250101'), b = E.makeMarket('20250101'), c = E.makeMarket('20250102');
    const sig = (m) => m.map((l) => [l.item.id, l.seller.id, l.p0, l.floor].join(':')).join('|');
    out.detSame = sig(a) === sig(b);
    out.detDiff = sig(a) !== sig(c);
    const play = (m, offers) => { const l = m[0]; let st = E.startLapak(l).state; const lines = []; for (const o of offers) { if (st.outcome) break; const res = E.resolveOffer(l, st, o); st = res.state; lines.push(res.kind + ':' + res.line); } return lines.join('\n'); };
    const seq = [Math.round(a[0].p0 * 0.4 / 1000) * 1000, Math.round(a[0].p0 * 0.5 / 1000) * 1000, Math.round(a[0].p0 * 0.6 / 1000) * 1000];
    out.detReact = play(a, seq) === play(b, seq);
    const l = a[0]; const s0 = E.startLapak(l).state;
    out.dealAtAsk = E.resolveOffer(l, s0, l.p0).state.outcome === 'deal';
    const over = E.resolveOffer(l, Object.assign({}, s0, { ask: l.p0 - 5000 }), l.p0);
    out.overpaid = over.kind === 'overpaid' && over.state.overpaid;
    const ins = E.resolveOffer(l, s0, 1000);
    out.insult = ins.kind === 'insult' && ins.state.patience === s0.patience - 2 && ins.state.ask === s0.ask;
    const s1 = Object.assign({}, s0, { offers: [l.floor] });
    const low = E.resolveOffer(l, s1, l.floor - 3000);
    out.lower = low.kind === 'lower' && low.state.patience === s0.patience - 2;
    const rep = E.resolveOffer(l, Object.assign({}, s0, { offers: [l.insult + 1000] }), l.insult + 1000);
    out.repeat = rep.kind === 'repeat' && rep.state.patience === s0.patience - 1;
    // tidak pernah menjual di bawah modal / menawar balik di bawah modal
    let neverBelow = true, everKicked = false;
    for (let k = 0; k < 300; k++) {
      const m = E.makeMarket('B' + 'ABCDEFGHJK'[k % 10] + 'XY' + String(k).padStart(2, '0').replace(/0/g, 'Q').replace(/1/g, 'R').replace(/[2-9]/g, (d) => 'STUVWXYZ'[d - 2]));
      for (const lp of m) {
        let st = E.startLapak(lp).state; let o = Math.round(lp.p0 * 0.2 / 1000) * 1000;
        while (!st.outcome) { const res = E.resolveOffer(lp, st, o); st = res.state; if (st.ask < lp.floor) neverBelow = false; o += 4000; }
        if (st.outcome === 'deal' && st.paid < lp.floor) neverBelow = false;
        if (st.outcome === 'kicked') everKicked = true;
      }
    }
    out.neverBelow = neverBelow; out.everKicked = everKicked;
    // kesabaran habis -> diusir
    let st = s0, kind; for (let k = 0; k < 10 && !st.outcome; k++) { const res = E.resolveOffer(l, st, 1000); st = res.state; kind = res.kind; }
    out.kicked = st.outcome === 'kicked' && kind === 'kicked';
    // pura-pura pergi
    const wa = E.walkAway(l, Object.assign({}, s0, { offers: [l.floor], ask: l.floor + 5000 }));
    out.walkDeal = wa.kind === 'cbDeal' && wa.state.paid === l.floor;
    const near = Math.ceil(l.floor * 0.92 / 1000) * 1000;
    const wf = E.walkAway(l, Object.assign({}, s0, { offers: [near] }));
    out.walkFloor = near < l.floor ? (wf.kind === 'cbFloor' && wf.state.ask === l.floor) : true;
    const wl = E.walkAway(l, Object.assign({}, s0, { offers: [1000], walked: 1 }));
    out.walkLeft = wl.kind === 'left' && wl.state.outcome === 'left';
    // skor: tawaran lebih rendah = hemat lebih besar
    const mk = (paid) => a.map((x) => ({ outcome: 'deal', paid: x.floor + paid }));
    out.scoreMono = E.summarize(a, mk(0)).pct > E.summarize(a, mk(10000)).pct;
    const allFail = E.summarize(a, a.map(() => ({ outcome: 'kicked' })));
    out.fail3 = allFail.pct === 0 && allFail.title === 'Diusir Satu Pasar';
    out.codes = E.validCode('20251222') && E.validCode('BABCDE') && !E.validCode('B0000O') && !E.validCode('<script>');
    return out;
  });
  for (const [k, v] of Object.entries(r)) ok(v, 'engine ' + k);
  ok(p.errors.length === 0, 'engine: no console errors ' + p.errors.join(' '));
  await p.ctx.close();
}

// ---------------- 2. Alur penuh per viewport ----------------
const VPS = [
  ['portrait-360x640', { width: 360, height: 640 }],
  ['portrait-390x844', { width: 390, height: 844 }],
  ['landscape-640x360', { width: 640, height: 360 }],
  ['tablet-768x1024', { width: 768, height: 1024 }],
  ['desktop-1440x900', { width: 1440, height: 900 }]
];
for (const [name, vp] of VPS) {
  console.log('Flow', name);
  const p = await page(vp);
  ok((await noScroll(p)) === true, name + ' start fits one screen');
  ok(await p.evaluate(() => document.fonts.check('40px "Permanent Marker"') && document.fonts.check('800 20px "Barlow Condensed"')), name + ' embedded fonts loaded');
  await p.screenshot({ path: `${SHOT}/${name}-1-start.png` });
  await p.click('#btn-daily');
  let g = await G(p);
  ok(g.screen === 'play' && g.code === await p.evaluate(() => window.TawarDong.app.todayCode()), name + ' daily market started');
  { const r = await noScroll(p); ok(r === true, name + ' play fits one screen ' + (r === true ? '' : r)); }

  // Lapak 1: tawar wajar lalu naik sampai deal
  let o = Math.round(g.lapak.p0 * 0.45 / 1000) * 1000, guard = 0;
  while ((await G(p)).phase !== 'ended' && guard++ < 12) {
    g = await G(p);
    if (guard > 1) o += 5000; // selalu naik, supaya tidak kena "kok turun" / "diulang"
    if (o >= g.st.ask) o = g.st.ask;
    await setOffer(p, o);
    await p.click('#btn-tawar'); await waitIdle(p);
    if (guard === 1) await p.screenshot({ path: `${SHOT}/${name}-2-reaction.png` });
  }
  g = await G(p);
  ok(g.phase === 'ended' && g.st.outcome === 'deal', name + ' lapak 1 deal reached (' + g.st.outcome + ' at ' + g.st.paid + ', offers ' + g.st.offers.join('/') + ')');
  ok(await p.isVisible('#stamp') && await p.isVisible('#btn-next'), name + ' stamp + next button shown');
  await p.waitForTimeout(450);
  await p.screenshot({ path: `${SHOT}/${name}-3-deal.png` });
  ok((await noScroll(p)) === true, name + ' ended state fits');

  // resize di tengah permainan tidak menghapus state
  if (name === 'portrait-390x844') {
    await p.setViewportSize({ width: 844, height: 390 });
    await p.waitForTimeout(150);
    const g2 = await G(p);
    ok(g2.phase === 'ended' && g2.i === 0 && (await noScroll(p)) === true, name + ' rotate keeps state and fits');
    await p.screenshot({ path: `${SHOT}/${name}-3b-rotated.png` });
    await p.setViewportSize(vp);
  }

  // Lapak 2: hina terus sampai diusir
  await p.click('#btn-next');
  g = await G(p); ok(g.i === 1 && g.phase === 'idle', name + ' lapak 2 started');
  const patience0 = g.st.patience;
  await setOffer(p, 1000); await p.click('#btn-tawar'); await waitIdle(p);
  g = await G(p); ok(g.st.patience === patience0 - 2, name + ' insult costs 2 patience');
  await p.screenshot({ path: `${SHOT}/${name}-4-insult.png` });
  guard = 0;
  while ((await G(p)).phase !== 'ended' && guard++ < 10) { await setOffer(p, 1000 + guard * 1000); await p.click('#btn-tawar'); await waitIdle(p); }
  g = await G(p); ok(g.st.outcome === 'kicked', name + ' lapak 2 kicked out');
  ok((await p.textContent('#stamp')).includes('Diusir'), name + ' kicked stamp text');

  // Lapak 3: tawar di modal lalu pura-pura pergi -> dipanggil balik
  await p.click('#btn-next');
  g = await G(p);
  await setOffer(p, Math.max(g.lapak.floor, g.lapak.insult + 1000));
  await p.click('#btn-tawar'); await waitIdle(p);
  g = await G(p);
  if (g.phase !== 'ended') {
    ok(await p.isVisible('#btn-pergi'), name + ' walk-away button appears after first offer');
    await p.click('#btn-pergi'); await waitIdle(p);
    g = await G(p);
    ok(g.st.walked === 1, name + ' walk-away resolved: ' + (g.st.outcome || 'called back'));
    guard = 0;
    while ((await G(p)).phase !== 'ended' && guard++ < 8) { g = await G(p); await setOffer(p, g.st.ask); await p.click('#btn-tawar'); await waitIdle(p); }
  }
  await p.click('#btn-next');
  g = await G(p);
  ok(g.screen === 'result', name + ' result screen');
  ok((await noScroll(p)) === true, name + ' result fits one screen');
  const rows = await p.$$eval('#r-rows li', (l) => l.length);
  ok(rows === 3, name + ' receipt has 3 rows');
  const pct = await p.textContent('#r-pct');
  ok(/^\d{1,3}%$/.test(pct) && (await p.textContent('#r-title')).length > 3, name + ' receipt pct + title: ' + pct + ' ' + await p.textContent('#r-title'));
  await p.screenshot({ path: `${SHOT}/${name}-5-result.png` });

  // Tantang teman -> clipboard
  await p.click('#btn-challenge');
  await p.waitForSelector('#toast:not([hidden])');
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  const m = clip.match(/\?p=(\d{8}|B[A-Z0-9]{5})&t=(\d+)/);
  ok(!!m && clip.includes(pct), name + ' challenge link copied: ' + (m && m[0]));
  await p.screenshot({ path: `${SHOT}/${name}-6-copied.png` });

  // Bagikan struk -> PNG (fallback unduh di headless)
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click('#btn-share')]);
  const path = `${SHOT}/${name}-struk.png`;
  await dl.saveAs(path);
  const { readFileSync, statSync } = await import('node:fs');
  const head = readFileSync(path).subarray(0, 8).toString('hex');
  ok(head === '89504e470d0a1a0a' && statSync(path).size > 20000, name + ' share PNG valid (' + statSync(path).size + ' bytes)');

  // Ulangi pasar ini -> pasar yang sama
  const code = g.code;
  await p.click('#btn-retry');
  g = await G(p); ok(g.screen === 'play' && g.code === code && g.i === 0, name + ' retry same market');
  // ke depan -> rekor tampil
  await p.evaluate(() => document.querySelector('#btn-home').click());
  ok((await p.textContent('#records')).includes('Rekor'), name + ' record shown on start after reload-free return');
  // pasar baru
  await p.click('#btn-free');
  g = await G(p); ok(/^B[A-Z0-9]{5}$/.test(g.code), name + ' free market code ' + g.code);
  ok(p.errors.length === 0, name + ' no console errors ' + p.errors.join(' | '));
  if (name === 'portrait-390x844') writeFileSync(`${SHOT}/clipboard-sample.txt`, clip);
  await p.ctx.close();
}

// ---------------- 3. Link tantangan ----------------
console.log('Challenge link');
{
  const p = await page({ width: 390, height: 844 }, { query: '?p=BTAWAR&t=40' });
  ok(await p.isVisible('#challenge') && (await p.textContent('#challenge')).includes('40%'), 'challenge banner shown');
  ok((await p.textContent('#btn-daily')) === 'Terima tantangan', 'primary button accepts challenge');
  await p.screenshot({ path: `${SHOT}/challenge-1-start.png` });
  await p.click('#btn-daily');
  let g = await G(p); ok(g.code === 'BTAWAR', 'challenge plays market BTAWAR');
  for (let k = 0; k < 3; k++) { g = await G(p); await setOffer(p, g.st.ask); await p.click('#btn-tawar'); await waitIdle(p); await p.click('#btn-next'); }
  ok(await p.isVisible('#r-vs') && (await p.textContent('#r-vs')).includes('40%'), 'result compares with friend: ' + await p.textContent('#r-vs'));
  await p.screenshot({ path: `${SHOT}/challenge-2-result.png` });
  // determinisme lintas perangkat: konteks baru, pasar sama
  const sig1 = await p.evaluate(() => window.TawarDong.app.G.market.map((l) => l.item.name + l.p0).join());
  const q = await page({ width: 1440, height: 900 }, { query: '?p=BTAWAR&t=40' });
  await q.click('#btn-daily');
  const sig2 = await q.evaluate(() => window.TawarDong.app.G.market.map((l) => l.item.name + l.p0).join());
  ok(sig1 === sig2, 'same market on another device');
  const bad = await page({ width: 390, height: 844 }, { query: '?p=<img>&t=999' });
  ok(!(await bad.isVisible('#challenge')) && (await bad.textContent('#btn-daily')) === 'Masuk pasar hari ini', 'invalid params ignored');
  ok(p.errors.length + q.errors.length + bad.errors.length === 0, 'challenge: no console errors');
  await p.ctx.close(); await q.ctx.close(); await bad.ctx.close();
}

// ---------------- 4. Keyboard saja ----------------
console.log('Keyboard');
{
  const p = await page({ width: 1440, height: 900 });
  await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
  const focused = await p.evaluate(() => document.activeElement.id);
  ok(focused === 'btn-daily', 'tab reaches start button (' + focused + ')');
  await p.keyboard.press('Enter');
  let g = await G(p); ok(g.screen === 'play', 'enter starts market');
  const v0 = +(await p.inputValue('#offer'));
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Shift+ArrowRight');
  ok(+(await p.inputValue('#offer')) === v0 + 11000, 'arrow keys nudge offer');
  await p.keyboard.press('PageUp');
  ok(+(await p.inputValue('#offer')) === v0 + 21000, 'PageUp adds 10.000');
  await p.keyboard.press('PageDown'); await p.keyboard.press('ArrowLeft');
  let guard = 0;
  while ((await G(p)).phase !== 'ended' && guard++ < 12) {
    g = await G(p);
    const cur = +(await p.inputValue('#offer'));
    const steps = Math.ceil((Math.min(g.st.ask, g.lapak.floor + 3000 * guard) - cur) / 1000);
    for (let k = 0; k < Math.max(0, steps); k++) await p.keyboard.press('ArrowRight');
    await p.keyboard.press('Enter'); await waitIdle(p);
  }
  ok((await G(p)).phase === 'ended', 'lapak finished with keyboard only');
  await p.waitForTimeout(200);
  ok(await p.evaluate(() => document.activeElement.id === 'btn-next'), 'focus moves to next button');
  const ring = await p.evaluate(() => getComputedStyle(document.activeElement).boxShadow);
  ok(ring && ring !== 'none', 'visible focus ring');
  await p.screenshot({ path: `${SHOT}/keyboard-focus.png` });
  await p.keyboard.press('m');
  ok(await p.evaluate(() => window.TawarDong.audio.on), 'M toggles sound on');
  ok(p.errors.length === 0, 'keyboard: no console errors ' + p.errors.join(' | '));
  await p.ctx.close();
}

// ---------------- 5. Reduced motion, storage rusak, audio ----------------
console.log('Reduced motion / storage / audio');
{
  const p = await page({ width: 390, height: 844 }, { reducedMotion: 'reduce' });
  await p.click('#btn-daily');
  const g = await G(p); await setOffer(p, g.st.ask); await p.click('#btn-tawar'); await waitIdle(p);
  const anim = await p.evaluate(() => getComputedStyle(document.querySelector('#stamp')).animationName);
  const coins = await p.$$eval('.coin', (c) => c.length);
  ok(anim === 'none' && coins === 0, 'reduced motion: no stamp animation, no coins');
  ok(p.errors.length === 0, 'reduced motion: no errors');
  await p.ctx.close();

  const s = await page({ width: 390, height: 844 }, { init: () => { Storage.prototype.getItem = () => { throw new Error('blocked'); }; Storage.prototype.setItem = () => { throw new Error('blocked'); }; } });
  await s.click('#btn-daily');
  for (let k = 0; k < 3; k++) { const g2 = await G(s); await setOffer(s, g2.st.ask); await s.click('#btn-tawar'); await waitIdle(s); await s.click('#btn-next'); }
  ok((await G(s)).screen === 'result' && s.errors.length === 0, 'blocked localStorage: playable without errors');
  await s.ctx.close();

  const a = await page({ width: 390, height: 844 }, { init: () => { localStorage.setItem('tawardong:v1', JSON.stringify({ sound: true })); } });
  ok(await a.evaluate(() => window.TawarDong.audio.on && !window.TawarDong.audio.hasContext), 'sound pref restored, no AudioContext before gesture');
  await a.click('#btn-daily');
  ok(await a.evaluate(() => window.TawarDong.audio.hasContext), 'AudioContext created after gesture');
  ok(a.errors.length === 0, 'audio: no errors ' + a.errors.join(' | '));
  await a.ctx.close();
}

// ---------------- 6. Ukuran file ----------------
{
  const { statSync, readFileSync } = await import('node:fs');
  const size = statSync('index.html').size;
  ok(size < 250 * 1024, 'index.html under 250 KB (' + (size / 1024).toFixed(1) + ' KB)');
  const html = readFileSync('index.html', 'utf8');
  ok(!/(src|href)=["']https?:/.test(html) && !/url\(https?:/.test(html), 'no external runtime requests in HTML');
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
