/* 학습 기록 (이 브라우저에만 저장) + 간격 반복(라이트너 상자) + 문제 고르기 */
'use strict';
const Store = {
  KEY: 'janggi-study-2',
  d: { v: 2, start: null, rating: 600, lessons: {}, srs: {}, seen: {}, days: {}, games: [], level: 1, wins: {}, game: null, ai: null, aiLog: [], set: { pieces: 'both', coords: false, sound: true, coach: 'full' } },
  load() { try { const x = JSON.parse(localStorage.getItem(this.KEY) || 'null'); if (x && x.v === 2) { const s = Object.assign({}, this.d.set, x.set); Object.assign(this.d, x); this.d.set = s; } } catch (e) { /* 저장소를 못 쓰면 이번만 기억 */ } },
  save() { try { localStorage.setItem(this.KEY, JSON.stringify(this.d)); } catch (e) { /* 무시 */ } },
  today(off) { const t = new Date(Date.now() + (off || 0) * 864e5); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; },
  mark(kind) { const t = this.today(), o = this.d.days[t] || (this.d.days[t] = {}); o[kind] = (o[kind] || 0) + 1; this.save(); },
  did(kind) { const o = this.d.days[this.today()]; return (o && o[kind]) || 0; },
  /* 복습 간격(일): 틀리면 처음부터, 맞히면 다음 상자로 */
  GAP: [0, 1, 3, 7, 21, 60],
  due() { const t = this.today(); return Object.keys(this.d.srs).filter((k) => this.d.srs[k].due <= t); },
  miss(id, own) { const o = this.d.srs[id] || {}; this.d.srs[id] = Object.assign(o, own ? { own } : {}, { box: 0, due: this.today(1) }); this.save(); },
  /* 복습에서 도움 없이 맞힘 */
  hit(id) { const o = this.d.srs[id]; if (!o) return; o.box++; if (o.box >= this.GAP.length) delete this.d.srs[id]; else o.due = this.today(this.GAP[o.box]); this.save(); },
  rate(diff, ok) { const e = 1 / (1 + 10 ** ((diff - this.d.rating) / 400)); this.d.rating = Math.round(Math.max(300, Math.min(2200, this.d.rating + 36 * ((ok ? 1 : 0) - e)))); this.save(); },
  aiRate() { const L = this.d.aiLog || []; return L.length >= 5 ? Math.round(L.filter((x) => x === 2).length * 100 / L.length) : null; },
  puzzle(id) { const o = this.d.srs[id]; return o && o.own ? Object.assign({ id }, o.own) : PUZZLES.find((p) => p.id === id); },
  /* 문제 종류마다 먼저 배워야 하는 수업. 마쳤거나 건너뛴 수업의 종류만 섞어 낸다 */
  NEED: { free: 'free', trade: 'free', def: 'escape', m1: 'mate1', fork: 'fork', chk: 'chk', plan: 'chk', deep: 'chk', m2: 'mate2', m3: 'mate2' },
  open() { return Object.keys(this.NEED).filter((t) => this.d.lessons[this.NEED[t]]); },
  choose(n, types, near) {
    const hard = !types && this.d.rating >= 1400; if (!types) types = this.open().concat(hard && !this.open().includes('deep') ? ['deep'] : []); // 고급 실력이면 깊은 수읽기 문제를 종류 제한 없이 낸다
    const base = near == null ? this.d.rating - 60 : near;
    const pool = PUZZLES.filter((p) => (!types || types.includes(p.t)) && !this.d.srs[p.id]);
    const w = pool.map((p) => ({ p, c: Math.abs(p.d - base) + (this.d.seen[p.id] || 0) * 400 + Math.random() * 90 })).sort((a, b) => a.c - b.c);
    const out = [], cnt = {}; const cap = hard || (types && types.length === 1) ? n : Math.ceil(n / 3);
    for (const { p } of w) { if (out.length >= n) break; if ((cnt[p.t] || 0) >= cap) continue; cnt[p.t] = (cnt[p.t] || 0) + 1; out.push(p); }
    for (const { p } of w) { if (out.length >= n) break; if (!out.includes(p)) out.push(p); }
    return out;
  },
};
