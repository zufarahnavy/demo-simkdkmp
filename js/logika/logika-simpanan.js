/* =====================================================================
 * SIM KDKMP — logika-simpanan.js  (PRD 5.4, FR-2.2, FR-4.x)
 * Setor/tarik, setoran massal (K4: BKM kolektif atau per anggota), tunggakan
 * Simpanan Wajib (A-6), koreksi (K5), saldo awal per anggota.
 * Baris Simpanan adalah buku pembantu; jurnal tetap sumber kebenaran akun.
 * Saldo per anggota (SaldoAnggota) dihitung ulang dari baris aktif.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([60, function (S) {
  'use strict';
  var F = S.F, galat = S.galat, J = S.Jurnal, AK = S.AKUN;
  var AKUN_JENIS = { pokok: AK.POKOK, wajib: AK.WAJIB, sukarela: AK.SUKARELA };
  var JENIS = ['pokok', 'wajib', 'sukarela'];

  var Sp = S.Simpanan = {
    tanda: function (r) { return r.tipe === 'tarik' || r.tipe === 'koreksi_kurang' ? -1 : 1; },
    nilai: function (r) { return Sp.tanda(r) * (Number(r.jumlah) || 0); },
    perAnggota: function (ctx) {
      if (ctx._spa) return ctx._spa;
      var m = {}; ctx.db.all('Simpanan').forEach(function (r) { if (r.status === 'aktif') (m[r.anggota_id] = m[r.anggota_id] || []).push(r); });
      ctx._spa = m; return m;
    },
    ringkas: function (rows) {
      var s = { pokok: 0, wajib: 0, sukarela: 0, bayar: {}, saSampai: '' };
      (rows || []).forEach(function (r) {
        s[r.jenis] += Sp.nilai(r);
        if (r.jenis === 'wajib') {
          if (r.tipe === 'saldo_awal' && r.periode_wajib) { if (r.periode_wajib > s.saSampai) s.saSampai = r.periode_wajib; }
          else if (r.tipe === 'setor' && r.periode_wajib) s.bayar[r.periode_wajib] = (s.bayar[r.periode_wajib] || 0) + 1;
          else if (r.tipe === 'koreksi_kurang' && r.periode_wajib) s.bayar[r.periode_wajib] = (s.bayar[r.periode_wajib] || 0) - 1;
        }
      });
      return s;
    },
    lunasBulan: function (s, per) { return per <= s.saSampai || (s.bayar[per] || 0) > 0; },
    /* Wajib jatuh tempo di akhir bulan: bulan wajib = bulan masuk s.d. bulan lalu (A-6) */
    statusWajib: function (ctx, a, s) {
      var mulai = F.periode(a.tanggal_masuk), lalu = F.tambahBulan(F.periode(ctx.hariIni), -1), ini = F.periode(ctx.hariIni);
      var due = 0, lunas = 0, tunggak = [];
      if (mulai && mulai <= lalu) for (var p = mulai, n = 0; p <= lalu && n < 600; p = F.tambahBulan(p, 1), n++) { due++; if (Sp.lunasBulan(s, p)) lunas++; else tunggak.push(p); }
      var sampai = '', q = mulai, guard = 0;
      while (q && Sp.lunasBulan(s, q) && guard++ < 600) { sampai = q; q = F.tambahBulan(q, 1); }
      var berikut = mulai || ini, g2 = 0; while (Sp.lunasBulan(s, berikut) && g2++ < 600) berikut = F.tambahBulan(berikut, 1);
      return { wajib_bulan: due, lunas_bulan: lunas, tunggakan: tunggak, sampai: sampai, berikut: berikut, bulan_ini_lunas: Sp.lunasBulan(s, ini) };
    },
    targetPokok: function (ctx, a) { return Number(a.pokok_target) > 0 ? Number(a.pokok_target) : Number(S.setelan(ctx, 'simpanan').pokok) || 0; },
    hitungUlangSaldo: function (ctx, ids) {
      ctx._spa = null;
      var per = Sp.perAnggota(ctx), daftar = ids || ctx.db.all('Anggota').map(function (a) { return a.id; }), n = 0;
      daftar.forEach(function (id) {
        var s = Sp.ringkas(per[id]), a = ctx.db.get('Anggota', id); if (!a) return;
        var st = Sp.statusWajib(ctx, a, s), row = ctx.db.get('SaldoAnggota', id);
        var v = { pokok: s.pokok, wajib: s.wajib, sukarela: s.sukarela, wajib_sampai_periode: st.sampai, diubah_pada: ctx.waktu };
        if (row) { if (row.pokok !== v.pokok || row.wajib !== v.wajib || row.sukarela !== v.sukarela || row.wajib_sampai_periode !== v.wajib_sampai_periode) ctx.db.update('SaldoAnggota', id, v); }
        else ctx.db.insert('SaldoAnggota', [Object.assign({ anggota_id: id, dibuat_pada: ctx.waktu }, v)]);
        n++;
      });
      return n;
    },
    /* baris jurnal sebuah bukti simpanan disusun dari baris simpanan aktifnya */
    barisBukti: function (rows, kodeKas, uraian) {
      var net = { pokok: 0, wajib: 0, sukarela: 0 }, kas = 0, hasil = [];
      rows.forEach(function (r) { var v = Sp.nilai(r); net[r.jenis] += v; kas += v; });
      if (kas > 0) hasil.push({ kode_akun: kodeKas, debit: kas, kredit: 0, uraian: uraian });
      JENIS.forEach(function (j) { if (net[j] > 0) hasil.push({ kode_akun: AKUN_JENIS[j], debit: 0, kredit: net[j], uraian: uraian }); else if (net[j] < 0) hasil.push({ kode_akun: AKUN_JENIS[j], debit: -net[j], kredit: 0, uraian: uraian }); });
      if (kas < 0) hasil.push({ kode_akun: kodeKas, debit: 0, kredit: -kas, uraian: uraian });
      return hasil;
    },
    batalkanPerBukti: function (ctx, buktiId, status) {
      var rows = ctx.db.all('Simpanan').filter(function (r) { return r.bukti_id === buktiId && r.status === 'aktif'; }), ids = {}, kw = {};
      rows.forEach(function (r) { ctx.db.update('Simpanan', r.id, S.cap(ctx, { status: status })); ids[r.anggota_id] = 1; if (r.no_kwitansi) kw[r.no_kwitansi] = 1; });
      Object.keys(kw).forEach(function (no) {
        var sisa = ctx.db.all('Simpanan').some(function (r) { return r.no_kwitansi === no && r.status === 'aktif'; });
        if (!sisa) J.statusDokumen(ctx, 'simpanan', no, 'dibatalkan');
      });
      ctx.db.all('Dokumen').forEach(function (d) { if (d.jenis === 'penarikan' && d.ref_id === buktiId && d.status !== 'dibatalkan') ctx.db.update('Dokumen', d.id, S.cap(ctx, { status: 'dibatalkan' })); });
      Sp.hitungUlangSaldo(ctx, Object.keys(ids));
      return Object.keys(ids);
    },
    /* validasi satu item setoran → daftar baris simpanan yang akan dibuat (belum ditulis) */
    siapkan: function (ctx, a, item, set, s) {
      var err = {}, rows = [], W = Number(set.wajib) || 0;
      if (!a) throw galat('VALIDATION', 'Anggota tidak ditemukan.');
      if (a.status !== 'aktif') err.anggota = a.nama + ' berstatus nonaktif.';
      var pokok = F.bulat(item.pokok), wajib = F.bulat(item.wajib), suka = F.bulat(item.sukarela);
      if (pokok < 0 || wajib < 0 || suka < 0) err.jumlah = 'Nominal tidak boleh negatif.';
      if (pokok > 0) { var sisa = Sp.targetPokok(ctx, a) - s.pokok; if (sisa <= 0) err.pokok = 'Simpanan pokok sudah lunas.'; else if (pokok > sisa) err.pokok = 'Melebihi sisa pokok (' + F.rupiah(sisa) + ').'; }
      var periode = [];
      if (wajib > 0) {
        if (!W) err.wajib = 'Nominal simpanan wajib belum diatur.';
        else if (wajib % W) err.wajib = 'Kelipatan ' + F.rupiah(W) + ' per bulan.';
        else {
          var st = Sp.statusWajib(ctx, a, s), mulai = /^\d{4}-\d{2}$/.test(item.wajib_mulai || '') ? item.wajib_mulai : st.berikut;
          for (var i = 0; i < wajib / W; i++) { var p = F.tambahBulan(mulai, i); if (Sp.lunasBulan(s, p)) { err.wajib = 'Wajib ' + F.periodeLabel(p, true) + ' sudah dibayar.'; break; } periode.push(p); }
          if (periode.length > 36) err.wajib = 'Maksimal 36 bulan sekaligus.';
        }
      }
      if (!pokok && !wajib && !suka) err.jumlah = 'Isi minimal satu jenis simpanan.';
      if (Object.keys(err).length) return { galat: err };
      if (pokok) rows.push({ jenis: 'pokok', jumlah: pokok, periode_wajib: '' });
      periode.forEach(function (p) { rows.push({ jenis: 'wajib', jumlah: W, periode_wajib: p }); });
      if (suka) rows.push({ jenis: 'sukarela', jumlah: suka, periode_wajib: '' });
      return { rows: rows, total: pokok + wajib + suka, periode: periode };
    },
    uraian: function (a, siap) {
      var bag = [];
      siap.rows.forEach(function (r) { if (r.jenis === 'pokok') bag.push('pokok'); });
      if (siap.periode.length) bag.push('wajib ' + (siap.periode.length === 1 ? F.periodeLabel(siap.periode[0]) : F.periodeLabel(siap.periode[0]) + '–' + F.periodeLabel(siap.periode[siap.periode.length - 1])));
      if (siap.rows.some(function (r) { return r.jenis === 'sukarela'; })) bag.push('sukarela');
      return 'Setoran simpanan ' + bag.join(', ') + ' — ' + a.nama;
    },
    /* tulis baris simpanan + dokumen kwitansi (bukti_id diisi pemanggil) */
    tulis: function (ctx, a, siap, umum, buktiId, noBukti) {
      var no = S.Nomor.ambil(ctx, 'KWT', umum.tanggal);
      var rows = siap.rows.map(function (r) {
        return S.cap(ctx, { id: S.id(ctx, 'P'), tanggal: umum.tanggal, anggota_id: a.id, jenis: r.jenis, tipe: 'setor', sumber_dana: umum.sumber_dana, jumlah: r.jumlah, periode_wajib: r.periode_wajib,
          keterangan: F.rapikan(umum.keterangan, 200), no_kwitansi: no, bukti_id: buktiId, status: 'aktif', koreksi_dari: '', request_id: umum.request_id || '' }, true);
      });
      ctx.db.insert('Simpanan', rows);
      ctx.db.insert('Dokumen', [S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: no, jenis: 'kwitansi', ref_modul: 'simpanan', ref_id: no, anggota_id: a.id, tanggal: umum.tanggal, nominal: siap.total, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true)]);
      ctx._spa = null;
      return { no_kwitansi: no, anggota_id: a.id, nama: a.nama, no_anggota: a.no_anggota, total: siap.total, no_bukti: noBukti };
    }
  };

  function ringkasAnggota(ctx, id) { return Sp.ringkas(Sp.perAnggota(ctx)[id]); }
  function cekSumber(p) { S.wajib(p.sumber_dana === 'kas' || p.sumber_dana === 'bank', 'Pilih sumber dana Kas atau Bank.', 'sumber_dana'); }

  /* ---------- setor (satu anggota, satu kwitansi, satu BKM) ---------- */
  S.daftar('simpanan.setor', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.request_id) { var lama = ctx.db.all('Simpanan').filter(function (r) { return r.request_id === p.request_id; })[0]; if (lama) return { no_kwitansi: lama.no_kwitansi, ulang: true }; }
      cekSumber(p); S.Periode.cekTerbuka(ctx, p.tanggal);
      var a = ctx.db.get('Anggota', p.anggota_id), set = S.setelan(ctx, 'simpanan');
      var siap = Sp.siapkan(ctx, a, p, set, ringkasAnggota(ctx, p.anggota_id));
      if (siap.galat) { var k = Object.keys(siap.galat); throw galat('VALIDATION', siap.galat[k[0]], siap.galat); }
      var uraian = Sp.uraian(a, siap), kas = S.Akun.kasDari(p.sumber_dana);
      var b = J.posting(ctx, { jenis: 'BKM', tanggal: p.tanggal, uraian: uraian, pihak: a.nama + ' (' + a.no_anggota + ')', ref_modul: 'simpanan', anggota_id: a.id,
        persetujuan_lengkap: !!p.persetujuan_lengkap, baris: Sp.barisBukti(siap.rows.map(function (r) { return Object.assign({ tipe: 'setor' }, r); }), kas, uraian), tanpaAudit: true });
      var hasil = Sp.tulis(ctx, a, siap, { tanggal: p.tanggal, sumber_dana: p.sumber_dana, keterangan: p.keterangan || uraian, request_id: p.request_id }, b.id, b.no_bukti);
      ctx.db.update('Bukti', b.id, { ref_id: hasil.no_kwitansi });
      Sp.hitungUlangSaldo(ctx, [a.id]);
      S.audit(ctx, 'setor_simpanan', 'Simpanan', hasil.no_kwitansi, { anggota: a.no_anggota, total: siap.total, bukti: b.no_bukti });
      return hasil;
    }
  });

  /* ---------- tarik sukarela (FR-4.4): tidak boleh melebihi saldo; BKK + Bukti Penarikan ---------- */
  S.daftar('simpanan.tarik', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.request_id) { var lama = ctx.db.all('Simpanan').filter(function (r) { return r.request_id === p.request_id; })[0]; if (lama) return { no_bukti: lama.no_kwitansi, bukti_id: lama.bukti_id, ulang: true }; }
      cekSumber(p); S.Periode.cekTerbuka(ctx, p.tanggal);
      var a = ctx.db.get('Anggota', p.anggota_id), jml = F.bulat(p.jumlah);
      S.wajib(a, 'Anggota tidak ditemukan.'); S.wajib(jml > 0, 'Jumlah harus lebih dari nol.', 'jumlah');
      var s = ringkasAnggota(ctx, a.id);
      if (jml > s.sukarela) throw galat('VALIDATION', 'Melebihi saldo sukarela ' + a.nama + ' (' + F.rupiah(s.sukarela) + ').', { jumlah: 'Saldo sukarela ' + F.rupiah(s.sukarela) });
      var kas = S.Akun.kasDari(p.sumber_dana), saldoKas = J.saldo(ctx)[kas] || 0;
      if (jml > saldoKas) throw galat('VALIDATION', 'Saldo ' + (p.sumber_dana === 'bank' ? 'Bank' : 'Kas') + ' tidak cukup (' + F.rupiah(saldoKas) + ').', { jumlah: 'Saldo ' + p.sumber_dana + ' tidak cukup' });
      var uraian = 'Penarikan simpanan sukarela — ' + a.nama;
      var b = J.posting(ctx, { jenis: 'BKK', tanggal: p.tanggal, uraian: uraian, pihak: a.nama + ' (' + a.no_anggota + ')', ref_modul: 'simpanan', anggota_id: a.id, persetujuan_lengkap: !!p.persetujuan_lengkap,
        baris: [{ kode_akun: AK.SUKARELA, debit: jml, kredit: 0 }, { kode_akun: kas, debit: 0, kredit: jml }], tanpaAudit: true });
      ctx.db.insert('Simpanan', [S.cap(ctx, { id: S.id(ctx, 'P'), tanggal: p.tanggal, anggota_id: a.id, jenis: 'sukarela', tipe: 'tarik', sumber_dana: p.sumber_dana, jumlah: jml, periode_wajib: '', keterangan: F.rapikan(p.keterangan, 200) || 'Penarikan sukarela', no_kwitansi: b.no_bukti, bukti_id: b.id, status: 'aktif', koreksi_dari: '', request_id: p.request_id || '' }, true)]);
      ctx.db.insert('Dokumen', [S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: b.no_bukti, jenis: 'penarikan', ref_modul: 'bukti', ref_id: b.id, anggota_id: a.id, tanggal: p.tanggal, nominal: jml, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true)]);
      Sp.hitungUlangSaldo(ctx, [a.id]);
      S.audit(ctx, 'tarik_simpanan', 'Simpanan', b.id, { anggota: a.no_anggota, jumlah: jml, bukti: b.no_bukti });
      return { no_bukti: b.no_bukti, bukti_id: b.id, saldo_sesudah: s.sukarela - jml };
    }
  });

  /* ---------- setoran massal (K4, FR-4.5–4.6): diproses per potongan, dapat dilanjutkan tanpa duplikat ---------- */
  S.daftar('simpanan.massal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var batch = F.rapikan(p.batch_id, 40), pot = Number(p.potongan) || 0, rid = batch + '#' + pot;
      S.wajib(batch, 'batch_id wajib.'); cekSumber(p); S.Periode.cekTerbuka(ctx, p.tanggal);
      var mode = S.setelan(ctx, 'mode').massal, set = S.setelan(ctx, 'simpanan');
      var sudah = ctx.db.all('Simpanan').filter(function (r) { return r.request_id === rid; });
      if (sudah.length) { var kw = {}; sudah.forEach(function (r) { kw[r.no_kwitansi] = 1; }); return { ulang: true, kwitansi: Object.keys(kw), potongan: pot }; }
      var items = (p.item || []).slice(0, 150), galatPer = [], siapSemua = [], lihat = {};
      S.wajib(items.length, 'Pilih minimal satu anggota.');
      items.forEach(function (it) {
        if (lihat[it.anggota_id]) { galatPer.push({ anggota_id: it.anggota_id, pesan: 'Anggota tercantum dua kali.' }); return; } lihat[it.anggota_id] = 1;
        var a = ctx.db.get('Anggota', it.anggota_id), siap = Sp.siapkan(ctx, a, it, set, ringkasAnggota(ctx, it.anggota_id));
        if (siap.galat) galatPer.push({ anggota_id: it.anggota_id, nama: a ? a.nama : '?', pesan: siap.galat[Object.keys(siap.galat)[0]] });
        else siapSemua.push({ a: a, siap: siap });
      });
      if (galatPer.length) { var e = galat('VALIDATION', galatPer.length + ' baris perlu diperbaiki: ' + galatPer.slice(0, 3).map(function (g) { return (g.nama || '') + ' — ' + g.pesan; }).join('; ') + (galatPer.length > 3 ? '…' : '')); e.fields = { baris: galatPer }; throw e; }
      var kas = S.Akun.kasDari(p.sumber_dana), umum = { tanggal: p.tanggal, sumber_dana: p.sumber_dana, keterangan: p.keterangan, request_id: rid }, hasil = [], buktiNo = {};
      if (mode === 'kolektif') {
        var induk = ctx.db.all('Bukti').filter(function (b) { return b.request_id === batch && b.status === 'posted'; })[0];
        var uraianK = F.rapikan(p.keterangan, 160) || 'Setoran simpanan massal ' + F.tanggal(p.tanggal);
        var semuaRows = [];
        siapSemua.forEach(function (x) { x.siap.rows.forEach(function (r) { semuaRows.push(Object.assign({ tipe: 'setor' }, r)); }); });
        if (!induk) induk = J.posting(ctx, { jenis: 'BKM', tanggal: p.tanggal, uraian: uraianK, pihak: 'Setoran massal anggota', ref_modul: 'simpanan', ref_id: batch, request_id: batch, persetujuan_lengkap: !!p.persetujuan_lengkap, baris: Sp.barisBukti(semuaRows, kas, uraianK), tanpaAudit: true });
        siapSemua.forEach(function (x) { hasil.push(Sp.tulis(ctx, x.a, x.siap, umum, induk.id, induk.no_bukti)); });
        if (pot > 0 || ctx.db.all('Simpanan').some(function (r) { return r.bukti_id === induk.id && r.request_id !== rid && r.status === 'aktif'; })) {
          var rowsInduk = ctx.db.all('Simpanan').filter(function (r) { return r.bukti_id === induk.id && r.status === 'aktif'; });
          J.gantiBaris(ctx, induk, Sp.barisBukti(rowsInduk, kas, induk.uraian), {});   // gabungkan potongan ke BKM kolektif yang sama
          var dok = ctx.db.all('Dokumen').filter(function (d) { return d.ref_modul === 'bukti' && d.ref_id === induk.id; })[0];
          if (dok) ctx.db.update('Dokumen', dok.id, { nominal: ctx.db.get('Bukti', induk.id).total });
        }
        buktiNo[induk.no_bukti] = 1;
      } else {
        siapSemua.forEach(function (x) {
          var ur = Sp.uraian(x.a, x.siap);
          var b = J.posting(ctx, { jenis: 'BKM', tanggal: p.tanggal, uraian: ur, pihak: x.a.nama + ' (' + x.a.no_anggota + ')', ref_modul: 'simpanan', anggota_id: x.a.id, request_id: rid + '#' + x.a.id, persetujuan_lengkap: !!p.persetujuan_lengkap,
            baris: Sp.barisBukti(x.siap.rows.map(function (r) { return Object.assign({ tipe: 'setor' }, r); }), kas, ur), tanpaAudit: true });
          var h = Sp.tulis(ctx, x.a, x.siap, umum, b.id, b.no_bukti); ctx.db.update('Bukti', b.id, { ref_id: h.no_kwitansi }); hasil.push(h); buktiNo[b.no_bukti] = 1;
        });
      }
      Sp.hitungUlangSaldo(ctx, siapSemua.map(function (x) { return x.a.id; }));
      var total = hasil.reduce(function (s, h) { return s + h.total; }, 0);
      S.audit(ctx, 'setoran_massal', 'Simpanan', batch, { potongan: pot, mode: mode, anggota: hasil.length, total: total, bukti: Object.keys(buktiNo) });
      return { potongan: pot, mode: mode, anggota: hasil.length, total: total, kwitansi: hasil.map(function (h) { return h.no_kwitansi; }), bukti: Object.keys(buktiNo) };
    }
  });

  /* ---------- koreksi nominal satu baris setoran (FR-4.8): bukti asal utuh, jurnal koreksi sebesar selisih ---------- */
  S.daftar('simpanan.koreksi', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'nonaktif', 'Mode CRUD penuh aktif: gunakan Ubah atau Hapus.');
      var r = ctx.db.get('Simpanan', p.id); S.wajib(r && r.status === 'aktif' && r.tipe === 'setor', 'Baris setoran tidak ditemukan atau tidak dapat dikoreksi.');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan koreksi.', 'alasan');
      var baru = F.bulat(p.jumlah_baru), lamaKoreksi = ctx.db.all('Simpanan').filter(function (x) { return x.koreksi_dari === r.id && x.status === 'aktif'; });
      var efektif = Number(r.jumlah) + lamaKoreksi.reduce(function (s, x) { return s + Sp.nilai(x); }, 0), selisih = baru - efektif;
      S.wajib(baru >= 0, 'Nominal tidak boleh negatif.', 'jumlah_baru');
      if (r.jenis === 'wajib') S.wajib(baru === 0 || baru === Number(r.jumlah), 'Simpanan wajib per bulan hanya dapat dibatalkan (nominal 0).', 'jumlah_baru');
      S.wajib(selisih !== 0, 'Nominal baru sama dengan nominal tercatat.', 'jumlah_baru');
      var a = ctx.db.get('Anggota', r.anggota_id), s = ringkasAnggota(ctx, a.id);
      if (selisih < 0 && s[r.jenis] + selisih < 0) throw galat('VALIDATION', 'Koreksi membuat saldo ' + r.jenis + ' negatif.');
      var tgl = F.isTanggal(p.tanggal) ? p.tanggal : (r.tanggal >= ctx.hariIni ? r.tanggal : ctx.hariIni);
      var kas = S.Akun.kasDari(r.sumber_dana), akun = AKUN_JENIS[r.jenis], v = Math.abs(selisih);
      var ur = 'Koreksi ' + r.no_kwitansi + ' (' + D_JENIS(r) + '): ' + F.rapikan(p.alasan, 120);
      var b = J.posting(ctx, { kelompok: 'koreksi', tanggal: tgl, uraian: ur, pihak: a.nama + ' (' + a.no_anggota + ')', ref_modul: 'simpanan', ref_id: r.no_kwitansi, koreksi_dari: r.bukti_id, alasan: p.alasan, anggota_id: a.id,
        baris: selisih > 0 ? [{ kode_akun: kas, debit: v }, { kode_akun: akun, kredit: v }] : [{ kode_akun: akun, debit: v }, { kode_akun: kas, kredit: v }], tanpaAudit: true });
      ctx.db.insert('Simpanan', [S.cap(ctx, { id: S.id(ctx, 'P'), tanggal: tgl, anggota_id: a.id, jenis: r.jenis, tipe: selisih > 0 ? 'koreksi_tambah' : 'koreksi_kurang', sumber_dana: r.sumber_dana, jumlah: v, periode_wajib: r.periode_wajib, keterangan: ur, no_kwitansi: r.no_kwitansi, bukti_id: b.id, status: 'aktif', koreksi_dari: r.id, request_id: p.request_id || '' }, true)]);
      Sp.hitungUlangSaldo(ctx, [a.id]);
      S.audit(ctx, 'koreksi_simpanan', 'Simpanan', r.id, { kwitansi: r.no_kwitansi, sebelum: efektif, sesudah: baru, bukti_koreksi: b.no_bukti, alasan: p.alasan });
      return { no_bukti: b.no_bukti, selisih: selisih };
    }
  });
  function D_JENIS(r) { return { pokok: 'pokok', wajib: 'wajib ' + F.periodeLabel(r.periode_wajib), sukarela: 'sukarela' }[r.jenis]; }

  /* ---------- mode CRUD penuh: ubah / hapus baris simpanan, bukti induk disusun ulang ---------- */
  function susunUlangInduk(ctx, buktiId) {
    var b = ctx.db.get('Bukti', buktiId); if (!b) return;
    var rows = ctx.db.all('Simpanan').filter(function (r) { return r.bukti_id === buktiId && r.status === 'aktif'; });
    var kas = S.Akun.kasDari(b.sumber_dana === 'bank' ? 'bank' : 'kas');
    if (!rows.length) { J.gantiBaris(ctx, b, [], { status: 'dihapus', total: b.total }); J.statusDokumen(ctx, 'bukti', b.id, 'dibatalkan'); return; }
    J.gantiBaris(ctx, b, Sp.barisBukti(rows, kas, b.uraian), {});
  }
  S.daftar('simpanan.ubah', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'crud', 'Mode "Nonaktifkan + Koreksi" aktif: gunakan Koreksi.');
      var r = ctx.db.get('Simpanan', p.id); S.wajib(r && r.status === 'aktif' && (r.tipe === 'setor' || r.tipe === 'tarik'), 'Baris tidak dapat diubah.');
      S.Periode.cekTerbuka(ctx, r.tanggal);
      var jml = F.bulat(p.jumlah); S.wajib(jml > 0, 'Jumlah harus lebih dari nol.', 'jumlah');
      if (r.jenis === 'wajib') S.wajib(jml === Number(r.jumlah), 'Nominal wajib per bulan tetap. Hapus baris bila salah bulan.', 'jumlah');
      var sebelum = { jumlah: r.jumlah, keterangan: r.keterangan };
      ctx.db.update('Simpanan', r.id, S.cap(ctx, { jumlah: jml, keterangan: F.rapikan(p.keterangan, 200) || r.keterangan }));
      ctx._spa = null;
      var s = ringkasAnggota(ctx, r.anggota_id); if (s[r.jenis] < 0) throw galat('VALIDATION', 'Perubahan membuat saldo ' + r.jenis + ' negatif.');
      susunUlangInduk(ctx, r.bukti_id);
      var kw = ctx.db.all('Dokumen').filter(function (d) { return d.ref_modul === 'simpanan' && d.ref_id === r.no_kwitansi; })[0];
      if (kw) { var tot = ctx.db.all('Simpanan').filter(function (x) { return x.no_kwitansi === r.no_kwitansi && x.status === 'aktif'; }).reduce(function (a, x) { return a + Number(x.jumlah); }, 0); ctx.db.update('Dokumen', kw.id, { nominal: tot }); }
      Sp.hitungUlangSaldo(ctx, [r.anggota_id]);
      S.audit(ctx, 'ubah', 'Simpanan', r.id, { sebelum: sebelum, sesudah: { jumlah: jml } });
      return { ok: true };
    }
  });
  S.daftar('simpanan.hapus', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'crud', 'Mode "Nonaktifkan + Koreksi" aktif: gunakan Koreksi atau Nonaktifkan bukti.');
      var r = ctx.db.get('Simpanan', p.id); S.wajib(r && r.status === 'aktif' && r.tipe !== 'saldo_awal', 'Baris tidak dapat dihapus.');
      S.Periode.cekTerbuka(ctx, r.tanggal); S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan penghapusan.', 'alasan');
      ctx.db.update('Simpanan', r.id, S.cap(ctx, { status: 'dihapus' })); ctx._spa = null;
      var s = ringkasAnggota(ctx, r.anggota_id); if (s.sukarela < 0) throw galat('VALIDATION', 'Penghapusan membuat saldo sukarela negatif.');
      susunUlangInduk(ctx, r.bukti_id);
      if (!ctx.db.all('Simpanan').some(function (x) { return x.no_kwitansi === r.no_kwitansi && x.status === 'aktif'; })) J.statusDokumen(ctx, 'simpanan', r.no_kwitansi, 'dibatalkan');
      Sp.hitungUlangSaldo(ctx, [r.anggota_id]);
      S.audit(ctx, 'hapus', 'Simpanan', r.id, { sebelum: { kwitansi: r.no_kwitansi, jenis: r.jenis, jumlah: r.jumlah }, alasan: p.alasan });
      return { ok: true };
    }
  });

  /* ---------- daftar per jenis (FR-4.1): footer total/saldo otomatis ---------- */
  S.daftar('simpanan.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var jenis = JENIS.indexOf(p.jenis) >= 0 ? p.jenis : 'wajib', q = F.rapikan(p.q).toLowerCase(), bulan = p.bulan || '', hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25;
      var ang = {}; ctx.db.all('Anggota').forEach(function (a) { ang[a.id] = a; });
      var bukti = {}; ctx.db.all('Bukti').forEach(function (b) { bukti[b.id] = b; });
      var rows = ctx.db.all('Simpanan').filter(function (r) {
        if (r.jenis !== jenis || r.tipe === 'saldo_awal') return false;
        if (bulan && F.periode(r.tanggal) !== bulan) return false;
        if (!p.semuaStatus && r.status === 'dihapus') return false;
        var a = ang[r.anggota_id] || {};
        return !q || (a.nama + ' ' + a.no_anggota + ' ' + r.no_kwitansi).toLowerCase().indexOf(q) >= 0;
      }).sort(function (a, b) { return a.tanggal === b.tanggal ? (a.dibuat_pada < b.dibuat_pada ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); });
      var tSetor = 0, tTarik = 0;
      rows.forEach(function (r) { if (r.status !== 'aktif') return; var v = Sp.nilai(r); if (v > 0) tSetor += v; else tTarik -= v; });
      var saldo = 0, info = { anggota_aktif: 0 }, per_ang = Sp.perAnggota(ctx);
      ctx.db.all('SaldoAnggota').forEach(function (s) { saldo += Number(s[jenis]) || 0; });
      if (jenis === 'wajib' || jenis === 'pokok') {
        var due = 0, lunas = 0, penunggak = 0, pLunas = 0, pKurang = 0;
        ctx.db.all('Anggota').forEach(function (a) {
          if (a.status !== 'aktif') return; info.anggota_aktif++;
          var s = Sp.ringkas(per_ang[a.id]);
          if (jenis === 'wajib') { var st = Sp.statusWajib(ctx, a, s); due += st.wajib_bulan; lunas += st.lunas_bulan; if (st.tunggakan.length) penunggak++; }
          else { if (s.pokok >= Sp.targetPokok(ctx, a)) pLunas++; else pKurang++; }
        });
        if (jenis === 'wajib') { info.kepatuhan = due ? Math.round(lunas / due * 1000) / 10 : null; info.penunggak = penunggak; }
        else { info.lunas = pLunas; info.kurang = pKurang; }
      }
      var baris = rows.slice((hal - 1) * per, hal * per).map(function (r) {
        var a = ang[r.anggota_id] || {}, b = bukti[r.bukti_id] || {};
        return { id: r.id, tanggal: r.tanggal, no_kwitansi: r.no_kwitansi, anggota_id: r.anggota_id, nama: a.nama, no_anggota: a.no_anggota, tipe: r.tipe, jumlah: Number(r.jumlah), nilai: Sp.nilai(r), periode_wajib: r.periode_wajib, sumber_dana: r.sumber_dana, keterangan: r.keterangan, status: r.status, no_bukti: b.no_bukti, bukti_id: r.bukti_id, bukti_status: b.status };
      });
      return { jenis: jenis, baris: baris, total: rows.length, hal: hal, per: per, footer: { setor: tSetor, tarik: tTarik, saldo: saldo }, info: info, mode: S.setelan(ctx, 'mode').koreksi, nominal: S.setelan(ctx, 'simpanan') };
    }
  });
  S.daftar('simpanan.tunggakan', {
    roles: ['bendahara'], fn: function (ctx) {
      var per = Sp.perAnggota(ctx), W = Number(S.setelan(ctx, 'simpanan').wajib) || 0;
      return ctx.db.all('Anggota').filter(function (a) { return a.status === 'aktif'; }).map(function (a) {
        var st = Sp.statusWajib(ctx, a, Sp.ringkas(per[a.id]));
        return { anggota_id: a.id, nama: a.nama, no_anggota: a.no_anggota, no_hp: a.no_hp, bulan: st.tunggakan.length, dari: st.tunggakan[0] || '', nominal: st.tunggakan.length * W, sampai: st.sampai };
      }).filter(function (x) { return x.bulan > 0; }).sort(function (a, b) { return b.bulan - a.bulan || (a.nama < b.nama ? -1 : 1); });
    }
  });
  /* status simpanan satu anggota untuk formulir setor (sisa pokok, bulan wajib berikutnya, saldo sukarela) */
  S.daftar('simpanan.statusAnggota', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.anggota_id); S.wajib(a, 'Anggota tidak ditemukan.');
      var s = ringkasAnggota(ctx, a.id), st = Sp.statusWajib(ctx, a, s), target = Sp.targetPokok(ctx, a);
      return { anggota_id: a.id, nama: a.nama, no_anggota: a.no_anggota, status: a.status, pokok: s.pokok, pokok_target: target, pokok_sisa: Math.max(0, target - s.pokok), wajib: s.wajib, sukarela: s.sukarela,
        wajib_berikut: st.berikut, wajib_sampai: st.sampai, tunggakan: st.tunggakan, nominal_wajib: Number(S.setelan(ctx, 'simpanan').wajib) || 0 };
    }
  });

  /* ---------- saldo awal per anggota (FR-2.2) ---------- */
  S.daftar('saldoAwal.simpanAnggota', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var tb = S.setelan(ctx, 'tahun_buku'); S.wajib(tb.tanggal_mulai, 'Atur tanggal mulai pembukuan terlebih dahulu.');
      var W = Number(S.setelan(ctx, 'simpanan').wajib) || 0, ubah = [], lama = {};
      ctx.db.all('Simpanan').forEach(function (r) { if (r.tipe === 'saldo_awal' && r.status === 'aktif') (lama[r.anggota_id] = lama[r.anggota_id] || []).push(r); });
      (p.baris || []).forEach(function (b) {
        var a = ctx.db.get('Anggota', b.anggota_id); if (!a) return;
        var v = { pokok: F.bulat(b.pokok), wajib: F.bulat(b.wajib), sukarela: F.bulat(b.sukarela) }, sampai = /^\d{4}-\d{2}$/.test(b.wajib_sampai || '') ? b.wajib_sampai : '';
        if (v.pokok < 0 || v.wajib < 0 || v.sukarela < 0) throw galat('VALIDATION', a.nama + ': nominal tidak boleh negatif.');
        if (v.wajib && !sampai && W) sampai = F.tambahBulan(F.periode(a.tanggal_masuk), Math.round(v.wajib / W) - 1);
        var cur = lama[a.id] || [], sama = JENIS.every(function (j) { return cur.filter(function (r) { return r.jenis === j; }).reduce(function (s, r) { return s + Number(r.jumlah); }, 0) === v[j]; }) && (cur.filter(function (r) { return r.jenis === 'wajib'; })[0] || {}).periode_wajib === (v.wajib ? sampai : undefined);
        if (sama) return;
        cur.forEach(function (r) { ctx.db.update('Simpanan', r.id, S.cap(ctx, { status: 'diganti' })); });
        var rows = [];
        JENIS.forEach(function (j) { if (v[j]) rows.push(S.cap(ctx, { id: S.id(ctx, 'P'), tanggal: tb.tanggal_mulai, anggota_id: a.id, jenis: j, tipe: 'saldo_awal', sumber_dana: '', jumlah: v[j], periode_wajib: j === 'wajib' ? sampai : '', keterangan: 'Saldo awal', no_kwitansi: '', bukti_id: '', status: 'aktif', koreksi_dari: '', request_id: '' }, true)); });
        if (rows.length) ctx.db.insert('Simpanan', rows);
        ubah.push(a.id);
        S.audit(ctx, 'saldo_awal_anggota', 'Simpanan', a.id, { sebelum: cur.map(function (r) { return [r.jenis, r.jumlah, r.periode_wajib]; }), sesudah: v, wajib_sampai: sampai });
      });
      Sp.hitungUlangSaldo(ctx, ubah);
      return { diperbarui: ubah.length };
    }
  });
}]);
