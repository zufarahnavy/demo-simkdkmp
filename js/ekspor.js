/* =====================================================================
 * SIM KDKMP — ekspor.js  (PRD 5.14: ekspor Excel .xlsx & PDF, mengikuti filter
 * aktif dan memuat baris total). Excel dibuat di peramban (lib/xlsx-tulis.js,
 * dimuat saat dibutuhkan). PDF tabel = lembar "tabel" mesin dokumen yang sama
 * dengan kop koperasi → dialog cetak (Simpan sebagai PDF).
 * ===================================================================== */
(function (W) {
  'use strict';
  var Ekspor = W.Ekspor = {
    excel: function (namaBerkas, lembar) {
      return X.muatSkrip('js/lib/xlsx-tulis.js?v=' + SIM.VERSI).then(function () { W.XLSXTulis.unduh(namaBerkas + '.xlsx', lembar); MR.UI.toast('Berkas Excel diunduh: ' + namaBerkas + '.xlsx', 'ok'); });
    },
    /* d: { judul, sub, kolom:[{l, uang}], baris, total, ukuran } */
    pdf: function (d) {
      return Q('dok.kop', {}).then(function (k) {
        var L = SIM.Dok.lembar('tabel', Object.assign({ tanggal: X.hariIni() }, d), k.profil), op = Cetak.opsi({ profil: k.profil, template: k.template, aksen: k.aksen }, d.ukuran || 'A4');
        op.judul = d.judul; return Cetak.cetakHtml(SIM.Dok.html([L], op));
      });
    },
    /* tombol + menu pilihan; o: { excel: fn, pdf: fn } — fungsi mengembalikan Promise */
    tombol: function (label) { return '<button class="btn" type="button" data-a="ekspor">' + X.ik('file-down', 'kecil') + '<span>' + (label || 'Ekspor') + '</span></button>'; },
    menu: function (btn, o) {
      var jalan = function (fn) { return function () { MR.UI.kerja(btn, fn).catch(function () { }); }; };
      X.pop(btn, [{ label: 'Excel (.xlsx)', ikon: 'file-spreadsheet', fn: jalan(o.excel) }, { label: o.pdfLabel || 'PDF / Cetak', ikon: 'printer', fn: jalan(o.pdf) }]);
    },
    /* tabel sederhana → dua bentuk sekaligus */
    paket: function (nama, judul, sub, kolom, baris, total) {
      return {
        excel: function () { return Ekspor.excel(nama, [{ nama: judul, judul: [judul, sub], kolom: kolom, baris: baris, total: total }]); },
        pdf: function () { return Ekspor.pdf({ judul: judul.toUpperCase(), sub: sub, kolom: kolom, baris: baris, total: total }); }
      };
    }
  };
})(window);
