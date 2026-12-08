/* =====================================================================
 * SIM KDKMP — logika-pengaturan.js  (PRD 5.2, 5.17, 3.x)
 * Pengaturan Admin per kelompok (divalidasi, riwayat nilai di AuditLog),
 * Pengguna & hak akses (PIN awal ditampilkan sekali), Client ID Google
 * (allowlist → Script Properties), Audit Log (hanya baca), info sistem.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([110, function (S) {
  'use strict';
  var F = S.F, galat = S.galat, B = ['bendahara'];

<<<<<<< HEAD
  function desimal(v, min, maks, nama, kolom) { var n = Number(String(v == null ? '' : v).replace(',', '.')); if (!isFinite(n) || n < min || n > maks) { var f = null; if (kolom) { f = {}; f[kolom] = 'Isi ' + min + '–' + maks; } throw galat('VALIDATION', nama + ' harus angka ' + String(min).replace('.', ',') + '–' + String(maks).replace('.', ',') + '.', f); } return Math.round(n * 100) / 100; }
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  function angka(v, min, maks, nama) { var n = Number(v); if (!isFinite(n) || n < min || n > maks || Math.round(n) !== n) throw galat('VALIDATION', nama + ' harus bilangan bulat ' + min + '–' + maks + '.'); return n; }
  var VALID = {
    profil: function (v, lama) {
      var o = Object.assign({}, lama);
      ['nama', 'nama_singkat', 'alamat', 'npwp', 'tahun_terdaftar_pajak', 'telepon', 'email', 'ttd_pembuat', 'ttd_pembuat_jabatan', 'ttd_pengurus', 'ttd_pengurus_jabatan'].forEach(function (k) { if (v[k] !== undefined) o[k] = F.rapikan(v[k], k === 'alamat' ? 240 : k === 'nama_singkat' ? 32 : 120); });
      ['pengurus', 'pengawas'].forEach(function (k) { if (Array.isArray(v[k])) o[k] = v[k].slice(0, 12).map(function (x) { return { jabatan: F.rapikan(x.jabatan, 60), nama: F.rapikan(x.nama, 80) }; }).filter(function (x) { return x.nama; }); });
      S.wajib(o.nama, 'Nama koperasi wajib diisi.', 'nama'); S.wajib(o.nama_singkat, 'Nama singkat wajib diisi.', 'nama_singkat');
      if (o.tahun_terdaftar_pajak && !/^\d{4}$/.test(o.tahun_terdaftar_pajak)) throw galat('VALIDATION', 'Tahun terdaftar pajak 4 angka.', { tahun_terdaftar_pajak: 'Contoh 2025' });
      return o;
    },
    simpanan: function (v) { return { pokok: angka(v.pokok, 0, 100000000, 'Simpanan pokok'), wajib: angka(v.wajib, 0, 10000000, 'Simpanan wajib') }; },
    tahun_buku: function (v, lama) {
      var mmdd = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
      S.wajib(mmdd.test(v.awal) && mmdd.test(v.akhir), 'Format awal/akhir tahun buku MM-DD (contoh 01-01).');
      return { tanggal_mulai: lama.tanggal_mulai, awal: v.awal, akhir: v.akhir };
    },
    mode: function (v) { S.wajib(['kolektif', 'per_anggota'].indexOf(v.massal) >= 0 && ['nonaktif', 'crud'].indexOf(v.koreksi) >= 0, 'Pilihan mode tidak dikenal.'); return { massal: v.massal, koreksi: v.koreksi }; },
    nomor: function (v, lama) {
      var o = Object.assign({}, lama);
      Object.keys(v || {}).forEach(function (k) {
        if (!S.NAMA_NOMOR[k]) return; var x = v[k], pola = F.rapikan(x.pola, 40);
        if (!/\{N\d\}/.test(pola)) throw galat('VALIDATION', S.NAMA_NOMOR[k] + ': pola harus memuat {N3} atau {N4}.');
        if (/[^A-Za-z0-9\/\-_.{}]/.test(pola.replace(/\{(TAHUN|BULAN|ROMAWI|N\d)\}/g, ''))) throw galat('VALIDATION', S.NAMA_NOMOR[k] + ': pola hanya boleh huruf, angka, / - _ . dan token {TAHUN} {BULAN} {ROMAWI} {N3}.');
        S.wajib(['tahunan', 'bulanan', 'berlanjut'].indexOf(x.reset) >= 0, 'Aturan reset tidak dikenal.');
        o[k] = { pola: pola, reset: x.reset };
      });
      return o;
    },
    login: function (v) { var id = (v.identitas || []).filter(function (x) { return ['no_anggota', 'nik', 'username'].indexOf(x) >= 0; }); S.wajib(id.length, 'Pilih minimal satu identitas login anggota.'); return { identitas: id }; },
    keamanan: function (v) { return { kunci_gagal: angka(v.kunci_gagal, 3, 10, 'Batas gagal login'), kunci_menit: angka(v.kunci_menit, 5, 120, 'Lama kunci'), sesi_jam: angka(v.sesi_jam, 1, 24, 'Masa sesi'), sesi_idle_menit: angka(v.sesi_idle_menit, 5, 120, 'Batas tidak aktif'), ktp_maks_mb: angka(v.ktp_maks_mb, 1, 10, 'Batas foto KTP') }; },
    hak_pengurus: function (v) { return { dashboard: !!v.dashboard, anggota: !!v.anggota, ktp: !!v.ktp, laporan: !!v.laporan }; },
    dokumen: function (v) { return { struk_lebar: [58, 80].indexOf(Number(v.struk_lebar)) >= 0 ? Number(v.struk_lebar) : 80 }; },
<<<<<<< HEAD
    usaha: function (v, lama) {
      var o = Object.assign({}, lama);
      if (v.jasa_metode !== undefined) { S.wajib(['flat', 'menurun', 'manual'].indexOf(v.jasa_metode) >= 0, 'Metode jasa pinjaman tidak dikenal.', 'jasa_metode'); o.jasa_metode = v.jasa_metode; }
      if (v.jasa_tarif !== undefined) o.jasa_tarif = desimal(v.jasa_tarif, 0, 10, 'Tarif jasa per bulan', 'jasa_tarif');
      if (v.tenor_maks !== undefined) o.tenor_maks = angka(v.tenor_maks, 1, 120, 'Jangka waktu maksimal (bulan)');
      if (v.plafon !== undefined) o.plafon = angka(F.bulat(v.plafon), 0, 1e12, 'Plafon pinjaman');
      if (v.gerai_umum !== undefined) o.gerai_umum = !!v.gerai_umum;
      if (v.struk_kaki !== undefined) o.struk_kaki = F.rapikan(v.struk_kaki, 120);
      if (v.bunga_aktif !== undefined) o.bunga_aktif = !!v.bunga_aktif;
      if (v.bunga_tarif !== undefined) o.bunga_tarif = desimal(v.bunga_tarif, 0, 30, 'Tarif bunga sukarela per tahun', 'bunga_tarif');
      if (v.bunga_basis !== undefined) { S.wajib(['terendah', 'akhir'].indexOf(v.bunga_basis) >= 0, 'Dasar perhitungan bunga tidak dikenal.'); o.bunga_basis = v.bunga_basis; }
      if (o.bunga_aktif) S.wajib(Number(o.bunga_tarif) > 0, 'Isi tarif bunga simpanan sukarela sebelum mengaktifkannya.', 'bunga_tarif');
      return o;
    },
    shu: function (v, lama) {
      var o = Object.assign({}, lama);
      if (v.dasar !== undefined) { S.wajib(['setelah_pajak', 'sebelum_pajak'].indexOf(v.dasar) >= 0, 'Dasar SHU tidak dikenal.'); o.dasar = v.dasar; }
      if (v.modal_jenis !== undefined) { var mj = (v.modal_jenis || []).filter(function (j) { return ['pokok', 'wajib', 'sukarela'].indexOf(j) >= 0; }); S.wajib(mj.length, 'Pilih minimal satu jenis simpanan sebagai dasar jasa modal.'); o.modal_jenis = mj; }
      if (v.usaha_belanja !== undefined) o.usaha_belanja = !!v.usaha_belanja;
      if (v.usaha_jasa !== undefined) o.usaha_jasa = !!v.usaha_jasa;
      S.wajib(o.usaha_belanja || o.usaha_jasa, 'Pilih minimal satu dasar jasa usaha (belanja gerai atau jasa pinjaman).');
      if (v.pos !== undefined) {
        var pakai = {}, pos = (v.pos || []).slice(0, 15).map(function (x, i) {
          var peran = ['cadangan', 'jasa_modal', 'jasa_usaha', 'lain'].indexOf(x.peran) >= 0 ? x.peran : 'lain', id = F.rapikan(x.id, 30).replace(/[^a-z0-9_]/gi, '') || 'pos' + (i + 1);
          while (pakai[id]) id += '_'; pakai[id] = 1;
          return { id: id, nama: F.rapikan(x.nama, 60), persen: desimal(x.persen, 0, 100, 'Persen pos "' + F.rapikan(x.nama, 60) + '"'), dibagi: peran === 'jasa_modal' || peran === 'jasa_usaha', peran: peran, ket: F.rapikan(x.ket, 120) };
        }).filter(function (x) { return x.nama; });
        S.wajib(pos.length, 'Isi minimal satu pos SHU.');
        ['jasa_modal', 'jasa_usaha'].forEach(function (r) { S.wajib(pos.filter(function (x) { return x.peran === r; }).length <= 1, 'Pos ' + (r === 'jasa_modal' ? 'jasa modal' : 'jasa usaha') + ' hanya boleh satu.'); });
        var tot = Math.round(pos.reduce(function (a, x) { return a + x.persen; }, 0) * 100) / 100;
        S.wajib(tot === 100, 'Jumlah persen semua pos harus 100% (sekarang ' + String(tot).replace('.', ',') + '%).');
        o.pos = pos;
      }
      return o;
    },
    pajak: function (v, lama) {
      var o = Object.assign({}, lama);
      [['tarif_final', 0, 10, 'Tarif PPh final'], ['tarif_umum', 0, 60, 'Tarif umum'], ['diskon_umum', 0, 100, 'Diskon tarif umum'], ['tarif_bunga', 0, 50, 'Tarif pajak bunga']].forEach(function (x) { if (v[x[0]] !== undefined) o[x[0]] = desimal(v[x[0]], x[1], x[2], x[3], x[0]); });
      [['masa_final', 0, 20, 'Masa PPh final (tahun pajak)'], ['tgl_setor', 1, 28, 'Tanggal batas setor'], ['tgl_lapor', 1, 28, 'Tanggal batas lapor']].forEach(function (x) { if (v[x[0]] !== undefined) o[x[0]] = angka(v[x[0]], x[1], x[2], x[3]); });
      if (v.batas_omzet !== undefined) o.batas_omzet = angka(F.bulat(v.batas_omzet), 0, 1e15, 'Batas omzet');
      if (v.batas_bunga !== undefined) o.batas_bunga = angka(F.bulat(v.batas_bunga), 0, 1e9, 'Batas bunga bebas pajak');
      if (v.spt_tahunan !== undefined) { S.wajib(/^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v.spt_tahunan), 'Batas SPT Tahunan format MM-DD (contoh 04-30).', 'spt_tahunan'); o.spt_tahunan = v.spt_tahunan; }
      o.kategori = lama.kategori || {}; o.koreksi = lama.koreksi || {};   // diubah lewat halaman Pajak (beralasan, tercatat)
      return o;
    },
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    laporan: function (v, lama) {
      var pct = Number(String(v.penyisihan_pct == null ? lama.penyisihan_pct : v.penyisihan_pct).replace(',', '.'));
      S.wajib(pct >= 0 && pct <= 100, 'Persentase penyisihan 0–100%.', 'penyisihan_pct');
      return { dasar: F.rapikan(v.dasar, 80) || 'SAK EMKM', penyisihan_pct: Math.round(pct * 100) / 100, kota: F.rapikan(v.kota, 40) || lama.kota || 'Bontang' };
    }
  };

  S.daftar('setelan.get', {
    roles: B, fn: function (ctx) {
      var o = {}; Object.keys(VALID).forEach(function (k) { o[k] = S.setelan(ctx, k); });
      var cid = ctx.env.prop('GOOGLE_CLIENT_ID') || '';
      o.google = { aktif: !!cid, samar: cid ? cid.slice(0, 6) + '••••••' + cid.slice(-28) : '' };
      o.nama_nomor = S.NAMA_NOMOR; o.ada_transaksi = ctx.db.all('Bukti').some(function (b) { return b.kelompok !== 'saldo_awal'; });
      return o;
    }
  });
  S.daftar('setelan.simpan', {
    roles: B, tulis: true, fn: function (ctx, p) {
      var k = String(p.kelompok || ''); S.wajib(VALID[k], 'Kelompok pengaturan tidak dikenal.');
      var lama = S.setelan(ctx, k), baru = VALID[k](p.nilai || {}, lama);
      S.simpanSetelan(ctx, k, baru);
      S.audit(ctx, 'ubah_setelan', 'Pengaturan', k, { sebelum: lama, sesudah: baru });
      if (k === 'simpanan' && Number(lama.wajib) !== Number(baru.wajib) && S.Simpanan) S.Simpanan.hitungUlangSaldo(ctx, null);
<<<<<<< HEAD
      if (k === 'usaha' && baru.gerai_umum) S.Akun.pastikan(ctx, '4130');
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      return baru;
    }
  });
  /* R5 gas-rahasia-script-properties: allowlist kunci, respons tersamar */
  S.daftar('setelan.googleClientId', {
    roles: B, tulis: true, fn: function (ctx, p) {
      var v = F.rapikan(p.nilai, 200);
      if (v === '__HAPUS__') ctx.env.setProp('GOOGLE_CLIENT_ID', '');
      else { S.wajib(/^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(v), 'Client ID harus berakhiran .apps.googleusercontent.com', 'nilai'); ctx.env.setProp('GOOGLE_CLIENT_ID', v); }
      S.audit(ctx, 'ubah_rahasia', 'ScriptProperties', 'GOOGLE_CLIENT_ID', v === '__HAPUS__' ? 'dihapus' : 'diperbarui');
      return { aktif: v !== '__HAPUS__' };
    }
  });

  /* ---------- pengguna ---------- */
  function publik(u, ang) {
    return { id: u.id, username: u.username, nama: u.nama, email: u.email, role: u.role, peran: S.PERAN[u.role], member_id: u.member_id, no_anggota: ang ? ang.no_anggota : '', aktif: Number(u.is_active) === 1,
      terkunci: !!(u.terkunci_sampai && Number(u.terkunci_sampai) > Date.now()), google: !!u.google_id, wajib_ganti_pin: Number(u.wajib_ganti_pin) === 1, login_terakhir: u.login_terakhir };
  }
  S.daftar('pengguna.list', {
    roles: B, fn: function (ctx, p) {
      var ang = {}; ctx.db.all('Anggota').forEach(function (a) { ang[a.id] = a; });
      var q = F.rapikan(p.q).toLowerCase();
      return ctx.db.all('Pengguna').filter(function (u) { return (!p.role || u.role === p.role) && (!q || (u.nama + ' ' + u.username + ' ' + u.email).toLowerCase().indexOf(q) >= 0); })
        .sort(function (a, b) { var r = { bendahara: 0, pengurus: 1, anggota: 2 }; return r[a.role] - r[b.role] || (a.nama < b.nama ? -1 : 1); }).slice(0, 300).map(function (u) { return publik(u, ang[u.member_id]); });
    }
  });
  function bendaharaAktif(ctx, kecuali) { return ctx.db.all('Pengguna').filter(function (u) { return u.role === 'bendahara' && Number(u.is_active) === 1 && u.id !== kecuali; }).length; }
  S.daftar('pengguna.simpan', {
    roles: B, tulis: true, fn: function (ctx, p) {
      var ada = p.id ? ctx.db.get('Pengguna', p.id) : null, semua = ctx.db.all('Pengguna');
      var email = F.rapikan(p.email, 80).toLowerCase(), err = {};
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) err.email = 'Format email tidak valid.';
      if (email && semua.some(function (u) { return u.email && u.email.toLowerCase() === email && (!ada || u.id !== ada.id); })) err.email = 'Email sudah ditautkan ke akun lain.';
      if (ada && ada.role === 'anggota') {                      // akun anggota: hanya tautan email & status
        if (Object.keys(err).length) throw galat('VALIDATION', err.email, err);
        var patchA = { email: email, is_active: p.aktif === false ? 0 : 1 }; if (email !== ada.email) patchA.google_id = '';
        if (patchA.is_active !== Number(ada.is_active)) patchA.sesi_ver = (Number(ada.sesi_ver) || 0) + 1;
        ctx.db.update('Pengguna', ada.id, S.cap(ctx, patchA)); S.audit(ctx, 'ubah', 'Pengguna', ada.id, { email: email ? 'ditautkan' : 'dilepas', aktif: patchA.is_active });
        return { id: ada.id };
      }
      var role = ['bendahara', 'pengurus'].indexOf(p.role) >= 0 ? p.role : 'pengurus', username = F.rapikan(p.username, 30).toLowerCase(), nama = F.rapikan(p.nama, 80);
      if (!nama) err.nama = 'Nama wajib diisi.';
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) err.username = 'Username 3–30 karakter: huruf kecil, angka, titik, garis.';
      else if (semua.some(function (u) { return String(u.username).toLowerCase() === username && (!ada || u.id !== ada.id); })) err.username = 'Username sudah dipakai.';
      if (Object.keys(err).length) throw galat('VALIDATION', err[Object.keys(err)[0]], err);
      var aktif = p.aktif === false ? 0 : 1;
      if (ada) {
        if (ada.role === 'bendahara' && (role !== 'bendahara' || !aktif)) S.wajib(bendaharaAktif(ctx, ada.id) > 0, 'Harus tersisa minimal satu Bendahara aktif.');
        var patch = { nama: nama, username: username, email: email, role: role, is_active: aktif };
        if (email !== ada.email) patch.google_id = '';
        if (role !== ada.role || aktif !== Number(ada.is_active)) patch.sesi_ver = (Number(ada.sesi_ver) || 0) + 1;   // peran/status berubah → sesi lama dicabut
        ctx.db.update('Pengguna', ada.id, S.cap(ctx, patch));
        S.audit(ctx, 'ubah', 'Pengguna', ada.id, { sebelum: { role: ada.role, aktif: ada.is_active, username: ada.username }, sesudah: { role: role, aktif: aktif, username: username } });
        return { id: ada.id };
      }
      var pin = S.Auth.pinAcak(ctx), salt = ctx.env.acak(16), id = S.id(ctx, 'U');
      ctx.db.insert('Pengguna', [S.cap(ctx, { id: id, username: username, nama: nama, email: email, google_id: '', pin_salt: salt, pin_hash: S.Auth.hashPin(ctx, pin, salt), role: role, member_id: F.rapikan(p.member_id, 30), is_active: aktif, auth_provider: 'pin', gagal_login: 0, terkunci_sampai: '', wajib_ganti_pin: 1, sesi_ver: 0, login_terakhir: '' }, true)]);
      S.audit(ctx, 'tambah', 'Pengguna', id, { username: username, role: role });
      return { id: id, pin: pin, identitas: username };
    }
  });
  S.daftar('pengguna.resetPin', {
    roles: B, tulis: true, fn: function (ctx, p) {
      var u = ctx.db.get('Pengguna', p.id); S.wajib(u, 'Pengguna tidak ditemukan.');
      var pin = S.Auth.pinAcak(ctx), salt = ctx.env.acak(16);
      ctx.db.update('Pengguna', u.id, S.cap(ctx, { pin_salt: salt, pin_hash: S.Auth.hashPin(ctx, pin, salt), wajib_ganti_pin: 1, gagal_login: 0, terkunci_sampai: '', sesi_ver: (Number(u.sesi_ver) || 0) + 1 }));
      S.audit(ctx, 'reset_pin', 'Pengguna', u.id, { username: u.username });
      return { pin: pin, identitas: u.role === 'anggota' ? (ctx.db.get('Anggota', u.member_id) || {}).no_anggota || u.username : u.username, nama: u.nama };
    }
  });
  S.daftar('pengguna.bukaKunci', {
    roles: B, tulis: true, fn: function (ctx, p) {
      var u = ctx.db.get('Pengguna', p.id); S.wajib(u, 'Pengguna tidak ditemukan.');
      ctx.db.update('Pengguna', u.id, S.cap(ctx, { gagal_login: 0, terkunci_sampai: '' }));
      S.audit(ctx, 'buka_kunci', 'Pengguna', u.id, null);
      return { ok: true };
    }
  });

  /* ---------- audit log (hanya baca, hanya Bendahara) ---------- */
  S.daftar('audit.list', {
    roles: B, fn: function (ctx, p) {
      var nama = {}; ctx.db.all('Pengguna').forEach(function (u) { nama[u.id] = u.nama; });
      var q = F.rapikan(p.q).toLowerCase(), hal = Math.max(1, Number(p.hal) || 1), per = 40;
      var rows = ctx.db.ekor('AuditLog', 4000).filter(function (r) {
        var tgl = String(r.waktu).slice(0, 10);
        return (!p.dari || tgl >= p.dari) && (!p.sampai || tgl <= p.sampai) && (!p.aksi || r.aksi === p.aksi) && (!p.user || r.user_id === p.user) &&
          (!q || (r.aksi + ' ' + r.tabel + ' ' + r.target_id + ' ' + r.detail + ' ' + (nama[r.user_id] || '')).toLowerCase().indexOf(q) >= 0);
      }).reverse();
      var aksi = {}; rows.forEach(function (r) { aksi[r.aksi] = 1; });
      return { baris: rows.slice((hal - 1) * per, hal * per).map(function (r) { return Object.assign({}, r, { nama: nama[r.user_id] || (r.user_id === 'tamu' ? 'Tamu' : r.user_id) }); }), total: rows.length, hal: hal, per: per, aksi: Object.keys(aksi).sort(), batas: 4000 };
    }
  });
  S.daftar('sistem.info', {
    roles: B, fn: function (ctx) {
      var n = {}; Object.keys(S.SKEMA).forEach(function (t) { if (!S.SKEMA[t].log) n[t] = ctx.db.all(t).length; });
      var sel = 0; Object.keys(n).forEach(function (t) { sel += n[t] * S.SKEMA[t].kol.length; });
      return { versi: S.VERSI, baris: n, perkiraan_sel: sel, batas_sel: 10000000, demo: !!ctx.env.demo };
    }
  });
}]);
