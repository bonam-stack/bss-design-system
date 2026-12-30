// RadioChip: 여러 항목 중 하나만 고르는 스퀘어형 칩 (라디오 방식). 실제 <input type="radio">를 칩(라벨) 안에 숨겨 둔다.
// Figma: BSS DS Library ❖ Radio › RadioChip (19470:6921) · selection 2(unchecked · checked) × state 4(default · hover · pressed · disabled), label · showFocus
// 값: Figma 설명대로 FilterChip small과 같은 값에 모서리만 스퀘어다 — 높이 28 · 좌우 안쪽 10 · 테두리 1 · 글자 label/12/500, 모서리 4.
//   Figma 레이어는 칩의 색 · 치수를 변수에 연결하지 않고 값으로 적었는데(모서리 4 포함) 값이 FilterChip small 토큰과 모두 같아 그 토큰(chip-filter-*)을 쓰고,
//   모서리는 같은 값의 radius-xsmall(4)을 쓴다. FocusRing은 Figma처럼 radius/6에 연결돼 있다(칩 밖 2).
//   unchecked: 투명 바탕 · 회색 테두리(chip-filter-*), checked: 연한 강조 바탕 · 강조 테두리 · 강조 글자(chip-filter-selected-*). hover · pressed는 바탕만 한 단계씩 진해진다.
// 동작: 칩 전체가 라벨이라 누르면 고른다. RadioChipGroup(또는 RadioGroup) 안에서는 같은 name · 그룹 값을 나눠 써서 Tab은 그룹에 한 번, 방향키로 고른다(RadioGroup과 같은 키보드).
//   여러 개를 고르는 필터에는 FilterChip(알약형)을 쓴다.
import { useContext, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { FocusRing, motion, textStyle, tok, tokState, useInteraction, visuallyHidden, ds } from '../shared';
import { RadioGroupContext } from './Radio';

export type RadioChipSelection = 'unchecked' | 'checked';

export interface RadioChipProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'checked' | 'defaultChecked'> {
  /** 선택 상태. RadioChipGroup 안에서는 그룹 값이 정한다. 주면 제어 컴포넌트 (onSelectionChange로 새 값을 받는다) */
  selection?: 'unchecked' | 'checked';
  defaultSelection?: RadioChipSelection;
  onSelectionChange?: (selection: RadioChipSelection) => void;
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 두면 포인터가 hover · pressed를 그린다 */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  label?: string;
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
}

export const RadioChip = ds<HTMLInputElement, RadioChipProps>(function RadioChip({ selection, defaultSelection = 'unchecked', onSelectionChange, state, label = 'Label', showFocus = false, disabled, value, name, onChange, className, style, onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onFocus, onBlur, ...input }: RadioChipProps, ref) {
  const group = useContext(RadioGroupContext);
  const [inner, setInner] = useState<RadioChipSelection>(defaultSelection);
  // 사용자가 넘긴 포인터 · 포커스 핸들러도 함께 부른다 (포인터는 칩에, 포커스는 숨은 입력에)
  const it = useInteraction({ onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onFocus, onBlur });
  const inGroup = !!group && value !== undefined && group.value !== undefined;
  const on = inGroup ? group!.value === String(value) : (selection ?? inner) === 'checked';
  const off = !!disabled || !!group?.disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const pre = on ? 'chip-filter-selected' : 'chip-filter';

  return (
    <label
      data-part="root"
      className={className}
      data-selection={on ? 'checked' : 'unchecked'}
      {...it.pointer}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        height: tok('chip-filter-small-size-height'),
        padding: `0 ${tok('chip-filter-small-space-padding-x')}`,
        borderRadius: tok('radius-xsmall'),
        background: tokState(`${pre}-color-bg`, look),
        // 테두리는 안쪽 선 (Figma strokeAlign INSIDE)
        boxShadow: `inset 0 0 0 ${tok('chip-filter-border-width')} ${tokState(`${pre}-color-border`, look)}`,
        color: tokState(`${pre}-color-fg`, look),
        ...textStyle('label-12-500'),
        whiteSpace: 'nowrap',
        cursor: off ? 'not-allowed' : 'pointer',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        verticalAlign: 'middle',
        transition: motion('state', 'background-color', 'color', 'box-shadow'),
        ...style,
      }}
    >
      <input
        ref={ref}
        {...input}
        type="radio"
        name={name ?? group?.name}
        value={value}
        checked={on}
        disabled={off}
        onChange={(e) => {
          if (group?.select && value !== undefined) group.select(String(value));
          if (selection === undefined) setInner('checked');
          onSelectionChange?.('checked');
          onChange?.(e);
        }}
        {...it.focus}
        style={visuallyHidden}
      />
      <span data-part="label">{label}</span>
      {showFocus || it.focusVisible ? <FocusRing radius={tok('radius-6')} /> : null}
    </label>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
RadioChip.meta = { texts: { label: 'Label' } };
