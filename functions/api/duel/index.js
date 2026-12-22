import { json, handle, body, pidOf, limit, consumeRun, cleanName, setName, db, randomId, HttpError } from '../../../server/lib.js';

// POST /api/duel {ticket, pid, name, moves, parent?}: bikin duel dari permainan yang sudah tervalidasi.
export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 8192);
  const pid = pidOf(b.pid);
  const name = cleanName(b.name);
  await limit(env, request, 'duel', 10);
  const run = await consumeRun(env, { ticket: b.ticket, pid, moves: b.moves });
  const DB = await db(env);
  await setName(env, pid, name);
  const parent = typeof b.parent === 'string' && /^[a-z0-9]{8}$/.test(b.parent) ? b.parent : null;
  // satu tiket = satu duel
  const dup = await DB.prepare('SELECT id FROM duels WHERE host_pid = ?1 AND code = ?2 AND diff = ?3 AND host = ?4').bind(pid, run.code, run.diff, JSON.stringify(run)).first();
  if (dup) return json({ id: dup.id });
  const id = randomId(8);
  await DB.prepare('INSERT INTO duels (id, code, diff, parent, host_pid, host_name, host, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
    .bind(id, run.code, run.diff, parent, pid, name, JSON.stringify(run), Date.now()).run();
  return json({ id });
});
