/* Tawar Dong — grafik prosedural (SVG string). Semua digambar dari kode. */
(function (root) {
  'use strict';
  const INK = '#000';
  const SW = 5;

  const MOODS = {
    netral: { bl: [64, 92, 90, 92], br: [110, 92, 136, 92], eye: 'dot', mouth: 'M84 151 L116 151' },
    senyum: { bl: [64, 90, 90, 88], br: [110, 88, 136, 90], eye: 'dot', mouth: 'M80 146 Q100 162 120 146' },
    senang: { bl: [64, 86, 90, 84], br: [110, 84, 136, 86], eye: 'happy', mouth: 'open-smile', blush: true },
    curiga: { bl: [64, 95, 90, 95], br: [110, 84, 136, 78], eye: 'half', mouth: 'M84 153 Q96 147 118 150', sweat: true },
    marah: { bl: [62, 86, 92, 100], br: [108, 100, 138, 86], eye: 'dot', mouth: 'M80 158 Q100 142 120 158', steam: true },
    kaget: { bl: [64, 80, 90, 76], br: [110, 76, 136, 80], eye: 'wide', mouth: 'o', sweat: true },
    sedih: { bl: [64, 98, 90, 88], br: [110, 88, 136, 98], eye: 'dot', mouth: 'M82 158 Q100 146 118 158', sweat: true },
    cuek: { bl: [64, 94, 90, 94], br: [110, 94, 136, 94], eye: 'half', mouth: 'M86 152 L114 150' }
  };

  function eyes(kind) {
    const L = 80, Rr = 120, Y = 112;
    switch (kind) {
      case 'happy':
        return `<path d="M${L - 9} ${Y + 3} Q${L} ${Y - 9} ${L + 9} ${Y + 3}M${Rr - 9} ${Y + 3} Q${Rr} ${Y - 9} ${Rr + 9} ${Y + 3}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
      case 'half':
        return `<path d="M${L - 9} ${Y} L${L + 9} ${Y}M${Rr - 9} ${Y} L${Rr + 9} ${Y}" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>` +
          `<circle cx="${L + 2}" cy="${Y + 4}" r="3.5" fill="${INK}"/><circle cx="${Rr + 2}" cy="${Y + 4}" r="3.5" fill="${INK}"/>`;
      case 'wide':
        return `<circle cx="${L}" cy="${Y}" r="10" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="${Rr}" cy="${Y}" r="10" fill="#fff" stroke="${INK}" stroke-width="4"/>` +
          `<circle cx="${L}" cy="${Y}" r="4" fill="${INK}"/><circle cx="${Rr}" cy="${Y}" r="4" fill="${INK}"/>`;
      default:
        return `<circle cx="${L}" cy="${Y}" r="6" fill="${INK}"/><circle cx="${Rr}" cy="${Y}" r="6" fill="${INK}"/>`;
    }
  }

  function mouth(m) {
    if (m === 'open-smile') return `<path d="M76 142 Q100 178 124 142 Z" fill="#6B1A12" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M86 160 Q100 168 114 160" fill="none" stroke="#E46A5A" stroke-width="5" stroke-linecap="round"/>`;
    if (m === 'o') return `<ellipse cx="100" cy="153" rx="9" ry="12" fill="#6B1A12" stroke="${INK}" stroke-width="${SW}"/>`;
    return `<path d="${m}" fill="none" stroke="${INK}" stroke-width="${SW}" stroke-linecap="round"/>`;
  }

  function hatBack(s) {
    if (s.hat === 'kerudung') return `<path d="M100 34 Q28 38 34 132 Q38 192 100 196 Q162 192 166 132 Q172 38 100 34 Z" fill="${s.cloth}" stroke="${INK}" stroke-width="${SW}"/>`;
    if (s.hat === 'rambut') return `<path d="M38 150 Q22 60 100 40 Q178 60 162 150 Q170 182 150 190 L50 190 Q30 182 38 150 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}"/>`;
    return '';
  }
  function hatFront(s) {
    switch (s.hat) {
      case 'kopiah':
        return `<path d="M50 72 L55 44 Q100 34 145 44 L150 72 Q100 62 50 72 Z" fill="#111" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M58 52 Q100 44 142 52" stroke="#3a3a3a" stroke-width="3" fill="none"/>`;
      case 'topi':
        return `<path d="M44 76 Q46 28 100 28 Q154 28 156 76 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M100 74 L178 72 Q184 82 170 86 L100 84 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><circle cx="100" cy="30" r="5" fill="${INK}"/>`;
      case 'rambut':
        return `<path d="M44 108 Q46 58 100 56 Q150 58 158 104 Q130 70 96 76 Q70 80 44 108 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><circle cx="100" cy="36" r="16" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}"/><path d="M84 44 L116 44" stroke="${s.cloth}" stroke-width="6" stroke-linecap="round"/>`;
      case 'caping':
        return `<path d="M10 74 L100 18 L190 74 Q100 88 10 74 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M40 70 L100 30 M70 76 L100 30 M130 76 L100 30 M160 70 L100 30" stroke="#B8902F" stroke-width="3"/>`;
      case 'bandana':
        return `<path d="M44 80 Q100 52 156 80 L154 94 Q100 70 46 94 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M152 84 L178 76 L172 96 Z" fill="${s.cloth2}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><circle cx="70" cy="80" r="3" fill="#fff"/><circle cx="100" cy="72" r="3" fill="#fff"/><circle cx="130" cy="80" r="3" fill="#fff"/>`;
      case 'kerudung':
        return `<path d="M52 92 Q58 52 100 50 Q142 52 148 92 Q130 66 100 66 Q70 66 52 92 Z" fill="${s.cloth}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`;
      default: return '';
    }
  }

  function face(s, moodName) {
    const m = MOODS[moodName] || MOODS.netral;
    const kerudung = s.hat === 'kerudung';
    const head = kerudung
      ? `<ellipse cx="100" cy="120" rx="50" ry="56" fill="${s.skin}" stroke="${INK}" stroke-width="${SW}"/>`
      : `<circle cx="42" cy="118" r="12" fill="${s.skin}" stroke="${INK}" stroke-width="${SW}"/><circle cx="158" cy="118" r="12" fill="${s.skin}" stroke="${INK}" stroke-width="${SW}"/>` +
        `<ellipse cx="100" cy="116" rx="58" ry="64" fill="${s.skin}" stroke="${INK}" stroke-width="${SW}"/>`;
    const body = `<path d="M22 214 Q30 172 100 172 Q170 172 178 214 Z" fill="${kerudung ? s.cloth : s.cloth}" stroke="${INK}" stroke-width="${SW}" stroke-linejoin="round"/>` +
      (kerudung ? '' : `<path d="M82 174 L100 192 L118 174" fill="none" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`);
    const brow = (b) => `<path d="M${b[0]} ${b[1]} L${b[2]} ${b[3]}" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`;
    const nose = `<path d="M100 116 Q93 132 106 133" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    const blush = m.blush ? `<ellipse cx="66" cy="134" rx="10" ry="6" fill="#E46A5A" opacity=".55"/><ellipse cx="134" cy="134" rx="10" ry="6" fill="#E46A5A" opacity=".55"/>` : '';
    const sweat = m.sweat ? `<path d="M160 88 Q170 104 164 112 Q154 114 156 102 Z" fill="#8FD3FF" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` : '';
    const steam = m.steam ? `<g class="steam" fill="#fff" stroke="${INK}" stroke-width="3"><circle cx="24" cy="54" r="10"/><circle cx="14" cy="38" r="7"/><circle cx="176" cy="54" r="10"/><circle cx="186" cy="38" r="7"/></g>` : '';
    return `<svg viewBox="0 0 200 214" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${hatBack(s)}${body}${head}${hatFront(s)}${brow(m.bl)}${brow(m.br)}${eyes(m.eye)}${nose}${mouth(m.mouth)}${blush}${sweat}${steam}</svg>`;
  }

  const st = `stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"`;
  const ITEMS = {
    kaos: `<path d="M36 24 L16 38 L26 56 L36 50 L36 102 L84 102 L84 50 L94 56 L104 38 L84 24 Q78 36 60 36 Q42 36 36 24 Z" fill="#F2C230" ${st}/><path d="M48 70 Q52 58 60 62 Q68 58 72 70 Q66 82 60 84 Q54 82 48 70 Z" fill="#E27A1F" ${st}/><path d="M53 70 L56 72 M67 70 L64 72" ${st}/>`,
    sandal: `<g transform="rotate(-14 40 64)"><ellipse cx="40" cy="64" rx="18" ry="40" fill="#2F9E62" ${st}/><path d="M26 50 Q40 40 54 50 M40 44 L40 56" fill="none" ${st}/></g><g transform="rotate(10 82 62)"><ellipse cx="82" cy="62" rx="18" ry="40" fill="#2F9E62" ${st}/><path d="M68 48 Q82 38 96 48 M82 42 L82 54" fill="none" ${st}/></g>`,
    panci: `<path d="M22 50 L98 50 L92 98 Q60 106 28 98 Z" fill="#B9C3CC" ${st}/><path d="M22 58 L8 54 M98 58 L112 54" ${st}/><path d="M18 50 Q60 32 102 50 Z" fill="#D6DEE5" ${st}/><path d="M52 36 Q60 28 68 36" fill="none" ${st}/>`,
    payung: `<path d="M12 60 Q60 2 108 60 Q96 52 84 60 Q72 52 60 60 Q48 52 36 60 Q24 52 12 60 Z" fill="#E1452F" ${st}/><path d="M60 60 L60 100 Q60 112 50 110 Q44 108 46 100" fill="none" ${st}/><path d="M60 12 L60 60 M36 60 Q44 30 60 14 M84 60 Q76 30 60 14" fill="none" ${st}/>`,
    topi: `<ellipse cx="60" cy="78" rx="52" ry="16" fill="#9A8A4C" ${st}/><path d="M30 76 Q30 36 60 36 Q90 36 90 76 Q60 86 30 76 Z" fill="#B8A660" ${st}/><path d="M32 66 Q60 74 88 66" fill="none" stroke="#4A3F1C" stroke-width="6"/>`,
    tas: `<path d="M24 20 Q60 -6 96 20" fill="none" ${st}/><path d="M20 42 L100 42 L96 104 L24 104 Z" fill="#8A4B2A" ${st}/><path d="M20 42 L100 42 L96 72 Q60 80 24 72 Z" fill="#A45E37" ${st}/><rect x="54" y="66" width="12" height="12" rx="2" fill="#F2C230" ${st}/><path d="M24 20 L22 42 M96 20 L98 42" ${st}/>`,
    kipas: `<path d="M60 92 L12 40 Q60 0 108 40 Z" fill="#E8C46A" ${st}/><path d="M60 92 L28 26 M60 92 L46 16 M60 92 L60 12 M60 92 L74 16 M60 92 L92 26" ${st}/><path d="M60 92 L60 114" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M60 92 L60 114" stroke="#B8902F" stroke-width="4" stroke-linecap="round"/>`,
    wajan: `<path d="M8 56 Q48 52 88 56 Q84 92 48 94 Q12 92 8 56 Z" fill="#3A3A3A" ${st}/><path d="M12 58 Q48 66 84 58" fill="none" stroke="#777" stroke-width="3"/><path d="M88 58 L116 48" stroke="${INK}" stroke-width="12" stroke-linecap="round"/><path d="M90 57 L114 49" stroke="#8A4B2A" stroke-width="6" stroke-linecap="round"/>`,
    sarung: `<path d="M14 30 L106 30 L106 96 L14 96 Z" fill="#2B5D8C" ${st}/><path d="M14 52 L106 52 M14 74 L106 74 M40 30 L40 96 M66 30 L66 96 M92 30 L92 96" stroke="#E8C46A" stroke-width="5"/><path d="M14 30 L106 30 L106 96 L14 96 Z" fill="none" ${st}/><path d="M14 30 L40 20 L106 20 L106 30" fill="#1E4569" ${st}/>`,
    kacamata: `<path d="M8 46 L112 46" ${st}/><path d="M12 46 Q12 82 36 82 Q54 82 54 52 L54 46 Z" fill="#1A1A1A" ${st}/><path d="M66 46 L66 52 Q66 82 84 82 Q108 82 108 46 Z" fill="#1A1A1A" ${st}/><path d="M20 54 L28 60 M74 54 L82 60" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
  };

  function item(id) {
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${ITEMS[id] || ''}</svg>`;
  }

  root.TawarDong = root.TawarDong || {};
  root.TawarDong.art = { face, item, MOODS };
})(window);
