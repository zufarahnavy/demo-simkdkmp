/* =====================================================================
 * SIM KDKMP — logika-laporan.js  (PRD 5.9, 5.10; LKP K.64SPK14.048.2 & .039.2)
 * Jurnal Penyesuaian (penyisihan piutang A-10, bunga simpanan terutang),
 * Neraca Lajur, lima laporan keuangan (PHU, Posisi Keuangan, Perubahan
 * Ekuitas, Arus Kas metode langsung, CALK) beserta 5 uji keterkaitan,
 * Tutup Buku (jurnal penutup ke 3150, kunci periode, buka kembali), dan
 * Manajemen Likuiditas (rekap, 3 rasio, dana menganggur, simulasi).
 * Struktur baris awal mengikuti LKP; akun baru otomatis ikut tampil.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([76, function (S) {
  'use strict';
  var F = S.F, J = S.Jurnal, A = S.Akun, B = S.Buku, AK = S.AKUN, galat = S.galat;
  var KODE = { PIUTANG: '1130', PENYISIHAN: '1131', BEBAN_PENYISIHAN: '6300', BEBAN_BUNGA: '6400', UTANG_BUNGA: '2120', SHU: '3150' };
  var LABEL = {
<<<<<<< HEAD
    '4110': 'Partisipasi jasa pinjaman anggota', '4120': 'Partisipasi penjualan barang gerai', '4130': 'Penjualan barang gerai kepada non-anggota', '2130': 'Utang pajak', '5100': 'Harga pokok penjualan',
=======
    '4110': 'Partisipasi jasa pinjaman anggota', '4120': 'Partisipasi penjualan barang gerai', '5100': 'Harga pokok penjualan',
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    '6400': 'Beban bunga simpanan sukarela', '6200': 'Beban operasional', '6300': 'Beban penyisihan kerugian piutang',
    '1130': 'Piutang pinjaman anggota', '1131': 'Penyisihan kerugian piutang', '1140': 'Persediaan barang gerai', '1150': 'Aset tetap/inventaris',
    '2120': 'Utang bunga simpanan', '2110': 'Simpanan sukarela anggota', '3110': 'Simpanan pokok', '3120': 'Simpanan wajib', '3140': 'Modal hibah', '3150': 'SHU belum dibagi'
  };
<<<<<<< HEAD
  var URUT = ['1110', '1120', '1130', '1131', '1140', '1150', '2120', '2130', '2110', '3110', '3120', '3140', '3150', '4110', '4120', '4130', '5100', '6400', '6200', '6300'];
  var ARUS = {
    '2110+': 'Penerimaan simpanan sukarela', '2110-': 'Penarikan simpanan sukarela', '1130-': 'Penyaluran pinjaman kepada anggota', '1130+': 'Penerimaan angsuran pokok pinjaman',
    '4110+': 'Penerimaan jasa pinjaman', '4120+': 'Penerimaan penjualan gerai', '4130+': 'Penerimaan penjualan kepada non-anggota', '2130-': 'Pembayaran utang pajak', '1140-': 'Pembelian persediaan', '1140+': 'Penerimaan dari persediaan',
=======
  var URUT = ['1110', '1120', '1130', '1131', '1140', '1150', '2120', '2110', '3110', '3120', '3140', '3150', '4110', '4120', '5100', '6400', '6200', '6300'];
  var ARUS = {
    '2110+': 'Penerimaan simpanan sukarela', '2110-': 'Penarikan simpanan sukarela', '1130-': 'Penyaluran pinjaman kepada anggota', '1130+': 'Penerimaan angsuran pokok pinjaman',
    '4110+': 'Penerimaan jasa pinjaman', '4120+': 'Penerimaan penjualan gerai', '1140-': 'Pembelian persediaan', '1140+': 'Penerimaan dari persediaan',
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    '6200-': 'Pembayaran beban operasional', '6400-': 'Pembayaran bunga simpanan sukarela', '2120-': 'Pembayaran bunga simpanan terutang',
    '1150-': 'Pembelian aset tetap', '1150+': 'Penjualan aset tetap', '3110+': 'Penerimaan simpanan pokok', '3110-': 'Pengembalian simpanan pokok',
    '3120+': 'Penerimaan simpanan wajib', '3120-': 'Pengembalian simpanan wajib', '3140+': 'Penerimaan modal hibah', '3140-': 'Pengembalian modal hibah', '3150-': 'Pembagian SHU'
  };
<<<<<<< HEAD
  var URUT_ARUS = ['2110+', '2110-', '1130-', '1130+', '4110+', '4120+', '4130+', '1140-', '1140+', '6200-', '6400-', '2120-', '1150-', '1150+', '3110+', '3120+', '3140+', '3110-', '3120-', '3140-', '3150-'];
=======
  var URUT_ARUS = ['2110+', '2110-', '1130-', '1130+', '4110+', '4120+', '1140-', '1140+', '6200-', '6400-', '2120-', '1150-', '1150+', '3110+', '3120+', '3140+', '3110-', '3120-', '3140-', '3150-'];
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  var KELOMPOK_ARUS = { operasi: 'Arus kas dari kegiatan operasi', investasi: 'Arus kas dari kegiatan investasi', pendanaan: 'Arus kas dari kegiatan pendanaan' };

  function bulat2(x) { return Math.round(x * 100) / 100; }
  function urut(a, b) { var i = URUT.indexOf(a.kode), j = URUT.indexOf(b.kode); i = i < 0 ? 999 : i; j = j < 0 ? 999 : j; return i !== j ? i - j : (a.kode < b.kode ? -1 : 1); }
  function label(a) { return LABEL[a.kode] || a.nama; }
  function nol() { return { awal: 0, ud: 0, uk: 0, sad: 0, sak: 0, pd: 0, pk: 0, td: 0, tk: 0 }; }
  function isLaba(a) { return a.kategori === 'pendapatan' || a.kategori === 'beban'; }
  function akunTampil(ctx, ag, filter) { return ctx.db.all('COA').filter(function (a) { return (Number(a.aktif) === 1 || ag[a.kode]) && filter(a); }).sort(urut); }

  /* bukti dibatalkan berpasangan (asal nonaktif + jurnal pembaliknya) tidak tampil sebagai arus/mutasi bruto */
  function setBatal(ctx) {
    var m = {}, bukti = B.petaBukti(ctx);
    Object.keys(bukti).forEach(function (id) {
      var b = bukti[id]; if (b.status === 'nonaktif') m[id] = 1;
      if (b.koreksi_dari && /^Pembatalan /.test(b.uraian) && bukti[b.koreksi_dari] && bukti[b.koreksi_dari].status === 'nonaktif') m[id] = 1;
    });
    return m;
  }
  /* mutasi bersih per akun per bukti dalam rentang (tanpa saldo awal, penutup, dan pasangan batal) */
  function mutasiPerBukti(ctx, dari, sampai) {
    var bukti = B.petaBukti(ctx), batal = setBatal(ctx), m = {};
    J.barisAktif(ctx).forEach(function (x) {
      if (x.tanggal < dari || x.tanggal > sampai || batal[x.bukti_id]) return;
      var b = bukti[x.bukti_id]; if (!b || b.kelompok === 'saldo_awal' || b.kelompok === 'penutup') return;
      var o = m[x.bukti_id] || (m[x.bukti_id] = { b: b, net: {} }); o.net[x.kode_akun] = (o.net[x.kode_akun] || 0) + (Number(x.debit) || 0) - (Number(x.kredit) || 0);
    });
    return Object.keys(m).map(function (k) { return m[k]; });
  }

  var L = S.Laporan = {
    KODE: KODE,
    /* ---------- PHU (rentang, tanpa jurnal penutup) ---------- */
    phu: function (ctx, ag) {
      function mut(k) { var o = ag[k] || nol(); return o.ud + o.pd - o.uk - o.pk; }
      var pend = akunTampil(ctx, ag, function (a) { return a.kategori === 'pendapatan'; }), hpp = akunTampil(ctx, ag, function (a) { return a.kategori === 'beban' && /^5/.test(a.kode); }),
        beban = akunTampil(ctx, ag, function (a) { return a.kategori === 'beban' && !/^5/.test(a.kode); });
      var bruto = 0, tH = 0, tB = 0, peredaran = 0, baris = [];
      pend.forEach(function (a) { var v = -mut(a.kode); bruto += v; if (Number(a.objek_peredaran) === 1) peredaran += v; baris.push({ kode: a.kode, label: label(a), nilai: v }); });
      baris.push({ label: 'Jumlah partisipasi bruto', nilai: bruto, k: 'sub' });
      hpp.forEach(function (a) { var v = mut(a.kode); tH += v; baris.push({ kode: a.kode, label: label(a), nilai: -v }); });
      var neto = bruto - tH; baris.push({ label: 'Partisipasi neto', nilai: neto, k: 'sub' });
      beban.forEach(function (a) { var v = mut(a.kode); tB += v; baris.push({ kode: a.kode, label: label(a), nilai: -v }); });
      var shu = neto - tB; baris.push({ label: 'SHU sebelum pajak', nilai: shu, k: 'tot' });
      return { baris: baris, bruto: bruto, hpp: tH, neto: neto, beban: tB, shu: shu, peredaran_bruto: peredaran };
    },
    /* ---------- Posisi Keuangan (per tanggal akhir) ---------- */
    posisi: function (ctx, ag) {
      function akhir(k) { var o = ag[k] || nol(); return o.awal + o.ud + o.sad + o.pd + o.td - o.uk - o.sak - o.pk - o.tk; }
      var semua = akunTampil(ctx, ag, function () { return true; }), baris = [], kas = 0, rincianKas = [], tA = 0, tL = 0, tE = 0, labaBerjalan = 0;
      semua.forEach(function (a) { if (isLaba(a)) labaBerjalan += -akhir(a.kode); });
      baris.push({ label: 'Aset', k: 'judul' });
      semua.filter(function (a) { return a.kategori === 'aset' && a.tipe_kas; }).forEach(function (a) { var v = akhir(a.kode); kas += v; rincianKas.push({ kode: a.kode, label: a.nama, nilai: v }); });
      baris.push({ label: 'Kas dan setara kas', nilai: kas, rincian: rincianKas }); tA += kas;
      semua.filter(function (a) { return a.kategori === 'aset' && !a.tipe_kas; }).forEach(function (a) { var v = akhir(a.kode); tA += v; baris.push({ kode: a.kode, label: label(a), nilai: v, kontra: a.saldo_normal === 'K' }); });
      baris.push({ label: 'Total aset', nilai: tA, k: 'tot' });
      baris.push({ label: 'Liabilitas', k: 'judul' });
      semua.filter(function (a) { return a.kategori === 'liabilitas'; }).forEach(function (a) { var v = -akhir(a.kode); tL += v; baris.push({ kode: a.kode, label: label(a), nilai: v }); });
      baris.push({ label: 'Total liabilitas', nilai: tL, k: 'sub' });
      baris.push({ label: 'Ekuitas', k: 'judul' });
      semua.filter(function (a) { return a.kategori === 'ekuitas'; }).forEach(function (a) { var v = -akhir(a.kode); tE += v; baris.push({ kode: a.kode, label: label(a), nilai: v }); });
      tE += labaBerjalan; baris.push({ label: 'SHU tahun berjalan', nilai: labaBerjalan, laba: true });
      baris.push({ label: 'Total ekuitas', nilai: tE, k: 'sub' });
      baris.push({ label: 'Total liabilitas dan ekuitas', nilai: tL + tE, k: 'tot' });
      return { baris: baris, kas: kas, rincian_kas: rincianKas, total_aset: tA, total_liabilitas: tL, total_ekuitas: tE, total_le: tL + tE, shu_berjalan: labaBerjalan };
    },
    /* ---------- Perubahan Ekuitas (rentang) ---------- */
    ekuitas: function (ctx, ag, mpb, shuPeriode) {
      var ekAkun = akunTampil(ctx, ag, function (a) { return a.kategori === 'ekuitas' && a.kode !== KODE.SHU; });
      var kolom = ekAkun.map(function (a) { return { kode: a.kode, label: LABEL[a.kode] ? LABEL[a.kode].replace(/^\w/, function (c) { return c.toUpperCase(); }) : a.nama }; }).concat([{ kode: 'SHU', label: 'SHU' }]);
      var idx = {}; kolom.forEach(function (k, i) { idx[k.kode] = i; });
      function vektor() { return kolom.map(function () { return 0; }); }
      var awal = vektor();
      ctx.db.all('COA').forEach(function (a) {
        var o = ag[a.kode] || nol(), v = -(o.awal + o.sad - o.sak), col = a.kode === KODE.SHU || isLaba(a) ? idx.SHU : (a.kategori === 'ekuitas' ? idx[a.kode] : undefined);
        if (col !== undefined) awal[col] += v;
      });
      var baris = {}, urutan = [];
      function tambah(key, lbl, col, v) { if (!baris[key]) { baris[key] = { label: lbl, nilai: vektor() }; urutan.push(key); } baris[key].nilai[col] += v; }
      ['setoran', 'hibah'].forEach(function (k) { baris[k] = { label: k === 'setoran' ? 'Setoran simpanan anggota' : 'Penerimaan hibah', nilai: vektor() }; urutan.push(k); });
      mpb.forEach(function (o) {
        Object.keys(o.net).forEach(function (kode) {
          var a = A.get(ctx, kode); if (!a || a.kategori !== 'ekuitas') return;
          var v = -o.net[kode]; if (!v) return;
          var col = kode === KODE.SHU ? idx.SHU : idx[kode]; if (col === undefined) return;
          var simp = a.pembantu === 'pokok' || a.pembantu === 'wajib';
          if (kode === KODE.SHU) tambah(v > 0 ? 'shu_tambah' : 'shu_bagi', v > 0 ? 'Penambahan SHU belum dibagi' : 'Pembagian SHU', col, v);
          else if (simp) tambah(v > 0 ? 'setoran' : 'pengembalian', v > 0 ? 'Setoran simpanan anggota' : 'Pengembalian simpanan anggota', col, v);
          else if (kode === AK.HIBAH) tambah(v > 0 ? 'hibah' : 'hibah_kurang', v > 0 ? 'Penerimaan hibah' : 'Pengurangan modal hibah', col, v);
          else tambah((v > 0 ? 'tambah_' : 'kurang_') + kode, (v > 0 ? 'Penambahan ' : 'Pengurangan ') + a.nama.toLowerCase(), col, v);
        });
      });
      tambah('shu', 'SHU tahun berjalan', idx.SHU, shuPeriode);
      var akhir = awal.slice(), out = [{ label: 'Saldo awal', nilai: awal.concat([awal.reduce(function (x, y) { return x + y; }, 0)]), k: 'sub' }];
      urutan.forEach(function (k) {
        var r = baris[k]; r.nilai.forEach(function (v, i) { akhir[i] += v; });
        out.push({ label: r.label, nilai: r.nilai.concat([r.nilai.reduce(function (x, y) { return x + y; }, 0)]) });
      });
      var total = akhir.reduce(function (x, y) { return x + y; }, 0);
      out.push({ label: 'Saldo akhir', nilai: akhir.concat([total]), k: 'tot' });
      return { kolom: kolom.concat([{ kode: 'JML', label: 'Jumlah' }]), baris: out, total_awal: awal.reduce(function (x, y) { return x + y; }, 0), total_akhir: total };
    },
    /* ---------- Arus Kas metode langsung (rentang) ---------- */
    arusKas: function (ctx, ag, mpb) {
      var pos = {}, kasAwal = 0;
      ctx.db.all('COA').forEach(function (a) { if (a.tipe_kas) { var o = ag[a.kode] || nol(); kasAwal += o.awal + o.sad - o.sak; } });
      mpb.forEach(function (o) {
        var kasNet = 0, efek = [];
        Object.keys(o.net).forEach(function (kode) { if (A.isKas(ctx, kode)) kasNet += o.net[kode]; else if (o.net[kode]) efek.push({ kode: kode, v: -o.net[kode] }); });
        if (!kasNet) return;
        /* pasangan non-kas yang saling meniadakan (mis. HPP ↔ persediaan) tidak memengaruhi kas */
        efek.forEach(function (x) { if (!x.v) return; var lawan = efek.filter(function (y) { return y !== x && y.v === -x.v; })[0]; if (lawan) { x.v = 0; lawan.v = 0; } });
        efek = efek.filter(function (x) { return x.v; });
        var arah = kasNet > 0 ? 1 : -1, searah = efek.filter(function (x) { return x.v * arah > 0; }), lawan2 = efek.filter(function (x) { return x.v * arah < 0; });
        if (lawan2.length) {                                        // sisa non-kas berlawanan: kurangi secara proporsional
          var tS = searah.reduce(function (s, x) { return s + x.v; }, 0), sisa = 0;
          searah.forEach(function (x, i) { var v = i === searah.length - 1 ? kasNet - sisa : Math.round(x.v / tS * kasNet); sisa += v; x.v = v; });
          efek = searah;
        }
        efek.forEach(function (x) {
          var key = x.kode + (x.v > 0 ? '+' : '-'), a = A.get(ctx, x.kode) || { nama: x.kode, kelompok_arus_kas: '' };
          var kel = KELOMPOK_ARUS[a.kelompok_arus_kas] ? a.kelompok_arus_kas : 'operasi';
          var p = pos[key] || (pos[key] = { key: key, kode: x.kode, kel: kel, label: ARUS[key] || ((x.v > 0 ? 'Penerimaan ' : 'Pembayaran ') + a.nama.toLowerCase()), nilai: 0 });
          p.nilai += x.v;
        });
      });
      var baris = [], sub = {}, naik = 0;
      ['operasi', 'investasi', 'pendanaan'].forEach(function (kel) {
        baris.push({ label: KELOMPOK_ARUS[kel], k: 'judul' });
        var isi = Object.keys(pos).map(function (k) { return pos[k]; }).filter(function (p) { return p.kel === kel; })
          .sort(function (a, b) { var i = URUT_ARUS.indexOf(a.key), j = URUT_ARUS.indexOf(b.key); i = i < 0 ? 999 : i; j = j < 0 ? 999 : j; return i !== j ? i - j : (a.key < b.key ? -1 : 1); });
        var t = 0; isi.forEach(function (p) { t += p.nilai; baris.push({ kode: p.kode, label: p.label, nilai: p.nilai }); });
        if (!isi.length) baris.push({ label: 'Tidak ada transaksi', nilai: null, kosong: true });
        sub[kel] = t; naik += t;
        baris.push({ label: 'Jumlah arus kas ' + kel, nilai: t, k: 'sub' });
      });
      baris.push({ label: (naik < 0 ? 'Penurunan' : 'Kenaikan') + ' kas dan setara kas', nilai: naik, k: 'sub' });
      baris.push({ label: 'Saldo awal kas dan setara kas', nilai: kasAwal });
      baris.push({ label: 'Saldo akhir kas dan setara kas', nilai: kasAwal + naik, k: 'tot' });
      return { baris: baris, operasi: sub.operasi, investasi: sub.investasi, pendanaan: sub.pendanaan, kenaikan: naik, saldo_awal: kasAwal, saldo_akhir: kasAwal + naik };
    },
    /* ---------- Neraca Lajur: sebelum penyesuaian, penyesuaian, sesudah (rentang) ---------- */
    lajur: function (ctx, ag) {
      var baris = [], t = { sd: 0, sk: 0, pd: 0, pk: 0, ad: 0, ak: 0 }, labaLalu = 0, shu = 0;
      function dk(v) { return { d: v > 0 ? v : 0, k: v < 0 ? -v : 0 }; }
      akunTampil(ctx, ag, function () { return true; }).forEach(function (a) {
        var o = ag[a.kode] || nol(), laba = isLaba(a), sbl = (laba ? 0 : o.awal) + o.ud + o.sad - o.uk - o.sak, pny = o.pd - o.pk;
        if (laba) { labaLalu += o.awal; shu += -(sbl + pny); }
        var s1 = dk(sbl), s2 = dk(pny), s3 = dk(sbl + pny);
        t.sd += s1.d; t.sk += s1.k; t.pd += s2.d; t.pk += s2.k; t.ad += s3.d; t.ak += s3.k;
        baris.push({ kode: a.kode, nama: a.nama, kategori: a.kategori, sd: s1.d, sk: s1.k, pd: s2.d, pk: s2.k, ad: s3.d, ak: s3.k });
      });
      if (labaLalu) {                                               // SHU periode lalu yang belum ditutup → baris ekuitas sementara
        var x = dk(labaLalu); t.sd += x.d; t.sk += x.k; t.ad += x.d; t.ak += x.k;
        baris.push({ kode: '', nama: 'SHU periode sebelumnya (belum ditutup)', kategori: 'ekuitas', sd: x.d, sk: x.k, pd: 0, pk: 0, ad: x.d, ak: x.k });
      }
      return { baris: baris, total: t, shu: shu, seimbang: t.sd === t.sk && t.pd === t.pk && t.ad === t.ak };
    },
    calkDraf: function (ctx, rg, hasil) {
      var prof = S.setelan(ctx, 'profil'), lap = S.setelan(ctx, 'laporan'), ag = hasil._ag;
      var punyaPiutang = !!(ag[KODE.PIUTANG] && (ag[KODE.PIUTANG].ud || ag[KODE.PIUTANG].awal)), punyaGerai = !!(ag['4120'] && ag['4120'].uk);
      var kas = hasil.posisi.rincian_kas.map(function (r) { return r.label + ' ' + F.rupiah(r.nilai); });
      return [
        { bagian: 1, judul: 'Informasi umum', isi: prof.nama + ' berkedudukan di ' + prof.alamat + '. Koperasi menjalankan kegiatan simpanan anggota' + (punyaPiutang ? ', pinjaman kepada anggota' : '') + (punyaGerai ? ', serta gerai barang kebutuhan anggota' : '') + '. Laporan keuangan ini mencakup periode ' + F.tanggal(rg.dari, 'panjang') + ' sampai dengan ' + F.tanggal(rg.sampai, 'panjang') + '.' },
        { bagian: 2, judul: 'Dasar penyusunan', isi: 'Laporan keuangan disusun berdasarkan ' + (lap.dasar || 'SAK EMKM') + ' dengan dasar akrual, kecuali laporan arus kas yang disusun dengan metode langsung, dan disajikan dalam Rupiah. Laporan terdiri atas Laporan Perhitungan Hasil Usaha, Laporan Posisi Keuangan, Laporan Perubahan Ekuitas, Laporan Arus Kas, dan Catatan atas Laporan Keuangan.' },
        { bagian: 3, judul: 'Kebijakan akuntansi', isi: 'Piutang pinjaman anggota disajikan sebesar sisa pokok dikurangi penyisihan kerugian piutang ' + String(lap.penyisihan_pct).replace('.', ',') + '% dari sisa piutang. Persediaan dicatat sebesar harga beli dan harga pokok penjualan diakui saat barang terjual. Pendapatan dan beban diakui saat terjadi atau terutang. Aset tetap/inventaris dicatat sebesar harga perolehan tanpa penyusutan. Simpanan pokok dan simpanan wajib disajikan sebagai ekuitas, sedangkan simpanan sukarela sebagai liabilitas.' },
        { bagian: 4, judul: 'Rincian pos kas dan setara kas', isi: 'Kas dan setara kas per ' + F.tanggal(rg.sampai, 'panjang') + ' sebesar ' + F.rupiah(hasil.posisi.kas) + (kas.length ? ', terdiri atas ' + kas.join(' dan ') : '') + ', sesuai buku kas dan rekening koran.' },
        { bagian: 5, judul: 'Penjelasan lain (pajak)', isi: 'SHU sebelum pajak periode ini sebesar ' + F.rupiah(hasil.phu.shu) + ' dengan peredaran bruto ' + F.rupiah(hasil.phu.peredaran_bruto) + '.' + (prof.tahun_terdaftar_pajak ? ' Koperasi terdaftar sebagai wajib pajak sejak tahun ' + prof.tahun_terdaftar_pajak + '.' : '') + ' Pajak penghasilan dihitung dan dilaporkan sesuai ketentuan perpajakan yang berlaku bagi koperasi; laporan ini menyajikan SHU sebelum pajak.' }
      ];
    },
    /* semua laporan untuk satu rentang + 5 uji keterkaitan */
    hitung: function (ctx, dari, sampai) {
      var ag = B.agregat(ctx, dari, sampai), mpb = mutasiPerBukti(ctx, dari, sampai);
      var phu = L.phu(ctx, ag), posisi = L.posisi(ctx, ag), ek = L.ekuitas(ctx, ag, mpb, phu.shu), ak = L.arusKas(ctx, ag, mpb), lajur = L.lajur(ctx, ag);
      function uji(no, teks, a, b) { return { no: no, uji: teks, nilai1: a, nilai2: b, cocok: a === b, selisih: a - b }; }
      var u = [
        uji(1, 'Total aset = total liabilitas + ekuitas', posisi.total_aset, posisi.total_le),
        uji(2, 'Kas dan setara kas di Posisi Keuangan = saldo akhir Arus Kas', posisi.kas, ak.saldo_akhir),
        uji(3, 'Total ekuitas di Posisi Keuangan = saldo akhir Perubahan Ekuitas', posisi.total_ekuitas, ek.total_akhir),
        uji(4, 'SHU pada Neraca Lajur = SHU pada PHU', lajur.shu, phu.shu),
        uji(5, 'Jumlah Debit = jumlah Kredit pada Neraca Lajur sesudah penyesuaian', lajur.total.ad, lajur.total.ak)
      ];
      return { _ag: ag, phu: phu, posisi: posisi, ekuitas: ek, aruskas: ak, lajur: lajur, uji: u, uji_lolos: u.every(function (x) { return x.cocok; }) };
    },
    calk: function (ctx, rg, hasil) {
      var th = String(S.Periode.tahunBuku(ctx, rg.sampai)), draf = L.calkDraf(ctx, rg, hasil), simpan = {};
      ctx.db.all('CALK').forEach(function (c) { if (String(c.tahun_buku) === th && c.isi) simpan[c.bagian] = c; });
      return draf.map(function (d) { var s = simpan[d.bagian]; return { bagian: d.bagian, judul: d.judul, isi: s ? s.isi : d.isi, draf: d.isi, disunting: !!s }; });
    },
    rentang: function (ctx, p) {
      var rg = B.rentang(ctx, p), th = S.Periode.tahunBuku(ctx, rg.sampai), row = ctx.db.get('Periode', String(th));
      rg.tahun_buku = th; rg.status = row ? row.status : 'terbuka'; return rg;
    }
  };

  /* ================= Laporan keuangan ================= */
  S.daftar('lap.keuangan', {
    roles: ['bendahara', 'pengurus'], modul: 'laporan', fn: function (ctx, p) {
      var rg = L.rentang(ctx, p), h = L.hitung(ctx, rg.dari, rg.sampai);
      return { dari: rg.dari, sampai: rg.sampai, tahun_buku: rg.tahun_buku, status_periode: rg.status, phu: h.phu, posisi: h.posisi, ekuitas: h.ekuitas, aruskas: h.aruskas,
        lajur: { total: h.lajur.total, shu: h.lajur.shu, seimbang: h.lajur.seimbang }, uji: h.uji, uji_lolos: h.uji_lolos, calk: L.calk(ctx, rg, h), profil: S.setelan(ctx, 'profil') };
    }
  });
  S.daftar('lap.neracaLajur', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var rg = L.rentang(ctx, p), lj = L.lajur(ctx, B.agregat(ctx, rg.dari, rg.sampai));
      return { dari: rg.dari, sampai: rg.sampai, tahun_buku: rg.tahun_buku, status_periode: rg.status, baris: lj.baris, total: lj.total, shu: lj.shu, seimbang: lj.seimbang };
    }
  });
  S.daftar('calk.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var th = String(Number(p.tahun_buku) || S.Periode.tahunBuku(ctx, ctx.hariIni)), bagian = Number(p.bagian);
      S.wajib(bagian >= 1 && bagian <= 5, 'Bagian CALK tidak dikenal.');
      var ada = ctx.db.all('CALK').filter(function (c) { return String(c.tahun_buku) === th && Number(c.bagian) === bagian; })[0];
      if (p.kembalikan) { if (ada) ctx.db.update('CALK', ada.id, S.cap(ctx, { isi: '' })); S.audit(ctx, 'ubah', 'CALK', th + '/' + bagian, { kembali_ke_draf: true }); return { bagian: bagian }; }
      var isi = F.rapikan(p.isi, 2000); S.wajib(isi.length >= 10, 'Isi CALK terlalu pendek.', 'isi');
      if (ada) ctx.db.update('CALK', ada.id, S.cap(ctx, { isi: isi })); else ctx.db.insert('CALK', [S.cap(ctx, { id: S.id(ctx, 'CL'), tahun_buku: th, bagian: bagian, isi: isi }, true)]);
      S.audit(ctx, 'ubah', 'CALK', th + '/' + bagian, { panjang: isi.length });
      return { bagian: bagian };
    }
  });

  /* ================= Jurnal Penyesuaian ================= */
  function infoPenyesuaian(ctx, th) {
    var rg = S.Periode.rentang(ctx, th), m = B.saldoPer(ctx, rg.selesai), lap = S.setelan(ctx, 'laporan'), pct = Number(lap.penyisihan_pct) || 0;
    var piutang = A.get(ctx, KODE.PIUTANG) ? (m[KODE.PIUTANG] || 0) : 0, ada = A.get(ctx, KODE.PENYISIHAN) ? -(m[KODE.PENYISIHAN] || 0) : 0;
    var target = Math.round(piutang * pct / 100), usulan = target - ada;
    return { rg: rg, pct: pct, sisa_piutang: piutang, penyisihan_ada: ada, target: target, usulan: usulan, utang_bunga: A.get(ctx, KODE.UTANG_BUNGA) ? -(m[KODE.UTANG_BUNGA] || 0) : 0 };
  }
  S.daftar('penyesuaian.data', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var th = Number(p.tahun) || S.Periode.tahunBuku(ctx, ctx.hariIni), inf = infoPenyesuaian(ctx, th), row = ctx.db.get('Periode', String(th));
      var bukti = ctx.db.all('Bukti').filter(function (b) { return b.kelompok === 'penyesuaian' && b.tanggal >= inf.rg.mulai && b.tanggal <= inf.rg.selesai; })
        .sort(function (a, b) { return a.tanggal === b.tanggal ? (a.dibuat_pada < b.dibuat_pada ? -1 : 1) : (a.tanggal < b.tanggal ? -1 : 1); })
        .map(function (b) { return { id: b.id, no_bukti: b.no_bukti, tanggal: b.tanggal, uraian: b.uraian, total: Number(b.total), status: b.status }; });
      var tahunList = []; var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai;
      if (mulai) for (var t = S.Periode.tahunBuku(ctx, mulai); t <= S.Periode.tahunBuku(ctx, ctx.hariIni) + 0; t++) tahunList.push(t);
      return { tahun: th, tahun_list: tahunList, mulai: inf.rg.mulai, selesai: inf.rg.selesai, status_periode: row ? row.status : 'terbuka',
        penyisihan: { pct: inf.pct, sisa_piutang: inf.sisa_piutang, penyisihan_ada: inf.penyisihan_ada, target: inf.target, usulan: inf.usulan, ada_akun: !!A.get(ctx, KODE.PENYISIHAN) && !!A.get(ctx, KODE.BEBAN_PENYISIHAN) },
        bunga: { utang_bunga: inf.utang_bunga, ada_akun: !!A.get(ctx, KODE.UTANG_BUNGA) && !!A.get(ctx, KODE.BEBAN_BUNGA) }, bukti: bukti };
    }
  });
  S.daftar('penyesuaian.posting', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var th = Number(p.tahun) || S.Periode.tahunBuku(ctx, ctx.hariIni), inf = infoPenyesuaian(ctx, th), tgl = F.isTanggal(p.tanggal) ? p.tanggal : inf.rg.selesai;
      S.wajib(tgl >= inf.rg.mulai && tgl <= inf.rg.selesai, 'Tanggal penyesuaian harus di dalam tahun buku ' + th + '.', 'tanggal');
      var dok = F.rapikan(p.dokumen, 160), baris, uraian;
      if (p.jenis === 'penyisihan') {
        var v = inf.usulan; S.wajib(v !== 0, 'Penyisihan sudah sesuai: ' + inf.pct + '% × sisa piutang ' + F.rupiah(inf.sisa_piutang) + ' = ' + F.rupiah(inf.target) + '.');
        baris = v > 0 ? [{ kode_akun: KODE.BEBAN_PENYISIHAN, debit: v }, { kode_akun: KODE.PENYISIHAN, kredit: v }] : [{ kode_akun: KODE.PENYISIHAN, debit: -v }, { kode_akun: KODE.BEBAN_PENYISIHAN, kredit: -v }];
        uraian = 'Penyisihan kerugian piutang ' + String(inf.pct).replace('.', ',') + '% × sisa piutang ' + F.rupiah(inf.sisa_piutang) + (inf.penyisihan_ada ? ' (dikurangi penyisihan yang ada ' + F.rupiah(inf.penyisihan_ada) + ')' : '');
        dok = dok || 'Daftar piutang pinjaman anggota';
      } else if (p.jenis === 'bunga') {
        var n = F.bulat(p.nominal); S.wajib(n > 0, 'Isi bunga simpanan sukarela yang terutang.', 'nominal');
        baris = [{ kode_akun: KODE.BEBAN_BUNGA, debit: n }, { kode_akun: KODE.UTANG_BUNGA, kredit: n }];
        uraian = 'Bunga simpanan sukarela tahun ' + th + ' yang terutang dan belum dibayar'; dok = dok || 'Daftar simpanan sukarela anggota';
      } else throw galat('VALIDATION', 'Jenis penyesuaian tidak dikenal. Penyesuaian lain dicatat lewat Jurnal Umum (kelompok Penyesuaian).');
      var b = J.posting(ctx, { jenis: 'BM', kelompok: 'penyesuaian', tanggal: tgl, uraian: uraian + '. Dokumen sumber: ' + dok, pihak: 'Bendahara', baris: baris, persetujuan_lengkap: !!p.persetujuan_lengkap, request_id: p.request_id });
      return { id: b.id, no_bukti: b.no_bukti, total: Number(b.total) };
    }
  });

  /* ================= Tutup Buku (FR-9.1–9.3) ================= */
  function saldoLaba(ctx, rg) {
    var ag = B.agregat(ctx, '', rg.selesai), out = [];
    ctx.db.all('COA').forEach(function (a) { if (!isLaba(a)) return; var o = ag[a.kode] || nol(), v = o.ud + o.sad + o.pd + o.td - o.uk - o.sak - o.pk - o.tk; if (v) out.push({ kode: a.kode, mentah: v }); });
    return out;
  }
  function statusTahun(ctx, th, semuaTahun) {
    var rg = S.Periode.rentang(ctx, th), row = ctx.db.get('Periode', String(th)), bukti = ctx.db.all('Bukti').filter(function (b) { return b.tanggal >= rg.mulai && b.tanggal <= rg.selesai && b.status !== 'dihapus'; });
    var belum = bukti.filter(function (b) { return b.status === 'posted' && Number(b.persetujuan_lengkap) !== 1 && b.kelompok !== 'saldo_awal'; }).length;
    var inf = infoPenyesuaian(ctx, th), ditutup = !!(row && row.status === 'ditutup'), syarat = [], catatan = [];
    var sebelum = semuaTahun.filter(function (t) { return t < th; }), terbukaSebelum = sebelum.filter(function (t) { var r = ctx.db.get('Periode', String(t)); return !(r && r.status === 'ditutup'); });
    var shu = L.phu(ctx, B.agregat(ctx, rg.mulai, rg.selesai)).shu;
    if (!ditutup) {
      if (rg.selesai > ctx.hariIni) syarat.push('Tahun buku belum berakhir (sampai ' + F.tanggal(rg.selesai, 'panjang') + ').');
      if (terbukaSebelum.length) syarat.push('Tutup dulu tahun buku ' + terbukaSebelum.join(', ') + '.');
      if (inf.usulan) catatan.push('Penyisihan piutang belum sesuai (usulan ' + F.rupiah(inf.usulan) + ').');
      if (belum) catatan.push(belum + ' bukti belum lengkap persetujuannya.');
      B.akunPembantu(ctx).forEach(function (x) { var r = B.rekap(ctx, x.kode, rg.selesai); if (r.selisih) catatan.push('Kartu ' + x.nama + ' selisih ' + F.rupiah(r.selisih) + ' dengan buku besar.'); });
    }
    var penutup = ctx.db.all('Bukti').filter(function (b) { return b.kelompok === 'penutup' && b.status === 'posted' && b.tanggal >= rg.mulai && b.tanggal <= rg.selesai; })[0];
    return { tahun: th, mulai: rg.mulai, selesai: rg.selesai, status: ditutup ? 'ditutup' : 'terbuka', ditutup_oleh: row ? row.ditutup_oleh : '', ditutup_pada: row ? row.ditutup_pada : '', alasan_buka: row ? row.alasan_buka : '',
      bukti: bukti.length, belum_lengkap: belum, shu: shu, usulan_penyisihan: inf.usulan, syarat: syarat, catatan: catatan, bisa_tutup: !ditutup && !syarat.length, penutup: penutup ? { id: penutup.id, no_bukti: penutup.no_bukti } : null };
  }
  function daftarTahun(ctx) {
    var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai, set = {};
    if (mulai) for (var t = S.Periode.tahunBuku(ctx, mulai); t <= S.Periode.tahunBuku(ctx, ctx.hariIni); t++) set[t] = 1;
    ctx.db.all('Periode').forEach(function (r) { if (/^\d{4}$/.test(String(r.tahun_buku))) set[Number(r.tahun_buku)] = 1; });
    return Object.keys(set).map(Number).sort();
  }
  S.daftar('tutup.data', {
    roles: ['bendahara'], fn: function (ctx) {
      var semua = daftarTahun(ctx);
      return { tahun: semua.slice().reverse().map(function (th) { return statusTahun(ctx, th, semua); }), hari_ini: ctx.hariIni };
    }
  });
  S.daftar('tutup.proses', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var th = Number(p.tahun), semua = daftarTahun(ctx); S.wajib(semua.indexOf(th) >= 0, 'Tahun buku tidak dikenal.');
      var st = statusTahun(ctx, th, semua); S.wajib(st.status !== 'ditutup', 'Tahun buku ' + th + ' sudah ditutup.'); S.wajib(!st.syarat.length, st.syarat.join(' '));
      var rg = S.Periode.rentang(ctx, th), laba = saldoLaba(ctx, rg), net = 0, bukti = null;
      if (laba.length) {
        var baris = laba.map(function (x) { net += x.mentah; return { kode_akun: x.kode, debit: x.mentah < 0 ? -x.mentah : 0, kredit: x.mentah > 0 ? x.mentah : 0 }; });
        if (net) baris.push({ kode_akun: KODE.SHU, debit: net > 0 ? net : 0, kredit: net < 0 ? -net : 0 });
        bukti = J.posting(ctx, { jenis: 'BM', kelompok: 'penutup', tanggal: rg.selesai, uraian: 'Jurnal penutup tahun buku ' + th + ': pendapatan dan beban dipindahkan ke SHU Belum Dibagi', pihak: 'Bendahara', baris: baris, persetujuan_lengkap: true, request_id: p.request_id });
      }
      var row = ctx.db.get('Periode', String(th)), patch = { status: 'ditutup', ditutup_oleh: ctx.user.id, ditutup_pada: ctx.waktu, alasan_buka: '' };
      if (row) ctx.db.update('Periode', String(th), S.cap(ctx, patch)); else ctx.db.insert('Periode', [S.cap(ctx, Object.assign({ tahun_buku: String(th), mulai: rg.mulai, selesai: rg.selesai }, patch), true)]);
      S.audit(ctx, 'tutup_buku', 'Periode', String(th), { shu: -net, penutup: bukti ? bukti.no_bukti : '' });
      return { tahun: th, shu: -net, no_bukti: bukti ? bukti.no_bukti : '' };
    }
  });
  S.daftar('tutup.buka', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var th = Number(p.tahun), row = ctx.db.get('Periode', String(th)), alasan = F.rapikan(p.alasan, 240);
      S.wajib(row && row.status === 'ditutup', 'Tahun buku ' + th + ' tidak dalam status ditutup.');
      S.wajib(alasan.length >= 10, 'Tuliskan alasan membuka kembali (minimal 10 huruf).', 'alasan');
      var sesudah = ctx.db.get('Periode', String(th + 1)); S.wajib(!(sesudah && sesudah.status === 'ditutup'), 'Buka dulu tahun buku ' + (th + 1) + '.');
      var rg = S.Periode.rentang(ctx, th), n = 0;
      ctx.db.update('Periode', String(th), S.cap(ctx, { status: 'terbuka', alasan_buka: alasan }));
      ctx.db.all('Bukti').filter(function (b) { return b.kelompok === 'penutup' && b.status === 'posted' && b.tanggal >= rg.mulai && b.tanggal <= rg.selesai; }).forEach(function (b) {
        J.gantiBaris(ctx, b, [], { status: 'dihapus', alasan: 'Periode dibuka kembali: ' + alasan, total: b.total }); J.statusDokumen(ctx, 'bukti', b.id, 'dibatalkan'); n++;
      });
      S.audit(ctx, 'buka_periode', 'Periode', String(th), { alasan: alasan, penutup_dibatalkan: n });
      return { tahun: th };
    }
  });

  /* ================= Likuiditas (FR-10.1–10.7) ================= */
  L.likuiditas = function (ctx, per) {
    var m = B.saldoPer(ctx, per), set = S.setelan(ctx, 'likuiditas'), coa = ctx.db.all('COA');
    var r = { kas: 0, bank: 0, aset_likuid: 0, piutang_bruto: 0, penyisihan: 0, persediaan: 0, aset_lancar: 0, utang_lancar: 0, total_aset: 0, total_liabilitas: 0, total_ekuitas: 0 };
    var produktif = [], sensitif = [], labaBerjalan = 0, kewajibanBunga = 0;
    coa.forEach(function (a) {
      var v = m[a.kode] || 0;
      if (a.kategori === 'aset') {
        r.total_aset += v; if (a.tipe_kas === 'kas') r.kas += v; if (a.tipe_kas === 'bank') r.bank += v;
        if (Number(a.likuid) === 1) r.aset_likuid += v; if (Number(a.lancar) === 1) r.aset_lancar += v;
        if (Number(a.produktif) === 1) { r.piutang_bruto += v; if (v) produktif.push({ kode: a.kode, nama: a.nama, nilai: v }); }
        if (a.saldo_normal === 'K' && Number(a.lancar) === 1) r.penyisihan += -v;
        if (a.pembantu === 'persediaan') r.persediaan += v;
      } else if (a.kategori === 'liabilitas') {
        r.total_liabilitas += -v; if (Number(a.lancar) === 1) r.utang_lancar += -v;
        if (Number(a.sensitif_jasa) === 1 && v) sensitif.push({ kode: a.kode, nama: a.nama, nilai: -v });
        if (Number(a.sensitif_jasa) === 1 && !a.pembantu) kewajibanBunga += -v;
      } else if (a.kategori === 'ekuitas') r.total_ekuitas += -v;
      else if (isLaba(a)) labaBerjalan += -v;
    });
    r.total_ekuitas += labaBerjalan; r.piutang_neto = r.piutang_bruto - r.penyisihan;
    var th = S.Periode.tahunBuku(ctx, per), rg = S.Periode.rentang(ctx, th), phu = L.phu(ctx, B.agregat(ctx, rg.mulai, per));
    r.partisipasi_bruto = phu.bruto; r.shu_sebelum_pajak = phu.shu;
    var batas = { cash: Number(set.batas_cash), current: Number(set.batas_current), quick: Number(set.batas_quick) }, ul = r.utang_lancar;
    function rasio(nilai, b, nama) { if (!(ul > 0)) return { nilai: null, batas: b, status: 'tidak_dapat', kesimpulan: 'Tidak dapat dihitung karena utang lancar nol.' }; var x = bulat2(nilai / ul * 100); return { nilai: x, batas: b, status: x > b ? 'aman' : 'kurang', kesimpulan: (x > b ? 'Di atas' : 'Di bawah') + ' batas ' + String(b).replace('.', ',') + '% — ' + (x > b ? (x >= b * 3 ? 'sangat likuid' : 'likuid') : 'perlu perhatian') + '.' }; }
    var ras = { cash: rasio(r.aset_likuid, batas.cash), current: rasio(r.aset_lancar, batas.current), quick: rasio(r.aset_lancar - r.persediaan, batas.quick) };
    var manual = (set.kewajiban_manual || []).filter(function (x) { return x && Number(x.jumlah) > 0; }), tManual = manual.reduce(function (a, x) { return a + Number(x.jumlah); }, 0);
    var skm = set.saldo_kas_minimum === null || set.saldo_kas_minimum === '' || set.saldo_kas_minimum === undefined ? null : Number(set.saldo_kas_minimum);
    var menganggur = skm === null ? null : r.aset_likuid - skm, kewajiban = kewajibanBunga + tManual, dipinjamkan = menganggur === null ? null : menganggur - kewajiban;
    var semuaAman = ['cash', 'current', 'quick'].every(function (k) { return ras[k].status === 'aman'; });
    var auto = {
      ringkasan: 'Per ' + F.tanggal(per, 'panjang') + ': aset likuid (Kas + Bank) ' + F.rupiah(r.aset_likuid) + ', utang lancar ' + F.rupiah(ul) + '. ' +
        (ul > 0 ? 'Cash ratio ' + F.persen(ras.cash.nilai, 2) + ', current ratio ' + F.persen(ras.current.nilai, 2) + ', quick ratio ' + F.persen(ras.quick.nilai, 2) + (semuaAman ? ' — ketiganya di atas batas.' : '.') : 'Rasio tidak dapat dihitung karena utang lancar nol.') +
        (menganggur !== null ? ' Dana menganggur ' + F.rupiah(menganggur) + '; dana yang dapat dipinjamkan ' + F.rupiah(dipinjamkan) + '.' : ''),
      evaluasi: semuaAman ? 'Likuiditas aman. ' + (menganggur !== null && menganggur > 0 ? 'Dana menganggur cukup besar sehingga sebagian dapat disalurkan sebagai pinjaman anggota agar produktif.' : '') :
        'Ada rasio di bawah batas. Perlu menambah aset likuid atau mengurangi utang lancar sebelum menyalurkan pinjaman baru.',
      usulan: dipinjamkan !== null && dipinjamkan > 0 ? 'Salurkan pinjaman paling banyak ' + F.rupiah(dipinjamkan) + ' secara bertahap dan pantau penarikan simpanan sukarela.' : 'Tetapkan saldo kas minimum, lalu evaluasi kembali dana yang dapat dipinjamkan.'
    };
    return { per: per, tahun_buku: th, rekap: r, rasio: ras, batas: batas, saldo_kas_minimum: skm, kewajiban_bunga: kewajibanBunga, kewajiban_manual: manual, kewajiban_1_bulan: kewajiban,
      dana_menganggur: menganggur, dana_dipinjamkan: dipinjamkan, produktif: produktif, sensitif: sensitif,
      kebijakan: { kebijakan_minimum: set.kebijakan_minimum, dasar: set.dasar, dokumen_pendukung: set.dokumen_pendukung, kebijakan_cadangan: set.kebijakan_cadangan, kebijakan_penghimpunan: set.kebijakan_penghimpunan, kebijakan_penempatan: set.kebijakan_penempatan },
      laporan: { ringkasan: set.ringkasan || auto.ringkasan, evaluasi: set.evaluasi || auto.evaluasi, usulan: set.usulan || auto.usulan, auto: auto, disunting: !!(set.ringkasan || set.evaluasi || set.usulan) } };
  };
  S.daftar('likuiditas.data', {
    roles: ['bendahara', 'pengurus'], modul: 'laporan', fn: function (ctx, p) {
      return L.likuiditas(ctx, F.isTanggal(p.per) ? p.per : ctx.hariIni);
    }
  });
  S.daftar('likuiditas.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var lama = S.setelan(ctx, 'likuiditas'), v = Object.assign({}, lama);
      function teks(k, n) { if (p[k] !== undefined) v[k] = F.rapikan(p[k], n || 600); }
      if (p.saldo_kas_minimum !== undefined) { if (p.saldo_kas_minimum === null || p.saldo_kas_minimum === '') v.saldo_kas_minimum = null; else { var s = F.bulat(p.saldo_kas_minimum); S.wajib(s >= 0, 'Saldo kas minimum tidak valid.', 'saldo_kas_minimum'); v.saldo_kas_minimum = s; } }
      ['batas_cash', 'batas_current', 'batas_quick'].forEach(function (k) { if (p[k] !== undefined) { var x = Number(String(p[k]).replace(',', '.')); S.wajib(x > 0 && x <= 1000, 'Batas rasio harus 0–1000%.', k); v[k] = x; } });
      if (p.kewajiban_manual !== undefined) v.kewajiban_manual = (p.kewajiban_manual || []).slice(0, 10).map(function (x) { return { uraian: F.rapikan(x.uraian, 120), jumlah: F.bulat(x.jumlah) }; }).filter(function (x) { return x.uraian && x.jumlah > 0; });
      ['kebijakan_minimum', 'dasar', 'dokumen_pendukung', 'kebijakan_cadangan', 'kebijakan_penghimpunan', 'kebijakan_penempatan', 'ringkasan', 'evaluasi', 'usulan'].forEach(function (k) { teks(k); });
      S.simpanSetelan(ctx, 'likuiditas', v); S.audit(ctx, 'ubah_setelan', 'Pengaturan', 'likuiditas', { saldo_kas_minimum: v.saldo_kas_minimum, batas: [v.batas_cash, v.batas_current, v.batas_quick] });
      return { ok: true };
    }
  });
}]);
