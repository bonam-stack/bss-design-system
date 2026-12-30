// 동작 검사: 빌드한 @bss/ds 묶음(v2/package/dist)을 실제 브라우저에서 클릭 · 키보드로 움직여 본다.
// ref 전달 · 글꼴(포털과 같은 Pretendard) · 사용자 핸들러 합치기 · 클릭 · 입력 · 키보드 · 팝업(portal · 포커스 가두기 · Esc · 포커스 복귀 · 배경 클릭) · 팝업 안 Select 목록
// · 트리거에 붙어 뜨는 목록 · 달력(아래 자리가 모자라면 위로, 달력 포커스 · Esc · 단추로 복귀, 처리한 Esc 표시).
// 먼저 npm run build:ds (npm run build에 들어 있다)
import { existsSync, readFileSync } from 'node:fs';
import { V2, readJson, report } from './lib.mjs';
import { flatten, roles } from '../../src/site/interaction-core.js';

const PKG = V2 + 'package/dist/';
/** ref가 가리켜야 하는 요소 (나머지는 HTML 요소이기만 하면 된다) */
const REF_TAG = { TextField: 'INPUT', TextArea: 'TEXTAREA', SearchField: 'INPUT', PasswordField: 'INPUT', LookupField: 'INPUT', NumberField: 'INPUT', Checkbox: 'INPUT', Radio: 'INPUT', Switch: 'INPUT', DateField: 'INPUT', Button: 'BUTTON', Select: 'BUTTON', FilterChip: 'BUTTON' };

export default async function behavior(_url, b) {
  const r = report('동작 (ref · 글꼴 · 이벤트 · 키보드 · 팝업)');
  if (!existsSync(PKG + 'index.js')) {
    r.fail('v2/package/dist가 없습니다. 먼저 npm run build:ds');
    return r.done();
  }
  const { build } = await import('esbuild');
  const out = await build({
    entryPoints: [V2 + 'scripts/check/behavior/harness.tsx'],
    bundle: true,
    write: false,
    format: 'iife',
    jsx: 'automatic',
    define: { 'process.env.NODE_ENV': '"development"' },
    logLevel: 'silent',
  });
  // 색 · 모양은 바뀐 뒤의 값을 본다: 전환 도중 값을 읽지 않게 동작 줄이기로 연다 (움직임 자체는 끝에서 두 설정으로 따로 본다)
  const page = await b.newPage({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && !/useLayoutEffect|Warning: /.test(m.text()) && errors.push(m.text()));
  // 쓰는 쪽 앱처럼: 묶음의 styles.css(토큰 + 글꼴)만 올리고, 앱 글꼴은 일부러 다른 것(serif)으로 둔다 — 컴포넌트 글자가 앱 글꼴을 따라가면 잡힌다
  const TYPES = { '.css': 'text/css', '.woff2': 'font/woff2', '.js': 'text/javascript' };
  await page.route('http://ds.local/**', (route) => {
    const path = new URL(route.request().url()).pathname.slice(1);
    if (path === '' || path === 'index.html') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><html><head><link rel="stylesheet" href="styles.css"></head><body style="font-family: serif"><div id="root"></div></body></html>' });
    if (path === 'harness.js') return route.fulfill({ contentType: 'text/javascript', body: out.outputFiles[0].text });
    const f = PKG + path;
    return existsSync(f) ? route.fulfill({ contentType: TYPES[f.slice(f.lastIndexOf('.'))] || 'application/octet-stream', body: readFileSync(f) }) : route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://ds.local/');
  await page.addScriptTag({ url: 'http://ds.local/harness.js' });
  const log = () => page.evaluate(() => [...window.log]);
  const mount = async (s) => {
    await page.evaluate((n) => window.mount(n), s);
    await page.waitForTimeout(50);
  };
  const active = () => page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName);
  const inside = (sel) => page.evaluate((s) => !!document.querySelector(s)?.contains(document.activeElement), sel);
  const expect = (ok, what) => ok || r.fail(what);

  try {
    // ---------- ref ----------
    await mount('refs');
    const { refs, n } = await page.evaluate(() => ({ refs: window.refs, n: window.refCount }));
    expect(n >= 46, `ref를 받는 컴포넌트가 ${n}개뿐 (forwardRef로 내보내지 않은 컴포넌트가 있음)`);
    for (const [name, tag] of Object.entries(refs)) if (tag.startsWith('not-element')) r.fail(`${name}: ref가 DOM 요소가 아님 (${tag})`);
    for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`기본 속성으로 그리다 오류: ${e}`);
    const empty = await page.evaluate(() => Object.keys(window).length && [...document.querySelectorAll('[data-c]')].map((d) => d.getAttribute('data-c')).filter((c) => !window.refs[c]));
    for (const c of empty) r.fail(`${c}: ref가 비어 있음 (ref를 요소에 걸지 않음)`);
    for (const [name, tag] of Object.entries(REF_TAG)) expect(refs[name] === tag, `${name}: ref가 ${tag}가 아니라 ${refs[name] ?? '없음'}`);

    // ---------- 글꼴: 모든 컴포넌트 글자가 포털과 같은 Pretendard로 ----------
    // 포털(src/site/styles/fonts)과 묶음이 같은 글꼴 파일을 쓴다
    expect(readFileSync(PKG + 'fonts/PretendardVariable.woff2').equals(readFileSync(V2 + 'src/site/styles/fonts/PretendardVariable.woff2')), '글꼴: 묶음의 Pretendard 파일이 포털 글꼴 파일과 다름');
    await page.evaluate(() => document.fonts.ready);
    const font = await page.evaluate(() => {
      const loaded = [...document.fonts].some((f) => f.family.replace(/["']/g, '') === 'Pretendard' && f.status === 'loaded');
      const leaks = {};
      for (const el of document.querySelectorAll('[data-c] *')) {
        // 글자가 보이는 요소만: 바로 아래 글자가 있거나, 글을 쓰는 입력 칸(체크박스 · 라디오 · 아이콘 버튼은 글자가 없음)
        // option은 select 글자를 따른다(select를 본다). 화면 낭독기 전용 글자(1px로 숨김)는 보이지 않으므로 뺀다
        const text = el.tagName !== 'OPTION' && ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || el.matches('textarea, select, input:not([type=checkbox]):not([type=radio]):not([type=range])'));
        const box = el.getBoundingClientRect();
        if (!text || !el.getClientRects().length || (box.width <= 1 && box.height <= 1)) continue;
        const ff = getComputedStyle(el).fontFamily;
        if (!/^["']?Pretendard\b/.test(ff)) (leaks[el.closest('[data-c]').getAttribute('data-c')] ??= new Set()).add(`${el.tagName.toLowerCase()}: ${ff}`);
      }
      return { loaded, leaks: Object.entries(leaks).map(([c, s]) => `${c} (${[...s].slice(0, 2).join(' · ')})`) };
    });
    expect(font.loaded, '글꼴: styles.css만 올렸는데 Pretendard 글꼴 파일이 불러와지지 않음');
    for (const l of font.leaks) r.fail(`글꼴: 글자 스타일 토큰 없이 앱 글꼴을 따라가는 글자 — ${l}`);

    // ---------- 이벤트 합치기 · 클릭 · 입력 ----------
    await mount('events');
    const bg = () => page.$eval('#btn', (el) => getComputedStyle(el).backgroundColor);
    const bg0 = await bg();
    await page.hover('#btn');
    const bgHover = await bg();
    await page.click('#btn');
    await page.mouse.move(1200, 880);
    let l = await log();
    expect(l.includes('enter') && l.includes('leave'), 'Button: 사용자 onPointerEnter · onPointerLeave가 불리지 않음');
    expect(l.includes('focus') && l.includes('click'), 'Button: 사용자 onFocus · onClick이 불리지 않음');
    expect(bgHover !== bg0, 'Button: 사용자 핸들러를 넘기면 안의 호버 모양이 사라짐 (핸들러 덮어쓰기)');
    await page.click('#tf');
    await page.keyboard.type('abc');
    await page.keyboard.press('Tab');
    l = await log();
    expect(l.includes('blur'), 'Button: 사용자 onBlur가 불리지 않음');
    expect(l.includes('tf-focus') && l.includes('tf-blur'), 'TextField: 사용자 onFocus · onBlur가 불리지 않음');
    expect(l.includes('change:abc') && (await page.inputValue('#tf')) === 'abc', 'TextField: 입력이 onChange · 값으로 이어지지 않음');
    await page.click('#cb', { force: true });
    l = await log();
    expect(l.includes('cb:checked') || l.some((x) => x.startsWith('cb:') && x !== 'cb:unchecked'), `Checkbox: 누르면 onSelectionChange(checked)가 와야 함 (${l.filter((x) => x.startsWith('cb')).join(' · ')})`);
    expect(await page.isChecked('#cb'), 'Checkbox: 누른 뒤 체크되지 않음');
    await page.click('#sw', { force: true });
    expect((await log()).some((x) => x.startsWith('sw:')), 'Switch: 누르면 onSelectionChange가 와야 함');
    // Tabs: 화살표로 옮긴다
    await page.click('[role="tab"] >> nth=0');
    await page.keyboard.press('ArrowRight');
    expect((await log()).includes('tab:b'), 'Tabs: → 키로 다음 탭(b)으로 가지 않음');
    expect(await page.evaluate(() => document.activeElement?.getAttribute('role') === 'tab' && document.activeElement.getAttribute('aria-selected') === 'true'), 'Tabs: → 키 뒤 포커스가 고른 탭에 있지 않음');
    // Select: 키보드로 열고 고르고, Esc로 닫는다
    await page.focus('#sel');
    await page.keyboard.press('ArrowDown');
    expect(await page.isVisible('[role="listbox"]'), 'Select: ↓ 키로 목록이 열리지 않음');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    l = await log();
    expect(l.includes('select:배'), `Select: ↓ ↓ Enter로 둘째 옵션(배)을 고르지 않음 (${l.filter((x) => x.startsWith('select')).join(' · ') || '없음'})`);
    expect(l.includes('sel-focus'), 'Select: 사용자 onFocus가 불리지 않음');
    expect(!(await page.isVisible('[role="listbox"]')), 'Select: 고른 뒤 목록이 닫히지 않음');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Escape');
    expect(!(await page.isVisible('[role="listbox"]')), 'Select: Esc로 목록이 닫히지 않음');

    // ---------- 팝업 ----------
    await mount('popups');
    await page.click('#open-modal');
    await page.waitForSelector('#modal');
    expect(await page.evaluate(() => !document.getElementById('root').contains(document.getElementById('modal'))), 'Modal portal: body 위 레이어가 아니라 제자리에 그려짐');
    expect((await active()) === 'm-a', `Modal: 열리면 initialFocus(m-a)로 포커스가 가야 함 (지금 ${await active()})`);
    // 포커스 가두기: 마지막 요소에서 Tab → 첫 요소, 첫 요소에서 Shift+Tab → 마지막 요소 (모달 밖으로 나가지 않는다)
    const ends = () => page.evaluate(() => {
      const f = [...document.querySelectorAll('#modal button, #modal input')].filter((el) => !el.disabled && el.getClientRects().length);
      f[0].setAttribute('data-first', '');
      f[f.length - 1].setAttribute('data-last', '');
    });
    await ends();
    await page.focus('#modal [data-last]');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.hasAttribute('data-first')), `Modal: 마지막 요소에서 Tab하면 모달 안 첫 요소로 돌아야 함 (지금 ${await active()})`);
    await page.focus('#modal [data-first]');
    await page.keyboard.press('Shift+Tab');
    expect(await page.evaluate(() => document.activeElement?.hasAttribute('data-last')), `Modal: 첫 요소에서 Shift+Tab하면 모달 안 마지막 요소로 돌아야 함 (지금 ${await active()})`);
    await page.focus('#open-modal').catch(() => {});
    expect(await inside('#modal'), 'Modal: 모달 밖 요소로 포커스를 옮겨도 모달 안으로 돌아와야 함');
    // 모달 안 Select(portal): 목록이 잘리지 않고 눌리며, 골라도 모달은 닫히지 않는다
    await page.click('#m-sel');
    const lb = await page.$('[role="listbox"]');
    expect(!!lb && (await page.evaluate((el) => !document.getElementById('modal').contains(el), lb)), 'Modal 안 Select portal: 목록이 모달 밖 레이어로 뜨지 않음');
    if (lb) {
      const opt = await page.$('[role="listbox"] [role="option"] >> nth=1');
      const box = await opt.boundingBox();
      const hit = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('[role="option"]')?.textContent, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
      expect(hit === 'B', `Modal 안 Select: 둘째 옵션 자리에 다른 요소가 덮여 있음 (${hit})`);
      await opt.click();
      l = await log();
      expect(l.includes('m-select:B'), 'Modal 안 Select: 옵션을 눌러도 고르지 않음');
      expect(!l.includes('modal-close') && (await page.isVisible('#modal')), 'Modal 안 Select: 옵션을 누르면 모달이 닫힘');
    }
    await page.focus('#m-b');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);
    expect((await log()).includes('modal-close') && !(await page.$('#modal')), 'Modal: Esc로 닫히지 않음');
    expect((await active()) === 'open-modal', `Modal: 닫힌 뒤 연 버튼으로 포커스가 돌아와야 함 (지금 ${await active()})`);
    expect(await page.evaluate(() => document.body.style.overflow !== 'hidden'), 'Modal: 닫힌 뒤에도 화면 스크롤이 막혀 있음');

    await page.click('#open-dialog');
    await page.waitForSelector('#dialog');
    expect(await inside('#dialog'), 'Dialog: 열리면 포커스가 다이얼로그 안으로 가야 함');
    expect(await page.evaluate(() => document.body.style.overflow === 'hidden'), 'Dialog: 열린 동안 뒤 화면 스크롤을 막아야 함');
    await page.mouse.click(5, 5);
    await page.waitForTimeout(50);
    expect((await log()).includes('dialog-close') && !(await page.$('#dialog')), 'Dialog: 뒤 배경을 눌러도 닫히지 않음');
    expect((await active()) === 'open-dialog', `Dialog: 닫힌 뒤 연 버튼으로 포커스가 돌아와야 함 (지금 ${await active()})`);

    await page.click('#open-panel');
    await page.waitForSelector('#panel');
    expect(await inside('#panel'), 'SidePanel: 열리면 포커스가 패널 안으로 가야 함');
    const pb = await page.$eval('#panel', (el) => el.getBoundingClientRect().right);
    expect(Math.abs(pb - 1280) < 2, `SidePanel portal: 화면 오른쪽에 붙어야 함 (오른쪽 끝 ${pb})`);
    // 뒤 화면을 계속 쓸 수 있다: 패널이 열린 채 뒤 버튼이 눌린다
    await page.click('#open-modal');
    await page.waitForSelector('#modal');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(50);
    await page.click('#panel [aria-label="Close"], #panel .ds-side-panel__close');
    await page.waitForTimeout(50);
    expect((await log()).includes('panel-close') && !(await page.$('#panel')), 'SidePanel: 닫기 버튼으로 닫히지 않음');

    // ---------- 트리거에 붙어 뜨는 목록 · 달력 (portal) ----------
    await mount('anchored');
    const rect = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }; }, sel);
    const part = () => page.evaluate(() => document.activeElement?.getAttribute('data-part') || (document.activeElement?.hasAttribute('data-date') ? 'date' : document.activeElement?.id || document.activeElement?.tagName));
    const CAL = '[data-part="calendarLayer"]';
    const calGone = () => page.waitForSelector(CAL, { state: 'detached', timeout: 3000 }).then(() => true, () => false);
    // 화면 아래쪽 DatePicker: 마우스로 열면 위로 뒤집혀 화면 안 · 포커스가 달력 안 · Esc로 닫으면 달력 단추로
    await page.click('#dp-low [data-part="calendarButton"]');
    await page.waitForSelector(CAL);
    const cl = await rect(CAL);
    const fl = await rect('#dp-low');
    expect(cl && cl.top >= 0 && cl.bottom <= cl.vh && cl.bottom <= fl.top + 1, `DatePicker portal: 화면 아래쪽에서 연 달력이 위로 뒤집혀 화면 안에 있지 않음 (달력 ${JSON.stringify(cl)} · 필드 위 ${fl && fl.top})`);
    expect(await inside(CAL), `DatePicker: 달력 단추를 마우스로 눌러 열면 포커스가 달력 안이어야 함 (Esc가 먹게, 지금 ${await part()})`);
    await page.keyboard.press('Escape');
    expect(await calGone(), 'DatePicker: 마우스로 연 달력이 Esc로 닫히지 않음');
    expect((await part()) === 'calendarButton', `DatePicker: Esc로 닫으면 포커스가 달력 단추로 돌아와야 함 (${await part()})`);
    // 키보드로 열면 날짜 칸으로 · Shift+Tab은 단추로(열린 채) · 달력 끝 요소의 Tab은 닫고 필드 다음 요소로
    await page.keyboard.press('Enter');
    await page.waitForSelector(CAL);
    await page.waitForTimeout(50);
    expect((await part()) === 'date', `DatePicker: 키보드로 열면 포커스가 날짜 칸(고른 날 → 오늘 → 1일)이어야 함 (${await part()})`);
    await page.focus('#dp-low [data-part="calendarButton"]');
    await page.keyboard.press('Tab');
    expect(await inside(CAL), `DatePicker portal: 열린 달력의 단추에서 Tab을 누르면 달력 안으로 가야 함 (body 끝에 있어 건너뜀, ${await part()})`);
    await page.keyboard.press('Shift+Tab');
    expect((await part()) === 'calendarButton' && !!(await rect(CAL)), `DatePicker portal: 달력 첫 요소에서 Shift+Tab → 달력 단추(달력은 열린 채)여야 함 (${await part()})`);
    await page.keyboard.press('Tab');
    for (let i = 0; i < 60 && (await rect(CAL)); i++) await page.keyboard.press('Tab');
    expect(await calGone(), 'DatePicker portal: 달력 끝 요소에서 Tab을 누르면 닫혀야 함');
    expect(!(await inside(CAL)) && (await part()) !== 'BODY', `DatePicker portal: 달력 끝에서 Tab → 필드 다음 요소로 가야 함 (${await part()})`);
    // 포커스가 필드 · 달력 밖으로 나가면 닫힌다
    await page.click('#dp-low [data-part="calendarButton"]');
    await page.waitForSelector(CAL);
    await page.focus('#a-before');
    expect(await calGone(), 'DatePicker: 포커스가 다른 칸으로 가도 달력이 열린 채 남음');
    // 화면 위쪽 DatePicker는 아래로 · 달력 안 시간 목록의 Esc는 목록만 닫는다
    await page.click('#dp-top [data-part="calendarButton"]');
    await page.waitForSelector(CAL);
    const ct = await rect(CAL);
    const ft = await rect('#dp-top');
    expect(ct && ct.top >= ft.bottom - 1, `DatePicker portal: 화면 위쪽에서는 달력이 필드 아래에 떠야 함 (달력 위 ${ct && ct.top} · 필드 아래 ${ft && ft.bottom})`);
    await page.click(`${CAL} [aria-haspopup="listbox"]`);
    await page.waitForSelector(`${CAL} [role="listbox"]`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    expect(!(await page.isVisible(`${CAL} [role="listbox"]`)) && !!(await rect(CAL)), 'DatePicker: 달력 안 시간 목록을 Esc로 닫으면 달력은 열린 채여야 함');
    await page.keyboard.press('Escape');
    expect(await calGone(), 'DatePicker: 시간 목록을 닫은 뒤 Esc로 달력이 닫히지 않음');
    // 화면 아래쪽 Select(portal): 목록이 위로 뒤집혀 화면 안 · 목록을 닫은 Esc는 처리했다고 표시(바깥 Esc 처리가 함께 닫지 않게)
    await page.click('#sel-low [aria-haspopup="listbox"]');
    await page.waitForSelector('[data-part="list"]');
    const ll = await rect('[data-part="list"]');
    const sl = await rect('#sel-low');
    expect(ll && ll.top >= 0 && ll.bottom <= ll.vh && ll.bottom <= sl.top + 1, `Select portal: 화면 아래쪽에서 연 목록이 위로 뒤집혀 화면 안에 있지 않음 (목록 ${JSON.stringify(ll)} · 칸 위 ${sl && sl.top})`);
    await page.keyboard.press('Escape');
    expect((await log()).includes('esc:true'), `Select: 목록을 닫은 Esc에 preventDefault가 없음 (바깥 창의 Esc 처리가 함께 닫힘, ${(await log()).filter((x) => x.startsWith('esc')).join(' · ')})`);

    // ---------- 칸에 붙어 뜨는 목록 · 달력 2: 뒤집기 간격 · 막힌 날 · 스크롤 따라가기 · 높이 줄이기 · StrictMode ----------
    for (const strict of [true, false]) {
      const tag = strict ? ' (StrictMode)' : '';
      await page.evaluate(([n, st]) => window.mount(n, st), ['anchored2', strict]);
      await page.waitForTimeout(50);
      // 라벨 · 도움말이 있는 칸: 위로 뒤집은 목록은 라벨 위가 아니라 입력 상자 위 4px (select-list-space-offset)
      for (const [id, what] of [['sel-lab', 'portal'], ['sel-in', '제자리']]) {
        await page.click(`#${id} [aria-haspopup="listbox"]`);
        await page.waitForSelector(`[role="listbox"]`);
        const box = await rect(`#${id} [data-part="selectBox"]`);
        const list = await rect('[data-part="list"]');
        expect(box && list && Math.abs(box.top - 4 - list.bottom) <= 1, `Select ${what}${tag}: 아래 자리가 모자라 위로 뒤집은 목록이 입력 상자 위 4px에 있지 않음 (목록 아래 ${list && list.bottom} · 상자 위 ${box && box.top})`);
        // Tab으로 다음 칸으로 가면 목록이 닫힌다
        await page.keyboard.press('Tab');
        await page.waitForTimeout(250);
        expect(!(await page.isVisible('[role="listbox"]')), `Select ${what}${tag}: Tab으로 칸을 떠나도 목록이 열린 채 남음`);
      }
      // 막힌 날(min): 키보드로 열면 첫 고를 수 있는 날로
      await page.focus('#dp-min [data-part="calendarButton"]');
      await page.keyboard.press('Enter');
      await page.waitForSelector(CAL);
      await page.waitForTimeout(50);
      const day = await page.evaluate(() => { const a = document.activeElement; return a?.hasAttribute('data-date') ? `${a.getAttribute('data-date')}${a.hasAttribute('disabled') || a.getAttribute('aria-disabled') === 'true' ? ' 막힘' : ''}` : a?.getAttribute('data-part') || a?.tagName; });
      expect(day === '2026.10.20', `DatePicker${tag}: min 앞의 날(오늘 10.08)이 막혔으면 키보드로 열 때 첫 고를 수 있는 날(10.20)로 가야 함 (${day})`);
      await page.keyboard.press('Escape');
      await calGone();
      // 스크롤: 칸이 화면 위로 나가도 목록 · 달력은 칸에 붙어 함께 움직인다 (화면 끝에 붙어 남지 않게)
      await page.click('#sel-mid [aria-haspopup="listbox"]');
      await page.waitForSelector('[data-part="list"]');
      await page.evaluate(() => window.scrollBy(0, 600));
      await page.waitForTimeout(150);
      const tb = await rect('#sel-mid [data-part="selectBox"]');
      const lb = await rect('[data-part="list"]');
      expect(tb && lb && tb.bottom < 0 && Math.abs(lb.top - tb.bottom - 4) <= 1, `Select portal${tag}: 스크롤로 칸이 화면 위로 나갔는데 목록이 칸에서 떨어져 화면에 남음 (칸 아래 ${tb && tb.bottom} · 목록 위 ${lb && lb.top})`);
      await page.keyboard.press('Escape');
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(100);
      // 화면에 고정된 가운데 칸(위아래 모두 모자라고 굴릴 수도 없음): 달력은 원래 크기 그대로 화면 안에 (잘리거나 안에서 스크롤되지 않는다, 필드와는 겹칠 수 있다)
      const calScroll = () => page.evaluate((c) => { const e = document.querySelector(`${c} > [data-part="root"]`); return e ? e.scrollHeight - e.clientHeight : -1; }, CAL);
      await page.setViewportSize({ width: 1280, height: 700 });
      await page.waitForTimeout(50);
      await page.click('#dp-band [data-part="calendarButton"]');
      await page.waitForSelector(CAL);
      await page.waitForTimeout(100);
      const cb = await rect(CAL);
      const sc = await calScroll();
      expect(cb && cb.top >= 0 && cb.bottom <= 700 && sc === 0, `DatePicker portal${tag}: 위아래 모두 모자라고 굴릴 수 없을 때 달력이 원래 크기 그대로 화면 안에 있어야 함 (잘리거나 안에서 스크롤되면 안 됨, 달력 ${JSON.stringify(cb)} · 안 스크롤 ${sc})`);
      await page.keyboard.press('Escape');
      await calGone();
      // 창 높이가 달력보다 낮을 때만 달력 높이를 줄여 안에서 스크롤 (마지막 수단)
      await page.setViewportSize({ width: 1280, height: 320 });
      await page.waitForTimeout(50);
      await page.click('#dp-band [data-part="calendarButton"]');
      await page.waitForSelector(CAL);
      await page.waitForTimeout(100);
      const cs = await rect(CAL);
      const ss = await calScroll();
      expect(cs && cs.top >= 0 && cs.bottom <= 320 && ss > 0, `DatePicker portal${tag}: 창이 달력보다 낮으면 달력을 창 높이로 줄여 안에서 스크롤해야 함 (달력 ${JSON.stringify(cs)} · 안 스크롤 ${ss})`);
      await page.keyboard.press('Escape');
      await calGone();
      await page.setViewportSize({ width: 1280, height: 900 });
      for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`목록 · 달력을 열다 오류${tag}: ${e}`);
    }

    // ---------- 칸에 붙어 뜨는 목록 · 달력 3 ----------
    await page.setViewportSize({ width: 1280, height: 900 });
    await mount('anchored3');
    // 위로 뒤집힌 dateTime 달력: 시간 목록을 열고(달력 아래로 넘침) 굴리거나 창 크기가 바뀌어도 달력은 칸에 붙어 있다 (목록 넘침으로 높이를 부풀려 뛰지 않게)
    await page.click('#tt [data-part="calendarButton"]');
    await page.waitForSelector(CAL);
    await page.waitForTimeout(100);
    const ttBox = await rect('#tt [data-part="controlGroup"]');
    const tt0 = await rect(CAL);
    await page.click(`${CAL} [aria-haspopup="listbox"]`);
    await page.waitForSelector(`${CAL} [role="listbox"]`);
    await page.evaluate((c) => {
      const ul = document.querySelector(`${c} [role="listbox"]`);
      if (ul) ul.scrollTop = 120;
      window.dispatchEvent(new Event('resize'));
    }, CAL);
    await page.waitForTimeout(150);
    const tt1 = await rect(CAL);
    expect(tt0 && tt1 && ttBox && tt0.bottom <= ttBox.top + 1 && Math.abs(tt1.bottom - tt0.bottom) <= 1, `DatePicker portal: 위로 뒤집힌 달력이 시간 목록을 열고 굴리면 칸에서 떨어짐 (달력 아래 ${tt0 && tt0.bottom} → ${tt1 && tt1.bottom} · 칸 위 ${ttBox && ttBox.top})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await page.keyboard.press('Escape');
    await calGone();
    // 넘침을 자르는 상자 맨 위의 제자리 Select: 상자 밖(위)으로 뒤집어 잘리지 않고 아래로 연다
    await page.click('#clipsel [aria-haspopup="listbox"]');
    await page.waitForSelector('#clipsel [role="listbox"]');
    const cbx = await rect('#clipsel [data-part="selectBox"]');
    const clst = await rect('#clipsel [data-part="list"]');
    expect(cbx && clst && clst.top >= cbx.bottom - 1, `Select 제자리: 넘침을 자르는 상자 맨 위에서 연 목록이 상자 밖(위)으로 뒤집혀 잘림 (목록 위 ${clst && clst.top} · 칸 아래 ${cbx && cbx.bottom})`);
    await page.keyboard.press('Escape');
    // CSS zoom 2 안의 제자리 Select: 위로 뒤집은 목록이 칸 위 8px(4px × 2)
    await page.click('#zoomsel [aria-haspopup="listbox"]');
    await page.waitForSelector('#zoomsel [role="listbox"]');
    const zb = await rect('#zoomsel [data-part="selectBox"]');
    const zl = await rect('#zoomsel [data-part="list"]');
    expect(zb && zl && Math.abs(zb.top - 8 - zl.bottom) <= 1.5, `Select 제자리(CSS zoom 2): 위로 뒤집은 목록이 칸 위 8px(4px × 2)에 있지 않음 (목록 아래 ${zl && zl.bottom} · 칸 위 ${zb && zb.top})`);
    await page.keyboard.press('Escape');
    // 스크롤 상자에 가려 숨긴 달력: 포커스는 달력 단추로, 거기서 Tab은 다음 요소로 가고 달력은 닫힌다 (Tab을 삼키지 않는다)
    await page.focus('#hidbox [data-part="calendarButton"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector(CAL);
    await page.waitForTimeout(50);
    await page.evaluate(() => (document.getElementById('hidbox').scrollTop = 300));
    await page.waitForTimeout(150);
    const hp = await part();
    expect(hp === 'calendarButton', `DatePicker portal: 칸이 스크롤 상자에 가려지면 달력 안 포커스는 달력 단추로 가야 함 (${hp})`);
    await page.keyboard.press('Tab');
    await page.waitForTimeout(100);
    const hn = await part();
    expect(hn !== 'calendarButton' && (await calGone()), `DatePicker portal: 숨긴 달력의 단추에서 Tab이 막힘 (${hn})`);
    if (await page.$(CAL)) {
      await page.keyboard.press('Escape');
      await calGone();
    }
    // 달력 끝에서 Tab으로 떠나도 onOpenChange(false)는 한 번만
    await page.evaluate(() => (document.getElementById('hidbox').scrollTop = 0));
    await page.waitForTimeout(50);
    const ocBefore = (await log()).filter((l) => l === 'oc:false').length;
    await page.focus('#hidbox [data-part="calendarButton"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector(CAL);
    await page.waitForTimeout(50);
    for (let i = 0; i < 60 && (await inside(CAL)); i++) await page.keyboard.press('Tab');
    await calGone();
    const ocN = (await log()).filter((l) => l === 'oc:false').length - ocBefore;
    expect(ocN === 1, `DatePicker: 달력 끝에서 Tab으로 떠날 때 onOpenChange(false)가 ${ocN}번 불림 (한 번이어야 함)`);
    // 달력 PageUp · PageDown: 옮긴 달에 없는 날(31일)이면 그 달 마지막 날
    await page.focus('#pg [data-date="2026.10.31"]');
    await page.keyboard.press('PageUp');
    await page.waitForTimeout(100);
    const pu = await page.evaluate(() => document.activeElement?.getAttribute('data-date'));
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(100);
    const pd = await page.evaluate(() => document.activeElement?.getAttribute('data-date'));
    expect(pu === '2026.09.30' && pd === '2026.10.30', `Calendar: 10.31에서 PageUp → 9.30, 다시 PageDown → 10.30이어야 함 (${pu} → ${pd})`);
    for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`목록 · 달력 3에서 오류: ${e}`);

    // ---------- 칸에 붙어 뜨는 목록 · 달력 4: 위아래 모두 모자라면(창 높이 700, 칸이 가운데쯤) 열 때 화면을 굴려 자리를 만든다 ----------
    for (const strict of [false, true]) {
      const tag = strict ? ' (StrictMode)' : '';
      await page.setViewportSize({ width: 1280, height: 700 });
      await page.evaluate(([n, st]) => window.mount(n, st), ['anchored4', strict]);
      await page.waitForTimeout(80);
      const LIST = '[data-part="list"]';
      /** 칸(전체 아래 끝 · 입력 상자) · 문서와 안쪽 상자의 스크롤 · 창 높이 */
      const geo = (id) => page.evaluate((id) => {
        const w = document.getElementById(id);
        const r = w.firstElementChild.getBoundingClientRect();
        const b = (w.querySelector('[data-part="controlGroup"]') || w.querySelector('[data-part="selectBox"]')).getBoundingClientRect();
        return { rb: r.bottom, bt: b.top, bb: b.bottom, sy: scrollY, box: document.getElementById('rm-box').scrollTop, hid: document.getElementById('rm-hid').scrollTop, vh: document.documentElement.clientHeight };
      }, id);
      /** 팝업의 화면 위 · 아래와 자리 잡기에 쓰는 높이(바깥 여백 포함) */
      const pop = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const cs = getComputedStyle(e); const q = e.getBoundingClientRect(); return { top: q.top, bottom: q.bottom, h: e.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom) }; }, sel);
      /** 칸을 화면 y 위치에 두고(문서 · 안쪽 상자 스크롤) 연다. how: click · key */
      const openAt = async (id, sel, place, how = 'click') => {
        await page.evaluate(place, id);
        await page.waitForTimeout(80);
        const g0 = await geo(id);
        const btn = `#${id} [data-part="calendarButton"], #${id} [aria-haspopup="listbox"]`;
        if (how === 'key') {
          await page.focus(btn);
          await page.keyboard.press(sel === CAL ? 'Enter' : 'ArrowDown');
        } else await page.click(btn);
        await page.waitForSelector(sel);
        await page.waitForTimeout(150);
        return { g0, g1: await geo(id), p: await pop(sel) };
      };
      /** 팝업이 칸(입력 상자 · 칸 아래 끝)과 겹치지 않고 화면 안 · 입력 상자도 화면 안 */
      const clear = ({ g1, p }) => p && (p.top >= g1.rb - 1 || p.bottom <= g1.bt + 1) && p.top >= -1 && p.bottom <= g1.vh + 1 && g1.bt >= -1 && g1.bb <= g1.vh + 1;
      const close = async (sel) => {
        await page.keyboard.press('Escape');
        await page.waitForSelector(sel, { state: 'detached', timeout: 3000 }).catch(() => {});
      };
      // 문서 가운데: 덜 굴리는 쪽으로 (아래 자리 = 칸 아래 끝 + 높이 - 창 높이, 위 자리 = 높이 - 상자 위 끝)
      for (const [id, sel, what] of [['rm-a', CAL, 'DatePicker'], ['rm-sel', LIST, 'Select']]) {
        const o = await openAt(id, sel, (id) => { const w = document.getElementById(id); window.scrollTo(0, window.scrollY + w.getBoundingClientRect().top - 330); }, 'click');
        const needB = o.g0.rb + o.p.h - o.g0.vh;
        const needA = o.p.h - o.g0.bt;
        const want = needB <= needA ? needB : -needA;
        const d = o.g1.sy - o.g0.sy;
        expect(needB > 0 && needA > 0 && clear(o) && Math.abs(d - want) <= 2, `${what} portal${tag}: 가운데 칸에서 열면 화면을 덜 굴리는 쪽으로 ${Math.round(want)}px 굴려 칸을 덮지 않아야 함 (굴린 양 ${Math.round(d)} · 팝업 ${o.p && Math.round(o.p.top)}~${o.p && Math.round(o.p.bottom)} · 칸 ${Math.round(o.g1.bt)}~${Math.round(o.g1.rb)})`);
        // 연 뒤 창 크기가 바뀌어도 다시 굴리지 않는다
        await page.setViewportSize({ width: 1280, height: 690 });
        await page.waitForTimeout(120);
        const sy2 = await page.evaluate(() => scrollY);
        expect(Math.abs(sy2 - o.g1.sy) <= 1, `${what} portal${tag}: 연 뒤 창 크기가 바뀌었는데 화면을 또 굴림 (${Math.round(o.g1.sy)} → ${Math.round(sy2)})`);
        await page.setViewportSize({ width: 1280, height: 700 });
        await close(sel);
        await page.waitForTimeout(80);
      }
      // 같은 자리에서 다시 열면(이미 들어감) 굴리지 않는다
      {
        await page.click('#rm-a [data-part="calendarButton"]');
        await page.waitForSelector(CAL);
        await page.waitForTimeout(150);
        const sy0 = await page.evaluate(() => scrollY);
        await close(CAL);
        await page.waitForTimeout(50);
        const sy1 = await page.evaluate(() => scrollY);
        await page.click('#rm-a [data-part="calendarButton"]');
        await page.waitForSelector(CAL);
        await page.waitForTimeout(150);
        const sy2 = await page.evaluate(() => scrollY);
        expect(Math.abs(sy2 - sy1) <= 1 && Math.abs(sy1 - sy0) <= 1, `DatePicker portal${tag}: 자리가 있는데 다시 열 때 화면을 굴림 (${Math.round(sy1)} → ${Math.round(sy2)})`);
        await close(CAL);
      }
      // 문서 위 끝 근처(위로는 다 굴릴 수 없음): 키보드로 열어도 아래 자리로
      {
        const o = await openAt('rm-top', CAL, () => window.scrollTo(0, 20), 'key');
        const needB = o.g0.rb + o.p.h - o.g0.vh;
        const d = o.g1.sy - o.g0.sy;
        // 전제: 위아래 모두 모자라고, 위 자리는 문서 위 끝까지 굴려도 모자람
        expect(needB > 0 && o.p.h > o.g0.bt && o.p.h - o.g0.bt > o.g0.sy && clear(o) && o.p.top >= o.g1.rb - 1 && Math.abs(d - needB) <= 2, `DatePicker portal${tag}: 문서 위 끝 근처에서는 아래로 ${Math.round(needB)}px 굴려 칸 아래에 띄워야 함 (굴린 양 ${Math.round(d)} · 달력 위 ${o.p && Math.round(o.p.top)} · 칸 아래 ${Math.round(o.g1.rb)})`);
        await close(CAL);
      }
      // 문서 아래 끝(아래로는 굴릴 수 없음): 위로 굴려 칸 위에
      {
        const o = await openAt('rm-end', CAL, () => window.scrollTo(0, document.documentElement.scrollHeight), 'click');
        const needA = o.p.h - o.g0.bt;
        const d = o.g1.sy - o.g0.sy;
        expect(needA > 0 && o.g0.rb + o.p.h > o.g0.vh && clear(o) && o.p.bottom <= o.g1.bt + 1 && Math.abs(d + needA) <= 2, `DatePicker portal${tag}: 문서 아래 끝에서는 위로 ${Math.round(needA)}px 굴려 칸 위에 띄워야 함 (굴린 양 ${Math.round(d)} · 달력 아래 ${o.p && Math.round(o.p.bottom)} · 칸 위 ${Math.round(o.g1.bt)})`);
        await close(CAL);
      }
      // 안쪽 굴림 상자: 그 상자부터 굴린다 (문서는 그대로) · 칸은 상자 안에 남는다
      {
        const o = await openAt('rm-in', CAL, () => {
          const bx = document.getElementById('rm-box');
          window.scrollTo(0, window.scrollY + bx.getBoundingClientRect().top - 100);
          bx.scrollTop = 470;
        }, 'click');
        const needB = o.g0.rb + o.p.h - o.g0.vh;
        const needA = o.p.h - o.g0.bt;
        const want = needB > 0 && needA > 0 ? (needB <= needA ? needB : -needA) : NaN;
        const db = o.g1.box - o.g0.box;
        const inBox = await page.evaluate(() => { const q = document.getElementById('rm-box').getBoundingClientRect(); const b = document.querySelector('#rm-in [data-part="controlGroup"]').getBoundingClientRect(); return b.top >= q.top - 1 && b.bottom <= q.bottom + 1; });
        expect(clear(o) && Math.abs(o.g1.sy - o.g0.sy) <= 1 && Math.abs(db - want) <= 2 && inBox, `DatePicker portal${tag}: 안쪽 굴림 상자 안의 칸은 그 상자를 ${Math.round(want)}px 굴려 자리를 만들어야 함 (상자 ${Math.round(db)} · 문서 ${Math.round(o.g1.sy - o.g0.sy)} · 칸이 상자 안 ${inBox})`);
        await close(CAL);
      }
      // overflow hidden 상자는 굴리지 않는다 (사용자가 되돌릴 수 없다) — 문서를 굴린다
      {
        const o = await openAt('rm-hin', CAL, () => {
          const hb = document.getElementById('rm-hid');
          hb.scrollTop = 200;
          const f = document.querySelector('#rm-hin [data-part="controlGroup"]');
          window.scrollTo(0, window.scrollY + f.getBoundingClientRect().top - 330);
        }, 'click');
        expect(o.g1.hid === 200 && clear(o) && Math.abs(o.g1.sy - o.g0.sy) > 1, `DatePicker portal${tag}: overflow hidden 상자 안의 칸은 그 상자가 아니라 문서를 굴려야 함 (hidden 상자 ${o.g0.hid} → ${o.g1.hid} · 문서 ${Math.round(o.g1.sy - o.g0.sy)})`);
        await close(CAL);
      }
      // 굴려도 움직이지 않는 칸(sticky로 붙음): 굴리지 않고 원래처럼 화면 안으로 민다
      {
        const o = await openAt('rm-sticky', CAL, () => window.scrollTo(0, 800), 'click');
        expect(Math.abs(o.g1.sy - o.g0.sy) <= 1 && o.p.top >= -1 && o.p.bottom <= o.g1.vh + 1, `DatePicker portal${tag}: sticky로 붙은 칸은 굴려도 움직이지 않으니 화면을 굴리지 않아야 함 (문서 ${Math.round(o.g0.sy)} → ${Math.round(o.g1.sy)})`);
        await close(CAL);
      }
      // 처음부터 펼친 달력(사용자가 열지 않음)은 화면을 움직이지 않는다
      {
        await page.evaluate(() => window.scrollTo(0, 1308 - 330));
        await page.waitForTimeout(80);
        const sy0 = await page.evaluate(() => scrollY);
        await page.evaluate(() => document.getElementById('rm-prog-btn').click());
        await page.waitForSelector(CAL);
        await page.waitForTimeout(150);
        const sy1 = await page.evaluate(() => scrollY);
        expect(Math.abs(sy1 - sy0) <= 1, `DatePicker portal${tag}: 처음부터 펼쳐 둔 달력이 화면을 굴림 (${Math.round(sy0)} → ${Math.round(sy1)})`);
        // 펼쳐 둔 달력은 바깥을 눌러도 닫히지 않는다: 달력 단추로 닫는다
        await page.click('#rm-prog [data-part="calendarButton"]');
        await page.waitForSelector(CAL, { state: 'detached', timeout: 3000 }).catch(() => {});
      }
      // 모달(뒤 화면 스크롤을 막음) 안의 칸: 뒤 문서를 굴리지 않는다
      {
        await page.evaluate(() => window.scrollTo(0, 1200));
        await page.waitForTimeout(50);
        await page.evaluate(() => document.getElementById('rm-modal-btn').click());
        await page.waitForSelector('#rm-modal');
        await page.waitForTimeout(350);
        const sy0 = await page.evaluate(() => scrollY);
        await page.click('#rm-mdp [data-part="calendarButton"]');
        await page.waitForSelector(CAL);
        await page.waitForTimeout(150);
        const sy1 = await page.evaluate(() => scrollY);
        const mp = await pop(CAL);
        expect(Math.abs(sy1 - sy0) <= 1 && mp && mp.top >= -1 && mp.bottom <= 701, `DatePicker portal${tag}: 모달 안 달력을 열며 스크롤을 막은 뒤 문서를 굴림 (${Math.round(sy0)} → ${Math.round(sy1)})`);
        await close(CAL);
        await page.keyboard.press('Escape');
        await page.waitForTimeout(350);
      }
      for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`목록 · 달력 4에서 오류${tag}: ${e}`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    // ---------- 칸에 붙어 뜨는 목록 · 달력 5: 굴려서 볼 수 없는 제자리 목록은 넓은 쪽에 줄여서 · 키보드로 옮긴 옵션 따라 목록 굴리기 · 막힌 날 PageUp/PageDown ----------
    for (const strict of [false, true]) {
      const tag = strict ? ' (StrictMode)' : '';
      /** 목록 · 칸 · 목록 안 스크롤 크기 · 키보드로 옮긴 옵션 자리 */
      const lg = (id, clip) => page.evaluate(([id, clip]) => {
        const btn = document.querySelector(`#${id} [aria-haspopup="listbox"]`);
        const box = document.querySelector(`#${id} [data-part="selectBox"]`)?.getBoundingClientRect();
        const l = document.querySelector(`#${id} [data-part="list"]`)?.getBoundingClientRect();
        const ul = document.querySelector(`#${id} [role="listbox"]`);
        const c = clip ? document.getElementById(clip).getBoundingClientRect() : null;
        const a = btn?.getAttribute('aria-activedescendant') ? document.getElementById(btn.getAttribute('aria-activedescendant')) : null;
        const ar = a?.getBoundingClientRect();
        const u = ul?.getBoundingClientRect();
        if (!box || !l || !ul || !u) return null;
        return { bt: box.top, bb: box.bottom, lt: l.top, lb: l.bottom, sh: ul.scrollHeight, ch: ul.clientHeight, ct: c?.top, cb: c?.bottom, act: a ? { t: ar.top, b: ar.bottom, text: a.textContent, inList: ar.top >= u.top - 1 && ar.bottom <= u.bottom + 1 } : null };
      }, [id, clip]);
      const openSel = async (id) => {
        await page.click(`#${id} [aria-haspopup="listbox"]`);
        await page.waitForSelector(`#${id} [role="listbox"]`);
        await page.waitForTimeout(150);
      };
      /** 키보드로 마지막 옵션까지 옮긴다 (열린 목록에서 ArrowDown 12번: 처음 → 옵션 12) */
      const toLast = async () => {
        for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
        await page.waitForTimeout(120);
      };
      const shut = async () => {
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
      };
      // 화면 아래에 고정된 띠 안의 제자리 Select (창 높이 320): 아래로 두면 화면 밖이라 닿을 수 없다 → 넓은 쪽(위)에 두고 높이를 줄여 다 보이게
      await page.setViewportSize({ width: 1280, height: 600 });
      await page.evaluate(([n, st]) => window.mount(n, st), ['fixedBand', strict]);
      await page.waitForTimeout(80);
      // 자리가 넉넉할 때의 목록 안 높이 (7개 상한)
      await openSel('fb-sel');
      const cap = (await lg('fb-sel'))?.ch;
      await shut();
      await page.setViewportSize({ width: 1280, height: 320 });
      await page.waitForTimeout(80);
      for (const id of ['fb-sel', 'fb-sel2']) {
        await openSel(id);
        const g = await lg(id);
        expect(g && g.lt >= -0.5 && g.lb <= g.bt + 0.5 && g.sh > g.ch + 1, `Select 제자리(화면에 고정된 띠 · 창 높이 320${tag}, ${id}): 위아래 모두 모자라면 넓은 쪽(위)에 두고 높이를 줄여 화면 안에 다 보여야 함 (목록 ${g && Math.round(g.lt)}~${g && Math.round(g.lb)} · 칸 위 ${g && Math.round(g.bt)} · 목록 안 ${g && g.sh}/${g && g.ch})`);
        await toLast();
        const k = await lg(id);
        expect(k?.act && k.act.inList && /12/.test(k.act.text), `Select(${id}${tag}): 키보드로 옮긴 마지막 옵션이 줄인 목록 안에 보이지 않음 (${JSON.stringify(k?.act)})`);
        // 줄인 채 연 뒤 창이 커져도 7개 상한을 넘겨 늘어나지 않는다 (다시 잴 때 전체 옵션 높이로 되돌리지 않게)
        if (id === 'fb-sel') {
          await page.setViewportSize({ width: 1280, height: 460 });
          await page.waitForTimeout(150);
          const g2 = await lg(id);
          expect(cap && g2 && g2.ch <= cap + 1, `Select(${id}${tag}): 줄인 채 연 뒤 창 높이가 커지면 7개 상한(목록 안 ${cap})까지만 늘어나야 함 (지금 ${g2 && g2.ch})`);
          await page.setViewportSize({ width: 1280, height: 320 });
          await page.waitForTimeout(80);
        }
        await shut();
      }
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.evaluate(([n, st]) => window.mount(n, st), ['anchored5', strict]);
      await page.waitForTimeout(80);
      // overflow hidden 상자 가운데의 제자리 Select: 아래로 두면 상자에 잘려 닿을 수 없다 → 상자 안 넓은 쪽에 줄여서
      await openSel('hb-sel');
      const hb = await lg('hb-sel', 'hb');
      expect(hb && hb.lt >= hb.ct - 0.5 && hb.lb <= hb.cb + 0.5 && hb.sh > hb.ch + 1, `Select 제자리(overflow hidden 상자${tag}): 위아래 모두 모자라면 상자 안 넓은 쪽에 줄여서 보여야 함 (목록 ${hb && Math.round(hb.lt)}~${hb && Math.round(hb.lb)} · 상자 ${hb && Math.round(hb.ct)}~${hb && Math.round(hb.cb)})`);
      await shut();
      // 굴림 상자(overflow auto) 안이면 전처럼 아래로 원래 높이 (상자 스크롤이 늘어나 굴려서 볼 수 있다)
      await openSel('sb-sel');
      const sb = await lg('sb-sel', 'sb');
      expect(sb && sb.lt >= sb.bb - 1 && sb.lb > sb.cb && sb.ch > 200, `Select 제자리(굴림 상자${tag}): 위아래 모두 모자라면 전처럼 아래로 원래 높이여야 함 (목록 ${sb && Math.round(sb.lt)}~${sb && Math.round(sb.lb)} · 칸 아래 ${sb && Math.round(sb.bb)} · 목록 안 높이 ${sb && sb.ch})`);
      await shut();
      // 문서의 Select(옵션 12개 · 7개까지 보임): 키보드로 옮긴 옵션이 목록 스크롤 밖으로 숨지 않는다
      await page.focus('#kb-sel [aria-haspopup="listbox"]');
      await page.keyboard.press('ArrowDown');
      await page.waitForSelector('#kb-sel [role="listbox"]');
      for (let i = 0; i < 11; i++) await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(120);
      const kb = await lg('kb-sel');
      expect(kb?.act && kb.act.inList && /12/.test(kb.act.text), `Select${tag}: 키보드로 옵션 12까지 옮기면 그 옵션이 목록 안에 보여야 함 (${JSON.stringify(kb?.act)})`);
      await shut();
      // 주말이 막힌 달력: PageUp · PageDown은 옮긴 달 안에서 고를 수 있는 날로 (옆 달로 넘어가지 않게)
      await page.focus('#pgw [data-date="2026.03.31"]');
      await page.keyboard.press('PageUp');
      await page.waitForTimeout(100);
      const wu = await page.evaluate(() => document.activeElement?.getAttribute('data-date'));
      await page.focus('#pgw2 [data-date="2026.07.01"]');
      await page.keyboard.press('PageDown');
      await page.waitForTimeout(100);
      const wd = await page.evaluate(() => document.activeElement?.getAttribute('data-date'));
      expect(wu === '2026.02.27' && wd === '2026.08.03', `Calendar(주말 막힘${tag}): PageUp 3.31 → 2.27 · PageDown 7.01 → 8.03이어야 함 (옆 달로 넘어가지 않게) (${wu} · ${wd})`);
      for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`목록 · 달력 5에서 오류${tag}: ${e}`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    // ---------- 칸에 붙어 뜨는 목록 · 달력 6: sticky이면서 넘침 상자 · CSS zoom 안의 굴림 상자 · portal Select의 스크롤바 ----------
    for (const strict of [false, true]) {
      const tag = strict ? ' (StrictMode)' : '';
      await page.setViewportSize({ width: 1280, height: 700 });
      await page.evaluate(([n, st]) => window.mount(n, st), ['anchored6', strict]);
      await page.waitForTimeout(80);
      /** 문서 · 사이드바 스크롤, 칸(입력 상자) · 달력 자리 */
      const st = (id) => page.evaluate((id) => {
        const b = document.querySelector(`#${id} [data-part="controlGroup"]`).getBoundingClientRect();
        const c = document.querySelector('[data-part="calendarLayer"]')?.getBoundingClientRect();
        return { sy: scrollY, side: document.getElementById('ss-side').scrollTop, bt: b.top, bb: b.bottom, ct: c?.top, cb: c?.bottom };
      }, id);
      const openCal = async (id) => {
        await page.click(`#${id} [data-part="calendarButton"]`);
        await page.waitForSelector(CAL);
        await page.waitForTimeout(150);
      };
      const shut = async () => {
        await page.keyboard.press('Escape');
        await page.waitForSelector(CAL, { state: 'detached', timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(80);
      };
      // sticky 사이드바(overflow-y auto) 안의 칸: 사이드바를 굴려 자리를 만들고 문서는 굴리지 않는다
      await page.evaluate(() => {
        window.scrollTo(0, 1000);
        const s = document.getElementById('ss-side');
        s.scrollTop += document.getElementById('ss-a').getBoundingClientRect().top - 330;
      });
      await page.waitForTimeout(80);
      const a0 = await st('ss-a');
      await openCal('ss-a');
      const a1 = await st('ss-a');
      const aClear = a1.ct != null && (a1.ct >= a1.bb - 1 || a1.cb <= a1.bt + 1);
      expect(Math.abs(a1.sy - a0.sy) <= 1 && a1.side !== a0.side && aClear, `DatePicker portal${tag}: sticky 사이드바(overflow-y auto) 안의 칸은 사이드바를 굴려 자리를 만들고 문서는 그대로여야 함 (문서 ${Math.round(a0.sy)} → ${Math.round(a1.sy)} · 사이드바 ${Math.round(a0.side)} → ${Math.round(a1.side)} · 달력 ${a1.ct && Math.round(a1.ct)}~${a1.cb && Math.round(a1.cb)} · 칸 ${Math.round(a1.bt)}~${Math.round(a1.bb)})`);
      await shut();
      // overflow hidden인 sticky 카드 안의 칸: 굴려도 움직이지 않으니 아무것도 굴리지 않는다
      await page.evaluate(() => window.scrollTo(0, 800));
      await page.waitForTimeout(80);
      const b0 = await st('ss-b');
      await openCal('ss-b');
      const b1 = await st('ss-b');
      expect(Math.abs(b1.sy - b0.sy) <= 1 && b1.ct >= -1 && b1.cb <= 701, `DatePicker portal${tag}: overflow hidden인 sticky 카드 안의 칸은 화면을 굴리지 않아야 함 (문서 ${Math.round(b0.sy)} → ${Math.round(b1.sy)})`);
      await shut();
      // portal Select(옵션 12개 · 7개까지 보임): 열자마자 스크롤바가 보인다 (목록이 붙은 다음 그림에서 다시 맞춤)
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(50);
      await page.click('#ss-sel [aria-haspopup="listbox"]');
      await page.waitForSelector('[role="listbox"]');
      await page.waitForTimeout(150);
      const bar = await page.evaluate(() => { const ul = document.querySelector('[role="listbox"]'); return { over: ul.scrollHeight > ul.clientHeight + 1, bar: !!document.querySelector('[data-part="list"] [data-part="scrollbar"]') }; });
      expect(bar.over && bar.bar, `Select portal${tag}: 옵션이 7개를 넘으면 열자마자 스크롤바가 보여야 함 (넘침 ${bar.over} · 스크롤바 ${bar.bar})`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);
      // 옵션이 없는 Select: 눌러도 빈 목록을 열지 않는다 (열린 빈 띠가 Esc로도 닫히지 않던 것)
      await page.click('#ss-empty [aria-haspopup="listbox"]');
      await page.waitForTimeout(100);
      const em = await page.evaluate(() => ({ exp: document.querySelector('#ss-empty [aria-haspopup="listbox"]').getAttribute('aria-expanded'), list: !!document.querySelector('#ss-empty [role="listbox"]') }));
      expect(em.exp === 'false' && !em.list, `Select${tag}: 옵션이 없으면 눌러도 빈 목록을 열지 않아야 함 (aria-expanded ${em.exp} · 목록 ${em.list})`);
      // CSS zoom 0.5 안의 굴림 상자(맨 아래까지 굴림): 칸을 상자 밖으로 굴려 보내지 않는다 — 달력이 숨거나 칸이 가려지면 안 된다
      await page.evaluate(([n, st]) => window.mount(n, st), ['zoomBox', strict]);
      await page.waitForTimeout(80);
      await page.evaluate(() => { const b = document.getElementById('zm-box'); b.scrollTop = b.scrollHeight; });
      await page.waitForTimeout(80);
      await page.click('#zm-a [data-part="calendarButton"]');
      await page.waitForSelector(CAL, { state: 'attached' });
      await page.waitForTimeout(150);
      const z = await page.evaluate(() => {
        const box = document.getElementById('zm-box');
        const q = box.getBoundingClientRect();
        const f = document.querySelector('#zm-a [data-part="controlGroup"]').getBoundingClientRect();
        const cal = document.querySelector('[data-part="calendarLayer"]');
        return { vis: getComputedStyle(cal).visibility, inBox: f.top >= q.top - 1 && f.bottom <= q.bottom + 1, ft: f.top, fb: f.bottom, qt: q.top, qb: q.bottom };
      });
      expect(z.vis !== 'hidden' && z.inBox, `DatePicker portal${tag}: CSS zoom 0.5 안의 굴림 상자에서 열면 칸이 상자 안에 남고 달력이 보여야 함 (달력 ${z.vis} · 칸 ${Math.round(z.ft)}~${Math.round(z.fb)} · 상자 ${Math.round(z.qt)}~${Math.round(z.qb)})`);
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`목록 · 달력 6에서 오류${tag}: ${e}`);
    }
    await page.setViewportSize({ width: 1280, height: 900 });

    // ---------- 숨긴 라벨 대신 넘긴 이름 · 키보드로 누른 지우기 단추 · NumberField 입력 중 증감 ----------
    {
      await mount('fixes4');
      await page.waitForSelector('#f4-after');
      // 라벨을 숨긴 Checkbox · Radio: 쓰는 쪽이 넘긴 aria-label이 기본 글(label 'Label')에 덮이지 않는다 (그리드 '전체 선택' · '행 선택')
      const names = await page.evaluate(() => Object.fromEntries(['f4-gh', 'f4-grh', 'f4-cb', 'f4-rd'].map((id) => [id, document.querySelector(`#${id} input`)?.getAttribute('aria-label')])));
      expect(names['f4-gh'] === '전체 선택' && names['f4-grh'] === '행 선택' && names['f4-cb'] === '약관 동의' && names['f4-rd'] === '개인', `Checkbox · Radio: 라벨을 숨겨도 넘긴 aria-label이 이름이어야 함 (GridHeader '전체 선택' · GridRowHeader '행 선택' · Checkbox '약관 동의' · Radio '개인'): ${JSON.stringify(names)}`);
      // 키보드로 지우기 단추를 누르면 값이 비고 포커스는 입력 칸으로 (단추가 사라져 문서로 빠지지 않게)
      for (const [id, what] of [['f4-tf', 'TextField'], ['f4-sf', 'SearchField']]) {
        await page.focus(`#${id} [data-part="clearButton"]`);
        await page.keyboard.press('Enter');
        await page.waitForTimeout(80);
        const st = await page.evaluate((id) => { const i = document.querySelector(`#${id} input`); return { v: i.value, on: document.activeElement === i, act: document.activeElement?.tagName }; }, id);
        expect(st.v === '' && st.on, `${what}: 키보드로 지우기 단추를 누르면 값이 비고 포커스가 입력 칸으로 가야 함 (값 '${st.v}' · 포커스 ${st.act})`);
      }
      // NumberField: 입력 칸에 포커스가 있는 동안 −/+ 를 누르면 보이는 글자도 바뀌고, 흐려진 뒤 되돌아가지 않는다 (단위 글자 suffix · 직접 입력 · 방향키)
      const sv = (id) => page.evaluate((id) => document.querySelector(`#${id} input`).value, id);
      await page.click('#f4-st input');
      await page.click('#f4-st [aria-label="늘리기"]');
      await page.waitForTimeout(50);
      const s1 = await sv('f4-st');
      await page.click('#f4-after');
      await page.waitForTimeout(50);
      const s2 = await sv('f4-st');
      expect(s1 === '4' && s2 === '4개', `NumberField(suffix): 포커스 중 + 를 누르면 글자가 4로 바뀌고 흐려진 뒤에도 4개여야 함 (누른 뒤 '${s1}' · 흐려진 뒤 '${s2}')`);
      await page.click('#f4-st2 input');
      await page.fill('#f4-st2 input', '7');
      await page.click('#f4-st2 [aria-label="늘리기"]');
      await page.waitForTimeout(50);
      const t1 = await sv('f4-st2');
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(50);
      const t2 = await sv('f4-st2');
      await page.click('#f4-after');
      await page.waitForTimeout(50);
      const t3 = await sv('f4-st2');
      expect(t1 === '8' && t2 === '6' && t3 === '6', `NumberField: 7을 입력하고 + → 8, 방향키 아래 두 번 → 6, 흐려진 뒤에도 6이어야 함 (${t1} · ${t2} · ${t3})`);
      // 경계 값: 값이 min(0)인데 5를 쳐 두면 − 단추가 열려 4, 값이 max(10)인데 3을 쳐 두면 + 단추로 4 (단추 막힘도 입력 중인 수 기준 · 막혀 있으면 눌러도 그대로)
      await page.click('#f4-st3 input');
      await page.fill('#f4-st3 input', '5');
      const dn = await page.evaluate(() => document.querySelector('#f4-st3 [aria-label="줄이기"]').disabled);
      await page.click('#f4-st3 [aria-label="줄이기"]', { force: true });
      await page.waitForTimeout(50);
      const u1 = await sv('f4-st3');
      await page.click('#f4-st4 input');
      await page.fill('#f4-st4 input', '3');
      const up = await page.evaluate(() => document.querySelector('#f4-st4 [aria-label="늘리기"]').disabled);
      await page.click('#f4-st4 [aria-label="늘리기"]', { force: true });
      await page.waitForTimeout(50);
      const u2 = await sv('f4-st4');
      await page.click('#f4-after');
      expect(!dn && !up && u1 === '4' && u2 === '4', `NumberField: 값이 min인데 5를 쳐 두면 − 단추로 4, 값이 max인데 3을 쳐 두면 + 단추로 4여야 함 (− ${dn ? '막힘' : '열림'} · ${u1} / + ${up ? '막힘' : '열림'} · ${u2})`);
      // 지우기 단추를 마우스로 누르면 전처럼 포커스를 옮기지 않는다: 포커스가 없으면 그대로 없고, 입력 중이면 입력 칸에 남는다
      for (const [id, what] of [['f4-tf2', 'TextField'], ['f4-sf2', 'SearchField']]) {
        const st = (id) => page.evaluate((id) => { const i = document.querySelector(`#${id} input`); return { v: i.value, on: document.activeElement === i }; }, id);
        await page.evaluate(() => document.activeElement?.blur());
        await page.click(`#${id} [data-part="clearButton"]`);
        await page.waitForTimeout(80);
        const a = await st(id);
        await page.fill(`#${id} input`, 'xyz');
        await page.click(`#${id} [data-part="clearButton"]`);
        await page.waitForTimeout(80);
        const b = await st(id);
        expect(a.v === '' && !a.on && b.v === '' && b.on, `${what}: 마우스로 지우기 — 포커스가 없으면 입력 칸으로 옮기지 않고, 입력 중이면 입력 칸에 남아야 함 (없을 때 값 '${a.v}' · 포커스 ${a.on ? '입력 칸' : '밖'} / 입력 중 값 '${b.v}' · 포커스 ${b.on ? '입력 칸' : '밖'})`);
      }
      // 아이콘형 Button은 넘긴 aria-label이 이름(label 기본 글 'Button'에 덮이지 않음), label만 주면 그 글 · 라벨을 보인 Checkbox는 보이는 라벨이 이름(넘긴 aria-label을 쓰지 않음)
      const nm = await page.evaluate(() => ({ a: document.querySelector('#f4-btn button')?.getAttribute('aria-label'), b: document.querySelector('#f4-btn2 button')?.getAttribute('aria-label'), c: document.querySelector('#f4-cb2 input')?.getAttribute('aria-label') }));
      expect(nm.a === '범례 접기' && nm.b === '닫기' && nm.c === null, `이름: 아이콘 Button aria-label '범례 접기' · label '닫기', 라벨을 보인 Checkbox는 aria-label 없음(보이는 라벨이 이름)이어야 함: ${JSON.stringify(nm)}`);
      for (const e of (await log()).filter((l) => l.startsWith('error:'))) r.fail(`이름 · 지우기 · NumberField에서 오류: ${e}`);
    }

    // ---------- 모달 끝이 펼친 제자리 Select · 펼친 Accordion 머리여도 Tab은 모달 안에서 돈다 ----------
    for (const [scene, what] of [['modalEndSel', '열린 제자리 Select'], ['modalEndAcc', '펼친 Accordion 머리']]) {
      await mount(scene);
      await page.waitForSelector('#me');
      if (scene === 'modalEndSel') {
        await page.click('#me-sel');
        await page.waitForSelector('[role="listbox"]');
      } else await page.focus('#me-acc button[aria-expanded="true"]');
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
      expect(await inside('#me'), `Modal: 마지막 요소가 ${what}일 때 Tab이 모달 밖으로 나감 (${await active()})`);
    }

    // ---------- 모달 안의 목록 · 달력: 처리된 Esc는 모달을 닫지 않음 · 모달 끝 portal 달력의 Tab은 모달 안에 ----------
    await mount('modalPop');
    for (const id of ['mp-sel', 'mp-sel-p']) {
      await page.click(`#${id}`);
      await page.waitForSelector('[role="listbox"]');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
      expect(!(await page.isVisible('[role="listbox"]')) && !!(await page.$('#mp')) && !(await log()).includes('mp-close'), `Modal: 안의 Select(${id === 'mp-sel' ? '제자리' : 'portal'}) 목록을 Esc로 닫았는데 모달까지 닫힘`);
    }
    await page.focus('#mp-dp [data-part="calendarButton"]');
    await page.keyboard.press('Enter');
    await page.waitForSelector(CAL);
    await page.click(`${CAL} [aria-haspopup="listbox"]`);
    await page.waitForSelector(`${CAL} [role="listbox"]`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    expect(!(await page.isVisible(`${CAL} [role="listbox"]`)) && !!(await rect(CAL)) && !(await log()).includes('mp-close'), 'Modal 안 DatePicker: 시간 목록을 Esc로 닫으면 목록만 닫혀야 함 (달력 · 모달은 그대로)');
    await page.keyboard.press('Escape');
    expect((await calGone()) && !!(await page.$('#mp')) && (await part()) === 'calendarButton', `Modal 안 DatePicker: 달력을 Esc로 닫으면 모달은 그대로, 포커스는 달력 단추로 (${await part()})`);
    // 모달 끝의 portal 달력: 달력 끝에서 Tab → 모달 안(처음)으로, 밖으로 새지 않는다
    await page.keyboard.press('Enter');
    await page.waitForSelector(CAL);
    await page.waitForTimeout(50);
    for (let i = 0; i < 60 && (await inside(CAL)); i++) await page.keyboard.press('Tab');
    expect((await calGone()) && (await inside('#mp')), `Modal 끝의 DatePicker portal: 달력 끝에서 Tab → 모달 안으로 가야 함 (${await active()})`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    expect((await log()).includes('mp-close'), 'Modal: 안쪽 팝업이 없을 때의 Esc로 모달이 닫히지 않음');

    // ---------- 인터랙션 토큰: 묶음의 styles.css만으로 전환이 걸리고, 동작 줄이기에서는 0초 ----------
    await mount('refs');
    const moves = () => page.evaluate(() => { const s = getComputedStyle(document.querySelector('[data-c="Button"] button')); return `${s.transitionProperty} / ${s.transitionDuration} / ${s.transitionTimingFunction}`; });
    const still = await moves();
    expect(/^background-color, color, box-shadow \/ 0s(, 0s)* \//.test(still), `Button: 동작 줄이기에서 전환 시간이 0이어야 함 (지금 ${still})`);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const R = Object.fromEntries(roles(flatten(readJson(V2 + 'tokens/interaction/interaction.tokens.json'))).map((x) => [x.role, x]));
    const role = R.state;
    const want = `background-color, color, box-shadow / ${role.duration.ms / 1000}s`;
    const now = await moves();
    expect(now.startsWith(want) && now.includes(role.easing.value), `Button: 전환이 state 역할 값과 다름 (지금 ${now} · 원본 ${want} / ${role.easing.value})`);

    // ---------- 열림 · 닫힘 · 펼침 · 이동: 실제로 전환이 끝까지 돌고, 끝난 뒤 화면에서 빠진다 ----------
    await mount('moves');
    await page.evaluate(() => {
      window.ends = [];
      // 여러 속성이 함께 움직이면(모달 상자: 투명도 · 크기) 끝난 속성의 곡선만 적는다 (cubic-bezier 안의 쉼표는 나누지 않는다)
      const each = (v) => v.split(/,\s*(?![^(]*\))/);
      document.addEventListener('transitionend', (e) => {
        const s = getComputedStyle(e.target), props = each(s.transitionProperty), fns = each(s.transitionTimingFunction);
        window.ends.push(`${e.target.id || e.target.dataset.part} ${e.propertyName} ${Math.round(e.elapsedTime * 1000)} ${fns[Math.max(0, props.indexOf(e.propertyName)) % fns.length]}`);
      }, true);
    });
    const ended = async (who, prop, x, what) => {
      const w = `${who} ${prop} ${x.duration.ms} ${x.easing.value}`;
      await page.waitForFunction((k) => window.ends.includes(k), w, { timeout: 3000 }).catch(async () => r.fail(`${what}: ${x.role} 역할의 전환이 끝까지 돌지 않음 (기다린 것 ${w} · 돈 것 ${(await page.evaluate(() => window.ends)).join(' | ') || '없음'})`));
      await page.evaluate(() => (window.ends = []));
    };
    const gone = (sel, what) => page.waitForSelector(sel, { state: 'detached', timeout: 3000 }).catch(() => r.fail(`${what}: 사라지는 움직임이 끝난 뒤에도 화면에 남아 있음`));
    expect(await page.evaluate(() => { const t = document.querySelector('.static-toast'); return getComputedStyle(t).opacity === '1' && !t.style.transition && !window.ends.length; }), 'Toast: open을 넘기지 않으면 움직임을 걸지 않아야 함 (쓰는 쪽 className의 움직임을 덮음)');
    expect(!(await page.$('#none')), 'Modal: open이 null인데 열림');
    await page.click('#open-row');
    await ended('row', 'opacity', R['enter-large'], 'Modal 열림');
    // 상자는 투명도와 함께 제자리에서 커지며 나타나고(크기는 끝나면 그대로), 딤은 dim 역할로 고르게 어두워진다 (빠르게 어두워지면 깜빡여 보임)
    const pop = await page.evaluate(() => { const m = document.getElementById('row'), a = getComputedStyle(m), d = getComputedStyle(m.parentElement); return `${a.transitionProperty} · ${a.transform} | ${d.transitionProperty} / ${d.transitionDuration} / ${d.transitionTimingFunction}`; });
    const wantPop = `opacity, transform · none | background-color / ${R.dim.duration.ms / 1000}s / ${R.dim.easing.value}`;
    expect(pop === wantPop, `Modal: 상자는 투명도 · 크기(enter-large), 딤은 dim 역할로 움직여야 함 (지금 ${pop} · 원본 ${wantPop})`);
    await page.fill('#row-in', '앞 내용');
    await page.keyboard.press('Escape');
    // 닫는 즉시: 포커스는 돌아가 있고, 상자는 아직 남아 앞 제목을 보이며, 누를 수 없다
    const mid = await page.evaluate(() => { const m = document.getElementById('row'); return m && { title: m.querySelector('h2')?.textContent, inert: m.inert, focus: document.activeElement?.id, dim: getComputedStyle(m.parentElement).pointerEvents }; });
    expect(mid && mid.title === '가' && mid.inert && mid.focus === 'open-row' && mid.dim === 'none', `Modal 닫히는 중: 앞 제목을 보이고 · inert · 포커스 복귀 · 뒤 화면을 누를 수 있어야 함 (${JSON.stringify(mid)})`);
    expect(!(await log()).includes('row-blur'), 'Modal: Esc로 닫을 때 안쪽 입력 칸의 onBlur가 불림');
    // 사라지는 중에 다시 열면 내용은 새로 시작한다
    await page.click('#open-row');
    expect((await page.inputValue('#row-in')) === '' && !(await page.$eval('#row', (el) => el.inert)), 'Modal: 사라지는 중에 다시 열면 앞에 입력한 내용이 남아 있거나 누를 수 없음');
    await page.waitForFunction(() => getComputedStyle(document.getElementById('row')).opacity === '1');
    await page.evaluate(() => (window.ends = []));
    // 모달 안에서 띄운 창은 모달과 함께 사라지고, 그동안 다시 눌리지 않는다
    await page.click('#open-ask');
    await page.waitForFunction(() => getComputedStyle(document.getElementById('ask')).opacity === '1');
    await page.evaluate(() => (window.ends = []));
    const ok = await (await page.$('#ask .ds-dialog__primaryAction')).boundingBox();
    await page.mouse.dblclick(ok.x + ok.width / 2, ok.y + ok.height / 2);
    await ended('ask', 'opacity', R['exit-large'], '모달 안 Dialog 닫힘');
    await gone('#ask', '모달 안 Dialog');
    await gone('#row', 'Modal');
    const asked = (await log()).filter((x) => x === 'ask-ok').length;
    expect(asked === 1, `모달 안 Dialog: 두 번 눌렀을 때 확인이 ${asked}번 처리됨 (1번이어야 함)`);
    await page.click('#open-row');
    await page.waitForFunction(() => getComputedStyle(document.getElementById('row')).opacity === '1');
    await page.evaluate(() => (window.ends = []));
    // 하나가 사라지는 동안 다른 창을 열어도 스크롤 막기가 꼬이지 않는다
    await page.click('#to-next');
    await ended('row', 'opacity', R['exit-large'], 'Modal 닫힘');
    await gone('#row', 'Modal');
    expect(await page.evaluate(() => document.body.style.overflow === 'hidden'), 'Dialog: 앞 모달이 사라지며 뒤 화면 스크롤이 풀림');
    await page.waitForFunction(() => getComputedStyle(document.getElementById('next')).opacity === '1');
    await page.keyboard.press('Escape');
    await gone('#next', 'Dialog');
    expect(await page.evaluate(() => document.body.style.overflow === ''), 'Dialog: 모두 닫힌 뒤에도 화면 스크롤이 막혀 있음');
    await page.evaluate(() => (window.ends = []));
    await page.click('#toast-on');
    await ended('toast', 'opacity', R['enter-small'], 'Toast 열림');
    await page.click('#toast-off');
    expect((await page.textContent('[data-part="toast"]:not(.static-toast)')) === '저장했습니다.', 'Toast 닫히는 중: 글이 먼저 비워짐');
    await ended('toast', 'opacity', R['exit-small'], 'Toast 닫힘');
    await gone('[data-part="toast"]:not(.static-toast)', 'Toast');
    await page.click('#m-list');
    await ended('list', 'opacity', R['enter-small'], 'Select 목록 열림');
    await page.keyboard.press('Escape');
    await ended('list', 'opacity', R['exit-small'], 'Select 목록 닫힘');
    await gone('[role="listbox"]', 'Select 목록');
    await page.click('[data-part="header"]');
    await ended('panel', 'grid-template-rows', R.expand, 'Accordion 펼침');
    await page.waitForTimeout(150);
    expect(await page.evaluate(() => { const c = document.querySelector('[data-part="content"]'); return [c.parentElement, c.parentElement.parentElement].every((e) => getComputedStyle(e).overflow === 'visible') && c.getBoundingClientRect().height > 40; }), 'Accordion: 다 펼친 뒤에도 내용을 자르고 있음 (안쪽 목록 · 포커스 링이 잘림)');
    await page.click('[data-part="header"]');
    expect(!!(await page.$('#fold-in')), 'Accordion 접히는 중: 내용이 먼저 비워짐');
    await ended('panel', 'grid-template-rows', R.expand, 'Accordion 접힘');
    await gone('[data-part="content"]', 'Accordion');
    // 사이드 패널: 붙은 쪽(오른쪽) 바깥에서 밀려 들어오고 같은 쪽으로 나간다. 들어오는 동안 가로 스크롤이 생기지 않는다
    await page.click('#side-on');
    const sx = await page.evaluate(async () => { const a = document.getElementById('side'), l = a.parentElement; await new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f))); return `${getComputedStyle(a).transitionProperty} · ${getComputedStyle(l).overflowX} · ${l.scrollLeft}`; });
    await ended('side', 'transform', R['enter-large'], 'SidePanel 열림');
    expect(sx === 'transform · hidden · 0', `SidePanel: 오른쪽 바깥에서 밀려 들어와야 하고 그동안 가로로 스크롤되지 않아야 함 (전환 · 가로 넘침 · 가로 스크롤: ${sx})`);
    expect(await page.evaluate(() => { const a = document.getElementById('side').getBoundingClientRect(); return Math.abs(a.right - window.innerWidth) <= 1 && getComputedStyle(document.getElementById('side')).opacity === '1'; }), 'SidePanel: 다 들어온 뒤 화면 오른쪽 끝에 붙어 있어야 함 (투명도는 그대로)');
    await page.keyboard.press('Escape');
    await ended('side', 'transform', R['exit-large'], 'SidePanel 닫힘');
    await gone('#side', 'SidePanel');
    await page.click('#m-sw', { force: true });
    await ended('thumb', 'transform', R.move, 'Switch 손잡이');
    // 동작 줄이기: 겹친 두 창을 한 번에 닫아도 처음 누른 버튼으로 포커스가 돌아간다
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.click('#open-row');
    await page.click('#to-both');
    await page.click('#next .ds-dialog__primaryAction');
    await gone('#next', '겹친 Dialog');
    await gone('#row', '겹친 Modal');
    const back = await page.evaluate(() => document.activeElement?.id);
    expect(back === 'open-row', `겹친 창을 한 번에 닫음: 포커스가 처음 누른 버튼으로 돌아가지 않음 (${back || 'body'})`);
  } catch (e) {
    r.fail(`검사 중 오류: ${e.message.split('\n')[0]} ${(e.message.match(/waiting for (.*)/) || ['', ''])[1]}`);
  } finally {
    for (const e of errors) r.fail(`브라우저 오류: ${e.split('\n')[0]}`);
    await page.close();
  }
  return r.done();
}
