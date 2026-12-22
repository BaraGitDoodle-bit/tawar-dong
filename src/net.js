/* Tawar Dong: klien API. Semua panggilan punya timeout dan gagal dengan sopan (game tetap jalan offline). */
(function (root) {
  'use strict';
  const NET = { checked: false, online: false, ai: false, db: false };

  function base() {
    if (root.location.protocol === 'file:') return null;
    return root.location.origin + '/api';
  }

  async function call(path, opt) {
    const b = base(); if (!b) return { ok: false, status: 0, error: 'offline' };
    const o = opt || {};
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const to = ctl ? setTimeout(() => ctl.abort(), o.timeout || 6000) : null;
    try {
      const res = await fetch(b + path, {
        method: o.body ? 'POST' : 'GET', signal: ctl && ctl.signal,
        headers: o.body ? { 'content-type': 'application/json' } : undefined,
        body: o.body ? JSON.stringify(o.body) : undefined, cache: 'no-store'
      });
      const txt = await res.text().catch(() => '');
      let data = null; try { data = JSON.parse(txt); } catch (e) { data = null; }
      if (data && typeof data !== 'object') data = null;
      if (!data) return { ok: false, status: res.status, error: 'offline' };
      return res.ok ? { ok: true, status: res.status, data } : { ok: false, status: res.status, error: data.error || 'server' };
    } catch (e) {
      return { ok: false, status: 0, error: 'offline' };
    } finally { if (to) clearTimeout(to); }
  }

  async function status() {
    const r = await call('/status', { timeout: 2500 });
    NET.checked = true;
    NET.online = !!(r.ok && r.data.online);
    NET.ai = NET.online && !!r.data.ai;
    NET.db = NET.online && !!r.data.db;
    return NET;
  }

  function pid() {
    const K = 'tawardong:pid';
    try {
      let v = root.localStorage.getItem(K);
      if (!v || !/^[a-f0-9-]{16,40}$/.test(v)) {
        v = root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID()
          : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
        root.localStorage.setItem(K, v);
      }
      return v;
    } catch (e) { return null; }
  }

  // Ambil paket dialog AI; panggil onPack setiap ada paket baru. Coba ulang maksimal 2 kali sesuai retryAfter.
  function lines(sellers, diff, onPack, tries) {
    if (!NET.ai) return;
    const left = tries == null ? 2 : tries;
    call('/lines', { body: { sellers, diff }, timeout: 5000 }).then((r) => {
      if (!r.ok) return;
      const got = r.data.packs || {};
      Object.keys(got).forEach((id) => onPack(id, got[id]));
      const missing = sellers.filter((id) => !got[id]);
      if (missing.length && r.data.retryAfter && left > 0) {
        setTimeout(() => lines(missing, diff, onPack, left - 1), Math.min(30, r.data.retryAfter) * 1000);
      }
    });
  }

  root.TawarDong = root.TawarDong || {};
  root.TawarDong.net = {
    NET, status, pid, lines,
    session: (code, diff) => call('/session', { body: { code, diff, pid: pid() } }),
    score: (ticket, name, moves) => call('/score', { body: { ticket, pid: pid(), name, moves } }),
    board: (scope, diff) => call(`/board?scope=${scope}&diff=${encodeURIComponent(diff)}&pid=${encodeURIComponent(pid() || '')}`),
    duelCreate: (ticket, name, moves, parent) => call('/duel', { body: { ticket, pid: pid(), name, moves, parent } }),
    duelGet: (id) => call(`/duel/${encodeURIComponent(id)}?pid=${encodeURIComponent(pid() || '')}`),
    duelPlay: (id, ticket, name, moves) => call(`/duel/${encodeURIComponent(id)}`, { body: { ticket, pid: pid(), name, moves } })
  };
})(window);
