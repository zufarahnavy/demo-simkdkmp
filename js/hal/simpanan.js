/* =====================================================================
 * SIM KDKMP — Simpanan (PRD 5.4 · FR-4.1–4.8)
 * Daftar per jenis + tunggakan, setor (1 kwitansi + 1 BKM), tarik sukarela,
 * koreksi/ubah/hapus sesuai mode K5, setoran massal per potongan 100
 * anggota (aman diulang: batch_id + potongan) dengan proses bertahap.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var F = SIM.F, e = X.e, ik = X.ik, UI = MR.UI, R = MR.Router;
  var JENIS = [['pokok', 'Pokok'], ['wajib', 'Wajib'], ['sukarela', 'Sukarela']];
  function nominal() { return (Sesi.boot && Sesi.boot.setelan && Sesi.boot.setelan.simpanan) || { pokok: 100000, wajib: 10000 }; }
  function modeKoreksi() { return (Sesi.boot && Sesi.boot.setelan && Sesi.boot.setelan.mode && Sesi.boot.setelan.mode.koreksi) || 'nonaktif'; }
  function rentangBulan(mulai, n) { if (!n) return ''; var a = F.periodeLabel(mulai), b = F.periodeLabel(F.tambahBulan(mulai, n - 1)); return n === 1 ? a : a + ' – ' + b; }
  function sumberSeg(v) { return X.segmen('sumber_dana', [['kas', 'Kas Tunai'], ['bank', 'Bank']], v || 'kas') + '<input type="hidden" name="sumber_dana" value="' + e(v || 'kas') + '">'; }
  function cekLengkap() { return '<label class="cek"><input type="checkbox" name="persetujuan_lengkap" checked><span>Bukti sudah ditandatangani lengkap (penerima & pembuat)</span></label>'; }

  /* ---------- hasil transaksi: cetak / WhatsApp ---------- */
  function hasilSetor(r, a) {
    var m = UI.modal({
      judul: 'Setoran tersimpan', sempit: true, ikon: '<span class="ikon-kotak sukses">' + ik('circle-check') + '</span>',
      isi: '<div class="tengah" style="padding:6px 0 4px"><div class="mini redup">Kwitansi</div><div class="angka" style="font:700 1.25rem var(--font-heading);margin:4px 0 10px">' + e(r.no_kwitansi) + '</div>' +
        '<div style="font:700 1.75rem var(--font-heading)" class="uang">' + e(F.rupiah(r.total)) + '</div><p class="kecil redup" style="margin-top:6px">' + e(r.nama) + ' · ' + e(r.no_anggota) + '<br>Bukti jurnal <span class="angka">' + e(r.no_bukti) + '</span></p></div>',
      kaki: '<button class="btn" data-a="wa">' + ik('message-circle') + 'WhatsApp</button><button class="btn" data-a="lihat">' + ik('eye') + 'Pratinjau</button><button class="btn primer" data-a="cetak">' + ik('printer') + 'Cetak</button>'
    });
    m.aksi({
      cetak: function (b) { UI.kerja(b, function () { return Cetak.cetak('kwitansi', r.no_kwitansi); }).catch(function () { }); },
      lihat: function () { m.tutup(); R.ke('dokumen?jenis=kwitansi&ref=' + encodeURIComponent(r.no_kwitansi)); },
      wa: function () { Cetak.teksWa('kwitansi', r.no_kwitansi).then(function (t) { X.wa(a && a.no_hp, t); }).catch(UI.galat); }
    });
  }

  /* ---------- formulir setor (satu anggota) ---------- */
  function formSetor(awal, selesai) {
    var rid = X.rid(), st = null, W0 = nominal().wajib;
    var m = UI.laci({
      judul: 'Setor Simpanan', sub: 'Satu setoran = satu kwitansi + satu Bukti Kas Masuk.', ikon: '<span class="ikon-kotak">' + ik('circle-plus') + '</span>',
      isi: '<form class="form" novalidate><div class="fld" data-k="anggota"><label>Anggota <span class="wajib">*</span></label><div data-pilih></div><span class="galat"></span></div>' +
        '<div class="fld" data-status style="display:none"></div>' +
        X.fld('tanggal', 'Tanggal', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l3', wajib: true }) +
        '<div class="fld l3" data-k="sumber_dana"><label>Diterima melalui</label>' + sumberSeg('kas') + '<span class="galat"></span></div>' +
        '<div class="fld" data-k="pokok"><label>Simpanan pokok</label>' + X.uangInp('pokok', '') + '<span class="bantu" data-bantu-pokok>Pilih anggota untuk melihat sisa pokok.</span><span class="galat"></span></div>' +
        '<div class="fld" data-k="wajib"><label>Simpanan wajib</label><div class="baris" style="gap:10px"><div class="grup-inp" style="width:150px;flex:none"><input class="inp" name="bulan" type="number" min="0" max="36" value="0" inputmode="numeric" style="text-align:center;padding-right:52px"><span class="mini redup" style="position:absolute;right:12px;top:50%;transform:translateY(-50%)">bulan</span></div>' +
        '<div class="tumbuh"><b class="uang" data-wajib-rp>Rp 0</b><div class="mini redup" data-wajib-per>× ' + e(F.rupiah(W0)) + ' per bulan</div></div></div><span class="galat"></span></div>' +
        '<div class="fld" data-k="sukarela"><label>Simpanan sukarela</label>' + X.uangInp('sukarela', '') + '<span class="galat"></span></div>' +
        X.fld('keterangan', 'Keterangan (opsional)', X.inp('keterangan', '', { attr: ' maxlength="200"', ph: 'Otomatis bila dikosongkan' })) +
        '<div class="fld">' + cekLengkap() + '</div></form>',
      kaki: '<div class="tumbuh"><div class="mini redup">Total setoran</div><b class="uang" data-total style="font:700 1.25rem var(--font-heading)">Rp 0</b></div><button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan Setoran</button>'
    });
    var f = m.el.querySelector('form');
    function total() {
      var v = X.baca(f), n = Number(v.bulan) || 0, w = n * (st ? st.nominal_wajib : W0);
      m.el.querySelector('[data-wajib-rp]').textContent = F.rupiah(w);
      m.el.querySelector('[data-wajib-per]').textContent = n && st ? rentangBulan(st.wajib_berikut, n) + ' · ' + F.rupiah(st.nominal_wajib) + '/bulan' : '× ' + F.rupiah(st ? st.nominal_wajib : W0) + ' per bulan';
      m.el.querySelector('[data-total]').textContent = F.rupiah((v.pokok || 0) + w + (v.sukarela || 0));
    }
    f.addEventListener('input', total);
    var pil = X.pemilihAnggota(m.el.querySelector('[data-pilih]'), {
      saatPilih: function (a) {
        var box = m.el.querySelector('[data-status]'); box.style.display = ''; box.innerHTML = '<div class="kerangka" style="height:74px"></div>';
        Q('simpanan.statusAnggota', { anggota_id: a.id }, { paksa: true }).then(function (s) {
          st = s; st.no_hp = a.no_hp;
          box.innerHTML = '<div class="grid g3" style="gap:10px">' +
            '<div class="kartu pad stat" style="padding:12px 14px"><span class="lbl-stat">Pokok</span><div class="nilai" style="font-size:1rem">' + e(F.rupiah(s.pokok)) + '</div><div class="sub">' + (s.pokok_sisa ? 'sisa ' + e(F.rupiah(s.pokok_sisa)) : '<span class="nilai-masuk">Lunas</span>') + '</div></div>' +
            '<div class="kartu pad stat" style="padding:12px 14px"><span class="lbl-stat">Wajib</span><div class="nilai" style="font-size:1rem">' + e(F.rupiah(s.wajib)) + '</div><div class="sub">' + (s.tunggakan.length ? '<span class="nilai-keluar">Tunggak ' + s.tunggakan.length + ' bln</span>' : (s.wajib_sampai ? 's.d. ' + e(F.periodeLabel(s.wajib_sampai)) : 'mulai ' + e(F.periodeLabel(s.wajib_berikut)))) + '</div></div>' +
            '<div class="kartu pad stat" style="padding:12px 14px"><span class="lbl-stat">Sukarela</span><div class="nilai" style="font-size:1rem">' + e(F.rupiah(s.sukarela)) + '</div><div class="sub">saldo saat ini</div></div></div>' +
            (s.status !== 'aktif' ? '<div class="banner bahaya" style="margin-top:10px">' + ik('circle-x') + '<div class="tumbuh">Anggota nonaktif tidak dapat menerima setoran.</div></div>' : '');
          var pk = f.querySelector('[name=pokok]'); pk.value = s.pokok_sisa ? F.ribuan(s.pokok_sisa) : ''; pk.disabled = !s.pokok_sisa;
          m.el.querySelector('[data-bantu-pokok]').textContent = s.pokok_sisa ? 'Sisa pokok ' + F.rupiah(s.pokok_sisa) + ' dari ' + F.rupiah(s.pokok_target) + '.' : 'Simpanan pokok sudah lunas.';
          f.querySelector('[name=bulan]').value = s.tunggakan.length || (s.wajib_berikut <= X.hariIni().slice(0, 7) ? 1 : 0); total();
        }).catch(UI.galat);
      }
    });
    if (awal) Q('anggota.get', { id: awal }).then(function (d) { pil.setel({ id: d.anggota.id, nama: d.anggota.nama, no_anggota: d.anggota.no_anggota, no_hp: d.anggota.no_hp }); }).catch(function () { });
    else setTimeout(function () { if (!MR.U.hp()) pil.fokus(); }, 120);
    m.aksi({
      simpan: function (btn) {
        var a = pil.nilai(), v = X.baca(f), n = Number(v.bulan) || 0;
        if (!a) return UI.tandaiGalat(f, { anggota: 'Pilih anggota terlebih dahulu.' });
        if (n < 0 || n > 36) return UI.tandaiGalat(f, { wajib: 'Jumlah bulan 0–36.' });
        var w = n * (st ? st.nominal_wajib : W0);
        if (!v.pokok && !w && !v.sukarela) return UI.tandaiGalat(f, { sukarela: 'Isi minimal satu jenis simpanan.' });
        var p = { anggota_id: a.id, tanggal: v.tanggal, sumber_dana: v.sumber_dana, pokok: v.pokok || 0, wajib: w, sukarela: v.sukarela || 0, keterangan: v.keterangan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid };
        UI.kerja(btn, function () { return T('simpanan.setor', p); }, { form: f }).then(function (r) {
          m.tutup(); UI.toast('Setoran ' + F.rupiah(r.total) + ' untuk ' + r.nama + ' tersimpan.', 'ok'); hasilSetor(r, st); if (selesai) selesai(r);
        }).catch(function () { });
      }
    });
  }
  W.FormSetor = formSetor;

  /* ---------- formulir tarik sukarela ---------- */
  function formTarik(awal, selesai) {
    var rid = X.rid(), st = null;
    var m = UI.laci({
      judul: 'Tarik Simpanan Sukarela', sub: 'Tidak dapat melebihi saldo sukarela anggota maupun saldo kas/bank.', ikon: '<span class="ikon-kotak bahaya">' + ik('arrow-up-right') + '</span>',
      isi: '<form class="form" novalidate><div class="fld" data-k="anggota"><label>Anggota <span class="wajib">*</span></label><div data-pilih></div><span class="galat"></span></div><div class="fld" data-status style="display:none"></div>' +
        X.fld('tanggal', 'Tanggal', X.inp('tanggal', X.hariIni(), { type: 'date' }), { l: 'l3', wajib: true }) +
        '<div class="fld l3" data-k="sumber_dana"><label>Dibayar dari</label>' + sumberSeg('kas') + '<span class="galat"></span></div>' +
        X.fld('jumlah', 'Jumlah penarikan', X.uangInp('jumlah', ''), { wajib: true }) + X.fld('keterangan', 'Keterangan', X.inp('keterangan', '', { attr: ' maxlength="200"', ph: 'Penarikan sukarela' })) +
        '<div class="fld">' + cekLengkap() + '</div></form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="simpan">' + ik('check') + 'Simpan Penarikan</button>'
    });
    var f = m.el.querySelector('form');
    var pil = X.pemilihAnggota(m.el.querySelector('[data-pilih]'), {
      saatPilih: function (a) {
        var box = m.el.querySelector('[data-status]'); box.style.display = '';
        Q('simpanan.statusAnggota', { anggota_id: a.id }, { paksa: true }).then(function (s) {
          st = s; box.innerHTML = '<div class="banner ' + (s.sukarela ? 'sukses' : 'peringatan') + '">' + ik('wallet') + '<div class="tumbuh">Saldo sukarela <b class="uang">' + e(F.rupiah(s.sukarela)) + '</b>' + (s.sukarela ? '' : ' — tidak ada yang dapat ditarik.') + '</div>' + (s.sukarela ? '<button type="button" class="btn kecil" data-a="semua">Tarik semua</button>' : '') + '</div>';
        }).catch(UI.galat);
      }
    });
    if (awal) Q('anggota.get', { id: awal }).then(function (d) { pil.setel({ id: d.anggota.id, nama: d.anggota.nama, no_anggota: d.anggota.no_anggota }); });
    m.aksi({
      semua: function () { if (st) f.querySelector('[name=jumlah]').value = F.ribuan(st.sukarela); },
      simpan: function (btn) {
        var a = pil.nilai(), v = X.baca(f);
        if (!a) return UI.tandaiGalat(f, { anggota: 'Pilih anggota terlebih dahulu.' });
        if (!v.jumlah) return UI.tandaiGalat(f, { jumlah: 'Isi jumlah penarikan.' });
        if (st && v.jumlah > st.sukarela) return UI.tandaiGalat(f, { jumlah: 'Melebihi saldo sukarela (' + F.rupiah(st.sukarela) + ').' });
        UI.kerja(btn, function () { return T('simpanan.tarik', { anggota_id: a.id, tanggal: v.tanggal, sumber_dana: v.sumber_dana, jumlah: v.jumlah, keterangan: v.keterangan, persetujuan_lengkap: v.persetujuan_lengkap, request_id: rid }); }, { form: f })
          .then(function (r) {
            m.tutup(); UI.toast('Penarikan ' + F.rupiah(v.jumlah) + ' tersimpan (' + r.no_bukti + ').', 'ok', { aksi: { label: 'Cetak bukti', fn: function () { Cetak.cetak('penarikan', r.bukti_id).catch(UI.galat); } } });
            if (selesai) selesai(r);
          }).catch(function () { });
      }
    });
  }

  /* ---------- koreksi / ubah / hapus satu baris ---------- */
  function koreksi(r) {
    var m = UI.modal({
      judul: 'Koreksi nominal', sub: e(r.no_kwitansi) + ' · ' + e(r.nama), sempit: true,
      isi: '<div class="banner" style="margin-bottom:14px">' + ik('info') + '<div class="tumbuh">Kwitansi & bukti asal tetap utuh. Sistem membuat jurnal koreksi sebesar selisihnya.' + (r.periode_wajib ? ' Simpanan wajib per bulan hanya dapat dibatalkan (nominal 0).' : '') + '</div></div>' +
        '<form class="form" novalidate>' + X.fld('lama', 'Nominal tercatat', '<div class="inp" style="display:flex;align-items:center" aria-readonly="true"><span class="uang">' + e(F.rupiah(r.jumlah)) + '</span></div>', { l: 'l3' }) +
        X.fld('jumlah_baru', 'Nominal seharusnya', X.uangInp('jumlah_baru', r.periode_wajib ? 0 : r.jumlah), { l: 'l3', wajib: true }) +
        X.fld('alasan', 'Alasan koreksi', '<textarea class="inp" name="alasan" rows="2" placeholder="Contoh: salah ketik nominal"></textarea>', { wajib: true }) + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Buat koreksi</button>'
    });
    var f = m.el.querySelector('form');
    m.aksi({ ok: function (b) { var v = X.baca(f); if (v.alasan.trim().length < 5) return UI.tandaiGalat(f, { alasan: 'Minimal 5 huruf.' }); UI.kerja(b, function () { return T('simpanan.koreksi', { id: r.id, jumlah_baru: v.jumlah_baru, alasan: v.alasan, request_id: X.rid() }); }, { form: f }).then(function (x) { m.tutup(); UI.toast('Jurnal koreksi ' + x.no_bukti + ' dibuat (selisih ' + F.rupiah(x.selisih) + ').', 'ok'); R.muatUlang(); }).catch(function () { }); } });
  }
  function ubah(r) {
    var m = UI.modal({
      judul: 'Ubah transaksi', sub: e(r.no_kwitansi) + ' · ' + e(r.nama), sempit: true,
      isi: '<form class="form" novalidate>' + X.fld('jumlah', 'Jumlah', X.uangInp('jumlah', r.jumlah, r.periode_wajib ? { ro: true } : {}), { wajib: true, bantu: r.periode_wajib ? 'Nominal wajib per bulan tetap. Hapus baris bila salah bulan.' : '' }) + X.fld('keterangan', 'Keterangan', X.inp('keterangan', r.keterangan)) + '</form>',
      kaki: '<button class="btn" data-tutup>Batal</button><button class="btn primer" data-a="ok">Simpan</button>'
    });
    var f = m.el.querySelector('form');
    m.aksi({ ok: function (b) { var v = X.baca(f); UI.kerja(b, function () { return T('simpanan.ubah', { id: r.id, jumlah: v.jumlah, keterangan: v.keterangan }); }, { form: f }).then(function () { m.tutup(); UI.toast('Transaksi diubah; jurnal & saldo disusun ulang.', 'ok'); R.muatUlang(); }).catch(function () { }); } });
  }
  function hapus(r) {
    UI.konfirmasi({ judul: 'Hapus transaksi ini?', pesan: r.no_kwitansi + ' · ' + r.nama + ' · ' + F.rupiah(r.jumlah) + '. Nomor tidak dipakai ulang; jurnal dan saldo disusun ulang.', alasan: 'Alasan penghapusan', ok: 'Hapus', bahaya: true })
      .then(function (al) { if (al) T('simpanan.hapus', { id: r.id, alasan: al }).then(function () { UI.toast('Transaksi dihapus.', 'ok'); R.muatUlang(); }).catch(UI.galat); });
  }

  /* ---------- halaman Simpanan ---------- */
  R.daftar('simpanan', {
    judul: 'Simpanan', kerangka: 'tabel', peran: ['bendahara'],
    muat: function (q) { return q.tab === 'tunggakan' ? [['simpanan.tunggakan', {}]] : [['simpanan.list', { jenis: q.jenis || 'wajib', q: q.q || '', bulan: q.bulan || '', hal: Number(q.hal) || 1 }], ['simpanan.tunggakan', {}]]; },
    render: function (ctx) {
      var q = ctx.q, jenis = ['pokok', 'wajib', 'sukarela'].indexOf(q.jenis) >= 0 ? q.jenis : 'wajib', tung = q.tab === 'tunggakan';
      var tab = '<div class="tab-garis" role="tablist">' + JENIS.map(function (j) { return '<a role="tab" href="#/simpanan?jenis=' + j[0] + '" class="' + (!tung && jenis === j[0] ? 'aktif' : '') + '">Simpanan ' + j[1] + '</a>'; }).join('') +
        '<a role="tab" href="#/simpanan?jenis=wajib&tab=tunggakan" class="' + (tung ? 'aktif' : '') + '">Tunggakan Wajib<span class="hitung" data-hitung-tunggak hidden></span></a></div>';
      var kepala = X.kepala('Simpanan', 'Setoran, penarikan, dan kepatuhan simpanan anggota.',
        (tung ? '' : Ekspor.tombol()) + '<a class="btn" href="#/setoran-massal">' + ik('layers', 'kecil') + 'Setoran Massal</a><button class="btn" data-a="tarik">' + ik('arrow-up-right', 'kecil') + 'Tarik Sukarela</button><button class="btn primer" data-a="setor" data-kunci="n">' + ik('circle-plus', 'kecil') + 'Setor Simpanan</button>');
      var aksiUmum = {
        setor: function () { formSetor(null, function () { R.muatUlang(); }); },
        tarik: function () { formTarik(null, function () { R.muatUlang(); }); }
      };
      if (q.setor === '1' || q.tarik === '1') { var buka = q.setor === '1' ? 'setor' : 'tarik', ang = q.anggota || null; history.replaceState(null, '', '#/simpanan' + X.qs(Object.assign({}, q, { setor: '', tarik: '', anggota: '' }))); ctx.nanti(function () { (buka === 'setor' ? formSetor : formTarik)(ang, function () { R.muatUlang(); }); }); }

      if (tung) return Q('simpanan.tunggakan', {}).then(function (d) {
        if (ctx.basi()) return;
        var tot = d.reduce(function (s, x) { return s + x.nominal; }, 0);
        ctx.el.innerHTML = kepala + tab + '<div class="grid g3 kpi-geser masuk-2" style="margin-bottom:var(--celah)">' +
          '<div class="kartu pad stat"><span class="lbl-stat">Anggota menunggak</span><div class="nilai">' + e(d.length) + '</div><div class="sub">dihitung sampai bulan lalu</div></div>' +
          '<div class="kartu pad stat"><span class="lbl-stat">Total tunggakan</span><div class="nilai">' + e(F.rupiah(tot)) + '</div><div class="sub">' + e(d.reduce(function (s, x) { return s + x.bulan; }, 0)) + ' bulan-anggota</div></div>' +
          '<div class="kartu pad stat"><span class="lbl-stat">Nominal wajib</span><div class="nilai">' + e(F.rupiah(nominal().wajib)) + '</div><div class="sub">per anggota per bulan</div></div></div>' +
          '<div class="kartu masuk-3">' + (d.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Anggota</th><th>Sejak</th><th>Bulan</th><th class="uang">Tunggakan</th><th>Lunas s.d.</th><th></th></tr></thead><tbody>' +
            d.map(function (x) {
              return '<tr><td class="utama-m" data-l="Anggota"><div class="sel-utama">' + X.avatar(x.nama) + '<span class="tumpuk"><b>' + e(x.nama) + '</b><small class="angka">' + e(x.no_anggota) + '</small></span></div></td>' +
                '<td data-l="Sejak">' + e(F.periodeLabel(x.dari, true)) + '</td><td data-l="Bulan"><span class="badge ' + (x.bulan >= 3 ? 'bahaya' : 'peringatan') + '">' + e(x.bulan) + ' bulan</span></td><td data-l="Tunggakan" class="uang">' + X.rp(x.nominal) + '</td>' +
                '<td data-l="Lunas s.d.">' + (x.sampai ? e(F.periodeLabel(x.sampai, true)) : '<span class="samar">belum pernah</span>') + '</td>' +
                '<td class="kanan" data-l=""><div class="baris" style="gap:6px;justify-content:flex-end">' + (x.no_hp ? '<button class="btn kecil" data-a="wa" data-id="' + e(x.anggota_id) + '">' + ik('message-circle', 'kecil') + '<span class="sembunyi-m">Ingatkan</span></button>' : '') + '<button class="btn kecil primer" data-a="setorIni" data-id="' + e(x.anggota_id) + '">' + ik('circle-plus', 'kecil') + 'Setor</button></div></td></tr>';
            }).join('') + '</tbody></table></div>' : UI.kosong('Tidak ada tunggakan', 'Semua anggota aktif sudah membayar simpanan wajib sampai bulan lalu.', '', 'circle-check')) + '</div>';
        ctx.aksi(Object.assign({}, aksiUmum, {
          setorIni: function (b) { formSetor(b.dataset.id, function () { R.muatUlang(); }); },
          wa: function (b) { var x = d.filter(function (y) { return y.anggota_id === b.dataset.id; })[0]; X.wa(x.no_hp, 'Assalamualaikum ' + x.nama + ', kami mengingatkan simpanan wajib Koperasi Kelurahan Merah Putih Tanjung Laut Indah belum dibayar sejak ' + F.periodeLabel(x.dari, true) + ' (' + x.bulan + ' bulan, ' + F.rupiah(x.nominal) + '). Terima kasih.'); }
        }));
        var h = ctx.el.querySelector('[data-hitung-tunggak]'); if (d.length) { h.hidden = false; h.textContent = d.length; }
      });

      var p = { jenis: jenis, q: q.q || '', bulan: q.bulan || '', hal: Number(q.hal) || 1 };
      var tunggak = Q('simpanan.tunggakan', {}).catch(function () { return []; });   // satu tick → digabung dalam 1 batch
      return Q('simpanan.list', p).then(function (d) {
        if (ctx.basi()) return;
        var crud = d.mode === 'crud', info = d.info;
        var kartu3 = jenis === 'wajib'
          ? '<div class="kartu pad stat"><span class="lbl-stat">Kepatuhan</span><div class="nilai">' + (info.kepatuhan == null ? '—' : e(F.persen(info.kepatuhan))) + '</div><div class="sub">' + (info.penunggak ? '<a href="#/simpanan?jenis=wajib&tab=tunggakan">' + e(info.penunggak) + ' anggota menunggak</a>' : 'tidak ada tunggakan') + '</div></div>'
          : jenis === 'pokok' ? '<div class="kartu pad stat"><span class="lbl-stat">Status pokok</span><div class="nilai">' + e(info.lunas) + ' lunas</div><div class="sub">' + e(info.kurang) + ' anggota belum lunas</div></div>'
            : '<div class="kartu pad stat"><span class="lbl-stat">Ditarik' + (p.bulan ? ' bulan ini' : '') + '</span><div class="nilai">' + e(F.rupiah(d.footer.tarik)) + '</div><div class="sub">penarikan & koreksi kurang</div></div>';
        ctx.el.innerHTML = kepala + tab +
          '<div class="grid g3 kpi-geser masuk-2" style="margin-bottom:var(--celah)"><div class="kartu pad stat"><span class="lbl-stat">Saldo simpanan ' + jenis + '</span><div class="nilai">' + e(F.rupiah(d.footer.saldo)) + '</div><div class="sub">seluruh anggota per hari ini</div></div>' +
          '<div class="kartu pad stat"><span class="lbl-stat">Setoran ' + (p.bulan ? F.periodeLabel(p.bulan, true) : 'tercatat') + '</span><div class="nilai">' + e(F.rupiah(d.footer.setor)) + '</div><div class="sub">' + e(F.ribuan(d.total)) + ' transaksi</div></div>' + kartu3 + '</div>' +
          '<div class="kartu masuk-3"><div class="saring">' + X.cari('Cari nama, nomor anggota, atau kwitansi…', p.q) + X.pilihan('bulan', X.bulanOpsi(14), p.bulan, 'Bulan') + '</div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>Kwitansi</th><th>Anggota</th>' + (jenis === 'wajib' ? '<th>Periode</th>' : '') + '<th>Sumber</th><th class="uang">Jumlah</th><th>Status</th><th></th></tr></thead><tbody>' +
            d.baris.map(function (r) {
              var batal = r.status !== 'aktif' || r.bukti_status !== 'posted', tipe = r.tipe === 'tarik' ? 'Tarik' : /koreksi/.test(r.tipe) ? 'Koreksi' : '';
              return '<tr class="' + (batal ? 'redup-baris' : '') + '" data-id="' + e(r.id) + '"><td data-l="Tanggal">' + X.tgl(r.tanggal) + '</td>' +
                '<td data-l="Kwitansi"><span class="angka ' + (batal ? 'coret' : '') + '">' + e(r.no_kwitansi) + '</span>' + (tipe ? ' <span class="badge ' + (tipe === 'Tarik' ? 'bahaya' : 'peringatan') + '">' + tipe + '</span>' : '') + '</td>' +
                '<td class="utama-m" data-l="Anggota"><div class="sel-utama">' + X.avatar(r.nama) + '<span class="tumpuk" style="min-width:0"><b class="potong">' + e(r.nama) + '</b><small class="angka">' + e(r.no_anggota) + '</small></span></div></td>' +
                (jenis === 'wajib' ? '<td data-l="Periode">' + e(F.periodeLabel(r.periode_wajib, true)) + '</td>' : '') +
                '<td data-l="Sumber">' + X.sumber(r.sumber_dana) + '</td><td data-l="Jumlah" class="uang">' + X.rpTanda(r.nilai) + '</td>' +
                '<td data-l="Status">' + (r.status !== 'aktif' ? X.status(r.status) : r.bukti_status !== 'posted' ? X.status('dibatalkan') : X.status('sah')) + '</td>' +
                '<td class="aksi-m kanan" style="width:56px"><button class="btn ikon hantu kecil" data-a="menu" data-pop aria-label="Aksi">' + ik('ellipsis-vertical') + '</button></td></tr>';
            }).join('') + '</tbody><tfoot><tr><td colspan="' + (jenis === 'wajib' ? 5 : 4) + '">Total ' + e(F.ribuan(d.total)) + ' transaksi</td><td class="uang">' + X.rp(d.footer.setor - d.footer.tarik) + '</td><td colspan="2"></td></tr></tfoot></table></div>'
            : UI.kosong(p.q || p.bulan ? 'Tidak ada transaksi' : 'Belum ada setoran ' + jenis, p.q || p.bulan ? 'Ubah kata kunci atau bulan.' : 'Setoran baru akan tampil di sini.', '<button class="btn primer kecil" data-a="setor">' + ik('circle-plus', 'kecil') + 'Setor Simpanan</button>', 'piggy-bank')) +
          '<div class="kaki-tabel"><span class="kecil redup">Mode koreksi: <b>' + (crud ? 'CRUD penuh' : 'Nonaktifkan + Koreksi') + '</b></span>' + X.paginasi(d.total, d.hal, d.per) + '</div></div>';
        X.pasangSaring(ctx);
        ctx.aksi(Object.assign({}, aksiUmum, {
          ekspor: function (btn) {
            var lbl = { pokok: 'Pokok', wajib: 'Wajib', sukarela: 'Sukarela' }[jenis], sub = (p.bulan ? 'Bulan ' + F.periodeLabel(p.bulan) : 'Semua bulan') + (p.q ? ' · cari "' + p.q + '"' : '');
            var kol = [{ l: 'Tanggal', lebar: 12 }, { l: 'No. Kwitansi', lebar: 16 }, { l: 'No. Anggota', lebar: 14 }, { l: 'Nama', lebar: 26 }, { l: 'Jenis transaksi', lebar: 16 }].concat(jenis === 'wajib' ? [{ l: 'Periode', lebar: 12 }] : []).concat([{ l: 'Sumber', lebar: 9 }, { l: 'Status', lebar: 11 }, { l: 'Jumlah', uang: 1 }]);
            var semua = function () { return Q('simpanan.list', Object.assign({}, p, { semua: true, hal: 1 }), { paksa: true }); };
            var bentuk = function (s) { return { baris: s.baris.map(function (r) { return [F.tanggal(r.tanggal), r.no_kwitansi || r.no_bukti || '', r.no_anggota, r.nama, r.tipe === 'tarik' ? 'Penarikan' : /koreksi/.test(r.tipe) ? 'Koreksi' : 'Setoran'].concat(jenis === 'wajib' ? [r.periode_wajib ? F.periodeLabel(r.periode_wajib, true) : ''] : []).concat([r.sumber_dana === 'bank' ? 'Bank' : 'Kas', r.status === 'aktif' ? 'Aktif' : r.status, r.nilai]); }),
              total: ['', '', '', 'Setor − tarik (aktif)', ''].concat(jenis === 'wajib' ? [''] : []).concat(['', '', s.footer.setor - s.footer.tarik]) }; };
            Ekspor.menu(btn, {
              excel: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.excel('Simpanan ' + lbl + ' ' + X.hariIni(), [{ nama: 'Simpanan ' + lbl, judul: ['Transaksi Simpanan ' + lbl, sub, 'Saldo seluruh anggota: ' + F.rupiah(s.footer.saldo)], kolom: kol, baris: t.baris, total: t.total }]); }); },
              pdf: function () { return semua().then(function (s) { var t = bentuk(s); return Ekspor.pdf({ judul: 'TRANSAKSI SIMPANAN ' + lbl.toUpperCase(), sub: sub, kolom: kol, baris: t.baris, total: t.total }); }); }
            });
          },
          menu: function (btn) {
            var r = d.baris.filter(function (x) { return x.id === btn.closest('tr').dataset.id; })[0], aktif = r.status === 'aktif' && r.bukti_status === 'posted', tarik = r.tipe === 'tarik';
            var item = [
              tarik ? { label: 'Bukti penarikan', ikon: 'file-text', fn: function () { R.ke('dokumen?jenis=penarikan&ref=' + r.bukti_id); } } : { label: 'Lihat kwitansi', ikon: 'file-text', fn: function () { R.ke('dokumen?jenis=kwitansi&ref=' + encodeURIComponent(r.no_kwitansi)); } },
              { label: 'Cetak', ikon: 'printer', fn: function () { Cetak.cetak(tarik ? 'penarikan' : 'kwitansi', tarik ? r.bukti_id : r.no_kwitansi).catch(UI.galat); } },
              { label: 'Bukti jurnal ' + (r.no_bukti || ''), ikon: 'book-open', fn: function () { W.DetailBukti(r.bukti_id); } }
            ];
            if (aktif && r.tipe !== 'saldo_awal') {
              item.push('-');
              if (crud) { item.push({ label: 'Ubah', ikon: 'pencil', fn: function () { ubah(r); } }); item.push({ label: 'Hapus', ikon: 'trash-2', bahaya: true, fn: function () { hapus(r); } }); }
              else if (r.tipe === 'setor') item.push({ label: 'Koreksi nominal', ikon: 'pencil', fn: function () { koreksi(r); } });
            }
            X.pop(btn, item);
          }
        }));
        tunggak.then(function (t) { var h = ctx.el.querySelector('[data-hitung-tunggak]'); if (h && t.length) { h.hidden = false; h.textContent = t.length; } });
      });
    }
  });

  /* ---------- Setoran Massal (FR-4.5–4.7) ---------- */
  var POTONG = 100;
  R.daftar('setoran-massal', {
    judul: 'Setoran Massal', kerangka: 'tabel', peran: ['bendahara'],
    muat: function () { return [['anggota.aktifRingkas', {}]]; },
    render: function (ctx) {
      return Q('anggota.aktifRingkas', {}, { paksa: !!ctx.st.selesai }).then(function (daftar) {
        if (ctx.basi()) return;
        ctx.st.selesai = 0;
        var Wn = nominal().wajib, mode = (Sesi.boot.setelan.mode || {}).massal || 'kolektif', isi = ctx.st.isi || (ctx.st.isi = {});
        ctx.st.batch = ctx.st.batch || ('M' + Date.now().toString(36));
        function baris(a) {
          var v = isi[a.id] || {};
          return '<tr data-id="' + e(a.id) + '"><td><label class="cek" style="gap:10px"><input type="checkbox" data-pilih' + (v.pilih ? ' checked' : '') + '><span class="tumpuk" style="min-width:0"><b class="potong" style="max-width:190px">' + e(a.nama) + '</b><small class="angka redup">' + e(a.no_anggota) + (a.tunggakan ? ' · <span class="nilai-keluar">tunggak ' + a.tunggakan + '</span>' : '') + '</small></span></label></td>' +
            '<td><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="pokok" inputmode="numeric" value="' + (v.pokok ? F.ribuan(v.pokok) : '') + '" placeholder="' + (a.pokok_sisa ? F.ribuan(a.pokok_sisa) : 'lunas') + '"' + (a.pokok_sisa ? '' : ' disabled') + '></div></td>' +
            '<td><div class="baris" style="gap:8px"><input class="inp" data-k="bulan" type="number" min="0" max="36" inputmode="numeric" value="' + (v.bulan || '') + '" placeholder="0" style="width:72px;min-width:72px;text-align:center"><span class="mini redup" data-per style="min-width:96px">' + e(v.bulan ? rentangBulan(a.wajib_berikut, v.bulan) : 'mulai ' + F.periodeLabel(a.wajib_berikut)) + '</span></div></td>' +
            '<td><div class="grup-inp"><span class="awalan">Rp</span><input class="inp uang-inp" data-k="sukarela" inputmode="numeric" value="' + (v.sukarela ? F.ribuan(v.sukarela) : '') + '" placeholder="0"></div></td>' +
            '<td class="uang" data-sub>' + e(F.rupiah((v.pokok || 0) + (v.bulan || 0) * Wn + (v.sukarela || 0))) + '</td></tr>';
        }
        ctx.el.innerHTML = X.kepala('Setoran Massal', 'Isi setoran banyak anggota sekaligus — diproses per ' + POTONG + ' anggota, aman bila koneksi terputus.', '<a class="btn" href="#/simpanan?jenis=wajib">' + ik('chevron-left', 'kecil') + 'Kembali</a>', '<a href="#/simpanan">Simpanan</a>' + ik('chevron-right', 'kecil') + '<span>Setoran Massal</span>') +
          '<div class="kartu pad masuk-2" style="margin-bottom:var(--celah)"><form class="form" data-umum novalidate>' +
          X.fld('tanggal', 'Tanggal setoran', X.inp('tanggal', ctx.st.tanggal || X.hariIni(), { type: 'date' }), { l: 'l2', wajib: true }) +
          '<div class="fld l2" data-k="sumber_dana"><label>Diterima melalui</label>' + sumberSeg(ctx.st.sumber || 'kas') + '</div>' +
          X.fld('keterangan', 'Keterangan', X.inp('keterangan', ctx.st.ket || '', { ph: 'Contoh: Setoran pertemuan RT 05', attr: ' maxlength="160"' }), { l: 'l2' }) +
          '<div class="fld l4">' + cekLengkap() + '</div><div class="fld l2"><span class="badge utama" style="align-self:flex-start">' + ik('info') + (mode === 'kolektif' ? 'Mode kolektif: 1 BKM untuk semua' : 'Mode per anggota: 1 BKM per anggota') + '</span></div></form></div>' +
          '<div class="kartu masuk-3"><div class="saring">' + '<div class="grup-inp">' + ik('search') + '<input class="inp" type="search" data-cari-lokal placeholder="Saring nama atau nomor…"></div>' +
          '<button class="btn kecil" data-a="isiWajib">' + ik('calendar-check', 'kecil') + 'Wajib 1 bulan untuk semua</button><button class="btn kecil" data-a="isiTunggak">' + ik('history', 'kecil') + 'Lunasi tunggakan</button><button class="btn kecil hantu" data-a="kosongkan">' + ik('eraser', 'kecil') + 'Kosongkan</button></div>' +
          '<div class="tabel-wadah" style="max-height:min(56vh,600px)"><table class="tabel tabel-lebar grid-massal"><thead><tr><th style="min-width:230px"><label class="cek"><input type="checkbox" data-semua><span>Anggota (' + daftar.length + ')</span></label></th><th>Pokok</th><th>Wajib (bulan)</th><th>Sukarela</th><th class="uang">Subtotal</th></tr></thead><tbody>' +
          daftar.map(baris).join('') + '</tbody><tfoot><tr><td data-jml>0 anggota dipilih</td><td class="uang" data-t="pokok">Rp 0</td><td class="uang" data-t="wajib">Rp 0</td><td class="uang" data-t="sukarela">Rp 0</td><td class="uang" data-t="total">Rp 0</td></tr></tfoot></table></div>' +
          '<div class="ringkas-lekat"><div class="tumbuh"><div class="mini redup" data-ringkas>Belum ada anggota dipilih</div><b class="uang" style="font:700 1.25rem var(--font-heading)" data-besar>Rp 0</b></div><button class="btn primer" data-a="proses" style="--h:46px">' + ik('check') + 'Proses Setoran</button></div></div>';
        var tb = ctx.el.querySelector('tbody'), peta = {}; daftar.forEach(function (a) { peta[a.id] = a; });
        function hitung() {
          var t = { pokok: 0, wajib: 0, sukarela: 0 }, n = 0;
          Object.keys(isi).forEach(function (id) { var v = isi[id]; if (!v.pilih) return; n++; t.pokok += v.pokok || 0; t.wajib += (v.bulan || 0) * Wn; t.sukarela += v.sukarela || 0; });
          var tot = t.pokok + t.wajib + t.sukarela;
          ['pokok', 'wajib', 'sukarela'].forEach(function (k) { ctx.el.querySelector('[data-t=' + k + ']').textContent = F.rupiah(t[k]); });
          ctx.el.querySelector('[data-t=total]').textContent = F.rupiah(tot); ctx.el.querySelector('[data-jml]').textContent = n + ' anggota dipilih';
          ctx.el.querySelector('[data-ringkas]').textContent = n ? n + ' anggota · ' + (mode === 'kolektif' ? '1 BKM kolektif' : n + ' BKM') + ' · ' + n + ' kwitansi' : 'Belum ada anggota dipilih';
          ctx.el.querySelector('[data-besar]').textContent = F.rupiah(tot);
        }
        function bacaBaris(tr) {
          var id = tr.dataset.id, v = isi[id] || (isi[id] = {}), a = peta[id];
          v.pokok = F.bulat(tr.querySelector('[data-k=pokok]').value); v.bulan = Math.max(0, Math.min(36, Number(tr.querySelector('[data-k=bulan]').value) || 0)); v.sukarela = F.bulat(tr.querySelector('[data-k=sukarela]').value);
          var ada = v.pokok || v.bulan || v.sukarela, cb = tr.querySelector('[data-pilih]');
          if (ada && !cb.checked) cb.checked = true; v.pilih = cb.checked && !!ada;
          tr.querySelector('[data-per]').textContent = v.bulan ? rentangBulan(a.wajib_berikut, v.bulan) : 'mulai ' + F.periodeLabel(a.wajib_berikut);
          tr.querySelector('[data-sub]').textContent = F.rupiah(v.pokok + v.bulan * Wn + v.sukarela);
          tr.classList.remove('salah-baris'); tr.title = '';
        }
        function isiSemua(fn) { MR.qsa('tr[data-id]', tb).forEach(function (tr) { if (tr.style.display === 'none') return; fn(tr, peta[tr.dataset.id]); bacaBaris(tr); }); hitung(); }
        tb.addEventListener('input', function (ev) { var tr = ev.target.closest('tr[data-id]'); if (tr) { bacaBaris(tr); hitung(); } });
        tb.addEventListener('change', function (ev) {
          var cb = ev.target.closest('[data-pilih]'); if (!cb) return; var tr = cb.closest('tr'), a = peta[tr.dataset.id];
          if (cb.checked && !tr.querySelector('[data-k=bulan]').value && !tr.querySelector('[data-k=pokok]').value && !tr.querySelector('[data-k=sukarela]').value) tr.querySelector('[data-k=bulan]').value = Math.max(1, a.tunggakan);
          if (!cb.checked) MR.qsa('input.inp', tr).forEach(function (i) { i.value = ''; });
          bacaBaris(tr); hitung();
        });
        ctx.el.querySelector('[data-semua]').addEventListener('change', function () { var on = this.checked; isiSemua(function (tr, a) { tr.querySelector('[data-pilih]').checked = on; if (on && !tr.querySelector('[data-k=bulan]').value) tr.querySelector('[data-k=bulan]').value = 1; if (!on) MR.qsa('input.inp', tr).forEach(function (i) { i.value = ''; }); }); });
        ctx.el.querySelector('[data-cari-lokal]').addEventListener('input', function () { var k = this.value.trim().toLowerCase(); MR.qsa('tr[data-id]', tb).forEach(function (tr) { var a = peta[tr.dataset.id]; tr.style.display = !k || (a.nama + ' ' + a.no_anggota).toLowerCase().indexOf(k) >= 0 ? '' : 'none'; }); });
        var fu = ctx.el.querySelector('[data-umum]');
        fu.addEventListener('input', function () { var v = X.baca(fu); ctx.st.tanggal = v.tanggal; ctx.st.sumber = v.sumber_dana; ctx.st.ket = v.keterangan; });
        fu.addEventListener('change', function () { var v = X.baca(fu); ctx.st.sumber = v.sumber_dana; });
        hitung();
        ctx.aksi({
          isiWajib: function () {
            var ini = X.hariIni().slice(0, 7), n = 0, lewat = 0;
            isiSemua(function (tr, a) { if (a.wajib_berikut > ini) { lewat++; return; } tr.querySelector('[data-k=bulan]').value = 1; tr.querySelector('[data-pilih]').checked = true; n++; });
            UI.toast(n + ' anggota diisi wajib 1 bulan' + (lewat ? '; ' + lewat + ' anggota sudah lunas bulan ini dilewati.' : '.'), 'ok');
          },
          isiTunggak: function () { var n = 0; isiSemua(function (tr, a) { if (a.tunggakan) { tr.querySelector('[data-k=bulan]').value = a.tunggakan; tr.querySelector('[data-pilih]').checked = true; n++; } }); UI.toast(n ? n + ' anggota penunggak diisi sesuai jumlah bulan tunggakan.' : 'Tidak ada anggota yang menunggak.'); },
          kosongkan: function () { Object.keys(isi).forEach(function (k) { delete isi[k]; }); isiSemua(function (tr) { tr.querySelector('[data-pilih]').checked = false; MR.qsa('input.inp', tr).forEach(function (i) { i.value = ''; }); }); ctx.el.querySelector('[data-semua]').checked = false; },
          proses: function (btn) {
            var umum = X.baca(fu), item = Object.keys(isi).filter(function (id) { return isi[id].pilih; }).map(function (id) { var v = isi[id]; return { anggota_id: id, pokok: v.pokok || 0, wajib: (v.bulan || 0) * Wn, sukarela: v.sukarela || 0 }; });
            if (!item.length) return UI.toast('Pilih minimal satu anggota dan isi nominalnya.', 'bahaya');
            if (!umum.tanggal) return UI.tandaiGalat(fu, { tanggal: 'Isi tanggal setoran.' });
            var total = item.reduce(function (s, x) { return s + x.pokok + x.wajib + x.sukarela; }, 0), potong = [];
            for (var i = 0; i < item.length; i += POTONG) potong.push(item.slice(i, i + POTONG));
            UI.konfirmasi({ judul: 'Proses setoran ' + item.length + ' anggota?', pesan: 'Total ' + F.rupiah(total) + ' via ' + (umum.sumber_dana === 'bank' ? 'Bank' : 'Kas Tunai') + ', tanggal ' + F.tanggal(umum.tanggal, 'panjang') + '. Setiap anggota mendapat kwitansi sendiri.', ok: 'Proses sekarang' }).then(function (y) {
              if (!y || btn.classList.contains('memuat')) return;
              btn.classList.add('memuat');
              var langkah = ['Memeriksa ' + item.length + ' anggota'].concat(potong.map(function (p, i) { return 'Membukukan ' + (potong.length > 1 ? 'bagian ' + (i + 1) + ' dari ' + potong.length + ' (' + p.length + ' anggota)' : p.length + ' setoran'); })).concat(['Menyusun kwitansi & saldo']);
              var pr = UI.proses('Memproses setoran massal', langkah), hasil = { anggota: 0, total: 0, kwitansi: [], bukti: {} };
              var rantai = Promise.resolve();
              potong.forEach(function (p, i) {
                rantai = rantai.then(function () {
                  pr.langkah(i + 1);
                  return T('simpanan.massal', { batch_id: ctx.st.batch, potongan: i, tanggal: umum.tanggal, sumber_dana: umum.sumber_dana, keterangan: umum.keterangan, persetujuan_lengkap: umum.persetujuan_lengkap, item: p }, { diam: true, batasMs: 120000 }).then(function (r) {
                    hasil.anggota += r.anggota || p.length; hasil.total += r.total || 0; hasil.kwitansi = hasil.kwitansi.concat(r.kwitansi || []); (r.bukti || []).forEach(function (b) { hasil.bukti[b] = 1; });
                  });
                });
              });
              rantai.then(function () {
                pr.langkah(langkah.length - 1); setTimeout(function () { pr.selesai(); }, 260);
                btn.classList.remove('memuat');
                var batch = ctx.st.batch; ctx.st.batch = null; ctx.st.isi = {}; ctx.st.selesai = 1; ctx.st.ket = '';
                var bukti = Object.keys(hasil.bukti), tot = total;
                var m = UI.modal({
                  judul: 'Setoran massal selesai', sempit: true, ikon: '<span class="ikon-kotak sukses">' + ik('circle-check') + '</span>',
                  isi: '<div class="tengah"><div style="font:700 1.75rem var(--font-heading)" class="uang">' + e(F.rupiah(tot)) + '</div><p class="kecil redup" style="margin-top:6px">' + e(item.length) + ' anggota · ' + e(hasil.kwitansi.length) + ' kwitansi<br>Bukti jurnal: <span class="angka">' + e(bukti.slice(0, 3).join(', ') + (bukti.length > 3 ? ' +' + (bukti.length - 3) : '')) + '</span></p><p class="mini samar" style="margin-top:8px">Batch ' + e(batch) + '</p></div>',
                  kaki: '<button class="btn" data-a="lihat">' + ik('list') + 'Lihat daftar</button><button class="btn primer" data-a="cetak">' + ik('printer') + 'Cetak semua kwitansi</button>',
                  saatTutup: function () { R.muatUlang(); }
                });
                m.aksi({
                  lihat: function () { m.tutup(); R.ke('simpanan?jenis=wajib'); },
                  cetak: function (b) { UI.kerja(b, function () { return Cetak.massal(hasil.kwitansi); }).catch(function () { }); }
                });
              }).catch(function (er) {
                pr.gagal(); btn.classList.remove('memuat');
                var bermasalah = er && er.fields && er.fields.baris;
                if (bermasalah) bermasalah.forEach(function (g) { var tr = tb.querySelector('tr[data-id="' + g.anggota_id + '"]'); if (tr) { tr.classList.add('salah-baris'); tr.title = g.pesan; } });
                var ok = hasil.anggota;
                UI.galat({ message: (ok ? ok + ' anggota sudah terbukukan. ' : '') + (er.message || 'Proses gagal.') + (ok ? ' Tekan Proses Setoran lagi untuk melanjutkan sisanya — bagian yang sudah tersimpan tidak akan dobel.' : '') });
                if (bermasalah && bermasalah[0]) { var t0 = tb.querySelector('tr[data-id="' + bermasalah[0].anggota_id + '"]'); if (t0) t0.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
              });
            });
          }
        });
      });
    }
  });
})(window, document);
