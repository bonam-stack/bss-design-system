// 그리드 셀 안 아이템 (Figma ❖ Data Grid › Item/GridCell/* · _Item/GridCell/Expander). GridCell · GridRowHeader가 안에서 쓰고,
// GridCell content 슬롯에 직접 넣어 쓴다 (포털 컴포넌트 목록에는 없음).
//  - GridText (Item/GridCell/Text 9264:10031): 계산하지 않는 값. size medium 14 · large 16, emphasis strong, appearance inverse(합계 행)
//  - GridNumber (Item/GridCell/Number 15135:13614): 계산하는 값. 늘 오른쪽 정렬, trend positive · negative
//  - GridTotalLabel (Item/GridCell/TotalLabel 15135:13600): 합계 행 제목 · 보조 라벨 · 구분점
//  - GridAverageLabel · GridGroupLabel: 평균 행 제목 · 트리 그룹 이름(건수)
//  - GridExpander (_Item/GridCell/Expander 15135:13501): 트리 펼침 버튼 20 (listState collapsed · expanded)
// 토큰: DS 전달본 tokens.css에 아직 없는 table/* 배리어블은 Figma 별칭 토큰을 쓴다 (gridToken 아래 표)
import type { ButtonHTMLAttributes, CSSProperties, HTMLAttributes } from 'react';
import { FocusRing, Icon, textStyle, tok, useInteraction } from '../shared';

/** DS 전달본에 없는 table/* 토큰 → Figma 별칭 (전달본에 들어오면 이 표에서 지운다) */
const ALIAS: Record<string, string> = {
  'table-average-cell-color-bg-default': 'color-bg-neutral-faint',
  'table-average-label-color-fg-default': 'color-fg-neutral-strong-default',
  'table-content-space-gap': 'space-4',
  'table-count-color-fg-default': 'color-fg-neutral-muted-default',
  'table-grid-cell-large-size-min-height': 'size-48',
  'table-grid-cell-large-content-size-height': 'size-40',
  'table-grid-row-header-expander-color-bg-default': 'color-bg-transparent',
  'table-grid-row-header-expander-color-fg-default': 'color-fg-neutral-muted-default',
  'table-grid-row-header-expander-color-fg-hover': 'color-fg-neutral-muted-hover',
  'table-grid-row-header-expander-color-fg-pressed': 'color-fg-neutral-muted-pressed',
  'table-grid-row-header-expander-color-fg-disabled': 'color-fg-neutral-disabled',
  'table-grid-row-header-expander-size': 'size-20',
  'table-grid-row-header-expander-space-gap': 'space-12',
  'table-grid-row-header-space-indent': 'space-32',
  'table-separator-size': 'size-8',
  'table-total-cell-color-bg-default': 'color-gray-700',
  'table-total-cell-color-fg-default': 'color-fg-on-inverse',
  'table-increase-color-fg-default': 'color-green-600',
  'table-decrease-color-fg-default': 'color-fg-danger-strong',
  'table-total-increase-color-fg-default': 'color-green-200',
  'table-total-decrease-color-fg-default': 'color-red-200',
};
/** 그리드 토큰 (전달본에 없으면 별칭) */
export const gridToken = (name: string) => tok(ALIAS[name] ?? name);

export type GridState = 'default' | 'hover' | 'selected' | 'disabled';
/** 행 활성: 행의 액션(신규 · 수정 · 조회 · 검색 · 삭제)으로 사이드 패널 · 팝업 · 펼침이 열린 동안 그 행을 표시 (Figma 테스트 ❖ Grid 활성 상태 18448:1118) */
export type GridActive = 'none' | 'new' | 'edit' | 'view' | 'search' | 'delete';
/** 활성 바탕: Figma가 기본 색 50을 바로 쓴다 (컴포넌트 토큰 없음) */
const ACTIVE_BG: Record<Exclude<GridActive, 'none'>, string> = { new: 'color-green-50', edit: 'color-orange-50', view: 'color-gray-50', search: 'color-blue-50', delete: 'color-red-50' };

/** 셀 바탕: 사용 불가 > 오류 > 활성 > 선택 > 주의 > 마우스 > 기본 (Figma GridCell · GridRowHeader 변형 표) */
export function cellBackground(look: GridState, importance: 'none' | 'attention', invalid: boolean, active: GridActive = 'none') {
  if (look === 'disabled') return tok('table-cell-color-bg-disabled');
  if (invalid) return tok('table-cell-color-bg-error');
  if (active !== 'none') return tok(ACTIVE_BG[active]);
  if (look === 'selected') return tok('table-selected-cell-color-bg-default');
  if (importance === 'attention') return tok('table-attention-cell-color-bg-default');
  return look === 'hover' ? tok('table-cell-color-bg-hover') : tok('table-cell-color-bg-default');
}

/** 칸 위 · 아래 1px 구분선 (평균 행 위, 합계 행 아래) */
export function GridDivider({ side }: { side: 'top' | 'bottom' }) {
  return <span data-part={`${side}Divider`} style={{ position: 'absolute', left: 0, right: 0, [side]: 0, height: tok('table-border-width'), background: tok('table-grid-cell-color-border-default') }} />;
}

const TEXT = {
  medium: { default: 'font-label-14-400', strong: 'font-label-14-700' },
  large: { default: 'font-label-16-500', strong: 'font-label-16-600' },
};

interface ItemBase extends Omit<HTMLAttributes<HTMLDivElement>, 'style'> {
  appearance?: 'default' | 'inverse';
  size?: 'large' | 'medium';
  emphasis?: 'default' | 'strong';
  style?: CSSProperties;
}

export interface GridTextProps extends ItemBase {
  text?: string;
  /** 글자 상자가 칸을 채우고 그 안에서 정렬한다 (담은 GridCell의 align과 같은 값) */
  align?: 'left' | 'center' | 'right';
}

export function GridText({ text = 'Text', appearance = 'default', size = 'medium', align = 'left', emphasis = 'default', style, ...rest }: GridTextProps) {
  return (
    <div data-part="Item/GridCell/Text" {...rest} style={{ display: 'flex', alignItems: 'center', gap: gridToken('table-content-space-gap'), flex: '1 1 0', minWidth: 0, ...style }}>
      <span data-part="text" style={{ flex: '1 1 0', minWidth: 0, textAlign: align, ...textStyle(TEXT[size][emphasis]), color: appearance === 'inverse' ? gridToken('table-total-cell-color-fg-default') : tok('table-cell-color-fg-default') }}>
        {text}
      </span>
    </div>
  );
}

export interface GridNumberProps extends ItemBase {
  /** 천 단위 쉼표 · 부호를 포함한 값 */
  value?: string;
  trend?: 'none' | 'positive' | 'negative';
}

export function GridNumber({ value = '0,000', appearance = 'default', size = 'medium', emphasis = 'default', trend = 'none', style, ...rest }: GridNumberProps) {
  const inv = appearance === 'inverse';
  const color =
    trend === 'positive' ? gridToken(inv ? 'table-total-increase-color-fg-default' : 'table-increase-color-fg-default')
    : trend === 'negative' ? gridToken(inv ? 'table-total-decrease-color-fg-default' : 'table-decrease-color-fg-default')
    : inv ? gridToken('table-total-cell-color-fg-default') : tok('table-cell-color-fg-default');
  return (
    <div data-part="Number" {...rest} style={{ display: 'flex', alignItems: 'center', flex: '1 1 0', minWidth: 0, ...style }}>
      <span data-part="value" style={{ flex: '1 1 0', minWidth: 0, textAlign: 'right', ...textStyle(TEXT[size][emphasis]), color }}>
        {value}
      </span>
    </div>
  );
}

export interface GridTotalLabelProps extends Omit<ItemBase, 'emphasis'> {
  label?: string;
  secondLabel?: string;
  showSecondLabel?: boolean;
}

export function GridTotalLabel({ label = '총계', secondLabel = '0개 항목', showSecondLabel = true, appearance = 'default', size = 'medium', style, ...rest }: GridTotalLabelProps) {
  const color = appearance === 'inverse' ? gridToken('table-total-cell-color-fg-default') : tok('table-cell-color-fg-default');
  const text = { ...textStyle(size === 'large' ? 'font-label-16-600' : 'font-label-14-700'), color, whiteSpace: 'nowrap' as const };
  return (
    <div data-part="TotalLabel" {...rest} style={{ display: 'flex', alignItems: 'center', gap: gridToken('table-content-space-gap'), height: size === 'large' ? gridToken('table-grid-cell-large-content-size-height') : undefined, ...style }}>
      <span data-part="label" style={text}>{label}</span>
      {showSecondLabel ? (
        <>
          <span data-part="dotGroup" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', width: gridToken('table-separator-size') }}>
            <span style={{ width: tok('table-bullet-size'), height: tok('table-bullet-size'), borderRadius: tok('table-bullet-radius'), background: color }} />
          </span>
          <span data-part="secondLabel" style={text}>{secondLabel}</span>
        </>
      ) : null}
    </div>
  );
}

/** 평균 행 제목 (Item/GridCell/AverageLabel · 높이 40) */
export function GridAverageLabel({ label = '평균' }: { label?: string }) {
  return (
    <div data-part="AverageLabel" style={{ display: 'flex', alignItems: 'center', gap: gridToken('table-content-space-gap'), height: gridToken('table-grid-cell-large-content-size-height') }}>
      <span data-part="label" style={{ ...textStyle('font-label-16-500'), color: gridToken('table-average-label-color-fg-default'), whiteSpace: 'nowrap' }}>{label}</span>
    </div>
  );
}

/** 트리 그룹 이름 + 하위 건수 (Item/GridCell/GroupLabel) */
export function GridGroupLabel({ label = '그룹명', count = '(0)' }: { label?: string; count?: string }) {
  const text = { ...textStyle('font-label-14-700'), whiteSpace: 'nowrap' as const };
  return (
    <div data-part="GroupLabel" style={{ display: 'flex', alignItems: 'center', gap: gridToken('table-content-space-gap') }}>
      <span data-part="label" style={{ ...text, color: tok('table-cell-color-fg-default') }}>{label}</span>
      <span data-part="count" style={{ ...text, color: gridToken('table-count-color-fg-default') }}>{count}</span>
    </div>
  );
}

export interface GridExpanderProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  listState?: 'collapsed' | 'expanded';
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  showFocus?: boolean;
}

export function GridExpander({ listState = 'collapsed', state, showFocus = false, disabled, style, ...rest }: GridExpanderProps) {
  const it = useInteraction();
  const off = disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  return (
    <button
      type="button"
      data-part="Expander"
      aria-expanded={listState === 'expanded'}
      aria-label={listState === 'expanded' ? '접기' : '펼치기'}
      disabled={off}
      {...it.pointer}
      {...it.focus}
      {...rest}
      style={{ position: 'relative', display: 'flex', padding: 0, border: 0, margin: 0, background: gridToken('table-grid-row-header-expander-color-bg-default'), cursor: off ? 'not-allowed' : 'pointer', outline: 'none', ...style }}
    >
      <Icon name={listState === 'expanded' ? 'line/chevron-down' : 'line/chevron-right'} size={tok('size-icon-large')} color={gridToken(`table-grid-row-header-expander-color-fg-${look}`)} />
      {showFocus || it.focusVisible ? <FocusRing radius={tok('radius-4')} /> : null}
    </button>
  );
}
