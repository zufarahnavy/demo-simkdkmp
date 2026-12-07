/* =====================================================================
 * SIM KDKMP — bersama-dokumen.js  (PRD 4.7, 5.14, 7.8, FR-19.12)
 * Renderer dokumen cetak. SATU sumber HTML untuk mode Layar (pratinjau di
 * peramban) dan mode PDF sebenarnya (server GAS: HtmlService → PDF), sehingga
 * yang terlihat sama dengan hasil cetak. Tata letak hanya memakai tabel dan
 * CSS dasar karena konversi PDF di server tidak mendukung flex/grid.
 * Template dokumen (kop, aksen, font, ukuran, gaya tabel, catatan kaki) boleh
 * diubah Admin; isi, nomor, terbilang, 3 kolom TTD, QR, dan watermark tidak.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([30, function (S) {
  'use strict';
  var F = S.F, esc = F.esc;
  var D = S.Dok = {};

  D.JENIS = {
    kwitansi: { nama: 'Kwitansi Simpanan', grup: 'Simpanan', ukuran: 'A5', nyata: true },
    penarikan: { nama: 'Bukti Penarikan Simpanan Sukarela', grup: 'Simpanan', ukuran: 'A5', nyata: true },
    kartu: { nama: 'Kartu / Rekap Simpanan', grup: 'Simpanan', ukuran: 'A4', nyata: true },
    bkm: { nama: 'Bukti Kas Masuk (BKM)', grup: 'Bukti Jurnal', ukuran: 'A5', nyata: true },
    bkk: { nama: 'Bukti Kas Keluar (BKK)', grup: 'Bukti Jurnal', ukuran: 'A5', nyata: true },
    bm: { nama: 'Bukti Memorial (BM)', grup: 'Bukti Jurnal', ukuran: 'A5', nyata: true },
    bast: { nama: 'BAST Hibah', grup: 'Aset & Hibah', ukuran: 'A4', tahap: 2 },
    inventaris: { nama: 'Kartu Inventaris Aset', grup: 'Aset & Hibah', ukuran: 'A5', tahap: 2 },
    pencairan: { nama: 'Tanda Terima Pencairan Pinjaman', grup: 'Unit Usaha', ukuran: 'A5', tahap: 3 },
    angsuran: { nama: 'Kwitansi Angsuran Pinjaman', grup: 'Unit Usaha', ukuran: 'A5', tahap: 3 },
    struk: { nama: 'Nota / Struk Penjualan Gerai', grup: 'Unit Usaha', ukuran: 'struk', tahap: 3 },
    bukti_potong: { nama: 'Bukti Potong Bunga Simpanan', grup: 'Pajak', ukuran: 'A5', tahap: 3 }
  };
  D.LAPORAN = [['phu', 'Perhitungan Hasil Usaha'], ['posisi', 'Posisi Keuangan'], ['ekuitas', 'Perubahan Ekuitas'], ['aruskas', 'Arus Kas'], ['calk', 'CALK'], ['likuiditas', 'Laporan Likuiditas'], ['shu', 'Usulan Pembagian SHU'], ['pajak', 'Kewajiban Pajak']];
  D.UKURAN = { A4: { lebar: 210, tinggi: 297, margin: 14 }, A5: { lebar: 148, tinggi: 210, margin: 10 }, struk: { lebar: 80, tinggi: 0, margin: 4 } };
  D.JENIS_SIMPANAN = { pokok: 'Simpanan Pokok', wajib: 'Simpanan Wajib', sukarela: 'Simpanan Sukarela' };
  D.SUMBER = { kas: 'Kas Tunai', bank: 'Bank' };

  /* ---------- pembentuk "lembar" per jenis dari data domain ---------- */
  function ttd3(profil, kiri, tengah) {
    return [kiri, tengah || { peran: profil.ttd_pembuat_jabatan || 'Bendahara', nama: profil.ttd_pembuat || '' },
      { peran: 'Mengetahui, ' + (profil.ttd_pengurus_jabatan || 'Ketua'), nama: profil.ttd_pengurus || '' }];
  }
  var bentuk = D.bentuk = {
    kwitansi: function (d, profil) {
      var baris = (d.rincian || []).map(function (r) { return [D.JENIS_SIMPANAN[r.jenis] + (r.periode ? ' · ' + F.periodeLabel(r.periode, true) : '') + (r.koreksi ? ' (koreksi)' : ''), r.jumlah]; });
      var total = baris.reduce(function (a, b) { return a + Number(b[1]); }, 0);
      return { judul: 'KWITANSI SIMPANAN', nomor: d.no_kwitansi, tanggal: d.tanggal,
        meta: [['Telah terima dari', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Untuk pembayaran', d.keterangan || 'Setoran simpanan anggota'], ['Sumber dana', D.SUMBER[d.sumber_dana] || '-'], ['No. bukti jurnal', d.no_bukti || '-']],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Jumlah', uang: 1 }], baris: baris, total: ['Jumlah', total] },
        jumlah: total, ttd: ttd3(profil, { peran: 'Penyetor', nama: d.anggota.nama }), status: d.status, verifikasi: d.kode_verifikasi };
    },
    penarikan: function (d, profil) {
      return { judul: 'BUKTI PENARIKAN SIMPANAN SUKARELA', nomor: d.no_bukti, tanggal: d.tanggal,
        meta: [['Dibayarkan kepada', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Keterangan', d.keterangan || 'Penarikan simpanan sukarela'], ['Sumber dana', D.SUMBER[d.sumber_dana] || '-']],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Jumlah', uang: 1 }], baris: [['Saldo sukarela sebelum penarikan', d.saldo_sebelum], ['Jumlah ditarik', d.jumlah], ['Saldo sukarela sesudah penarikan', d.saldo_sesudah]] },
        jumlah: d.jumlah, ttd: ttd3(profil, { peran: 'Penerima', nama: d.anggota.nama }), status: d.status, verifikasi: d.kode_verifikasi };
    },
    kartu: function (d, profil) {
      var tp = 0, tw = 0, ts = 0;
      var baris = (d.riwayat || []).map(function (r) {
        var tanda = r.tipe === 'tarik' || r.tipe === 'koreksi_kurang' ? -1 : 1, v = tanda * Number(r.jumlah);
        var p = r.jenis === 'pokok' ? v : '', w = r.jenis === 'wajib' ? v : '', s = r.jenis === 'sukarela' ? v : '';
        tp += p || 0; tw += w || 0; ts += s || 0;
        return [F.tanggal(r.tanggal), r.no_kwitansi || '-', r.uraian, p, w, s];
      });
      return { judul: 'KARTU SIMPANAN ANGGOTA', nomor: d.anggota.no_anggota, tanggal: d.per_tanggal, labelNomor: 'No. Anggota', labelTanggal: 'Per tanggal',
        meta: [['Nama anggota', d.anggota.nama], ['Tanggal masuk', F.tanggal(d.anggota.tanggal_masuk, 'panjang')], ['Status', d.anggota.status === 'aktif' ? 'Aktif' : 'Nonaktif'], ['Simpanan wajib', d.wajib_info || '-']],
        ringkas: [['Pokok', d.saldo.pokok], ['Wajib', d.saldo.wajib], ['Sukarela', d.saldo.sukarela], ['Total', d.saldo.pokok + d.saldo.wajib + d.saldo.sukarela]],
        tabel: { kolom: [{ l: 'Tanggal' }, { l: 'No. Kwitansi' }, { l: 'Uraian' }, { l: 'Pokok', uang: 1 }, { l: 'Wajib', uang: 1 }, { l: 'Sukarela', uang: 1 }], baris: baris, total: ['Saldo', '', '', tp, tw, ts] },
        ttd: ttd3(profil, { peran: 'Anggota', nama: d.anggota.nama }), status: 'sah', verifikasi: d.kode_verifikasi, tanpaTerbilang: true };
    },
    bukti: function (d, profil) {
      var judul = { BKM: 'BUKTI KAS MASUK', BKK: 'BUKTI KAS KELUAR', BM: 'BUKTI MEMORIAL' }[d.jenis];
      var kel = { umum: 'Umum', penyesuaian: 'Penyesuaian', penutup: 'Penutup', koreksi: 'Koreksi', saldo_awal: 'Saldo Awal' }[d.kelompok] || d.kelompok;
      var tD = 0, tK = 0;
      var baris = (d.baris || []).map(function (b) { tD += Number(b.debit) || 0; tK += Number(b.kredit) || 0; return [b.kode_akun, b.nama_akun + (b.uraian && b.uraian !== d.uraian ? ' — ' + b.uraian : ''), Number(b.debit) || '', Number(b.kredit) || '']; });
      var pihak = d.jenis === 'BKM' ? 'Diterima dari' : d.jenis === 'BKK' ? 'Dibayarkan kepada' : 'Keterangan';
      var meta = [[pihak, d.pihak || d.uraian], ['Uraian', d.uraian], ['Kelompok', kel + (d.koreksi_dari_no ? ' · koreksi atas ' + d.koreksi_dari_no : '')]];
      if (d.jenis !== 'BM' || d.sumber_dana) meta.push(['Sumber dana', (D.SUMBER[d.sumber_dana] || '-') + (d.sumber_dana === 'bank' ? ' (via bank)' : '')]);
      meta.push(['Persetujuan pengurus', d.persetujuan_lengkap ? 'Lengkap' : 'Belum lengkap']);
      return { judul: judul, nomor: d.no_bukti, tanggal: d.tanggal, meta: meta,
        tabel: { kolom: [{ l: 'Kode' }, { l: 'Nama Akun' }, { l: 'Debit', uang: 1 }, { l: 'Kredit', uang: 1 }], baris: baris, total: ['', 'Jumlah', tD, tK] },
        jumlah: d.total, ttd: [{ peran: 'Pembuat', nama: profil.ttd_pembuat || '' }, { peran: d.jenis === 'BKM' ? 'Penyetor' : d.jenis === 'BKK' ? 'Penerima' : 'Diperiksa', nama: d.penerima || '' }, { peran: 'Persetujuan Pengurus', nama: profil.ttd_pengurus || '' }],
        status: d.status, verifikasi: d.kode_verifikasi };
    },
    bast: function (d, profil) {
      return { judul: 'BERITA ACARA SERAH TERIMA HIBAH', nomor: d.no_bast, tanggal: d.tanggal,
        paragraf: 'Pada hari ini, ' + F.tanggal(d.tanggal, 'hari') + ', telah dilakukan serah terima hibah dari ' + d.pemberi + ' (Pihak Pertama) kepada ' + profil.nama + ' (Pihak Kedua) dengan rincian sebagai berikut:',
        meta: [['Pemberi hibah', d.pemberi], ['Penerima', profil.nama], ['Jenis hibah', d.jenis === 'barang' ? 'Barang' : 'Dana'], ['Dicatat ke', d.tujuan]],
        tabel: { kolom: [{ l: 'No' }, { l: 'Uraian' }, { l: 'Jumlah' }, { l: 'Nilai', uang: 1 }], baris: d.rincian.map(function (r, i) { return [i + 1, r.uraian, r.jumlah, r.nilai]; }), total: ['', 'Total nilai', '', d.nilai] },
        jumlah: d.nilai, ttd: [{ peran: 'Pihak Pertama', nama: d.pemberi_nama }, { peran: 'Pihak Kedua, ' + (profil.ttd_pembuat_jabatan || 'Bendahara'), nama: profil.ttd_pembuat }, { peran: 'Mengetahui, ' + (profil.ttd_pengurus_jabatan || 'Ketua'), nama: profil.ttd_pengurus }],
        status: 'sah', verifikasi: d.kode_verifikasi };
    },
    inventaris: function (d, profil) {
      return { judul: 'KARTU INVENTARIS ASET', nomor: d.kode, tanggal: d.tanggal, labelNomor: 'Kode aset', labelTanggal: 'Tanggal perolehan',
        meta: [['Nama aset', d.nama], ['Sumber dana', d.sumber], ['Kondisi', d.kondisi], ['Lokasi', d.lokasi], ['Keterangan', d.keterangan]],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Nilai', uang: 1 }], baris: [['Nilai perolehan', d.nilai]] }, jumlah: d.nilai,
        ttd: ttd3(profil, { peran: 'Pemegang aset', nama: d.pemegang }), status: 'sah', verifikasi: d.kode_verifikasi };
    },
    pencairan: function (d, profil) {
      return { judul: 'TANDA TERIMA PENCAIRAN PINJAMAN', nomor: d.no_bukti, tanggal: d.tanggal,
        meta: [['Peminjam', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Jangka waktu', d.tenor + ' bulan'], ['Jasa', d.jasa], ['Sumber dana', D.SUMBER[d.sumber_dana]]],
        tabel: { kolom: [{ l: 'Ke' }, { l: 'Jatuh tempo' }, { l: 'Pokok', uang: 1 }, { l: 'Jasa', uang: 1 }, { l: 'Total', uang: 1 }], baris: d.jadwal.map(function (j) { return [j.ke, F.tanggal(j.tanggal), j.pokok, j.jasa, j.pokok + j.jasa]; }) },
        jumlah: d.jumlah, ttd: ttd3(profil, { peran: 'Penerima', nama: d.anggota.nama }), status: 'sah', verifikasi: d.kode_verifikasi };
    },
    angsuran: function (d, profil) {
      return { judul: 'KWITANSI ANGSURAN PINJAMAN', nomor: d.no_bukti, tanggal: d.tanggal,
        meta: [['Telah terima dari', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Angsuran ke', d.ke + ' dari ' + d.tenor], ['No. pinjaman', d.no_pinjaman]],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Jumlah', uang: 1 }], baris: [['Angsuran pokok', d.pokok], ['Jasa pinjaman', d.jasa]], total: ['Jumlah dibayar', d.pokok + d.jasa] },
        catatan: 'Sisa pokok pinjaman setelah angsuran ini: ' + F.rupiah(d.sisa), jumlah: d.pokok + d.jasa,
        ttd: ttd3(profil, { peran: 'Penyetor', nama: d.anggota.nama }), status: 'sah', verifikasi: d.kode_verifikasi };
    },
    struk: function (d) {
      var total = d.item.reduce(function (a, b) { return a + b.qty * b.harga; }, 0);
      return { judul: 'NOTA PENJUALAN', nomor: d.no_bukti, tanggal: d.tanggal, struk: true,
        item: d.item, total: total, bayar: d.bayar, anggota: d.anggota, status: 'sah', verifikasi: d.kode_verifikasi };
    },
    bukti_potong: function (d, profil) {
      return { judul: 'BUKTI POTONG PPh ATAS BUNGA SIMPANAN', nomor: d.no_bukti, tanggal: d.tanggal,
        meta: [['Nama anggota', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Masa pajak', F.periodeLabel(d.periode, true)], ['Tarif', d.tarif + '%']],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Jumlah', uang: 1 }], baris: [['Bunga simpanan sukarela bulan ini', d.bunga], ['PPh dipotong', d.pajak]] },
        catatan: d.pajak ? '' : 'Bunga tidak melebihi Rp 240.000 per bulan, sehingga tarif 0%. Bukti potong tetap diterbitkan.', jumlah: d.pajak,
        ttd: [{ peran: 'Pemotong, ' + (profil.ttd_pembuat_jabatan || 'Bendahara'), nama: profil.ttd_pembuat }, { peran: 'Anggota', nama: d.anggota.nama }, { peran: 'Mengetahui, ' + (profil.ttd_pengurus_jabatan || 'Ketua'), nama: profil.ttd_pengurus }],
        status: 'sah', verifikasi: d.kode_verifikasi };
    }
  };
  bentuk.bkm = bentuk.bkk = bentuk.bm = bentuk.bukti;
  D.lembar = function (jenis, data, profil) { return bentuk[jenis](data, profil || S.SETELAN_BAWAAN.profil); };

  /* ---------- data contoh (FR-19.12 "Data contoh"; tidak memanggil data asli) ---------- */
  D.contoh = function (jenis) {
    var ang = { nama: 'Siti Aminah', no_anggota: 'KDKMP-0142', tanggal_masuk: '2025-06-02', status: 'aktif' };
    var t = '2026-12-07', kode = 'CONTOH-7Q2M9X';
    switch (jenis) {
      case 'kwitansi': return { no_kwitansi: 'KWT/2026/0418', tanggal: t, anggota: ang, sumber_dana: 'kas', no_bukti: 'BKM-212', keterangan: 'Setoran simpanan wajib dan sukarela', rincian: [{ jenis: 'wajib', periode: '2026-11', jumlah: 10000 }, { jenis: 'wajib', periode: '2026-12', jumlah: 10000 }, { jenis: 'sukarela', jumlah: 150000 }], status: 'sah', kode_verifikasi: kode };
      case 'penarikan': return { no_bukti: 'BKK-087', tanggal: t, anggota: ang, sumber_dana: 'kas', saldo_sebelum: 1150000, jumlah: 250000, saldo_sesudah: 900000, status: 'sah', kode_verifikasi: kode };
      case 'kartu': return { anggota: ang, per_tanggal: t, saldo: { pokok: 100000, wajib: 180000, sukarela: 900000 }, wajib_info: 'Lunas s.d. Desember 2026',
        riwayat: [{ tanggal: '2025-06-02', no_kwitansi: 'KWT/2025/0031', uraian: 'Simpanan pokok', jenis: 'pokok', tipe: 'setor', jumlah: 100000 }, { tanggal: '2026-10-05', no_kwitansi: 'KWT/2026/0350', uraian: 'Wajib Jun 2025 – Okt 2026', jenis: 'wajib', tipe: 'setor', jumlah: 170000 }, { tanggal: '2026-11-24', no_kwitansi: 'KWT/2026/0391', uraian: 'Setoran sukarela', jenis: 'sukarela', tipe: 'setor', jumlah: 1150000 }, { tanggal: '2026-12-07', no_kwitansi: 'BKK-087', uraian: 'Penarikan sukarela', jenis: 'sukarela', tipe: 'tarik', jumlah: 250000 }, { tanggal: '2026-12-07', no_kwitansi: 'KWT/2026/0418', uraian: 'Wajib Nov 2026', jenis: 'wajib', tipe: 'setor', jumlah: 10000 }], kode_verifikasi: kode };
      case 'bkm': return { jenis: 'BKM', no_bukti: 'BKM-212', tanggal: t, kelompok: 'umum', sumber_dana: 'kas', uraian: 'Setoran simpanan anggota (kolektif)', pihak: '14 anggota (lihat kwitansi)', total: 1540000, persetujuan_lengkap: true, baris: [{ kode_akun: '1110', nama_akun: 'Kas', debit: 1540000, kredit: 0 }, { kode_akun: '3110', nama_akun: 'Simpanan Pokok', debit: 0, kredit: 200000 }, { kode_akun: '3120', nama_akun: 'Simpanan Wajib', debit: 0, kredit: 140000 }, { kode_akun: '2110', nama_akun: 'Simpanan Sukarela Anggota', debit: 0, kredit: 1200000 }], status: 'sah', kode_verifikasi: kode };
      case 'bkk': return { jenis: 'BKK', no_bukti: 'BKK-088', tanggal: t, kelompok: 'umum', sumber_dana: 'kas', uraian: 'Pembelian ATK dan kertas buku kas', pihak: 'Toko Sinar Bontang', total: 150000, persetujuan_lengkap: false, baris: [{ kode_akun: '6200', nama_akun: 'Beban Operasional', debit: 150000, kredit: 0 }, { kode_akun: '1110', nama_akun: 'Kas', debit: 0, kredit: 150000 }], status: 'sah', kode_verifikasi: kode };
      case 'bm': return { jenis: 'BM', no_bukti: 'BM-014', tanggal: t, kelompok: 'umum', sumber_dana: '', uraian: 'Mutasi kas tunai disetor ke rekening bank', pihak: 'Bendahara', total: 5000000, persetujuan_lengkap: true, baris: [{ kode_akun: '1120', nama_akun: 'Bank', debit: 5000000, kredit: 0 }, { kode_akun: '1110', nama_akun: 'Kas', debit: 0, kredit: 5000000 }], status: 'sah', kode_verifikasi: kode };
      case 'bast': return { no_bast: 'BAST/2026/004', tanggal: t, pemberi: 'Kelurahan Tanjung Laut Indah', pemberi_nama: 'Elis Biantoro, AMd.Kep', jenis: 'barang', tujuan: 'Aset Tetap/Inventaris', nilai: 14500000, rincian: [{ uraian: 'Laptop operasional', jumlah: '1 unit', nilai: 9500000 }, { uraian: 'Printer thermal kasir', jumlah: '1 unit', nilai: 1800000 }, { uraian: 'Lemari arsip besi', jumlah: '1 unit', nilai: 3200000 }], kode_verifikasi: kode };
      case 'inventaris': return { kode: 'AST-001', tanggal: '2026-01-12', nama: 'Laptop operasional', sumber: 'Hibah Kelurahan', kondisi: 'Baik', lokasi: 'Kantor koperasi', keterangan: 'Dipakai Bendahara', nilai: 9500000, pemegang: 'Mastono', kode_verifikasi: kode };
      case 'pencairan': return { no_bukti: 'BKK-090', tanggal: t, anggota: ang, tenor: 3, jasa: '1,5% flat per bulan', sumber_dana: 'bank', jumlah: 3000000, jadwal: [{ ke: 1, tanggal: '2027-01-07', pokok: 1000000, jasa: 45000 }, { ke: 2, tanggal: '2027-02-07', pokok: 1000000, jasa: 45000 }, { ke: 3, tanggal: '2027-03-07', pokok: 1000000, jasa: 45000 }], kode_verifikasi: kode };
      case 'angsuran': return { no_bukti: 'BKM-219', tanggal: t, anggota: ang, ke: 2, tenor: 10, no_pinjaman: 'PJM-2026-004', pokok: 500000, jasa: 75000, sisa: 4000000, kode_verifikasi: kode };
      case 'struk': return { no_bukti: 'BKM-220', tanggal: t, anggota: ang, item: [{ nama: 'Beras 5 kg', qty: 1, harga: 78000 }, { nama: 'Minyak goreng 2 L', qty: 2, harga: 36000 }, { nama: 'Gula pasir 1 kg', qty: 1, harga: 17500 }], bayar: 170000, kode_verifikasi: kode };
      case 'bukti_potong': return { no_bukti: 'BP/2026/0012', tanggal: t, anggota: ang, periode: '2026-11', tarif: 10, bunga: 300000, pajak: 30000, kode_verifikasi: kode };
    }
    return null;
  };

  /* ---------- gaya dokumen ---------- */
  D.css = function (o) {
    var u = D.UKURAN[o.ukuran] || D.UKURAN.A4, tpl = o.template || {}, font = (S.Tema.FONT_DOKUMEN[tpl.font] || S.Tema.FONT_DOKUMEN.sans).css;
    var aksen = tpl.aksen || o.aksenTema || '#02403E', pt = o.ukuran === 'struk' ? 8.5 : (Number(tpl.ukuran) || 11), penuh = tpl.tabel === 'penuh';
    var lebar = u.lebar - 2 * u.margin;
    return '@page{size:' + (o.ukuran === 'struk' ? u.lebar + 'mm auto' : o.ukuran) + ';margin:' + u.margin + 'mm}' +
      '*{box-sizing:border-box}html,body{margin:0;padding:0}body{font-family:' + font + ';font-size:' + pt + 'pt;color:#111;line-height:1.35;font-variant-numeric:tabular-nums}' +
      '.lembar{position:relative;width:' + lebar + 'mm;margin:0 auto;background:#fff}' +
      '.lembar+.lembar{page-break-before:always;break-before:page}' +
      'table{border-collapse:collapse;width:100%}td,th{vertical-align:top;padding:0}' +
      '.kop td{vertical-align:middle}.kop .logo{width:' + (o.ukuran === 'A4' ? 22 : 17) + 'mm}.kop img{width:' + (o.ukuran === 'A4' ? 20 : 15) + 'mm;height:auto;display:block}' +
      '.kop .nama{font-size:' + (pt + 3) + 'pt;font-weight:bold;letter-spacing:.2px}.kop .alamat{font-size:' + (pt - 1.5) + 'pt;color:#444}' +
      '.kop-garis{border-bottom:2px solid ' + aksen + ';margin:2.5mm 0 3.5mm}' +
      '.kop.tengah td{text-align:center}.kop.tengah img{margin:0 auto 1.5mm}' +
      '.judul td{vertical-align:bottom}.judul h1{margin:0;font-size:' + (pt + 2) + 'pt;letter-spacing:.6px;color:' + aksen + '}' +
      '.judul .no{text-align:right;font-size:' + (pt - 1) + 'pt;white-space:nowrap}.judul .no b{font-size:' + pt + 'pt}' +
      '.meta{margin:3mm 0}.meta td{padding:.8mm 0}.meta .l{width:34%;color:#444}.meta .t{width:3%}' +
      '.par{margin:2mm 0 3mm;text-align:justify}' +
      '.rinci th{font-size:' + (pt - 1.5) + 'pt;text-transform:uppercase;letter-spacing:.4px;text-align:left;color:#333;padding:1.6mm 1.6mm;border-bottom:1px solid #555;' + (penuh ? 'border:1px solid #555;' : '') + '}' +
      '.rinci td{padding:1.5mm 1.6mm;border-bottom:1px solid #ccc;' + (penuh ? 'border:1px solid #888;' : '') + '}' +
      '.rinci .u{text-align:right;white-space:nowrap}.rinci tfoot td{font-weight:bold;border-top:1.5px solid #333;border-bottom:' + (penuh ? '1px solid #888' : '0') + '}' +
      '.ringkas{margin:2mm 0 3mm}.ringkas td{border:1px solid #ccc;padding:1.8mm 2mm;width:25%}.ringkas .k{font-size:' + (pt - 2) + 'pt;color:#555;text-transform:uppercase}.ringkas .v{font-weight:bold;font-size:' + (pt + 1) + 'pt;white-space:nowrap}' +
      '.jml{margin:3.5mm 0 2mm}.jml td{vertical-align:middle}.jml .kotak{border:1.5px solid ' + aksen + ';padding:2mm 3mm;font-size:' + (pt + 3) + 'pt;font-weight:bold;white-space:nowrap;width:1%}' +
      '.jml .tb{padding-left:3mm;font-style:italic;color:#333}' +
      '.cat{margin:2mm 0;font-size:' + (pt - 1) + 'pt;color:#333}' +
      '.ttd{margin-top:5mm}.ttd td{text-align:center;width:33.3%;padding:0 1.5mm}.ttd .p{font-size:' + (pt - 1) + 'pt;color:#333;height:' + (o.ukuran === 'A4' ? 20 : 15) + 'mm}.ttd .n{font-weight:bold;border-bottom:1px solid #333;display:inline-block;min-width:30mm;padding:0 1mm}' +
      '.tempat{text-align:right;margin-top:4mm;font-size:' + (pt - 1) + 'pt}' +
      '.kaki{margin-top:5mm;border-top:1px solid #ddd;padding-top:2mm;font-size:' + (pt - 2.5) + 'pt;color:#555}.kaki td{vertical-align:middle}.kaki .qr{width:24mm}.kaki .qr img{width:21mm;height:21mm;display:block}' +
      '.batal-banner{border:1.5px solid #C4161C;color:#C4161C;text-align:center;font-weight:bold;letter-spacing:2px;padding:1.5mm;margin:2mm 0}' +
      '.wm{position:absolute;left:0;right:0;top:38%;text-align:center;font-size:' + (o.ukuran === 'A4' ? 64 : 44) + 'pt;font-weight:bold;letter-spacing:6px;color:rgba(196,22,28,.16);transform:rotate(-24deg);pointer-events:none}' +
      '.peringatan-kop{background:#FFF4D6;border:1px solid #7A4B00;color:#7A4B00;padding:1.5mm 2mm;margin-bottom:2mm;font-size:' + (pt - 1) + 'pt}' +
      /* struk */
      '.struk{font-family:"Courier New",Courier,monospace;font-size:8.5pt}.struk .c{text-align:center}.struk img.logo{width:16mm;margin:0 auto 1mm;display:block}' +
      '.struk .garis{border-top:1px dashed #333;margin:1.5mm 0}.struk td{padding:.4mm 0}.struk .u{text-align:right;white-space:nowrap}.struk .qr img{width:20mm;height:20mm;margin:1mm auto;display:block}';
  };

  function baris2(kolom, r) {
    return '<tr>' + kolom.map(function (k, i) { var v = r[i]; var isi = k.uang ? (v === '' || v == null ? '' : F.rupiah(v)) : esc(v == null ? '' : v); return '<td' + (k.uang ? ' class="u"' : '') + '>' + isi + '</td>'; }).join('') + '</tr>';
  }

  /* lembar → HTML satu halaman. o: { ukuran, template, aksenTema, profil, logo, logoMono, qr, urlVerifikasi, peringatan, dicetak } */
  D.htmlLembar = function (L, o) {
    var p = o.profil || S.SETELAN_BAWAAN.profil, tpl = o.template || {}, batal = L.status === 'dibatalkan';
    var kaki = '<table class="kaki"><tr>' + (o.qr ? '<td class="qr"><img src="' + o.qr + '" alt="QR verifikasi"></td>' : '') +
      '<td>' + (L.verifikasi ? 'Kode verifikasi <b>' + esc(L.verifikasi) + '</b><br>Pindai QR atau buka ' + esc(o.urlVerifikasi || 'halaman verifikasi') + '<br>' : '') +
      'Dicetak ' + esc(o.dicetak || '') + (tpl.catatan_kaki ? '<br>' + esc(tpl.catatan_kaki) : '') + '</td></tr></table>';
    if (L.struk) {
      var tot = 0;
      return '<div class="lembar struk">' + (batal ? '<div class="batal-banner">DIBATALKAN</div>' : '') +
        (o.logoMono ? '<img class="logo" src="' + o.logoMono + '" alt="">' : '') + '<div class="c"><b>' + esc(p.nama_singkat || p.nama) + '</b><br>' + esc(p.alamat) + '</div>' +
        '<div class="garis"></div><table><tr><td>' + esc(L.nomor) + '</td><td class="u">' + esc(F.tanggal(L.tanggal, 'angka')) + '</td></tr>' + (L.anggota ? '<tr><td colspan="2">' + esc(L.anggota.nama) + ' (' + esc(L.anggota.no_anggota) + ')</td></tr>' : '') + '</table><div class="garis"></div><table>' +
        L.item.map(function (it) { var s = it.qty * it.harga; tot += s; return '<tr><td colspan="2">' + esc(it.nama) + '</td></tr><tr><td>' + it.qty + ' x ' + F.ribuan(it.harga) + '</td><td class="u">' + F.ribuan(s) + '</td></tr>'; }).join('') +
        '</table><div class="garis"></div><table><tr><td><b>TOTAL</b></td><td class="u"><b>' + F.rupiah(tot) + '</b></td></tr><tr><td>Bayar</td><td class="u">' + F.rupiah(L.bayar) + '</td></tr><tr><td>Kembali</td><td class="u">' + F.rupiah(L.bayar - tot) + '</td></tr></table>' +
        '<div class="garis"></div>' + (o.qr ? '<div class="qr"><img src="' + o.qr + '" alt=""></div>' : '') + '<div class="c">' + (L.verifikasi ? 'Kode ' + esc(L.verifikasi) + '<br>' : '') + 'Terima kasih</div></div>';
    }
    var kop = tpl.kop === 'tengah'
      ? '<table class="kop tengah"><tr><td>' + (o.logo ? '<img src="' + o.logo + '" alt="">' : '') + '<div class="nama">' + esc(p.nama) + '</div><div class="alamat">' + esc(p.alamat) + (p.npwp ? ' · NPWP ' + esc(p.npwp) : '') + '</div></td></tr></table>'
      : '<table class="kop"><tr>' + (o.logo ? '<td class="logo"><img src="' + o.logo + '" alt=""></td>' : '') + '<td><div class="nama">' + esc(p.nama) + '</div><div class="alamat">' + esc(p.alamat) + (p.npwp ? '<br>NPWP ' + esc(p.npwp) : '') + (p.telepon ? ' · Telp. ' + esc(p.telepon) : '') + '</div></td></tr></table>';
    var h = '<div class="lembar">' + (batal ? '<div class="wm">DIBATALKAN</div>' : '') + (o.peringatan ? '<div class="peringatan-kop">' + esc(o.peringatan) + '</div>' : '') + kop + '<div class="kop-garis"></div>' +
      '<table class="judul"><tr><td><h1>' + esc(L.judul) + '</h1></td><td class="no">' + esc(L.labelNomor || 'Nomor') + ': <b>' + esc(L.nomor || '-') + '</b><br>' + esc(L.labelTanggal || 'Tanggal') + ': ' + esc(F.tanggal(L.tanggal, 'panjang')) + '</td></tr></table>' +
      (batal ? '<div class="batal-banner">DOKUMEN INI DIBATALKAN</div>' : '') +
      (L.paragraf ? '<div class="par">' + esc(L.paragraf) + '</div>' : '') +
      (L.meta ? '<table class="meta">' + L.meta.map(function (m) { return '<tr><td class="l">' + esc(m[0]) + '</td><td class="t">:</td><td>' + esc(m[1]) + '</td></tr>'; }).join('') + '</table>' : '') +
      (L.ringkas ? '<table class="ringkas"><tr>' + L.ringkas.map(function (r) { return '<td><div class="k">' + esc(r[0]) + '</div><div class="v">' + F.rupiah(r[1]) + '</div></td>'; }).join('') + '</tr></table>' : '');
    if (L.tabel) {
      var k = L.tabel.kolom;
      h += '<table class="rinci"><thead><tr>' + k.map(function (c) { return '<th' + (c.uang ? ' style="text-align:right"' : '') + '>' + esc(c.l) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        (L.tabel.baris.length ? L.tabel.baris.map(function (r) { return baris2(k, r); }).join('') : '<tr><td colspan="' + k.length + '">Belum ada transaksi.</td></tr>') + '</tbody>' +
        (L.tabel.total ? '<tfoot>' + baris2(k, L.tabel.total) + '</tfoot>' : '') + '</table>';
    }
    if (L.jumlah != null && !L.tanpaTerbilang) h += '<table class="jml"><tr><td class="kotak">' + F.rupiah(L.jumlah) + '</td><td class="tb">Terbilang: ' + esc(F.terbilangRupiah(L.jumlah)) + '</td></tr></table>';
    if (L.catatan) h += '<div class="cat">' + esc(L.catatan) + '</div>';
    h += '<div class="tempat">Bontang, ' + esc(F.tanggal(L.tanggal, 'panjang')) + '</div>' +
      '<table class="ttd"><tr>' + L.ttd.map(function (t) { return '<td><div class="p">' + esc(t.peran) + '</div><span class="n">' + (esc(t.nama) || '&nbsp;') + '</span></td>'; }).join('') + '</tr></table>' + kaki + '</div>';
    return h;
  };
  /* dokumen utuh (satu atau banyak lembar) */
  D.html = function (daftarLembar, o) {
    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>' + esc(o.judul || 'Dokumen') + '</title><style>' + D.css(o) + (o.cssTambahan || '') + '</style></head><body>' +
      daftarLembar.map(function (L) { return D.htmlLembar(L, o); }).join('') + '</body></html>';
  };
}]);
