/* '왜?' 설명 — AI가 그 수를 두는 이유를 엔진 수치로 찾아 보여 주기
 *  ① 한 수 쉬기 분석: 내가 가만히 있으면 상대가 무엇을 노리는가 (위협)
 *  ② 이 수의 노림: 상대가 가만히 있으면 이 수 다음에 무엇을 하는가 (후속 위협)
 *  ③ 예상 수순과 수순 끝 기물 손익
 *  ④ 판에서 달라지는 사실 (잡기·장군·기물 길·새 표적·피한 위험·궁성 접근·모양)
 *  ⑤ 다른 후보 / 내가 생각한 수와 비교, 판 위 수순 재생
 *  ⑥ Claude에게 해설을 부탁하는 글 복사
 */
'use strict';

const EX = { token: 0, data: null, timers: [] };
const EX_FLIP_DEPTH = 13;   // 한 수 쉬기 분석 깊이 상한 (전술 확인용이라 얕아도 충분)
const EX_REAL = 80;         // 이 점수 이상 차이 나면 '진짜 노림수'로 봄
const EX_PV = 10;           // 수순 손익을 볼 수 (반수)

// ───────────────────────── 작은 도우미 ─────────────────────────
const exInfoCache = new Map();
function bInfo(fen) {
  let v = exInfoCache.get(fen);
  if (v) return v;
  const b = new FF.Board('janggi', fen);
  v = { legal: b.legalMoves().split(' ').filter(Boolean), check: b.isCheck(), over: b.isGameOver(), result: b.result() };
  b.delete();
  if (exInfoCache.size > 600) exInfoCache.clear();
  exInfoCache.set(fen, v);
  return v;
}
function applyMove(fen, uci) {
  if (!fen || !uci) return null;
  const b = new FF.Board('janggi', fen); const ok = b.push(uci); const f = b.fen(); b.delete();
  return ok ? f : null;
}
// 차례만 바꾼 국면 (= 지금 둘 쪽이 '한 수 쉰' 국면). 장군 중이면 만들 수 없음
function flipFen(fen) {
  if (!fen || bInfo(fen).check) return null;
  const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w';
  const f = p.join(' ');
  try { return FF.validateFen(f, 'janggi') === 1 ? f : null; } catch (e) { return null; }
}
function isPass(uci) { const [a, b] = splitUci(uci || ''); return !!a && a === b; }
function passMove(fen) { return bInfo(fen).legal.find((m) => isPass(m)) || null; }
function sideOfPiece(p) { return p === p.toUpperCase() ? 'cho' : 'han'; }
function pieceKo(p) { return p === 'p' ? '병' : KO[p.toLowerCase()]; }
function pName(p, sq) { return p.toLowerCase() === 'k' ? sideName(sideOfPiece(p)) + ' 궁' : sideName(sideOfPiece(p)) + ' ' + kc(sq) + pieceKo(p); }
function cl2(v) { return Math.max(-2000, Math.min(2000, v)); }
function esc(t) { return String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

// 받침에 맞는 조사 (숫자는 읽는 소리 기준: 0영 1일 3삼 6육 7칠 8팔은 받침 있음, 1·7·8은 ㄹ받침)
function lastSound(word) {
  const w = String(word).replace(/[^가-힣0-9]+$/, '');
  const ch = w.slice(-1);
  if (!ch) return { bat: false, rieul: false };
  if (/[0-9]/.test(ch)) return { bat: '013678'.indexOf(ch) >= 0, rieul: '178'.indexOf(ch) >= 0 };
  const code = ch.charCodeAt(0) - 0xAC00; const jong = code % 28;
  return { bat: jong !== 0, rieul: jong === 8 };
}
function jo(word, pair) {
  const s = lastSound(word); const [a, b] = pair.split('/');
  if (pair === '으로/로') return s.bat && !s.rieul ? '으로' : '로';
  return s.bat ? a : b;
}
function josa(word, pair) { return word + jo(word, pair); }
// 기보 표기 강조 (「31포01×」)
function qm(fen, uci) { return '「' + korMove(fen, uci) + '」'; }
function qmHtml(fen, uci) { return '<span class="q ' + stmOf(fen) + '">' + esc(korMove(fen, uci)) + '</span>'; }
function qmJo(fen, uci, pair) { const k = korMove(fen, uci); return qm(fen, uci) + jo(k, pair); }
function qmHtmlJo(fen, uci, pair) { const k = korMove(fen, uci); return qmHtml(fen, uci) + jo(k, pair); }

// 둘 쪽의 수를 출발 칸별로 묶기 + 잡을 수 있는 칸
function moveMap(fen) {
  const info = bInfo(fen); const g = fenGrid(fen); const by = {}; const caps = {};
  for (const m of info.legal) {
    const [a, b] = splitUci(m); if (!a || a === b) continue;
    (by[a] = by[a] || []).push(b);
    if (g[b]) (caps[b] = caps[b] || []).push(a);
  }
  return { by, caps, g };
}
// 수순을 따라갈 때 양쪽이 잃는 기물
function materialAlong(fen, pv, n, side) {
  const b = new FF.Board('janggi', fen); const lost = { cho: [], han: [] }; let plies = 0;
  for (const m of (pv || []).slice(0, n)) {
    const [a, t] = splitUci(m); const cap = fenGrid(b.fen())[t];
    if (!b.push(m)) break;
    plies++;
    if (cap && a !== t) lost[sideOfPiece(cap)].push(cap);
  }
  b.delete();
  const val = (arr) => arr.reduce((s, p) => s + PIECE_VALUE[p.toLowerCase()], 0);
  return { net: val(lost[other(side)]) - val(lost[side]), lost, plies };
}
function lostText(mat) {
  const f = (arr) => arr.map((p) => pieceKo(p)).join('·');
  const parts = [];
  if (mat.lost.cho.length) parts.push('초가 ' + f(mat.lost.cho) + ' 잃음');
  if (mat.lost.han.length) parts.push('한이 ' + f(mat.lost.han) + ' 잃음');
  return parts.length ? parts.join(', ') : '잡히는 기물 없음';
}
function netText(net) { return net > 0 ? '+' + net : net < 0 ? '−' + (-net) : '±0'; }
function scoreText(v) { return fmtEval(v); }

// 수 하나를 말로 (잡기·장군)
function moveDesc(fen, uci) {
  const [a, b] = splitUci(uci); const g = fenGrid(fen);
  if (!a || a === b) return { text: '한수쉼', cap: null, check: false };
  const cap = g[b] || null; const after = applyMove(fen, uci);
  const check = !!after && bInfo(after).check;
  let text;
  if (cap) text = qmJo(fen, uci, '으로/로') + ' ' + josa(pName(cap, b), '을/를') + ' 잡는 수';
  else if (check) text = qmJo(fen, uci, '으로/로') + ' 장군을 부르는 수';
  else text = qm(fen, uci) + ' 수';
  return { text, cap, capSq: cap ? b : null, check };
}

// ───────────────────────── 판의 사실 비교 ─────────────────────────
function shapeOf(P, move) {
  const [mf, mt] = splitUci(move); const g = fenGrid(P); const p = g[mf];
  if (!p || mf === mt) return '';
  const X = sideOfPiece(p); const t = p.toLowerCase(); const A = sqParse(mf), B = sqParse(mt);
  const home = X === 'cho' ? 1 : 10; const pawn = X === 'cho' ? '졸' : '병';
  const Q = applyMove(P, move); const gq = Q ? fenGrid(Q) : {};
  if (t === 'c' && FILES[B.f] === 'e' && A.f !== B.f && Math.abs(B.r - home) <= 3) return '면포: 포를 가운데 줄로 옮겨 상대 궁을 정면에서 겨눕니다.';
  if (t === 'p' && A.r === B.r) {
    let s = josa(pawn, '을/를') + ' 옆으로 옮깁니다';
    // 비운 줄 맨 뒤에 내 차가 있고 그 사이가 비었으면 '차길 열기'
    const rook = X === 'cho' ? 'R' : 'r'; const step = X === 'cho' ? 1 : -1;
    if (gq[FILES[A.f] + home] === rook) {
      let clear = true; for (let r = home + step; r !== A.r; r += step) if (gq[FILES[A.f] + r]) clear = false;
      if (clear) s = josa(pawn, '을/를') + ' 옆으로 비켜 ' + kc(FILES[A.f] + home) + '차의 길을 엽니다';
    }
    const nb = [B.f - 1, B.f + 1].filter((f) => f >= 0 && f <= 8 && gq[FILES[f] + B.r] === p);
    if (nb.length) s += '. 옆 ' + josa(pawn, '과/와') + ' 나란히 붙어 서로 지키는 모양이 됩니다';
    return s + '.';
  }
  if (t === 'p') return pawn + ' 전진: 한 칸 나가 자리를 넓힙니다.';
  if (t === 'k') return '궁 자리 옮기기: 궁성 안에서 궁의 자리를 바꿉니다.';
  if (t === 'a') return '사 자리 옮기기: 궁을 지키는 사의 자리를 바꿉니다.';
  if ((t === 'n' || t === 'b') && A.r === home) return KO[t] + ' 나가기(전개): 첫 줄의 ' + josa(KO[t], '을/를') + ' 싸움터로 내보냅니다.';
  if (t === 'r' && A.r === home && B.r === home) return '차를 옆으로 옮겨 다른 줄을 맡깁니다.';
  if (t === 'r' && A.r === home) return '차 나가기: 첫 줄의 차를 앞으로 내보냅니다.';
  if (t === 'c' && Math.abs(A.r - home) <= 2 && A.r === B.r) return '포를 옆줄로 옮겨 겨누는 곳을 바꿉니다.';
  return '';
}
function palaceOf(side) { return side === 'han' ? ['d8', 'e8', 'f8', 'd9', 'e9', 'f9', 'd10', 'e10', 'f10'] : ['d1', 'e1', 'f1', 'd2', 'e2', 'f2', 'd3', 'e3', 'f3']; }
function palaceReach(mm, palace) {
  const s = new Set();
  for (const f in mm.by) { const p = mm.g[f]; if (p && 'ka'.indexOf(p.toLowerCase()) >= 0) continue; for (const t of mm.by[f]) if (palace.indexOf(t) >= 0) s.add(t); }
  return s.size;
}
// 잡히면 되잡을 수 있는가 (fen: 잡는 쪽 차례)
function recapturable(fen, from, sq) {
  const f2 = applyMove(fen, from + sq); if (!f2) return false;
  return bInfo(f2).legal.some((u) => { const [a, b] = splitUci(u); return b === sq && a !== b; });
}
function computeFacts(P, move) {
  const out = []; if (isPass(move)) return out;
  const X = stmOf(P), Y = other(X);
  const [mf, mt] = splitUci(move); const g = fenGrid(P); const pc = g[mf];
  const Q = applyMove(P, move); if (!Q) return out;
  const gq = fenGrid(Q);
  const fP = flipFen(P), fQ = flipFen(Q);
  const xB = moveMap(P), xA = fQ ? moveMap(fQ) : null, yB = fP ? moveMap(fP) : null, yA = moveMap(Q);
  const be = (S.book.get(fenKey(P)) || []).find((e) => e.move === move);
  if (be) out.push({ w: 1, k: 'book', t: '교과서 정석에 나오는 수입니다 (' + be.label + ').' });
  const sh = shapeOf(P, move); if (sh) out.push({ w: 2, k: 'shape', t: sh });
  if (g[mt]) out.push({ w: 10, k: 'cap', t: josa(pName(g[mt], mt), '을/를') + ' 잡습니다.' });
  if (bInfo(Q).check) out.push({ w: 9, k: 'check', t: '장군을 부릅니다.' });
  if (xA) {
    const b0 = (xB.by[mf] || []).length, a0 = (xA.by[mt] || []).length;
    if (a0 !== b0) out.push({ w: 3, k: 'mob', t: '옮긴 ' + pName(pc, mt) + ': 움직일 수 있는 칸 ' + b0 + ' → ' + a0 + (a0 > b0 ? ' (더 활발해짐)' : ' (덜 활발해짐)') });
    const ch = [];
    for (const sq in gq) {
      const p = gq[sq]; if (sideOfPiece(p) !== X || sq === mt || p.toLowerCase() === 'k') continue;
      const b = (xB.by[sq] || []).length, a = (xA.by[sq] || []).length;
      if (Math.abs(a - b) >= 3) ch.push({ d: a - b, t: pName(p, sq) + ': 움직일 수 있는 칸 ' + b + ' → ' + a + (a > b ? ' (길이 열림)' : ' (길이 막힘)') });
    }
    ch.sort((p, q) => Math.abs(q.d) - Math.abs(p.d)).slice(0, 3).forEach((c) => out.push({ w: c.d > 0 ? 6 : 4, k: c.d > 0 ? 'open' : 'close', t: c.t, d: c.d }));
    // 새로 노리는 상대 기물
    const tB = new Set(Object.keys(xB.caps));
    const nw = Object.keys(xA.caps).filter((sq) => !tB.has(sq) && gq[sq] && sideOfPiece(gq[sq]) === Y && gq[sq].toLowerCase() !== 'k');
    if (nw.length) {
      const txt = nw.map((sq) => pName(gq[sq], sq) + (recapturable(fQ, xA.caps[sq][0], sq) ? '(지켜져 있음)' : '(지키는 기물 없음)'));
      out.push({ w: nw.some((sq) => !recapturable(fQ, xA.caps[sq][0], sq)) ? 7 : 5, k: 'target', t: '새로 잡을 수 있게 된 상대 기물: ' + txt.join(', ') });
    }
    const pY = palaceOf(Y); const pb = palaceReach(xB, pY), pa = palaceReach(xA, pY);
    if (pa !== pb) out.push({ w: pa > pb ? 5 : 2, k: 'palace', t: '상대 궁성 안으로 들어갈 수 있는 칸 ' + pb + ' → ' + pa });
  }
  if (yB) {
    // 내 기물에 대한 위험: 옮긴 기물은 출발 칸 → 도착 칸으로 맞춰 봄
    const atkB = new Set(Object.keys(yB.caps).filter((sq) => g[sq] && sideOfPiece(g[sq]) === X));
    const atkA = new Set(Object.keys(yA.caps).filter((sq) => gq[sq] && sideOfPiece(gq[sq]) === X));
    const esc0 = [...atkB].filter((sq) => !atkA.has(sq === mf ? mt : sq) && g[sq].toLowerCase() !== 'k');
    if (esc0.length) out.push({ w: 8, k: 'escape', t: '위험에서 벗어난 내 기물: ' + esc0.map((sq) => pName(g[sq], sq)).join(', ') });
    const nd = [...atkA].filter((sq) => !atkB.has(sq === mt ? mf : sq) && gq[sq].toLowerCase() !== 'k');
    if (nd.length) {
      const txt = nd.map((sq) => { const prot = recapturable(Q, yA.caps[sq][0], sq); return pName(gq[sq], sq) + (prot ? '(지켜져 있음)' : '(지키는 기물 없음!)'); });
      out.push({ w: nd.some((sq) => !recapturable(Q, yA.caps[sq][0], sq)) ? 7 : 3, k: 'danger', t: '상대가 새로 잡을 수 있게 된 내 기물: ' + txt.join(', ') });
    }
    const ch = [];
    for (const sq in gq) {
      const p = gq[sq]; if (sideOfPiece(p) !== Y || p.toLowerCase() === 'k') continue;
      const b = (yB.by[sq] || []).length, a = (yA.by[sq] || []).length;
      if (b - a >= 3) ch.push({ d: b - a, t: '상대 ' + pName(p, sq) + ': 움직일 수 있는 칸 ' + b + ' → ' + a + ' (길을 막음)' });
    }
    ch.sort((p, q) => q.d - p.d).slice(0, 2).forEach((c) => out.push({ w: 5, k: 'restrict', t: c.t, d: c.d }));
    const pX = palaceOf(X); const qb = palaceReach(yB, pX), qa = palaceReach(yA, pX);
    if (qa < qb) out.push({ w: 4, k: 'guard', t: '상대가 내 궁성 안으로 들어올 수 있는 칸 ' + qb + ' → ' + qa + ' (궁 수비)' });
    else if (qa > qb) out.push({ w: 3, k: 'guard-', t: '상대가 내 궁성 안으로 들어올 수 있는 칸 ' + qb + ' → ' + qa + ' (주의)' });
  }
  return out.sort((a, b) => b.w - a.w);
}

// 이 수가 상대 노림수(T)에 어떻게 대응하는가
function parryOf(d, move, line) {
  const T = d.threat; if (!T || !T.real) return null;
  const t = T.line.move; const [tf, tt] = splitUci(t); const [mf, mt] = splitUci(move);
  const gP = fenGrid(d.P); const tp = gP[tf];
  const Q = applyMove(d.P, move); if (!Q) return null;
  const rp = line && line.pv[1];
  if (rp && splitUci(rp)[1] === mt && materialAlong(d.P, line.pv, EX_PV, d.X).net < 0) {
    return { how: 'hang', ok: false, text: '옮긴 ' + josa(pName(gP[mf], mt), '이/가') + ' 바로 ' + qmJo(Q, rp, '에/에') + ' 잡혀서 노림을 막지 못합니다' };
  }
  if (mt === tf) return { how: 'capture', ok: true, text: '노리던 ' + josa(pName(tp, tf), '을/를') + ' 먼저 잡아 없앱니다' };
  if (bInfo(Q).check) return { how: 'check', ok: true, text: '장군으로 먼저 몰아 그 수를 둘 틈을 주지 않습니다' };
  if (T.desc.cap && mf === tt) return { how: 'escape', ok: true, text: '노림받던 ' + josa(pName(gP[tt], tt), '을/를') + ' 피합니다' };
  if (bInfo(Q).legal.indexOf(t) < 0) {
    const between = (sq) => { const a = sqParse(tf), b = sqParse(tt), c = sqParse(sq); if (a.f === b.f && c.f === a.f) return (c.r - a.r) * (c.r - b.r) < 0; if (a.r === b.r && c.r === a.r) return (c.f - a.f) * (c.f - b.f) < 0; return false; };
    if (tp && tp.toLowerCase() === 'c' && between(mf)) return { how: 'block', ok: true, text: '포가 넘을 다리를 빼서 그 수를 못 두게 합니다' };
    if (between(mt)) return { how: 'block', ok: true, text: '사이를 막아 그 수를 못 두게 합니다' };
    return { how: 'block', ok: true, text: '그 수를 둘 수 없게 만듭니다' };
  }
  const reply = line && line.pv[1];
  if (reply && reply !== t) {
    if (T.desc.cap) {
      const after = applyMove(Q, t); const before = applyMove(T.fen, t);
      const nowProt = after && bInfo(after).legal.some((u) => splitUci(u)[1] === tt);
      const wasProt = before && bInfo(before).legal.some((u) => splitUci(u)[1] === tt);
      if (nowProt && !wasProt) return { how: 'defend', ok: true, text: '잡히면 되잡을 수 있게 지켜 둡니다' };
    }
    return { how: 'indirect', ok: true, text: '그 노림에 직접 대응하지는 않지만, 둔 뒤에는 상대의 최선이 그 수가 아닌 ' + qmJo(Q, reply, '으로/로') + ' 바뀝니다' };
  }
  return { how: 'none', ok: false, text: '그 노림을 막지 못합니다' };
}

// ───────────────────────── 엔진 계산 ─────────────────────────
async function exSearch(fen, depth, multipv, searchmoves) {
  const res = await Engine.search({ fen, depth, movetime: 30000, multipv: multipv || 1, searchmoves });
  if (!res) return null;
  return toLines(res, fen);
}
function exAlive(token) { return token === EX.token; }
function exAbort(token) {
  if (!exAlive(token) || !EX.data) return;
  EX.data.aborted = true; EX.data.busy = false; exRender();
}
async function explainMove(pNode, move, kind) {
  if (!pNode) return;
  if (!Engine.ready) { toast('엔진이 아직 준비되지 않았습니다'); return; }
  if (S.aiThinking) { toast('AI가 두는 중입니다. 잠시 후 다시 눌러 주세요'); return; }
  const pInfo = nodeInfo(pNode);
  if (pInfo.over) { toast('대국이 끝난 국면입니다'); return; }
  if (move && pInfo.legal.indexOf(move) < 0) return;
  if (S.preview || S.compare) { exitBoardModes(); renderBoard(); }
  const token = ++EX.token; S.thinkToken++; Engine.cancelAll();
  const P = pNode.fen, X = stmOf(P);
  const d = { pNode, P, move, kind, X, sX: X === 'cho' ? 1 : -1, busy: true, stage: 'AI 후보 계산 중 (1/4)', compare: null, pvs: {} };
  EX.data = d; exShow();
  const st = S.settings; const depth = st.depth; const dF = Math.min(depth, EX_FLIP_DEPTH);
  const step = (t) => { d.stage = t; exRender(); };
  // 1) 이 국면의 AI 후보 (최소 3개)
  if (needsAnalysis(pNode, depth, 3)) {
    const ok = await analyzeNode(pNode, depth, 3, false);
    if (!exAlive(token)) return; if (!ok) return exAbort(token);
    if (pNode === S.cur) { renderRec(); renderEvalBar(); }
  }
  d.lines = pNode.analysis.lines.slice(); d.depth = pNode.analysis.depth;
  if (!d.lines.length) return exAbort(token);
  if (!d.move) d.move = d.lines[0].move;
  d.kor = korMove(P, d.move);
  d.rank = d.lines.findIndex((l) => l.move === d.move) + 1;
  let lm = d.lines.find((l) => l.move === d.move);
  if (!lm) {
    step('이 수 계산 중 (1/4)');
    const r = await exSearch(P, depth, 1, d.move);
    if (!exAlive(token)) return; if (!r || !r.length) return exAbort(token);
    lm = r[0];
  }
  d.lm = lm; d.Q = applyMove(P, d.move);
  d.matM = materialAlong(P, lm.pv, EX_PV, X);
  const best = d.lines[0];
  // 2) 위협: 내가 한 수 쉬면 상대는?
  d.threat = null;
  const fP = isPass(d.move) ? null : flipFen(P);
  if (fP) {
    step('상대 노림수 확인 중 (2/4) — 내가 한 수 쉰다고 가정');
    const r = await exSearch(fP, dF, 1);
    if (!exAlive(token)) return; if (!r) return exAbort(token);
    if (r.length) {
      const size = Math.round((cl2(best.cho) - cl2(r[0].cho)) * d.sX);
      const desc = moveDesc(fP, r[0].move);
      d.threat = { fen: fP, line: r[0], size, desc, real: size >= EX_REAL && (!!desc.cap || desc.check || size >= 2 * EX_REAL) };
    }
  }
  // 3) 후속 노림: 상대가 한 수 쉬면 이 수 다음에 무엇을?
  d.follow = null;
  const fQ = d.Q && !bInfo(d.Q).over ? flipFen(d.Q) : null;
  if (fQ) {
    step('이 수의 노림 확인 중 (3/4) — 상대가 한 수 쉰다고 가정');
    const r = await exSearch(fQ, dF, 1);
    if (!exAlive(token)) return; if (!r) return exAbort(token);
    if (r.length) {
      const size = Math.round((cl2(r[0].cho) - cl2(lm.cho)) * d.sX);
      const desc = moveDesc(fQ, r[0].move);
      d.follow = { fen: fQ, line: r[0], size, desc, real: size >= EX_REAL && (!!desc.cap || desc.check || size >= 2 * EX_REAL) };
    }
  }
  step('판 비교 중 (4/4)');
  d.parry = parryOf(d, d.move, lm);
  d.facts = computeFacts(P, d.move);
  // 다른 후보: 내 수가 1순위가 아니면 1순위부터
  const alts = d.lines.filter((l) => l.move !== d.move).slice(0, d.rank === 1 ? 2 : 3);
  d.alts = alts.map((A) => exCompareLine(d, A));
  d.summary = exSummary(d);
  d.busy = false;
  exRender();
  think();
}
// 이 수 뒤 양쪽 기물이 움직일 수 있는 칸 합계 (활동성)
function mobTotals(P, move) {
  const Q = applyMove(P, move); if (!Q) return null;
  const fQ = flipFen(Q); const cnt = (fen) => bInfo(fen).legal.filter((m) => !isPass(m)).length;
  return { mine: fQ ? cnt(fQ) : null, opp: cnt(Q) };
}
// 후보 한 줄을 설명한 수와 견주기
function exCompareLine(d, A) {
  const diff = Math.round((cl2(d.lm.cho) - cl2(A.cho)) * d.sX); // + 이면 설명한 수가 나음
  const parry = parryOf(d, A.move, A);
  const mat = materialAlong(d.P, A.pv, EX_PV, d.X);
  const QA = applyMove(d.P, A.move); const reply = A.pv[1] || null;
  let reason = '', short = '';
  const mateFor = (l) => l.cho * d.sX >= 9000, mateAgainst = (l) => l.cho * d.sX <= -9000;
  if (Math.abs(diff) <= 15) reason = '점수가 거의 같습니다. 어느 쪽을 둬도 괜찮은 장면입니다.';
  else if (diff > 0 && mateFor(d.lm) && !mateFor(A)) { reason = '설명한 수는 외통(' + fmtEval(d.lm.cho) + ')으로 이어지지만, 이 수로는 외통이 보이지 않습니다.'; }
  else if (diff > 0 && mateAgainst(A) && !mateAgainst(d.lm)) { reason = '이 수를 두면 외통을 당합니다 (' + fmtEval(A.cho) + ').'; }
  else if (diff < 0 && mateFor(A) && !mateFor(d.lm)) { short = '외통(' + fmtEval(A.cho) + ')으로 이어집니다'; reason = '이 수는 외통(' + fmtEval(A.cho) + ')으로 이어집니다.'; }
  else if (diff < 0 && mateAgainst(d.lm) && !mateAgainst(A)) { short = '외통을 피합니다'; reason = '설명한 수를 두면 외통을 당하지만 (' + fmtEval(d.lm.cho) + '), 이 수는 피합니다.'; }
  else if (diff > 0) {
    const [, at] = splitUci(A.move); const moved = fenGrid(d.P)[splitUci(A.move)[0]];
    if (parry && !parry.ok) reason = '상대의 노림수(' + d.threat.desc.text + ')를 막지 못합니다' + (reply && QA ? ' — AI 예상 응수 ' + qm(QA, reply) : '') + '.';
    else if (reply && QA && splitUci(reply)[1] === at && mat.net < d.matM.net) reason = '옮긴 ' + josa(pName(moved, at), '이/가') + ' 바로 ' + qmJo(QA, reply, '에/에') + ' 잡힙니다 (수순 끝 기물 ' + (d.matM.net - mat.net) + '점 손해: ' + lostText(mat) + ').';
    else if (mat.net < d.matM.net) reason = '수순을 따라가면 기물로 ' + (d.matM.net - mat.net) + '점 손해를 봅니다 (' + lostText(mat) + ').';
    else {
      if (!d.mobM) d.mobM = mobTotals(d.P, d.move);
      const ma = mobTotals(d.P, A.move); const mm = d.mobM; const bits = [];
      if (ma && mm && ma.mine != null && mm.mine != null && mm.mine - ma.mine >= 3) bits.push('내 기물이 움직일 수 있는 칸이 ' + ma.mine + '개로 설명한 수(' + mm.mine + '개)보다 적고');
      if (ma && mm && ma.opp - mm.opp >= 3) bits.push('상대 기물은 ' + ma.opp + '칸으로 설명한 수 뒤(' + mm.opp + '칸)보다 자유롭습니다');
      const mob = bits.length ? ' 이 수 뒤에는 ' + bits.join(', ').replace(/적고$/, '적습니다') + '.' : '';
      if (d.follow && d.follow.real) reason = '기물 손익은 같지만, 설명한 수가 만드는 다음 노림(' + d.follow.desc.text + ')이 없습니다.' + mob;
      else reason = '기물 손익은 같고 자리(형세) 차이입니다.' + mob + ' 수순을 판에서 넘겨 보며 비교해 보세요.';
    }
  } else {
    // 이 후보가 설명한 수보다 좋은 이유
    const pm = d.parry; const [, mt] = splitUci(d.move); const rm = d.lm.pv[1];
    if (pm && !pm.ok && parry && parry.ok) { short = parry.how === 'indirect' ? '상대 노림수 ' + qmJo(d.threat.fen, d.threat.line.move, '이/가') + ' 통하지 않게 합니다' : parry.text; reason = '상대 노림수(' + d.threat.desc.text + ')에 대해 이 수는 ' + parry.text + '. 설명한 수는 ' + pm.text + '.'; }
    else if (rm && d.Q && splitUci(rm)[1] === mt && d.matM.net < mat.net) { short = '기물을 잃지 않아 수순 끝 기물이 ' + (mat.net - d.matM.net) + '점 더 낫습니다'; reason = '설명한 수는 옮긴 기물이 바로 ' + qmJo(d.Q, rm, '에/에') + ' 잡힙니다. 이 수는 수순 끝 기물이 ' + (mat.net - d.matM.net) + '점 더 낫습니다.'; }
    else if (mat.net > d.matM.net) { short = '수순 끝 기물이 ' + (mat.net - d.matM.net) + '점 더 낫습니다'; reason = '수순 끝 기물이 ' + (mat.net - d.matM.net) + '점 더 낫습니다 (설명한 수의 수순: ' + lostText(d.matM) + ', 이 수의 수순: ' + lostText(mat) + ').'; }
    else {
      short = '기물 손익은 같고 자리(형세)가 더 좋습니다';
      if (!d.mobM) d.mobM = mobTotals(d.P, d.move);
      const ma = mobTotals(d.P, A.move); const mm = d.mobM; const bits = [];
      if (ma && mm && ma.mine != null && mm.mine != null && ma.mine - mm.mine >= 3) bits.push('내 기물이 움직일 수 있는 칸 ' + ma.mine + '개 (설명한 수 뒤 ' + mm.mine + '개)');
      if (ma && mm && mm.opp - ma.opp >= 3) bits.push('상대 기물 ' + ma.opp + '칸 (설명한 수 뒤 ' + mm.opp + '칸)');
      reason = '기물 손익은 같고 자리(형세)가 ' + (-diff) + '점 더 좋습니다.' + (bits.length ? ' 이 수 뒤 활동성: ' + bits.join(', ') + '.' : '') + ' 수순을 판에서 넘겨 보며 비교해 보세요.';
    }
  }
  return { line: A, diff, parry, mat, reason, short };
}
function exSummary(d) {
  const S1 = []; const P = d.P, m = d.move; const g = fenGrid(P); const [mf, mt] = splitUci(m); const pc = g[mf];
  const qi = d.Q ? bInfo(d.Q) : null;
  if (qi && qi.over) {
    const r = qi.result; S1.push('이 수로 대국이 끝납니다 (' + (r === '1-0' ? '초 승리' : r === '0-1' ? '한 승리' : '무승부') + ').');
  } else if (isPass(m)) {
    S1.push('한수쉼 — 움직여서 더 좋아지는 수가 없을 때 차례만 넘기는 수입니다.');
  } else if (bInfo(P).check) {
    const how = pc.toLowerCase() === 'k' ? '궁을 피한' : g[mt] ? '장군 부른 기물을 잡은' : '사이를 막아 받은';
    S1.push('장군을 받아 ' + how + ' 수입니다 (장군을 푸는 수 ' + bInfo(P).legal.length + '가지 중 하나).');
  } else {
    if (g[mt]) S1.push(josa(pName(g[mt], mt), '을/를') + ' 잡는 수입니다' + (d.matM.net !== PIECE_VALUE[g[mt].toLowerCase()] ? ' (수순 끝 기물 손익 ' + netText(d.matM.net) + ')' : '') + '.');
    // 요약에는 잡기·장군처럼 분명한 노림만 넣고, 조용한 노림은 ①에만 보여 줌
    const T = d.threat, tac = T && T.real && (T.desc.cap || T.desc.check);
    if (tac && d.parry && d.parry.ok) {
      S1.push('상대에게 ' + T.desc.text + '가 있었습니다 (가만히 두면 ' + T.size + '점 손해). 이 수는 ' + d.parry.text + '.');
    } else if (tac && d.parry) {
      S1.push('상대에게 ' + T.desc.text + '가 있었는데, 이 수는 ' + d.parry.text + '.');
    }
    const F = d.follow;
    if (F && F.real && (F.desc.cap || F.desc.check)) S1.push((S1.length ? '그리고 ' : '') + '다음에 ' + F.desc.text + '를 노립니다 (상대가 손을 빼면 +' + F.size + '점).');
    else if (F && F.real) S1.push((S1.length ? '그리고 ' : '') + '다음 수 ' + qmJo(F.fen, F.line.move, '을/를') + ' 준비합니다 (상대가 손을 빼면 +' + F.size + '점).');
    if (qi && qi.check && !g[mt]) S1.push('장군으로 상대를 몰아붙입니다.');
    if (!S1.length) {
      const f = (k) => d.facts.find((x) => x.k === k);
      const op = f('open'), rs = f('restrict'), pl = d.facts.find((x) => x.k === 'palace' && x.w >= 5), gd = f('guard'), sh = f('shape');
      if (op) S1.push('내 기물의 길을 여는 수입니다 — ' + op.t.replace(/ \(길이 열림\)/, '') + '.');
      else if (rs) S1.push('상대 기물의 길을 막는 수입니다 — ' + rs.t.replace(/ \(길을 막음\)/, '').replace(/^상대 /, '') + '.');
      else if (pl) S1.push('상대 궁성 쪽으로 공격 길을 넓히는 수입니다.');
      else if (gd) S1.push('내 궁성을 단단히 하는 수입니다.');
      else if (sh) S1.push('자리를 다지는 수입니다 — ' + sh.t);
      else S1.push('당장 잡거나 노리는 것은 없고, 자리를 다지는 수입니다.');
    }
  }
  const mv = d.lm.cho * d.sX;
  if (!(qi && qi.over) && mv >= 9000) S1.push('이 수로 외통이 보입니다 (' + fmtEval(d.lm.cho) + ').');
  else if (!(qi && qi.over) && mv <= -9000) S1.push(d.rank === 1 ? '어떻게 둬도 외통을 피하기 어려운 장면이라, 가장 오래 버티는 수입니다 (' + fmtEval(d.lm.cho) + ').' : '이 수를 두면 외통을 당합니다 (' + fmtEval(d.lm.cho) + ').');
  // 다른 후보와의 차이
  const best = d.lines[0];
  if (Math.abs(mv) >= 9000) { /* 외통 장면은 점수 차 대신 외통 수로 말함 */ }
  else if (d.rank === 1 && d.lines[1]) {
    const mg = Math.round((cl2(best.cho) - cl2(d.lines[1].cho)) * d.sX);
    if (mg >= 80) S1.push('2순위 ' + qm(P, d.lines[1].move) + '보다 ' + mg + '점 높아, 이 장면에서는 사실상 이 수뿐입니다.');
    else if (mg <= 15) S1.push('2순위 ' + qmJo(P, d.lines[1].move, '과/와') + ' 차이가 ' + mg + '점뿐이라, 취향대로 골라도 되는 장면입니다.');
  } else if (d.rank !== 1) {
    const loss = Math.round((cl2(best.cho) - cl2(d.lm.cho)) * d.sX);
    if (loss <= 15) S1.push('AI 1순위 ' + qmJo(P, best.move, '과/와') + ' 점수 차이가 ' + loss + '점뿐이라 충분히 좋은 수입니다.');
    else {
      const ab = d.alts.find((a) => a.line.move === best.move);
      S1.push('AI 1순위는 ' + qmJo(P, best.move, '으로/로') + ', 이 수보다 ' + loss + '점 좋습니다' + (ab && ab.short ? ' — 그 수는 ' + ab.short + '.' : '.'));
    }
  }
  return S1.join(' ');
}

// 내가 생각한 수와 비교
async function exCompareMove(u) {
  const d = EX.data; if (!d || d.busy) return;
  if (u === d.move) { toast('설명한 수와 같은 수입니다'); return; }
  if (S.aiThinking) { toast('AI가 두는 중입니다. 잠시 후 다시 해 주세요'); return; }
  const token = ++EX.token; S.thinkToken++; Engine.cancelAll();
  d.compare = { move: u, busy: true }; exRender();
  let line = d.lines.find((l) => l.move === u);
  if (!line) {
    const r = await exSearch(d.P, d.depth || S.settings.depth, 1, u);
    if (!exAlive(token)) return;
    if (!r || !r.length) { d.compare = null; exRender(); toast('계산이 중단되었습니다. 다시 눌러 주세요'); return; }
    line = r[0];
  }
  const c = exCompareLine(d, line);
  c.move = u; c.busy = false; c.facts = computeFacts(d.P, u).slice(0, 4);
  c.parryText = d.threat && d.threat.real ? (parryOf(d, u, line) || { text: '' }).text : '';
  d.compare = c; exRender();
  const el = document.getElementById('exMine'); if (el) el.scrollIntoView({ block: 'nearest' });
  think();
}

// ───────────────────────── 화면 ─────────────────────────
function exShow() { $('exCard').hidden = false; exRender(); $('exCard').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
function exClose() { exStopMinis(); EX.token++; EX.data = null; const c = $('exCard'); if (c) c.hidden = true; }
// ───────── 작은 장기판 (설명 카드 안에서 수순을 그림으로) ─────────
const MINI_PLY = 8;   // 작은 판에서 보여 줄 최대 반수
function miniSlot(d, key, fen0, moves, opts) {
  d.minis[key] = Object.assign({ fen0, moves: moves.slice(0, MINI_PLY) }, opts || {});
  return '<div class="mini" data-mini="' + key + '"></div>';
}
function exRow(boardHtml, textHtml) { return '<div class="exrow">' + boardHtml + '<div class="extext">' + textHtml + '</div></div>'; }
function miniArrow(svg, from, to, color, opacity, width, label, dashed) {
  const [x1, y1] = xy(from), [x2, y2] = xy(to);
  const g = svgEl('g', { opacity, 'pointer-events': 'none' }, svg);
  if (from === to) { // 한수쉼: 궁 둘레에 점선 고리
    svgEl('circle', { cx: x1, cy: y1, r: 34, fill: 'none', stroke: color, 'stroke-width': 7, 'stroke-dasharray': '10 8' }, g);
  } else {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); const ux = dx / L, uy = dy / L;
    const sx = x1 + ux * 14, sy = y1 + uy * 14, ex = x2 - ux * 22, ey = y2 - uy * 22;
    svgEl('line', { x1: sx, y1: sy, x2: ex, y2: ey, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-dasharray': dashed ? '14 10' : 'none' }, g);
    const hs = width * 1.7, px = -uy, py = ux;
    svgEl('polygon', { points: `${ex + ux * hs * 1.3},${ey + uy * hs * 1.3} ${ex - ux * hs * 0.5 + px * hs},${ey - uy * hs * 0.5 + py * hs} ${ex - ux * hs * 0.5 - px * hs},${ey - uy * hs * 0.5 - py * hs}`, fill: color }, g);
  }
  if (label) {
    const lx = from === to ? x1 + 26 : x1, ly = from === to ? y1 - 26 : y1;
    svgEl('circle', { cx: lx, cy: ly, r: 19, fill: color, stroke: '#fff', 'stroke-width': 3 }, g);
    const t = svgEl('text', { x: lx, y: ly + 9, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 800, fill: '#fff' }, g); t.textContent = label;
  }
}
function moveCaption(fen, uci) {
  const [a, b] = splitUci(uci); const g = fenGrid(fen); const side = sideName(stmOf(fen));
  if (a === b) return side + ' 한수쉼';
  const after = applyMove(fen, uci); let t = side + ' ' + korMove(fen, uci);
  if (g[b]) t += ' — ' + josa(pName(g[b], b), '을/를') + ' 잡음';
  if (after && bInfo(after).check) t += (g[b] ? ', ' : ' — ') + '장군';
  return t;
}
function mountMinis(d) {
  document.querySelectorAll('#exBody .mini').forEach((el) => {
    const spec = d.minis[el.dataset.mini]; if (!spec) return;
    const b = new FF.Board('janggi', spec.fen0); const fens = [spec.fen0], moves = [];
    for (const m of spec.moves) { if (!b.push(m)) break; fens.push(b.fen()); moves.push(m); }
    b.delete();
    const st = { spec, fens, moves, idx: 0, timer: null };
    el.innerHTML = '<svg class="minisvg" viewBox="0 0 560 620" role="img" aria-label="수순 그림"></svg>' +
      '<div class="minictl"><button data-a="first" title="처음">⏮</button><button data-a="prev" title="이전">◀</button>' +
      '<span class="minicnt"></span><button data-a="next" title="다음">▶</button>' +
      '<button data-a="play" class="play" title="자동으로 넘기기">재생</button><button data-a="big" title="큰 판에서 보기">⤢</button></div>' +
      '<div class="minicap"></div>';
    st.svg = el.querySelector('svg'); st.el = el;
    const stop = () => { if (st.timer) { clearInterval(st.timer); st.timer = null; } el.querySelector('.play').textContent = '재생'; };
    const go = (i) => { st.idx = Math.max(0, Math.min(st.moves.length, i)); miniRender(st); };
    el.querySelector('.minictl').addEventListener('click', (e) => {
      const a = e.target.closest('button'); if (!a) return;
      const act = a.dataset.a;
      if (act === 'first') { stop(); go(0); } else if (act === 'prev') { stop(); go(st.idx - 1); } else if (act === 'next') { stop(); go(st.idx + 1); }
      else if (act === 'play') {
        if (st.timer) { stop(); return; }
        if (st.idx >= st.moves.length) go(0);
        a.textContent = '멈춤';
        st.timer = setInterval(() => { if (st.idx >= st.moves.length) stop(); else go(st.idx + 1); }, 1100);
        EX.timers.push(st.timer);
      } else if (act === 'big') { stop(); openPreview({ fen0: spec.fen0, moves: st.moves, title: spec.title || '수순 보기' }); pvGo(st.idx); }
    });
    st.svg.addEventListener('click', () => { stop(); go(st.idx >= st.moves.length ? 0 : st.idx + 1); });
    miniRender(st);
  });
}
function miniRender(st) {
  const svg = st.svg; svg.innerHTML = ''; drawGrid(svg);
  const fen = st.fens[st.idx];
  const hl = st.idx > 0 ? st.moves[st.idx - 1] : st.spec.pre;
  if (hl) {
    const [fr, to] = splitUci(hl); const [fx, fy] = xy(fr), [tx, ty] = xy(to);
    if (fr !== to) { svgEl('circle', { cx: fx, cy: fy, r: 15, class: 'lastfrom' }, svg); svgEl('circle', { cx: tx, cy: ty, r: 31, class: st.idx > 0 ? 'lastto' : 'preto' }, svg); }
  }
  if (bInfo(fen).check) {
    const g = fenGrid(fen); const k = stmOf(fen) === 'cho' ? 'K' : 'k';
    for (const sq in g) if (g[sq] === k) { const [x, y] = xy(sq); svgEl('circle', { cx: x, cy: y, r: 34, class: 'checkring' }, svg); }
  }
  drawPieces(svg, fen, 54);
  // 다음 수 최대 3개를 번호 화살표로 (첫 화살표가 바로 다음 수)
  for (let k = 2; k >= 0; k--) {
    const i = st.idx + k; if (i >= st.moves.length) continue;
    const [a, b] = splitUci(st.moves[i]); const col = stmOf(st.fens[i]) === 'cho' ? '#1f5fbf' : '#c0392b';
    miniArrow(svg, a, b, col, k === 0 ? 0.92 : 0.5, k === 0 ? 12 : 8, String(i + 1), k > 0);
  }
  st.el.querySelector('.minicnt').textContent = st.idx + '/' + st.moves.length;
  const btn = (a) => st.el.querySelector('[data-a="' + a + '"]');
  btn('first').disabled = btn('prev').disabled = st.idx === 0;
  btn('next').disabled = st.idx >= st.moves.length;
  let cap;
  if (st.idx === 0) cap = '<span class="muted">' + esc(st.spec.cap0 || '시작') + '</span>' + (st.moves.length ? ' → 다음 <b>①</b> ' + esc(moveCaption(fen, st.moves[0])) : '');
  else {
    cap = '<b>' + st.idx + '.</b> ' + esc(moveCaption(st.fens[st.idx - 1], st.moves[st.idx - 1]));
    if (st.idx < st.moves.length) cap += '<br><span class="muted">다음 ' + (st.idx + 1) + '. ' + esc(moveCaption(fen, st.moves[st.idx])) + '</span>';
    else cap += '<br><span class="muted">수순 끝</span>';
  }
  st.el.querySelector('.minicap').innerHTML = cap;
}
function exStopMinis() { (EX.timers || []).forEach((t) => clearInterval(t)); EX.timers = []; }

function exRender() {
  exStopMinis();
  const d = EX.data; const body = $('exBody'); if (!d || !body) return;
  const head = d.kind === 'played' ? moveNo({ ply: d.pNode.ply + 1 }) + '수째 ' : d.rank ? '추천 ' + d.rank + '순위 ' : '추천수 ';
  $('exTitle').innerHTML = '왜? <small>' + head + sideName(d.X) + ' ' + (d.kor ? esc(d.kor) : '…') + '</small>';
  $('exCompare').disabled = d.busy || !!d.aborted || !d.lm;
  $('exClaude').disabled = d.busy || !!d.aborted || !d.lm;
  if (d.aborted) { body.innerHTML = '<div class="exprog">계산이 중단되었습니다 (판을 움직이면 멈춥니다). 버튼을 다시 눌러 주세요.</div>'; return; }
  if (d.busy) { body.innerHTML = '<div class="exprog"><span class="spin-sm"></span>' + esc(d.stage) + '</div>'; return; }
  const P = d.P, X = d.X; const h = [];
  d.pvs = {}; d.minis = {};
  const mk = korMove(P, d.move);
  h.push('<div class="exsum">' + esc(d.summary) + '</div>');
  const rk = d.rank ? 'AI ' + d.rank + '순위' : 'AI 후보 밖의 수';
  h.push('<div class="exmeta muted">이 수의 평가 ' + scoreText(d.lm.cho) + ' (초 기준) · ' + rk + ' · 깊이 ' + (d.lm.depth || d.depth) +
    ' · 작은 판: ▶로 한 수씩, 판을 눌러도 다음 수, ⤢는 큰 판</div>');
  // ① 위협
  if (!isPass(d.move)) {
    h.push('<div class="exsec"><h4>① 가만히 있으면? <span class="muted">— 내가 한 수 쉰다고 가정</span></h4>');
    if (bInfo(P).check) h.push('<div class="exline">장군을 받은 장면이라 이 비교는 하지 않습니다.</div>');
    else if (!d.threat) h.push('<div class="exline muted">계산하지 못했습니다.</div>');
    else {
      const T = d.threat; const t = [];
      t.push('<div class="exline">' + (T.real ? '<span class="bad-t">상대 노림수:</span> ' : '상대의 가장 좋은 수: ') + exMoveTextHtml(T.fen, T.line.move, T.desc) + '</div>');
      t.push('<div class="exline">가만히 두면 ' + (T.size >= 0 ? '<b>' + T.size + '점 손해</b>' : (-T.size) + '점 이득') + '</div>');
      if (!T.real) t.push('<div class="exline muted">큰 노림수는 없습니다 (이 정도 차이는 한 수의 값에 가깝습니다).</div>');
      else if (d.parry) t.push('<div class="exline">→ 이 수(' + qmHtml(P, d.move) + ')는 ' + (d.parry.ok ? '<span class="good-t">' : '<span class="bad-t">') + esc(d.parry.text) + '</span>.</div>');
      h.push(exRow(miniSlot(d, 'threat', T.fen, T.line.pv, { cap0: '지금 판에서 내가 한 수 쉬면', title: '내가 한 수 쉬면 — 상대 노림수' }), t.join('')));
    }
    h.push('</div>');
    // ② 후속 노림
    h.push('<div class="exsec"><h4>② 이 수의 노림 <span class="muted">— 상대가 한 수 쉰다고 가정</span></h4>');
    if (!d.follow) h.push('<div class="exline muted">' + (d.Q && bInfo(d.Q).check ? '장군을 부른 수라 이 비교는 하지 않습니다.' : '계산하지 못했습니다.') + '</div>');
    else {
      const F = d.follow; const t = [];
      t.push('<div class="exline">' + (F.real ? '<span class="good-t">다음 노림:</span> ' : '다음에 둘 만한 수: ') + exMoveTextHtml(F.fen, F.line.move, F.desc) + '</div>');
      t.push('<div class="exline">상대가 손을 빼면 ' + (F.size >= 0 ? '<b>+' + F.size + '점</b>' : F.size + '점') + '</div>');
      if (!F.real) t.push('<div class="exline muted">당장 큰 노림은 없습니다 — 자리를 다지는 수에 가깝습니다.</div>');
      else if (d.lm.pv[1]) t.push('<div class="exline">→ 그래서 상대의 AI 최선 응수는 ' + qmHtml(d.Q, d.lm.pv[1]) + '입니다 (③에서 확인).</div>');
      h.push(exRow(miniSlot(d, 'follow', F.fen, F.line.pv, { pre: d.move, cap0: mk + ' 뒤 상대가 한 수 쉬면', title: '이 수 다음 노림 — 상대가 한 수 쉬면' }), t.join('')));
    }
    h.push('</div>');
  }
  // ③ 예상 수순
  h.push('<div class="exsec"><h4>③ 예상 수순 <span class="muted">— 이 수와 AI 최선 응수</span></h4>');
  h.push(exRow(miniSlot(d, 'main', P, d.lm.pv, { cap0: '지금 판', title: '이 수의 예상 수순' }),
    '<div class="exline">수순 ' + Math.min(d.matM.plies, MINI_PLY) + '수를 작은 판으로 넘겨 보세요.</div>' +
    '<div class="exline">수순 끝까지 ' + esc(lostText(d.matM)) + '</div>' +
    '<div class="exline">' + sideName(X) + ' 기준 기물 손익 <b>' + netText(d.matM.net) + '</b></div>'));
  h.push('</div>');
  // ④ 사실
  if (d.facts.length) {
    h.push('<div class="exsec"><h4>④ 판에서 달라지는 것</h4><ul>');
    d.facts.slice(0, 8).forEach((f) => h.push('<li>' + esc(f.t) + '</li>'));
    h.push('</ul></div>');
  }
  // ⑤ 다른 후보
  if (d.alts.length) {
    h.push('<div class="exsec"><h4>⑤ 다른 후보와 비교</h4>');
    d.alts.forEach((a, i) => {
      const r = d.lines.indexOf(a.line) + 1;
      const t = '<div class="exline"><b>' + (r ? r + '순위' : '후보') + '</b> ' + qmHtml(P, a.line.move) + ' ' + scoreText(a.line.cho) +
        ' <span class="muted">(설명한 수보다 ' + (a.diff >= 0 ? '−' + a.diff : '+' + (-a.diff)) + ')</span></div><div class="exline">' + esc(a.reason) + '</div>';
      h.push('<div class="exalt">' + exRow(miniSlot(d, 'alt' + i, P, a.line.pv, { cap0: '지금 판', title: (r ? r + '순위 ' : '') + korMove(P, a.line.move) + ' 수순' }), t) + '</div>');
    });
    h.push('</div>');
  }
  // ⑥ 내가 생각한 수
  if (d.compare) {
    const c = d.compare;
    h.push('<div class="exsec" id="exMine"><h4>⑥ 내가 생각한 수</h4>');
    if (c.busy) h.push('<div class="exprog"><span class="spin-sm"></span>' + esc(korMove(P, c.move)) + ' 계산 중…</div>');
    else {
      const r = d.lines.findIndex((l) => l.move === c.move) + 1;
      const t = '<div class="exline"><b>' + qmHtml(P, c.move) + '</b> ' + scoreText(c.line.cho) + (r ? ' · AI ' + r + '순위' : ' · AI 후보 밖') +
        ' <span class="muted">(설명한 수보다 ' + (c.diff >= 0 ? '−' + c.diff : '+' + (-c.diff)) + '점)</span></div><div class="exline">' + esc(c.reason) + '</div>' +
        (c.parryText ? '<div class="exline">상대 노림수에 대해: ' + esc(c.parryText) + '.</div>' : '') +
        '<div class="exline muted">수순 끝 기물 손익 ' + netText(c.mat.net) + ' (' + esc(lostText(c.mat)) + ')</div>' +
        (c.facts.length ? '<ul>' + c.facts.map((f) => '<li>' + esc(f.t) + '</li>').join('') + '</ul>' : '');
      h.push('<div class="exalt mine">' + exRow(miniSlot(d, 'mine', P, c.line.pv, { cap0: '지금 판', title: '내가 생각한 수 ' + korMove(P, c.move) }), t) + '</div>');
    }
    h.push('</div>');
  }
  body.innerHTML = h.join('');
  mountMinis(d);
}
function exMoveTextHtml(fen, uci, desc) {
  const [, b] = splitUci(uci);
  if (desc.cap) return qmHtmlJo(fen, uci, '으로/로') + ' ' + esc(josa(pName(desc.cap, b), '을/를')) + ' 잡기';
  if (desc.check) return qmHtmlJo(fen, uci, '으로/로') + ' 장군';
  return qmHtml(fen, uci);
}

// ───────────────────────── 판 위 수순 보기 / 비교할 수 고르기 ─────────────────────────
function openPreview(spec) {
  const b = new FF.Board('janggi', spec.fen0); const fens = [spec.fen0], moves = [], kor = [];
  for (const m of spec.moves) { const f = b.fen(); const k = korMove(f, m); if (!b.push(m)) break; fens.push(b.fen()); moves.push(m); kor.push(k); }
  b.delete();
  S.compare = null; S.sel = null;
  S.preview = { fens, moves, kor, idx: 0, title: spec.title, note: spec.note || '' };
  renderBoard(); renderPvBar(); showBoard();
}
// 판이 화면 밖에 있으면 판이 보이도록 올림 (넓은 화면에서는 판이 고정되어 있어 그대로)
function showBoard() {
  const r = $('board').getBoundingClientRect();
  if (r.top < 0 || r.top > window.innerHeight * 0.5) window.scrollTo({ top: window.scrollY + r.top - 8, behavior: 'smooth' });
}
function exitBoardModes() {
  if (!S.preview && !S.compare) return;
  S.preview = null; S.compare = null;
  const bar = $('pvBar'); if (bar) bar.hidden = true;
}
function pvStep(dx) { const p = S.preview; if (!p) return; p.idx = Math.max(0, Math.min(p.moves.length, p.idx + dx)); renderBoard(); renderPvBar(); }
function pvGo(i) { const p = S.preview; if (!p) return; p.idx = i; renderBoard(); renderPvBar(); }
function renderPvBar() {
  const bar = $('pvBar');
  if (S.compare) {
    bar.hidden = false;
    $('pvTitle').textContent = '비교할 수를 판에서 두세요 (' + sideName(stmOf(S.compare.fen)) + ' 차례)';
    $('pvIdx').textContent = ''; ['pvFirst', 'pvPrev', 'pvNext'].forEach((id) => { $(id).hidden = true; });
    $('pvMoves').innerHTML = '<span class="note">설명한 수는 점선 화살표로 표시했습니다. 기물을 누르고 갈 곳을 누르면 바로 비교합니다.</span>';
    return;
  }
  const p = S.preview; if (!p) { bar.hidden = true; return; }
  bar.hidden = false; ['pvFirst', 'pvPrev', 'pvNext'].forEach((id) => { $(id).hidden = false; });
  $('pvTitle').textContent = p.title;
  $('pvIdx').textContent = p.idx + ' / ' + p.moves.length;
  $('pvPrev').disabled = p.idx === 0; $('pvFirst').disabled = p.idx === 0; $('pvNext').disabled = p.idx >= p.moves.length;
  const box = $('pvMoves'); box.innerHTML = '';
  const st = document.createElement('span'); st.textContent = '시작'; st.className = p.idx === 0 ? 'on' : ''; st.onclick = () => pvGo(0); box.appendChild(st);
  p.kor.forEach((k, i) => {
    const s = document.createElement('span');
    s.textContent = k; s.className = (isPass(p.moves[i]) ? 'pass ' : '') + stmOf(p.fens[i]) + (p.idx === i + 1 ? ' on' : '');
    s.onclick = () => pvGo(i + 1); box.appendChild(document.createTextNode(' ')); box.appendChild(s);
  });
  if (p.note) { const n = document.createElement('span'); n.className = 'note'; n.textContent = ' ' + p.note; box.appendChild(n); }
}
function renderBoardView() {
  const svg = $('board'); svg.setAttribute('viewBox', '0 0 560 620'); svg.innerHTML = '';
  svg.classList.add('previewing');
  drawGrid(svg);
  let fen, legal = [];
  if (S.preview) {
    const p = S.preview; fen = p.fens[p.idx];
    if (p.idx > 0) {
      const [fr, to] = splitUci(p.moves[p.idx - 1]); const [fx, fy] = xy(fr), [tx, ty] = xy(to);
      if (fr === to) svgEl('circle', { cx: tx, cy: ty, r: 33, class: 'passring' }, svg);
      else { svgEl('circle', { cx: fx, cy: fy, r: 13, class: 'lastfrom' }, svg); svgEl('circle', { cx: tx, cy: ty, r: 29, class: 'lastto' }, svg); }
    }
    if (bInfo(fen).check) {
      const g = fenGrid(fen); const k = stmOf(fen) === 'cho' ? 'K' : 'k';
      for (const sq in g) if (g[sq] === k) { const [x, y] = xy(sq); svgEl('circle', { cx: x, cy: y, r: 33, class: 'checkring' }, svg); }
    }
    drawPieces(svg, fen, 52);
    if (p.idx < p.moves.length) {
      const [a, b] = splitUci(p.moves[p.idx]); const col = stmOf(fen) === 'cho' ? '#1f5fbf' : '#c0392b';
      arrow(svg, a, b, col, 0.75, 8, String(p.idx + 1), true);
    }
  } else {
    const C = S.compare; fen = C.fen; legal = bInfo(fen).legal;
    drawPieces(svg, fen, 52);
    if (EX.data && EX.data.move) { const [a, b] = splitUci(EX.data.move); arrow(svg, a, b, '#8a5a00', 0.45, 6, '', true); }
    if (C.sel) {
      const [x, y] = xy(C.sel); svgEl('circle', { cx: x, cy: y, r: 29, class: 'selring' }, svg);
      const g = fenGrid(fen);
      for (const m of legal) {
        const [a, b] = splitUci(m); if (a !== C.sel || a === b) continue;
        const [dx, dy] = xy(b);
        if (g[b]) svgEl('circle', { cx: dx, cy: dy, r: 28, class: 'dest cap' }, svg);
        else svgEl('circle', { cx: dx, cy: dy, r: 10, class: 'dest' }, svg);
      }
    }
  }
  const hit = svgEl('g', {}, svg);
  for (let f = 0; f < 9; f++) for (let r = 1; r <= 10; r++) {
    const sq = FILES[f] + r; const [x, y] = xy(sq);
    const c = svgEl('circle', { cx: x, cy: y, r: 29, class: 'sq-hit', 'data-sq': sq }, hit);
    c.addEventListener('click', () => onSquareView(sq));
  }
}
function onSquareView(sq) {
  if (S.preview) { pvStep(1); return; }
  const C = S.compare; if (!C) return;
  const legal = bInfo(C.fen).legal;
  if (C.sel) {
    const m = legal.find((u) => { const [a, b] = splitUci(u); return a === C.sel && b === sq && a !== b; });
    if (m) { exitBoardModes(); renderBoard(); exCompareMove(m); return; }
  }
  const p = fenGrid(C.fen)[sq]; const stm = stmOf(C.fen);
  C.sel = p && ((p === p.toUpperCase()) === (stm === 'cho')) ? sq : null;
  renderBoard();
}
function startCompare() {
  const d = EX.data; if (!d || d.busy || !d.lm) return;
  if (S.aiThinking) { toast('AI가 두는 중입니다. 잠시 후 다시 해 주세요'); return; }
  S.preview = null; S.compare = { fen: d.P, sel: null };
  renderBoard(); renderPvBar(); showBoard();
}
function exKey(e) {
  if (S.preview) {
    if (e.key === 'ArrowLeft') pvStep(-1); else if (e.key === 'ArrowRight') pvStep(1);
    else if (e.key === 'Home') pvGo(0); else if (e.key === 'End') pvGo(S.preview.moves.length);
    else if (e.key === 'Escape') { exitBoardModes(); renderBoard(); } else return false;
    e.preventDefault(); return true;
  }
  if (S.compare && e.key === 'Escape') { exitBoardModes(); renderBoard(); e.preventDefault(); return true; }
  return false;
}

// ───────────────────────── Claude에게 해설 요청 ─────────────────────────
function textBoard(fen) {
  const g = fenGrid(fen); const L = ['    1 2 3 4 5 6 7 8 9'];
  for (let r = 10; r >= 1; r--) {
    let row = ' ' + ((11 - r) % 10) + '  ';
    for (let f = 0; f < 9; f++) row += (g[FILES[f] + r] || '.') + ' ';
    L.push(row.trimEnd());
  }
  return L.join('\n');
}
function historyText(node) {
  const path = pathTo(node).slice(1); const out = []; let line = '';
  path.forEach((n, i) => {
    if (n.mover === 'cho' || i === 0) { if (line) out.push(line); line = moveNo(n) + (n.mover === 'cho' ? '. ' : '… ') + n.kor; }
    else line += ' ' + n.kor;
  });
  if (line) out.push(line);
  return out.length ? out.join('  ') : '(첫 수 전)';
}
function claudePrompt(d) {
  const P = d.P; const L = [];
  L.push('한국 장기를 AI(Fairy-Stockfish)와 함께 공부하고 있습니다. 아래 장면에서 AI가 둔(또는 추천한) 수를 왜 두는지 설명해 주세요.');
  L.push('');
  if (S.han && S.cho) L.push('[상차림] 한 ' + SETUP_ALIAS[S.han] + '(' + SETUP_NAME[S.han] + ') / 초 ' + SETUP_ALIAS[S.cho] + '(' + SETUP_NAME[S.cho] + ')' + (relation(S.han, S.cho) ? ' — ' + relation(S.han, S.cho) : ''));
  L.push('[나] ' + sideName(S.mySide));
  L.push('[지금까지 수순] ' + historyText(d.pNode));
  L.push('[국면 FEN] ' + P);
  L.push('[판] 위쪽이 한(소문자), 아래쪽이 초(대문자). 줄 번호 1~0은 위에서부터, 칸 번호 1~9는 왼쪽부터 (기보 표기와 같음).');
  L.push('     K=궁 A=사 B=상 N=마 R=차 C=포 P=졸(한은 병), 점은 빈칸. ' + sideName(d.X) + ' 차례.');
  L.push(textBoard(P));
  L.push('');
  L.push('[설명할 수] ' + sideName(d.X) + ' ' + d.kor + ' (UCI ' + d.move + ') — 평가 ' + scoreText(d.lm.cho) + '(초 기준 센티폰), ' + (d.rank ? 'AI ' + d.rank + '순위' : 'AI 후보 밖') + ', 깊이 ' + (d.lm.depth || d.depth));
  L.push('[AI 후보]');
  d.lines.slice(0, 4).forEach((l, i) => L.push('  ' + (i + 1) + '. ' + korMove(P, l.move) + '  ' + scoreText(l.cho) + '  수순: ' + korLine(P, l.pv, 8).join(' ')));
  L.push('[엔진으로 확인한 근거]');
  if (d.threat) L.push('  - 내가 한 수 쉬면 상대 최선: ' + korMove(d.threat.fen, d.threat.line.move) + ' (가만히 두면 ' + d.threat.size + '점 손해' + (d.threat.real ? ', 노림수로 판단' : ', 큰 노림 아님') + ')' + (d.parry ? ' → 이 수는 ' + d.parry.text : ''));
  if (d.follow) L.push('  - 이 수 다음, 상대가 한 수 쉬면 내 최선: ' + korMove(d.follow.fen, d.follow.line.move) + ' (+' + d.follow.size + '점' + (d.follow.real ? ', 노림수로 판단' : ', 큰 노림 아님') + ')');
  L.push('  - 이 수의 예상 수순: ' + korLine(P, d.lm.pv, 10).join(' ') + ' (수순 끝 기물: ' + lostText(d.matM) + ')');
  d.facts.slice(0, 8).forEach((f) => L.push('  - ' + f.t));
  d.alts.forEach((a) => L.push('  - 대안 ' + korMove(P, a.line.move) + ' (' + scoreText(a.line.cho) + '): ' + a.reason));
  if (d.compare && !d.compare.busy) {
    const c = d.compare;
    L.push('[내가 생각한 수] ' + korMove(P, c.move) + ' (' + scoreText(c.line.cho) + ', 설명한 수보다 ' + (c.diff >= 0 ? c.diff + '점 낮음' : (-c.diff) + '점 높음') + ')  수순: ' + korLine(P, c.line.pv, 8).join(' '));
    L.push('  - ' + c.reason);
  }
  L.push('[자동 요약] ' + d.summary);
  L.push('');
  L.push('[부탁]');
  L.push('1) 이 수의 목적을 한두 문장으로 설명해 주세요.');
  L.push('2) 다른 후보' + (d.compare ? '(특히 제가 생각한 수)' : '') + '보다 나은 이유를 수순을 짚어 가며 설명해 주세요.');
  L.push('3) 비슷한 장면에서 기억해 둘 원칙 한 가지를 알려 주세요.');
  L.push('엔진 수치와 수순을 근거로 삼고, 확실하지 않은 부분은 추측이라고 밝혀 주세요. 기보 표기는 위 표기법(예: 79졸78)을 그대로 써 주세요.');
  return L.join('\n');
}
async function copyClaude() {
  const d = EX.data; if (!d || d.busy || !d.lm) return;
  const txt = claudePrompt(d);
  let ok = false;
  try { await navigator.clipboard.writeText(txt); ok = true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select();
    try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove();
  }
  toast(ok ? '해설 요청 글을 복사했습니다 — Claude 대화창에 붙여넣으세요' : '복사하지 못했습니다', 2600);
  EX.lastPrompt = txt;
}

// ───────────────────────── 버튼 연결 ─────────────────────────
function exBind() {
  $('btnWhyLast').onclick = () => { const n = S.cur; if (!n.parent) { toast('아직 둔 수가 없습니다'); return; } explainMove(n.parent, n.uci, 'played'); };
  $('btnWhyBest').onclick = () => explainMove(S.cur, null, 'rec');
  $('exClose').onclick = () => { exitBoardModes(); exClose(); renderBoard(); };
  $('exCompare').onclick = startCompare;
  $('exClaude').onclick = copyClaude;
  $('exBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pv]'); if (!b || !EX.data) return;
    const spec = EX.data.pvs[b.dataset.pv]; if (spec) openPreview(spec);
  });
  $('pvFirst').onclick = () => pvGo(0);
  $('pvPrev').onclick = () => pvStep(-1);
  $('pvNext').onclick = () => pvStep(1);
  $('pvClose').onclick = () => { exitBoardModes(); renderBoard(); };
}
