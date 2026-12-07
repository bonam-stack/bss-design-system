// 대표 이미지: confirm/out을 127.0.0.1:8767로 열어 둔 채 node confirm/thumbs.js → out/s7-2.jpg · s8-2.jpg (02 SB 미리보기/수정 · 1600×1000 · 라이트)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const s of ['s7', 's8']) {
    const c = await b.newContext({ viewport: { width: 1600, height: 1000 } });
    await c.addInitScript(() => { try { localStorage.setItem('sbstudio-theme', 'light'); } catch (e) {} });
    const p = await c.newPage(); await p.goto(`http://127.0.0.1:8767/${s}.html#p2`); await p.waitForTimeout(9000);
    await p.addStyleTag({ content: '#cf-nav#cf-nav#cf-nav{display:none!important}' }); /* cf-style이 #cf-nav#cf-nav{display:flex!important}라 한 단계 더 높게 */ await p.waitForTimeout(200);
    await p.screenshot({ path: `${__dirname}/out/${s}-2.jpg`, type: 'jpeg', quality: 82 });
    await c.close();
  }
  await b.close(); console.log('ok');
})();
