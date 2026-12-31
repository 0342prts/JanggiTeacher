/* 말로 설명하기: 수의 뜻, 외통 풀이, 되잡으면 어떻게 되는지. 판의 사실(기물 길)과 엔진 수순만 근거로 쓴다.
 * 문장은 수를 둔 쪽의 눈으로 만들고('상대 포'), view가 'opp'이면 보는 사람 눈으로 뒤집는다. */
'use strict';
const Coach = {
  n(p) { return J.pieceName(p); },
  val(p) { return p ? J.VALUE[p.toLowerCase()] : 0; },
  kingOf(g, side) { return Object.keys(g).find((q) => g[q] === (side === 'cho' ? 'K' : 'k')); },
  /* side가 지금 두면 이득 보고 잡을 수 있는 것들 [{from,to,net}] */
  freeCaptures(g, side) {
    const out = [];
    for (const s in g) if (J.sideOf(g[s]) === side) for (const t of J.reach(g, s)) if (g[t] && g[t].toLowerCase() !== 'k') {
      const h = J.moveGrid(g, s + t), k = this.kingOf(h, side);
      if (k && J.attackers(h, k, J.other(side)).length) continue;
      const back = J.attackers(h, t, J.other(side)).length > 0; const net = this.val(g[t]) - (back ? this.val(g[s]) : 0);
      if (net > 0) out.push({ from: s, to: t, net, guarded: back });
    }
    return out.sort((a, b) => b.net - a.net);
  },
  list(names) { const u = [...new Set(names)]; if (u.length === 1) return names.length > 1 ? `${u[0]} 둘` : u[0]; return u.length === 2 ? `${J.jo(u[0], '과/와')} ${u[1]}` : u.join(', '); },
  /* 외통이 왜 외통인지: 궁이 갈 칸마다 누가 막는지, 잡을 것 같은 기물이 왜 못 잡는지 */
  mateFacts(fen) {
    const loser = J.stm(fen), g = J.grid(fen), k = this.kingOf(g, loser), win = J.other(loser);
    const givers = J.attackers(g, k, win), cover = [], by = {};
    for (const t of J.reach(g, k)) { const h = J.moveGrid(g, k + t); const a = J.attackers(h, t, win); if (a.length) { cover.push(t); const src = a.find((s) => !givers.includes(s)) || a[0]; const n = J.pieceName(g[src]); by[n] = (by[n] || 0) + 1; } }
    const names = Object.keys(by), parts = names.map((n) => `${J.jo(n, '이/가')} ${names.length > 1 ? by[n] + '칸' : (cover.length > 1 ? '모두' : '그 칸을')}`);
    let t = givers.length > 1 ? `${this.list(givers.map((s) => J.pieceName(g[s])))}의 양장군이에요. ` : `${J.pieceName(g[givers[0]])}의 장군이에요. `;
    t += cover.length ? `궁이 피할 칸은 ${cover.length}칸인데, ${parts.join(', ')}${names.length > 1 ? '을' : ''} 막고 있어요.` : '궁은 자기 기물과 궁성에 갇혀 피할 칸이 없어요.';
    // 잡을 수 있을 것처럼 보이는 수가 왜 안 되는지 한 가지
    let cant = '';
    for (const q of givers) {
      const gn = J.pieceName(g[q]);
      for (const s of J.attackers(g, q, loser)) {
        const h = J.moveGrid(g, s + q), kk = s === k ? q : k, still = J.attackers(h, kk, win); if (!still.length) continue;
        const sn = J.pieceName(h[still[0]]), who = s === k ? '궁' : J.pieceName(g[s]);
        cant = s === k ? ` 궁이 ${J.jo(gn, '을/를')} 잡으려 해도 ${J.jo(sn, '이/가')} 지키고 있어요.` : givers.length > 1 ? ` ${J.jo(who, '으로/로')} ${J.jo(gn, '을/를')} 잡아도 ${J.jo(sn, '이/가')} 여전히 궁을 겨눠요.` : ` ${J.jo(who, '으로/로')} ${J.jo(gn, '을/를')} 잡으면 그 자리가 비어 ${J.jo(sn, '이/가')} 궁을 겨누게 돼요(묶임).`;
        break;
      }
      if (cant) break;
    }
    return { text: t + cant + ' 막을 수도 잡을 수도 없으니 외통입니다.', cover, givers, k };
  },
  flipView(t, view) { return view === 'opp' ? t.replace(/상대 /g, '\u0001').replace(/내 /g, '상대 ').replace(/\u0001/g, '내 ') : t; },
  /* 수 하나가 하는 일 (중요한 것 두 가지까지) */
  why(fen, uci, pv, view) {
    if (J.isPass(uci)) return '지금은 움직이면 오히려 손해라서 한 수 쉬어요.';
    const g = J.grid(fen), [a, b] = J.split(uci), p = g[a], me = J.sideOf(p), op = J.other(me), h = J.moveGrid(g, uci), n = this.n(p), out = [];
    const nf = J.push(fen, uci); if (!nf) return '';
    if (J.isMate(nf)) return this.mateFacts(nf).text;
    const inf = J.info(nf), cap = g[b], back = J.attackers(h, b, op).length > 0;
    // 막아 낸 것: 외통 위협, 잡힐 뻔한 기물
    const ff = J.flip(fen); if (ff && J.mates1(ff).length && !J.mates1(nf).length) out.push('가만히 있으면 상대가 바로 외통을 불러요. 이 수가 그 길을 막아요');
    const danger = this.freeCaptures(g, op), after = this.freeCaptures(h, op);
    const saved = danger.filter((d) => d.net >= 2 && !after.some((x) => x.to === (d.to === a ? b : d.to)));
    if (!cap && saved.length) { const d = saved[0]; out.push(d.to === a ? `상대 ${J.jo(this.n(g[d.from]), '이/가')} 노리던 ${J.jo(n, '을/를')} 안전한 곳으로 옮겨요` : `상대 ${J.jo(this.n(g[d.from]), '이/가')} 노리던 내 ${J.jo(this.n(g[d.to]), '을/를')} 지켜요`); }
    if (cap) out.push(`${J.jo(n, '으로/로')} 상대 ${J.jo(this.n(cap), '을/를')} 잡아요${back ? '' : '. 되잡을 기물이 없어요'}`);
    // 새로 생긴 노림: 옮긴 기물이 직접 노리는 것과, 비켜 줘서 뒤의 기물이 노리게 된 것
    const old = this.freeCaptures(g, me).map((c) => c.from + c.to);
    const fresh = this.freeCaptures(h, me).filter((c) => c.net >= 2 && !old.includes(c.from + c.to) && !(c.from === b && old.includes(a + c.to)));
    const direct = [...new Set(fresh.filter((c) => c.from === b).map((c) => c.to))], disc = fresh.filter((c) => c.from !== b && !direct.includes(c.to));
    const nm = (sqs) => this.list(sqs.map((s) => this.n(h[s])));
    if (inf.check) {
      const kq = this.kingOf(h, op), giver = J.attackers(h, kq, me), far = giver.length && !giver.includes(b);
      const head = giver.length > 1 ? '양장군이에요' : far ? `${J.jo(n, '이/가')} 비키면서 뒤의 ${J.jo(this.n(h[giver[0]]), '이/가')} 장군을 불러요` : '장군이에요';
      const tg = [...direct, ...disc.map((c) => c.to)];
      out.push(tg.length ? `${head}. 상대가 장군을 막는 사이 ${J.jo(nm(tg), '을/를')} 잡을 수 있어요` : `${head}. 상대는 장군부터 막아야 해요`);
    } else if (direct.length && disc.length) out.push(`${J.jo(n, '으로/로')} 상대 ${J.jo(nm(direct), '을/를')} 노리고, ${J.jo(n, '이/가')} 비켜 준 덕에 뒤의 ${J.jo(this.n(h[disc[0].from]), '이/가')} 상대 ${J.jo(this.n(h[disc[0].to]), '을/를')} 노려요. 둘 다 막기는 어려워요`);
    else if (direct.length >= 2) out.push(`${J.jo(n, '으로/로')} 상대 ${J.jo(nm(direct), '을/를')} 한꺼번에 노려요(양걸이). 하나는 잡을 수 있어요`);
    else if (disc.length) out.push(`${J.jo(n, '이/가')} 비키면서 뒤의 ${J.jo(this.n(h[disc[0].from]), '이/가')} 상대 ${J.jo(this.n(h[disc[0].to]), '을/를')} 노리게 돼요`);
    else if (direct.length && !cap) out.push(`다음에 상대 ${J.jo(this.n(h[direct[0]]), '을/를')} 잡으려는 수예요`);
    if (!out.length && pv && pv.length > 2) { const g2 = J.push(nf, pv[1]); if (g2 && !J.isPass(pv[2])) { const c2 = J.grid(g2)[J.split(pv[2])[1]]; if (c2 && this.val(c2) >= 3) out.push(`당장은 조용하지만, 상대가 받아도 다음에 상대 ${J.jo(this.n(c2), '을/를')} 잡을 수 있어요`); } }
    if (!out.length) out.push(this.shape(g, h, a, b, p));
    return this.flipView(out.slice(0, 2).join('. ').replace(/\.\. /g, '. ') + '.', view);
  },
  shape(g, h, a, b, p) {
    const t = p.toLowerCase(), me = J.sideOf(p), home = me === 'cho' ? 1 : 10, n = this.n(p);
    if (t === 'p') {
      if (J.R(a) === J.R(b)) {
        const rook = me === 'cho' ? 'R' : 'r', side = [-1, 1].some((d) => { const s = J.at(J.F(b) + d, J.R(b)); return s && h[s] === p; });
        const corner = J.at(J.F(a), home); const opens = h[corner] === rook && J.reach(h, corner).filter((s) => J.F(s) === J.F(a)).length >= 4;
        if (opens) return `${J.jo(n, '을/를')} 옆으로 비켜 차가 나갈 길을 열어요` + (side ? `. 옆 ${J.jo(n, '과/와')} 붙어 서로 지켜 줘요` : '');
        return side ? `${n} 둘을 나란히 붙여 서로 지키게 해요` : `${J.jo(n, '을/를')} 옆으로 옮겨 뒤쪽 기물의 길을 터요`;
      }
      return `${J.jo(n, '을/를')} 앞으로 밀어 자리를 넓혀요`;
    }
    if ((t === 'n' || t === 'b') && J.R(a) === home) return `첫 줄에 있던 ${J.jo(n, '을/를')} 싸움터로 내보내요`;
    if (t === 'c' && b[0] === 'e' && a[0] !== 'e' && Math.abs(J.R(b) - home) <= 2) return '포를 가운데 줄에 놓아요(면포). 궁 앞을 지키면서 상대 궁 쪽도 겨눠요';
    if (t === 'k') return '궁을 옮겨 더 안전한 자리를 잡아요';
    if (t === 'a') return '사를 궁 곁에 붙여 궁성을 단단히 해요';
    const m0 = J.reach(g, a).length, m1 = J.reach(h, b).length;
    if (t === 'c') { const far = Math.abs(J.R(b) - home) >= 6; if (far) return '포를 상대 진영 깊숙이 보내요. 뒤에서 상대 기물들을 겨눠 움직임을 묶어 두려는 뜻이에요'; }
    if (t === 'r') return m1 > m0 ? `차가 움직일 수 있는 칸이 ${m0}칸에서 ${m1}칸으로 늘어나는 자리예요` : '차를 필요한 줄로 옮겨요';
    if (m1 > m0) return `${J.jo(n, '이/가')} 움직일 수 있는 칸이 ${m0}칸에서 ${m1}칸으로 늘어요. 기물은 길이 많을수록 힘이 세요`;
    return `${J.jo(n, '을/를')} 다음 싸움에 쓸 자리로 옮겨요`;
  },
  /* 내 수(uci) 뒤에 상대가 reply로 받으면 생기는 일: 왜 좋지 않은지. 근거를 댈 수 없으면 null */
  punish(fen, uci, reply, replyPv) {
    const nf = J.push(fen, uci); if (!nf || !reply) return null; const g0 = J.grid(fen), g = J.grid(nf), [a, b] = J.split(reply), mine = g0[J.split(uci)[1]];
    if (a === b) return null; const f2 = J.push(nf, reply), cap = g[b]; if (!f2) return null;
    if (J.isMate(f2)) return '이렇게 두면 상대가 바로 외통을 불러요.';
    if (cap) {
      const canBack = J.attackers(J.moveGrid(g, reply), b, J.sideOf(cap)).length > 0; const v = this.val(cap), w = this.val(g[a]), got = !J.isPass(uci) && mine ? this.val(mine) : 0;
      if (got && b === J.split(uci)[1]) { if (v >= got) return `${J.jo(this.n(mine), '을/를')} 잡았지만 상대도 ${J.jo(this.n(g[a]), '으로/로')} 내 ${J.jo(this.n(cap), '을/를')} 되잡아요. ${got}점을 얻고 ${v}점을 내주니 ${v > got ? '손해예요' : '남는 게 없어요'}.`; return null; }
      if (!canBack || v > w) return `이렇게 두면 상대 ${J.jo(this.n(g[a]), '이/가')} 내 ${J.jo(this.n(cap), '을/를')} 잡아요${canBack ? `. 되잡아도 ${v}점을 내주고 ${w}점을 얻는 교환이라 손해예요` : ' (지키는 기물이 없어요)'}.`;
    }
    if (J.info(f2).check && replyPv && replyPv[2]) { const m = J.push(f2, replyPv[1]); if (m && !J.isPass(replyPv[2])) { const c = J.grid(m)[J.split(replyPv[2])[1]]; if (c && J.sideOf(c) === J.stm(fen)) return `이렇게 두면 상대 ${J.jo(this.n(g[a]), '이/가')} 장군을 부르고, 내가 막는 사이 내 ${J.jo(this.n(c), '을/를')} 잡아 가요.`; } }
    if (replyPv && replyPv[2]) { const m = J.push(f2, replyPv[1]); if (m && !J.isPass(replyPv[2])) { const c = J.grid(m)[J.split(replyPv[2])[1]]; if (c && J.sideOf(c) === J.stm(fen) && this.val(c) >= 3) return `이렇게 두면 상대가 ${J.jo(this.n(g[a]), '으로/로')} 노려서, 한 수 뒤에 내 ${J.jo(this.n(c), '을/를')} 잃게 돼요.`; } }
    return null;
  },
  /* 깊은 이유(엔진 사용): 옮긴 기물이 잡힐 것처럼 보일 때, 상대가 정말 잡으면 어떻게 되는지 */
  async deep(fen, uci, tag) {
    const out = []; if (J.isPass(uci) || !Eng.ready) return out; const g = J.grid(fen), [a, b] = J.split(uci), me = J.stm(fen), op = J.other(me), after = J.push(fen, uci); if (!after || J.info(after).over) return out;
    const h = J.grid(after), cap = g[b], n = this.n(h[b]), pseudo = J.attackers(h, b, op); if (!pseudo.length) return out;
    const re = J.info(after).legal.filter((m) => J.split(m)[1] === b && !J.isPass(m));
    if (!re.length) { out.push(`상대 ${J.jo(this.n(h[pseudo[0]]), '이/가')} ${J.jo(n, '을/를')} 잡을 수 있어 보이지만, 그 기물이 움직이면 자기 궁이 장군에 걸려서 잡지 못해요(묶임).`); return out; }
    re.sort((x, y) => this.val(h[J.split(x)[0]]) - this.val(h[J.split(y)[0]])); const r = re[0], rn = this.n(h[J.split(r)[0]]), f2 = J.push(after, r);
    const x = await Eng.search({ fen: f2, depth: 9, movetime: 800, tag }); const L = x && x.lines[0]; if (!L) return out;
    const lost = this.val(h[b]), got = this.val(cap), head = `상대가 ${J.jo(rn, '으로/로')} ${J.jo(n, '을/를')} 잡으면`;
    if (L.mate > 0) { out.push(`${head} ${L.mate === 1 ? '바로 외통이 나와요' : `${L.mate}수 만에 외통이 나와요`}. 그래서 잡지 못해요.`); return out; }
    // 내 다음 두 수 안에 잡는 것
    let f = f2, mineGain = 0, first = null, chk = false, theirs = 0;
    for (let i = 0; i < Math.min(L.pv.length, 3); i++) { const m = L.pv[i], c = J.grid(f)[J.split(m)[1]]; const nx = J.push(f, m); if (!nx) break; if (i % 2 === 0) { if (c && !J.isPass(m)) { mineGain += this.val(c); first = first || { by: this.n(J.grid(f)[J.split(m)[0]]), c: this.n(c) }; } if (i === 0 && J.info(nx).check) chk = true; } else if (c && !J.isPass(m)) theirs += this.val(c); f = nx; }
    const tot = got + mineGain - lost - theirs;
    if (first && tot > 0) out.push(`${head}, ${chk ? '장군에 이어 ' : ''}내 ${J.jo(first.by, '이/가')} 상대 ${J.jo(first.c, '을/를')} 잡아요. 주고받은 것을 셈하면 ${tot}점 이득이에요.`);
    else if (got > lost) out.push(`${head} ${got}점을 얻고 ${lost}점을 내주는 셈이라 그래도 이득이에요.`);
    else if (got && got === lost) out.push(`${head} ${got}점씩 맞바꾸게 돼요.`);
    return out;
  },
};
