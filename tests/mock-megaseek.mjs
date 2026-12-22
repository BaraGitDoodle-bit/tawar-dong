// Server palsu Megaseek (format chat completions) untuk tes lokal. Tidak memakai key asli.
// POST /__mode {"mode":"ok"|"fail"|"slow"|"429"|"garbage"}   GET /__stats
import { createServer } from 'node:http';

const PORT = +(process.argv[2] || 8799);
let mode = 'ok';
const stats = { calls: 0, concurrent: 0, maxConcurrent: 0, lastAuth: null, lastBody: null };

const packFor = (who) => ({
  open: [`${who} buka lapak, {barang} ini {harga} aja, Kak.`, `Monggo lihat dulu, {barang} cuma {harga}.`],
  counter: [`{tawar}? Wah belum, {harga} gimana?`, `Aduh, {harga} deh, jangan kurang.`, `Saya potong jadi {harga}, Rp 25 ribu lebih murah.`],
  stuck: ['{harga} sudah mentok, sumpah.'],
  insult: ['{tawar}?! Kakak bercanda ya.', 'Ditawar segitu, hati saya remuk.'],
  insultUp: ['Gara-gara itu, sekarang {harga}.'],
  lower: ['Lho, tadi {last} kok jadi {tawar}?'],
  repeat: ['Itu lagi, itu lagi.'],
  deal: ['Oke {tawar}, bungkus!', 'Sip, laris manis.'],
  overpaid: ['Lho, kelebihan. Ya sudah, rezeki.'],
  warn: ['Sekali lagi, saya tutup.'],
  kicked: ['Tutup lapak buat Kakak.', 'Sudah, cari lapak lain.'],
  cbDeal: ['Kak! Balik! {tawar} deal.'],
  cbFloor: ['Kak, {harga} terakhir.'],
  cbCounter: ['Yaudah, {harga} deh.'],
  left: ['Silakan, Kak.'],
  bogus: ['harus dibuang']
});

createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c;
  if (req.url === '/__mode') { mode = JSON.parse(raw).mode; Object.assign(stats, { calls: 0, maxConcurrent: 0 }); res.end('ok'); return; }
  if (req.url === '/__stats') { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ mode, ...stats })); return; }
  if (req.url !== '/v1/chat/completions' || req.method !== 'POST') { res.statusCode = 404; res.end(); return; }
  stats.calls++; stats.concurrent++; stats.maxConcurrent = Math.max(stats.maxConcurrent, stats.concurrent);
  stats.lastAuth = req.headers.authorization || null; stats.lastBody = JSON.parse(raw);
  const done = () => { stats.concurrent--; };
  const wait = mode === 'slow' ? 12000 : 300;
  await new Promise((r) => setTimeout(r, wait));
  if (mode === 'fail') { res.statusCode = 500; res.end('{}'); done(); return; }
  if (mode === '429') { res.statusCode = 429; res.setHeader('retry-after', '30'); res.end('{"error":"rate"}'); done(); return; }
  const who = (stats.lastBody.messages[1].content.match(/Pedagang: ([^.]+)/) || [])[1] || 'Saya';
  const content = mode === 'garbage' ? 'maaf saya tidak bisa' : 'Berikut JSON:\n' + JSON.stringify(packFor(who));
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ choices: [{ message: { role: 'assistant', content } }], usage: { prompt_tokens: 520, completion_tokens: 380, total_tokens: 900 } }));
  done();
}).listen(PORT, '127.0.0.1', () => console.log('mock megaseek on', PORT));
