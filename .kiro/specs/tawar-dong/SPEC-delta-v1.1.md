# Spec Delta: Tawar Dong V1.1, fondasi retensi dan berbagi

Status: implemented

Mengubah: `requirements.md` (V1). Requirement V1 yang tidak disebut di sini tetap berlaku.

## Objective

V1 sudah bisa dimainkan, tapi tiga hal menahan penyebarannya:

1. Link yang dikirim di WA, Threads, dan X tampil tanpa gambar.
2. Skor di link tantangan tidak bisa dipercaya, karena pasar harian bisa diulang tanpa batas. Reaksi pedagang juga deterministik, jadi urutan tawaran bisa disontek.
3. Tidak ada alasan untuk kembali besok.

V1.1 menambal ketiganya tanpa backend dan tanpa biaya. Fitur di sini juga jadi fondasi untuk monetisasi nanti (lihat `MONETISASI.md`).

## Current behavior (V1)

- `index.html` tidak punya `og:image` atau `twitter:card`.
- Harga modal (`floor`) tidak pernah diperlihatkan, bahkan setelah lapak selesai.
- "Ulangi pasar ini" dan tombol pasar harian bisa dipakai berkali-kali. `daily[code]` hanya menyimpan skor tertinggi.
- Teks "Tantang teman" cuma satu kalimat berisi persen, gelar, dan link.
- Tidak ada streak dan tidak ada info kapan pasar berikutnya buka.

## New behavior

### D1. Preview link
- D1.1 The system shall menyediakan `og.png` 1200×630 di root situs, dibuat dari kode (`tools/og.mjs`), memakai gaya visual game: terpal, kardus, spidol, dan struk.
- D1.2 `index.html` shall memuat `og:type`, `og:url`, `og:image` (URL absolut), `og:image:width/height`, `og:image:alt`, `twitter:card=summary_large_image`, dan `link rel=canonical`. URL dasarnya diatur di satu konstanta build (`SITE_URL`, default `https://tawar-dong.pages.dev/`).

### D2. Bongkar harga modal
- D2.1 When lapak berakhir, the system shall menampilkan harga modal pedagang beserta satu kalimat vonis:
  - deal: "Modal dia {F}. Lo bayar {selisih} di atas modal." Kalau selisihnya 0: "Pas di modal. Pedagang cuma dapet capek."
  - diusir/ditinggal: "Modal dia {F}. Tawaran terakhir lo {last}, kurang {selisih}."
- D2.2 Struk di layar shall menampilkan modal tiap lapak. Struk PNG dan teks share shall **tidak** memuat modal (lihat D4).

### D3. Satu percobaan resmi per pasar
- D3.1 The system shall menyimpan hasil pertama yang selesai per kode pasar sebagai **skor resmi**: persen, gelar, dan baris hasil tanpa harga.
- D3.2 When pemain memulai pasar yang sudah punya skor resmi, the system shall menjalankannya sebagai **latihan**: HUD menampilkan label "Latihan", hasilnya tidak mengubah skor resmi, rekor, maupun streak.
- D3.3 When pemain menekan "Masuk pasar hari ini" setelah pasar hari ini selesai, the system shall menampilkan struk resmi hari ini (tanpa main ulang), plus pilihan "Latihan di pasar ini" dan "Main bebas".
- D3.4 Link tantangan dan teks share shall selalu memakai skor resmi pasar itu. Struk latihan shall diberi tanda "Latihan, nggak dihitung" dan menampilkan skor resmi pemain di bawahnya.
- D3.5 Kalau permainan ditinggal di tengah (reload/tutup tab), tidak ada skor resmi yang tercatat. Percobaan berikutnya tetap bisa jadi skor resmi. Keputusan ini sengaja: memaksa "kalah" karena reload lebih merugikan pemain jujur yang koneksinya putus dibanding mencegah segelintir pemain yang curang.
- D3.6 Hasil resmi disimpan maksimal 60 kode pasar terakhir supaya localStorage tidak terus membesar.

### D4. Teks hasil tanpa bocoran
- D4.1 "Tantang teman" shall menyalin teks multi-baris:
  ```
  Tawar Dong, Pasar 22 Des 2026
  Lapak 1 ■■□□ deal, 3x nawar
  Lapak 2 ✕ diusir
  Lapak 3 ■□□□ deal, 5x nawar
  Hemat 33%: Pembeli Lumayan Galak
  Streak 4 hari
  Kalahin gw: <url tantangan>
  ```
  Kotak = sisa kesabaran (■) dari total (□). Tidak ada harga rupiah, modal, maupun persen per lapak.
- D4.2 Baris streak hanya muncul untuk pasar harian dengan streak ≥ 2.

### D5. Streak dan hitung mundur
- D5.1 The system shall menghitung streak = jumlah hari berturut-turut (tanggal lokal) dengan skor resmi pasar harian, berakhir di hari ini atau kemarin.
- D5.2 Layar mulai dan struk harian shall menampilkan streak (kalau ≥ 1) dan hitung mundur ke pasar berikutnya (00.00 lokal), diperbarui tiap detik hanya saat layar itu terlihat.
- D5.3 When hitung mundur mencapai 0 saat layar mulai terbuka, the system shall memperbarui tombol dan status tanpa reload.

### D6. Slot dukungan (fondasi monetisasi, nonaktif)
- D6.1 `src/config.js` shall berisi `SUPPORT_URL`, `SUPPORT_LABEL`, dan `SPONSOR` (default kosong/null).
- D6.2 Where `SUPPORT_URL` terisi, layar struk shall menampilkan satu link teks kecil di bawah tombol (misalnya "Sawer pedagangnya di Saweria"), dibuka di tab baru dengan `rel="noopener"`. Link ini tidak pernah tampil di tengah permainan.
- D6.3 Where `SPONSOR` terisi (`{name, line}`), layar mulai shall menampilkan baris "Pasar hari ini disponsori {name}", dan `line` boleh dipakai sebagai kalimat pembuka satu pedagang. Kosong = tidak ada yang tampil.
- D6.4 Kedua slot ini disiapkan dulu dan baru diisi setelah syarat traffic di `MONETISASI.md` terpenuhi.

## Perubahan batasan

- R12.1 (tanpa request jaringan) **tetap berlaku untuk kode game**. Tambahan: analitik boleh disuntikkan oleh platform hosting (Cloudflare Pages → Web Analytics, tanpa cookie). Kode game tidak memuat skrip analitik sendiri.
- R12.2 diubah dari "tanpa analitik" menjadi "tanpa analitik yang memakai cookie atau melacak individu. Cloudflare Web Analytics yang diaktifkan dari dashboard diperbolehkan."
- R12.4 batas ukuran tetap < 250 KB untuk `index.html`. `og.png` file terpisah, < 300 KB.

## Success criteria

- Tes e2e V1 tetap lolos, plus:
  - meta OG/Twitter ada, `og.png` 1200×630 valid.
  - modal tampil setelah deal dan setelah diusir, dan tidak ada di teks share maupun PNG struk.
  - permainan kedua di pasar yang sama berlabel latihan dan skor resmi tidak berubah walau hasil latihan lebih tinggi.
  - "Masuk pasar hari ini" setelah selesai membuka struk resmi.
  - teks share multi-baris tidak memuat "Rp".
  - streak terhitung benar untuk riwayat buatan (kemarin + hari ini = 2, ada bolong = reset).
  - slot dukungan tersembunyi saat config kosong dan tampil saat diisi.
- Tidak ada error console. Tidak ada scroll di 5 viewport.

## Out of scope (deferred)

- Persentil global harian ("lebih sadis dari 82% pemain"): butuh Pages Functions + KV. Tunggu traffic dan anti-cheat skor dasar.
- Kejadian acak harian, koleksi gelar, kalimat pedagang 10+ per jenis, pedagang yang ingat tawaran: konten V1.2.
- Iklan: lihat syarat di `MONETISASI.md`.
