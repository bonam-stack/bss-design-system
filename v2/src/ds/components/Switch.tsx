// Switch: 단일 설정을 켜고 끄는 스위치. 실제 <input type="checkbox" role="switch">를 화면에서 숨기고 트랙 · 손잡이를 그린다.
// Figma: BSS DS Library v2.0.1 ❖ Switch (selection unchecked · checked × size large · medium · small × state default · hover · pressed · disabled, showFocus)
// 라벨은 컴포넌트에 들어 있지 않다: 옆에 글을 두거나 aria-label을 준다.
import { useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { FocusRing, motion, tok, tokState, useInteraction, visuallyHidden, ds } from '../shared';

export type SwitchSelection = 'unchecked' | 'checked';

export interface SwitchProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'checked' | 'defaultChecked'> {
  /** 켬 · 끔. 주면 제어 컴포넌트 (onSelectionChange로 새 값을 받는다) */
  selection?: SwitchSelection;
  defaultSelection?: SwitchSelection;
  onSelectionChange?: (selection: SwitchSelection) => void;
  size?: 'large' | 'medium' | 'small';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 두면 포인터가 hover · pressed를 그린다 */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
}

export const Switch = ds<HTMLInputElement, SwitchProps>(function Switch({ selection, defaultSelection = 'unchecked', onSelectionChange, size = 'large', state, showFocus = false, disabled, onChange, style, className, ...input }: SwitchProps, ref) {
  const [inner, setInner] = useState<SwitchSelection>(defaultSelection);
  const value = selection ?? inner;
  const on = value === 'checked';
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const off = disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';

  return (
    <label
      data-part="switch"
      className={className}
      {...it.pointer}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        width: tok(`switch-${size}-size-width`),
        height: tok(`switch-${size}-size-height`),
        padding: `${tok('switch-space-padding-y')} ${tok('switch-space-padding-x')}`,
        borderRadius: tok('switch-radius'),
        background: tokState(on ? 'switch-checked-color-bg' : 'switch-color-bg', look),
        transition: motion('state', 'background-color'),
        cursor: off ? 'not-allowed' : 'pointer',
        userSelect: 'none',
        ...style,
      }}
    >
      <input
        aria-label="설정"
        ref={ref} {...input}
        type="checkbox"
        role="switch"
        checked={on}
        aria-checked={on}
        disabled={off}
        onChange={(e) => {
          const next: SwitchSelection = on ? 'unchecked' : 'checked';
          if (selection === undefined) setInner(next);
          onSelectionChange?.(next);
          onChange?.(e);
        }}
        {...it.focus}
        style={visuallyHidden}
      />
      <span
        data-part="thumb"
        aria-hidden="true"
        style={{
          flexShrink: 0,
          width: tok(`switch-${size}-thumb-size`),
          height: tok(`switch-${size}-thumb-size`),
          borderRadius: tok('switch-thumb-radius'),
          background: tok('switch-thumb-color-bg-default'),
          boxShadow: tok('switch-thumb-shadow'),
          // 켜면 손잡이가 오른쪽 끝으로 (트랙 너비 - 양쪽 여백 - 손잡이)
          transform: on ? `translateX(calc(${tok(`switch-${size}-size-width`)} - 2 * ${tok('switch-space-padding-x')} - ${tok(`switch-${size}-thumb-size`)}))` : undefined,
          transition: motion('move', 'transform'),
        }}
      />
      {showFocus || it.focusVisible ? <FocusRing radius={tok(`switch-${size}-focus-ring-radius`)} /> : null}
    </label>
  );
});

Switch.meta = { texts: {} };
