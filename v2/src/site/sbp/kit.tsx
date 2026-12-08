// SB라이브러리 › 블록 › 등록 UI 패턴 미리보기의 공통 틀.
// 미리보기는 DS 컴포넌트(src/ds)로만 그리고, 컴포넌트가 없는 자리(카드 · 값 쌍 · 자리표시)는 여기 틀로 그린다.
// 틀의 색 · 간격 · 글자도 DS 토큰(tok · font)만 쓴다.
import { createContext, useContext, useLayoutEffect } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { GridCell, GridHeader, GridRowHeader, GridNumber, GridText, tok, font } from '../../ds';
import { textStyle } from '../../ds/shared';
import type { CheckboxSelection } from '../../ds';

type Gap = 0 | 2 | 4 | 6 | 8 | 10 | 12 | 14 | 16 | 20 | 24 | 32 | 40;
const sp = (g?: Gap) => (g === undefined ? undefined : tok(`space-${g}`));
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;

/** 케이스별 보기: 페이지가 정한 보기 방식(전체 나열 · 하나씩)과 고른 케이스. 미리보기는 자기 케이스 캡션 목록을 알려 준다 */
export const CaseCtx = createContext<{ one: boolean; sel: number; setCaps: (caps: string[]) => void }>({ one: false, sel: 0, setCaps: () => {} });

/** 상태(케이스) 목록에서 지금 보여 줄 것: 전체 나열이면 모두, 하나씩 보기면 고른 것 하나 */
export function useCases<T>(items: [string, T][]): [string, T][] {
  const { one, sel, setCaps } = useContext(CaseCtx);
  const key = items.map(([c]) => c).join('\n');
  useLayoutEffect(() => {
    setCaps(key ? key.split('\n') : []);
    return () => setCaps([]);
  }, [key, setCaps]);
  return one && items.length > 1 ? [items[Math.min(sel, items.length - 1)]] : items;
}

/** 디스크립션 번호 자리: 감싼 영역에 번호(1 · 1-1 …)를 붙인다. 페이지가 영역 위치를 재서 번호 배지를 겹쳐 그린다 (레이아웃에는 영향 없음) */
export function N({ n, children }: { n: string; children: ReactNode }) {
  return (
    <span data-sbp-n={n} style={{ display: 'contents' }}>
      {children}
    </span>
  );
}

/** 미리보기 한 장: 그림 + 아래 설명 한 줄 */
export function Mock({ note, children, maxWidth }: { note?: ReactNode; children: ReactNode; maxWidth?: string }) {
  return (
    <div className="sbp-mock">
      <div className="sbp-mock-body" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), maxWidth }}>
        {children}
      </div>
      {note ? <p className="sbp-mock-note">{note}</p> : null}
    </div>
  );
}

/** 테두리 카드 (tone faint = 옅은 회색 바탕 · 조회조건 등) */
export function Card({ children, pad = 16, tone = 'base', style, dashed }: { children?: ReactNode; pad?: Gap; tone?: 'base' | 'faint'; style?: CSSProperties; dashed?: boolean }) {
  return (
    <div
      style={{
        border: dashed ? `${tok('border-width-1')} dashed ${tok('color-border-neutral-strong')}` : line,
        borderRadius: tok('radius-8'),
        background: tok(tone === 'faint' ? 'color-bg-neutral-faint' : 'color-bg-base'),
        padding: sp(pad),
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** 가로 줄 */
export function Row({ children, gap = 8, wrap, align = 'center', justify, style }: { children?: ReactNode; gap?: Gap; wrap?: boolean; align?: CSSProperties['alignItems']; justify?: CSSProperties['justifyContent']; style?: CSSProperties }) {
  return <div style={{ display: 'flex', alignItems: align, justifyContent: justify, gap: sp(gap), flexWrap: wrap ? 'wrap' : undefined, minWidth: 0, ...style }}>{children}</div>;
}

/** 세로 쌓기 */
export function Stack({ children, gap = 8, align, style }: { children?: ReactNode; gap?: Gap; align?: CSSProperties['alignItems']; style?: CSSProperties }) {
  return <div style={{ display: 'flex', flexDirection: 'column', alignItems: align, gap: sp(gap), minWidth: 0, ...style }}>{children}</div>;
}

/** 남는 폭 채우기 (오른쪽 정렬용) */
export const Grow = () => <span style={{ flex: '1 1 0' }} />;

/** 다른 패턴 · 내용이 들어갈 자리 (점선 상자 + 이름) */
export function Slot({ children, h, style }: { children?: ReactNode; h?: 'small' | 'medium' | 'large'; style?: CSSProperties }) {
  const pad = h === 'large' ? 'space-40' : h === 'medium' ? 'space-24' : 'space-12';
  return (
    <div
      style={{
        border: `${tok('border-width-1')} dashed ${tok('color-border-neutral-strong')}`,
        borderRadius: tok('radius-6'),
        background: tok('color-bg-neutral-faint'),
        padding: `${tok(pad)} ${tok('space-12')}`,
        textAlign: 'center',
        color: tok('color-fg-neutral-faint'),
        ...font('caption', 12, 400),
        minWidth: 0,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** 글자 (tone muted = 보조 글자) */
export function Text({ children, size = 14, weight = 400, tone = 'strong', style }: { children?: ReactNode; size?: 12 | 14 | 16; weight?: 400 | 500 | 600; tone?: 'strong' | 'muted' | 'faint' | 'brand' | 'danger'; style?: CSSProperties }) {
  const color = { strong: 'color-fg-neutral-strong-default', muted: 'color-fg-neutral-muted-default', faint: 'color-fg-neutral-faint', brand: 'color-fg-brand-strong-default', danger: 'color-fg-danger-strong' }[tone];
  // 글자 스타일 토큰: label-12/14/16 × 400/500/600은 모두 있다 (body · caption은 굵기가 빠진 것이 있어 쓰지 않는다)
  return <span style={{ ...textStyle(`label-${size}-${weight}`), color: tok(color), minWidth: 0, ...style }}>{children}</span>;
}

/** 이름 · 값 한 쌍 (읽기 전용 정보) */
export function DataItem({ k, v, dir = 'row' }: { k: ReactNode; v: ReactNode; dir?: 'row' | 'column' }) {
  return (
    <div style={{ display: 'flex', flexDirection: dir, alignItems: dir === 'row' ? 'center' : 'flex-start', gap: tok(dir === 'row' ? 'space-8' : 'space-4'), minWidth: 0 }}>
      <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>{k}</Text>
      <Text size={14} weight={500}>{v}</Text>
    </div>
  );
}

/** 위 · 아래 구분선이 있는 띠 (상태바 · 액션 줄) */
export function Bar({ children, top = true, bottom, pad = 12, style }: { children?: ReactNode; top?: boolean; bottom?: boolean; pad?: Gap; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), padding: `${sp(pad)} ${tok('space-16')}`, borderTop: top ? line : undefined, borderBottom: bottom ? line : undefined, minWidth: 0, ...style }}>
      {children}
    </div>
  );
}

/** 세로 구분선 */
export const VLine = () => <span style={{ alignSelf: 'stretch', width: tok('border-width-1'), background: tok('color-border-neutral-muted') }} />;

// ---------- 표 (GridHeader · GridCell · GridRowHeader) ----------

export interface Col {
  label: string;
  align?: 'left' | 'center' | 'right';
  sort?: boolean;
  /** CSS grid 열 너비 (기본 1fr) */
  w?: string;
}
/** 칸 값: 글자는 GridText, '#'로 시작하면 GridNumber, 그 밖의 노드는 그대로 */
export type CellValue = string | ReactNode;

function cell(v: CellValue, align: Col['align']) {
  if (typeof v === 'string') return v.startsWith('#') ? <GridNumber value={v.slice(1)} /> : <GridText text={v} align={align} />;
  return v;
}

/**
 * 그리드 표. select: 맨 앞 체크박스 열 (selected = 선택된 행 번호들).
 * rowState: 행별 상태 (selected 등), active: 활성 행 { 행 번호: 'edit' | 'view' … }.
 */
export function DataGrid({
  cols,
  rows,
  select,
  selected = [],
  active = {},
  total,
  style,
}: {
  cols: Col[];
  rows: CellValue[][];
  select?: boolean;
  selected?: number[];
  active?: Record<number, 'new' | 'edit' | 'view' | 'search' | 'delete'>;
  /** 합계 행 값 (cols와 같은 길이, 첫 칸은 이름) */
  total?: string[];
  style?: CSSProperties;
}) {
  const tmpl = [select ? tok('size-44') : null, ...cols.map((c) => c.w || 'minmax(0, 1fr)')].filter(Boolean).join(' ');
  const allSel: CheckboxSelection = selected.length === 0 ? 'unchecked' : selected.length === rows.length ? 'checked' : 'indeterminate';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: tmpl, minWidth: 0, overflow: 'hidden', ...style }}>
      {select ? <GridHeader content="checkbox" align="center" selection={allSel} width="100%" /> : null}
      {cols.map((c, i) => (
        <GridHeader key={i} label={c.label} align={c.align} showSort={!!c.sort} showLeadingSpace={c.align !== 'right'} showTrailingSpace={c.align === 'right'} width="100%" />
      ))}
      {rows.map((r, ri) => {
        const st = selected.includes(ri) ? 'selected' : 'default';
        return [
          select ? <GridRowHeader key={`h${ri}`} type="checkbox" state={st} active={active[ri]} selection={selected.includes(ri) ? 'checked' : 'unchecked'} width="100%" /> : null,
          ...r.map((v, ci) => (
            <GridCell key={`${ri}-${ci}`} align={cols[ci]?.align} state={st} active={active[ri]} showLeadingSpace={cols[ci]?.align !== 'right'} showTrailingSpace={cols[ci]?.align === 'right'} width="100%">
              {cell(v, cols[ci]?.align)}
            </GridCell>
          )),
        ];
      })}
      {total
        ? [
            select ? <GridRowHeader key="th" type="total" label="" showSecondLabel={false} width="100%" /> : null,
            ...total.map((v, i) => (i === 0 && !select ? <GridRowHeader key="t0" type="total" label={v} showSecondLabel={false} width="100%" /> : <GridCell key={`t${i}`} type="total" value={v} width="100%" />)),
          ]
        : null}
    </div>
  );
}

/** 오버레이 미리보기 자리: 옅은 딤 바탕 위 가운데 (Modal · Dialog · Alert는 showBackdrop 대신 이것으로 자리를 잡는다) */
export function Stage({ children, align = 'center', h, style }: { children?: ReactNode; align?: 'center' | 'end' | 'start'; h?: string; style?: CSSProperties }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: align === 'center' ? 'center' : align === 'end' ? 'flex-end' : 'flex-start',
        justifyContent: align === 'end' ? 'flex-end' : 'center',
        padding: tok('space-24'),
        borderRadius: tok('radius-8'),
        background: tok('color-bg-backdrop'),
        minHeight: h,
        overflow: 'hidden',
        ...style,
      }}
    >
      {children}
    </div>
  );
}
