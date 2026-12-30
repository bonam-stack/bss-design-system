// 다크 모드 검사 (빌드 결과 · v2/PAGE_RULES.md §7): 스튜디오처럼 포털 화면만 어둡고, 컴포넌트 · 블록 미리보기와 견본은 원소스(DS 라이트 값) 그대로인지.
// 대표 쪽을 라이트(저장값 없음)와 다크(localStorage 'sbstudio-theme'='dark')로 각각 새 창에 열어 본다. 다른 검사는 새 창이라 늘 라이트로 돈다.
//  1) 라이트: html에 data-theme이 없다(다크 규칙이 하나도 안 걸림).
//  2) 다크: html[data-theme="dark"] · 포털 판(.content)이 어둡다.
//  3) 다크: 미리보기 범위(style#preview-light = src/site/theme.ts LIGHT_SCOPE) 안 요소의 색(글자 · 바탕 · 선 · 채움 · 그림자)이 라이트와 같다.
//     범위 뿌리 자신은 다크 바닥과 잇는 손질(흰 바탕 · 밑줄 · 포커스 고리)이 있어 빼고, 그 안쪽만 비교한다.
//  4) 다크: 쪽마다 꼭 있어야 할 미리보기 안쪽 요소(ROUTES)가 라이트 값을 받는다 — 범위 뿌리 이름을 바꾸고 LIGHT_SCOPE를 안 고치면 여기서 걸린다.
//  5) 다크: 범위 밖 포털 화면에 밝은 면(흰 · 연회색 판)이 없다 — 스튜디오 포인트색(#F5F5F5) 자리 · 색 견본(ALLOW_LIGHT)만 허용.
//  6) 다크: 범위 밖 포털 글자의 대비가 3:1 아래인 곳이 없다(그라데이션 글자 · 비활성은 뺌).
//  7) 다크: 직접 해보기에서 연 목록이 라이트 층(.light-layer) 안에 라이트로 뜬다.
//  8) styles/dark.css 다크 블록(:root[data-theme="dark"])이 덮는 이름은 다크 전용(--dk-…) 말고 모두 미리보기 범위 CSS에 라이트 값으로 다시 선언된다 —
//     theme.ts가 라이트 값을 못 읽은 이름(블록 밖 선택자 · 이름 틀림 · 읽지 못하는 꼴)은 미리보기 안에 다크 값이 샌다.
import { readFileSync } from 'node:fs';
import { report, V2 } from './lib.mjs';

/** 쪽 → 다크에서도 라이트 값을 받아야 할 미리보기 안쪽 요소(하나라도 없으면 실패) */
const ROUTES = {
  overview: [],
  workboard: [],
  tokens: [],
  'c-button': ['.sb-canvas .sb-zoom', '.gd-canvas .gd-fit', '.gd-ex .gd-fit'],
  'c-badge': ['.sb-canvas .sb-zoom', '.gd-ex .gd-fit'], // 포털 화면 배지는 다크에서 글자 토큰을 덮는다 — 미리보기 배지는 라이트 그대로여야 한다
  'c-select': ['.gd-ex .gd-fit [data-part="list"]'], // 표 예시 '열림' 목록이 칸 안에 라이트로
  'compare-button': ['.cmp-row > *'],
  icons: ['.icon-grid .tile', '.slot-ex .isz-box'],
  images: ['.slot-ex .img-slot', '.img-res-stage', '.img-examples .img-card'],
  motion: ['.mo-stage .mo-box', '.mo-stage .mo-side', '.mo-live > *'],
  color: ['.lib-sw--shadow .lib-sw-stage .lib-sw-paper', '.lib-sw--fg .lib-sw-stage .lib-sw-glyph', '.lib-pal-strip .lib-pal-c'], // Semantic 견본 카드 무대 · 맨 위 Primitive 팔레트 띠
  shadow: ['.fd-lt .fd-box.sh', '.fd-lt .fd-shadow-demo'],
  'sbp-search_multi_toggle': ['.sbp-preview .sbp-mock'],
  'b-gnb': ['.sbp-preview .sbp-mock'],
  'ds-map': ['.sbm-thumb .sbm-thumb-in'],
  components: ['.lib-stage .lib-fit'], // 목록 카드 미리보기 무대(.lib-stage = .sbm-thumb 범위) — 화면에 든 카드만 그린다
  blocks: ['.lib-stage .lib-paper'],
  'g-resp-dialog': ['.gx-ex-screen .gx-ex-page'],
};
/** 좁은 창(860 이하 규칙)에서도 한 쪽 */
const NARROW = { route: 'c-button', width: 820 };
/** 다크에서도 밝은 면이 맞는 자리: 스튜디오 9-2 포인트색(고른 1뎁스 메뉴 · 본문 번호 배지 · 디스크립션 단추 · 주 단추) · 색 견본(값 칸과 맞춤) */
const ALLOW_LIGHT = ['.gnb-b.on', '.pt-parts .pt-num-badge', '.sbp-desc-fab', '.btn2.primary', '.fd-sw'];

/** 쪽 안에서 돌리는 측정 (라이트 · 다크 같은 함수) */
function probe({ expect, allowLight }) {
  const parse = (c) => { const m = c && c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const over = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const base = () => { const h = parse(getComputedStyle(document.documentElement).backgroundColor); const b = parse(getComputedStyle(document.body).backgroundColor); return h && h.a > 0.99 ? h : b && b.a > 0.99 ? b : { r: 255, g: 255, b: 255, a: 1 }; };
  const effBg = (el) => {
    const chain = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) chain.push(c); if (c && c.a > 0.99) break; }
    let acc = base();
    for (let i = chain.length - 1; i >= 0; i--) acc = over(chain[i], acc);
    return acc;
  };
  const vis = (el) => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0.05; };
  const name = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  const path = (el) => { const p = []; for (let e = el; e && e.nodeType === 1 && p.length < 4; e = e.parentElement) p.unshift(name(e)); return p.join(' > '); };
  const st = document.getElementById('preview-light');
  const m = st && st.textContent.match(/:is\(([^)]*(?:\([^)]*\)[^)]*)*)\)\s*\{/);
  const scopeSel = m ? m[1] : '';
  const roots = scopeSel ? [...document.querySelectorAll(scopeSel)] : [];
  const inScope = (el) => roots.some((r) => r === el || r.contains(el));
  // 3) 범위 안쪽(뿌리 자신 빼고) 색 서명
  const sig = [];
  for (const r of roots) for (const e of [...r.querySelectorAll('*')].slice(0, 6000)) { const s = getComputedStyle(e); sig.push([path(e), s.color, s.backgroundColor, s.borderTopColor, s.borderBottomColor, s.fill, s.stroke, s.boxShadow].join('|')); }
  // 4) 꼭 있어야 할 안쪽 요소
  const want = expect.map((sel) => { const el = document.querySelector(sel); return { sel, found: !!el, bgBase: el ? getComputedStyle(el).getPropertyValue('--color-bg-base').trim().toLowerCase() : '', scheme: el ? getComputedStyle(el).colorScheme : '' }; });
  // 5) 밝은 면 · 6) 약한 글자 (범위 밖)
  const allowed = (e) => allowLight.some((s) => e.closest(s));
  const surfaces = [];
  const weak = [];
  for (const e of document.querySelectorAll('body *')) {
    if (['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'BR'].includes(e.tagName) || inScope(e) || !vis(e)) continue;
    const s = getComputedStyle(e);
    const c = parse(s.backgroundColor);
    if (c && c.a > 0.5 && !allowed(e)) { const r = e.getBoundingClientRect(); if (r.width > 24 && r.height > 24 && lum(over(c, effBg(e.parentElement || document.body))) > 0.45) surfaces.push(`${path(e)} (${s.backgroundColor}, ${Math.round(r.width)}×${Math.round(r.height)})`); }
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const fg0 = parse(s.color);
    if (!fg0 || fg0.a < 0.1 || s.webkitTextFillColor === 'rgba(0, 0, 0, 0)' || e.closest(':disabled, [aria-disabled="true"]') || allowed(e)) continue;
    const bg = effBg(e);
    const k = ratio(fg0.a < 1 ? over(fg0, bg) : fg0, bg);
    if (k < 3) weak.push(`${path(e)} '${e.textContent.trim().slice(0, 20)}' ${k.toFixed(2)}:1 (${s.color} / rgb(${Math.round(bg.r)}, ${Math.round(bg.g)}, ${Math.round(bg.b)}))`);
  }
  const content = document.querySelector('.content');
  return {
    theme: document.documentElement.getAttribute('data-theme'),
    hasStyle: !!scopeSel,
    rootBgBase: getComputedStyle(document.documentElement).getPropertyValue('--color-bg-base').trim().toLowerCase(),
    contentLum: content ? lum(effBg(content)) : null,
    sig,
    want,
    surfaces,
    weak,
  };
}

async function open(b, site, route, theme, width = 1400) {
  const ctx = await b.newContext({ viewport: { width, height: 1000 } });
  await ctx.addInitScript((t) => { try { if (t === 'dark') localStorage.setItem('sbstudio-theme', 'dark'); else localStorage.removeItem('sbstudio-theme'); } catch (e) {} }, theme);
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)));
  await p.goto(`${site}#${route}`);
  // SB · DS 블록 본문은 스펙 · 디스크립션 · 키 · 마스터를 다 불러온 뒤 그린다
  if (/^(sbp|b)-/.test(route)) await p.waitForFunction(() => [...document.querySelectorAll('.content h2')].some((h) => h.textContent.trim().startsWith('개발 정보')), null, { timeout: 15000 }).catch(() => {});
  // 늦게 불러오는 자료(매핑표 섹션 등)가 다 온 뒤, 그때 켜진 단추의 색 전환(0.1초)까지 끝나고 잰다 — 전환 중간 색(꺼진 색)을 재면 대비가 낮게 나온다
  await p.waitForLoadState('networkidle').catch(() => {});
  await p.waitForTimeout(700);
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {}))));
  return { ctx, p, errs };
}

export default async function dark(site, b) {
  const r = report('다크 모드 (포털 화면만 어둡게 · 미리보기는 원소스)');
  const runs = [...Object.entries(ROUTES).map(([route, expect]) => ({ route, expect, width: 1400 })), { route: NARROW.route, expect: [], width: NARROW.width }];
  for (const { route, expect, width } of runs) {
    const at = width === 1400 ? route : `${route}(폭 ${width})`;
    const res = {};
    for (const theme of ['light', 'dark']) {
      const { ctx, p, errs } = await open(b, site, route, theme, width);
      res[theme] = await p.evaluate(probe, { expect, allowLight: ALLOW_LIGHT });
      for (const e of errs) r.fail(`${at} (${theme}): 페이지 오류 ${e}`);
      await ctx.close();
    }
    const L = res.light, D = res.dark;
    if (L.theme) r.fail(`${at}: 라이트(저장값 없음)인데 html에 data-theme="${L.theme}"`);
    if (D.theme !== 'dark') { r.fail(`${at}: 저장값이 dark인데 html에 data-theme="dark"가 없음 (index.html 첫 스크립트)`); continue; }
    if (!D.hasStyle) r.fail(`${at}: 미리보기 범위 CSS(style#preview-light)가 없음 (App.tsx · theme.ts)`);
    if (D.contentLum === null || D.contentLum > 0.1) r.fail(`${at}: 다크인데 포털 판(.content)이 어둡지 않음 (밝기 ${D.contentLum?.toFixed(2)})`);
    if (D.rootBgBase === L.rootBgBase) r.fail(`${at}: 다크인데 --color-bg-base가 라이트 값 그대로 (styles/dark.css)`);
    // 3) 범위 안쪽 색이 라이트와 같은지
    const left = new Map();
    for (const s of L.sig) left.set(s, (left.get(s) || 0) + 1);
    const leak = [];
    for (const s of D.sig) { const n = left.get(s); if (n) left.set(s, n - 1); else leak.push(s); }
    if (leak.length) r.fail(`${at}: 미리보기 안 색 ${leak.length}곳이 라이트와 다름(다크 값이 샘) — 예: ${leak.slice(0, 3).map((x) => x.split('|').slice(0, 3).join(' ')).join(' / ')}`);
    // 4) 꼭 있어야 할 안쪽 요소
    for (const w of D.want) {
      if (!w.found) r.fail(`${at}: 미리보기 요소 ${w.sel}가 없음 (쪽 구조가 바뀌었으면 dark.mjs ROUTES를 고친다)`);
      else if (w.bgBase !== L.rootBgBase || w.scheme !== 'light') r.fail(`${at}: ${w.sel}가 다크 값을 받음(--color-bg-base ${w.bgBase}, color-scheme ${w.scheme}) — 그 미리보기 뿌리를 theme.ts LIGHT_SCOPE에 넣는다`);
    }
    // 5) · 6) 포털 화면
    if (D.surfaces.length) r.fail(`${at}: 다크인데 포털 화면에 밝은 면 ${D.surfaces.length}곳 — ${D.surfaces.slice(0, 3).join(' / ')} (색은 의미 토큰 · 포털 변수로, 견본이면 LIGHT_SCOPE에)`);
    if (D.weak.length) r.fail(`${at}: 다크에서 대비 3:1 아래 글자 ${D.weak.length}곳 — ${D.weak.slice(0, 3).join(' / ')}`);
  }
  // 8) 다크 블록 이름이 모두 미리보기 범위에서 다시 선언되는지
  {
    const css = readFileSync(V2 + 'src/site/styles/dark.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const block = [...css.matchAll(/:root\[data-theme=["']?dark["']?\]\s*\{([^{}]*)\}/g)].map((m) => m[1]).join(';');
    const names = [...new Set([...`${block};`.matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)].map((m) => m[1]))].filter((n) => !n.startsWith('--dk-'));
    const { ctx, p } = await open(b, site, 'overview', 'dark');
    const scope = await p.evaluate(() => document.getElementById('preview-light')?.textContent || '');
    await ctx.close();
    const miss = names.filter((n) => !new RegExp(`(^|[\\s;{])${n.replace(/[-]/g, '\\-')}\\s*:`).test(scope));
    if (!names.length) r.fail('styles/dark.css에서 :root[data-theme="dark"] 블록을 찾지 못함');
    else if (miss.length) r.fail(`다크가 덮는 이름 ${miss.length}개가 미리보기 범위에서 라이트로 다시 선언되지 않음(미리보기에 다크 값이 샘): ${miss.slice(0, 6).join(' · ')} — 라이트 값이 tokens.css · site.css · portal.css의 :root에 있는지, 다크 전용이면 --dk- 이름인지 본다`);
  }
  // 7) 직접 해보기 팝업은 라이트 층에
  {
    const { ctx, p } = await open(b, site, 'sbp-search_multi_toggle', 'dark');
    try {
      await p.locator('.content button', { hasText: '직접 해보기' }).first().click();
      const trig = p.locator('.sbp-try [aria-haspopup="listbox"]').first();
      await trig.waitFor({ timeout: 5000 });
      await trig.click();
      await p.waitForSelector('[data-ds-layer]', { timeout: 5000 });
      const s = await p.evaluate(() => {
        const layer = document.querySelector('[data-ds-layer]');
        const lb = layer && (layer.querySelector('[role="listbox"]') || layer);
        return { inHost: !!(layer && layer.closest('.light-layer')), bgBase: lb ? getComputedStyle(lb).getPropertyValue('--color-bg-base').trim().toLowerCase() : '', root: getComputedStyle(document.documentElement).getPropertyValue('--color-bg-base').trim().toLowerCase() };
      });
      if (!s.inHost) r.fail('sbp-search_multi_toggle: 직접 해보기 목록이 라이트 층(.light-layer) 밖에 뜸 (sbp/pick.tsx portal={lightLayerHost()})');
      else if (s.bgBase === s.root) r.fail('sbp-search_multi_toggle: 직접 해보기 목록이 다크 값을 받음 (.light-layer가 LIGHT_SCOPE에 있는지)');
    } catch (e) {
      r.fail(`sbp-search_multi_toggle: 직접 해보기 목록을 열지 못함 (${String(e.message || e).split('\n')[0].slice(0, 120)})`);
    }
    await ctx.close();
  }
  return r.done();
}
