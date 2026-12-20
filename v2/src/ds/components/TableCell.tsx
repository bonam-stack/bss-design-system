// TableCell: 입력 표(폼 표)의 데이터 칸 (role=cell). 글자 · 입력 · 버튼 · 체크박스 등을 children(Figma content 슬롯)에 담는다.
// 최소 높이 56, 위아래 · 좌우 12 여백을 지키며 내용만큼 늘고 아래 1px 선. 표의 첫 행처럼 위 경계가 필요하면 showTopDivider.
// 슬롯 기본 내용은 TableCellText (Figma Item/TableCell/Text 5088:6327 · plain · bullet).
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Table › TableCell (5220:1324) · showTopDivider, content 슬롯
// 토큰: table/formCell/* · 바탕 table/cell/color/bg/default · 글자 table/cell/color/fg/default label/14/400 · 점 table/bullet/*
import type { HTMLAttributes, ReactNode } from 'react';
import { textStyle, tok, ds } from '../shared';

export interface TableCellTextProps extends HTMLAttributes<HTMLDivElement> {
  text?: string;
  /** plain 글자 · bullet 앞에 점 */
  type?: 'plain' | 'bullet';
}

/** 표 칸 글자 (Item/TableCell/Text) */
export function TableCellText({ text = 'Text', type = 'plain', style, ...rest }: TableCellTextProps) {
  return (
    <div data-part="Item/TableCell/Text" {...rest} style={{ display: 'flex', alignItems: 'center', gap: type === 'bullet' ? tok('table-bullet-space-gap') : undefined, width: `calc(${tok('size-20')} * 5)`, ...style }}>
      {type === 'bullet' ? (
        <span data-part="dotGroup" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: tok('size-8'), height: tok('font-label-14-400-line-height') }}>
          <span style={{ width: tok('table-bullet-size'), height: tok('table-bullet-size'), borderRadius: tok('table-bullet-radius'), background: tok('table-bullet-color-bg-default') }} />
        </span>
      ) : null}
      <span data-part="text" style={{ flex: '1 1 0', minWidth: 0, ...textStyle('font-label-14-400'), color: tok('table-cell-color-fg-default') }}>{text}</span>
    </div>
  );
}

export interface TableCellProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 칸 내용 (Figma content 슬롯 · 기본 TableCellText) */
  children?: ReactNode;
  /** 위 1px 선 (표의 첫 행) */
  showTopDivider?: boolean;
  /** 칸 너비 (기본 Figma 206) */
  width?: string;
}

export const TableCell = ds<HTMLDivElement, TableCellProps>(function TableCell({ children, showTopDivider = false, width = `calc(${tok('size-20')} * 10.3)`, style, ...rest }: TableCellProps, ref) {
  const line = `${tok('table-border-width')} solid ${tok('table-form-cell-color-border-default')}`;
  return (
    <div
      role="cell"
      data-part="root"
      ref={ref} {...rest}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width,
        minHeight: tok('table-form-cell-size-min-height'),
        padding: `${tok('table-form-cell-space-padding-y')} ${tok('table-form-cell-space-padding-x')}`,
        background: tok('table-cell-color-bg-default'),
        borderBottom: line,
        ...style,
      }}
    >
      <div data-part="content" style={{ display: 'flex', alignSelf: 'stretch' }}>
        {children ?? <TableCellText />}
      </div>
      {showTopDivider ? <span data-part="topDivider" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: tok('table-border-width'), background: tok('table-form-cell-color-border-default') }} /> : null}
    </div>
  );
});

TableCell.meta = { texts: {} };
