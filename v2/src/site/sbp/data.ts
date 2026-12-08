// SB라이브러리 › 블록 › 등록 UI 패턴 (Storyboard 등록 UI 패턴 50개 · catalog/sb-patterns.json).
// DS라이브러리와의 연결: 패턴이 쓰는 DS 컴포넌트(components → c-코드)와 바탕이 되는 DS 블록 · 컴포넌트(BASE).
// 본문(스펙)은 catalog/sb-patterns-full.json에서 페이지를 열 때 불러온다.
import indexJson from '../../../catalog/sb-patterns.json';

export interface SbPattern {
  id: string;
  n: string;
  kind: string;
  category: string;
  summary: string;
  subpatterns: string[];
  components: string[];
  keywords: string[];
}
export interface SbSection {
  title: string;
  text: string;
}

const index = indexJson as { source: { name: string; count: number; imported: string }; patterns: SbPattern[] };
export const sbPatterns = index.patterns;
export const sbSource = index.source;
/** 주소: #sbp-<패턴 id> (제목 = 패턴 id) */
export const sbRoute = (id: string) => `sbp-${id}`;
export const sbPattern = (route: string) => (route.startsWith('sbp-') ? sbPatterns.find((p) => p.id === route.slice(4)) || null : null);
/** 왼쪽 목록 묶음 순서 (원본 순서) */
export const sbCategories = [...new Set(sbPatterns.map((p) => p.category))];

let full: Promise<Record<string, SbSection[]>> | null = null;
export const loadSections = () =>
  (full ??= import('../../../catalog/sb-patterns-full.json').then((m) => Object.fromEntries((m.default as { patterns: { id: string; sections: SbSection[] }[] }).patterns.map((p) => [p.id, p.sections]))));

/** Storyboard 컴포넌트 이름 → DS라이브러리 카탈로그 코드 (없으면 null = DS에 아직 없음) */
const COMP_ALIAS: Record<string, string | null> = {
  dateField: 'c-date-picker',
  itemGridCellText: 'c-grid-cell',
  itemGridCellNumber: 'c-grid-cell',
  itemGridCellTotalLabel: 'c-grid-row-header',
  itemGridCellAverageLabel: 'c-grid-row-header',
  itemGridCellGroupLabel: 'c-grid-row-header',
  dataItem: null,
};
export const dsCode = (name: string): string | null => (name in COMP_ALIAS ? COMP_ALIAS[name] : `c-${name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()}`);

/** 패턴의 바탕이 되는 DS라이브러리 블록 · 컴포넌트 (이 패턴은 그것을 업무에 맞게 짠 SB 블록) */
const BASE: Record<string, string> = {
  layout_content_basic: 'b-content', layout_content_columns: 'b-content',
  contextbar_basic: 'b-context-bar', contextbar_sub: 'b-context-bar',
  page_title: 'b-top', page_callout: 'b-callout',
  action_basic: 'b-action', action_bottom: 'b-action',
  detail_info: 'b-detail-info',
  search_assist: 'b-search-general', search_input: 'b-search-general', search_multi_toggle: 'b-search-general', search_multi_wrap: 'b-search-general',
  search_select: 'b-search-general', search_select_target: 'b-search-general',
  search_sub_assist: 'b-search-general', search_sub_general: 'b-search-general', search_sub_instant: 'b-search-general', search_sub_multi: 'b-search-general',
  table_basic: 'b-table-basic', table_big: 'b-table-big',
  table_form_drag: 'b-table-basic', table_form_expand: 'b-table-basic', table_form_inline: 'b-table-basic',
  table_multi_select: 'b-table-basic', table_pivot: 'b-table-big', table_sum: 'b-table-basic', table_tree: 'b-table-basic', table_vertical: 'b-table-basic',
  tab_anchor: 'c-tabs', tab_content: 'c-tabs', tab_page: 'c-tabs',
  statusbar_paging: 'b-statusbar', statusbar_pivot: 'b-statusbar', statusbar_scroll: 'b-statusbar', statusbar_tree: 'b-statusbar',
  popup_fixed: 'c-modal', popup_full: 'c-modal', sidepanel_basic: 'c-side-panel', sidepanel_search: 'c-side-panel',
  alert: 'c-alert', dialog: 'c-dialog', snackbar: 'c-snackbar', toast: 'c-toast',
};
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
let descs: Promise<Record<string, SbDescRow[]>> | null = null;
export const loadDescriptions = () =>
  (descs ??= Promise.all(Object.values(descFiles).map((f) => f())).then((L) => Object.fromEntries(L.flatMap((m) => Object.entries(m.default).map(([id, v]) => [id, v.rows])))));
/** 디스크립션을 Figma [#description]에 붙여 넣을 글로 (행마다 번호 · 제목 · 본문) */
export const descText = (rows: SbDescRow[]) => rows.map((r) => `[@${r.num}]\n${r.title}\n${r.body}`).join('\n\n');

/** 디스크립션 번호 → 미리보기 요소 (번호 배지 자리). scripts로 뽑고 사람이 고친다 */
let marks: Promise<Record<string, Record<string, unknown>>> | null = null;
export const loadMarks = () => (marks ??= import('../../../catalog/sb-marks.json').then((m) => m.default as Record<string, Record<string, unknown>>));
