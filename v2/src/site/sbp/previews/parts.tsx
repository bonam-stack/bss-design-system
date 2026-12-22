// 미리보기(상태 그림) 공통 부품: 상태 나열(States) · 디스크립션 번호(mk · Out · Pin · seq · gridCol) · 값 쌍(Pair) · 가운데 안내(Hint).
// 번호 규칙은 area.tsx 머리말을 따른다. 색 · 치수 · 글자는 tok()만 쓴다.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { tok } from '../../../ds';
import { Mock, N, Text, useCases } from '../kit';

/** 디스크립션 번호: true면 모두, 배열이면 그 번호만 N으로 감싸고 나머지는 그대로 (번호는 대표 상태 한 곳에만) */
export const mk = (on: boolean | string[]) => (k: string, el: ReactNode) => (on === true || (Array.isArray(on) && on.includes(k)) ? <N n={k}>{el}</N> : el);
export type Nf = ReturnType<typeof mk>;
export const off = mk(false);

/** 얇은 중립 구분선 */
export const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;
/** 폭: size-40 × n */
export const w = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 좌우 24 여백 (슬롯 안 패턴의 시작선) */
export const px24 = `0 ${tok('space-24')}`;
export const pad1224 = `${tok('space-12')} ${tok('space-24')}`;
export const tabs = (labels: string[]) => labels.map((label, i) => ({ value: String(i), label }));
/** 12칸 그리드 */
export const grid12: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' };

/** 상태 하나: 캡션("{번호}. {상태명} · {설명}") + 그림. 그림 위쪽 끝에 붙는 하위 번호 배지가 캡션을 가리지 않게 사이를 띄운다 */
export const State = ({ cap, children }: { cap: string; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-24'), minWidth: 0 }}>
    <Text size={12} weight={500} tone="muted">
      {cap}
    </Text>
    {children}
  </div>
);

/**
 * 상태 여러 개를 세로 나열. all이면 번호 '1'(블록 전체)을 모든 상태를 합친 영역에 붙인다.
 * 그 영역 왼쪽은 넓게 띄워 Out(왼쪽으로 내민 컴포넌트 번호 상자)의 배지가 앉을 자리를 둔다.
 */
export const States = ({ note, items, all }: { note: string; items: [string, ReactNode][]; all?: boolean }) => {
  const list = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-32'), padding: `${tok('space-12')} ${tok('space-12')} ${tok('space-12')} ${tok('space-40')}`, minWidth: 0 }}>
      {useCases(items).map(([cap, el]) => (
        <State key={cap} cap={cap}>
          {el}
        </State>
      ))}
    </div>
  );
  return <Mock note={note}>{all ? <N n="1">{list}</N> : list}</Mock>;
};

/** 컴포넌트 번호 상자 = 그 칸 그대로(2026-12-22: 번호를 켜면 큰 틀은 점선으로 보이므로 바깥으로 내밀지 않는다 — 내밀면 옆 칸 점선과 겹침).
 *  배지는 상자 윗선 위에 앉고, 왼쪽 위에 바로 붙은 동작 번호 배지와 겹치면 같은 윗선을 따라 오른쪽으로 비킨다(SbPatternPage NumMarks). far는 예전 호출 호환용 */
export const Out = ({ n, children, style }: { n: string; children: ReactNode; style?: CSSProperties; far?: boolean }) => (
  <div style={{ position: 'relative', minWidth: 0, ...style }}>
    {children}
    <N n={n}>
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }} />
    </N>
  </div>
);

export type Rect = { x: number; y: number; w: number; h: number };
/**
 * 번호 자리 하나: n 번호, sel 안쪽 요소 선택자, i 맞는 것 중 몇 번째(기본 0),
 * mode 'small' = 작은 요소(배지가 들어가게 상자를 위아래 space-6 · 좌우 space-8 넓힘), 'col' = 표 열(가로는 그 헤더 칸, 세로는 감싼 상자 전체)
 */
export type Mark = { n: string; sel: string; i?: number; mode?: 'small' | 'col' };
/**
 * DS 컴포넌트 안쪽 요소에 번호 붙이기 (overlay.tsx · table.tsx와 같은 방식): 감싼 상자 안에서 안쪽 요소의 자리를 재고,
 * 같은 자리에 투명 상자를 겹쳐 그 상자를 N으로 감싼다. DS 컴포넌트는 그대로 두고 번호 자리만 맞춘다. marks가 비면 재지 않는다.
 */
export function Pin({ marks, children, style }: { marks: Mark[]; children: ReactNode; style?: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<(Rect | null)[]>([]);
  const key = marks.map((m) => `${m.n}=${m.sel}=${m.i ?? 0}=${m.mode ?? ''}`).join('|');
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !marks.length) return;
    const place = () => {
      const base = el.getBoundingClientRect();
      setRects(
        marks.map(({ sel, i = 0, mode }) => {
          const t = el.querySelectorAll(sel)[i];
          if (!t) return null;
          const r = t.getBoundingClientRect();
          return mode === 'col' ? { x: r.left - base.left, y: 0, w: r.width, h: base.height } : { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
        }),
      );
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
    // marks는 key로 비교한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <div ref={root} style={{ position: 'relative', minWidth: 0, ...style }}>
      {children}
      {marks.map(({ n, mode }, i) => {
        const r = rects[i];
        const grow = mode === 'small' ? { boxSizing: 'content-box' as const, padding: `${tok('space-6')} ${tok('space-8')}`, margin: `calc(-1 * ${tok('space-6')}) calc(-1 * ${tok('space-8')})` } : null;
        return r ? (
          <N key={n} n={n}>
            <span aria-hidden="true" style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, ...grow, pointerEvents: 'none' }} />
          </N>
        ) : null;
      })}
    </div>
  );
}
/** n 번호 목록을 같은 선택자의 0, 1, 2 …번째 요소에 차례로 */
export const seq = (ns: string[], sel: string, mode?: Mark['mode']): Mark[] => ns.map((n, i) => ({ n, sel, i, mode }));
/** kit DataGrid의 i번째(1부터) 헤더 칸 = i번째 열 */
export const gridCol = (i: number) => `:scope > div > :nth-child(${i})`;

/** 한 줄 말줄임 글자 (마우스를 올리면 전체 문구) */
export const Ellipsis = ({ children, title, style }: { children: string; title?: boolean; style?: CSSProperties }) => (
  <span title={title ? children : undefined} style={{ display: 'flex', minWidth: 0 }}>
    <Text size={14} weight={500} style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...style }}>
      {children}
    </Text>
  </span>
);

/** 레이블-값 쌍 (읽기 전용 · 둘 다 한 줄, 값이 길면 말줄임 + 툴팁) */
export const Pair = ({ k, v }: { k: string; v: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), minWidth: 0, maxWidth: '100%' }}>
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
      {k}
    </Text>
    <Ellipsis title>{v}</Ellipsis>
  </div>
);

/** 가운데 안내 문구 (선택 대기 · 처리 대기 등) */
export const Hint = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), textAlign: 'center', minHeight: `calc(${tok('size-82')} * 2)`, ...style }}>
    <Text size={14} tone="faint">
      {children}
    </Text>
  </div>
);

/** 번호 '1'(블록 전체) 틀: 블록 둘레에 여백을 두고 그 틀에 '1'을 붙인다 (하위 번호 배지가 앉을 자리) */
export const Frame = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <N n="1">
    <div style={{ padding: `${tok('space-24')} ${tok('space-16')} ${tok('space-16')}`, ...style }}>{children}</div>
  </N>
);
