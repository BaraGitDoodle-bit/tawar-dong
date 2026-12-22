import { json, handle, db, diffOf, wibCode, weekRange, E } from '../../server/lib.js';

// GET /api/board?scope=daily|weekly&diff=normal&code=YYYYMMDD&pid=...
export const onRequestGet = handle(async ({ request, env }) => {
  const u = new URL(request.url);
  const scope = u.searchParams.get('scope') === 'weekly' ? 'weekly' : 'daily';
  const diff = diffOf(u.searchParams.get('diff'));
  let code = u.searchParams.get('code') || wibCode();
  if (!E.isDaily(code)) code = wibCode();
  const pid = (u.searchParams.get('pid') || '').slice(0, 40);
  const DB = await db(env);
  let rows, me = null, range = null;
  if (scope === 'daily') {
    rows = (await DB.prepare('SELECT name, pct, title, pid FROM scores WHERE code = ?1 AND diff = ?2 ORDER BY pct DESC, created_at ASC LIMIT 50')
      .bind(code, diff).all()).results;
    if (pid) {
      const m = await DB.prepare('SELECT pct, created_at FROM scores WHERE code = ?1 AND diff = ?2 AND pid = ?3').bind(code, diff, pid).first();
      if (m) {
        const r = await DB.prepare('SELECT COUNT(*) + 1 AS r FROM scores WHERE code = ?1 AND diff = ?2 AND (pct > ?3 OR (pct = ?3 AND created_at < ?4))')
          .bind(code, diff, m.pct, m.created_at).first();
        me = { rank: r.r, score: m.pct };
      }
    }
  } else {
    range = weekRange(code);
    const q = `SELECT s.pid AS pid, COALESCE(p.name, MAX(s.name)) AS name, SUM(s.pct) AS total, COUNT(*) AS days, MIN(s.created_at) AS first
               FROM scores s LEFT JOIN players p ON p.pid = s.pid
               WHERE s.diff = ?1 AND s.code BETWEEN ?2 AND ?3 GROUP BY s.pid`;
    const all = (await DB.prepare(q + ' ORDER BY total DESC, first ASC LIMIT 50').bind(diff, range[0], range[1]).all()).results;
    rows = all.map((r) => ({ name: r.name, total: r.total, days: r.days, pid: r.pid }));
    if (pid) {
      const m = await DB.prepare(`SELECT SUM(pct) AS total, MIN(created_at) AS first FROM scores WHERE diff = ?1 AND code BETWEEN ?2 AND ?3 AND pid = ?4`)
        .bind(diff, range[0], range[1], pid).first();
      if (m && m.total != null) {
        const r = await DB.prepare(`SELECT COUNT(*) + 1 AS r FROM (${q}) WHERE total > ?4 OR (total = ?4 AND first < ?5)`)
          .bind(diff, range[0], range[1], m.total, m.first).first();
        me = { rank: r.r, score: m.total };
      }
    }
  }
  const out = rows.map((r) => {
    const o = { name: r.name };
    if (scope === 'daily') { o.pct = r.pct; o.title = r.title; } else { o.total = r.total; o.days = r.days; }
    if (pid && r.pid === pid) o.me = true;
    return o;
  });
  return json({ scope, diff, code, range, rows: out, me });
});
