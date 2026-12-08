/* =====================================================================
 * SIM KDKMP — Service Worker (PWA)
 * - Aset statis (HTML/CSS/JS/ikon) disimpan agar aplikasi terbuka instan.
 * - Permintaan ke Apps Script (/exec) TIDAK PERNAH di-cache: data keuangan
 *   selalu langsung dari server.
 * - Versi cache dinaikkan otomatis oleh tools/build.js (VERSI di bawah).
 * ===================================================================== */
var AWALAN = 'kdkmp-';
var VERSI = AWALAN + '1.2.0';
var FONT = AWALAN + 'font';
var V = '?v=1.2.0';
var INTI = [
  './', 'index.html', 'manifest.webmanifest',
  'css/app.css' + V,
  'js/config.js' + V, 'js/bersama-format.js' + V, 'js/bersama-tema.js' + V, 'js/bersama-dokumen.js' + V, 'js/ikon.js' + V,
  'js/responsif.js' + V, 'js/ui.js' + V, 'js/api.js' + V, 'js/tema.js' + V, 'js/shell.js' + V, 'js/ekspor.js' + V, 'js/struk.js' + V,
  'js/hal/beranda.js' + V, 'js/hal/anggota.js' + V, 'js/hal/simpanan.js' + V, 'js/hal/kas.js' + V, 'js/hal/buku.js' + V, 'js/hal/aset.js' + V, 'js/hal/laporan.js' + V, 'js/hal/usaha.js' + V, 'js/hal/shupajak.js' + V, 'js/hal/dokumen.js' + V,
  'js/hal/tema.js' + V, 'js/hal/pengaturan.js' + V, 'js/hal/portal.js' + V, 'js/app.js' + V,
  'assets/lencana-96.png', 'assets/lencana-160.png', 'assets/lencana-320.png', 'assets/lencana-kop-240.png', 'assets/lencana-mono-240.png',
  'assets/icon-192.png', 'assets/icon-512.png', 'assets/favicon-64.png', 'assets/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) {
    return Promise.all(INTI.map(function (u) { return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* aset opsional */ }); }));
  }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf(AWALAN) === 0 && k !== VERSI && k !== FONT; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request, url;
  if (req.method !== 'GET') return;                                   // POST ke /exec: lewat langsung
  try { url = new URL(req.url); } catch (x) { return; }
  if (/script\.google(usercontent)?\.com$/.test(url.hostname) || /googleusercontent\.com$/.test(url.hostname) || url.hostname === 'accounts.google.com') return;   // data & login: tanpa cache

  /* huruf Google Fonts: pakai simpanan, perbarui di latar */
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONT).then(function (c) {
      return c.match(req).then(function (ada) {
        var segar = fetch(req).then(function (r) { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(function () { return ada; });
        return ada || segar;
      });
    }));
    return;
  }
  if (url.origin !== self.location.origin) return;

  /* navigasi: jaringan dulu (versi terbaru), cadangan index.html saat offline */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(function () { return caches.match('index.html', { ignoreSearch: true }); }));
    return;
  }
  /* js/config.js: selalu dari jaringan dulu — URL /exec bisa diisi/diganti kapan saja tanpa naik versi;
     simpanan hanya cadangan saat offline (dulu cache dulu, sehingga config baru tidak terbaca) */
  if (/\/js\/config\.js$/.test(url.pathname)) {
    e.respondWith(fetch(url.pathname + url.search, { cache: 'no-store' }).then(function (r) {
      if (r && r.ok) { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); }
      return r;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }); }));
    return;
  }
  /* aset statis berversi (?v=): cache dulu, simpan bila belum ada */
  e.respondWith(caches.match(req).then(function (ada) {
    return ada || fetch(req).then(function (r) {
      if (r && r.ok && r.type === 'basic') { var salin = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, salin); }); }
      return r;
    });
  }));
});
