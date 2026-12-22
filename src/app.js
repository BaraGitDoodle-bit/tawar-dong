/* Tawar Dong: state machine, render DOM, input, storage, URL, fitur online */
(function (root) {
  'use strict';
  const TD = root.TawarDong;
  const E = TD.engine, ART = TD.art, SND = TD.audio, SH = TD.share, API = TD.net;
  const CFG = TD.config || {};
  const NET = API.NET;
  const $ = (s) => document.querySelector(s);
  const rp = E.rp;
  const reduced = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const DIFF_ORDER = ['santai', 'normal', 'sadis'];
  const dLabel = (d) => E.DIFFS[E.diffKey(d)].label;

  // ---------- storage ----------
  const KEY = 'tawardong:v1';
  const store = {
    read() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    write(d) { try { root.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* tanpa simpan */ } }
  };

  // ---------- skor resmi (percobaan pertama per pasar per tingkat) ----------
  const MAX_RESULTS = 60;
  const rk = (code, diff) => (E.diffKey(diff) === 'normal' ? code : code + '|' + E.diffKey(diff));
  function officialOf(code, diff, d) {
    if (diff && typeof diff === 'object') { d = diff; diff = 'normal'; }
    d = d || store.read();
    const k = rk(code, diff || 'normal');
    const r = d.results && d.results[k];
    if (r) return r;
    if (k === code && d.daily && d.daily[code] != null) return { pct: d.daily[code], legacy: true }; // data V1
    return null;
  }
  function saveOfficial(sum) {
    const d = store.read();
    d.results = d.results || {};
    const k = rk(sum.code, sum.diff);
    if (d.results[k]) return;
    d.results[k] = Object.assign({}, sum, { at: Date.now() });
    const keys = Object.keys(d.results).sort((a, b) => d.results[a].at - d.results[b].at);
    while (keys.length > MAX_RESULTS) delete d.results[keys.shift()];
    if (E.isDaily(sum.code) && k === sum.code) { d.daily = d.daily || {}; d.daily[sum.code] = sum.pct; }
    d.best = (!d.best || sum.pct > d.best.pct) ? { pct: sum.pct, code: sum.code } : d.best;
    store.write(d);
  }
  function dailyCodes(d) {
    d = d || store.read();
    const set = new Set(Object.keys(d.daily || {}));
    Object.keys(d.results || {}).forEach((k) => { const c = k.split('|')[0]; if (E.isDaily(c)) set.add(c); });
    return [...set];
  }
  function currentStreak() { return E.streak(dailyCodes()); }
  function untilMidnight() {
    const now = new Date(); const m = new Date(now); m.setHours(24, 0, 0, 0);
    const t = Math.max(0, Math.floor((m - now) / 1000));
    return `${pad(Math.floor(t / 3600))}.${pad(Math.floor((t % 3600) / 60))}.${pad(t % 60)}`;
  }

  // ---------- kode pasar & URL ----------
  const pad = (n) => String(n).padStart(2, '0');
  function todayCode() { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; }
  function freeCode() {
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = 'B';
    const buf = new Uint32Array(5);
    (root.crypto && root.crypto.getRandomValues) ? root.crypto.getRandomValues(buf) : buf.forEach((_, i) => { buf[i] = Math.random() * 1e9; });
    for (let i = 0; i < 5; i++) s += A[buf[i] % A.length];
    return s;
  }
  function codeLabel(code, diff) {
    const base = E.isDaily(code) ? `Pasar ${+code.slice(6)} ${BULAN[+code.slice(4, 6) - 1]} ${code.slice(0, 4)}` : `Pasar bebas #${code.slice(1)}`;
    return diff && E.diffKey(diff) !== 'normal' ? `${base}, ${dLabel(diff)}` : base;
  }
  function baseUrl() { return root.location.href.split('?')[0].split('#')[0]; }
  function challengeUrl(code, pct, diff) {
    const d = E.diffKey(diff);
    return `${baseUrl()}?p=${code}&t=${pct}` + (d !== 'normal' ? `&d=${d}` : '');
  }
  const duelUrl = (id) => `${baseUrl()}?duel=${id}`;

  // ---------- state ----------
  const G = {
    screen: 'start', code: null, diff: 'normal', market: null, i: 0, states: [], phase: 'idle',
    challenge: null, summary: null, official: null, practice: false, mood: 'netral', crossed: [], day: null,
    moves: [], ticket: null, ticketFor: null, lineSrc: {},
    duelId: null, duelView: null, duelErr: null, duelPlaying: null, rematch: null, created: null,
    board: { scope: 'daily', diff: 'normal' }
  };

  function parseQuery() {
    const q = new URLSearchParams(root.location.search);
    const duel = (q.get('duel') || '').toLowerCase();
    if (/^[a-z0-9]{8}$/.test(duel)) G.duelId = duel;
    const p = (q.get('p') || '').toUpperCase(); const t = q.get('t');
    if (!E.validCode(p)) return null;
    const n = Number(t);
    if (t === null || !/^\d{1,3}$/.test(t) || n < 0 || n > 100) return null;
    const d = (q.get('d') || 'normal').toLowerCase();
    return { code: p, pct: n, diff: E.DIFFS[d] ? d : 'normal' };
  }

  // ---------- layar ----------
  function go(name) {
    G.screen = name;
    const fx = document.getElementById('fx'); if (fx) fx.textContent = '';
    document.querySelectorAll('.scr').forEach((el) => { el.hidden = el.id !== 'scr-' + name; });
    document.body.dataset.screen = name;
  }

  function say(text, mood) {
    const b = $('#bubble');
    b.textContent = text;
    b.classList.remove('pop'); void b.offsetWidth; if (!reduced()) b.classList.add('pop');
    $('#live').textContent = text;
    if (mood) setMood(mood);
  }
  function setMood(m) {
    if (G.mood === m && $('#face').dataset.seller === G.market[G.i].seller.id) return;
    G.mood = m;
    const s = G.market[G.i].seller;
    $('#face').innerHTML = ART.face(s, m);
    $('#face').dataset.seller = s.id;
    $('#face').dataset.mood = m;
  }

  // ---------- status online (jujur) ----------
  function statusText() {
    if (!NET.checked) return 'Ngecek koneksi ke pasar...';
    if (!NET.online) return 'Offline: dialog lokal, skor cuma di HP lo.';
    if (NET.ai && NET.db) return 'Online: pedagang AI + papan peringkat.';
    if (NET.db) return 'Online: papan peringkat. Dialog pedagang lokal.';
    if (NET.ai) return 'Online: pedagang AI. Papan peringkat belum dipasang.';
    return 'Server ada, tapi fitur online belum dipasang. Dialog lokal.';
  }
  function renderNet() {
    const el = $('#net-status'); el.textContent = statusText();
    el.dataset.state = !NET.checked ? 'checking' : NET.online && (NET.ai || NET.db) ? 'online' : 'offline';
  }

  // ---------- tingkat kesulitan ----------
  function renderDiff() {
    document.querySelectorAll('#diff [role=radio]').forEach((b) => {
      const on = b.dataset.diff === G.diff;
      b.setAttribute('aria-checked', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
    });
    $('#diff-blurb').textContent = E.DIFFS[G.diff].blurb;
  }
  function setDiff(dk, focus) {
    G.diff = E.diffKey(dk);
    const d = store.read(); d.diff = G.diff; store.write(d);
    renderDiff();
    if (focus) { const b = document.querySelector(`#diff [data-diff=${G.diff}]`); if (b) b.focus(); }
    if (G.screen === 'start') renderStart();
  }

  // ---------- START ----------
  function renderStart() {
    const d = store.read();
    const today = todayCode();
    const ch = G.challenge;
    const banner = $('#challenge');
    const daily = $('#btn-daily'), free = $('#btn-free');
    banner.hidden = true; G.startAction = null;
    daily.textContent = 'Masuk pasar hari ini'; free.textContent = 'Main bebas';
    const dv = G.duelView;
    if (G.duelId && (dv || G.duelErr)) {
      banner.hidden = false;
      if (G.duelErr === 'offline') banner.textContent = 'Link duel butuh koneksi ke server. Sekarang offline, jadi lo main pasar biasa dulu.';
      else if (G.duelErr === 'no_db') banner.textContent = 'Duel belum dipasang di server ini.';
      else if (G.duelErr) banner.textContent = 'Duel ini nggak ketemu. Mungkin link-nya kepotong.';
      else if (dv.guest || dv.host.you) {
        if (dv.guest) { banner.textContent = dv.host.you || dv.guest.you ? 'Duel lo udah ada hasilnya.' : `Duel ini udah dimainkan ${dv.guest.name}.`; daily.textContent = 'Lihat hasil duel'; G.startAction = 'duel-result'; }
        else { banner.textContent = 'Duel lo belum diterima. Kirim link-nya ke teman.'; daily.textContent = 'Salin link duel'; G.startAction = 'duel-copy'; }
      } else {
        banner.textContent = `${dv.host.name} nantang lo di ${codeLabel(dv.code, dv.diff).replace(/^P/, 'p')}. Dia hemat ${dv.host.result.pct}%.`;
        daily.textContent = 'Terima duel'; free.textContent = 'Pasar hari ini'; G.startAction = 'duel-play';
      }
    } else if (ch) {
      banner.hidden = false;
      banner.textContent = `Temen lo hemat ${ch.pct}% di ${codeLabel(ch.code, ch.diff).replace(/^P/, 'p')}. Kalahin.`;
      daily.textContent = officialOf(ch.code, ch.diff, d) ? 'Lihat hasil lo vs temen' : 'Terima tantangan';
      free.textContent = 'Pasar hari ini'; G.startAction = 'challenge';
    }
    const offToday = officialOf(today, G.diff, d);
    if (!G.startAction && offToday) daily.textContent = 'Lihat struk hari ini';
    const bits = [];
    if (offToday) bits.push(`Pasar hari ini (${dLabel(G.diff)}): hemat ${offToday.pct}%`);
    if (d.best) bits.push(`Rekor lo: ${d.best.pct}%`);
    $('#records').textContent = bits.join('. ') + (bits.length ? '.' : 'Belum ada rekor. Pasar menunggu.');
    G.day = today;
    renderClock(); renderNet(); renderDiff();
    const sp = $('#sponsor');
    if (CFG.SPONSOR && CFG.SPONSOR.name) { sp.hidden = false; sp.textContent = `Pasar hari ini disponsori ${CFG.SPONSOR.name}`; } else sp.hidden = true;
    const s = E.SELLERS[E.hash32(today) % E.SELLERS.length];
    $('#start-face').innerHTML = ART.face(s, 'senyum');
    go('start');
  }

  function onDaily() {
    const a = G.startAction;
    if (a === 'duel-play') { playDuel(); return; }
    if (a === 'duel-result') { showDuelResult(G.duelView); return; }
    if (a === 'duel-copy') { copyDuel(G.duelView.id); return; }
    const code = a === 'challenge' ? G.challenge.code : todayCode();
    const diff = a === 'challenge' ? G.challenge.diff : G.diff;
    if (officialOf(code, diff)) showOfficial(code, diff); else startMarket(code, diff);
  }
  function onFree() {
    if (G.startAction === 'challenge' || G.startAction === 'duel-play') { G.challenge = null; G.duelView = null; G.duelId = null; onDaily(); return; }
    startMarket(freeCode(), G.diff);
  }

  // ---------- PLAY ----------
  function startMarket(code, diff, opt) {
    const o = opt || {};
    G.code = code; G.diff = E.diffKey(diff || G.diff); G.market = E.makeMarket(code, G.diff); G.i = 0; G.states = []; G.summary = null;
    G.official = officialOf(code, G.diff);
    G.practice = !!(G.official && G.official.rows); // data V1 tanpa baris boleh dimainkan resmi sekali lagi
    G.moves = []; G.ticket = null; G.ticketFor = null; G.created = null;
    G.duelPlaying = o.duel || null; if (!o.duel) G.duelView = null;
    if (!o.rematch) G.rematch = null;
    $('#hud-mode').hidden = !G.practice;
    const hd = $('#hud-diff'); hd.hidden = G.diff === 'normal'; hd.textContent = dLabel(G.diff);
    // paket dialog AI: game tidak menunggu, paket dipakai mulai reaksi berikutnya
    E.clearPacks(); G.lineSrc = {};
    const ids = G.market.map((l) => l.seller.id);
    API.lines(ids, G.diff, (id, pack) => { E.setPack(id, pack); G.lineSrc[id] = 'ai'; renderSrc(); });
    // tiket sesi untuk validasi skor/duel di server
    if (NET.db && !G.practice) {
      const want = code + '|' + G.diff + '|' + Date.now(); G.ticketFor = want;
      API.session(code, G.diff).then((r) => { if (r.ok && G.ticketFor === want) G.ticket = r.data.ticket; });
    }
    SND.play.tap();
    go('play');
    startLapak();
  }

  function renderSrc() {
    const el = $('#seller-src');
    if (!NET.ai || G.screen !== 'play' || !G.market) { el.hidden = true; return; }
    el.hidden = false;
    el.textContent = G.lineSrc[G.market[G.i].seller.id] === 'ai' ? 'dialog AI' : 'dialog lokal';
  }

  function startLapak() {
    const l = G.market[G.i];
    const r = E.startLapak(l);
    G.states[G.i] = r.state; G.phase = 'idle'; G.crossed = []; G.mood = null;
    $('#hud-lapak').textContent = `Lapak ${G.i + 1}/3`;
    $('#seller-name').textContent = l.seller.name;
    $('#seller-name').title = l.seller.strategy || '';
    renderSrc();
    $('#goods').innerHTML = ART.item(l.item.id);
    $('#tag-name').textContent = l.item.name;
    $('#stamp').hidden = true; $('#stamp').className = 'stamp';
    const range = $('#offer');
    range.min = 1000; range.max = l.p0; range.step = 1000;
    range.value = E.r1000(l.p0 * 0.5);
    $('#btn-tawar').hidden = false; $('#btn-next').hidden = true;
    $('#controls').classList.remove('ended');
    range.disabled = false; $('#btn-minus').disabled = false; $('#btn-plus').disabled = false;
    $('#btn-pergi').hidden = true; $('#btn-pergi').disabled = false;
    renderTag(); renderOffer(); renderPatience();
    $('#face').classList.remove('enter'); void $('#face').offsetWidth; if (!reduced()) $('#face').classList.add('enter');
    let line = r.line;
    if (G.i === 0 && E.isDaily(G.code) && CFG.SPONSOR && CFG.SPONSOR.line) {
      line = CFG.SPONSOR.line.replace('{harga}', rp(l.p0)).replace('{barang}', l.item.name);
    }
    say(line, l.seller.id === 'darto' ? 'cuek' : 'senyum');
    $('#reveal').hidden = true;
    SND.play.hmm(l.seller.pitch);
  }

  function renderTag() {
    const st = G.states[G.i];
    $('#tag-old').innerHTML = G.crossed.slice(-2).map((p) => `<s>${rp(p)}</s>`).join(' ');
    $('#tag-price').textContent = rp(st.ask);
    const l = G.market[G.i];
    const pct = ((st.ask - 1000) / (l.p0 - 1000)) * 100;
    $('#ask-tick').style.left = `calc(${pct}% + ${(0.5 - pct / 100) * 34}px)`;
    $('#ask-tick').title = 'Harga minta ' + rp(st.ask);
  }
  function renderOffer() {
    const range = $('#offer');
    const v = +range.value;
    $('#offer-out').textContent = rp(v);
    range.setAttribute('aria-valuetext', rp(v));
    const l = G.market[G.i];
    const pct = ((v - 1000) / (l.p0 - 1000)) * 100;
    range.style.setProperty('--fill', pct + '%');
    const st = G.states[G.i];
    const off = Math.round(((l.p0 - v) / l.p0) * 100);
    const tip = G.i === 0 && st.offers.length < 2 ? '. Garis putih = harga dia' : '';
    $('#offer-hint').textContent = v >= st.ask ? 'Ini harga dia. Langsung deal.' : `${off}% di bawah harga buka${tip}`;
  }
  function renderPatience() {
    const l = G.market[G.i], st = G.states[G.i];
    const wrap = $('#sabar-pips');
    let h = '';
    for (let k = 0; k < l.patienceMax; k++) h += `<i class="${k < st.patience ? 'on' : ''}"></i>`;
    wrap.innerHTML = h;
    $('#sabar').classList.toggle('low', st.patience <= 1 && !st.outcome);
    $('#sabar').setAttribute('aria-label', `Kesabaran ${st.patience} dari ${l.patienceMax}`);
  }

  const MOOD_OF = {
    counter: 'netral', stuck: 'sedih', insult: 'marah', insultUp: 'marah', lower: 'curiga', repeat: 'curiga', deal: 'senang',
    overpaid: 'kaget', kicked: 'marah', cbDeal: 'senang', cbFloor: 'kaget', cbCounter: 'sedih', left: 'cuek'
  };

  function act(kind) {
    if (G.screen !== 'play' || G.phase !== 'idle') return;
    const l = G.market[G.i], st = G.states[G.i];
    if (st.outcome) return;
    if (kind === 'walk' && !st.offers.length) return;
    G.phase = 'reacting';
    const O = +$('#offer').value;
    const res = kind === 'walk' ? E.walkAway(l, st) : E.resolveOffer(l, st, O);
    G.moves.push(kind === 'walk' ? [G.i, 'w'] : [G.i, 'o', Math.max(1000, E.r1000(O))]);
    SND.play.tap();
    $('#bubble').textContent = '...';
    $('#bubble').classList.add('thinking');
    setTimeout(() => {
      $('#bubble').classList.remove('thinking');
      if (res.state.ask < st.ask) G.crossed.push(st.ask);
      G.states[G.i] = res.state;
      let mood = MOOD_OF[res.kind] || 'netral';
      if (res.warn && mood !== 'marah') mood = 'marah';
      say(res.line, mood);
      renderTag(); renderPatience();
      $('#btn-pergi').hidden = false;
      const p = l.seller.pitch;
      if (res.kind === 'insult' || res.kind === 'insultUp' || res.kind === 'kicked') { shake(); SND.play.huff(p); }
      else if (res.kind === 'lower' || res.kind === 'repeat' || res.kind === 'overpaid' || res.kind === 'cbFloor') SND.play.huh(p);
      else if (res.kind !== 'deal' && res.kind !== 'cbDeal') SND.play.hmm(p);
      if (res.state.outcome) endLapak(res.state);
      else { G.phase = 'idle'; renderOffer(); }
    }, 380);
  }

  function ghostLine(i) {
    const dv = G.duelPlaying; if (!dv) return '';
    const r = dv.host.result.rows[i]; if (!r) return '';
    const who = dv.host.name;
    return r.paid != null ? `${who}: deal ${rp(r.paid)}, ${r.n}x nawar.` : `${who}: ${r.outcome === 'kicked' ? 'diusir' : 'ditinggal'}.`;
  }

  function endLapak(st) {
    G.phase = 'ended';
    const stamp = $('#stamp');
    if (st.outcome === 'deal') {
      stamp.innerHTML = `Deal<small>${rp(st.paid)}</small>`;
      stamp.className = 'stamp deal';
      SND.play.deal(); coins();
    } else {
      stamp.innerHTML = st.outcome === 'kicked' ? 'Diusir' : 'Ditinggal';
      stamp.className = 'stamp fail';
      SND.play[st.outcome === 'kicked' ? 'stamp' : 'door']();
    }
    stamp.hidden = false;
    if (!reduced()) { stamp.classList.add('slam'); setTimeout(() => SND.play.stamp(), 120); }
    $('#controls').classList.add('ended');
    const row = E.summarize([G.market[G.i]], [st]).rows[0];
    const rv = $('#reveal'); rv.textContent = E.revealLine(row);
    const gl = ghostLine(G.i);
    if (gl) { const sp = document.createElement('span'); sp.className = 'ghost'; sp.textContent = gl; rv.appendChild(sp); }
    $('#reveal').hidden = false;
    $('#offer').disabled = true; $('#btn-minus').disabled = true; $('#btn-plus').disabled = true;
    $('#btn-tawar').hidden = true; $('#btn-pergi').hidden = true;
    const next = $('#btn-next');
    next.textContent = G.i < 2 ? 'Lapak berikutnya' : 'Lihat struk';
    next.hidden = false;
    setTimeout(() => next.focus({ preventScroll: true }), 60);
  }

  function next() {
    if (G.phase !== 'ended') return;
    if (G.i < 2) { G.i++; startLapak(); } else showResult();
  }

  // ---------- juice ----------
  function shake() {
    if (reduced()) return;
    const a = $('#app'); a.classList.remove('shake'); void a.offsetWidth; a.classList.add('shake');
  }
  function coins() {
    if (reduced()) return;
    const host = $('#fx'); const tag = $('#tag').getBoundingClientRect();
    const cx = tag.left + tag.width / 2, cy = tag.top + tag.height / 2;
    for (let k = 0; k < 16; k++) {
      const c = document.createElement('i');
      c.className = 'coin';
      const ang = (Math.PI * 2 * k) / 16 + Math.random() * 0.4;
      const dist = 70 + Math.random() * 110;
      c.style.left = cx + 'px'; c.style.top = cy + 'px';
      c.style.setProperty('--dx', Math.cos(ang) * dist + 'px');
      c.style.setProperty('--dy', Math.sin(ang) * dist - 60 + 'px');
      c.style.setProperty('--r', (Math.random() * 540 - 270) + 'deg');
      host.appendChild(c);
      setTimeout(() => c.remove(), 900);
    }
  }

  // ---------- RESULT ----------
  function showResult() {
    const sum = Object.assign(E.summarize(G.market, G.states), { diff: G.diff });
    if (!G.practice) saveOfficial(sum);
    G.duelView = null;
    renderResult(sum, G.practice, { fresh: true });
    afterRun(sum);
  }

  // Struk resmi yang sudah tersimpan, tanpa main ulang (D3.3).
  function showOfficial(code, diff) {
    const off = officialOf(code, diff);
    if (!off || off.legacy || !off.rows) { startMarket(code, diff); return; }
    G.code = code; G.diff = E.diffKey(diff); G.market = E.makeMarket(code, G.diff); G.official = off; G.practice = false;
    G.ticket = null; G.duelPlaying = null; G.duelView = null; G.created = null;
    renderResult(Object.assign({ diff: G.diff }, off), false, {});
  }

  function renderResult(sum, practice, opt) {
    const o = opt || {};
    G.summary = sum; G.fresh = !!o.fresh;
    if (!practice && !o.duel) G.official = officialOf(sum.code, sum.diff) || sum;
    const off = G.official || sum;
    $('#r-label').textContent = codeLabel(sum.code, sum.diff);
    $('#r-rows').innerHTML = sum.rows.map((r) => {
      const st = r.paid != null ? rp(r.paid).slice(2) : (r.outcome === 'kicked' ? 'DIUSIR' : 'DITINGGAL');
      const modal = r.floor != null ? `, modal ${rp(r.floor).slice(2)}` : '';
      return `<li><span>${esc(r.name)}</span><span>${rp(r.p0).slice(2)}</span><span class="who">${esc(r.seller)}${modal}</span><span class="${r.paid == null ? 'fail' : ''}">${st}</span></li>`;
    }).join('');
    $('#r-total').textContent = rp(sum.totalP0).slice(2);
    $('#r-paid').textContent = rp(sum.paid).slice(2);
    $('#r-saved').textContent = rp(sum.saved).slice(2);
    $('#r-pct').textContent = sum.pct + '%';
    $('#r-title').textContent = sum.title;
    $('#r-blurb').textContent = sum.blurb;
    $('#r-mode').hidden = !practice;
    $('#r-mode').textContent = practice ? `Latihan, nggak dihitung. Skor resmi: ${off.pct}%.` : '';
    const ch = G.challenge && G.challenge.code === sum.code && G.challenge.diff === E.diffKey(sum.diff) ? G.challenge : null;
    const vs = $('#r-vs');
    $('#r-duel').hidden = true;
    $('#scr-result').classList.toggle('duel', !!(o.duel || G.duelPlaying));
    if (o.duel) renderDuelVs(o.duel);
    else if (ch) {
      const my = off.pct;
      vs.hidden = false;
      vs.textContent = my > ch.pct ? `Lo ${my}%, temen lo ${ch.pct}%. Lo menang. Kirim balik.`
        : my === ch.pct ? `Seri, ${my}% lawan ${ch.pct}%.`
          : `Lo ${my}%, temen lo ${ch.pct}%. Kalah ${ch.pct - my} poin.`;
    } else vs.hidden = true;
    $('#btn-retry').textContent = 'Latihan lagi';
    $('#btn-again').textContent = o.duel && o.duel.guest ? 'Rematch' : 'Pasar baru';
    $('#btn-share').textContent = practice ? 'Bagikan struk resmi' : 'Bagikan struk';
    const opp = G.rematch ? G.rematch.name : null;
    $('#btn-challenge').textContent = opp && o.fresh && !practice ? `Kirim rematch ke ${opp}` : 'Tantang teman';
    $('#r-rank').hidden = true; $('#btn-rank').hidden = true;
    if (!o.duel && !practice && E.isDaily(sum.code)) {
      $('#btn-rank').hidden = false;
      $('#btn-rank').textContent = 'Masuk papan';
    }
    const sup = $('#support');
    if (CFG.SUPPORT_URL && /^https:\/\//.test(CFG.SUPPORT_URL)) { sup.hidden = false; sup.href = CFG.SUPPORT_URL; sup.textContent = CFG.SUPPORT_LABEL || 'Dukung pembuatnya'; }
    else sup.hidden = true;
    go('result');
    renderClock();
    $('#live').textContent = `Struk: hemat ${sum.pct} persen. Gelar ${sum.title}.`;
    setTimeout(() => $('#btn-share').focus({ preventScroll: true }), 60);
  }

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

  // Setelah permainan selesai: kirim ke duel (kalau sedang duel), masukkan skor kalau nama sudah ada.
  async function afterRun(sum) {
    const d = store.read();
    if (G.duelPlaying) {
      const dv = G.duelPlaying;
      $('#r-vs').hidden = false; $('#r-vs').textContent = `Ngirim hasil ke duel lawan ${dv.host.name}...`;
      const ticket = await waitTicket();
      if (!ticket) { $('#r-vs').textContent = 'Hasil duel nggak kekirim: sesi lo dimulai saat offline. Skor tetap tersimpan di HP.'; return; }
      const r = await API.duelPlay(dv.id, ticket, d.name, G.moves);
      if (r.ok) { G.duelView = r.data; renderDuelVs(r.data); G.duelPlaying = null; }
      else $('#r-vs').textContent = duelError(r.error);
      return;
    }
    if (!G.practice && E.isDaily(sum.code) && d.name && NET.db) submitScore(d.name);
  }

  function waitTicket() {
    if (G.ticket) return Promise.resolve(G.ticket);
    if (!G.ticketFor) return Promise.resolve(null);
    return new Promise((res) => {
      let n = 0; const t = setInterval(() => { if (G.ticket || ++n > 20) { clearInterval(t); res(G.ticket); } }, 150);
    });
  }

  function duelError(e) {
    return ({
      offline: 'Hasil duel nggak kekirim, koneksi putus. Skor tetap tersimpan di HP.',
      duel_taken: 'Duel ini keburu dimainkan orang lain.', own_duel: 'Ini duel lo sendiri. Kirim link-nya ke teman.',
      too_fast: 'Server nolak: mainnya kecepetan buat manusia.', no_db: 'Duel belum dipasang di server ini.',
      bad_name: 'Nama belum diisi dengan benar.', rude_name: 'Nama itu nggak boleh dipakai.'
    })[e] || 'Server nolak hasil duel ini.';
  }

  function renderDuelVs(dv) {
    const vs = $('#r-vs'); vs.hidden = false;
    $('#scr-result').classList.add('duel');
    const me = dv.guest && dv.guest.you ? dv.guest : dv.host;
    const them = me === dv.host ? dv.guest : dv.host;
    if (!them) { vs.textContent = 'Nunggu lawan main. Kirim link duel-nya.'; return; }
    const my = me.result.pct, th = them.result.pct;
    const verdict = my > th ? 'Lo menang' : my < th ? 'Lo kalah' : 'Seri';
    vs.textContent = `${verdict}. Lo ${my}%, ${them.name} ${th}%.`;
    const list = $('#r-duel');
    list.innerHTML = me.result.rows.map((r, i) => {
      const t = them.result.rows[i];
      const f = (x) => (x.paid != null ? rp(x.paid).slice(2) : x.outcome === 'kicked' ? 'diusir' : 'ditinggal');
      return `<li><span>Lapak ${i + 1}</span><span>lo ${f(r)}</span><span>dia ${f(t)}</span></li>`;
    }).join('');
    list.hidden = false;
    G.rematch = { parent: dv.id, name: them.name };
    $('#btn-again').textContent = 'Rematch';
  }

  // ---------- nama pemain ----------
  const NAME_RE = /^[A-Za-z0-9 ._-]{3,16}$/;
  function askName(why) {
    return new Promise((resolve) => {
      const dlg = $('#name-dlg'), input = $('#name-input'), err = $('#name-err');
      $('#name-why').textContent = why;
      input.value = store.read().name || ''; err.textContent = '';
      dlg.hidden = false; setTimeout(() => input.focus(), 30);
      const done = (v) => { dlg.hidden = true; $('#name-ok').onclick = null; $('#name-cancel').onclick = null; input.onkeydown = null; resolve(v); };
      const ok = () => {
        const v = input.value.replace(/\s+/g, ' ').trim();
        if (!NAME_RE.test(v) || !/[A-Za-z]/.test(v)) { err.textContent = '3–16 huruf, angka, spasi, titik, atau strip.'; return; }
        const d = store.read(); d.name = v; store.write(d); done(v);
      };
      $('#name-ok').onclick = ok; $('#name-cancel').onclick = () => done(null);
      input.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); ok(); } if (e.key === 'Escape') done(null); };
    });
  }

  // ---------- papan peringkat ----------
  async function submitScore(name) {
    const el = $('#r-rank'); el.hidden = false; $('#btn-rank').hidden = true;
    if (!NET.db) { el.textContent = NET.online ? 'Papan peringkat belum dipasang di server ini.' : 'Papan peringkat butuh koneksi. Sekarang offline.'; return; }
    el.textContent = 'Nyetor skor ke papan...';
    const ticket = await waitTicket();
    if (!ticket) { el.textContent = 'Skor ini nggak bisa masuk papan: sesinya dimulai saat offline.'; return; }
    const r = await API.score(ticket, name, G.moves);
    if (r.ok) {
      const x = r.data;
      el.textContent = `${x.accepted ? 'Masuk papan' : 'Udah di papan'}: peringkat ${x.rank} dari ${x.total} hari ini (${dLabel(x.diff)}).`;
    } else {
      el.textContent = ({
        rude_name: 'Nama itu nggak boleh dipakai di papan. Ganti nama.', bad_name: 'Namanya belum valid.',
        not_ranked_market: 'Papan cuma buat pasar hari ini dan kemarin.', too_fast: 'Server nolak: mainnya kecepetan buat manusia.',
        rate_limited: 'Kebanyakan kiriman. Coba sebentar lagi.', offline: 'Koneksi putus. Skor tetap aman di HP.'
      })[r.error] || 'Server nolak skor ini.';
      if (r.error === 'rude_name' || r.error === 'bad_name') { $('#btn-rank').hidden = false; $('#btn-rank').textContent = 'Ganti nama'; }
    }
  }
  async function onRank() {
    if (!NET.db) { $('#r-rank').hidden = false; $('#r-rank').textContent = NET.online ? 'Papan peringkat belum dipasang di server ini.' : 'Papan peringkat butuh koneksi. Sekarang offline.'; return; }
    if (!G.ticket && !G.ticketFor) { $('#r-rank').hidden = false; $('#r-rank').textContent = 'Struk ini dibuka ulang, jadi nggak bisa disetor lagi.'; $('#btn-rank').hidden = true; return; }
    const name = await askName('Nama lo di papan peringkat:');
    if (name) submitScore(name);
  }

  async function showBoard() {
    go('board');
    G.board.diff = G.diff;
    renderBoardTabs();
    loadBoard();
    setTimeout(() => $('#btn-board-back').focus({ preventScroll: true }), 30);
  }
  function renderBoardTabs() {
    document.querySelectorAll('#board-scope [role=tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.scope === G.board.scope ? 'true' : 'false'));
    document.querySelectorAll('#board-diff [role=tab]').forEach((b) => b.setAttribute('aria-selected', b.dataset.diff === G.board.diff ? 'true' : 'false'));
  }
  async function loadBoard() {
    const list = $('#board-list'), msg = $('#board-msg'), me = $('#board-me');
    list.innerHTML = ''; me.textContent = '';
    $('#board-h').textContent = G.board.scope === 'daily' ? 'Papan hari ini' : 'Papan minggu ini';
    if (!NET.checked) await API.status();
    if (!NET.online) { msg.textContent = 'Papan peringkat butuh koneksi ke server. Sekarang offline.'; return; }
    if (!NET.db) { msg.textContent = 'Papan peringkat belum dipasang di server ini.'; return; }
    msg.textContent = 'Ngambil data dari pasar...';
    const want = G.board.scope + G.board.diff;
    const r = await API.board(G.board.scope, G.board.diff);
    if (want !== G.board.scope + G.board.diff) return;
    if (!r.ok) { msg.textContent = r.error === 'offline' ? 'Koneksi putus. Coba lagi nanti.' : 'Server lagi error. Coba lagi nanti.'; return; }
    const rows = r.data.rows || [];
    msg.textContent = rows.length ? (G.board.scope === 'weekly' ? 'Jumlah persen hemat Senin sampai Minggu.' : '') : 'Belum ada yang masuk. Jadi yang pertama.';
    list.innerHTML = rows.map((x, i) => `<li class="${x.me ? 'me' : ''}"><span class="rk">${i + 1}</span><span class="nm"></span><span class="sc">${G.board.scope === 'daily' ? x.pct + '%' : x.total + ' (' + x.days + ' hari)'}</span></li>`).join('');
    [...list.querySelectorAll('.nm')].forEach((el, i) => { el.textContent = rows[i].name; });
    if (r.data.me) me.textContent = `Posisi lo: ${r.data.me.rank}.`;
    else me.textContent = G.board.scope === 'daily' ? 'Lo belum masuk papan hari ini.' : 'Lo belum masuk papan minggu ini.';
  }

  // ---------- duel ----------
  async function loadDuel() {
    if (!G.duelId) return;
    if (!NET.online) { G.duelErr = 'offline'; return; }
    const r = await API.duelGet(G.duelId);
    if (r.ok) { G.duelView = r.data; G.duelErr = null; } else G.duelErr = r.error || 'no_duel';
  }
  async function playDuel() {
    const dv = G.duelView;
    let name = store.read().name;
    if (!name) { name = await askName(`Nama lo buat duel lawan ${dv.host.name}:`); if (!name) return; }
    startMarket(dv.code, dv.diff, { duel: dv });
  }
  function showDuelResult(dv) {
    const me = dv.guest && dv.guest.you ? dv.guest : dv.host.you ? dv.host : (dv.guest || dv.host);
    G.code = dv.code; G.diff = dv.diff; G.market = E.makeMarket(dv.code, dv.diff); G.practice = false; G.ticket = null;
    G.official = null; G.duelView = dv;
    renderResult(Object.assign({ diff: dv.diff, code: dv.code }, me.result), false, { duel: dv });
  }
  async function copyDuel(id) {
    const text = `Duel Tawar Dong, ${codeLabel(G.duelView ? G.duelView.code : G.code, G.duelView ? G.duelView.diff : G.diff)}.\nKalahin gw: ${duelUrl(id)}`;
    const ok = await SH.copyText(text);
    if (ok) toast('Link duel tersalin. Tempel di chat.'); else manual(text);
  }

  // ---------- berbagi ----------
  // Teks share selalu memakai skor resmi (D3.4) dan tanpa harga (D4).
  function shareSummary() { const o = G.official; return G.duelView ? G.summary : (o && o.rows ? Object.assign({ diff: G.diff }, o) : G.summary); }
  function shareText(url) {
    const s = shareSummary();
    const st = E.isDaily(s.code) ? currentStreak() : 0;
    return E.shareLines(s, { label: codeLabel(s.code, s.diff), streak: st, url: url || challengeUrl(s.code, s.pct, s.diff) });
  }

  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    $('#live').textContent = msg;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }
  function manual(text) { $('#manual-text').value = text; $('#manual').hidden = false; $('#manual-text').select(); }

  async function doChallenge() {
    // Online + permainan resmi barusan: bikin duel beneran. Selain itu: link tantangan statis.
    const canDuel = NET.db && G.fresh && !G.practice && !G.duelView && (G.ticket || G.ticketFor);
    let url = null;
    if (canDuel) {
      if (G.created) url = duelUrl(G.created);
      else {
        let name = store.read().name;
        if (!name) name = await askName('Nama lo buat duel:');
        if (name) {
          const ticket = await waitTicket();
          const r = ticket ? await API.duelCreate(ticket, name, G.moves, G.rematch && G.rematch.parent) : { ok: false, error: 'offline' };
          if (r.ok) { G.created = r.data.id; url = duelUrl(r.data.id); }
          else if (r.error === 'rude_name' || r.error === 'bad_name') { toast(duelError(r.error)); return; }
        }
      }
    }
    const text = shareText(url);
    const ok = await SH.copyText(text);
    if (ok) toast(url ? 'Link duel tersalin. Tempel di chat.' : 'Link tantangan tersalin. Tempel di chat.');
    else manual(text);
  }
  async function doShare() {
    const btn = $('#btn-share'); btn.disabled = true;
    try {
      const s = shareSummary();
      const url = G.created ? duelUrl(G.created) : challengeUrl(s.code, s.pct, s.diff);
      const r = await SH.sharePng(s, { label: codeLabel(s.code, s.diff), short: url.replace(/^https?:\/\//, '') }, shareText(url));
      if (r === 'downloaded') toast('Struk tersimpan sebagai PNG.');
      else if (r === 'shared') toast('Struk terkirim.');
    } catch (e) { toast('Struk gagal dibuat. Coba lagi.'); }
    btn.disabled = false;
  }

  // Hitung mundur + streak (D5). Hanya diperbarui saat layar mulai atau struk harian tampil.
  function renderClock() {
    const st = currentStreak();
    const txt = `Pasar baru buka ${untilMidnight()} lagi.` + (st >= 1 ? ` Streak lo ${st} hari.` : '');
    $('#next-market').textContent = txt;
    const showR = G.screen === 'result' && G.summary && E.isDaily(G.summary.code) && !G.practice && !G.duelView;
    $('#r-next').hidden = !showR;
    if (showR) $('#r-next').textContent = txt;
  }
  function tickClock() {
    if (G.screen !== 'start' && G.screen !== 'result') return;
    if (G.screen === 'start' && G.day && G.day !== todayCode()) { renderStart(); return; }
    renderClock();
  }

  // ---------- input ----------
  function nudge(delta) {
    if (G.phase !== 'idle') return;
    const r = $('#offer');
    const v = Math.min(+r.max, Math.max(+r.min, +r.value + delta));
    if (v !== +r.value) { r.value = v; renderOffer(); SND.play.tick(); }
  }

  function bindHold(btn, delta) {
    let t1, t2;
    const stop = () => { clearTimeout(t1); clearInterval(t2); };
    btn.addEventListener('pointerdown', (e) => {
      if (btn.disabled) return;
      e.preventDefault(); nudge(delta);
      t1 = setTimeout(() => { t2 = setInterval(() => nudge(delta), 60); }, 380);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    btn.addEventListener('click', (e) => { if (e.detail === 0) nudge(delta); });
  }

  function setSound(on) {
    SND.set(on);
    const d = store.read(); d.sound = !!on; store.write(d);
    document.querySelectorAll('.btn-sound').forEach((b) => {
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.querySelector('span').textContent = on ? 'Suara nyala' : 'Suara mati';
    });
  }

  // radiogroup / tablist: panah kiri-kanan pindah pilihan
  function bindRadios(sel, attr, onPick) {
    const items = [...document.querySelectorAll(sel)];
    items.forEach((b) => {
      b.addEventListener('click', () => onPick(b.dataset[attr], false));
      b.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        e.preventDefault(); e.stopPropagation();
        const i = items.indexOf(b) + (e.key === 'ArrowRight' ? 1 : -1);
        const t = items[(i + items.length) % items.length];
        onPick(t.dataset[attr], true); t.focus();
      });
    });
  }

  function bind() {
    $('#btn-daily').addEventListener('click', onDaily);
    $('#btn-free').addEventListener('click', onFree);
    $('#btn-board').addEventListener('click', showBoard);
    $('#btn-board-back').addEventListener('click', () => renderStart());
    $('#btn-tawar').addEventListener('click', () => act('offer'));
    $('#btn-pergi').addEventListener('click', () => act('walk'));
    $('#btn-next').addEventListener('click', next);
    $('#btn-share').addEventListener('click', doShare);
    $('#btn-challenge').addEventListener('click', doChallenge);
    $('#btn-rank').addEventListener('click', onRank);
    $('#btn-again').addEventListener('click', () => {
      const rem = $('#btn-again').textContent === 'Rematch' && G.rematch;
      G.challenge = null;
      if (rem) startMarket(freeCode(), G.diff, { rematch: true }); else { G.rematch = null; startMarket(freeCode(), G.diff); }
    });
    $('#btn-retry').addEventListener('click', () => startMarket(G.summary.code, G.summary.diff || G.diff));
    $('#btn-home').addEventListener('click', () => renderStart());
    $('#manual-close').addEventListener('click', () => { $('#manual').hidden = true; });
    bindRadios('#diff [role=radio]', 'diff', (d, f) => setDiff(d, f));
    bindRadios('#board-scope [role=tab]', 'scope', (s) => { G.board.scope = s; renderBoardTabs(); loadBoard(); });
    bindRadios('#board-diff [role=tab]', 'diff', (d) => { G.board.diff = d; renderBoardTabs(); loadBoard(); });
    const range = $('#offer');
    range.addEventListener('input', () => { renderOffer(); SND.play.tick(); });
    range.addEventListener('keydown', (e) => {
      if (e.key === 'PageUp' || (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowUp'))) { e.preventDefault(); nudge(10000); }
      else if (e.key === 'PageDown' || (e.shiftKey && (e.key === 'ArrowLeft' || e.key === 'ArrowDown'))) { e.preventDefault(); nudge(-10000); }
    });
    bindHold($('#btn-minus'), -1000);
    bindHold($('#btn-plus'), 1000);
    document.querySelectorAll('.btn-sound').forEach((b) => b.addEventListener('click', () => setSound(!SND.on)));

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' && e.target.type === 'text') return;
      const onBtn = tag === 'BUTTON' || tag === 'TEXTAREA';
      if (e.key === 'm' || e.key === 'M') { if (tag !== 'TEXTAREA') setSound(!SND.on); return; }
      if (G.screen !== 'play') return;
      if (e.key === 'Enter' && !onBtn) {
        e.preventDefault();
        if (G.phase === 'ended') next(); else act('offer');
      } else if ((e.key === 'p' || e.key === 'P')) {
        act('walk');
      } else if (e.target !== range && (e.key === 'PageUp' || e.key === 'PageDown')) {
        e.preventDefault(); nudge(e.key === 'PageUp' ? 10000 : -10000);
      } else if (e.target !== range && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        e.preventDefault();
        nudge((e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 10000 : 1000));
      }
    });

    // tinggi viewport nyata untuk browser lama + reflow
    const fit = () => {
      document.documentElement.style.setProperty('--app-h', root.innerHeight + 'px');
      if (G.screen === 'play' && G.market) renderTag();
    };
    root.addEventListener('resize', fit);
    root.addEventListener('orientationchange', fit);
    fit();
    // cegah gesture yang mengganggu (pull-to-refresh / scroll) di luar kontrol
    document.addEventListener('touchmove', (e) => {
      if (e.touches.length > 1) return; // pinch-zoom tetap boleh
      if (!e.target.closest('input[type=range], textarea, .scroll')) e.preventDefault();
    }, { passive: false });
  }

  async function init() {
    G.challenge = parseQuery();
    const d = store.read();
    G.diff = G.challenge ? G.challenge.diff : E.diffKey(d.diff);
    bind();
    setSound(!!d.sound);
    renderStart();
    setInterval(tickClock, 1000);
    await API.status();
    if (G.duelId) await loadDuel();
    if (G.screen === 'start') renderStart(); else renderNet();
  }

  TD.app = { G, todayCode, codeLabel, challengeUrl, shareText, officialOf, currentStreak, renderStart };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
