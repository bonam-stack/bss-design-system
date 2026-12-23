// TextArea: 여러 줄 입력. 실제 <textarea>. 도움말 오른쪽에 글자 수가 나온다 (Figma: 도움말의 Count 켬). maxLength를 주면 최대 글자 수도.
// Figma: BSS DS Library v2.0 ❖ TextArea (importance 3 × state 6 × invalid 2, showLabel · showHelperText · showResizeHandle · showFocus)
// 크기 조절 손잡이는 Figma resizeHandle = Button type=iconPlain medium (읽기 전용 · 비활성은 state=disabled)
import { useId, useState } from 'react';
import type { TextareaHTMLAttributes } from 'react';
import { bool, font, motion, tok, useInteraction, ds } from '../shared';
import { Button } from './Button';
import { Scrollbar, scrollbarOverlay } from './Scrollbar';
import { FieldFrame, bareInput, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';

export interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'defaultValue' | 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  importance?: Importance;
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: FieldState;
  label?: string;
  showLabel?: boolean;
  /** 라벨 필수 별표. 비우면 importance=required일 때 붙인다 (Figma: required 변형은 Label › showRequired 켬) */
  showRequired?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  /** 오른쪽 아래 크기 조절 손잡이 표시 (Figma 모양) */
  showResizeHandle?: boolean;
  /** 입력 영역 오른쪽 스크롤바 (Scrollbar vertical · medium) */
  showScrollbar?: boolean;
  showFocus?: boolean;
  /** 칸 폭 · 전체 높이 (Figma 240 × 120: 라벨 · 도움말을 포함한 높이, 최소 120. 입력 상자가 남는 높이를 채운다. 사용처에서 예상 분량에 맞춰 늘린다) */
  width?: number | string;
  height?: number | string;
}

// 전체 높이 기본 · 최소 120 (DS 명세 · 크기 토큰 40 × 3)
const MIN_H = `calc(${tok('size-40')} * 3)`;

export const TextArea = ds<HTMLTextAreaElement, TextAreaProps>(function TextArea({ value, defaultValue = '', onChange, importance = 'none', invalid, state, label = 'Label', showLabel = false, showRequired, helperText = 'HelperText', showHelperText = false, showResizeHandle = true, showScrollbar = false, showFocus = false, width = `calc(${tok('size-40')} * 6)`, height, placeholder = 'Placeholder', maxLength, disabled, readOnly, id, className, style, ...input }: TextAreaProps, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const look = fieldLook({ state, disabled: disabled || state === 'disabled', readOnly: readOnly || state === 'readOnly', focused: it.focused, hover: it.hover, hasValue: !!v });
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);

  return (
    <FieldFrame
      showRequired={showRequired}
      name="text-area"
      id={fid}
      width={width}
      label={label}
      showLabel={showLabel}
      importance={importance}
      helperText={helperText}
      showHelperText={showHelperText}
      invalid={bad}
      look={look}
      count={{ count: v.length, max: maxLength }}
      height={height ?? MIN_H}
      minHeight={MIN_H}
      ringRadius={tok('text-area-focus-ring-radius')}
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
          display: 'flex',
          minHeight: 0,
          boxSizing: 'border-box',
          padding: `${tok('text-area-space-padding-y')} ${tok('text-area-space-padding-x')}`,
          borderRadius: tok('text-area-radius'),
          background: c.background,
          boxShadow: `inset 0 0 0 ${tok('text-area-border-width')} ${c.border}`,
          outline: c.ring,
          transition: motion('state', 'background-color'),
          ...font('body', 14, 400),
          color: c.text,
        }}
      >
        <span style={{ position: 'relative', flex: '1 1 0', minWidth: 0, display: 'flex' }}>
          <textarea
            ref={ref} {...input}
            id={fid}
            value={v}
            maxLength={maxLength}
            disabled={disabled || state === 'disabled'}
            readOnly={readOnly || state === 'readOnly'}
            aria-invalid={bad || undefined}
            aria-describedby={showHelperText ? `${fid}-help` : undefined}
            onChange={(e) => {
              if (value === undefined) setInner(e.target.value);
              onChange?.(e.target.value);
            }}
            {...it.focus}
            data-part="inputText"
            style={{ ...bareInput, height: '100%', resize: 'none', overflowWrap: 'anywhere', cursor: look === 'disabled' ? 'not-allowed' : undefined }}
          />
          {!v ? (
            <span aria-hidden="true" data-part="placeholder" style={{ position: 'absolute', inset: 0, color: c.placeholder, pointerEvents: 'none', overflow: 'hidden' }}>
              {placeholder}
            </span>
          ) : null}
        </span>
        {/* Figma: 입력 상자 안쪽 2만큼 띄워 오른쪽에 세운다 (Scrollbar 230,2 · 높이 116) */}
        {showScrollbar ? <Scrollbar direction="vertical" size="medium" length="auto" style={{ ...scrollbarOverlay, top: tok('space-2'), right: tok('space-2'), bottom: tok('space-2') }} /> : null}
        {showResizeHandle ? (
          <Button
            data-part="resizeHandle"
            type="iconPlain"
            size="medium"
            icon="line/drag-handle"
            label="크기 조절"
            state={look === 'disabled' || look === 'readOnly' ? 'disabled' : 'default'}
            tabIndex={-1}
            aria-hidden="true"
            style={{ position: 'absolute', right: tok('space-8'), bottom: tok('space-8'), pointerEvents: 'none' }}
          />
        ) : null}
      </div>
    </FieldFrame>
  );
});

TextArea.meta = { texts: { label: 'Label', helperText: 'HelperText', placeholder: 'Placeholder', value: '' }, samples: { focus: { defaultValue: 'Text' }, entered: { defaultValue: 'Text' }, readOnly: { defaultValue: 'Text' }, disabled: { defaultValue: 'Text' } } };
