/* =====================================================================
 * SIM KDKMP — logika-buku.js  (PRD 5.8, FR-8.1–8.6; LKP K.64SPK14.047.2)
 * Buku Besar per akun (saldo berjalan), rekap posting, Neraca Saldo per
 * tanggal, Buku Pembantu (kartu simpanan per anggota, kartu piutang per
 * peminjam, kartu persediaan per barang), Rekonsiliasi buku besar ↔ kartu,
 * dan Cek Konsistensi ringkasan saldo. Semua angka dibentuk dari jurnal.
 * Kartu piutang/persediaan = baris jurnal yang diberi rincian + baris kartu
 * manual (saldo awal kartu, pencatatan kartu, koreksi). Koreksi tidak
 * pernah menimpa angka lama.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([72, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, A = S.Akun, galat = S.galat;
  var JENIS_BP = {
    pokok: { label: 'Kartu Simpanan Pokok', ent: 'anggota', sistem: true },
    wajib: { label: 'Kartu Simpanan Wajib', ent: 'anggota', sistem: true },
    sukarela: { label: 'Kartu Simpanan Sukarela', ent: 'anggota', sistem: true },
    piutang: { label: 'Kartu Piutang per Peminjam', ent: 'anggota' },
    persediaan: { label: 'Kartu Persediaan per Barang', ent: 'barang' }
  };
  var JENIS_MANUAL = { saldo_awal: 'Saldo awal kartu', manual: 'Pencatatan kartu', koreksi: 'Koreksi' };

  function petaBukti(ctx) { var m = {}; ctx.db.all('Bukti').forEach(function (b) { m[b.id] = b; }); return m; }
  function tanda(ctx, kode, mentah) { var a = A.get(ctx, kode); return a && a.saldo_normal === 'K' ? -mentah : mentah; }
  function urutKode(a, b) { return String(a.kode) < String(b.kode) ? -1 : 1; }
  function rentangBawaan(ctx, p) {
    var tb = S.setelan(ctx, 'tahun_buku'), th = S.Periode.tahunBuku(ctx, ctx.hariIni), rg = S.Periode.rentang(ctx, th);
    var dari = F.isTanggal(p.dari) ? p.dari : (tb.tanggal_mulai && tb.tanggal_mulai > rg.mulai ? tb.tanggal_mulai : rg.mulai);
    var sampai = F.isTanggal(p.sampai) ? p.sampai : (ctx.hariIni < rg.selesai ? ctx.hariIni : rg.selesai);
    S.wajib(dari <= sampai, 'Tanggal awal harus sebelum tanggal akhir.', 'dari');
    return { dari: dari, sampai: sampai };
  }

  var Buku = S.Buku = {
    JENIS: JENIS_BP,
    petaBukti: petaBukti,
    tanda: tanda,
    rentang: rentangBawaan,
    /* Agregat per akun. awal = mentah (D−K) sebelum `dari`; mutasi di [dari, sampai] dipisah per kelompok bukti:
       u = umum/koreksi, sa = saldo awal, p = penyesuaian, t = penutup. Tanpa `dari` = sejak awal. */
    agregat: function (ctx, dari, sampai) {
      var bukti = petaBukti(ctx), h = {}, perDari = dari ? F.periode(dari) : '';
      function r(k) { return h[k] || (h[k] = { awal: 0, ud: 0, uk: 0, sad: 0, sak: 0, pd: 0, pk: 0, td: 0, tk: 0 }); }
      if (dari) ctx.db.all('SaldoAkun').forEach(function (s) { if (s.periode < perDari) r(s.kode_akun).awal += (Number(s.debit) || 0) - (Number(s.kredit) || 0); });
      J.barisAktif(ctx).forEach(function (x) {
        if (sampai && x.tanggal > sampai) return;
        var d = Number(x.debit) || 0, k = Number(x.kredit) || 0, o = r(x.kode_akun);
        if (dari && x.tanggal < dari) { if (F.periode(x.tanggal) === perDari) o.awal += d - k; return; }
        var kel = (bukti[x.bukti_id] || {}).kelompok;
        if (kel === 'penyesuaian') { o.pd += d; o.pk += k; }
        else if (kel === 'penutup') { o.td += d; o.tk += k; }
        else if (kel === 'saldo_awal') { o.sad += d; o.sak += k; }
        else { o.ud += d; o.uk += k; }
      });
      return h;
    },
    /* saldo mentah (D−K) semua akun s.d. tanggal (inklusif) — memakai ringkasan bulanan + baris bulan berjalan */
    saldoPer: function (ctx, tanggal) {
      var per = F.periode(tanggal), m = {};
      ctx.db.all('SaldoAkun').forEach(function (s) { if (s.periode < per) m[s.kode_akun] = (m[s.kode_akun] || 0) + (Number(s.debit) || 0) - (Number(s.kredit) || 0); });
      J.barisAktif(ctx).forEach(function (x) { if (F.periode(x.tanggal) === per && x.tanggal <= tanggal) m[x.kode_akun] = (m[x.kode_akun] || 0) + (Number(x.debit) || 0) - (Number(x.kredit) || 0); });
      return m;
    },
    akunPembantu: function (ctx) {
      return ctx.db.all('COA').filter(function (a) { return Number(a.aktif) === 1 && JENIS_BP[a.pembantu]; }).sort(urutKode)
        .map(function (a) { return { kode: a.kode, nama: a.nama, jenis: a.pembantu, label: JENIS_BP[a.pembantu].label, sistem: !!JENIS_BP[a.pembantu].sistem }; });
    },
    /* nama & sub-judul entitas kartu */
    entitas: function (ctx, jenis, id) {
      if (JENIS_BP[jenis].ent === 'anggota') { var g = ctx.db.get('Anggota', id); return g ? { id: id, nama: g.nama, sub: g.no_anggota, status: g.status } : null; }
      var b = ctx.db.get('BarangGerai', id); return b ? { id: id, nama: b.nama, sub: (b.kode || '') + (b.satuan ? ' · ' + b.satuan : ''), status: Number(b.aktif) === 1 ? 'aktif' : 'nonaktif' } : null;
    },
    /* baris kartu sebuah akun pembantu (semua entitas) s.d. tanggal. Nilai bertanda normal akun. */
    barisKartu: function (ctx, kode, per) {
      var a = A.get(ctx, kode), jenis = a && a.pembantu, out = [];
      S.wajib(a && JENIS_BP[jenis], 'Akun ' + kode + ' tidak memiliki buku pembantu.');
      var bukti = petaBukti(ctx), normalK = a.saldo_normal === 'K';
      if (JENIS_BP[jenis].sistem) {
        ctx.db.all('Simpanan').forEach(function (r) {
          if (r.status !== 'aktif' || r.jenis !== jenis || (per && r.tanggal > per)) return;
          var v = S.Simpanan.nilai(r), b = bukti[r.bukti_id] || {};
          out.push({ ent: r.anggota_id, tanggal: r.tanggal, urut: r.dibuat_pada || '', sumber: 'simpanan', id: r.id, bukti_id: r.bukti_id || '', no_bukti: b.no_bukti || '', kunci_bukti: r.tipe === 'saldo_awal' ? 'SA' : (r.bukti_id || ''),
            keterangan: r.tipe === 'saldo_awal' ? 'Saldo awal' : (r.tipe === 'tarik' ? 'Penarikan' : /koreksi/.test(r.tipe) ? 'Koreksi' : 'Setoran') + (r.periode_wajib && r.tipe !== 'saldo_awal' ? ' ' + F.periodeLabel(r.periode_wajib, true) : '') + (r.no_kwitansi ? ' · ' + r.no_kwitansi : ''),
            debit: v < 0 ? -v : 0, kredit: v > 0 ? v : 0, nilai: v, jenis: r.tipe === 'saldo_awal' ? 'saldo_awal' : 'jurnal' });
        });
      } else {
        J.barisAktif(ctx).forEach(function (x) {
          if (x.kode_akun !== kode || !x.ref_pembantu || (per && x.tanggal > per)) return;
          var b = bukti[x.bukti_id] || {}, d = Number(x.debit) || 0, k = Number(x.kredit) || 0;
          out.push({ ent: x.ref_pembantu, tanggal: x.tanggal, urut: b.dibuat_pada || '', sumber: 'jurnal', id: x.id, bukti_id: x.bukti_id, no_bukti: b.no_bukti || '', kunci_bukti: x.bukti_id,
            keterangan: x.uraian || b.uraian || '', debit: d, kredit: k, nilai: normalK ? k - d : d - k, jenis: 'jurnal' });
        });
        ctx.db.all('KartuPembantu').forEach(function (m) {
          if (m.kode_akun !== kode || m.status !== 'aktif' || (per && m.tanggal > per)) return;
          var d = Number(m.debit) || 0, k = Number(m.kredit) || 0, b = bukti[m.bukti_id] || {};
          out.push({ ent: m.pembantu_id, tanggal: m.tanggal, urut: m.dibuat_pada || '', sumber: 'manual', id: m.id, bukti_id: m.bukti_id || '', no_bukti: b.no_bukti || '',
            kunci_bukti: m.bukti_id ? ((bukti[m.bukti_id] || {}).kelompok === 'saldo_awal' ? 'SA' : m.bukti_id) : (m.jenis === 'saldo_awal' ? 'SA' : ''),
            keterangan: m.keterangan, debit: d, kredit: k, nilai: normalK ? k - d : d - k, jenis: m.jenis, koreksi_dari: m.koreksi_dari || '' });
        });
      }
      out.sort(function (x, y) { return x.tanggal !== y.tanggal ? (x.tanggal < y.tanggal ? -1 : 1) : (x.urut < y.urut ? -1 : x.urut > y.urut ? 1 : 0); });
      return out;
    },
    /* rekap kartu: saldo per entitas sebelum & sesudah koreksi, saldo buku besar, selisih */
    rekap: function (ctx, kode, per) {
      var a = A.get(ctx, kode), baris = Buku.barisKartu(ctx, kode, per), ent = {};
      baris.forEach(function (r) {
        var e = ent[r.ent] || (ent[r.ent] = { id: r.ent, sebelum: 0, sesudah: 0, n: 0, manual: 0 });
        e.sesudah += r.nilai; if (r.jenis !== 'koreksi') e.sebelum += r.nilai; e.n++; if (r.sumber === 'manual') e.manual++;
      });
      var bb = tanda(ctx, kode, Buku.saldoPer(ctx, per)[kode] || 0), tS = 0, tA = 0;
      var kartu = Object.keys(ent).map(function (id) {
        var e = ent[id], info = Buku.entitas(ctx, a.pembantu, id) || { id: id, nama: '(tidak ditemukan)', sub: id };
        tS += e.sebelum; tA += e.sesudah;
        return { id: id, nama: info.nama, sub: info.sub, status: info.status, saldo: e.sesudah, saldo_sebelum: e.sebelum, n: e.n, manual: e.manual };
      }).sort(function (x, y) { return x.nama < y.nama ? -1 : 1; });
      return { akun: { kode: a.kode, nama: a.nama, jenis: a.pembantu, label: JENIS_BP[a.pembantu].label, sistem: !!JENIS_BP[a.pembantu].sistem, saldo_normal: a.saldo_normal },
        per: per, saldo_bb: bb, kartu: kartu, total_sebelum: tS, total: tA, selisih_sebelum: bb - tS, selisih: bb - tA, baris: baris };
    }
  };

  /* ================= Buku Besar ================= */
  S.daftar('bb.akun', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var rg = rentangBawaan(ctx, p), ag = Buku.agregat(ctx, rg.dari, rg.sampai), tD = 0, tK = 0;
      var baris = ctx.db.all('COA').filter(function (a) { return Number(a.aktif) === 1 || ag[a.kode]; }).sort(urutKode).map(function (a) {
        var x = ag[a.kode] || { awal: 0, ud: 0, uk: 0, sad: 0, sak: 0, pd: 0, pk: 0, td: 0, tk: 0 };
        var d = x.ud + x.sad + x.pd + x.td, k = x.uk + x.sak + x.pk + x.tk; tD += d; tK += k;
        return { kode: a.kode, nama: a.nama, kategori: a.kategori, saldo_normal: a.saldo_normal, pembantu: JENIS_BP[a.pembantu] ? JENIS_BP[a.pembantu].label : '',
          awal: tanda(ctx, a.kode, x.awal), debit: d, kredit: k, akhir: tanda(ctx, a.kode, x.awal + d - k), aktif: Number(a.aktif) === 1 };
      });
      return { dari: rg.dari, sampai: rg.sampai, baris: baris, total_debit: tD, total_kredit: tK, seimbang: tD === tK };
    }
  });
  S.daftar('bb.ledger', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var rg = rentangBawaan(ctx, p), kode = String(p.kode || ''), a = A.get(ctx, kode);
      S.wajib(a, 'Pilih akun.', 'kode');
      var bukti = petaBukti(ctx), ag = Buku.agregat(ctx, rg.dari, rg.sampai)[kode] || { awal: 0 };
      var rows = J.barisAktif(ctx).filter(function (x) { return x.kode_akun === kode && x.tanggal >= rg.dari && x.tanggal <= rg.sampai; })
        .sort(function (x, y) { var bx = bukti[x.bukti_id] || {}, by = bukti[y.bukti_id] || {}; return x.tanggal !== y.tanggal ? (x.tanggal < y.tanggal ? -1 : 1) : (bx.dibuat_pada !== by.dibuat_pada ? (bx.dibuat_pada < by.dibuat_pada ? -1 : 1) : x.urut - y.urut); });
      var berjalan = ag.awal, tD = 0, tK = 0;
      var baris = rows.map(function (x) {
        var b = bukti[x.bukti_id] || {}, d = Number(x.debit) || 0, k = Number(x.kredit) || 0; berjalan += d - k; tD += d; tK += k;
        return { tanggal: x.tanggal, bukti_id: x.bukti_id, no_bukti: b.no_bukti, jenis: b.jenis, kelompok: b.kelompok, status: b.status, uraian: x.uraian || b.uraian, pihak: b.pihak || '',
          rincian: J.namaPembantu(ctx, kode, x.ref_pembantu), debit: d, kredit: k, saldo: tanda(ctx, kode, berjalan) };
      });
      var hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 100;
      return { akun: { kode: a.kode, nama: a.nama, kategori: a.kategori, saldo_normal: a.saldo_normal, pembantu: JENIS_BP[a.pembantu] ? a.pembantu : '' },
        dari: rg.dari, sampai: rg.sampai, saldo_awal: tanda(ctx, kode, ag.awal), total_debit: tD, total_kredit: tK, saldo_akhir: tanda(ctx, kode, berjalan),
        baris: baris.slice((hal - 1) * per, hal * per), total: baris.length, hal: hal, per: per };
    }
  });
  S.daftar('bb.neracaSaldo', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var per = F.isTanggal(p.per) ? p.per : ctx.hariIni, sebelumTutup = p.mode === 'sebelum_penutup', m;
      if (sebelumTutup) { m = {}; var ag = Buku.agregat(ctx, '', per); Object.keys(ag).forEach(function (k) { var x = ag[k]; m[k] = x.ud + x.sad + x.pd - x.uk - x.sak - x.pk; }); }
      else m = Buku.saldoPer(ctx, per);
      var tD = 0, tK = 0;
      var baris = ctx.db.all('COA').filter(function (a) { return Number(a.aktif) === 1 || m[a.kode]; }).sort(urutKode).map(function (a) {
        var v = m[a.kode] || 0, d = v > 0 ? v : 0, k = v < 0 ? -v : 0; tD += d; tK += k;
        return { kode: a.kode, nama: a.nama, kategori: a.kategori, debit: d, kredit: k };
      });
      var th = S.Periode.tahunBuku(ctx, per), row = ctx.db.get('Periode', String(th));
      return { per: per, mode: sebelumTutup ? 'sebelum_penutup' : 'semua', baris: baris, total_debit: tD, total_kredit: tK, seimbang: tD === tK, tahun_buku: th, ditutup: !!(row && row.status === 'ditutup') };
    }
  });

  /* ================= Buku Pembantu ================= */
  S.daftar('bp.daftar', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var akun = Buku.akunPembantu(ctx), per = F.isTanggal(p.per) ? p.per : ctx.hariIni;
      if (!akun.length) return { akun: [], per: per };
      var kode = p.kode && akun.some(function (a) { return a.kode === p.kode; }) ? p.kode : akun[0].kode;
      var r = Buku.rekap(ctx, kode, per), q = F.rapikan(p.q).toLowerCase();
      var belum = 0, nBelum = 0, a = A.get(ctx, kode);
      if (!r.akun.sistem) J.barisAktif(ctx).forEach(function (x) { if (x.kode_akun === kode && !x.ref_pembantu && x.tanggal <= per) { belum += a.saldo_normal === 'K' ? (Number(x.kredit) || 0) - (Number(x.debit) || 0) : (Number(x.debit) || 0) - (Number(x.kredit) || 0); nBelum++; } });
      var ringkasAkun = akun.map(function (x) { return x.kode === kode ? Object.assign({}, x, { selisih: r.selisih }) : x; });
      return { akun: ringkasAkun, aktif: r.akun, per: per, saldo_bb: r.saldo_bb, total: r.total, selisih: r.selisih,
        belum_dirinci: { jumlah: belum, n: nBelum }, kartu: r.kartu.filter(function (k) { return !q || (k.nama + ' ' + k.sub).toLowerCase().indexOf(q) >= 0; }) };
    }
  });
  S.daftar('bp.kartu', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var kode = String(p.kode || ''), a = A.get(ctx, kode); S.wajib(a && JENIS_BP[a.pembantu], 'Akun tidak memiliki buku pembantu.');
      var per = F.isTanggal(p.per) ? p.per : ctx.hariIni, ent = Buku.entitas(ctx, a.pembantu, String(p.id || ''));
      S.wajib(ent, 'Kartu tidak ditemukan.');
      var saldo = 0, saldoS = 0;
      var baris = Buku.barisKartu(ctx, kode, per).filter(function (r) { return r.ent === ent.id; }).map(function (r) {
        saldo += r.nilai; if (r.jenis !== 'koreksi') saldoS += r.nilai;
        return { tanggal: r.tanggal, sumber: r.sumber, id: r.id, jenis: r.jenis, jenis_label: JENIS_MANUAL[r.jenis] || '', bukti_id: r.bukti_id, no_bukti: r.no_bukti, keterangan: r.keterangan, debit: r.debit, kredit: r.kredit, saldo: saldo };
      });
      return { akun: { kode: a.kode, nama: a.nama, jenis: a.pembantu, label: JENIS_BP[a.pembantu].label, sistem: !!JENIS_BP[a.pembantu].sistem, saldo_normal: a.saldo_normal },
        entitas: ent, per: per, baris: baris, saldo: saldo, saldo_sebelum_koreksi: saldoS, mode: S.setelan(ctx, 'mode').koreksi };
    }
  });
  /* baris kartu manual: saldo awal kartu, pencatatan kartu, atau koreksi (tanpa menimpa angka lama) */
  S.daftar('bp.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var kode = String(p.kode || ''), a = A.get(ctx, kode);
      S.wajib(a && (a.pembantu === 'piutang' || a.pembantu === 'persediaan'), 'Baris kartu manual hanya untuk kartu piutang dan persediaan. Kartu simpanan dibentuk dari transaksi Simpanan.');
      var ent = Buku.entitas(ctx, a.pembantu, String(p.pembantu_id || '')); S.wajib(ent, 'Pilih ' + (a.pembantu === 'piutang' ? 'peminjam' : 'barang') + '.', 'pembantu_id');
      var jenis = JENIS_MANUAL[p.jenis] ? p.jenis : 'manual', d = F.bulat(p.debit), k = F.bulat(p.kredit);
      S.wajib(F.isTanggal(p.tanggal), 'Tanggal tidak valid.', 'tanggal'); S.Periode.cekTerbuka(ctx, p.tanggal);
      S.wajib(d >= 0 && k >= 0 && (d > 0) !== (k > 0), 'Isi salah satu: Debit atau Kredit.', 'debit');
      S.wajib(F.rapikan(p.keterangan).length >= 3, 'Keterangan wajib diisi.', 'keterangan');
      var bukti = null;
      if (p.bukti) { bukti = ctx.db.get('Bukti', p.bukti) || ctx.db.all('Bukti').filter(function (b) { return b.no_bukti === String(p.bukti).trim(); })[0]; S.wajib(bukti, 'Nomor bukti ' + p.bukti + ' tidak ditemukan.', 'bukti'); }
      var asal = p.koreksi_dari ? ctx.db.get('KartuPembantu', p.koreksi_dari) : null;
      var row = S.cap(ctx, { id: S.id(ctx, 'KP'), tanggal: p.tanggal, kode_akun: kode, pembantu_id: ent.id, jenis: jenis, keterangan: F.rapikan(p.keterangan, 240), debit: d, kredit: k,
        bukti_id: bukti ? bukti.id : '', koreksi_dari: asal ? asal.id : '', status: 'aktif' }, true);
      ctx.db.insert('KartuPembantu', [row]);
<<<<<<< HEAD
      if (a.pembantu === 'persediaan' && S.Gerai) S.Gerai.hitungBarang(ctx, [ent.id]);
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      S.audit(ctx, 'tambah', 'KartuPembantu', row.id, { akun: kode, kartu: ent.nama, jenis: jenis, debit: d, kredit: k, keterangan: row.keterangan });
      return { id: row.id };
    }
  });
  S.daftar('bp.batal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var r = ctx.db.get('KartuPembantu', p.id); S.wajib(r && r.status === 'aktif', 'Baris kartu tidak ditemukan.');
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'crud', 'Mode koreksi "Nonaktifkan + Koreksi": tambahkan baris koreksi, angka lama tidak dihapus.');
      S.Periode.cekTerbuka(ctx, r.tanggal); S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan.', 'alasan');
      ctx.db.update('KartuPembantu', r.id, S.cap(ctx, { status: 'dihapus', keterangan: r.keterangan + ' [dihapus: ' + F.rapikan(p.alasan, 120) + ']' }));
<<<<<<< HEAD
      if (S.Gerai && A.get(ctx, r.kode_akun) && A.get(ctx, r.kode_akun).pembantu === 'persediaan') S.Gerai.hitungBarang(ctx, [r.pembantu_id]);
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      S.audit(ctx, 'hapus', 'KartuPembantu', r.id, { alasan: p.alasan });
      return { id: r.id };
    }
  });
<<<<<<< HEAD
  /* master barang (barang.list, barang.simpan) ada di logika-usaha.js (Gerai) */
=======
  /* master barang untuk kartu persediaan (dipakai juga modul Gerai di Tahap 3) */
  S.daftar('barang.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase();
      return ctx.db.all('BarangGerai').filter(function (b) { return (p.semua || Number(b.aktif) === 1) && (!q || (b.nama + ' ' + b.kode).toLowerCase().indexOf(q) >= 0); })
        .sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }).map(function (b) { return { id: b.id, kode: b.kode, nama: b.nama, satuan: b.satuan, aktif: Number(b.aktif) === 1 }; });
    }
  });
  S.daftar('barang.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var nama = F.rapikan(p.nama, 80); S.wajib(nama.length >= 2, 'Nama barang wajib diisi.', 'nama');
      var dup = ctx.db.all('BarangGerai').filter(function (b) { return b.nama.toLowerCase() === nama.toLowerCase() && b.id !== p.id; })[0];
      S.wajib(!dup, 'Barang "' + nama + '" sudah ada.', 'nama');
      if (p.id) { var ada = ctx.db.get('BarangGerai', p.id); S.wajib(ada, 'Barang tidak ditemukan.'); ctx.db.update('BarangGerai', ada.id, S.cap(ctx, { nama: nama, satuan: F.rapikan(p.satuan, 20), aktif: p.aktif === false ? 0 : 1 })); return { id: ada.id }; }
      var row = S.cap(ctx, { id: S.id(ctx, 'G'), kode: S.Nomor.ambil(ctx, 'BRG', ctx.hariIni), nama: nama, satuan: F.rapikan(p.satuan, 20) || 'unit', harga_jual: 0, stok: 0, hpp_rata: 0, aktif: 1 }, true);
      ctx.db.insert('BarangGerai', [row]); S.audit(ctx, 'tambah', 'BarangGerai', row.id, { nama: nama });
      return { id: row.id, kode: row.kode, nama: row.nama };
    }
  });
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b

  /* ================= Rekonsiliasi (FR-8.4, 8.5) ================= */
  function penelusuran(ctx, r, kode, per) {
    var a = A.get(ctx, kode), bukti = petaBukti(ctx), normalK = a.saldo_normal === 'K', gl = {}, kt = {};
    function nilai(d, k) { return normalK ? k - d : d - k; }
    J.barisAktif(ctx).forEach(function (x) {
      if (x.kode_akun !== kode || x.tanggal > per) return;
      if (!r.akun.sistem && x.ref_pembantu) return;                       // baris berincian = sudah ada di kartu
      var b = bukti[x.bukti_id] || {}, key = b.kelompok === 'saldo_awal' ? 'SA' : x.bukti_id;
      var g = gl[key] || (gl[key] = { kunci: key, tanggal: x.tanggal, no_bukti: key === 'SA' ? 'Saldo awal' : b.no_bukti, bukti_id: key === 'SA' ? '' : x.bukti_id, uraian: key === 'SA' ? 'Neraca pembuka' : b.uraian, gl: 0, kartu: 0 });
      g.gl += nilai(Number(x.debit) || 0, Number(x.kredit) || 0);
    });
    r.baris.forEach(function (x) {
      if (!r.akun.sistem && x.sumber === 'jurnal') return;
      if (x.jenis === 'koreksi' && !x.kunci_bukti) return;               // koreksi tanpa rujukan bukti tampil di daftar koreksi
      var key = x.kunci_bukti || ('M:' + x.id);
      var g = gl[key] || kt[key] || (kt[key] = { kunci: key, tanggal: x.tanggal, no_bukti: x.no_bukti || (x.sumber === 'manual' ? (JENIS_MANUAL[x.jenis] || 'Manual') : ''), bukti_id: x.bukti_id, uraian: x.keterangan, gl: 0, kartu: 0 });
      g.kartu += x.nilai;
    });
    var semua = Object.keys(gl).map(function (k) { return gl[k]; }).concat(Object.keys(kt).map(function (k) { return kt[k]; }));
    return semua.map(function (g) { g.selisih = g.gl - g.kartu; return g; }).filter(function (g) { return g.selisih !== 0; })
      .sort(function (x, y) { return x.tanggal < y.tanggal ? -1 : 1; });
  }
  S.daftar('rekon.data', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var akun = Buku.akunPembantu(ctx), per = F.isTanggal(p.per) ? p.per : ctx.hariIni;
      if (!akun.length) return { akun: [], per: per };
      var ringkas = akun.map(function (x) { var r = Buku.rekap(ctx, x.kode, per); return Object.assign({}, x, { saldo_bb: r.saldo_bb, total: r.total, selisih: r.selisih, selisih_sebelum: r.selisih_sebelum }); });
      var kode = p.kode && akun.some(function (a) { return a.kode === p.kode; }) ? p.kode : (ringkas.filter(function (x) { return x.selisih || x.selisih_sebelum; })[0] || ringkas[0]).kode;
      var r = Buku.rekap(ctx, kode, per);
      var koreksi = r.baris.filter(function (x) { return x.jenis === 'koreksi'; }).map(function (x) { var e = Buku.entitas(ctx, r.akun.jenis, x.ent) || {}; return { id: x.id, tanggal: x.tanggal, kartu: e.nama, keterangan: x.keterangan, debit: x.debit, kredit: x.kredit, nilai: x.nilai }; });
      var riwayat = ctx.db.all('Rekonsiliasi').filter(function (x) { return x.kode_akun === kode; }).sort(function (x, y) { return x.dibuat_pada < y.dibuat_pada ? 1 : -1; }).slice(0, 20)
        .map(function (x) { return { tanggal: x.tanggal, saldo_bb: Number(x.saldo_bb), saldo_bp: Number(x.saldo_bp), selisih: Number(x.selisih), status: x.status, catatan: x.catatan, oleh: x.dibuat_oleh, pada: x.dibuat_pada }; });
      return { akun: ringkas, aktif: r.akun, per: per, saldo_bb: r.saldo_bb, total_sebelum: r.total_sebelum, total: r.total, selisih_sebelum: r.selisih_sebelum, selisih: r.selisih,
        kartu: r.kartu.filter(function (k) { return k.saldo || k.saldo_sebelum; }), penelusuran: penelusuran(ctx, r, kode, per), koreksi: koreksi, riwayat: riwayat, mode: S.setelan(ctx, 'mode').koreksi };
    }
  });
  S.daftar('rekon.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var kode = String(p.kode || ''), per = F.isTanggal(p.per) ? p.per : ctx.hariIni, r = Buku.rekap(ctx, kode, per);
      var row = S.cap(ctx, { id: S.id(ctx, 'RK'), tanggal: per, kode_akun: kode, saldo_bb: r.saldo_bb, saldo_bp: r.total, selisih: r.selisih, status: r.selisih === 0 ? (r.selisih_sebelum ? 'terkoreksi' : 'cocok') : 'selisih',
        bukti_koreksi_id: '', catatan: F.rapikan(p.catatan, 240) || (r.selisih_sebelum ? 'Selisih sebelum koreksi ' + F.rupiah(r.selisih_sebelum) : '') }, true);
      ctx.db.insert('Rekonsiliasi', [row]); S.audit(ctx, 'rekonsiliasi', 'Rekonsiliasi', row.id, { akun: kode, selisih: r.selisih, sebelum: r.selisih_sebelum });
      return { status: row.status, selisih: r.selisih };
    }
  });

  /* ================= Cek Konsistensi (FR-8.6) ================= */
  S.daftar('sistem.cekKonsistensi', {
    roles: ['bendahara'], fn: function (ctx) {
      var hitung = {}, tD = 0, tK = 0, salahAkun = [], salahAnggota = [];
      J.barisAktif(ctx).forEach(function (x) { var key = x.kode_akun + '|' + F.periode(x.tanggal), h = hitung[key] || (hitung[key] = { d: 0, k: 0 }); h.d += Number(x.debit) || 0; h.k += Number(x.kredit) || 0; tD += Number(x.debit) || 0; tK += Number(x.kredit) || 0; });
      var tersimpan = {}; ctx.db.all('SaldoAkun').forEach(function (r) { tersimpan[r.id] = r; });
      Object.keys(hitung).concat(Object.keys(tersimpan)).forEach(function (key) {
        if (salahAkun.some(function (s) { return s.kunci === key; })) return;
        var h = hitung[key] || { d: 0, k: 0 }, t = tersimpan[key] || { debit: 0, kredit: 0 };
        if (h.d !== Number(t.debit) || h.k !== Number(t.kredit)) salahAkun.push({ kunci: key, kode: key.split('|')[0], periode: key.split('|')[1], jurnal_debit: h.d, jurnal_kredit: h.k, ringkasan_debit: Number(t.debit) || 0, ringkasan_kredit: Number(t.kredit) || 0 });
      });
      var per = S.Simpanan.perAnggota(ctx);
      ctx.db.all('Anggota').forEach(function (a) {
        var s = S.Simpanan.ringkas(per[a.id]), t = ctx.db.get('SaldoAnggota', a.id) || { pokok: 0, wajib: 0, sukarela: 0 };
        ['pokok', 'wajib', 'sukarela'].forEach(function (j) { if (s[j] !== (Number(t[j]) || 0)) salahAnggota.push({ anggota_id: a.id, nama: a.nama, no_anggota: a.no_anggota, jenis: j, transaksi: s[j], ringkasan: Number(t[j]) || 0 }); });
      });
      var pembantu = Buku.akunPembantu(ctx).map(function (x) { var r = Buku.rekap(ctx, x.kode, ctx.hariIni); return { kode: x.kode, nama: x.nama, saldo_bb: r.saldo_bb, total_kartu: r.total, selisih: r.selisih }; });
      return { seimbang: tD === tK, total_debit: tD, total_kredit: tK, saldo_akun: salahAkun.slice(0, 50), n_saldo_akun: salahAkun.length, saldo_anggota: salahAnggota.slice(0, 50), n_saldo_anggota: salahAnggota.length,
        pembantu: pembantu, ok: tD === tK && !salahAkun.length && !salahAnggota.length };
    }
  });
}]);
