/* =====================================================================
 * SIM KDKMP — js/ui.js
 * Komponen bersama halaman: format HTML aman (semua data di-escape), badge,
 * avatar inisial, input Rupiah, kotak PIN, pemilih anggota, menu ⋯, grafik
 * SVG buatan sendiri (tanpa pustaka chart), paginasi, unduh/salin.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  SIM.siapkan();                                   // modul bersama (format, tema, dokumen) siap sebelum dipakai
  var F = SIM.F, e = MR.U.e;
  var X = W.X = {};
  X.e = e; X.ik = function (n, k) { return W.ikon(n, k); };
  X.rp = function (n) { return '<span class="uang">' + e(F.rupiah(n)) + '</span>'; };
  X.rpTanda = function (n) { var v = Number(n) || 0; return '<span class="uang ' + (v > 0 ? 'nilai-masuk' : v < 0 ? 'nilai-keluar' : '') + '">' + (v > 0 ? '+ ' : v < 0 ? '− ' : '') + e(F.rupiah(Math.abs(v))) + '</span>'; };
  X.tgl = function (iso, g) { return '<span class="angka">' + e(F.tanggal(iso, g)) + '</span>'; };
  X.ringkas = function (n) { var a = Math.abs(n), s = n < 0 ? '-' : ''; if (a >= 1e9) return s + (a / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + ' M'; if (a >= 1e6) return s + (a / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + ' jt'; if (a >= 1e3) return s + Math.round(a / 1e3) + ' rb'; return s + a; };
  X.avatar = function (nama, k) { return '<span class="avatar' + (k ? ' ' + k : '') + '" aria-hidden="true">' + e(F.inisial(nama)) + '</span>'; };
  var STATUS = { sah: ['sukses', 'Sah'], posted: ['sukses', 'Terposting'], aktif: ['sukses', 'Aktif'], tersimpan: ['utama', 'Tersimpan'], draf: ['peringatan', 'Draf'], nonaktif: ['bahaya', 'Nonaktif'], dibatalkan: ['bahaya', 'Dibatalkan'], dihapus: ['bahaya', 'Dihapus'], arsip: ['', 'Arsip'], diganti: ['', 'Diganti'] };
  X.status = function (s, label) { var m = STATUS[s] || ['', s]; return '<span class="badge ' + m[0] + '">' + e(label || m[1]) + '</span>'; };
  X.sumber = function (s) { return s ? '<span class="badge utama">' + (s === 'bank' ? 'Bank' : 'Kas') + '</span>' : '<span class="samar">—</span>'; };
  X.pct = function (n, teks) { if (n === null || n === undefined || !isFinite(n)) return ''; var naik = n >= 0; return '<span class="pct ' + (naik ? 'naik' : 'turun') + '">' + X.ik(naik ? 'trending-up' : 'trending-down') + (naik ? '+' : '') + e(F.persen(n)) + '</span>' + (teks ? '<span>' + e(teks) + '</span>' : ''); };
  X.rid = function () { return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); };
  X.hariIni = function () { return (Sesi.boot && Sesi.boot.hari_ini) || new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); };
  X.peran = function () { return Sesi.me ? Sesi.me.role : ''; };
  X.tahap = function (judul, tahap, fitur, sub) {
    return '<div class="kepala-hal"><div class="judul"><h1>' + e(judul) + '</h1><p>' + e(sub || 'Modul ini dibangun pada Tahap ' + tahap + ' sesuai rencana bertahap.') + '</p></div></div>' +
      '<div class="kartu tahap-kartu masuk"><span class="ikon-kotak" style="width:56px;height:56px;border-radius:50%;margin:0 auto">' + X.ik('layers', 'besar') + '</span><h2 style="margin-top:14px">Disiapkan di Tahap ' + tahap + '</h2>' +
      '<p class="redup" style="margin-top:6px">Struktur data sudah tersedia di database, sehingga modul ini dapat dipasang tanpa migrasi ulang.</p><ul>' + fitur.map(function (f) { return '<li>' + X.ik('circle-check') + '<span>' + e(f) + '</span></li>'; }).join('') + '</ul></div>';
  };
  X.paginasi = function (total, hal, per) {
    var n = Math.max(1, Math.ceil(total / per)); if (n <= 1) return '';
    var dari = Math.max(1, Math.min(hal - 2, n - 4)), s = '<div class="halaman-nav">';
    s += '<button class="btn kecil" data-a="hal" data-h="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">' + X.ik('chevron-left', 'kecil') + '</button>';
    for (var i = dari; i <= Math.min(n, dari + 4); i++) s += '<button class="btn kecil ' + (i === hal ? 'primer' : '') + '" data-a="hal" data-h="' + i + '">' + i + '</button>';
    return s + '<button class="btn kecil" data-a="hal" data-h="' + (hal + 1) + '"' + (hal >= n ? ' disabled' : '') + ' aria-label="Berikutnya">' + X.ik('chevron-right', 'kecil') + '</button></div>';
  };
  X.fld = function (k, label, input, o) { o = o || {}; return '<div class="fld ' + (o.l || '') + '" data-k="' + k + '"><label for="f-' + k + '">' + e(label) + (o.wajib ? ' <span class="wajib">*</span>' : '') + '</label>' + input + (o.bantu ? '<span class="bantu">' + o.bantu + '</span>' : '') + '<span class="galat"></span></div>'; };
  X.inp = function (k, v, o) { o = o || {}; return '<input class="inp' + (o.uang ? ' uang-inp' : '') + '" id="f-' + k + '" name="' + k + '" type="' + (o.type || 'text') + '" value="' + e(v == null ? '' : (o.uang ? F.ribuan(v || 0) : v)) + '"' + (o.uang || o.angka ? ' inputmode="numeric"' : '') + (o.ph ? ' placeholder="' + e(o.ph) + '"' : '') + (o.max ? ' maxlength="' + o.max + '"' : '') + (o.ro ? ' readonly' : '') + (o.attr || '') + '>'; };
  X.uangInp = function (k, v, o) { return '<div class="grup-inp"><span class="awalan">Rp</span>' + X.inp(k, v || '', Object.assign({ uang: true, ph: '0' }, o || {})) + '</div>'; };
  X.sel = function (k, opsi, v, attr) { return '<select class="inp" id="f-' + k + '" name="' + k + '"' + (attr || '') + '>' + opsi.map(function (o) { o = Array.isArray(o) ? o : [o, o]; return '<option value="' + e(o[0]) + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + e(o[1]) + '</option>'; }).join('') + '</select>'; };
  X.segmen = function (nama, opsi, v) { return '<div class="segmen" data-segmen="' + nama + '">' + opsi.map(function (o) { return '<button type="button" data-v="' + e(o[0]) + '" class="' + (String(o[0]) === String(v) ? 'aktif' : '') + '">' + e(o[1]) + '</button>'; }).join('') + '</div><input type="hidden" name="' + nama + '" value="' + e(v) + '">'; };
<<<<<<< HEAD
  X.segmenNilai = function (nama, opsi, v) { return X.segmen(nama, opsi, v == null ? '' : v); };   // X.segmen sudah membawa input tersembunyi (satu saja, agar pilihan terbaca)
=======
  X.segmenNilai = function (nama, opsi, v) { return X.segmen(nama, opsi, v) + '<input type="hidden" name="' + nama + '" value="' + e(v == null ? '' : v) + '">'; };
>>>>>>> 4bff4c1d8b44685f6ceb069f075bea21ee2c111b
  X.saklar = function (nama, cek, label) { return '<label class="saklar"><input type="checkbox" name="' + nama + '"' + (cek ? ' checked' : '') + '><span class="jalur"></span><span>' + e(label) + '</span></label>'; };
  /* baca semua isian bernama dalam wadah; input Rupiah dibaca sebagai angka */
  X.baca = function (wadah) {
    var o = {};
    MR.qsa('[name]', wadah).forEach(function (el) {
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.classList.contains('uang-inp') ? F.bulat(el.value) : el.value;
    });
    return o;
  };
  /* perilaku global: input Rupiah berpemisah ribuan, segmen */
  D.addEventListener('input', function (ev) {
    var t = ev.target; if (!t.classList || !t.classList.contains('uang-inp')) return;
    var dariKanan = t.value.length - (t.selectionStart || 0), d = t.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    t.value = d ? F.ribuan(Number(d)) : ''; try { var pos = Math.max(0, t.value.length - dariKanan); t.setSelectionRange(pos, pos); } catch (x) { }
  });
  D.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-segmen] button'); if (!b) return;
    var g = b.parentNode; MR.qsa('button', g).forEach(function (x) { x.classList.toggle('aktif', x === b); });
    var h = g.nextElementSibling; if (h && h.type === 'hidden') { h.value = b.dataset.v; h.dispatchEvent(new Event('change', { bubbles: true })); }
  });

  /* ---------- kotak PIN 6 digit ---------- */
  X.pinHtml = function (nama, label) { return '<div class="pin-kotak" data-pin="' + nama + '" role="group" aria-label="' + e(label || 'PIN 6 digit') + '">' + [0, 1, 2, 3, 4, 5].map(function (i) { return '<input inputmode="numeric" autocomplete="off" maxlength="1" aria-label="Digit ' + (i + 1) + '">'; }).join('') + '</div>'; };
  X.pin = function (wadah, saatLengkap) {
    var ins = MR.qsa('input', wadah);
    ins.forEach(function (inp, i) {
      inp.addEventListener('input', function () {
        var v = inp.value.replace(/\D/g, '');
        if (v.length > 1) { v.split('').slice(0, 6 - i).forEach(function (c, j) { ins[i + j].value = c; }); var n = Math.min(5, i + v.length); ins[n].focus(); }
        else { inp.value = v; if (v && i < 5) ins[i + 1].focus(); }
        wadah.classList.remove('salah');
        if (api.nilai().length === 6 && saatLengkap) saatLengkap();
      });
      inp.addEventListener('keydown', function (ev) {
        if (ev.key === 'Backspace' && !inp.value && i > 0) { ins[i - 1].value = ''; ins[i - 1].focus(); ev.preventDefault(); }
        else if (ev.key === 'ArrowLeft' && i > 0) ins[i - 1].focus(); else if (ev.key === 'ArrowRight' && i < 5) ins[i + 1].focus();
      });
      inp.addEventListener('focus', function () { inp.select(); });
    });
    var api = {
      nilai: function () { return ins.map(function (x) { return x.value; }).join(''); },
      kosongkan: function () { ins.forEach(function (x) { x.value = ''; }); }, fokus: function () { ins[0].focus(); },
      salah: function () { wadah.classList.remove('salah'); void wadah.offsetWidth; wadah.classList.add('salah'); api.kosongkan(); api.fokus(); },
      tampil: function (y) { wadah.classList.toggle('tampil', y); }
    };
    return api;
  };
  /* PIN awal/reset: ditampilkan SEKALI (FR-3.5) */
  X.pinSekali = function (judul, d) {
    var m = MR.UI.modal({ judul: judul, sub: 'PIN baru untuk: <b>' + e(d.nama || '') + '</b>', sempit: true,
      isi: '<div class="banner peringatan" style="margin-bottom:16px">' + X.ik('info') + '<div class="tumbuh">PIN hanya ditampilkan sekali dan wajib diganti saat login pertama. Catat atau cetak sekarang.</div></div>' +
        '<div class="pin-tampil">' + String(d.pin).split('').map(function (c) { return '<span>' + e(c) + '</span>'; }).join('') + '</div>' +
        '<dl class="daftar-def" style="margin-top:18px"><dt>Identitas login</dt><dd class="angka">' + e(d.identitas || '') + '</dd></dl>',
      kaki: '<button class="btn" data-a="cetak">' + X.ik('printer') + 'Cetak</button><button class="btn primer" data-a="salin">' + X.ik('copy') + 'Salin</button>', tanpaTutupLuar: true });
    m.aksi({
      salin: function () { X.salin('Identitas: ' + d.identitas + '\nPIN awal: ' + d.pin + '\nGanti PIN saat login pertama.').then(function () { MR.UI.toast('PIN disalin.', 'ok'); }); },
      cetak: function () { var w = W.open('', '_blank', 'width=420,height=520'); if (!w) return; w.document.write('<html><head><title>PIN awal</title></head><body style="font-family:Arial;padding:24px"><h3>' + e(SIM.SETELAN_BAWAAN.profil.nama_singkat) + '</h3><p>Nama: <b>' + e(d.nama) + '</b><br>Identitas: <b>' + e(d.identitas) + '</b></p><p style="font-size:28px;letter-spacing:10px"><b>' + e(d.pin) + '</b></p><p>PIN wajib diganti saat login pertama. Jangan bagikan kepada siapa pun.</p></body></html>'); w.document.close(); w.print(); }
    });
    return m;
  };

  /* ---------- menu ⋯ (pop) ---------- */
  var popAktif = null;
  X.pop = function (tombol, item) {
    X.tutupPop();
    var el = D.createElement('div'); el.className = 'pop'; el.setAttribute('role', 'menu');
    el.innerHTML = item.map(function (x, i) { return x === '-' ? '<hr>' : '<button type="button" data-i="' + i + '" class="' + (x.bahaya ? 'bahaya' : '') + '" role="menuitem">' + (x.ikon ? X.ik(x.ikon, 'kecil') : '') + e(x.label) + '</button>'; }).join('');
    D.body.appendChild(el);
    var r = tombol.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight;
    el.style.left = Math.max(12, Math.min(W.innerWidth - w - 12, r.right - w)) + 'px';
    el.style.top = (r.bottom + h + 8 > W.innerHeight ? Math.max(12, r.top - h - 6) : r.bottom + 6) + 'px';
    requestAnimationFrame(function () { el.classList.add('buka'); });
    el.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-i]'); if (!b) return; X.tutupPop(); var x = item[+b.dataset.i]; if (x && x.fn) x.fn(); });
    popAktif = el; setTimeout(function () { var f = el.querySelector('button'); if (f && !MR.U.hp()) f.focus(); }, 30);
  };
  X.tutupPop = function () { if (!popAktif) return false; var el = popAktif; popAktif = null; el.classList.remove('buka'); setTimeout(function () { el.remove(); }, 160); return true; };
  MR.tutupPop = X.tutupPop;
  D.addEventListener('click', function (ev) { if (popAktif && !popAktif.contains(ev.target) && !ev.target.closest('[data-pop]')) X.tutupPop(); }, true);
  W.addEventListener('scroll', function () { X.tutupPop(); }, { passive: true });

  /* ---------- pemilih anggota (combobox dengan pencarian server) ---------- */
  X.pemilihAnggota = function (wadah, o) {
    o = o || {};
    wadah.innerHTML = '<div class="grup-inp">' + X.ik('search') + '<input class="inp" type="search" placeholder="Cari nama atau nomor anggota…" autocomplete="off" role="combobox" aria-expanded="false"></div><div class="pop" style="position:absolute;display:none"></div>';
    wadah.style.position = 'relative';
    var inp = wadah.querySelector('input'), daftar = wadah.querySelector('.pop'), hasil = [], sorot = 0, dipilih = null;
    function gambar() {
      daftar.innerHTML = hasil.length ? hasil.map(function (a, i) { return '<button type="button" data-i="' + i + '" class="' + (i === sorot ? 'aktif' : '') + '" style="' + (i === sorot ? 'background:var(--fill-hover)' : '') + '">' + X.avatar(a.nama) + '<span class="tumpuk" style="min-width:0"><b class="potong">' + e(a.nama) + '</b><small class="redup angka">' + e(a.no_anggota) + (a.status !== 'aktif' ? ' · nonaktif' : '') + '</small></span></button>'; }).join('') : '<div class="redup kecil" style="padding:10px">Tidak ada anggota yang cocok.</div>';
      daftar.style.display = 'block'; daftar.style.left = '0'; daftar.style.right = '0'; daftar.style.top = 'calc(100% + 4px)'; daftar.style.position = 'absolute'; daftar.classList.add('buka'); daftar.style.maxHeight = '300px'; daftar.style.overflowY = 'auto'; inp.setAttribute('aria-expanded', 'true');
    }
    function tutup() { daftar.style.display = 'none'; inp.setAttribute('aria-expanded', 'false'); }
    function pilih(a) { dipilih = a; inp.value = a.nama + ' · ' + a.no_anggota; tutup(); if (o.saatPilih) o.saatPilih(a); }
    var urut = 0, cari = MR.U.debounce(function () { var n = ++urut, kata = inp.value.trim(); Q('anggota.cari', { q: kata, aktif: o.aktif !== false, batas: 10 }).then(function (r) { if (n !== urut || dipilih) return; hasil = r; sorot = 0; if (D.activeElement === inp) gambar(); }).catch(function () { }); }, 220);   // hasil lama yang datang terlambat diabaikan
    inp.addEventListener('input', function () {   // saring hasil yang ada seketika, lalu ganti dengan hasil server
      dipilih = null; urut++; var k = inp.value.trim().toLowerCase();   // batalkan hasil permintaan sebelumnya
      if (hasil.length) { hasil = hasil.filter(function (a) { return (a.nama + ' ' + a.no_anggota).toLowerCase().indexOf(k) >= 0; }); sorot = 0; if (hasil.length) gambar(); else tutup(); }
      cari();
    });
    inp.addEventListener('focus', function () { if (!dipilih) cari(); });
    inp.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { sorot = Math.min(hasil.length - 1, sorot + 1); gambar(); ev.preventDefault(); }
      else if (ev.key === 'ArrowUp') { sorot = Math.max(0, sorot - 1); gambar(); ev.preventDefault(); }
      else if (ev.key === 'Enter' && hasil[sorot] && daftar.style.display !== 'none') { pilih(hasil[sorot]); ev.preventDefault(); }
      else if (ev.key === 'Escape') { tutup(); ev.stopPropagation(); }
    });
    daftar.addEventListener('mousedown', function (ev) { var b = ev.target.closest('button[data-i]'); if (b) { ev.preventDefault(); pilih(hasil[+b.dataset.i]); } });
    inp.addEventListener('blur', function () { setTimeout(tutup, 150); });
    if (o.awal) pilih(o.awal);
    return { nilai: function () { return dipilih; }, fokus: function () { inp.focus(); }, setel: pilih };
  };

  /* ---------- grafik SVG ---------- */
  X.grafikBatang = function (data, o) {
    o = o || {}; var W2 = Math.max(280, Math.round(o.lebar || 600)), H = o.tinggi || 240, kiri = 46, bawah = 26, atas = 30, maks = 1;
    data.forEach(function (d) { maks = Math.max(maks, d.a || 0, d.b || 0); });
    var langkah = Math.pow(10, Math.floor(Math.log10(maks))), m = Math.ceil(maks / langkah) * langkah; if (m / maks > 2.2) m = Math.ceil(maks / (langkah / 2)) * (langkah / 2);
    var tinggi = H - bawah - atas, lebarGrup = (W2 - kiri) / data.length, bw = Math.min(18, lebarGrup / 3.2), s = '';
    for (var g = 0; g <= 3; g++) { var y = atas + tinggi - tinggi * g / 3; s += '<line x1="' + kiri + '" x2="' + W2 + '" y1="' + y + '" y2="' + y + '" stroke="var(--border-color)" stroke-dasharray="' + (g ? '3 4' : '') + '"/><text x="' + (kiri - 8) + '" y="' + (y + 4) + '" text-anchor="end">' + e(X.ringkas(m * g / 3)) + '</text>'; }
    data.forEach(function (d, i) {
      var cx = kiri + lebarGrup * i + lebarGrup / 2, sorot = i === (o.sorot == null ? data.length - 1 : o.sorot);
      var ha = tinggi * (d.a || 0) / m, hb = tinggi * (d.b || 0) / m;
      s += '<rect class="batang" style="animation-delay:' + (i * 50) + 'ms" x="' + (cx - bw - 2) + '" y="' + (atas + tinggi - ha) + '" width="' + bw + '" height="' + Math.max(ha, 1.5) + '" rx="' + Math.min(5, bw / 2) + '" fill="var(' + (sorot ? '--chart-1' : '--chart-2') + ')"><title>' + e(d.label + ' · Masuk ' + F.rupiah(d.a)) + '</title></rect>';
      s += '<rect class="batang" style="animation-delay:' + (i * 50 + 30) + 'ms" x="' + (cx + 2) + '" y="' + (atas + tinggi - hb) + '" width="' + bw + '" height="' + Math.max(hb, 1.5) + '" rx="' + Math.min(5, bw / 2) + '" fill="var(' + (sorot ? '--chart-5' : '--chart-6') + ')"><title>' + e(d.label + ' · Keluar ' + F.rupiah(d.b)) + '</title></rect>';
      s += '<text x="' + cx + '" y="' + (H - 6) + '" text-anchor="middle" style="' + (sorot ? 'font-weight:700;fill:var(--text-primary)' : '') + '">' + e(d.label) + '</text>';
      if (sorot && d.a) { var lbl = 'Rp ' + X.ringkas(d.a), lw = lbl.length * 6.4 + 14, ly = Math.max(2, atas + tinggi - ha - 26); s += '<rect x="' + (cx - bw - 2 + bw / 2 - lw / 2) + '" y="' + ly + '" width="' + lw + '" height="20" rx="10" fill="var(--color-primary)"/><text class="label-sorot" x="' + (cx - 2 - bw / 2) + '" y="' + (ly + 14) + '" text-anchor="middle">' + e(lbl) + '</text>'; }
    });
    return '<svg class="grafik" viewBox="0 0 ' + W2 + ' ' + H + '" role="img" aria-label="' + e(o.label || 'Grafik') + '">' + s + '</svg>';
  };
  X.cincin = function (persen, judul, sub) {
    var r = 52, k = 2 * Math.PI * r, v = persen == null ? 0 : Math.max(0, Math.min(100, persen));
    return '<div class="cincin-grafik"><svg viewBox="0 0 132 132"><circle class="jalur" cx="66" cy="66" r="' + r + '"/><circle class="busur" cx="66" cy="66" r="' + r + '" stroke-dasharray="' + k.toFixed(1) + '" stroke-dashoffset="' + k.toFixed(1) + '" data-akhir="' + (k * (1 - v / 100)).toFixed(1) + '"/></svg>' +
      '<div class="isi-cincin"><b>' + (persen == null ? '—' : e(F.persen(persen, persen >= 100 ? 0 : 1))) + '</b><span>' + e(sub || '') + '</span></div></div>';
  };
  X.isiCincin = function (wadah) { MR.qsa('.busur[data-akhir]', wadah).forEach(function (b) { requestAnimationFrame(function () { requestAnimationFrame(function () { b.style.strokeDashoffset = b.dataset.akhir; }); }); }); };
  X.donat = function (items) {
    var tot = items.reduce(function (a, b) { return a + b.nilai; }, 0) || 1, r = 50, k = 2 * Math.PI * r, off = 0, s = '';
    items.forEach(function (it, i) { var p = it.nilai / tot, len = k * p; s += '<circle cx="66" cy="66" r="' + r + '" fill="none" stroke="var(--chart-' + (i % 6 + 1) + ')" stroke-width="20" stroke-dasharray="' + Math.max(0, len - 2).toFixed(1) + ' ' + k.toFixed(1) + '" stroke-dashoffset="' + (-off).toFixed(1) + '"><title>' + e(it.label + ' ' + F.persen(p * 100)) + '</title></circle>'; off += len; });
    return '<svg viewBox="0 0 132 132" style="width:132px;height:132px;transform:rotate(-90deg)" role="img" aria-label="Komposisi">' + s + '</svg>';
  };
  X.garis = function (seri, label, o) {
    o = o || {}; var W2 = Math.max(280, Math.round(o.lebar || 560)), H = o.tinggi || 200, kiri = 8, bawah = 24, atas = 12, maks = 1, min = Infinity;
    seri.forEach(function (s) { s.nilai.forEach(function (v) { maks = Math.max(maks, v); min = Math.min(min, v); }); });
    min = Math.max(0, min - (maks - min) * .25); var t = H - bawah - atas, lx = (W2 - kiri * 2) / Math.max(1, label.length - 1), out = '';
    [0, .5, 1].forEach(function (g) { var y = atas + t * g; out += '<line x1="0" x2="' + W2 + '" y1="' + y + '" y2="' + y + '" stroke="var(--border-color)" stroke-dasharray="3 4"/>'; });
    seri.forEach(function (s, si) {
      var pts = s.nilai.map(function (v, i) { return [kiri + lx * i, atas + t - t * (v - min) / Math.max(1, maks - min)]; });
      out += '<path class="garis-seri" d="M' + pts.map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' L') + '" fill="none" stroke="var(--chart-' + (s.warna || si + 1) + ')" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>';
      var u = pts[pts.length - 1]; out += '<circle cx="' + u[0] + '" cy="' + u[1] + '" r="3.5" fill="var(--bg-surface)" stroke="var(--chart-' + (s.warna || si + 1) + ')" stroke-width="2"/>';
    });
    label.forEach(function (l, i) { out += '<text x="' + (kiri + lx * i) + '" y="' + (H - 4) + '" text-anchor="' + (i === 0 ? 'start' : i === label.length - 1 ? 'end' : 'middle') + '">' + e(l) + '</text>'; });
    return '<svg class="grafik" viewBox="0 0 ' + W2 + ' ' + H + '" role="img" aria-label="' + e(o.label || 'Grafik garis') + '">' + out + '</svg>';
  };

  /* ---------- kerangka halaman & penyaring (filter tanpa kedip: isi lama meredup, posisi gulir tetap) ---------- */
  X.kepala = function (judul, sub, aksi, remah) {
    return '<div class="kepala-hal"><div class="judul">' + (remah ? '<div class="remah">' + remah + '</div>' : '') + '<h1>' + e(judul) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (aksi ? '<div class="aksi">' + aksi + '</div>' : '') + '</div>';
  };
  X.qs = function (o) { var s = Object.keys(o).filter(function (k) { return o[k] !== '' && o[k] != null && o[k] !== false; }).map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(o[k]); }).join('&'); return s ? '?' + s : ''; };
  X.saring = function (ctx, patch, hapus) {
    var q = Object.assign({}, ctx.q, patch || {}); (hapus || []).forEach(function (k) { delete q[k]; });
    if (!patch || !('hal' in patch)) delete q.hal;
    history.replaceState(null, '', '#/' + ctx.id + (ctx.arg.length ? '/' + ctx.arg.join('/') : '') + X.qs(q));
    MR.Router.tampilkan({ diam: true, bingkai: true });
  };
  X.cari = function (ph, v) { return '<div class="grup-inp">' + X.ik('search') + '<input class="inp" type="search" data-f="q" placeholder="' + e(ph) + '" value="' + e(v || '') + '" autocomplete="off" enterkeyhint="search"></div>'; };
  /* pasang kolom cari + pilihan penyaring ([data-f] select) + paginasi pada halaman */
  X.pasangSaring = function (ctx) {
    var inp = ctx.el.querySelector('[data-f=q]');
    if (inp) {
      var kirim = MR.U.debounce(function () { ctx.st.fokusCari = inp.selectionStart; X.saring(ctx, { q: inp.value.trim() }); }, 320);
      inp.addEventListener('input', kirim);
      if (ctx.st.fokusCari != null) { var pos = ctx.st.fokusCari; ctx.st.fokusCari = null; ctx.nanti(function () { inp.focus(); try { inp.setSelectionRange(pos, pos); } catch (x) { } }); }
    }
    ctx.on('change', 'select[data-f]', function (s) { var p = {}; p[s.dataset.f] = s.value; X.saring(ctx, p); });
    ctx.on('click', '[data-a=hal]', function (b) { if (!b.disabled) { X.saring(ctx, { hal: b.dataset.h }); W.scrollTo({ top: 0, behavior: 'smooth' }); } });
  };
  X.pilihan = function (k, opsi, v, label) { return '<select class="inp" data-f="' + k + '" aria-label="' + e(label || k) + '">' + opsi.map(function (o) { return '<option value="' + e(o[0]) + '"' + (String(o[0]) === String(v || '') ? ' selected' : '') + '>' + e(o[1]) + '</option>'; }).join('') + '</select>'; };
  X.bulanOpsi = function (n, kosong) { var ini = X.hariIni().slice(0, 7), o = [['', kosong || 'Semua bulan']]; for (var i = 0; i < (n || 12); i++) { var p = SIM.F.tambahBulan(ini, -i); o.push([p, SIM.F.periodeLabel(p, true)]); } return o; };
  /* ---------- rentang periode laporan (tahun buku mengikuti Pengaturan) ---------- */
  X.tahunBuku = function (tgl) {
    var tb = (Sesi.boot && Sesi.boot.tahun_buku) || {}, awal = tb.awal || '01-01', y = Number(tgl.slice(0, 4)), th = awal === '01-01' || tgl.slice(5, 10) >= awal ? y : y - 1;
    return { tahun: th, mulai: th + '-' + awal, selesai: (awal === '01-01' ? th : th + 1) + '-' + (tb.akhir || '12-31') };
  };
  X.presetRentang = function (k) {
    var h = X.hariIni(), per = h.slice(0, 7), tb = X.tahunBuku(h), mulai = ((Sesi.boot && Sesi.boot.tahun_buku) || {}).tanggal_mulai || '';
    function klip(r) { if (mulai && r.dari < mulai && r.sampai >= mulai) r.dari = mulai; return r; }
    if (k === 'tahun') return klip({ dari: tb.mulai, sampai: h < tb.selesai ? h : tb.selesai });
    if (k === 'tahunLalu') { var l = X.tahunBuku(F.tambahHari(tb.mulai, -1)); return klip({ dari: l.mulai, sampai: l.selesai }); }
    if (k === 'lalu') { var pl = F.tambahBulan(per, -1); return klip({ dari: pl + '-01', sampai: F.tambahHari(per + '-01', -1) }); }
    if (k === 'triwulan') { var q = Math.floor((Number(h.slice(5, 7)) - 1) / 3) * 3 + 1; return klip({ dari: h.slice(0, 4) + '-' + ('0' + q).slice(-2) + '-01', sampai: h }); }
    return klip({ dari: per + '-01', sampai: h });
  };
  X.barRentang = function (d, presets) {
    presets = presets || [['tahun', 'Tahun buku ini'], ['triwulan', 'Triwulan ini'], ['bulan', 'Bulan ini'], ['tahunLalu', 'Tahun lalu']];
    var aktif = presets.filter(function (x) { var r = X.presetRentang(x[0]); return r.dari === d.dari && r.sampai === d.sampai; })[0];
    return '<div class="segmen" data-preset>' + presets.map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (aktif && aktif[0] === x[0] ? 'aktif' : '') + '">' + e(x[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="rentang-tgl"><input class="inp" type="date" data-tgl="dari" value="' + e(d.dari) + '" aria-label="Dari tanggal" style="width:auto"><span class="redup">–</span><input class="inp" type="date" data-tgl="sampai" value="' + e(d.sampai) + '" aria-label="Sampai tanggal" style="width:auto"></div>';
  };
  X.pasangRentang = function (ctx) {
    ctx.on('click', '[data-preset] button', function (b) { X.saring(ctx, X.presetRentang(b.dataset.v)); });
    ctx.on('change', '[data-tgl]', function (i) { if (!i.value) return; var o = {}; o[i.dataset.tgl] = i.value; X.saring(ctx, o); });
  };
  /* tabel laporan keuangan (judul / pos / sub / total; negatif dalam kurung) */
  X.tabelLap = function (baris, o) {
    o = o || {};
    return '<div class="tabel-wadah"><table class="tabel tabel-lap"><thead><tr><th>' + e(o.kolom || 'Pos') + '</th><th class="uang">Rupiah</th></tr></thead><tbody>' + baris.map(function (r) {
      if (r.k === 'judul') return '<tr class="jdl"><td colspan="2">' + e(r.label) + '</td></tr>';
      var klik = o.klik && r.kode ? ' class="klik" data-kode="' + e(r.kode) + '"' : '';
      return '<tr' + (r.k ? ' class="' + r.k + '"' : klik) + '><td' + (r.k ? '' : ' class="pos"') + '>' + e(r.label) + (r.rincian && r.rincian.length > 1 ? '<small class="redup" style="display:block">' + r.rincian.map(function (x) { return e(x.label) + ' ' + e(F.rupiah(x.nilai)); }).join(' · ') + '</small>' : '') + '</td>' +
        '<td class="uang' + (r.nilai < 0 ? ' negatif' : '') + '">' + (r.nilai == null ? '' : e(F.akun(r.nilai))) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  };
  X.nomorWa = function (hp) { var d = String(hp || '').replace(/\D/g, ''); if (!d) return ''; if (d.charAt(0) === '0') d = '62' + d.slice(1); return d; };
  X.wa = function (hp, teks) { W.open('https://wa.me/' + X.nomorWa(hp) + '?text=' + encodeURIComponent(teks), '_blank', 'noopener'); };

  /* ---------- utilitas ---------- */
  X.salin = function (teks) { if (navigator.clipboard && W.isSecureContext) return navigator.clipboard.writeText(teks); var t = D.createElement('textarea'); t.value = teks; D.body.appendChild(t); t.select(); try { D.execCommand('copy'); } catch (x) { } t.remove(); return Promise.resolve(); };
  X.unduhBase64 = function (b64, nama, mime) {
    var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([arr], { type: mime || 'application/pdf' })), a = D.createElement('a'); a.href = url; a.download = nama; D.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000); return url;
  };
  X.blobUrl = function (b64, mime) { var bin = atob(b64), arr = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([arr], { type: mime || 'application/pdf' })); };
  var skrip = {};
  X.muatSkrip = function (src) { if (skrip[src]) return skrip[src]; skrip[src] = new Promise(function (ok, gagal) { var s = D.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete skrip[src]; gagal(new Error('Gagal memuat ' + src)); }; D.head.appendChild(s); }); return skrip[src]; };
  X.urlApp = function () { return location.href.replace(/#.*$/, ''); };
  /* kompres gambar di peramban (KTP: maks. sisi 1600 px, JPEG ±300 KB; thumbnail 320 px) */
  X.kompres = function (berkas, sisi, kualitas) {
    return new Promise(function (ok, gagal) {
      var r = new FileReader(); r.onerror = gagal; r.onload = function () {
        var img = new Image(); img.onerror = function () { gagal(new Error('Berkas bukan gambar yang valid.')); }; img.onload = function () {
          var s = Math.min(1, sisi / Math.max(img.width, img.height)), c = D.createElement('canvas'); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          ok(c.toDataURL('image/jpeg', kualitas || .82));
        }; img.src = r.result;
      }; r.readAsDataURL(berkas);
    });
  };
})(window, document);
