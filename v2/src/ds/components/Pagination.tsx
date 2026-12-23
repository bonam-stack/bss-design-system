// Pagination: 목록 · 표 아래에서 쪽을 넘긴다. 처음 · 이전 · 쪽 번호(… 줄임) · 다음 · 마지막.
// Figma: BSS DS Library v2.0.1 ❖ Pagination (pageItems 슬롯 · showBoundaryControls,
//   내부 _Item/Pagination/Control: direction first · previous · next · last × state, _Item/Pagination/Page: type number · ellipsis × selection × state)
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { FocusRing, Icon, motion, textStyle, tok, tokState, useInteraction, ds } from '../shared';

export interface PaginationProps {
  /** 처음 · 마지막 쪽 버튼 */
  showBoundaryControls?: boolean;
  /** 지금 쪽 (1부터). 주면 제어 컴포넌트 */
  page?: number;
  defaultPage?: number;
  /** 전체 쪽 수 */
  total?: number;
  onPageChange?: (page: number) => void;
  /** Figma pageItems 슬롯: 쪽 번호를 직접 넣을 때 */
  children?: ReactNode;
  'aria-label'?: string;
  className?: string;
  style?: CSSProperties;
}

type Look = 'default' | 'hover' | 'pressed' | 'disabled';
const look = (off: boolean | undefined, it: ReturnType<typeof useInteraction>): Look => (off ? 'disabled' : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default');

const ICON = { first: 'line/first-page', previous: 'line/chevron-left', next: 'line/chevron-right', last: 'line/last-page' } as const;
const LABEL = { first: '처음 쪽', previous: '이전 쪽', next: '다음 쪽', last: '마지막 쪽' } as const;

/** Figma _Item/Pagination/Control */
function Control({ direction, disabled, onClick }: { direction: keyof typeof ICON; disabled?: boolean; onClick: () => void }) {
  const it = useInteraction();
  const l = look(disabled, it);
  return (
    <button
      type="button"
      data-part="control"
      aria-label={LABEL[direction]}
      disabled={disabled}
      onClick={onClick}
      {...it.pointer}
      {...it.focus}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: tok('pagination-size-height'),
        height: tok('pagination-size-height'),
        margin: 0,
        padding: 0,
        border: 0,
        outline: 'none',
        borderRadius: tok('pagination-radius'),
        background: tokState('pagination-color-bg', l),
        color: tokState('pagination-color-fg', l),
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: motion('state', 'background-color', 'color'),
      }}
    >
      <Icon name={ICON[direction]} size={tok('pagination-icon-size')} />
      {it.focusVisible ? <FocusRing radius={tok('pagination-focus-ring-radius')} /> : null}
    </button>
  );
}

/** Figma _Item/Pagination/Page (type=number) */
export function PaginationPage({ page, selected, onSelect }: { page: number; selected?: boolean; onSelect?: (page: number) => void }) {
  const it = useInteraction();
  const l = look(false, it);
  return (
    <button
      type="button"
      data-part="page"
      aria-current={selected ? 'page' : undefined}
      aria-label={`${page}쪽`}
      onClick={() => onSelect?.(page)}
      {...it.pointer}
      {...it.focus}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        height: tok('pagination-size-height'),
        minWidth: tok('pagination-size-min-width'),
        margin: 0,
        padding: `0 ${tok('pagination-space-padding-x')}`,
        border: 0,
        outline: 'none',
        borderRadius: tok('pagination-radius'),
        background: selected ? tokState('pagination-current-color-bg', l) : tokState('pagination-color-bg', l),
        color: selected ? tok('pagination-current-color-fg-default') : tokState('pagination-color-fg', l),
        cursor: 'pointer',
        transition: motion('state', 'background-color', 'color'),
      }}
    >
      <span style={{ ...textStyle('label-13-500'), whiteSpace: 'nowrap', textAlign: 'center' }}>{page}</span>
      {it.focusVisible ? <FocusRing radius={tok('pagination-focus-ring-radius')} /> : null}
    </button>
  );
}

/** Figma _Item/Pagination/Page (type=ellipsis): 건너뛴 쪽 */
function Ellipsis() {
  return (
    <span data-part="ellipsis" aria-hidden="true" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: tok('pagination-size-height'), height: tok('pagination-size-height'), color: tok('pagination-color-fg-default') }}>
      <Icon name="filled/more-horizontal" size={tok('pagination-icon-size')} />
    </span>
  );
}

/** 보일 쪽 번호: 쪽이 많으면 처음 · 끝을 남기고 가운데를 …으로 줄인다 (번호 칸 9개 + … + 끝 = Figma 기본 1~9 … 100) */
export function pageWindow(page: number, total: number): (number | '…')[] {
  if (total <= 11) return Array.from({ length: total }, (_, i) => i + 1);
  if (page <= 5) return [...Array.from({ length: 9 }, (_, i) => i + 1), '…', total];
  if (page >= total - 4) return [1, '…', ...Array.from({ length: 9 }, (_, i) => total - 8 + i)];
  return [1, '…', ...Array.from({ length: 7 }, (_, i) => page - 3 + i), '…', total];
}

export const Pagination = ds<HTMLElement, PaginationProps>(function Pagination({ showBoundaryControls = true, page, defaultPage = 1, total = 100, onPageChange, children, className, style, ...aria }: PaginationProps, ref) {
  const [inner, setInner] = useState(defaultPage);
  const last = Math.max(1, Math.floor(total));
  const current = Math.min(Math.max(1, page ?? inner), last);
  const go = (p: number) => {
    const next = Math.min(Math.max(1, p), last);
    if (next === current) return;
    if (page === undefined) setInner(next);
    onPageChange?.(next);
  };
  return (
    <nav ref={ref} aria-label={aria['aria-label'] ?? '쪽 이동'} className={className} style={{ display: 'inline-flex', alignItems: 'flex-start', justifyContent: 'center', gap: tok('pagination-group-space-gap'), padding: `${tok('pagination-group-space-padding-y')} ${tok('pagination-group-space-padding-x')}`, ...style }}>
      {showBoundaryControls ? <Control direction="first" disabled={current === 1} onClick={() => go(1)} /> : null}
      <Control direction="previous" disabled={current === 1} onClick={() => go(current - 1)} />
      <div data-part="pageItems" style={{ display: 'flex', alignItems: 'center', gap: tok('pagination-group-space-gap') }}>
        {children ?? pageWindow(current, last).map((p, i) => (p === '…' ? <Ellipsis key={`e${i}`} /> : <PaginationPage key={p} page={p} selected={p === current} onSelect={go} />))}
      </div>
      <Control direction="next" disabled={current === last} onClick={() => go(current + 1)} />
      {showBoundaryControls ? <Control direction="last" disabled={current === last} onClick={() => go(last)} /> : null}
    </nav>
  );
});

Pagination.meta = { texts: {} };
