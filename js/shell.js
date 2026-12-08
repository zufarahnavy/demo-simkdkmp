/* =====================================================================
 * SIM KDKMP — js/shell.js
 * Kerangka aplikasi dari data boot (menu sudah difilter peran di server):
 * sidebar (penuh 248 / ringkas 72 / laci), topbar, navigasi bawah per peran,
 * panel peringatan, palet pencarian (⌘K), menu akun, pita mode demo.
 * Halaman layar penuh: Masuk (PIN + Google), Ganti PIN, Verifikasi QR.
 * Menyembunyikan menu bukan kontrol keamanan — server tetap memeriksa peran.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var INDUK = { 'galeri-ktp': 'anggota', 'setoran-massal': 'simpanan', tema: 'pengaturan', pengguna: 'pengaturan', 'saldo-awal': 'pengaturan', 'buku-besar': 'jurnal', audit: 'audit' };
  var PUBLIK = { masuk: 1, v: 1 };

  var Shell = W.Shell = {
    terpasang: false, menu: [],
    beranda: function () { return Sesi.me && Sesi.me.role === 'anggota' ? 'saya' : 'beranda'; },
    pasang: function (boot) {
      this.menu = boot.menu || []; this.terpasang = true;
      var k = D.getElementById('kerangka');
      this.gambarSidebar(boot); this.gambarTopbar(boot); this.gambarBawah(boot); this.pitaDemo();
      this.aturRingkas();
      if (!k.dataset.dengar) {
        k.dataset.dengar = 1;
        k.addEventListener('click', function (ev) {
          if (ev.target.closest('[data-menu-hp]')) { k.classList.toggle('menu-buka'); return; }
          if (ev.target.closest('[data-ciut]')) { var rk = k.classList.contains('sb-ringkas'); MR.Pref.simpan('sb', rk ? 'penuh' : 'ringkas'); Shell.aturRingkas(); return; }
          var induk = ev.target.closest('[data-induk]');
          if (induk) { if (k.classList.contains('sb-ringkas')) { var a = induk.nextElementSibling.querySelector('a'); if (a) location.hash = a.getAttribute('href'); return; } induk.classList.toggle('terbuka'); induk.nextElementSibling.classList.toggle('buka'); induk.setAttribute('aria-expanded', induk.classList.contains('terbuka')); return; }
          if (ev.target.closest('[data-keluar]')) { ev.preventDefault(); Shell.konfirmasiKeluar(); return; }
          if (k.classList.contains('menu-buka') && (!ev.target.closest('.sidebar') || ev.target.closest('.sidebar a[href]'))) k.classList.remove('menu-buka');
        });
        W.addEventListener('scroll', function () { var t = D.getElementById('topbar'); if (t) t.classList.toggle('bergulir', W.scrollY > 4); }, { passive: true });
        MR.saatUkuran = function () { Shell.aturRingkas(); };
      }
      MR.palet = Shell.palet;
    },
    aturRingkas: function () {
      var k = D.getElementById('kerangka'), w = W.innerWidth, pref = MR.Pref.ambil('sb', ''), tok = TemaApp.konfig ? TemaApp.konfig.tema.token : null;
      var templateRingkas = tok && tok.navigasi && tok.navigasi.sidebar === 'ringkas';
      var ringkas = w >= 1024 && (pref ? pref === 'ringkas' : (w < 1280 || templateRingkas));
      k.classList.toggle('sb-ringkas', ringkas);
      var c = D.querySelector('[data-ciut]'); if (c) c.setAttribute('aria-label', ringkas ? 'Lebarkan menu' : 'Ciutkan menu');
    },
    segarkanMerek: function () {
      var img = D.querySelector('.sb-logo img'); if (img) img.src = TemaApp.logo('kecil');
      var n = D.querySelector('.sb-nama'); if (n && TemaApp.konfig) n.textContent = TemaApp.konfig.koperasi.nama_singkat;
      this.aturRingkas();
    },
    gambarSidebar: function (boot) {
      var me = boot.me, nama = (TemaApp.konfig && TemaApp.konfig.koperasi.nama_singkat) || boot.koperasi.nama_singkat;
      var item = function (m) {
        var tahap = m.tahap ? '<span class="sb-tahap">Tahap ' + m.tahap + '</span>' : '';
        if (m.anak && m.anak.length) return '<button type="button" class="sb-item" data-induk="' + e(m.id) + '" data-menu="' + e(m.id) + '" data-tip="' + e(m.label) + '" aria-expanded="false">' + ik(m.ikon) + '<span class="sb-lbl">' + e(m.label) + '</span>' + ik('chevron-down', 'kecil panah') + '</button>' +
          '<div class="sb-anak"><div>' + m.anak.map(function (c) { return '<a href="#/' + e(c[0]) + '" data-sub="' + e(c[0]) + '">' + e(c[1]) + '</a>'; }).join('') + '</div></div>';
        return '<a class="sb-item" href="#/' + e(m.id) + '" data-menu="' + e(m.id) + '" data-tip="' + e(m.label) + '">' + ik(m.ikon) + '<span class="sb-lbl">' + e(m.label) + '</span>' + tahap + '</a>';
      };
      var utama = this.menu.filter(function (m) { return m.grup !== 'lainnya'; }), lain = this.menu.filter(function (m) { return m.grup === 'lainnya'; });
      D.getElementById('sidebar').innerHTML =
        '<div class="sb-kepala"><span class="sb-logo"><img src="' + e(TemaApp.logo('kecil')) + '" alt="Lencana koperasi"></span><span class="sb-nama">' + e(nama) + '</span>' +
        '<button type="button" class="sb-ciut" data-ciut aria-label="Ciutkan menu">' + ik('chevron-left', 'kecil') + '</button></div>' +
        '<nav class="sb-nav" aria-label="Navigasi utama"><div class="sb-grup label-grup">Menu Utama</div>' + utama.map(item).join('') +
        '<div class="sb-grup label-grup" style="margin-top:22px">Lainnya</div>' + lain.map(item).join('') +
        (this.menu.some(function (m) { return m.id === 'akun'; }) ? '' : '<a class="sb-item" href="#/akun" data-menu="akun" data-tip="Akun & PIN">' + ik('key-round') + '<span class="sb-lbl">Akun & PIN</span></a>') +
        '<a class="sb-item" href="#/masuk" data-keluar data-tip="Keluar">' + ik('log-out') + '<span class="sb-lbl">Keluar</span></a></nav>' +
        '<div class="sb-kaki mini samar sb-lbl">SIM KDKMP v' + e(SIM.VERSI) + (W.MODE_DEMO ? ' · demo' : '') + ' · ' + e(me.peran) + '</div>';
    },
    gambarTopbar: function (boot) {
      var me = boot.me, bel = me.role !== 'anggota';
      D.getElementById('topbar').innerHTML =
        '<button type="button" class="ikon-btn tb-menu" data-menu-hp aria-label="Buka menu">' + ik('menu') + '</button>' +
        '<div class="tb-judul" id="tb-judul"></div>' +
        (me.role !== 'anggota' ? '<button type="button" class="tb-cari" data-cari aria-label="Cari">' + ik('search') + '<span>Cari anggota atau nomor bukti…</span><kbd class="petunjuk">Ctrl K</kbd></button>' : '<div class="tumbuh"></div>') +
        '<div class="ujung baris" style="gap:10px">' + (bel ? '<button type="button" class="ikon-btn" data-bel aria-label="Peringatan">' + ik('bell') + (boot.notif ? '<span class="titik-merah" aria-hidden="true"></span>' : '') + '</button>' : '') +
        '<button type="button" class="tb-user" data-akun aria-label="Menu akun">' + X.avatar(me.nama, 'gelap') + '<span class="tumpuk"><span class="nama">' + e(me.nama) + '</span><span class="badge utama">' + e(me.peran) + '</span></span></button></div>';
      var tb = D.getElementById('topbar');
      tb.querySelector('[data-akun]').onclick = function () { X.pop(this, [{ label: me.nama + ' · ' + me.peran, ikon: 'user-round', fn: function () { R.ke('akun'); } }, '-', { label: 'Akun & ganti PIN', ikon: 'key-round', fn: function () { R.ke('akun'); } }].concat(me.role === 'bendahara' ? [{ label: 'Tampilan & Tema', ikon: 'palette', fn: function () { R.ke('tema'); } }] : []).concat(['-', { label: 'Keluar', ikon: 'log-out', bahaya: true, fn: Shell.konfirmasiKeluar }])); };
      var c = tb.querySelector('[data-cari]'); if (c) c.onclick = Shell.palet;
      var b = tb.querySelector('[data-bel]'); if (b) b.onclick = function () { Shell.panelPeringatan(b); };
    },
    gambarBawah: function (boot) {
      var nav = D.getElementById('bawah-nav'), peta = {}, ids = boot.nav_bawah || [];
      this.menu.forEach(function (m) { peta[m.id] = m; });
      nav.innerHTML = ids.map(function (id) {
        if (id === '__menu') return '<button type="button" data-menu-hp-bawah><span class="pil">' + ik('menu') + '</span>Menu</button>';
        var m = peta[id]; if (!m) return '';
        var href = m.id === 'simpanan' ? 'simpanan?jenis=wajib' : m.id;
        return '<a href="#/' + e(href) + '" data-menu="' + e(m.id) + '"><span class="pil">' + ik(m.ikon) + '</span>' + e(m.label.replace('Kas & Bank', 'Kas')) + '</a>';
      }).join('');
      nav.classList.remove('tersembunyi');
      var mb = nav.querySelector('[data-menu-hp-bawah]'); if (mb) mb.onclick = function () { D.getElementById('kerangka').classList.add('menu-buka'); };
    },
    pitaDemo: function () {
      var p = D.getElementById('demo-pita'); if (!W.MODE_DEMO) { p.innerHTML = ''; return; }
      p.innerHTML = '<div class="demo-pita">' + ik('info', 'kecil') + '<span>Mode demo<span class="sembunyi-m"> — data contoh rekaan, tersimpan hanya di peramban ini</span>.</span><button type="button" data-reset-demo>Atur ulang data demo</button></div>';
      p.querySelector('[data-reset-demo]').onclick = function () { UI.konfirmasi({ judul: 'Atur ulang data demo?', pesan: 'Semua perubahan di mode demo dihapus dan data contoh dibuat ulang.', ok: 'Atur ulang', bahaya: true }).then(function (y) { if (!y) return; try { SIM.env.hapusSemua(); localStorage.removeItem('kdkmp_konfig'); } catch (x) { } sessionStorage.clear(); location.hash = ''; location.reload(); }); };
    },
    aktifkan: function (r, def) {
      var induk = INDUK[r.id] || r.id, hash = location.hash.replace(/^#\//, '');
      MR.qsa('[data-menu]').forEach(function (a) { a.classList.toggle('aktif', a.dataset.menu === induk && !a.hasAttribute('data-induk')); if (a.hasAttribute('data-induk')) { var on = a.dataset.menu === induk; a.classList.toggle('aktif', on && D.getElementById('kerangka').classList.contains('sb-ringkas')); if (on && !a.classList.contains('terbuka')) { a.classList.add('terbuka'); a.nextElementSibling.classList.add('buka'); } } });
      MR.qsa('[data-sub]').forEach(function (a) { var s = a.dataset.sub; a.classList.toggle('aktif', hash === s || (s.indexOf('?') < 0 && hash.split('?')[0] === s && !MR.qsa('[data-sub="' + hash + '"]').length)); });
      var j = D.getElementById('tb-judul'); if (j) j.textContent = def && def.judul ? def.judul : '';
      D.getElementById('kerangka').classList.remove('menu-buka');
    },
    konfirmasiKeluar: function () { UI.konfirmasi({ judul: 'Keluar dari aplikasi?', pesan: 'Sesi Anda di perangkat ini akan diakhiri.', ok: 'Keluar' }).then(function (y) { if (y) Sesi.keluar(); }); },
    panelPeringatan: function (tombol) {
      var isi = function (d) { return d.peringatan.length ? d.peringatan.map(function (p) { return '<a class="peringatan-item ' + e(p.tingkat) + '" href="' + e(p.tautan) + '"><span class="ik-p">' + ik(p.ikon) + '</span><span class="tumbuh"><b class="kecil" style="display:block">' + e(p.judul) + '</b><span class="mini redup">' + e(p.sub || '') + '</span></span>' + ik('chevron-right', 'kecil') + '</a>'; }).join('') : UI.kosong('Tidak ada peringatan', 'Semua bukti lengkap dan buku pembantu cocok.', '', 'circle-check'); };
      Q('dash.data', {}).then(function (d) {
        if (MR.U.hp()) { UI.modal({ judul: 'Peringatan', sub: 'Data per ' + e(F.tanggal(d.waktu)) + ' ' + e(F.jam(d.waktu)) + ' WITA', isi: isi(d), kaki: false }); return; }
        X.tutupPop(); var el = D.createElement('div'); el.className = 'pop'; el.style.width = '380px'; el.style.padding = '8px';
        el.innerHTML = '<div class="baris antara" style="padding:8px 10px"><b>Peringatan</b><span class="mini redup">' + e(F.jam(d.waktu)) + ' WITA</span></div>' + isi(d);
        D.body.appendChild(el); var r = tombol.getBoundingClientRect(); el.style.left = Math.max(12, r.right - 380) + 'px'; el.style.top = (r.bottom + 8) + 'px';
        requestAnimationFrame(function () { el.classList.add('buka'); });
        var tutup = function (ev) { if (ev && el.contains(ev.target) && !ev.target.closest('a')) return; el.classList.remove('buka'); setTimeout(function () { el.remove(); }, 160); D.removeEventListener('click', tutup, true); };
        setTimeout(function () { D.addEventListener('click', tutup, true); }, 0);
      }).catch(UI.galat);
    },
    palet: function () {
      if (!Sesi.me || Sesi.me.role === 'anggota' || UI.adaLapis()) return;
      var m = UI.modal({ judul: 'Cari', sub: 'Anggota, nomor bukti, atau nomor kwitansi', kaki: false, isi: '<div class="grup-inp">' + ik('search') + '<input class="inp" type="search" placeholder="Ketik minimal 2 huruf…" autofocus></div><div class="palet-hasil" aria-live="polite"></div>' });
      var inp = m.el.querySelector('input'), wadah = m.el.querySelector('.palet-hasil'), tautan = [], sorot = 0;
      setTimeout(function () { inp.focus(); }, 80);
      function gambar(r) {
        tautan = []; var s = '';
        if (r.anggota.length) { s += '<div class="label-grup" style="padding:10px 10px 4px">Anggota</div>'; r.anggota.forEach(function (a) { tautan.push('#/anggota?id=' + a.id); s += '<a href="#/anggota?id=' + e(a.id) + '">' + X.avatar(a.nama) + '<span class="tumpuk"><b>' + e(a.nama) + '</b><small class="redup angka">' + e(a.no_anggota) + '</small></span></a>'; }); }
        if (r.bukti.length) { s += '<div class="label-grup" style="padding:12px 10px 4px">Bukti</div>'; r.bukti.forEach(function (b) { tautan.push('#/jurnal?id=' + b.id); s += '<a href="#/jurnal?id=' + e(b.id) + '"><span class="ikon-kotak">' + ik('receipt') + '</span><span class="tumpuk" style="min-width:0"><b class="angka">' + e(b.no_bukti) + '</b><small class="redup potong">' + e(b.uraian) + '</small></span><span class="ujung">' + X.rp(b.total) + '</span></a>'; }); }
        wadah.innerHTML = s || (inp.value.trim().length >= 2 ? '<p class="redup kecil" style="padding:12px">Tidak ditemukan.</p>' : '');
        sorot = 0; tandai();
      }
      function tandai() { MR.qsa('a', wadah).forEach(function (a, i) { a.classList.toggle('sorot', i === sorot); }); }
      var cari = MR.U.debounce(function () { Q('cari.global', { q: inp.value.trim() }).then(gambar).catch(function () { }); }, 220);
      inp.addEventListener('input', cari);
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowDown') { sorot = Math.min(tautan.length - 1, sorot + 1); tandai(); ev.preventDefault(); } else if (ev.key === 'ArrowUp') { sorot = Math.max(0, sorot - 1); tandai(); ev.preventDefault(); } else if (ev.key === 'Enter' && tautan[sorot]) { m.tutup(); location.hash = tautan[sorot]; } });
      wadah.addEventListener('click', function (ev) { if (ev.target.closest('a')) m.tutup(); });
    }
  };

  /* ---------- penjaga rute: sesi, wajib ganti PIN, peran (UX; keamanan tetap di server) ---------- */
  R.penjaga = function (r, def) {
    if (!Sesi.me) { if (!PUBLIK[r.id]) { R.ke('masuk', true); return true; } return false; }
    if (r.id === 'masuk') { R.ke(Shell.beranda(), true); return true; }
    if (Sesi.me.wajib_ganti_pin && r.id !== 'ganti-pin' && r.id !== 'v') { R.ke('ganti-pin', true); return true; }
    if (def && def.peran && def.peran.indexOf(Sesi.me.role) < 0) { R.ke(Shell.beranda(), true); return true; }
    if (!Shell.terpasang && def && !def.layarPenuh && Sesi.boot) Shell.pasang(Sesi.boot);
    return false;
  };
  R.saatAktif = function (r, def) {
    var penuh = !!(def && def.layarPenuh), k = D.getElementById('kerangka'), p = D.getElementById('penuh'), b = D.getElementById('bawah-nav');
    k.classList.toggle('tersembunyi', penuh); b.classList.toggle('tersembunyi', penuh || !Shell.terpasang);
    if (!penuh) { p.innerHTML = ''; Shell.aktifkan(r, def); } else D.getElementById('isi').innerHTML = '';
  };

  /* ---------- halaman: Masuk ---------- */
  R.daftar('masuk', {
    judul: 'Masuk', layarPenuh: true,
    render: function (ctx) {
      var k = TemaApp.konfig || { koperasi: SIM.SETELAN_BAWAAN.profil, login: { label: 'Nomor Anggota / Username' } };
      var label = 'Username (pengurus) atau ' + k.login.label;
      ctx.el.innerHTML = '<div class="layar-login">' +
        '<section class="login-panel"><div class="login-cap"><img src="' + e(TemaApp.logo('besar')) + '" alt="Lencana Koperasi Kelurahan Merah Putih Tanjung Laut Indah"></div><h1>SIM Pembukuan KDKMP</h1><p>Pembukuan koperasi, otomatis dan terpadu</p><div class="kaki-merek">' + e(k.koperasi.nama_singkat) + '</div></section>' +
        '<section class="login-form-wadah"><form class="login-form" novalidate autocomplete="off">' +
        '<h2>Masuk</h2><p class="sub">Silakan masuk menggunakan ' + e(k.login.label) + ' dan PIN Anda.</p>' +
        '<div class="fld" data-k="identitas"><label for="f-identitas">' + e(label) + '</label><input class="inp" id="f-identitas" name="identitas" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Contoh: KDKMP-0001"><span class="galat"></span></div>' +
        '<div class="fld" data-k="pin" style="margin-top:18px"><div class="baris antara"><label>PIN (6 digit)</label><button type="button" class="btn hantu kecil" data-lihat style="height:28px">' + ik('eye-off', 'kecil') + '<span>Tampilkan</span></button></div>' + X.pinHtml('pin') + '<span class="galat"></span></div>' +
        '<div class="banner bahaya tersembunyi" role="alert" data-galat style="margin-top:18px">' + ik('circle-x') + '<div class="tumbuh"></div></div>' +
        '<button type="submit" class="btn primer penuh" style="margin-top:22px;--h:48px">Masuk</button>' +
        (k.google_client_id ? '<div class="atau">atau</div><div data-google style="display:flex;justify-content:center;min-height:44px"></div>' : '') +
        (W.MODE_DEMO ? '<div class="demo-akun"><div class="label-grup" style="margin:2px 8px 8px">Akun demo · PIN 123456</div>' + [['mastono', 'Mastono', 'Bendahara · akses penuh'], ['warsini', 'Warsini', 'Pengurus · hanya baca'], ['KDKMP-0001', 'Siti Aminah', 'Anggota · portal pribadi']].map(function (a) { return '<button type="button" data-demo="' + a[0] + '">' + X.avatar(a[1]) + '<span class="tumpuk"><b class="kecil">' + e(a[1]) + ' <span class="redup angka">(' + e(a[0]) + ')</span></b><small class="redup">' + e(a[2]) + '</small></span></button>'; }).join('') + '</div>' : '') +
        '</form></section></div>';
      var form = ctx.el.querySelector('form'), pin = X.pin(ctx.el.querySelector('[data-pin]'), function () { form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); }), galat = ctx.el.querySelector('[data-galat]'), tombol = form.querySelector('[type=submit]');
      ctx.el.querySelector('[data-lihat]').onclick = function () { var t = !ctx.el.querySelector('.pin-kotak').classList.contains('tampil'); pin.tampil(t); this.innerHTML = ik(t ? 'eye' : 'eye-off', 'kecil') + '<span>' + (t ? 'Sembunyikan' : 'Tampilkan') + '</span>'; };
      function selesai(boot) { Shell.pasang(boot); R.ke(boot.me.wajib_ganti_pin ? 'ganti-pin' : Shell.beranda(), true); Data.prefetch((Halaman.prefetchPeran[boot.me.role] || [])); }
      function gagal(er) { galat.classList.remove('tersembunyi'); galat.querySelector('.tumbuh').textContent = er.message; if (er.code === 'VALIDATION' && er.fields) UI.tandaiGalat(form, er.fields); else pin.salah(); }
      form.addEventListener('submit', function (ev) {
        ev.preventDefault(); galat.classList.add('tersembunyi');
        var id = form.identitas.value.trim(), p = pin.nilai();
        if (!id) return UI.tandaiGalat(form, { identitas: 'Isi identitas Anda.' });
        if (p.length !== 6) return UI.tandaiGalat(form, { pin: 'PIN terdiri dari 6 angka.' });
        if (tombol.classList.contains('memuat')) return;
        tombol.classList.add('memuat');
        Sesi.masuk('auth.login', { identitas: id, pin: p }).then(function (b) { tombol.classList.remove('memuat'); selesai(b); }, function (er) { tombol.classList.remove('memuat'); gagal(er); });
      });
      MR.qsa('[data-demo]', ctx.el).forEach(function (b) { b.onclick = function () { form.identitas.value = b.dataset.demo; MR.qsa('input', ctx.el.querySelector('[data-pin]')).forEach(function (x, i) { x.value = '123456'[i]; }); form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event('submit')); }; });
      if (k.google_client_id) ctx.nanti(function () {
        X.muatSkrip('https://accounts.google.com/gsi/client').then(function () {
          google.accounts.id.initialize({ client_id: k.google_client_id, callback: function (r) { Sesi.masuk('auth.google', { credential: r.credential }).then(selesai, gagal); } });
          google.accounts.id.renderButton(ctx.el.querySelector('[data-google]'), { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: Math.min(400, ctx.el.querySelector('form').offsetWidth) });
        }).catch(function () { ctx.el.querySelector('[data-google]').innerHTML = '<span class="mini redup">Login Google tidak dapat dimuat. Gunakan PIN.</span>'; });
      });
      ctx.nanti(function () { if (!MR.U.hp()) form.identitas.focus(); API.hangatkan('masuk'); });
    }
  });

  /* ---------- halaman: Ganti PIN (wajib saat PIN awal / reset) ---------- */
  function formGantiPin(el, saatSelesai) {
    el.innerHTML = '<form class="form" novalidate style="max-width:420px">' +
      '<div class="fld" data-k="lama"><label>PIN lama</label>' + X.pinHtml('lama') + '<span class="galat"></span></div>' +
      '<div class="fld" data-k="baru"><label>PIN baru</label>' + X.pinHtml('baru') + '<span class="bantu">Hindari angka berurutan atau berulang (123456, 111111).</span><span class="galat"></span></div>' +
      '<div class="fld" data-k="ulang"><label>Ulangi PIN baru</label>' + X.pinHtml('ulang') + '<span class="galat"></span></div>' +
      '<div class="fld"><button type="submit" class="btn primer" style="--h:46px">Simpan PIN baru</button></div></form>';
    var f = el.querySelector('form'), p = {}; ['lama', 'baru', 'ulang'].forEach(function (n) { p[n] = X.pin(f.querySelector('[data-pin=' + n + ']')); });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (p.baru.nilai() !== p.ulang.nilai()) return UI.tandaiGalat(f, { ulang: 'PIN baru tidak sama.' });
      UI.kerja(f.querySelector('[type=submit]'), function () { return T('auth.gantiPin', { lama: p.lama.nilai(), baru: p.baru.nilai() }); }, { form: f })
        .then(function (r) { Sesi.simpan(r.token, r.me); return Q('auth.boot', {}, { paksa: true }); })
        .then(function (b) { Sesi.terapkanBoot(b); UI.toast('PIN berhasil diganti. Sesi di perangkat lain telah diakhiri.', 'ok'); saatSelesai(b); }).catch(function () { });
    });
  }
  Shell.formGantiPin = formGantiPin;
  R.daftar('ganti-pin', {
    judul: 'Ganti PIN', layarPenuh: true,
    render: function (ctx) {
      ctx.el.innerHTML = '<div class="layar-tengah"><div class="kartu pad masuk" style="width:min(480px,100%);padding:28px"><div class="baris" style="gap:14px;margin-bottom:18px"><span class="ikon-kotak">' + ik('key-round') + '</span><div><h2>Ganti PIN Anda</h2><p class="redup kecil">PIN awal dari Bendahara wajib diganti sebelum melanjutkan.</p></div></div><div data-f></div>' +
        '<button type="button" class="btn hantu kecil" data-keluar-pin style="margin-top:8px">' + ik('log-out', 'kecil') + 'Keluar</button></div></div>';
      formGantiPin(ctx.el.querySelector('[data-f]'), function (b) { Shell.pasang(b); R.ke(Shell.beranda(), true); });
      ctx.el.querySelector('[data-keluar-pin]').onclick = function () { Sesi.keluar(); };
    }
  });
  /* ---------- halaman: Akun (semua peran) ---------- */
  R.daftar('akun', {
    judul: 'Akun & PIN', kerangka: 'form',
    render: function (ctx) {
      var me = Sesi.me;
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Akun & PIN</h1><p>Data akun Anda dan penggantian PIN.</p></div></div>' +
        '<div class="grid g2"><div class="kartu pad"><div class="baris" style="gap:14px">' + X.avatar(me.nama, 'besar gelap') + '<div><h2>' + e(me.nama) + '</h2><span class="badge utama">' + e(me.peran) + '</span></div></div><hr class="garis">' +
        '<dl class="daftar-def"><dt>Username</dt><dd class="angka">' + e(me.username) + '</dd>' + (me.no_anggota ? '<dt>Nomor anggota</dt><dd class="angka">' + e(me.no_anggota) + '</dd>' : '') + '<dt>Sesi</dt><dd>Berakhir otomatis setelah 30 menit tidak aktif.</dd></dl>' +
        '<button type="button" class="btn bahaya" data-a="keluar" style="margin-top:18px">' + ik('log-out') + 'Keluar dari aplikasi</button></div>' +
        '<div class="kartu pad"><h2 style="margin-bottom:16px">Ganti PIN</h2><div data-f></div></div></div>';
      formGantiPin(ctx.el.querySelector('[data-f]'), function () { R.muatUlang(); });
      ctx.aksi({ keluar: Shell.konfirmasiKeluar });
    }
  });

  /* ---------- halaman publik: verifikasi QR (A-11) ---------- */
  R.daftar('v', {
    judul: 'Verifikasi Dokumen', layarPenuh: true,
    render: function (ctx) {
      var kode = (ctx.arg[0] || '').toUpperCase();
      return API.panggil('publik.verifikasi', { kode: kode }, { diam: true }).then(function (v) {
        if (ctx.basi()) return;
        var sah = v.ditemukan && v.status === 'sah';
        var status = !v.ditemukan ? ['peringatan', 'triangle-alert', 'Dokumen tidak ditemukan', 'Kode verifikasi tidak terdaftar. Periksa kembali kode pada dokumen.'] : sah ? ['sukses', 'badge-check', 'Dokumen SAH', 'Dokumen ini diterbitkan oleh sistem dan tercatat aktif.'] : ['bahaya', 'circle-x', v.status === 'nonaktif' ? 'Anggota nonaktif' : 'Dokumen DIBATALKAN', 'Dokumen ini telah dibatalkan atau tidak berlaku.'];
        ctx.el.innerHTML = '<div class="layar-tengah"><div style="width:min(460px,100%)" class="masuk"><div class="baris" style="justify-content:center;gap:12px;margin-bottom:18px"><span class="sb-logo" style="width:64px;height:64px"><img src="' + e(TemaApp.logo('besar')) + '" alt=""></span></div>' +
          '<div class="kartu pad" style="padding:26px"><div class="label-grup tengah">Verifikasi Dokumen</div><div class="banner ' + status[0] + '" style="margin-top:14px">' + ik(status[1], 'besar') + '<div class="tumbuh"><b style="font-size:1rem">' + e(status[2]) + '</b><div>' + e(status[3]) + '</div></div></div>' +
          (v.ditemukan ? '<dl class="daftar-def" style="margin-top:18px"><dt>Jenis</dt><dd>' + e(v.jenis) + '</dd><dt>Nomor</dt><dd class="angka">' + e(v.nomor) + '</dd>' + (v.tanggal ? '<dt>Tanggal</dt><dd>' + e(F.tanggal(v.tanggal, 'panjang')) + '</dd>' : '') + (v.nominal ? '<dt>Nominal</dt><dd>' + X.rp(v.nominal) + '</dd>' : '') + (v.keterangan ? '<dt>Keterangan</dt><dd>' + e(v.keterangan) + '</dd>' : '') + '<dt>Penerbit</dt><dd>' + e(v.koperasi) + '</dd></dl>' : '') +
          '<p class="mini redup" style="margin-top:18px">Kode: <span class="angka">' + e(kode || '-') + '</span>. Halaman ini tidak menampilkan data pribadi.</p></div></div></div>';
      });
    }
  });
  var Halaman = W.Halaman = { prefetchPeran: { bendahara: [['dash.data', {}], ['simpanan.list', { jenis: 'wajib' }], ['kas.harian', {}], ['anggota.list', {}]], pengurus: [['dash.data', {}], ['anggota.list', {}]], anggota: [['portal.data', {}], ['portal.riwayat', {}]] } };
})(window, document);
