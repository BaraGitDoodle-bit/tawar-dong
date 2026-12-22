/* Tawar Dong — struk PNG + bagikan + salin */
(function (root) {
  'use strict';
  const E = root.TawarDong.engine;
  const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  function drawReceipt(sum, meta) {
    const W = 720, PAD = 56;
    const lines = 22;
    const H = 1180;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    const mono = 'ui-monospace, "SFMono-Regular", Menlo, Consolas, "Liberation Mono", monospace';

    // latar terpal
    g.fillStyle = '#1B4BB0'; g.fillRect(0, 0, W, H);
    // kertas struk dengan tepi bergerigi
    const top = 40, bot = H - 40, L = 40, R = W - 40;
    g.fillStyle = '#FBFBF6';
    g.beginPath();
    g.moveTo(L, top);
    for (let x = L; x <= R; x += 20) g.lineTo(x + 10, top + (((x - L) / 20) % 2 ? 0 : 10));
    g.lineTo(R, bot);
    for (let x = R; x >= L; x -= 20) g.lineTo(x - 10, bot - (((R - x) / 20) % 2 ? 0 : 10));
    g.closePath(); g.fill();

    g.fillStyle = '#000';
    let y = top + 90;
    g.textAlign = 'center';
    g.font = '64px "Permanent Marker", cursive';
    g.fillText('Tawar Dong', W / 2, y);
    y += 42;
    g.font = `24px ${mono}`;
    g.fillText(meta.label, W / 2, y);
    y += 30;
    g.fillText('-'.repeat(38), W / 2, y);

    const row = (a, b, bold) => {
      y += 36;
      g.font = `${bold ? 'bold ' : ''}26px ${mono}`;
      g.textAlign = 'left'; g.fillText(a, PAD + 10, y);
      g.textAlign = 'right'; g.fillText(b, W - PAD - 10, y);
    };
    sum.rows.forEach((r) => {
      row(r.name, num(r.p0));
      const status = r.paid != null ? num(r.paid) : (r.outcome === 'kicked' ? 'DIUSIR' : 'DITINGGAL');
      g.fillStyle = '#555';
      row('  ' + r.seller, status, true);
      g.fillStyle = '#000';
      y += 8;
    });
    y += 10; g.textAlign = 'center'; g.font = `24px ${mono}`; g.fillText('-'.repeat(38), W / 2, y);
    row('Harga buka', num(sum.totalP0));
    row('Dibayar', num(sum.paid));
    row('Hemat', num(sum.saved), true);

    y += 96;
    g.textAlign = 'center';
    g.font = '120px "Permanent Marker", cursive';
    g.fillStyle = '#D8241A';
    g.fillText(sum.pct + '%', W / 2, y);
    g.fillStyle = '#000';
    y += 40;
    g.font = `24px ${mono}`;
    g.fillText('hemat dari harga buka', W / 2, y);
    y += 30;
    g.fillText('-'.repeat(38), W / 2, y);
    y += 52;
    g.font = '44px "Permanent Marker", cursive';
    g.fillText(sum.title, W / 2, y);
    y += 40;
    g.font = `24px ${mono}`;
    wrap(g, sum.blurb, W / 2, y, W - PAD * 2 - 20, 30).forEach((ln, i) => g.fillText(ln, W / 2, y + i * 30));
    y += 80;

    // barcode prosedural dari kode pasar
    const BR = E.rng('bar|' + sum.code + '|' + sum.pct);
    let bx = PAD + 60; const bw = W - PAD * 2 - 120;
    while (bx < PAD + 60 + bw) {
      const w = 2 + Math.floor(BR() * 5);
      if (BR() > 0.35) g.fillRect(bx, y, w, 70);
      bx += w + 2;
    }
    y += 104;
    g.font = `22px ${mono}`;
    g.fillText('Kalahin di pasar yang sama:', W / 2, y);
    y += 30;
    const maxW = W - PAD * 2;
    if (g.measureText(meta.short).width <= maxW) g.fillText(meta.short, W / 2, y);
    else { const k = meta.short.indexOf('?'); g.fillText(meta.short.slice(0, k), W / 2, y); g.fillText(meta.short.slice(k), W / 2, y + 28); }
    void lines;
    return c;
  }

  function wrap(g, text, x, y, max) {
    const words = text.split(' '); const out = []; let cur = '';
    words.forEach((w) => {
      const t = cur ? cur + ' ' + w : w;
      if (g.measureText(t).width > max && cur) { out.push(cur); cur = w; } else cur = t;
    });
    if (cur) out.push(cur);
    return out;
  }

  function toBlob(canvas) {
    return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
  }

  async function sharePng(sum, meta, text) {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) { /* lanjut */ } }
    const canvas = drawReceipt(sum, meta);
    const blob = await toBlob(canvas);
    const fname = `struk-tawar-dong-${sum.code}.png`;
    const file = (typeof File === 'function') ? new File([blob], fname, { type: 'image/png' }) : null;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Struk Tawar Dong', text });
        return 'shared';
      } catch (e) {
        if (e && e.name === 'AbortError') return 'cancelled';
      }
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fname; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return 'downloaded';
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && root.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* fallback */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy'); ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  root.TawarDong.share = { drawReceipt, sharePng, copyText };
})(window);
