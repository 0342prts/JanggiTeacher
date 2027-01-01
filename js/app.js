/* 화면 이동과 오늘·수업·문제·설정 */
'use strict';
const RECAP = { board: '궁이 도망갈 곳이 없어지면 게임이 끝나요.', rook: '차는 곧게, 막힐 때까지.', pawn: '졸은 앞과 옆으로. 뒤로는 못 가요.', horse: '마는 곧게 한 칸, 비스듬히 한 칸. 첫 칸이 막히면 못 가요.', elephant: '상은 곧게 한 칸, 비스듬히 두 칸.', cannon: '포는 하나를 넘어야 하고, 포끼리는 넘지도 잡지도 못해요.', palace: '궁성 안에서는 그어진 대각선도 길이에요.', mix1: '이제 모든 기물을 움직일 수 있어요. 바로 대국을 해 봐도 좋아요.', value: '차 13, 포 7, 마 5, 상 3, 사 3, 졸 2.', free: '잡기 전에 “되잡히나?”를 먼저 확인해요.', escape: '노림을 받으면 피하기, 지키기, 막기.', mini1: '한 수로 두 가지 일을 하면 빨라져요.', check: '멍군은 피하기, 막기, 잡기.', mate1: '외통은 장군보다 ‘도망갈 칸’을 먼저 봐요.', mate1b: '여러 기물이 칸을 나눠 막으면 외통이 돼요.', rules: '연달아 쉬면 점수로 승부. 한은 덤 1.5점.', mini2: '한 차는 장군, 한 차는 옆줄.', fork: '한 번에 둘을 노리면 하나는 얻어요.', chk: '장군과 노림을 합치면 상대가 막을 틈이 없어요.', mate2: '장군, 응수, 외통. 세 걸음을 머릿속에서 먼저 둬 봐요.', setup: '상차림은 왼쪽부터 읽어요.', plan: '차길 열기, 마 내보내기, 궁 안정.', lineA: '맞상은 가운데 졸 싸움과 면포가 중심이에요.', lineB: '엇상은 상이 빨리 부딪쳐요.', lineC: '원앙마 상대로는 면포로 먼저 압박해요.', lineD: '단단한 싸움에서는 차길과 졸의 짝이 중요해요.', habit: '상대의 노림, 공짜와 장군, 내 약점.', mate3: '강한 장군부터 차례로 읽어요.' };
const LESSONS = COURSE.flatMap((c) => c.lessons.map((l) => Object.assign(l, { ch: c }))); LESSONS.forEach((l) => { l.key = RECAP[l.id]; });
Object.assign(App, {
  routes: { home: () => App.home(), learn: () => App.learn(), train: () => App.train(), play: () => Play.setup(), set: () => App.settings() },
  go(r) { if (location.hash === '#' + r) this.route(); else location.hash = r; },
  route() {
    const lab = $('a[href="lab.html"]'); if (lab) lab.hidden = Store.d.start === 'new' && LESSONS.filter((l) => Store.d.lessons[l.id]).length < 12; // 초보에게는 분석 도구를 나중에 보여 준다
    this.tok++; Eng.cancel(); const r = (location.hash.slice(1) || 'home').split('/'); if (!Store.d.start && r[0] !== 'lab') return this.welcome();
    document.body.classList.remove('focus'); document.querySelectorAll('nav a[data-r]').forEach((a) => { const on = a.dataset.r === r[0]; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    if (r[0] === 'lesson') return this.lesson(LESSONS.find((l) => l.id === r[1]) || LESSONS[0]); if (r[0] === 'drill') return this.drill(r[1]); (this.routes[r[0]] || this.routes.home)(); scrollTo(0, 0);
  },
  page(...k) { const m = $('#main'); m.className = 'page'; m.textContent = ''; m.append(...k.filter(Boolean)); },
  engineMsg() { return Eng.failed && Eng.failed.includes('not-isolated') ? 'AI 상대를 켜려면 폴더 안의 실행 파일로 열어야 해요. 수업과 문제 풀기는 지금도 할 수 있어요.' : 'AI 상대를 켜지 못했어요. 크롬이나 엣지 최신 버전으로 열어 주세요. 수업과 문제 풀기는 지금도 할 수 있어요.'; },
  welcome() {
    document.body.classList.add('focus'); const pick = (start, rating, level, done, to) => { Object.assign(Store.d, { start, rating, level }); done.forEach((id) => { Store.d.lessons[id] = { skip: true }; }); App.set.pieces = start === 'mid' ? 'hanja' : start === 'new' ? 'hangul' : 'both'; Store.save(); this.go(to); };
    const ch = (i) => COURSE.slice(0, i).flatMap((c) => c.lessons.map((l) => l.id)); const opt = (t, d, f) => el('button', { type: 'button', class: 'pick', on: { click: f } }, el('b', {}, t), el('span', {}, d));
    const host = el('div', { class: 'boardbox' }); $('#main').className = 'welcome'; $('#main').textContent = '';
    $('#main').append(host, el('section', {}, el('h1', {}, '장기, 어디까지 알고 있나요?'), el('p', { class: 'sub' }, '고른 답에 맞춰 첫 수업과 상대를 정해 드려요. 나중에 언제든 바꿀 수 있어요.'),
      opt('처음이에요', '기물 이름부터 하나씩. 첫 수업은 2분이면 끝나요.', () => pick('new', 480, 1, [], 'lesson/board')), opt('움직이는 법은 알아요', '잡고 지키는 법, 외통부터 시작해요.', () => pick('basic', 650, 2, ch(1), 'home')), opt('자주 둬요', '전술과 포진으로 바로 들어가요.', () => pick('mid', 950, 7, ch(3), 'home'))));
    new Board(host, { still: true }).set({ fen: fenOf(START), marks: [], arrows: [], moves: [] });
  },
  nextLesson() { return LESSONS.find((l) => !Store.d.lessons[l.id]); },
  home() {
    const D = Store.d, due = Store.due().length, nx = this.nextLesson(), rev = Store.did('review'), les = Store.did('lesson'), tr = Store.did('train'), pl = Store.did('play');
    const early = nx && nx.ch.id === 'c1', noPz = !Store.open().length;
    const items = [ (due || rev) && { ok: !due, t: '복습', d: due ? `다시 볼 때가 된 것 ${due}개 · ${Math.max(1, Math.round(Math.min(due, 12) * 0.5))}분` : '오늘 복습을 마쳤어요', go: 'drill/review' },
      nx && { ok: les > 0, t: '수업', d: les ? `오늘 ${les}개 마쳤어요. 다음은 ‘${nx.name.split(' — ')[0]}’` : `${nx.name} · ${nx.min}분`, go: 'lesson/' + nx.id }, !noPz && { ok: tr > 0, t: '문제 풀기', d: tr ? `오늘 ${tr}세트 풀었어요` : '내 실력에 맞춘 8문제 · 5분', go: 'drill/mix' }, !early && SCENES.some((x) => !(D.scn && D.scn[x.id] && D.scn[x.id].ok)) && { ok: Store.did('scene') > 0, t: '해설 장면', d: Store.did('scene') ? '오늘 한 번 풀었어요' : '한 수가 승부를 가르는 장면 5개 · 8분', go: 'drill/scene' }, !early && { ok: Store.did('ai') > 0, t: 'AI 수 맞히기', d: Store.did('ai') ? '오늘 한 번 했어요' : 'AI라면 어디에 둘까? 10수 · 8분', go: 'drill/ai' }, !early && { ok: pl > 0, t: '대국', d: D.game ? '두던 대국 이어 두기' : `${D.level}단계 ‘${LEVELS[D.level].n}’${J.jo(LEVELS[D.level].n, '과/와').slice(LEVELS[D.level].n.length)} 한 판 · 15분`, go: 'play' } ].filter(Boolean);
    const now = items.find((x) => !x.ok), first = !Object.values(D.lessons).some((l) => !l.skip) && !D.games.length && !tr;
    const days = [...Array(7)].map((_, i) => { const k = Store.today(i - 6), on = !!D.days[k]; return el('i', { class: on ? 'on' : '', title: k }, '일월화수목금토'[new Date(Date.now() + (i - 6) * 864e5).getDay()]); });
    const doneN = LESSONS.filter((l) => D.lessons[l.id]).length;
    this.page(el('section', { class: 'today' }, el('h1', {}, now ? (first ? '첫 공부를 시작해 볼까요?' : '오늘의 공부') : early || noPz ? '오늘도 잘하고 있어요' : '오늘 공부를 다 했어요'), el('p', { class: 'sub' }, now ? '위에서부터 하나씩. 하나만 해도 충분해요.' : noPz ? '수업을 조금 더 하면 문제가 열려요. 아래 줄을 눌러 이어서 하세요.' : early ? '아래 줄을 눌러 이어서 하세요. 문제와 대국은 위쪽 메뉴에서 언제든 할 수 있어요.' : '더 하고 싶다면 아래 줄을 눌러 이어서 하세요. 쉬는 것도 기억에 도움이 돼요.'),
      el('ol', { class: 'plan' }, items.map((x) => el('li', { class: x.ok ? 'done' : x === now ? 'now' : '' }, el('a', { href: '#' + x.go }, el('span', { class: 'dot', 'aria-label': x.ok ? '마침' : '' }), el('b', {}, x.t), el('span', {}, x.d), x === now ? el('em', {}, '시작') : el('i', { class: 'go' }, x.ok ? '더 하기 ›' : '열기 ›')))))),
    el('section', { class: 'stat' }, el('div', {}, el('span', { class: 'sub' }, '최근 7일'), el('div', { class: 'days' }, days)), el('div', {}, el('span', { class: 'sub' }, '수업'), el('b', {}, `${doneN} / ${LESSONS.length}`), LESSONS.some((l) => D.lessons[l.id] && D.lessons[l.id].skip) && el('span', { class: 'goal' }, `아는 수업 ${LESSONS.filter((l) => D.lessons[l.id] && D.lessons[l.id].skip).length}개 건너뜀`)), !early && el('div', {}, el('span', { class: 'sub' }, '문제 실력'), el('b', {}, String(D.rating))), !early && el('div', {}, el('span', { class: 'sub' }, 'AI 일치율'), el('b', {}, Store.aiRate() == null ? '–' : Store.aiRate() + '%'), el('span', { class: 'goal' }, '목표 70%'))));
  },
  learn() {
    const D = Store.d, nx = this.nextLesson();
    this.page(el('h1', {}, '수업'), el('p', { class: 'sub' }, '순서대로 하면 가장 좋지만, 아는 것은 건너뛰어도 돼요.'), ...COURSE.map((c, i) => {
      const n = c.lessons.filter((l) => D.lessons[l.id]).length, open = nx ? nx.ch === c : i === 0;
      return el('details', { class: 'chap', open }, el('summary', {}, el('span', { class: 'no' }, String(i + 1)), el('span', { class: 'nm' }, el('b', {}, c.name), el('span', { class: 'sub' }, c.sub)), el('span', { class: 'sub' }, n === c.lessons.length ? '마침' : `${n} / ${c.lessons.length}`)),
        el('ul', {}, c.lessons.map((l) => { const d = D.lessons[l.id]; return el('li', { class: d ? 'done' : l === nx ? 'now' : '' }, el('a', { href: '#lesson/' + l.id }, el('span', { class: 'dot' }), el('b', {}, l.name), el('span', { class: 'sub' }, d && !d.skip ? '마침' : d ? '건너뜀' : `${l.min}분`))); })));
    }));
  },
  async lesson(l) {
    const tok = this.tok, S = Stage({ title: l.name, exit: () => this.go('learn') }), n = l.steps.length, D0 = Store.d, cur = D0.cur && D0.cur.id === l.id && D0.cur.i < n ? D0.cur : null; let clean = cur ? cur.clean : 0, tot = cur ? cur.tot : 0;
    for (let i = cur ? cur.i : 0; i < n; i++) {
      if (i) { D0.cur = { id: l.id, i, clean, tot }; Store.save(); } // 나갔다 와도 하던 걸음부터 이어서
      S.progress(i, n); S.host.classList.remove('blank'); const s = l.steps[i], r = await runStep(S, s, { next: i === n - 1 ? '마치기' : '다음' }); if (tok !== this.tok) return;
      if (r.bank) { clean += r.bank[0]; tot += r.bank[1]; } else if (s.t !== 'say') { tot++; if (r.clean) clean++; if (['all', 'move', 'tap'].includes(s.t) || (s.t === 'line' && s.ask)) { const id = `L:${l.id}:${i}`; if (!r.clean) Store.miss(id); else if (!Store.d.srs[id] && (s.t === 'all' || s.t === 'line')) { Store.d.srs[id] = { box: 1, due: Store.today(1) }; } } }
    }
    D0.cur = null; const open0 = Store.open(); Store.d.lessons[l.id] = { clean, n: tot, d: Store.today() }; Store.mark('lesson'); const opened = [...new Set(Store.open().filter((t) => !open0.includes(t)).map((t) => KIND[t]))]; S.progress(n, n); S.host.classList.remove('blank'); S.tapFn = S.moveFn = null; S.extra.textContent = ''; S.below.textContent = ''; S.board.set({ marks: [], arrows: [], moves: [] });
    const nx = LESSONS[LESSONS.indexOf(l) + 1], last = !nx || nx.ch !== l.ch; S.say(last ? `‘${l.ch.name}’ 단원을 마쳤어요!` : '수업을 마쳤어요.'); S.note('info', l.key || ''); if (tot) S.below.append(el('p', { class: 'sub' }, clean === tot ? (tot === 1 ? '한 번에 해냈어요.' : `${tot}개 모두 한 번에 해냈어요.`) : `다시 해 본 ${tot - clean}개는 내일 복습에 한 번 더 나와요. 틀려 본 것이 더 오래 남아요.`));
    if (opened.length) S.below.append(el('p', { class: 'sub' }, `새로 열렸어요: ‘${opened.join('’, ‘')}’ 문제. 문제 화면에서 풀 수 있어요.`)); if (l.id === 'mix1') S.below.append(el('p', { class: 'sub' }, '이제 대국과 AI 수 맞히기도 해 볼 수 있어요.'));
    S.act(btn('그만하기', () => this.go('home'), 'quiet'), l.id === 'mix1' && btn('첫 대국 하기', () => this.go('play'), 'quiet'), nx && btn(`다음: ${nx.name.split(' — ')[0]}`, () => this.go('lesson/' + nx.id), 'pri')); const p = $('.acts .pri'); if (p) p.focus({ preventScroll: true });
  },
  THEMES: [['mate', '외통', '한 수부터 세 수까지', ['m1', 'm2', 'm3']], ['free', '공짜 잡기', '지키는 기물이 없는지 확인하기', ['free']], ['def', '노림 막기', '상대의 다음 수를 먼저 읽기', ['def']], ['combo', '이득 보는 기술', '양걸이, 장군 이용, 교환', ['fork', 'chk', 'trade', 'plan']]],
  train() {
    const D = Store.d, due = Store.due().length; const row = (go, t, d, e) => el('li', {}, el('a', { href: '#drill/' + go }, el('b', {}, t), el('span', { class: 'sub' }, d), el('span', { class: 'sub' }, e)));
    this.page(el('h1', {}, '문제 풀기'), el('div', { class: 'cta' }, el('div', {}, el('b', {}, '오늘의 8문제'), el('p', { class: 'sub' }, `여러 종류를 섞어 실력(${D.rating})에 맞춰 골라 드려요. 실력 점수는 맞히면 오르고 틀리면 내려가며, 알맞은 난이도를 고르는 데만 써요.`)), el('a', { class: 'btn pri', href: '#drill/mix' }, '시작')),
      (() => { const sc = Store.d.scn || {}, ok = SCENES.filter((x) => sc[x.id] && sc[x.id].ok).length; return el('div', { class: 'cta' }, el('div', {}, el('b', {}, '해설 장면'), el('p', { class: 'sub' }, `센 AI끼리의 대국에서 한 수가 뚜렷이 좋은 중반 장면을 골라, 왜 그 수인지와 다른 수가 왜 안 되는지를 직접 써 두었어요. AI 수 맞히기 전에 먼저 풀어 보세요. ${ok} / ${SCENES.length} 장면 완료.`)), el('a', { class: 'btn', href: '#drill/scene' }, ok ? '이어서' : '시작')); })(),
      el('div', { class: 'cta' }, el('div', {}, el('b', {}, 'AI 수 맞히기'), el('p', { class: 'sub' }, `센 AI끼리 두는 대국에서 다음 수를 맞혀 보고, 왜 그 수인지 풀이를 들어요.${Store.aiRate() == null ? '' : ` 최근 일치율 ${Store.aiRate()}%.`}`)), el('a', { class: 'btn', href: '#drill/ai' }, '시작')),
      due ? el('div', { class: 'cta plain' }, el('div', {}, el('b', {}, `복습 ${due}개`), el('p', { class: 'sub' }, '틀렸던 것을 잊을 때쯤 다시 보여 드려요.')), el('a', { class: 'btn', href: '#drill/review' }, '복습하기')) : null,
      el('h2', {}, '한 가지만 골라 연습'), el('ul', { class: 'rows' }, this.THEMES.map(([id, t, d, ty]) => { const all = PUZZLES.filter((p) => ty.includes(p.t)); return row(id, t, d, `${all.filter((p) => D.seen[p.id]).length} / ${all.length}`); })));
  },
  async drill(kind) {
    if (kind === 'ai') return this.ai(); if (kind === 'scene') return this.scenes();
    const D = Store.d, th = this.THEMES.find((t) => t[0] === kind), rev = kind === 'review'; const back = () => this.go(rev ? 'home' : 'train'); let list;
    const tok = this.tok, S = Stage({ title: rev ? '복습' : th ? th[1] : '오늘의 문제', exit: back });
    if (!rev) { // 아직 배우지 않은 내용이면 먼저 알려 준다
      const need = D.start === 'mid' && th ? [] : th ? th[3].map((t) => Store.NEED[t]).filter((id) => !D.lessons[id]) : Store.open().length ? [] : ['free'], l = need.length && LESSONS.find((x) => x.id === need[0]);
      if (l) { S.board.set({ fen: fenOf(START) }); S.say(th ? `이 문제는 수업 ‘${l.name.split(' — ')[0]}’에서 배우는 내용이에요.` : '문제는 수업에서 배운 것만 골라 드려요. 아직 문제로 풀 만큼 배운 수업이 없어요.'); S.note('info', th ? '수업을 먼저 하면 훨씬 쉽게 풀 수 있어요.' : `‘${l.name}’ 수업까지 마치면 첫 문제가 열려요.`);
        const go = await new Promise((ok) => S.act(th && btn('그냥 풀어 보기', () => ok(true), 'quiet'), btn('수업으로 가기', () => ok(false), 'pri'))); if (tok !== this.tok) return; if (!go) { const nl = this.nextLesson(); return this.go(th ? 'lesson/' + l.id : nl ? 'lesson/' + nl.id : 'learn'); } }
    }
    if (rev) list = Store.due().slice(0, 12); else list = Store.choose(8, th && th[3]).map((p) => p.id);
    if (!list.length) { S.board.set({ fen: fenOf(START) }); S.say(rev ? '지금 복습할 것이 없어요.' : '이 종류의 문제를 모두 복습 목록에 넣었어요.'); S.act(btn('돌아가기', back, 'pri')); return; }
    const r0 = D.rating, tell = D.rating < 800 || th; let ok = 0, tot = list.length; const missed = [], wrong = new Set();
    const one = async (id, again) => {
      if (id[0] === 'L') { const [, lid, i] = id.split(':'), l = LESSONS.find((x) => x.id === lid), s = l && l.steps[+i]; if (!s || s.t === 'bank') { delete D.srs[id]; return true; } const r = await runStep(S, s, {}); S.extra.textContent = ''; S.below.textContent = ''; return r.clean; }
      const p = Store.puzzle(id); if (!p) { delete D.srs[id]; return true; } S.below.textContent = ''; S.extra.textContent = again || ''; const r = await runPuzzle(S, p, { ask: p.q || (tell || p.t === 'my' || rev ? ASK[p.t] : '가장 좋은 수를 찾으세요.') }); if (r.wrong) wrong.add(id); return r.clean;
    };
    const tally = {}; for (let i = 0; i < list.length; i++) { S.progress(i, tot); const id = list[i], clean = await one(id); if (tok !== this.tok) return; if (clean) ok++; else missed.push(id); const pz = id[0] !== 'L' && Store.puzzle(id), kn = pz ? KIND[pz.t] : '기물 길'; tally[kn] = tally[kn] || [0, 0]; tally[kn][1]++; if (clean) tally[kn][0]++; if (rev) { if (clean) Store.hit(id); else Store.miss(id); } else { const p = Store.puzzle(id); D.seen[id] = (D.seen[id] || 0) + 1; Store.rate(p.d, clean); if (!clean) Store.miss(id); } Store.save(); }
    const redo = missed.filter((id) => wrong.has(id) || id[0] === 'L');
    if (redo.length) { S.progress(tot, tot); S.moveFn = S.tapFn = null; S.extra.textContent = ''; S.board.set({ marks: [], arrows: [], moves: [] }); S.say(`틀렸던 문제 ${redo.length}개를 한 번씩 다시 풀어 볼까요?`); S.note('info', '방금 본 풀이를 바로 떠올려 보면 훨씬 오래 남아요. 건너뛰어도 내일 복습에는 나와요.'); const go = await new Promise((ok) => { S.act(btn('건너뛰기', () => ok(false), 'quiet'), btn('다시 풀기', () => ok(true), 'pri')); $('.acts .pri').focus({ preventScroll: true }); }); if (tok !== this.tok) return; if (!go) redo.length = 0; }
    for (const id of redo) { S.progress(tot, tot); await one(id, `틀린 문제 다시 풀기 ${redo.indexOf(id) + 1} / ${redo.length}`); if (tok !== this.tok) return; if (D.srs[id]) { D.srs[id].box = 1; D.srs[id].due = Store.today(1); } Store.save(); }
    Store.mark(rev ? 'review' : 'train'); S.progress(tot, tot); S.moveFn = S.tapFn = null; S.extra.textContent = ''; S.below.textContent = ''; S.board.set({ marks: [], arrows: [], moves: [] }); S.say(`${tot}개 중 ${ok}개를 한 번에 맞혔어요.`); const diff = D.rating - r0;
    S.note('info', (missed.length ? `틀리거나 힌트를 많이 본 ${missed.length}문제는 내일 복습에 한 번 더 나와요.` : '모두 도움 없이 풀었어요.') + (rev ? '' : ` 문제 실력 ${D.rating} (${diff >= 0 ? '+' : '−'}${Math.abs(diff)})`)); if (Object.keys(tally).length > 1) S.below.append(el('p', { class: 'sub' }, Object.keys(tally).map((k) => `${k} ${tally[k][0]}/${tally[k][1]}`).join(' · '))); S.act(!rev && btn('8문제 더', () => { this.tok++; this.drill(kind); }, 'quiet'), btn('마치기', () => this.go('home'), 'pri'));
  },
  /* 해설 장면: 사람이 고르고 이유를 직접 쓴 중반 장면. 두어 보고, 틀리면 상대의 응수를 본 뒤 다시 둔다 */
  async scenes() {
    const D = Store.d, tok = this.tok, live = () => tok === this.tok, S = Stage({ title: '해설 장면', exit: () => this.go('train') }); D.scn = D.scn || {};
    S.below.append(el('p', { class: 'legend' }, el('i', { style: 'background:#2f6b55' }), '내가 노리는 길', el('i', { style: 'background:#c0281f' }), '상대의 노림'));
    const arr = (a) => a.map((x) => { const [f, t] = J.split(x.replace('!', '')); return { from: f, to: t, k: x.endsWith('!') ? 'bad' : 'good' }; });
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)), pts = (cp) => { const v = Math.round(cp / 50 * 2) / 2; return v >= 1 ? `${v}점쯤` : '조금'; };
    const todo = SCENES.filter((s) => !(D.scn[s.id] && D.scn[s.id].ok)).sort((a, b) => (D.scn[a.id] ? 1 : 0) - (D.scn[b.id] ? 1 : 0)), list = (todo.length ? todo : SCENES).slice(0, 5), again = !todo.length; let clean = 0; const keys = [];
    for (let n = 0; n < list.length; n++) {
      const s = list[n], legal = J.info(s.fen).legal.filter((m) => !J.isPass(m)); let tries = 0, hint = 0, shown = false;
      S.title(`해설 장면 ${n + 1} / ${list.length}`); S.progress(n, list.length); S.extra.textContent = again ? '다시 풀기' : `전체 ${SCENES.length}장면 가운데 ${SCENES.length - todo.length}장면을 한 번에 맞혔어요`;
      const ask = () => { S.board.set({ fen: s.fen, last: s.last, marks: hint ? [{ sq: J.split(s.best)[0], k: 'hint' }] : [], arrows: arr(s.arrows), moves: legal }); S.say(s.ask); if (hint) S.note('info', `동그라미 친 ${J.jo(J.pieceName(J.grid(s.fen)[J.split(s.best)[0]]), '을/를')} 움직여 보세요.`);
        S.act(btn('정답 보기', () => go(null), 'quiet'), !hint && btn('힌트', () => { hint = 1; ask(); }, 'quiet')); };
      let go; const solved = new Promise((done) => {
        /* 수순을 한 수씩 넘기며 손으로 쓴 해설을 보여 준다 */
        const walk = (i, f) => { if (!live()) return; const m = s.line[i], nf = J.push(f, m); snd('move'); S.board.set({ fen: nf, last: m, marks: [], arrows: [], moves: [] }, m); S.talk.classList.add('small');
          S.note(i ? 'info' : shown ? 'info' : 'ok', `${i % 2 ? '상대' : '나'}: ${s.cap[i]}`); if (!i) S.more(s.why);
          const nx = i < s.line.length - 1 ? btn(`다음 수 (${i + 1}/${s.line.length})`, () => walk(i + 1, nf), 'pri') : btn('정리', () => { S.board.set({ fen: s.fen, last: s.last, marks: [], arrows: [Object.assign(arr([s.best])[0], { k: 'good' })], moves: [] }); S.say(s.key); S.note('info', s.why); const b = btn(n < list.length - 1 ? '다음 장면' : '마치기', done, 'pri'); S.act(btn('수순 다시 보기', () => { S.say(s.ask, true); walk(0, s.fen); }, 'quiet'), b); b.focus({ preventScroll: true }); }, 'pri');
          S.act(nx); nx.focus({ preventScroll: true }); };
        /* 틀린 수: 상대가 어떻게 받는지 판에서 보여 주고 다시 두게 한다 */
        const refute = async (m, w, t, line) => { S.moveFn = null; S.act(); let f = s.fen; for (let i = 0; i < line.length; i++) { if (i) await wait(750); if (!live()) return; const x = line[i], mv = Object.assign(arr([x])[0], { k: i % 2 ? 'bad' : 'good' }); f = J.push(f, x); snd('move'); S.board.set({ fen: f, last: x, marks: [], arrows: i ? [mv] : [], moves: [] }, x); }
          S.note(w, t); if (J.info(f).over && line.length > 1 && !/외통/.test(t)) S.more('외통이에요.'); const b = btn('다시 두기', () => { S.moveFn = onMove; ask(); }, 'pri'); S.act(tries >= 2 && btn('정답 보기', () => go(null), 'quiet'), b); b.focus({ preventScroll: true }); };
        const onMove = async (m) => {
          if (m === s.best) { S.moveFn = null; if (!tries && !hint) clean++; D.scn[s.id] = { ok: !tries && !hint && !shown, d: Store.today() }; Store.save(); snd('ok'); return walk(0, s.fen); }
          tries++; snd('no'); const w = s.wrong[m]; if (w) return refute(m, 'no', w.t, w.line || [m]);
          S.moveFn = null; S.act(); S.board.set({ fen: J.push(s.fen, m), last: m, marks: [], arrows: [], moves: [] }, m); S.note('no', 'AI가 고른 수와 달라요. 이 수에 상대가 어떻게 받는지 보고 있어요…');
          let t = 'AI가 이 장면에서 가장 높게 본 수는 따로 있어요.', line = [m];
          if (Eng.ready) { const [A, B] = await Promise.all([Eng.search({ fen: s.fen, depth: 12, movetime: 1500, moves: [s.best], tag: 'scn' }), Eng.search({ fen: s.fen, depth: 12, movetime: 1500, moves: [m], tag: 'scn' })]); if (!live()) return; const a = A && A.lines[0], b = B && B.lines[0];
            if (a && b) { const gap = a.s - b.s, mate = b.mate != null && b.mate < 0; t = mate ? '이 수를 두면 상대에게 외통으로 가는 길이 생겨요.' : gap >= 500 ? 'AI는 이 수를 가장 좋은 수보다 10점 넘게 낮게 봐요.' : gap >= 50 ? `AI는 이 수를 가장 좋은 수보다 ${pts(gap)} 낮게 봐요.` : '나쁜 수는 아니에요. 다만 AI가 가장 높게 본 수는 따로 있어요.'; if (b.pv && b.pv[1] && (mate || gap >= 100)) { line = [m, b.pv[1]]; t += ' 화살표는 AI가 예상한 상대의 응수예요.'; } } }
          refute(m, 'no', t + ' 다른 수를 찾아보세요.', line);
        };
        go = () => { shown = true; tries = 9; D.scn[s.id] = { ok: false, d: Store.today() }; Store.save(); S.moveFn = null; S.say(s.ask, true); walk(0, s.fen); };
        S.moveFn = onMove; ask();
      });
      await solved; if (!live()) return; keys.push(s.key);
    }
    Store.mark('scene'); S.progress(list.length, list.length); S.moveFn = S.tapFn = null; S.extra.textContent = ''; S.below.textContent = ''; S.board.set({ marks: [], arrows: [], moves: [] }); S.title('해설 장면');
    const left = SCENES.filter((s) => !(D.scn[s.id] && D.scn[s.id].ok)).length; S.say(`${list.length}장면 중 ${clean}장면을 도움 없이 한 번에 맞혔어요.`);
    S.note('info', left ? `아직 한 번에 맞히지 못한 장면이 ${left}개 남았어요. 다음에 이어서 나와요.` : '모든 장면을 한 번에 맞혔어요. 며칠 뒤에 다시 풀어 보면 오래 남아요.');
    S.below.append(el('p', { class: 'sub' }, '오늘 장면에서 배운 것'), el('ul', { class: 'keys' }, keys.map((k) => el('li', {}, k))));
    const b = left ? btn('이어서 풀기', () => { this.tok++; this.scenes(); }, 'pri') : btn('AI 수 맞히기로', () => this.go('drill/ai'), 'pri'); S.act(btn('그만하기', () => this.go('train'), 'quiet'), b); b.focus({ preventScroll: true });
  },
  /* AI 수 맞히기: 센 AI끼리의 대국에서 초의 다음 수를 예측하고, AI의 수와 견주어 이유를 듣는다 */
  async ai() {
    const D = Store.d, tok = this.tok, live = () => tok === this.tok, S = Stage({ title: 'AI 수 맞히기', exit: () => this.go('train') }); S.board.set({ fen: fenOf(START), moves: [] });
    if (!Eng.ready) { S.say('AI를 깨우고 있어요…'); await Eng.boot; if (!live()) return; if (!Eng.ready) { S.say(this.engineMsg()); S.act(btn('돌아가기', () => this.go('train'), 'pri')); return; } }
    S.below.append(el('p', { class: 'legend' }, el('i', { style: 'background:#2f6b55' }), '이 수로 생기는 길과 노림', el('i', { style: 'background:#c0281f' }), '상대의 노림'));
    let G = D.ai; const fresh = !G || G.over;
    if (fresh) { const ks = ['masang', 'sangma', 'an'], r = (a) => a[Math.floor(Math.random() * a.length)], c = r(ks), h = r(ks); G = D.ai = { start: J.startFen(J.SETUPS[c].cho, J.SETUPS[h].han), moves: [], cho: c, han: h }; }
    let fen = G.start; const seen = new Set([J.key(fen)]); for (const m of G.moves) { fen = J.push(fen, m); seen.add(J.key(fen)); }
    /* 같은 장면이 되풀이되지 않게: 값이 거의 같은 수 가운데 새 장면으로 가는 수를 고른다 */
    const pickNew = (f, lines) => lines.find((l) => l.s >= lines[0].s - 40 && !seen.has(J.key(J.push(f, l.move)))) || null;
    const arrowsOf = (x) => x.arrows.slice(0, 2), N = 10, res = [], kinds = []; let missN = 0;
    let oppNote = (fresh ? `초는 ${J.setupName('cho', G.cho)}, 한은 ${J.setupName('han', G.han)}로 차렸어요.` : '지난번에 보던 대국을 이어서 봐요.') + (D.lessons.plan ? '' : ' 낯선 말이 나오면: ‘면포’는 가운데 줄에 놓은 포, ‘다리’는 포가 넘는 기물, ‘멱’은 마와 상이 지나가는 길목이에요.'), oppArrows = [];
    let mark = { fen, n: G.moves.length };
    for (let i = 0; i < N; i++) {
      if (J.info(fen).over || G.moves.length >= 160) { G.over = true; break; }
      // 좋은 수가 여럿인 조용한 장면과 당연한 되잡기는 묻지 않고 넘긴다. 깊은 탐색으로도 한 수가 뚜렷이 좋은 장면에서 멈춘다
      let skipped = 0, sharp = 0, A0 = null; const skMoves = [], ended = () => J.info(fen).over || G.moves.length >= 160;
      const auto = async (m) => { G.moves.push(m); skMoves.push(m); snd('move'); fen = J.push(fen, m); seen.add(J.key(fen)); S.board.set({ fen, last: m, marks: [], arrows: [], moves: [] }, m); await wait(380); };
      while (!ended()) {
        const q = await Eng.search({ fen, depth: 10, movetime: 600, multipv: 3, tag: 'ai' }); if (!live()) return; if (!q || !q.lines.length) break;
        let cm = pickNew(fen, q.lines), stop = q.lines.length < 3 || q.lines[0].s - q.lines[2].s >= 35;
        if (stop || skipped >= 10) { A0 = await Eng.search({ fen, depth: 12, movetime: 2500, multipv: 4, tag: 'ai' }); if (!live()) return; if (!A0 || !A0.lines.length) break;
          const L = A0.lines, t0 = L[0], lastTo = G.moves.length ? J.split(G.moves[G.moves.length - 1])[1] : null, capT0 = !J.isPass(t0.move) && J.grid(fen)[J.split(t0.move)[1]], retake = capT0 && J.split(t0.move)[1] === lastTo;
          const near = L.filter((l) => t0.s - l.s <= 30).length, easy = retake || (capT0 && L.length >= 2 && t0.s - L[1].s >= 300) || J.info(fen).legal.length <= 3;
          sharp = !easy && L.length >= 3 && near <= 2 && t0.s - L[2].s >= 40 ? (near === 1 && t0.s - L[1].s >= 100 ? 3 : near) : 0; cm = pickNew(fen, A0.lines);
          if (sharp || skipped >= 10 || !cm) break; }
        if (!cm) break;
        S.title('AI 수 맞히기'); S.say(`좋은 수가 여럿이거나 답이 뻔한 장면은 빠르게 넘겨요. 판의 흐름만 눈으로 따라오세요… (${skipped + 1})`, true); S.note(); S.act();
        A0 = null; await auto(cm.move); if (!live()) return; if (ended()) break;
        const r0 = await Eng.search({ fen, depth: 10, movetime: 600, multipv: 3, tag: 'ai' }); if (!live()) return; const hm = r0 && (pickNew(fen, r0.lines) || r0.lines[0]); if (!hm) break;
        const hx = Coach.whyX(fen, hm.move, hm.pv, 'opp'); oppNote = '상대 AI의 수: ' + hx.text; oppArrows = arrowsOf(hx);
        await auto(hm.move); if (!live()) return; skipped++; Store.save();
      }
      if (ended()) { G.over = true; break; }
      // 지난 질문 뒤로 판에서 사라진 기물 (묻지 않고 지나간 수 전부)
      const cnt = (f) => { const c = {}; Object.values(J.grid(f)).forEach((p) => { if (p) c[p] = (c[p] || 0) + 1; }); return c; }, c0 = cnt(mark.fen), c1 = cnt(fen), gone = { cho: [], han: [] };
      for (const p in c0) for (let k = 0; k < c0[p] - (c1[p] || 0); k++) gone[J.sideOf(p)].push(p);
      const past = G.moves.slice(mark.n), capT = (gone.han.length ? `초가 ${J.jo(Coach.names(gone.han), '을/를')} 잡았어요. ` : '') + (gone.cho.length ? `한이 ${J.jo(Coach.names(gone.cho), '을/를')} 잡았어요. ` : '');
      const lead = sharp === 3 ? '여기는 AI가 한 수를 다른 수보다 뚜렷이 높게 본 장면이에요. ' : sharp === 1 ? '여기는 AI가 한 수를 가장 높게 본 장면이에요. 차이가 아주 크지는 않아요. ' : sharp === 2 ? '여기는 AI가 좋게 본 수가 둘뿐인 장면이에요. 나머지는 뚜렷이 처져요. ' : '';
      if (skipped) oppNote = `묻지 않고 ${past.length}수를 넘겼어요. ${capT ? '지난 장면 뒤로 ' + capT : '그사이 잡힌 기물은 없어요. '}` + lead + oppNote; else if (i > 0) oppNote = (capT && past.length ? '방금 ' + capT : '') + lead + oppNote;
      const cur = fen, legal = J.info(cur).legal.filter((m) => !J.isPass(m)), pa = A0 ? Promise.resolve(A0) : Eng.search({ fen: cur, depth: 12, movetime: 2500, multipv: 4, tag: 'ai' });
      S.progress(i, N); S.title(`AI 수 맞히기 · 초의 ${Math.floor(G.moves.length / 2) + 1}번째 수`);
      S.say(i === 0 ? '센 AI 둘이 두는 대국이에요. 내가 초(아래쪽)의 AI라면 어디에 둘까요? 생각한 수를 직접 둬 보세요.' : '초의 AI라면 여기서 어디에 둘까요?'); if (oppNote) S.note('info', oppNote);
      S.board.set({ fen: cur, flip: false, last: G.moves[G.moves.length - 1] || null, marks: [], arrows: oppArrows.map((a) => Object.assign({}, a, { k: 'bad' })), moves: legal });
      const my = legal.length ? await new Promise((ok) => { S.moveFn = (m) => { S.moveFn = null; ok(m); }; S.act(past.length > 1 && btn('넘긴 수 다시 보기', () => playLine(S, mark.fen, past, live, { me: 'cho', max: past.length, title: '방금 빠르게 넘긴 수들이에요. 한 수씩 다시 볼 수 있어요.' }), 'quiet'), btn('모르겠어요', () => { S.moveFn = null; ok(null); }, 'quiet')); }) : null; if (!live()) return;
      if (my) { snd('move'); S.board.set({ fen: J.push(cur, my), last: my, moves: [], arrows: [] }, my); } S.act(); S.note('info', 'AI의 생각과 견주어 보고 있어요…');
      const A = await pa; if (!live()) return; if (!A || !A.lines.length) break; const top = A.lines[0], best = pickNew(cur, A.lines) || top; if (!pickNew(cur, A.lines)) G.over = true;
      let mine = my && A.lines.find((l) => l.move === my);
      if (my && !mine) { const x = await Eng.search({ fen: cur, depth: 11, movetime: 1500, moves: [my], tag: 'ai' }); if (!live()) return; mine = x && x.lines[0]; }
      const loss = mine ? Math.max(0, top.s - mine.s) : 9999, same = my === best.move, grade = same || loss <= 20 ? 2 : loss <= 70 ? 1 : 0;
      const gap = loss >= 400 ? '아주 큰 차이예요' : loss >= 150 ? '꽤 큰 차이예요' : `AI의 평가로 약 ${Math.max(0.5, Math.round(loss / 25) / 2)}점 차이예요(졸 하나가 2점)`;
      if (legal.length) { res.push(my ? grade : -1); if (my) D.aiLog = (D.aiLog || []).concat(grade).slice(-60); if (grade === 0 && !J.isPass(best.move)) { Store.miss('a' + Date.now().toString(36) + G.moves.length, { t: 'my', q: 'AI 수 맞히기에서 놓친 장면이에요. AI가 둔 수를 떠올려 보세요.', fen: cur, sol: [best.move], alt: A.lines.filter((l) => top.s - l.s <= 20).map((l) => l.move), pv: best.pv.slice(0, 5), s: top.s, d: D.rating }); missN++; } }
      const cands = [best].concat(my && mine && my !== best.move ? [Object.assign({ mine: true }, mine, { move: my })] : [], A.lines.filter((l) => l.move !== best.move && l.move !== my && !J.isPass(l.move))).slice(0, 4).filter((c) => !J.isPass(c.move));
      await new Promise((next) => {
        const done = btn(i === N - 1 ? '결과 보기' : '다음 수', next, 'pri');
        const reveal = async (kind, head) => {
          S.act(); if (head) { S.board.set({ fen: cur, last: null, marks: [], arrows: [], moves: [] }); await wait(350); if (!live()) return; snd('move'); }
          const X = Coach.whyX(cur, best.move, best.pv); S.board.set({ fen: J.push(cur, best.move), last: best.move, marks: [], arrows: arrowsOf(X), moves: [] }, head ? best.move : undefined);
          if (head) S.say(head, true); S.note(kind, X.text);
          const eq = A.lines.filter((l) => top.s - l.s <= 20 && !J.isPass(l.move)).length; if (eq >= 2) S.more(`이 장면에서 AI가 값이 거의 같다고 본 수는 ${eq}개예요. AI의 수만 정답인 장면은 아니에요.`);
          S.act(best.pv.length >= 3 && btn('이어지는 수순', () => playLine(S, cur, best.pv, live, { me: 'cho' }), 'quiet'), cands.length > 1 && btn('다른 후보와 견주기', () => candView(S, cur, cands, live, cands.findIndex((c) => c.mine) > 0 ? cands.findIndex((c) => c.mine) : 1), 'quiet'), done); done.focus({ preventScroll: true });
          const extra = await Coach.study(cur, best.move, best.pv, 'ai', X.text); if (!live() || res.length !== i + 1 || !done.isConnected) return;
          for (const e of extra) S.more(e.t); if (extra[0] && !X.arrows.length) S.board.set({ arrows: [{ from: extra[0].from, to: extra[0].to, k: extra[0].k || 'good' }] });
          const dp = await Coach.deep(cur, best.move, 'ai'); if (!live() || res.length !== i + 1 || !done.isConnected) return; dp.forEach((x) => S.more(x));
          if (/그대로 뒀어요/.test(X.text)) { const it = await Coach.ifTaken(cur, best.move, 'ai'); if (!live() || res.length !== i + 1 || !done.isConnected) return; if (it) { S.more(it.t); S.board.set({ arrows: (S.board.st.arrows || []).concat(it.arrows) }); } }
          // 이 수가 다음 걸음으로 이어지는 구상인지: 예상 수순에서 같은 기물(또는 길이 열린 기물)이 곧 하는 일
          const fA = best.pv[2] && !J.isPass(best.pv[2]) && J.push(J.push(cur, best.move), best.pv[1]), XA = fA ? Coach.whyX(fA, best.pv[2], best.pv.slice(2)) : null, linked = XA && XA.solid && [J.split(best.move)[1]].concat(X.arrows.map((z) => z.from)).includes(J.split(best.pv[2])[0]);
          if (linked && X.solid) S.more(`다음 걸음과 이어진 구상이에요. 상대가 예상대로 받으면 이어서: ${XA.text}`);
          // 내가 한 수 쉰다면 상대가 하려던 일 (엔진이 본 상대의 가장 좋은 수)
          { const f0 = J.flip(cur), z = f0 ? await Eng.search({ fen: f0, depth: 10, movetime: 600, tag: 'ai' }) : null, zl = z && z.lines[0]; if (!live() || res.length !== i + 1 || !done.isConnected) return;
            if (zl && !J.isPass(zl.move)) { const ZX = Coach.whyX(f0, zl.move, zl.pv, 'opp'); if (ZX.solid && !/예상대로/.test(ZX.text) && /잡아요|잡으려는|노려|노리게|장군|외통/.test(ZX.text)) { S.more(`내가 여기서 한 수 쉰다면 상대는 이렇게 둬요(빨간 화살표): ${ZX.text}`); S.board.set({ arrows: (S.board.st.arrows || []).concat([{ from: J.split(zl.move)[0], to: J.split(zl.move)[1], k: 'bad' }]) }); const fb2 = J.push(cur, best.move); if (fb2 && !J.info(fb2).over && J.info(fb2).legal.includes(zl.move)) { const a1 = await Eng.search({ fen: fb2, depth: 10, movetime: 600, tag: 'ai' }), b1 = await Eng.search({ fen: fb2, depth: 10, movetime: 600, moves: [zl.move], tag: 'ai' }); if (!live() || res.length !== i + 1 || !done.isConnected) return; const tg = J.grid(cur)[J.split(zl.move)[1]], stx = Coach.settle(cur, best.pv, 'cho'); if (a1 && b1 && a1.lines[0] && b1.lines[0] && a1.lines[0].s - b1.lines[0].s >= 60 && stx && !(tg && stx.lost.includes(tg)) && stx.net >= 0) S.more('AI의 수를 두고 나면 상대의 이 수는 통하지 않아요. 이 노림을 막는 것이 AI의 수가 하는 일 가운데 하나예요.'); } } } }
          if (!X.solid && !extra.length && !dp.length && !linked) { const f1 = best.pv[2] && J.push(J.push(cur, best.move), best.pv[1]), X2 = f1 && !J.isPass(best.pv[2]) ? Coach.whyX(f1, best.pv[2], best.pv.slice(2)) : null; S.more(X2 && X2.solid ? `당장의 노림보다 다음 수를 준비하는 자리 잡기예요. 상대가 예상대로 받으면 다음에 이렇게 이어져요: ${X2.text}` : '당장 드러나는 노림은 없는 자리 잡기예요. 왜 다른 수가 아니라 이 수인지는 ‘다른 후보와 견주기’에서 후보마다 상대의 응수와 함께 볼 수 있어요.'); }
        };
        if (same) { snd('ok'); S.say('AI와 같은 수를 뒀어요!', true); reveal('ok'); return; }
        if (!my) { reveal('info', J.isPass(best.move) ? 'AI는 여기서 한 수 쉬어요.' : 'AI는 이렇게 뒀어요.'); return; }
        // 내 수와 AI 수 견주기
        const afterMy = J.push(cur, my), reply = mine && mine.pv[1], order = best.pv[2] === my ? 'ai' : mine && mine.pv[2] === best.move ? 'me' : null; let why = reply && Coach.punish(cur, my, reply, mine.pv.slice(1)); if (why && /위험해져요/.test(why) && loss < 150) why = null;
        const rx = reply && !J.isPass(reply) ? Coach.whyX(afterMy, reply, mine.pv.slice(1), 'opp') : null, mS = mine ? Coach.settle(cur, mine.pv, 'cho') : null, bS = Coach.settle(cur, best.pv, 'cho'), tl = (r) => (r.won.length || r.lost.length ? `${r.lost.length ? J.jo(Coach.names(r.lost), '을/를') + ' 내주고 ' : ''}${r.won.length ? J.jo(Coach.names(r.won), '을/를') + ' 얻어요' : '얻는 것이 없어요'}` : '주고받는 기물이 없어요');
        if (grade === 2) { snd('ok'); S.say('AI만큼 좋은 수예요.', true); S.note('gain', 'AI는 다른 수를 골랐지만 두 수의 값은 거의 같아요. 좋은 수가 여럿 있는 장면이에요.'); const mx = Coach.whyX(cur, my, mine && mine.pv); if (mx.solid) S.more(`내 수가 한 일: ${mx.text}`); }
        else if (grade === 1) { S.say('둘 만한 수예요. AI는 조금 더 나은 수를 봤어요.', true); S.note('info', `두 수는 ${gap}.`); }
        else { snd('no'); kinds.push(why && /지키는 기물이 없어요/.test(why) ? 'free' : why && /되잡/.test(why) ? 'trade' : why ? 'threat' : mS && bS && bS.net > mS.net ? 'trade' : 'plan'); S.say('AI의 생각은 달라요.', true); S.note('info', (why ? why + ' ' : '') + `AI의 수와는 ${gap}.`); }
        if (grade < 2) {
          if (order === 'ai' && !why) S.more('순서의 차이예요. AI도 내가 둔 수를 곧 두지만, 다른 수를 먼저 둬요. 먼저 둔 수가 무엇을 해 두는지 보세요.');
          else if (order === 'me' && !why) S.more(loss < 100 ? '순서만 다른 수예요. AI의 예상으로는 내 수를 둔 다음에 AI의 수를 이어서 두게 돼요.' : '내 수를 둔 뒤에도 AI의 수를 둘 수는 있어요. 하지만 그 사이에 상대가 한 수를 벌어요. 아래 수순에서 상대가 그 한 수로 무엇을 하는지 보세요.');
          if (!why && rx && rx.solid) S.more(`내 수에는 상대가 이렇게 받아요: ${rx.text}`);
          if (mS && bS && bS.net > mS.net && loss >= 75) S.more(`두 수순을 끝까지 따라가 보면 여기서 갈려요. 내 수 쪽은 ${tl(mS)}(${mS.net > 0 ? '+' : ''}${mS.net}점). AI의 수 쪽은 ${tl(bS)}(${bS.net > 0 ? '+' : ''}${bS.net}점).`);
          else if (!why && !(rx && rx.solid) && !order) S.more('기물을 잃는 차이가 아니라 자리의 차이예요. ‘내 수 뒤의 수순’과 AI의 수순을 차례로 넘겨 보며 기물들이 어디에 서게 되는지 견주어 보세요.');
        }
        if (grade < 2 && reply && !J.isPass(reply) && (why || (rx && rx.solid))) S.board.set({ arrows: [{ from: J.split(reply)[0], to: J.split(reply)[1], k: 'bad' }] });
        const show = btn('AI의 수 보기', () => reveal('info', 'AI는 이렇게 뒀어요.'), 'pri');
        S.act(mine && mine.pv.length >= 2 && btn('내 수 뒤의 수순', () => playLine(S, cur, mine.pv, live, { me: 'cho', plain: true, title: '내가 둔 수 뒤에 AI가 예상하는 수순이에요.' }), 'quiet'), show); show.focus({ preventScroll: true });
      });
      if (!live()) return; Eng.cancel('ai'); G.moves.push(best.move); fen = J.push(cur, best.move); seen.add(J.key(fen)); Store.save(); mark = { fen, n: G.moves.length };
      if (!J.info(fen).over && !G.over) {
        S.act(); S.say('상대 AI가 두고 있어요…', true); S.board.set({ arrows: [] }); const r = await Eng.search({ fen, depth: 11, movetime: 1500, multipv: 3, tag: 'ai' }); if (!live()) return; if (!r || !r.best) break;
        const rl = pickNew(fen, r.lines) || r.lines[0]; if (!pickNew(fen, r.lines)) G.over = true; const ox = Coach.whyX(fen, rl.move, rl.pv, 'opp');
        oppNote = '상대 AI의 수: ' + ox.text; oppArrows = arrowsOf(ox); G.moves.push(rl.move); snd('move'); const nf = J.push(fen, rl.move); S.board.set({ fen: nf, last: rl.move, marks: [], arrows: [], moves: [] }, rl.move); fen = nf; seen.add(J.key(fen)); Store.save(); await wait(500); if (!live()) return;
      }
    }
    const n = res.filter((x) => x >= 0).length, s2 = res.filter((x) => x === 2).length, s1 = res.filter((x) => x >= 1).length, rate = Store.aiRate(); if (n) Store.mark('ai'); Store.save();
    S.progress(N, N); S.moveFn = null; S.board.set({ arrows: [], moves: [] }); S.title('AI 수 맞히기'); S.say(n ? `${n}수 가운데 ${s2}수를 AI와 같은 수준으로 뒀어요.` : '이 대국은 끝났어요.');
    S.note('info', (n && s1 > s2 ? `둘 만한 수까지 합치면 ${s1}수예요.` : '') + (missN ? ` 생각이 크게 달랐던 ${missN}장면은 내일 복습에 다시 나와요.` : '') + (rate == null ? '' : ` 최근 AI 일치율은 ${rate}%예요. 맞히는 것보다, 다른 수가 나왔을 때 그 이유를 한 가지씩 알아 가는 것이 목표예요.`) + (G.over ? ' 이 대국은 끝까지 봤어요. 다음에는 새 대국으로 시작해요.' : ''));
    { const c = (k) => kinds.filter((x) => x === k).length, parts = [c('free') && `지키는 기물이 없는 내 기물을 내준 수 ${c('free')}번`, c('trade') && `주고받는 셈에서 손해 본 수 ${c('trade')}번`, c('threat') && `상대의 다음 노림을 놓친 수 ${c('threat')}번`, c('plan') && `기물을 잃지는 않지만 자리가 처진 수 ${c('plan')}번`].filter(Boolean);
      if (parts.length) S.more(`이번에 AI와 크게 갈린 수: ${parts.join(', ')}. ` + (c('free') + c('trade') >= c('threat') + c('plan') ? '다음에는 수를 두기 전에 ‘옮긴 자리에서 잡히지 않나, 잡히면 되잡을 수 있나’부터 확인해 보세요.' : c('threat') >= c('plan') ? '다음에는 수를 두기 전에 ‘내가 이 수를 두면 상대는 무엇을 노릴까’를 한 번 물어보세요.' : (c('free') + c('trade') + c('threat') ? '' : '기물을 잃는 실수는 없었어요. ') + '다음에는 ‘다른 후보와 견주기’에서 내 수와 AI 수의 수순을 끝까지 넘겨 보며 자리의 차이를 익혀 보세요.')); }
    S.act(btn('마치기', () => this.go('home'), 'quiet'), btn(G.over ? '새 대국으로 10수' : '이어서 10수 더', () => { this.tok++; this.ai(); }, 'pri'));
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
