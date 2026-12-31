/* 말로 설명하기: 노림 찾기, 수의 뜻, 외통 풀이. 판의 사실(기물 길)만 근거로 쓴다. */
'use strict';
const Coach = {
  me(p) { return J.pieceName(p); },
  /* side가 지금 두면 이득 보고 잡을 수 있는 것들 [{from,to,net}] */
  freeCaptures(g, side) {
    const out = [];
    for (const s in g) if (J.sideOf(g[s]) === side) for (const t of J.reach(g, s)) if (g[t] && g[t].toLowerCase() !== 'k') {
      const h = J.moveGrid(g, s + t), k = Object.keys(h).find((q) => h[q] === (side === 'cho' ? 'K' : 'k'));
      if (k && J.attackers(h, k, J.other(side)).length) continue;
      const back = J.attackers(h, t, J.other(side)).length > 0; const net = J.VALUE[g[t].toLowerCase()] - (back ? J.VALUE[g[s].toLowerCase()] : 0);
      if (net > 0) out.push({ from: s, to: t, net, guarded: back });
    }
    return out.sort((a, b) => b.net - a.net);
  },
  /* 외통이 왜 외통인지: 궁이 갈 수 있는 칸마다 막은 이유 */
  mateFacts(fen) {
    const loser = J.stm(fen), g = J.grid(fen), K = loser === 'cho' ? 'K' : 'k', k = Object.keys(g).find((s) => g[s] === K), win = J.other(loser);
    const givers = J.attackers(g, k, win), cover = [], by = {};
    for (const t of J.reach(g, k)) { const h = J.moveGrid(g, k + t); const a = J.attackers(h, t, win); if (a.length) { cover.push(t); const src = a.find((s) => !givers.includes(s)) || a[0]; const n = J.pieceName(g[src]); by[n] = (by[n] || 0) + 1; } }
    const names = Object.keys(by), parts = names.map((n) => `${J.jo(n, '이/가')} ${names.length > 1 ? by[n] + '칸' : (cover.length > 1 ? '모두' : '그 칸을')}`);
    let t = `${givers.map((s) => J.pieceName(g[s])).join('·')}의 장군이에요. `;
    t += cover.length ? `궁이 피할 수 있는 칸은 ${cover.length}칸인데, ${parts.join(', ')}${names.length > 1 ? '을' : ''} 막고 있어요.` : '궁은 자기 기물과 궁성에 갇혀 피할 칸이 없어요.';
    return { text: t + ' 막거나 잡을 기물도 없으니 외통입니다.', cover, givers, k };
  },
  /* 수 하나가 하는 일 (중요한 것 두 가지까지) */
  why(fen, uci, pv) {
    if (J.isPass(uci)) return '지금은 움직이면 오히려 손해라서 한 수 쉬는 게 좋아요.';
    const g = J.grid(fen), [a, b] = J.split(uci), p = g[a], me = J.sideOf(p), op = J.other(me), h = J.moveGrid(g, uci), n = this.me(p), out = [];
    const nf = J.push(fen, uci); if (!nf) return '';
    if (J.isMate(nf)) return this.mateFacts(nf).text;
    const inf = J.info(nf), cap = g[b];
    const back = J.attackers(h, b, op).length > 0;
    if (cap) out.push(`${J.jo(n, '으로/로')} ${J.jo(J.pieceName(cap), '을/를')} 잡아요${back ? '' : '. 되잡힐 걱정도 없어요'}`);
    const targets = this.freeCaptures(h, me).filter((c) => c.net >= 2);
    const old = this.freeCaptures(g, me).map((c) => c.from + c.to);
    const fresh = [...new Set(targets.filter((c) => !old.includes(c.from + c.to) && !(c.from === b && old.includes(a + c.to)) && J.VALUE[g[c.to] ? g[c.to].toLowerCase() : 'k'] >= 2).map((c) => c.to))];
    if (inf.check) out.push(fresh.length ? `장군을 부르면서 ${J.jo(J.pieceName(h[fresh[0]]), '을/를')} 함께 노려요` : '장군으로 상대가 막는 데 한 수를 쓰게 해요');
    else if (fresh.length >= 2) out.push(`${fresh.slice(0, 2).map((s) => J.pieceName(h[s])).join('과(와) ').replace(/(.)과\(와\) /, (m, c) => J.jo(c, '과/와') + ' ')} 두 개를 한꺼번에 노려요`);
    else if (fresh.length && !cap) out.push(`다음에 상대 ${J.jo(J.pieceName(h[fresh[0]]), '을/를')} 잡으려는 수예요`);
    const danger = this.freeCaptures(g, op), after = this.freeCaptures(h, op);
    const saved = danger.filter((d) => !after.some((x) => x.to === (d.to === a ? b : d.to)));
    if (!cap && saved.length) { const d = saved[0]; out.unshift(d.to === a ? `공격받던 ${J.jo(this.me(g[a]), '을/를')} 안전한 곳으로 옮겨요` : `잡힐 뻔한 ${J.jo(this.me(g[d.to]), '을/를')} 지켜요`); }
    if (!out.length && pv && pv.length > 2) {
      let f = nf; const g2 = J.push(f, pv[1]); if (g2) { const c2 = J.grid(g2)[J.split(pv[2])[1]]; if (c2 && !J.isPass(pv[2])) out.push(`상대가 응수해도 다음에 ${J.jo(J.pieceName(c2), '을/를')} 잡을 수 있어요`); }
    }
    if (!out.length) out.push(this.shape(g, h, a, b, p));
    return out.slice(0, 2).join('. ').replace(/\.\. /g, '. ') + '.';
  },
  shape(g, h, a, b, p) {
    const t = p.toLowerCase(), me = J.sideOf(p), home = me === 'cho' ? 1 : 10, up = me === 'cho' ? 1 : -1, n = this.me(p);
    if (t === 'p') {
      if (J.R(a) === J.R(b)) {
        const rook = me === 'cho' ? 'R' : 'r', side = [-1, 1].some((d) => { const s = J.at(J.F(b) + d, J.R(b)); return s && h[s] === p; });
        const corner = J.at(J.F(a), home); const opens = h[corner] === rook && J.reach(h, corner).filter((s) => J.F(s) === J.F(a)).length >= 4;
        if (opens) return `${J.jo(n, '을/를')} 옆으로 비켜 차가 나갈 길을 열어요` + (side ? `. 옆 ${J.jo(n, '과/와')} 붙어 서로 지켜 줘요` : '');
        return side ? `${n} 둘을 나란히 붙여 서로 지키게 해요` : `${J.jo(n, '을/를')} 옆으로 옮겨 뒤쪽 기물의 길을 터요`;
      }
      return `${J.jo(n, '을/를')} 밀어 올려 자리를 넓혀요`;
    }
    if ((t === 'n' || t === 'b') && J.R(a) === home) return `첫 줄에 있던 ${J.jo(n, '을/를')} 싸움터로 내보내요`;
    if (t === 'c' && b[0] === 'e' && a[0] !== 'e' && Math.abs(J.R(b) - home) <= 2) return '포를 가운데 줄에 놓아요(면포). 궁을 지키면서 상대 궁도 겨눠요';
    if (t === 'k') return '궁을 옮겨 더 안전한 자리를 잡아요';
    if (t === 'a') return '사를 움직여 궁 앞을 단단히 해요';
    const m0 = J.reach(g, a).length, m1 = J.reach(h, b).length;
    if (t === 'r') return m1 > m0 ? '차가 움직일 수 있는 칸이 늘어나는 자리예요' : '차를 필요한 줄로 옮겨요';
    if (m1 > m0) return `${J.jo(n, '이/가')} 더 활발하게 움직일 수 있는 자리예요`;
    return `${J.jo(n, '을/를')} 다음 싸움에 쓸 자리로 옮겨요`;
  },
  /* 내 수(uci) 뒤에 상대가 하는 일: 왜 좋지 않은지 */
  punish(fen, uci, reply, replyPv) {
    const nf = J.push(fen, uci); if (!nf || !reply) return null; const g = J.grid(nf), [a, b] = J.split(reply);
    if (a === b) return null; const f2 = J.push(nf, reply), cap = g[b];
    if (f2 && J.isMate(f2)) return '이렇게 두면 상대가 바로 외통을 불러요.';
    if (cap) { const canBack = J.attackers(J.moveGrid(g, reply), b, J.sideOf(cap)).length > 0; const v = J.VALUE[cap.toLowerCase()], w = J.VALUE[g[a].toLowerCase()];
      if (!canBack || v > w) return `이렇게 두면 상대 ${J.jo(J.pieceName(g[a]), '이/가')} 내 ${J.jo(J.pieceName(cap), '을/를')} 잡아요${canBack ? `. 되잡아도 ${v}점과 ${w}점의 교환이라 손해예요` : ' (지키는 기물도 없어요)'}.`; }
    if (replyPv && replyPv[2]) { let f = f2; const m = J.push(f, replyPv[1]); if (m && !J.isPass(replyPv[2])) { const c = J.grid(m)[J.split(replyPv[2])[1]]; if (c && J.sideOf(c) === J.stm(fen)) return `이렇게 두면 상대가 ${J.jo(J.pieceName(g[a]), '으로/로')} 노려서 곧 내 ${J.jo(J.pieceName(c), '을/를')} 잃게 돼요.`; } }
    return null;
  },
};
