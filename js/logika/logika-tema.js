/* =====================================================================
 * SIM KDKMP — logika-tema.js  (PRD 5.19, FR-19.1–19.14)
 * Template (4 bawaan baca-saja + maks. 10 kustom), draf, terapkan dengan
 * blokir kontras, riwayat versi + kembalikan + reset, logo & identitas,
 * konfigurasi publik untuk halaman login & verifikasi (tanpa data pribadi).
 * Satu tema berlaku untuk semua pengguna (A-23), diterima pada muat berikutnya.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([90, function (S) {
  'use strict';
  var F = S.F, T = S.Tema, galat = S.galat;
  var BATAS_KUSTOM = 10, BATAS_LOGO = 40 * 1024;

  function parse(s, d) { try { return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  S.TemaAktif = function (ctx) {
    if (ctx._tema) return ctx._tema;
    var set = S.setelan(ctx, 'tema'), id = set.aktif_id || 'zamrud', hasil;
    if (T.BAWAAN[id]) hasil = { id: id, nama: T.BAWAAN[id].nama, token: T.validasi(T.BAWAAN[id]), menu: T.menuBawaan(), versi: Number(set.versi) || 1, sumber: id };
    else {
      var r = ctx.db.get('Tema', id);
      if (!r) hasil = { id: 'zamrud', nama: T.BAWAAN.zamrud.nama, token: T.validasi(T.BAWAAN.zamrud), menu: T.menuBawaan(), versi: Number(set.versi) || 1, sumber: 'zamrud' };
      else { var tok; try { tok = T.validasi(parse(r.token, T.BAWAAN.zamrud)); } catch (e) { tok = T.validasi(T.BAWAAN.zamrud); }   // FR-19.10: gagal baca → Zamrud
        hasil = { id: r.id, nama: r.nama, token: tok, menu: T.validasiMenu(parse(r.menu, [])), versi: Number(r.versi) || Number(set.versi) || 1, sumber: r.dasar }; }
    }
    ctx._tema = hasil; return hasil;
  };
  function logo(ctx) {
    var k = S.setelan(ctx, 'logo_kecil'), b = S.setelan(ctx, 'logo_besar'), m = S.setelan(ctx, 'logo_mono');
    return k && b ? { kecil: k, besar: b, mono: m || '' } : null;
  }
  S.logoAktif = logo;

  S.daftar('publik.konfig', {
    publik: true, fn: function (ctx) {
      var prof = S.setelan(ctx, 'profil'), tema = S.TemaAktif(ctx), set = S.setelan(ctx, 'tema'), login = S.setelan(ctx, 'login').identitas || ['no_anggota'];
      var label = { no_anggota: 'Nomor Anggota', nik: 'NIK', username: 'Username' };
      return { versi: tema.versi + '.' + (Number(set.logo_versi) || 0), koperasi: { nama: prof.nama, nama_singkat: tema.token.identitas.nama_singkat || prof.nama_singkat },
        tema: { token: tema.token, nama: tema.nama }, logo: logo(ctx), google_client_id: ctx.env.prop('GOOGLE_CLIENT_ID') || '',
        login: { identitas: login, label: login.map(function (x) { return label[x]; }).join(' / ') }, demo: !!ctx.env.demo, versi_app: S.VERSI };
    }
  });

  S.daftar('tema.daftar', {
    roles: ['bendahara'], fn: function (ctx) {
      var aktif = S.TemaAktif(ctx), rows = ctx.db.all('Tema');
      return {
        aktif: aktif, logo: logo(ctx), batas_kustom: BATAS_KUSTOM, font_layar: T.FONT_LAYAR, font_dokumen: T.FONT_DOKUMEN, ikon_menu: S.IKON_MENU, menu_bawaan: S.MENU_BAWAAN.map(function (m) { return { id: m.id, label: m.label, ikon: m.ikon, grup: m.grup, wajib: !!m.wajib, tahap: m.tahap || 0 }; }),
        nama_singkat_bawaan: S.setelan(ctx, 'profil').nama_singkat,
        bawaan: T.URUT_BAWAAN.map(function (k) { return { id: k, nama: T.BAWAAN[k].nama, ket: T.BAWAAN[k].ket, token: T.validasi(T.BAWAAN[k]), bawaan: true }; }),
        kustom: rows.filter(function (r) { return r.jenis === 'kustom' && r.status !== 'dihapus'; }).map(function (r) { return { id: r.id, nama: r.nama, dasar: r.dasar, token: parse(r.token, null), menu: parse(r.menu, []), diubah_pada: r.diubah_pada, catatan: r.catatan }; }),
        riwayat: rows.filter(function (r) { return r.jenis === 'riwayat'; }).sort(function (a, b) { return Number(b.versi) - Number(a.versi); }).slice(0, 30)
          .map(function (r) { return { id: r.id, versi: Number(r.versi), nama: r.nama, dasar: r.dasar, status: r.status, catatan: r.catatan, oleh: r.dibuat_oleh, pada: r.dibuat_pada }; })
      };
    }
  });

  function hitungKustom(ctx) { return ctx.db.all('Tema').filter(function (r) { return r.jenis === 'kustom' && r.status !== 'dihapus'; }).length; }
  S.daftar('tema.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(!T.BAWAAN[p.id], 'Template bawaan bersifat baca-saja. Tekan Gandakan untuk membuat template kustom.');
      var tok = T.validasi(p.token), menu = T.validasiMenu(p.menu), nama = F.rapikan(p.nama, 40) || 'Template kustom';
      var ada = p.id ? ctx.db.get('Tema', p.id) : null;
      if (ada) { S.wajib(ada.jenis === 'kustom' && ada.status !== 'dihapus', 'Template tidak ditemukan.'); ctx.db.update('Tema', ada.id, S.cap(ctx, { nama: nama, token: JSON.stringify(tok), menu: JSON.stringify(menu), status: 'draf' })); S.audit(ctx, 'tema_draf', 'Tema', ada.id, { nama: nama }); return { id: ada.id }; }
      S.wajib(hitungKustom(ctx) < BATAS_KUSTOM, 'Batas ' + BATAS_KUSTOM + ' template kustom tercapai. Hapus salah satu terlebih dahulu.');
      var id = S.id(ctx, 'T');
      ctx.db.insert('Tema', [S.cap(ctx, { id: id, nama: nama, jenis: 'kustom', dasar: F.rapikan(p.dasar, 40), token: JSON.stringify(tok), menu: JSON.stringify(menu), status: 'draf', versi: 0, catatan: '' }, true)]);
      S.audit(ctx, 'tema_buat', 'Tema', id, { nama: nama, dasar: p.dasar });
      return { id: id };
    }
  });
  S.daftar('tema.gandakan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(hitungKustom(ctx) < BATAS_KUSTOM, 'Batas ' + BATAS_KUSTOM + ' template kustom tercapai.');
      var sumber, nama;
      if (T.BAWAAN[p.dari]) { sumber = { token: T.validasi(T.BAWAAN[p.dari]), menu: S.TemaAktif(ctx).menu }; nama = T.BAWAAN[p.dari].nama; }
      else { var r = ctx.db.get('Tema', p.dari); S.wajib(r && r.status !== 'dihapus', 'Template sumber tidak ditemukan.'); sumber = { token: T.validasi(parse(r.token, {})), menu: parse(r.menu, []) }; nama = r.nama; }
      var id = S.id(ctx, 'T'), nm = F.rapikan(p.nama, 40) || ('Salinan ' + nama).slice(0, 40);
      ctx.db.insert('Tema', [S.cap(ctx, { id: id, nama: nm, jenis: 'kustom', dasar: p.dari, token: JSON.stringify(sumber.token), menu: JSON.stringify(T.validasiMenu(sumber.menu)), status: 'draf', versi: 0, catatan: '' }, true)]);
      S.audit(ctx, 'tema_gandakan', 'Tema', id, { dari: p.dari });
      return { id: id, nama: nm };
    }
  });
  S.daftar('tema.hapus', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var r = ctx.db.get('Tema', p.id); S.wajib(r && r.jenis === 'kustom' && r.status !== 'dihapus', 'Template tidak ditemukan.');
      S.wajib(S.TemaAktif(ctx).sumber !== r.id, 'Template ini sedang aktif dan tidak dapat dihapus.');
      ctx.db.update('Tema', r.id, S.cap(ctx, { status: 'dihapus' }));
      S.audit(ctx, 'tema_hapus', 'Tema', r.id, { nama: r.nama });
      return { ok: true };
    }
  });
  function ringkasToken(t) { return { utama: t.warna.utama, aksen: t.warna.aksen, latar: t.warna.latar, font: t.font.judul + '/' + t.font.isi, sudut: t.bentuk.sudut, sidebar: t.navigasi.sidebar + '/' + t.navigasi.warna_sidebar, dokumen: t.dokumen.kop + '/' + t.dokumen.font }; }
  function terapkan(ctx, tok, menu, sumber, nama, catatan, aksi) {
    var cek = T.periksa(tok);
    if (cek.gagal.length) throw galat('VALIDATION', 'Kontras belum memenuhi 4,5:1: ' + cek.gagal.map(function (g) { return g.nama + ' (' + String(g.rasio).replace('.', ',') + ':1)'; }).join('; ') + '. Gunakan Perbaiki otomatis.', { kontras: cek.gagal.map(function (g) { return g.id; }) });
    var sebelum = S.TemaAktif(ctx), set = S.setelan(ctx, 'tema'), versi = (Number(set.versi) || 1) + 1, id = S.id(ctx, 'R');
    ctx.db.all('Tema').forEach(function (r) { if (r.jenis === 'riwayat' && r.status === 'aktif') ctx.db.update('Tema', r.id, S.cap(ctx, { status: 'arsip' })); });
    ctx.db.insert('Tema', [S.cap(ctx, { id: id, nama: F.rapikan(nama, 40) || 'Tema', jenis: 'riwayat', dasar: F.rapikan(sumber, 40), token: JSON.stringify(tok), menu: JSON.stringify(menu), status: 'aktif', versi: versi, catatan: F.rapikan(catatan, 160) }, true)]);
    S.simpanSetelan(ctx, 'tema', Object.assign({}, set, { aktif_id: id, versi: versi }));
    if (sumber && !T.BAWAAN[sumber]) { var src = ctx.db.get('Tema', sumber); if (src && src.jenis === 'kustom') ctx.db.update('Tema', src.id, S.cap(ctx, { status: 'tersimpan', token: JSON.stringify(tok), menu: JSON.stringify(menu) })); }
    ctx._tema = null;
    S.audit(ctx, aksi || 'tema_terapkan', 'Tema', id, { versi: versi, sebelum: ringkasToken(sebelum.token), sesudah: ringkasToken(tok), sumber: sumber, catatan: catatan || '' });
    return { id: id, versi: versi, peringatan: cek.peringatan.map(function (g) { return g.nama + ' ' + String(g.rasio).replace('.', ',') + ':1'; }) };
  }
  S.daftar('tema.terapkan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var tok = T.validasi(p.token), menu = T.validasiMenu(p.menu), nama = p.nama;
      if (!nama) nama = T.BAWAAN[p.sumber] ? T.BAWAAN[p.sumber].nama : ((ctx.db.get('Tema', p.sumber) || {}).nama || 'Tema kustom');
      return terapkan(ctx, tok, menu, p.sumber || '', nama, p.catatan);
    }
  });
  S.daftar('tema.kembalikan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var r = ctx.db.get('Tema', p.id); S.wajib(r && r.jenis === 'riwayat', 'Versi tidak ditemukan.');
      return terapkan(ctx, T.validasi(parse(r.token, {})), T.validasiMenu(parse(r.menu, [])), r.dasar, r.nama, 'Dikembalikan ke versi ' + r.versi, 'tema_kembalikan');
    }
  });
  S.daftar('tema.reset', {
    roles: ['bendahara'], tulis: true, fn: function (ctx) { return terapkan(ctx, T.validasi(T.BAWAAN.zamrud), T.menuBawaan(), 'zamrud', T.BAWAAN.zamrud.nama, 'Reset ke template bawaan', 'tema_reset'); }
  });

  /* ---------- logo (FR-19.11): turunan persegi dibuat di peramban, server memvalidasi & menyimpan ---------- */
  function cekGambar(d, nama) {
    S.wajib(/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+\/=]+$/.test(String(d || '')), nama + ' harus PNG, WebP, atau JPG.');
    S.wajib(Math.floor(String(d).split(',')[1].length * 3 / 4) <= BATAS_LOGO, nama + ' melebihi 40 KB setelah diperkecil.');
  }
  S.daftar('tema.logo', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      cekGambar(p.kecil, 'Logo kecil'); cekGambar(p.besar, 'Logo besar'); if (p.mono) cekGambar(p.mono, 'Logo monokrom');
      if (p.asli && ctx.env.berkas) { try { ctx.env.berkas.simpan('Logo', 'logo_asli_' + ctx.hariIni + '.png', p.asli); } catch (e) { /* arsip asli opsional */ } }
      S.simpanSetelan(ctx, 'logo_kecil', p.kecil); S.simpanSetelan(ctx, 'logo_besar', p.besar); S.simpanSetelan(ctx, 'logo_mono', p.mono || '');
      var set = S.setelan(ctx, 'tema'); S.simpanSetelan(ctx, 'tema', Object.assign({}, set, { logo_versi: (Number(set.logo_versi) || 0) + 1 }));
      S.audit(ctx, 'logo_ganti', 'Pengaturan', 'logo', null);
      return { ok: true };
    }
  });
  S.daftar('tema.logoBawaan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx) {
      ['logo_kecil', 'logo_besar', 'logo_mono'].forEach(function (k) { if (ctx.db.get('Pengaturan', k)) S.simpanSetelan(ctx, k, ''); });
      var set = S.setelan(ctx, 'tema'); S.simpanSetelan(ctx, 'tema', Object.assign({}, set, { logo_versi: (Number(set.logo_versi) || 0) + 1 }));
      S.audit(ctx, 'logo_bawaan', 'Pengaturan', 'logo', null);
      return { ok: true };
    }
  });
}]);
