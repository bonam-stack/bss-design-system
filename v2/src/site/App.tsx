// BSS 디자인 포털 문서 사이트. 주소는 해시 한 토큰(#overview, #icons, #c-checkbox, #pattern-input …)이라 링크를 나눌 수 있다.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import * as P from './portal/store';
import type { PortalComp, Role } from './portal/store';
import { Ctx, emptyUi } from './portal/ctx';
import type { PendingText, PortalCtx, TocItem, UiState } from './portal/ctx';
import { catalog, components, componentByKey, patterns, baseTokens } from './data';
import { NavResizer, Pager, PortalSearch, PortalTabs, SideNav, StudioLogo, StudioNav, StudioTools, TextEditBar, pageKind } from './nav';
import { LastUpdated, TocList, setToast } from './ui';
import { Icon } from '../ds/shared';
import { Toast } from '../ds';
import { portalPage } from './pages/portal';
import { ComponentPage } from './pages/ComponentPage';
import { SpecComponentPage } from './pages/SpecComponentPage';
import { isRenderable } from '../ds/figma/tree';
import { setOverrideSource } from './live';

// 컴포넌트끼리 연결: 포털에 게시된 코드(이름 Button → 키 button)를 다른 컴포넌트가 가져다 쓸 때도 쓴다
const keyOfName = Object.fromEntries(components.map((c) => [c.name, c.data.key]));
setOverrideSource((name) => (keyOfName[name] ? P.publishedCode(keyOfName[name]) : null));
import { PortalOnlyPage } from './pages/PortalCompPage';
import { IconsPage } from './pages/IconsPage';
import { PatternPage } from './pages/PatternPage';
import { ComparePage } from './pages/ComparePage';
import { GuidePage } from './pages/GuidePage';
import { GlossaryPage } from './pages/GlossaryPage';
import { SbPatternPage } from './pages/SbPatternPage';
import { DsMapPage } from './pages/DsMapPage';
import { sbPattern } from './sbp/data';
import { guideDoc , shownDoc } from './guide';
import { familyOf } from './family';
import { lightScopeCss } from './theme';

// BSS 디자인 포털: 저장소 JSON + SB Studio 카탈로그가 기준, 게시된 변경은 브라우저 저장소에서
P.init({
  catalog,
  comps: Object.fromEntries(components.map((c) => [c.data.key, c.data])),
  guides: Object.fromEntries(components.filter((c) => c.guide?.policy).map((c) => [c.data.key, c.guide!.policy!])),
  tokens: baseTokens,
});

// 판 머리 부제: 올라온 버전 셋만 (시안 Y-454) — DS라이브러리 · UX 패턴 가이드 · SB라이브러리. 세로 구분선으로 나눈다
const META = (catalog as { meta?: { uxGuideVersion?: string; design?: string; sbLibrary?: string } }).meta || {};
const PANEL_VERSIONS = [META.design && `DS라이브러리 V${META.design}`, META.uxGuideVersion && `UX 패턴 가이드 V${META.uxGuideVersion}`, META.sbLibrary && `SB라이브러리 V${META.sbLibrary}`].filter(Boolean) as string[];

const ROLE_KEY = 'bss-ds-v2.role';
function lsGet(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function lsSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* 없어도 동작 */
  }
}

// 예전 주소(#cmp, #gov 탭 등)도 열리게
// 예전 주소 → 컴포넌트 이름과 맞춘 주소 (c-popup → c-modal 등, 2026-12)
const ALIAS: Record<string, string> = { 'sb-list': 'blocks', 'c-popup': 'c-modal', 'c-chip': 'c-filter-chip', 'c-table-column-header': 'c-table-header', 'c-table-text-cell': 'c-table-cell', 'my-requests': 'workboard', 'request-status': 'workboard', pub: 'deploy', chg: 'recheck', cmp: 'components', blk: 'blocks', gov: 'rules', 'gov-layouts': 'patterns', 'gov-slots': 'slots', 'gov-lint': 'lint', 'gov-patterns': 'patterns' };
const readRoute = () => location.hash.replace(/^#/, '') || 'overview';
const codeOf = (key: string) => P.itemByKey(key)?.code || `c-${key}`;

function useRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener('hashchange', on);
    // 미리보기 속 예시 링크(href="#", 브레드크럼 등)를 눌러도 홈으로 가지 않게. 포털 자체 링크는 "#주소"라 그대로 간다
    const stay = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (a && a.getAttribute('href') === '#') e.preventDefault();
    };
    document.addEventListener('click', stay, true);
    return () => {
      window.removeEventListener('hashchange', on);
      document.removeEventListener('click', stay, true);
    };
  }, []);
  return route;
}

export function App() {
  const route = useRoute();
  useSyncExternalStore(P.subscribe, P.revision);
  const [role, setRoleState] = useState<Role>(() => {
    const r = lsGet(ROLE_KEY) as Role | null;
    return r && r in P.ROLES ? r : 'viewer';
  });
  const [ui, setUi] = useState<UiState>(emptyUi);
  const [textEdit, setTextEdit] = useState(false);
  const [pending, setPending] = useState<Record<string, PendingText>>({});
  const [menuOpen, setMenuOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<{ text: string; n: number } | null>(null);
  const [toc, setToc] = useState<{ title: string; items: TocItem[] }>({ title: '', items: [] });
  const content = useRef<HTMLElement>(null);

  const toast = useCallback((text: string) => setToastMsg((t) => ({ text, n: (t?.n || 0) + 1 })), []);
  useEffect(() => setToast(toast), [toast]);
  // 새 기준 데이터로 배포되어 이전 초안 · 게시 기록을 지웠으면 한 번 알린다
  useEffect(() => {
    if (P.wasWiped()) toast('새 기준 데이터로 바뀌어 이전 초안 · 게시 기록을 지웠습니다');
  }, [toast]);
  // 짧은 알림(I-06 · Y-504 ⑤): 2.6초 뒤 사라지고, 한 번에 하나 — 새 알림이 오면 글을 바꾸고 시간을 다시 잰다
  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);
  // 알림 자리(Y-504 ① ② ③): 뜰 때마다 정한다 — 화면 그리기 전이라 자리가 튀지 않는다
  const toastBox = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!toastMsg) return;
    const run = () => placeToast(toastBox.current);
    run();
    // 알림과 함께 화면이 바뀌며 막대 · 창이 새로 나올 때 한 번 더
    const t = setTimeout(run, 350);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const setRole = (r: Role) => {
    setRoleState(r);
    lsSet(ROLE_KEY, r);
    setUi((u) => ({ ...u, edit: null, editRule: null }));
    // 그 역할에 없는 작업 페이지에 있으면 개요로
    const WORK: Record<string, Role[]> = { 'ux-edit': ['ux'], 'sb-edit': ['ux'], my: ['ux', 'ds'], requests: ['ds'], convert: ['ds'], deploy: ['approver'], recheck: ['approver'], roles: ['approver'], promo: ['ux', 'ds', 'approver'] };
    const cur = readRoute();
    if (WORK[cur] && !WORK[cur].includes(r)) location.hash = '#overview';
  };

  // 페이지를 옮기면 편집 칸을 닫고 맨 위로 (편집 뒤 다시 그릴 때는 자리 유지).
  // 함께 보는 컴포넌트끼리(Radio ↔ RadioGroup) 바꿀 때는 미리보기 자리에서 고르므로 스크롤을 그대로 둔다
  const prevRoute = useRef(route);
  useEffect(() => {
    setUi((u) => ({ ...u, edit: null, editRule: null }));
    setMenuOpen(false);
    const fam = familyOf(P.item(route)?.key);
    const sameFamily = fam.length > 0 && fam.includes(P.item(prevRoute.current)?.key ?? '');
    prevRoute.current = route;
    if (!sameFamily) scrollBox().scrollTo(0, 0);
  }, [route]);

  // ---------- 라우트 → 페이지 ----------
  let redirect: string | null = null;
  let page: React.ReactNode = null;
  let withUpdated = false;
  const it = P.item(route);
  const key = it?.key;
  const sc = key ? withPublished(componentByKey(key)) : null;
  const pattern = patterns.find((p) => `pattern-${p.key}` === route);
  // v2에 없는 화면: UX 규칙 쪽 거버넌스(규칙 · 검증 규칙 · 슬롯 · 연동 규격 · 운영 절차)와 레이아웃 · 조립 구조. 데이터는 그대로 둔다
  // UX 패턴 가이드(#ux-guide · #g-… · 용어사전)는 사이트맵대로 거버넌스 › UX 패턴 가이드에 있다
  const HIDDEN = ['token-changelog', 'process', 'rules', 'lint', 'sb-spec', 'slots', 'promo-rules', 'stack', 'patterns'];
  if (HIDDEN.includes(route) || P.item(route)?.kind === 'layout' || (route.startsWith('g-') && guideDoc(route.slice(2)) && !shownDoc(route.slice(2)))) redirect = 'overview';
  else if (ALIAS[route]) redirect = ALIAS[route];
  // c-<컴포넌트 key>로 들어와도 카탈로그 코드가 다르면 그 코드로 (예: 포털에서 코드를 따로 정한 컴포넌트)
  else if (route.startsWith('c-') && !it && P.itemByKey(route.slice(2))) redirect = P.itemByKey(route.slice(2))!.code;
  // 예전 UX 가이드 주소(#ux, #ux-<id>)는 포털 섹션에 놓인 문서로
  else if (route === 'ux') redirect = 'ux-guide';
  else if (route.startsWith('ux-') && (route.slice(3) === 'glossary' || guideDoc(route.slice(3)))) redirect = route.slice(3) === 'glossary' ? 'glossary' : `g-${route.slice(3)}`;
  else if (route === 'g-glossary') redirect = 'glossary';
  else if (componentByKey(route)) redirect = codeOf(route);
  else if (route === 'icons') page = <IconsPage />;
  else if (route === 'glossary') page = <GlossaryPage />;
  else if (route.startsWith('g-') && guideDoc(route.slice(2))) {
    page = <GuidePage key={route} id={route.slice(2)} />;
    withUpdated = false;
  }
  else if (route === 'sb-map') redirect = 'ds-map';
  else if (route === 'ds-map') page = <DsMapPage />;
  else if (sbPattern(route)) {
    // SB라이브러리 › 블록 › 기능 블록 (Storyboard 등록 UI 패턴)
    page = <SbPatternPage key={route} p={sbPattern(route)!} />;
    withUpdated = true;
  }
  else if (route.startsWith('compare-') && componentByKey(route.slice(8))) page = <ComparePage sc={withPublished(componentByKey(route.slice(8)))!} />;
  else if (pattern) {
    page = <PatternPage key={pattern.key} p={pattern} />;
    withUpdated = true;
  } else if (sc) {
    // Figma 레이어 데이터가 없는 컴포넌트(DS 명세로 만든 것)는 명세 페이지로
    page = isRenderable(sc.data) ? <ComponentPage key={sc.data.key} sc={sc} /> : <SpecComponentPage key={sc.data.key} sc={sc} />;
    withUpdated = true;
  } else if (key && P.comp(key)) {
    page = <PortalOnlyPage key={key} c={P.comp(key) as PortalComp} />;
    withUpdated = true;
  } else if (route.startsWith('new-') && role !== 'viewer' && P.draftNewComp(route.slice(4))) {
    // 게시 전 새 컴포넌트: 담당이 코드를 먼저 만든다
    page = <PortalOnlyPage key={route} c={P.draftNewComp(route.slice(4))!} draft />;
  } else {
    page = portalPage(route, role);
    withUpdated = !!it;
    if (page === null) redirect = 'overview';
  }
  useEffect(() => {
    if (redirect) location.replace(`#${redirect}`);
  }, [redirect]);

  // 목차: 본문 h2 · h3 (해시는 페이지 경로로 쓰므로 목차는 버튼으로 스크롤)
  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return;
    const build = () => {
      const hs = [...el.querySelectorAll('h2, h3')].filter((h) => !h.closest('.ed-panel, dialog, details.dev, .dbox, .sbp-preview, .sbm, .gx-ex, .mo-live') && !h.classList.contains('sr') && h.textContent!.trim()) as HTMLElement[];
      // 늦게 그려진 제목도 이미 쓴 번호와 겹치지 않게 빈 번호를 준다
      const used = new Set(hs.map((h) => h.id).filter(Boolean));
      let n = 0;
      hs.forEach((h) => {
        if (h.id) return;
        while (used.has(`s-${n}`)) n++;
        h.id = `s-${n}`;
        used.add(h.id);
      });
      const label = (h: Element) =>
        [...h.childNodes]
          .filter((n) => n.nodeType === 3 || (n.nodeType === 1 && !(n as Element).matches('button, .count, .rule-id')))
          .map((n) => n.textContent)
          .join('')
          .trim();
      const items = hs.length > 1 ? hs.map((h) => ({ id: h.id, label: label(h), sub: h.tagName === 'H3' })) : [];
      // 제목 옆 new · updated 표시(.nv-flag)는 목차 제목에 넣지 않는다
      const h1 = el.querySelector('h1')?.cloneNode(true) as HTMLElement | undefined;
      h1?.querySelectorAll('.nv-flag').forEach((f) => f.remove());
      const title = h1?.textContent?.trim() || '';
      setToc((cur) => (JSON.stringify(cur) === JSON.stringify({ title, items }) ? cur : { title, items }));
    };
    build();
    const mo = new MutationObserver(build);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => mo.disconnect();
  }, [route]);

  const ctx: PortalCtx = { role, setRole, ui, setUi, toast, toc, textEdit: textEdit && (P.canEdit(role, 'text') || P.canEdit(role, 'guide')), setTextEdit: (on: boolean) => (setTextEdit(on), on || setUi((u) => ({ ...u, edit: null, editRule: null }))), pending, setPending };
  // 포털에서 게시한 토큰 값을 화면 전체 CSS 변수로 덮는다 (DS 전달본 tokens.css 위에)
  const tokenCss = P.tokenOverrideCss();
  // 다크 모드에서 미리보기 · 견본이 다시 받을 DS 라이트 값 (게시한 토큰 값 포함, theme.ts)
  const lightCss = lightScopeCss(P.tokenOverrides());
  return (
    <Ctx.Provider value={ctx}>
      {tokenCss ? <style id="pub-tokens">{tokenCss}</style> : null}
      {lightCss ? <style id="preview-light">{lightCss}</style> : null}
      {/* BSS SB Studio 머리(GNB): 회색 바닥 위 흰 알약 둘 — 로고 · 1뎁스 메뉴 | 오른쪽 도구 (공통 UI 지침 시안 7) */}
      <header className="topbar">
        <div className="topbar-inner">
          <button className="menu-btn" aria-label="메뉴 열기" aria-expanded={menuOpen} aria-controls="sidebar" onClick={() => setMenuOpen((o) => !o)}>
            <span className="menu-ic" aria-hidden="true" />
          </button>
          <div className="gnb-pill">
            {/* 1뎁스 메뉴 중 "디자인 포털"이 이 사이트 */}
            <StudioLogo />
            <nav className="top-nav" aria-label="BSS SB Studio 메뉴">
              <StudioNav />
            </nav>
          </div>
          <div className="top-r">
            <StudioTools />
          </div>
        </div>
      </header>
      {/* 디자인 포털 = GNB 아래 작업 영역을 덮는 전체 화면 판(M-02 ①): 머리(제목 · 부제 · 2뎁스 탭) → 왼쪽 목록 · 본문 · 목차 */}
      <div className="studio-panel">
        <div className="panel-head">
          <div className="panel-title">
            <p className="panel-name">BSS DS 포털</p>
            <p className="panel-sub" aria-label="올라온 버전">
              {PANEL_VERSIONS.map((v) => (
                <span key={v}>{v}</span>
              ))}
            </p>
            {/* 시안 Y-453: 검색은 제목 줄 오른쪽 아이콘 버튼 하나 — 탭 위라서 모든 탭의 문서를 함께 찾는다 */}
            <PortalSearch />
          </div>
          {/* 디자인 포털 2뎁스 탭 */}
          <nav className="portal-tabs" aria-label="디자인 포털 메뉴">
            <PortalTabs route={route} />
          </nav>
        </div>
      <div className={`layout${route === 'ds-map' ? ' wide' : ''}`}>
        <nav className={`sidebar${menuOpen ? ' open' : ''}`} id="sidebar" aria-label="문서 탐색">
          <SideNav route={route} />
        </nav>
        {/* 왼쪽 목록은 접지 않고, 오른쪽 가장자리를 끌어 폭만 바꾼다 */}
        <NavResizer />
        <main className="content" id="content" data-kind={pageKind(route)} tabIndex={-1} ref={content}>
          {redirect ? null : (
            <>
              {page}
              {withUpdated ? <LastUpdated /> : null}
              <Pager route={route} />
            </>
          )}
        </main>
        <aside className="toc" aria-label="목차">
          {toc.items.length ? (
            <>
              <p className="toc-t">목차</p>
              <p className="toc-n">{toc.title}</p>
              <TocList smooth />
            </>
          ) : null}
        </aside>
      </div>
      {/* 맨 위로는 판 안에 둔다: 판(.studio-panel)은 고정 배치라 쌓임 맥락을 만들고, 그 안의 디스크립션 창과 같은 맥락이어야 창이 단추 위에 올라온다 */}
      <TopButton />
      </div>
      <TextEditBar />
      {/* 짧은 알림 = DS Toast 그대로(I-06). 감싼 칸은 늘 있어 화면 낭독기가 새 알림을 읽고, 자리 · 폭 · 쌓임만 정한다(site.css .toast) */}
      <div className="toast" ref={toastBox} aria-live="polite">
        <Toast open={!!toastMsg} message={toastMsg?.text} />
      </div>
    </Ctx.Provider>
  );
}

/** 포털에서 Figma로 다시 읽어 게시한 데이터가 있으면 그것으로 그린다 (레이어 · 토큰까지) */
function withPublished<T extends { data: { key: string } } | null>(sc: T): T {
  const full = sc ? P.fullComp(sc.data.key) : null;
  return full && sc ? ({ ...sc, data: full } as T) : sc;
}

/** 본문이 스크롤되는 칸: 넓은 화면은 판 안(.layout), 좁은 화면은 창 전체 (공통 UI 지침 R-01: 페이지 전체는 스크롤하지 않음) */
function scrollBox(): HTMLElement | Window {
  const el = document.querySelector<HTMLElement>('.layout');
  return el && /auto|scroll/.test(getComputedStyle(el).overflowY) ? el : window;
}

/** 화면 위로 띄운 창(DS 층 · 초안 미리보기)이 열려 있는지 */
const OPEN_MODAL = '.pv-overlay, [data-ds-layer] [aria-modal="true"]';
/** 띄운 창의 아래 단추 줄 (문서 안 제자리 미리보기의 창은 뺀다 — 화면 위로 띄운 층 안의 것만) */
const MODAL_ROWS = ['.ds-modal__footer', '.ds-viewer-modal__footer', '.ds-dialog__actions', '.ds-side-panel__footer'].map((s) => `[data-ds-layer] ${s}`).join(', ');

/**
 * 짧은 알림 자리 (Y-504): ① 화면 아래 space-24 · 가운데(CSS 기본).
 * ② 그 자리에 화면 편집 막대(.te-bar) · 띄운 창의 아래 단추 줄이 있으면 그 위 끝에서 space-16 위로 올린다 (막대는 줄이 바뀌면 높이가 달라 그때그때 잰다).
 * ③ 창이 열려 있으면 뒤에 덮인 막대는 따지지 않는다 (초안 미리보기가 열리면 막대는 숨는다 · portal.css).
 */
function placeToast(el: HTMLElement | null) {
  if (!el) return;
  el.style.removeProperty('bottom');
  const h = el.offsetHeight;
  const w = el.offsetWidth;
  if (!h || !w) return;
  const H = window.innerHeight;
  // 기본 자리 아래 끝(화면 위에서) · 띄울 간격 space-16을 px로 (토큰 값을 그대로 따른다)
  const base = H - parseFloat(getComputedStyle(el).bottom);
  el.style.bottom = 'var(--space-16)';
  const gap = parseFloat(getComputedStyle(el).bottom) || 0;
  el.style.removeProperty('bottom');
  const mid = document.documentElement.clientWidth / 2;
  const left = mid - w / 2;
  const right = mid + w / 2;
  const sel = document.querySelector(OPEN_MODAL) ? MODAL_ROWS : `.te-bar, ${MODAL_ROWS}`;
  const rows = [...document.querySelectorAll<HTMLElement>(sel)]
    .filter((e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden')
    .map((e) => e.getBoundingClientRect())
    // 화면 아래쪽에 있고 알림과 가로로 겹치는 것만
    .filter((q) => q.width > 0 && q.top > H * 0.4 && q.left < right + gap && q.right > left - gap);
  let y = base;
  let top: number | null = null;
  for (let i = 0; i < rows.length; i++) {
    const o = rows.find((q) => y - h < q.bottom + gap && y > q.top - gap);
    if (!o) break;
    top = o.top;
    y = o.top - gap;
  }
  if (top !== null) el.style.bottom = `calc(${Math.round(H - top)}px + var(--space-16))`;
}

/** 맨 위로: 한 화면 넘게 내려가면 오른쪽 아래에 나타난다 */
function TopButton() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let box = scrollBox();
    const on = () => setShow((box instanceof Window ? box.scrollY : box.scrollTop) > window.innerHeight * 0.8);
    const bind = () => {
      box.removeEventListener('scroll', on);
      box = scrollBox();
      box.addEventListener('scroll', on, { passive: true });
      on();
    };
    bind();
    window.addEventListener('resize', bind);
    return () => {
      box.removeEventListener('scroll', on);
      window.removeEventListener('resize', bind);
    };
  }, []);
  return (
    <button
      type="button"
      className={`to-top${show ? ' show' : ''}`}
      aria-label="맨 위로"
      title="맨 위로"
      tabIndex={show ? 0 : -1}
      onClick={() => {
        scrollBox().scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        document.getElementById('content')?.focus({ preventScroll: true });
      }}
    >
      <Icon name="line/arrow-up" size={18} />
    </button>
  );
}
