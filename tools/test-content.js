// 수업 내용 검증: 정답이 실제로 둘 수 있는 수인지, 별 최소 수, 외통·장군 여부, 정석 수순
const vm = require('vm'), fs = require('fs'), path = require('path');
require('./ff-node')().then((J) => {
  const ctx = { J, console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/content.js'), 'utf8') + ';this.COURSE=COURSE;this.BOOK=BOOK;this.pos=pos;', ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/coach.js'), 'utf8') + ';this.Coach=Coach;', ctx);
  const { COURSE, BOOK, pos, Coach } = ctx; let bad = 0; const E = (l, i, m) => { bad++; console.log('✗', l.id, i + 1, m); };
  for (const c of COURSE) for (const l of c.lessons) l.steps.forEach((s, i) => {
    const g = s.setup ? J.grid(J.startFen(J.SETUPS[s.setup[0]].cho, J.SETUPS[s.setup[1]].han)) : s.piece ? Object.assign(s.extra ? pos(s.extra) : {}, { [s.at]: s.piece }) : s.pos ? pos(s.pos) : null;
    if (s.piece && s.extra && pos(s.extra)[s.at]) E(l, i, '겹침');
    if (s.t === 'stars') {
      let front = [[s.at, '']], d = 0, found = 0; const seen = new Set();
      while (!found && d < 9) { d++; const nx = []; for (const [sq, got] of front) for (const t of J.reach(Object.assign({}, s.extra ? pos(s.extra) : {}, { [sq]: s.piece }), sq)) { const set = new Set(got.split(',').filter(Boolean)); if (s.stars.includes(t)) set.add(t); const k = [...set].sort().join(); if (set.size === s.stars.length) found = d; if (!seen.has(t + k)) { seen.add(t + k); nx.push([t, k]); } } front = nx; }
      if (found !== s.par) E(l, i, `별 최소 ${found}수인데 par ${s.par}`);
    }
    if (s.t === 'all') console.log('  ', l.id, i + 1, J.reach(g, s.at).join(' '));
    if (s.t === 'tap') for (const q of s.ok) if (!g[q] && !(s.marks || []).includes(q)) E(l, i, '빈칸 정답 ' + q);
    if (s.t === 'move' || s.t === 'battle') {
      const f = J.toFen(g, 'cho'); if (J.FF.validateFen(f, 'janggi') !== 1) return E(l, i, 'FEN');
      const inf = J.info(f); if (inf.bikjang) E(l, i, '빅장'); if (inf.over) E(l, i, '끝난 판');
      const ff = J.flip(f); if (!inf.check && ff === null) E(l, i, '상대가 이미 장군');
      if (inf.check && !(s.arrows || []).length) E(l, i, '이미 장군 상태');
      for (const m of s.ok || []) if (!inf.legal.includes(m)) E(l, i, '불법수 ' + m);
      if (s.goal === 'mate' && s.t === 'move') { const m = J.mates1(f); if (!m.length) E(l, i, '외통 없음'); else console.log('  ', l.id, i + 1, '외통', m.join(' '), Coach.mateFacts(J.push(f, m[0])).text); }
      if (s.t === 'move') console.log('  ', l.id, i + 1, '공짜목록', Coach.freeCaptures(g, 'cho').map((x) => x.from + x.to + ':' + x.net).join(' '), '| 위험', Coach.freeCaptures(g, 'han').map((x) => x.from + x.to + ':' + x.net).join(' '), '| 장군', inf.legal.filter((m) => !J.isPass(m) && J.info(J.push(f, m)).check).join(' '));
    }
  });
  for (const k in BOOK) { let f = J.startFen(BOOK[k].cho, BOOK[k].han); BOOK[k].moves.split(' ').forEach((m, i) => { if (!J.info(f).legal.includes(m)) { bad++; console.log('정석', k, i, m); } else { if (i < 12) console.log('  ', k, i + 1, J.notate(f, m), Coach.why(f, m)); f = J.push(f, m); } }); }
  console.log(bad ? '문제 ' + bad : '수업 내용 이상 없음'); process.exit(bad ? 1 : 0);
});
