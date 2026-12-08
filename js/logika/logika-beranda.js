/* =====================================================================
 * SIM KDKMP — logika-beranda.js  (PRD 5.15, 5.16, 7.5)
 * Dashboard eksekutif, Portal Anggota, boot shell (1 panggilan),
 * konfigurasi publik (tema + logo sebelum login), pencarian global.
 * Semua angka berasal dari ringkasan jurnal/simpanan — tidak ada placeholder.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([80, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, Sp = S.Simpanan, AK = S.AKUN;

  function jumlahKategori(ctx, saldo, kategori, filter) {
    var t = 0;
    Object.keys(saldo).forEach(function (k) {
      var a = S.Akun.get(ctx, k); if (!a || a.kategori !== kategori || (filter && !filter(a))) return;
      t += (kategori === 'aset' && a.saldo_normal === 'K') ? -saldo[k] : saldo[k];   // akun kontra aset mengurangi
    });
    return t;
  }
  function pct(kini, lalu) { if (lalu === null || lalu === undefined || !lalu) return null; return Math.round((kini - lalu) / Math.abs(lalu) * 1000) / 10; }

  /* arus kas per bulan dari bukti: mutasi internal & saldo awal tidak dihitung; koreksi mengurangi arah asalnya */
  function arusKas(ctx) {
    var hasil = {}, bukti = {}, pb = J.perBukti(ctx);
    ctx.db.all('Bukti').forEach(function (b) { bukti[b.id] = b; });
    Object.keys(bukti).forEach(function (id) {
      var b = bukti[id]; if (b.kelompok === 'saldo_awal' || b.status === 'dihapus') return;
      var net = 0; (pb[id] || []).forEach(function (x) { if (Number(x.aktif) === 1 && S.Akun.isKas(ctx, x.kode_akun)) net += (Number(x.debit) || 0) - (Number(x.kredit) || 0); });
      if (!net) return;
      var asal = b.koreksi_dari ? bukti[b.koreksi_dari] : null, arah = asal ? asal.jenis : b.jenis;
      if (arah === 'BM') arah = net > 0 ? 'BKM' : 'BKK';
      var m = hasil[F.periode(b.tanggal)] || (hasil[F.periode(b.tanggal)] = { masuk: 0, keluar: 0 });
      if (arah === 'BKM') m.masuk += net; else m.keluar -= net;
    });
    return hasil;
  }
  S.Beranda = { arusKas: arusKas, jumlahKategori: jumlahKategori };

  S.daftar('dash.data', {
    roles: ['bendahara', 'pengurus'], modul: 'dashboard', fn: function (ctx, p) {
      var ini = F.periode(ctx.hariIni), lalu = F.tambahBulan(ini, -1);
      var s = J.saldo(ctx), sL = J.saldo(ctx, lalu), tb = S.setelan(ctx, 'tahun_buku');
      var tahun = S.Periode.tahunBuku(ctx, ctx.hariIni), rg = S.Periode.rentang(ctx, tahun);
      var sTB = J.saldo(ctx, ini, F.periode(rg.mulai)), sTBL = J.saldo(ctx, lalu, F.periode(rg.mulai));
      var kas = s[AK.KAS] || 0, bank = s[AK.BANK] || 0, kasL = sL[AK.KAS] || 0, bankL = sL[AK.BANK] || 0;
      var laba = function (x) { return jumlahKategori(ctx, x, 'pendapatan') - jumlahKategori(ctx, x, 'beban'); };
      var ekuitas = jumlahKategori(ctx, s, 'ekuitas') + laba(s), ekuitasL = jumlahKategori(ctx, sL, 'ekuitas') + laba(sL);
      var shu = laba(sTB), shuL = F.periode(rg.mulai) <= lalu ? laba(sTBL) : null;
      var aset = jumlahKategori(ctx, s, 'aset'), adaRiwayat = ctx.db.all('SaldoAkun').some(function (r) { return r.periode <= lalu; });
      /* arus kas 6 bulan */
      var ak = arusKas(ctx), bulan = [];
      for (var i = 5; i >= 0; i--) { var pp = F.tambahBulan(ini, -i), v = ak[pp] || { masuk: 0, keluar: 0 }; bulan.push({ periode: pp, label: F.periodeLabel(pp).slice(0, 3), masuk: v.masuk, keluar: v.keluar }); }
      var kini = ak[ini] || { masuk: 0, keluar: 0 }, kLalu = ak[lalu] || { masuk: 0, keluar: 0 };
      /* simpanan & kepatuhan */
      var per = Sp.perAnggota(ctx), due = 0, lunas = 0, penunggak = 0, aktif = 0, pokokAng = 0, wajibAng = 0, sukaAng = 0;
      var anggota = ctx.db.all('Anggota');
      anggota.forEach(function (a) {
        var r = Sp.ringkas(per[a.id]); pokokAng += r.pokok; wajibAng += r.wajib; sukaAng += r.sukarela;
        if (a.status !== 'aktif') return; aktif++;
        var st = Sp.statusWajib(ctx, a, r); due += st.wajib_bulan; lunas += st.lunas_bulan; if (st.tunggakan.length) penunggak++;
      });
      var tumbuh = [];
      for (var j = 5; j >= 0; j--) { var pj = F.tambahBulan(ini, -j), sj = J.saldo(ctx, pj); tumbuh.push({ periode: pj, label: F.periodeLabel(pj).slice(0, 3), pokok: sj[AK.POKOK] || 0, wajib: sj[AK.WAJIB] || 0, sukarela: sj[AK.SUKARELA] || 0 }); }
      /* likuiditas (FR-10.2; batas bawaan LKP) */
      var lk = S.Laporan.likuiditas(ctx, ctx.hariIni), rasio = lk.rekap.utang_lancar > 0 ? { cash: lk.rasio.cash.nilai, current: lk.rasio.current.nilai, quick: lk.rasio.quick.nilai } : null, persediaan = lk.rekap.persediaan;
      var komposisi = [['Kas', kas], ['Bank', bank], ['Piutang neto', (s['1130'] || 0) - (s['1131'] || 0)], ['Persediaan', persediaan], ['Aset tetap', s['1150'] || 0]].filter(function (x) { return x[1] > 0; })
        .map(function (x) { return { label: x[0], nilai: x[1], persen: aset > 0 ? Math.round(x[1] / aset * 1000) / 10 : 0 }; });
      /* transaksi terbaru */
      var bulanF = /^\d{4}-\d{2}$/.test(p.bulan || '') ? p.bulan : '', pb = J.perBukti(ctx), ang = {};
      anggota.forEach(function (a) { ang[a.id] = a; });
      var terbaru = ctx.db.all('Bukti').filter(function (b) { return b.kelompok !== 'saldo_awal' && b.status !== 'dihapus' && (!bulanF || F.periode(b.tanggal) === bulanF); })
        .sort(function (a, b) { return a.tanggal === b.tanggal ? (a.dibuat_pada < b.dibuat_pada ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); }).slice(0, 6).map(function (b) {
          var net = 0; (pb[b.id] || []).forEach(function (x) { if (Number(x.aktif) === 1 && S.Akun.isKas(ctx, x.kode_akun)) net += (Number(x.debit) || 0) - (Number(x.kredit) || 0); });
          var nama = (b.pihak || '').replace(/\s*\(.*\)\s*$/, '') || b.uraian;
          return { id: b.id, no_bukti: b.no_bukti, tanggal: b.tanggal, waktu: b.dibuat_pada, nama: nama, uraian: b.uraian, sumber: b.sumber_dana, jenis: b.jenis, kelompok: b.kelompok, status: b.status, nilai: net, total: Number(b.total) };
        });
      var minggu = F.tambahHari(ctx.hariIni, -7), baru = anggota.slice().sort(function (a, b) { return a.tanggal_masuk < b.tanggal_masuk ? 1 : -1; });
      /* peringatan (hanya di dalam aplikasi; tanpa email/WA) */
      var pr = [], belum = ctx.db.all('Bukti').filter(function (b) { return b.status === 'posted' && Number(b.persetujuan_lengkap) !== 1 && b.kelompok !== 'saldo_awal'; }).length;
      if (!tb.tanggal_mulai) pr.push({ tingkat: 'bahaya', ikon: 'calendar', judul: 'Tanggal mulai pembukuan belum diatur', sub: 'Transaksi belum dapat dicatat.', tautan: '#/saldo-awal' });
      if (belum) pr.push({ tingkat: 'peringatan', ikon: 'clipboard-list', judul: belum + ' bukti belum lengkap persetujuannya', sub: 'Tanda tangan penerima/pembuat atau persetujuan pengurus.', jumlah: belum, tautan: '#/jurnal?belum=1' });
      if (penunggak) pr.push({ tingkat: 'peringatan', ikon: 'clock', judul: penunggak + ' anggota menunggak simpanan wajib', sub: 'Dihitung sejak bulan tanggal masuk.', jumlah: penunggak, tautan: '#/simpanan?jenis=wajib&tab=tunggakan' });
      [['Simpanan Pokok', AK.POKOK, pokokAng], ['Simpanan Wajib', AK.WAJIB, wajibAng], ['Simpanan Sukarela', AK.SUKARELA, sukaAng]].forEach(function (c) {
        var sel = (s[c[1]] || 0) - c[2]; if (sel) pr.push({ tingkat: 'bahaya', ikon: 'scale', judul: 'Selisih buku pembantu ' + c[0] + ' ' + F.rupiah(Math.abs(sel)), sub: 'Akun ' + c[1] + ' ' + F.rupiah(s[c[1]] || 0) + ' vs total kartu anggota ' + F.rupiah(c[2]) + '.', tautan: '#/saldo-awal' });
      });
<<<<<<< HEAD
      /* Unit Usaha & pajak (5.15): tunggakan pinjaman, stok menipis, kalender pajak */
      var shuSim = null;
      try {
        if (S.Pinjaman) { var tg = 0, nt = 0, angPer = {}, bk = S.Buku.petaBukti(ctx); ctx.db.all('Angsuran').forEach(function (x) { if (x.status === 'aktif') (angPer[x.pinjaman_id] = angPer[x.pinjaman_id] || []).push(x); });
          ctx.db.all('Pinjaman').forEach(function (x) { if (x.status !== 'berjalan') return; var r = S.Pinjaman.ringkas(ctx, x, (angPer[x.id] || []).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; }), bk, ctx.hariIni); if (r.n_tunggak) { nt++; tg += r.nominal_tunggak; } });
          if (nt) pr.push({ tingkat: 'peringatan', ikon: 'hand-coins', judul: nt + ' pinjaman menunggak ' + F.rupiah(tg), sub: 'Angsuran lewat jatuh tempo belum dibayar.', jumlah: nt, tautan: '#/pinjaman?filter=tunggak' }); }
        var tipis = ctx.db.all('BarangGerai').filter(function (b) { var st = Number(b.stok) || 0, mn = Number(b.stok_min) || 0; return Number(b.aktif) === 1 && (st < 0 || (mn > 0 && st <= mn)); }).length;
        if (tipis) pr.push({ tingkat: 'peringatan', ikon: 'package', judul: tipis + ' barang gerai stoknya menipis', sub: 'Stok di bawah batas minimum.', jumlah: tipis, tautan: '#/gerai?tab=barang&kondisi=perhatian' });
        if (S.Pajak && tb.tanggal_mulai) {
          S.Pajak.kalender(ctx).slice(0, 4).forEach(function (k) { pr.push({ tingkat: k.terlambat ? 'bahaya' : 'peringatan', ikon: 'calendar', judul: (k.terlambat ? 'Terlambat: ' : '') + k.judul, sub: k.sub, tautan: '#/pajak' }); });
          var pjh = S.Pajak.hitung(ctx, tahun), sset = S.setelan(ctx, 'shu'), dib = sset.dasar === 'setelah_pajak' ? pjh.phu.shu - pjh.pajak_tahun : pjh.phu.shu;
          shuSim = { tahun: tahun, sebelum: pjh.phu.shu, pajak: pjh.pajak_tahun, dibagi: dib, pos: S.SHU.bagiPos(Math.max(0, dib), sset.pos).map(function (x) { return { nama: x.nama, persen: x.persen, dibagi: x.dibagi, nilai: x.nilai }; }) };
        }
      } catch (eUsaha) { if (ctx.env.log) ctx.env.log('dash usaha: ' + eUsaha.message); }
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      var tD = 0, tK = 0; ctx.db.all('SaldoAkun').forEach(function (r) { tD += Number(r.debit) || 0; tK += Number(r.kredit) || 0; });
      if (tD !== tK) pr.push({ tingkat: 'bahaya', ikon: 'triangle-alert', judul: 'Ringkasan jurnal tidak seimbang', sub: 'Jalankan Bangun Ulang Saldo di Pengaturan.', tautan: '#/pengaturan?tab=sistem' });
      return {
        waktu: ctx.waktu, periode: ini, tahun_buku: tahun,
        saldo: { kas: kas, bank: bank, total: kas + bank, total_pct: adaRiwayat ? pct(kas + bank, kasL + bankL) : null },
        kartu: [
          { id: 'kas', label: 'Saldo Kas Tunai', nilai: kas, pct: adaRiwayat ? pct(kas, kasL) : null, ikon: 'banknote' },
          { id: 'bank', label: 'Saldo Rekening Bank', nilai: bank, pct: adaRiwayat ? pct(bank, bankL) : null, ikon: 'landmark' },
          { id: 'ekuitas', label: 'Total Ekuitas', nilai: ekuitas, pct: adaRiwayat ? pct(ekuitas, ekuitasL) : null, ikon: 'scale' },
          { id: 'shu', label: 'Estimasi SHU berjalan', nilai: shu, pct: shuL === null ? null : pct(shu, shuL), ikon: 'trending-up', sub: 'Tahun buku ' + tahun }
        ],
        arus: { masuk: kini.masuk, keluar: kini.keluar, masuk_pct: pct(kini.masuk, kLalu.masuk), keluar_pct: pct(kini.keluar, kLalu.keluar), bulan: bulan },
        simpanan: { pokok: s[AK.POKOK] || 0, wajib: s[AK.WAJIB] || 0, sukarela: s[AK.SUKARELA] || 0, tumbuh: tumbuh },
        anggota: { aktif: aktif, total: anggota.length, baru_minggu: anggota.filter(function (a) { return a.tanggal_masuk >= minggu; }).length, terbaru: baru.slice(0, 6).map(function (a) { return { id: a.id, nama: a.nama, no_anggota: a.no_anggota }; }) },
        kepatuhan: { persen: due ? Math.round(lunas / due * 1000) / 10 : null, lunas: lunas, wajib: due, penunggak: penunggak },
        rasio: rasio, batas_rasio: lk.batas, dana_dipinjamkan: lk.dana_dipinjamkan,
        aset: { total: aset, hibah: s[AK.HIBAH] || 0, komposisi: komposisi },
<<<<<<< HEAD
        terbaru: terbaru, peringatan: pr, shu_simulasi: shuSim
=======
        terbaru: terbaru, peringatan: pr
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      };
    }
  });

  /* ---------- Portal Anggota (5.16): hanya data dirinya, identitas dari sesi server ---------- */
  function milikSaya(ctx) { var a = ctx.user.member_id ? ctx.db.get('Anggota', ctx.user.member_id) : null; if (!a) throw S.galat('FORBIDDEN', 'Akun ini tidak terhubung ke data anggota.'); return a; }
  S.milikSaya = milikSaya;
  function riwayatAnggota(ctx, a) {
    return ctx.db.all('Simpanan').filter(function (r) { return r.anggota_id === a.id && r.status !== 'dihapus' && r.status !== 'diganti'; })
      .sort(function (x, y) { return x.tanggal === y.tanggal ? (x.dibuat_pada < y.dibuat_pada ? 1 : -1) : (x.tanggal < y.tanggal ? 1 : -1); });
  }
  function kelompokKwitansi(rows) {   // satu kwitansi = satu baris riwayat
    var urut = [], m = {};
    rows.forEach(function (r) {
      var k = r.tipe === 'saldo_awal' ? 'SA' : (r.no_kwitansi || r.id) + '|' + r.tipe;
      if (!m[k]) { m[k] = { kunci: k, tanggal: r.tanggal, no_kwitansi: r.no_kwitansi, tipe: r.tipe, status: r.status, jenis: {}, periode: [], total: 0 }; urut.push(m[k]); }
      var g = m[k]; g.total += Sp.nilai(r); g.jenis[r.jenis] = 1; if (r.periode_wajib && r.tipe !== 'saldo_awal') g.periode.push(r.periode_wajib); if (r.status !== 'aktif') g.status = r.status;
    });
    return urut.map(function (g) {
      var jn = Object.keys(g.jenis), per = g.periode.sort();
      var judul = g.tipe === 'saldo_awal' ? 'Saldo awal simpanan' : g.tipe === 'tarik' ? 'Penarikan sukarela' : /koreksi/.test(g.tipe) ? 'Koreksi ' + jn.join(', ') :
        'Setoran ' + jn.map(function (j) { return j === 'wajib' && per.length ? 'wajib ' + (per.length > 1 ? F.periodeLabel(per[0]) + '–' + F.periodeLabel(per[per.length - 1]) : F.periodeLabel(per[0])) : j; }).join(' + ');
      return { tanggal: g.tanggal, no_kwitansi: g.no_kwitansi, judul: judul, tipe: g.tipe, nilai: g.total, status: g.status };
    });
  }
  S.daftar('portal.data', {
    roles: ['anggota'], fn: function (ctx) {
      var a = milikSaya(ctx), s = Sp.ringkas(Sp.perAnggota(ctx)[a.id]), st = Sp.statusWajib(ctx, a, s);
      var rw = kelompokKwitansi(riwayatAnggota(ctx, a));
      return { anggota: { nama: a.nama, no_anggota: a.no_anggota, tanggal_masuk: a.tanggal_masuk, status: a.status }, saldo: { pokok: s.pokok, wajib: s.wajib, sukarela: s.sukarela, total: s.pokok + s.wajib + s.sukarela },
        pokok_target: Sp.targetPokok(ctx, a), wajib: { sampai: st.sampai, tunggakan: st.tunggakan.length, dari: st.tunggakan[0] || '', bulan_ini_lunas: st.bulan_ini_lunas, nominal: Number(S.setelan(ctx, 'simpanan').wajib) || 0 },
        riwayat: rw.slice(0, 5), waktu: ctx.waktu };
    }
  });
  S.daftar('portal.riwayat', {
    roles: ['anggota'], fn: function (ctx, p) {
      var a = milikSaya(ctx), rw = kelompokKwitansi(riwayatAnggota(ctx, a)), hal = Math.max(1, Number(p.hal) || 1), per = 15;
      return { baris: rw.slice((hal - 1) * per, hal * per), total: rw.length, hal: hal, per: per };
    }
  });

  /* ---------- boot: semua yang dibutuhkan shell dalam 1 panggilan (turbo2 §4.3) ---------- */
  S.menuPeran = function (ctx, u) {
    if (u.role === 'anggota') return S.MENU_ANGGOTA.map(function (m) { return { id: m.id, label: m.label, ikon: m.ikon, grup: 'utama' }; });
    var hak = S.setelan(ctx, 'hak_pengurus'), atur = S.TemaAktif(ctx).menu, bawaan = {};
    S.MENU_BAWAAN.forEach(function (m) { bawaan[m.id] = m; });
    var syaratPengurus = { beranda: 'dashboard', anggota: 'anggota', laporan: 'laporan', bantuan: '' };
    return S.Tema.validasiMenu(atur).filter(function (m) {
      var b = bawaan[m.id]; if (!b || b.peran.indexOf(u.role) < 0 || !m.tampil) return false;
      if (u.role === 'pengurus') { var syarat = syaratPengurus[m.id]; if (syarat === undefined) return false; if (syarat && !hak[syarat]) return false; }
      return true;
    }).map(function (m) {
      var b = bawaan[m.id], anak = b.anak || null;
      if (anak) anak = anak.filter(function (c) { return (!c[2] || c[2].indexOf(u.role) >= 0) && (u.role !== 'pengurus' || c[0] !== 'galeri-ktp' || hak.ktp); }).map(function (c) { return [c[0], c[1]]; });
      return { id: m.id, label: m.label, ikon: m.ikon, grup: m.grup, anak: anak && anak.length ? anak : null, tahap: b.tahap || 0 };
    });
  };
  S.daftar('auth.boot', {
    bolehGantiPin: true, fn: function (ctx) {
      var u = ctx.user, prof = S.setelan(ctx, 'profil'), tema = S.TemaAktif(ctx), tb = S.setelan(ctx, 'tahun_buku');
      var hasil = { me: S.Auth.me(ctx, u), menu: S.menuPeran(ctx, u), nav_bawah: S.NAV_BAWAH[u.role], tema_versi: tema.versi,
        koperasi: { nama: prof.nama, nama_singkat: (tema.token.identitas && tema.token.identitas.nama_singkat) || prof.nama_singkat },
        waktu: ctx.waktu, hari_ini: ctx.hariIni };
      if (u.role !== 'anggota') hasil.tahun_buku = { awal: tb.awal, akhir: tb.akhir, tanggal_mulai: tb.tanggal_mulai };
      if (u.role === 'bendahara') {
        hasil.setelan = { simpanan: S.setelan(ctx, 'simpanan'), mode: S.setelan(ctx, 'mode'), tanggal_mulai: tb.tanggal_mulai, ktp_maks_mb: S.setelan(ctx, 'keamanan').ktp_maks_mb };
        hasil.notif = ctx.db.all('Bukti').filter(function (b) { return b.status === 'posted' && Number(b.persetujuan_lengkap) !== 1 && b.kelompok !== 'saldo_awal'; }).length + (tb.tanggal_mulai ? 0 : 1);
      }
      return hasil;
    }
  });

  /* ---------- pencarian global (anggota, nomor bukti, kwitansi) ---------- */
  S.daftar('cari.global', {
    roles: ['bendahara', 'pengurus'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(); if (q.length < 2) return { anggota: [], bukti: [] };
      var hak = ctx.user.role === 'pengurus' ? S.setelan(ctx, 'hak_pengurus') : null;
      var ang = (!hak || hak.anggota) ? ctx.db.all('Anggota').filter(function (a) { return (a.nama + ' ' + a.no_anggota).toLowerCase().indexOf(q) >= 0; }).slice(0, 6).map(function (a) { return { id: a.id, nama: a.nama, no_anggota: a.no_anggota, status: a.status }; }) : [];
      var bk = ctx.user.role === 'bendahara' ? ctx.db.all('Bukti').filter(function (b) { return (b.no_bukti + ' ' + b.uraian + ' ' + (b.ref_id || '')).toLowerCase().indexOf(q) >= 0; }).slice(0, 6).map(function (b) { return { id: b.id, no_bukti: b.no_bukti, uraian: b.uraian, tanggal: b.tanggal, total: Number(b.total), status: b.status }; }) : [];
      return { anggota: ang, bukti: bk };
    }
  });
}]);
