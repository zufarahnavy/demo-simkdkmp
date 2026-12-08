/* =====================================================================
 * SIM KDKMP — Pengaturan, Pengguna, Audit Log, Bantuan, modul tahap lanjut
 * (PRD 5.1, 5.17, 4.6). Setiap kelompok pengaturan divalidasi ulang di
 * server; Client ID Google disimpan di Script Properties (respons tersamar).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
<<<<<<< HEAD
  var TAB = [['profil', 'Profil Koperasi', 'building-2'], ['simpanan', 'Simpanan & Tahun Buku', 'piggy-bank'], ['mode', 'Mode & Penomoran', 'list-ordered'], ['keamanan', 'Login & Keamanan', 'shield-check'], ['usaha', 'Unit Usaha', 'store'], ['shu-pajak', 'SHU & Pajak', 'percent'], ['akun', 'Bagan Akun', 'book-open'], ['sistem', 'Sistem', 'server']];
  var PERAN_POS = [['cadangan', 'Cadangan (tidak dibagi)'], ['jasa_modal', 'Jasa modal → anggota'], ['jasa_usaha', 'Jasa usaha → anggota'], ['lain', 'Dana lain (tidak dibagi)']];
  function barisPos(x) {
    return '<tr data-pos="' + e(x.id || '') + '"><td data-l="Pos"><input class="inp" data-k="nama" value="' + e(x.nama || '') + '" maxlength="60" aria-label="Nama pos"></td>' +
      '<td data-l="Persen" style="width:110px"><div class="grup-inp"><input class="inp" data-k="persen" inputmode="decimal" value="' + e(String(x.persen == null ? '' : x.persen).replace('.', ',')) + '" aria-label="Persen"><span class="akhiran">%</span></div></td>' +
      '<td data-l="Sifat"><select class="inp" data-k="peran" aria-label="Sifat pos">' + PERAN_POS.map(function (r) { return '<option value="' + r[0] + '"' + (r[0] === (x.peran || 'lain') ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></td>' +
      '<td data-l="Keterangan"><input class="inp" data-k="ket" value="' + e(x.ket || '') + '" maxlength="120" aria-label="Keterangan"></td><td class="aksi-m" style="width:1%"><button type="button" class="btn ikon kecil hantu" data-a="hapusPos" aria-label="Hapus pos">' + ik('x') + '</button></td></tr>';
  }
  function dsm(v) { return String(v == null ? '' : v).replace('.', ','); }
=======
  var TAB = [['profil', 'Profil Koperasi', 'building-2'], ['simpanan', 'Simpanan & Tahun Buku', 'piggy-bank'], ['mode', 'Mode & Penomoran', 'list-ordered'], ['keamanan', 'Login & Keamanan', 'shield-check'], ['akun', 'Bagan Akun', 'book-open'], ['sistem', 'Sistem', 'server']];
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b

  function segarkanBoot() { return Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); if (Shell.terpasang) Shell.pasang(b); Shell.aktifkan(R.sekarang, R.def('pengaturan')); }).catch(function () { }); }
  function simpan(btn, kelompok, nilai, form, sesudah) {
    return UI.kerja(btn, function () { return T('setelan.simpan', { kelompok: kelompok, nilai: nilai }); }, { form: form }).then(function () {
      UI.toast('Pengaturan tersimpan.', 'ok'); segarkanBoot(); if (kelompok === 'profil') TemaApp.segarkan(); if (sesudah) sesudah(); R.muatUlang();
    }).catch(function () { });
  }
  function daftarOrang(nama, isi) {
    return '<div class="tumpuk" style="gap:8px" data-orang="' + nama + '">' + (isi.length ? isi : [{ jabatan: '', nama: '' }]).map(function (o) { return barisOrang(o); }).join('') + '</div><button type="button" class="btn kecil hantu" data-a="tambahOrang" data-untuk="' + nama + '" style="align-self:flex-start;margin-top:6px">' + ik('plus', 'kecil') + 'Tambah</button>';
  }
  function barisOrang(o) { return '<div class="baris" style="gap:8px" data-o><input class="inp" data-j value="' + e(o.jabatan) + '" placeholder="Jabatan" style="max-width:40%"><input class="inp" data-n value="' + e(o.nama) + '" placeholder="Nama"><button type="button" class="btn ikon hantu kecil" data-a="hapusOrang" aria-label="Hapus">' + ik('x') + '</button></div>'; }

  R.daftar('pengaturan', {
    judul: 'Pengaturan', kerangka: 'form', peran: ['bendahara'],
    muat: function (q) { return [['setelan.get', {}]].concat(q.tab === 'akun' ? [['coa.list', {}]] : []); },
    render: function (ctx) {
      var tab = TAB.map(function (x) { return x[0]; }).indexOf(ctx.q.tab) >= 0 ? ctx.q.tab : 'profil';
      return Q('setelan.get', {}).then(function (s) {
        if (ctx.basi()) return;
        var kepala = X.kepala('Pengaturan', 'Profil, simpanan, penomoran, keamanan, dan bagan akun koperasi.', '<a class="btn" href="#/tema">' + ik('palette', 'kecil') + 'Tampilan & Tema</a><a class="btn" href="#/pengguna">' + ik('users', 'kecil') + 'Pengguna</a><a class="btn" href="#/saldo-awal">' + ik('scale', 'kecil') + 'Saldo Awal</a>') +
          '<div class="tab-garis">' + TAB.map(function (x) { return '<a href="#/pengaturan?tab=' + x[0] + '" class="' + (x[0] === tab ? 'aktif' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>';
        var p = s.profil, isi = '';
        if (tab === 'profil') isi = '<form class="form" novalidate data-f>' +
          X.fld('nama', 'Nama koperasi', X.inp('nama', p.nama), { wajib: true, l: 'l4' }) + X.fld('nama_singkat', 'Nama singkat', X.inp('nama_singkat', p.nama_singkat, { attr: ' maxlength="32"' }), { wajib: true, l: 'l2' }) +
          X.fld('alamat', 'Alamat', '<textarea class="inp" name="alamat" rows="2">' + e(p.alamat || '') + '</textarea>') +
          X.fld('npwp', 'NPWP', X.inp('npwp', p.npwp), { l: 'l2' }) + X.fld('tahun_terdaftar_pajak', 'Tahun terdaftar pajak', X.inp('tahun_terdaftar_pajak', p.tahun_terdaftar_pajak, { attr: ' maxlength="4" inputmode="numeric"' }), { l: 'l2' }) + X.fld('telepon', 'Telepon', X.inp('telepon', p.telepon, { type: 'tel' }), { l: 'l2' }) +
          X.fld('email', 'Email koperasi', X.inp('email', p.email, { type: 'email' }), { l: 'l3' }) + '<div class="fld l3"></div>' +
          '<div class="fld"><div class="label-grup" style="margin-top:8px">Penanda tangan dokumen</div></div>' +
          X.fld('ttd_pembuat', 'Pembuat (nama)', X.inp('ttd_pembuat', p.ttd_pembuat), { l: 'l3' }) + X.fld('ttd_pembuat_jabatan', 'Jabatan pembuat', X.inp('ttd_pembuat_jabatan', p.ttd_pembuat_jabatan || 'Bendahara'), { l: 'l3' }) +
          X.fld('ttd_pengurus', 'Mengetahui (nama)', X.inp('ttd_pengurus', p.ttd_pengurus), { l: 'l3' }) + X.fld('ttd_pengurus_jabatan', 'Jabatan', X.inp('ttd_pengurus_jabatan', p.ttd_pengurus_jabatan || 'Ketua'), { l: 'l3' }) +
          '<div class="fld l3"><label>Susunan pengurus</label>' + daftarOrang('pengurus', p.pengurus || []) + '</div><div class="fld l3"><label>Susunan pengawas</label>' + daftarOrang('pengawas', p.pengawas || []) + '</div>' +
          '<div class="fld"><button type="button" class="btn primer" data-a="simpanProfil" style="align-self:flex-start">' + ik('check') + 'Simpan profil</button></div></form>';
        if (tab === 'simpanan') isi = '<form class="form" novalidate data-f>' +
          X.fld('pokok', 'Simpanan pokok (sekali)', X.uangInp('pokok', s.simpanan.pokok), { l: 'l3', wajib: true }) + X.fld('wajib', 'Simpanan wajib per bulan', X.uangInp('wajib', s.simpanan.wajib), { l: 'l3', wajib: true, bantu: 'Mengubah nominal wajib menghitung ulang status kepatuhan semua anggota.' }) +
          '<div class="fld"><div class="label-grup" style="margin-top:10px">Tahun buku</div></div>' +
          X.fld('awal', 'Awal tahun buku (BB-HH)', X.inp('awal', s.tahun_buku.awal, { ph: '01-01', attr: ' maxlength="5"' }), { l: 'l2' }) + X.fld('akhir', 'Akhir tahun buku (BB-HH)', X.inp('akhir', s.tahun_buku.akhir, { ph: '12-31', attr: ' maxlength="5"' }), { l: 'l2' }) +
          X.fld('tm', 'Tanggal mulai pembukuan', '<div class="inp" style="display:flex;align-items:center;justify-content:space-between">' + (s.tahun_buku.tanggal_mulai ? e(F.tanggal(s.tahun_buku.tanggal_mulai, 'panjang')) : '<span class="redup">Belum diatur</span>') + '<a href="#/saldo-awal" class="kecil">Atur</a></div>', { l: 'l2' }) +
          '<div class="fld"><button type="button" class="btn primer" data-a="simpanSimpanan" style="align-self:flex-start">' + ik('check') + 'Simpan</button></div></form>' +
          '<form class="form" novalidate data-f-lap style="margin-top:28px"><div class="fld"><div class="label-grup">Laporan keuangan</div></div>' +
          X.fld('dasar', 'Dasar penyusunan', X.inp('dasar', s.laporan.dasar, { attr: ' maxlength="80"' }), { l: 'l3', bantu: 'Tampil di CALK. Bawaan soal LKP: SAK EMKM.' }) +
          X.fld('penyisihan_pct', 'Penyisihan kerugian piutang (%)', X.inp('penyisihan_pct', String(s.laporan.penyisihan_pct).replace('.', ','), { attr: ' inputmode="decimal" maxlength="6"' }), { l: 'l3', bantu: 'Dari sisa piutang, dikurangi penyisihan yang sudah ada (A-10).' }) +
          X.fld('kota', 'Kota tanda tangan', X.inp('kota', s.laporan.kota, { attr: ' maxlength="40"' }), { l: 'l3' }) +
          '<div class="fld"><button type="button" class="btn primer" data-a="simpanLaporan" style="align-self:flex-start">' + ik('check') + 'Simpan</button></div></form>';
        if (tab === 'mode') isi = '<div class="grid g2"><div><h3 style="margin-bottom:10px">Setoran massal</h3>' + [['kolektif', 'Kolektif', 'Satu Bukti Kas Masuk untuk seluruh setoran massal; tiap anggota tetap mendapat kwitansi sendiri.'], ['per_anggota', 'Per anggota', 'Satu BKM per anggota — jurnal lebih rinci, nomor bukti lebih banyak.']].map(function (o) { return '<label class="kartu pad baris atas" style="gap:12px;margin-bottom:10px;cursor:pointer"><input type="radio" name="massal" value="' + o[0] + '"' + (s.mode.massal === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b><span class="mini redup" style="display:block;margin-top:2px">' + o[2] + '</span></span></label>'; }).join('') + '</div>' +
          '<div><h3 style="margin-bottom:10px">Koreksi transaksi</h3>' + [['nonaktif', 'Nonaktifkan + Koreksi (disarankan)', 'Bukti terposting tidak dihapus. Pembatalan membuat jurnal pembalik; salah nominal dikoreksi dengan jurnal selisih. Jejak audit utuh.'], ['crud', 'CRUD penuh', 'Bukti dapat diubah/dihapus selama periode terbuka; saldo disusun ulang. Nomor tidak dipakai ulang.']].map(function (o) { return '<label class="kartu pad baris atas" style="gap:12px;margin-bottom:10px;cursor:pointer"><input type="radio" name="koreksi" value="' + o[0] + '"' + (s.mode.koreksi === o[0] ? ' checked' : '') + '><span><b>' + o[1] + '</b><span class="mini redup" style="display:block;margin-top:2px">' + o[2] + '</span></span></label>'; }).join('') + '</div></div>' +
          '<button type="button" class="btn primer" data-a="simpanMode">' + ik('check') + 'Simpan mode</button><hr class="garis"><h3 style="margin-bottom:6px">Penomoran dokumen</h3><p class="mini redup" style="margin-bottom:12px">Token: {TAHUN} {BULAN} {ROMAWI} {N3} {N4}. Nomor yang sudah terbit tidak berubah.</p>' +
          '<div class="tabel-wadah"><table class="tabel responsif" data-nomor><thead><tr><th>Dokumen</th><th>Pola</th><th>Reset</th><th>Contoh</th></tr></thead><tbody>' + Object.keys(s.nama_nomor).map(function (k) { var n = s.nomor[k] || { pola: k + '-{N3}', reset: 'tahunan' }; return '<tr data-k="' + k + '"><td class="utama-m" data-l="Dokumen"><b>' + e(s.nama_nomor[k]) + '</b> <span class="mini redup">' + k + '</span></td><td data-l="Pola"><input class="inp" data-pola value="' + e(n.pola) + '" maxlength="40" style="min-width:180px"></td><td data-l="Reset"><select class="inp" data-reset>' + [['tahunan', 'Tahunan'], ['bulanan', 'Bulanan'], ['berlanjut', 'Berlanjut']].map(function (r) { return '<option value="' + r[0] + '"' + (n.reset === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join('') + '</select></td><td data-l="Contoh" class="angka" data-contoh>' + e(F.nomor(n.pola, 7, X.hariIni())) + '</td></tr>'; }).join('') + '</tbody></table></div>' +
          '<button type="button" class="btn primer" data-a="simpanNomor" style="margin-top:14px">' + ik('check') + 'Simpan penomoran</button>';
        if (tab === 'keamanan') {
          var k = s.keamanan, h = s.hak_pengurus, idn = s.login.identitas;
          isi = '<div class="grid g2"><div><h3 style="margin-bottom:10px">Identitas login anggota</h3>' + [['no_anggota', 'Nomor anggota'], ['nik', 'NIK'], ['username', 'Username']].map(function (o) { return '<label class="cek" style="margin-bottom:8px"><input type="checkbox" data-idn value="' + o[0] + '"' + (idn.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + o[1] + '</span></label>'; }).join('') +
            '<button type="button" class="btn kecil primer" data-a="simpanLogin" style="margin-top:6px">Simpan</button>' +
            '<hr class="garis"><h3 style="margin-bottom:6px">Login dengan Google</h3><p class="mini redup" style="margin-bottom:10px">Client ID disimpan di Script Properties server (bukan di Sheets/kode). Email pengguna harus sudah ditautkan di menu Pengguna.</p>' +
            '<div class="banner ' + (s.google.aktif ? 'sukses' : '') + '" style="margin-bottom:10px">' + ik(s.google.aktif ? 'circle-check' : 'info') + '<div class="tumbuh">' + (s.google.aktif ? 'Aktif · <span class="angka">' + e(s.google.samar) + '</span>' : 'Belum diatur — tombol Google tidak tampil di halaman Masuk.') + '</div></div>' +
            '<div class="baris" style="gap:8px"><input class="inp" type="password" autocomplete="off" data-gcid placeholder="xxxxxxxx-xxxx.apps.googleusercontent.com"><button type="button" class="btn" data-a="simpanGoogle">Simpan</button>' + (s.google.aktif ? '<button type="button" class="btn hantu" data-a="hapusGoogle">Hapus</button>' : '') + '</div></div>' +
            '<div><h3 style="margin-bottom:10px">Kebijakan sesi & penguncian</h3><form class="form" novalidate data-f>' +
            X.fld('kunci_gagal', 'Batas gagal login', X.inp('kunci_gagal', k.kunci_gagal, { type: 'number', attr: ' min="3" max="10"' }), { l: 'l3', bantu: 'kali, lalu akun dikunci' }) + X.fld('kunci_menit', 'Lama kunci (menit)', X.inp('kunci_menit', k.kunci_menit, { type: 'number', attr: ' min="5" max="120"' }), { l: 'l3' }) +
            X.fld('sesi_jam', 'Masa sesi (jam)', X.inp('sesi_jam', k.sesi_jam, { type: 'number', attr: ' min="1" max="24"' }), { l: 'l3' }) + X.fld('sesi_idle_menit', 'Keluar otomatis bila diam (menit)', X.inp('sesi_idle_menit', k.sesi_idle_menit, { type: 'number', attr: ' min="5" max="120"' }), { l: 'l3' }) +
            X.fld('ktp_maks_mb', 'Batas foto KTP (MB)', X.inp('ktp_maks_mb', k.ktp_maks_mb, { type: 'number', attr: ' min="1" max="10"' }), { l: 'l3' }) +
            '<div class="fld"><button type="button" class="btn kecil primer" data-a="simpanKeamanan" style="align-self:flex-start">Simpan</button></div></form>' +
<<<<<<< HEAD
            '<hr class="garis"><h3 style="margin-bottom:10px">Hak akses Pengurus (hanya baca)</h3>' + [['dashboard', 'Beranda & ringkasan keuangan'], ['anggota', 'Daftar anggota'], ['ktp', 'Galeri & foto KTP (dicatat audit)'], ['laporan', 'Laporan keuangan, likuiditas, SHU & pajak']].map(function (o) { return '<div style="margin-bottom:10px">' + X.saklar('hak_' + o[0], h[o[0]], o[1]) + '</div>'; }).join('') +
            '<button type="button" class="btn kecil primer" data-a="simpanHak">Simpan hak akses</button>' +
            '</div></div>';
        }
        if (tab === 'usaha') {
          var u = s.usaha;
          isi = '<form class="form" novalidate data-f><div class="fld"><div class="label-grup">Simpan pinjam — jasa pinjaman</div></div>' +
            '<div class="fld" data-k="jasa_metode"><label>Cara menghitung jasa</label>' + X.segmenNilai('jasa_metode', [['flat', 'Flat dari pinjaman awal'], ['menurun', 'Menurun dari sisa pokok'], ['manual', 'Diketik saat angsuran']], u.jasa_metode) +
            '<span class="bantu" data-contoh-jasa></span></div>' +
            X.fld('jasa_tarif', 'Tarif jasa per bulan (%)', X.inp('jasa_tarif', dsm(u.jasa_tarif), { attr: ' inputmode="decimal" maxlength="5"' }), { l: 'l2', bantu: 'Nilai bawaan saat pencairan; dapat diubah per pinjaman. Jadwal tetap bisa disunting.' }) +
            X.fld('tenor_maks', 'Jangka waktu maksimal (bulan)', X.inp('tenor_maks', u.tenor_maks, { type: 'number', attr: ' min="1" max="120"' }), { l: 'l2' }) +
            X.fld('plafon', 'Plafon per pinjaman', X.uangInp('plafon', u.plafon || ''), { l: 'l2', bantu: 'Kosongkan atau 0 bila tanpa batas.' }) +
            '<div class="fld"><div class="label-grup" style="margin-top:14px">Gerai</div></div>' +
            '<div class="fld">' + X.saklar('gerai_umum', !!u.gerai_umum, 'Izinkan penjualan kepada pembeli umum (bukan anggota)') + '<span class="bantu">Dicatat ke akun 4130 Penjualan kepada Non-Anggota (dibuat otomatis): tetap dihitung peredaran bruto pajak, tetapi tidak ikut dasar jasa usaha SHU.</span></div>' +
            X.fld('struk_kaki', 'Tulisan di kaki struk', X.inp('struk_kaki', u.struk_kaki, { attr: ' maxlength="120"' }), { l: 'l4' }) +
            '<div class="fld l2"><label>Lebar kertas struk</label>' + X.segmenNilai('struk_lebar', [['58', '58 mm (32 huruf)'], ['80', '80 mm (48 huruf)']], String(s.dokumen.struk_lebar)) + '</div>' +
            '<div class="fld"><div class="label-grup" style="margin-top:14px">Bunga simpanan sukarela (opsional)</div></div>' +
            '<div class="fld">' + X.saklar('bunga_aktif', !!u.bunga_aktif, 'Berikan bunga simpanan sukarela setiap bulan') + '<span class="bantu">Bunga dicatat sebagai Beban Bunga (6400) dan Utang Bunga (2120), bukti potong pajak dibuat tiap bulan walau pajaknya nol.</span></div>' +
            X.fld('bunga_tarif', 'Tarif bunga per tahun (%)', X.inp('bunga_tarif', dsm(u.bunga_tarif), { attr: ' inputmode="decimal" maxlength="5"' }), { l: 'l2' }) +
            '<div class="fld l2"><label>Dasar saldo</label>' + X.segmenNilai('bunga_basis', [['terendah', 'Saldo terendah sebulan'], ['akhir', 'Saldo akhir bulan']], u.bunga_basis) + '</div>' +
            '<div class="fld"><button type="button" class="btn primer" data-a="simpanUsaha" style="align-self:flex-start">' + ik('check') + 'Simpan pengaturan Unit Usaha</button></div></form>';
        }
        if (tab === 'shu-pajak') {
          var sh = s.shu, pj = s.pajak;
          isi = '<form class="form" novalidate data-f><div class="fld"><div class="label-grup">Pembagian SHU</div><p class="mini redup" style="margin-top:4px">Persentase ditetapkan Rapat Anggota menurut UU 25/1992 Pasal 45 dan AD/ART. Nilai awal: contoh AD/ART pada LKP.</p></div>' +
            '<div class="fld l2"><label>SHU yang dibagi</label>' + X.segmenNilai('dasar', [['setelah_pajak', 'Setelah pajak'], ['sebelum_pajak', 'Sebelum pajak']], sh.dasar) + '</div>' +
            '<div class="fld l2"><label>Dasar jasa modal</label><div class="baris bungkus" style="gap:12px">' + [['pokok', 'Simpanan pokok'], ['wajib', 'Simpanan wajib'], ['sukarela', 'Simpanan sukarela']].map(function (o) { return '<label class="cek"><input type="checkbox" data-modal value="' + o[0] + '"' + (sh.modal_jenis.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span class="kecil">' + o[1] + '</span></label>'; }).join('') + '</div></div>' +
            '<div class="fld"><label>Dasar jasa usaha (transaksi anggota)</label><div class="baris bungkus" style="gap:12px"><label class="cek"><input type="checkbox" name="usaha_belanja"' + (sh.usaha_belanja ? ' checked' : '') + '><span class="kecil">Belanja di gerai</span></label><label class="cek"><input type="checkbox" name="usaha_jasa"' + (sh.usaha_jasa ? ' checked' : '') + '><span class="kecil">Jasa pinjaman yang dibayar</span></label></div></div>' +
            '<div class="fld"><label>Pos pembagian</label><div class="tabel-wadah"><table class="tabel responsif" data-pos-tabel><thead><tr><th>Pos</th><th>Persen</th><th>Sifat</th><th>Keterangan</th><th></th></tr></thead><tbody>' + sh.pos.map(barisPos).join('') + '</tbody></table></div>' +
            '<div class="baris antara" style="margin-top:8px"><button type="button" class="btn kecil hantu" data-a="tambahPos">' + ik('plus', 'kecil') + 'Tambah pos</button><b class="kecil" data-total-pos></b></div></div>' +
            '<div class="fld"><button type="button" class="btn primer" data-a="simpanSHU" style="align-self:flex-start">' + ik('check') + 'Simpan pengaturan SHU</button></div></form>' +
            '<form class="form" novalidate data-f-pajak style="margin-top:28px"><div class="fld"><div class="label-grup">Pajak</div><div class="banner peringatan" style="margin-top:8px">' + ik('info') + '<div class="tumbuh">Nilai awal dari LKP dan belum diverifikasi ke peraturan pajak terbaru. Cocokkan dengan petugas pajak / konsultan sebelum dipakai. Tahun terdaftar sebagai wajib pajak diisi di <a href="#/pengaturan?tab=profil">Profil Koperasi</a>' + (s.profil.tahun_terdaftar_pajak ? ' (sekarang ' + e(s.profil.tahun_terdaftar_pajak) + ')' : ' — <b>belum diisi</b>') + '.</div></div></div>' +
            X.fld('tarif_final', 'PPh final (% peredaran bruto)', X.inp('tarif_final', dsm(pj.tarif_final), { attr: ' inputmode="decimal"' }), { l: 'l2' }) + X.fld('masa_final', 'Masa PPh final (tahun pajak)', X.inp('masa_final', pj.masa_final, { type: 'number', attr: ' min="0" max="20"' }), { l: 'l2' }) +
            X.fld('batas_omzet', 'Batas omzet PPh final setahun', X.uangInp('batas_omzet', pj.batas_omzet), { l: 'l2' }) +
            X.fld('tarif_umum', 'Tarif umum (%)', X.inp('tarif_umum', dsm(pj.tarif_umum), { attr: ' inputmode="decimal"' }), { l: 'l2' }) + X.fld('diskon_umum', 'Diskon tarif umum (%)', X.inp('diskon_umum', dsm(pj.diskon_umum), { attr: ' inputmode="decimal"' }), { l: 'l2' }) +
            X.fld('batas_bunga', 'Batas bunga sukarela bebas pajak / bulan', X.uangInp('batas_bunga', pj.batas_bunga), { l: 'l2' }) + X.fld('tarif_bunga', 'Tarif pajak bunga di atas batas (%)', X.inp('tarif_bunga', dsm(pj.tarif_bunga), { attr: ' inputmode="decimal"' }), { l: 'l2' }) +
            X.fld('tgl_setor', 'Batas setor (tanggal bulan berikutnya)', X.inp('tgl_setor', pj.tgl_setor, { type: 'number', attr: ' min="1" max="28"' }), { l: 'l2' }) + X.fld('tgl_lapor', 'Batas lapor (tanggal bulan berikutnya)', X.inp('tgl_lapor', pj.tgl_lapor, { type: 'number', attr: ' min="1" max="28"' }), { l: 'l2' }) +
            X.fld('spt_tahunan', 'Batas SPT Tahunan (BB-HH tahun berikutnya)', X.inp('spt_tahunan', pj.spt_tahunan, { attr: ' maxlength="5"', ph: '04-30' }), { l: 'l2' }) +
            '<div class="fld"><button type="button" class="btn primer" data-a="simpanPajak" style="align-self:flex-start">' + ik('check') + 'Simpan pengaturan pajak</button></div></form>';
=======
            '<hr class="garis"><h3 style="margin-bottom:10px">Hak akses Pengurus (hanya baca)</h3>' + [['dashboard', 'Beranda & ringkasan keuangan'], ['anggota', 'Daftar anggota'], ['ktp', 'Galeri & foto KTP (dicatat audit)'], ['laporan', 'Laporan keuangan (Tahap 2)']].map(function (o) { return '<div style="margin-bottom:10px">' + X.saklar('hak_' + o[0], h[o[0]], o[1]) + '</div>'; }).join('') +
            '<button type="button" class="btn kecil primer" data-a="simpanHak">Simpan hak akses</button>' +
            '<hr class="garis"><h3 style="margin-bottom:10px">Struk thermal</h3>' + X.segmenNilai('struk_lebar', [['58', '58 mm'], ['80', '80 mm']], String(s.dokumen.struk_lebar)) + '<button type="button" class="btn kecil" data-a="simpanStruk" style="margin-left:8px">Simpan</button></div></div>';
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
        }
        if (tab === 'sistem') isi = '<div data-sistem><div class="kerangka" style="height:180px"></div></div>';
        if (tab === 'akun') isi = '<div data-coa><div class="kerangka" style="height:240px"></div></div>';
        ctx.el.innerHTML = kepala + '<div class="kartu pad masuk-2">' + isi + '</div>';
        var f = ctx.el.querySelector('[data-f]');
<<<<<<< HEAD
        if (tab === 'usaha') {
          var contohJasa = function () {
            var v = X.baca(f), t = Number(String(v.jasa_tarif).replace(',', '.')) || 0, jd = F.jadwalAngsuran(1000000, 10, v.jasa_metode, t, X.hariIni());
            ctx.el.querySelector('[data-contoh-jasa]').textContent = v.jasa_metode === 'manual' ? 'Jasa diketik setiap kali menerima angsuran.' : 'Contoh: pinjaman Rp 1.000.000 selama 10 bulan → jasa bulan pertama ' + F.rupiah(jd[0].jasa) + ', total jasa ' + F.rupiah(jd.reduce(function (a, r) { return a + r.jasa; }, 0)) + '.';
          };
          ctx.on('input', '[name=jasa_tarif]', contohJasa); ctx.on('change', '[name=jasa_metode]', contohJasa); contohJasa();
        }
        if (tab === 'shu-pajak') {
          var totalPos = function () { var t = 0; MR.qsa('[data-pos-tabel] [data-k=persen]', ctx.el).forEach(function (i) { t += Number(i.value.replace(',', '.')) || 0; }); t = Math.round(t * 100) / 100; var el = ctx.el.querySelector('[data-total-pos]'); el.textContent = 'Jumlah ' + String(t).replace('.', ',') + '%'; el.className = 'kecil ' + (t === 100 ? 'nilai-masuk' : 'nilai-keluar'); };
          ctx.on('input', '[data-pos-tabel] [data-k=persen]', totalPos); totalPos();
        }
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b

        if (tab === 'mode') ctx.on('input', '[data-pola]', function (i) { i.closest('tr').querySelector('[data-contoh]').textContent = /\{N\d\}/.test(i.value) ? F.nomor(i.value, 7, X.hariIni()) : 'harus memuat {N3}/{N4}'; });
        if (tab === 'sistem') Q('sistem.info', {}, { paksa: true }).then(function (si) {
          if (ctx.basi()) return;
          var pct = Math.min(100, si.perkiraan_sel / si.batas_sel * 100);
          ctx.el.querySelector('[data-sistem]').innerHTML = '<div class="grid g2"><div><h3 style="margin-bottom:12px">Database (Google Sheets)</h3><div class="baris antara kecil"><span>Perkiraan sel terpakai</span><b class="angka">' + e(F.ribuan(si.perkiraan_sel)) + ' / ' + e(F.ribuan(si.batas_sel)) + '</b></div>' +
            '<div class="bar-kemajuan" style="margin:8px 0 14px"><i style="transform:scaleX(' + (pct / 100) + ')"></i></div><dl class="daftar-def">' + Object.keys(si.baris).map(function (t) { return '<dt>' + e(t) + '</dt><dd class="angka">' + e(F.ribuan(si.baris[t])) + ' baris</dd>'; }).join('') + '</dl></div>' +
            '<div><h3 style="margin-bottom:12px">Perawatan</h3><div class="peringatan-item" style="cursor:default"><span class="ik-p">' + ik('refresh-cw') + '</span><span class="tumbuh"><b class="kecil">Bangun ulang saldo</b><span class="mini redup" style="display:block">Hitung ulang SaldoAkun & saldo anggota dari jurnal. Aman diulang.</span></span><button class="btn kecil" data-a="bangun">Jalankan</button></div>' +
            '<div class="peringatan-item" style="cursor:default"><span class="ik-p">' + ik('shield-check') + '</span><span class="tumbuh"><b class="kecil">Cek konsistensi</b><span class="mini redup" style="display:block">Bandingkan ringkasan saldo & kartu buku pembantu dengan jurnal (FR-8.6).</span></span><button class="btn kecil" data-a="cekKonsistensi">Periksa</button></div>' +
            (si.demo ? '<div class="peringatan-item" style="cursor:default"><span class="ik-p">' + ik('rotate-ccw') + '</span><span class="tumbuh"><b class="kecil">Atur ulang data demo</b><span class="mini redup" style="display:block">Hapus semua perubahan dan buat ulang data contoh 12 bulan.</span></span><button class="btn kecil bahaya" data-a="resetDemo">Atur ulang</button></div>' : '') +
            '<dl class="daftar-def" style="margin-top:14px"><dt>Versi aplikasi</dt><dd class="angka">' + e(si.versi) + '</dd><dt>Mode</dt><dd>' + (si.demo ? 'Demo (peramban)' : 'Server Apps Script') + '</dd><dt>Respons terakhir</dt><dd class="angka">' + e(API.lastMs) + ' ms</dd></dl></div></div>';
        }).catch(UI.galat);
        if (tab === 'akun') {
          var gambarCoa = function () {
            Q('coa.list', {}).then(function (coa) {
              if (ctx.basi()) return;
              ctx.el.querySelector('[data-coa]').innerHTML = '<div class="baris antara" style="margin-bottom:12px"><p class="kecil redup">Akun ber-label <span class="badge utama">pembantu</span> dicatat lewat modul khusus agar buku pembantu cocok.</p><button class="btn primer kecil" data-a="akunBaru">' + ik('plus', 'kecil') + 'Tambah akun</button></div>' +
                '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Kode</th><th>Nama akun</th><th>Kategori</th><th>Normal</th><th class="uang">Saldo</th><th>Status</th><th></th></tr></thead><tbody>' +
                coa.map(function (a) { return '<tr><td data-l="Kode" class="angka"><b>' + e(a.kode) + '</b></td><td class="utama-m" data-l="Nama">' + e(a.nama) + (a.pembantu ? ' <span class="badge utama">pembantu</span>' : '') + (a.tipe_kas ? ' <span class="badge">' + e(a.tipe_kas) + '</span>' : '') + '</td><td data-l="Kategori">' + e(SIM.KATEGORI_AKUN[a.kategori]) + '</td><td data-l="Normal">' + (a.saldo_normal === 'K' ? 'Kredit' : 'Debit') + '</td><td data-l="Saldo" class="uang">' + X.rp(a.saldo) + '</td><td data-l="Status">' + X.status(Number(a.aktif) === 1 ? 'aktif' : 'nonaktif') + '</td><td class="aksi-m kanan"><button class="btn ikon hantu kecil" data-a="akunUbah" data-kode="' + e(a.kode) + '" aria-label="Ubah akun">' + ik('pencil') + '</button></td></tr>'; }).join('') + '</tbody></table></div>';
              ctx.st.coa = coa;
            }).catch(UI.galat);
          };
          gambarCoa();
        }
        function formAkun(a) {
          a = a || { aktif: 1, saldo_normal: 'D', kategori: 'beban' };
          var flag = [['lancar', 'Aset/kewajiban lancar'], ['likuid', 'Likuid (kas & setara)'], ['produktif', 'Aset produktif'], ['sensitif_jasa', 'Sensitif jasa'], ['objek_peredaran', 'Objek peredaran bruto (pajak)'], ['boleh_dikurangkan', 'Biaya boleh dikurangkan'], ['usulan', 'Usulan']];
          var m = UI.modal({ judul: a.kode ? 'Ubah akun ' + a.kode : 'Tambah akun', isi: '<form class="form" novalidate>' + X.fld('kode', 'Kode', X.inp('kode', a.kode, { attr: a.kode ? ' readonly' : ' inputmode="numeric" maxlength="6"' }), { l: 'l2', wajib: true }) + X.fld('nama', 'Nama akun', X.inp('nama', a.nama), { l: 'l4', wajib: true }) +
            X.fld('kategori', 'Kategori', X.sel('kategori', Object.keys(SIM.KATEGORI_AKUN).map(function (k) { return [k, SIM.KATEGORI_AKUN[k]]; }), a.kategori), { l: 'l2' }) + X.fld('saldo_normal', 'Saldo normal', X.sel('saldo_normal', [['D', 'Debit'], ['K', 'Kredit']], a.saldo_normal), { l: 'l2' }) +
            X.fld('kelompok_arus_kas', 'Arus kas', X.sel('kelompok_arus_kas', [['', '—'], ['operasi', 'Operasi'], ['investasi', 'Investasi'], ['pendanaan', 'Pendanaan'], ['kas', 'Kas']], a.kelompok_arus_kas || ''), { l: 'l2' }) +
            '<div class="fld"><label>Penanda laporan</label><div class="grid g2" style="gap:6px">' + flag.map(function (x) { return '<label class="cek"><input type="checkbox" name="' + x[0] + '"' + (Number(a[x[0]]) ? ' checked' : '') + '><span class="kecil">' + x[1] + '</span></label>'; }).join('') + '</div></div>' +
            '<div class="fld">' + X.saklar('aktif', Number(a.aktif) === 1, 'Akun aktif') + '</div></form>', kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Simpan</button>' });
          var fm = m.el.querySelector('form');
          m.aksi({ ok: function (b) { var v = X.baca(fm); v.tipe_kas = a.tipe_kas || ''; v.pembantu = a.pembantu || ''; UI.kerja(b, function () { return T('coa.simpan', v); }, { form: fm }).then(function () { m.tutup(); UI.toast('Akun tersimpan.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
        }
        function orang(nama) { return MR.qsa('[data-orang=' + nama + '] [data-o]', ctx.el).map(function (r) { return { jabatan: r.querySelector('[data-j]').value, nama: r.querySelector('[data-n]').value }; }).filter(function (x) { return x.nama.trim(); }); }
        ctx.aksi({
          tambahOrang: function (b) { ctx.el.querySelector('[data-orang=' + b.dataset.untuk + ']').insertAdjacentHTML('beforeend', barisOrang({ jabatan: '', nama: '' })); },
          hapusOrang: function (b) { b.closest('[data-o]').remove(); },
          simpanProfil: function (b) { var v = X.baca(f); v.pengurus = orang('pengurus'); v.pengawas = orang('pengawas'); simpan(b, 'profil', v, f); },
          simpanSimpanan: function (b) {
            var v = X.baca(f);
            if (!/^\d\d-\d\d$/.test(v.awal) || !/^\d\d-\d\d$/.test(v.akhir)) return UI.tandaiGalat(f, { awal: /^\d\d-\d\d$/.test(v.awal) ? undefined : 'Format BB-HH, contoh 01-01', akhir: /^\d\d-\d\d$/.test(v.akhir) ? undefined : 'Format BB-HH, contoh 12-31' });
            var lanjut = function () { UI.kerja(b, function () { return T('setelan.simpan', { kelompok: 'simpanan', nilai: { pokok: v.pokok, wajib: v.wajib } }).then(function () { return T('setelan.simpan', { kelompok: 'tahun_buku', nilai: { awal: v.awal, akhir: v.akhir } }); }); }, { form: f }).then(function () { UI.toast('Pengaturan simpanan tersimpan.', 'ok'); segarkanBoot(); R.muatUlang(); }).catch(function () { }); };
            if (Number(v.wajib) !== Number(s.simpanan.wajib)) UI.konfirmasi({ judul: 'Ubah nominal simpanan wajib?', pesan: 'Dari ' + F.rupiah(s.simpanan.wajib) + ' menjadi ' + F.rupiah(v.wajib) + ' per bulan. Status lunas/tunggakan semua anggota dihitung ulang; transaksi lama tidak berubah.', ok: 'Ubah' }).then(function (y) { if (y) lanjut(); });
            else lanjut();
          },
          simpanLaporan: function (b) { var fl = ctx.el.querySelector('[data-f-lap]'); simpan(b, 'laporan', X.baca(fl), fl); },
          simpanMode: function (b) { var v = X.baca(ctx.el); simpan(b, 'mode', { massal: v.massal, koreksi: v.koreksi }); },
          simpanNomor: function (b) { var o = {}; MR.qsa('tr[data-k]', ctx.el).forEach(function (tr) { o[tr.dataset.k] = { pola: tr.querySelector('[data-pola]').value.trim(), reset: tr.querySelector('[data-reset]').value }; }); simpan(b, 'nomor', o); },
          simpanLogin: function (b) { simpan(b, 'login', { identitas: MR.qsa('[data-idn]:checked', ctx.el).map(function (c) { return c.value; }) }, null, function () { TemaApp.segarkan(); }); },
          simpanKeamanan: function (b) { simpan(b, 'keamanan', X.baca(f), f); },
          simpanHak: function (b) { var v = X.baca(ctx.el); simpan(b, 'hak_pengurus', { dashboard: v.hak_dashboard, anggota: v.hak_anggota, ktp: v.hak_ktp, laporan: v.hak_laporan }); },
<<<<<<< HEAD
          simpanUsaha: function (b) {
            var v = X.baca(f);
            UI.kerja(b, function () { return T('setelan.simpan', { kelompok: 'usaha', nilai: { jasa_metode: v.jasa_metode, jasa_tarif: v.jasa_tarif, tenor_maks: v.tenor_maks, plafon: v.plafon, gerai_umum: v.gerai_umum, struk_kaki: v.struk_kaki, bunga_aktif: v.bunga_aktif, bunga_tarif: v.bunga_tarif, bunga_basis: v.bunga_basis } })
              .then(function () { return T('setelan.simpan', { kelompok: 'dokumen', nilai: { struk_lebar: Number(v.struk_lebar) } }); }); }, { form: f })
              .then(function () { UI.toast('Pengaturan Unit Usaha tersimpan.', 'ok'); segarkanBoot(); R.muatUlang(); }).catch(function () { });
          },
          tambahPos: function () { ctx.el.querySelector('[data-pos-tabel] tbody').insertAdjacentHTML('beforeend', barisPos({ nama: '', persen: 0, peran: 'lain' })); },
          hapusPos: function (b) { b.closest('tr').remove(); var ev = new Event('input', { bubbles: true }); var i = ctx.el.querySelector('[data-pos-tabel] [data-k=persen]'); if (i) i.dispatchEvent(ev); },
          simpanSHU: function (b) {
            var v = X.baca(f), pos = MR.qsa('[data-pos-tabel] tbody tr', ctx.el).map(function (tr) { var g = function (k) { return tr.querySelector('[data-k=' + k + ']').value; }; return { id: tr.dataset.pos, nama: g('nama'), persen: g('persen'), peran: g('peran'), ket: g('ket') }; });
            simpan(b, 'shu', { dasar: v.dasar, modal_jenis: MR.qsa('[data-modal]:checked', ctx.el).map(function (c) { return c.value; }), usaha_belanja: v.usaha_belanja, usaha_jasa: v.usaha_jasa, pos: pos }, f);
          },
          simpanPajak: function (b) { var fp = ctx.el.querySelector('[data-f-pajak]'); simpan(b, 'pajak', X.baca(fp), fp); },
=======
          simpanStruk: function (b) { simpan(b, 'dokumen', { struk_lebar: Number(X.baca(ctx.el).struk_lebar) }); },
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
          simpanGoogle: function (b) {
            var i = ctx.el.querySelector('[data-gcid]'), v = i.value.trim(); if (!v) return UI.toast('Tempel Client ID terlebih dahulu.', 'warn');
            UI.kerja(b, function () { return T('setelan.googleClientId', { nilai: v }); }).then(function () { i.value = ''; UI.toast('Client ID tersimpan di Script Properties.', 'ok'); TemaApp.segarkan(); R.muatUlang(); }).catch(function () { });
          },
          hapusGoogle: function () { UI.konfirmasi({ judul: 'Nonaktifkan login Google?', pesan: 'Tombol Google hilang dari halaman Masuk. Login PIN tetap berjalan.', ok: 'Nonaktifkan', bahaya: true }).then(function (y) { if (y) T('setelan.googleClientId', { nilai: '__HAPUS__' }).then(function () { TemaApp.segarkan(); R.muatUlang(); }).catch(UI.galat); }); },
          akunBaru: function () { formAkun(); },
          akunUbah: function (b) { formAkun((ctx.st.coa || []).filter(function (a) { return a.kode === b.dataset.kode; })[0]); },
          bangun: function (b) { UI.kerja(b, function () { return T('sistem.bangunUlangSaldo', {}); }).then(function (r) { UI.toast('Selesai: ' + r.akun + ' saldo akun & ' + r.anggota + ' anggota dihitung ulang.', 'ok'); }).catch(function () { }); },
          cekKonsistensi: function () { W.CekKonsistensi(); },
          resetDemo: function () { UI.konfirmasi({ judul: 'Atur ulang data demo?', pesan: 'Semua perubahan di mode demo dihapus.', ok: 'Atur ulang', bahaya: true }).then(function (y) { if (!y) return; try { SIM.env.hapusSemua(); localStorage.removeItem('kdkmp_konfig'); } catch (x) { } sessionStorage.clear(); location.hash = ''; location.reload(); }); }
        });
      });
    }
  });

  /* ---------- Pengguna (FR-1.x) ---------- */
  R.daftar('pengguna', {
    judul: 'Pengguna', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['pengguna.list', { role: q.role || '', q: q.q || '' }]]; },
    render: function (ctx) {
      var p = { role: ctx.q.role || '', q: ctx.q.q || '' };
      return Q('pengguna.list', p).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = X.kepala('Pengguna', 'Akun Bendahara, Pengurus, dan Anggota. PIN hanya ditampilkan sekali saat dibuat atau direset.', '<button class="btn primer" data-a="baru">' + ik('user-plus', 'kecil') + 'Tambah Pengurus/Bendahara</button>', '<a href="#/pengaturan">Pengaturan</a>' + ik('chevron-right', 'kecil') + '<span>Pengguna</span>') +
          '<div class="tab-garis">' + [['', 'Semua'], ['bendahara', 'Bendahara'], ['pengurus', 'Pengurus'], ['anggota', 'Anggota']].map(function (x) { return '<a href="#/pengguna' + (x[0] ? '?role=' + x[0] : '') + '" class="' + (p.role === x[0] ? 'aktif' : '') + '">' + x[1] + '</a>'; }).join('') + '</div>' +
          '<div class="kartu masuk-2"><div class="saring">' + X.cari('Cari nama, username, atau email…', p.q) + '<span class="kecil redup">Akun anggota dibuat dari halaman Anggota.</span></div>' +
          (d.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Pengguna</th><th>Peran</th><th>Email Google</th><th>Status</th><th>Login terakhir</th><th></th></tr></thead><tbody>' + d.map(function (u) {
            var st = !u.aktif ? X.status('nonaktif') : u.terkunci ? '<span class="badge bahaya">' + ik('lock') + 'Terkunci</span>' : u.wajib_ganti_pin ? '<span class="badge peringatan">PIN awal</span>' : X.status('aktif');
            return '<tr data-id="' + e(u.id) + '"><td class="utama-m" data-l="Pengguna"><div class="sel-utama">' + X.avatar(u.nama, u.role === 'bendahara' ? 'gelap' : '') + '<span class="tumpuk" style="min-width:0"><b class="potong">' + e(u.nama) + '</b><small class="angka">' + e(u.role === 'anggota' ? u.no_anggota || u.username : u.username) + '</small></span></div></td>' +
              '<td data-l="Peran"><span class="badge ' + (u.role === 'bendahara' ? 'gelap' : u.role === 'pengurus' ? 'utama' : '') + '">' + e(u.peran) + '</span></td><td data-l="Email">' + (u.email ? e(u.email) + (u.google ? ' <span class="badge sukses">tertaut</span>' : '') : '<span class="samar">—</span>') + '</td>' +
              '<td data-l="Status">' + st + '</td><td data-l="Login terakhir" class="kecil redup">' + (u.login_terakhir ? e(String(u.login_terakhir).replace('T', ' ').slice(0, 16)) : 'belum pernah') + '</td>' +
              '<td class="aksi-m kanan"><button class="btn ikon hantu kecil" data-a="menu" data-pop aria-label="Aksi">' + ik('ellipsis-vertical') + '</button></td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada pengguna', '', '', 'users')) + '</div>';
        X.pasangSaring(ctx);
        function form(u) {
          var ang = u && u.role === 'anggota';
          var m = UI.modal({ judul: u ? 'Ubah pengguna' : 'Tambah pengguna', sub: ang ? 'Akun anggota: hanya email Google & status yang dapat diubah.' : '', isi: '<form class="form" novalidate>' +
            (ang ? '' : X.fld('nama', 'Nama', X.inp('nama', u && u.nama), { wajib: true, l: 'l3' }) + X.fld('username', 'Username', X.inp('username', u && u.username, { attr: ' autocapitalize="none" maxlength="30"' }), { wajib: true, l: 'l3', bantu: 'huruf kecil, angka, titik' }) +
              '<div class="fld"><label>Peran</label>' + X.segmenNilai('role', [['pengurus', 'Pengurus (baca)'], ['bendahara', 'Bendahara (penuh)']], (u && u.role) || 'pengurus') + '</div>') +
            X.fld('email', 'Email Google (opsional)', X.inp('email', u && u.email, { type: 'email', ph: 'nama@gmail.com' }), { bantu: 'Untuk tombol "Masuk dengan Google". Email harus sama persis dengan akun Google pengguna.' }) +
            '<div class="fld">' + X.saklar('aktif', !u || u.aktif, 'Akun aktif') + '</div></form>', kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Simpan</button>' });
          var fm = m.el.querySelector('form');
          m.aksi({ ok: function (b) { var v = X.baca(fm); if (u) v.id = u.id; UI.kerja(b, function () { return T('pengguna.simpan', v); }, { form: fm }).then(function (r) { m.tutup(); UI.toast('Pengguna tersimpan.', 'ok'); if (r.pin) X.pinSekali('Akun dibuat', { pin: r.pin, identitas: r.identitas, nama: v.nama }); R.muatUlang(); }).catch(function () { }); } });
        }
        ctx.aksi({
          baru: function () { form(null); },
          menu: function (btn) {
            var u = d.filter(function (x) { return x.id === btn.closest('tr').dataset.id; })[0];
            X.pop(btn, [{ label: 'Ubah', ikon: 'pencil', fn: function () { form(u); } }, { label: 'Reset PIN', ikon: 'key-round', fn: function () {
              UI.konfirmasi({ judul: 'Reset PIN ' + u.nama + '?', pesan: 'PIN lama tidak berlaku dan semua sesi pengguna ini diakhiri.', ok: 'Reset PIN', bahaya: true }).then(function (y) { if (y) T('pengguna.resetPin', { id: u.id }).then(function (r) { X.pinSekali('PIN baru', r); R.muatUlang(); }).catch(UI.galat); });
            } }].concat(u.terkunci ? [{ label: 'Buka kunci', ikon: 'lock-open', fn: function () { T('pengguna.bukaKunci', { id: u.id }).then(function () { UI.toast('Akun dibuka.', 'ok'); R.muatUlang(); }).catch(UI.galat); } }] : []).concat(u.role === 'anggota' ? [{ label: 'Lihat anggota', ikon: 'user-round', fn: function () { R.ke('anggota?id=' + u.member_id); } }] : []));
          }
        });
      });
    }
  });

  /* ---------- Audit Log ---------- */
  R.daftar('audit', {
    judul: 'Audit Log', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['audit.list', { q: q.q || '', aksi: q.aksi || '', dari: q.dari || '', sampai: q.sampai || '', hal: Number(q.hal) || 1 }]]; },
    render: function (ctx) {
      var p = { q: ctx.q.q || '', aksi: ctx.q.aksi || '', dari: ctx.q.dari || '', sampai: ctx.q.sampai || '', hal: Number(ctx.q.hal) || 1 };
      return Q('audit.list', p).then(function (d) {
        if (ctx.basi()) return;
        ctx.el.innerHTML = X.kepala('Audit Log', 'Jejak setiap perubahan data, login, dan pembukaan data pribadi. Hanya-tambah; rahasia & PIN disamarkan otomatis.') +
          '<div class="kartu masuk-2"><div class="saring">' + X.cari('Cari aksi, tabel, target, atau nama…', p.q) + X.pilihan('aksi', [['', 'Semua aksi']].concat(d.aksi.map(function (a) { return [a, a.replace(/_/g, ' ')]; })), p.aksi, 'Aksi') +
          '<div class="rentang-tgl"><input class="inp" type="date" data-tgl="dari" value="' + e(p.dari) + '" style="width:auto" aria-label="Dari"><span class="redup">–</span><input class="inp" type="date" data-tgl="sampai" value="' + e(p.sampai) + '" style="width:auto" aria-label="Sampai"></div></div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Objek</th><th style="min-width:260px">Rincian</th></tr></thead><tbody>' + d.baris.map(function (r, i) {
            var det = String(r.detail || ''), pendek = det.length > 110 ? det.slice(0, 110) + '…' : det;
            return '<tr><td data-l="Waktu" class="angka kecil">' + e(String(r.waktu).replace('T', ' ').slice(0, 19)) + '</td><td class="utama-m" data-l="Pengguna"><b class="kecil">' + e(r.nama) + '</b></td><td data-l="Aksi"><span class="badge ' + (/gagal|hapus|nonaktif|ktp/.test(r.aksi) ? 'peringatan' : 'utama') + '">' + e(r.aksi.replace(/_/g, ' ')) + '</span></td>' +
              '<td data-l="Objek" class="kecil"><span class="redup">' + e(r.tabel) + '</span> <span class="angka">' + e(r.target_id || '') + '</span></td><td data-l="Rincian" class="mini" style="font-family:ui-monospace,monospace;white-space:normal;word-break:break-word;padding-top:8px;padding-bottom:8px">' + e(pendek) + (det.length > 110 ? ' <button class="btn kecil hantu" data-a="rinci" data-i="' + i + '">Lihat</button>' : '') + '</td></tr>';
          }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada catatan', 'Ubah penyaring untuk melihat catatan lain.', '', 'history')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(F.ribuan(d.total)) + ' catatan (dari ' + e(F.ribuan(d.batas)) + ' terbaru)</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.on('change', '[data-tgl]', function (i) { var o = {}; o[i.dataset.tgl] = i.value; X.saring(ctx, o); });
        ctx.aksi({ rinci: function (b) { var r = d.baris[+b.dataset.i], det = r.detail; try { det = JSON.stringify(JSON.parse(r.detail), null, 2); } catch (x) { } UI.modal({ judul: r.aksi.replace(/_/g, ' '), sub: e(r.nama) + ' · ' + e(String(r.waktu).replace('T', ' ').slice(0, 19)), isi: '<pre style="white-space:pre-wrap;word-break:break-word;font-size:.78rem;background:var(--fill-subtle);padding:14px;border-radius:10px;margin:0">' + e(det) + '</pre>' }); } });
      });
    }
  });

  /* ---------- Bantuan ---------- */
  var PANDUAN = [
    ['circle-plus', 'Setor simpanan harian', ['Buka Simpanan → Setor Simpanan, atau tombol Setor di Beranda.', 'Cari anggota; sistem menampilkan sisa pokok, bulan wajib berikutnya, dan tunggakan.', 'Isi jumlah bulan wajib, sukarela bila ada, pilih Kas atau Bank, lalu Simpan.', 'Cetak kwitansi atau kirim lewat WhatsApp — jurnal BKM terbentuk otomatis.']],
    ['layers', 'Setoran massal (pertemuan/RT)', ['Buka Setoran Massal, isi tanggal & sumber dana.', 'Tekan "Wajib 1 bulan untuk semua" atau "Lunasi tunggakan", lalu sesuaikan per baris.', 'Proses Setoran: data dikirim per 100 anggota; bila koneksi putus, tekan Proses lagi — tidak akan dobel.', 'Cetak semua kwitansi sekaligus dari layar hasil.']],
    ['git-branch', 'Salah catat? Koreksi', ['Mode "Nonaktifkan + Koreksi": buka bukti di Jurnal → Nonaktifkan (dibuat jurnal pembalik) atau Buat jurnal koreksi.', 'Salah nominal setoran: Simpanan → ⋯ → Koreksi nominal.', 'Mode CRUD penuh (Pengaturan → Mode) mengizinkan Ubah/Hapus selama periode terbuka.', 'Setiap perubahan tercatat di Audit Log.']],
    ['file-text', 'Dokumen & verifikasi QR', ['Pratinjau Dokumen menampilkan kwitansi, bukti, dan kartu simpanan persis seperti tercetak.', 'Cetak → pilih printer atau "Simpan sebagai PDF".', 'QR di dokumen membuka halaman verifikasi publik tanpa data pribadi.', 'Dokumen yang dibatalkan otomatis bertanda DIBATALKAN.']],
    ['shield-check', 'Keamanan akun', ['PIN 6 angka; hindari 123456 atau tanggal lahir.', 'Salah PIN 5× → akun terkunci 15 menit (Bendahara dapat membuka kunci).', 'Sesi berakhir otomatis setelah 30 menit tidak aktif.', 'Foto KTP hanya dibuka lewat server dan setiap pembukaan dicatat.']],
<<<<<<< HEAD
    ['hand-coins', 'Simpan pinjam', ['Unit Usaha → Simpan Pinjam → Pencairan Baru: pilih anggota, jumlah, jangka waktu; jadwal angsuran langsung tampil dan bisa disunting.', 'Uang keluar dari Kas/Bank (BKK) dan tanda terima siap dicetak.', 'Saat anggota membayar, buka pinjamannya → Terima Angsuran; kwitansi berisi sisa pinjaman.', 'Tab "Jatuh tempo & tunggakan" menampilkan siapa yang harus ditagih.']],
    ['store', 'Kasir gerai', ['Unit Usaha → Gerai & Kasir: cari barang (ketik nama/kode atau pindai barcode), atur jumlah.', 'Pilih anggota pembeli (atau Umum bila diizinkan), Tunai/Transfer, isi uang dibayar.', 'Simpan → struk tampil; cetak lewat dialog cetak, printer Bluetooth, RawBT, atau kirim WhatsApp.', 'HPP & stok dihitung otomatis; pembelian stok dicatat di tab Pembelian.']],
    ['percent', 'Pajak & SHU', ['Laporan → Pajak: kategori PPh final/umum, PPh per bulan, batas setor/lapor; catat NTPN setelah setor.', 'Laporan → Pembagian SHU: SHU dibagi ke pos sesuai AD/ART, lalu ke anggota (jasa modal & jasa usaha).', 'Simpan sebagai usulan untuk RAT, lalu Tetapkan setelah rapat; perubahan membuat versi baru.', 'Persentase pos dan tarif pajak diatur di Pengaturan → SHU & Pajak.']],
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    ['scale', 'Mulai pembukuan', ['Pengaturan → Saldo Awal: isi tanggal mulai & neraca pembuka (harus seimbang).', 'Isi saldo simpanan tiap anggota — total harus cocok dengan akun pembantu.', 'Setelah ada transaksi, tanggal mulai terkunci.', 'Cek rekonsiliasi di Saldo Awal dan Peringatan di Beranda.']]
  ];
  R.daftar('bantuan', {
    judul: 'Bantuan',
    render: function (ctx) {
      var bend = Sesi.me.role === 'bendahara';
      ctx.el.innerHTML = X.kepala('Bantuan', 'Panduan singkat penggunaan SIM Pembukuan KDKMP.') +
<<<<<<< HEAD
        '<div class="grid g3 masuk-2">' + (bend ? PANDUAN : PANDUAN.slice(3, 5).concat([PANDUAN[7]])).map(function (p) { return '<div class="kartu pad"><span class="ikon-kotak">' + ik(p[0]) + '</span><h2 style="margin:12px 0 10px">' + e(p[1]) + '</h2><ol class="kecil redup" style="padding-left:18px;margin:0;line-height:1.7">' + p[2].map(function (l) { return '<li>' + e(l) + '</li>'; }).join('') + '</ol></div>'; }).join('') + '</div>' +
        '<div class="kartu pad masuk-3" style="margin-top:var(--celah)"><h2 style="margin-bottom:12px">Pintasan keyboard</h2><dl class="daftar-def"><dt><kbd class="petunjuk">Ctrl K</kbd></dt><dd>Cari anggota / nomor bukti</dd><dt><kbd class="petunjuk">/</kbd></dt><dd>Fokus ke kolom cari di halaman</dd><dt><kbd class="petunjuk">N</kbd></dt><dd>Tambah data di halaman aktif (Setor, Tambah Anggota, Buat Jurnal)</dd><dt><kbd class="petunjuk">Esc</kbd></dt><dd>Tutup jendela/laci</dd></dl>' +
        '<hr class="garis"><p class="mini redup">SIM KDKMP v' + e(SIM.VERSI) + ' · ' + (W.MODE_DEMO ? 'mode demo' : 'terhubung ke server') + ' · Tahap 3 lengkap: simpanan, kas & jurnal, buku besar & pembantu, aset & hibah, laporan keuangan, likuiditas, tutup buku, simpan pinjam, gerai & kasir, pajak, dan pembagian SHU.</p></div>';
    }
  });

=======
        '<div class="grid g3 masuk-2">' + (bend ? PANDUAN : PANDUAN.slice(3, 5)).map(function (p) { return '<div class="kartu pad"><span class="ikon-kotak">' + ik(p[0]) + '</span><h2 style="margin:12px 0 10px">' + e(p[1]) + '</h2><ol class="kecil redup" style="padding-left:18px;margin:0;line-height:1.7">' + p[2].map(function (l) { return '<li>' + e(l) + '</li>'; }).join('') + '</ol></div>'; }).join('') + '</div>' +
        '<div class="kartu pad masuk-3" style="margin-top:var(--celah)"><h2 style="margin-bottom:12px">Pintasan keyboard</h2><dl class="daftar-def"><dt><kbd class="petunjuk">Ctrl K</kbd></dt><dd>Cari anggota / nomor bukti</dd><dt><kbd class="petunjuk">/</kbd></dt><dd>Fokus ke kolom cari di halaman</dd><dt><kbd class="petunjuk">N</kbd></dt><dd>Tambah data di halaman aktif (Setor, Tambah Anggota, Buat Jurnal)</dd><dt><kbd class="petunjuk">Esc</kbd></dt><dd>Tutup jendela/laci</dd></dl>' +
        '<hr class="garis"><p class="mini redup">SIM KDKMP v' + e(SIM.VERSI) + ' · ' + (W.MODE_DEMO ? 'mode demo' : 'terhubung ke server') + ' · Tahap 2: buku besar, buku pembantu & rekonsiliasi, aset & hibah, laporan keuangan, likuiditas, tutup buku. SHU, pajak & unit usaha menyusul di Tahap 3.</p></div>';
    }
  });

  /* ---------- modul tahap lanjut (struktur data sudah ada) ---------- */
  R.daftar('usaha', { judul: 'Unit Usaha', peran: ['bendahara'], render: function (ctx) { ctx.el.innerHTML = X.tahap('Unit Usaha', 3, ['Simpan pinjam: pencairan, angsuran, jadwal & tunggakan', 'Gerai sembako: stok, penjualan, struk thermal', 'Pembagian SHU per anggota', 'Pajak & bukti potong bunga simpanan']); } });
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
})(window, document);
