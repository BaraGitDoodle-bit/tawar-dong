/* Tawar Dong — efek suara sintetis WebAudio. AudioContext dibuat hanya setelah gesture. */
(function (root) {
  'use strict';
  const S = { on: false, ctx: null, lastTick: 0 };

  function ctx() {
    if (!S.on) return null;
    if (!S.ctx) {
      const C = root.AudioContext || root.webkitAudioContext;
      if (!C) return null;
      try { S.ctx = new C(); } catch (e) { return null; }
    }
    if (S.ctx.state === 'suspended') S.ctx.resume().catch(() => {});
    return S.ctx;
  }

  function tone(f, dur, type, vol, delay, f2) {
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, freq, vol, delay) {
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.2;
    const g = c.createGain(); g.gain.value = vol || 0.2;
    src.connect(bp).connect(g).connect(c.destination);
    src.start(t);
  }

  const play = {
    tick() {
      const now = performance.now();
      if (now - S.lastTick < 40) return; S.lastTick = now;
      tone(1400, 0.03, 'square', 0.025);
    },
    tap() { tone(520, 0.07, 'triangle', 0.08); },
    hmm(p) { p = p || 1; tone(180 * p, 0.22, 'triangle', 0.09, 0, 150 * p); tone(270 * p, 0.2, 'sine', 0.04); },
    huff(p) { p = p || 1; noise(0.28, 700 * p, 0.35); tone(120 * p, 0.25, 'sawtooth', 0.04, 0, 80 * p); },
    huh(p) { p = p || 1; tone(220 * p, 0.18, 'triangle', 0.09, 0, 420 * p); },
    deal() { tone(1318, 0.09, 'square', 0.05); tone(1760, 0.35, 'sine', 0.1, 0.07); noise(0.12, 5000, 0.12, 0.02); tone(2637, 0.25, 'sine', 0.04, 0.12); },
    door() { noise(0.18, 300, 0.5); tone(90, 0.2, 'sine', 0.12, 0.02, 60); },
    stamp() { noise(0.1, 220, 0.6); tone(70, 0.12, 'sine', 0.15); }
  };

  root.TawarDong = root.TawarDong || {};
  root.TawarDong.audio = {
    set(on) { S.on = !!on; }, // context dibuat lazy saat efek pertama diputar (selalu dari gesture)
    get on() { return S.on; },
    get hasContext() { return !!S.ctx; },
    play
  };
})(window);
