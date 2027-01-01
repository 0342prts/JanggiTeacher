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
      const back = this.guards(h, t, J.other(side)).length > 0; const net = this.val(g[t]) - (back ? this.val(g[s]) : 0);
      if (net > 0) out.push({ from: s, to: t, net, guarded: back });
    }
    return out.sort((a, b) => b.net - a.net);
  },
  /* t 칸의 기물을 잡혔을 때 실제로 되잡을 수 있는 side 쪽 기물. 궁은 그 칸을 상대가 또 겨누고 있으면 되잡지 못한다 */
  guards(h, t, side) { const cover = J.attackers(h, t, J.other(side)).length > 0; return J.attackers(h, t, side).filter((q) => h[q].toLowerCase() !== 'k' || !cover); },
  /* 움직일 수 없는 기물을 눌렀을 때: 왜 못 움직이는지 */
  stuck(fen, sq) {
    const g = J.grid(fen), p = g[sq], me = J.stm(fen); if (!p || J.sideOf(p) !== me) return null; const n = this.n(p), k = this.kingOf(g, me), op = J.other(me);
    if (J.info(fen).check) return '지금은 장군이에요. 장군을 막거나, 피하거나, 장군 부른 기물을 잡는 수만 둘 수 있어요.';
    if (!J.reach(g, sq).length) return `이 ${J.jo(n, '은/는')} 갈 수 있는 칸이 모두 막혀 있어요.`;
    const h = Object.assign({}, g); delete h[sq]; const pin = J.attackers(h, k, op)[0];
    return pin ? `이 ${J.jo(n, '이/가')} 비키면 상대 ${J.jo(this.n(g[pin]), '이/가')} 내 궁을 겨누게 돼요. 그래서 지금은 움직일 수 없어요(이것을 ‘묶였다’고 해요).` : `이 ${J.jo(n, '은/는')} 지금 움직일 수 없어요.`;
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
  /* 둔 쪽 눈으로 쓴 문장을 보는 사람(둔 쪽의 상대) 눈으로 바꾼다 */
  flipView(t, view) {
    if (view !== 'opp') return t; const M = { '상대는': '나는', '상대가': '내가', '상대도': '나도', '상대 ': '내 ', '내가': '상대가', '나는': '상대는', '나도': '상대도', '내 ': '상대 ' };
    return t.replace(/(?<![가-힣])(상대는|상대가|상대도|상대 |내가|나는|나도|내 )/g, (x) => M[x]);
  },
  /* 수 하나가 하는 일 (중요한 것 두 가지까지) */
  why(fen, uci, pv, view) { return this.whyX(fen, uci, pv, view).text; },
  /* {text, solid: 판에서 확인되는 구체적 이유가 있는가, arrows: 근거가 되는 길} */
  whyX(fen, uci, pv, view) {
    const R = (text, solid, arrows) => ({ text, solid: !!solid, arrows: arrows || [] });
    if (J.isPass(uci)) return R('지금은 움직이면 오히려 손해라서 한 수 쉬어요.', true);
    const g = J.grid(fen), [a, b] = J.split(uci), p = g[a], me = J.sideOf(p), op = J.other(me), h = J.moveGrid(g, uci), n = this.n(p), out = [];
    const nf = J.push(fen, uci); if (!nf) return R('');
    if (J.isMate(nf)) return R(this.mateFacts(nf).text, true);
    const arrows = [], was = J.info(fen).check;
    if (was) { const k0 = this.kingOf(g, me), gv = J.attackers(g, k0, op); out.push(p.toLowerCase() === 'k' ? '장군을 피해 궁을 옮겨요' : g[b] && gv.includes(b) ? `장군을 부른 상대 ${J.jo(this.n(g[b]), '을/를')} 잡아서 장군을 풀어요` : gv.length === 1 && g[gv[0]].toLowerCase() === 'c' && this.between(gv[0], k0, a) ? `장군을 부른 포의 다리였던 ${J.jo(n, '을/를')} 치워서 장군을 풀어요` : `${J.jo(n, '으로/로')} 장군을 막아요`); }
    const inf = J.info(nf), cap = g[b], back = this.guards(h, b, op).length > 0;
    // 막아 낸 것: 외통 위협, 잡힐 뻔한 기물
    const ff = J.flip(fen); if (ff && J.mates1(ff).length && !J.mates1(nf).length) out.push('가만히 있으면 상대가 바로 외통을 불러요. 이 수가 그 길을 막아요');
    const danger = this.freeCaptures(g, op), after = this.freeCaptures(h, op);
    const saved = danger.filter((d) => d.net >= 2 && !after.some((x) => x.to === (d.to === a ? b : d.to)));
    if (!cap && saved.length) { const d = saved[0]; out.push(d.to === a ? `상대 ${J.jo(this.n(g[d.from]), '이/가')} 노리던 ${J.jo(n, '을/를')} 안전한 곳으로 옮겨요` : g[d.from].toLowerCase() === 'c' && this.between(d.from, d.to, a) ? `상대 포가 ${n}을 다리 삼아 내 ${J.jo(this.n(g[d.to]), '을/를')} 노리고 있었어요. 다리인 ${J.jo(n, '을/를')} 치워서 포의 길을 끊어요`.replace(/(마|차|포|사)을 다리/, '$1를 다리') : this.between(d.from, d.to, b) ? `${J.jo(n, '으로/로')} 길을 막아, 상대 ${J.jo(this.n(g[d.from]), '이/가')} 노리던 내 ${J.jo(this.n(g[d.to]), '을/를')} 구해요` : !inf.check && J.reach(h, d.from).includes(d.to) && J.attackers(J.moveGrid(h, d.from + d.to), this.kingOf(h, op), me).length ? `상대 ${J.jo(this.n(g[d.from]), '을/를')} 묶어요. 그 기물이 내 ${J.jo(this.n(g[d.to]), '을/를')} 잡으러 움직이면 자기 궁이 장군에 걸려서 잡지 못해요` : J.attackers(h, d.to, me).length > J.attackers(g, d.to, me).filter((x) => x !== a).length ? `상대 ${J.jo(this.n(g[d.from]), '이/가')} 노리던 내 ${J.jo(this.n(g[d.to]), '을/를')} 지켜요. 이제 잡히면 되잡을 수 있어요` : inf.check ? `장군을 먼저 불러서, 상대 ${J.jo(this.n(g[d.from]), '이/가')} 내 ${J.jo(this.n(g[d.to]), '을/를')} 잡을 틈을 주지 않아요` : `상대 ${J.jo(this.n(g[d.from]), '이/가')} 노리던 내 ${J.jo(this.n(g[d.to]), '을/를')} 구해요`); }
    if (!cap && !out.length && p.toLowerCase() !== 'k') { const at0 = J.attackers(g, a, op).filter((x) => this.val(g[x]) >= this.val(p) && g[x].toLowerCase() !== 'k'); if (at0.length && !J.attackers(h, b, op).length) out.push(this.val(g[at0[0]]) === this.val(p) ? `상대 ${J.jo(this.n(g[at0[0]]), '이/가')} ${J.jo(n, '을/를')} 겨누고 있었어요. 맞바꾸지 않고 ${J.jo(n, '을/를')} 살려 두려고 비켜요` : `상대 ${J.jo(this.n(g[at0[0]]), '이/가')} 겨누던 ${J.jo(n, '을/를')} 그 줄에서 빼요`); }
    if (cap && !(was && out.length && /잡아서/.test(out[0]))) out.push(`${J.jo(n, '으로/로')} 상대 ${J.jo(this.n(cap), '을/를')} 잡아요${back ? '' : '. 되잡을 기물이 없어요'}`);
    // 새로 생긴 노림: 옮긴 기물이 직접 노리는 것과, 비켜 줘서 뒤의 기물이 노리게 된 것
    const old = this.freeCaptures(g, me).map((c) => c.from + c.to);
    const fresh = this.freeCaptures(h, me).filter((c) => c.net >= 2 && !old.includes(c.from + c.to) && !(c.from === b && old.includes(a + c.to)));
    const hang = !inf.check && !inf.bikjang && after.find((x) => x.to === b);
    const direct = hang ? [] : [...new Set(fresh.filter((c) => c.from === b).map((c) => c.to))], disc = fresh.filter((c) => c.from !== b && !direct.includes(c.to));
    const nm = (sqs) => this.list(sqs.map((s) => this.n(h[s])));
    const how = (c) => (this.between(c.from, c.to, b) ? `${J.jo(n, '이/가')} 다리가 되어 준 덕에` : this.between(c.from, c.to, a) ? `${J.jo(n, '이/가')} 비켜 준 덕에 뒤의` : c.from !== b && J.attackers(g, c.to, me).includes(c.from) ? (was ? '장군에서 벗어났으니 다시' : '이제 마음 놓고') : '이 수 덕분에 이제');
    for (const c of fresh.slice(0, 2)) arrows.push({ from: c.from, to: c.to, k: 'good' });
    if (inf.check) {
      const kq = this.kingOf(h, op), giver = J.attackers(h, kq, me), far = giver.length && !giver.includes(b);
      const head = giver.length > 1 ? '양장군이에요' : far ? `${J.jo(n, '이/가')} 비키면서 뒤의 ${J.jo(this.n(h[giver[0]]), '이/가')} 장군을 불러요` : '장군이에요';
      const tg = [...direct, ...disc.map((c) => c.to)];
      if (!out.some((x) => /장군을 먼저 불러서/.test(x))) out.push(tg.length ? `${head}. 상대가 장군을 막는 사이 ${J.jo(nm(tg), '을/를')} 잡을 수 있어요` : `${head}. 상대는 장군부터 막아야 해요`);
    } else if (direct.length && disc.length) out.push(`${J.jo(n, '으로/로')} 상대 ${J.jo(nm(direct), '을/를')} 노리고, ${how(disc[0])} ${J.jo(this.n(h[disc[0].from]), '이/가')} 상대 ${J.jo(this.n(h[disc[0].to]), '을/를')} 노려요. 둘 다 막기는 어려워요`);
    else if (direct.length >= 2) out.push(`${J.jo(n, '으로/로')} 상대 ${J.jo(nm(direct), '을/를')} 한꺼번에 노려요(양걸이). 상대가 둘 다 지키기는 어려워요`);
    else if (disc.length) out.push(`${how(disc[0])} ${J.jo(this.n(h[disc[0].from]), '이/가')} 상대 ${J.jo(this.n(h[disc[0].to]), '을/를')} 노리게 돼요`);
    else if (direct.length && !cap) out.push(`다음에 상대 ${J.jo(this.n(h[direct[0]]), '을/를')} 잡으려는 수예요`);
    if (!out.length && pv && pv.length > 2) { const g2 = J.push(nf, pv[1]); if (g2 && !J.isPass(pv[2])) { const c2 = J.grid(g2)[J.split(pv[2])[1]]; if (c2 && this.val(c2) >= 3 && this.freeCaptures(J.grid(g2), me).some((c) => c.from + c.to === pv[2])) out.push(`당장은 조용하지만, 상대가 예상대로 받으면 다음에 상대 ${J.jo(this.n(c2), '을/를')} 이득 보며 잡을 수 있어요`); } }
    const left = !inf.check && !inf.bikjang && !hang && after.find((d) => d.net >= 2 && d.to !== b && danger.some((x) => x.to === d.to && x.from === d.from)); // 노림받는 기물을 그대로 둔 경우
    if (inf.bikjang) out.unshift('두 궁이 마주 보는 빅장이 돼요. 상대는 다른 일보다 빅장부터 풀어야 해요');
    const solid = out.length > 0; const tail = left ? ` 상대 ${J.jo(this.n(h[left.from]), '이/가')} 노리는 내 ${J.jo(this.n(h[left.to]), '은/는')} 그대로 뒀어요. 그것을 지키는 것보다 이 수가 더 크다고 본 거예요.` : '';
    let hangT = null; if (hang) { const hn = this.n(h[hang.from]), v = this.val(cap), w = this.val(p); hangT = cap && v > w ? `상대가 ${J.jo(hn, '으로/로')} 되잡아도, 먼저 잡은 쪽이 ${v}점을 얻고 ${w}점을 내주니 이득이에요` : cap && v === w ? `상대가 ${J.jo(hn, '으로/로')} 되잡으면 같은 값끼리 맞바꾸게 돼요` : `옮긴 자리의 ${J.jo(n, '은/는')} 상대 ${J.jo(hn, '이/가')} 잡을 수 있어요`; }
    const fin = (arr) => { const a2 = arr.slice(0, 2); if (hangT) a2.push((a2.length && !/되잡/.test(hangT) ? '다만 ' : '') + hangT); return a2.join('. ').replace(/\.\. /g, '. ') + '.' + tail; };
    if (out.length < 2) { const fs = this.facts(g, h, a, b, p, out.join(' ')).filter((f) => !f.from || !arrows.some((z) => z.from === f.from && z.to === f.to)); for (const f of fs.slice(0, out.length ? 1 : 2)) { out.push(f.t); if (f.from) arrows.push({ from: f.from, to: f.to, k: 'good' }); } if (fs.length) return R(this.flipView(fin(out), view), true, arrows); }
    if (!out.length) out.push(this.shape(g, h, a, b, p));
    return R(this.flipView(fin(out), view), solid, arrows);
  },
  /* 왜 그 칸으로 못 가는지 */
  cant(g, a, b) {
    const p = g[a]; if (!p || !b) return '그 칸으로는 갈 수 없어요.'; const t = p.toLowerCase(), n = this.n(p), me = J.sideOf(p), df = J.F(b) - J.F(a), dr = J.R(b) - J.R(a), ad = Math.abs(df), ar = Math.abs(dr);
    if (g[b] && J.sideOf(g[b]) === me) return '내 기물이 있는 칸으로는 갈 수 없어요.';
    if (J.reach(g, a).includes(b)) return '그렇게 두면 내 궁이 위험해져서 둘 수 없어요.';
    const line = ad === 0 || ar === 0, mid = []; if (line) for (let i = 1; i < Math.max(ad, ar); i++) { const s = J.at(J.F(a) + Math.sign(df) * i, J.R(a) + Math.sign(dr) * i); if (g[s]) mid.push(s); }
    if (t === 'n' && ad + ar === 3 && ad && ar) { const leg = J.at(J.F(a) + (ad === 2 ? Math.sign(df) : 0), J.R(a) + (ar === 2 ? Math.sign(dr) : 0)); if (g[leg]) return `마는 먼저 곧게 한 칸 가야 하는데, 그 길목(멱)에 ${J.jo(this.n(g[leg]), '이/가')} 있어 막혔어요.`; }
    if (t === 'b' && ad + ar === 5 && ad >= 2 && ar >= 2) return '상이 가는 길 중간에 기물이 있어 막혔어요. 상은 길이 모두 비어 있어야 해요.';
    if (t === 'c' && line) { if (!mid.length) return '포는 기물 하나를 넘어야 움직일 수 있어요. 사이에 넘을 기물이 없어요.'; if (mid.length > 1) return '포는 기물을 하나만 넘을 수 있어요.'; if (g[mid[0]].toLowerCase() === 'c') return '포는 포를 넘지 못해요.'; if (g[b] && g[b].toLowerCase() === 'c') return '포는 포를 잡지 못해요.'; }
    if (t === 'r' && line && mid.length) return `가는 길에 ${J.jo(this.n(g[mid[0]]), '이/가')} 있어 넘어갈 수 없어요.`;
    if (t === 'p') return (me === 'cho' ? dr < 0 : dr > 0) ? `${J.jo(n, '은/는')} 뒤로 갈 수 없어요.` : `${J.jo(n, '은/는')} 앞이나 옆으로 한 칸만 가요.`;
    if ((t === 'k' || t === 'a') && !J.palaceOf(b)) return `${J.jo(n, '은/는')} 궁성 밖으로 나갈 수 없어요.`;
    return `${J.jo(n, '은/는')} 그렇게 움직이지 못해요.`;
  },
  between(x, y, c) { const fx = J.F(x), rx = J.R(x), fy = J.F(y), ry = J.R(y), fc = J.F(c), rc = J.R(c); if (fx === fy && fc === fx) return (rc - rx) * (rc - ry) < 0; if (rx === ry && rc === rx) return (fc - fx) * (fc - fy) < 0; return false; },
  /* 조용한 수가 판에서 실제로 바꾸는 것: 포다리, 열린 길, 새로 겨누는 기물, 지킴, 막기. 모두 기물 길로 확인한 사실만 */
  facts(g, h, a, b, p, said) {
    const me = J.sideOf(p), op = J.other(me), n = this.n(p), t = p.toLowerCase(), out = [], N = (q, gr) => this.n((gr || h)[q]), home = me === 'cho' ? 1 : 10;
    const add = (w, t2, from, to) => out.push({ w, t: t2, from, to }), diff = (s, own) => { const o = new Set(J.reach(g, s, own)); return J.reach(h, s, own).filter((x) => !o.has(x)); };
    const mineSq = Object.keys(h).filter((s) => J.sideOf(h[s]) === me && s !== b), theirs = Object.keys(h).filter((s) => J.sideOf(h[s]) === op);
    const hit = (s, gr) => J.reach(gr, s).filter((x) => gr[x] && J.sideOf(gr[x]) !== J.sideOf(gr[s]));
    // 1. 내 포의 다리가 됨 / 내 기물의 길이 열림
    for (const s of mineSq) {
      const k = h[s].toLowerCase(), nw = diff(s); if (!nw.length) continue;
      const tg = nw.filter((x) => h[x] && J.sideOf(h[x]) === op && h[x].toLowerCase() !== 'k').sort((x, y) => this.val(h[y]) - this.val(h[x]))[0];
      if (k === 'c' && nw.some((x) => this.between(s, x, b))) {
        const mid = nw.find((x) => x[0] === 'e' && Math.abs(J.R(x) - home) <= 2 && s[0] !== 'e');
        if (tg && this.between(s, tg, b)) add(8, `${J.jo(n, '이/가')} 포의 다리가 되어, 포가 상대 ${J.jo(N(tg), '을/를')} 겨누게 돼요`, s, tg);
        else if (mid) add(7, `${J.jo(n, '이/가')} 포의 다리가 돼요. 이제 포가 ${n} 너머 가운데 줄로 건너갈 수 있어요(면포 준비)`, s, mid);
        else add(4, `${J.jo(n, '이/가')} 포의 다리가 되어 포가 넘어 다닐 길이 생겨요`, s, nw.find((x) => this.between(s, x, b)));
      } else if (k === 'r' && nw.some((x) => this.between(s, x, a) || x === a)) {
        if (tg) add(7, `${J.jo(n, '이/가')} 비켜서 차의 길이 열려요. 차가 상대 ${N(tg)}까지 겨눠요`, s, tg);
        else if (nw.length >= 3 && J.reach(h, s).length > J.reach(g, s).length) add(6, `차의 길이 열려요. 차가 갈 수 있는 칸이 ${J.reach(g, s).length}칸에서 ${J.reach(h, s).length}칸으로 늘어요`, s, nw[nw.length - 1]);
      } else if ((k === 'n' || k === 'b') && Math.abs(J.F(s) - J.F(a)) + Math.abs(J.R(s) - J.R(a)) <= 2 && !J.reach(g, s).length) add(5, `막혀 있던 ${N(s)}의 길이 풀려요`, s, nw[0]);
      else if (k === 'c' && tg) add(6, `${J.jo(n, '이/가')} 비켜서 포가 상대 ${J.jo(N(tg), '을/를')} 겨눠요`, s, tg);
    }
    // 2. 옮긴 기물이 새로 겨누는 상대 기물 (지켜지고 있어도 압박)
    const before = new Set(hit(a, g)), now = hit(b, h).filter((x) => !before.has(x) && h[x].toLowerCase() !== 'k' && !(said || '').includes('잡으려는')).sort((x, y) => this.val(h[y]) - this.val(h[x]));
    if (now.length && !/노려|노리/.test(said || '')) { const x = now[0], gd = this.guards(J.moveGrid(h, b + x), x, op), sup = J.attackers(h, b, me); add(this.val(h[x]) >= 5 ? 7 : 5, `${J.jo(n, '으로/로')} 상대 ${J.jo(N(x), '을/를')} 겨눠요. ${gd.length ? `지금은 상대 ${J.jo(N(gd[0]), '이/가')} 지키고 있어요. 상대는 그 기물을 계속 지켜야 해요` : '상대는 이 기물을 돌봐야 해요'}${sup.length && t === 'p' ? `. 뒤에서 내 ${J.jo(N(sup[0]), '이/가')} 받쳐 줘요` : ''}`, b, x); }
    // 3. 지킴: 상대가 겨누던 내 기물, 또는 지키는 기물이 없던 내 기물을 새로 지킴
    const guardNew = diff(b === a ? a : b, true); const gs = J.reach(h, b, true).filter((q) => h[q] && J.sideOf(h[q]) === me && h[q].toLowerCase() !== 'k' && !J.reach(g, a, true).includes(q));
    let best = null; for (const q of gs) { const hadDef = J.attackers(g, q, me).filter((x) => x !== a).length, thr = J.attackers(h, q, op).length; if (hadDef) continue; const w = (thr ? 6 : 3) + this.val(h[q]) / 10; if (!best || w > best.w) best = { w, q, thr }; }
    if (best && !/지켜요/.test(said || '')) add(best.w, best.thr ? `상대 ${J.jo(N(J.attackers(h, best.q, op)[0]), '이/가')} 겨누는 내 ${J.jo(N(best.q), '을/를')} ${J.jo(n, '으로/로')} 지켜요` : `지키는 기물이 없던 내 ${J.jo(N(best.q), '을/를')} ${J.jo(n, '이/가')} 지켜 줘요`, b, best.q);
    // 4. 막기: 상대 기물의 길이나 멱, 포다리를 끊음
    for (const s of theirs) {
      const k = h[s].toLowerCase(), o = J.reach(g, s), nw = new Set(J.reach(h, s)), lost = o.filter((x) => !nw.has(x) && x !== b); if (!lost.length && !(o.includes(b))) continue;
      const lostT = lost.filter((x) => g[x] && J.sideOf(g[x]) === me && x !== a).sort((x, y) => this.val(g[y]) - this.val(g[x]))[0];
      if (lostT && !/끊어요|구해요|막아|옮겨요/.test(said || '')) { const scr = k === 'c' && this.between(s, lostT, a); add(7, scr ? `상대 포의 다리 노릇을 하던 ${J.jo(n, '을/를')} 치워서, 포가 내 ${J.jo(N(lostT), '을/를')} 겨누지 못하게 해요` : `상대 ${N(s)}의 길을 막아 내 ${J.jo(N(lostT), '을/를')} 겨누지 못하게 해요`, null, null); }
      else if ((k === 'n' || k === 'b') && lost.length >= 2 && Math.abs(J.F(s) - J.F(b)) + Math.abs(J.R(s) - J.R(b)) <= (k === 'n' ? 1 : 3)) add(5, `상대 ${N(s)}의 멱(나가는 길목)을 막아요. 상대 ${J.jo(N(s), '이/가')} 갈 수 있는 칸이 ${o.length}칸에서 ${nw.size}칸으로 줄어요`, b, s);
      else if (k === 'c' && lost.length >= 3 && t !== 'c' && false) add(3, '', b, s);
    }
    // 5. 자리: 포의 가운데 줄, 차의 가로줄
    const ek = this.kingOf(h, op);
    if (t === 'c' && b[0] === 'e' && a[0] !== 'e' && Math.abs(J.R(b) - home) <= 2) add(4, ek && ek[0] === 'e' ? '포를 가운데 줄에 놓아요(면포). 같은 줄에 있는 상대 궁 쪽을 겨눠요' : '포를 가운데 줄에 놓아요(면포). 가운데 싸움에 힘을 보태요', null, null);
    if (t === 'r' && J.R(a) === home && J.R(b) !== home) { const row = J.reach(h, b).filter((x) => J.R(x) === J.R(b)).length; if (row >= 5) add(4, `차를 가로줄이 넓게 트인 곳으로 올려요. 여기서는 옆으로 ${row}칸을 한 번에 움직일 수 있어 어느 쪽 싸움에도 바로 갈 수 있어요`, null, null); }
    return out.sort((x, y) => y.w - x.w).filter((f, i, arr) => arr.findIndex((z) => z.t === f.t || (/포의 다리/.test(z.t) && /포의 다리/.test(f.t))) === i);
  },
  shape(g, h, a, b, p) {
    const t = p.toLowerCase(), me = J.sideOf(p), home = me === 'cho' ? 1 : 10, n = this.n(p);
    if (t === 'p') {
      if (J.R(a) === J.R(b)) {
        const rook = me === 'cho' ? 'R' : 'r', side = [-1, 1].some((d) => { const s = J.at(J.F(b) + d, J.R(b)); return s && h[s] === p; });
        const corner = J.at(J.F(a), home); const opens = h[corner] === rook && J.reach(h, corner).filter((s) => J.F(s) === J.F(a)).length >= 4;
        if (opens) return `${J.jo(n, '을/를')} 옆으로 비켜 차가 나갈 길을 열어요` + (side ? `. 옆 ${J.jo(n, '과/와')} 붙어 서로 지켜 줘요` : '');
        return side ? `${n} 둘을 나란히 붙여 서로 지키게 해요` : `${J.jo(n, '을/를')} 옆으로 옮겨 싸움이 벌어질 쪽에 힘을 모아요`;
      }
      return `${J.jo(n, '을/를')} 앞으로 밀어 자리를 넓혀요`;
    }
    if ((t === 'n' || t === 'b') && J.R(a) === home) return `첫 줄에 있던 ${J.jo(n, '을/를')} 싸움터로 내보내요`;
    if (t === 'k') return J.F(b) === 4 || J.R(b) === home ? '궁을 옮겨 더 안전한 자리를 잡아요' : '궁을 옆으로 옮겨요';
    if (t === 'a') { const k = Object.keys(h).find((q) => h[q] && h[q].toLowerCase() === 'k' && J.sideOf(h[q]) === me), near = k && Math.abs(J.F(k) - J.F(b)) <= 1 && Math.abs(J.R(k) - J.R(b)) <= 1; return near ? '사를 궁 곁에 붙여 궁성을 단단히 해요' : '사의 자리를 바꿔요'; }
    const m0 = J.reach(g, a).length, m1 = J.reach(h, b).length;
    if (t === 'c') { const far = Math.abs(J.R(b) - home) >= 6; if (far) return '포를 상대 진영 깊숙이 보내요. 뒤에서 상대 기물들을 겨눠 움직임을 묶어 두려는 뜻이에요'; }
    if (t === 'r') { const dir = me === 'cho' ? 1 : -1, deep = J.reach(h, b).some((q) => J.F(q) === J.F(b) && (J.R(q) - 5.5) * dir > 0 && (J.R(b) - 5.5) * dir < 0); return deep && J.F(a) !== J.F(b) ? '차를 앞이 트인 줄로 옮겨요. 이 줄을 따라 상대 진영까지 한 번에 들어갈 수 있어요' : '차를 다음에 쓸 줄로 옮겨요'; }
    if (Math.abs(J.F(b) - 4) < Math.abs(J.F(a) - 4)) return `${J.jo(n, '을/를')} 가운데 쪽으로 옮겨요. 가운데에 가까울수록 양쪽 싸움에 모두 닿아요`;
    if (m1 > m0 + 1) return `${J.jo(n, '을/를')} 길이 더 트인 자리로 옮겨요`;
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
    if (replyPv && replyPv[2]) { const m = J.push(f2, replyPv[1]); if (m && !J.isPass(replyPv[2])) { const c = J.grid(m)[J.split(replyPv[2])[1]]; if (c && J.sideOf(c) === J.stm(fen) && this.val(c) >= 3) return `이렇게 두면 상대가 ${J.jo(this.n(g[a]), '으로/로')} 노려 와서, 내 ${J.jo(this.n(c), '이/가')} 위험해져요.`; } }
    return null;
  },
  /* 수순에서 주고받는 기물 셈 (side 기준). 잡고 잡히는 것이 가라앉을 때까지 따라가고, 교환 도중에 수순이 끊기면 null */
  /* 예상 수순 n수 뒤의 모양에서, 수업에서 배운 눈으로 확인할 수 있는 것만 센다 */
  ends(fen, pv, side, n) {
    let f = fen; for (let i = 0; i < n; i++) { f = J.push(f, pv[i]); if (!f) return null; }
    const g = J.grid(f), home = side === 'cho' ? 1 : 10, o = { back: 0, box: 0, face: 0, nb: 0, r: 0, c: 0 };
    for (const sq in g) { const p = g[sq]; if (!p || J.sideOf(p) !== side) continue; const t = p.toLowerCase();
      if (t === 'n' || t === 'b') o.nb++; if (t === 'r') o.r++; if (t === 'c') o.c++;
      if ((t === 'n' || t === 'b') && J.R(sq) === home) o.back++;
      if (t === 'r' && J.R(sq) === home && (J.F(sq) === 0 || J.F(sq) === 8)) { const d = side === 'cho' ? 1 : -1; let k = 1, q; while ((q = J.at(J.F(sq), J.R(sq) + d * k)) && !g[q]) k++; if (q && k <= 3 && J.sideOf(g[q]) === side) o.box++; }
      if (t === 'c' && J.F(sq) === 4 && Math.abs(J.R(sq) - home) <= 2) o.face = 1; }
    return o;
  },
  /* 후보 수 Y가 AI의 수 X보다 왜 못한지(또는 같은지). 확인된 것만 말한다. X, Y = {move, pv, s} */
  async versus(fen, X, Y, tag, ok) {
    const out = [], arrows = [], me = J.stm(fen), fx = J.push(fen, X.move), fy = J.push(fen, Y.move), r = Y.pv[1] && !J.isPass(Y.pv[1]) ? Y.pv[1] : null, d = X.s - Y.s;
    const yx = this.whyX(fen, Y.move, d >= 60 ? null : Y.pv); out.push(`이 수가 하는 일: ${yx.text.replace(/ ?[^.]*보다 이 수가 더 크다고 본 거예요\./, '')}`);
    if (d <= 20) { out.push('AI의 수와 값이 거의 같아요. 이 수를 골랐어도 AI만큼 잘 둔 거예요. 좋은 수가 여럿인 장면에서는 무엇을 골라도 돼요.'); return { out, arrows }; }
    const pt = Math.max(0.5, Math.round(d / 25) / 2), n0 = out.length;
    const pun = r && this.punish(fen, Y.move, r, Y.pv.slice(1)), rx = r ? this.whyX(fy, r, Y.pv.slice(1), 'opp') : null;
    if (pun && d >= 100) out.push(pun); else if (rx && rx.solid) out.push(`이 수에는 상대가 이렇게 받아요(빨간 화살표): ${rx.text}`);
    if (r && (pun && d >= 100 || rx && rx.solid)) arrows.push({ from: J.split(r)[0], to: J.split(r)[1], k: 'bad' });
    if (r && d >= 60 && (pun && d >= 100 || rx && rx.solid && J.grid(fy)[J.split(r)[1]]) && J.split(r)[1] !== J.split(Y.move)[1]) {
      // 같은 응수가 AI의 수 뒤에도 통하는가
      const legal = J.info(fx).legal.includes(r) && J.grid(fx)[J.split(r)[0]] === J.grid(fy)[J.split(r)[0]];
      if (!legal) { /* 둘 수 없게 된 까닭이 AI의 수 덕인지 확인할 수 없으니 말하지 않는다 */ }
      else if (X.pv[1] !== r) { const a = await Eng.search({ fen: fx, depth: 10, movetime: 700, tag }), b = await Eng.search({ fen: fx, depth: 10, movetime: 700, moves: [r], tag }); if (!ok()) return null;
        const A = a && a.lines[0], B = b && b.lines[0];
        if (A && B && A.s - B.s >= 60 && B.pv[1] && !J.isPass(B.pv[1])) { const ax = this.whyX(J.push(fx, r), B.pv[1], B.pv.slice(1)); out.push('AI의 수를 둔 뒤에는 상대의 그 수가 통하지 않아요.' + (ax.solid ? ` 상대가 그래도 두면 내가 이렇게 받아요: ${ax.text}` : ' 두면 상대가 손해를 봐요.')); } } }
    const yS = this.settle(fen, Y.pv, me), xS = this.settle(fen, X.pv, me), tl = (q) => (q.won.length || q.lost.length ? `${q.lost.length ? J.jo(this.names(q.lost), '을/를') + ' 내주고 ' : ''}${q.won.length ? J.jo(this.names(q.won), '을/를') + ' 얻어요' : '얻는 것이 없어요'}` : '주고받는 기물이 없어요'), sg = (v) => (v > 0 ? '+' : '') + v;
    const told = yS && xS && xS.net > yS.net && d >= 60 && (xS.net - yS.net) * 50 >= d * 0.4;
    if (told) out.push(`두 수순을 끝까지 따라가면 여기서 갈려요. 이 수 쪽은 ${tl(yS)}(${sg(yS.net)}점). AI의 수 쪽은 ${tl(xS)}(${sg(xS.net)}점).`);
    if (out.length === n0 || d >= 40) { const sx = (await this.study(fen, X.move, X.pv, tag, '')).find((e) => /^다음 노림/.test(e.t)); if (!ok()) return null;
      if (sx) { const sy = (await this.study(fen, Y.move, Y.pv, tag, '')).find((e) => /^다음 노림/.test(e.t)); if (!ok()) return null;
        if (!sy && !yx.solid) out.push(`AI의 수에는 다음 노림이 있어요. ${sx.t.replace(/^다음 노림: /, '')} 이 수에는 그런 다음 노림이 없어서 상대가 마음 놓고 자기 할 일을 해요.`); } }
    const n = Math.min(6, X.pv.length, Y.pv.length) & ~1;
    if (n >= 4 && d < 150 && !(pun && d >= 100)) { const ex = this.ends(fen, X.pv, me, n), ey = this.ends(fen, Y.pv, me, n), ox = this.ends(fen, X.pv, J.other(me), n), oy = this.ends(fen, Y.pv, J.other(me), n), fs = [];
      const e0 = this.ends(fen, X.pv, me, 0);
      if (ex && ey && ox && oy && e0) {
        if (ex.back < ey.back && ex.nb === e0.nb && ey.nb === e0.nb) fs.push(`첫 줄에 남은 내 마·상이 AI의 수 쪽은 ${ex.back}개, 이 수 쪽은 ${ey.back}개예요. 기물을 먼저 내보낸 쪽이 싸움에 쓸 손이 많아요`);
        if (ex.box < ey.box && ex.r === e0.r && ey.r === e0.r) fs.push('이 수 쪽에서는 구석에 있는 내 차의 앞길이 아직 내 기물에 막혀 있고, AI의 수 쪽에서는 그 길이 열려 있어요');
        if (ex.face > ey.face && ex.c === ey.c) fs.push('AI의 수 쪽에서는 내 포가 이미 가운데 줄(면포)에 서 있고, 이 수 쪽에서는 아직이에요');
        if (ox.face < oy.face && ox.c === oy.c) fs.push('이 수 쪽에서는 상대가 벌써 면포를 세웠고, AI의 수 쪽에서는 아직 세우지 못했어요');
        if (fs.length) out.push(`AI가 예상하는 수순대로 ${n}수가 지난 모양을 견주면: ${fs.slice(0, 2).join('. ')}.`); } }
    let key = ''; { let f = fen; for (let k = 0; k < Math.min(8, Y.pv.length); k++) { const m = Y.pv[k]; if (J.isPass(m)) break; const gg = J.grid(f), c = gg[J.split(m)[1]]; if (k % 2 === 1 && c && this.val(c) >= 3) { key = `AI가 예상하는 수순에서는 ${k + 1}수째에 상대 ${J.jo(this.n(gg[J.split(m)[0]]), '이/가')} 내 ${J.jo(this.n(c), '을/를')} 잡아요. ‘이 수순 넘겨 보기’로 거기까지 따라가 보세요.`; break; } f = J.push(f, m); if (!f) break; const inf = J.info(f); if (inf.over) { if (k % 2 === 1) key = `AI가 예상하는 수순에서는 ${k + 1}수째에 외통을 당해요.`; break; } } }
    if (out.length === n0) out.push(d < 70 ? `기물 셈이나 당장의 노림으로는 차이가 드러나지 않아요. AI의 평가로 약 ${pt}점의 작은 차이이고, 실전에서는 이 수도 충분히 둘 수 있어요. 이런 장면은 정답이 하나가 아니에요.` : `당장 기물을 잃는 수는 아니에요. 다만 AI의 평가로 약 ${pt}점 차이가 나요. 아래 ‘이 수순 넘겨 보기’로 상대가 어떻게 판을 넓혀 가는지 따라가 보세요.`);
    else out.push(d >= 500 ? 'AI의 평가로는 아주 큰 차이예요.' : d >= 150 && !told && !(pun && d >= 100) ? `AI의 평가로는 약 ${pt}점 차이예요. ${key || '위에 적은 것만으로는 이 차이가 다 설명되지 않아요. ‘이 수순 넘겨 보기’로 몇 수 뒤에 무엇을 잃는지 직접 확인해 보세요.'}` : `AI의 평가로는 약 ${pt}점 차이예요.`);
    return { out, arrows };
  },
  settle(fen, pv, side, max) {
    let f = fen, quiet = 0; const won = [], lost = []; max = max || 10;
    for (let i = 0; i < Math.min(max, pv.length); i++) { const m = pv[i], c = J.isPass(m) ? null : J.grid(f)[J.split(m)[1]]; if (c) { (J.sideOf(c) === side ? lost : won).push(c); quiet = 0; } else if (++quiet >= 2 && i >= 1) break; f = J.push(f, m); if (!f) return null; if (i === Math.min(max, pv.length) - 1 && c) return null; }
    const v = (a) => a.reduce((x, p) => x + this.val(p), 0); return { won, lost, net: v(won) - v(lost) };
  },
  swing(fen, pv, n, side) { const r = this.settle(fen, pv, side, n); return r ? r.net : 0; },
  names(ps) { const c = {}; ps.forEach((p) => { const k = p.toLowerCase() === 'p' ? p : p.toLowerCase(); c[k] = (c[k] || 0) + 1; }); return Object.keys(c).sort((a, b) => this.val(b) - this.val(a)).map((k) => ({ r: '차', c: '포', n: '마', b: '상', a: '사', p: '병', P: '졸' })[k] + (c[k] > 1 ? ' ' + c[k] + '개' : '')).join(', '); },
  /* 엔진으로 확인하는 것: 이 수 다음의 노림(상대가 쉬면 생기는 일). 교환이 끝까지 확인될 때만 말한다 */
  async study(fen, uci, pv, tag, said) {
    const out = []; if (!Eng.ready || J.isPass(uci)) return out; const me = J.stm(fen), nf = J.push(fen, uci); if (!nf || J.info(nf).over || J.info(nf).bikjang) return out;
    const f1 = J.flip(nf);
    if (f1 && !/외통|잡으려는|노려요|노리게|잡을 수 있어요|다만 옮긴/.test(said || '')) {
      const x = await Eng.search({ fen: f1, depth: 10, movetime: 600, tag }), L = x && x.lines[0];
      if (L && L.pv.length) { const m = L.pv[0], g = J.grid(f1), c = J.isPass(m) ? null : g[J.split(m)[1]], who = this.n(g[J.split(m)[0]]), st = this.settle(f1, L.pv, me), ar = { from: J.split(m)[0], to: J.split(m)[1] };
        if (L.mate > 0 && L.mate <= 3) out.push(Object.assign({ t: `다음 노림: 상대가 다른 데 두면 ${L.mate === 1 ? '바로' : L.mate + '수 만에'} 외통을 낼 수 있어요.` }, ar));
        else if (c && st && st.net >= 2 && !this.freeCaptures(J.grid(fen), me).some((k) => k.to === ar.to)) out.push(Object.assign({ t: `다음 노림: 상대가 다른 데 두면 ${J.jo(who, '으로/로')} 상대 ${J.jo(this.n(c), '을/를')} 잡아요. ${st.lost.length ? '주고받아도 ' : ''}${st.net}점 이득이에요.` }, ar)); }
    }
    const f0 = J.flip(fen);
    if (f0 && !/외통/.test(said || '')) { const x = await Eng.search({ fen: f0, depth: 9, movetime: 400, tag }), L = x && x.lines[0]; if (L && L.mate > 1 && L.mate <= 3) { const y = await Eng.search({ fen: nf, depth: 9, movetime: 400, tag }), K = y && y.lines[0]; if (K && !(K.mate > 0)) out.push({ t: `이 수를 두지 않았다면 상대가 ${L.mate}수 만에 외통을 노릴 수 있었어요. 그 길을 미리 막은 수예요.`, from: J.split(L.pv[0])[0], to: J.split(L.pv[0])[1], k: 'bad' }); } }
    return out;
  },
  /* 내 수 뒤에도 걸려 있는 내 기물(옮긴 기물 말고)을 상대가 정말 잡으면 어떻게 되는지. 엔진 수순에서 교환이 끝난 것만 셈한다 */
  async ifTaken(fen, uci, tag) {
    if (J.isPass(uci) || !Eng.ready) return null; const me = J.stm(fen), op = J.other(me), after = J.push(fen, uci); if (!after || J.info(after).over) return null;
    const h = J.grid(after), b = J.split(uci)[1], legal = J.info(after).legal, fc = this.freeCaptures(h, op).filter((c) => c.to !== b && legal.includes(c.from + c.to) && this.val(h[c.to]) >= 3)[0]; if (!fc) return null;
    const cap = fc.from + fc.to, f2 = J.push(after, cap); if (!f2) return null; const an = this.n(h[fc.from]), vn = this.n(h[fc.to]), head = `걸려 있는 내 ${J.jo(vn, '을/를')} 상대가 ${J.jo(an, '으로/로')} 정말 잡으면`;
    if (J.info(f2).over) return null;
    const x = await Eng.search({ fen: f2, depth: 10, movetime: 900, tag }), L = x && x.lines[0]; if (!L || !L.pv.length || J.isPass(L.pv[0])) return null;
    const m0 = L.pv[0], g2 = J.grid(f2), by = this.n(g2[J.split(m0)[0]]), c0 = g2[J.split(m0)[1]], ar = { from: J.split(m0)[0], to: J.split(m0)[1], k: 'good' }, bad = { from: fc.from, to: fc.to, k: 'bad' };
    if (L.mate > 0 && L.mate <= 3) return { t: `${head}, 내가 ${L.mate === 1 ? '바로' : L.mate + '수 만에'} 외통을 낼 수 있어요. 그래서 상대는 잡지 못해요.`, arrows: [bad, ar] };
    const st = this.settle(after, [cap].concat(L.pv), me); if (!st || st.net < 0) return null; // 손해로 보이는 셈은 수순이 덜 끝났을 수 있어 말하지 않는다
    const what = c0 ? `내 ${J.jo(by, '이/가')} 상대 ${J.jo(this.n(c0), '을/를')} 잡아요` : J.info(J.push(f2, m0) || f2).check ? `내 ${J.jo(by, '이/가')} 장군을 불러요` : null; if (!what) return null;
    const sum = `그 뒤 수순을 끝까지 따라가면 나는 ${J.jo(this.names(st.lost), '을/를')} 내주고 ${st.won.length ? J.jo(this.names(st.won), '을/를') + ' 얻어요' : '얻는 것이 없어요'}`;
    return { t: `${head}, ${what}. ${sum}(${st.net > 0 ? '+' : ''}${st.net}점). ` + (st.net > 0 ? '잡는 쪽이 손해라서 상대는 쉽게 잡지 못해요. 걸린 기물을 그대로 둘 수 있는 까닭이에요.' : st.net === 0 ? '서로 같은 값을 주고받으니 급히 피하지 않아도 돼요.' : '셈으로는 손해예요. 그래도 AI는 다른 수들이 이보다 더 나쁘다고 봤어요. ‘다른 후보와 견주기’에서 확인해 보세요.'), arrows: [bad, ar] };
  },
  /* 깊은 이유(엔진 사용): 옮긴 기물이 잡힐 것처럼 보일 때, 상대가 정말 잡으면 어떻게 되는지 */
  async deep(fen, uci, tag) {
    const out = []; if (J.isPass(uci) || !Eng.ready) return out; const g = J.grid(fen), [a, b] = J.split(uci), me = J.stm(fen), op = J.other(me), after = J.push(fen, uci); if (!after || J.info(after).over) return out;
    const h = J.grid(after), cap = g[b], n = this.n(h[b]), pseudo = J.attackers(h, b, op); if (!pseudo.length) return out;
    const re = J.info(after).legal.filter((m) => J.split(m)[1] === b && !J.isPass(m));
    if (!re.length) { const ia = J.info(after); out.push(ia.bikjang ? `상대 ${J.jo(this.n(h[pseudo[0]]), '이/가')} ${J.jo(n, '을/를')} 잡을 수 있어 보이지만, 빅장이 걸려 있어 상대는 빅장부터 풀어야 해요. 그래서 잡을 틈이 없어요.` : ia.check ? `상대 ${J.jo(this.n(h[pseudo[0]]), '이/가')} ${J.jo(n, '을/를')} 잡을 수 있어 보이지만, 장군부터 막아야 해서 잡을 틈이 없어요.` : `상대 ${J.jo(this.n(h[pseudo[0]]), '이/가')} ${J.jo(n, '을/를')} 잡을 수 있어 보이지만, 그 기물이 움직이면 자기 궁이 장군에 걸려서 잡지 못해요(묶임).`); return out; }
    re.sort((x, y) => this.val(h[J.split(x)[0]]) - this.val(h[J.split(y)[0]])); const r = re[0], rn = this.n(h[J.split(r)[0]]), f2 = J.push(after, r);
    const x = await Eng.search({ fen: f2, depth: 9, movetime: 800, tag }); const L = x && x.lines[0]; if (!L) return out;
    const lost = this.val(h[b]), got = this.val(cap), head = `상대가 ${J.jo(rn, '으로/로')} ${J.jo(n, '을/를')} 잡으면`;
    if (L.mate === 1) { out.push(`${head} 바로 외통이 나와요. 그래서 잡지 못해요.`); return out; } if (L.mate > 0) return out;
    // 상대가 잡은 바로 다음 내 수로 되잡는 것만 셈한다
    const m0 = L.pv[0], c0 = m0 && !J.isPass(m0) ? J.grid(f2)[J.split(m0)[1]] : null;
    if (c0) { const by = this.n(J.grid(f2)[J.split(m0)[0]]), tot = got + this.val(c0) - lost; if (tot > 0) out.push(`${head}, 내 ${J.jo(by, '이/가')} 상대 ${J.jo(this.n(c0), '을/를')} 잡아요. ${got ? `먼저 얻은 ${got}점에 ${this.val(c0)}점을 더 얻고` : `${this.val(c0)}점을 얻고`} ${lost}점을 내주니 ${tot}점 이득이에요.`); else if (tot === 0) out.push(J.split(m0)[1] === b ? `${head}, 내 ${J.jo(by, '이/가')} 상대 ${J.jo(this.n(c0), '을/를')} 되잡아 같은 값끼리 맞바꾸게 돼요.` : `${head}, 나는 ${J.jo(by, '으로/로')} 다른 곳의 상대 ${J.jo(this.n(c0), '을/를')} 잡아 셈을 맞춰요.`); }
    if (!out.length && !c0) { const st = this.settle(after, [r].concat(L.pv), me); if (st && (st.won.length || got)) { const net = st.net + got; out.push(`${head}, 이어지는 교환에서 ${st.won.length ? J.jo(this.names(st.won), '을/를') + ' 얻고 ' : ''}${J.jo(this.names(st.lost), '을/를')} 내줘요. ${got ? `처음 잡은 것까지 ` : ''}셈하면 ${net > 0 ? net + '점 이득' : net < 0 ? -net + '점 손해예요. 그래도 AI가 이 수를 고른 것은 다른 수들이 이보다 더 나쁘기 때문이에요. ‘다른 후보와 견주기’에서 확인해 보세요' : '같은 값'}${net < 0 ? '' : '이에요'}.`); } }
    else if (!out.length && got > lost) out.push(`${head} ${got}점을 얻고 ${lost}점을 내주는 셈이라 그래도 이득이에요.`);
    else if (!out.length && got && got === lost) out.push(`${head} ${got}점씩 맞바꾸게 돼요.`);
    return out;
  },
};
