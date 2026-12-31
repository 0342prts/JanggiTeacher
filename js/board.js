/* 장기판: 그리기, 눌러서/끌어서 두기, 키보드, 표시(별·점·화살표) */
'use strict';
const NS = 'http://www.w3.org/2000/svg';
function sv(tag, at, parent) { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; }

class Board {
  constructor(host, opt) {
    this.opt = opt || {}; this.st = { fen: null, moves: [], marks: [], arrows: [], last: null, flip: false };
    this.sel = null; this.cur = null; this.host = host;
    this.svg = sv('svg', { viewBox: '0 0 560 620', class: 'board', tabindex: this.opt.still ? -1 : 0, role: this.opt.still ? 'img' : 'application', 'aria-label': '장기판. 방향키로 칸을 옮기고 엔터로 고릅니다.' }, host);
    this.gGrid = sv('g', {}, this.svg); this.gUnder = sv('g', {}, this.svg); this.gPieces = sv('g', {}, this.svg); this.gOver = sv('g', { 'pointer-events': 'none' }, this.svg);
    if (!this.opt.still) this.bind();
  }
  xy(sq) { const f = J.F(sq), r = J.R(sq), v = this.st.flip; return [40 + (v ? 8 - f : f) * 60, 40 + (v ? r - 1 : 10 - r) * 60]; }
  sqAt(ev) {
    const m = this.svg.getScreenCTM(); if (!m) return null; const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m.inverse());
    const c = Math.round((p.x - 40) / 60), r = Math.round((p.y - 40) / 60); if (c < 0 || c > 8 || r < 0 || r > 9) return null;
    return this.st.flip ? J.at(8 - c, r + 1) : J.at(c, 10 - r);
  }
  /* 바꿀 것만 넘긴다. anim: 이 수를 움직임으로 보여 줌 */
  set(s, anim) {
    const flipped = 'flip' in s && s.flip !== this.st.flip;
    Object.assign(this.st, s); if (!('keepSel' in s)) this.sel = null;
    if (!this.gGrid.childNodes.length || flipped) this.drawGrid();
    this.draw(anim);
  }
  drawGrid() {
    const g = this.gGrid; g.textContent = '';
    sv('rect', { x: 0, y: 0, width: 560, height: 620, rx: 10, class: 'wood' }, g);
    let d = ''; for (let r = 0; r < 10; r++) d += `M40 ${40 + r * 60}H520`; for (let c = 0; c < 9; c++) d += `M${40 + c * 60} 40V580`;
    for (const y of [40, 460]) d += `M220 ${y}L340 ${y + 120}M340 ${y}L220 ${y + 120}`;
    sv('path', { d, class: 'lines' }, g);
    if (App.set.coords && !this.opt.still) {
      for (let i = 0; i < 10; i++) { const t = sv('text', { x: 9, y: 45 + i * 60, class: 'coord' }, g); t.textContent = this.st.flip ? (10 - i) % 10 : (i + 1) % 10; }
      for (let c = 0; c < 9; c++) { const t = sv('text', { x: 40 + c * 60, y: 616, class: 'coord', 'text-anchor': 'middle' }, g); t.textContent = this.st.flip ? 9 - c : c + 1; }
    }
  }
  piece(p, sq, parent) {
    const [x, y] = this.xy(sq), cho = J.sideOf(p) === 'cho', t = p.toLowerCase(), style = App.set.pieces;
    const g = sv('g', { class: 'pc ' + (cho ? 'cho' : 'han'), transform: `translate(${x} ${y})` }, parent);
    const inner = sv('g', { class: 'in' }, g);
    if (style === 'hangul') {
      const R = t === 'k' ? 29 : 'ap'.includes(t) ? 21 : 25, c = R * 0.414; const pts = [[-c, -R], [c, -R], [R, -c], [R, c], [c, R], [-c, R], [-R, c], [-R, -c]].map((q) => q.join()).join(' ');
      sv('polygon', { points: pts, class: 'oct shadow', transform: 'translate(0 2.5)' }, inner); sv('polygon', { points: pts, class: 'oct' }, inner);
      const tx = sv('text', { y: R * 0.36, 'text-anchor': 'middle', class: 'han-txt', 'font-size': R * 1.08 }, inner); tx.textContent = t === 'k' ? '궁' : J.pieceName(p);
    } else {
      const s = t === 'k' ? 58 : 53; sv('image', { href: `pieces/${cho ? 'blue' : 'red'}_${J.KIND[t]}.svg`, x: -s / 2, y: -s / 2, width: s, height: s }, inner);
      if (style === 'both') { sv('circle', { cx: 18, cy: 17, r: 13, class: 'tag' }, inner); const tx = sv('text', { x: 18, y: 23, 'text-anchor': 'middle', class: 'tag-t' }, inner); tx.textContent = J.pieceName(p); }
    }
    return g;
  }
  draw(anim) {
    const st = this.st, g = typeof st.fen === 'string' ? J.grid(st.fen) : (st.fen || {}); this.g = g;
    const U = this.gUnder, P = this.gPieces, O = this.gOver; U.textContent = P.textContent = O.textContent = '';
    if (st.last) { const [a, b] = J.split(st.last); if (a !== b) { const [x, y] = this.xy(a), [u, v] = this.xy(b); sv('circle', { cx: x, cy: y, r: 9, class: 'from' }, U); sv('circle', { cx: u, cy: v, r: 30, class: 'to' }, U); } }
    for (const m of st.marks || []) { const [x, y] = this.xy(m.sq); if (m.k !== 'star' && m.k !== 'no' && m.k !== 'yes') { const ring = m.k === 'dot' && this.g[m.sq]; sv('circle', { cx: x, cy: y, r: m.k === 'dot' && !ring ? 10 : 31, class: 'mk ' + (ring ? 'ring' : m.k) }, m.k === 'dot' || m.k === 'x' ? O : U); } }
    this.nodes = {}; for (const sq in g) this.nodes[sq] = this.piece(g[sq], sq, P);
    for (const m of st.marks || []) {
      const [x, y] = this.xy(m.sq);
      if (m.k === 'star') sv('path', { d: 'M0-17 5-6 17-5 8 4 11 16 0 9.5-11 16-8 4-17-5-5-6Z', transform: `translate(${x} ${y})`, class: 'star' }, U);
      if (m.k === 'yes' || m.k === 'no') { const q = sv('g', { transform: `translate(${x + 19} ${y - 19})`, class: 'badge ' + m.k }, O); sv('circle', { r: 11 }, q); sv('path', { d: m.k === 'yes' ? 'M-5 0-1.5 4 5-4' : 'M-4-4 4 4M4-4-4 4' }, q); }
    }
    for (const a of st.arrows || []) this.arrow(a);
    if (this.sel) this.drawSel();
    this.drawCursor();
    if (anim && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const [a, b] = J.split(anim), n = this.nodes[b]; if (n && a !== b) {
        const [x, y] = this.xy(a), [u, v] = this.xy(b); const inn = n.firstChild; P.appendChild(n);
        inn.animate([{ transform: `translate(${x - u}px,${y - v}px)` }, { transform: 'translate(0,0)' }], { duration: 230, easing: 'cubic-bezier(.3,.7,.3,1)' });
      }
    }
  }
  arrow(a) {
    const [x1, y1] = this.xy(a.from), [x2, y2] = this.xy(a.to), L = Math.hypot(x2 - x1, y2 - y1); if (!L) return;
    const ux = (x2 - x1) / L, uy = (y2 - y1) / L, o1 = this.g[a.from] ? 31 : 12, o2 = this.g[a.to] ? 31 : 10, sx = x1 + ux * o1, sy = y1 + uy * o1, ex = x2 - ux * o2, ey = y2 - uy * o2, bx = ex - ux * 15, by = ey - uy * 15;
    const g = sv('g', { class: 'arw ' + (a.k || '') }, this.gOver);
    sv('line', { x1: sx, y1: sy, x2: bx, y2: by }, g); sv('polygon', { points: `${ex},${ey} ${bx - uy * 11},${by + ux * 11} ${bx + uy * 11},${by - ux * 11}` }, g);
  }
  dests() { return this.st.moves.filter((m) => J.split(m)[0] === this.sel).map((m) => J.split(m)[1]).filter((s) => s !== this.sel); }
  drawSel() {
    const [x, y] = this.xy(this.sel); sv('circle', { cx: x, cy: y, r: 31, class: 'mk sel' }, this.gUnder);
    for (const d of this.dests()) { const [u, v] = this.xy(d); sv('circle', { cx: u, cy: v, r: this.g[d] ? 30 : 9, class: this.g[d] ? 'dest cap' : 'dest' }, this.gOver); }
  }
  drawCursor() { if (this.cur && document.activeElement === this.svg && this.kb) { const [x, y] = this.xy(this.cur); sv('rect', { x: x - 29, y: y - 29, width: 58, height: 58, rx: 8, class: 'cursor' }, this.gOver); } }
  movable(sq) { return this.st.moves.some((m) => J.split(m)[0] === sq); }
  tap(sq) {
    if (this.opt.onTap && this.opt.onTap(sq) === true) return;
    if (this.sel && this.dests().includes(sq)) { const m = this.sel + sq; this.sel = null; this.opt.onMove(m); return; }
    const was = this.sel; this.sel = this.movable(sq) && sq !== was ? sq : null;
    if (!this.sel && this.opt.onBad && this.st.moves.length && sq !== was) { this.opt.onBad(was ? 'dest' : this.g[sq] && !this.movable(sq) ? 'piece' : 'empty', sq, was); if (was) this.sel = was; }
    this.draw();
  }
  bind() {
    let drag = null;
    this.svg.addEventListener('pointerdown', (e) => {
      if (e.button) return; const sq = this.sqAt(e); if (!sq) return; this.kb = false;
      if (this.movable(sq) && !(this.sel && this.dests().includes(sq))) {
        const keep = this.sel === sq; if (!keep) { this.sel = sq; this.draw(); }
        drag = { sq, x: e.clientX, y: e.clientY, on: false, keep }; try { this.svg.setPointerCapture(e.pointerId); } catch (_) { /* 합성 이벤트 */ }
      } else { drag = null; this.tap(sq); }
    });
    this.svg.addEventListener('pointermove', (e) => {
      if (!drag) return; if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      const n = this.nodes[drag.sq]; if (!n) { drag = null; return; } drag.on = true; const m = this.svg.getScreenCTM(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      if (n.nextSibling) this.gPieces.appendChild(n); n.setAttribute('transform', `translate(${p.x} ${p.y}) scale(1.1)`);
    });
    const up = (e) => {
      if (!drag) return; const d = drag; drag = null;
      if (d.on) { const to = e.type === 'pointerup' ? this.sqAt(e) : null; if (to && this.dests().includes(to)) { const m = d.sq + to; this.sel = null; this.opt.onMove(m, true); } else this.draw(); } else if (d.keep) { this.sel = null; this.draw(); } else if (this.opt.onTap) this.opt.onTap(d.sq);
    };
    this.svg.addEventListener('pointerup', up); this.svg.addEventListener('pointercancel', up);
    this.svg.addEventListener('blur', () => { this.kb = false; this.draw(); });
    this.svg.addEventListener('keydown', (e) => {
      const D = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (D) { e.preventDefault(); const v = this.st.flip ? -1 : 1; this.kb = true; this.cur = this.cur ? J.at(Math.max(0, Math.min(8, J.F(this.cur) + D[0] * v)), Math.max(1, Math.min(10, J.R(this.cur) + D[1] * v))) : 'e2'; this.draw(); const p = this.g[this.cur]; say(J.kc(this.cur) + (p ? ' ' + J.sideName(J.sideOf(p)) + ' ' + J.pieceName(p) : ' 빈칸')); }
      else if ((e.key === 'Enter' || e.key === ' ') && this.cur && this.kb) { e.preventDefault(); this.kb = true; this.tap(this.cur); }
      else if (e.key === 'Escape' && this.sel) { this.sel = null; this.draw(); }
    });
  }
}
function say(t) { const e = document.getElementById('live'); if (e) e.textContent = t; }
