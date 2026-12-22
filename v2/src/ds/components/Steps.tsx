// Steps: 단계 진행 표시. 단계마다 원(완료 체크 · 현재 번호 · 다음 번호)과 다음 단계로 잇는 선을 둔다.
// Figma: BSS DS Library v2.0.1 ❖ Steps (content 슬롯 · 내부 _Item/Steps/Step: status completed · current · upcoming, number, showConnector)
import type { CSSProperties, ReactNode } from 'react';
import { Icon, textStyle, tok, visuallyHidden, ds } from '../shared';

export type StepStatus = 'completed' | 'current' | 'upcoming';

export interface StepsProps {
  /** 단계 수 */
  total?: number;
  /** 지금 단계 (1부터). 앞 단계는 완료(completed), 뒤 단계는 다음(upcoming)으로 그린다 */
  current?: number;
  /** Figma content 슬롯: StepsItem을 직접 넣을 때 (total · current 대신) */
  children?: ReactNode;
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
}

export interface StepsItemProps {
  status?: StepStatus;
  /** 원 안 번호 (완료 단계는 체크 아이콘) */
  number?: string | number;
  /** 다음 단계로 잇는 선 (마지막 단계는 끈다) */
  showConnector?: boolean;
}

const STATUS_TEXT: Record<StepStatus, string> = { completed: '완료', current: '현재 단계', upcoming: '예정' };

/** Figma _Item/Steps/Step: 단계 하나 */
export function StepsItem({ status = 'upcoming', number = 1, showConnector = true }: StepsItemProps) {
  return (
    <li data-part="step" aria-current={status === 'current' ? 'step' : undefined} style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
      <span
        data-part="indicator"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          width: tok('steps-indicator-size'),
          height: tok('steps-indicator-size'),
          borderRadius: tok('steps-indicator-radius'),
          background: tok(`steps-${status}-indicator-color-bg-default`),
          color: tok(`steps-${status}-indicator-color-fg-default`),
        }}
      >
        {status === 'completed' ? <Icon name="line/check-box" size={tok('steps-icon-size')} /> : <span aria-hidden="true" style={{ ...textStyle('label-12-600'), textAlign: 'center', whiteSpace: 'nowrap' }}>{number}</span>}
        <span style={visuallyHidden}>{`${number}단계 ${STATUS_TEXT[status]}`}</span>
      </span>
      {showConnector ? (
        <span
          data-part="connector"
          aria-hidden="true"
          style={{ flexShrink: 0, width: tok('steps-connector-size-width'), height: 0, borderTop: `${tok('steps-connector-border-width')} solid ${tok('steps-connector-color-border-default')}` }}
        />
      ) : null}
    </li>
  );
}

export const Steps = ds<HTMLOListElement, StepsProps>(function Steps({ total = 5, current = 2, children, className, style, ...aria }: StepsProps, ref) {
  const n = Math.max(1, Math.floor(total));
  const items = children ?? Array.from({ length: n }, (_, i) => <StepsItem key={i} number={i + 1} status={i + 1 < current ? 'completed' : i + 1 === current ? 'current' : 'upcoming'} showConnector={i < n - 1} />);
  return (
    <ol ref={ref} data-part="content" aria-label={aria['aria-label'] ?? '진행 단계'} className={className} style={{ display: 'inline-flex', alignItems: 'center', margin: 0, padding: 0, listStyle: 'none', ...style }}>
      {items}
    </ol>
  );
});

/** 포털 미리보기 · 슬롯 칸 (Figma content 슬롯 안 _Item/Steps/Step: status completed · current · upcoming) */
Steps.meta = {
  texts: {},
  slot: {
    item: '_Item/Steps/Step',
    controls: [
      { prop: 'total', name: 'Step 수', default: 5, options: [2, 3, 4, 5, 6, 7] },
      { prop: 'current', name: 'current', default: 2, options: (v: Record<string, unknown>) => Array.from({ length: Number(v.total) || 5 }, (_, i) => i + 1) },
    ],
  },
};
