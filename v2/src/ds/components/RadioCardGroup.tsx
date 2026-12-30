// RadioCardGroup: RadioCard를 나열하는 단일 선택 그룹 (예: 단말 선택 · 요금제 선택). 카드 하나만 checked가 된다.
// Figma: BSS DS Library ❖ Radio › RadioCardGroup (21392:470) · layout 2(vertical · horizontal), cardItems(세로, 행 · 카드 사이 space/8)
//   vertical   RowItem1~20(기본 2행)에 Item/RadioCardGroup/Row(가로, 사이 space/8 · CardItem1 · CardItem2)를 세로로 쌓아 2열을 만든다(예시는 첫 카드만 선택).
//              카드는 행 너비를 나눠 같은 너비로 늘어나고(기본 그룹 폭 260 = 카드 최소 너비 126 × 2 + 간격), 카드가 1장인 행은 CardItem2를 꺼서 그 카드가 행 전체 폭을 쓴다.
//   horizontal Item1~20(기본 3개)에 가로형 RadioCard를 한 줄에 하나씩 쌓는다. 카드는 그룹 너비(Figma 360)에 맞춰 늘어난다.
//   React는 items(또는 children)를 이 짜임대로 놓는다: vertical은 두 장씩 행으로 묶고, horizontal은 세로로 쌓는다.
// 고르기: RadioGroup과 같은 방식이다. 그룹이 같은 name과 고른 값을 카드에 나눠 주고(RadioGroupContext), 카드마다 실제 <input type="radio">라
//   Tab은 그룹에 한 번 들어가고 방향키로 카드를 옮겨 고른다. 묶음은 role="radiogroup"(이름은 aria-label · aria-labelledby).
//   items로 넘기면 처음 값을 주지 않을 때 Figma 예시처럼 첫 카드를 고른다(RadioGroup options와 같음). children으로 넣은 RadioCard는 formValue로 그룹 값과 맞춘다.
// 너비: horizontal은 화면에서 놓인 칸 너비를 따르므로 기본 너비를 두지 않고, 포털 예시만 Figma 크기(size-360)로 그린다(meta.samples).
import { Children, cloneElement, isValidElement, useId, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactElement, ReactNode } from 'react';
import { RadioGroupContext } from './Radio';
import { RadioCard } from './RadioCard';
import type { RadioCardProps } from './RadioCard';
import { tok, ds } from '../shared';

/** 그룹에 넣는 카드 하나 */
export interface RadioCardGroupItem {
  /** 고르기 값 (그룹 value, 폼으로 보내는 값) */
  id: string;
  title?: string;
  description?: string;
  /** 값 글 (RadioCard value, 예: 가격 · 월 이용료) */
  value?: string;
  /** 이미지 주소 · 대체 글 (vertical) */
  src?: string;
  alt?: string;
  showImage?: boolean;
  showDescription?: boolean;
  showValue?: boolean;
  disabled?: boolean;
}

export interface RadioCardGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children' | 'style'> {
  /** vertical 세로형 카드를 2열로 (예: 단말 선택) · horizontal 가로형 카드를 한 줄에 하나씩 (예: 요금제 선택). 안의 카드도 같은 layout을 쓴다 */
  layout?: 'vertical' | 'horizontal';
  /** 고른 카드 id. 주면 제어 컴포넌트 (onValueChange로 새 값을 받는다) */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** 폼으로 보낼 이름 (카드 라디오마다 같은 name, 비우면 자동) */
  name?: string;
  /** 모든 카드를 끈다 */
  disabled?: boolean;
  /** 넣을 카드 (Figma RowItem1~20 · Item1~20 자리). children도 없으면 Figma 기본처럼 vertical 4장 · horizontal 3장 */
  items?: RadioCardGroupItem[];
  /** items 대신 직접 넣는 RadioCard들 (formValue로 그룹 값과 맞춘다) */
  children?: ReactNode;
  /** 묶음 이름 (화면에 보이는 제목이 따로 있으면 aria-labelledby) */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  style?: CSSProperties;
}

const card = (id: string): RadioCardGroupItem => ({ id, title: 'Title', description: 'Description', value: 'Value' });
/** Figma 기본: vertical 2행(4장) · horizontal 3장 */
const SAMPLE = { vertical: ['1', '2', '3', '4'].map(card), horizontal: ['1', '2', '3'].map(card) };

/** vertical: 두 장씩 한 행 (Item/RadioCardGroup/Row) */
const rows = <T,>(list: T[]) => list.reduce<T[][]>((out, x, i) => (i % 2 ? out[out.length - 1].push(x) : out.push([x]), out), []);

export const RadioCardGroup = ds<HTMLDivElement, RadioCardGroupProps>(function RadioCardGroup({ layout = 'vertical', value, defaultValue, onValueChange, name, disabled, items, children, className, style, ...rest }: RadioCardGroupProps, ref) {
  const list = children ? undefined : items ?? SAMPLE[layout];
  const [inner, setInner] = useState(defaultValue ?? list?.[0]?.id ?? '');
  const auto = useId();
  const current = value ?? inner;
  const vertical = layout === 'vertical';
  // 카드 하나: 그룹과 같은 layout, 세로형은 행 안에서 같은 너비로 늘어난다(Fill)
  const fill: CSSProperties | undefined = vertical ? { flex: '1 1 0' } : undefined;
  const cards: ReactNode[] = list
    ? list.map(({ id, disabled: off, ...c }) => <RadioCard key={id} className="ds-radio-card-group__radioCard" layout={layout} {...c} formValue={id} disabled={off} style={fill} />)
    : Children.toArray(children).map((ch) => {
        if (!isValidElement(ch) || ch.type !== RadioCard) return ch;
        const own = ch.props as RadioCardProps;
        return cloneElement(ch as ReactElement<RadioCardProps>, { layout: own.layout ?? layout, style: { ...fill, ...own.style } });
      });
  return (
    <RadioGroupContext.Provider
      value={{
        name: name ?? auto,
        value: current,
        disabled,
        select: (v) => {
          if (value === undefined) setInner(v);
          onValueChange?.(v);
        },
      }}
    >
      <div role="radiogroup" {...rest} ref={ref} data-layout={layout} className={className} style={{ display: 'flex', flexDirection: 'column', ...style }}>
        <div data-part="cardItems" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
          {vertical
            ? rows(cards).map((row, i) => (
                // Item/RadioCardGroup/Row: 카드 두 장(한 장이면 그 카드가 행 전체)
                <div key={i} data-part="Item/RadioCardGroup/Row" className="ds-radio-card-group__row" style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}>
                  {row}
                </div>
              ))
            : cards}
        </div>
      </div>
    </RadioGroupContext.Provider>
  );
});

/** 포털 미리보기 · 예시: horizontal은 Figma 크기(360)로 그린다 (vertical은 카드 최소 너비로 Figma 크기 260이 된다) */
RadioCardGroup.meta = { texts: {}, samples: { horizontal: { style: { width: tok('size-360') } } } };
