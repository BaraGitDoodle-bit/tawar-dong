// Gabungkan src/ menjadi satu index.html mandiri (font base64 + JS inline).
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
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
const parts = { FONTS: fonts, CONFIG: src('config.js'), ENGINE: src('engine.js'), NET: src('net.js'), ART: src('art.js'), AUDIO: src('audio.js'), SHARE: src('share.js'), APP: src('app.js') };
for (const [k, v] of Object.entries(parts)) html = html.replace(`/*__${k}__*/`, () => String(v));
// URL situs untuk meta Open Graph (harus absolut). Ganti lewat env SITE_URL bila domain berubah.
const SITE = (process.env.SITE_URL || 'https://tawar-dong.pages.dev/').replace(/\/?$/, '/');
html = html.split('__SITE__').join(SITE);
writeFileSync(join(root, 'index.html'), html);
console.log('index.html', (Buffer.byteLength(html) / 1024).toFixed(1) + ' KB');
// dist/ = folder yang di-deploy ke Cloudflare Pages (functions/ di root dipakai otomatis).
mkdirSync(join(root, 'dist'), { recursive: true });
writeFileSync(join(root, 'dist', 'index.html'), html);
copyFileSync(join(root, 'og.png'), join(root, 'dist', 'og.png'));
writeFileSync(join(root, 'dist', '_headers'), '/\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n/api/*\n  Cache-Control: no-store\n');
// Fallback di hosting statis tanpa Functions (GitHub Pages, Netlify): /api/status ada tapi bilang offline,
// jadi browser tidak mencatat error 404. Di Cloudflare Pages, functions/api/status.js menang atas file ini.
mkdirSync(join(root, 'dist', 'api'), { recursive: true });
writeFileSync(join(root, 'dist', 'api', 'status'), '{"online":false}');
console.log('dist/ siap');
