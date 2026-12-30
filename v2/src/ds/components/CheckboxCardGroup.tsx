// CheckboxCardGroup: CheckboxCard를 세로로 나열하는 복수 선택 그룹 (예: 부가서비스 복수 선택). 여러 카드를 함께 고를 수 있다.
// Figma: BSS DS Library ❖ Checkbox › CheckboxCardGroup (20748:706) · 속성 없음(변형 1개). cardItems(세로, 사이 space/8)에 CheckboxCard Item1~20(기본 3개 보임, 예시는 첫 카드만 선택),
//        카드는 그룹 너비에 맞춰 늘어난다(Fill). 그룹 너비는 Figma에서 360 고정이지만 화면에서는 놓인 칸 너비를 따르므로 기본 너비를 두지 않고, 포털 예시만 Figma 크기(size-360)로 그린다(meta.samples)
// 고르기: 값은 고른 카드 id의 배열. 카드마다 실제 <input type="checkbox">라 Tab으로 카드마다 가고 Space로 켜고 끈다(CheckboxGroup과 같은 키보드)
import { useId, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { CheckboxCard } from './CheckboxCard';
import { tok, ds } from '../shared';

/** 그룹에 넣는 카드 하나 */
export interface CheckboxCardGroupItem {
  /** 고르기 값 (그룹 value 배열에 들어가는 값, 폼으로 보내는 값) */
  id: string;
  title?: string;
  description?: string;
  /** 오른쪽 값 글 (CheckboxCard value, 예: 월 이용료) */
  value?: string;
  showDescription?: boolean;
  showValue?: boolean;
  disabled?: boolean;
}

export interface CheckboxCardGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children' | 'style'> {
  /** 고른 카드 id들. 주면 제어 컴포넌트 (onValueChange로 새 배열을 받는다) */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** 폼으로 보낼 이름 (카드 체크박스마다 같은 name) */
  name?: string;
  /** 모든 카드를 끈다 */
  disabled?: boolean;
  /** 넣을 카드 (Figma cardItems의 Item1~20 자리) */
  items?: CheckboxCardGroupItem[];
  /** items 대신 직접 넣는 CheckboxCard들 (선택 값은 카드마다 직접 다룬다) */
  children?: ReactNode;
  /** 그룹 이름 (화면에 보이는 제목이 따로 있으면 aria-labelledby) */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  style?: CSSProperties;
}

const SAMPLE: CheckboxCardGroupItem[] = [
  { id: '1', title: 'Title', description: 'Description', value: 'Value' },
  { id: '2', title: 'Title', description: 'Description', value: 'Value' },
  { id: '3', title: 'Title', description: 'Description', value: 'Value' },
];

export const CheckboxCardGroup = ds<HTMLDivElement, CheckboxCardGroupProps>(function CheckboxCardGroup({ value, defaultValue, onValueChange, name, disabled, items, children, className, style, ...rest }: CheckboxCardGroupProps, ref) {
  const list = children ? undefined : items ?? SAMPLE;
  const [inner, setInner] = useState<string[]>(defaultValue ?? []);
  const auto = useId();
  const current = value ?? inner;
  const toggle = (id: string, on: boolean) => {
    const out = on ? (current.includes(id) ? current : [...current, id]) : current.filter((x) => x !== id);
    if (value === undefined) setInner(out);
    onValueChange?.(out);
  };
  return (
    <div role="group" {...rest} ref={ref} className={className} style={{ display: 'flex', flexDirection: 'column', ...style }}>
      <div data-part="cardItems" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
        {list
          ? list.map(({ id, disabled: off, ...card }) => (
              <CheckboxCard
                key={id}
                className="ds-checkbox-card-group__checkboxCard"
                {...card}
                name={name ?? auto}
                // 폼으로 보내는 값은 id (카드의 value는 보이는 글)
                formValue={id}
                disabled={disabled || off}
                selection={current.includes(id) ? 'checked' : 'unchecked'}
                onSelectionChange={(s) => toggle(id, s === 'checked')}
              />
            ))
          : children}
      </div>
    </div>
  );
});

/** 포털 미리보기 · 예시: Figma 예시처럼 첫 카드를 고른 채로, Figma 크기(360)로 그린다 */
CheckboxCardGroup.meta = { texts: {}, samples: { '*': { defaultValue: ['1'], style: { width: tok('size-360') } } } };
