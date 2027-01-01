// node tools/gen-run-tac.js <초> <시드> <출력.json> — serve.py가 8765에서 돌고 있어야 함
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const [sec, seed, out] = [+process.argv[2], +process.argv[3], process.argv[4]];
  const b = await chromium.launch();
  const res = await Promise.all([0, 1, 2, 3].map(async (i) => {
    const p = await (await b.newContext()).newPage(); await p.goto('http://localhost:8765/tools/gen.html'); await p.waitForFunction(() => window.ffReady);
    await p.addScriptTag({ url: 'tools/gen-tac.js' }); return p.evaluate(([ms, s, k]) => genTac(ms, s, k), [sec * 1000, seed * 100 + i * 7919 + 1, i % 2 ? 'mate' : 'tac']);
  }));
  const all = res.flat(); fs.writeFileSync(out, JSON.stringify(all)); const c = {}; all.forEach((x) => { c[x.t] = (c[x.t] || 0) + 1; }); console.log(c); await b.close();
})();
