/* Tawar Dong — state machine, render DOM, input, storage, URL */
(function (root) {
  'use strict';
  const TD = root.TawarDong;
  const E = TD.engine, ART = TD.art, SND = TD.audio, SH = TD.share;
  const CFG = TD.config || {};
  const $ = (s) => document.querySelector(s);
  const rp = E.rp;
  const reduced = () => root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

  // ---------- storage ----------
  const KEY = 'tawardong:v1';
  const store = {
    read() { try { return JSON.parse(root.localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } },
    write(d) { try { root.localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* tanpa simpan */ } }
  };

  // ---------- skor resmi (percobaan pertama per pasar) ----------
  const MAX_RESULTS = 60;
  function officialOf(code, d) {
    d = d || store.read();
    const r = d.results && d.results[code];
    if (r) return r;
    if (d.daily && d.daily[code] != null) return { pct: d.daily[code], legacy: true }; // data V1
    return null;
  }
  function saveOfficial(sum) {
    const d = store.read();
    d.results = d.results || {};
    if (d.results[sum.code]) return;
    d.results[sum.code] = Object.assign({}, sum, { at: Date.now() });
    const keys = Object.keys(d.results).sort((a, b) => d.results[a].at - d.results[b].at);
    while (keys.length > MAX_RESULTS) delete d.results[keys.shift()];
    if (E.isDaily(sum.code)) { d.daily = d.daily || {}; d.daily[sum.code] = sum.pct; }
    d.best = (!d.best || sum.pct > d.best.pct) ? { pct: sum.pct, code: sum.code } : d.best;
    store.write(d);
  }
  function dailyCodes(d) {
    d = d || store.read();
    const set = new Set(Object.keys(d.daily || {}));
    Object.keys(d.results || {}).forEach((k) => { if (E.isDaily(k)) set.add(k); });
    return [...set];
  }
  function currentStreak() { return E.streak(dailyCodes()); }
  function untilMidnight() {
    const now = new Date(); const m = new Date(now); m.setHours(24, 0, 0, 0);
    const t = Math.max(0, Math.floor((m - now) / 1000));
    return `${pad(Math.floor(t / 3600))}.${pad(Math.floor((t % 3600) / 60))}.${pad(t % 60)}`;
  }

  // ---------- kode pasar ----------
  const pad = (n) => String(n).padStart(2, '0');
  function todayCode() { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`; }
  function freeCode() {
    const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = 'B';
    const buf = new Uint32Array(5);
    (root.crypto && root.crypto.getRandomValues) ? root.crypto.getRandomValues(buf) : buf.forEach((_, i) => { buf[i] = Math.random() * 1e9; });
    for (let i = 0; i < 5; i++) s += A[buf[i] % A.length];
    return s;
  }
  function codeLabel(code) {
    if (E.isDaily(code)) return `Pasar ${+code.slice(6)} ${BULAN[+code.slice(4, 6) - 1]} ${code.slice(0, 4)}`;
    return `Pasar bebas #${code.slice(1)}`;
  }
  function baseUrl() { return root.location.href.split('?')[0].split('#')[0]; }
  function challengeUrl(code, pct) { return `${baseUrl()}?p=${code}&t=${pct}`; }

  // ---------- state ----------
  const G = {
    screen: 'start', code: null, market: null, i: 0, states: [], phase: 'idle',
    challenge: null, summary: null, official: null, practice: false, mood: 'netral', crossed: [], day: null
  };

  function parseChallenge() {
    const q = new URLSearchParams(root.location.search);
    const p = (q.get('p') || '').toUpperCase(); const t = q.get('t');
    if (!E.validCode(p)) return null;
    const n = Number(t);
    if (t === null || !/^\d{1,3}$/.test(t) || n < 0 || n > 100) return null;
    return { code: p, pct: n };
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

  // ---------- START ----------
  function renderStart() {
    const d = store.read();
    const today = todayCode();
    const ch = G.challenge;
    const banner = $('#challenge');
    if (ch) {
      banner.hidden = false;
      banner.textContent = `Temen lo hemat ${ch.pct}% di ${codeLabel(ch.code).replace(/^P/, "p")}. Kalahin.`;
      $('#btn-daily').textContent = 'Terima tantangan';
      $('#btn-free').textContent = 'Pasar hari ini';
    } else {
      banner.hidden = true;
      $('#btn-daily').textContent = 'Masuk pasar hari ini';
      $('#btn-free').textContent = 'Main bebas';
    }
    const offToday = officialOf(today, d);
    if (!ch && offToday) $('#btn-daily').textContent = 'Lihat struk hari ini';
    if (ch && officialOf(ch.code, d)) $('#btn-daily').textContent = 'Lihat hasil lo vs temen';
    const bits = [];
    if (offToday) bits.push(`Pasar hari ini: hemat ${offToday.pct}%`);
    if (d.best) bits.push(`Rekor lo: ${d.best.pct}%`);
    $('#records').textContent = bits.join('. ') + (bits.length ? '.' : 'Belum ada rekor. Pasar menunggu.');
    G.day = today;
    renderClock();
    const sp = $('#sponsor');
    if (CFG.SPONSOR && CFG.SPONSOR.name) { sp.hidden = false; sp.textContent = `Pasar hari ini disponsori ${CFG.SPONSOR.name}`; } else sp.hidden = true;
    const s = E.SELLERS[E.hash32(today) % E.SELLERS.length];
    $('#start-face').innerHTML = ART.face(s, 'senyum');
    go('start');
  }

  // ---------- PLAY ----------
  function startMarket(code) {
    G.code = code; G.market = E.makeMarket(code); G.i = 0; G.states = []; G.summary = null;
    G.official = officialOf(code);
    G.practice = !!(G.official && G.official.rows); // data V1 tanpa baris boleh dimainkan resmi sekali lagi
    $('#hud-mode').hidden = !G.practice;
    SND.play.tap();
    go('play');
    startLapak();
  }

  function startLapak() {
    const l = G.market[G.i];
    const r = E.startLapak(l);
    G.states[G.i] = r.state; G.phase = 'idle'; G.crossed = []; G.mood = null;
    $('#hud-lapak').textContent = `Lapak ${G.i + 1}/3`;
    $('#seller-name').textContent = l.seller.name;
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
    counter: 'netral', stuck: 'sedih', insult: 'marah', lower: 'curiga', repeat: 'curiga', deal: 'senang',
    overpaid: 'kaget', kicked: 'marah', cbDeal: 'senang', cbFloor: 'kaget', cbCounter: 'sedih', left: 'cuek'
  };

  function act(kind) {
    if (G.screen !== 'play' || G.phase !== 'idle') return;
    const l = G.market[G.i], st = G.states[G.i];
    if (st.outcome) return;
    if (kind === 'walk' && !st.offers.length) return;
    G.phase = 'reacting';
    const res = kind === 'walk' ? E.walkAway(l, st) : E.resolveOffer(l, st, +$('#offer').value);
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
      if (res.kind === 'insult' || res.kind === 'kicked') { shake(); SND.play.huff(p); }
      else if (res.kind === 'lower' || res.kind === 'repeat' || res.kind === 'overpaid' || res.kind === 'cbFloor') SND.play.huh(p);
      else if (res.kind !== 'deal' && res.kind !== 'cbDeal') SND.play.hmm(p);
      if (res.state.outcome) endLapak(res.state);
      else { G.phase = 'idle'; renderOffer(); }
    }, 380);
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
    $('#reveal').textContent = E.revealLine(row);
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
    const sum = E.summarize(G.market, G.states);
    if (!G.practice) saveOfficial(sum);
    renderResult(sum, G.practice);
  }

  // Struk resmi yang sudah tersimpan, tanpa main ulang (D3.3).
  function showOfficial(code) {
    const off = officialOf(code);
    if (!off || off.legacy || !off.rows) { startMarket(code); return; }
    G.code = code; G.market = E.makeMarket(code); G.official = off; G.practice = false;
    renderResult(off, false);
  }

  function renderResult(sum, practice) {
    G.summary = sum;
    if (!practice) G.official = officialOf(sum.code) || sum;
    const off = G.official;

    $('#r-label').textContent = codeLabel(sum.code);
    $('#r-rows').innerHTML = sum.rows.map((r) => {
      const st = r.paid != null ? rp(r.paid).slice(2) : (r.outcome === 'kicked' ? 'DIUSIR' : 'DITINGGAL');
      const modal = r.floor != null ? `, modal ${rp(r.floor).slice(2)}` : '';
      return `<li><span>${r.name}</span><span>${rp(r.p0).slice(2)}</span><span class="who">${r.seller}${modal}</span><span class="${r.paid == null ? 'fail' : ''}">${st}</span></li>`;
    }).join('');
    $('#r-total').textContent = rp(sum.totalP0).slice(2);
    $('#r-paid').textContent = rp(sum.paid).slice(2);
    $('#r-saved').textContent = rp(sum.saved).slice(2);
    $('#r-pct').textContent = sum.pct + '%';
    $('#r-title').textContent = sum.title;
    $('#r-blurb').textContent = sum.blurb;
    $('#r-mode').hidden = !practice;
    $('#r-mode').textContent = practice ? `Latihan, nggak dihitung. Skor resmi: ${off.pct}%.` : '';
    const ch = G.challenge && G.challenge.code === sum.code ? G.challenge : null;
    const vs = $('#r-vs');
    if (ch) {
      const my = off.pct;
      vs.hidden = false;
      vs.textContent = my > ch.pct ? `Lo ${my}%, temen lo ${ch.pct}%. Lo menang. Kirim balik.`
        : my === ch.pct ? `Seri, ${my}% lawan ${ch.pct}%.`
          : `Lo ${my}%, temen lo ${ch.pct}%. Kalah ${ch.pct - my} poin.`;
    } else vs.hidden = true;
    $('#btn-retry').textContent = 'Latihan lagi';
    $('#btn-share').textContent = practice ? 'Bagikan struk resmi' : 'Bagikan struk';
    const sup = $('#support');
    if (CFG.SUPPORT_URL && /^https:\/\//.test(CFG.SUPPORT_URL)) { sup.hidden = false; sup.href = CFG.SUPPORT_URL; sup.textContent = CFG.SUPPORT_LABEL || 'Dukung pembuatnya'; }
    else sup.hidden = true;
    go('result');
    renderClock();
    $('#live').textContent = `Struk: hemat ${sum.pct} persen. Gelar ${sum.title}.`;
    setTimeout(() => $('#btn-share').focus({ preventScroll: true }), 60);
  }

  // Teks share selalu memakai skor resmi (D3.4) dan tanpa harga (D4).
  function shareSummary() { const o = G.official; return o && o.rows ? o : G.summary; }
  function shareText() {
    const s = shareSummary();
    const st = E.isDaily(s.code) ? currentStreak() : 0;
    return E.shareLines(s, { label: codeLabel(s.code), streak: st, url: challengeUrl(s.code, s.pct) });
  }

  // Hitung mundur + streak (D5). Hanya diperbarui saat layar mulai atau struk harian tampil.
  function renderClock() {
    const st = currentStreak();
    const txt = `Pasar baru buka ${untilMidnight()} lagi.` + (st >= 1 ? ` Streak lo ${st} hari.` : '');
    $('#next-market').textContent = txt;
    const showR = G.screen === 'result' && G.summary && E.isDaily(G.summary.code) && !G.practice;
    $('#r-next').hidden = !showR;
    if (showR) $('#r-next').textContent = txt;
  }
  function tickClock() {
    if (G.screen !== 'start' && G.screen !== 'result') return;
    if (G.screen === 'start' && G.day && G.day !== todayCode()) { renderStart(); return; }
    renderClock();
  }

  let toastT;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    $('#live').textContent = msg;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }

  async function doChallenge() {
    const text = shareText();
    const ok = await SH.copyText(text);
    if (ok) toast('Link tantangan tersalin. Tempel di chat.');
    else { $('#manual-text').value = text; $('#manual').hidden = false; $('#manual-text').select(); }
  }
  async function doShare() {
    const btn = $('#btn-share'); btn.disabled = true;
    try {
      const s = shareSummary();
      const r = await SH.sharePng(s, { label: codeLabel(s.code), short: challengeUrl(s.code, s.pct).replace(/^https?:\/\//, '') }, shareText());
      if (r === 'downloaded') toast('Struk tersimpan sebagai PNG.');
      else if (r === 'shared') toast('Struk terkirim.');
    } catch (e) { toast('Struk gagal dibuat. Coba lagi.'); }
    btn.disabled = false;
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

  function bind() {
    $('#btn-daily').addEventListener('click', () => {
      const code = G.challenge ? G.challenge.code : todayCode();
      if (officialOf(code)) showOfficial(code); else startMarket(code);
    });
    $('#btn-free').addEventListener('click', () => startMarket(G.challenge ? todayCode() : freeCode()));
    $('#btn-tawar').addEventListener('click', () => act('offer'));
    $('#btn-pergi').addEventListener('click', () => act('walk'));
    $('#btn-next').addEventListener('click', next);
    $('#btn-share').addEventListener('click', doShare);
    $('#btn-challenge').addEventListener('click', doChallenge);
    $('#btn-again').addEventListener('click', () => { G.challenge = null; startMarket(freeCode()); });
    $('#btn-retry').addEventListener('click', () => startMarket(G.summary.code));
    $('#btn-home').addEventListener('click', () => renderStart());
    $('#manual-close').addEventListener('click', () => { $('#manual').hidden = true; });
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
      if (!e.target.closest('input[type=range], textarea')) e.preventDefault();
    }, { passive: false });
  }

  function init() {
    G.challenge = parseChallenge();
    bind();
    const d = store.read();
    if (d.sound) setSound(true); else setSound(false);
    // suara hanya boleh membuat AudioContext setelah gesture: set() di atas memanggil ctx() hanya bila on.
    renderStart();
    setInterval(tickClock, 1000);
  }

  TD.app = { G, todayCode, codeLabel, challengeUrl, shareText, officialOf, currentStreak };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(window);
