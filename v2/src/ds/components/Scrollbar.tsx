// Scrollbar: 영역을 넘치는 내용을 위아래 · 좌우로 옮겨 보는 스크롤 막대. 막대(thumb)에 hover · pressed 상태가 있다.
// Figma: BSS_DS_Library_Component_v2.0 ❖ Scrollbar › Scrollbar (5815:140) · direction 2 × size 2 × state 3
// 토큰: DS 컴포넌트 명세 scrollbar (길 두께는 막대 두께의 2배: large 12 · medium 8)
import type { CSSProperties, HTMLAttributes } from 'react';
import { motion, tok, tokState, useInteraction, ds } from '../shared';

export interface ScrollbarProps extends HTMLAttributes<HTMLDivElement> {
  direction?: 'horizontal' | 'vertical';
  size?: 'large' | 'medium';
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: 'default' | 'hover' | 'pressed';
  /** 길(track) 길이. 기본 Figma 200. 자리를 채우려면 '100%' (또는 겹쳐 놓을 때 'auto') */
  length?: string;
  /** 막대 길이 (길 안쪽 대비 %, 보이는 비율). 기본은 Figma 예시 막대 */
  thumbRatio?: number;
  /** 막대 위치 (0~100, 스크롤 위치) */
  position?: number;
}

/** 내용 영역 오른쪽에 겹쳐 놓는 세로 스크롤바 자리 (부모는 position: relative). length="auto"와 함께 쓴다 (SidePanel · ViewerModal) */
export const scrollbarOverlay: CSSProperties = { position: 'absolute', top: 0, right: 0, bottom: 0, pointerEvents: 'none' };

/** 막대 길이 기본값: Figma 예시 막대 (길 안쪽 대비 %, 가로 large 160 · medium 120 · 세로 large 100 · medium 60) */
const THUMB = { horizontal: { large: 85.1, medium: 61.2 }, vertical: { large: 53.2, medium: 30.6 } };
/** Figma 기본 길이 200 */
const DEFAULT_LENGTH = `calc(${tok('size-40')} * 5)`;

export const Scrollbar = ds<HTMLDivElement, ScrollbarProps>(function Scrollbar({ direction = 'horizontal', size = 'large', state, length, thumbRatio, position = 0, style, ...rest }: ScrollbarProps, ref) {
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const look = state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const h = direction === 'horizontal';
  const thick = tok(`scrollbar-${size}-size`);
  const pad = tok(h ? `scrollbar-${size}-space-padding-x` : `scrollbar-${size}-space-padding-y`);
  const ratio = Math.max(0, Math.min(100, thumbRatio ?? THUMB[direction][size]));
  const offset = ((100 - ratio) * Math.max(0, Math.min(100, position))) / 100;

  return (
    <div
      aria-hidden="true"
      data-part="root"
      ref={ref} {...rest}
      {...it.pointer}
      style={{
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: h ? length ?? DEFAULT_LENGTH : `calc(${thick} * 2)`,
        height: h ? `calc(${thick} * 2)` : length ?? DEFAULT_LENGTH,
        padding: h ? `0 ${pad}` : `${pad} 0`,
        background: tok('scrollbar-track-color-bg-default'),
        ...style,
      }}
    >
      <div style={{ position: 'relative', width: h ? '100%' : thick, height: h ? thick : '100%' }}>
        <div
          data-part="thumb"
          style={{
            position: 'absolute',
            ...(h ? { left: `${offset}%`, top: 0, bottom: 0, width: `${ratio}%` } : { top: `${offset}%`, left: 0, right: 0, height: `${ratio}%` }),
            borderRadius: tok('scrollbar-thumb-radius'),
            background: tokState('scrollbar-thumb-color-bg', look),
            transition: motion('state', 'background-color'),
          }}
        />
      </div>
    </div>
  );
});

Scrollbar.meta = { texts: {} };
