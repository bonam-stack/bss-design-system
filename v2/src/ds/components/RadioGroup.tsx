// RadioGroup: Radio를 가로로 놓고 하나만 고르게 묶는다. children으로 Radio를 넣거나 options로 넘긴다.
// Figma: BSS DS Library v2.0.1 ❖ RadioGroup (4971:31723) · size 2(large · medium), showLabel: 위에 Label subtle · 라벨–라디오 간격 large 12 · medium 8
//        radioItems 프레임에 Radio Item1~20(기본 3개 보임), 간격 radio/group/space/gap 12. 2026-12-30 Figma에서 content 슬롯 속성이 빠졌다 (React는 그대로 children · options)
import { useId, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Label } from './Label';
import { Radio, RadioGroupContext } from './Radio';
import { tok, ds } from '../shared';

export interface RadioGroupProps {
  size?: 'large' | 'medium';
  /** 고른 값. 주면 제어 컴포넌트 */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  /** children 대신 넘기는 항목 */
  options?: { value: string; label: string; disabled?: boolean }[];
  /** 넣을 Radio들 (Figma radioItems의 Item1~20 자리) */
  children?: ReactNode;
  /** 위 라벨 (Label emphasis=subtle, TextField와 같은 방식) */
  showLabel?: boolean;
  label?: string;
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
}

const SAMPLE = [
  { value: '1', label: 'Label' },
  { value: '2', label: 'Label' },
  { value: '3', label: 'Label' },
];

export const RadioGroup = ds<HTMLDivElement, RadioGroupProps>(function RadioGroup({ size = 'large', showLabel = false, label = 'Label', value, defaultValue, onValueChange, name, disabled, options, children, className, style, ...aria }: RadioGroupProps, ref) {
  const list: RadioGroupProps['options'] = children ? undefined : options ?? SAMPLE;
  const [inner, setInner] = useState(defaultValue ?? list?.[0]?.value ?? '');
  const auto = useId();
  const current = value ?? inner;
  const labelId = `${auto}-label`;
  return (
    <RadioGroupContext.Provider
      value={{
        name: name ?? auto,
        value: current,
        size,
        disabled,
        select: (v) => {
          if (value === undefined) setInner(v);
          onValueChange?.(v);
        },
      }}
    >
      <div ref={ref} className={className} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: tok(size === 'large' ? 'space-12' : 'space-8'), ...style }}>
        {showLabel ? (
          <Label id={labelId} emphasis="subtle" label={label} />
        ) : null}
        <div role="radiogroup" data-part="radioItems" aria-label={showLabel ? undefined : aria['aria-label']} aria-labelledby={showLabel ? labelId : undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: tok('radio-group-space-gap'), minHeight: tok(size === 'large' ? 'font-label-16-500-line-height' : 'font-label-14-400-line-height') }}>
          {children ?? list!.map((o) => <Radio key={o.value} value={o.value} label={o.label} disabled={o.disabled} />)}
        </div>
      </div>
    </RadioGroupContext.Provider>
  );
});

RadioGroup.meta = { texts: { label: 'Label' } };
