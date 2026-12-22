# Spec Delta: Tawar Dong V2, online

Status: implemented

Mengubah: V1.1 (`requirements.md` + `SPEC-delta-v1.1.md`). Requirement yang tidak disebut di sini tetap berlaku. Yang paling penting tetap: **game harus bisa dimainkan penuh tanpa server**.

## Objective

V1.1 seluruhnya jalan di HP pemain. Versus cuma angka di link, dialog cuma dari kolam kalimat tetap, dan semua pedagang terasa mirip. V2 menambahkan lima hal:

1. **Pedagang AI.** Dialog ditulis model bahasa sesuai karakter pedagang. Angka (harga, modal, kesabaran, deal) tetap 100% dari engine deterministik.
2. **Versus asinkron.** Duel lewat link dengan hasil per lapak, menang/kalah/seri, dan rematch.
3. **Papan peringkat harian dan mingguan**, divalidasi server.
4. **Pedagang dengan strategi harga yang beda**, bukan cuma beda nama.
5. **Tingkat kesulitan** Santai / Normal / Sadis, dengan papan peringkat terpisah.

## Keputusan arsitektur

| Keputusan | Pilihan | Alasan |
|---|---|---|
| Backend | Cloudflare Pages Functions (`functions/`) | Sudah di Cloudflare Pages, gratis, satu deploy dengan frontend |
| Penyimpanan | **D1** (binding `DB`) | Papan peringkat butuh query terurut (`ORDER BY`, `SUM` mingguan) dan tulis yang konsisten. KV tidak bisa mengurutkan, eventual consistent, dan free tier-nya cuma 1.000 tulis/hari. D1 free: 5 juta baca dan 100 ribu tulis per hari |
| Skema | Dibuat otomatis (`CREATE TABLE IF NOT EXISTS`) di request pertama | User tidak perlu menjalankan migrasi. `functions/schema.sql` disertakan sebagai referensi |
| Versus | **Asinkron lewat link duel** | Real-time butuh WebSocket yang tahan lama. Di Cloudflare itu Durable Objects, di luar Pages Functions biasa dan tidak masuk free tier yang sama. Tawar-menawar juga giliran per pemain, jadi asinkron dengan "hantu" lawan per lapak sudah terasa versus |
| AI | Megaseek, `https://api.megaseek.dev/v1`, model `deepseek-v4.1-flash`, format chat completions | Ditentukan user |

## Alur AI (hemat token)

Batas provider: 10 req/menit, 3 concurrent, 100 juta token total.

- **AI tidak dipanggil per tawaran.** Satu panggilan menghasilkan **paket dialog untuk satu pedagang** (±17 kalimat untuk 11 jenis reaksi) dalam satu tingkat kesulitan.
- Kalimat memakai placeholder `{harga}`, `{tawar}`, `{last}`, `{barang}`. Engine mengisi angka saat main, jadi **AI tidak pernah melihat atau menentukan harga maupun modal**. Kalimat yang mengandung angka ditolak.
- Paket di-cache per `(pedagang, kesulitan, tanggal WIB)`. Maksimum 6 pedagang × 3 kesulitan = **18 panggilan per hari**, berapa pun jumlah pemainnya. Pedagang dapat "omongan baru" tiap hari.
- Cache bertingkat: D1 (`ai_lines`), lalu Cache API, lalu memori isolate.
- Batas laju: penghitung global per menit di D1, maksimum 8/menit (sisa ruang dari batas 10). Per isolate maksimum 2 panggilan bersamaan, dan kunci `pending` di D1 mencegah dua isolate membuat paket yang sama.
- Satu request `/api/lines` hanya boleh memicu **satu** pembuatan paket. Pedagang lain dapat `retryAfter`, dan klien mencoba lagi maksimal 2 kali.
- Timeout ke provider 8 detik. `max_tokens` 700.
- **Fallback:** game langsung jalan dengan dialog lokal. Paket AI dipakai mulai reaksi berikutnya setelah sampai. Gagal, lambat, 429, secret kosong, atau Functions tidak ada = dialog lokal, tanpa error di layar.
- Data yang dikirim ke provider: persona pedagang, nama jenis reaksi, aturan format. Tidak ada data pemain, nama, IP, atau angka.

## Requirements

### O1. Status online yang jujur
- O1.1 Saat memuat, klien memanggil `GET /api/status` dengan timeout 2,5 detik.
- O1.2 Layar mulai menampilkan satu baris status:
  - "Online: pedagang AI + papan peringkat" (AI dan DB ada)
  - "Online: papan peringkat. Dialog pedagang lokal." (DB saja)
  - "Online: pedagang AI. Papan peringkat belum dipasang." (AI saja)
  - "Offline: dialog lokal, skor cuma di HP lo." (tidak ada server)
- O1.3 Tombol yang butuh server (Papan peringkat, duel online) tetap terlihat saat offline, tapi menjelaskan statusnya saat ditekan. Tidak ada tombol yang diam saja.

### O2. Pedagang AI
- O2.1 `POST /api/lines {sellers:[id], diff}` mengembalikan `{packs:{id:{kind:[kalimat]}}, source:{id:'ai'|'cache'|'local'}, retryAfter?}`.
- O2.2 Validasi server per kalimat: 6–110 karakter, tanpa angka, tanpa URL, tanpa `<>`, placeholder hanya dari daftar di atas, `counter`/`stuck`/`cbFloor`/`cbCounter` wajib memuat `{harga}`, lolos filter kata kasar. Jenis reaksi tanpa kalimat valid tidak dikirim.
- O2.3 Klien mencampur kalimat AI dengan kalimat lokal milik pedagang itu. Pemilihan kalimat tidak memengaruhi hasil tawar-menawar (RNG dialog terpisah dari RNG keputusan).
- O2.4 HUD menampilkan sumber dialog pedagang ("AI" atau "lokal") secara kecil.

### O3. Karakter pedagang
- O3.1 Tiap pedagang punya persona (gaya bahasa, logat, sifat) yang dipakai di prompt AI **dan** di kalimat lokalnya.
- O3.2 Tiap pedagang punya strategi harga yang beda di engine:

| Pedagang | Sifat | Strategi |
|---|---|---|
| Bu Sum | sabar, halus | kesabaran tinggi, turun pelan tapi rutin |
| Mas Dodi | gengsian | gampang tersinggung, turun maksimal 12% harga buka per langkah, jarang manggil balik |
| Pak Darto | irit bicara | pelit turun, tapi cepat deal begitu tawaran di atas modal |
| Mbak Rini | drama | kesabaran tipis, tapi "pura-pura pergi" hampir selalu dipanggil balik |
| Bang Udin | jago jualan | harga buka dimahalin, langkah pertama turun besar, lalu keras kepala |
| Bu Wati | baperan | hinaan memotong kesabaran 3, tapi cepat luluh kalau tawaran naik |

### O4. Kesulitan
- O4.1 Tiga tingkat. Normal = perilaku V1.1 ditambah strategi O3.2.

| Parameter | Santai | Normal | Sadis |
|---|---|---|---|
| Kesabaran | +1 | 0 | −1 (min 2) |
| Rasio modal | −0,05 | 0 | +0,06 |
| Ambang hina | ×0,85 | ×1 | ×1,12 |
| Peluang deal di atas modal | +0,10 | 0 | −0,08 |
| Pelit turun (stub) | −0,05 | 0 | +0,08 |
| Peluang dipanggil balik | +0,15 | 0 | −0,12 |
| Licik | – | – | dihina = harga naik 5%. Pedagang bisa ngaku "mentok" padahal belum |

- O4.2 Barang, pedagang, dan harga buka sama di ketiga tingkat (seed sama). Hanya modal dan perilaku yang berubah.
- O4.3 Skor resmi lokal, papan peringkat, dan duel dipisah per tingkat. Link tantangan membawa `d=<tingkat>`.

### O5. Sesi dan validasi skor
- O5.1 Saat pasar dimulai dan server online, klien meminta tiket `POST /api/session {code, diff, pid}` tanpa memblokir permainan.
- O5.2 Klien mencatat semua langkah (`[lapak, 'o', nominal]` atau `[lapak, 'w']`).
- O5.3 Server **memutar ulang** langkah dengan engine yang sama untuk menghitung hasil. Persen dari klien tidak dipakai.
- O5.4 Ditolak kalau: tiket tidak ada, sudah dipakai, kedaluwarsa (> 2 jam), terlalu cepat (< 1,5 detik + 0,3 detik × jumlah langkah; UI sendiri butuh 0,38 detik per reaksi), lebih dari 60 langkah, lapak belum selesai, atau kode/tingkat beda dengan tiket.
- O5.5 `pid` = UUID acak di localStorage. IP disimpan hanya sebagai hash SHA-256 untuk batas laju (sesi 30/menit, skor 10/menit, duel 10/menit per IP).

### O6. Papan peringkat
- O6.1 Hanya pasar harian. Kode harus tanggal WIB hari ini atau kemarin.
- O6.2 Satu entri per `(pid, kode, tingkat)`, entri pertama yang menang.
- O6.3 `GET /api/board?scope=daily|weekly&diff=...` mengembalikan maksimal 50 baris dan peringkat pemain sendiri (`pid`).
  - Harian: urut persen, lalu waktu submit lebih awal.
  - Mingguan (Senin–Minggu WIB): jumlah persen harian, jadi main tiap hari lebih menguntungkan dari satu skor bagus.
- O6.4 Nama: 3–16 karakter `[A-Za-z0-9 ._-]`. Ditolak kalau mengandung kata kasar (dengan normalisasi leet 0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a) atau meniru admin. Ditampilkan dengan `textContent`.
- O6.5 Tanpa binding DB: `/api/board` dan `/api/score` mengembalikan 503 `{error:'no_db'}`, dan UI menulis "Papan peringkat belum dipasang di server ini."

### O7. Duel
- O7.1 `POST /api/duel` membuat duel dari hasil yang sudah tervalidasi. Mengembalikan `{id}` (8 karakter).
- O7.2 Link `?duel=<id>`. Penerima melihat "{nama} nantang lo di {pasar} ({tingkat}). Dia hemat X%." lalu "Terima duel".
- O7.3 Saat penerima main, setelah tiap lapak selesai tampil **hantu lawan**: "Dia: deal Rp45.000, 3x nawar" atau "Dia: diusir". Data lawan dikirim utuh saat duel dibuka, tapi klien hanya menampilkan lapak yang sudah lo selesaikan. Hasil lawan sudah final, jadi membacanya lebih awal tidak memberi keuntungan curang selain yang sudah bisa didapat dari melihat struk teman.
- O7.4 Hasil: tabel per lapak (harga lo vs dia), vonis menang/kalah/seri, dan tombol **Rematch** yang membuat duel baru di pasar bebas baru dengan peran terbalik.
- O7.5 Pembuat duel yang membuka link sendiri melihat "Nunggu lawan" atau hasilnya.
- O7.6 Satu duel = satu penantang. Kalau sudah dimainkan, link menampilkan hasil saja.
- O7.7 Offline: "Tantang teman" memakai link `?p&t&d` V1.1.

## Success criteria

- Tes V1.1 tetap lolos di mode offline (server statis tanpa Functions).
- Tes online melawan `wrangler pages dev` + D1 lokal + server palsu Megaseek:
  - status online akurat untuk 4 kombinasi
  - paket AI tervalidasi (kalimat berangka dibuang), di-cache (panggilan kedua tidak menyentuh provider), dan provider gagal/lambat/429 menghasilkan fallback lokal tanpa error
  - rate limit global per menit ditaati
  - skor dihitung ulang server, skor palsu dan langkah terlalu cepat ditolak, nama kasar ditolak, entri kedua ditolak
  - papan harian/mingguan urut benar
  - duel: buat → terima → hantu per lapak → vonis → rematch
- Tes engine: tiga tingkat menghasilkan modal berbeda dengan barang sama, Sadis lebih sulit (rata-rata hemat maksimal lebih kecil dari Normal, Normal lebih kecil dari Santai di 200 pasar), strategi tiap pedagang berpengaruh.
- Secret tidak ada di repo maupun di `index.html`.

## Out of scope (deferred)

- Real-time versus (Durable Objects).
- Garam rahasia server pada seed untuk mencegah pemain menghitung langkah optimal secara offline. Engine terbuka, jadi pemain yang niat bisa mencoba urutan tawaran di konsolnya. Validasi replay mencegah skor palsu, bukan skor yang "dilatih". Ini dicatat sebagai batasan anti-cheat.
- Moderasi nama manual (tombol lapor).
