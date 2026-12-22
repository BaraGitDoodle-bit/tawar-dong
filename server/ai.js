// Pedagang AI: paket dialog per (pedagang, kesulitan, tanggal WIB).
// AI hanya menulis kalimat dengan placeholder; angka diisi engine di HP pemain.
import { E, isBad, wibCode } from './lib.js';

export const PROMPT_VERSION = 'p1';
export const KINDS = {
  open: 2, counter: 3, stuck: 1, insult: 2, insultUp: 1, lower: 1, repeat: 1, deal: 2, overpaid: 1,
  warn: 1, kicked: 2, cbDeal: 1, cbFloor: 1, cbCounter: 1, left: 1
};
const NEED_PRICE = new Set(['counter', 'stuck', 'cbFloor', 'cbCounter', 'insultUp']);
const KIND_DESC = {
  open: 'sapaan pertama saat menyebut harga buka {harga} untuk {barang}',
  counter: 'menolak tawaran {tawar} lalu menawar balik {harga}',
  stuck: 'ngaku harga {harga} sudah mentok, nggak bisa turun lagi',
  insult: 'tersinggung berat karena ditawar {tawar}, terlalu rendah',
  insultUp: 'saking kesalnya ditawar {tawar}, malah menaikkan harga jadi {harga}',
  lower: 'heran karena tawaran pembeli malah turun dari {last} ke {tawar}',
  repeat: 'kesal karena pembeli mengulang tawaran {tawar} yang sama',
  deal: 'setuju menjual di {tawar}',
  overpaid: 'kaget pembeli bayar {tawar} padahal dia cuma minta {harga}',
  warn: 'peringatan terakhir, kesabaran tinggal sedikit (kalimat pendek tambahan)',
  kicked: 'mengusir pembeli, lapak ditutup untuk dia',
  cbDeal: 'memanggil pembeli yang pura-pura pergi dan setuju di {tawar}',
  cbFloor: 'memanggil pembeli yang pergi, kasih harga terakhir {harga}',
  cbCounter: 'memanggil pembeli yang ngambek pergi, turun jadi {harga}',
  left: 'membiarkan pembeli pergi'
};
const DIFF_NOTE = {
  santai: 'Hari ini suasana hatinya lagi baik dan lebih ramah.',
  normal: 'Suasana hati biasa.',
  sadis: 'Hari ini dia lagi galak, licik, dan suka gertak.'
};

export function packKey(sellerId, diff, day) { return `${PROMPT_VERSION}|${day}|${diff}|${sellerId}`; }

export function buildMessages(seller, diff) {
  const kinds = Object.entries(KINDS).map(([k, n]) => `- "${k}" (${n} kalimat): ${KIND_DESC[k]}`).join('\n');
  const system = [
    'Kamu penulis dialog game tawar-menawar di pasar tradisional Indonesia.',
    'Tulis kalimat pedagang dalam bahasa Indonesia sehari-hari yang hidup, lucu, dan spesifik ke karakternya. Hindari kalimat umum yang bisa diucapkan siapa saja.',
    'Aturan keras:',
    '1. JANGAN menulis angka atau nominal apa pun. Pakai placeholder persis: {harga} (harga yang diminta pedagang), {tawar} (tawaran pembeli), {last} (tawaran pembeli sebelumnya), {barang} (nama barang).',
    '2. Setiap kalimat maksimal 90 karakter, satu atau dua kalimat pendek.',
    '3. Tanpa kata kasar, tanpa SARA, tanpa emoji, tanpa tanda kutip di dalam kalimat.',
    '4. Jawab HANYA JSON valid: {"jenis": ["kalimat", ...]} dengan semua jenis yang diminta.'
  ].join('\n');
  const user = [
    `Pedagang: ${seller.name}.`,
    `Karakter: ${seller.persona}`,
    `Cara dagang: ${seller.strategy}`,
    DIFF_NOTE[diff] || DIFF_NOTE.normal,
    'Jenis kalimat yang dibutuhkan:',
    kinds
  ].join('\n');
  return [{ role: 'system', content: system }, { role: 'user', content: user }];
}

const ALLOWED_PH = new Set(['harga', 'tawar', 'last', 'barang']);
export function validateLine(kind, raw) {
  if (typeof raw !== 'string') return null;
  let t = raw.replace(/\s+/g, ' ').trim().replace(/^["'“”]+|["'“”]+$/g, '').trim();
  if (t.length < 4 || t.length > 110) return null;
  if (/\d/.test(t) || /https?:|www\.|[<>`\\]/i.test(t)) return null;
  const ph = [...t.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  if (ph.some((p) => !ALLOWED_PH.has(p))) return null;
  if (/[{}]/.test(t.replace(/\{(harga|tawar|last|barang)\}/g, ''))) return null;
  if (NEED_PRICE.has(kind) && !ph.includes('harga')) return null;
  if (/rp\s*\{/i.test(t)) t = t.replace(/rp\s*(\{(?:harga|tawar|last)\})/gi, '$1'); // engine sudah menulis "Rp"
  if (/(rp|rupiah|ribu|juta|ceban|goceng|gocap|seceng|cepek|noceng)\b/i.test(t.replace(/\{\w+\}/g, ''))) return null;
  if (isBad(t)) return null;
  return t;
}

export function parsePack(text) {
  if (typeof text !== 'string') return null;
  const a = text.indexOf('{'); const b = text.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  let obj; try { obj = JSON.parse(text.slice(a, b + 1)); } catch (e) { return null; }
  const out = {};
  for (const k of Object.keys(KINDS)) {
    const arr = Array.isArray(obj[k]) ? obj[k] : (typeof obj[k] === 'string' ? [obj[k]] : []);
    const ok = [...new Set(arr.slice(0, 4).map((x) => validateLine(k, x)).filter(Boolean))];
    if (ok.length) out[k] = ok;
  }
  return Object.keys(out).length >= 5 ? out : null;
}

// ---------- cache & batas laju ----------
const mem = new Map(); // key -> {pack, exp}
let inflightLocal = 0;
const localRate = { minute: 0, n: 0 };
const MAX_PER_MIN = 8;   // provider: 10/menit
const MAX_CONC = 3;      // provider: 3 bersamaan
const LOCAL_CONC = 2;

function cacheReq(key) { return new Request('https://tawar-dong.internal/ai/' + encodeURIComponent(key)); }

async function readCached(env, key) {
  const m = mem.get(key);
  if (m && m.exp > Date.now()) return { pack: m.pack };
  if (env.DB) {
    const r = await env.DB.prepare('SELECT status, pack, created_at FROM ai_lines WHERE key = ?1').bind(key).first();
    if (r && r.status === 'ready' && r.pack) {
      const pack = JSON.parse(r.pack); mem.set(key, { pack, exp: Date.now() + 600e3 }); return { pack };
    }
    if (r) return { status: r.status, at: r.created_at };
    return {};
  }
  try {
    const hit = await caches.default.match(cacheReq(key));
    if (hit) { const pack = await hit.json(); mem.set(key, { pack, exp: Date.now() + 600e3 }); return { pack }; }
  } catch (e) { /* Cache API tidak tersedia */ }
  return {};
}

async function storePack(env, key, pack) {
  mem.set(key, { pack, exp: Date.now() + 600e3 });
  if (env.DB) {
    await env.DB.prepare("UPDATE ai_lines SET status = 'ready', pack = ?2, created_at = ?3 WHERE key = ?1").bind(key, JSON.stringify(pack), Date.now()).run();
  }
  try {
    await caches.default.put(cacheReq(key), new Response(JSON.stringify(pack), { headers: { 'cache-control': 'max-age=86400', 'content-type': 'application/json' } }));
  } catch (e) { /* lewati */ }
}

// Ambil kunci generate. true = request ini yang boleh memanggil provider.
async function acquire(env, key) {
  const now = Date.now();
  if (inflightLocal >= LOCAL_CONC) return 'busy';
  const minute = Math.floor(now / 60000);
  if (!env.DB) {
    if (localRate.minute !== minute) { localRate.minute = minute; localRate.n = 0; }
    if (localRate.n >= MAX_PER_MIN) return 'rate';
    if (mem.has('lock|' + key) && mem.get('lock|' + key).exp > now) return 'pending';
    localRate.n++; mem.set('lock|' + key, { exp: now + 30e3 });
    return 'ok';
  }
  const lock = await env.DB.prepare(
    `INSERT INTO ai_lines (key, status, created_at) VALUES (?1, 'pending', ?2)
     ON CONFLICT(key) DO UPDATE SET status = 'pending', created_at = ?2
     WHERE (ai_lines.status = 'failed' AND ai_lines.created_at < ?2 - 60000) OR (ai_lines.status = 'pending' AND ai_lines.created_at < ?2 - 30000)
     RETURNING key`).bind(key, now).first();
  if (!lock) return 'pending';
  const r = await env.DB.prepare('INSERT INTO ai_rate (minute, n) VALUES (?1, 1) ON CONFLICT(minute) DO UPDATE SET n = n + 1 RETURNING n').bind(minute).first();
  if (r && r.n > MAX_PER_MIN) { await release(env, key, 'failed', now - 30e3); return 'rate'; }
  const fid = key + '|' + now;
  await env.DB.prepare('DELETE FROM ai_flight WHERE started < ?1').bind(now - 20e3).run();
  await env.DB.prepare('INSERT INTO ai_flight (id, started) VALUES (?1, ?2)').bind(fid, now).run();
  const c = await env.DB.prepare('SELECT COUNT(*) AS c FROM ai_flight').first();
  if (c && c.c > MAX_CONC) { await env.DB.prepare('DELETE FROM ai_flight WHERE id = ?1').bind(fid).run(); await release(env, key, 'failed', now - 50e3); return 'busy'; }
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM ai_rate WHERE minute < ?1').bind(minute - 5).run();
  return { fid };
}
async function release(env, key, status, at) {
  mem.delete('lock|' + key);
  if (env.DB) await env.DB.prepare('UPDATE ai_lines SET status = ?2, created_at = ?3 WHERE key = ?1 AND status = \'pending\'').bind(key, status, at || Date.now()).run();
}

export async function callProvider(env, seller, diff) {
  const base = (env.MEGASEEK_BASE_URL || 'https://api.megaseek.dev/v1').replace(/\/+$/, '');
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
  try {
    const res = await fetch(base + '/chat/completions', {
      method: 'POST', signal: ctl.signal,
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + env.MEGASEEK_API_KEY },
      body: JSON.stringify({ model: env.MEGASEEK_MODEL || 'deepseek-v4.1-flash', messages: buildMessages(seller, diff), max_tokens: 700, temperature: 0.9 })
    });
    if (!res.ok) return { error: 'http_' + res.status };
    const data = await res.json();
    const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    const pack = parsePack(text);
    return pack ? { pack, usage: data.usage || null } : { error: 'invalid_output' };
  } catch (e) {
    return { error: e && e.name === 'AbortError' ? 'timeout' : 'network' };
  } finally { clearTimeout(to); }
}

async function generate(env, key, seller, diff, token) {
  inflightLocal++;
  try {
    const r = await callProvider(env, seller, diff);
    if (r.pack) { await storePack(env, key, r.pack); return true; }
    console.warn('tawar-dong ai', seller.id, diff, r.error);
    await release(env, key, 'failed');
    return false;
  } finally {
    inflightLocal--;
    if (env.DB && token && token.fid) await env.DB.prepare('DELETE FROM ai_flight WHERE id = ?1').bind(token.fid).run();
  }
}

// Ambil paket untuk beberapa pedagang. Maksimal SATU pembuatan baru per request, di latar belakang (waitUntil).
export async function getPacks(env, waitUntil, sellerIds, diff) {
  const day = wibCode();
  const packs = {}; const source = {}; let retryAfter = 0; let started = false;
  for (const id of sellerIds) {
    const seller = E.SELLERS.find((s) => s.id === id);
    if (!seller) continue;
    const key = packKey(id, diff, day);
    const c = await readCached(env, key);
    if (c.pack) { packs[id] = c.pack; source[id] = 'ai'; continue; }
    source[id] = 'local';
    if (!env.MEGASEEK_API_KEY) continue;
    if (c.status === 'pending') { retryAfter = Math.max(retryAfter, 6); continue; }
    if (c.status === 'failed' && Date.now() - c.at < 60e3) continue;
    if (started) { retryAfter = Math.max(retryAfter, 8); continue; }
    const tok = await acquire(env, key);
    if (tok === 'pending' || tok === 'busy' || tok === 'rate') { retryAfter = Math.max(retryAfter, tok === 'rate' ? 20 : 8); continue; }
    started = true; retryAfter = Math.max(retryAfter, 6);
    waitUntil(generate(env, key, seller, diff, tok));
  }
  return { packs, source, retryAfter: retryAfter || undefined };
}
