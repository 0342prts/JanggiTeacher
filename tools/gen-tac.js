/* 특정 전술(양걸이·장군 이용)과 여러 수 외통을 집중해서 찾기. 후보는 규칙 도우미로 빠르게 거르고 엔진으로 확인한다. (gen.html 안에서 실행) */
window.genTac = async function (ms, seed, kind) {
  if (!J.FF) { J.use(Module); await Eng.start(1, 64); }
  let s = seed; const rnd = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }; const pick = (a) => a[Math.floor(rnd() * a.length)];
  const S = (fen, depth, multipv) => Eng.search({ fen, depth, multipv, movetime: 5000 }); const val = (p) => (p ? J.VALUE[p.toLowerCase()] : 0);
  const gain = (fen, pv, n) => { let x = 0, sg = 1; for (const m of pv.slice(0, n)) { const [a, b] = J.split(m); if (a !== b) x += sg * val(J.grid(fen)[b]); fen = J.push(fen, m); if (!fen) break; sg = -sg; } return x; };
  const out = [], end = performance.now() + ms, K = Object.keys(J.SETUPS); let polls = 0;
  while (performance.now() < end) {
    let fen = J.startFen(J.SETUPS[pick(K)].cho, J.SETUPS[pick(K)].han); const g0 = J.grid(fen);
    const drop = kind === 'mate' ? { cho: Math.floor(rnd() * 6), han: 6 + Math.floor(rnd() * 5) } : { cho: Math.floor(rnd() * 8), han: Math.floor(rnd() * 8) };
    for (const side of ['cho', 'han']) { const L = Object.keys(g0).filter((q) => J.sideOf(g0[q]) === side && !'ka'.includes(g0[q].toLowerCase())); for (let i = 0; i < drop[side]; i++) delete g0[L.splice(Math.floor(rnd() * L.length), 1)[0]]; }
    fen = J.toFen(g0, 'cho'); let prev = null, got = 0;
    for (let ply = 0; ply < 90 && got < 2 && performance.now() < end; ply++) {
      const inf = J.info(fen); if (inf.over || inf.bikjang) break; const me = J.stm(fen), op = J.other(me), g = J.grid(fen);
      const r = await S(fen, kind === 'mate' && me === 'cho' ? 8 : 4, 2); if (!r || !r.lines.length) break; const [a, b] = r.lines;
      if (kind === 'mate') {
        if (me === 'cho' && ply > 5 && b && a.mate > 1 && a.mate <= 3 && !(b.mate > 0)) {
          const v = await S(fen, 14, 2), n = v.lines[0].mate;
          if (n >= 2 && n <= 3 && v.lines[1] && !(v.lines[1].mate > 0) && !(v.lines[1].s > 3500)) { const sol = v.lines[0].pv.slice(0, 2 * n - 1); let f = fen, ok = sol.length === 2 * n - 1; for (let i = 0; ok && i < sol.length; i++) { if (i === 2 && n === 3) { const w = await S(f, 12, 2); if (w.best !== sol[2] || (w.lines[1] && w.lines[1].mate > 0)) ok = false; } f = ok && J.push(f, sol[i]); if (!f) ok = false; } if (ok && J.isMate(f)) { got++; out.push({ t: 'm' + n, fen, prev, sol }); } }
        }
      } else if (ply > 4 && !inf.check) {
        const free0 = Coach.freeCaptures(g, me); if (!free0.some((c) => c.net >= 3)) for (const m of inf.legal) {
          if (J.isPass(m) || g[J.split(m)[1]]) continue; const h = J.moveGrid(g, m), to = J.split(m)[1]; const kk = Object.keys(h).find((q) => h[q] === (op === 'cho' ? 'K' : 'k')); const chk = J.attackers(h, kk, me).length > 0;
          if (Coach.freeCaptures(h, op).some((c) => c.to === to)) continue; const T = new Set(Coach.freeCaptures(h, me).filter((c) => c.net >= 3).map((c) => c.to)); if (T.size + (chk ? 1 : 0) < 2) continue; if (polls++ > 1e5) break;
          const v = await S(fen, 12, 3); const [x, y] = v.lines; if (x && y && x.move === m && !x.mate && x.s - y.s > 200 && x.s > -200 && x.s < 2500 && gain(fen, x.pv, 5) >= 3) { got++; out.push({ t: 'win', fen, prev, sol: x.pv.slice(0, 5), gap: x.s - y.s, gain: gain(fen, x.pv, 5) }); } break;
        }
      }
      const z = rnd(), mv = kind === 'mate' ? (me === 'cho' ? (z < 0.85 ? r.best : pick(inf.legal)) : z < 0.6 ? r.best : pick(inf.legal)) : z < 0.6 ? r.best : z < 0.8 ? pick(r.lines).move : pick(inf.legal);
      const nf = J.push(fen, mv); if (!nf) break; prev = mv; fen = nf;
    }
  }
  return out;
};
