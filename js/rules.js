/* 장기 규칙 도우미 — 좌표, 기물 길, 기보 표기, ffish(규칙 라이브러리) 감싸기.
 * 칸 이름: a1~i10 (a1 = 초 쪽 왼쪽 아래). 대문자 = 초, 소문자 = 한. */
'use strict';
(function (root) {
  const FILES = 'abcdefghi';
  const VALUE = { r: 13, c: 7, n: 5, b: 3, a: 3, p: 2, k: 0 };
  const NAME = { k: '궁', a: '사', b: '상', n: '마', r: '차', c: '포', p: '졸' };
  const KIND = { k: 'king', a: 'advisor', b: 'elephant', n: 'horse', r: 'chariot', c: 'cannon', p: 'pawn' };
  let FF = null;

  const F = (sq) => FILES.indexOf(sq[0]);
  const R = (sq) => parseInt(sq.slice(1), 10);
  const at = (f, r) => (f >= 0 && f < 9 && r >= 1 && r <= 10 ? FILES[f] + r : null);
  const sideOf = (p) => (p === p.toUpperCase() ? 'cho' : 'han');
  const other = (s) => (s === 'cho' ? 'han' : 'cho');
  const sideName = (s) => (s === 'cho' ? '초' : '한');
  const split = (u) => { const m = /^([a-i]\d+)([a-i]\d+)/.exec(u || ''); return m ? [m[1], m[2]] : [null, null]; };
  const isPass = (u) => { const [a, b] = split(u); return !!a && a === b; };
  const pieceName = (p) => (p === 'p' ? '병' : NAME[p.toLowerCase()]);

  function grid(fen) {
    const g = {};
    fen.split(' ')[0].split('/').forEach((row, i) => {
      let f = 0; const re = /\d+|[a-zA-Z]/g; let m;
      while ((m = re.exec(row))) { if (/\d/.test(m[0])) f += +m[0]; else { g[FILES[f] + (10 - i)] = m[0]; f++; } }
    });
    return g;
  }
  function toFen(g, stm) {
    const rows = [];
    for (let r = 10; r >= 1; r--) {
      let s = '', n = 0;
      for (let f = 0; f < 9; f++) { const p = g[FILES[f] + r]; if (p) { if (n) { s += n; n = 0; } s += p; } else n++; }
      if (n) s += n; rows.push(s);
    }
    return rows.join('/') + (stm === 'han' ? ' b' : ' w') + ' - - 0 1';
  }
  const stm = (fen) => (fen.split(' ')[1] === 'w' ? 'cho' : 'han');
  const key = (fen) => fen.split(' ').slice(0, 2).join(' ');

  const palaceOf = (sq) => { const f = F(sq), r = R(sq); if (f < 3 || f > 5) return null; return r <= 3 ? 'cho' : r >= 8 ? 'han' : null; };
  /* 궁성 대각선: 이어진 이웃 칸 */
  function diagNext(sq, df, dr) {
    const pal = palaceOf(sq); if (!pal) return null;
    const t = at(F(sq) + df, R(sq) + dr); if (!t || palaceOf(t) !== pal) return null;
    const cr = pal === 'cho' ? 2 : 9; const c = 'e' + cr;
    return sq === c || t === c ? t : null;
  }
  const ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

  /* 기물이 갈 수 있는 칸. own=true면 자기 편이 있는 칸도 포함(=지키고 있는 칸). 장군 여부는 따지지 않음 */
  function reach(g, sq, own) {
    const p = g[sq]; if (!p) return [];
    const me = sideOf(p), t = p.toLowerCase(), out = [];
    const add = (s) => { if (s && (!g[s] || own || sideOf(g[s]) !== me)) out.push(s); };
    const f = F(sq), r = R(sq);
    if (t === 'r') {
      for (const [a, b] of ORTH) for (let s = at(f + a, r + b); s; s = at(F(s) + a, R(s) + b)) { add(s); if (g[s]) break; }
      for (const [a, b] of DIAG) for (let s = diagNext(sq, a, b); s; s = diagNext(s, a, b)) { add(s); if (g[s]) break; }
    } else if (t === 'c') {
      const isC = (s) => g[s] && g[s].toLowerCase() === 'c';
      const run = (next) => {
        let s = next(sq); while (s && !g[s]) s = next(s);
        if (!s || isC(s)) return;
        for (s = next(s); s; s = next(s)) { if (g[s]) { if (!isC(s)) add(s); break; } add(s); }
      };
      for (const [a, b] of ORTH) run((s) => at(F(s) + a, R(s) + b));
      for (const [a, b] of DIAG) run((s) => diagNext(s, a, b));
    } else if (t === 'n' || t === 'b') {
      for (const [a, b] of ORTH) {
        const s1 = at(f + a, r + b); if (!s1 || g[s1]) continue;
        for (const k of [1, -1]) {
          const da = a || k, db = b || k;
          let s = at(F(s1) + da, R(s1) + db);
          if (t === 'n') add(s);
          else if (s && !g[s]) add(at(F(s) + da, R(s) + db));
        }
      }
    } else if (t === 'p') {
      const up = me === 'cho' ? 1 : -1;
      add(at(f, r + up)); add(at(f + 1, r)); add(at(f - 1, r));
      add(diagNext(sq, 1, up)); add(diagNext(sq, -1, up));
    } else {
      const pal = palaceOf(sq);
      for (const [a, b] of ORTH) { const s = at(f + a, r + b); if (s && palaceOf(s) === pal) add(s); }
      for (const [a, b] of DIAG) add(diagNext(sq, a, b));
    }
    return out;
  }
  /* sq 칸을 노리는(지키는) side 쪽 기물들 */
  function attackers(g, sq, side) {
    return Object.keys(g).filter((s) => s !== sq && sideOf(g[s]) === side && reach(g, s, true).includes(sq));
  }
  function moveGrid(g, uci) { const [a, b] = split(uci); const h = Object.assign({}, g); if (a !== b) { h[b] = h[a]; delete h[a]; } return h; }

  /* ── ffish ── */
  const cache = new Map();
  function info(fen) {
    let v = cache.get(fen); if (v) return v;
    const b = new FF.Board('janggi', fen);
    v = { legal: b.legalMoves().split(' ').filter(Boolean), check: b.isCheck(), over: b.isGameOver(), result: b.result(), bikjang: b.isBikjang() };
    b.delete(); if (cache.size > 3000) cache.clear(); cache.set(fen, v); return v;
  }
  function push(fen, uci) { const b = new FF.Board('janggi', fen); const ok = b.push(uci); const f = b.fen(); b.delete(); return ok ? f : null; }
  function flip(fen) {
    if (info(fen).check) return null;
    const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; const f = p.join(' ');
    return FF.validateFen(f, 'janggi') === 1 ? f : null;
  }
  const isMate = (fen) => { const i = info(fen); return i.over && i.check; };
  const passOf = (fen) => info(fen).legal.find(isPass) || null;
  const mates1 = (fen) => info(fen).legal.filter((m) => { if (isPass(m)) return false; const f = push(fen, m); return info(f).check && isMate(f); });

  /* ── 말 다루기 ── */
  const kc = (sq) => '' + ((11 - R(sq)) % 10) + (F(sq) + 1);
  function notate(fen, uci) {
    const [a, b] = split(uci); if (!a) return uci; if (a === b) return '한수쉼';
    const g = grid(fen); const p = g[a]; if (!p) return uci;
    const n = p === 'p' ? '병' : p === 'K' ? '초' : p === 'k' ? '한' : NAME[p.toLowerCase()];
    return kc(a) + n + kc(b);
  }
  function batchim(w) {
    const ch = String(w).replace(/[^가-힣0-9]+$/, '').slice(-1); if (!ch) return [false, false];
    if (/\d/.test(ch)) return ['013678'.includes(ch), '178'.includes(ch)];
    const j = (ch.charCodeAt(0) - 0xAC00) % 28; return [j !== 0, j === 8];
  }
  function jo(w, pair) {
    const [b, l] = batchim(w); const [x, y] = pair.split('/');
    if (x === '으로') return w + (b && !l ? '으로' : '로');
    return w + (b ? x : y);
  }
  function score(fen) {
    const g = grid(fen); let cho = 0, han = 0;
    for (const s in g) { const v = VALUE[g[s].toLowerCase()]; if (sideOf(g[s]) === 'cho') cho += v; else han += v; }
    return { cho, han };
  }
  const SETUPS = {
    masang: { name: '귀마 (마상마상)', cho: 'RNBA1ANBR', han: 'rnba1anbr', short: '마상마상' },
    sangma: { name: '귀마 (상마상마)', cho: 'RBNA1ABNR', han: 'rbna1abnr', short: '상마상마' },
    an: { name: '원앙마 (마상상마)', cho: 'RNBA1ABNR', han: 'rnba1abnr', short: '마상상마' },
    ba: { name: '양귀마 (상마마상)', cho: 'RBNA1ANBR', han: 'rbna1anbr', short: '상마마상' },
  };
  /* 상차림 이름은 각자 자기 쪽에서 본 왼쪽부터 읽는다. 한은 판을 돌려 보므로 좌우가 바뀐다 */
  const setupName = (side, k) => SETUPS[side === 'han' ? ({ masang: 'sangma', sangma: 'masang' })[k] || k : k].name;
  const startFen = (choRow, hanRow) => `${hanRow}/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/${choRow} w - - 0 1`;

  root.J = {
    FILES, VALUE, NAME, KIND, SETUPS, F, R, at, sideOf, other, sideName, split, isPass, pieceName, grid, toFen, stm, key, palaceOf,
    reach, attackers, moveGrid, info, push, flip, isMate, passOf, mates1, kc, notate, jo, score, startFen, setupName,
    use(ff) { FF = ff; info(startFen('RNBA1ABNR', 'rnba1abnr')); }, get FF() { return FF; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
