/* =====================================================================
 * SIM KDKMP — struk.js  (PRD 5.13 FR-13.7, 5.14; O11)
 * Cetak Nota/Struk Penjualan Gerai dari SATU sumber data (dok.data 'struk'):
 *  1. Dialog cetak peramban — HTML @page 58/80 mm (printer USB/LAN berdriver,
 *     atau "Simpan sebagai PDF").
 *  2. Printer thermal Bluetooth langsung (Web Bluetooth + ESC/POS) — Chrome
 *     Android/desktop, printer BLE.
 *  3. RawBT — aplikasi Android untuk printer Bluetooth klasik yang tidak
 *     terlihat oleh Web Bluetooth.
 *  4. Teks WhatsApp (tanpa printer).
 * Teks struk & ESC/POS disusun di perangkat (tidak membebani server).
 * Pilihan cara cetak terakhir tersimpan per perangkat.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI;
  var KUNCI = 'kdkmp_struk_v1';
  var SERVIS = ['000018f0-0000-1000-8000-00805f9b34fb', 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455', '0000ff00-0000-1000-8000-00805f9b34fb', '0000fee7-0000-1000-8000-00805f9b34fb', '0000ffe0-0000-1000-8000-00805f9b34fb'];
  function pref() { try { return JSON.parse(localStorage.getItem(KUNCI) || '{}') || {}; } catch (x) { return {}; } }
  function simpanPref(o) { try { localStorage.setItem(KUNCI, JSON.stringify(Object.assign(pref(), o))); } catch (x) { } }
  function android() { return /Android/i.test(navigator.userAgent || ''); }

  /* ---------- teks struk (kolom tetap: 58 mm = 32, 80 mm = 48) ---------- */
  function ascii(s) { return String(s == null ? '' : s).replace(/ /g, ' ').replace(/[–—]/g, '-').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\x20-\x7E]/g, ''); }
  function bungkus(s, n) { var kata = ascii(s).split(/\s+/), out = [], b = ''; kata.forEach(function (k) { while (k.length > n) { if (b) { out.push(b); b = ''; } out.push(k.slice(0, n)); k = k.slice(n); } if (!k) return; if ((b ? b.length + 1 : 0) + k.length > n) { out.push(b); b = k; } else b = b ? b + ' ' + k : k; }); if (b) out.push(b); return out.length ? out : ['']; }
  function kk(a, b, n) { a = ascii(a); b = ascii(b); var sp = n - a.length - b.length; if (sp >= 1) return a + new Array(sp + 1).join(' ') + b; return [a, new Array(Math.max(1, n - b.length) + 1).join(' ') + b]; }
  function rp(n) { return ascii(F.rupiah(n)).replace('Rp ', 'Rp'); }
  /* L = lembar struk (SIM.Dok.lembar), profil, kol → [{s, c (tengah), b (tebal), qr}] */
  function susun(L, profil, kol) {
    var out = [], garis = new Array(kol + 1).join('-');
    function tambah(x) { (Array.isArray(x) ? x : [x]).forEach(function (s) { out.push(typeof s === 'string' ? { s: s } : s); }); }
    if (L.status === 'dibatalkan') tambah({ s: '*** DIBATALKAN ***', c: 1, b: 1 });
    bungkus(profil.nama_singkat || profil.nama, kol).forEach(function (s) { tambah({ s: s, c: 1, b: 1 }); });
    bungkus(profil.alamat || '', kol).slice(0, 3).forEach(function (s) { tambah({ s: s, c: 1 }); });
    tambah(garis); tambah(kk(L.nomor, F.tanggal(L.tanggal, 'angka') + (L.jam ? ' ' + L.jam : ''), kol));
    if (L.anggota) bungkus(L.anggota.nama + (L.anggota.no_anggota ? ' (' + L.anggota.no_anggota + ')' : ''), kol).forEach(function (s) { tambah(s); });
    tambah(garis);
    var tot = 0;
    L.item.forEach(function (it) { var sub = Math.round(it.qty * it.harga); tot += sub; bungkus(it.nama, kol).forEach(function (s) { tambah(s); }); tambah(kk('  ' + String(it.qty).replace('.', ',') + ' x ' + F.ribuan(it.harga), F.ribuan(sub), kol)); });
    tambah(garis); tambah({ s: [].concat(kk('TOTAL', rp(tot), kol))[0], b: 1 }); tambah(kk(L.metode || 'Bayar', rp(L.bayar), kol)); if (L.bayar > tot) tambah(kk('Kembali', rp(L.bayar - tot), kol));
    tambah(garis);
    if (L.verifikasi) tambah({ s: 'Kode ' + L.verifikasi, c: 1 });
    bungkus(L.kaki || 'Terima kasih', kol).forEach(function (s) { tambah({ s: s, c: 1 }); });
    return out;
  }
  function teksPolos(baris, kol) { return baris.map(function (r) { if (!r.c) return r.s; var sp = Math.max(0, Math.floor((kol - r.s.length) / 2)); return new Array(sp + 1).join(' ') + r.s; }).join('\n'); }

  /* ---------- ESC/POS ---------- */
  function escpos(baris, o) {
    var b = [0x1B, 0x40, 0x1B, 0x74, 0x00];                                   // init, code page PC437
    function teks(s) { for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i) & 0x7F); }
    baris.forEach(function (r) { b.push(0x1B, 0x61, r.c ? 1 : 0, 0x1B, 0x45, r.b ? 1 : 0); teks(r.s); b.push(0x0A); });
    if (o.qr) {                                                               // QR model 2 (GS ( k) — diabaikan printer yang tidak mendukung
      var d = ascii(o.qr), n = d.length + 3;
      b.push(0x1B, 0x61, 1, 0x1D, 0x28, 0x6B, 4, 0, 0x31, 0x41, 0x32, 0x00, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x43, o.kol > 40 ? 6 : 5, 0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x45, 0x31,
        0x1D, 0x28, 0x6B, n & 0xFF, (n >> 8) & 0xFF, 0x31, 0x50, 0x30); teks(d); b.push(0x1D, 0x28, 0x6B, 3, 0, 0x31, 0x51, 0x30, 0x0A, 0x1B, 0x61, 0);
    }
    b.push(0x1B, 0x45, 0, 0x0A, 0x0A, 0x0A, 0x1D, 0x56, 0x42, 0x00);         // feed + potong (bila ada pemotong)
    return new Uint8Array(b);
  }
  function b64(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }

  /* ---------- Web Bluetooth ---------- */
  var bt = { dev: null, ch: null };
  function karakteristik(server) {
    return server.getPrimaryServices().then(function (svcs) {
      var i = 0;
      function coba() {
        if (i >= svcs.length) throw new Error('Printer tidak punya saluran tulis yang dikenali. Coba RawBT atau dialog cetak.');
        return svcs[i++].getCharacteristics().then(function (cs) { var c = cs.filter(function (x) { return x.properties.writeWithoutResponse || x.properties.write; })[0]; return c || coba(); }).catch(function (er) { if (i < svcs.length) return coba(); throw er; });
      }
      return coba();
    });
  }
  function hubungkan(ulang) {
    if (!navigator.bluetooth) return Promise.reject(new Error('Peramban ini tidak mendukung Bluetooth langsung. Pakai Chrome di Android/laptop, atau pilih RawBT / dialog cetak.'));
    if (bt.ch && bt.dev && bt.dev.gatt.connected && !ulang) return Promise.resolve(bt.ch);
    var dev = bt.dev && !ulang ? Promise.resolve(bt.dev) : navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVIS });
    return dev.then(function (d) { bt.dev = d; simpanPref({ bt_nama: d.name || 'Printer Bluetooth' }); return d.gatt.connect(); })
      .then(karakteristik).then(function (c) { bt.ch = c; return c; });
  }
  function kirim(bytes) {
    return hubungkan(false).then(function (ch) {
      var i = 0, ukuran = 100, tanpa = !!ch.properties.writeWithoutResponse;
      function lanjut() {
        if (i >= bytes.length) return Promise.resolve();
        var pot = bytes.slice(i, i + ukuran); i += ukuran;
        var p = tanpa && ch.writeValueWithoutResponse ? ch.writeValueWithoutResponse(pot) : ch.writeValue(pot);
        return p.then(function () { return new Promise(function (ok) { setTimeout(ok, tanpa ? 25 : 5); }); }).then(lanjut);
      }
      return lanjut();
    });
  }

  /* ---------- jendela struk: pratinjau + pilihan cetak ---------- */
  function tampil(penjualanId, o) {
    o = o || {};
    var m = UI.modal({ judul: 'Struk penjualan', ikon: '<span class="ikon-kotak">' + ik('receipt') + '</span>', sempit: true,
      isi: '<div data-struk-isi><div class="kerangka" style="height:320px"></div></div>', kaki: false });
    Cetak.siapkan('struk', penjualanId).then(function (x) {
      if (m.tertutup) return;
      var paket = x.paket, lebar = Number(paket.struk_lebar) === 58 ? 58 : 80, kol = lebar === 58 ? 32 : 48, baris = susun(x.L, paket.profil || {}, kol), teks = teksPolos(baris, kol);
      var p = pref(), cara = p.cara || (android() ? 'bt' : 'cetak'), LBL_CARA = { cetak: 'Cetak', bt: 'Cetak via Bluetooth', rawbt: 'Cetak via RawBT', wa: 'Kirim WhatsApp' }, px = Math.round(lebar * 3.78);
      if (cara === 'rawbt' && !android()) cara = 'cetak';
      var opsi = [['cetak', 'printer', 'Dialog cetak', 'Printer berdriver atau Simpan PDF'], ['bt', 'bluetooth', 'Bluetooth langsung', p.bt_nama ? 'Terakhir: ' + p.bt_nama : 'Printer thermal BLE · Chrome']]
        .concat(android() ? [['rawbt', 'smartphone', 'RawBT (Android)', 'Printer Bluetooth klasik']] : []).concat([['wa', 'message-circle', 'Kirim WhatsApp', 'Tanpa printer']]);
      m.isi.querySelector('[data-struk-isi]').innerHTML =
        (o.ringkas ? '<div class="banner sukses" style="margin-bottom:12px">' + ik('circle-check') + '<div class="tumbuh">' + o.ringkas + '</div></div>' : '') +
        '<div class="struk-pratinjau" style="max-width:' + (px + 24) + 'px"><iframe title="Pratinjau struk" data-fr style="width:' + px + 'px;height:360px"></iframe></div>' +
        '<div class="label-grup" style="margin:14px 0 8px">Cetak dengan</div><div class="struk-cara">' + opsi.map(function (c) { return '<button type="button" class="struk-opsi' + (c[0] === cara ? ' aktif' : '') + '" data-a="cara" data-c="' + c[0] + '">' + ik(c[1]) + '<span><b>' + e(c[2]) + '</b><small>' + e(c[3]) + '</small></span></button>'; }).join('') + '</div>' +
        '<p class="mini redup" style="margin-top:10px">Kertas ' + lebar + ' mm (' + kol + ' huruf per baris) · ubah di Pengaturan → Unit Usaha.' + (navigator.bluetooth ? '' : ' Peramban ini tidak mendukung Bluetooth langsung.') + '</p>' +
        '<div class="bilah-aksi" style="margin-top:14px"><button type="button" class="btn" data-tutup>Selesai</button><button type="button" class="btn primer" data-a="cetak">' + ik('printer') + '<span data-lbl-cara>' + LBL_CARA[cara] + '</span></button></div>';
      var fr = m.isi.querySelector('[data-fr]'); fr.srcdoc = x.html;
      fr.onload = function () { try { fr.style.height = Math.min(520, fr.contentDocument.body.scrollHeight + 16) + 'px'; } catch (er) { } };
      function jalankan(btn) {
        var c = m.el.querySelector('.struk-opsi.aktif').dataset.c; simpanPref({ cara: c });
        if (c === 'cetak') return UI.kerja(btn, function () { return Cetak.cetakHtml(x.html); });
        if (c === 'wa') { X.wa(o.hp || '', teks); return; }
        var bytes = escpos(baris, { qr: x.urlV, kol: kol });
        if (c === 'rawbt') { W.location.href = 'intent:base64,' + b64(bytes) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'; return; }
        UI.kerja(btn, function () { return kirim(bytes); }).then(function () { UI.toast('Struk terkirim ke ' + (pref().bt_nama || 'printer') + '.', 'ok'); })
          .catch(function (er) { if (er && er.name === 'NotFoundError') return; bt.ch = null; UI.galat(er && er.message ? er : new Error('Printer Bluetooth tidak terhubung.')); });
      }
      m.aksi({
        cara: function (b) { MR.qsa('.struk-opsi', m.el).forEach(function (x2) { x2.classList.toggle('aktif', x2 === b); }); m.el.querySelector('[data-lbl-cara]').textContent = LBL_CARA[b.dataset.c] || 'Cetak'; },
        cetak: function (b) { jalankan(b); }
      });
      if (o.otomatis && p.otomatis) jalankan(m.el.querySelector('[data-a=cetak]'));
    }).catch(function (er) { m.tutup(); UI.galat(er); });
    return m;
  }

  W.Struk = { tampil: tampil, susun: susun, escpos: escpos, teksPolos: teksPolos };
})(window, document);
