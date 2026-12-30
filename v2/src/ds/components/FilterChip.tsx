// FilterChip: 목록을 걸러 보는 조건을 눌러서 선택 · 해제한다. 실제 <button aria-pressed>.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Chip › FilterChip (5768:1424) · type 2(basic · count) × size 3 × selection 2 × state 4 (count는 medium만, 32개), label · showFocus
//        2026-12-30: 켜기/끄기 showCount가 변형 type=count로 바뀜 (count = 라벨 뒤 숫자 Item/FilterChip/Count, 라벨–숫자 간격 space/4). 예전 showCount는 type="count"로 받는다
// 토큰: DS 컴포넌트 명세 chip (chip-filter-*). large 선택은 채움형(chip-filter-filled-selected-*), medium · small 선택은 기본형(chip-filter-selected-*)
import { useState } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { FocusRing, motion, textStyle, tok, tokState, useInteraction, ds } from '../shared';

export type FilterChipSelection = 'unselected' | 'selected';

export interface FilterChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** 선택 상태. 주면 제어 컴포넌트 (onSelectionChange로 새 값을 받는다) */
  selection?: FilterChipSelection;
  defaultSelection?: FilterChipSelection;
  onSelectionChange?: (selection: FilterChipSelection) => void;
  size?: 'large' | 'medium' | 'small';
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  label?: string;
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
  /** basic 라벨만 · count 라벨 뒤 숫자(Item/FilterChip/Count, Figma는 medium에만 있음) */
  type?: 'basic' | 'count';
  /** 라벨 뒤 숫자 (type="count") */
  count?: string;
  /** @deprecated 2026-12-30 Figma에서 변형 type으로 바뀜. type="count"로 쓴다 (true면 type="count"와 같다) */
  showCount?: boolean;
}

/** 숫자 글자색 (Item/FilterChip/Count tone=neutral): 선택 브랜드 · 안 선택 기본 글자, 끔은 흐리게 */
const countColor = (on: boolean, off: boolean) => (on ? (off ? tok('color-t-blue-400') : tok('color-t-blue-600')) : off ? tok('color-gray-400') : tok('color-gray-900'));

const TEXT = { large: textStyle('font-label-14-500'), medium: textStyle('font-label-14-500'), small: textStyle('font-label-12-500') };

export const FilterChip = ds<HTMLButtonElement, FilterChipProps>(function FilterChip({ selection, defaultSelection = 'unselected', onSelectionChange, size = 'large', state, label = 'Label', showFocus = false, type = 'basic', count = '00', showCount, disabled, onClick, style, className, ...rest }: FilterChipProps, ref) {
  const [inner, setInner] = useState<FilterChipSelection>(defaultSelection);
  // 숫자는 Figma처럼 medium에만 (예전 showCount도 같은 뜻)
  const counted = (type === 'count' || !!showCount) && size === 'medium';
  const value = selection ?? inner;
  const on = value === 'selected';
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const off = disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const filled = on && size === 'large';
  const pre = filled ? 'chip-filter-filled-selected' : on ? 'chip-filter-selected' : 'chip-filter';
  const bg = tokState(`${pre}-color-bg`, look);
  // 채움형은 테두리를 그리지 않는다 (높이 유지를 위해 테두리 색 = 채움색)
  const border = filled ? bg : tokState(`${pre}-color-border`, look);

  return (
    <button
      ref={ref} {...rest}
      type="button"
      data-part="root"
      aria-pressed={on}
      disabled={off}
      className={className}
      {...it.pointer}
      {...it.focus}
      onClick={(e) => {
        const next: FilterChipSelection = on ? 'unselected' : 'selected';
        if (selection === undefined) setInner(next);
        onSelectionChange?.(next);
        onClick?.(e);
      }}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: tok('space-4'),
        flexShrink: 0,
        boxSizing: 'border-box',
        margin: 0,
        border: 0,
        outline: 'none',
        height: tok(`chip-filter-${size}-size-height`),
        padding: `0 ${tok(`chip-filter-${size}-space-padding-x`)}`,
        borderRadius: tok('chip-filter-radius'),
        background: bg,
        // 채움형(large 선택)은 Figma에 테두리가 없다
        boxShadow: filled ? undefined : `inset 0 0 0 ${tok('chip-filter-border-width')} ${border}`,
        color: tokState(`${pre}-color-fg`, look),
        ...TEXT[size],
        whiteSpace: 'nowrap',
        cursor: off ? 'not-allowed' : 'pointer',
        WebkitTapHighlightColor: 'transparent',
        transition: motion('state', 'background-color', 'color', 'box-shadow'),
        ...style,
      }}
    >
      <span data-part="label">{label}</span>
      {counted ? (
        <span data-part="Item/FilterChip/Count" style={{ color: countColor(on, off), transition: motion('state', 'color') }}>
          {count}
        </span>
      ) : null}
      {showFocus || it.focusVisible ? <FocusRing radius={tok('chip-filter-focus-ring-radius')} /> : null}
    </button>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
FilterChip.meta = { texts: { label: 'Label', count: '00' } };
