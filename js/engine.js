/* Fairy-Stockfish(WebAssembly) 감싸기. 한 번에 한 탐색만 돌고 나머지는 줄을 선다. */
'use strict';
const Eng = {
  sf: null, ready: false, failed: false, active: null, queue: [], opt: {}, waiter: null, boot: null,
  net: 'janggi-9991472750de.nnue',
  start(threads, hash) { if (!this.boot) this.boot = this._start(threads, hash).catch((e) => { this.failed = String(e); }); return this.boot; },
  async _start(threads, hash) {
    if (!self.crossOriginIsolated) throw new Error('not-isolated');
    this.sf = await Stockfish();
    this.sf.addMessageListener((l) => { if (this.active) this.active.onLine(l); else if (this.waiter) this.waiter(l); });
    const r = await fetch('nnue/' + this.net); if (!r.ok) throw new Error('nnue ' + r.status);
    this.sf.FS.writeFile('/' + this.net, new Uint8Array(await r.arrayBuffer()));
    await this.wait('uci', 'uciok');
    for (const [k, v] of [['UCI_Variant', 'janggi'], ['Use NNUE', 'true'], ['EvalFile', this.net], ['Threads', threads], ['Hash', hash]]) this.send(`setoption name ${k} value ${v}`);
    await this.wait('isready', 'readyok');
    this.ready = true; this.pump();
  },
  send(c) { this.sf.postMessage(c); },
  wait(cmd, until) { return new Promise((ok) => { this.waiter = (l) => { if (l === until) { this.waiter = null; ok(); } }; this.send(cmd); }); },
  /* req: {fen, depth, movetime, multipv, skill, moves:[...], tag} → {best, depth, lines:[{move,pv,s,cho,mate}]} 또는 null(취소) */
  search(req) {
    if (this.failed) return Promise.resolve(null);
    return new Promise((resolve) => { this.queue.push(Object.assign({}, req, { resolve })); this.pump(); });
  },
  pump() {
    if (this.active || !this.ready) return;
    const job = this.queue.shift(); if (!job) return;
    this.active = job; const infos = new Map(); let depth = 0;
    const set = (k, v) => { if (this.opt[k] !== v) { this.send(`setoption name ${k} value ${v}`); this.opt[k] = v; } };
    set('MultiPV', job.multipv || 1); set('Skill Level', job.skill == null ? 20 : job.skill);
    job.onLine = (l) => {
      if (l.startsWith('info') && l.includes(' pv ')) {
        const m = this.parse(l); if (m.bound || !m.pv.length) return;
        const old = infos.get(m.pv[0]);
        if (!old || m.depth >= old.depth) infos.set(m.pv[0], m);
        depth = Math.max(depth, m.depth);
      } else if (l.startsWith('bestmove')) {
        this.active = null;
        const best = l.split(' ')[1];
        job.resolve(job.dead ? null : this.result(job.fen, infos, best, depth, job.multipv || 1)); this.pump();
      }
    };
    this.send('position fen ' + job.fen);
    this.send('go' + (job.depth ? ' depth ' + job.depth : '') + (job.movetime ? ' movetime ' + job.movetime : '') + (job.moves ? ' searchmoves ' + job.moves.join(' ') : ''));
  },
  parse(l) {
    const t = l.split(' '), m = { depth: 0, pv: [] };
    for (let i = 1; i < t.length; i++) {
      if (t[i] === 'depth') m.depth = +t[++i];
      else if (t[i] === 'score') { const k = t[++i], v = +t[++i]; m.mate = k === 'mate' ? v : null; m.s = k === 'mate' ? (v > 0 ? 10000 - v : -10000 - v) : v; if (/bound$/.test(t[i + 1])) m.bound = t[++i]; }
      else if (t[i] === 'pv') { m.pv = t.slice(i + 1); break; }
    }
    return m;
  },
  result(fen, infos, best, depth, n) {
    const sg = fen.split(' ')[1] === 'w' ? 1 : -1;
    const lines = [...infos.values()].filter((x) => x.depth >= depth - 1).sort((a, b) => (b.pv[0] === best) - (a.pv[0] === best) || b.s - a.s).slice(0, n)
      .map((x) => ({ move: x.pv[0], pv: x.pv, s: x.s, cho: x.s * sg, mate: x.mate }));
    return { best: best === '(none)' ? null : best, depth, lines };
  },
  cancel(tag) {
    this.queue = this.queue.filter((j) => { if (!tag || j.tag === tag) { j.resolve(null); return false; } return true; });
    if (this.active && (!tag || this.active.tag === tag)) { this.active.dead = true; this.send('stop'); }
  },
};
