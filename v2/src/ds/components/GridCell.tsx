// GridCell: 그리드 한 행의 열별 데이터 칸 (role=gridcell). 최소 높이 40, 위아래 4 · 좌우 12 여백을 지키며 내용 높이만큼 늘고 아래 1px 선을 쓴다.
// type basic 일반 칸(children에 GridText · GridNumber 등), average 평균 행 값(높이 48 · 위 구분선), total 합계 행 값(어두운 바탕 · 아래 구분선).
// average · total은 GridNumber가 고정으로 들어가고 value · trend · emphasis만 바꾼다. 행 제목 칸은 GridRowHeader.
// active: 행의 액션으로 사이드 패널 · 팝업 · 펼침이 열린 동안 그 행 바탕을 바꾼다 (new 초록 · edit 주황 · view 회색 · search 파랑 · delete 빨강). 사용 불가 · 오류가 앞선다.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Data Grid › ❖ Grid 활성 상태 테스트 › _GridCell (18448:1119) · 291 변형 (정식 GridCell 9264:10041에 active를 더한 시험판)
// 토큰: table/gridCell/* · table/cell/* · 평균 · 합계 행 table/average/* · table/total/* · 증감 숫자 table/increase/* · table/decrease/* (DS 명세 v2.0.1)
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { bool, tok, useInteraction, ds } from '../shared';
import { GridDivider, GridNumber, GridText, cellBackground } from '../parts/GridItems';
import type { GridActive, GridState } from '../parts/GridItems';

export interface GridCellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** basic 일반 · average 평균 행 · total 합계 행 */
  type?: 'basic' | 'average' | 'total';
  /** medium 높이 40 · large 48 (평균 행 · 아래 요약 영역의 합계 행) */
  size?: 'large' | 'medium';
  align?: 'left' | 'center' | 'right';
  /** attention: 주의 칸 바탕 */
  importance?: 'none' | 'attention';
  /** 모양을 이 상태로 고정 (selected는 행 선택). 비우면 마우스 상태를 그린다 */
  state?: GridState;
  invalid?: boolean | 'true' | 'false';
  /** 행 활성 (basic만) */
  active?: GridActive;
  /** align=left에서 앞 12 여백 */
  showLeadingSpace?: boolean;
  /** align=right · 평균 · 합계에서 뒤 12 여백 */
  showTrailingSpace?: boolean;
  /** 평균 행 위 1px 구분선 */
  showTopDivider?: boolean;
  /** 합계 행 아래 1px 구분선 */
  showBottomDivider?: boolean;
  /** basic 칸 내용 (Figma content 슬롯 · 기본 GridText) */
  children?: ReactNode;
  /** average · total 값 */
  value?: string;
  trend?: 'none' | 'positive' | 'negative';
  /** 기본: total은 strong, 나머지 default */
  emphasis?: 'default' | 'strong';
  /** 칸 너비 (기본 Figma 260) */
  width?: string;
}

const JUSTIFY = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;

export const GridCell = ds<HTMLDivElement, GridCellProps>(function GridCell({ type = 'basic', size = 'medium', align = 'left', importance = 'none', state = 'default', invalid = false, active = 'none', showLeadingSpace = false, showTrailingSpace = false, showTopDivider = false, showBottomDivider = false, children, value = '0,000', trend = 'none', emphasis, width = `calc(${tok('size-20')} * 13)`, style, ...rest }: GridCellProps, ref) {
  const it = useInteraction();
  const basic = type === 'basic';
  const bad = basic && bool(invalid);
  const look: GridState = !basic ? 'default' : state !== 'default' ? state : it.hover ? 'hover' : 'default';
  const right = basic ? align : 'right';
  const space = (part: string) => <span data-part={part} style={{ flexShrink: 0, width: tok('table-grid-cell-space-padding-x'), height: tok('size-32') }} />;
  const cellStyle: CSSProperties = {
    position: 'relative',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    justifyContent: JUSTIFY[right],
    width,
    minHeight: size === 'large' ? tok('table-grid-cell-large-size-min-height') : tok('table-grid-cell-size-min-height'),
    padding: `${tok('table-grid-cell-space-padding-y')} ${tok('table-grid-cell-space-padding-x')}`,
    background: type === 'average' ? tok('table-average-cell-color-bg-default') : type === 'total' ? tok('table-total-cell-color-bg-default') : cellBackground(look, importance, bad, active),
    borderBottom: basic ? `${tok('table-border-width')} solid ${tok('table-grid-cell-color-border-default')}` : undefined,
    ...style,
  };
  return (
    <div
      role="gridcell"
      data-part="root"
      aria-selected={basic && look === 'selected' ? true : undefined}
      aria-invalid={bad || undefined}
      aria-disabled={look === 'disabled' || undefined}
      data-state={look}
      data-active={basic && active !== 'none' ? active : undefined}
      {...(basic ? it.pointer : {})}
      ref={ref} {...rest}
      style={cellStyle}
    >
      {basic && align === 'left' && showLeadingSpace ? space('leadingSpace') : null}
      {basic ? (
        <div data-part="content" style={{ display: 'flex', alignItems: 'center', justifyContent: JUSTIFY[align], flex: '1 1 0', minWidth: 0 }}>
          {children ?? <GridText align={align} />}
        </div>
      ) : (
        <GridNumber value={value} trend={trend} emphasis={emphasis ?? (type === 'total' ? 'strong' : 'default')} size={size} appearance={type === 'total' ? 'inverse' : 'default'} />
      )}
      {(!basic || align === 'right') && showTrailingSpace ? space('trailingSpace') : null}
      {type === 'average' && showTopDivider ? <GridDivider side="top" /> : null}
      {type === 'total' && showBottomDivider ? <GridDivider side="bottom" /> : null}
    </div>
  );
});

GridCell.meta = { texts: {} };
