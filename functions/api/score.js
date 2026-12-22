import { json, handle, body, pidOf, limit, consumeRun, cleanName, setName, db, wibCode, E, HttpError } from '../../server/lib.js';

// POST /api/score {ticket, pid, name, moves}: hanya pasar harian WIB hari ini/kemarin. Skor dihitung ulang dari langkah.
export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 8192);
  const pid = pidOf(b.pid);
  const name = cleanName(b.name);
  await limit(env, request, 'score', 10);
  const run = await consumeRun(env, { ticket: b.ticket, pid, moves: b.moves });
  if (!E.isDaily(run.code) || ![wibCode(0), wibCode(-1)].includes(run.code)) throw new HttpError(400, 'not_ranked_market');
  const DB = await db(env);
  await setName(env, pid, name);
  const ins = await DB.prepare('INSERT OR IGNORE INTO scores (code, diff, pid, name, pct, title, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(run.code, run.diff, pid, name, run.pct, run.title, Date.now()).run();
  const mine = await DB.prepare('SELECT pct, created_at FROM scores WHERE code = ?1 AND diff = ?2 AND pid = ?3').bind(run.code, run.diff, pid).first();
  const rank = await DB.prepare('SELECT COUNT(*) + 1 AS r FROM scores WHERE code = ?1 AND diff = ?2 AND (pct > ?3 OR (pct = ?3 AND created_at < ?4))')
    .bind(run.code, run.diff, mine.pct, mine.created_at).first();
  const total = await DB.prepare('SELECT COUNT(*) AS n FROM scores WHERE code = ?1 AND diff = ?2').bind(run.code, run.diff).first();
  return json({ accepted: ins.meta.changes === 1, pct: mine.pct, serverPct: run.pct, rank: rank.r, total: total.n, code: run.code, diff: run.diff });
});
