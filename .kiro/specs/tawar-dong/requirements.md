# Requirements: Tawar Dong — V2

V2 (online): pedagang AI, duel, papan peringkat, strategi pedagang, tingkat kesulitan. Lihat `SPEC-delta-v2-online.md`. Game tetap harus jalan penuh tanpa server.

V1.1 menambahkan preview link, bongkar modal, skor resmi sekali per pasar, teks share tanpa bocoran, streak, dan slot monetisasi nonaktif. Detail dan perubahan R12.1/R12.2/R12.4 ada di `SPEC-delta-v1.1.md`.

Skill yang dipakai: `spec-driven-development` (requirements → design → tasks) dan `planning-and-task-breakdown` (urutan task + checkpoint). User meminta kerja otonom, jadi gate persetujuan manusia diganti dengan pencatatan asumsi di bawah.

## Objective

Game web satu layar tentang tawar-menawar di pasar. Pedagang membuka harga, pemain menggeser nominal tawaran dan menekan "Tawar". Setiap pedagang punya harga modal rahasia dan batas sabar. Satu sesi berisi tiga lapak. Hasil akhirnya struk belanja yang bisa dibagikan, plus link tantangan supaya teman memainkan pasar yang sama.

Target pemain: pengguna HP Indonesia yang membuka link dari chat atau medsos dan langsung main tanpa instruksi.

Sukses V1: orang asing paham cara main dalam 3 detik, menyelesaikan satu sesi dalam 1–3 menit, dan bisa mengirim struk atau link tantangan dengan satu tap.

## Asumsi

1. Browser modern (Chrome/Safari/Firefox dua versi terakhir). Tidak mendukung IE.
2. Tanggal pasar harian memakai tanggal lokal perangkat pemain.
3. Tidak ada leaderboard global karena tidak ada backend. Perbandingan antarteman lewat link tantangan.
4. Font di-embed sebagai base64 di `index.html` supaya file benar-benar mandiri dan jalan offline.
5. Pinch-zoom tetap diizinkan demi aksesibilitas. Yang dicegah hanya double-tap zoom, scroll halaman, dan pull-to-refresh.

## Glosarium

- **Lapak**: satu ronde, satu pedagang, satu barang.
- **Harga buka (P0)**: harga pertama yang disebut pedagang.
- **Harga minta (A)**: harga yang diminta pedagang saat ini. Turun setiap kali pedagang menawar balik.
- **Harga modal (F)**: batas bawah rahasia. Pedagang tidak pernah menjual di bawah F.
- **Kesabaran**: jumlah langkah tersisa sebelum pemain diusir.
- **Kode pasar**: seed yang menentukan barang, pedagang, harga, dan keacakan reaksi. Pasar harian memakai `YYYYMMDD`. Main bebas memakai `B` + 5 karakter.

## User stories dan acceptance criteria (EARS)

### R1. Layar mulai

Sebagai pemain baru, gw mau langsung paham ini game apa dan mulai dengan satu tap.

- R1.1 The system shall menampilkan judul, satu kalimat aturan main (maksimal 12 kata), tombol utama "Masuk pasar hari ini", dan tombol sekunder "Main bebas".
- R1.2 When pemain punya skor tersimpan, the system shall menampilkan rekor hemat terbaik dan hasil pasar hari ini bila sudah dimainkan.
- R1.3 When URL berisi parameter tantangan yang valid (`p` dan `t`), the system shall menampilkan banner "Temen lo hemat {t}% di pasar ini. Kalahin." dan tombol utama memainkan kode pasar `p`.
- R1.4 If parameter URL tidak valid, then the system shall mengabaikannya dan menampilkan layar mulai biasa.

### R2. Gameplay loop

Sebagai pemain, gw mau menawar barang serendah mungkin tanpa diusir.

- R2.1 When lapak dimulai, the system shall menampilkan pedagang, barang, harga buka, dan kalimat pembuka pedagang.
- R2.2 The system shall menyediakan slider nominal tawaran dari Rp1.000 sampai harga buka, dengan langkah Rp1.000, plus penanda posisi harga minta saat ini.
- R2.3 When pemain menekan "Tawar", the system shall menilai tawaran O terhadap A, F, dan tawaran sebelumnya, lalu menampilkan reaksi pedagang (kalimat + ekspresi wajah) dalam 600 ms.
- R2.4 When O ≥ A, the system shall menutup transaksi di harga O. If O > A, then pedagang mengomentari bahwa pemain membayar lebih mahal dari harga yang diminta.
- R2.5 When F ≤ O < A, the system shall menerima tawaran dengan peluang yang naik saat O mendekati A, atau menawar balik dengan harga minta baru di antara O dan A yang tidak pernah di bawah F.
- R2.6 When O < F, the system shall menawar balik (tidak menerima) dan mengurangi kesabaran 1.
- R2.7 When O di bawah ambang hina pedagang, the system shall menampilkan reaksi tersinggung, mengurangi kesabaran 2, dan tidak menurunkan harga minta.
- R2.8 When O lebih rendah dari tawaran sebelumnya, the system shall menampilkan reaksi curiga dan mengurangi kesabaran 2.
- R2.9 When O sama dengan tawaran sebelumnya, the system shall menampilkan reaksi "diulang-ulang" dan mengurangi kesabaran 1.
- R2.10 When tawaran ditawar balik (tidak diterima) dan bukan kasus R2.7–R2.9, the system shall mengurangi kesabaran 1.
- R2.11 When kesabaran mencapai 0, the system shall mengakhiri lapak sebagai "Diusir" tanpa barang.
- R2.12 When kesabaran tinggal 1, the system shall memberi peringatan lewat kalimat pedagang dan tampilan meter.
- R2.13 When pedagang menawar balik dengan selisih ≤ Rp2.000 dari O, the system shall menerima O.

### R3. Pura-pura pergi

Sebagai pemain nekat, gw mau bisa pura-pura pergi buat maksa harga.

- R3.1 The system shall menampilkan tombol "Pura-pura pergi" setelah pemain menawar minimal satu kali.
- R3.2 When pemain pura-pura pergi dan tawaran terakhir ≥ F, the system shall memanggil pemain balik dan menutup transaksi di harga tawaran terakhir.
- R3.3 When tawaran terakhir ≥ 0,9 × F dan < F, the system shall memanggil pemain balik dengan harga minta = F dan mengurangi kesabaran 1 (minimal tersisa 1).
- R3.4 When tawaran terakhir < 0,9 × F, the system shall memanggil balik hanya dengan peluang sesuai sifat pedagang. Jika tidak dipanggil, lapak berakhir "Ditinggal" tanpa barang.

### R4. Akhir lapak dan sesi

- R4.1 When lapak berakhir, the system shall menampilkan cap hasil ("DEAL" + harga, atau "DIUSIR"/"DITINGGAL") dan tombol "Lapak berikutnya" atau "Lihat struk" pada lapak ketiga.
- R4.2 When tiga lapak selesai, the system shall menghitung persen hemat = total (P0 − harga deal) ÷ total P0 untuk ketiga lapak, dengan lapak gagal dihitung hemat 0.
- R4.3 The system shall memberi gelar berdasarkan persen hemat, jumlah lapak gagal, dan kasus bayar lebih mahal.
- R4.4 The system shall menampilkan struk berisi kode pasar, tanggal, tiga baris barang (harga buka, harga deal atau status gagal), total hemat dalam rupiah dan persen, serta gelar.
- R4.5 When hasil berasal dari link tantangan, the system shall menampilkan apakah pemain menang, seri, atau kalah dari angka teman.

### R5. Fitur shareable

- R5.1 When pemain menekan "Bagikan struk", the system shall membuat PNG struk di canvas dan membagikannya lewat Web Share API (dengan file) bila tersedia, atau mengunduh PNG bila tidak.
- R5.2 When pemain menekan "Tantang teman", the system shall menyalin teks hasil + URL `?p={kode}&t={persen}` ke clipboard dan menampilkan konfirmasi "Link tantangan tersalin".
- R5.3 If clipboard API gagal, then the system shall memakai fallback `execCommand('copy')`, dan bila itu juga gagal, menampilkan teks untuk disalin manual.
- R5.4 The system shall menghasilkan pasar yang identik (barang, pedagang, P0, F, dan reaksi untuk urutan tawaran yang sama) untuk kode pasar yang sama di perangkat mana pun.

### R6. Restart dan penyimpanan lokal

- R6.1 The system shall menyediakan "Main lagi (pasar baru)" dan "Ulangi pasar ini" di layar struk.
- R6.2 When sesi selesai, the system shall menyimpan rekor terbaik dan hasil terbaik per kode pasar harian di localStorage.
- R6.3 If localStorage tidak tersedia, then the system shall tetap bisa dimainkan tanpa menyimpan, tanpa error.

### R7. Kontrol

- R7.1 The system shall mendukung sentuh, mouse, dan keyboard untuk semua aksi.
- R7.2 Keyboard: ←/→ = ±Rp1.000, Shift+←/→ atau PageUp/PageDown = ±Rp10.000, Enter = Tawar, P = pura-pura pergi, M = suara, Enter/Spasi pada tombol fokus.
- R7.3 The system shall menampilkan fokus keyboard yang terlihat di semua kontrol.
- R7.4 Semua target sentuh minimal 44 × 44 px CSS.

### R8. HUD

- R8.1 While bermain, the system shall menampilkan nomor lapak (1/3), meter kesabaran, harga minta saat ini, dan nominal tawaran yang sedang dipilih dalam ukuran besar.

### R9. Responsif satu layar

- R9.1 The system shall muat dalam satu viewport tanpa scroll di 360×640 portrait, 640×360 landscape, 390×844, 768×1024, dan 1440×900.
- R9.2 The system shall mencegah scroll halaman, overscroll/pull-to-refresh, dan double-tap zoom.
- R9.3 When ukuran atau orientasi berubah, the system shall menata ulang layout tanpa reload dan tanpa kehilangan state.

### R10. Gerak dan suara

- R10.1 Where `prefers-reduced-motion: reduce`, the system shall mematikan getar layar, partikel, dan animasi cap, menggantinya dengan perubahan instan.
- R10.2 The system shall menyediakan efek suara sintetis WebAudio (tanpa file audio), default mati sampai pemain menyalakan, dengan tombol toggle yang statusnya tersimpan.
- R10.3 The system shall membuat AudioContext hanya setelah gesture pemain.

### R11. Aksesibilitas

- R11.1 Kalimat pedagang diumumkan lewat `aria-live="polite"`.
- R11.2 Slider memakai `<input type="range">` dengan label dan `aria-valuetext` dalam rupiah.
- R11.3 Kontras teks minimal 4.5:1 untuk teks biasa dan 3:1 untuk teks besar.

### R12. Batasan teknis

- R12.1 Deliverable utama satu `index.html` mandiri: CSS, JS, font, dan grafik di dalamnya. Tidak ada request jaringan saat runtime.
- R12.2 Tanpa backend, tanpa API berbayar, tanpa analitik yang memakai cookie atau melacak individu (V1.1: Cloudflare Web Analytics dari dashboard diperbolehkan).
- R12.3 Semua grafik prosedural (SVG/canvas dari kode). Tidak ada aset dari game lain.
- R12.4 Ukuran `index.html` di bawah 250 KB.

## Success criteria

- Tes headless: alur mulai → 3 lapak → struk → tantang teman (clipboard terisi URL valid) → bagikan (PNG terbentuk) → main lagi, tanpa error console.
- Determinisme: dua run dengan kode pasar dan urutan tawaran yang sama menghasilkan struk identik.
- Tidak ada scroll (`scrollHeight ≤ innerHeight`) di kelima viewport R9.1.
- Tawaran lebih rendah menghasilkan persen hemat lebih tinggi bila deal terjadi.

## Out of scope (deferred)

- Leaderboard global: butuh backend.
- Mode suara/mic untuk menawar: izin mikrofon menambah friksi.
- Lebih dari 3 lapak atau tingkat kesulitan: tunggu data apakah 3 lapak terasa pas.
- Bahasa Inggris: target V1 pemain Indonesia.
