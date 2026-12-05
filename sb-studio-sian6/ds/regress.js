// 회귀 점검(v42~v45): python3 ds/srv.py node ds/regress.js [폭,폭…] — 기본 1600,1280,1024,900,390 × 라이트 · 다크
// 폭 × 테마별로 SB 열기 → 두 보기 전환 → 디스크립션 고정/띄움 → UI 교체 → 저장 전 묶음 · 펼침 · 항목 이동 · 되돌리기
//           → 확대 · 에이전트 → 내보내기 메뉴 → GNB 메뉴 화면들 → 다시 스토리보드 → 계정 메뉴 다크 모드(DS Switch). 페이지 오류 · 콘솔 오류 수집
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/' + (process.env.OUTD || 'sian' + (process.env.SIAN || '6')) + '/wrapped/index.html'; // 시안 7: SIAN=7 python3 ds/srv.py node ds/regress.js
(async () => { const b = await chromium.launch(); let total = 0;
  for (const W of (process.argv[2] || '1600,1280,1024,900,390').split(',').map(Number)) for (const TH of ['light', 'dark']) {
    const c = await b.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1 });
    await c.addInitScript(t => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('sbstudio-theme', t); localStorage.setItem('s4-nods', 'off'); sessionStorage.setItem('x', '1'); } } catch (e) {} }, TH);
    const p = await c.newPage(); const errs = [], log = [];
    p.on('pageerror', e => errs.push('page: ' + e.message.slice(0, 140))); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text().slice(0, 140)));
    const step = async (name, fn) => { try { await fn(); log.push(name + ' ✓'); } catch (e) { log.push(name + ' ✗ ' + String(e.message).split('\n')[0].slice(0, 90)); } };
    const jsClick = (sel) => p.evaluate(s => { const x = document.querySelector(s); if (!x) throw new Error('없음 ' + s); x.click(); }, sel);
    await p.goto(U); await p.waitForSelector('[data-gate-go="bss"]', { state: 'visible' }); await p.click('[data-gate-go="bss"]'); await p.waitForTimeout(900);
    const openDrawer = async () => { if (W < 768) { await p.locator('header.top button[aria-label="메뉴"]').nth(1).click(); await p.waitForTimeout(500); } };
    await openDrawer();
    await step('SB 열기', async () => { await p.locator('#mk-sb-tree .mk-sbl', { hasText: '선후불카드' }).first().click(); await p.waitForTimeout(1300); });
    if (W >= 768 && W < 1024) await p.evaluate(() => { const x = document.querySelector('#mk-ch .mk-ch-x'); x && x.click(); });
    await step('캔버스 ↔ 화면별', async () => { await jsClick('#vw-b [data-cv-view="all"]'); await p.waitForTimeout(700); await jsClick('#vw-b [data-cv-view="one"]'); await p.waitForTimeout(700); });
    await step('디스크립션 고정 ↔ 띄움', async () => { await jsClick('#vw-b .vw-r .dsc-mode'); await p.waitForTimeout(400); await jsClick('#vw-b .vw-r .dsc-mode'); await p.waitForTimeout(400); });
    await step('UI 교체 1건', async () => { await jsClick('#vw-b .screen [data-act="swap-open"]'); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('#swp [data-act="swap-pick"]')[1].click()); await p.waitForTimeout(500); await p.evaluate(() => { const x = document.querySelector('#swp [data-act="swap-close"]'); x && x.click(); }); await p.waitForTimeout(400);
      const ok = await p.evaluate(() => { const g = document.querySelector('#viewer > header.vw-top > .sb-chg'); return g && g.getClientRects().length && /UI 변경 1건/.test(g.textContent); }); if (!ok) throw new Error('머리 묶음 없음'); });
    await step('펼침 · 항목 이동', async () => { await jsClick('.sb-chg [data-sbc="list"]'); await p.waitForTimeout(300); await jsClick('.sb-chg__go'); await p.waitForTimeout(900);
      const r = await p.evaluate(() => { const q = document.querySelector('.sb-chg__pop').getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth + 0.5; }); if (!r) throw new Error('펼침 창이 화면 밖'); });
    await step('캔버스에서 묶음', async () => { await jsClick('#vw-b [data-cv-view="all"]'); await p.waitForTimeout(700); const ok = await p.evaluate(() => !!document.querySelector('#viewer > header.vw-top > .sb-chg')); if (!ok) throw new Error('캔버스에서 묶음 없음'); await jsClick('#vw-b [data-cv-view="one"]'); await p.waitForTimeout(700); });
    await step('항목 되돌리기', async () => { await jsClick('.sb-chg [data-sbc="list"]'); await p.waitForTimeout(300); await jsClick('.sb-chg__undo'); await p.waitForTimeout(1500); const n = await p.evaluate(() => !!document.querySelector('.sb-chg')); if (n) throw new Error('되돌린 뒤에도 묶음 남음'); });
    await step('확대 · 에이전트(SB 화면 ✦)', async () => { await jsClick('#vw-max'); await p.waitForTimeout(700);
      if (await p.evaluate(() => !!document.querySelector('#mk-gr-ag'))) throw new Error('GNB 에이전트 단추가 남아 있음(v44에 삭제)');
      if (W >= 768) { await p.evaluate(() => { if (!document.getElementById('shell').classList.contains('mk-cx')) document.dispatchEvent(new CustomEvent('mk:chat', { detail: false })); }); await p.waitForTimeout(400); }
      const fab = p.locator('#viewer .sb-fab--ai'); if (!(await fab.isVisible())) throw new Error('SB 화면 ✦가 안 보임');
      await fab.click(); await p.waitForTimeout(800);
      const chatOn = await p.evaluate(() => { const v = document.querySelector('#view-chat'); if (!v || !v.getClientRects().length) return false; const q = v.getBoundingClientRect(); const t = document.elementFromPoint(q.left + q.width / 2, q.top + Math.min(q.height / 2, 300)); return !!t && v.contains(t); });
      if (W < 768) { const vd = await p.evaluate(() => getComputedStyle(document.querySelector('#viewer')).display); log.push(`   767 이하: ✦ 뒤 SB 화면 display=${vd} 대화 보임=${chatOn}`); }
      else log.push(`   ✦ 뒤 대화 보임=${chatOn}`);
      if (!chatOn) throw new Error('✦로 대화가 안 열림');
      await p.click('#mk-ch-x'); await p.waitForTimeout(900);
      if (W < 768) { const back = await p.evaluate(() => { const v = document.querySelector('#viewer'); return getComputedStyle(v).display !== 'none' && v.getClientRects().length > 0; }); log.push(`   ✕ 뒤 SB 화면으로 돌아옴=${back}`); if (!back) throw new Error('✕로 SB 화면에 못 돌아옴'); }
      else { const again = await fab.isVisible(); log.push(`   ✕ 뒤 SB 화면 ✦ 다시 보임=${again}`); if (!again) throw new Error('✕ 뒤 SB 화면 ✦가 안 보임'); await jsClick('#vw-max'); await p.waitForTimeout(600); } });
    await step('내보내기 메뉴 · 줄 밀기', async () => { if (W >= 768 && W < 1024) await p.evaluate(() => { const x = document.querySelector('#mk-ch .mk-ch-x'); x && x.click(); }); const ob = p.locator('#vw-b .s5-outb'); if (!(await ob.count())) return; await ob.scrollIntoViewIfNeeded(); await ob.click(); await p.waitForTimeout(300);
      const o1 = await p.evaluate(() => !!document.querySelector('.s5-menu:not([hidden])')); await p.evaluate(() => { const b = document.querySelector('#vw-b > .mk-sx-bar'); if (b.classList.contains('sb-ovx')) { b.scrollLeft = 0; b.dispatchEvent(new Event('scroll')); } }); await p.waitForTimeout(200);
      const o2 = await p.evaluate(() => [!!document.querySelector('.s5-menu:not([hidden])'), document.querySelector('#vw-b > .mk-sx-bar').classList.contains('sb-ovx')]); log.push(`   메뉴 열림=${o1} 밀기 뒤 열림=${o2[0]} (스크롤 칸=${o2[1]})`); await p.keyboard.press('Escape'); });
    await step('GNB 메뉴들', async () => {
      const collapsed = await p.evaluate(() => { const m = document.querySelector('header.top .mk-gnb-m'); return !!m && m.getClientRects().length > 0 && getComputedStyle(m).visibility !== 'hidden'; });
      if (!collapsed) {
        const groups = await p.evaluate(() => [...document.querySelectorAll('header.top nav.mk-gnb .mk-gnb-b')].filter(e => e.getClientRects().length && getComputedStyle(e).visibility === 'visible').map(e => e.textContent.trim()));
        for (const g of groups.filter(x => x !== '스토리보드')) { await p.locator('header.top nav.mk-gnb .mk-gnb-b', { hasText: g }).first().click(); await p.waitForTimeout(400); const it = p.locator('header.top nav.mk-gnb [role="menuitem"]:visible'); if (await it.count()) { await it.first().click(); await p.waitForTimeout(900); } else await p.waitForTimeout(700); await p.keyboard.press('Escape'); }
        await p.locator('header.top nav.mk-gnb .mk-gnb-b', { hasText: '스토리보드' }).first().click(); await p.waitForTimeout(700); return; }
      /* 접힌 GNB(☰): 묶음(.mk-gnb-cb)을 펼쳐 첫 항목으로 */
      const names = await p.evaluate(() => { document.querySelector('header.top .mk-gnb-m').click(); return new Promise(r => setTimeout(() => { const n = [...document.querySelectorAll('.mk-gnb-cb')].filter(e => e.getClientRects().length).map(e => e.textContent.trim()); document.querySelector('header.top .mk-gnb-m').click(); r(n); }, 400)); });
      log.push('   접힌 GNB 묶음: ' + names.join(' / ')); let n = 0;
      for (const g of names.filter(x => x !== '스토리보드')) {
        await p.locator('header.top .mk-gnb-m').click(); await p.waitForTimeout(400);
        const cb = p.locator('.mk-gnb-cb:visible', { hasText: g }).first(); if ((await cb.getAttribute('aria-expanded')) !== 'true') { await cb.click(); await p.waitForTimeout(300); }
        const it = p.locator('.mk-gnb-i:visible'); const k = await it.count(); let hit = false;
        for (let j = 0; j < k; j++) { const own = await it.nth(j).evaluate((e, g) => { const grp = e.closest('li, ul'); const cbs = [...document.querySelectorAll('.mk-gnb-cb')].filter(c => c.getClientRects().length && c.textContent.trim() === g); return cbs.some(c => { const cs = c.getAttribute('aria-controls'); return cs ? !!(document.getElementById(cs) && document.getElementById(cs).contains(e)) : c.parentElement && c.parentElement.contains(e); }); }, g); if (own) { await it.nth(j).click(); hit = true; break; } }
        if (!hit) { await p.keyboard.press('Escape'); log.push(`   [${g}] 항목 못 찾음`); } else n++;
        await p.waitForTimeout(900); }
      log.push(`   접힌 GNB로 ${n}곳 이동`);
      await p.locator('header.top .mk-gnb-m').click(); await p.waitForTimeout(400); const sb = p.locator('.mk-gnb-cb:visible', { hasText: '스토리보드' }).first(); if ((await sb.getAttribute('aria-expanded')) !== 'true') { await sb.click(); await p.waitForTimeout(300); }
      await p.locator('.mk-gnb-i:visible', { hasText: '목록' }).first().click(); await p.waitForTimeout(700); });
    await step('계정 메뉴 다크 모드(DS Switch)', async () => { await p.locator('#acc64').click(); await p.waitForTimeout(400);
      const sw = p.locator('#acc64-p .acc64-dm > label.ds-switch__root'); if (!(await sw.count())) throw new Error('DS Switch 없음(v45)');
      const now = () => p.evaluate(() => { const i = document.querySelector('#acc64-p input[role="switch"]'); return { th: document.documentElement.getAttribute('data-theme') || 'light', on: !!i && i.checked, aria: i && i.getAttribute('aria-checked'), open: !document.getElementById('acc64-p').hidden }; });
      const a = await now(); if (a.on !== (a.th === 'dark')) throw new Error('처음 ' + JSON.stringify(a));
      await sw.click(); await p.waitForTimeout(300); const b2 = await now(); if (b2.th === a.th || b2.on === a.on || b2.aria !== String(b2.on) || !b2.open) throw new Error('누름 뒤 ' + JSON.stringify(b2));
      await sw.click(); await p.waitForTimeout(300); const c2 = await now(); if (c2.th !== a.th || c2.on !== a.on) throw new Error('다시 누름 뒤 ' + JSON.stringify(c2));
      log.push(`   테마 ${a.th} → ${b2.th} → ${c2.th} · 메뉴 열림 유지`); await p.keyboard.press('Escape'); await p.waitForTimeout(300); });
    total += errs.length;
    console.log(`[${W} ${TH}] 오류 ${errs.length}${errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''}\n  ` + log.join('\n  '));
    await c.close(); }
  console.log('합계 오류', total); await b.close(); })();
