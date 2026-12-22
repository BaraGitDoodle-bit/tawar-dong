# Brainstorm: eksperimen web satu layar

Skill yang dipakai: `brainstorming`. User meminta kerja otonom tanpa tanya-jawab, jadi gate persetujuan di skill itu dilewati sesuai permintaan user. Semua keputusan dicatat di sini sebagai keputusan sendiri, beserta alasannya.

## Batasan yang dipegang

- Hook kebaca dalam 3 detik, tanpa tutorial.
- Satu input utama (tap / drag / ketik / gerak).
- Ada momen "hah?!" yang bikin ketawa atau penasaran.
- Hasil akhir layak di-screenshot dan dibagikan, lebih dari sekadar angka skor.
- Bisa diulang: hasil beda tiap main, ada rekor, atau ada tantangan harian.
- Web statis, ramah HP, tanpa API berbayar, tanpa backend.
- Dicoret dari awal: tangkap/hindari objek (termasuk ide Luna Lahap sebelumnya), klon flappy/snake, kuis trivia, dan jiplakan game viral yang sudah dikenal (gambar lingkaran sempurna, tombol jangan dipencet, tahan 10 detik, dan sejenisnya).

## Ide

Skor 1–5 per kriteria. **Hook** = paham dalam 3 detik. **Share** = hasilnya pengin dikirim ke teman. **Replay** = alasan main lagi. **Eksekusi** = bisa dibuat polished sebagai satu file statis dalam satu sesi (5 = paling gampang).

| # | Ide | Input | Momen "hah?!" | Hasil yang dibagikan | Hook | Share | Replay | Eksekusi | Total |
|---|-----|-------|---------------|----------------------|-----:|------:|-------:|---------:|------:|
| 1 | **Tawar Dong**: pedagang pasar buka harga, lo geser nominal dan nawar. Tiap pedagang punya harga modal rahasia dan batas sabar. | drag nominal + tap "Tawar" | Pedagang ngambek, drama, atau malah manggil balik waktu lo pura-pura pergi | Struk belanja: harga buka vs harga deal, % hemat, gelar, link tantangan harian | 5 | 5 | 5 | 4 | **19** |
| 2 | **Gambar dari Ingatan**: bentuk acak muncul 1,5 detik lalu hilang, lo gambar ulang sekali tarikan | drag | Overlay gambar lo vs aslinya, biasanya meleset jauh | Overlay + % mirip | 4 | 4 | 4 | 4 | 16 |
| 3 | **Mie Tarik**: tarik mi sepanjang mungkin, ketegangan tak terlihat, mi putus dan nyabet layar | drag | Mi putus mendadak | Panjang dalam satuan absurd ("3 tali jemuran") | 5 | 3 | 4 | 3 | 15 |
| 4 | **Telepon Rusak RT**: ketik satu kalimat, kalimat itu diteruskan 8 tetangga yang salah dengar | ketik | Kalimat akhir jadi ngaco total | Rantai kalimat + tantangan tebak kalimat asli | 4 | 5 | 4 | 2 | 15 |
| 5 | **Tanda Tangan Dibaca**: gambar tanda tangan, "ahli grafologi" prosedural memberi vonis sifat | drag | Vonis sok serius dari data goresan (kecepatan, getar, putaran) | Sertifikat vonis | 5 | 4 | 2 | 4 | 15 |
| 6 | **Juru Parkir Batin**: drag mobil masuk celah sempit sambil juru parkir teriak "terus, terus" yang makin tidak bisa dipercaya | drag | Juru parkir bohong, mobil nyenggol | Jarak bemper dalam cm + gelar | 4 | 3 | 3 | 3 | 13 |
| 7 | **Kopi Tubruk Presisi**: tahan untuk menuang, ampas dan busa naik dengan ritme acak, harus berhenti pas di garis | tahan | Busa meluap tiba-tiba | Selisih mm | 5 | 2 | 3 | 4 | 14 |
| 8 | **Lipat Baju Toko**: swipe urutan lipatan secepat SPG mal | swipe | Baju kusut jadi bentuk aneh | Waktu + foto lipatan | 3 | 3 | 3 | 2 | 11 |
| 9 | **Lampu Merah Palsu**: tes refleks dengan sinyal tipuan (kuning kedip, klakson, abang ojol nyelonong) | tap | Kena tipu sinyal palsu | Waktu reaksi | 5 | 2 | 3 | 5 | 15 |
| 10 | **Kucing Penasihat**: ketik pertanyaan hidup, kucing jawab dengan gestur | ketik | Jawaban kucing tidak nyambung | Kartu jawaban | 4 | 3 | 2 | 4 | 13 |
| 11 | **Antre Sembako**: tahan posisi antrean dengan menggeser badan saat orang mau nyelak | drag | Orang nyelak pakai alasan absurd | Posisi akhir | 3 | 2 | 3 | 3 | 11 |

## Yang menang: Tawar Dong (19/20)

Alasannya:

1. **Hook paling kebaca.** "Kaos ini Rp150.000. Tawar." Semua orang Indonesia langsung paham aturannya tanpa tutorial, karena tawar-menawar sudah jadi pengalaman sehari-hari, bukan mekanik game baru yang harus dipelajari.
2. **Momen "hah?!" datang dari karakter, bukan dari efek.** Pedagang tersinggung kalau ditawar terlalu sadis, curiga kalau tawaran lo malah turun, pasrah kalau lo pura-pura pergi, atau membiarkan lo pergi beneran. Tiap jawaban ditulis dengan gaya ngomong pasar. Ini yang bikin orang screenshot percakapannya.
3. **Shareable beneran, bukan cuma skor.** Hasil akhirnya struk belanja (gambar PNG dibuat di canvas) berisi tiga barang, harga buka, harga deal, total hemat, dan gelar. Tombol "Tantang teman" menyalin teks + link `?h=<tanggal>&t=<persen>`. Teman yang membuka link itu dapat pasar yang sama persis (seed harian) dan banner "Temen lo hemat 63% di pasar ini. Kalahin."
4. **Replay alami.** Harga modal dan kesabaran pedagang rahasia, jadi main kedua selalu lebih pintar dari main pertama. Pasar harian sama untuk semua orang, jadi hasilnya bisa dibandingkan. Ada juga mode main bebas dengan seed acak.
5. **Eksekusi aman.** DOM + SVG, tanpa fisika, tanpa ML, tanpa server. Risiko terbesarnya kualitas tulisan dialog, dan itu bisa dikendalikan penuh di kode.

Yang kalah dan kenapa:

- **Gambar dari Ingatan** kuat tapi perlu algoritma kemiripan bentuk yang adil. Kalau penilaiannya terasa ngawur, orang berhenti main.
- **Telepon Rusak RT** paling lucu di atas kertas, tapi tanpa model bahasa hasilnya bergantung pada kamus mutasi buatan tangan. Hasil yang garing jauh lebih sering daripada yang lucu.
- **Mie Tarik** dan **Lampu Merah Palsu** seru dimainkan, tapi hasilnya cuma angka, jadi lemah untuk dibagikan.

## Keputusan desain awal (dicatat sebagai keputusan sendiri)

- Satu sesi = 3 lapak (3 barang). Satu barang saja terlalu cepat untuk dibilang "hasil", lima barang terlalu panjang untuk sekali main di HP.
- Input utama: geser nominal tawaran (slider besar), lalu tap "Tawar". Aksi kedua "Pura-pura pergi" sengaja dibuat lebih kecil. Aksi ini taruhan: bisa dapat harga bagus, bisa juga diusir.
- 2D (DOM + SVG), tanpa Three.js. Ide ini hidup dari wajah pedagang dan teks, 3D tidak menambah apa-apa.
- Bahasa: Indonesia santai gaya pasar.
- Nama "Tawar Dong" adalah nama buatan sendiri. Tidak ada nama, aset, atau teks yang diambil dari game lain.
