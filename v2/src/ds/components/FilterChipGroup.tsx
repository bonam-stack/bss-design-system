// FilterChipGroup: FilterChip을 가로로 나열하고 여럿을 함께 고르게 묶는다(목록을 걸러 보는 조건 묶음). items로 넘기거나 children으로 FilterChip을 넣는다.
// Figma: BSS DS Library ❖ Chip › FilterChipGroup (22379:1058) · type 2(basic · count) × size 3(large · medium · small), count는 medium만 (변형 4개)
//        filterItems 프레임(가로, 사이 space/8)에 FilterChip Item1~20(기본 3개 보임, 예시는 Item1만 선택). 안의 FilterChip은 그룹과 같은 type · size를 쓴다
//        Figma처럼 한 줄로 놓는다(줄 바꿈 정의 없음). 좁은 칸에서 줄을 바꾸려면 style={{ flexWrap: 'wrap' }} (줄 사이도 같은 space/8)
// 고르기: 값은 고른 칩 value의 배열. 칩마다 실제 <button aria-pressed>(FilterChip)라 Tab으로 칩마다 가고 Space · Enter로 켜고 끈다(CheckboxGroup과 같은 여럿 고르기 키보드)
import { Children, cloneElement, isValidElement, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react';
import { FilterChip } from './FilterChip';
import type { FilterChipProps, FilterChipSelection } from './FilterChip';
import { tok, ds } from '../shared';

/** 그룹에 넣는 칩 하나 */
export interface FilterChipGroupItem {
  /** 고르기 값 (그룹 value 배열에 들어가는 값) */
  value: string;
  label: string;
  /** 라벨 뒤 숫자 (type="count", medium에만 보임) */
  count?: string;
  disabled?: boolean;
}

export interface FilterChipGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children' | 'style'> {
  /** 안의 FilterChip 모양: basic 라벨만 · count 라벨 뒤 숫자(Figma는 medium에만 있음) */
  type?: 'basic' | 'count';
  /** 안의 FilterChip 크기 (그룹과 칩이 같은 size를 쓴다) */
  size?: 'large' | 'medium' | 'small';
  /** 고른 칩 value들. 주면 제어 컴포넌트 (onValueChange로 새 배열을 받는다) */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** 모든 칩을 끈다 */
  disabled?: boolean;
  /** 넣을 칩 (Figma filterItems의 Item1~20 자리). children도 없으면 Figma 기본처럼 'Label' 3개 */
  items?: FilterChipGroupItem[];
  /** items 대신 직접 넣는 FilterChip들. value를 준 FilterChip은 그룹 값으로 켜고 끈다 */
  children?: ReactNode;
  /** 묶음 이름 (화면에 보이는 제목이 따로 있으면 aria-labelledby) */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  style?: CSSProperties;
}

const SAMPLE: FilterChipGroupItem[] = [
  { value: '1', label: 'Label' },
  { value: '2', label: 'Label' },
  { value: '3', label: 'Label' },
];

export const FilterChipGroup = ds<HTMLDivElement, FilterChipGroupProps>(function FilterChipGroup({ type = 'basic', size = 'large', value, defaultValue, onValueChange, disabled, items, children, className, style, ...rest }: FilterChipGroupProps, ref) {
  const list = children ? undefined : items ?? SAMPLE;
  const [inner, setInner] = useState<string[]>(defaultValue ?? []);
  const current = value ?? inner;
  const toggle = (v: string, next: FilterChipSelection) => {
    const out = next === 'selected' ? (current.includes(v) ? current : [...current, v]) : current.filter((x) => x !== v);
    if (value === undefined) setInner(out);
    onValueChange?.(out);
  };
  const itemProps = (v: string, own?: Partial<FilterChipProps>): Partial<FilterChipProps> => ({
    type: own?.type ?? type,
    size: own?.size ?? size,
    value: v,
    disabled: disabled || own?.disabled,
    selection: current.includes(v) ? 'selected' : 'unselected',
    onSelectionChange: (next) => {
      toggle(v, next);
      own?.onSelectionChange?.(next);
    },
  });
  return (
    <div
      role="group"
      {...rest}
      ref={ref}
      data-part="filterItems"
      className={className}
      style={{ display: 'inline-flex', alignItems: 'flex-start', gap: tok('space-8'), ...style }}
    >
      {list
        ? list.map((o) => <FilterChip key={o.value} className="ds-filter-chip-group__filterChip" label={o.label} count={o.count} {...itemProps(o.value, { disabled: o.disabled })} />)
        : // FilterChip만 그룹의 type · size를 받고, value를 준 칩은 그룹 값으로 켜고 끈다. 나머지 요소는 그대로 둔다
          Children.map(children, (ch) => {
            if (!isValidElement(ch) || ch.type !== FilterChip) return ch;
            const own = ch.props as Partial<FilterChipProps>;
            const el = ch as ReactElement<Partial<FilterChipProps>>;
            return own.value === undefined ? cloneElement(el, { type: own.type ?? type, size: own.size ?? size, disabled: disabled || own.disabled }) : cloneElement(el, itemProps(String(own.value), own));
          })}
    </div>
  );
});

/** 포털 미리보기 · 예시: Figma 예시처럼 첫 칩을 고른 채로 그린다 */
FilterChipGroup.meta = { texts: {}, samples: { '*': { defaultValue: ['1'] } } };
