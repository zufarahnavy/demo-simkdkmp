/* =====================================================================
 * SIM KDKMP — logika-setup.js
 * Isi awal database yang IDEMPOTEN (aman dijalankan ulang): COA awal,
 * setelan bawaan, periode, dan akun Bendahara pertama. Dipakai oleh
 * setupAwal() di GAS dan oleh seed mode demo. Tidak pernah menimpa data.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([120, function (S) {
  'use strict';
  S.Setup = {
    isiAwal: function (env, o) {
      o = o || {};
      return env.lock(function () {
        var ctx = S.konteks(env), log = [];
        ctx.user = { id: 'sistem', role: 'bendahara' };
        var ada = {}; ctx.db.all('COA').forEach(function (a) { ada[a.kode] = 1; });
        var baru = S.COA_AWAL.filter(function (c) { return !ada[c[0]]; }).map(function (c) {
          var f = c[4], r = { kode: c[0], nama: c[1], kategori: c[2], saldo_normal: c[3], tipe_kas: f.tipe_kas || '', kelompok_arus_kas: f.kelompok_arus_kas || '', pembantu: f.pembantu || '', aktif: 1 };
          ['lancar', 'likuid', 'produktif', 'sensitif_jasa', 'objek_peredaran', 'boleh_dikurangkan', 'usulan'].forEach(function (k) { r[k] = f[k] ? 1 : 0; });
          return S.cap(ctx, r, true);
        });
        if (baru.length) { ctx.db.insert('COA', baru); log.push('+ ' + baru.length + ' akun COA awal'); }
        Object.keys(S.SETELAN_BAWAAN).forEach(function (k) {
          if (!ctx.db.get('Pengaturan', k)) { ctx.db.insert('Pengaturan', [S.cap(ctx, { kunci: k, nilai: JSON.stringify(S.SETELAN_BAWAAN[k]), keterangan: 'Nilai awal (Lampiran B PRD)' }, true)]); log.push('+ setelan ' + k); }
        });
        if (o.tanggal_mulai && !S.setelan(ctx, 'tahun_buku').tanggal_mulai) {
          S.simpanSetelan(ctx, 'tahun_buku', Object.assign({}, S.setelan(ctx, 'tahun_buku'), { tanggal_mulai: o.tanggal_mulai }));
          var th = String(S.Periode.tahunBuku(ctx, o.tanggal_mulai));
          if (!ctx.db.get('Periode', th)) { var rg = S.Periode.rentang(ctx, Number(th)); ctx.db.insert('Periode', [S.cap(ctx, { tahun_buku: th, mulai: rg.mulai, selesai: rg.selesai, status: 'terbuka' }, true)]); }
        }
        var pin = null;
        if (!ctx.db.all('Pengguna').some(function (u) { return u.role === 'bendahara'; })) {
          var b = o.bendahara || {}, salt = env.acak(16);
          pin = b.pin || S.Auth.pinAcak(ctx);
          ctx.db.insert('Pengguna', [S.cap(ctx, { id: b.id || S.id(ctx, 'U'), username: b.username || 'bendahara', nama: b.nama || 'Bendahara', email: b.email || '', google_id: '', pin_salt: salt, pin_hash: S.Auth.hashPin(ctx, pin, salt), role: 'bendahara', member_id: '', is_active: 1, auth_provider: 'pin', gagal_login: 0, terkunci_sampai: '', wajib_ganti_pin: b.pin ? 0 : 1, sesi_ver: 0, login_terakhir: '' }, true)]);
          log.push('+ akun Bendahara "' + (b.username || 'bendahara') + '"');
        }
        S.audit(ctx, 'setup_awal', 'Sistem', '', { langkah: log });
        return { log: log, pin_awal: pin };
      });
    }
  };
}]);
