/* 문제 은행 만들기: 실수를 섞은 자체 대국에서 전술 장면을 찾고, 깊이 14로 다시 확인한다. (gen.html 안에서 실행) */
window.genRun = async function (ms, seed) {
  if (!J.FF) { J.use(Module); await Eng.start(1, 64); }
  let s = seed; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const pick = (a) => a[Math.floor(rnd() * a.length)];
  const S = (fen, depth, multipv) => Eng.search({ fen, depth, multipv, movetime: 6000 });
  const val = (p) => (p ? J.VALUE[p.toLowerCase()] : 0);
  const gain = (fen, pv, n) => { let x = 0, sg = 1; for (const m of pv.slice(0, n)) { const [a, b] = J.split(m); if (a !== b) x += sg * val(J.grid(fen)[b]); fen = J.push(fen, m); if (!fen) break; sg = -sg; } return x; };
  const out = [], end = performance.now() + ms, K = Object.keys(J.SETUPS);
  while (performance.now() < end) {
    let fen = J.startFen(J.SETUPS[pick(K)].cho, J.SETUPS[pick(K)].han);
    const cut = pick([0, 4, 8, 11]); const g0 = J.grid(fen);
    for (const side of ['cho', 'han']) { const L = Object.keys(g0).filter((q) => J.sideOf(g0[q]) === side && !'ka'.includes(g0[q].toLowerCase())); for (let i = 0; i < cut; i++) delete g0[L.splice(Math.floor(rnd() * L.length), 1)[0]]; }
    fen = J.toFen(g0, 'cho'); let prev = null, prevCap = false; const seen = {};
    for (let ply = 0; ply < 110 && performance.now() < end; ply++) {
      const inf = J.info(fen); if (inf.over || inf.bikjang) break;
      const r = await S(fen, 6, 3); if (!r || !r.lines.length) break;
      const [a, b] = r.lines; const add = (t, extra) => { if ((seen[t] || 0) < 2) { seen[t] = (seen[t] || 0) + 1; out.push(Object.assign({ t, fen, prev }, extra)); } };
      if (ply > 3 && b) {
        const m1 = J.mates1(fen);
        if (m1.length === 1) add('m1', { sol: [m1[0]] });
        else if (!m1.length && a.mate > 1 && a.mate <= 3 && !(b.mate > 0)) {
          const v = await S(fen, 15, 2); const n = v.lines[0].mate;
          if (n >= 2 && n <= 3 && !(v.lines[1].mate > 0) && !(v.lines[1].s > 3000)) {
            const sol = v.lines[0].pv.slice(0, 2 * n - 1); let f = fen, ok = sol.length === 2 * n - 1;
            for (let i = 0; ok && i < sol.length; i++) {
              if (i === 2 && n === 3) { const w = await S(f, 13, 2); if (w.lines[1] && w.lines[1].mate > 0) ok = false; if (w.best !== sol[2]) ok = false; }
              f = J.push(f, sol[i]); if (!f) ok = false;
            }
            if (ok && J.isMate(f)) add('m' + n, { sol });
          }
        } else if (!inf.check && !a.mate && a.s - b.s > 230 && Math.abs(a.s) < 2500 && !(prevCap && J.split(a.move)[1] === J.split(prev)[1])) {
          const v = await S(fen, 14, 3); const [x, y] = v.lines;
          if (x && y && !x.mate && x.move === a.move && x.s - y.s > 230 && Math.abs(x.s) < 2500) {
            const gn = gain(fen, x.pv, 5), cap = J.grid(fen)[J.split(x.move)[1]];
            if (gn >= 3 && x.s > -150) add('win', { sol: x.pv.slice(0, 5), gap: x.s - y.s, gain: gn });
            else if (!cap && Math.abs(gn) <= 2 && y.s > -4000) {
              const ff = J.flip(fen); if (ff) { const w = await S(ff, 10, 1); const th = w.lines[0]; const tg = gain(ff, th.pv, 3); if (tg >= 4 || th.mate > 0) add('def', { sol: x.pv.slice(0, 1), gap: x.s - y.s, threat: th.pv.slice(0, 3), tmate: th.mate > 0 ? 1 : 0, gain: tg }); }
            }
          }
        }
      }
      const weak = J.stm(fen) === 'han' ? 0.45 : 0.8; const z = rnd(); let mv = z < weak ? r.best : z < 0.9 ? pick(r.lines).move : pick(inf.legal);
      const nf = J.push(fen, mv); if (!nf) break;
      prevCap = !!J.grid(fen)[J.split(mv)[1]] && !J.isPass(mv); prev = mv; fen = nf;
    }
  }
  return out;
};
