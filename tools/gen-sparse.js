// 기물이 적은 '한 수 외통' 입문 문제 만들기 (정답이 하나뿐인 것만)
const fs = require('fs');
require('./ff-node')().then((J) => {
  let s = +(process.argv[3] || 77); const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const pick = (a) => a[Math.floor(rnd() * a.length)];
  const out = [], cnt = {}, end = Date.now() + 170000; const pal = (r) => ['d', 'e', 'f'].flatMap((f) => [0, 1, 2].map((i) => f + (r + i)));
  while (Date.now() < end && out.length < 60) {
    const g = {}; g[pick(pal(1))] = 'K'; g[pick(pal(8))] = 'k';
    const put = (p, area) => { for (let i = 0; i < 20; i++) { const q = area ? pick(area) : pick([...J.FILES]) + (1 + Math.floor(rnd() * 10)); if (!g[q]) { g[q] = p; return; } } };
    const nMine = (process.argv[4] ? 3 : 2) + Math.floor(rnd() * 3), nOp = 1 + Math.floor(rnd() * 3);
    for (let i = 0; i < nMine; i++) { const p = pick([...(process.argv[4] || 'RRCCNNBPP')]); const q = p === 'P' ? pick([...J.FILES]) + (6 + Math.floor(rnd() * 5)) : null; if (q) { if (!g[q]) g[q] = p; } else put(p); }
    for (let i = 0; i < nOp; i++) { const p = pick([...'aaancbp']); if (p === 'a') put(p, pal(8)); else if (p === 'p') put(p, [...J.FILES].flatMap((f) => [f + 6, f + 7])); else put(p); }
    // 빠른 거르기(규칙 도우미만 사용): 장군이면서 궁이 피할 칸이 없는 수가 있어야 함
    const kk = Object.keys(g).find((q) => g[q] === 'k'), KK = Object.keys(g).find((q) => g[q] === 'K');
    if (J.attackers(g, KK, 'han').length || J.attackers(g, kk, 'cho').length) continue;
    let cand = null;
    for (const q in g) if (J.sideOf(g[q]) === 'cho') for (const t of J.reach(g, q)) { const h = J.moveGrid(g, q + t); if (J.attackers(h, kk, 'cho').length && J.reach(h, kk).every((e) => J.attackers(J.moveGrid(h, kk + e), e, 'cho').length)) cand = q + t; }
    if (!cand) continue;
    // 외통에 필요 없는 내 기물 덜어 내기
    for (const q of Object.keys(g)) if (J.sideOf(g[q]) === 'cho' && g[q] !== 'K' && q !== J.split(cand)[0]) { const w = Object.assign({}, g); delete w[q]; const f0 = J.toFen(w, 'cho'); if (J.info(f0).legal.includes(cand) && J.isMate(J.push(f0, cand))) delete g[q]; }
    if (Object.values(g).filter((p) => p !== 'K' && J.sideOf(p) === 'cho').length < 2 || Object.keys(g).length < 5) continue;
    const c = {}; for (const q in g) c[g[q]] = (c[g[q]] || 0) + 1; if (Object.keys(c).some((k) => c[k] > 2)) continue;
    const fen = J.toFen(g, 'cho'); const inf = J.info(fen); if (inf.check || inf.bikjang || inf.over || !J.flip(fen)) continue;
    const m = J.mates1(fen); if (m.length !== 1) continue; const mover = g[J.split(m[0])[0]];
    const quota = process.argv[4] ? { R: 3, C: 16, N: 2, P: 14, B: 5 } : { R: 14, C: 16, N: 12, P: 10, B: 6 }; if ((cnt[mover] || 0) >= quota[mover]) continue;
    cnt[mover] = (cnt[mover] || 0) + 1; out.push({ t: 'm1', fen, prev: null, sol: m, sparse: 1 });
  }
  fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(out.length, cnt); out.filter((x) => J.grid(x.fen)[J.split(x.sol[0])[0]] === 'P').slice(0, 5).forEach((x) => console.log(x.fen, x.sol[0])); process.exit();
});
