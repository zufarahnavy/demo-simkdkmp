/* =====================================================================
 * SIM KDKMP — js/app.js  (urutan boot)
 * 1) siapkan modul bersama  2) mode demo: muat logika + data contoh
 * 3) tema dari cache lokal (lukisan pertama tanpa menunggu) + segarkan
 * 4) sesi: F5 tanpa menunggu (boot tersimpan) + segarkan diam-diam
 * 5) prefetch per peran saat idle & per niat (kursor/jari mendekati menu)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var R = MR.Router, UI = MR.UI;
<<<<<<< HEAD
  var DEMO_SKRIP = ['js/logika/logika-inti.js', 'js/logika/logika-jurnal.js', 'js/logika/logika-simpanan.js', 'js/logika/logika-anggota.js', 'js/logika/logika-buku.js', 'js/logika/logika-aset.js', 'js/logika/logika-laporan.js', 'js/logika/logika-usaha.js', 'js/logika/logika-shupajak.js', 'js/logika/logika-beranda.js',
=======
  var DEMO_SKRIP = ['js/logika/logika-inti.js', 'js/logika/logika-jurnal.js', 'js/logika/logika-simpanan.js', 'js/logika/logika-anggota.js', 'js/logika/logika-buku.js', 'js/logika/logika-aset.js', 'js/logika/logika-laporan.js', 'js/logika/logika-beranda.js',
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    'js/logika/logika-tema.js', 'js/logika/logika-dokumen.js', 'js/logika/logika-pengaturan.js', 'js/logika/logika-setup.js', 'js/demo-env.js', 'js/demo-seed.js', 'js/lib/qrcode.js'];
  var V = '?v=' + SIM.VERSI;

  function siapkanDemo() {
    MR.Layar.teks('Menyiapkan mode demo', 'Memuat logika pembukuan di peramban…');
    return Promise.all(DEMO_SKRIP.map(function (s) { return X.muatSkrip(s + V); })).then(function () {
      SIM.siapkan();
<<<<<<< HEAD
      var env = SIM.buatEnvDemo({ iterasiPin: 40, kunci: 'kdkmp_demo_v3' }); SIM.env = env;   // v3: data demo Tahap 3 (pinjaman, gerai, SHU, pajak)
=======
      var env = SIM.buatEnvDemo({ iterasiPin: 40, kunci: 'kdkmp_demo_v2' }); SIM.env = env;   // v2: data demo Tahap 2 (aset, hibah, kartu)
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      if (!env.muat()) {
        MR.Layar.teks('Membuat data contoh 12 bulan', 'Setoran, kas, jurnal, dan kwitansi — sekali saja');
        return new Promise(function (ok) { setTimeout(function () { SIM.Demo.seed(env); ok(); }, 60); });
      }
    });
  }
  function pasangSesi() {
    if (!Sesi.pulihkan()) return Promise.resolve(null);
    var lama = Sesi.bootTersimpan();
    if (lama) {                                                     // F5: 0 menunggu (turbo2 §4.3)
      Sesi.terapkanBoot(lama); Data.pulihkanSesi();
      API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (hashData(b) !== hashData(lama)) { Sesi.terapkanBoot(b); Shell.pasang(b); R.segarkanDiam(); } }).catch(function () { });
      return Promise.resolve(lama);
    }
    return Q('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; }, function () { return null; });
  }
  function prefetchNiat() {   // kursor/jari mendekati tautan menu → ambil data halaman lebih dulu
    var akhir = {};
    ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
      D.addEventListener(ev, function (e) {
        var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.me) return;
        var h = a.getAttribute('href').slice(2), id = h.split(/[?\/]/)[0], d = R.def(id); if (!d || !d.muat || (d.peran && d.peran.indexOf(Sesi.me.role) < 0)) return;
        if (Date.now() - (akhir[h] || 0) < 30000) return; akhir[h] = Date.now();
        var q = {}; (h.split('?')[1] || '').split('&').forEach(function (x) { if (x) { var kv = x.split('='); q[kv[0]] = decodeURIComponent(kv[1] || ''); } });
        Data.prefetch(d.muat(q), true);
      }, { passive: true });
    });
  }

  D.addEventListener('DOMContentLoaded', function () {
    MR.Pref.awalan = 'kdkmp_';
    if (W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches) D.documentElement.dataset.animasi = 'kurang';
    SIM.siapkan();
    var mulai = W.MODE_DEMO ? siapkanDemo() : Promise.resolve();
    mulai.then(function () { API.hangatkan('buka'); return TemaApp.mulai(); })
      .then(pasangSesi)
      .then(function (boot) {
        R.awal = boot && boot.me.role === 'anggota' ? 'saya' : 'beranda';
        if (boot && !boot.me.wajib_ganti_pin) Shell.pasang(boot);
        R.tampilkan();
        setTimeout(function () { MR.Layar.sembunyikan(); }, 60);
        if (boot) Data.prefetch(Halaman.prefetchPeran[boot.me.role] || []);
        prefetchNiat();
        if (D.readyState === 'complete') MR.daftarSW(); else W.addEventListener('load', MR.daftarSW);
      })
      .catch(function (er) {
        console.error(er);
        MR.Layar.teks('Aplikasi belum dapat dibuka', er && er.message ? er.message : 'Periksa koneksi lalu muat ulang.');
        var t = D.querySelector('#layar-awal .teks-muat'); if (t) t.insertAdjacentHTML('beforeend', '<button class="btn" style="margin-top:16px" onclick="location.reload()">Muat ulang</button>');
      });
  });
})(window, document);
