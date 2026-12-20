// GridRowHeader: 그리드에서 각 행을 대표하는 행 머리 칸 (role=rowheader). 치수 · 테두리 · state · invalid 규칙은 GridCell과 같다.
// type checkbox 행 선택(가운데) · average 평균 행 제목 · total 합계 행 제목(어두운 바탕) · tree 그룹 행(펼침 버튼 + 그룹명(건수)) · leaf 잎 행(펼침 자리만 비우고 children).
// depth는 tree · leaf에서 1 · 2 · 3, 단계마다 32씩 들여쓴다 (1은 들여쓰기 없음). disabled는 되도록 쓰지 않는다.
// active: GridCell과 같은 행 활성 바탕 (checkbox · tree · leaf).
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Data Grid › ❖ Grid 활성 상태 테스트 › _GridRowHeader (18448:1528) · 339 변형 (정식 GridRowHeader 16522:10371에 active를 더한 시험판)
// 토큰: table/gridCell/* · table/cell/* · table/gridRowHeader/* (전달본에 없는 토큰은 parts/GridItems의 별칭)
import type { HTMLAttributes, ReactNode } from 'react';
import { bool, tok, useInteraction, ds } from '../shared';
import { Checkbox } from './Checkbox';
import type { CheckboxSelection } from './Checkbox';
import { GridAverageLabel, GridDivider, GridExpander, GridGroupLabel, GridText, GridTotalLabel, cellBackground, gridToken } from '../parts/GridItems';
import type { GridActive, GridState } from '../parts/GridItems';

export interface GridRowHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  type?: 'checkbox' | 'average' | 'total' | 'tree' | 'leaf';
  /** medium 높이 40 · large 48 (평균 행 · 아래 요약 영역의 합계 행) */
  size?: 'large' | 'medium';
  /** 모양을 이 상태로 고정 (selected는 행 선택). 비우면 마우스 상태를 그린다 */
  state?: GridState;
  invalid?: boolean | 'true' | 'false';
  /** 행 활성 (checkbox · tree · leaf) */
  active?: GridActive;
  /** tree · leaf 단계 (none: 다른 type) */
  depth?: 'none' | '1' | '2' | '3';
  showLeadingSpace?: boolean;
  /** 평균 행 위 1px 구분선 */
  showTopDivider?: boolean;
  /** 합계 행 아래 1px 구분선 */
  showBottomDivider?: boolean;
  /** leaf 칸 내용 (Figma content 슬롯 · 기본 GridText) */
  children?: ReactNode;
  /** average · total · tree 제목 */
  label?: string;
  /** total 보조 라벨 (예: 18개 항목) */
  secondLabel?: string;
  showSecondLabel?: boolean;
  /** tree 하위 건수 (늘 표시) */
  count?: string;
  /** tree 펼침 */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** checkbox 행 선택 */
  selection?: CheckboxSelection;
  onSelectionChange?: (selection: CheckboxSelection) => void;
  /** 칸 너비 (기본 Figma 260 · checkbox 44) */
  width?: string;
}

export const GridRowHeader = ds<HTMLDivElement, GridRowHeaderProps>(function GridRowHeader({ type = 'checkbox', size = 'medium', state = 'default', invalid = false, active = 'none', depth = 'none', showLeadingSpace = false, showTopDivider = false, showBottomDivider = false, children, label, secondLabel = '0개 항목', showSecondLabel = true, count = '(0)', expanded = false, onExpandedChange, selection, onSelectionChange, width, style, ...rest }: GridRowHeaderProps, ref) {
  const it = useInteraction();
  const summary = type === 'average' || type === 'total';
  const bad = !summary && bool(invalid);
  const look: GridState = summary ? 'default' : state !== 'default' ? state : it.hover ? 'hover' : 'default';
  const off = look === 'disabled';
  const tree = type === 'tree' || type === 'leaf';
  const steps = Math.max(0, Number(depth) - 1 || 0);
  return (
    <div
      role="rowheader"
      data-part="root"
      aria-selected={!summary && look === 'selected' ? true : undefined}
      aria-invalid={bad || undefined}
      aria-disabled={off || undefined}
      data-state={look}
      data-active={!summary && active !== 'none' ? active : undefined}
      {...(summary ? {} : it.pointer)}
      ref={ref} {...rest}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: type === 'checkbox' ? 'center' : 'flex-start',
        width: width ?? (type === 'checkbox' ? tok('size-44') : `calc(${tok('size-20')} * 13)`),
        minHeight: size === 'large' ? gridToken('table-grid-cell-large-size-min-height') : tok('table-grid-cell-size-min-height'),
        padding: `${tok('table-grid-cell-space-padding-y')} ${tok('table-grid-cell-space-padding-x')}`,
        background: type === 'average' ? gridToken('table-average-cell-color-bg-default') : type === 'total' ? gridToken('table-total-cell-color-bg-default') : cellBackground(look, 'none', bad, summary ? 'none' : active),
        borderBottom: summary ? undefined : `${tok('table-border-width')} solid ${tok('table-grid-cell-color-border-default')}`,
        ...style,
      }}
    >
      {showLeadingSpace ? <span data-part="leadingSpace" style={{ flexShrink: 0, width: tok('table-grid-cell-space-padding-x'), height: tok('size-32') }} /> : null}
      {type === 'checkbox' ? <Checkbox size="medium" showLabel={false} selection={selection} onSelectionChange={onSelectionChange} state={off ? 'disabled' : undefined} aria-label="행 선택" /> : null}
      {type === 'average' ? <GridAverageLabel label={label ?? '평균'} /> : null}
      {type === 'total' ? <GridTotalLabel appearance="inverse" size={size} label={label ?? '총계'} secondLabel={secondLabel} showSecondLabel={showSecondLabel} /> : null}
      {tree ? (
        <div data-part="treeLeadingGroup" style={{ display: 'flex', alignItems: 'center', flexShrink: 0, paddingRight: gridToken('table-grid-row-header-expander-space-gap'), paddingLeft: steps ? `calc(${gridToken('table-grid-row-header-space-indent')} * ${steps})` : undefined }}>
          <span data-part="expanderBox" style={{ display: 'flex', width: gridToken('table-grid-row-header-expander-size'), height: gridToken('table-grid-row-header-expander-size') }}>
            {type === 'tree' ? <GridExpander listState={expanded ? 'expanded' : 'collapsed'} state={off ? 'disabled' : undefined} onClick={() => onExpandedChange?.(!expanded)} /> : null}
          </span>
        </div>
      ) : null}
      {type === 'tree' ? <GridGroupLabel label={label ?? '그룹명'} count={count} /> : null}
      {type === 'leaf' ? (
        <div data-part="content" style={{ display: 'flex', alignItems: 'center', flex: '1 1 0', minWidth: 0 }}>
          {children ?? <GridText />}
        </div>
      ) : null}
      {type === 'average' && showTopDivider ? <GridDivider side="top" /> : null}
      {type === 'total' && showBottomDivider ? <GridDivider side="bottom" /> : null}
    </div>
  );
});

GridRowHeader.meta = { texts: {} };
