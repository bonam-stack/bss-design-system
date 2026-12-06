// node confirm/cfshots.js theme [w h] (confirm/out을 127.0.0.1:8767로 열어 둔 채) → confirm/shots/ 화면 p1~p5 × s7 · s8 스크린샷(cs-<s>-<theme>-<k>.png), 이동 막대 숨김 없이
const { chromium } = require('playwright');
require('fs').mkdirSync(__dirname + '/shots', { recursive: true });
const TH = process.argv[2] || 'light', W = +(process.argv[3] || 1600), H = +(process.argv[4] || 1000), L = __dirname;
(async () => {
  const b = await chromium.launch(); const errs = [];
  for (const s of ['s7', 's8']) for (const k of [1, 2, 3, 4, 5]) {
    const c = await b.newContext({ viewport: { width: W, height: H } });
    await c.addInitScript(t => { try { localStorage.setItem('sbstudio-theme', t); } catch (e) {} }, TH);
    const p = await c.newPage(); p.on('pageerror', e => errs.push(s + k + ' ' + e.message.slice(0, 100)));
    await p.goto(`http://127.0.0.1:8767/${s}.html#p${k}`); await p.waitForTimeout(k === 1 ? 2500 : 6500);
    const cov = await p.evaluate(() => !!document.getElementById('cf-cover'));
    await p.screenshot({ path: `${L}/shots/cs-${s}-${TH}-${k}.png` });
    if (cov) errs.push(s + k + ' cover still');
    await c.close();
  }
  console.log('done', errs.length ? errs : 0); await b.close();
})();
