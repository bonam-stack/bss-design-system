// TextField: 한 줄 입력. 실제 <input>이라 값 입력 · 폼 · 키보드가 그대로 동작한다.
// Figma: BSS DS Library v2.0.1 ❖ TextField 4971:31873 (actionType 2 × importance 3 × state 6 × invalid 2 × size 3 = 216, showLabel · showHelperText · showFocus · showEdited · showErrorIcon)
// 2026-12-30 갱신: state focus → typing(토큰은 그대로 field-*-focus), showClear · showModifiedMark · showModifiedFill이 빠지고 showEdited(수정 표시, 왼쪽 위 빨간 삼각형)가 생겼다.
//   지우기 버튼(clearButton = Button type=iconPlain, size small 칸은 small · 나머지 medium)은 typing · entered에 늘 보인다.
//   actionType=square: 입력 상자 오른쪽(fieldRow 간격 space/8)에 Button square · secondary(actionButton, size는 필드를 따름). readOnly · disabled면 버튼도 disabled
// showErrorIcon: 오류일 때 default · hover 칸 오른쪽 info 아이콘
import { useId, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Icon, bool, font, motion, tok, useInteraction, ds, useMergedRef } from '../shared';
import { Button } from './Button';
import { FieldFrame, bareInput, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';

/** Figma state (모양 고정용) */
type Look = 'default' | 'hover' | 'typing' | 'entered' | 'readOnly' | 'disabled';
/** @deprecated 예전 state 이름. Figma에서 typing으로 바뀌었다 (같은 모양) */
type LegacyState = 'focus';

export interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'value' | 'defaultValue' | 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  size?: 'large' | 'medium' | 'small';
  /** none 기본 · attention 주의 · required 필수 (칸 배경색으로 표시) */
  importance?: Importance;
  /** 오류: 테두리 · 도움말이 빨갛게 */
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 둔다. typing = 입력 중(포커스). 예전 focus(@deprecated)는 typing으로 받는다 */
  state?: 'default' | 'hover' | 'typing' | 'entered' | 'readOnly' | 'disabled' | LegacyState;
  label?: string;
  showLabel?: boolean;
  /** 라벨 필수 별표 (기본 끔). Figma 2026-12-30부터 required 변형도 Label › showRequired를 끈다:
   *  필수는 칸 바탕과 입력 요소의 aria-required(importance=required이고 읽기 전용 · 비활성이 아닐 때 자동)로 알린다 */
  showRequired?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  /** @deprecated Figma에서 빠졌다(지우기 버튼은 typing · entered에 늘 있다). false이면 지우기 버튼을 숨긴다 */
  showClear?: boolean;
  showFocus?: boolean;
  /** 값을 고쳤지만 아직 저장하지 않았다는 표시: 왼쪽 위 모서리 빨간 삼각형 (Figma modifiedMark, 모든 상태 · 크기) */
  showEdited?: boolean;
  /** @deprecated showEdited의 예전 이름 */
  showModifiedMark?: boolean;
  /** 오류(invalid)일 때 default · hover 칸 오른쪽에 오류 아이콘 (기본 켬) */
  showErrorIcon?: boolean;
  /** none 버튼 없음 · square 입력 상자 오른쪽에 텍스트 버튼(Button square · secondary, 예: 중복확인 · 인증번호 전송) */
  actionType?: 'none' | 'square';
  /** square 버튼 글 (Figma actionButton › label) */
  actionLabel?: string;
  /** square 버튼을 누를 때 */
  onAction?: () => void;
  /** 필드 전체 폭 (기본은 Figma 변형 폭: none 200 · square large 286 · medium 281 · small 274).
   *  square이면 버튼과 간격을 뺀 나머지를 입력 상자가 채운다 (Figma: 컴포넌트 폭 고정 · textfieldGroup FILL) */
  width?: number | string;
}

/** Figma 변형의 기본 전체 폭. square = 입력 상자 200 + 간격 space/8 + 'Button' 버튼 */
const FIGMA_WIDTH = { none: { large: 200, medium: 200, small: 200 }, square: { large: 286, medium: 281, small: 274 } };

const SIZE = {
  large: { text: font('label', 16, 400) },
  medium: { text: font('label', 15, 400) },
  small: { text: font('label', 14, 400) },
};

export const TextField = ds<HTMLInputElement, TextFieldProps>(function TextField({ value, defaultValue = '', onChange, size = 'large', importance = 'none', invalid, state, label = 'Label', showLabel = false, showRequired, helperText = 'HelperText', showHelperText = false, showClear = true, showFocus = false, showEdited = false, showModifiedMark = false, showErrorIcon = true, actionType = 'none', actionLabel = 'Button', onAction, width, placeholder = 'Placeholder', disabled, readOnly, id, className, style, ...input }: TextFieldProps, ref) {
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
  // 예전 state focus = typing. 실제 포커스(fieldLook의 focus)도 typing 모양
  const fixed: FieldState | undefined = state === 'focus' ? 'typing' : state;
  const raw = fieldLook({ state: fixed, disabled: disabled || state === 'disabled', readOnly: readOnly || state === 'readOnly', focused: it.focused, hover: it.hover, hasValue: !!v });
  const look: Look = raw === 'focus' ? 'typing' : raw;
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);
  const s = SIZE[size];
  // 지우기: Figma는 typing · entered. 값이 있는 칸에 마우스를 올려도(hover) 그대로 둔다
  const clear = showClear && !!v && (look === 'typing' || look === 'entered' || look === 'hover');
  const errorIcon = showErrorIcon && bad && (look === 'default' || look === 'hover') && !clear;
  const edited = showEdited || showModifiedMark;
  // 액션 버튼: 필드가 hover · typing이어도 기본 모양, readOnly · disabled이면 비활성 (Figma 변형)
  const locked = look === 'readOnly' || look === 'disabled';
  const action =
    actionType === 'square' ? (
      <span data-part="actionButton" style={{ display: 'flex', flexShrink: 0 }}>
        <Button type="square" appearance="secondary" size={size} label={actionLabel} state={locked ? 'disabled' : undefined} onClick={onAction} />
      </span>
    ) : undefined;
  const w = width ?? FIGMA_WIDTH[actionType][size];

  return (
    <FieldFrame
      showRequired={showRequired ?? false}
      name="text-field"
      id={fid}
      // square: 전체 폭을 바깥 틀에 두고, 입력 상자 묶음은 버튼 · 간격을 뺀 나머지를 채운다
      width={action ? '100%' : w}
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
      style={action ? { width: w, ...style } : style}
      pointer={it.pointer}
      trailing={action}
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
          background: c.background,
          boxShadow: `inset 0 0 0 ${tok('text-field-border-width')} ${c.border}`,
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
            // 필수 바탕(별표 없음)을 보조기기에도: 읽기 전용 · 비활성은 필수 표시에서 뺀다 (정책 UX-TEXT-FIELD-30 · 필수 표기 · 배경)
            aria-required={input['aria-required'] ?? (importance === 'required' && !locked ? true : undefined)}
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
        {/* showEdited(Figma modifiedMark): 10 × 10, 왼쪽 위 모서리를 칸 모서리처럼 둥글린 삼각형 (Figma 색 red 500) */}
        {edited ? <span data-part="modifiedMark" aria-hidden="true" style={{ position: 'absolute', top: 0, left: 0, width: tok('size-10'), height: tok('size-10'), borderTopLeftRadius: tok('text-field-radius'), background: tok('color-red-500'), clipPath: 'polygon(0 0, 100% 0, 0 100%)', pointerEvents: 'none' }} /> : null}
      </div>
    </FieldFrame>
  );
});

TextField.meta = { texts: { label: 'Label', helperText: 'HelperText', placeholder: 'Placeholder', actionLabel: 'Button', value: '' }, samples: { typing: { defaultValue: 'Text' }, entered: { defaultValue: 'Text' }, readOnly: { defaultValue: 'Text' }, disabled: { defaultValue: 'Text' } } };
