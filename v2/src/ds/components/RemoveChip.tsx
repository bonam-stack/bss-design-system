// RemoveChip: 고른 값 · 적용한 조건을 보여 주고 × 버튼으로 지운다(멀티 셀렉트 입력 · 적용된 필터). 지우기는 실제 <button>(Button iconPlain small),
// 마우스로는 칩 어디를 눌러도 같은 지우기다(× 버튼이 칩과 같은 state를 따라가는 Figma 모양 그대로, 누를 자리를 칩 전체로 넓힘). 키보드는 × 버튼으로 간다.
// Figma: BSS DS Library ❖ Chip › RemoveChip (18884:18057) · state 4(default · hover · pressed · disabled), label · showFocus(× 버튼 둘레 포커스 링)
//        2026-12-30 새 세트로 바뀜: 예전 5768:1693의 appearance(filled · outlined) · selection · showLeadingIcon · showCount는 없어졌다 (넘겨도 무시, @deprecated)
// 토큰: chip/select/* (바탕 · 글자 · 여백 · 간격 · 모서리), hover · pressed 바탕은 color/gray/100 · 200, 글자 label/14/400, ×는 Button iconPlain small(button/iconOnly/*)
import type { HTMLAttributes, MouseEvent } from 'react';
import { motion, textStyle, tok, tokState, useInteraction, ds } from '../shared';
import { Button } from './Button';

type Look = 'default' | 'hover' | 'pressed' | 'disabled';

export interface RemoveChipProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  label?: string;
  /** × 버튼 둘레 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
  /** 모양을 이 상태로 고정 (문서 예시용). × 버튼도 같은 상태를 따라간다 */
  state?: Look;
  disabled?: boolean;
  /** × 버튼(마우스로는 칩 어디든)을 눌렀을 때. 칩은 스스로 사라지지 않으므로 쓰는 화면이 값을 지우고 칩을 뺀다 */
  onRemove?: () => void;
  /** × 버튼의 보조기기용 이름 (비우면 '<label> 지우기') */
  removeLabel?: string;
  /** @deprecated 2026-12-30 Figma에서 없어짐 (모양이 한 가지). 넘겨도 무시한다 */
  appearance?: 'filled' | 'outlined';
  /** @deprecated 2026-12-30 Figma에서 없어짐 (선택 · 해제하는 칩은 FilterChip). 넘겨도 무시한다 */
  selection?: 'unselected' | 'selected';
  /** @deprecated selection과 함께 없어짐. 넘겨도 무시한다 */
  defaultSelection?: 'unselected' | 'selected';
  /** @deprecated selection과 함께 없어짐. 부르지 않는다 */
  onSelectionChange?: (selection: 'unselected' | 'selected') => void;
  /** @deprecated 2026-12-30 Figma에서 없어짐 (앞 아이콘 없음). 넘겨도 무시한다 */
  showLeadingIcon?: boolean;
  /** @deprecated showLeadingIcon과 함께 없어짐. 넘겨도 무시한다 */
  leadingIcon?: string;
  /** @deprecated 2026-12-30 Figma에서 없어짐 (개수 없음). 넘겨도 무시한다 */
  showCount?: boolean;
  /** @deprecated showCount와 함께 없어짐. 넘겨도 무시한다 */
  count?: string;
}

/** 칩 바탕: default · disabled는 chip/select 토큰, hover · pressed는 Figma가 연결한 회색 단계 (chip/select에 hover · pressed 토큰이 없음) */
const BG: Record<Look, string> = {
  default: 'chip-select-color-bg-default',
  hover: 'color-gray-100',
  pressed: 'color-gray-200',
  disabled: 'chip-select-color-bg-disabled',
};

export const RemoveChip = ds<HTMLSpanElement, RemoveChipProps>(function RemoveChip(
  {
    label = 'Label',
    showFocus = false,
    state,
    disabled,
    onRemove,
    removeLabel,
    appearance: _appearance,
    selection: _selection,
    defaultSelection: _defaultSelection,
    onSelectionChange: _onSelectionChange,
    showLeadingIcon: _showLeadingIcon,
    leadingIcon: _leadingIcon,
    showCount: _showCount,
    count: _count,
    onClick,
    className,
    style,
    ...rest
  }: RemoveChipProps,
  ref,
) {
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const off = disabled || state === 'disabled';
  const look: Look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';

  return (
    <span
      ref={ref}
      {...rest}
      data-part="root"
      aria-disabled={off || undefined}
      className={className}
      {...it.pointer}
      onClick={(e: MouseEvent<HTMLSpanElement>) => {
        onClick?.(e);
        // × 버튼을 직접 누른 것은 버튼이 부른다. 칩의 다른 곳을 누르면 같은 지우기
        if (off || e.defaultPrevented || (e.target as Element).closest?.('button')) return;
        onRemove?.();
      }}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
        maxWidth: '100%',
        gap: tok('chip-select-space-gap'),
        padding: `${tok('chip-select-space-padding-y')} ${tok('chip-select-space-padding-x')}`,
        borderRadius: tok('chip-select-radius'),
        background: tok(BG[look]),
        color: tokState('chip-select-color-fg', look),
        ...textStyle('font-label-14-400'),
        whiteSpace: 'nowrap',
        cursor: off ? 'not-allowed' : 'pointer',
        WebkitTapHighlightColor: 'transparent',
        transition: motion('state', 'background-color', 'color'),
        ...style,
      }}
    >
      {/* Figma 라벨은 한 줄(넘치면 말줄임) */}
      <span data-part="label" style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {label}
      </span>
      <Button
        data-part="removeButton"
        type="iconPlain"
        size="small"
        icon="line/close"
        label={removeLabel ?? `${label} 지우기`}
        disabled={off}
        // 칩 hover · pressed를 × 버튼도 따라간다 (칩이 default면 버튼 스스로의 hover · pressed)
        state={look === 'default' ? undefined : look}
        showFocus={showFocus}
        onClick={() => onRemove?.()}
      />
    </span>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
RemoveChip.meta = { texts: { label: 'Label' } };
