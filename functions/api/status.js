import { json, handle } from '../../server/lib.js';

// GET /api/status: memberi tahu klien fitur online mana yang benar-benar terpasang.
export const onRequestGet = handle(async ({ env }) => {
  let db = false;
  if (env.DB) { try { await env.DB.prepare('SELECT 1').first(); db = true; } catch (e) { db = false; } }
  return json({ online: true, ai: !!env.MEGASEEK_API_KEY, db, v: 2 });
});
