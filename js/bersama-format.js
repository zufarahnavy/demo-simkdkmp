/* =====================================================================
 * SIM KDKMP — bersama-format.js
 * Logika murni yang dipakai BERSAMA oleh browser, server GAS, dan uji Node:
 * format uang/tanggal, terbilang, penomoran, COA awal, setelan bawaan, menu.
 * Tanpa DOM, tanpa layanan GAS. Disalin ke backend sebagai Bersama_Format.gs.
 * ===================================================================== */
var SIM = SIM || {};
<<<<<<< HEAD
SIM.VERSI = '1.2.0';
=======
SIM.VERSI = '1.1.0';
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
/* Modul didaftarkan lalu dijalankan berurutan prioritas saat SIM.siapkan() dipanggil, sehingga urutan
 * berkas di proyek Apps Script (atau urutan <script>) tidak berpengaruh. Aman dipanggil berkali-kali. */
SIM.siapkan = SIM.siapkan || function () {
  (SIM._m || []).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (m) { if (!m[2]) { m[2] = 1; m[1](SIM); } });
  return SIM;
};

(SIM._m = SIM._m || []).push([10, function (S) {
  'use strict';
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  var ROMAWI = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  var NBSP = ' ';

  var F = S.F = {
    BULAN: BULAN, BLN: BLN, NBSP: NBSP,
    /* ---------- angka & uang ---------- */
    bulat: function (v) { var n = Number(String(v == null ? '' : v).replace(/[^\d\-]/g, '')); return isFinite(n) ? Math.round(n) : 0; },
    ribuan: function (n) {
      n = Math.round(Number(n) || 0);
      var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
      return (n < 0 ? '-' : '') + s;
    },
    /* "Rp 1.234.567" — spasi tak-putus agar Rp & angka tidak terpisah baris */
    rupiah: function (n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + 'Rp' + NBSP + F.ribuan(Math.abs(n)); },
    /* angka laporan keuangan: tanpa "Rp", negatif dalam kurung, nol jadi "-" */
    akun: function (n) { n = Math.round(Number(n) || 0); return n === 0 ? '-' : (n < 0 ? '(' + F.ribuan(-n) + ')' : F.ribuan(n)); },
    persen: function (n, d) { if (n == null || !isFinite(n)) return '—'; return (Number(n).toFixed(d == null ? 1 : d)).replace('.', ',') + '%'; },
    terbilang: function (n) {
      n = Math.floor(Math.abs(Number(n) || 0));
      var s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
      function t(x) {
        if (x < 12) return s[x];
        if (x < 20) return t(x - 10) + ' belas';
        if (x < 100) return t(Math.floor(x / 10)) + ' puluh ' + t(x % 10);
        if (x < 200) return 'seratus ' + t(x - 100);
        if (x < 1000) return t(Math.floor(x / 100)) + ' ratus ' + t(x % 100);
        if (x < 2000) return 'seribu ' + t(x - 1000);
        if (x < 1e6) return t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000);
        if (x < 1e9) return t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6);
        if (x < 1e12) return t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
        return t(Math.floor(x / 1e12)) + ' triliun ' + t(x % 1e12);
      }
      return n === 0 ? 'nol' : t(n).replace(/\s+/g, ' ').trim();
    },
    terbilangRupiah: function (n) { return F.terbilang(n) + ' rupiah'; },

    /* ---------- tanggal (string yyyy-mm-dd, tanpa zona waktu) ---------- */
    pecah: function (iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? { y: +m[1], m: +m[2], d: +m[3] } : null; },
    isTanggal: function (iso) { var p = F.pecah(iso); if (!p || p.m < 1 || p.m > 12 || p.d < 1) return false; return p.d <= new Date(Date.UTC(p.y, p.m, 0)).getUTCDate(); },
    tanggal: function (iso, gaya) {
      var p = F.pecah(iso); if (!p) return iso ? String(iso) : '—';
      if (gaya === 'panjang') return p.d + ' ' + BULAN[p.m - 1] + ' ' + p.y;
      if (gaya === 'hari') return HARI[new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay()] + ', ' + p.d + ' ' + BULAN[p.m - 1] + ' ' + p.y;
      if (gaya === 'angka') return (p.d < 10 ? '0' : '') + p.d + '/' + (p.m < 10 ? '0' : '') + p.m + '/' + p.y;
      return (p.d < 10 ? '0' : '') + p.d + ' ' + BLN[p.m - 1] + ' ' + p.y;
    },
    jam: function (isoWaktu) { var m = /[T ](\d{2}):(\d{2})/.exec(String(isoWaktu || '')); return m ? m[1] + '.' + m[2] : ''; },
    periode: function (iso) { return String(iso || '').slice(0, 7); },
    periodeLabel: function (per, panjang) { var m = /^(\d{4})-(\d{2})$/.exec(String(per || '')); if (!m) return per || '—'; return (panjang ? BULAN : BLN)[+m[2] - 1] + ' ' + m[1]; },
    tambahBulan: function (per, n) { var m = /^(\d{4})-(\d{2})/.exec(per); var t = (+m[1]) * 12 + (+m[2] - 1) + n; var y = Math.floor(t / 12), b = t % 12 + 1; return y + '-' + (b < 10 ? '0' : '') + b; },
    selisihBulan: function (a, b) { var x = /^(\d{4})-(\d{2})/.exec(a), y = /^(\d{4})-(\d{2})/.exec(b); return ((+y[1]) * 12 + (+y[2])) - ((+x[1]) * 12 + (+x[2])); },
    romawi: function (bulan) { return ROMAWI[(Number(bulan) || 1) - 1]; },
    tambahHari: function (iso, n) { var p = F.pecah(iso); var d = new Date(Date.UTC(p.y, p.m - 1, p.d + n)); return d.toISOString().slice(0, 10); },
<<<<<<< HEAD
    /* tanggal + n bulan pada tanggal yang sama (dipangkas ke akhir bulan: 31 Jan + 1 → 28/29 Feb) */
    tambahBulanTgl: function (iso, n) {
      var p = F.pecah(iso), t = p.y * 12 + (p.m - 1) + n, y = Math.floor(t / 12), m = t % 12 + 1, akhir = new Date(Date.UTC(y, m, 0)).getUTCDate(), d = Math.min(p.d, akhir);
      return y + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
    },
    /* jadwal angsuran (A-15): pokok dibagi rata, sisa pembulatan di angsuran terakhir; jasa per bulan
       flat = tarif% × pinjaman awal; menurun = tarif% × sisa pokok sebelum angsuran; manual = 0 (diisi saat bayar) */
    jadwalAngsuran: function (jumlah, tenor, metode, tarif, mulai) {
      jumlah = Math.round(Number(jumlah) || 0); tenor = Math.max(1, Math.round(Number(tenor) || 1)); tarif = Number(String(tarif == null ? 0 : tarif).replace(',', '.')) || 0;
      var dasar = Math.floor(jumlah / tenor), sisa = jumlah, out = [];
      for (var i = 1; i <= tenor; i++) {
        var pokok = i === tenor ? sisa : dasar, jasa = metode === 'manual' ? 0 : Math.round((metode === 'menurun' ? sisa : jumlah) * tarif / 100);
        out.push({ ke: i, tanggal: F.isTanggal(mulai) ? F.tambahBulanTgl(mulai, i) : '', pokok: pokok, jasa: jasa });
        sisa -= pokok;
      }
      return out;
    },
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b

    /* ---------- teks ---------- */
    esc: function (s) { return s == null ? '' : String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    inisial: function (nama) {
      var kata = String(nama || '').replace(/[^A-Za-z\s.]/g, ' ').split(/\s+/).filter(function (k) { return k && !/^(h|hj|dr|ir|drs|dra|st|s|m|amd)\.?$/i.test(k.replace(/\.$/, '')); });
      if (!kata.length) return '?';
      if (kata.length > 1) return (kata[0][0] + kata[1][0]).toUpperCase();
      var m = /^.[aiueo]*([^aiueo])/i.exec(kata[0]);                     // satu kata: "Mastono" → "MS"
      return (kata[0][0] + (m ? m[1] : (kata[0][1] || ''))).toUpperCase();
    },
    rapikan: function (s, maks) { s = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim(); return maks ? s.slice(0, maks) : s; },
    normHP: function (v) { var s = String(v || '').replace(/[^\d+]/g, ''); if (s.indexOf('+62') === 0) s = '0' + s.slice(3); else if (s.indexOf('62') === 0) s = '0' + s.slice(2); else if (s.charAt(0) === '8') s = '0' + s; return s; },
    normNIK: function (v) { return String(v || '').replace(/\D/g, ''); },

    /* ---------- penomoran dokumen (A-1) ---------- */
    nomor: function (pola, urut, tanggal) {
      var p = F.pecah(tanggal) || { y: 1970, m: 1 };
      return String(pola).replace(/\{TAHUN\}/g, p.y).replace(/\{BULAN\}/g, (p.m < 10 ? '0' : '') + p.m)
        .replace(/\{ROMAWI\}/g, ROMAWI[p.m - 1]).replace(/\{N(\d)\}/g, function (m, d) {
          var s = String(urut); while (s.length < +d) s = '0' + s; return s;   // melebar otomatis bila lewat batas digit
        });
    },
    kunciReset: function (reset, tanggal) { var p = F.pecah(tanggal) || { y: 1970, m: 1 }; return reset === 'tahunan' ? String(p.y) : reset === 'bulanan' ? p.y + '-' + (p.m < 10 ? '0' : '') + p.m : '*'; }
  };

  /* ---------- COA awal (Lampiran A PRD; kode contoh LKP, dapat diubah Admin) ---------- */
  S.COA_AWAL = [
    ['1110', 'Kas', 'aset', 'D', { tipe_kas: 'kas', likuid: 1, lancar: 1, kelompok_arus_kas: 'kas' }],
    ['1120', 'Bank', 'aset', 'D', { tipe_kas: 'bank', likuid: 1, lancar: 1, kelompok_arus_kas: 'kas' }],
    ['1130', 'Piutang Pinjaman Anggota', 'aset', 'D', { produktif: 1, lancar: 1, kelompok_arus_kas: 'operasi', pembantu: 'piutang' }],
    ['1131', 'Penyisihan Kerugian Piutang', 'aset', 'K', { lancar: 1 }],
    ['1140', 'Persediaan Barang Gerai', 'aset', 'D', { lancar: 1, kelompok_arus_kas: 'operasi', pembantu: 'persediaan' }],
    ['1150', 'Aset Tetap/Inventaris', 'aset', 'D', { usulan: 1, kelompok_arus_kas: 'investasi' }],
    ['2110', 'Simpanan Sukarela Anggota', 'liabilitas', 'K', { lancar: 1, sensitif_jasa: 1, kelompok_arus_kas: 'operasi', pembantu: 'sukarela' }],
    ['2120', 'Utang Bunga Simpanan', 'liabilitas', 'K', { lancar: 1, sensitif_jasa: 1, kelompok_arus_kas: 'operasi' }],
    ['3110', 'Simpanan Pokok', 'ekuitas', 'K', { kelompok_arus_kas: 'pendanaan', pembantu: 'pokok' }],
    ['3120', 'Simpanan Wajib', 'ekuitas', 'K', { kelompok_arus_kas: 'pendanaan', pembantu: 'wajib' }],
    ['3140', 'Modal Hibah', 'ekuitas', 'K', { kelompok_arus_kas: 'pendanaan' }],
    ['3150', 'SHU Belum Dibagi', 'ekuitas', 'K', {}],
    ['4110', 'Partisipasi Jasa Anggota', 'pendapatan', 'K', { objek_peredaran: 1, kelompok_arus_kas: 'operasi' }],
    ['4120', 'Partisipasi Penjualan Anggota', 'pendapatan', 'K', { objek_peredaran: 1, kelompok_arus_kas: 'operasi' }],
    ['5100', 'Harga Pokok Penjualan (HPP)', 'beban', 'D', { kelompok_arus_kas: 'operasi' }],
    ['6200', 'Beban Operasional', 'beban', 'D', { kelompok_arus_kas: 'operasi', boleh_dikurangkan: 1 }],
    ['6300', 'Beban Penyisihan Kerugian Piutang', 'beban', 'D', {}],
    ['6400', 'Beban Bunga Simpanan Sukarela', 'beban', 'D', { kelompok_arus_kas: 'operasi' }]
  ];
  S.AKUN = { KAS: '1110', BANK: '1120', POKOK: '3110', WAJIB: '3120', SUKARELA: '2110', HIBAH: '3140' };
  S.KATEGORI_AKUN = { aset: 'Aset', liabilitas: 'Liabilitas', ekuitas: 'Ekuitas', pendapatan: 'Pendapatan', beban: 'Beban' };

  /* ---------- setelan bawaan (Lampiran B). Disimpan per kelompok sebagai JSON di sheet Pengaturan ---------- */
  S.SETELAN_BAWAAN = {
    profil: {
      nama: 'Koperasi Kelurahan Merah Putih Tanjung Laut Indah', nama_singkat: 'KDKMP Tanjung Laut Indah',
      alamat: 'Jl. KS Tubun RT 17, Kel. Tanjung Laut Indah, Kec. Bontang Selatan, Kota Bontang, Kalimantan Timur',
      npwp: '', tahun_terdaftar_pajak: '', telepon: '', email: '',
      pengurus: [{ jabatan: 'Ketua', nama: 'Warsini' }, { jabatan: 'Wakil Ketua Bidang Usaha', nama: 'Akbar' }, { jabatan: 'Wakil Ketua Bidang Keanggotaan', nama: 'Fernando' }, { jabatan: 'Sekretaris', nama: 'Riski Adinda' }, { jabatan: 'Bendahara', nama: 'Mastono' }],
      pengawas: [{ jabatan: 'Ketua', nama: 'Elis Biantoro, AMd.Kep' }, { jabatan: 'Anggota', nama: 'H. Sahabuddin' }, { jabatan: 'Anggota', nama: 'Muh. Tamrin' }],
      ttd_pembuat: 'Mastono', ttd_pembuat_jabatan: 'Bendahara', ttd_pengurus: 'Warsini', ttd_pengurus_jabatan: 'Ketua'
    },
    simpanan: { pokok: 100000, wajib: 10000 },
    tahun_buku: { tanggal_mulai: '', awal: '01-01', akhir: '12-31' },
    mode: { massal: 'kolektif', koreksi: 'nonaktif' },
    nomor: {
      KWT: { pola: 'KWT/{TAHUN}/{N4}', reset: 'tahunan' }, BKM: { pola: 'BKM-{N3}', reset: 'berlanjut' },
      BKK: { pola: 'BKK-{N3}', reset: 'berlanjut' }, BM: { pola: 'BM-{N3}', reset: 'berlanjut' },
      SA: { pola: 'SA-{N3}', reset: 'berlanjut' }, BAST: { pola: 'BAST/{TAHUN}/{N3}', reset: 'tahunan' },
      BP: { pola: 'BP/{TAHUN}/{N4}', reset: 'tahunan' }, ANG: { pola: 'KDKMP-{N4}', reset: 'berlanjut' },
<<<<<<< HEAD
      INV: { pola: 'INV-{N3}', reset: 'berlanjut' }, PJM: { pola: 'PJM-{TAHUN}-{N3}', reset: 'tahunan' }, BRG: { pola: 'BRG-{N3}', reset: 'berlanjut' }
=======
      INV: { pola: 'INV-{N3}', reset: 'berlanjut' }
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    },
    login: { identitas: ['no_anggota'] },
    keamanan: { kunci_gagal: 5, kunci_menit: 15, sesi_jam: 8, sesi_idle_menit: 30, ktp_maks_mb: 5 },
    hak_pengurus: { dashboard: true, anggota: true, ktp: true, laporan: true },
    dokumen: { struk_lebar: 80 },
    tema: { aktif_id: 'zamrud', versi: 1 },
    /* Laporan keuangan (5.9): dasar penyusunan & penyisihan piutang (LKP: 2% dari sisa piutang, A-10) */
    laporan: { dasar: 'SAK EMKM', penyisihan_pct: 2, kota: 'Bontang' },
    /* Likuiditas (5.10): batas rasio LKP (belum diverifikasi), saldo kas minimum ditetapkan Pengurus */
    likuiditas: { batas_cash: 21, batas_current: 125, batas_quick: 100, saldo_kas_minimum: null, kewajiban_manual: [],
      kebijakan_minimum: '', dasar: '', dokumen_pendukung: '', kebijakan_cadangan: '', kebijakan_penghimpunan: '', kebijakan_penempatan: '',
<<<<<<< HEAD
      ringkasan: '', evaluasi: '', usulan: '' },
    /* Unit Usaha (5.13): metode & tarif jasa pinjaman diatur Admin (O4); penjualan umum opsional (O1); bunga sukarela nonaktif awal (FR-13.4) */
    usaha: { jasa_metode: 'flat', jasa_tarif: 0, tenor_maks: 36, plafon: 0, gerai_umum: false, struk_kaki: 'Terima kasih telah berbelanja di gerai koperasi.',
      bunga_aktif: false, bunga_tarif: 0, bunga_basis: 'terendah' },
    /* Pembagian SHU (5.11): pos & persen contoh AD/ART LKP, ditetapkan Rapat Anggota */
    shu: { dasar: 'setelah_pajak', modal_jenis: ['pokok', 'wajib'], usaha_belanja: true, usaha_jasa: true, pos: [
      { id: 'cadangan', nama: 'Dana cadangan', persen: 40, dibagi: false, peran: 'cadangan', ket: 'Menambah modal koperasi, tidak dibagikan' },
      { id: 'jasa_modal', nama: 'Jasa modal anggota', persen: 20, dibagi: true, peran: 'jasa_modal', ket: 'Dibagikan menurut simpanan pokok + wajib' },
      { id: 'jasa_usaha', nama: 'Jasa usaha anggota', persen: 20, dibagi: true, peran: 'jasa_usaha', ket: 'Dibagikan menurut transaksi anggota' },
      { id: 'pengurus', nama: 'Dana pengurus dan pengawas', persen: 5, dibagi: false, peran: 'lain', ket: 'Imbalan tata kelola' },
      { id: 'karyawan', nama: 'Dana karyawan', persen: 5, dibagi: false, peran: 'lain', ket: 'Insentif pegawai' },
      { id: 'pendidikan', nama: 'Dana pendidikan', persen: 5, dibagi: false, peran: 'lain', ket: 'Pelatihan anggota' },
      { id: 'sosial', nama: 'Dana sosial', persen: 5, dibagi: false, peran: 'lain', ket: 'Kegiatan sosial' }] },
    /* Pajak (5.12): nilai LKP, belum diverifikasi ke peraturan terbaru — semua dapat diubah */
    pajak: { tarif_final: 0.5, masa_final: 4, batas_omzet: 4800000000, tarif_umum: 22, diskon_umum: 50, batas_bunga: 240000, tarif_bunga: 10, tgl_setor: 15, tgl_lapor: 20, spt_tahunan: '04-30', kategori: {}, koreksi: {} }
  };
  /* akun usulan yang dibuat otomatis saat fiturnya dipakai (tidak tampil di laporan sebelum dibutuhkan) */
  S.AKUN_USULAN = {
    '4130': ['Penjualan kepada Non-Anggota', 'pendapatan', 'K', { objek_peredaran: 1, kelompok_arus_kas: 'operasi', usulan: 1 }],
    '2130': ['Utang Pajak', 'liabilitas', 'K', { lancar: 1, kelompok_arus_kas: 'operasi', usulan: 1 }]
  };
  S.NAMA_NOMOR = { KWT: 'Kwitansi', BKM: 'Bukti Kas Masuk', BKK: 'Bukti Kas Keluar', BM: 'Bukti Memorial', SA: 'Saldo Awal', BAST: 'BAST Hibah', BP: 'Bukti Potong', ANG: 'Nomor Anggota', INV: 'Kode Aset Inventaris', PJM: 'Nomor Pinjaman', BRG: 'Kode Barang Gerai' };
=======
      ringkasan: '', evaluasi: '', usulan: '' }
  };
  S.NAMA_NOMOR = { KWT: 'Kwitansi', BKM: 'Bukti Kas Masuk', BKK: 'Bukti Kas Keluar', BM: 'Bukti Memorial', SA: 'Saldo Awal', BAST: 'BAST Hibah', BP: 'Bukti Potong', ANG: 'Nomor Anggota', INV: 'Kode Aset Inventaris' };
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b

  /* ---------- peran & menu bawaan (7.6). Pengaturan menu hanya mengubah tampilan (FR-19.7) ---------- */
  S.PERAN = { bendahara: 'Bendahara', pengurus: 'Pengurus', anggota: 'Anggota' };
  S.MENU_BAWAAN = [
    { id: 'beranda', label: 'Beranda', ikon: 'layout-dashboard', grup: 'utama', peran: ['bendahara', 'pengurus'], wajib: true },
    { id: 'anggota', label: 'Anggota', ikon: 'users', grup: 'utama', peran: ['bendahara', 'pengurus'], anak: [['anggota', 'Daftar Anggota'], ['galeri-ktp', 'Galeri KTP']] },
    { id: 'simpanan', label: 'Simpanan', ikon: 'piggy-bank', grup: 'utama', peran: ['bendahara'], anak: [['simpanan?jenis=pokok', 'Simpanan Pokok'], ['simpanan?jenis=wajib', 'Simpanan Wajib'], ['simpanan?jenis=sukarela', 'Simpanan Sukarela'], ['setoran-massal', 'Setoran Massal']] },
    { id: 'kas', label: 'Kas & Bank', ikon: 'wallet', grup: 'utama', peran: ['bendahara'] },
    { id: 'aset', label: 'Aset & Hibah', ikon: 'archive', grup: 'utama', peran: ['bendahara'], anak: [['aset', 'Buku Aset'], ['aset?tab=hibah', 'Buku Hibah']] },
    { id: 'jurnal', label: 'Jurnal & Buku', ikon: 'book-open', grup: 'utama', peran: ['bendahara'], anak: [['jurnal', 'Daftar Bukti'], ['jurnal?baru=1', 'Jurnal Umum'], ['buku-besar', 'Buku Besar'], ['neraca-saldo', 'Neraca Saldo'], ['buku-pembantu', 'Buku Pembantu'], ['rekonsiliasi', 'Rekonsiliasi']] },
<<<<<<< HEAD
    { id: 'laporan', label: 'Laporan', ikon: 'chart-column', grup: 'utama', peran: ['bendahara', 'pengurus'], anak: [['laporan', 'Laporan Keuangan'], ['penyesuaian', 'Penyesuaian & Neraca Lajur', ['bendahara']], ['likuiditas', 'Likuiditas'], ['shu', 'Pembagian SHU'], ['pajak', 'Pajak'], ['tutup-buku', 'Tutup Buku', ['bendahara']]] },
    { id: 'usaha', label: 'Unit Usaha', ikon: 'store', grup: 'utama', peran: ['bendahara'], anak: [['pinjaman', 'Simpan Pinjam'], ['gerai', 'Gerai & Kasir'], ['gerai?tab=barang', 'Barang & Stok']] },
=======
    { id: 'laporan', label: 'Laporan', ikon: 'chart-column', grup: 'utama', peran: ['bendahara', 'pengurus'], anak: [['laporan', 'Laporan Keuangan'], ['penyesuaian', 'Penyesuaian & Neraca Lajur', ['bendahara']], ['likuiditas', 'Likuiditas'], ['tutup-buku', 'Tutup Buku', ['bendahara']]] },
    { id: 'usaha', label: 'Unit Usaha', ikon: 'store', grup: 'utama', peran: ['bendahara'], tahap: 3 },
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    { id: 'dokumen', label: 'Dokumen', ikon: 'file-text', grup: 'utama', peran: ['bendahara', 'pengurus'] },
    { id: 'pengaturan', label: 'Pengaturan', ikon: 'settings', grup: 'lainnya', peran: ['bendahara'], wajib: true, anak: [['pengaturan', 'Pengaturan Umum'], ['tema', 'Tampilan & Tema'], ['pengguna', 'Pengguna & Akses'], ['saldo-awal', 'Saldo Awal']] },
    { id: 'audit', label: 'Audit Log', ikon: 'history', grup: 'lainnya', peran: ['bendahara'] },
    { id: 'bantuan', label: 'Bantuan', ikon: 'circle-help', grup: 'lainnya', peran: ['bendahara', 'pengurus'] }
  ];
  S.MENU_ANGGOTA = [
    { id: 'saya', label: 'Beranda', ikon: 'layout-dashboard' }, { id: 'riwayat', label: 'Riwayat', ikon: 'history' },
    { id: 'dokumen-saya', label: 'Dokumen', ikon: 'file-text' }, { id: 'akun', label: 'Akun', ikon: 'user-round' }
  ];
  S.NAV_BAWAH = { bendahara: ['beranda', 'simpanan', 'kas', 'laporan', '__menu'], pengurus: ['beranda', 'anggota', 'laporan'], anggota: ['saya', 'riwayat', 'dokumen-saya', 'akun'] };
  S.IKON_MENU = ['layout-dashboard', 'users', 'piggy-bank', 'wallet', 'archive', 'book-open', 'chart-column', 'store', 'file-text', 'settings', 'history', 'circle-help', 'landmark', 'banknote', 'receipt', 'scroll-text', 'clipboard-list', 'layers', 'calculator', 'building-2', 'hand-coins', 'boxes', 'gauge', 'files'];
}]);
