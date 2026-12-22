// Buat og.png 1200x630 untuk preview link (WA, Threads, X). Butuh Playwright + Chromium.
// Jalankan: node tools/og.mjs
import { chromium } from 'playwright';
import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const b64 = (f) => readFileSync(join(root, 'src/fonts', f)).toString('base64');
const font = (fam, w, f) => `@font-face{font-family:'${fam}';font-weight:${w};src:url(data:font/woff2;base64,${b64(f)}) format('woff2')}`;
const js = ['engine.js', 'art.js'].map((f) => readFileSync(join(root, 'src', f), 'utf8')).join('\n');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${font('Permanent Marker', 400, 'pm.woff2')}${font('Barlow Condensed', 800, 'bc800.woff2')}${font('Barlow Condensed', 600, 'bc600.woff2')}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;font-family:'Barlow Condensed';color:#fff;background:#1B4BB0;
  background-image:linear-gradient(104deg,transparent 0 30%,#2A5FCC 30% 32%,transparent 32% 74%,#2A5FCC 74% 75.2%,transparent 75.2%),linear-gradient(180deg,rgba(255,255,255,.06),rgba(0,0,0,.22))}
.sign{position:absolute;left:56px;top:34px;width:640px;padding:26px 46px 30px;background:#CC9A5C;color:#000;transform:rotate(-2.5deg);
  clip-path:polygon(0 4%,7% 0,22% 3%,40% 0,58% 2%,76% 0,92% 3%,100% 1%,99% 30%,100% 62%,98% 100%,80% 97%,61% 100%,43% 97%,24% 100%,6% 97%,0 100%,1% 64%,0 34%);
  filter:drop-shadow(0 8px 0 rgba(0,0,0,.35))}
.sign h1{font-family:'Permanent Marker';font-weight:400;font-size:120px;line-height:.92}
.sign p{font-family:'Permanent Marker';font-size:34px;margin-top:10px}
.face{position:absolute;left:76px;bottom:-14px;width:200px}
.bubble{position:absolute;left:282px;bottom:56px;width:400px;background:#FBFBF6;color:#000;border:4px solid #000;border-radius:22px;padding:16px 22px;font-weight:600;font-size:34px;line-height:1.1}
.struk{position:absolute;right:70px;top:46px;width:380px;height:540px;background:#FBFBF6;color:#000;transform:rotate(3deg);padding:28px 30px;
  font-family:ui-monospace,Menlo,Consolas,'Liberation Mono',monospace;font-size:21px;line-height:1.45;filter:drop-shadow(0 8px 0 rgba(0,0,0,.3))}
.struk h2{font-family:'Permanent Marker';font-weight:400;font-size:40px;text-align:center;line-height:1}
.c{text-align:center}.r{display:flex;justify-content:space-between}hr{border:0;border-top:3px dashed #000;margin:10px 0}
.pct{font-family:'Permanent Marker';color:#A3140C;font-size:118px;text-align:center;line-height:1;margin-top:6px}
.t{font-family:'Permanent Marker';font-size:30px;text-align:center}
.stamp{position:absolute;right:250px;top:330px;transform:rotate(-12deg);background:#D8241A;color:#fff;font-weight:800;font-size:60px;padding:6px 18px;border-radius:10px;border:4px solid #fff;outline:4px solid #000}
</style></head><body>
<div class="sign"><h1>Tawar<br>Dong</h1><p>harga pas? nggak ada.</p></div>
<div class="face" id="face"></div>
<p class="bubble">Rp5.000?! Kak, ini kaos, bukan bungkus gorengan.</p>
<div class="struk"><h2>Tawar Dong</h2><p class="c">Pasar hari ini</p><hr>
<p class="r"><span>Kaos macan</span><span>150.000</span></p>
<p class="r"><span>Panci</span><span>DIUSIR</span></p>
<p class="r"><span>Payung</span><span>48.000</span></p><hr>
<p class="pct">47%</p><p class="c">hemat dari harga buka</p><hr><p class="t">Raja Tega</p></div>
<script>${js}</script>
<script>const s=TawarDong.engine.SELLERS.find(x=>x.id==='dodi');document.getElementById('face').innerHTML=TawarDong.art.face(s,'marah');</script>
</body></html>`;

const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
const out = join(root, 'og.png');
await p.screenshot({ path: out, type: 'png' });
await b.close();
console.log('og.png', (statSync(out).size / 1024).toFixed(1) + ' KB');
