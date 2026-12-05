// 계산된 스타일 비교: 시안 페이지의 DS 부품 ↔ DS CSS만 있는 기준 페이지(tokens.css + ds-components.css)
// node ds/t113.js <html 절대 경로> [상태 1-116] [폭]
// 기준 페이지에서는 같은 outerHTML을 넣고, 상속값(글자 · 색 등)은 시안 페이지의 부모 값을 그대로 넘겨 줌 → 남는 차이 = 시안 CSS가 DS 부품에 닿은 것
const { chromium } = require('playwright');
const path = require('path');
const H = process.argv[2]; const spec = process.argv[3] || '1-116'; const W = +process.argv[4] || 1600;
const DIR = path.dirname(H);
const ROOTS = '.ds-snackbar__root,.ds-modal__root,.ds-dialog__root,.ds-popover__root,.ds-viewer-modal__root,.ds-side-panel__root,.ds-tabs__root,.ds-checkbox__root,.ds-radio__root,.ds-switch__root,.ds-text-field__root,.ds-search-field__root,.ds-text-area__root,.ds-password-field__root,.ds-filter-chip__root,.ds-tag__root,.ds-badge__root,.ds-tooltip__root,.ds-toast__root,.ds-button__root,div:has(> .ds-select__root),div[data-part="dim"]';
const SLOT = '.ds-viewer-modal__viewport,.ds-modal__content,.ds-modal__footer>div:not([class]),.ds-modal__actions,.ds-viewer-modal__content,.ds-viewer-modal__footer>div:not([class]),.ds-viewer-modal__actions,.ds-popover__content,.ds-popover__footer,.ds-side-panel__content,.ds-side-panel__footer,.ds-dialog__actions,[data-part="dim"]';
const LEAF = '.ds-button__root,.ds-snackbar__root,.ds-tabs__root,.ds-checkbox__root,.ds-radio__root,.ds-switch__root,.ds-text-field__root,.ds-search-field__root,.ds-text-area__root,.ds-password-field__root,.ds-filter-chip__root,.ds-tag__root,.ds-badge__root,.ds-tooltip__root,.ds-toast__root,div:has(> .ds-select__root)';
const INH = ['color', 'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'white-space', 'cursor', 'visibility', 'text-transform', 'word-break', 'overflow-wrap', 'direction', '-webkit-font-smoothing'];
const LOOK = ['color', 'background-color', 'background-image', 'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width', 'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-left-radius', 'border-bottom-right-radius', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'font-family', 'font-size', 'font-weight', 'font-style', 'line-height', 'letter-spacing', 'text-align', 'text-decoration-line', 'text-transform', 'white-space', 'text-overflow', 'word-break',
  'box-shadow', 'opacity', 'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content', 'row-gap', 'column-gap', 'cursor', 'outline-style', 'outline-width', 'outline-color', 'outline-offset',
  'overflow-x', 'overflow-y', 'min-height', 'min-width', 'max-width', 'max-height', 'box-sizing', 'visibility', 'vertical-align', 'resize', 'appearance', 'fill', 'stroke', 'filter', 'backdrop-filter', 'transition-property', 'transition-duration', 'content'];
const TEXT = '.ds-modal__title,.ds-dialog__title,.ds-popover__title,.ds-viewer-modal__title,.ds-side-panel__title,.ds-dialog__message,.ds-button__label,[data-part="label"],.ds-tooltip__body,[data-part="message"],[data-part="title"],.ds-checkbox__label,.ds-radio__label';
const SNAP = function (ROOTS, SLOT, LEAF, LOOK, TEXT) {
  // 비교 대상 요소: 뿌리 + 안쪽 DS 부품(슬롯 안 시안 내용 제외 · 다른 DS 뿌리 안 제외)
  window.__parts = (root) => {
    const out = [root];
    const walk = (el) => {
      for (const c of el.children) {
        if (c.matches(ROOTS)) continue; // 안쪽 DS 뿌리는 따로 검사
        if (c.matches(SLOT)) { out.push(c); continue; } // 슬롯 상자는 보되 안의 시안 내용은 안 봄
        if (c.tagName === 'svg' || c.closest('svg')) continue;
        out.push(c); if (!c.matches(TEXT)) walk(c); // 글자 칸(제목 · 라벨 …) 안의 시안 글 꾸밈은 내용이라 안 봄
      }
    };
    walk(root); return out;
  };
  window.__style = (root) => {
    const leaf = root.matches(LEAF);
    return __parts(root).map((e, i) => {
      const cs = getComputedStyle(e); const o = {};
      for (const k of LOOK) o[k] = cs.getPropertyValue(k);
      const pseudo = {};
      for (const ps of ['::before', '::after', '::placeholder']) { const c2 = getComputedStyle(e, ps); if (c2.content && c2.content !== 'none' && c2.content !== 'normal' || ps === '::placeholder' && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA')) for (const k of ['content', 'color', 'background-color', 'font-size', 'border-top-width', 'width', 'height']) pseudo[ps + ' ' + k] = c2.getPropertyValue(k); }
      Object.assign(o, pseudo);
      const fr = e.getAttribute('data-part') === 'focusRing';
      if (leaf && !fr) o.height = cs.height;
      if (leaf && !fr && !(e.textContent || '').trim() && e.tagName !== 'INPUT' && e.tagName !== 'TEXTAREA') o.width = cs.width;
      const name = (e.getAttribute('data-part') ? '[' + e.getAttribute('data-part') + ']' : '') + ([...e.classList].find(c => c.startsWith('ds-')) || e.tagName.toLowerCase());
      const pd = e.parentElement ? getComputedStyle(e.parentElement).display : ''; /* 부모가 flex · grid면 자식 display가 블록으로 바뀜(inline-flex → flex) */
      return { name: i === 0 ? 'ROOT ' + name : name, o, pblk: /flex|grid/.test(pd) };
    });
  };
};
(async () => {
  const b = await chromium.launch();
  const P = await b.newPage({ viewport: { width: W, height: 900 } });
  const R = await b.newPage({ viewport: { width: W, height: 900 } });

  const fs = require('fs');
  // 기준 페이지: 시안과 같은 글꼴(@font-face, 측정 차이 방지) + DS 토큰 + DS 컴포넌트 CSS만
  // css/ 나눈 빌드: 글꼴 · 토큰 · 컴포넌트를 그 파일에서 / 예전 한 파일 빌드: 페이지 안 @font-face + ds/
  const split = fs.existsSync(DIR + '/css/tokens.css');
  fs.writeFileSync(DIR + '/_ref-fonts.css', ((split ? fs.readFileSync(DIR + '/css/fonts.css', 'utf8') : fs.readFileSync(H, 'utf8')).match(/@font-face\s*\{[^}]*\}/g) || []).join('\n'));
  const css = split ? ['css/tokens.css', 'css/components.css'] : ['ds/tokens.css', 'ds/ds-components.css'];
  fs.writeFileSync(DIR + '/_ref.html', '<!doctype html><html lang="ko"><head><meta charset="utf-8"><link rel="stylesheet" href="_ref-fonts.css">' + css.map(h => '<link rel="stylesheet" href="' + h + '">').join('') + '</head><body style="margin:0;padding:48px"><div id="host"></div></body></html>');
  await R.goto('file://' + DIR + '/_ref.html'); await R.evaluate(() => document.fonts.ready); await R.evaluate(async () => { for (const w of ['400', '500', '600', '700']) await document.fonts.load(w + ' 14px Pretendard', '가A'); }); await R.evaluate(`(${SNAP.toString()})(${JSON.stringify(ROOTS)},${JSON.stringify(SLOT)},${JSON.stringify(LEAF)},${JSON.stringify(LOOK)},${JSON.stringify(TEXT)})`);
  await R.mouse.move(W - 2, 898); // 기준 쪽 마우스도 부품 밖으로(왼쪽 위 기본 위치는 부품 위라 :hover가 섞임)
  const cdpP = await P.context().newCDPSession(P), cdpR = await R.context().newCDPSession(R); let nStates = 0;
  for (const c of [cdpP, cdpR]) { await c.send('DOM.enable'); await c.send('CSS.enable'); }
  // ps: hover → 뿌리에 :hover · focus → 초점 받을 요소(뿌리 또는 안의 input · textarea · button)에 :focus :focus-visible, 그 위 뿌리까지 :focus-within · active → :hover :active
  // real: 시안 쪽에서 실제로 초점을 가진 요소(키보드로 연 창의 첫 버튼 등)를 기준 쪽에도 같은 초점 상태로 걸기([data-t113f] · 조상 [data-t113a])
  const forceSt = async (cdp, sel, ps, real) => {
    try {
      const { root } = await cdp.send('DOM.getDocument', { depth: 0 });
      const q = async s => (await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: s })).nodeId;
      const qa = async s => (await cdp.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: s })).nodeIds;
      const nodeId = await q(sel); if (!nodeId) return null;
      const M = new Map(); const add = (n, c) => M.set(n, [...new Set([...(M.get(n) || []), ...c])]);
      if (real && real.hover) add(nodeId, ['hover']);
      if (real && real.fp) { for (const n of await qa('[data-t113f]')) add(n, ['focus', 'focus-within'].concat(real.vis ? ['focus-visible'] : [])); for (const n of await qa('[data-t113a]')) add(n, ['focus-within']); }
      if (ps === 'hover') add(nodeId, ['hover']);
      else if (ps === 'active') add(nodeId, ['hover', 'active']);
      else if (ps === 'focus') {
        let tid = await q(sel + ':is(button,input,textarea,select,[tabindex])');
        if (!tid) tid = (await cdp.send('DOM.querySelector', { nodeId, selector: 'input,textarea,button,[tabindex]' })).nodeId;
        if (!tid) return null;
        add(tid, ['focus', 'focus-visible', 'focus-within']);
        if (tid !== nodeId) { add(nodeId, ['focus-within']); for (const n of (await cdp.send('DOM.querySelectorAll', { nodeId, selector: ':has(input,textarea,button,[tabindex])' })).nodeIds) add(n, ['focus-within']); }
      }
      for (const [n, c] of M) await cdp.send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: c });
      return [...M.keys()];
    } catch (e) { return null; }
  };
  const unforce = async (cdp, done) => { if (!done) return; for (const n of done) { try { await cdp.send('CSS.forcePseudoState', { nodeId: n, forcedPseudoClasses: [] }); } catch (e) { } } };
  const errs = []; P.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await P.goto('file://' + H + '#dev'); await P.waitForTimeout(2500);
  const seen = new Set(); const diffs = new Map(); let nRoots = 0; const KS = {};
  const grab = async (tag, keepMouse) => {
    if (!keepMouse) { await P.mouse.move(1, 1); await P.waitForTimeout(50); } // 마우스를 DS 부품 밖(왼쪽 위 끝)으로: 실제 :hover가 섞이지 않게
    await P.evaluate(`(${SNAP.toString()})(${JSON.stringify(ROOTS)},${JSON.stringify(SLOT)},${JSON.stringify(LEAF)},${JSON.stringify(LOOK)},${JSON.stringify(TEXT)})`);
    const items = await P.evaluate(({ ROOTS, INH }) => [...document.querySelectorAll(ROOTS)].filter(e => e.getClientRects().length && !e.closest('#mk-dv,#mk-dv-btn,#s4-nods-lg') && !document.documentElement.matches('[data-theme="dark"]')).map(e => {
      // 다른 DS 뿌리 안(Snackbar 버튼 · 창 닫기 버튼 등)이면 맨 바깥 DS 뿌리째 기준 페이지에 넣음(DS의 중첩 규칙이 걸리게)
      let outer = e; for (let a = e.parentElement; a; a = a.parentElement) if (a.matches(ROOTS)) outer = a;
      const path = []; for (let x = e; x !== outer; x = x.parentElement) path.unshift([...x.parentElement.children].indexOf(x));
      const pcs = getComputedStyle(outer.parentElement); const inh = {}; for (const k of INH) inh[k] = pcs.getPropertyValue(k);
      const lay = { display: pcs.display === 'contents' ? 'block' : pcs.display, 'flex-direction': pcs.flexDirection, 'align-items': pcs.alignItems, 'justify-items': pcs.justifyItems, 'flex-wrap': pcs.flexWrap, ...(pcs.display !== 'contents' ? { width: (outer.parentElement.clientWidth - parseFloat(pcs.paddingLeft) - parseFloat(pcs.paddingRight)) + 'px' } : {}) }; /* 폭 100% 부품은 놓인 칸 폭을 따름 → 기준 페이지도 같은 칸 폭 */
      const rcs = getComputedStyle(e); const own = { position: rcs.position, 'align-self': rcs.alignSelf, flex: rcs.flex };
      const ae = document.activeElement; let real = null;
      if (ae && ae !== document.body && e.contains(ae)) { const fp = []; for (let x = ae; x !== e; x = x.parentElement) fp.unshift([...x.parentElement.children].indexOf(x)); real = { fp, vis: ae.matches(':focus-visible') }; }
      if (e.matches(':hover')) { real = real || {}; real.hover = true; } /* 실제 마우스가 올라가 있음(말풍선 흐름 등) → 기준 쪽에도 :hover */
      const id = e.id || (e.closest('[id]') || {}).id || '';
      const html = e.outerHTML, ohtml = outer.outerHTML; const vals = [...outer.querySelectorAll('input, textarea')].map(x => [x.value, !!x.checked]); /* 스크립트가 넣은 값(속성에 안 남음)도 기준 쪽에 */ const inhP = {}; if (outer !== e) { const qcs = getComputedStyle(e.parentElement); for (const k of INH) inhP[k] = qcs.getPropertyValue(k); } /* 창 안 시안 내용 칸에서 물려받는 값 */ e.dataset.t113 = String(window.__t113n = (window.__t113n || 0) + 1);
      return { html, ohtml, vals, inhP, path, nested: outer !== e, tid: e.dataset.t113, leaf: e.matches('.ds-button__root,.ds-checkbox__root,.ds-radio__root,.ds-switch__root,.ds-text-field__root,.ds-search-field__root,.ds-text-area__root,.ds-password-field__root,.ds-filter-chip__root,.ds-tag__root,.ds-tabs__root'), inh, lay, own, real, where: '#' + id + ' 「' + (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 16) + '」', st: __style(e) };
    }), { ROOTS, INH });
    for (const it of items) {
      const key = it.html + JSON.stringify(it.inh) + JSON.stringify(it.lay) + JSON.stringify(it.st);
      if (seen.has(key)) continue; seen.add(key); nRoots++; { const kd = (it.st[0].name.match(/ds-([a-z-]+)__root/) || [, /^<div[^>]*><div class="ds-select__root/.test(it.html) ? 'select' : 'dim'])[1]; (KS[kd] = KS[kd] || new Set()).add(it.where.split(' ')[0]); }
      // 기준 페이지: 같은 마크업 · 부모의 상속값과 배치(display · flex 방향)를 그대로 · 뿌리 배치(position · align-self · flex)도 그대로
      let ref = await R.evaluate(({ ohtml, vals, inhP, path, nested, inh, lay, own, real }) => { const h = document.getElementById('host'); h.removeAttribute('style'); for (const [k, v] of Object.entries({ ...inh, ...lay })) h.style.setProperty(k, v); h.innerHTML = ohtml; [...h.querySelectorAll('input, textarea')].forEach((x, i) => { if (!vals[i]) return; x.value = vals[i][0]; x.checked = vals[i][1]; }); const o = h.firstElementChild; o.hidden = false; let r = o; for (const i of path) r = r.children[i]; r.setAttribute('data-t113r', ''); if (nested && r.parentElement) for (const [k, v] of Object.entries(inhP)) r.parentElement.style.setProperty(k, v); if (real && real.fp) { let f = r; for (const i of real.fp) f = f.children[i]; f.setAttribute('data-t113f', ''); for (let a = f.parentElement; a && a !== h; a = a.parentElement) a.setAttribute('data-t113a', ''); } if (!nested) for (const [k, v] of Object.entries(own)) r.style.setProperty(k, v); return __style(r); }, it);
      if (it.real) { const fr = await forceSt(cdpR, '[data-t113r]', null, it.real); ref = await R.evaluate(() => __style(document.querySelector('[data-t113r]'))); await unforce(cdpR, fr); }
      const addDiff = (pst, rst, label) => pst.forEach((p, i) => {
        const q = rst[i]; if (!q) return;
        for (const k of Object.keys(p.o)) if (p.o[k] !== q.o[k]) {
          if (/^ROOT/.test(p.name) && (k === 'min-height' || k === 'min-width') && p.o[k] === 'auto') continue; // flex 아이템 min-* auto는 계산 표기만 다름
          if (k === 'display' && p.pblk && !q.pblk && { 'inline-flex': 'flex', 'inline-block': 'block', 'inline-grid': 'grid', inline: 'block' }[q.o[k]] === p.o[k]) continue; // 시안 부모(시안 배치 클래스)가 flex · grid라 블록화된 것
          const kind = (it.st[0].name.match(/ds-([a-z-]+)__root/) || [, /^<div[^>]*><div class="ds-select__root/.test(it.html) ? 'select' : 'dim'])[1];
          const dk = kind + (label ? ' :' + label : '') + ' · ' + p.name + ' · ' + k + ' : 시안 ' + p.o[k] + ' ≠ DS ' + q.o[k];
          if (!diffs.has(dk)) diffs.set(dk, new Set()); diffs.get(dk).add(it.where + ' @' + tag);
        }
      });
      addDiff(it.st, ref, '');
      // 상태(마우스 올림 · 키보드 초점 · 누름)도 강제로 걸어 비교 (Chrome DevTools의 :hov 강제와 같음)
      if (it.leaf) for (const ps of ['hover', 'focus', 'active']) {
        const fp = await forceSt(cdpP, '[data-t113="' + it.tid + '"]', ps, null); const fr = await forceSt(cdpR, '[data-t113r]', ps, it.real);
        if (!fp || !fr) { await unforce(cdpP, fp); await unforce(cdpR, fr); continue; }
        if (!(await P.evaluate(t => { const x = document.querySelector('[data-t113="' + t + '"]'); return !!(x && x.getClientRects().length); }, it.tid))) { await unforce(cdpP, fp); await unforce(cdpR, fr); continue; } /* 점검 중에 닫힌 요소 */
        const a = await P.evaluate(t => __style(document.querySelector('[data-t113="' + t + '"]')), it.tid), c = await R.evaluate(() => __style(document.querySelector('[data-t113r]')));
        await unforce(cdpP, fp); await unforce(cdpR, fr);
        addDiff(a, c, ps); nStates++;
      }
    }
  };
  await grab('load');
  const states = spec.includes('-') ? (([a, c]) => Array.from({ length: c - a + 1 }, (_, i) => a + i))(spec.split('-').map(Number)) : spec.split(',').map(Number);
  let delState = 0; const openAt = {};
  for (const n of states) { await P.evaluate(() => { location.hash = 'dev'; }); await P.waitForTimeout(100); await P.evaluate(n => { location.hash = 'dev/' + n; }, n); await P.waitForTimeout(1300); await grab(n);
    if (!delState && await P.evaluate(() => !!document.querySelector('#mk-sb-tree [data-sb-del]:not([disabled])'))) delState = n;
    for (const nm of ['lk', 'df']) if (!openAt[nm] && await P.evaluate(nm => !![...document.querySelectorAll('[data-act="' + nm + '-open"]')].find(x => x.checkVisibility()), nm)) openAt[nm] = n; }
  // 개발 목록에 없는 창: 산출물 단추 · 계정 · 이력 · UI 교체 변경 줄 · SB 삭제 확인 · 스낵바
  if (process.env.T113_EXTRA !== '0') {
    const go = async n => { await P.evaluate(() => { location.hash = 'dev'; }); await P.waitForTimeout(150); await P.evaluate(n => { location.hash = 'dev/' + n; }, n); await P.waitForTimeout(2400); };
    await go(26);
    const acts = await P.evaluate(() => [...new Set([...document.querySelectorAll('.acts [data-act]')].filter(x => x.checkVisibility()).map(x => x.dataset.act))]);
    for (const a of acts) { await go(26); try { await P.locator(`.acts [data-act="${a}"]`).filter({ visible: true }).first().click({ timeout: 3000 }); } catch (e) { } await P.waitForTimeout(900); await grab('act:' + a); await P.keyboard.press('Escape'); }
    await go(26);
    for (const sel of ['#acc64', '[data-hx-open]', '.td-b,[data-act="td-open"]']) { try { await P.locator(sel).filter({ visible: true }).first().click({ timeout: 2000 }); await P.waitForTimeout(700); await grab('click:' + sel); await P.keyboard.press('Escape'); await P.waitForTimeout(200); } catch (e) { } }
    if (delState) {
      await P.goto('about:blank'); await P.goto('file://' + H + '#dev'); await P.waitForTimeout(2500); await go(delState);
      if (!(await P.evaluate(() => { const x = document.querySelector('#mk-sb-tree [data-sb-del]:not([disabled])'); x && x.click(); return !!x; }))) console.log('(삭제 버튼 없음)'); await P.waitForTimeout(500); await grab('del-dialog');
      await P.evaluate(() => { const b = document.querySelector('[data-sbd="ok"]'); b && b.click(); }); await P.waitForTimeout(600); await grab('snackbar');
    } else console.log('(삭제 가능한 SB가 있는 상태 없음)');
    // UI 교체 3건 → 변경 줄(배지 · 버튼) · 변경 목록 · UI 교체 창
    try {
      await go(15);
      for (const k of ['|1|0', '|5|0', '|3|0']) { await P.evaluate(k => { const e = document.querySelector('#vw-b .screen [data-k$="' + k + '"]'); if (e) { e.scrollIntoView({ block: 'center' }); e.click(); } }, k); await P.waitForTimeout(500); await grab('swap-open'); await P.evaluate(() => { const x = document.querySelector('#swp [data-act="swap-pick"]:not(.cur)'); x && x.click(); }); await P.waitForTimeout(800); }
      await grab('chg-bar'); await P.evaluate(() => document.querySelector('.sb-chg [data-sbc="list"]').click()); await P.waitForTimeout(400); await grab('chg-list');
      if (!(await P.evaluate(() => !!document.querySelector('.sb-chg')))) console.log('(변경 줄이 안 생김)');
      // 저장 → 저장 확인 창(#swc)
      await P.evaluate(() => { const x = document.querySelector('.sb-chg [data-act="swap-save"]'); x && x.click(); }); await P.waitForTimeout(700); await grab('swc');
      if (!(await P.evaluate(() => { const x = document.getElementById('swc'); return x && !x.hidden; }))) console.log('(저장 확인 창 안 열림)');
      await P.keyboard.press('Escape');
    } catch (e) { console.log('(변경 줄 흐름 실패)', e.message.split('\n')[0].slice(0, 100)); }
    // 연계 · 버전 비교 · 버전 목록 창: 보이는 여는 버튼 → 없으면 함수 직접
    for (const [nm, fn] of [['lk', 'lkOpen'], ['df', 'dfOpen'], ['hx', null]]) {
      for (const n of [openAt[nm] || 26, 15]) {
        await go(n);
        const ok = await P.evaluate(([nm, fn]) => {
          const b = [...document.querySelectorAll('[data-act="' + nm + '-open"]')].find(x => x.checkVisibility());
          if (b) { b.click(); } else if (fn && typeof window[fn] === 'function') { try { window[fn](); } catch (e) { } } else if (nm === 'hx') { const x = document.getElementById('hx-pop'); if (x) x.hidden = false; }
          const w = document.getElementById(nm + '-ov') || document.getElementById(nm + '-pop'); return !!(w && !w.hidden && w.getClientRects().length);
        }, [nm, fn]);
        await P.waitForTimeout(800); await grab(nm + '-open');
        if (ok) break; if (n === 15) console.log('(' + nm + ' 창 안 열림)');
      }
      await P.keyboard.press('Escape');
    }
    // 툴팁: 버튼에 마우스를 올려 띄운 채로(마우스 치우지 않음)
    try {
      await go(26);
      const pt = await P.evaluate(() => { const b = [...document.querySelectorAll('button[aria-label]')].find(x => x.checkVisibility() && !(x.innerText || '').trim() && x.getBoundingClientRect().width > 8); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
      if (pt) { await P.mouse.move(pt[0] - 30, pt[1]); await P.mouse.move(pt[0], pt[1], { steps: 4 }); await P.waitForTimeout(1200); await grab('tooltip', true); } else console.log('(아이콘 버튼 없음)');
    } catch (e) { console.log('(툴팁 흐름 실패)', e.message.split('\n')[0].slice(0, 100)); }
  }
  // 배치 예외(sb-placement.css · 화면 맞춤): 창 뿌리 · contents · content의 max-* · overflow · min-height(스크롤용 0)
  const EXC = (k) => /^(modal|dialog|popover|viewer-modal|side-panel|toast|snackbar) · (ROOT |)(\[[a-z]+\])?ds-[a-z-]+__(root|contents|content|viewport) · (max-height|max-width|overflow-x|overflow-y|min-height) :/.test(k) || /^[a-z-]+( :[a-z]+)? · ROOT (\[[a-zA-Z]+\])?ds-[a-z-]+__root · max-width :/.test(k); /* 뿌리 최대 폭: 줄 안 말줄임 자리(React style maxWidth) */
  const ex = [...diffs.entries()].filter(([k]) => EXC(k)), bad = [...diffs.entries()].filter(([k]) => !EXC(k));
  console.log(`[${path.basename(H)} · ${W}] DS 뿌리 ${nRoots}개(서로 다른 것) · 상태 비교 ${nStates}회 · 모양 차이 ${bad.length}건 · 배치 예외 ${ex.length}건`);
  for (const [k, w] of bad.sort()) console.log(' ✗', k.slice(0, 260), '\n     ', [...w].slice(0, 4).join(' / '), w.size > 4 ? `… 외 ${w.size - 4}` : '');
  console.log('-- 검사한 DS 뿌리(종류: 위치)'); for (const [k, v] of Object.entries(KS)) console.log('  ', k, v.size, [...v].join(' '));
  console.log('-- 배치 예외(화면 맞춤 · sb-placement.css)');
  for (const [k, w] of ex.sort()) console.log('  ·', k.slice(0, 200), ' ', [...w].slice(0, 2).join(' / '));
  if (errs.length) console.log('페이지 에러', errs.length, errs.slice(0, 5));
  await b.close();
})();
