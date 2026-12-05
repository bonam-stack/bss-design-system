// node ds/_devgone.js <url> <tag> [theme] → 주소 끝(없음 · #dev · #dev/5 · #dev/59)마다 처음 열기: 오류 · 대문 · 개발용 목록 · GNB(시작 뒤)
const { chromium } = require('playwright');
const [U, TAG, TH = 'light'] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch();
  for (const h of ['', '#dev', '#dev/5', '#dev/59']) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(t => { try { if (!sessionStorage.getItem('x')) { localStorage.setItem('sbstudio-theme', t); sessionStorage.setItem('x', '1'); } } catch (e) { } }, TH);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push((e.stack || e.message).split('\n').slice(0, 2).join(' ⏎ ').slice(0, 260)));
    await p.goto(U + h); await p.waitForTimeout(3500);
    const st = () => p.evaluate(() => {
      const vis = e => { if (!e) return false; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden') return false; } return true; };
      const hd = document.querySelector('header.top');
      return { gate: vis(document.getElementById('mk-gate')), devList: !!document.querySelector('.mk-dv-box, #mk-dv, .mk-dv-btn') && [...document.querySelectorAll('.mk-dv-box, #mk-dv, .mk-dv-btn')].some(vis), devText: document.body.innerText.includes('개발용 화면 목록'), gnb: hd ? [...hd.querySelectorAll('button')].filter(vis).map(e => (e.textContent.trim() || e.getAttribute('aria-label') || '?').replace(/\s+/g, '').slice(0, 5)).join('|') : 'none' };
    });
    const a = await st();
    await p.click('[data-gate-go="bss"]', { timeout: 3000 }).catch(() => { });
    await p.waitForTimeout(1500);
    const c = await st();
    console.log(TAG, (h || '(없음)').padEnd(7), 'open', JSON.stringify(a), '\n         after start gnb', c.gnb, 'devText', c.devText, '| errors', errs.length, errs.slice(0, 2).join(' ;; '));
    await p.screenshot({ path: `ds/pix/dg-${TAG}-${(h || 'none').replace(/[#/]/g, '_')}.png` });
    await ctx.close();
  }
  await b.close();
})();
