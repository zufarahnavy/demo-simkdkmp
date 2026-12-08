/* =====================================================================
 * SIM KDKMP — logika-aset.js  (PRD 5.6, FR-6.1, FR-6.2; K8 tanpa penyusutan)
 * Buku Aset: pembelian aset → BKK (Debit 1150, Kredit Kas/Bank); aset yang
 * sudah ada sebelum pembukuan dicatat tanpa jurnal (sudah di neraca pembuka).
 * Buku Hibah: hibah dana → BKM (Debit Kas/Bank, Kredit 3140); hibah barang →
 * BM (Debit 1150, Kredit 3140) dan otomatis masuk Buku Aset. Dokumen: Kartu
 * Inventaris Aset dan BAST Hibah. Pembatalan mengikuti mode koreksi K5.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([74, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, galat = S.galat, AK = S.AKUN;
  var AKUN_ASET = '1150';
  var KONDISI = ['Baik', 'Rusak ringan', 'Rusak berat', 'Hilang'];
  var SUMBER = { kas: 'Kas Tunai', bank: 'Bank', hibah: 'Hibah', saldo_awal: 'Sudah ada sebelum pembukuan' };
  S.ASET = { KONDISI: KONDISI, SUMBER: SUMBER, AKUN: AKUN_ASET };

  function akunAset(ctx) { var a = S.Akun.get(ctx, AKUN_ASET); S.wajib(a && Number(a.aktif) === 1, 'Akun ' + AKUN_ASET + ' Aset Tetap/Inventaris belum aktif di COA.'); return AKUN_ASET; }
  function batalkanBukti(ctx, buktiId, alasan) {          // ikut mode K5
    var b = ctx.db.get('Bukti', buktiId); if (!b || b.status !== 'posted') return '';
    if (S.setelan(ctx, 'mode').koreksi === 'crud') { J.hapus(ctx, b.id, alasan); return 'dihapus'; }
    J.nonaktifkan(ctx, b.id, alasan); return 'dibatalkan';
  }
  function ringkasAset(ctx, a, bukti) {
    var b = bukti[a.bukti_id] || {};
    return { id: a.id, kode: a.kode, nama_aset: a.nama_aset, tanggal: a.tanggal, nilai: Number(a.nilai), sumber_dana: a.sumber_dana, sumber_label: SUMBER[a.sumber_dana] || a.sumber_dana, kondisi: a.kondisi, lokasi: a.lokasi,
      keterangan: a.keterangan, status: a.status, jumlah_unit: a.jumlah_unit, pemegang: a.pemegang, hibah_id: a.hibah_id, bukti_id: a.bukti_id, no_bukti: b.no_bukti || '' };
  }

  /* bukti aset/hibah dibatalkan dari halaman Jurnal → status buku aset/hibah ikut berubah */
  J.saatBatal.push(function (ctx, b, status) {
    if (b.ref_modul === 'aset' && b.ref_id) { var a = ctx.db.get('Aset', b.ref_id); if (a && a.status === 'aktif') { ctx.db.update('Aset', a.id, S.cap(ctx, { status: status })); J.statusDokumen(ctx, 'aset', a.id, 'dibatalkan'); } }
    if (b.ref_modul === 'hibah' && b.ref_id) {
      var h = ctx.db.get('Hibah', b.ref_id); if (h && h.status === 'aktif') { ctx.db.update('Hibah', h.id, S.cap(ctx, { status: status })); J.statusDokumen(ctx, 'hibah', h.id, 'dibatalkan'); }
      ctx.db.all('Aset').forEach(function (x) { if (x.hibah_id === b.ref_id && x.status === 'aktif') { ctx.db.update('Aset', x.id, S.cap(ctx, { status: status })); J.statusDokumen(ctx, 'aset', x.id, 'dibatalkan'); } });
    }
  });

  /* ================= Buku Aset ================= */
  S.daftar('aset.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), st = p.status || 'aktif', bukti = S.Buku.petaBukti(ctx), total = 0, n = 0, hibah = 0;
      var semua = ctx.db.all('Aset').filter(function (a) { if (a.status === 'aktif') { total += Number(a.nilai) || 0; n++; if (a.sumber_dana === 'hibah') hibah += Number(a.nilai) || 0; } return (st === 'semua' || a.status === st) && (!p.kondisi || a.kondisi === p.kondisi) && (!q || (a.kode + ' ' + a.nama_aset + ' ' + a.lokasi + ' ' + a.keterangan).toLowerCase().indexOf(q) >= 0); })
        .sort(function (a, b) { return a.tanggal === b.tanggal ? (a.kode < b.kode ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); });
      var saldo = S.Buku.tanda(ctx, AKUN_ASET, S.Buku.saldoPer(ctx, ctx.hariIni)[AKUN_ASET] || 0), hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25;
      var tampil = semua.map(function (a) { return ringkasAset(ctx, a, bukti); });
      return { baris: tampil.slice((hal - 1) * per, hal * per), total: tampil.length, hal: hal, per: per, total_nilai: total, jumlah_aset: n, dari_hibah: hibah, saldo_akun: saldo,
        total_filter: tampil.reduce(function (x, a) { return x + (a.status === 'aktif' ? a.nilai : 0); }, 0), kondisi: KONDISI };
    }
  });
  S.daftar('aset.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.id) {                                                      // ubah data non-keuangan
        var ada = ctx.db.get('Aset', p.id); S.wajib(ada && ada.status === 'aktif', 'Aset tidak ditemukan atau sudah tidak aktif.');
        var patch = { nama_aset: F.rapikan(p.nama_aset, 120) || ada.nama_aset, kondisi: KONDISI.indexOf(p.kondisi) >= 0 ? p.kondisi : ada.kondisi, lokasi: F.rapikan(p.lokasi, 120), keterangan: F.rapikan(p.keterangan, 240), jumlah_unit: F.rapikan(p.jumlah_unit, 40), pemegang: F.rapikan(p.pemegang, 80) };
        ctx.db.update('Aset', ada.id, S.cap(ctx, patch)); S.audit(ctx, 'ubah', 'Aset', ada.id, { sebelum: { nama: ada.nama_aset, kondisi: ada.kondisi, lokasi: ada.lokasi }, sesudah: patch });
        return { id: ada.id, kode: ada.kode };
      }
      var nama = F.rapikan(p.nama_aset, 120), nilai = F.bulat(p.nilai), sumber = p.sumber_dana;
      S.wajib(nama.length >= 2, 'Nama aset wajib diisi.', 'nama_aset'); S.wajib(nilai > 0, 'Nilai perolehan harus lebih dari nol.', 'nilai');
      S.wajib(['kas', 'bank', 'saldo_awal'].indexOf(sumber) >= 0, 'Pilih sumber dana. Aset dari hibah barang dicatat lewat Buku Hibah.', 'sumber_dana');
      S.wajib(F.isTanggal(p.tanggal), 'Tanggal perolehan tidak valid.', 'tanggal');
      if (p.request_id) { var bl = ctx.db.all('Bukti').filter(function (b) { return b.request_id === p.request_id && b.ref_modul === 'aset'; })[0], al = bl && ctx.db.get('Aset', bl.ref_id); if (al) return { id: al.id, kode: al.kode, no_bukti: bl.no_bukti, bukti_id: bl.id }; }
      var bukti = null;
      if (sumber === 'saldo_awal') {
        var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai; S.wajib(!mulai || p.tanggal <= mulai, 'Aset yang sudah ada sebelum pembukuan harus bertanggal sebelum tanggal mulai pembukuan (' + F.tanggal(mulai, 'panjang') + '). Nilainya masuk lewat neraca pembuka akun ' + AKUN_ASET + '.', 'tanggal');
      } else {
        var kas = S.Akun.kasDari(sumber), s = J.saldo(ctx)[kas] || 0;
        if (nilai > s) throw galat('VALIDATION', 'Saldo ' + (sumber === 'bank' ? 'Bank' : 'Kas') + ' tidak cukup (' + F.rupiah(s) + ').', { nilai: 'Melebihi saldo' });
        bukti = J.posting(ctx, { tanggal: p.tanggal, uraian: 'Pembelian aset: ' + nama, pihak: F.rapikan(p.pihak, 120), ref_modul: 'aset', persetujuan_lengkap: !!p.persetujuan_lengkap, request_id: p.request_id,
          baris: [{ kode_akun: akunAset(ctx), debit: nilai }, { kode_akun: kas, kredit: nilai }] });
      }
      var row = S.cap(ctx, { id: S.id(ctx, 'AS'), kode: S.Nomor.ambil(ctx, 'INV', p.tanggal), nama_aset: nama, tanggal: p.tanggal, nilai: nilai, sumber_dana: sumber, kondisi: KONDISI.indexOf(p.kondisi) >= 0 ? p.kondisi : 'Baik',
        lokasi: F.rapikan(p.lokasi, 120), keterangan: F.rapikan(p.keterangan, 240), bukti_id: bukti ? bukti.id : '', status: 'aktif', jumlah_unit: F.rapikan(p.jumlah_unit, 40) || '1 unit', pemegang: F.rapikan(p.pemegang, 80), hibah_id: '' }, true);
      ctx.db.insert('Aset', [row]);
      if (bukti) ctx.db.update('Bukti', bukti.id, { ref_id: row.id });
      ctx.db.insert('Dokumen', [S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: row.kode, jenis: 'inventaris', ref_modul: 'aset', ref_id: row.id, anggota_id: '', tanggal: row.tanggal, nominal: nilai, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true)]);
      S.audit(ctx, 'tambah', 'Aset', row.id, { kode: row.kode, nama: nama, nilai: nilai, sumber: sumber, bukti: bukti ? bukti.no_bukti : '' });
      return { id: row.id, kode: row.kode, no_bukti: bukti ? bukti.no_bukti : '', bukti_id: bukti ? bukti.id : '' };
    }
  });
  S.daftar('aset.batal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var a = ctx.db.get('Aset', p.id); S.wajib(a && a.status === 'aktif', 'Aset tidak ditemukan atau sudah tidak aktif.');
      S.wajib(!a.hibah_id, 'Aset ini berasal dari hibah barang. Batalkan lewat Buku Hibah.');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      var cara = a.bukti_id ? batalkanBukti(ctx, a.bukti_id, 'Pembatalan aset ' + a.kode + ': ' + p.alasan) : 'dibatalkan';
      ctx.db.update('Aset', a.id, S.cap(ctx, { status: cara || 'dibatalkan', keterangan: (a.keterangan ? a.keterangan + ' · ' : '') + 'Dibatalkan: ' + F.rapikan(p.alasan, 120) }));
      J.statusDokumen(ctx, 'aset', a.id, 'dibatalkan');
      S.audit(ctx, 'batal', 'Aset', a.id, { kode: a.kode, alasan: p.alasan });
      return { kode: a.kode, status: cara };
    }
  });

  /* ================= Buku Hibah ================= */
  function ringkasHibah(ctx, h, bukti, asetPer) {
    var b = bukti[h.bukti_id] || {};
    return { id: h.id, no_bast: h.no_bast, tanggal: h.tanggal, sumber_hibah: h.sumber_hibah, penanggung: h.penanggung, jenis: h.jenis, nilai: Number(h.nilai), tujuan_akun: h.tujuan_akun,
      tujuan_label: h.jenis === 'barang' ? 'Aset Tetap/Inventaris' : (h.tujuan_akun === AK.BANK ? 'Bank' : 'Kas Tunai'), keterangan: h.keterangan, status: h.status, bukti_id: h.bukti_id, no_bukti: b.no_bukti || '',
      aset: (asetPer[h.id] || []).map(function (a) { return { id: a.id, kode: a.kode, nama: a.nama_aset, nilai: Number(a.nilai), status: a.status }; }) };
  }
  S.daftar('hibah.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), bukti = S.Buku.petaBukti(ctx), asetPer = {}, total = 0, dana = 0, barang = 0;
      ctx.db.all('Aset').forEach(function (a) { if (a.hibah_id) (asetPer[a.hibah_id] = asetPer[a.hibah_id] || []).push(a); });
      var semua = ctx.db.all('Hibah').filter(function (h) {
        if (h.status === 'aktif') { total += Number(h.nilai) || 0; if (h.jenis === 'barang') barang += Number(h.nilai) || 0; else dana += Number(h.nilai) || 0; }
        return (!p.jenis || h.jenis === p.jenis) && (p.status === 'semua' || !p.status ? true : h.status === p.status) && (!q || (h.no_bast + ' ' + h.sumber_hibah + ' ' + h.keterangan).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return a.tanggal === b.tanggal ? (a.no_bast < b.no_bast ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); }).map(function (h) { return ringkasHibah(ctx, h, bukti, asetPer); });
      var hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25;
      var modal = S.Buku.tanda(ctx, AK.HIBAH, S.Buku.saldoPer(ctx, ctx.hariIni)[AK.HIBAH] || 0);
      return { baris: semua.slice((hal - 1) * per, hal * per), total: semua.length, hal: hal, per: per, total_nilai: total, dana: dana, barang: barang, saldo_modal_hibah: modal };
    }
  });
  S.daftar('hibah.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.request_id) { var lama = ctx.db.all('Bukti').filter(function (b) { return b.request_id === p.request_id && b.ref_modul === 'hibah'; })[0]; if (lama) { var hl = ctx.db.get('Hibah', lama.ref_id); if (hl) return { id: hl.id, no_bast: hl.no_bast, no_bukti: lama.no_bukti }; } }
      var pemberi = F.rapikan(p.sumber_hibah, 120), jenis = p.jenis === 'barang' ? 'barang' : 'dana';
      S.wajib(pemberi.length >= 2, 'Isi nama pemberi hibah.', 'sumber_hibah'); S.wajib(F.isTanggal(p.tanggal), 'Tanggal tidak valid.', 'tanggal');
      var hid = S.id(ctx, 'HB'), noBast = S.Nomor.ambil(ctx, 'BAST', p.tanggal), nilai, baris, items = [];
      if (jenis === 'dana') {
        nilai = F.bulat(p.nilai); S.wajib(nilai > 0, 'Nilai hibah harus lebih dari nol.', 'nilai');
        var kas = S.Akun.kasDari(p.tujuan === 'bank' ? 'bank' : 'kas');
        baris = [{ kode_akun: kas, debit: nilai }, { kode_akun: AK.HIBAH, kredit: nilai }];
      } else {
        items = (p.barang || []).map(function (b) { return { nama: F.rapikan(b.nama, 120), nilai: F.bulat(b.nilai), jumlah_unit: F.rapikan(b.jumlah_unit, 40) || '1 unit', kondisi: KONDISI.indexOf(b.kondisi) >= 0 ? b.kondisi : 'Baik', lokasi: F.rapikan(b.lokasi, 120) }; })
          .filter(function (b) { return b.nama || b.nilai; });
        S.wajib(items.length, 'Isi minimal satu barang hibah.', 'barang');
        items.forEach(function (b, i) { S.wajib(b.nama.length >= 2 && b.nilai > 0, 'Barang ke-' + (i + 1) + ': isi nama dan nilai wajar.', 'barang'); });
        nilai = items.reduce(function (a, b) { return a + b.nilai; }, 0);
        baris = items.map(function (b) { return { kode_akun: akunAset(ctx), debit: b.nilai, uraian: b.nama }; }).concat([{ kode_akun: AK.HIBAH, kredit: nilai }]);
      }
      var bukti = J.posting(ctx, { jenis: jenis === 'dana' ? 'BKM' : 'BM', tanggal: p.tanggal, uraian: 'Hibah ' + (jenis === 'dana' ? 'dana' : 'barang') + ' dari ' + pemberi + (p.keterangan ? ': ' + F.rapikan(p.keterangan, 120) : ''),
        pihak: pemberi, ref_modul: 'hibah', ref_id: hid, persetujuan_lengkap: !!p.persetujuan_lengkap, request_id: p.request_id, baris: baris });
      var row = S.cap(ctx, { id: hid, sumber_hibah: pemberi, tanggal: p.tanggal, jenis: jenis, nilai: nilai, tujuan_akun: jenis === 'dana' ? S.Akun.kasDari(p.tujuan === 'bank' ? 'bank' : 'kas') : AKUN_ASET,
        keterangan: F.rapikan(p.keterangan, 240), bukti_id: bukti.id, no_bast: noBast, status: 'aktif', penanggung: F.rapikan(p.penanggung, 120) }, true);
      ctx.db.insert('Hibah', [row]);
      var asetBaru = items.map(function (b) {
        return S.cap(ctx, { id: S.id(ctx, 'AS'), kode: S.Nomor.ambil(ctx, 'INV', p.tanggal), nama_aset: b.nama, tanggal: p.tanggal, nilai: b.nilai, sumber_dana: 'hibah', kondisi: b.kondisi, lokasi: b.lokasi,
          keterangan: 'Hibah dari ' + pemberi + ' (' + noBast + ')', bukti_id: bukti.id, status: 'aktif', jumlah_unit: b.jumlah_unit, pemegang: '', hibah_id: hid }, true);
      });
      if (asetBaru.length) ctx.db.insert('Aset', asetBaru);
      var dok = [S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: noBast, jenis: 'bast', ref_modul: 'hibah', ref_id: hid, anggota_id: '', tanggal: p.tanggal, nominal: nilai, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true)]
        .concat(asetBaru.map(function (a) { return S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: a.kode, jenis: 'inventaris', ref_modul: 'aset', ref_id: a.id, anggota_id: '', tanggal: a.tanggal, nominal: a.nilai, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true); }));
      ctx.db.insert('Dokumen', dok);
      S.audit(ctx, 'tambah', 'Hibah', hid, { bast: noBast, pemberi: pemberi, jenis: jenis, nilai: nilai, bukti: bukti.no_bukti, aset: asetBaru.length });
      return { id: hid, no_bast: noBast, no_bukti: bukti.no_bukti, bukti_id: bukti.id, aset: asetBaru.map(function (a) { return a.kode; }) };
    }
  });
  S.daftar('hibah.ubah', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var h = ctx.db.get('Hibah', p.id); S.wajib(h && h.status === 'aktif', 'Hibah tidak ditemukan atau sudah tidak aktif.');
      var patch = { penanggung: F.rapikan(p.penanggung, 120), keterangan: F.rapikan(p.keterangan, 240) };
      ctx.db.update('Hibah', h.id, S.cap(ctx, patch)); S.audit(ctx, 'ubah', 'Hibah', h.id, patch);
      return { id: h.id };
    }
  });
  S.daftar('hibah.batal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var h = ctx.db.get('Hibah', p.id); S.wajib(h && h.status === 'aktif', 'Hibah tidak ditemukan atau sudah tidak aktif.');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      var cara = batalkanBukti(ctx, h.bukti_id, 'Pembatalan hibah ' + h.no_bast + ': ' + p.alasan) || 'dibatalkan';
      ctx.db.update('Hibah', h.id, S.cap(ctx, { status: cara }));
      ctx.db.all('Aset').forEach(function (a) { if (a.hibah_id === h.id && a.status === 'aktif') { ctx.db.update('Aset', a.id, S.cap(ctx, { status: cara })); J.statusDokumen(ctx, 'aset', a.id, 'dibatalkan'); } });
      J.statusDokumen(ctx, 'hibah', h.id, 'dibatalkan');
      S.audit(ctx, 'batal', 'Hibah', h.id, { bast: h.no_bast, alasan: p.alasan });
      return { no_bast: h.no_bast, status: cara };
    }
  });
}]);
