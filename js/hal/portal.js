/* =====================================================================
 * SIM KDKMP — Portal Anggota (PRD 5.18, w_08)
 * Anggota hanya melihat datanya sendiri; identitas diambil dari sesi di
 * server (bukan parameter peramban). Tampilan satu kolom, ramah HP.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  function ikonRiwayat(t) { return t === 'tarik' ? ['arrow-up-right', 'bahaya'] : /koreksi/.test(t) ? ['git-branch', 'peringatan'] : t === 'saldo_awal' ? ['scale', ''] : ['arrow-down-left', 'sukses']; }
  function bukaDok(r) {
    if (!r.no_kwitansi) return;
    Cetak.modal(r.tipe === 'tarik' ? 'penarikan' : 'kwitansi', r.no_kwitansi);
  }
  function itemRiwayat(r, i) {
    var k = ikonRiwayat(r.tipe), batal = r.status && r.status !== 'aktif';
    return '<button type="button" class="trx" data-i="' + i + '" style="width:100%;border:0;background:transparent;text-align:left;cursor:' + (r.no_kwitansi ? 'pointer' : 'default') + ';padding-left:0;padding-right:0">' +
      '<span class="ikon-kotak ' + k[1] + '">' + ik(k[0]) + '</span><span class="tumpuk" style="min-width:0;flex:1"><b class="potong' + (batal ? ' samar' : '') + '">' + e(r.judul) + '</b><small class="redup">' + e(F.tanggal(r.tanggal)) + (r.no_kwitansi ? ' · <span class="angka">' + e(r.no_kwitansi) + '</span>' : '') + (batal ? ' · dibatalkan' : '') + '</small></span>' +
      '<span class="nominal">' + X.rpTanda(r.nilai) + '</span></button>';
  }

  R.daftar('saya', {
    judul: 'Simpanan Saya', kerangka: 'portal', peran: ['anggota'],
    muat: function () { return [['portal.data', {}]]; },
    render: function (ctx) {
      return Q('portal.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var a = d.anggota, s = d.saldo, w = d.wajib, pokokPct = d.pokok_target ? Math.min(100, s.pokok / d.pokok_target * 100) : 100;
        ctx.el.innerHTML = '<div class="portal">' +
          '<div class="kepala-hal sapaan" style="margin-bottom:16px"><div class="judul"><h1>Halo, ' + e(a.nama.split(' ')[0]) + '</h1><div class="meta"><span class="angka">' + e(a.no_anggota) + '</span><span class="samar">•</span><span>Anggota sejak ' + e(F.tanggal(a.tanggal_masuk, 'panjang')) + '</span></div></div></div>' +
          '<section class="hero masuk" style="min-height:0"><span class="cakram"><img src="' + e(TemaApp.logo('kecil')) + '" alt=""></span><div><div class="lbl-hero">Total simpanan saya</div><div class="angka-hero">' + e(F.rupiah(s.total)) + '</div></div>' +
          '<div class="mini" style="opacity:.8">Data per ' + e(F.tanggal(d.waktu)) + ' ' + e(F.jam(d.waktu)) + ' WITA</div></section>' +
          (w.tunggakan ? '<div class="banner peringatan masuk-2" style="margin-top:14px">' + ik('triangle-alert') + '<div class="tumbuh"><b>Simpanan wajib belum dibayar ' + e(w.tunggakan) + ' bulan</b> sejak ' + e(F.periodeLabel(w.dari, true)) + ' (' + e(F.rupiah(w.tunggakan * w.nominal)) + '). Silakan setor ke Bendahara.</div></div>'
            : '<div class="banner sukses masuk-2" style="margin-top:14px">' + ik('circle-check') + '<div class="tumbuh">' + (w.sampai ? 'Simpanan wajib lunas s.d. <b>' + e(F.periodeLabel(w.sampai, true)) + '</b>. Terima kasih!' : 'Belum ada kewajiban simpanan wajib.') + '</div></div>') +
          '<div class="kartu masuk-2" style="margin-top:14px">' +
          '<div class="saldo-baris"><span class="ikon-kotak">' + ik('landmark') + '</span><div class="tumbuh"><b>Simpanan Pokok</b><div class="mini redup">' + (pokokPct >= 100 ? 'Lunas' : 'Terbayar ' + e(F.persen(pokokPct, 0)) + ' dari ' + e(F.rupiah(d.pokok_target))) + '</div>' + (pokokPct < 100 ? '<div class="bar-kemajuan" style="margin-top:6px;height:5px"><i style="transform:scaleX(' + (pokokPct / 100) + ')"></i></div>' : '') + '</div><b class="uang">' + e(F.rupiah(s.pokok)) + '</b></div><hr class="garis" style="margin:0">' +
          '<div class="saldo-baris"><span class="ikon-kotak">' + ik('calendar-check') + '</span><div class="tumbuh"><b>Simpanan Wajib</b><div class="mini redup">' + e(F.rupiah(w.nominal)) + ' per bulan' + (w.sampai ? ' · s.d. ' + e(F.periodeLabel(w.sampai)) : '') + '</div></div><b class="uang">' + e(F.rupiah(s.wajib)) + '</b></div><hr class="garis" style="margin:0">' +
          '<div class="saldo-baris"><span class="ikon-kotak">' + ik('piggy-bank') + '</span><div class="tumbuh"><b>Simpanan Sukarela</b><div class="mini redup">Dapat ditarik melalui Bendahara</div></div><b class="uang">' + e(F.rupiah(s.sukarela)) + '</b></div></div>' +
          '<div class="grid g2 tetap masuk-3" style="margin-top:14px"><button class="btn" data-a="kartu">' + ik('id-card') + 'Kartu Simpanan</button><a class="btn" href="#/riwayat">' + ik('history') + 'Semua Riwayat</a></div>' +
          '<div class="kartu pad masuk-3" style="margin-top:14px"><div class="kartu-kepala" style="margin-bottom:6px"><div class="judul-k"><h2>Transaksi terakhir</h2><p>Ketuk untuk melihat kwitansi</p></div></div>' +
          (d.riwayat.length ? '<div class="daftar-trx">' + d.riwayat.map(itemRiwayat).join('') + '</div>' : UI.kosong('Belum ada transaksi', 'Setoran Anda akan tampil di sini.', '', 'receipt')) + '</div></div>';
        ctx.on('click', '.trx[data-i]', function (b) { bukaDok(d.riwayat[+b.dataset.i]); });
        ctx.aksi({ kartu: function () { Cetak.modal('kartu', ''); } });
      });
    }
  });

  R.daftar('riwayat', {
    judul: 'Riwayat Simpanan', kerangka: 'portal', peran: ['anggota'],
    muat: function (q) { return [['portal.riwayat', { hal: Number(q.hal) || 1 }]]; },
    render: function (ctx) {
      var hal = Number(ctx.q.hal) || 1;
      return Q('portal.riwayat', { hal: hal }).then(function (d) {
        if (ctx.basi()) return;
        var grup = [], kini = '';
        d.baris.forEach(function (r, i) { var p = r.tanggal.slice(0, 7); if (p !== kini) { kini = p; grup.push({ p: p, isi: [] }); } grup[grup.length - 1].isi.push([r, i]); });
        ctx.el.innerHTML = '<div class="portal">' + X.kepala('Riwayat Simpanan', e(d.total) + ' transaksi · ketuk untuk membuka kwitansi') +
          (grup.length ? grup.map(function (g) { return '<div class="label-grup" style="margin:18px 4px 8px">' + e(F.periodeLabel(g.p, true)) + '</div><div class="kartu pad masuk-2" style="padding-top:4px;padding-bottom:4px"><div class="daftar-trx">' + g.isi.map(function (x) { return itemRiwayat(x[0], x[1]); }).join('') + '</div></div>'; }).join('')
            : '<div class="kartu pad">' + UI.kosong('Belum ada riwayat', '', '', 'history') + '</div>') +
          '<div style="margin-top:14px">' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        ctx.on('click', '.trx[data-i]', function (b) { bukaDok(d.baris[+b.dataset.i]); });
        ctx.on('click', '[data-a=hal]', function (b) { if (!b.disabled) X.saring(ctx, { hal: b.dataset.h }); });
      });
    }
  });

  R.daftar('dokumen-saya', {
    judul: 'Dokumen Saya', kerangka: 'portal', peran: ['anggota'],
    muat: function () { return [['dok.daftar', { batas: 60 }]]; },
    render: function (ctx) {
      return Q('dok.daftar', { batas: 60 }).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = '<div class="portal">' + X.kepala('Dokumen Saya', 'Kwitansi, bukti penarikan, dan kartu simpanan. Setiap dokumen memiliki QR untuk cek keaslian.') +
          '<button type="button" class="kartu pad klik masuk-2 baris" data-a="kartu" style="width:100%;text-align:left;gap:14px;border:1px solid var(--border-color)"><span class="ikon-kotak">' + ik('id-card') + '</span><span class="tumbuh"><b>Kartu / Rekap Simpanan</b><span class="mini redup" style="display:block">Ringkasan saldo & seluruh riwayat — siap cetak A4</span></span>' + ik('chevron-right') + '</button>' +
          '<div class="kartu pad masuk-3" style="margin-top:14px;padding-top:6px;padding-bottom:6px">' + (d.length ? '<div class="daftar-trx">' + d.map(function (x, i) {
            return '<button type="button" class="trx" data-i="' + i + '" style="width:100%;border:0;background:transparent;text-align:left;cursor:pointer;padding-left:0;padding-right:0"><span class="ikon-kotak">' + ik(x.jenis === 'penarikan' ? 'arrow-up-right' : 'receipt') + '</span><span class="tumpuk" style="flex:1;min-width:0"><b class="angka">' + e(x.nomor) + '</b><small class="redup">' + e(SIM.Dok.JENIS[x.jenis].nama) + ' · ' + e(F.tanggal(x.tanggal)) + '</small></span>' +
              (x.status !== 'sah' ? X.status(x.status) : '<span class="nominal">' + X.rp(x.nominal) + '</span>') + '</button>';
          }).join('') + '</div>' : UI.kosong('Belum ada dokumen', '', '', 'file-text')) + '</div></div>';
        ctx.on('click', '.trx[data-i]', function (b) { var x = d[+b.dataset.i]; Cetak.modal(x.jenis, x.ref); });
        ctx.aksi({ kartu: function () { Cetak.modal('kartu', ''); } });
      });
    }
  });
})(window, document);
