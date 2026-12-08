/* =====================================================================
 * SIM KDKMP — logika-jurnal.js  (PRD 4.4, 4.5, 5.5, 5.7, FR-2.x)
 * Mesin jurnal: satu-satunya sumber kebenaran. Setiap posting menulis Bukti +
 * JurnalBaris, lalu ringkasan SaldoAkun untuk (akun, periode) yang tersentuh
 * DIHITUNG ULANG dari jurnal (bukan ditambah), sehingga ringkasan tidak bisa
 * bergeser. Mode koreksi K5: "nonaktif" (jurnal pembalik + koreksi, angka lama
 * tetap tampil) atau "crud" (ubah/hapus, saldo dibangun ulang).
 * ===================================================================== */
var SIM = SIM || {};

(SIM._m = SIM._m || []).push([50, function (S) {
  'use strict';
  var F = S.F, galat = S.galat;

  /* ---------- akun (COA) ---------- */
  var Akun = S.Akun = {
    peta: function (ctx) {
      if (ctx._coa) return ctx._coa;
      var m = {}; ctx.db.all('COA').forEach(function (a) { m[String(a.kode)] = a; }); ctx._coa = m; return m;
    },
    get: function (ctx, kode) { return Akun.peta(ctx)[String(kode)]; },
    nama: function (ctx, kode) { var a = Akun.get(ctx, kode); return a ? a.nama : 'Akun ' + kode; },
    isKas: function (ctx, kode) { var a = Akun.get(ctx, kode); return !!(a && (a.tipe_kas === 'kas' || a.tipe_kas === 'bank')); },
    kasDari: function (sumber) { return sumber === 'bank' ? S.AKUN.BANK : S.AKUN.KAS; },
    /* saldo bertanda normal: akun normal-Debit = D − K, normal-Kredit = K − D */
<<<<<<< HEAD
    tanda: function (ctx, kode, d, k) { var a = Akun.get(ctx, kode); return a && a.saldo_normal === 'K' ? k - d : d - k; },
    /* akun usulan (mis. 4130, 2130) dibuat/diaktifkan saat fiturnya dipakai, bukan sejak awal */
    pastikan: function (ctx, kode) {
      var a = Akun.get(ctx, kode), u = S.AKUN_USULAN[kode];
      if (a) { if (Number(a.aktif) !== 1 && u) { ctx.db.update('COA', kode, S.cap(ctx, { aktif: 1 })); ctx._coa = null; } return kode; }
      S.wajib(u, 'Akun ' + kode + ' belum ada di COA.');
      var f = u[3], r = { kode: kode, nama: u[0], kategori: u[1], saldo_normal: u[2], tipe_kas: '', kelompok_arus_kas: f.kelompok_arus_kas || '', pembantu: '', aktif: 1 };
      ['lancar', 'likuid', 'produktif', 'sensitif_jasa', 'objek_peredaran', 'boleh_dikurangkan', 'usulan'].forEach(function (k) { r[k] = f[k] ? 1 : 0; });
      ctx.db.insert('COA', [S.cap(ctx, r, true)]); ctx._coa = null;
      S.audit(ctx, 'tambah', 'COA', kode, { nama: u[0], otomatis: true });
      return kode;
    }
=======
    tanda: function (ctx, kode, d, k) { var a = Akun.get(ctx, kode); return a && a.saldo_normal === 'K' ? k - d : d - k; }
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  };

  /* ---------- ringkasan saldo ---------- */
  var J = S.Jurnal = {
    saatBatal: [],                                             // kait modul (aset, hibah) saat bukti dinonaktifkan/dihapus
<<<<<<< HEAD
    saatPosting: [],                                           // kait modul (stok barang) setelah baris jurnal berubah
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    barisAktif: function (ctx) {
      if (ctx._jb) return ctx._jb;
      ctx._jb = ctx.db.all('JurnalBaris').filter(function (b) { return Number(b.aktif) === 1; }); return ctx._jb;
    },
    perBukti: function (ctx) {
      if (ctx._jbb) return ctx._jbb;
      var m = {}; ctx.db.all('JurnalBaris').forEach(function (b) { (m[b.bukti_id] = m[b.bukti_id] || []).push(b); });
      Object.keys(m).forEach(function (k) { m[k].sort(function (a, b) { return a.urut - b.urut; }); });
      ctx._jbb = m; return m;
    },
    lupakanMemo: function (ctx) { ctx._jb = null; ctx._jbb = null; ctx._sa = null; },
    /* hitung ulang SaldoAkun untuk kunci 'kode|periode' yang tersentuh (atau semua bila kunci = null) */
    hitungUlang: function (ctx, kunci) {
      J.lupakanMemo(ctx);
      var jumlah = {}, semua = !kunci, set = {};
      if (kunci) kunci.forEach(function (k) { set[k] = 1; jumlah[k] = { d: 0, k: 0 }; });
      J.barisAktif(ctx).forEach(function (b) {
        var key = b.kode_akun + '|' + F.periode(b.tanggal);
        if (!semua && !set[key]) return;
        var j = jumlah[key] || (jumlah[key] = { d: 0, k: 0 }); j.d += Number(b.debit) || 0; j.k += Number(b.kredit) || 0;
      });
      var ada = {}; ctx.db.all('SaldoAkun').forEach(function (r) { ada[r.id] = r; });
      if (semua) Object.keys(ada).forEach(function (id) { if (!jumlah[id]) jumlah[id] = { d: 0, k: 0 }; });
      var baru = [];
      Object.keys(jumlah).forEach(function (key) {
        var j = jumlah[key], r = ada[key];
        if (r) { if (Number(r.debit) !== j.d || Number(r.kredit) !== j.k) ctx.db.update('SaldoAkun', key, { debit: j.d, kredit: j.k }); }
        else if (j.d || j.k) { var p = key.split('|'); baru.push({ id: key, kode_akun: p[0], periode: p[1], debit: j.d, kredit: j.k }); }
      });
      if (baru.length) ctx.db.insert('SaldoAkun', baru);
      ctx._sa = null;
    },
    /* saldo semua akun s.d. periode (inklusif). Membaca ringkasan, bukan memindai jurnal (PRD 6). */
    saldo: function (ctx, sampaiPeriode, dariPeriode) {
      var hasil = {};
      ctx.db.all('SaldoAkun').forEach(function (r) {
        if (sampaiPeriode && r.periode > sampaiPeriode) return;
        if (dariPeriode && r.periode < dariPeriode) return;
        var h = hasil[r.kode_akun] || (hasil[r.kode_akun] = { d: 0, k: 0 }); h.d += Number(r.debit) || 0; h.k += Number(r.kredit) || 0;
      });
      var out = {}; Object.keys(hasil).forEach(function (kode) { out[kode] = Akun.tanda(ctx, kode, hasil[kode].d, hasil[kode].k); });
      return out;
    },
    saldoKasSampaiTanggal: function (ctx, kode, sebelumTanggal) {   // saldo akun kas sebelum tanggal tertentu (eksklusif)
      var per = F.periode(sebelumTanggal), s = 0;
      ctx.db.all('SaldoAkun').forEach(function (r) { if (r.kode_akun === kode && r.periode < per) s += (Number(r.debit) || 0) - (Number(r.kredit) || 0); });
      J.barisAktif(ctx).forEach(function (b) { if (b.kode_akun === kode && F.periode(b.tanggal) === per && b.tanggal < sebelumTanggal) s += (Number(b.debit) || 0) - (Number(b.kredit) || 0); });
      return s;
    },

    /* ---------- validasi & posting (PRD 4.4) ---------- */
    rapikanBaris: function (ctx, baris) {
      var hasil = [], sD = 0, sK = 0;
      (baris || []).forEach(function (b, i) {
        var d = F.bulat(b.debit), k = F.bulat(b.kredit), kode = String(b.kode_akun || b.kode || '').trim();
        if (!kode && !d && !k) return;
        var a = Akun.get(ctx, kode);
        if (!a) throw galat('VALIDATION', 'Baris ' + (i + 1) + ': akun ' + (kode || '(kosong)') + ' tidak ada di COA.');
        if (Number(a.aktif) !== 1) throw galat('VALIDATION', 'Baris ' + (i + 1) + ': akun ' + kode + ' nonaktif.');
        if (d < 0 || k < 0) throw galat('VALIDATION', 'Baris ' + (i + 1) + ': nominal tidak boleh negatif.');
        if ((d > 0) === (k > 0)) throw galat('VALIDATION', 'Baris ' + (i + 1) + ': isi salah satu, Debit atau Kredit.');
        var ref = F.rapikan(b.ref_pembantu, 60);
        if (ref && (a.pembantu === 'piutang' || a.pembantu === 'persediaan')) {
          var ent = a.pembantu === 'piutang' ? ctx.db.get('Anggota', ref) : ctx.db.get('BarangGerai', ref);
          if (!ent) throw galat('VALIDATION', 'Baris ' + (i + 1) + ': rincian ' + (a.pembantu === 'piutang' ? 'peminjam' : 'barang') + ' tidak ditemukan.');
        }
        sD += d; sK += k;
        hasil.push({ kode_akun: kode, debit: d, kredit: k, uraian: F.rapikan(b.uraian, 200), ref_pembantu: ref });
      });
      if (hasil.length < 2) throw galat('VALIDATION', 'Bukti minimal memuat dua baris jurnal.');
      if (sD !== sK) throw galat('VALIDATION', 'Debit (' + F.rupiah(sD) + ') dan Kredit (' + F.rupiah(sK) + ') belum seimbang. Selisih ' + F.rupiah(Math.abs(sD - sK)) + '.');
      if (!sD) throw galat('VALIDATION', 'Nominal jurnal masih nol.');
      return { baris: hasil, total: sD };
    },
    /* akun berbuku pembantu anggota (pokok/wajib/sukarela) hanya lewat menu Simpanan agar kartu anggota ikut tercatat */
    cekManual: function (ctx, baris) {
      (baris || []).forEach(function (b) {
        var a = Akun.get(ctx, String(b.kode_akun || b.kode || ''));
        if (a && ['pokok', 'wajib', 'sukarela'].indexOf(a.pembantu) >= 0 && (F.bulat(b.debit) || F.bulat(b.kredit)))
          throw galat('VALIDATION', 'Akun ' + a.kode + ' ' + a.nama + ' memiliki buku pembantu per anggota. Catat lewat menu Simpanan (setor, tarik, atau koreksi) agar kartu anggota ikut terbarui.');
      });
    },
    arahKas: function (ctx, baris) {
      var kD = 0, kK = 0, kas = 0, bank = 0, nonKas = 0;
      baris.forEach(function (b) {
        if (Akun.isKas(ctx, b.kode_akun)) { kD += b.debit; kK += b.kredit; if (Akun.get(ctx, b.kode_akun).tipe_kas === 'bank') bank++; else kas++; }
        else nonKas++;
      });
      var jenis = kD > 0 && kK === 0 ? 'BKM' : kK > 0 && kD === 0 ? 'BKK' : 'BM';
      var sumber = kas && !bank ? 'kas' : bank && !kas ? 'bank' : '';
      return { jenis: jenis, sumber: sumber, mutasi: !nonKas && kas && bank };
    },
    posting: function (ctx, s) {
      if (s.request_id) {                                         // idempoten: klik ganda / percobaan ulang
        var lama = ctx.db.all('Bukti').filter(function (b) { return b.request_id === s.request_id; })[0];
        if (lama) return lama;
      }
      S.Periode.cekTerbuka(ctx, s.tanggal);
      var r = J.rapikanBaris(ctx, s.baris), arah = J.arahKas(ctx, r.baris);
      var jenis = s.jenis || arah.jenis;
      if (jenis === 'BKM' && arah.jenis !== 'BKM') throw galat('VALIDATION', 'BKM harus berisi penerimaan Kas/Bank (debit Kas atau Bank).');
      if (jenis === 'BKK' && arah.jenis !== 'BKK') throw galat('VALIDATION', 'BKK harus berisi pengeluaran Kas/Bank (kredit Kas atau Bank).');
      var kelompok = s.kelompok || 'umum';
      var nomor = S.Nomor.ambil(ctx, kelompok === 'saldo_awal' ? 'SA' : jenis, s.tanggal);
      var b = S.cap(ctx, {
        id: S.id(ctx, 'B'), no_bukti: nomor, jenis: jenis, kelompok: kelompok, tanggal: s.tanggal, sumber_dana: arah.sumber || s.sumber_dana || '',
        uraian: F.rapikan(s.uraian, 240) || '(tanpa uraian)', pihak: F.rapikan(s.pihak, 120), total: r.total, ref_modul: s.ref_modul || '', ref_id: s.ref_id || '',
        persetujuan_lengkap: s.persetujuan_lengkap ? 1 : 0, status: 'posted', koreksi_dari: s.koreksi_dari || '', request_id: s.request_id || '', alasan: F.rapikan(s.alasan, 240)
      }, true);
      var baris = r.baris.map(function (x, i) { return { id: b.id + '-' + (i + 1), bukti_id: b.id, urut: i + 1, tanggal: s.tanggal, kode_akun: x.kode_akun, debit: x.debit, kredit: x.kredit, uraian: x.uraian || b.uraian, ref_pembantu: x.ref_pembantu, aktif: 1 }; });
      ctx.db.insert('Bukti', [b]); ctx.db.insert('JurnalBaris', baris);
      ctx.db.insert('Dokumen', [S.cap(ctx, { id: S.id(ctx, 'D'), no_dokumen: nomor, jenis: jenis.toLowerCase(), ref_modul: 'bukti', ref_id: b.id, anggota_id: s.anggota_id || '', tanggal: s.tanggal, nominal: r.total, kode_verifikasi: S.kodeVerifikasi(ctx), status: 'sah' }, true)]);
      J.hitungUlang(ctx, baris.map(function (x) { return x.kode_akun + '|' + F.periode(x.tanggal); }));
<<<<<<< HEAD
      J.saatPosting.forEach(function (fn) { fn(ctx, b, baris); });
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      if (!s.tanpaAudit) S.audit(ctx, 'posting', 'Bukti', b.id, { no: nomor, jenis: jenis, kelompok: kelompok, total: r.total, uraian: b.uraian });
      return b;
    },
    /* ganti baris bukti (mode CRUD & penyusunan ulang bukti modul). Baris lama dinonaktifkan, tidak dihapus fisik. */
    gantiBaris: function (ctx, bukti, barisBaru, patch) {
      J.lupakanMemo(ctx);
      var lama = (J.perBukti(ctx)[bukti.id] || []).filter(function (x) { return Number(x.aktif) === 1; });
      var kunci = {};
      lama.forEach(function (x) { ctx.db.update('JurnalBaris', x.id, { aktif: 0 }); kunci[x.kode_akun + '|' + F.periode(x.tanggal)] = 1; });
      var tgl = (patch && patch.tanggal) || bukti.tanggal, total = 0;
      var urut0 = (J.perBukti(ctx)[bukti.id] || []).length;
      if (barisBaru && barisBaru.length) {
        var rows = barisBaru.map(function (x, i) { total += x.debit; return { id: bukti.id + '-' + (urut0 + i + 1), bukti_id: bukti.id, urut: urut0 + i + 1, tanggal: tgl, kode_akun: x.kode_akun, debit: x.debit, kredit: x.kredit, uraian: x.uraian || (patch && patch.uraian) || bukti.uraian, ref_pembantu: x.ref_pembantu || '', aktif: 1 }; });
        ctx.db.insert('JurnalBaris', rows); rows.forEach(function (x) { kunci[x.kode_akun + '|' + F.periode(tgl)] = 1; });
      }
      ctx.db.update('Bukti', bukti.id, S.cap(ctx, Object.assign({ total: total }, patch || {})));
      J.hitungUlang(ctx, Object.keys(kunci));
<<<<<<< HEAD
      J.saatPosting.forEach(function (fn) { fn(ctx, bukti, lama.concat(barisBaru || [])); });
=======
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
    },
    /* nama entitas buku pembantu (peminjam / barang) untuk satu baris jurnal */
    namaPembantu: function (ctx, kode, ref) {
      if (!ref) return ''; var a = Akun.get(ctx, kode); if (!a) return '';
      if (a.pembantu === 'piutang') { var g = ctx.db.get('Anggota', ref); return g ? g.nama + ' (' + g.no_anggota + ')' : ''; }
      if (a.pembantu === 'persediaan') { var br = ctx.db.get('BarangGerai', ref); return br ? br.nama : ''; }
      return '';
    },
    statusDokumen: function (ctx, refModul, refId, status) {
      ctx.db.all('Dokumen').forEach(function (d) { if (d.ref_modul === refModul && d.ref_id === refId && d.status !== status) ctx.db.update('Dokumen', d.id, S.cap(ctx, { status: status })); });
    },
    /* Nonaktifkan (K5 mode nonaktif): jurnal pembalik otomatis, bukti asal ditandai nonaktif, dokumen "DIBATALKAN" */
    nonaktifkan: function (ctx, id, alasan) {
      var b = ctx.db.get('Bukti', id);
      S.wajib(b, 'Bukti tidak ditemukan.');
      S.wajib(b.status === 'posted', 'Bukti ' + b.no_bukti + ' sudah ' + b.status + '.');
      S.wajib(!(b.kelompok === 'koreksi' && b.koreksi_dari && /^Pembatalan /.test(b.uraian)), 'Jurnal pembalik tidak dapat dinonaktifkan.');
      S.wajib(F.rapikan(alasan).length >= 5, 'Tuliskan alasan pembatalan (minimal 5 huruf).', 'alasan');
      var baris = (J.perBukti(ctx)[id] || []).filter(function (x) { return Number(x.aktif) === 1; });
      var pembalik = J.posting(ctx, { jenis: 'BM', kelompok: 'koreksi', tanggal: b.tanggal, uraian: 'Pembatalan ' + b.no_bukti + ': ' + F.rapikan(alasan, 160), pihak: b.pihak,
        baris: baris.map(function (x) { return { kode_akun: x.kode_akun, debit: x.kredit, kredit: x.debit, uraian: 'Pembalik ' + b.no_bukti, ref_pembantu: x.ref_pembantu }; }),
        koreksi_dari: b.id, alasan: alasan, persetujuan_lengkap: b.persetujuan_lengkap, tanpaAudit: true });
      ctx.db.update('Bukti', b.id, S.cap(ctx, { status: 'nonaktif', alasan: F.rapikan(alasan, 240) }));
      J.statusDokumen(ctx, 'bukti', b.id, 'dibatalkan');
      var terdampak = S.Simpanan ? S.Simpanan.batalkanPerBukti(ctx, b.id, 'nonaktif') : [];
      J.saatBatal.forEach(function (fn) { fn(ctx, b, 'dibatalkan', alasan); });
      S.audit(ctx, 'nonaktifkan', 'Bukti', b.id, { no: b.no_bukti, pembalik: pembalik.no_bukti, alasan: alasan, anggota_terdampak: terdampak.length });
      return { bukti: b.no_bukti, pembalik: pembalik.no_bukti };
    },
    /* Hapus (K5 mode CRUD penuh): baris dinonaktifkan, saldo dibangun ulang, nomor tidak dipakai ulang (A-13) */
    hapus: function (ctx, id, alasan) {
      var b = ctx.db.get('Bukti', id);
      S.wajib(b && b.status === 'posted', 'Bukti tidak ditemukan atau sudah tidak aktif.');
      S.Periode.cekTerbuka(ctx, b.tanggal);
      S.wajib(F.rapikan(alasan).length >= 5, 'Tuliskan alasan penghapusan (minimal 5 huruf).', 'alasan');
      var sebelum = J.ringkasBukti(ctx, b);
      J.gantiBaris(ctx, b, [], { status: 'dihapus', alasan: F.rapikan(alasan, 240), total: b.total });
      J.statusDokumen(ctx, 'bukti', b.id, 'dibatalkan');
      if (S.Simpanan) S.Simpanan.batalkanPerBukti(ctx, b.id, 'dihapus');
      J.saatBatal.forEach(function (fn) { fn(ctx, b, 'dihapus', alasan); });
      S.audit(ctx, 'hapus', 'Bukti', b.id, { sebelum: sebelum, alasan: alasan });
      return { bukti: b.no_bukti };
    },
    ringkasBukti: function (ctx, b) {
      return { no: b.no_bukti, tanggal: b.tanggal, uraian: b.uraian, total: b.total, baris: (J.perBukti(ctx)[b.id] || []).filter(function (x) { return Number(x.aktif) === 1; }).map(function (x) { return [x.kode_akun, x.debit, x.kredit]; }) };
    },
    detail: function (ctx, b) {
      var baris = (J.perBukti(ctx)[b.id] || []).filter(function (x) { return Number(x.aktif) === 1 || b.status === 'dihapus'; });
      var asal = b.koreksi_dari ? ctx.db.get('Bukti', b.koreksi_dari) : null;
      var turunan = ctx.db.all('Bukti').filter(function (x) { return x.koreksi_dari === b.id; }).map(function (x) { return { id: x.id, no_bukti: x.no_bukti, uraian: x.uraian, status: x.status }; });
      var dok = ctx.db.all('Dokumen').filter(function (d) { return d.ref_modul === 'bukti' && d.ref_id === b.id; })[0];
      return Object.assign({}, b, {
        baris: baris.map(function (x) { return { kode_akun: x.kode_akun, nama_akun: Akun.nama(ctx, x.kode_akun), debit: Number(x.debit), kredit: Number(x.kredit), uraian: x.uraian, aktif: Number(x.aktif), ref_pembantu: x.ref_pembantu || '', nama_pembantu: J.namaPembantu(ctx, x.kode_akun, x.ref_pembantu) }; }),
        koreksi_dari_no: asal ? asal.no_bukti : '', turunan: turunan, kode_verifikasi: dok ? dok.kode_verifikasi : '', persetujuan_lengkap: Number(b.persetujuan_lengkap) === 1
      });
    }
  };

  /* ---------- aksi COA ---------- */
  S.daftar('coa.list', {
    roles: ['bendahara'], fn: function (ctx) {
      var s = J.saldo(ctx);
      return ctx.db.all('COA').map(function (a) { return Object.assign({}, a, { saldo: s[a.kode] || 0 }); }).sort(function (a, b) { return a.kode < b.kode ? -1 : 1; });
    }
  });
  S.daftar('coa.simpan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var kode = F.rapikan(p.kode, 10), ada = ctx.db.get('COA', kode);
      S.wajib(/^\d{3,6}$/.test(kode), 'Kode akun 3–6 angka.', 'kode'); S.wajib(F.rapikan(p.nama), 'Nama akun wajib diisi.', 'nama');
      S.wajib(S.KATEGORI_AKUN[p.kategori], 'Pilih kategori akun.', 'kategori');
      var row = { nama: F.rapikan(p.nama, 80), kategori: p.kategori, saldo_normal: p.saldo_normal === 'K' ? 'K' : 'D', tipe_kas: ['kas', 'bank'].indexOf(p.tipe_kas) >= 0 ? p.tipe_kas : '',
        kelompok_arus_kas: ['operasi', 'investasi', 'pendanaan', 'kas', ''].indexOf(p.kelompok_arus_kas || '') >= 0 ? (p.kelompok_arus_kas || '') : '', pembantu: F.rapikan(p.pembantu, 20), aktif: p.aktif === false || p.aktif === 0 ? 0 : 1 };
      ['lancar', 'likuid', 'produktif', 'sensitif_jasa', 'objek_peredaran', 'boleh_dikurangkan', 'usulan'].forEach(function (k) { row[k] = p[k] ? 1 : 0; });
      if (ada) { ctx.db.update('COA', kode, S.cap(ctx, row)); S.audit(ctx, 'ubah', 'COA', kode, { sebelum: ada, sesudah: row }); }
      else { row.kode = kode; ctx.db.insert('COA', [S.cap(ctx, row, true)]); S.audit(ctx, 'tambah', 'COA', kode, row); }
      ctx._coa = null; return { kode: kode };
    }
  });

  /* ---------- aksi jurnal ---------- */
  function cocokQ(b, q) { return !q || (b.no_bukti + ' ' + b.uraian + ' ' + b.pihak).toLowerCase().indexOf(q) >= 0; }
  S.daftar('jurnal.list', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var q = F.rapikan(p.q).toLowerCase(), bulan = p.bulan || '', hal = Math.max(1, Number(p.hal) || 1), per = p.semua ? 5000 : 25;
      var semua = ctx.db.all('Bukti').filter(function (b) {
        return (!p.jenis || b.jenis === p.jenis) && (!p.kelompok || b.kelompok === p.kelompok) && (!bulan || F.periode(b.tanggal) === bulan) && (!p.status || b.status === p.status) && (!p.belumLengkap || Number(b.persetujuan_lengkap) !== 1) && cocokQ(b, q);
      }).sort(function (a, b) { return a.tanggal === b.tanggal ? (a.dibuat_pada < b.dibuat_pada ? 1 : -1) : (a.tanggal < b.tanggal ? 1 : -1); });
      var tD = 0, tK = 0, tidakSeimbang = 0, pb = J.perBukti(ctx);
      var rekap = semua.map(function (b) {
        var d = 0, k = 0; (pb[b.id] || []).forEach(function (x) { if (Number(x.aktif) === 1) { d += Number(x.debit); k += Number(x.kredit); } });
        if (d !== k) tidakSeimbang++; tD += d; tK += k;
        return { id: b.id, no_bukti: b.no_bukti, jenis: b.jenis, kelompok: b.kelompok, tanggal: b.tanggal, uraian: b.uraian, pihak: b.pihak, total: Number(b.total), sumber_dana: b.sumber_dana, status: b.status, persetujuan_lengkap: Number(b.persetujuan_lengkap) === 1, ref_modul: b.ref_modul, debit: d, kredit: k };
      });
      return { baris: rekap.slice((hal - 1) * per, hal * per), total: rekap.length, hal: hal, per: per, rekap: { debit: tD, kredit: tK, seimbang: tD === tK && !tidakSeimbang, tidakSeimbang: tidakSeimbang } };
    }
  });
  S.daftar('jurnal.get', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var b = ctx.db.get('Bukti', p.id) || ctx.db.all('Bukti').filter(function (x) { return x.no_bukti === p.id; })[0];
      S.wajib(b, 'Bukti tidak ditemukan.');
      var d = J.detail(ctx, b);
      d.simpanan = ctx.db.all('Simpanan').filter(function (s) { return s.bukti_id === b.id; }).length;
      d.mode = S.setelan(ctx, 'mode').koreksi;
      return d;
    }
  });
  S.daftar('jurnal.posting', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var kel = ['umum', 'penyesuaian', 'koreksi'].indexOf(p.kelompok) >= 0 ? p.kelompok : 'umum';
      if (p.koreksi_dari) { var asal = ctx.db.get('Bukti', p.koreksi_dari); S.wajib(asal, 'Bukti asal koreksi tidak ditemukan.'); kel = 'koreksi'; S.wajib(F.rapikan(p.alasan).length >= 5, 'Tuliskan alasan koreksi.', 'alasan'); }
      J.cekManual(ctx, p.baris);
      var b = J.posting(ctx, { tanggal: p.tanggal, uraian: p.uraian, pihak: p.pihak, baris: p.baris, kelompok: kel, koreksi_dari: p.koreksi_dari || '', alasan: p.alasan, persetujuan_lengkap: !!p.persetujuan_lengkap, request_id: p.request_id, jenis: p.jenis || '' });
      return { id: b.id, no_bukti: b.no_bukti, jenis: b.jenis };
    }
  });
  S.daftar('jurnal.nonaktifkan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'nonaktif', 'Mode koreksi saat ini "CRUD penuh". Gunakan Hapus atau Ubah.');
      return J.nonaktifkan(ctx, p.id, p.alasan);
    }
  });
  S.daftar('jurnal.hapus', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'crud', 'Mode koreksi saat ini "Nonaktifkan + Koreksi". Bukti terposting tidak dapat dihapus.');
      return J.hapus(ctx, p.id, p.alasan);
    }
  });
  S.daftar('jurnal.ubah', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      S.wajib(S.setelan(ctx, 'mode').koreksi === 'crud', 'Mode koreksi saat ini "Nonaktifkan + Koreksi". Buat jurnal koreksi.');
      var b = ctx.db.get('Bukti', p.id);
      S.wajib(b && b.status === 'posted', 'Bukti tidak ditemukan atau sudah tidak aktif.');
      S.wajib(!b.ref_modul || b.ref_modul === 'kas', 'Bukti dari modul Simpanan diubah lewat transaksi simpanannya.');
      S.Periode.cekTerbuka(ctx, b.tanggal); S.Periode.cekTerbuka(ctx, p.tanggal || b.tanggal);
      if (b.kelompok !== 'saldo_awal') J.cekManual(ctx, p.baris);
      var r = J.rapikanBaris(ctx, p.baris), arah = J.arahKas(ctx, r.baris);
      S.wajib(b.kelompok === 'saldo_awal' || arah.jenis === b.jenis || b.jenis === 'BM', 'Perubahan mengubah jenis bukti (' + b.jenis + ' → ' + arah.jenis + '). Hapus lalu buat bukti baru.');
      var sebelum = J.ringkasBukti(ctx, b);
      J.gantiBaris(ctx, b, r.baris, { tanggal: p.tanggal || b.tanggal, uraian: F.rapikan(p.uraian, 240) || b.uraian, pihak: F.rapikan(p.pihak, 120), sumber_dana: arah.sumber, persetujuan_lengkap: p.persetujuan_lengkap ? 1 : 0 });
      var d = ctx.db.all('Dokumen').filter(function (x) { return x.ref_modul === 'bukti' && x.ref_id === b.id; })[0];
      if (d) ctx.db.update('Dokumen', d.id, S.cap(ctx, { nominal: r.total, tanggal: p.tanggal || b.tanggal }));
      S.audit(ctx, 'ubah', 'Bukti', b.id, { sebelum: sebelum, sesudah: J.ringkasBukti(ctx, ctx.db.get('Bukti', b.id)) });
      return { id: b.id, no_bukti: b.no_bukti };
    }
  });
  S.daftar('jurnal.persetujuan', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var b = ctx.db.get('Bukti', p.id); S.wajib(b, 'Bukti tidak ditemukan.');
      ctx.db.update('Bukti', b.id, S.cap(ctx, { persetujuan_lengkap: p.lengkap ? 1 : 0 }));
      S.audit(ctx, 'persetujuan', 'Bukti', b.id, { no: b.no_bukti, lengkap: !!p.lengkap });
      return { lengkap: !!p.lengkap };
    }
  });

  /* ---------- Kas & Bank: Buku Catatan Harian (FR-5.1) ---------- */
  S.daftar('kas.harian', {
    roles: ['bendahara'], fn: function (ctx, p) {
      var dari = F.isTanggal(p.dari) ? p.dari : ctx.hariIni.slice(0, 8) + '01', sampai = F.isTanggal(p.sampai) ? p.sampai : ctx.hariIni;
      var sumber = p.sumber || 'semua', kodes = sumber === 'kas' ? [S.AKUN.KAS] : sumber === 'bank' ? [S.AKUN.BANK] : [S.AKUN.KAS, S.AKUN.BANK];
      var awal = {}; kodes.forEach(function (k) { awal[k] = J.saldoKasSampaiTanggal(ctx, k, dari); });
      var bukti = {}; ctx.db.all('Bukti').forEach(function (b) { bukti[b.id] = b; });
      var per = {};                                              // gabungkan baris kas per bukti per akun
      J.barisAktif(ctx).forEach(function (x) {
        if (kodes.indexOf(x.kode_akun) < 0 || x.tanggal < dari || x.tanggal > sampai) return;
        var key = x.bukti_id + '|' + x.kode_akun, r = per[key] || (per[key] = { bukti_id: x.bukti_id, kode: x.kode_akun, masuk: 0, keluar: 0, tanggal: x.tanggal });
        r.masuk += Number(x.debit) || 0; r.keluar += Number(x.kredit) || 0;
      });
      var berjalan = Object.assign({}, awal), tM = 0, tK = 0;
      var baris = Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) {
        var A = bukti[a.bukti_id], B = bukti[b.bukti_id];
        return a.tanggal !== b.tanggal ? (a.tanggal < b.tanggal ? -1 : 1) : (A.dibuat_pada !== B.dibuat_pada ? (A.dibuat_pada < B.dibuat_pada ? -1 : 1) : (a.kode < b.kode ? -1 : 1));
      }).map(function (r) {
        var b = bukti[r.bukti_id]; berjalan[r.kode] += r.masuk - r.keluar; tM += r.masuk; tK += r.keluar;
        var total = 0; kodes.forEach(function (k) { total += berjalan[k]; });
        return { bukti_id: b.id, tanggal: r.tanggal, no_bukti: b.no_bukti, jenis: b.jenis, uraian: b.uraian, pihak: b.pihak, sumber: r.kode === S.AKUN.BANK ? 'bank' : 'kas', masuk: r.masuk, keluar: r.keluar, saldo_sumber: berjalan[r.kode], saldo: total, status: b.status, kelompok: b.kelompok };
      });
      var semua = J.saldo(ctx);
      var saldoAwal = 0; kodes.forEach(function (k) { saldoAwal += awal[k]; });
      var hal = Math.max(1, Number(p.hal) || 1), perHal = p.semua ? 5000 : 50, n = baris.length;
      var tampil = baris.slice().reverse().slice((hal - 1) * perHal, hal * perHal);  // terbaru di atas; saldo berjalan tetap dihitung kronologis
      return { dari: dari, sampai: sampai, sumber: sumber, baris: tampil, total: n, hal: hal, per: perHal, saldo_awal: saldoAwal, total_masuk: tM, total_keluar: tK, saldo_akhir: saldoAwal + tM - tK,
        saldo_kas: semua[S.AKUN.KAS] || 0, saldo_bank: semua[S.AKUN.BANK] || 0 };
    }
  });
  S.daftar('kas.transaksi', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var jml = F.bulat(p.jumlah), kas = Akun.kasDari(p.sumber_dana), lawan = String(p.akun_lawan || '');
      S.wajib(jml > 0, 'Jumlah harus lebih dari nol.', 'jumlah'); S.wajib(Akun.get(ctx, lawan), 'Pilih akun lawan.', 'akun_lawan');
      S.wajib(!Akun.isKas(ctx, lawan), 'Untuk memindahkan uang antara Kas dan Bank, pakai Mutasi Kas ↔ Bank.', 'akun_lawan');
      J.cekManual(ctx, [{ kode_akun: lawan, debit: jml }]);
      S.wajib(F.rapikan(p.uraian), 'Keterangan wajib diisi.', 'uraian');
      var masuk = p.arah === 'masuk';
      if (!masuk) { var s = J.saldo(ctx)[kas] || 0; if (jml > s) throw galat('VALIDATION', 'Saldo ' + (p.sumber_dana === 'bank' ? 'Bank' : 'Kas') + ' tidak cukup (' + F.rupiah(s) + ').', { jumlah: 'Melebihi saldo' }); }
      /* rincian buku pembantu (piutang per peminjam / persediaan per barang): baris akun lawan dipecah per rincian */
      var rinci = (p.rincian || []).map(function (r) { return { ref: F.rapikan(r.ref, 60), jumlah: F.bulat(r.jumlah) }; }).filter(function (r) { return r.ref && r.jumlah > 0; });
      var lawanBaris = [{ jumlah: jml, ref: '' }];
      if (rinci.length) {
        var tr = rinci.reduce(function (a, r) { return a + r.jumlah; }, 0);
        S.wajib(tr === jml, 'Jumlah rincian (' + F.rupiah(tr) + ') harus sama dengan jumlah transaksi (' + F.rupiah(jml) + ').', 'rincian');
        lawanBaris = rinci;
      }
      var bl = lawanBaris.map(function (r) { return masuk ? { kode_akun: lawan, kredit: r.jumlah, ref_pembantu: r.ref } : { kode_akun: lawan, debit: r.jumlah, ref_pembantu: r.ref }; });
      var b = J.posting(ctx, { tanggal: p.tanggal, uraian: p.uraian, pihak: p.pihak, ref_modul: 'kas', persetujuan_lengkap: !!p.persetujuan_lengkap, request_id: p.request_id,
        baris: masuk ? [{ kode_akun: kas, debit: jml }].concat(bl) : bl.concat([{ kode_akun: kas, kredit: jml }]) });
      return { id: b.id, no_bukti: b.no_bukti, jenis: b.jenis };
    }
  });
  S.daftar('kas.mutasi', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var jml = F.bulat(p.jumlah), keBank = p.arah !== 'tarik_bank', dari = keBank ? S.AKUN.KAS : S.AKUN.BANK, ke = keBank ? S.AKUN.BANK : S.AKUN.KAS;
      S.wajib(jml > 0, 'Jumlah harus lebih dari nol.', 'jumlah');
      var s = J.saldo(ctx)[dari] || 0; if (jml > s) throw galat('VALIDATION', 'Saldo ' + (keBank ? 'Kas' : 'Bank') + ' tidak cukup (' + F.rupiah(s) + ').', { jumlah: 'Melebihi saldo' });
      var b = J.posting(ctx, { jenis: 'BM', tanggal: p.tanggal, uraian: F.rapikan(p.uraian) || (keBank ? 'Setor tunai ke rekening bank' : 'Tarik tunai dari rekening bank'), pihak: 'Bendahara', ref_modul: 'kas', request_id: p.request_id, persetujuan_lengkap: !!p.persetujuan_lengkap,
        baris: [{ kode_akun: ke, debit: jml }, { kode_akun: dari, kredit: jml }] });
      return { id: b.id, no_bukti: b.no_bukti };
    }
  });

  /* ---------- Saldo Awal (K6, FR-2.1–2.4) ---------- */
  function buktiSA(ctx) { return ctx.db.all('Bukti').filter(function (b) { return b.kelompok === 'saldo_awal' && b.status === 'posted'; }); }
  function saldoAwalAkun(ctx) {
    var m = {}, pb = J.perBukti(ctx);
    buktiSA(ctx).forEach(function (b) { (pb[b.id] || []).forEach(function (x) { if (Number(x.aktif) !== 1) return; var r = m[x.kode_akun] || (m[x.kode_akun] = 0); m[x.kode_akun] = r + (Number(x.debit) || 0) - (Number(x.kredit) || 0); }); });
    return m;   // nilai positif = debit bersih, negatif = kredit bersih
  }
  S.daftar('saldoAwal.data', {
    roles: ['bendahara'], fn: function (ctx) {
      var tb = S.setelan(ctx, 'tahun_buku'), m = saldoAwalAkun(ctx), coa = ctx.db.all('COA').filter(function (a) { return Number(a.aktif) === 1; }).sort(function (a, b) { return a.kode < b.kode ? -1 : 1; });
      var baris = coa.map(function (a) { var v = m[a.kode] || 0; return { kode: a.kode, nama: a.nama, kategori: a.kategori, saldo_normal: a.saldo_normal, debit: v > 0 ? v : 0, kredit: v < 0 ? -v : 0 }; });
      var ang = ctx.db.all('Anggota').sort(function (a, b) { return a.no_anggota < b.no_anggota ? -1 : 1; });
      var sa = {}; ctx.db.all('Simpanan').forEach(function (s) { if (s.tipe !== 'saldo_awal' || s.status !== 'aktif') return; var r = sa[s.anggota_id] || (sa[s.anggota_id] = { pokok: 0, wajib: 0, sukarela: 0, wajib_sampai: '' }); r[s.jenis] += Number(s.jumlah); if (s.jenis === 'wajib' && s.periode_wajib) r.wajib_sampai = s.periode_wajib; });
      var tot = { pokok: 0, wajib: 0, sukarela: 0 };
      var anggota = ang.map(function (a) { var r = sa[a.id] || { pokok: 0, wajib: 0, sukarela: 0, wajib_sampai: '' }; tot.pokok += r.pokok; tot.wajib += r.wajib; tot.sukarela += r.sukarela; return { anggota_id: a.id, no_anggota: a.no_anggota, nama: a.nama, tanggal_masuk: a.tanggal_masuk, pokok: r.pokok, wajib: r.wajib, wajib_sampai: r.wajib_sampai, sukarela: r.sukarela }; });
      var cocok = [['3110', 'Simpanan Pokok', tot.pokok], ['3120', 'Simpanan Wajib', tot.wajib], ['2110', 'Simpanan Sukarela', tot.sukarela]].map(function (c) { var akun = -(m[c[0]] || 0); return { kode: c[0], nama: c[1], akun: akun, anggota: c[2], selisih: akun - c[2] }; });
      return { tanggal_mulai: tb.tanggal_mulai, awal: tb.awal, akhir: tb.akhir, baris: baris, anggota: anggota, rekonsiliasi: cocok, ada_transaksi: ctx.db.all('Bukti').some(function (b) { return b.kelompok !== 'saldo_awal'; }), mode: S.setelan(ctx, 'mode').koreksi };
    }
  });
  S.daftar('saldoAwal.simpanAkun', {
    roles: ['bendahara'], tulis: true, fn: function (ctx, p) {
      var tb = S.setelan(ctx, 'tahun_buku'), ada = buktiSA(ctx), tgl = p.tanggal_mulai || tb.tanggal_mulai;
      S.wajib(F.isTanggal(tgl), 'Isi tanggal mulai pembukuan.', 'tanggal_mulai');
      var adaTrx = ctx.db.all('Bukti').some(function (b) { return b.kelompok !== 'saldo_awal'; });
      if (tgl !== tb.tanggal_mulai) {
        S.wajib(!adaTrx, 'Tanggal mulai tidak dapat diubah karena sudah ada transaksi.', 'tanggal_mulai');
        S.simpanSetelan(ctx, 'tahun_buku', Object.assign({}, tb, { tanggal_mulai: tgl }));
        ada.forEach(function (b) { if (b.tanggal !== tgl) J.gantiBaris(ctx, b, J.perBukti(ctx)[b.id].filter(function (x) { return Number(x.aktif) === 1; }).map(function (x) { return { kode_akun: x.kode_akun, debit: Number(x.debit), kredit: Number(x.kredit), uraian: x.uraian }; }), { tanggal: tgl }); });
        S.audit(ctx, 'ubah_setelan', 'Pengaturan', 'tahun_buku', { tanggal_mulai: [tb.tanggal_mulai, tgl] });
      }
      var tahun = String(S.Periode.tahunBuku(ctx, tgl));
      if (!ctx.db.get('Periode', tahun)) { var rg = S.Periode.rentang(ctx, Number(tahun)); ctx.db.insert('Periode', [S.cap(ctx, { tahun_buku: tahun, mulai: rg.mulai, selesai: rg.selesai, status: 'terbuka' }, true)]); }
      var baru = (p.baris || []).map(function (b) { return { kode_akun: String(b.kode), debit: F.bulat(b.debit), kredit: F.bulat(b.kredit) }; }).filter(function (b) { return b.debit || b.kredit; });
      if (!baru.length && !ada.length) return { pesan: 'Tidak ada saldo awal yang disimpan.' };
      var lama = saldoAwalAkun(ctx), target = {};
      baru.forEach(function (b) { target[b.kode_akun] = (target[b.kode_akun] || 0) + b.debit - b.kredit; });
      var sD = 0, sK = 0; baru.forEach(function (b) { sD += b.debit; sK += b.kredit; });
      S.wajib(sD === sK, 'Neraca pembuka belum seimbang: Debit ' + F.rupiah(sD) + ', Kredit ' + F.rupiah(sK) + '.');
      var mode = S.setelan(ctx, 'mode').koreksi;
      if (!ada.length || mode === 'crud') {
        if (ada.length) { J.gantiBaris(ctx, ada[0], J.rapikanBaris(ctx, baru).baris, { tanggal: tgl }); ada.slice(1).forEach(function (b) { J.gantiBaris(ctx, b, [], { status: 'dihapus' }); }); S.audit(ctx, 'ubah', 'Bukti', ada[0].id, { saldo_awal: target }); return { no_bukti: ada[0].no_bukti }; }
        var b = J.posting(ctx, { jenis: 'BM', kelompok: 'saldo_awal', tanggal: tgl, uraian: 'Saldo awal pembukuan (neraca pembuka)', baris: baru, persetujuan_lengkap: true });
        return { no_bukti: b.no_bukti };
      }
      /* mode nonaktif: angka lama tetap; selisih dibukukan sebagai koreksi saldo awal */
      var selisih = [], semua = {}; Object.keys(lama).concat(Object.keys(target)).forEach(function (k) { semua[k] = 1; });
      Object.keys(semua).forEach(function (k) { var d = (target[k] || 0) - (lama[k] || 0); if (d) selisih.push({ kode_akun: k, debit: d > 0 ? d : 0, kredit: d < 0 ? -d : 0 }); });
      if (!selisih.length) return { pesan: 'Tidak ada perubahan saldo awal.' };
      var kb = J.posting(ctx, { jenis: 'BM', kelompok: 'saldo_awal', tanggal: tgl, uraian: 'Koreksi saldo awal', baris: selisih, koreksi_dari: ada[0].id, persetujuan_lengkap: true, alasan: F.rapikan(p.alasan) || 'Perubahan neraca pembuka' });
      return { no_bukti: kb.no_bukti };
    }
  });
<<<<<<< HEAD
  /* rapikan data turunan (saldo akun & anggota, stok/nilai barang, status pinjaman) — dipakai Bangun ulang saldo
     dan sekali setelah naik versi (data lama mendapat kolom baru yang terisi benar) */
  S.saatRapikan = S.saatRapikan || [];
  S.rapikanData = function (ctx) {
    J.hitungUlang(ctx, null);
    var n = S.Simpanan ? S.Simpanan.hitungUlangSaldo(ctx, null) : 0;
    S.saatRapikan.forEach(function (fn) { fn(ctx); });
    return n;
  };
  S.daftar('sistem.bangunUlangSaldo', {
    roles: ['bendahara'], tulis: true, fn: function (ctx) {
      var n = S.rapikanData(ctx);
=======
  S.daftar('sistem.bangunUlangSaldo', {
    roles: ['bendahara'], tulis: true, fn: function (ctx) {
      J.hitungUlang(ctx, null);
      var n = S.Simpanan ? S.Simpanan.hitungUlangSaldo(ctx, null) : 0;
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
      S.audit(ctx, 'bangun_ulang_saldo', 'SaldoAkun', '', { anggota: n });
      return { akun: ctx.db.all('SaldoAkun').length, anggota: n };
    }
  });
}]);
