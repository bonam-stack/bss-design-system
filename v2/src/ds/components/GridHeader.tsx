// GridHeader: 그리드 위쪽에서 각 열의 항목명을 보여 주는 머리글 (role=columnheader). 최소 높이 40, 위 · 아래 1px 선.
// content text(align left · center · right) · checkbox(가운데 · 최소 너비 40, 전체 선택) · empty(빈 칸, 40). showSort 정렬 버튼 · showInfo 정보 버튼 · 앞 · 뒤 12 여백 · showTrailingDivider 오른쪽 세로 구분선.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Data Grid › GridHeader (9264:9962) · content 3 × align 3 (5 변형)
// 토큰: table/gridHeader/* · 선 두께 table/borderWidth · 글자색 table/header/color/fg/default · 글자 label/14/600
import type { HTMLAttributes } from 'react';
import { textStyle, tok, ds } from '../shared';
import { Button } from './Button';
import { Checkbox } from './Checkbox';
import type { CheckboxSelection } from './Checkbox';

export interface GridHeaderProps extends HTMLAttributes<HTMLDivElement> {
  content?: 'text' | 'checkbox' | 'empty';
  /** text는 left · center · right, checkbox는 center */
  align?: 'left' | 'center' | 'right';
  label?: string;
  showSort?: boolean;
  showInfo?: boolean;
  showLeadingSpace?: boolean;
  showTrailingSpace?: boolean;
  /** 오른쪽 끝 세로 구분선 (위아래 꽉 채움) */
  showTrailingDivider?: boolean;
  /** 정렬 버튼 · 정보 버튼을 누를 때 */
  onSort?: () => void;
  onInfo?: () => void;
  /** checkbox 전체 선택 */
  selection?: CheckboxSelection;
  onSelectionChange?: (selection: CheckboxSelection) => void;
  /** 칸 너비 (기본 Figma 120 · checkbox는 내용에 맞춤) */
  width?: string;
}

const JUSTIFY = { left: 'flex-start', center: 'center', right: 'flex-end' } as const;

export const GridHeader = ds<HTMLDivElement, GridHeaderProps>(function GridHeader({ content = 'text', align = 'left', label = 'Header', showSort = true, showInfo = false, showLeadingSpace = false, showTrailingSpace = false, showTrailingDivider = false, onSort, onInfo, selection, onSelectionChange, width, style, ...rest }: GridHeaderProps, ref) {
  const box = content === 'checkbox';
  const empty = content === 'empty';
  const a = box || empty ? 'center' : align;
  const space = (part: string) => <span data-part={part} style={{ flexShrink: 0, width: tok('table-grid-header-space-padding-x'), height: tok('size-24') }} />;
  return (
    <div
      role="columnheader"
      data-part="root"
      ref={ref} {...rest}
      style={{
        position: showTrailingDivider ? 'relative' : undefined,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: JUSTIFY[a],
        width: width ?? (box || empty ? undefined : `calc(${tok('size-40')} * 3)`),
        minWidth: box || empty ? tok('size-40') : undefined,
        minHeight: tok('table-grid-header-size-min-height'),
        padding: `${tok('table-grid-header-space-padding-y')} ${tok('table-grid-header-space-padding-x')}`,
        background: tok('table-grid-header-color-bg-default'),
        borderTop: `${tok('table-border-width')} solid ${tok('table-grid-header-color-border-default')}`,
        borderBottom: `${tok('table-border-width')} solid ${tok('table-grid-header-color-border-default')}`,
        ...style,
      }}
    >
      {showLeadingSpace ? space('leadingSpace') : null}
      {empty ? null : box ? (
        <Checkbox size="medium" showLabel={false} selection={selection} onSelectionChange={onSelectionChange} aria-label="전체 선택" />
      ) : (
        <div data-part="labelRow" style={{ display: 'flex', alignItems: 'center', justifyContent: JUSTIFY[a], gap: tok('table-grid-header-space-gap'), flex: '1 1 0', minWidth: 0 }}>
          <span data-part="label" style={{ ...textStyle('font-label-14-600'), color: tok('table-header-color-fg-default'), whiteSpace: 'nowrap' }}>{label}</span>
          {showInfo ? <Button data-part="infoButton" type="iconPlain" size="small" icon="line/info" label="설명" onClick={onInfo} /> : null}
          {showSort ? <Button data-part="sortButton" type="iconPlain" size="small" icon="line/sort" label="정렬" onClick={onSort} /> : null}
        </div>
      )}
      {showTrailingSpace ? space('trailingSpace') : null}
      {/* Figma trailingDivider: 1 × 칸 높이, 오른쪽 끝 (색 gray 200 = color/border/neutral/muted) */}
      {showTrailingDivider ? <span data-part="trailingDivider" aria-hidden="true" style={{ position: 'absolute', top: `calc(-1 * ${tok('table-border-width')})`, bottom: `calc(-1 * ${tok('table-border-width')})`, right: 0, width: tok('table-border-width'), background: tok('color-border-neutral-muted') }} /> : null}
    </div>
  );
});

GridHeader.meta = { texts: { label: 'Header' } };
