/* =====================================================================
 * SIM KDKMP — logika-inti.js
 * Logika murni (pola gas-scale-turbo2 §3.11): registry aksi + RBAC, skema
 * sheet, sesi HMAC, PIN, audit, setelan, penomoran. Hanya memakai SIM.env
 * (adaptor): server GAS, mode demo peramban, atau uji Node.
 * Disalin oleh tools/build.js ke backend sebagai Logika_Inti.gs.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([40, function (S) {
  'use strict';
  var F = S.F;
  S.A = S.A || {};

  /* ---------- skema sheet (PRD 4.2). Semua sheet punya kolom audit; Tanggal & Keterangan pada tabel transaksi ---------- */
  var AUD = ['dibuat_oleh', 'dibuat_pada', 'diubah_oleh', 'diubah_pada'];
  function t(kol, o) { o = o || {}; o.kol = kol.concat(o.tanpaAudit ? [] : AUD); o.pk = o.pk || 'id'; o.angka = o.angka || []; return o; }
  S.SKEMA = {
    Pengaturan: t(['kunci', 'nilai', 'keterangan'], { pk: 'kunci' }),
    Tema: t(['id', 'nama', 'jenis', 'dasar', 'token', 'menu', 'status', 'versi', 'catatan'], { angka: ['versi'] }),
    Pengguna: t(['id', 'username', 'nama', 'email', 'google_id', 'pin_hash', 'pin_salt', 'role', 'member_id', 'is_active', 'auth_provider', 'gagal_login', 'terkunci_sampai', 'wajib_ganti_pin', 'sesi_ver', 'login_terakhir'], { angka: ['is_active', 'gagal_login', 'wajib_ganti_pin', 'sesi_ver'] }),
    Sesi: t(['id', 'token_hash', 'user_id', 'peran', 'dibuat', 'kedaluwarsa', 'terakhir_aktif', 'status'], { log: true, tanpaAudit: true }),
    Anggota: t(['id', 'no_anggota', 'nama', 'nik', 'alamat', 'no_hp', 'email', 'tanggal_masuk', 'keterangan', 'status', 'ktp_file_id', 'ktp_thumb_id', 'pokok_target'], { angka: ['pokok_target'] }),
    Simpanan: t(['id', 'tanggal', 'anggota_id', 'jenis', 'tipe', 'sumber_dana', 'jumlah', 'periode_wajib', 'keterangan', 'no_kwitansi', 'bukti_id', 'status', 'koreksi_dari', 'request_id'], { angka: ['jumlah'] }),
    SaldoAnggota: t(['anggota_id', 'pokok', 'wajib', 'sukarela', 'wajib_sampai_periode'], { pk: 'anggota_id', angka: ['pokok', 'wajib', 'sukarela'] }),
    Bukti: t(['id', 'no_bukti', 'jenis', 'kelompok', 'tanggal', 'sumber_dana', 'uraian', 'pihak', 'total', 'ref_modul', 'ref_id', 'persetujuan_lengkap', 'status', 'koreksi_dari', 'request_id', 'alasan'], { angka: ['total', 'persetujuan_lengkap'] }),
    JurnalBaris: t(['id', 'bukti_id', 'urut', 'tanggal', 'kode_akun', 'debit', 'kredit', 'uraian', 'ref_pembantu', 'aktif'], { angka: ['urut', 'debit', 'kredit', 'aktif'], tanpaAudit: true }),
    COA: t(['kode', 'nama', 'kategori', 'saldo_normal', 'tipe_kas', 'kelompok_arus_kas', 'lancar', 'likuid', 'produktif', 'sensitif_jasa', 'objek_peredaran', 'pembantu', 'boleh_dikurangkan', 'aktif', 'usulan'], { pk: 'kode', angka: ['lancar', 'likuid', 'produktif', 'sensitif_jasa', 'objek_peredaran', 'boleh_dikurangkan', 'aktif', 'usulan'] }),
    SaldoAkun: t(['id', 'kode_akun', 'periode', 'debit', 'kredit'], { angka: ['debit', 'kredit'], tanpaAudit: true }),
    Aset: t(['id', 'kode', 'nama_aset', 'tanggal', 'nilai', 'sumber_dana', 'kondisi', 'lokasi', 'keterangan', 'bukti_id', 'status', 'jumlah_unit', 'pemegang', 'hibah_id'], { angka: ['nilai'] }),
    Hibah: t(['id', 'sumber_hibah', 'tanggal', 'jenis', 'nilai', 'tujuan_akun', 'keterangan', 'bukti_id', 'no_bast', 'status', 'penanggung'], { angka: ['nilai'] }),
<<<<<<< HEAD
    Pinjaman: t(['id', 'no_pinjaman', 'anggota_id', 'tanggal', 'jumlah', 'sumber_dana', 'tenor', 'jasa', 'keterangan', 'status', 'sisa_pokok', 'bukti_id', 'metode_jasa', 'tarif_jasa', 'jadwal', 'lunas_pada', 'request_id'], { angka: ['jumlah', 'tenor', 'jasa', 'sisa_pokok', 'tarif_jasa'] }),
    Angsuran: t(['id', 'pinjaman_id', 'ke', 'tanggal', 'pokok', 'jasa', 'keterangan', 'bukti_id', 'status', 'no_kwitansi', 'sumber_dana', 'sisa_pokok', 'request_id'], { angka: ['ke', 'pokok', 'jasa', 'sisa_pokok'] }),
    BarangGerai: t(['id', 'kode', 'nama', 'satuan', 'harga_jual', 'stok', 'hpp_rata', 'aktif', 'nilai', 'kategori', 'stok_min'], { angka: ['harga_jual', 'stok', 'hpp_rata', 'aktif', 'nilai', 'stok_min'] }),
    StokMutasi: t(['id', 'tanggal', 'barang_id', 'masuk', 'keluar', 'nilai', 'keterangan', 'ref_id', 'jenis', 'bukti_id', 'status', 'harga'], { angka: ['masuk', 'keluar', 'nilai', 'harga'] }),
    Penjualan: t(['id', 'tanggal', 'anggota_id', 'total', 'sumber_dana', 'keterangan', 'bukti_id', 'status', 'no_nota', 'jenis_pembeli', 'pembeli', 'hpp', 'bayar', 'request_id'], { angka: ['total', 'hpp', 'bayar'] }),
    PenjualanItem: t(['id', 'penjualan_id', 'barang_id', 'qty', 'harga', 'hpp', 'nama'], { angka: ['qty', 'harga', 'hpp'], tanpaAudit: true }),
=======
    Pinjaman: t(['id', 'no_pinjaman', 'anggota_id', 'tanggal', 'jumlah', 'sumber_dana', 'tenor', 'jasa', 'keterangan', 'status', 'sisa_pokok', 'bukti_id'], { angka: ['jumlah', 'tenor', 'jasa', 'sisa_pokok'] }),
    Angsuran: t(['id', 'pinjaman_id', 'ke', 'tanggal', 'pokok', 'jasa', 'keterangan', 'bukti_id', 'status'], { angka: ['ke', 'pokok', 'jasa'] }),
    BarangGerai: t(['id', 'kode', 'nama', 'satuan', 'harga_jual', 'stok', 'hpp_rata', 'aktif'], { angka: ['harga_jual', 'stok', 'hpp_rata', 'aktif'] }),
    StokMutasi: t(['id', 'tanggal', 'barang_id', 'masuk', 'keluar', 'nilai', 'keterangan', 'ref_id'], { angka: ['masuk', 'keluar', 'nilai'] }),
    Penjualan: t(['id', 'tanggal', 'anggota_id', 'total', 'sumber_dana', 'keterangan', 'bukti_id', 'status'], { angka: ['total'] }),
    PenjualanItem: t(['id', 'penjualan_id', 'barang_id', 'qty', 'harga', 'hpp'], { angka: ['qty', 'harga', 'hpp'], tanpaAudit: true }),
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    Dokumen: t(['id', 'no_dokumen', 'jenis', 'ref_modul', 'ref_id', 'anggota_id', 'tanggal', 'nominal', 'kode_verifikasi', 'status'], { angka: ['nominal'] }),
    Nomor: t(['id', 'jenis', 'kunci_reset', 'terakhir'], { angka: ['terakhir'], tanpaAudit: true }),
    Periode: t(['tahun_buku', 'mulai', 'selesai', 'status', 'ditutup_oleh', 'ditutup_pada', 'alasan_buka'], { pk: 'tahun_buku' }),
    /* Buku pembantu manual (kartu kertas): saldo awal kartu, pencatatan kartu, dan baris koreksi — tidak menimpa angka lama (FR-8.3, 8.4) */
    KartuPembantu: t(['id', 'tanggal', 'kode_akun', 'pembantu_id', 'jenis', 'keterangan', 'debit', 'kredit', 'bukti_id', 'koreksi_dari', 'status'], { angka: ['debit', 'kredit'] }),
    Rekonsiliasi: t(['id', 'tanggal', 'kode_akun', 'saldo_bb', 'saldo_bp', 'selisih', 'status', 'bukti_koreksi_id', 'catatan'], { angka: ['saldo_bb', 'saldo_bp', 'selisih'] }),
<<<<<<< HEAD
    SHU: t(['id', 'tahun_buku', 'versi', 'parameter', 'hasil', 'status', 'catatan', 'tanggal_rat'], { angka: ['versi'] }),
    SHUAnggota: t(['id', 'shu_id', 'anggota_id', 'jasa_modal', 'jasa_usaha', 'total', 'basis_modal', 'transaksi'], { angka: ['jasa_modal', 'jasa_usaha', 'total', 'basis_modal', 'transaksi'] }),
    Pajak: t(['id', 'jenis', 'periode', 'dasar', 'tarif', 'jumlah', 'no_bukti_potong', 'anggota_id', 'keterangan', 'status', 'tanggal_setor', 'ntpn', 'tanggal_lapor', 'bukti_id'], { angka: ['dasar', 'tarif', 'jumlah'] }),
=======
    SHU: t(['id', 'tahun_buku', 'versi', 'parameter', 'hasil', 'status'], { angka: ['versi'] }),
    SHUAnggota: t(['id', 'shu_id', 'anggota_id', 'jasa_modal', 'jasa_usaha', 'total'], { angka: ['jasa_modal', 'jasa_usaha', 'total'] }),
    Pajak: t(['id', 'jenis', 'periode', 'dasar', 'tarif', 'jumlah', 'no_bukti_potong', 'anggota_id', 'keterangan'], { angka: ['dasar', 'tarif', 'jumlah'] }),
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    CALK: t(['id', 'tahun_buku', 'bagian', 'isi']),
    AuditLog: t(['id', 'waktu', 'user_id', 'peran', 'aksi', 'tabel', 'target_id', 'detail', 'hasil'], { log: true, tanpaAudit: true })
  };

  /* ---------- galat ---------- */
  function galat(code, message, fields) { var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e; }
  S.galat = galat;
  S.wajib = function (kondisi, pesan, kolom) { if (!kondisi) { var f; if (kolom) { f = {}; f[kolom] = pesan; } throw galat('VALIDATION', pesan, f); } };

  /* ---------- registry aksi: { roles, modul, tulis, publik, bolehGantiPin, fn(ctx, p) } ---------- */
  S.daftar = function (nama, def) { S.A[nama] = def; };
  S.env = S.env || null;

  function konteks(env) {
    var now = env.now();
    return { env: env, db: env.db, now: now, ms: now.getTime(), hariIni: env.tglLokal(now), waktu: env.waktuLokal(now), _seq: 0, _set: {} };
  }
  S.konteks = konteks;
  S.id = function (ctx, awalan) { ctx._seq++; return (awalan || '') + ctx.ms.toString(36) + ctx._seq.toString(36) + ctx.env.acak(3); };
  S.cap = function (ctx, row, baru) {   // isi kolom audit
    var u = ctx.user ? ctx.user.id : 'sistem';
    if (baru) { row.dibuat_oleh = u; row.dibuat_pada = ctx.waktu; }
    row.diubah_oleh = u; row.diubah_pada = ctx.waktu; return row;
  };

  /* Pintu tunggal: autentikasi → RBAC → logika. Hasil: { ok, data | error, tokenBaru? } */
  S.handle = function (req, env) {
    env = env || S.env;
    var a = S.A[req && req.action], p = (req && req.payload) || {};
    if (!a) return { ok: false, error: { code: 'NOT_FOUND', message: 'Aksi "' + (req && req.action) + '" tidak dikenal.' } };
    var ctx = konteks(env);
    try {
      if (!a.publik) {
        var u = S.Auth.verifikasi(ctx, req.token);
        if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk kembali.' } };
        ctx.user = u;
        if (a.roles && a.roles.indexOf(u.role) < 0) throw galat('FORBIDDEN', 'Anda tidak memiliki akses ke fitur ini.');
        if (u.role === 'pengurus' && a.modul) { var hak = S.setelan(ctx, 'hak_pengurus'); if (!hak[a.modul]) throw galat('FORBIDDEN', 'Akses baca modul ini belum diberikan Bendahara.'); }
        if (u.wajib_ganti_pin && !a.bolehGantiPin) throw galat('PIN_CHANGE_REQUIRED', 'Silakan ganti PIN Anda terlebih dahulu.');
      }
      if (a.pra) a.pra(ctx, p);                       // kerja lambat (UrlFetch) di LUAR kunci tulis (turbo2 §3.5)
      var jalan = function () { ctx._set = {}; return a.fn(ctx, p); };
      var data = a.tulis ? env.lock(jalan) : jalan();
      if (data && data.__galat) return { ok: false, error: data.__galat, tokenBaru: ctx.tokenBaru };
      var res = { ok: true, data: data === undefined ? null : data };
      if (ctx.tokenBaru) res.tokenBaru = ctx.tokenBaru;
      return res;
    } catch (e) {
      var code = e.code || 'SERVER';
      if (code === 'SERVER' && env.log) env.log('GALAT ' + req.action + ': ' + (e.stack || e.message));
      return { ok: false, error: { code: code, message: code === 'SERVER' ? 'Terjadi kesalahan di server: ' + e.message : e.message, fields: e.fields || null }, tokenBaru: ctx.tokenBaru };
    }
  };
  /* Jalankan aksi sebagai pengguna tertentu tanpa token (seed demo, uji, migrasi). Tidak dipakai dari jaringan. */
  S.jalankanSebagai = function (env, userId, action, payload) {
    var a = S.A[action], ctx = konteks(env);
    ctx.user = S.Auth.pengguna(ctx, userId);
    var r = a.tulis ? env.lock(function () { ctx._set = {}; return a.fn(ctx, payload || {}); }) : a.fn(ctx, payload || {});
    if (r && r.__galat) throw galat(r.__galat.code, r.__galat.message);
    return r;
  };
  /* aksi gagal yang tetap MENYIMPAN perubahan (mis. penghitung salah PIN) */
  S.gagalTersimpan = function (code, message) { return { __galat: { code: code, message: message } }; };

  /* ---------- audit (PRD 5.17): siapa, kapan, aksi, tabel, target, sebelum/sesudah; nilai rahasia disamarkan ---------- */
  var POLA_RAHASIA = /(token|pin|hash|salt|secret|sandi|password|foto|thumb|base64|logo_)/i;
  function redaksi(o, d) {
    d = d || 0; if (o === null || typeof o !== 'object' || d > 4) return o;
    if (Array.isArray(o)) return o.slice(0, 30).map(function (x) { return redaksi(x, d + 1); });
    var out = {}; Object.keys(o).forEach(function (k) { out[k] = POLA_RAHASIA.test(k) ? '[disamarkan]' : redaksi(o[k], d + 1); }); return out;
  }
  S.redaksi = redaksi;
  S.audit = function (ctx, aksi, tabel, target, detail, hasil) {
    var s = ''; try { s = detail == null ? '' : (typeof detail === 'string' ? detail : JSON.stringify(redaksi(detail))); } catch (e) { s = ''; }
    if (s.length > 1800) s = s.slice(0, 1797) + '…';
    ctx.db.append('AuditLog', [{ id: S.id(ctx, 'L'), waktu: ctx.waktu, user_id: ctx.user ? ctx.user.id : (ctx.auditUser || 'publik'), peran: ctx.user ? ctx.user.role : '', aksi: aksi, tabel: tabel || '', target_id: target || '', detail: s, hasil: hasil || 'ok' }]);
  };

  /* ---------- setelan per kelompok (sheet Pengaturan, nilai JSON) ---------- */
  S.setelan = function (ctx, kelompok) {
    if (ctx._set[kelompok]) return ctx._set[kelompok];
    var bawaan = S.SETELAN_BAWAAN[kelompok], row = ctx.db.get('Pengaturan', kelompok), v = null;
    if (row && row.nilai !== '') { try { v = JSON.parse(row.nilai); } catch (e) { v = null; } }
    var hasil;
    if (bawaan && typeof bawaan === 'object' && !Array.isArray(bawaan)) {
      hasil = JSON.parse(JSON.stringify(bawaan));
      if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { hasil[k] = (v[k] && typeof v[k] === 'object' && !Array.isArray(v[k]) && hasil[k] && typeof hasil[k] === 'object') ? Object.assign({}, hasil[k], v[k]) : v[k]; });
    } else hasil = v == null ? bawaan : v;
    ctx._set[kelompok] = hasil; return hasil;
  };
  S.simpanSetelan = function (ctx, kelompok, nilai, ket) {
    var row = ctx.db.get('Pengaturan', kelompok), s = JSON.stringify(nilai);
    if (s.length > 48000) throw galat('VALIDATION', 'Nilai pengaturan terlalu besar.');
    if (row) ctx.db.update('Pengaturan', kelompok, S.cap(ctx, { nilai: s }));
    else ctx.db.insert('Pengaturan', [S.cap(ctx, { kunci: kelompok, nilai: s, keterangan: ket || '' }, true)]);
    ctx._set[kelompok] = null; delete ctx._set[kelompok];
  };

  /* ---------- penomoran dokumen (A-1): format dapat diubah; nomor terpakai tidak diulang ---------- */
  S.Nomor = {
    ambil: function (ctx, jenis, tanggal) {
      var aturan = S.setelan(ctx, 'nomor')[jenis] || { pola: jenis + '-{N3}', reset: 'berlanjut' };
      var kr = F.kunciReset(aturan.reset, tanggal), id = jenis + '|' + kr, row = ctx.db.get('Nomor', id), n;
      if (row) { n = Number(row.terakhir) + 1; ctx.db.update('Nomor', id, { terakhir: n }); }
      else { n = 1; ctx.db.insert('Nomor', [{ id: id, jenis: jenis, kunci_reset: kr, terakhir: n }]); }
      return F.nomor(aturan.pola, n, tanggal);
    }
  };
  S.kodeVerifikasi = function (ctx) { return ctx.env.acak(10, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'); };

  /* ---------- periode & tahun buku ---------- */
  S.Periode = {
    tahunBuku: function (ctx, tanggal) {
      var tb = S.setelan(ctx, 'tahun_buku'), p = F.pecah(tanggal), awal = tb.awal || '01-01';
      var mmdd = String(tanggal).slice(5, 10);
      return awal === '01-01' || mmdd >= awal ? p.y : p.y - 1;
    },
    rentang: function (ctx, tahun) {
      var tb = S.setelan(ctx, 'tahun_buku'), awal = tb.awal || '01-01', akhir = tb.akhir || '12-31';
      return { mulai: tahun + '-' + awal, selesai: (awal === '01-01' ? tahun : tahun + 1) + '-' + akhir };
    },
    /* Validasi tanggal transaksi: sesudah tanggal mulai pembukuan & periodenya belum ditutup */
    cekTerbuka: function (ctx, tanggal) {
      S.wajib(F.isTanggal(tanggal), 'Tanggal tidak valid.', 'tanggal');
      var mulai = S.setelan(ctx, 'tahun_buku').tanggal_mulai;
      if (!mulai) throw galat('VALIDATION', 'Tanggal mulai pembukuan belum diatur. Buka Pengaturan → Saldo Awal.');
      if (tanggal < mulai) throw galat('VALIDATION', 'Tanggal sebelum tanggal mulai pembukuan (' + F.tanggal(mulai, 'panjang') + ').', { tanggal: 'Sebelum tanggal mulai pembukuan' });
      var row = ctx.db.get('Periode', String(S.Periode.tahunBuku(ctx, tanggal)));
      if (row && row.status === 'ditutup') throw galat('VALIDATION', 'Tahun buku ' + row.tahun_buku + ' sudah ditutup. Buka kembali periode bila perlu koreksi.', { tanggal: 'Periode sudah ditutup' });
    }
  };

  /* ---------- autentikasi (PRD 5.1, 4.6) ---------- */
  function b64url(env, obj) { return env.b64e(JSON.stringify(obj)).replace(/=+$/, ''); }
  function samaAman(a, b) { a = String(a); b = String(b); if (a.length !== b.length) return false; var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
  S.samaAman = samaAman;
  var Auth = S.Auth = {
    ITERASI: 2000,
    hashPin: function (ctx, pin, salt, iter) { iter = iter || ctx.env.iterasiPin || Auth.ITERASI; return 'v1$' + iter + '$' + ctx.env.hashPin(String(pin), salt, iter); },
    cocokPin: function (ctx, pin, salt, tersimpan) { var m = /^v1\$(\d+)\$/.exec(String(tersimpan || '')); if (!m) return false; return samaAman(Auth.hashPin(ctx, pin, salt, +m[1]), tersimpan); },
    pinAcak: function (ctx) { var s; do { s = ctx.env.acak(6, '0123456789'); } while (/^(\d)\1{5}$/.test(s) || '0123456789'.indexOf(s) >= 0 || '9876543210'.indexOf(s) >= 0); return s; },
    pinLemah: function (pin) { return !/^\d{6}$/.test(pin) || /^(\d)\1{5}$/.test(pin) || '01234567890'.indexOf(pin) >= 0 || '9876543210'.indexOf(pin) >= 0; },
    terbitkan: function (ctx, u, sid, issued) {
      var k = S.setelan(ctx, 'keamanan');
      var pl = { u: u.id, r: u.role, v: Number(u.sesi_ver) || 0, s: sid, i: issued || ctx.ms, a: ctx.ms, x: (issued || ctx.ms) + (Number(k.sesi_jam) || 8) * 3600e3 };
      var body = b64url(ctx.env, pl); return body + '.' + ctx.env.hmac(body);
    },
    pengguna: function (ctx, id) {
      var u = ctx.db.get('Pengguna', id); if (!u) return null;
      return { id: u.id, role: u.role, nama: u.nama, username: u.username, member_id: u.member_id, email: u.email, wajib_ganti_pin: Number(u.wajib_ganti_pin) === 1, sesi_ver: Number(u.sesi_ver) || 0, is_active: Number(u.is_active) === 1 };
    },
    /* Token: tanda tangan HMAC + kedaluwarsa 8 jam + batas tidak aktif 30 menit (sliding) + versi sesi per pengguna */
    verifikasi: function (ctx, token) {
      var bagian = String(token || '').split('.');
      if (bagian.length !== 2 || !samaAman(ctx.env.hmac(bagian[0]), bagian[1])) return null;
      var pl; try { pl = JSON.parse(ctx.env.b64d(bagian[0])); } catch (e) { return null; }
      var k = S.setelan(ctx, 'keamanan'), idle = (Number(k.sesi_idle_menit) || 30) * 60e3;
      if (!pl.x || pl.x < ctx.ms || ctx.ms - pl.a > idle) return null;
      var u = Auth.pengguna(ctx, pl.u);
      if (!u || !u.is_active || u.role !== pl.r || u.sesi_ver !== pl.v) return null;
      if (ctx.ms - pl.a > 5 * 60e3) {                      // perbarui waktu aktif terakhir (tokenBaru diam-diam)
        pl.a = ctx.ms; var body = b64url(ctx.env, pl); ctx.tokenBaru = body + '.' + ctx.env.hmac(body);
      }
      u.sid = pl.s; return u;
    },
    /* identitas → pengguna. Username selalu berlaku untuk Bendahara/Pengurus; anggota memakai identitas pilihan Admin (K3) */
    cari: function (ctx, identitas) {
      var id = String(identitas || '').trim().toLowerCase(); if (!id) return null;
      var pilih = S.setelan(ctx, 'login').identitas || ['no_anggota'], users = ctx.db.all('Pengguna'), i;
      for (i = 0; i < users.length; i++) if (String(users[i].username).toLowerCase() === id && (users[i].role !== 'anggota' || pilih.indexOf('username') >= 0)) return users[i];
      var ang = null, semua = ctx.db.all('Anggota');
      if (pilih.indexOf('no_anggota') >= 0) ang = semua.filter(function (a) { return String(a.no_anggota).toLowerCase() === id; })[0];
      if (!ang && pilih.indexOf('nik') >= 0 && /^\d{16}$/.test(id)) ang = semua.filter(function (a) { return String(a.nik) === id; })[0];
      if (!ang) return null;
      return users.filter(function (u) { return u.member_id === ang.id; })[0] || null;
    }
  };

  S.daftar('auth.login', {
    publik: true, tulis: true,
    fn: function (ctx, p) {
      var k = S.setelan(ctx, 'keamanan'), maks = Number(k.kunci_gagal) || 5, menit = Number(k.kunci_menit) || 15;
      var identitas = F.rapikan(p.identitas, 64), pin = String(p.pin || '');
      S.wajib(identitas, 'Isi identitas Anda.', 'identitas'); S.wajib(/^\d{6}$/.test(pin), 'PIN terdiri dari 6 angka.', 'pin');
      var u = Auth.cari(ctx, identitas), umum = 'Identitas atau PIN salah.';
      var kunciCache = 'gl_' + identitas.toLowerCase();
      if (!u) {                                             // identitas tak dikenal tetap dihitung, agar pesan sama
        var n = Number(ctx.env.cacheGet(kunciCache) || 0) + 1; ctx.env.cachePut(kunciCache, String(n), menit * 60);
        ctx.auditUser = 'tamu'; S.audit(ctx, 'login_gagal', 'Pengguna', '', { identitas: identitas.slice(0, 3) + '…' }, 'gagal');
        return S.gagalTersimpan(n > maks ? 'LOCKED' : 'AUTH_FAILED', n > maks ? 'Terlalu banyak percobaan. Coba lagi dalam ' + menit + ' menit.' : umum);
      }
      ctx.auditUser = u.id;
      if (u.terkunci_sampai && Number(u.terkunci_sampai) > ctx.ms) {
        return S.gagalTersimpan('LOCKED', 'Terlalu banyak percobaan. Coba lagi dalam ' + Math.ceil((Number(u.terkunci_sampai) - ctx.ms) / 60000) + ' menit.');
      }
      if (Number(u.is_active) !== 1 || !Auth.cocokPin(ctx, pin, u.pin_salt, u.pin_hash)) {
        var gagal = (Number(u.gagal_login) || 0) + 1, patch = S.cap(ctx, { gagal_login: gagal });
        if (gagal >= maks) { patch.terkunci_sampai = ctx.ms + menit * 60e3; patch.gagal_login = 0; }
        ctx.db.update('Pengguna', u.id, patch);
        S.audit(ctx, gagal >= maks ? 'akun_terkunci' : 'login_gagal', 'Pengguna', u.id, { percobaan: gagal }, 'gagal');
        return S.gagalTersimpan(gagal >= maks ? 'LOCKED' : 'AUTH_FAILED', gagal >= maks ? 'Terlalu banyak percobaan. Akun dikunci ' + menit + ' menit.' : umum);
      }
      return Auth.masukBerhasil(ctx, u, 'pin');
    }
  });
  Auth.masukBerhasil = function (ctx, u, cara) {
    var sid = S.id(ctx, 'S');
    ctx.db.update('Pengguna', u.id, { gagal_login: 0, terkunci_sampai: '', login_terakhir: ctx.waktu });
    var k = S.setelan(ctx, 'keamanan');
    ctx.db.append('Sesi', [{ id: sid, token_hash: ctx.env.hmac(sid).slice(0, 16), user_id: u.id, peran: u.role, dibuat: ctx.waktu, kedaluwarsa: ctx.env.waktuLokal(new Date(ctx.ms + (Number(k.sesi_jam) || 8) * 3600e3)), terakhir_aktif: ctx.waktu, status: 'aktif' }]);
    ctx.user = Auth.pengguna(ctx, u.id);
    S.audit(ctx, 'login', 'Pengguna', u.id, { cara: cara });
    return { token: Auth.terbitkan(ctx, ctx.user, sid), me: S.Auth.me(ctx, ctx.user) };
  };
  Auth.me = function (ctx, u) {
    var ang = u.member_id ? ctx.db.get('Anggota', u.member_id) : null;
    return { id: u.id, nama: u.nama, role: u.role, peran: S.PERAN[u.role], username: u.username, member_id: u.member_id || '', no_anggota: ang ? ang.no_anggota : '', wajib_ganti_pin: !!u.wajib_ganti_pin };
  };

  S.daftar('auth.google', {
    publik: true, tulis: true,
    pra: function (ctx, p) {
      if (!ctx.env.prop('GOOGLE_CLIENT_ID')) throw galat('VALIDATION', 'Login Google belum diaktifkan.');
      ctx._google = ctx.env.verifikasiGoogle(String(p.credential || ''));   // aud, iss, exp, email_verified dicek di adaptor server
    },
    fn: function (ctx) {
      var g = ctx._google;
      var u = ctx.db.all('Pengguna').filter(function (x) { return x.email && String(x.email).toLowerCase() === g.email && Number(x.is_active) === 1; })[0];
      if (!u) { ctx.auditUser = 'tamu'; S.audit(ctx, 'login_google_gagal', 'Pengguna', '', { email: g.email.replace(/^(.{2}).*@/, '$1…@') }, 'gagal'); return S.gagalTersimpan('AUTH_FAILED', 'Email Google ini belum ditautkan ke akun mana pun. Hubungi Bendahara.'); }
      if (u.google_id && u.google_id !== g.sub) return S.gagalTersimpan('AUTH_FAILED', 'Akun Google tidak cocok dengan tautan yang tersimpan.');
      if (!u.google_id) ctx.db.update('Pengguna', u.id, { google_id: g.sub });
      ctx.auditUser = u.id;
      return Auth.masukBerhasil(ctx, u, 'google');
    }
  });

  S.daftar('auth.keluar', {
    tulis: true, bolehGantiPin: true,
    fn: function (ctx) {
      var u = ctx.db.get('Pengguna', ctx.user.id);   // naikkan versi sesi → semua token pengguna ini tidak berlaku
      ctx.db.update('Pengguna', u.id, { sesi_ver: (Number(u.sesi_ver) || 0) + 1 });
      ctx.db.append('Sesi', [{ id: ctx.user.sid || '', token_hash: '', user_id: u.id, peran: u.role, dibuat: ctx.waktu, kedaluwarsa: '', terakhir_aktif: ctx.waktu, status: 'keluar' }]);
      S.audit(ctx, 'logout', 'Pengguna', u.id, null);
      return { keluar: true };
    }
  });

  S.daftar('auth.gantiPin', {
    tulis: true, bolehGantiPin: true,
    fn: function (ctx, p) {
      var u = ctx.db.get('Pengguna', ctx.user.id), lama = String(p.lama || ''), baru = String(p.baru || '');
      if (!Auth.cocokPin(ctx, lama, u.pin_salt, u.pin_hash)) throw galat('VALIDATION', 'PIN lama salah.', { lama: 'PIN lama salah' });
      if (Auth.pinLemah(baru)) throw galat('VALIDATION', 'PIN baru harus 6 angka dan tidak berurutan atau berulang (mis. 123456, 111111).', { baru: 'PIN terlalu mudah ditebak' });
      if (baru === lama) throw galat('VALIDATION', 'PIN baru harus berbeda dari PIN lama.', { baru: 'Sama dengan PIN lama' });
      var salt = ctx.env.acak(16), ver = (Number(u.sesi_ver) || 0) + 1;
      ctx.db.update('Pengguna', u.id, S.cap(ctx, { pin_salt: salt, pin_hash: Auth.hashPin(ctx, baru, salt), wajib_ganti_pin: 0, sesi_ver: ver }));
      S.audit(ctx, 'ganti_pin', 'Pengguna', u.id, null);
      var uu = Auth.pengguna(ctx, u.id);                      // sesi lama dicabut, sesi ini diterbitkan ulang
      return { token: Auth.terbitkan(ctx, uu, ctx.user.sid), me: Auth.me(ctx, uu) };
    }
  });
}]);
