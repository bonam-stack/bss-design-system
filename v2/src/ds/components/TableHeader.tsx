// TableHeader: 입력 표(폼 표)의 행 · 열 제목 칸 (role=rowheader). 글자 왼쪽 정렬, 둘째 줄 · 필수 별표 · 정보 버튼을 켠다.
// 오른쪽 · 아래 1px 선, 표의 첫 행처럼 위 경계가 필요하면 showTopDivider.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Table › TableHeader (5088:6298) · showSecondLabel · showRequired · showInfo · showTopDivider, label · secondLabel
// 토큰: table/formHeader/* · 글자색 table/header/color/fg/default · 글자 label/14/500 · 둘째 줄 label/13/400
import type { HTMLAttributes } from 'react';
import { Icon, textStyle, tok, visuallyHidden, ds } from '../shared';
import { Button } from './Button';

export interface TableHeaderProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
  secondLabel?: string;
  showSecondLabel?: boolean;
  /** 필수 별표 */
  showRequired?: boolean;
  /** 정보 버튼 */
  showInfo?: boolean;
  onInfo?: () => void;
  /** 위 1px 선 (표의 첫 행) */
  showTopDivider?: boolean;
  /** 칸 너비 (기본 내용에 맞춤) */
  width?: string;
}

export const TableHeader = ds<HTMLDivElement, TableHeaderProps>(function TableHeader({ label = 'Header', secondLabel = 'SubText', showSecondLabel = true, showRequired = true, showInfo = false, onInfo, showTopDivider = false, width, style, ...rest }: TableHeaderProps, ref) {
  const line = `${tok('table-border-width')} solid ${tok('table-form-header-color-border-default')}`;
  return (
    <div
      role="rowheader"
      data-part="root"
      ref={ref} {...rest}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        width,
        minHeight: tok('table-form-header-size-min-height'),
        padding: `${tok('table-form-header-space-padding-y')} ${tok('table-form-header-space-padding-x')}`,
        background: tok('table-form-header-color-bg-default'),
        borderRight: line,
        borderBottom: line,
        ...style,
      }}
    >
      <div data-part="labelGroup" style={{ display: 'flex', alignItems: 'center', gap: tok('table-form-header-icon-space-gap') }}>
        <div data-part="labelBox" style={{ display: 'flex', alignItems: 'center', gap: tok('table-form-header-space-gap') }}>
          <span data-part="label" style={{ ...textStyle('font-label-14-500'), color: tok('table-header-color-fg-default'), whiteSpace: 'nowrap' }}>{label}</span>
          {showRequired ? (
            <span data-part="requiredMark" style={{ display: 'flex', alignItems: 'flex-start', alignSelf: 'stretch' }}>
              <Icon name="line/asterisk" size={tok('table-form-header-icon-size')} color={tok('table-form-header-icon-color-fg-default')} />
              <span style={visuallyHidden}>(필수)</span>
            </span>
          ) : null}
        </div>
        {showInfo ? <Button data-part="infoButton" type="iconPlain" size="small" icon="line/info" label="설명" onClick={onInfo} /> : null}
      </div>
      {showSecondLabel ? (
        <div data-part="secondLabelRow" style={{ display: 'flex', gap: tok('table-form-header-space-gap') }}>
          <span data-part="secondLabel" style={{ flex: '1 1 0', minWidth: 0, ...textStyle('font-label-13-400'), color: tok('table-form-header-sub-label-color-fg-default') }}>{secondLabel}</span>
        </div>
      ) : null}
      {showTopDivider ? <span data-part="topDivider" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: tok('table-border-width'), background: tok('table-form-header-color-border-default') }} /> : null}
    </div>
  );
});

TableHeader.meta = { texts: { label: 'Header', secondLabel: 'SubText' } };
