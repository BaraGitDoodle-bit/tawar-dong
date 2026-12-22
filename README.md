# Tawar Dong

Game web satu layar tentang tawar-menawar di pasar. Pedagang buka harga, lo geser nominal dan tekan **Tawar**. Tiap pedagang punya harga modal rahasia dan batas sabar. Tawar terlalu sadis, lo diusir. Tawar terlalu sopan, dompet lo yang nangis. Tiga lapak per pasar, hasilnya struk belanja yang bisa dibagikan, plus link tantangan biar teman main di pasar yang sama persis.

## Cara main

Pilih tingkat dulu: **Santai** (modal longgar, pedagang sabar), **Normal**, atau **Sadis** (modal rapat, dihina harga naik, pedagang bisa bohong soal mentok). Tiap pedagang punya strategi sendiri: Mas Dodi gengsian dan turun dikit-dikit, Mbak Rini hampir selalu manggil balik kalau ditinggal, Bu Wati baperan kalau dihina, Bang Udin buka harga kemahalan lalu potong gede di langkah pertama.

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

## Versi online (V2)

V2 menambahkan pedagang AI, duel, papan peringkat, karakter pedagang dengan strategi beda, dan tingkat kesulitan Santai / Normal / Sadis. **Semua fitur online opsional.** Tanpa server, game tetap jalan penuh dan layar mulai menulis "Offline: dialog lokal, skor cuma di HP lo."

| Bagian | Isi |
|---|---|
| `dist/` | hasil build yang di-deploy: `index.html`, `og.png`, `_headers`, fallback `api/status` |
| `functions/api/` | Cloudflare Pages Functions: `status`, `lines` (AI), `session`, `score`, `board`, `duel`, `duel/[id]` |
| `server/` | logika server bersama: D1, batas laju, filter nama, validasi replay, klien Megaseek |
| D1 binding `DB` | papan peringkat, duel, tiket sesi, cache dialog AI, batas laju. Tabel dibuat otomatis |
| Secret `MEGASEEK_API_KEY` | key Megaseek. Hanya di server, tidak pernah dikirim ke browser |

Detail keputusan ada di `.kiro/specs/tawar-dong/SPEC-delta-v2-online.md`.

## Deploy ke Cloudflare Pages

1. **Sambungkan repo.** Dashboard Cloudflare → Workers & Pages → project `tawar-dong` → Settings → Builds → Connect to Git → pilih `BaraGitDoodle-bit/tawar-dong`, branch `main`.
   - Build command: `node tools/build.mjs`
   - Build output directory: `dist`
   - Root directory: kosong (root repo). Folder `functions/` di root otomatis jadi backend.
   - Kalau project lama dibuat lewat upload langsung dan tidak bisa disambungkan ke Git, buat project Pages baru dari Git lalu pindahkan domain `tawar-dong.pages.dev` atau pakai nama baru.
2. **Bikin database D1.** Workers & Pages → D1 → Create database, nama bebas (misalnya `tawar-dong`). Tidak perlu menjalankan SQL apa pun.
3. **Pasang binding D1.** Project Pages → Settings → Bindings → Add → D1 database. Variable name **`DB`**, pilih database tadi. Lakukan untuk Production (dan Preview kalau mau).
4. **Pasang secret AI.** Project Pages → Settings → Variables and Secrets → Add → tipe **Secret**, nama **`MEGASEEK_API_KEY`**, isi key dari dashboard Megaseek. Jangan taruh key di repo, di `src/config.js`, atau di chat.
5. **Deploy ulang.** Deployments → Retry deployment (binding dan secret baru berlaku setelah deploy berikutnya).
6. **Cek.** Buka `https://tawar-dong.pages.dev/api/status`. Harus `{"online":true,"ai":true,"db":true,...}`. Layar mulai menulis "Online: pedagang AI + papan peringkat."

Variabel opsional (tipe Plaintext): `MEGASEEK_BASE_URL` (default `https://api.megaseek.dev/v1`) dan `MEGASEEK_MODEL` (default `deepseek-v4.1-flash`).

Deploy dari Termux tanpa Git integration: `node tools/build.mjs && npx wrangler pages deploy dist --project-name=tawar-dong`, dijalankan dari root repo supaya `functions/` ikut. Binding dan secret tetap diatur di dashboard.

### Hosting statis lain

GitHub Pages, Netlify Drop, atau Vercel: unggah isi `dist/`. Tanpa Functions, game otomatis mode offline (file `dist/api/status` bilang `online:false`), dan "Tantang teman" memakai link `?p&t&d`.

## Monetisasi

Slot donasi (`SUPPORT_URL`) dan sponsor pasar harian (`SPONSOR`) ada di `src/config.js`. Selama kosong, slot itu nggak tampil. Kapan mengisinya, dan syarat traffic tiap tahap, ada di `MONETISASI.md`.

## Struktur

```
tawar-dong/
├── index.html                hasil build, mandiri (~214 KB)
├── dist/                     yang di-deploy (dibuat build, tidak di-commit)
├── functions/api/            Cloudflare Pages Functions (backend V2)
├── server/                   logika server: lib.js (D1, validasi), ai.js (Megaseek), schema.sql
├── og.png                    gambar preview link 1200×630
├── MONETISASI.md             tahap monetisasi, syarat traffic, metrik
├── src/                      sumber yang bisa dibaca
│   ├── index.src.html        markup + CSS
│   ├── config.js             slot donasi + sponsor (kosong = nonaktif)
│   ├── net.js                klien API dengan timeout + mode offline
│   ├── engine.js             aturan negosiasi, PRNG, skor, gelar (tanpa DOM)
│   ├── art.js                wajah pedagang + 10 barang, SVG prosedural
│   ├── audio.js              efek suara WebAudio
│   ├── share.js              struk PNG, Web Share, clipboard
│   ├── app.js                state machine, UI, input, storage, URL
│   └── fonts/                Permanent Marker (Apache 2.0), Barlow Condensed (OFL)
├── tools/build.mjs           menggabungkan src/ jadi index.html
├── tools/og.mjs              membuat og.png (Playwright)
├── tests/e2e.mjs             tes Playwright end-to-end (mode offline)
├── tests/online.mjs          tes fitur online (API + UI) melawan wrangler + D1 lokal
├── tests/run-online.sh       menjalankan 4 server wrangler + server palsu Megaseek
├── tests/mock-megaseek.mjs   server palsu Megaseek (key dummy)
├── tests/peek.mjs            screenshot cepat saat pengembangan
├── tests/last-run.txt        output tes terakhir
├── screenshots/              bukti tes di 5 viewport + PNG struk
├── BRAINSTORM.md             11 ide, skor, dan alasan pemilihan
└── .kiro/specs/tawar-dong/   requirements.md, design.md, tasks.md, SPEC-delta-v1.1.md, SPEC-delta-v2-online.md
```

## Build dan tes

```bash
node tools/build.mjs                       # src/ -> index.html
npm i playwright && npx playwright install chromium
(cd dist && python3 -m http.server 8765) & # tes offline melayani dist/
node tests/e2e.mjs                         # 190 cek mode offline
npm i wrangler && tests/run-online.sh      # 83 cek online: AI, fallback, rate limit, skor, papan, duel, UI
```

## Lisensi aset

Semua grafik digambar dari kode. Font: Permanent Marker (Apache License 2.0) dan Barlow Condensed (SIL Open Font License 1.1), di-embed sebagai base64. Nama game, karakter, dan semua teks adalah buatan sendiri.
