/* 대국: 코치가 곁에서 묻고(미리 확인), 끝나면 가장 큰 실수 세 장면만 되짚는다 */
'use strict';
const COACH = { full: ['꼼꼼히', '노림을 알려 주고, 큰 실수는 두기 전에 말려 줘요'], light: ['조용히', '묻기 전에는 말하지 않고, 끝나고 되짚어 줘요'], off: ['없이', '힌트도 없이 실전처럼 둬요'] };
const Play = {
  cfg: null, G: null,
  setup() {
    const main = $('#main'); main.className = 'page'; main.textContent = ''; document.body.classList.remove('focus'); const D = Store.d;
    this.cfg = this.cfg || Object.assign({ me: 'cho', cho: 'masang', han: 'sangma', coach: App.set.coach, off: '' }, D.playCfg || {}); const c = this.cfg; c.lv = c.lv || D.level;
    const seg = (key, opts) => el('div', { class: 'seg', role: 'radiogroup' }, opts.map(([v, t]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(c[key] === v), class: c[key] === v ? 'on' : '', on: { click: () => { c[key] = v; this.setup(); } } }, t)));
    const lv = el('input', { type: 'range', min: 1, max: 10, 'aria-label': '상대 단계 (1~10)', value: c.lv, id: 'lv', on: { input: (e) => { c.lv = +e.target.value; $('#lvt').textContent = `${c.lv}단계 · ${LEVELS[c.lv].n} (10단계까지)`; $('#lvd').textContent = lvText(c.lv); } } });
    const lvText = (n) => (n === D.level ? '지금 실력에 맞춘 추천 단계예요.' : n < D.level ? '추천보다 쉬운 상대예요.' : '추천보다 센 상대예요.');
    const saved = D.game && D.game.moves.length ? el('div', { class: 'resume' }, el('div', {}, el('b', {}, '두던 대국이 있어요'), el('span', {}, `${LEVELS[D.game.lv].n} 상대 · ${D.game.moves.length}수째`)), btn('이어 두기', () => this.resume(D.game), 'pri')) : null;
    main.append(...[el('h1', {}, '대국'), saved, el('div', { class: 'form' },
      el('label', { for: 'lv' }, '상대'), el('div', {}, el('b', { id: 'lvt', class: 'big' }, `${c.lv}단계 · ${LEVELS[c.lv].n} (10단계까지)`), lv, el('p', { class: 'sub', id: 'lvd' }, lvText(c.lv))),
      el('label', {}, '코치'), el('div', {}, seg('coach', Object.keys(COACH).map((k) => [k, COACH[k][0]])), el('p', { class: 'sub' }, COACH[c.coach][1]))),
    btn('대국 시작', () => this.start(), saved ? 'wide' : 'pri wide'),
    el('details', { class: 'more', open: this.open || null, on: { toggle: (e) => { this.open = e.target.open; } } }, el('summary', {}, '진영·상차림·접장기 바꾸기'), el('div', { class: 'form' },
      el('label', {}, '내 진영'), seg('me', [['cho', '초 (먼저)'], ['han', '한 (덤 1.5)']]),
      el('label', {}, '내 상차림'), el('div', {}, seg(c.me, Object.keys(J.SETUPS).map((k) => [k, J.setupName(c.me, k)])), el('p', { class: 'sub' }, '마와 상의 자리예요. 내 쪽에서 볼 때 왼쪽부터 읽어요. 처음에는 귀마를 권해요.')),
      el('label', {}, '상대 상차림'), seg(J.other(c.me), Object.keys(J.SETUPS).map((k) => [k, J.setupName(J.other(c.me), k)])),
      el('label', {}, '접장기'), el('div', {}, seg('off', [['', '없음'], ['n', '마 떼기'], ['r', '차 떼기'], ['rr', '차 둘 떼기']]), el('p', { class: 'sub' }, '상대가 기물을 떼고 둬요. 실력 차가 있을 때 쓰는 오래된 공부 방법이에요.'))))].filter(Boolean));
    Store.d.playCfg = Object.assign({}, c, { lv: null }); Store.save();
  },
  start() {
    const c = this.cfg; let fen = J.startFen(J.SETUPS[c.cho].cho, J.SETUPS[c.han].han);
    if (c.off) { const g = J.grid(fen), op = J.other(c.me); let need = c.off; for (const ch of need) { const s = Object.keys(g).find((q) => J.sideOf(g[q]) === op && g[q].toLowerCase() === ch); delete g[s]; } fen = J.toFen(g, 'cho'); }
    App.set.coach = c.coach; this.begin({ start: fen, moves: [], me: c.me, lv: c.lv, coach: c.coach, miss: [], took: 0, off: c.off });
  },
  resume(g) { this.begin(g); },
  fens(G) { const out = [G.start]; for (const m of G.moves) out.push(J.push(out[out.length - 1], m)); return out; },
  /* 대국 끝 판정은 처음부터 둔 수로 (연속 한수쉼·빅장 처리 때문) */
  state(G) {
    const b = new J.FF.Board('janggi', G.start); for (const m of G.moves) b.push(m); const s = { over: b.isGameOver(), result: b.result(), check: b.isCheck(), bik: b.isBikjang() }; b.delete();
    const f = this.fens(G), last = J.key(f[f.length - 1]), rep = f.filter((x) => J.key(x) === last).length; s.rep = rep; const pt = () => { const p = J.score(f[f.length - 1]); return p.cho > p.han + 1.5 ? '1-0' : '0-1'; };
    if (!s.over && (rep >= 4 || G.moves.length >= 240)) { s.over = true; s.result = pt(); s.by = rep >= 4 ? '같은 모양이 네 번 나와 점수로 승부를 가렸어요.' : '수가 길어져 점수로 승부를 가렸어요.'; }
    else if (s.over && !J.isMate(f[f.length - 1])) s.by = '남은 기물 점수로 승부를 가렸어요.'; return s;
  },
  async begin(G) {
    this.G = G; App.tok++; const tok = App.tok; const S = Stage({ title: `${LEVELS[G.lv].n} 상대`, exit: () => App.go('play') }); this.S = S; this.tok = tok;
    S.bad = (kind, q, from) => { const p = S.board.g[q]; if (this.busy) return; S.tip(kind === 'dest' ? Coach.cant(S.board.g, from, q) + ' 점이 찍힌 칸에서 골라 보세요.' : p && J.sideOf(p) !== G.me ? '그건 상대 기물이에요. 먼저 내 기물을 누르세요.' : p ? (Coach.stuck(this.fen, q) || '그 기물은 지금 움직일 수 없어요.') : '먼저 움직일 내 기물을 누르세요.'); };
    S.moveFn = (m) => this.mine(m); this.refresh();
    if (!Eng.ready) { S.say('상대를 부르고 있어요…'); await Eng.boot; if (tok !== App.tok) return; if (!Eng.ready) { S.say(App.engineMsg()); return; } }
    this.turn();
  },
  save() { Store.d.game = this.G.over ? null : this.G; Store.save(); },
  refresh(extra, anim) {
    const G = this.G, f = this.fens(G), fen = f[f.length - 1]; this.fen = fen; const mine = J.stm(fen) === G.me && !this.busy && !G.over;
    this.S.board.set(Object.assign({ fen, flip: !!G.flip !== (G.me === 'han'), last: G.moves[G.moves.length - 1] || null, marks: [], arrows: [], moves: mine ? J.info(fen).legal.filter((m) => !J.isPass(m)) : [] }, extra), anim);
    const p = J.score(fen), a = G.me === 'cho' ? p.cho : p.han + 1.5, b = G.me === 'cho' ? p.han + 1.5 : p.cho; this.S.below.textContent = '';
    this.S.below.append(el('div', { class: 'score' }, el('span', {}, `${G.moves.length}수째`), el('span', { title: '남은 기물 점수예요. 차 13, 포 7, 마 5, 상 3, 사 3, 졸 2. 나중에 두는 한은 덤 1.5점을 받아요.' }, '기물 점수  나 ', el('b', {}, String(a)), ' : ', el('b', {}, String(b)), ' 상대'), el('span', { class: 'sub' }, '뒤에 두는 한은 덤 1.5점')));
  },
  async turn(anim) {
    const G = this.G, tok = this.tok, S = this.S, st = this.state(G); this.save(); if (st.over) return this.finish(st); this.refresh({}, anim); const fen = this.fen;
    if (J.stm(fen) !== G.me) { this.busy = true; this.refresh(); S.act(); S.say('상대가 생각하고 있어요…', true); const m = await aiPick(fen, G.lv); this.busy = false; if (tok !== App.tok || G !== this.G || !m) return; G.moves.push(m); snd('move'); return this.turn(m); }
    this.an = null; this.hint = 0; this.tipArrow = null; this.oppArrows = []; S.say(this.greet(fen, st), true); if (st.rep === 3) S.note('warn', '같은 모양이 세 번째예요. 한 번 더 나오면 점수로 끝나요.'); if (this.praise) { const fs = this.fens(G), lm = G.moves[G.moves.length - 1], oc = lm && !J.isPass(lm) && J.grid(fs[fs.length - 2])[J.split(lm)[1]]; if (oc && J.VALUE[oc.toLowerCase()] >= this.praiseV) S.note('info', `${this.praise.replace(/ \+.*$/, '')} 그 대신 내 ${J.jo(J.pieceName(oc), '을/를')} 내줬어요. +${this.praiseV}점, −${J.VALUE[oc.toLowerCase()]}점.`); else S.note('gain', this.praise); this.praise = null; } this.buttons(); if (G.coach === 'full') { this.point(fen, st); if (!S.board.st.arrows.length) { const ar = this.tipArrow ? [this.tipArrow] : this.oppArrows; if (ar.length) S.board.set({ arrows: ar, keepSel: 1 }); } }
    const an = await Eng.search({ fen, depth: 11, movetime: 1500, multipv: 3, tag: 'me' }); if (tok === App.tok && this.fen === fen) this.an = an;
  },
  /* 내 차례에 코치가 하는 말: 장군 → 상대의 뜻 → 초반 할 일 순서로 하나만 */
  greet(fen, st) {
    const G = this.G; if (st.check) return '장군이에요! 피하기, 막기, 잡기 가운데 골라 보세요.'; if (st.bik) return '빅장이에요. 두 궁이 마주 보고 있어요. 비켜서거나, 한 수 쉬어(더보기) 받아들일 수 있어요.';
    if (G.coach !== 'full') return '내 차례예요.'; if (!G.moves.length) return G.lv <= 3 ? '먼저 두세요. 내 기물을 누르면 갈 수 있는 칸에 점이 생겨요. 막히면 힌트를 누르세요.' : '먼저 두세요. 차가 나갈 길 열기, 마 내보내기, 궁 지키기. 이 세 가지부터 하면 돼요.';
    const f = this.fens(G), m = G.moves[G.moves.length - 1]; const fc = Coach.freeCaptures(J.grid(fen), J.other(G.me)).filter((c) => c.net >= 3);
    if (fc.length) { const g = J.grid(fen); return `조심하세요. 상대 ${J.jo(J.pieceName(g[fc[0].from]), '이/가')} 내 ${J.jo(J.pieceName(g[fc[0].to]), '을/를')} 노리고 있어요.`; }
    const mine = Coach.freeCaptures(J.grid(fen), G.me).filter((c) => c.net >= 3); if (mine.length) return '상대 기물 하나가 잡힐 자리에 있어요. 찾아보세요.';
    if (G.moves.length < 16) { const todo = this.opening(J.grid(fen)); if (todo) return todo; }
    if (J.isPass(m)) return '상대의 수: 한 수 쉬었어요.'; const ox = Coach.whyX(f[f.length - 2], m, null, 'opp'); this.oppArrows = ox.arrows.slice(0, 2).map((a) => Object.assign({}, a, { k: 'bad' }));
    return ox.solid || G.lv >= 5 ? '상대의 수: ' + ox.text : `상대가 ${J.jo(J.pieceName(J.grid(fen)[J.split(m)[1]]), '을/를')} 옮겼어요. 뚜렷한 노림은 보이지 않아요. 내 계획대로 둬 보세요.`;
  },
  opening(g) {
    const me = this.G.me, up = me === 'cho', R = up ? 'R' : 'r', N = up ? 'N' : 'n', h = up ? 1 : 10, cr = ['a' + h, 'i' + h];
    if (cr.every((s) => g[s] === R && J.reach(g, s).length <= 2) && cr.some((s) => g[s] === R)) {
      // 실제로 안전한 쪽만 권한다: 비킨 뒤에 공짜로 잡히는 기물이 생기지 않는 졸
      const pr = up ? 4 : 7, P = up ? 'P' : 'p', op = J.other(me), base = Coach.freeCaptures(g, op).length, legal = J.info(this.fen).legal;
      for (const c of ['i', 'a']) { const a = c + pr, b = (c === 'a' ? 'b' : 'h') + pr; if (g[a] !== P || g[c + h] !== R || !legal.includes(a + b)) continue; if (Coach.freeCaptures(J.moveGrid(g, a + b), op).length > base) continue; this.tipArrow = { from: a, to: b, k: 'good' }; return '아직 차가 갇혀 있어요. 화살표처럼 구석 졸을 옆으로 비켜 차의 길을 열어 보세요.'.replace('졸', up ? '졸' : '병'); }
      return null;
    }
    if (Object.keys(g).filter((s) => g[s] === N && J.R(s) === h).length === 2) return '마가 둘 다 첫 줄에 있어요. 하나를 내보낼 때예요.'; return null;
  },
  point(fen, st) {
    if (st.check) return; const g = J.grid(fen), c = Coach.freeCaptures(g, J.other(this.G.me)).filter((x) => x.net >= 3)[0]; if (c) this.S.board.set({ arrows: [{ from: c.from, to: c.to, k: 'bad' }], keepSel: 1 });
  },
  buttons() {
    const G = this.G, S = this.S; const more = el('details', { class: 'menu' }, el('summary', { class: 'btn quiet' }, '더보기'), el('div', { class: 'pop' },
      btn('한 수 쉬기', () => { const p = J.passOf(this.fen); if (p) this.mine(p); else S.note('info', '지금은 쉴 수 없어요.'); }, 'item'), btn('판 뒤집기', () => { G.flip = !G.flip; this.refresh(); this.buttons(); }, 'item'),
      btn('연구실에서 분석', () => App.toLab(G), 'item'), btn('기권하기', () => { S.note('warn', '이 대국을 여기서 끝낼까요?'); S.act(btn('계속 두기', () => { S.note(); this.buttons(); }, 'pri'), btn('기권', () => this.finish({ result: G.me === 'cho' ? '0-1' : '1-0', resign: true, by: '기권으로 끝냈어요.' }), 'quiet')); }, 'item')));
    S.act(G.coach !== 'off' && btn('힌트', () => this.giveHint(), ''), btn('무르기', () => this.back(), 'quiet'), more);
  },
  giveHint() {
    const S = this.S, A = this.an; if (!A || !A.lines.length) { S.note('info', '잠깐만요, 수를 읽고 있어요. 곧 다시 눌러 주세요.'); return; } this.G.took++; this.hint++; const g = J.grid(this.fen), opS = J.other(this.G.me), safe = (l) => !J.isPass(l.move) && !Coach.freeCaptures(J.moveGrid(g, l.move), opS).some((c) => c.net >= 2), L0 = (this.G.lv <= 6 && A.lines.find((l) => A.lines[0].s - l.s <= 80 && safe(l))) || A.lines[0], m = L0.move, [a, b] = J.split(m); /* 초·중급 상대일 때는 값이 비슷하면 기물을 내주지 않는 수를 권한다 */
    if (J.isPass(m)) { S.note('info', '지금은 한 수 쉬는 것도 좋아요(더보기 → 한 수 쉬기).'); return; }
    if (this.hint === 1) { const mate = L0.mate; const gap = A.lines[1] ? A.lines[0].s - A.lines[1].s : 0; S.note('info', mate > 0 && mate <= 3 ? `${['', '한', '두', '세'][mate]} 수 외통이 보여요!` : Coach.freeCaptures(g, J.other(this.G.me)).some((c) => c.net >= 3) ? '먼저 노림받는 기물부터 챙기세요.' : g[b] ? '잡아서 이득이 되는 곳이 있어요.' : gap >= 150 ? '꼭 둬야 할 수가 하나 있어요. 상대가 다음에 무엇을 하려는지 먼저 찾아보세요.' : this.ask1(Coach.whyX(this.fen, m, L0.pv).text)); } else if (this.hint === 2) { S.note('info', `${J.jo(J.pieceName(g[a]), '을/를')} 움직여 보세요.`); S.board.set({ marks: [{ sq: a, k: 'hint' }], arrows: [] }); } else { const f0 = this.fen, X = Coach.whyX(f0, m, L0.pv); S.note('info', X.text); S.board.set({ marks: [], arrows: [{ from: a, to: b, k: 'good' }] }); (async () => { const ex = await Coach.study(f0, m, L0.pv, 'me', X.text), dp = await Coach.deep(f0, m, 'me'); if (this.fen === f0 && this.hint >= 3) { ex.forEach((x) => S.more(x.t)); dp.forEach((x) => S.more(x)); } })(); }
  },
  /* 첫 힌트: 답 대신, 이 장면에서 스스로 던져 볼 질문 */
  ask1(t) {
    return /막아|끊어|구해|묶어/.test(t) ? '상대가 겨누고 있는 내 기물이 있어요. 그 길을 끊거나 막을 방법을 찾아보세요.' : /포의 다리/.test(t) ? '급한 싸움은 없어요. 내 포가 아직 못 움직이고 있나요? 포가 넘어갈 다리를 놓아 줄 기물을 찾아보세요.' : /길이 열려|길이 풀려/.test(t) ? '급한 싸움은 없어요. 내 기물 가운데 길이 막혀 있는 것이 있어요. 앞을 비켜 줄 수 있을까요?' : /겨눠|겨누게/.test(t) ? '급한 싸움은 없어요. 상대 기물 가운데 내가 새로 겨눌 수 있는 것을 찾아보세요.' : /지켜/.test(t) ? '지키는 기물이 없는 내 기물이 있어요. 어느 것인지 찾아서 지켜 주세요.' : /첫 줄/.test(t) ? '급한 싸움은 없어요. 첫 줄에서 아직 한 번도 안 움직인 마와 상이 있나요?' : /궁|사를/.test(t) ? '급한 싸움은 없어요. 궁 주변을 단단히 할 때예요.' : '급한 싸움은 없어요. 가장 일을 안 하고 있는 내 기물이 무엇인지 찾아보세요.';
  },
  back() { const G = this.G; if (this.busy) return; let n = J.stm(this.fen) === G.me ? 2 : 1; if (G.moves.length < n) { this.S.note('info', '아직 무를 수가 없어요.'); return; } G.moves.splice(-n); G.miss = G.miss.filter((x) => x.ply < G.moves.length); G.took++; Eng.cancel(); this.S.note(); this.praise = null; this.turn().then(() => { if (this.G === G) this.S.tip('한 수 물렀어요. 다시 둬 보세요.'); }); },
  async mine(m) {
    const G = this.G, tok = this.tok, S = this.S, fen = this.fen; if (this.busy || G.over) return; this.busy = true; const nf = J.push(fen, m); if (!nf) { this.busy = false; return; } snd('move'); S.note(); S.act(); S.board.set({ fen: nf, last: m, moves: [], marks: [], arrows: [] }, m);
    const g = J.grid(fen), cap = J.isPass(m) ? null : g[J.split(m)[1]];
    const commit = (e) => { if (e) G.miss = G.miss.filter((x) => x.ply !== e.ply).concat(e); if (cap) { this.praise = `${J.jo(J.pieceName(cap), '을/를')} 잡았어요. +${J.VALUE[cap.toLowerCase()]}점`; this.praiseV = J.VALUE[cap.toLowerCase()]; } G.moves.push(m); this.turn(); };
    if (J.isMate(nf)) { this.busy = false; return commit(); }
    let A = this.an; if (!A) { Eng.cancel('me'); A = await Eng.search({ fen, depth: 8, movetime: 500, multipv: 3, tag: 'me' }); } if (tok !== App.tok) return;
    let loss = 0, r = null; if (A && A.lines.length && A.lines[0].move !== m) { r = await Eng.search({ fen: nf, depth: 9, movetime: 600, tag: 'me' }); if (tok !== App.tok) return; if (r && r.lines.length) { const cl = (v) => Math.max(-2500, Math.min(2500, v)); loss = cl(A.lines[0].s) + cl(r.lines[0].s); } }
    this.busy = false; const best = A && A.lines[0]; let e = null;
    if (loss >= 90 && best && !J.isPass(best.move)) e = { fen, played: m, sol: [best.move], pv: best.pv.slice(0, 5), s: best.s, alt: A.lines.filter((x) => best.s - x.s <= 60).map((x) => x.move), loss: Math.round(loss), ply: G.moves.length };
    if (loss >= 90 && G.coach === 'full' && r && r.lines.length) {
      // 근거를 말로 댈 수 있을 때만 말린다
      const L = r.lines[0], op = J.other(G.me), was = Coach.freeCaptures(g, op).some((c) => c.from + c.to === L.move); let t = Coach.punish(fen, m, L.move, L.pv);
      if (t && was) t = '이 수로는 상대의 노림을 막지 못해요. ' + t.replace(/^이렇게 두면 /, '');
      if (t && cap && !/잡았지만/.test(t)) t = `${J.jo(J.pieceName(cap), '을/를')} 잡는 것은 좋아요(+${J.VALUE[cap.toLowerCase()]}점). 다만 ` + t.replace(/^이 수로는 상대의 노림을 막지 못해요\. /, '').replace(/^이렇게 두면 /, '') + ' 둘 다 챙기는 수가 있는지 찾아보세요.';
      if (!t && loss >= 230) t = best.mate > 0 && best.mate <= 3 ? '여기에는 외통으로 이기는 수가 있어요. 장군부터 찾아보세요.' : L.mate > 0 && L.mate <= 3 ? '이렇게 두면 상대가 외통으로 몰아올 수 있어요. 궁 주변을 살펴보세요.' : null;
      const bc = !t && loss >= 230 && !J.isPass(best.move) && g[J.split(best.move)[1]]; if (bc && J.VALUE[bc.toLowerCase()] >= 5) t = `나쁜 수는 아니지만, 지금은 상대 ${J.jo(J.pieceName(bc), '을/를')} 이득 보며 잡을 기회예요.`;
      if (t) {
        const [a, b] = J.split(L.move); snd('no'); S.say('이 수, 한 번만 더 볼까요?', true); S.note('warn', t); if (a !== b && !bc && !(best.mate > 0)) S.board.set({ arrows: [{ from: a, to: b, k: 'bad' }] });
        S.act(btn('다시 생각하기', () => { G.warned = (G.warned || 0) + 1; if (e) G.near = (G.near || []).filter((x) => x.ply !== e.ply).concat(Object.assign({ near: 1 }, e)); S.note(); this.turn(); }, 'pri'), btn('좋은 수 보기', async () => { S.note(); await this.turn(); if (tok !== App.tok) return; S.say('이 장면에서 코치가 고른 수예요. 화살표를 보세요.', true); this.hint = 2; this.giveHint(); }, 'quiet'), btn('그대로 두기', () => { S.note(); commit(e); }, 'quiet')); return;
      }
    }
    commit(e);
  },
  finish(st) {
    const G = this.G, S = this.S, D = Store.d; G.over = true; Eng.cancel(); D.game = null; const win = (st.result === '1-0') === (G.me === 'cho'), draw = st.result === '1/2-1/2'; this.refresh(); snd(win ? 'ok' : 'no');
    D.games.push({ d: Store.today(), lv: G.lv, win, n: G.moves.length }); D.games = D.games.slice(-60); let lvMsg = '';
    if (!G.off && G.moves.length > 9 && G.lv === D.level) { const key = win ? 'w' : 'l'; D.wins = { w: win ? (D.wins.w || 0) + (G.took <= 4 ? 1 : 0.5) : 0, l: win ? 0 : (D.wins.l || 0) + 1 }; if (D.wins.w >= 2 && D.level < 10) { D.level++; D.wins = {}; lvMsg = ` 다음 상대는 ${D.level}단계 ‘${LEVELS[D.level].n}’로 올릴게요.`; } else if (key === 'l' && D.wins.l >= 2 && D.level > 1) { D.level--; D.wins = {}; lvMsg = ` 다음에는 ${D.level}단계 ‘${LEVELS[D.level].n}’와 편하게 둬 봐요.`; } if (this.cfg) this.cfg.lv = D.level; }
    Store.mark('play'); const top = []; for (const x of G.miss.concat((G.near || []).filter((n) => !G.miss.some((m) => m.ply === n.ply))).sort((a, b) => b.loss - a.loss)) { if (top.length < 3 && !top.some((y) => Math.abs(y.ply - x.ply) < 6)) top.push(x); } top.sort((a, b) => a.ply - b.ply);
    top.forEach((x) => Store.miss('g' + Date.now().toString(36) + x.ply, { t: 'my', fen: x.fen, sol: x.sol, alt: x.alt, pv: x.pv, s: x.s, d: D.rating }));
    S.title('대국 끝'); S.say(draw ? '비겼어요.' : win ? '이겼어요!' : st.resign ? '여기까지 뒀어요. 수고했어요.' : '졌어요. 어디서 갈렸는지 볼까요?'); S.note(); const mt = J.isMate(this.fen);
    S.note('info', (st.by || (mt ? Coach.mateFacts(this.fen).text : '')) + lvMsg); if (mt) S.board.set({ marks: Coach.mateFacts(this.fen).cover.map((q) => ({ sq: q, k: 'x' })) });
    if (top.length) S.below.append(el('p', { class: 'sub' }, `더 좋은 수가 있었던 장면 ${top.length}개를 골랐어요${G.warned ? '(코치가 말려서 고친 장면 포함)' : ''}. 지금 다시 풀어 보면 가장 잘 남아요.`)); else S.below.append(el('p', { class: 'sub' }, G.moves.length > 9 ? (G.warned ? `코치가 ${G.warned}번 말렸고, 그때마다 다시 생각해서 큰 실수를 피했어요.` : '코치가 말릴 만한 수는 없었어요. 단단하게 뒀네요.') : ''));
    const again = () => S.act(btn('새 대국', () => App.go('play'), top.length ? 'quiet' : 'pri'), G.moves.length > 1 && btn('처음부터 다시 보기', replay, 'quiet'), G.lv >= 4 && btn('연구실', () => App.toLab(G), 'quiet'), top.length && btn('장면 다시 풀기', () => this.review(top), 'pri'));
    const replay = () => playLine(S, G.start, G.moves, () => this.G === G && App.stage === S, { me: G.me, max: 999, title: '내 대국을 처음부터 한 수씩 다시 봐요.', start: '대국을 시작한 장면이에요.', cap: (i, f, m, line) => { if (!G.miss.some((x) => x.ply === i - 1)) return null; const pn = line[i] ? Coach.punish(f, m, line[i], line.slice(i)) : null, pc = J.pieceName(J.grid(f)[J.split(m)[0]]); return `★ 아쉬운 수예요. ${J.jo(pc, '을/를')} 움직였는데, ${pn ? pn.replace(/^이렇게 두면 /, '') : '이보다 훨씬 좋은 수가 있었어요.'}`; } });
    again();
  },
  async review(top) {
    App.tok++; const tok = App.tok, S = Stage({ title: '대국 되짚기', exit: () => App.go('play') });
    for (let i = 0; i < top.length; i++) { S.progress(i, top.length); const x = top[i]; const nf = J.push(x.fen, x.played); const r = nf ? await Eng.search({ fen: nf, depth: 9, movetime: 500 }) : null; if (tok !== App.tok) return; const why = r && r.lines[0] && Coach.punish(x.fen, x.played, r.lines[0].move, r.lines[0].pv); const g = J.grid(x.fen);
      await runPuzzle(S, { t: 'my', fen: x.fen, sol: x.sol, alt: x.alt, pv: x.pv, s: x.s }, { ask: `${x.ply + 1}수째 장면이에요. 여기서 ${J.jo(J.pieceName(g[J.split(x.played)[0]]), '을/를')} ${x.near ? '움직이려 했죠' : '움직였죠'}. ${why ? why.replace(/^이렇게 두면/, '그러면') + ' ' : '그보다 훨씬 좋은 수가 있었어요. '}더 좋은 수를 직접 찾아보세요.` }); if (tok !== App.tok) return; }
    S.progress(top.length, top.length); S.say('되짚기 끝. 이 장면들은 복습에 넣어 뒀어요.'); S.note(); S.act(btn('새 대국', () => App.go('play'), 'quiet'), btn('오늘로 돌아가기', () => App.go('home'), 'pri'));
  },
};
