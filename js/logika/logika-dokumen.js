/* =====================================================================
 * SIM KDKMP — logika-dokumen.js  (PRD 4.7, 5.14, FR-19.12, A-11)
 * Data dokumen nyata untuk Pratinjau Dokumen (mode Layar dirender peramban),
 * PDF sebenarnya (server, jalur sama dengan unduhan), cetak massal, dan
 * verifikasi QR publik yang hanya memuat status, nomor, tanggal, nominal.
 * Hak akses 3.2: Bendahara semua; Pengurus hanya laporan; Anggota miliknya.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([100, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, Sp = S.Simpanan, D = S.Dok, galat = S.galat;
  var NYATA_ANGGOTA = ['kwitansi', 'penarikan', 'kartu'];
  var LAP_PENGURUS = ['lap_phu', 'lap_posisi', 'lap_ekuitas', 'lap_aruskas', 'lap_calk', 'lap_likuiditas'];

  function profilDok(ctx) { return Object.assign({}, S.setelan(ctx, 'profil'), { kota: S.setelan(ctx, 'laporan').kota || 'Bontang' }); }
  function kodeKartu(ctx, anggotaId) { return 'K' + ctx.env.hmac('kartu|' + anggotaId).replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 9); }
  function anggotaRingkas(a) { return { nama: a.nama, no_anggota: a.no_anggota, tanggal_masuk: a.tanggal_masuk, status: a.status }; }
  function bolehAnggota(ctx, anggotaId) { if (ctx.user.role === 'anggota' && ctx.user.member_id !== anggotaId) throw galat('FORBIDDEN', 'Dokumen ini bukan milik Anda.'); }

  /* data domain per jenis dokumen (siap dibentuk SIM.Dok.lembar di peramban atau server) */
  S.dataDokumen = function (ctx, jenis, ref) {
    if (ctx.user.role === 'pengurus') {
      if (LAP_PENGURUS.indexOf(jenis) < 0) throw galat('FORBIDDEN', 'Pengurus hanya dapat melihat laporan keuangan dan likuiditas.');
      if (!S.setelan(ctx, 'hak_pengurus').laporan) throw galat('FORBIDDEN', 'Akses baca laporan belum diberikan Bendahara.');
    }
    if (ctx.user.role === 'anggota' && NYATA_ANGGOTA.indexOf(jenis) < 0) throw galat('FORBIDDEN', 'Dokumen ini tidak tersedia untuk anggota.');
    var dok = null;
    if (jenis === 'kwitansi') {
      var rows = ctx.db.all('Simpanan').filter(function (r) { return r.no_kwitansi === ref && r.status !== 'diganti' && r.tipe !== 'tarik'; });
      S.wajib(rows.length, 'Kwitansi ' + ref + ' tidak ditemukan.');
      var a = ctx.db.get('Anggota', rows[0].anggota_id); bolehAnggota(ctx, a.id);
      dok = ctx.db.all('Dokumen').filter(function (d) { return d.jenis === 'kwitansi' && d.ref_id === ref; })[0] || {};
      var b = ctx.db.get('Bukti', rows[0].bukti_id) || {};
      var aktif = rows.filter(function (r) { return r.status === 'aktif'; });
      return { no_kwitansi: ref, tanggal: rows[0].tanggal, anggota: anggotaRingkas(a), sumber_dana: rows[0].sumber_dana, no_bukti: b.no_bukti, keterangan: rows[0].keterangan,
        rincian: (aktif.length ? aktif : rows).map(function (r) { return { jenis: r.jenis, periode: r.periode_wajib, jumlah: Sp.nilai(r), koreksi: /koreksi/.test(r.tipe) }; }),
        status: dok.status === 'dibatalkan' || !aktif.length ? 'dibatalkan' : 'sah', kode_verifikasi: dok.kode_verifikasi || '' };
    }
    if (jenis === 'penarikan') {
      var b2 = ctx.db.get('Bukti', ref) || ctx.db.all('Bukti').filter(function (x) { return x.no_bukti === ref; })[0];
      S.wajib(b2, 'Bukti penarikan tidak ditemukan.');
      var r = ctx.db.all('Simpanan').filter(function (x) { return x.bukti_id === b2.id && x.tipe === 'tarik'; })[0]; S.wajib(r, 'Bukti ini bukan penarikan simpanan.');
      var a2 = ctx.db.get('Anggota', r.anggota_id); bolehAnggota(ctx, a2.id);
      var sebelum = 0; ctx.db.all('Simpanan').forEach(function (x) { if (x.anggota_id === a2.id && x.jenis === 'sukarela' && x.status === 'aktif' && x.id !== r.id && (x.tanggal < r.tanggal || (x.tanggal === r.tanggal && x.dibuat_pada <= r.dibuat_pada))) sebelum += Sp.nilai(x); });
      dok = ctx.db.all('Dokumen').filter(function (d) { return d.jenis === 'penarikan' && d.ref_id === b2.id; })[0] || {};
      return { no_bukti: b2.no_bukti, tanggal: r.tanggal, anggota: anggotaRingkas(a2), sumber_dana: r.sumber_dana, keterangan: r.keterangan, saldo_sebelum: sebelum, jumlah: Number(r.jumlah), saldo_sesudah: sebelum - Number(r.jumlah),
        status: b2.status === 'posted' ? 'sah' : 'dibatalkan', kode_verifikasi: dok.kode_verifikasi || '' };
    }
    if (jenis === 'kartu') {
      var a3 = ctx.db.get('Anggota', ref); S.wajib(a3, 'Anggota tidak ditemukan.'); bolehAnggota(ctx, a3.id);
      var akt = (Sp.perAnggota(ctx)[a3.id] || []).slice().sort(function (x, y) { return x.tanggal === y.tanggal ? (x.dibuat_pada < y.dibuat_pada ? -1 : 1) : (x.tanggal < y.tanggal ? -1 : 1); });
      var s = Sp.ringkas(akt), st = Sp.statusWajib(ctx, a3, s);
      return { anggota: anggotaRingkas(a3), per_tanggal: ctx.hariIni, saldo: { pokok: s.pokok, wajib: s.wajib, sukarela: s.sukarela },
        wajib_info: st.tunggakan.length ? 'Tunggakan ' + st.tunggakan.length + ' bulan (sejak ' + F.periodeLabel(st.tunggakan[0], true) + ')' : (st.sampai ? 'Lunas s.d. ' + F.periodeLabel(st.sampai, true) : 'Belum ada kewajiban'),
        riwayat: akt.map(function (x) { return { tanggal: x.tanggal, no_kwitansi: x.no_kwitansi, uraian: x.tipe === 'saldo_awal' ? 'Saldo awal' + (x.periode_wajib ? ' (s.d. ' + F.periodeLabel(x.periode_wajib) + ')' : '') : (x.tipe === 'tarik' ? 'Penarikan' : /koreksi/.test(x.tipe) ? 'Koreksi' : 'Setoran') + (x.periode_wajib && x.tipe !== 'saldo_awal' ? ' ' + F.periodeLabel(x.periode_wajib) : ''), jenis: x.jenis, tipe: x.tipe, jumlah: Number(x.jumlah) }; }),
        kode_verifikasi: kodeKartu(ctx, a3.id) };
    }
    if (jenis === 'bkm' || jenis === 'bkk' || jenis === 'bm') {
      S.wajib(ctx.user.role === 'bendahara', 'Bukti jurnal hanya untuk Bendahara.');
      var b3 = ctx.db.get('Bukti', ref) || ctx.db.all('Bukti').filter(function (x) { return x.no_bukti === ref; })[0];
      S.wajib(b3, 'Bukti tidak ditemukan.');
      var d = J.detail(ctx, b3);
      return { jenis: b3.jenis, no_bukti: b3.no_bukti, tanggal: b3.tanggal, kelompok: b3.kelompok, sumber_dana: b3.sumber_dana, uraian: b3.uraian, pihak: b3.pihak, total: Number(b3.total), persetujuan_lengkap: d.persetujuan_lengkap,
        baris: d.baris.filter(function (x) { return x.aktif; }), koreksi_dari_no: d.koreksi_dari_no, status: b3.status === 'posted' ? 'sah' : 'dibatalkan', kode_verifikasi: d.kode_verifikasi };
    }
    if (jenis === 'bast') {
      S.wajib(ctx.user.role === 'bendahara', 'BAST hanya untuk Bendahara.');
      var h = ctx.db.get('Hibah', ref) || ctx.db.all('Hibah').filter(function (x) { return x.no_bast === ref; })[0]; S.wajib(h, 'Hibah tidak ditemukan.');
      var asetH = ctx.db.all('Aset').filter(function (x) { return x.hibah_id === h.id; }), dh = ctx.db.all('Dokumen').filter(function (x) { return x.jenis === 'bast' && x.ref_id === h.id; })[0] || {};
      return { no_bast: h.no_bast, tanggal: h.tanggal, pemberi: h.sumber_hibah, pemberi_nama: h.penanggung, jenis: h.jenis, nilai: Number(h.nilai),
        tujuan: h.jenis === 'barang' ? 'Aset Tetap/Inventaris' : (h.tujuan_akun === S.AKUN.BANK ? 'Rekening bank koperasi' : 'Kas tunai koperasi'),
        rincian: h.jenis === 'barang' ? asetH.map(function (a) { return { uraian: a.nama_aset + ' (' + a.kode + ')', jumlah: a.jumlah_unit || '1 unit', nilai: Number(a.nilai) }; }) : [{ uraian: 'Hibah dana' + (h.keterangan ? ': ' + h.keterangan : ''), jumlah: '-', nilai: Number(h.nilai) }],
        status: h.status === 'aktif' ? 'sah' : 'dibatalkan', kode_verifikasi: dh.kode_verifikasi || '' };
    }
    if (jenis === 'inventaris') {
      S.wajib(ctx.user.role === 'bendahara', 'Kartu inventaris hanya untuk Bendahara.');
      var a4 = ctx.db.get('Aset', ref) || ctx.db.all('Aset').filter(function (x) { return x.kode === ref; })[0]; S.wajib(a4, 'Aset tidak ditemukan.');
      var hb = a4.hibah_id ? ctx.db.get('Hibah', a4.hibah_id) : null, di = ctx.db.all('Dokumen').filter(function (x) { return x.jenis === 'inventaris' && x.ref_id === a4.id; })[0] || {};
      return { kode: a4.kode, tanggal: a4.tanggal, nama: a4.nama_aset + (a4.jumlah_unit ? ' (' + a4.jumlah_unit + ')' : ''), sumber: (S.ASET.SUMBER[a4.sumber_dana] || a4.sumber_dana) + (hb ? ' dari ' + hb.sumber_hibah + ' (' + hb.no_bast + ')' : ''),
        kondisi: a4.kondisi, lokasi: a4.lokasi || '-', keterangan: a4.keterangan || '-', nilai: Number(a4.nilai), pemegang: a4.pemegang, status: a4.status === 'aktif' ? 'sah' : 'dibatalkan', kode_verifikasi: di.kode_verifikasi || '' };
    }
    if (/^lap_/.test(jenis)) {
      if (jenis !== 'lap_likuiditas' && ctx.user.role === 'anggota') throw galat('FORBIDDEN', 'Laporan tidak tersedia untuk anggota.');
      var bagian = String(ref || '').split('|');
      if (jenis === 'lap_likuiditas') return S.Laporan.likuiditas(ctx, F.isTanggal(bagian[0]) ? bagian[0] : ctx.hariIni);
      if (jenis === 'lap_neraca_saldo') return S.A['bb.neracaSaldo'].fn(ctx, { per: bagian[0], mode: bagian[1] });
      var rg = S.Laporan.rentang(ctx, { dari: bagian[0], sampai: bagian[1] }), hs = S.Laporan.hitung(ctx, rg.dari, rg.sampai);
      var dl = { dari: rg.dari, sampai: rg.sampai, uji_lolos: hs.uji_lolos, phu: hs.phu, posisi: hs.posisi, ekuitas: hs.ekuitas, aruskas: hs.aruskas };
      if (jenis === 'lap_calk') dl.calk = S.Laporan.calk(ctx, rg, hs);
      if (jenis === 'lap_lajur') dl.lajur = hs.lajur;
      return dl;
    }
    throw galat('VALIDATION', 'Data nyata untuk dokumen ini tersedia setelah modulnya dibangun (Tahap ' + ((D.JENIS[jenis] || {}).tahap || 3) + '). Gunakan Data contoh.');
  };

  S.daftar('dok.data', {
    roles: ['bendahara', 'pengurus', 'anggota'], fn: function (ctx, p) {
      var jenis = String(p.jenis || ''); S.wajib(D.JENIS[jenis], 'Jenis dokumen tidak dikenal.');
      var data;
      if (p.contoh) { S.wajib(ctx.user.role === 'bendahara', 'Data contoh hanya untuk Bendahara.'); data = D.contoh(jenis); }
      else data = S.dataDokumen(ctx, jenis, String(p.ref || (ctx.user.role === 'anggota' && jenis === 'kartu' ? ctx.user.member_id : '')));
      return { jenis: jenis, data: data, profil: profilDok(ctx), template: S.TemaAktif(ctx).token.dokumen, aksen: S.TemaAktif(ctx).token.warna.utama, struk_lebar: S.setelan(ctx, 'dokumen').struk_lebar };
    }
  });
  /* kop & gaya dokumen untuk ekspor PDF tabel/laporan yang dibentuk di peramban */
  S.daftar('dok.kop', {
    roles: ['bendahara', 'pengurus'], fn: function (ctx) { var t = S.TemaAktif(ctx); return { profil: profilDok(ctx), template: t.token.dokumen, aksen: t.token.warna.utama }; }
  });
  /* pilihan "Dokumen nyata": nomor yang sudah terbit */
  S.daftar('dok.daftar', {
    roles: ['bendahara', 'pengurus', 'anggota'], fn: function (ctx, p) {
      if (ctx.user.role === 'pengurus') S.wajib(LAP_PENGURUS.indexOf(String(p.jenis || '')) >= 0, 'Pengurus hanya dapat melihat laporan.');
      var jenis = String(p.jenis || ''), q = F.rapikan(p.q).toLowerCase(), ang = {};
      ctx.db.all('Anggota').forEach(function (a) { ang[a.id] = a; });
      if (/^lap_/.test(jenis)) {
        S.wajib(ctx.user.role !== 'anggota', 'Laporan tidak tersedia untuk anggota.');
        var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai, out = [];
        if (!mulai) return out;
        for (var th = S.Periode.tahunBuku(ctx, ctx.hariIni); th >= S.Periode.tahunBuku(ctx, mulai); th--) {
          var rg = S.Periode.rentang(ctx, th), dari = rg.mulai < mulai ? mulai : rg.mulai, sampai = rg.selesai > ctx.hariIni ? ctx.hariIni : rg.selesai, pr = ctx.db.get('Periode', String(th));
          var refL = jenis === 'lap_likuiditas' || jenis === 'lap_neraca_saldo' ? sampai : dari + '|' + sampai;
          out.push({ ref: refL, nomor: 'Tahun buku ' + th, judul: (D.JENIS[jenis] || {}).nama, tanggal: sampai, status: pr && pr.status === 'ditutup' ? 'sah' : 'draf' });
        }
        return out;
      }
      if (jenis === 'kartu') {
        var list = ctx.user.role === 'anggota' ? [ang[ctx.user.member_id]].filter(Boolean) : ctx.db.all('Anggota').filter(function (a) { return !q || (a.nama + ' ' + a.no_anggota).toLowerCase().indexOf(q) >= 0; }).slice(0, 30);
        return list.map(function (a) { return { ref: a.id, nomor: a.no_anggota, judul: a.nama, tanggal: ctx.hariIni, status: a.status === 'aktif' ? 'sah' : 'nonaktif' }; });
      }
      return ctx.db.all('Dokumen').filter(function (d) {
        if (ctx.user.role === 'anggota' && (d.anggota_id !== ctx.user.member_id || NYATA_ANGGOTA.indexOf(d.jenis) < 0)) return false;
        return (!jenis || d.jenis === jenis) && (!q || (d.no_dokumen + ' ' + ((ang[d.anggota_id] || {}).nama || '')).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return a.tanggal === b.tanggal ? (a.dibuat_pada < b.dibuat_pada ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); }).slice(0, Number(p.batas) || 40)
        .map(function (d) { return { ref: d.jenis === 'kwitansi' ? d.ref_id : d.ref_id, jenis: d.jenis, nomor: d.no_dokumen, judul: (ang[d.anggota_id] || {}).nama || (D.JENIS[d.jenis] || {}).nama, tanggal: d.tanggal, nominal: Number(d.nominal), status: d.status }; });
    }
  });

  /* ---------- PDF sebenarnya (server; jalur yang sama dengan unduhan) ---------- */
  function opsiCetak(ctx, p, ukuran) {
    var tema = S.TemaAktif(ctx), lg = S.logoAktif(ctx), bawaan = ctx.env.logo ? ctx.env.logo() : {};
    var url = /^https:\/\/[^\s"'<>]{4,180}$/.test(String(p.urlApp || '')) ? String(p.urlApp).replace(/#.*$/, '') : '';
    return { ukuran: ukuran, template: tema.token.dokumen, aksenTema: tema.token.warna.utama, profil: profilDok(ctx), logo: lg ? lg.besar : bawaan.warna, logoMono: lg && lg.mono ? lg.mono : bawaan.mono, dicetak: ctx.waktu + ' WITA', url: url };
  }
  function lembarDenganQr(ctx, jenis, data, o) {
    var L = D.lembar(jenis, data, o.profil), urlV = o.url ? o.url + '#/v/' + L.verifikasi : '';
    return { L: L, qr: L.verifikasi && urlV && ctx.env.qr ? ctx.env.qr(urlV) : '', urlV: urlV };
  }
  S.daftar('dok.pdf', {
    roles: ['bendahara', 'pengurus', 'anggota'], fn: function (ctx, p) {
      S.wajib(ctx.env.pdf, 'Mode PDF sebenarnya memerlukan server Apps Script. Di mode demo gunakan Cetak → Simpan sebagai PDF.');
      var jenis = String(p.jenis || ''); S.wajib(D.JENIS[jenis], 'Jenis dokumen tidak dikenal.');
      var ukuran = ['A4', 'A5', 'struk'].indexOf(p.ukuran) >= 0 ? p.ukuran : D.JENIS[jenis].ukuran, o = opsiCetak(ctx, p, ukuran), data;
      if (p.contoh) { S.wajib(ctx.user.role === 'bendahara', 'Data contoh hanya untuk Bendahara.'); data = D.contoh(jenis); if (p.template) o.template = S.Tema.validasi(Object.assign({}, S.TemaAktif(ctx).token, { dokumen: p.template })).dokumen; }
      else data = S.dataDokumen(ctx, jenis, String(p.ref || ''));
      var x = lembarDenganQr(ctx, jenis, data, o);
      var html = D.html([x.L], Object.assign({}, o, { qr: x.qr, urlVerifikasi: x.urlV.replace(/^https:\/\//, ''), judul: x.L.nomor }));
      var nama = (D.JENIS[jenis].nama + ' ' + (x.L.nomor || '')).replace(/[^A-Za-z0-9 ._-]+/g, '-').trim() + '.pdf';
      return { nama: nama, base64: ctx.env.pdf(html, nama), html_bytes: html.length };
    }
  });
  /* cetak massal kwitansi (FR-4.7): satu PDF multi-halaman */
  S.daftar('dok.massal', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var refs = (p.refs || []).slice(0, 60), ukuran = p.ukuran === 'A4' ? 'A4' : 'A5', o = opsiCetak(ctx, p, ukuran), lembar = [];
      S.wajib(refs.length, 'Tidak ada kwitansi untuk dicetak.');
      refs.forEach(function (ref) { var x = lembarDenganQr(ctx, 'kwitansi', S.dataDokumen(ctx, 'kwitansi', ref), o); x.L._qr = x.qr; lembar.push(x); });
      if (!ctx.env.pdf) return { lembar: lembar.map(function (x) { return x.L; }) };   // mode demo: peramban yang mencetak
      var html = '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><style>' + D.css(o) + '</style></head><body>' + lembar.map(function (x) { return D.htmlLembar(x.L, Object.assign({}, o, { qr: x.qr, urlVerifikasi: x.urlV.replace(/^https:\/\//, '') })); }).join('') + '</body></html>';
      return { nama: 'Kwitansi massal ' + ctx.hariIni + '.pdf', base64: ctx.env.pdf(html, 'kwitansi-massal.pdf'), jumlah: lembar.length };
    }
  });

  /* ---------- verifikasi publik (A-11): tanpa data pribadi ---------- */
  S.daftar('publik.verifikasi', {
    publik: true, fn: function (ctx, p) {
      var kode = String(p.kode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
      if (kode.length < 8) return { ditemukan: false };
      var prof = S.setelan(ctx, 'profil');
      if (kode.charAt(0) === 'K' && kode.length === 10) {
        var a = ctx.db.all('Anggota').filter(function (x) { return kodeKartu(ctx, x.id) === kode; })[0];
        if (a) return { ditemukan: true, jenis: 'Kartu / Rekap Simpanan', nomor: a.no_anggota.replace(/.(?=.{3})/g, '•'), status: a.status === 'aktif' ? 'sah' : 'nonaktif', keterangan: 'Kartu simpanan anggota terdaftar. Saldo tidak ditampilkan di halaman publik.', koperasi: prof.nama };
      }
      var d = ctx.db.all('Dokumen').filter(function (x) { return x.kode_verifikasi === kode; })[0];
      if (!d) return { ditemukan: false };
      return { ditemukan: true, jenis: (D.JENIS[d.jenis] || {}).nama || d.jenis.toUpperCase(), nomor: d.no_dokumen, tanggal: d.tanggal, nominal: Number(d.nominal) || 0, status: d.status, koperasi: prof.nama };
    }
  });
}]);
