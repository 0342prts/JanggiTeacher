/* 화면 이동과 오늘·수업·문제·설정 */
'use strict';
const RECAP = { board: '궁이 도망갈 곳이 없어지면 게임이 끝나요.', rook: '차는 곧게, 막힐 때까지.', pawn: '졸은 앞과 옆으로. 뒤로는 못 가요.', horse: '마는 곧게 한 칸, 비스듬히 한 칸. 첫 칸이 막히면 못 가요.', elephant: '상은 곧게 한 칸, 비스듬히 두 칸.', cannon: '포는 하나를 넘어야 하고, 포끼리는 넘지도 잡지도 못해요.', palace: '궁성 안에서는 그어진 대각선도 길이에요.', mix1: '이제 모든 기물을 움직일 수 있어요. 바로 대국을 해 봐도 좋아요.', value: '차 13, 포 7, 마 5, 상 3, 사 3, 졸 2.', free: '잡기 전에 “되잡히나?”를 먼저 확인해요.', escape: '노림을 받으면 피하기, 지키기, 막기.', mini1: '한 수로 두 가지 일을 하면 빨라져요.', check: '멍군은 피하기, 막기, 잡기.', mate1: '외통은 장군보다 ‘도망갈 칸’을 먼저 봐요.', mate1b: '여러 기물이 칸을 나눠 막으면 외통이 돼요.', rules: '연달아 쉬면 점수로 승부. 한은 덤 1.5점.', mini2: '한 차는 장군, 한 차는 옆줄.', fork: '한 번에 둘을 노리면 하나는 얻어요.', chk: '장군과 노림을 합치면 상대가 막을 틈이 없어요.', mate2: '장군, 응수, 외통. 세 걸음을 머릿속에서 먼저 둬 봐요.', setup: '상차림은 왼쪽부터 읽어요.', plan: '차길 열기, 마 내보내기, 궁 안정.', lineA: '맞상은 가운데 졸 싸움과 면포가 중심이에요.', lineB: '엇상은 상이 빨리 부딪쳐요.', lineC: '원앙마 상대로는 면포로 먼저 압박해요.', lineD: '단단한 싸움에서는 차길과 졸의 짝이 중요해요.', habit: '상대의 노림, 공짜와 장군, 내 약점.', mate3: '강한 장군부터 차례로 읽어요.' };
const LESSONS = COURSE.flatMap((c) => c.lessons.map((l) => Object.assign(l, { ch: c }))); LESSONS.forEach((l) => { l.key = RECAP[l.id]; });
Object.assign(App, {
  routes: { home: () => App.home(), learn: () => App.learn(), train: () => App.train(), play: () => Play.setup(), set: () => App.settings() },
  go(r) { if (location.hash === '#' + r) this.route(); else location.hash = r; },
  route() {
    this.tok++; Eng.cancel(); const r = (location.hash.slice(1) || 'home').split('/'); if (!Store.d.start && r[0] !== 'lab') return this.welcome();
    document.body.classList.remove('focus'); document.querySelectorAll('nav a[data-r]').forEach((a) => { const on = a.dataset.r === r[0]; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (r[0] === 'lesson') return this.lesson(LESSONS.find((l) => l.id === r[1]) || LESSONS[0]); if (r[0] === 'drill') return this.drill(r[1]); (this.routes[r[0]] || this.routes.home)(); scrollTo(0, 0);
  },
  page(...k) { const m = $('#main'); m.className = 'page'; m.textContent = ''; m.append(...k.filter(Boolean)); },
  engineMsg() { return Eng.failed && Eng.failed.includes('not-isolated') ? 'AI 상대를 켜려면 폴더 안의 실행 파일로 열어야 해요. 수업과 문제 풀기는 지금도 할 수 있어요.' : 'AI 상대를 켜지 못했어요. 크롬이나 엣지 최신 버전으로 열어 주세요. 수업과 문제 풀기는 지금도 할 수 있어요.'; },
  welcome() {
    document.body.classList.add('focus'); const pick = (start, rating, level, done, to) => { Object.assign(Store.d, { start, rating, level }); done.forEach((id) => { Store.d.lessons[id] = { skip: true }; }); if (start !== 'new') App.set.pieces = start === 'mid' ? 'hanja' : 'both'; Store.save(); this.go(to); };
    const ch = (i) => COURSE.slice(0, i).flatMap((c) => c.lessons.map((l) => l.id)); const opt = (t, d, f) => el('button', { type: 'button', class: 'pick', on: { click: f } }, el('b', {}, t), el('span', {}, d));
    const host = el('div', { class: 'boardbox' }); $('#main').className = 'welcome'; $('#main').textContent = '';
    $('#main').append(host, el('section', {}, el('h1', {}, '장기, 어디까지 알고 있나요?'), el('p', { class: 'sub' }, '고른 답에 맞춰 첫 수업과 상대를 정해 드려요. 나중에 언제든 바꿀 수 있어요.'),
      opt('처음이에요', '기물 이름부터 하나씩. 첫 수업은 2분이면 끝나요.', () => pick('new', 480, 1, [], 'lesson/board')), opt('움직이는 법은 알아요', '잡고 지키는 법, 외통부터 시작해요.', () => pick('basic', 650, 2, ch(1), 'home')), opt('자주 둬요', '전술과 포진으로 바로 들어가요.', () => pick('mid', 950, 5, ch(3), 'home'))));
    new Board(host, { still: true }).set({ fen: fenOf(START), marks: [], arrows: [], moves: [] });
  },
  nextLesson() { return LESSONS.find((l) => !Store.d.lessons[l.id]); },
  home() {
    const D = Store.d, due = Store.due().length, nx = this.nextLesson(), rev = Store.did('review'), les = Store.did('lesson'), tr = Store.did('train'), pl = Store.did('play');
    const early = nx && nx.ch.id === 'c1';
    const items = [ (due || rev) && { ok: !due, t: '복습', d: due ? `다시 볼 때가 된 것 ${due}개 · ${Math.max(1, Math.round(Math.min(due, 12) * 0.5))}분` : '오늘 복습을 마쳤어요', go: 'drill/review' },
      nx && { ok: les > 0, t: '수업', d: `${nx.name} · ${nx.min}분`, go: 'lesson/' + nx.id }, !early && { ok: tr > 0, t: '문제 풀기', d: tr ? `오늘 ${tr}세트 풀었어요` : '내 실력에 맞춘 8문제 · 5분', go: 'drill/mix' }, !early && { ok: pl > 0, t: '대국', d: D.game ? '두던 대국 이어 두기' : `${D.level}단계 ‘${LEVELS[D.level].n}’와 한 판 · 15분`, go: 'play' } ].filter(Boolean);
    const now = items.find((x) => !x.ok), first = !Object.values(D.lessons).some((l) => !l.skip) && !D.games.length && !tr;
    const days = [...Array(7)].map((_, i) => { const k = Store.today(i - 6), on = !!D.days[k]; return el('i', { class: on ? 'on' : '', title: k }, '일월화수목금토'[new Date(Date.now() + (i - 6) * 864e5).getDay()]); });
    const doneN = LESSONS.filter((l) => D.lessons[l.id]).length;
    this.page(el('section', { class: 'today' }, el('h1', {}, now ? (first ? '첫 공부를 시작해 볼까요?' : '오늘의 공부') : '오늘 공부를 다 했어요'), el('p', { class: 'sub' }, now ? '위에서부터 하나씩. 하나만 해도 충분해요.' : '더 하고 싶다면 아래에서 골라 보세요. 쉬는 것도 기억에 도움이 돼요.'),
      el('ol', { class: 'plan' }, items.map((x) => el('li', { class: x.ok ? 'done' : x === now ? 'now' : '' }, el('a', { href: '#' + x.go }, el('span', { class: 'dot', 'aria-label': x.ok ? '마침' : '' }), el('b', {}, x.t), el('span', {}, x.d), x === now ? el('em', {}, '시작') : null))))),
    el('section', { class: 'stat' }, el('div', {}, el('span', { class: 'sub' }, '최근 7일'), el('div', { class: 'days' }, days)), el('div', {}, el('span', { class: 'sub' }, '수업'), el('b', {}, `${doneN} / ${LESSONS.length}`)), !early && el('div', {}, el('span', { class: 'sub' }, '문제 실력'), el('b', {}, String(D.rating)))));
  },
  learn() {
    const D = Store.d, nx = this.nextLesson();
    this.page(el('h1', {}, '수업'), el('p', { class: 'sub' }, '순서대로 하면 가장 좋지만, 아는 것은 건너뛰어도 돼요.'), ...COURSE.map((c, i) => {
      const n = c.lessons.filter((l) => D.lessons[l.id]).length, open = nx ? nx.ch === c : i === 0;
      return el('details', { class: 'chap', open }, el('summary', {}, el('span', { class: 'no' }, String(i + 1)), el('span', { class: 'nm' }, el('b', {}, c.name), el('span', { class: 'sub' }, c.sub)), el('span', { class: 'sub' }, n === c.lessons.length ? '마침' : `${n} / ${c.lessons.length}`)),
        el('ul', {}, c.lessons.map((l) => { const d = D.lessons[l.id]; return el('li', { class: d ? 'done' : l === nx ? 'now' : '' }, el('a', { href: '#lesson/' + l.id }, el('span', { class: 'dot' }), el('b', {}, l.name), el('span', { class: 'sub' }, d && !d.skip ? (d.clean === d.n ? '모두 한 번에' : `${d.n}개 중 ${d.clean}개 한 번에`) : d ? '건너뜀' : `${l.min}분`))); })));
    }));
  },
  async lesson(l) {
    const tok = this.tok, S = Stage({ title: l.name, exit: () => this.go('learn') }), n = l.steps.length; let clean = 0, tot = 0;
    for (let i = 0; i < n; i++) {
      S.progress(i, n); S.host.classList.remove('blank'); const s = l.steps[i], r = await runStep(S, s, { next: i === n - 1 ? '마치기' : '다음' }); if (tok !== this.tok) return;
      if (r.bank) { clean += r.bank[0]; tot += r.bank[1]; } else if (s.t !== 'say') { tot++; if (r.clean) clean++; if (['all', 'move', 'tap'].includes(s.t) || (s.t === 'line' && s.ask)) { const id = `L:${l.id}:${i}`; if (!r.clean) Store.miss(id); else if (!Store.d.srs[id] && (s.t === 'all' || s.t === 'line')) { Store.d.srs[id] = { box: 1, due: Store.today(1) }; } } }
    }
    Store.d.lessons[l.id] = { clean, n: tot, d: Store.today() }; Store.mark('lesson'); S.progress(n, n); S.host.classList.remove('blank'); S.tapFn = S.moveFn = null; S.extra.textContent = ''; S.below.textContent = ''; S.board.set({ marks: [], arrows: [], moves: [] });
    const nx = LESSONS[LESSONS.indexOf(l) + 1], last = !nx || nx.ch !== l.ch; S.say(last ? `‘${l.ch.name}’ 단원을 마쳤어요!` : '수업을 마쳤어요.'); S.note('info', l.key || ''); if (tot) S.below.append(el('p', { class: 'sub' }, clean === tot ? `${tot}개 모두 도움 없이 해냈어요.` : `${tot}개 중 ${clean}개를 한 번에 해냈어요. 놓친 것은 복습에서 다시 만나요.`));
    S.act(btn('그만하기', () => this.go('home'), 'quiet'), l.id === 'mix1' && btn('첫 대국 하기', () => this.go('play'), 'quiet'), nx && btn(`다음: ${nx.name.split(' — ')[0]}`, () => this.go('lesson/' + nx.id), 'pri')); const p = $('.acts .pri'); if (p) p.focus({ preventScroll: true });
  },
  THEMES: [['mate', '외통', '한 수부터 세 수까지', ['m1', 'm2', 'm3']], ['free', '공짜 잡기', '지키는 기물이 없는지 확인하기', ['free']], ['def', '노림 막기', '상대의 다음 수를 먼저 읽기', ['def']], ['combo', '이득 보는 기술', '양걸이, 장군 이용, 교환', ['fork', 'chk', 'trade', 'plan']]],
  train() {
    const D = Store.d, due = Store.due().length; const row = (go, t, d, e) => el('li', {}, el('a', { href: '#drill/' + go }, el('b', {}, t), el('span', { class: 'sub' }, d), el('span', { class: 'sub' }, e)));
    this.page(el('h1', {}, '문제 풀기'), el('div', { class: 'cta' }, el('div', {}, el('b', {}, '오늘의 8문제'), el('p', { class: 'sub' }, `여러 종류를 섞어 실력(${D.rating})에 맞춰 골라 드려요. 섞어 풀면 실전에서 더 잘 떠올라요.`)), el('a', { class: 'btn pri', href: '#drill/mix' }, '시작')),
      due ? el('div', { class: 'cta plain' }, el('div', {}, el('b', {}, `복습 ${due}개`), el('p', { class: 'sub' }, '틀렸던 것을 잊을 때쯤 다시 보여 드려요.')), el('a', { class: 'btn', href: '#drill/review' }, '복습하기')) : null,
      el('h2', {}, '한 가지만 골라 연습'), el('ul', { class: 'rows' }, this.THEMES.map(([id, t, d, ty]) => { const all = PUZZLES.filter((p) => ty.includes(p.t)); return row(id, t, d, `${all.filter((p) => D.seen[p.id]).length} / ${all.length}`); })));
  },
  async drill(kind) {
    const D = Store.d, th = this.THEMES.find((t) => t[0] === kind), rev = kind === 'review'; const back = () => this.go(rev ? 'home' : 'train'); let list;
    if (rev) list = Store.due().slice(0, 12); else list = Store.choose(8, th && th[3]).map((p) => p.id); const tok = this.tok, S = Stage({ title: rev ? '복습' : th ? th[1] : '오늘의 문제', exit: back });
    if (!list.length) { S.board.set({ fen: fenOf(START) }); S.say(rev ? '지금 복습할 것이 없어요.' : '이 종류의 문제를 모두 복습 목록에 넣었어요.'); S.act(btn('돌아가기', back, 'pri')); return; }
    const r0 = D.rating, tell = D.rating < 800 || th; let ok = 0, tot = list.length; const missed = [];
    const one = async (id, again) => {
      if (id[0] === 'L') { const [, lid, i] = id.split(':'), l = LESSONS.find((x) => x.id === lid), s = l && l.steps[+i]; if (!s || s.t === 'bank') { delete D.srs[id]; return true; } const r = await runStep(S, s, {}); S.extra.textContent = ''; S.below.textContent = ''; return r.clean; }
      const p = Store.puzzle(id); if (!p) { delete D.srs[id]; return true; } S.below.textContent = ''; S.extra.textContent = again ? '아까 놓친 문제' : ''; const r = await runPuzzle(S, p, { ask: tell || p.t === 'my' || rev ? ASK[p.t] : '가장 좋은 수를 찾으세요.' }); return r.clean;
    };
    for (let i = 0; i < list.length; i++) { S.progress(i, tot); const id = list[i], clean = await one(id); if (tok !== this.tok) return; if (clean) ok++; else missed.push(id); if (rev) { if (clean) Store.hit(id); else Store.miss(id); } else { const p = Store.puzzle(id); D.seen[id] = (D.seen[id] || 0) + 1; Store.rate(p.d, clean); if (!clean) Store.miss(id); } Store.save(); }
    for (const id of missed) { S.progress(tot, tot); await one(id, true); if (tok !== this.tok) return; if (D.srs[id]) { D.srs[id].box = 1; D.srs[id].due = Store.today(1); } Store.save(); }
    Store.mark(rev ? 'review' : 'train'); S.progress(tot, tot); S.moveFn = S.tapFn = null; S.extra.textContent = ''; S.below.textContent = ''; S.board.set({ marks: [], arrows: [], moves: [] }); S.say(`${tot}개 중 ${ok}개를 한 번에 맞혔어요.`); const diff = D.rating - r0;
    S.note('info', (missed.length ? '놓친 문제는 끝에서 다시 풀었고, 내일 한 번 더 나와요.' : '모두 도움 없이 풀었어요.') + (rev ? '' : ` 문제 실력 ${D.rating} (${diff >= 0 ? '+' : '−'}${Math.abs(diff)})`)); S.act(!rev && btn('8문제 더', () => { this.tok++; this.drill(kind); }, 'quiet'), btn('마치기', () => this.go('home'), 'pri'));
  },
  settings() {
    const s = this.set, host = el('div', { class: 'boardbox mini' }), save = () => { Store.save(); this.settings(); };
    const seg = (k, o) => el('div', { class: 'seg', role: 'radiogroup' }, o.map(([v, t]) => el('button', { type: 'button', role: 'radio', 'aria-checked': String(s[k] === v), class: s[k] === v ? 'on' : '', on: { click: () => { s[k] = v; save(); } } }, t)));
    const reset = btn('기록 모두 지우기', () => { reset.replaceWith(el('span', { class: 'acts in' }, btn('정말 지우기', () => { localStorage.removeItem(Store.KEY); location.hash = ''; location.reload(); }, ''), btn('취소', () => this.settings(), 'quiet'))); }, 'quiet');
    const file = el('input', { type: 'file', accept: '.json', hidden: true, on: { change: async (e) => { try { const x = JSON.parse(await e.target.files[0].text()); if (x.v !== 2) throw 0; localStorage.setItem(Store.KEY, JSON.stringify(x)); location.hash = 'home'; location.reload(); } catch (_) { msg.textContent = '이 파일은 학습 기록이 아니에요.'; } } } }), msg = el('p', { class: 'sub' }, '기록은 이 브라우저에만 저장돼요. 컴퓨터를 옮길 때 내보내기를 쓰세요.');
    this.page(el('h1', {}, '설정'), el('div', { class: 'form' }, el('label', {}, '기물 글자'), el('div', {}, seg('pieces', [['both', '한자+한글'], ['hanja', '한자'], ['hangul', '한글']]), host), el('label', {}, '줄 번호'), seg('coords', [[false, '숨기기'], [true, '보이기']]), el('label', {}, '소리'), seg('sound', [[true, '켜기'], [false, '끄기']]),
      el('label', {}, '학습 기록'), el('div', {}, msg, el('div', { class: 'acts in' }, btn('내보내기', () => { const a = el('a', { download: '장기공부_기록.json', href: URL.createObjectURL(new Blob([JSON.stringify(Store.d)], { type: 'application/json' })) }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }), btn('가져오기', () => file.click()), file, reset))),
    el('p', { class: 'sub lic' }, '엔진 Fairy-Stockfish와 규칙 라이브러리 ffish.js는 GPL-3.0, 기물 그림은 Leo Ha(Yeo123)의 작품으로 GFDL을 따릅니다.'));
    const b = new Board(host, { still: true }); b.set({ fen: fenOf(START) }); b.svg.setAttribute('viewBox', '0 380 560 240');
  },
  toLab(G) { const f = Play.fens(G); const tree = []; let at = tree; G.moves.forEach((u) => { const n = { u, ch: [] }; at.push(n); at = n.ch; }); try { localStorage.setItem('ajg-autosave-v1', JSON.stringify({ app: 'AI 장기 공부방', version: 1, han: null, cho: null, mySide: G.me, oppMode: 'human', startFen: G.start, tree })); } catch (e) { /* 무시 */ } location.href = 'lab.html'; return f; },
});
window.addEventListener('hashchange', () => App.route());
document.addEventListener('click', (e) => { document.querySelectorAll('details.menu[open]').forEach((d) => { if (!d.contains(e.target) || e.target.closest('.pop')) d.open = false; }); });
window.addEventListener('load', async () => {
  Store.load(); App.set = Store.d.set; while (!window.ffReady) await wait(20); J.use(Module); App.route();
  Eng.start(Math.max(1, Math.min((navigator.hardwareConcurrency || 2) - 1, 4)), 64);
});
