/* Tawar Dong — engine murni (tanpa DOM). Deterministik per kode pasar. */
(function (root) {
  'use strict';

  // ---------- PRNG ----------
  function hash32(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const rng = (s) => mulberry32(hash32(String(s)));
  const r1000 = (x) => Math.round(x / 1000) * 1000;
  const r5000 = (x) => Math.round(x / 5000) * 5000;
  const rp = (n) => 'Rp' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  // ---------- Data ----------
  const SELLERS = [
    { id: 'sum', name: 'Bu Sum', hat: 'kerudung', skin: '#C98B5E', cloth: '#2E8C6A', cloth2: '#7FC8A9',
      patience: 6, floor: [0.48, 0.58], insultK: 0.55, stub: 0.6, callback: 0.35, pitch: 1.15,
      maxDrop: 0.1, trait: 'sabar',
      strategy: 'Sabar banget, turun pelan tapi rutin tiap ditawar.',
      persona: 'Ibu-ibu Jawa umur 50-an, halus dan sabar. Manggil pembeli "Nak" atau "Kak". Sesekali pakai "monggo", "nggih", "lho", atau doa pendek. Nggak pernah kasar; kalau tersinggung, nyindir pelan sambil senyum.' },
    { id: 'dodi', name: 'Mas Dodi', hat: 'topi', skin: '#B97A4E', cloth: '#E6E1D3', cloth2: '#E5573F',
      patience: 4, floor: [0.36, 0.46], insultK: 0.8, stub: 0.55, callback: 0.15, pitch: 0.95,
      maxDrop: 0.12, trait: 'gengsian',
      strategy: 'Gampang tersinggung, turunnya dikit-dikit, jarang manggil balik.',
      persona: 'Cowok umur 25-an, gengsian, yakin barangnya "original" dan premium. Ngomong santai Jakarta pakai "gue" untuk dirinya dan "Kak" ke pembeli, sesekali selip kata Inggris (literally, worth it, quality). Cepat tersinggung kalau barangnya diremehkan.' },
    { id: 'darto', name: 'Pak Darto', hat: 'kopiah', skin: '#A86A43', cloth: '#5B6B8C', cloth2: '#000',
      patience: 5, floor: [0.42, 0.52], insultK: 0.6, stub: 0.7, callback: 0.25, pitch: 0.75,
      dealBias: 0.2, trait: 'irit bicara',
      strategy: 'Pelit turun, tapi langsung deal begitu tawaran masuk akal.',
      persona: 'Bapak tua penjual yang irit bicara. Jawab sangat pendek, satu sampai lima kata, datar dan kering. Lucunya dari singkatnya, bukan dari lelucon. Nggak pernah pakai tanda seru.' },
    { id: 'rini', name: 'Mbak Rini', hat: 'rambut', skin: '#D9A074', cloth: '#E07AA0', cloth2: '#3A2418',
      patience: 3, floor: [0.30, 0.40], insultK: 0.7, stub: 0.45, callback: 0.85, pitch: 1.3,
      trait: 'drama',
      strategy: 'Sabarnya tipis, tapi kalau ditinggal pergi hampir pasti manggil balik.',
      persona: 'Mbak-mbak penjual yang dramatis kayak sinetron. Lebay, cerita hidup sedih yang absurd (kucing, cicilan, mantan), gampang "nangis" tapi juga gampang luluh. Pakai "aduh", "ya ampun", "Kak".' },
    { id: 'udin', name: 'Bang Udin', hat: 'bandana', skin: '#9E6440', cloth: '#F0C23B', cloth2: '#C7362B',
      patience: 5, floor: [0.42, 0.52], insultK: 0.65, stub: 0.82, stubFirst: 0.35, priceMul: 1.15, callback: 0.2, pitch: 0.9,
      trait: 'jago jualan',
      strategy: 'Harga bukanya dimahalin, potongan pertama gede, habis itu keras kepala.',
      persona: 'Abang Betawi yang jago jualan dan ngerayu. Manggil pembeli "Bos", nyebut dirinya "aye", sesekali "ente". Banyak janji manis dan promo ngarang (bonus senyum, garansi seumur hidup), percaya diri dan riang.' },
    { id: 'wati', name: 'Bu Wati', hat: 'caping', skin: '#C08257', cloth: '#8B5FBF', cloth2: '#E8C46A',
      patience: 4, floor: [0.34, 0.44], insultK: 0.75, stub: 0.5, callback: 0.5, pitch: 1.05,
      insultCost: 3, warmth: 0.25, trait: 'baperan',
      strategy: 'Dihina langsung baper (kesabaran -3), tapi cepat luluh kalau tawaran naik banyak.',
      persona: 'Ibu Sunda yang baperan dan suka curhat dagangannya belum laku. Pakai "atuh", "euy", "teh" atau "a" sesekali, nada memelas. Gampang tersentuh kalau pembeli baik.' }
  ];

  const ITEMS = [
    { id: 'kaos', name: 'Kaos gambar macan', price: [95000, 160000] },
    { id: 'sandal', name: 'Sandal jepit tebal', price: [30000, 55000] },
    { id: 'panci', name: 'Panci tiga liter', price: [120000, 220000] },
    { id: 'payung', name: 'Payung lipat', price: [60000, 110000] },
    { id: 'topi', name: 'Topi rimba', price: [50000, 90000] },
    { id: 'tas', name: 'Tas selempang', price: [150000, 260000] },
    { id: 'kipas', name: 'Kipas bambu', price: [20000, 40000] },
    { id: 'wajan', name: 'Wajan anti lengket', price: [90000, 170000] },
    { id: 'sarung', name: 'Sarung kotak-kotak', price: [110000, 190000] },
    { id: 'kacamata', name: 'Kacamata hitam', price: [60000, 125000] }
  ];

  // ---------- Kalimat ----------
  // {harga} = harga minta, {tawar} = tawaran pemain, {last} = tawaran sebelumnya, {barang} = nama barang
  const LINES = {
    open: [
      '{barang} ini {harga}, Kak. Barang bagus.',
      'Mampir, Kak! {barang}, {harga} aja.'
    ],
    counter: [
      '{tawar}? Belum bisa, Kak. {harga} deh.',
      'Waduh, modalnya aja nggak nutup. {harga}, gimana?',
      'Naikin dikit lah, Kak. {harga}.',
      'Saya turunin, tapi jangan bilang lapak sebelah. {harga}.',
      'Hmm... {harga}. Itu udah saya potong.',
      '{tawar} itu harga zaman Belanda, Kak. Sekarang {harga}.'
    ],
    stuck: [
      '{harga} udah mentok, Kak. Saya cuma dapet capeknya.',
      'Di bawah {harga} saya pulang jalan kaki. Final.',
      'Mentok di {harga}. Sumpah demi timbangan ini.'
    ],
    insult: [
      '{tawar}?! Kak, ini {barang}, bukan bungkus gorengan.',
      'Segitu mah dapetnya fotonya doang, Kak.',
      'Saya pura-pura nggak denger ya.',
      'Itu nawar apa ngajak berantem?'
    ],
    lower: [
      'Lho, kok turun? Tadi {last}, sekarang {tawar}?',
      'Kak, nawar tuh naik. Bukan mundur kayak parkiran.',
      'Ini tawar-menawar apa main ular tangga, Kak?'
    ],
    repeat: [
      '{tawar} lagi? Kakak kaset rusak ya.',
      'Iya, saya denger kok. Tetep nggak bisa.',
      'Diulang sampe lebaran juga jawabannya sama, Kak.'
    ],
    deal: [
      'Yaudah, {tawar}. Ambil, ambil. Laris manis!',
      'Deal! Kakak jago juga ya.',
      'Oke {tawar}. Jangan bilang-bilang lapak sebelah.',
      'Bungkus! Kresek merah apa hitam, Kak?'
    ],
    overpaid: [
      'Lho, saya minta {harga}, Kakak kasih {tawar}. Ya udah, rezeki.',
      'Wah, lebih mahal dari harga saya. Kakak orang baik.'
    ],
    warn: [
      'Sekali lagi gitu, lapak saya tutup.',
      'Kak, sabar saya tinggal secuil.',
      'Awas ya. Ini peringatan terakhir.'
    ],
    kicked: [
      'Udah, Kak. Cari di lapak lain aja. Saya capek.',
      'Lapak tutup! Khusus buat Kakak.',
      'Pergi, Kak. Saya doain dapet yang lebih murah. Nggak bakal.'
    ],
    cbDeal: [
      'Eh eh, Kak! Sini, sini. Yaudah {tawar}, ambil!',
      'Kak! Balik! Oke {tawar}, deal.'
    ],
    cbFloor: [
      'Kak! Jangan pergi dulu. {harga}, udah paling mentok.',
      'Eh, Kak, Kak... {harga} deh. Asal Kakak senyum.'
    ],
    cbCounter: [
      'Kak... {harga} deh. Terakhir.',
      'Yaelah, ngambek. {harga}, gimana?'
    ],
    left: [
      'Silakan, Kak. Saya juga nggak maksa.',
      'Oke. Hati-hati di jalan, Kak.'
    ]
  };

  const SELLER_LINES = {
    sum: {
      open: ['{barang} ini {harga}, Nak. Ibu sendiri yang milih barangnya.', 'Monggo, Kak. {barang}, {harga} saja.'],
      counter: ['Wah, belum bisa, Nak. {harga} nggih?', 'Ibu turunin dikit ya. {harga}.', 'Pelan-pelan, Nak. {harga} dulu.'],
      stuck: ['{harga} itu sudah mepet sekali, Nak. Ibu nggak bohong.'],
      insult: ['Astaghfirullah, {tawar}. Ibu doain Kakak sabar ya.', 'Nak, Ibu juga punya cicilan lho.'],
      lower: ['Lho, kok malah turun, Nak? Tadi {last}.'],
      deal: ['Nggih, {tawar}. Semoga berkah, Nak.', 'Monggo dibawa. Laris, laris.'],
      kicked: ['Ibu sudah sabar dari tadi, Nak. Sekarang Ibu tutup dulu ya.'],
      left: ['Monggo, Nak. Hati-hati di jalan.']
    },
    dodi: {
      open: ['{harga}. Ini original, Kak, bukan barang pasaran.', '{barang} quality, Kak. {harga}, worth it.'],
      counter: ['{tawar}? Literally nggak masuk, Kak. {harga}.', 'Gue turunin dikit aja. {harga}, nggak lebih.', 'Ini bukan KW, Kak. {harga}.'],
      stuck: ['{harga}. Gue nggak jual murah, sorry.'],
      insult: ['{tawar}? Kak, gue jualan, bukan bagi-bagi sembako.', 'Barang gue punya harga diri, Kak.'],
      lower: ['Kok turun? Kakak lagi ngetes gue?'],
      deal: ['Oke {tawar}. Kakak ngerti barang bagus.', 'Deal. Jangan dijual lagi ya, ini limited.'],
      kicked: ['Silakan cari yang lebih murah. Nggak bakal ada yang se-quality ini.'],
      left: ['Ya udah. Rugi di Kakak, bukan di gue.']
    },
    darto: {
      open: ['{harga}.', '{barang}. {harga}.'],
      counter: ['{harga}.', 'Hmm. {harga}.', 'Nggak. {harga}.'],
      stuck: ['{harga}. Udah.'],
      insult: ['...', 'Hah.', 'Pulang aja.'],
      lower: ['Turun? Aneh.'],
      repeat: ['Sama. Nggak.'],
      deal: ['Ya.', 'Ambil.'],
      warn: ['Sekali lagi.'],
      kicked: ['Tutup.'],
      left: ['Ya.']
    },
    rini: {
      open: ['Aduh Kak, {barang} ini tinggal satu. {harga} aja, itu udah hampir rugi.'],
      counter: ['Ya ampun Kak... {harga} deh, demi cicilan kucing saya.', 'Kak, saya kasih {harga}. Jangan bilang mantan saya.'],
      stuck: ['{harga}, Kak. Lebih dari itu saya nangis di pojok pasar.'],
      insult: ['Ya ampun, {tawar}... saya mau nangis, Kak.', 'Kak, saya punya anak tiga. Kucing semua, tapi tetep anak.'],
      deal: ['Oke, {tawar}! Aduh, saya terharu. Bungkus!'],
      kicked: ['Pergi! Eh, maksudnya, silakan lihat-lihat yang lain...'],
      cbCounter: ['Kak! Kak! Jangan tinggalin saya kayak mantan... {harga} deh!'],
      cbFloor: ['Kakak tega banget... yaudah, {harga}. Terakhir, beneran.']
    },
    udin: {
      open: ['Bos! {barang} {harga}. Ambil dua, aye kasih senyum.', 'Mari, Bos! {barang}, {harga}, garansi seumur hidup.'],
      counter: ['Bos, {harga}. Harga temen.', '{tawar}? Bos bercanda. {harga}, harga sahabat.', 'Buat Bos, {harga}. Biasanya aye nggak kasih segini.'],
      stuck: ['{harga}, Bos. Itu udah harga keluarga.'],
      insult: ['Waduh Bos, ente mau beli apa mau ngerampok?'],
      deal: ['Sip, {tawar}! Bos emang paling jago.', 'Deal, Bos! Besok mampir lagi ye.'],
      kicked: ['Bos, hari ini kita nggak jodoh. Besok lagi ye.'],
      left: ['Ya udah, Bos. Pintu aye selalu kebuka.']
    },
    wati: {
      open: ['{harga}, Kak. Belum laku dari pagi, jangan sadis-sadis atuh.'],
      counter: ['Aduh, {harga} atuh, Kak. Buat penglaris.', 'Ibu turunin, {harga}. Ibu belum makan siang euy.'],
      stuck: ['{harga} mah udah mentok, Kak. Kasihan Ibu atuh.'],
      insult: ['Ibu sedih lho, Kak, ditawar {tawar}.', 'Kok tega, Kak...'],
      deal: ['Alhamdulillah, {tawar}. Penglaris euy, makasih Kak.'],
      kicked: ['Ibu mah udah, Kak. Hati Ibu udah nggak kuat.'],
      cbCounter: ['Kak, jangan ngambek... {harga} deh, buat penglaris.']
    }
  };

  // Kalimat tambahan khusus Sadis: pedagang menaikkan harga setelah dihina.
  LINES.insultUp = [
    '{tawar}? Gara-gara Kakak, harganya naik jadi {harga}.',
    'Ditawar segitu, saya malah naikin. {harga}.'
  ];

  // Paket dialog dari server (AI). Diisi klien lewat setPack(); tidak pernah memengaruhi hasil tawar.
  const PACKS = {};
  function setPack(id, pack) { if (pack && typeof pack === 'object') PACKS[id] = pack; }
  function clearPacks() { Object.keys(PACKS).forEach((k) => delete PACKS[k]); }

  function pickLine(kind, seller, R) {
    const ai = PACKS[seller.id] && PACKS[seller.id][kind];
    if (ai && ai.length && R() < 0.75) return ai[Math.floor(R() * ai.length)];
    const own = SELLER_LINES[seller.id] && SELLER_LINES[seller.id][kind];
    const pool = own && (own.length > 1 || R() < 0.7) ? own : LINES[kind];
    return pool[Math.floor(R() * pool.length)];
  }
  function fill(tpl, v) {
    return tpl.replace(/\{(\w+)\}/g, (_, k) => (k === 'barang' ? v.barang : (v[k] != null ? rp(v[k]) : '')));
  }

  // ---------- Tingkat kesulitan ----------
  const DIFFS = {
    santai: { label: 'Santai', patience: 1, floor: -0.05, insultMul: 0.85, deal: 0.10, stub: -0.05, callback: 0.15, sly: false,
      blurb: 'Modal longgar, pedagang sabar.' },
    normal: { label: 'Normal', patience: 0, floor: 0, insultMul: 1, deal: 0, stub: 0, callback: 0, sly: false,
      blurb: 'Pasar biasa.' },
    sadis: { label: 'Sadis', patience: -1, floor: 0.06, insultMul: 1.12, deal: -0.08, stub: 0.08, callback: -0.12, sly: true,
      blurb: 'Modal rapat. Dihina, harga naik. Pedagang bisa bohong soal mentok.' }
  };
  const diffKey = (d) => (DIFFS[d] ? d : 'normal');
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  // ---------- Pasar ----------
  function makeMarket(code, diff) {
    const dk = diffKey(diff); const D = DIFFS[dk];
    const R = rng('market|' + code);
    const pick = (arr, n) => {
      const a = arr.slice(); const out = [];
      for (let i = 0; i < n; i++) out.push(a.splice(Math.floor(R() * a.length), 1)[0]);
      return out;
    };
    const items = pick(ITEMS, 3);
    const sellers = pick(SELLERS, 3);
    return items.map((item, idx) => {
      const seller = sellers[idx];
      const p0 = Math.max(10000, r5000((item.price[0] + R() * (item.price[1] - item.price[0])) * (seller.priceMul || 1)));
      const ratio = clamp(seller.floor[0] + R() * (seller.floor[1] - seller.floor[0]) + D.floor, 0.2, 0.85);
      const floor = Math.max(1000, r1000(p0 * ratio));
      return { code, diff: dk, idx, item, seller, p0, floor, insult: r1000(floor * clamp(seller.insultK * D.insultMul, 0.3, 0.92)),
        patienceMax: Math.max(2, seller.patience + D.patience) };
    });
  }

  function startLapak(lapak) {
    const R = rng(lapak.code + '|' + lapak.idx + '|open');
    const st = { ask: lapak.p0, patience: lapak.patienceMax, offers: [], walked: 0, outcome: null, paid: null, overpaid: false };
    const line = fill(pickLine('open', lapak.seller, R), { barang: lapak.item.name, harga: lapak.p0 });
    return { state: st, kind: 'open', line };
  }

  function finishLine(lapak, kind, vars, R, warn) {
    let line = fill(pickLine(kind, lapak.seller, R), Object.assign({ barang: lapak.item.name }, vars));
    if (warn) line += ' ' + fill(pickLine('warn', lapak.seller, R), vars);
    return line;
  }

  function resolveOffer(lapak, st, offer) {
    const O = Math.max(1000, r1000(offer));
    const n = st.offers.length;
    const R = rng(lapak.code + '|' + lapak.idx + '|' + n + '|o');
    const RL = rng(lapak.code + '|' + lapak.idx + '|' + n + '|l');
    const last = n ? st.offers[n - 1] : null;
    const s = Object.assign({}, st, { offers: st.offers.concat(O) });
    const F = lapak.floor;
    const S = lapak.seller; const D = DIFFS[lapak.diff || 'normal'];
    let kind = null;

    if (O >= st.ask) {
      kind = O > st.ask ? 'overpaid' : 'deal';
      s.outcome = 'deal'; s.paid = O; s.overpaid = O > st.ask;
    } else if (last !== null && O < last) {
      kind = 'lower'; s.patience -= 2;
    } else if (last !== null && O === last) {
      kind = 'repeat'; s.patience -= 1;
    } else if (O < lapak.insult) {
      kind = 'insult'; s.patience -= (S.insultCost || 2);
      if (D.sly) { s.ask = Math.min(lapak.p0, r1000(st.ask * 1.05)); if (s.ask > st.ask) kind = 'insultUp'; }
    } else {
      if (O >= F) {
        const r = st.ask > F ? (O - F) / (st.ask - F) : 1;
        // Bu Wati luluh kalau tawaran naik >= 10% harga buka dari tawaran sebelumnya
        const warm = S.warmth && last !== null && O - last >= lapak.p0 * 0.1 ? S.warmth : 0;
        const p = clamp(0.12 + D.deal + (S.dealBias || 0) + warm + 0.7 * Math.pow(r, 1.4), 0, 0.97);
        if (R() < p) { kind = 'deal'; s.outcome = 'deal'; s.paid = O; }
      }
      if (!kind) {
        const stub = clamp((n === 0 && S.stubFirst != null ? S.stubFirst : S.stub) + D.stub, 0.2, 0.92);
        let na = Math.max(F, r1000(O + (st.ask - O) * stub));
        if (S.maxDrop) na = Math.max(na, st.ask - Math.max(1000, r1000(lapak.p0 * S.maxDrop)));
        if (O >= F && na - O <= 2000) {
          kind = 'deal'; s.outcome = 'deal'; s.paid = O;
        } else {
          s.patience -= 1; s.ask = Math.min(st.ask, na);
          kind = s.ask === F ? 'stuck' : 'counter';
          // Sadis: pedagang ngaku mentok padahal masih bisa turun (hanya kata-kata)
          if (D.sly && kind === 'counter' && s.ask - F <= lapak.p0 * 0.12) kind = 'stuck';
        }
      }
    }

    if (!s.outcome && s.patience <= 0) {
      s.patience = 0; s.outcome = 'kicked'; kind = 'kicked';
    }
    const warn = !s.outcome && s.patience === 1;
    const line = finishLine(lapak, kind, { tawar: O, harga: s.ask, last }, RL, warn);
    return { kind, line, state: s, warn };
  }

  function walkAway(lapak, st) {
    const n = st.offers.length;
    const last = n ? st.offers[n - 1] : 0;
    const R = rng(lapak.code + '|' + lapak.idx + '|' + n + '|w' + st.walked);
    const RL = rng(lapak.code + '|' + lapak.idx + '|' + n + '|wl' + st.walked);
    const F = lapak.floor;
    const s = Object.assign({}, st, { walked: st.walked + 1 });
    let kind;
    if (n && last >= F) {
      kind = 'cbDeal'; s.outcome = 'deal'; s.paid = last;
    } else if (n && last >= 0.9 * F) {
      kind = 'cbFloor'; s.ask = F; s.patience = Math.max(1, st.patience - 1);
    } else if (st.walked === 0 && R() < clamp(lapak.seller.callback + DIFFS[lapak.diff || 'normal'].callback, 0, 0.95)) {
      kind = 'cbCounter'; s.ask = Math.max(F, r1000(st.ask - (st.ask - F) * 0.5));
      s.patience = Math.max(1, st.patience - 1);
    } else {
      kind = 'left'; s.outcome = 'left';
    }
    const line = finishLine(lapak, kind, { tawar: last, harga: s.ask }, RL, false);
    return { kind, line, state: s, warn: false };
  }

  // ---------- Skor ----------
  const TITLES = [
    { min: 60, title: 'Legenda Pasar Subuh', blurb: 'Pedagang hafal muka lo. Bukan karena kangen.' },
    { min: 52, title: 'Penawar Berdarah Dingin', blurb: 'Tega, tapi masih dikasih kembalian.' },
    { min: 45, title: 'Raja Tega', blurb: 'Tiga pedagang ngitung ulang modalnya gara-gara lo.' },
    { min: 38, title: 'Pemburu Diskon Akut', blurb: 'Lumayan sadis. Masih bisa lebih.' },
    { min: 30, title: 'Pembeli Lumayan Galak', blurb: 'Pedagang lega lo pergi, tapi masih senyum.' },
    { min: 20, title: 'Pembeli Sopan', blurb: 'Pedagang senang. Dompet lo kurang senang.' },
    { min: 10, title: 'Terlalu Baik untuk Pasar', blurb: 'Lo nawar kayak lagi minta maaf.' },
    { min: -1, title: 'Sultan Tanpa Sadar', blurb: 'Lo bayar hampir harga buka. Pedagang langsung pulang.' }
  ];

  function summarize(market, states) {
    const rows = market.map((l, i) => {
      const st = states[i];
      return { name: l.item.name, seller: l.seller.name, p0: l.p0, paid: st.outcome === 'deal' ? st.paid : null,
        outcome: st.outcome, overpaid: !!st.overpaid, floor: l.floor,
        pl: Math.max(0, st.patience | 0), pm: l.patienceMax, n: (st.offers || []).length,
        last: st.offers && st.offers.length ? st.offers[st.offers.length - 1] : null };
    });
    const totalP0 = rows.reduce((a, r) => a + r.p0, 0);
    const saved = rows.reduce((a, r) => a + (r.paid != null ? r.p0 - r.paid : 0), 0);
    const paid = rows.reduce((a, r) => a + (r.paid != null ? r.paid : 0), 0);
    const pct = Math.max(0, Math.round((100 * saved) / totalP0));
    const fails = rows.filter((r) => r.paid == null).length;
    const overpaid = rows.some((r) => r.overpaid);
    let t;
    if (fails === 3) t = { title: 'Diusir Satu Pasar', blurb: 'Satpam pasar sudah dikasih foto lo.' };
    else if (fails === 2) t = { title: 'Pulang Bawa Kresek Kosong', blurb: 'Dua lapak ngusir lo. Kreseknya juga minta pulang.' };
    else if (overpaid && pct < 25) t = { title: 'Donatur Pasar', blurb: 'Lo bayar lebih dari yang diminta. Ini sedekah, bukan belanja.' };
    else t = TITLES.find((x) => pct >= x.min);
    return { code: market[0].code, rows, totalP0, saved, paid, pct, fails, overpaid, title: t.title, blurb: t.blurb };
  }

  // ---------- Replay (dipakai server untuk validasi skor) ----------
  // moves: [[lapakIdx, 'o', nominal] | [lapakIdx, 'w']]
  function replay(code, diff, moves) {
    if (!validCode(code)) return { ok: false, error: 'bad_code' };
    if (!Array.isArray(moves) || moves.length < 3 || moves.length > 60) return { ok: false, error: 'bad_moves' };
    const market = makeMarket(code, diff);
    const states = market.map((l) => startLapak(l).state);
    let i = 0;
    for (const m of moves) {
      if (!Array.isArray(m) || m[0] !== i || i > 2) return { ok: false, error: 'bad_order' };
      const l = market[i]; const st = states[i];
      let res;
      if (m[1] === 'o') {
        const v = m[2];
        if (!Number.isInteger(v) || v < 1000 || v > l.p0 || v % 1000) return { ok: false, error: 'bad_offer' };
        res = resolveOffer(l, st, v);
      } else if (m[1] === 'w') {
        if (!st.offers.length) return { ok: false, error: 'bad_walk' };
        res = walkAway(l, st);
      } else return { ok: false, error: 'bad_move' };
      states[i] = res.state;
      if (res.state.outcome) i++;
    }
    if (i !== 3) return { ok: false, error: 'unfinished' };
    return { ok: true, market, states, summary: summarize(market, states) };
  }

  // ---------- Bongkar modal ----------
  function revealLine(row) {
    if (row.paid != null) {
      const d = row.paid - row.floor;
      return d <= 0 ? `Modal dia ${rp(row.floor)}. Pas di modal. Pedagang cuma dapet capek.`
        : `Modal dia ${rp(row.floor)}. Lo bayar ${rp(d)} di atas modal.`;
    }
    if (row.last == null) return `Modal dia ${rp(row.floor)}.`;
    const k = row.floor - row.last;
    return k > 0 ? `Modal dia ${rp(row.floor)}. Tawaran terakhir lo ${rp(row.last)}, kurang ${rp(k)}.`
      : `Modal dia ${rp(row.floor)}. Tawaran lo udah cukup, sabarnya yang habis.`;
  }

  // ---------- Teks share tanpa bocoran harga ----------
  function shareLines(sum, opt) {
    const o = opt || {};
    const out = ['Tawar Dong, ' + (o.label || sum.code)];
    sum.rows.forEach((r, i) => {
      const box = '\u25A0'.repeat(r.pl) + '\u25A1'.repeat(Math.max(0, r.pm - r.pl));
      if (r.paid != null) out.push(`Lapak ${i + 1} ${box} deal, ${r.n}x nawar`);
      else out.push(`Lapak ${i + 1} \u2715 ${r.outcome === 'kicked' ? 'diusir' : 'ditinggal'}`);
    });
    out.push(`Hemat ${sum.pct}%: ${sum.title}`);
    if (o.streak >= 2) out.push(`Streak ${o.streak} hari`);
    if (o.url) out.push('Kalahin gw: ' + o.url);
    return out.join('\n');
  }

  // ---------- Streak harian ----------
  function dayKey(d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function streak(dailyCodes, now) {
    const set = new Set(dailyCodes.map(String));
    const d = new Date(now ? now.getTime() : Date.now());
    d.setHours(12, 0, 0, 0);
    if (!set.has(String(dayKey(d)))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (set.has(String(dayKey(d)))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  // ---------- Kode pasar ----------
  const isDaily = (c) => /^\d{8}$/.test(c);
  const isFree = (c) => /^B[A-HJ-NP-Z2-9]{5}$/.test(c);
  const validCode = (c) => typeof c === 'string' && (isDaily(c) || isFree(c));

  root.TawarDong = root.TawarDong || {};
  root.TawarDong.engine = {
    hash32, rng, rp, r1000, revealLine, shareLines, streak, dayKey, replay, setPack, clearPacks, DIFFS, diffKey, SELLER_LINES, SELLERS, ITEMS, LINES, makeMarket, startLapak, resolveOffer, walkAway, summarize,
    validCode, isDaily, isFree
  };
})(typeof window !== 'undefined' ? window : globalThis);
