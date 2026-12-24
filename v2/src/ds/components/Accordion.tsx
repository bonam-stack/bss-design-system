// Accordion: 제목 줄(머리)을 눌러 내용을 펼치고 접는다. 머리는 실제 <button aria-expanded>다.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Accordion / Collapse › Accordion (8544:2786) · type 3 × size × listState 2, content 슬롯 · showDivider(아래 구분선, 기본 켬 · text에는 없음)
//        머리 _Item/Accordion/Header (9843:1138) · state 4, showFocus · showBadge · title
// 토큰: DS 컴포넌트 명세 accordion-basic · accordion-compact · accordion-text (공통 accordion-color-* · accordion-header-color-*)
import { useId, useState, useRef } from 'react';
import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';
import { FocusRing, Icon, motion, textStyle, tok, tokState, useInteraction, ds } from '../shared';
import { Inside, useFold } from '../parts/Presence';
import { Badge } from './Badge';
import { ContentPlaceholder } from './Modal';

export type AccordionListState = 'collapsed' | 'expanded';

export interface AccordionProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** basic 기본 · compact 좌우 여백 없음 · text 바탕 · 구분선 없는 글자형 */
  type?: 'basic' | 'compact' | 'text';
  /** basic: large · medium / compact · text: fixed (맞지 않는 값은 고쳐 그린다) */
  size?: 'large' | 'medium' | 'fixed';
  /** 펼침 상태. 주면 제어 컴포넌트 (onListStateChange로 새 값을 받는다) */
  listState?: AccordionListState;
  defaultListState?: AccordionListState;
  onListStateChange?: (listState: AccordionListState) => void;
  /** 머리 모양을 이 상태로 고정 (문서 예시용) */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
  showBadge?: boolean;
  /** 아래 구분선 (Figma divider, 칸 맨 아래에 겹쳐 높이는 그대로). basic · compact */
  showDivider?: boolean;
  title?: string;
  /** 배지 글자 (showBadge) */
  badgeLabel?: string;
  /** 머리를 열 수 없게 (state disabled와 같다) */
  disabled?: boolean;
  /** content 슬롯: 펼쳤을 때 보이는 내용 (비우면 Figma 예시 자리) */
  children?: ReactNode;
  /** 너비 (basic · compact 기본 Figma 400, text는 내용에 맞춤) */
  width?: string;
}

const TITLE = { 'basic-large': 'font-title-16-700', 'basic-medium': 'font-title-14-700', compact: 'font-label-14-600', text: 'font-label-14-400' };

export const Accordion = ds<HTMLDivElement, AccordionProps>(function Accordion({ type = 'basic', size = 'large', listState, defaultListState = 'collapsed', onListStateChange, state, showFocus = false, showBadge = false, showDivider = true, title = 'Title', badgeLabel = 'Badge', disabled, children, width, style, ...rest }: AccordionProps, ref) {
  const [inner, setInner] = useState<AccordionListState>(defaultListState);
  const value = listState ?? inner;
  const open = value === 'expanded';
  const it = useInteraction();
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const fold = useFold(panel, open);
  // 접히는 동안은 마지막으로 보이던 내용을 그대로 둔다 (쓰는 쪽이 접으면서 내용을 비워도 빈 자리가 접히지 않게)
  const held = useRef(children);
  if (open) held.current = children;
  const shown = open ? children : held.current;
  const off = disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const sz = type === 'basic' ? (size === 'medium' ? 'medium' : 'large') : 'fixed';
  const pre = type === 'basic' ? `accordion-basic-${sz}` : `accordion-${type}`;
  const fg = type === 'text' ? tokState('accordion-text-header-color-fg', look) : tokState('accordion-header-color-fg', look);
  const titleStyle = textStyle(type === 'basic' ? TITLE[`basic-${sz as 'large' | 'medium'}`] : TITLE[type]);
  const toggle = () => {
    if (off) return;
    const next: AccordionListState = open ? 'collapsed' : 'expanded';
    if (listState === undefined) setInner(next);
    onListStateChange?.(next);
  };

  const header: CSSProperties =
    type === 'text'
      ? { display: 'inline-flex', alignItems: 'center', gap: tok('accordion-text-header-space-gap'), background: 'transparent' }
      : {
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          width: '100%',
          height: tok(`${pre}-size-height`),
          padding: type === 'basic' ? `0 ${tok(`${pre}-space-padding-x`)}` : 0,
          gap: tok(type === 'basic' ? 'accordion-basic-header-space-gap' : 'accordion-compact-header-space-gap'),
          background: tokState('accordion-header-color-bg', look),
        };

  const content: CSSProperties | null =
    type === 'basic'
      ? { padding: `${tok('accordion-basic-space-gap')} ${tok(`${pre}-space-padding-x`)} ${tok(`${pre}-content-space-padding-bottom`)}` }
      : type === 'compact'
        ? { padding: `${tok('accordion-compact-space-gap')} 0 ${tok('accordion-compact-content-space-padding-bottom')}` }
        : null;

  return (
    <div
      data-part="root"
      ref={ref} {...rest}
      style={{
        display: type === 'text' ? 'inline-flex' : 'block',
        flexDirection: 'column',
        alignItems: 'flex-start',
        boxSizing: 'border-box',
        width: type === 'text' ? undefined : width ?? `calc(${tok('size-40')} * 10)`,
        background: type === 'text' ? undefined : tok('accordion-color-bg-default'),
        boxShadow: type === 'text' || !showDivider ? undefined : `inset 0 calc(-1 * ${tok('accordion-border-width')}) 0 ${tok('accordion-color-border-default')}`,
        ...style,
      }}
    >
      <button
        type="button"
        data-part="header"
        aria-expanded={open}
        aria-controls={`${id}-content`}
        disabled={off}
        onClick={toggle}
        {...it.pointer}
        {...it.focus}
        style={{
          position: 'relative',
          boxSizing: 'border-box',
          margin: 0,
          border: 0,
          outline: 'none',
          font: 'inherit',
          textAlign: 'left',
          color: fg,
          cursor: off ? 'not-allowed' : 'pointer',
          WebkitTapHighlightColor: 'transparent',
          transition: motion('state', 'background-color', 'color'),
          ...(type === 'text' ? { padding: 0 } : {}),
          ...header,
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: tok('accordion-title-space-gap'), minWidth: 0 }}>
          <span data-part="title" style={{ ...titleStyle, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
          {showBadge ? <span data-part="badge" style={{ display: 'flex' }}><Badge type="basic" tone="highlight" label={badgeLabel} /></span> : null}
        </span>
        {/* 꺾쇠는 아래쪽 하나를 펼침과 같은 시간 · 곡선(expand)으로 돌린다. 펼치면 위쪽을 보며 Figma chevron-up과 같은 모양이 된다 (바로 바뀌면 펼쳐지는 내용과 따로 놀아 보인다) */}
        <span data-part="icon" style={{ display: 'flex' }}><Icon name="line/chevron-down" size={tok(`${pre}-icon-size`)} color={fg} style={{ transform: open ? 'rotate(180deg)' : undefined, transition: `${motion('state', 'color')}, ${motion('expand', 'transform')}` }} /></span>
        {showFocus || it.focusVisible ? <FocusRing radius={tok('focus-ring-radius')} /> : null}
      </button>
      {fold.mounted && content ? (
        // 펼침 · 접힘은 높이와 내용 투명도가 같은 곡선(expand)으로 움직인다 (Figma 모션 가이드: 인라인 섹션 펼침)
        <div ref={panel} data-part="panel" style={fold.outer}>
          <div style={fold.inner}>
            <div id={`${id}-content`} data-part="content" role="region" style={{ boxSizing: 'border-box', width: '100%', ...content }}>
              <Inside p={fold}>{shown ?? <ContentPlaceholder style={{ padding: tok('space-12') }} />}</Inside>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
});

Accordion.meta = { texts: { title: 'Title', badgeLabel: 'Badge' } };
