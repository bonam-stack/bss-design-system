// Radio: 여러 항목 중 하나를 고른다. 실제 <input type="radio">. RadioGroup 안에 두면 같은 name · 선택 값을 나눠 쓴다.
// Figma: BSS DS Library v2.0.1 ❖ Radio (size 2 × selection 2 × state 4, label · showLabel · description · showDescription · showFocus)
import { createContext, useContext, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { FocusRing, font, motion, textStyle, tok, tokState, useInteraction, visuallyHidden, ds } from '../shared';

export type RadioSelection = 'unchecked' | 'checked';

/** RadioGroup이 내려 주는 것 */
export const RadioGroupContext = createContext<{ name?: string; value?: string; size?: 'large' | 'medium'; disabled?: boolean; select?: (value: string) => void } | null>(null);

export interface RadioProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'checked' | 'defaultChecked'> {
  /** 선택 상태. RadioGroup 안에서는 그룹 값이 정한다 */
  selection?: RadioSelection;
  defaultSelection?: RadioSelection;
  onSelectionChange?: (selection: RadioSelection) => void;
  size?: 'large' | 'medium';
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  label?: string;
  showLabel?: boolean;
  /** 라벨 오른쪽 설명 문구 (Figma subLabel, 라벨과 함께 labelGroup으로 묶여 showLabel을 끄면 함께 숨는다) */
  showDescription?: boolean;
  description?: string;
  showFocus?: boolean;
}

const SIZE = {
  large: { box: tok('radio-large-size'), dot: tok('radio-large-dot-size'), ring: tok('radio-large-focus-ring-radius'), text: font('label', 16, 500), sub: textStyle('label-14-600'), minH: tok('font-label-16-500-line-height') },
  medium: { box: tok('radio-medium-size'), dot: tok('radio-medium-dot-size'), ring: tok('radio-medium-focus-ring-radius'), text: font('label', 14, 400), sub: textStyle('label-13-500'), minH: tok('font-label-14-400-line-height') },
};

export const Radio = ds<HTMLInputElement, RadioProps>(function Radio({ selection, defaultSelection = 'unchecked', onSelectionChange, size, state, label = 'Label', showLabel = true, showDescription = false, description = 'Description', showFocus = false, disabled, value, name, onChange, style, className, ...input }: RadioProps, ref) {
  const group = useContext(RadioGroupContext);
  const [inner, setInner] = useState<RadioSelection>(defaultSelection);
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const inGroup = !!group && value !== undefined && group.value !== undefined;
  const checked = inGroup ? group!.value === String(value) : (selection ?? inner) === 'checked';
  const sz = size ?? group?.size ?? 'large';
  const off = disabled || group?.disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const s = SIZE[sz];

  return (
    <label data-part="radio" className={className} {...it.pointer} style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: tok('radio-space-gap'), minHeight: showLabel ? s.minH : undefined, cursor: off ? 'not-allowed' : 'pointer', userSelect: 'none', ...style }}>
      <input
        ref={ref} {...input}
        type="radio"
        name={name ?? group?.name}
        value={value}
        checked={checked}
        disabled={off}
        // 라벨을 보이면 보이는 라벨이 이름(Label in Name). 라벨을 숨기면 넘긴 aria-label, 없으면 label 글
        aria-label={showLabel ? undefined : (input['aria-label'] ?? label)}
        onChange={(e) => {
          if (group?.select && value !== undefined) group.select(String(value));
          if (selection === undefined) setInner('checked');
          onSelectionChange?.('checked');
          onChange?.(e);
        }}
        {...it.focus}
        style={visuallyHidden}
      />
      <span
        className="ds-radio__radio"
        style={{
          width: s.box,
          height: s.box,
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: tok('radio-radius'),
          background: checked ? tok('radio-checked-color-bg-default') : tokState(`selection-control-color-bg`, look),
          boxShadow: `inset 0 0 0 ${tok('radio-border-width')} ${checked ? tokState(`radio-checked-color-border`, look) : tok('selection-control-color-border-default')}`,
          transition: motion('state', 'background-color', 'box-shadow'),
        }}
      >
        {checked ? <span style={{ width: s.dot, height: s.dot, borderRadius: tok('radio-radius'), background: tokState(`radio-checked-dot-color-bg`, look), transition: motion('state', 'background-color') }} /> : null}
      </span>
      {showLabel ? (
        // labelGroup: 라벨 + 설명 문구 (radio-sub-label-*: Figma 변수 radio/subLabel/*, tokens.css 끝 'Figma 보충'에 있음)
        //   색은 상태별 토큰: disabled = color/fg/neutral/disabled(#B3B9C0). Figma 레이어 데이터의 칠 #8B949E는 숨은 레이어에 남은 옛 값이고 연결된 변수가 기준이다
        <span className="ds-radio__label-group" style={{ display: 'inline-flex', alignItems: 'center', gap: tok('radio-sub-label-space-gap') }}>
          <span className="ds-radio__label" style={{ ...s.text, whiteSpace: 'nowrap', color: tokState(`selection-control-label-color-fg`, look), transition: motion('state', 'color') }}>
            {label}
          </span>
          {showDescription ? (
            <span className="ds-radio__description" style={{ ...s.sub, whiteSpace: 'nowrap', color: tokState('radio-sub-label-color-fg', look), transition: motion('state', 'color') }}>
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
      {showFocus || it.focusVisible ? <FocusRing radius={s.ring} style={{ inset: 'auto', left: `calc(-1 * ${tok('focus-ring-space-offset')})`, top: '50%', width: `calc(${s.box} + 2 * ${tok('focus-ring-space-offset')})`, height: `calc(${s.box} + 2 * ${tok('focus-ring-space-offset')})`, transform: 'translateY(-50%)' }} /> : null}
    </label>
  );
});

Radio.meta = { texts: { label: 'Label', description: 'Description' } };
