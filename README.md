# Tawar Dong

Game web satu layar tentang tawar-menawar di pasar. Pedagang buka harga, lo geser nominal dan tekan **Tawar**. Tiap pedagang punya harga modal rahasia dan batas sabar. Tawar terlalu sadis, lo diusir. Tawar terlalu sopan, dompet lo yang nangis. Tiga lapak per pasar, hasilnya struk belanja yang bisa dibagikan, plus link tantangan biar teman main di pasar yang sama persis.

## Cara main

1. Pilih **Masuk pasar hari ini** (pasar sama untuk semua orang hari itu) atau **Main bebas** (pasar acak).
2. Geser slider untuk memilih tawaran, lalu tekan **Tawar**. Garis putih di slider adalah harga yang diminta pedagang saat ini.
3. Pedagang bisa menerima, menawar balik, tersinggung, atau curiga. Meter **Kesabaran** turun tiap kali lo menawar:
   - tawaran wajar yang ditolak: −1
   - tawaran yang sama diulang: −1
   - tawaran yang menghina (jauh di bawah modal): −2
   - tawaran yang lebih rendah dari tawaran sebelumnya: −2
4. **Pura-pura pergi** (muncul setelah tawaran pertama) itu taruhan. Kalau tawaran terakhir lo sudah di atas modal, lo dipanggil balik dan deal. Kalau masih jauh, bisa saja lo dibiarkan pergi.
5. Begitu lapak selesai, harga modal pedagang dibongkar: "Modal dia Rp40.000. Lo bayar Rp15.000 di atas modal."
6. Setelah tiga lapak, struk menampilkan persen hemat dan gelar lo. Tekan **Bagikan struk** (PNG) atau **Tantang teman** (salin teks + link).
7. Percobaan pertama di tiap pasar jadi **skor resmi**. Main lagi di pasar yang sama berlabel **Latihan** dan nggak mengubah skor, rekor, maupun streak. Pasar harian baru buka tiap 00.00, dan streak naik kalau lo main tiap hari.

### Kontrol

| Aksi | Sentuh / mouse | Keyboard |
|---|---|---|
| Ubah tawaran | geser slider, tombol − / + (tahan untuk cepat) | ← → (±1.000), Shift+← → atau PageUp/PageDown (±10.000) |
| Tawar | tombol Tawar | Enter |
| Pura-pura pergi | tombol Pura-pura pergi | P |
| Lapak berikutnya | tombol | Enter |
| Suara | tombol speaker | M |

Suara default mati dan dibuat dari WebAudio tanpa file audio. `prefers-reduced-motion` mematikan getar, koin, dan animasi cap.

## Fitur berbagi

- **Struk PNG**: dibuat di canvas. Di HP lewat Web Share (langsung ke WhatsApp/IG), di desktop otomatis terunduh.
- **Teks tantangan tanpa bocoran**: satu baris per lapak berisi sisa kesabaran (■□), deal atau diusir, dan jumlah tawaran. Tanpa harga dan tanpa modal, jadi teman nggak bisa nyontek. Contoh di `screenshots/clipboard-sample-v11.txt`.
- **Preview link**: `og.png` 1200×630 tampil saat link dikirim di WA, Threads, atau X. Dibuat ulang dengan `node tools/og.mjs`.
- **Link tantangan**: `index.html?p=<kode pasar>&t=<persen resmi>`. Orang yang membuka link ini dapat banner "Temen lo hemat X% di pasar ini. Kalahin." dan memainkan pasar yang sama. Di akhir permainan, struk menunjukkan siapa yang menang.
- Kode pasar harian `YYYYMMDD`, kode pasar bebas `B` + 5 karakter. Barang, pedagang, harga modal, dan reaksi semuanya deterministik dari kode itu.
- Rekor terbaik dan hasil harian disimpan di `localStorage`.

## Jalankan lokal

`index.html` berdiri sendiri: font, grafik, dan kode semuanya ada di dalam file. Bisa langsung dibuka dengan klik dua kali, atau lewat server statis:

```bash
python3 -m http.server 8000
# buka http://localhost:8000/
```

Clipboard dan Web Share butuh `https://` atau `localhost`. Di `file://` salin link otomatis pindah ke cara fallback.

## Deploy statis

Yang wajib diunggah: `index.html` dan `og.png` (untuk preview link). URL absolut di meta Open Graph diambil dari `SITE_URL` saat build. Default-nya `https://tawar-dong.pages.dev/`, jadi kalau domainnya lain jalankan `SITE_URL=https://domain-lo/ node tools/build.mjs`.

- **Netlify Drop**: buka https://app.netlify.com/drop, seret folder `tawar-dong/` (atau folder berisi `index.html` saja).
- **GitHub Pages**: push folder ini ke repo, buka Settings → Pages → Deploy from branch → `main` / root.
- **Vercel**: `npx vercel deploy --prod` dari folder ini (tanpa build command, output directory `.`), atau impor repo di dashboard Vercel dengan framework preset "Other".
- **Cloudflare Pages**: `npx wrangler pages deploy . --project-name=tawar-dong`. Untuk analitik tanpa cookie, aktifkan Web Analytics di Settings project Pages. Kode game nggak perlu diubah.

## Monetisasi

Slot donasi (`SUPPORT_URL`) dan sponsor pasar harian (`SPONSOR`) ada di `src/config.js`. Selama kosong, slot itu nggak tampil. Kapan mengisinya, dan syarat traffic tiap tahap, ada di `MONETISASI.md`.

## Struktur

```
tawar-dong/
├── index.html                hasil build, mandiri (~178 KB), ini yang di-deploy
├── og.png                    gambar preview link 1200×630
├── MONETISASI.md             tahap monetisasi, syarat traffic, metrik
├── src/                      sumber yang bisa dibaca
│   ├── index.src.html        markup + CSS
│   ├── config.js             slot donasi + sponsor (kosong = nonaktif)
│   ├── engine.js             aturan negosiasi, PRNG, skor, gelar (tanpa DOM)
│   ├── art.js                wajah pedagang + 10 barang, SVG prosedural
│   ├── audio.js              efek suara WebAudio
│   ├── share.js              struk PNG, Web Share, clipboard
│   ├── app.js                state machine, UI, input, storage, URL
│   └── fonts/                Permanent Marker (Apache 2.0), Barlow Condensed (OFL)
├── tools/build.mjs           menggabungkan src/ jadi index.html
├── tools/og.mjs              membuat og.png (Playwright)
├── tests/e2e.mjs             tes Playwright end-to-end
├── tests/peek.mjs            screenshot cepat saat pengembangan
├── tests/last-run.txt        output tes terakhir
├── screenshots/              bukti tes di 5 viewport + PNG struk
├── BRAINSTORM.md             11 ide, skor, dan alasan pemilihan
└── .kiro/specs/tawar-dong/   requirements.md, design.md, tasks.md, SPEC-delta-v1.1.md
```

## Build dan tes

```bash
node tools/build.mjs                       # src/ -> index.html
npm i playwright && npx playwright install chromium
python3 -m http.server 8765 &              # server untuk tes
node tests/e2e.mjs                         # 190 cek: engine, alur, berbagi, keyboard, reduced motion, storage, audio, V1.1
```

## Lisensi aset

Semua grafik digambar dari kode. Font: Permanent Marker (Apache License 2.0) dan Barlow Condensed (SIL Open Font License 1.1), di-embed sebagai base64. Nama game, karakter, dan semua teks adalah buatan sendiri.
