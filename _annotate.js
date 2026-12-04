/* Alat bantu SEMENTARA untuk membuat screenshot beranotasi panduan PDF (dihapus setelah selesai). */
window.__annot = function (steps) {
  document.querySelectorAll('.__an').forEach(n => n.remove());
  const mobile = innerWidth <= 700;
  const vis = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? r : null; };
  const pick = (s) => typeof s === 'function' ? s() : (s ? document.querySelector(s) : null);
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', '__an');
  Object.assign(svg.style, { position: 'fixed', inset: '0', width: '100vw', height: '100vh', zIndex: 99999, pointerEvents: 'none' });
  svg.innerHTML = '<defs><marker id="__ah" markerWidth="10" markerHeight="10" refX="8" refY="5" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#dc2626"/></marker></defs>';
  document.body.append(svg);
  const drawn = []; const used = [];
  steps.forEach((s, i) => {
    if (!s.sel && !s.el && !s.mobileSel) return;
    let el = mobile && s.mobileSel ? pick(s.mobileSel) : null;
    if (!vis(el)) el = s.el ? s.el() : pick(s.sel);
    if (!vis(el) && s.mobileSel) el = pick(s.mobileSel);
    let r = vis(el);
    if (!r || r.bottom < 4 || r.top > innerHeight - 10) return;
    const x = Math.max(3, r.left - 4), y = Math.max(3, r.top - 4);
    const w = Math.min(innerWidth - 6, r.right + 4) - x, h = Math.min(innerHeight - 6, r.bottom + 4) - y;
    const add = (tag, at) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); svg.append(e); return e; };
    add('rect', { x, y, width: w, height: h, rx: 10, fill: 'none', stroke: '#dc2626', 'stroke-width': 3, 'stroke-dasharray': '7 4' });
    // posisi badge: di luar kiri-atas; geser bila bertumpuk
    let bx = x - 22, by = y - 22;
    if (bx < 16) bx = Math.min(innerWidth - 16, x + w + 22);
    if (by < 16) by = Math.min(innerHeight - 16, y + h + 22);
    if (bx > innerWidth - 16) bx = innerWidth - 16;
    while (used.some(p => Math.hypot(p[0] - bx, p[1] - by) < 30)) by += 30;
    used.push([bx, by]);
    const tx = Math.max(x, Math.min(bx, x + w)), ty = Math.max(y, Math.min(by, y + h));
    if (Math.hypot(tx - bx, ty - by) > 18) add('line', { x1: bx, y1: by, x2: tx + (bx < tx ? -2 : 2), y2: ty + (by < ty ? -2 : 2), stroke: '#dc2626', 'stroke-width': 2.5, 'marker-end': 'url(#__ah)' });
    add('circle', { cx: bx, cy: by, r: 14, fill: '#dc2626', stroke: '#fff', 'stroke-width': 2.5 });
    const t = add('text', { x: bx, y: by + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 800, fill: '#fff', 'font-family': 'Segoe UI, Arial' }); t.textContent = i + 1;
    drawn.push(i + 1);
  });
  return drawn;
};

