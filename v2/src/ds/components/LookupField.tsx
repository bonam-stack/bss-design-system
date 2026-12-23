// LookupField: 검색 창(조회 팝업)에서 고른 값을 보여 주는 칸. 값은 직접 입력하지 않고, 오른쪽 검색 버튼 · 칸 클릭 · Enter로 검색 창을 연다(onSearch).
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Lookup Field › LookupField (5168:16374) · actionType 3 × importance 3 × state 5 × invalid 2 × size 3,
//        showLabel · showHelperText · showActionButton · showTrailingButton · showFocus
// actionType=file(2026-12 갱신): 값 칸 왼쪽에 Button square secondary(업로드 아이콘 · 파일 선택), showTrailingButton으로 오른쪽 Button square primary(유효성 검사). 전체 폭 400
// 토큰: DS 컴포넌트 명세 lookupField (칸 lookup-field-*, 색 field-*). 조회 버튼은 actionType icon이면 Button type=icon base(button-icon-only-*),
//        round이면 Button type=round base(button-inline-*, 문구 actionLabel)
import { useId } from 'react';
import type { CSSProperties, InputHTMLAttributes } from 'react';
import { FocusRing, bool, motion, textStyle, tok, useInteraction, ds } from '../shared';
import { bareInput, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';
import { Button } from './Button';
import { FieldLabel } from './Label';
import { HelperText } from './HelperText';

/** Figma state: selected는 조회해 고른 값이 있는 모양(코드 상태는 default). focus 상태는 없다 */
export type LookupFieldState = 'default' | 'hover' | 'selected' | 'readOnly' | 'disabled';

export interface LookupFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'readOnly'> {
  /** 고른 값 (검색 창에서 받은 값을 넣는다) */
  value?: string;
  defaultValue?: string;
  /** 검색 창을 열 때 (검색 버튼 · 칸 클릭 · Enter · Space) */
  onSearch?: () => void;
  size?: 'large' | 'medium' | 'small';
  importance?: Importance;
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 둔다 */
  state?: LookupFieldState;
  /** 값을 바꿀 수 없음 (검색 버튼도 비활성) */
  readOnly?: boolean;
  label?: string;
  showLabel?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  /** 조회 버튼 모양: icon 아이콘 버튼, round 문구 버튼, file 왼쪽 파일 선택 버튼 */
  actionType?: 'icon' | 'round' | 'file';
  /** 오른쪽 조회 버튼 */
  showActionButton?: boolean;
  /** @deprecated showActionButton과 같다 (예전 이름) */
  showSearchButton?: boolean;
  /** round 조회 버튼 글 */
  actionLabel?: string;
  /** file 버튼 글 */
  fileLabel?: string;
  /** file: 값 칸 오른쪽 버튼 (Button square primary) */
  showTrailingButton?: boolean;
  /** 오른쪽 버튼 글 */
  trailingLabel?: string;
  /** 오른쪽 버튼을 누를 때 */
  onTrailingClick?: () => void;
  showFocus?: boolean;
  /** 필드 전체 폭 (조회 버튼 포함). 값 칸이 나머지를 채운다 (최소 120). 기본은 Figma 변형의 폭 */
  width?: number | string;
  className?: string;
  style?: CSSProperties;
}

/** Figma 변형의 기본 전체 폭 (값 칸 200 + 간격 + 조회 버튼, Figma에서 고정). 쓰는 자리에서 width로 바꾼다 */
const FIGMA_WIDTH = { icon: { large: 248, medium: 244, small: 236 }, round: { large: 286, medium: 281, small: 274 }, file: { large: 400, medium: 400, small: 400 } };
/** 값 칸 최소 폭 (Figma invalidBox · inputBox minWidth) */
const MIN_INPUT = 120;

const TEXT = { large: textStyle('font-label-16-400'), medium: textStyle('font-label-15-400'), small: textStyle('font-label-14-400') };

export const LookupField = ds<HTMLInputElement, LookupFieldProps>(function LookupField({ value, defaultValue = '', onSearch, size = 'large', importance = 'none', invalid, state, readOnly, label = 'Label', showLabel = false, helperText = 'HelperText', showHelperText = false, actionType = 'icon', showActionButton, showSearchButton, actionLabel = 'Button', fileLabel = '파일 선택', showTrailingButton = false, trailingLabel = '유효성 검사', onTrailingClick, showFocus = false, width, placeholder = 'Placeholder', disabled, id, className, style, onKeyDown, onClick, ...input }: LookupFieldProps, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const v = value ?? defaultValue;
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const forced: FieldState | undefined = state === 'selected' ? 'entered' : state;
  // 포커스 모양이 없는 필드라 focused는 넘기지 않는다 (포커스는 링으로만 보인다)
  const look = fieldLook({ state: forced, disabled: disabled || state === 'disabled', readOnly: readOnly || state === 'readOnly', focused: false, hover: it.hover, hasValue: !!v });
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);
  const locked = look === 'readOnly' || look === 'disabled';
  const helperError = c.error;
  const open = () => {
    if (!locked) onSearch?.();
  };
  const file = actionType === 'file';
  const action = showActionButton ?? showSearchButton ?? true;
  // 필드가 hover여도 버튼은 기본 모양, readOnly · disabled이면 비활성 모양 (DS 명세 notes)
  const actionButton = (
    <span data-part="searchButton" style={{ display: 'flex', flexShrink: 0 }}>
      {file ? (
        <Button appearance="secondary" size={size} showLeadingIcon leadingIcon="line/upload" label={fileLabel} state={locked ? 'disabled' : undefined} onClick={open} />
      ) : actionType === 'round' ? (
        <Button type="round" appearance="base" size={size} label={actionLabel} state={locked ? 'disabled' : undefined} onClick={open} />
      ) : (
        <Button type="icon" appearance="base" size={size} icon="line/search" label="검색" state={locked ? 'disabled' : undefined} onClick={open} />
      )}
    </span>
  );

  return (
    <div className={className} style={{ display: 'inline-flex', flexDirection: 'column', boxSizing: 'border-box', width: width ?? FIGMA_WIDTH[actionType][size], gap: tok('lookup-field-label-space-gap'), ...style }}>
      {showLabel && label ? (
        <FieldLabel htmlFor={fid} emphasis="subtle" showRequired={importance === 'required'}>
          {label}
        </FieldLabel>
      ) : null}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: tok('lookup-field-space-gap') }}>
        {action && file ? actionButton : null}
        <div style={{ display: 'flex', flexDirection: 'column', gap: tok('lookup-field-helper-space-gap'), flex: '1 1 0', minWidth: MIN_INPUT }}>
          <div {...it.pointer} style={{ position: 'relative', display: 'flex' }}>
            <div
              data-part="inputBox"
              style={{
                flex: '1 1 0',
                minWidth: 0,
                height: tok(`lookup-field-${size}-size-height`),
                display: 'flex',
                alignItems: 'center',
                padding: `0 ${tok(`lookup-field-${size}-space-padding-x`)}`,
                borderRadius: tok('lookup-field-radius'),
                background: c.background,
                boxShadow: `inset 0 0 0 ${tok('lookup-field-border-width')} ${c.border}`,
                outline: c.ring,
                transition: motion('state', 'background-color'),
                ...TEXT[size],
                color: c.text,
              }}
            >
              <input
                ref={ref} {...input}
                id={fid}
                data-part="value"
                type="text"
                value={v}
                readOnly
                aria-readonly={locked || undefined}
                aria-haspopup="dialog"
                aria-invalid={helperError || undefined}
                aria-required={importance === 'required' || undefined}
                aria-describedby={showHelperText ? `${fid}-help` : undefined}
                disabled={look === 'disabled'}
                onClick={(e) => {
                  open();
                  onClick?.(e);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open();
                  }
                  onKeyDown?.(e);
                }}
                {...it.focus}
                style={{ ...bareInput, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: look === 'disabled' ? 'not-allowed' : locked ? 'default' : 'pointer' }}
              />
              {!v ? (
                <span aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', padding: `0 ${tok(`lookup-field-${size}-space-padding-x`)}`, color: c.placeholder, pointerEvents: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {placeholder}
                </span>
              ) : null}
            </div>
            {showFocus || it.focusVisible ? <FocusRing radius={tok(`lookup-field-${size}-focus-ring-radius`)} /> : null}
          </div>
          {showHelperText && helperText ? <HelperText id={`${fid}-help`} state={helperError ? 'error' : 'default'} message={helperText} style={{ width: 'auto', alignSelf: 'stretch' }} /> : null}
        </div>
        {action && !file ? actionButton : null}
        {file && showTrailingButton ? (
          <span data-part="trailingButton" style={{ display: 'flex', flexShrink: 0 }}>
            <Button appearance="primary" size={size} label={trailingLabel} state={look === 'disabled' ? 'disabled' : undefined} onClick={onTrailingClick} />
          </span>
        ) : null}
      </div>
    </div>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
LookupField.meta = { texts: { label: 'Label', helperText: 'HelperText', placeholder: 'Placeholder', actionLabel: 'Button', fileLabel: '파일 선택', trailingLabel: '유효성 검사', value: '' }, samples: { selected: { defaultValue: 'Selected' }, readOnly: { defaultValue: 'Selected' }, disabled: { defaultValue: 'Selected' } } };
