// 단순 확인: 게시본 첫 화면(대문 → 스튜디오) 에러 수만
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('http://127.0.0.1:8765/sian6/wrapped/index.html'); await p.waitForTimeout(2000);
  const g = p.locator('[data-gate-go="bss"]').first(); if (await g.count() && await g.isVisible()) { await g.click(); await p.waitForTimeout(1500); }
  console.log('페이지 에러', errs.length, errs.join(' ;; ')); await b.close();
})();
