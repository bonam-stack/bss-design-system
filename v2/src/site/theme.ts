// 다크 모드 — BSS SB Studio와 같은 방식 (스튜디오 최종 POC tokens.css 6구역 다크 · 7구역 SB 화면 예외).
// - html[data-theme="dark"] · localStorage 'sbstudio-theme'(스튜디오와 같은 이름) · 기본 라이트, OS 설정은 따르지 않는다.
//   바꾸는 곳은 계정 팝업의 '다크 모드' 스위치(스튜디오 계정 팝업과 같은 자리). 처음 그릴 때 깜박이지 않게 index.html이 먼저 적용한다.
// - 포털 화면(머리 · 탭 · 목록 · 본문 · 표)만 어두워진다: styles/dark.css가 DS 토큰 · 포털 변수를 다크 값으로 덮는다.
// - DS 컴포넌트에는 다크가 없으므로(12-23 사용자 '컴포넌트는 다크모드가 없으니 원소스 보여주면 됨') 미리보기 · 견본은
//   DS 전달본(v2/tokens/ds/tokens.css) 라이트 값을 그 자리에서 다시 받는다 — 스튜디오가 SB 화면(.screen)에 라이트 정의를 다시 주는 것과 같다.
//   다시 줄 토큰은 다크가 덮는 토큰과, 그 토큰을 (거쳐서라도) 가리키는 토큰뿐이다. 포털에서 게시한 토큰 값(pub-tokens)도 그대로 따른다.
import { useEffect, useState } from 'react';
import dsTokensCss from '../../tokens/ds/tokens.css?raw';
import siteCss from './styles/site.css?raw';
import portalCss from './styles/portal.css?raw';
import darkCss from './styles/dark.css?raw';

export type Theme = 'light' | 'dark';
export const THEME_KEY = 'sbstudio-theme';

/** 미리보기 · 견본 자리 (다크에서도 DS 라이트 값으로 그린다). 새 미리보기 틀을 만들면 여기에 더한다 */
export const LIGHT_SCOPE: readonly string[] = [
  '.sb-canvas', // 컴포넌트 라이브 무대 (컴포넌트 · 포털 컴포넌트 · 스펙 컴포넌트 문서, 초안 미리보기)
  '.case-stage', // Properties 경우 격자 칸
  '.gd-canvas', // Anatomy · 스펙 그림
  '.gd-ex', // Guidelines 표 예시 칸
  '.spec-ex', // 스펙 컴포넌트 표 예시 칸
  '.cmp-row', // React ↔ Figma 비교 줄
  '.sbp-preview', // SB · DS 블록 상태 그림
  '.sbp-try', // 블록 직접 해보기
  '.sbm-thumb', // 매핑표 미리보기 칸
  '.sbm-pop-pv', // 매핑표 빠른 보기 미리보기
  '.gx-ex-screen', // UX 패턴 가이드 실제 예시 화면
  '.mo-try', // 모션 적용 전 · 후 비교
  '.mo-stage', // 모션 역할 견본 무대 (팝오버 · 딤 · 패널 그림)
  '.mo-live', // 모션을 눌러 보는 실제 컴포넌트 칸
  '.icon-grid', // 아이콘 타일
  '.slot-ex', // 아이콘 크기 · 슬롯 견본 칸
  '.sizes', // 아이콘 상세 크기 견본
  '.pt-canvas', // UX 패턴 그림
  '.pt-example', // UX 패턴 유형 견본
  '.light-layer', // 미리보기에서 연 팝업이 붙는 층 (lightLayerHost)
];

export const getTheme = (): Theme => (typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

/** 테마 바꾸기: html의 data-theme과 저장값을 함께 바꾼다 (스튜디오와 같음) */
export function setTheme(t: Theme) {
  document.documentElement.setAttribute('data-theme', t);
  try {
    localStorage.setItem(THEME_KEY, t);
  } catch {
    /* 저장이 막힌 창에서는 이번 화면만 바꾼다 */
  }
}

/** 지금 테마 (다른 곳에서 바꿔도 따라온다) */
export function useTheme(): [Theme, (t: Theme) => void] {
  const [t, setT] = useState<Theme>(getTheme);
  useEffect(() => {
    const mo = new MutationObserver(() => setT(getTheme()));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => mo.disconnect();
  }, []);
  return [t, setTheme];
}

// ---------- 미리보기 라이트 범위 ----------

const strip = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** 맨 바깥(@media 밖) 블록 중 선택자가 sel과 같은 것들의 선언 (뒤에 온 값이 이김) */
function blockDecls(css: string, match: (sel: string) => boolean, into: Map<string, string> = new Map()): Map<string, string> {
  const s = strip(css);
  let depth = 0;
  let start = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '{') {
      if (depth === 0) {
        const sel = s.slice(start, i).trim();
        const end = s.indexOf('}', i);
        const inner = s.slice(i + 1, end);
        if (match(sel) && !inner.includes('{')) {
          for (const m of inner.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*([^;]+);/g)) into.set(m[1], m[2].trim());
        }
      }
      depth++;
    } else if (c === '}') {
      depth--;
      if (depth === 0) start = i + 1;
    } else if (c === ';' && depth === 0) start = i + 1;
  }
  return into;
}

const isRoot = (sel: string) => sel === ':root';
const isDarkRoot = (sel: string) => sel.replace(/[\s'"]+/g, '') === ':root[data-theme=dark]';

/** DS 전달본 라이트 값 · 포털 변수 라이트 값(site.css · portal.css의 :root) · 다크가 덮는 이름 (한 번만 읽는다) */
const BASE = (() => {
  const ds = blockDecls(dsTokensCss, isRoot);
  const portal = blockDecls(portalCss, isRoot, blockDecls(siteCss, isRoot));
  const dark = blockDecls(darkCss, isDarkRoot);
  return { ds, portal, darkNames: [...dark.keys()] };
})();

const refsOf = (v: string) => [...v.matchAll(/var\((--[a-zA-Z0-9-]+)/g)].map((m) => m[1]);

/**
 * 미리보기에서 라이트 값으로 다시 줄 이름과 값.
 * 다크가 덮는 이름과, 그 이름을 (거쳐서라도) 가리키는 DS 토큰 · 포털 변수 전부 — 사용자 속성의 var()는 선언한 자리(:root)에서 풀리므로
 * 가리키는 쪽도 범위 안에서 다시 선언해야 라이트로 풀린다. 값은 게시값 → DS 전달본 → 포털 변수 순.
 */
function lightDecls(pub: Record<string, string>): [string, string][] {
  const { ds, portal, darkNames } = BASE;
  const val = new Map<string, string>([...portal, ...ds, ...Object.entries(pub)]);
  const hit = new Set(darkNames.filter((n) => val.has(n)));
  const refs = new Map([...val].map(([n, v]) => [n, refsOf(v)]));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [n, r] of refs) if (!hit.has(n) && r.some((x) => hit.has(x))) (hit.add(n), (grew = true));
  }
  return [...hit].map((n) => [n, val.get(n)!]);
}

let memo: [string, string] = ['', ''];

/**
 * 미리보기 라이트 범위 CSS (다크일 때만 걸린다). pub = 포털에서 게시한 토큰 값(이름 → 값).
 * 범위 틀마다 color-scheme: light(네이티브 칸 · 스크롤바)와, 범위 틀이 글자색을 따로 정하지 않았을 때 라이트 본문색을 준다.
 */
export function lightScopeCss(pub: Record<string, string> = {}): string {
  if (!LIGHT_SCOPE.length) return '';
  const key = JSON.stringify(pub);
  if (memo[0] === key && memo[1]) return memo[1];
  const sel = LIGHT_SCOPE.join(', ');
  const L = lightDecls(pub).map(([n, v]) => `${n}: ${v};`);
  const css = `:root[data-theme="dark"] :is(${sel}) { color-scheme: light; ${L.join(' ')} }\n:where(:root[data-theme="dark"]) :where(${sel}) { color: var(--fg); }`;
  memo = [key, css];
  return css;
}

/** 미리보기 안에서 문서 맨 위층에 띄우는 팝업(직접 해보기의 목록 · 달력 · 모달)이 붙을 자리 — 라이트 범위 안 */
let host: HTMLElement | null = null;
export function lightLayerHost(): HTMLElement {
  if (host?.isConnected) return host;
  host = document.createElement('div');
  host.className = 'light-layer';
  document.body.appendChild(host);
  return host;
}
