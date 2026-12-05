// DS 구조 대조: 페이지 안 DS 컴포넌트(ds-*__root · Dim)의 DOM 뼈대가 포털 v2 React가 그리는 뼈대 중 하나와 같은지
// React 뼈대는 이 자리에서 v2 컴포넌트를 props 조합마다 그려(harvest/out/ds.cjs) 만든다.
// 뼈대 = 태그 · ds 기본 클래스 · data-part · role · aria-hidden · 자식 순서. 슬롯(내용 · 단추 자리) · 글자 칸은 비교하지 않음.
// 상태 부품(포커스 링 · 지우기 버튼 · 자리표시 글 · 체크 표시 · 라디오 점)은 뼈대에서 빼고 따로 '있는지' 확인.
// 인자: (a) node t112.js selftest  (b) node t112.js <html> <상태 목록 1-116 | 1,2,5> [폭]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const HV = path.join(__dirname, '../harvest/');
global.__ICONS = {};
for (const d of ['line', 'filled', 'colored']) { const p = require(HV + 'v2dir.cjs') + '/icons/svg/' + d; if (fs.existsSync(p)) for (const f of fs.readdirSync(p)) if (f.endsWith('.svg')) global.__ICONS[`../../icons/svg/${d}/${f.replace('.svg', '')}.svg`] = fs.readFileSync(p + '/' + f, 'utf8'); }
const D = require(HV + 'out/ds.cjs');
const R = (C, p) => D.renderToStaticMarkup(D.h(D[C], p));
const combos = o => Object.entries(o).reduce((acc, [k, vs]) => acc.flatMap(a => vs.map(v => ({ ...a, [k]: v }))), [{}]);
const S = D.h('div', { 'data-slot': '1' });
function samples() {
  // 생성기(harvest/gen2.cjs)와 같게 props → 뿌리 modifier 클래스(className)
  const out = [];
  const push = (h) => out.push(h);
  const kb = t => t === 'iconPlain' ? 'icon-plain' : t;
  for (const p of combos({ type: ['square', 'round', 'text'], appearance: ['primary', 'base'], showLeadingIcon: [false, true], showTrailingIcon: [false, true] })) { const size = p.type === 'round' ? 'large' : p.type === 'text' ? undefined : 'xlarge'; push(R('Button', { ...p, size, label: 'L', className: `ds-button--${p.type} ds-button--${p.appearance}` + (size ? ` ds-button--${size}` : '') })); }
  for (const t of ['icon', 'iconPlain']) push(R('Button', { type: t, appearance: 'base', size: 'large', label: 'L', className: `ds-button--${kb(t)}` + (t === 'icon' ? ' ds-button--base' : '') + ' ds-button--large' }));
  // 탭: 1~6개 · 고른 탭 아무 자리 · 개수 표시 켬/끔 · 개수 있는 탭 아무 조합
  for (let n = 1; n <= 6; n++) for (let v = 0; v < n; v++) for (const sc of [false, true]) for (let m = 0; m < (sc ? 1 << n : 1); m++) push(R('Tabs', { items: Array.from({ length: n }, (_, i) => ({ value: String(i), label: 'T' + i, ...(sc && (m >> i & 1) ? { count: 3 } : {}) })), value: String(v), showCount: sc, className: 'ds-tabs__root ds-tabs--underline ds-tabs--medium' }));
  for (const [C, c] of [['Checkbox', 'checkbox'], ['Radio', 'radio']]) for (const sel of ['unchecked', 'checked']) for (const sl of [true, false]) push(R(C, { selection: sel, label: 'L', showLabel: sl, className: `ds-${c}__root ds-${c}--medium` }));
  for (const sz of ['large', 'medium', 'small']) for (const sel of ['unchecked', 'checked']) push(R('Switch', { selection: sel, size: sz, className: `ds-switch__root ds-switch--${sz}` }));
  for (const [C, c] of [['TextField', 'text-field'], ['SearchField', 'search-field'], ['TextArea', 'text-area'], ['PasswordField', 'password-field']]) for (const v of ['', 'V']) for (const sl of [false, true]) for (const sh of [false, true]) push(R(C, { defaultValue: v, showLabel: sl, label: 'L', showHelperText: sh, helperText: 'H', width: '100%', className: `ds-${c}__root` + (c === 'text-area' ? '' : ` ds-${c}--medium`) + ` ds-${c}--none` }));
  for (const sz of ['large', 'medium', 'small']) for (const sl of [false, true]) for (const sh of [false, true]) push(R('Select', { size: sz, options: ['A', 'B'], defaultValue: 'A', showLabel: sl, label: 'L', showHelperText: sh, helperText: 'H', width: '100%', className: `ds-select__root ds-select--${sz} ds-select--none` }));
  push(R('FilterChip', { label: 'L', size: 'medium', className: 'ds-filter-chip__root ds-filter-chip--medium' }));
  push(R('Tag', { label: 'L', className: 'ds-tag__root ds-tag--basic ds-tag--filled ds-tag--highlight' }));
  push(R('Badge', { type: 'basic', label: 'L', className: 'ds-badge__root ds-badge--basic ds-badge--highlight' }));
  push(R('Badge', { type: 'count', count: '3', className: 'ds-badge__root ds-badge--count ds-badge--large ds-badge--strong ds-badge--highlight ds-badge--default' }));
  for (const sa of [true, false]) push(R('Tooltip', { text: 'T', showArrow: sa, className: 'ds-tooltip__root ds-tooltip--default ds-tooltip--top ds-tooltip--start' }));
  push(R('Toast', { message: 'M', className: 'ds-toast__root ds-toast--default' }));
  for (const c of [false, true]) push(R('Snackbar', { title: 'T', statuses: [], showAction: true, showClose: c, actionLabel: 'A', className: 'ds-snackbar__root' }));
  push(R('Snackbar', { title: 'T', statuses: [], showAction: false, className: 'ds-snackbar__root' }));
  push(R('Tooltip', { text: 'T', placement: 'bottom', align: 'center', className: 'ds-tooltip__root ds-tooltip--default ds-tooltip--bottom ds-tooltip--center' }));
  for (const p of combos({ size: ['small', 'medium', 'large'], showClose: [true, false], showAction: [true, false], showBackdrop: [false, true] })) push(R('Modal', { ...p, title: 'T', content: S, trailingActions: S, leadingActions: S, className: `ds-modal--${p.size}` }));
  for (const p of combos({ showClose: [true, false], showSecondaryAction: [true, false], showBackdrop: [false, true] })) push(R('Dialog', { ...p, title: 'T', message: 'M' }));
  for (const p of combos({ placement: ['top', 'bottom', 'left', 'right'], showClose: [true, false], showFooter: [true, false], showArrow: [true, false] })) push(R('Popover', { ...p, title: 'T', content: S, footer: S, className: `ds-popover--${p.placement}` }));
  for (const tb of [true, false]) for (const sa of [true, false]) push(R('ViewerModal', { title: 'T', content: S, trailingActions: S, leadingActions: S, showLeadingToolbar: tb, showTrailingToolbar: tb, showScrollbar: tb, showAction: sa }));
  push(R('SidePanel', { title: 'T', content: S, actions: S }));
  // ProgressBar: 정적 HTML은 indicator를 늘 둠(값 0이면 폭 0%) → 값이 있는 React 뼈대와 비교
  push(R('ProgressBar', { value: 50, className: 'ds-progress-bar__root ds-progress-bar--default' }));
  // 다른 컴포넌트 안에 든 Button(모달 닫기 · 입력 칸 지우기 · 검색 등)은 생성기가 modifier 클래스를 붙인 모양(nestMods)으로 비교
  return out;
}
// 페이지 안에서 도는 뼈대 함수
const SK = function () {
  const KINDS = ['modal', 'dialog', 'popover', 'viewer-modal', 'side-panel', 'snackbar', 'tabs', 'checkbox', 'radio', 'switch', 'text-field', 'search-field', 'text-area', 'password-field', 'filter-chip', 'tag', 'badge', 'tooltip', 'toast', 'select', 'progress-bar'];
  function kindOf(el) {
    if (!el || !el.classList) return null;
    if (el.matches('div[data-part="dim"]')) return 'dim';
    for (const k of KINDS) if (el.classList.contains('ds-' + k + '__root')) return k;
    if (el.classList.contains('ds-button__root')) { const t = ['square', 'round', 'icon-plain', 'icon', 'text'].find(t => el.classList.contains('ds-button--' + t)); return 'button-' + (t || '?'); }
    return null;
  }
  const SLOT = '.ds-modal__content,.ds-modal__footer>div:not([class]),.ds-modal__actions,.ds-viewer-modal__footer>div:not([class]),.ds-viewer-modal__actions,.ds-popover__content,.ds-popover__footer,.ds-side-panel__content,.ds-side-panel__footer';
  const TEXT = '[data-part="title"],.ds-modal__title,.ds-dialog__title,.ds-popover__title,.ds-viewer-modal__title,.ds-side-panel__title,.ds-dialog__message,.ds-button__label,[data-part="label"],.ds-tooltip__body,[data-part="message"],[data-part="count"],.ds-checkbox__label,.ds-radio__label';
  const DROP = '[data-part="focusRing"],[data-part="clearButton"],[data-part="placeholder"],.ds-checkbox__checkbox>span,.ds-radio__radio>span';
  function sk(el, top) {
    const tag = el.tagName.toLowerCase(); if (tag === 'svg') return 'svg';
    if (!top && el.hasAttribute('data-slot')) return '*';
    const k = kindOf(el); if (!top && k) return '<' + (k.startsWith('button-') ? 'button' : k) + '>';
    let ds = [...el.classList].filter(c => c.startsWith('ds-') && !c.includes('--')).sort();
    if (top && k) ds = ds.filter(c => c.startsWith('ds-' + (k.startsWith('button-') ? 'button' : k) + '__'));  // 뿌리: 자기 컴포넌트 클래스만(다른 컴포넌트 안 자리 클래스 · 시안 클래스는 배치용)
    const extra = !top && !ds.length && tag !== 'input' && tag !== 'textarea' && [...el.classList].length > 0;
    let s = tag + (ds.length ? '.' + ds.join('.') : '') + (extra ? '+CLASS' : '');
    if (!top) for (const a of ['data-part', 'role', 'aria-hidden']) if (el.hasAttribute(a)) s += `[${a}=${el.getAttribute(a)}]`;
    if (el.matches(SLOT)) return s + '{*}';
    if (el.matches(TEXT)) return s + '{t}';
    // 뷰어 표시 영역: 툴바 말고는 내용
    if (el.matches('.ds-viewer-modal__viewport')) { const t = [...el.children].filter(c => c.matches('.ds-viewer-modal__leadingToolbar,.ds-viewer-modal__trailingToolbar')).map(c => sk(c, false)); return s + '(*' + (t.length ? ',' + t.join(',') : '') + ')'; }
    const kids = [...el.children].filter(c => !c.matches(DROP)).map(c => sk(c, false));
    return s + (kids.length ? '(' + kids.join(',') + ')' : '');
  }
  // 상태 부품이 있어야 할 자리
  function parts(el, k) {
    const miss = [];
    const fr = x => [...x.children].filter(c => c.matches('[data-part="focusRing"]'));
    if (/^button-/.test(k) || k === 'filter-chip' || k === 'checkbox' || k === 'radio' || k === 'switch') { const f = fr(el); if (f.length !== 1 || el.lastElementChild !== f[0]) miss.push('포커스 링(마지막 자식 1개)'); }
    if (k === 'tabs') [...el.children].forEach((t, i) => { const f = fr(t); if (f.length !== 1 || t.lastElementChild !== f[0]) miss.push('탭' + (i + 1) + ' 포커스 링'); });
    if (k === 'checkbox' && !el.querySelector(':scope>.ds-checkbox__checkbox>span[aria-hidden="true"]>svg')) miss.push('체크 표시');
    if (k === 'radio' && !el.querySelector(':scope>.ds-radio__radio>span')) miss.push('라디오 점');
    if (/field|area/.test(k)) {
      const inp = el.querySelector('[data-part="inputText"]');
      if (!inp) miss.push('입력 칸'); else if (inp.getAttribute('placeholder') !== ' ') miss.push('placeholder=" " 아님(' + JSON.stringify(inp.getAttribute('placeholder')) + ')');
      if (!el.querySelector('[data-part="placeholder"]')) miss.push('자리표시 글 span');
      if (k !== 'text-area' && k !== 'password-field' && !el.querySelector('[data-part="clearButton"]')) miss.push('지우기 버튼');
      if (k === 'password-field' && !el.querySelector('[data-part="visibilityToggle"]')) miss.push('보기 단추');
    }
    if (k === 'select') {
      // 칸 틀(.ds-select__root)은 클래스 없는 바깥 틀 div의 첫 자식, 그다음 목록 div[data-part=list] > ul[role=listbox] > li[role=option][data-part=option] > span (React Select)
      const w = el.parentElement, L = el.nextElementSibling;
      if (!w || w.tagName !== 'DIV' || w.className || w.firstElementChild !== el) miss.push('바깥 틀 div');
      if (!L || !L.matches('div[data-part="list"]') || L.children.length < 1 || !L.firstElementChild.matches('ul[role="listbox"]')) miss.push('목록(list > listbox)');
      else { if ([...L.firstElementChild.children].some(li => !li.matches('li[role="option"][data-part="option"][aria-selected]') || !li.firstElementChild || li.firstElementChild.tagName !== 'SPAN')) miss.push('옵션 뼈대'); if (L.children.length > 1 && !L.children[1].matches('div[aria-hidden="true"][data-part="scrollbar"]')) miss.push('스크롤바'); }
      const bx = el.querySelector('[data-part="selectBox"]'); const f = bx && bx.parentElement.lastElementChild;
      if (!f || !f.matches('[data-part="focusRing"]')) miss.push('포커스 링');
    }
    if (k === 'tooltip' || k === 'toast') { }
    return miss;
  }
  const SEL = '.ds-progress-bar__root,.ds-snackbar__root,.ds-modal__root,.ds-dialog__root,.ds-popover__root,.ds-viewer-modal__root,.ds-side-panel__root,.ds-tabs__root,.ds-checkbox__root,.ds-radio__root,.ds-switch__root,.ds-text-field__root,.ds-search-field__root,.ds-text-area__root,.ds-password-field__root,.ds-filter-chip__root,.ds-select__root,.ds-tag__root,.ds-badge__root,.ds-tooltip__root,.ds-toast__root,.ds-button__root,div[data-part="dim"]';
  function scan(root) {
    return [...(root || document).querySelectorAll(SEL)].filter(e => !e.closest('#mk-dv,#mk-dv-btn,#s4-nods-lg') && !(e.hidden && !e.firstElementChild)).map(e => { // 열기 전 빈 자리(hidden · 자식 없음)는 React에서 그리지 않는 상태라 뺌
      const k = kindOf(e); const id = e.id || (e.closest('[id]') || {}).id || '';
      const lab = (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 20);
      return { k, sk: sk(e, true), miss: parts(e, k), where: '#' + id + ' 「' + lab + '」', cls: [...e.classList].filter(c => c.includes('--')).join(' ') };
    });
  }
  window.__sk = { sk, kindOf, scan, parts };
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +process.argv[4] || 1600, height: 900 } });
  await p.setContent('<!doctype html><body><div id="h"></div></body>'); await p.evaluate(`(${SK.toString()})()`);
  const allowed = {};
  for (const h of samples()) {
    const r = await p.evaluate(h => { const x = document.getElementById('h'); x.innerHTML = h; return __sk.scan(x); }, h);
    for (const e of r) (allowed[e.k] = allowed[e.k] || new Set()).add(e.sk);
  }
  const report = (items, label) => {
    const bad = {}; let n = 0;
    for (const e of items) {
      n++;
      const okSk = allowed[e.k] && allowed[e.k].has(e.sk);
      if (!okSk || e.miss.length) { const key = e.k + ' | ' + (okSk ? 'OK' : e.sk) + (e.miss.length ? ' | 빠짐: ' + e.miss.join(', ') : ''); (bad[key] = bad[key] || new Set()).add(e.where); }
    }
    console.log(`\n[${label}] DS 요소 ${n}개 · 다른 뼈대 ${Object.keys(bad).length}종`);
    for (const [k, w] of Object.entries(bad)) {
      console.log(' ✗', k.slice(0, 600)); console.log('     위치:', [...w].slice(0, 6).join(' / '));
      const kind = k.split(' | ')[0]; if (allowed[kind] && !k.includes('| OK')) { const near = [...allowed[kind]].sort((a, c) => Math.abs(a.length - k.length) - Math.abs(c.length - k.length))[0]; console.log('     React 예:', near.slice(0, 600)); }
    }
    return Object.keys(bad).length;
  };
  if (process.argv[2] === 'selftest') {
    // React 자체 · DSM(js) · dsm.py 출력이 React 뼈대와 같은지
    const py = JSON.parse(require('child_process').execSync(`python3 -c "import sys,json;sys.path.insert(0,'${__dirname}');import dsm;print(json.dumps([dsm.button('L','square','primary','xlarge'),dsm.button('L','round','base','large',lead='line/search'),dsm.button('L','text','accent',trail='line/search'),dsm.button(type='icon',app='base',size='large',aria='x'),dsm.button(type='iconPlain',size='medium',aria='x'),dsm.field('text','medium','none','id=a','p'),dsm.field('search','medium','none','','p'),dsm.field('area','medium','none','','p'),dsm.checkbox('L','checked'),dsm.checkbox('L','',kind='radio'),dsm.tabs([('A','',True),('B','',False),('C','',False)]),dsm.filter_chip('L'),dsm.tag('L'),dsm.modal('small',dsm.title('modal','T','t'),'x','', dsm.button('a'),dsm.close('modal')),dsm.modal('small',dsm.title('modal','T','t'),'x',close_html=dsm.close('modal'),footer=False),dsm.dialog('t','T','m','M','a','b'),dsm.popover('top',dsm.title('popover','T','t','h3'),'x',dsm.close('popover',size='small')),dsm.popover('bottom',dsm.title('popover','T','t','h3'),'x',arrow=False),dsm.modal(None,dsm.title('viewer-modal','T','t'),'x','',dsm.button('a'),dsm.close('viewer-modal'),comp='viewer-modal'),dsm.snackbar('T','A'),dsm.snackbar('T','A',close_attrs=''),dsm.snackbar('T',None),dsm.tooltip('T'),dsm.toast('M')]))"`).toString());
    const dsmjs = fs.readFileSync(__dirname + '/dsm.js', 'utf8').replace('"@@DSICONS@@"', JSON.stringify(Object.fromEntries(['line/close', 'line/search', 'filled/close-circle', 'line/drag-handle', 'line/check-box'].map(n => [n, global.__ICONS[`../../icons/svg/${n}.svg`].replace(/width="\d+" height="\d+"/, 'width="100%" height="100%"')]))));
    await p.evaluate(dsmjs);
    const js = await p.evaluate(() => [DSM.button({ type: 'square', app: 'primary', label: 'L' }), DSM.button({ type: 'round', size: 'large', lead: 'line/search', label: 'L' }), DSM.button({ type: 'text', app: 'accent', trail: 'line/search', label: 'L' }), DSM.button({ type: 'icon', size: 'large', aria: 'x' }), DSM.button({ type: 'iconPlain', size: 'medium', aria: 'x' }), DSM.field('text', { placeholder: 'p' }), DSM.field('search', { placeholder: 'p' }), DSM.field('area', { placeholder: 'p' }), DSM.checkbox('L', 'checked'), DSM.radio('L', ''), DSM.switch('aria-labelledby="x"', 'medium', true), DSM.switch('', 'small', false), DSM.tabs([{ label: 'A', selected: true }, { label: 'B' }, { label: 'C' }]), DSM.filterChip('L'), DSM.tag('L'), DSM.close('modal'), DSM.snackbar('T', 'A'), DSM.snackbar('T', 'A', '', ''), DSM.snackbar('T', null), DSM.tooltip('T'), DSM.toast('M')]);
    let n = 0;
    for (const [lab, list] of [['dsm.py', py], ['dsm.js', js]]) { const items = []; for (const h of list) items.push(...await p.evaluate(h => { const x = document.getElementById('h'); x.innerHTML = h; return __sk.scan(x); }, h)); n += report(items, lab); }
    console.log('\nReact 뼈대 종류:', Object.fromEntries(Object.entries(allowed).map(([k, v]) => [k, v.size])));
    await b.close(); process.exit(n ? 1 : 0);
  }
  // 시안 페이지
  const H = process.argv[2]; const spec = process.argv[3] || '1-116';
  const states = spec.includes('-') ? (([a, c]) => Array.from({ length: c - a + 1 }, (_, i) => a + i))(spec.split('-').map(Number)) : spec.split(',').map(Number);
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.goto('file://' + H + '#dev'); await p.waitForTimeout(2500); await p.evaluate(`(${SK.toString()})()`);
  const seen = new Map();
  const grab = async (tag) => { const r = await p.evaluate(() => __sk.scan(document)); for (const e of r) { const k = e.k + '|' + e.sk + '|' + e.miss.join(); if (!seen.has(k)) seen.set(k, { ...e, where: e.where + ' @' + tag }); } };
  await grab('load');
  for (const n of states) { await p.evaluate(() => { location.hash = 'dev'; }); await p.waitForTimeout(100); await p.evaluate(n => { location.hash = 'dev/' + n; }, n); await p.waitForTimeout(1300); await grab(n); }
  const bad = report([...seen.values()], H.split('/').pop());
  if (errs.length) console.log('\n페이지 에러', errs.length, errs.slice(0, 5));
  await b.close(); process.exit(bad ? 1 : 0);
})();
