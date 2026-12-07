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
        if (m === 2) aksi('kas.transaksi', { arah: 'masuk', tanggal: tgl(15), sumber_dana: 'bank', akun_lawan: '3140', jumlah: 15000000, uraian: 'Hibah dana penguatan modal', pihak: 'Pemerintah Kota Bontang', persetujuan_lengkap: true });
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
