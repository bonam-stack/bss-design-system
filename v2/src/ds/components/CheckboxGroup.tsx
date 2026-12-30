// CheckboxGroup: Checkbox를 가로로 놓고 여럿을 함께 고르게 묶는다. options로 넘기거나 children으로 Checkbox를 넣는다.
// Figma: BSS DS Library ❖ Checkbox › CheckboxGroup (18884:10519) · size 2(large · medium), showLabel: 위에 Label subtle(TextField와 같은 방식) · 라벨–체크박스 간격 large 12(space/12) · medium 8(space/8)
//        checkboxItems 프레임에 Checkbox Item1~20(기본 3개 보임, 예시는 1 · 2 선택), 항목 간격 checkbox/group/space/gap 12. RadioGroup과 같은 짜임이다
// 고르기: 값은 고른 항목 value의 배열. 항목은 실제 <input type="checkbox">(Checkbox)라 Tab으로 항목마다 가고 Space로 켜고 끈다(체크박스 묶음의 기본 키보드)
import { Children, cloneElement, isValidElement, useId, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react';
import { Label } from './Label';
import { Checkbox } from './Checkbox';
import type { CheckboxProps, CheckboxSelection } from './Checkbox';
import { tok, ds } from '../shared';

export interface CheckboxGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children' | 'style'> {
  size?: 'large' | 'medium';
  /** 고른 값들. 주면 제어 컴포넌트 (onValueChange로 새 배열을 받는다) */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** 폼으로 보낼 이름 (항목 체크박스마다 같은 name) */
  name?: string;
  /** 모든 항목을 끈다 */
  disabled?: boolean;
  /** children 대신 넘기는 항목 */
  options?: { value: string; label: string; disabled?: boolean }[];
  /** 넣을 Checkbox들 (Figma checkboxItems의 Item1~20 자리). value를 준 Checkbox는 그룹 값으로 켜고 끈다 */
  children?: ReactNode;
  /** 위 라벨 (Label emphasis=subtle, TextField와 같은 방식) */
  showLabel?: boolean;
  label?: string;
  /** 묶음 이름 (라벨을 보이지 않을 때 화면 읽기용, 체크박스 줄(role=group)에 건다) */
  'aria-label'?: string;
  /** 화면의 제목으로 묶음 이름을 줄 때 (라벨을 보이지 않을 때, 체크박스 줄(role=group)에 건다) */
  'aria-labelledby'?: string;
  /** 묶음 설명 (체크박스 줄(role=group)에 건다) */
  'aria-describedby'?: string;
  className?: string;
  style?: CSSProperties;
}

const SAMPLE = [
  { value: '1', label: 'Label' },
  { value: '2', label: 'Label' },
  { value: '3', label: 'Label' },
];

export const CheckboxGroup = ds<HTMLDivElement, CheckboxGroupProps>(function CheckboxGroup({ size = 'large', showLabel = false, label = 'Label', value, defaultValue, onValueChange, name, disabled, options, children, className, style, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby, 'aria-describedby': ariaDescribedby, ...rest }: CheckboxGroupProps, ref) {
  const list: CheckboxGroupProps['options'] = children ? undefined : options ?? SAMPLE;
  const [inner, setInner] = useState<string[]>(defaultValue ?? []);
  const auto = useId();
  const current = value ?? inner;
  const labelId = `${auto}-label`;
  const toggle = (v: string, next: CheckboxSelection) => {
    const out = next === 'checked' ? (current.includes(v) ? current : [...current, v]) : current.filter((x) => x !== v);
    if (value === undefined) setInner(out);
    onValueChange?.(out);
  };
  const itemProps = (v: string, own?: Partial<CheckboxProps>): Partial<CheckboxProps> => ({
    size: own?.size ?? size,
    name: own?.name ?? name ?? auto,
    value: v,
    disabled: disabled || own?.disabled,
    selection: current.includes(v) ? 'checked' : 'unchecked',
    onSelectionChange: (next) => {
      toggle(v, next);
      own?.onSelectionChange?.(next);
    },
  });
  return (
    <div {...rest} ref={ref} className={className} style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: tok(size === 'large' ? 'space-12' : 'space-8'), ...style }}>
      {showLabel ? <Label id={labelId} emphasis="subtle" label={label} /> : null}
      <div role="group" data-part="checkboxItems" aria-label={showLabel ? undefined : ariaLabel} aria-labelledby={showLabel ? labelId : ariaLabelledby} aria-describedby={ariaDescribedby} style={{ display: 'inline-flex', alignItems: 'center', gap: tok('checkbox-group-space-gap'), minHeight: tok(size === 'large' ? 'font-label-16-500-line-height' : 'font-label-14-400-line-height') }}>
        {list
          ? list.map((o) => <Checkbox key={o.value} className="ds-checkbox-group__checkbox" label={o.label} {...itemProps(o.value, { disabled: o.disabled })} />)
          : // value를 준 Checkbox만 그룹이 켜고 끈다 (크기 · name · 끔도 그룹 값을 따른다). 나머지는 그대로 둔다
            Children.map(children, (ch) => {
              if (!isValidElement(ch)) return ch;
              const own = ch.props as Partial<CheckboxProps>;
              return own.value === undefined ? ch : cloneElement(ch as ReactElement<Partial<CheckboxProps>>, itemProps(String(own.value), own));
            })}
      </div>
    </div>
  );
});

/** 포털 미리보기 · 예시: Figma 예시처럼 앞의 두 항목을 고른 채로 그린다 */
CheckboxGroup.meta = { texts: { label: 'Label' }, samples: { '*': { defaultValue: ['1', '2'] } } };
