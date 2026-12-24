// SB라이브러리 › 블록 › 등록 UI 패턴 (Storyboard 등록 UI 패턴 50개 · catalog/sb-patterns.json).
// DS라이브러리와의 연결: 패턴이 쓰는 DS 컴포넌트(components → c-코드)와 바탕이 되는 DS 블록 · 컴포넌트(BASE).
// 본문(스펙)은 catalog/sb-patterns-full.json에서 페이지를 열 때 불러온다.
import indexJson from '../../../catalog/sb-patterns.json';
import figmaJson from '../../../catalog/sb-blocks-figma.json';
import mapJson from '../../../catalog/sb-ds-map.json';
import diffJson from '../../../catalog/sb-ds-check.json';
import missJson from '../../../catalog/sb-ds-missing.json';

export interface SbPattern {
  id: string;
  n: string;
  kind: string;
  category: string;
  summary: string;
  subpatterns: string[];
  components: string[];
  keywords: string[];
  /** 블록 성격 (Figma Block List에서 분리한 블록만. 등록 UI 패턴은 카테고리로 정한다) */
  type?: string;
  /** 근거 UX 패턴 가이드 문서 (Figma Block List에서 분리한 블록만) */
  guides?: string[];
}
export interface SbSection {
  title: string;
  text: string;
}

const index = indexJson as { source: { name: string; count: number; imported: string }; patterns: SbPattern[] };
/** Figma Block List에서 분리한 기능 블록 (catalog/sb-blocks-figma.json): 등록 UI 패턴에 없던 것 */
const figmaBlocks = (figmaJson as { patterns: (SbPattern & { sections: SbSection[] })[] }).patterns;
export const sbPatterns: SbPattern[] = [...index.patterns, ...figmaBlocks];
export const sbSource = index.source;
/** 주소: #sbp-<패턴 id> (제목 = 패턴 id) */
export const sbRoute = (id: string) => `sbp-${id}`;
export const sbPattern = (route: string) => (route.startsWith('sbp-') ? sbPatterns.find((p) => p.id === route.slice(4)) || null : null);
/** 왼쪽 목록 묶음 순서 (원본 순서) */
export const sbCategories = [...new Set(sbPatterns.map((p) => p.category))];

/**
 * 패턴의 블록 성격: SB 블록(GNB · LNB …)과 같은 분류(store BLOCK_TYPES)에 넣어 SB라이브러리 › 블록 › 기능 블록 아래에 함께 둔다.
 * Storyboard 카테고리 → 성격. 페이지 헤더 · 안내 중 콘텍스트 바는 앱 구조, 폼 · 입력 중 상세정보는 컨텐트(b-detail-info와 같음).
 */
const TYPE_OF_CATEGORY: Record<string, string> = {
  '영역·레이아웃': '컨텐트',
  '페이지 헤더·안내': '화면 머리',
  '액션': '컨텐트 유틸리티',
  '폼·입력': '컨텐트 본문',
  '검색·조회조건': '조회조건',
  '테이블': '컨텐트 본문',
  '탭': '컨텐트',
  '스테이터스 바': '컨텐트 유틸리티',
  '팝업·사이드 패널': '오버레이',
  '피드백': '오버레이',
};
export const sbBlockType = (p: SbPattern) => p.type || (p.id.startsWith('contextbar_') ? '앱 구조' : p.id === 'detail_info' ? '컨텐트' : TYPE_OF_CATEGORY[p.category] || '컨텐트');

let full: Promise<Record<string, SbSection[]>> | null = null;
export const loadSections = () =>
  (full ??= import('../../../catalog/sb-patterns-full.json').then((m) => Object.fromEntries((m.default as { patterns: { id: string; sections: SbSection[] }[] }).patterns.concat(figmaBlocks).map((p) => [p.id, p.sections]))));

/** Storyboard 컴포넌트 이름 → DS라이브러리 카탈로그 코드 (없으면 null = DS에 아직 없음) */
const COMP_ALIAS: Record<string, string | null> = (mapJson as { componentAlias: Record<string, string | null> }).componentAlias;
export const dsCode = (name: string): string | null => (name in COMP_ALIAS ? COMP_ALIAS[name] : `c-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`);

/** 패턴의 바탕이 되는 DS라이브러리 블록 · 컴포넌트 (이 패턴은 그것을 업무에 맞게 짠 SB 블록) */
const BASE: Record<string, string> = (mapJson as { base: Record<string, string> }).base;
export const sbBase = (id: string): string | null => BASE[id] || null;

/** 이 DS 코드(컴포넌트 · 블록)를 쓰거나 바탕으로 하는 SB 블록 */
export const sbUsing = (code: string) => sbPatterns.filter((p) => BASE[p.id] === code || p.components.some((c) => dsCode(c) === code));

/** 디스크립션 1차 초안 (BSS/BO 통합 디스크립션 가이드 v0.5 형식 · catalog/sb-descriptions/*.json) */
export interface SbDescRow {
  num: string;
  title: string;
  body: string;
}
const descFiles = import.meta.glob<{ default: Record<string, { rows: SbDescRow[] }> }>('../../../catalog/sb-descriptions/*.json');
/** DS라이브러리 컴포넌트 디스크립션 (catalog/ds-descriptions/c-<key>.json · 같은 형식, 키는 카탈로그 코드). SB 블록 디스크립션(기획자 원문)과 폴더를 나눈다 */
const dsDescFiles = import.meta.glob<{ default: Record<string, { rows: SbDescRow[] }> }>('../../../catalog/ds-descriptions/*.json');
const DS_OWN = new Set(Object.keys(dsDescFiles).map((p) => p.replace(/^.*\/([^/]+)\.json$/, '$1')));
let descs: Promise<Record<string, SbDescRow[]>> | null = null;
export const loadDescriptions = () =>
  (descs ??= Promise.all([...Object.values(descFiles), ...Object.values(dsDescFiles)].map((f) => f())).then((L) => Object.fromEntries(L.flatMap((m) => Object.entries(m.default).map(([id, v]) => [id, v.rows])))));
/** DS라이브러리 항목에 띄울 디스크립션: 컴포넌트는 제 디스크립션(ds-descriptions), 컴포넌트 폴더가 없는 항목은 같은 것을 그린 SB 블록의 디스크립션을 그대로 쓴다 */
const DS_DESC: Record<string, string> = { 'c-page-header': 'page_title' };
export const dsDescId = (code: string): string | null => DS_DESC[code] || (DS_OWN.has(code) ? code : null);
/** DS라이브러리 블록 문서에 보일 미리보기 (DS 코드 → SB 블록 아이디). 여러 SB 블록이 한 DS 블록을 바탕으로 하면 기본이 되는 것 */
const DS_PREVIEW: Record<string, string> = {
  'b-gnb': 'b-gnb',
  'b-lnb': 'b-lnb',
  'b-context-bar': 'contextbar_basic',
  'b-top': 'page_title',
  'b-callout': 'page_callout',
  'b-search-general': 'search_input',
  'b-detail-info': 'detail_info',
  'b-content': 'layout_content_basic',
  'b-action': 'action_basic',
  'b-table-basic': 'table_basic',
  'b-table-big': 'table_big',
  'b-statusbar': 'statusbar_paging',
  'b-node': 'node_block',
  'b-hud': 'node_control_bar',
  'b-actionbar': 'node_action_bar',
};
export const dsPreviewId = (code: string): string | null => DS_PREVIEW[code] || null;
/** 디스크립션을 Figma [#description]에 붙여 넣을 글로 (행마다 번호 · 제목 · 본문) */
export const descText = (rows: SbDescRow[]) => rows.map((r) => `[@${r.num}]\n${r.title}\n${r.body}`).join('\n\n');

/** SB 블록이 DS라이브러리 · UX 패턴 가이드와 다른 곳 (catalog/sb-ds-check.json). 확인용 표시만, SB 원문은 고치지 않음 */
export interface SbDiffRef {
  kind: 'spec' | 'desc' | 'comp' | 'block' | 'ux' | 'fact';
  code?: string;
  quote?: string;
  text?: string;
}
export interface SbDiffItem {
  level: 'conflict' | 'check';
  topic: string;
  sb: SbDiffRef[];
  ds: SbDiffRef[];
  why: string;
  hint?: string;
}
const diffs = (diffJson as unknown as { blocks: Record<string, { checked: string; items: SbDiffItem[] }> }).blocks;
export const sbDiff = (id: string) => diffs[id] || null;

/** DS라이브러리에 없어 미리보기에서 직접 그린 부분 (catalog/sb-ds-missing.json) */
export interface SbMissing {
  name: string;
  /** none = 컴포넌트가 없음 · shape = 비슷한 컴포넌트(near)에 이 모양이 없음 · swap = DS의 다른 색 · 아이콘으로 대신함 */
  level: 'none' | 'shape' | 'swap';
  near?: string;
  nums: string[];
  note: string;
}
const missing = (missJson as unknown as { blocks: Record<string, SbMissing[]> }).blocks;
export const sbMissing = (id: string): SbMissing[] => missing[id] || [];
export const MISS_LEVEL: Record<SbMissing['level'], { label: string; desc: string }> = {
  none: { label: 'DS에 없음', desc: '컴포넌트가 없어 토큰으로 직접 그림' },
  shape: { label: '이 모양 없음', desc: '비슷한 컴포넌트는 있지만 이 모양이 없어 직접 그림' },
  swap: { label: '대신 씀', desc: '색 · 아이콘이 없어 DS의 다른 것으로 대신함' },
};
/** 부품별로 모은 것 (매핑표 › DS에 없는 것): 이름 · 이유가 같으면 한 줄, 많이 쓰는 것부터 */
export interface SbMissingPart extends Omit<SbMissing, 'nums' | 'note'> {
  notes: string[];
  blocks: { id: string; nums: string[] }[];
}
export const sbMissingParts: SbMissingPart[] = (() => {
  const by = new Map<string, SbMissingPart>();
  for (const [id, list] of Object.entries(missing))
    for (const { name, level, near, nums, note } of list) {
      const k = `${level}|${name}`;
      const x = by.get(k) || { name, level, near, notes: [], blocks: [] };
      if (!x.notes.includes(note)) x.notes.push(note);
      x.blocks.push({ id, nums });
      by.set(k, x);
    }
  return [...by.values()].sort((a, b) => b.blocks.length - a.blocks.length);
})();
