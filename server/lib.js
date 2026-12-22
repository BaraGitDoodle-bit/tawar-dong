// Helper bersama untuk Cloudflare Pages Functions (bukan route; di luar folder functions/).
import '../src/engine.js';

export const E = globalThis.TawarDong.engine;

export class HttpError extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }
  });
}

export function handle(fn) {
  return async (ctx) => {
    try { return await fn(ctx); } catch (e) {
      if (e instanceof HttpError) return json({ error: e.code }, e.status);
      console.error('tawar-dong', e && e.stack || e);
      return json({ error: 'server' }, 500);
    }
  };
}

export async function body(request, max = 8192) {
  const t = await request.text();
  if (t.length > max) throw new HttpError(413, 'too_large');
  try { const v = JSON.parse(t); if (!v || typeof v !== 'object') throw 0; return v; } catch (e) { throw new HttpError(400, 'bad_json'); }
}

// ---------- D1 ----------
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, code TEXT NOT NULL, diff TEXT NOT NULL, pid TEXT NOT NULL,
     created_at INTEGER NOT NULL, used_at INTEGER, result TEXT)`,
  `CREATE TABLE IF NOT EXISTS players (pid TEXT PRIMARY KEY, name TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS scores (code TEXT NOT NULL, diff TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL,
     pct INTEGER NOT NULL, title TEXT NOT NULL, created_at INTEGER NOT NULL, PRIMARY KEY (code, diff, pid))`,
  `CREATE INDEX IF NOT EXISTS scores_rank ON scores (code, diff, pct DESC, created_at)`,
  `CREATE TABLE IF NOT EXISTS duels (id TEXT PRIMARY KEY, code TEXT NOT NULL, diff TEXT NOT NULL, parent TEXT,
     host_pid TEXT NOT NULL, host_name TEXT NOT NULL, host TEXT NOT NULL,
     guest_pid TEXT, guest_name TEXT, guest TEXT, created_at INTEGER NOT NULL, finished_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS ai_lines (key TEXT PRIMARY KEY, status TEXT NOT NULL, pack TEXT, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_rate (minute INTEGER PRIMARY KEY, n INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS ai_flight (id TEXT PRIMARY KEY, started INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp INTEGER NOT NULL)`
];

let schemaReady = null;
export async function db(env) {
  if (!env.DB) throw new HttpError(503, 'no_db');
  if (!schemaReady) {
    schemaReady = env.DB.batch(SCHEMA.map((q) => env.DB.prepare(q))).catch((e) => { schemaReady = null; throw e; });
  }
  await schemaReady;
  return env.DB;
}

// ---------- waktu WIB ----------
export function wibCode(offsetDays = 0) {
  const d = new Date(Date.now() + 7 * 3600e3 + offsetDays * 86400e3);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
}
export function weekRange(code) {
  const d = new Date(Date.UTC(+code.slice(0, 4), +code.slice(4, 6) - 1, +code.slice(6, 8)));
  const dow = (d.getUTCDay() + 6) % 7; // Senin = 0
  const mon = new Date(d.getTime() - dow * 86400e3); const sun = new Date(mon.getTime() + 6 * 86400e3);
  const c = (x) => `${x.getUTCFullYear()}${String(x.getUTCMonth() + 1).padStart(2, '0')}${String(x.getUTCDate()).padStart(2, '0')}`;
  return [c(mon), c(sun)];
}

// ---------- identitas & batas laju ----------
export async function sha(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const PID_RE = /^[a-f0-9-]{16,40}$/;
export function pidOf(v) { if (typeof v !== 'string' || !PID_RE.test(v)) throw new HttpError(400, 'bad_pid'); return v; }
export function diffOf(v) { return E.diffKey(v); }
export function randomId(n = 8) {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789'; const b = new Uint8Array(n); crypto.getRandomValues(b);
  return [...b].map((x) => A[x % A.length]).join('');
}

export async function limit(env, request, bucket, max, windowSec = 60) {
  const DB = await db(env);
  const ip = request.headers.get('cf-connecting-ip') || 'local';
  const now = Math.floor(Date.now() / 1000);
  const k = (await sha(ip + '|' + bucket)).slice(0, 24) + ':' + Math.floor(now / windowSec);
  const r = await DB.prepare('INSERT INTO rl (k, n, exp) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n')
    .bind(k, now + windowSec * 2).first();
  if (Math.random() < 0.03) await DB.prepare('DELETE FROM rl WHERE exp < ?1').bind(now).run();
  if (r && r.n > max) throw new HttpError(429, 'rate_limited');
}

// ---------- filter kata kasar (nama & dialog AI) ----------
const BAD_SUB = ['anjing', 'anjg', 'anjir', 'bangsat', 'bngst', 'kontol', 'kntl', 'memek', 'ngentot', 'ngntt', 'entot', 'jembut',
  'tolol', 'goblok', 'goblog', 'kampret', 'bajingan', 'pepek', 'titit', 'ngewe', 'pukimak', 'jancok', 'jancuk', 'dancok', 'kimak',
  'lonte', 'pelacur', 'perek', 'bego', 'idiot', 'fuck', 'shit', 'bitch', 'pussy', 'nigga', 'nigger', 'cunt', 'porn', 'bokep', 'colmek',
  'sange', 'jablay', 'babi', 'monyet', 'kafir', 'cina', 'hitler', 'nazi'];
const BAD_WORD = ['coli', 'asu', 'tai', 'taik', 'cok', 'sex', 'seks', 'dick', 'ass', 'mati', 'bunuh'];
const RESERVED = ['admin', 'moderator', 'mod', 'kiro', 'system', 'sistem', 'official', 'resmi', 'cs'];
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };

export function isBad(text, { reserved = false } = {}) {
  const low = String(text).toLowerCase().replace(/[013457@$!8]/g, (c) => LEET[c] || c);
  const squash = low.replace(/[^a-z]/g, '').replace(/(.)\1+/g, '$1');
  if (BAD_SUB.some((w) => squash.includes(w.replace(/(.)\1+/g, '$1')))) return true;
  const words = low.split(/[^a-z]+/).filter(Boolean);
  if (words.some((w) => BAD_WORD.includes(w))) return true;
  if (reserved && (RESERVED.includes(squash) || words.some((w) => RESERVED.includes(w)))) return true;
  return false;
}

export function cleanName(v) {
  if (typeof v !== 'string') throw new HttpError(400, 'bad_name');
  const n = v.replace(/\s+/g, ' ').trim();
  if (!/^[A-Za-z0-9 ._-]{3,16}$/.test(n) || !/[A-Za-z]/.test(n)) throw new HttpError(400, 'bad_name');
  if (isBad(n, { reserved: true })) throw new HttpError(400, 'rude_name');
  return n;
}

// ---------- tiket sesi & validasi replay ----------
export async function newSession(env, code, diff, pid) {
  const DB = await db(env);
  const id = randomId(16);
  await DB.prepare('INSERT INTO sessions (id, code, diff, pid, created_at) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(id, code, diff, pid, Date.now()).run();
  if (Math.random() < 0.02) await DB.prepare('DELETE FROM sessions WHERE created_at < ?1').bind(Date.now() - 3 * 86400e3).run();
  return id;
}

// Memvalidasi satu permainan sekali; pemanggilan berikutnya (pid sama) memakai hasil tersimpan.
export async function consumeRun(env, { ticket, pid, moves, code, diff }) {
  const DB = await db(env);
  if (typeof ticket !== 'string' || !/^[a-z0-9]{16}$/.test(ticket)) throw new HttpError(400, 'bad_ticket');
  const s = await DB.prepare('SELECT * FROM sessions WHERE id = ?1').bind(ticket).first();
  if (!s) throw new HttpError(404, 'no_ticket');
  if (s.pid !== pid) throw new HttpError(403, 'wrong_player');
  if (code && s.code !== code) throw new HttpError(400, 'wrong_market');
  if (diff && s.diff !== diff) throw new HttpError(400, 'wrong_diff');
  if (s.result) return JSON.parse(s.result);
  const r = E.replay(s.code, s.diff, moves);
  if (!r.ok) throw new HttpError(422, r.error);
  const elapsed = Date.now() - s.created_at;
  if (elapsed > 2 * 3600e3) throw new HttpError(410, 'ticket_expired');
  if (elapsed < 1500 + 300 * moves.length) throw new HttpError(422, 'too_fast');
  const sum = r.summary;
  const result = {
    code: s.code, diff: s.diff, pct: sum.pct, title: sum.title, blurb: sum.blurb, saved: sum.saved, paid: sum.paid,
    totalP0: sum.totalP0, fails: sum.fails,
    rows: sum.rows.map((x) => ({ name: x.name, seller: x.seller, p0: x.p0, paid: x.paid, outcome: x.outcome, n: x.n, pl: x.pl, pm: x.pm }))
  };
  const u = await DB.prepare('UPDATE sessions SET used_at = ?1, result = ?2 WHERE id = ?3 AND result IS NULL')
    .bind(Date.now(), JSON.stringify(result), ticket).run();
  if (!u.meta || u.meta.changes !== 1) {
    const again = await DB.prepare('SELECT result FROM sessions WHERE id = ?1').bind(ticket).first();
    if (again && again.result) return JSON.parse(again.result);
  }
  return result;
}

export async function setName(env, pid, name) {
  const DB = await db(env);
  await DB.prepare('INSERT INTO players (pid, name, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(pid) DO UPDATE SET name = ?2, updated_at = ?3')
    .bind(pid, name, Date.now()).run();
}
