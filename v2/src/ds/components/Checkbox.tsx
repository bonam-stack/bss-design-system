// Checkbox: 여러 항목 중 여럿을 고른다. 실제 <input type="checkbox">를 쓰므로 폼 · 키보드 · 보조기기가 그대로 동작한다.
// Figma: BSS DS Library v2.0 ❖ Checkbox (size 2 × selection 3 × state 4, showLabel · label · showFocus · showTrailingAction)
// 2026-12-30 갱신: showTrailingAction(기본 끔) — 라벨 바로 뒤 아이콘 버튼(actionButton = Button iconPlain · base, large 20 · medium 16, 사이는 checkbox/space/gap).
//   Figma 기본 아이콘은 Icon/OutlinedSearch(line/search). 체크박스 hover · pressed에도 버튼은 default 그대로이고, 체크박스가 disabled면 버튼도 disabled다.
//   버튼은 <label> 밖의 따로 된 <button>이라(라벨 안에 두면 누를 때 체크가 바뀌고 체크박스 이름에 섞인다) Tab으로 따로 가고, 눌러도 체크 값은 바뀌지 않는다.
import { useEffect, useRef, useState } from 'react';
import type { InputHTMLAttributes, MouseEvent } from 'react';
import { FocusRing, Icon, font, motion, tok, tokState, useInteraction, visuallyHidden, ds, useMergedRef } from '../shared';
import { Button } from './Button';

export type CheckboxSelection = 'unchecked' | 'checked' | 'indeterminate';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'checked' | 'defaultChecked'> {
  /** 선택 상태. 주면 제어 컴포넌트 (onSelectionChange로 새 값을 받는다) */
  selection?: CheckboxSelection;
  defaultSelection?: CheckboxSelection;
  onSelectionChange?: (selection: CheckboxSelection) => void;
  size?: 'large' | 'medium';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 두면 포인터가 hover · pressed를 그린다 */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  label?: string;
  showLabel?: boolean;
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
  /** 라벨 바로 뒤 아이콘 버튼(Figma actionButton, 예: 약관 상세보기). 누르면 onTrailingAction만 부르고 체크 값은 바꾸지 않는다 */
  showTrailingAction?: boolean;
  /** 뒤 아이콘 버튼의 아이콘 (icons/svg 아래 이름). 기본은 Figma처럼 line/search(Icon/OutlinedSearch) */
  trailingIcon?: string;
  /** 뒤 아이콘 버튼의 보조기기용 이름 (글이 보이지 않으므로 하는 일을 적는다). 비우면 '<체크박스 이름> 상세보기'(라벨을 숨기면 넘긴 aria-label, 없으면 label) */
  trailingActionLabel?: string;
  /** 뒤 아이콘 버튼을 누를 때 (체크 값은 바뀌지 않는다) */
  onTrailingAction?: (event: MouseEvent<HTMLButtonElement>) => void;
}

const SIZE = {
  large: { box: tok('checkbox-large-size'), icon: tok('size-icon-medium'), ring: tok('checkbox-large-focus-ring-radius'), text: font('label', 16, 500), minH: tok('font-label-16-500-line-height') },
  medium: { box: tok('checkbox-medium-size'), icon: tok('size-icon-xsmall'), ring: tok('checkbox-medium-focus-ring-radius'), text: font('label', 14, 400), minH: tok('font-label-14-400-line-height') },
};

export const Checkbox = ds<HTMLInputElement, CheckboxProps>(function Checkbox({ selection, defaultSelection = 'unchecked', onSelectionChange, size = 'large', state, label = 'Label', showLabel = true, showFocus = false, showTrailingAction = false, trailingIcon = 'line/search', trailingActionLabel, onTrailingAction, disabled, onChange, style, className, ...input }: CheckboxProps, ref) {
  const [inner, setInner] = useState<CheckboxSelection>(defaultSelection);
  const value = selection ?? inner;
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  // indeterminate는 속성으로 못 줘서 요소에 직접 건다 (바깥 ref와 같은 input)
  const box = useRef<HTMLInputElement>(null);
  const refs = useMergedRef(box, ref);
  useEffect(() => {
    if (box.current) box.current.indeterminate = value === 'indeterminate';
  }, [value]);

  const off = disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const on = value !== 'unchecked';
  const s = SIZE[size];

  // 뒤 아이콘 버튼이 있으면 바깥 틀(span)이 className · style을 받고, 체크박스 <label>과 버튼을 checkbox/space/gap 간격으로 나란히 둔다
  const control = (
    <label
      className={showTrailingAction ? undefined : className}
      {...it.pointer}
      style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: tok('checkbox-space-gap'), minHeight: showLabel ? s.minH : undefined, cursor: off ? 'not-allowed' : 'pointer', userSelect: 'none', ...(showTrailingAction ? null : style) }}
    >
      <input
        ref={refs}
        {...input}
        type="checkbox"
        checked={value === 'checked'}
        disabled={off}
        // 라벨을 보이면 보이는 라벨이 이름(Label in Name). 라벨을 숨기면 넘긴 aria-label, 없으면 label 글 (GridHeader '전체 선택' · GridRowHeader '행 선택')
        aria-label={showLabel ? undefined : (input['aria-label'] ?? label)}
        onChange={(e) => {
          const next: CheckboxSelection = value === 'unchecked' ? 'checked' : 'unchecked';
          if (selection === undefined) setInner(next);
          onSelectionChange?.(next);
          onChange?.(e);
        }}
        {...it.focus}
        style={visuallyHidden}
      />
      <span
        className="ds-checkbox__checkbox"
        style={{
          width: s.box,
          height: s.box,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: tok('checkbox-radius'),
          background: on
            ? tokState(`checkbox-checked-color-bg`, look)
            : tokState(`selection-control-color-bg`, look),
          boxShadow: `inset 0 0 0 ${tok('checkbox-border-width')} ${
            on ? tokState(`checkbox-checked-color-border`, look) : tok('selection-control-color-border-default')
          }`,
          transition: motion('state', 'background-color', 'box-shadow'),
        }}
      >
        {on ? <Icon name={value === 'checked' ? 'line/check-box' : 'line/indeterminate'} size={s.icon} color={tok('checkbox-checked-indicator-color-fg-default')} /> : null}
      </span>
      {showLabel ? (
        <span className="ds-checkbox__label" style={{ ...s.text, whiteSpace: 'nowrap', color: tokState(`selection-control-label-color-fg`, look), transition: motion('state', 'color') }}>
          {label}
        </span>
      ) : null}
      {showFocus || it.focusVisible ? <FocusRing radius={s.ring} style={{ inset: 'auto', left: `calc(-1 * ${tok('focus-ring-space-offset')})`, top: '50%', width: `calc(${s.box} + 2 * ${tok('focus-ring-space-offset')})`, height: `calc(${s.box} + 2 * ${tok('focus-ring-space-offset')})`, transform: 'translateY(-50%)' }} /> : null}
    </label>
  );
  if (!showTrailingAction) return control;
  return (
    <span className={className} style={{ display: 'inline-flex', alignItems: 'center', gap: tok('checkbox-space-gap'), ...style }}>
      {control}
      {/* Figma actionButton: Button iconPlain · base, 크기는 체크박스 크기를 따른다 (button/iconOnly/large|medium/icon/size) */}
      <Button
        className="ds-checkbox__actionButton"
        type="iconPlain"
        appearance="base"
        size={size}
        icon={trailingIcon}
        // 비우면 '<체크박스 이름> 상세보기': 라벨을 숨기면 체크박스처럼 넘긴 aria-label을 이름으로 쓴다
        label={trailingActionLabel ?? `${showLabel ? label : (input['aria-label'] ?? label)} 상세보기`}
        disabled={off}
        onClick={onTrailingAction}
      />
    </span>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
Checkbox.meta = { texts: { label: 'Label' } };
