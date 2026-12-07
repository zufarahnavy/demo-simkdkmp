/* =====================================================================
 * SIM KDKMP — js/api.js  (gas-scale-turbo2 §4.1–4.3)
 * API   : POST text/plain (tanpa preflight CORS), batas waktu 45 dtk, ulang otomatis
 *         untuk BACA & SERVER_BUSY (tulis TIDAK pernah diulang), token diperbarui diam-diam.
 * Data  : SWR 30 dtk, dedupe in-flight, epoch tulis, batch per tik (≤10), prefetch,
 *         simpan per pengguna di sessionStorage (bukan localStorage: data keuangan).
 * Sesi  : token & boot di sessionStorage; F5 tanpa menunggu server.
 * Demo  : bila GAS_API_URL kosong, permintaan dijalankan logika yang sama di peramban.
 * ===================================================================== */
(function (W) {
  'use strict';
  var CFG = W.CONFIG || {};
  var DEMO = W.MODE_DEMO = !CFG.GAS_API_URL || /GANTI|XXXX|^\s*$/.test(CFG.GAS_API_URL);
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
  ApiError.prototype = Object.create(Error.prototype);
  W.ApiError = ApiError;
  var BACA = {};
  ('auth.boot publik.konfig publik.verifikasi dash.data anggota.list anggota.get anggota.cari anggota.aktifRingkas simpanan.list simpanan.tunggakan simpanan.statusAnggota kas.harian jurnal.list jurnal.get ' +
    'coa.list saldoAwal.data tema.daftar setelan.get pengguna.list portal.data portal.riwayat dok.daftar dok.data dok.pdf dok.massal cari.global audit.list sistem.info').split(' ').forEach(function (a) { BACA[a] = 1; });
  function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
  W.hashData = hashData;

  /* ---------- jembatan mode demo: meniru doPost server (batch, _sesudah, ms, v) ---------- */
  var Demo = W.DemoAPI = {
    proses: function (req) {
      var t0 = Date.now(), S = W.SIM, res;
      if (req.action === 'batch') res = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) { var a = S.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return S.handle({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
      else {
        var p = JSON.parse(JSON.stringify(req.payload || {})), sesudah = p._sesudah; delete p._sesudah; delete p._fresh;
        res = S.handle({ action: req.action, token: req.token, payload: p });
        if (res.ok && sesudah) { var tok = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = S.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; return S.handle({ action: c[0], token: tok, payload: c[1] || {} }); }); }
      }
      res.ms = Date.now() - t0; res.v = S.VERSI + '-demo';
      return JSON.parse(JSON.stringify(res));
    },
    kirim: function (req) { return jeda(70 + Math.random() * 70).then(function () { return Demo.proses(req); }); }   // latensi buatan, mirip jaringan
  };

  var API = W.API = {
    token: '', lastMs: 0, versiServer: '',
    panggil: function (action, payload, o) {
      o = o || {};
      var self = this, req = { action: action, token: this.token, payload: payload || {} };
      if (o.sesudah) req.payload._sesudah = o.sesudah;
      if (!o.diam) MR.Muat.mulai();
      return this._kirim(req, o, 0).then(function (res) {
        if (!o.diam) MR.Muat.selesai();
        if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
        if (res.ms != null) self.lastMs = res.ms; if (res.v) self.versiServer = res.v;
        if (!res.ok) {
          var er = res.error || {};
          if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
          if (er.code === 'PIN_CHANGE_REQUIRED') MR.Router.ke('ganti-pin', true);
          throw new ApiError(er.code, er.message, er.fields);
        }
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
        return o.lengkap ? res : res.data;
      }, function (err) {
        if (!o.diam) MR.Muat.selesai();
        throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
      });
    },
    _kirim: function (req, o, coba) {
      var self = this;
      if (DEMO) return Demo.kirim(req);
      var ctrl = W.AbortController ? new AbortController() : null;
      var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
      var bolehUlang = BACA[req.action] || req.action === 'batch';
      return fetch(CFG.GAS_API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined })
        .then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
        .then(function (res) {
          if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          return res;
        }, function (err) {
          clearTimeout(batas);
          if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
          throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
        });
    },
    hangatkan: function (lingkup) {
      if (DEMO) return;
      try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
    }
  };

  var Data = W.Data = {
    c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
    kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
    ambil: function (a, p, o) {
      o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
      this.dipakai[k] = 1;
      if (e && !o.paksa && !e.tulis) { if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true); return Promise.resolve(e.d); }
      return this._jaringan(a, p, k, false, o.paksa);
    },
    _jaringan: function (a, p, k, latar, segarkan) {
      var self = this, ep = this.epoch;
      if (this.inflight[k]) return this.inflight[k];
      var pp = segarkan ? Object.assign({ _fresh: true }, p || {}) : p;
      var pr = this._antre(a, pp, latar).then(function (d) {
        delete self.inflight[k];
        if (ep !== self.epoch && latar) return d;
        var lama = self.c[k], h = hashData(d);
        self.c[k] = { d: d, t: Date.now(), h: h }; self.simpanSesi();
        if (latar && lama && lama.h !== h && self.dipakai[k]) MR.Router.segarkanDiam();
        return d;
      }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
      this.inflight[k] = pr; return pr;
    },
    _antre: function (a, p, diam) {
      var self = this;
      return new Promise(function (ok, gagal) {
        if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
        self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
      });
    },
    _kirimAntre: function () {
      var q = this.antre; this.antre = null;
      while (q && q.length) {
        var paket = q.splice(0, 10);
        if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
        (function (paket) {
          API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) }).then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
        })(paket);
      }
    },
    setelahTulis: function (minta, hasil) {
      this.epoch++; var c = this.c, self = this;
      Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
      (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    },
    hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
    prefetch: function (daftar, segera) {
      var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
      if (segera) f(); else if (W.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
    },
    simpanSesi: debounce(function () { try { var o = {}; Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { if (k.indexOf('dok.pdf') !== 0) o[k] = Data.c[k]; }); sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o)); } catch (e) { } }, 1200),
    pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
  };
  W.Q = function (a, p, o) { return Data.ambil(a, p, o); };      // baca
  W.T = function (a, p, o) { return API.panggil(a, p, o); };     // tulis

  /* ---------- sesi ---------- */
  var KS = 'kdkmp_sesi';
  var Sesi = W.Sesi = {
    me: null, uid: '', boot: null,
    pulihkan: function () { try { var s = JSON.parse(sessionStorage.getItem(KS) || 'null'); if (s && s.token) { API.token = s.token; this.me = s.me; this.uid = s.me.id; return true; } } catch (e) { } return false; },
    simpan: function (token, me) { API.token = token; this.me = me; this.uid = me.id; try { sessionStorage.setItem(KS, JSON.stringify({ token: token, me: me })); } catch (e) { } },
    simpanToken: function (t) { try { var s = JSON.parse(sessionStorage.getItem(KS) || 'null'); if (s) { s.token = t; sessionStorage.setItem(KS, JSON.stringify(s)); } } catch (e) { } },
    bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
    terapkanBoot: function (b) { this.boot = b; this.me = b.me; try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); var s = JSON.parse(sessionStorage.getItem(KS) || 'null'); if (s) { s.me = b.me; sessionStorage.setItem(KS, JSON.stringify(s)); } } catch (e) { } },
    hapus: function () { Data.hapusSemua(); try { sessionStorage.removeItem(KS); sessionStorage.removeItem('boot_' + this.uid); } catch (e) { } API.token = ''; this.me = null; this.uid = ''; this.boot = null; MR.Router.lupakan(); },
    berakhir: function (pesan) { if (!this.me) return; this.hapus(); MR.UI.tutupSemua(); MR.UI.toast(pesan || 'Sesi berakhir. Silakan masuk kembali.', 'warn'); MR.Router.ke('masuk', true); },
    /* login + boot + data halaman awal dalam SATU panggilan (turbo2 §4.3) */
    masuk: function (aksi, payload) {
      Data.hapusSemua();
      return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]] }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var boot = res.sesudah && res.sesudah[0];
        if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); return boot.data; }
        return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); return b; });
      });
    },
    keluar: function () { var t = API.token; this.hapus(); MR.UI.tutupSemua(); var tw = document.getElementById('toast'); if (tw) tw.innerHTML = ''; if (t) API._kirim({ action: 'auth.keluar', token: t, payload: {} }, {}, 0).catch(function () { }); MR.Router.ke('masuk', true); }
  };
})(window);
