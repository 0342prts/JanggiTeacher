// 정석 수순을 판 그림과 자동 설명, 사람이 쓴 설명과 함께 찍어 본다 (검증용): node tools/book-dump.js [ABCD]
const vm = require('vm'), fs = require('fs'), path = require('path');
require('./ff-node')().then((J) => {
  const ctx = { J, console }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/content.js'), 'utf8') + ';this.BOOK=BOOK;', ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/coach.js'), 'utf8') + ';this.Coach=Coach;', ctx);
  const { BOOK, Coach } = ctx, show = (f) => { const g = J.grid(f); let o = ''; for (let r = 10; r >= 1; r--) { let l = String(r).padStart(2) + ' '; for (let c = 0; c < 9; c++) l += (g[J.at(c, r)] || '.') + ' '; o += l + '\n'; } return o + '   a b c d e f g h i'; };
  for (const k of (process.argv[2] || 'ABCD')) { const B = BOOK[k]; let f = J.startFen(B.cho, B.han); console.log('==', k, B.name); console.log(show(f));
    B.moves.split(' ').slice(0, 14).forEach((m, i) => { const [a] = J.split(m); console.log(`${i + 1}. ${i % 2 ? '한' : '초'} ${J.pieceName(J.grid(f)[a])} ${m} | ${Coach.why(f, m, null, i % 2 ? 'opp' : null)}${B.plan && B.plan[i] ? '\n   ✎ ' + B.plan[i] : ''}`); f = J.push(f, m); if (i % 4 === 3 || i === 11) console.log(show(f)); }); }
});
