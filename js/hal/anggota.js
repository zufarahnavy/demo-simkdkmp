/* =====================================================================
 * SIM KDKMP — Anggota (PRD 5.3 · FR-3.1–3.9)
 * Daftar (tabel → kartu di HP), detail laci, form tambah/ubah + foto KTP
 * (dikompres di peramban), akun login + PIN sekali tampil, impor CSV
 * dengan pratinjau (dry-run), galeri KTP (dibuka lewat server + audit).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  function bend() { return Sesi.me && Sesi.me.role === 'bendahara'; }
  function samarNik(n) { n = String(n || ''); return n.length === 16 ? n.slice(0, 4) + '••••••••' + n.slice(-4) : n; }

  /* ---------- form tambah / ubah ---------- */
  function formAnggota(data, selesai) {
    var a = data ? data.anggota : {}, baru = !a.id, ktpBaru = null;
    var m = UI.laci({
      judul: baru ? 'Tambah Anggota' : 'Ubah Data Anggota', sub: baru ? 'Nomor anggota dibuat otomatis bila dikosongkan.' : e(a.no_anggota) + ' · ' + e(a.nama), lebar: true,
      isi: '<form class="form" novalidate>' +
        X.fld('nama', 'Nama lengkap', X.inp('nama', a.nama, { attr: ' autocomplete="off" maxlength="80"' }), { wajib: true, l: 'l4' }) +
        X.fld('no_anggota', 'Nomor anggota', X.inp('no_anggota', a.no_anggota, { ph: 'Otomatis', attr: ' maxlength="30"' }), { l: 'l2', bantu: baru ? 'Kosongkan agar dibuat otomatis.' : '' }) +
        X.fld('nik', 'NIK (16 digit)', X.inp('nik', a.nik, { attr: ' inputmode="numeric" maxlength="16" autocomplete="off"' }), { wajib: true, l: 'l3' }) +
        X.fld('tanggal_masuk', 'Tanggal masuk', X.inp('tanggal_masuk', a.tanggal_masuk || X.hariIni(), { type: 'date' }), { wajib: true, l: 'l3', bantu: 'Simpanan wajib dihitung sejak bulan ini.' }) +
        X.fld('no_hp', 'Nomor HP / WhatsApp', X.inp('no_hp', a.no_hp, { type: 'tel', ph: '08…', attr: ' inputmode="tel"' }), { l: 'l3', wajib: true }) +
        X.fld('email', 'Email (untuk login Google)', X.inp('email', a.email, { type: 'email', ph: 'nama@gmail.com' }), { l: 'l3' }) +
        X.fld('alamat', 'Alamat', '<textarea class="inp" name="alamat" id="f-alamat" rows="2" maxlength="240">' + e(a.alamat || '') + '</textarea>', { wajib: true }) +
        X.fld('pokok_target', 'Target simpanan pokok', X.uangInp('pokok_target', a.pokok_target || ''), { l: 'l3', bantu: 'Kosongkan untuk memakai nominal pokok dari Pengaturan.' }) +
        X.fld('keterangan', 'Keterangan', X.inp('keterangan', a.keterangan, { attr: ' maxlength="240"' }), { l: 'l3' }) +
        (bend() ? '<div class="fld l6"><label>Foto KTP</label><div class="unggah"><div class="pratinjau-ktp" data-pra>' + (data && data.ktp ? ik('badge-check') + '<span class="mini">Sudah ada</span>' : ik('id-card')) + '</div>' +
          '<div class="tumbuh"><b class="kecil">' + (data && data.ktp ? 'Ganti foto KTP' : 'Unggah foto KTP') + '</b><p class="mini redup" style="margin:4px 0 10px">JPG/PNG, dikompres otomatis di perangkat. Hanya Bendahara & Pengurus berizin yang dapat membuka; setiap pembukaan dicatat.</p>' +
          '<label class="btn kecil">' + ik('upload', 'kecil') + 'Pilih foto<input type="file" accept="image/jpeg,image/png" capture="environment" hidden data-ktp></label></div></div></div>' : '') +
        '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-a="simpan">' + ik('check') + (baru ? 'Simpan Anggota' : 'Simpan Perubahan') + '</button>'
    });
    var f = m.el.querySelector('form');
    var nik = f.querySelector('[name=nik]'); nik.addEventListener('input', function () { nik.value = nik.value.replace(/\D/g, '').slice(0, 16); });
    var fk = m.el.querySelector('[data-ktp]');
    if (fk) fk.addEventListener('change', function () {
      var b = fk.files[0]; if (!b) return;
      var maks = ((Sesi.boot && Sesi.boot.setelan && Sesi.boot.setelan.ktp_maks_mb) || 5) * 1048576;
      if (b.size > maks) { UI.toast('Foto melebihi batas ' + (maks / 1048576) + ' MB.', 'bahaya'); fk.value = ''; return; }
      var pra = m.el.querySelector('[data-pra]'); pra.innerHTML = '<span class="cincin-muat"></span>';
      Promise.all([X.kompres(b, 1400, .8), X.kompres(b, 360, .72)]).then(function (h) { ktpBaru = { foto: h[0], thumb: h[1] }; pra.innerHTML = '<img alt="Pratinjau KTP" src="' + h[1] + '">'; })
        .catch(function (er) { pra.innerHTML = ik('id-card'); UI.galat(er); });
    });
    m.aksi({
      simpan: function (btn) {
        var v = X.baca(f), err = {};
        if (!v.nama.trim()) err.nama = 'Nama wajib diisi.';
        if (!/^\d{16}$/.test(v.nik)) err.nik = 'NIK harus 16 angka.';
        if (!v.tanggal_masuk) err.tanggal_masuk = 'Isi tanggal masuk.';
        if (!v.alamat.trim()) err.alamat = 'Alamat wajib diisi.';
        if (!/^(\+?62|0)\d{8,13}$/.test(v.no_hp.replace(/[\s.-]/g, ''))) err.no_hp = 'Nomor HP tidak valid (contoh 081234567890).';
        if (Object.keys(err).length) return UI.tandaiGalat(f, err);
        if (a.id) v.id = a.id;
        UI.kerja(btn, function () {
          return T('anggota.simpan', v).then(function (r) {
            if (!ktpBaru) return r;
            return T('anggota.ktpUnggah', { id: r.id, foto: ktpBaru.foto, thumb: ktpBaru.thumb }).then(function () { return r; }, function (er) { UI.toast('Data tersimpan, tetapi foto KTP gagal diunggah: ' + er.message, 'bahaya'); return r; });
          });
        }, { form: f }).then(function (r) {
          m.tutup(); UI.toast(baru ? 'Anggota ' + v.nama + ' ditambahkan (' + r.no_anggota + ').' : 'Data anggota diperbarui.', 'ok');
          if (selesai) selesai(r, baru);
        }).catch(function () { });
      }
    });
  }

  /* ---------- buat akun login anggota ---------- */
  function buatAkun(a, lanjut) {
    UI.konfirmasi({ judul: 'Buat akun login?', pesan: a.nama + ' akan masuk memakai nomor anggota ' + a.no_anggota + ' dan PIN awal acak yang wajib diganti saat login pertama.', ok: 'Buat akun' }).then(function (y) {
      if (!y) return;
      T('anggota.buatAkun', { id: a.id }).then(function (r) { X.pinSekali('Akun login dibuat', r); if (lanjut) lanjut(); }).catch(UI.galat);
    });
  }

  /* ---------- lihat foto KTP (server mencatat setiap pembukaan) ---------- */
  function lihatKtp(id) {
    var m = UI.modal({ judul: 'Foto KTP', sub: 'Pembukaan ini tercatat di Audit Log.', lebar: true, isi: '<div class="tengah" style="padding:40px"><span class="cincin-muat"></span></div>' });
    T('anggota.ktpLihat', { id: id }, { diam: true }).then(function (r) {
      m.isi.innerHTML = '<div class="baris antara" style="margin-bottom:12px"><b>' + e(r.nama) + '</b><span class="badge angka">' + e(r.no_anggota) + '</span></div>' +
        '<img src="' + e(r.foto) + '" alt="Foto KTP ' + e(r.nama) + '" style="width:100%;border-radius:12px;border:1px solid var(--border-color)">';
    }).catch(function (er) { m.isi.innerHTML = UI.kosong('Foto tidak dapat dibuka', er.message, '', 'id-card'); });
  }

  /* ---------- detail anggota (laci) ---------- */
  function detail(id, ctx) {
    var m = UI.laci({ judul: 'Detail Anggota', isi: '<div class="tengah" style="padding:60px"><span class="cincin-muat"></span></div>', kaki: false, lebar: true });
    function gambar() {
      Q('anggota.get', { id: id }, { paksa: true }).then(function (d) {
        if (m.tertutup) return;
        var a = d.anggota, w = d.wajib, hakKtp = bend() || (Sesi.boot && Sesi.boot.menu || []).some(function (x) { return (x.anak || []).some(function (c) { return c[0] === 'galeri-ktp'; }); });
        var total = d.saldo.pokok + d.saldo.wajib + d.saldo.sukarela;
        m.isi.innerHTML =
          '<div class="baris" style="gap:14px">' + X.avatar(a.nama, 'besar gelap') + '<div class="tumbuh"><h2>' + e(a.nama) + '</h2><div class="baris bungkus mini redup" style="gap:8px;margin-top:4px"><span class="angka">' + e(a.no_anggota) + '</span>' + X.status(a.status) + (d.akun ? '<span class="badge utama">' + ik('key-round') + 'Punya akun</span>' : '') + '</div></div></div>' +
          '<div class="hero" style="margin-top:18px;min-height:0;padding:20px"><div><div class="lbl-hero">Total simpanan</div><div class="angka-hero" style="font-size:1.75rem">' + e(F.rupiah(total)) + '</div></div>' +
          '<div class="baris bungkus" style="gap:8px"><span class="chip-hero">Pokok ' + e(F.rupiah(d.saldo.pokok)) + (d.saldo.pokok < d.pokok_target ? ' / ' + e(F.rupiah(d.pokok_target)) : '') + '</span><span class="chip-hero">Wajib ' + e(F.rupiah(d.saldo.wajib)) + '</span><span class="chip-hero">Sukarela ' + e(F.rupiah(d.saldo.sukarela)) + '</span></div></div>' +
          '<div class="banner ' + (w.tunggakan.length ? 'peringatan' : 'sukses') + '" style="margin-top:14px">' + ik(w.tunggakan.length ? 'triangle-alert' : 'circle-check') + '<div class="tumbuh">' +
          (w.tunggakan.length ? '<b>Tunggakan wajib ' + w.tunggakan.length + ' bulan</b> sejak ' + e(F.periodeLabel(w.tunggakan[0], true)) + '.' : (w.sampai ? 'Simpanan wajib lunas s.d. <b>' + e(F.periodeLabel(w.sampai, true)) + '</b>.' : 'Belum ada kewajiban simpanan wajib.')) + '</div></div>' +
          (bend() ? '<div class="grid g2 tetap" style="margin-top:14px"><a class="btn primer" href="#/simpanan?jenis=wajib&setor=1&anggota=' + e(a.id) + '">' + ik('circle-plus') + 'Setor</a><a class="btn" href="#/dokumen?jenis=kartu&ref=' + e(a.id) + '">' + ik('file-text') + 'Kartu Simpanan</a></div>' : '') +
          '<hr class="garis"><h3 style="margin-bottom:12px">Data diri</h3><dl class="daftar-def">' +
          (bend() ? '<dt>NIK</dt><dd class="angka">' + e(a.nik || '—') + '</dd>' : '') +
          '<dt>Tanggal masuk</dt><dd>' + e(F.tanggal(a.tanggal_masuk, 'panjang')) + '</dd><dt>No. HP</dt><dd class="angka">' + (a.no_hp ? e(a.no_hp) : '—') + '</dd><dt>Email</dt><dd>' + e(a.email || '—') + '</dd>' +
          '<dt>Alamat</dt><dd>' + e(a.alamat || '—') + '</dd>' + (a.keterangan ? '<dt>Keterangan</dt><dd>' + e(a.keterangan) + '</dd>' : '') + '</dl>' +
          (hakKtp ? '<hr class="garis"><div class="baris antara"><div><h3>Foto KTP</h3><p class="mini redup">' + (d.ktp ? 'Tersimpan di folder privat Drive.' : 'Belum diunggah.') + '</p></div>' + (d.ktp ? '<button class="btn kecil" data-a="ktp">' + ik('eye', 'kecil') + 'Lihat</button>' : '') + '</div>' : '') +
          (bend() ? '<hr class="garis"><div class="baris antara"><div><h3>Akun login</h3><p class="mini redup">' + (d.akun ? 'Username <span class="angka">' + e(d.akun.username) + '</span> · ' + (d.akun.aktif ? 'aktif' : 'nonaktif') : 'Anggota belum dapat masuk ke Portal.') + '</p></div>' +
            (d.akun ? '<button class="btn kecil" data-a="resetPin">' + ik('key-round', 'kecil') + 'Reset PIN</button>' : '<button class="btn kecil" data-a="akun">' + ik('user-plus', 'kecil') + 'Buat akun</button>') + '</div>' +
            '<div class="bilah-aksi" style="margin-top:22px"><button class="btn ' + (a.status === 'aktif' ? 'bahaya' : '') + '" data-a="status">' + ik(a.status === 'aktif' ? 'user-x' : 'user-check') + (a.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan kembali') + '</button><button class="btn primer" data-a="ubah">' + ik('pencil') + 'Ubah data</button></div>' : '');
      }).catch(function (er) { m.isi.innerHTML = UI.kosong('Gagal memuat', er.message, '', 'circle-x'); });
    }
    gambar();
    m.aksi({
      ktp: function () { lihatKtp(id); },
      ubah: function () { Q('anggota.get', { id: id }).then(function (d) { formAnggota(d, function () { gambar(); R.muatUlang(); }); }); },
      akun: function () { Q('anggota.get', { id: id }).then(function (d) { buatAkun(d.anggota, gambar); }); },
      resetPin: function () {
        Q('anggota.get', { id: id }).then(function (d) {
          UI.konfirmasi({ judul: 'Reset PIN ' + d.anggota.nama + '?', pesan: 'PIN lama tidak berlaku dan semua sesi anggota ini diakhiri. PIN baru ditampilkan sekali.', ok: 'Reset PIN', bahaya: true }).then(function (y) {
            if (y) T('pengguna.resetPin', { id: d.akun.id }).then(function (r) { X.pinSekali('PIN baru', r); }).catch(UI.galat);
          });
        });
      },
      status: function () {
        Q('anggota.get', { id: id }).then(function (d) {
          var non = d.anggota.status === 'aktif';
          UI.konfirmasi(non ? { judul: 'Nonaktifkan ' + d.anggota.nama + '?', pesan: 'Riwayat simpanan tetap tersimpan. Anggota nonaktif tidak dihitung kewajiban wajibnya dan tidak dapat menerima setoran baru.', alasan: 'Alasan', contoh: 'Contoh: pindah domisili', ok: 'Nonaktifkan', bahaya: true }
            : { judul: 'Aktifkan kembali?', pesan: d.anggota.nama + ' kembali tercatat sebagai anggota aktif.', ok: 'Aktifkan' }).then(function (v) {
            if (!v) return;
            T('anggota.status', { id: id, status: non ? 'nonaktif' : 'aktif', alasan: typeof v === 'string' ? v : '' }).then(function () { UI.toast('Status anggota diperbarui.', 'ok'); gambar(); R.muatUlang(); }).catch(UI.galat);
          });
        });
      }
    });
  }
  W.DetailAnggota = detail;

  /* ---------- impor CSV (pratinjau dulu, aman diulang) ---------- */
  var KOLOM_IMPOR = ['no_anggota', 'nama', 'nik', 'alamat', 'no_hp', 'email', 'tanggal_masuk', 'keterangan'];
  function bacaCsv(teks) {
    var baris = [], sel = '', row = [], kutip = false, i, c, pisah = (teks.split('\n')[0].match(/;/g) || []).length > (teks.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
    for (i = 0; i < teks.length; i++) {
      c = teks[i];
      if (kutip) { if (c === '"' && teks[i + 1] === '"') { sel += '"'; i++; } else if (c === '"') kutip = false; else sel += c; }
      else if (c === '"') kutip = true; else if (c === pisah) { row.push(sel); sel = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && teks[i + 1] === '\n') i++; row.push(sel); sel = ''; if (row.join('').trim()) baris.push(row); row = []; } else sel += c;
    }
    row.push(sel); if (row.join('').trim()) baris.push(row);
    if (!baris.length) return [];
    var kepala = baris[0].map(function (h) { return h.trim().toLowerCase().replace(/\s+/g, '_'); });
    return baris.slice(1).map(function (r) { var o = {}; kepala.forEach(function (h, j) { if (KOLOM_IMPOR.indexOf(h) >= 0) o[h] = (r[j] || '').trim(); }); return o; });
  }
  function impor() {
    var data = null;
    var m = UI.modal({
      judul: 'Impor Anggota dari CSV', lebar: true,
      isi: '<ol class="kecil redup" style="padding-left:18px;margin:0 0 14px;line-height:1.7"><li>Unduh template, isi di Excel/Google Sheets, simpan sebagai CSV.</li><li>Unggah berkas, periksa pratinjau, lalu jalankan.</li><li>Anggota dengan nomor/NIK yang sama diperbarui, tidak dibuat ganda.</li></ol>' +
        '<div class="baris bungkus" style="gap:10px"><button class="btn kecil" data-a="template">' + ik('download', 'kecil') + 'Unduh template</button><label class="btn kecil primer">' + ik('upload', 'kecil') + 'Pilih berkas CSV<input type="file" accept=".csv,text/csv" hidden data-csv></label></div>' +
        '<div data-hasil style="margin-top:16px"></div>',
      kaki: '<button class="btn" data-tutup>Tutup</button><button class="btn primer" data-a="jalan" disabled>' + ik('check') + 'Jalankan impor</button>'
    });
    var hasil = m.el.querySelector('[data-hasil]'), tJalan = m.el.querySelector('[data-a=jalan]');
    function laporan(r, nyata) {
      hasil.innerHTML = '<div class="grid g4" style="gap:10px">' + [['Ditambah', r.tambah, 'sukses'], ['Diperbarui', r.perbarui, 'utama'], ['Tidak berubah', r.lewati, ''], ['Perlu diperbaiki', r.galat.length, r.galat.length ? 'bahaya' : '']].map(function (x) { return '<div class="kartu pad stat"><span class="lbl-stat">' + x[0] + '</span><div class="nilai">' + x[1] + '</div></div>'; }).join('') + '</div>' +
        (r.galat.length ? '<div class="tabel-wadah" style="margin-top:12px;max-height:220px"><table class="tabel"><thead><tr><th>Baris</th><th>Nama</th><th>Masalah</th></tr></thead><tbody>' + r.galat.map(function (g) { return '<tr><td class="angka">' + g.baris + '</td><td>' + e(g.nama || '—') + '</td><td class="nilai-keluar">' + e(g.pesan) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        '<p class="mini redup" style="margin-top:10px">' + (nyata ? 'Impor selesai.' : 'Pratinjau — belum ada data yang ditulis. Baris bermasalah akan dilewati.') + '</p>';
    }
    m.el.querySelector('[data-csv]').addEventListener('change', function () {
      var b = this.files[0]; if (!b) return; var rd = new FileReader();
      rd.onload = function () {
        data = bacaCsv(String(rd.result).replace(/^﻿/, ''));
        if (!data.length) { hasil.innerHTML = UI.kosong('Berkas kosong', 'Pastikan baris pertama berisi judul kolom sesuai template.', '', 'file-x'); return; }
        hasil.innerHTML = '<div class="tengah" style="padding:24px"><span class="cincin-muat"></span></div>';
        T('anggota.impor', { baris: data, dryRun: true }).then(function (r) { laporan(r, false); tJalan.disabled = !(r.tambah + r.perbarui); }).catch(UI.galat);
      }; rd.readAsText(b);
    });
    m.aksi({
      template: function () {
        var isi = '﻿' + KOLOM_IMPOR.join(',') + '\n,Contoh Nama,6474010101010001,Jl. Contoh No. 1,081234567890,,01/01/2026,\n';
        var a = D.createElement('a'); a.href = URL.createObjectURL(new Blob([isi], { type: 'text/csv' })); a.download = 'template-impor-anggota.csv'; D.body.appendChild(a); a.click(); a.remove();
      },
      jalan: function (b) { UI.kerja(b, function () { return T('anggota.impor', { baris: data, dryRun: false }); }).then(function (r) { laporan(r, true); b.disabled = true; UI.toast('Impor selesai: ' + r.tambah + ' ditambah, ' + r.perbarui + ' diperbarui.', 'ok'); R.muatUlang(); }).catch(function () { }); }
    });
  }

  /* ---------- halaman daftar ---------- */
  R.daftar('anggota', {
    judul: 'Anggota', kerangka: 'tabel', peran: ['bendahara', 'pengurus'],
    muat: function (q) { return [['anggota.list', { q: q.q || '', status: q.status || 'semua', hal: Number(q.hal) || 1, urut: q.urut || '' }]]; },
    render: function (ctx) {
      var q = ctx.q, p = { q: q.q || '', status: q.status || 'semua', hal: Number(q.hal) || 1, urut: q.urut || '' };
      return Q('anggota.list', p).then(function (d) {
        if (ctx.basi()) return;
        var b = bend(), f = d.footer;
        var baris = d.baris.map(function (a) {
          return '<tr class="klik" data-id="' + e(a.id) + '">' +
            '<td class="utama-m" data-l="Anggota"><div class="sel-utama">' + X.avatar(a.nama) + '<span class="tumpuk" style="min-width:0"><b class="potong">' + e(a.nama) + '</b><small class="angka">' + e(a.no_anggota) + '</small></span></div></td>' +
            (b ? '<td data-l="NIK" class="angka sembunyi-m">' + e(samarNik(a.nik)) + '</td>' : '') +
            '<td data-l="No. HP" class="angka">' + (a.no_hp ? e(a.no_hp) : '<span class="samar">—</span>') + '</td>' +
            '<td data-l="Masuk">' + X.tgl(a.tanggal_masuk) + '</td>' +
            '<td data-l="Total simpanan" class="uang">' + X.rp(a.total_simpanan) + '</td>' +
            '<td data-l="Status">' + X.status(a.status) + (b && a.punya_akun ? ' <span class="badge" title="Punya akun login">' + ik('key-round') + '</span>' : '') + (b && !a.ktp ? ' <span class="badge peringatan" title="Foto KTP belum ada">KTP</span>' : '') + '</td>' +
            '<td class="aksi-m kanan" style="width:56px"><button class="btn ikon hantu kecil" data-a="menu" data-pop aria-label="Aksi untuk ' + e(a.nama) + '">' + ik('ellipsis-vertical') + '</button></td></tr>';
        }).join('');
        ctx.el.innerHTML = X.kepala('Anggota', e(F.ribuan(f.aktif)) + ' aktif · ' + e(F.ribuan(f.nonaktif)) + ' nonaktif · total simpanan ' + e(F.rupiah(f.total_simpanan)),
          Ekspor.tombol() + (b ? '<button class="btn" data-a="impor">' + ik('upload', 'kecil') + 'Impor CSV</button><button class="btn primer" data-a="tambah" data-kunci="n">' + ik('user-plus', 'kecil') + 'Tambah Anggota</button>' : '')) +
          '<div class="kartu masuk-2"><div class="saring">' + X.cari('Cari nama, nomor, NIK, atau HP…', p.q) +
          X.pilihan('status', [['semua', 'Semua status'], ['aktif', 'Aktif'], ['nonaktif', 'Nonaktif']], p.status, 'Status') +
          X.pilihan('urut', [['', 'Urut nomor'], ['nama', 'Urut nama'], ['terbaru', 'Terbaru masuk']], p.urut, 'Urutan') + '</div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Anggota</th>' + (b ? '<th>NIK</th>' : '') + '<th>No. HP</th><th>Masuk</th><th class="uang">Total simpanan</th><th>Status</th><th></th></tr></thead><tbody>' + baris + '</tbody></table></div>'
            : UI.kosong(p.q ? 'Tidak ditemukan' : 'Belum ada anggota', p.q ? 'Tidak ada anggota yang cocok dengan "' + p.q + '".' : 'Tambahkan anggota pertama atau impor dari CSV.', b && !p.q ? '<button class="btn primer kecil" data-a="tambah">' + ik('user-plus', 'kecil') + 'Tambah Anggota</button>' : '', 'users')) +
          '<div class="kaki-tabel"><span class="kecil redup">Menampilkan ' + e(d.baris.length) + ' dari ' + e(F.ribuan(d.total)) + ' anggota</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.on('click', 'tr[data-id]', function (tr, ev) { if (ev.target.closest('[data-a]')) return; detail(tr.dataset.id, ctx); });
        ctx.aksi({
          tambah: function () { formAnggota(null, function (r, baru) { R.muatUlang(); if (baru) UI.konfirmasi({ judul: 'Buat akun login sekarang?', pesan: 'Anggota dapat masuk ke Portal Anggota untuk melihat saldo dan kwitansinya.', ok: 'Buat akun', batal: 'Nanti saja' }).then(function (y) { if (y) T('anggota.buatAkun', { id: r.id }).then(function (x) { X.pinSekali('Akun login dibuat', x); }).catch(UI.galat); }); }); },
          impor: impor,
          ekspor: function (btn) {
            var sub = 'Per ' + F.tanggal(X.hariIni(), 'panjang') + ' · ' + ({ semua: 'semua status', aktif: 'aktif', nonaktif: 'nonaktif' }[p.status] || p.status) + (p.q ? ' · cari "' + p.q + '"' : '');
            var kol = [{ l: 'No. Anggota', lebar: 14 }, { l: 'Nama', lebar: 28 }, { l: 'No. HP', lebar: 16 }, { l: 'Alamat', lebar: 40 }, { l: 'Tanggal masuk', lebar: 14 }, { l: 'Status', lebar: 10 }, { l: 'Total simpanan', uang: 1 }];
            var semua = function () { return Q('anggota.list', Object.assign({}, p, { semua: true, hal: 1 }), { paksa: true }); };
            var bentuk = function (s) { return { baris: s.baris.map(function (a) { return [a.no_anggota, a.nama, a.no_hp, a.alamat, F.tanggal(a.tanggal_masuk), a.status === 'aktif' ? 'Aktif' : 'Nonaktif', a.total_simpanan]; }), total: ['', 'Jumlah ' + s.total + ' anggota', '', '', '', '', s.baris.reduce(function (t, a) { return t + a.total_simpanan; }, 0)] }; };
            Ekspor.menu(btn, {
              excel: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.excel('Daftar Anggota ' + X.hariIni(), [{ nama: 'Anggota', judul: ['Daftar Anggota', sub, 'NIK tidak diekspor demi kerahasiaan data pribadi.'], kolom: kol, baris: t.baris, total: t.total }]); }); },
              pdf: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: 'DAFTAR ANGGOTA', sub: sub, kolom: kol, baris: t.baris, total: t.total }); }); }
            });
          },
          menu: function (btn) {
            var id = btn.closest('tr').dataset.id, a = d.baris.filter(function (x) { return x.id === id; })[0];
            X.pop(btn, [{ label: 'Lihat detail', ikon: 'eye', fn: function () { detail(id, ctx); } }].concat(b ? [
              { label: 'Setor simpanan', ikon: 'circle-plus', fn: function () { R.ke('simpanan?jenis=wajib&setor=1&anggota=' + id); } },
              { label: 'Kartu simpanan', ikon: 'file-text', fn: function () { R.ke('dokumen?jenis=kartu&ref=' + id); } },
              { label: 'Ubah data', ikon: 'pencil', fn: function () { Q('anggota.get', { id: id }).then(function (x) { formAnggota(x, function () { R.muatUlang(); }); }); } },
              a.punya_akun ? null : { label: 'Buat akun login', ikon: 'user-plus', fn: function () { buatAkun(a, function () { R.muatUlang(); }); } },
              a.no_hp ? { label: 'Kirim WhatsApp', ikon: 'message-circle', fn: function () { X.wa(a.no_hp, 'Assalamualaikum ' + a.nama + ', '); } } : null
            ].filter(Boolean) : []));
          }
        });
        if (q.id) { var idBuka = q.id; history.replaceState(null, '', '#/anggota' + X.qs(Object.assign({}, q, { id: '' }))); ctx.nanti(function () { detail(idBuka, ctx); }); }
      });
    }
  });

  /* ---------- galeri KTP (FR-3.4): setiap halaman galeri tercatat di audit ---------- */
  R.daftar('galeri-ktp', {
    judul: 'Galeri KTP', kerangka: 'tabel', peran: ['bendahara', 'pengurus'],
    render: function (ctx) {
      var p = { q: ctx.q.q || '', status: ctx.q.status || 'semua', hal: Number(ctx.q.hal) || 1, adaFoto: ctx.q.foto === '1' };
      return T('anggota.galeri', p, { diam: !!ctx.st.sudah }).then(function (d) {
        if (ctx.basi()) return; ctx.st.sudah = 1;
        ctx.el.innerHTML = X.kepala('Galeri KTP', e(d.berfoto) + ' anggota sudah mengunggah foto KTP. Data pribadi — setiap pembukaan dicatat di Audit Log.', '', '<a href="#/anggota">Anggota</a>' + ik('chevron-right', 'kecil') + '<span>Galeri KTP</span>') +
          '<div class="kartu masuk-2"><div class="saring">' + X.cari('Cari nama atau nomor…', p.q) + X.pilihan('status', [['semua', 'Semua status'], ['aktif', 'Aktif'], ['nonaktif', 'Nonaktif']], p.status) +
          X.pilihan('foto', [['', 'Semua anggota'], ['1', 'Hanya yang berfoto']], ctx.q.foto || '') + '</div><div style="padding:16px">' +
          (d.baris.length ? '<div class="galeri">' + d.baris.map(function (a) {
            return '<button type="button" class="ktp" data-id="' + e(a.id) + '"' + (a.thumb ? '' : ' data-kosong="1"') + '><div class="gbr">' + (a.thumb ? '<img loading="lazy" alt="" src="' + e(a.thumb) + '">' : ik('id-card', 'besar')) + '</div><div class="ket"><b class="kecil potong" style="display:block">' + e(a.nama) + '</b><span class="mini redup angka">' + e(a.no_anggota) + '</span>' + (a.thumb ? '' : ' <span class="badge peringatan">Belum ada</span>') + '</div></button>';
          }).join('') + '</div>' : UI.kosong('Tidak ada anggota', 'Ubah kata kunci atau penyaring.', '', 'id-card')) +
          '</div><div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' anggota</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.on('click', '.ktp[data-id]', function (b) { if (b.dataset.kosong) { if (bend()) Q('anggota.get', { id: b.dataset.id }).then(function (x) { formAnggota(x, function () { R.muatUlang(); }); }); else UI.toast('Foto KTP anggota ini belum diunggah.'); return; } lihatKtp(b.dataset.id); });
      });
    }
  });
})(window, document);
