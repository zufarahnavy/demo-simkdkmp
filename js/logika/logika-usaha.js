/* =====================================================================
 * SIM KDKMP — logika-usaha.js  (PRD 5.13, FR-13.1–13.3, 13.5–13.7; A-15; O1, O4)
 * Simpan Pinjam: pencairan → BKK (Debit 1130 berincian peminjam) + Tanda
 * Terima; jadwal angsuran (metode & tarif jasa diatur Admin: flat, menurun,
 * atau manual; nominal dapat disunting); angsuran → BKM (Kredit 1130 pokok +
 * 4110 jasa) + Kwitansi Angsuran; status jatuh tempo/tunggakan kumulatif;
 * pinjaman lama dari sebelum pembukuan masuk kartu sebagai saldo awal.
 * Gerai: master barang, pembelian stok → BKK (Debit 1140 per barang),
 * penjualan → BKM + HPP rata-rata bergerak (nilai kartu ÷ stok), stok tidak
 * boleh minus, penjualan atas anggota atau umum (bila diizinkan Admin, akun
 * 4130), stok opname, kartu stok. Pembatalan mengikuti mode koreksi K5.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([77, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, A = S.Akun, galat = S.galat;
  var AK = { PIUTANG: '1130', PERSEDIAAN: '1140', JASA: '4110', JUAL: '4120', JUAL_UMUM: '4130', HPP: '5100' };
  var METODE = { flat: 'Flat dari pinjaman awal', menurun: 'Menurun dari sisa pokok', manual: 'Diisi saat angsuran' };
  var JENIS_MUTASI = { saldo_awal: 'Stok awal', beli: 'Pembelian', jual: 'Penjualan', opname: 'Stok opname' };

  function batalkanBukti(ctx, buktiId, alasan) {          // ikut mode K5
    var b = ctx.db.get('Bukti', buktiId); if (!b || b.status !== 'posted') return '';
    if (S.setelan(ctx, 'mode').koreksi === 'crud') { J.hapus(ctx, b.id, alasan); return 'dihapus'; }
    J.nonaktifkan(ctx, b.id, alasan); return 'dibatalkan';
  }
  function anggotaAktif(ctx, id, peran) { var a = ctx.db.get('Anggota', id); S.wajib(a, 'Pilih ' + (peran || 'anggota') + '.', 'anggota_id'); S.wajib(a.status === 'aktif', a.nama + ' berstatus nonaktif.', 'anggota_id'); return a; }
  function cekKas(ctx, sumber, jml) { var kas = A.kasDari(sumber), s = J.saldo(ctx)[kas] || 0; if (jml > s) throw galat('VALIDATION', 'Saldo ' + (sumber === 'bank' ? 'Bank' : 'Kas') + ' tidak cukup (' + F.rupiah(s) + ').', { jumlah: 'Melebihi saldo' }); return kas; }
  function cekSaldoAwal(ctx, tanggal) {
    var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai; S.wajib(mulai, 'Atur tanggal mulai pembukuan terlebih dahulu (Pengaturan → Saldo Awal).');
    S.wajib(tanggal <= mulai, 'Data sebelum pembukuan harus bertanggal paling lambat tanggal mulai pembukuan (' + F.tanggal(mulai, 'panjang') + '). Nilainya sudah masuk neraca pembuka.', 'tanggal');
    return mulai;
  }
  function dok(ctx, o) { ctx.db.insert('Dokumen', [S.cap(ctx, Object.assign({ id: S.id(ctx, 'D'), kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah', anggota_id: '' }, o), true)]); }
  function kunci(a, b) { return a.tanggal !== b.tanggal ? (a.tanggal < b.tanggal ? -1 : 1) : (a.dibuat_pada < b.dibuat_pada ? -1 : a.dibuat_pada > b.dibuat_pada ? 1 : 0); }
  function json(s, bawaan) { try { return s ? JSON.parse(s) : bawaan; } catch (e) { return bawaan; } }

  /* ======================= SIMPAN PINJAM ======================= */
  var P = S.Pinjaman = {
    METODE: METODE,
    rapikanJadwal: function (rows, jumlah) {
      S.wajib(Array.isArray(rows) && rows.length >= 1 && rows.length <= 120, 'Jadwal angsuran tidak valid.');
      var tot = 0, out = rows.map(function (r, i) {
        var pk = F.bulat(r.pokok), js = F.bulat(r.jasa);
        S.wajib(pk >= 0 && js >= 0, 'Angsuran ke-' + (i + 1) + ': nominal tidak boleh negatif.', 'jadwal');
        S.wajib(F.isTanggal(r.tanggal), 'Angsuran ke-' + (i + 1) + ': tanggal jatuh tempo tidak valid.', 'jadwal');
        if (i && r.tanggal < rows[i - 1].tanggal) throw galat('VALIDATION', 'Angsuran ke-' + (i + 1) + ': jatuh tempo harus urut.', { jadwal: 'Tanggal tidak urut' });
        tot += pk; return { ke: i + 1, tanggal: r.tanggal, pokok: pk, jasa: js };
      });
      S.wajib(tot === jumlah, 'Jumlah pokok di jadwal (' + F.rupiah(tot) + ') harus sama dengan jumlah pinjaman (' + F.rupiah(jumlah) + ').', 'jadwal');
      return out;
    },
    angsuranAktif: function (ctx, pid) { return ctx.db.all('Angsuran').filter(function (a) { return a.pinjaman_id === pid && a.status === 'aktif'; }).sort(kunci); },
    /* status jadwal kumulatif: baris lunas bila total dibayar (pokok + jasa) menutup tagihan kumulatif s.d. baris itu */
    status: function (ctx, p, hariIni, ang) {
      var jd = json(p.jadwal, []), aktif = p.status === 'berjalan' || p.status === 'lunas';
      ang = ang || P.angsuranAktif(ctx, p.id);
      var bp = 0, bj = 0; ang.forEach(function (a) { bp += Number(a.pokok) || 0; bj += Number(a.jasa) || 0; });
      var bayar = bp + bj, kum = 0, lunasSemua = p.status === 'lunas', tunggak = 0, nTunggak = 0, berikut = null;
      var baris = jd.map(function (r) {
        var tagih = r.pokok + r.jasa, sebelum = kum; kum += tagih;
        var lunas = lunasSemua || bayar >= kum, sebagian = !lunas && bayar > sebelum;
        var st = !aktif ? 'batal' : lunas ? 'lunas' : r.tanggal < hariIni ? 'tunggak' : r.tanggal === hariIni ? 'jatuh_tempo' : 'belum';
        if (st === 'tunggak') { nTunggak++; tunggak = kum - bayar; }
        var o = { ke: r.ke, tanggal: r.tanggal, pokok: r.pokok, jasa: r.jasa, tagihan: tagih, status: st, kurang: lunas ? 0 : Math.min(tagih, kum - bayar), sebagian: sebagian };
        if (!berikut && !lunas && aktif) berikut = o;
        return o;
      });
      return { baris: baris, berikut: berikut, n_tunggak: nTunggak, nominal_tunggak: tunggak, dibayar_pokok: bp, dibayar_jasa: bj, n_angsuran: ang.length };
    },
    hitungUlang: function (ctx, pid) {
      var p = ctx.db.get('Pinjaman', pid); if (!p || (p.status !== 'berjalan' && p.status !== 'lunas')) return;
      var ang = P.angsuranAktif(ctx, pid), bayar = ang.reduce(function (s, a) { return s + (Number(a.pokok) || 0); }, 0), sisa = Number(p.jumlah) - bayar;
      var patch = { sisa_pokok: sisa, status: sisa <= 0 ? 'lunas' : 'berjalan', lunas_pada: sisa <= 0 && ang.length ? ang[ang.length - 1].tanggal : '' };
      if (Number(p.sisa_pokok) !== patch.sisa_pokok || p.status !== patch.status || String(p.lunas_pada || '') !== patch.lunas_pada) ctx.db.update('Pinjaman', p.id, S.cap(ctx, patch));
    },
    ringkas: function (ctx, p, ang, bukti, hariIni) {
      var a = ctx.db.get('Anggota', p.anggota_id) || {}, st = P.status(ctx, p, hariIni, ang), b = bukti[p.bukti_id] || {};
      var kol = p.status === 'lunas' ? 'lunas' : p.status !== 'berjalan' ? 'batal' : st.n_tunggak ? 'menunggak' : st.berikut && st.berikut.tanggal <= hariIni ? 'jatuh_tempo' : 'lancar';
      return { id: p.id, no_pinjaman: p.no_pinjaman, anggota_id: p.anggota_id, nama: a.nama || '(anggota terhapus)', no_anggota: a.no_anggota || '', tanggal: p.tanggal, jumlah: Number(p.jumlah), tenor: Number(p.tenor),
        metode_jasa: p.metode_jasa || 'flat', metode_label: METODE[p.metode_jasa] || METODE.flat, tarif_jasa: Number(p.tarif_jasa) || 0, jasa: Number(p.jasa) || 0, sisa_pokok: Number(p.sisa_pokok), status: p.status, sumber_dana: p.sumber_dana,
        keterangan: p.keterangan, bukti_id: p.bukti_id, no_bukti: b.no_bukti || '', lunas_pada: p.lunas_pada || '', berikut: st.berikut, n_tunggak: st.n_tunggak, nominal_tunggak: st.nominal_tunggak,
        dibayar_pokok: st.dibayar_pokok, dibayar_jasa: st.dibayar_jasa, n_angsuran: st.n_angsuran, kolek: kol };
    },
    /* jasa pinjaman yang dibayar per anggota dalam rentang (dasar jasa usaha SHU, FR-11.5) */
    jasaAnggota: function (ctx, dari, sampai) {
      var pin = {}, m = {}; ctx.db.all('Pinjaman').forEach(function (p) { pin[p.id] = p.anggota_id; });
      ctx.db.all('Angsuran').forEach(function (a) { if (a.status !== 'aktif' || a.tanggal < dari || a.tanggal > sampai || !pin[a.pinjaman_id]) return; m[pin[a.pinjaman_id]] = (m[pin[a.pinjaman_id]] || 0) + (Number(a.jasa) || 0); });
      return m;
    },
    danaDipinjamkan: function (ctx) { try { return S.Laporan.likuiditas(ctx, ctx.hariIni).dana_dipinjamkan; } catch (e) { return null; } }
  };

  /* bukti pinjaman/angsuran dibatalkan dari mana pun → status modul ikut berubah */
  J.saatBatal.push(function (ctx, b, status) {
    if (b.ref_modul === 'pinjaman' && b.ref_id) { var p = ctx.db.get('Pinjaman', b.ref_id); if (p && (p.status === 'berjalan' || p.status === 'lunas')) { ctx.db.update('Pinjaman', p.id, S.cap(ctx, { status: status })); J.statusDokumen(ctx, 'pinjaman', p.id, 'dibatalkan'); } }
    if (b.ref_modul === 'angsuran' && b.ref_id) { var x = ctx.db.get('Angsuran', b.ref_id); if (x && x.status === 'aktif') { ctx.db.update('Angsuran', x.id, S.cap(ctx, { status: status })); J.statusDokumen(ctx, 'angsuran', x.id, 'dibatalkan'); P.hitungUlang(ctx, x.pinjaman_id); } }
  });

  S.daftar('pinjaman.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), st = p.status || 'berjalan', hari = ctx.hariIni, h7 = F.tambahHari(hari, 7), bukti = S.Buku.petaBukti(ctx), angPer = {};
      ctx.db.all('Angsuran').forEach(function (a) { if (a.status === 'aktif') (angPer[a.pinjaman_id] = angPer[a.pinjaman_id] || []).push(a); });
      var rk = { piutang: 0, n_berjalan: 0, n_tunggak: 0, tunggak: 0, n_tempo7: 0, tempo7: 0, n_lunas: 0 };
      var semua = ctx.db.all('Pinjaman').map(function (x) {
        var r = P.ringkas(ctx, x, (angPer[x.id] || []).sort(kunci), bukti, hari);
        if (x.status === 'berjalan') { rk.piutang += r.sisa_pokok; rk.n_berjalan++; if (r.n_tunggak) { rk.n_tunggak++; rk.tunggak += r.nominal_tunggak; } if (r.berikut && r.berikut.tanggal <= h7) { rk.n_tempo7++; rk.tempo7 += r.berikut.kurang; } }
        if (x.status === 'lunas') rk.n_lunas++;
        return r;
      }).filter(function (r) {
        var cocokSt = st === 'semua' || (st === 'dibatalkan' ? (r.status === 'dibatalkan' || r.status === 'dihapus') : r.status === st);
        var tempo = r.berikut && r.berikut.tanggal <= h7, cocokF = !p.filter || (p.filter === 'tunggak' ? r.n_tunggak > 0 : p.filter === 'tempo7' ? tempo : p.filter === 'tagih' ? (r.n_tunggak > 0 || tempo) : true);
        return cocokSt && cocokF && (!q || (r.no_pinjaman + ' ' + r.nama + ' ' + r.no_anggota).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return p.filter ? ((a.berikut || {}).tanggal || '9') < ((b.berikut || {}).tanggal || '9') ? -1 : 1 : (a.tanggal === b.tanggal ? (a.no_pinjaman < b.no_pinjaman ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1)); });
      var hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25, set = S.setelan(ctx, 'usaha');
      var saldo = S.Buku.tanda(ctx, AK.PIUTANG, S.Buku.saldoPer(ctx, hari)[AK.PIUTANG] || 0);
      return { baris: semua.slice((hal - 1) * per, hal * per), total: semua.length, hal: hal, per: per, rekap: rk, saldo_akun: saldo, dana_dipinjamkan: P.danaDipinjamkan(ctx),
        total_filter: semua.reduce(function (s, r) { return s + (r.status === 'berjalan' ? r.sisa_pokok : 0); }, 0),
        setelan: { jasa_metode: set.jasa_metode, jasa_tarif: Number(set.jasa_tarif) || 0, tenor_maks: Number(set.tenor_maks) || 36, plafon: Number(set.plafon) || 0 }, metode: METODE };
    }
  });
  S.daftar('pinjaman.get', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var x = ctx.db.get('Pinjaman', p.id) || ctx.db.all('Pinjaman').filter(function (y) { return y.no_pinjaman === p.id; })[0]; S.wajib(x, 'Pinjaman tidak ditemukan.');
      var bukti = S.Buku.petaBukti(ctx), ang = P.angsuranAktif(ctx, x.id), r = P.ringkas(ctx, x, ang, bukti, ctx.hariIni);
      r.jadwal = P.status(ctx, x, ctx.hariIni, ang).baris;
      r.angsuran = ctx.db.all('Angsuran').filter(function (a) { return a.pinjaman_id === x.id; }).sort(kunci).map(function (a) {
        return { id: a.id, ke: Number(a.ke), tanggal: a.tanggal, pokok: Number(a.pokok), jasa: Number(a.jasa), sisa_pokok: Number(a.sisa_pokok), no_kwitansi: a.no_kwitansi, sumber_dana: a.sumber_dana, keterangan: a.keterangan, status: a.status, bukti_id: a.bukti_id, no_bukti: (bukti[a.bukti_id] || {}).no_bukti || '' };
      });
      var lain = ctx.db.all('Pinjaman').filter(function (y) { return y.anggota_id === x.anggota_id && y.id !== x.id && y.status === 'berjalan'; });
      r.pinjaman_lain = lain.map(function (y) { return { id: y.id, no_pinjaman: y.no_pinjaman, sisa_pokok: Number(y.sisa_pokok) }; });
      r.mode = S.setelan(ctx, 'mode').koreksi;
      return r;
    }
  });
  S.daftar('pinjaman.cairkan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.request_id) { var lama = ctx.db.all('Pinjaman').filter(function (x) { return x.request_id === p.request_id; })[0]; if (lama) { var lb = ctx.db.get('Bukti', lama.bukti_id) || {}; return { id: lama.id, no_pinjaman: lama.no_pinjaman, no_bukti: lb.no_bukti || '', bukti_id: lama.bukti_id, peringatan: [] }; } }
      var set = S.setelan(ctx, 'usaha'), a = anggotaAktif(ctx, p.anggota_id, 'peminjam'), jumlah = F.bulat(p.jumlah), tenor = Math.round(Number(p.tenor) || 0), sumber = p.sumber_dana;
      S.wajib(jumlah > 0, 'Jumlah pinjaman harus lebih dari nol.', 'jumlah');
      if (Number(set.plafon) > 0) S.wajib(jumlah <= Number(set.plafon), 'Melebihi plafon pinjaman (' + F.rupiah(set.plafon) + ').', 'jumlah');
      S.wajib(tenor >= 1 && tenor <= (Number(set.tenor_maks) || 36), 'Jangka waktu 1–' + (Number(set.tenor_maks) || 36) + ' bulan.', 'tenor');
      S.wajib(['kas', 'bank', 'saldo_awal', 'tercatat'].indexOf(sumber) >= 0, 'Pilih sumber dana.', 'sumber_dana');
      S.wajib(F.isTanggal(p.tanggal), 'Tanggal tidak valid.', 'tanggal');
      var jurnalBaru = sumber === 'kas' || sumber === 'bank';
      if (sumber === 'tercatat') {                                // pinjaman berjalan yang dicairkan lewat Kas/Jurnal Umum sebelum menu ini dipakai
        var kp0 = S.Buku.rekap(ctx, AK.PIUTANG, ctx.hariIni).kartu.filter(function (k) { return k.id === a.id; })[0], saldoKartu = kp0 ? kp0.saldo : 0;
        var terdaftar = ctx.db.all('Pinjaman').filter(function (x) { return x.anggota_id === a.id && x.status === 'berjalan'; }).reduce(function (s2, x) { return s2 + (Number(x.sisa_pokok) || 0); }, 0), bebas = saldoKartu - terdaftar;
        S.wajib(jumlah <= bebas, bebas > 0 ? 'Sisa pokok melebihi saldo kartu piutang ' + a.nama + ' yang belum terdaftar di menu ini (' + F.rupiah(bebas) + '). Periksa Buku Pembantu → Piutang.'
          : 'Kartu piutang ' + a.nama + ' tidak punya saldo yang belum terdaftar (saldo kartu ' + F.rupiah(saldoKartu) + ', sudah terdaftar ' + F.rupiah(terdaftar) + '). Pinjaman baru dicairkan dari Kas atau Bank.', 'jumlah');
      }
      var metode = METODE[p.metode_jasa] ? p.metode_jasa : set.jasa_metode, tarif = Number(String(p.tarif_jasa == null || p.tarif_jasa === '' ? set.jasa_tarif : p.tarif_jasa).replace(',', '.'));
      S.wajib(isFinite(tarif) && tarif >= 0 && tarif <= 10, 'Tarif jasa 0–10% per bulan.', 'tarif_jasa'); tarif = Math.round(tarif * 100) / 100;
      var jadwal = p.jadwal && p.jadwal.length ? P.rapikanJadwal(p.jadwal, jumlah) : F.jadwalAngsuran(jumlah, tenor, metode, tarif, p.tanggal);
      var peringatan = [], dana = jurnalBaru ? P.danaDipinjamkan(ctx) : null;
      if (dana !== null && jumlah > dana) peringatan.push('Melebihi dana yang dapat dipinjamkan (' + F.rupiah(dana) + ') — periksa likuiditas.');
      if (jurnalBaru) { S.Periode.cekTerbuka(ctx, p.tanggal); cekKas(ctx, sumber, jumlah); } else if (sumber === 'saldo_awal') cekSaldoAwal(ctx, p.tanggal);
      var pid = S.id(ctx, 'PJ'), no = S.Nomor.ambil(ctx, 'PJM', p.tanggal), bukti = null;
      if (sumber === 'saldo_awal') {
        var mulai = cekSaldoAwal(ctx, p.tanggal);
        ctx.db.insert('KartuPembantu', [S.cap(ctx, { id: S.id(ctx, 'KP'), tanggal: mulai, kode_akun: AK.PIUTANG, pembantu_id: a.id, jenis: 'saldo_awal', keterangan: 'Sisa pinjaman ' + no + ' sebelum pembukuan', debit: jumlah, kredit: 0, bukti_id: '', koreksi_dari: '', status: 'aktif' }, true)]);
      } else if (jurnalBaru) {
        var kas = cekKas(ctx, sumber, jumlah);
        bukti = J.posting(ctx, { jenis: 'BKK', tanggal: p.tanggal, uraian: 'Pencairan pinjaman ' + no + ' — ' + a.nama, pihak: a.nama + ' (' + a.no_anggota + ')', ref_modul: 'pinjaman', ref_id: pid, anggota_id: a.id,
          persetujuan_lengkap: !!p.persetujuan_lengkap, baris: [{ kode_akun: AK.PIUTANG, debit: jumlah, ref_pembantu: a.id, uraian: 'Pinjaman ' + no + ' — ' + a.nama }, { kode_akun: kas, kredit: jumlah }] });
      }
      var row = S.cap(ctx, { id: pid, no_pinjaman: no, anggota_id: a.id, tanggal: p.tanggal, jumlah: jumlah, sumber_dana: sumber, tenor: jadwal.length, jasa: jadwal.reduce(function (s, r) { return s + r.jasa; }, 0),
        keterangan: F.rapikan(p.keterangan, 240), status: 'berjalan', sisa_pokok: jumlah, bukti_id: bukti ? bukti.id : '', metode_jasa: metode, tarif_jasa: tarif, jadwal: JSON.stringify(jadwal), lunas_pada: '', request_id: p.request_id || '' }, true);
      ctx.db.insert('Pinjaman', [row]);
      if (bukti) dok(ctx, { no_dokumen: no, jenis: 'pencairan', ref_modul: 'pinjaman', ref_id: pid, anggota_id: a.id, tanggal: p.tanggal, nominal: jumlah });
      S.audit(ctx, 'tambah', 'Pinjaman', pid, { no: no, anggota: a.nama, jumlah: jumlah, tenor: jadwal.length, metode: metode, tarif: tarif, sumber: sumber, bukti: bukti ? bukti.no_bukti : '' });
      return { id: pid, no_pinjaman: no, no_bukti: bukti ? bukti.no_bukti : '', bukti_id: bukti ? bukti.id : '', peringatan: peringatan };
    }
  });
  S.daftar('pinjaman.angsur', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.request_id) { var la = ctx.db.all('Angsuran').filter(function (x) { return x.request_id === p.request_id; })[0]; if (la) return { id: la.id, no_kwitansi: la.no_kwitansi, no_bukti: (ctx.db.get('Bukti', la.bukti_id) || {}).no_bukti, sisa_pokok: Number(la.sisa_pokok), lunas: Number(la.sisa_pokok) <= 0 }; }
      var x = ctx.db.get('Pinjaman', p.pinjaman_id); S.wajib(x && x.status === 'berjalan', 'Pinjaman tidak ditemukan atau sudah lunas/dibatalkan.');
      var a = ctx.db.get('Anggota', x.anggota_id) || { nama: '?', no_anggota: '' }, pokok = F.bulat(p.pokok), jasa = F.bulat(p.jasa), sisa = Number(x.sisa_pokok);
      S.wajib(pokok >= 0 && jasa >= 0, 'Nominal tidak boleh negatif.', 'pokok'); S.wajib(pokok + jasa > 0, 'Isi angsuran pokok dan/atau jasa.', 'pokok');
      S.wajib(pokok <= sisa, 'Angsuran pokok melebihi sisa pinjaman (' + F.rupiah(sisa) + ').', 'pokok');
      S.wajib(p.sumber_dana === 'kas' || p.sumber_dana === 'bank', 'Pilih diterima di Kas atau Bank.', 'sumber_dana');
      S.wajib(F.isTanggal(p.tanggal) && p.tanggal >= (x.sumber_dana === 'saldo_awal' ? '0000' : x.tanggal), 'Tanggal angsuran tidak boleh sebelum tanggal pencairan.', 'tanggal');
      var aid = S.id(ctx, 'AG'), aktif = P.angsuranAktif(ctx, x.id), ke = aktif.length + 1, kas = A.kasDari(p.sumber_dana);
      var baris = [{ kode_akun: kas, debit: pokok + jasa }];
      if (pokok) baris.push({ kode_akun: AK.PIUTANG, kredit: pokok, ref_pembantu: x.anggota_id, uraian: 'Angsuran pokok ke-' + ke + ' ' + x.no_pinjaman + ' — ' + a.nama });
      if (jasa) baris.push({ kode_akun: AK.JASA, kredit: jasa, uraian: 'Jasa pinjaman ' + x.no_pinjaman + ' — ' + a.nama });
      var bukti = J.posting(ctx, { jenis: 'BKM', tanggal: p.tanggal, uraian: (pokok >= sisa ? 'Pelunasan' : 'Angsuran ke-' + ke) + ' pinjaman ' + x.no_pinjaman + ' — ' + a.nama, pihak: a.nama + ' (' + a.no_anggota + ')',
        ref_modul: 'angsuran', ref_id: aid, anggota_id: a.id, persetujuan_lengkap: !!p.persetujuan_lengkap, baris: baris });
      var kw = S.Nomor.ambil(ctx, 'KWT', p.tanggal);
      ctx.db.insert('Angsuran', [S.cap(ctx, { id: aid, pinjaman_id: x.id, ke: ke, tanggal: p.tanggal, pokok: pokok, jasa: jasa, keterangan: F.rapikan(p.keterangan, 200), bukti_id: bukti.id, status: 'aktif', no_kwitansi: kw, sumber_dana: p.sumber_dana, sisa_pokok: sisa - pokok, request_id: p.request_id || '' }, true)]);
      dok(ctx, { no_dokumen: kw, jenis: 'angsuran', ref_modul: 'angsuran', ref_id: aid, anggota_id: a.id, tanggal: p.tanggal, nominal: pokok + jasa });
      P.hitungUlang(ctx, x.id);
      S.audit(ctx, 'angsuran', 'Pinjaman', x.id, { no: x.no_pinjaman, ke: ke, pokok: pokok, jasa: jasa, bukti: bukti.no_bukti, kwitansi: kw });
      return { id: aid, no_kwitansi: kw, no_bukti: bukti.no_bukti, sisa_pokok: sisa - pokok, lunas: sisa - pokok <= 0 };
    }
  });
  S.daftar('pinjaman.ubahJadwal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var x = ctx.db.get('Pinjaman', p.id); S.wajib(x && x.status === 'berjalan', 'Hanya pinjaman berjalan yang jadwalnya dapat disunting.');
      var lama = json(x.jadwal, []), baru = P.rapikanJadwal(p.jadwal, Number(x.jumlah));
      ctx.db.update('Pinjaman', x.id, S.cap(ctx, { jadwal: JSON.stringify(baru), tenor: baru.length, jasa: baru.reduce(function (s, r) { return s + r.jasa; }, 0) }));
      S.audit(ctx, 'ubah_jadwal', 'Pinjaman', x.id, { no: x.no_pinjaman, sebelum: lama.map(function (r) { return [r.tanggal, r.pokok, r.jasa]; }), sesudah: baru.map(function (r) { return [r.tanggal, r.pokok, r.jasa]; }), alasan: F.rapikan(p.alasan, 160) });
      return { id: x.id };
    }
  });
  S.daftar('pinjaman.batal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var x = ctx.db.get('Pinjaman', p.id); S.wajib(x && x.status === 'berjalan', 'Pinjaman tidak ditemukan atau tidak dapat dibatalkan.');
      S.wajib(!P.angsuranAktif(ctx, x.id).length, 'Pinjaman ini sudah punya angsuran. Batalkan angsurannya terlebih dahulu.');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      var cara;
      if (x.bukti_id) cara = batalkanBukti(ctx, x.bukti_id, 'Pembatalan pinjaman ' + x.no_pinjaman + ': ' + p.alasan);
      else if (x.sumber_dana === 'tercatat') cara = 'dibatalkan';  // hanya pendaftaran; jurnal & kartu aslinya tidak diubah
      else {                                                      // pinjaman saldo awal: kartu dikoreksi, angka lama tidak ditimpa
        var crud = S.setelan(ctx, 'mode').koreksi === 'crud', kp = ctx.db.all('KartuPembantu').filter(function (k) { return k.kode_akun === AK.PIUTANG && k.pembantu_id === x.anggota_id && k.jenis === 'saldo_awal' && k.status === 'aktif' && /^Sisa pinjaman /.test(k.keterangan) && k.keterangan.indexOf(x.no_pinjaman) >= 0; })[0];
        if (kp && crud) ctx.db.update('KartuPembantu', kp.id, S.cap(ctx, { status: 'dihapus' }));
        else ctx.db.insert('KartuPembantu', [S.cap(ctx, { id: S.id(ctx, 'KP'), tanggal: S.setelan(ctx, 'tahun_buku').tanggal_mulai || x.tanggal, kode_akun: AK.PIUTANG, pembantu_id: x.anggota_id, jenis: 'koreksi', keterangan: 'Koreksi: pembatalan pinjaman ' + x.no_pinjaman + ' (' + F.rapikan(p.alasan, 80) + ')', debit: 0, kredit: Number(x.jumlah), bukti_id: '', koreksi_dari: kp ? kp.id : '', status: 'aktif' }, true)]);
        cara = crud ? 'dihapus' : 'dibatalkan';
      }
      if (ctx.db.get('Pinjaman', x.id).status === 'berjalan') ctx.db.update('Pinjaman', x.id, S.cap(ctx, { status: cara || 'dibatalkan' }));
      J.statusDokumen(ctx, 'pinjaman', x.id, 'dibatalkan');
      S.audit(ctx, 'batal', 'Pinjaman', x.id, { no: x.no_pinjaman, alasan: p.alasan });
      return { no_pinjaman: x.no_pinjaman, status: cara };
    }
  });
  S.daftar('pinjaman.batalAngsuran', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var x = ctx.db.get('Angsuran', p.id); S.wajib(x && x.status === 'aktif', 'Angsuran tidak ditemukan atau sudah dibatalkan.');
      var lanjut = P.angsuranAktif(ctx, x.pinjaman_id).filter(function (y) { return kunci(y, x) > 0; });
      S.wajib(!lanjut.length, 'Batalkan dulu angsuran sesudahnya (ke-' + lanjut.map(function (y) { return y.ke; }).join(', ') + ').');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      var cara = batalkanBukti(ctx, x.bukti_id, 'Pembatalan angsuran ' + x.no_kwitansi + ': ' + p.alasan);
      S.audit(ctx, 'batal', 'Angsuran', x.id, { kwitansi: x.no_kwitansi, alasan: p.alasan });
      return { status: cara };
    }
  });

  /* ======================= GERAI ======================= */
  function kodePersediaan(ctx) { var a = ctx.db.all('COA').filter(function (x) { return x.pembantu === 'persediaan' && Number(x.aktif) === 1; })[0]; return a ? a.kode : AK.PERSEDIAAN; }
  var G = S.Gerai = {
    JENIS_MUTASI: JENIS_MUTASI,
    /* stok (unit) dari mutasi aktif; nilai (Rp) dari kartu persediaan (jurnal berincian + baris kartu manual). HPP rata-rata = nilai ÷ stok */
    hitungBarang: function (ctx, ids) {
      var set = null; if (ids) { set = {}; ids.forEach(function (i) { if (i) set[i] = 1; }); if (!Object.keys(set).length) return; }
      var qty = {}, nilai = {}, kode = kodePersediaan(ctx);
      ctx.db.all('StokMutasi').forEach(function (m) { if (m.status === 'batal' || (set && !set[m.barang_id])) return; qty[m.barang_id] = Math.round(((qty[m.barang_id] || 0) + (Number(m.masuk) || 0) - (Number(m.keluar) || 0)) * 1000) / 1000; });
      J.barisAktif(ctx).forEach(function (x) { if (x.kode_akun !== kode || !x.ref_pembantu || (set && !set[x.ref_pembantu])) return; nilai[x.ref_pembantu] = (nilai[x.ref_pembantu] || 0) + (Number(x.debit) || 0) - (Number(x.kredit) || 0); });
      ctx.db.all('KartuPembantu').forEach(function (m) { if (m.kode_akun !== kode || m.status !== 'aktif' || (set && !set[m.pembantu_id])) return; nilai[m.pembantu_id] = (nilai[m.pembantu_id] || 0) + (Number(m.debit) || 0) - (Number(m.kredit) || 0); });
      ctx.db.all('BarangGerai').forEach(function (b) {
        if (set && !set[b.id]) return;
        var q = qty[b.id] || 0, v = nilai[b.id] || 0, h = q > 0 && v > 0 ? Math.round(v / q) : 0;
        if (Number(b.stok) !== q || Number(b.nilai) !== v || Number(b.hpp_rata) !== h) ctx.db.update('BarangGerai', b.id, { stok: q, nilai: v, hpp_rata: h });
      });
    },
    ringkasBarang: function (b) {
      var stok = Number(b.stok) || 0, min = Number(b.stok_min) || 0, harga = Number(b.harga_jual) || 0, hpp = Number(b.hpp_rata) || 0;
      return { id: b.id, kode: b.kode, nama: b.nama, satuan: b.satuan || 'unit', kategori: b.kategori || '', harga_jual: harga, stok: stok, nilai: Number(b.nilai) || 0, hpp_rata: hpp, stok_min: min, aktif: Number(b.aktif) === 1,
        margin: harga && hpp ? Math.round((harga - hpp) / harga * 1000) / 10 : null, kondisi: stok < 0 ? 'minus' : stok === 0 ? 'habis' : min && stok <= min ? 'menipis' : 'aman' };
    },
    belanjaAnggota: function (ctx, dari, sampai) {
      var m = {}; ctx.db.all('Penjualan').forEach(function (x) { if (x.status !== 'aktif' || !x.anggota_id || x.jenis_pembeli === 'umum' || x.tanggal < dari || x.tanggal > sampai) return; m[x.anggota_id] = (m[x.anggota_id] || 0) + (Number(x.total) || 0); });
      return m;
    },
    gabungItem: function (ctx, item) {                         // satukan baris barang yang sama; validasi qty & harga
      var urut = [], m = {};
      (item || []).forEach(function (it, i) {
        var b = ctx.db.get('BarangGerai', it.barang_id); S.wajib(b, 'Baris ' + (i + 1) + ': barang tidak ditemukan.', 'item');
        var qty = Math.round(Number(String(it.qty).replace(',', '.')) * 100) / 100, harga = F.bulat(it.harga);
        S.wajib(qty > 0, 'Baris ' + (i + 1) + ' (' + b.nama + '): jumlah harus lebih dari nol.', 'item'); S.wajib(harga >= 0, 'Baris ' + (i + 1) + ': harga tidak valid.', 'item');
        var k = b.id + '|' + harga;
        if (!m[k]) { m[k] = { b: b, barang_id: b.id, qty: 0, harga: harga }; urut.push(m[k]); }
        m[k].qty = Math.round((m[k].qty + qty) * 100) / 100;
      });
      S.wajib(urut.length, 'Tambahkan minimal satu barang.', 'item');
      return urut;
    }
  };
  (S.saatRapikan = S.saatRapikan || []).push(function (ctx) {          // stok/nilai barang & status pinjaman dari sumbernya
    G.hitungBarang(ctx);
    ctx.db.all('Pinjaman').forEach(function (p) { P.hitungUlang(ctx, p.id); });
  });
  /* baris jurnal persediaan berincian berubah (Jurnal Umum, Kas, pembatalan) → stok & nilai barang diperbarui */
  J.saatPosting.push(function (ctx, b, baris) {
    if (ctx._tundaBarang) return;
    var kode = kodePersediaan(ctx), ids = (baris || []).filter(function (x) { return x.kode_akun === kode && x.ref_pembantu; }).map(function (x) { return x.ref_pembantu; });
    if (ids.length) G.hitungBarang(ctx, ids);
  });
  J.saatBatal.push(function (ctx, b, status) {
    var ids = [], ubah = false;
    if (b.ref_modul === 'gerai_jual' && b.ref_id) {
      var pj = ctx.db.get('Penjualan', b.ref_id);
      if (pj && pj.status === 'aktif') { ctx.db.update('Penjualan', pj.id, S.cap(ctx, { status: status })); J.statusDokumen(ctx, 'penjualan', pj.id, 'dibatalkan'); }
    }
    if (/^gerai_/.test(b.ref_modul)) ctx.db.all('StokMutasi').forEach(function (m) { if (m.bukti_id === b.id && m.status !== 'batal') { ctx.db.update('StokMutasi', m.id, { status: 'batal' }); ids.push(m.barang_id); ubah = true; } });
    if (ubah) G.hitungBarang(ctx, ids);
  });

  S.daftar('barang.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), rk = { n: 0, nilai: 0, menipis: 0, habis: 0, minus: 0 }, kat = {};
      var semua = ctx.db.all('BarangGerai').map(G.ringkasBarang).filter(function (b) {
        if (b.aktif) { rk.n++; rk.nilai += b.nilai; if (b.kondisi === 'menipis') rk.menipis++; if (b.kondisi === 'habis') rk.habis++; if (b.kondisi === 'minus') rk.minus++; }
        if (b.kategori) kat[b.kategori] = 1;
        return (p.semua || b.aktif) && (!p.kategori || b.kategori === p.kategori) && (!p.kondisi || b.kondisi === p.kondisi || (p.kondisi === 'perhatian' && b.kondisi !== 'aman')) && (!q || (b.nama + ' ' + b.kode + ' ' + b.kategori).toLowerCase().indexOf(q) >= 0);
      }).sort(function (a, b) { return a.nama.toLowerCase() < b.nama.toLowerCase() ? -1 : 1; });
      if (p.ringkas) return semua.map(function (b) { return { id: b.id, kode: b.kode, nama: b.nama, satuan: b.satuan, harga_jual: b.harga_jual, stok: b.stok, aktif: b.aktif, kategori: b.kategori }; });
      var saldo = S.Buku.tanda(ctx, kodePersediaan(ctx), S.Buku.saldoPer(ctx, ctx.hariIni)[kodePersediaan(ctx)] || 0);
      return { baris: semua, rekap: rk, saldo_akun: saldo, kategori: Object.keys(kat).sort(), gerai_umum: !!S.setelan(ctx, 'usaha').gerai_umum };
    }
  });
  S.daftar('barang.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var nama = F.rapikan(p.nama, 80); S.wajib(nama.length >= 2, 'Nama barang wajib diisi.', 'nama');
      var dup = ctx.db.all('BarangGerai').filter(function (b) { return b.nama.toLowerCase() === nama.toLowerCase() && b.id !== p.id; })[0];
      S.wajib(!dup, 'Barang "' + nama + '" sudah ada (' + (dup && dup.kode) + ').', 'nama');
      var harga = p.harga_jual === undefined ? undefined : F.bulat(p.harga_jual), min = p.stok_min === undefined ? undefined : Math.max(0, Number(String(p.stok_min).replace(',', '.')) || 0);
      if (harga !== undefined) S.wajib(harga >= 0, 'Harga jual tidak valid.', 'harga_jual');
      var patch = { nama: nama, satuan: F.rapikan(p.satuan, 20) || 'unit', kategori: F.rapikan(p.kategori, 40) };
      if (harga !== undefined) patch.harga_jual = harga; if (min !== undefined) patch.stok_min = min;
      if (p.id) {
        var ada = ctx.db.get('BarangGerai', p.id); S.wajib(ada, 'Barang tidak ditemukan.');
        if (p.aktif !== undefined) { patch.aktif = p.aktif === false || p.aktif === 0 ? 0 : 1; if (!patch.aktif) S.wajib(!(Number(ada.stok) > 0), 'Barang masih punya stok ' + ada.stok + ' ' + ada.satuan + '. Jual habis atau lakukan stok opname sebelum dinonaktifkan.', 'aktif'); }
        ctx.db.update('BarangGerai', ada.id, S.cap(ctx, patch)); S.audit(ctx, 'ubah', 'BarangGerai', ada.id, { sebelum: { nama: ada.nama, harga: ada.harga_jual }, sesudah: patch });
        return { id: ada.id, kode: ada.kode, nama: nama };
      }
      var row = S.cap(ctx, Object.assign({ id: S.id(ctx, 'G'), kode: S.Nomor.ambil(ctx, 'BRG', ctx.hariIni), harga_jual: 0, stok: 0, hpp_rata: 0, aktif: 1, nilai: 0, stok_min: 0 }, patch), true);
      ctx.db.insert('BarangGerai', [row]); S.audit(ctx, 'tambah', 'BarangGerai', row.id, { nama: nama, harga: row.harga_jual });
      return { id: row.id, kode: row.kode, nama: row.nama, satuan: row.satuan, harga_jual: row.harga_jual };
    }
  });
  S.daftar('gerai.beli', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var sumber = p.sumber_dana;
      S.wajib(['kas', 'bank', 'saldo_awal'].indexOf(sumber) >= 0, 'Pilih sumber dana.', 'sumber_dana'); S.wajib(F.isTanggal(p.tanggal), 'Tanggal tidak valid.', 'tanggal');
      if (p.request_id) {
        var lb = ctx.db.all('Bukti').filter(function (b) { return b.request_id === p.request_id && b.ref_modul === 'gerai_beli'; })[0]; if (lb) return { no_bukti: lb.no_bukti, bukti_id: lb.id, total: Number(lb.total) };
        if (ctx.db.all('StokMutasi').some(function (m) { return m.ref_id === p.request_id; })) return { no_bukti: '', total: 0 };
      }
      var items = G.gabungItem(ctx, p.item), total = 0, pemasok = F.rapikan(p.pemasok, 120), kode = kodePersediaan(ctx);
      items.forEach(function (it) { it.nilai = Math.round(it.qty * it.harga); total += it.nilai; S.wajib(it.nilai > 0, it.b.nama + ': isi harga beli.', 'item'); });
      var mutasi = function (it, buktiId, ref, jenis) { return S.cap(ctx, { id: S.id(ctx, 'SM'), tanggal: p.tanggal, barang_id: it.barang_id, masuk: it.qty, keluar: 0, nilai: it.nilai, keterangan: (jenis === 'saldo_awal' ? 'Stok awal sebelum pembukuan' : 'Pembelian' + (pemasok ? ' dari ' + pemasok : '')), ref_id: ref, jenis: jenis, bukti_id: buktiId, status: 'aktif', harga: it.harga }, true); };
      ctx._tundaBarang = true;
      try {
        if (sumber === 'saldo_awal') {
          var mulai = cekSaldoAwal(ctx, p.tanggal);
          ctx.db.insert('KartuPembantu', items.map(function (it) { return S.cap(ctx, { id: S.id(ctx, 'KP'), tanggal: mulai, kode_akun: kode, pembantu_id: it.barang_id, jenis: 'saldo_awal', keterangan: 'Stok awal ' + it.qty + ' ' + (it.b.satuan || 'unit') + ' @ ' + F.rupiah(it.harga), debit: it.nilai, kredit: 0, bukti_id: '', koreksi_dari: '', status: 'aktif' }, true); }));
          ctx.db.insert('StokMutasi', items.map(function (it) { return mutasi(it, '', p.request_id || '', 'saldo_awal'); }));
          G.hitungBarang(ctx, items.map(function (it) { return it.barang_id; }));
          S.audit(ctx, 'stok_awal', 'StokMutasi', '', { barang: items.length, nilai: total });
          return { no_bukti: '', total: total };
        }
        var kas = cekKas(ctx, sumber, total);
        var bukti = J.posting(ctx, { jenis: 'BKK', tanggal: p.tanggal, uraian: 'Pembelian stok gerai' + (pemasok ? ' dari ' + pemasok : '') + (p.keterangan ? ': ' + F.rapikan(p.keterangan, 100) : ''), pihak: pemasok, ref_modul: 'gerai_beli', persetujuan_lengkap: !!p.persetujuan_lengkap, request_id: p.request_id,
          baris: items.map(function (it) { return { kode_akun: kode, debit: it.nilai, ref_pembantu: it.barang_id, uraian: 'Beli ' + it.b.nama + ' ' + it.qty + ' ' + (it.b.satuan || 'unit') + ' @ ' + F.ribuan(it.harga) }; }).concat([{ kode_akun: kas, kredit: total }]) });
        ctx.db.insert('StokMutasi', items.map(function (it) { return mutasi(it, bukti.id, bukti.id, 'beli'); }));
        G.hitungBarang(ctx, items.map(function (it) { return it.barang_id; }));
        return { no_bukti: bukti.no_bukti, bukti_id: bukti.id, total: total };
      } finally { ctx._tundaBarang = false; }
    }
  });
  S.daftar('gerai.jual', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      if (p.request_id) { var lj = ctx.db.all('Penjualan').filter(function (x) { return x.request_id === p.request_id; })[0]; if (lj) return { id: lj.id, no_nota: lj.no_nota, total: Number(lj.total), kembali: Number(lj.bayar) - Number(lj.total) }; }
      var set = S.setelan(ctx, 'usaha'), umum = p.jenis_pembeli === 'umum', ang = null, pembeli = '';
      S.wajib(p.sumber_dana === 'kas' || p.sumber_dana === 'bank', 'Pilih pembayaran tunai (Kas) atau transfer (Bank).', 'sumber_dana');
      if (umum) { S.wajib(set.gerai_umum, 'Penjualan kepada pembeli umum belum diizinkan. Aktifkan di Pengaturan → Unit Usaha.', 'jenis_pembeli'); pembeli = F.rapikan(p.pembeli, 80) || 'Pembeli umum'; }
      else { ang = anggotaAktif(ctx, p.anggota_id, 'anggota pembeli'); pembeli = ang.nama; }
      var items = G.gabungItem(ctx, p.item), ids = items.map(function (it) { return it.barang_id; });
      G.hitungBarang(ctx, ids);                                   // stok & nilai segar sebelum menghitung HPP
      var perBarang = {}, total = 0;
      items.forEach(function (it) { it.b = ctx.db.get('BarangGerai', it.barang_id); it.sub = Math.round(it.qty * it.harga); total += it.sub; perBarang[it.barang_id] = Math.round(((perBarang[it.barang_id] || 0) + it.qty) * 100) / 100; });
      var hppBarang = {}, hppTotal = 0;
      Object.keys(perBarang).forEach(function (id) {
        var b = ctx.db.get('BarangGerai', id), stok = Number(b.stok) || 0, nilai = Number(b.nilai) || 0, q = perBarang[id];
        if (q > stok) throw galat('VALIDATION', 'Stok ' + b.nama + ' tidak cukup (tersisa ' + String(stok).replace('.', ',') + ' ' + (b.satuan || 'unit') + ').', { item: 'Stok tidak cukup' });
        var h = nilai <= 0 ? 0 : q === stok ? nilai : Math.round(nilai * q / stok); hppBarang[id] = h; hppTotal += h;
      });
      S.wajib(total > 0, 'Total penjualan masih nol.', 'item');
      var bayar = p.sumber_dana === 'bank' ? total : (p.bayar === undefined || p.bayar === '' || p.bayar === null ? total : F.bulat(p.bayar));
      S.wajib(bayar >= total, 'Uang dibayar (' + F.rupiah(bayar) + ') kurang dari total (' + F.rupiah(total) + ').', 'bayar');
      var akunJual = umum ? A.pastikan(ctx, AK.JUAL_UMUM) : AK.JUAL, kode = kodePersediaan(ctx), kas = A.kasDari(p.sumber_dana), pid = S.id(ctx, 'PJL');
      var baris = [{ kode_akun: kas, debit: total }, { kode_akun: akunJual, kredit: total, uraian: 'Penjualan gerai — ' + pembeli }];
      if (hppTotal > 0) { baris.push({ kode_akun: AK.HPP, debit: hppTotal, uraian: 'HPP penjualan — ' + pembeli }); Object.keys(hppBarang).forEach(function (id) { if (hppBarang[id]) baris.push({ kode_akun: kode, kredit: hppBarang[id], ref_pembantu: id, uraian: 'Keluar ' + ctx.db.get('BarangGerai', id).nama + ' ' + perBarang[id] }); }); }
      ctx._tundaBarang = true;
      try {
        var bukti = J.posting(ctx, { jenis: 'BKM', tanggal: p.tanggal, uraian: 'Penjualan gerai ' + (umum ? 'kepada ' + pembeli : 'kepada anggota ' + pembeli) + ' (' + items.length + ' barang)', pihak: umum ? pembeli : pembeli + ' (' + ang.no_anggota + ')',
          ref_modul: 'gerai_jual', ref_id: pid, anggota_id: ang ? ang.id : '', persetujuan_lengkap: p.persetujuan_lengkap !== false, baris: baris });
        ctx.db.insert('Penjualan', [S.cap(ctx, { id: pid, tanggal: p.tanggal, anggota_id: ang ? ang.id : '', total: total, sumber_dana: p.sumber_dana, keterangan: F.rapikan(p.keterangan, 200), bukti_id: bukti.id, status: 'aktif',
          no_nota: bukti.no_bukti, jenis_pembeli: umum ? 'umum' : 'anggota', pembeli: pembeli, hpp: hppTotal, bayar: bayar, request_id: p.request_id || '' }, true)]);
        var sisaH = Object.assign({}, hppBarang), sisaQ = Object.assign({}, perBarang);
        ctx.db.insert('PenjualanItem', items.map(function (it) {                 // HPP per baris dibagi menurut qty
          var h = sisaQ[it.barang_id] === it.qty ? sisaH[it.barang_id] : Math.round(hppBarang[it.barang_id] * it.qty / perBarang[it.barang_id]);
          sisaH[it.barang_id] -= h; sisaQ[it.barang_id] = Math.round((sisaQ[it.barang_id] - it.qty) * 100) / 100;
          return { id: S.id(ctx, 'PI'), penjualan_id: pid, barang_id: it.barang_id, qty: it.qty, harga: it.harga, hpp: h, nama: it.b.nama + (it.b.satuan ? ' (' + it.b.satuan + ')' : '') };
        }));
        ctx.db.insert('StokMutasi', Object.keys(perBarang).map(function (id) { return S.cap(ctx, { id: S.id(ctx, 'SM'), tanggal: p.tanggal, barang_id: id, masuk: 0, keluar: perBarang[id], nilai: hppBarang[id], keterangan: 'Penjualan ' + bukti.no_bukti + ' — ' + pembeli, ref_id: pid, jenis: 'jual', bukti_id: bukti.id, status: 'aktif', harga: 0 }, true); }));
        dok(ctx, { no_dokumen: bukti.no_bukti, jenis: 'struk', ref_modul: 'penjualan', ref_id: pid, anggota_id: ang ? ang.id : '', tanggal: p.tanggal, nominal: total });
        G.hitungBarang(ctx, ids);
      } finally { ctx._tundaBarang = false; }
      return { id: pid, no_nota: bukti.no_bukti, bukti_id: bukti.id, total: total, bayar: bayar, kembali: bayar - total, hpp: hppTotal };
    }
  });
  S.daftar('gerai.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var hari = ctx.hariIni, dari = F.isTanggal(p.dari) ? p.dari : hari.slice(0, 8) + '01', sampai = F.isTanggal(p.sampai) ? p.sampai : hari, q = F.rapikan(p.q).toLowerCase(), bulan = hari.slice(0, 7);
      var r = { n: 0, total: 0, hpp: 0, anggota: 0, umum: 0 }, ini = { n: 0, total: 0 }, bln = { n: 0, total: 0, hpp: 0 };
      var rows = ctx.db.all('Penjualan').filter(function (x) {
        if (x.status === 'aktif') { if (x.tanggal === hari) { ini.n++; ini.total += Number(x.total); } if (F.periode(x.tanggal) === bulan) { bln.n++; bln.total += Number(x.total); bln.hpp += Number(x.hpp) || 0; } }
        var cocok = x.tanggal >= dari && x.tanggal <= sampai && (!p.jenis_pembeli || x.jenis_pembeli === p.jenis_pembeli) && (p.status === 'semua' || (p.status ? x.status === p.status : true)) && (!q || (x.no_nota + ' ' + x.pembeli).toLowerCase().indexOf(q) >= 0);
        if (cocok && x.status === 'aktif') { r.n++; r.total += Number(x.total); r.hpp += Number(x.hpp) || 0; if (x.jenis_pembeli === 'umum') r.umum += Number(x.total); else r.anggota += Number(x.total); }
        return cocok;
      }).sort(function (a, b) { return a.tanggal === b.tanggal ? (a.dibuat_pada < b.dibuat_pada ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); });
      var nItem = {}; ctx.db.all('PenjualanItem').forEach(function (i) { nItem[i.penjualan_id] = (nItem[i.penjualan_id] || 0) + 1; });
      var hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25;
      return { dari: dari, sampai: sampai, rekap: r, hari_ini: ini, bulan_ini: bln, total: rows.length, hal: hal, per: per,
        baris: rows.slice((hal - 1) * per, hal * per).map(function (x) { return { id: x.id, tanggal: x.tanggal, waktu: x.dibuat_pada, no_nota: x.no_nota, pembeli: x.pembeli, jenis_pembeli: x.jenis_pembeli, total: Number(x.total), hpp: Number(x.hpp) || 0, sumber_dana: x.sumber_dana, status: x.status, n_item: nItem[x.id] || 0, bukti_id: x.bukti_id }; }) };
    }
  });
  S.daftar('gerai.get', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var x = ctx.db.get('Penjualan', p.id); S.wajib(x, 'Penjualan tidak ditemukan.');
      var item = ctx.db.all('PenjualanItem').filter(function (i) { return i.penjualan_id === x.id; }).map(function (i) { return { barang_id: i.barang_id, nama: i.nama, qty: Number(i.qty), harga: Number(i.harga), sub: Math.round(Number(i.qty) * Number(i.harga)), hpp: Number(i.hpp) }; });
      var a = x.anggota_id ? ctx.db.get('Anggota', x.anggota_id) : null;
      return { id: x.id, tanggal: x.tanggal, waktu: x.dibuat_pada, no_nota: x.no_nota, pembeli: x.pembeli, jenis_pembeli: x.jenis_pembeli, no_anggota: a ? a.no_anggota : '', total: Number(x.total), hpp: Number(x.hpp) || 0, bayar: Number(x.bayar) || Number(x.total),
        sumber_dana: x.sumber_dana, keterangan: x.keterangan, status: x.status, bukti_id: x.bukti_id, item: item, mode: S.setelan(ctx, 'mode').koreksi };
    }
  });
  S.daftar('gerai.batal', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var x = ctx.db.get('Penjualan', p.id); S.wajib(x && x.status === 'aktif', 'Penjualan tidak ditemukan atau sudah dibatalkan.');
      S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      var cara = batalkanBukti(ctx, x.bukti_id, 'Pembatalan penjualan ' + x.no_nota + ': ' + p.alasan);
      S.audit(ctx, 'batal', 'Penjualan', x.id, { nota: x.no_nota, alasan: p.alasan });
      return { status: cara };
    }
  });
  S.daftar('gerai.pembelian', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var dari = F.isTanggal(p.dari) ? p.dari : '0000-00-00', sampai = F.isTanggal(p.sampai) ? p.sampai : '9999-12-31', bukti = S.Buku.petaBukti(ctx), m = {}, urut = [];
      ctx.db.all('StokMutasi').forEach(function (x) {
        if ((x.jenis !== 'beli' && x.jenis !== 'saldo_awal') || x.tanggal < dari || x.tanggal > sampai) return;
        var k = x.bukti_id || ('SA|' + (x.ref_id || x.dibuat_pada)), b = bukti[x.bukti_id] || {}, br = ctx.db.get('BarangGerai', x.barang_id) || {};
        if (!m[k]) { m[k] = { kunci: k, tanggal: x.tanggal, no_bukti: b.no_bukti || 'Stok awal', pemasok: b.pihak || '', bukti_id: x.bukti_id || '', status: x.status === 'batal' ? 'dibatalkan' : 'aktif', total: 0, item: [] }; urut.push(m[k]); }
        m[k].total += Number(x.nilai) || 0; m[k].item.push({ nama: br.nama || '?', satuan: br.satuan || '', qty: Number(x.masuk), harga: Number(x.harga) || 0, nilai: Number(x.nilai) });
      });
      urut.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
      var hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25;
      return { baris: urut.slice((hal - 1) * per, hal * per), total: urut.length, hal: hal, per: per, total_nilai: urut.reduce(function (s, x) { return s + (x.status === 'aktif' ? x.total : 0); }, 0) };
    }
  });
  S.daftar('gerai.opname', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var b = ctx.db.get('BarangGerai', p.barang_id); S.wajib(b, 'Pilih barang.', 'barang_id');
      S.Periode.cekTerbuka(ctx, p.tanggal); S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan / hasil hitung fisik (minimal 5 huruf).', 'alasan');
      if (p.request_id && ctx.db.all('StokMutasi').some(function (m) { return m.ref_id === p.request_id; })) return { selisih: 0 };
      G.hitungBarang(ctx, [b.id]); b = ctx.db.get('BarangGerai', b.id);
      var fisik = Math.round(Number(String(p.qty_fisik).replace(',', '.')) * 100) / 100, stok = Number(b.stok) || 0, nilai = Number(b.nilai) || 0;
      S.wajib(isFinite(fisik) && fisik >= 0, 'Jumlah fisik tidak valid.', 'qty_fisik');
      var sel = Math.round((fisik - stok) * 100) / 100; S.wajib(sel !== 0, 'Jumlah fisik sama dengan stok di sistem — tidak ada yang perlu disesuaikan.', 'qty_fisik');
      var modeNilai = p.mode !== 'jumlah', v = 0, kode = kodePersediaan(ctx), bukti = null;
      if (modeNilai) {
        if (sel < 0) v = fisik === 0 ? nilai : (stok > 0 ? Math.round(nilai * -sel / stok) : 0);
        else v = stok > 0 && nilai > 0 ? Math.round(nilai * sel / stok) : 0;
        if (v > 0) {
          ctx._tundaBarang = true;
          try {
            bukti = J.posting(ctx, { jenis: 'BM', tanggal: p.tanggal, uraian: 'Stok opname ' + b.nama + ': ' + (sel < 0 ? 'kurang ' : 'lebih ') + String(Math.abs(sel)).replace('.', ',') + ' ' + (b.satuan || 'unit') + ' — ' + F.rapikan(p.alasan, 100), ref_modul: 'gerai_opname', ref_id: b.id, persetujuan_lengkap: !!p.persetujuan_lengkap,
              baris: sel < 0 ? [{ kode_akun: AK.HPP, debit: v, uraian: 'Selisih persediaan (opname) ' + b.nama }, { kode_akun: kode, kredit: v, ref_pembantu: b.id }] : [{ kode_akun: kode, debit: v, ref_pembantu: b.id }, { kode_akun: AK.HPP, kredit: v, uraian: 'Selisih persediaan (opname) ' + b.nama }] });
          } finally { ctx._tundaBarang = false; }
        }
      }
      ctx.db.insert('StokMutasi', [S.cap(ctx, { id: S.id(ctx, 'SM'), tanggal: p.tanggal, barang_id: b.id, masuk: sel > 0 ? sel : 0, keluar: sel < 0 ? -sel : 0, nilai: v, keterangan: 'Stok opname: ' + F.rapikan(p.alasan, 160) + (modeNilai ? '' : ' (jumlah saja, nilai tetap)'), ref_id: p.request_id || '', jenis: 'opname', bukti_id: bukti ? bukti.id : '', status: 'aktif', harga: 0 }, true)]);
      G.hitungBarang(ctx, [b.id]);
      S.audit(ctx, 'stok_opname', 'BarangGerai', b.id, { sistem: stok, fisik: fisik, selisih: sel, nilai: v, bukti: bukti ? bukti.no_bukti : '' });
      return { selisih: sel, nilai: v, no_bukti: bukti ? bukti.no_bukti : '' };
    }
  });
  S.daftar('gerai.kartuStok', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var b = ctx.db.get('BarangGerai', p.barang_id); S.wajib(b, 'Barang tidak ditemukan.');
      var bukti = S.Buku.petaBukti(ctx), q = 0, v = 0;
      var baris = ctx.db.all('StokMutasi').filter(function (m) { return m.barang_id === b.id; }).sort(kunci).map(function (m) {
        var aktif = m.status !== 'batal', masuk = Number(m.masuk) || 0, keluar = Number(m.keluar) || 0, n = Number(m.nilai) || 0;
        if (aktif) { q = Math.round((q + masuk - keluar) * 1000) / 1000; v += masuk ? n : -n; }
        return { tanggal: m.tanggal, jenis: m.jenis, jenis_label: JENIS_MUTASI[m.jenis] || m.jenis, keterangan: m.keterangan, masuk: masuk, keluar: keluar, nilai: n, sisa: q, status: aktif ? 'aktif' : 'dibatalkan', no_bukti: (bukti[m.bukti_id] || {}).no_bukti || '', bukti_id: m.bukti_id || '' };
      });
      return { barang: G.ringkasBarang(b), baris: baris.reverse(), kode_akun: kodePersediaan(ctx) };
    }
  });
}]);
