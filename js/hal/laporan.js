/* =====================================================================
 * SIM KDKMP — Laporan (PRD 5.9, 5.10; LKP K.64SPK14.048.2 & .039.2)
 * Laporan Keuangan (PHU, Posisi, Perubahan Ekuitas, Arus Kas, CALK, uji
 * keterkaitan), Penyesuaian & Neraca Lajur, Likuiditas, Tutup Buku.
 * Pengurus: baca Laporan Keuangan & Likuiditas (server tetap memeriksa).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var TAB = [['phu', 'Hasil Usaha'], ['posisi', 'Posisi Keuangan'], ['ekuitas', 'Perubahan Ekuitas'], ['aruskas', 'Arus Kas'], ['calk', 'CALK'], ['uji', 'Uji Keterkaitan']];
  var JUDUL = { phu: 'Laporan Perhitungan Hasil Usaha', posisi: 'Laporan Posisi Keuangan', ekuitas: 'Laporan Perubahan Ekuitas', aruskas: 'Laporan Arus Kas', calk: 'Catatan atas Laporan Keuangan', uji: 'Uji Keterkaitan Antarlaporan' };
  function bendahara() { return Sesi.me && Sesi.me.role === 'bendahara'; }
  function rentangQ(q) { var r = X.presetRentang('tahun'); return { dari: q.dari || r.dari, sampai: q.sampai || r.sampai }; }
  function stat(label, nilai, ikon, sub, kelas) { return '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">' + e(label) + '</span><span class="ikon-kotak ' + (kelas || '') + '">' + ik(ikon) + '</span></div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }
  function periodeTeks(d) { return F.tanggal(d.dari, 'panjang') + ' – ' + F.tanggal(d.sampai, 'panjang'); }

  function lembarExcel(d) {
    var sub = 'Periode ' + periodeTeks(d), dua = [{ l: 'Pos', lebar: 46 }, { l: 'Rupiah', uang: 1 }];
    var rows = function (b) { return b.map(function (r) { return { sel: [r.label, r.nilai == null ? '' : r.nilai], k: r.k || '' }; }); };
    var ek = d.ekuitas;
    return [
      { nama: 'Hasil Usaha', judul: [JUDUL.phu, sub], kolom: dua, baris: rows(d.phu.baris) },
      { nama: 'Posisi Keuangan', judul: [JUDUL.posisi, 'Per ' + F.tanggal(d.sampai, 'panjang')], kolom: dua, baris: rows(d.posisi.baris) },
      { nama: 'Perubahan Ekuitas', judul: [JUDUL.ekuitas, sub], kolom: [{ l: 'Keterangan', lebar: 32 }].concat(ek.kolom.map(function (k) { return { l: k.label, uang: 1 }; })), baris: ek.baris.map(function (r) { return { sel: [r.label].concat(r.nilai), k: r.k || '' }; }) },
      { nama: 'Arus Kas', judul: [JUDUL.aruskas + ' (metode langsung)', sub], kolom: [{ l: 'Kegiatan', lebar: 46 }, { l: 'Rupiah', uang: 1 }], baris: rows(d.aruskas.baris) },
      { nama: 'CALK', judul: [JUDUL.calk, sub], kolom: [{ l: 'Bagian', lebar: 30 }, { l: 'Isi', lebar: 110 }], baris: d.calk.map(function (c) { return [c.bagian + '. ' + c.judul, c.isi]; }) },
      { nama: 'Uji Keterkaitan', judul: [JUDUL.uji, sub], kolom: [{ l: 'Uji', lebar: 60 }, { l: 'Nilai 1', uang: 1 }, { l: 'Nilai 2', uang: 1 }, { l: 'Cocok?', lebar: 10 }], baris: d.uji.map(function (u) { return [u.no + '. ' + u.uji, u.nilai1, u.nilai2, u.cocok ? 'Ya' : 'Tidak']; }) }
    ];
  }

  /* ================= Laporan Keuangan ================= */
  R.daftar('laporan', {
    judul: 'Laporan Keuangan', kerangka: 'tabel', peran: ['bendahara', 'pengurus'],
    muat: function (q) { return [['lap.keuangan', rentangQ(q)]]; },
    render: function (ctx) {
      var q = ctx.q, r = rentangQ(q), tab = TAB.some(function (t) { return t[0] === q.tab; }) ? q.tab : 'phu';
      return Q('lap.keuangan', r).then(function (d) {
        if (ctx.basi()) return;
        var lolos = d.uji.filter(function (u) { return u.cocok; }).length, refRentang = d.dari + '|' + d.sampai;
        var isi = '';
        if (tab === 'phu') isi = X.tabelLap(d.phu.baris, { klik: bendahara() });
        else if (tab === 'posisi') isi = X.tabelLap(d.posisi.baris, { klik: bendahara() });
        else if (tab === 'aruskas') isi = X.tabelLap(d.aruskas.baris, { klik: bendahara(), kolom: 'Kegiatan' }) + '<p class="mini redup pad">Metode langsung. Klasifikasi mengikuti penanda kelompok arus kas pada tiap akun (Pengaturan → Akun). Mutasi Kas ↔ Bank dan transaksi yang dibatalkan tidak dihitung.</p>';
        else if (tab === 'ekuitas') isi = '<div class="tabel-wadah"><table class="tabel tabel-lebar matriks"><thead><tr><th>Keterangan</th>' + d.ekuitas.kolom.map(function (k) { return '<th>' + e(k.label) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          d.ekuitas.baris.map(function (b) { return '<tr class="' + (b.k || '') + '"><td>' + e(b.label) + '</td>' + b.nilai.map(function (v) { return '<td>' + e(F.akun(v)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
        else if (tab === 'calk') isi = d.calk.map(function (c) {
          return '<div class="calk-bagian" data-bagian="' + c.bagian + '"><h3>' + e(c.bagian + '. ' + c.judul) + (c.disunting ? ' <span class="badge">disunting</span>' : ' <span class="badge utama">draf otomatis</span>') +
            (bendahara() ? '<span class="tumbuh"></span><button class="btn kecil hantu" data-a="suntingCalk" data-b="' + c.bagian + '">' + ik('pencil', 'kecil') + 'Sunting</button>' : '') + '</h3><p data-teks>' + e(c.isi) + '</p></div>';
        }).join('');
        else isi = d.uji.map(function (u) {
          return '<div class="uji-item"><span style="color:var(--' + (u.cocok ? 'success' : 'danger') + ')">' + ik(u.cocok ? 'circle-check' : 'circle-x') + '</span><span class="kecil"><b>Uji ' + u.no + '.</b> ' + e(u.uji) + (u.cocok ? '' : '<span class="mini nilai-keluar" style="display:block">Selisih ' + e(F.rupiah(u.selisih)) + '</span>') + '</span>' +
            '<span class="nilai-uji">' + e(F.rupiah(u.nilai1)) + '<br><span class="redup">' + e(F.rupiah(u.nilai2)) + '</span></span></div>';
        }).join('');
        ctx.el.innerHTML = X.kepala('Laporan Keuangan', 'Disusun dari jurnal dan penyesuaian, untuk periode apa pun. Dasar penyusunan mengikuti Pengaturan (bawaan SAK EMKM).',
          Ekspor.tombol() + (tab !== 'uji' ? '<button class="btn" data-a="pdf">' + ik('file-down', 'kecil') + 'PDF</button><button class="btn primer" data-a="cetak">' + ik('printer', 'kecil') + 'Cetak</button>' : '')) +
          '<div class="banner ' + (d.uji_lolos ? 'sukses' : 'bahaya') + ' masuk-2" style="margin-bottom:var(--celah)">' + ik(d.uji_lolos ? 'shield-check' : 'triangle-alert') + '<div class="tumbuh"><b>' + lolos + ' dari 5 uji keterkaitan cocok.</b> ' + (d.uji_lolos ? 'Laporan saling terhubung dengan benar.' : 'Laporan tetap dapat dilihat, tetapi dicetak dengan peringatan pada kop.') +
          ' Tahun buku ' + e(d.tahun_buku) + ': ' + (d.status_periode === 'ditutup' ? 'sudah ditutup.' : 'masih terbuka.') + '</div>' + (d.uji_lolos ? '' : '<a class="btn kecil" href="#/laporan' + X.qs({ dari: d.dari, sampai: d.sampai, tab: 'uji' }) + '">Lihat uji</a>') + '</div>' +
          '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('SHU sebelum pajak', e(F.rupiah(d.phu.shu)), 'trending-up', 'Partisipasi bruto ' + e(F.rupiah(d.phu.bruto))) + stat('Total aset', e(F.rupiah(d.posisi.total_aset)), 'archive', 'per ' + e(F.tanggal(d.sampai))) +
          stat('Total ekuitas', e(F.rupiah(d.posisi.total_ekuitas)), 'scale', 'Liabilitas ' + e(F.rupiah(d.posisi.total_liabilitas))) + stat('Kas dan setara kas', e(F.rupiah(d.posisi.kas)), 'wallet', 'Arus kas bersih ' + e(F.rupiah(d.aruskas.kenaikan))) + '</div>' +
          '<div class="kartu masuk-3"><div class="saring">' + X.barRentang(d) + '</div>' +
          '<div class="tab-garis" style="padding:0 18px;margin-bottom:0">' + TAB.map(function (t) { return '<a href="#/laporan' + X.qs({ dari: d.dari, sampai: d.sampai, tab: t[0] }) + '" class="' + (t[0] === tab ? 'aktif' : '') + '">' + e(t[1]) + (t[0] === 'uji' && !d.uji_lolos ? '<span class="hitung">' + (5 - lolos) + '</span>' : '') + '</a>'; }).join('') + '</div>' +
          '<div class="lap-kop"><div><h2>' + e(JUDUL[tab]) + '</h2><p>' + e(d.profil.nama) + ' · ' + (tab === 'posisi' ? 'Per ' + e(F.tanggal(d.sampai, 'panjang')) : 'Periode ' + e(periodeTeks(d))) + '</p></div>' +
          (tab === 'phu' || tab === 'posisi' || tab === 'aruskas' ? '<span class="mini redup">Angka dalam Rupiah · negatif dalam kurung</span>' : '') + '</div>' + isi + '</div>';
        X.pasangRentang(ctx);
        ctx.on('click', 'tr[data-kode]', function (tr) { R.ke('buku-besar' + X.qs({ kode: tr.dataset.kode, dari: d.dari, sampai: d.sampai })); });
        ctx.aksi({
          cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_' + tab, refRentang); }).catch(function () { }); },
          pdf: function (b) { UI.kerja(b, function () { return Cetak.pdf('lap_' + tab, refRentang); }).catch(function () { }); },
          ekspor: function (b) {
            Ekspor.menu(b, { excel: function () { return Ekspor.excel('Laporan Keuangan ' + d.dari + ' sd ' + d.sampai, lembarExcel(d)); }, pdf: function () { return Cetak.cetak('lap_' + (tab === 'uji' ? 'phu' : tab), refRentang); }, pdfLabel: 'Cetak laporan ini' });
          },
          suntingCalk: function (b) {
            var no = Number(b.dataset.b), c = d.calk.filter(function (x) { return x.bagian === no; })[0], box = ctx.el.querySelector('[data-bagian="' + no + '"]');
            box.innerHTML = '<h3>' + e(c.bagian + '. ' + c.judul) + '</h3><textarea class="inp" data-isi maxlength="2000">' + e(c.isi) + '</textarea>' +
              '<div class="baris bungkus" style="gap:8px;margin-top:10px"><button class="btn primer kecil" data-a="simpanCalk" data-b="' + no + '">' + ik('check', 'kecil') + 'Simpan</button><button class="btn kecil" data-a="drafCalk" data-b="' + no + '">' + ik('rotate-ccw', 'kecil') + 'Kembalikan ke draf otomatis</button><button class="btn kecil hantu" data-a="batalCalk">Batal</button></div>';
            box.querySelector('textarea').focus();
          },
          simpanCalk: function (b) { var no = Number(b.dataset.b), isiT = ctx.el.querySelector('[data-bagian="' + no + '"] textarea').value; UI.kerja(b, function () { return T('calk.simpan', { tahun_buku: d.tahun_buku, bagian: no, isi: isiT }); }).then(function () { UI.toast('CALK bagian ' + no + ' tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); },
          drafCalk: function (b) { var no = Number(b.dataset.b); UI.kerja(b, function () { return T('calk.simpan', { tahun_buku: d.tahun_buku, bagian: no, kembalikan: true }); }).then(function () { UI.toast('Kembali ke draf otomatis.', 'ok'); R.muatUlang(); }).catch(function () { }); },
          batalCalk: function () { R.muatUlang(); }
        });
      });
    }
  });

  /* ================= Penyesuaian & Neraca Lajur ================= */
  R.daftar('penyesuaian', {
    judul: 'Penyesuaian & Neraca Lajur', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['penyesuaian.data', { tahun: Number(q.tahun) || 0 }]]; },
    render: function (ctx) {
      var q = ctx.q;
      return Q('penyesuaian.data', { tahun: Number(q.tahun) || 0 }).then(function (p) {
        if (ctx.basi()) return;
        var rg = { dari: p.mulai, sampai: p.selesai };
        return Q('lap.neracaLajur', rg).then(function (n) {
          if (ctx.basi()) return;
          var ps = p.penyisihan, ditutup = p.status_periode === 'ditutup', t = n.total;
          var kartuKeadaan = function (ikon, judul, isi, aksi, ok) { return '<section class="kartu pad"><div class="baris" style="gap:12px;align-items:flex-start"><span class="ikon-kotak ' + (ok ? 'sukses' : '') + '">' + ik(ikon) + '</span><div class="tumbuh" style="min-width:0"><h2 style="font-size:.9375rem">' + e(judul) + '</h2>' + isi + '</div></div>' + (aksi ? '<div style="margin-top:12px">' + aksi + '</div>' : '') + '</section>'; };
          ctx.el.innerHTML = X.kepala('Penyesuaian & Neraca Lajur', 'Jurnal penyesuaian akhir periode (Bukti Memorial kelompok Penyesuaian) dan neraca lajur sebelum–sesudah penyesuaian.',
            '<select class="inp" data-tahun aria-label="Tahun buku" style="width:auto">' + p.tahun_list.map(function (th) { return '<option value="' + th + '"' + (th === p.tahun ? ' selected' : '') + '>Tahun buku ' + th + '</option>'; }).join('') + '</select>',
            '<a href="#/laporan">Laporan</a>' + ik('chevron-right', 'kecil') + '<span>Penyesuaian & Neraca Lajur</span>') +
            (ditutup ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('lock') + '<div class="tumbuh">Tahun buku ' + e(p.tahun) + ' sudah ditutup. Penyesuaian baru memerlukan Buka Kembali di menu Tutup Buku.</div><a class="btn kecil" href="#/tutup-buku">Tutup Buku</a></div>' : '') +
            '<div class="label-grup masuk-2" style="margin:0 0 10px">Keadaan per ' + e(F.tanggal(p.selesai, 'panjang')) + '</div><div class="grid g3 masuk-2" style="margin-bottom:var(--celah)">' +
            kartuKeadaan('percent', 'Penyisihan kerugian piutang', '<p class="kecil redup" style="margin:4px 0 8px">' + e(String(ps.pct).replace('.', ',')) + '% × sisa piutang ' + X.rp(ps.sisa_piutang) + ' = ' + X.rp(ps.target) + '. Penyisihan yang sudah ada ' + X.rp(ps.penyisihan_ada) + ' (A-10).</p>' +
              (ps.usulan ? '<b class="kecil">Usulan: ' + (ps.usulan > 0 ? 'Debit 6300 / Kredit 1131 ' : 'Debit 1131 / Kredit 6300 ') + X.rp(Math.abs(ps.usulan)) + '</b>' : '<span class="badge sukses">' + ik('circle-check') + 'Sudah sesuai</span>'),
              ps.usulan && !ditutup && ps.ada_akun ? '<button class="btn primer kecil" data-a="penyisihan">' + ik('check', 'kecil') + 'Catat penyesuaian ' + e(F.rupiah(Math.abs(ps.usulan))) + '</button>' : '', !ps.usulan) +
            kartuKeadaan('droplets', 'Bunga simpanan sukarela terutang', '<p class="kecil redup" style="margin:4px 0 8px">Dari daftar simpanan sukarela anggota (fitur bunga otomatis belum aktif). Utang bunga tercatat saat ini ' + X.rp(p.bunga.utang_bunga) + '.</p>' +
              (ditutup ? '' : '<div class="grup-inp" style="max-width:260px"><span class="awalan">Rp</span><input class="inp uang-inp" data-bunga inputmode="numeric" placeholder="0" aria-label="Bunga terutang"></div>'),
              ditutup || !p.bunga.ada_akun ? '' : '<button class="btn kecil" data-a="bunga">' + ik('check', 'kecil') + 'Catat bunga terutang</button>') +
            kartuKeadaan('notebook-pen', 'Penyesuaian lain', '<p class="kecil redup" style="margin:4px 0 0">Penyesuaian di luar dua keadaan di atas dicatat lewat Jurnal Umum dengan kelompok Penyesuaian, lengkap dengan dokumen sumbernya.</p>', ditutup ? '' : '<button class="btn kecil" data-a="manual">' + ik('plus', 'kecil') + 'Jurnal penyesuaian</button>') + '</div>' +
            '<section class="kartu masuk-3" style="margin-bottom:var(--celah)"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Jurnal penyesuaian tahun ' + e(p.tahun) + '</h2><p>' + e(p.bukti.length) + ' bukti</p></div></div>' +
            (p.bukti.length ? '<div class="tabel-wadah"><table class="tabel responsif"><tbody>' + p.bukti.map(function (b) { var batal = b.status !== 'posted'; return '<tr class="klik' + (batal ? ' redup-baris' : '') + '" data-id="' + e(b.id) + '"><td data-l="Tanggal">' + X.tgl(b.tanggal) + '</td><td data-l="Bukti"><span class="angka' + (batal ? ' coret' : '') + '">' + e(b.no_bukti) + '</span></td><td class="utama-m" data-l="Uraian"><span class="kecil">' + e(b.uraian) + '</span></td><td class="uang" data-l="Jumlah">' + X.rp(b.total) + '</td></tr>'; }).join('') + '</tbody></table></div>'
              : '<div class="pad">' + UI.kosong('Belum ada jurnal penyesuaian', 'Catat keadaan di atas sebelum menyusun laporan akhir tahun.', '', 'notebook-pen') + '</div>') + '</section>' +
            '<section class="kartu masuk-3"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Neraca Lajur</h2><p>' + e(periodeTeks(rg)) + '</p></div><div class="baris" style="gap:8px">' + Ekspor.tombol() + '<button class="btn" data-a="cetakLajur">' + ik('printer', 'kecil') + 'Cetak</button></div></div>' +
            '<div class="banner ' + (n.seimbang ? 'sukses' : 'bahaya') + '" style="margin:0 18px 12px">' + ik(n.seimbang ? 'scale' : 'triangle-alert') + '<div class="tumbuh">' + (n.seimbang ? 'Seimbang' : 'Tidak seimbang') + ' · sesudah penyesuaian Debit ' + X.rp(t.ad) + ' = Kredit ' + X.rp(t.ak) + ' · SHU ' + X.rp(n.shu) + '</div></div>' +
            '<div class="tabel-wadah" style="max-height:70vh"><table class="tabel tabel-lebar matriks"><thead><tr><th>Akun</th><th>Sebelum D</th><th>Sebelum K</th><th>Penyesuaian D</th><th>Penyesuaian K</th><th>Sesudah D</th><th>Sesudah K</th></tr></thead><tbody>' +
            n.baris.map(function (b) { var v = function (x) { return x ? e(F.ribuan(x)) : '<span class="redup">—</span>'; }; return '<tr' + (b.pd || b.pk ? ' class="sorot-baris"' : '') + '><td><b class="angka">' + e(b.kode) + '</b> ' + e(b.nama) + '</td><td>' + v(b.sd) + '</td><td>' + v(b.sk) + '</td><td>' + v(b.pd) + '</td><td>' + v(b.pk) + '</td><td>' + v(b.ad) + '</td><td>' + v(b.ak) + '</td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td>Jumlah</td><td>' + e(F.ribuan(t.sd)) + '</td><td>' + e(F.ribuan(t.sk)) + '</td><td>' + e(F.ribuan(t.pd)) + '</td><td>' + e(F.ribuan(t.pk)) + '</td><td>' + e(F.ribuan(t.ad)) + '</td><td>' + e(F.ribuan(t.ak)) + '</td></tr></tfoot></table></div></section>';
          ctx.on('change', '[data-tahun]', function (s) { X.saring(ctx, { tahun: s.value }); });
          ctx.on('click', 'tr[data-id]', function (tr) { W.DetailBukti(tr.dataset.id); });
          function posting(btn, jenis, nominal, judul) {
            UI.konfirmasi({ judul: judul, pesan: 'Dibuat Bukti Memorial kelompok Penyesuaian bertanggal ' + F.tanggal(p.selesai, 'panjang') + '.', ok: 'Catat' }).then(function (y) {
              if (y) UI.kerja(btn, function () { return T('penyesuaian.posting', { jenis: jenis, tahun: p.tahun, nominal: nominal, persetujuan_lengkap: true, request_id: X.rid() }); }).then(function (r) { UI.toast('Penyesuaian tercatat: ' + r.no_bukti + ' (' + F.rupiah(r.total) + ').', 'ok'); R.muatUlang(); }).catch(function () { });
            });
          }
          ctx.aksi({
            penyisihan: function (b) { posting(b, 'penyisihan', 0, 'Catat penyisihan kerugian piutang ' + F.rupiah(Math.abs(ps.usulan)) + '?'); },
            bunga: function (b) { var v = F.bulat(ctx.el.querySelector('[data-bunga]').value); if (!v) return UI.toast('Isi bunga yang terutang.', 'warn'); posting(b, 'bunga', v, 'Catat bunga simpanan terutang ' + F.rupiah(v) + '?'); },
            manual: function () { W.FormJurnal({ kelompok: 'penyesuaian', tanggal: p.selesai }); },
            cetakLajur: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_lajur', rg.dari + '|' + rg.sampai); }).catch(function () { }); },
            ekspor: function (b) {
              Ekspor.menu(b, { excel: function () { return Ekspor.excel('Neraca Lajur ' + p.tahun, [{ nama: 'Neraca Lajur', judul: ['Neraca Lajur', 'Periode ' + periodeTeks(rg)], kolom: [{ l: 'Kode', lebar: 8 }, { l: 'Akun', lebar: 32 }, { l: 'Sebelum D', uang: 1 }, { l: 'Sebelum K', uang: 1 }, { l: 'Penyesuaian D', uang: 1 }, { l: 'Penyesuaian K', uang: 1 }, { l: 'Sesudah D', uang: 1 }, { l: 'Sesudah K', uang: 1 }],
                baris: n.baris.map(function (x) { return [x.kode, x.nama, x.sd, x.sk, x.pd, x.pk, x.ad, x.ak]; }), total: ['', 'Jumlah', t.sd, t.sk, t.pd, t.pk, t.ad, t.ak] }]); }, pdf: function () { return Cetak.pdf('lap_lajur', rg.dari + '|' + rg.sampai); }, pdfLabel: 'PDF' });
            }
          });
        });
      });
    }
  });

  /* ================= Likuiditas ================= */
  R.daftar('likuiditas', {
    judul: 'Likuiditas', kerangka: 'tabel', peran: ['bendahara', 'pengurus'],
    muat: function (q) { return [['likuiditas.data', { per: q.per || X.hariIni() }]]; },
    render: function (ctx) {
      var q = ctx.q, boleh = bendahara();
      return Q('likuiditas.data', { per: q.per || X.hariIni() }).then(function (d) {
        if (ctx.basi()) return;
        var r = d.rekap, k = d.kebijakan, lp = d.laporan;
        var kartuRasio = function (nama, rumus, x) {
          var v = x.nilai, aman = x.status === 'aman', lebar = v == null ? 0 : Math.min(100, v / (x.batas * 4) * 100), posBatas = Math.min(100, 25);
          return '<div class="kartu pad rasio-kartu"><div class="baris antara"><span class="lbl-stat">' + e(nama) + '</span>' + (v == null ? '<span class="badge">—</span>' : '<span class="badge ' + (aman ? 'sukses' : 'bahaya') + '">' + (aman ? 'Di atas batas' : 'Di bawah batas') + '</span>') + '</div>' +
            '<div class="angka-besar">' + (v == null ? '—' : e(F.persen(v, 2))) + '</div><div class="rasio-bar" aria-hidden="true"><i style="width:' + lebar + '%;background:var(--' + (aman ? 'color-primary' : 'danger') + ')"></i><span class="batas" style="left:' + posBatas + '%"></span></div>' +
            '<span class="mini redup">' + e(rumus) + ' · batas &gt; ' + e(String(x.batas).replace('.', ',')) + '%</span><span class="kecil">' + e(x.kesimpulan) + '</span></div>';
        };
        var baris = function (l, v, kuat) { return '<tr' + (kuat ? ' class="sub"' : '') + '><td' + (kuat ? '' : ' class="pos"') + '>' + e(l) + '</td><td class="uang">' + (typeof v === 'string' ? v : e(F.rupiah(v))) + '</td></tr>'; };
        var teks = function (k2, label, nilai, ph) { return '<div class="fld"><label for="f-' + k2 + '">' + e(label) + '</label>' + (boleh ? '<textarea class="inp" id="f-' + k2 + '" name="' + k2 + '" rows="2" maxlength="600" placeholder="' + e(ph || '') + '">' + e(nilai || '') + '</textarea>' : '<p class="kecil">' + e(nilai || '—') + '</p>') + '</div>'; };
        ctx.el.innerHTML = X.kepala('Likuiditas', 'Rekap angka pokok, tiga rasio likuiditas, dana menganggur, dan simulasi permintaan pinjaman (acuan LKP Mengelola Likuiditas).',
          '<input class="inp" type="date" data-per value="' + e(d.per) + '" aria-label="Per tanggal" style="width:auto">' + Ekspor.tombol() + '<button class="btn primer" data-a="cetak">' + ik('printer', 'kecil') + 'Laporan ke Pengurus</button>', '<a href="#/laporan">Laporan</a>' + ik('chevron-right', 'kecil') + '<span>Likuiditas</span>') +
          '<div class="grid g3 masuk-2" style="margin-bottom:var(--celah)">' + kartuRasio('Cash Ratio', '(Kas + Bank) ÷ utang lancar', d.rasio.cash) + kartuRasio('Current Ratio', 'Aset lancar ÷ utang lancar', d.rasio.current) + kartuRasio('Quick Ratio', '(Aset lancar − persediaan) ÷ utang lancar', d.rasio.quick) + '</div>' +
          '<div class="grid g-2-1 masuk-3" style="margin-bottom:var(--celah)">' +
          '<section class="kartu"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Dana menganggur & dana yang dapat dipinjamkan</h2><p>Kebijakan internal, bukan aturan resmi (LKP)</p></div></div>' +
          '<div class="tabel-wadah"><table class="tabel tabel-lap"><tbody>' + baris('Aset likuid (Kas + Bank)', r.aset_likuid) +
          '<tr><td class="pos">Saldo kas minimum <span class="mini redup">(ditetapkan Pengurus)</span></td><td class="uang">' + (boleh ? '<div class="grup-inp" style="max-width:200px;margin-left:auto"><span class="awalan">Rp</span><input class="inp uang-inp" data-skm inputmode="numeric" value="' + (d.saldo_kas_minimum == null ? '' : F.ribuan(d.saldo_kas_minimum)) + '" placeholder="Belum ditetapkan" aria-label="Saldo kas minimum"></div>' : (d.saldo_kas_minimum == null ? '<span class="redup">Belum ditetapkan</span>' : e(F.rupiah(d.saldo_kas_minimum)))) + '</td></tr>' +
          baris('Dana menganggur', d.dana_menganggur == null ? '<span class="redup">Isi saldo kas minimum</span>' : e(F.rupiah(d.dana_menganggur)), true) +
          baris('Kewajiban jatuh tempo 1 bulan — utang bunga', d.kewajiban_bunga) + d.kewajiban_manual.map(function (x) { return baris('Kewajiban lain — ' + x.uraian, Number(x.jumlah)); }).join('') +
          baris('Dana yang dapat dipinjamkan', d.dana_dipinjamkan == null ? '<span class="redup">—</span>' : '<span class="' + (d.dana_dipinjamkan < 0 ? 'nilai-keluar' : '') + '">' + e(F.rupiah(d.dana_dipinjamkan)) + '</span>', true) + '</tbody></table></div>' +
          (boleh ? '<div class="kaki-tabel"><button class="btn kecil" data-a="kewajiban">' + ik('plus', 'kecil') + 'Kewajiban lain</button><button class="btn kecil primer" data-a="simpanSkm">' + ik('check', 'kecil') + 'Simpan saldo kas minimum</button></div>' : '') + '</section>' +
          '<section class="kartu pad"><h2 style="font-size:.9375rem">Simulasi permintaan pinjaman</h2><p class="mini redup" style="margin:4px 0 12px">Peringatan ini tidak memblokir pencairan (A-15).</p>' +
          '<div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-sim inputmode="numeric" placeholder="Contoh: 25.000.000" aria-label="Jumlah pinjaman"></div><div data-hasil-sim style="margin-top:12px"></div></section></div>' +
          '<div class="grid g-2-1 masuk-3" style="margin-bottom:var(--celah)">' +
          '<section class="kartu"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Rekap data keuangan</h2><p>Per ' + e(F.tanggal(d.per, 'panjang')) + '</p></div></div><div class="tabel-wadah"><table class="tabel tabel-lap"><tbody>' +
          baris('Kas', r.kas) + baris('Bank', r.bank) + baris('Aset likuid (Kas + Bank)', r.aset_likuid, true) + baris('Piutang pinjaman anggota (neto)', r.piutang_neto) + baris('Persediaan barang gerai', r.persediaan) + baris('Aset lancar', r.aset_lancar, true) + baris('Utang lancar', r.utang_lancar, true) +
          baris('Total aset', r.total_aset) + baris('Total liabilitas', r.total_liabilitas) + baris('Total ekuitas', r.total_ekuitas) + baris('Partisipasi bruto (tahun berjalan)', r.partisipasi_bruto) + baris('SHU sebelum pajak (tahun berjalan)', r.shu_sebelum_pajak) + '</tbody></table></div></section>' +
          '<section class="kartu"><div class="kartu-kepala pad" style="padding-bottom:6px"><div class="judul-k"><h2>Aset produktif & liabilitas sensitif jasa</h2><p>Dari penanda akun</p></div></div><div class="tabel-wadah"><table class="tabel tabel-lap"><tbody>' +
          '<tr class="jdl"><td colspan="2">Aset produktif</td></tr>' + (d.produktif.length ? d.produktif.map(function (x) { return baris(x.nama, x.nilai); }).join('') : '<tr><td colspan="2" class="redup kecil pos">Belum ada</td></tr>') +
          '<tr class="jdl"><td colspan="2">Liabilitas sensitif jasa</td></tr>' + (d.sensitif.length ? d.sensitif.map(function (x) { return baris(x.nama, x.nilai); }).join('') : '<tr><td colspan="2" class="redup kecil pos">Belum ada</td></tr>') + '</tbody></table></div></section></div>' +
          '<section class="kartu pad masuk-3" style="margin-bottom:var(--celah)"><div class="kartu-kepala" style="margin-bottom:10px"><div class="judul-k"><h2>Kebijakan likuiditas</h2><p>Ditetapkan Pengurus, dicatat Bendahara</p></div></div><form class="form" data-kebijakan novalidate>' +
          teks('kebijakan_minimum', 'Kebijakan likuiditas minimum', k.kebijakan_minimum, 'Contoh: aset likuid dijaga di atas 21% dari utang lancar') + teks('dasar', 'Dasar penetapan saldo kas minimum', k.dasar, 'Contoh: setara simpanan sukarela yang dapat ditarik sewaktu-waktu') +
          teks('dokumen_pendukung', 'Dokumen pendukung kewajiban yang diarsipkan', k.dokumen_pendukung) + teks('kebijakan_cadangan', 'Cara menentukan kebutuhan cadangan (reserve) bila ada simpan pinjam', k.kebijakan_cadangan) +
          teks('kebijakan_penghimpunan', 'Kebijakan penghimpunan dana', k.kebijakan_penghimpunan) + teks('kebijakan_penempatan', 'Kebijakan penempatan dana', k.kebijakan_penempatan) +
          (boleh ? '<div class="fld"><label>Batas rasio (%)</label><div class="grid g3" style="gap:8px">' + ['cash', 'current', 'quick'].map(function (x) { return '<div class="grup-inp"><span class="awalan">' + x.charAt(0).toUpperCase() + x.slice(1) + '</span><input class="inp" name="batas_' + x + '" inputmode="decimal" value="' + e(String(d.batas[x]).replace('.', ',')) + '" aria-label="Batas ' + x + ' ratio"></div>'; }).join('') + '</div><span class="bantu">Bawaan LKP: Cash 21%, Current 125% (Juknis Deputi Perkoperasian 15/2021, belum diverifikasi), Quick 100% (pembanding umum).</span></div>' +
            '<div class="baris" style="justify-content:flex-end"><button class="btn primer" type="button" data-a="simpanKebijakan">' + ik('check', 'kecil') + 'Simpan kebijakan</button></div>' : '') + '</form></section>' +
          '<section class="kartu pad masuk-3"><div class="kartu-kepala" style="margin-bottom:10px"><div class="judul-k"><h2>Laporan kepada Pengurus</h2><p>' + (lp.disunting ? 'Disunting Bendahara' : 'Draf otomatis dari angka di atas') + '</p></div></div><form class="form" data-laporan novalidate>' +
          teks('ringkasan', 'Ringkasan hasil pengelolaan likuiditas', lp.ringkasan) + teks('evaluasi', 'Evaluasi (yang sudah baik dan yang perlu diperbaiki)', lp.evaluasi) + teks('usulan', 'Usulan tindakan', lp.usulan) +
          (boleh ? '<div class="baris bungkus" style="justify-content:flex-end;gap:8px"><button class="btn" type="button" data-a="drafLaporan">' + ik('rotate-ccw', 'kecil') + 'Pakai draf otomatis</button><button class="btn primer" type="button" data-a="simpanLaporan">' + ik('check', 'kecil') + 'Simpan laporan</button></div>' : '') + '</form></section>';
        var sim = ctx.el.querySelector('[data-sim]'), hasilSim = ctx.el.querySelector('[data-hasil-sim]');
        function simulasi() {
          var v = F.bulat(sim.value), dd = d.dana_dipinjamkan;
          if (!v) { hasilSim.innerHTML = '<p class="mini redup">Masukkan jumlah pinjaman yang diminta.</p>'; return; }
          if (dd == null) { hasilSim.innerHTML = '<div class="banner peringatan">' + ik('info') + '<div class="tumbuh">Tetapkan saldo kas minimum dulu agar dana yang dapat dipinjamkan dapat dihitung.</div></div>'; return; }
          var layak = v <= dd;
          hasilSim.innerHTML = '<div class="banner ' + (layak ? 'sukses' : 'bahaya') + '">' + ik(layak ? 'circle-check' : 'triangle-alert') + '<div class="tumbuh"><b>' + (layak ? 'Layak' : 'Tidak dianjurkan') + '.</b> ' +
            (layak ? 'Masih tersisa ' + e(F.rupiah(dd - v)) + ' dari dana yang dapat dipinjamkan.' : 'Melampaui dana yang dapat dipinjamkan ' + e(F.rupiah(dd)) + ' sebesar ' + e(F.rupiah(v - dd)) + '. Usulan maksimum ' + e(F.rupiah(Math.max(0, dd))) + ', disalurkan bertahap.') + '</div></div>';
        }
        sim.addEventListener('input', simulasi); simulasi();
        ctx.on('change', '[data-per]', function (i) { if (i.value) X.saring(ctx, { per: i.value }); });
        function simpan(btn, data, pesan) { return UI.kerja(btn, function () { return T('likuiditas.simpan', data); }).then(function () { UI.toast(pesan, 'ok'); R.muatUlang(); }).catch(function () { }); }
        ctx.aksi({
          cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_likuiditas', d.per); }).catch(function () { }); },
          simpanSkm: function (b) { var v = ctx.el.querySelector('[data-skm]').value.trim(); simpan(b, { saldo_kas_minimum: v === '' ? null : F.bulat(v) }, 'Saldo kas minimum tersimpan.'); },
          simpanKebijakan: function (b) { var v = X.baca(ctx.el.querySelector('[data-kebijakan]')); simpan(b, v, 'Kebijakan likuiditas tersimpan.'); },
          simpanLaporan: function (b) { simpan(b, X.baca(ctx.el.querySelector('[data-laporan]')), 'Laporan likuiditas tersimpan.'); },
          drafLaporan: function (b) { simpan(b, { ringkasan: '', evaluasi: '', usulan: '' }, 'Laporan kembali ke draf otomatis.'); },
          kewajiban: function () {
            var daftar = d.kewajiban_manual.slice();
            var m = UI.modal({ judul: 'Kewajiban jatuh tempo 1 bulan', isi: '<p class="kecil redup" style="margin-bottom:12px">Utang bunga (akun 2120) dihitung otomatis. Tambahkan kewajiban lain yang jatuh tempo dalam satu bulan.</p><div class="tumpuk" style="gap:8px" data-kw></div><button type="button" class="btn kecil hantu" data-a="tambah" style="margin-top:8px">' + ik('plus', 'kecil') + 'Tambah baris</button>',
              kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Simpan</button>' });
            var w = m.el.querySelector('[data-kw]');
            function baru(x) { w.insertAdjacentHTML('beforeend', '<div class="rinci-baris" data-baris><input class="inp" data-u placeholder="Uraian" maxlength="120" value="' + e(x.uraian || '') + '"><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-j inputmode="numeric" value="' + (x.jumlah ? F.ribuan(x.jumlah) : '') + '"></div><button type="button" class="btn ikon hantu kecil" data-a="hapus" aria-label="Hapus">' + ik('x') + '</button></div>'); }
            (daftar.length ? daftar : [{}]).forEach(baru);
            m.aksi({ tambah: function () { baru({}); }, hapus: function (b) { b.closest('[data-baris]').remove(); },
              ok: function (b) { var isiK = MR.qsa('[data-baris]', w).map(function (r) { return { uraian: r.querySelector('[data-u]').value.trim(), jumlah: F.bulat(r.querySelector('[data-j]').value) }; }).filter(function (x) { return x.uraian && x.jumlah; }); UI.kerja(b, function () { return T('likuiditas.simpan', { kewajiban_manual: isiK }); }).then(function () { m.tutup(); UI.toast('Kewajiban tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
          },
          ekspor: function (b) {
            var rows = [['Kas', r.kas], ['Bank', r.bank], ['Aset likuid (Kas + Bank)', r.aset_likuid], ['Piutang pinjaman anggota (neto)', r.piutang_neto], ['Persediaan barang gerai', r.persediaan], ['Aset lancar', r.aset_lancar], ['Utang lancar', r.utang_lancar], ['Total aset', r.total_aset], ['Total liabilitas', r.total_liabilitas], ['Total ekuitas', r.total_ekuitas], ['Partisipasi bruto', r.partisipasi_bruto], ['SHU sebelum pajak', r.shu_sebelum_pajak]];
            var ras = [['Cash Ratio', d.rasio.cash], ['Current Ratio', d.rasio.current], ['Quick Ratio', d.rasio.quick]].map(function (x) { return [x[0], x[1].nilai == null ? 'Tidak dapat dihitung' : F.persen(x[1].nilai, 2), '> ' + x[1].batas + '%', x[1].kesimpulan]; });
            Ekspor.menu(b, { excel: function () { return Ekspor.excel('Likuiditas ' + d.per, [
              { nama: 'Rekap', judul: ['Rekap Data Keuangan', 'Per ' + F.tanggal(d.per, 'panjang')], kolom: [{ l: 'Pos', lebar: 40 }, { l: 'Rupiah', uang: 1 }], baris: rows },
              { nama: 'Rasio', judul: ['Tiga Rasio Likuiditas', 'Per ' + F.tanggal(d.per, 'panjang')], kolom: [{ l: 'Rasio', lebar: 16 }, { l: 'Angka', lebar: 12 }, { l: 'Batas', lebar: 10 }, { l: 'Kesimpulan', lebar: 48 }], baris: ras },
              { nama: 'Dana', judul: ['Dana Menganggur & Dapat Dipinjamkan'], kolom: [{ l: 'Langkah', lebar: 40 }, { l: 'Rupiah', uang: 1 }], baris: [['Aset likuid', r.aset_likuid], ['Saldo kas minimum', d.saldo_kas_minimum == null ? 'Belum ditetapkan' : d.saldo_kas_minimum], ['Dana menganggur', d.dana_menganggur == null ? '-' : d.dana_menganggur], ['Kewajiban jatuh tempo 1 bulan', d.kewajiban_1_bulan], ['Dana yang dapat dipinjamkan', d.dana_dipinjamkan == null ? '-' : d.dana_dipinjamkan]] }]); },
              pdf: function () { return Cetak.pdf('lap_likuiditas', d.per); }, pdfLabel: 'PDF laporan' });
          }
        });
      });
    }
  });

  /* ================= Tutup Buku ================= */
  R.daftar('tutup-buku', {
    judul: 'Tutup Buku', kerangka: 'tabel', peran: ['bendahara'],
    muat: function () { return [['tutup.data', {}]]; },
    render: function (ctx) {
      return Q('tutup.data', {}).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = X.kepala('Tutup Buku', 'Jurnal penutup memindahkan pendapatan dan beban ke 3150 SHU Belum Dibagi, lalu periode dikunci. Saldo awal tahun berikutnya terbawa otomatis.', '', '<a href="#/laporan">Laporan</a>' + ik('chevron-right', 'kecil') + '<span>Tutup Buku</span>') +
          '<div class="banner masuk-2" style="margin-bottom:var(--celah)">' + ik('info') + '<div class="tumbuh">Sebelum menutup: catat jurnal penyesuaian, cocokkan buku pembantu (Rekonsiliasi), dan periksa laporan. Periode yang ditutup dapat dibuka kembali dengan alasan tertulis (tercatat di Audit Log). Arsip tahun buku menyusul.</div></div>' +
          '<section class="kartu masuk-3">' + (d.tahun.length ? d.tahun.map(function (t) {
            var tutup = t.status === 'ditutup';
            return '<div class="tahun-baris"><div style="min-width:0"><div class="baris bungkus" style="gap:8px;margin-bottom:4px"><h2 style="font-size:1.0625rem">Tahun buku ' + e(t.tahun) + '</h2>' + (tutup ? '<span class="badge gelap">' + ik('lock') + 'Ditutup</span>' : '<span class="badge sukses">' + ik('lock-open') + 'Terbuka</span>') + '</div>' +
              '<p class="kecil redup">' + e(F.tanggal(t.mulai, 'panjang')) + ' – ' + e(F.tanggal(t.selesai, 'panjang')) + ' · ' + e(t.bukti) + ' bukti · SHU ' + e(F.rupiah(t.shu)) + (t.penutup ? ' · jurnal penutup <a href="#" data-a="bukti" data-id="' + e(t.penutup.id) + '" class="angka">' + e(t.penutup.no_bukti) + '</a>' : '') + '</p>' +
              (tutup ? '<p class="mini redup">Ditutup ' + e(String(t.ditutup_pada || '').slice(0, 16)) + '</p>' : '') + (t.alasan_buka && !tutup ? '<p class="mini redup">Pernah dibuka kembali: ' + e(t.alasan_buka) + '</p>' : '') +
              (t.syarat.length || t.catatan.length ? '<div class="daftar-cek">' + t.syarat.map(function (s) { return '<span style="color:var(--danger)">' + ik('circle-x', 'kecil') + e(s) + '</span>'; }).join('') + t.catatan.map(function (s) { return '<span>' + ik('triangle-alert', 'kecil') + e(s) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
              '<div class="baris bungkus" style="gap:8px;justify-content:flex-end"><a class="btn" href="#/laporan' + X.qs({ dari: t.mulai, sampai: t.selesai < d.hari_ini ? t.selesai : d.hari_ini }) + '">' + ik('file-chart-column', 'kecil') + 'Laporan</a>' +
              (tutup ? '<button class="btn" data-a="buka" data-t="' + t.tahun + '">' + ik('lock-open', 'kecil') + 'Buka kembali</button>' : '<button class="btn primer" data-a="tutup" data-t="' + t.tahun + '"' + (t.bisa_tutup ? '' : ' disabled') + '>' + ik('lock', 'kecil') + 'Tutup buku</button>') + '</div></div>';
          }).join('') : '<div class="pad">' + UI.kosong('Belum ada tahun buku', 'Atur tanggal mulai pembukuan di Saldo Awal.', '<a class="btn primer" href="#/saldo-awal">Saldo Awal</a>', 'calendar') + '</div>') + '</section>';
        ctx.aksi({
          bukti: function (b) { W.DetailBukti(b.dataset.id); },
          tutup: function (b) {
            var t = d.tahun.filter(function (x) { return String(x.tahun) === b.dataset.t; })[0];
            UI.konfirmasi({ judul: 'Tutup buku tahun ' + t.tahun + '?', pesan: 'SHU ' + F.rupiah(t.shu) + ' dipindahkan ke 3150 SHU Belum Dibagi lewat jurnal penutup bertanggal ' + F.tanggal(t.selesai, 'panjang') + '. Setelah itu transaksi bertanggal ' + t.tahun + ' terkunci.' + (t.catatan.length ? ' Catatan: ' + t.catatan.join(' ') : ''), ok: 'Tutup buku' })
              .then(function (y) { if (y) UI.kerja(b, function () { return T('tutup.proses', { tahun: t.tahun, request_id: X.rid() }); }).then(function (r) { UI.toast('Tahun buku ' + r.tahun + ' ditutup' + (r.no_bukti ? ' (' + r.no_bukti + ')' : '') + '.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          },
          buka: function (b) {
            var th = b.dataset.t;
            UI.konfirmasi({ judul: 'Buka kembali tahun buku ' + th + '?', pesan: 'Jurnal penutup dibatalkan dan transaksi tahun ' + th + ' dapat dikoreksi lagi. Tutup kembali setelah selesai.', alasan: 'Alasan membuka kembali (min. 10 huruf)', contoh: 'Contoh: koreksi kartu persediaan setelah audit', ok: 'Buka kembali', bahaya: true })
              .then(function (al) { if (!al) return; if (al.length < 10) return UI.toast('Alasan minimal 10 huruf.', 'warn'); UI.kerja(b, function () { return T('tutup.buka', { tahun: Number(th), alasan: al }); }).then(function () { UI.toast('Tahun buku ' + th + ' dibuka kembali.', 'ok'); R.muatUlang(); }).catch(function () { }); });
          }
        });
      });
    }
  });
})(window, document);
