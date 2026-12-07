/**
 * Logbook keamanan (Avsec) — 3 menu sesuai format Drive "DOKUMEN KEAMANAN" Cabang Tarakan:
 *  1. Logbook harian petugas keamanan  (LOG BOOK PETUGAS KEAMANAN — lembar Tower & lembar APP)   → sec_daily_logs
 *  2. Checklist harian HHMD            (CHECK LIST PENGUJIAN HARIAN HHMD PADA KONDISI NORMAL)     → sec_hhmd_daily
 *  3. Logbook prohibited items         (LOG BOOK PROHIBITED)                                       → sec_pi_logs
 * Satu data = satu lembar (tanggal × shift × lokasi). Cetak per lembar atau sebulan penuh (satu lembar per halaman).
 */
(() => {
  const { h, sb, check, state, can, today, fmtDate, BULAN, toast, modal, addMonths } = KKS;
  const { badge } = KUI;
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const pad = (n) => String(n).padStart(2, '0');
  const hariTanggal = (d) => { const x = new Date(d + 'T00:00'); return `${HARI[x.getDay()]}, ${pad(x.getDate())} ${BULAN[x.getMonth()]} ${x.getFullYear()}`; };
  const tglPanjang = (d) => { const x = new Date(d + 'T00:00'); return `${pad(x.getDate())} ${BULAN[x.getMonth()]} ${x.getFullYear()}`; };
  const jam = (t) => t ? String(t).slice(0, 5).replace(':', '.') : '';

  // Pos jaga & isian awal (dari contoh lembar November 2026)
  const POSTS = {
    TOWER: { form: 'TOWER', location: 'GEDUNG TOWER', hhmd: 'TOWER', brand: 'GARRETT',
      items: [['HT iCom', '1'], ['PC dan TV', '1'], ['Tongkat T', '1'], ['Dispenser', '1'], ['Telepon', '1'], ['Senter', '1'], ['Mirror', '1'], ['HHMD', '1'], ['AC', '1'], ['ID card Visitor dan Worker', '10 / 10']] },
    APP: { form: 'APP', location: 'GEDUNG ADMINISTRASI & APP', hhmd: 'APP', brand: 'GARRETT / SUPERWAND',
      items: [['HT iCom', '1 set'], ['Mirror', '1'], ['Tongkat T', '1'], ['Senter', '1'], ['HHMD', '1'], ['ID card Worker / Visitor', '10 pcs']] }
  };
  const postOf = (r) => r.form === 'APP' || /APP/i.test(r.location || '') ? POSTS.APP : POSTS.TOWER;
  const SHIFT_JAM = { Pagi: ['08.00', '20.00'], Malam: ['20.00', '08.00'] };
  const LOC_OPTS = [POSTS.TOWER.location, POSTS.APP.location];
  const sortSheets = (rows) => rows.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.shift === b.shift ? 0 : a.shift === 'Pagi' ? -1 : 1) || String(a.location).localeCompare(String(b.location)));

  /** Pilih pos dulu (Tower / APP) agar isian awal sesuai bentuk lembar. */
  function pickPost(title) {
    return new Promise((resolve) => {
      const m = modal({ title, body: h('div', {}, h('p', {}, 'Pilih pos jaga:'),
        h('div', { class: 'k-toolbar' }, Object.values(POSTS).map(p => h('button', { class: 'k-btn k-btn-primary', onclick: () => { m.close(); resolve(p); } }, p.location)))),
        footer: [h('button', { class: 'k-btn', onclick: () => { m.close(); resolve(null); } }, 'Batal')] });
    });
  }

  // ---------- Kop lembar ----------
  const fHead = (t1, t2) => h('div', { class: 'f-head' },
    h('div', { class: 'f-logo' }, h('img', { src: 'assets/img/logo-airnav-icon.png', alt: '' }), h('span', {}, 'AirNav Indonesia')),
    h('div', { class: 'f-title' }, t1, h('br'), t2));
  const fSign = (r) => h('div', { class: 'f-sign' },
    h('div', {}), h('div', {}), h('div', {}, `TARAKAN, ${tglPanjang(r.date)}`),
    h('div', {}, h('div', { class: 't' }, 'PETUGAS JAGA BARU'), h('div', { class: 'sp' }), h('div', { class: 'nm' }, `( ${r.officer_new || '……………………………'} )`)),
    h('div', { class: 'mid' }, h('div', { class: 't' }, 'MENGETAHUI'), h('div', { class: 't' }, 'KOMANDAN REGU'), h('div', { class: 'sp' }), h('div', { class: 'nm' }, `( ${r.commander || '……………………………'} )`)),
    h('div', {}, h('div', { class: 't' }, 'PETUGAS JAGA LAMA'), h('div', { class: 'sp' }), h('div', { class: 'nm' }, `( ${r.officer_old || '……………………………'} )`)));
  const fill = (list, n) => { const out = list.slice(0, n); while (out.length < n) out.push(null); return out; };

  // =====================================================================
  // 1. LOGBOOK HARIAN PETUGAS KEAMANAN
  // =====================================================================
  function dailySheet(r, pis) {
    const app = postOf(r).form === 'APP';
    const officers = r.officers || [], items = r.items || [], acts = r.activities || [], patrols = r.patrols || [];
    const pi = (pis || []).filter(p => p.date === r.date && p.shift === r.shift && p.location === r.location).flatMap(p => p.entries || []);
    const page = h('div', {}, fHead('LOG BOOK PETUGAS KEAMANAN', 'PERUM LPPNPI CABANG TARAKAN'),
      h('div', { class: 'f-meta' },
        h('div', {}, h('b', {}, 'SHIFT'), ': ' + (r.shift || '')),
        app ? h('div', { class: 'r' }, h('b', {}, 'PERSONIL ON DUTY'), ': ' + officers.map(o => o.name).filter(Boolean).join(', ')) : h('div', { class: 'r' }, h('b', {}, 'JAM'), ': ' + (r.time_range || '')),
        h('div', {}, h('b', {}, 'HARI/TANGGAL'), ': ' + hariTanggal(r.date)),
        h('div', { class: 'r' }, h('b', {}, 'LOKASI'), ': ' + (r.location || ''))));
    if (!app) {
      page.append(h('table', { class: 'f-tab' }, h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'NO'), h('th', { style: { width: '35%' } }, 'NAMA PETUGAS'), h('th', { style: { width: '21%' } }, 'JABATAN'), h('th', {}, 'KETERANGAN'))),
        h('tbody', {}, fill(officers, 2).map((o, i) => h('tr', {}, h('td', { class: 'n' }, i + 1), h('td', {}, o ? o.name : ''), h('td', { class: 'c' }, o ? o.position || '' : ''), h('td', { class: 'c' }, o ? o.note || '' : ''))))));
      page.append(h('table', { class: 'f-tab' }, h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'NO'), h('th', { style: { width: '35%' } }, 'NAMA BARANG'), h('th', { style: { width: '21%' } }, 'JUMLAH'), h('th', { style: { width: '14%' } }, 'KONDISI'), h('th', {}, 'KETERANGAN'))),
        h('tbody', {}, fill(items, Math.max(10, items.length)).map((o, i) => h('tr', {}, h('td', { class: 'n' }, i + 1), h('td', {}, o ? o.name : ''), h('td', { class: 'c' }, o ? o.qty || '' : ''), h('td', { class: 'c' }, o ? o.condition || '' : ''), h('td', {}, o ? o.note || '' : ''))))));
      page.append(h('table', { class: 'f-tab' }, h('thead', {}, h('tr', {}, h('th', { class: 'n', rowspan: 2 }, 'NO'), h('th', { rowspan: 2, style: { width: '13%' } }, 'JAM'), h('th', { rowspan: 2, style: { width: '21%' } }, 'NAMA/JABATAN'), h('th', { colspan: 2 }, 'PROHIBITED ITEM YANG DIBAWA'), h('th', { rowspan: 2 }, 'KETERANGAN')),
        h('tr', {}, h('th', { style: { width: '14%' } }, 'MASUK'), h('th', { style: { width: '14%' } }, 'KELUAR'))),
        h('tbody', {}, fill(pi, Math.max(4, pi.length)).map((o, i) => h('tr', {}, h('td', { class: 'n' }, i + 1), h('td', { class: 'c' }, o ? jam(o.time_in) : ''), h('td', {}, o ? o.name || '' : ''), h('td', { class: 'c' }, o ? o.item_in || '' : ''), h('td', { class: 'c' }, o ? o.item_out || '' : ''), h('td', {}, o ? o.note || '' : ''))))));
    } else {
      page.append(h('table', { class: 'f-tab' }, h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'NO'), h('th', { style: { width: '17%' } }, 'JAM'), ['APP', 'RADAR', 'LOC', 'VHF ER', 'DVOR', 'GP'].map(x => h('th', { style: { width: '7%' } }, x)), h('th', {}, 'KETERANGAN'))),
        h('tbody', {}, fill(patrols, Math.max(5, patrols.length)).map((o, i) => h('tr', {}, h('td', { class: 'n' }, i + 1), h('td', { class: 'c' }, o ? o.time || '' : ''), ['app', 'radar', 'loc', 'vhfer', 'dvor', 'gp'].map(k => h('td', { class: 'c' }, o ? o[k] || '' : '')), h('td', { class: 'c' }, o ? o.note || '' : ''))))));
    }
    // DESKRIPSI (lembar APP: daftar inventaris ditulis di bawah deskripsi, sesuai contoh)
    const lines = acts.map(a => [a.time || '', a.text || '']);
    if (app && items.length) { lines.push(['', ''], ['', '* Daftar Barang Inventaris *']); items.forEach((it, i) => lines.push(['', `${i + 1}. ${it.name}${it.qty ? ' : ' + it.qty : ''}${it.condition ? ' (' + it.condition + ')' : ''}`])); }
    page.append(h('table', { class: 'f-tab' }, h('thead', {}, h('tr', {}, h('th', { class: 'n' }, 'NO'), h('th', { style: { width: '13%' } }, 'JAM'), h('th', {}, 'DESKRIPSI'))),
      h('tbody', {}, fill(lines, Math.max(app ? 22 : 13, lines.length)).map((o, i) => h('tr', {}, h('td', { class: 'n' }, o && o[0] ? i + 1 : (o ? '' : '')), h('td', { class: 'c' }, o ? o[0] : ''), h('td', {}, o ? o[1] : ''))))));
    // nomor urut deskripsi hanya untuk baris berjam
    let n = 0; page.querySelectorAll('.f-tab:last-of-type tbody tr').forEach(tr => { if (tr.children[1].textContent) tr.children[0].textContent = ++n; });
    page.append(fSign(r));
    return page;
  }

  const dailyDef = {
    id: 'log-harian', title: 'Logbook harian petugas keamanan', table: 'sec_daily_logs', perm: 'SECLOG', domain: 'KEAMANAN', itemName: 'lembar logbook harian',
    order: ['date', false], filters: { period: 'date', status: { label: 'Lokasi', opts: LOC_OPTS, get: r => r.location } },
    evidence: { domain: 'KEAMANAN', module: 'SECLOG', period: r => r.date.slice(0, 7) }, rowLabel: r => `${r.location} ${fmtDate(r.date)} ${r.shift}`,
    intro: 'Format "LOG BOOK PETUGAS KEAMANAN" (Drive: DOKUMEN KEAMANAN › LOG BOOK KEAMANAN › 1.1 Laporan Harian Avsec). Satu lembar per tanggal, shift & pos. Lembar Gedung Tower memakai tabel petugas, barang inventaris & prohibited item; lembar Gedung Administrasi & APP memakai tabel patroli (APP, Radar, LOC, VHF-ER, DVOR, GP). Baris prohibited item diambil otomatis dari menu Logbook prohibited items. "+ Tambah" mengisi otomatis barang inventaris dari lembar terakhir pos tersebut.',
    fields: [
      { k: 'form', l: 'Bentuk lembar', t: 'select', opts: [['TOWER', 'Gedung Tower'], ['APP', 'Gedung Administrasi & APP']], req: true },
      { k: 'location', l: 'Pos jaga', t: 'list', opts: LOC_OPTS, req: true, list: true, w: '150px' },
      { k: 'date', l: 'Tanggal', t: 'date', def: 'today', req: true, list: true, cls: 'nowrap', render: r => h('span', {}, fmtDate(r.date), h('span', { class: 'k-sub' }, HARI[new Date(r.date + 'T00:00').getDay()])) },
      { k: 'shift', l: 'Shift', t: 'select', opts: ['Pagi', 'Malam'], def: 'Pagi', req: true, list: true, cls: 'center' },
      { k: 'time_range', l: 'Jam', ph: '08.00 - 20.00' },
      { k: 'officers', l: 'Petugas / on duty', t: 'rows', list: true, render: r => (r.officers || []).map(o => o.name).filter(Boolean).join(', '),
        cols: [{ k: 'name', l: 'Nama petugas' }, { k: 'position', l: 'Jabatan', w: '110px' }, { k: 'note', l: 'Keterangan', w: '110px' }] },
      { k: 'items', l: 'Barang inventaris pos', t: 'rows',
        cols: [{ k: 'name', l: 'Nama barang' }, { k: 'qty', l: 'Jumlah', w: '80px' }, { k: 'condition', l: 'Kondisi', w: '90px' }, { k: 'note', l: 'Keterangan', w: '110px' }] },
      { k: 'patrols', l: 'Patroli fasilitas (khusus lembar APP) — isi jam patroli & keterangan per fasilitas', t: 'rows',
        cols: [{ k: 'time', l: 'Jam', w: '100px' }, { k: 'app', l: 'APP', w: '48px' }, { k: 'radar', l: 'Radar', w: '48px' }, { k: 'loc', l: 'LOC', w: '48px' }, { k: 'vhfer', l: 'VHF ER', w: '48px' }, { k: 'dvor', l: 'DVOR', w: '48px' }, { k: 'gp', l: 'GP', w: '48px' }, { k: 'note', l: 'Keterangan' }] },
      { k: 'activities', l: 'Deskripsi kegiatan', ll: 'Kegiatan', t: 'rows', list: true, cls: 'center', render: r => `${(r.activities || []).length} catatan`,
        cols: [{ k: 'time', l: 'Jam', w: '80px' }, { k: 'text', l: 'Deskripsi', t: 'textarea' }] },
      { k: 'officer_new', l: 'Petugas jaga baru' }, { k: 'officer_old', l: 'Petugas jaga lama' }, { k: 'commander', l: 'Komandan regu' },
      { k: 'note', l: 'Catatan', t: 'textarea' }
    ],
    beforeSave: (v) => {
      if (!v.time_range && SHIFT_JAM[v.shift]) v.time_range = SHIFT_JAM[v.shift].join(' - ');
      // urutkan deskripsi & patroli menurut jam dalam shift (shift malam: 20.00 … 23.59 lalu 00.00 … 08.00)
      const mins = (t) => { const m = String(t || '').match(/(\d{1,2})[.:](\d{2})/); if (!m) return 9999; let x = +m[1] * 60 + +m[2]; if (v.shift === 'Malam' && x < 12 * 60) x += 24 * 60; return x; };
      ['activities', 'patrols'].forEach(k => { if (Array.isArray(v[k])) v[k] = v[k].map((r, i) => [r, i]).sort((a, b) => mins(a[0].time) - mins(b[0].time) || a[1] - b[1]).map(x => x[0]); });
      return v;
    },
    create: async (reload) => {
      const p = await pickPost('Lembar logbook harian baru'); if (!p) return false;
      const unit = state.unit === 'ALL' ? 'TRK' : state.unit;
      const last = check(await sb.from('sec_daily_logs').select('items,officers').eq('unit_id', unit).eq('location', p.location).order('date', { ascending: false }).limit(1))[0];
      const shift = new Date().getHours() >= 20 || new Date().getHours() < 8 ? 'Malam' : 'Pagi';
      const [a, b] = SHIFT_JAM[shift];
      const loc = p.form === 'APP' ? 'Gd. APP' : 'Gedung Tower';
      const presets = { form: p.form, location: p.location, shift, time_range: `${a} - ${b}`,
        officers: p.form === 'TOWER' ? [{ name: (state.profile || {}).full_name || '', position: 'AVSEC', note: 'Hadir' }] : [{ name: (state.profile || {}).full_name || '' }],
        items: last && last.items && last.items.length ? last.items : p.items.map(([name, qty]) => ({ name, qty, condition: 'Baik', note: '' })),
        activities: [{ time: a, text: `Menerima tugas dan tanggung jawab keamanan ${loc} dengan keadaan aman serta barang inventaris lengkap.` }, { time: b, text: `Menyerahkan tugas dan tanggung jawab keamanan ${loc} dengan keadaan aman serta barang inventaris lengkap.` }],
        patrols: p.form === 'APP' ? [{ time: '' }] : [] };
      return KCRUD.openForm(dailyDef, null, presets);
    },
    rowActions: [{ label: 'Cetak', run: async (r) => KPRINT.pages([dailySheet(r, await piFor([r]))]) }],
    headerActions: [{ label: 'Cetak bulan ini (semua lembar)', run: async ({ rows }) => { const list = sortSheets(rows()); KPRINT.pages((await (async () => { const pis = await piFor(list); return list.map(r => dailySheet(r, pis)); })())); } }]
  };
  async function piFor(list) {
    if (!list.length) return [];
    const d = list.map(r => r.date).sort();
    return check(await sb.from('sec_pi_logs').select('date,shift,location,entries').gte('date', d[0]).lte('date', d[d.length - 1]).in('unit_id', Array.from(new Set(list.map(r => r.unit_id)))));
  }
  KKS.register({ id: 'log-harian', title: 'Logbook harian petugas', domain: 'KEAMANAN', icon: '📓', perm: 'SECLOG', order: 62, render: KCRUD.page(dailyDef) });

  // =====================================================================
  // 2. CHECKLIST HARIAN HHMD
  // =====================================================================
  const tick = (v) => h('span', { class: 'f-box' }, v === true ? '√' : v === false ? 'X' : '');
  function hhmdSheet(r) {
    const pers = String(r.personnel || '').split('\n').map(s => s.trim()).filter(Boolean);
    return h('div', {}, h('div', { class: 'f-hhmd' },
      h('div', { class: 'hb' }, 'CHECK LIST PENGUJIAN HARIAN', h('br'), 'PENDETEKSI LOGAM GENGGAM', h('br'), h('i', {}, '(HAND HELD METAL DETECTOR/HHMD)'), h('br'), 'PADA KONDISI NORMAL (HIJAU)'),
      h('div', { class: 'sheet' }, 'LEMBAR KE 1 DARI 1'),
      h('div', { class: 'kv' }, [['Nama Operator Penerbangan', r.operator], ['Tanggal & Waktu Pengujian', `${tglPanjang(r.date)}${r.test_time ? ' / ' + jam(r.test_time) : ''}`], ['Lokasi Penempatan/Gedung', h('b', {}, r.location || '')], ['Merk/Tipe/Nomor Seri', r.brand_type], ['Nomor dan Tanggal Sertifikat', r.cert]]
        .map(([k, v]) => h('div', {}, h('b', {}, k), ':', h('span', { class: 'v' }, v instanceof Node ? v : (v || ''))))),
      h('div', { class: 'sec' }, 'B.   Kriteria Peralatan Utama'),
      h('div', { class: 'body' }, h('div', {}, '√  : Terpenuhi'), h('div', {}, 'X  : Tidak Terpenuhi'),
        h('div', { style: { textAlign: 'center', fontWeight: 700, marginTop: '4px' } }, 'TEST 1'), h('div', { class: 'f-t1' }, tick(r.test1)),
        h('div', {}, '➢  Letak alat uji OTP dan HHMD pada saat pengujian harus ≥ 1m dari benda logam lain disekelilingnya.'), h('div', {}, '➢  Jarak antara HHMD dan OTP ≥ 1 – 2 cm.')),
      h('div', { class: 'f-tests' }, h('div', {}, h('span', {}, 'Test 4', h('br'), 'Alarm indicator (suara/audible)'), tick(r.test4)), h('div', {}, h('span', {}, 'Test 5', h('br'), 'Switch on/off'), tick(r.test5))),
      h('div', { class: 'res' },
        h('p', {}, h('span', { style: { minWidth: '80px' } }, 'HASIL'), ':', h('span', { class: 'f-box' }, r.result === 'PASS' ? '√' : ''), h('i', {}, 'PASS')),
        h('p', { style: { marginLeft: '92px' } }, h('span', { class: 'f-box' }, r.result === 'FAIL' ? '√' : ''), h('span', {}, h('i', {}, 'FAIL*)'), ' : Tidak dioperasikan dan lakukan kalibrasi dan/atau perbaikan.')),
        h('p', { style: { marginTop: '12px' } }, h('span', { style: { minWidth: '80px' } }, 'CATATAN*)'), ': Apabila salah satu test tidak terpenuhi.'),
        r.note ? h('div', { class: 'note' }, r.note) : null),
      h('div', { class: 'pers' }, 'Personel Fasilitas Keamanan Penerbangan :',
        fill(pers, Math.max(2, pers.length)).map((p, i) => h('div', {}, h('span', {}, `${i + 1}. ${p || '…………………………………………………'}`), h('span', {}, '……………………'))))));
  }
  const hhmdDef = {
    id: 'log-hhmd', title: 'Checklist pengujian harian HHMD', table: 'sec_hhmd_daily', perm: 'SECLOG', domain: 'KEAMANAN', itemName: 'checklist HHMD',
    order: ['date', false], filters: { period: 'date', status: { label: 'Hasil', opts: ['PASS', 'FAIL'], get: r => r.result } },
    evidence: { domain: 'KEAMANAN', module: 'SECFAC', period: r => r.date.slice(0, 7) }, rowLabel: r => `HHMD ${r.location} ${fmtDate(r.date)}`,
    rowClass: r => r.result === 'FAIL' ? 'row-danger' : '',
    intro: 'Format "CHECK LIST PENGUJIAN HARIAN PENDETEKSI LOGAM GENGGAM (HHMD) PADA KONDISI NORMAL (HIJAU)" (Drive: DOKUMEN KEAMANAN › CHECKLIST HHMD (HARIAN)). Satu lembar per hari per lokasi (TOWER / APP). Centang = terpenuhi (√), tidak dicentang = tidak terpenuhi (X). Hasil PASS/FAIL otomatis; bila FAIL, HHMD tidak dioperasikan dan temuan otomatis dibuat di menu Temuan & CAP.',
    fields: [
      { k: 'location', l: 'Pos (lokasi penempatan / gedung)', ll: 'Pos', t: 'select', opts: ['TOWER', 'APP'], req: true, list: true, cls: 'center' },
      { k: 'date', l: 'Tanggal pengujian', ll: 'Tanggal', t: 'date', def: 'today', req: true, list: true, cls: 'nowrap', render: r => h('span', {}, fmtDate(r.date), h('span', { class: 'k-sub' }, HARI[new Date(r.date + 'T00:00').getDay()])) },
      { k: 'test_time', l: 'Waktu pengujian', ll: 'Jam', t: 'time', list: true, cls: 'center', render: r => jam(r.test_time) },
      { k: 'operator', l: 'Nama operator penerbangan', def: 'AIRNAV CABANG TARAKAN' },
      { k: 'brand_type', l: 'Merk / tipe / nomor seri', ll: 'Merk / tipe', t: 'list', opts: ['GARRETT', 'GARRETT / SUPERWAND'], list: true },
      { k: 'cert', l: 'Nomor dan tanggal sertifikat' },
      { k: 'test1', ll: 'Test 1', l: 'TEST 1 — uji dengan alat uji OTP (jarak HHMD–OTP 1–2 cm, ≥ 1 m dari logam lain)', t: 'bool', def: true, boolLabel: 'Terpenuhi (√)', list: true, cls: 'center', render: r => tick(r.test1) },
      { k: 'test4', ll: 'Test 4', l: 'Test 4 — Alarm indicator (suara/audible)', t: 'bool', def: true, boolLabel: 'Terpenuhi (√)', list: true, cls: 'center', render: r => tick(r.test4) },
      { k: 'test5', ll: 'Test 5', l: 'Test 5 — Switch on/off', t: 'bool', def: true, boolLabel: 'Terpenuhi (√)', list: true, cls: 'center', render: r => tick(r.test5) },
      { k: '_res', l: 'Hasil', form: false, list: true, cls: 'center', render: r => r.result ? badge(r.result, r.result === 'PASS' ? 'ok' : 'bad') : '' },
      { k: 'note', l: 'Catatan', t: 'textarea', def: 'Pengecekan menggunakan uang koin logam kuning (Rp500).', list: true, cls: 'wrap' },
      { k: 'personnel', l: 'Personel fasilitas keamanan penerbangan (satu nama per baris)', t: 'textarea', def: () => (state.profile || {}).full_name || '' }
    ],
    create: async () => {
      const p = await pickPost('Checklist harian HHMD baru'); if (!p) return false;
      return KCRUD.openForm(hhmdDef, null, { location: p.hhmd, brand_type: p.brand, test_time: new Date().toTimeString().slice(0, 5) });
    },
    onSaved: async (r) => {
      if (r.result === 'FAIL') {
        const bad = [['test1', 'Test 1 (alat uji OTP)'], ['test4', 'Test 4 alarm indicator'], ['test5', 'Test 5 switch on/off']].filter(([k]) => !r[k]).map(([, l]) => l).join(', ');
        const f = await KMOD.createFinding({ unit_id: r.unit_id, source: 'Checklist HHMD', field: 'KMP', protocol_item: `HHMD ${r.location} ${r.date}`, finding: `HHMD ${r.location} (${r.brand_type || '-'}) FAIL pada pengujian harian ${fmtDate(r.date)}: ${bad} tidak terpenuhi.${r.note ? ' ' + r.note : ''}`, recommendation: 'HHMD tidak dioperasikan; lakukan kalibrasi dan/atau perbaikan, lalu uji ulang.', pic: 'Manager KKS', target_date: addMonths(r.date, 1), source_module: 'sec_hhmd_daily', source_id: r.id });
        if (f) toast('HHMD FAIL — temuan otomatis dibuat di menu Temuan & CAP.', 'warning');
      }
    },
    rowActions: [{ label: 'Cetak', run: (r) => KPRINT.pages([hhmdSheet(r)]) }],
    headerActions: [{ label: 'Cetak bulan ini (semua lembar)', run: ({ rows }) => KPRINT.pages(rows().slice().sort((a, b) => a.date.localeCompare(b.date) || a.location.localeCompare(b.location)).map(hhmdSheet)) }]
  };
  KKS.register({ id: 'log-hhmd', title: 'Checklist harian HHMD', domain: 'KEAMANAN', icon: '🔦', perm: 'SECLOG', order: 62.5, render: KCRUD.page(hhmdDef) });

  // =====================================================================
  // 3. LOGBOOK PROHIBITED ITEMS
  // =====================================================================
  function piSheet(r) {
    const e = r.entries || [];
    return h('div', {}, fHead('LOG BOOK PROHIBITED', 'PERUM LPPNPI CABANG TARAKAN'),
      h('div', { class: 'f-meta' },
        h('div', {}, h('b', {}, 'SHIFT'), ': ' + (r.shift || '')), h('div', { class: 'r' }, h('b', {}, 'PERSONIL ON DUTY'), ': ' + (r.on_duty || '')),
        h('div', {}, h('b', {}, 'HARI/TANGGAL'), ': ' + hariTanggal(r.date)), h('div', { class: 'r' }, h('b', {}, 'LOKASI'), ': ' + (r.location || ''))),
      h('table', { class: 'f-tab' }, h('thead', {},
        h('tr', {}, h('th', { class: 'n', rowspan: 2 }, 'NO'), h('th', { rowspan: 2, style: { width: '12%' } }, 'JAM MASUK'), h('th', { rowspan: 2, style: { width: '21%' } }, 'NAMA/JABATAN'), h('th', { colspan: 2 }, 'PROHIBITED ITEM YANG DIBAWA'), h('th', { rowspan: 2, style: { width: '12%' } }, 'JAM KELUAR'), h('th', { rowspan: 2 }, 'KETERANGAN')),
        h('tr', {}, h('th', { style: { width: '14%' } }, 'MASUK'), h('th', { style: { width: '14%' } }, 'KELUAR'))),
        h('tbody', {}, fill(e, Math.max(26, e.length)).map((o, i) => h('tr', {}, h('td', { class: 'n' }, o && (o.time_in || o.name) ? i + 1 : ''), h('td', { class: 'c' }, o ? jam(o.time_in) : ''), h('td', {}, o ? o.name || '' : ''),
          h('td', { class: 'c' }, o ? o.item_in || '' : ''), h('td', { class: 'c' }, o ? o.item_out || '' : ''), h('td', { class: 'c' }, o ? jam(o.time_out) : ''), h('td', {}, o ? o.note || '' : ''))))),
      fSign(r));
  }
  const piDef = {
    id: 'log-pi', title: 'Logbook prohibited items', table: 'sec_pi_logs', perm: 'SECLOG', domain: 'KEAMANAN', itemName: 'lembar logbook prohibited items',
    order: ['date', false], filters: { period: 'date', status: { label: 'Lokasi', opts: LOC_OPTS.map(x => x.replace('ADMINISTRASI & ', '')), get: r => r.location } },
    evidence: { domain: 'KEAMANAN', module: 'SECLOG', period: r => r.date.slice(0, 7) }, rowLabel: r => `PI ${r.location} ${fmtDate(r.date)} ${r.shift}`,
    intro: 'Format "LOG BOOK PROHIBITED" (Drive: DOKUMEN KEAMANAN › LOG BOOK KEAMANAN › 1.2 Laporan PROHIBITED ITEM Avsec). Satu lembar per tanggal, shift (pagi/malam) & pos. Catat setiap orang yang masuk Daerah Keamanan Terkendali beserta prohibited item yang dibawa masuk & dicocokkan saat keluar (temuan Dirkampen NFP 4.015 butir 3). Bila tidak ada, klik "Lembar NIL".',
    fields: [
      { k: 'location', l: 'Pos jaga (lokasi di lembar)', ll: 'Pos jaga', t: 'list', opts: ['GEDUNG TOWER', 'GEDUNG APP'], req: true, list: true, w: '120px' },
      { k: 'date', l: 'Tanggal', t: 'date', def: 'today', req: true, list: true, cls: 'nowrap', render: r => h('span', {}, fmtDate(r.date), h('span', { class: 'k-sub' }, HARI[new Date(r.date + 'T00:00').getDay()])) },
      { k: 'shift', l: 'Shift', t: 'select', opts: ['Pagi', 'Malam'], def: 'Pagi', req: true, list: true, cls: 'center' },
      { k: 'on_duty', l: 'Personil on duty', def: () => (state.profile || {}).full_name || '', list: true },
      { k: 'entries', l: 'Daftar orang & prohibited item', ll: 'Orang & prohibited item', t: 'rows', list: true, cls: 'wrap',
        render: r => { const e = r.entries || []; const real = e.filter(x => !/^nil$/i.test(String(x.name || '').trim())); return real.length ? real.map(x => `${jam(x.time_in)} ${x.name}${x.item_in ? ' — ' + x.item_in : ''}`).join('; ') : h('span', { class: 'k-help' }, 'NIL'); },
        cols: [{ k: 'time_in', l: 'Jam masuk', w: '80px' }, { k: 'name', l: 'Nama / jabatan' }, { k: 'item_in', l: 'PI masuk', w: '120px' }, { k: 'item_out', l: 'PI keluar', w: '120px' }, { k: 'time_out', l: 'Jam keluar', w: '80px' }, { k: 'note', l: 'Keterangan', w: '140px' }] },
      { k: 'officer_new', l: 'Petugas jaga baru' }, { k: 'officer_old', l: 'Petugas jaga lama' }, { k: 'commander', l: 'Komandan regu' },
      { k: 'note', l: 'Catatan', t: 'textarea' }
    ],
    create: async () => {
      const p = await pickPost('Lembar logbook prohibited items baru'); if (!p) return false;
      const shift = new Date().getHours() >= 20 || new Date().getHours() < 8 ? 'Malam' : 'Pagi';
      return KCRUD.openForm(piDef, null, { location: p.form === 'APP' ? 'GEDUNG APP' : 'GEDUNG TOWER', shift, entries: [] });
    },
    rowActions: [{ label: 'Cetak', run: (r) => KPRINT.pages([piSheet(r)]) }],
    headerActions: [
      { label: 'Lembar NIL', perm: 'C', run: async ({ reload }) => {
        const p = await pickPost('Lembar NIL (tidak ada prohibited item)'); if (!p) return;
        const shift = new Date().getHours() >= 20 || new Date().getHours() < 8 ? 'Malam' : 'Pagi';
        if (await KCRUD.openForm(piDef, null, { location: p.form === 'APP' ? 'GEDUNG APP' : 'GEDUNG TOWER', shift, entries: [{ time_in: 'NIL', name: 'NIL', item_in: 'NIL', item_out: 'NIL', time_out: 'NIL', note: 'NIL' }] })) reload(); } },
      { label: 'Cetak bulan ini (semua lembar)', run: ({ rows }) => KPRINT.pages(sortSheets(rows()).map(piSheet)) }]
  };
  KKS.register({ id: 'log-pi', title: 'Logbook prohibited items', domain: 'KEAMANAN', icon: '🚫', perm: 'SECLOG', order: 63, render: KCRUD.page(piDef) });
})();
