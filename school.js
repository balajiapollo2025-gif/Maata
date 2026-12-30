/* 🏫 Maata School (v475 · tab order v545 · box gaps v546-547 · receipt print, dues format v548 · teacher attendance tab v549 · dues total, next installment v550 · pay alert, screenshot view v552) — loaded only when someone opens School, so the main app page stays small.
   Uses the app's helpers: el, $, api, toast, odPage, gT, vaSpeak, secPos, loadLeaflet, token. */
(() => {
  if (window.SCH && window.SCH.v) return;
  const T = (te, en) => (typeof gT === 'function' ? gT(te, en) : en);
  const rs = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  const when = (t) => (t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
  const hm = (t) => (t ? new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
  const day = (t = Date.now()) => new Date(t + 5.5 * 3600000).toISOString().slice(0, 10);
  const btn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; if (fn) b.onclick = fn; return b; };
  const inp = (ph, v, type) => { const i = el('input', 'sc-in'); if (ph) i.placeholder = ph; if (v != null) i.value = v; if (type) i.type = type; return i; };
  const lab = (t) => el('div', 'sc-lb', t);
  const card = (cls) => el('div', 'sc-card' + (cls ? ' ' + cls : ''));
  const qrBox = (svg, w, logo) => { const b = el('div'); b.style.cssText = 'position:relative;width:' + w + 'px;margin:auto;background:#fff;padding:8px;border-radius:12px'; const i = el('img'); i.alt = 'QR'; i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg || ''); i.style.cssText = 'display:block;width:100%;height:auto;image-rendering:pixelated'; b.append(i); if (logo) { const L = el('img'); L.alt = 'Maata'; L.src = '/icons/icon-192.png'; L.style.cssText = 'position:absolute;left:50%;top:50%;width:' + Math.round(w * 0.24) + 'px;height:' + Math.round(w * 0.24) + 'px;transform:translate(-50%,-50%);background:#fff;border-radius:50%;padding:3px;box-sizing:border-box'; b.append(L); } return b; }; // QR as an image, so the app's icon CSS (svg stroke / fill) cannot touch it
  const KIND = { note: '📢', urgent: '🚨', fee: '💰', absent: '🚫', receipt: '🧾', staff: '👩‍🏫', bus: '🚌' };
  const ROLE = { principal: ['👔', 'ప్రిన్సిపాల్', 'Principal'], office: ['🧾', 'ఆఫీస్', 'Office'], teacher: ['👩‍🏫', 'టీచర్', 'Teacher'], driver: ['🚌', 'బస్ డ్రైవర్', 'Bus driver'], worker: ['🧹', 'వర్కర్', 'Worker'] };
  const S = (window.SCH = { v: 522, me: null, desk: null, live: null });

  // ---------- look ----------
  { const old = document.getElementById('scCss'); if (old) old.remove(); } /* a newer school.js brings its own CSS */
  {
    const st = document.createElement('style'); st.id = 'scCss';
    st.textContent = `.sc .bz-body{padding:12px 12px 90px}.sc-card{background:var(--panel,#fff);border:1px solid var(--line,#E7DCC0);border-radius:16px;padding:12px 14px;margin:0 0 10px}
.sc-card h3{margin:0 0 6px;font-size:16px}.sc-lb{font-weight:700;font-size:14px;margin:12px 0 6px}.sc-in,.sc-sel,.sc-ta{width:100%;box-sizing:border-box;border:1.5px solid var(--line,#E2D3AE);border-radius:12px;padding:10px 12px;font:inherit;background:var(--bg,#fff);color:inherit}.sc-in,.sc-sel,.sc-ta{margin:0 0 10px}.sc-row>.sc-in,.sc-row>.sc-sel,.sc-row>.sc-ta{margin-bottom:0}.sc-row:has(>.sc-in),.sc-row:has(>.sc-sel){margin-bottom:10px}
.sc-ta{min-height:70px}.sc-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.sc-row>*{flex:1;min-width:0}
.sc-b{border:0;border-radius:12px;padding:11px 14px;font-weight:700;font:inherit;font-weight:700;background:#1A3E8C;color:#fff;cursor:pointer}.sc-b.g{background:#1DA05A}.sc-b.r{background:#D7263D}.sc-b.l{background:#E6ECF8;color:#1A3E8C}.sc-b.o{background:#E8A317;color:#1d1d1d}.sc-b.w{width:100%;margin-top:8px}.sc-b:disabled{opacity:.5}
.sc-chips{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.sc-chips+.sc-chips{margin-top:-2px}.sc-chip{border:1.5px solid var(--line,#E2D3AE);background:transparent;color:inherit;border-radius:20px;padding:6px 12px;font:inherit;font-size:13.5px;cursor:pointer}.sc-chip.on{background:#1A3E8C;color:#fff;border-color:#1A3E8C}
.sc .bz-body>*{flex-shrink:0}.sc-tabs{display:flex;gap:6px;overflow-x:auto;padding:8px 0 10px;scrollbar-width:none;position:sticky;top:-12px;z-index:4;background:var(--paper,#F1E8D4);margin:-8px 0 0;box-shadow:0 6px 8px -6px rgba(0,0,0,.15)}.sc-tabs .sc-chip{flex:none}.sc-tabs-top{position:relative;top:auto;margin:0;flex:0 0 auto!important;min-height:54px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--line,#E7DCC0);box-shadow:none}.sc-tabs .sc-chip{white-space:nowrap}
.sc-note{font-size:12.5px;opacity:.8;line-height:1.5;margin:6px 0}.sc-kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}.sc-kpi div{border-radius:12px;padding:8px 2px;font-size:12px}.sc-kpi b{display:block;font-size:20px}
.sc-li{display:flex;gap:10px;align-items:center;padding:9px 0;border-bottom:1px dashed var(--line,#E7DCC0)}.sc-li:last-child{border:0}.sc-li .t{flex:1;min-width:0}.sc-li .t small{display:block;opacity:.75;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-ic{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;background:#E6ECF8;flex:none}
.sc-tag{display:inline-block;border-radius:8px;padding:2px 8px;font-size:12px;font-weight:700}.sc-ok{background:#DDF3E6;color:#1B7A43}.sc-w{background:#FFF0C8;color:#8A6400}.sc-bad{background:#FDE0DC;color:#C0392B}.sc-bl{background:#E1EAFB;color:#1A3E8C}
.sc-att{min-width:84px;border:0;border-radius:10px;padding:7px 8px;font-weight:700;font:inherit;font-weight:700;cursor:pointer}.sc-att.P{background:#DDF3E6;color:#1B7A43}.sc-att.A{background:#FDE0DC;color:#C0392B;box-shadow:0 0 0 2px #E04F3A}.sc-att.L{background:#FFF0C8;color:#8A6400}.sc-att.V{background:#E1EAFB;color:#1A3E8C}
.sc-big{width:180px;height:180px;border-radius:50%;margin:10px auto;display:flex;flex-direction:column;align-items:center;justify-content:center;border:0;color:#fff;font:inherit;font-weight:800;font-size:26px;background:radial-gradient(circle,#2BB673,#1A8F55);box-shadow:0 0 0 12px rgba(43,182,115,.18);cursor:pointer}.sc-big.out{background:radial-gradient(circle,#F0883E,#C9601C);box-shadow:0 0 0 12px rgba(240,136,62,.18)}.sc-big small{font-size:13px;font-weight:400}
.sc-bar{height:9px;border-radius:6px;background:#EEE6D2;overflow:hidden;flex:1}.sc-bar i{display:block;height:100%;background:#1DA05A}
.sc-rc{border:2px solid #1A3E8C;border-radius:14px;overflow:hidden;background:#fff;color:#1d1d1d}.sc-rc .h{background:#1A3E8C;color:#fff;padding:10px 12px}.sc-rc .b{padding:10px 12px;font-size:14px}.sc-rc .ln{display:flex;justify-content:space-between;padding:3px 0}.sc-rc .tot{border-top:1.5px solid #1A3E8C;margin-top:4px;padding-top:6px;font-weight:800}.sc-rc .paid b{color:#1F9D55}.sc-rc .sub{font-size:12.5px;opacity:.8}.sc-rc .tot{font-size:16px}.sc-rc .tot.due b{color:#D7263D}.sc-rc .tot.clear b{color:#1F9D55}
.sc-seal{width:118px;height:118px;transform:rotate(-10deg);flex:none;opacity:.92}.sc-stamp{border:3px solid #1B7A43;color:#1B7A43;border-radius:10px;padding:2px 10px;font-weight:800;transform:rotate(-10deg);display:inline-block}
.sc-tbl{width:100%;border-collapse:collapse;font-size:12.5px}.sc-tbl td,.sc-tbl th{padding:5px 4px;border-bottom:1px solid var(--line,#EEE6D2);text-align:left}.sc-tbl th{background:#E6ECF8;color:#1A3E8C}
.mb{border-radius:16px;overflow:hidden;background:#EAF6FB;box-shadow:0 2px 10px rgba(0,0,0,.12);margin:6px 0 10px;color:#0B2530}.mb-h{display:flex;align-items:center;gap:10px;padding:10px 14px;background:linear-gradient(90deg,#0B4F6C,#1785A8);color:#fff}.mb-hl{flex:1;min-width:0}.mb-dest{font-weight:800;font-size:16px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mb-sub{font-size:12px;opacity:.85}.mb-hr{text-align:right;flex:none}.mb-spd{font-weight:800;font-size:18px;line-height:1}.mb-spd small{font-size:10px;font-weight:600;opacity:.8}.mb-clk{font-size:12px;opacity:.85;font-variant-numeric:tabular-nums}.mb-s{overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;background:linear-gradient(#F4FBFE,#DDF0F7)}.mb-l{position:relative;height:158px}.mb-t{position:absolute;top:46px;height:9px;border-radius:5px;background:#2E8B3A}.mb-td{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:#B9D3DC;transition:width 1s linear}.mb-n{position:absolute;top:0;width:0}.mb-dot{position:absolute;left:-10px;top:40px;width:20px;height:20px;border-radius:50%;background:#D7263D;border:3px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35);box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-size:12px;z-index:1}.mb-n.past .mb-dot{background:#E8A0B4;width:16px;height:16px;left:-8px;top:42px}.mb-n.past .mb-nm{color:#7E97A0}.mb-n.next .mb-dot{animation:mbp 1.4s infinite}.mb-n.sch .mb-dot{width:30px;height:30px;left:-15px;top:35px;background:#fff;border-color:#2E8B3A;font-size:17px}.mb-n.my .mb-dot{width:30px;height:30px;left:-15px;top:35px;background:#F7B53D;border-color:#fff;font-size:15px}.mb-n.my .mb-nm{color:#B4570A}.mb-tm{position:absolute;left:-40px;width:80px;top:14px;text-align:center;font-size:12px;font-weight:700;color:#2E8B3A;font-variant-numeric:tabular-nums}.mb-n.past .mb-tm{color:#7E97A0;font-weight:600}.mb-nm{position:absolute;right:2px;top:60px;transform:rotate(-38deg);transform-origin:100% 0;white-space:nowrap;font-weight:800;font-size:12.5px;text-transform:uppercase;letter-spacing:.2px;max-width:128px;overflow:hidden;text-overflow:ellipsis;text-align:right}.mb-kd{position:absolute;left:9px;top:60px;font-size:10.5px;font-weight:700;color:#0B4F6C;white-space:nowrap}.mb-me{position:absolute;left:-30px;width:60px;top:0;text-align:center;font-size:10px;font-weight:800;color:#fff;background:#E8742A;border-radius:6px;padding:0 2px;line-height:13px}.mb-n.my .mb-tm{top:15px;color:#B4570A}.mb-bus{position:absolute;top:28px;margin-left:-22px;transition:left 1s linear;z-index:3;display:flex;align-items:center;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}.mb-ico{font-size:24px;background:#FFD23F;border-radius:10px;padding:1px 3px;line-height:1.2;animation:mbb 1.2s ease-in-out infinite}.mb-arr{color:#C9D400;font-size:22px;margin-right:-2px;order:2;text-shadow:0 0 2px #556}.mb-bus.stale .mb-ico{background:#C9CED3;animation:none}.mb-f{background:#0B4F6C;color:#fff;overflow:hidden;white-space:nowrap;padding:7px 0;font-size:13.5px;font-weight:700}.mb-k{display:inline-block;padding-left:14px}.mb-k.run{padding-left:100%;animation:mbk 14s linear infinite}.mb-near .mb-f{background:#E8742A}.mb-at{position:absolute;left:-34px;width:68px;top:-14px;text-align:center;font-size:10px;font-weight:800;background:#1785A8;color:#fff;border-radius:6px;line-height:14px;animation:mbp2 1.6s infinite}.mb-bus.at .mb-arr{opacity:0}.mb-n.here .mb-tm,.mb-n.here .mb-me{visibility:hidden}@keyframes mbp2{50%{opacity:.55}}@keyframes mbk{to{transform:translateX(-100%)}}@keyframes mbp{0%,100%{box-shadow:0 0 0 0 rgba(215,38,61,.6)}50%{box-shadow:0 0 0 7px rgba(215,38,61,0)}}@keyframes mbb{50%{transform:translateY(-2px)}}@media (prefers-reduced-motion:reduce){.mb-k.run{animation:none;padding-left:14px;white-space:normal}.mb-ico,.mb-n.next .mb-dot{animation:none}}.sc-map{height:320px;border-radius:14px;overflow:hidden;margin:6px 0}.sc-rec{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.sc-mic{width:56px;height:56px;border-radius:50%;border:0;background:#D7263D;color:#fff;font-size:24px;cursor:pointer}
.sc-var{border:1px dashed #1A3E8C;color:#1A3E8C;background:transparent;border-radius:8px;padding:3px 8px;font:inherit;font-size:12.5px;cursor:pointer}
@media print{body>*:not(#scRcpt){display:none!important}#scRcpt{position:static!important}#scRcpt .bz-top,#scRcpt .sc-noprint{display:none!important}}`;
    document.head.append(st);
  }
  const page = (id, title, sub) => { const o = odPage(id, title, sub); o.pg.classList.add('sc'); return o; };
  const fileTo = async (blob) => { const r = await fetch('/api/sch/upload', { method: 'POST', headers: { 'Content-Type': blob.type || 'application/octet-stream', Authorization: 'Bearer ' + token }, body: blob }); const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'Upload failed'); return d.id; };
  const tell = (te, en) => { try { const L = typeof me !== 'undefined' && me && me.lang && me.lang !== 'te' ? 'en' : 'te'; vaSpeak(L === 'te' ? te : en || te, L, en || te); } catch {} };

  // ---------- 🎙️ recorder (60 s) ----------
  function recorder(box, R) {
    const draw = () => {
      box.innerHTML = ''; const row = el('div', 'sc-rec');
      if (R.blob) { const a = el('audio'); a.controls = true; a.src = URL.createObjectURL(R.blob); row.append(el('b', null, '✓ ' + R.sec + 's'), a, btn('sc-b l', '🔁 ' + T('మళ్ళీ', 'Again'), () => { R.blob = null; draw(); })); box.append(row); return; }
      const mic = btn('sc-mic', '🎙️'), tm = el('b', null, '0:00'), hint = el('small', 'sc-note', T('నొక్కి మాట్లాడండి · మళ్ళీ నొక్కితే ఆగుతుంది (60 సె.)', 'Tap and speak · tap again to stop (60 s)'));
      row.append(mic, tm, hint); box.append(row);
      let stream, rec, parts = [], t0 = 0, iv = 0;
      const stop = () => { clearInterval(iv); try { rec && rec.state !== 'inactive' && rec.stop(); } catch {} };
      mic.onclick = async () => {
        if (rec && rec.state === 'recording') return stop();
        try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast(T('మైక్ అనుమతి ఇవ్వండి', 'Allow the microphone')); }
        const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) || '';
        try { rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), audioBitsPerSecond: 32000 }); } catch { stream.getTracks().forEach((x) => x.stop()); return toast('Recording is not supported'); }
        parts = []; rec.ondataavailable = (e) => e.data && e.data.size && parts.push(e.data);
        rec.onstop = () => { stream.getTracks().forEach((x) => x.stop()); const b = new Blob(parts, { type: (rec.mimeType || mime || 'audio/webm').split(';')[0] }); if (b.size > 800) { R.blob = b; R.sec = Math.max(1, Math.round((Date.now() - t0) / 1000)); } draw(); };
        rec.start(); t0 = Date.now(); mic.textContent = '⏹'; hint.textContent = '🔴 ' + T('మాట్లాడండి…', 'Speak…');
        iv = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); tm.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if (s >= 60) stop(); }, 300);
      };
    };
    draw();
  }

  // ---------- 📄 Excel / CSV ----------
  let xlsxLoading = null;
  const loadXlsx = () => window.XLSX ? Promise.resolve() : (xlsxLoading = xlsxLoading || new Promise((ok, bad) => { const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; sc.onload = ok; sc.onerror = () => { xlsxLoading = null; bad(new Error('Could not load the Excel reader. Check internet.')); }; document.head.append(sc); }));
  async function readSheet(file) {
    if (/\.csv$/i.test(file.name) || file.type === 'text/csv') { const txt = await file.text(); return txt.split(/\r?\n/).filter((l) => l.trim()).map((l) => { const out = []; let cur = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.map((x) => x.trim()); }); }
    await loadXlsx(); const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }); return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
  }
  const FIELD_RE = { name: /student|name|పేరు|విద్యార్థి/i, cls: /^class|class$|std|తరగతి|grade/i, sec: /sec|సెక్షన్|div/i, roll: /roll|adm|admission|హాల్/i, parent: /parent|father|mother|guardian|తండ్రి|తల్లి/i, phone: /phone|mobile|cell|contact|ఫోన్|whatsapp/i, phone2: /phone\s*2|mobile\s*2|alternate|second/i, bus: /^bus|route|బస్/i, stop: /stop|స్టాప్|pickup/i, due: /due|balance|pending|బాకీ|fee|amount/i, date: /date|తేదీ|last/i, feeTotal: /total\s*fee|year\s*fee|annual|మొత్తం\s*ఫీజు|ఏడాది/i, conc: /concession|discount|scholar|తగ్గింపు|రాయితీ/i, paidOpen: /paid|already|కట్టింది/i };
  function mapper(box, rows, fields, done) { // auto-detect the header row and columns; the person can fix with dropdowns
    let h = rows.findIndex((r) => r.filter((c) => String(c).trim()).length >= 2 && r.some((c) => FIELD_RE.name.test(String(c)))); if (h < 0) h = 0;
    const head = rows[h].map((c) => String(c).trim()), data = rows.slice(h + 1).filter((r) => r.some((c) => String(c).trim()));
    const map = {}; for (const f of fields) { const re = FIELD_RE[f]; let i = head.findIndex((c, j) => re.test(c) && !Object.values(map).includes(j) && !(f === 'phone' && FIELD_RE.phone2.test(c)) && !(f === 'name' && FIELD_RE.parent.test(c))); if (i >= 0) map[f] = i; }
    box.innerHTML = ''; box.append(el('div', 'sc-note', '📄 ' + data.length + T(' వరుసలు చదివాం. కాలమ్‌లు సరిగ్గా ఉన్నాయో చూడండి:', ' rows read. Check the columns:')));
    const NAMES = { name: T('విద్యార్థి పేరు *', 'Student name *'), cls: T('తరగతి *', 'Class *'), sec: T('సెక్షన్', 'Section'), roll: 'Roll', parent: T('పేరెంట్ పేరు', 'Parent name'), phone: T('పేరెంట్ ఫోన్ *', 'Parent phone *'), phone2: T('ఫోన్ 2', 'Phone 2'), bus: T('బస్', 'Bus'), stop: T('స్టాప్', 'Stop'), due: T('బాకీ *', 'Due *'), date: T('చివరి తేదీ', 'Last date'), feeTotal: T('ఏడాది ఫీజు (వేరే అయితే)', 'Year fee (if different)'), conc: T('తగ్గింపు', 'Concession'), paidOpen: T('ఇప్పటికే కట్టింది', 'Already paid') };
    const grid = el('div'); grid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px';
    for (const f of fields) { const w = el('label'); w.append(el('small', null, NAMES[f])); const s = el('select', 'sc-sel'); s.append(new Option('—', '')); head.forEach((c, i) => s.append(new Option(c || 'Col ' + (i + 1), i))); s.value = map[f] ?? ''; s.onchange = () => { if (s.value === '') delete map[f]; else map[f] = +s.value; prev(); }; w.append(s); grid.append(w); }
    const pv = el('div'); pv.style.overflowX = 'auto';
    const prev = () => { const t = el('table', 'sc-tbl'); t.innerHTML = '<tr>' + fields.map((f) => '<th>' + NAMES[f].replace(' *', '') + '</th>').join('') + '</tr>'; for (const r of data.slice(0, 4)) { const tr = el('tr'); for (const f of fields) tr.append(el('td', null, map[f] != null ? String(r[map[f]] ?? '') : '')); t.append(tr); } pv.innerHTML = ''; pv.append(t); };
    prev(); box.append(grid, pv);
    return () => data.map((r) => { const o = {}; for (const f of fields) if (map[f] != null) o[f] = String(r[map[f]] ?? '').trim(); return o; }).filter((o) => o.name);
  }
  function csvDownload(name, rows) { const esc = (v) => /[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? ''); const b = new Blob(['﻿' + rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' }); const a = el('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); }
  async function authDownload(url, name) { try { const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token } }); if (!r.ok) throw new Error('Could not download'); const b = await r.blob(); const a = el('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.append(a); a.click(); a.remove(); } catch (e) { toast(e.message); } }

  // ================= 🏠 SCHOOL HOME =================
  S.open = async (opt = {}) => {
    let m; try { m = S.me = await api('/api/sch/me'); } catch (e) { return toast(e.message); }
    const { body } = page('schHome', '🏫 ' + T('స్కూల్', 'School'), T('స్కూళ్ళు & కాలేజీలు', 'Schools & colleges'));
    for (const a of m.ask) { // parent: say yes once
      const c = card(); c.style.border = '2px solid #E8A317';
      c.append(el('h3', null, '🏫 ' + a.name), el('div', null, T('మీ పిల్లలు: ', 'Your children: ') + a.kids.join(', ')), el('p', 'sc-note', T('స్కూల్ మెసేజ్‌లు, ఫీజు, హాజరు మీ ఫోన్‌కి రావడానికి అంగీకరించండి. మీ పిల్లల సమాచారం మీకు, స్కూల్‌కి మాత్రమే కనిపిస్తుంది.', 'Agree to get school messages, fees and attendance on your phone. Your child’s details are seen only by you and the school.')));
      const r = el('div', 'sc-row'); r.append(btn('sc-b g', '✅ ' + T('అవును, నేనే పేరెంట్ · అంగీకరిస్తున్నా', 'Yes, I am the parent · I agree'), async () => { try { await api('/api/sch/consent', { method: 'POST', body: JSON.stringify({ sid: a.sid, yes: true }) }); toast('✅'); S.open(); } catch (e) { toast(e.message); } }), btn('sc-b l', T('నేను కాదు', 'Not me'), async () => { await api('/api/sch/consent', { method: 'POST', body: JSON.stringify({ sid: a.sid, yes: false }) }).catch(() => {}); S.open(); }));
      c.append(r); body.append(c);
    }
    const inb = card(); inb.append(el('h3', null, '🔊 ' + T('మెసేజ్‌లు', 'Messages') + (m.unread ? ' · ' + m.unread + T(' కొత్తవి', ' new') : ''))); if (m.unread) { inb.style.border = '2px solid #D7263D'; body.append(inb); }
    for (const s of m.own) { const c = card(); c.append(el('h3', null, '👔 ' + s.name)); const st = { pending: ['sc-w', '⏳ ' + T('Maata చెక్ చేస్తోంది', 'Maata is checking')], approved: ['sc-ok', '✅ ' + T('ఆమోదం', 'Approved')], rejected: ['sc-bad', '❌ ' + T('ఆమోదం లేదు', 'Not approved')], suspended: ['sc-bad', '⏸️ Suspended'] }[s.status] || ['sc-w', s.status];
      c.append(el('span', 'sc-tag ' + st[0], st[1])); if (s.reason) c.append(el('div', 'sc-note', s.reason));
      if (s.status === 'approved') c.append(el('div', 'sc-note', s.students + T(' విద్యార్థులు · ', ' students · ') + s.staff + T(' స్టాఫ్', ' staff')), btn('sc-b w', '🗂️ ' + T('స్కూల్ డెస్క్ తెరవండి', 'Open school desk'), () => S.desk(s.id, 'principal')));
      else if (s.status === 'pending') c.append(el('p', 'sc-note', T('Maata team మీ ఆఫీస్ నంబర్‌కి కాల్ చేసి చెక్ చేస్తుంది. ఆమోదం అవ్వగానే నోటిఫికేషన్ వస్తుంది.', 'The Maata team calls your office number to check. You get a notification when it is approved.')));
      body.append(c); }
    for (const s of m.staff) { const r = ROLE[s.role] || ROLE.teacher, c = card(); c.append(el('h3', null, r[0] + ' ' + s.name), el('div', 'sc-note', T(r[1], r[2]) + (s.cls.length ? ' · ' + s.cls.join(', ') : '')), btn('sc-b w', T('తెరవండి', 'Open'), () => (s.role === 'driver' ? S.driver(s) : s.role === 'office' ? S.desk(s.id, 'office') : s.role === 'worker' ? S.worker(s) : S.teacher(s)))); body.append(c); }
    for (const k of m.kids) { const c = card(); c.style.cursor = 'pointer'; const t = { P: ['sc-ok', '🟢 ' + T('ఈరోజు హాజరు', 'Present today')], A: ['sc-bad', '🔴 ' + T('ఈరోజు రాలేదు', 'Absent today')], L: ['sc-w', '🟠 ' + T('లేట్', 'Late')], V: ['sc-bl', '🔵 ' + T('సెలవు', 'Leave')] }[k.today];
      c.append(el('h3', null, '🧒 ' + k.name), el('div', 'sc-note', k.school + ' · ' + k.cls + (k.roll ? ' · Roll ' + k.roll : ''))); const r = el('div', 'sc-row'); r.style.flex = '0'; if (t) r.append(el('span', 'sc-tag ' + t[0], t[1])); if (k.due) r.append(el('span', 'sc-tag sc-w', '💰 ' + rs(k.due) + T(' బాకీ', ' due'))); c.append(r); c.onclick = () => S.kid(k.id);
      const qa = el('div', 'sc-row'); qa.style.marginTop = '8px'; const q1 = btn('sc-b l', '📋 ' + T('హాజరు · ఫీజు', 'Attendance · fees'), () => S.kid(k.id)), q2 = btn('sc-b l', '📝 ' + T('ఫిర్యాదు', 'Complaint'), (ev) => { ev.stopPropagation(); compForm(k); }); q1.style.flex = q2.style.flex = '1'; qa.append(q1, q2); c.append(qa); body.append(c); }
    if (!m.unread) body.append(inb);
    api('/api/sch/inbox').then((l) => { if (!l.length) inb.append(el('div', 'sc-note', T('ఇంకా మెసేజ్‌లు లేవు.', 'No messages yet.'))); for (const x of l.slice(0, 30)) inb.append(msgRow(x)); }).catch(() => {});
    const more = card(); more.append(el('h3', null, '➕')); more.append(btn('sc-b l w', '🏫 ' + T('మా స్కూల్ / కాలేజీ నమోదు (ప్రిన్సిపాల్)', 'Register our school / college (principal)'), S.register), btn('sc-b l w', '🔎 ' + T('స్కూల్ కోడ్ / QR తో చేరండి (పేరెంట్)', 'Join with school code / QR (parent)'), () => S.join()));
    more.append(el('p', 'sc-note', '👩‍🏫 ' + T('టీచర్ / డ్రైవర్: స్కూల్ మీ నంబర్ చేర్చగానే ఇక్కడ కనిపిస్తుంది.', 'Teacher / driver: it shows here as soon as the school adds your number.'))); body.append(more);
    if (opt.msg) S.openMsg(opt.msg);
  };
  function msgRow(x) {
    const r = el('div', 'sc-li'); r.style.cursor = 'pointer'; const ic = el('span', 'sc-ic', KIND[x.kind] || '📢'); const t = el('div', 't');
    t.append(el('b', null, (x.stu ? x.stu + ' · ' : '') + (x.title || x.school)), el('small', null, (x.voice ? '▶ ' : '') + (x.text || '') + ' · ' + when(x.at))); r.append(ic, t);
    r.dataset.mid = x.id; if (!x.heard && (!x.stats || x.toMe)) r.append(el('span', 'sc-tag sc-bad sc-new', T('కొత్త', 'New'))); else if (x.stats) r.append(el('span', 'sc-tag sc-ok', '🎧 ' + x.stats.heard + '/' + x.stats.to));
    r.onclick = () => S.openMsg(x.id); return r;
  }
  S.openMsg = async (id, d) => {
    let x = d; if (!x) try { x = await api('/api/sch/msg/' + id + (S.deskSid ? '?who=1' : '')); } catch (e) { return toast(e.message); }
    const { body } = page('schMsg', (KIND[x.kind] || '📢') + ' ' + (x.school || ''), when(x.at));
    if (!x.heard) api('/api/sch/msg/' + x.id + '/heard', { method: 'POST', body: '{}' }).then(() => { x.heard = true; try { if (typeof qaLoad === 'function') qaLoad(); } catch { } document.querySelectorAll('[data-mid="' + x.id + '"] .sc-new').forEach((e) => e.remove()); }).catch(() => {}); // v490: opening = read
    const c = card(); if (x.stu) c.append(el('div', 'sc-note', '🧒 ' + x.stu)); if (x.title) c.append(el('h3', null, x.title)); if (x.text) c.append(el('p', null, x.text));
    if (x.voice) { const a = el('audio'); a.controls = true; a.src = x.voice; a.style.width = '100%'; c.append(a); a.onplay = () => api('/api/sch/msg/' + x.id + '/heard', { method: 'POST', body: '{}' }).catch(() => {}); }
    c.append(el('div', 'sc-note', T('పంపింది: ', 'From: ') + (x.by || x.school)));
    if (x.ask && !x.stats) { const r = el('div', 'sc-chips'); for (const v of x.ask) { const b = btn('sc-chip' + (x.my === v ? ' on' : ''), v, async () => {
      if (/Pay|కట్టు/.test(v) && x.stu) { const k = (S.me && S.me.kids || []).find((y) => y.name === x.stu); if (k) return S.kid(k.id, 'pay'); }
      if (/Call|కాల్/.test(v)) { const s = (S.me && S.me.kids || []).find((y) => y.school === x.school); }
      try { await api('/api/sch/msg/' + x.id + '/reply', { method: 'POST', body: JSON.stringify({ v }) }); toast('✅ ' + v); r.querySelectorAll('.sc-chip').forEach((y) => y.classList.toggle('on', y === b)); } catch (e) { toast(e.message); } }); r.append(b); } c.append(lab(T('మీ జవాబు', 'Your answer')), r); }
    if (x.rcpt) c.append(btn('sc-b w', '🧾 ' + T('రసీదు చూడండి', 'See receipt'), () => S.receipt(x.rcpt)));
    body.append(c);
    if (!x.stats) api('/api/sch/msg/' + x.id + '/heard', { method: 'POST', body: '{}' }).catch(() => {});
    if (x.stats) { const s = card(); s.append(el('h3', null, '📊 ' + (x.stats.aud || '')), el('div', null, '📨 ' + x.stats.to + ' · 🎧 ' + x.stats.heard + ' ' + T('విన్నారు', 'heard') + Object.entries(x.stats.resp || {}).map(([k, v]) => ' · ' + k + ' ' + v).join('')));
      if (x.who) { const t = el('table', 'sc-tbl'); t.innerHTML = '<tr><th>' + T('ఎవరు', 'Who') + '</th><th>' + T('విన్నారా', 'Heard') + '</th><th>' + T('జవాబు', 'Answer') + '</th></tr>'; for (const w of x.who) { const tr = el('tr'); tr.append(el('td', null, w.name + (w.parent && w.parent !== w.name ? ' · ' + w.parent : '')), el('td', null, w.heard ? '✅' : '⏳'), el('td', null, w.resp)); t.append(tr); } s.append(t); }
      body.append(s); }
  };
  // a message arrived while Maata is open: say the line, then play the voice (never on top of each other)
  S.onMsg = (d) => {
    if (window.MaataAndroid && document.hidden) return; // the phone's alert service plays it
    const { body } = page('schPop', (KIND[d.kind] || '📢') + ' ' + d.school, d.stu || ''); const c = card(); if (d.title) c.append(el('h3', null, d.title)); if (d.text) c.append(el('p', null, d.text));
    let a = null; if (d.voice) { a = el('audio'); a.controls = true; a.src = d.voice; a.style.width = '100%'; c.append(a); }
    if (d.ask) { const r = el('div', 'sc-chips'); for (const v of d.ask) r.append(btn('sc-chip', v, async () => { if (/Pay|కట్టు/.test(v)) { const k = (S.me && S.me.kids || []).find((y) => y.name === d.stu); if (k) return S.kid(k.id, 'pay'); } try { await api('/api/sch/msg/' + d.id + '/reply', { method: 'POST', body: JSON.stringify({ v }) }); toast('✅ ' + v); } catch (e) { toast(e.message); } })); c.append(r); }
    if (d.rcpt) c.append(btn('sc-b w', '🧾 ' + T('రసీదు', 'Receipt'), () => S.receipt(d.rcpt)));
    body.append(c); api('/api/sch/msg/' + d.id + '/heard', { method: 'POST', body: '{}' }).catch(() => {});
    const after = d.say && typeof window.gsSpeakWait === 'function' ? window.gsSpeakWait(d) : Promise.resolve();
    if (a) after.then(() => { if (a.isConnected) a.play().catch(() => {}); });
  };
  S.ev = (name, d) => {
    if (name === 'sch:live' && S.liveDraw && d.sid === S.deskSid) S.liveDraw();
    if (name === 'sch:live' && S.compDraw && document.getElementById('schComps')) S.compDraw();
    if (name === 'sch:bus' && S.busDraw) S.busDraw(d.bus);
    if (name === 'sch:pay' && d.sid === S.deskSid) toast('💳 ' + T('కొత్త ఫీజు చెల్లింపు నిర్ధారించాలి', 'A fee payment to confirm'));
    if (name === 'sch:leave') toast('🙏 ' + T('సెలవు అభ్యర్థన: ', 'Leave request: ') + d.name);
    if (name === 'sch:me' && document.getElementById('schHome')) S.open();
    if (name === 'sch:me') { S.billC = null; const sid = S.deskSid, old = S.desk && S.desk.s ? JSON.stringify(S.desk.s.feats) : ''; // v519: an option switched on / off (plan paid or ended) — redraw the desk tabs
      if (sid) api('/api/sch/me').then((m) => { S.me = m; const n = m.own.find((x) => x.id === sid) || m.staff.find((x) => x.id === sid); if (n && JSON.stringify(n.feats) !== old && S.deskSid === sid) { const on = document.querySelector('#schDesk .sc-tabs-top .sc-chip.on'); toast('💎 ' + T('మీ స్కూల్ ఆప్షన్లు మారాయి', 'Your school options changed')); S.desk(sid, S.deskRole, on ? on.dataset.k : 'live'); } }).catch(() => {}); }
  };

  // ---------- register / join ----------
  S.register = () => {
    const { pg, body } = page('schReg', '🏫 ' + T('స్కూల్ / కాలేజీ నమోదు', 'Register school / college'));
    const f = { name: inp(T('స్కూల్ / కాలేజీ పేరు', 'School / college name')), village: inp(T('ఊరు / పట్టణం', 'Town / village')), mandal: inp(T('మండలం', 'Mandal')), district: inp(T('జిల్లా', 'District')), principal: inp(T('ప్రిన్సిపాల్ పేరు', 'Principal name')), phone: inp(T('ఆఫీస్ ఫోన్ (10 అంకెలు)', 'Office phone (10 digits)'), '', 'tel'), upi: inp(T('స్కూల్ UPI ID (ఐచ్ఛికం, ఫీజు కోసం)', 'School UPI ID (optional, for fees)')) };
    const kind = el('div', 'sc-chips'); let K = 'school'; for (const [k, l] of [['school', T('స్కూల్', 'School')], ['jrcollege', T('జూనియర్ కాలేజీ', 'Junior college')], ['degree', T('డిగ్రీ కాలేజీ', 'Degree college')], ['other', T('ఇతర', 'Other')]]) { const b = btn('sc-chip' + (k === K ? ' on' : ''), l, () => { K = k; kind.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); kind.append(b); }
    body.append(lab(T('రకం', 'Type')), kind); for (const [k, i] of Object.entries(f)) { body.append(lab(i.placeholder), i); }
    let photo = null; const ph = el('input'); ph.type = 'file'; ph.accept = 'image/*'; ph.onchange = () => { photo = ph.files[0] || null; }; body.append(lab('📷 ' + T('స్కూల్ బోర్డ్ ఫోటో', 'Photo of the school board')), ph);
    body.append(el('p', 'sc-note', '🔒 ' + T('Maata team మీ ఆఫీస్ నంబర్‌కి కాల్ చేసి చెక్ చేస్తుంది. Aadhaar, OTP, బ్యాంక్ వివరాలు అడగము.', 'The Maata team calls your office number to check. We never ask for Aadhaar, OTP or bank details.')));
    const go = btn('sc-b g w', '✅ ' + T('Check కోసం పంపు', 'Send for check'), async () => {
      go.disabled = true; try { const b = { kind: K }; for (const [k, i] of Object.entries(f)) b[k] = i.value.trim(); if (photo) b.photo = await fileTo(photo); await api('/api/sch/register', { method: 'POST', body: JSON.stringify(b) }); pg.remove(); toast('✅ ' + T('పంపాం. ఆమోదం అవ్వగానే నోటిఫికేషన్ వస్తుంది.', 'Sent. You get a notification when it is approved.')); S.open(); } catch (e) { toast(e.message); go.disabled = false; } });
    body.append(go);
  };
  S.join = async (code) => {
    if (!code) code = prompt(T('స్కూల్ కోడ్ (6 అక్షరాలు) రాయండి — బ్రోచర్ / QR కింద ఉంటుంది', 'Write the 6-letter school code (under the QR on the brochure)')); if (!code) return;
    try { const s = await api('/api/sch/code/' + encodeURIComponent(code.trim())); if (s.mine) return S.open();
      const { body } = page('schJoin', '🏫 ' + s.name, s.village); const c = card(); c.append(el('p', null, T('మీ ఫోన్ నంబర్ ఈ స్కూల్ లిస్ట్‌లో లేదు. మీ పిల్లల పేరు, తరగతి, ఈ నంబర్ స్కూల్ ఆఫీస్‌కి చెప్పండి — వాళ్ళు చేర్చగానే ఇక్కడ వస్తుంది.', 'Your number is not in this school’s list. Tell the school office your child’s name, class and this number — it shows here once they add it.')));
      if (s.phone) { const a = el('a', 'sc-b w', '📞 ' + T('స్కూల్‌కి కాల్', 'Call the school') + ' · ' + s.phone); a.href = 'tel:' + s.phone; a.style.cssText = 'display:block;text-align:center;text-decoration:none'; c.append(a); } body.append(c);
    } catch (e) { toast(e.message); }
  };

  // ================= 🧒 PARENT: one child =================
  S.kid = async (id, focus) => {
    let k; try { k = await api('/api/sch/kid/' + id); } catch (e) { return toast(e.message); }
    const { body } = page('schKid', '🧒 ' + k.name, k.school + ' · ' + k.cls);
    const at = card(); const pct = k.pct; at.append(el('h3', null, '📋 ' + T('ఈ నెల హాజరు', 'Attendance this month')));
    const r = el('div', 'sc-row'); const ring = el('div'); ring.style.cssText = 'flex:0 0 74px;height:74px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:800;background:conic-gradient(' + (pct == null ? '#ccc 0 100%' : (pct < 75 ? '#D7263D' : '#1DA05A') + ' 0 ' + pct + '%,#EEE6D2 ' + pct + '%') + ')'; const inner = el('div', null, pct == null ? '–' : pct + '%'); inner.style.cssText = 'width:56px;height:56px;border-radius:50%;background:var(--panel,#fff);display:flex;align-items:center;justify-content:center'; ring.append(inner);
    const cnt = (v) => k.month.filter((x) => x.v === v).length; r.append(ring, el('div', 'sc-note', '✅ ' + (cnt('P') + cnt('L')) + ' · 🔴 ' + cnt('A') + ' · 🟠 ' + cnt('L') + ' · 🔵 ' + cnt('V') + (pct != null && pct < 75 ? '\n⚠️ ' + T('75% కంటే తక్కువ', 'Below 75%') : ''))); at.append(r);
    const days = el('div', 'sc-chips'); days.style.marginTop = '8px'; for (const x of k.month) days.append(el('span', 'sc-tag ' + { P: 'sc-ok', A: 'sc-bad', L: 'sc-w', V: 'sc-bl' }[x.v], x.d.slice(8) + ' ' + { P: '✓', A: '✗', L: 'L', V: 'S' }[x.v])); at.append(days);
    at.append(btn('sc-b l w', '🙏 ' + T('సెలవు అడగండి', 'Ask for leave'), () => leaveForm({ stu: k.id, name: k.name }))); body.append(at);
    const KF = (x) => !k.feats || k.feats[x] !== false;
    if (KF('comp')) { const cp = card(); cp.id = 'scCompK'; cp.append(el('h3', null, '📝 ' + T('ఫిర్యాదు / సూచన', 'Complaint / suggestion')), el('p', 'sc-note', T('ప్రిన్సిపాల్, ఆఫీస్ మాత్రమే చూస్తారు. జవాబు వస్తే మీకు వాయిస్ అలర్ట్ వస్తుంది.', 'Only the principal and office see it. You get a voice alert when they reply.')), btn('sc-b w', '📝 ' + T('ఫిర్యాదు చేయండి', 'Make a complaint'), () => compForm(k))); const ls = el('div'); cp.append(ls); body.append(cp);
      api('/api/sch/complaints/mine').then((d) => { for (const c of d.list.filter((x) => x.stu === k.id).slice(0, 10)) ls.append(compLi(c, () => S.comp(c.id))); }).catch(() => {}); }
    const fee = card(); fee.id = 'scFee'; fee.append(el('h3', null, '💰 ' + T('ఫీజు', 'Fees') + (k.fee ? ' · ' + k.fee.year : '')));
    if (k.fee) { const ln = (a, v, col) => { const r2 = el('div', 'sc-li'); r2.append(el('span', null, a), el('b', null, v)); if (col) r2.lastChild.style.color = col; fee.append(r2); }; ln(T('ఈ ఏడాది ఫీజు', 'This year’s fee'), rs(k.fee.total)); if (k.fee.prev) ln(T('గత ఏడాది బాకీ', 'Last year’s due'), '+ ' + rs(k.fee.prev), '#B3261E'); if (k.fee.conc) ln(T('తగ్గింపు', 'Concession'), '− ' + rs(k.fee.conc), '#1F9D55'); ln(T('కట్టింది', 'Paid'), '− ' + rs(k.fee.paid), '#1F9D55'); ln(T('మిగిలిన బాకీ', 'Balance due'), k.fee.due ? rs(k.fee.due) : '₹0 ✓', k.fee.due ? '#D7263D' : '#1F9D55'); fee.lastChild.style.border = '2px solid ' + (k.fee.due ? '#D7263D' : '#1F9D55'); if (k.fee.next) fee.append(el('div', 'sc-note', '🗓️ ' + T('తర్వాతి వాయిదా: ', 'Next term: ') + k.fee.next.n + ' · ' + k.fee.next.d.split('-').reverse().join('-'))); }
    else fee.append(el('div', null, k.due ? T('బాకీ: ', 'Due: ') + rs(k.due) + (k.dueDate ? ' · ' + T('చివరి తేదీ ', 'by ') + k.dueDate : '') : '✅ ' + T('బాకీ లేదు', 'Nothing due')));
    if (k.upi) fee.append(btn('sc-b g w', '💳 ' + T('UPI తో స్కూల్‌కి కట్టండి', 'Pay the school by UPI'), () => payUpi(k)));
    fee.append(btn('sc-b l w', '✅ ' + T('నేను కట్టాను — స్కూల్‌కి తెలియజేయండి', 'I paid — tell the school'), () => paidForm(k)));
    if (k.receipts.length) { fee.append(lab('🧾 ' + T('రసీదులు', 'Receipts'))); for (const p of k.receipts) { const li = el('div', 'sc-li'); li.style.cursor = 'pointer'; li.append(el('span', 'sc-ic', p.state === 'ok' ? '🧾' : p.state === 'no' ? '❌' : '⏳'), el('div', 't')); li.lastChild.append(el('b', null, rs(p.amount) + ' · ' + (p.no || T('స్కూల్ చెక్ చేస్తోంది', 'School is checking'))), el('small', null, when(p.at) + (p.state === 'no' ? ' · ' + p.why : ''))); if (p.state === 'ok') li.onclick = () => S.receipt(p.id); fee.append(li); } }
    if (KF('fees') || k.fee) body.append(fee);
    if (k.busId && KF('bus')) { const b = card(); b.append(el('h3', null, '🚌 ' + T('స్కూల్ బస్', 'School bus') + (k.stop ? ' · ' + k.stop : '')), btn('sc-b w', '🚌 ' + T('బస్ ఎక్కడుందో చూడండి', 'Where is the bus'), () => S.busView(k.sid, k.busId, k.stop))); body.append(b); }
    if (focus === 'pay') setTimeout(() => fee.scrollIntoView({ behavior: 'smooth' }), 300);
  };
  async function payUpi(k) {
    try { const d = await api('/api/sch/kid/' + k.id + '/upi?amount=' + (k.due || '')); const { body } = page('schUpi', '💳 ' + rs(d.amount), k.school); const c = card(); c.style.textAlign = 'center'; const q = qrBox(d.svg, 220); c.append(q, el('div', 'sc-note', 'UPI: ' + d.upi));
      const a = el('a', 'sc-b g w', '📲 ' + T('UPI యాప్ తెరవండి', 'Open UPI app')); a.href = d.link; a.style.cssText = 'display:block;text-decoration:none;text-align:center'; c.append(a, el('p', 'sc-note', T('కట్టిన తర్వాత "నేను కట్టాను" నొక్కి UTR నంబర్ పంపండి — స్కూల్ చెక్ చేసి రసీదు పంపుతుంది.', 'After paying, tap “I paid” and send the UTR number — the school checks and sends the receipt.')), btn('sc-b l w', '✅ ' + T('నేను కట్టాను', 'I paid'), () => paidForm(k, d.amount))); body.append(c);
    } catch (e) { toast(e.message); }
  }
  function paidForm(k, amt) {
    const { pg, body } = page('schPaid', '✅ ' + T('ఫీజు కట్టాను', 'I paid the fee'), k.name); const a = inp(T('మొత్తం ₹', 'Amount ₹'), amt || k.due || '', 'number'), u = inp(T('UTR / UPI రెఫరెన్స్ నంబర్ (12 అంకెలు)', 'UTR / UPI reference number (12 digits)'));
    let shot = null; const f = el('input'); f.type = 'file'; f.accept = 'image/*'; f.onchange = () => { shot = f.files[0] || null; };
    body.append(lab(a.placeholder), a, lab(u.placeholder), u, lab('📷 ' + T('పేమెంట్ స్క్రీన్‌షాట్ (ఐచ్ఛికం)', 'Payment screenshot (optional)')), f, el('p', 'sc-note', T('UPI యాప్‌లో పేమెంట్ వివరాల్లో UTR / Transaction ID ఉంటుంది.', 'The UTR / Transaction ID is in the payment details of your UPI app.')));
    const go = btn('sc-b g w', T('స్కూల్‌కి పంపు', 'Send to school'), async () => { go.disabled = true; try { const b = { stu: k.id, amount: Number(a.value), utr: u.value.trim() }; if (shot) b.shot = await fileTo(shot); await api('/api/sch/pay/claim', { method: 'POST', body: JSON.stringify(b) }); pg.remove(); toast('✅ ' + T('పంపాం. స్కూల్ చెక్ చేయగానే రసీదు వస్తుంది.', 'Sent. The receipt comes when the school checks.')); S.kid(k.id); } catch (e) { toast(e.message); go.disabled = false; } });
    body.append(go);
  }
  function leaveForm(o) {
    const { pg, body } = page('schLeave', '🙏 ' + T('సెలవు', 'Leave'), o.name || ''); let D = day(); const dd = el('div', 'sc-chips'); const d2 = inp('', D, 'date');
    for (const [k, l] of [[day(), T('ఈరోజు', 'Today')], [day(Date.now() + 864e5), T('రేపు', 'Tomorrow')]]) { const b = btn('sc-chip' + (k === D ? ' on' : ''), l, () => { D = k; d2.value = k; dd.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); dd.append(b); }
    d2.onchange = () => { D = d2.value; dd.querySelectorAll('.sc-chip').forEach((x) => x.classList.remove('on')); };
    const why = el('textarea', 'sc-ta'); why.placeholder = T('కారణం — ఉదా: జ్వరం, ఊరికి వెళ్తున్నాం', 'Reason — e.g. fever, going to our village');
    body.append(lab(T('ఎప్పుడు', 'When')), dd, d2, lab(T('కారణం', 'Reason')), why);
    const go = btn('sc-b g w', '📨 ' + T('పంపు', 'Send'), async () => { go.disabled = true; try { await api('/api/sch/leave', { method: 'POST', body: JSON.stringify({ ...o, date: D, reason: why.value.trim() }) }); pg.remove(); toast('✅ ' + T('సెలవు పంపాం', 'Leave sent')); } catch (e) { toast(e.message); go.disabled = false; } });
    body.append(go);
  }
  // ================= 📝 v481 complaints =================
  const COMP_CAT = [['teacher', '👩‍🏫', 'టీచర్', 'Teacher'], ['study', '📚', 'చదువు', 'Studies'], ['fees', '💰', 'ఫీజు', 'Fees'], ['bus', '🚌', 'బస్', 'Bus'], ['food', '🍲', 'భోజనం / నీళ్ళు', 'Food / water'], ['clean', '🚻', 'శుభ్రత', 'Cleanliness'], ['safety', '🛡️', 'భద్రత / గొడవ', 'Safety / bullying'], ['idea', '💡', 'సూచన', 'Suggestion'], ['other', '📝', 'ఇతర', 'Other']];
  const COMP_ST = { open: ['🆕', 'కొత్తది', 'New', 'sc-bad'], seen: ['👀', 'చూస్తున్నాం', 'Looking into it', 'sc-w'], done: ['✅', 'పరిష్కారమైంది', 'Solved', 'sc-ok'] };
  const compLi = (c, fn, head) => { const st = COMP_ST[c.state] || COMP_ST.open, li = el('div', 'sc-li'); li.style.cursor = 'pointer'; li.append(el('span', 'sc-ic', c.catName[0]), el('div', 't'), el('span', 'sc-tag ' + st[3], st[0] + ' ' + T(st[1], st[2]))); li.children[1].append(el('b', null, T(c.catName[1], c.catName[2]) + (head ? ' · ' + c.kid + ' (' + c.cls + ')' : '')), el('small', null, (c.text ? c.text.slice(0, 70) : '🎙️ ' + T('వాయిస్', 'Voice')) + ' · ' + when(c.at) + (c.replies.length ? ' · 💬 ' + c.replies.length : ''))); li.onclick = fn; return li; };
  const shrink = (file) => new Promise((ok) => { const u = URL.createObjectURL(file), im = new Image(); im.onload = () => { const m = 1280, r = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); c.toBlob((b) => ok(b || file), 'image/jpeg', 0.8); }; im.onerror = () => ok(file); im.src = u; });
  function compForm(k) {
    const { pg, body } = page('schCompF', '📝 ' + T('ఫిర్యాదు / సూచన', 'Complaint / suggestion'), k.name + ' · ' + k.school);
    let cat = ''; const R = {}; let photo = null;
    const cats = el('div', 'sc-chips'); for (const [id, ic, te, en] of COMP_CAT) { const b = btn('sc-chip', ic + ' ' + T(te, en), () => { cat = id; cats.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); cats.append(b); }
    const tx = el('textarea', 'sc-ta'); tx.maxLength = 600; tx.placeholder = T('ఏమి జరిగిందో రాయండి — ఉదా: బస్ రోజూ 20 నిమిషాలు లేట్‌గా వస్తోంది', 'Write what happened — e.g. the bus comes 20 minutes late every day');
    const rb = el('div'); recorder(rb, R);
    const ph = el('input'); ph.type = 'file'; ph.accept = 'image/*'; ph.hidden = true; const prev = el('div');
    const phB = btn('sc-b l w', '📷 ' + T('ఫోటో జత చేయండి (ఉంటే)', 'Add a photo (optional)'), () => ph.click());
    ph.onchange = async () => { const f = ph.files && ph.files[0]; if (!f) return; photo = await shrink(f); prev.innerHTML = ''; const i = el('img'); i.src = URL.createObjectURL(photo); i.style.cssText = 'max-width:100%;max-height:220px;border-radius:12px;display:block;margin:6px 0'; prev.append(i, btn('sc-b l', '✖ ' + T('తీసేయి', 'Remove'), () => { photo = null; prev.innerHTML = ''; ph.value = ''; })); };
    body.append(lab(T('దేని గురించి?', 'About what?')), cats, lab(T('మీ ఫిర్యాదు', 'Your complaint')), tx, lab('🎙️ ' + T('లేదా మీ గొంతుతో చెప్పండి', 'Or say it in your voice')), rb, phB, ph, prev,
      el('p', 'sc-note', '🔒 ' + T('ప్రిన్సిపాల్, ఆఫీస్ మాత్రమే చూస్తారు — టీచర్లకు కనిపించదు.', 'Only the principal and office see it — not the teachers.')));
    const go = btn('sc-b g w', '📨 ' + T('పంపు', 'Send'), async () => {
      if (!cat) return toast(T('దేని గురించో ఎంచుకోండి', 'Choose what it is about'));
      if (tx.value.trim().length < 3 && !R.blob) return toast(T('రాయండి లేదా గొంతుతో చెప్పండి', 'Write it or say it in your voice'));
      go.disabled = true;
      try { const voice = R.blob ? await fileTo(R.blob) : '', pid = photo ? await fileTo(photo) : '';
        const c = await api('/api/sch/complaint', { method: 'POST', body: JSON.stringify({ stu: k.id, cat, text: tx.value.trim(), voice, photo: pid }) });
        pg.remove(); toast('✅ ' + T('ఫిర్యాదు స్కూల్‌కి పంపాం', 'Complaint sent to the school')); S.comp(c.id);
        const ls = document.querySelector('#scCompK > div'); if (ls) ls.prepend(compLi(c, () => S.comp(c.id)));
      } catch (e) { toast(e.message); go.disabled = false; }
    });
    body.append(go);
  }
  S.comp = async (id) => { // one complaint — the parent sees status & replies; the principal / office also answers
    let c; try { c = await api('/api/sch/complaint/' + id); } catch (e) { return toast(e.message); }
    document.getElementById('schComp')?.remove();
    const { pg, body } = page('schComp', c.catName[0] + ' ' + T(c.catName[1], c.catName[2]), c.kid + ' · ' + c.cls);
    const st = COMP_ST[c.state] || COMP_ST.open, top = card();
    top.append(el('div', 'sc-row'));
    top.firstChild.append(el('span', 'sc-tag ' + st[3], st[0] + ' ' + T(st[1], st[2])), el('small', 'sc-note', when(c.at)));
    if (c.head) { const w = el('div', 'sc-li'); w.append(el('span', 'sc-ic', '👤'), el('div', 't')); w.lastChild.append(el('b', null, (c.who || '') + ' · ' + T('పేరెంట్', 'Parent')), el('small', null, c.kid + ' (' + c.cls + ')')); if (c.phone) { const a = el('a', 'sc-b l', '📞 ' + T('కాల్', 'Call')); a.href = 'tel:' + c.phone; a.style.textDecoration = 'none'; w.append(a); } top.append(w); }
    if (c.text) { const p = el('p'); p.style.cssText = 'white-space:pre-wrap;margin:8px 0;font-size:15.5px'; p.textContent = c.text; top.append(p); }
    if (c.voice) { const a = el('audio'); a.controls = true; a.src = c.voice; a.style.width = '100%'; top.append(a); }
    if (c.photo) { const i = el('img'); i.src = c.photo; i.style.cssText = 'max-width:100%;border-radius:12px;margin-top:8px;display:block'; top.append(i); }
    body.append(top);
    const rp = card(); rp.append(el('h3', null, '💬 ' + T('స్కూల్ జవాబు', 'School reply')));
    if (!c.replies.length) rp.append(el('div', 'sc-note', c.head ? T('ఇంకా జవాబు ఇవ్వలేదు', 'Not answered yet') : T('స్కూల్ చూసి జవాబు ఇస్తుంది. జవాబు రాగానే వాయిస్ అలర్ట్ వస్తుంది.', 'The school will reply. You get a voice alert.')));
    for (const r of c.replies) { const b = el('div', 'sc-li'); b.append(el('span', 'sc-ic', '🏫'), el('div', 't')); b.lastChild.append(el('b', null, r.t), el('small', null, r.by + ' · ' + when(r.at))); b.lastChild.firstChild.style.cssText = 'font-weight:500;white-space:pre-wrap'; rp.append(b); }
    body.append(rp);
    if (!c.head) return;
    const ans = card(); ans.append(el('h3', null, '✍️ ' + T('జవాబు ఇవ్వండి', 'Reply')));
    let S2 = c.state === 'open' ? 'seen' : c.state; const sc = el('div', 'sc-chips');
    for (const k of ['seen', 'done']) { const b = btn('sc-chip' + (k === S2 ? ' on' : ''), COMP_ST[k][0] + ' ' + T(COMP_ST[k][1], COMP_ST[k][2]), () => { S2 = k; sc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); sc.append(b); }
    const tx = el('textarea', 'sc-ta'); tx.maxLength = 500; tx.placeholder = T('ఉదా: డ్రైవర్‌తో మాట్లాడాం, రేపటి నుండి సమయానికి వస్తుంది.', 'e.g. We spoke to the driver; the bus will be on time from tomorrow.');
    const go = btn('sc-b g w', '📨 ' + T('పంపు — పేరెంట్‌కి వాయిస్ అలర్ట్', 'Send — voice alert to the parent'), async () => {
      if (!tx.value.trim() && S2 === c.state) return toast(T('జవాబు రాయండి', 'Write a reply'));
      go.disabled = true; try { await api('/api/sch/' + c.sid + '/complaints/' + c.id, { method: 'POST', body: JSON.stringify({ state: S2, reply: tx.value.trim() }) }); toast('✅ ' + T('పంపాం', 'Sent')); S.comp(c.id); } catch (e) { toast(e.message); go.disabled = false; }
    });
    ans.append(lab(T('స్థితి', 'Status')), sc, tx, go); body.append(ans);
    if (c.state === 'open') api('/api/sch/' + c.sid + '/complaints/' + c.id, { method: 'POST', body: JSON.stringify({ state: 'seen' }) }).catch(() => {});
  };
  S.comps = (sid, name) => { // principal / office: all complaints
    const { body } = page('schComps', '📝 ' + T('ఫిర్యాదులు', 'Complaints'), name || '');
    let F = 'open'; const fc = el('div', 'sc-chips'), ls = el('div'); body.append(fc, ls);
    const draw = S.compDraw = async () => {
      let d; try { d = await api('/api/sch/' + sid + '/complaints'); } catch (e) { ls.textContent = e.message; return; }
      fc.innerHTML = ''; for (const [k, t] of [['open', '🆕 ' + T('కొత్తవి', 'New') + ' ' + d.open], ['seen', '👀 ' + T('చూస్తున్నవి', 'Looking') + ' ' + d.seen], ['done', '✅ ' + T('పరిష్కారం', 'Solved')], ['all', T('అన్నీ', 'All')]]) fc.append(btn('sc-chip' + (k === F ? ' on' : ''), t, () => { F = k; draw(); }));
      ls.innerHTML = ''; const L = d.list.filter((c) => F === 'all' || c.state === F); const cd = card(); for (const c of L) cd.append(compLi(c, () => S.comp(c.id), true));
      if (!L.length) cd.append(el('div', 'sc-note', F === 'open' ? '🎉 ' + T('కొత్త ఫిర్యాదులు లేవు', 'No new complaints') : '—')); ls.append(cd);
    };
    draw();
  };
  // v485: round school seal — the school's name around the ring, PAID ✓ in the middle
  const graphemes = (t) => { try { return [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)].map((x) => x.segment); } catch { return [...t]; } };
  const sealName = (p) => String(p.school || 'SCHOOL').toUpperCase();
  function sealEl(p) {
    const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'), mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
    sv.setAttribute('viewBox', '0 0 120 120'); sv.setAttribute('class', 'sc-seal'); sv.setAttribute('aria-label', 'PAID · ' + p.school);
    const C = '#1B7A43', id = 'scSeal' + Math.random().toString(36).slice(2, 7), r = 42, L = 2 * Math.PI * r;
    sv.append(mk('circle', { cx: 60, cy: 60, r: 57, fill: 'none', stroke: C, 'stroke-width': 3 }), mk('circle', { cx: 60, cy: 60, r: 33, fill: 'none', stroke: C, 'stroke-width': 1.6 }));
    sv.append(mk('path', { id, d: `M60,60 m-${r},0 a${r},${r} 0 1,1 ${2 * r},0 a${r},${r} 0 1,1 -${2 * r},0`, fill: 'none' }));
    const nm = sealName(p), fs = Math.max(5.5, Math.min(10, (L * 0.9) / ((graphemes(nm).length + 2) * 0.72)));
    const t = mk('text', { fill: C, 'font-size': fs.toFixed(1), 'font-weight': 700, 'dominant-baseline': 'middle' }), tp = mk('textPath', { href: '#' + id, textLength: (L * 0.93).toFixed(1), lengthAdjust: 'spacing' }); tp.setAttributeNS('http://www.w3.org/1999/xlink', 'xlink:href', '#' + id); tp.textContent = nm + ' ★'; t.append(tp); sv.append(t);
    const c1 = mk('text', { x: 60, y: 66, 'text-anchor': 'middle', fill: C, 'font-size': 13, 'font-weight': 900 }); c1.textContent = 'PAID'; sv.append(c1);
    const c2 = mk('text', { x: 60, y: 80, 'text-anchor': 'middle', fill: C, 'font-size': 11, 'font-weight': 900 }); c2.textContent = '✓'; sv.append(c2);
    const c3 = mk('text', { x: 60, y: 50, 'text-anchor': 'middle', fill: C, 'font-size': 6, 'font-weight': 700 }); c3.textContent = new Date(p.at).toLocaleDateString('en-IN'); sv.append(c3);
    sv.setAttribute('font-family', 'Roboto, system-ui, "Noto Sans Telugu", sans-serif'); sv.setAttribute('xmlns', NS); sv.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
    const im = el('img', 'sc-seal'); im.alt = 'PAID · ' + p.school; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(sv)); return im; // an image, so the app's icon CSS cannot touch it
  }
  function sealDraw(g, p, cx, cy, R, F) { // the same seal on the picture / PDF
    const C = '#1B7A43'; g.save(); g.translate(cx, cy); g.rotate(-0.17); g.strokeStyle = C; g.fillStyle = C;
    g.lineWidth = R * 0.05; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke(); g.lineWidth = R * 0.028; g.beginPath(); g.arc(0, 0, R * 0.58, 0, Math.PI * 2); g.stroke();
    const parts = graphemes(sealName(p) + ' ★ '), rr = R * 0.79; let fs = R * 0.2; g.font = F(800, fs);
    const w = (s) => g.measureText(s).width; let tot = parts.reduce((a, s) => a + w(s) + fs * 0.08, 0); const room = 2 * Math.PI * rr * 0.97;
    if (tot > room) { fs *= room / tot; g.font = F(800, fs); tot = parts.reduce((a, s) => a + w(s) + fs * 0.08, 0); }
    const sp = (room - tot) / parts.length; let a = -Math.PI / 2 - (tot + sp * parts.length) / rr / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const s of parts) { const cw = w(s) + fs * 0.08 + sp; a += cw / rr / 2; g.save(); g.rotate(a + Math.PI / 2); g.fillText(s, 0, -rr); g.restore(); a += cw / rr / 2; }
    g.font = F(900, R * 0.3); g.fillText('PAID', 0, R * 0.02); g.font = F(900, R * 0.24); g.fillText('✓', 0, R * 0.3); g.font = F(700, R * 0.12); g.fillText(new Date(p.at).toLocaleDateString('en-IN'), 0, -R * 0.24);
    g.restore(); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  }
  S.receipt = async (id) => {
    let p; try { p = await api('/api/sch/receipt/' + id); } catch (e) { return toast(e.message); }
    const { pg, body } = page('scRcpt', '🧾 ' + T('ఫీజు రసీదు', 'Fee receipt'), p.no);
    const r = el('div', 'sc-rc'); r.innerHTML = '<div class="h"><b style="font-size:16px"></b><div style="font-size:12px;opacity:.9"></div></div><div class="b"></div>'; r.querySelector('.h b').textContent = '🏫 ' + p.school; r.querySelector('.h div').textContent = p.place + (p.phone ? ' · 📞 ' + p.phone : '');
    const b = r.querySelector('.b'), ln = (a, v, cls) => { const d = el('div', 'ln' + (cls ? ' ' + cls : '')); d.append(el('span', null, a), el('b', null, v)); b.append(d); };
    ln(T('రసీదు నం.', 'Receipt no.'), p.no); ln(T('తేదీ', 'Date'), new Date(p.at).toLocaleDateString('en-IN')); ln(T('విద్యార్థి', 'Student'), p.stu); ln(T('తరగతి', 'Class') + (p.roll ? ' / Roll' : ''), p.cls + (p.roll ? ' · ' + p.roll : ''));
    b.append(el('hr'));
    if (p.plan) { ln(T('ఈ ఏడాది ఫీజు', 'This year’s fee') + (p.year ? ' (' + p.year + ')' : ''), rs(p.plan.total), 'sub'); if (p.plan.prev) ln(T('గత ఏడాది బాకీ', 'Last year’s due'), '+ ' + rs(p.plan.prev), 'sub'); if (p.plan.conc) ln(T('తగ్గింపు', 'Concession'), '− ' + rs(p.plan.conc), 'sub'); if (p.plan.earlier) ln(T('ఇంతకు ముందు కట్టింది', 'Paid earlier'), '− ' + rs(p.plan.earlier), 'sub'); }
    if (p.before != null) ln(T('మొత్తం బాకీ (ఈ చెల్లింపుకు ముందు)', 'Total due (before this payment)'), rs(p.before));
    ln(T('ఈరోజు కట్టింది', 'Paid now'), '− ' + rs(p.amount), 'paid');
    for (const h of p.heads) ln('   · ' + h.name, rs(h.amt), 'sub');
    ln(T('ఎలా', 'Mode'), p.mode.toUpperCase() + (p.utr ? ' · ' + p.utr : ''), 'sub');
    ln(T('మిగిలిన బాకీ', 'Balance due'), p.balance ? rs(p.balance) : '₹0 ✓', 'tot ' + (p.balance ? 'due' : 'clear'));
    if (p.before != null && p.amount > p.before) ln(T('ముందస్తుగా కట్టింది', 'Paid in advance'), rs(p.amount - p.before), 'sub');
    if (p.next) ln('📅 ' + T('తర్వాతి వాయిదా', 'Next installment') + ' · ' + p.next.n, rs(p.next.a) + ' · ' + p.next.d.split('-').reverse().join('-'), 'sub');
    const f = el('div', 'ln'); f.style.marginTop = '8px'; f.append(el('small', null, T('ఆఫీస్: ', 'Office: ') + p.by + ' · Maata ద్వారా'), sealEl(p)); f.style.alignItems = 'flex-end'; b.append(f);
    body.append(r); const row = el('div', 'sc-row sc-noprint'); row.style.marginTop = '10px';
    const busy = (fn) => async (ev) => { const b0 = ev.currentTarget; b0.disabled = true; try { await fn(); } catch (e) { toast(T('మళ్ళీ ప్రయత్నించండి', 'Try again')); } finally { b0.disabled = false; } };
    row.append(btn('sc-b', '🖨️ ' + T('ప్రింట్', 'Print'), busy(() => rcptPrint(p))), btn('sc-b', '📄 PDF', busy(() => rcptPdf(p))), btn('sc-b g', '📤 ' + T('షేర్ (WhatsApp)', 'Share (WhatsApp)'), busy(() => rcptShare(p))));
    body.append(row);
  };

  // v480: the receipt as a picture / PDF — works inside the Maata app (no browser print / share there)
  const rcptText = (p) => '🧾 ' + p.school + '\n' + T('రసీదు ', 'Receipt ') + p.no + '\n' + p.stu + ' (' + p.cls + ')\n' + (p.before != null ? T('మొత్తం బాకీ ', 'Total due ') + rs(p.before) + '\n' : '') + T('కట్టింది − ', 'Paid − ') + rs(p.amount) + ' · ' + new Date(p.at).toLocaleDateString('en-IN') + '\n' + T('మిగిలిన బాకీ ', 'Balance due ') + (p.balance ? rs(p.balance) : '₹0 ✓');
  function rcptCanvas(p) {
    const W = 1240, M = 90, F = (w, sz) => w + ' ' + sz + 'px system-ui, Roboto, "Noto Sans Telugu", sans-serif';
    const lines = [[T('రసీదు నం.', 'Receipt no.'), p.no], [T('తేదీ', 'Date'), new Date(p.at).toLocaleDateString('en-IN')], [T('విద్యార్థి', 'Student'), p.stu], [T('తరగతి', 'Class') + (p.roll ? ' / Roll' : ''), p.cls + (p.roll ? ' · ' + p.roll : '')]];
    const heads = (p.heads || []).map((h) => [h.name, rs(h.amt)]);
    const H = 420 + lines.length * 74 + heads.length * 74 + (5 + (p.plan ? 4 : 0) + (p.next ? 1 : 0)) * 74 + 360;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1A3E8C'; g.fillRect(0, 0, W, 230);
    g.fillStyle = '#fff'; g.font = F(700, 58); g.fillText('🏫 ' + p.school, M, 105, W - 2 * M); g.font = F(400, 36); g.globalAlpha = .9; g.fillText((p.place || '') + (p.phone ? ' · 📞 ' + p.phone : ''), M, 170, W - 2 * M); g.globalAlpha = 1;
    g.fillStyle = '#1d1b16'; g.font = F(700, 44); g.fillText('🧾 ' + T('ఫీజు రసీదు', 'Fee receipt'), M, 310);
    let y = 400; const ln = (a, v, bold, col) => { g.textAlign = 'left'; g.fillStyle = '#5b5348'; g.font = F(bold ? 700 : 400, 38); g.fillText(a, M, y, 520); g.textAlign = 'right'; g.fillStyle = col || '#1d1b16'; g.font = F(700, 40); g.fillText(v, W - M, y, W - 2 * M - 540); g.textAlign = 'left'; y += 74; };
    for (const [a, v] of lines) ln(a, v);
    g.strokeStyle = '#d9d2c3'; g.lineWidth = 3; g.beginPath(); g.moveTo(M, y - 40); g.lineTo(W - M, y - 40); g.stroke(); y += 20;
    if (p.plan) { ln(T('ఈ ఏడాది ఫీజు', 'This year’s fee'), rs(p.plan.total)); if (p.plan.prev) ln(T('గత ఏడాది బాకీ', 'Last year’s due'), '+ ' + rs(p.plan.prev)); if (p.plan.conc) ln(T('తగ్గింపు', 'Concession'), '− ' + rs(p.plan.conc), false, '#1F9D55'); if (p.plan.earlier) ln(T('ఇంతకు ముందు కట్టింది', 'Paid earlier'), '− ' + rs(p.plan.earlier), false, '#1F9D55'); }
    if (p.before != null) ln(T('మొత్తం బాకీ (ముందు)', 'Total due (before)'), rs(p.before));
    ln(T('ఈరోజు కట్టింది', 'Paid now'), '− ' + rs(p.amount), true, '#1F9D55');
    for (const [a, v] of heads) ln('   · ' + a, v);
    ln(T('ఎలా', 'Mode'), String(p.mode || '').toUpperCase() + (p.utr ? ' · ' + p.utr : ''));
    g.strokeStyle = '#1A3E8C'; g.lineWidth = 5; g.beginPath(); g.moveTo(M, y - 40); g.lineTo(W - M, y - 40); g.stroke(); y += 24;
    { const due = p.balance; g.textAlign = 'left'; g.fillStyle = '#1d1b16'; g.font = F(800, 46); g.fillText(T('మిగిలిన బాకీ', 'Balance due'), M, y, 560); g.textAlign = 'right'; g.fillStyle = due ? '#B3261E' : '#1F9D55'; g.font = F(800, 52); g.fillText(due ? rs(due) : '₹0 ✓', W - M, y, W - 2 * M - 580); g.textAlign = 'left'; y += 84; }
    if (p.before != null && p.amount > p.before) ln(T('ముందస్తుగా కట్టింది', 'Paid in advance'), rs(p.amount - p.before));
    if (p.next) ln('📅 ' + T('తర్వాతి వాయిదా', 'Next installment') + ' · ' + p.next.n, rs(p.next.a) + ' · ' + p.next.d.split('-').reverse().join('-'));
    g.fillStyle = '#5b5348'; g.font = F(400, 32); g.fillText(T('ఆఫీస్: ', 'Office: ') + (p.by || '') + ' · Maata ద్వారా', M, H - 120, 700);
    sealDraw(g, p, W - M - 150, H - 175, 140, F);
    g.fillStyle = '#1F9D55'; g.font = F(700, 28); g.fillText('maataapp.com', M, H - 55);
    return c;
  }
  const rcptName = (p, ext) => 'Receipt-' + String(p.no || 'fee').replace(/[^A-Za-z0-9-]/g, '_') + ext;
  async function rcptShare(p) {
    const blob = await new Promise((ok) => rcptCanvas(p).toBlob(ok, 'image/png')), t = rcptText(p);
    if (typeof shareFileAny === 'function' && await shareFileAny(blob, rcptName(p, '.png'), 'image/png', t, T('రసీదు షేర్', 'Share receipt'))) return;
    if (navigator.canShare && typeof File === 'function') { const f = new File([blob], rcptName(p, '.png'), { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: t }); } catch { } return; } }
    if (typeof nativeShareText === 'function' && nativeShareText(t, T('రసీదు షేర్', 'Share receipt'))) return;
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = rcptName(p, '.png'); document.body.append(a); a.click(); a.remove(); toast(T('రసీదు బొమ్మ డౌన్‌లోడ్ అయింది', 'Receipt picture downloaded'));
  }
  // v548 🖨️ print the receipt: in the Maata app → Android print (Wi-Fi / any printer) or the shop's receipt printer (Maata Print setup); in a browser → the browser's print
  async function rcptPrint(p) {
    const A = window.MaataAndroid;
    if (!(A && A.docPrintEnd && A.shareFileStart && typeof pdfFromPages === 'function' && typeof PRD !== 'undefined')) { window.print(); return; }
    let thermal = false; try { const c = typeof prCfg === 'function' ? prCfg() : null; thermal = !!(c && typeof prReady === 'function' && prReady(c)); } catch {}
    const go = async (way) => {
      toast('🖨️ ' + T('ప్రింట్‌కి తయారు చేస్తున్నాం…', 'Getting it ready to print…'));
      const blob = await pdfFromPages([rcptCanvas(p)]), name = rcptName(p, '.pdf');
      if (!A.shareFileStart(name)) throw new Error('file');
      const buf = new Uint8Array(await blob.arrayBuffer()), step = 768 * 1024;
      for (let k = 0; k < buf.length; k += step) { let s2 = ''; const part = buf.subarray(k, k + step); for (let i = 0; i < part.length; i += 8192) s2 += String.fromCharCode.apply(null, part.subarray(i, i + 8192)); if (!A.shareFileChunk(btoa(s2))) throw new Error('file'); }
      const id = 'r' + ++PRD.seq, job = { id, mode: way, mime: 'application/pdf', name: 'Maata receipt ' + (p.no || ''), color: true, duplex: false, copies: 1, range: '' };
      if (way === 'thermal') { const c = prCfg(); Object.assign(job, { type: c.type, address: c.address, usbKey: c.usbKey, host: c.host, port: Number(c.port) || 9100, width: c.width, dark: c.dark, cut: c.cut !== false, slow: !!c.slow }); }
      const t = setTimeout(() => PRD.cb.delete(id), way === 'thermal' ? 120000 : 20000);
      PRD.cb.set(id, (st) => {
        if (st === 'open') { clearTimeout(t); PRD.cb.delete(id); toast('🖨️ ' + T('పైన ప్రింటర్ ఎంచుకుని 🖨️ నొక్కండి', 'Pick the printer at the top, then tap 🖨️'), 6000); return; }
        if (st === 'queued') return toast('🖨️ ' + T('ప్రింటర్‌కి పంపాం…', 'Sent to the printer…'));
        if (st === 'done') { clearTimeout(t); PRD.cb.delete(id); return toast('✅ ' + T('ప్రింట్ అయింది', 'Printed')); }
        if (st === 'cancelled') { PRD.cb.delete(id); return; }
        clearTimeout(t); PRD.cb.delete(id); toast('❌ ' + (st === 'noprint' ? T('ఈ ఫోన్‌లో ప్రింట్ సర్వీస్ లేదు — PDF సేవ్ చేసి ప్రింట్ చేయండి', 'No print service on this phone — save the PDF and print it') : T('ప్రింట్ కాలేదు — ప్రింటర్ ఆన్‌లో ఉందా, అదే Wi-Fi లో ఉందా చూడండి', 'Could not print — check the printer is on and on the same Wi-Fi')), 7000);
      });
      A.docPrintEnd(JSON.stringify(job));
    };
    if (!thermal) return go('system');
    const sh = el('div', 'sc-card'); sh.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:9999;box-shadow:0 10px 40px rgba(0,0,0,.25)';
    const x = (t, way) => btn('sc-b w', t, async () => { sh.remove(); try { await go(way); } catch { toast(T('మళ్ళీ ప్రయత్నించండి', 'Try again')); } });
    sh.append(el('h3', null, '🖨️ ' + T('ఏ ప్రింటర్?', 'Which printer?')), x('🖨️ ' + T('మామూలు ప్రింటర్ (A4 / Wi-Fi)', 'Normal printer (A4 / Wi-Fi)'), 'system'), x('🧾 ' + T('రసీదు ప్రింటర్ (2 / 3 అంగుళాలు)', 'Receipt printer (2 / 3 inch)'), 'thermal'), btn('sc-b l w', T('వద్దు', 'Cancel'), () => sh.remove()));
    document.body.append(sh);
  }
  async function rcptPdf(p) {
    if (typeof pdfFromPages !== 'function') return window.print(); // office computer page: the browser prints / saves PDF
    toast('📄 ' + T('PDF తయారవుతోంది…', 'Making the PDF…'));
    const blob = await pdfFromPages([rcptCanvas(p)]), name = rcptName(p, '.pdf'), A = window.MaataAndroid;
    if (A && A.saveFileEnd && A.shareFileStart && A.shareFileStart(name)) {
      const buf = new Uint8Array(await blob.arrayBuffer()), step = 768 * 1024; let ok = true;
      for (let k = 0; k < buf.length && ok; k += step) { let s2 = ''; const part = buf.subarray(k, k + step); for (let i = 0; i < part.length; i += 8192) s2 += String.fromCharCode.apply(null, part.subarray(i, i + 8192)); ok = A.shareFileChunk(btoa(s2)); }
      if (ok && A.saveFileEnd('application/pdf') === 'ok') { toast('📥 ' + T('PDF సేవ్ అయింది — Download › Maata', 'PDF saved — Download › Maata')); if (confirm(T('PDF సేవ్ అయింది. షేర్ కూడా చేయాలా?', 'PDF saved. Share it too?'))) await shareFileAny(blob, name, 'application/pdf', rcptText(p), T('రసీదు PDF', 'Receipt PDF')); return; }
    }
    if (typeof shareFileAny === 'function' && await shareFileAny(blob, name, 'application/pdf', rcptText(p), T('రసీదు PDF', 'Receipt PDF'))) return;
    if (typeof downloadBlob === 'function') { downloadBlob(blob, name); toast('📥 ' + T('PDF డౌన్‌లోడ్ అయింది', 'PDF downloaded')); } else window.print();
  }

  // ================= 🗂️ PRINCIPAL / OFFICE DESK =================
  // ==================== 🏫 v486 school accounts: fee structure · salaries · daybook · all reports · new year ====================
  const F = (s, k) => !!(s && s.feats ? s.feats[k] : ['msg', 'att', 'tatt', 'bus', 'fees', 'comp', 'reports'].includes(k));
  const MON_TE = ['జనవరి', 'ఫిబ్రవరి', 'మార్చి', 'ఏప్రిల్', 'మే', 'జూన్', 'జూలై', 'ఆగస్టు', 'సెప్టెంబర్', 'అక్టోబర్', 'నవంబర్', 'డిసెంబర్'];
  const monName = (m) => { const [y, mm] = String(m).split('-').map(Number); return (T(MON_TE[mm - 1], new Date(Date.UTC(y, mm - 1, 1)).toLocaleString('en', { month: 'long', timeZone: 'UTC' }))) + ' ' + y; };
  const chips = (list, cur, onPick) => { const w = el('div', 'sc-chips'); for (const [k, l] of list) { const b = btn('sc-chip' + (k === cur ? ' on' : ''), l, () => { w.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); onPick(k); }); w.append(b); } return w; };
  const MODES = [['cash', '💵 ' + T('క్యాష్', 'Cash')], ['upi', '📲 UPI'], ['bank', '🏦 ' + T('బ్యాంక్', 'Bank')], ['cheque', '🧾 ' + T('చెక్', 'Cheque')]];
  async function saveFile(blob, name, mime) { // Android: Download › Maata; elsewhere: the browser's download
    const A = window.MaataAndroid;
    if (A && A.saveFileEnd && A.shareFileStart && A.shareFileStart(name)) {
      const buf = new Uint8Array(await blob.arrayBuffer()), step = 768 * 1024; let ok = true;
      for (let k = 0; k < buf.length && ok; k += step) { let s2 = ''; const part = buf.subarray(k, k + step); for (let i = 0; i < part.length; i += 8192) s2 += String.fromCharCode.apply(null, part.subarray(i, i + 8192)); ok = A.shareFileChunk(btoa(s2)); }
      if (ok && A.saveFileEnd(mime || blob.type) === 'ok') { toast('📥 ' + T('సేవ్ అయింది — Download › Maata', 'Saved — Download › Maata')); return true; }
    }
    const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); return true;
  }
  async function shareBlob(blob, name, mime, text) { if (typeof shareFileAny === 'function' && await shareFileAny(blob, name, mime, text, T('షేర్', 'Share'))) return; if (navigator.canShare && typeof File === 'function') { const f = new File([blob], name, { type: mime }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text }); return; } catch { return; } } } await saveFile(blob, name, mime); }
  const csvBlob = (head, rows) => { const esc = (v) => /[",\n]/.test(String(v ?? '')) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v ?? ''); return new Blob(['\uFEFF' + [head, ...rows].map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' }); };
  function tablePages(title, sub, head, rows) { // A4 pages for the PDF (a picture of the table, Telugu safe)
    const W = 1240, H = 1754, M = 70, FNT = (w, z) => w + ' ' + z + 'px system-ui, Roboto, "Noto Sans Telugu", sans-serif', pages = [];
    const cols = head.length, cw = (W - 2 * M) / cols, rh = 46, per = Math.floor((H - 330) / rh);
    for (let p = 0; p * per < Math.max(1, rows.length); p++) {
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#1A3E8C'; g.fillRect(0, 0, W, 150); g.fillStyle = '#fff'; g.font = FNT(700, 44); g.fillText(title, M, 70, W - 2 * M); g.font = FNT(400, 28); g.fillText(sub, M, 118, W - 2 * M);
      let y = 210; g.fillStyle = '#F3EAD6'; g.fillRect(M, y - 34, W - 2 * M, rh); g.fillStyle = '#1d1b16'; g.font = FNT(700, 22); head.forEach((h, i) => g.fillText(String(h), M + i * cw + 6, y, cw - 10)); y += rh;
      g.font = FNT(400, 22); for (const r of rows.slice(p * per, (p + 1) * per)) { r.forEach((v, i) => { const num = typeof v === 'number'; g.textAlign = num ? 'right' : 'left'; g.fillText(num ? v.toLocaleString('en-IN') : String(v ?? ''), num ? M + (i + 1) * cw - 8 : M + i * cw + 6, y, cw - 12); }); g.textAlign = 'left'; g.strokeStyle = '#eee3cc'; g.beginPath(); g.moveTo(M, y + 14); g.lineTo(W - M, y + 14); g.stroke(); y += rh; }
      g.fillStyle = '#7a705f'; g.font = FNT(400, 22); g.fillText('Maata · maataapp.com · ' + T('పేజీ ', 'Page ') + (p + 1), M, H - 50); pages.push(c);
    }
    return pages;
  }
  function tableView(box, d, name, title) { // table + ⬇️ Excel · 📄 PDF · 📤 WhatsApp
    box.innerHTML = ''; const t = el('table', 'sc-tbl'); t.innerHTML = '<tr>' + d.head.map((h) => '<th>' + h + '</th>').join('') + '</tr>';
    for (const row of d.rows.slice(0, 400)) { const tr = el('tr'); for (const v of row) { const td = el('td', null, typeof v === 'number' ? v.toLocaleString('en-IN') : String(v ?? '')); if (typeof v === 'number') td.style.textAlign = 'right'; tr.append(td); } if (row[0] === 'Total') tr.style.fontWeight = '800'; t.append(tr); }
    const w = el('div'); w.style.overflowX = 'auto'; w.append(t); if (!d.rows.length) w.append(el('div', 'sc-note', T('ఈ నెలకు వివరాలు లేవు', 'Nothing for this month')));
    const row = el('div', 'sc-row'); row.style.margin = '8px 0';
    row.append(btn('sc-b l', '⬇️ Excel', () => saveFile(csvBlob(d.head, d.rows), name + '.csv', 'text/csv')),
      btn('sc-b', '📄 PDF', async () => { if (typeof pdfFromPages !== 'function') return window.print(); toast('📄 …'); await saveFile(await pdfFromPages(tablePages(title, (S.desk.s || {}).name + ' · ' + (d.mon ? monName(d.mon) : ''), d.head, d.rows)), name + '.pdf', 'application/pdf'); }),
      btn('sc-b g', '📤 WhatsApp', async () => { if (typeof pdfFromPages === 'function') return shareBlob(await pdfFromPages(tablePages(title, (S.desk.s || {}).name + ' · ' + (d.mon ? monName(d.mon) : ''), d.head, d.rows)), name + '.pdf', 'application/pdf', title); shareBlob(csvBlob(d.head, d.rows), name + '.csv', 'text/csv', title); }));
    box.append(el('h3', null, title + ' · ' + d.rows.length), row, w);
  }

  // ---------- 🧮 fee structure ----------
  S.feePlan = async (s) => {
    let d; try { d = await api('/api/sch/' + s.id + '/feeplan'); } catch (e) { return toast(e.message); }
    const { pg, body } = page('scFeePlan', '🧮 ' + T('ఫీజు స్ట్రక్చర్', 'Fee structure'), s.name + ' · ' + d.year);
    const c = card(); c.append(el('h3', null, '💰 ' + T('తరగతి వారీ ఏడాది ఫీజు', 'Year fee for each class')), el('p', 'sc-note', T('ఒక్కసారి పెడితే ఆ తరగతి పిల్లలందరికీ వస్తుంది. బస్ ఫీజు బస్ వాడే పిల్లలకు మాత్రమే కలుస్తుంది. ఒక్కో విద్యార్థికి వేరే ఫీజు / తగ్గింపు 👥 లిస్టులు లో పెట్టవచ్చు.', 'Set once — every child in the class gets it. Bus fee is added only for children who use the bus. A different fee / concession for one child: 👥 Lists.')));
    const yr = inp(T('విద్యా సంవత్సరం', 'Academic year'), d.year); c.append(lab('🎓 ' + T('విద్యా సంవత్సరం (ఉదా: 2026-27)', 'Academic year (e.g. 2026-27)')), yr);
    const keys = [...new Set([...d.keys, ...Object.keys(d.rows)])].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })), tb = el('table', 'sc-tbl'); tb.innerHTML = '<tr><th>' + T('తరగతి', 'Class') + '</th><th>' + T('ట్యూషన్', 'Tuition') + '</th><th>' + T('ఇతర', 'Other') + '</th><th>🚌 ' + T('బస్', 'Bus') + '</th><th>' + T('మొత్తం', 'Total') + '</th></tr>';
    const R = {}; const mk = (k) => { const r = d.rows[k] || {}, tr = el('tr'), ins = ['t', 'o', 'b'].map((f) => { const i = inp('0', r[f] || '', 'number'); i.style.cssText = 'width:84px;padding:6px'; return i; }), tot = el('td', 'sc-b0'); const up = () => { tot.textContent = rs(Number(ins[0].value || 0) + Number(ins[1].value || 0)) + (Number(ins[2].value) ? ' +🚌' + rs(ins[2].value) : ''); }; ins.forEach((i) => (i.oninput = up)); up(); tr.append(el('td', null, k)); for (const i of ins) { const td = el('td'); td.append(i); tr.append(td); } tr.append(tot); tb.append(tr); R[k] = ins; };
    keys.forEach(mk); const w = el('div'); w.style.overflowX = 'auto'; w.append(tb); c.append(w);
    const nk = inp(T('ఇంకో తరగతి (ఉదా: LKG, 11)', 'Another class (e.g. LKG, 11)')); c.append(el('div', 'sc-row'), btn('sc-var', '⬇️ ' + T('మొదటి వరుస అందరికీ కాపీ', 'Copy the first row to all'), () => { const f = Object.values(R)[0]; if (!f) return; for (const ins of Object.values(R)) ins.forEach((i, j) => { i.value = f[j].value; i.oninput(); }); }));
    c.children[c.children.length - 2].append(nk, btn('sc-b l', '➕', () => { const k = nk.value.trim().toUpperCase(); if (k && !R[k]) { mk(k); nk.value = ''; } })); body.append(c);
    const tc = card(); tc.append(el('h3', null, '🗓️ ' + T('వాయిదాలు (ఐచ్ఛికం)', 'Terms / instalments (optional)')), el('p', 'sc-note', T('ప్రతి వాయిదా చివరి తేదీకి 3 రోజుల ముందు, ఆ వాయిదా వరకు కట్టని పేరెంట్స్‌కి ఆటోమేటిక్ వాయిస్ రిమైండర్ వెళ్తుంది. శాతాల మొత్తం 100 అవ్వాలి.', '3 days before each term’s last date, parents who are behind get an automatic voice reminder. The % should add up to 100.')));
    const terms = el('div'); const addT = (t = {}) => { const r = el('div', 'sc-row'); r.style.marginTop = '6px'; const n = inp(T('పేరు', 'Name'), t.n || 'Term ' + (terms.children.length + 1)), dd = inp('', t.d || '', 'date'), p = inp('%', t.p || '', 'number'); p.style.flex = '0 0 70px'; r.append(n, dd, p, btn('sc-b l', '✖', () => r.remove())); terms.append(r); };
    (d.terms.length ? d.terms : []).forEach(addT); tc.append(terms, btn('sc-var', '➕ ' + T('వాయిదా', 'Term'), () => addT())); body.append(tc);
    body.append(btn('sc-b g w', '💾 ' + T('సేవ్ — బాకీలు ఆటోమేటిక్‌గా లెక్కిస్తాం', 'Save — dues are worked out by themselves'), async () => {
      const rows = {}; for (const [k, ins] of Object.entries(R)) rows[k] = { t: ins[0].value, o: ins[1].value, b: ins[2].value };
      const T2 = [...terms.children].map((r) => ({ n: r.children[0].value, d: r.children[1].value, p: r.children[2].value })).filter((t) => t.d && Number(t.p));
      const sum = T2.reduce((a, t) => a + Number(t.p), 0); if (T2.length && sum !== 100 && !confirm(T('వాయిదాల శాతం మొత్తం ' + sum + '%. అయినా సేవ్ చేయాలా?', 'Terms add up to ' + sum + '%. Save anyway?'))) return;
      try { const r = await api('/api/sch/' + s.id + '/feeplan', { method: 'PUT', body: JSON.stringify({ year: yr.value.trim(), rows, terms: T2 }) }); toast('✅ ' + T('మొత్తం బాకీ ', 'Total due ') + rs(r.due)); pg.remove(); if (S.deskSid === s.id) S.desk(s.id, S.deskRole || 'principal', 'fees'); } catch (e) { toast(e.message); } }));
  };
  function feePlanCard(box, s) {
    const c = card(); c.append(el('h3', null, '🧮 ' + T('ఫీజు స్ట్రక్చర్ · ' + (s.year || ''), 'Fee structure · ' + (s.year || ''))), el('p', 'sc-note', T('తరగతి ఫీజు, వాయిదాలు ఒకసారి పెడితే చాలు — ప్రతి విద్యార్థి బాకీ, రసీదులో మిగిలిన బాకీ Maata నే లెక్కిస్తుంది.', 'Set class fees and terms once — Maata works out each child’s balance and the receipt balance.')), btn('sc-b w', '🧮 ' + T('ఫీజు స్ట్రక్చర్ తెరవండి', 'Open fee structure'), () => S.feePlan(s)));
    const rc = el('div'); c.append(rc); box.append(c);
    const tx = el('textarea', 'sc-ta'); tx.value = 'నమస్కారం. {విద్యార్థి} గారి తల్లిదండ్రులకు, ' + s.name + ' నుండి. {బాకీ} ఫీజు బాకీ ఉంది. దయచేసి {తేదీ} లోపు కట్టండి.';
    const R = {}, rb = el('div'), pv = el('div'); recorder(rb, R);
    rc.append(lab('🔔 ' + T('బాకీ ఉన్న అందరికీ రిమైండర్ (Excel అవసరం లేదు)', 'Remind everyone with a balance (no Excel needed)')), tx, rb, pv,
      btn('sc-b l w', '▶️ ' + T('ప్రివ్యూ', 'Preview'), async () => { try { const d = await api('/api/sch/' + s.id + '/remind-all', { method: 'POST', body: JSON.stringify({ text: tx.value, preview: true }) }); pv.innerHTML = ''; pv.append(el('div', 'sc-note', '⏳ ' + d.n + T(' మందికి బాకీ · మొత్తం ', ' with dues · total ') + rs(d.sum) + ' · 📲 ' + d.reach + T(' పేరెంట్స్ Maata లో', ' parents on Maata'))); for (const x of d.sample) pv.append(el('div', 'sc-note', '🔊 "' + x.text + '"')); } catch (e) { toast(e.message); } }),
      btn('sc-b g w', '🔔 ' + T('పంపు', 'Send'), async (ev) => { if (!confirm(T('బాకీ ఉన్న అందరికీ పంపాలా?', 'Send to everyone with a balance?'))) return; const b0 = ev.currentTarget; b0.disabled = true; try { const b = { text: tx.value, dur: R.sec || 0 }; if (R.blob) b.voice = await fileTo(R.blob); const d = await api('/api/sch/' + s.id + '/remind-all', { method: 'POST', body: JSON.stringify(b) }); toast('🔔 ' + d.sent); } catch (e) { toast(e.message); } b0.disabled = false; }));
  }

  // ---------- 💵 salaries ----------
  const WT = { ayah: ['🧹', 'ఆయా', 'Ayah'], watchman: ['🛡️', 'వాచ్‌మన్', 'Watchman'], cook: ['🍲', 'వంట', 'Cook'], cleaner: ['🧽', 'క్లీనర్', 'Cleaner'], helper: ['🧰', 'హెల్పర్', 'Helper'], other: ['👤', 'ఇతర', 'Other'] };
  const roleTxt = (r) => (r.role === 'worker' ? (WT[r.wtype] || WT.other)[0] + ' ' + T((WT[r.wtype] || WT.other)[1], (WT[r.wtype] || WT.other)[2]) : (ROLE[r.role] || ROLE.teacher)[0] + ' ' + T((ROLE[r.role] || ROLE.teacher)[1], (ROLE[r.role] || ROLE.teacher)[2]));
  async function tPay(box, s) {
    const mon = inp('', day().slice(0, 7), 'month'); box.append(lab(T('నెల', 'Month')), mon); const out = el('div'); box.append(out);
    const draw = async () => { out.innerHTML = ''; let d; try { d = await api('/api/sch/' + s.id + '/salary?mon=' + mon.value); } catch (e) { out.append(el('div', 'sc-note', e.message)); return; }
      const k = el('div', 'sc-kpi'); k.style.gridTemplateColumns = 'repeat(2,1fr)'; k.innerHTML = `<div style="background:#E1EAFB"><b>${rs(d.total)}</b>💵 ${T('ఈ నెల జీతాలు', 'Salaries this month')}</div><div style="background:#DDF3E6"><b>${rs(d.paid)}</b>✅ ${T('ఇచ్చింది', 'Paid')} (${d.rows.filter((r) => r.paid).length}/${d.rows.length})</div>`; const kc = card(); kc.append(el('h3', null, '💵 ' + monName(d.mon)), k); out.append(kc);
      const lc = card(); out.append(lc);
      for (const r of d.rows) { const li = el('div', 'sc-li'); li.style.cursor = 'pointer'; li.append(el('div', 't')); li.firstChild.style.flex = '1';
        li.firstChild.append(el('b', null, r.name), el('small', null, roleTxt(r) + (r.salary ? ' · ' + T('జీతం ', 'Salary ') + rs(r.salary) : ' · ⚠️ ' + T('జీతం పెట్టలేదు', 'salary not set')) + (r.track ? ' · ' + r.present + '/' + r.done + T(' రోజులు', ' days') : '') + (r.cut ? ' · ➖' + r.cut + T(' రోజులు', ' days') : '') + (r.adv ? ' · ' + T('అడ్వాన్స్ ', 'Advance ') + rs(r.adv) : '')));
        const right = el('div'); right.style.textAlign = 'right'; right.append(el('b', null, rs(r.paid ? r.paid.net : r.calc)), el('br'), el('span', 'sc-tag ' + (r.paid ? 'sc-ok' : 'sc-w'), r.paid ? '✓ ' + T('ఇచ్చారు', 'Paid') : T('ఇవ్వాలి', 'To pay'))); li.append(right);
        li.onclick = () => (r.paid ? S.slip(r.paid.id) : payForm(s, r, d.mon, draw)); lc.append(li); }
      if (!d.rows.length) lc.append(el('div', 'sc-note', T('ముందు 👥 లిస్టులు లో స్టాఫ్ చేర్చండి', 'First add staff in 👥 Lists')));
      const sc = card(); sc.append(el('h3', null, '⚙️ ' + T('జీతం సెట్ / అడ్వాన్స్ ఇవ్వండి', 'Set salary / give advance'))); out.append(sc);
      let pick = d.rows[0] && d.rows[0].staff; const sel = el('select', 'sc-sel'); for (const r of d.rows) sel.append(new Option(r.name + ' · ' + (r.salary ? rs(r.salary) : '—'), r.staff)); sel.onchange = () => { pick = sel.value; const r = d.rows.find((x) => x.staff === pick); sal.value = r ? r.salary || '' : ''; }; const sal = inp(T('నెల జీతం ₹', 'Monthly salary ₹'), d.rows[0] ? d.rows[0].salary || '' : '', 'number');
      sc.append(sel, sal, btn('sc-b l w', '💾 ' + T('జీతం సేవ్', 'Save salary'), async () => { try { await api('/api/sch/' + s.id + '/staff/' + pick + '/pay', { method: 'PUT', body: JSON.stringify({ salary: sal.value }) }); toast('✅'); draw(); } catch (e) { toast(e.message); } }));
      const av = inp(T('అడ్వాన్స్ ₹', 'Advance ₹'), '', 'number'), an = inp(T('కారణం (ఐచ్ఛికం)', 'Reason (optional)')); sc.append(lab('🤝 ' + T('అడ్వాన్స్ ఇవ్వండి — జీతంలో కట్ చేసుకోవచ్చు', 'Give an advance — cut from salary later')), av, an, btn('sc-b w', '🤝 ' + T('అడ్వాన్స్ ఇచ్చాం', 'Advance given'), async () => { try { const r = await api('/api/sch/' + s.id + '/advance', { method: 'POST', body: JSON.stringify({ staff: pick, amt: av.value, note: an.value }) }); toast('✅ ' + T('మొత్తం అడ్వాన్స్ ', 'Total advance ') + rs(r.left)); av.value = an.value = ''; draw(); } catch (e) { toast(e.message); } }));
      sc.append(el('p', 'sc-note', '📅 ' + T('పని రోజులు: ఆదివారం, స్కూల్ సెలవులు తప్ప (⚙️ సెట్టింగ్స్). టీచర్ IN వేయని రోజులు కట్ అవుతాయి; నెలకు ' + d.paidLeave + ' సెలవు జీతంతో. డ్రైవర్లు / వర్కర్లకు పూర్తి జీతం — మీరు మార్చుకోవచ్చు.', 'Working days: all but Sundays and school holidays (⚙️ Settings). Teacher days without IN are cut; ' + d.paidLeave + ' paid leave a month. Drivers / workers: full pay — you can change it.')));
    };
    mon.onchange = draw; draw();
  }
  function payForm(s, r, mon, after) {
    const { pg, body } = page('scPayF', '💵 ' + r.name, roleTxt(r) + ' · ' + monName(mon)); let mode = 'cash';
    const c = card(), cut = inp('', r.cut, 'number'), bonus = inp('₹', '', 'number'), ded = inp('₹', '', 'number'), adv = inp('₹', r.adv ? Math.min(r.adv, Math.round(r.calc / 2)) : '', 'number'), utr = inp(T('UTR / చెక్ నం. (ఐచ్ఛికం)', 'UTR / cheque no. (optional)')), note = inp(T('గమనిక (ఐచ్ఛికం)', 'Note (optional)'));
    const net = el('div', 'sc-li'); net.style.border = '2px solid #1A3E8C';
    const calc = () => { const full = r.full || 1, base = r.full ? Math.round(r.salary * Math.max(0, full - Number(cut.value || 0)) / full) : r.salary, n = Math.max(0, base + Number(bonus.value || 0) - Number(ded.value || 0) - Math.min(Number(adv.value || 0), r.adv)); net.innerHTML = ''; net.append(el('b', null, T('ఇవ్వాల్సిన జీతం', 'Net pay')), el('b', null, rs(n))); net.lastChild.style.cssText = 'font-size:20px;color:#1A3E8C'; return n; };
    for (const i of [cut, bonus, ded, adv]) i.oninput = calc;
    c.append(el('div', 'sc-li'), lab('➖ ' + T('కట్ చేసే రోజులు (' + r.full + ' పని రోజుల్లో)', 'Days to cut (of ' + r.full + ' working days)')), cut, lab('➕ ' + T('బోనస్ / అదనపు డ్యూటీ', 'Bonus / extra duty')), bonus, lab('➖ ' + T('ఇతర కటింగ్', 'Other deduction')), ded);
    c.firstChild.append(el('div', 't', T('నెల జీతం', 'Monthly salary')), el('b', null, rs(r.salary)));
    if (r.adv) c.append(lab('🤝 ' + T('అడ్వాన్స్ కట్ (మొత్తం బాకీ ', 'Advance to cut (owed ') + rs(r.adv) + ')'), adv);
    if (r.track) c.append(el('p', 'sc-note', '📋 ' + T('హాజరు: ' + r.present + ' రోజులు IN · ' + r.leave + ' సెలవు · ' + r.absent + ' రాలేదు', 'Attendance: ' + r.present + ' days IN · ' + r.leave + ' leave · ' + r.absent + ' absent')));
    c.append(net, lab(T('ఎలా ఇచ్చారు', 'Paid by')), chips(MODES, mode, (k) => { mode = k; }), utr, note); body.append(c); calc();
    body.append(btn('sc-b g w', '💵 ' + T('జీతం ఇచ్చాం — స్లిప్ పంపు', 'Salary paid — send slip'), async (ev) => { if (!r.salary) return toast(T('ముందు జీతం సెట్ చేయండి', 'Set the salary first')); if (!confirm(T(rs(calc()) + ' జీతం ఇచ్చారా?', 'Paid ' + rs(calc()) + '?'))) return; const b0 = ev.currentTarget; b0.disabled = true;
      try { const x = await api('/api/sch/' + s.id + '/salary/pay', { method: 'POST', body: JSON.stringify({ staff: r.staff, mon, cut: cut.value, bonus: bonus.value, ded: ded.value, adv: adv.value, mode, utr: utr.value, note: note.value }) }); pg.remove(); toast('✅ ' + x.no); S.slip(x.id); if (after) after(); } catch (e) { toast(e.message); b0.disabled = false; } }));
  }
  function slipCanvas(x) {
    const W = 1240, M = 90, FN = (w, z) => w + ' ' + z + 'px system-ui, Roboto, "Noto Sans Telugu", sans-serif';
    const L = [[T('స్లిప్ నం.', 'Slip no.'), x.no], [T('నెల', 'Month'), monName(x.mon)], [T('పేరు', 'Name'), x.name], [T('పని', 'Role'), roleTxt(x).replace(/^\S+\s/, '')]];
    const P = [[T('నెల జీతం', 'Monthly salary'), rs(x.salary)], [T('పని రోజులు', 'Working days'), String(x.full)], ...(x.cut ? [[T('కట్ రోజులు', 'Days cut'), '− ' + x.cut]] : []), [T('లెక్క ప్రకారం', 'As per days'), rs(x.calc)], ...(x.bonus ? [[T('బోనస్', 'Bonus'), '+ ' + rs(x.bonus)]] : []), ...(x.ded ? [[T('కటింగ్', 'Deduction'), '− ' + rs(x.ded)]] : []), ...(x.adv ? [[T('అడ్వాన్స్ కట్', 'Advance cut'), '− ' + rs(x.adv)]] : []), [T('ఎలా', 'Mode'), String(x.mode).toUpperCase() + (x.utr ? ' · ' + x.utr : '')]];
    const H = 420 + (L.length + P.length) * 70 + 420, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#1A3E8C'; g.fillRect(0, 0, W, 230); g.fillStyle = '#fff'; g.font = FN(700, 58); g.fillText('🏫 ' + x.school, M, 105, W - 2 * M); g.font = FN(400, 36); g.globalAlpha = .9; g.fillText((x.place || '') + (x.phone ? ' · 📞 ' + x.phone : ''), M, 170, W - 2 * M); g.globalAlpha = 1;
    g.fillStyle = '#1d1b16'; g.font = FN(700, 44); g.fillText('💵 ' + T('జీతం స్లిప్', 'Salary slip'), M, 310);
    let y = 400; const ln = (a, v, col) => { g.textAlign = 'left'; g.fillStyle = '#5b5348'; g.font = FN(400, 36); g.fillText(a, M, y, 560); g.textAlign = 'right'; g.fillStyle = col || '#1d1b16'; g.font = FN(700, 38); g.fillText(v, W - M, y, W - 2 * M - 580); g.textAlign = 'left'; y += 70; };
    L.forEach(([a, v]) => ln(a, v)); g.strokeStyle = '#d9d2c3'; g.lineWidth = 3; g.beginPath(); g.moveTo(M, y - 38); g.lineTo(W - M, y - 38); g.stroke(); y += 16; P.forEach(([a, v]) => ln(a, v, /^−/.test(v) ? '#B3261E' : /^\+/.test(v) ? '#1F9D55' : null));
    g.strokeStyle = '#1A3E8C'; g.lineWidth = 5; g.beginPath(); g.moveTo(M, y - 38); g.lineTo(W - M, y - 38); g.stroke(); y += 26; g.fillStyle = '#1d1b16'; g.font = FN(800, 46); g.fillText(T('ఇచ్చిన జీతం', 'Net paid'), M, y); g.textAlign = 'right'; g.fillStyle = '#1F9D55'; g.font = FN(800, 54); g.fillText(rs(x.net), W - M, y); g.textAlign = 'left';
    g.fillStyle = '#5b5348'; g.font = FN(400, 30); g.fillText(T('ఇచ్చింది: ', 'Paid by: ') + (x.by || '') + ' · ' + new Date(x.at).toLocaleDateString('en-IN') + ' · Maata', M, H - 110, 760); g.fillStyle = '#1F9D55'; g.font = FN(700, 28); g.fillText('maataapp.com', M, H - 55);
    sealDraw(g, { school: x.school, at: x.at }, W - M - 150, H - 175, 140, FN); return c;
  }
  S.slip = async (id) => {
    let x; try { x = await api('/api/sch/salslip/' + id); } catch (e) { return toast(e.message); }
    document.getElementById('scSlip')?.remove(); const { body } = page('scSlip', '💵 ' + T('జీతం స్లిప్', 'Salary slip'), x.no);
    const im = el('img'); im.style.cssText = 'width:100%;border-radius:14px;border:2px solid #1A3E8C;background:#fff'; const cv = slipCanvas(x); im.src = cv.toDataURL('image/png'); body.append(im);
    const name = 'Salary-' + String(x.no).replace(/[^A-Za-z0-9-]/g, '_'), text = '💵 ' + x.school + '\n' + x.name + ' · ' + monName(x.mon) + '\n' + T('జీతం ', 'Salary ') + rs(x.net);
    const row = el('div', 'sc-row'); row.style.marginTop = '10px';
    row.append(btn('sc-b', '📄 PDF', async () => { if (typeof pdfFromPages !== 'function') return window.print(); await saveFile(await pdfFromPages([slipCanvas(x)]), name + '.pdf', 'application/pdf'); }), btn('sc-b g', '📤 ' + T('షేర్ (WhatsApp)', 'Share (WhatsApp)'), async () => { const b = await new Promise((ok) => slipCanvas(x).toBlob(ok, 'image/png')); shareBlob(b, name + '.png', 'image/png', text); }));
    body.append(row);
  };
  async function mySlips(box) { try { const L = await api('/api/sch/mysal'); if (!L.length) return; const c = card(); c.append(el('h3', null, '💵 ' + T('నా జీతం స్లిప్‌లు', 'My salary slips'))); for (const x of L.slice(0, 12)) { const r = el('div', 'sc-li'); r.style.cursor = 'pointer'; r.append(el('span', 'sc-ic', '💵'), el('div', 't'), el('b', null, rs(x.net))); r.children[1].append(el('b', null, monName(x.mon)), el('small', null, x.school + ' · ' + new Date(x.at).toLocaleDateString('en-IN'))); r.onclick = () => S.slip(x.id); c.append(r); } box.append(c); } catch { } }
  S.worker = async (s) => { const { body } = page('schWork', '🧹 ' + s.name, T('వర్కర్', 'Worker')); await mySlips(body); if (!body.children.length) body.append(el('p', 'sc-note', T('జీతం ఇచ్చినప్పుడు స్లిప్ ఇక్కడ కనిపిస్తుంది, వాయిస్ అలర్ట్ కూడా వస్తుంది.', 'Your salary slips show here when the school pays you — with a voice alert.'))); };

  // ---------- 📒 daybook ----------
  async function tBook(box, s, role, forDriver) {
    const dt = inp('', day(), 'date'); if (!forDriver) box.append(lab(T('తేదీ', 'Date')), dt); const sum = el('div'), form = card(), list = el('div'); box.append(sum, form, list);
    let d = null, t = 'out', cat = forDriver ? 'diesel' : '', mode = 'cash', photo = null, busId = forDriver ? forDriver : '';
    const amt = inp(T('మొత్తం ₹', 'Amount ₹'), '', 'number'), note = inp(T('వివరం (ఐచ్ఛికం) — ఉదా: చాక్‌పీస్ 10 బాక్సులు', 'Details (optional) — e.g. chalk 10 boxes')), lit = inp(T('లీటర్లు', 'Litres'), '', 'number'), km = inp(T('కి.మీ. మీటర్', 'Odometer km'), '', 'number');
    amt.style.fontSize = '22px'; const catBox = el('div'), busBox = el('div'), dz = el('div', 'sc-row'); dz.append(lit, km);
    const drawCats = () => { catBox.innerHTML = ''; if (!d) return; const C = t === 'in' ? d.cats.in : d.cats.out; catBox.append(chips(Object.entries(C).map(([k, v]) => [k, v[0] + ' ' + T(v[1], v[2])]), cat, (k) => { cat = k; drawBus(); })); drawBus(); };
    const drawBus = () => { busBox.innerHTML = ''; dz.hidden = cat !== 'diesel'; if (forDriver || !d || !d.buses.length || !['diesel', 'repair'].includes(cat)) return; busBox.append(chips([['', T('బస్ కాదు', 'Not a bus')], ...d.buses.map((b) => [b.id, '🚌 ' + b.name])], busId, (k) => { busId = k; })); };
    const ph = el('input'); ph.type = 'file'; ph.accept = 'image/*'; ph.hidden = true; const prev = el('div'); ph.onchange = async () => { const f = ph.files && ph.files[0]; if (!f) return; photo = await shrink(f); prev.innerHTML = ''; const i = el('img'); i.src = URL.createObjectURL(photo); i.style.cssText = 'max-height:120px;border-radius:10px;margin:6px 0'; prev.append(i); };
    const mic = btn('sc-b l w', '🎙️ ' + T('మాటతో చెప్పండి — ఉదా: “బస్ 2 డీజిల్ రెండు వేలు”', 'Say it — e.g. “bus 2 diesel two thousand”'), async () => {
      if (typeof listenOnce !== 'function') return toast(T('ఈ ఫోన్‌లో మైక్ పనిచేయదు — టైప్ చేయండి', 'Voice is not available here — please type'));
      toast('🎙️ ' + T('చెప్పండి…', 'Speak now…')); let said = ''; try { const r = await listenOnce('te-IN'); said = Array.isArray(r) ? r[0] : String(r || ''); } catch { return toast(T('వినిపించలేదు, మళ్ళీ చెప్పండి', 'Could not hear — try again')); }
      try { const g = await api('/api/sch/' + s.id + '/book/voice', { method: 'POST', body: JSON.stringify({ text: said }) }); t = g.t === 'in' ? 'in' : 'out'; cat = g.cat || 'other'; if (g.amt) amt.value = g.amt; if (g.busId) busId = g.busId; note.value = g.note || said; drawType(); toast('🎙️ "' + said + '" — ' + T('చెక్ చేసి సేవ్ చేయండి', 'check and save')); } catch (e) { toast(e.message); } });
    const tyBox = el('div'); const drawType = () => { tyBox.innerHTML = ''; if (!forDriver) tyBox.append(chips([['out', '➖ ' + T('ఖర్చు', 'Expense')], ['in', '➕ ' + T('ఆదాయం', 'Income')]], t, (k) => { t = k; cat = ''; drawCats(); })); drawCats(); };
    form.append(el('h3', null, forDriver ? '⛽ ' + T('డీజిల్ రాయండి', 'Write diesel') : '✍️ ' + T('ఖర్చు / ఆదాయం రాయండి', 'Write an expense / income')), mic, tyBox, amt, catBox, busBox, dz, note, chips(MODES, mode, (k) => { mode = k; }), btn('sc-b l w', '📷 ' + T('బిల్ ఫోటో (ఐచ్ఛికం)', 'Bill photo (optional)'), () => ph.click()), ph, prev,
      btn('sc-b g w', '💾 ' + T('సేవ్', 'Save'), async (ev) => { if (!Number(amt.value)) return toast(T('మొత్తం రాయండి', 'Write the amount')); if (!cat) return toast(T('రకం ఎంచుకోండి', 'Choose the type')); const b0 = ev.currentTarget; b0.disabled = true;
        try { const pid = photo ? await fileTo(photo) : ''; await api('/api/sch/' + s.id + '/book', { method: 'POST', body: JSON.stringify({ t, cat, amt: amt.value, note: note.value, busId, litres: lit.value, km: km.value, mode, photo: pid, date: dt.value }) }); toast('✅ ' + rs(amt.value)); amt.value = note.value = lit.value = km.value = ''; photo = null; prev.innerHTML = ''; ph.value = ''; if (!forDriver) load(); } catch (e) { toast(e.message); } b0.disabled = false; }));
    const load = async () => { if (forDriver) { if (!d) { try { d = await api('/api/sch/' + s.id + '/book'); } catch { d = { cats: { out: { diesel: ['⛽', 'డీజిల్', 'Diesel'] }, in: {} }, buses: [] }; } drawType(); } return; }
      try { d = await api('/api/sch/' + s.id + '/book?day=' + dt.value); } catch (e) { sum.innerHTML = ''; sum.append(el('div', 'sc-note', e.message)); return; } drawType();
      sum.innerHTML = ''; const c = card(), k = el('div', 'sc-kpi'); k.style.gridTemplateColumns = 'repeat(2,1fr)';
      k.innerHTML = `<div style="background:#DDF3E6"><b>+ ${rs(d.feeIn)}</b>💰 ${T('ఫీజు', 'Fees')} (${d.feeN})</div><div style="background:#DDF3E6"><b>+ ${rs(d.othIn)}</b>➕ ${T('ఇతర ఆదాయం', 'Other income')}</div><div style="background:#FDE0DC"><b>− ${rs(d.expOut)}</b>➖ ${T('ఖర్చులు', 'Expenses')}</div><div style="background:#FDE0DC"><b>− ${rs(d.salOut)}</b>💵 ${T('జీతాలు / అడ్వాన్స్', 'Salaries / advances')}</div>`;
      c.append(el('h3', null, '📒 ' + new Date(dt.value).toLocaleDateString('en-IN')), k, el('div', 'sc-li'), el('div', 'sc-li')); c.children[2].append(el('b', null, T('ఈరోజు మిగులు', 'Net for the day')), el('b', null, (d.net >= 0 ? '+ ' : '− ') + rs(Math.abs(d.net)))); c.children[2].lastChild.style.color = d.net >= 0 ? '#1F9D55' : '#D7263D';
      c.children[3].append(el('span', null, '💵 ' + T('క్యాష్ చేతిలో (ఇప్పటి వరకు)', 'Cash in hand (so far)')), el('b', null, rs(d.cash))); sum.append(c);
      list.innerHTML = ''; const lc = card(); lc.append(el('h3', null, '🧾 ' + T('ఈరోజు ఎంట్రీలు', 'Entries today') + ' · ' + d.items.length));
      for (const e of d.items) { const C = (e.t === 'in' ? d.cats.in : d.cats.out)[e.cat] || ['📝', e.cat, e.cat], r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', C[0]), el('div', 't'), el('b', null, (e.t === 'in' ? '+ ' : '− ') + rs(e.amt))); r.children[1].append(el('b', null, T(C[1], C[2]) + (e.bus ? ' · 🚌 ' + e.bus : '') + (e.litres ? ' · ' + e.litres + ' L' : '')), el('small', null, (e.note || '') + ' · ' + e.mode + ' · ' + e.by)); r.lastChild.style.color = e.t === 'in' ? '#1F9D55' : '#D7263D';
        if (e.photo) { const a = el('a', 'sc-tag sc-bl', '📷'); a.href = e.photo; a.target = '_blank'; r.append(a); }
        r.append(btn('sc-b l', '🗑️', async () => { if (!confirm(T('తీసేయాలా?', 'Remove?'))) return; try { await api('/api/sch/' + s.id + '/book/' + e.id, { method: 'DELETE' }); load(); } catch (er) { toast(er.message); } })); lc.append(r); }
      if (!d.items.length) lc.append(el('div', 'sc-note', T('ఈరోజు ఇంకా ఏమీ రాయలేదు. ఫీజు, జీతాలు ఆటోమేటిక్‌గా పైన లెక్కలో ఉంటాయి.', 'Nothing written today. Fees and salaries are counted above by themselves.'))); list.append(lc); };
    dt.onchange = load; load();
  }

  // ---------- 📊 all reports ----------
  const REP2 = [['feeclass', '💰 ' + T('తరగతి వారీ ఫీజు · వచ్చింది · బాకీ · %', 'Class-wise fee · collected · due · %')], ['conc', '🎁 ' + T('తగ్గింపులు', 'Concessions')], ['attlow', '⚠️ ' + T('75% కంటే తక్కువ హాజరు', 'Attendance below 75%')], ['strength', '🧒 ' + T('తరగతి వారీ సంఖ్య · కొత్తవి · వెళ్ళినవి', 'Strength · new · left')], ['salreg', '💵 ' + T('జీతాల రిజిస్టర్', 'Salary register')], ['advances', '🤝 ' + T('అడ్వాన్స్‌లు', 'Advances')], ['exp', '📒 ' + T('ఖర్చులు రకం వారీగా', 'Expenses by type')], ['pl', '📈 ' + T('నెల వారీ లాభం / నష్టం (ఈ ఏడాది)', 'Profit / loss by month (this year)')], ['cash', '💵 ' + T('క్యాష్ / UPI / బ్యాంక్', 'Cash / UPI / bank')], ['bus', '🚌 ' + T('బస్ ఖర్చులు · పిల్లకి ఖర్చు', 'Bus costs · cost per child')], ['parents', '📣 ' + T('పేరెంట్స్: మెసేజ్‌లు · ఫిర్యాదులు', 'Parents: messages · complaints')]];
  S.report2 = async (s, type, mon) => {
    const item = REP2.find((r) => r[0] === type) || REP2[0], { body } = page('scRep2', item[1], s.name); const mi = inp('', mon || day().slice(0, 7), 'month'), out = el('div'); body.append(lab(T('నెల', 'Month')), mi, out);
    const draw = async () => { out.innerHTML = '⏳'; try { const d = await api('/api/sch/' + s.id + '/report2?type=' + type + '&mon=' + mi.value); tableView(out, d, type + '-' + mi.value, item[1]); } catch (e) { out.textContent = e.message; } }; mi.onchange = draw; draw();
  };

  // ---------- ⚙️ money settings + 🎓 new year ----------
  function accSettings(box, s) {
    const a = s.acc || {}, c = card(); c.append(el('h3', null, '🧾 ' + T('జీతాలు & డబ్బు సెట్టింగ్స్', 'Salary & money settings')));
    const hol = el('textarea', 'sc-ta'); hol.placeholder = T('స్కూల్ సెలవులు — ఉదా: 2026-12-25, 01-26, 08-15', 'School holidays — e.g. 2026-12-25, 01-26, 08-15'); hol.value = (a.holidays || []).join(', ');
    const s2 = el('label', 'sc-note'), s2c = el('input'); s2c.type = 'checkbox'; s2c.checked = !!a.sat2; s2.append(s2c, ' ' + T('రెండో శనివారం సెలవు', '2nd Saturday is a holiday'));
    const pl = inp('', a.paidLeave ?? 1, 'number'), c0 = inp('₹', a.cash0 || 0, 'number'), top = inp('', a.top || 10, 'number'), op = el('label', 'sc-note'), opc = el('input'); opc.type = 'checkbox'; opc.checked = !!a.officePay; op.append(opc, ' ' + T('ఆఫీస్ స్టాఫ్ కూడా జీతాలు, లాభం/నష్టం చూడవచ్చు', 'Office staff may also see salaries and profit / loss'));
    c.append(lab('🗓️ ' + T('సెలవు రోజులు (ఆదివారాలు ఆటోమేటిక్)', 'Holidays (Sundays are automatic)')), hol, s2, lab('🙏 ' + T('నెలకు జీతంతో సెలవులు', 'Paid leave days a month')), pl, lab('💵 ' + T('మొదటి క్యాష్ బ్యాలెన్స్ (డేబుక్ మొదలుపెట్టిన రోజు)', 'Opening cash (the day you start the daybook)')), c0, lab('🎓 ' + T('స్కూల్‌లో పై తరగతి (ఉదా: 10)', 'Highest class in the school (e.g. 10)')), top, op,
      btn('sc-b g w', '💾 ' + T('సేవ్', 'Save'), async () => { try { const r = await api('/api/sch/' + s.id + '/acc', { method: 'PUT', body: JSON.stringify({ holidays: hol.value.split(/[,\s]+/).filter(Boolean), sat2: s2c.checked, paidLeave: pl.value, cash0: c0.value, officePay: opc.checked, top: top.value }) }); s.acc = { ...a, ...r }; toast('✅'); } catch (e) { toast(e.message); } }));
    box.append(c);
  }
  function yearCard(box, s) {
    const c = card(); c.append(el('h3', null, '🎓 ' + T('కొత్త విద్యా సంవత్సరం', 'New academic year')), el('p', 'sc-note', T('ఒక్క బటన్‌తో: అందరూ తర్వాతి తరగతికి (LKG→UKG→1…), పై తరగతి పిల్లలు “పాస్ అయ్యారు”, ఇప్పటి బాకీ “గత ఏడాది బాకీ”గా కొత్త ఏడాదికి వెళ్తుంది. 14 రోజుల్లో వెనక్కి తీసుకోవచ్చు.', 'One button: everyone moves up a class (LKG→UKG→1…), the top class passes out, and the current balance moves to next year as “last year’s due”. Can be undone within 14 days.')));
    const pv = el('div'); c.append(pv, btn('sc-b l w', '▶️ ' + T('ఏమి జరుగుతుందో చూడండి', 'See what will happen'), async () => { try { const d = await api('/api/sch/' + s.id + '/newyear', { method: 'POST', body: JSON.stringify({ preview: true, top: (s.acc || {}).top || 10 }) }); pv.innerHTML = '';
      pv.append(el('div', 'sc-li'), el('div', 'sc-note', '⬆️ ' + d.promote + T(' మంది తర్వాతి తరగతికి · 🎓 ', ' move up · 🎓 ') + d.out + T(' మంది పాస్ (', ' pass out (class ') + d.top + T('వ తరగతి)', ')') + (d.same ? ' · ' + d.same + T(' మంది మారరు (తరగతి పేరు అర్థం కాలేదు)', ' stay (class name not understood)') : '') + ' · ⏳ ' + T('గత ఏడాది బాకీ ', 'carried due ') + rs(d.carry)));
      pv.firstChild.append(el('b', null, d.from + ' → ' + d.to)); pv.append(btn('sc-b r w', '🎓 ' + T('కొత్త సంవత్సరం మొదలుపెట్టు', 'Start the new year'), async () => { if (!confirm(T(d.to + ' మొదలుపెట్టాలా? అందరి తరగతులు మారతాయి.', 'Start ' + d.to + '? Every class will change.'))) return; try { const r = await api('/api/sch/' + s.id + '/newyear', { method: 'POST', body: JSON.stringify({ top: d.top }) }); toast('🎓 ' + r.year); S.me = null; S.desk(s.id, 'principal', 'set'); } catch (e) { toast(e.message); } })); } catch (e) { toast(e.message); } }));
    if ((s.acc || {}).undo) c.append(btn('sc-b l w', '↩️ ' + T('వెనక్కి తీసుకో (' + s.acc.undo + ' కి)', 'Undo (back to ' + s.acc.undo + ')'), async () => { if (!confirm(T('వెనక్కి తీసుకోవాలా?', 'Undo?'))) return; try { await api('/api/sch/' + s.id + '/newyear/undo', { method: 'POST', body: '{}' }); toast('↩️'); S.me = null; S.desk(s.id, 'principal', 'set'); } catch (e) { toast(e.message); } }));
    box.append(c);
  }

  S.desk = async (sid, role, tab) => {
    S.deskRole = role;
    if (!S.me) S.me = await api('/api/sch/me').catch(() => ({ own: [], staff: [], kids: [], ask: [] }));
    S.deskSid = sid; const s = (S.me.own.find((x) => x.id === sid) || S.me.staff.find((x) => x.id === sid)); S.desk.s = s;
    const { pg, body } = page('schDesk', '🗂️ ' + s.name, T(ROLE[role][1], ROLE[role][2]) + ' · ' + T('కోడ్ ', 'Code ') + s.code);
    const obs = new MutationObserver(() => { if (!document.body.contains(pg)) { obs.disconnect(); S.deskSid = null; S.liveDraw = null; S.busDraw = null; } }); obs.observe(document.body, { childList: true });
    const tabs = el('div', 'sc-tabs sc-tabs-top'), box = el('div'); pg.insertBefore(tabs, body); body.append(box);
    const money = role === 'principal' || (role === 'office' && s.officePay);
    // v545: same order as the printed guide (brochure) — each tab carries its guide number, so "tab 8 · Fees" matches the guide
    const TABS = [['set', '⚙️ ' + T('సెట్టింగ్స్', 'Settings')], ['lists', '👥 ' + T('లిస్టులు', 'Lists')], ['msg', '📢 ' + T('మెసేజ్', 'Message'), F(s, 'msg')], ['att', '📋 ' + T('హాజరు', 'Attendance'), F(s, 'att')], ['tatt', '👩‍🏫 ' + T('టీచర్ హాజరు', 'Teacher attendance'), F(s, 'tatt') && role !== 'teacher'], ['live', '📊 ' + T('ఈరోజు', 'Today')], ['fees', '💰 ' + T('ఫీజు', 'Fees'), F(s, 'fees') || F(s, 'feeplan')], ['pay', '💵 ' + T('జీతాలు', 'Salaries'), F(s, 'payroll') && money], ['book', '📒 ' + T('డేబుక్', 'Daybook'), F(s, 'book')], ['bus', '🚌 ' + T('బస్సులు', 'Buses'), F(s, 'bus')], ['rep', '📈 ' + T('రిపోర్టులు', 'Reports'), F(s, 'reports') || F(s, 'adv')]].filter((x) => x[2] !== false);
    const GNO = { set: 2, lists: 3, msg: 4, att: 5, tatt: 6, live: 7, fees: 8, pay: 9, book: 10, bus: 11, rep: 12 };
    const show = (k) => { tabs.querySelectorAll('.sc-chip').forEach((b) => b.classList.toggle('on', b.dataset.k === k)); box.innerHTML = ''; S.liveDraw = null; S.busDraw = null; S.deskShow = show; ({ live: tLive, msg: tMsg, fees: tFees, att: tAtt, tatt: tTatt, lists: tLists, pay: tPay, book: tBook, bus: tBus, rep: tRep, set: tSet })[k](box, s, role); body.scrollTop = 0; const on = tabs.querySelector('.sc-chip.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' }); };
    for (const [k, l] of TABS) { if (k === 'set' && role !== 'principal') continue; const b = btn('sc-chip', '', () => show(k)); const n = el('b', 'sc-gno', String(GNO[k])); n.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;margin-right:6px;border-radius:10px;background:#0F766E;color:#fff;font-size:11.5px;font-weight:800;line-height:1'; b.append(n, document.createTextNode(l)); b.dataset.k = k; tabs.append(b); }
    show(TABS.some((x) => x[0] === tab) ? tab : 'live');
  };
  async function tLive(box, s) {
    const draw = S.liveDraw = async () => {
      let d; try { d = await api('/api/sch/' + s.id + '/live'); } catch (e) { box.textContent = e.message; return; } box.innerHTML = '';
      if (S.deskRole === 'principal') planBanner(box, s);
      { const cm = d.comp || { open: 0, seen: 0 }, cc = card(), r = el('div', 'sc-li'); r.style.cursor = 'pointer'; r.append(el('span', 'sc-ic', '📝'), el('div', 't'), el('span', 'sc-tag ' + (cm.open ? 'sc-bad' : 'sc-ok'), cm.open ? '🆕 ' + cm.open : '✓')); r.children[1].append(el('b', null, T('పేరెంట్స్ ఫిర్యాదులు', 'Parents’ complaints')), el('small', null, cm.open ? cm.open + T(' కొత్తవి — నొక్కి చూడండి', ' new — tap to see') + (cm.seen ? ' · 👀 ' + cm.seen : '') : cm.seen ? '👀 ' + cm.seen + T(' చూస్తున్నవి', ' being looked into') : T('కొత్తవి లేవు', 'No new ones'))); r.onclick = () => S.comps(s.id, s.name); if (cm.open) cc.style.borderColor = '#D7263D'; cc.append(r); box.append(cc); }
      const t = card(), c = (st) => d.teachers.filter((x) => x.st === st).length; t.append(el('h3', null, '👩‍🏫 ' + T('టీచర్లు', 'Teachers') + ' (' + d.teachers.length + ')'));
      const k = el('div', 'sc-kpi'); k.innerHTML = `<div style="background:#DDF3E6"><b>${c('in')}</b>✅ ${T('వచ్చారు', 'In')}</div><div style="background:#FFF0C8"><b>${c('late')}</b>🟠 ${T('లేట్', 'Late')}</div><div style="background:#E1EAFB"><b>${c('leave')}</b>🔵 ${T('సెలవు', 'Leave')}</div><div style="background:#FDE0DC"><b>${c('absent')}</b>🔴 ${T('రాలేదు', 'Not in')}</div>`; t.append(k);
      for (const x of d.teachers.filter((y) => y.st !== 'in')) { const r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', { late: '🟠', leave: '🔵', absent: '🔴' }[x.st]), el('div', 't')); r.lastChild.append(el('b', null, x.name + (x.subject ? ' · ' + x.subject : '')), el('small', null, (x.st === 'late' ? T('వచ్చింది ', 'In at ') + hm(x.in) : x.st === 'leave' ? x.leave : T('ఇంకా రాలేదు', 'Not in yet')) + (x.cls.length ? ' · ' + x.cls.join(', ') : ''))); t.append(r); }
      if (d.noTeacher.length) t.append(el('div', 'sc-note', '⚠️ ' + T('టీచర్ లేని తరగతులు: ', 'Classes without their teacher: ') + d.noTeacher.join(', ') + ' — ' + T('📢 మెసేజ్ ట్యాబ్ నుండి సబ్‌స్టిట్యూట్ టీచర్‌కి చెప్పండి', 'tell a substitute from the 📢 Message tab')));
      box.append(t);
      const st = card(); st.append(el('h3', null, '🧒 ' + T('విద్యార్థులు', 'Students') + ' · ' + (d.students.marked ? d.students.present + ' / ' + d.students.marked + ' (' + Math.round(d.students.present / Math.max(1, d.students.marked) * 100) + '%)' : T('హాజరు ఇంకా వేయలేదు', 'attendance not marked yet'))));
      for (const x of d.classes) { const r = el('div', 'sc-row'); r.style.margin = '4px 0'; const bar = el('div', 'sc-bar'); const i = el('i'); i.style.width = x.done ? Math.round(x.present / Math.max(1, x.n) * 100) + '%' : '0'; bar.append(i); const a = el('b', null, x.cls); a.style.flex = '0 0 54px'; const v = el('small', null, x.done ? x.present + '/' + x.n : '⏳ ' + T('వేయలేదు', 'not marked')); v.style.flex = '0 0 90px'; if (!x.done) v.style.color = '#C0392B'; r.append(a, bar, v); st.append(r); }
      box.append(st);
      const f = card(); f.append(el('h3', null, '💰 ' + T('ఫీజు', 'Fees')), el('div', null, T('ఈరోజు వచ్చింది ', 'Today ') + rs(d.fees.today) + ' (' + d.fees.count + ') · ' + T('నిర్ధారించాల్సినవి ', 'To confirm ') + d.fees.claimed + ' · ' + T('మొత్తం బాకీ ', 'Total due ') + rs(d.fees.due))); box.append(f);
      if (d.buses.length) { const b = card(); b.append(el('h3', null, '🚌 ' + T('బస్సులు', 'Buses'))); for (const x of d.buses) { const r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', '🚌'), el('div', 't')); r.lastChild.append(el('b', null, x.name + (x.number ? ' · ' + x.number : '')), el('small', null, x.on ? (x.last ? '🟢 ' + (x.last.spd || 0) + ' km/h · ' + (x.next ? T('తర్వాత ', 'next ') + x.next : '') + ' · ' + hm(x.last.t) : '🟢 ' + T('ట్రిప్ మొదలైంది', 'Trip started')) : '⚪ ' + T('ట్రిప్ లేదు', 'No trip'))); const al = (x.alerts || []).slice(-1)[0]; if (al) r.append(el('span', 'sc-tag sc-bad', al.k === 'speed' ? '⚠️ ' + al.v + ' km/h' : al.k === 'sos' ? '🆘 SOS' : '⚠️ ' + T('ఆగి ఉంది', 'Stopped'))); b.append(r); } b.append(btn('sc-b l w', '🗺️ ' + T('లైవ్ మ్యాప్', 'Live map'), () => S.busMap(s))); box.append(b); }
      box.append(el('div', 'sc-note', '🔄 ' + T('లైవ్ · ', 'Live · ') + hm(Date.now())));
    };
    draw();
  }
  // ---- 📢 compose ----
  function compose(box, s, role, opt = {}) {
    const st = { aud: opt.aud || 'parents', cls: [], ids: [], group: '', kind: 'note', ask: null, when: 0 }, R = {};
    const head = S.desk.s ? (role === 'principal' || role === 'office') : false, classes = (opt.classes || []).length ? opt.classes : null;
    const audC = el('div', 'sc-chips'), extra = el('div');
    const AUD = head ? [['parents', '👨‍👩‍👧 ' + T('అందరు పేరెంట్స్', 'All parents')], ['class', '🏷️ ' + T('తరగతి', 'Class')], ['one', '👤 ' + T('ఒక్క పేరెంట్', 'One parent')], ['staff', '👩‍🏫 ' + T('అందరు స్టాఫ్', 'All staff')], ['group', '👥 ' + T('స్టాఫ్ గ్రూప్', 'Staff group')], ['staffone', '👤 ' + T('ఒక్క టీచర్', 'One teacher')]] : [['class', '🏷️ ' + T('నా తరగతి', 'My class')], ['one', '👤 ' + T('ఒక్క పేరెంట్', 'One parent')]];
    if (!head) st.aud = 'class';
    const drawExtra = async () => {
      extra.innerHTML = '';
      if (st.aud === 'class' || st.aud === 'group') { let cl = classes || (S.desk.s.classes || []).map((x) => x.cls); if (!cl.length) { const d = await api('/api/sch/' + s.id + '/students').catch(() => ({ students: [] })); cl = [...new Set(d.students.map((x) => x.cls))]; S.desk.s.classes = cl.map((c) => ({ cls: c })); } const ch = el('div', 'sc-chips');
        if (st.aud === 'group') for (const [g, l] of [['#teacher', '👩‍🏫 ' + T('టీచర్లు', 'Teachers')], ['#office', '🧾 ' + T('ఆఫీస్', 'Office')], ['#driver', '🚌 ' + T('డ్రైవర్లు', 'Drivers')]]) { const b = btn('sc-chip', l, () => { st.group = g; st.cls = []; ch.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); ch.append(b); }
        for (const c of cl) { const b = btn('sc-chip', c, () => { st.group = ''; const i = st.cls.indexOf(c); if (i >= 0) st.cls.splice(i, 1); else st.cls.push(c); b.classList.toggle('on'); }); ch.append(b); }
        extra.append(el('div', 'sc-note', st.aud === 'group' ? T('గ్రూప్ లేదా తరగతుల టీచర్లు ఎంచుకోండి', 'Choose a group, or the teachers of some classes') : T('తరగతులు ఎంచుకోండి', 'Choose classes')), ch); }
      if (st.aud === 'one' || st.aud === 'staffone') { const q = inp(st.aud === 'one' ? T('విద్యార్థి పేరు వెతకండి', 'Search student name') : T('టీచర్ పేరు', 'Teacher name')), res = el('div'); extra.append(q, res);
        const list = st.aud === 'one' ? (await api('/api/sch/' + s.id + '/students' + (head ? '' : '?cls=' + encodeURIComponent((classes || [])[0] || ''))).catch(() => ({ students: [] }))).students : await api('/api/sch/' + s.id + '/staff').catch(() => []);
        const draw = () => { res.innerHTML = ''; const v = q.value.trim().toLowerCase(); for (const x of list.filter((y) => !v || y.name.toLowerCase().includes(v)).slice(0, 8)) { const on = st.ids.includes(x.id); const b = btn('sc-chip' + (on ? ' on' : ''), (on ? '✓ ' : '') + x.name + ' · ' + (x.cls || (ROLE[x.role] || [])[2] || ''), () => { const i = st.ids.indexOf(x.id); if (i >= 0) st.ids.splice(i, 1); else st.ids.push(x.id); draw(); }); res.append(b); } };
        q.oninput = draw; draw(); }
    };
    for (const [k, l] of AUD) { const b = btn('sc-chip' + (k === st.aud ? ' on' : ''), l, () => { st.aud = k; st.ids = []; st.cls = []; audC.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); drawExtra(); }); audC.append(b); }
    box.append(lab(T('ఎవరికి?', 'To whom?')), audC, extra); drawExtra();
    const kc = el('div', 'sc-chips'); for (const [k, l] of [['note', '📢 ' + T('మామూలు', 'Normal')], ['urgent', '🚨 ' + T('అత్యవసరం', 'Urgent')]]) { const b = btn('sc-chip' + (k === st.kind ? ' on' : ''), l, () => { st.kind = k; kc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); kc.append(b); } box.append(lab(T('రకం', 'Type')), kc);
    const rb = el('div'); box.append(lab('🎙️ ' + T('మీ గొంతుతో చెప్పండి', 'Say it in your voice')), rb); recorder(rb, R);
    const tx = el('textarea', 'sc-ta'); tx.maxLength = 300; tx.placeholder = T('లేదా టైప్ చేయండి — Maata తెలుగులో చదివి చెబుతుంది. ఉదా: శనివారం ఉదయం 10 కి PTM.', 'Or type — Maata reads it out in Telugu. e.g. PTM on Saturday at 10 am.');
    const vars = el('div', 'sc-chips'); for (const v of ['{విద్యార్థి}', '{తరగతి}']) vars.append(btn('sc-var', v, () => { tx.setRangeText(v, tx.selectionStart, tx.selectionEnd, 'end'); tx.focus(); }));
    box.append(lab(T('మెసేజ్', 'Message')), tx, vars);
    const ac = el('div', 'sc-chips'); for (const [k, l, a] of [['', T('జవాబు వద్దు', 'No answer'), null], ['yn', '✅ / ❌ ' + T('వస్తారా?', 'Coming?'), ['✅ Yes', '❌ No']], ['ok', '✅ ' + T('విన్నాను', 'Heard it'), ['✅ OK']]]) { const b = btn('sc-chip' + (!k ? ' on' : ''), l, () => { st.ask = a; ac.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); ac.append(b); } box.append(lab(T('జవాబు బటన్', 'Answer buttons')), ac);
    const wc = el('div', 'sc-chips'), dt = inp('', '', 'datetime-local'); dt.hidden = true; const tm8 = (() => { const d = new Date(Date.now() + 864e5); d.setHours(8, 0, 0, 0); return d.getTime(); })();
    for (const [k, l] of [[0, '⚡ ' + T('ఇప్పుడే', 'Now')], [tm8, '🌅 ' + T('రేపు ఉదయం 8', 'Tomorrow 8 am')], [-1, '🕘 ' + T('సమయం ఎంచుకో', 'Pick time')]]) { const b = btn('sc-chip' + (k === 0 ? ' on' : ''), l, () => { st.when = k; dt.hidden = k !== -1; wc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); wc.append(b); } box.append(lab(T('ఎప్పుడు', 'When')), wc, dt);
    const go = btn('sc-b g w', '📢 ' + T('పంపు', 'Send'), async () => {
      if (!R.blob && tx.value.trim().length < 3) return toast(T('🎙️ రికార్డ్ చేయండి లేదా మెసేజ్ రాయండి', 'Record or write the message'));
      if (['class'].includes(st.aud) && !st.cls.length && !classes) return toast(T('తరగతి ఎంచుకోండి', 'Choose a class')); if (['one', 'staffone'].includes(st.aud) && !st.ids.length) return toast(T('ఎవరికో ఎంచుకోండి', 'Choose who'));
      go.disabled = true; go.textContent = T('పంపుతున్నాం…', 'Sending…');
      try { const b = { aud: st.aud, cls: st.cls.length ? st.cls : classes || [], ids: st.ids, group: st.group, kind: ['staff', 'group', 'staffone'].includes(st.aud) && st.kind !== 'urgent' ? 'staff' : st.kind, text: tx.value.trim(), ask: st.ask, sendAt: st.when === -1 ? new Date(dt.value).getTime() : st.when, dur: R.sec || 0 };
        if (R.blob) b.voice = await fileTo(R.blob); const r = await api('/api/sch/' + s.id + '/msg', { method: 'POST', body: JSON.stringify(b) });
        toast('📢 ' + (r.stats.sent ? T('పంపాం · ', 'Sent · ') : T('సమయానికి పంపుతాం · ', 'Will be sent on time · ')) + r.stats.to); tell('మెసేజ్ పంపాం.', 'Message sent.'); opt.done && opt.done(); } catch (e) { toast(e.message); } go.disabled = false; go.textContent = '📢 ' + T('పంపు', 'Send'); });
    box.append(go, el('p', 'sc-note', T('యాప్ మూసి ఉన్నా ఫోన్ తెలుగులో చెబుతుంది · రాత్రి 9 – ఉదయం 6 పంపదు (🚨 తప్ప) · వినని వాళ్ళకి 2 గంటల తర్వాత మళ్ళీ', 'Phones say it in Telugu even when Maata is closed · not sent 9 pm – 6 am (except 🚨) · rings again after 2 hours for those who did not hear')));
  }
  async function tMsg(box, s, role) {
    const c = card(); c.append(el('h3', null, '🎙️ ' + T('కొత్త వాయిస్ మెసేజ్', 'New voice message'))); compose(c, s, role, { done: () => tMsg((box.innerHTML = '', box), s, role) }); box.append(c);
    const l = card(); l.append(el('h3', null, '📨 ' + T('పంపినవి', 'Sent'))); box.append(l);
    try { const L = await api('/api/sch/' + s.id + '/sent'); if (!L.length) l.append(el('div', 'sc-note', '—')); for (const x of L) l.append(msgRow(x)); } catch {}
  }
  function shotView(src, cap) { // v552: the payment screenshot fits the screen (it opened huge before); pinch to zoom, tap ✕ / outside to close
    const ov = el('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;padding:14px;gap:10px';
    const im = el('img'); im.src = src; im.alt = ''; im.style.cssText = 'max-width:100%;max-height:calc(100vh - 120px);width:auto;height:auto;object-fit:contain;border-radius:10px;background:#fff;touch-action:pinch-zoom';
    const t = el('div', null, cap || ''); t.style.cssText = 'color:#fff;font-size:14px;text-align:center';
    const x = btn('sc-b', '✕ ' + T('మూసేయి', 'Close'), () => ov.remove()); ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.append(im, t, x); document.body.append(ov);
  }
  S.payOpen = async (sid) => { // v552: from the "parent paid" notification → straight to Payments to confirm
    if (!S.me) S.me = await api('/api/sch/me').catch(() => null); const m = S.me || { own: [], staff: [] };
    const role = m.own.some((x) => x.id === sid) ? 'principal' : ((m.staff.find((x) => x.id === sid) || {}).role || 'office');
    S.payJump = true; await S.desk(sid, role, 'fees');
  };
  // ---- 💰 fees ----
  async function tFees(box, s) {
    if (F(s, 'feeplan')) feePlanCard(box, s);
    if (!F(s, 'fees')) return;
    const cl = card(); cl.append(el('h3', null, '⏳ ' + T('నిర్ధారించాల్సిన చెల్లింపులు', 'Payments to confirm'))); box.append(cl);
    const drawCl = async () => { cl.querySelectorAll('.sc-li,.sc-note').forEach((x) => x.remove()); const L = await api('/api/sch/' + s.id + '/pay?state=claimed').catch(() => []); if (!L.length) cl.append(el('div', 'sc-note', '✅ ' + T('ఏమీ లేవు', 'Nothing to confirm')));
      for (const p of L) { const r = el('div', 'sc-li'); const t = el('div', 't'); t.append(el('b', null, p.stu + ' · ' + p.cls + ' · ' + rs(p.amount)), el('small', null, 'UPI · UTR ' + (p.utr || '—') + ' · ' + p.parent + ' · ' + when(p.at))); r.append(el('span', 'sc-ic', '💳'), t);
        if (p.shot) { const a = btn('sc-tag sc-bl', '📷', () => shotView(p.shot, p.stu + ' · ' + rs(p.amount) + ' · UTR ' + (p.utr || '—'))); r.append(a); }
        r.append(btn('sc-b g', '✅', async () => { try { await api('/api/sch/' + s.id + '/pay/' + p.id, { method: 'POST', body: JSON.stringify({ ok: true }) }); toast('🧾 ' + T('రసీదు పంపాం', 'Receipt sent')); drawCl(); } catch (e) { toast(e.message); } }), btn('sc-b r', '❌', async () => { const why = prompt(T('కారణం', 'Reason'), T('డబ్బు స్కూల్ ఖాతాకి ఇంకా రాలేదు', 'Money has not reached the school account yet')); if (why === null) return; await api('/api/sch/' + s.id + '/pay/' + p.id, { method: 'POST', body: JSON.stringify({ ok: false, why }) }).catch((e) => toast(e.message)); drawCl(); })); cl.append(r); } };
    drawCl().then(() => { if (S.payJump) { S.payJump = false; setTimeout(() => cl.scrollIntoView({ block: 'start', behavior: 'smooth' }), 200); } });
    const ca = card(); ca.append(el('h3', null, '💵 ' + T('క్యాష్ / చెక్ — రసీదు ఇవ్వండి', 'Cash / cheque — give a receipt'))); const q = inp(T('విద్యార్థి పేరు వెతకండి', 'Search student')), res = el('div'); let pick = null; ca.append(q, res);
    const studs = (await api('/api/sch/' + s.id + '/students').catch(() => ({ students: [] }))).students;
    const heads = el('div'), addH = (n = '', a = '') => { const r = el('div', 'sc-row'); r.style.marginTop = '6px'; r.append(inp(T('ఫీజు రకం (ఉదా: ట్యూషన్ Term 2)', 'Fee type (e.g. Tuition Term 2)'), n), inp('₹', a, 'number')); r.lastChild.style.flex = '0 0 100px'; heads.append(r); };
    q.oninput = () => { res.innerHTML = ''; const v = q.value.trim().toLowerCase(); if (v.length < 2) return; for (const x of studs.filter((y) => y.name.toLowerCase().includes(v)).slice(0, 6)) res.append(btn('sc-chip', x.name + ' · ' + x.cls + (x.due ? ' · ' + rs(x.due) : ''), () => { pick = x; q.value = x.name + ' · ' + x.cls; res.innerHTML = ''; })); };
    addH(T('ట్యూషన్ ఫీజు', 'Tuition fee')); const mc = el('div', 'sc-chips'); let mode = 'cash'; for (const [k, l] of [['cash', '💵 Cash'], ['cheque', '🧾 Cheque'], ['upi', '📲 UPI'], ['bank', '🏦 Bank']]) { const b = btn('sc-chip' + (k === mode ? ' on' : ''), l, () => { mode = k; mc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); mc.append(b); }
    ca.append(heads, btn('sc-var', '➕ ' + T('ఇంకో రకం', 'Another type'), () => addH()), lab(T('ఎలా', 'Mode')), mc);
    ca.append(btn('sc-b g w', '🧾 ' + T('రసీదు ఇవ్వు', 'Give receipt'), async () => { if (!pick) return toast(T('విద్యార్థిని ఎంచుకోండి', 'Choose the student')); const H = [...heads.children].map((r) => ({ name: r.children[0].value.trim(), amt: Number(r.children[1].value) })).filter((h) => h.name && h.amt > 0); if (!H.length) return toast(T('మొత్తం రాయండి', 'Write the amount'));
      try { const p = await api('/api/sch/' + s.id + '/cash', { method: 'POST', body: JSON.stringify({ stu: pick.id, heads: H, mode }) }); toast('🧾 ' + p.no); S.receipt(p.id); } catch (e) { toast(e.message); } }));
    box.append(ca);
    const fr = card(); fr.append(el('h3', null, '🔔 ' + T('ఫీజు రిమైండర్ — బాకీ లిస్ట్ (Excel) అప్‌లోడ్', 'Fee reminder — upload the dues list (Excel)')), el('p', 'sc-note', T('కాలమ్‌లు: విద్యార్థి పేరు, తరగతి, (Roll), బాకీ, చివరి తేదీ. ప్రతి పేరెంట్‌కి వాళ్ళ పిల్లల పేరు, బాకీతో వేరే వాయిస్ వెళ్తుంది.', 'Columns: student name, class, (roll), due, last date. Each parent gets their own child’s name and amount.')));
    { // v548: show exactly how to type the Excel, and a template already filled with this school's students
      const g = el('details', 'sc-fmt'); g.open = true; g.append(el('summary', null, '📋 ' + T('Excel ఇలా టైప్ చేయండి (ఉదాహరణ)', 'How to type the Excel (example)')));
      const tb = el('table'); tb.style.cssText = 'width:100%;border-collapse:collapse;font-size:12.5px;margin:8px 0;background:#fff';
      const R0 = [['Student name', 'Class', 'Section', 'Roll', 'Due', 'Last date'], ['Ravi Kumar', '7', 'A', '8', '4500', '20-01-2027'], ['Sita Devi', '7', 'A', '12', '3000', '20-01-2027'], ['Arjun', '5', 'B', '3', '6200', '31-01-2027']];
      R0.forEach((r, i) => { const tr = el('tr'); r.forEach((v) => { const td = el(i ? 'td' : 'th', null, v); td.style.cssText = 'border:1px solid #D9C9A3;padding:5px 6px;text-align:left;' + (i ? '' : 'background:#0F766E;color:#fff;font-weight:700'); tr.append(td); }); tb.append(tr); });
      const sc = el('div'); sc.style.overflowX = 'auto'; sc.append(tb); g.append(sc);
      const ul = el('ul'); ul.style.cssText = 'margin:4px 0 10px;padding-left:20px;font-size:13px;line-height:1.6';
      for (const t of [T('మొదటి వరుస (row 1) లో ఈ 6 పేర్లు ఇలాగే: Student name · Class · Section · Roll · Due · Last date', 'Row 1 = these 6 headings: Student name · Class · Section · Roll · Due · Last date'),
        T('పేరు, తరగతి 👥 లిస్టులు లో ఉన్నట్టే రాయండి — లేదా తరగతి + Roll నంబర్ సరిపోతే చాలు', 'Name and class as in 👥 Lists — or class + roll number is enough'),
        T('Due లో అంకెలు మాత్రమే: 4500 (₹, కామా అవసరం లేదు)', 'Due = numbers only: 4500 (no ₹ or commas needed)'),
        T('Last date: 20-01-2027 లాగా (రోజు-నెల-సంవత్సరం). ఖాళీగా ఉంటే మెసేజ్‌లో తేదీ రాదు', 'Last date like 20-01-2027 (day-month-year). Empty → no date in the message'),
        T('Section, Roll లేకపోతే ఖాళీ వదిలేయండి · ఒక్కో విద్యార్థికి ఒక్క వరుస', 'No section / roll? Leave it empty · one row per student'),
        T('సేవ్ చేసేటప్పుడు Excel (.xlsx) లేదా CSV — రెండూ సరే', 'Save as Excel (.xlsx) or CSV — both work')]) ul.append(el('li', null, t));
      g.append(ul); fr.append(g);
      const tpl = btn('sc-var', '⬇️ ' + T('టెంప్లేట్ — మా విద్యార్థుల పేర్లతో', 'Template — with our students'), async () => {
        let L = []; try { const d = await api('/api/sch/' + s.id + '/students'); L = (d.students || d || []).filter((x) => !x.left); } catch {}
        const rows = [R0[0]]; for (const x of L) { const m = String(x.cls || '').match(/^(.*?)-([A-Za-z0-9]+)$/); rows.push([x.name, m ? m[1] : x.cls, m ? m[2] : '', x.roll || '', x.due || '', x.dueDate || '']); }
        if (rows.length === 1) rows.push(...R0.slice(1));
        csvDownload('fee-dues-' + (s.code || 'school') + '.csv', rows); toast('⬇️ ' + (L.length ? L.length + T(' మంది విద్యార్థులతో — Due, Last date నింపి అప్‌లోడ్ చేయండి', ' students — fill Due and Last date, then upload') : T('ఉదాహరణ టెంప్లేట్', 'Example template')), 6000); });
      fr.append(tpl);
    }
    const f = el('input'); f.type = 'file'; f.accept = '.xlsx,.xls,.csv'; const mb = el('div'); fr.append(f, mb); let getRows = null;
    const tx = el('textarea', 'sc-ta'); tx.value = 'నమస్కారం. {విద్యార్థి} గారి తల్లిదండ్రులకు, ' + s.name + ' నుండి. {బాకీ} ఫీజు బాకీ ఉంది. దయచేసి {తేదీ} లోపు కట్టండి.';
    const vars = el('div', 'sc-chips'); for (const v of ['{విద్యార్థి}', '{తరగతి}', '{బాకీ}', '{తేదీ}']) vars.append(btn('sc-var', v, () => { tx.setRangeText(v, tx.selectionStart, tx.selectionEnd, 'end'); tx.focus(); }));
    const pv = el('div'); const R = {}; const rb = el('div');
    fr.append(lab(T('మెసేజ్ (ఒక్కసారి రాస్తే చాలు)', 'Message (write once)')), tx, vars, lab('🎙️ ' + T('ప్రిన్సిపాల్ గొంతు (ఐచ్ఛికం — మెసేజ్ తర్వాత వినిపిస్తుంది)', 'Principal’s voice (optional — plays after the message)')), rb, pv); recorder(rb, R);
    f.onchange = async () => { try { const rows = await readSheet(f.files[0]); getRows = mapper(mb, rows, ['name', 'cls', 'sec', 'roll', 'due', 'date'], null); } catch (e) { toast(e.message); } };
    const prev = btn('sc-b l w', '▶️ ' + T('ప్రివ్యూ', 'Preview'), async () => { if (!getRows) return toast(T('ముందు Excel ఎంచుకోండి', 'Choose the Excel file first')); try { const d = await api('/api/sch/' + s.id + '/fees', { method: 'POST', body: JSON.stringify({ rows: getRows(), text: tx.value, preview: true }) }); pv.innerHTML = '';
      pv.append(el('div', 'sc-note', '✅ ' + d.hit + T(' మంది సరిపోయారు · 📲 ', ' matched · 📲 ') + d.reach + T(' మంది పేరెంట్స్ Maata లో', ' parents on Maata') + (d.miss.length ? ' · ⚠️ ' + d.miss.length + T(' లిస్ట్‌లో దొరకలేదు: ', ' not found: ') + d.miss.slice(0, 6).map((x) => x.name + ' ' + x.cls).join(', ') : '')));
      for (const x of d.sample) { const c = el('div', 'sc-card'); c.append(el('b', null, x.name + ' · ' + x.cls + ' · ' + rs(x.due)), el('div', 'sc-note', '🔊 "' + x.text + '"')); const b = btn('sc-var', '▶ ' + T('విను', 'Listen'), () => tell(x.text, x.text)); c.append(b); pv.append(c); } send.hidden = false; } catch (e) { toast(e.message); } });
    const send = btn('sc-b g w', '🔔 ' + T('బాకీ ఉన్న అందరికీ పంపు', 'Send to everyone with dues'), async () => { if (!confirm(T('పంపాలా?', 'Send now?'))) return; send.disabled = true; try { const b = { rows: getRows(), text: tx.value, dur: R.sec || 0 }; if (R.blob) b.voice = await fileTo(R.blob); const d = await api('/api/sch/' + s.id + '/fees', { method: 'POST', body: JSON.stringify(b) }); toast('🔔 ' + d.sent + T(' మందికి పంపాం', ' sent')); pv.innerHTML = ''; send.hidden = true; } catch (e) { toast(e.message); } send.disabled = false; });
    send.hidden = true; fr.append(prev, send); box.append(fr);
    const td = card(); td.append(el('h3', null, '📅 ' + T('ఈరోజు వసూలు', 'Collected today'))); box.append(td);
    api('/api/sch/' + s.id + '/pay?state=ok&day=' + day()).then((L) => { td.append(el('b', null, rs(L.reduce((a, p) => a + p.amount, 0)) + ' · ' + L.length + T(' రసీదులు', ' receipts'))); for (const p of L) { const r = el('div', 'sc-li'); r.style.cursor = 'pointer'; r.append(el('span', 'sc-ic', '🧾'), el('div', 't')); r.lastChild.append(el('b', null, p.no + ' · ' + rs(p.amount)), el('small', null, p.stu + ' · ' + p.cls + ' · ' + p.mode)); r.onclick = () => S.receipt(p.id); td.append(r); } }).catch(() => {});
  }
  // ---- 👩‍🏫 6 · teachers' GPS attendance (v549: its own tab, same number as the guide) ----
  async function tTatt(box, s, role) {
    const pl = card(); pl.append(el('h3', null, '📍 ' + T('స్కూల్ ప్రదేశం (GPS హాజరు కోసం)', 'School place (for GPS attendance)')));
    if (s.lat != null) pl.append(el('div', 'sc-note', '✅ ' + T('సేవ్ అయింది · పరిధి ', 'Saved · area ') + (s.radius || 150) + T(' మీటర్లు — ఈ పరిధి లోపల ఉంటేనే టీచర్ IN నొక్కగలరు.', ' metres — teachers can tap IN only inside this area.')));
    else pl.append(el('div', 'sc-note', '⚠️ ' + T('ఇంకా సేవ్ చేయలేదు — టీచర్లు IN నొక్కలేరు. స్కూల్‌లో నిలబడి 2 ⚙️ సెట్టింగ్స్ లో సేవ్ చేయండి.', 'Not saved yet — teachers cannot tap IN. Stand at the school and save it in 2 ⚙️ Settings.')));
    if (role === 'principal') pl.append(btn('sc-b l w', '⚙️ ' + T('2 · సెట్టింగ్స్‌లో మార్చు', 'Change in 2 · Settings'), () => S.deskShow && S.deskShow('set')));
    box.append(pl);
    const td = card(); td.append(el('h3', null, '📅 ' + T('ఈరోజు టీచర్ల హాజరు', 'Teachers today'))); box.append(td);
    try { const d = await api('/api/sch/' + s.id + '/live'); const c = (st) => d.teachers.filter((x) => x.st === st).length;
      const k = el('div', 'sc-kpi'); k.innerHTML = `<div style="background:#DDF3E6"><b>${c('in')}</b>✅ ${T('వచ్చారు', 'In')}</div><div style="background:#FFF0C8"><b>${c('late')}</b>🟠 ${T('లేట్', 'Late')}</div><div style="background:#E1EAFB"><b>${c('leave')}</b>🔵 ${T('సెలవు', 'Leave')}</div><div style="background:#FDE0DC"><b>${c('absent')}</b>🔴 ${T('రాలేదు', 'Not in')}</div>`; td.append(k);
      const ord = { absent: 0, late: 1, leave: 2, in: 3 };
      for (const x of d.teachers.slice().sort((a, b) => ord[a.st] - ord[b.st] || a.name.localeCompare(b.name))) { const r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', { in: '✅', late: '🟠', leave: '🔵', absent: '🔴' }[x.st]), el('div', 't'));
        r.lastChild.append(el('b', null, x.name + (x.subject ? ' · ' + x.subject : '')), el('small', null, (x.in ? '👆 IN ' + hm(x.in) + (x.st === 'late' ? ' (' + T('లేట్', 'late') + ')' : '') + (x.out ? ' · 👋 OUT ' + hm(x.out) : '') : x.st === 'leave' ? '🙏 ' + (x.leave || T('సెలవు', 'Leave')) : T('ఇంకా IN నొక్కలేదు', 'Has not tapped IN yet')) + (x.cls.length ? ' · ' + x.cls.join(', ') : ''))); td.append(r); }
      if (!d.teachers.length) td.append(el('div', 'sc-note', T('ముందు 3 👥 లిస్టులు లో టీచర్లను చేర్చండి.', 'First add teachers in 3 👥 Lists.')));
    } catch (e) { td.append(el('div', 'sc-note', e.message)); }
    const rg = card(); rg.append(el('h3', null, '🗓️ ' + T('నెలవారీ రిజిస్టర్ — హాజరు రోజులు, లేట్‌లు, సెలవులు', 'Monthly register — days present, late, leave')));
    const mon = inp('', new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 7), 'month'), out = el('div');
    const load = async () => { out.innerHTML = ''; try { const d = await api('/api/sch/' + s.id + '/report?type=tatt&mon=' + mon.value); const t = el('table', 'sc-tbl'); t.innerHTML = '<tr>' + d.head.map((h) => '<th>' + h + '</th>').join('') + '</tr>'; for (const row of d.rows) { const tr = el('tr'); for (const v of row) tr.append(el('td', null, String(v ?? ''))); t.append(tr); } const w = el('div'); w.style.overflowX = 'auto'; w.append(t); out.append(d.rows.length ? w : el('div', 'sc-note', T('ఈ నెల ఇంకా హాజరు లేదు.', 'No attendance this month yet.'))); } catch (e) { out.append(el('div', 'sc-note', e.message)); } };
    mon.onchange = load; rg.append(mon, out, btn('sc-b', '⬇️ Excel', () => authDownload('/api/sch/' + s.id + '/report?type=tatt&mon=' + mon.value + '&csv=1', 'teachers-attendance-' + mon.value + '.csv'))); box.append(rg); load();
    const how = card(); how.append(el('h3', null, '📱 ' + T('టీచర్ తన ఫోన్‌లో ఎలా వేయాలి', 'How a teacher marks it on their phone')));
    const ol = el('ol'); ol.style.cssText = 'margin:4px 0;padding-left:20px;line-height:1.7;font-size:14px';
    for (const t of [T('Maata → 🏫 స్కూల్ → స్కూల్ పేరు కింద "తెరవండి"', 'Maata → 🏫 School → "Open" under the school name'), T('ఫోన్‌లో లొకేషన్ (GPS) ఆన్ చేసి, స్కూల్‌కి రాగానే పెద్ద "👆 IN" నొక్కాలి', 'Turn on location (GPS); on reaching school tap the big "👆 IN"'), T('స్కూల్ సమయం దాటి వస్తే 🟠 లేట్ అని పడుతుంది', 'After the school start time it is marked 🟠 late'), T('వెళ్ళేటప్పుడు "👋 OUT" · సెలవుకి "🙏 నాకు సెలవు కావాలి"', 'Leaving: "👋 OUT" · leave: "🙏 I need leave"'), T('లొకేషన్ IN / OUT నొక్కినప్పుడు మాత్రమే — రోజంతా ట్రాక్ చేయం', 'Location only when tapping IN / OUT — never tracked all day')]) ol.append(el('li', null, t));
    how.append(ol); box.append(how);
  }
  // ---- 📋 attendance ----
  async function tAtt(box, s) {
    const d = await api('/api/sch/' + s.id + '/live').catch(() => null); if (!d) return; const c = card(); c.append(el('h3', null, '📋 ' + T('ఈరోజు తరగతుల హాజరు', 'Class attendance today')));
    for (const x of d.classes) { const r = el('div', 'sc-li'); r.style.cursor = 'pointer'; r.append(el('span', 'sc-ic', x.done ? '✅' : '⏳'), el('div', 't')); r.lastChild.append(el('b', null, x.cls + ' · ' + x.n), el('small', null, (x.done ? x.present + T(' హాజరు · ', ' present · ') + x.absent + T(' గైర్హాజరు', ' absent') : T('ఇంకా వేయలేదు', 'Not marked yet')) + (x.teacher ? ' · ' + x.teacher : ''))); r.onclick = () => S.attClass(s, x.cls); c.append(r); }
    if (!d.classes.length) c.append(el('div', 'sc-note', T('ముందు 👥 లిస్టులు ట్యాబ్‌లో విద్యార్థుల లిస్ట్ అప్‌లోడ్ చేయండి.', 'First upload the students list in the 👥 Lists tab.')));
    box.append(c);
  }
  S.attClass = async (s, cls) => {
    let d; try { d = await api('/api/sch/' + s.id + '/students?cls=' + encodeURIComponent(cls)); } catch (e) { return toast(e.message); }
    const { pg, body } = page('schAtt', '📋 ' + cls + ' ' + T('హాజరు', 'attendance'), new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' }));
    const M = {}; for (const x of d.students) M[x.id] = d.att && d.att.marks[x.id] ? d.att.marks[x.id] : x.leave ? 'V' : 'P';
    const sum = el('div', 'sc-kpi'), list = card();
    const drawSum = () => { const n = (v) => Object.values(M).filter((x) => x === v).length; sum.innerHTML = `<div style="background:#DDF3E6"><b>${n('P')}</b>✅ ${T('హాజరు', 'Present')}</div><div style="background:#FDE0DC"><b>${n('A')}</b>🔴 ${T('గైర్హాజరు', 'Absent')}</div><div style="background:#FFF0C8"><b>${n('L')}</b>🟠 ${T('లేట్', 'Late')}</div><div style="background:#E1EAFB"><b>${n('V')}</b>🔵 ${T('సెలవు', 'Leave')}</div>`; };
    const NEXT = { P: 'A', A: 'L', L: 'P', V: 'P' }, LBL = { P: '✅ ' + T('హాజరు', 'Present'), A: '🔴 ' + T('గైర్హాజరు', 'Absent'), L: '🟠 ' + T('లేట్', 'Late'), V: '🔵 ' + T('సెలవు', 'Leave') };
    for (const x of d.students) { const r = el('div', 'sc-li'); const t = el('div', 't'); t.append(el('b', null, (x.roll ? x.roll + '. ' : '') + x.name), el('small', null, x.leave ? '🙏 ' + x.leave : '')); const b = btn('sc-att ' + M[x.id], LBL[M[x.id]], () => { M[x.id] = NEXT[M[x.id]]; b.className = 'sc-att ' + M[x.id]; b.textContent = LBL[M[x.id]]; drawSum(); }); r.append(t, b); list.append(r); }
    drawSum(); body.append(card().appendChild(sum).parentNode, el('p', 'sc-note', d.att ? '✅ ' + T('వేశారు ', 'Marked at ') + hm(d.att.at) + ' · ' + d.att.by + ' — ' + T('మార్చి మళ్ళీ సేవ్ చేయొచ్చు', 'you can change and save again') : T('అందరూ ముందే ✅ — రాని వాళ్ళ మీద నొక్కండి (1 సారి 🔴, 2 సార్లు 🟠)', 'Everyone is ✅ — tap those who did not come (once 🔴, twice 🟠)')), list);
    const go = btn('sc-b g w', '💾 ' + T('సేవ్', 'Save'), async () => { go.disabled = true; const marks = {}; for (const [k, v] of Object.entries(M)) if (v !== 'P') marks[k] = v;
      const put = async () => { const r = await api('/api/sch/' + s.id + '/att', { method: 'POST', body: JSON.stringify({ cls, marks }) }); toast('✅ ' + T('సేవ్ అయింది', 'Saved') + (r.told ? ' · 🔊 ' + r.told + T(' పేరెంట్స్‌కి అలర్ట్', ' parents alerted') : '')); pg.remove(); };
      try { await put(); } catch (e) { if (e.offline) { const q = JSON.parse(store.get('maata_sch_attq') || '[]'); q.push({ sid: s.id, cls, marks, at: Date.now() }); store.set('maata_sch_attq', JSON.stringify(q)); toast('📶 ' + T('నెట్ లేదు — నెట్ రాగానే పంపుతాం', 'No internet — will send when online')); pg.remove(); } else { toast(e.message); go.disabled = false; } } });
    body.append(go, el('p', 'sc-note', '🔊 ' + T('గైర్హాజరు పిల్లల పేరెంట్స్‌కి వెంటనే వాయిస్ వెళ్తుంది (ఒక్కసారే).', 'Parents of absent children get a voice alert right away (once).')));
  };
  S.flushAtt = async () => { const q = JSON.parse(store.get('maata_sch_attq') || '[]'); if (!q.length) return; const left = []; for (const x of q) { try { await api('/api/sch/' + x.sid + '/att', { method: 'POST', body: JSON.stringify({ cls: x.cls, marks: x.marks, alert: Date.now() - x.at < 4 * 3600e3 }) }); } catch (e) { if (e.offline) left.push(x); } } store.set('maata_sch_attq', JSON.stringify(left)); };
  window.addEventListener('online', () => S.flushAtt());
  // ---- 👥 lists ----
  async function tLists(box, s) {
    const up = card(); up.append(el('h3', null, '🧒 ' + T('విద్యార్థుల లిస్ట్ (Excel / CSV)', 'Students list (Excel / CSV)')), el('p', 'sc-note', T('కాలమ్‌లు: విద్యార్థి పేరు, తరగతి, సెక్షన్, Roll, పేరెంట్ పేరు, పేరెంట్ ఫోన్, (ఫోన్ 2, బస్, స్టాప్). పేరెంట్ ఈ ఫోన్ నంబర్‌తో Maata లో లాగిన్ అవ్వగానే పిల్లలు ఆటోమేటిక్‌గా లింక్ అవుతారు.', 'Columns: student name, class, section, roll, parent name, parent phone, (phone 2, bus, stop). When the parent logs in to Maata with that number, the children link by themselves.')));
    up.append(btn('sc-var', '⬇️ ' + T('టెంప్లేట్', 'Template'), () => csvDownload('students-template.csv', F(s, 'feeplan') ? [['Student name', 'Class', 'Section', 'Roll', 'Parent name', 'Parent phone', 'Phone 2', 'Bus', 'Stop', 'Year fee (if different)', 'Concession', 'Already paid'], ['Ravi Kumar', '7', 'A', '8', 'K. Suresh', '9876543210', '', 'Bus 1', 'Gudipala', '', '2000', '5000']] : [['Student name', 'Class', 'Section', 'Roll', 'Parent name', 'Parent phone', 'Phone 2', 'Bus', 'Stop'], ['Ravi Kumar', '7', 'A', '8', 'K. Suresh', '9876543210', '', 'Bus 1', 'Gudipala']])));
    const f = el('input'); f.type = 'file'; f.accept = '.xlsx,.xls,.csv'; const mb = el('div'); let getRows = null; up.append(f, mb);
    const rep = el('label', 'sc-note'); const cb = el('input'); cb.type = 'checkbox'; rep.append(cb, ' ' + T('ఈ లిస్ట్‌లో లేని పాత విద్యార్థులను తీసేయి (కొత్త సంవత్సరం)', 'Remove old students who are not in this list (new year)'));
    const save = btn('sc-b g w', '💾 ' + T('లిస్ట్ సేవ్ చేయండి', 'Save list'), async () => { if (!getRows) return toast(T('ముందు ఫైల్ ఎంచుకోండి', 'Choose the file first')); save.disabled = true; try { const d = await api('/api/sch/' + s.id + '/students', { method: 'POST', body: JSON.stringify({ rows: getRows(), replace: cb.checked }) }); toast('✅ ' + d.total); mb.innerHTML = ''; mb.append(el('div', 'sc-note', '✅ ' + T('కొత్త ', 'New ') + d.add + ' · ' + T('మారినవి ', 'Updated ') + d.upd + (d.gone ? ' · ' + T('తీసేసినవి ', 'Removed ') + d.gone : '') + ' · ' + T('మొత్తం ', 'Total ') + d.total + (d.bad.length ? '\n⚠️ ' + d.bad.map((b) => T('వరుస ', 'Row ') + b.row + ' ' + (b.name || '') + ': ' + b.why).join(' · ') : ''))); S.desk.s.classes = d.classes; drawClasses(); } catch (e) { toast(e.message); } save.disabled = false; });
    f.onchange = async () => { try { getRows = mapper(mb, await readSheet(f.files[0]), ['name', 'cls', 'sec', 'roll', 'parent', 'phone', 'phone2', 'bus', 'stop', ...(F(s, 'feeplan') ? ['feeTotal', 'conc', 'paidOpen'] : [])]); } catch (e) { toast(e.message); } };
    up.append(rep, save);
    // ---- v476 ➕ one student at a time (new admission / small school) ----
    const one = card(); one.id = 'scOne'; let editId = '', oBus = '';
    const oT = el('h3', null, '➕ ' + T('ఒక విద్యార్థిని చేర్చు', 'Add one student'));
    const oN = inp(T('విద్యార్థి పేరు *', 'Student name *')), oC = inp(T('తరగతి * (ఉదా: 5)', 'Class * (e.g. 5)')), oS = inp(T('సెక్షన్ (ఉదా: A)', 'Section (e.g. A)')), oR = inp(T('రోల్ నంబర్', 'Roll number'), '', 'number');
    const oP = inp(T('పేరెంట్ పేరు', 'Parent name')), oF = inp(T('పేరెంట్ ఫోన్ *', 'Parent phone *'), '', 'tel'), oF2 = inp(T('రెండో ఫోన్ (ఉంటే)', 'Second phone (optional)'), '', 'tel'), oSt = inp(T('బస్ స్టాప్ (ఉంటే)', 'Bus stop (optional)'));
    oF.maxLength = oF2.maxLength = 13; oF.inputMode = oF2.inputMode = 'numeric';
    const oFT = inp(T('ఏడాది ఫీజు (వేరే అయితే)', 'Year fee (if different)'), '', 'number'), oCC = inp(T('తగ్గింపు ₹', 'Concession ₹'), '', 'number'), oPO = inp(T('ఇప్పటికే కట్టింది ₹', 'Already paid ₹'), '', 'number'), feeRow = el('div'); if (F(s, 'feeplan')) { feeRow.append(lab('🧮 ' + T('ఫీజు (ఖాళీగా ఉంటే తరగతి ఫీజు)', 'Fee (empty = the class fee)')), oFT); const g2 = el('div'); g2.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px'; g2.append(oCC, oPO); feeRow.append(g2); }
    const row2 = (a, b) => { const g = el('div'); g.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px'; g.append(a, b); return g; };
    const oBc = el('div', 'sc-chips'); const drawBus = () => { oBc.innerHTML = ''; if (!(s.buses || []).length) return; oBc.append(el('small', 'sc-note', '🚌 ' + T('బస్ (ఉంటే):', 'Bus (optional):'))); for (const b0 of [{ id: '', name: T('బస్ లేదు', 'No bus') }, ...(s.buses || [])]) { const b = btn('sc-chip' + (b0.id === oBus ? ' on' : ''), b0.id ? '🚌 ' + b0.name : b0.name, () => { oBus = b0.id; drawBus(); }); oBc.append(b); } }; drawBus();
    const oMsg = el('div', 'sc-note');
    const oClear = () => { editId = ''; oBus = ''; for (const i of [oN, oC, oS, oR, oP, oF, oF2, oSt, oFT, oCC, oPO]) i.value = ''; oT.textContent = '➕ ' + T('ఒక విద్యార్థిని చేర్చు', 'Add one student'); oGo.textContent = '➕ ' + T('చేర్చు', 'Add'); oCancel.hidden = true; drawBus(); };
    const oGo = btn('sc-b g w', '➕ ' + T('చేర్చు', 'Add'), async () => {
      const ph = oF.value.replace(/\D/g, '').slice(-10), ph2 = oF2.value.replace(/\D/g, '').slice(-10);
      if (!oN.value.trim()) return toast(T('విద్యార్థి పేరు పెట్టండి', 'Enter the student name'));
      if (!oC.value.trim()) return toast(T('తరగతి పెట్టండి', 'Enter the class'));
      if (ph.length !== 10) return toast(T('పేరెంట్ ఫోన్ 10 అంకెలు ఉండాలి', 'Parent phone must be 10 digits'));
      if (oF2.value.trim() && ph2.length !== 10) return toast(T('రెండో ఫోన్ 10 అంకెలు ఉండాలి', 'Second phone must be 10 digits'));
      const bus = (s.buses || []).find((b) => b.id === oBus);
      oGo.disabled = true;
      try { const d = await api('/api/sch/' + s.id + '/students', { method: 'POST', body: JSON.stringify({ rows: [{ id: editId, name: oN.value.trim(), cls: oC.value.trim(), sec: oS.value.trim(), roll: oR.value.trim(), parent: oP.value.trim(), phone: ph, phone2: ph2, bus: bus ? bus.name : '', stop: bus ? oSt.value.trim() : '', ...(F(s, 'feeplan') ? { feeTotal: oFT.value.trim(), conc: oCC.value.trim() || '0', paidOpen: oPO.value.trim() || '0' } : {}) }] }) });
        const nm = oN.value.trim(); toast('✅ ' + nm); S.desk.s.classes = d.classes || S.desk.s.classes; oClear();
        oMsg.textContent = '✅ ' + nm + ' · ' + (d.add ? T('చేర్చాం', 'added') : T('మార్చాం', 'updated')) + ' · ' + T('మొత్తం ', 'Total ') + d.total + ' · ' + T('పేరెంట్ ఈ నంబర్‌తో Maata తెరవగానే పిల్లలు కనిపిస్తారు', 'the parent sees the child on opening Maata with this number');
        drawClasses();
      } catch (e) { toast(e.message); } finally { oGo.disabled = false; }
    });
    const oCancel = btn('sc-b l w', '✖ ' + T('మార్పు రద్దు', 'Cancel edit'), oClear); oCancel.hidden = true;
    one.append(oT, row2(oN, oR), row2(oC, oS), oP, row2(oF, oF2), oBc, oSt, feeRow, oGo, oCancel, oMsg);
    const oEdit = (x) => { editId = x.id; const m = /^(.*?)-([A-Z0-9]{1,3})$/.exec(x.cls || ''); oN.value = x.name; oC.value = m ? m[1] : x.cls; oS.value = m ? m[2] : ''; oR.value = x.roll || ''; oP.value = x.parent || ''; oF.value = x.phone || ''; oF2.value = x.phone2 || ''; oBus = x.busId || ''; oSt.value = x.stop || ''; oFT.value = x.feeTotal ?? ''; oCC.value = x.conc || ''; oPO.value = x.paidOpen || ''; drawBus(); oT.textContent = '✏️ ' + T('విద్యార్థి వివరాలు మార్చు', 'Edit student'); oGo.textContent = '💾 ' + T('సేవ్', 'Save'); oCancel.hidden = false; oMsg.textContent = ''; one.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    box.append(one, up);
    // ---- classes → tap to see the students (edit / remove one) ----
    const cl = card(); box.append(cl);
    const drawClasses = () => api('/api/sch/' + s.id + '/students').then((d) => {
      cl.innerHTML = ''; cl.append(el('h3', null, '🏷️ ' + T('తరగతులు', 'Classes') + ' · ' + d.students.length), el('p', 'sc-note', T('తరగతి నొక్కితే విద్యార్థులు కనిపిస్తారు — ✏️ మార్చు · 🗑️ తీసేయి', 'Tap a class to see its students — ✏️ edit · 🗑️ remove')));
      const m = new Map(); for (const x of d.students) { const o = m.get(x.cls) || { n: 0, j: 0, L: [] }; o.n++; if (x.joined) o.j++; o.L.push(x); m.set(x.cls, o); }
      for (const [c, o] of m) {
        const r = el('div', 'sc-li'); r.style.cursor = 'pointer'; r.append(el('span', 'sc-ic', '🏷️'), el('div', 't'), el('span', 'sc-note', '▾')); r.children[1].append(el('b', null, c + ' · ' + o.n), el('small', null, '📲 ' + o.j + T(' పేరెంట్స్ Maata లో', ' parents on Maata')));
        const kids = el('div'); kids.hidden = true; kids.style.cssText = 'padding:0 0 6px 14px';
        r.onclick = () => { kids.hidden = !kids.hidden; r.lastChild.textContent = kids.hidden ? '▾' : '▴'; if (kids.childElementCount) return;
          for (const x of o.L) { const k = el('div', 'sc-li'); k.append(el('div', 't')); k.firstChild.append(el('b', null, (x.roll ? x.roll + '. ' : '') + x.name), el('small', null, (x.parent ? x.parent + ' · ' : '') + (x.phone || '—') + ' · ' + (x.joined ? '✅ Maata' : '⏳ ' + T('Maata లో ఇంకా లేరు', 'not on Maata yet')) + (x.due ? ' · 💰 ' + T('బాకీ ', 'due ') + rs(x.due) : '') + (x.conc ? ' · 🎁 ' + rs(x.conc) : ''))); k.firstChild.style.flex = '1';
            k.append(btn('sc-b l', '✏️', () => oEdit(x)), btn('sc-b l', '🗑️', async () => { if (!confirm(x.name + ' — ' + T('లిస్ట్ నుండి తీసేయాలా?', 'remove from the list?'))) return; try { await api('/api/sch/' + s.id + '/students/' + x.id, { method: 'DELETE' }); toast('🗑️ ' + x.name); drawClasses(); } catch (e) { toast(e.message); } }));
            kids.append(k); } };
        cl.append(r, kids);
      }
      if (!m.size) cl.append(el('div', 'sc-note', T('ఇంకా విద్యార్థులు లేరు — పైన ఒక్కొక్కరిని చేర్చండి లేదా Excel అప్‌లోడ్ చేయండి', 'No students yet — add one above or upload Excel')));
    }).catch(() => {});
    drawClasses();
    const sf = card(); sf.append(el('h3', null, '👩‍🏫 ' + T('స్టాఫ్ — టీచర్లు, ఆఫీస్, డ్రైవర్లు, వర్కర్లు', 'Staff — teachers, office, drivers, workers'))); box.append(sf);
    const lst = el('div'); sf.append(lst); const drawStaff = (L) => { lst.innerHTML = ''; for (const m of L) { const r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', m.role === 'worker' ? (WT[m.wtype] || WT.other)[0] : (ROLE[m.role] || ROLE.teacher)[0]), el('div', 't')); r.lastChild.append(el('b', null, m.name + (m.subject ? ' · ' + m.subject : '') + (m.salary ? ' · 💵 ' + rs(m.salary) : '')), el('small', null, (m.phone || '—') + ' · ' + (m.role === 'worker' ? T((WT[m.wtype] || WT.other)[1], (WT[m.wtype] || WT.other)[2]) : T((ROLE[m.role] || ROLE.teacher)[1], (ROLE[m.role] || ROLE.teacher)[2])) + (m.cls.length ? ' · ' + m.cls.join(', ') : '') + (m.busId ? ' · 🚌 ' + ((s.buses || []).find((b) => b.id === m.busId) || {}).name : '') + ' · ' + (m.joined ? '✅ Maata' : '⏳ ' + T('Maata లో ఇంకా లేరు', 'not on Maata yet')))); r.append(btn('sc-b l', '🗑️', async () => { if (!confirm(T('తీసేయాలా?', 'Remove?'))) return; drawStaff(await api('/api/sch/' + s.id + '/staff/' + m.id, { method: 'DELETE' })); })); lst.append(r); } };
    api('/api/sch/' + s.id + '/staff').then(drawStaff).catch(() => {});
    const nm = inp(T('పేరు', 'Name')), ph = inp(T('మొబైల్ నంబర్', 'Mobile number'), '', 'tel'), cls = inp(T('తరగతులు (ఉదా: 7-A, 7-B)', 'Classes (e.g. 7-A, 7-B)')), sub = inp(T('సబ్జెక్ట్', 'Subject')), salI = inp(T('నెల జీతం ₹ (ఐచ్ఛికం)', 'Monthly salary ₹ (optional)'), '', 'number'); let role = 'teacher', bus = '', wtype = 'ayah';
    const wc = chips(Object.entries(WT).map(([k, v]) => [k, v[0] + ' ' + T(v[1], v[2])]), wtype, (k) => { wtype = k; }); wc.hidden = true; salI.hidden = !(F(s, 'payroll') && (S.deskRole === 'principal' || s.officePay));
    const rc = el('div', 'sc-chips'), bc = el('div', 'sc-chips'); bc.hidden = true;
    for (const k of ['teacher', 'office', 'driver', 'worker']) { const b = btn('sc-chip' + (k === role ? ' on' : ''), ROLE[k][0] + ' ' + T(ROLE[k][1], ROLE[k][2]), () => { role = k; rc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); bc.hidden = k !== 'driver'; cls.hidden = sub.hidden = k !== 'teacher'; wc.hidden = k !== 'worker'; ph.placeholder = k === 'worker' ? T('ఫోన్ నంబర్ (ఉంటే)', 'Phone number (if any)') : T('Maata నంబర్', 'Maata number'); }); rc.append(b); }
    for (const b0 of s.buses || []) { const b = btn('sc-chip', '🚌 ' + b0.name, () => { bus = b0.id; bc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); bc.append(b); } if (!(s.buses || []).length) bc.append(el('small', 'sc-note', T('ముందు 🚌 బస్సులు ట్యాబ్‌లో బస్ చేర్చండి', 'First add a bus in the 🚌 Buses tab')));
    sf.append(lab('➕ ' + T('స్టాఫ్ చేర్చండి', 'Add staff')), rc, wc, nm, ph, cls, sub, bc, salI, btn('sc-b g w', '➕ ' + T('చేర్చు', 'Add'), async () => { try { drawStaff(await api('/api/sch/' + s.id + '/staff', { method: 'POST', body: JSON.stringify({ name: nm.value, phone: ph.value, role, cls: cls.value, subject: sub.value, busId: bus, wtype, ...(salI.hidden || salI.value === '' ? {} : { salary: salI.value }) }) })); nm.value = ph.value = cls.value = sub.value = salI.value = ''; toast('✅'); } catch (e) { toast(e.message); } }));
    sf.append(el('p', 'sc-note', T('వాళ్ళ నంబర్ Maata లో ఉంటే వెంటనే నోటిఫికేషన్ వెళ్తుంది. లేకపోతే Maata లో చేరగానే వాళ్ళ ఫోన్‌లో School కనిపిస్తుంది.', 'If their number is on Maata they get a notification now; otherwise School shows on their phone when they join Maata.')));
  }
  // v477: share the QR as a picture (school name + QR with logo + code) with the join text — WhatsApp, etc.
  const loadImg = (src) => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });
  async function qrCard(s, d) {
    const W = 900, H = 1180, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    g.fillStyle = '#FBF6EA'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.beginPath(); g.roundRect ? g.roundRect(40, 40, W - 80, H - 80, 36) : g.rect(40, 40, W - 80, H - 80); g.fill();
    g.textAlign = 'center'; g.fillStyle = '#1A3E8C'; g.font = 'bold 54px sans-serif'; g.fillText('🏫 ' + s.name, W / 2, 140, W - 140);
    g.fillStyle = '#5b5348'; g.font = '34px sans-serif'; g.fillText(T('స్కూల్ మెసేజ్‌లు · ఫీజు · హాజరు — Maata లో', 'School messages · fees · attendance — on Maata'), W / 2, 200, W - 140);
    const q = await loadImg('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.svg)); const Q = 640, qx = (W - Q) / 2, qy = 250; g.imageSmoothingEnabled = false; g.drawImage(q, qx, qy, Q, Q); g.imageSmoothingEnabled = true;
    try { const L = await loadImg('/icons/icon-192.png'), ls = Math.round(Q * 0.24); g.fillStyle = '#fff'; g.beginPath(); g.arc(W / 2, qy + Q / 2, ls / 2 + 6, 0, Math.PI * 2); g.fill(); g.save(); g.beginPath(); g.arc(W / 2, qy + Q / 2, ls / 2, 0, Math.PI * 2); g.clip(); g.drawImage(L, W / 2 - ls / 2, qy + Q / 2 - ls / 2, ls, ls); g.restore(); } catch { }
    g.fillStyle = '#1d1b16'; g.font = 'bold 60px sans-serif'; g.fillText(T('కోడ్: ', 'Code: ') + d.code, W / 2, qy + Q + 90);
    g.fillStyle = '#5b5348'; g.font = '32px sans-serif'; g.fillText(T('Maata ఇన్‌స్టాల్ చేసి, స్కూల్‌కి ఇచ్చిన నంబర్‌తో లాగిన్ అవ్వండి', 'Install Maata and log in with the number you gave the school'), W / 2, qy + Q + 150, W - 140);
    g.fillStyle = '#1F9D55'; g.font = 'bold 34px sans-serif'; g.fillText('maataapp.com', W / 2, qy + Q + 205);
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  }
  async function qrShare(s, d) {
    const t = '🏫 ' + s.name + '\n' + T('స్కూల్ మెసేజ్‌లు, ఫీజు, హాజరు మీ ఫోన్‌లో — Maata యాప్ ఇన్‌స్టాల్ చేసి స్కూల్‌కి ఇచ్చిన నంబర్‌తో లాగిన్ అవ్వండి:\n', 'School messages, fees and attendance on your phone — install Maata and log in with the number you gave the school:\n') + d.link + '\n' + T('స్కూల్ కోడ్: ', 'School code: ') + d.code;
    const name = 'Maata-School-QR-' + d.code + '.png';
    let blob = null; try { blob = await qrCard(s, d); } catch { }
    if (blob && typeof nativeShareBlob === 'function') { try { if (await nativeShareBlob(blob, name, 'image/png', T('షేర్', 'Share'), t)) return; } catch { } }
    if (blob && navigator.canShare && typeof File === 'function') { const f = new File([blob], name, { type: 'image/png' }); if (navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } }
    if (typeof nativeShareText === 'function' && nativeShareText(t, T('షేర్', 'Share'))) return;
    if (navigator.share) { try { await navigator.share({ text: t }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    if (blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); }
    try { await navigator.clipboard.writeText(t); toast(T('లింక్ కాపీ అయింది · QR బొమ్మ డౌన్‌లోడ్ అయింది', 'Link copied · QR picture downloaded')); } catch { }
  }
  // ---- 🚇 v520 metro-style bus board: like the screen inside a metro train — stops in a line, the bus moving between them, times at every stop ----
  const hm24 = (t) => { const d = new Date(t); return d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const mins = (m) => { const h = Math.floor(m / 60) % 24, mm = m % 60; return h + ':' + String(mm).padStart(2, '0'); };
  S.board = (opts = {}) => { // returns { el, put(bus) } — put() again with every update; the bus glides to its new place
    const W = 104, root = el('div', 'mb'), head = el('div', 'mb-h'), strip = el('div', 'mb-s'), lay = el('div', 'mb-l'), track = el('div', 'mb-t'), done = el('div', 'mb-td'), busE = el('div', 'mb-bus'), foot = el('div', 'mb-f'), tick = el('div', 'mb-k');
    busE.innerHTML = '<span class="mb-arr">➤</span><span class="mb-ico">🚌</span>'; track.append(done); lay.append(track, busE); strip.append(lay); foot.append(tick); root.append(head, strip, foot);
    let touched = 0; strip.addEventListener('scroll', () => { if (!strip.dataset.auto) touched = Date.now(); delete strip.dataset.auto; }, { passive: true });
    const put = (b) => { const L = b && b.line; if (!L || !L.nodes || !L.nodes.length) { root.hidden = true; return; } root.hidden = false; const N = L.nodes, n = N.length, x0 = 46, X = (i) => x0 + i * W, my = opts.myStop ? N.findIndex((x) => x.kind === 'stop' && x.name.trim().toLowerCase() === opts.myStop.trim().toLowerCase()) : -1;
      const last = N[n - 1], dest = L.dir === 'am' ? '🏫 ' + last.name : '🏠 ' + last.name + T(' (చివరి స్టాప్)', ' (last stop)');
      head.innerHTML = ''; const hl = el('div', 'mb-hl'); hl.append(el('div', 'mb-dest', T('గమ్యం : ', 'Destination : ') + dest), el('div', 'mb-sub', '🚌 ' + b.name + (b.number ? ' · ' + b.number : '') + ' · ' + (L.dir === 'am' ? '🌅 ' + T('ఉదయం', 'Morning') : '🌇 ' + T('సాయంత్రం', 'Evening'))));
      const hr = el('div', 'mb-hr'); hr.append(el('div', 'mb-spd', L.on && !L.done ? (L.spd || 0) + '<small>km/h</small>' : '—'), el('div', 'mb-clk', hm24(Date.now()))); hr.firstChild.innerHTML = L.on && !L.done ? (L.spd || 0) + '<small> km/h</small>' : '<small>—</small>'; head.append(hl, hr);
      lay.style.width = X(n - 1) + x0 + 'px'; track.style.left = X(0) + 'px'; track.style.width = X(n - 1) - X(0) + 'px';
      const posOf = (f) => (L.cur < 0 ? X(0) - 30 + 30 * f : L.cur >= n - 1 ? X(n - 1) : X(L.cur) + W * f), pos = posOf(L.frac || 0); done.style.width = Math.max(0, pos - X(0)) + 'px';
      // 🛤️ v522 glide: between two GPS updates the bus keeps moving at its speed (never past the next stop, at most 25 s ahead) — like the metro screen
      glide.L = L; glide.posOf = posOf; glide.x0 = X(0); glide.t0 = Date.now(); glide.f0 = L.frac || 0;
      lay.querySelectorAll('.mb-n').forEach((x) => x.remove());
      N.forEach((x, i) => { const past = L.on && i <= L.cur, nx = L.on && !L.done && i === L.cur + 1, d = el('div', 'mb-n' + (past ? ' past' : '') + (nx ? ' next' : '') + (i === my ? ' my' : '') + (x.kind === 'school' ? ' sch' : '') + (L.stopAt && L.stopAt.i === i ? ' here' : '')); d.style.left = X(i) + 'px';
        const tm = el('div', 'mb-tm'); tm.textContent = past && x.at ? '✓ ' + hm24(x.at) : L.on && x.eta ? hm24(x.eta) : x.usual != null ? '~' + mins(x.usual) : ''; if (!L.on && x.usual != null) tm.title = T('సాధారణంగా', 'Usually');
        const dot = el('div', 'mb-dot', x.kind === 'school' ? '🏫' : i === my ? '🏠' : ''), nm = el('div', 'mb-nm', x.name); if (!x.pin) nm.title = T('ఈ స్టాప్ ప్రదేశం (📍) ఇంకా సేవ్ కాలేదు', 'This stop has no 📍 place yet');
        d.append(tm, dot, nm); if (x.kids && opts.kids) d.append(el('div', 'mb-kd', '🧒' + x.kids)); if (i === my) d.append(el('div', 'mb-me', T('మీ స్టాప్', 'Your stop'))); lay.append(d); });
      busE.hidden = !L.on; busE.classList.toggle('stale', !!L.stale); busE.classList.toggle('at', !!L.stopAt); busE.style.left = pos + 'px'; busE.querySelector('.mb-at')?.remove(); if (L.stopAt) busE.append(el('div', 'mb-at', '🚏 ' + T('స్టాప్‌లో', 'At stop')));
      if (L.on && Date.now() - touched > 20000) { strip.dataset.auto = 1; strip.scrollTo({ left: Math.max(0, pos - strip.clientWidth * 0.35), behavior: put.n++ ? 'smooth' : 'auto' }); }
      // ticker line under the board
      const nI = L.cur + 1, nxt = N[nI], left = (e) => Math.max(0, Math.round((e - Date.now()) / 60000)), say = [];
      if (!L.on) say.push('⚪ ' + T('ఇప్పుడు ట్రిప్ లేదు', 'No trip now') + (N.some((x) => x.usual != null) ? ' · ' + T('~ అంటే సాధారణ సమయం', '~ = usual time') : ''));
      else if (L.done) say.push('✅ ' + (L.dir === 'am' ? T('బస్ స్కూల్‌కి చేరింది ', 'Bus reached school at ') : T('ట్రిప్ పూర్తయింది ', 'Trip finished at ')) + hm24(L.done));
      else { if (L.stale) say.push('⚠️ ' + T('సిగ్నల్ లేదు — చివరి లొకేషన్ ', 'No signal — last location ') + hm24(L.at));
        if (L.stopAt && N[L.stopAt.i]) say.push('🚏 ' + T('బస్ ', 'Bus is at ') + N[L.stopAt.i].name + T(' స్టాప్‌లో ఆగింది', ' stop') + (Date.now() - L.stopAt.since > 60000 ? ' · ' + Math.round((Date.now() - L.stopAt.since) / 60000) + T(' ని', ' min') : ''));
        else if (L.left && N[L.left.i]) say.push('🚌 ' + N[L.left.i].name + T(' నుండి బయలుదేరింది ', ' — left at ') + hm24(L.left.at));
        if (L.off && opts.kids) say.push('↪️ ' + T('బస్ ఎప్పటి దారిలో లేదు', 'Bus is off its usual road'));
        if (nxt) say.push('➡️ ' + T('తర్వాతి స్టాప్: ', 'Next stop: ') + nxt.name + (nxt.eta ? ' · ' + (left(nxt.eta) <= 1 ? T('ఇప్పుడే వస్తోంది', 'arriving now') : left(nxt.eta) + T(' నిమిషాల్లో', ' min')) : ''));
        if (my >= 0) { const m = N[my]; say.push(my <= L.cur ? '✅ ' + T('బస్ మీ స్టాప్ దాటింది ', 'Bus passed your stop at ') + hm24(m.at) : '🏠 ' + T('మీ స్టాప్ ', 'Your stop ') + m.name + (m.eta ? ' · ' + (left(m.eta) <= 1 ? T('ఇప్పుడే వస్తోంది — సిద్ధంగా ఉండండి', 'arriving now — be ready') : '~' + left(m.eta) + T(' నిమిషాలు', ' min')) + ' (' + hm24(m.eta) + ')' : '') + (my - L.cur === 1 ? ' · ' + T('తర్వాతి స్టాప్ మీదే', 'next stop is yours') : ' · ' + (my - L.cur) + T(' స్టాప్‌లు దూరం', ' stops away'))); }
        if (L.late != null) say.push(L.late > 2 ? '🟠 ' + L.late + T(' నిమిషాలు ఆలస్యం', ' min late') : L.late < -2 ? '🔵 ' + -L.late + T(' నిమిషాలు ముందు', ' min early') : '🟢 ' + T('సమయానికి', 'On time')); }
      tick.textContent = say.join('   ·   '); tick.classList.toggle('run', tick.textContent.length > 46); tick.style.animationDuration = Math.max(10, tick.textContent.length / 5) + 's';
      root.classList.toggle('mb-near', my > L.cur && L.on && !L.done && my - L.cur <= 1);
    }; put.n = 0;
    const glide = {}; const gIv = setInterval(() => { if (!root.isConnected && put.n > 1) return clearInterval(gIv); const L = glide.L; if (!L || !L.on || L.done || L.stale || L.stopAt || L.cur < 0 || !(L.spd > 3) || !L.seg) return;
      const ahead = Math.min(25, (Date.now() - Math.max(glide.t0, L.at || 0)) / 1000), f = Math.min(0.97, glide.f0 + ((L.spd / 3.6) * ahead) / L.seg); if (f <= glide.f0) return;
      const x = glide.posOf(f); busE.style.left = x + 'px'; done.style.width = Math.max(0, x - glide.x0) + 'px'; }, 1000);
    return { el: root, put };
  };
  // ---- 🚌 buses ----
  async function tBus(box, s) {
    const c = card(); c.append(el('h3', null, '🚌 ' + T('బస్సులు & స్టాప్‌లు', 'Buses & stops'))); box.append(c);
    const B = JSON.parse(JSON.stringify(s.buses || [])); const list = el('div'); c.append(list);
    const draw = () => { list.innerHTML = ''; B.forEach((b, i) => { const bc = card(); const n = inp(T('బస్ పేరు (ఉదా: Bus 1)', 'Bus name (e.g. Bus 1)'), b.name), no = inp(T('నంబర్ ప్లేట్', 'Number plate'), b.number); n.oninput = () => (b.name = n.value); no.oninput = () => (b.number = no.value);
      bc.append(el('div', 'sc-row'), lab(T('స్టాప్‌లు (వరుసగా)', 'Stops (in order)'))); bc.firstChild.append(n, no, btn('sc-b l', '🗑️', () => { B.splice(i, 1); draw(); }));
      b.stops.forEach((st, j) => { const r = el('div', 'sc-row'); r.style.marginTop = '6px'; const sn = inp(T('స్టాప్ పేరు', 'Stop name'), st.name); sn.oninput = () => (st.name = sn.value); const pin = btn('sc-b ' + (st.lat != null ? 'g' : 'l'), st.lat != null ? '📍✓' : '📍', async () => { const p = await secPos(); if (!p.lat) return toast(T('లొకేషన్ ఆన్ చేయండి', 'Switch on location')); st.lat = p.lat; st.lng = p.lng; pin.className = 'sc-b g'; pin.textContent = '📍✓'; toast(T('ఈ స్టాప్ ప్రదేశం సేవ్ — బస్ ఇక్కడికి 1 km దూరంలో ఉన్నప్పుడు పేరెంట్స్‌కి అలర్ట్', 'Stop place saved — parents get an alert when the bus is 1 km away')); }); pin.style.flex = '0 0 56px'; const del = btn('sc-b l', '✖', () => { b.stops.splice(j, 1); draw(); }); del.style.flex = '0 0 44px'; r.append(sn, pin, del); bc.append(r); });
      bc.append(btn('sc-var', '➕ ' + T('స్టాప్', 'Stop'), () => { b.stops.push({ name: '', lat: null, lng: null }); draw(); })); list.append(bc); }); };
    draw(); c.append(btn('sc-var', '➕ ' + T('బస్ చేర్చు', 'Add bus'), () => { B.push({ name: 'Bus ' + (B.length + 1), number: '', stops: [] }); draw(); }),
      btn('sc-b g w', '💾 ' + T('సేవ్', 'Save'), async () => { try { const o = await api('/api/sch/' + s.id, { method: 'PUT', body: JSON.stringify({ buses: B.map((b) => ({ ...b, stops: b.stops.filter((x) => x.name.trim()) })) }) }); Object.assign(S.desk.s, o); toast('✅'); } catch (e) { toast(e.message); } }),
      el('p', 'sc-note', T('📍 స్టాప్ దగ్గర నిలబడి 📍 నొక్కితే ఆ ప్రదేశం సేవ్ అవుతుంది (లేదా డ్రైవర్ మొదటి ట్రిప్‌లో). విద్యార్థుల లిస్ట్‌లో "బస్", "స్టాప్" కాలమ్‌లు ఈ పేర్లతో సరిపోవాలి. డ్రైవర్‌ని 👥 లిస్టులు → స్టాఫ్‌లో చేర్చండి.', 'Stand at the stop and tap 📍 to save its place. The "Bus" and "Stop" columns of the students list must match these names. Add the driver in 👥 Lists → Staff.')));
    if (B.length) box.append(btn('sc-b w', '🗺️ ' + T('లైవ్ మ్యాప్', 'Live map'), () => S.busMap(s)));
  }
  S.busMap = async (s) => {
    const { body } = page('schBusMap', '🚌 ' + T('బస్సులు · లైవ్', 'Buses · live'), s.name); const mp = el('div', 'sc-map'); mp.style.height = '45vh'; const info = el('div'); body.append(mp, info);
    let noMap = false; try { await loadLeaflet(); } catch { noMap = true; mp.remove(); }
    const map = noMap ? null : L.map(mp).setView([s.lat || 13.21, s.lng || 79.1], 13); if (map) L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    if (map && s.lat != null) L.marker([s.lat, s.lng]).addTo(map).bindTooltip('🏫 ' + s.name);
    const mk = {}; const put = (b) => { if (!map || !b || !b.last) return; const ic = L.divIcon({ className: '', html: '<div style="background:' + ((b.alerts || []).length ? '#E04F3A' : '#F5B700') + ';border-radius:10px;padding:2px 7px;font-weight:700;font-size:12px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3)">🚌 ' + b.name + ' · ' + (b.last.spd || 0) + '</div>' }); if (mk[b.id]) mk[b.id].setLatLng([b.last.lat, b.last.lng]).setIcon(ic); else mk[b.id] = L.marker([b.last.lat, b.last.lng], { icon: ic }).addTo(map); };
    const boards = {}; if (mp.isConnected) body.insertBefore(info, mp);
    const load = async () => { const d = await api('/api/sch/' + s.id + '/live').catch(() => null); if (!d) return; info.innerHTML = ''; const pts = []; for (const b of d.buses) { put(b); (boards[b.id] = boards[b.id] || S.board({ kids: true })).put(b); info.append(boards[b.id].el); if (b.last) pts.push([b.last.lat, b.last.lng]); const r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', '🚌'), el('div', 't')); r.lastChild.append(el('b', null, b.name + ' · ' + (b.driver || '')), el('small', null, b.on ? (b.last ? (b.last.spd || 0) + ' km/h · ' + (b.next ? T('తర్వాత ', 'next ') + b.next + ' · ' : '') + b.kids + T(' పిల్లలు', ' kids') + ' · ' + hm(b.last.t) : T('లొకేషన్ కోసం ఎదురుచూస్తున్నాం', 'Waiting for location')) : T('ట్రిప్ లేదు', 'No trip'))); info.append(r); } if (map && pts.length && !load.fit) { load.fit = 1; map.fitBounds(pts.concat(s.lat != null ? [[s.lat, s.lng]] : []), { padding: [30, 30], maxZoom: 15 }); } };
    load(); S.busDraw = (b) => { put(b); if (b && boards[b.id] && b.line) boards[b.id].put(b); }; const iv = setInterval(() => { if (!document.body.contains(mp)) return clearInterval(iv); load(); }, 15000);
  };
  S.busView = async (sid, bid, myStop) => { // parent: one bus — 🚇 metro board on top, map below
    const { body } = page('schBusOne', '🚌 ' + T('స్కూల్ బస్', 'School bus')); const bd = S.board({ myStop }), mp = el('div', 'sc-map'), info = el('div', 'sc-card'); mp.style.height = '40vh'; body.append(bd.el, info, mp);
    let map, mk, noMap = false; try { await loadLeaflet(); } catch { noMap = true; mp.remove(); } // the board works even when the map cannot load (weak signal)
    const load = async () => { let b; try { b = await api('/api/sch/bus/' + sid + '/' + bid); } catch (e) { info.textContent = e.message; return; } bd.put(b);
      if (noMap) { info.innerHTML = ''; info.append(el('h3', null, '🚌 ' + b.name + (b.number ? ' · ' + b.number : '')), el('div', 'sc-note', '👨‍✈️ ' + (b.driver || ''))); return; }
      if (!map) { map = L.map(mp).setView(b.last ? [b.last.lat, b.last.lng] : [b.school.lat || 13.21, b.school.lng || 79.1], 14); L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map); if (b.school.lat != null) L.marker([b.school.lat, b.school.lng]).addTo(map).bindTooltip('🏫'); for (const st of b.stops) if (st.lat != null) L.circleMarker([st.lat, st.lng], { radius: st.name === myStop ? 9 : 6, color: st.name === myStop ? '#E8742A' : '#D7263D', fillOpacity: 0.9 }).addTo(map).bindTooltip((st.name === myStop ? '🏠 ' : '') + st.name);
        const ln = b.stops.filter((x) => x.lat != null).map((x) => [x.lat, x.lng]); if (b.school.lat != null) ln.push([b.school.lat, b.school.lng]); if (b.road && b.road.length > 1) L.polyline(b.road, { color: '#2E8B3A', weight: 5, opacity: 0.75 }).addTo(map); else if (ln.length > 1) L.polyline(ln, { color: '#2E8B3A', weight: 4, opacity: 0.6, dashArray: '6 6' }).addTo(map); }
      if (b.last) { const ic = L.divIcon({ className: '', html: '<div style="background:#F5B700;border-radius:10px;padding:2px 7px;font-weight:700;white-space:nowrap">🚌 ' + b.name + '</div>' }); if (mk) mk.setLatLng([b.last.lat, b.last.lng]); else { mk = L.marker([b.last.lat, b.last.lng], { icon: ic }).addTo(map); map.setView([b.last.lat, b.last.lng], 15); } }
      info.innerHTML = ''; info.append(el('h3', null, '🚌 ' + b.name + (b.number ? ' · ' + b.number : '')), el('div', null, b.on ? (b.last ? '🟢 ' + T('దారిలో · ', 'On the way · ') + (b.next ? T('తర్వాతి స్టాప్ ', 'next stop ') + b.next + ' · ' : '') + hm(b.last.t) : '🟢 ' + T('ట్రిప్ మొదలైంది', 'Trip started')) : '⚪ ' + T('ఇప్పుడు ట్రిప్ లేదు', 'No trip now')), el('div', 'sc-note', '👨‍✈️ ' + (b.driver || ''))); };
    load(); S.busDraw = (b) => { if (b && b.id === bid) load(); }; const tk = setInterval(() => { if (!document.body.contains(bd.el)) return clearInterval(tk); const h = bd.el.querySelector('.mb-clk'); if (h) h.textContent = new Date().getHours() + ':' + String(new Date().getMinutes()).padStart(2, '0'); }, 20000); const iv = setInterval(() => { if (!document.body.contains(mp)) return clearInterval(iv); load(); }, 15000);
  };
  // ---- 📈 reports ----
  async function tRep(box, s) {
    if (F(s, 'fees') || F(s, 'feeplan')) { // v550: the whole school's dues at a glance, class by class
      const dc = card(); dc.append(el('h3', null, '⏳ ' + T('మొత్తం ఫీజు బాకీ — స్కూల్ అందరు విద్యార్థులు', 'Total fee due — all students'))); box.append(dc);
      api('/api/sch/' + s.id + '/students').then((d) => { const L = (d.students || []).filter((x) => !x.left), tot = L.reduce((a, x) => a + (x.due || 0), 0), n = L.filter((x) => (x.due || 0) > 0).length;
        const k = el('div', 'sc-kpi'); k.style.gridTemplateColumns = 'repeat(2,1fr)'; k.innerHTML = `<div style="background:#FDE0DC"><b>${rs(tot)}</b>⏳ ${T('మొత్తం బాకీ', 'Total due')}</div><div style="background:#FFF0C8"><b>${n} / ${L.length}</b>🧒 ${T('బాకీ ఉన్న విద్యార్థులు', 'Students with dues')}</div>`; dc.append(k);
        const by = {}; for (const x of L) { const o = by[x.cls] || (by[x.cls] = { due: 0, n: 0, all: 0 }); o.all++; if ((x.due || 0) > 0) { o.due += x.due; o.n++; } }
        const t = el('table', 'sc-tbl'); t.innerHTML = '<tr><th>' + T('తరగతి', 'Class') + '</th><th>' + T('బాకీ ఉన్నవారు', 'With dues') + '</th><th>' + T('బాకీ', 'Due') + '</th></tr>';
        for (const [cl, o] of Object.entries(by).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }))) { const tr = el('tr'); tr.append(el('td', null, cl), el('td', null, o.n + ' / ' + o.all), el('td', null, rs(o.due))); t.append(tr); }
        const w = el('div'); w.style.overflowX = 'auto'; w.style.marginTop = '10px'; w.append(t); dc.append(w);
        if (!L.length) dc.append(el('div', 'sc-note', T('ముందు 3 👥 లిస్టులు లో విద్యార్థులను చేర్చండి.', 'First add students in 3 👥 Lists.')));
        else dc.append(el('div', 'sc-note', T('పేర్లతో పూర్తి లిస్ట్ (Excel / PDF): కింద "⏳ ఫీజు బాకీల లిస్ట్".', 'Full list with names (Excel / PDF): "⏳ Fee dues list" below.')));
      }).catch((e) => dc.append(el('div', 'sc-note', e.message)));
    }
    if (F(s, 'adv')) { const c = card(); c.append(el('h3', null, '📊 ' + T('అన్ని రిపోర్ట్స్ — Excel · PDF · WhatsApp', 'All reports — Excel · PDF · WhatsApp'))); for (const [k, l] of REP2) c.append(btn('sc-b l w', l, () => S.report2(s, k))); c.querySelectorAll('.sc-b').forEach((b) => { b.style.textAlign = 'left'; b.style.marginTop = '6px'; }); box.append(c); }
    if (!F(s, 'reports')) return;
    const mon = inp('', day().slice(0, 7), 'month'); box.append(lab(T('నెల', 'Month')), mon); const sum = card(); box.append(sum);
    const drawSum = async () => { sum.innerHTML = ''; try { const d = await api('/api/sch/' + s.id + '/report?type=summary&mon=' + mon.value); const k = el('div', 'sc-kpi'); k.style.gridTemplateColumns = 'repeat(2,1fr)';
      k.innerHTML = `<div style="background:#DDF3E6"><b>${d.attPct == null ? '–' : d.attPct + '%'}</b>📋 ${T('హాజరు', 'Attendance')}</div><div style="background:#E1EAFB"><b>${d.joined}/${d.students}</b>📲 ${T('పేరెంట్స్ Maata లో', 'Parents on Maata')}</div><div style="background:#DDF3E6"><b>${rs(d.collected)}</b>💰 ${T('వసూలు', 'Collected')} (${d.receipts})</div><div style="background:#FFF0C8"><b>${rs(d.due)}</b>⏳ ${T('బాకీ', 'Due')} (${d.dueN})</div><div style="background:#E6ECF8"><b>${d.msgs}</b>📢 ${T('మెసేజ్‌లు', 'Messages')}</div><div style="background:#E6ECF8"><b>${d.sentTo ? Math.round(d.heard / d.sentTo * 100) : 0}%</b>🎧 ${T('విన్నారు', 'Heard')}</div>`; sum.append(el('h3', null, '📊 ' + T('నెల సారాంశం', 'Month summary')), k); } catch (e) { sum.textContent = e.message; } };
    mon.onchange = drawSum; drawSum();
    const R = [['dues', '⏳ ' + T('ఫీజు బాకీల లిస్ట్', 'Fee dues list')], ['collect', '💳 ' + T('వసూలు / రసీదుల రిజిస్టర్', 'Collections / receipts register')], ['att', '🧒 ' + T('విద్యార్థుల నెలవారీ హాజరు (75% హెచ్చరిక)', 'Students monthly attendance (75% warning)')], ['tatt', '👩‍🏫 ' + T('టీచర్ల హాజరు, లేట్‌లు', 'Teachers attendance, late')], ['reach', '📵 ' + T('Maata లో చేరని పేరెంట్స్', 'Parents not on Maata')]];
    const out = el('div'); for (const [k, l] of R) { const r = el('div', 'sc-row'); r.style.marginTop = '6px'; r.append(btn('sc-b l', l, async () => { try { const d = await api('/api/sch/' + s.id + '/report?type=' + k + '&mon=' + mon.value); out.innerHTML = ''; const t = el('table', 'sc-tbl'); t.innerHTML = '<tr>' + d.head.map((h) => '<th>' + h + '</th>').join('') + '</tr>'; for (const row of d.rows.slice(0, 300)) { const tr = el('tr'); for (const v of row) tr.append(el('td', null, String(v ?? ''))); if (k === 'att' && row[8] !== '' && row[8] < 75) tr.style.background = '#FDE0DC'; t.append(tr); } const w = el('div'); w.style.overflowX = 'auto'; w.append(t); out.append(el('h3', null, l + ' · ' + d.rows.length), w); out.scrollIntoView({ behavior: 'smooth' }); } catch (e) { toast(e.message); } }), btn('sc-b', '⬇️ Excel', () => authDownload('/api/sch/' + s.id + '/report?type=' + k + '&mon=' + mon.value + '&csv=1', k + '-' + mon.value + '.csv'))); r.lastChild.style.flex = '0 0 96px'; box.append(r); }
    box.append(out);
  }
  // ---- 💎 v519 Maata plan: which options this school has, till when, renew / add options, pay Maata by UPI ----
  const dmy = (t) => (t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '');
  const BST = { paid: ['sc-ok', '✅', 'యాక్టివ్', 'Active'], trial: ['sc-ok', '🎁', 'ఉచితం', 'Free'], grace: ['sc-w', '⚠️', 'గడువు దాటింది', 'Ended — extra days'], off: ['sc-bad', '⛔', 'ఆగిపోయింది', 'Stopped'], comp: ['sc-ok', '💝', 'Maata బహుమతి', 'Gift from Maata'], free: ['sc-ok', '🆓', 'ఉచిత ఆప్షన్', 'Free option'], on: ['sc-ok', '✅', 'ఆన్', 'On'] };
  const howTxt = (q) => (q.months ? ({ 1: T('1 నెల', '1 month'), 3: T('3 నెలలు', '3 months'), 6: T('6 నెలలు (5% తగ్గింపు)', '6 months (5% off)'), 12: T('1 సంవత్సరం (2 నెలలు ఉచితం)', '1 year (2 months free)') })[q.months] : q.days + T(' రోజులు', ' days')) + (/ pack$/.test(q.how || '') ? ' · ' + q.how.split(' · ').pop().replace(' pack', T(' ప్యాక్', ' pack')) : '');
  async function planCard(box, s, focus) {
    const c = card(); c.id = 'scPlan'; c.style.border = '2px solid #1F8A70'; box.prepend(c);
    let d; try { d = await api('/api/sch/' + s.id + '/bill'); S.billC = { sid: s.id, at: Date.now(), d }; } catch (e) { c.remove(); return; }
    c.append(el('h3', null, '💎 ' + T('Maata ప్లాన్', 'Maata plan')));
    const mine = d.opts.filter((o) => o.tick), store = d.opts.filter((o) => !o.tick);
    if (!d.on) { c.append(el('div', 'sc-note', '🎉 ' + T('మీ స్కూల్‌కి ఆన్ చేసిన ఆప్షన్లు అన్నీ ఇప్పుడు ఉచితం.', 'All the options on for your school are free right now.'))); for (const o of mine) { const r = el('div', 'sc-li'); r.append(el('span', 'sc-ic', o.icon), el('div', 't', T(o.te, o.en)), el('span', 'sc-tag sc-ok', '✅')); c.append(r); } return; }
    if (d.freeEnd > d.now) c.append(el('div', 'sc-note', '🎁 ' + T('ఉచిత కాలం ', 'Free period till ') + dmy(d.freeEnd) + T(' వరకు. తర్వాత ఆప్షన్ వారీగా కట్టండి — కావాల్సినవి మాత్రమే.', '. After that you pay per option — only for what you use.')));
    if (d.disc) c.append(el('div', 'sc-note', '🏷️ ' + T('మీ స్కూల్‌కి ', 'Your school gets ') + d.disc + '% ' + T('తగ్గింపు', 'off')));
    const pick = new Set(), rows = [];
    const line = (o, add) => { const r = el('div', 'sc-li'), b = BST[o.st] || BST.on, cb = el('input'); cb.type = 'checkbox'; cb.style.cssText = 'width:22px;height:22px;flex:none';
      const t = el('div', 't'); t.append(el('b', null, T(o.te, o.en)), el('small', null, (o.price ? rs(o.price) + T(' / నెల', ' / month') : T('ఉచితం', 'Free')) + (add ? '' : o.until && o.st !== 'off' ? ' · ' + T('గడువు ', 'till ') + dmy(o.st === 'grace' ? o.graceUntil : o.until) : '')));
      r.append(cb, el('span', 'sc-ic', o.icon), t, add ? btn('sc-var', '🙋 ' + T('అడగండి', 'Ask'), async () => { try { await api('/api/sch/' + s.id + '/bill/ask', { method: 'POST', body: JSON.stringify({ k: o.k }) }); toast('✅ ' + T('Maata టీమ్‌కి చెప్పాం — త్వరలో కాల్ చేస్తారు', 'Maata team told — they will call you soon')); } catch (e) { toast(e.message); } }) : el('span', 'sc-tag ' + b[0], b[1] + ' ' + T(b[2], b[3])));
      if (!o.price || o.st === 'comp' || o.st === 'free') cb.disabled = true; else if (focus ? focus === o.k : !add && (o.st === 'grace' || o.st === 'off' || (o.until && o.until - d.now < 15 * 864e5))) { cb.checked = true; pick.add(o.k); }
      cb.onchange = () => { cb.checked ? pick.add(o.k) : pick.delete(o.k); quote(); }; rows.push([o.k, cb]); return r; };
    for (const o of mine) c.append(line(o));
    if (store.length) { c.append(lab('➕ ' + T('ఇంకా ఆప్షన్లు కావాలా?', 'Want more options?'))); for (const o of store) c.append(line(o, true)); }
    const packs = d.packs.filter((p) => p.m || p.y);
    if (packs.length) { c.append(lab('📦 ' + T('ప్యాక్‌లు', 'Packs'))); const w = el('div', 'sc-chips'); for (const p of packs) w.append(btn('sc-chip', p.name + ' · ' + rs(p.m) + T('/నెల', '/mo'), () => { pick.clear(); for (const [k, cb] of rows) { cb.checked = p.feats.includes(k) && !cb.disabled; if (cb.checked) pick.add(k); } quote(); })); c.append(w); }
    let months = 12; const anyEnd = mine.some((o) => o.paidTill > d.now + 5 * 864e5);
    c.append(lab('🗓️ ' + T('ఎన్ని నెలలు?', 'How long?')), chips([[1, '1 ' + T('నెల', 'month')], [3, '3 ' + T('నెలలు', 'months')], [6, '6 · 5% ' + T('తగ్గింపు', 'off')], [12, '1 ' + T('సంవత్సరం · 2 నెలలు ఉచితం', 'year · 2 months free')], ...(anyEnd ? [[0, '🔗 ' + T('నా ప్లాన్ ముగిసే రోజు వరకు', 'Till my plan ends')]] : [])], months, (k) => { months = k; quote(); }));
    const sum = el('div', 'sc-card'); sum.style.cssText = 'background:#E8F5F2;margin:10px 0 6px;text-align:center'; const go = btn('sc-b g w', '', () => pay()); go.disabled = true; c.append(sum, go);
    let Q = null; const quote = async () => { Q = null; go.disabled = true; if (!pick.size) { sum.textContent = T('పైన ఆప్షన్లు టిక్ చేయండి', 'Tick the options above'); go.textContent = '📲 ' + T('UPI తో కట్టండి', 'Pay by UPI'); return; }
      try { Q = await api('/api/sch/' + s.id + '/bill/quote', { method: 'POST', body: JSON.stringify({ feats: [...pick], months }) }); sum.innerHTML = ''; sum.append(el('b', null, rs(Q.amount)), el('div', 'sc-note', Q.feats.length + T(' ఆప్షన్లు · ', ' options · ') + howTxt(Q))); sum.firstChild.style.fontSize = '26px'; go.textContent = '📲 ' + rs(Q.amount) + ' ' + T('UPI తో కట్టండి', 'pay by UPI'); go.disabled = !d.upi; if (!d.upi) sum.append(el('div', 'sc-note', T('పేమెంట్ ఇంకా సెట్ కాలేదు — Maata కి కాల్ చేయండి: +91 95737 99056', 'Payments are not set up yet — call Maata: +91 95737 99056'))); }
      catch (e) { sum.textContent = e.message; } };
    quote();
    const pay = async () => { if (!Q) return; let u; try { u = await api('/api/sch/' + s.id + '/bill/upi', { method: 'POST', body: JSON.stringify({ feats: Q.feats, months: Q.months }) }); } catch (e) { return toast(e.message); }
      const { pg, body } = page('schBillPay', '💎 ' + rs(u.amount), s.name); const k = card(); k.style.textAlign = 'center'; k.append(qrBox(u.svg, 220), el('div', 'sc-note', u.payee + ' · UPI: ' + u.upi), el('div', 'sc-note', howTxt(u)));
      const a = el('a', 'sc-b g w', '📲 ' + T('UPI యాప్ తెరవండి', 'Open UPI app')); a.href = u.link; a.style.cssText = 'display:block;text-decoration:none;text-align:center;margin:6px 0'; k.append(a);
      const utr = inp(T('UTR / UPI రెఫరెన్స్ నంబర్ (12 అంకెలు)', 'UTR / UPI reference number (12 digits)')); k.append(lab(utr.placeholder), utr, el('p', 'sc-note', T('UPI యాప్‌లో పేమెంట్ వివరాల్లో UTR / Transaction ID ఉంటుంది. Maata చెక్ చేయగానే ఆప్షన్లు ఆటోమేటిక్‌గా ఆన్ అవుతాయి, రసీదు వస్తుంది.', 'The UTR / Transaction ID is in the payment details of your UPI app. As soon as Maata checks it, the options switch on by themselves and you get a receipt.')));
      const send = btn('sc-b w', '✅ ' + T('నేను కట్టాను — పంపు', 'I paid — send'), async () => { send.disabled = true; try { await api('/api/sch/' + s.id + '/bill/pay', { method: 'POST', body: JSON.stringify({ feats: u.feats, months: u.months, utr: utr.value }) }); pg.remove(); toast('✅ ' + T('పంపాం. Maata చెక్ చేయగానే ఆప్షన్లు ఆన్ అవుతాయి.', 'Sent. The options switch on as soon as Maata checks.')); c.remove(); planCard(box, s); } catch (e) { toast(e.message); send.disabled = false; } });
      k.append(send); body.append(k); };
    if (d.reqs.length) { const h = el('details'); h.append(el('summary', 'sc-lb', '🧾 ' + T('పేమెంట్లు & రసీదులు', 'Payments & receipts'))); c.append(h);
      for (const q of d.reqs) { const r = el('div', 'sc-li'), t = el('div', 't'); t.append(el('b', null, rs(q.amount) + ' · ' + q.feats.length + T(' ఆప్షన్లు', ' options')), el('small', null, when(q.at) + ' · ' + howTxt(q) + ' · UTR ' + q.utr + (q.why ? ' · ' + q.why : '')));
        r.append(el('span', 'sc-ic', q.status === 'approved' ? '✅' : q.status === 'pending' ? '⏳' : '✖'), t, q.status === 'approved' ? btn('sc-var', '📄 PDF', async () => { if (typeof pdfFromPages !== 'function') return window.print(); const F = Object.fromEntries(d.opts.map((o) => [o.k, o]));
          const rows2 = q.feats.map((k) => [((F[k] || {}).icon || '') + ' ' + ((F[k] || {}).en || k), q.days + ' days']); rows2.push(['Total paid (UPI ' + q.utr + ')', '₹' + q.amount.toLocaleString('en-IN')]);
          await saveFile(await pdfFromPages(tablePages('Maata School — receipt ' + q.no, s.name + ' · ' + s.code + ' · ' + dmy(q.at) + ' · MAATA TECHNOLOGIES', ['Option', 'Period'], rows2)), (q.no || 'maata-receipt') + '.pdf', 'application/pdf'); }) : el('span', 'sc-tag ' + (q.status === 'pending' ? 'sc-w' : 'sc-bad'), q.status === 'pending' ? T('చెక్ చేస్తున్నాం', 'Checking') : T('దొరకలేదు', 'Not found')));
        h.append(r); } }
    if (focus) setTimeout(() => c.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }
  async function planBanner(box, s) { // on 📊 Today: tell the principal before an option stops
    const C = S.billC; let d = C && C.sid === s.id && Date.now() - C.at < 5 * 60000 ? C.d : null;
    if (!d) { try { d = await api('/api/sch/' + s.id + '/bill'); S.billC = { sid: s.id, at: Date.now(), d }; } catch { return; } } if (!d.on || !box.isConnected) return;
    const bad = d.opts.filter((o) => o.tick && o.price && ['paid', 'trial', 'grace', 'off'].includes(o.st) && (o.st === 'grace' || o.st === 'off' || o.until - d.now < 7 * 864e5)); if (!bad.length) return;
    const off = bad.filter((o) => o.st === 'off'), c = card(); c.style.cssText = 'border:2px solid ' + (off.length ? '#D7263D' : '#E8A317') + ';background:' + (off.length ? '#FDE0DC' : '#FFF4DE');
    const first = bad.reduce((a, o) => (o.until < a.until ? o : a));
    c.append(el('b', null, (off.length ? '⛔ ' : '⚠️ ') + bad.slice(0, 3).map((o) => o.icon + ' ' + T(o.te, o.en)).join(', ') + (bad.length > 3 ? ' + ' + (bad.length - 3) + T(' ఇంకా', ' more') : '')), el('div', 'sc-note', off.length ? T('ఆగిపోయాయి — మీ డేటా భద్రంగా ఉంది. కట్టగానే మళ్ళీ ఆన్ అవుతాయి.', 'stopped — your data is safe. They come back as soon as you pay.') : first.st === 'grace' ? T('గడువు ముగిసింది — ', 'ended — ') + dmy(first.graceUntil) + T(' లోపు రెన్యూ చేయండి.', ' is the last day to renew.') : T('గడువు ', 'end on ') + dmy(first.until) + (first.st === 'trial' ? T(' (ఉచిత కాలం ముగుస్తుంది).', ' (free period ends).') : '.')),
      btn('sc-b g w', '💎 ' + T('రెన్యూ / కట్టండి', 'Renew / pay'), () => { const t = document.querySelector('#schDesk .sc-tabs-top .sc-chip[data-k="set"]'); if (t) t.click(); }));
    box.prepend(c);
  }
  // ---- ⚙️ settings ----
  async function tSet(box, s) {
    planCard(box, s);
    if (F(s, 'payroll') || F(s, 'book')) accSettings(box, s); if (F(s, 'year')) yearCard(box, s);
    const c = card(); const upi = inp('UPI ID', s.upi), ph = inp(T('ఆఫీస్ ఫోన్', 'Office phone'), s.phone, 'tel'), st = inp('', s.start, 'time'), en = inp('', s.end, 'time'), rad = inp('', s.radius, 'number');
    c.append(el('h3', null, '⚙️ ' + T('స్కూల్ సెట్టింగ్స్', 'School settings')), lab('💳 ' + T('స్కూల్ UPI ID (ఫీజు నేరుగా స్కూల్ ఖాతాకి)', 'School UPI ID (fees go straight to the school account)')), upi, lab('📞 ' + T('ఆఫీస్ ఫోన్', 'Office phone')), ph, lab('🕘 ' + T('స్కూల్ మొదలు / ముగింపు (టీచర్ లేట్ లెక్కకి)', 'School starts / ends (for teacher late marks)')), el('div', 'sc-row'));
    c.lastChild.append(st, en); c.append(lab('📍 ' + T('హాజరు పరిధి (మీటర్లు)', 'Attendance area (metres)')), rad);
    const loc = el('div', 'sc-note', s.lat != null ? '📍 ' + T('స్కూల్ ప్రదేశం సేవ్ అయింది ✓', 'School place saved ✓') + ' (' + s.lat.toFixed(4) + ', ' + s.lng.toFixed(4) + ')' : '⚠️ ' + T('స్కూల్ ప్రదేశం ఇంకా లేదు — టీచర్ హాజరుకి అవసరం', 'School place not set — needed for teacher attendance'));
    c.append(loc, btn('sc-b l w', '📍 ' + T('నేను స్కూల్‌లో ఉన్నాను — ఈ ప్రదేశం సేవ్ చేయి', 'I am at the school — save this place'), async () => { const p = await secPos(); if (!p.lat) return toast(T('లొకేషన్ ఆన్ చేయండి', 'Switch on location')); try { const o = await api('/api/sch/' + s.id, { method: 'PUT', body: JSON.stringify({ lat: p.lat, lng: p.lng, acc: p.acc }) }); Object.assign(S.desk.s, o); loc.textContent = '📍 ' + T('సేవ్ ✓', 'Saved ✓') + ' (±' + Math.round(p.acc) + ' m)'; } catch (e) { toast(e.message); } }));
    c.append(btn('sc-b g w', '💾 ' + T('సేవ్', 'Save'), async () => { try { const o = await api('/api/sch/' + s.id, { method: 'PUT', body: JSON.stringify({ upi: upi.value.trim(), phone: ph.value, start: st.value, end: en.value, radius: Number(rad.value) }) }); Object.assign(S.desk.s, o); toast('✅'); } catch (e) { toast(e.message); } })); box.append(c);
    const q = card(); q.append(el('h3', null, '📄 ' + T('పేరెంట్స్ కోసం QR / కోడ్', 'QR / code for parents'))); box.append(q);
    try { const d = await api('/api/sch/' + s.id + '/qr'); const w = qrBox(d.svg, 220, true); q.append(w, el('div', null, T('కోడ్: ', 'Code: ') + d.code), el('p', 'sc-note', T('ఈ QR / కోడ్ స్కూల్ WhatsApp గ్రూప్‌లో, నోటీస్ బోర్డ్ మీద పెట్టండి. పేరెంట్స్ Maata ఇన్‌స్టాల్ చేసి, స్కూల్‌కి ఇచ్చిన నంబర్‌తో లాగిన్ అయితే చాలు.', 'Share this QR / code in the school WhatsApp group and on the notice board. Parents install Maata and log in with the number they gave the school.')), btn('sc-b w', '📤 ' + T('షేర్ (WhatsApp)', 'Share (WhatsApp)'), async (ev) => { const b0 = ev.currentTarget; b0.disabled = true; try { await qrShare(s, d); } finally { b0.disabled = false; } })); } catch {}
  }

  // ================= 👩‍🏫 TEACHER =================
  S.teacher = async (s) => {
    S.desk.s = s; const { body } = page('schTeach', '👩‍🏫 ' + s.name, (s.cls || []).join(', ')); setTimeout(() => mySlips(body), 0);
    const tc = card(); body.append(tc);
    const drawT = async () => { tc.innerHTML = ''; let d; try { d = await api('/api/sch/' + s.id + '/tatt/me'); } catch (e) { tc.textContent = e.message; return; }
      tc.append(el('h3', null, '🕘 ' + T('నా హాజరు', 'My attendance')));
      if (d.school.lat == null) { tc.append(el('div', 'sc-note', '⚠️ ' + T('ప్రిన్సిపాల్ ఇంకా స్కూల్ ప్రదేశం సెట్ చేయలేదు.', 'The principal has not set the school place yet.'))); return; }
      const t = d.today; const act = !t || !t.in ? 'in' : !t.out ? 'out' : '';
      if (act) { const big = btn('sc-big' + (act === 'out' ? ' out' : ''), ''); big.append(document.createTextNode(act === 'in' ? '👆 IN' : '👋 OUT'), el('small', null, act === 'in' ? T('హాజరు వేయండి', 'Mark attendance') : T('వెళ్తున్నాను', 'Leaving'))); tc.append(big);
        big.onclick = async () => { big.disabled = true; const p = await secPos(); if (!p.lat) { big.disabled = false; return toast('📍 ' + T('లొకేషన్ (GPS) ఆన్ చేసి మళ్ళీ నొక్కండి', 'Switch on location (GPS) and tap again')); }
          const send = async (early) => { try { await api('/api/sch/' + s.id + '/tatt', { method: 'POST', body: JSON.stringify({ act, lat: p.lat, lng: p.lng, acc: p.acc, early }) }); tell(act === 'in' ? 'హాజరు వేశాం.' : 'బయటికి వెళ్ళినట్టు నమోదు చేశాం.', act === 'in' ? 'Attendance marked.' : 'Out marked.'); drawT(); } catch (e) { if (e.data && e.data.early && confirm(e.message)) return send(true); toast(e.message); big.disabled = false; } };
          send(false); }; }
      const ln = (a, v) => { const r = el('div', 'sc-li'); r.append(el('div', 't', a), el('b', null, v)); tc.append(r); };
      if (t && t.in) ln('👆 IN', hm(t.in.t) + (t.late ? ' · 🟠 ' + T('లేట్', 'late') : ' · ✅ ' + T('సమయానికి', 'on time')) + ' · ' + t.in.d + ' m');
      if (t && t.out) ln('👋 OUT', hm(t.out.t));
      ln('🗓️ ' + T('ఈ నెల', 'This month'), '✅ ' + d.month.days + ' · 🟠 ' + d.month.late + ' · 🔵 ' + d.month.leave);
      tc.append(el('p', 'sc-note', '📍 ' + T('స్కూల్ ' + d.school.radius + ' m లోపల ఉంటేనే పనిచేస్తుంది · స్కూల్ టైమ్ ', 'Works only within ' + d.school.radius + ' m of the school · school time ') + d.school.start + '–' + d.school.end + ' · ' + T('లొకేషన్ IN / OUT నొక్కినప్పుడు మాత్రమే తీసుకుంటాం', 'location is taken only when you tap IN / OUT')), btn('sc-b l w', '🙏 ' + T('నాకు సెలవు కావాలి', 'I need leave'), () => leaveForm({ stu: 'me', sid: s.id, name: s.name })));
    };
    if (F(s, 'tatt')) drawT(); else tc.remove();
    if ((s.cls || []).length) { if (F(s, 'att')) { const ac = card(); ac.append(el('h3', null, '📋 ' + T('తరగతి హాజరు', 'Class attendance'))); for (const c of s.cls) ac.append(btn('sc-b w', '📋 ' + c, () => S.attClass(s, c))); body.append(ac); }
      if (F(s, 'msg')) { const mc = card(); mc.append(el('h3', null, '📢 ' + T('నా తరగతి పేరెంట్స్‌కి మెసేజ్', 'Message my class parents'))); compose(mc, s, 'teacher', { classes: s.cls }); body.append(mc); } }
    const inb = card(); inb.append(el('h3', null, '🔊 ' + T('స్కూల్ నుండి మెసేజ్‌లు', 'Messages from school'))); body.append(inb);
    api('/api/sch/inbox?sid=' + s.id).then((l) => { if (!l.length) inb.append(el('div', 'sc-note', '—')); for (const x of l.slice(0, 20)) inb.append(msgRow(x)); }).catch(() => {});
  };

  // ================= 🚌 DRIVER =================
  S.driver = async (s) => {
    const bus = (s.buses || []).find((b) => b.id === s.busId); const { body } = page('schDrive', '🚌 ' + (bus ? bus.name : T('బస్', 'Bus')), s.name);
    setTimeout(() => mySlips(body), 0);
    if (!bus) { body.append(el('p', 'sc-note', T('స్కూల్ మీకు ఇంకా బస్ కేటాయించలేదు.', 'The school has not given you a bus yet.'))); return; }
    if (F(s, 'book')) { const dz = el('div'); setTimeout(() => body.append(dz), 0); tBook(dz, s, 'driver', bus.id); }
    const c = card(); body.append(c); const A = window.MaataAndroid; let dir = new Date().getHours() < 12 ? 'am' : 'pm', web = null;
    const bd = S.board({ kids: true }); body.insertBefore(bd.el, c.nextSibling); const bload = () => api('/api/sch/bus/' + s.id + '/' + bus.id).then((b) => bd.put(b)).catch(() => {}); bload(); const biv = setInterval(() => { if (!document.body.contains(bd.el)) return clearInterval(biv); bload(); }, 20000);
    let wLast = null; const wGo = (p) => api('/api/sch/' + s.id + '/bus/' + bus.id + '/loc', { method: 'POST', body: JSON.stringify({ pts: [p] }) }).then((r) => { if (r.on === false) stop(true); }).catch(() => {});
    const sendWeb = (p) => { const far = wLast && Math.hypot((p.lat - wLast.lat) * 110540, (p.lng - wLast.lng) * 110540 * Math.cos((p.lat * Math.PI) / 180)) > 150; if (wLast && p.t - wLast.t < 12000 && !far) return; wLast = p; wGo(p); }; // v521: about every 15 s, like the Android service
    const stop = async (quiet) => { if (A && A.trackStop && S.tripNative) try { A.trackStop(); } catch {} S.tripNative = false; if (web != null) { navigator.geolocation.clearWatch(web); web = null; } if (!quiet) await api('/api/sch/' + s.id + '/bus/' + bus.id + '/trip', { method: 'POST', body: JSON.stringify({ act: 'end' }) }).catch(() => {}); store.del('maata_sch_trip'); draw(); setTimeout(bload, 500); };
    const draw = () => { c.innerHTML = ''; const on = !!store.get('maata_sch_trip');
      c.append(el('h3', null, on ? '🟢 ' + T('లొకేషన్ షేర్ అవుతోంది', 'Sharing location') : '⚪ ' + T('ట్రిప్ లేదు', 'No trip')), el('div', 'sc-note', on ? T('ఫోన్ లాక్ చేసినా పనిచేస్తుంది · ట్రిప్ ముగించగానే ఆగుతుంది', 'Works with the phone locked · stops when you end the trip') : T('బయలుదేరే ముందు "ట్రిప్ మొదలు" నొక్కండి', 'Tap “Start trip” before you leave')));
      if (!on) { const dc = el('div', 'sc-chips'); for (const [k, l] of [['am', '🌅 ' + T('ఉదయం (స్కూల్‌కి)', 'Morning (to school)')], ['pm', '🌇 ' + T('సాయంత్రం (ఇంటికి)', 'Evening (home)')]]) { const b = btn('sc-chip' + (k === dir ? ' on' : ''), l, () => { dir = k; dc.querySelectorAll('.sc-chip').forEach((x) => x.classList.toggle('on', x === b)); }); dc.append(b); } c.append(dc);
        c.append(btn('sc-b g w', '▶️ ' + T('ట్రిప్ మొదలు', 'Start trip'), async () => { try { const r = await api('/api/sch/' + s.id + '/bus/' + bus.id + '/trip', { method: 'POST', body: JSON.stringify({ act: 'start', dir }) }); store.set('maata_sch_trip', JSON.stringify({ sid: s.id, bid: bus.id }));
          if (A && A.trackStart) { try { if (A.trackBgStatus && JSON.parse(A.trackBgStatus()).bgLoc === false && A.trackAskBgLocation) A.trackAskBgLocation(); } catch {} S.tripNative = !!A.trackStart(JSON.stringify({ base: location.origin, token, teamId: r.teamId, team: '🚌 ' + bus.name + ' · ' + s.name, interval: 15, endAt: Date.now() + 4 * 3600e3 })); }
          if (!S.tripNative && navigator.geolocation) web = navigator.geolocation.watchPosition((p) => sendWeb({ t: Date.now(), lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, spd: p.coords.speed }), () => {}, { enableHighAccuracy: true, maximumAge: 5000 });
          tell('ట్రిప్ మొదలైంది. జాగ్రత్తగా నడపండి.', 'Trip started. Drive safely.'); draw(); setTimeout(bload, 500); } catch (e) { toast(e.message); } })); }
      else { c.append(el('div', 'sc-note', '📍 ' + (bus.stops || []).map((x) => x.name).join(' → '))); const r = el('div', 'sc-row'); r.append(btn('sc-b r', '🆘 SOS', async () => { if (!confirm(T('ప్రిన్సిపాల్‌కి అత్యవసర అలర్ట్ పంపాలా?', 'Send an emergency alert to the principal?'))) return; await api('/api/sch/' + s.id + '/bus/' + bus.id + '/trip', { method: 'POST', body: JSON.stringify({ act: 'sos' }) }).catch((e) => toast(e.message)); toast('🆘 ' + T('పంపాం', 'Sent')); }), btn('sc-b', '🏁 ' + T('ట్రిప్ ముగించు', 'End trip'), () => stop())); c.append(r); } };
    draw();
  };
})();
