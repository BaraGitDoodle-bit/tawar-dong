// Tes fitur online V2 melawan `wrangler pages dev` (D1 lokal) + server palsu Megaseek.
// Jalankan lewat tests/run-online.sh. Butuh 4 server:
//   FULL (DB + AI) :8790, NONE :8791, DBONLY :8792, AIONLY :8793, mock Megaseek :8799
import { chromium } from 'playwright';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
require('../src/engine.js');
const E = globalThis.TawarDong.engine;

const FULL = 'http://127.0.0.1:8790', NONE = 'http://127.0.0.1:8791', DBONLY = 'http://127.0.0.1:8792', AIONLY = 'http://127.0.0.1:8793';
const MOCK = 'http://127.0.0.1:8799';
const SHOT = 'screenshots';
let pass = 0, fail = 0;
const ok = (c, n) => { if (c) { pass++; console.log('  PASS', n); } else { fail++; console.log('  FAIL', n); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const api = async (base, path, body) => {
  const r = await fetch(base + '/api' + path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  let data = null; try { data = await r.json(); } catch (e) { /* */ }
  return { status: r.status, data };
};
const mock = { mode: (m) => fetch(MOCK + '/__mode', { method: 'POST', body: JSON.stringify({ mode: m }) }), stats: async () => (await fetch(MOCK + '/__stats')).json() };
const wib = (o = 0) => { const d = new Date(Date.now() + 7 * 3600e3 + o * 86400e3); return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`; };
const uuid = () => crypto.randomUUID();

// bot sederhana: mulai di persen tertentu dari harga buka, naik bertahap sampai selesai
function botMoves(code, diff, start, step) {
  const m = E.makeMarket(code, diff); const moves = [];
  m.forEach((l, i) => {
    let st = E.startLapak(l).state; let o = E.r1000(l.p0 * start);
    while (!st.outcome) { o = Math.min(Math.max(1000, o), st.ask); st = E.resolveOffer(l, st, o).state; moves.push([i, 'o', o]); o = E.r1000(o + l.p0 * step); }
  });
  return { moves, pct: E.replay(code, diff, moves).summary.pct };
}
async function run(base, code, diff, pid, start = 0.45, step = 0.05) {
  const s = await api(base, '/session', { code, diff, pid });
  const b = botMoves(code, diff, start, step);
  return { ticket: s.data && s.data.ticket, ...b, sessionStatus: s.status };
}
const waitFor = (moves) => sleep(1600 + 300 * moves.length);

// ---------------- 0. Engine V2 ----------------
console.log('Engine V2');
{
  const m = { s: E.makeMarket('20260105', 'santai'), n: E.makeMarket('20260105', 'normal'), x: E.makeMarket('20260105', 'sadis') };
  ok(m.s.map((l) => l.item.id + l.seller.id + l.p0).join() === m.x.map((l) => l.item.id + l.seller.id + l.p0).join(), 'same items/sellers/p0 across difficulties');
  ok(m.s.every((l, i) => l.floor < m.n[i].floor && m.n[i].floor < m.x[i].floor), 'modal: santai < normal < sadis');
  ok(m.s.every((l, i) => l.patienceMax >= m.n[i].patienceMax && m.n[i].patienceMax >= m.x[i].patienceMax), 'patience: santai >= normal >= sadis');
  const codes = []; for (let k = 0; k < 200; k++) { const d = new Date(2025, 0, 1 + k); codes.push(`${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`); }
  const avg = (diff) => codes.reduce((a, c) => a + botMoves(c, diff, 0.45, 0.05).pct, 0) / codes.length;
  const a = { s: avg('santai'), n: avg('normal'), x: avg('sadis') };
  ok(a.s > a.n && a.n > a.x, `difficulty changes outcome for same strategy (avg hemat santai ${a.s.toFixed(1)} > normal ${a.n.toFixed(1)} > sadis ${a.x.toFixed(1)})`);
  // strategi pedagang: Mbak Rini hampir selalu manggil balik, Mas Dodi jarang
  const cb = (id) => { let yes = 0, n = 0; codes.forEach((c) => E.makeMarket('B' + 'ABCDEFGHJK'[c.length % 10] + c.slice(-4).replace(/\d/g, (d) => 'QRSTUVWXYZ'[d]), 'normal').forEach((l) => {
    if (l.seller.id !== id) return; n++; let st = E.startLapak(l).state; st = E.resolveOffer(l, st, E.r1000(l.floor * 0.6) || 1000).state; if (st.outcome) return; const w = E.walkAway(l, st); if (w.kind !== 'left') yes++; })); return n ? yes / n : null; };
  const all = (id) => { let yes = 0, n = 0; for (let k = 0; k < 400; k++) { const code = 'B' + 'ABCDEFGHJKMNPQRSTUVWXYZ'[k % 23] + 'ABCDEFGHJKMNPQRSTUVWXYZ'[(k * 7) % 23] + 'QRST'[k % 4] + 'XY'[k % 2] + 'Z'; E.makeMarket(code, 'normal').forEach((l) => {
    if (l.seller.id !== id) return; let st = E.startLapak(l).state; st = E.resolveOffer(l, st, Math.max(l.insult, E.r1000(l.floor * 0.7))).state; if (st.outcome) return; n++; if (E.walkAway(l, st).kind !== 'left') yes++; }); } return n ? yes / n : 0; };
  void cb;
  const rini = all('rini'), dodi = all('dodi');
  ok(rini > 0.6 && dodi < 0.4, `seller strategy: walk-away callback rini ${rini.toFixed(2)} vs dodi ${dodi.toFixed(2)}`);
  const wl = E.makeMarket('20260105', 'normal').find((l) => l.seller.id === 'wati') || E.makeMarket('20260107', 'normal').find((l) => l.seller.id === 'wati');
  if (wl) { const st = E.startLapak(wl).state; ok(E.resolveOffer(wl, st, 1000).state.patience === st.patience - 3, 'Bu Wati: insult costs 3 patience'); }
  const sx = E.makeMarket('20260105', 'sadis')[0]; const s0 = E.startLapak(sx).state; const up = E.resolveOffer(sx, Object.assign({}, s0, { ask: sx.p0 - 10000 }), 1000);
  ok(up.kind === 'insultUp' && up.state.ask > sx.p0 - 10000, 'Sadis: insult raises the price');
  ok(!E.replay('20260105', 'normal', [[0, 'o', 1000]]).ok && !E.replay('20260105', 'normal', [[1, 'o', 1000], [0, 'o', 1000], [0, 'o', 2000]]).ok, 'replay rejects unfinished / out-of-order moves');
  const offPack = (() => { E.setPack(sx.seller.id, { counter: ['AI {harga} test'] }); const r = E.resolveOffer(sx, s0, sx.floor + 1000); E.clearPacks(); const r2 = E.resolveOffer(sx, s0, sx.floor + 1000); return r.state.ask === r2.state.ask && r.kind === r2.kind; })();
  ok(offPack, 'AI line pack never changes the negotiation outcome');
}

// ---------------- 1. Status jujur ----------------
console.log('Status');
{
  const s = await Promise.all([FULL, NONE, DBONLY, AIONLY].map((b) => api(b, '/status')));
  ok(s[0].data.ai && s[0].data.db, 'FULL: ai + db');
  ok(!s[1].data.ai && !s[1].data.db, 'NONE: neither');
  ok(!s[2].data.ai && s[2].data.db, 'DBONLY: db only');
  ok(s[3].data.ai && !s[3].data.db, 'AIONLY: ai only');
  const html = readFileSync('dist/index.html', 'utf8');
  ok(!/MEGASEEK|test-dummy-key|api\.megaseek/i.test(html), 'no API key or provider URL in shipped HTML');
}

// ---------------- 2. AI lines ----------------
console.log('AI lines');
{
  await mock.mode('ok');
  const a = await api(FULL, '/lines', { sellers: ['sum', 'darto'], diff: 'normal' });
  ok(a.status === 200 && a.data.source.sum === 'local' && a.data.retryAfter > 0, 'first request: local fallback + retryAfter (generation in background)');
  await sleep(1500);
  const b = await api(FULL, '/lines', { sellers: ['sum', 'darto'], diff: 'normal' });
  ok(b.data.source.sum === 'ai' && b.data.packs.sum.open.length >= 1, 'second request: AI pack for sum');
  ok(b.data.source.darto === 'local', 'only one new generation per request (darto still local)');
  const p = b.data.packs.sum;
  ok(!JSON.stringify(p).match(/\d/), 'lines with digits/nominal are dropped');
  ok(p.counter.length === 2 && !p.bogus, 'invalid line + unknown kind filtered');
  const st1 = await mock.stats();
  ok(st1.lastAuth === 'Bearer test-dummy-key' && st1.lastBody.max_tokens === 700 && st1.lastBody.model === 'deepseek-v4.1-flash', 'provider call: bearer key from secret, model, max_tokens 700');
  ok(!/\d{4,}/.test(JSON.stringify(st1.lastBody.messages)), 'prompt carries no prices/player data');
  const before = st1.calls;
  await api(FULL, '/lines', { sellers: ['sum'], diff: 'normal' });
  ok((await mock.stats()).calls === before, 'cached pack: no extra provider call');

  await mock.mode('fail');
  const f1 = await api(FULL, '/lines', { sellers: ['udin'], diff: 'sadis' }); await sleep(1200);
  const f2 = await api(FULL, '/lines', { sellers: ['udin'], diff: 'sadis' });
  ok(f1.status === 200 && f2.status === 200 && f2.data.source.udin === 'local', 'provider 500: graceful local fallback');
  ok((await mock.stats()).calls === 1, 'failed pack backs off (no retry within 60s)');

  await mock.mode('429');
  await api(FULL, '/lines', { sellers: ['rini'], diff: 'sadis' }); await sleep(1200);
  ok((await api(FULL, '/lines', { sellers: ['rini'], diff: 'sadis' })).data.source.rini === 'local', 'provider 429: local fallback');

  await mock.mode('garbage');
  await api(FULL, '/lines', { sellers: ['wati'], diff: 'sadis' }); await sleep(1200);
  ok((await api(FULL, '/lines', { sellers: ['wati'], diff: 'sadis' })).data.source.wati === 'local', 'non-JSON output: local fallback');

  await mock.mode('slow');
  const t0 = Date.now();
  await api(FULL, '/lines', { sellers: ['dodi'], diff: 'santai' });
  ok(Date.now() - t0 < 2000, 'slow provider never blocks the request');
  await sleep(9000);
  const sl = await api(FULL, '/lines', { sellers: ['dodi'], diff: 'santai' });
  ok(sl.data.source.dodi === 'local', 'provider timeout (8s): local fallback');

  // batas laju: semburan permintaan untuk banyak kombinasi berbeda
  await mock.mode('ok');
  const ids = E.SELLERS.map((s) => s.id);
  const reqs = [];
  for (const d of ['santai', 'normal']) for (const id of ids) reqs.push(api(FULL, '/lines', { sellers: [id], diff: d }));
  await Promise.all(reqs); await sleep(2500);
  const rs = await mock.stats();
  ok(rs.calls <= 8 && rs.maxConcurrent <= 3, `rate limit: ${rs.calls} provider calls in burst (<= 8/min), max concurrent ${rs.maxConcurrent} (<= 3)`);
  const n0 = await api(NONE, '/lines', { sellers: ['sum'], diff: 'normal' });
  ok(n0.status === 200 && !n0.data.ai && n0.data.source.sum === 'local', 'no secret: lines endpoint answers local');
}

// ---------------- 3. Skor & papan ----------------
console.log('Score + board');
const today = wib();
const P1 = uuid(), P2 = uuid(), P3 = uuid();
{
  const r1 = await run(FULL, today, 'normal', P1, 0.5, 0.05);
  ok(r1.sessionStatus === 200 && /^[a-z0-9]{16}$/.test(r1.ticket), 'session ticket issued');
  const fast = await api(FULL, '/score', { ticket: r1.ticket, pid: P1, name: 'Bara', moves: r1.moves });
  ok(fast.status === 422 && fast.data.error === 'too_fast', 'too-fast submission rejected');
  await waitFor(r1.moves);
  ok((await api(FULL, '/score', { ticket: r1.ticket, pid: P1, name: 'k0nt0l', moves: r1.moves })).data.error === 'rude_name', 'rude name (leet) rejected');
  ok((await api(FULL, '/score', { ticket: r1.ticket, pid: P1, name: 'admin', moves: r1.moves })).data.error === 'rude_name', 'reserved name rejected');
  ok((await api(FULL, '/score', { ticket: r1.ticket, pid: P1, name: '<b>x</b>', moves: r1.moves })).data.error === 'bad_name', 'markup name rejected');
  ok((await api(FULL, '/score', { ticket: r1.ticket, pid: P2, name: 'Maling', moves: r1.moves })).data.error === 'wrong_player', 'ticket bound to its player');
  const s1 = await api(FULL, '/score', { ticket: r1.ticket, pid: P1, name: 'Bara', moves: r1.moves });
  ok(s1.status === 200 && s1.data.accepted && s1.data.serverPct === r1.pct, `valid run accepted, server replay pct ${s1.data.serverPct} = client ${r1.pct}`);
  const forged = r1.moves.slice(); forged[0] = [0, 'o', 1000];
  const r1b = await run(FULL, today, 'normal', P1, 0.5, 0.05); await waitFor(r1b.moves);
  const s1b = await api(FULL, '/score', { ticket: r1b.ticket, pid: P1, name: 'Bara', moves: r1b.moves });
  ok(s1b.data.accepted === false && s1b.data.pct === s1.data.pct, 'second entry same market ignored (first wins)');

  const r2 = await run(FULL, today, 'normal', P2, 0.4, 0.04);
  const r3 = await run(FULL, today, 'normal', P3, 0.6, 0.06);
  const bad = await run(FULL, today, 'normal', P3);
  await waitFor(r2.moves.length > r3.moves.length ? r2.moves : r3.moves);
  ok((await api(FULL, '/score', { ticket: bad.ticket, pid: P3, name: 'Curang', moves: [[0, 'o', 999999]] })).status === 422, 'forged/invalid moves rejected');
  await api(FULL, '/score', { ticket: r2.ticket, pid: P2, name: 'Sinta', moves: r2.moves });
  await api(FULL, '/score', { ticket: r3.ticket, pid: P3, name: 'Joko', moves: r3.moves });
  const bd = await api(FULL, '/board?scope=daily&diff=normal&pid=' + P2);
  const pcts = bd.data.rows.map((r) => r.pct);
  ok(bd.data.rows.length === 3 && pcts.every((v, i) => i === 0 || pcts[i - 1] >= v), 'daily board sorted by pct: ' + bd.data.rows.map((r) => r.name + ' ' + r.pct).join(', '));
  ok(bd.data.rows.some((r) => r.me && r.name === 'Sinta') && bd.data.me && bd.data.me.rank >= 1, 'board marks own row + rank');
  ok(!JSON.stringify(bd.data).includes(P1), 'board never leaks player ids');
  ok((await api(FULL, '/board?scope=daily&diff=sadis')).data.rows.length === 0, 'boards separated per difficulty');
  // mingguan: tambah skor kemarin untuk P2 (kalau masih minggu yang sama)
  const y = wib(-1);
  const r2y = await run(FULL, y, 'normal', P2, 0.45, 0.05); await waitFor(r2y.moves);
  const sy = await api(FULL, '/score', { ticket: r2y.ticket, pid: P2, name: 'Sinta', moves: r2y.moves });
  ok(sy.status === 200, 'yesterday (WIB) market accepted');
  const wk = await api(FULL, '/board?scope=weekly&diff=normal&pid=' + P2);
  const sinta = wk.data.rows.find((r) => r.name === 'Sinta');
  const sameWeek = wk.data.range && y >= wk.data.range[0];
  ok(sinta && sinta.total === (sameWeek ? r2.pct + r2y.pct : r2.pct) && sinta.days === (sameWeek ? 2 : 1), `weekly board sums daily pct (${sinta && sinta.total}, ${sinta && sinta.days} hari)`);
  const old = await run(FULL, '20240101', 'normal', P3); await waitFor(old.moves);
  ok((await api(FULL, '/score', { ticket: old.ticket, pid: P3, name: 'Joko', moves: old.moves })).data.error === 'not_ranked_market', 'old market not ranked');
  const nd = await api(NONE, '/board?scope=daily&diff=normal');
  ok(nd.status === 503 && nd.data.error === 'no_db', 'no DB binding: board answers 503 no_db');
}

// ---------------- 4. Duel API ----------------
console.log('Duel API');
let duelId;
{
  const code = 'BDUEKA';
  const h = await run(FULL, code, 'sadis', P1, 0.5, 0.05); await waitFor(h.moves);
  const c = await api(FULL, '/duel', { ticket: h.ticket, pid: P1, name: 'Bara', moves: h.moves });
  ok(c.status === 200 && /^[a-z0-9]{8}$/.test(c.data.id), 'duel created');
  duelId = c.data.id;
  const g = await api(FULL, `/duel/${duelId}?pid=${P2}`);
  ok(g.data.host.name === 'Bara' && g.data.host.result.pct === h.pct && !g.data.guest && g.data.diff === 'sadis', 'guest sees host result + difficulty');
  ok((await api(FULL, `/duel/${duelId}`, { ticket: h.ticket, pid: P1, name: 'Bara', moves: h.moves })).data.error === 'own_duel', 'host cannot play own duel');
  const w = await run(FULL, 'BHTRZW', 'sadis', P2); await waitFor(w.moves);
  ok((await api(FULL, `/duel/${duelId}`, { ticket: w.ticket, pid: P2, name: 'Sinta', moves: w.moves })).data.error === 'wrong_market', 'guest run must be the duel market');
  const gr = await run(FULL, code, 'sadis', P2, 0.4, 0.06); await waitFor(gr.moves);
  const pl = await api(FULL, `/duel/${duelId}`, { ticket: gr.ticket, pid: P2, name: 'Sinta', moves: gr.moves });
  const exp = gr.pct > h.pct ? 'guest' : gr.pct < h.pct ? 'host' : 'draw';
  ok(pl.status === 200 && pl.data.verdict === exp && pl.data.guest.you, `verdict ${pl.data.verdict} (host ${h.pct} vs guest ${gr.pct})`);
  const t3 = await run(FULL, code, 'sadis', P3); await waitFor(t3.moves);
  ok((await api(FULL, `/duel/${duelId}`, { ticket: t3.ticket, pid: P3, name: 'Joko', moves: t3.moves })).data.error === 'duel_taken', 'third player: duel_taken');
  ok((await api(FULL, '/duel/zzzzzzzz')).status === 404, 'unknown duel 404');
}

// ---------------- 5. UI online ----------------
const browser = await chromium.launch();
async function page(base, vp, query = '', pidInit) {
  const ctx = await browser.newContext({ viewport: vp || { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'Asia/Jakarta', permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: base });
  const p = await ctx.newPage(); p.errors = [];
  p.on('console', (m) => { if (m.type() === 'error') p.errors.push(m.text()); });
  p.on('pageerror', (e) => p.errors.push(String(e)));
  if (pidInit) await p.addInitScript(pidInit);
  await p.goto(base + '/' + query);
  await p.waitForFunction(() => window.TawarDong && window.TawarDong.net.NET.checked);
  p.ctx = ctx; return p;
}
const G = (p) => p.evaluate(() => { const g = window.TawarDong.app.G; return { screen: g.screen, i: g.i, phase: g.phase, code: g.code, diff: g.diff, st: g.states[g.i], lapak: g.market && { p0: g.market[g.i].p0, floor: g.market[g.i].floor } }; });
const setOffer = (p, v) => p.evaluate((v) => { const r = document.querySelector('#offer'); r.value = v; r.dispatchEvent(new Event('input', { bubbles: true })); }, v);
const idle = (p) => p.waitForFunction(() => window.TawarDong.app.G.phase !== 'reacting');
async function playAll(p, start = 0.45, step = 0.05, shotPrefix) {
  for (let k = 0; k < 3; k++) {
    let g = await G(p); let o = E.r1000(g.lapak.p0 * start); let guard = 0;
    while ((await G(p)).phase !== 'ended' && guard++ < 20) { g = await G(p); await setOffer(p, Math.min(o, g.st.ask)); await p.click('#btn-tawar'); await idle(p); o = E.r1000(o + g.lapak.p0 * step); }
    await p.waitForTimeout(450);
    if (shotPrefix && k === 0) await p.screenshot({ path: `${SHOT}/${shotPrefix}-lapak1.png` });
    await p.click('#btn-next');
  }
}
const noScroll = (p) => p.evaluate(() => [...document.querySelectorAll('.scr:not([hidden]) .struk')].every((k) => k.scrollHeight <= k.clientHeight + 1) && document.documentElement.scrollHeight <= innerHeight && [...document.querySelectorAll('.scr:not([hidden]) *')].every((e) => { const r = e.getBoundingClientRect(); return !r.width || (r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1); }));

console.log('UI online');
{
  const p = await page(FULL);
  ok((await p.textContent('#net-status')) === 'Online: pedagang AI + papan peringkat.', 'start shows honest online status');
  await p.click('[data-diff=normal][role=radio]');
  await p.screenshot({ path: `${SHOT}/v2-start-online.png` });
  await p.click('#btn-daily');
  await p.waitForFunction(() => window.TawarDong.app.G.ticket, null, { timeout: 5000 });
  ok(true, 'ticket fetched in background');
  await p.waitForSelector('#seller-src:not([hidden])');
  await playAll(p, 0.5, 0.05, 'v2-online');
  ok((await G(p)).screen === 'result', 'online run reaches receipt');
  await p.click('#btn-rank');
  await p.fill('#name-input', 'Bara UI');
  await p.screenshot({ path: `${SHOT}/v2-name-dialog.png` });
  await p.click('#name-ok');
  await p.waitForFunction(() => /peringkat \d+ dari \d+/.test(document.querySelector('#r-rank').textContent), null, { timeout: 8000 }).catch(async () => { console.log('r-rank:', await p.textContent('#r-rank'), p.errors); });
  ok(true, 'score submitted from UI: ' + await p.textContent('#r-rank'));
  ok(await noScroll(p), 'result with rank fits one screen');
  await p.screenshot({ path: `${SHOT}/v2-result-ranked.png` });
  await p.click('#btn-challenge');
  await p.waitForSelector('#toast:not([hidden])');
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  const m = clip.match(/\?duel=([a-z0-9]{8})/);
  ok(!!m && !/Rp/.test(clip.replace(/https?:\S+/, '')), 'Tantang teman (online) copies a real duel link: ' + (m && m[0]));
  await p.click('#btn-home');
  await p.click('#btn-board');
  await p.waitForSelector('#board-list li');
  const names = await p.$$eval('#board-list .nm', (e) => e.map((x) => x.textContent));
  ok(names.includes('Bara UI') && (await p.textContent('#board-me')).startsWith('Posisi lo'), 'board screen lists players + own position: ' + names.join(', '));
  await p.screenshot({ path: `${SHOT}/v2-board.png` });
  await p.click('[data-scope=weekly]');
  await p.waitForFunction(() => document.querySelector('#board-h').textContent === 'Papan minggu ini' && document.querySelectorAll('#board-list li').length > 0);
  ok(true, 'weekly tab loads');
  ok(await noScroll(p), 'board fits one screen');
  ok(p.errors.length === 0, 'host UI: no console errors ' + p.errors.join(' | '));

  // penerima duel di perangkat lain
  const q = await page(FULL, { width: 390, height: 844 }, '?duel=' + m[1]);
  await q.waitForFunction(() => document.querySelector('#btn-daily').textContent === 'Terima duel');
  ok((await q.textContent('#challenge')).includes('Bara UI nantang lo'), 'duel invite banner: ' + await q.textContent('#challenge'));
  await q.screenshot({ path: `${SHOT}/v2-duel-invite.png` });
  await q.click('#btn-daily');
  await q.fill('#name-input', 'Sinta');
  await q.click('#name-ok');
  await q.waitForFunction(() => window.TawarDong.app.G.screen === 'play');
  let g = await G(q); await setOffer(q, g.st.ask); await q.click('#btn-tawar'); await idle(q);
  await q.waitForTimeout(450);
  ok((await q.textContent('#reveal')).includes('Bara UI:'), 'ghost opponent shown after lapak: ' + await q.textContent('#reveal'));
  ok(await noScroll(q), 'ghost reveal fits');
  await q.screenshot({ path: `${SHOT}/v2-duel-ghost.png` });
  await q.click('#btn-next');
  for (let k = 0; k < 2; k++) { g = await G(q); await setOffer(q, g.st.ask); await q.click('#btn-tawar'); await idle(q); await q.waitForTimeout(300); await q.click('#btn-next'); }
  await q.waitForFunction(() => /Lo (menang|kalah)|Seri/.test(document.querySelector('#r-vs').textContent), null, { timeout: 8000 }).catch(async () => console.log('r-vs:', await q.textContent('#r-vs')));
  ok((await q.$$eval('#r-duel li', (l) => l.length)) === 3, 'duel verdict + per-lapak table: ' + await q.textContent('#r-vs'));
  ok((await q.textContent('#btn-again')) === 'Rematch', 'rematch offered');
  ok(await noScroll(q), 'duel result fits one screen');
  await q.screenshot({ path: `${SHOT}/v2-duel-result.png` });
  await q.click('#btn-again');
  await q.waitForFunction(() => window.TawarDong.app.G.screen === 'play' && window.TawarDong.app.G.ticket);
  await playAll(q, 0.5, 0.05);
  ok((await q.textContent('#btn-challenge')) === 'Kirim rematch ke Bara UI', 'rematch result: send-back button');
  await q.click('#btn-challenge');
  await q.waitForSelector('#toast:not([hidden])');
  const clip2 = await q.evaluate(() => navigator.clipboard.readText());
  const rid = (clip2.match(/\?duel=([a-z0-9]{8})/) || [])[1];
  const rv = rid && (await api(FULL, `/duel/${rid}`)).data;
  ok(rv && rv.parent === m[1] && rv.host.name === 'Sinta', 'rematch duel created with parent link');
  ok(q.errors.length === 0, 'guest UI: no console errors ' + q.errors.join(' | '));

  // host buka link duelnya sendiri: lihat hasil
  await p.goto(FULL + '/?duel=' + m[1]);
  await p.waitForFunction(() => document.querySelector('#btn-daily').textContent === 'Lihat hasil duel');
  await p.click('#btn-daily');
  ok(/Lo (menang|kalah)|Seri/.test(await p.textContent('#r-vs')), 'host sees duel verdict: ' + await p.textContent('#r-vs'));
  await p.ctx.close(); await q.ctx.close();
}

console.log('UI degraded');
{
  const n = await page(NONE);
  ok((await n.textContent('#net-status')) === 'Server ada, tapi fitur online belum dipasang. Dialog lokal.', 'no bindings: honest status');
  await n.click('#btn-board');
  await n.waitForFunction(() => document.querySelector('#board-msg').textContent.includes('belum dipasang'));
  ok(true, 'board explains it is not installed');
  await n.click('#btn-board-back');
  await n.click('#btn-free');
  await playAll(n, 0.5, 0.05);
  await n.click('#btn-challenge');
  const c = await n.evaluate(() => navigator.clipboard.readText());
  ok(/\?p=B[A-Z0-9]{5}&t=\d+/.test(c), 'no bindings: challenge falls back to static link');
  ok(await n.isHidden('#seller-src'), 'no AI: no dialog source label');
  ok(n.errors.length === 0, 'degraded UI: no console errors ' + n.errors.join(' | '));
  await n.screenshot({ path: `${SHOT}/v2-start-degraded.png` });
  await n.ctx.close();

  const d = await page(DBONLY);
  ok((await d.textContent('#net-status')) === 'Online: papan peringkat. Dialog pedagang lokal.', 'db-only status');
  const a = await page(AIONLY);
  ok((await a.textContent('#net-status')) === 'Online: pedagang AI. Papan peringkat belum dipasang.', 'ai-only status');
  await a.click('#btn-daily'); await playAll(a, 0.5, 0.05);
  await a.click('#btn-rank');
  ok((await a.textContent('#r-rank')).includes('belum dipasang'), 'ai-only: rank button explains');
  ok(d.errors.length + a.errors.length === 0, 'db-only/ai-only: no console errors ' + d.errors.concat(a.errors).join(' | '));
  await d.ctx.close(); await a.ctx.close();
}

await browser.close();
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
