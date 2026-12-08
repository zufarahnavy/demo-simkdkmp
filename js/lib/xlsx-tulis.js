/* =====================================================================
 * SIM KDKMP — xlsx-tulis.js  (PRD 5.14: ekspor Excel .xlsx)
 * Penulis .xlsx mini tanpa pustaka luar: ZIP "store" + CRC32 + SpreadsheetML.
 * Dibuat di peramban, tidak ada spreadsheet sementara di Drive.
 * API: XLSXTulis.blob([{ nama, judul:[baris…], kolom:[{l, lebar, uang}], baris:[[…]|{sel,k}], total:[…] }])
 *      XLSXTulis.unduh('nama.xlsx', lembar)
 * Baris berjenis laporan { sel, k:'judul'|'sub'|'tot' } ditebalkan seperti di layar.
 * ===================================================================== */
(function (G) {
  'use strict';
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { return new TextEncoder().encode(s); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kolomHuruf(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }

  /* ZIP tanpa kompresi (metode 0) — cukup untuk berkas kecil & didukung Excel/LibreOffice/Sheets */
  function zip(berkas) {
    var lokal = [], pusat = [], off = 0;
    berkas.forEach(function (f) {
      var nama = utf8(f.nama), data = f.data, crc = crc32(data), h = new Uint8Array(30 + nama.length), v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true); v.setUint16(10, 0, true); v.setUint16(12, 0x21, true);
      v.setUint32(14, crc, true); v.setUint32(18, data.length, true); v.setUint32(22, data.length, true); v.setUint16(26, nama.length, true); v.setUint16(28, 0, true); h.set(nama, 30);
      lokal.push(h, data);
      var c = new Uint8Array(46 + nama.length), w = new DataView(c.buffer);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true); w.setUint16(10, 0, true); w.setUint16(12, 0, true); w.setUint16(14, 0x21, true);
      w.setUint32(16, crc, true); w.setUint32(20, data.length, true); w.setUint32(24, data.length, true); w.setUint16(28, nama.length, true); w.setUint32(42, off, true); c.set(nama, 46);
      pusat.push(c); off += h.length + data.length;
    });
    var ukPusat = pusat.reduce(function (a, b) { return a + b.length; }, 0), e = new Uint8Array(22), x = new DataView(e.buffer);
    x.setUint32(0, 0x06054b50, true); x.setUint16(8, berkas.length, true); x.setUint16(10, berkas.length, true); x.setUint32(12, ukPusat, true); x.setUint32(16, off, true);
    return new Blob(lokal.concat(pusat, [e]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  /* gaya: 0 biasa · 1 kepala tabel · 2 angka · 3 angka tebal · 4 teks tebal · 5 judul · 6 sub-judul · 7 teks judul-bagian (berlatar) */
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0;(#,##0);&quot;-&quot;"/></numFmts>' +
    '<fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="14"/><color rgb="FF02403E"/><name val="Arial"/></font><font><i/><sz val="10"/><color rgb="FF555555"/><name val="Arial"/></font><font><b/><sz val="9"/><color rgb="FF02403E"/><name val="Arial"/></font></fonts>' +
    '<fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6EFEE"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F5F4"/></patternFill></fill></fills>' +
    '<borders count="3"><border/><border><bottom style="thin"><color rgb="FF8AA19F"/></bottom></border><border><top style="thin"><color rgb="FF333333"/></top></border></borders>' +
    '<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8">' +
    '<xf fontId="0" fillId="0" borderId="0"/>' +
    '<xf fontId="1" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"><alignment wrapText="1" vertical="center"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/>' +
    '<xf numFmtId="164" fontId="1" fillId="0" borderId="2" applyNumberFormat="1" applyFont="1" applyBorder="1"/>' +
    '<xf fontId="1" fillId="0" borderId="2" applyFont="1" applyBorder="1"/>' +
    '<xf fontId="2" fillId="0" borderId="0" applyFont="1"/>' +
    '<xf fontId="3" fillId="0" borderId="0" applyFont="1"/>' +
    '<xf fontId="4" fillId="3" borderId="0" applyFont="1" applyFill="1"/>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function sel(ref, v, s) {
    if (v === null || v === undefined || v === '') return s ? '<c r="' + ref + '" s="' + s + '"/>' : '';
    if (typeof v === 'number' && isFinite(v)) return '<c r="' + ref + '"' + (s ? ' s="' + s + '"' : '') + '><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr"' + (s ? ' s="' + s + '"' : '') + '><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
  }
  function lembarXml(L) {
    var rows = [], r = 0, kolom = L.kolom || [], n = Math.max(1, kolom.length);
    (L.judul || []).forEach(function (t, i) { r++; rows.push('<row r="' + r + '">' + sel('A' + r, t, i === 0 ? 5 : 6) + '</row>'); });
    if ((L.judul || []).length) r++;
    r++; var kepala = r;
    rows.push('<row r="' + r + '">' + kolom.map(function (k, i) { return sel(kolomHuruf(i) + r, k.l, 1); }).join('') + '</row>');
    function tulis(b, total) {
      r++;
      var isi = Array.isArray(b) ? b : b.sel, jenis = Array.isArray(b) ? (total ? 'tot' : '') : b.k;
      if (jenis === 'judul') { rows.push('<row r="' + r + '">' + sel('A' + r, isi[0], 7) + kolom.slice(1).map(function (k, i) { return sel(kolomHuruf(i + 1) + r, '', 7); }).join('') + '</row>'); return; }
      var tebal = jenis === 'tot' || jenis === 'sub';
      rows.push('<row r="' + r + '">' + kolom.map(function (k, i) {
        var v = isi[i]; if (k.uang && typeof v === 'string' && /^-?\d+$/.test(v)) v = Number(v);
        return sel(kolomHuruf(i) + r, v, k.uang ? (tebal ? 3 : 2) : (tebal ? 4 : 0));
      }).join('') + '</row>');
    }
    (L.baris || []).forEach(function (b) { tulis(b, false); });
    if (L.total) tulis(L.total, true);
    (L.catatan || []).forEach(function (c) { r += 1; rows.push('<row r="' + (++r) + '">' + sel('A' + r, c, 6) + '</row>'); });
    var cols = '<cols>' + kolom.map(function (k, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + (k.lebar || (k.uang ? 17 : 24)) + '" customWidth="1"/>'; }).join('') + '</cols>';
    var beku = '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + kepala + '" topLeftCell="A' + (kepala + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + beku + cols + '<sheetData>' + rows.join('') + '</sheetData>' +
      '<pageSetup orientation="' + (n > 5 ? 'landscape' : 'portrait') + '" fitToWidth="1" fitToHeight="0"/></worksheet>';
  }
  function namaLembar(s, i) { s = String(s || 'Lembar ' + (i + 1)).replace(/[\[\]:*?\/\\]/g, ' ').trim().slice(0, 31); return s || 'Lembar ' + (i + 1); }

  function blob(lembar) {
    var nama = lembar.map(function (L, i) { return namaLembar(L.nama, i); });
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      nama.map(function (n, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      nama.map(function (n, i) { return '<sheet name="' + esc(n) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
    var wbr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      nama.map(function (n, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (nama.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var berkas = [{ nama: '[Content_Types].xml', data: utf8(ct) }, { nama: '_rels/.rels', data: utf8(rels) }, { nama: 'xl/workbook.xml', data: utf8(wb) }, { nama: 'xl/_rels/workbook.xml.rels', data: utf8(wbr) }, { nama: 'xl/styles.xml', data: utf8(STYLES) }]
      .concat(lembar.map(function (L, i) { return { nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: utf8(lembarXml(L)) }; }));
    return zip(berkas);
  }
  function unduh(namaBerkas, lembar) {
    var b = blob(lembar), url = URL.createObjectURL(b), a = document.createElement('a');
    a.href = url; a.download = namaBerkas.replace(/[^A-Za-z0-9 ._()-]+/g, '-'); document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
    return b.size;
  }
  G.XLSXTulis = { blob: blob, unduh: unduh, _zip: zip, _lembarXml: lembarXml };
})(typeof window !== 'undefined' ? window : globalThis);
