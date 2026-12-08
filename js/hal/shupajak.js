/* =====================================================================
 * SIM KDKMP — Pembagian SHU & Pajak (PRD 5.11, 5.12, FR-11.x, FR-12.x)
 * SHU: SHU yang dibagi → pos (AD/ART) → jasa modal & jasa usaha per
 * anggota, simulasi persentase, penyesuaian transaksi, snapshot Usulan →
 * Ditetapkan RAT dengan riwayat versi, cetak tabel usulan untuk RAT.
 * Pajak: kategori PPh final / tarif umum (dapat ditimpa dengan alasan),
 * PPh final per masa + batas setor/lapor + NTPN, ilustrasi tarif umum &
 * koreksi fiskal, SPT Tahunan, bunga simpanan sukarela & bukti potong,
 * laporan kewajiban pajak kepada atasan. Pengurus: hanya baca.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  function stat(label, nilai, ikon, sub) { return '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">' + e(label) + '</span><span class="ikon-kotak">' + ik(ikon) + '</span></div><div class="nilai">' + nilai + '</div>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>'; }
  function pct(v) { return String(Math.round(Number(v) * 100) / 100).replace('.', ',') + '%'; }
  function pilihTahun(d) { return X.pilihan('tahun', d.tahun_pilihan.map(function (t) { return [t.tahun, 'Tahun buku ' + t.tahun + (t.status === 'ditutup' ? ' · ditutup' : '')]; }), d.tahun, 'Tahun buku').replace('<select class="inp"', '<select class="inp pilih-tahun"'); }
  var ST_VERSI = { usulan: ['peringatan', 'Usulan'], ditetapkan: ['sukses', 'Ditetapkan RAT'], diganti: ['', 'Diganti'] };

  /* ======================= SHU ======================= */
  R.daftar('shu', {
    judul: 'Pembagian SHU', kerangka: 'tabel', peran: ['bendahara', 'pengurus'],
    muat: function (q) { return [['shu.data', { tahun: q.tahun || '' }]]; },
    render: function (ctx) {
      var bend = X.peran() === 'bendahara', st = ctx.st, q = ctx.q;
      if (st.tahun !== (q.tahun || '')) { st.tahun = q.tahun || ''; st.pos = null; st.peny = null; st.hal = 1; }
      var p = { tahun: q.tahun || '' }; if (st.pos) p.pos = st.pos; if (st.peny) p.penyesuaian = st.peny;
      return Q('shu.data', p).then(function (d) {
        if (ctx.basi()) return;
        var akhir = d.versi.filter(function (v) { return v.status !== 'diganti'; })[0], tetap = d.versi.filter(function (v) { return v.status === 'ditetapkan'; })[0], ubahan = !!(st.pos || st.peny);
        var cari = (st.cari || '').toLowerCase(), rows = d.anggota.filter(function (r) { return !cari || (r.nama + ' ' + r.no_anggota).toLowerCase().indexOf(cari) >= 0; }), per = 50, hal = Math.min(st.hal || 1, Math.max(1, Math.ceil(rows.length / per)));
        var aksi = pilihTahun(d) + '<button class="btn" data-a="cetak">' + ik('printer', 'kecil') + 'Cetak usulan RAT</button>' + Ekspor.tombol() + (bend ? '<button class="btn primer" data-a="simpan">' + ik('save', 'kecil') + 'Simpan sebagai usulan</button>' : '');
        ctx.el.innerHTML = X.kepala('Pembagian SHU', 'Tahun buku ' + e(d.tahun) + ' · ' + e(F.tanggal(d.dari, 'panjang')) + ' – ' + e(F.tanggal(d.sampai, 'panjang')) + '. Persentase ditetapkan Rapat Anggota (UU 25/1992 Pasal 45 dan AD/ART); Bendahara menghitung dan menyajikan usulan.', aksi) +
          (tetap ? '<div class="banner sukses masuk-2" style="margin-bottom:var(--celah)">' + ik('badge-check') + '<div class="tumbuh">Versi ' + e(tetap.versi) + ' ditetapkan Rapat Anggota tanggal ' + e(F.tanggal(tetap.tanggal_rat, 'panjang')) + '. Perubahan sesudah RAT disimpan sebagai versi baru; riwayat tetap tersimpan.</div></div>' : '') +
          (d.status_periode !== 'ditutup' ? '<div class="banner masuk-2" style="margin-bottom:var(--celah)">' + ik('info') + '<div class="tumbuh">Tahun buku ' + e(d.tahun) + ' belum ditutup — angka masih bisa berubah sampai semua transaksi, penyesuaian, dan pajak tahun ini lengkap.</div></div>' : '') +
          (ubahan ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('sparkles') + '<div class="tumbuh">' + (st.pos ? 'Simulasi persentase — belum disimpan sebagai pengaturan. ' : '') + (st.peny ? 'Ada penyesuaian transaksi anggota yang belum disimpan. ' : '') + '</div><button class="btn kecil" data-a="reset">Kembalikan</button></div>' : '') +
          d.peringatan.map(function (t) { return '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('triangle-alert') + '<div class="tumbuh">' + e(t) + '</div></div>'; }).join('') +
          '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('SHU sebelum pajak', e(F.rupiah(d.shu_sebelum_pajak)), 'trending-up', 'dari Laporan PHU') + stat('Pajak penghasilan', e(F.rupiah(d.pajak)), 'percent', d.kategori_pajak === 'final' ? 'PPh final' : 'Tarif umum') +
          stat('SHU yang dibagi', e(F.rupiah(d.shu_dibagi)), 'chart-pie', d.dasar === 'setelah_pajak' ? 'setelah pajak' : 'sebelum pajak') + stat('Dibagikan ke anggota', e(F.rupiah(d.dibagikan)), 'users', e(d.anggota.length) + ' anggota berhak') + '</div>' +
          '<div class="grid g-3-2 masuk-3" style="margin-bottom:var(--celah)"><section class="kartu pad"><div class="kartu-kepala"><div class="judul-k"><h2>Pembagian ke pos</h2><p>Hijau: dibagikan kepada anggota</p></div>' + '<button class="btn kecil" data-a="simulasi">' + ik('sliders-horizontal', 'kecil') + (st.edit ? 'Hitung simulasi' : 'Simulasi persentase') + '</button>' + '</div>' +
          d.pos.map(function (x, i) { return '<div class="pos-bar' + (x.dibagi ? ' dibagi' : '') + '"><span class="kecil"><b>' + e(x.nama) + '</b>' + (x.ket ? '<small class="redup" style="display:block">' + e(x.ket) + '</small>' : '') + '</span>' +
            '<span class="baris" style="gap:10px;align-items:center">' + (st.edit ? '<input class="inp inp-sel" data-persen="' + i + '" inputmode="decimal" value="' + e(String(x.persen).replace('.', ',')) + '" aria-label="Persen ' + e(x.nama) + '">' : '<span class="badge">' + pct(x.persen) + '</span>') + '<b class="uang">' + e(F.rupiah(x.nilai)) + '</b></span><span class="jalur"><i style="width:' + Math.min(100, x.persen) + '%"></i></span></div>'; }).join('') +
          '<div class="baris antara" style="margin-top:12px"><b>Jumlah</b><b class="uang">' + e(F.rupiah(d.pos.reduce(function (a, x) { return a + x.nilai; }, 0))) + '</b></div></section>' +
          '<section class="kartu pad"><div class="kartu-kepala"><div class="judul-k"><h2>Dasar perhitungan</h2></div></div><dl class="daftar-def"><dt>SHU yang dibagi</dt><dd>' + (d.dasar === 'setelah_pajak' ? 'Setelah pajak' : 'Sebelum pajak') + '</dd>' +
          '<dt>Jasa modal</dt><dd>Simpanan ' + e(d.dasar_modal.join(' + ')) + ' per ' + e(F.tanggal(d.sampai, 'panjang')) + '</dd><dt>Jasa usaha</dt><dd>' + e([d.dasar_usaha.belanja ? 'belanja gerai' : '', d.dasar_usaha.jasa ? 'jasa pinjaman dibayar' : ''].filter(Boolean).join(' + ')) + '</dd><dt>Yang berhak</dt><dd>Anggota aktif</dd><dt>Pembulatan</dt><dd>Rupiah; selisih ke bagian terbesar</dd></dl>' +
          (bend ? '<a class="btn kecil hantu" href="#/pengaturan?tab=shu-pajak" style="margin-top:8px">' + ik('settings', 'kecil') + 'Ubah pos & dasar</a>' : '') +
          '<div class="label-grup" style="margin:16px 0 8px">Riwayat versi</div>' + (d.versi.length ? d.versi.map(function (v) {
            var sv = ST_VERSI[v.status] || ['', v.status];
            return '<div class="versi-item' + (v.status === 'diganti' ? ' lama' : '') + '"><div class="baris antara atas" style="gap:8px"><b class="kecil">Versi ' + e(v.versi) + ' · <span class="uang">' + e(F.rupiah(v.shu_dibagi)) + '</span></b><span class="badge ' + sv[0] + '">' + e(sv[1]) + '</span></div>' +
              '<div class="mini redup">Disimpan ' + e(F.tanggal(String(v.dibuat_pada).slice(0, 10))) + (v.tanggal_rat ? ' · RAT ' + e(F.tanggal(v.tanggal_rat)) : '') + (v.catatan ? ' · ' + e(v.catatan) : '') + '</div>' +
              '<div class="baris" style="gap:6px;margin-top:8px"><button class="btn kecil hantu" data-a="lihat" data-id="' + e(v.id) + '">' + ik('printer', 'kecil') + 'Cetak</button>' + (bend && v.status === 'usulan' ? '<button class="btn kecil" data-a="tetapkan" data-id="' + e(v.id) + '">' + ik('badge-check', 'kecil') + 'Tetapkan RAT</button>' : '') + '</div></div>';
          }).join('') : '<p class="kecil redup">Belum ada usulan tersimpan.</p>') + '</section></div>' +
          '<section class="kartu masuk-4"><div class="kartu-kepala pad"><div class="judul-k"><h2>Besaran SHU anggota</h2><p>Jasa modal ' + e(F.rupiah(d.total.jasa_modal)) + ' · Jasa usaha ' + e(F.rupiah(d.total.jasa_usaha)) + '</p></div>' + (bend && st.peny ? '<button class="btn kecil primer" data-a="hitung">' + ik('refresh-cw', 'kecil') + 'Hitung ulang</button>' : '') + '</div>' +
          '<div class="saring"><div class="grup-inp">' + ik('search') + '<input class="inp" type="search" data-cari-ang placeholder="Cari nama atau nomor anggota…" value="' + e(st.cari || '') + '" aria-label="Cari anggota"></div></div>' +
          (rows.length ? '<div class="tabel-wadah"><table class="tabel responsif kecil-tabel tabel-shu"><thead><tr><th>Anggota</th><th class="uang">Simpanan</th><th class="uang">Belanja</th><th class="uang">Jasa pinjaman</th>' + (bend ? '<th class="uang">Penyesuaian</th>' : '') + '<th class="uang">Transaksi</th><th class="uang">Jasa modal</th><th class="uang">Jasa usaha</th><th class="uang">SHU diterima</th></tr></thead><tbody>' +
            rows.slice((hal - 1) * per, hal * per).map(function (r) {
              return '<tr><td class="utama-m" data-l="Anggota"><b class="kecil" style="display:block">' + e(r.nama) + '</b><small class="redup">' + e(r.no_anggota) + '</small></td><td class="uang" data-l="Simpanan">' + X.rp(r.modal) + '</td><td class="uang" data-l="Belanja">' + X.rp(r.belanja) + '</td><td class="uang" data-l="Jasa pinjaman">' + X.rp(r.jasa) + '</td>' +
                (bend ? '<td class="uang" data-l="Penyesuaian"><input class="inp inp-sel uang-inp" data-peny="' + e(r.anggota_id) + '" inputmode="numeric" value="' + (r.penyesuaian ? F.ribuan(r.penyesuaian) : '') + '" placeholder="0" aria-label="Penyesuaian transaksi ' + e(r.nama) + '"></td>' : '') +
                '<td class="uang" data-l="Transaksi">' + X.rp(r.transaksi) + '</td><td class="uang" data-l="Jasa modal">' + X.rp(r.jasa_modal) + '</td><td class="uang" data-l="Jasa usaha">' + X.rp(r.jasa_usaha) + '</td><td class="uang" data-l="SHU"><b>' + X.rp(r.total) + '</b></td></tr>';
            }).join('') + '</tbody><tfoot><tr><td>Jumlah (' + e(d.anggota.length) + ')</td><td class="uang">' + X.rp(d.total.modal) + '</td><td class="uang">' + X.rp(d.total.belanja) + '</td><td class="uang">' + X.rp(d.total.jasa) + '</td>' + (bend ? '<td class="uang">' + X.rp(d.total.penyesuaian) + '</td>' : '') + '<td class="uang">' + X.rp(d.total.transaksi) + '</td><td class="uang">' + X.rp(d.total.jasa_modal) + '</td><td class="uang">' + X.rp(d.total.jasa_usaha) + '</td><td class="uang">' + X.rp(d.total.shu) + '</td></tr></tfoot></table></div>'
            : UI.kosong('Tidak ada anggota', cari ? 'Tidak ada yang cocok dengan pencarian.' : 'Belum ada anggota aktif pada tahun buku ini.', '', 'users')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + (bend ? 'Penyesuaian: transaksi anggota yang tidak tercatat lewat Kasir/Simpan Pinjam (boleh negatif). ' : '') + e(rows.length) + ' anggota</span>' + X.paginasi(rows.length, hal, per) + '</div></section>';
        var refCetak = akhir && !ubahan ? akhir.id : 'T' + d.tahun;
        ctx.on('change', 'select[data-f=tahun]', function (s) { X.saring(ctx, { tahun: s.value }); });
        var cariInp = ctx.el.querySelector('[data-cari-ang]'); cariInp.addEventListener('input', MR.U.debounce(function () { st.cari = cariInp.value.trim(); st.hal = 1; R.muatUlang(); st.fokus = true; }, 300));
        if (st.fokus) { st.fokus = false; ctx.nanti(function () { cariInp.focus(); var n = cariInp.value.length; try { cariInp.setSelectionRange(n, n); } catch (x) { } }); }
        ctx.on('click', '[data-a=hal]', function (b) { if (!b.disabled) { st.hal = Number(b.dataset.h); R.muatUlang(); } });
        ctx.on('change', '[data-peny]', function (i) { st.peny = st.peny || Object.assign({}, d.penyesuaian || {}); var v = F.bulat(i.value); if (v) st.peny[i.dataset.peny] = v; else delete st.peny[i.dataset.peny]; R.muatUlang(); });
        ctx.aksi({
          simulasi: function () {
            if (!st.edit) { st.edit = true; return R.muatUlang(); }
            var pos = d.pos.map(function (x, i) { var inp = ctx.el.querySelector('[data-persen="' + i + '"]'); return { id: x.id, nama: x.nama, persen: Number(String(inp.value).replace(',', '.')) || 0, peran: x.peran, ket: x.ket }; });
            var t = Math.round(pos.reduce(function (a, x) { return a + x.persen; }, 0) * 100) / 100; if (t !== 100) return UI.toast('Jumlah persen ' + String(t).replace('.', ',') + '% — harus 100%.', 'warn');
            st.pos = pos; st.edit = false; R.muatUlang();
          },
          reset: function () { st.pos = null; st.peny = null; st.edit = false; R.muatUlang(); },
          hitung: function () { R.muatUlang(); },
          cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_shu', refCetak); }).catch(function () { }); },
          lihat: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_shu', b.dataset.id); }).catch(function () { }); },
          simpan: function (btn) {
            if (st.pos) return UI.toast('Simulasi persentase tidak disimpan sebagai usulan. Ubah pos di Pengaturan → SHU & Pajak bila sudah diputuskan, atau tekan Kembalikan.', 'warn');
            var m = UI.modal({ judul: 'Simpan usulan SHU ' + d.tahun, ikon: '<span class="ikon-kotak">' + ik('save') + '</span>', sub: 'SHU dibagi ' + e(F.rupiah(d.shu_dibagi)) + ' · ' + e(d.anggota.length) + ' anggota. Usulan lama yang belum ditetapkan akan diganti versi ini.',
              isi: '<form class="form" novalidate>' + X.fld('catatan', 'Catatan (opsional)', X.inp('catatan', '', { attr: ' maxlength="240"', ph: 'Contoh: usulan untuk RAT Maret' })) + '</form>', kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Simpan usulan</button>' });
            m.aksi({ ok: function (b) { UI.kerja(b, function () { return T('shu.simpan', { tahun: d.tahun, penyesuaian: st.peny || d.penyesuaian || {}, catatan: m.el.querySelector('[name=catatan]').value }); }).then(function (r) { m.tutup(); st.peny = null; UI.toast('Usulan SHU versi ' + r.versi + ' tersimpan.', 'ok', { aksi: { label: 'Cetak', fn: function () { Cetak.cetak('lap_shu', r.id).catch(UI.galat); } } }); R.muatUlang(); }).catch(function () { }); } });
          },
          tetapkan: function (b) {
            var m = UI.modal({ judul: 'Tetapkan hasil Rapat Anggota', ikon: '<span class="ikon-kotak">' + ik('badge-check') + '</span>', sub: 'Usulan ditandai "Ditetapkan RAT". Penetapan sebelumnya (bila ada) menjadi riwayat.',
              isi: '<form class="form" novalidate>' + X.fld('tanggal_rat', 'Tanggal Rapat Anggota', X.inp('tanggal_rat', X.hariIni(), { type: 'date' }), { wajib: true }) + X.fld('catatan', 'Catatan / nomor keputusan', X.inp('catatan', '', { attr: ' maxlength="240"' })) + '</form>',
              kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Tetapkan</button>' });
            var fm = m.el.querySelector('form');
            m.aksi({ ok: function (bt) { var v = X.baca(fm); UI.kerja(bt, function () { return T('shu.tetapkan', { id: b.dataset.id, tanggal_rat: v.tanggal_rat, catatan: v.catatan }); }, { form: fm }).then(function () { m.tutup(); UI.toast('SHU ditetapkan.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
          },
          ekspor: function (b) {
            var sub = 'Tahun buku ' + d.tahun + ' · SHU dibagi ' + F.rupiah(d.shu_dibagi);
            var lPos = { nama: 'Pos SHU', judul: ['Usulan Pembagian SHU', sub], kolom: [{ l: 'Pos', lebar: 30 }, { l: 'Persen', lebar: 9 }, { l: 'Dibagikan ke anggota', lebar: 18 }, { l: 'Jumlah', uang: 1 }, { l: 'Keterangan', lebar: 36 }], baris: d.pos.map(function (x) { return [x.nama, pct(x.persen), x.dibagi ? 'Ya' : 'Tidak', x.nilai, x.ket]; }), total: ['Jumlah', '100%', '', d.pos.reduce(function (a, x) { return a + x.nilai; }, 0), ''] };
            var kolA = [{ l: 'No. anggota', lebar: 13 }, { l: 'Nama', lebar: 26 }, { l: 'Simpanan', uang: 1 }, { l: 'Belanja', uang: 1 }, { l: 'Jasa pinjaman', uang: 1 }, { l: 'Penyesuaian', uang: 1 }, { l: 'Transaksi', uang: 1 }, { l: 'Jasa modal', uang: 1 }, { l: 'Jasa usaha', uang: 1 }, { l: 'SHU diterima', uang: 1 }];
            var barisA = d.anggota.map(function (r) { return [r.no_anggota, r.nama, r.modal, r.belanja, r.jasa, r.penyesuaian, r.transaksi, r.jasa_modal, r.jasa_usaha, r.total]; }), totA = ['', 'Jumlah', d.total.modal, d.total.belanja, d.total.jasa, d.total.penyesuaian, d.total.transaksi, d.total.jasa_modal, d.total.jasa_usaha, d.total.shu];
            Ekspor.menu(b, { excel: function () { return Ekspor.excel('SHU ' + d.tahun, [lPos, { nama: 'SHU Anggota', judul: ['Besaran SHU Anggota', sub], kolom: kolA, baris: barisA, total: totA }]); }, pdf: function () { return Cetak.pdf('lap_shu', refCetak); }, pdfLabel: 'PDF usulan RAT' });
          }
        });
      });
    }
  });

  /* ======================= PAJAK ======================= */
  var ST_MASA = { disetor: ['sukses', 'Disetor'], nihil: ['', 'Nihil'], berjalan: ['utama', 'Bulan berjalan'], terlambat: ['bahaya', 'Terlambat'], belum: ['peringatan', 'Belum disetor'], tidak_berlaku: ['', 'Tarif umum'] };
  function formSetor(b, sesudah) {
    var m = UI.modal({ judul: 'Catat setoran PPh final · ' + F.periodeLabel(b.periode, true), ikon: '<span class="ikon-kotak">' + ik('landmark') + '</span>', sub: 'PPh final masa ini ' + e(F.rupiah(b.pph)) + ' · batas setor ' + e(F.tanggal(b.batas_setor, 'panjang')) + '. Setoran dengan NTPN dianggap sudah lapor masa (LKP). Jurnal pembayaran dibuat terpisah bila perlu (O2).',
      isi: '<form class="form" novalidate>' + X.fld('tanggal_setor', 'Tanggal setor', X.inp('tanggal_setor', b.tanggal_setor || X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) + X.fld('jumlah', 'Jumlah disetor', X.uangInp('jumlah', b.pph), { l: 'l2' }) +
        X.fld('ntpn', 'NTPN', X.inp('ntpn', b.ntpn, { attr: ' maxlength="40"', ph: 'Nomor transaksi penerimaan negara' }), { l: 'l2' }) + X.fld('tanggal_lapor', 'Tanggal lapor', X.inp('tanggal_lapor', b.tanggal_lapor || '', { type: 'date' }), { l: 'l2', bantu: 'Kosongkan bila sama dengan tanggal setor.' }) +
        X.fld('keterangan', 'Keterangan', X.inp('keterangan', b.keterangan, { attr: ' maxlength="200"' })) + '</form>',
      kaki: (b.tanggal_setor ? '<button class="btn bahaya" data-a="hapus">Hapus catatan</button>' : '') + '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Simpan</button>' });
    var f = m.el.querySelector('form');
    m.aksi({
      ok: function (bt) { var v = X.baca(f); UI.kerja(bt, function () { return T('pajak.setor', { periode: b.periode, tanggal_setor: v.tanggal_setor, jumlah: v.jumlah, ntpn: v.ntpn, tanggal_lapor: v.tanggal_lapor, keterangan: v.keterangan }); }, { form: f }).then(function () { m.tutup(); UI.toast('Setoran ' + F.periodeLabel(b.periode, true) + ' tercatat.', 'ok'); sesudah(); }).catch(function () { }); },
      hapus: function (bt) { UI.kerja(bt, function () { return T('pajak.setor', { periode: b.periode, hapus: true }); }).then(function () { m.tutup(); UI.toast('Catatan setoran dihapus.', 'ok'); sesudah(); }).catch(function () { }); }
    });
  }
  function kelolaBunga(per0) {
    var m = UI.laci({ judul: 'Bunga simpanan sukarela', lebar: true, ikon: '<span class="ikon-kotak">' + ik('percent') + '</span>', kaki: false, isi: '<div class="kerangka" style="height:240px"></div>' });
    function muat(per) {
      Q('bunga.data', { periode: per }, { paksa: true }).then(function (d) {
        if (m.tertutup) return;
        var opsi = []; for (var i = 1; i <= 13; i++) { var p = F.tambahBulan(X.hariIni().slice(0, 7), -i); opsi.push('<option value="' + p + '"' + (p === d.periode ? ' selected' : '') + '>' + e(F.periodeLabel(p, true)) + '</option>'); }
        m.isi.innerHTML = '<div class="baris bungkus" style="gap:10px;margin-bottom:12px"><select class="inp" data-per style="width:auto" aria-label="Bulan">' + opsi.join('') + '</select><span class="badge ' + (d.aktif ? 'sukses' : '') + '">' + (d.aktif ? 'Aktif · ' + pct(d.tarif) + '/tahun · saldo ' + (d.basis === 'akhir' ? 'akhir bulan' : 'terendah') : 'Nonaktif') + '</span></div>' +
          '<p class="kecil redup" style="margin-bottom:10px">Pajak bunga orang pribadi: 0% sampai ' + e(F.rupiah(d.batas)) + ' per bulan; di atas batas ' + pct(d.tarif_pajak) + ' dari seluruh bunga. Bukti potong dibuat tiap bulan walau pajaknya nol.</p>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif kecil-tabel"><thead><tr><th>Anggota</th><th class="uang">Saldo dasar</th><th class="uang">Bunga</th><th class="uang">Pajak</th><th class="uang">Diterima</th><th>Bukti potong</th></tr></thead><tbody>' +
            d.baris.map(function (r) { return '<tr><td class="utama-m" data-l="Anggota"><b class="kecil">' + e(r.nama) + '</b><small class="redup" style="display:block">' + e(r.no_anggota) + '</small></td><td class="uang" data-l="Saldo">' + X.rp(r.saldo_dasar) + '</td><td class="uang" data-l="Bunga">' + X.rp(r.bunga) + '</td><td class="uang" data-l="Pajak">' + X.rp(r.pajak) + '</td><td class="uang" data-l="Diterima">' + X.rp(r.bersih) + '</td><td data-l="Bukti potong">' + (r.id ? '<a href="#" data-a="bp" data-id="' + e(r.id) + '" class="angka">' + e(r.no_bukti_potong) + '</a> <span class="badge ' + (r.status === 'dibayar' ? 'sukses' : 'peringatan') + '">' + (r.status === 'dibayar' ? 'Dibayar' : 'Terutang') + '</span>' : '<span class="samar">belum diproses</span>') + '</td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="2">Jumlah</td><td class="uang">' + X.rp(d.total_bunga) + '</td><td class="uang">' + X.rp(d.total_pajak) + '</td><td class="uang">' + X.rp(d.total_bersih) + '</td><td></td></tr></tfoot></table></div>' : UI.kosong('Tidak ada bunga', d.aktif ? 'Tidak ada saldo sukarela pada bulan ini.' : 'Aktifkan bunga di Pengaturan → Unit Usaha.', '', 'percent')) +
          '<div class="bilah-aksi" style="justify-content:flex-start;margin-top:14px">' + (d.aktif && !d.diproses && d.baris.length ? '<button class="btn primer" data-a="proses"' + (d.selesai_bulan ? '' : ' disabled') + '>' + ik('check') + 'Proses bunga ' + e(F.periodeLabel(d.periode)) + '</button>' : '') +
          (d.terutang ? '<button class="btn primer" data-a="bayar">' + ik('banknote') + 'Bayarkan</button><button class="btn bahaya" data-a="batal">' + ik('ban') + 'Batalkan proses</button>' : '') + '</div>' +
          (d.aktif && !d.selesai_bulan ? '<p class="mini redup">Bunga diproses setelah bulan berakhir.</p>' : '');
        m.isi.querySelector('[data-per]').onchange = function () { muat(this.value); };
        m.aksi({
          bp: function (b) { Cetak.cetak('bukti_potong', b.dataset.id).catch(UI.galat); },
          proses: function (b) { UI.kerja(b, function () { return T('bunga.proses', { periode: d.periode, persetujuan_lengkap: true }); }).then(function (r) { UI.toast('Bunga ' + F.periodeLabel(d.periode) + ' diproses: ' + r.no_bukti + ' · ' + r.anggota + ' bukti potong.', 'ok'); muat(d.periode); R.muatUlang(); }).catch(function () { }); },
          bayar: function () {
            var mb = UI.modal({ judul: 'Bayarkan bunga ' + F.periodeLabel(d.periode, true), sub: 'Bukti Kas Keluar: Debit 2120 Utang Bunga, Kredit Kas/Bank (bunga bersih)' + (d.total_pajak ? ' dan 2130 Utang Pajak (PPh dipotong ' + e(F.rupiah(d.total_pajak)) + ')' : '') + '.',
              isi: '<form class="form" novalidate>' + X.fld('tanggal', 'Tanggal bayar', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l2' }) + '<div class="fld l2"><label>Dibayar dari</label>' + X.segmenNilai('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank']], 'bank') + '</div></form>',
              kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Bayar ' + e(F.rupiah(d.total_bersih)) + '</button>' });
            mb.aksi({ ok: function (bt) { var v = X.baca(mb.el.querySelector('form')); UI.kerja(bt, function () { return T('bunga.bayar', { periode: d.periode, tanggal: v.tanggal, sumber_dana: v.sumber_dana, persetujuan_lengkap: true }); }).then(function (r) { mb.tutup(); UI.toast('Bunga dibayar · ' + r.no_bukti + '.', 'ok'); muat(d.periode); R.muatUlang(); }).catch(function () { }); } });
          },
          batal: function () { UI.konfirmasi({ judul: 'Batalkan proses bunga ' + F.periodeLabel(d.periode, true) + '?', pesan: 'Bukti Memorial bunga dibatalkan sesuai mode koreksi; bukti potong ditandai DIBATALKAN.', alasan: 'Alasan', ok: 'Batalkan', bahaya: true }).then(function (al) { if (al) T('bunga.batal', { periode: d.periode, alasan: al }).then(function () { UI.toast('Proses bunga dibatalkan.', 'ok'); muat(d.periode); R.muatUlang(); }).catch(UI.galat); }); }
        });
      }).catch(function (er) { m.tutup(); UI.galat(er); });
    }
    muat(per0);
  }
  R.daftar('pajak', {
    judul: 'Pajak', kerangka: 'tabel', peran: ['bendahara', 'pengurus'],
    muat: function (q) { return [['pajak.data', { tahun: q.tahun || '' }]]; },
    render: function (ctx) {
      var bend = X.peran() === 'bendahara', q = ctx.q;
      return Q('pajak.data', { tahun: q.tahun || '' }).then(function (d) {
        if (ctx.basi()) return;
        var k = d.kategori, final = k.kategori === 'final', manual = d.koreksi.manual || [];
        ctx.el.innerHTML = X.kepala('Pajak', 'Tahun pajak ' + e(d.tahun) + '. Nilai awal dari LKP dan belum diverifikasi ke peraturan terbaru — semua tarif dan batas dapat diubah di Pengaturan → SHU & Pajak.',
          pilihTahun(d) + '<button class="btn" data-a="laporan">' + ik('printer', 'kecil') + 'Laporan ke atasan</button>' + Ekspor.tombol()) +
          (!d.profil.tahun_terdaftar_pajak ? '<div class="banner peringatan masuk-2" style="margin-bottom:var(--celah)">' + ik('info') + '<div class="tumbuh">Tahun terdaftar sebagai wajib pajak belum diisi, sehingga kategori dianggap koperasi baru (PPh final). ' + (bend ? '<a href="#/pengaturan?tab=profil">Isi di Profil Koperasi</a>.' : '') + '</div></div>' : '') +
          (d.kalender.length ? '<div class="masuk-2" style="margin-bottom:var(--celah)">' + d.kalender.map(function (c) { return '<div class="banner ' + (c.terlambat ? 'bahaya' : 'peringatan') + '" style="margin-bottom:8px">' + ik('calendar-clock') + '<div class="tumbuh"><b>' + (c.terlambat ? 'Terlambat: ' : '') + e(c.judul) + '</b> — ' + e(c.sub) + '</div></div>'; }).join('') + '</div>' : '') +
          '<div class="grid g4 kpi kpi-geser masuk-2" style="margin-bottom:var(--celah)">' + stat('Peredaran bruto', e(F.rupiah(d.peredaran.total)), 'store', d.peredaran.per_akun.map(function (a) { return e(a.kode) + ' ' + e(F.rupiah(a.nilai)); }).join(' · ') || 'belum ada') +
          stat(final ? 'PPh final setahun' : 'PPh badan (tarif umum)', e(F.rupiah(d.pajak_tahun)), 'percent', final ? pct(d.tarif_final) + ' × peredaran bruto' : pct(d.tarif_efektif) + ' × laba kena pajak') + stat('SHU setelah pajak', e(F.rupiah(d.shu_setelah_pajak)), 'trending-up', 'SHU sebelum pajak ' + e(F.rupiah(d.phu.shu))) +
          stat('SPT Tahunan Badan', e(F.tanggal(d.spt.batas)), 'calendar', d.spt.status === 'dilapor' ? '<span class="nilai-masuk">Dilapor ' + e(F.tanggal(d.spt.tanggal_lapor)) + '</span>' : d.spt.status === 'terlambat' ? '<span class="nilai-keluar">Terlambat</span>' : 'batas lapor') + '</div>' +
          '<section class="kartu pad masuk-3" style="margin-bottom:var(--celah)"><div class="kategori-pajak"><span class="ikon-kotak">' + ik(final ? 'badge-check' : 'scale') + '</span><div class="tumbuh"><h2>' + (final ? 'PPh final ' + pct(d.tarif_final) + ' dari peredaran bruto' : 'Tarif umum: ' + pct(d.tarif_umum) + ' diskon ' + pct(d.diskon_umum) + ' (efektif ' + pct(d.tarif_efektif) + ') dari laba kena pajak') + '</h2>' +
          '<p class="kecil redup" style="margin-top:4px">' + (k.timpa ? 'Ditetapkan manual oleh ' + e(k.timpa.oleh || 'Admin') + ': ' + e(k.timpa.alasan) + ' (otomatis: ' + (k.otomatis === 'final' ? 'PPh final' : 'tarif umum') + ').' : e(k.alasan)) + '</p>' +
          '<p class="mini redup" style="margin-top:6px">Subjek pajak: ' + e(d.profil.nama) + ' sebagai wajib pajak badan' + (d.profil.npwp ? ' · NPWP ' + e(d.profil.npwp) : ' (NPWP belum diisi)') + '. Objek: penjualan barang & jasa pinjaman (akun bertanda objek peredaran). SHU yang diterima anggota bukan objek pajak (UU PPh Pasal 4 ayat 3).</p></div>' +
          (bend ? '<div class="tumpuk" style="gap:6px">' + (k.timpa ? '<button class="btn kecil" data-a="otomatis">Kembalikan otomatis</button>' : '<button class="btn kecil" data-a="timpa">Timpa kategori</button>') + '</div>' : '') + '</div></section>' +
          '<section class="kartu masuk-3" style="margin-bottom:var(--celah)"><div class="kartu-kepala pad"><div class="judul-k"><h2>' + (final ? 'PPh final per masa' : 'Peredaran bruto per masa') + '</h2><p>Setor paling lambat tanggal ' + e(d.setelan.tgl_setor) + ' dan lapor tanggal ' + e(d.setelan.tgl_lapor) + ' bulan berikutnya</p></div></div>' +
          '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Masa</th><th class="uang">Peredaran bruto</th><th class="uang">PPh final</th><th>Batas setor</th><th>Status</th><th>NTPN</th>' + (bend ? '<th></th>' : '') + '</tr></thead><tbody>' +
          d.bulan.map(function (b, i) { var s = ST_MASA[b.status] || ['', b.status]; return '<tr><td data-l="Masa">' + e(F.periodeLabel(b.periode, true)) + '</td><td class="uang" data-l="Bruto">' + X.rp(b.bruto) + '</td><td class="uang" data-l="PPh"><b>' + X.rp(b.pph) + '</b></td><td data-l="Batas setor">' + X.tgl(b.batas_setor) + '</td><td data-l="Status" class="masa-status"><span class="sel-tumpuk"><span class="badge ' + s[0] + '">' + e(s[1]) + '</span>' + (b.tanggal_setor ? '<small class="redup">' + e(F.tanggal(b.tanggal_setor)) + '</small>' : '') + '</span></td><td data-l="NTPN"><span class="angka kecil">' + e(b.ntpn || '—') + '</span></td>' +
            (bend ? '<td class="aksi-m" style="width:1%;white-space:nowrap">' + (final && b.pph && b.status !== 'berjalan' ? '<button class="btn kecil' + (b.status === 'disetor' ? ' hantu' : '') + '" data-a="setor" data-i="' + i + '">' + (b.status === 'disetor' ? 'Ubah' : 'Catat setoran') + '</button>' : '') + '</td>' : '') + '</tr>'; }).join('') +
          '</tbody><tfoot><tr><td>Jumlah</td><td class="uang">' + X.rp(d.peredaran.total) + '</td><td class="uang">' + X.rp(d.pph_final) + '</td><td colspan="' + (bend ? 4 : 3) + '"></td></tr></tfoot></table></div></section>' +
          '<div class="grid g2 masuk-4" style="margin-bottom:var(--celah)"><section class="kartu pad"><div class="kartu-kepala"><div class="judul-k"><h2>' + (final ? 'Ilustrasi tarif umum' : 'Perhitungan tarif umum') + '</h2><p>' + (final ? 'Persiapan setelah masa PPh final habis' : 'Laba kena pajak × tarif efektif') + '</p></div></div>' +
          '<dl class="daftar-def"><dt>Laba akuntansi (SHU sebelum pajak)</dt><dd>' + X.rp(d.phu.shu) + '</dd><dt>Koreksi fiskal positif</dt><dd>' + X.rp(d.koreksi.positif) + '</dd><dt>Koreksi fiskal negatif</dt><dd>' + X.rp(-d.koreksi.negatif) + '</dd><dt><b>Laba kena pajak</b></dt><dd><b>' + X.rp(d.laba_kena_pajak) + '</b></dd><dt>Tarif efektif</dt><dd>' + e(pct(d.tarif_efektif)) + '</dd><dt><b>PPh badan</b></dt><dd><b>' + X.rp(d.pph_umum) + '</b></dd></dl>' +
          '<div class="label-grup" style="margin:14px 0 8px">Koreksi fiskal — biaya yang tidak boleh dikurangkan</div>' +
          (d.beban.length ? d.beban.map(function (a) { return '<label class="cek" style="margin-bottom:6px"><input type="checkbox" data-kor value="' + e(a.kode) + '"' + (a.tidak_boleh ? ' checked' : '') + (bend ? '' : ' disabled') + '><span class="kecil">' + e(a.kode + ' ' + a.nama) + ' · ' + e(F.rupiah(a.nilai)) + '</span></label>'; }).join('') : '<p class="kecil redup">Belum ada beban tahun ini.</p>') +
          '<div data-manual>' + manual.map(function (x, i) { return '<div class="baris" style="gap:6px;margin-top:6px" data-mn><input class="inp" data-k="uraian" value="' + e(x.uraian) + '" placeholder="Uraian koreksi"' + (bend ? '' : ' disabled') + '><select class="inp" data-k="jenis" style="width:auto"' + (bend ? '' : ' disabled') + '><option value="positif"' + (x.jenis !== 'negatif' ? ' selected' : '') + '>+</option><option value="negatif"' + (x.jenis === 'negatif' ? ' selected' : '') + '>−</option></select><input class="inp uang-inp" data-k="jumlah" value="' + F.ribuan(x.jumlah) + '" style="width:130px"' + (bend ? '' : ' disabled') + '></div>'; }).join('') + '</div>' +
          (bend ? '<div class="baris" style="gap:8px;margin-top:10px"><button class="btn kecil hantu" data-a="tambahKor">' + ik('plus', 'kecil') + 'Koreksi lain</button><button class="btn kecil primer" data-a="simpanKor">Simpan koreksi</button></div>' : '') +
          '<p class="mini redup" style="margin-top:10px">Contoh LKP — boleh dikurangkan: gaji pegawai, listrik & air. Tidak boleh: pembagian SHU, denda pajak, pengeluaran pribadi pengurus, sumbangan yang tidak diatur (UU PPh Pasal 6 & 9).</p></section>' +
          '<section class="kartu pad"><div class="kartu-kepala"><div class="judul-k"><h2>SPT Tahunan & bunga simpanan</h2></div></div>' +
          '<dl class="daftar-def"><dt>Batas lapor SPT ' + e(d.tahun) + '</dt><dd>' + X.tgl(d.spt.batas, 'panjang') + '</dd><dt>Status</dt><dd>' + (d.spt.status === 'dilapor' ? '<span class="badge sukses">Dilapor ' + e(F.tanggal(d.spt.tanggal_lapor)) + '</span>' + (d.spt.kurang_bayar ? ' · kurang bayar ' + e(F.rupiah(d.spt.kurang_bayar)) : '') : '<span class="badge ' + (d.spt.status === 'terlambat' ? 'bahaya' : 'peringatan') + '">' + (d.spt.status === 'terlambat' ? 'Terlambat' : 'Belum dilapor') + '</span>') + '</dd>' + (d.spt.keterangan ? '<dt>Catatan</dt><dd>' + e(d.spt.keterangan) + '</dd>' : '') + '</dl>' +
          (bend ? '<button class="btn kecil" data-a="spt" style="margin-top:8px">' + ik('clipboard-check', 'kecil') + 'Catat lapor SPT</button>' : '') +
          '<hr class="garis"><div class="label-grup" style="margin-bottom:8px">Bunga simpanan sukarela & bukti potong</div>' +
          (d.bunga.bulan.length ? '<div class="tabel-wadah"><table class="tabel responsif kecil-tabel"><thead><tr><th>Masa</th><th class="uang">Anggota</th><th class="uang">Bunga</th><th class="uang">PPh dipotong</th></tr></thead><tbody>' + d.bunga.bulan.map(function (b) { return '<tr><td data-l="Masa">' + e(F.periodeLabel(b.periode, true)) + '</td><td class="uang" data-l="Anggota">' + e(b.n) + '</td><td class="uang" data-l="Bunga">' + X.rp(b.bunga) + '</td><td class="uang" data-l="PPh">' + X.rp(b.pajak) + '</td></tr>'; }).join('') + '</tbody></table></div>'
            : '<p class="kecil redup">' + (d.bunga.aktif ? 'Belum ada bunga diproses tahun ini.' : 'Bunga simpanan sukarela nonaktif (bawaan).' + (bend ? ' Aktifkan di <a href="#/pengaturan?tab=usaha">Pengaturan → Unit Usaha</a> bila koperasi memberi bunga.' : '')) + '</p>') +
          (bend && (d.bunga.aktif || d.bunga.bulan.length) ? '<button class="btn kecil" data-a="bunga" style="margin-top:10px">' + ik('percent', 'kecil') + 'Kelola bunga bulanan</button>' : '') + '</section></div>';
        ctx.on('change', 'select[data-f=tahun]', function (s) { X.saring(ctx, { tahun: s.value }); });
        var segar = function () { R.muatUlang(); };
        ctx.aksi({
          laporan: function (b) { UI.kerja(b, function () { return Cetak.cetak('lap_pajak', String(d.tahun)); }).catch(function () { }); },
          setor: function (b) { formSetor(d.bulan[+b.dataset.i], segar); },
          bunga: function () { kelolaBunga(F.tambahBulan(X.hariIni().slice(0, 7), -1)); },
          timpa: function () {
            var m = UI.modal({ judul: 'Timpa kategori pajak ' + d.tahun, sub: 'Otomatis: ' + (k.otomatis === 'final' ? 'PPh final' : 'tarif umum') + '. Penimpaan dicatat beserta alasannya di Audit Log.',
              isi: '<form class="form" novalidate><div class="fld"><label>Kategori</label>' + X.segmenNilai('kategori', [['final', 'PPh final'], ['umum', 'Tarif umum']], k.otomatis === 'final' ? 'umum' : 'final') + '</div>' + X.fld('alasan', 'Alasan', X.inp('alasan', '', { attr: ' maxlength="240"', ph: 'Contoh: surat keterangan dari KPP tanggal …' }), { wajib: true }) + '</form>',
              kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Simpan</button>' });
            var fm = m.el.querySelector('form');
            m.aksi({ ok: function (b) { var v = X.baca(fm); if (v.alasan.trim().length < 10) return UI.tandaiGalat(fm, { alasan: 'Minimal 10 huruf.' }); UI.kerja(b, function () { return T('pajak.kategori', { tahun: d.tahun, kategori: v.kategori, alasan: v.alasan }); }, { form: fm }).then(function () { m.tutup(); UI.toast('Kategori pajak ditimpa.', 'ok'); segar(); }).catch(function () { }); } });
          },
          otomatis: function (b) { UI.kerja(b, function () { return T('pajak.kategori', { tahun: d.tahun, kategori: '' }); }).then(function () { UI.toast('Kategori kembali otomatis.', 'ok'); segar(); }).catch(function () { }); },
          tambahKor: function () { ctx.el.querySelector('[data-manual]').insertAdjacentHTML('beforeend', '<div class="baris" style="gap:6px;margin-top:6px" data-mn><input class="inp" data-k="uraian" placeholder="Uraian koreksi"><select class="inp" data-k="jenis" style="width:auto"><option value="positif">+</option><option value="negatif">−</option></select><input class="inp uang-inp" data-k="jumlah" placeholder="0" style="width:130px"></div>'); },
          simpanKor: function (b) {
            var akun = MR.qsa('[data-kor]:checked', ctx.el).map(function (c) { return c.value; }), man = MR.qsa('[data-mn]', ctx.el).map(function (r) { return { uraian: r.querySelector('[data-k=uraian]').value, jenis: r.querySelector('[data-k=jenis]').value, jumlah: F.bulat(r.querySelector('[data-k=jumlah]').value) }; });
            UI.kerja(b, function () { return T('pajak.koreksi', { tahun: d.tahun, akun: akun, manual: man }); }).then(function () { UI.toast('Koreksi fiskal tersimpan.', 'ok'); segar(); }).catch(function () { });
          },
          spt: function () {
            var m = UI.modal({ judul: 'Lapor SPT Tahunan Badan ' + d.tahun, isi: '<form class="form" novalidate>' + X.fld('tanggal_lapor', 'Tanggal lapor', X.inp('tanggal_lapor', d.spt.tanggal_lapor || X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) + X.fld('kurang_bayar', 'Kurang bayar (bila ada)', X.uangInp('kurang_bayar', d.spt.kurang_bayar || ''), { l: 'l2' }) +
              X.fld('nomor', 'Nomor tanda terima', X.inp('nomor', '', { attr: ' maxlength="60"' })) + X.fld('keterangan', 'Keterangan', X.inp('keterangan', d.spt.keterangan, { attr: ' maxlength="200"' })) + '</form>', kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Simpan</button>' });
            var fm = m.el.querySelector('form');
            m.aksi({ ok: function (b) { var v = X.baca(fm); UI.kerja(b, function () { return T('pajak.spt', { tahun: d.tahun, tanggal_lapor: v.tanggal_lapor, kurang_bayar: v.kurang_bayar, nomor: v.nomor, keterangan: v.keterangan }); }, { form: fm }).then(function () { m.tutup(); UI.toast('Lapor SPT tercatat.', 'ok'); segar(); }).catch(function () { }); } });
          },
          ekspor: function (b) {
            var sub = 'Tahun pajak ' + d.tahun + ' · ' + (final ? 'PPh final ' + pct(d.tarif_final) : 'tarif umum');
            var t = { judul: 'Rekap Pajak Penghasilan', kolom: [{ l: 'Masa', lebar: 18 }, { l: 'Peredaran bruto', uang: 1 }, { l: 'PPh final', uang: 1 }, { l: 'Batas setor', lebar: 13 }, { l: 'Tanggal setor', lebar: 13 }, { l: 'NTPN', lebar: 20 }, { l: 'Status', lebar: 14 }],
              baris: d.bulan.map(function (x) { return [F.periodeLabel(x.periode, true), x.bruto, x.pph, F.tanggal(x.batas_setor), x.tanggal_setor ? F.tanggal(x.tanggal_setor) : '', x.ntpn, (ST_MASA[x.status] || ['', x.status])[1]]; }), total: ['Jumlah', d.peredaran.total, d.pph_final, '', '', '', ''] };
            Ekspor.menu(b, { excel: function () { return Ekspor.excel('Pajak ' + d.tahun, [{ nama: 'Pajak', judul: [t.judul, sub], kolom: t.kolom, baris: t.baris, total: t.total }]); }, pdf: function () { return Cetak.pdf('lap_pajak', String(d.tahun)); }, pdfLabel: 'PDF laporan ke atasan' });
          }
        });
      });
    }
  });
})(window, document);
