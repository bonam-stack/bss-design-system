// SB 이름 바꾸기 점검(12/07 댓글 74c13938): python3 ds/srv.py node ds/_sbname.js [폭,폭…] [그림 폴더]
// 폭 × 라이트 · 다크: SB 열기 → 연필 → Esc 취소 → 빈 이름 오류 → 같은 이름 오류 → Enter 저장 → 목록 · 닫힘 안내 · 저장값 → 새로 고침 뒤 유지 → 다른 SB 갔다 오기
const { chromium } = require('playwright');
const U = 'http://127.0.0.1:8765/' + (process.env.OUTD || 'sian' + (process.env.SIAN || '7')) + '/wrapped/index.html';
const SHOT = process.argv[3] || '';
(async () => {
  const b = await chromium.launch(); let bad = 0;
  for (const W of (process.argv[2] || '1600,390').split(',').map(Number)) for (const TH of ['light', 'dark']) {
    const c = await b.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1 });
    await c.addInitScript(t => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('sbstudio-theme', t); localStorage.setItem('s4-nods', 'off'); sessionStorage.setItem('x', '1'); } } catch (e) {} }, TH);
    const p = await c.newPage(); const errs = [], log = [];
    p.on('pageerror', e => errs.push('page: ' + e.message.slice(0, 160))); p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text().slice(0, 160)));
    const ok = (name, v, extra) => { log.push((v ? '✓ ' : '✗ ') + name + (extra ? ' · ' + extra : '')); if (!v) bad++; };
    const shot = async (n) => { if (!SHOT) return; const r = await p.evaluate(() => { const q = document.querySelector('#viewer > header.vw-top').getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
      await p.screenshot({ path: `${SHOT}/nm-${W}-${TH}-${n}.png`, clip: { x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: Math.min(W - Math.max(0, r.x - 8), r.w + 16), height: r.h + 16 } }); };
    const open = async () => {
      await p.waitForSelector('[data-gate-go="bss"]', { state: 'visible' }); await p.click('[data-gate-go="bss"]'); await p.waitForTimeout(900);
      if (W < 768) { await p.locator('header.top button[aria-label="메뉴"]').nth(1).click(); await p.waitForTimeout(500); }
    };
    const pick = async (txt) => { await p.evaluate(t => { const x = [...document.querySelectorAll('#mk-sb-tree [data-mk-sb]')].find(e => e.textContent.includes(t)); if (!x) throw new Error('목록에 없음 ' + t); x.click(); }, txt); await p.waitForTimeout(1300);
      if (W >= 768 && W < 1024) await p.evaluate(() => { const x = document.querySelector('#mk-ch .mk-ch-x'); x && x.click(); }); };
    const head = () => p.evaluate(() => {
      const t = document.getElementById('vw-title'), e = document.querySelector('#viewer .s6-nm'), i = document.getElementById('s6-nm-in'), bt = document.querySelector('#viewer [data-s6-nm="edit"]');
      const hd = document.querySelector('#viewer > header.vw-top'), hp = document.getElementById('s6-nm-help');
      const R = x => { if (!x) return null; const r = x.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; };
      return { title: t ? t.textContent : null, titleShown: !!(t && t.getClientRects().length), pencil: R(bt), editor: R(e), input: i ? i.value : null, sel: i ? [i.selectionStart, i.selectionEnd] : null,
        focus: document.activeElement ? (document.activeElement.id || document.activeElement.dataset.s6Nm || document.activeElement.tagName) : '', inv: i ? i.getAttribute('aria-invalid') : null,
        help: hp ? hp.textContent : null, hdH: hd ? Math.round(hd.getBoundingClientRect().height) : 0, viewer: !document.getElementById('viewer').hidden,
        toast: (document.getElementById('toast') || {}).textContent || '', field: R(document.querySelector('#viewer .s6-nm .ds-text-field__root [data-part="inputBox"]')),
        btns: [...document.querySelectorAll('#viewer .s6-nm-a button')].map(x => x.textContent.trim() + ':' + R(x).join('x')) };
    });
    await p.goto(U); await open(); await pick('선후불카드'); await p.waitForTimeout(1500);
    let h = await head(); const t0 = h.title, H0 = h.hdH;
    ok('연필 보임', !!h.pencil, `제목 "${t0}" 연필 ${h.pencil} 머리 높이 ${H0}`);
    await shot('1-view');
    await p.click('#viewer [data-s6-nm="edit"]'); await p.waitForTimeout(250);
    h = await head();
    ok('편집 열림 · 값 · 전체 선택 · 포커스', h.editor && !h.titleShown && h.input === t0.replace(/ · SB v\d+$/, '') && h.sel[0] === 0 && h.sel[1] === h.input.length && h.focus === 's6-nm-in', `칸 ${h.field} 버튼 ${h.btns.join(' ')} 값 "${h.input}"`);
    ok('편집 중 머리 높이 그대로', h.hdH === H0, `${H0} → ${h.hdH}`);
    await shot('2-edit');
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('Control+z');
    h = await head(); ok('입력 중 화살표 · Ctrl+Z가 편집을 안 깸', !!h.editor && h.viewer);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    h = await head(); ok('Esc 취소 · SB 화면 그대로 · 연필로 포커스', !h.editor && h.titleShown && h.title === t0 && h.viewer && h.focus === 'edit');
    await p.click('#viewer [data-s6-nm="edit"]'); await p.waitForTimeout(200);
    await p.fill('#s6-nm-in', '   '); await p.click('#viewer [data-s6-nm="save"]'); await p.waitForTimeout(200);
    h = await head(); ok('빈 이름 오류', h.inv === 'true' && h.help === 'SB 이름 입력 필요' && !!h.editor, `도움말 "${h.help}" 머리 ${h.hdH}`);
    await shot('3-empty');
    await p.type('#s6-nm-in', 'a'); h = await head(); ok('입력하면 오류 지움', h.inv === null && h.help === null);
    const other = await p.evaluate(() => { const l = [...document.querySelectorAll('#mk-sb-tree .mk-sbl .mk-sbt, #mk-sb-tree .mk-sbl b')].map(x => x.textContent.trim()); return l; });
    const dupName = await p.evaluate(() => { const t = window.mkTree, cur = t.current(); const all = [...document.querySelectorAll('#mk-sb-tree [data-mk-sb]')].map(x => t.sb(x.dataset.mkSb)).filter(Boolean); const o = all.find(x => x.key !== (cur && cur.key)); return o ? o.title : ''; });
    if (dupName) { await p.fill('#s6-nm-in', dupName); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
      h = await head(); ok('같은 이름 오류', h.help === '같은 이름의 SB 있음' && !!h.editor, `"${dupName}"`); await shot('4-dup'); }
    else ok('같은 이름 확인용 다른 SB', false, '목록 줄을 못 찾음 ' + other.length);
    const NEW = '선후불카드 관리 SB_수정본';
    await p.fill('#s6-nm-in', '  선후불카드   관리 SB_수정본 '); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    h = await head();
    ok('Enter 저장 · 공백 정리 · 제목 바뀜', !h.editor && h.title === NEW + ' · SB v1' && h.focus === 'edit', `"${h.title}" 토스트 "${h.toast}"`);
    ok('편집 끝 머리 높이 그대로', h.hdH === H0, `${H0} → ${h.hdH}`);
    await shot('5-saved');
    const tree = await p.evaluate(n => { const c = window.mkTree.current(); const u = JSON.parse(localStorage.getItem('bss-poc01-sbusr') || '{}'); return { cur: c && c.title, row: !!document.querySelector('#mk-sb-tree .is-on') && document.querySelector('#mk-sb-tree .is-on').textContent.includes(n), ovr: c && u.ovr && u.ovr[c.key] && u.ovr[c.key].title }; }, NEW);
    ok('왼쪽 목록 · 저장값', tree.cur === NEW && tree.ovr === NEW, JSON.stringify(tree));
    // 닫힘 안내(1024 이상만 보임)
    await p.evaluate(() => document.querySelector('#viewer [data-act="viewer-close"]').click()); await p.waitForTimeout(400);
    const emp = await p.evaluate(() => { const e = document.getElementById('mk-vw-empty'); return e ? e.textContent : ''; });
    ok('닫힘 안내 이름', emp.includes(NEW), emp.slice(0, 60));
    // 새로 고침 뒤 유지
    await p.reload(); await open();
    const rowT = await p.evaluate(n => [...document.querySelectorAll('#mk-sb-tree [data-mk-sb]')].some(x => x.textContent.includes(n)), NEW);
    ok('새로 고침 뒤 목록 이름', rowT);
    await pick('선후불카드'); h = await head();
    if (!h.viewer) { /* 새로 고침 전에 SB 화면을 닫아 두었으므로 저장된 상태 그대로 닫혀 있음(같은 SB를 다시 골라도 다시 그리지 않음 · 원래 동작) → 닫힘 안내의 'SB 화면 확인' */
      const e2 = await p.evaluate(() => { const e = document.getElementById('mk-vw-empty'); return e ? e.textContent : ''; }); log.push('  (닫힘 안내: ' + e2.slice(0, 40) + ')');
      await p.evaluate(() => { const x = document.querySelector('#mk-vw-empty [data-act="viewer-open"], #thread [data-act="viewer-open"]'); x && x.click(); }); await p.waitForTimeout(800); h = await head(); }
    ok('새로 고침 뒤 SB 화면 제목', h.title === NEW + ' · SB v1', h.title);
    // 다른 SB 갔다 오기
    await pick('상품 쿠폰'); h = await head(); const tB = h.title;
    await pick('선후불카드'); h = await head();
    ok('다른 SB 갔다 와도 이름', h.title === NEW + ' · SB v1', `${tB} → ${h.title}`);
    // 편집 중 다른 SB 열면 저장 없이 닫힘
    await p.click('#viewer [data-s6-nm="edit"]'); await p.fill('#s6-nm-in', '저장 안 할 이름');
    await pick('상품 쿠폰'); h = await head();
    ok('편집 중 다른 SB 열면 편집 닫힘', !h.editor && h.title === tB, h.title);
    const kept = await p.evaluate(() => [...document.querySelectorAll('#mk-sb-tree [data-mk-sb]')].some(x => x.textContent.includes('저장 안 할 이름')));
    ok('저장 안 한 이름은 목록에 없음', !kept);
    console.log(`== ${W} ${TH}\n  ` + log.join('\n  ') + (errs.length ? '\n  오류: ' + errs.join('\n  오류: ') : ''));
    bad += errs.length;
    await c.close();
  }
  await b.close(); console.log(bad ? `실패 ${bad}` : '전부 통과'); process.exit(bad ? 1 : 0);
})();
