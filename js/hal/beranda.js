/* SIM KDKMP — Beranda Bendahara & Pengurus (PRD 5.15, 7.5; w_04 desktop, w_06 HP) */
(function (W) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  function sapaan() { var j = Number(F.jam((Sesi.boot && Sesi.boot.waktu) || '').slice(0, 2)) || new Date().getHours(); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
  R.daftar('beranda', {
    judul: 'Beranda', kerangka: 'dashboard', peran: ['bendahara', 'pengurus'],
    muat: function (q) { return [['dash.data', { bulan: q.bulan || '' }]]; },
    render: function (ctx) {
      return Q('dash.data', { bulan: ctx.q.bulan || '' }).then(function (d) {
        if (ctx.basi()) return;
        var bend = Sesi.me.role === 'bendahara', pertama = !ctx.st.sudah; ctx.st.sudah = 1;
        var kartu = d.kartu.map(function (k, i) {
          return '<div class="kartu pad stat masuk-' + Math.min(4, i + 1) + '"><div class="baris antara atas"><span class="lbl-stat">' + e(k.label) + '</span><span class="ikon-kotak">' + ik(k.ikon) + '</span></div>' +
            '<div class="nilai">' + e(F.rupiah(k.nilai)) + '</div><div class="sub">' + (k.pct !== null ? X.pct(k.pct, 'dari bulan lalu') : '<span>' + e(k.sub || 'Belum ada pembanding bulan lalu') + '</span>') + '</div></div>';
        }).join('');
        var arusMax = d.arus.bulan.reduce(function (a, b) { return a + b.masuk + b.keluar; }, 0);
        ctx.el.innerHTML =
          '<div class="kepala-hal sapaan"><div class="judul"><h1>' + e(sapaan()) + ', ' + e(Sesi.me.nama) + '</h1><div class="meta"><span>' + ik('calendar', 'kecil') + '</span><span>Tahun buku ' + e(d.tahun_buku) + ' · ' + e(F.periodeLabel(d.periode, true)) + '</span><span class="samar">•</span><span>Data per ' + e(F.tanggal(d.waktu)) + ' ' + e(F.jam(d.waktu)) + ' WITA</span></div></div>' +
          '<div class="aksi"><button class="btn" data-a="segar" data-kunci="r">' + ik('refresh-cw', 'kecil') + 'Segarkan</button>' + (bend ? '<a class="btn primer" href="#/simpanan?jenis=wajib&setor=1">' + ik('circle-plus', 'kecil') + 'Setor Simpanan</a>' : '<span class="badge">' + ik('eye', 'kecil') + 'Mode hanya baca</span>') + '</div></div>' +
          /* baris 1: kartu saldo + arus kas bulan ini + aksi cepat */
          '<div class="grid g-2-1"><div class="tumpuk" style="gap:var(--celah)">' +
          '<section class="hero masuk" aria-label="Total saldo koperasi"><span class="cakram"><img src="' + e(TemaApp.logo('kecil')) + '" alt=""></span><div><div class="lbl-hero">Total Saldo Koperasi</div><div class="angka-hero" data-hitung="' + d.saldo.total + '">' + e(F.rupiah(pertama ? 0 : d.saldo.total)) + '</div>' + (d.saldo.total_pct !== null ? '<div style="margin-top:10px">' + X.pct(d.saldo.total_pct, '') + '</div>' : '') + '</div>' +
          '<div class="baris bungkus" style="gap:8px"><span class="chip-hero">' + ik('banknote', 'kecil') + 'Kas Tunai ' + e(F.rupiah(d.saldo.kas)) + '</span><span class="chip-hero">' + ik('landmark', 'kecil') + 'Bank ' + e(F.rupiah(d.saldo.bank)) + '</span>' +
          '<button class="waktu-data ujung" data-a="segar">' + ik('refresh-cw', 'kecil') + 'per ' + e(F.tanggal(d.waktu)) + ' ' + e(F.jam(d.waktu)) + ' WITA</button></div></section>' +
          '<div class="kpi-geser grid g4 kpi">' + kartu + '</div></div>' +
          '<div class="tumpuk" style="gap:var(--celah)"><div class="grid g2 tetap">' +
          '<div class="kartu pad stat masuk-2"><div class="baris antara atas"><span class="lbl-stat">Kas Masuk bulan ini</span><span class="ikon-kotak sukses">' + ik('arrow-down-left') + '</span></div><div class="nilai">' + e(F.rupiah(d.arus.masuk)) + '</div><div class="sub">' + (d.arus.masuk_pct !== null ? X.pct(d.arus.masuk_pct) : '<span>—</span>') + '</div></div>' +
          '<div class="kartu pad stat masuk-3"><div class="baris antara atas"><span class="lbl-stat">Kas Keluar bulan ini</span><span class="ikon-kotak bahaya">' + ik('arrow-up-right') + '</span></div><div class="nilai">' + e(F.rupiah(d.arus.keluar)) + '</div><div class="sub">' + (d.arus.keluar_pct !== null ? X.pct(d.arus.keluar_pct) : '<span>—</span>') + '</div></div></div>' +
          (bend ? '<div class="kartu pad aksi-cepat masuk-3"><h2 style="margin-bottom:14px">Aksi Cepat</h2><a class="btn primer penuh" href="#/simpanan?jenis=wajib&setor=1">' + ik('circle-plus') + 'Setor Simpanan</a><div class="grid g2" style="margin-top:10px">' +
<<<<<<< HEAD
            '<a class="btn" href="#/setoran-massal">' + ik('layers', 'kecil') + 'Setoran Massal</a><a class="btn" href="#/gerai">' + ik('shopping-cart', 'kecil') + 'Kasir Gerai</a><a class="btn" href="#/kas?form=masuk">' + ik('arrow-down-left', 'kecil') + 'Kas Masuk</a><a class="btn" href="#/kas?form=keluar">' + ik('arrow-up-right', 'kecil') + 'Kas Keluar</a><a class="btn" href="#/pinjaman?tab=tagih">' + ik('hand-coins', 'kecil') + 'Angsuran</a><a class="btn" href="#/dokumen">' + ik('file-text', 'kecil') + 'Buat Dokumen</a></div>' +
=======
            '<a class="btn" href="#/setoran-massal">' + ik('layers', 'kecil') + 'Setoran Massal</a><a class="btn" href="#/kas?form=masuk">' + ik('arrow-down-left', 'kecil') + 'Kas Masuk</a><a class="btn" href="#/kas?form=keluar">' + ik('arrow-up-right', 'kecil') + 'Kas Keluar</a><a class="btn" href="#/dokumen">' + ik('file-text', 'kecil') + 'Buat Dokumen</a></div>' +
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
            '<hr class="garis"><div class="baris antara"><div><b class="kecil">Anggota terbaru</b><div class="mini redup">' + (d.anggota.baru_minggu ? e(d.anggota.baru_minggu) + ' bergabung minggu ini' : e(d.anggota.aktif) + ' anggota aktif') + '</div></div><a class="avatar-tumpuk" href="#/anggota?urut=terbaru" aria-label="Lihat anggota terbaru">' + d.anggota.terbaru.map(function (a) { return X.avatar(a.nama); }).join('') + '</a></div></div>'
            : '<div class="kartu pad masuk-3"><h2>Anggota</h2><div class="stat"><div class="nilai">' + e(d.anggota.aktif) + ' aktif</div><div class="sub">dari ' + e(d.anggota.total) + ' anggota terdaftar</div></div><a class="btn" href="#/anggota" style="margin-top:14px">Lihat daftar anggota</a></div>') +
          '</div></div>' +
          /* baris 2: transaksi terbaru + arus kas bulanan */
          '<div class="grid g-3-2" style="margin-top:var(--celah)">' +
          '<section class="kartu pad masuk-2"><div class="kartu-kepala"><div class="judul-k"><h2>Transaksi Terbaru</h2><p>' + (ctx.q.bulan ? 'Bulan ' + e(F.periodeLabel(ctx.q.bulan, true)) : 'Enam bukti terakhir') + '</p></div><select class="inp" data-f="bulan" style="width:auto;height:36px" aria-label="Filter bulan"><option value="">Terbaru</option>' + d.arus.bulan.slice().reverse().map(function (b) { return '<option value="' + b.periode + '"' + (ctx.q.bulan === b.periode ? ' selected' : '') + '>' + e(F.periodeLabel(b.periode, true)) + '</option>'; }).join('') + '</select></div>' +
          (d.terbaru.length ? '<div class="daftar-trx">' + d.terbaru.map(function (t) {
            return '<a class="trx" href="' + (bend ? '#/jurnal?id=' + e(t.id) : '#/beranda') + '" style="color:inherit;text-decoration:none">' + X.avatar(t.nama) + '<span class="tumpuk" style="min-width:0;flex:1"><b class="potong">' + e(t.nama) + '</b><small class="redup potong">' + e(t.no_bukti) + ' · ' + e(F.tanggal(t.tanggal)) + (t.status !== 'posted' ? ' · dibatalkan' : '') + '</small></span>' +
              '<span class="sembunyi-m">' + X.sumber(t.sumber) + '</span><span class="nominal">' + (t.nilai ? X.rpTanda(t.nilai) : X.rp(t.total)) + '</span></a>';
          }).join('') + '</div>' : UI.kosong('Belum ada transaksi', 'Transaksi baru akan tampil di sini.', '', 'receipt')) +
          (bend ? '<div style="margin-top:12px;text-align:right"><a href="#/kas" class="tautan-panah kecil">Lihat semua transaksi ' + ik('chevron-right', 'kecil') + '</a></div>' : '') + '</section>' +
          '<section class="kartu pad masuk-3"><div class="kartu-kepala"><div class="judul-k"><h2>Arus Kas Bulanan</h2><p>Masuk vs keluar · 6 bulan terakhir</p></div><div class="legenda"><span><i style="background:var(--chart-1)"></i>Masuk</span><span><i style="background:var(--chart-5)"></i>Keluar</span></div></div>' +
          (arusMax ? '<div data-grafik-arus></div>' : UI.kosong('Belum ada arus kas', 'Grafik terisi setelah ada transaksi kas atau bank.', '', 'chart-column')) + '</section></div>' +
          /* baris 3: rasio, kepatuhan, komposisi */
          '<div class="grid g3" style="margin-top:var(--celah)">' +
          '<section class="kartu pad masuk-2"><div class="kartu-kepala"><div class="judul-k"><h2>Rasio Likuiditas</h2><p>Batas: Cash ' + d.batas_rasio.cash + '% · Current ' + d.batas_rasio.current + '%</p></div><div class="segmen" data-rasio>' + ['cash', 'current', 'quick'].map(function (k, i) { return '<button type="button" data-v="' + k + '" class="' + (i ? '' : 'aktif') + '">' + k.charAt(0).toUpperCase() + k.slice(1) + '</button>'; }).join('') + '</div></div><div data-cincin-rasio></div><p class="mini redup tengah" data-ket-rasio style="margin-top:10px"></p><p class="mini tengah" style="margin-top:4px"><a href="#/likuiditas">Detail likuiditas' + (d.dana_dipinjamkan != null ? ' · dapat dipinjamkan ' + e(F.rupiah(d.dana_dipinjamkan)) : '') + '</a></p></section>' +
          '<section class="kartu pad masuk-3"><div class="kartu-kepala"><div class="judul-k"><h2>Kepatuhan Simpanan Wajib</h2><p>' + (d.kepatuhan.wajib ? e(F.ribuan(d.kepatuhan.lunas)) + ' dari ' + e(F.ribuan(d.kepatuhan.wajib)) + ' bulan-anggota' : 'Belum ada kewajiban jatuh tempo') + '</p></div></div>' + X.cincin(d.kepatuhan.persen, '', 'tepat waktu') +
          '<p class="mini tengah" style="margin-top:10px">' + (d.kepatuhan.penunggak ? '<a href="#/simpanan?jenis=wajib&tab=tunggakan">' + e(d.kepatuhan.penunggak) + ' anggota menunggak</a>' : '<span class="redup">Tidak ada penunggak</span>') + '</p></section>' +
          '<section class="kartu pad masuk-4"><div class="kartu-kepala"><div class="judul-k"><h2>Komposisi Aset</h2><p>Total ' + e(F.rupiah(d.aset.total)) + ' · Modal hibah ' + e(F.rupiah(d.aset.hibah)) + '</p></div></div>' +
          (d.aset.komposisi.length ? '<div class="baris" style="gap:18px;flex-wrap:wrap;justify-content:center">' + X.donat(d.aset.komposisi) + '<div class="tumpuk" style="gap:8px;flex:1;min-width:150px">' + d.aset.komposisi.map(function (k, i) { return '<div class="baris antara kecil"><span class="baris" style="gap:8px"><i style="width:9px;height:9px;border-radius:50%;background:var(--chart-' + (i % 6 + 1) + ')"></i>' + e(k.label) + '</span><b class="angka">' + e(F.persen(k.persen)) + '</b></div>'; }).join('') + '</div></div>' : UI.kosong('Belum ada aset', '', '', 'chart-pie')) + '</section></div>' +
          /* baris 4: pertumbuhan simpanan + peringatan */
          '<div class="grid g-3-2" style="margin-top:var(--celah)">' +
          '<section class="kartu pad masuk-2"><div class="kartu-kepala"><div class="judul-k"><h2>Pertumbuhan Simpanan</h2><p>Saldo akhir bulan · Pokok ' + e(F.rupiah(d.simpanan.pokok)) + ' · Wajib ' + e(F.rupiah(d.simpanan.wajib)) + ' · Sukarela ' + e(F.rupiah(d.simpanan.sukarela)) + '</p></div><div class="legenda"><span><i style="background:var(--chart-1)"></i>Pokok</span><span><i style="background:var(--chart-3)"></i>Wajib</span><span><i style="background:var(--chart-4)"></i>Sukarela</span></div></div><div data-grafik-tumbuh></div></section>' +
          '<section class="kartu pad masuk-3"><div class="kartu-kepala"><div class="judul-k"><h2>Peringatan</h2><p>Hanya di dalam aplikasi</p></div></div>' +
<<<<<<< HEAD
          (d.peringatan.length ? d.peringatan.map(function (p) { return '<a class="peringatan-item ' + e(p.tingkat) + '" href="' + e(bend ? p.tautan : '#/beranda') + '"><span class="ik-p">' + ik(p.ikon) + '</span><span class="tumbuh"><b class="kecil" style="display:block">' + e(p.judul) + '</b><span class="mini redup">' + e(p.sub || '') + '</span></span>' + (p.jumlah ? '<span class="badge ' + (p.tingkat === 'bahaya' ? 'bahaya' : 'peringatan') + '">' + e(p.jumlah) + '</span>' : '') + '</a>'; }).join('') : UI.kosong('Semua aman', 'Tidak ada bukti tertunda atau selisih buku pembantu.', '', 'circle-check')) + '</section></div>' +
          (d.shu_simulasi ? '<section class="kartu pad masuk-3" style="margin-top:var(--celah)"><div class="kartu-kepala"><div class="judul-k"><h2>Simulasi Pembagian SHU ' + e(d.shu_simulasi.tahun) + '</h2><p>Estimasi berjalan · SHU sebelum pajak ' + e(F.rupiah(d.shu_simulasi.sebelum)) + ' · pajak ' + e(F.rupiah(d.shu_simulasi.pajak)) + ' · dibagi ' + e(F.rupiah(d.shu_simulasi.dibagi)) + '</p></div><a class="btn kecil" href="#/shu">' + ik('chart-pie', 'kecil') + 'Rincian per anggota</a></div>' +
            '<div class="grid g2" style="gap:0 28px">' + d.shu_simulasi.pos.map(function (x) { return '<div class="pos-bar' + (x.dibagi ? ' dibagi' : '') + '"><span class="kecil"><b>' + e(x.nama) + '</b> <span class="redup">' + e(String(x.persen).replace('.', ',')) + '%</span></span><b class="uang kecil">' + e(F.rupiah(x.nilai)) + '</b><span class="jalur"><i style="width:' + Math.min(100, x.persen) + '%"></i></span></div>'; }).join('') + '</div></section>' : '');
=======
          (d.peringatan.length ? d.peringatan.map(function (p) { return '<a class="peringatan-item ' + e(p.tingkat) + '" href="' + e(bend ? p.tautan : '#/beranda') + '"><span class="ik-p">' + ik(p.ikon) + '</span><span class="tumbuh"><b class="kecil" style="display:block">' + e(p.judul) + '</b><span class="mini redup">' + e(p.sub || '') + '</span></span>' + (p.jumlah ? '<span class="badge ' + (p.tingkat === 'bahaya' ? 'bahaya' : 'peringatan') + '">' + e(p.jumlah) + '</span>' : '') + '</a>'; }).join('') : UI.kosong('Semua aman', 'Tidak ada bukti tertunda atau selisih buku pembantu.', '', 'circle-check')) + '</section></div>';
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
        var rasioKini = 'cash';
        function gambarRasio() {
          var v = d.rasio ? d.rasio[rasioKini] : null, batas = d.batas_rasio[rasioKini];
          ctx.el.querySelector('[data-cincin-rasio]').innerHTML = X.cincin(v == null ? null : Math.min(100, v / (batas * 2) * 100), '', v == null ? 'tidak dapat dihitung' : (v >= batas ? 'di atas batas' : 'di bawah batas'));
          var b = ctx.el.querySelector('[data-cincin-rasio] b'); if (b && v != null) b.textContent = F.persen(v, 0);
          ctx.el.querySelector('[data-ket-rasio]').textContent = v == null ? 'Utang lancar nol, rasio tidak dapat dihitung.' : (v > batas ? 'Sehat: ' : 'Perhatian: ') + F.persen(v, 2) + ' (batas ' + String(batas).replace('.', ',') + '%)';
          X.isiCincin(ctx.el.querySelector('[data-cincin-rasio]'));
        }
        ctx.on('click', '[data-rasio] button', function (b) { rasioKini = b.dataset.v; gambarRasio(); });
        ctx.on('change', '[data-f=bulan]', function (s) { R.ke('beranda' + (s.value ? '?bulan=' + s.value : '')); });
        ctx.aksi({ segar: function (b) { UI.kerja(b, function () { return Q('dash.data', { bulan: ctx.q.bulan || '' }, { paksa: true }); }).then(function () { R.muatUlang(); UI.toast('Data diperbarui.', 'ok'); }).catch(function () { }); } });
        ctx.grafik(function () {
          var a = ctx.el.querySelector('[data-grafik-arus]'); if (a) a.innerHTML = X.grafikBatang(d.arus.bulan.map(function (b) { return { label: b.label, a: b.masuk, b: b.keluar }; }), { label: 'Arus kas bulanan', lebar: a.clientWidth, tinggi: MR.U.hp() ? 220 : 300 });
          var t = ctx.el.querySelector('[data-grafik-tumbuh]'); if (t) { t.innerHTML = X.garis([{ nilai: d.simpanan.tumbuh.map(function (x) { return x.pokok; }), warna: 1 }, { nilai: d.simpanan.tumbuh.map(function (x) { return x.wajib; }), warna: 3 }, { nilai: d.simpanan.tumbuh.map(function (x) { return x.sukarela; }), warna: 4 }], d.simpanan.tumbuh.map(function (x) { return x.label; }), { label: 'Pertumbuhan simpanan', lebar: t.clientWidth, tinggi: MR.U.hp() ? 190 : 220 }); MR.animasiGaris(t); }
        });
        ctx.nanti(function () { gambarRasio(); X.isiCincin(ctx.el); if (pertama) MR.hitungNaik(ctx.el.querySelector('[data-hitung]'), d.saldo.total, F.rupiah, 900); });
      });
    }
  });
})(window);
