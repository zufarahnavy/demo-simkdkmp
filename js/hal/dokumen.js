/* =====================================================================
 * SIM KDKMP — Dokumen: mesin cetak peramban + Pratinjau Dokumen (w_35)
 * Satu renderer (SIM.Dok) dipakai layar, cetak, PDF server & cetak massal,
 * sehingga yang terlihat di pratinjau = yang tercetak. QR verifikasi dibuat
 * di peramban (qrcode-generator, dimuat saat dibutuhkan).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, Dk = SIM.Dok, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var MM = 3.7795;

  function muatQr() { return W.qrcode ? Promise.resolve() : X.muatSkrip('js/lib/qrcode.js?v=' + SIM.VERSI); }
  function qrUrl(teks) { var q = W.qrcode(0, 'M'); q.addData(teks); q.make(); return q.createDataURL(4, 2); }
  function waktuCetak() { var b = Sesi.boot || {}; return F.tanggal(X.hariIni()) + ' ' + new Date(Date.now() + 8 * 3600e3).toISOString().slice(11, 16) + ' WITA' + (b.me ? ' · ' + b.me.nama : ''); }
  function opsi(paket, ukuran) {
    var tpl = paket.template || {};
<<<<<<< HEAD
    return { ukuran: ukuran || (Dk.JENIS[paket.jenis] || {}).ukuran || 'A4', struk_lebar: paket.struk_lebar, template: tpl, aksenTema: paket.aksen, profil: paket.profil, logo: TemaApp.logo('kop'), logoMono: TemaApp.logo('mono'), dicetak: waktuCetak() };
  }
  /* tambahan CSS layar: kertas ber-margin seperti cetak, tanpa mengubah hasil cetak */
  function cssLayar(ukuran, lebarStruk) { var u = ukuran === 'struk' && Number(lebarStruk) === 58 ? { lebar: 58, tinggi: 0, margin: 2 } : (Dk.UKURAN[ukuran] || Dk.UKURAN.A4); return '@media screen{html{background:#fff}body{padding:' + u.margin + 'mm;width:' + u.lebar + 'mm;min-height:' + (u.tinggi ? u.tinggi + 'mm' : '0') + ';box-sizing:border-box}}'; }
=======
    return { ukuran: ukuran || (Dk.JENIS[paket.jenis] || {}).ukuran || 'A4', template: tpl, aksenTema: paket.aksen, profil: paket.profil, logo: TemaApp.logo('kop'), logoMono: TemaApp.logo('mono'), dicetak: waktuCetak() };
  }
  /* tambahan CSS layar: kertas ber-margin seperti cetak, tanpa mengubah hasil cetak */
  function cssLayar(ukuran) { var u = Dk.UKURAN[ukuran] || Dk.UKURAN.A4; return '@media screen{html{background:#fff}body{padding:' + u.margin + 'mm;width:' + u.lebar + 'mm;min-height:' + (u.tinggi ? u.tinggi + 'mm' : '0') + ';box-sizing:border-box}}'; }
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b

  var Cetak = W.Cetak = {
    /* ambil data → lembar → HTML lengkap (dengan QR) */
    siapkan: function (jenis, ref, o) {
      o = o || {};
      var minta = o.contoh ? { jenis: jenis, contoh: true } : { jenis: jenis, ref: ref || '' };
      return Promise.all([Q('dok.data', minta, { paksa: !o.contoh }), muatQr()]).then(function (h) {
        var paket = h[0], ukuran = o.ukuran || (Dk.JENIS[jenis] || {}).ukuran, op = opsi(paket, ukuran);
        if (o.template) op.template = o.template;
        var L = Dk.lembar(jenis, paket.data, paket.profil), urlV = L.verifikasi ? X.urlApp() + '#/v/' + L.verifikasi : '';
        op.qr = urlV ? qrUrl(urlV) : ''; op.urlVerifikasi = urlV.replace(/^https?:\/\//, '').replace(/index\.html/, '');
<<<<<<< HEAD
        op.judul = (Dk.JENIS[jenis].nama + ' ' + (L.nomor || '')).trim(); op.cssTambahan = cssLayar(ukuran, op.struk_lebar);
=======
        op.judul = (Dk.JENIS[jenis].nama + ' ' + (L.nomor || '')).trim(); op.cssTambahan = cssLayar(ukuran);
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
        return { html: Dk.html([L], op), L: L, paket: paket, urlV: urlV, ukuran: ukuran, nama: op.judul };
      });
    },
    /* cetak lewat iframe tersembunyi (dialog cetak peramban → printer atau Simpan sebagai PDF) */
    cetakHtml: function (html) {
      return new Promise(function (ok) {
        var fr = D.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
        fr.onload = function () {
          var w = fr.contentWindow, imgs = [].slice.call(fr.contentDocument.images);
          Promise.all(imgs.map(function (i) { return i.complete ? 1 : new Promise(function (s) { i.onload = i.onerror = s; }); })).then(function () {
            var aktif = D.activeElement;
            setTimeout(function () { try { w.focus(); w.print(); } catch (x) { } try { W.focus(); if (aktif && aktif.focus) aktif.focus({ preventScroll: true }); } catch (x) { } ok(); setTimeout(function () { fr.remove(); }, 60000); }, 60);   // kembalikan fokus agar Esc & pintasan tetap bekerja
          });
        };
        fr.srcdoc = html;   // aturan @media screen tidak berlaku saat mencetak
        D.body.appendChild(fr);
      });
    },
    cetak: function (jenis, ref, o) { return Cetak.siapkan(jenis, ref, o).then(function (x) { return Cetak.cetakHtml(x.html); }); },
    opsi: opsi,
    /* PDF sebenarnya dari server (mode Apps Script); di mode demo jatuh ke dialog cetak → Simpan sebagai PDF */
    pdf: function (jenis, ref, ukuran) {
      if (W.MODE_DEMO) return Cetak.cetak(jenis, ref, { ukuran: ukuran });
      return API.panggil('dok.pdf', { jenis: jenis, ref: ref || '', ukuran: ukuran || (Dk.JENIS[jenis] || {}).ukuran, urlApp: X.urlApp() }).then(function (r) { X.unduhBase64(r.base64, r.nama); });
    },
    /* cetak massal kwitansi: satu dokumen multi-halaman, tiap lembar dengan QR sendiri */
    massal: function (refs, ukuran) {
      refs = (refs || []).filter(function (v, i, a) { return a.indexOf(v) === i; }).slice(0, 200);
      if (!refs.length) return Promise.reject(new Error('Tidak ada kwitansi untuk dicetak.'));
      var pr = UI.proses('Menyiapkan ' + refs.length + ' kwitansi', ['Mengambil data kwitansi', 'Membuat kode QR', 'Membuka dialog cetak']);
      return Promise.all(refs.map(function (r) { return Q('dok.data', { jenis: 'kwitansi', ref: r }); }).concat([muatQr()])).then(function (h) {
        pr.langkah(1); var paket = h.slice(0, refs.length), op = opsi(paket[0], ukuran || 'A5');
        var isi = paket.map(function (p) { var L = Dk.lembar('kwitansi', p.data, p.profil), u = L.verifikasi ? X.urlApp() + '#/v/' + L.verifikasi : ''; return Dk.htmlLembar(L, Object.assign({}, op, { qr: u ? qrUrl(u) : '', urlVerifikasi: u.replace(/^https?:\/\//, '') })); }).join('');
        pr.langkah(2);
        var html = '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Kwitansi massal</title><style>' + Dk.css(op) + '</style></head><body>' + isi + '</body></html>';
        return Cetak.cetakHtml(html).then(function () { pr.selesai(); });
      }, function (er) { pr.gagal(); throw er; });
    },
    teksWa: function (jenis, ref) {
      return Cetak.siapkan(jenis, ref).then(function (x) {
        var d = x.paket.data, L = x.L, prof = x.paket.profil;
        return Dk.JENIS[jenis].nama + ' — ' + (prof.nama_singkat || prof.nama) + '\nNomor: ' + (L.nomor || '-') + '\nTanggal: ' + F.tanggal(L.tanggal, 'panjang') +
          (d.anggota ? '\nAnggota: ' + d.anggota.nama + ' (' + d.anggota.no_anggota + ')' : '') + (L.jumlah != null ? '\nJumlah: ' + F.rupiah(L.jumlah) : '') +
          (x.urlV ? '\n\nCek keaslian dokumen: ' + x.urlV : '') + '\n\nTerima kasih.';
      });
    },
    /* pratinjau dalam modal (dipakai Portal Anggota & menu cepat) */
    modal: function (jenis, ref) {
      var m = UI.modal({ judul: Dk.JENIS[jenis].nama, lebar: true, isi: '<div class="panggung" style="min-height:360px;padding:12px" data-p><div class="tengah" style="padding:60px"><span class="cincin-muat"></span></div></div>',
        kaki: '<button class="btn" data-tutup>Tutup</button><button class="btn primer" data-a="cetak">' + ik('printer') + 'Cetak / Simpan PDF</button>' });
      var html = '';
      Cetak.siapkan(jenis, ref).then(function (x) { html = x.html; tampilkan(m.el.querySelector('[data-p]'), x.html, x.ukuran, 'pas'); }).catch(function (er) { m.el.querySelector('[data-p]').innerHTML = UI.kosong('Dokumen tidak dapat dibuka', er.message, '', 'file-x'); });
      m.aksi({ cetak: function (b) { if (html) UI.kerja(b, function () { return Cetak.cetakHtml(html); }); } });
      return m;
    }
  };

  /* iframe berskala agar kertas pas di panggung (desktop & HP) */
  function tampilkan(panggung, html, ukuran, zoom) {
    var u = Dk.UKURAN[ukuran] || Dk.UKURAN.A4, lebar = Math.round(u.lebar * MM), muat = panggung.clientWidth - 24;
    var skala = zoom === 'pas' || !zoom ? Math.min(1, muat / lebar) : Number(zoom);
    panggung.innerHTML = '<div class="kertas" style="width:' + lebar + 'px;transform:scale(' + skala + ');opacity:0"><iframe title="Pratinjau dokumen" style="width:' + lebar + 'px;height:' + Math.round((u.tinggi || 160) * MM) + 'px" sandbox="allow-same-origin allow-modals"></iframe></div>';
    var kertas = panggung.querySelector('.kertas'), fr = panggung.querySelector('iframe');
    fr.onload = function () {
      var t = Math.max(fr.contentDocument.documentElement.scrollHeight, u.tinggi ? Math.round(u.tinggi * MM) : 200);
      fr.style.height = t + 'px'; kertas.style.height = t + 'px';
      kertas.style.marginBottom = Math.round(t * skala - t) + 'px';
      if (skala < 1) kertas.style.marginLeft = Math.max(0, Math.round((muat - lebar * skala) / 2)) + 'px'; else kertas.style.marginLeft = 'auto';
      kertas.style.opacity = 1;
    };
    fr.srcdoc = html;
    return skala;
  }

  /* ---------- halaman Pratinjau Dokumen ---------- */
  R.daftar('dokumen', {
    judul: 'Pratinjau Dokumen', kerangka: 'tabel', peran: ['bendahara'],
    render: function (ctx) {
      var q = ctx.q, jenis = Dk.JENIS[q.jenis] ? q.jenis : 'kwitansi', J = Dk.JENIS[jenis], contoh = q.contoh === '1' || !J.nyata, demo = !!W.MODE_DEMO;
      var ukuran = q.ukuran && Dk.UKURAN[q.ukuran] ? q.ukuran : J.ukuran, zoom = ctx.st.zoom || 'pas', mode = q.mode === 'pdf' && !demo ? 'pdf' : 'layar';
      var grup = {}; Object.keys(Dk.JENIS).forEach(function (k) { var j = Dk.JENIS[k]; (grup[j.grup] = grup[j.grup] || []).push([k, j]); });
      var daftarJenis = Object.keys(grup).map(function (g) {
        return '<div class="label-grup" style="margin:14px 10px 6px">' + e(g) + '</div>' + grup[g].map(function (x) {
          return '<button type="button" data-jenis="' + x[0] + '" class="' + (x[0] === jenis ? 'aktif' : '') + '">' + ik(x[1].tahap ? 'file-clock' : 'file-text', 'kecil') + '<span class="tumbuh potong">' + e(x[1].nama) + '</span>' + (x[1].tahap ? '<span class="sb-tahap">T' + x[1].tahap + '</span>' : '') + '</button>';
        }).join('');
<<<<<<< HEAD
      }).join('');
=======
      }).join('') + '<div class="label-grup" style="margin:14px 10px 6px">Menyusul (Tahap 3)</div>' + Dk.LAPORAN.map(function (l) { return '<button type="button" disabled>' + ik('file-chart-column', 'kecil') + '<span class="tumbuh potong">' + e(l[1]) + '</span><span class="sb-tahap">T3</span></button>'; }).join('');
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      ctx.el.innerHTML = X.kepala('Pratinjau Dokumen', 'Yang tampil di sini sama dengan yang tercetak dan dikirim. Gaya dokumen diatur di Tampilan & Tema.', '<a class="btn" href="#/tema?tab=dokumen">' + ik('palette', 'kecil') + 'Atur gaya dokumen</a>') +
        '<div class="pratinjau-tata masuk-2"><aside class="kartu pad panel-kontrol"><div class="hanya-hp" style="margin-bottom:12px"><label class="label-grup" for="pilih-jenis" style="display:block;margin-bottom:8px">Jenis dokumen</label><select class="inp" id="pilih-jenis" data-pilih-jenis>' + Object.keys(Dk.JENIS).map(function (k) { return '<option value="' + k + '"' + (k === jenis ? ' selected' : '') + '>' + e(Dk.JENIS[k].nama) + (Dk.JENIS[k].tahap ? ' (contoh · Tahap ' + Dk.JENIS[k].tahap + ')' : '') + '</option>'; }).join('') + '</select></div><div class="daftar-jenis sembunyi-m" role="listbox" aria-label="Jenis dokumen">' + daftarJenis + '</div><hr class="garis sembunyi-m">' +
        '<div class="label-grup" style="margin-bottom:8px">Sumber data</div>' + X.segmenNilai('sumber', [['nyata', 'Dokumen nyata'], ['contoh', 'Data contoh']], contoh ? 'contoh' : 'nyata') +
        (J.nyata ? '' : '<p class="mini redup" style="margin-top:6px">Data nyata tersedia setelah modul Tahap ' + J.tahap + ' dibangun.</p>') +
        '<div data-ref style="margin-top:12px"></div><hr class="garis"><div class="label-grup" style="margin-bottom:8px">Ukuran kertas</div>' +
<<<<<<< HEAD
        X.segmenNilai('ukuran', (jenis === 'struk' ? [['struk', 'Struk thermal']] : []).concat([['A5', 'A5'], ['A4', 'A4']]), ukuran) +
=======
        X.segmenNilai('ukuran', (jenis === 'struk' ? [['struk', 'Struk 80 mm']] : []).concat([['A5', 'A5'], ['A4', 'A4']]), ukuran) +
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
        '<div class="label-grup" style="margin:16px 0 8px">Mode pratinjau</div>' + X.segmenNilai('mode', [['layar', 'Layar (cepat)'], ['pdf', 'PDF sebenarnya']], mode) +
        (demo ? '<p class="mini redup" style="margin-top:6px">PDF sebenarnya dibuat server Apps Script; di mode demo gunakan Cetak → Simpan sebagai PDF.</p>' : '') + '</aside>' +
        '<section><div class="alat-dok"><div class="segmen" data-zoom><button type="button" data-v="0.75" class="' + (zoom === '0.75' ? 'aktif' : '') + '">75%</button><button type="button" data-v="pas" class="' + (zoom === 'pas' ? 'aktif' : '') + '">Pas</button><button type="button" data-v="1" class="' + (zoom === '1' ? 'aktif' : '') + '">100%</button></div>' +
        '<span class="tumbuh"></span><button class="btn kecil" data-a="wa">' + ik('message-circle', 'kecil') + 'WhatsApp</button><button class="btn kecil" data-a="pdf">' + ik('download', 'kecil') + 'Unduh PDF</button><button class="btn kecil primer" data-a="cetak" data-kunci="p">' + ik('printer', 'kecil') + 'Cetak</button></div>' +
        '<div class="panggung" data-panggung><div class="tengah" style="padding:80px"><span class="cincin-muat"></span></div></div><p class="mini redup" data-info style="margin-top:10px"></p></section></div>';
      var panggung = ctx.el.querySelector('[data-panggung]'), info = ctx.el.querySelector('[data-info]'), terakhir = null;
      function ubah(p) { X.saring(ctx, p); }
      ctx.on('click', '[data-jenis]', function (b) { ubah({ jenis: b.dataset.jenis, ref: '', ukuran: '', contoh: Dk.JENIS[b.dataset.jenis].nyata ? '' : '1' }); });
      ctx.on('change', '[data-pilih-jenis]', function (sl) { ubah({ jenis: sl.value, ref: '', ukuran: '', contoh: Dk.JENIS[sl.value].nyata ? '' : '1' }); });
      ctx.on('change', 'input[name=sumber]', function (i) { ubah({ contoh: i.value === 'contoh' ? '1' : '' }); });
      ctx.on('change', 'input[name=ukuran]', function (i) { ubah({ ukuran: i.value }); });
      ctx.on('change', 'input[name=mode]', function (i) { if (i.value === 'pdf' && demo) { UI.toast('PDF sebenarnya memerlukan server Apps Script.', 'warn'); return; } ubah({ mode: i.value === 'pdf' ? 'pdf' : '' }); });
      ctx.on('click', '[data-zoom] button', function (b) { ctx.st.zoom = b.dataset.v; MR.qsa('[data-zoom] button', ctx.el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); if (terakhir) tampilkan(panggung, terakhir.html, terakhir.ukuran, b.dataset.v); });

      /* pemilih dokumen nyata */
      var wadahRef = ctx.el.querySelector('[data-ref]');
      if (!contoh) {
        wadahRef.innerHTML = '<div class="grup-inp">' + ik('search') + '<input class="inp" type="search" placeholder="' + (jenis === 'kartu' ? 'Cari anggota…' : 'Cari nomor atau nama…') + '" data-cari-dok></div><div class="tumpuk" data-hasil style="gap:2px;margin-top:8px;max-height:260px;overflow:auto"></div>';
        var gambarDaftar = function (kata) {
          Q('dok.daftar', { jenis: jenis, q: kata || '', batas: 30 }).then(function (r) {
            if (ctx.basi()) return;
            var h = wadahRef.querySelector('[data-hasil]');
            h.innerHTML = r.length ? r.map(function (x) { return '<button type="button" class="peringatan-item" data-pilih-ref="' + e(x.ref) + '" style="' + (x.ref === q.ref ? 'background:var(--color-primary-soft)' : '') + '"><span class="tumbuh" style="min-width:0"><b class="kecil angka" style="display:block">' + e(x.nomor) + '</b><span class="mini redup potong" style="display:block">' + e(x.judul) + ' · ' + e(F.tanggal(x.tanggal)) + '</span></span>' + (x.status !== 'sah' ? X.status(x.status) : '') + '</button>'; }).join('') : '<p class="mini redup">Belum ada dokumen.</p>';
            if (!q.ref && r[0]) ubah({ ref: r[0].ref });
          }).catch(UI.galat);
        };
        gambarDaftar('');
        wadahRef.querySelector('[data-cari-dok]').addEventListener('input', MR.U.debounce(function () { gambarDaftar(this.value); }, 250));
        ctx.on('click', '[data-pilih-ref]', function (b) { ubah({ ref: b.dataset.pilihRef }); });
        if (!q.ref) { panggung.innerHTML = UI.kosong('Pilih dokumen', 'Pilih nomor dokumen di panel kiri.', '', 'file-search'); }
      }
      function render() {
        if (!contoh && !q.ref) return;
        if (mode === 'pdf') {
          API.panggil('dok.pdf', { jenis: jenis, ref: q.ref || '', contoh: contoh, ukuran: ukuran, urlApp: X.urlApp() }).then(function (r) {
            if (ctx.basi()) return; var url = X.blobUrl(r.base64);
            panggung.innerHTML = '<iframe title="PDF" src="' + url + '" style="width:100%;height:78vh;border:0;border-radius:8px;background:#fff"></iframe>';
            info.textContent = r.nama + ' · dibuat server ' + Math.round(r.base64.length * .75 / 1024) + ' KB';
          }).catch(function (er) { panggung.innerHTML = UI.kosong('PDF gagal dibuat', er.message, '', 'file-x'); });
          return;
        }
        Cetak.siapkan(jenis, q.ref, { contoh: contoh, ukuran: ukuran }).then(function (x) {
          if (ctx.basi()) return; terakhir = x; tampilkan(panggung, x.html, x.ukuran, zoom);
          info.innerHTML = (contoh ? '<span class="badge peringatan">Data contoh</span> ' : '') + e(x.nama) + (x.L.status === 'dibatalkan' ? ' · <span class="nilai-keluar">berstatus DIBATALKAN</span>' : '') + (x.urlV ? ' · verifikasi: <span class="angka">' + e(x.L.verifikasi) + '</span>' : '');
        }).catch(function (er) { panggung.innerHTML = UI.kosong('Dokumen tidak dapat ditampilkan', er.message, '', 'file-x'); });
      }
      ctx.nanti(render);
      ctx.grafik(function () { if (terakhir) tampilkan(panggung, terakhir.html, terakhir.ukuran, ctx.st.zoom || 'pas'); });
      ctx.aksi({
        cetak: function (b) { if (!terakhir) return UI.toast('Pilih dokumen terlebih dahulu.'); UI.kerja(b, function () { return Cetak.cetakHtml(terakhir.html); }); },
        pdf: function (b) {
          if (demo) return UI.toast('Di mode demo: tekan Cetak lalu pilih "Simpan sebagai PDF".', 'info', { durasi: 5000 });
          if (!contoh && !q.ref) return;
          UI.kerja(b, function () { return API.panggil('dok.pdf', { jenis: jenis, ref: q.ref || '', contoh: contoh, ukuran: ukuran, urlApp: X.urlApp() }); }).then(function (r) { X.unduhBase64(r.base64, r.nama); }).catch(function () { });
        },
        wa: function () {
          if (contoh || !q.ref) return UI.toast('Pilih dokumen nyata untuk dikirim.');
          Cetak.teksWa(jenis, q.ref).then(function (t) {
            var hp = ''; if (jenis === 'kartu') return Q('anggota.get', { id: q.ref }).then(function (d) { X.wa(d.anggota.no_hp, t); });
            X.wa(hp, t);
          }).catch(UI.galat);
        }
      });
    }
  });
})(window, document);
