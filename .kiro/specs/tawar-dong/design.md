# Design: Tawar Dong — V1

Dasar: `requirements.md`. Arahan visual dari skill `frontend-design` dan `antislop-ui`, kualitas UI dari `frontend-ui-engineering`.

## 1. Arsitektur

Satu file `index.html`, tanpa build step.

```
index.html
├── <style>          token warna/tipe, layout grid per orientasi, animasi
├── <body>           3 layar statis (#scr-start, #scr-play, #scr-result) + live region
├── <script> engine  murni, tanpa DOM: PRNG, generator pasar, resolveOffer, walkAway, skor, gelar
├── <script> art     generator SVG prosedural: wajah pedagang, 10 barang
├── <script> audio   synth WebAudio (lazy, setelah gesture)
├── <script> share   render struk ke canvas, Web Share / unduh, clipboard
└── <script> app     state machine, rendering DOM, input, storage, URL params
```

Engine dipisah dari DOM dan diekspos sebagai `window.TawarDong.engine` supaya bisa dites langsung dari Playwright (determinisme, aturan R2/R3, skor).

Kenapa DOM + SVG dan bukan canvas penuh atau Three.js: konten utamanya teks dialog dan wajah yang berubah ekspresi. DOM memberi aksesibilitas (live region, range input, fokus) secara gratis. SVG membuat wajah tetap tajam di layar apa pun dan mudah dimorph lewat atribut. Canvas hanya dipakai untuk membuat PNG struk.

## 2. Data model

```js
// Seller (6 template)
{ id, name, stall, skin, cloth, hat: 'kopiah'|'kerudung'|'topi'|'rambut'|'caping'|'bandana',
  patience: 3..6, floor: [min,max] (rasio terhadap P0), insultK: 0.5..0.8,
  stub: 0.45..0.75 (seberapa pelit menurunkan harga), callback: 0..0.5, pitch }

// Item (10 template)
{ id, name, price: [min,max] (rupiah), draw: fn → SVG string }

// Lapak (hasil generator, deterministik dari kode pasar)
{ seller, item, p0, floor, insult, patienceMax }

// State lapak saat main
{ ask, patience, offers: [rupiah...], last, outcome: null|'deal'|'kicked'|'left', paid, overpaid }

// Hasil sesi
{ code, date, lapak: [{name, p0, paid|null, outcome}], saved, totalP0, pct, title, blurb, fails }
```

Storage (`localStorage['tawardong:v1']`): `{ best: {pct, code}, daily: { 'YYYYMMDD': pct }, sound: bool }`. Semua akses dibungkus try/catch (R6.3).

## 3. Determinisme

- PRNG: `mulberry32(hash32(string))` dengan hash FNV-1a.
- Pasar: `rng(code)` memilih 3 barang berbeda dan 3 pedagang berbeda, lalu P0 (dibulatkan Rp5.000) dan F (dibulatkan Rp1.000).
- Reaksi: setiap keputusan acak memakai `rng(code + '|' + lapakIndex + '|' + offerIndex + '|' + tag)`. Urutan tawaran yang sama selalu menghasilkan reaksi yang sama (R5.4), dan tidak ada keadaan tersembunyi yang bocor antarlapak.

## 4. Aturan negosiasi (engine)

`resolveOffer(lapak, state, O)` → `{ kind, line, state' }`. Urutan cek:

| Urutan | Kondisi | kind | Efek |
|---:|---|---|---|
| 1 | O ≥ ask | `deal` / `overpaid` | deal di O |
| 2 | ada tawaran sebelumnya dan O < last | `lower` | kesabaran −2 |
| 3 | O = last | `repeat` | kesabaran −1 |
| 4 | O < insult (= F × insultK) | `insult` | kesabaran −2, ask tetap |
| 5 | O ≥ F | acak: `deal` dengan p = 0,12 + 0,7·r^1,4, r = (O−F)/(ask−F); selain itu `counter` | counter: ask' = max(F, bulat(O + (ask−O)·stub)), kesabaran −1 |
| 6 | O < F | `counter` / `stuck` | ask' = max(F, bulat(O + (ask−O)·stub)); jika ask' − O ≤ 2.000 dan ask' = F, tetap counter di F (`stuck`), kesabaran −1 |

Setelah counter: jika ask' − O ≤ 2.000 dan O ≥ F → deal (R2.13). Jika kesabaran ≤ 0 → `kicked`. Jika kesabaran = 1 → baris peringatan ditambahkan.

`walkAway(lapak, state)`:
- last ≥ F → `callback-deal` di last.
- last ≥ 0,9F → `callback-floor`, ask = F, kesabaran −1 (min 1).
- selain itu, acak < callback → `callback-counter`, ask = max(F, bulat(ask − (ask−F)·0,5)), kesabaran −1 (min 1). Gagal → `left`.

Kalimat diambil dari kolam per `kind` dan per sifat pedagang, diisi template `{harga}`, `{tawar}`, `{barang}`.

## 5. Skor dan gelar

`pct = round(100 × Σ(p0 − paid) / Σ p0)`, lapak gagal menyumbang 0 hemat tapi p0-nya tetap dihitung.

| Syarat | Gelar |
|---|---|
| 3 gagal | Diusir Satu Pasar |
| 2 gagal | Pulang Bawa Kresek Kosong |
| ada overpaid dan pct < 25 | Donatur Pasar |
| pct ≥ 60 | Legenda Pasar Subuh |
| ≥ 52 | Penawar Berdarah Dingin |
| ≥ 45 | Raja Tega |
| ≥ 38 | Pemburu Diskon Akut |
| ≥ 30 | Pembeli Lumayan Galak |
| ≥ 20 | Pembeli Sopan |
| ≥ 10 | Terlalu Baik untuk Pasar |
| lainnya | Sultan Tanpa Sadar |

Rasio modal 0,30–0,60 membuat pct maksimum realistis sekitar 55–65%, jadi gelar atas memang langka.

## 6. State machine

```
        ┌──────────┐ start(code)  ┌────────────────────────┐
 load → │  START   │ ───────────▶ │ PLAY: lapak i           │
        └──────────┘              │  phase: idle            │
             ▲                    │   ├ tawar → reacting    │
             │                    │   │  (input dikunci     │
             │                    │   │   ±600 ms) → idle   │
             │                    │   │   atau → ended      │
             │                    │   └ pergi → reacting →  │
             │                    │        idle / ended     │
             │                    │  phase: ended (cap)     │
             │                    └──────────┬─────────────┘
             │                     next, i<2 │  i=2
             │                    ◀──────────┘    ▼
             │   main lagi /             ┌──────────┐
             └── ulangi ──────────────── │  RESULT  │
                                         └──────────┘
```

Semua transisi lewat `go(screen)` dan `setPhase()`. Input diabaikan saat `reacting` supaya spam tap tidak menembak dua tawaran.

## 7. Komponen layar

### START
Judul besar di atas papan kardus, satu kalimat aturan ("Pedagang buka harga. Lo tawar serendah mungkin. Jangan sampai diusir."), tombol "Masuk pasar hari ini", tombol "Main bebas", rekor, banner tantangan bila ada, toggle suara.

### PLAY (HUD + panggung)
```
Portrait                         Landscape / desktop
┌──────────────────────┐         ┌───────────────┬───────────────┐
│ Lapak 1/3   ●●●●○ sabar│       │ Lapak 1/3      │ [kardus harga]│
│   (wajah pedagang)   │         │ (wajah)        │  Rp150.000    │
│ ╭ bubble kalimat ╮   │         │ ╭ bubble ╮     │ Tawaran lo    │
│ [barang] [kardus Rp] │         │ [barang]       │  Rp 60.000    │
│ Tawaran lo Rp60.000  │         │                │ ═══slider═══  │
│ ════slider════       │         │                │ [ TAWAR ]     │
│ [     TAWAR     ]    │         │                │ pura-pura pergi│
│   pura-pura pergi    │         └───────────────┴───────────────┘
└──────────────────────┘
```
Cap hasil (DEAL / DIUSIR / DITINGGAL) dicap di atas kardus harga, lalu tombol utama berubah jadi "Lapak berikutnya" / "Lihat struk".

### RESULT
Struk termal di tengah (lebar maks 360 px), di bawahnya tiga aksi: "Bagikan struk" (utama), "Tantang teman", "Main lagi". Link teks "Ulangi pasar ini".

## 8. Keputusan visual

### Token
| Nama | Hex | Peran |
|---|---|---|
| Terpal | `#1B4BB0` | latar seluruh layar (terpal biru lapak pasar) |
| Lipatan terpal | `#2A5FCC` | satu gradasi garis lipatan, bukan dekorasi acak |
| Kardus | `#CC9A5C` | papan harga, panel judul |
| Kardus tua | `#8F5E25` | tepi sobek, bayangan kardus |
| Spidol | `#000000` | tulisan di kardus |
| Kresek merah | `#D8241A` | aksen: hanya tombol Tawar dan cap DEAL |
| Struk | `#FBFBF6` | kertas struk dan bubble kalimat |

Teks putih di atas Terpal: kontras ≈ 7,6:1. Hitam di atas Kardus ≈ 9:1. Putih di atas Kresek merah ≈ 5,2:1.

### Tipe
- **Permanent Marker** (Apache 2.0): harga dan judul. Alasannya, papan harga pasar memang ditulis spidol di kardus.
- **Barlow Condensed 600/800** (OFL): dialog dan UI. Huruf sempit seperti tulisan spanduk, hemat tempat di layar HP.
- **ui-monospace** hanya untuk struk, karena struk printer termal memang monospace.

### Review terhadap default AI (hasil cek)
- Bukan krem + serif + terakota, bukan gelap + aksen neon, bukan kartu SaaS. Latar biru terpal datang dari benda nyata di pasar.
- Tanpa label huruf kapital berjarak lebar. Satu-satunya huruf kapital adalah cap "DEAL", karena cap stempel memang begitu.
- Bentuk: kardus pakai `clip-path` tepi sobek dan rotasi kecil (−1,5°). Bubble pakai radius 18 px. Tombol radius 14 px. Tiga radius dipakai sesuai peran, tidak semuanya pil.
- Bayangan hanya untuk kardus dan struk (benda fisik yang "ditempel"). Tidak ada glow, tidak ada glass.
- Gerak: satu momen utama, yaitu cap DEAL + koin berhamburan. Reaksi lain menjawab aksi pemain (wajah berubah, getar saat dihina). Tidak ada animasi loop tanpa pemicu.

## 9. Audio (opsional)

`AudioContext` dibuat pada tap pertama setelah suara dinyalakan. Efek: klik slider (dibatasi 1 per 40 ms), "hmm" pedagang (dua oscillator triangle dengan pitch per pedagang), dengusan saat dihina (noise lewat bandpass), "ka-ching" saat deal (dua sine bernada tinggi + decay), tutup pintu saat ditinggal. Default mati.

## 10. Performa

- Tanpa library, tanpa request jaringan. Target `index.html` < 250 KB (font subset latin ≈ 70 KB base64).
- Hanya `transform` dan `opacity` yang dianimasikan. Partikel koin maksimal 18 elemen DOM yang dihapus setelah animasi.
- Re-render SVG wajah hanya saat ekspresi berubah.

## 11. Aksesibilitas

- Live region `aria-live="polite"` untuk kalimat pedagang dan hasil.
- `<input type=range>` asli dengan `aria-valuetext` "Rp60.000".
- Fokus terlihat: outline 3 px kuning-putih kontras terhadap terpal.
- `prefers-reduced-motion`: animasi cap, getar, dan koin dimatikan.
- Layout tidak bergantung pada hover.

## 12. Responsif

- `html, body { height: 100%; overflow: hidden; overscroll-behavior: none; }`, `touch-action: manipulation` di seluruh body.
- Root memakai `height: 100dvh` dengan fallback `100vh`, plus `--vh` dari JS untuk browser lama.
- Grid portrait satu kolom. `@media (orientation: landscape) and (min-aspect-ratio: 5/4)` jadi dua kolom.
- Ukuran tipe memakai `clamp()` berbasis `min(vw, vh)` supaya 640×360 landscape tetap muat.

## 13. Risiko

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Dialog garing | Tinggi | Kolam kalimat per kind per sifat, minimal 4 varian untuk kind yang sering muncul |
| Pemain menebak modal terlalu mudah | Sedang | Peluang deal acak di atas F, stub berbeda per pedagang |
| Layout tidak muat di 640×360 | Sedang | Tes viewport otomatis + `scrollHeight` check |
| Web Share file tidak didukung di desktop | Rendah | Fallback unduh PNG |
