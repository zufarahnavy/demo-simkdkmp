/* =====================================================================
 * SIM KDKMP — demo-seed.js  (hanya mode demo & uji)
 * Membangun data contoh 12 bulan LEWAT AKSI BISNIS YANG SAMA dengan
 * aplikasi (setor, massal, kas, jurnal, koreksi), sehingga jurnal, saldo,
 * kwitansi, dan dashboard saling cocok. Nama & NIK adalah data rekaan.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([140, function (S) {
  'use strict';
  var F = S.F;
  var NAMA = ['Siti Aminah', 'Hendra Saputra', 'Rahmat Hidayat', 'Nurul Wahyuni', 'Budi Santoso', 'Dewi Lestari', 'Ahmad Fauzi', 'Siti Rahmawati', 'Andi Baso', 'Hasnah Daeng Ngai', 'Muhammad Rizal', 'Rina Marlina',
    'Syamsuddin', 'Fitriani', 'Abdul Rahman', 'Kartini', 'Agus Salim', 'Wahyuni Lestari', 'Irwan Setiawan', 'Sri Mulyani', 'Haryanto', 'Nur Aisyah', 'Darto', 'Yanto Prasetyo', 'Ratna Sari', 'Ilham Akbar',
    'Rosmiati', 'Fajar Nugroho', 'Hj. Murniati', 'Arief Budiman', 'Sumarni', 'Taufik Hidayat', 'Lina Marlina', 'Rusdi', 'Wati Susilawati', 'Ilyas', 'Mardiana', 'Sahril', 'Indah Permata', 'Zainal Abidin',
    'Erna Wati', 'Gunawan', 'Halimah', 'Joko Susilo', 'Kasmawati', 'Lukman Hakim', 'Masniah', 'Nasrul', 'Puspita Dewi', 'Rudy Hartono', 'Suhartini', 'Usman'];
  var JALAN = ['Jl. KS Tubun', 'Jl. Pupuk Raya', 'Jl. Bhayangkara', 'Jl. Selat Makassar', 'Jl. Imam Bonjol', 'Jl. Awang Long', 'Jl. Pattimura'];

  S.Demo = {
    PIN: '123456',
    seed: function (env) {
      var acak = (function (a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })(20251207);
      function pilih(n) { return Math.floor(acak() * n); }
      var hariIni = env.tglLokal(env.now()), bulanIni = F.periode(hariIni), mulaiPer = F.tambahBulan(bulanIni, -11), mulai = mulaiPer + '-01';
      env.tunda = true;
      var awal = S.Setup.isiAwal(env, { tanggal_mulai: mulai, bendahara: { id: 'U-bendahara', username: 'mastono', nama: 'Mastono', pin: S.Demo.PIN, email: '' } });
      var B = 'U-bendahara';
      function aksi(nama, p) { return S.jalankanSebagai(env, B, nama, p); }
      /* pengurus (hanya baca) */
      env.lock(function () {
        var ctx = S.konteks(env); ctx.user = { id: B, role: 'bendahara' }; var salt = env.acak(16);
        ctx.db.insert('Pengguna', [S.cap(ctx, { id: 'U-pengurus', username: 'warsini', nama: 'Warsini', email: '', google_id: '', pin_salt: salt, pin_hash: S.Auth.hashPin(ctx, S.Demo.PIN, salt), role: 'pengurus', member_id: '', is_active: 1, auth_provider: 'pin', gagal_login: 0, terkunci_sampai: '', wajib_ganti_pin: 0, sesi_ver: 0, login_terakhir: '' }, true)]);
      });
      /* 36 anggota awal (bergabung sebelum pembukuan dimulai) + saldo awal per anggota */
      var anggota = [], W = 10000;
      function nik(i, tgl) { var p = F.pecah(tgl), perempuan = /a$|i$|h$|ni|ti|wati|yuni|sari|dewi/i.test(NAMA[i]) ? 40 : 0; return '647401' + ('0' + (((i * 7) % 27 + 1) + perempuan)).slice(-2) + ('0' + ((i % 12) + 1)).slice(-2) + String(70 + (i % 25)) + ('000' + (i + 1)).slice(-4); }
      function tambahAnggota(i, tgl) {
        var r = aksi('anggota.simpan', { nama: NAMA[i], nik: nik(i, tgl), alamat: JALAN[i % JALAN.length] + ' RT ' + ((i % 24) + 1) + ', Kel. Tanjung Laut Indah, Bontang Selatan', no_hp: '08' + (11 + (i % 9)) + String(10000000 + Math.floor(acak() * 89999999)), tanggal_masuk: tgl, status: 'aktif' });
        anggota.push({ id: r.id, no: r.no_anggota, i: i, masuk: tgl }); return r;
      }
      var awalJumlah = 36;
      for (var i = 0; i < awalJumlah; i++) { var bln = F.tambahBulan(mulaiPer, -(7 - (i % 7))); tambahAnggota(i, bln + '-' + ('0' + (2 + (i % 20))).slice(-2)); }
      var sa = [], tot = { pokok: 0, wajib: 0, sukarela: 0 };
      anggota.forEach(function (a, k) {
        var bulanWajib = F.selisihBulan(F.periode(a.masuk), F.tambahBulan(mulaiPer, -1)) + 1, kurang = k % 9 === 4 ? 2 : k % 11 === 7 ? 1 : 0, nWajib = Math.max(0, bulanWajib - kurang);
        var r = { anggota_id: a.id, pokok: 100000, wajib: nWajib * W, wajib_sampai: nWajib ? F.tambahBulan(F.periode(a.masuk), nWajib - 1) : '', sukarela: k % 5 === 2 ? 0 : (1 + pilih(12)) * 50000 };
        tot.pokok += r.pokok; tot.wajib += r.wajib; tot.sukarela += r.sukarela; sa.push(r);
      });
      var hibah = 25000000, shu = 1250000, totalKas = tot.pokok + tot.wajib + tot.sukarela + hibah + shu, kas = Math.round(totalKas * 0.28 / 1000) * 1000;
      aksi('saldoAwal.simpanAkun', { tanggal_mulai: mulai, baris: [{ kode: '1110', debit: kas }, { kode: '1120', debit: totalKas - kas }, { kode: '3110', kredit: tot.pokok }, { kode: '3120', kredit: tot.wajib }, { kode: '2110', kredit: tot.sukarela }, { kode: '3140', kredit: hibah }, { kode: '3150', kredit: shu }] });
      aksi('saldoAwal.simpanAnggota', { baris: sa });
<<<<<<< HEAD
      /* Tahap 3: setelan unit usaha, tahun terdaftar pajak */
      aksi('setelan.simpan', { kelompok: 'usaha', nilai: { jasa_metode: 'flat', jasa_tarif: 1.5, tenor_maks: 24, gerai_umum: true } });
      aksi('setelan.simpan', { kelompok: 'profil', nilai: { tahun_terdaftar_pajak: mulai.slice(0, 4), npwp: '01.234.567.8-721.000' } });
      var BARANG = [['Beras 5 kg', 'karung', 78000, 66000, 'Sembako', 6], ['Minyak goreng 2 L', 'pouch', 36000, 31000, 'Sembako', 8], ['Gula pasir 1 kg', 'pak', 17500, 15000, 'Sembako', 10],
        ['Telur ayam', 'rak', 55000, 48000, 'Sembako', 5], ['Kopi bubuk 250 g', 'bungkus', 22000, 18000, 'Minuman', 6], ['Sabun cuci 800 ml', 'botol', 15000, 12000, 'Kebutuhan rumah', 6]];
      var stokDemo = BARANG.map(function () { return 0; });
      function beliStok(tanggal, sumber, pemasok, qty) {
        var it = []; qty.forEach(function (q, k) { if (q > 0) { it.push({ barang_id: S.Demo._brg[k], qty: q, harga: BARANG[k][3] }); stokDemo[k] += q; } });
        if (it.length) aksi('gerai.beli', { tanggal: tanggal, sumber_dana: sumber, pemasok: pemasok, item: it, persetujuan_lengkap: true });
      }
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      /* 12 bulan aktivitas */
      var batas = awalJumlah, nBatch = 0;
      for (var m = 0; m < 12; m++) {
        var per = F.tambahBulan(mulaiPer, m), hariAkhir = per === bulanIni ? Number(hariIni.slice(8, 10)) : 28;
        var tgl = function (d) { d = Math.min(d, hariAkhir); return per + '-' + ('0' + Math.max(1, d)).slice(-2); };
        /* anggota baru: 1–2 per bulan */
        var baru = per === bulanIni ? (hariAkhir >= 3 ? 1 : 0) : 1 + (m % 3 === 0 ? 1 : 0);
        for (var b = 0; b < baru && batas < NAMA.length; b++) {
          var tg = tgl(3 + b * 9), ag = tambahAnggota(batas++, tg);
          aksi('simpanan.setor', { anggota_id: ag.id, tanggal: tg, sumber_dana: 'kas', pokok: 100000, wajib: W, sukarela: b % 2 ? 100000 : 0, persetujuan_lengkap: true });
        }
        /* setoran wajib massal (kolektif) tanggal 5 */
        if (hariAkhir >= 5) {
          var item = [];
          anggota.forEach(function (a, k) {
            if (a.masuk > tgl(5) || F.periode(a.masuk) === per) return;
            var lewati = (k % 9 === 4 && m >= 3 && m <= 6) || (k % 13 === 6 && m % 4 === 1) || (k % 17 === 3 && m >= 9);
            if (lewati) return;
            var dobel = k % 11 === 7 && m === 2;
            item.push({ anggota_id: a.id, wajib: dobel ? 2 * W : W, sukarela: k % 6 === 1 ? (1 + pilih(4)) * 50000 : 0 });
          });
          if (item.length) {
            var batch = 'seed-' + per + '-' + (nBatch++);
            for (var c = 0; c * 100 < item.length; c++) aksi('simpanan.massal', { batch_id: batch, potongan: c, tanggal: tgl(5), sumber_dana: m % 3 === 2 ? 'bank' : 'kas', keterangan: 'Setoran simpanan wajib ' + F.periodeLabel(per, true), item: item.slice(c * 100, c * 100 + 100), persetujuan_lengkap: m < 11 });
          }
        }
        /* penarikan sukarela */
        if (hariAkhir >= 12) [0, 1].forEach(function (j) {
          var a = anggota[(m * 5 + j * 11) % anggota.length], st = aksi('simpanan.statusAnggota', { anggota_id: a.id });
          if (st.sukarela >= 100000) aksi('simpanan.tarik', { anggota_id: a.id, tanggal: tgl(12 + j * 6), sumber_dana: 'kas', jumlah: Math.floor(st.sukarela / 2 / 50000) * 50000 || 50000, persetujuan_lengkap: true });
        });
        /* beban operasional */
        if (hariAkhir >= 6) aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(6), sumber_dana: 'kas', akun_lawan: '6200', jumlah: 150000 + pilih(6) * 50000, uraian: 'Pembelian ATK dan materai', pihak: 'Toko Sinar Bontang', persetujuan_lengkap: m < 11 });
        if (hariAkhir >= 20) aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(20), sumber_dana: 'bank', akun_lawan: '6200', jumlah: 285000 + pilih(4) * 25000, uraian: 'Listrik dan internet kantor koperasi', pihak: 'PLN & Telkom', persetujuan_lengkap: true });
        if (hariAkhir >= 25 && m % 2 === 1) aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(25), sumber_dana: 'kas', akun_lawan: '6200', jumlah: 500000, uraian: 'Konsumsi rapat pengurus bulanan', pihak: 'Warung Bu Rosmiati', persetujuan_lengkap: m % 4 !== 3 });
        /* hibah & mutasi */
        /* pendapatan jasa layanan (agen PPOB & titip bayar) — agar SHU berjalan realistis */
        if (hariAkhir >= 28) aksi('kas.transaksi', { arah: 'masuk', tanggal: tgl(28), sumber_dana: 'bank', akun_lawan: '4110', jumlah: 1050000 + pilih(8) * 75000, uraian: 'Fee layanan PPOB dan titip bayar anggota', pihak: 'Mitra PPOB', persetujuan_lengkap: true });
        if (m === 2) aksi('hibah.simpan', { sumber_hibah: 'Pemerintah Kota Bontang', penanggung: 'Kepala Dinas Koperasi dan UKM', tanggal: tgl(15), jenis: 'dana', tujuan: 'bank', nilai: 15000000, keterangan: 'Penguatan modal koperasi', persetujuan_lengkap: true });
        /* Tahap 2: hibah barang, aset, gerai (persediaan per barang), pinjaman anggota (kartu piutang) */
        if (m === 1) aksi('hibah.simpan', { sumber_hibah: 'Kelurahan Tanjung Laut Indah', penanggung: 'Lurah Tanjung Laut Indah', tanggal: tgl(20), jenis: 'barang', keterangan: 'Perlengkapan kantor koperasi', persetujuan_lengkap: true,
          barang: [{ nama: 'Laptop operasional', nilai: 9500000, jumlah_unit: '1 unit', kondisi: 'Baik', lokasi: 'Kantor koperasi' }, { nama: 'Lemari arsip besi', nilai: 3200000, jumlah_unit: '1 unit', kondisi: 'Baik', lokasi: 'Kantor koperasi' }] });
        if (m === 3) aksi('aset.simpan', { nama_aset: 'Printer thermal kasir', tanggal: tgl(9), nilai: 1800000, sumber_dana: 'bank', kondisi: 'Baik', lokasi: 'Gerai', pemegang: 'Mastono', pihak: 'Toko Komputer Bontang', persetujuan_lengkap: true });
<<<<<<< HEAD
        /* Tahap 3: gerai lewat kasir (HPP rata-rata & stok), simpan pinjam lewat modul (jadwal, angsuran, tunggakan) */
        if (m === 3) {
          S.Demo._brg = BARANG.map(function (x) { return aksi('barang.simpan', { nama: x[0], satuan: x[1], harga_jual: x[2], kategori: x[4], stok_min: x[5] }).id; });
          beliStok(tgl(8), 'bank', 'Distributor Sembako Bontang', [40, 60, 80, 30, 50, 40]);
        }
        if (m >= 3 && hariAkhir >= 9) {
          var perlu = BARANG.map(function (x, k) { return stokDemo[k] < 12 ? 36 - Math.max(0, stokDemo[k]) : 0; });
          if (m > 3 && perlu.some(function (x) { return x > 0; })) beliStok(tgl(9), m % 2 ? 'kas' : 'bank', 'Distributor Sembako Bontang', perlu);
          var nJual = per === bulanIni ? Math.min(6, Math.max(1, hariAkhir - 8)) : 7 + pilih(4);
          for (var t = 0; t < nJual; t++) {
            var umum = m >= 5 && t % 5 === 4, pb = anggota[pilih(anggota.length)], item2 = [];
            [0, 1, 2].slice(0, 1 + pilih(3)).forEach(function () { var k = pilih(BARANG.length), q = 1 + pilih(3); if (stokDemo[k] >= q && !item2.some(function (x) { return x.k === k; })) item2.push({ k: k, barang_id: S.Demo._brg[k], qty: q, harga: BARANG[k][2] }); });
            if (!item2.length || pb.masuk > tgl(10 + t * 2)) continue;
            var tot2 = item2.reduce(function (a, x) { return a + x.qty * x.harga; }, 0);
            aksi('gerai.jual', { tanggal: tgl(10 + t * 2), sumber_dana: t % 4 === 3 ? 'bank' : 'kas', jenis_pembeli: umum ? 'umum' : 'anggota', anggota_id: umum ? '' : pb.id, pembeli: umum ? 'Pembeli umum' : '', bayar: Math.ceil(tot2 / 50000) * 50000,
              item: item2.map(function (x) { return { barang_id: x.barang_id, qty: x.qty, harga: x.harga }; }) });
            item2.forEach(function (x) { stokDemo[x.k] -= x.qty; });
          }
        }
        if (m === 10 && hariAkhir >= 18) aksi('gerai.opname', { barang_id: S.Demo._brg[3], tanggal: tgl(18), qty_fisik: Math.max(0, stokDemo[3] - 1), alasan: 'Satu rak telur pecah saat bongkar muat', persetujuan_lengkap: true });
        if (m === 10 && hariAkhir >= 18) stokDemo[3] = Math.max(0, stokDemo[3] - 1);
        if (m === 5) {
          var pj = function (nama) { return anggota.filter(function (a) { return NAMA[a.i] === nama; })[0].id; };
          S.Demo._pin = [['Wati Susilawati', 3000000, 10], ['Darto', 3000000, 6], ['Yanto Prasetyo', 2000000, 4]].map(function (x) {
            return aksi('pinjaman.cairkan', { anggota_id: pj(x[0]), tanggal: tgl(10), jumlah: x[1], tenor: x[2], sumber_dana: 'bank', metode_jasa: 'flat', tarif_jasa: 1.5, keterangan: 'Modal usaha', persetujuan_lengkap: true }).id;
          });
        }
        if (m === 9) S.Demo._pin.push(aksi('pinjaman.cairkan', { anggota_id: anggota[0].id, tanggal: tgl(4), jumlah: 1500000, tenor: 6, sumber_dana: 'kas', metode_jasa: 'menurun', tarif_jasa: 2, keterangan: 'Biaya sekolah anak', persetujuan_lengkap: true }).id);
        if (m >= 6 && hariAkhir >= 11) S.Demo._pin.forEach(function (pid, k) {
          var g = aksi('pinjaman.get', { id: pid }); if (g.status !== 'berjalan' || !g.berikut || g.berikut.tanggal > tgl(11)) return;
          if (k === 1 && m >= 8) return;                                       // Darto berhenti mengangsur → tunggakan
          var ag2 = aksi('pinjaman.angsur', { pinjaman_id: pid, tanggal: tgl(11), sumber_dana: 'kas', pokok: Math.min(g.sisa_pokok, g.berikut.pokok), jasa: g.berikut.jasa, persetujuan_lengkap: true });
          /* kartu kertas Pak Yanto salah catat (contoh rekonsiliasi seperti LKP): staf menulis ulang angsuran 100rb di kartu */
          if (k === 2 && m === 8) aksi('bp.simpan', { kode: '1130', pembantu_id: g.anggota_id, tanggal: tgl(11), jenis: 'manual', keterangan: 'Angsuran (ditulis ulang di kartu kertas)', kredit: 100000, bukti: ag2.no_bukti });
        });
=======
        if (m === 4) {
          var brg = [['Beras 5 kg', 'karung'], ['Minyak goreng 2 L', 'pouch'], ['Gula pasir 1 kg', 'pak']].map(function (x) { return aksi('barang.simpan', { nama: x[0], satuan: x[1] }).id; });
          S.Demo._brg = brg;
          aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(8), sumber_dana: 'bank', akun_lawan: '1140', jumlah: 6000000, uraian: 'Pembelian stok gerai', pihak: 'Distributor Sembako Bontang', persetujuan_lengkap: true,
            rincian: [{ ref: brg[0], jumlah: 3500000 }, { ref: brg[1], jumlah: 1600000 }, { ref: brg[2], jumlah: 900000 }] });
        }
        if (m === 6 || m === 9) {
          var bg = S.Demo._brg, jual = m === 6 ? [1900000, 800000, 500000] : [1200000, 600000, 300000], hpp = jual.map(function (x) { return Math.round(x * 0.82 / 1000) * 1000; });
          var tJ = jual.reduce(function (a, x) { return a + x; }, 0), tH = hpp.reduce(function (a, x) { return a + x; }, 0);
          aksi('jurnal.posting', { tanggal: tgl(22), uraian: 'Penjualan gerai kepada anggota, tunai (rekap bulan ' + F.periodeLabel(per, true) + ')', pihak: 'Anggota', persetujuan_lengkap: true,
            baris: [{ kode_akun: '1110', debit: tJ }, { kode_akun: '4120', kredit: tJ }, { kode_akun: '5100', debit: tH }].concat(hpp.map(function (x, i) { return { kode_akun: '1140', kredit: x, ref_pembantu: bg[i] }; })) });
        }
        if (m === 5) {
          var pj = function (nama) { return anggota.filter(function (a) { return NAMA[a.i] === nama; })[0].id; };
          S.Demo._pj = [pj('Wati Susilawati'), pj('Darto'), pj('Yanto Prasetyo')];
          aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(10), sumber_dana: 'bank', akun_lawan: '1130', jumlah: 8000000, uraian: 'Pinjaman kepada anggota (3 peminjam)', pihak: 'Anggota', persetujuan_lengkap: true,
            rincian: [{ ref: S.Demo._pj[0], jumlah: 3000000 }, { ref: S.Demo._pj[1], jumlah: 3000000 }, { ref: S.Demo._pj[2], jumlah: 2000000 }] });
        }
        if (m === 8) {      /* angsuran tanpa rincian di jurnal; kartu diisi manual — kartu Yanto salah catat (contoh rekonsiliasi, seperti LKP) */
          var ang8 = aksi('jurnal.posting', { tanggal: tgl(11), uraian: 'Angsuran pinjaman anggota, tunai: pokok dan jasa', pihak: 'Peminjam', persetujuan_lengkap: true, baris: [{ kode_akun: '1110', debit: 2400000 }, { kode_akun: '1130', kredit: 2000000 }, { kode_akun: '4110', kredit: 400000 }] });
          [[0, 800000], [1, 800000], [2, 500000]].forEach(function (x) { aksi('bp.simpan', { kode: '1130', pembantu_id: S.Demo._pj[x[0]], tanggal: tgl(11), jenis: 'manual', keterangan: 'Angsuran pokok (' + ang8.no_bukti + ')', kredit: x[1], bukti: ang8.no_bukti }); });
        }
        if (m === 10) aksi('jurnal.posting', { tanggal: tgl(11), uraian: 'Angsuran pinjaman anggota, tunai: pokok dan jasa', pihak: 'Peminjam', persetujuan_lengkap: true, baris: [{ kode_akun: '1110', debit: 2400000 },
          { kode_akun: '1130', kredit: 800000, ref_pembantu: S.Demo._pj[0] }, { kode_akun: '1130', kredit: 800000, ref_pembantu: S.Demo._pj[1] }, { kode_akun: '1130', kredit: 400000, ref_pembantu: S.Demo._pj[2] }, { kode_akun: '4110', kredit: 400000 }] });
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
        if (hariAkhir >= 26) { var sk = aksi('kas.harian', { dari: tgl(26), sampai: tgl(26) }).saldo_kas; if (sk > 9000000) aksi('kas.mutasi', { arah: 'setor_bank', tanggal: tgl(26), jumlah: Math.floor((sk - 5000000) / 1000000) * 1000000, uraian: 'Setor tunai ke rekening bank koperasi', persetujuan_lengkap: true }); }
        /* contoh koreksi: LKP — ongkos angkut dibayar tunai, tercatat kredit Bank → koreksi Debit 1120, Kredit 1110 */
        if (m === 4) {
          var salah = aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(14), sumber_dana: 'bank', akun_lawan: '6200', jumlah: 150000, uraian: 'Ongkos angkut barang hibah', pihak: 'Jasa angkut', persetujuan_lengkap: true });
          aksi('jurnal.posting', { tanggal: tgl(16), uraian: 'Koreksi ' + salah.no_bukti + ': ongkos angkut dibayar tunai, bukan via bank', koreksi_dari: salah.id, alasan: 'Salah sumber dana', baris: [{ kode_akun: '1120', debit: 150000 }, { kode_akun: '1110', kredit: 150000 }], persetujuan_lengkap: true });
        }
        /* contoh pembatalan (jurnal pembalik) */
        if (m === 7) {
          var dobelInput = aksi('kas.transaksi', { arah: 'keluar', tanggal: tgl(21), sumber_dana: 'kas', akun_lawan: '6200', jumlah: 320000, uraian: 'Fotokopi berkas RAT (terinput dua kali)', pihak: 'Fotokopi Mandiri', persetujuan_lengkap: true });
          aksi('jurnal.nonaktifkan', { id: dobelInput.id, alasan: 'Transaksi terinput dua kali' });
        }
      }
      /* kebijakan likuiditas (contoh jawaban LKP, ditetapkan Pengurus) */
      aksi('likuiditas.simpan', { saldo_kas_minimum: 10000000, kebijakan_minimum: 'Aset likuid dijaga di atas 21% dari utang lancar dan di atas 15% dari total aset.', dasar: 'Setara simpanan sukarela yang dapat ditarik anggota sewaktu-waktu; ditetapkan Pengurus.',
        dokumen_pendukung: 'Daftar simpanan sukarela, daftar utang bunga, laporan posisi keuangan, dan bukti transaksi.', kebijakan_cadangan: 'Ditetapkan Pengurus sebagai kebijakan internal sesuai simpanan yang dapat ditarik.',
        kebijakan_penghimpunan: 'Menghimpun simpanan anggota dengan jasa yang wajar dan menjaga agar simpanan sukarela tidak ditarik serentak.', kebijakan_penempatan: 'Menyalurkan dana yang belum terpakai menjadi pinjaman anggota secara bertahap agar berputar dan menghasilkan jasa.' });
<<<<<<< HEAD
      /* pajak: setoran PPh final yang sudah dilakukan (dua masa terakhir sengaja belum, agar pengingat tampil) */
      var pjk = aksi('pajak.data', {});
      pjk.bulan.forEach(function (x, k) { if (x.pph && x.periode < F.tambahBulan(bulanIni, -2)) aksi('pajak.setor', { periode: x.periode, tanggal_setor: F.tambahBulan(x.periode, 1) + '-1' + (k % 4), ntpn: 'DEMO' + x.periode.replace('-', '') + '0' + k }); });
      /* usulan SHU tahun berjalan (draf untuk RAT) */
      try { aksi('shu.simpan', { tahun: pjk.tahun, catatan: 'Draf usulan untuk Rapat Anggota Tahunan' }); } catch (eShu) { /* SHU ≤ 0: tidak ada usulan */ }
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      /* akun login anggota contoh */
      var siti = anggota[0];
      env.lock(function () {
        var ctx = S.konteks(env); ctx.user = { id: B, role: 'bendahara' }; var salt = env.acak(16);
        ctx.db.insert('Pengguna', [S.cap(ctx, { id: 'U-anggota', username: siti.no, nama: NAMA[0], email: '', google_id: '', pin_salt: salt, pin_hash: S.Auth.hashPin(ctx, S.Demo.PIN, salt), role: 'anggota', member_id: siti.id, is_active: 1, auth_provider: 'pin', gagal_login: 0, terkunci_sampai: '', wajib_ganti_pin: 0, sesi_ver: 0, login_terakhir: '' }, true)]);
      });
      env.tunda = false; env.simpan();
      return { anggota: anggota.length, akun: { bendahara: 'mastono', pengurus: 'warsini', anggota: siti.no }, pin: S.Demo.PIN, pin_awal: awal.pin_awal };
    }
  };
}]);
