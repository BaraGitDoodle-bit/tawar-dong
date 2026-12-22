import { json, handle, body, diffOf, HttpError, limit } from '../../server/lib.js';
import { getPacks } from '../../server/ai.js';

// POST /api/lines {sellers:[id], diff}: paket dialog AI (atau kosong = pakai dialog lokal).
export const onRequestPost = handle(async ({ request, env, waitUntil }) => {
  const b = await body(request, 1024);
  const ids = Array.isArray(b.sellers) ? [...new Set(b.sellers.filter((x) => typeof x === 'string'))].slice(0, 3) : [];
  if (!ids.length) throw new HttpError(400, 'bad_sellers');
  if (env.DB) await limit(env, request, 'lines', 40);
  const r = await getPacks(env, waitUntil, ids, diffOf(b.diff));
  return json({ ai: !!env.MEGASEEK_API_KEY, ...r });
});
