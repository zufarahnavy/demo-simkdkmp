/* =====================================================================
 * SIM KDKMP — logika-shupajak.js  (PRD 5.11, 5.12, FR-11.x, FR-12.x, FR-13.4;
 * LKP K.64SPK14.053.2 Laporan Pajak & K.64SPK14.054.1 Membagi SHU)
 * Pajak: peredaran bruto dari akun bertanda objek peredaran, kategori
 * otomatis (PPh final selama masa final & omzet ≤ batas, lainnya tarif umum;
 * dapat ditimpa dengan alasan), PPh final per bulan + batas setor/lapor +
 * catatan setoran (NTPN), ilustrasi tarif umum dengan koreksi fiskal,
 * kalender pengingat. Bunga Simpanan Sukarela (opsional, nonaktif awal):
 * perhitungan per anggota, BM bunga terutang, bukti potong tiap bulan walau
 * pajak nol, pembayaran. SHU: dasar setelah/sebelum pajak, alokasi pos,
 * jasa modal & jasa usaha per anggota dengan pembulatan rupiah (selisih ke
 * bagian terbesar, A-2), snapshot Usulan → Ditetapkan RAT dengan riwayat.
 * Jurnal pembagian SHU dan pembayaran PPh koperasi tidak otomatis (O2).
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([79, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, A = S.Akun, B = S.Buku, galat = S.galat;
  var KODE = { BEBAN_BUNGA: '6400', UTANG_BUNGA: '2120', SUKARELA: '2110', UTANG_PAJAK: '2130' };

  function dd(n) { n = Number(n) || 1; return (n < 10 ? '0' : '') + n; }
  function akhirBulan(per) { return F.tambahHari(F.tambahBulan(per, 1) + '-01', -1); }
  function tahunPilihan(ctx) {
    var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai, kini = S.Periode.tahunBuku(ctx, ctx.hariIni), out = [];
    for (var t = kini; t >= (mulai ? S.Periode.tahunBuku(ctx, mulai) : kini); t--) { var row = ctx.db.get('Periode', String(t)); out.push({ tahun: t, status: row ? row.status : 'terbuka' }); }
    return out;
  }
  function tahunDari(ctx, p) { var t = Number(p.tahun); return t >= 2000 && t <= 2100 ? t : S.Periode.tahunBuku(ctx, ctx.hariIni); }
  function batalkanBukti(ctx, buktiId, alasan) {
    var b = ctx.db.get('Bukti', buktiId); if (!b || b.status !== 'posted') return '';
    if (S.setelan(ctx, 'mode').koreksi === 'crud') { J.hapus(ctx, b.id, alasan); return 'dihapus'; }
    J.nonaktifkan(ctx, b.id, alasan); return 'dibatalkan';
  }

  /* ======================= PAJAK ======================= */
  var Pj = S.Pajak = {
    peredaran: function (ctx, tahun) {
      var rg = S.Periode.rentang(ctx, tahun), bukti = B.petaBukti(ctx), m = {}, akun = {}, total = 0;
      J.barisAktif(ctx).forEach(function (x) {
        if (x.tanggal < rg.mulai || x.tanggal > rg.selesai) return;
        var a = A.get(ctx, x.kode_akun); if (!a || Number(a.objek_peredaran) !== 1) return;
        var b = bukti[x.bukti_id] || {}; if (b.kelompok === 'saldo_awal' || b.kelompok === 'penutup') return;
        var v = (Number(x.kredit) || 0) - (Number(x.debit) || 0), per = F.periode(x.tanggal);
        m[per] = (m[per] || 0) + v; akun[a.kode] = (akun[a.kode] || 0) + v; total += v;
      });
      var bulan = [], p0 = F.periode(rg.mulai);
      for (var i = 0; i < 12; i++) { var per = F.tambahBulan(p0, i); bulan.push({ periode: per, bruto: m[per] || 0 }); }
      return { bulan: bulan, total: total, per_akun: Object.keys(akun).sort().map(function (k) { return { kode: k, nama: A.nama(ctx, k), nilai: akun[k] }; }) };
    },
    kategori: function (ctx, tahun, bruto) {
      var set = S.setelan(ctx, 'pajak'), terdaftar = Number(S.setelan(ctx, 'profil').tahun_terdaftar_pajak) || 0, masa = Number(set.masa_final) || 0, batas = Number(set.batas_omzet) || 0;
      var ov = (set.kategori || {})[String(tahun)], auto, alasan;
      if (!terdaftar) { auto = 'final'; alasan = 'Tahun terdaftar sebagai wajib pajak belum diisi (Pengaturan → Profil Koperasi); sementara dianggap koperasi baru.'; }
      else if (tahun - terdaftar + 1 > masa) { auto = 'umum'; alasan = 'Masa PPh final ' + masa + ' tahun pajak sejak terdaftar ' + terdaftar + ' sudah habis (berlaku s.d. ' + (terdaftar + masa - 1) + ').'; }
      else if (batas && bruto > batas) { auto = 'umum'; alasan = 'Peredaran bruto setahun ' + F.rupiah(bruto) + ' melebihi batas ' + F.rupiah(batas) + '.'; }
      else { auto = 'final'; alasan = 'Tahun pajak ke-' + Math.max(1, tahun - terdaftar + 1) + ' dari ' + masa + ' sejak terdaftar ' + terdaftar + ' dan peredaran bruto tidak melebihi ' + F.rupiah(batas) + ' setahun.'; }
      return { kategori: ov && ov.kategori ? ov.kategori : auto, otomatis: auto, alasan: alasan, timpa: ov && ov.kategori ? ov : null, terdaftar: terdaftar || null, tahun_ke: terdaftar ? tahun - terdaftar + 1 : null };
    },
    koreksi: function (ctx, tahun, ag) {
      var k = (S.setelan(ctx, 'pajak').koreksi || {})[String(tahun)] || {}, rows = [];
      (k.akun || []).forEach(function (kode) { var a = A.get(ctx, kode), o = ag[kode]; if (!a || !o) return; var v = o.ud + o.pd - o.uk - o.pk; if (v) rows.push({ sumber: 'akun', kode: kode, uraian: a.nama + ' (tidak boleh dikurangkan)', jenis: 'positif', jumlah: v }); });
      (k.manual || []).forEach(function (m) { if (Number(m.jumlah) > 0) rows.push({ sumber: 'manual', uraian: m.uraian, jenis: m.jenis === 'negatif' ? 'negatif' : 'positif', jumlah: Number(m.jumlah) }); });
      var pos = 0, neg = 0; rows.forEach(function (r) { if (r.jenis === 'negatif') neg += r.jumlah; else pos += r.jumlah; });
      return { baris: rows, positif: pos, negatif: neg, akun: k.akun || [], manual: k.manual || [] };
    },
    catatan: function (ctx, jenis) { var m = {}; ctx.db.all('Pajak').forEach(function (r) { if (r.jenis === jenis && r.status !== 'dihapus') m[r.periode] = r; }); return m; },
    hitung: function (ctx, tahun) {
      var set = S.setelan(ctx, 'pajak'), rg = S.Periode.rentang(ctx, tahun), per = Pj.peredaran(ctx, tahun), kat = Pj.kategori(ctx, tahun, per.total);
      var ag = B.agregat(ctx, rg.mulai, rg.selesai), phu = S.Laporan.phu(ctx, ag), tf = Number(set.tarif_final) || 0, hari = ctx.hariIni, kini = F.periode(hari), cat = Pj.catatan(ctx, 'pph_final');
      var bulan = per.bulan.map(function (b) {
        var pph = b.bruto > 0 ? Math.round(b.bruto * tf / 100) : 0, ber = F.tambahBulan(b.periode, 1), setor = ber + '-' + dd(set.tgl_setor), lapor = ber + '-' + dd(set.tgl_lapor), c = cat[b.periode];
        var st = kat.kategori !== 'final' ? 'tidak_berlaku' : c && c.tanggal_setor ? 'disetor' : b.periode >= kini ? 'berjalan' : !pph ? 'nihil' : hari > setor ? 'terlambat' : 'belum';
        return { periode: b.periode, bruto: b.bruto, pph: kat.kategori === 'final' ? pph : 0, batas_setor: setor, batas_lapor: lapor, status: st, tanggal_setor: c ? c.tanggal_setor : '', ntpn: c ? c.ntpn : '', tanggal_lapor: c ? c.tanggal_lapor : '', keterangan: c ? c.keterangan : '' };
      });
      var pphFinal = bulan.reduce(function (s, b) { return s + b.pph; }, 0), kor = Pj.koreksi(ctx, tahun, ag);
      var lkp = phu.shu + kor.positif - kor.negatif, efektif = Math.round((Number(set.tarif_umum) || 0) * (1 - (Number(set.diskon_umum) || 0) / 100) * 100) / 100;
      var pphUmum = lkp > 0 ? Math.round(lkp * efektif / 100) : 0, pajak = kat.kategori === 'final' ? pphFinal : pphUmum;
      var spt = Pj.catatan(ctx, 'spt')[String(tahun)], sptBatas = (tahun + 1) + '-' + (set.spt_tahunan || '04-30');
      var beban = S.Laporan ? ctx.db.all('COA').filter(function (a) { return a.kategori === 'beban' && ag[a.kode] && (ag[a.kode].ud || ag[a.kode].pd); }).map(function (a) { var o = ag[a.kode]; return { kode: a.kode, nama: a.nama, nilai: o.ud + o.pd - o.uk - o.pk, tidak_boleh: kor.akun.indexOf(a.kode) >= 0 }; }) : [];
      return { tahun: tahun, dari: rg.mulai, sampai: rg.selesai, kategori: kat, peredaran: per, bulan: bulan, pph_final: pphFinal, tarif_final: tf,
        phu: { bruto: phu.bruto, hpp: phu.hpp, beban: phu.beban, shu: phu.shu, peredaran_bruto: phu.peredaran_bruto }, koreksi: kor, laba_kena_pajak: lkp, tarif_umum: Number(set.tarif_umum), diskon_umum: Number(set.diskon_umum), tarif_efektif: efektif, pph_umum: pphUmum,
        pajak_tahun: pajak, shu_setelah_pajak: phu.shu - pajak, beban: beban,
        spt: { batas: sptBatas, tanggal_lapor: spt ? spt.tanggal_lapor : '', keterangan: spt ? spt.keterangan : '', kurang_bayar: spt ? Number(spt.jumlah) || 0 : 0, status: spt && spt.tanggal_lapor ? 'dilapor' : hari > sptBatas ? 'terlambat' : 'belum' } };
    },
    /* pengingat 30 hari ke depan + yang terlambat (A-16: tampil di Dashboard, tanpa email) */
    kalender: function (ctx) {
      var hari = ctx.hariIni, batas = F.tambahHari(hari, 30), out = [], th = S.Periode.tahunBuku(ctx, hari);
      [th - 1, th].forEach(function (t) {
        var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai; if (!mulai || t < S.Periode.tahunBuku(ctx, mulai)) return;
        var h = Pj.hitung(ctx, t);
        h.bulan.forEach(function (b) {
          if (!b.pph || b.status === 'disetor' || b.status === 'tidak_berlaku' || b.periode >= F.periode(hari)) return;
          if (b.batas_setor <= batas) out.push({ tanggal: b.batas_setor, judul: 'Setor PPh final ' + F.periodeLabel(b.periode, true) + ' ' + F.rupiah(b.pph), sub: 'Batas setor ' + F.tanggal(b.batas_setor, 'panjang') + ', lapor ' + F.tanggal(b.batas_lapor, 'panjang') + '.', terlambat: hari > b.batas_setor });
        });
        if (t < th && h.spt.status !== 'dilapor' && h.spt.batas <= batas) out.push({ tanggal: h.spt.batas, judul: 'SPT Tahunan Badan ' + t, sub: 'Batas lapor ' + F.tanggal(h.spt.batas, 'panjang') + ' beserta laporan keuangan.', terlambat: hari > h.spt.batas });
      });
      return out.sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    }
  };

  S.daftar('pajak.data', {
    roles: ['bendahara', 'pengurus'], modul: 'laporan', fn: function (ctx, p) {
      var tahun = tahunDari(ctx, p), h = Pj.hitung(ctx, tahun), prof = S.setelan(ctx, 'profil');
      h.tahun_pilihan = tahunPilihan(ctx); h.setelan = S.setelan(ctx, 'pajak'); h.profil = { npwp: prof.npwp, tahun_terdaftar_pajak: prof.tahun_terdaftar_pajak, nama: prof.nama };
      h.bunga = Bg.ringkasTahun(ctx, tahun); h.kalender = Pj.kalender(ctx);
      return h;
    }
  });
  S.daftar('pajak.setor', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var per = String(p.periode || ''); S.wajib(/^\d{4}-\d{2}$/.test(per), 'Masa pajak tidak valid.');
      var ada = Pj.catatan(ctx, 'pph_final')[per];
      if (p.hapus) { S.wajib(ada, 'Catatan setoran tidak ditemukan.'); ctx.db.update('Pajak', ada.id, S.cap(ctx, { status: 'dihapus' })); S.audit(ctx, 'hapus', 'Pajak', ada.id, { masa: per }); return { periode: per }; }
      S.wajib(F.isTanggal(p.tanggal_setor), 'Isi tanggal setor.', 'tanggal_setor');
      if (p.tanggal_lapor) S.wajib(F.isTanggal(p.tanggal_lapor), 'Tanggal lapor tidak valid.', 'tanggal_lapor');
      var h = Pj.hitung(ctx, S.Periode.tahunBuku(ctx, per + '-01')), b = h.bulan.filter(function (x) { return x.periode === per; })[0] || { bruto: 0, pph: 0 };
      var row = { jenis: 'pph_final', periode: per, dasar: b.bruto, tarif: h.tarif_final, jumlah: F.bulat(p.jumlah) || b.pph, no_bukti_potong: '', anggota_id: '', keterangan: F.rapikan(p.keterangan, 200), status: 'disetor',
        tanggal_setor: p.tanggal_setor, ntpn: F.rapikan(p.ntpn, 40), tanggal_lapor: p.tanggal_lapor || p.tanggal_setor, bukti_id: '' };
      if (ada) ctx.db.update('Pajak', ada.id, S.cap(ctx, row)); else ctx.db.insert('Pajak', [S.cap(ctx, Object.assign({ id: S.id(ctx, 'TX') }, row), true)]);
      S.audit(ctx, 'setor_pajak', 'Pajak', per, { masa: per, jumlah: row.jumlah, ntpn: row.ntpn });
      return { periode: per };
    }
  });
  S.daftar('pajak.spt', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var t = String(tahunDari(ctx, p)), ada = Pj.catatan(ctx, 'spt')[t];
      S.wajib(F.isTanggal(p.tanggal_lapor), 'Isi tanggal lapor SPT.', 'tanggal_lapor');
      var row = { jenis: 'spt', periode: t, dasar: 0, tarif: 0, jumlah: F.bulat(p.kurang_bayar), no_bukti_potong: F.rapikan(p.nomor, 60), anggota_id: '', keterangan: F.rapikan(p.keterangan, 200), status: 'dilapor', tanggal_setor: '', ntpn: '', tanggal_lapor: p.tanggal_lapor, bukti_id: '' };
      if (ada) ctx.db.update('Pajak', ada.id, S.cap(ctx, row)); else ctx.db.insert('Pajak', [S.cap(ctx, Object.assign({ id: S.id(ctx, 'TX') }, row), true)]);
      S.audit(ctx, 'lapor_spt', 'Pajak', t, row);
      return { tahun: t };
    }
  });
  S.daftar('pajak.kategori', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var t = String(tahunDari(ctx, p)), set = S.setelan(ctx, 'pajak'), kat = Object.assign({}, set.kategori || {}), lama = kat[t] || null;
      if (!p.kategori) delete kat[t];
      else {
        S.wajib(p.kategori === 'final' || p.kategori === 'umum', 'Kategori tidak dikenal.');
        S.wajib(F.rapikan(p.alasan).length >= 10, 'Tuliskan alasan penimpaan kategori (minimal 10 huruf).', 'alasan');
        kat[t] = { kategori: p.kategori, alasan: F.rapikan(p.alasan, 240), oleh: ctx.user.nama || ctx.user.id, pada: ctx.waktu };
      }
      S.simpanSetelan(ctx, 'pajak', Object.assign({}, set, { kategori: kat }));
      S.audit(ctx, 'kategori_pajak', 'Pengaturan', 'pajak', { tahun: t, sebelum: lama, sesudah: kat[t] || 'otomatis' });
      return { tahun: t };
    }
  });
  S.daftar('pajak.koreksi', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var t = String(tahunDari(ctx, p)), set = S.setelan(ctx, 'pajak'), kor = Object.assign({}, set.koreksi || {});
      var akun = (p.akun || []).filter(function (k) { var a = A.get(ctx, k); return a && a.kategori === 'beban'; }).slice(0, 30);
      var manual = (p.manual || []).slice(0, 20).map(function (m) { return { uraian: F.rapikan(m.uraian, 120), jenis: m.jenis === 'negatif' ? 'negatif' : 'positif', jumlah: F.bulat(m.jumlah) }; }).filter(function (m) { return m.uraian && m.jumlah > 0; });
      kor[t] = { akun: akun, manual: manual };
      S.simpanSetelan(ctx, 'pajak', Object.assign({}, set, { koreksi: kor }));
      S.audit(ctx, 'koreksi_fiskal', 'Pengaturan', 'pajak', { tahun: t, akun: akun, manual: manual });
      return { tahun: t };
    }
  });

  /* ======================= BUNGA SIMPANAN SUKARELA (FR-13.4, FR-12.5) ======================= */
  var Bg = S.Bunga = {
    hitung: function (ctx, per) {
      var set = S.setelan(ctx, 'usaha'), pj = S.setelan(ctx, 'pajak'), tarif = Number(set.bunga_tarif) || 0, basis = set.bunga_basis === 'akhir' ? 'akhir' : 'terendah';
      var awal = per + '-01', akhir = akhirBulan(per), batas = Number(pj.batas_bunga) || 0, tp = Number(pj.tarif_bunga) || 0, per_a = {};
      ctx.db.all('Simpanan').forEach(function (r) { if (r.jenis === 'sukarela' && r.status === 'aktif' && r.tanggal <= akhir) (per_a[r.anggota_id] = per_a[r.anggota_id] || []).push(r); });
      var ada = {}; ctx.db.all('Pajak').forEach(function (r) { if (r.jenis === 'bunga' && r.periode === per && r.status !== 'dibatalkan' && r.status !== 'dihapus') ada[r.anggota_id] = r; });
      var baris = [];
      Object.keys(per_a).forEach(function (id) {
        var rows = per_a[id].sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0; }), saldo = 0, min = null, hari = {};
        rows.forEach(function (r) { if (r.tanggal < awal) saldo += S.Simpanan.nilai(r); else hari[r.tanggal] = (hari[r.tanggal] || 0) + S.Simpanan.nilai(r); });
        min = saldo; Object.keys(hari).sort().forEach(function (t) { saldo += hari[t]; if (saldo < min) min = saldo; });
        var dasar = Math.max(0, basis === 'akhir' ? saldo : min), bunga = Math.round(dasar * tarif / 100 / 12), x = ada[id];
        if (!bunga && !x) return;
        var a = ctx.db.get('Anggota', id) || {}, pajak = x ? Number(x.jumlah) : (bunga > batas ? Math.round(bunga * tp / 100) : 0);
        baris.push({ anggota_id: id, nama: a.nama || '?', no_anggota: a.no_anggota || '', saldo_dasar: dasar, bunga: x ? Number(x.dasar) : bunga, tarif_pajak: x ? Number(x.tarif) : (bunga > batas ? tp : 0), pajak: pajak,
          bersih: (x ? Number(x.dasar) : bunga) - pajak, id: x ? x.id : '', no_bukti_potong: x ? x.no_bukti_potong : '', status: x ? x.status : 'belum' });
      });
      baris.sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
      var tb = 0, tp2 = 0; baris.forEach(function (r) { tb += r.bunga; tp2 += r.pajak; });
      var diproses = baris.some(function (r) { return r.id; }), terutang = baris.some(function (r) { return r.status === 'terutang'; });
      return { periode: per, aktif: !!set.bunga_aktif, tarif: tarif, basis: basis, batas: batas, tarif_pajak: tp, baris: baris, total_bunga: tb, total_pajak: tp2, total_bersih: tb - tp2, diproses: diproses, terutang: terutang, selesai_bulan: akhir < ctx.hariIni, akhir: akhir };
    },
    ringkasTahun: function (ctx, tahun) {
      var rg = S.Periode.rentang(ctx, tahun), m = {};
      ctx.db.all('Pajak').forEach(function (r) { if (r.jenis !== 'bunga' || r.status === 'dibatalkan' || r.status === 'dihapus') return; var t = r.periode + '-01'; if (t < rg.mulai || t > rg.selesai) return; var o = m[r.periode] || (m[r.periode] = { periode: r.periode, n: 0, bunga: 0, pajak: 0, terutang: 0 }); o.n++; o.bunga += Number(r.dasar) || 0; o.pajak += Number(r.jumlah) || 0; if (r.status === 'terutang') o.terutang++; });
      return { aktif: !!S.setelan(ctx, 'usaha').bunga_aktif, bulan: Object.keys(m).sort().map(function (k) { return m[k]; }) };
    }
  };
  J.saatBatal.push(function (ctx, b, status) {
    if (b.ref_modul === 'bunga') ctx.db.all('Pajak').forEach(function (r) { if (r.jenis === 'bunga' && r.bukti_id === b.id && r.status !== 'dibatalkan') { ctx.db.update('Pajak', r.id, S.cap(ctx, { status: 'dibatalkan' })); J.statusDokumen(ctx, 'pajak', r.id, 'dibatalkan'); } });
    if (b.ref_modul === 'bunga_bayar') ctx.db.all('Pajak').forEach(function (r) { if (r.jenis === 'bunga' && r.status === 'dibayar' && r.keterangan === 'Dibayar ' + b.no_bukti) ctx.db.update('Pajak', r.id, S.cap(ctx, { status: 'terutang', keterangan: '' })); });
  });
  S.daftar('bunga.data', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var per = /^\d{4}-\d{2}$/.test(p.periode || '') ? p.periode : F.tambahBulan(F.periode(ctx.hariIni), -1);
      return Bg.hitung(ctx, per);
    }
  });
  S.daftar('bunga.proses', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var per = String(p.periode || ''); S.wajib(/^\d{4}-\d{2}$/.test(per), 'Pilih bulan.');
      var h = Bg.hitung(ctx, per); S.wajib(h.aktif, 'Bunga simpanan sukarela belum diaktifkan (Pengaturan → Unit Usaha).');
      S.wajib(h.selesai_bulan, 'Bunga dihitung setelah bulan ' + F.periodeLabel(per, true) + ' berakhir.'); S.wajib(!h.diproses, 'Bunga bulan ini sudah diproses.');
      var rows = h.baris.filter(function (r) { return r.bunga > 0; }); S.wajib(rows.length, 'Tidak ada bunga untuk bulan ini (saldo sukarela nol).');
      var tgl = F.isTanggal(p.tanggal) ? p.tanggal : h.akhir;
      var bukti = J.posting(ctx, { jenis: 'BM', tanggal: tgl, uraian: 'Bunga simpanan sukarela ' + F.periodeLabel(per, true) + ' (' + rows.length + ' anggota)', ref_modul: 'bunga', ref_id: per, persetujuan_lengkap: !!p.persetujuan_lengkap,
        baris: [{ kode_akun: KODE.BEBAN_BUNGA, debit: h.total_bunga }, { kode_akun: KODE.UTANG_BUNGA, kredit: h.total_bunga }] });
      var pj = []; var dk = [];
      rows.forEach(function (r) {
        var id = S.id(ctx, 'TX'), no = S.Nomor.ambil(ctx, 'BP', tgl);
        pj.push(S.cap(ctx, { id: id, jenis: 'bunga', periode: per, dasar: r.bunga, tarif: r.tarif_pajak, jumlah: r.pajak, no_bukti_potong: no, anggota_id: r.anggota_id, keterangan: '', status: 'terutang', tanggal_setor: '', ntpn: '', tanggal_lapor: '', bukti_id: bukti.id }, true));
        dk.push(S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: no, jenis: 'bukti_potong', ref_modul: 'pajak', ref_id: id, anggota_id: r.anggota_id, tanggal: tgl, nominal: r.pajak, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true));
      });
      ctx.db.insert('Pajak', pj); ctx.db.insert('Dokumen', dk);
      S.audit(ctx, 'bunga_sukarela', 'Pajak', per, { anggota: rows.length, bunga: h.total_bunga, pajak: h.total_pajak, bukti: bukti.no_bukti });
      return { no_bukti: bukti.no_bukti, anggota: rows.length, bunga: h.total_bunga, pajak: h.total_pajak };
    }
  });
  S.daftar('bunga.bayar', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var per = String(p.periode || ''), rows = ctx.db.all('Pajak').filter(function (r) { return r.jenis === 'bunga' && r.periode === per && r.status === 'terutang'; });
      S.wajib(rows.length, 'Tidak ada bunga terutang untuk bulan ini.'); S.wajib(p.sumber_dana === 'kas' || p.sumber_dana === 'bank', 'Pilih dibayar dari Kas atau Bank.', 'sumber_dana');
      var bunga = 0, pajak = 0; rows.forEach(function (r) { bunga += Number(r.dasar) || 0; pajak += Number(r.jumlah) || 0; });
      var kas = A.kasDari(p.sumber_dana), s = J.saldo(ctx)[kas] || 0; if (bunga - pajak > s) throw galat('VALIDATION', 'Saldo ' + (p.sumber_dana === 'bank' ? 'Bank' : 'Kas') + ' tidak cukup (' + F.rupiah(s) + ').');
      var baris = [{ kode_akun: KODE.UTANG_BUNGA, debit: bunga }, { kode_akun: kas, kredit: bunga - pajak }];
      if (pajak) baris.push({ kode_akun: A.pastikan(ctx, KODE.UTANG_PAJAK), kredit: pajak, uraian: 'PPh bunga simpanan dipotong ' + F.periodeLabel(per, true) });
      var bukti = J.posting(ctx, { jenis: 'BKK', tanggal: F.isTanggal(p.tanggal) ? p.tanggal : ctx.hariIni, uraian: 'Pembayaran bunga simpanan sukarela ' + F.periodeLabel(per, true) + ' (' + rows.length + ' anggota)', ref_modul: 'bunga_bayar', ref_id: per, persetujuan_lengkap: !!p.persetujuan_lengkap, baris: baris });
      rows.forEach(function (r) { ctx.db.update('Pajak', r.id, S.cap(ctx, { status: 'dibayar', keterangan: 'Dibayar ' + bukti.no_bukti })); });
      return { no_bukti: bukti.no_bukti, bersih: bunga - pajak, pajak: pajak };
    }
  });
  S.daftar('bunga.batal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var per = String(p.periode || ''), rows = ctx.db.all('Pajak').filter(function (r) { return r.jenis === 'bunga' && r.periode === per && r.status !== 'dibatalkan' && r.status !== 'dihapus'; });
      S.wajib(rows.length, 'Tidak ada proses bunga untuk bulan ini.'); S.wajib(!rows.some(function (r) { return r.status === 'dibayar'; }), 'Bunga bulan ini sudah dibayar. Batalkan dulu bukti pembayarannya di Jurnal.');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      return { status: batalkanBukti(ctx, rows[0].bukti_id, 'Pembatalan bunga sukarela ' + F.periodeLabel(per, true) + ': ' + p.alasan) };
    }
  });

  /* ======================= SHU (FR-11.1–11.8) ======================= */
  function alokasi(rows, kunciBasis, total, keluar) {    // pembulatan rupiah; selisih ke bagian terbesar (A-2)
    var T = rows.reduce(function (s, r) { return s + Math.max(0, r[kunciBasis]); }, 0);
    rows.forEach(function (r) { r[keluar] = 0; });
    if (!total || !T) return T > 0 || !total;
    var s = 0, maks = null;
    rows.forEach(function (r) { r[keluar] = Math.round(Math.max(0, r[kunciBasis]) / T * total); s += r[keluar]; if (!maks || r[keluar] > maks[keluar]) maks = r; });
    if (maks) maks[keluar] += total - s;
    return true;
  }
  var Sh = S.SHU = {
    /* SHU dibagi → pos (persen AD/ART); selisih pembulatan ke pos terbesar — dipakai halaman SHU & Beranda */
    bagiPos: function (basis, pos) {
      var out = pos.map(function (x) { return { id: x.id, nama: x.nama, persen: Number(x.persen), peran: x.peran, dibagi: !!x.dibagi, ket: x.ket || '', nilai: Math.round(basis * Number(x.persen) / 100) }; });
      var t = out.reduce(function (s, x) { return s + x.nilai; }, 0);
      if (out.length && t !== basis) { var besar = out.slice().sort(function (a, b) { return b.nilai - a.nilai; })[0]; besar.nilai += basis - t; }
      return out;
    },
    hitung: function (ctx, tahun, o) {
      o = o || {};
      var set = S.setelan(ctx, 'shu'), pos = o.pos || set.pos, dasar = o.dasar || set.dasar, rg = S.Periode.rentang(ctx, tahun), pj = Pj.hitung(ctx, tahun), peringatan = [];
      var sebelum = pj.phu.shu, pajak = pj.pajak_tahun, dibagi = dasar === 'setelah_pajak' ? sebelum - pajak : sebelum, basis = Math.max(0, dibagi);
      if (dibagi <= 0) peringatan.push('SHU yang dibagi ' + F.rupiah(dibagi) + ' — tidak ada SHU untuk dibagikan pada tahun buku ini.');
      var posOut = Sh.bagiPos(basis, pos);
      var mj = set.modal_jenis || ['pokok', 'wajib'], modal = {};
      ctx.db.all('Simpanan').forEach(function (r) { if (r.status !== 'aktif' || r.tanggal > rg.selesai || mj.indexOf(r.jenis) < 0) return; modal[r.anggota_id] = (modal[r.anggota_id] || 0) + S.Simpanan.nilai(r); });
      var belanja = set.usaha_belanja && S.Gerai ? S.Gerai.belanjaAnggota(ctx, rg.mulai, rg.selesai) : {}, jasa = set.usaha_jasa && S.Pinjaman ? S.Pinjaman.jasaAnggota(ctx, rg.mulai, rg.selesai) : {}, peny = o.penyesuaian || {};
      var rows = ctx.db.all('Anggota').filter(function (a) { return a.status === 'aktif' && (!a.tanggal_masuk || a.tanggal_masuk <= rg.selesai); }).map(function (a) {
        var b = belanja[a.id] || 0, j = jasa[a.id] || 0, py = F.bulat(peny[a.id]) || 0;
        return { anggota_id: a.id, nama: a.nama, no_anggota: a.no_anggota, modal: Math.max(0, modal[a.id] || 0), belanja: b, jasa: j, penyesuaian: py, transaksi: Math.max(0, b + j + py) };
      }).sort(function (a, b) { return a.no_anggota < b.no_anggota ? -1 : 1; });
      var pm = posOut.filter(function (x) { return x.peran === 'jasa_modal'; })[0], pu = posOut.filter(function (x) { return x.peran === 'jasa_usaha'; })[0];
      if (!alokasi(rows, 'modal', pm ? pm.nilai : 0, 'jasa_modal')) peringatan.push('Total simpanan dasar jasa modal nol — pos jasa modal belum dapat dibagikan.');
      if (!alokasi(rows, 'transaksi', pu ? pu.nilai : 0, 'jasa_usaha')) peringatan.push('Total transaksi anggota nol — pos jasa usaha belum dapat dibagikan sampai Admin/Rapat Anggota memutuskan (O8).');
      var tot = { modal: 0, belanja: 0, jasa: 0, penyesuaian: 0, transaksi: 0, jasa_modal: 0, jasa_usaha: 0, shu: 0 };
      rows.forEach(function (r) { r.total = r.jasa_modal + r.jasa_usaha; Object.keys(tot).forEach(function (k) { tot[k] += k === 'shu' ? r.total : r[k]; }); });
      /* pendapatan yang tidak tercatat per anggota (lewat Kas/Jurnal Umum) belum ikut dasar jasa usaha */
      var ag = B.agregat(ctx, rg.mulai, rg.selesai), pend = function (k) { var x = ag[k]; return x ? x.uk + x.pk - x.ud - x.pd : 0; };
      if (set.usaha_belanja && pend('4120') > tot.belanja) peringatan.push('Penjualan anggota di akun 4120 (' + F.rupiah(pend('4120')) + ') lebih besar daripada belanja yang tercatat per anggota (' + F.rupiah(tot.belanja) + '). Selisihnya dicatat lewat Kas/Jurnal Umum; isi kolom penyesuaian bila perlu.');
      if (set.usaha_jasa && pend('4110') > tot.jasa) peringatan.push('Pendapatan akun 4110 Partisipasi Jasa Anggota (' + F.rupiah(pend('4110')) + ') lebih besar daripada jasa pinjaman yang tercatat per anggota (' + F.rupiah(tot.jasa) + '). Selisihnya dari transaksi di luar menu Simpan Pinjam (mis. layanan lain); isi kolom penyesuaian bila transaksi itu perlu dihitung per anggota.');
      var periode = ctx.db.get('Periode', String(tahun));
      return { tahun: tahun, dari: rg.mulai, sampai: rg.selesai, status_periode: periode ? periode.status : 'terbuka', kategori_pajak: pj.kategori.kategori, shu_sebelum_pajak: sebelum, pajak: pajak, dasar: dasar, shu_dibagi: dibagi,
        pos: posOut, dibagikan: posOut.filter(function (x) { return x.dibagi; }).reduce(function (s, x) { return s + x.nilai; }, 0), tidak_dibagikan: posOut.filter(function (x) { return !x.dibagi; }).reduce(function (s, x) { return s + x.nilai; }, 0),
        anggota: rows, total: tot, peringatan: peringatan, dasar_modal: mj, dasar_usaha: { belanja: !!set.usaha_belanja, jasa: !!set.usaha_jasa }, penyesuaian: peny };
    },
    snapshot: function (ctx, x) {
      var par = JSON.parse(x.parameter || '{}'), has = JSON.parse(x.hasil || '{}'), ang = {};
      ctx.db.all('Anggota').forEach(function (a) { ang[a.id] = a; });
      var rows = ctx.db.all('SHUAnggota').filter(function (r) { return r.shu_id === x.id; }).map(function (r) { var a = ang[r.anggota_id] || {}; return { anggota_id: r.anggota_id, nama: a.nama || '?', no_anggota: a.no_anggota || '', modal: Number(r.basis_modal), transaksi: Number(r.transaksi), jasa_modal: Number(r.jasa_modal), jasa_usaha: Number(r.jasa_usaha), total: Number(r.total) }; })
        .sort(function (a, b) { return a.no_anggota < b.no_anggota ? -1 : 1; });
      return Object.assign({}, has, { id: x.id, tahun: Number(x.tahun_buku), versi: Number(x.versi), status: x.status, catatan: x.catatan, tanggal_rat: x.tanggal_rat, dibuat_pada: x.dibuat_pada, parameter: par, anggota: rows });
    },
    versi: function (ctx, tahun) {
      return ctx.db.all('SHU').filter(function (x) { return String(x.tahun_buku) === String(tahun); }).sort(function (a, b) { return Number(b.versi) - Number(a.versi); })
        .map(function (x) { var h = JSON.parse(x.hasil || '{}'); return { id: x.id, versi: Number(x.versi), status: x.status, catatan: x.catatan, tanggal_rat: x.tanggal_rat, dibuat_pada: x.dibuat_pada, shu_dibagi: h.shu_dibagi, dibagikan: h.dibagikan }; });
    }
  };
  S.daftar('shu.data', {
    roles: ['bendahara', 'pengurus'], modul: 'laporan', fn: function (ctx, p) {
      var tahun = tahunDari(ctx, p), o = {};
      if (Array.isArray(p.pos)) o.pos = p.pos.map(function (x) { return { id: x.id, nama: F.rapikan(x.nama, 60), persen: Number(x.persen) || 0, peran: x.peran, dibagi: x.peran === 'jasa_modal' || x.peran === 'jasa_usaha', ket: x.ket }; });
      if (p.penyesuaian && typeof p.penyesuaian === 'object') o.penyesuaian = p.penyesuaian;
      var vs = Sh.versi(ctx, tahun);
      if (!o.penyesuaian && vs.length) { var t = ctx.db.get('SHU', vs[0].id); try { o.penyesuaian = JSON.parse(t.parameter || '{}').penyesuaian || {}; } catch (e) { } }
      var h = Sh.hitung(ctx, tahun, o);
      h.versi = vs; h.tahun_pilihan = tahunPilihan(ctx); h.simulasi = !!o.pos;
      return h;
    }
  });
  S.daftar('shu.get', {
    roles: ['bendahara', 'pengurus'], modul: 'laporan', fn: function (ctx, p) { var x = ctx.db.get('SHU', p.id); S.wajib(x, 'Data SHU tidak ditemukan.'); return Sh.snapshot(ctx, x); }
  });
  S.daftar('shu.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var tahun = tahunDari(ctx, p), peny = {};
      Object.keys(p.penyesuaian || {}).forEach(function (k) { var v = F.bulat(p.penyesuaian[k]); if (v && ctx.db.get('Anggota', k)) peny[k] = v; });
      var h = Sh.hitung(ctx, tahun, { penyesuaian: peny }), vs = Sh.versi(ctx, tahun), n = vs.length ? vs[0].versi + 1 : 1, id = S.id(ctx, 'SHU');
      S.wajib(h.shu_dibagi > 0, 'Tidak ada SHU untuk dibagikan (SHU yang dibagi ' + F.rupiah(h.shu_dibagi) + ').');
      vs.forEach(function (v) { if (v.status === 'usulan') ctx.db.update('SHU', v.id, S.cap(ctx, { status: 'diganti' })); });
      var hasil = { shu_sebelum_pajak: h.shu_sebelum_pajak, pajak: h.pajak, kategori_pajak: h.kategori_pajak, dasar: h.dasar, shu_dibagi: h.shu_dibagi, pos: h.pos, dibagikan: h.dibagikan, tidak_dibagikan: h.tidak_dibagikan, total: h.total, dari: h.dari, sampai: h.sampai, peringatan: h.peringatan };
      ctx.db.insert('SHU', [S.cap(ctx, { id: id, tahun_buku: String(tahun), versi: n, parameter: JSON.stringify({ pos: S.setelan(ctx, 'shu').pos, dasar: h.dasar, modal_jenis: h.dasar_modal, dasar_usaha: h.dasar_usaha, penyesuaian: peny }), hasil: JSON.stringify(hasil), status: 'usulan', catatan: F.rapikan(p.catatan, 240), tanggal_rat: '' }, true)]);
      ctx.db.insert('SHUAnggota', h.anggota.filter(function (r) { return r.total || r.modal || r.transaksi; }).map(function (r) { return { id: S.id(ctx, 'SA'), shu_id: id, anggota_id: r.anggota_id, jasa_modal: r.jasa_modal, jasa_usaha: r.jasa_usaha, total: r.total, basis_modal: r.modal, transaksi: r.transaksi, dibuat_oleh: ctx.user.id, dibuat_pada: ctx.waktu, diubah_oleh: ctx.user.id, diubah_pada: ctx.waktu }; }));
      S.audit(ctx, 'shu_usulan', 'SHU', id, { tahun: tahun, versi: n, shu_dibagi: h.shu_dibagi, anggota: h.anggota.length });
      return { id: id, versi: n };
    }
  });
  S.daftar('shu.tetapkan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var x = ctx.db.get('SHU', p.id); S.wajib(x && x.status === 'usulan', 'Hanya usulan terbaru yang dapat ditetapkan.');
      S.wajib(F.isTanggal(p.tanggal_rat), 'Isi tanggal Rapat Anggota.', 'tanggal_rat');
      ctx.db.all('SHU').forEach(function (y) { if (y.tahun_buku === x.tahun_buku && y.status === 'ditetapkan') ctx.db.update('SHU', y.id, S.cap(ctx, { status: 'diganti' })); });
      ctx.db.update('SHU', x.id, S.cap(ctx, { status: 'ditetapkan', tanggal_rat: p.tanggal_rat, catatan: F.rapikan(p.catatan, 240) || x.catatan }));
      S.audit(ctx, 'shu_ditetapkan', 'SHU', x.id, { tahun: x.tahun_buku, versi: x.versi, tanggal_rat: p.tanggal_rat });
      return { id: x.id };
    }
  });
}]);
