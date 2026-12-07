/* =====================================================================
 * SIM KDKMP — demo-env.js
 * Adaptor SIM.env untuk MODE DEMO (peramban) dan UJI NODE: database di
 * memori (disimpan ke localStorage bila ada), SHA-256/HMAC JS murni,
 * transaksi dengan rollback (meniru unit-of-work server: gagal = tidak ada
 * yang tertulis). Logika bisnis yang dijalankan identik dengan server.
 * Dimuat HANYA saat mode demo aktif.
 * ===================================================================== */
var SIM = SIM || {};

(function (S, G) {
  'use strict';
  /* ---------- SHA-256 & HMAC (JS murni, sinkron) ---------- */
  var K = [], H0 = [];
  (function () {
    function prima(x) { for (var i = 2; i * i <= x; i++) if (x % i === 0) return false; return true; }
    for (var n = 2, c = 0; c < 64; n++) if (prima(n)) { if (c < 8) H0[c] = (Math.pow(n, 1 / 2) % 1) * 4294967296 | 0; K[c++] = (Math.pow(n, 1 / 3) % 1) * 4294967296 | 0; }
  })();
  function utf8(s) {
    if (typeof TextEncoder !== 'undefined') return Array.prototype.slice.call(new TextEncoder().encode(s));
    s = unescape(encodeURIComponent(s)); var b = []; for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i)); return b;
  }
  function sha256(bytes) {
    var h = H0.slice(), l = bytes.length * 8, m = bytes.slice(); m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    for (var i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (l >>> (i * 8)) & 255);
    var w = new Array(64);
    for (var o = 0; o < m.length; o += 64) {
      for (var t = 0; t < 16; t++) w[t] = (m[o + t * 4] << 24) | (m[o + t * 4 + 1] << 16) | (m[o + t * 4 + 2] << 8) | m[o + t * 4 + 3];
      for (t = 16; t < 64; t++) {
        var a = w[t - 15], b = w[t - 2];
        var s0 = ((a >>> 7) | (a << 25)) ^ ((a >>> 18) | (a << 14)) ^ (a >>> 3), s1 = ((b >>> 17) | (b << 15)) ^ ((b >>> 19) | (b << 13)) ^ (b >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var A = h[0], B = h[1], C = h[2], D = h[3], E = h[4], Fh = h[5], Gh = h[6], Hh = h[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((E >>> 6) | (E << 26)) ^ ((E >>> 11) | (E << 21)) ^ ((E >>> 25) | (E << 7)), ch = (E & Fh) ^ (~E & Gh);
        var t1 = (Hh + S1 + ch + K[t] + w[t]) | 0, S0 = ((A >>> 2) | (A << 30)) ^ ((A >>> 13) | (A << 19)) ^ ((A >>> 22) | (A << 10));
        var t2 = (S0 + ((A & B) ^ (A & C) ^ (B & C))) | 0;
        Hh = Gh; Gh = Fh; Fh = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
      }
      h[0] = (h[0] + A) | 0; h[1] = (h[1] + B) | 0; h[2] = (h[2] + C) | 0; h[3] = (h[3] + D) | 0; h[4] = (h[4] + E) | 0; h[5] = (h[5] + Fh) | 0; h[6] = (h[6] + Gh) | 0; h[7] = (h[7] + Hh) | 0;
    }
    var out = []; h.forEach(function (x) { out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); }); return out;
  }
  function hmac(kunci, pesan) {
    var k = utf8(kunci); if (k.length > 64) k = sha256(k); while (k.length < 64) k.push(0);
    var ip = k.map(function (x) { return x ^ 0x36; }), op = k.map(function (x) { return x ^ 0x5c; });
    return sha256(op.concat(sha256(ip.concat(utf8(pesan)))));
  }
  function hex(b) { return b.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join(''); }
  var B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  function b64(bytes) {
    var s = '', i;
    for (i = 0; i < bytes.length; i += 3) {
      var n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
      s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? B64[n & 63] : '=');
    }
    return s;
  }
  function unb64(s) {
    s = String(s).replace(/-/g, '+').replace(/_/g, '/').replace(/[^A-Za-z0-9+\/]/g, ''); var out = [], buf = 0, bits = 0;
    for (var i = 0; i < s.length; i++) { buf = (buf << 6) | B64.indexOf(s[i]); bits += 6; if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); } }
    return out;
  }
  function dariUtf8(b) { if (typeof TextDecoder !== 'undefined') return new TextDecoder().decode(new Uint8Array(b)); return decodeURIComponent(escape(String.fromCharCode.apply(null, b))); }
  S.Kripto = { sha256: sha256, hmac: hmac, hex: hex, utf8: utf8, b64: b64 };

  function acakByte(n) {
    var a = new Array(n);
    if (G.crypto && G.crypto.getRandomValues) { var u = new Uint8Array(n); G.crypto.getRandomValues(u); for (var i = 0; i < n; i++) a[i] = u[i]; }
    else for (var j = 0; j < n; j++) a[j] = Math.floor(Math.random() * 256);
    return a;
  }

  /* ---------- database memori dengan indeks pk & rollback ---------- */
  function MemDB() { this.t = {}; this.ix = {}; }
  MemDB.prototype = {
    tabel: function (t) { if (!S.SKEMA[t]) throw new Error('Tab "' + t + '" tidak ada.'); if (!this.t[t]) { this.t[t] = []; this.ix[t] = {}; } return this.t[t]; },
    lengkap: function (t, r) { S.SKEMA[t].kol.forEach(function (k) { if (r[k] === undefined || r[k] === null) r[k] = ''; }); return r; },
    all: function (t) { return this.tabel(t); },
    get: function (t, id) { this.tabel(t); return this.ix[t][String(id)] || null; },
    insert: function (t, rows) { var a = this.tabel(t), pk = S.SKEMA[t].pk, ix = this.ix[t], self = this; rows.forEach(function (r) { self.lengkap(t, r); a.push(r); ix[String(r[pk])] = r; }); },
    update: function (t, id, patch) { var r = this.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t + '.'); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); },
    append: function (t, rows) { var a = this.tabel(t), self = this; rows.forEach(function (r) { a.push(self.lengkap(t, r)); }); if (a.length > 3500) a.splice(0, a.length - 3000); },
    ekor: function (t, n) { var a = this.tabel(t); return a.slice(Math.max(0, a.length - n)); },
    potret: function () { return JSON.stringify(this.t); },
    pulihkan: function (s) { var self = this; this.t = JSON.parse(s); this.ix = {}; Object.keys(this.t).forEach(function (t) { var pk = S.SKEMA[t] ? S.SKEMA[t].pk : 'id', m = {}; self.t[t].forEach(function (r) { m[String(r[pk])] = r; }); self.ix[t] = m; }); }
  };

  /* ---------- env demo ---------- */
  S.buatEnvDemo = function (o) {
    o = o || {};
    var db = new MemDB(), cache = {}, props = { GOOGLE_CLIENT_ID: '' }, berkas = {}, KUNCI = o.kunci || 'kdkmp_demo_v1', timer = null;
    var ls = null; try { ls = o.tanpaSimpan ? null : G.localStorage; } catch (e) { ls = null; }
    var env = {
      demo: true, db: db, iterasiPin: o.iterasiPin || 40, geserWaktu: 0,
      now: function () { return new Date(Date.now() + env.geserWaktu); },
      tglLokal: function (d) { return new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 10); },          // Asia/Makassar (WITA, UTC+8)
      waktuLokal: function (d) { return new Date(d.getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' '); },
      acak: function (n, abjad) { abjad = abjad || 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; return acakByte(n).map(function (x) { return abjad[x % abjad.length]; }).join(''); },
      hashPin: function (pin, salt, iter) { var h = utf8('demo-pepper|' + salt + '|' + pin); for (var i = 0; i < iter; i++) h = sha256(h); return hex(h); },
      hmac: function (s) { return b64(hmac(env._rahasia, s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
      b64e: function (s) { return b64(utf8(s)).replace(/\+/g, '-').replace(/\//g, '_'); },
      b64d: function (s) { return dariUtf8(unb64(s)); },
      cacheGet: function (k) { var c = cache[k]; return c && c.x > Date.now() ? c.v : null; },
      cachePut: function (k, v, ttl) { cache[k] = { v: v, x: Date.now() + (ttl || 600) * 1000 }; },
      prop: function (k) { return props[k] || ''; },
      setProp: function (k, v) { props[k] = v; env.simpan(); },
      lock: function (fn) {
        var potret = db.potret();
        try { var r = fn(); env.simpan(); return r; } catch (e) { db.pulihkan(potret); throw e; }
      },
      berkas: {
        simpan: function (folder, nama, dataUrl) { var id = 'f' + Date.now().toString(36) + env.acak(4); berkas[id] = dataUrl; env.simpan(); return id; },
        baca: function (id) { if (!berkas[id]) throw new Error('Berkas tidak ada.'); return berkas[id]; },
        hapus: function (id) { delete berkas[id]; }
      },
      pdf: null,
      qr: function (teks) { if (typeof G.qrcode !== 'function') return ''; var q = G.qrcode(0, 'M'); q.addData(teks); q.make(); return q.createDataURL(4, 4); },
      logo: function () { return { warna: o.logoWarna || 'assets/lencana-kop-240.png', mono: o.logoMono || 'assets/lencana-mono-240.png' }; },
      log: function (m) { if (G.console) G.console.warn(m); },
      _rahasia: 'demo-' + (o.rahasia || 'kdkmp'),
      tunda: false,
      simpan: function () {
        if (!ls || env.tunda) return;
        clearTimeout(timer);
        timer = setTimeout(env.tulisSekarang, 250);
      },
      /* ditulis segera juga saat halaman ditutup/dimuat ulang agar perubahan terakhir tidak hilang */
      tulisSekarang: function () {
        if (!ls || timer === null) return; clearTimeout(timer); timer = null;
        try { ls.setItem(KUNCI, JSON.stringify({ t: JSON.parse(db.potret()), props: props, berkas: berkas, r: env._rahasia })); }
        catch (e) { try { ls.setItem(KUNCI, JSON.stringify({ t: JSON.parse(db.potret()), props: props, berkas: {}, r: env._rahasia })); } catch (e2) { /* kuota penuh: tetap jalan di memori */ } }
      },
      muat: function () {
        if (!ls) return false;
        try { var s = ls.getItem(KUNCI); if (!s) return false; var o2 = JSON.parse(s); db.pulihkan(JSON.stringify(o2.t)); props = o2.props || props; berkas = o2.berkas || {}; if (o2.r) env._rahasia = o2.r; return true; } catch (e) { return false; }
      },
      hapusSemua: function () { if (ls) try { ls.removeItem(KUNCI); } catch (e) { } db.t = {}; db.ix = {}; berkas = {}; }
    };
    if (!o.rahasia) env._rahasia = 'demo-' + env.acak(24);
    if (G.addEventListener) { G.addEventListener('pagehide', env.tulisSekarang); G.addEventListener('visibilitychange', function () { if (G.document && G.document.visibilityState === 'hidden') env.tulisSekarang(); }); }
    return env;
  };
})(SIM, typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
