// 문제 풀기·복습 흐름 점검: 첫 문제는 일부러 틀리고 나머지는 정답으로 끝까지 간다
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext()).newPage(); let err = 0; p.on('pageerror', (e) => { err++; console.log('오류', e.message); });
  await p.goto('http://localhost:8765/'); await p.waitForSelector('.pick'); await p.evaluate(() => { Store.d.start = 'basic'; LESSONS.forEach((l) => { Store.d.lessons[l.id] = { skip: true }; }); Store.d.rating = +(new URLSearchParams(location.search).get('r') || 700); App.set.sound = false; }); await p.waitForFunction(() => Eng.ready);
  for (const kind of process.argv.slice(2)) {
    await p.evaluate((k) => { Store.d.rating = k === 'mate' ? 1100 : Store.d.rating; App.go('drill/' + k); }, kind); await p.waitForTimeout(200); let wrong = kind !== 'review', n = 0, done = false; const t0 = Date.now();
    while (Date.now() - t0 < 50000) {
      const r = await p.evaluate(async (wrong) => {
        const S = App.stage, talk = $('.talk').textContent; if (/한 번에 맞혔어요|복습할 것이 없어요/.test(talk)) return 'done:' + talk + ' ' + $('.fb').textContent;
        const pri = $('.acts .pri'); if (pri && !S.tapFn) { pri.click(); return 'pri'; }
        if (S.tapFn) { const cnt = $('.cnt'); if (!cnt) return 'wait'; /* 수업 복습(갈 수 있는 칸) */ const st = S.board.st, at = st.marks.find((m) => m.k === 'sel').sq; J.reach(S.board.g, at).forEach((q) => S.tapFn(q)); $('.acts .pri').click(); return 'all'; }
        if (!S.moveFn || !S.board.st.moves.length) return 'wait'; const fen = S.board.st.fen, mv = S.board.st.moves;
        const pz = PUZZLES.concat(Object.values(Store.d.srs).map((o) => o.own).filter(Boolean)).find((x) => x.fen.split(' ')[0] === fen.split(' ')[0]);
        if (wrong) { const w = mv.find((m) => !(pz && (m === pz.sol[0] || (pz.alt || []).includes(m))) && !J.isMate(J.push(fen, m))); S.moveFn(w); return 'wrong'; }
        if (pz) { S.moveFn(pz.sol[0]); return 'sol'; } const m1 = J.mates1(fen)[0]; if (m1) { S.moveFn(m1); return 'mate'; }
        const all = PUZZLES.find((x) => x.sol.some((_, i) => i % 2 === 0 && i > 0 && (() => { let f = x.fen + ' w - - 0 1'; for (const m of x.sol.slice(0, i)) f = J.push(f, m); return f && f.split(' ')[0] === fen.split(' ')[0]; })())); if (all) { let f = all.fen + ' w - - 0 1', i = 0; while (f.split(' ')[0] !== fen.split(' ')[0]) f = J.push(f, all.sol[i++]); S.moveFn(all.sol[i]); return 'cont'; }
        const line = $('.extra').textContent; return 'unknown ' + talk + line;
      }, wrong);
      if (r === 'wrong') wrong = false; if (r.startsWith('done')) { done = true; console.log('✓', kind, r.slice(5, 160)); break; } if (r.startsWith('unknown')) { console.log('?', r); break; } n++; await p.waitForTimeout(r === 'wait' ? 150 : 30);
    }
    if (!done) { err++; console.log('✗ 멈춤', kind, await p.evaluate(() => $('.talk').textContent + ' / ' + $('.fb').textContent)); }
  }
  console.log(await p.evaluate(() => JSON.stringify({ rating: Store.d.rating, srs: Object.keys(Store.d.srs).length, due: Store.due().length, days: Store.d.days })));
  await b.close(); process.exit(err ? 1 : 0);
})();
