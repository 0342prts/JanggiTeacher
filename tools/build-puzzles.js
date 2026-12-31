// 후보 → 문제 은행. 플레이어가 늘 아래쪽 초가 되도록 돌리고, 종류·난이도를 붙이고, 규칙 라이브러리로 정답을 다시 확인한다.
const fs = require('fs'), vm = require('vm'), path = require('path');
require('./ff-node')().then((J) => {
  const ctx = { J }; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/coach.js'), 'utf8') + ';this.Coach=Coach', ctx); const { Coach } = ctx;
  const rot = (sq) => J.at(8 - J.F(sq), 11 - J.R(sq)); const rm = (m) => (m ? J.split(m).map(rot).join('') : m);
  const swap = (p) => (p === p.toUpperCase() ? p.toLowerCase() : p.toUpperCase());
  const all = process.argv.slice(3).flatMap((f) => JSON.parse(fs.readFileSync(f))); const out = [], seen = new Set(), cnt = {}, drop = {};
  const no = (w) => { drop[w] = (drop[w] || 0) + 1; };
  for (const c of all) {
    let { fen, sol, prev, threat } = c;
    if (J.stm(fen) === 'han') { const g = J.grid(fen), h = {}; for (const s in g) h[rot(s)] = swap(g[s]); fen = J.toFen(h, 'cho'); sol = sol.map(rm); prev = rm(prev); threat = threat && threat.map(rm); }
    else fen = J.toFen(J.grid(fen), 'cho');
    if (seen.has(fen)) { no('중복'); continue; } seen.add(fen);
    const inf = J.info(fen); if (!inf.legal.includes(sol[0]) || inf.over || inf.bikjang || J.isPass(sol[0])) { no('불법'); continue; }
    const g = J.grid(fen), n = Object.keys(g).length, [a, b] = J.split(sol[0]), cap = g[b]; let t = c.t, d;
    if (t === 'm1') { const m = J.mates1(fen); if (m.length !== 1 || m[0] !== sol[0]) { no('외통 불일치'); continue; } const p = g[a].toLowerCase(); d = (c.sparse ? 420 : 560) + n * 11 + ({ r: 0, c: 90, n: 70, b: 130, p: 60, k: 150, a: 200 })[p]; }
    else if (t === 'm2' || t === 'm3') { let f = fen; for (const m of sol) { if (!J.info(f).legal.includes(m)) { f = null; break; } f = J.push(f, m); } if (!f || !J.isMate(f)) { no('수순'); continue; } if (J.mates1(fen).length) { no('더 빠른 외통'); continue; } d = (t === 'm2' ? 900 : 1250) + n * 10; }
    else {
      const nf = J.push(fen, sol[0]), chk = J.info(nf).check, h = J.moveGrid(g, sol[0]); const fc = Coach.freeCaptures(g, 'cho');
      if (t === 'win') {
        const direct = cap && !J.attackers(h, b, 'han').length;
        const fresh = [...new Set(Coach.freeCaptures(h, 'cho').filter((x) => x.net >= 3 && !fc.some((y) => y.from + y.to === x.from + x.to)).map((x) => x.to))];
        if (direct && !chk) { t = 'free'; d = 480 + n * 9 + (J.VALUE[cap.toLowerCase()] < 5 ? 80 : 0) + (g[a].toLowerCase() === 'c' ? 90 : 0); }
        else if (chk && (cap || fresh.length)) { t = 'chk'; d = 720 + n * 10 + (cap ? 0 : 140); }
        else if (!cap && fresh.length >= 2) { t = 'fork'; d = 820 + n * 10; }
        else if (cap && J.VALUE[cap.toLowerCase()] >= 3) { t = 'trade'; d = 780 + n * 10; }
        else { t = 'plan'; d = 1050 + n * 9; }
        if (t === 'plan' && !cap && c.gain < 4) { no('설명 어려움'); continue; }
      } else { t = 'def'; if (inf.check) { no('장군중'); continue; } d = 760 + n * 9 + (c.tmate ? 120 : 0) - Math.min(100, Math.round((c.gap - 230) / 8)); }
    }
    const lim = { free: 60, m1: 70, def: 60, fork: 40, chk: 50, trade: 40, plan: 30, m2: 60, m3: 30 }; if ((cnt[t] || 0) >= lim[t]) { no('정원 ' + t); continue; }
    cnt[t] = (cnt[t] || 0) + 1; const o = { id: '', t, d: Math.round(d), fen: fen.split(' ')[0], sol }; if (prev && !c.sparse) o.last = prev; if (threat) { o.th = threat; if (c.tmate) o.tm = 1; } out.push(o);
  }
  out.sort((x, y) => x.d - y.d);
  // 문제 번호는 장면에서 만든다(은행을 다시 만들어도 학습 기록이 어긋나지 않게)
  const hash = (s) => { let h = 5381; for (const ch of s) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return h.toString(36); };
  const ids = new Set(); out.forEach((o) => { o.id = 'p' + hash(o.fen); if (ids.has(o.id)) throw new Error('id'); ids.add(o.id); });
  fs.writeFileSync(process.argv[2], '/* tools/build-puzzles.js가 만든 파일. t 종류, d 난이도, fen 초 차례 국면, sol 정답 수순, last 상대의 직전 수, th 상대의 노림 */\nconst PUZZLES = [\n' + out.map((o) => JSON.stringify(o)).join(',\n') + '\n];\n');
  console.log(out.length, cnt, '버림', drop); if (process.env.SHOW) out.filter((_, i) => i % 9 === 0).forEach((o) => console.log(o.t, o.d, o.sol.join(' '), '|', Coach.why(o.fen + ' w - - 0 1', o.sol[0], o.sol))); process.exit();
});
