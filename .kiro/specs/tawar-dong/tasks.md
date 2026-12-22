# Tasks: Tawar Dong — V1

Diurutkan dari fondasi (engine) ke tampilan, lalu ke fitur berbagi dan polish. Setiap task punya verifikasi. Checkpoint setelah tiap fase.

## Fase 1: Fondasi

- [x] 1. Kerangka `index.html`: tiga layar, token CSS, font embed, root 100dvh tanpa scroll
  - Acceptance: halaman terbuka tanpa error, tidak bisa di-scroll, font Permanent Marker dan Barlow Condensed terpakai
  - Verify: Playwright, cek `document.fonts.check` dan `scrollHeight ≤ innerHeight`
  - Req: R9.2, R12.1
- [x] 2. Engine: PRNG, generator pasar, `resolveOffer`, `walkAway`, skor, gelar
  - Acceptance: aturan tabel design §4 dan §5 terpenuhi, deterministik per kode
  - Verify: tes engine via `window.TawarDong.engine` (determinisme, kind tiap kasus, skor)
  - Req: R2, R3, R4.2, R4.3, R5.4

### Checkpoint A
- [x] Tes engine lulus, halaman kosong tanpa error console

## Fase 2: Alur main

- [x] 3. Art prosedural: wajah pedagang 6 varian × 6 ekspresi, 10 barang SVG
  - Acceptance: setiap pedagang dan barang tampil berbeda, ekspresi berganti sesuai reaksi
  - Verify: screenshot
  - Req: R12.3
- [x] 4. Layar PLAY: HUD, slider + penanda harga minta, tombol Tawar, Pura-pura pergi, bubble + live region
  - Acceptance: tawar menampilkan reaksi dalam 600 ms, input terkunci saat reacting
  - Verify: Playwright main satu lapak sampai deal dan sampai diusir
  - Req: R2, R3, R8, R11
- [x] 5. Akhir lapak + transisi 3 lapak + layar RESULT dengan struk
  - Acceptance: cap hasil, "Lapak berikutnya", struk berisi data sesuai R4.4
  - Verify: Playwright main 3 lapak, cek isi struk
  - Req: R4
- [x] 6. Layar START: aturan satu kalimat, harian vs main bebas, rekor
  - Verify: Playwright klik dua tombol, kode pasar benar
  - Req: R1.1, R1.2

### Checkpoint B
- [x] Alur start → 3 lapak → struk jalan end-to-end tanpa error

## Fase 3: Berbagi dan simpan

- [x] 7. Tantang teman: URL `?p&t`, clipboard + fallback, banner tantangan, perbandingan menang/kalah
  - Verify: Playwright baca clipboard, buka URL tantangan, cek banner dan perbandingan
  - Req: R1.3, R1.4, R4.5, R5.2, R5.3
- [x] 8. Bagikan struk: render PNG canvas, Web Share file atau unduh
  - Verify: Playwright tangkap event download, cek PNG valid dan ukurannya
  - Req: R5.1
- [x] 9. localStorage: rekor, hasil harian, preferensi suara, aman bila storage error
  - Verify: reload menampilkan rekor; tes dengan storage yang melempar error
  - Req: R6

### Checkpoint C
- [x] Berbagi dan simpan lolos tes

## Fase 4: Polish

- [x] 10. Kontrol keyboard lengkap + fokus terlihat
  - Verify: Playwright main satu lapak hanya dengan keyboard
  - Req: R7
- [x] 11. Audio WebAudio opsional (lazy, toggle tersimpan)
  - Verify: tidak ada AudioContext sebelum gesture; toggle tidak error
  - Req: R10.2, R10.3
- [x] 12. Juice: cap DEAL, koin, getar saat dihina, ekspresi; reduced motion mematikannya
  - Verify: screenshot; emulasi reduced motion tanpa animasi
  - Req: R10.1
- [x] 13. Responsif: portrait, landscape, desktop tanpa scroll, resize tanpa kehilangan state
  - Verify: Playwright di 5 viewport R9.1 + screenshot
  - Req: R9

### Checkpoint D
- [x] Semua success criteria di requirements.md lolos

## Fase 5: Kemas

- [x] 14. README.md (konsep, cara main, jalankan lokal, deploy Netlify Drop / GitHub Pages / Vercel)
- [x] 15. Screenshot bukti di `screenshots/`, skrip tes di `tests/`
- [x] 16. `tawar-dong.zip` berisi seluruh project

## Catatan verifikasi

Semua task di atas sudah dikerjakan dan dicek dengan `node tests/e2e.mjs` (158 cek lolos, 0 gagal, tanpa error console). Output lengkap ada di `tests/last-run.txt`, bukti visual di `screenshots/`. Perubahan selama implementasi yang tidak ada di design awal:
- Penanda harga minta di slider berupa garis putih tanpa label, dengan petunjuk teks di dua tawaran pertama lapak 1. Label di atas slider bertabrakan dengan teks petunjuk di layar 390 px.
- Ukuran harga besar memakai `min(vh, vw)` supaya harga enam digit tidak melebarkan grid di layar sempit.
- PageUp/PageDown juga bekerja saat fokus tidak di slider.

## V1.1 (SPEC-delta-v1.1.md)

- [x] 17. Spec delta V1.1 + MONETISASI.md
- [x] 18. Engine: data baris (modal, sisa sabar, jumlah tawaran), `revealLine`, `shareLines`, `streak`
- [x] 19. Bongkar modal di akhir lapak + modal di struk layar (tidak di PNG/teks)
- [x] 20. Skor resmi sekali per pasar, mode latihan berlabel, "Lihat struk hari ini"
- [x] 21. Teks tantangan multi-baris tanpa harga, selalu pakai skor resmi
- [x] 22. Streak + hitung mundur di layar mulai dan struk harian
- [x] 23. `og.png` + meta Open Graph/Twitter, `SITE_URL` di build
- [x] 24. Slot donasi + sponsor di `src/config.js`, nonaktif saat kosong
- [x] 25. Tes e2e V1.1 (190 cek lolos), screenshot `screenshots/v11-*`

## V2 online (SPEC-delta-v2-online.md)

- [x] 26. Spec delta V2: arsitektur, alur AI hemat token, D1 vs KV, versus asinkron
- [x] 27. Engine: tingkat kesulitan, strategi per pedagang, persona, `replay()`, hook paket dialog
- [x] 28. Server: `server/lib.js` (D1 + skema otomatis, batas laju per IP, filter nama, tiket + validasi replay)
- [x] 29. Server: `server/ai.js` (paket per pedagang/tingkat/hari, cache D1 + Cache API, 8/menit, maks 3 bersamaan, timeout 8 detik, validasi kalimat)
- [x] 30. Functions: status, lines, session, score, board, duel, duel/[id]
- [x] 31. Klien: `net.js` (timeout, offline), status jujur, pilihan tingkat, label dialog AI/lokal
- [x] 32. Papan peringkat harian/mingguan per tingkat + dialog nama
- [x] 33. Duel: undangan, hantu lawan per lapak, vonis + tabel, rematch, hasil untuk pembuat
- [x] 34. Build `dist/` + fallback `api/status` untuk hosting statis
- [x] 35. Tes: e2e offline 190/190, online 83/83 (wrangler + D1 lokal + Megaseek palsu)
