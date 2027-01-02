/* 화면 공통: 앱 상태, 판+코치 무대, 한 문제 풀기, 수업 걸음 */
'use strict';
const App = { set: Store.d.set, tok: 0, view: null };
const $ = (s, r) => (r || document).querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function el(tag, at, ...kids) {
  const e = document.createElement(tag);
  for (const k in at || {}) { if (k === 'on') for (const n in at.on) e.addEventListener(n, at.on[n]); else if (k === 'class') e.className = at[k]; else if (at[k] === true) e.setAttribute(k, ''); else if (at[k] !== false && at[k] != null) e.setAttribute(k, at[k]); }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c); return e;
}
const btn = (label, fn, cls) => el('button', { class: 'btn ' + (cls || ''), type: 'button', on: { click: fn } }, label);
const full = (f) => (f.includes(' ') ? f : f + ' w - - 0 1');
let actx = null;
function snd(kind) {
  if (!App.set.sound) return;
  try {
    actx = actx || new AudioContext(); const t = actx.currentTime;
    const tone = (f, at, len, v, type) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(0.0001, t + at + len); o.connect(g).connect(actx.destination); o.start(t + at); o.stop(t + at + len); };
    if (kind === 'move') { tone(190, 0, 0.07, 0.35, 'triangle'); tone(900, 0, 0.025, 0.08, 'square'); }
    else if (kind === 'ok') { tone(660, 0, 0.12, 0.1); tone(880, 0.09, 0.2, 0.1); } else if (kind === 'no') tone(170, 0, 0.18, 0.12, 'triangle');
  } catch (e) { /* 소리 없이 진행 */ }
}

/* 판 + 오른쪽 코치 칸. 화면에는 늘 '지금 할 일 하나'와 버튼 한 줄만 둔다 */
function Stage(o) {
  const main = $('#main'); main.textContent = ''; main.className = 'stage'; document.body.classList.add('focus');
  const host = el('div', { class: 'boardbox' }), title = el('span', { class: 'ttl' }, o.title || ''), bar = el('div', { class: 'segs', 'aria-hidden': 'true' });
  const extra = el('div', { class: 'extra' }), talk = el('p', { class: 'talk' }), fb = el('div', { class: 'fb', role: 'status' }), acts = el('div', { class: 'acts' }), below = el('div', { class: 'below' });
  const top = el('div', { class: 'ctx' }, el('button', { class: 'x', type: 'button', 'aria-label': '나가기', on: { click: () => o.exit() } }, '×'), title, bar);
  main.append(host, el('section', { class: 'panel' }, top, el('div', { class: 'body' }, extra, talk, fb, below), acts));
  const S = { host, talk, fb, acts, below, extra, tapFn: null, moveFn: null,
    title(t) { title.textContent = t; },
    progress(i, n) { bar.textContent = ''; if (n > 1) for (let k = 0; k < n; k++) bar.append(el('i', { class: k < i ? 'on' : k === i ? 'now' : '' })); },
    say(t, small) { talk.textContent = t; talk.classList.toggle('small', !!small); S.note(); },
    note(kind, t, more) { fb.className = 'fb ' + (kind || ''); fb.textContent = ''; if (t) { const h = { ok: '맞아요', no: '다시 볼까요', info: '', warn: '잠깐!' }[kind]; if (h && !(kind === 'ok' && /^(맞아요|좋아요|정답)/.test(t))) fb.append(el('b', {}, h)); fb.append(el('span', {}, t)); if (more) fb.append(more); fb.scrollIntoView({ block: 'nearest' }); } },
    act(...bs) { acts.textContent = ''; acts.append(...bs.filter(Boolean)); },
    /* 조작 안내: 다른 안내가 떠 있지 않을 때만 잠깐 보여 준다 */
    tip(t) { if (fb.textContent && !fb.classList.contains('tip')) { let x = $('.tipline', fb); if (!x) fb.append(x = el('span', { class: 'more-t tipline' })); x.textContent = t; return; } fb.className = 'fb tip'; fb.textContent = t; },
    more(t) { if (t && fb.textContent) fb.append(el('span', { class: 'more-t' }, t)); },
  };
  S.board = new Board(host, { onMove: (m, dragged) => S.moveFn && S.moveFn(m, dragged), onTap: (q) => (S.tapFn ? S.tapFn(q) : false), onBad: (kind, q, from) => { if (S.bad) return S.bad(kind, q, from); const p = S.board.g[q]; S.tip(kind === 'dest' ? Coach.cant(S.board.g, from, q) + ' 점이 찍힌 칸에서 골라 보세요.' : kind === 'piece' && p && S.board.st.moves.some((m) => S.board.g[J.split(m)[0]] && J.sideOf(S.board.g[J.split(m)[0]]) !== J.sideOf(p)) ? '그건 상대 기물이에요. 먼저 내 기물을 누르세요.' : kind === 'piece' ? (Coach.stuck(S.board.st.fen, q) || '그 기물은 지금 움직일 수 없어요.') : J.info(S.board.st.fen).check ? '지금은 장군이에요. 장군을 막거나 피하는 수만 둘 수 있어요. 점이 생기는 기물을 찾아보세요.' : '먼저 움직일 기물을 누르고, 그다음 갈 칸을 누르세요.'); } });
  App.stage = S; return S;
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' || e.repeat || e.target.closest('button,a,input,select,dialog,summary')) return; if (e.target.closest('svg') && App.stage && App.stage.board.kb) return; const b = $('.acts .pri'); if (b) { e.preventDefault(); b.click(); } // preventDefault: 새로 초점을 받은 다음 버튼까지 같은 Enter로 눌리는 것을 막는다
});

const KIND = { m1: '한 수 외통', m2: '두 수 외통', m3: '세 수 외통', free: '공짜 잡기', def: '노림 막기', fork: '양걸이', chk: '장군 이용', trade: '이득 교환', plan: '노림 만들기', deep: '깊은 수읽기', my: '내 대국 복습' };
const ASK = { deep: '여러 수 앞을 읽어야 보이는 가장 좋은 수를 찾으세요.', m1: '한 수로 외통을 만드세요.', m2: '두 수 안에 외통을 만드세요.', m3: '세 수 안에 외통을 만드세요.', free: '공짜로 잡을 수 있는 기물을 찾으세요.', def: '상대의 노림을 막는 가장 좋은 수를 찾으세요.', fork: '두 가지를 한꺼번에 노리는 수를 찾으세요.', chk: '장군을 이용해 이득을 보세요.', trade: '바꾸고 나면 이득이 되는 수를 찾으세요.', plan: '이득으로 이어지는 수를 찾으세요.', my: '내가 뒀던 대국의 장면이에요. 더 좋은 수를 찾으세요.' };
const HINT = { deep: '당장의 이득보다 두세 수 뒤를 보세요. 상대의 가장 좋은 응수까지 읽어야 풀려요.', m1: '장군을 부르는 수를 하나씩 떠올리고, 궁이 피할 칸이 남는지 세어 보세요.', m2: '첫 수로 궁의 길을 좁히거나 장군으로 몰아 보세요. 그다음 외통이 보이나요?', m3: '강한 장군부터 차례로 따라가 보세요.', free: '상대 기물 중 아무도 지키지 않는 것을 찾아보세요.', def: '상대가 다음 수에 무엇을 잡으려는지 먼저 찾아보세요.', fork: '한 번에 두 곳을 겨누는 자리가 있어요.', chk: '장군을 부르면 상대는 다른 일을 못 해요. 장군부터 찾아보세요.', trade: '내가 잃는 점수와 얻는 점수를 셈해 보세요.', plan: '지금 바로 잡지 않아도, 다음 수에 막을 수 없는 노림을 만들 수 있어요.', my: '두기 전 세 가지: 상대의 노림, 공짜와 장군, 내 약점.' };

/* 문제 하나. 끝나면 {clean: 도움 없이 첫 시도에 맞혔는지} */
function runPuzzle(S, p, o) {
  o = o || {}; const tok = App.tok, alive = () => tok === App.tok;
  return new Promise((done) => {
    let fen = full(p.fen), k = 0, tries = 0, hint = 0, clean = true; const me = J.stm(fen), flip = me === 'han', deep = p.t === 'deep', mate = (p.t[0] === 'm' && p.t !== 'my') || (deep && !!p.mate);
    const threat = () => (p.th && (o.showThreat || hint >= 1) && k === 0 ? [{ from: J.split(p.th[0])[0], to: J.split(p.th[0])[1], k: 'bad' }] : []);
    const ready = (last, anim) => {
      S.board.set({ fen, flip, last, marks: [], arrows: threat(), moves: J.info(fen).legal.filter((m) => !J.isPass(m)) }, anim); S.moveFn = onMove; S.tapFn = null; if (hint >= 2) showHint();
      S.act(hint < 3 && btn(hint ? '힌트 더 보기' : '힌트', () => { hint++; if (hint >= 2) clean = false; showHint(); ready(last); }, 'quiet'));
    };
    const showHint = () => {
      const m = p.sol[k] && J.info(fen).legal.includes(p.sol[k]) ? p.sol[k] : J.mates1(fen)[0]; if (!m) return; const [a, b] = J.split(m);
      if (hint === 1) { S.note('info', HINT[p.t]); S.more('여기까지는 도움 없이 푼 것으로 쳐요. 힌트를 더 보면 이 문제는 내일 복습에 다시 나와요.'); }
      else if (hint === 2) { S.note('info', `동그라미 친 ${J.jo(J.pieceName(J.grid(fen)[a]), '을/를')} 움직여 보세요.`); S.board.set({ marks: [{ sq: a, k: 'hint' }] }); }
      else { S.note('info', '화살표대로 직접 둬 보세요. 이유는 두고 나서 알려 드릴게요.'); S.board.set({ marks: [{ sq: a, k: 'hint' }], arrows: [{ from: a, to: b, k: 'good' }] }); }
    };
    const finish = (before, m, nf) => {
      S.moveFn = null; snd('ok'); const mt = J.isMate(nf), f = mt ? Coach.mateFacts(nf) : null;
      S.board.set({ fen: nf, last: m, moves: [], arrows: [], marks: mt ? f.cover.map((s) => ({ sq: s, k: 'x' })) : [{ sq: J.split(m)[1], k: 'yes' }] }, m);
      const X = mt ? null : deep ? { text: p.mate ? '맞아요. 여기서부터는 외통으로 이어져요.' : `맞아요. AI는 이 수순을 둘째로 좋은 수보다 ${Math.max(1, Math.round(p.gap / 50))}점쯤 높게 봐요. 아래 단추로 AI가 읽은 수순을 끝까지 확인해 보세요.`, arrows: [] } : Coach.whyX(before, m, p.pv || p.sol); S.note('ok', (o.okHead || '') + (mt ? f.text + (f.cover.length ? ' (빨간 점선이 막힌 칸이에요)' : '') : X.text)); if (X && X.arrows.length) S.board.set({ arrows: X.arrows.slice(0, 2) });
      if (!mt && !deep) (async () => { const ex = Eng.ready ? await Coach.study(before, m, p.pv || p.sol, 'why', X.text) : [], xs = await Coach.deep(before, m, 'why'); if (alive() && !S.moveFn && $('.fb.ok')) { ex.forEach((x) => S.more(x.t)); xs.forEach((x) => S.more(x)); } })();
      const line = p.pv || p.sol, seq = !mt && line.length >= 3 && (deep || m === line[0]) ? btn('이어지는 수순', () => playLine(S, deep ? full(p.fen) : before, line, alive, { title: deep ? 'AI가 읽은 수순이에요. 처음부터 한 수씩 볼 수 있어요.' : '정답 뒤에 이어지는 수순이에요.', max: deep ? 11 : 6 }), 'quiet') : null;
      S.act(seq, btn(o.next || '다음', () => { Eng.cancel('why'); done({ clean, wrong: tries > 0 }); }, 'pri')); $('.acts .pri').focus({ preventScroll: true });
    };
    const onMove = async (m) => {
      const before = fen, nf = J.push(fen, m); if (!nf) return; S.moveFn = null; snd('move');
      const last = deep ? k >= p.sol.length - 1 : k === p.sol.length - 1 || k >= 2 * (+p.t[1] || 1) - 2;
      const good = mate ? J.isMate(nf) || ((!last || deep) && m === p.sol[k]) : deep ? m === p.sol[k] : m === p.sol[0] || (p.alt || []).includes(m);
      if (!good && p.t === 'my' && p.s != null && Eng.ready) { S.board.set({ fen: nf, last: m, moves: [], marks: [], arrows: [] }, m); const x = await Eng.search({ fen: nf, depth: 10, movetime: 900, tag: 'why' }); if (!alive()) return; if (x && x.lines[0] && p.s + x.lines[0].s <= 80) { o.okHead = '이 수도 좋아요. '; return finish(before, m, nf); } }
      if (good && (J.isMate(nf) || (deep ? last : !mate))) return finish(before, m, nf);
      if (good) { // 여러 수 외통의 중간
        S.board.set({ fen: nf, last: m, moves: [], marks: [], arrows: [] }, m); S.note('ok', '좋은 시작이에요. 상대가 응수합니다.'); S.act(); await wait(800); if (!alive()) return;
        const r = p.sol[k + 1]; fen = J.push(nf, r); k += 2; hint = 0; snd('move'); ready(r, r); S.note('info', deep && !p.mate ? '이어서 가장 좋은 수를 찾으세요.' : '이어서 마무리하세요.'); return;
      }
      tries++; clean = false; snd('no'); S.board.set({ fen: nf, last: m, moves: [], arrows: [], marks: [{ sq: J.split(m)[1], k: 'no' }] }, m); S.act(); await wait(450); if (!alive()) return;
      const [why, reply] = await wrongReason(before, nf, m, mate, () => alive()); if (!alive()) return;
      if (reply) { const g2 = J.push(nf, reply); snd('move'); S.board.set({ fen: g2, last: reply, marks: [], arrows: [] }, reply); }
      S.note('no', why); if (tries >= 2) hint = Math.max(hint, Math.min(3, tries));
      S.act(btn('다시 해 보기', () => { S.note(); ready(k ? p.sol[k - 1] : p.last); if (hint) showHint(); }, 'pri')); $('.acts .pri').focus({ preventScroll: true });
    };
    if (!o.keepTalk) S.say(o.ask || (deep && p.mate ? `외통으로 가는 길이 있어요. ${p.mate}수 안에 끝내세요.` : deep && p.sol.length > 1 ? `${ASK.deep} 내 수를 ${Math.ceil(p.sol.length / 2)}번 이어서 둬요.` : ASK[p.t])); else S.note();
    ready(p.last && full(p.fen) === fen ? p.last : null);
  });
}
/* 수순을 한 수씩, 수마다 한 줄 설명과 함께 보여 준다 */
/* 수순을 한 수씩 넘겨 보기. 사용자가 앞뒤로 움직이고, 닫으면 보던 화면으로 돌아온다 */
/* 후보 수 견주기: cands[0]이 AI의 수. 후보를 누르면 판에 보여 주고, 왜 AI의 수만 못한지(또는 같은지) 확인된 것만 말한다 */
function candView(S, fen, cands, alive, pick) {
  const keep = [...S.acts.children], st = Object.assign({}, S.board.st), fbKeep = [...S.fb.childNodes], fbCls = S.fb.className, talk = S.talk.textContent, small = S.talk.classList.contains('small'), mf = S.moveFn; S.moveFn = null;
  const g = J.grid(fen), X = cands[0], cache = {}; let cur = -1, open = true;
  return new Promise((done) => {
    const close = () => { open = false; Eng.cancel('cand'); S.board.set(Object.assign(st, { arrows: st.arrows || [], marks: st.marks || [] })); S.talk.textContent = talk; S.talk.classList.toggle('small', small); S.fb.className = fbCls; S.fb.textContent = ''; S.fb.append(...fbKeep); S.act(...keep); S.moveFn = mf; done(); };
    const list = el('div', { class: 'cands' }), body = el('div', { class: 'cand-x' });
    const up = J.stm(fen) === 'cho' ? 1 : -1, dirOf = (a, b) => { const df = (J.F(b) - J.F(a)) * up, dr = (J.R(b) - J.R(a)) * up; return (df ? (df < 0 ? '왼쪽' : '오른쪽') : '') + (df && dr ? ' ' : '') + (dr ? (dr > 0 ? '앞으로' : '뒤로') : '으로'); };
    const tagOf = (c, i) => (i === 0 ? 'AI의 수' : X.s - c.s <= 20 ? '값이 거의 같아요' : X.s - c.s >= 500 ? '크게 아래' : `약 ${Math.max(0.5, Math.round((X.s - c.s) / 25) / 2)}점 아래`);
    const bs = cands.map((c, i) => { const [a, b] = J.split(c.move), cap = g[b]; return el('button', { class: 'cand', type: 'button', on: { click: () => show(i) } }, el('b', {}, `${'①②③④'[i]} ${cap ? J.jo(J.pieceName(g[a]), '으로/로') + ' ' + J.pieceName(cap) + ' 잡기' : J.pieceName(g[a]) + ' ' + dirOf(a, b)}${c.mine ? ' · 내 수' : ''}`), el('span', {}, tagOf(c, i))); });
    const base = bs.map((b) => b.firstChild.textContent.replace(/^. /, '').replace(' · 내 수', '')); bs.forEach((b, i) => { const t = base[i]; if (base.some((o, k) => k !== i && o === t)) { const [a, to] = J.split(cands[i].move), far = Math.max(Math.abs(J.F(to) - J.F(a)), Math.abs(J.R(to) - J.R(a))), col = up > 0 ? J.F(a) + 1 : 9 - J.F(a), row = up > 0 ? J.R(a) : 11 - J.R(a); b.firstChild.textContent = b.firstChild.textContent.replace(t, `${t} ${far}칸 (왼쪽에서 ${col}째 줄, 아래에서 ${row}째 칸의 ${J.pieceName(g[a])})`); } });
    list.append(...bs);
    const put = (lines) => { body.textContent = ''; lines.forEach((t, k) => body.append(el('span', { class: k ? 'more-t' : '' }, t))); };
    const show = async (i) => {
      if (!alive() || !open) return; cur = i; bs.forEach((b, k) => b.classList.toggle('on', k === i)); const c = cands[i], [a, b] = J.split(c.move);
      S.board.set({ fen: J.push(fen, c.move), last: c.move, marks: [], arrows: [{ from: a, to: b, k: 'good' }], moves: [] });
      const line = btn('이 수순 넘겨 보기', () => playLine(S, fen, c.pv, alive, { me: J.stm(fen), plain: i > 0, title: i ? '이 후보를 뒀을 때 AI가 예상하는 수순이에요.' : 'AI의 수 뒤에 예상되는 수순이에요.' }), 'quiet'), cl = btn('돌아가기', close, 'pri');
      S.act(c.pv.length >= 2 && line, cl); cl.focus({ preventScroll: true });
      if (i === 0) { put([`AI의 수: ${Coach.whyX(fen, c.move, c.pv).text}`, '다른 후보를 눌러 이 수와 어디서 갈리는지 보세요.']); return; }
      if (!cache[i]) { put(['이 후보를 AI의 수와 견주어 보고 있어요…']); Eng.cancel('cand'); const r = await Coach.versus(fen, X, c, 'cand', () => open && cur === i && alive()); if (!r) return; cache[i] = r; }
      if (cur !== i || !open) return; put(cache[i].out); S.board.set({ arrows: [{ from: a, to: b, k: 'good' }].concat(cache[i].arrows) });
    };
    S.talk.textContent = 'AI가 살펴본 후보들이에요. 하나씩 눌러 AI의 수와 견주어 보세요.'; S.talk.classList.add('small');
    S.fb.className = 'fb'; S.fb.textContent = ''; S.fb.append(list, body); show(pick || 0);
  });
}
function playLine(S, fen, line, alive, o) {
  o = o || {}; const me = o.me || J.stm(fen), n = Math.min(line.length, o.max || 6), fens = [fen]; for (let i = 0; i < n; i++) { const f = J.push(fens[i], line[i]); if (!f) break; fens.push(f); }
  const keep = [...S.acts.children], st = Object.assign({}, S.board.st), fbKeep = [...S.fb.childNodes], fbCls = S.fb.className, talk = S.talk.textContent, small = S.talk.classList.contains('small'), mf = S.moveFn; S.moveFn = null; let i = 0;
  return new Promise((done) => {
    const close = () => { S.board.set(Object.assign(st, { arrows: st.arrows || [], marks: st.marks || [] })); S.talk.textContent = talk; S.talk.classList.toggle('small', small); S.fb.className = fbCls; S.fb.textContent = ''; S.fb.append(...fbKeep); S.act(...keep); S.moveFn = mf; done(); };
    const show = (d) => {
      if (!alive()) return; i = Math.max(0, Math.min(fens.length - 1, i + d)); const m = i ? line[i - 1] : null, mine = i && J.stm(fens[i - 1]) === me;
      if (d > 0 && m) snd('move'); S.board.set({ fen: fens[i], last: m, marks: [], arrows: [], moves: [] }, d > 0 ? m : undefined);
      S.talk.textContent = o.title || 'AI가 예상한 수순이에요. 실제 대국은 다르게 흘러갈 수 있어요.'; S.talk.classList.add('small');
      const cp = i && mine && o.cap ? o.cap(i, fens[i - 1], m, line) : null; S.note(cp ? 'warn' : 'info', cp ? `${i}. 나: ${cp}` : i ? `${i}. ${mine ? '나' : '상대'}: ${Coach.why(fens[i - 1], m, null, mine ? null : 'opp').replace(o.plain ? / ?[^.]*보다 이 수가 더 크다고 본 거예요\./ : /$^/, '')}` : (o.start || '여기서 시작해요. ‘다음 수’를 눌러 한 수씩 보세요.'));
      const nx = btn(i < fens.length - 1 ? `다음 수 (${i}/${fens.length - 1})` : '돌아가기', () => (i < fens.length - 1 ? show(1) : close()), 'pri');
      S.act(btn('닫기', close, 'quiet'), i > 0 && btn('이전 수', () => show(-1), 'quiet'), nx); nx.focus({ preventScroll: true });
    };
    show(0);
  });
}
/* 틀린 수에 대해 상대가 실제로 어떻게 받는지 */
async function wrongReason(before, nf, m, mate) {
  const g = J.grid(nf), inf = J.info(nf), op = J.stm(nf);
  if (mate) {
    if (!inf.check) return ['장군이 아니어서 상대에게 숨 돌릴 틈이 생겨요.', null];
    const K = op === 'cho' ? 'K' : 'k', L = inf.legal.filter((x) => !J.isPass(x)); const [, t] = J.split(m);
    const take = L.find((x) => J.split(x)[1] === t), run = L.find((x) => g[J.split(x)[0]] === K), r = take || run || L[0]; if (!r) return ['외통이 아니에요.', null];
    const n = J.pieceName(g[J.split(r)[0]]);
    return [take ? `장군 부른 기물이 상대 ${n}에게 잡혀요.` : run ? '궁이 이 칸으로 빠져나갈 수 있어요.' : `상대가 ${J.jo(n, '으로/로')} 막을 수 있어요.`, r];
  }
  let r = null; if (Eng.ready) { const x = await Eng.search({ fen: nf, depth: 9, movetime: 900, tag: 'why' }); r = x && x.lines[0]; }
  const fc = Coach.freeCaptures(g, op)[0];
  if (r) { const rc = J.isPass(r.move) ? null : g[J.split(r.move)[1]], big = fc && fc.net >= (rc ? Coach.val(rc) : 0) + 3, t = big ? null : Coach.punish(before, m, r.move, r.pv); if (t) return [t, r.move]; }
  if (fc && fc.net >= 2) return [Coach.punish(before, m, fc.from + fc.to) || '내 기물이 공짜로 잡혀요.', fc.from + fc.to];
  return ['당장 잃는 것은 없지만, 이 장면에는 그보다 훨씬 좋은 수가 숨어 있어요.', null];
}

/* 수업 걸음 하나. {clean} 반환 */
function runStep(S, s, o) {
  const tok = App.tok, alive = () => tok === App.tok; const next = o.next || '다음';
  const fen0 = s.setup ? J.startFen(J.SETUPS[s.setup[0]].cho, J.SETUPS[s.setup[1]].han) : s.piece ? null : s.pos ? fenOf(s.pos) : null;
  const arrows = (s.arrows || []).map((a) => { const bad = a.endsWith('!'); const [f, t] = J.split(a); return { from: f, to: t, k: bad ? 'bad' : 'good' }; });
  return new Promise((done) => {
    S.tapFn = S.moveFn = null; S.say(s.text || ''); S.extra.textContent = ''; S.below.textContent = ''; S.act();
    const end = (clean, label) => { S.act(btn(label || next, () => done({ clean }), 'pri')); $('.acts .pri').focus({ preventScroll: true }); };
    const showB = (x, anim) => S.board.set(Object.assign({ flip: false, last: null, marks: [], arrows, moves: [] }, x), anim);
    if (s.t === 'say') {
      const g = J.grid(fen0); const marks = s.show ? J.reach(g, s.show).map((q) => ({ sq: q, k: 'dot' })) : []; showB({ fen: fen0, marks }); if (s.sel === 'mate') showB({ fen: fen0, marks: ['e10', 'e9', 'f9'].map((q) => ({ sq: q, k: 'x' })) });
      end(true);
    } else if (s.t === 'quiz') {
      showB({ fen: fen0 || {} }); S.host.classList.toggle('blank', !fen0);
      const box = el('div', { class: 'opts' }); let clean = true; S.below.append(box);
      s.opts.forEach((t, i) => box.append(btn(t, (e) => { if (i === s.ans) { [...box.children].forEach((b) => { b.disabled = true; }); e.currentTarget.classList.add('right'); snd('ok'); S.note('ok', s.why); end(clean); } else { clean = false; e.currentTarget.disabled = true; e.currentTarget.classList.add('wrong'); snd('no'); S.note('no', s.no || '다시 한번 살펴보세요.'); } }, 'opt')));
    } else if (s.t === 'tap') {
      const dots = (s.marks || []).map((q) => ({ sq: q, k: 'dot' })); showB({ fen: fen0, marks: dots }); let clean = true, n = 0;
      S.tapFn = (q) => { if (s.marks ? !s.marks.includes(q) : !S.board.g[q]) return true; if (s.ok.includes(q)) { S.tapFn = null; snd('ok'); showB({ fen: fen0, marks: [{ sq: q, k: 'sel' }, { sq: q, k: 'yes' }] }); S.note('ok', s.yes); end(clean); } else { clean = false; n++; snd('no'); showB({ fen: fen0, marks: dots.concat([{ sq: q, k: 'no' }], n >= 2 ? s.ok.map((x) => ({ sq: x, k: 'hint' })) : []) }); S.note('no', (S.board.g[q] && !s.marks ? `그건 ${J.sideName(J.sideOf(S.board.g[q]))}의 ${J.jo(J.pieceName(S.board.g[q]), '이에요/예요')}. ` : '') + s.no); } return true; };
    } else if (s.t === 'stars') {
      const walls = s.extra ? pos(s.extra) : {}; let at = s.at, left = s.stars.slice(), n = 0, clean = true;
      const draw = (m) => { const g = Object.assign({}, walls, { [at]: s.piece }); showB({ fen: g, marks: left.map((q) => ({ sq: q, k: 'star' })), moves: left.length ? J.reach(g, at).map((t) => at + t) : [] }, m); };
      const reset = () => { at = s.at; left = s.stars.slice(); n = 0; S.note(); draw(); S.act(btn('처음부터', reset, 'quiet')); };
      S.moveFn = (m) => { const t = J.split(m)[1]; delete walls[t]; at = t; n++; const had = left.length; left = left.filter((q) => q !== t); draw(m); snd(left.length < had ? 'ok' : 'move');
        if (!left.length) { S.moveFn = null; const best = n <= s.par; S.note('ok', best ? `${n}수 만에 모았어요. 가장 짧은 길이에요!` : `${n}수 만에 모았어요. ${s.par}수로도 할 수 있어요.`); S.act(!best && btn('더 짧게 도전', () => { S.moveFn = keep; reset(); }, 'quiet'), btn(next, () => done({ clean }), 'pri')); } else if (n >= s.par + 6) S.note('info', '길이 꼬였다면 ‘처음부터’를 눌러 다시 해 보세요.'); };
      const keep = S.moveFn; reset();
    } else if (s.t === 'all') {
      const g = Object.assign({}, s.extra ? pos(s.extra) : {}, { [s.at]: s.piece }), ans = J.reach(g, s.at); let got = [], clean = true, tries = 0; const name = J.pieceName(s.piece);
      const draw = (more) => showB({ fen: g, marks: [{ sq: s.at, k: 'sel' }].concat(got.map((q) => ({ sq: q, k: 'dot' })), more || []) });
      const count = () => S.act(el('span', { class: 'cnt' }, `${got.length}칸 골랐어요`), btn('확인', check, 'pri'));
      const tap = (q) => { if (q === s.at) return true; got = got.includes(q) ? got.filter((x) => x !== q) : got.concat(q); snd('move'); S.note(); draw(); count(); return true; };
      const check = () => {
        const wrong = got.filter((q) => !ans.includes(q)), miss = ans.filter((q) => !got.includes(q)); if (!got.length) { S.note('info', '판에서 칸을 눌러 고르세요. 다시 누르면 취소돼요.'); return; }
        if (!wrong.length && !miss.length) { S.tapFn = null; snd('ok'); draw(ans.map((q) => ({ sq: q, k: 'yes' }))); S.note('ok', `${ans.length}칸 모두 찾았어요.`); end(clean); return; }
        clean = false; tries++; snd('no');
        if (tries >= 2) { S.tapFn = null; got = []; draw(ans.map((q) => ({ sq: q, k: 'dot' }))); S.note('no', `정답은 점이 있는 ${ans.length}칸이에요. ${WHYREACH[s.piece.toLowerCase()]}`); S.act(btn('지우고 다시 골라 보기', () => { tries = 0; S.tapFn = tap; S.note(); draw(); count(); }, 'pri')); return; }
        draw(wrong.map((q) => ({ sq: q, k: 'no' }))); S.note('no', [wrong.length ? `${name}가 갈 수 없는 칸이 ${wrong.length}개 있어요(X 표시).`.replace(/^(졸|궁|상)가/, '$1이') : '', miss.length ? `빠뜨린 칸이 ${miss.length}개 있어요.` : '', WHYREACH[s.piece.toLowerCase()]].filter(Boolean).join(' ')); count();
      };
      S.tapFn = tap; draw(); count();
    } else if (s.t === 'move') {
      let clean = true, n = 0; const legal = J.info(fen0).legal.filter((m) => !J.isPass(m));
      const ok = (m) => { const f = J.push(fen0, m); return s.goal === 'mate' ? J.isMate(f) : s.goal === 'check' ? J.info(f).check : s.goal === 'evade' ? true : s.ok.includes(m); };
      const go = () => { showB({ fen: fen0, moves: legal }); S.moveFn = play; S.act(n < 9 && btn('힌트', () => { clean = false; const m = legal.find(ok), [a, b] = J.split(m); S.note('info', '이 기물을 움직여 보세요.'); showB({ fen: fen0, moves: legal, marks: [{ sq: a, k: 'hint' }] }); S.act(btn('정답 보기', () => { S.note('info', '화살표대로 둬 보세요.'); showB({ fen: fen0, moves: legal, arrows: [{ from: a, to: b, k: 'good' }] }); S.act(); }, 'quiet')); }, 'quiet')); };
      const play = (m) => {
        S.moveFn = null; const f = J.push(fen0, m); if (ok(m)) { snd('ok'); const mt = J.isMate(f), mf = mt && Coach.mateFacts(f); showB({ fen: f, last: m, arrows: [], marks: mt ? mf.cover.map((q) => ({ sq: q, k: 'x' })) : [{ sq: J.split(m)[1], k: 'yes' }] }, m); S.note('ok', s.yes || (mt ? mf.text : s.goalNote === 'guard' ? '이제 마를 잡으면 내 차가 되잡아요. 상대는 손해라서 못 잡습니다.' : s.goal === 'evade' ? '장군에서 벗어났어요. 장군을 받으면 이렇게 벗어나는 수만 둘 수 있어요.' : Coach.why(fen0, m))); end(clean); } else { clean = false; n++; snd('no'); showB({ fen: f, last: m, arrows: [], marks: [{ sq: J.split(m)[1], k: 'no' }] }, m); S.note('no', s.no); S.act(btn('다시 해 보기', () => { S.note(); go(); }, 'pri')); }
      };
      go();
    } else if (s.t === 'bank') {
      (async () => {
        const all = PUZZLES.filter((p) => s.types.includes(p.t)), from = Math.min(s.skip || 0, Math.max(0, all.length - s.n)); const list = s.mix ? Store.choose(s.n, s.types) : all.slice(from, from + s.n); let c = 0;
        for (let i = 0; i < list.length; i++) {
          S.extra.textContent = list.length > 1 ? `${i + 1} / ${list.length}` : ''; S.say(s.text); const r = await runPuzzle(S, list[i], { keepTalk: true, showThreat: s.showThreat }); if (!alive()) return; if (r.clean) c++; else Store.miss(list[i].id); Store.d.seen[list[i].id] = (Store.d.seen[list[i].id] || 0) + 1; Store.rate(list[i].d, r.clean);
        } S.extra.textContent = ''; done({ clean: c === list.length, bank: [c, list.length] });
      })();
    } else if (s.t === 'line') runLine(S, s, done, next); else if (s.t === 'battle') runBattle(S, s, done, next);
  });
}
const WHYREACH = { r: '차는 막히기 전까지 곧게 가고, 상대 기물은 잡으며 멈춰요.', p: '졸은 앞과 옆으로 한 칸, 궁성에서는 앞쪽 대각선도 가요.', n: '마는 곧게 한 칸 갈 자리가 비어 있어야 해요.', b: '상은 지나가는 두 칸이 모두 비어 있어야 해요.', c: '포는 기물 하나를 다리 삼아 넘어야 하고, 같은 포는 넘지도 잡지도 못해요.', a: '사는 궁성 안에서 그어진 선을 따라 한 칸 가요.', k: '궁은 궁성 안에서 그어진 선을 따라 한 칸 가요.' };

/* 정석 따라 두기 */
async function runLine(S, s, done, next) {
  const tok = App.tok, B = BOOK[s.book], ms = B.moves.split(' ').slice(0, s.plies); let fen = J.startFen(B.cho, B.han), clean = true, last = null; S.board.set({ fen, flip: false, last: null, marks: [], arrows: [], moves: [] });
  for (let i = 0; i < ms.length; i += 2) {
    const m = ms[i], [a, b] = J.split(m); let miss = 0;
    await new Promise((ok) => {
      const put = (o2) => S.board.set(Object.assign({ fen, last, marks: [], arrows: s.ask ? [] : [{ from: a, to: b, k: 'good' }], moves: J.info(fen).legal.filter((x) => !J.isPass(x)) }, o2)); S.extra.textContent = `${i / 2 + 1} / ${Math.ceil(ms.length / 2)}`; put();
      const hint = () => { clean = false; miss++; S.note('info', miss > 1 ? '화살표대로 둬 보세요.' : B.plan && B.plan[i] ? '이 수의 구상을 떠올려 보세요: ' + B.plan[i] : '이런 일을 하는 수예요: ' + Coach.why(fen, m)); put(miss > 1 ? { arrows: [{ from: a, to: b, k: 'good' }] } : { marks: [{ sq: a, k: 'hint' }] }); };
      S.act(s.ask && btn('힌트', hint, 'quiet'));
      S.moveFn = async (x) => {
        if (x !== m) {
          snd('no'); if (s.ask) clean = false; const f0 = fen; S.note('no', s.ask ? '둘 수는 있지만 정석과 달라요. 다시 떠올려 보세요.' : '여기서는 화살표대로 둬 볼게요. 먼저 그대로 따라 두면서 수마다 이유를 읽어 보세요.'); put();
          if (s.ask && Eng.ready) { const [A, B2] = await Promise.all([Eng.search({ fen: f0, depth: 9, movetime: 500, moves: [m], tag: 'why' }), Eng.search({ fen: f0, depth: 9, movetime: 500, moves: [x], tag: 'why' })]); if (tok !== App.tok || fen !== f0 || !A || !B2 || !A.lines[0] || !B2.lines[0] || !$('.fb.no')) return; const d = A.lines[0].s - B2.lines[0].s, pn = Coach.punish(f0, x, B2.lines[0].pv[1], B2.lines[0].pv.slice(1)); S.more(d <= 40 ? '방금 둔 수도 값은 같아요. 틀린 수가 아니에요. 실전에서는 그렇게 둬도 돼요. 여기서는 이 수업의 수순을 이어 가려고 같은 수를 찾는 거예요.' : (pn || `AI는 방금 둔 수를 정석보다 ${d >= 75 ? `기물 점수로 약 ${Math.round(d / 50)}점` : '조금'} 낮게 봐요.`)); }
          return;
        }
        S.moveFn = null; snd('move'); const X = Coach.whyX(fen, m); fen = J.push(fen, m); last = m; S.board.set({ fen, last, arrows: X.arrows.slice(0, 2), marks: [], moves: [] }, m); S.talk.classList.add('small'); S.note('ok', X.text); if (B.plan && B.plan[i]) S.more('구상: ' + B.plan[i]); ok(); };
    });
    if (tok !== App.tok) return; const r = ms[i + 1]; if (r) {
      if (!s.ask) await new Promise((ok) => S.act(btn('상대 수 보기', ok, 'pri'))); else await wait(700); if (tok !== App.tok) return;
      const X = Coach.whyX(fen, r, null, 'opp'); fen = J.push(fen, r); last = r; snd('move'); S.board.set({ fen, last, moves: [], arrows: s.ask ? [] : X.arrows.slice(0, 2).map((z) => Object.assign({}, z, { k: 'bad' })) }, r); if (!s.ask) { S.note('info', '상대: ' + X.text); if (B.plan && B.plan[i + 1]) S.more('구상: ' + B.plan[i + 1]); if (i + 2 >= ms.length) { await new Promise((ok) => { const nb = btn('정리 보기', ok, 'pri'); S.act(nb); nb.focus({ preventScroll: true }); }); if (tok !== App.tok) return; } }
    }
  }
  S.extra.textContent = ''; S.note('ok', s.ask ? (clean ? '수순을 도움 없이 끝까지 떠올렸어요.' : '끝까지 왔어요. 며칠 뒤 복습에서 다시 만나요.') : (B.sum ? B.sum + ' ' : '여기까지가 정석의 뼈대예요. ') + '이제 화살표 없이 해 볼게요.'); S.act(btn(next, () => done({ clean }), 'pri'));
}
/* 목표가 있는 작은 대국 */
async function runBattle(S, s, done, next) {
  const tok = App.tok; let fen = fenOf(s.pos), left = s.limit, hist = [fen];
  const stopMsg = (kind, t, again) => { S.moveFn = null; S.note(kind, t); S.act(again && btn(kind === 'ok' ? '한 번 더' : '다시 도전', () => runBattle(S, s, done, next), kind === 'ok' ? 'quiet' : 'pri'), btn(kind === 'ok' ? next : '넘어가기', () => done({ clean: kind === 'ok' }), kind === 'ok' ? 'pri' : 'quiet')); };
  S.note(); S.act(); if (!Eng.ready) { S.note('info', '상대 AI를 준비하고 있어요…'); await Eng.boot; if (tok !== App.tok) return; if (!Eng.ready) { stopMsg('info', '이 환경에서는 AI 상대를 켤 수 없어요. 다음으로 넘어가도 괜찮아요.', false); return; } S.note(); }
  const turn = (last, anim) => { S.extra.textContent = `남은 수 ${left}`; S.board.set({ fen, last, flip: false, marks: [], arrows: [], moves: J.info(fen).legal.filter((x) => !J.isPass(x) && !J.info(J.push(fen, x)).bikjang) }, anim); S.act(hist.length > 1 && btn('한 수 무르기', () => { hist.pop(); fen = hist[hist.length - 1]; left++; S.note(); turn(null); }, 'quiet')); S.moveFn = play; if (J.info(fen).bikjang) S.note('info', '빅장이에요. 두 궁이 마주 보고 있어서, 궁을 옆으로 비키거나 사이를 막는 수만 둘 수 있어요.'); };
  const play = async (m) => {
    const nf = J.push(fen, m); if (!nf) return; S.moveFn = null; left--; fen = nf; snd('move'); S.board.set({ fen, last: m, moves: [] }, m); S.act(); S.extra.textContent = `남은 수 ${left}`; const g = J.grid(fen), v = Object.values(g);
    if (J.isMate(fen)) { snd('ok'); stopMsg('ok', '외통! ' + Coach.mateFacts(fen).text, true); return; } if (s.goal === 'pawns' && !v.includes('p')) { snd('ok'); stopMsg('ok', `병을 모두 잡았어요. ${left}수를 남기고 성공!`, true); return; }
    if (left <= 0) { stopMsg('no', '수를 다 썼어요. 한 수로 두 가지 일을 할 자리를 찾아보세요.', true); return; }
    await wait(350); const mv = await aiPick(fen, s.goal === 'pawns' ? 3 : 7, true); if (tok !== App.tok || !mv) return; const cap = J.grid(fen)[J.split(mv)[1]]; fen = J.push(fen, mv); snd('move');
    if (cap && !J.isPass(mv) && J.sideOf(cap) === 'cho') { S.board.set({ fen, last: mv, moves: [] }, mv); if (!Object.values(J.grid(fen)).includes('R')) { stopMsg('no', '차가 잡혔어요. 두기 전에 잡힐 자리인지 확인해 보세요.', true); return; } S.note('info', `${J.jo(J.pieceName(cap), '이/가')} 잡혔어요. 무르고 다시 생각해도 돼요.`); } else S.note();
    hist.push(fen); turn(mv, mv);
  };
  turn(null);
}
/* 대국 상대. 낮은 단계는 일부러 엉뚱한 수를 섞는다 */
const LEVELS = [null, { n: '새싹', miss: 0.55, depth: 2 }, { n: '입문', miss: 0.38, depth: 2 }, { n: '초보', miss: 0.25, depth: 3 }, { n: '동네', miss: 0.14, depth: 4 }, { n: '기원', miss: 0.06, depth: 5 }, { n: '유단자 도전', skill: 6, depth: 7 }, { n: '유단자', skill: 12, depth: 9 }, { n: '고수', skill: 18, depth: 12, ms: 1500 }, { n: '사범', depth: 15, ms: 2500 }, { n: '명인', depth: 20, ms: 6000 }];
async function aiPick(fen, lv, noBik) {
  const L = LEVELS[lv], inf = J.info(fen); let legal = inf.legal.filter((m) => !J.isPass(m)); if (!legal.length) return inf.legal[0] || null;
  if (noBik) { const f = legal.filter((m) => !J.info(J.push(fen, m)).bikjang); if (f.length) legal = f; } /* 연습 대국에서는 빅장을 만들지 않는다 */
  if (L.miss && Math.random() < L.miss) return legal[Math.floor(Math.random() * legal.length)];
  const r = await Eng.search({ fen, depth: L.depth, movetime: L.ms || 1000, multipv: L.miss ? 1 : lv < 9 ? 3 : 2, skill: L.skill, tag: 'ai', moves: noBik ? legal : null }); if (!r || !r.lines.length) return null;
  const near = r.lines.filter((x) => r.lines[0].s - x.s <= 15); return L.skill != null && L.skill < 20 ? r.best : near[Math.floor(Math.random() * near.length)].move;
}
