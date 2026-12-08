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
    bast: { nama: 'BAST Hibah', grup: 'Aset & Hibah', ukuran: 'A4', nyata: true },
    inventaris: { nama: 'Kartu Inventaris Aset', grup: 'Aset & Hibah', ukuran: 'A5', nyata: true },
    lap_phu: { nama: 'Laporan Perhitungan Hasil Usaha', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_posisi: { nama: 'Laporan Posisi Keuangan', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_ekuitas: { nama: 'Laporan Perubahan Ekuitas', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_aruskas: { nama: 'Laporan Arus Kas', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_calk: { nama: 'Catatan atas Laporan Keuangan', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_lajur: { nama: 'Neraca Lajur', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_neraca_saldo: { nama: 'Neraca Saldo', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
    lap_likuiditas: { nama: 'Laporan Likuiditas kepada Pengurus', grup: 'Laporan Keuangan', ukuran: 'A4', nyata: true, laporan: true },
<<<<<<< HEAD
    pencairan: { nama: 'Tanda Terima Pencairan Pinjaman', grup: 'Unit Usaha', ukuran: 'A5', nyata: true },
    angsuran: { nama: 'Kwitansi Angsuran Pinjaman', grup: 'Unit Usaha', ukuran: 'A5', nyata: true },
    struk: { nama: 'Nota / Struk Penjualan Gerai', grup: 'Unit Usaha', ukuran: 'struk', nyata: true },
    bukti_potong: { nama: 'Bukti Potong Bunga Simpanan', grup: 'SHU & Pajak', ukuran: 'A5', nyata: true },
    lap_shu: { nama: 'Usulan Pembagian SHU', grup: 'SHU & Pajak', ukuran: 'A4', nyata: true, laporan: true },
    lap_pajak: { nama: 'Laporan Kewajiban Pajak kepada Atasan', grup: 'SHU & Pajak', ukuran: 'A4', nyata: true, laporan: true }
  };
  D.LAPORAN = [];
=======
    pencairan: { nama: 'Tanda Terima Pencairan Pinjaman', grup: 'Unit Usaha', ukuran: 'A5', tahap: 3 },
    angsuran: { nama: 'Kwitansi Angsuran Pinjaman', grup: 'Unit Usaha', ukuran: 'A5', tahap: 3 },
    struk: { nama: 'Nota / Struk Penjualan Gerai', grup: 'Unit Usaha', ukuran: 'struk', tahap: 3 },
    bukti_potong: { nama: 'Bukti Potong Bunga Simpanan', grup: 'Pajak', ukuran: 'A5', tahap: 3 }
  };
  D.LAPORAN = [['shu', 'Usulan Pembagian SHU'], ['pajak', 'Kewajiban Pajak']];   // Tahap 3
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  D.PERINGATAN_UJI = 'PERINGATAN: ada uji keterkaitan antarlaporan yang belum cocok. Periksa sebelum laporan disahkan.';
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
        status: d.status || 'sah', verifikasi: d.kode_verifikasi };
    },
    inventaris: function (d, profil) {
      return { judul: 'KARTU INVENTARIS ASET', nomor: d.kode, tanggal: d.tanggal, labelNomor: 'Kode aset', labelTanggal: 'Tanggal perolehan',
        meta: [['Nama aset', d.nama], ['Sumber dana', d.sumber], ['Kondisi', d.kondisi], ['Lokasi', d.lokasi], ['Keterangan', d.keterangan]],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Nilai', uang: 1 }], baris: [['Nilai perolehan', d.nilai]] }, jumlah: d.nilai,
        ttd: ttd3(profil, { peran: 'Pemegang aset', nama: d.pemegang }), status: d.status || 'sah', verifikasi: d.kode_verifikasi };
    },
    pencairan: function (d, profil) {
<<<<<<< HEAD
      return { judul: 'TANDA TERIMA PENCAIRAN PINJAMAN', nomor: d.no_pinjaman, tanggal: d.tanggal,
        meta: [['Peminjam', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Jangka waktu', d.tenor + ' bulan'], ['Jasa pinjaman', d.jasa], ['Diterima dari', D.SUMBER[d.sumber_dana] || '-'], ['No. bukti jurnal', d.no_bukti || '-']].concat(d.keterangan ? [['Keperluan', d.keterangan]] : []),
        tabel: { kecil: true, kolom: [{ l: 'Ke' }, { l: 'Jatuh tempo' }, { l: 'Pokok', uang: 1 }, { l: 'Jasa', uang: 1 }, { l: 'Angsuran', uang: 1 }], baris: d.jadwal.map(function (j) { return [j.ke, F.tanggal(j.tanggal), j.pokok, j.jasa, j.pokok + j.jasa]; }),
          total: ['', 'Jumlah', d.jadwal.reduce(function (a, j) { return a + j.pokok; }, 0), d.jadwal.reduce(function (a, j) { return a + j.jasa; }, 0), d.jadwal.reduce(function (a, j) { return a + j.pokok + j.jasa; }, 0)] },
        catatan: 'Dengan menandatangani tanda terima ini, peminjam menyatakan telah menerima uang pinjaman di atas dan bersedia mengangsur sesuai jadwal.',
        jumlah: d.jumlah, ttd: ttd3(profil, { peran: 'Penerima pinjaman', nama: d.anggota.nama }), status: d.status, verifikasi: d.kode_verifikasi };
    },
    angsuran: function (d, profil) {
      return { judul: 'KWITANSI ANGSURAN PINJAMAN', nomor: d.no_kwitansi, tanggal: d.tanggal,
        meta: [['Telah terima dari', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['No. pinjaman', d.no_pinjaman], ['Angsuran ke', d.ke + (d.tenor ? ' dari ' + d.tenor : '')], ['Diterima di', D.SUMBER[d.sumber_dana] || '-'], ['No. bukti jurnal', d.no_bukti || '-']],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Jumlah', uang: 1 }], baris: [['Angsuran pokok', d.pokok], ['Jasa pinjaman', d.jasa]], total: ['Jumlah dibayar', d.pokok + d.jasa] },
        catatan: d.sisa > 0 ? 'Sisa pokok pinjaman setelah angsuran ini: ' + F.rupiah(d.sisa) + '.' : 'Pinjaman LUNAS dengan angsuran ini.', jumlah: d.pokok + d.jasa,
        ttd: ttd3(profil, { peran: 'Penyetor', nama: d.anggota.nama }), status: d.status, verifikasi: d.kode_verifikasi };
    },
    struk: function (d) {
      var total = d.item.reduce(function (a, b) { return a + Math.round(b.qty * b.harga); }, 0);
      return { judul: 'NOTA PENJUALAN', nomor: d.no_bukti, tanggal: d.tanggal, jam: d.jam || '', struk: true, item: d.item, total: total, bayar: d.bayar == null ? total : d.bayar, metode: d.sumber_dana === 'bank' ? 'Transfer' : 'Tunai',
        anggota: d.anggota, kaki: d.kaki || 'Terima kasih', status: d.status || 'sah', verifikasi: d.kode_verifikasi };
    },
    bukti_potong: function (d, profil) {
      return { judul: 'BUKTI POTONG PPh ATAS BUNGA SIMPANAN', nomor: d.no_bukti, tanggal: d.tanggal,
        meta: [['Nama anggota', d.anggota.nama + '  (' + d.anggota.no_anggota + ')'], ['Masa pajak', F.periodeLabel(d.periode, true)], ['Tarif', String(d.tarif).replace('.', ',') + '%']],
        tabel: { kolom: [{ l: 'Uraian' }, { l: 'Jumlah', uang: 1 }], baris: [['Bunga simpanan sukarela bulan ini', d.bunga], ['PPh dipotong', d.pajak], ['Bunga diterima anggota', d.bunga - d.pajak]] },
        catatan: d.pajak ? 'Bunga melebihi ' + F.rupiah(d.batas || 240000) + ' per bulan sehingga tarif ' + String(d.tarif).replace('.', ',') + '% dikenakan atas seluruh bunga bulan ini.' : 'Bunga tidak melebihi ' + F.rupiah(d.batas || 240000) + ' per bulan, sehingga tarif 0%. Bukti potong tetap diterbitkan.', jumlah: d.pajak,
        ttd: [{ peran: 'Pemotong, ' + (profil.ttd_pembuat_jabatan || 'Bendahara'), nama: profil.ttd_pembuat }, { peran: 'Anggota', nama: d.anggota.nama }, { peran: 'Mengetahui, ' + (profil.ttd_pengurus_jabatan || 'Ketua'), nama: profil.ttd_pengurus }],
        status: d.status || 'sah', verifikasi: d.kode_verifikasi };
=======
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
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    }
  };
  /* ---------- laporan keuangan (5.9, 5.10) ---------- */
  function periodeLap(d) { return F.tanggal(d.dari, 'panjang') + ' – ' + F.tanggal(d.sampai, 'panjang'); }
  function ttdLap(profil) { return [{ peran: 'Dibuat oleh, ' + (profil.ttd_pembuat_jabatan || 'Bendahara'), nama: profil.ttd_pembuat || '' }, { peran: 'Mengetahui, ' + (profil.ttd_pengurus_jabatan || 'Ketua'), nama: profil.ttd_pengurus || '' }]; }
  function barisLap(rows) { return rows.map(function (r) { return { sel: [r.label, r.nilai == null ? '' : r.nilai], k: r.k || '' }; }); }
  function lap(judul, d, profil, isi) {
    return Object.assign({ judul: judul, nomor: d.dari ? periodeLap(d) : F.tanggal(d.sampai || d.per, 'panjang'), labelNomor: d.dari ? 'Periode' : 'Per tanggal', tanggal: d.sampai || d.per, labelTanggal: 'Disusun per',
      tanpaTerbilang: true, ttd: ttdLap(profil), status: 'sah', verifikasi: '', peringatan: d.uji_lolos === false ? D.PERINGATAN_UJI : '' }, isi);
  }
  bentuk.lap_phu = function (d, profil) { return lap('LAPORAN PERHITUNGAN HASIL USAHA', d, profil, { tabel: { kolom: [{ l: 'Pos' }, { l: 'Rupiah', uang: 2 }], baris: barisLap(d.phu.baris) } }); };
  bentuk.lap_posisi = function (d, profil) { return lap('LAPORAN POSISI KEUANGAN', { sampai: d.sampai, uji_lolos: d.uji_lolos }, profil, { tabel: { kolom: [{ l: 'Pos' }, { l: 'Rupiah', uang: 2 }], baris: barisLap(d.posisi.baris) } }); };
  bentuk.lap_ekuitas = function (d, profil) {
    return lap('LAPORAN PERUBAHAN EKUITAS', d, profil, { tabel: { kecil: true, kolom: [{ l: 'Keterangan' }].concat(d.ekuitas.kolom.map(function (k) { return { l: k.label, uang: 2 }; })), baris: d.ekuitas.baris.map(function (r) { return { sel: [r.label].concat(r.nilai), k: r.k || '' }; }) } });
  };
  bentuk.lap_aruskas = function (d, profil) { return lap('LAPORAN ARUS KAS', d, profil, { catatan: 'Disusun dengan metode langsung.', tabel: { kolom: [{ l: 'Kegiatan' }, { l: 'Rupiah', uang: 2 }], baris: barisLap(d.aruskas.baris) } }); };
  bentuk.lap_calk = function (d, profil) { return lap('CATATAN ATAS LAPORAN KEUANGAN', d, profil, { bagian: d.calk.map(function (c) { return { judul: c.bagian + '. ' + c.judul, teks: c.isi }; }) }); };
  bentuk.lap_lajur = function (d, profil) {
    var t = d.lajur.total;
    return lap('NERACA LAJUR', d, profil, { tabel: { kecil: true, kolom: [{ l: 'Akun' }, { l: 'Sebelum D', uang: 2 }, { l: 'Sebelum K', uang: 2 }, { l: 'Penyesuaian D', uang: 2 }, { l: 'Penyesuaian K', uang: 2 }, { l: 'Sesudah D', uang: 2 }, { l: 'Sesudah K', uang: 2 }],
      baris: d.lajur.baris.map(function (r) { return { sel: [(r.kode ? r.kode + ' ' : '') + r.nama, r.sd, r.sk, r.pd, r.pk, r.ad, r.ak] }; }), total: ['Jumlah', t.sd, t.sk, t.pd, t.pk, t.ad, t.ak] } });
  };
  bentuk.lap_neraca_saldo = function (d, profil) {
    return lap('NERACA SALDO' + (d.mode === 'sebelum_penutup' ? ' (SEBELUM TUTUP BUKU)' : d.ditutup ? ' (SETELAH TUTUP BUKU)' : ''), { per: d.per }, profil, { tabel: { kolom: [{ l: 'Kode' }, { l: 'Nama akun' }, { l: 'Debit', uang: 2 }, { l: 'Kredit', uang: 2 }],
      baris: d.baris.map(function (r) { return [r.kode, r.nama, r.debit, r.kredit]; }), total: ['', 'Jumlah', d.total_debit, d.total_kredit] } });
  };
  bentuk.lap_likuiditas = function (d, profil) {
    var r = d.rekap, ras = d.rasio, k = d.kebijakan || {}, rp = function (x) { return x == null ? 'Belum ditetapkan' : F.rupiah(x); };
    function rasioBaris(nama, rumus, x) { return [nama, rumus, x.nilai == null ? 'Tidak dapat dihitung' : F.persen(x.nilai, 2), '> ' + String(x.batas).replace('.', ',') + '%', x.kesimpulan]; }
    return lap('LAPORAN LIKUIDITAS KEPADA PENGURUS', { per: d.per }, profil, {
      bagian: [
        { judul: '1. Rekap data keuangan', tabel: { kolom: [{ l: 'Pos' }, { l: 'Rupiah', uang: 1 }], baris: [['Kas', r.kas], ['Bank', r.bank], ['Aset likuid (Kas + Bank)', r.aset_likuid], ['Piutang pinjaman anggota (neto)', r.piutang_neto], ['Persediaan barang gerai', r.persediaan], ['Aset lancar', r.aset_lancar], ['Utang lancar', r.utang_lancar], ['Total aset', r.total_aset], ['Total liabilitas', r.total_liabilitas], ['Total ekuitas', r.total_ekuitas], ['Partisipasi bruto (tahun berjalan)', r.partisipasi_bruto], ['SHU sebelum pajak (tahun berjalan)', r.shu_sebelum_pajak]] } },
        { judul: '2. Tiga rasio likuiditas', tabel: { kecil: true, kolom: [{ l: 'Rasio' }, { l: 'Rumus' }, { l: 'Angka' }, { l: 'Batas' }, { l: 'Kesimpulan' }], baris: [rasioBaris('Cash Ratio', '(Kas + Bank) ÷ utang lancar', ras.cash), rasioBaris('Current Ratio', 'Aset lancar ÷ utang lancar', ras.current), rasioBaris('Quick Ratio', '(Aset lancar − persediaan) ÷ utang lancar', ras.quick)] } },
        { judul: '3. Dana menganggur dan dana yang dapat dipinjamkan', tabel: { kolom: [{ l: 'Langkah' }, { l: 'Rupiah' }], baris: [['Aset likuid', F.rupiah(r.aset_likuid)], ['Saldo kas minimum (ditetapkan Pengurus)', rp(d.saldo_kas_minimum)], ['Dana menganggur', rp(d.dana_menganggur)], ['Kewajiban jatuh tempo 1 bulan', F.rupiah(d.kewajiban_1_bulan)], ['Dana yang dapat dipinjamkan', rp(d.dana_dipinjamkan)]] } },
        { judul: '4. Kebijakan likuiditas', tabel: { kolom: [{ l: 'Butir' }, { l: 'Isian' }], baris: [['Kebijakan likuiditas minimum', k.kebijakan_minimum || '-'], ['Dasar penetapan saldo kas minimum', k.dasar || '-'], ['Dokumen pendukung kewajiban', k.dokumen_pendukung || '-'], ['Kebutuhan cadangan (reserve)', k.kebijakan_cadangan || '-'], ['Kebijakan penghimpunan dana', k.kebijakan_penghimpunan || '-'], ['Kebijakan penempatan dana', k.kebijakan_penempatan || '-']] } },
        { judul: '5. Aset produktif dan liabilitas sensitif jasa', tabel: { kolom: [{ l: 'Kelompok' }, { l: 'Pos' }, { l: 'Rupiah', uang: 1 }], baris: d.produktif.map(function (x) { return ['Aset produktif', x.nama, x.nilai]; }).concat(d.sensitif.map(function (x) { return ['Liabilitas sensitif jasa', x.nama, x.nilai]; })) } },
        { judul: '6. Ringkasan', teks: d.laporan.ringkasan }, { judul: '7. Evaluasi', teks: d.laporan.evaluasi }, { judul: '8. Usulan tindakan', teks: d.laporan.usulan }
      ], ttd: [{ peran: profil.ttd_pembuat_jabatan || 'Bendahara', nama: profil.ttd_pembuat || '' }, { peran: 'Diterima, ' + (profil.ttd_pengurus_jabatan || 'Ketua'), nama: profil.ttd_pengurus || '' }] });
  };
  /* tabel umum (ekspor PDF/cetak 7 tabel): { judul, sub, kolom, baris, total } */
<<<<<<< HEAD
  /* ---------- SHU (FR-11.7) & laporan pajak kepada atasan (FR-12.7) ---------- */
  bentuk.lap_shu = function (d, profil) {
    var ditetapkan = d.status === 'ditetapkan', pos = d.pos || [], ang = (d.anggota || []).filter(function (r) { return r.total || r.modal || r.transaksi; });
    var sub = d.dasar === 'sebelum_pajak' ? 'sebelum pajak' : 'setelah pajak';
    return { judul: (ditetapkan ? 'PEMBAGIAN SHU TAHUN BUKU ' : 'USULAN PEMBAGIAN SHU TAHUN BUKU ') + d.tahun, nomor: F.tanggal(d.dari, 'panjang') + ' – ' + F.tanggal(d.sampai, 'panjang'), labelNomor: 'Periode', tanggal: ditetapkan && d.tanggal_rat ? d.tanggal_rat : d.sampai, labelTanggal: ditetapkan ? 'Ditetapkan RAT' : 'Disusun per',
      tanpaTerbilang: true, status: 'sah', verifikasi: '', peringatan: ditetapkan ? '' : 'USULAN — persentase pembagian ditetapkan oleh Rapat Anggota (UU 25/1992 Pasal 45 dan AD/ART).',
      ringkas: [['SHU sebelum pajak', d.shu_sebelum_pajak], ['Pajak penghasilan', d.pajak], ['SHU yang dibagi (' + sub + ')', d.shu_dibagi]],
      bagian: [
        { judul: 'Tabel usulan pembagian SHU untuk Rapat Anggota', tabel: { kolom: [{ l: 'Pos' }, { l: 'Persen' }, { l: 'Jumlah', uang: 1 }, { l: 'Keterangan' }],
          baris: pos.map(function (x) { return [x.nama + (x.dibagi ? ' *' : ''), String(x.persen).replace('.', ',') + '%', x.nilai, x.ket || '']; }), total: ['Jumlah', '100%', pos.reduce(function (a, x) { return a + x.nilai; }, 0), ''] } },
        { judul: 'Tabel besaran SHU anggota', teks: '* Pos yang dibagikan kepada anggota: jasa modal menurut simpanan ' + (d.dasar_modal || ['pokok', 'wajib']).join(' + ') + ', jasa usaha menurut transaksi anggota (belanja gerai + jasa pinjaman). Pembulatan ke rupiah; selisih pembulatan pada bagian terbesar.',
          tabel: { kecil: true, kolom: [{ l: 'No.' }, { l: 'Anggota' }, { l: 'Simpanan', uang: 1 }, { l: 'Transaksi', uang: 1 }, { l: 'Jasa modal', uang: 1 }, { l: 'Jasa usaha', uang: 1 }, { l: 'SHU diterima', uang: 1 }],
            baris: ang.map(function (r, i) { return [i + 1, r.nama + ' (' + r.no_anggota + ')', r.modal, r.transaksi, r.jasa_modal, r.jasa_usaha, r.total]; }),
            total: ['', 'Jumlah', ang.reduce(function (a, r) { return a + r.modal; }, 0), ang.reduce(function (a, r) { return a + r.transaksi; }, 0), ang.reduce(function (a, r) { return a + r.jasa_modal; }, 0), ang.reduce(function (a, r) { return a + r.jasa_usaha; }, 0), ang.reduce(function (a, r) { return a + r.total; }, 0)] } }
      ].concat(d.catatan ? [{ judul: 'Catatan', teks: d.catatan }] : []),
      ttd: ttdLap(profil) };
  };
  bentuk.lap_pajak = function (d, profil) {
    var final = d.kategori.kategori === 'final', tarif = final ? 'PPh final ' + String(d.tarif_final).replace('.', ',') + '% × peredaran bruto' : 'Tarif umum ' + String(d.tarif_umum).replace('.', ',') + '% diskon ' + String(d.diskon_umum).replace('.', ',') + '% (efektif ' + String(d.tarif_efektif).replace('.', ',') + '%) × laba kena pajak';
    var stl = { disetor: 'Disetor', nihil: 'Nihil', berjalan: 'Bulan berjalan', terlambat: 'Terlambat', belum: 'Belum disetor', tidak_berlaku: '-' };
    return { judul: 'LAPORAN KEWAJIBAN PEMBAYARAN PAJAK', nomor: 'Tahun pajak ' + d.tahun, labelNomor: 'Periode', tanggal: d.per || d.sampai, labelTanggal: 'Disusun per', tanpaTerbilang: true, status: 'sah', verifikasi: '',
      meta: [['Kepada', 'Pengurus ' + (profil.nama_singkat || profil.nama)], ['NPWP koperasi', profil.npwp || '(belum diisi)'], ['Jenis pajak dan tarif', tarif], ['Dasar kategori', d.kategori.timpa ? 'Ditetapkan manual: ' + d.kategori.timpa.alasan : d.kategori.alasan],
        ['Jumlah pajak setahun', F.rupiah(d.pajak_tahun) + (final ? ' dari peredaran bruto ' + F.rupiah(d.peredaran.total) : ' dari laba kena pajak ' + F.rupiah(d.laba_kena_pajak))],
        ['Batas setor dan lapor', final ? 'Setor paling lambat tanggal ' + d.tgl_setor + ' dan lapor tanggal ' + d.tgl_lapor + ' bulan berikutnya; SPT Tahunan Badan paling lambat ' + F.tanggal(d.spt.batas, 'panjang') : 'SPT Tahunan Badan paling lambat ' + F.tanggal(d.spt.batas, 'panjang')]],
      bagian: [
        { judul: 'Rincian per masa', tabel: { kecil: true, kolom: [{ l: 'Masa' }, { l: 'Peredaran bruto', uang: 1 }, { l: 'PPh final', uang: 1 }, { l: 'Batas setor' }, { l: 'Status' }],
          baris: d.bulan.map(function (b) { return [F.periodeLabel(b.periode, true), b.bruto, b.pph, F.tanggal(b.batas_setor), (stl[b.status] || b.status) + (b.ntpn ? ' · NTPN ' + b.ntpn : '')]; }), total: ['Jumlah', d.peredaran.total, d.pph_final, '', ''] } },
        { judul: final ? 'Ilustrasi tarif umum (persiapan setelah masa final)' : 'Perhitungan tarif umum', tabel: { kolom: [{ l: 'Uraian' }, { l: 'Rupiah', uang: 1 }],
          baris: [['Laba akuntansi (SHU sebelum pajak)', d.phu.shu], ['Koreksi fiskal positif', d.koreksi.positif], ['Koreksi fiskal negatif', -d.koreksi.negatif], ['Laba kena pajak', d.laba_kena_pajak], ['PPh badan (' + String(d.tarif_efektif).replace('.', ',') + '%)', d.pph_umum]] } },
        { judul: 'Catatan', teks: (d.catatan_laporan || '') + 'SHU setelah pajak ' + F.rupiah(d.shu_setelah_pajak) + '. SHU yang diterima anggota bukan objek pajak (UU PPh Pasal 4 ayat 3). ' + (d.bunga && d.bunga.aktif ? 'Bukti potong bunga simpanan dibuat setiap bulan walau pajaknya nol. ' : '') + 'Aturan dan tarif mengikuti pengaturan aplikasi (nilai awal LKP) dan perlu dicocokkan dengan peraturan pajak terbaru.' }
      ], ttd: ttdLap(profil) };
  };
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  bentuk.tabel = function (d, profil) {
    return { judul: d.judul, nomor: d.sub || '', labelNomor: 'Filter', tanggal: d.tanggal, labelTanggal: 'Dicetak', tanpaTerbilang: true, status: 'sah', verifikasi: '',
      tabel: { kecil: d.kolom.length > 5, kolom: d.kolom, baris: d.baris, total: d.total }, ttd: [{ peran: profil.ttd_pembuat_jabatan || 'Bendahara', nama: profil.ttd_pembuat || '' }] };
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
<<<<<<< HEAD
      case 'pencairan': return { no_pinjaman: 'PJM-2026-004', no_bukti: 'BKK-090', tanggal: t, anggota: ang, tenor: 3, jasa: '1,5% per bulan, flat dari pinjaman awal', sumber_dana: 'bank', jumlah: 3000000, keterangan: 'Modal usaha warung', jadwal: [{ ke: 1, tanggal: '2027-01-07', pokok: 1000000, jasa: 45000 }, { ke: 2, tanggal: '2027-02-07', pokok: 1000000, jasa: 45000 }, { ke: 3, tanggal: '2027-03-07', pokok: 1000000, jasa: 45000 }], status: 'sah', kode_verifikasi: kode };
      case 'angsuran': return { no_kwitansi: 'KWT/2026/0420', no_bukti: 'BKM-219', tanggal: t, anggota: ang, ke: 2, tenor: 10, no_pinjaman: 'PJM-2026-004', sumber_dana: 'kas', pokok: 500000, jasa: 75000, sisa: 4000000, status: 'sah', kode_verifikasi: kode };
      case 'struk': return { no_bukti: 'BKM-220', tanggal: t, jam: '10.24', anggota: ang, item: [{ nama: 'Beras 5 kg', qty: 1, harga: 78000 }, { nama: 'Minyak goreng 2 L', qty: 2, harga: 36000 }, { nama: 'Gula pasir 1 kg', qty: 1, harga: 17500 }], bayar: 170000, sumber_dana: 'kas', kaki: 'Terima kasih telah berbelanja di gerai koperasi.', status: 'sah', kode_verifikasi: kode };
      case 'bukti_potong': return { no_bukti: 'BP/2026/0012', tanggal: t, anggota: ang, periode: '2026-11', tarif: 10, bunga: 300000, pajak: 30000, batas: 240000, status: 'sah', kode_verifikasi: kode };
      case 'lap_shu': return contohSHU();
      case 'lap_pajak': return contohPajak();
=======
      case 'pencairan': return { no_bukti: 'BKK-090', tanggal: t, anggota: ang, tenor: 3, jasa: '1,5% flat per bulan', sumber_dana: 'bank', jumlah: 3000000, jadwal: [{ ke: 1, tanggal: '2027-01-07', pokok: 1000000, jasa: 45000 }, { ke: 2, tanggal: '2027-02-07', pokok: 1000000, jasa: 45000 }, { ke: 3, tanggal: '2027-03-07', pokok: 1000000, jasa: 45000 }], kode_verifikasi: kode };
      case 'angsuran': return { no_bukti: 'BKM-219', tanggal: t, anggota: ang, ke: 2, tenor: 10, no_pinjaman: 'PJM-2026-004', pokok: 500000, jasa: 75000, sisa: 4000000, kode_verifikasi: kode };
      case 'struk': return { no_bukti: 'BKM-220', tanggal: t, anggota: ang, item: [{ nama: 'Beras 5 kg', qty: 1, harga: 78000 }, { nama: 'Minyak goreng 2 L', qty: 2, harga: 36000 }, { nama: 'Gula pasir 1 kg', qty: 1, harga: 17500 }], bayar: 170000, kode_verifikasi: kode };
      case 'bukti_potong': return { no_bukti: 'BP/2026/0012', tanggal: t, anggota: ang, periode: '2026-11', tarif: 10, bunga: 300000, pajak: 30000, kode_verifikasi: kode };
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    }
    if (/^lap_/.test(jenis)) return contohLaporan(jenis);
    return null;
  };
<<<<<<< HEAD
  /* contoh SHU & pajak = soal LKP KDKMP Sukamaju 2025 (belanja Pak Yanto mengikuti isian Form 4: transaksi Rp3,4 juta) */
  function contohSHU() {
    var pos = [['Dana cadangan', 40, false, 1246000, 'Menambah modal koperasi, tidak dibagikan'], ['Jasa modal anggota', 20, true, 623000, 'Dibagikan menurut simpanan pokok + wajib'], ['Jasa usaha anggota', 20, true, 623000, 'Dibagikan menurut transaksi anggota'],
      ['Dana pengurus dan pengawas', 5, false, 155750, 'Imbalan tata kelola'], ['Dana karyawan', 5, false, 155750, 'Insentif pegawai'], ['Dana pendidikan', 5, false, 155750, 'Pelatihan anggota'], ['Dana sosial', 5, false, 155750, 'Kegiatan sosial']];
    var ang = [['Bu Wati', 'A-01', 4000000, 5800000, 166133, 212553], ['Pak Darto', 'A-02', 3000000, 4800000, 124600, 175906], ['Pak Yanto', 'A-03', 3000000, 3400000, 124600, 124600], ['Bu Sari', 'A-04', 3000000, 2000000, 124600, 73294], ['Pak Joko', 'A-05', 2000000, 1000000, 83067, 36647]];
    return { tahun: 2025, dari: '2025-01-01', sampai: '2025-12-31', status: 'usulan', dasar: 'setelah_pajak', shu_sebelum_pajak: 3200000, pajak: 85000, shu_dibagi: 3115000, dasar_modal: ['pokok', 'wajib'],
      pos: pos.map(function (p) { return { nama: p[0], persen: p[1], dibagi: p[2], nilai: p[3], ket: p[4] }; }),
      anggota: ang.map(function (a) { return { nama: a[0], no_anggota: a[1], modal: a[2], transaksi: a[3], jasa_modal: a[4], jasa_usaha: a[5], total: a[4] + a[5] }; }) };
  }
  function contohPajak() {
    var bulan = []; for (var i = 1; i <= 12; i++) { var per = '2025-' + (i < 10 ? '0' : '') + i, br = i === 6 ? 15000000 : i === 11 ? 2000000 : 0; bulan.push({ periode: per, bruto: br, pph: Math.round(br * 0.005), batas_setor: F.tambahBulan(per, 1) + '-15', status: br ? 'disetor' : 'nihil', ntpn: br ? 'CONTOH' + i : '' }); }
    return { tahun: 2025, dari: '2025-01-01', sampai: '2025-12-31', per: '2025-12-31', kategori: { kategori: 'final', alasan: 'Tahun pajak ke-1 dari 4 sejak terdaftar 2025 dan peredaran bruto tidak melebihi Rp 4.800.000.000 setahun.' }, tarif_final: 0.5, tarif_umum: 22, diskon_umum: 50, tarif_efektif: 11,
      peredaran: { total: 17000000 }, bulan: bulan, pph_final: 85000, phu: { shu: 3200000 }, koreksi: { positif: 0, negatif: 0 }, laba_kena_pajak: 3200000, pph_umum: 352000, pajak_tahun: 85000, shu_setelah_pajak: 3115000,
      tgl_setor: 15, tgl_lapor: 20, spt: { batas: '2026-04-30' }, bunga: { aktif: true } };
  }
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  /* contoh laporan = angka soal LKP KDKMP Sukamaju tahun 2025 (koperasi rekaan untuk latihan) */
  function contohLaporan(jenis) {
    var jt = function (x) { return x * 1e6; }, d = { dari: '2025-01-01', sampai: '2025-12-31', uji_lolos: true };
    d.phu = { baris: [{ label: 'Partisipasi jasa pinjaman anggota', nilai: jt(2) }, { label: 'Partisipasi penjualan barang gerai', nilai: jt(15) }, { label: 'Jumlah partisipasi bruto', nilai: jt(17), k: 'sub' }, { label: 'Harga pokok penjualan', nilai: -jt(10) },
      { label: 'Partisipasi neto', nilai: jt(7), k: 'sub' }, { label: 'Beban bunga simpanan sukarela', nilai: -500000 }, { label: 'Beban operasional', nilai: -jt(3) }, { label: 'Beban penyisihan kerugian piutang', nilai: -300000 }, { label: 'SHU sebelum pajak', nilai: 3200000, k: 'tot' }] };
    d.posisi = { baris: [{ label: 'Aset', k: 'judul' }, { label: 'Kas dan setara kas', nilai: jt(32) }, { label: 'Piutang pinjaman anggota', nilai: jt(15) }, { label: 'Penyisihan kerugian piutang', nilai: -300000 }, { label: 'Persediaan barang gerai', nilai: jt(2) }, { label: 'Aset tetap/inventaris', nilai: 0 },
      { label: 'Total aset', nilai: 48700000, k: 'tot' }, { label: 'Liabilitas', k: 'judul' }, { label: 'Utang bunga simpanan', nilai: 500000 }, { label: 'Simpanan sukarela anggota', nilai: jt(10) }, { label: 'Total liabilitas', nilai: 10500000, k: 'sub' },
      { label: 'Ekuitas', k: 'judul' }, { label: 'Simpanan pokok', nilai: jt(10) }, { label: 'Simpanan wajib', nilai: jt(5) }, { label: 'Modal hibah', nilai: jt(20) }, { label: 'SHU belum dibagi', nilai: 0 }, { label: 'SHU tahun berjalan', nilai: 3200000 },
      { label: 'Total ekuitas', nilai: 38200000, k: 'sub' }, { label: 'Total liabilitas dan ekuitas', nilai: 48700000, k: 'tot' }] };
    d.ekuitas = { kolom: [{ label: 'Simpanan pokok' }, { label: 'Simpanan wajib' }, { label: 'Modal hibah' }, { label: 'SHU' }, { label: 'Jumlah' }], baris: [{ label: 'Saldo awal', nilai: [0, 0, 0, 0, 0], k: 'sub' }, { label: 'Setoran simpanan anggota', nilai: [jt(10), jt(5), 0, 0, jt(15)] },
      { label: 'Penerimaan hibah', nilai: [0, 0, jt(20), 0, jt(20)] }, { label: 'SHU tahun berjalan', nilai: [0, 0, 0, 3200000, 3200000] }, { label: 'Saldo akhir', nilai: [jt(10), jt(5), jt(20), 3200000, 38200000], k: 'tot' }] };
    d.aruskas = { baris: [{ label: 'Arus kas dari kegiatan operasi', k: 'judul' }, { label: 'Penerimaan simpanan sukarela', nilai: jt(10) }, { label: 'Penyaluran pinjaman kepada anggota', nilai: -jt(25) }, { label: 'Penerimaan angsuran pokok pinjaman', nilai: jt(10) }, { label: 'Penerimaan jasa pinjaman', nilai: jt(2) },
      { label: 'Penerimaan penjualan gerai', nilai: jt(15) }, { label: 'Pembelian persediaan', nilai: -jt(12) }, { label: 'Pembayaran beban operasional', nilai: -jt(3) }, { label: 'Jumlah arus kas operasi', nilai: -jt(3), k: 'sub' },
      { label: 'Arus kas dari kegiatan investasi', k: 'judul' }, { label: 'Tidak ada transaksi', nilai: null }, { label: 'Jumlah arus kas investasi', nilai: 0, k: 'sub' }, { label: 'Arus kas dari kegiatan pendanaan', k: 'judul' }, { label: 'Penerimaan simpanan pokok', nilai: jt(10) },
      { label: 'Penerimaan simpanan wajib', nilai: jt(5) }, { label: 'Penerimaan modal hibah', nilai: jt(20) }, { label: 'Jumlah arus kas pendanaan', nilai: jt(35), k: 'sub' }, { label: 'Kenaikan kas dan setara kas', nilai: jt(32), k: 'sub' }, { label: 'Saldo awal kas dan setara kas', nilai: 0 }, { label: 'Saldo akhir kas dan setara kas', nilai: jt(32), k: 'tot' }] };
    d.calk = [{ bagian: 1, judul: 'Informasi umum', isi: 'KDKMP Sukamaju (koperasi rekaan untuk latihan) berdiri 1 Januari 2025. Usaha: gerai barang kebutuhan anggota dan pinjaman kepada anggota. Laporan untuk tahun yang berakhir 31 Desember 2025.' },
      { bagian: 2, judul: 'Dasar penyusunan', isi: 'Disusun berdasarkan SAK EMKM dengan dasar akrual, kecuali arus kas (metode langsung), dalam Rupiah.' }, { bagian: 3, judul: 'Kebijakan akuntansi', isi: 'Piutang disajikan sebesar sisa pokok dikurangi penyisihan 2%. Persediaan sebesar harga beli; HPP diakui saat barang terjual.' },
      { bagian: 4, judul: 'Rincian pos kas dan setara kas', isi: 'Kas Rp 24.000.000 dan Bank Rp 8.000.000, jumlah Rp 32.000.000 sesuai saldo kas dan rekening koran.' }, { bagian: 5, judul: 'Penjelasan lain (pajak)', isi: 'SHU sebelum pajak Rp 3.200.000 dengan peredaran bruto Rp 17.000.000.' }];
    var ak = [['1110', 'Kas', 24, 0], ['1120', 'Bank', 8, 0], ['1130', 'Piutang Pinjaman Anggota', 15, 0], ['1131', 'Penyisihan Kerugian Piutang', 0, .3], ['1140', 'Persediaan Barang Gerai', 2, 0], ['2110', 'Simpanan Sukarela Anggota', 0, 10], ['2120', 'Utang Bunga Simpanan', 0, .5],
      ['3110', 'Simpanan Pokok', 0, 10], ['3120', 'Simpanan Wajib', 0, 5], ['3140', 'Modal Hibah', 0, 20], ['4110', 'Partisipasi Jasa Anggota', 0, 2], ['4120', 'Partisipasi Penjualan Anggota', 0, 15], ['5100', 'Harga Pokok Penjualan (HPP)', 10, 0], ['6200', 'Beban Operasional', 3, 0],
      ['6300', 'Beban Penyisihan Kerugian Piutang', .3, 0], ['6400', 'Beban Bunga Simpanan Sukarela', .5, 0]];
    var pny = { '1131': [0, .3], '2120': [0, .5], '6300': [.3, 0], '6400': [.5, 0] };
    d.lajur = { baris: ak.map(function (a) { var p = pny[a[0]] || [0, 0]; return { kode: a[0], nama: a[1], sd: jt(a[2] - p[0]), sk: jt(a[3] - p[1]), pd: jt(p[0]), pk: jt(p[1]), ad: jt(a[2]), ak: jt(a[3]) }; }), total: { sd: jt(62), sk: jt(62), pd: 800000, pk: 800000, ad: 62800000, ak: 62800000 } };
    if (jenis === 'lap_neraca_saldo') return { per: '2025-12-31', mode: 'semua', baris: ak.map(function (a) { return { kode: a[0], nama: a[1], debit: jt(a[2]), kredit: jt(a[3]) }; }), total_debit: 62800000, total_kredit: 62800000 };
    if (jenis === 'lap_likuiditas') return { per: '2025-12-31', rekap: { kas: jt(24), bank: jt(8), aset_likuid: jt(32), piutang_neto: 14700000, persediaan: jt(2), aset_lancar: 48700000, utang_lancar: 10500000, total_aset: 48700000, total_liabilitas: 10500000, total_ekuitas: 38200000, partisipasi_bruto: jt(17), shu_sebelum_pajak: 3200000 },
      rasio: { cash: { nilai: 304.76, batas: 21, kesimpulan: 'Di atas batas 21% — sangat likuid.' }, current: { nilai: 463.81, batas: 125, kesimpulan: 'Di atas batas 125% — sangat likuid.' }, quick: { nilai: 444.76, batas: 100, kesimpulan: 'Di atas batas 100% — sangat likuid.' } },
      saldo_kas_minimum: jt(10), dana_menganggur: jt(22), kewajiban_1_bulan: 500000, dana_dipinjamkan: 21500000, produktif: [{ nama: 'Piutang Pinjaman Anggota', nilai: jt(15) }], sensitif: [{ nama: 'Simpanan Sukarela Anggota', nilai: jt(10) }, { nama: 'Utang Bunga Simpanan', nilai: 500000 }],
      kebijakan: { kebijakan_minimum: 'Aset likuid dijaga di atas 21% dari utang lancar.', dasar: 'Setara simpanan sukarela yang dapat ditarik sewaktu-waktu; ditetapkan Pengurus.', dokumen_pendukung: 'Daftar simpanan sukarela, daftar utang bunga, laporan posisi keuangan.', kebijakan_cadangan: 'Ditetapkan Pengurus sesuai simpanan yang dapat ditarik.', kebijakan_penghimpunan: 'Menghimpun simpanan anggota dengan jasa wajar.', kebijakan_penempatan: 'Dana yang belum terpakai disalurkan sebagai pinjaman anggota secara bertahap.' },
      laporan: { ringkasan: 'Ketiga rasio di atas batas; aset likuid Rp 32.000.000; dana menganggur Rp 22.000.000; dana yang dapat dipinjamkan Rp 21.500.000.', evaluasi: 'Likuiditas aman; permintaan pinjaman Rp 25.000.000 melampaui batas aman sebesar Rp 3.500.000.', usulan: 'Salurkan pinjaman paling banyak Rp 21.500.000 secara bertahap; pantau penarikan simpanan sukarela.' } };
    return d;
  }

  /* ---------- gaya dokumen ---------- */
  D.css = function (o) {
<<<<<<< HEAD
    var u = o.ukuran === 'struk' ? (Number(o.struk_lebar) === 58 ? { lebar: 58, tinggi: 0, margin: 2 } : D.UKURAN.struk) : (D.UKURAN[o.ukuran] || D.UKURAN.A4), tpl = o.template || {}, font = (S.Tema.FONT_DOKUMEN[tpl.font] || S.Tema.FONT_DOKUMEN.sans).css;
=======
    var u = D.UKURAN[o.ukuran] || D.UKURAN.A4, tpl = o.template || {}, font = (S.Tema.FONT_DOKUMEN[tpl.font] || S.Tema.FONT_DOKUMEN.sans).css;
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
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
      '.rinci.kecil{font-size:' + (pt - 1.5) + 'pt}.rinci.kecil td,.rinci.kecil th{padding:1.1mm 1.1mm}' +
      '.rinci tr.sub td{font-weight:bold;border-top:1px solid #999}.rinci tr.tot td{font-weight:bold;border-top:1.5px solid #333;border-bottom:1.5px solid #333}' +
      '.rinci tr.jdl td{font-weight:bold;text-transform:uppercase;font-size:' + (pt - 1.5) + 'pt;letter-spacing:.5px;background:#F2F5F4;padding-top:2.2mm}' +
      '.sub-judul{font-weight:bold;font-size:' + (pt + .5) + 'pt;color:' + aksen + ';margin:4mm 0 1.5mm}' +
      '.peringatan-kop{background:#FFF4D6;border:1px solid #7A4B00;color:#7A4B00;padding:1.5mm 2mm;margin-bottom:2mm;font-size:' + (pt - 1) + 'pt}' +
      /* struk */
      '.struk{font-family:"Courier New",Courier,monospace;font-size:8.5pt}.struk .c{text-align:center}.struk img.logo{width:16mm;margin:0 auto 1mm;display:block}' +
      '.struk .garis{border-top:1px dashed #333;margin:1.5mm 0}.struk td{padding:.4mm 0}.struk .u{text-align:right;white-space:nowrap}.struk .qr img{width:20mm;height:20mm;margin:1mm auto;display:block}';
  };

  function isiSel(k, v) { if (v === '' || v == null) return ''; return k.uang === 2 ? F.akun(v) : k.uang ? F.rupiah(v) : esc(v); }
  function baris2(kolom, r) {
    if (r && !Array.isArray(r)) {                                     // baris berjenis laporan: judul / sub / tot
      if (r.k === 'judul') return '<tr class="jdl"><td colspan="' + kolom.length + '">' + esc(r.sel[0]) + '</td></tr>';
      return '<tr' + (r.k ? ' class="' + r.k + '"' : '') + '>' + kolom.map(function (k, i) { return '<td' + (k.uang ? ' class="u"' : '') + '>' + isiSel(k, r.sel[i]) + '</td>'; }).join('') + '</tr>';
    }
    return '<tr>' + kolom.map(function (k, i) { return '<td' + (k.uang ? ' class="u"' : '') + '>' + isiSel(k, r[i]) + '</td>'; }).join('') + '</tr>';
  }
  function htmlTabel(t) {
    var k = t.kolom;
    return '<table class="rinci' + (t.kecil ? ' kecil' : '') + '"><thead><tr>' + k.map(function (c) { return '<th' + (c.uang ? ' style="text-align:right"' : '') + '>' + esc(c.l) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      (t.baris.length ? t.baris.map(function (r) { return baris2(k, r); }).join('') : '<tr><td colspan="' + k.length + '">Belum ada transaksi.</td></tr>') + '</tbody>' +
      (t.total ? '<tfoot>' + baris2(k, t.total) + '</tfoot>' : '') + '</table>';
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
<<<<<<< HEAD
        '<div class="garis"></div><table><tr><td>' + esc(L.nomor) + '</td><td class="u">' + esc(F.tanggal(L.tanggal, 'angka')) + (L.jam ? ' ' + esc(L.jam) : '') + '</td></tr>' + (L.anggota ? '<tr><td colspan="2">' + esc(L.anggota.nama) + (L.anggota.no_anggota ? ' (' + esc(L.anggota.no_anggota) + ')' : '') + '</td></tr>' : '') + '</table><div class="garis"></div><table>' +
        L.item.map(function (it) { var s = Math.round(it.qty * it.harga); tot += s; return '<tr><td colspan="2">' + esc(it.nama) + '</td></tr><tr><td>' + esc(String(it.qty).replace('.', ',')) + ' x ' + F.ribuan(it.harga) + '</td><td class="u">' + F.ribuan(s) + '</td></tr>'; }).join('') +
        '</table><div class="garis"></div><table><tr><td><b>TOTAL</b></td><td class="u"><b>' + F.rupiah(tot) + '</b></td></tr><tr><td>' + esc(L.metode || 'Bayar') + '</td><td class="u">' + F.rupiah(L.bayar) + '</td></tr>' + (L.bayar > tot ? '<tr><td>Kembali</td><td class="u">' + F.rupiah(L.bayar - tot) + '</td></tr>' : '') + '</table>' +
        '<div class="garis"></div>' + (o.qr ? '<div class="qr"><img src="' + o.qr + '" alt=""></div>' : '') + '<div class="c">' + (L.verifikasi ? 'Kode ' + esc(L.verifikasi) + '<br>' : '') + esc(L.kaki || 'Terima kasih') + '</div></div>';
=======
        '<div class="garis"></div><table><tr><td>' + esc(L.nomor) + '</td><td class="u">' + esc(F.tanggal(L.tanggal, 'angka')) + '</td></tr>' + (L.anggota ? '<tr><td colspan="2">' + esc(L.anggota.nama) + ' (' + esc(L.anggota.no_anggota) + ')</td></tr>' : '') + '</table><div class="garis"></div><table>' +
        L.item.map(function (it) { var s = it.qty * it.harga; tot += s; return '<tr><td colspan="2">' + esc(it.nama) + '</td></tr><tr><td>' + it.qty + ' x ' + F.ribuan(it.harga) + '</td><td class="u">' + F.ribuan(s) + '</td></tr>'; }).join('') +
        '</table><div class="garis"></div><table><tr><td><b>TOTAL</b></td><td class="u"><b>' + F.rupiah(tot) + '</b></td></tr><tr><td>Bayar</td><td class="u">' + F.rupiah(L.bayar) + '</td></tr><tr><td>Kembali</td><td class="u">' + F.rupiah(L.bayar - tot) + '</td></tr></table>' +
        '<div class="garis"></div>' + (o.qr ? '<div class="qr"><img src="' + o.qr + '" alt=""></div>' : '') + '<div class="c">' + (L.verifikasi ? 'Kode ' + esc(L.verifikasi) + '<br>' : '') + 'Terima kasih</div></div>';
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    }
    var kop = tpl.kop === 'tengah'
      ? '<table class="kop tengah"><tr><td>' + (o.logo ? '<img src="' + o.logo + '" alt="">' : '') + '<div class="nama">' + esc(p.nama) + '</div><div class="alamat">' + esc(p.alamat) + (p.npwp ? ' · NPWP ' + esc(p.npwp) : '') + '</div></td></tr></table>'
      : '<table class="kop"><tr>' + (o.logo ? '<td class="logo"><img src="' + o.logo + '" alt=""></td>' : '') + '<td><div class="nama">' + esc(p.nama) + '</div><div class="alamat">' + esc(p.alamat) + (p.npwp ? '<br>NPWP ' + esc(p.npwp) : '') + (p.telepon ? ' · Telp. ' + esc(p.telepon) : '') + '</div></td></tr></table>';
    var peringatan = o.peringatan || L.peringatan;
    var h = '<div class="lembar">' + (batal ? '<div class="wm">DIBATALKAN</div>' : '') + (peringatan ? '<div class="peringatan-kop">' + esc(peringatan) + '</div>' : '') + kop + '<div class="kop-garis"></div>' +
      '<table class="judul"><tr><td><h1>' + esc(L.judul) + '</h1></td><td class="no">' + esc(L.labelNomor || 'Nomor') + ': <b>' + esc(L.nomor || '-') + '</b><br>' + esc(L.labelTanggal || 'Tanggal') + ': ' + esc(F.tanggal(L.tanggal, 'panjang')) + '</td></tr></table>' +
      (batal ? '<div class="batal-banner">DOKUMEN INI DIBATALKAN</div>' : '') +
      (L.paragraf ? '<div class="par">' + esc(L.paragraf) + '</div>' : '') +
      (L.meta ? '<table class="meta">' + L.meta.map(function (m) { return '<tr><td class="l">' + esc(m[0]) + '</td><td class="t">:</td><td>' + esc(m[1]) + '</td></tr>'; }).join('') + '</table>' : '') +
      (L.ringkas ? '<table class="ringkas"><tr>' + L.ringkas.map(function (r) { return '<td><div class="k">' + esc(r[0]) + '</div><div class="v">' + F.rupiah(r[1]) + '</div></td>'; }).join('') + '</tr></table>' : '');
    if (L.tabel) h += htmlTabel(L.tabel);
    if (L.bagian) L.bagian.forEach(function (b) { h += '<div class="sub-judul">' + esc(b.judul) + '</div>' + (b.teks ? '<div class="par">' + esc(b.teks) + '</div>' : '') + (b.tabel ? htmlTabel(b.tabel) : ''); });
    if (L.jumlah != null && !L.tanpaTerbilang) h += '<table class="jml"><tr><td class="kotak">' + F.rupiah(L.jumlah) + '</td><td class="tb">Terbilang: ' + esc(F.terbilangRupiah(L.jumlah)) + '</td></tr></table>';
    if (L.catatan) h += '<div class="cat">' + esc(L.catatan) + '</div>';
    h += '<div class="tempat">' + esc(p.kota || 'Bontang') + ', ' + esc(F.tanggal(L.tanggal, 'panjang')) + '</div>' +
      '<table class="ttd"><tr>' + L.ttd.map(function (t) { return '<td><div class="p">' + esc(t.peran) + '</div><span class="n">' + (esc(t.nama) || '&nbsp;') + '</span></td>'; }).join('') + '</tr></table>' + kaki + '</div>';
    return h;
  };
  /* dokumen utuh (satu atau banyak lembar) */
  D.html = function (daftarLembar, o) {
    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>' + esc(o.judul || 'Dokumen') + '</title><style>' + D.css(o) + (o.cssTambahan || '') + '</style></head><body>' +
      daftarLembar.map(function (L) { return D.htmlLembar(L, o); }).join('') + '</body></html>';
  };
}]);
