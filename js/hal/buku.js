/* =====================================================================
 * SIM KDKMP — Buku Besar, Neraca Saldo, Buku Pembantu, Rekonsiliasi
 * (PRD 5.8, FR-8.1–8.6). Semua angka dari jurnal; kartu piutang/persediaan
 * = baris jurnal berincian + baris kartu manual; koreksi tidak menimpa.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var JENIS_LBL = { saldo_awal: 'Saldo awal kartu', manual: 'Pencatatan kartu', koreksi: 'Koreksi' };

  function rentangQ(q) { var r = X.presetRentang('tahun'); return { dari: q.dari || r.dari, sampai: q.sampai || r.sampai }; }
  function chipSelisih(v) { return v ? '<span class="badge bahaya">' + ik('triangle-alert') + 'Selisih ' + e(F.rupiah(v)) + '</span>' : '<span class="badge sukses">' + ik('circle-check') + 'Cocok</span>'; }
  function stat(label, nilai, ikon, sub, kelas) { return '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">' + e(label) + '</span><span class="ikon-kotak ' + (kelas || '') + '">' + ik(ikon) + '</span></div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }

  /* ================= Buku Besar ================= */
  R.daftar('buku-besar', {
    judul: 'Buku Besar', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { var r = rentangQ(q); return q.kode ? [['bb.ledger', { kode: q.kode, dari: r.dari, sampai: r.sampai, hal: Number(q.hal) || 1 }]] : [['bb.akun', r]]; },
    render: function (ctx) {
      var q = ctx.q, r = rentangQ(q);
      if (q.kode) return ledger(ctx, q, r);
      return Q('bb.akun', r).then(function (d) {
        if (ctx.basi()) return;
        ctx.st.d = d;
        ctx.el.innerHTML = X.kepala('Buku Besar', 'Rekap posting dan saldo setiap akun — klik akun untuk melihat buku besarnya.', Ekspor.tombol() + '<a class="btn" href="#/neraca-saldo">' + ik('scale', 'kecil') + 'Neraca Saldo</a>',
          '<a href="#/jurnal">Jurnal & Buku</a>' + ik('chevron-right', 'kecil') + '<span>Buku Besar</span>') +
          '<div class="banner ' + (d.seimbang ? 'sukses' : 'bahaya') + ' masuk-2" style="margin-bottom:var(--celah)">' + ik(d.seimbang ? 'scale' : 'triangle-alert') + '<div class="tumbuh"><b>' + (d.seimbang ? 'Seimbang' : 'Tidak seimbang') + '</b> — mutasi Debit ' + X.rp(d.total_debit) + (d.seimbang ? ' = ' : ' ≠ ') + 'Kredit ' + X.rp(d.total_kredit) + ' pada periode ini</div></div>' +
          '<div class="kartu masuk-3"><div class="saring">' + X.barRentang(d) + '</div>' +
          '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Akun</th><th>Buku pembantu</th><th class="uang">Saldo awal</th><th class="uang">Debit</th><th class="uang">Kredit</th><th class="uang">Saldo akhir</th></tr></thead><tbody>' +
          d.baris.map(function (a) {
            var kosong = !a.awal && !a.debit && !a.kredit;
            return '<tr class="klik' + (kosong ? ' redup-baris' : '') + '" data-kode="' + e(a.kode) + '"><td class="utama-m" data-l="Akun"><b class="angka">' + e(a.kode) + '</b> ' + e(a.nama) + (a.aktif ? '' : ' <span class="badge">nonaktif</span>') + '</td>' +
              '<td data-l="Buku pembantu">' + (a.pembantu ? '<span class="badge utama">' + e(a.pembantu.replace(/^Kartu /, '')) + '</span>' : '') + '</td>' +
              '<td class="uang" data-l="Saldo awal">' + X.rp(a.awal) + '</td><td class="uang" data-l="Debit">' + X.rp(a.debit) + '</td><td class="uang" data-l="Kredit">' + X.rp(a.kredit) + '</td><td class="uang" data-l="Saldo akhir"><b>' + X.rp(a.akhir) + '</b></td></tr>';
          }).join('') + '</tbody><tfoot><tr><td colspan="3">Jumlah mutasi</td><td class="uang">' + X.rp(d.total_debit) + '</td><td class="uang">' + X.rp(d.total_kredit) + '</td><td></td></tr></tfoot></table></div>' +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(d.baris.length) + ' akun · periode ' + e(F.tanggal(d.dari)) + ' – ' + e(F.tanggal(d.sampai)) + '</span></div></div>';
        X.pasangRentang(ctx);
        ctx.on('click', 'tr[data-kode]', function (tr) { R.ke('buku-besar' + X.qs({ kode: tr.dataset.kode, dari: d.dari, sampai: d.sampai })); });
        ctx.aksi({
          ekspor: function (b) {
            var kol = [{ l: 'Kode', lebar: 8 }, { l: 'Nama akun', lebar: 32 }, { l: 'Saldo awal', uang: 1 }, { l: 'Debit', uang: 1 }, { l: 'Kredit', uang: 1 }, { l: 'Saldo akhir', uang: 1 }];
            Ekspor.menu(b, Ekspor.paket('Rekap Buku Besar ' + d.dari + ' sd ' + d.sampai, 'Rekap Buku Besar', 'Periode ' + F.tanggal(d.dari, 'panjang') + ' – ' + F.tanggal(d.sampai, 'panjang'), kol,
              d.baris.map(function (a) { return [a.kode, a.nama, a.awal, a.debit, a.kredit, a.akhir]; }), ['', 'Jumlah mutasi', '', d.total_debit, d.total_kredit, '']));
          }
        });
      });
    }
  });
  function ledger(ctx, q, r) {
    return Promise.all([Q('bb.ledger', { kode: q.kode, dari: r.dari, sampai: r.sampai, hal: Number(q.hal) || 1 }), Q('coa.list', {})]).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], coa = h[1], a = d.akun;
      ctx.el.innerHTML = X.kepala(a.kode + ' · ' + a.nama, 'Buku besar dengan saldo berjalan (saldo normal ' + (a.saldo_normal === 'K' ? 'kredit' : 'debit') + ').',
        Ekspor.tombol() + (a.pembantu ? '<a class="btn" href="#/buku-pembantu?kode=' + e(a.kode) + '">' + ik('notebook-pen', 'kecil') + 'Buku Pembantu</a>' : ''),
        '<a href="#/jurnal">Jurnal & Buku</a>' + ik('chevron-right', 'kecil') + '<a href="#/buku-besar' + X.qs({ dari: d.dari, sampai: d.sampai }) + '">Buku Besar</a>' + ik('chevron-right', 'kecil') + '<span>' + e(a.kode) + '</span>') +
        '<div class="grid g4 kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Saldo awal', e(F.rupiah(d.saldo_awal)), 'calendar', F.tanggal(d.dari)) + stat('Debit', e(F.rupiah(d.total_debit)), 'arrow-down-left', 'mutasi periode', 'sukses') +
        stat('Kredit', e(F.rupiah(d.total_kredit)), 'arrow-up-right', 'mutasi periode', 'bahaya') + stat('Saldo akhir', e(F.rupiah(d.saldo_akhir)), 'scale', F.tanggal(d.sampai)) + '</div>' +
        '<div class="kartu masuk-3"><div class="saring"><select class="inp" data-akun aria-label="Pilih akun" style="max-width:320px">' + coa.map(function (x) { return '<option value="' + e(x.kode) + '"' + (x.kode === a.kode ? ' selected' : '') + '>' + e(x.kode + ' · ' + x.nama) + '</option>'; }).join('') + '</select>' + X.barRentang(d) + '</div>' +
        (d.total ? '<div class="tabel-wadah" style="max-height:68vh"><table class="tabel tabel-lebar responsif"><thead><tr><th>Tanggal</th><th>No. Bukti</th><th style="min-width:240px">Uraian</th><th class="uang">Debit</th><th class="uang">Kredit</th><th class="uang">Saldo</th></tr></thead><tbody>' +
          (d.hal === 1 ? '<tr class="redup-baris"><td data-l="Tanggal">' + X.tgl(d.dari) + '</td><td data-l="No. Bukti">—</td><td class="utama-m" data-l="Uraian"><b class="kecil">Saldo awal</b></td><td class="uang"></td><td class="uang"></td><td class="uang" data-l="Saldo">' + X.rp(d.saldo_awal) + '</td></tr>' : '') +
          d.baris.map(function (x) {
            var batal = x.status && x.status !== 'posted';
            return '<tr class="klik' + (batal ? ' redup-baris' : '') + '" data-id="' + e(x.bukti_id) + '"><td data-l="Tanggal">' + X.tgl(x.tanggal) + '</td><td data-l="No. Bukti"><span class="angka' + (batal ? ' coret' : '') + '">' + e(x.no_bukti) + '</span>' + (x.kelompok && x.kelompok !== 'umum' ? ' <span class="badge">' + e({ penyesuaian: 'Penyesuaian', penutup: 'Penutup', koreksi: 'Koreksi', saldo_awal: 'Saldo awal' }[x.kelompok] || x.kelompok) + '</span>' : '') + '</td>' +
              '<td class="utama-m" data-l="Uraian"><b class="kecil" style="display:block;font-weight:600">' + e(x.uraian) + '</b>' + (x.rincian ? '<small class="redup">' + ik('notebook-pen', 'kecil') + ' ' + e(x.rincian) + '</small>' : x.pihak ? '<small class="redup">' + e(x.pihak) + '</small>' : '') + '</td>' +
              '<td class="uang" data-l="Debit">' + (x.debit ? X.rp(x.debit) : '') + '</td><td class="uang" data-l="Kredit">' + (x.kredit ? X.rp(x.kredit) : '') + '</td><td class="uang" data-l="Saldo">' + X.rp(x.saldo) + '</td></tr>';
          }).join('') + '</tbody><tfoot><tr><td colspan="3">Jumlah · saldo akhir ' + e(F.rupiah(d.saldo_akhir)) + '</td><td class="uang">' + X.rp(d.total_debit) + '</td><td class="uang">' + X.rp(d.total_kredit) + '</td><td class="uang">' + X.rp(d.saldo_akhir) + '</td></tr></tfoot></table></div>'
          : UI.kosong('Tidak ada mutasi', 'Akun ini tidak bergerak pada periode yang dipilih. Saldo: ' + F.rupiah(d.saldo_awal) + '.', '', 'book-open')) +
        '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' baris · urut waktu, saldo berjalan</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
      X.pasangSaring(ctx); X.pasangRentang(ctx);
      ctx.on('change', '[data-akun]', function (s) { X.saring(ctx, { kode: s.value }); });
      ctx.on('click', 'tr[data-id]', function (tr) { W.DetailBukti(tr.dataset.id); });
      ctx.aksi({
        ekspor: function (b) {
          Ekspor.menu(b, {
            excel: function () { return Q('bb.ledger', { kode: a.kode, dari: d.dari, sampai: d.sampai, semua: true }, { paksa: true }).then(function (s) { return Ekspor.excel('Buku Besar ' + a.kode + ' ' + d.dari + ' sd ' + d.sampai, [lembarLedger(s)]); }); },
            pdf: function () { return Q('bb.ledger', { kode: a.kode, dari: d.dari, sampai: d.sampai, semua: true }, { paksa: true }).then(function (s) { var L = lembarLedger(s); return Ekspor.pdf({ judul: 'BUKU BESAR ' + a.kode + ' ' + a.nama.toUpperCase(), sub: L.judul[1], kolom: L.kolom, baris: L.baris, total: L.total }); }); }
          });
        }
      });
    });
  }
  function lembarLedger(s) {
    return { nama: 'Buku Besar ' + s.akun.kode, judul: ['Buku Besar ' + s.akun.kode + ' · ' + s.akun.nama, 'Periode ' + F.tanggal(s.dari, 'panjang') + ' – ' + F.tanggal(s.sampai, 'panjang')],
      kolom: [{ l: 'Tanggal', lebar: 12 }, { l: 'No. Bukti', lebar: 12 }, { l: 'Uraian', lebar: 44 }, { l: 'Debit', uang: 1 }, { l: 'Kredit', uang: 1 }, { l: 'Saldo', uang: 1 }],
      baris: [[F.tanggal(s.dari), '', 'Saldo awal', '', '', s.saldo_awal]].concat(s.baris.map(function (x) { return [F.tanggal(x.tanggal), x.no_bukti, x.uraian + (x.rincian ? ' · ' + x.rincian : ''), x.debit || '', x.kredit || '', x.saldo]; })),
      total: ['', '', 'Jumlah', s.total_debit, s.total_kredit, s.saldo_akhir] };
  }

  /* ================= Neraca Saldo ================= */
  R.daftar('neraca-saldo', {
    judul: 'Neraca Saldo', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['bb.neracaSaldo', { per: q.per || X.hariIni(), mode: q.mode || 'semua' }]]; },
    render: function (ctx) {
      var q = ctx.q, p = { per: q.per || X.hariIni(), mode: q.mode || 'semua' }, nol = q.nol === '1';
      return Q('bb.neracaSaldo', p).then(function (d) {
        if (ctx.basi()) return;
        var baris = d.baris.filter(function (b) { return nol || b.debit || b.kredit || (d.ditutup && (b.kategori === 'pendapatan' || b.kategori === 'beban')); });
        ctx.el.innerHTML = X.kepala('Neraca Saldo', 'Saldo seluruh akun per tanggal. Jumlah debit harus sama dengan jumlah kredit.', Ekspor.tombol() + '<button class="btn" data-a="cetak">' + ik('printer', 'kecil') + 'Cetak</button>',
          '<a href="#/jurnal">Jurnal & Buku</a>' + ik('chevron-right', 'kecil') + '<span>Neraca Saldo</span>') +
          '<div class="banner ' + (d.seimbang ? 'sukses' : 'bahaya') + ' masuk-2" style="margin-bottom:var(--celah)">' + ik(d.seimbang ? 'scale' : 'triangle-alert') + '<div class="tumbuh"><b>' + (d.seimbang ? 'Seimbang' : 'Tidak seimbang') + '</b> — Debit ' + X.rp(d.total_debit) + (d.seimbang ? ' = ' : ' ≠ ') + 'Kredit ' + X.rp(d.total_kredit) + (d.ditutup ? ' · tahun buku ' + e(d.tahun_buku) + ' sudah ditutup' : '') + '</div></div>' +
          '<div class="kartu masuk-3"><div class="saring"><div class="fld" style="max-width:200px"><input class="inp" type="date" data-per value="' + e(d.per) + '" aria-label="Per tanggal"></div>' +
          (d.ditutup ? X.segmen('mode', [['semua', 'Setelah tutup buku'], ['sebelum_penutup', 'Sebelum tutup buku']], d.mode) : '') +
          '<label class="cek"><input type="checkbox" data-nol' + (nol ? ' checked' : '') + '><span class="kecil">Tampilkan akun bersaldo nol</span></label></div>' +
          '<div class="tabel-wadah" style="max-height:70vh"><table class="tabel tabel-lebar"><thead><tr><th>Akun</th><th class="uang">Debit</th><th class="uang">Kredit</th></tr></thead><tbody>' +
          baris.map(function (b) { return '<tr class="klik" data-kode="' + e(b.kode) + '"><td><b class="angka">' + e(b.kode) + '</b> ' + e(b.nama) + '</td><td class="uang">' + (b.debit ? X.rp(b.debit) : '<span class="redup">—</span>') + '</td><td class="uang">' + (b.kredit ? X.rp(b.kredit) : '<span class="redup">—</span>') + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td>Jumlah</td><td class="uang">' + X.rp(d.total_debit) + '</td><td class="uang">' + X.rp(d.total_kredit) + '</td></tr></tfoot></table></div>' +
          '<div class="kaki-tabel"><span class="kecil redup">Per ' + e(F.tanggal(d.per, 'panjang')) + ' · ' + e(baris.length) + ' akun</span><a class="kecil" href="#/penyesuaian">Neraca Lajur ' + ik('arrow-right', 'kecil') + '</a></div></div>';
        ctx.on('change', '[data-per]', function (i) { if (i.value) X.saring(ctx, { per: i.value }); });
        ctx.on('click', '[data-segmen=mode] button', function (b) { X.saring(ctx, { mode: b.dataset.v }); });
        ctx.on('change', '[data-nol]', function (c) { X.saring(ctx, { nol: c.checked ? '1' : '' }); });
        ctx.on('click', 'tr[data-kode]', function (tr) { R.ke('buku-besar' + X.qs({ kode: tr.dataset.kode, sampai: d.per })); });
        ctx.aksi({
          cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_neraca_saldo', d.per + '|' + d.mode); }).catch(function () { }); },
          ekspor: function (b) {
            Ekspor.menu(b, { excel: function () { return Ekspor.excel('Neraca Saldo ' + d.per, [{ nama: 'Neraca Saldo', judul: ['Neraca Saldo', 'Per ' + F.tanggal(d.per, 'panjang')], kolom: [{ l: 'Kode', lebar: 8 }, { l: 'Nama akun', lebar: 34 }, { l: 'Debit', uang: 1 }, { l: 'Kredit', uang: 1 }],
              baris: d.baris.map(function (x) { return [x.kode, x.nama, x.debit, x.kredit]; }), total: ['', 'Jumlah', d.total_debit, d.total_kredit] }]); }, pdf: function () { return Cetak.pdf('lap_neraca_saldo', d.per + '|' + d.mode); }, pdfLabel: 'PDF' });
          }
        });
      });
    }
  });

  /* ================= Buku Pembantu ================= */
  function formKartu(o) {
    /* o: { kode, jenis (akun: piutang|persediaan), entitas?, bukti?, jenisBaris?, debit?, kredit? } */
    var piutang = o.jenis === 'piutang', pilihId = o.entitas ? o.entitas.id : '', rid = X.rid();
    var m = UI.laci({
      judul: o.jenisBaris === 'koreksi' ? 'Baris koreksi kartu' : 'Catat baris kartu', sub: 'Akun ' + o.kode + (piutang ? ' · kartu piutang per peminjam' : ' · kartu persediaan per barang') + '. Angka lama tidak diubah.', ikon: '<span class="ikon-kotak">' + ik('notebook-pen') + '</span>',
      isi: '<form class="form" novalidate>' +
        '<div class="fld" data-k="pembantu_id"><label>' + (piutang ? 'Peminjam' : 'Barang') + ' <span class="wajib">*</span></label>' + (o.entitas ? '<div class="inp" style="display:flex;align-items:center">' + e(o.entitas.nama) + '</div>' : piutang ? '<div data-pilih></div>' : '<select class="inp" name="pembantu_id" data-barang><option value="">Memuat…</option></select>') + '<span class="galat"></span></div>' +
        X.fld('jenis', 'Jenis baris', X.sel('jenis', [['koreksi', 'Koreksi'], ['manual', 'Pencatatan kartu'], ['saldo_awal', 'Saldo awal kartu']], o.jenisBaris || 'manual'), { l: 'l2' }) +
        X.fld('tanggal', 'Tanggal', X.inp('tanggal', o.tanggal || X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) +
        '<div class="fld l2"><label>Sisi</label>' + X.segmen('sisi', [['debit', 'Debit (menambah)'], ['kredit', 'Kredit (mengurangi)']], o.kredit ? 'kredit' : 'debit') + '</div>' +
        X.fld('jumlah', 'Jumlah', X.uangInp('jumlah', o.debit || o.kredit || ''), { l: 'l2', wajib: true }) +
        X.fld('bukti', 'Nomor bukti terkait (opsional)', X.inp('bukti', o.bukti || '', { ph: 'Contoh: BKM-005', attr: ' maxlength="40"' }), { bantu: 'Menghubungkan baris ini dengan bukti jurnal untuk penelusuran rekonsiliasi.' }) +
        X.fld('keterangan', 'Keterangan', X.inp('keterangan', o.keterangan || '', { attr: ' maxlength="240"', ph: 'Contoh: Koreksi lebih catat angsuran BKM-005' }), { wajib: true }) + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan baris</button>'
    });
    var f = m.el.querySelector('form');
    if (!o.entitas && piutang) X.pemilihAnggota(m.el.querySelector('[data-pilih]'), { aktif: false, saatPilih: function (a) { pilihId = a.id; } });
<<<<<<< HEAD
    if (!o.entitas && !piutang) Q('barang.list', { ringkas: true }).then(function (bs) { m.el.querySelector('[data-barang]').innerHTML = '<option value="">Pilih barang…</option>' + bs.map(function (b) { return '<option value="' + e(b.id) + '">' + e(b.nama + (b.satuan ? ' (' + b.satuan + ')' : '')) + '</option>'; }).join(''); }).catch(UI.galat);
=======
    if (!o.entitas && !piutang) Q('barang.list', {}).then(function (bs) { m.el.querySelector('[data-barang]').innerHTML = '<option value="">Pilih barang…</option>' + bs.map(function (b) { return '<option value="' + e(b.id) + '">' + e(b.nama + (b.satuan ? ' (' + b.satuan + ')' : '')) + '</option>'; }).join(''); }).catch(UI.galat);
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    return new Promise(function (selesai) {
      m.aksi({
        simpan: function (btn) {
          var v = X.baca(f), id = o.entitas ? pilihId : (piutang ? pilihId : v.pembantu_id), err = {};
          if (!id) err.pembantu_id = 'Pilih ' + (piutang ? 'peminjam' : 'barang') + '.'; if (!F.bulat(v.jumlah)) err.jumlah = 'Isi jumlah.'; if (!v.keterangan.trim()) err.keterangan = 'Keterangan wajib diisi.';
          if (Object.keys(err).length) return UI.tandaiGalat(f, err);
          var p = { kode: o.kode, pembantu_id: id, jenis: v.jenis, tanggal: v.tanggal, keterangan: v.keterangan, bukti: v.bukti.trim(), request_id: rid };
          p[v.sisi === 'kredit' ? 'kredit' : 'debit'] = F.bulat(v.jumlah);
          UI.kerja(btn, function () { return T('bp.simpan', p); }, { form: f }).then(function () { m.tutup(); UI.toast('Baris kartu tersimpan.', 'ok'); R.muatUlang(); selesai(true); }).catch(function () { });
        }
      });
    });
  }
  function formBarang() {
    var m = UI.modal({ judul: 'Barang baru', isi: '<form class="form" novalidate>' + X.fld('nama', 'Nama barang', X.inp('nama', '', { attr: ' maxlength="80"', ph: 'Contoh: Beras 5 kg' }), { wajib: true }) + X.fld('satuan', 'Satuan', X.inp('satuan', 'unit', { attr: ' maxlength="20"' })) + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Simpan</button>' });
    var f = m.el.querySelector('form');
    m.aksi({ ok: function (b) { var v = X.baca(f); UI.kerja(b, function () { return T('barang.simpan', v); }, { form: f }).then(function (r) { m.tutup(); UI.toast('Barang ' + r.nama + ' (' + r.kode + ') tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
  }
  W.FormBarang = formBarang;
  function detailKartu(kode, id) {
    var m = UI.laci({ judul: 'Kartu', isi: '<div class="tengah" style="padding:60px"><span class="cincin-muat"></span></div>', kaki: false, lebar: true });
    function gambar() {
      Q('bp.kartu', { kode: kode, id: id }, { paksa: true }).then(function (k) {
        if (m.tertutup) return;
        m.el.querySelector('.ov-kepala h2').textContent = k.entitas.nama;
        var manual = !k.akun.sistem;
        m.isi.innerHTML = '<div class="baris bungkus" style="gap:8px;margin-bottom:12px"><span class="badge gelap">' + e(k.akun.kode) + '</span><span class="badge utama">' + e(k.akun.label) + '</span><span class="badge">' + e(k.entitas.sub || '') + '</span></div>' +
          '<div class="grid g2" style="gap:10px;margin-bottom:14px"><div class="kartu pad stat"><span class="lbl-stat">Saldo kartu</span><div class="nilai">' + e(F.rupiah(k.saldo)) + '</div><div class="sub">per ' + e(F.tanggal(k.per)) + '</div></div>' +
          '<div class="kartu pad stat"><span class="lbl-stat">Sebelum koreksi</span><div class="nilai">' + e(F.rupiah(k.saldo_sebelum_koreksi)) + '</div><div class="sub">' + (k.saldo === k.saldo_sebelum_koreksi ? 'tidak ada koreksi' : 'koreksi ' + e(F.rupiah(k.saldo - k.saldo_sebelum_koreksi))) + '</div></div></div>' +
          (k.baris.length ? '<div class="tabel-wadah" style="border:1px solid var(--border-color);border-radius:var(--radius-sm)"><table class="tabel"><thead><tr><th>Tanggal</th><th>Keterangan</th><th class="uang">Debit</th><th class="uang">Kredit</th><th class="uang">Saldo</th></tr></thead><tbody>' +
            k.baris.map(function (b) {
              return '<tr' + (b.bukti_id ? ' class="klik" data-bukti="' + e(b.bukti_id) + '"' : '') + '><td>' + X.tgl(b.tanggal) + '</td><td><span class="kecil" style="display:block">' + e(b.keterangan) + '</span>' +
                (b.no_bukti ? '<small class="angka redup">' + e(b.no_bukti) + '</small> ' : '') + (b.sumber === 'manual' ? '<span class="badge ' + (b.jenis === 'koreksi' ? 'peringatan' : '') + '">' + e(b.jenis_label) + '</span>' : '') + '</td>' +
                '<td class="uang">' + (b.debit ? X.rp(b.debit) : '') + '</td><td class="uang">' + (b.kredit ? X.rp(b.kredit) : '') + '</td><td class="uang">' + X.rp(b.saldo) + '</td></tr>';
            }).join('') + '</tbody></table></div>' : UI.kosong('Kartu masih kosong', '', '', 'notebook-pen')) +
          '<div class="bilah-aksi" style="justify-content:flex-start">' + (manual ? '<button class="btn" data-a="koreksi">' + ik('git-branch') + 'Tambah koreksi</button><button class="btn" data-a="catat">' + ik('plus') + 'Catat baris kartu</button>' : '') +
          (k.akun.sistem ? '<button class="btn" data-a="cetakSimp">' + ik('printer') + 'Cetak kartu simpanan</button>' : '') + '</div>' +
          (k.akun.sistem ? '<p class="mini redup">Kartu simpanan dibentuk otomatis dari transaksi menu Simpanan.</p>' : '<p class="mini redup">Baris dari jurnal berincian terisi otomatis. Baris manual dipakai untuk saldo awal kartu, pencatatan dari kartu kertas, dan koreksi.</p>');
        m.k = k;
      }).catch(function (er) { m.isi.innerHTML = UI.kosong('Kartu tidak dapat dibuka', er.message, '', 'circle-x'); });
    }
    gambar();
    m.el.addEventListener('click', function (ev) { var tr = ev.target.closest('tr[data-bukti]'); if (tr) { m.tutup(); setTimeout(function () { W.DetailBukti(tr.dataset.bukti); }, 220); } });
    m.aksi({
      koreksi: function () { var k = m.k; m.tutup(); formKartu({ kode: kode, jenis: k.akun.jenis, entitas: k.entitas, jenisBaris: 'koreksi' }); },
      catat: function () { var k = m.k; m.tutup(); formKartu({ kode: kode, jenis: k.akun.jenis, entitas: k.entitas }); },
      cetakSimp: function (b) { UI.kerja(b, function () { return Cetak.cetak('kartu', id); }).catch(function () { }); }
    });
  }
  W.DetailKartu = detailKartu;
  R.daftar('buku-pembantu', {
    judul: 'Buku Pembantu', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['bp.daftar', { kode: q.kode || '', q: q.q || '' }]]; },
    render: function (ctx) {
      var q = ctx.q;
      if (q.id && q.kode) { var idK = q.id, kodeK = q.kode; history.replaceState(null, '', '#/buku-pembantu' + X.qs(Object.assign({}, q, { id: '' }))); ctx.nanti(function () { detailKartu(kodeK, idK); }); }
      return Q('bp.daftar', { kode: q.kode || '', q: q.q || '' }).then(function (d) {
        if (ctx.basi()) return;
        if (!d.akun.length) { ctx.el.innerHTML = X.kepala('Buku Pembantu', '') + UI.kosong('Belum ada akun berbuku pembantu', 'Tandai akun di Pengaturan → Akun.', '', 'notebook-pen'); return; }
        var a = d.aktif, manual = !a.sistem;
        ctx.el.innerHTML = X.kepala('Buku Pembantu', 'Kartu per anggota, per peminjam, dan per barang — dicocokkan dengan buku besar.',
          (a.jenis === 'persediaan' ? '<button class="btn" data-a="barang">' + ik('package', 'kecil') + 'Barang baru</button>' : '') + (manual ? '<button class="btn" data-a="catat">' + ik('plus', 'kecil') + 'Catat baris kartu</button>' : '') + '<a class="btn" href="#/rekonsiliasi?kode=' + e(a.kode) + '">' + ik('git-compare-arrows', 'kecil') + 'Rekonsiliasi</a>',
          '<a href="#/jurnal">Jurnal & Buku</a>' + ik('chevron-right', 'kecil') + '<span>Buku Pembantu</span>') +
          '<div class="tab-garis">' + d.akun.map(function (x) { return '<a href="#/buku-pembantu?kode=' + e(x.kode) + '" class="' + (x.kode === a.kode ? 'aktif' : '') + '">' + e(x.label.replace(/^Kartu /, '')) + '</a>'; }).join('') + '</div>' +
          '<div class="grid g3 kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Saldo buku besar ' + a.kode, e(F.rupiah(d.saldo_bb)), 'book-open', a.nama) + stat('Jumlah ' + e(d.kartu.length) + ' kartu', e(F.rupiah(d.total)), 'notebook-pen', 'per ' + F.tanggal(d.per)) +
          stat('Kecocokan', chipSelisih(d.selisih), 'git-compare-arrows', manual && d.belum_dirinci.n ? e(d.belum_dirinci.n) + ' baris jurnal belum dirinci (' + e(F.rupiah(d.belum_dirinci.jumlah)) + ')' : 'buku besar vs kartu', d.selisih ? 'bahaya' : 'sukses') + '</div>' +
          (d.selisih ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('triangle-alert') + '<div class="tumbuh">Jumlah kartu berbeda ' + e(F.rupiah(d.selisih)) + ' dari buku besar. Telusuri penyebabnya di Rekonsiliasi.</div><a class="btn kecil" href="#/rekonsiliasi?kode=' + e(a.kode) + '">Telusuri</a></div>' : '') +
          '<div class="kartu masuk-3"><div class="saring">' + X.cari(a.jenis === 'persediaan' ? 'Cari barang…' : 'Cari nama atau nomor anggota…', q.q || '') + '</div>' +
          (d.kartu.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>' + (a.jenis === 'persediaan' ? 'Barang' : 'Anggota') + '</th><th>Baris</th><th class="uang">Saldo kartu</th></tr></thead><tbody>' +
            d.kartu.map(function (k) { return '<tr class="klik" data-id="' + e(k.id) + '"><td class="utama-m" data-l="Nama"><b class="kecil" style="display:block">' + e(k.nama) + '</b><small class="redup angka">' + e(k.sub || '') + '</small></td><td data-l="Baris"><span class="kecil">' + e(k.n) + '</span>' + (k.manual ? ' <span class="badge">' + e(k.manual) + ' manual</span>' : '') + (k.saldo !== k.saldo_sebelum ? ' <span class="badge peringatan">dikoreksi</span>' : '') + '</td><td class="uang" data-l="Saldo"><b>' + X.rp(k.saldo) + '</b></td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="2">Jumlah kartu</td><td class="uang">' + X.rp(d.total) + '</td></tr></tfoot></table></div>'
            : UI.kosong('Belum ada kartu', manual ? 'Kartu terisi saat jurnal ke akun ' + a.kode + ' diberi rincian ' + (a.jenis === 'piutang' ? 'peminjam' : 'barang') + ', atau lewat Catat baris kartu.' : 'Kartu terisi dari transaksi Simpanan.', '', 'notebook-pen')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(a.label) + ' · klik kartu untuk melihat rincian</span></div></div>';
        X.pasangSaring(ctx);
        ctx.on('click', 'tr[data-id]', function (tr) { detailKartu(a.kode, tr.dataset.id); });
        ctx.aksi({ catat: function () { formKartu({ kode: a.kode, jenis: a.jenis }); }, barang: formBarang });
      });
    }
  });

  /* ================= Rekonsiliasi (FR-8.4, 8.5) ================= */
  function cekKonsistensi() {
    var m = UI.modal({ judul: 'Cek Konsistensi', lebar: true, isi: '<div class="tengah" style="padding:50px"><span class="cincin-muat"></span></div>', kaki: '<button class="btn" data-tutup>Tutup</button><button class="btn primer" data-a="bangun">' + ik('refresh-cw') + 'Bangun Ulang Saldo</button>' });
    function isi() {
      Q('sistem.cekKonsistensi', {}, { paksa: true }).then(function (c) {
        var baris = function (ok, judul, sub) { return '<div class="peringatan-item" style="cursor:default"><span class="ik-p" style="color:var(--' + (ok ? 'success' : 'danger') + ')">' + ik(ok ? 'circle-check' : 'triangle-alert') + '</span><span class="tumbuh"><b class="kecil">' + e(judul) + '</b><span class="mini redup" style="display:block">' + e(sub) + '</span></span></div>'; };
        m.el.querySelector('.ov-isi').innerHTML = '<div class="banner ' + (c.ok ? 'sukses' : 'peringatan') + '" style="margin-bottom:14px">' + ik(c.ok ? 'shield-check' : 'triangle-alert') + '<div class="tumbuh">' + (c.ok ? 'Ringkasan saldo konsisten dengan jurnal.' : 'Ada ringkasan yang berbeda dari jurnal. Jalankan Bangun Ulang Saldo.') + '</div></div>' +
          baris(c.seimbang, 'Jurnal seimbang', 'Total Debit ' + F.rupiah(c.total_debit) + ' · Total Kredit ' + F.rupiah(c.total_kredit)) +
          baris(!c.n_saldo_akun, 'Ringkasan saldo akun (SaldoAkun)', c.n_saldo_akun ? c.n_saldo_akun + ' baris berbeda, contoh ' + c.saldo_akun.slice(0, 3).map(function (x) { return x.kode + ' ' + x.periode; }).join(', ') : 'Semua cocok dengan jurnal') +
          baris(!c.n_saldo_anggota, 'Ringkasan saldo anggota (SaldoAnggota)', c.n_saldo_anggota ? c.n_saldo_anggota + ' nilai berbeda, contoh ' + c.saldo_anggota.slice(0, 3).map(function (x) { return x.nama + ' (' + x.jenis + ')'; }).join(', ') : 'Semua cocok dengan transaksi simpanan') +
          c.pembantu.map(function (p) { return baris(!p.selisih, 'Kartu ' + p.nama, p.selisih ? 'Selisih ' + F.rupiah(p.selisih) + ' — telusuri di Rekonsiliasi' : 'Buku besar ' + F.rupiah(p.saldo_bb) + ' = jumlah kartu'); }).join('') +
          '<p class="mini redup" style="margin-top:10px">Bangun Ulang Saldo menghitung ulang ringkasan dari jurnal; tidak mengubah jurnal maupun kartu manual.</p>';
      }).catch(function (er) { m.el.querySelector('.ov-isi').innerHTML = UI.kosong('Gagal memeriksa', er.message, '', 'circle-x'); });
    }
    isi();
    m.aksi({ bangun: function (b) { UI.kerja(b, function () { return T('sistem.bangunUlangSaldo', {}); }).then(function (r) { UI.toast('Selesai: ' + r.akun + ' saldo akun & ' + r.anggota + ' anggota dihitung ulang.', 'ok'); isi(); R.segarkanDiam(); }).catch(function () { }); } });
  }
  W.CekKonsistensi = cekKonsistensi;
  R.daftar('rekonsiliasi', {
    judul: 'Rekonsiliasi', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['rekon.data', { kode: q.kode || '', per: q.per || '' }]]; },
    render: function (ctx) {
      var q = ctx.q;
      return Q('rekon.data', { kode: q.kode || '', per: q.per || '' }).then(function (d) {
        if (ctx.basi()) return;
        if (!d.akun.length) { ctx.el.innerHTML = X.kepala('Rekonsiliasi', '') + UI.kosong('Belum ada akun berbuku pembantu', '', '', 'git-compare-arrows'); return; }
        var a = d.aktif, manual = !a.sistem;
        ctx.el.innerHTML = X.kepala('Rekonsiliasi', 'Cocokkan saldo buku besar dengan jumlah kartu buku pembantu, telusuri selisih, lalu koreksi tanpa menimpa angka lama.',
          '<button class="btn" data-a="cek">' + ik('shield-check', 'kecil') + 'Cek konsistensi</button><button class="btn primer" data-a="simpanRekon">' + ik('save', 'kecil') + 'Simpan hasil</button>',
          '<a href="#/jurnal">Jurnal & Buku</a>' + ik('chevron-right', 'kecil') + '<span>Rekonsiliasi</span>') +
          '<div class="grid g-rekon kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + d.akun.map(function (x) {
            return '<a class="kartu pad rekon-akun' + (x.kode === a.kode ? ' aktif' : '') + '" href="#/rekonsiliasi' + X.qs({ kode: x.kode, per: q.per || '' }) + '"><span class="mini redup">' + e(x.kode) + ' · ' + e(x.nama) + '</span><b class="kecil">' + e(F.rupiah(x.saldo_bb)) + '</b>' + chipSelisih(x.selisih) + (x.selisih_sebelum && !x.selisih ? '<span class="mini redup">sudah dikoreksi</span>' : '') + '</a>';
          }).join('') + '</div>' +
          '<div class="kartu masuk-3" style="margin-bottom:var(--celah)"><div class="kartu-kepala pad" style="padding-bottom:0"><div class="judul-k"><h2>' + e(a.label) + ' · ' + e(a.kode) + '</h2><p>Per ' + e(F.tanggal(d.per, 'panjang')) + '</p></div><input class="inp" type="date" data-per value="' + e(d.per) + '" aria-label="Per tanggal" style="width:auto"></div>' +
          '<div class="tabel-wadah"><table class="tabel tabel-lebar"><thead><tr><th>Akun buku besar</th><th class="uang">Saldo buku besar</th><th class="uang">Kartu sebelum koreksi</th><th class="uang">Selisih sebelum</th><th class="uang">Kartu sesudah koreksi</th><th class="uang">Selisih sesudah</th></tr></thead><tbody>' +
          '<tr><td><b>' + e(a.nama) + '</b></td><td class="uang">' + X.rp(d.saldo_bb) + '</td><td class="uang">' + X.rp(d.total_sebelum) + '</td><td class="uang ' + (d.selisih_sebelum ? 'nilai-keluar' : '') + '">' + X.rp(d.selisih_sebelum) + '</td><td class="uang">' + X.rp(d.total) + '</td><td class="uang"><b class="' + (d.selisih ? 'nilai-keluar' : 'nilai-masuk') + '">' + X.rp(d.selisih) + '</b></td></tr></tbody></table></div></div>' +
          '<div class="grid g-2-1 masuk-3">' +
          '<section class="kartu"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Penelusuran selisih</h2><p>Bukti yang angka jurnalnya berbeda dari catatan kartu</p></div></div>' +
          (d.penelusuran.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Bukti</th><th class="uang">Jurnal</th><th class="uang">Kartu</th><th class="uang">Selisih</th><th></th></tr></thead><tbody>' +
            d.penelusuran.map(function (x, i) {
              return '<tr><td class="utama-m" data-l="Bukti" style="max-width:260px"><b class="kecil angka" style="display:block">' + e(x.no_bukti || '—') + ' <span class="redup">· ' + e(F.tanggal(x.tanggal)) + '</span></b><small class="redup potong" style="display:block;max-width:250px" title="' + e(x.uraian || '') + '">' + e(x.uraian || '') + '</small></td><td class="uang" data-l="Jurnal">' + X.rp(x.gl) + '</td><td class="uang" data-l="Kartu">' + X.rp(x.kartu) + '</td><td class="uang" data-l="Selisih"><b class="nilai-keluar">' + X.rp(x.selisih) + '</b></td>' +
                '<td class="aksi-m" style="width:1%;white-space:nowrap"><div class="baris" style="gap:6px;justify-content:flex-end">' + (x.bukti_id ? '<button class="btn ikon kecil hantu" data-a="lihat" data-id="' + e(x.bukti_id) + '" title="Lihat bukti" aria-label="Lihat bukti ' + e(x.no_bukti) + '">' + ik('eye', 'kecil') + '</button>' : '') + (manual ? '<button class="btn ikon kecil" data-a="koreksiDari" data-i="' + i + '" title="Buat baris koreksi" aria-label="Koreksi selisih ' + e(x.no_bukti) + '">' + ik('git-branch', 'kecil') + '</button>' : '') + '</div></td></tr>';
            }).join('') + '</tbody></table></div>'
            : '<div class="pad">' + UI.kosong(d.selisih ? 'Selisih tanpa rujukan bukti' : 'Tidak ada selisih', d.selisih ? 'Periksa baris kartu manual tanpa nomor bukti atau baris koreksi.' : 'Seluruh jurnal tercatat di kartu.', '', d.selisih ? 'file-search' : 'circle-check') + '</div>') +
          (manual ? '<div class="kaki-tabel"><span class="mini redup">Koreksi menambah baris baru di kartu — angka lama tetap tampil (LKP Form 7).</span><button class="btn kecil" data-a="koreksiBaru">' + ik('plus', 'kecil') + 'Baris koreksi</button></div>' : '<div class="kaki-tabel"><span class="mini redup">Kartu simpanan dikoreksi lewat menu Simpanan (koreksi transaksi) atau Saldo Awal.</span></div>') + '</section>' +
          '<section class="kartu"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Kartu</h2><p>' + e(d.kartu.length) + ' kartu bersaldo</p></div></div><div class="tabel-wadah" style="max-height:420px"><table class="tabel"><tbody>' +
          d.kartu.map(function (k) { return '<tr class="klik" data-kartu="' + e(k.id) + '"><td><span class="kecil" style="display:block">' + e(k.nama) + '</span>' + (k.saldo !== k.saldo_sebelum ? '<small class="redup">sebelum koreksi ' + e(F.rupiah(k.saldo_sebelum)) + '</small>' : '') + '</td><td class="uang">' + X.rp(k.saldo) + '</td></tr>'; }).join('') + '</tbody></table></div></section></div>' +
          (d.koreksi.length ? '<section class="kartu masuk-3" style="margin-top:var(--celah)"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Baris koreksi</h2></div></div><div class="tabel-wadah"><table class="tabel responsif"><tbody>' +
            d.koreksi.map(function (k) { return '<tr><td data-l="Tanggal">' + X.tgl(k.tanggal) + '</td><td class="utama-m" data-l="Kartu"><b class="kecil">' + e(k.kartu) + '</b><small class="redup" style="display:block">' + e(k.keterangan) + '</small></td><td class="uang" data-l="Nilai">' + X.rp(k.nilai) + '</td></tr>'; }).join('') + '</tbody></table></div></section>' : '') +
          (d.riwayat.length ? '<section class="kartu masuk-3" style="margin-top:var(--celah)"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Riwayat rekonsiliasi</h2></div></div><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Per tanggal</th><th class="uang">Buku besar</th><th class="uang">Kartu</th><th class="uang">Selisih</th><th>Status</th><th>Catatan</th></tr></thead><tbody>' +
            d.riwayat.map(function (r) { return '<tr><td data-l="Per tanggal">' + X.tgl(r.tanggal) + '</td><td class="uang" data-l="Buku besar">' + X.rp(r.saldo_bb) + '</td><td class="uang" data-l="Kartu">' + X.rp(r.saldo_bp) + '</td><td class="uang" data-l="Selisih">' + X.rp(r.selisih) + '</td><td data-l="Status">' + X.status(r.status === 'selisih' ? 'nonaktif' : 'aktif', r.status === 'selisih' ? 'Selisih' : r.status === 'terkoreksi' ? 'Terkoreksi' : 'Cocok') + '</td><td class="utama-m" data-l="Catatan"><small class="redup">' + e(r.catatan || '') + ' · ' + e(String(r.pada || '').slice(0, 16)) + '</small></td></tr>'; }).join('') + '</tbody></table></div></section>' : '');
        ctx.on('change', '[data-per]', function (i) { if (i.value) X.saring(ctx, { per: i.value }); });
        ctx.on('click', 'tr[data-kartu]', function (tr) { detailKartu(a.kode, tr.dataset.kartu); });
        ctx.aksi({
          lihat: function (b) { W.DetailBukti(b.dataset.id); },
          koreksiDari: function (b) { var x = d.penelusuran[+b.dataset.i]; formKartu({ kode: a.kode, jenis: a.jenis, jenisBaris: 'koreksi', bukti: x.no_bukti && x.no_bukti.indexOf(' ') < 0 ? x.no_bukti : '', tanggal: d.per, debit: x.selisih > 0 ? x.selisih : '', kredit: x.selisih < 0 ? -x.selisih : '', keterangan: 'Koreksi selisih ' + (x.no_bukti || '') }); },
          koreksiBaru: function () { formKartu({ kode: a.kode, jenis: a.jenis, jenisBaris: 'koreksi', tanggal: d.per }); },
          cek: cekKonsistensi,
          simpanRekon: function (b) {
            UI.konfirmasi({ judul: 'Simpan hasil rekonsiliasi?', pesan: a.nama + ' per ' + F.tanggal(d.per, 'panjang') + ': selisih ' + F.rupiah(d.selisih) + '. Hasil disimpan sebagai riwayat.', alasan: 'Catatan (opsional, min. 5 huruf)', contoh: 'Contoh: kartu Pak Yanto dikoreksi', ok: 'Simpan' })
              .then(function (cat) { if (cat) UI.kerja(b, function () { return T('rekon.simpan', { kode: a.kode, per: d.per, catatan: cat }); }).then(function (r) { UI.toast('Rekonsiliasi tersimpan: ' + (r.status === 'selisih' ? 'masih selisih ' + F.rupiah(r.selisih) : r.status) + '.', r.status === 'selisih' ? 'warn' : 'ok'); R.muatUlang(); }).catch(function () { }); });
          }
        });
      });
    }
  });
})(window, document);
