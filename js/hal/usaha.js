/* =====================================================================
 * SIM KDKMP — Unit Usaha: Simpan Pinjam & Gerai/Kasir (PRD 5.13, FR-13.x)
 * Pinjaman: pencairan (jadwal langsung tampil, bisa disunting), angsuran,
 * jatuh tempo & tunggakan, tanda terima & kwitansi. Gerai: kasir (cari /
 * pindai kode, keranjang, tunai/transfer, kembalian, struk), penjualan,
 * barang & stok (HPP rata-rata, stok opname, kartu stok), pembelian stok.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var KOLEK = { lancar: ['sukses', 'Lancar'], jatuh_tempo: ['peringatan', 'Jatuh tempo'], menunggak: ['bahaya', 'Menunggak'], lunas: ['utama', 'Lunas'], batal: ['', 'Dibatalkan'] };
  var STJ = { lunas: ['sukses', 'Lunas'], tunggak: ['bahaya', 'Lewat tempo'], jatuh_tempo: ['peringatan', 'Hari ini'], belum: ['', 'Belum'], batal: ['', '—'] };
  var METODE = [['flat', 'Flat'], ['menurun', 'Menurun'], ['manual', 'Manual']];
  var KONDISI = { aman: ['sukses', 'Aman'], menipis: ['peringatan', 'Menipis'], habis: ['bahaya', 'Habis'], minus: ['bahaya', 'Minus'] };
  function stat(label, nilai, ikon, sub) { return '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">' + e(label) + '</span><span class="ikon-kotak">' + ik(ikon) + '</span></div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }
  function badge(peta, k) { var m = peta[k] || ['', k]; return '<span class="badge ' + m[0] + '">' + e(m[1]) + '</span>'; }
  function cekLengkap(c) { return '<label class="cek"><input type="checkbox" name="persetujuan_lengkap"' + (c === false ? '' : ' checked') + '><span>Bukti sudah ditandatangani lengkap</span></label>'; }
  function desimal(v) { return Number(String(v == null ? '' : v).replace(',', '.')) || 0; }
  function angkaTampil(v) { return String(Math.round(Number(v) * 100) / 100).replace('.', ','); }

  /* ======================= SIMPAN PINJAM ======================= */
  function tabelJadwal(rows, sunting) {
    var tP = 0, tJ = 0;
    return '<div class="tabel-wadah"><table class="tabel responsif kecil-tabel" data-jadwal><thead><tr><th>Ke</th><th>Jatuh tempo</th><th class="uang">Pokok</th><th class="uang">Jasa</th><th class="uang">Angsuran</th></tr></thead><tbody>' +
      rows.map(function (r, i) {
        tP += r.pokok; tJ += r.jasa;
        return '<tr data-i="' + i + '"><td data-l="Ke" class="angka">' + r.ke + '</td>' + (sunting
          ? '<td data-l="Jatuh tempo"><input class="inp" type="date" data-k="tanggal" value="' + e(r.tanggal) + '"></td><td data-l="Pokok"><input class="inp uang-inp" inputmode="numeric" data-k="pokok" value="' + F.ribuan(r.pokok) + '"></td><td data-l="Jasa"><input class="inp uang-inp" inputmode="numeric" data-k="jasa" value="' + F.ribuan(r.jasa) + '"></td>'
          : '<td data-l="Jatuh tempo">' + X.tgl(r.tanggal) + '</td><td class="uang" data-l="Pokok">' + X.rp(r.pokok) + '</td><td class="uang" data-l="Jasa">' + X.rp(r.jasa) + '</td>') +
          '<td class="uang" data-l="Angsuran" data-sub>' + X.rp(r.pokok + r.jasa) + '</td></tr>';
      }).join('') + '</tbody><tfoot><tr><td colspan="2">Jumlah</td><td class="uang" data-tp>' + X.rp(tP) + '</td><td class="uang" data-tj>' + X.rp(tJ) + '</td><td class="uang" data-tt>' + X.rp(tP + tJ) + '</td></tr></tfoot></table></div>';
  }
  function bacaJadwal(wadah) { return MR.qsa('[data-jadwal] tbody tr', wadah).map(function (tr, i) { return { ke: i + 1, tanggal: tr.querySelector('[data-k=tanggal]').value, pokok: F.bulat(tr.querySelector('[data-k=pokok]').value), jasa: F.bulat(tr.querySelector('[data-k=jasa]').value) }; }); }
  function jumlahJadwal(wadah) {
    var rows = bacaJadwal(wadah), tP = 0, tJ = 0;
    MR.qsa('[data-jadwal] tbody tr', wadah).forEach(function (tr, i) { var r = rows[i]; tP += r.pokok; tJ += r.jasa; tr.querySelector('[data-sub]').innerHTML = X.rp(r.pokok + r.jasa); });
    wadah.querySelector('[data-tp]').innerHTML = X.rp(tP); wadah.querySelector('[data-tj]').innerHTML = X.rp(tJ); wadah.querySelector('[data-tt]').innerHTML = X.rp(tP + tJ);
    return { pokok: tP, jasa: tJ };
  }

  function formPencairan(info) {
    var set = info.setelan || { jasa_metode: 'flat', jasa_tarif: 0, tenor_maks: 36, plafon: 0 }, rid = X.rid(), pil = null, sunting = false, jadwal = [];
    var m = UI.laci({
      judul: 'Pencairan Pinjaman', lebar: true, ikon: '<span class="ikon-kotak">' + ik('hand-coins') + '</span>',
      sub: 'Uang keluar dari Kas/Bank sebagai Bukti Kas Keluar (Debit 1130 Piutang Pinjaman, berincian peminjam). Tanda terima & jadwal siap dicetak.',
      isi: '<form class="form" novalidate>' +
        '<div class="fld" data-k="anggota_id"><label>Peminjam (anggota aktif) <span class="wajib">*</span></label><div data-pilih></div><span class="galat"></span><span class="bantu" data-info-peminjam></span></div>' +
        X.fld('tanggal', 'Tanggal pencairan', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) + X.fld('jumlah', 'Jumlah pinjaman', X.uangInp('jumlah', ''), { l: 'l2', wajib: true }) +
        X.fld('tenor', 'Jangka waktu (bulan)', X.inp('tenor', 10, { type: 'number', attr: ' min="1" max="' + (set.tenor_maks || 36) + '"' }), { l: 'l2', wajib: true, bantu: 'Maksimal ' + (set.tenor_maks || 36) + ' bulan.' }) +
        '<div class="fld l2" data-k="tarif_jasa"><label>Jasa per bulan</label><div class="baris" style="gap:8px">' + X.segmenNilai('metode_jasa', METODE, set.jasa_metode) +
        '<div class="grup-inp" style="max-width:110px"><input class="inp" name="tarif_jasa" inputmode="decimal" value="' + angkaTampil(set.jasa_tarif) + '" aria-label="Tarif jasa per bulan"><span class="akhiran">%</span></div></div><span class="galat"></span></div>' +
        '<div class="fld" data-k="sumber_dana"><label>Sumber dana</label>' + X.segmenNilai('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank'], ['tercatat', 'Sudah tercatat di Kas/Jurnal'], ['saldo_awal', 'Sebelum pembukuan']], 'kas').replace('class="segmen"', 'class="segmen bungkus"') + '<span class="bantu" data-bantu-sumber></span><span class="galat"></span></div>' +
        X.fld('keterangan', 'Keperluan / keterangan', X.inp('keterangan', '', { attr: ' maxlength="240"', ph: 'Contoh: modal usaha warung' })) +
        '<div data-peringatan></div>' +
        '<div class="fld" data-k="jadwal"><div class="baris antara" style="margin-bottom:6px"><label style="margin:0">Jadwal angsuran</label><label class="cek"><input type="checkbox" data-sunting><span class="kecil">Sunting nominal / tanggal</span></label></div><div data-wadah-jadwal></div><span class="galat"></span></div>' +
        '<div class="fld">' + cekLengkap() + '</div></form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Cairkan pinjaman</button>'
    });
    var f = m.el.querySelector('form'), wj = m.el.querySelector('[data-wadah-jadwal]');
    pil = X.pemilihAnggota(m.el.querySelector('[data-pilih]'), { saatPilih: function (a) { m.el.querySelector('[data-info-peminjam]').textContent = a.no_anggota + (a.status ? ' · ' + a.status : ''); } });
    function nilai() { var v = X.baca(f); v.tenor = Math.round(Number(v.tenor) || 0); v.tarif = desimal(v.tarif_jasa); return v; }
    function peringatan(v) {
      var pr = [], dana = info.dana_dipinjamkan;
      if (set.plafon && v.jumlah > set.plafon) pr.push(['bahaya', 'Melebihi plafon pinjaman ' + F.rupiah(set.plafon) + '.']);
      if ((v.sumber_dana === 'kas' || v.sumber_dana === 'bank') && dana != null && v.jumlah > dana) pr.push(['peringatan', 'Melebihi dana yang dapat dipinjamkan (' + F.rupiah(dana) + ' — lihat Likuiditas). Pencairan tetap bisa dilakukan.']);
      if (v.metode_jasa !== 'manual' && !v.tarif) pr.push(['peringatan', 'Tarif jasa 0% — tidak ada jasa pinjaman. Atur tarif bawaan di Pengaturan → Unit Usaha.']);
      m.el.querySelector('[data-peringatan]').innerHTML = pr.map(function (p) { return '<div class="banner ' + p[0] + '" style="margin-bottom:10px">' + ik('triangle-alert') + '<div class="tumbuh">' + e(p[1]) + '</div></div>'; }).join('');
      m.el.querySelector('[data-bantu-sumber]').textContent = v.sumber_dana === 'saldo_awal' ? 'Pinjaman sebelum pembukuan: isi SISA pokok per tanggal mulai pembukuan. Tidak membuat jurnal (sudah ada di neraca pembuka 1130); kartu piutang mendapat baris saldo awal.'
        : v.sumber_dana === 'tercatat' ? 'Pinjaman yang dulu dicairkan lewat Kas Keluar/Jurnal Umum (akun 1130): isi SISA pokok saat ini, sisa jangka waktu, dan tanggal mulai jadwal sisa. Tidak membuat jurnal baru; sisa pokok tidak boleh melebihi saldo kartu piutang anggota ini.' : '';
    }
    function hitung() {
      var v = nilai(); peringatan(v);
      if (!sunting) jadwal = v.jumlah > 0 && v.tenor > 0 ? F.jadwalAngsuran(v.jumlah, v.tenor, v.metode_jasa, v.tarif, v.tanggal) : [];
      wj.innerHTML = jadwal.length ? tabelJadwal(jadwal, sunting) : '<p class="kecil redup">Isi jumlah dan jangka waktu untuk melihat jadwal.</p>';
    }
    f.addEventListener('input', function (ev) { if (ev.target.closest('[data-jadwal]')) { jumlahJadwal(wj); return; } if (!sunting) hitung(); else peringatan(nilai()); });
    f.addEventListener('change', function (ev) {
      if (ev.target.matches('[data-sunting]')) { if (ev.target.checked) { sunting = true; hitung(); } else { sunting = false; hitung(); } return; }
      if (!ev.target.closest('[data-jadwal]')) hitung();
    });
    hitung();
    m.aksi({
      simpan: function (btn) {
        var v = nilai(), a = pil.nilai(), err = {};
        if (!a) err.anggota_id = 'Pilih peminjam.'; if (!(v.jumlah > 0)) err.jumlah = 'Isi jumlah pinjaman.'; if (!(v.tenor >= 1)) err.tenor = 'Isi jangka waktu.';
        if (sunting) { var t = jumlahJadwal(wj); if (t.pokok !== v.jumlah) err.jadwal = 'Jumlah pokok di jadwal (' + F.rupiah(t.pokok) + ') harus sama dengan pinjaman.'; }
        if (Object.keys(err).length) return UI.tandaiGalat(f, err);
        var p = { anggota_id: a.id, tanggal: v.tanggal, jumlah: v.jumlah, tenor: v.tenor, metode_jasa: v.metode_jasa, tarif_jasa: v.tarif, sumber_dana: v.sumber_dana, keterangan: v.keterangan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid };
        if (sunting) p.jadwal = bacaJadwal(wj);
        UI.kerja(btn, function () { return T('pinjaman.cairkan', p); }, { form: f }).then(function (r) {
          m.tutup(); (r.peringatan || []).forEach(function (t) { UI.toast(t, 'warn'); });
          UI.toast('Pinjaman ' + r.no_pinjaman + ' tercatat' + (r.no_bukti ? ' · ' + r.no_bukti : '') + '.', 'ok', r.no_bukti ? { aksi: { label: 'Tanda terima', fn: function () { Cetak.cetak('pencairan', r.id).catch(UI.galat); } } } : null);
          R.muatUlang();
        }).catch(function () { });
      }
    });
  }

  function formAngsuran(p, sesudah) {
    var b = p.berikut || { pokok: 0, jasa: 0, ke: p.n_angsuran + 1 }, rid = X.rid(), pokok = Math.min(p.sisa_pokok, b.pokok || 0);
    var m = UI.modal({
      judul: 'Terima Angsuran', ikon: '<span class="ikon-kotak">' + ik('coins') + '</span>', sub: e(p.no_pinjaman + ' · ' + p.nama),
      isi: '<dl class="daftar-def" style="margin-bottom:14px"><dt>Sisa pokok</dt><dd>' + X.rp(p.sisa_pokok) + '</dd>' + (p.berikut ? '<dt>Angsuran berikut</dt><dd>Ke-' + b.ke + ' · ' + X.tgl(b.tanggal) + ' · ' + X.rp(b.pokok + b.jasa) + '</dd>' : '') +
        (p.n_tunggak ? '<dt>Tunggakan</dt><dd class="nilai-keluar">' + e(p.n_tunggak) + ' angsuran · ' + e(F.rupiah(p.nominal_tunggak)) + '</dd>' : '') + '<dt>Jasa</dt><dd>' + e(p.metode_label) + (p.metode_jasa !== 'manual' ? ' · ' + angkaTampil(p.tarif_jasa) + '%/bulan' : '') + '</dd></dl>' +
        '<form class="form" novalidate>' + X.fld('tanggal', 'Tanggal bayar', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) +
        '<div class="fld l2" data-k="sumber_dana"><label>Diterima di</label>' + X.segmenNilai('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank']], 'kas') + '</div>' +
        X.fld('pokok', 'Angsuran pokok', X.uangInp('pokok', pokok), { l: 'l2', bantu: '<a href="#" data-a="lunasi">Lunasi sisa ' + e(F.rupiah(p.sisa_pokok)) + '</a>' }) +
        X.fld('jasa', 'Jasa pinjaman', X.uangInp('jasa', b.jasa || 0), { l: 'l2', bantu: p.metode_jasa === 'manual' ? 'Ketik jasa yang dibayar.' : 'Sesuai jadwal; boleh diubah.' }) +
        X.fld('keterangan', 'Keterangan', X.inp('keterangan', '', { attr: ' maxlength="200"' })) + '<div class="fld">' + cekLengkap() + '</div>' +
        '<div class="fld"><div class="baris antara total-baris"><span>Jumlah diterima</span><b data-total class="uang"></b></div></div></form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan angsuran</button>'
    });
    var f = m.el.querySelector('form');
    function total() { var v = X.baca(f); m.el.querySelector('[data-total]').textContent = F.rupiah((v.pokok || 0) + (v.jasa || 0)); }
    f.addEventListener('input', total); total();
    m.aksi({
      lunasi: function () { f.querySelector('[name=pokok]').value = F.ribuan(p.sisa_pokok); total(); },
      simpan: function (btn) {
        var v = X.baca(f), err = {};
        if (!(v.pokok + v.jasa > 0)) err.pokok = 'Isi angsuran pokok dan/atau jasa.'; if (v.pokok > p.sisa_pokok) err.pokok = 'Melebihi sisa pokok ' + F.rupiah(p.sisa_pokok) + '.';
        if (Object.keys(err).length) return UI.tandaiGalat(f, err);
        UI.kerja(btn, function () { return T('pinjaman.angsur', { pinjaman_id: p.id, tanggal: v.tanggal, sumber_dana: v.sumber_dana, pokok: v.pokok, jasa: v.jasa, keterangan: v.keterangan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid }); }, { form: f }).then(function (r) {
          m.tutup(); UI.toast((r.lunas ? 'Pinjaman LUNAS · ' : 'Angsuran tersimpan · ') + r.no_kwitansi + ' · ' + r.no_bukti + '.', 'ok', { aksi: { label: 'Kwitansi', fn: function () { Cetak.cetak('angsuran', r.id).catch(UI.galat); } } });
          if (sesudah) sesudah(); R.muatUlang();
        }).catch(function () { });
      }
    });
  }

  function formUbahJadwal(p) {
    var m = UI.modal({ judul: 'Sunting jadwal ' + p.no_pinjaman, lebar: true, ikon: '<span class="ikon-kotak">' + ik('calendar-clock') + '</span>', sub: 'Jumlah pokok harus tetap ' + e(F.rupiah(p.jumlah)) + '. Angsuran yang sudah dibayar tidak berubah; status dihitung ulang dari total pembayaran.',
      isi: '<div data-wj>' + tabelJadwal(p.jadwal, true) + '</div><div class="baris" style="gap:8px;margin-top:10px"><button type="button" class="btn kecil hantu" data-a="tambah">' + ik('plus', 'kecil') + 'Tambah baris</button><button type="button" class="btn kecil hantu" data-a="kurang">' + ik('minus', 'kecil') + 'Hapus baris terakhir</button></div>' +
        '<form class="form" novalidate style="margin-top:12px">' + X.fld('alasan', 'Alasan perubahan', X.inp('alasan', '', { attr: ' maxlength="160"', ph: 'Contoh: penjadwalan ulang disetujui pengurus' })) + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan jadwal</button>' });
    var wj = m.el.querySelector('[data-wj]');
    wj.addEventListener('input', function () { jumlahJadwal(wj); });
    function gambar(rows) { wj.innerHTML = tabelJadwal(rows, true); }
    m.aksi({
      tambah: function () { var rows = bacaJadwal(wj), akhir = rows[rows.length - 1]; rows.push({ ke: rows.length + 1, tanggal: akhir ? F.tambahBulanTgl(akhir.tanggal, 1) : X.hariIni(), pokok: 0, jasa: 0 }); gambar(rows); },
      kurang: function () { var rows = bacaJadwal(wj); if (rows.length > 1) { rows.pop(); gambar(rows); } },
      simpan: function (btn) {
        var rows = bacaJadwal(wj), t = jumlahJadwal(wj);
        if (t.pokok !== p.jumlah) return UI.toast('Jumlah pokok ' + F.rupiah(t.pokok) + ' harus sama dengan pinjaman ' + F.rupiah(p.jumlah) + '.', 'warn');
        UI.kerja(btn, function () { return T('pinjaman.ubahJadwal', { id: p.id, jadwal: rows, alasan: m.el.querySelector('[name=alasan]').value }); }).then(function () { m.tutup(); UI.toast('Jadwal tersimpan.', 'ok'); detailPinjaman(p.id); R.muatUlang(); }).catch(function () { });
      }
    });
  }

  function detailPinjaman(id) {
    var m = UI.laci({ judul: 'Pinjaman', lebar: true, ikon: '<span class="ikon-kotak">' + ik('hand-coins') + '</span>', kaki: false, isi: '<div class="kerangka" style="height:280px"></div>' });
    Q('pinjaman.get', { id: id }, { paksa: true }).then(function (p) {
      if (m.tertutup) return;
      m.el.querySelector('.ov-kepala h2').textContent = p.no_pinjaman;
      var jalan = p.status === 'berjalan', ang = p.angsuran.filter(function (a) { return a.status === 'aktif'; }), akhir = ang[ang.length - 1];
      m.isi.innerHTML = '<div class="baris bungkus" style="gap:8px;margin-bottom:12px">' + badge(KOLEK, p.kolek) + '<span class="badge">' + e(p.sumber_dana === 'saldo_awal' ? 'Sebelum pembukuan' : p.sumber_dana === 'tercatat' ? 'Didaftarkan dari Kas/Jurnal' : p.sumber_dana === 'bank' ? 'Bank' : 'Kas') + '</span>' + (p.n_tunggak ? '<span class="badge bahaya">' + e(p.n_tunggak) + ' angsuran lewat tempo</span>' : '') + '</div>' +
        '<h2 style="font-size:1.0625rem">' + e(p.nama) + ' <span class="redup kecil">' + e(p.no_anggota) + '</span></h2>' +
        '<div class="grid g4 kpi-mini" style="margin:12px 0">' + [['Pinjaman', p.jumlah], ['Sisa pokok', p.sisa_pokok], ['Pokok dibayar', p.dibayar_pokok], ['Jasa dibayar', p.dibayar_jasa]].map(function (k) { return '<div class="kotak-mini"><span class="mini redup">' + k[0] + '</span><b class="uang">' + e(F.rupiah(k[1])) + '</b></div>'; }).join('') + '</div>' +
        '<dl class="daftar-def"><dt>Tanggal</dt><dd>' + X.tgl(p.tanggal, 'panjang') + '</dd><dt>Jangka waktu</dt><dd>' + e(p.tenor) + ' bulan</dd><dt>Jasa</dt><dd>' + e(p.metode_label) + (p.metode_jasa !== 'manual' ? ' · ' + angkaTampil(p.tarif_jasa) + '% per bulan' : '') + '</dd>' +
        (p.no_bukti ? '<dt>Bukti jurnal</dt><dd><a href="#" data-a="bukti" class="angka">' + e(p.no_bukti) + '</a></dd>' : '') + (p.keterangan ? '<dt>Keperluan</dt><dd>' + e(p.keterangan) + '</dd>' : '') + (p.lunas_pada ? '<dt>Lunas</dt><dd>' + X.tgl(p.lunas_pada, 'panjang') + '</dd>' : '') +
        (p.pinjaman_lain.length ? '<dt>Pinjaman lain berjalan</dt><dd>' + p.pinjaman_lain.map(function (x) { return e(x.no_pinjaman) + ' (' + e(F.rupiah(x.sisa_pokok)) + ')'; }).join(', ') + '</dd>' : '') + '</dl>' +
        '<div class="bilah-aksi" style="justify-content:flex-start;margin:14px 0">' + (jalan ? '<button class="btn primer" data-a="angsur">' + ik('coins') + 'Terima angsuran</button>' : '') +
        (p.bukti_id ? '<button class="btn" data-a="tt">' + ik('printer') + 'Tanda terima</button>' : '') + (jalan ? '<button class="btn" data-a="jadwal">' + ik('calendar-clock') + 'Sunting jadwal</button>' : '') +
        '<a class="btn" href="#/buku-pembantu?kode=1130&id=' + encodeURIComponent(p.anggota_id) + '">' + ik('book-open') + 'Kartu piutang</a>' + (jalan && !ang.length ? '<button class="btn bahaya" data-a="batal">' + ik('ban') + 'Batalkan</button>' : '') + '</div>' +
        '<div class="label-grup" style="margin:6px 0 8px">Jadwal angsuran</div><div class="tabel-wadah"><table class="tabel responsif kecil-tabel"><thead><tr><th>Ke</th><th>Jatuh tempo</th><th class="uang">Pokok</th><th class="uang">Jasa</th><th class="uang">Kurang</th><th>Status</th></tr></thead><tbody>' +
        p.jadwal.map(function (j) { return '<tr><td data-l="Ke" class="angka">' + j.ke + '</td><td data-l="Jatuh tempo">' + X.tgl(j.tanggal) + '</td><td class="uang" data-l="Pokok">' + X.rp(j.pokok) + '</td><td class="uang" data-l="Jasa">' + X.rp(j.jasa) + '</td><td class="uang" data-l="Kurang">' + (j.kurang ? X.rp(j.kurang) : '<span class="samar">—</span>') + '</td><td data-l="Status">' + badge(STJ, j.status) + (j.sebagian ? ' <small class="redup">sebagian</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>' +
        '<div class="label-grup" style="margin:16px 0 8px">Riwayat angsuran</div>' + (p.angsuran.length ? '<div class="tabel-wadah"><table class="tabel responsif kecil-tabel"><thead><tr><th>Tanggal</th><th>Kwitansi</th><th class="uang">Pokok</th><th class="uang">Jasa</th><th class="uang">Sisa</th><th>Status</th><th></th></tr></thead><tbody>' +
          p.angsuran.map(function (a) { var batal = a.status !== 'aktif'; return '<tr class="' + (batal ? 'redup-baris' : '') + '"><td data-l="Tanggal">' + X.tgl(a.tanggal) + '</td><td data-l="Kwitansi"><span class="sel-tumpuk"><span class="angka' + (batal ? ' coret' : '') + '">' + e(a.no_kwitansi) + '</span><small class="redup">' + e(a.no_bukti) + '</small></span></td><td class="uang" data-l="Pokok">' + X.rp(a.pokok) + '</td><td class="uang" data-l="Jasa">' + X.rp(a.jasa) + '</td><td class="uang" data-l="Sisa">' + X.rp(a.sisa_pokok) + '</td><td data-l="Status">' + X.status(batal ? 'dibatalkan' : 'aktif', batal ? 'Dibatalkan' : 'Sah') + '</td>' +
            '<td class="aksi-m" style="width:1%;white-space:nowrap"><div class="baris" style="gap:6px;justify-content:flex-end"><button class="btn ikon kecil hantu" data-a="kw" data-id="' + e(a.id) + '" title="Cetak kwitansi" aria-label="Cetak kwitansi ' + e(a.no_kwitansi) + '">' + ik('printer', 'kecil') + '</button>' + (!batal && akhir && akhir.id === a.id ? '<button class="btn ikon kecil hantu" data-a="batalAng" data-id="' + e(a.id) + '" title="Batalkan angsuran" aria-label="Batalkan angsuran ' + e(a.no_kwitansi) + '">' + ik('ban', 'kecil') + '</button>' : '') + '</div></td></tr>'; }).join('') + '</tbody></table></div>'
          : '<p class="kecil redup">Belum ada angsuran.</p>');
      m.aksi({
        bukti: function () { m.tutup(); setTimeout(function () { W.DetailBukti(p.bukti_id); }, 220); },
        angsur: function () { formAngsuran(p, function () { m.tutup(); setTimeout(function () { detailPinjaman(p.id); }, 250); }); },
        tt: function (b) { UI.kerja(b, function () { return Cetak.cetak('pencairan', p.id); }).catch(function () { }); },
        kw: function (b) { UI.kerja(b, function () { return Cetak.cetak('angsuran', b.dataset.id); }).catch(function () { }); },
        jadwal: function () { m.tutup(); formUbahJadwal(p); },
        batalAng: function (b) {
          UI.konfirmasi({ judul: 'Batalkan angsuran ini?', pesan: 'Bukti angsuran dibatalkan sesuai mode koreksi; sisa pokok dan kartu piutang dikembalikan. Kwitansi ditandai DIBATALKAN.', alasan: 'Alasan pembatalan', ok: 'Batalkan angsuran', bahaya: true })
            .then(function (al) { if (al) T('pinjaman.batalAngsuran', { id: b.dataset.id, alasan: al }).then(function () { UI.toast('Angsuran dibatalkan.', 'ok'); m.tutup(); R.muatUlang(); setTimeout(function () { detailPinjaman(p.id); }, 250); }).catch(UI.galat); });
        },
        batal: function () {
          UI.konfirmasi({ judul: 'Batalkan pinjaman ' + p.no_pinjaman + '?', pesan: p.no_bukti ? 'Bukti ' + p.no_bukti + ' dibatalkan sesuai mode koreksi; uang dianggap kembali ke ' + (p.sumber_dana === 'bank' ? 'Bank' : 'Kas') + '.' : p.sumber_dana === 'tercatat' ? 'Hanya pendaftarannya yang dibatalkan; jurnal dan kartu piutang aslinya tidak berubah.' : 'Kartu piutang mendapat baris koreksi.', alasan: 'Alasan pembatalan', ok: 'Batalkan pinjaman', bahaya: true })
            .then(function (al) { if (al) T('pinjaman.batal', { id: p.id, alasan: al }).then(function () { UI.toast('Pinjaman dibatalkan.', 'ok'); m.tutup(); R.muatUlang(); }).catch(UI.galat); });
        }
      });
    }).catch(function (er) { m.tutup(); UI.galat(er); });
  }

  var TAB_P = [['berjalan', 'Berjalan'], ['tagih', 'Jatuh tempo & tunggakan'], ['lunas', 'Lunas'], ['semua', 'Semua'], ['dibatalkan', 'Dibatalkan']];
  function paramPinjaman(q) { var tab = q.filter === 'tunggak' ? 'tagih' : (TAB_P.map(function (x) { return x[0]; }).indexOf(q.tab) >= 0 ? q.tab : 'berjalan'); return { tab: tab, p: { q: q.q || '', status: tab === 'tagih' ? 'berjalan' : tab, filter: tab === 'tagih' ? 'tagih' : '', hal: Number(q.hal) || 1 } }; }
  R.daftar('usaha', { judul: 'Unit Usaha', peran: ['bendahara'], render: function (ctx) { ctx.el.innerHTML = '<div class="kerangka" style="height:200px"></div>'; ctx.nanti(function () { R.ke('pinjaman', true); }); } });
  R.daftar('pinjaman', {
    judul: 'Simpan Pinjam', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['pinjaman.list', paramPinjaman(q).p]]; },
    render: function (ctx) {
      var q = ctx.q, pp = paramPinjaman(q), p = pp.p, tab = pp.tab;
      return Q('pinjaman.list', p).then(function (d) {
        if (ctx.basi()) return;
        if (q.baru) { history.replaceState(null, '', '#/pinjaman' + X.qs(Object.assign({}, q, { baru: '' }))); ctx.nanti(function () { formPencairan(d); }); }
        if (q.id) { var idB = q.id; history.replaceState(null, '', '#/pinjaman' + X.qs(Object.assign({}, q, { id: '' }))); ctx.nanti(function () { detailPinjaman(idB); }); }
        var rk = d.rekap, beda = d.saldo_akun !== rk.piutang;
        ctx.el.innerHTML = X.kepala('Simpan Pinjam', 'Pencairan, jadwal angsuran, jatuh tempo & tunggakan pinjaman anggota.', Ekspor.tombol() + '<button class="btn primer" data-a="baru">' + ik('plus', 'kecil') + 'Pencairan Baru</button>') +
          '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Piutang berjalan', e(F.rupiah(rk.piutang)), 'hand-coins', e(rk.n_berjalan) + ' pinjaman · ' + e(rk.n_lunas) + ' lunas') +
          stat('Menunggak', e(F.rupiah(rk.tunggak)), 'triangle-alert', rk.n_tunggak ? '<span class="nilai-keluar">' + e(rk.n_tunggak) + ' peminjam</span>' : 'tidak ada') + stat('Jatuh tempo 7 hari', e(F.rupiah(rk.tempo7)), 'calendar-clock', e(rk.n_tempo7) + ' angsuran') +
          stat('Dana dapat dipinjamkan', d.dana_dipinjamkan == null ? '<span class="kecil">Belum dihitung</span>' : e(F.rupiah(d.dana_dipinjamkan)), 'gauge', d.dana_dipinjamkan == null ? '<a href="#/likuiditas">Atur saldo kas minimum</a>' : '<a href="#/likuiditas">Lihat likuiditas</a>') + '</div>' +
          (d.setelan.jasa_metode !== 'manual' && !d.setelan.jasa_tarif ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('info') + '<div class="tumbuh">Tarif jasa pinjaman bawaan masih 0%. <a href="#/pengaturan?tab=usaha">Atur di Pengaturan → Unit Usaha</a> (bisa juga diisi per pinjaman).</div></div>' : '') +
          (beda ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('scale') + '<div class="tumbuh">Saldo akun 1130 ' + e(F.rupiah(d.saldo_akun)) + ' berbeda ' + e(F.rupiah(d.saldo_akun - rk.piutang)) + ' dari pinjaman di menu ini. Biasanya pinjaman dicairkan lewat Kas/Jurnal Umum sebelum menu ini dipakai — daftarkan lewat <b>Pencairan Baru → Sudah tercatat di Kas/Jurnal</b> (tanpa jurnal baru) agar jadwal & angsurannya terpantau; pinjaman sebelum pembukuan pilih <b>Sebelum pembukuan</b>. Cek juga <a href="#/rekonsiliasi?kode=1130">Rekonsiliasi</a>.</div></div>' : '') +
          '<div class="tab-garis">' + TAB_P.map(function (x) { return '<a href="#/pinjaman' + (x[0] === 'berjalan' ? '' : '?tab=' + x[0]) + '" class="' + (x[0] === tab ? 'aktif' : '') + '">' + x[1] + (x[0] === 'tagih' && rk.n_tunggak + rk.n_tempo7 ? ' <span class="badge bahaya">' + (rk.n_tunggak + rk.n_tempo7) + '</span>' : '') + '</a>'; }).join('') + '</div>' +
          '<div class="kartu masuk-3"><div class="saring">' + X.cari('Cari nomor pinjaman atau nama peminjam…', p.q) + '</div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>No. pinjaman</th><th style="min-width:180px">Peminjam</th><th>Cair</th><th class="uang">Pinjaman</th><th class="uang">Sisa pokok</th><th>Angsuran berikut</th><th>Status</th></tr></thead><tbody>' +
            d.baris.map(function (r, i) { var b = r.berikut; return '<tr class="klik' + (r.kolek === 'batal' ? ' redup-baris' : '') + '" data-i="' + i + '"><td data-l="No."><span class="angka">' + e(r.no_pinjaman) + '</span></td><td class="utama-m" data-l="Peminjam"><b class="kecil" style="display:block">' + e(r.nama) + '</b><small class="redup">' + e(r.no_anggota) + ' · ' + e(r.tenor) + ' bln · ' + e(r.metode_label) + '</small></td><td data-l="Cair">' + X.tgl(r.tanggal) + '</td>' +
              '<td class="uang" data-l="Pinjaman">' + X.rp(r.jumlah) + '</td><td class="uang" data-l="Sisa pokok"><b>' + X.rp(r.sisa_pokok) + '</b></td><td data-l="Berikut">' + (b ? '<span class="sel-tumpuk">' + X.tgl(b.tanggal) + '<small class="redup">Ke-' + b.ke + ' · ' + e(F.rupiah(b.kurang || b.tagihan)) + '</small></span>' : '<span class="samar">—</span>') + '</td><td data-l="Status"><span class="sel-tumpuk">' + badge(KOLEK, r.kolek) + (r.n_tunggak ? '<small class="nilai-keluar">' + e(F.rupiah(r.nominal_tunggak)) + '</small>' : '') + '</span></td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="4">Sisa pokok (berjalan, sesuai filter)</td><td class="uang">' + X.rp(d.total_filter) + '</td><td colspan="2"></td></tr></tfoot></table></div>'
            : UI.kosong(tab === 'tagih' ? 'Tidak ada yang perlu ditagih' : 'Belum ada pinjaman', tab === 'tagih' ? 'Tidak ada angsuran lewat tempo atau jatuh tempo dalam 7 hari.' : 'Catat pencairan pinjaman anggota, atau pinjaman lama dari sebelum pembukuan.', tab === 'tagih' ? '' : '<button class="btn primer" data-a="baru">' + ik('plus', 'kecil') + 'Pencairan Baru</button>', 'hand-coins')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' pinjaman</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.on('click', 'tr[data-i]', function (tr) { detailPinjaman(d.baris[+tr.dataset.i].id); });
        ctx.aksi({
          baru: function () { formPencairan(d); },
          ekspor: function (b) {
            var semua = function () { return Q('pinjaman.list', Object.assign({}, p, { semua: true }), { paksa: true }); };
            var bentuk = function (s) { return { judul: 'Daftar Pinjaman Anggota', kolom: [{ l: 'No. pinjaman', lebar: 15 }, { l: 'Peminjam', lebar: 26 }, { l: 'No. anggota', lebar: 14 }, { l: 'Tanggal cair', lebar: 12 }, { l: 'Jangka (bln)', lebar: 10 }, { l: 'Pinjaman', uang: 1 }, { l: 'Sisa pokok', uang: 1 }, { l: 'Tunggakan', uang: 1 }, { l: 'Status', lebar: 12 }],
              baris: s.baris.map(function (r) { return [r.no_pinjaman, r.nama, r.no_anggota, F.tanggal(r.tanggal), r.tenor, r.jumlah, r.sisa_pokok, r.nominal_tunggak, (KOLEK[r.kolek] || ['', r.kolek])[1]]; }), total: ['', '', '', '', 'Jumlah', s.baris.reduce(function (a, r) { return a + r.jumlah; }, 0), s.total_filter, s.baris.reduce(function (a, r) { return a + r.nominal_tunggak; }, 0), ''] }; };
            var sub = 'Per ' + F.tanggal(X.hariIni(), 'panjang') + ' · ' + TAB_P.filter(function (x) { return x[0] === tab; })[0][1];
            Ekspor.menu(b, {
              excel: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.excel('Pinjaman ' + X.hariIni(), [{ nama: 'Pinjaman', judul: [t.judul, sub], kolom: t.kolom, baris: t.baris, total: t.total }]); }); },
              pdf: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: t.judul.toUpperCase(), sub: sub, kolom: t.kolom, baris: t.baris, total: t.total }); }); }
            });
          }
        });
      });
    }
  });

  /* ======================= GERAI ======================= */
  function formBarang(b, sesudah) {
    var ubah = !!(b && b.id);
    var m = UI.modal({ judul: ubah ? 'Ubah ' + b.nama : 'Barang Baru', ikon: '<span class="ikon-kotak">' + ik('package') + '</span>', sub: ubah ? e(b.kode) : 'Kode barang dibuat otomatis. Stok masuk lewat Pembelian atau Stok awal.',
      isi: '<form class="form" novalidate>' + X.fld('nama', 'Nama barang', X.inp('nama', ubah ? b.nama : '', { attr: ' maxlength="80"', ph: 'Contoh: Beras 5 kg' }), { wajib: true }) +
        X.fld('satuan', 'Satuan', X.inp('satuan', ubah ? b.satuan : 'pcs', { attr: ' maxlength="20"' }), { l: 'l2' }) + X.fld('kategori', 'Kategori', X.inp('kategori', ubah ? b.kategori : '', { attr: ' maxlength="40" list="dl-kategori"', ph: 'Contoh: Sembako' }), { l: 'l2' }) +
        X.fld('harga_jual', 'Harga jual', X.uangInp('harga_jual', ubah ? b.harga_jual : ''), { l: 'l2' }) + X.fld('stok_min', 'Batas stok menipis', X.inp('stok_min', ubah ? angkaTampil(b.stok_min) : '', { attr: ' inputmode="decimal"', ph: '0' }), { l: 'l2' }) +
        (ubah ? '<div class="fld">' + X.saklar('aktif', b.aktif, 'Barang aktif (tampil di kasir)') + '</div>' : '') + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan</button>' });
    var f = m.el.querySelector('form');
    m.aksi({ simpan: function (btn) {
      var v = X.baca(f); if (!v.nama.trim()) return UI.tandaiGalat(f, { nama: 'Isi nama barang.' });
      var p = { nama: v.nama, satuan: v.satuan, kategori: v.kategori, harga_jual: v.harga_jual, stok_min: v.stok_min }; if (ubah) { p.id = b.id; p.aktif = v.aktif; }
      UI.kerja(btn, function () { return T('barang.simpan', p); }, { form: f }).then(function (r) { m.tutup(); UI.toast('Barang ' + (r.kode || '') + ' tersimpan.', 'ok'); if (sesudah) sesudah(r); else R.muatUlang(); }).catch(function () { });
    } });
  }
  function barisBeli(daftar, it) {
    return '<div class="rinci-baris beli-baris" data-bl><select class="inp" data-k="barang_id" aria-label="Barang"><option value="">Pilih barang…</option>' + daftar.map(function (b) { return '<option value="' + e(b.id) + '"' + (it && it.barang_id === b.id ? ' selected' : '') + '>' + e(b.nama) + ' (' + e(b.satuan) + ')</option>'; }).join('') + '<option value="__baru">+ Barang baru…</option></select>' +
      '<input class="inp" data-k="qty" inputmode="decimal" placeholder="Jumlah" aria-label="Jumlah" value="' + (it ? angkaTampil(it.qty) : '') + '">' +
      '<div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="harga" inputmode="numeric" placeholder="Harga beli / satuan" aria-label="Harga beli per satuan" value="' + (it && it.harga ? F.ribuan(it.harga) : '') + '"></div>' +
      '<span class="kecil uang" data-sub>—</span><button type="button" class="btn ikon hantu kecil" data-a="hapusBl" aria-label="Hapus baris">' + ik('x') + '</button></div>';
  }
  function formBeli(daftar) {
    var rid = X.rid();
    var m = UI.laci({ judul: 'Pembelian Stok', lebar: true, ikon: '<span class="ikon-kotak">' + ik('truck') + '</span>', sub: 'Bukti Kas Keluar (Debit 1140 Persediaan per barang). Harga beli menjadi dasar HPP rata-rata.',
      isi: '<form class="form" novalidate>' + X.fld('tanggal', 'Tanggal', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) + X.fld('pemasok', 'Pemasok', X.inp('pemasok', '', { attr: ' maxlength="120"', ph: 'Contoh: CV Pangan Bontang' }), { l: 'l2' }) +
        '<div class="fld" data-k="sumber_dana"><label>Dibayar dari</label>' + X.segmenNilai('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank'], ['saldo_awal', 'Stok awal (sebelum pembukuan)']], 'kas') + '<span class="bantu" data-bantu></span></div>' +
        '<div class="fld" data-k="item"><label>Barang dibeli</label><div class="tumpuk" style="gap:8px" data-daftar>' + barisBeli(daftar) + '</div>' +
        '<button type="button" class="btn kecil hantu" data-a="tambahBl" style="align-self:flex-start">' + ik('plus', 'kecil') + 'Tambah baris</button><span class="galat"></span></div>' +
        X.fld('keterangan', 'Keterangan', X.inp('keterangan', '', { attr: ' maxlength="100"', ph: 'Nomor nota pemasok' })) + '<div class="fld">' + cekLengkap() + '</div>' +
        '<div class="fld"><div class="baris antara total-baris"><span>Total pembelian</span><b class="uang" data-total>Rp 0</b></div></div></form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan pembelian</button>' });
    var f = m.el.querySelector('form'), wadah = m.el.querySelector('[data-daftar]');
    function baca() { return MR.qsa('[data-bl]', wadah).map(function (r) { return { barang_id: r.querySelector('[data-k=barang_id]').value, qty: desimal(r.querySelector('[data-k=qty]').value), harga: F.bulat(r.querySelector('[data-k=harga]').value), el: r }; }).filter(function (x) { return x.barang_id && x.barang_id !== '__baru'; }); }
    function hitung() {
      var t = 0; MR.qsa('[data-bl]', wadah).forEach(function (r) { var s = Math.round(desimal(r.querySelector('[data-k=qty]').value) * F.bulat(r.querySelector('[data-k=harga]').value)); t += s; r.querySelector('[data-sub]').textContent = s ? F.rupiah(s) : '—'; });
      m.el.querySelector('[data-total]').textContent = F.rupiah(t);
      m.el.querySelector('[data-bantu]').textContent = X.baca(f).sumber_dana === 'saldo_awal' ? 'Untuk barang yang sudah ada sebelum tanggal mulai pembukuan: tidak membuat jurnal (nilainya ada di neraca pembuka 1140); stok & kartu persediaan mendapat saldo awal.' : '';
    }
    f.addEventListener('input', hitung); f.addEventListener('change', function (ev) {
      if (ev.target.matches('[data-k=barang_id]') && ev.target.value === '__baru') {
        var sel = ev.target; sel.value = '';
        formBarang(null, function (r) { daftar.push({ id: r.id, nama: r.nama, satuan: r.satuan || 'pcs' }); MR.qsa('[data-k=barang_id]', wadah).forEach(function (s) { s.insertAdjacentHTML('afterbegin', ''); var o = D.createElement('option'); o.value = r.id; o.textContent = r.nama + ' (' + (r.satuan || 'pcs') + ')'; s.insertBefore(o, s.lastElementChild); }); sel.value = r.id; });
      }
      hitung();
    });
    hitung();
    m.aksi({
      tambahBl: function () { wadah.insertAdjacentHTML('beforeend', barisBeli(daftar)); },
      hapusBl: function (b) { if (MR.qsa('[data-bl]', wadah).length > 1) { b.closest('[data-bl]').remove(); hitung(); } },
      simpan: function (btn) {
        var v = X.baca(f), it = baca();
        if (!it.length || it.some(function (x) { return !(x.qty > 0) || !(x.harga > 0); })) return UI.tandaiGalat(f, { item: 'Setiap baris wajib punya barang, jumlah, dan harga beli.' });
        UI.kerja(btn, function () { return T('gerai.beli', { tanggal: v.tanggal, sumber_dana: v.sumber_dana, pemasok: v.pemasok, keterangan: v.keterangan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid, item: it.map(function (x) { return { barang_id: x.barang_id, qty: x.qty, harga: x.harga }; }) }); }, { form: f })
          .then(function (r) { m.tutup(); UI.toast('Pembelian tersimpan' + (r.no_bukti ? ' · ' + r.no_bukti : ' sebagai stok awal') + ' · ' + F.rupiah(r.total) + '.', 'ok'); API.lupakan && API.lupakan('barang.list'); R.muatUlang(); }).catch(function () { });
      }
    });
  }
  function formOpname(b) {
    var rid = X.rid();
    var m = UI.modal({ judul: 'Stok opname · ' + b.nama, ikon: '<span class="ikon-kotak">' + ik('clipboard-check') + '</span>', sub: 'Stok di sistem: <b>' + e(angkaTampil(b.stok)) + ' ' + e(b.satuan) + '</b> · nilai ' + e(F.rupiah(b.nilai)),
      isi: '<form class="form" novalidate>' + X.fld('tanggal', 'Tanggal hitung', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2' }) + X.fld('qty_fisik', 'Jumlah fisik (' + b.satuan + ')', X.inp('qty_fisik', '', { attr: ' inputmode="decimal"' }), { l: 'l2', wajib: true }) +
        '<div class="fld"><label>Penyesuaian</label>' + X.segmenNilai('mode', [['nilai', 'Jumlah & nilai'], ['jumlah', 'Jumlah saja']], b.stok > 0 ? 'nilai' : 'jumlah') + '<span class="bantu">Jumlah & nilai: selisih dinilai HPP rata-rata dan dibukukan (Bukti Memorial ke HPP 5100). Jumlah saja: untuk menyamakan jumlah stok barang yang nilainya sudah benar di kartu persediaan.</span></div>' +
        X.fld('alasan', 'Alasan / catatan hitung fisik', X.inp('alasan', '', { attr: ' maxlength="160"', ph: 'Contoh: 2 kg rusak terkena air' }), { wajib: true }) + '<div class="fld">' + cekLengkap() + '</div><p class="kecil" data-sel></p></form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan opname</button>' });
    var f = m.el.querySelector('form');
    f.addEventListener('input', function () { var x = desimal(f.querySelector('[name=qty_fisik]').value), s = Math.round((x - b.stok) * 100) / 100; m.el.querySelector('[data-sel]').innerHTML = f.querySelector('[name=qty_fisik]').value ? 'Selisih: <b class="' + (s < 0 ? 'nilai-keluar' : 'nilai-masuk') + '">' + (s > 0 ? '+' : '') + e(angkaTampil(s)) + ' ' + e(b.satuan) + '</b>' + (b.hpp_rata && s ? ' ≈ ' + e(F.rupiah(Math.abs(s) * b.hpp_rata)) : '') : ''; });
    m.aksi({ simpan: function (btn) {
      var v = X.baca(f), err = {}; if (f.querySelector('[name=qty_fisik]').value === '') err.qty_fisik = 'Isi jumlah fisik.'; if (v.alasan.trim().length < 5) err.alasan = 'Minimal 5 huruf.';
      if (Object.keys(err).length) return UI.tandaiGalat(f, err);
      UI.kerja(btn, function () { return T('gerai.opname', { barang_id: b.id, tanggal: v.tanggal, qty_fisik: desimal(v.qty_fisik), mode: v.mode, alasan: v.alasan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid }); }, { form: f })
        .then(function (r) { m.tutup(); UI.toast('Stok disesuaikan ' + (r.selisih > 0 ? '+' : '') + angkaTampil(r.selisih) + ' ' + b.satuan + (r.no_bukti ? ' · ' + r.no_bukti : '') + '.', 'ok'); R.muatUlang(); }).catch(function () { });
    } });
  }
  function detailBarang(b) {
    var m = UI.laci({ judul: b.nama, lebar: true, ikon: '<span class="ikon-kotak">' + ik('package') + '</span>', kaki: false, isi: '<div class="kerangka" style="height:240px"></div>' });
    Q('gerai.kartuStok', { barang_id: b.id }, { paksa: true }).then(function (k) {
      if (m.tertutup) return; var x = k.barang;
      m.isi.innerHTML = '<div class="baris bungkus" style="gap:8px;margin-bottom:12px">' + badge(KONDISI, x.kondisi) + '<span class="badge">' + e(x.kode) + '</span>' + (x.kategori ? '<span class="badge utama">' + e(x.kategori) + '</span>' : '') + (x.aktif ? '' : '<span class="badge bahaya">Nonaktif</span>') + '</div>' +
        '<div class="grid g4 kpi-mini" style="margin-bottom:12px">' + [['Stok', angkaTampil(x.stok) + ' ' + x.satuan], ['Nilai persediaan', F.rupiah(x.nilai)], ['HPP rata-rata', F.rupiah(x.hpp_rata)], ['Harga jual', F.rupiah(x.harga_jual) + (x.margin != null ? ' · ' + angkaTampil(x.margin) + '%' : '')]].map(function (q) { return '<div class="kotak-mini"><span class="mini redup">' + q[0] + '</span><b>' + e(q[1]) + '</b></div>'; }).join('') + '</div>' +
        '<div class="bilah-aksi" style="justify-content:flex-start;margin-bottom:14px"><button class="btn" data-a="ubah">' + ik('pencil') + 'Ubah</button><button class="btn" data-a="opname">' + ik('clipboard-check') + 'Stok opname</button><a class="btn" href="#/buku-pembantu?kode=' + e(k.kode_akun) + '&id=' + encodeURIComponent(x.id) + '">' + ik('book-open') + 'Kartu persediaan (Rp)</a></div>' +
        '<div class="label-grup" style="margin-bottom:8px">Kartu stok (jumlah)</div>' + (k.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif kecil-tabel"><thead><tr><th>Tanggal</th><th>Mutasi</th><th class="uang">Masuk</th><th class="uang">Keluar</th><th class="uang">Sisa</th><th class="uang">Nilai</th></tr></thead><tbody>' +
          k.baris.map(function (r) { var batal = r.status !== 'aktif'; return '<tr class="' + (batal ? 'redup-baris' : '') + '"><td data-l="Tanggal">' + X.tgl(r.tanggal) + '</td><td class="utama-m" data-l="Mutasi"><b class="kecil' + (batal ? ' coret' : '') + '" style="display:block">' + e(r.jenis_label) + (r.no_bukti ? ' · ' + e(r.no_bukti) : '') + '</b><small class="redup">' + e(r.keterangan) + '</small></td><td class="uang" data-l="Masuk">' + (r.masuk ? e(angkaTampil(r.masuk)) : '') + '</td><td class="uang" data-l="Keluar">' + (r.keluar ? e(angkaTampil(r.keluar)) : '') + '</td><td class="uang" data-l="Sisa"><b>' + e(angkaTampil(r.sisa)) + '</b></td><td class="uang" data-l="Nilai">' + X.rp(r.nilai) + '</td></tr>'; }).join('') + '</tbody></table></div>'
          : '<p class="kecil redup">Belum ada mutasi stok. Catat lewat Pembelian atau Stok awal.</p>');
      m.aksi({ ubah: function () { m.tutup(); formBarang(x); }, opname: function () { m.tutup(); formOpname(x); } });
    }).catch(function (er) { m.tutup(); UI.galat(er); });
  }
  function detailJual(id) {
    var m = UI.laci({ judul: 'Penjualan', ikon: '<span class="ikon-kotak">' + ik('receipt') + '</span>', kaki: false, isi: '<div class="kerangka" style="height:240px"></div>' });
    Q('gerai.get', { id: id }, { paksa: true }).then(function (x) {
      if (m.tertutup) return; var aktif = x.status === 'aktif';
      m.el.querySelector('.ov-kepala h2').textContent = x.no_nota;
      m.isi.innerHTML = '<div class="baris bungkus" style="gap:8px;margin-bottom:12px">' + X.status(aktif ? 'aktif' : 'dibatalkan', aktif ? 'Sah' : 'Dibatalkan') + '<span class="badge ' + (x.jenis_pembeli === 'umum' ? '' : 'utama') + '">' + (x.jenis_pembeli === 'umum' ? 'Pembeli umum' : 'Anggota') + '</span>' + X.sumber(x.sumber_dana) + '</div>' +
        '<h2 style="font-size:1.0625rem">' + e(x.pembeli) + (x.no_anggota ? ' <span class="redup kecil">' + e(x.no_anggota) + '</span>' : '') + '</h2><p class="kecil redup">' + X.tgl(x.tanggal, 'panjang') + ' · ' + e(F.jam(x.waktu)) + '</p>' +
        '<div class="tabel-wadah" style="margin-top:12px"><table class="tabel responsif kecil-tabel"><thead><tr><th>Barang</th><th class="uang">Jumlah</th><th class="uang">Harga</th><th class="uang">Subtotal</th></tr></thead><tbody>' +
        x.item.map(function (i) { return '<tr><td class="utama-m" data-l="Barang">' + e(i.nama) + '</td><td class="uang" data-l="Jumlah">' + e(angkaTampil(i.qty)) + '</td><td class="uang" data-l="Harga">' + X.rp(i.harga) + '</td><td class="uang" data-l="Subtotal">' + X.rp(i.sub) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="3">Total</td><td class="uang">' + X.rp(x.total) + '</td></tr></tfoot></table></div>' +
        '<dl class="daftar-def" style="margin-top:12px"><dt>Dibayar</dt><dd>' + X.rp(x.bayar) + (x.bayar > x.total ? ' · kembali ' + e(F.rupiah(x.bayar - x.total)) : '') + '</dd><dt>HPP</dt><dd>' + X.rp(x.hpp) + '</dd><dt>Laba kotor</dt><dd>' + X.rp(x.total - x.hpp) + '</dd><dt>Bukti jurnal</dt><dd><a href="#" data-a="bukti" class="angka">' + e(x.no_nota) + '</a></dd>' + (x.keterangan ? '<dt>Keterangan</dt><dd>' + e(x.keterangan) + '</dd>' : '') + '</dl>' +
        '<div class="bilah-aksi" style="justify-content:flex-start;margin-top:14px"><button class="btn primer" data-a="struk">' + ik('printer') + 'Struk</button>' + (aktif ? '<button class="btn bahaya" data-a="batal">' + ik('ban') + 'Batalkan</button>' : '') + '</div>';
      m.aksi({
        bukti: function () { m.tutup(); setTimeout(function () { W.DetailBukti(x.bukti_id); }, 220); },
        struk: function () { Struk.tampil(x.id); },
        batal: function () {
          UI.konfirmasi({ judul: 'Batalkan penjualan ' + x.no_nota + '?', pesan: 'Bukti dibatalkan sesuai mode koreksi; stok barang kembali dan struk ditandai DIBATALKAN.', alasan: 'Alasan pembatalan', ok: 'Batalkan penjualan', bahaya: true })
            .then(function (al) { if (al) T('gerai.batal', { id: x.id, alasan: al }).then(function () { UI.toast('Penjualan dibatalkan; stok dikembalikan.', 'ok'); m.tutup(); R.muatUlang(); }).catch(UI.galat); });
        }
      });
    }).catch(function (er) { m.tutup(); UI.galat(er); });
  }

  /* ---------- kasir ---------- */
  function kasir(ctx, d) {
    var st = ctx.st.kasir = ctx.st.kasir || { keranjang: [], jenis: 'anggota', metode: 'kas' }, barang = d.baris.filter(function (b) { return b.aktif; }), rid = st.rid || (st.rid = X.rid()), pil = null;
    var kat = {}; barang.forEach(function (b) { if (b.kategori) kat[b.kategori] = 1; });
    ctx.el.querySelector('[data-isi-tab]').innerHTML =
      '<div class="kasir masuk-2"><section class="kartu pad kasir-katalog"><div class="grup-inp">' + ik('scan-barcode') + '<input class="inp" type="search" data-cari-barang placeholder="Cari nama atau pindai kode barang…" autocomplete="off" enterkeyhint="done" aria-label="Cari barang"></div>' +
      (Object.keys(kat).length ? '<div class="chip-baris" data-kat><button type="button" class="chip aktif" data-k="">Semua</button>' + Object.keys(kat).sort().map(function (k) { return '<button type="button" class="chip" data-k="' + e(k) + '">' + e(k) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="kasir-produk" data-produk></div></section>' +
      '<section class="kartu pad kasir-keranjang" data-keranjang-wadah><div class="baris antara" style="margin-bottom:10px"><h2>' + ik('shopping-cart') + ' Keranjang</h2><button type="button" class="btn kecil hantu" data-a="kosongkan">Kosongkan</button></div>' +
      '<div data-keranjang></div>' +
      '<div class="kasir-pembeli">' + (d.gerai_umum ? X.segmenNilai('jenis_pembeli', [['anggota', 'Anggota'], ['umum', 'Pembeli umum']], st.jenis) : '<input type="hidden" name="jenis_pembeli" value="anggota">') +
      '<div data-pilih-anggota style="margin-top:8px"></div><input class="inp" data-nama-umum placeholder="Nama pembeli (opsional)" maxlength="80" style="margin-top:8px" hidden></div>' +
      '<div class="baris antara kasir-total"><span>Total</span><b data-total class="uang">Rp 0</b></div>' +
      '<div class="baris" style="gap:8px;align-items:center;margin-bottom:8px">' + X.segmenNilai('metode', [['kas', 'Tunai'], ['bank', 'Transfer']], st.metode) + '<input class="inp" type="date" data-tgl-jual value="' + e(st.tanggal || X.hariIni()) + '" aria-label="Tanggal penjualan" style="width:auto;margin-left:auto"></div>' +
      '<div data-tunai><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-bayar inputmode="numeric" placeholder="Uang dibayar" aria-label="Uang dibayar"></div><div class="chip-baris" data-cepat style="margin-top:8px"></div>' +
      '<div class="baris antara kecil" style="margin-top:8px"><span class="redup">Kembalian</span><b data-kembali class="uang">—</b></div></div>' +
      '<button type="button" class="btn primer penuh" data-a="bayar" style="margin-top:12px">' + ik('check') + 'Simpan & cetak struk</button>' +
      '<p class="mini redup" style="margin-top:8px">Jurnal BKM, HPP, dan stok tercatat otomatis.' + (d.gerai_umum ? ' Pembeli umum masuk akun 4130.' : ' Pembeli umum dapat diizinkan di Pengaturan → Unit Usaha.') + '</p></section></div>';
    var el = ctx.el, kataKat = '';
    pil = X.pemilihAnggota(el.querySelector('[data-pilih-anggota]'), { awal: st.anggota || null, saatPilih: function (a) { st.anggota = a; } });
    function cocok(b, q) { return (!kataKat || b.kategori === kataKat) && (!q || (b.nama + ' ' + b.kode).toLowerCase().indexOf(q) >= 0); }
    function produk() {
      var q = el.querySelector('[data-cari-barang]').value.trim().toLowerCase(), list = barang.filter(function (b) { return cocok(b, q); }).slice(0, 60);
      el.querySelector('[data-produk]').innerHTML = list.length ? list.map(function (b) { var di = st.keranjang.filter(function (k) { return k.barang_id === b.id; }).reduce(function (a, k) { return a + k.qty; }, 0), sisa = b.stok - di;
        return '<button type="button" class="produk' + (sisa <= 0 ? ' habis' : '') + '" data-a="tambah" data-id="' + e(b.id) + '"' + (sisa <= 0 ? ' disabled' : '') + '><b class="potong">' + e(b.nama) + '</b><span class="uang">' + e(F.rupiah(b.harga_jual)) + '</span><small class="' + (sisa <= 0 ? 'nilai-keluar' : 'redup') + '">' + (sisa <= 0 ? 'Stok habis' : 'Stok ' + e(angkaTampil(sisa)) + ' ' + e(b.satuan)) + '</small></button>'; }).join('')
        : UI.kosong(barang.length ? 'Barang tidak ditemukan' : 'Belum ada barang', barang.length ? 'Coba kata lain atau kode barang.' : 'Tambah barang dan catat pembelian stok terlebih dahulu.', barang.length ? '' : '<a class="btn" href="#/gerai?tab=barang">' + ik('package', 'kecil') + 'Barang & Stok</a>', 'package');
    }
    function total() { return st.keranjang.reduce(function (a, k) { return a + Math.round(k.qty * k.harga); }, 0); }
    function keranjang() {
      var w = el.querySelector('[data-keranjang]');
      w.innerHTML = st.keranjang.length ? st.keranjang.map(function (k, i) {
        return '<div class="keranjang-baris" data-i="' + i + '"><div class="tumbuh" style="min-width:0"><b class="kecil potong" style="display:block">' + e(k.nama) + '</b><div class="baris" style="gap:6px;align-items:center;margin-top:4px"><div class="grup-inp kecil-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-harga value="' + F.ribuan(k.harga) + '" inputmode="numeric" aria-label="Harga ' + e(k.nama) + '"></div><small class="redup">/' + e(k.satuan) + '</small></div></div>' +
          '<div class="stepper"><button type="button" class="btn ikon kecil" data-a="kurang" aria-label="Kurangi">' + ik('minus', 'kecil') + '</button><input class="inp" data-qty value="' + e(angkaTampil(k.qty)) + '" inputmode="decimal" aria-label="Jumlah ' + e(k.nama) + '"><button type="button" class="btn ikon kecil" data-a="lebih" aria-label="Tambah">' + ik('plus', 'kecil') + '</button></div>' +
          '<b class="uang kecil" style="min-width:84px;text-align:right">' + e(F.rupiah(Math.round(k.qty * k.harga))) + '</b></div>';
      }).join('') : '<div class="kosong kecil" style="padding:18px 8px"><span class="ikon-kotak">' + ik('shopping-cart') + '</span><b>Keranjang kosong</b><p>Ketuk barang di katalog untuk menambahkan.</p></div>';
      var t = total(); el.querySelector('[data-total]').textContent = F.rupiah(t);
      var bulat = [t, Math.ceil(t / 10000) * 10000, Math.ceil(t / 50000) * 50000, Math.ceil(t / 100000) * 100000].filter(function (v, i, a) { return v > 0 && a.indexOf(v) === i; }).slice(0, 4);
      el.querySelector('[data-cepat]').innerHTML = bulat.map(function (v, i) { return '<button type="button" class="chip" data-a="cepat" data-v="' + v + '">' + (i === 0 ? 'Uang pas' : e(F.rupiah(v))) + '</button>'; }).join('');
      kembali(); produk();
    }
    function kembali() { var t = total(), b = F.bulat(el.querySelector('[data-bayar]').value), k = el.querySelector('[data-kembali]'); k.textContent = !b ? '—' : b < t ? 'Kurang ' + F.rupiah(t - b) : F.rupiah(b - t); k.className = 'uang ' + (b && b < t ? 'nilai-keluar' : ''); }
    function tambah(id) {
      var b = barang.filter(function (x) { return x.id === id; })[0]; if (!b) return;
      var ada = st.keranjang.filter(function (k) { return k.barang_id === id; })[0], di = st.keranjang.filter(function (k) { return k.barang_id === id; }).reduce(function (a, k) { return a + k.qty; }, 0);
      if (di + 1 > b.stok) return UI.toast('Stok ' + b.nama + ' tinggal ' + angkaTampil(b.stok) + ' ' + b.satuan + '.', 'warn');
      if (ada) ada.qty = Math.round((ada.qty + 1) * 100) / 100; else st.keranjang.push({ barang_id: id, nama: b.nama, satuan: b.satuan, harga: b.harga_jual, qty: 1, stok: b.stok });
      keranjang();
    }
    function jenis() { var j = el.querySelector('[name=jenis_pembeli]').value; st.jenis = j; el.querySelector('[data-pilih-anggota]').hidden = j !== 'anggota'; el.querySelector('[data-nama-umum]').hidden = j !== 'umum'; }
    function metode() { var mt = el.querySelector('[name=metode]').value; st.metode = mt; el.querySelector('[data-tunai]').hidden = mt !== 'kas'; }
    var cari = el.querySelector('[data-cari-barang]');
    cari.addEventListener('input', produk);
    cari.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return; ev.preventDefault();
      var q = cari.value.trim().toLowerCase(), pas = barang.filter(function (b) { return String(b.kode).toLowerCase() === q; })[0] || (function () { var c = barang.filter(function (b) { return cocok(b, q); }); return c.length === 1 ? c[0] : null; })();
      if (pas) { tambah(pas.id); cari.value = ''; produk(); }
    });
    ctx.on('click', '[data-kat] .chip', function (b) { kataKat = b.dataset.k; MR.qsa('[data-kat] .chip', el).forEach(function (x) { x.classList.toggle('aktif', x === b); }); produk(); });
    ctx.on('change', '[name=jenis_pembeli]', jenis); ctx.on('change', '[name=metode]', metode);
    ctx.on('change', '[data-tgl-jual]', function (i) { st.tanggal = i.value; });
    ctx.on('input', '[data-bayar]', kembali);
    ctx.on('change', '[data-keranjang] [data-qty]', function (i) { var k = st.keranjang[+i.closest('[data-i]').dataset.i], v = Math.round(desimal(i.value) * 100) / 100; if (v > k.stok) { UI.toast('Stok ' + k.nama + ' tinggal ' + angkaTampil(k.stok) + '.', 'warn'); v = k.stok; } if (v <= 0) st.keranjang.splice(+i.closest('[data-i]').dataset.i, 1); else k.qty = v; keranjang(); });
    ctx.on('change', '[data-keranjang] [data-harga]', function (i) { st.keranjang[+i.closest('[data-i]').dataset.i].harga = F.bulat(i.value); keranjang(); });
    jenis(); metode(); keranjang();
    ctx.aksi({
      tambah: function (b) { tambah(b.dataset.id); },
      kurang: function (b) { var i = +b.closest('[data-i]').dataset.i, k = st.keranjang[i]; k.qty = Math.round((k.qty - 1) * 100) / 100; if (k.qty <= 0) st.keranjang.splice(i, 1); keranjang(); },
      lebih: function (b) { var k = st.keranjang[+b.closest('[data-i]').dataset.i]; if (k.qty + 1 > k.stok) return UI.toast('Stok ' + k.nama + ' tinggal ' + angkaTampil(k.stok) + '.', 'warn'); k.qty = Math.round((k.qty + 1) * 100) / 100; keranjang(); },
      kosongkan: function () { st.keranjang = []; el.querySelector('[data-bayar]').value = ''; keranjang(); },
      cepat: function (b) { el.querySelector('[data-bayar]').value = F.ribuan(Number(b.dataset.v)); kembali(); },
      bayar: function (btn) {
        if (!st.keranjang.length) return UI.toast('Keranjang masih kosong.', 'warn');
        var j = st.jenis, a = pil.nilai(), t = total(), bayar = st.metode === 'kas' ? (F.bulat(el.querySelector('[data-bayar]').value) || t) : t;
        if (j === 'anggota' && !a) { UI.toast('Pilih anggota pembeli.', 'warn'); return el.querySelector('[data-pilih-anggota] input').focus(); }
        if (bayar < t) return UI.toast('Uang dibayar kurang ' + F.rupiah(t - bayar) + '.', 'warn');
        var p = { tanggal: el.querySelector('[data-tgl-jual]').value || X.hariIni(), sumber_dana: st.metode, jenis_pembeli: j, anggota_id: a ? a.id : '', pembeli: el.querySelector('[data-nama-umum]').value, bayar: bayar, request_id: rid,
          item: st.keranjang.map(function (k) { return { barang_id: k.barang_id, qty: k.qty, harga: k.harga }; }) };
        UI.kerja(btn, function () { return T('gerai.jual', p); }).then(function (r) {
          st.keranjang = []; st.rid = X.rid(); st.anggota = null; ctx.st.kasir = st;
          Struk.tampil(r.id, { otomatis: true, ringkas: 'Tersimpan ' + e(r.no_nota) + ' · total ' + e(F.rupiah(r.total)) + (r.kembali > 0 ? ' · <b>kembali ' + e(F.rupiah(r.kembali)) + '</b>' : '') });
          R.muatUlang();
        }).catch(UI.galat);
      }
    });
  }

  var TAB_G = [['kasir', 'Kasir', 'shopping-cart'], ['penjualan', 'Penjualan', 'receipt'], ['barang', 'Barang & Stok', 'package'], ['pembelian', 'Pembelian', 'truck']];
  R.daftar('gerai', {
    judul: 'Gerai & Kasir', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { var t = q.tab || 'kasir'; return t === 'penjualan' ? [['gerai.list', { dari: q.dari || '', sampai: q.sampai || '', q: q.q || '', jenis_pembeli: q.jenis_pembeli || '', status: q.status || '', hal: Number(q.hal) || 1 }]] : t === 'pembelian' ? [['gerai.pembelian', { hal: Number(q.hal) || 1 }]] : [['barang.list', { q: '', semua: t === 'barang' }]]; },
    render: function (ctx) {
      var q = ctx.q, tab = TAB_G.map(function (x) { return x[0]; }).indexOf(q.tab) >= 0 ? q.tab : 'kasir';
      var kepala = X.kepala('Gerai & Kasir', 'Penjualan barang kepada anggota' + ' dengan HPP rata-rata, stok, dan struk.', (tab === 'kasir' ? '' : Ekspor.tombol()) + (tab === 'barang' ? '<button class="btn" data-a="barangBaru">' + ik('plus', 'kecil') + 'Barang Baru</button>' : '') + (tab === 'barang' || tab === 'pembelian' ? '<button class="btn primer" data-a="beli">' + ik('truck', 'kecil') + 'Pembelian Stok</button>' : ''));
      var tabs = '<div class="tab-garis">' + TAB_G.map(function (x) { return '<a href="#/gerai' + (x[0] === 'kasir' ? '' : '?tab=' + x[0]) + '" class="' + (x[0] === tab ? 'aktif' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>';
      if (tab === 'kasir') return Q('barang.list', { q: '' }).then(function (d) { if (ctx.basi()) return; ctx.el.innerHTML = kepala + tabs + '<div data-isi-tab></div>'; kasir(ctx, d); });
      if (tab === 'barang') {
        var pb = { q: q.q || '', kategori: q.kategori || '', kondisi: q.kondisi || '', semua: true };
        return Q('barang.list', pb).then(function (d) {
          if (ctx.basi()) return;
          var rk = d.rekap, beda = d.saldo_akun !== rk.nilai;
          ctx.el.innerHTML = kepala + tabs + '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Nilai persediaan', e(F.rupiah(rk.nilai)), 'boxes', beda ? '<span class="nilai-keluar">akun 1140 ' + e(F.rupiah(d.saldo_akun)) + '</span>' : 'cocok dengan akun 1140') + stat('Barang aktif', e(rk.n), 'package') + stat('Menipis', e(rk.menipis), 'triangle-alert', 'di bawah batas minimum') + stat('Habis / minus', e(rk.habis + rk.minus), 'circle-x', rk.minus ? '<span class="nilai-keluar">' + e(rk.minus) + ' minus — lakukan opname</span>' : '') + '</div>' +
            (beda ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('scale') + '<div class="tumbuh">Nilai barang berbeda ' + e(F.rupiah(d.saldo_akun - rk.nilai)) + ' dari akun 1140 — ada persediaan yang dicatat tanpa rincian barang. Cek <a href="#/rekonsiliasi?kode=1140">Rekonsiliasi</a>.</div></div>' : '') +
            '<div class="kartu masuk-3"><div class="saring">' + X.cari('Cari nama, kode, kategori…', pb.q) + X.pilihan('kondisi', [['', 'Semua kondisi'], ['perhatian', 'Perlu perhatian'], ['menipis', 'Menipis'], ['habis', 'Habis']], pb.kondisi, 'Kondisi') + (d.kategori.length ? X.pilihan('kategori', [['', 'Semua kategori']].concat(d.kategori.map(function (k) { return [k, k]; })), pb.kategori, 'Kategori') : '') + '</div>' +
            (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Kode</th><th style="min-width:180px">Barang</th><th class="uang">Stok</th><th class="uang">HPP rata-rata</th><th class="uang">Harga jual</th><th class="uang">Nilai</th><th>Kondisi</th></tr></thead><tbody>' +
              d.baris.map(function (b, i) { return '<tr class="klik' + (b.aktif ? '' : ' redup-baris') + '" data-i="' + i + '"><td data-l="Kode"><span class="angka">' + e(b.kode) + '</span></td><td class="utama-m" data-l="Barang"><b class="kecil" style="display:block">' + e(b.nama) + '</b><small class="redup">' + e([b.kategori, b.satuan].filter(Boolean).join(' · ')) + '</small></td><td class="uang" data-l="Stok"><b>' + e(angkaTampil(b.stok)) + '</b></td><td class="uang" data-l="HPP">' + X.rp(b.hpp_rata) + '</td><td class="uang" data-l="Harga">' + X.rp(b.harga_jual) + (b.margin != null ? '<small class="redup" style="display:block">margin ' + e(angkaTampil(b.margin)) + '%</small>' : '') + '</td><td class="uang" data-l="Nilai">' + X.rp(b.nilai) + '</td><td data-l="Kondisi">' + badge(KONDISI, b.kondisi) + '</td></tr>'; }).join('') +
              '</tbody></table></div>' : UI.kosong('Belum ada barang', 'Tambah barang lalu catat pembelian stok atau stok awal.', '<button class="btn primer" data-a="barangBaru">' + ik('plus', 'kecil') + 'Barang Baru</button>', 'package')) + '</div>';
          X.pasangSaring(ctx);
          ctx.on('click', 'tr[data-i]', function (tr) { detailBarang(d.baris[+tr.dataset.i]); });
          ctx.aksi({ barangBaru: function () { formBarang(null); }, beli: function () { formBeli(d.baris.filter(function (b) { return b.aktif; }).map(function (b) { return { id: b.id, nama: b.nama, satuan: b.satuan }; })); },
            ekspor: function (b) { var sub = 'Per ' + F.tanggal(X.hariIni(), 'panjang'), t = { judul: 'Daftar Barang & Stok Gerai', kolom: [{ l: 'Kode', lebar: 10 }, { l: 'Barang', lebar: 28 }, { l: 'Kategori', lebar: 14 }, { l: 'Satuan', lebar: 8 }, { l: 'Stok', lebar: 8 }, { l: 'HPP rata-rata', uang: 1 }, { l: 'Harga jual', uang: 1 }, { l: 'Nilai', uang: 1 }],
              baris: d.baris.map(function (x) { return [x.kode, x.nama, x.kategori, x.satuan, x.stok, x.hpp_rata, x.harga_jual, x.nilai]; }), total: ['', '', '', '', '', '', 'Total', rk.nilai] };
              Ekspor.menu(b, { excel: function () { return Ekspor.excel('Barang gerai ' + X.hariIni(), [{ nama: 'Barang', judul: [t.judul, sub], kolom: t.kolom, baris: t.baris, total: t.total }]); }, pdf: function () { return Ekspor.pdf({ judul: t.judul.toUpperCase(), sub: sub, kolom: t.kolom, baris: t.baris, total: t.total }); } }); } });
        });
      }
      if (tab === 'pembelian') {
        return Promise.all([Q('gerai.pembelian', { hal: Number(q.hal) || 1 }), Q('barang.list', { q: '' })]).then(function (h) {
          if (ctx.basi()) return; var d = h[0], brg = h[1].baris.filter(function (b) { return b.aktif; }).map(function (b) { return { id: b.id, nama: b.nama, satuan: b.satuan }; });
          ctx.el.innerHTML = kepala + tabs + '<div class="kartu masuk-2">' + (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>Bukti</th><th style="min-width:200px">Barang</th><th>Pemasok</th><th class="uang">Total</th><th>Status</th></tr></thead><tbody>' +
            d.baris.map(function (x, i) { var batal = x.status !== 'aktif'; return '<tr class="' + (x.bukti_id ? 'klik' : '') + (batal ? ' redup-baris' : '') + '" data-i="' + i + '"><td data-l="Tanggal">' + X.tgl(x.tanggal) + '</td><td data-l="Bukti"><span class="angka' + (batal ? ' coret' : '') + '">' + e(x.no_bukti) + '</span></td><td class="utama-m" data-l="Barang">' + x.item.map(function (it) { return '<small style="display:block">' + e(it.nama) + ' · ' + e(angkaTampil(it.qty)) + ' ' + e(it.satuan) + ' @ ' + e(F.rupiah(it.harga)) + '</small>'; }).join('') + '</td><td data-l="Pemasok">' + e(x.pemasok || '—') + '</td><td class="uang" data-l="Total"><b>' + X.rp(x.total) + '</b></td><td data-l="Status">' + X.status(batal ? 'dibatalkan' : 'aktif', batal ? 'Dibatalkan' : 'Sah') + '</td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="4">Total (sah)</td><td class="uang">' + X.rp(d.total_nilai) + '</td><td></td></tr></tfoot></table></div>' : UI.kosong('Belum ada pembelian', 'Catat pembelian stok dari pemasok, atau stok awal sebelum pembukuan.', '<button class="btn primer" data-a="beli">' + ik('truck', 'kecil') + 'Pembelian Stok</button>', 'truck')) +
            '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' pembelian</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
          X.pasangSaring(ctx);
          ctx.on('click', 'tr[data-i]', function (tr) { var x = d.baris[+tr.dataset.i]; if (x.bukti_id) W.DetailBukti(x.bukti_id); });
          ctx.aksi({ beli: function () { formBeli(brg); }, ekspor: function (b) {
            var sub = 'Per ' + F.tanggal(X.hariIni(), 'panjang'), rows = []; d.baris.forEach(function (x) { x.item.forEach(function (it) { rows.push([F.tanggal(x.tanggal), x.no_bukti, x.pemasok, it.nama, it.qty, it.harga, it.nilai]); }); });
            var t = { judul: 'Pembelian Stok Gerai', kolom: [{ l: 'Tanggal', lebar: 12 }, { l: 'Bukti', lebar: 12 }, { l: 'Pemasok', lebar: 22 }, { l: 'Barang', lebar: 26 }, { l: 'Jumlah', lebar: 8 }, { l: 'Harga', uang: 1 }, { l: 'Nilai', uang: 1 }], baris: rows, total: ['', '', '', '', '', 'Total', d.total_nilai] };
            Ekspor.menu(b, { excel: function () { return Ekspor.excel('Pembelian gerai ' + X.hariIni(), [{ nama: 'Pembelian', judul: [t.judul, sub], kolom: t.kolom, baris: t.baris, total: t.total }]); }, pdf: function () { return Ekspor.pdf({ judul: t.judul.toUpperCase(), sub: sub, kolom: t.kolom, baris: t.baris, total: t.total }); } });
          } });
        });
      }
      var pj = { dari: q.dari || '', sampai: q.sampai || '', q: q.q || '', jenis_pembeli: q.jenis_pembeli || '', status: q.status || '', hal: Number(q.hal) || 1 };
      return Q('gerai.list', pj).then(function (d) {
        if (ctx.basi()) return;
        var r = d.rekap;
        ctx.el.innerHTML = kepala + tabs + '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Hari ini', e(F.rupiah(d.hari_ini.total)), 'receipt', e(d.hari_ini.n) + ' transaksi') + stat('Bulan ini', e(F.rupiah(d.bulan_ini.total)), 'calendar', e(d.bulan_ini.n) + ' transaksi') +
          stat('Laba kotor bulan ini', e(F.rupiah(d.bulan_ini.total - d.bulan_ini.hpp)), 'trending-up', 'penjualan − HPP') + stat('Periode dipilih', e(F.rupiah(r.total)), 'store', e(r.n) + ' transaksi · anggota ' + e(F.rupiah(r.anggota)) + (r.umum ? ' · umum ' + e(F.rupiah(r.umum)) : '')) + '</div>' +
          '<div class="kartu masuk-3"><div class="saring saring-lap">' + X.barRentang(d, [['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['tahun', 'Tahun buku ini']]) + '</div><div class="saring">' + X.cari('Cari nomor nota atau pembeli…', pj.q) + X.pilihan('jenis_pembeli', [['', 'Semua pembeli'], ['anggota', 'Anggota'], ['umum', 'Umum']], pj.jenis_pembeli, 'Pembeli') + X.pilihan('status', [['', 'Semua status'], ['aktif', 'Sah'], ['dibatalkan', 'Dibatalkan']], pj.status, 'Status') + '</div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Waktu</th><th>Nota</th><th style="min-width:160px">Pembeli</th><th class="uang">Barang</th><th class="uang">Total</th><th>Bayar</th><th>Status</th></tr></thead><tbody>' +
            d.baris.map(function (x, i) { var batal = x.status !== 'aktif'; return '<tr class="klik' + (batal ? ' redup-baris' : '') + '" data-i="' + i + '"><td data-l="Waktu"><span class="sel-tumpuk">' + X.tgl(x.tanggal) + '<small class="redup">' + e(F.jam(x.waktu)) + '</small></span></td><td data-l="Nota"><span class="angka' + (batal ? ' coret' : '') + '">' + e(x.no_nota) + '</span></td><td class="utama-m" data-l="Pembeli"><b class="kecil">' + e(x.pembeli) + '</b>' + (x.jenis_pembeli === 'umum' ? ' <span class="badge">Umum</span>' : '') + '</td><td class="uang" data-l="Barang">' + e(x.n_item) + '</td><td class="uang" data-l="Total"><b>' + X.rp(x.total) + '</b></td><td data-l="Bayar">' + X.sumber(x.sumber_dana) + '</td><td data-l="Status">' + X.status(batal ? 'dibatalkan' : 'aktif', batal ? 'Dibatalkan' : 'Sah') + '</td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="4">Total sah (periode)</td><td class="uang">' + X.rp(r.total) + '</td><td colspan="2"></td></tr></tfoot></table></div>' : UI.kosong('Belum ada penjualan', 'Penjualan dari tab Kasir tampil di sini.', '<a class="btn primer" href="#/gerai">' + ik('shopping-cart', 'kecil') + 'Buka Kasir</a>', 'receipt')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' penjualan</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx); X.pasangRentang(ctx);
        ctx.on('click', 'tr[data-i]', function (tr) { detailJual(d.baris[+tr.dataset.i].id); });
        ctx.aksi({ ekspor: function (b) {
          var semua = function () { return Q('gerai.list', Object.assign({}, pj, { dari: d.dari, sampai: d.sampai, semua: true }), { paksa: true }); }, sub = F.tanggal(d.dari, 'panjang') + ' – ' + F.tanggal(d.sampai, 'panjang');
          var bentuk = function (s) { return { judul: 'Penjualan Gerai', kolom: [{ l: 'Tanggal', lebar: 12 }, { l: 'Nota', lebar: 12 }, { l: 'Pembeli', lebar: 26 }, { l: 'Jenis', lebar: 9 }, { l: 'Bayar', lebar: 9 }, { l: 'Total', uang: 1 }, { l: 'HPP', uang: 1 }, { l: 'Laba kotor', uang: 1 }],
            baris: s.baris.filter(function (x) { return x.status === 'aktif'; }).map(function (x) { return [F.tanggal(x.tanggal), x.no_nota, x.pembeli, x.jenis_pembeli, x.sumber_dana === 'bank' ? 'Transfer' : 'Tunai', x.total, x.hpp, x.total - x.hpp]; }), total: ['', '', '', '', 'Jumlah', s.rekap.total, s.rekap.hpp, s.rekap.total - s.rekap.hpp] }; };
          Ekspor.menu(b, { excel: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.excel('Penjualan gerai ' + d.dari + ' ' + d.sampai, [{ nama: 'Penjualan', judul: [t.judul, sub], kolom: t.kolom, baris: t.baris, total: t.total }]); }); },
            pdf: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: t.judul.toUpperCase(), sub: sub, kolom: t.kolom, baris: t.baris, total: t.total }); }); } });
        } });
      });
    }
  });
})(window, document);
