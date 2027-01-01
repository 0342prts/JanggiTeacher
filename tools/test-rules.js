// rules.js의 기물 길 = ffish 합법수인지 무작위 대국으로 대조
require('./ff-node')().then((J) => {
  let n = 0, bad = 0; const K = Object.keys(J.SETUPS); const pick = (a) => a[Math.floor(Math.random() * a.length)];
  for (let i = 0; i < 30; i++) {
    let fen = J.startFen(J.SETUPS[pick(K)].cho, J.SETUPS[pick(K)].han);
    for (let p = 0; p < 150; p++) {
      const inf = J.info(fen); if (inf.over) break; if (inf.bikjang) { fen = J.push(fen, pick(inf.legal)); continue; } /* 빅장이면 둘 수 있는 수가 따로 제한됨 */ const g = J.grid(fen), me = J.stm(fen);
      const mine = [];
      for (const s in g) if (J.sideOf(g[s]) === me) for (const t of J.reach(g, s)) {
        const h = J.moveGrid(g, s + t); const k = Object.keys(h).find((x) => h[x] === (me === 'cho' ? 'K' : 'k'));
        if (!J.attackers(h, k, J.other(me)).length) mine.push(s + t);
      }
      const a = mine.sort().join(' '), b = inf.legal.filter((m) => !J.isPass(m)).sort().join(' ');
      n++; if (a !== b) { bad++; if (bad < 4) console.log(fen, '\nMINE only', mine.filter((m) => !inf.legal.includes(m)), 'FF only', inf.legal.filter((m) => !J.isPass(m) && !mine.includes(m))); }
      fen = J.push(fen, pick(inf.legal));
    }
  }
  console.log('국면', n, '불일치', bad); process.exit(bad ? 1 : 0);
});
