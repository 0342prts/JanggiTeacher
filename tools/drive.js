// 화면을 사람처럼 조작해 보는 도구 (점검용). 먼저: node tools/drive.js start [mobile]
// 이후: node tools/drive.js <명령> ...  — 명령은 차례로 실행되고, 끝나면 화면 글과 스크린샷(/tmp/shot.png)을 남긴다.
//   goto <hash|url> | click "<보이는 글자>" | tap <칸 e2> | drag <칸> <칸> | key <Enter> | wait <ms> | shot <파일>
const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => {
  const a = process.argv.slice(2), PORT = process.env.DRIVE_PORT || 9333;
  if (a[0] === 'start') {
    const mob = a[1] === 'mobile'; const c = spawn('/opt/pw-browsers/chromium', ['--headless=new', '--no-sandbox', '--remote-debugging-port=' + PORT, `--window-size=${mob ? '390,844' : '1280,800'}`, '--user-data-dir=/tmp/drive-' + Date.now(), 'http://localhost:8765/'], { detached: true, stdio: 'ignore' }); c.unref(); console.log('started', c.pid); return;
  }
  const b = await chromium.connectOverCDP('http://localhost:' + PORT); const p = b.contexts()[0].pages()[0]; let shot = '/tmp/shot' + PORT + '.png';
  const pt = async (sq) => p.evaluate((q) => { const bd = App.stage.board, [x, y] = bd.xy(q), m = bd.svg.getScreenCTM(); const d = new DOMPoint(x, y).matrixTransform(m); return [d.x, d.y]; }, sq);
  for (let i = 0; i < a.length; i++) {
    const c = a[i];
    try {
      if (c === 'goto') { const u = a[++i]; await p.goto(u.startsWith('http') ? u : 'http://localhost:8765/' + (u.endsWith('.html') ? u : '#' + u)); }
      else if (c === 'click') await p.getByText(a[++i], { exact: false }).first().click({ timeout: 4000 });
      else if (c === 'tap') { const [x, y] = await pt(a[++i]); await p.mouse.click(x, y); }
      else if (c === 'drag') { const [x, y] = await pt(a[++i]), [u, v] = await pt(a[++i]); await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move((x + u) / 2, (y + v) / 2, { steps: 4 }); await p.mouse.move(u, v, { steps: 4 }); await p.mouse.up(); }
      else if (c === 'key') await p.keyboard.press(a[++i]); else if (c === 'wait') await p.waitForTimeout(+a[++i]); else if (c === 'shot') shot = a[++i];
      await p.waitForTimeout(350);
    } catch (e) { console.log('! 실패:', c, a[i], String(e.message).split('\n')[0]); }
  }
  await p.screenshot({ path: shot }); console.log((await p.evaluate(() => [...document.querySelectorAll('.panel, .page, .welcome section, .sidecol')].map((e) => e.innerText).join('\n'))).replace(/\n{2,}/g, '\n').slice(0, 1500)); console.log('[스크린샷]', shot); await b.close();
})();
