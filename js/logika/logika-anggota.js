/* =====================================================================
 * SIM KDKMP — logika-anggota.js  (PRD 5.3, FR-2.3, FR-3.x)
 * Daftar anggota (cari/filter/paginasi di server), akun login anggota,
 * foto KTP privat (hanya Bendahara & Pengurus, setiap penayangan tercatat),
 * impor Excel/CSV dengan pindai (dry-run) dan upsert idempoten.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([70, function (S) {
  'use strict';
  var F = S.F, galat = S.galat, Sp = S.Simpanan;
  var LIHAT = ['bendahara', 'pengurus'];

  function cocok(a, q) { return !q || (a.nama + ' ' + a.no_anggota + ' ' + a.nik + ' ' + a.no_hp).toLowerCase().indexOf(q) >= 0; }
  function ringkas(ctx, a, saldo, pakaiNik) {
    var s = saldo[a.id] || {};
    return { id: a.id, no_anggota: a.no_anggota, nama: a.nama, nik: pakaiNik ? a.nik : '', no_hp: a.no_hp, email: a.email, alamat: a.alamat, tanggal_masuk: a.tanggal_masuk, status: a.status, keterangan: a.keterangan,
      ktp: !!a.ktp_file_id, total_simpanan: (Number(s.pokok) || 0) + (Number(s.wajib) || 0) + (Number(s.sukarela) || 0), wajib_sampai: s.wajib_sampai_periode || '' };
  }
  function petaSaldo(ctx) { var m = {}; ctx.db.all('SaldoAnggota').forEach(function (s) { m[s.anggota_id] = s; }); return m; }

  S.daftar('anggota.list', {
    roles: LIHAT, modul: 'anggota', fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), st = p.status || 'semua', hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : Math.min(100, Number(p.per) || 20);
      var semua = ctx.db.all('Anggota'), saldo = petaSaldo(ctx), akun = {};
      ctx.db.all('Pengguna').forEach(function (u) { if (u.member_id) akun[u.member_id] = Number(u.is_active) === 1; });
      var aktif = 0, non = 0, totalSimp = 0;
      semua.forEach(function (a) { if (a.status === 'aktif') aktif++; else non++; var s = saldo[a.id]; if (s) totalSimp += (Number(s.pokok) || 0) + (Number(s.wajib) || 0) + (Number(s.sukarela) || 0); });
      var f = semua.filter(function (a) { return (st === 'semua' || a.status === st) && cocok(a, q); });
      var urut = p.urut === 'nama' ? function (a, b) { return a.nama < b.nama ? -1 : 1; } : p.urut === 'terbaru' ? function (a, b) { return a.tanggal_masuk < b.tanggal_masuk ? 1 : -1; } : function (a, b) { return a.no_anggota < b.no_anggota ? -1 : 1; };
      f.sort(urut);
      var lihatNik = ctx.user.role === 'bendahara';
      return { baris: f.slice((hal - 1) * per, hal * per).map(function (a) { var r = ringkas(ctx, a, saldo, lihatNik); r.punya_akun = a.id in akun; return r; }), total: f.length, hal: hal, per: per,
        footer: { aktif: aktif, nonaktif: non, total_simpanan: totalSimp } };
    }
  });
  S.daftar('anggota.cari', {
    roles: ['bendahara', 'pengurus'], modul: 'anggota', fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase();
      return ctx.db.all('Anggota').filter(function (a) { return (!p.aktif || a.status === 'aktif') && cocok(a, q); }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; }).slice(0, Number(p.batas) || 12)
        .map(function (a) { return { id: a.id, no_anggota: a.no_anggota, nama: a.nama, status: a.status }; });
    }
  });
  /* semua anggota aktif ringkas: untuk grid Setoran Massal (sekali muat, difilter di peramban) */
  S.daftar('anggota.aktifRingkas', {
    roles: ['bendahara'], fn: function (ctx) {
      var per = Sp.perAnggota(ctx);
      return ctx.db.all('Anggota').filter(function (a) { return a.status === 'aktif'; }).sort(function (a, b) { return a.no_anggota < b.no_anggota ? -1 : 1; }).map(function (a) {
        var s = Sp.ringkas(per[a.id]), st = Sp.statusWajib(ctx, a, s);
        return { id: a.id, no_anggota: a.no_anggota, nama: a.nama, pokok_sisa: Math.max(0, Sp.targetPokok(ctx, a) - s.pokok), wajib_berikut: st.berikut, tunggakan: st.tunggakan.length, sukarela: s.sukarela };
      });
    }
  });
  S.daftar('anggota.get', {
    roles: LIHAT, modul: 'anggota', fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.id); S.wajib(a, 'Anggota tidak ditemukan.');
      var s = Sp.ringkas(Sp.perAnggota(ctx)[a.id]), st = Sp.statusWajib(ctx, a, s);
      var u = ctx.db.all('Pengguna').filter(function (x) { return x.member_id === a.id; })[0];
      var r = Object.assign({}, a); delete r.ktp_file_id; delete r.ktp_thumb_id;
      if (ctx.user.role !== 'bendahara') r.nik = '';
      return { anggota: r, ktp: !!a.ktp_file_id, saldo: { pokok: s.pokok, wajib: s.wajib, sukarela: s.sukarela }, pokok_target: Sp.targetPokok(ctx, a), wajib: st,
        akun: u ? { id: u.id, username: u.username, aktif: Number(u.is_active) === 1, email: u.email } : null };
    }
  });
  S.daftar('anggota.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var ada = p.id ? ctx.db.get('Anggota', p.id) : null, semua = ctx.db.all('Anggota'), err = {};
      var v = { nama: F.rapikan(p.nama, 80), nik: F.normNIK(p.nik), alamat: F.rapikan(p.alamat, 240), no_hp: F.normHP(p.no_hp), email: F.rapikan(p.email, 80).toLowerCase(), tanggal_masuk: p.tanggal_masuk, keterangan: F.rapikan(p.keterangan, 240), status: p.status === 'nonaktif' ? 'nonaktif' : 'aktif', pokok_target: F.bulat(p.pokok_target) || '' };
      var no = F.rapikan(p.no_anggota, 30);
      if (!v.nama) err.nama = 'Nama lengkap wajib diisi.';
      if (!/^\d{16}$/.test(v.nik)) err.nik = 'NIK harus 16 digit angka.';
      else if (semua.some(function (a) { return a.nik === v.nik && (!ada || a.id !== ada.id); })) err.nik = 'NIK sudah dipakai anggota lain.';
      if (!v.alamat) err.alamat = 'Alamat wajib diisi.';
      if (!/^0\d{8,13}$/.test(v.no_hp)) err.no_hp = 'Nomor HP tidak valid (contoh 081234567890).';
      if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) err.email = 'Format email tidak valid.';
      if (!F.isTanggal(v.tanggal_masuk)) err.tanggal_masuk = 'Tanggal masuk wajib diisi.';
      if (no && semua.some(function (a) { return String(a.no_anggota).toLowerCase() === no.toLowerCase() && (!ada || a.id !== ada.id); })) err.no_anggota = 'Nomor anggota sudah dipakai.';
      if (Object.keys(err).length) throw galat('VALIDATION', err[Object.keys(err)[0]], err);
      if (ada) {
        var sebelum = {}; Object.keys(v).forEach(function (k) { if (String(ada[k]) !== String(v[k])) sebelum[k] = ada[k]; });
        if (no && no !== ada.no_anggota) { v.no_anggota = no; sebelum.no_anggota = ada.no_anggota; }
        ctx.db.update('Anggota', ada.id, S.cap(ctx, v));
        if (Object.keys(sebelum).length) S.audit(ctx, 'ubah', 'Anggota', ada.id, { sebelum: sebelum });
        if (sebelum.tanggal_masuk !== undefined || sebelum.status !== undefined || sebelum.pokok_target !== undefined) Sp.hitungUlangSaldo(ctx, [ada.id]);
        return { id: ada.id, no_anggota: v.no_anggota || ada.no_anggota };
      }
      v.id = S.id(ctx, 'A'); v.no_anggota = no || S.Nomor.ambil(ctx, 'ANG', v.tanggal_masuk); v.ktp_file_id = ''; v.ktp_thumb_id = '';
      ctx.db.insert('Anggota', [S.cap(ctx, v, true)]);
      Sp.hitungUlangSaldo(ctx, [v.id]);
      S.audit(ctx, 'tambah', 'Anggota', v.id, { no: v.no_anggota, nama: v.nama });
      return { id: v.id, no_anggota: v.no_anggota };
    }
  });
  S.daftar('anggota.status', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.id); S.wajib(a, 'Anggota tidak ditemukan.');
      var st = p.status === 'aktif' ? 'aktif' : 'nonaktif';
      if (st === 'nonaktif') S.wajib(F.rapikan(p.alasan).length >= 3, 'Tuliskan alasan menonaktifkan.', 'alasan');
      ctx.db.update('Anggota', a.id, S.cap(ctx, { status: st, keterangan: st === 'nonaktif' ? F.rapikan((a.keterangan ? a.keterangan + ' · ' : '') + 'Nonaktif ' + ctx.hariIni + ': ' + p.alasan, 240) : a.keterangan }));
      S.audit(ctx, st === 'aktif' ? 'aktifkan' : 'nonaktifkan', 'Anggota', a.id, { alasan: p.alasan || '' });
      return { status: st };   // riwayat tidak dihapus (FR-3.6)
    }
  });
  S.daftar('anggota.buatAkun', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.id); S.wajib(a, 'Anggota tidak ditemukan.');
      S.wajib(!ctx.db.all('Pengguna').some(function (u) { return u.member_id === a.id; }), 'Anggota ini sudah memiliki akun login.');
      var pin = S.Auth.pinAcak(ctx), salt = ctx.env.acak(16), id = S.id(ctx, 'U');
      ctx.db.insert('Pengguna', [S.cap(ctx, { id: id, username: a.no_anggota, nama: a.nama, email: a.email || '', google_id: '', pin_salt: salt, pin_hash: S.Auth.hashPin(ctx, pin, salt), role: 'anggota', member_id: a.id, is_active: 1, auth_provider: 'pin', gagal_login: 0, terkunci_sampai: '', wajib_ganti_pin: 1, sesi_ver: 0, login_terakhir: '' }, true)]);
      S.audit(ctx, 'buat_akun', 'Pengguna', id, { anggota: a.no_anggota });
      return { pin: pin, identitas: a.no_anggota, nama: a.nama };   // PIN ditampilkan SEKALI, tidak disimpan dalam bentuk asli
    }
  });

  /* ---------- KTP (FR-3.3, FR-3.4): data pribadi sensitif ---------- */
  var BATAS_FOTO = 700 * 1024, BATAS_THUMB = 60 * 1024;
  function ukuranB64(s) { s = String(s || '').replace(/^data:[^,]+,/, ''); return Math.floor(s.length * 3 / 4); }
  S.daftar('anggota.ktpUnggah', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.id); S.wajib(a, 'Anggota tidak ditemukan.');
      var foto = String(p.foto || ''), thumb = String(p.thumb || '');
      S.wajib(/^data:image\/(jpeg|png);base64,/.test(foto) && /^data:image\/(jpeg|png);base64,/.test(thumb), 'Foto KTP harus JPG atau PNG.');
      S.wajib(ukuranB64(foto) <= BATAS_FOTO, 'Foto KTP terlalu besar setelah dikompres. Coba foto dengan resolusi lebih kecil.');
      S.wajib(ukuranB64(thumb) <= BATAS_THUMB, 'Thumbnail terlalu besar.');
      var idF = ctx.env.berkas.simpan('KTP', 'ktp_' + a.no_anggota + '.jpg', foto), idT = ctx.env.berkas.simpan('KTP', 'ktp_' + a.no_anggota + '_thumb.jpg', thumb);
      var lama = [a.ktp_file_id, a.ktp_thumb_id];
      ctx.db.update('Anggota', a.id, S.cap(ctx, { ktp_file_id: idF, ktp_thumb_id: idT }));
      lama.forEach(function (id) { if (id) try { ctx.env.berkas.hapus(id); } catch (e) { /* berkas lama sudah tidak ada */ } });
      S.audit(ctx, lama[0] ? 'ktp_ganti' : 'ktp_unggah', 'Anggota', a.id, { no: a.no_anggota });
      return { ok: true };
    }
  });
  S.daftar('anggota.ktpHapus', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.id); S.wajib(a && a.ktp_file_id, 'Foto KTP tidak ada.');
      [a.ktp_file_id, a.ktp_thumb_id].forEach(function (id) { if (id) try { ctx.env.berkas.hapus(id); } catch (e) { } });
      ctx.db.update('Anggota', a.id, S.cap(ctx, { ktp_file_id: '', ktp_thumb_id: '' }));
      S.audit(ctx, 'ktp_hapus', 'Anggota', a.id, { no: a.no_anggota });
      return { ok: true };
    }
  });
  S.daftar('anggota.ktpLihat', {
    roles: LIHAT, modul: 'ktp', tulis: true, fn: function (ctx, p) {
      var a = ctx.db.get('Anggota', p.id); S.wajib(a && a.ktp_file_id, 'Foto KTP belum diunggah.');
      var f = ctx.env.berkas.baca(a.ktp_file_id);
      S.audit(ctx, 'ktp_lihat', 'Anggota', a.id, { no: a.no_anggota });
      return { nama: a.nama, no_anggota: a.no_anggota, foto: f };
    }
  });
  S.daftar('anggota.galeri', {
    roles: LIHAT, modul: 'ktp', tulis: true, fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), st = p.status || 'semua', hal = Math.max(1, Number(p.hal) || 1), per = 24;
      var f = ctx.db.all('Anggota').filter(function (a) { return (st === 'semua' || a.status === st) && cocok(a, q) && (!p.adaFoto || a.ktp_thumb_id); }).sort(function (a, b) { return a.no_anggota < b.no_anggota ? -1 : 1; });
      var isi = f.slice((hal - 1) * per, hal * per).map(function (a) {
        var t = ''; if (a.ktp_thumb_id) try { t = ctx.env.berkas.baca(a.ktp_thumb_id, true); } catch (e) { t = ''; }
        return { id: a.id, no_anggota: a.no_anggota, nama: a.nama, status: a.status, thumb: t };
      });
      S.audit(ctx, 'galeri_lihat', 'Anggota', '', { hal: hal, jumlah: isi.length });
      return { baris: isi, total: f.length, hal: hal, per: per, berfoto: ctx.db.all('Anggota').filter(function (a) { return a.ktp_file_id; }).length };
    }
  });

  /* ---------- impor anggota (FR-2.3, gas-migrasi-database): pindai dulu, upsert per Nomor Anggota/NIK ---------- */
  S.daftar('anggota.impor', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var dry = p.dryRun !== false, semua = ctx.db.all('Anggota'), byNo = {}, byNik = {}, lihat = {};
      semua.forEach(function (a) { byNo[String(a.no_anggota).toLowerCase()] = a; byNik[a.nik] = a; });
      var lap = { tambah: 0, perbarui: 0, lewati: 0, galat: [] }, baru = [];
      (p.baris || []).slice(0, 2000).forEach(function (r, i) {
        var no = F.rapikan(r.no_anggota, 30), v = { nama: F.rapikan(r.nama, 80), nik: F.normNIK(r.nik), alamat: F.rapikan(r.alamat, 240), no_hp: F.normHP(r.no_hp), email: F.rapikan(r.email, 80).toLowerCase(), tanggal_masuk: String(r.tanggal_masuk || '').trim(), keterangan: F.rapikan(r.keterangan, 240) };
        var m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/.exec(v.tanggal_masuk); if (m) v.tanggal_masuk = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
        var salah = !v.nama ? 'nama kosong' : !/^\d{16}$/.test(v.nik) ? 'NIK bukan 16 digit' : !F.isTanggal(v.tanggal_masuk) ? 'tanggal masuk tidak valid (dd/mm/yyyy)' : '';
        var kunci = (no || v.nik).toLowerCase();
        if (!salah && lihat[kunci]) salah = 'ganda di berkas impor';
        if (salah) { lap.galat.push({ baris: i + 2, nama: v.nama, pesan: salah }); return; }
        lihat[kunci] = 1;
        var ada = (no && byNo[no.toLowerCase()]) || byNik[v.nik];
        if (ada) {
          var patch = {}; ['nama', 'alamat', 'no_hp', 'email', 'keterangan'].forEach(function (k) { if (v[k] && String(ada[k]) !== v[k]) patch[k] = v[k]; });
          if (byNik[v.nik] && byNik[v.nik].id !== ada.id) { lap.galat.push({ baris: i + 2, nama: v.nama, pesan: 'NIK dipakai anggota lain' }); return; }
          if (Object.keys(patch).length) { lap.perbarui++; if (!dry) ctx.db.update('Anggota', ada.id, S.cap(ctx, patch)); } else lap.lewati++;
          return;
        }
        lap.tambah++;
        if (!dry) { v.id = S.id(ctx, 'A'); v.no_anggota = no || S.Nomor.ambil(ctx, 'ANG', v.tanggal_masuk); v.status = 'aktif'; v.ktp_file_id = ''; v.ktp_thumb_id = ''; v.pokok_target = ''; baru.push(S.cap(ctx, v, true)); byNik[v.nik] = v; }
      });
      if (!dry) {
        if (baru.length) ctx.db.insert('Anggota', baru);
        Sp.hitungUlangSaldo(ctx, baru.map(function (a) { return a.id; }));
        S.audit(ctx, 'impor_anggota', 'Anggota', '', { tambah: lap.tambah, perbarui: lap.perbarui, lewati: lap.lewati, galat: lap.galat.length });
      }
      lap.dryRun = dry; return lap;
    }
  });
}]);
