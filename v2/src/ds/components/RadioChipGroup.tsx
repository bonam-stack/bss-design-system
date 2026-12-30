// RadioChipGroup: RadioChip을 가로로 나열해 하나만 고르게 하는 묶음. items로 넘기거나 children으로 RadioChip을 넣는다. 라벨은 화면에서 따로 둔다.
// Figma: BSS DS Library ❖ Radio › RadioChipGroup (19470:6922) · 속성 없음(변형 1개). chipItems 프레임(가로)에 RadioChip Item1~20(기본 3개 보임, 예시는 Item1만 선택 · 실버 · 코스믹 오렌지 · 딥 블루)
// 간격: Figma 항목 간격은 5(설명 '싱크 디자인 값')이고 변수에 연결돼 있지 않다. 5인 토큰이 없어 가장 가까운 space-4를 쓴다(1 좁음 — Figma 값 확인 필요).
//   칸이 좁으면 다음 줄로 넘긴다(Figma는 한 줄 · 줄 바꿈 정의 없음, 줄 사이도 같은 간격).
// 고르기: RadioGroup과 같은 방식이다. 그룹이 같은 name과 고른 값을 칩에 나눠 주고(RadioGroupContext), 칩마다 실제 <input type="radio">라
//   Tab은 그룹에 한 번 들어가고 방향키로 칩을 옮겨 고른다. 묶음은 role="radiogroup"(이름은 aria-label · aria-labelledby, 화면의 라벨을 가리킨다).
//   items로 넘기면 처음 값을 주지 않을 때 Figma 예시처럼 첫 칩을 고른다(RadioGroup options와 같음). children으로 넣은 RadioChip은 value로 그룹 값과 맞춘다.
import { useId, useState } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { RadioGroupContext } from './Radio';
import { RadioChip } from './RadioChip';
import { tok, ds } from '../shared';

/** 그룹에 넣는 칩 하나 */
export interface RadioChipGroupItem {
  /** 고르기 값 (그룹 value, 폼으로 보내는 값) */
  value: string;
  label: string;
  disabled?: boolean;
}

export interface RadioChipGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange' | 'children' | 'style'> {
  /** 고른 칩 value. 주면 제어 컴포넌트 (onValueChange로 새 값을 받는다) */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** 폼으로 보낼 이름 (칩 라디오마다 같은 name, 비우면 자동) */
  name?: string;
  /** 모든 칩을 끈다 */
  disabled?: boolean;
  /** 넣을 칩 (Figma chipItems의 Item1~20 자리). children도 없으면 Figma 예시 3개 */
  items?: RadioChipGroupItem[];
  /** items 대신 직접 넣는 RadioChip들 (value로 그룹 값과 맞춘다) */
  children?: ReactNode;
  /** 묶음 이름 (화면에 보이는 라벨이 있으면 aria-labelledby로 가리킨다) */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  style?: CSSProperties;
}

/** Figma 예시 (Item1~3) */
const SAMPLE: RadioChipGroupItem[] = [
  { value: '1', label: '실버' },
  { value: '2', label: '코스믹 오렌지' },
  { value: '3', label: '딥 블루' },
];

export const RadioChipGroup = ds<HTMLDivElement, RadioChipGroupProps>(function RadioChipGroup({ value, defaultValue, onValueChange, name, disabled, items, children, className, style, ...rest }: RadioChipGroupProps, ref) {
  const list = children ? undefined : items ?? SAMPLE;
  const [inner, setInner] = useState(defaultValue ?? list?.[0]?.value ?? '');
  const auto = useId();
  const current = value ?? inner;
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
      <div
        role="radiogroup"
        {...rest}
        ref={ref}
        data-part="chipItems"
        className={className}
        // 항목 간격: Figma 5(변수 없음) → 가장 가까운 토큰 space-4
        style={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', gap: tok('space-4'), maxWidth: '100%', verticalAlign: 'top', ...style }}
      >
        {list ? list.map((o) => <RadioChip key={o.value} className="ds-radio-chip-group__radioChip" value={o.value} label={o.label} disabled={o.disabled} />) : children}
      </div>
    </RadioGroupContext.Provider>
  );
});

/** 포털 미리보기 · 예시의 기본 글 (칩 글은 items, 기본은 Figma 예시 3개) */
RadioChipGroup.meta = { texts: {} };
