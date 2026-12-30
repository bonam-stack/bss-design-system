// NumberField: 숫자 입력. 가운데 숫자 칸에 직접 입력하거나 −/+ 버튼(또는 ↑/↓ 키)으로 step만큼 줄이고 늘린다. 실제 <input inputMode="numeric">.
// Figma: BSS DS Library ❖ Number Field › NumberField (7896:1164, 예전 이름 Stepper) · importance 3 × state 5 × invalid 2 × size 3, showLabel · showHelperText · showFocus
// 2026-12 갱신: 컴포넌트 이름 Stepper → NumberField, state focus → typing (토큰 이름은 그대로 stepper-* · field-*-focus)
// 토큰: DS 컴포넌트 명세 stepper (칸 stepper-*, 색 field-*, −/+ 버튼은 Button type=iconPlain), 숫자는 font-label-[크기]-400 + tabular-nums
import { useId, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { bool, motion, textStyle, tok, useInteraction, ds } from '../shared';
import { Button } from './Button';
import { FieldFrame, bareInput, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';

/** Figma state. focus는 예전 이름(@deprecated, typing과 같은 모양) */
export type NumberFieldState = 'default' | 'hover' | 'typing' | 'readOnly' | 'disabled' | 'focus';

export interface NumberFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'value' | 'defaultValue' | 'onChange' | 'min' | 'max' | 'step'> {
  value?: number;
  defaultValue?: number;
  onChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: 'large' | 'medium' | 'small';
  importance?: Importance;
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 둔다. 'focus'는 @deprecated — 'typing'을 쓴다 */
  state?: NumberFieldState;
  label?: string;
  showLabel?: boolean;
  /** 라벨 필수 별표 (기본 끔). Figma 2026-12-30부터 required 변형도 Label › showRequired를 끈다:
   *  필수는 칸 바탕과 입력 요소의 aria-required(importance=required이고 읽기 전용 · 비활성이 아닐 때 자동)로 알린다 */
  showRequired?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  showFocus?: boolean;
  /** 칸 폭. 비워 두면 숫자 길이에 맞춘다 (Figma 98 · large, 값 1) */
  width?: number | string;
  /** 숫자 뒤 단위 글자 (예: %. Figma 예시 값 100%) */
  suffix?: string;
}

const TEXT = { large: textStyle('font-label-16-400'), medium: textStyle('font-label-15-400'), small: textStyle('font-label-14-400') };

/** −/+ 버튼: Figma decrement · increment 칸(좌우 여백) 안의 Button type=iconPlain. 칸 전체를 누를 수 있게 여백을 버튼에 준다 */
function StepButton({ icon, label, size, off, onClick }: { icon: string; label: string; size: 'large' | 'medium' | 'small'; off: boolean; onClick: () => void }) {
  return (
    <Button
      data-part="stepButton"
      type="iconPlain"
      size={size === 'small' ? 'small' : 'medium'}
      icon={icon}
      label={label}
      tabIndex={-1}
      disabled={off}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      style={{ alignSelf: 'stretch', boxSizing: 'content-box', height: 'auto', padding: `0 ${tok(`stepper-${size}-step-button-space-padding-x`)}` }}
    />
  );
}

export const NumberField = ds<HTMLInputElement, NumberFieldProps>(function NumberField({ value, defaultValue = 1, onChange, min = -Infinity, max = Infinity, step = 1, size = 'large', importance = 'none', invalid, state, label = 'Label', showLabel = false, showRequired, helperText = 'HelperText', showHelperText = false, showFocus = false, width, suffix = '', disabled, readOnly, id, className, style, onKeyDown, onBlur, ...input }: NumberFieldProps, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const [inner, setInner] = useState(defaultValue);
  const n = value ?? inner;
  const [draft, setDraft] = useState<string | null>(null);
  const text = draft ?? `${n}${suffix}`;
  const clamp = (x: number) => Math.min(max, Math.max(min, x));
  const set = (x: number) => {
    const next = clamp(x);
    if (value === undefined) setInner(next);
    if (next !== n) onChange?.(next);
  };
  const it = useInteraction({ onFocus: input.onFocus }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const off = disabled || state === 'disabled';
  const ro = readOnly || state === 'readOnly';
  // 예전 이름 focus는 typing으로 (Figma 2026-12 이름 바꿈)
  const fixed: FieldState | undefined = state === 'focus' ? 'typing' : state;
  const look = fieldLook({ state: fixed, disabled: off, readOnly: ro, focused: it.focused, hover: it.hover, hasValue: true });
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);
  const locked = off || ro;
  /** 증감 기준: 입력 칸의 확정 전 글자가 올바른 수면 그 값, 아니면 지금 값. −/+ · 방향키 증감과 −/+ 단추 막힘이 같은 기준을 쓴다 (값이 min인데 5를 쳐 두면 −로 4가 된다) */
  const base = draft !== null && draft.trim() !== '' && Number.isFinite(Number(draft)) ? Number(draft) : n;
  /** −/+ · 방향키: base에서 step만큼. 입력 중이던 글자도 새 값으로 바꾼다 — 그대로 두면 흐려질 때 옛 글자로 다시 확정되어 증감이 되돌아간다 */
  const bump = (dir: 1 | -1) => {
    const next = clamp(base + dir * step);
    set(next);
    if (draft !== null) setDraft(String(next));
  };
  const commit = () => {
    if (draft === null) return;
    const x = Number(draft);
    if (draft.trim() !== '' && Number.isFinite(x)) set(x);
    setDraft(null);
  };

  return (
    <FieldFrame
      showRequired={showRequired ?? false}
      name="stepper"
      id={fid}
      width={width ?? 'auto'}
      label={label}
      showLabel={showLabel}
      importance={importance}
      helperText={helperText}
      showHelperText={showHelperText}
      invalid={bad}
      look={look}
      ringRadius={tok(`stepper-${size}-focus-ring-radius`)}
      showRing={showFocus || it.focusVisible}
      className={className}
      style={{ minWidth: 0, ...style }}
      pointer={it.pointer}
    >
      <div
        data-part="controlGroup"
        style={{
          flex: width === undefined ? '0 0 auto' : '1 1 0',
          minWidth: 0,
          height: tok(`stepper-${size}-size-height`),
          display: 'flex',
          alignItems: 'center',
          borderRadius: tok('stepper-radius'),
          background: c.background,
          boxShadow: `inset 0 0 0 ${tok('stepper-border-width')} ${c.border}`,
          outline: c.ring,
          transition: motion('state', 'background-color'),
          ...TEXT[size],
          fontVariantNumeric: 'tabular-nums',
          color: c.text,
        }}
      >
        <StepButton icon="line/minus" label="줄이기" size={size} off={locked || base <= min} onClick={() => bump(-1)} />
        <span style={{ flex: width === undefined ? '0 0 auto' : '1 1 0', minWidth: 0, display: 'flex', justifyContent: 'center', padding: `0 ${tok(`stepper-${size}-input-space-padding-x`)}` }}>
          <input
            ref={ref} {...input}
            id={fid}
            type="text"
            inputMode="numeric"
            role="spinbutton"
            data-part="value"
            aria-valuenow={n}
            aria-valuetext={suffix ? `${n}${suffix}` : undefined}
            aria-valuemin={Number.isFinite(min) ? min : undefined}
            aria-valuemax={Number.isFinite(max) ? max : undefined}
            aria-invalid={c.error || undefined}
            aria-required={input['aria-required'] ?? (importance === 'required' && !locked ? true : undefined)}
            aria-describedby={showHelperText ? `${fid}-help` : undefined}
            value={text}
            disabled={off}
            readOnly={ro}
            onChange={(e) => setDraft(e.target.value.replace(/[^0-9.-]/g, ''))}
            onFocus={(e) => {
              // 단위 글자는 고칠 때 빼고 숫자만
              if (suffix) setDraft(String(n));
              it.focus.onFocus(e);
            }}
            onKeyDown={(e) => {
              if (!locked && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
                e.preventDefault();
                bump(e.key === 'ArrowUp' ? 1 : -1);
              } else if (e.key === 'Enter') commit();
              onKeyDown?.(e);
            }}
            onBlur={(e) => {
              commit();
              it.focus.onBlur(e);
              onBlur?.(e);
            }}
            style={{ ...bareInput, width: width === undefined ? `${Math.max(1, text.length) + (suffix ? 0.5 : 0)}ch` : '100%', textAlign: 'center', cursor: off ? 'not-allowed' : undefined }}
          />
        </span>
        <StepButton icon="line/plus" label="늘리기" size={size} off={locked || base >= max} onClick={() => bump(1)} />
      </div>
    </FieldFrame>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
NumberField.meta = { texts: { label: 'Label', helperText: 'HelperText' } };
