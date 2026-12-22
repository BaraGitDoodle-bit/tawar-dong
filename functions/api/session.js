import { json, handle, body, diffOf, pidOf, limit, newSession, E, HttpError } from '../../server/lib.js';

// POST /api/session {code, diff, pid}: tiket permainan. Dipakai untuk validasi skor dan duel.
export const onRequestPost = handle(async ({ request, env }) => {
  const b = await body(request, 1024);
  if (!E.validCode(b.code)) throw new HttpError(400, 'bad_code');
  const pid = pidOf(b.pid);
  await limit(env, request, 'session', 30);
  const ticket = await newSession(env, b.code, diffOf(b.diff), pid);
  return json({ ticket });
});
