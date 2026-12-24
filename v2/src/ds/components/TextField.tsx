// TextField: 한 줄 입력. 실제 <input>이라 값 입력 · 폼 · 키보드가 그대로 동작한다.
// Figma: BSS DS Library v2.0.1 ❖ TextField (importance 3 × state 6 × invalid 2 × size 3, showLabel · showHelperText · showClear · showFocus · showModifiedMark · showModifiedFill · showErrorIcon)
// 수정 표시(2026-12 갱신): showModifiedMark 왼쪽 위 빨간 모서리 표시 · showModifiedFill 주황 바탕 · 테두리. showErrorIcon: 오류일 때 default · hover 칸 오른쪽 info 아이콘
// 지우기 버튼은 Figma clearButton = Button type=iconPlain (size small 칸은 small, 나머지 medium)
import { useId, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Icon, bool, font, motion, tok, useInteraction, ds, useMergedRef } from '../shared';
import { Button } from './Button';
import { FieldFrame, bareInput, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'defaultValue' | 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  size?: 'large' | 'medium' | 'small';
  /** none 기본 · attention 주의 · required 필수 (칸 배경색으로 표시) */
  importance?: Importance;
  /** 오류: 테두리 · 도움말이 빨갛게 */
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 둔다 */
  state?: FieldState;
  label?: string;
  showLabel?: boolean;
  /** 라벨 필수 별표. 비우면 importance=required일 때 붙인다 (Figma: required 변형은 Label › showRequired 켬) */
  showRequired?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  /** 값이 있을 때 지우기 버튼 */
  showClear?: boolean;
  showFocus?: boolean;
  /** 값을 고쳤다는 표시: 왼쪽 위 모서리 빨간 삼각 (Figma modifiedMark) */
  showModifiedMark?: boolean;
  /** 값을 고쳤다는 표시: 칸을 주황 바탕 · 테두리로 (Figma modifiedFill) */
  showModifiedFill?: boolean;
  /** 오류(invalid)일 때 default · hover 칸 오른쪽에 오류 아이콘 (기본 켬) */
  showErrorIcon?: boolean;
  /** 칸 폭 (기본 Figma 200) */
  width?: number | string;
}

const SIZE = {
  large: { text: font('label', 16, 400) },
  medium: { text: font('label', 15, 400) },
  small: { text: font('label', 14, 400) },
};

export const TextField = ds<HTMLInputElement, TextFieldProps>(function TextField({ value, defaultValue = '', onChange, size = 'large', importance = 'none', invalid, state, label = 'Label', showLabel = false, showRequired, helperText = 'HelperText', showHelperText = false, showClear = true, showFocus = false, showModifiedMark = false, showModifiedFill = false, showErrorIcon = true, width = 200, placeholder = 'Placeholder', disabled, readOnly, id, className, style, ...input }: TextFieldProps, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const set = (x: string) => {
    if (value === undefined) setInner(x);
    onChange?.(x);
  };
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  // 지우기 단추를 키보드로 누르면 단추가 사라지므로 입력 칸으로 포커스를 돌려줄 때 쓴다 (바깥 ref와 같은 input)
  const box = useRef<HTMLInputElement>(null);
  const refs = useMergedRef(box, ref);
  const look = fieldLook({ state, disabled: disabled || state === 'disabled', readOnly: readOnly || state === 'readOnly', focused: it.focused, hover: it.hover, hasValue: !!v });
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);
  const s = SIZE[size];
  const clear = showClear && !!v && (look === 'focus' || look === 'entered' || look === 'hover');
  const errorIcon = showErrorIcon && bad && (look === 'default' || look === 'hover') && !clear;

  return (
    <FieldFrame
      showRequired={showRequired}
      name="text-field"
      id={fid}
      width={width}
      label={label}
      showLabel={showLabel}
      importance={importance}
      helperText={helperText}
      showHelperText={showHelperText}
      invalid={bad}
      look={look}
      ringRadius={tok(`text-field-${size}-focus-ring-radius`)}
      showRing={showFocus || it.focusVisible}
      className={className}
      style={style}
      pointer={it.pointer}
    >
      <div
        data-part="inputBox"
        style={{
          position: 'relative',
          flex: '1 1 0',
          minWidth: 0,
          height: tok(`text-field-${size}-size-height`),
          display: 'flex',
          alignItems: 'center',
          gap: tok('text-field-space-gap'),
          padding: `0 ${tok(`text-field-${size}-space-padding-end`)} 0 ${tok(`text-field-${size}-space-padding-start`)}`,
          borderRadius: tok('text-field-radius'),
          // modifiedFill: Figma는 칸 위에 덮는 주황 사각형(orange 50 바탕 · orange 300 테두리)
          background: showModifiedFill ? tok('color-orange-50') : c.background,
          boxShadow: `inset 0 0 0 ${tok('text-field-border-width')} ${showModifiedFill ? tok('color-orange-300') : c.border}`,
          outline: c.ring,
          transition: motion('state', 'background-color'),
          ...s.text,
          color: c.text,
        }}
      >
        <span style={{ position: 'relative', flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'center' }}>
          <input
            ref={refs} {...input}
            id={fid}
            value={v}
            disabled={disabled || state === 'disabled'}
            readOnly={readOnly || state === 'readOnly'}
            aria-invalid={bad || undefined}
            aria-describedby={showHelperText ? `${fid}-help` : undefined}
            onChange={(e) => set(e.target.value)}
            {...it.focus}
            data-part="inputText"
            style={{ ...bareInput, cursor: look === 'disabled' ? 'not-allowed' : undefined }}
          />
          {!v ? (
            <span aria-hidden="true" data-part="placeholder" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', color: c.placeholder, pointerEvents: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {placeholder}
            </span>
          ) : null}
        </span>
        {errorIcon ? <Icon data-part="errorIcon" name="line/info" size={size === 'large' ? tok('size-icon-large') : tok('size-icon-medium')} color={tok('color-fg-danger-strong')} /> : null}
        {clear ? <Button data-part="clearButton" type="iconPlain" size={size === 'small' ? 'small' : 'medium'} icon="filled/close-circle" label="지우기" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { const kb = e.currentTarget === document.activeElement; set(''); if (kb) box.current?.focus(); }} /> : null}
        {/* modifiedMark: 10 × 10, 왼쪽 위 모서리를 칸 모서리처럼 둥글린 삼각형 (Figma 색 red 500) */}
        {showModifiedMark ? <span data-part="modifiedMark" aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: tok('size-10'), height: tok('size-10'), borderTopLeftRadius: tok('text-field-radius'), background: tok('color-red-500'), clipPath: 'polygon(0 0, 100% 0, 0 100%)', pointerEvents: 'none' }} /> : null}
      </div>
    </FieldFrame>
  );
});

TextField.meta = { texts: { label: 'Label', helperText: 'HelperText', placeholder: 'Placeholder', value: '' }, samples: { focus: { defaultValue: 'Text' }, entered: { defaultValue: 'Text' }, readOnly: { defaultValue: 'Text' }, disabled: { defaultValue: 'Text' } } };
