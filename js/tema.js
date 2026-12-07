/* =====================================================================
 * SIM KDKMP — js/tema.js  (FR-19.10)
 * Menerapkan token tema sebagai variabel CSS. Konfigurasi publik (tema,
 * logo, label login) disimpan di localStorage — BUKAN data pribadi — agar
 * lukisan pertama langsung memakai tema terakhir tanpa menunggu server;
 * versi baru dari server diterapkan pada pemuatan berikutnya / saat tiba.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var KK = 'kdkmp_konfig';
  var TemaApp = W.TemaApp = {
    konfig: null,
    terapkan: function (token) {
      var T = SIM.Tema, css = T.css(token), el = D.getElementById('tema-css');
      if (!el) { el = D.createElement('style'); el.id = 'tema-css'; D.head.appendChild(el); }
      el.textContent = css;
      var at = T.atribut(token); Object.keys(at).forEach(function (k) { D.documentElement.setAttribute(k, at[k]); });
      var url = T.urlFont(T.fontDipakai(token)), lf = D.getElementById('font-tema');
      if (url && (!lf || lf.getAttribute('href') !== url)) { if (!lf) { lf = D.createElement('link'); lf.rel = 'stylesheet'; lf.id = 'font-tema'; D.head.appendChild(lf); } lf.href = url; }
      var mt = D.querySelector('meta[name=theme-color]'); if (mt) mt.setAttribute('content', T.lengkapi(token).warna.utama);
    },
    logo: function (ukuran) {   // 'kecil' (sidebar 40px), 'besar' (login/loader), 'mono'
      var k = this.konfig && this.konfig.logo;
      if (k && k[ukuran]) return k[ukuran];
      return ukuran === 'kecil' ? 'assets/lencana-96.png' : ukuran === 'mono' ? 'assets/lencana-mono-240.png' : ukuran === 'kop' ? 'assets/lencana-kop-240.png' : 'assets/lencana-320.png';
    },
    pasangKonfig: function (k) {
      this.konfig = k; this.terapkan(k.tema.token);
      MR.logo = this.logo('besar');
      var fav = D.querySelector('link[rel=icon]'); if (fav && k.logo && k.logo.kecil) fav.href = k.logo.kecil;
      D.title = 'SIM ' + (k.koperasi.nama_singkat || 'KDKMP');
    },
    /* 1) pakai konfig tersimpan seketika; 2) segarkan dari server di latar */
    mulai: function () {
      var lama = null; try { lama = JSON.parse(localStorage.getItem(KK) || 'null'); } catch (e) { }
      if (lama && lama.tema) this.pasangKonfig(lama);
      var self = this;
      var segar = API.panggil('publik.konfig', {}, { diam: true }).then(function (k) {
        try { localStorage.setItem(KK, JSON.stringify(k)); } catch (e) { }
        if (!lama || lama.versi !== k.versi || JSON.stringify(lama.logo) !== JSON.stringify(k.logo)) { self.pasangKonfig(k); if (W.Shell && Shell.terpasang) Shell.segarkanMerek(); }
        else self.konfig = k;
        return k;
      });
      return lama && lama.tema ? Promise.resolve(lama) : segar;
    },
    segarkan: function () { try { localStorage.removeItem(KK); } catch (e) { } return API.panggil('publik.konfig', {}, { diam: true }).then(function (k) { try { localStorage.setItem(KK, JSON.stringify(k)); } catch (e) { } TemaApp.pasangKonfig(k); if (W.Shell && Shell.terpasang) Shell.segarkanMerek(); return k; }); }
  };
})(window, document);
