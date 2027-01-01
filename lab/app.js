/* AI 장기 공부방 — Fairy-Stockfish(엔진) + ffish(규칙)로 만든 장기 독학 도구 */
'use strict';

// ───────────────────────── 상수 ─────────────────────────
const NNUE_NAME = 'janggi-9991472750de.nnue';
const FILES = 'abcdefghi';
const SETUP = {
  cho: { wen: 'RBNA1ABNR', oru: 'RNBA1ANBR', an: 'RNBA1ABNR', ba: 'RBNA1ANBR' },
  han: { wen: 'rnba1anbr', oru: 'rbna1abnr', an: 'rnba1abnr', ba: 'rbna1anbr' },
};
const SETUP_KEYS = ['wen', 'oru', 'an', 'ba'];
const SETUP_NAME = { wen: '왼상', oru: '오른상', an: '안상', ba: '바깥상' };
const SETUP_ALIAS = { wen: '귀마', oru: '귀마', an: '원앙마', ba: '양귀마' };
const SETUP_ORDER = { wen: '상마상마', oru: '마상마상', an: '마상상마', ba: '상마마상' };
// 교과서 2장: 깊이 24, 초 기준 출발 평가 [한][초]
const SETUP_EVAL = {
  an: { an: -4, ba: -26, wen: 26, oru: 16 },
  ba: { an: 67, ba: 12, wen: 76, oru: 69 },
  wen: { an: -5, ba: -66, wen: -2, oru: 11 },
  oru: { an: -15, ba: -62, wen: 20, oru: 9 },
};
// 교과서 4장 본선(깊이 23)과 12점 이내 갈림길
const BOOK_LINES = [
  { id: 'A', name: '귀마 맞상', han: 'wen', cho: 'oru', moves: 'i4h4 a7b7 b1c3 b10c8 e2e1 g10f8 f1e2 h8e8 e4d4 e7e6 d1d2 b8d8 b3d3 g7f7 e1d1 e9e10 d3f1 f10e9 h3a3 c10a7', alts: { 1: ['h10f7', 'g10f8'], 2: ['g1f3', 'e4d4'], 3: ['g10f8'], 4: ['b3e3', 'e4d4'], 6: ['e4d4'], 8: ['i1i5'], 9: ['h10f7', 'e7d7'], 10: ['b3e3', 'b3d3'], 11: ['g7f7'], 13: ['g7g6'], 14: ['a1b1', 'a1a2'], 17: ['f10f9'], 19: ['a10b10'] } },
  { id: 'B', name: '귀마 엇상', han: 'wen', cho: 'wen', moves: 'a4b4 g10f8 b1d4 h10f7 e4f4 f7d4 g1e4 e7d7 c4d4 h8e8 e2f2 g7h7 c1d3 e8e10 h3c3 c10e7 b4c4 c7b7 c3f3 i10g10', alts: { 0: ['c1d3', 'b1d4'], 1: ['b10c8', 'g7h7'], 2: ['e4f4', 'a1a5'], 3: ['h8e8', 'e7d7'], 4: ['c1d3', 'd4f7'], 5: ['e7d7', 'h8e8'], 6: ['c4d4', 'c1d3'], 7: ['i7h7', 'h8e8'], 8: ['c1d3'], 11: ['i7h7', 'c10e7'], 13: ['c10e7', 'a10a8'], 15: ['i10g10'], 16: ['c3f3'], 17: ['b10d9', 'e7g4'], 18: ['f1e2'], 19: ['d10d9', 'f10f9'] } },
  { id: 'C', name: '한 원앙마 · 초 귀마', han: 'an', cho: 'wen', moves: 'i4h4 b10c8 h1g3 h10g8 d1d2 e7d7 h3e3 b8e8 b1d4 e9e10 e4f4 c8e7 a4b4 h8f8 i1i5 g7g6 e2d1 i7i6 i5c5 a10a8', alts: { 0: ['h1g3', 'c1d3'], 1: ['h10g8', 'e7d7'], 2: ['b1d4', 'c1d3'], 3: ['b8e8', 'e7d7'], 4: ['b1d4', 'c1d3'], 5: ['h8f8', 'e9e10'], 6: ['b1d4', 'e2d1'], 7: ['g10e7'], 9: ['c8e7', 'h8f8'], 10: ['e2d1', 'a4b4'], 11: ['d7d6', 'h8f8'], 12: ['i1i5', 'e2d1'], 13: ['d10e9', 'g7g6'] } },
  { id: 'D', name: '원앙마 대 원앙마', han: 'an', cho: 'an', moves: 'a4b4 h10g8 h1g3 h8e8 h3e3 i7h7 b1c3 b10c8 e2e1 b8d8 d1e2 d8a8 a1b1 e9e10 f1f2 a7b7 b3d3 e7d7 c4c5 f10f9', alts: { 1: ['b10c8', 'i7h7'], 2: ['e2e1', 'b1c3'], 4: ['e2e1', 'b1c3'], 6: ['f1f2', 'e2e1'], 7: ['e7f7'], 8: ['f1f2', 'e4d4'], 9: ['e9e10', 'd10d9'], 10: ['b3d3', 'f1f2'], 11: ['d10d9', 'e9e10'], 13: ['d10d9', 'a8d8'], 14: ['e4f4', 'b4b5'], 15: ['d10d9', 'a8d8'], 16: ['e4f4', 'b4b5'], 17: ['a8d8', 'd10e9'], 18: ['c1a4', 'd3f1'], 19: ['a8d8', 'd10e9'] } },
];
const LEVELS = {
  1: { skill: 0, depth: 3, movetime: 300 }, 2: { skill: 3, depth: 5, movetime: 500 },
  3: { skill: 6, depth: 7, movetime: 700 }, 4: { skill: 10, depth: 9, movetime: 1000 },
  5: { skill: 14, depth: 11, movetime: 1500 }, 6: { skill: 18, depth: 13, movetime: 2000 },
  7: { skill: 20, depth: 16, movetime: 3000 }, 8: { skill: 20, depth: 20, movetime: 6000 },
};
const PIECE_IMG = { k: 'king', a: 'advisor', b: 'elephant', n: 'horse', r: 'chariot', c: 'cannon', p: 'pawn' };
const PIECE_VALUE = { r: 13, c: 7, n: 5, b: 3, a: 3, p: 2, k: 0 };
const KO = { k: '궁', a: '사', b: '상', n: '마', r: '차', c: '포', p: '졸' };
const GRADE = {
  best: { t: '최선', c: 'best' }, good: { t: '좋음', c: 'good' }, inacc: { t: '아쉬움', c: 'inacc' },
  mist: { t: '실수', c: 'mist' }, blun: { t: '큰 실수', c: 'blun' },
};
const LS_SETTINGS = 'ajg-settings-v1';
const LS_AUTOSAVE = 'ajg-autosave-v1';

// 판 그리기 좌표 (viewBox 560 x 620)
const OX = 40, OY = 40, CELL = 60;

// ───────────────────────── 상태 ─────────────────────────
let FF = null; // ffish 모듈
const S = {
  root: null, cur: null, nextId: 0,
  han: 'wen', cho: 'oru', mySide: 'cho', oppMode: 'ai', flip: false,
  sel: null, legal: [], hintStage: 0, thinkToken: 0, pendingAI: null, aiThinking: false,
  quiz: null, lastUserNode: null, book: new Map(), preview: null, compare: null,
  settings: {
    depth: 16, multipv: 3, threads: 4, hash: 256, autoAnalyze: true, arrows: true,
    showRec: true, aiLevel: 8, aiVariety: 10,
  },
};
const $ = (id) => document.getElementById(id);

// ───────────────────────── 유틸 ─────────────────────────
function sqParse(sq) { return { f: FILES.indexOf(sq[0]), r: parseInt(sq.slice(1), 10) }; }
function splitUci(u) { const m = /^([a-i]\d+)([a-i]\d+)/.exec(u); return m ? [m[1], m[2]] : [null, null]; }
function kc(sq) { const p = sqParse(sq); return '' + ((11 - p.r) % 10) + (p.f + 1); }
function fenGrid(fen) {
  const g = {}; const rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => {
    const rank = 10 - i; let f = 0;
    for (const ch of row) { if (ch >= '0' && ch <= '9') f += parseInt(ch, 10); else { g[FILES[f] + rank] = ch; f++; } }
  });
  return g;
}
function stmOf(fen) { return fen.split(' ')[1] === 'w' ? 'cho' : 'han'; }
function sideName(s) { return s === 'cho' ? '초' : '한'; }
function other(s) { return s === 'cho' ? 'han' : 'cho'; }
function fenKey(fen) { const p = fen.split(' '); return p[0] + ' ' + p[1]; }
function korMove(fen, uci) {
  const [fr, to] = splitUci(uci); if (!fr) return uci;
  if (fr === to) return '한수쉼';
  const g = fenGrid(fen); const p = g[fr]; if (!p) return uci;
  let nm = KO[p.toLowerCase()];
  if (p === 'p') nm = '병'; if (p === 'K') nm = '초'; if (p === 'k') nm = '한';
  return kc(fr) + nm + kc(to) + (g[to] ? '×' : '');
}
function korLine(fen, pv, n) {
  const b = new FF.Board('janggi', fen); const out = [];
  for (const m of pv.slice(0, n)) { const k = korMove(b.fen(), m); if (!b.push(m)) break; out.push(k); }
  b.delete(); return out;
}
function fmtEval(cho) {
  if (cho == null) return '…';
  if (Math.abs(cho) >= 9000) { const n = 10000 - Math.abs(cho); return (cho > 0 ? '초' : '한') + ' 외통 ' + Math.max(1, Math.ceil(n / 2)) + '수'; }
  return (cho > 0 ? '+' : '') + Math.round(cho);
}
function mirrorSq(sq) { const p = sqParse(sq); return FILES[8 - p.f] + p.r; }
function mirrorUci(u) { const [a, b] = splitUci(u); return mirrorSq(a) + mirrorSq(b); }
const MIRROR_SETUP = { wen: 'oru', oru: 'wen', an: 'an', ba: 'ba' };
function startFen(han, cho) { return `${SETUP.han[han]}/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/${SETUP.cho[cho]} w - - 0 1`; }
function elephantFiles(side, key) {
  const row = SETUP[side][key]; const files = []; let f = 0;
  for (const ch of row) { if (ch >= '0' && ch <= '9') f += +ch; else { if (ch.toLowerCase() === 'b') files.push(f + 1); f++; } }
  return files;
}
function relation(han, cho) {
  const same = elephantFiles('han', han).join() === elephantFiles('cho', cho).join();
  const gh = han === 'wen' || han === 'oru', gc = cho === 'wen' || cho === 'oru';
  if (gh && gc) return same ? '맞상' : '엇상';
  return same ? '상끼리 마주봄' : '';
}
function toast(msg, ms = 1800) {
  const t = $('toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, ms);
}
function loadSettings() { try { Object.assign(S.settings, JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}')); } catch (e) { /* ignore */ } }
function saveSettings() { try { localStorage.setItem(LS_SETTINGS, JSON.stringify(S.settings)); } catch (e) { /* ignore */ } }

// ───────────────────────── 엔진 ─────────────────────────
const Engine = {
  sf: null, ready: false, active: null, queue: [], gen: 0, opt: {}, waiter: null,
  async init() {
    this.sf = await Stockfish();
    this.sf.addMessageListener((l) => this.onLine(l));
    const buf = await (await fetch('nnue/' + NNUE_NAME)).arrayBuffer();
    this.sf.FS.writeFile('/' + NNUE_NAME, new Uint8Array(buf));
    await this.wait(['uci'], (l) => l === 'uciok');
    this.send('setoption name UCI_Variant value janggi');
    this.send('setoption name Use NNUE value true');
    this.send('setoption name EvalFile value ' + NNUE_NAME);
    this.send('setoption name Threads value ' + S.settings.threads);
    this.send('setoption name Hash value ' + S.settings.hash);
    await this.wait(['isready'], (l) => l === 'readyok');
    this.ready = true;
  },
  send(c) { this.sf.postMessage(c); },
  onLine(l) {
    if (this.active) this.active.onLine(l);
    else if (this.waiter) this.waiter(l);
  },
  wait(cmds, until) {
    return new Promise((res) => {
      this.waiter = (l) => { if (until(l)) { this.waiter = null; res(); } };
      cmds.forEach((c) => this.send(c));
    });
  },
  async setOptions(threads, hash) {
    this.cancelAll();
    while (this.active) await new Promise((r) => setTimeout(r, 30));
    this.send('setoption name Threads value ' + threads);
    this.send('setoption name Hash value ' + hash);
    await this.wait(['isready'], (l) => l === 'readyok');
  },
  search(req) {
    return new Promise((resolve) => { this.queue.push(Object.assign({}, req, { resolve, gen: this.gen })); this.pump(); });
  },
  pump() {
    if (this.active || !this.ready) return;
    const job = this.queue.shift(); if (!job) return;
    if (job.gen !== this.gen) { job.resolve(null); this.pump(); return; }
    this.active = job;
    const out = { infos: {}, bestmove: null, depth: 0 };
    const mpv = job.multipv || 1, skill = job.skill == null ? 20 : job.skill;
    if (this.opt.multipv !== mpv) { this.send('setoption name MultiPV value ' + mpv); this.opt.multipv = mpv; }
    if (this.opt.skill !== skill) { this.send('setoption name Skill Level value ' + skill); this.opt.skill = skill; }
    job.onLine = (l) => {
      if (l.startsWith('info') && l.indexOf(' pv ') > 0) {
        const m = parseInfo(l);
        if (!m.bound && m.pv && m.pv.length) {
          out.infos[m.multipv || 1] = m; out.depth = Math.max(out.depth, m.depth || 0);
          if (job.onInfo && job.gen === this.gen) job.onInfo(out);
        }
      } else if (l.startsWith('bestmove')) {
        out.bestmove = l.split(' ')[1];
        this.active = null;
        job.resolve(job.gen === this.gen ? out : null);
        this.pump();
      }
    };
    this.send('position fen ' + job.fen);
    let go = 'go';
    if (job.depth) go += ' depth ' + job.depth;
    if (job.movetime) go += ' movetime ' + job.movetime;
    if (job.searchmoves) go += ' searchmoves ' + job.searchmoves; // 반드시 맨 끝
    this.send(go);
  },
  cancelAll() {
    this.gen++;
    for (const j of this.queue) j.resolve(null);
    this.queue = [];
    if (this.active) this.send('stop');
  },
};
function parseInfo(l) {
  const m = {}; const t = l.split(' ');
  for (let i = 1; i < t.length; i++) {
    const k = t[i];
    if (k === 'depth' || k === 'seldepth' || k === 'multipv' || k === 'nodes' || k === 'nps' || k === 'time') m[k] = +t[++i];
    else if (k === 'score') { m.st = t[++i]; m.sv = +t[++i]; if (t[i + 1] === 'lowerbound' || t[i + 1] === 'upperbound') m.bound = t[++i]; }
    else if (k === 'pv') { m.pv = t.slice(i + 1); break; }
  }
  return m;
}
function toLines(out, fen) {
  // MultiPV 줄은 깊이마다 차례로 갱신되므로, 같은 첫 수가 두 번 보이면 더 깊은 쪽만 남기고 점수순으로 정렬
  const stm = stmOf(fen); const byMove = new Map();
  for (const k of Object.keys(out.infos)) {
    const x = out.infos[k]; const prev = byMove.get(x.pv[0]);
    if (!prev || (x.depth || 0) > (prev.depth || 0)) byMove.set(x.pv[0], x);
  }
  return [...byMove.values()].map((x) => {
    const s = x.st === 'mate' ? (x.sv > 0 ? 10000 - x.sv : -10000 - x.sv) : x.sv;
    return { move: x.pv[0], pv: x.pv, depth: x.depth, s, cho: stm === 'cho' ? s : -s };
  }).sort((p, q) => q.s - p.s).sort((p, q) => (q.move === out.bestmove) - (p.move === out.bestmove));
}

// ───────────────────────── 대국 트리 ─────────────────────────
function newNode(parent, uci, fen) {
  return {
    id: ++S.nextId, parent, children: [], uci: uci || null,
    kor: parent ? korMove(parent.fen, uci) : null, fen, ply: parent ? parent.ply + 1 : 0,
    mover: parent ? stmOf(parent.fen) : null, comment: '', analysis: null, evalCho: null, best: null,
    loss: null, grade: null, info: null,
  };
}
function nodeInfo(n) {
  if (n.info) return n.info;
  const b = new FF.Board('janggi', n.fen);
  const legal = b.legalMoves().split(' ').filter(Boolean);
  n.info = { legal, over: b.isGameOver(), result: b.result(), check: b.isCheck(), bikjang: b.isBikjang() };
  b.delete();
  if (n.info.over) { n.evalCho = n.info.result === '1-0' ? 10000 : n.info.result === '0-1' ? -10000 : 0; gradeNode(n); }
  return n.info;
}
function mainlineFrom(n) { const out = []; let x = n; while (x.children.length) { x = x.children[0]; out.push(x); } return out; }
function viewLine() { return pathTo(S.cur).concat(mainlineFrom(S.cur)); }
function onMainline(n) { let x = n; while (x.parent) { if (x.parent.children[0] !== x) return false; x = x.parent; } return true; }
function promote(n) {
  let x = n;
  while (x.parent) { const p = x.parent; const i = p.children.indexOf(x); if (i > 0) { p.children.splice(i, 1); p.children.unshift(x); } x = p; }
  renderAll(); autosave(); toast('이 줄을 본선으로 올렸습니다');
}
function pathTo(n) { const out = []; let x = n; while (x) { out.unshift(x); x = x.parent; } return out; }
function startGame(fen, opts) {
  Engine.cancelAll();
  S.nextId = 0;
  S.root = newNode(null, null, fen);
  S.cur = S.root; S.sel = null; S.hintStage = 0; S.quiz = null; S.pendingAI = null; S.lastUserNode = null;
  exitBoardModes(); exClose();
  S.flip = S.mySide === 'han';
  if (opts && opts.tree) rebuildTree(S.root, opts.tree);
  // AI가 먼저 두는 경우
  if (!opts || !opts.tree) { if (S.oppMode === 'ai' && stmOf(fen) !== S.mySide) S.pendingAI = S.root; }
  renderAll(); autosave(); think();
}
function rebuildTree(node, kids) {
  for (const k of kids || []) {
    const b = new FF.Board('janggi', node.fen);
    if (!b.push(k.u)) { b.delete(); continue; }
    const c = newNode(node, k.u, b.fen()); b.delete();
    c.comment = k.c || '';
    if (k.e != null) c.evalCho = k.e;
    node.children.push(c);
    rebuildTree(c, k.ch);
  }
}
function serializeTree(n) { return n.children.map((c) => ({ u: c.uci, c: c.comment || undefined, e: c.evalCho == null ? undefined : c.evalCho, ch: serializeTree(c) })); }

function playMove(uci, opts) {
  opts = opts || {};
  const parent = S.cur;
  const info = nodeInfo(parent);
  if (info.legal.indexOf(uci) < 0) { toast('둘 수 없는 수입니다'); return; }
  if (S.quiz && !opts.byAI) { quizAttempt(uci); return; }
  let child = parent.children.find((c) => c.uci === uci);
  if (!child) {
    const b = new FF.Board('janggi', parent.fen); b.push(uci);
    child = newNode(parent, uci, b.fen()); b.delete();
    parent.children.push(child);
    gradeNode(child);
  }
  if (!opts.byAI) exitBoardModes();
  S.cur = child; S.sel = null; S.hintStage = 0;
  if (!opts.byAI) S.lastUserNode = child;
  const ci = nodeInfo(child);
  if (!opts.byAI && S.oppMode === 'ai' && stmOf(child.fen) !== S.mySide && !ci.over) S.pendingAI = child;
  renderAll(); autosave(); think();
  if (ci.over) announceResult(child);
  else if (ci.bikjang) toast('빅장!');
  else if (ci.check) toast('장군!', 1000);
}
function announceResult(n) {
  const r = nodeInfo(n).result;
  const msg = r === '1-0' ? '초 승리' : r === '0-1' ? '한 승리' : '무승부';
  toast('대국 끝 — ' + msg, 3000);
}
function goTo(n) {
  if (!n) return;
  exitBoardModes();
  S.cur = n; S.sel = null; S.hintStage = 0; S.pendingAI = null;
  renderAll(); think();
}
function takeback() {
  let n = S.cur; if (!n.parent) return;
  if (S.oppMode === 'ai' && n.mover !== S.mySide && n.parent.parent) n = n.parent; // AI 응수와 내 수를 함께 무름
  const p = n.parent; p.children.splice(p.children.indexOf(n), 1);
  goTo(p); autosave();
}

// ───────────────────────── 분석·채점 ─────────────────────────
function gradeNode(n) {
  const p = n.parent; if (!p || p.evalCho == null || n.evalCho == null) return;
  const sgn = n.mover === 'cho' ? 1 : -1;
  const cl = (v) => Math.max(-2000, Math.min(2000, v));
  let loss = Math.max(0, cl(p.evalCho) * sgn - cl(n.evalCho) * sgn);
  if (p.best && n.uci === p.best) loss = 0;
  n.loss = Math.round(loss);
  n.grade = (p.best && n.uci === p.best) ? 'best' : loss <= 15 ? 'good' : loss <= 40 ? 'inacc' : loss <= 100 ? 'mist' : 'blun';
}
async function analyzeNode(n, depth, multipv, live) {
  const res = await Engine.search({
    fen: n.fen, depth, movetime: 20000, multipv,
    onInfo: live ? (out) => {
      if (S.cur !== n) return; n.live = toLines(out, n.fen); n.liveDepth = out.depth;
      const t = Date.now(); if (t - (analyzeNode._t || 0) > 180) { analyzeNode._t = t; renderRec(); renderEvalBar(); }
    } : null,
  });
  n.live = null;
  if (!res) return false;
  const lines = toLines(res, n.fen);
  if (!lines.length) { n.analysis = { depth: res.depth, multipv, lines: [] }; return true; }
  if (!n.analysis || n.analysis.depth < res.depth || (n.analysis.multipv || 1) < multipv) n.analysis = { depth: res.depth, req: depth, multipv, lines };
  else n.analysis.req = Math.max(n.analysis.req || 0, depth);
  n.evalCho = n.analysis.lines[0].cho; n.best = n.analysis.lines[0].move;
  gradeNode(n); n.children.forEach(gradeNode);
  return true;
}
function needsAnalysis(n, depth, multipv) {
  if (nodeInfo(n).over) return false;
  return !n.analysis || Math.max(n.analysis.depth, n.analysis.req || 0) < depth || (n.analysis.multipv || 1) < multipv;
}
async function think() {
  if (!Engine.ready) return;
  const token = ++S.thinkToken;
  Engine.cancelAll();
  const node = S.cur, st = S.settings;
  const pickMode = S.oppMode === 'choose' && stmOf(node.fen) !== S.mySide;
  const mpv = S.quiz ? 5 : pickMode ? Math.max(5, st.multipv) : st.multipv;
  if ((st.autoAnalyze || S.quiz || pickMode) && needsAnalysis(node, st.depth, mpv)) {
    setEngineState('분석 중…');
    await analyzeNode(node, st.depth, mpv, true);
    if (token !== S.thinkToken) return;
    renderAll();
    feedbackFor(node);
  }
  if (S.pendingAI === node) {
    S.pendingAI = null;
    await aiPlay(node, token);
    return;
  }
  // 배경 분석: 지금 보고 있는 줄 전체를 채점용으로 분석
  if (st.autoAnalyze) {
    const line = pathTo(node).concat(mainlineFrom(node));
    for (const n of line) {
      if (token !== S.thinkToken) return;
      if (needsAnalysis(n, st.depth, 1)) {
        setEngineState('복기 분석 중…');
        await analyzeNode(n, st.depth, 1, false);
        if (token !== S.thinkToken) return;
        renderMoves(); renderGraph(); renderReview();
      }
    }
  }
  if (token === S.thinkToken) setEngineState('대기');
}
function feedbackFor(node) {
  if (S.lastUserNode !== node || !node.grade) return;
  S.lastUserNode = null;
  const g = GRADE[node.grade];
  let msg = node.kor + ' · ' + g.t;
  if (node.grade === 'best') msg += ' (AI 1순위)';
  else if (node.parent && node.parent.best) msg += (node.loss >= 1 ? ' −' + node.loss : ' (AI 추천과 거의 같음)') + ' · AI 1순위 ' + korMove(node.parent.fen, node.parent.best);
  toast(msg, 2600);
}
async function aiPlay(node, token) {
  S.aiThinking = true; setEngineState('AI가 생각 중…'); renderStatus();
  const lv = LEVELS[S.settings.aiLevel] || LEVELS[8];
  const variety = lv.skill >= 20 ? +S.settings.aiVariety : 0;
  const res = await Engine.search({ fen: node.fen, depth: lv.depth, movetime: lv.movetime, multipv: variety > 0 ? 4 : 1, skill: lv.skill });
  S.aiThinking = false;
  if (!res || token !== S.thinkToken || S.cur !== node) { renderStatus(); return; }
  let move = res.bestmove;
  if (variety > 0) {
    const lines = toLines(res, node.fen); const best = lines.length ? lines[0].s : 0;
    const ok = lines.filter((l) => best - l.s <= variety);
    if (ok.length > 1) {
      const w = ok.map((l) => 1 / (1 + (best - l.s) / 8)); const tot = w.reduce((a, b) => a + b, 0);
      let r = Math.random() * tot; for (let i = 0; i < ok.length; i++) { r -= w[i]; if (r <= 0) { move = ok[i].move; break; } }
    }
  }
  if (!move || move === '(none)') { renderStatus(); return; }
  playMove(move, { byAI: true });
}
function setEngineState(t) { $('engineState').textContent = t; }

// ───────────────────────── 정석(교과서) ─────────────────────────
function buildBook() {
  const add = (fen, move, label, main) => {
    const k = fenKey(fen); if (!S.book.has(k)) S.book.set(k, []);
    const arr = S.book.get(k); if (!arr.some((x) => x.move === move)) arr.push({ move, label, main });
  };
  for (const L of BOOK_LINES) {
    for (const mir of [false, true]) {
      const han = mir ? MIRROR_SETUP[L.han] : L.han, cho = mir ? MIRROR_SETUP[L.cho] : L.cho;
      const mv = L.moves.split(' ').map((m) => (mir ? mirrorUci(m) : m));
      const b = new FF.Board('janggi', startFen(han, cho));
      mv.forEach((m, i) => {
        const fen = b.fen();
        add(fen, m, '정석 ' + L.id + ' 본선 ' + (Math.floor(i / 2) + 1) + '수', true);
        for (const a of (L.alts[i] || [])) add(fen, mir ? mirrorUci(a) : a, '정석 ' + L.id + ' 갈림길', false);
        b.push(m);
      });
      b.delete();
    }
  }
}
function bookStatus() {
  const path = pathTo(S.cur); let inBook = true; let lastLabel = '';
  for (let i = 1; i < path.length; i++) {
    const e = (S.book.get(fenKey(path[i - 1].fen)) || []).find((x) => x.move === path[i].uci);
    if (!e) { inBook = false; return { inBook, outAt: i, next: [] }; }
    lastLabel = e.label;
  }
  return { inBook, label: lastLabel, next: S.book.get(fenKey(S.cur.fen)) || [] };
}

// ───────────────────────── 판 그리기 ─────────────────────────
function xy(sq) { const p = sqParse(sq); const c = S.flip ? 8 - p.f : p.f; const r = S.flip ? p.r - 1 : 10 - p.r; return [OX + c * CELL, OY + r * CELL]; }
function svgEl(tag, attrs, parent) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function drawGrid(svg) {
  const g = svgEl('g', { stroke: '#7a5a2b', 'stroke-width': 1.4 }, svg);
  for (let r = 0; r < 10; r++) svgEl('line', { x1: OX, y1: OY + r * CELL, x2: OX + 8 * CELL, y2: OY + r * CELL }, g);
  for (let c = 0; c < 9; c++) svgEl('line', { x1: OX + c * CELL, y1: OY, x2: OX + c * CELL, y2: OY + 9 * CELL }, g);
  for (const [r0, r1] of [[0, 2], [7, 9]]) {
    svgEl('line', { x1: OX + 3 * CELL, y1: OY + r0 * CELL, x2: OX + 5 * CELL, y2: OY + r1 * CELL }, g);
    svgEl('line', { x1: OX + 5 * CELL, y1: OY + r0 * CELL, x2: OX + 3 * CELL, y2: OY + r1 * CELL }, g);
  }
  const lab = svgEl('g', { fill: '#6b5330', 'font-size': 14, 'font-family': 'sans-serif' }, svg);
  for (let i = 0; i < 10; i++) {
    const rank = S.flip ? i + 1 : 10 - i; const kr = (11 - rank) % 10;
    const t = svgEl('text', { x: 12, y: OY + i * CELL + 5 }, lab); t.textContent = kr;
  }
  for (let c = 0; c < 9; c++) {
    const f = S.flip ? 8 - c : c;
    const t = svgEl('text', { x: OX + c * CELL - 4, y: OY + 9 * CELL + 32 }, lab); t.textContent = f + 1;
  }
}
let LAB_TAG = false; try { LAB_TAG = (JSON.parse(localStorage.getItem('janggi-study-2') || '{}').set || {}).pieces !== 'hanja'; } catch (e) { /* 표시 없이 */ }
function drawPieces(svg, fen, size) {
  const g = fenGrid(fen);
  for (const sq in g) {
    const p = g[sq]; const [x, y] = xy(sq);
    const big = p.toLowerCase() === 'k'; const s = (big ? 1.12 : 1) * size;
    svgEl('image', { href: 'pieces/' + (p === p.toUpperCase() ? 'blue_' : 'red_') + PIECE_IMG[p.toLowerCase()] + '.svg', x: x - s / 2, y: y - s / 2, width: s, height: s, class: 'piece' }, svg);
    if (LAB_TAG) { // 공부방 설정에서 한글 표시를 골랐으면 여기서도 한글 이름표를 붙인다
      const r = size * 0.2, cx = x + s * 0.3, cy = y + s * 0.3, cho = p === p.toUpperCase();
      svgEl('circle', { cx, cy, r, fill: cho ? '#1d4fb8' : '#c0271f', stroke: '#fff', 'stroke-width': 1.5, 'pointer-events': 'none' }, svg);
      const t = svgEl('text', { x: cx, y: cy + r * 0.38, 'text-anchor': 'middle', 'font-size': r * 1.15, 'font-weight': 700, fill: '#fff', 'pointer-events': 'none' }, svg); t.textContent = p === 'p' ? '병' : ({ k: '궁', r: '차', c: '포', n: '마', b: '상', a: '사', p: '졸' })[p.toLowerCase()];
    }
  }
}
function arrow(svg, from, to, color, opacity, width, label, dashed) {
  const [x1, y1] = xy(from), [x2, y2] = xy(to);
  if (from === to) { svgEl('circle', { cx: x1, cy: y1, r: 24, fill: 'none', stroke: color, 'stroke-width': width, opacity }, svg); return; }
  const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); const ux = dx / L, uy = dy / L;
  const sx = x1 + ux * 16, sy = y1 + uy * 16, ex = x2 - ux * 18, ey = y2 - uy * 18;
  const g = svgEl('g', { opacity, 'pointer-events': 'none' }, svg);
  svgEl('line', { x1: sx, y1: sy, x2: ex, y2: ey, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': dashed ? '8 6' : 'none' }, g);
  const hx = ex - ux * 2, hy = ey - uy * 2, px = -uy, py = ux, hs = width * 1.9;
  svgEl('polygon', { points: `${hx + ux * hs},${hy + uy * hs} ${hx - ux * hs + px * hs},${hy - uy * hs + py * hs} ${hx - ux * hs - px * hs},${hy - uy * hs - py * hs}`, fill: color }, g);
  if (label) {
    svgEl('circle', { cx: sx, cy: sy, r: 10, fill: color }, g);
    const t = svgEl('text', { x: sx, y: sy + 4.5, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#fff' }, g); t.textContent = label;
  }
}
function renderBoard() {
  if (S.preview || S.compare) { renderBoardView(); return; }
  $('board').classList.remove('previewing');
  const svg = $('board'); svg.setAttribute('viewBox', '0 0 560 620'); svg.innerHTML = '';
  drawGrid(svg);
  const n = S.cur, info = nodeInfo(n);
  if (n.uci) {
    const [fr, to] = splitUci(n.uci);
    const [fx, fy] = xy(fr), [tx, ty] = xy(to);
    svgEl('circle', { cx: fx, cy: fy, r: 13, class: 'lastfrom' }, svg);
    svgEl('circle', { cx: tx, cy: ty, r: 29, class: 'lastto' }, svg);
  }
  if (info.check) {
    const g = fenGrid(n.fen); const k = stmOf(n.fen) === 'cho' ? 'K' : 'k';
    for (const sq in g) if (g[sq] === k) { const [x, y] = xy(sq); svgEl('circle', { cx: x, cy: y, r: 33, class: 'checkring' }, svg); }
  }
  const lines = currentLines();
  if (S.hintStage === 1 && lines.length) { const [x, y] = xy(splitUci(lines[0].move)[0]); svgEl('circle', { cx: x, cy: y, r: 32, class: 'hintring' }, svg); }
  drawPieces(svg, n.fen, 52);
  // 정석 화살표
  const bs = bookStatus();
  if (bs.inBook && recVisible()) for (const e of bs.next.filter((x) => x.main)) { const [a, b] = splitUci(e.move); arrow(svg, a, b, '#a0661a', 0.55, 7, '', true); }
  // 추천수 화살표
  if (S.settings.arrows && recVisible() && !S.quiz) {
    const cols = ['#1d8a4e', '#2f9e8f', '#7aa33a', '#999', '#999'];
    lines.slice(0, S.settings.multipv).reverse().forEach((l, ri, arr) => {
      const i = arr.length - 1 - ri; const [a, b] = splitUci(l.move); if (!a) return;
      arrow(svg, a, b, cols[i] || '#999', i === 0 ? 0.85 : 0.5, i === 0 ? 9 : 6, String(i + 1));
    });
  }
  // 선택·이동 가능 칸
  if (S.sel) {
    const [x, y] = xy(S.sel); svgEl('circle', { cx: x, cy: y, r: 29, class: 'selring' }, svg);
    const g = fenGrid(n.fen);
    for (const m of info.legal) {
      const [a, b] = splitUci(m); if (a !== S.sel || a === b) continue;
      const [dx, dy] = xy(b);
      if (g[b]) svgEl('circle', { cx: dx, cy: dy, r: 28, class: 'dest cap' }, svg);
      else svgEl('circle', { cx: dx, cy: dy, r: 10, class: 'dest' }, svg);
    }
  }
  // 클릭 영역
  const hit = svgEl('g', {}, svg);
  for (let f = 0; f < 9; f++) for (let r = 1; r <= 10; r++) {
    const sq = FILES[f] + r; const [x, y] = xy(sq);
    const c = svgEl('circle', { cx: x, cy: y, r: 29, class: 'sq-hit', 'data-sq': sq }, hit);
    c.addEventListener('click', () => onSquare(sq));
  }
}
function onSquare(sq) {
  if (S.aiThinking) { toast('AI가 생각 중입니다'); return; }
  const n = S.cur, info = nodeInfo(n);
  if (info.over) { toast('대국이 끝난 국면입니다'); return; }
  if (S.sel) {
    const m = info.legal.find((u) => { const [a, b] = splitUci(u); return a === S.sel && b === sq && a !== b; });
    if (m) { playMove(m); return; }
  }
  const g = fenGrid(n.fen); const p = g[sq];
  const stm = stmOf(n.fen);
  if (p && ((p === p.toUpperCase()) === (stm === 'cho'))) {
    if (!canMoveSide(stm)) { toast('지금은 ' + sideName(stm) + '(AI) 차례입니다 — "AI가 이 수 두기"를 누르거나 응수 방식을 바꾸세요'); return; }
    S.sel = sq;
  } else S.sel = null;
  renderBoard();
}
function canMoveSide(side) { return side === S.mySide || S.oppMode !== 'ai' || !!S.quiz || true; }

// ───────────────────────── 패널 ─────────────────────────
function currentLines() { const n = S.cur; return (n.analysis && n.analysis.lines.length ? n.analysis.lines : n.live) || []; }
function recVisible() { return S.settings.showRec || S.hintStage >= 2; }
function renderEvalBar() {
  const n = S.cur; const lines = currentLines(); const v = lines.length ? lines[0].cho : n.evalCho;
  const bar = $('evalbar'); bar.classList.toggle('flip', S.flip);
  let frac = 0.5;
  if (v != null) frac = Math.abs(v) >= 9000 ? (v > 0 ? 1 : 0) : 1 / (1 + Math.exp(-v / 160));
  $('evalfill').style.height = ((S.flip ? 1 - frac : frac) * 100).toFixed(1) + '%';
  $('evaltext').textContent = v == null ? '' : fmtEval(v);
}
function renderStatus() {
  const n = S.cur, info = nodeInfo(n), stm = stmOf(n.fen);
  const who = stm === S.mySide ? '나' : S.oppMode === 'ai' ? 'AI' : '상대';
  const tb = $('turnBadge'); tb.textContent = sideName(stm) + ' 차례 (' + who + ')'; tb.classList.toggle('han', stm === 'han');
  let st = '';
  if (info.over) { const r = info.result; st = '대국 끝 — ' + (r === '1-0' ? '초 승리' : r === '0-1' ? '한 승리' : '무승부'); }
  else if (info.bikjang) st = '빅장!';
  else if (info.check) st = '장군!';
  if (S.aiThinking) st = 'AI가 생각 중…';
  if (S.quiz) st = '복습 문제: 더 좋은 수를 찾아보세요';
  $('statusText').textContent = st;
  const g = fenGrid(n.fen); let cho = 0, han = 1.5;
  for (const sq in g) { const p = g[sq]; const v = PIECE_VALUE[p.toLowerCase()]; if (p === p.toUpperCase()) cho += v; else han += v; }
  $('scoreLine').textContent = '기물 점수  초 ' + cho + '  ·  한 ' + han + ' (덤 1.5 포함)  ·  ' + n.ply + '수째';
  const bs = bookStatus(); const bl = $('bookLine');
  if (bs.inBook && n.ply === 0 && !bs.next.length) bl.innerHTML = '<span class="muted">이 상차림은 교과서 정석이 없습니다.</span>';
  else if (bs.inBook && bs.next.length) {
    const nx = bs.next.map((e) => (e.main ? '<b>' : '') + korMove(n.fen, e.move) + (e.main ? '</b>' : '')).join(', ');
    bl.innerHTML = (n.ply ? '<b>' + bs.label + '</b> 따라가는 중 · ' : '교과서 정석 있음 · ') + '다음 정석 수: ' + (recVisible() ? nx : '(힌트를 누르면 보임)');
  } else if (bs.inBook) bl.innerHTML = '<b>' + (bs.label || '정석') + '</b> 끝까지 따라왔습니다.';
  else { const on = pathTo(n)[bs.outAt]; bl.innerHTML = n.ply && S.book.has(fenKey(S.root.fen)) && on ? '<span class="muted">정석에서 벗어났습니다 (' + moveNo(on) + '수째 ' + sideName(on.mover) + ' ' + on.kor + '부터).</span>' : ''; }
  $('btnPass').disabled = !info.legal.some((m) => { const [a, b] = splitUci(m); return a === b; }) || info.over;
  $('btnTakeback').disabled = !n.parent;
  $('btnAiMove').disabled = info.over || S.aiThinking || !Engine.ready;
  $('btnWhyLast').disabled = !n.parent || S.aiThinking || !Engine.ready;
  $('btnWhyBest').disabled = info.over || S.aiThinking || !Engine.ready || !!S.quiz;
  $('oppLabel').textContent = '상대 = ' + sideName(other(S.mySide));
}
function renderRec() {
  const n = S.cur; const lines = currentLines(); const box = $('recList'); box.innerHTML = '';
  const depth = n.analysis ? n.analysis.depth : n.liveDepth;
  $('recDepth').textContent = depth ? '깊이 ' + depth + ' · 초 기준 점수' : '';
  if (nodeInfo(n).over) { box.innerHTML = '<div class="muted">대국이 끝난 국면입니다.</div>'; }
  else if (!lines.length) { box.innerHTML = '<div class="muted">' + (Engine.ready ? (S.settings.autoAnalyze ? '분석 중…' : '자동 분석이 꺼져 있습니다 (설정).') : '엔진 준비 중…') + '</div>'; }
  else {
    const vis = recVisible() && !S.quiz;
    lines.slice(0, S.settings.multipv).forEach((l, i) => {
      const row = document.createElement('div'); row.className = 'rec' + (vis ? '' : ' hidden');
      const pv = korLine(n.fen, l.pv, 7);
      row.innerHTML = `<span class="n">${i + 1}</span><span class="mv">${pv[0] || l.move}</span><span class="sc">${fmtEval(l.cho)}</span><span class="pv">${pv.slice(1).join(' ')}</span>`;
      row.title = vis ? '누르면 이 수를 둡니다' : '';
      row.addEventListener('click', () => { if (vis) playMove(l.move); });
      if (vis) {
        const wb = document.createElement('button'); wb.className = 'wb'; wb.textContent = '왜?'; wb.title = '이 수를 왜 두는지 설명';
        wb.addEventListener('click', (ev) => { ev.stopPropagation(); explainMove(n, l.move, 'rec'); });
        row.appendChild(wb);
      } else row.appendChild(document.createElement('span'));
      box.appendChild(row);
    });
    if (!vis) { const d = document.createElement('div'); d.className = 'muted'; d.textContent = S.quiz ? '복습 중에는 추천수를 가립니다.' : '추천수를 가려 두었습니다. "힌트"를 누르면 차례로 보여 줍니다.'; box.appendChild(d); }
  }
  // 후보 보고 고르기
  const pick = $('pickBox'); const stm = stmOf(n.fen);
  const showPick = S.oppMode === 'choose' && stm !== S.mySide && !nodeInfo(n).over && !S.quiz;
  pick.hidden = !showPick;
  if (showPick) {
    const pl = $('pickList'); pl.innerHTML = '';
    lines.slice(0, 5).forEach((l) => {
      const b = document.createElement('button'); b.textContent = korMove(n.fen, l.move) + '  ' + fmtEval(l.cho);
      b.addEventListener('click', () => playMove(l.move, { byAI: true })); pl.appendChild(b);
    });
    const ai = document.createElement('button'); ai.className = 'accent'; ai.textContent = 'AI가 골라서 두기';
    ai.addEventListener('click', () => { S.pendingAI = S.cur; think(); }); pl.appendChild(ai);
  }
}
function moveNo(n) { const off = stmOf(S.root.fen) === 'cho' ? 0 : 1; return Math.floor((n.ply + off - 1) / 2) + 1; }
function moveSpan(n) {
  const s = document.createElement('span'); s.className = 'mv ' + n.mover + (n === S.cur ? ' cur' : '');
  s.textContent = n.kor;
  if (n.grade) { const g = document.createElement('i'); g.className = 'g ' + GRADE[n.grade].c; g.title = GRADE[n.grade].t + (n.loss ? ' (−' + n.loss + ')' : ''); s.appendChild(g); }
  if (n.comment) s.title = n.comment;
  s.addEventListener('click', () => goTo(n));
  return s;
}
function renderVariation(start, container, depth) {
  const box = document.createElement('div'); box.className = 'var';
  const lab = document.createElement('span'); lab.className = 'vlabel'; lab.textContent = '변화'; box.appendChild(lab);
  let x = start; let first = true;
  while (x) {
    if (x.mover === 'cho' || first) { const num = document.createElement('span'); num.className = 'muted'; num.textContent = ' ' + moveNo(x) + (x.mover === 'cho' ? '.' : '…') + ' '; box.appendChild(num); }
    box.appendChild(moveSpan(x)); first = false;
    if (depth < 3) for (const v of x.children.slice(1)) renderVariation(v, box, depth + 1);
    x = x.children[0];
  }
  container.appendChild(box);
}
function renderMoves() {
  const box = $('moveList'); box.innerHTML = '';
  let row = null; let n = S.root;
  if (!n.children.length) { box.innerHTML = '<div class="muted">판에서 기물을 눌러 수를 두세요.</div>'; }
  while (n.children.length) {
    const main = n.children[0];
    if (!row || main.mover === 'cho') {
      row = document.createElement('div'); row.className = 'mrow';
      const num = document.createElement('span'); num.className = 'mnum'; num.textContent = moveNo(main) + (main.mover === 'cho' ? '.' : '…'); row.appendChild(num);
      box.appendChild(row);
    }
    row.appendChild(moveSpan(main));
    if (n.children.length > 1) { for (const v of n.children.slice(1)) renderVariation(v, box, 1); row = null; }
    n = main;
  }
  const cur = box.querySelector('.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  $('comment').value = S.cur.comment || '';
  $('btnPromote').hidden = onMainline(S.cur);
  $('comment').disabled = !S.cur.parent;
}
function renderGraph() {
  const svg = $('graph'); svg.innerHTML = '';
  const nodes = viewLine(); const N = Math.max(nodes.length - 1, 1);
  const W = 400, H = 120, clamp = 400;
  const X = (i) => 6 + (i / N) * (W - 12), Y = (v) => H / 2 - (Math.max(-clamp, Math.min(clamp, v)) / clamp) * (H / 2 - 8);
  svgEl('rect', { x: 0, y: 0, width: W, height: H / 2, fill: '#eaf1fb' }, svg);
  svgEl('rect', { x: 0, y: H / 2, width: W, height: H / 2, fill: '#fbeceb' }, svg);
  svgEl('line', { x1: 0, y1: H / 2, x2: W, y2: H / 2, stroke: '#bbb', 'stroke-width': 1 }, svg);
  const pts = []; nodes.forEach((n, i) => { if (n.evalCho != null) pts.push([X(i), Y(n.evalCho), n, i]); });
  if (pts.length > 1) svgEl('polyline', { points: pts.map((p) => p[0] + ',' + p[1]).join(' '), fill: 'none', stroke: '#333', 'stroke-width': 1.6, 'vector-effect': 'non-scaling-stroke' }, svg);
  for (const [x, y, n] of pts) {
    if (n.grade && n.mover === S.mySide && n.grade !== 'best' && n.grade !== 'good') {
      svgEl('circle', { cx: x, cy: y, r: 3.5, fill: getComputedStyle(document.documentElement).getPropertyValue('--' + GRADE[n.grade].c).trim() || '#e0782f' }, svg);
    }
  }
  const ci = nodes.indexOf(S.cur);
  if (ci >= 0) svgEl('line', { x1: X(ci), y1: 0, x2: X(ci), y2: H, stroke: '#e0a800', 'stroke-width': 2, 'vector-effect': 'non-scaling-stroke' }, svg);
  svg.onclick = (ev) => {
    const r = svg.getBoundingClientRect(); const fx = (ev.clientX - r.left) / r.width * W;
    const i = Math.max(0, Math.min(nodes.length - 1, Math.round((fx - 6) / (W - 12) * N)));
    goTo(nodes[i]);
  };
}
function renderReview() {
  const mine = viewLine().slice(1).filter((n) => n.mover === S.mySide);
  const graded = mine.filter((n) => n.grade);
  const box = $('reviewSummary'), qb = $('quizBox'); qb.innerHTML = '';
  if (!graded.length) { box.textContent = '대국을 두면 내 수의 점수가 여기에 모입니다.'; return; }
  const cnt = {}; graded.forEach((n) => { cnt[n.grade] = (cnt[n.grade] || 0) + 1; });
  const avg = Math.round(graded.reduce((a, n) => a + n.loss, 0) / graded.length);
  box.innerHTML = '내 수 ' + graded.length + '개 · 평균 손실 <b>' + avg + '점</b> · ' +
    Object.keys(GRADE).filter((k) => cnt[k]).map((k) => GRADE[k].t + ' ' + cnt[k]).join(' · ');
  const bad = graded.filter((n) => n.grade === 'inacc' || n.grade === 'mist' || n.grade === 'blun');
  if (!bad.length) { const d = document.createElement('div'); d.className = 'muted'; d.textContent = '아쉬운 수가 없습니다. 좋습니다!'; qb.appendChild(d); }
  for (const n of bad) {
    const it = document.createElement('div'); it.className = 'qitem';
    it.innerHTML = `<span class="lbl">${moveNo(n)}수 ${n.kor} <b>${GRADE[n.grade].t} −${n.loss}</b></span>`;
    const btn = document.createElement('button'); btn.className = 'small'; btn.textContent = S.quiz && S.quiz.node === n ? '푸는 중' : '다시 풀기';
    btn.addEventListener('click', () => startQuiz(n));
    const wb = document.createElement('button'); wb.className = 'small why'; wb.textContent = '왜?'; wb.title = '이 수가 왜 아쉬운지 설명';
    wb.addEventListener('click', () => explainMove(n.parent, n.uci, 'played'));
    const bx = document.createElement('span'); bx.className = 'qbtns'; bx.appendChild(wb); bx.appendChild(btn);
    it.appendChild(bx); qb.appendChild(it);
  }
  if (S.quiz) { const ex = document.createElement('button'); ex.textContent = '복습 그만하기'; ex.addEventListener('click', endQuiz); qb.appendChild(ex); }
}
function renderAll() { renderBoard(); renderEvalBar(); renderStatus(); renderRec(); renderMoves(); renderGraph(); renderReview(); }

// ───────────────────────── 복습 퀴즈 ─────────────────────────
function startQuiz(n) {
  S.quiz = { node: n, tries: 0 }; S.cur = n.parent; S.sel = null; S.hintStage = 0; S.pendingAI = null;
  toast(moveNo(n) + '수 장면 — 실제로 둔 수는 ' + n.kor + '. 더 좋은 수를 찾아보세요', 3000);
  renderAll(); think();
}
function endQuiz() { const q = S.quiz; S.quiz = null; if (q) goTo(q.node); }
function quizAttempt(uci) {
  const q = S.quiz, p = q.node.parent; const lines = (p.analysis && p.analysis.lines) || [];
  if (!lines.length) { toast('분석이 끝날 때까지 잠깐만요'); return; }
  const sgn = stmOf(p.fen) === 'cho' ? 1 : -1; const best = lines[0].cho * sgn;
  const hit = lines.find((l) => l.move === uci); const k = korMove(p.fen, uci);
  q.tries++;
  if (hit && best - hit.cho * sgn <= 15) {
    toast('정답! ' + k + (hit.move === lines[0].move ? ' (AI 1순위)' : ' (손실 ' + Math.round(best - hit.cho * sgn) + '점)'), 2600);
    S.quiz = null; S.hintStage = 2;
    // 정답 수를 변화로 기보에 남김
    let child = p.children.find((c) => c.uci === uci);
    if (!child) { const b = new FF.Board('janggi', p.fen); b.push(uci); child = newNode(p, uci, b.fen()); b.delete(); p.children.push(child); }
    goTo(child); autosave();
  } else if (q.tries >= 2) {
    toast(k + ' — 아쉽네요. AI 1순위는 ' + korMove(p.fen, lines[0].move) + ' (화살표 참고)', 3200);
    S.hintStage = 2; S.quiz = null; renderAll();
  } else {
    toast(k + ' — 아직입니다. 한 번 더! (힌트 버튼도 됩니다)', 2200);
  }
}

// ───────────────────────── 기보 저장·불러오기 ─────────────────────────
function gameMeta() {
  return { app: 'AI 장기 공부방', version: 1, date: new Date().toISOString(), han: S.han, cho: S.cho, mySide: S.mySide, oppMode: S.oppMode, startFen: S.root.fen, tree: serializeTree(S.root) };
}
function autosave() { try { localStorage.setItem(LS_AUTOSAVE, JSON.stringify(gameMeta())); } catch (e) { /* ignore */ } }
function kiboText() {
  const m = gameMeta(); const d = new Date();
  const L = [];
  L.push('[장기 기보] ' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'));
  const nm = (side, key) => key ? SETUP_NAME[key] + '(' + SETUP_ALIAS[key] + ')' : '';
  L.push('초: ' + (S.mySide === 'cho' ? '나' : '상대') + ' ' + nm('cho', S.cho) + '  /  한: ' + (S.mySide === 'han' ? '나' : '상대') + ' ' + nm('han', S.han) + (relation(S.han, S.cho) ? '  — ' + relation(S.han, S.cho) : ''));
  L.push('시작 FEN: ' + S.root.fen);
  L.push('');
  const tag = (n) => n.kor + (n.grade && n.grade !== 'best' && n.grade !== 'good' ? '(' + GRADE[n.grade].t + ')' : '') + (n.comment ? ' {' + n.comment.replace(/\s+/g, ' ') + '}' : '');
  const varText = (start) => { const out = []; let x = start; let first = true; while (x) { if (x.mover === 'cho' || first) out.push(moveNo(x) + (x.mover === 'cho' ? '.' : '…')); out.push(tag(x)); first = false; x = x.children[0]; } return '(변화: ' + out.join(' ') + ')'; };
  let n = S.root; let line = '';
  while (n.children.length) {
    const c = n.children[0];
    if (c.mover === 'cho') { if (line) L.push(line); line = moveNo(c) + '. ' + tag(c); } else line += (line ? '  ' : moveNo(c) + '… ') + tag(c);
    if (n.children.length > 1) { L.push(line); line = ''; for (const v of n.children.slice(1)) L.push('    ' + varText(v)); }
    n = c;
  }
  if (line) L.push(line);
  const info = nodeInfo(n);
  if (info.over) L.push('결과: ' + (info.result === '1-0' ? '초 승리' : info.result === '0-1' ? '한 승리' : '무승부'));
  L.push('');
  L.push('UCI: ' + mainlineFrom(S.root).map((x) => x.uci).join(' '));
  return { text: L.join('\n'), meta: m };
}
async function saveFile() {
  const { text, meta } = kiboText();
  const body = text + '\n\n---- 아래는 다시 불러오기용 데이터입니다 ----\n' + JSON.stringify(meta);
  const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
  const d = new Date();
  const name = '장기기보_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '_' + String(d.getHours()).padStart(2, '0') + String(d.getMinutes()).padStart(2, '0') + '.txt';
  // 크롬·엣지: 저장 위치와 이름을 고르는 창
  if (window.showSaveFilePicker) {
    try {
      const h = await window.showSaveFilePicker({ suggestedName: name, types: [{ description: '장기 기보', accept: { 'text/plain': ['.txt'] } }] });
      const w = await h.createWritable(); await w.write(blob); await w.close();
      toast('기보를 저장했습니다'); return;
    } catch (e) { if (e && e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.download = name;
  a.href = URL.createObjectURL(blob); document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  toast('기보를 내려받았습니다 (다운로드 폴더)');
}
function loadMeta(meta) {
  S.han = meta.han || null; S.cho = meta.cho || null; S.mySide = meta.mySide || 'cho'; S.oppMode = meta.oppMode || 'ai';
  syncOppRadios();
  startGame(meta.startFen, { tree: meta.tree || [] });
}
function loadFile(file) {
  const r = new FileReader();
  r.onload = () => {
    const txt = String(r.result); let meta = null;
    try { const i = txt.indexOf('{"app"'); meta = JSON.parse(i >= 0 ? txt.slice(i) : txt); } catch (e) { meta = null; }
    if (!meta || !meta.startFen) { toast('이 파일에서 기보를 읽지 못했습니다'); return; }
    loadMeta(meta); toast('기보를 불러왔습니다');
  };
  r.readAsText(file, 'utf-8');
}

// ───────────────────────── 포진 정하기 ─────────────────────────
const SETUP_UI = { side: 'cho', han: 'wen', cho: 'oru', opp: 'ai' };
function miniRow(side, key, flip) {
  const row = SETUP[side][key]; const svg = svgEl('svg', { viewBox: '0 0 270 44' });
  // 아래에 기보 좌표 줄 번호 (한 카드는 한 쪽에서 본 모양이라 9→1 순서로 보임)
  for (let fi = 0; fi < 9; fi++) { const t = svgEl('text', { x: 15 + (flip ? 8 - fi : fi) * 30, y: 42, 'text-anchor': 'middle', 'font-size': 9, fill: '#a08a60' }, svg); t.textContent = fi + 1; }
  let f = 0; const cells = [];
  for (const ch of row) { if (ch >= '0' && ch <= '9') { f += +ch; } else { cells.push([f, ch]); f++; } }
  svgEl('line', { x1: 15, y1: 17, x2: 255, y2: 17, stroke: '#c9b083', 'stroke-width': 1 }, svg);
  for (const [fi, ch] of cells) {
    const col = flip ? 8 - fi : fi; const x = 15 + col * 30;
    if (ch.toLowerCase() === 'b') svgEl('rect', { x: x - 15, y: 1, width: 30, height: 32, rx: 6, fill: '#ffe9a6' }, svg);
    svgEl('image', { href: 'pieces/' + (side === 'cho' ? 'blue_' : 'red_') + PIECE_IMG[ch.toLowerCase()] + '.svg', x: x - 14, y: 3, width: 28, height: 28 }, svg);
  }
  return svg;
}
function renderSetup() {
  const U = SETUP_UI; const flip = U.side === 'han';
  document.querySelectorAll('#segSide button').forEach((b) => b.classList.toggle('on', b.dataset.v === U.side));
  $('hanWho').textContent = U.side === 'han' ? '(나)' : '(상대 · 먼저 차림 · 상대 쪽에서 본 모양)';
  $('choWho').textContent = U.side === 'cho' ? '(나)' : '(상대 · 상대 쪽에서 본 모양)';
  for (const side of ['han', 'cho']) {
    const box = $(side + 'Cards'); box.innerHTML = '';
    for (const key of SETUP_KEYS) {
      const c = document.createElement('button'); c.className = 'scard' + (U[side] === key ? ' on' : '');
      c.innerHTML = `<div class="nm">${SETUP_ALIAS[key]} · ${SETUP_NAME[key]}</div><div class="sub">${SETUP_ORDER[key]} (자기 쪽 왼쪽부터) · 상 ${elephantFiles(side, key).join('·')}열</div>`;
      c.appendChild(miniRow(side, key, side === 'han')); // 각자 자기 자리에서 본 모양 (카카오 장기와 같음)
      c.addEventListener('click', () => { U[side] = key; autoMatch(side); renderSetup(); });
      box.appendChild(c);
    }
  }
  const svg = $('setupPreview'); svg.setAttribute('viewBox', '0 0 560 620'); svg.innerHTML = '';
  const keep = S.flip; S.flip = flip; drawGrid(svg); drawPieces(svg, startFen(U.han, U.cho), 52); S.flip = keep;
  const rel = relation(U.han, U.cho);
  $('pairName').textContent = (rel ? rel + ' · ' : '') + '한 ' + SETUP_ALIAS[U.han] + ' / 초 ' + SETUP_ALIAS[U.cho];
  const ev = SETUP_EVAL[U.han][U.cho];
  const mine = U.side === 'cho' ? ev : -ev;
  $('pairEval').textContent = 'AI 출발 평가 ' + fmtEval(ev) + ' (초 기준) — 내 입장에서 ' + (Math.abs(mine) <= 15 ? '사실상 호각' : mine > 0 ? '유리한 편' : '불리한 편') + ' · 깊이 24 분석';
  const hasBook = BOOK_LINES.some((L) => (L.han === U.han && L.cho === U.cho) || (MIRROR_SETUP[L.han] === U.han && MIRROR_SETUP[L.cho] === U.cho));
  const L = BOOK_LINES.find((x) => (x.han === U.han && x.cho === U.cho) || (MIRROR_SETUP[x.han] === U.han && MIRROR_SETUP[x.cho] === U.cho));
  $('pairBook').textContent = hasBook ? '교과서 정석 ' + L.id + '(' + L.name + ') 이 들어 있어 따라가며 공부할 수 있습니다.' : '이 조합은 교과서 정석이 없습니다 (AI 추천수로 공부).';
  document.querySelectorAll('input[name=oppModeSetup]').forEach((r) => { r.checked = r.value === U.opp; });
}
function autoMatch(changedSide) {
  const U = SETUP_UI; if (!$('chkAutoMat').checked) return;
  const me = U.side, opp = other(me);
  if (changedSide !== opp) return;
  const gu = (k) => k === 'wen' || k === 'oru';
  if (gu(U[opp]) && gu(U[me])) matchMat();
}
function matchMat() {
  const U = SETUP_UI;
  if (U.side === 'cho') U.cho = U.han === 'wen' ? 'oru' : U.han === 'oru' ? 'wen' : (U.cho === 'wen' || U.cho === 'oru' ? U.cho : 'oru');
  else U.han = U.cho === 'oru' ? 'wen' : U.cho === 'wen' ? 'oru' : (U.han === 'wen' || U.han === 'oru' ? U.han : 'wen');
}
function matchEot() {
  const U = SETUP_UI;
  if (U.side === 'cho') U.cho = U.han === 'wen' ? 'wen' : U.han === 'oru' ? 'oru' : 'wen';
  else U.han = U.cho === 'oru' ? 'oru' : U.cho === 'wen' ? 'wen' : 'wen';
}
function aiRecommend() {
  const U = SETUP_UI;
  const bestCho = (han) => SETUP_KEYS.reduce((a, k) => (SETUP_EVAL[han][k] > SETUP_EVAL[han][a] ? k : a), 'wen');
  if (U.side === 'cho') U.cho = bestCho(U.han);
  else { U.han = 'wen'; U.cho = bestCho('wen'); }
}
function openSetup() {
  SETUP_UI.side = S.mySide; SETUP_UI.han = S.han || 'wen'; SETUP_UI.cho = S.cho || 'oru'; SETUP_UI.opp = S.oppMode;
  $('fenInput').value = ''; renderSetup(); $('setupModal').hidden = false;
}
function startFromSetup() {
  const U = SETUP_UI; const fenTxt = $('fenInput').value.trim();
  const r = document.querySelector('input[name=oppModeSetup]:checked'); U.opp = r ? r.value : 'ai';
  S.mySide = U.side; S.oppMode = U.opp; syncOppRadios();
  let fen = startFen(U.han, U.cho); S.han = U.han; S.cho = U.cho;
  if (fenTxt) {
    if (FF.validateFen(fenTxt, 'janggi') !== 1) { toast('FEN이 올바르지 않습니다'); return; }
    fen = fenTxt; S.han = null; S.cho = null;
  }
  $('setupModal').hidden = true;
  startGame(fen);
}
function syncOppRadios() { document.querySelectorAll('input[name=oppMode]').forEach((r) => { r.checked = r.value === S.oppMode; }); $('aiOpts').style.display = S.oppMode === 'ai' ? '' : 'none'; }

// ───────────────────────── 이벤트 연결 ─────────────────────────
function bindUI() {
  $('btnNew').onclick = openSetup;
  $('setupCancel').onclick = () => { $('setupModal').hidden = true; };
  $('setupStart').onclick = startFromSetup;
  document.querySelectorAll('#segSide button').forEach((b) => b.addEventListener('click', () => {
    SETUP_UI.side = b.dataset.v;
    if ($('chkAutoMat').checked) matchMat();
    renderSetup();
  }));
  document.querySelectorAll('input[name=oppModeSetup]').forEach((r) => r.addEventListener('change', () => { SETUP_UI.opp = r.value; }));
  $('qMat').onclick = () => { matchMat(); renderSetup(); };
  $('qEot').onclick = () => { matchEot(); renderSetup(); };
  $('qAi').onclick = () => { aiRecommend(); renderSetup(); };

  $('navFirst').onclick = () => goTo(S.root);
  $('navPrev').onclick = () => goTo(S.cur.parent);
  $('navNext').onclick = () => goTo(S.cur.children[0]);
  $('navLast').onclick = () => { const m = mainlineFrom(S.cur); goTo(m.length ? m[m.length - 1] : S.cur); };
  $('btnFlip').onclick = () => { S.flip = !S.flip; renderBoard(); renderEvalBar(); };
  $('btnTakeback').onclick = takeback;
  $('btnPass').onclick = () => { const m = nodeInfo(S.cur).legal.find((u) => { const [a, b] = splitUci(u); return a === b; }); if (m) playMove(m); };
  $('btnHint').onclick = () => {
    if (!currentLines().length) { toast('분석 중입니다. 잠시 후 다시 눌러 주세요'); return; }
    S.hintStage = Math.min(2, S.hintStage + 1);
    toast(S.hintStage === 1 ? '보라색 동그라미 기물을 움직여 보세요' : '추천수를 보여 드립니다', 1500);
    renderAll();
  };
  $('btnAiMove').onclick = () => { S.pendingAI = S.cur; S.quiz = null; think(); };
  $('chkShowRec').checked = S.settings.showRec;
  $('chkShowRec').onchange = (e) => { S.settings.showRec = e.target.checked; saveSettings(); renderAll(); };
  document.querySelectorAll('input[name=oppMode]').forEach((r) => r.addEventListener('change', () => {
    S.oppMode = r.value; syncOppRadios(); autosave(); renderAll(); think();
  }));
  $('aiLevel').value = S.settings.aiLevel; $('aiLevelTxt').textContent = S.settings.aiLevel;
  $('aiLevel').oninput = (e) => { S.settings.aiLevel = +e.target.value; $('aiLevelTxt').textContent = e.target.value; saveSettings(); };
  $('aiVariety').value = String(S.settings.aiVariety);
  $('aiVariety').onchange = (e) => { S.settings.aiVariety = +e.target.value; saveSettings(); };
  $('comment').oninput = (e) => { if (S.cur.parent) { S.cur.comment = e.target.value; autosave(); } };
  $('btnSave').onclick = saveFile;
  $('btnPromote').onclick = () => promote(S.cur);
  $('btnLoad').onclick = () => $('fileLoad').click();
  $('fileLoad').onchange = (e) => { const f = e.target.files[0]; if (f) loadFile(f); e.target.value = ''; };
  $('btnCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(kiboText().text); toast('기보를 클립보드에 복사했습니다'); } catch (e) { toast('복사하지 못했습니다'); }
  };
  $('btnReview').onclick = async () => {
    if (!Engine.ready) return;
    const token = ++S.thinkToken; Engine.cancelAll();
    const line = viewLine();
    let i = 0;
    for (const n of line) {
      i++; if (token !== S.thinkToken) return;
      if (needsAnalysis(n, S.settings.depth, 1)) {
        setEngineState('전체 분석 ' + i + '/' + line.length);
        await analyzeNode(n, S.settings.depth, 1, false);
        renderMoves(); renderGraph(); renderReview();
      }
    }
    setEngineState('전체 분석 끝'); renderAll();
  };
  $('btnSettings').onclick = () => {
    const st = S.settings;
    $('setDepth').value = st.depth; $('setMultipv').value = st.multipv; $('setThreads').value = st.threads; $('setHash').value = st.hash;
    $('setAutoAnalyze').checked = st.autoAnalyze; $('setArrows').checked = st.arrows;
    $('settingsModal').hidden = false;
  };
  $('settingsClose').onclick = async () => {
    const st = S.settings; const oldT = st.threads, oldH = st.hash;
    st.depth = Math.max(8, Math.min(30, +$('setDepth').value || 16));
    st.multipv = Math.max(1, Math.min(5, +$('setMultipv').value || 3));
    st.threads = Math.max(1, Math.min(64, +$('setThreads').value || 4));
    st.hash = Math.max(16, Math.min(1024, +$('setHash').value || 256));
    st.autoAnalyze = $('setAutoAnalyze').checked; st.arrows = $('setArrows').checked;
    saveSettings(); $('settingsModal').hidden = true;
    if (Engine.ready && (oldT !== st.threads || oldH !== st.hash)) { setEngineState('엔진 설정 바꾸는 중…'); await Engine.setOptions(st.threads, st.hash); }
    renderAll(); think();
  };
  document.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')) return;
    if (!$('setupModal').hidden || !$('settingsModal').hidden) return;
    if (exKey(e)) return;
    if (e.key === 'ArrowLeft') { goTo(S.cur.parent); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { goTo(S.cur.children[0]); e.preventDefault(); }
    else if (e.key === 'Home') goTo(S.root);
    else if (e.key === 'End') { const m = mainlineFrom(S.cur); goTo(m.length ? m[m.length - 1] : S.cur); }
  });
  exBind();
}

// ───────────────────────── 시작 ─────────────────────────
async function main() {
  loadSettings();
  if (!localStorage.getItem(LS_SETTINGS)) S.settings.threads = Math.max(1, Math.min((navigator.hardwareConcurrency || 4) - 1, 16));
  while (!window.__ffishReady) await new Promise((r) => setTimeout(r, 30));
  FF = Module;
  buildBook();
  bindUI();
  // 자동 저장된 대국이 있으면 이어서, 없으면 포진 정하기부터
  let saved = null; try { saved = JSON.parse(localStorage.getItem(LS_AUTOSAVE) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.startFen) loadMeta(saved);
  else { S.han = 'wen'; S.cho = 'oru'; startGame(startFen('wen', 'oru')); openSetup(); }
  if (!self.crossOriginIsolated) {
    $('loadText').innerHTML = '엔진을 켜려면 이 폴더의 <b>장기공부방_실행.bat</b>(또는 serve.py)으로 열어야 합니다.<br>지금은 판과 기보 기능만 쓸 수 있습니다.';
    setTimeout(() => { $('loading').hidden = true; }, 4000);
    setEngineState('엔진 꺼짐 (실행기로 열어 주세요)');
    return;
  }
  try {
    await Engine.init();
    $('loading').hidden = true;
    $('foot').textContent = 'Fairy-Stockfish (pychess.org와 같은 브라우저 엔진) · NNUE ' + NNUE_NAME + ' · 스레드 ' + S.settings.threads + ' · ffish.js · 기물 그림: Leo Ha(Yeo123), GFDL';
    setEngineState('대기');
    renderAll(); think();
  } catch (e) {
    $('loadText').textContent = '엔진을 불러오지 못했습니다: ' + e;
    setEngineState('엔진 오류');
  }
}
window.addEventListener("load", main);
