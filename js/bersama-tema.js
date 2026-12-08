/* =====================================================================
 * SIM KDKMP — bersama-tema.js  (PRD 5.19, 7.3, 7.4, 7.9)
 * Mesin token tema: 4 template bawaan, penurunan warna, keluaran variabel
 * CSS, pemeriksa kontras WCAG (FR-19.4), perbaikan otomatis, dan validasi
 * token di server (FR-19.13). Dipakai browser & server (Bersama_Tema.gs).
 * Komponen UI TIDAK boleh memakai warna tertanam: semua lewat variabel ini.
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([20, function (S) {
  'use strict';
  var T = S.Tema = {};

  T.FONT_LAYAR = ['Plus Jakarta Sans', 'Inter', 'Lato', 'Manrope', 'DM Sans', 'Poppins', 'Nunito Sans', 'Source Serif 4'];
  /* A-24: sebelum diuji konversi PDF di server, dokumen memakai font sistem */
  T.FONT_DOKUMEN = { sans: { label: 'Sans (Arial / Helvetica)', css: 'Arial, Helvetica, sans-serif' }, serif: { label: 'Serif (Times New Roman)', css: '"Times New Roman", Times, serif' } };
  T.SUDUT = { tajam: { kartu: 6, tombol: 6, isian: 4 }, sedang: { kartu: 12, tombol: 10, isian: 8 }, bulat: { kartu: 20, tombol: 999, isian: 12 } };
  T.WARNA_DASAR = ['utama', 'aksen'];
  T.WARNA_LANJUT = ['latar', 'permukaan', 'teks', 'teks_redup', 'garis', 'sukses', 'peringatan', 'bahaya'];
  T.LABEL = {
    utama: 'Utama', aksen: 'Aksen', latar: 'Latar', permukaan: 'Permukaan', teks: 'Teks', teks_redup: 'Teks redup', garis: 'Garis',
    sukses: 'Sukses', peringatan: 'Peringatan', bahaya: 'Bahaya', utama_gelap: 'Utama gelap', utama_lembut: 'Utama lembut',
    sukses_lembut: 'Sukses lembut', peringatan_lembut: 'Peringatan lembut', bahaya_lembut: 'Bahaya lembut'
  };

  function dok(kop, font) { return { kop: kop || 'kiri', aksen: '', font: font || 'sans', ukuran: 11, tabel: 'tipis', catatan_kaki: '' }; }

  /* ---------- 4 template bawaan (baca-saja, dapat digandakan) ---------- */
  T.BAWAAN = {
    zamrud: {
      nama: 'Zamrud Elegan', ket: 'Bawaan. Hijau teal pekat, latar netral, merah lencana hanya sebagai aksen.',
      warna: { utama: '#02403E', utama_gelap: '#012E2D', utama_lembut: '#E6EFEE', aksen: '#FA0101', latar: '#F6F6F6', permukaan: '#FFFFFF', teks: '#17282A', teks_redup: '#5B6B6B', garis: '#E4E6E6',
        sukses: '#1F7A4D', sukses_lembut: '#E4F3EA', peringatan: '#7A4B00', peringatan_lembut: '#FFF4D6', bahaya: '#C4161C', bahaya_lembut: '#FDECEC',
        grafik: ['#02403E', '#ACC7C9', '#3E7D78', '#B39B5B', '#7FA3A6', '#D5E3E3'] },
      font: { judul: 'Plus Jakarta Sans', isi: 'Plus Jakarta Sans', ukuran: 'normal' },
      bentuk: { sudut: 'sedang' }, kepadatan: 'nyaman',
      gaya: { bayangan: 'lembut', header_tabel: 'terang', kartu_saldo: 'gelap' },
      navigasi: { sidebar: 'penuh', warna_sidebar: 'terang' }, dokumen: dok('kiri', 'sans')
    },
    merahputih: {
      nama: 'Merah Putih Klasik', ket: 'Identitas merah-putih yang kuat dengan huruf judul serif.',
      warna: { utama: '#9E1217', utama_gelap: '#7A0E12', utama_lembut: '#F7E8E8', aksen: '#5A5857', latar: '#FAF7F3', permukaan: '#FFFFFF', teks: '#241B1A', teks_redup: '#62595A', garis: '#ECE4DE',
        sukses: '#1F7A4D', sukses_lembut: '#E4F3EA', peringatan: '#7A4B00', peringatan_lembut: '#FFF4D6', bahaya: '#B3141A', bahaya_lembut: '#FBEAEA',
        grafik: ['#9E1217', '#D9C7C2', '#5A5857', '#C88A3A', '#B9A6A0', '#EADBD6'] },
      font: { judul: 'Source Serif 4', isi: 'Lato', ukuran: 'normal' },
      bentuk: { sudut: 'sedang' }, kepadatan: 'nyaman',
      gaya: { bayangan: 'lembut', header_tabel: 'utama', kartu_saldo: 'gelap' },
      navigasi: { sidebar: 'penuh', warna_sidebar: 'terang' }, dokumen: dok('tengah', 'serif')
    },
    teal: {
      nama: 'Teal Simkopdes', ket: 'Nuansa Simkopdes: sidebar berwarna, sudut membulat.',
      warna: { utama: '#1D505C', utama_gelap: '#143A43', utama_lembut: '#E5EEF0', aksen: '#999A4A', latar: '#F4F5F1', permukaan: '#FFFFFF', teks: '#16262A', teks_redup: '#56676B', garis: '#E2E5DF',
        sukses: '#1F7A4D', sukses_lembut: '#E4F3EA', peringatan: '#7A4B00', peringatan_lembut: '#FFF4D6', bahaya: '#C4161C', bahaya_lembut: '#FDECEC',
        grafik: ['#1D505C', '#A9C1C6', '#999A4A', '#4F7E89', '#C9CB95', '#DCE6E8'] },
      font: { judul: 'Nunito Sans', isi: 'Nunito Sans', ukuran: 'normal' },
      bentuk: { sudut: 'bulat' }, kepadatan: 'nyaman',
      gaya: { bayangan: 'lembut', header_tabel: 'utama', kartu_saldo: 'gelap' },
      navigasi: { sidebar: 'penuh', warna_sidebar: 'utama' }, dokumen: dok('kiri', 'sans')
    },
    minimal: {
      nama: 'Minimal Putih', ket: 'Tajam dan padat, cocok untuk tabel Bendahara.',
      warna: { utama: '#1F2937', utama_gelap: '#111827', utama_lembut: '#EEF0F3', aksen: '#02403E', latar: '#FFFFFF', permukaan: '#FFFFFF', teks: '#111827', teks_redup: '#5B6472', garis: '#E5E7EB',
        sukses: '#1F7A4D', sukses_lembut: '#E4F3EA', peringatan: '#7A4B00', peringatan_lembut: '#FFF4D6', bahaya: '#C4161C', bahaya_lembut: '#FDECEC',
        grafik: ['#1F2937', '#CBD5E1', '#02403E', '#64748B', '#94A3B8', '#E2E8F0'] },
      font: { judul: 'Inter', isi: 'Inter', ukuran: 'normal' },
      bentuk: { sudut: 'tajam' }, kepadatan: 'ringkas',
      gaya: { bayangan: 'tanpa', header_tabel: 'terang', kartu_saldo: 'terang' },
      navigasi: { sidebar: 'ringkas', warna_sidebar: 'terang' }, dokumen: dok('kiri', 'sans')
    }
  };
  T.URUT_BAWAAN = ['zamrud', 'merahputih', 'teal', 'minimal'];

  /* ---------- utilitas warna ---------- */
  var HEX = /^#[0-9A-Fa-f]{6}$/;
  T.isHex = function (h) { return HEX.test(String(h || '')); };
  function rgb(h) { h = String(h).replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase(); }
  T.rgb = rgb; T.hex = hex;
  T.rgbTeks = function (h) { return rgb(h).join(', '); };
  T.campur = function (a, b, t) { var x = rgb(a), y = rgb(b); return hex([0, 1, 2].map(function (i) { return x[i] + (y[i] - x[i]) * t; })); };
  T.luminansi = function (h) {
    var c = rgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  T.kontras = function (a, b) { var x = T.luminansi(a), y = T.luminansi(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function keHsl(h) {
    var c = rgb(h).map(function (v) { return v / 255; }), mx = Math.max.apply(null, c), mn = Math.min.apply(null, c), l = (mx + mn) / 2, s = 0, hh = 0, d = mx - mn;
    if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === c[0] ? (c[1] - c[2]) / d + (c[1] < c[2] ? 6 : 0) : mx === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4; hh /= 6; }
    return [hh, s, l];
  }
  function dariHsl(h, s, l) {
    function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }
    if (!s) return hex([l * 255, l * 255, l * 255]);
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return hex([f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]);
  }
  T.geserTerang = function (h, dl) { var x = keHsl(h); return dariHsl(x[0], x[1], Math.max(0, Math.min(1, x[2] + dl))); };
  T.teksDiAtas = function (bg) { return T.kontras('#FFFFFF', bg) >= 4.5 ? '#FFFFFF' : (T.kontras('#FFFFFF', bg) >= T.kontras('#111111', bg) ? '#FFFFFF' : '#111111'); };

  T.salin = function (o) { return JSON.parse(JSON.stringify(o)); };
  /* Token tersimpan → token lengkap (warna turunan diisi bila kosong/rusak) */
  T.lengkapi = function (tok) {
    var dasar = T.BAWAAN.zamrud, t = T.salin(tok || dasar);
    ['font', 'bentuk', 'gaya', 'navigasi', 'dokumen'].forEach(function (k) { t[k] = Object.assign({}, dasar[k], t[k] || {}); });
    t.warna = Object.assign({}, dasar.warna, t.warna || {});
    if (!Array.isArray(t.warna.grafik) || t.warna.grafik.length !== 6) t.warna.grafik = dasar.warna.grafik.slice();
    if (!t.kepadatan) t.kepadatan = dasar.kepadatan;
    t.identitas = Object.assign({ nama_singkat: '' }, t.identitas || {});
    return t;
  };
  /* Saat Admin mengganti warna dasar, pasangan turunannya ikut dihitung (FR-19.3 mode Dasar) */
  T.turunkan = function (w, kunci) {
    if (kunci === 'utama' || !kunci) { w.utama_gelap = T.campur(w.utama, '#000000', 0.28); w.utama_lembut = T.campur(w.utama, '#FFFFFF', 0.9); }
    ['sukses', 'peringatan', 'bahaya'].forEach(function (k) { if (kunci === k || !kunci) w[k + '_lembut'] = T.campur(w[k], '#FFFFFF', 0.88); });
    if (kunci === 'utama' || !kunci) w.grafik[0] = w.utama;
    return w;
  };

  /* ---------- token → variabel CSS (FR-19.10) ---------- */
  function warnaSidebar(t) {
    var w = t.warna, onU = T.teksDiAtas(w.utama);
    if (t.navigasi.warna_sidebar === 'utama') return { bg: w.utama, teks: T.campur('#FFFFFF', w.utama, 0.2), hover: T.campur(w.utama, '#FFFFFF', 0.1), aktifBg: w.permukaan, aktifTeks: w.utama, judul: T.campur('#FFFFFF', w.utama, 0.4), garis: T.campur(w.utama, '#FFFFFF', 0.14) };
    return { bg: w.permukaan, teks: w.teks_redup, hover: w.utama_lembut, aktifBg: w.utama, aktifTeks: onU, judul: w.teks_redup, garis: w.garis };
  }
  function warnaHeaderTabel(t) { var w = t.warna; return t.gaya.header_tabel === 'utama' ? { bg: w.utama, teks: T.teksDiAtas(w.utama) } : { bg: T.campur(w.permukaan, w.latar === w.permukaan ? '#F3F4F6' : w.latar, 0.6), teks: w.teks_redup }; }
  function warnaKartuSaldo(t) { var w = t.warna; return t.gaya.kartu_saldo === 'gelap' ? { bg: w.utama, bg2: w.utama_gelap, teks: '#FFFFFF', redup: T.campur('#FFFFFF', w.utama, 0.28) } : { bg: w.utama_lembut, bg2: w.utama_lembut, teks: w.utama, redup: w.teks_redup }; }
  T.css = function (tok) {
    var t = T.lengkapi(tok), w = t.warna, sd = T.SUDUT[t.bentuk.sudut] || T.SUDUT.sedang, sb = warnaSidebar(t), th = warnaHeaderTabel(t), ks = warnaKartuSaldo(t);
    var fJ = T.FONT_LAYAR.indexOf(t.font.judul) >= 0 ? t.font.judul : 'Plus Jakarta Sans', fI = T.FONT_LAYAR.indexOf(t.font.isi) >= 0 ? t.font.isi : 'Plus Jakarta Sans';
    var sis = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
    var bay = t.gaya.bayangan === 'tanpa';
    var v = {
      '--bg-canvas': w.latar, '--bg-surface': w.permukaan, '--border-color': w.garis, '--border-strong': T.campur(w.garis, w.teks_redup, 0.28),
      '--color-primary': w.utama, '--color-primary-hover': w.utama_gelap, '--color-primary-soft': w.utama_lembut, '--color-on-primary': T.teksDiAtas(w.utama),
      '--color-primary-rgb': T.rgbTeks(w.utama), '--color-sage': w.grafik[1], '--color-accent-red': w.aksen, '--color-on-accent': T.teksDiAtas(w.aksen),
      '--text-primary': w.teks, '--text-muted': w.teks_redup, '--text-faint': T.campur(w.teks_redup, w.permukaan, 0.35),
      '--fill-subtle': T.campur(w.permukaan, w.latar === w.permukaan ? '#F1F3F5' : w.latar, 0.7), '--fill-hover': T.campur(w.permukaan, w.utama_lembut, 0.6),
      '--success': w.sukses, '--success-soft': w.sukses_lembut, '--warning': w.peringatan, '--warning-soft': w.peringatan_lembut, '--danger': w.bahaya, '--danger-soft': w.bahaya_lembut,
      '--sidebar-bg': sb.bg, '--sidebar-text': sb.teks, '--sidebar-hover': sb.hover, '--sidebar-active-bg': sb.aktifBg, '--sidebar-active-text': sb.aktifTeks, '--sidebar-heading': sb.judul, '--sidebar-line': sb.garis,
      '--th-bg': th.bg, '--th-text': th.teks, '--hero-bg': ks.bg, '--hero-bg-2': ks.bg2, '--hero-text': ks.teks, '--hero-muted': ks.redup,
      '--font-heading': '"' + fJ + '", ' + sis, '--font-body': '"' + fI + '", ' + sis, '--fs-root': t.font.ukuran === 'besar' ? '18px' : '16px',
      '--radius': sd.kartu + 'px', '--radius-btn': sd.tombol + 'px', '--radius-input': sd.isian + 'px', '--radius-sm': Math.min(sd.kartu, 8) + 'px',
      '--shadow-1': bay ? 'none' : '0 1px 2px rgba(' + T.rgbTeks(w.utama) + ', .06)',
      '--shadow-2': bay ? '0 0 0 1px ' + w.garis : '0 4px 16px rgba(' + T.rgbTeks(w.utama) + ', .07)',
      '--shadow-3': '0 24px 48px -16px rgba(' + T.rgbTeks(w.teks) + ', .28), 0 4px 12px rgba(' + T.rgbTeks(w.teks) + ', .06)',
      '--ring': '0 0 0 3px rgba(' + T.rgbTeks(w.utama) + ', .22)'
    };
    w.grafik.forEach(function (c, i) { v['--chart-' + (i + 1)] = c; });
    return ':root{' + Object.keys(v).map(function (k) { return k + ':' + v[k]; }).join(';') + '}';
  };
  T.atribut = function (tok) { var t = T.lengkapi(tok); return { 'data-padat': t.kepadatan === 'ringkas' ? 'ringkas' : 'nyaman', 'data-sidebar': t.navigasi.sidebar === 'ringkas' ? 'ringkas' : 'penuh', 'data-sb-warna': t.navigasi.warna_sidebar }; };
  T.fontDipakai = function (tok) { var t = T.lengkapi(tok); var a = [t.font.judul]; if (t.font.isi !== t.font.judul) a.push(t.font.isi); return a.filter(function (f) { return T.FONT_LAYAR.indexOf(f) >= 0; }); };
  T.urlFont = function (daftar) {
    if (!daftar.length) return '';
    return 'https://fonts.googleapis.com/css2?' + daftar.map(function (f) { return 'family=' + f.replace(/ /g, '+') + ':wght@400;500;600;700'; }).join('&') + '&display=swap';
  };

  /* ---------- pemeriksaan kontras (FR-19.4) ---------- */
  T.periksa = function (tok) {
    var t = T.lengkapi(tok), w = t.warna, sb = warnaSidebar(t), th = warnaHeaderTabel(t), ks = warnaKartuSaldo(t), h = [];
    function p(id, nama, fg, bg, teks, kunci) { var r = T.kontras(fg, bg); h.push({ id: id, nama: nama, fg: fg, bg: bg, rasio: Math.round(r * 100) / 100, batas: teks ? 4.5 : 3, teks: !!teks, lulus: r >= (teks ? 4.5 : 3), kunci: kunci }); }
    p('teks_latar', 'Teks utama di atas Latar', w.teks, w.latar, 1, ['teks', 'latar']);
    p('teks_permukaan', 'Teks utama di atas Permukaan', w.teks, w.permukaan, 1, ['teks', 'permukaan']);
    p('redup_permukaan', 'Teks redup di atas Permukaan', w.teks_redup, w.permukaan, 1, ['teks_redup', 'permukaan']);
    p('redup_latar', 'Teks redup di atas Latar', w.teks_redup, w.latar, 1, ['teks_redup', 'latar']);
    p('tombol', 'Teks pada tombol Utama', T.teksDiAtas(w.utama), w.utama, 1, ['utama']);
    p('tautan', 'Tautan (Utama) di atas Permukaan', w.utama, w.permukaan, 1, ['utama', 'permukaan']);
    p('menu_aktif', 'Teks item menu aktif', sb.aktifTeks, sb.aktifBg, 1, t.navigasi.warna_sidebar === 'utama' ? ['utama', 'permukaan'] : ['utama']);
    if (t.navigasi.warna_sidebar === 'utama') p('menu', 'Teks menu di sidebar berwarna', sb.teks, sb.bg, 1, ['utama']);
    p('kartu_saldo', 'Teks kartu saldo utama', ks.teks, ks.bg, 1, t.gaya.kartu_saldo === 'gelap' ? ['utama'] : ['utama', 'utama_lembut']);
    p('header_tabel', 'Teks header tabel', th.teks, th.bg, 1, ['utama']);
    p('bahaya', 'Teks Bahaya di atas latar lembutnya', w.bahaya, w.bahaya_lembut, 1, ['bahaya', 'bahaya_lembut']);
    p('sukses', 'Teks Sukses di atas latar lembutnya', w.sukses, w.sukses_lembut, 1, ['sukses', 'sukses_lembut']);
    p('peringatan', 'Teks Peringatan di atas latar lembutnya', w.peringatan, w.peringatan_lembut, 1, ['peringatan', 'peringatan_lembut']);
    p('galat', 'Teks galat (Bahaya) di atas Permukaan', w.bahaya, w.permukaan, 1, ['bahaya', 'permukaan']);
    p('grafik_sorot', 'Batang grafik tersorot (Utama)', w.grafik[0], w.permukaan, 0, ['grafik']);
    p('aksen', 'Garis aksen & titik notifikasi', w.aksen, w.permukaan, 0, ['aksen']);
    return { daftar: h, gagal: h.filter(function (x) { return x.teks && !x.lulus; }), peringatan: h.filter(function (x) { return !x.teks && !x.lulus; }) };
  };
  T.bolehTerapkan = function (tok) { return T.periksa(tok).gagal.length === 0; };

  /* Perbaiki otomatis: geser kecerahan warna terdekat sampai lolos (FR-19.4) */
  T.perbaiki = function (tok) {
    var t = T.lengkapi(tok), w = t.warna, putaran = 0, cek;
    function kejar(kunci, lawan, target) {
      var gelap = T.luminansi(w[lawan]) > 0.35, n = 0;
      while (T.kontras(w[kunci], w[lawan]) < target && n++ < 60) w[kunci] = T.geserTerang(w[kunci], gelap ? -0.015 : 0.015);
    }
    while ((cek = T.periksa(t)).gagal.length && putaran++ < 6) {
      cek.gagal.forEach(function (g) {
        switch (g.id) {
          case 'teks_latar': kejar('teks', 'latar', 4.6); break;
          case 'teks_permukaan': kejar('teks', 'permukaan', 4.6); break;
          case 'redup_permukaan': kejar('teks_redup', 'permukaan', 4.6); break;
          case 'redup_latar': kejar('teks_redup', 'latar', 4.6); break;
          case 'bahaya': kejar('bahaya', 'bahaya_lembut', 4.6); break;
          case 'galat': kejar('bahaya', 'permukaan', 4.6); break;
          case 'sukses': kejar('sukses', 'sukses_lembut', 4.6); break;
          case 'peringatan': kejar('peringatan', 'peringatan_lembut', 4.6); break;
          default: /* tombol, tautan, menu, kartu saldo, header: gelapkan Utama */
            var n = 0; while (n++ < 60 && T.periksa(t).gagal.some(function (x) { return x.kunci.indexOf('utama') >= 0; })) w.utama = T.geserTerang(w.utama, -0.015);
            T.turunkan(w, 'utama');
        }
      });
    }
    return t;
  };

  /* ---------- validasi token di server (FR-19.13): tanpa CSS bebas ---------- */
  T.validasi = function (tok) {
    if (!tok || typeof tok !== 'object') throw new Error('Token tema tidak valid.');
    var t = T.lengkapi(tok), w = t.warna, salah = [];
    Object.keys(w).forEach(function (k) {
      if (k === 'grafik') { w.grafik = w.grafik.map(function (c, i) { if (!T.isHex(c)) salah.push('Warna grafik ' + (i + 1)); return String(c).toUpperCase(); }); return; }
      if (!T.LABEL[k]) { delete w[k]; return; }
      if (!T.isHex(w[k])) salah.push(T.LABEL[k]); else w[k] = w[k].toUpperCase();
    });
    if (T.FONT_LAYAR.indexOf(t.font.judul) < 0 || T.FONT_LAYAR.indexOf(t.font.isi) < 0) salah.push('Font di luar daftar kurasi');
    function enumOk(v, d, nama) { if (d.indexOf(v) < 0) salah.push(nama); }
    enumOk(t.font.ukuran, ['normal', 'besar'], 'Ukuran dasar'); enumOk(t.bentuk.sudut, ['tajam', 'sedang', 'bulat'], 'Sudut');
    enumOk(t.kepadatan, ['nyaman', 'ringkas'], 'Kepadatan'); enumOk(t.gaya.bayangan, ['tanpa', 'lembut'], 'Bayangan');
    enumOk(t.gaya.header_tabel, ['terang', 'utama'], 'Header tabel'); enumOk(t.gaya.kartu_saldo, ['gelap', 'terang'], 'Kartu saldo');
    enumOk(t.navigasi.sidebar, ['penuh', 'ringkas'], 'Gaya sidebar'); enumOk(t.navigasi.warna_sidebar, ['terang', 'utama'], 'Warna sidebar');
    var d = t.dokumen; enumOk(d.kop, ['kiri', 'tengah'], 'Gaya kop'); enumOk(d.tabel, ['tipis', 'penuh'], 'Gaya tabel dokumen');
    if (!T.FONT_DOKUMEN[d.font]) salah.push('Font dokumen di luar daftar lolos uji PDF');
    d.ukuran = Number(d.ukuran); if ([10, 11, 12].indexOf(d.ukuran) < 0) salah.push('Ukuran teks dokumen');
    if (d.aksen && !T.isHex(d.aksen)) salah.push('Warna aksen dokumen');
    d.catatan_kaki = S.F.rapikan(d.catatan_kaki, 160);
    var bersih = { warna: w, font: { judul: t.font.judul, isi: t.font.isi, ukuran: t.font.ukuran }, bentuk: { sudut: t.bentuk.sudut }, kepadatan: t.kepadatan,
      gaya: { bayangan: t.gaya.bayangan, header_tabel: t.gaya.header_tabel, kartu_saldo: t.gaya.kartu_saldo },
      navigasi: { sidebar: t.navigasi.sidebar, warna_sidebar: t.navigasi.warna_sidebar }, identitas: { nama_singkat: S.F.rapikan(t.identitas.nama_singkat, 32) }, dokumen: { kop: d.kop, aksen: d.aksen ? d.aksen.toUpperCase() : '', font: d.font, ukuran: d.ukuran, tabel: d.tabel, catatan_kaki: d.catatan_kaki } };
    if (salah.length) { var e = new Error('Nilai tema tidak valid: ' + salah.join(', ') + '.'); e.code = 'VALIDATION'; throw e; }
    return bersih;
  };
  /* Menu: hanya tampilan; id harus dikenal, label di-escape saat dirender, ikon dari set bawaan */
  T.validasiMenu = function (menu) {
    var kenal = {}; S.MENU_BAWAAN.forEach(function (m) { kenal[m.id] = m; });
    var hasil = [], lihat = {};
    (Array.isArray(menu) ? menu : []).forEach(function (m, i) {
      if (!m || !kenal[m.id] || lihat[m.id]) return; lihat[m.id] = 1;
      var b = kenal[m.id];
      hasil.push({ id: m.id, label: S.F.rapikan(m.label || b.label, 24) || b.label, ikon: S.IKON_MENU.indexOf(m.ikon) >= 0 ? m.ikon : b.ikon,
        grup: m.grup === 'lainnya' ? 'lainnya' : 'utama', tampil: b.wajib ? true : m.tampil !== false, urut: i });
    });
    S.MENU_BAWAAN.forEach(function (b) { if (!lihat[b.id]) hasil.push({ id: b.id, label: b.label, ikon: b.ikon, grup: b.grup, tampil: true, urut: hasil.length }); });
    return hasil;
  };
  T.menuBawaan = function () { return T.validasiMenu([]); };
}]);
