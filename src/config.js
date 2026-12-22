/* Tawar Dong: konfigurasi monetisasi. Kosong = tidak tampil apa pun.
   Isi hanya setelah syarat di MONETISASI.md terpenuhi. */
(function (root) {
  'use strict';
  root.TawarDong = root.TawarDong || {};
  root.TawarDong.config = {
    // Link donasi, misalnya 'https://saweria.co/namakamu' atau 'https://trakteer.id/namakamu'.
    SUPPORT_URL: '',
    SUPPORT_LABEL: 'Sawer pedagangnya',
    // Sponsor pasar harian: { name: 'Nama Brand', line: 'Kalimat pembuka pedagang (boleh pakai {harga} dan {barang})' }
    SPONSOR: null
  };
})(window);
