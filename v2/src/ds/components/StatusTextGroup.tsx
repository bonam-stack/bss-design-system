// StatusTextGroup: StatusText를 가로로 나열하는 묶음. items로 넘기거나 children으로 StatusText를 넣는다.
// Figma: BSS DS Library v2.0.1 ❖ StatusText › StatusTextGroup (19319:29039) · size(medium · small),
//   statusItems(가로 · 간격 space/16 · 가운데 맞춤) 안에 Item1~20(StatusText, 기본 3개 표시 · tone neutral · label 'Label')
// 고르는 동작은 없는 표시용 묶음이다: 목록(list)으로 읽히고 항목마다 listitem이다. 안의 StatusText는 그룹과 같은 size를 쓴다.
import { Children } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { StatusText, StatusTextGroupContext } from './StatusText';
import type { StatusTextTone } from './StatusText';
import { tok, ds } from '../shared';

/** 묶음의 항목 하나 (글만 넘기면 tone neutral) */
export interface StatusTextGroupItem {
  label: string;
  tone?: StatusTextTone;
  /** React key (없으면 순서) */
  id?: string;
}

export interface StatusTextGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** 안의 StatusText 크기 (그룹과 항목이 같은 size를 쓴다) */
  size?: 'medium' | 'small';
  /** children 대신 넘기는 항목. 둘 다 없으면 Figma 기본처럼 'Label' 3개 */
  items?: (string | StatusTextGroupItem)[];
  /** Figma Item 슬롯: StatusText들 (각각 listitem으로 감싼다) */
  children?: ReactNode;
}

const SAMPLE: StatusTextGroupItem[] = [{ label: 'Label' }, { label: 'Label' }, { label: 'Label' }];

export const StatusTextGroup = ds<HTMLDivElement, StatusTextGroupProps>(function StatusTextGroup({ size = 'medium', items, children, style, ...rest }: StatusTextGroupProps, ref) {
  // children을 넘겼으면(조건부로 비어 null · false여도) 그것만 그린다. 아무것도 넘기지 않았을 때만 items · Figma 기본 3개
  const list = children !== undefined ? null : (items ?? SAMPLE).map((x) => (typeof x === 'string' ? { label: x } : x));
  return (
    <StatusTextGroupContext.Provider value={{ size }}>
      <div ref={ref} role="list" data-part="statusItems" {...rest} style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-16'), ...style }}>
        {list
          ? list.map((x, i) => <StatusText key={x.id ?? i} role="listitem" size={size} tone={x.tone} label={x.label} />)
          : Children.toArray(children).map((child, i) => (
              <span key={i} role="listitem" data-part="item" style={{ display: 'flex', flexShrink: 0 }}>
                {child}
              </span>
            ))}
      </div>
    </StatusTextGroupContext.Provider>
  );
});

StatusTextGroup.meta = { texts: {} };
