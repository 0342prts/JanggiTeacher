// 고급 문제의 수순이 규칙에 맞는지 확인한다: node tools/test-hard.js
const vm = require('vm'), fs = require('fs'), path = require('path');
require('./ff-node')().then((J) => {
  const ctx = {}; vm.createContext(ctx); vm.runInContext('const PUZZLES=[];' + fs.readFileSync(path.join(__dirname, '../js/puzzles-hard.js'), 'utf8') + ';this.P=PUZZLES;', ctx); let bad = 0; const ids = new Set();
  for (const p of ctx.P) {
    let f = p.fen + ' w - - 0 1', ok = J.stm(f) === 'cho' && p.sol.length % 2 === 1 && p.gap >= 150 && !ids.has(p.id); ids.add(p.id);
    for (const m of p.pv) { if (!J.info(f).legal.includes(m)) { ok = false; break; } f = J.push(f, m); }
    if (p.sol.some((m, i) => m !== p.pv[i])) ok = false;
    if (!ok) { bad++; console.log('✗', p.id); }
  }
  console.log(bad ? `고급 문제 ${bad}개에 문제가 있어요` : `고급 문제 ${ctx.P.length}개 이상 없음`);
});
