// Gabungkan src/ menjadi satu index.html mandiri (font base64 + JS inline).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => readFileSync(join(root, 'src', p));
const font = (fam, w, file) => `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${src('fonts/' + file).toString('base64')}) format('woff2')}`;
const fonts = [
  font('Permanent Marker', 400, 'pm.woff2'),
  font('Barlow Condensed', 600, 'bc600.woff2'),
  font('Barlow Condensed', 800, 'bc800.woff2'),
].join('\n');
let html = src('index.src.html').toString();
const parts = { FONTS: fonts, CONFIG: src('config.js'), ENGINE: src('engine.js'), ART: src('art.js'), AUDIO: src('audio.js'), SHARE: src('share.js'), APP: src('app.js') };
for (const [k, v] of Object.entries(parts)) html = html.replace(`/*__${k}__*/`, () => String(v));
// URL situs untuk meta Open Graph (harus absolut). Ganti lewat env SITE_URL bila domain berubah.
const SITE = (process.env.SITE_URL || 'https://tawar-dong.pages.dev/').replace(/\/?$/, '/');
html = html.split('__SITE__').join(SITE);
writeFileSync(join(root, 'index.html'), html);
console.log('index.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
