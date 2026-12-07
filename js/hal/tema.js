/* =====================================================================
 * SIM KDKMP — Tampilan & Tema (PRD 5.16 · FR-19.1–19.13, w_41–42)
 * Admin mengubah template, warna, huruf, tata letak, menu, logo, dan gaya
 * dokumen lewat DRAF dengan pratinjau langsung (desktop/HP, beranda/masuk/
 * dokumen, bandingkan). Kontras WCAG diperiksa sebelum Terapkan; server
 * memvalidasi ulang token (hex, font kurasi, enum) — tidak ada CSS bebas.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, T = SIM.Tema, Dk = SIM.Dok, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var TAB = [['template', 'Template'], ['warna', 'Warna & Huruf'], ['tata', 'Tata Letak & Menu'], ['dokumen', 'Dokumen']];
  function salin(o) { return JSON.parse(JSON.stringify(o)); }
  function sama(a, b) { return JSON.stringify(a) === JSON.stringify(b); }

  /* ---------- pratinjau dalam iframe: CSS aplikasi asli + token draf ---------- */
  function htmlPratinjau(tok, menu, halaman, hp) {
    var t = T.lengkapi(tok), at = T.atribut(t), url = T.urlFont(T.fontDipakai(t)), sprite = (D.getElementById('sprite-ikon') || {}).outerHTML || '';
    var kepala = '<!DOCTYPE html><html lang="id" ' + Object.keys(at).map(function (k) { return k + '="' + at[k] + '"'; }).join(' ') + ' data-animasi="mati"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      (url ? '<link rel="stylesheet" href="' + e(url) + '">' : '') + '<link rel="stylesheet" href="css/app.css?v=' + SIM.VERSI + '"><style>' + T.css(t) + 'body{overflow:hidden}.sidebar{height:auto;min-height:100%}</style></head><body>' + sprite;
    var nama = e((t.identitas && t.identitas.nama_singkat) || 'KDKMP Tanjung Laut Indah'), logo = e(TemaApp.logo('kecil'));
    if (halaman === 'masuk') return kepala + '<div class="layar-login"><section class="login-panel"><div class="login-cap"><img src="' + e(TemaApp.logo('besar')) + '" alt=""></div><h1>SIM Pembukuan KDKMP</h1><p>Pembukuan koperasi, otomatis dan terpadu</p></section>' +
      '<section class="login-form-wadah"><form class="login-form"><h2>Masuk</h2><p class="sub">Silakan masuk menggunakan Nomor Anggota dan PIN Anda.</p><div class="fld"><label>Username atau Nomor Anggota</label><input class="inp" placeholder="Contoh: KDKMP-0001"></div>' +
      '<div class="fld" style="margin-top:18px"><label>PIN (6 digit)</label>' + X.pinHtml('p') + '</div><button type="button" class="btn primer penuh" style="margin-top:22px;--h:48px">Masuk</button></form></section></div></body></html>';
    var menuHtml = menu.filter(function (m) { return m.tampil; }).map(function (m, i) { return '<a class="sb-item' + (i === 0 ? ' aktif' : '') + '" data-tip="' + e(m.label) + '">' + ik(m.ikon) + '<span class="sb-lbl">' + e(m.label) + '</span></a>'; }).join('');
    var isi = '<div class="kepala-hal sapaan"><div class="judul"><h1>Selamat pagi, Mastono</h1><div class="meta"><span>Tahun buku 2026 · Desember 2026</span></div></div><div class="aksi"><button class="btn">' + ik('refresh-cw', 'kecil') + 'Segarkan</button><button class="btn primer">' + ik('circle-plus', 'kecil') + 'Setor Simpanan</button></div></div>' +
      '<div class="grid g-2-1"><div class="tumpuk" style="gap:var(--celah)"><section class="hero"><span class="cakram"><img src="' + logo + '" alt=""></span><div><div class="lbl-hero">Total Saldo Koperasi</div><div class="angka-hero">Rp 59.585.000</div><div style="margin-top:10px"><span class="pct naik">' + ik('trending-up') + '+2,5%</span></div></div><div class="baris bungkus" style="gap:8px"><span class="chip-hero">' + ik('banknote', 'kecil') + 'Kas Tunai Rp 7.258.000</span><span class="chip-hero">' + ik('landmark', 'kecil') + 'Bank Rp 52.327.000</span></div></section>' +
      '<div class="grid g4 kpi">' + [['Saldo Kas Tunai', 'Rp 7.258.000', 'banknote'], ['Saldo Bank', 'Rp 52.327.000', 'landmark'], ['Total Ekuitas', 'Rp 43.580.000', 'scale'], ['Estimasi SHU', 'Rp 3.210.000', 'trending-up']].map(function (k) { return '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">' + k[0] + '</span><span class="ikon-kotak">' + ik(k[2]) + '</span></div><div class="nilai">' + k[1] + '</div><div class="sub"><span class="pct naik">' + ik('trending-up') + '+1,0%</span></div></div>'; }).join('') + '</div></div>' +
      '<div class="kartu pad aksi-cepat"><h2 style="margin-bottom:14px">Aksi Cepat</h2><button class="btn primer penuh">' + ik('circle-plus') + 'Setor Simpanan</button><div class="grid g2 tetap" style="margin-top:10px"><button class="btn">' + ik('layers', 'kecil') + 'Setoran Massal</button><button class="btn">' + ik('file-text', 'kecil') + 'Dokumen</button></div>' +
      '<hr class="garis"><div class="baris bungkus" style="gap:6px"><span class="badge sukses">Sah</span><span class="badge peringatan">Draf</span><span class="badge bahaya">Dibatalkan</span><span class="badge utama">Kas</span></div><p class="kecil" style="margin-top:12px"><a>Lihat semua transaksi</a></p></div></div>' +
      '<div class="kartu" style="margin-top:var(--celah)"><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tanggal</th><th>No. Bukti</th><th>Uraian</th><th class="uang">Jumlah</th></tr></thead><tbody>' +
      [['07 Des 2026', 'BKM-029', 'Setoran massal anggota', '+ Rp 1.480.000', 'nilai-masuk'], ['06 Des 2026', 'BKK-046', 'Pembelian ATK dan materai', '− Rp 150.000', 'nilai-keluar'], ['03 Des 2026', 'BKM-028', 'Setoran simpanan — Usman', '+ Rp 110.000', 'nilai-masuk']].map(function (r) { return '<tr><td class="angka">' + r[0] + '</td><td class="angka">' + r[1] + '</td><td>' + r[2] + '</td><td class="uang ' + r[4] + '">' + r[3] + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
    return kepala + '<div class="app"><aside class="sidebar"><div class="sb-kepala"><span class="sb-logo"><img src="' + logo + '" alt=""></span><span class="sb-nama">' + nama + '</span></div><nav class="sb-nav"><div class="sb-grup label-grup">Menu Utama</div>' + menuHtml + '</nav></aside>' +
      '<div class="utama"><header class="topbar"><button class="ikon-btn tb-menu">' + ik('menu') + '</button><div class="tb-judul">Beranda</div><div class="tb-cari">' + ik('search') + '<span>Cari anggota atau nomor bukti…</span></div><div class="ujung baris" style="gap:10px"><span class="ikon-btn">' + ik('bell') + '<span class="titik-merah"></span></span><span class="tb-user"><span class="avatar gelap">MS</span><span class="tumpuk"><span class="nama">Mastono</span><span class="badge utama">Bendahara</span></span></span></div></header>' +
      '<main class="isi">' + isi + '</main></div></div>' + (hp ? '<nav class="bawah-nav"><a class="aktif"><span class="pil">' + ik('layout-dashboard') + '</span>Beranda</a><a><span class="pil">' + ik('piggy-bank') + '</span>Simpanan</a><a><span class="pil">' + ik('wallet') + '</span>Kas</a><a><span class="pil">' + ik('menu') + '</span>Menu</a></nav>' : '') + '</body></html>';
  }
  function htmlDokumen(tok) {
    var t = T.lengkapi(tok), prof = (Sesi.boot && Sesi.boot.koperasi) ? Object.assign({}, SIM.SETELAN_BAWAAN.profil, { nama: Sesi.boot.koperasi.nama }) : SIM.SETELAN_BAWAAN.profil;
    var L = Dk.lembar('kwitansi', Dk.contoh('kwitansi'), prof);
    return Dk.html([L], { ukuran: 'A5', template: t.dokumen, aksenTema: t.warna.utama, profil: prof, logo: TemaApp.logo('kop'), logoMono: TemaApp.logo('mono'), dicetak: 'pratinjau', urlVerifikasi: 'contoh', cssTambahan: '@media screen{body{padding:10mm;width:148mm;box-sizing:border-box;background:#fff}}' });
  }
  function pasangBingkai(wadah, html, lebar, tinggiMaks) {
    var muat = Math.max(200, wadah.clientWidth - 32), skala = Math.min(1, muat / lebar), tinggi = Math.round(Math.min(tinggiMaks || 860, lebar * 1.25));
    wadah.innerHTML = '<div class="layar" style="width:' + lebar + 'px;height:' + tinggi + 'px;transform:scale(' + skala + ');margin-left:' + Math.max(0, (muat - lebar * skala) / 2) + 'px;margin-bottom:' + Math.round(tinggi * skala - tinggi) + 'px"><iframe title="Pratinjau tema" style="width:' + lebar + 'px;height:' + tinggi + 'px" sandbox="allow-same-origin"></iframe></div>';
    wadah.querySelector('iframe').srcdoc = html;
  }

  /* ---------- turunan logo persegi + monokrom (dibuat di peramban, maks. 40 KB) ---------- */
  function gambarPersegi(img, n, mono) {
    var c = D.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d'), s = Math.min(n / img.width, n / img.height) * .92, w = img.width * s, h = img.height * s;
    g.imageSmoothingQuality = 'high'; g.drawImage(img, (n - w) / 2, (n - h) / 2, w, h);
    if (mono) { var d = g.getImageData(0, 0, n, n), p = d.data; for (var i = 0; i < p.length; i += 4) { var l = .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2], v = l < 170 ? 0 : 255; p[i] = p[i + 1] = p[i + 2] = v; if (p[i + 3] < 40) p[i + 3] = 0; } g.putImageData(d, 0, 0); }
    var url = c.toDataURL('image/png');
    if (url.length * .75 > 40 * 1024) { url = c.toDataURL('image/webp', .9); if (url.indexOf('image/webp') < 0 || url.length * .75 > 40 * 1024) url = c.toDataURL('image/webp', .75); }
    return url;
  }
  function unggahLogo(selesai) {
    var inp = D.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/webp,image/jpeg,image/svg+xml';
    inp.onchange = function () {
      var b = inp.files[0]; if (!b) return; if (b.size > 4 * 1048576) return UI.toast('Logo maksimal 4 MB.', 'bahaya');
      var rd = new FileReader(); rd.onload = function () {
        var img = new Image(); img.onload = function () {
          var kecil = gambarPersegi(img, 96), besar = gambarPersegi(img, 320), mono = gambarPersegi(img, 240, true);
          var m = UI.modal({ judul: 'Pratinjau logo', sub: 'Logo diletakkan di kanvas persegi agar tidak gepeng. Versi monokrom dipakai pada struk.', isi: '<div class="baris bungkus" style="gap:18px;justify-content:center;align-items:flex-end">' +
            [['Sidebar 40 px', kecil, 40], ['Login / pemuat', besar, 120], ['Monokrom (struk)', mono, 80]].map(function (x) { return '<div class="tengah"><div style="width:' + x[2] + 'px;height:' + x[2] + 'px;margin:0 auto 8px;border-radius:12px;background:#fff;border:1px solid var(--border-color);display:grid;place-items:center"><img src="' + x[1] + '" alt="" style="width:100%;height:100%;object-fit:contain"></div><span class="mini redup">' + x[0] + '</span></div>'; }).join('') + '</div>',
            kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Simpan logo</button>' });
          m.aksi({ ok: function (btn) { UI.kerja(btn, function () { return T2('tema.logo', { kecil: kecil, besar: besar, mono: mono }); }).then(function () { m.tutup(); UI.toast('Logo diperbarui di aplikasi & dokumen.', 'ok'); TemaApp.segarkan(); if (selesai) selesai(); }).catch(function () { }); } });
        }; img.onerror = function () { UI.toast('Berkas bukan gambar yang valid.', 'bahaya'); }; img.src = rd.result;
      }; rd.readAsDataURL(b);
    };
    inp.click();
  }
  function T2(a, p) { return W.T(a, p); }

  /* ---------- terapkan ke aplikasi yang sedang berjalan ---------- */
  function segarkanAplikasi() {
    return TemaApp.segarkan().then(function () { return Q('auth.boot', {}, { paksa: true }); }).then(function (b) { Sesi.terapkanBoot(b); Shell.pasang(b); Shell.aktifkan(R.sekarang, R.def('tema')); });
  }

  R.daftar('tema', {
    judul: 'Tampilan & Tema', kerangka: 'form', peran: ['bendahara'],
    muat: function () { return [['tema.daftar', {}]]; },
    render: function (ctx) {
      var tab = TAB.map(function (x) { return x[0]; }).indexOf(ctx.q.tab) >= 0 ? ctx.q.tab : 'template';
      return Q('tema.daftar', {}).then(function (d) {
        if (ctx.basi()) return;
        var st = ctx.st;
        if (!st.draf || st.versiAktif !== d.aktif.versi) { st.draf = { sumber: d.aktif.sumber || d.aktif.id, nama: d.aktif.nama, token: salin(d.aktif.token), menu: salin(d.aktif.menu) }; st.versiAktif = d.aktif.versi; }
        var dr = st.draf, w = dr.token.warna, cek = T.periksa(dr.token), berubah = !sama(dr.token, d.aktif.token) || !sama(dr.menu, d.aktif.menu);
        st.hal = st.hal || 'beranda'; st.alat = st.alat || 'desktop'; if (tab === 'dokumen') st.hal = 'dokumen';
        var semuaTpl = d.bawaan.concat(d.kustom);
        function swatch(t) { var c = t.warna; return '<div class="swatch"><i style="background:' + e(c.utama) + '"></i><i style="background:' + e(c.latar) + '"></i><i style="background:' + e(c.permukaan) + '"></i><i style="background:' + e(c.teks) + '"></i><i style="background:' + e(c.aksen) + ';flex:.35"></i></div>'; }
        var panel = {
          template: '<div class="grid g2" style="gap:12px">' + semuaTpl.map(function (t) {
            var aktif = (d.aktif.sumber || d.aktif.id) === t.id;
            return '<div class="kartu-template' + (dr.sumber === t.id ? ' aktif' : '') + '" data-tpl="' + e(t.id) + '" tabindex="0" role="button">' + swatch(t.token) + '<div class="baris antara"><b class="kecil">' + e(t.nama) + '</b>' + (aktif ? '<span class="badge sukses">Aktif</span>' : t.bawaan ? '<span class="badge">Bawaan</span>' : '<span class="badge utama">Kustom</span>') + '</div>' +
              '<p class="mini redup" style="margin-top:4px;min-height:2.4em">' + e(t.ket || 'Template kustom' + (t.diubah_pada ? ' · ' + String(t.diubah_pada).slice(0, 10) : '')) + '</p>' +
              '<div class="baris" style="gap:6px;margin-top:8px"><button class="btn kecil" data-a="gandakan" data-id="' + e(t.id) + '">' + ik('copy', 'kecil') + 'Gandakan</button>' + (t.bawaan ? '' : '<button class="btn kecil hantu" data-a="hapusTpl" data-id="' + e(t.id) + '" aria-label="Hapus template">' + ik('trash-2', 'kecil') + '</button>') + '</div></div>';
          }).join('') + '</div><p class="mini redup" style="margin-top:10px">' + e(d.kustom.length) + ' dari ' + e(d.batas_kustom) + ' template kustom. Template bawaan baca-saja — gandakan untuk mengubahnya.</p>' +
            '<hr class="garis"><div class="baris antara" style="margin-bottom:10px"><h3>Riwayat versi</h3><button class="btn kecil hantu" data-a="reset">' + ik('rotate-ccw', 'kecil') + 'Reset ke Zamrud</button></div>' +
            (d.riwayat.length ? '<div class="tumpuk" style="gap:6px">' + d.riwayat.slice(0, 8).map(function (r) { return '<div class="peringatan-item" style="cursor:default"><span class="ik-p">' + ik('history') + '</span><span class="tumbuh" style="min-width:0"><b class="kecil">Versi ' + e(r.versi) + ' · ' + e(r.nama) + '</b><span class="mini redup potong" style="display:block">' + e(r.catatan || '') + ' · ' + e(String(r.pada).replace('T', ' ').slice(0, 16)) + '</span></span>' + (r.status === 'aktif' ? '<span class="badge sukses">Aktif</span>' : '<button class="btn kecil" data-a="kembalikan" data-id="' + e(r.id) + '">Kembalikan</button>') + '</div>'; }).join('') + '</div>' : '<p class="mini redup">Belum ada riwayat.</p>'),
          warna: '<div class="label-grup" style="margin-bottom:6px">Warna dasar</div>' + T.WARNA_DASAR.concat(['__lanjut']).concat(T.WARNA_LANJUT).map(function (k) {
            if (k === '__lanjut') return '<div class="label-grup" style="margin:18px 0 6px">Warna lanjutan</div>';
            return '<div class="warna-baris"><input type="color" data-warna="' + k + '" value="' + e(w[k]) + '" aria-label="' + e(T.LABEL[k]) + '"><input class="inp" data-hex="' + k + '" value="' + e(w[k]) + '" maxlength="7" spellcheck="false" aria-label="Kode hex ' + e(T.LABEL[k]) + '"><span class="tumbuh kecil"><b>' + e(T.LABEL[k]) + '</b>' + (k === 'aksen' ? '<span class="mini redup" style="display:block">Hanya untuk lencana, garis ≤3 px & titik notifikasi — tidak untuk teks.</span>' : '') + '</span></div>';
          }).join('') +
            '<div class="label-grup" style="margin:18px 0 8px">Palet grafik</div><div class="baris bungkus" style="gap:8px">' + w.grafik.map(function (c, i) { return '<input type="color" data-grafik="' + i + '" value="' + e(c) + '" aria-label="Warna grafik ' + (i + 1) + '" style="width:44px;height:34px;border:1px solid var(--border-color);border-radius:8px;padding:2px;background:var(--bg-surface)">'; }).join('') + '</div>' +
            '<div class="form" style="margin-top:18px">' + X.fld('f_judul', 'Huruf judul', X.sel('f_judul', d.font_layar, dr.token.font.judul, ' data-font="judul"'), { l: 'l3' }) + X.fld('f_isi', 'Huruf isi', X.sel('f_isi', d.font_layar, dr.token.font.isi, ' data-font="isi"'), { l: 'l3' }) +
            '<div class="fld"><label>Ukuran teks dasar</label>' + X.segmen('t_ukuran', [['normal', 'Normal'], ['besar', 'Besar (lebih mudah dibaca)']], dr.token.font.ukuran) + '<input type="hidden" name="t_ukuran" data-tok="font.ukuran" value="' + e(dr.token.font.ukuran) + '"></div></div>' +
            '<hr class="garis"><div class="baris antara" style="margin-bottom:10px"><h3>Pemeriksa kontras (WCAG)</h3><button class="btn kecil' + (cek.gagal.length ? ' primer' : '') + '" data-a="perbaiki">' + ik('wand-sparkles', 'kecil') + 'Perbaiki otomatis</button></div>' +
            '<div class="kontras-daftar">' + cek.daftar.map(function (c) { return '<div class="kontras-baris"><span class="contoh" style="background:' + e(c.bg) + ';color:' + e(c.fg) + '">Aa</span><span class="tumbuh">' + e(c.nama) + '</span><b class="angka">' + e(String(c.rasio).replace('.', ',')) + ':1</b>' + (c.lulus ? '<span class="badge sukses">Lulus</span>' : c.teks ? '<span class="badge bahaya">Gagal</span>' : '<span class="badge peringatan">Peringatan</span>') + '</div>'; }).join('') + '</div>' +
            '<p class="mini redup" style="margin-top:8px">Teks wajib ≥ 4,5:1 (memblokir Terapkan). Elemen non-teks ≥ 3:1 (peringatan).</p>',
          tata: '<div class="form">' + X.fld('nama_singkat', 'Nama singkat di sidebar', '<input class="inp" data-tok="identitas.nama_singkat" maxlength="32" value="' + e(dr.token.identitas.nama_singkat || d.nama_singkat_bawaan) + '">', { bantu: 'Maksimal 32 karakter.' }) + '</div>' +
            [['Sudut', 'bentuk.sudut', [['tajam', 'Tajam'], ['sedang', 'Sedang'], ['bulat', 'Bulat']]], ['Kepadatan', 'kepadatan', [['nyaman', 'Nyaman'], ['ringkas', 'Ringkas']]], ['Bayangan kartu', 'gaya.bayangan', [['lembut', 'Lembut'], ['tanpa', 'Tanpa']]],
              ['Header tabel', 'gaya.header_tabel', [['terang', 'Terang'], ['utama', 'Warna utama']]], ['Kartu saldo', 'gaya.kartu_saldo', [['gelap', 'Gelap'], ['terang', 'Terang']]], ['Sidebar', 'navigasi.sidebar', [['penuh', 'Penuh 248 px'], ['ringkas', 'Ringkas 72 px']]], ['Warna sidebar', 'navigasi.warna_sidebar', [['terang', 'Terang'], ['utama', 'Warna utama']]]].map(function (o) {
              var v = o[1].split('.').reduce(function (a, k) { return a[k]; }, dr.token);
              return '<div class="fld" style="margin-top:14px"><label>' + o[0] + '</label><div class="opsi-ubin">' + o[2].map(function (x) { return '<button type="button" data-ubin="' + o[1] + '" data-v="' + x[0] + '" class="' + (v === x[0] ? 'aktif' : '') + '">' + e(x[1]) + '</button>'; }).join('') + '</div></div>';
            }).join('') +
            '<hr class="garis"><div class="baris antara bungkus" style="gap:12px"><div style="flex:1 1 220px"><h3>Logo koperasi</h3><p class="mini redup">PNG/WebP/JPG transparan dianjurkan; turunan persegi & monokrom dibuat otomatis.</p></div><div class="baris" style="gap:8px"><img src="' + e(TemaApp.logo('kecil')) + '" alt="" style="width:40px;height:40px;border-radius:10px;border:1px solid var(--border-color);background:#fff">' +
            '<button class="btn kecil" data-a="logo">' + ik('upload', 'kecil') + 'Ganti</button>' + (d.logo ? '<button class="btn kecil hantu" data-a="logoBawaan">Bawaan</button>' : '') + '</div></div>' +
            '<hr class="garis"><h3 style="margin-bottom:4px">Menu</h3><p class="mini redup" style="margin-bottom:12px">Atur urutan, nama, ikon, grup, dan tampil/sembunyi. Beranda & Pengaturan selalu tampil. Menyembunyikan menu tidak menggantikan hak akses.</p><div class="menu-atur">' +
            dr.menu.map(function (m, i) {
              var b = d.menu_bawaan.filter(function (x) { return x.id === m.id; })[0] || {};
              return '<div class="m-baris" data-i="' + i + '"><div class="tumpuk" style="gap:2px"><button type="button" class="btn ikon hantu kecil" data-a="naik" aria-label="Naikkan"' + (i ? '' : ' disabled') + '>' + ik('chevron-up', 'kecil') + '</button><button type="button" class="btn ikon hantu kecil" data-a="turun" aria-label="Turunkan"' + (i < dr.menu.length - 1 ? '' : ' disabled') + '>' + ik('chevron-down', 'kecil') + '</button></div>' +
                '<div class="grup-inp">' + ik(m.ikon) + '<input class="inp" data-m="label" value="' + e(m.label) + '" maxlength="24" aria-label="Nama menu"></div>' +
                '<select class="inp sembunyi-m" data-m="ikon" aria-label="Ikon">' + d.ikon_menu.map(function (n) { return '<option' + (n === m.ikon ? ' selected' : '') + '>' + e(n) + '</option>'; }).join('') + '</select>' +
                '<select class="inp sembunyi-m" data-m="grup" aria-label="Grup"><option value="utama"' + (m.grup === 'utama' ? ' selected' : '') + '>Utama</option><option value="lainnya"' + (m.grup === 'lainnya' ? ' selected' : '') + '>Lainnya</option></select>' +
                (b.wajib ? '<span class="badge" title="Selalu tampil">' + ik('lock') + '</span>' : '<label class="saklar" title="Tampil"><input type="checkbox" data-m="tampil"' + (m.tampil ? ' checked' : '') + '><span class="jalur"></span></label>') + '</div>';
            }).join('') + '</div>',
          dokumen: '<p class="kecil redup" style="margin-bottom:14px">Berlaku untuk kwitansi, bukti, kartu, dan laporan — layar, cetak, dan PDF memakai renderer yang sama.</p>' +
            [['Gaya kop', 'dokumen.kop', [['kiri', 'Logo kiri'], ['tengah', 'Rata tengah']]], ['Huruf dokumen', 'dokumen.font', Object.keys(d.font_dokumen).map(function (k) { return [k, d.font_dokumen[k].label]; })], ['Ukuran teks', 'dokumen.ukuran', [['10', '10 pt'], ['11', '11 pt'], ['12', '12 pt']]], ['Garis tabel', 'dokumen.tabel', [['tipis', 'Garis tipis'], ['penuh', 'Kotak penuh']]]].map(function (o) {
              var v = String(o[1].split('.').reduce(function (a, k) { return a[k]; }, dr.token));
              return '<div class="fld" style="margin-top:14px"><label>' + o[0] + '</label><div class="opsi-ubin">' + o[2].map(function (x) { return '<button type="button" data-ubin="' + o[1] + '" data-v="' + x[0] + '" class="' + (v === x[0] ? 'aktif' : '') + '">' + e(x[1]) + '</button>'; }).join('') + '</div></div>';
            }).join('') +
            '<div class="warna-baris" style="margin-top:16px"><input type="color" data-dok-aksen value="' + e(dr.token.dokumen.aksen || w.utama) + '" aria-label="Warna aksen dokumen"><span class="tumbuh kecil"><b>Warna aksen dokumen</b><span class="mini redup" style="display:block">' + (dr.token.dokumen.aksen ? 'Khusus dokumen' : 'Mengikuti warna Utama') + '</span></span>' + (dr.token.dokumen.aksen ? '<button class="btn kecil hantu" data-a="aksenIkut">Ikuti Utama</button>' : '') + '</div>' +
            '<div class="form" style="margin-top:14px">' + X.fld('catatan_kaki', 'Catatan kaki dokumen', '<input class="inp" data-tok="dokumen.catatan_kaki" maxlength="160" value="' + e(dr.token.dokumen.catatan_kaki) + '" placeholder="Contoh: Simpan kwitansi ini sebagai bukti sah.">') + '</div>'
        };
        ctx.el.innerHTML = X.kepala('Tampilan & Tema', 'Ubah tampilan tanpa kode. Perubahan berupa draf sampai Anda menekan Terapkan.', '<a class="btn" href="#/dokumen">' + ik('file-text', 'kecil') + 'Pratinjau Dokumen</a>', '<a href="#/pengaturan">Pengaturan</a>' + ik('chevron-right', 'kecil') + '<span>Tampilan & Tema</span>') +
          '<div class="tema-tata"><div class="kartu pad masuk-2"><div class="tab-garis">' + TAB.map(function (x) { return '<a href="#/tema?tab=' + x[0] + '" class="' + (x[0] === tab ? 'aktif' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>' +
          '<div class="baris antara" style="margin-bottom:14px"><div><div class="label-grup">Draf</div><b>' + e(dr.nama) + '</b></div>' + (berubah ? '<span class="badge peringatan">Belum diterapkan</span>' : '<span class="badge sukses">Sama dengan tema aktif</span>') + '</div>' + panel[tab] + '</div>' +
          '<div class="tema-pratinjau masuk-3"><div class="kartu pad"><div class="baris bungkus antara" style="gap:8px;margin-bottom:12px">' +
          '<div class="segmen" data-ph="hal">' + [['beranda', 'Beranda'], ['masuk', 'Masuk'], ['dokumen', 'Dokumen']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (st.hal === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          '<div class="segmen" data-ph="alat">' + [['desktop', 'Desktop'], ['hp', 'HP']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (st.alat === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          '<label class="cek kecil"><input type="checkbox" data-bandingkan' + (st.banding ? ' checked' : '') + '><span>Bandingkan</span></label></div>' +
          '<div data-bingkai></div>' + (cek.gagal.length ? '<div class="banner bahaya" style="margin-top:12px">' + ik('circle-x') + '<div class="tumbuh"><b>' + cek.gagal.length + ' pasangan warna belum terbaca jelas.</b> Terapkan diblokir — buka tab Warna lalu tekan Perbaiki otomatis.</div></div>' : (cek.peringatan.length ? '<p class="mini redup" style="margin-top:10px">' + ik('triangle-alert', 'kecil') + ' ' + e(cek.peringatan.map(function (p) { return p.nama; }).join(', ')) + ' di bawah 3:1 (peringatan).</p>' : '')) + '</div></div></div>' +
          '<div class="bilah-aksi"><span class="kecil redup tumbuh sembunyi-m" style="align-self:center">' + (berubah ? 'Draf berbeda dari tema aktif (versi ' + e(d.aktif.versi) + ').' : 'Tema aktif: ' + e(d.aktif.nama) + ' · versi ' + e(d.aktif.versi)) + '</span>' +
          '<button class="btn" data-a="batal"' + (berubah ? '' : ' disabled') + '>Batalkan</button><button class="btn" data-a="draf">' + ik('save', 'kecil') + 'Simpan Draf</button><button class="btn primer" data-a="terapkan"' + (cek.gagal.length || !berubah ? ' disabled' : '') + '>' + ik('check', 'kecil') + 'Terapkan</button></div>';

        /* pratinjau */
        var bingkai = ctx.el.querySelector('[data-bingkai]');
        function pratinjau() {
          var hp = st.alat === 'hp', lebar = st.hal === 'dokumen' ? 560 : hp ? 390 : 1280, html = function (tok, menu) { return st.hal === 'dokumen' ? htmlDokumen(tok) : htmlPratinjau(tok, menu, st.hal, hp); };
          if (st.banding) {
            bingkai.innerHTML = '<div class="grid g2" style="gap:10px"><div><div class="mini redup tengah" style="margin-bottom:6px">Aktif</div><div class="bingkai-pratinjau" data-a1></div></div><div><div class="mini redup tengah" style="margin-bottom:6px">Draf</div><div class="bingkai-pratinjau" data-a2></div></div></div>';
            pasangBingkai(bingkai.querySelector('[data-a1]'), html(d.aktif.token, d.aktif.menu), lebar, 900); pasangBingkai(bingkai.querySelector('[data-a2]'), html(dr.token, dr.menu), lebar, 900);
          } else { bingkai.innerHTML = '<div class="bingkai-pratinjau"></div>'; pasangBingkai(bingkai.firstChild, html(dr.token, dr.menu), lebar, hp ? 760 : 820); }
        }
        ctx.grafik(pratinjau);
        var segarkanPanel = MR.U.debounce(function () { R.tampilkan({ diam: true }); }, 140);
        var pratinjauRingan = MR.U.debounce(pratinjau, 120);
        function ubahTok(jalur, v, turun, ringan) {
          var k = jalur.split('.'), o = dr.token; for (var i = 0; i < k.length - 1; i++) o = o[k[i]]; o[k[k.length - 1]] = v;
          if (turun) T.turunkan(dr.token.warna, turun);
          if (ringan) pratinjauRingan(); else segarkanPanel();   // saat pemilih warna masih dibuka: hanya pratinjau
        }
        ctx.on('click', '[data-ph] button', function (b) { st[b.parentNode.dataset.ph] = b.dataset.v; MR.qsa('button', b.parentNode).forEach(function (x) { x.classList.toggle('aktif', x === b); }); pratinjau(); });
        ctx.on('change', '[data-bandingkan]', function (c) { st.banding = c.checked; pratinjau(); });
        ctx.on('click', '[data-tpl]', function (k, ev) { if (ev.target.closest('[data-a]')) return; var t = semuaTpl.filter(function (x) { return x.id === k.dataset.tpl; })[0]; st.draf = { sumber: t.id, nama: t.nama, token: salin(t.token), menu: salin(t.menu && t.menu.length ? t.menu : dr.menu) }; R.tampilkan({ diam: true }); });
        ctx.on('input', '[data-warna]', function (i) { var k = i.dataset.warna; w[k] = i.value.toUpperCase(); var h = ctx.el.querySelector('[data-hex=' + k + ']'); if (h) h.value = w[k]; ubahTok('warna.' + k, w[k], k, true); });
        ctx.on('change', '[data-warna], [data-grafik], [data-dok-aksen]', function () { segarkanPanel(); });
        ctx.on('change', '[data-hex]', function (i) { var v = i.value.trim().toUpperCase(); if (v.charAt(0) !== '#') v = '#' + v; if (!T.isHex(v)) { UI.toast('Kode warna harus format #RRGGBB.', 'warn'); i.value = w[i.dataset.hex]; return; } ubahTok('warna.' + i.dataset.hex, v, i.dataset.hex); });
        ctx.on('input', '[data-grafik]', function (i) { w.grafik[+i.dataset.grafik] = i.value.toUpperCase(); pratinjauRingan(); });
        ctx.on('change', '[data-font]', function (s) { ubahTok('font.' + s.dataset.font, s.value); });
        ctx.on('change', 'input[data-tok]', function (i) { ubahTok(i.dataset.tok, i.value); });
        ctx.on('click', '[data-ubin]', function (b) { ubahTok(b.dataset.ubin, b.dataset.ubin === 'dokumen.ukuran' ? Number(b.dataset.v) : b.dataset.v); });
        ctx.on('input', '[data-dok-aksen]', function (i) { ubahTok('dokumen.aksen', i.value.toUpperCase(), null, true); });
        ctx.on('change', '.menu-atur [data-m]', function (el) { var i = +el.closest('.m-baris').dataset.i, k = el.dataset.m; dr.menu[i][k] = el.type === 'checkbox' ? el.checked : el.value; segarkanPanel(); });
        ctx.aksi({
          naik: function (b) { var i = +b.closest('.m-baris').dataset.i; var x = dr.menu.splice(i, 1)[0]; dr.menu.splice(i - 1, 0, x); R.tampilkan({ diam: true }); },
          turun: function (b) { var i = +b.closest('.m-baris').dataset.i; var x = dr.menu.splice(i, 1)[0]; dr.menu.splice(i + 1, 0, x); R.tampilkan({ diam: true }); },
          perbaiki: function () { var sebelum = T.periksa(dr.token).gagal.length; dr.token = T.perbaiki(dr.token); var sesudah = T.periksa(dr.token).gagal.length; UI.toast(sesudah ? 'Sebagian pasangan masih gagal — sesuaikan manual.' : sebelum ? 'Warna disesuaikan seminimal mungkin hingga lolos 4,5:1.' : 'Semua pasangan sudah lolos.', sesudah ? 'warn' : 'ok'); R.tampilkan({ diam: true }); },
          aksenIkut: function () { ubahTok('dokumen.aksen', ''); },
          batal: function () { st.draf = null; R.tampilkan({ diam: true }); UI.toast('Draf dikembalikan ke tema aktif.'); },
          gandakan: function (b) { UI.kerja(b, function () { return T2('tema.gandakan', { dari: b.dataset.id }); }).then(function (r) { UI.toast('Template "' + r.nama + '" dibuat. Ubah lalu Simpan Draf atau Terapkan.', 'ok'); Q('tema.daftar', {}, { paksa: true }).then(function (dd) { var t = dd.kustom.filter(function (x) { return x.id === r.id; })[0]; if (t) st.draf = { sumber: t.id, nama: t.nama, token: salin(t.token), menu: salin(t.menu) }; R.tampilkan({ diam: true }); }); }).catch(function () { }); },
          hapusTpl: function (b) { UI.konfirmasi({ judul: 'Hapus template kustom?', pesan: 'Template dihapus dari daftar. Riwayat versi yang pernah diterapkan tetap ada.', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) T2('tema.hapus', { id: b.dataset.id }).then(function () { if (st.draf && st.draf.sumber === b.dataset.id) st.draf = null; UI.toast('Template dihapus.', 'ok'); R.muatUlang(); }).catch(UI.galat); }); },
          kembalikan: function (b) { UI.konfirmasi({ judul: 'Kembalikan versi ini?', pesan: 'Tema versi lama diterapkan sebagai versi baru. Tidak ada riwayat yang dihapus.', ok: 'Kembalikan' }).then(function (y) { if (y) T2('tema.kembalikan', { id: b.dataset.id }).then(function (r) { st.draf = null; UI.toast('Tema dikembalikan (versi ' + r.versi + ').', 'ok'); segarkanAplikasi().then(function () { R.muatUlang(); }); }).catch(UI.galat); }); },
          reset: function () { UI.konfirmasi({ judul: 'Reset ke Zamrud Elegan?', pesan: 'Warna, huruf, tata letak, dan menu kembali ke bawaan. Template kustom tidak dihapus.', ok: 'Reset', bahaya: true }).then(function (y) { if (y) T2('tema.reset', {}).then(function () { st.draf = null; UI.toast('Tema direset ke bawaan.', 'ok'); segarkanAplikasi().then(function () { R.muatUlang(); }); }).catch(UI.galat); }); },
          logo: function () { unggahLogo(function () { R.muatUlang(); }); },
          logoBawaan: function (b) { UI.kerja(b, function () { return T2('tema.logoBawaan', {}); }).then(function () { TemaApp.segarkan(); UI.toast('Logo kembali ke lencana bawaan.', 'ok'); R.muatUlang(); }).catch(function () { }); },
          draf: function (b) {
            var kustom = !T.BAWAAN[dr.sumber] && d.kustom.some(function (x) { return x.id === dr.sumber; });
            var kirim = function (nama) { return T2('tema.simpan', { id: kustom ? dr.sumber : '', nama: nama, dasar: dr.sumber, token: dr.token, menu: dr.menu }); };
            if (kustom) UI.kerja(b, function () { return kirim(dr.nama); }).then(function () { UI.toast('Draf tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { });
            else {
              var m = UI.modal({ judul: 'Simpan sebagai template kustom', sempit: true, isi: X.fld('nama', 'Nama template', X.inp('nama', 'Kustom ' + dr.nama, { attr: ' maxlength="40"' })), kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Simpan</button>' });
              m.aksi({ ok: function (bb) { var nm = m.el.querySelector('[name=nama]').value.trim() || 'Template kustom'; UI.kerja(bb, function () { return kirim(nm); }).then(function (r) { m.tutup(); dr.sumber = r.id; dr.nama = nm; UI.toast('Template "' + nm + '" tersimpan sebagai draf.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
            }
          },
          terapkan: function (b) {
            UI.konfirmasi({ judul: 'Terapkan tema untuk semua pengguna?', pesan: 'Tampilan aplikasi, menu, dan dokumen berubah untuk semua peran. Anda dapat mengembalikan versi sebelumnya kapan saja.', ok: 'Terapkan' }).then(function (y) {
              if (!y) return;
              UI.kerja(b, function () { return T2('tema.terapkan', { token: dr.token, menu: dr.menu, sumber: dr.sumber, nama: dr.nama }); }).then(function (r) {
                st.draf = null; UI.toast('Tema versi ' + r.versi + ' diterapkan.' + (r.peringatan.length ? ' Peringatan: ' + r.peringatan.join(', ') : ''), 'ok');
                return segarkanAplikasi().then(function () { R.muatUlang(); });
              }).catch(function () { });
            });
          }
        });
      });
    }
  });
})(window, document);
