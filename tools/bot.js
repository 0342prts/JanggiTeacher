// 모든 수업을 실제 화면에서 끝까지 진행해 보는 점검용 로봇: node tools/bot.js [단원 번호]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1200, height: 760 } })).newPage(); let err = 0; p.on('pageerror', (e) => { err++; console.log('오류', e.message); });
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.pick'); await p.evaluate(() => { Store.d.start = 'new'; App.set.sound = false; }); await p.waitForFunction(() => Eng.ready);
  const only = process.argv[2]; const ids = await p.evaluate((o) => COURSE.filter((c, i) => !o || i + 1 === +o).flatMap((c) => c.lessons.map((l) => l.id)), only);
  for (const id of ids) {
    await p.evaluate((x) => App.go('lesson/' + x), id); await p.waitForTimeout(120); const t0 = Date.now(); let done = false, idle = 0;
    while (Date.now() - t0 < 60000) {
      const r = await p.evaluate(async () => {
        const S = App.stage, talk = $('.talk').textContent; if (/수업을 마쳤|단원을 마쳤/.test(talk)) return 'done';
        const pri = $('.acts .pri'), L = COURSE.flatMap((c) => c.lessons).find((l) => l.id === location.hash.split('/')[1]), s = L.steps[document.querySelectorAll('.segs .on').length] || L.steps[0]; const fbNo = $('.fb.no');
        if (pri && !(s.t === 'all' && !$('.fb.ok') && !/지우고/.test(pri.textContent))) { pri.click(); return 'pri'; }
        if (s.t === 'quiz') { $('.opts').children[s.ans].click(); return 'quiz'; } if (s.t === 'tap' && S.tapFn) { S.tapFn(s.ok[0]); return 'tap'; }
        if (s.t === 'all' && S.tapFn) { const g = Object.assign({}, s.extra ? pos(s.extra) : {}, { [s.at]: s.piece }); J.reach(g, s.at).forEach((q) => S.tapFn(q)); $('.acts .pri').click(); return 'all'; }
        if (!S.moveFn || !S.board.st.moves.length) return 'wait';
        const fen = S.board.st.fen, mv = S.board.st.moves;
        if (s.t === 'stars') { const stars = S.board.st.marks.filter((m) => m.k === 'star').map((m) => m.sq); const g = S.board.g, at = Object.keys(g).find((q) => g[q] === s.piece && mv.some((m) => m.startsWith(q))); let fr = [[at, null]]; const seen = new Set([at]); let first; while (!first && fr.length) { const nx = []; for (const [q, f] of fr) { const h = Object.assign({}, g); delete h[at]; h[q] = s.piece; for (const t of J.reach(h, q)) if (!seen.has(t)) { seen.add(t); const ff = f || t; if (stars.includes(t)) { first = first || ff; } nx.push([t, ff]); } } fr = nx; } S.moveFn(at + first); return 'star'; }
        if (s.t === 'bank') { const hb = [...document.querySelectorAll('.acts .btn')].find((x) => /힌트/.test(x.textContent)); const a = S.board.st.arrows.find((x) => x.k === 'good'); if (a) { S.moveFn(a.from + a.to); return 'arrow'; } if (hb) { hb.click(); return 'hint'; } return 'wait'; }
        if (s.t === 'line') { const n = +$('.extra').textContent.split(' /')[0] || 1; S.moveFn(BOOK[s.book].moves.split(' ')[(n - 1) * 2]); return 'line'; }
        if (s.t === 'move') { const m = mv.find((x) => { const f = J.push(fen, x); return s.goal === 'mate' ? J.isMate(f) : s.goal === 'check' ? J.info(f).check : s.goal === 'evade' ? true : s.ok.includes(x); }); S.moveFn(m); return 'move'; }
        if (s.t === 'battle') { const fc = s.goal === 'pawns' && Coach.freeCaptures(J.grid(fen), 'cho').find((c) => mv.includes(c.from + c.to)); if (fc) { S.moveFn(fc.from + fc.to); return 'battle'; } const x = await Eng.search({ fen, depth: 12, movetime: 700, moves: mv }); S.moveFn(x.best); return 'battle'; } return 'wait';
      });
      if (r === 'done') { done = true; break; } idle = r === 'wait' ? idle + 1 : 0; if (r === 'wait') await p.waitForTimeout(120); if (idle > 60) break;
    }
    const sum = await p.evaluate(() => [$('.below').textContent, $('.fb').textContent].join(' | ')); if (!done) err++; console.log(done ? '✓' : '✗ 멈춤', id, ((Date.now() - t0) / 1000).toFixed(1) + 's', done ? '' : await p.evaluate(() => $('.talk').textContent + ' / ' + $('.fb').textContent), sum.slice(0, 120));
  }
  await b.close(); process.exit(err ? 1 : 0);
})();
