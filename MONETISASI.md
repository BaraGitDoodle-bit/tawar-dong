# Rencana monetisasi Tawar Dong

Dokumen kerja, bukan janji pendapatan. Semua angka target di bawah adalah ambang keputusan yang gw pilih sendiri, bukan data pasar. Ubah begitu ada data asli.

## Kenapa orang balik dan kenapa orang share

| Loop | Pemicu | Yang sudah ada (V1.1) |
|---|---|---|
| Harian | Pasar baru tiap 00.00, satu kesempatan resmi, streak | hitung mundur, streak, skor resmi sekali per pasar |
| Sosial | Teman kirim skor, lo pengin ngalahin di pasar yang sama | link tantangan `?p&t`, teks share tanpa bocoran, preview link bergambar |
| Belajar | Modal dibongkar setelah lapak, jadi main berikutnya lebih pintar | kalimat "Modal dia Rp40.000. Lo bayar Rp15.000 di atas modal." |
| Latihan | Habis kalah, mau coba lagi tanpa merusak skor resmi | mode latihan berlabel |

Urutannya penting. Uang datang dari perhatian yang berulang. Tanpa pemain yang balik besoknya, slot sponsor dan iklan nggak ada harganya.

## Tahap 0: sekarang (Rp0, sudah jalan)

- Hosting Cloudflare Pages gratis, tanpa backend.
- **Aktifkan Cloudflare Web Analytics** dari dashboard Pages (Settings → Web Analytics). Gratis, tanpa cookie, tanpa ubah kode. Spec V1.1 sudah mengizinkannya.
- Slot donasi dan sponsor sudah ada di `src/config.js` tapi masih kosong. Jangan diisi dulu. Meminta sawer sebelum orang suka sama game-nya bikin kesan buruk.
- Fokus: distribusi. Bagikan link tantangan harian ke grup WA, Threads, dan TikTok. Untuk TikTok cukup rekaman layar tanpa wajah, misalnya "gw ditawar balik pedagang sadis".

## Tahap 1: donasi (setelah ada pemain yang balik)

**Syarat buka** (dari Cloudflare Web Analytics, rata-rata 14 hari):
- ≥ 300 kunjungan per hari, dan
- komentar atau DM organik dari orang yang bukan teman dekat (tanda game-nya disukai, bukan cuma dibuka).

**Caranya:**
- Bikin akun Saweria atau Trakteer (gratis, potongan per transaksi). Isi `SUPPORT_URL`. Linknya cuma muncul kecil di layar struk, tidak pernah di tengah permainan.
- Ekspektasi realistis: donasi biasanya datang dari sebagian kecil pemain setia, nominalnya kecil. Anggap ini validasi ("ada yang mau bayar") lebih dari sumber penghasilan.

## Tahap 2: sponsor lapak (aset utama yang paling cocok)

Tawar Dong punya satu kelebihan yang jarang dimiliki game kecil: isinya sudah barang dagangan. Brand bisa masuk sebagai **barang atau pedagang di pasar harian**, tanpa iklan yang mengganggu.

**Syarat buka:**
- ≥ 1.000 kunjungan per hari, rata-rata 14 hari.
- Ada bukti retensi: streak ≥ 3 hari muncul di teks share yang lo lihat beredar, atau kunjungan harian stabil tanpa promosi baru.

**Produk yang ditawarkan:**
- "Pasar hari ini disponsori {brand}" di layar mulai, plus satu kalimat pembuka pedagang dari brand (`SPONSOR` di config, sudah jadi).
- Tahap berikut (butuh kode): barang sponsor jadi salah satu dari 3 lapak hari itu, dengan gambar SVG buatan sendiri.
- Target pembeli pertama: UMKM dan brand lokal yang sudah aktif di TikTok/IG, misalnya toko kaos, kuliner, atau marketplace kecil. Tawarkan paket per hari atau per minggu. Harga ditentukan setelah ada angka kunjungan harian yang bisa ditunjukkan. Jangan pasang harga publik dulu.
- Transparansi: selalu tulis "disponsori", jangan disamarkan jadi konten biasa.

## Tahap 3: kosmetik dan premium (setelah komunitas terbentuk)

Opsi, jangan dikerjakan sebelum tahap 2 jalan:
- Tema pasar (pasar malam, pasar subuh, pasar Lebaran) dibuka lewat donasi. Bisa memakai kode buka manual tanpa backend.
- Paket "pasar mingguan" berisi 7 pasar tematik, dijual sebagai link khusus.
- Event musiman bersponsor (Ramadan, Harbolnas 12.12) dengan pedagang dan barang khusus.

Yang **tidak** gw rekomendasikan: paywall untuk pasar harian. Pasar harian itu sumber traffic. Kalau dikunci, loop share-nya mati.

## Tahap 4: iklan (paling akhir)

**Syarat buka:**
- ≥ 5.000 kunjungan per hari stabil selama sebulan, dan
- semua opsi di atas sudah dicoba.

Alasannya: pendapatan iklan display untuk traffic Indonesia per seribu tayang biasanya kecil, sementara iklan memperberat halaman dan merusak kesan "satu layar langsung main". Kalau dipasang, batasi ke layar struk saja, satu unit, dan jangan pernah di layar main. Iklan reward ("tonton iklan buat latihan tambahan") juga tidak cocok, karena latihan memang gratis.

Versi Play Store (bungkus PWA lewat TWA) baru masuk akal di tahap ini, karena biaya akun developer Google sekali bayar dan butuh perawatan rilis.

## Metrik yang dipantau

| Metrik | Sumber | Kenapa penting |
|---|---|---|
| Kunjungan harian | Cloudflare Web Analytics | ambang tiap tahap |
| Rasio kunjungan dari referrer chat/sosial vs langsung | Cloudflare Web Analytics (referrer) | menunjukkan loop share bekerja |
| Kunjungan yang datang ke halaman dengan `?p=` | Cloudflare Web Analytics (path, kalau query tercatat) atau dicek manual dari link yang beredar | konversi tantangan |
| Streak yang terlihat di teks share yang beredar | observasi manual di grup/medsos | proxy retensi tanpa backend |
| DM/komentar organik | IG/Threads/TikTok | tanda game disukai, syarat tahap 1 |

Belum bisa diukur tanpa backend: persentase pemain yang menyelesaikan 3 lapak, retensi D1/D7 per pemain, dan berapa link tantangan yang disalin. Kalau angka ini dibutuhkan untuk menjual sponsor, langkah berikutnya adalah endpoint penghitung anonim di Cloudflare Pages Functions + KV (free tier), dengan spec delta sendiri.

## Urutan kerja produk berikutnya (V1.2, tanpa uang)

1. Kalimat pedagang 10+ per jenis reaksi supaya main ke-5 masih lucu.
2. Pedagang ingat tawaran lo dan menyindir kenaikan yang kecil.
3. Kejadian acak harian (hujan, tanggal tua, pedagang sebelah nimbrung) dari seed pasar.
4. Koleksi gelar 0/11 di layar mulai.
5. Persentil global harian, setelah anti-cheat skor dasar ada.

## Pembaruan V2 (online)

Yang berubah untuk monetisasi:
- **Data retensi sekarang ada.** Tabel `scores` di D1 berisi satu baris per pemain per pasar harian. Retensi D1/D7 bisa dihitung langsung dengan query (pemain yang muncul di hari X dan X+1), tanpa analitik pihak ketiga.
- **Duel = mesin distribusi.** Tiap duel yang diterima adalah satu pemain baru yang datang dari link. Pantau rasio `duels` yang punya `guest_pid` terhadap total duel (konversi undangan).
- **Papan mingguan** memberi alasan main tiap hari, karena skornya jumlah 7 hari.
- **Biaya AI tetap kecil.** Dialog dibuat per pedagang per tingkat per hari: maksimal 18 panggilan/hari, sekitar 1.200 token per panggilan, jadi sekitar 22 ribu token per hari berapa pun jumlah pemainnya. Kuota 100 juta token cukup bertahun-tahun pada pola ini.
- **Sponsor lapak makin masuk akal.** Persona pedagang sudah jadi data di engine, jadi "pedagang tamu" bersponsor tinggal menambah satu entri pedagang (persona, strategi, wajah SVG) untuk hari tertentu.

Metrik tambahan dari D1:

| Metrik | Query kasar |
|---|---|
| Pemain aktif harian | `SELECT COUNT(DISTINCT pid) FROM scores WHERE code = ?` |
| Retensi D1 | pemain di `code` hari ini yang juga ada di `code` kemarin |
| Konversi duel | `SELECT COUNT(*) FILTER (WHERE guest_pid IS NOT NULL) * 1.0 / COUNT(*) FROM duels` |
| Rematch | duel dengan `parent` tidak kosong |

Ambang tahap di atas tetap berlaku, tapi sekarang ukurlah dengan pemain aktif harian dari D1, bukan cuma kunjungan.
