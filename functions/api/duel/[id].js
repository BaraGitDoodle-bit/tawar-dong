import { json, handle, body, pidOf, limit, consumeRun, cleanName, setName, db, HttpError } from '../../../server/lib.js';

function view(d, pid) {
  const host = JSON.parse(d.host); const guest = d.guest ? JSON.parse(d.guest) : null;
  let verdict = null;
  if (guest) verdict = guest.pct > host.pct ? 'guest' : guest.pct < host.pct ? 'host' : 'draw';
  return {
    id: d.id, code: d.code, diff: d.diff, parent: d.parent, created_at: d.created_at,
    host: { name: d.host_name, result: host, you: pid === d.host_pid },
    guest: guest ? { name: d.guest_name, result: guest, you: pid === d.guest_pid } : null,
    verdict
  };
}

async function load(env, id) {
  if (typeof id !== 'string' || !/^[a-z0-9]{8}$/.test(id)) throw new HttpError(400, 'bad_id');
  const DB = await db(env);
  const d = await DB.prepare('SELECT * FROM duels WHERE id = ?1').bind(id).first();
  if (!d) throw new HttpError(404, 'no_duel');
  return d;
}

// GET /api/duel/:id?pid=...
export const onRequestGet = handle(async ({ request, env, params }) => {
  const d = await load(env, params.id);
  const pid = new URL(request.url).searchParams.get('pid') || '';
  return json(view(d, pid));
});

// POST /api/duel/:id {ticket, pid, name, moves}: lawan menyerahkan hasilnya.
export const onRequestPost = handle(async ({ request, env, params }) => {
  const b = await body(request, 8192);
  const pid = pidOf(b.pid);
  const name = cleanName(b.name);
  await limit(env, request, 'duel', 10);
  const d = await load(env, params.id);
  if (d.host_pid === pid) throw new HttpError(409, 'own_duel');
  if (d.guest_pid && d.guest_pid !== pid) throw new HttpError(409, 'duel_taken');
  if (d.guest_pid === pid) return json(view(d, pid));
  const run = await consumeRun(env, { ticket: b.ticket, pid, moves: b.moves, code: d.code, diff: d.diff });
  const DB = await db(env);
  await setName(env, pid, name);
  const u = await DB.prepare('UPDATE duels SET guest_pid = ?2, guest_name = ?3, guest = ?4, finished_at = ?5 WHERE id = ?1 AND guest_pid IS NULL')
    .bind(d.id, pid, name, JSON.stringify(run), Date.now()).run();
  if (u.meta.changes !== 1) throw new HttpError(409, 'duel_taken');
  return json(view(await load(env, d.id), pid));
});
