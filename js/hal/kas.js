/* =====================================================================
 * SIM KDKMP — Kas & Bank, Jurnal Umum, Saldo Awal (PRD 5.2, 5.5, 5.6)
 * Satu sumber kebenaran: Bukti + JurnalBaris. Kas harian = baris akun
 * Kas/Bank dengan saldo berjalan; detail bukti dipakai bersama dari
 * halaman mana pun (W.DetailBukti). Koreksi mengikuti mode K5.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var PEMBANTU = { '3110': 'Simpanan Pokok', '3120': 'Simpanan Wajib', '2110': 'Simpanan Sukarela' };
  var KELOMPOK = { umum: 'Umum', penyesuaian: 'Penyesuaian', penutup: 'Penutup', koreksi: 'Koreksi', saldo_awal: 'Saldo awal' };
  /* ---------- rincian buku pembantu (piutang per peminjam / persediaan per barang) ---------- */
  var barangCache = null;
<<<<<<< HEAD
  function daftarBarang(segar) { if (!barangCache || segar) barangCache = Q('barang.list', { ringkas: true }, { paksa: !!segar }); return barangCache; }
=======
  function daftarBarang(segar) { if (!barangCache || segar) barangCache = Q('barang.list', {}, { paksa: !!segar }); return barangCache; }
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  function jenisPembantu(coa, kode) { var a = coa.filter(function (x) { return x.kode === kode; })[0]; return a && (a.pembantu === 'piutang' || a.pembantu === 'persediaan') ? a.pembantu : ''; }
  /* pasang pemilih rincian di dalam wadah; simpan id pilihan di wadah.dataset.ref */
  function pasangRincian(wadah, jenis, awal) {
    wadah.dataset.ref = (awal && awal.ref) || ''; wadah.dataset.jenis = jenis; wadah.hidden = !jenis;
    if (!jenis) { wadah.innerHTML = ''; return; }
    if (jenis === 'piutang') {
      wadah.innerHTML = '<div data-pilih-rinci></div><span class="mini redup">Rincian peminjam untuk kartu piutang</span>';
      X.pemilihAnggota(wadah.querySelector('[data-pilih-rinci]'), { aktif: false, saatPilih: function (a) { wadah.dataset.ref = a.id; } });
      if (awal && awal.nama) wadah.querySelector('input').value = awal.nama;
      wadah.querySelector('input').addEventListener('input', function () { wadah.dataset.ref = ''; });
    } else {
      wadah.innerHTML = '<select class="inp" data-pilih-barang aria-label="Barang"><option value="">Memuat barang…</option></select><span class="mini redup">Rincian barang untuk kartu persediaan · <a href="#" data-barang-baru>Barang baru</a></span>';
      var sel = wadah.querySelector('select');
      var isi = function (segar) { daftarBarang(segar).then(function (bs) { sel.innerHTML = '<option value="">Pilih barang (rincian kartu)…</option>' + bs.map(function (b) { return '<option value="' + e(b.id) + '"' + (b.id === wadah.dataset.ref ? ' selected' : '') + '>' + e(b.nama) + '</option>'; }).join(''); }).catch(function () { }); };
      isi(false); sel.addEventListener('change', function () { wadah.dataset.ref = sel.value; });
      wadah.querySelector('[data-barang-baru]').addEventListener('click', function (ev) {
        ev.preventDefault();
        var md = UI.modal({ judul: 'Barang baru', isi: '<form class="form" novalidate>' + X.fld('nama', 'Nama barang', X.inp('nama', '', { attr: ' maxlength="80"', ph: 'Contoh: Beras 5 kg' }), { wajib: true }) + X.fld('satuan', 'Satuan', X.inp('satuan', 'unit', { attr: ' maxlength="20"' })) + '</form>',
          kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">' + ik('check') + 'Simpan</button>' });
        var fm = md.el.querySelector('form'); setTimeout(function () { fm.querySelector('input').focus(); }, 60);
        md.aksi({ ok: function (b) { var v = X.baca(fm); if (!v.nama.trim()) return UI.tandaiGalat(fm, { nama: 'Isi nama barang.' }); UI.kerja(b, function () { return T('barang.simpan', v); }, { form: fm }).then(function (r) { md.tutup(); wadah.dataset.ref = r.id; isi(true); UI.toast('Barang ' + r.nama + ' ditambahkan.', 'ok'); }).catch(function () { }); } });
      });
    }
  }
  function sumberSeg(v) { return X.segmen('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank']], v || 'kas') + '<input type="hidden" name="sumber_dana" value="' + e(v || 'kas') + '">'; }
  function cekLengkap(v) { return '<label class="cek"><input type="checkbox" name="persetujuan_lengkap"' + (v === false ? '' : ' checked') + '><span>Bukti sudah ditandatangani lengkap</span></label>'; }
  function opsiAkun(coa, pilih, saring) {
    var grup = {}; coa.forEach(function (a) { if (Number(a.aktif) !== 1 || (saring && !saring(a))) return; (grup[a.kategori] = grup[a.kategori] || []).push(a); });
    return '<option value="">Pilih akun…</option>' + Object.keys(SIM.KATEGORI_AKUN).filter(function (k) { return grup[k]; }).map(function (k) {
      return '<optgroup label="' + e(SIM.KATEGORI_AKUN[k]) + '">' + grup[k].map(function (a) { return '<option value="' + e(a.kode) + '"' + (a.kode === pilih ? ' selected' : '') + '>' + e(a.kode + ' · ' + a.nama) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
  }
  function bukanKasPembantu(a) { return !a.tipe_kas && !PEMBANTU[a.kode]; }

  /* ---------- detail bukti (laci, dipakai bersama) ---------- */
  function detailBukti(id) {
    var m = UI.laci({ judul: 'Detail Bukti', isi: '<div class="tengah" style="padding:60px"><span class="cincin-muat"></span></div>', kaki: false, lebar: true });
    function gambar() {
      Q('jurnal.get', { id: id }, { paksa: true }).then(function (b) {
        if (m.tertutup) return;
        var aktif = b.status === 'posted', crud = b.mode === 'crud', pembalik = b.kelompok === 'koreksi' && /^Pembatalan /.test(b.uraian), td = 0, tk = 0;
        b.baris.forEach(function (x) { td += x.debit; tk += x.kredit; });
        var jenisDok = { BKM: 'bkm', BKK: 'bkk', BM: 'bm' }[b.jenis];
        m.el.querySelector('.ov-kepala h2').textContent = b.no_bukti;
        m.isi.innerHTML =
          '<div class="baris bungkus" style="gap:8px;margin-bottom:14px"><span class="badge gelap">' + e(b.jenis) + '</span>' + X.status(aktif ? 'posted' : b.status) + '<span class="badge">' + e(KELOMPOK[b.kelompok] || b.kelompok) + '</span>' +
          (b.persetujuan_lengkap ? '<span class="badge sukses">' + ik('badge-check') + 'Persetujuan lengkap</span>' : '<span class="badge peringatan">' + ik('clipboard-list') + 'Persetujuan belum lengkap</span>') + '</div>' +
          '<h2 style="font-size:1.0625rem;line-height:1.45">' + e(b.uraian) + '</h2>' +
          '<dl class="daftar-def" style="margin-top:14px"><dt>Tanggal</dt><dd>' + e(F.tanggal(b.tanggal, 'panjang')) + '</dd>' + (b.pihak ? '<dt>Pihak</dt><dd>' + e(b.pihak) + '</dd>' : '') +
          (b.sumber_dana ? '<dt>Sumber dana</dt><dd>' + X.sumber(b.sumber_dana) + '</dd>' : '') + '<dt>Asal</dt><dd>' + e({ simpanan: 'Modul Simpanan', kas: 'Kas & Bank', '': 'Jurnal manual' }[b.ref_modul || ''] || b.ref_modul) + (b.ref_id ? ' · <span class="angka">' + e(b.ref_id) + '</span>' : '') + '</dd>' +
          (b.koreksi_dari_no ? '<dt>Koreksi atas</dt><dd><a href="#" data-a="buka" data-id="' + e(b.koreksi_dari) + '" class="angka">' + e(b.koreksi_dari_no) + '</a></dd>' : '') +
          (b.alasan ? '<dt>Alasan</dt><dd>' + e(b.alasan) + '</dd>' : '') + '<dt>Dibuat</dt><dd class="mini redup">' + e(b.dibuat_oleh || '') + ' · ' + e(String(b.dibuat_pada || '').replace('T', ' ').slice(0, 16)) + '</dd></dl>' +
          '<div class="tabel-wadah" style="margin-top:18px;border:1px solid var(--border-color);border-radius:var(--radius-sm)"><table class="tabel"><thead><tr><th>Akun</th><th class="uang">Debit</th><th class="uang">Kredit</th></tr></thead><tbody>' +
          b.baris.map(function (x) { return '<tr class="' + (x.aktif ? '' : 'redup-baris') + '"><td><b class="angka">' + e(x.kode_akun) + '</b> ' + e(x.nama_akun) + '</td><td class="uang">' + (x.debit ? X.rp(x.debit) : '') + '</td><td class="uang">' + (x.kredit ? X.rp(x.kredit) : '') + '</td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td>Total ' + (td === tk ? '<span class="badge sukses">Seimbang</span>' : '<span class="badge bahaya">Tidak seimbang</span>') + '</td><td class="uang">' + X.rp(td) + '</td><td class="uang">' + X.rp(tk) + '</td></tr></tfoot></table></div>' +
          (b.turunan.length ? '<div style="margin-top:16px"><div class="label-grup" style="margin-bottom:8px">Bukti terkait</div>' + b.turunan.map(function (t) { return '<a href="#" class="peringatan-item" data-a="buka" data-id="' + e(t.id) + '"><span class="ik-p">' + ik('git-branch') + '</span><span class="tumbuh"><b class="kecil angka">' + e(t.no_bukti) + '</b><span class="mini redup" style="display:block">' + e(t.uraian) + '</span></span>' + X.status(t.status === 'posted' ? 'posted' : t.status) + '</a>'; }).join('') + '</div>' : '') +
          '<div class="bilah-aksi" style="margin-top:22px;justify-content:flex-start">' +
          (jenisDok ? '<button class="btn" data-a="cetak">' + ik('printer') + 'Cetak bukti</button>' : '') +
          (aktif ? '<button class="btn" data-a="setuju">' + ik(b.persetujuan_lengkap ? 'clipboard-x' : 'clipboard-check') + (b.persetujuan_lengkap ? 'Tandai belum lengkap' : 'Tandai lengkap') + '</button>' : '') +
          (aktif && !pembalik && b.kelompok !== 'saldo_awal' ? (crud
            ? ((!b.ref_modul || b.ref_modul === 'kas') ? '<button class="btn" data-a="ubah">' + ik('pencil') + 'Ubah</button>' : '') + '<button class="btn bahaya" data-a="hapus">' + ik('trash-2') + 'Hapus</button>'
            : '<button class="btn" data-a="koreksi">' + ik('git-branch') + 'Buat jurnal koreksi</button><button class="btn bahaya" data-a="nonaktif">' + ik('ban') + 'Nonaktifkan</button>') : '') + '</div>' +
          (aktif && b.simpanan ? '<p class="mini redup" style="margin-top:8px">' + ik('info', 'kecil') + ' Bukti ini terkait ' + e(b.simpanan) + ' baris simpanan anggota. Pembatalan ikut menyesuaikan saldo anggota & menandai kwitansinya DIBATALKAN.</p>' : '');
        m.aksi_b = b;
      }).catch(function (er) { m.isi.innerHTML = UI.kosong('Bukti tidak dapat dibuka', er.message, '', 'circle-x'); });
    }
    gambar();
    m.aksi({
      buka: function (a) { m.tutup(); setTimeout(function () { detailBukti(a.dataset.id); }, 220); },
      cetak: function (btn) { var b = m.aksi_b; UI.kerja(btn, function () { return Cetak.cetak({ BKM: 'bkm', BKK: 'bkk', BM: 'bm' }[b.jenis], b.id); }).catch(function () { }); },
      setuju: function (btn) { var b = m.aksi_b; UI.kerja(btn, function () { return T('jurnal.persetujuan', { id: b.id, lengkap: !b.persetujuan_lengkap }); }).then(function () { gambar(); R.segarkanDiam(); }).catch(function () { }); },
      nonaktif: function () {
        var b = m.aksi_b;
        UI.konfirmasi({ judul: 'Nonaktifkan ' + b.no_bukti + '?', pesan: 'Sistem membuat jurnal pembalik otomatis pada tanggal yang sama. Bukti asal tetap tersimpan dan dokumennya diberi tanda DIBATALKAN.', alasan: 'Alasan pembatalan', contoh: 'Contoh: transaksi tercatat ganda', ok: 'Nonaktifkan', bahaya: true })
          .then(function (al) { if (al) T('jurnal.nonaktifkan', { id: b.id, alasan: al }).then(function (r) { UI.toast(r.bukti + ' dinonaktifkan; jurnal pembalik ' + r.pembalik + '.', 'ok'); gambar(); R.muatUlang(); }).catch(UI.galat); });
      },
      hapus: function () {
        var b = m.aksi_b;
        UI.konfirmasi({ judul: 'Hapus ' + b.no_bukti + '?', pesan: 'Baris jurnal dinonaktifkan dan saldo disusun ulang. Nomor bukti tidak dipakai ulang.', alasan: 'Alasan penghapusan', ok: 'Hapus', bahaya: true })
          .then(function (al) { if (al) T('jurnal.hapus', { id: b.id, alasan: al }).then(function () { UI.toast('Bukti dihapus.', 'ok'); m.tutup(); R.muatUlang(); }).catch(UI.galat); });
      },
      ubah: function () { m.tutup(); formJurnal({ ubah: m.aksi_b }); },
      koreksi: function () { var b = m.aksi_b; m.tutup(); formJurnal({ koreksi: b }); }
    });
  }
  W.DetailBukti = detailBukti;
  W.FormJurnal = function (o) { formJurnal(o); };

  /* ---------- formulir Jurnal Umum (baris debit/kredit, indikator seimbang) ---------- */
  function formJurnal(o) {
    o = o || {}; var ub = o.ubah, kr = o.koreksi, rid = X.rid();
    Q('coa.list', {}).then(function (coa) {
      var awal = ub ? ub.baris.filter(function (x) { return x.aktif; }).map(function (x) { return { kode: x.kode_akun, d: x.debit, k: x.kredit, ref: x.ref_pembantu, nama: x.nama_pembantu }; })
        : kr ? kr.baris.filter(function (x) { return x.aktif; }).map(function (x) { return { kode: x.kode_akun, d: x.kredit, k: x.debit, ref: x.ref_pembantu, nama: x.nama_pembantu }; }) : [{ kode: '', d: 0, k: 0 }, { kode: '', d: 0, k: 0 }];
      var saring = function (a) { return !PEMBANTU[a.kode] || (ub && ub.kelompok === 'saldo_awal'); };
      function barisHtml(x) {
        return '<div class="jb" style="display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) 40px;gap:8px;align-items:center"><select class="inp" data-k="akun" aria-label="Akun">' + opsiAkun(coa, x.kode, saring) + '</select>' +
          '<div class="grup-inp"><span class="awalan">D</span><input class="inp uang-inp" data-k="d" inputmode="numeric" placeholder="0" value="' + (x.d ? F.ribuan(x.d) : '') + '" aria-label="Debit"></div>' +
          '<div class="grup-inp"><span class="awalan">K</span><input class="inp uang-inp" data-k="k" inputmode="numeric" placeholder="0" value="' + (x.k ? F.ribuan(x.k) : '') + '" aria-label="Kredit"></div>' +
          '<button type="button" class="btn ikon hantu kecil" data-a="hapusBaris" aria-label="Hapus baris">' + ik('x') + '</button><div class="jb-rinci tumpuk" data-rinci hidden style="grid-column:1/-1;gap:4px"></div></div>';
      }
      var m = UI.laci({
        judul: ub ? 'Ubah ' + ub.no_bukti : kr ? 'Jurnal Koreksi atas ' + kr.no_bukti : o.kelompok === 'penyesuaian' ? 'Jurnal Penyesuaian' : 'Jurnal Umum', sub: 'Jenis bukti (BKM/BKK/BM) ditentukan otomatis dari akun Kas/Bank.', lebar: true, ikon: '<span class="ikon-kotak">' + ik('book-open') + '</span>',
        isi: (kr ? '<div class="banner peringatan" style="margin-bottom:14px">' + ik('info') + '<div class="tumbuh">Baris di bawah sudah dibalik dari bukti asal. Ubah sesuai pencatatan yang benar — bukti asal tetap utuh.</div></div>' : '') +
          '<form class="form" novalidate>' + X.fld('tanggal', 'Tanggal', X.inp('tanggal', ub ? ub.tanggal : (o.tanggal || X.hariIni()), { type: 'date' }), { l: 'l2', wajib: true }) +
          (kr || ub ? '' : X.fld('kelompok', 'Kelompok', X.sel('kelompok', [['umum', 'Umum'], ['penyesuaian', 'Penyesuaian'], ['koreksi', 'Koreksi']], o.kelompok || 'umum'), { l: 'l2' })) +
          X.fld('pihak', 'Pihak (opsional)', X.inp('pihak', ub ? ub.pihak : kr ? kr.pihak : '', { attr: ' maxlength="120"' }), { l: kr || ub ? 'l4' : 'l2' }) +
          X.fld('uraian', 'Uraian', X.inp('uraian', ub ? ub.uraian : kr ? 'Koreksi ' + kr.no_bukti + ': ' : '', { attr: ' maxlength="240"' }), { wajib: true }) +
          (kr ? X.fld('alasan', 'Alasan koreksi', X.inp('alasan', '', { ph: 'Contoh: salah akun beban' }), { wajib: true }) : '') +
          '<div class="fld" data-k="baris"><label>Baris jurnal</label><div class="tumpuk" style="gap:8px" data-baris>' + awal.map(barisHtml).join('') + '</div>' +
          '<button type="button" class="btn kecil hantu" data-a="tambahBaris" style="align-self:flex-start">' + ik('plus', 'kecil') + 'Tambah baris</button><span class="galat"></span>' +
          '<p class="mini redup">Simpanan Pokok/Wajib/Sukarela hanya dicatat lewat modul Simpanan agar buku pembantu anggota tetap cocok. Baris Piutang/Persediaan dapat diberi rincian peminjam/barang agar kartunya terisi.</p></div>' +
          '<div class="fld">' + cekLengkap(ub ? ub.persetujuan_lengkap : true) + '</div></form>',
        kaki: '<div class="tumbuh" data-imbang></div><button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + (ub ? 'Simpan perubahan' : 'Posting jurnal') + '</button>'
      });
      var f = m.el.querySelector('form'), wadah = m.el.querySelector('[data-baris]');
      MR.qsa('.jb', wadah).forEach(function (r, i) { pasangRincian(r.querySelector('[data-rinci]'), jenisPembantu(coa, awal[i] && awal[i].kode), awal[i]); });
      wadah.addEventListener('change', function (ev) { if (ev.target.dataset.k === 'akun') { var r = ev.target.closest('.jb'), rc = r.querySelector('[data-rinci]'), j = jenisPembantu(coa, ev.target.value); if (rc.dataset.jenis !== j) pasangRincian(rc, j); } });
      function bacaBaris() { return MR.qsa('.jb', wadah).map(function (r) { var rc = r.querySelector('[data-rinci]'); return { kode_akun: r.querySelector('[data-k=akun]').value, debit: F.bulat(r.querySelector('[data-k=d]').value), kredit: F.bulat(r.querySelector('[data-k=k]').value), ref_pembantu: rc && !rc.hidden ? rc.dataset.ref || '' : '' }; }).filter(function (x) { return x.kode_akun || x.debit || x.kredit; }); }
      function imbang() {
        var b = bacaBaris(), d = 0, k = 0; b.forEach(function (x) { d += x.debit; k += x.kredit; });
        var ok = d === k && d > 0;
        m.el.querySelector('[data-imbang]').innerHTML = '<div class="mini redup">Debit ' + e(F.rupiah(d)) + ' · Kredit ' + e(F.rupiah(k)) + '</div><b class="' + (ok ? 'nilai-masuk' : 'nilai-keluar') + '">' + (ok ? ik('circle-check', 'kecil') + ' Seimbang' : d || k ? 'Selisih ' + e(F.rupiah(Math.abs(d - k))) : 'Isi baris jurnal') + '</b>';
        return { b: b, ok: ok };
      }
      wadah.addEventListener('input', function (ev) { var i = ev.target; if (i.dataset.k === 'd' && i.value) i.closest('.jb').querySelector('[data-k=k]').value = ''; if (i.dataset.k === 'k' && i.value) i.closest('.jb').querySelector('[data-k=d]').value = ''; imbang(); });
      wadah.addEventListener('change', imbang); imbang();
      m.aksi({
        tambahBaris: function () { wadah.insertAdjacentHTML('beforeend', barisHtml({ kode: '', d: 0, k: 0 })); pasangRincian(wadah.lastElementChild.querySelector('[data-rinci]'), ''); },
        hapusBaris: function (b) { if (MR.qsa('.jb', wadah).length > 2) { b.closest('.jb').remove(); imbang(); } },
        simpan: function (btn) {
          var v = X.baca(f), x = imbang();
          if (!v.uraian.trim()) return UI.tandaiGalat(f, { uraian: 'Uraian wajib diisi.' });
          if (x.b.some(function (r) { return !r.kode_akun; })) return UI.tandaiGalat(f, { baris: 'Setiap baris harus memilih akun.' });
          if (x.b.length < 2 || !x.ok) return UI.tandaiGalat(f, { baris: 'Total debit harus sama dengan total kredit.' });
          var tanpaRinci = x.b.filter(function (r) { return jenisPembantu(coa, r.kode_akun) && !r.ref_pembantu; }).length;
          if (tanpaRinci && !m.sudahDiingatkan) { m.sudahDiingatkan = true; UI.toast(tanpaRinci + ' baris Piutang/Persediaan belum diberi rincian. Simpan lagi bila memang disengaja — baris ini akan tampil sebagai selisih di Rekonsiliasi.', 'warn'); return; }
          var aksi = ub ? 'jurnal.ubah' : 'jurnal.posting', p = { tanggal: v.tanggal, uraian: v.uraian, pihak: v.pihak, baris: x.b, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid };
          if (ub) p.id = ub.id; else { p.kelompok = v.kelompok || 'koreksi'; if (kr) { p.koreksi_dari = kr.id; p.alasan = v.alasan; } }
          UI.kerja(btn, function () { return T(aksi, p); }, { form: f }).then(function (r) { m.tutup(); UI.toast((ub ? 'Bukti diperbarui: ' : 'Jurnal terposting: ') + r.no_bukti, 'ok'); R.muatUlang(); }).catch(function () { });
        }
      });
    }).catch(UI.galat);
  }

  /* ---------- formulir kas masuk / keluar / mutasi ---------- */
  function formKas(arah) {
    var mutasi = arah === 'mutasi', rid = X.rid();
    var buka = function (coa) {
      var m = UI.laci({
        judul: mutasi ? 'Mutasi Kas ↔ Bank' : arah === 'masuk' ? 'Kas Masuk' : 'Kas Keluar', ikon: '<span class="ikon-kotak ' + (mutasi ? '' : arah === 'masuk' ? 'sukses' : 'bahaya') + '">' + ik(mutasi ? 'arrow-left-right' : arah === 'masuk' ? 'arrow-down-left' : 'arrow-up-right') + '</span>',
        sub: mutasi ? 'Memindahkan uang antara kas tunai dan rekening bank (Bukti Memorial).' : arah === 'masuk' ? 'Penerimaan selain simpanan anggota — dibuat Bukti Kas Masuk.' : 'Pengeluaran koperasi — dibuat Bukti Kas Keluar.',
        isi: '<form class="form" novalidate>' + X.fld('tanggal', 'Tanggal', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l3', wajib: true }) +
          (mutasi ? '<div class="fld l3"><label>Arah</label>' + X.segmen('arah', [['setor_bank', 'Kas → Bank'], ['tarik_bank', 'Bank → Kas']], 'setor_bank') + '<input type="hidden" name="arah" value="setor_bank"></div>'
            : '<div class="fld l3" data-k="sumber_dana"><label>' + (arah === 'masuk' ? 'Diterima di' : 'Dibayar dari') + '</label>' + sumberSeg('kas') + '</div>' +
              X.fld('akun_lawan', arah === 'masuk' ? 'Akun pendapatan / sumber' : 'Akun beban / tujuan', '<select class="inp" name="akun_lawan" id="f-akun_lawan">' + opsiAkun(coa, arah === 'keluar' ? '6200' : '', bukanKasPembantu) + '</select>', { wajib: true, bantu: 'Setoran & penarikan simpanan anggota dicatat lewat menu Simpanan.' })) +
          X.fld('jumlah', 'Jumlah', X.uangInp('jumlah', ''), { wajib: true, l: mutasi ? '' : 'l3' }) +
          (mutasi ? '' : '<div class="fld" data-k="rincian" data-rincian-kas hidden><label>Rincian kartu</label><div class="tumpuk" style="gap:8px" data-daftar-rinci></div><button type="button" class="btn kecil hantu" data-a="tambahRinci" style="align-self:flex-start">' + ik('plus', 'kecil') + 'Tambah rincian</button><span class="mini redup" data-sisa-rinci></span><span class="galat"></span></div>') +
          (mutasi ? '' : X.fld('pihak', arah === 'masuk' ? 'Diterima dari' : 'Dibayarkan kepada', X.inp('pihak', '', { attr: ' maxlength="120"' }), { l: 'l3' })) +
          X.fld('uraian', 'Keterangan', X.inp('uraian', '', { attr: ' maxlength="240"', ph: mutasi ? 'Otomatis bila dikosongkan' : 'Contoh: Pembelian ATK dan materai' }), { wajib: !mutasi }) +
          '<div class="fld">' + cekLengkap() + '</div></form>',
        kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan</button>'
      });
      var f = m.el.querySelector('form'), boxR = m.el.querySelector('[data-rincian-kas]'), daftarR = boxR && boxR.querySelector('[data-daftar-rinci]'), jenisR = '';
      function rinciHtml() { return '<div class="rinci-baris" data-rk><div data-rc></div><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-j inputmode="numeric" placeholder="0" aria-label="Jumlah rincian"></div><button type="button" class="btn ikon hantu kecil" data-a="hapusRinci" aria-label="Hapus rincian">' + ik('x') + '</button></div>'; }
      function tambahRinci() { daftarR.insertAdjacentHTML('beforeend', rinciHtml()); pasangRincian(daftarR.lastElementChild.querySelector('[data-rc]'), jenisR); }
      function bacaRinci() { return boxR && !boxR.hidden ? MR.qsa('[data-rk]', daftarR).map(function (r) { return { ref: r.querySelector('[data-rc]').dataset.ref || '', jumlah: F.bulat(r.querySelector('[data-j]').value) }; }).filter(function (r) { return r.ref || r.jumlah; }) : []; }
      function sisaRinci() { if (!boxR || boxR.hidden) return; var t = bacaRinci().reduce(function (a, r) { return a + r.jumlah; }, 0), j = F.bulat(f.querySelector('[name=jumlah]').value); boxR.querySelector('[data-sisa-rinci]').textContent = 'Terinci ' + F.rupiah(t) + ' dari ' + F.rupiah(j) + (t !== j ? ' · sisa ' + F.rupiah(j - t) : ' · lengkap'); }
      if (boxR) {
        f.querySelector('[name=akun_lawan]').addEventListener('change', function () { var j = jenisPembantu(coa, this.value); if (j === jenisR) return; jenisR = j; daftarR.innerHTML = ''; boxR.hidden = !j; if (j) { boxR.querySelector('label').textContent = j === 'piutang' ? 'Rincian per peminjam (kartu piutang)' : 'Rincian per barang (kartu persediaan)'; tambahRinci(); } sisaRinci(); });
        f.addEventListener('input', sisaRinci);
      }
      m.aksi({
        tambahRinci: function () { tambahRinci(); },
        hapusRinci: function (b) { b.closest('[data-rk]').remove(); sisaRinci(); },
        simpan: function (btn) {
          var v = X.baca(f), err = {}, rinci = bacaRinci();
          if (!v.jumlah) err.jumlah = 'Isi jumlah.'; if (!mutasi && !v.akun_lawan) err.akun_lawan = 'Pilih akun.'; if (!mutasi && !v.uraian.trim()) err.uraian = 'Keterangan wajib diisi.';
          if (rinci.length) { if (rinci.some(function (r) { return !r.ref || !r.jumlah; })) err.rincian = 'Setiap rincian wajib memilih ' + (jenisR === 'piutang' ? 'peminjam' : 'barang') + ' dan jumlah.'; else if (rinci.reduce(function (a, r) { return a + r.jumlah; }, 0) !== F.bulat(v.jumlah)) err.rincian = 'Jumlah rincian harus sama dengan jumlah transaksi.'; }
          if (Object.keys(err).length) return UI.tandaiGalat(f, err);
          var p = mutasi ? { arah: v.arah, tanggal: v.tanggal, jumlah: v.jumlah, uraian: v.uraian, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid }
            : { arah: arah, tanggal: v.tanggal, sumber_dana: v.sumber_dana, akun_lawan: v.akun_lawan, jumlah: v.jumlah, uraian: v.uraian, pihak: v.pihak, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid, rincian: rinci };
          UI.kerja(btn, function () { return T(mutasi ? 'kas.mutasi' : 'kas.transaksi', p); }, { form: f }).then(function (r) {
            m.tutup(); UI.toast('Tersimpan sebagai ' + r.no_bukti + '.', 'ok', { aksi: { label: 'Cetak', fn: function () { Cetak.cetak((r.jenis || 'BM').toLowerCase(), r.id).catch(UI.galat); } } }); R.muatUlang();
          }).catch(function () { });
        }
      });
    };
    if (mutasi) buka([]); else Q('coa.list', {}).then(buka).catch(UI.galat);
  }

  /* ---------- halaman Kas & Bank ---------- */
  function rentangPreset(k) {
    var h = X.hariIni(), per = h.slice(0, 7);
    if (k === 'lalu') { var pl = F.tambahBulan(per, -1); return { dari: pl + '-01', sampai: F.tambahHari(F.tambahBulan(per, 0) + '-01', -1) }; }
    if (k === '3') return { dari: F.tambahBulan(per, -2) + '-01', sampai: h };
    if (k === 'tahun') return { dari: h.slice(0, 4) + '-01-01', sampai: h };
    return { dari: per + '-01', sampai: h };
  }
  R.daftar('kas', {
    judul: 'Kas & Bank', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['kas.harian', { dari: q.dari || '', sampai: q.sampai || '', sumber: q.sumber || 'semua', hal: Number(q.hal) || 1 }]]; },
    render: function (ctx) {
      var q = ctx.q, p = { dari: q.dari || '', sampai: q.sampai || '', sumber: q.sumber || 'semua', hal: Number(q.hal) || 1 };
      if (q.form) { var fm = q.form; history.replaceState(null, '', '#/kas' + X.qs(Object.assign({}, q, { form: '' }))); ctx.nanti(function () { formKas(fm); }); }
      return Q('kas.harian', p).then(function (d) {
        if (ctx.basi()) return;
        var preset = ['bulan', 'lalu', '3', 'tahun'].filter(function (k) { var r = rentangPreset(k); return r.dari === d.dari && r.sampai === d.sampai; })[0] || '';
        ctx.el.innerHTML = X.kepala('Kas & Bank', 'Buku kas harian dengan saldo berjalan — tunai dan rekening bank.',
          Ekspor.tombol() + '<button class="btn" data-a="f" data-f="mutasi">' + ik('arrow-left-right', 'kecil') + 'Mutasi</button><button class="btn" data-a="f" data-f="keluar">' + ik('arrow-up-right', 'kecil') + 'Kas Keluar</button><button class="btn primer" data-a="f" data-f="masuk">' + ik('arrow-down-left', 'kecil') + 'Kas Masuk</button>') +
          '<div class="grid g3 kpi-geser masuk-2" style="margin-bottom:var(--celah)">' +
          '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">Saldo Kas Tunai</span><span class="ikon-kotak">' + ik('banknote') + '</span></div><div class="nilai">' + e(F.rupiah(d.saldo_kas)) + '</div><div class="sub">per hari ini</div></div>' +
          '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">Saldo Bank</span><span class="ikon-kotak">' + ik('landmark') + '</span></div><div class="nilai">' + e(F.rupiah(d.saldo_bank)) + '</div><div class="sub">per hari ini</div></div>' +
          '<div class="kartu pad stat"><div class="baris antara atas"><span class="lbl-stat">Periode ' + e(F.tanggal(d.dari)) + ' – ' + e(F.tanggal(d.sampai)) + '</span><span class="ikon-kotak">' + ik('calendar') + '</span></div><div class="nilai">' + e(F.rupiah(d.saldo_akhir)) + '</div><div class="sub"><span class="nilai-masuk">+' + e(F.rupiah(d.total_masuk)) + '</span><span class="nilai-keluar">−' + e(F.rupiah(d.total_keluar)) + '</span></div></div></div>' +
          '<div class="kartu masuk-3"><div class="saring"><div class="segmen" data-preset>' + [['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['3', '3 bulan'], ['tahun', 'Tahun ini']].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (preset === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
          '<div class="rentang-tgl"><input class="inp" type="date" data-tgl="dari" value="' + e(d.dari) + '" aria-label="Dari tanggal" style="width:auto"><span class="redup">–</span><input class="inp" type="date" data-tgl="sampai" value="' + e(d.sampai) + '" aria-label="Sampai tanggal" style="width:auto"></div>' +
          X.pilihan('sumber', [['semua', 'Kas + Bank'], ['kas', 'Kas tunai'], ['bank', 'Bank']], d.sumber, 'Sumber') + '</div>' +
          (d.baris.length ? '<div class="tabel-wadah" style="max-height:70vh"><table class="tabel tabel-lebar responsif"><thead><tr><th>Tanggal</th><th>No. Bukti</th><th style="min-width:240px">Uraian</th><th>Sumber</th><th class="uang">Masuk</th><th class="uang">Keluar</th><th class="uang">Saldo</th></tr></thead><tbody>' +
            d.baris.map(function (r) {
              var batal = r.status !== 'posted';
              return '<tr class="klik ' + (batal ? 'redup-baris' : '') + '" data-id="' + e(r.bukti_id) + '"><td data-l="Tanggal">' + X.tgl(r.tanggal) + '</td><td data-l="No. Bukti"><span class="angka ' + (batal ? 'coret' : '') + '">' + e(r.no_bukti) + '</span>' + (r.kelompok === 'koreksi' ? ' <span class="badge peringatan">Koreksi</span>' : '') + '</td>' +
                '<td class="utama-m" data-l="Uraian"><b class="kecil" style="display:block;font-weight:600">' + e(r.uraian) + '</b>' + (r.pihak ? '<small class="redup">' + e(r.pihak) + '</small>' : '') + '</td><td data-l="Sumber">' + X.sumber(r.sumber) + '</td>' +
                '<td data-l="Masuk" class="uang">' + (r.masuk ? '<span class="nilai-masuk">' + e(F.rupiah(r.masuk)) + '</span>' : '') + '</td><td data-l="Keluar" class="uang">' + (r.keluar ? '<span class="nilai-keluar">' + e(F.rupiah(r.keluar)) + '</span>' : '') + '</td><td data-l="Saldo" class="uang">' + X.rp(r.saldo) + '</td></tr>';
            }).join('') + '</tbody><tfoot><tr><td colspan="4">Saldo awal ' + e(F.rupiah(d.saldo_awal)) + '</td><td class="uang nilai-masuk">' + e(F.rupiah(d.total_masuk)) + '</td><td class="uang nilai-keluar">' + e(F.rupiah(d.total_keluar)) + '</td><td class="uang">' + X.rp(d.saldo_akhir) + '</td></tr></tfoot></table></div>'
            : UI.kosong('Tidak ada transaksi', 'Belum ada kas masuk/keluar pada rentang tanggal ini.', '', 'wallet')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(d.total) + ' baris · terbaru di atas, saldo dihitung berurutan waktu</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.on('click', '[data-preset] button', function (b) { X.saring(ctx, rentangPreset(b.dataset.v)); });
        ctx.on('change', '[data-tgl]', function (i) { var o = {}; o[i.dataset.tgl] = i.value; X.saring(ctx, o); });
        ctx.on('click', 'tr[data-id]', function (tr) { detailBukti(tr.dataset.id); });
        ctx.aksi({
          f: function (b) { formKas(b.dataset.f); },
          ekspor: function (b) {
            var sub = 'Periode ' + F.tanggal(d.dari, 'panjang') + ' – ' + F.tanggal(d.sampai, 'panjang') + ' · ' + ({ semua: 'Kas + Bank', kas: 'Kas tunai', bank: 'Bank' }[d.sumber] || d.sumber);
            var kol = [{ l: 'Tanggal', lebar: 12 }, { l: 'No. Bukti', lebar: 12 }, { l: 'Uraian', lebar: 40 }, { l: 'Sumber', lebar: 9 }, { l: 'Masuk', uang: 1 }, { l: 'Keluar', uang: 1 }, { l: 'Saldo', uang: 1 }];
            var semua = function () { return Q('kas.harian', Object.assign({}, p, { semua: true }), { paksa: true }); };
            var bentuk = function (s) { return { baris: [[F.tanggal(s.dari), '', 'Saldo awal', '', '', '', s.saldo_awal]].concat(s.baris.slice().reverse().map(function (r) { return [F.tanggal(r.tanggal), r.no_bukti, r.uraian + (r.status !== 'posted' ? ' [' + r.status + ']' : ''), r.sumber === 'bank' ? 'Bank' : 'Kas', r.masuk || '', r.keluar || '', r.saldo]; })), total: ['', '', 'Jumlah', '', s.total_masuk, s.total_keluar, s.saldo_akhir] }; };
            Ekspor.menu(b, {
              excel: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.excel('Buku Kas Harian ' + s.dari + ' sd ' + s.sampai, [{ nama: 'Buku Kas Harian', judul: ['Buku Catatan Harian (Kas & Bank)', sub], kolom: kol, baris: t.baris, total: t.total }]); }); },
              pdf: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: 'BUKU CATATAN HARIAN', sub: sub, kolom: kol, baris: t.baris, total: t.total }); }); }
            });
          }
        });
      });
    }
  });

  /* ---------- halaman Jurnal Umum ---------- */
  R.daftar('jurnal', {
    judul: 'Jurnal Umum', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return [['jurnal.list', { q: q.q || '', bulan: q.bulan || '', jenis: q.jenis || '', kelompok: q.kelompok || '', status: q.status || '', belumLengkap: q.belum === '1', hal: Number(q.hal) || 1 }]]; },
    render: function (ctx) {
      var q = ctx.q, p = { q: q.q || '', bulan: q.bulan || '', jenis: q.jenis || '', kelompok: q.kelompok || '', status: q.status || '', belumLengkap: q.belum === '1', hal: Number(q.hal) || 1 };
      if (q.baru === '1') { history.replaceState(null, '', '#/jurnal' + X.qs(Object.assign({}, q, { baru: '' }))); ctx.nanti(function () { formJurnal(); }); }
      if (q.id) { var idB = q.id; history.replaceState(null, '', '#/jurnal' + X.qs(Object.assign({}, q, { id: '' }))); ctx.nanti(function () { detailBukti(idB); }); }
      return Q('jurnal.list', p).then(function (d) {
        if (ctx.basi()) return;
        var rk = d.rekap;
        ctx.el.innerHTML = X.kepala('Jurnal Umum', 'Semua bukti BKM, BKK, dan BM — satu sumber untuk buku besar dan laporan.', Ekspor.tombol() + '<a class="btn" href="#/buku-besar">' + ik('book-open', 'kecil') + 'Buku Besar</a><button class="btn primer" data-a="baru" data-kunci="n">' + ik('plus', 'kecil') + 'Buat Jurnal</button>') +
          '<div class="banner ' + (rk.seimbang ? 'sukses' : 'bahaya') + ' masuk-2" style="margin-bottom:var(--celah)">' + ik(rk.seimbang ? 'scale' : 'triangle-alert') + '<div class="tumbuh"><b>' + (rk.seimbang ? 'Seimbang' : 'Tidak seimbang') + '</b> — Total Debit ' + X.rp(rk.debit) + ' ' + (rk.seimbang ? '=' : '≠') + ' Total Kredit ' + X.rp(rk.kredit) + (rk.tidakSeimbang ? ' · ' + e(rk.tidakSeimbang) + ' bukti bermasalah' : '') + '</div></div>' +
          '<div class="kartu masuk-3"><div class="saring">' + X.cari('Cari nomor bukti, uraian, atau pihak…', p.q) + X.pilihan('bulan', X.bulanOpsi(14), p.bulan, 'Bulan') +
          X.pilihan('jenis', [['', 'Semua jenis'], ['BKM', 'BKM'], ['BKK', 'BKK'], ['BM', 'BM']], p.jenis, 'Jenis') +
          X.pilihan('kelompok', [['', 'Semua kelompok'], ['umum', 'Umum'], ['penyesuaian', 'Penyesuaian'], ['penutup', 'Penutup'], ['koreksi', 'Koreksi'], ['saldo_awal', 'Saldo awal']], p.kelompok, 'Kelompok') +
          X.pilihan('status', [['', 'Semua status'], ['posted', 'Terposting'], ['nonaktif', 'Nonaktif'], ['dihapus', 'Dihapus']], p.status, 'Status') +
          X.pilihan('belum', [['', 'Semua persetujuan'], ['1', 'Belum lengkap']], q.belum || '', 'Persetujuan') + '</div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>No. Bukti</th><th style="min-width:240px">Uraian</th><th>Kelompok</th><th class="uang">Debit</th><th class="uang">Kredit</th><th>Status</th></tr></thead><tbody>' +
            d.baris.map(function (b) {
              var batal = b.status !== 'posted';
              return '<tr class="klik ' + (batal ? 'redup-baris' : '') + '" data-id="' + e(b.id) + '"><td data-l="Tanggal">' + X.tgl(b.tanggal) + '</td><td data-l="No. Bukti"><span class="badge gelap">' + e(b.jenis) + '</span> <span class="angka ' + (batal ? 'coret' : '') + '">' + e(b.no_bukti) + '</span></td>' +
                '<td class="utama-m" data-l="Uraian"><b class="kecil" style="display:block;font-weight:600">' + e(b.uraian) + '</b>' + (b.pihak ? '<small class="redup">' + e(b.pihak) + '</small>' : '') + '</td>' +
                '<td data-l="Kelompok">' + e(KELOMPOK[b.kelompok] || b.kelompok) + '</td><td data-l="Debit" class="uang">' + X.rp(b.debit) + '</td><td data-l="Kredit" class="uang">' + X.rp(b.kredit) + '</td>' +
                '<td data-l="Status">' + X.status(b.status === 'posted' ? 'posted' : b.status) + (b.persetujuan_lengkap ? '' : ' <span class="badge peringatan" title="Persetujuan belum lengkap">' + ik('clipboard-list') + '</span>') + '</td></tr>';
            }).join('') + '</tbody></table></div>' : UI.kosong('Belum ada bukti', 'Bukti dari simpanan dan kas akan tampil otomatis di sini.', '', 'book-open')) +
          '<div class="kaki-tabel"><span class="kecil redup">' + e(F.ribuan(d.total)) + ' bukti</span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.on('click', 'tr[data-id]', function (tr) { detailBukti(tr.dataset.id); });
        ctx.aksi({
          baru: function () { formJurnal(); },
          ekspor: function (b) {
            var sub = (p.bulan ? 'Bulan ' + F.periodeLabel(p.bulan) : 'Semua bulan') + (p.jenis ? ' · ' + p.jenis : '') + (p.kelompok ? ' · ' + (KELOMPOK[p.kelompok] || p.kelompok) : '') + (p.q ? ' · cari "' + p.q + '"' : '');
            var kol = [{ l: 'Tanggal', lebar: 12 }, { l: 'No. Bukti', lebar: 12 }, { l: 'Jenis', lebar: 7 }, { l: 'Uraian', lebar: 42 }, { l: 'Kelompok', lebar: 12 }, { l: 'Status', lebar: 11 }, { l: 'Debit', uang: 1 }, { l: 'Kredit', uang: 1 }];
            var semua = function () { return Q('jurnal.list', Object.assign({}, p, { semua: true, hal: 1 }), { paksa: true }); };
            var bentuk = function (s) { return { baris: s.baris.slice().reverse().map(function (x) { return [F.tanggal(x.tanggal), x.no_bukti, x.jenis, x.uraian, KELOMPOK[x.kelompok] || x.kelompok, x.status === 'posted' ? 'Terposting' : x.status, x.debit, x.kredit]; }), total: ['', '', '', 'Jumlah', '', '', s.rekap.debit, s.rekap.kredit] }; };
            Ekspor.menu(b, {
              excel: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.excel('Jurnal Umum ' + X.hariIni(), [{ nama: 'Jurnal Umum', judul: ['Rekap Bukti Jurnal', sub], kolom: kol, baris: t.baris, total: t.total }]); }); },
              pdf: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: 'REKAP BUKTI JURNAL', sub: sub, kolom: kol, baris: t.baris, total: t.total }); }); }
            });
          }
        });
      });
    }
  });

  /* ---------- Saldo Awal (K6, FR-2.1–2.4) ---------- */
  R.daftar('saldo-awal', {
    judul: 'Saldo Awal', kerangka: 'tabel', peran: ['bendahara'],
    muat: function () { return [['saldoAwal.data', {}]]; },
    render: function (ctx) {
      var tab = ctx.q.tab === 'anggota' ? 'anggota' : 'akun';
      return Q('saldoAwal.data', {}).then(function (d) {
        if (ctx.basi()) return;
        var rek = d.rekonsiliasi.map(function (c) { var ok = c.selisih === 0; return '<span class="chip-pill" style="' + (ok ? '' : 'border-color:var(--danger);color:var(--danger)') + '">' + ik(ok ? 'circle-check' : 'triangle-alert', 'kecil') + e(c.nama) + ': ' + (ok ? 'cocok' : 'selisih ' + e(F.rupiah(c.selisih))) + '</span>'; }).join('');
        var kepala = X.kepala('Saldo Awal', 'Neraca pembuka per tanggal mulai pembukuan dan saldo simpanan tiap anggota.', '', '<a href="#/pengaturan">Pengaturan</a>' + ik('chevron-right', 'kecil') + '<span>Saldo Awal</span>') +
          '<div class="kartu pad masuk-2" style="margin-bottom:var(--celah)"><div class="baris bungkus" style="gap:14px"><div class="fld" data-k="tanggal_mulai" style="max-width:220px"><label>Tanggal mulai pembukuan</label><input class="inp" type="date" name="tanggal_mulai" value="' + e(d.tanggal_mulai || '') + '"' + (d.ada_transaksi ? ' disabled' : '') + '><span class="galat"></span></div>' +
          '<div style="flex:1 1 260px;min-width:0"><div class="label-grup" style="margin-bottom:8px">Rekonsiliasi buku pembantu</div><div class="baris bungkus" style="gap:8px">' + rek + '</div></div></div>' +
          (d.ada_transaksi ? '<p class="mini redup" style="margin-top:10px">' + ik('lock', 'kecil') + ' Tanggal mulai terkunci karena sudah ada transaksi. ' + (d.mode === 'nonaktif' ? 'Perubahan saldo awal dibukukan sebagai jurnal koreksi saldo awal.' : '') + '</p>' : '') + '</div>' +
          '<div class="tab-garis"><a href="#/saldo-awal" class="' + (tab === 'akun' ? 'aktif' : '') + '">Neraca pembuka (akun)</a><a href="#/saldo-awal?tab=anggota" class="' + (tab === 'anggota' ? 'aktif' : '') + '">Saldo per anggota</a></div>';
        if (tab === 'akun') {
          ctx.el.innerHTML = kepala + '<div class="kartu masuk-3"><div class="tabel-wadah" style="max-height:66vh"><table class="tabel tabel-lebar"><thead><tr><th style="min-width:240px">Akun</th><th>Kategori</th><th class="uang" style="min-width:170px">Debit</th><th class="uang" style="min-width:170px">Kredit</th></tr></thead><tbody>' +
            d.baris.map(function (a) { return '<tr data-kode="' + e(a.kode) + '"><td><b class="angka">' + e(a.kode) + '</b> ' + e(a.nama) + (PEMBANTU[a.kode] ? ' <span class="badge utama" title="Harus cocok dengan total saldo anggota">pembantu</span>' : '') + '</td><td class="kecil redup">' + e(SIM.KATEGORI_AKUN[a.kategori]) + '</td>' +
              '<td><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="d" inputmode="numeric" value="' + (a.debit ? F.ribuan(a.debit) : '') + '" placeholder="0"></div></td><td><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="k" inputmode="numeric" value="' + (a.kredit ? F.ribuan(a.kredit) : '') + '" placeholder="0"></div></td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="2" data-imbang></td><td class="uang" data-td></td><td class="uang" data-tk></td></tr></tfoot></table></div>' +
            '<div class="ringkas-lekat"><div class="tumbuh mini redup">Isi saldo normal: aset di Debit; liabilitas & ekuitas di Kredit.</div><button class="btn primer" data-a="simpanAkun">' + ik('check') + 'Simpan neraca pembuka</button></div></div>';
          var tb = ctx.el.querySelector('tbody');
          var hitung = function () { var td = 0, tk = 0; MR.qsa('tr', tb).forEach(function (tr) { td += F.bulat(tr.querySelector('[data-k=d]').value); tk += F.bulat(tr.querySelector('[data-k=k]').value); }); ctx.el.querySelector('[data-td]').textContent = F.rupiah(td); ctx.el.querySelector('[data-tk]').textContent = F.rupiah(tk); ctx.el.querySelector('[data-imbang]').innerHTML = td === tk ? '<span class="badge sukses">' + ik('circle-check') + 'Seimbang</span>' : '<span class="badge bahaya">Selisih ' + e(F.rupiah(Math.abs(td - tk))) + '</span>'; return td === tk; };
          tb.addEventListener('input', hitung); hitung();
          ctx.aksi({
            simpanAkun: function (btn) {
              if (!hitung()) return UI.toast('Neraca pembuka belum seimbang.', 'warn');
              var tgl = ctx.el.querySelector('[name=tanggal_mulai]').value; if (!tgl) return UI.tandaiGalat(ctx.el, { tanggal_mulai: 'Isi tanggal mulai.' });
              var baris = MR.qsa('tr', tb).map(function (tr) { return { kode: tr.dataset.kode, debit: F.bulat(tr.querySelector('[data-k=d]').value), kredit: F.bulat(tr.querySelector('[data-k=k]').value) }; });
              var kirim = function (al) { UI.kerja(btn, function () { return T('saldoAwal.simpanAkun', { tanggal_mulai: tgl, baris: baris, alasan: al || '' }); }).then(function (r) { UI.toast(r.pesan || 'Saldo awal tersimpan (' + r.no_bukti + ').', 'ok'); R.muatUlang(); }).catch(function () { }); };
              if (d.ada_transaksi && d.mode === 'nonaktif') UI.konfirmasi({ judul: 'Simpan perubahan saldo awal?', pesan: 'Selisih terhadap neraca pembuka lama dibukukan sebagai Bukti Memorial koreksi saldo awal.', alasan: 'Alasan perubahan', ok: 'Simpan' }).then(function (al) { if (al) kirim(al); });
              else kirim('');
            }
          });
        } else {
          var Wn = (Sesi.boot.setelan.simpanan || {}).wajib || 0;
          ctx.el.innerHTML = kepala + '<div class="kartu masuk-3"><div class="saring"><div class="grup-inp">' + ik('search') + '<input class="inp" type="search" data-cari-lokal placeholder="Saring nama atau nomor…"></div><span class="mini redup">Wajib s.d. dihitung otomatis dari nominal bila dikosongkan.</span></div>' +
            '<div class="tabel-wadah" style="max-height:66vh"><table class="tabel tabel-lebar grid-massal"><thead><tr><th style="min-width:210px">Anggota</th><th>Pokok</th><th>Wajib</th><th>Wajib lunas s.d.</th><th>Sukarela</th></tr></thead><tbody>' +
            d.anggota.map(function (a) { return '<tr data-id="' + e(a.anggota_id) + '"><td><b class="potong" style="display:block;max-width:200px">' + e(a.nama) + '</b><small class="angka redup">' + e(a.no_anggota) + ' · masuk ' + e(F.tanggal(a.tanggal_masuk)) + '</small></td>' +
              ['pokok', 'wajib'].map(function (k) { return '<td><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="' + k + '" inputmode="numeric" value="' + (a[k] ? F.ribuan(a[k]) : '') + '" placeholder="0"></div></td>'; }).join('') +
              '<td><input class="inp" type="month" data-k="wajib_sampai" value="' + e(a.wajib_sampai || '') + '" style="min-width:150px"></td><td><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="sukarela" inputmode="numeric" value="' + (a.sukarela ? F.ribuan(a.sukarela) : '') + '" placeholder="0"></div></td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td>Total</td><td class="uang" data-t="pokok"></td><td class="uang" data-t="wajib"></td><td></td><td class="uang" data-t="sukarela"></td></tr></tfoot></table></div>' +
            '<div class="ringkas-lekat"><div class="tumbuh mini redup">Nominal wajib saat ini ' + e(F.rupiah(Wn)) + '/bulan. Total per jenis harus sama dengan saldo akun pembantu.</div><button class="btn primer" data-a="simpanAnggota">' + ik('check') + 'Simpan saldo anggota</button></div></div>';
          var tb2 = ctx.el.querySelector('tbody'), ubah = {};
          var hitung2 = function () { var t = { pokok: 0, wajib: 0, sukarela: 0 }; MR.qsa('tr', tb2).forEach(function (tr) { ['pokok', 'wajib', 'sukarela'].forEach(function (k) { t[k] += F.bulat(tr.querySelector('[data-k=' + k + ']').value); }); }); ['pokok', 'wajib', 'sukarela'].forEach(function (k) { ctx.el.querySelector('[data-t=' + k + ']').textContent = F.rupiah(t[k]); }); };
          tb2.addEventListener('input', function (ev) { var tr = ev.target.closest('tr'); if (tr) ubah[tr.dataset.id] = 1; hitung2(); }); hitung2();
          ctx.el.querySelector('[data-cari-lokal]').addEventListener('input', function () { var k = this.value.trim().toLowerCase(); MR.qsa('tr', tb2).forEach(function (tr) { tr.style.display = !k || tr.textContent.toLowerCase().indexOf(k) >= 0 ? '' : 'none'; }); });
          ctx.aksi({
            simpanAnggota: function (btn) {
              var ids = Object.keys(ubah); if (!ids.length) return UI.toast('Belum ada perubahan.');
              var baris = ids.map(function (id) { var tr = tb2.querySelector('tr[data-id="' + id + '"]'); return { anggota_id: id, pokok: F.bulat(tr.querySelector('[data-k=pokok]').value), wajib: F.bulat(tr.querySelector('[data-k=wajib]').value), wajib_sampai: tr.querySelector('[data-k=wajib_sampai]').value, sukarela: F.bulat(tr.querySelector('[data-k=sukarela]').value) }; });
              UI.kerja(btn, function () { return T('saldoAwal.simpanAnggota', { baris: baris }); }).then(function (r) { UI.toast(r.diperbarui + ' anggota diperbarui.', 'ok'); R.muatUlang(); }).catch(function () { });
            }
          });
        }
      });
    }
  });
})(window, document);
