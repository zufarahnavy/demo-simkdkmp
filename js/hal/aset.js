/* =====================================================================
 * SIM KDKMP — Buku Aset & Buku Hibah (PRD 5.6, FR-6.1, FR-6.2; K8)
 * Pembelian aset → BKK (D 1150); hibah dana → BKM (K 3140); hibah barang →
 * BM + otomatis masuk Buku Aset. Dokumen: Kartu Inventaris & BAST Hibah.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var KONDISI = ['Baik', 'Rusak ringan', 'Rusak berat', 'Hilang'];
  var SUMBER = { kas: 'Kas Tunai', bank: 'Bank', hibah: 'Hibah', saldo_awal: 'Sebelum pembukuan' };
  function stat(label, nilai, ikon, sub) { return '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">' + e(label) + '</span><span class="ikon-kotak">' + ik(ikon) + '</span></div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }
  function cekLengkap() { return '<label class="cek"><input type="checkbox" name="persetujuan_lengkap" checked><span>Bukti sudah ditandatangani lengkap</span></label>'; }
  function badgeKondisi(k) { return '<span class="badge ' + ({ Baik: 'sukses', 'Rusak ringan': 'peringatan', 'Rusak berat': 'bahaya', Hilang: 'bahaya' }[k] || '') + '">' + e(k || '-') + '</span>'; }

  /* ---------- formulir aset ---------- */
  function formAset(a) {
    var ubah = !!a, rid = X.rid();
    var m = UI.laci({
      judul: ubah ? 'Ubah ' + a.kode : 'Aset Baru', ikon: '<span class="ikon-kotak">' + ik('archive') + '</span>',
      sub: ubah ? 'Nilai, tanggal, dan sumber dana tidak dapat diubah. Bila salah, batalkan lalu catat ulang.' : 'Pembelian dengan Kas/Bank otomatis dibuat Bukti Kas Keluar (Debit 1150 Aset Tetap/Inventaris). Tanpa penyusutan.',
      isi: '<form class="form" novalidate>' + X.fld('nama_aset', 'Nama aset', X.inp('nama_aset', ubah ? a.nama_aset : '', { attr: ' maxlength="120"', ph: 'Contoh: Laptop operasional' }), { wajib: true }) +
        (ubah ? '' : X.fld('tanggal', 'Tanggal perolehan', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) + X.fld('nilai', 'Nilai perolehan', X.uangInp('nilai', ''), { l: 'l2', wajib: true }) +
          '<div class="fld" data-k="sumber_dana"><label>Sumber dana</label>' + X.segmen('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank'], ['saldo_awal', 'Sudah ada sebelum pembukuan']], 'kas') + '<span class="bantu">Aset dari hibah barang dicatat lewat Buku Hibah. "Sebelum pembukuan" tidak membuat jurnal karena nilainya sudah masuk neraca pembuka.</span><span class="galat"></span></div>' +
          X.fld('pihak', 'Dibeli dari (opsional)', X.inp('pihak', '', { attr: ' maxlength="120"' }), { l: 'l2' })) +
        X.fld('jumlah_unit', 'Jumlah', X.inp('jumlah_unit', ubah ? a.jumlah_unit : '1 unit', { attr: ' maxlength="40"' }), { l: 'l2' }) +
        X.fld('kondisi', 'Kondisi', X.sel('kondisi', KONDISI, ubah ? a.kondisi : 'Baik'), { l: 'l2' }) + X.fld('lokasi', 'Lokasi', X.inp('lokasi', ubah ? a.lokasi : '', { attr: ' maxlength="120"', ph: 'Contoh: Kantor koperasi' }), { l: 'l2' }) +
        X.fld('pemegang', 'Pemegang / penanggung jawab', X.inp('pemegang', ubah ? a.pemegang : '', { attr: ' maxlength="80"' }), { l: 'l2' }) +
        X.fld('keterangan', 'Keterangan', X.inp('keterangan', ubah ? a.keterangan : '', { attr: ' maxlength="240"' })) + (ubah ? '' : '<div class="fld">' + cekLengkap() + '</div>') + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + (ubah ? 'Simpan perubahan' : 'Simpan aset') + '</button>'
    });
    var f = m.el.querySelector('form');
    m.aksi({
      simpan: function (btn) {
        var v = X.baca(f), err = {};
        if (!v.nama_aset.trim()) err.nama_aset = 'Isi nama aset.'; if (!ubah && !F.bulat(v.nilai)) err.nilai = 'Isi nilai perolehan.';
        if (Object.keys(err).length) return UI.tandaiGalat(f, err);
        if (ubah) v.id = a.id; else v.request_id = rid;
        UI.kerja(btn, function () { return T('aset.simpan', v); }, { form: f }).then(function (r) {
          m.tutup(); UI.toast(ubah ? 'Aset diperbarui.' : 'Aset ' + r.kode + ' tersimpan' + (r.no_bukti ? ' · ' + r.no_bukti : '') + '.', 'ok', ubah ? null : { aksi: { label: 'Kartu', fn: function () { Cetak.cetak('inventaris', r.id).catch(UI.galat); } } }); R.muatUlang();
        }).catch(function () { });
      }
    });
  }
  function detailAset(a) {
    var aktif = a.status === 'aktif';
    var m = UI.laci({ judul: a.kode, lebar: false, ikon: '<span class="ikon-kotak">' + ik('archive') + '</span>', kaki: false,
      isi: '<div class="baris bungkus" style="gap:8px;margin-bottom:12px">' + X.status(aktif ? 'aktif' : 'dibatalkan', aktif ? 'Aktif' : 'Dibatalkan') + badgeKondisi(a.kondisi) + '<span class="badge">' + e(a.sumber_label) + '</span></div>' +
        '<h2 style="font-size:1.0625rem">' + e(a.nama_aset) + '</h2><div class="nilai-besar" style="font-size:1.5rem;font-weight:800;margin:6px 0 12px">' + e(F.rupiah(a.nilai)) + '</div>' +
        '<dl class="daftar-def"><dt>Tanggal perolehan</dt><dd>' + e(F.tanggal(a.tanggal, 'panjang')) + '</dd><dt>Jumlah</dt><dd>' + e(a.jumlah_unit || '-') + '</dd><dt>Lokasi</dt><dd>' + e(a.lokasi || '-') + '</dd><dt>Pemegang</dt><dd>' + e(a.pemegang || '-') + '</dd>' +
        (a.no_bukti ? '<dt>Bukti jurnal</dt><dd><a href="#" data-a="bukti" class="angka">' + e(a.no_bukti) + '</a></dd>' : '') + '<dt>Keterangan</dt><dd>' + e(a.keterangan || '-') + '</dd></dl>' +
        '<div class="bilah-aksi" style="justify-content:flex-start"><button class="btn" data-a="cetak">' + ik('printer') + 'Kartu inventaris</button>' + (aktif ? '<button class="btn" data-a="ubah">' + ik('pencil') + 'Ubah</button>' + (a.hibah_id ? '' : '<button class="btn bahaya" data-a="batal">' + ik('ban') + 'Batalkan</button>') : '') + '</div>' +
        (a.hibah_id ? '<p class="mini redup">' + ik('gift', 'kecil') + ' Aset dari hibah barang. Pembatalan dilakukan lewat Buku Hibah.</p>' : '') });
    m.aksi({
      bukti: function () { m.tutup(); setTimeout(function () { W.DetailBukti(a.bukti_id); }, 220); },
      cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('inventaris', a.id); }).catch(function () { }); },
      ubah: function () { m.tutup(); formAset(a); },
      batal: function () {
        UI.konfirmasi({ judul: 'Batalkan aset ' + a.kode + '?', pesan: a.no_bukti ? 'Bukti ' + a.no_bukti + ' ikut dibatalkan sesuai mode koreksi (jurnal pembalik atau hapus).' : 'Aset ditandai dibatalkan; tidak ada jurnal yang berubah.', alasan: 'Alasan pembatalan', ok: 'Batalkan aset', bahaya: true })
          .then(function (al) { if (al) T('aset.batal', { id: a.id, alasan: al }).then(function () { UI.toast('Aset dibatalkan.', 'ok'); m.tutup(); R.muatUlang(); }).catch(UI.galat); });
      }
    });
  }

  /* ---------- formulir hibah ---------- */
  function barisBarang(b) {
    return '<div class="rinci-baris" data-brg><input class="inp" data-k="nama" placeholder="Nama barang" value="' + e(b.nama || '') + '" maxlength="120" aria-label="Nama barang">' +
      '<div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="nilai" inputmode="numeric" placeholder="0" value="' + (b.nilai ? F.ribuan(b.nilai) : '') + '" aria-label="Nilai"></div>' +
      '<button type="button" class="btn ikon hantu kecil" data-a="hapusBrg" aria-label="Hapus barang">' + ik('x') + '</button>' +
      '<input class="inp" data-k="jumlah_unit" placeholder="Jumlah (mis. 2 unit)" value="' + e(b.jumlah_unit || '1 unit') + '" maxlength="40" aria-label="Jumlah unit">' +
      '<select class="inp" data-k="kondisi" aria-label="Kondisi">' + KONDISI.map(function (k) { return '<option' + (k === (b.kondisi || 'Baik') ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select><span></span></div>';
  }
  function formHibah() {
    var rid = X.rid();
    var m = UI.laci({
      judul: 'Hibah Baru', lebar: true, ikon: '<span class="ikon-kotak">' + ik('gift') + '</span>', sub: 'Hibah dana → Bukti Kas Masuk (Kredit 3140 Modal Hibah). Hibah barang → Bukti Memorial dan otomatis masuk Buku Aset. BAST bernomor otomatis.',
      isi: '<form class="form" novalidate>' + X.fld('sumber_hibah', 'Pemberi hibah', X.inp('sumber_hibah', '', { attr: ' maxlength="120"', ph: 'Contoh: Pemerintah Kota Bontang' }), { l: 'l2', wajib: true }) +
        X.fld('penanggung', 'Nama penanda tangan pihak pemberi', X.inp('penanggung', '', { attr: ' maxlength="120"' }), { l: 'l2', bantu: 'Tampil di BAST sebagai Pihak Pertama.' }) +
        X.fld('tanggal', 'Tanggal serah terima', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) +
        '<div class="fld l2"><label>Jenis hibah</label>' + X.segmen('jenis', [['dana', 'Dana'], ['barang', 'Barang']], 'dana') + '</div>' +
        '<div data-dana style="display:contents">' + '<div class="fld l2"><label>Diterima di</label>' + X.segmen('tujuan', [['bank', 'Bank'], ['kas', 'Kas Tunai']], 'bank') + '</div>' + X.fld('nilai', 'Nilai hibah', X.uangInp('nilai', ''), { l: 'l2', wajib: true }) + '</div>' +
        '<div class="fld" data-k="barang" data-barang hidden><label>Rincian barang</label><div class="tumpuk" style="gap:10px" data-daftar-brg>' + barisBarang({}) + '</div>' +
        '<button type="button" class="btn kecil hantu" data-a="tambahBrg" style="align-self:flex-start">' + ik('plus', 'kecil') + 'Tambah barang</button><span class="galat"></span><div class="mini redup" data-total-brg></div></div>' +
        X.fld('keterangan', 'Keterangan / tujuan penggunaan', X.inp('keterangan', '', { attr: ' maxlength="240"' })) + '<div class="fld">' + cekLengkap() + '</div></form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan hibah</button>'
    });
    var f = m.el.querySelector('form'), daftar = m.el.querySelector('[data-daftar-brg]');
    function bacaBarang() { return MR.qsa('[data-brg]', daftar).map(function (r) { return { nama: r.querySelector('[data-k=nama]').value.trim(), nilai: F.bulat(r.querySelector('[data-k=nilai]').value), jumlah_unit: r.querySelector('[data-k=jumlah_unit]').value.trim(), kondisi: r.querySelector('[data-k=kondisi]').value }; }).filter(function (b) { return b.nama || b.nilai; }); }
    function total() { var t = bacaBarang().reduce(function (a, b) { return a + b.nilai; }, 0); m.el.querySelector('[data-total-brg]').textContent = 'Total nilai barang ' + F.rupiah(t); }
    function jenis() { var j = f.querySelector('[name=jenis]').value; m.el.querySelector('[data-dana]').style.display = j === 'dana' ? 'contents' : 'none'; m.el.querySelector('[data-barang]').hidden = j !== 'barang'; }
    f.addEventListener('click', function (ev) { if (ev.target.closest('[data-segmen=jenis]')) setTimeout(jenis, 0); });
    daftar.addEventListener('input', total); jenis(); total();
    m.aksi({
      tambahBrg: function () { daftar.insertAdjacentHTML('beforeend', barisBarang({})); },
      hapusBrg: function (b) { if (MR.qsa('[data-brg]', daftar).length > 1) { b.closest('[data-brg]').remove(); total(); } },
      simpan: function (btn) {
        var v = X.baca(f), err = {};
        if (!v.sumber_hibah.trim()) err.sumber_hibah = 'Isi nama pemberi hibah.';
        if (v.jenis === 'dana' && !F.bulat(v.nilai)) err.nilai = 'Isi nilai hibah.';
        var brg = bacaBarang(); if (v.jenis === 'barang' && (!brg.length || brg.some(function (b) { return !b.nama || !b.nilai; }))) err.barang = 'Setiap barang wajib punya nama dan nilai.';
        if (Object.keys(err).length) return UI.tandaiGalat(f, err);
        var p = { sumber_hibah: v.sumber_hibah, penanggung: v.penanggung, tanggal: v.tanggal, jenis: v.jenis, tujuan: v.tujuan, nilai: v.nilai, barang: brg, keterangan: v.keterangan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid };
        UI.kerja(btn, function () { return T('hibah.simpan', p); }, { form: f }).then(function (r) {
          m.tutup(); UI.toast('Hibah tersimpan: ' + r.no_bast + ' · ' + r.no_bukti + (r.aset.length ? ' · ' + r.aset.length + ' aset baru' : '') + '.', 'ok', { aksi: { label: 'Cetak BAST', fn: function () { Cetak.cetak('bast', r.id).catch(UI.galat); } } }); R.muatUlang();
        }).catch(function () { });
      }
    });
  }
  function detailHibah(h) {
    var aktif = h.status === 'aktif';
    var m = UI.laci({ judul: h.no_bast, ikon: '<span class="ikon-kotak">' + ik('gift') + '</span>', kaki: false,
      isi: '<div class="baris bungkus" style="gap:8px;margin-bottom:12px">' + X.status(aktif ? 'aktif' : 'dibatalkan', aktif ? 'Aktif' : 'Dibatalkan') + '<span class="badge utama">Hibah ' + e(h.jenis) + '</span></div>' +
        '<h2 style="font-size:1.0625rem">' + e(h.sumber_hibah) + '</h2><div style="font-size:1.5rem;font-weight:800;margin:6px 0 12px">' + e(F.rupiah(h.nilai)) + '</div>' +
        '<dl class="daftar-def"><dt>Tanggal</dt><dd>' + e(F.tanggal(h.tanggal, 'panjang')) + '</dd><dt>Dicatat ke</dt><dd>' + e(h.tujuan_label) + '</dd><dt>Penanda tangan pemberi</dt><dd>' + e(h.penanggung || '-') + '</dd>' +
        '<dt>Bukti jurnal</dt><dd><a href="#" data-a="bukti" class="angka">' + e(h.no_bukti) + '</a></dd><dt>Keterangan</dt><dd>' + e(h.keterangan || '-') + '</dd></dl>' +
        (h.aset.length ? '<div style="margin-top:14px"><div class="label-grup" style="margin-bottom:8px">Aset dari hibah ini</div>' + h.aset.map(function (a) { return '<div class="peringatan-item" style="cursor:default"><span class="ik-p">' + ik('archive') + '</span><span class="tumbuh"><b class="kecil">' + e(a.nama) + '</b><span class="mini redup angka" style="display:block">' + e(a.kode) + '</span></span><span class="kecil uang">' + e(F.rupiah(a.nilai)) + '</span></div>'; }).join('') + '</div>' : '') +
        '<div class="bilah-aksi" style="justify-content:flex-start"><button class="btn" data-a="cetak">' + ik('printer') + 'Cetak BAST</button>' + (aktif ? '<button class="btn bahaya" data-a="batal">' + ik('ban') + 'Batalkan hibah</button>' : '') + '</div>' });
    m.aksi({
      bukti: function () { m.tutup(); setTimeout(function () { W.DetailBukti(h.bukti_id); }, 220); },
      cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('bast', h.id); }).catch(function () { }); },
      batal: function () {
        UI.konfirmasi({ judul: 'Batalkan hibah ' + h.no_bast + '?', pesan: 'Bukti ' + h.no_bukti + ' dibatalkan sesuai mode koreksi' + (h.aset.length ? ', dan ' + h.aset.length + ' aset dari hibah ini ikut dibatalkan' : '') + '. BAST ditandai DIBATALKAN.', alasan: 'Alasan pembatalan', ok: 'Batalkan hibah', bahaya: true })
          .then(function (al) { if (al) T('hibah.batal', { id: h.id, alasan: al }).then(function () { UI.toast('Hibah dibatalkan.', 'ok'); m.tutup(); R.muatUlang(); }).catch(UI.galat); });
      }
    });
  }

  /* ---------- halaman ---------- */
  R.daftar('aset', {
    judul: 'Aset & Hibah', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [[q.tab === 'hibah' ? 'hibah.list' : 'aset.list', { q: q.q || '', status: q.status || '', kondisi: q.kondisi || '', jenis: q.jenis || '', hal: Number(q.hal) || 1 }]]; },
    render: function (ctx) {
      var q = ctx.q, hibah = q.tab === 'hibah', p = { q: q.q || '', status: q.status || '', kondisi: q.kondisi || '', jenis: q.jenis || '', hal: Number(q.hal) || 1 };
      if (q.baru) { var jb = q.baru; history.replaceState(null, '', '#/aset' + X.qs(Object.assign({}, q, { baru: '' }))); ctx.nanti(function () { if (jb === 'hibah') formHibah(); else formAset(); }); }
      return Q(hibah ? 'hibah.list' : 'aset.list', p).then(function (d) {
        if (ctx.basi()) return;
        var tab = '<div class="tab-garis"><a href="#/aset" class="' + (hibah ? '' : 'aktif') + '">Buku Aset</a><a href="#/aset?tab=hibah" class="' + (hibah ? 'aktif' : '') + '">Buku Hibah</a></div>';
        var kepala = X.kepala('Aset & Hibah', 'Aset tetap/inventaris tanpa penyusutan, dan hibah dana atau barang beserta BAST-nya.', Ekspor.tombol() + (hibah ? '<button class="btn primer" data-a="baruHibah">' + ik('gift', 'kecil') + 'Hibah Baru</button>' : '<button class="btn primer" data-a="baruAset">' + ik('plus', 'kecil') + 'Aset Baru</button>'));
        if (!hibah) {
          var beda = d.saldo_akun !== d.total_nilai;
          ctx.el.innerHTML = kepala + tab + '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Total nilai aset', e(F.rupiah(d.total_nilai)), 'archive', d.jumlah_aset + ' aset aktif') + stat('Dari hibah barang', e(F.rupiah(d.dari_hibah)), 'gift') +
            stat('Saldo akun 1150', e(F.rupiah(d.saldo_akun)), 'book-open', beda ? '<span class="nilai-keluar">berbeda ' + e(F.rupiah(d.saldo_akun - d.total_nilai)) + '</span>' : 'cocok dengan buku aset') + stat('Penyusutan', 'Tidak ada', 'info', 'Sesuai keputusan K8') + '</div>' +
            (beda ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('info') + '<div class="tumbuh">Saldo akun 1150 berbeda dari total Buku Aset. Biasanya karena aset di neraca pembuka belum dicatat di Buku Aset — tambahkan dengan sumber "Sudah ada sebelum pembukuan".</div></div>' : '') +
            '<div class="kartu masuk-3"><div class="saring">' + X.cari('Cari kode, nama, lokasi…', p.q) + X.pilihan('kondisi', [['', 'Semua kondisi']].concat(KONDISI.map(function (k) { return [k, k]; })), p.kondisi, 'Kondisi') + X.pilihan('status', [['', 'Aktif'], ['semua', 'Semua status'], ['dibatalkan', 'Dibatalkan'], ['dihapus', 'Dihapus']], p.status, 'Status') + '</div>' +
            (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Kode</th><th style="min-width:220px">Aset</th><th>Perolehan</th><th>Sumber</th><th>Kondisi</th><th class="uang">Nilai</th></tr></thead><tbody>' +
              d.baris.map(function (a, i) { var batal = a.status !== 'aktif'; return '<tr class="klik' + (batal ? ' redup-baris' : '') + '" data-i="' + i + '"><td data-l="Kode"><span class="angka' + (batal ? ' coret' : '') + '">' + e(a.kode) + '</span></td><td class="utama-m" data-l="Aset"><b class="kecil" style="display:block">' + e(a.nama_aset) + '</b><small class="redup">' + e([a.jumlah_unit, a.lokasi].filter(Boolean).join(' · ')) + '</small></td><td data-l="Perolehan">' + X.tgl(a.tanggal) + '</td><td data-l="Sumber"><span class="badge">' + e(a.sumber_label) + '</span></td><td data-l="Kondisi">' + badgeKondisi(a.kondisi) + '</td><td class="uang" data-l="Nilai"><b>' + X.rp(a.nilai) + '</b></td></tr>'; }).join('') +
              '</tbody><tfoot><tr><td colspan="5">Total (aktif, sesuai filter)</td><td class="uang">' + X.rp(d.total_filter) + '</td></tr></tfoot></table></div>'
              : UI.kosong('Belum ada aset', 'Catat aset yang dibeli koperasi atau yang sudah ada sebelum pembukuan.', '<button class="btn primer" data-a="baruAset">' + ik('plus', 'kecil') + 'Aset Baru</button>', 'archive')) +
            '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' aset</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        } else {
          ctx.el.innerHTML = kepala + tab + '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Total hibah diterima', e(F.rupiah(d.total_nilai)), 'gift') + stat('Hibah dana', e(F.rupiah(d.dana)), 'banknote') + stat('Hibah barang', e(F.rupiah(d.barang)), 'package') + stat('Saldo Modal Hibah (3140)', e(F.rupiah(d.saldo_modal_hibah)), 'landmark', 'termasuk saldo awal') + '</div>' +
            '<div class="kartu masuk-3"><div class="saring">' + X.cari('Cari nomor BAST atau pemberi…', p.q) + X.pilihan('jenis', [['', 'Semua jenis'], ['dana', 'Dana'], ['barang', 'Barang']], p.jenis, 'Jenis') + X.pilihan('status', [['', 'Semua status'], ['aktif', 'Aktif'], ['dibatalkan', 'Dibatalkan']], p.status, 'Status') + '</div>' +
            (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>No. BAST</th><th>Tanggal</th><th style="min-width:200px">Pemberi</th><th>Jenis</th><th>Dicatat ke</th><th class="uang">Nilai</th><th>Status</th></tr></thead><tbody>' +
              d.baris.map(function (h, i) { var batal = h.status !== 'aktif'; return '<tr class="klik' + (batal ? ' redup-baris' : '') + '" data-i="' + i + '"><td data-l="No. BAST"><span class="angka' + (batal ? ' coret' : '') + '">' + e(h.no_bast) + '</span></td><td data-l="Tanggal">' + X.tgl(h.tanggal) + '</td><td class="utama-m" data-l="Pemberi"><b class="kecil" style="display:block">' + e(h.sumber_hibah) + '</b><small class="redup">' + e(h.keterangan || '') + '</small></td><td data-l="Jenis"><span class="badge ' + (h.jenis === 'barang' ? 'utama' : '') + '">' + e(h.jenis === 'barang' ? 'Barang' : 'Dana') + '</span></td><td data-l="Dicatat ke">' + e(h.tujuan_label) + '</td><td class="uang" data-l="Nilai"><b>' + X.rp(h.nilai) + '</b></td><td data-l="Status">' + X.status(batal ? 'dibatalkan' : 'aktif') + '</td></tr>'; }).join('') + '</tbody></table></div>'
              : UI.kosong('Belum ada hibah', 'Catat hibah dana atau barang yang diterima koperasi.', '<button class="btn primer" data-a="baruHibah">' + ik('gift', 'kecil') + 'Hibah Baru</button>', 'gift')) +
            '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' hibah</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        }
        X.pasangSaring(ctx);
        ctx.on('click', 'tr[data-i]', function (tr) { var x = d.baris[+tr.dataset.i]; if (hibah) detailHibah(x); else detailAset(x); });
        ctx.aksi({
          baruAset: function () { formAset(); }, baruHibah: formHibah,
          ekspor: function (b) {
            var muatSemua = function () { return Q(hibah ? 'hibah.list' : 'aset.list', Object.assign({}, p, { semua: true }), { paksa: true }); };
            var sub = 'Per ' + F.tanggal(X.hariIni(), 'panjang') + (p.q ? ' · cari "' + p.q + '"' : '');
            var bentuk = function (s) {
              return hibah ? { judul: 'Buku Hibah', kolom: [{ l: 'No. BAST', lebar: 16 }, { l: 'Tanggal', lebar: 12 }, { l: 'Pemberi', lebar: 30 }, { l: 'Jenis', lebar: 9 }, { l: 'Dicatat ke', lebar: 20 }, { l: 'Keterangan', lebar: 30 }, { l: 'Nilai', uang: 1 }],
                baris: s.baris.map(function (h) { return [h.no_bast, F.tanggal(h.tanggal), h.sumber_hibah, h.jenis, h.tujuan_label, (h.keterangan || '') + (h.status !== 'aktif' ? ' [' + h.status + ']' : ''), h.nilai]; }), total: ['', '', '', '', '', 'Total aktif', s.total_nilai] }
                : { judul: 'Buku Aset', kolom: [{ l: 'Kode', lebar: 10 }, { l: 'Nama aset', lebar: 30 }, { l: 'Tanggal', lebar: 12 }, { l: 'Sumber', lebar: 18 }, { l: 'Kondisi', lebar: 12 }, { l: 'Lokasi', lebar: 20 }, { l: 'Nilai', uang: 1 }],
                  baris: s.baris.map(function (a) { return [a.kode, a.nama_aset + (a.status !== 'aktif' ? ' [' + a.status + ']' : ''), F.tanggal(a.tanggal), a.sumber_label, a.kondisi, a.lokasi, a.nilai]; }), total: ['', '', '', '', '', 'Total (aktif)', s.total_filter] };
            };
            Ekspor.menu(b, {
              excel: function () { return muatSemua().then(function (s) { var t = bentuk(s); return Ekspor.excel(t.judul + ' ' + X.hariIni(), [{ nama: t.judul, judul: [t.judul, sub], kolom: t.kolom, baris: t.baris, total: t.total }]); }); },
              pdf: function () { return muatSemua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: t.judul.toUpperCase(), sub: sub, kolom: t.kolom, baris: t.baris, total: t.total }); }); }
            });
          }
        });
      });
    }
  });
})(window, document);
