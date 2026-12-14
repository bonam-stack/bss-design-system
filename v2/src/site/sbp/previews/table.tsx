// 등록 UI 패턴 미리보기 · 테이블 · 스테이터스 바 (DS 컴포넌트 + sbp/kit 틀)
// 디스크립션 번호(1 · 1-1 …)는 kit의 N으로 감싸 붙인다. 같은 그림이 여러 상태에 나오면 대표 상태 한 곳에만 붙인다.
// 표 안의 열 · 행은 Area(CSS grid 영역에 겹친 투명 상자)로, DS 컴포넌트 안쪽 요소(정렬 · 필수 표시 · 정보 버튼 등)는 Pin으로 그 자리를 재어 번호를 붙인다.
// 표 블록 번호: 보이는 컬럼마다 하나씩 왼쪽 → 오른쪽으로 1-1, 1-2 …(열 전체 = 헤더 칸 + 본문 칸), 컬럼이 아닌 요소(헤더 정렬 · 집계 행 · 확장 영역 · 버튼)는 그 뒤에 잇는다.
// 3단 번호(1-n-1 …)는 부품 안에서 동작이 있는 하위 요소(체크박스 · 행 액션 버튼 · 입력란 · 페이지 이동 버튼 · 링크)에만 붙이고, 동작 없는 글자 · 구분선은 상위 번호 본문에 둔다.
import { Fragment, isValidElement, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import {
  Badge,
  Button,
  Divider,
  GridCell,
  GridHeader,
  GridNumber,
  GridRowHeader,
  GridText,
  LookupField,
  Pagination,
  PaginationPage,
  Scrollbar,
  Select,
  Skeleton,
  TableCell,
  TableCellText,
  TableHeader,
  TextField,
  Tooltip,
  tok,
} from '../../../ds';
import type { CheckboxSelection, GridCellProps } from '../../../ds';
import type { BadgeTone } from '../../../ds/components/Badge';
import { Card, Mock, N, Row, Slot, Stack, Text, useCases, useTableEdge } from '../kit';

// ---------- 공통 도우미 (overlay.tsx와 같은 방식) ----------

/** 디스크립션 번호: true면 모두, 배열이면 그 번호만 N으로 감싸고 나머지는 그대로 (번호는 대표 상태 한 곳에만) */
const mk = (on: boolean | string[]) => (k: string, el: ReactNode) => (on === true || (Array.isArray(on) && on.includes(k)) ? <N n={k}>{el}</N> : el);
/** 이 상태에 붙일 번호인지 */
const has = (on: boolean | string[], k: string) => on === true || (Array.isArray(on) && on.includes(k));

/** 상태 하나: 캡션("{번호}. {상태명} · {설명}") + 그림. 그림 위쪽 끝에 붙는 하위 번호 배지가 캡션을 가리지 않게 사이를 띄운다 */
const State = ({ cap, children }: { cap: string; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-20'), minWidth: 0 }}>
    <Text size={12} weight={500} tone="muted">
      {cap}
    </Text>
    {children}
  </div>
);

/**
 * 상태 여러 개를 세로 나열하고 번호 '1'(블록 전체)을 모든 상태를 합친 영역(둘레 여백 포함)에 붙인다.
 * 표 안 행 번호(Area out)는 배지가 표 왼쪽 바깥에 앉으므로 왼쪽 여백을 조금 더 둔다.
 */
const States = ({ note, items }: { note: string; items: [string, ReactNode][] }) => (
  <Mock note={note}>
    <N n="1">
      <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-24'), padding: `${tok('space-12')} ${tok('space-12')} ${tok('space-12')} ${tok('space-24')}`, minWidth: 0 }}>
        {useCases(items).map(([cap, el]) => (
          <State key={cap} cap={cap}>
            {el}
          </State>
        ))}
      </div>
    </N>
  </Mock>
);

type Rect = { x: number; y: number; w: number; h: number };
/**
 * [번호, 안쪽 요소 선택자, 작은 요소면 true(번호 배지가 들어가게 상자를 위아래 space-6 · 좌우 space-8 넓힌다)
 *  · 'sort'면 헤더 정렬 버튼(상자는 버튼 자리 그대로, 4글자 배지가 한 줄로 들어가게 너비만 size-40 이상 · 헤더 제목 글자에 테두리가 걸리지 않게)
 *  · 'up'이면 상자를 위로 space-24 늘려 배지를 한 줄 위에 앉힌다(나란한 작은 버튼의 배지가 서로 겹치지 않게 번갈아 올린다),
 *  선택자에 맞는 요소 중 몇 번째(0부터, 기본 0)]
 */
type Mark = [string, string, (boolean | 'sort' | 'up')?, number?];
/**
 * DS 컴포넌트 안쪽 요소에 번호 붙이기: 감싼 상자 안에서 안쪽 요소(CSS 선택자, 처음 맞는 것)의 자리를 재고,
 * 같은 자리에 투명 상자를 겹쳐 그 상자를 N으로 감싼다 (작은 버튼 · 표시는 번호 배지가 들어가게 넓힌다).
 * DS 컴포넌트는 그대로 두고 번호 자리만 맞춘다. marks가 비면 재지 않는다.
 */
function Pin({ marks, children, style }: { marks: Mark[]; children: ReactNode; style?: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<(Rect | null)[]>([]);
  const key = marks.map((m) => m.join('=')).join('|');
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !marks.length) return;
    const place = () => {
      const base = el.getBoundingClientRect();
      setRects(
        marks.map(([, sel, , idx]) => {
          const t = el.querySelectorAll(sel)[idx ?? 0];
          if (!t) return null;
          const r = t.getBoundingClientRect();
          return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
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
      {marks.map(([n, , small], i) => {
        const r = rects[i];
        // 작은 표시(필수 별표 · 정보 버튼)는 배지(3글자)가 한 줄로 들어가게 가로를 조금 더 넓힌다
        const grow = small === 'sort' ? { minWidth: tok('size-40') } : small === 'up' ? { boxSizing: 'content-box' as const, minWidth: tok('size-44'), paddingTop: tok('space-24'), marginTop: `calc(-1 * ${tok('space-24')})` } : small ? { boxSizing: 'content-box' as const, minWidth: tok('size-28'), padding: `${tok('space-6')} ${tok('space-8')}`, margin: `calc(-1 * ${tok('space-6')}) calc(-1 * ${tok('space-8')})` } : null;
        return r ? (
          <N key={n} n={n}>
            <span aria-hidden="true" style={{ position: 'absolute', left: r.x, top: r.y, width: r.w, height: r.h, ...grow, pointerEvents: 'none' }} />
          </N>
        ) : null;
      })}
    </div>
  );
}

/**
 * 표(CSS grid) 안 열 · 행 영역에 번호: 절대 위치 자식은 자동 배치에 끼지 않고 지정한 칸 영역(col · row, 1부터)을 기준 상자로 삼는다.
 * out: 표 가운데 행이면 번호 배지가 윗행 글자를 가리지 않게 상자 왼쪽을 표 바깥(space-16)으로 늘려 배지를 표 왼쪽 바깥에 앉힌다.
 * 'far'면 size-48만큼 늘려 배지(3단 번호)가 표 왼쪽 바깥에 통째로 앉는다 (같은 줄의 컬럼 번호 배지와 겹치지 않게).
 */
const Area = ({ n, col, row, out }: { n: string; col: string; row: string; out?: boolean | 'far' }) => (
  <N n={n}>
    <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: out ? `calc(-1 * ${tok(out === 'far' ? 'size-48' : 'space-16')})` : 0, gridColumn: span(col), gridRow: span(row), pointerEvents: 'none' }} />
  </N>
);
/** 작은 버튼의 번호 상자를 오른쪽으로 size-32 넓힌다 (레이아웃은 그대로): 상자 폭에 갇힌 3단 번호 배지가 줄바꿈되지 않게 */
const Roomy = ({ children }: { children: ReactNode }) => (
  <span style={{ display: 'inline-flex', paddingRight: tok('size-32'), marginRight: `calc(-1 * ${tok('size-32')})` }}>{children}</span>
);
/** 번호 상자만 왼쪽으로 space-40 넓힌다 (레이아웃은 그대로): 배지가 바로 위 제목 글자를 가리지 않게 왼쪽 여백에 앉힌다 */
const Wide = ({ children }: { children: ReactNode }) => (
  <div style={{ paddingLeft: tok('space-40'), marginLeft: `calc(-1 * ${tok('space-40')})` }}>{children}</div>
);
/** 절대 위치 grid 자식은 끝 줄을 안 주면 표 끝까지 늘어나므로 한 칸이면 'span 1'을 붙인다 */
const span = (v: string) => (v.includes('/') ? v : `${v} / span 1`);

/** 컬럼 번호: ns[i]는 왼쪽에서 i+1번째 열의 번호(빈 값은 번호 없음), 상자는 그 열의 헤더 칸 + 본문 칸 전체(rows로 줄 범위를 바꿀 수 있다) */
const ColMarks = ({ ns, rows = '1 / -1' }: { ns: string[]; rows?: string }) => (
  <>
    {ns.map((n, i) => (n ? <Area key={n} n={n} col={String(i + 1)} row={rows} /> : null))}
  </>
);

// ---------- 표 조각 (GridHeader · GridCell · GridRowHeader를 CSS grid에 직접 배치) ----------

type Align = 'left' | 'center' | 'right';
type CellState = GridCellProps['state'];
type Active = GridCellProps['active'];

/** 열 너비: size-40 배수 */
const W = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 남는 폭 */
const FR = 'minmax(0, 1fr)';

/** 열 정의: w 열 너비(기본 남는 폭), trend면 '+' · '-'로 시작하는 숫자에 증감 색 */
interface Col {
  label: string;
  align?: Align;
  sort?: boolean;
  info?: boolean;
  w?: string;
  trend?: boolean;
  /** 헤더 칸을 직접 (체크박스 헤더 등) */
  head?: ReactNode;
}
/** 행: cells 값(글자 · '#숫자' · 노드 · GridCell/GridRowHeader는 그대로), state · active 행 전체 상태, strong 숫자 굵게, strike 읽기 값 취소선 */
interface RowDef {
  cells: ReactNode[];
  state?: CellState;
  active?: Active;
  strong?: boolean;
  strike?: boolean;
  /** 행을 흐리게 (삭제 예정 행) */
  dim?: boolean;
  invalid?: number[];
  /** 퀵 액션 자리를 재는 행 (첫 칸에 data-qa-row) */
  qa?: boolean;
}

const isCell = (v: ReactNode) => isValidElement(v) && (v.type === GridCell || v.type === GridRowHeader);

/**
 * 그리드 표 한 벌. 맨 왼쪽 열 앞쪽 여백 · 맨 오른쪽 열 뒤쪽 여백은 스펙대로 그 열에만 켠다.
 * marks: Area 등 번호 상자 (grid 안에 겹친다), extra: 행 사이에 끼우는 전체 폭 줄 { 행 번호(0부터) 뒤: 노드 }
 */
function Table({ cols, rows, marks, extra, style }: { cols: Col[]; rows: RowDef[]; marks?: ReactNode; extra?: Record<number, ReactNode>; style?: CSSProperties }) {
  const last = cols.length - 1;
  const cell = (v: ReactNode, ci: number, r: RowDef) => {
    if (isCell(v)) return r.dim ? <div style={{ display: 'flex', opacity: 0.5 }}>{v}</div> : v;
    const c = cols[ci];
    const align = c.align ?? 'left';
    let body: ReactNode = v;
    if (typeof v === 'string') {
      if (v.startsWith('#')) {
        const num = v.slice(1);
        const trend = c.trend ? (num.startsWith('+') ? 'positive' : num.startsWith('-') && num !== '-' ? 'negative' : 'none') : 'none';
        body = <GridNumber value={num} trend={trend} emphasis={r.strong && ci === last ? 'strong' : 'default'} />;
      } else body = <GridText text={v} align={align} style={r.strike ? { textDecoration: 'line-through' } : undefined} />;
    }
    return (
      <GridCell
        align={align}
        state={r.state}
        active={r.active}
        invalid={r.invalid?.includes(ci)}
        showLeadingSpace={ci === 0}
        showTrailingSpace={ci === last}
        width="100%"
        style={r.dim ? { opacity: 0.5 } : undefined}
        {...(r.qa && ci === 0 ? { 'data-qa-row': '' } : {})}
      >
        {body}
      </GridCell>
    );
  };
  // 행 수를 명시해 둔다: Area의 row '1 / -1'(마지막 줄까지)이 자동 생성 행에서도 맞게
  const lines = 1 + rows.length + Object.keys(extra ?? {}).length;
  const [edgeRef, edge] = useTableEdge();
  return (
    <div ref={edgeRef} style={{ position: 'relative', display: 'grid', gridTemplateColumns: cols.map((c) => c.w ?? FR).join(' '), gridTemplateRows: `repeat(${lines}, auto)`, minWidth: 0, ...edge, ...style }}>
      {cols.map((c, i) => (
        <Fragment key={`h${i}`}>{c.head ?? <GridHeader data-col={c.label} label={c.label} align={c.align ?? 'left'} showSort={!!c.sort} showInfo={!!c.info} showLeadingSpace={i === 0} showTrailingSpace={i === last} width="100%" />}</Fragment>
      ))}
      {rows.map((r, ri) => (
        <Fragment key={ri}>
          {r.cells.map((v, ci) => (
            <Fragment key={ci}>{cell(v, ci, r)}</Fragment>
          ))}
          {extra?.[ri] ?? null}
        </Fragment>
      ))}
      {marks}
    </div>
  );
}

/** 상태 배지 (basic · fixed · strong) */
const st = (label: string, tone: BadgeTone) => <Badge type="basic" tone={tone} size="fixed" emphasis="strong" label={label} showLeadingIcon={false} />;
/** 상태 배지 (dot) */
const dot = (label: string, tone: BadgeTone = 'neutral') => <Badge type="dot" tone={tone} size="fixed" label={label} />;

/** 스테이터스 바 우측 전체보기 (아이콘 버튼 OutlinedFullscreen) */
const FullView = () => <Button type="icon" appearance="base" size="medium" icon="line/fullscreen" label="전체보기" />;

/** 강조 숫자 (브랜드 글자색) */
const Em = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={500} tone="brand">
    {children}
  </Text>
);
/** 건수 글자 (본문 톤 · 중간 굵기) */
const Count = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
    {children}
  </Text>
);
/** 작은 둥근 점 구분자 */
const Dot = () => <span aria-hidden="true" style={{ flexShrink: 0, width: tok('size-dot-small'), height: tok('size-dot-small'), borderRadius: tok('radius-full'), background: tok('color-fg-neutral-faint') }} />;

/**
 * 표 아래 스테이터스 바 (높이 56 · 상하 12 · 좌우 24, 위 경계는 표 마지막 행 구분선).
 * 좌 · 우 영역은 같은 비율(flex-1)로 가운데 요소를 바 중앙에 두되 내용보다 줄지 않고, 미리보기 폭이 좁으면(디스크립션 서랍을 연 화면) 우측 영역이 다음 줄로 내려간다.
 */
const StatusBar = ({ children, top = true }: { children: ReactNode; top?: boolean }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: `${tok('space-8')} ${tok('space-16')}`,
      minHeight: tok('size-56'),
      boxSizing: 'border-box',
      padding: `${tok('space-12')} ${tok('space-24')}`,
      borderTop: top ? `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}` : undefined,
      minWidth: 0,
    }}
  >
    {children}
  </div>
);
/** 스테이터스 바 좌 · 우 영역 (flex-1) */
const Side = ({ children, end }: { children?: ReactNode; end?: boolean }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: end ? 'flex-end' : 'flex-start', gap: tok('space-8'), flex: '1 1 0', minWidth: 'max-content' }}>{children}</div>
);
/** 부가 정보 한 줄 (문의 연락처 · 관련 업무 링크). n: [부가 정보 번호, 관련 업무 링크 번호] (대표 상태 한 곳에만) */
const Extra = ({ accent, n }: { accent?: boolean; n?: [string, string] }) => {
  const link = <Button type="text" appearance={accent ? 'accent' : 'base'} size="fixed" label="관련 업무 바로가기" />;
  const row = (
    <Row gap={8} style={{ flexShrink: 0 }}>
      <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
        문의 1234-5678
      </Text>
      <Text size={14} tone="faint">
        ·
      </Text>
      {n ? <N n={n[1]}>{link}</N> : link}
    </Row>
  );
  return n ? <N n={n[0]}>{row}</N> : row;
};
/** 표 자리 (스테이터스 바 위에 붙는 표) */
const TableSlot = ({ name }: { name: string }) => (
  <Slot h="small" style={{ border: 0, borderRadius: 0 }}>
    {name}
  </Slot>
);

/** 표 위 액션영역 줄 (오른쪽 주 버튼) */
/** roomy: 바로 아래 표 머리에 붙는 번호 배지가 버튼을 가리지 않게 아래 여백을 넓힌다 */
const ActionBar = ({ children, roomy }: { children: ReactNode; roomy?: boolean }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: tok('space-8'),
      padding: `${tok('space-12')} ${tok('space-16')} ${tok(roomy ? 'space-24' : 'space-12')}`,
      borderBottom: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`,
    }}
  >
    {children}
  </div>
);

/** 드래그 손잡이 (DS 아이콘에 grip-vertical이 없어 점 2 × 3을 토큰으로 그린다) */
const Grip = ({ lifted }: { lifted?: boolean }) => (
  <span
    role="button"
    tabIndex={0}
    aria-label="끌어서 순서 변경"
    title="끌어서 순서 변경"
    style={{
      display: 'grid',
      gridTemplateColumns: `${tok('size-dot-small')} ${tok('size-dot-small')}`,
      gap: `${tok('space-4')} ${tok('space-4')}`,
      padding: tok('space-6'),
      borderRadius: tok('radius-6'),
      cursor: lifted ? 'grabbing' : 'grab',
      background: lifted ? tok('color-bg-neutral-muted') : undefined,
    }}
  >
    {Array.from({ length: 6 }, (_, i) => (
      <span key={i} style={{ width: tok('size-dot-small'), height: tok('size-dot-small'), borderRadius: tok('radius-full'), background: tok(lifted ? 'color-fg-brand-strong-default' : 'color-fg-neutral-muted-default') }} />
    ))}
  </span>
);

/** 고정 열 오른쪽 경계선 (실선) */
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;

/** 체크박스 헤더 · 행 머리 */
const checkHead = (selection: CheckboxSelection) => <GridHeader content="checkbox" align="center" selection={selection} showLeadingSpace width="100%" />;
const checkCell = (on: boolean, state?: CellState) => <GridRowHeader type="checkbox" state={state} selection={on ? 'checked' : 'unchecked'} width="100%" />;

/** 표 아래쪽 행 퀵 액션 (스크롤열 보이는 오른쪽 끝에 뜬다): 감싼 상자 안 [data-qa-row] 행의 위치를 재어 그 높이에 맞춘다 */
function QuickAction({ children, n }: { children: ReactNode; n?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const [r, setR] = useState<{ top: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    // 기준 상자 = 가장 가까운 position 조상 (N 래퍼는 display: contents라 건너뛴다)
    const host = el.offsetParent as HTMLElement | null;
    const place = () => {
      const t = host?.querySelector('[data-qa-row]');
      if (!t || !host) return;
      const b = host.getBoundingClientRect();
      const q = t.getBoundingClientRect();
      setR({ top: q.top - b.top, h: q.height });
    };
    place();
    const ro = new ResizeObserver(place);
    if (host) ro.observe(host);
    return () => ro.disconnect();
  }, []);
  const box = (
    <div
      ref={root}
      style={{
        position: 'absolute',
        right: 0,
        top: r?.top ?? 0,
        height: r?.h,
        visibility: r ? 'visible' : 'hidden',
        display: 'flex',
        alignItems: 'center',
        gap: tok('space-4'),
        padding: `0 ${tok('space-12')}`,
        boxSizing: 'border-box',
        background: tok('table-cell-color-bg-hover'),
        boxShadow: tok('shadow-small'),
        zIndex: 2,
      }}
    >
      {children}
    </div>
  );
  return n ? <N n={n}>{box}</N> : box;
}

// ---------- 블록 ----------

const BASIC_NAMES = ['데이터 무제한', '로밍 베이직', '갤럭시 다이렉트', 'LTE 세이브', '통화 100분'];
const BASIC_FEES = ['70,000', '107,000', '24,000', '61,000', '98,000'];
const BASIC_ST: [string, BadgeTone][] = [
  ['운영중', 'success'],
  ['예정', 'warning'],
  ['중지', 'danger'],
  ['운영중', 'success'],
  ['운영중', 'success'],
];

export const table: Record<string, FC> = {
  table_basic: () => {
    // 스펙 기본 예시: No.(가운데, 정렬 없음) → 코드 → 상품명(가변) → 담당자 → 상태(가운데, 배지) → 등록일(내림차순 정렬 중) → 월 요금(원)(오른쪽)
    const basic = (
      <Pin marks={[]}>
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Table
            cols={[
              { label: 'No.', align: 'center', w: 'max-content' },
              { label: '코드', sort: true, w: 'max-content' },
              { label: '상품명', sort: true, w: 'minmax(max-content, 1fr)' },
              { label: '담당자', sort: true, w: 'max-content' },
              { label: '상태', align: 'center', sort: true, w: 'max-content' },
              { label: '등록일', sort: true, w: 'max-content' },
              { label: '월 요금(원)', align: 'right', sort: true, w: 'max-content' },
            ]}
            rows={BASIC_NAMES.map((name, i) => ({ cells: [String(i + 1), `CODE-000${i + 1}`, name, '홍길동', st(...BASIC_ST[i]), '0000.00.00', `#${BASIC_FEES[i]}`] }))}
            marks={<ColMarks ns={['1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8']} />}
          />
        </Card>
      </Pin>
    );
    // 선택 체크박스 열(맨 왼쪽) + 액션 칼럼형 행 액션(맨 오른쪽: 조회 · 삭제 아이콘 칩). 조회로 사이드 패널을 연 행은 활성 표시
    // 행 액션 버튼 번호: [상세 조회]는 1행, [삭제]는 3행에 붙여 두 배지가 같은 줄에서 겹치지 않게 한다
    const act = (i: number) => (
      <Row gap={4} justify="center">
        {i === 0 ? (
          <N n="1-9-1">
            <Roomy>
              <Button type="iconPlain" appearance="base" size="small" icon="line/side-panel" label="상세 조회" />
            </Roomy>
          </N>
        ) : (
          <Button type="iconPlain" appearance="base" size="small" icon="line/side-panel" label="상세 조회" />
        )}
        {i === 2 ? (
          <N n="1-9-2">
            <Roomy>
              <Button type="iconPlain" appearance="base" size="small" icon="line/delete" label="삭제" />
            </Roomy>
          </N>
        ) : (
          <Button type="iconPlain" appearance="base" size="small" icon="line/delete" label="삭제" />
        )}
      </Row>
    );
    const sel = [true, false, true, false];
    const withCheck = (
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Table
          cols={[
            { label: '', head: checkHead('indeterminate'), w: tok('size-44') },
            { label: 'No.', align: 'center', w: W(1.5) },
            { label: '상품명', sort: true },
            { label: '상태', align: 'center', sort: true, w: W(2.5) },
            { label: '월 요금(원)', align: 'right', sort: true, w: W(3.5) },
            { label: '행 액션', align: 'center', w: W(2.5) },
          ]}
          rows={BASIC_NAMES.slice(0, 4).map((name, i) => ({
            state: sel[i] ? 'selected' : undefined,
            active: i === 1 ? 'view' : undefined,
            cells: [checkCell(sel[i], sel[i] ? 'selected' : undefined), String(i + 1), name, st(...BASIC_ST[i]), `#${BASIC_FEES[i]}`, act(i)],
          }))}
          marks={
            <>
              <ColMarks ns={['1-1', '', '', '', '', '1-9']} />
              <Area n="1-1-1" col="1" row="1" out="far" />
              <Area n="1-1-2" col="1" row="2" out="far" />
            </>
          }
        />
      </Card>
    );
    return (
      <States
        note="일반 목록 그리드. 헤더 = GridHeader(No. 말고는 정렬), 본문 = GridCell. 일괄 처리 버튼이 있으면 맨 왼쪽 선택 체크박스 열, 행 단위 동작은 맨 오른쪽 액션 열(최대 3개)."
        items={[
          ['1. 기본 · 상품 목록 · No. 말고는 정렬 표시, 등록일 내림차순 정렬 중, 상태 배지', basic],
          ['2. 선택 체크박스 · 행 액션(액션 칼럼형) · 2건 선택(헤더 부분 선택), 상세 조회로 사이드 패널을 연 2행 활성', withCheck],
        ]}
      />
    );
  },

  table_big: () => {
    // 스펙: 고정열(No. · 코드, 오른쪽 실선 경계) + 스크롤열(발생시각 내림차순 … 월 요금(원)) · 가로 스크롤바는 스크롤열 아래. 2행 마우스 오버 → 퀵 액션
    // 컬럼 번호는 디스크립션 서랍을 연 좁은 미리보기에서도 늘 보이는 열(고정열 2개 + 스크롤열 앞 2개)에만 붙인다. 나머지 스크롤열은 스크롤열 영역 번호로 설명한다
    // 고정열 · 스크롤열 영역 번호 상자는 위로 space-24 늘려 배지가 컬럼 번호 배지 줄보다 위에 앉게 한다 (그만큼 카드 위 여백)
    const region = (n: string) => (
      <N n={n}>
        <span aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: `calc(-1 * ${tok('space-24')})`, pointerEvents: 'none' }} />
      </N>
    );
    const data = [
      ['2025.03.04 09:12', ['INFO', 'info'], '로그인', '인증', '조회', 'hong01', '홍길동', '영업팀', '211.234.18.42', '85', '70,000'],
      ['2025.03.04 09:08', ['WARN', 'warning'], '상품조회', '상품', '조회', 'kim02', '김서연', '마케팅팀', '211.234.18.57', '1,240', '107,000'],
      ['2025.03.04 09:02', ['ERROR', 'danger'], '상품수정', '상품', '수정', 'park03', '박민준', '운영팀', '211.234.19.12', '320', '24,000'],
      ['2025.03.04 08:57', ['DEBUG', 'neutral'], '상품삭제', '상품', '삭제', 'lee04', '이영희', '영업팀', '211.234.20.08', '96', '61,000'],
    ] as const;
    const HOVER = 1;
    const rowState = (i: number): CellState => (i === HOVER ? 'hover' : undefined);
    const fixed = (
      <div style={{ position: 'relative', flexShrink: 0, borderRight: line }}>
        <Table
          cols={[
            { label: 'No.', align: 'center', w: W(1.5) },
            { label: '코드', sort: true, w: W(2.75) },
          ]}
          rows={data.map((_, i) => ({ state: rowState(i), cells: [String(i + 1), `LOG-000${i + 1}`] }))}
          marks={<ColMarks ns={['1-1', '1-2']} />}
        />
        {region('1-5')}
      </div>
    );
    const scroll = (
      <div style={{ position: 'relative', flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ overflowX: 'auto', scrollbarWidth: 'none' }}>
          <Table
            style={{ width: 'max-content' }}
            cols={[
              { label: '발생시각', sort: true, w: W(4.25) },
              { label: '레벨', align: 'center', sort: true, w: W(2.5) },
              { label: '이벤트유형', sort: true, w: W(3) },
              { label: '서비스', sort: true, w: W(2.5) },
              { label: '액션', sort: true, w: W(2.25) },
              { label: '사용자ID', sort: true, w: W(3) },
              { label: '사용자명', sort: true, w: W(3) },
              { label: '부서', sort: true, w: W(2.5) },
              { label: 'IP주소', sort: true, w: W(3.5) },
              { label: '응답(ms)', align: 'right', sort: true, w: W(3) },
              { label: '월 요금(원)', align: 'right', sort: true, w: W(3.5) },
            ]}
            rows={data.map(([time, [lv, tone], ev, svc, ac, id, nm, dep, ip, ms, fee], i) => ({
              state: rowState(i),
              qa: i === HOVER,
              cells: [time, st(lv, tone as BadgeTone), ev, svc, ac, id, nm, dep, ip, `#${ms}`, `#${fee}`],
            }))}
            marks={<ColMarks ns={['1-3', '1-4']} />}
          />
        </div>
        {region('1-6')}
        <QuickAction n="1-7">
          <Button type="iconPlain" appearance="base" size="small" icon="line/side-panel" label="상세 조회" />
          <Button type="iconPlain" appearance="base" size="small" icon="line/delete" label="삭제" />
        </QuickAction>
        <div style={{ padding: `${tok('space-2')} ${tok('space-4')}` }}>
          <Scrollbar direction="horizontal" size="medium" length="100%" thumbRatio={45} position={0} />
        </div>
      </div>
    );
    return (
      <States
        note="열이 많아 표 폭을 넘는 빅테이블. 행 식별 열(No. · 코드)을 왼쪽 고정열로 두고 나머지는 스크롤열에서 가로 스크롤. 행 액션은 액션 열 대신 퀵 액션."
        items={[
          [
            '1. 기본 · 로그 조회 · 고정열 2개 + 스크롤열(발생시각 내림차순 정렬 중), 2행 마우스 오버 시 보이는 오른쪽 끝에 퀵 액션',
            <Pin marks={[]} style={{ marginTop: tok('space-32') }}>
              <Card pad={0} style={{ overflow: 'hidden' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', minWidth: 0 }}>
                  {fixed}
                  {scroll}
                </div>
              </Card>
            </Pin>,
          ],
        ]}
      />
    );
  },

  table_form_drag: () => {
    // 스펙: 핸들(빈 헤더) → No. → 코드 → 상품명 → 카테고리 → 담당자 → 상태 → 등록일 → 월 요금(원). 정렬 표시 없음. 순서 저장은 액션영역 오른쪽 주 버튼
    // 놓일 자리 선 = 브랜드 색 2px(border-width-2) 가로줄
    // 미리보기 폭에 맞춰 담당자 열은 뺐다
    const items: [string, string, string, string, [string, BadgeTone], string, string][] = [
      ['1', 'CODE-0001', '데이터 무제한 플러스', '모바일', ['완료', 'success'], '2026.01.05', '70,000'],
      ['2', 'CODE-0002', '로밍 베이직', '로밍', ['검토', 'warning'], '2026.01.12', '107,000'],
      ['3', 'CODE-0003', '갤럭시 다이렉트', '단말', ['이슈', 'danger'], '2026.01.19', '24,000'],
      ['4', 'CODE-0004', 'LTE 세이브', '모바일', ['완료', 'success'], '2026.01.26', '61,000'],
    ];
    const cols: Col[] = [
      { label: '', align: 'center', w: 'max-content' },
      { label: 'No.', align: 'center', w: 'max-content' },
      { label: '코드', w: 'max-content' },
      { label: '상품명', w: 'minmax(max-content, 1fr)' },
      { label: '카테고리', w: 'max-content' },
      { label: '상태', align: 'center', w: 'max-content' },
      { label: '등록일', w: 'max-content' },
      { label: '월 요금(원)', align: 'right', w: 'max-content' },
    ];
    const grip = (lifted?: boolean, state?: CellState) => (
      <GridCell align="center" state={state} width="100%">
        <Grip lifted={lifted} />
      </GridCell>
    );
    const view = (on: boolean | string[], moved: boolean) => {
      const n = mk(on);
      // 이동 중: 2행을 들어 올리고(그림자 · 마우스 오버 바탕), 놓일 자리(3행 아래)에 브랜드 색 선
      const order = moved ? [0, 2, 1, 3] : [0, 1, 2, 3];
      const rows: RowDef[] = order.map((k) => {
        const [no, code, name, cat, s, date, fee] = items[k];
        const lifted = moved && k === 1;
        return { state: lifted ? 'hover' : undefined, cells: [grip(lifted, lifted ? 'hover' : undefined), no, code, name, cat, st(...s), date, `#${fee}`] };
      });
      return (
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <ActionBar roomy>{n('1-9', <Button type="square" appearance="primary" size="medium" label="순서 저장" disabled={!moved} />)}</ActionBar>
          <Table
            cols={cols}
            rows={rows}
            extra={moved ? { 0: <span aria-hidden="true" style={{ gridColumn: '1 / -1', height: tok('border-width-2'), marginTop: `calc(-1 * ${tok('border-width-2')})`, background: tok('color-fg-brand-strong-default'), position: 'relative', zIndex: 1 }} /> } : undefined}
            marks={has(on, '1-1') ? <ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8']} /> : null}
          />
        </Card>
      );
    };
    return (
      <States
        note="행 순서를 드래그로 정하는 순서 편집 테이블. 순서 변경은 맨 왼쪽 핸들에서만 시작하고, 헤더 정렬은 두지 않는다. 바뀐 순서는 액션영역의 [순서 저장]으로 확정한다."
        items={[
          ['1. 순서 변경 중 · 2행을 핸들로 끌어 2번째 자리로 옮기는 중(놓일 위치 표시), [순서 저장] 활성', view(true, true)],
          ['2. 순서 변경 전 · 모든 행 평상시, [순서 저장] 비활성', view(false, false)],
        ]}
      />
    );
  },

  table_form_expand: () => {
    // 스펙: 헤더 → 펼친 부모 행(편집형 활성 표시) → 확장 영역(상세목록 + 수령정보 편집 폼, 하단 취소 · 저장) → 접힌 행(0000003은 마우스 오버)
    const cols: Col[] = [
      { label: '번호', w: W(3.25) },
      { label: '주문자' },
      { label: '주문일', w: W(2.75) },
      { label: '금액(원)', align: 'right', w: W(2.5) },
      { label: '수량', align: 'right', w: W(1.75) },
      { label: '상태', align: 'center', w: W(2.5) },
    ];
    const no = (v: string, expanded: boolean, state?: CellState, active?: Active) => <GridRowHeader type="tree" depth="1" expanded={expanded} label={v} count="" state={state} active={active} showLeadingSpace width="100%" />;
    const rest: [string, string, string, string, string][] = [
      ['0000002', '김철수', '2026.01.06', '25,000', '3'],
      ['0000003', '이영희', '2026.01.07', '48,000', '2'],
      ['0000004', '박민수', '2026.01.08', '12,500', '5'],
      ['0000005', '최지훈', '2026.01.09', '73,000', '4'],
    ];
    const sub = (
      <Table
        cols={[
          { label: '항목', w: 'minmax(max-content, 1fr)' },
          { label: '수량', align: 'right', w: 'max-content' },
          { label: '단가(원)', align: 'right', w: 'max-content' },
          { label: '소계(원)', align: 'right', w: 'max-content' },
        ]}
        rows={[{ cells: ['항목 A', '#1', '#6,000', '#6,000'] }, { cells: ['항목 B', '#2', '#2,000', '#4,000'] }]}
      />
    );
    const detail = (
      <div
        role="region"
        aria-label="0000001 홍길동 주문 상세"
        style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: tok('space-24'), padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-16')}`, background: tok('color-bg-base'), borderBottom: line }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-40') }}>
          <N n="1-7">
            <Stack gap={12} style={{ flex: '1 1 0', minWidth: 0 }}>
              <Row gap={8}>
                <Text size={14} weight={600}>
                  상세목록
                </Text>
                <Text size={14} weight={600}>
                  <Em>2</Em>건
                </Text>
                <span style={{ marginLeft: 'auto' }}>
                  <N n="1-7-1">
                    <Button type="square" appearance="base" size="medium" label="항목추가" />
                  </N>
                </span>
              </Row>
              {sub}
            </Stack>
          </N>
          <N n="1-8">
            <Stack gap={12} style={{ width: W(7), flexShrink: 0 }}>
              <Text size={14} weight={600}>
                수령정보
              </Text>
              {/* 필드 번호 상자는 왼쪽 여백(space-40)까지 넓혀 배지가 바로 위 제목 · 입력란 글자를 가리지 않게 한다 */}
              <N n="1-8-1">
                <Wide>
                  <TextField size="medium" showLabel label="수령인" importance="required" showRequired={false} defaultValue="홍길동" width="100%" />
                </Wide>
              </N>
              <N n="1-8-2">
                <Wide>
                  <TextField size="medium" showLabel label="휴대폰" placeholder="'-' 없이 입력" width="100%" />
                </Wide>
              </N>
              <N n="1-8-3">
                <Wide>
                  <LookupField size="medium" showLabel label="주소" actionType="round" showActionButton actionLabel="주소검색" defaultValue="부산광역시 해운대구 센텀중앙로 55(우동)" width="100%" />
                </Wide>
              </N>
              <N n="1-8-4">
                <Wide>
                  <Select size="medium" showLabel label="상태" state="selected" options={['상태 1', '상태 2']} defaultValue="상태 1" width="100%" />
                </Wide>
              </N>
            </Stack>
          </N>
        </div>
        <Row gap={8} justify="flex-end">
          <N n="1-9">
            <Button type="square" appearance="base" size="medium" label="취소" />
          </N>
          <N n="1-10">
            <Button type="square" appearance="primary" size="medium" label="저장" disabled />
          </N>
        </Row>
      </div>
    );
    return (
      <States
        note="행을 펼쳐 그 행의 상세를 제자리에서 확인 · 편집하는 행확장 편집 테이블. 한 번에 한 행만 펼치고, 편집형 확장 영역은 [취소] · [저장]으로 끝낸다."
        items={[
          [
            '1. 편집형 · 첫 행 펼침(주문 → 상세목록 + 수령정보), 변경 없음이라 [저장] 비활성, 0000003 행 마우스 오버',
            <Card pad={0} style={{ overflow: 'hidden' }}>
              <Table
                cols={cols}
                rows={[
                  { state: 'selected', active: 'edit', cells: [no('0000001', true, 'selected', 'edit'), '홍길동', '2026.01.05', '#10,000', '#1', dot('상태 1')] },
                  ...rest.map(([id, who, date, amt, q]) => {
                    const s: CellState = id === '0000003' ? 'hover' : undefined;
                    return { state: s, cells: [no(id, false, s), who, date, `#${amt}`, `#${q}`, dot('상태 1')] };
                  }),
                ]}
                extra={{ 0: detail }}
                // 컬럼 번호 상자는 헤더 + 펼친 부모 행까지 (그 아래 전체 폭 확장 영역은 자기 번호가 따로 있어 열 상자가 가로지르지 않게)
                marks={<ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5', '1-6']} rows="1 / 3" />}
              />
            </Card>,
          ],
        ]}
      />
    );
  },

  table_form_inline: () => {
    // 스펙: No. → 코드(읽기 전용) → 이름(textField 필수) → 담당자(select 필수) → 주소(lookupField 읽기 전용 값) → 행 액션(삭제). 맨 위 신규 행, 오류 셀, 삭제 예정 행
    // 미리보기 폭에 맞춰 코드 · 번호 · 연락처 · 일시 열은 뺐다 (삭제 예정 행의 읽기 값 취소선은 No.로 보인다)
    const del = <Button type="icon" appearance="danger" size="medium" icon="line/delete" label="삭제" />;
    const undo = (
      <N n="1-5-2">
        <Roomy>
          <Button type="icon" appearance="danger" size="medium" icon="line/retry" label="삭제 취소" />
        </Roomy>
      </N>
    );
    const who = (v?: string, invalid?: boolean, off?: boolean) => (
      <Select size="medium" importance="required" state={off ? 'disabled' : v ? 'selected' : 'default'} invalid={invalid} placeholder="담당자 선택" options={['박민준', '최지우', '김서연']} defaultValue={v} width="100%" minWidth={0} />
    );
    const addr = (v?: string, off?: boolean) => (
      <LookupField size="medium" state={off ? 'disabled' : 'readOnly'} actionType="icon" showActionButton placeholder="주소 검색으로 입력" defaultValue={v} aria-label="주소 검색" width="100%" />
    );
    const rows: RowDef[] = [
      { cells: ['', <TextField size="medium" importance="required" state="focus" placeholder="이름" width="100%" />, who(), addr(), del] },
      // [삭제] 번호는 2번째 행에 (첫 행에 붙이면 배지가 헤더 '행 액션' 글자를 가린다)
      { cells: ['1', <TextField size="medium" importance="required" defaultValue="김서연" width="100%" />, who('박민준'), addr('강남구 테헤란로 152'), <N n="1-5-1"><Roomy>{del}</Roomy></N>] },
      { invalid: [1], cells: ['2', <TextField size="medium" importance="required" invalid defaultValue="" placeholder="이름" width="100%" />, who('최지우'), addr('해운대구 센텀중앙로 55'), del] },
      {
        state: 'disabled',
        strike: true,
        dim: true,
        cells: ['3', <TextField size="medium" state="disabled" defaultValue="이영희" width="100%" />, who('김서연', false, true), addr('서구 둔산로 100', true), undo],
      },
    ];
    return (
      <States
        note="셀이 입력 상자인 인라인 편집 테이블. 신규 행은 맨 위에 추가, 기존 행 삭제는 저장 때 확정되는 삭제 예정 행. 셀 오류는 셀 안에 표시하고, 변경은 액션영역 [저장]으로 일괄 확정한다."
        items={[
          [
            '1. 편집 중 · 맨 위 신규 행(이름 칸 포커스), 2행 이름 필수 오류, 3행 삭제 예정(흐림 · 취소선 · 삭제 취소), 변경이 있어 [저장] 활성',
            // 주소 검색 아이콘 번호는 맨 위 신규 행 칸에 (배지가 헤더 아래쪽 빈 자리에 앉는다)
            <Pin marks={[['1-4-1', '[data-part="searchButton"]', true]]}>
            <Card pad={0} style={{ overflow: 'hidden' }}>
              <ActionBar roomy>
                <N n="1-7">
                  <Button type="square" appearance="primary" size="medium" label="저장" />
                </N>
              </ActionBar>
              <Table
                cols={[
                  { label: 'No.', align: 'center', w: W(1.25) },
                  { label: '이름', w: W(3.5) },
                  { label: '담당자', w: W(3.5) },
                  { label: '주소' },
                  { label: '행 액션', align: 'center', w: 'max-content' },
                ]}
                rows={rows}
                marks={<ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5']} />}
              />
              {/* 행 추가 바 번호: 배지가 바로 윗행(삭제 예정 행 No.) 글자를 가리지 않게 상자 왼쪽을 표 바깥으로 늘려 배지를 표 왼쪽 바깥에 앉힌다 */}
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-8'), background: tok('color-bg-neutral-faint'), borderBottom: line }}>
                <Button type="text" appearance="base" size="fixed" label="행 추가" showLeadingIcon leadingIcon="line/plus" />
                <N n="1-6">
                  <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: `calc(-1 * ${tok('space-16')})`, pointerEvents: 'none' }} />
                </N>
              </div>
            </Card>
            </Pin>,
          ],
        ]}
      />
    );
  },

  table_multi_select: () => {
    // 스펙: 선택 체크박스 → No. → 코드 → 상품명(가변) → 담당자 → 상태 → 등록일(내림차순) → 월 요금(원). 행 선택 체크박스 = gridRowHeader(type:checkbox)
    const names = ['데이터 무제한', '로밍 베이직', '갤럭시 다이렉트', 'LTE 세이브', '통화 100분'];
    const fees = ['70,000', '107,000', '24,000', '61,000', '98,000'];
    const tones: BadgeTone[] = ['success', 'warning', 'danger'];
    const sel = [true, true, false, false, false];
    const off = [false, false, false, true, false];
    return (
      <States
        note="여러 행을 체크박스로 골라 한꺼번에 처리하는 멀티선택형 테이블. 행 어디를 눌러도 선택이 바뀌고, 선택 건수 · 선택 묶음 액션은 액션영역과 연동한다."
        items={[
          [
            '1. 부분 선택 · 2건 선택(헤더 부분 선택), 4행은 선택 불가(비활성), 등록일 내림차순 정렬 중',
            <Pin marks={[]}>
              <Card pad={0} style={{ overflow: 'hidden' }}>
                <Table
                  cols={[
                    { label: '', head: checkHead('indeterminate'), w: tok('size-44') },
                    { label: 'No.', align: 'center', w: 'max-content' },
                    { label: '코드', sort: true, w: 'max-content' },
                    { label: '상품명', sort: true, w: 'minmax(max-content, 1fr)' },
                    { label: '담당자', sort: true, w: 'max-content' },
                    { label: '상태', align: 'center', sort: true, w: 'max-content' },
                    { label: '등록일', sort: true, w: 'max-content' },
                    { label: '월 요금(원)', align: 'right', sort: true, w: 'max-content' },
                  ]}
                  rows={names.map((name, i) => {
                    const s: CellState = off[i] ? 'disabled' : sel[i] ? 'selected' : undefined;
                    return { state: s, cells: [checkCell(sel[i], s), String(i + 1), `CODE-000${i + 1}`, name, '홍길동', st(`상태 ${(i % 3) + 1}`, tones[i % 3]), '0000.00.00', `#${fees[i]}`] };
                  })}
                  marks={
                    <>
                      <ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7', '1-8']} />
                      <Area n="1-1-1" col="1" row="1" out="far" />
                      <Area n="1-1-2" col="1" row="2" out="far" />
                    </>
                  }
                />
              </Card>
            </Pin>,
          ],
        ]}
      />
    );
  },

  table_pivot: () => {
    // 스펙: 항목 → 지표 1 → 지표 2 → 지표 3(증감) → 합계(내림차순 정렬 중). 헤더 → 총계 → 그룹 소계(A2 펼침) → 항목 행 → 접힌 그룹. 증감은 부호 + 색
    // 열 비율은 스펙 60:10:10:10:10이지만 미리보기 폭에서 숫자가 잘리지 않게 지표 열을 내용 폭 이상으로 둔다
    const num = 'minmax(max-content, 1fr)';
    const cols: Col[] = [
      { label: '항목', w: 'minmax(0, 3fr)' },
      { label: '지표 1', align: 'right', sort: true, w: num },
      { label: '지표 2', align: 'right', sort: true, w: num },
      { label: '지표 3', align: 'right', sort: true, w: num, trend: true },
      { label: '합계', align: 'right', sort: true, w: num },
    ];
    const tot = (v: string, i: number) => <GridCell type="total" value={v} trend={i === 2 ? (v.startsWith('-') ? 'negative' : 'positive') : 'none'} showTrailingSpace={i === 3} width="100%" />;
    const group = (label: string, v: string[], open?: boolean): RowDef => {
      const s: CellState = open ? 'selected' : undefined;
      return { state: s, cells: [<GridRowHeader type="tree" depth="1" expanded={open} label={label} count="" state={s} showLeadingSpace width="100%" />, ...v.map((x) => `#${x}`)] };
    };
    const leaf = (label: string, meta: string, v: string[]): RowDef => ({
      strong: true,
      cells: [
        <GridRowHeader type="leaf" depth="1" showLeadingSpace width="100%">
          <Row gap={6} style={{ paddingLeft: tok('space-12') }}>
            <GridText text={label} style={{ flex: '0 0 auto' }} />
            <Text size={12} tone="faint" style={{ whiteSpace: 'nowrap' }}>
              {meta}
            </Text>
          </Row>
        </GridRowHeader>,
        ...v.map((x) => `#${x}`),
      ],
    });
    return (
      <States
        note="피벗형. 총계 → 그룹 소계(그리드셀대표) → 항목의 3계층. 첫 화면은 모두 접은 요약 뷰이고, 그룹 소계 행을 눌러 접고 펼친다. 헤더 · 총계는 위에 고정."
        items={[
          [
            '1. 그룹 하나 펼침 · A2 펼침(항목 4개), A3 · A4 · A1 접힘, 합계 내림차순 정렬 중, 증감 열은 부호 + 색',
            <Pin marks={[]}>
              <Card pad={0} style={{ overflow: 'hidden' }}>
                <Table
                  cols={cols}
                  rows={[
                    { cells: [<GridRowHeader type="total" label="총계" showSecondLabel={false} showLeadingSpace width="100%" />, ...['1,284,500', '862,300', '+42,180', '2,146,800'].map(tot)] },
                    group('A2', ['412,600', '286,400', '+18,420', '699,000'], true),
                    leaf('항목 14', 'B4 · C2', ['180,200', '120,400', '+9,120', '300,600']),
                    leaf('항목 06', 'B1 · C3', ['120,500', '86,300', '+5,400', '206,800']),
                    leaf('항목 10', 'B2 · C1', ['62,900', '45,200', '-125', '108,100']),
                    leaf('항목 02', 'B3 · C2', ['48,000', '34,500', '+4,025', '83,500']),
                    group('A3', ['356,200', '241,800', '+12,960', '598,000']),
                    group('A4', ['298,400', '198,600', '-3,240', '497,000']),
                    group('A1', ['217,300', '135,500', '+14,140', '352,800']),
                  ]}
                  marks={
                    <>
                      <ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5']} />
                      <Area n="1-6" col="1 / -1" row="2" out />
                      <Area n="1-7" col="1 / -1" row="3" out />
                      <Area n="1-8" col="1 / -1" row="4 / 8" out />
                    </>
                  }
                />
              </Card>
            </Pin>,
          ],
        ]}
      />
    );
  },

  table_sum: () => {
    // 스펙: 항목명 → 수량 → 금액(내림차순) → 증감률 → 구성비. 모든 헤더 정렬, 숫자 열 헤더 정보 아이콘. 아래 평균 행 → 총계 행(유형 A 필터)
    const data = [
      ['항목 06', '812', '24,860,000', '+6.2%', '26.0%'],
      ['항목 14', '745', '22,540,000', '+8.1%', '23.6%'],
      ['항목 05', '631', '19,320,000', '-1.4%', '20.2%'],
      ['항목 13', '528', '16,410,000', '+0.5%', '17.2%'],
      ['항목 01', '442', '12,498,000', '+2.3%', '13.0%'],
    ];
    const n = data.length;
    const tip = (
      <div style={{ position: 'absolute', gridColumn: '3 / span 1', gridRow: '1 / span 1', top: '100%', right: tok('size-24'), width: 'max-content', zIndex: 3, whiteSpace: 'pre-line' }}>
        <Tooltip placement="bottom" align="end" text={'집계 기준 ∙ 금액\n총계 = 합계 / 평균 = 단순평균'} />
      </div>
    );
    return (
      <States
        note="합계통계형. 개별 항목 + 아래 고정 집계(평균 · 총계). 필터해도 결과 전체 기준으로 집계하고, 숫자 열 정보 아이콘에 집계 기준을 툴팁으로 보인다."
        items={[
          [
            '1. 기본 · 유형 A 필터 적용 5개 항목, 금액 내림차순 정렬 중, 금액 정보 아이콘 마우스 오버(집계 기준 툴팁)',
            <Pin marks={[['1-6', '[data-col="금액"] [data-part="infoButton"]', true]]}>
              <Card pad={0} style={{ overflow: 'visible' }}>
                <Table
                  cols={[
                    { label: '항목명', sort: true, w: 'minmax(max-content, 1.5fr)' },
                    { label: '수량', align: 'right', sort: true, info: true, w: 'minmax(max-content, 1fr)' },
                    { label: '금액', align: 'right', sort: true, info: true, w: 'minmax(max-content, 1.25fr)' },
                    { label: '증감률', align: 'right', sort: true, info: true, w: 'minmax(max-content, 1fr)', trend: true },
                    { label: '구성비', align: 'right', sort: true, info: true, w: 'minmax(max-content, 1fr)' },
                  ]}
                  rows={[
                    ...data.map(([name, ...v]) => ({ cells: [name, ...v.map((x) => `#${x}`)] })),
                    {
                      cells: [
                        <GridRowHeader type="average" size="large" label="평균" showTopDivider showLeadingSpace width="100%" />,
                        ...['632', '19,125,600', '+3.9%', '20.0%'].map((v, i) => <GridCell type="average" size="large" value={v} showTopDivider showTrailingSpace={i === 3} width="100%" />),
                      ],
                    },
                    {
                      cells: [
                        <GridRowHeader type="total" size="large" label="총계" secondLabel="유형 A · 5개 항목" showLeadingSpace width="100%" />,
                        ...['3,158', '95,628,000', '+5.8%', '100.0%'].map((v, i) => <GridCell type="total" size="large" value={v} showTrailingSpace={i === 3} width="100%" />),
                      ],
                    },
                  ]}
                  marks={
                    <>
                      {tip}
                      <ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5']} />
                      <Area n="1-7" col="1 / -1" row={String(n + 2)} out />
                      <Area n="1-8" col="1 / -1" row={String(n + 3)} out />
                    </>
                  }
                />
              </Card>
            </Pin>,
          ],
        ]}
      />
    );
  },

  table_tree: () => {
    // 스펙: 조직(트리 라벨, 정렬) → 팀코드 → 팀장 → 구성원수(정렬 중 · 내림차순) → 상태 → 개설일 → 예산(원). 1뎁스 · 2뎁스 대표 행 + 항목 행(depth 2)
    // 미리보기 폭에 맞춰 개설일 열은 뺐다 (열 비율 30/10/10/10/10/20)
    const mc = (fr: number) => `minmax(max-content, ${fr}fr)`;
    const group = (depth: '1' | '2', label: string, count: string, open: boolean, people: string, budget: string): RowDef => {
      const s: CellState = open ? 'selected' : undefined;
      return { state: s, strong: true, cells: [<GridRowHeader type="tree" depth={depth} expanded={open} label={label} count={count} state={s} showLeadingSpace width="100%" />, '', '', `#${people}`, '', `#${budget}`] };
    };
    let code = 0;
    const leaf = (label: string, lead: string, people: string, neu?: boolean): RowDef => ({
      cells: [
        <GridRowHeader type="leaf" depth="2" showLeadingSpace width="100%">
          <GridText text={label} />
        </GridRowHeader>,
        `TEAM-000${++code}`,
        lead,
        `#${people}`,
        neu ? st('신설', 'success') : st('운영중', 'info'),
        '#000,000,000',
      ],
    });
    return (
      <States
        note="트리형. 그룹 행(최대 2뎁스) + 항목 행의 3레벨, 그룹 행에 하위 항목 수와 합계. 뎁스 들여쓰기 · 펼침 아이콘으로 접고 펼치며, 첫 화면은 1뎁스만 보인다."
        items={[
          [
            '1. 일부 펼침 · 영업본부 › 수도권지사 · 중부지사 펼침, 영남지사 · 기술본부 · 고객경험본부 접힘, 구성원수 내림차순 정렬 중',
            // 펼침 아이콘 번호는 두 번째 그룹 행(수도권지사)에 붙여 그룹 행 번호(1-7, 첫 그룹 행) 배지와 겹치지 않게 한다
            <Pin marks={[['1-7-1', '[data-part="expanderBox"]', true, 1]]}>
              <Card pad={0} style={{ overflow: 'hidden' }}>
                <Table
                  cols={[
                    { label: '조직', sort: true, w: mc(3) },
                    { label: '팀코드', w: mc(1) },
                    { label: '팀장', w: mc(1) },
                    { label: '구성원수', align: 'right', sort: true, w: mc(1) },
                    { label: '상태', align: 'center', w: mc(1) },
                    { label: '예산(원)', align: 'right', w: mc(2) },
                  ]}
                  rows={[
                    group('1', '영업본부', '(9)', true, '142', '820,000,000'),
                    group('2', '수도권지사', '(2)', true, '48', '280,000,000'),
                    leaf('수도권1팀', '김영업', '26'),
                    leaf('수도권2팀', '이영업', '22'),
                    group('2', '중부지사', '(3)', true, '58', '300,000,000'),
                    leaf('중부1팀', '박영업', '21'),
                    leaf('중부2팀', '최영업', '18', true),
                    leaf('중부3팀', '정영업', '19'),
                    group('2', '영남지사', '(4)', false, '36', '240,000,000'),
                    group('1', '기술본부', '(9)', false, '96', '540,000,000'),
                    group('1', '고객경험본부', '(9)', false, '88', '460,000,000'),
                  ]}
                  marks={
                    <>
                      <ColMarks ns={['1-1', '1-2', '1-3', '1-4', '1-5', '1-6']} />
                      <Area n="1-7" col="1 / -1" row="2" out />
                      <Area n="1-8" col="1 / -1" row="4 / 6" out />
                    </>
                  }
                />
              </Card>
            </Pin>,
          ],
        ]}
      />
    );
  },

  table_vertical: () => {
    // 스펙: 항목 행 5개(머리 칸 tableHeader + 내용 칸 tableCell), 첫 행만 상단 구분선, 머리 칸 폭은 가장 긴 항목명 기준 공통
    const rows: { label: string; v: string | string[]; req?: boolean; info?: boolean }[] = [
      { label: '법인/기관명', v: '주식회사 넥스트', req: true },
      { label: '계약번호', v: '2026-001234' },
      { label: '상품명', v: '5G 프리미엄' },
      { label: '가입일', v: '2026.10.20' },
      { label: '부가서비스', v: ['데이터 추가 5GB', '해외 로밍'], info: true },
    ];
    return (
      <States
        note="항목명(머리 칸)-값(내용 칸)을 한 줄씩 짝지어 세로로 나열하는 상세정보 표. 머리 칸은 가장 긴 항목명 기준 공통 폭, 필수 표시 · 정보 아이콘만 쓴다."
        items={[
          [
            '1. 기본 · 계약 정보 5행 · 1행 필수 표시, 5행 정보 아이콘 + 값 2개(점 아이콘으로 구분)',
            <Pin
              marks={[
                ['1-2', '[data-part="requiredMark"]', true],
                ['1-3', '[data-part="infoButton"]', true],
              ]}
            >
              <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `max-content ${FR}`, gridTemplateRows: `repeat(${rows.length}, auto)` }}>
                {rows.map((r, i) => (
                  <Fragment key={r.label}>
                    <TableHeader label={r.label} showSecondLabel={false} showRequired={!!r.req} showInfo={!!r.info} showTopDivider={i === 0} width="100%" />
                    <TableCell showTopDivider={i === 0} width="100%">
                      {Array.isArray(r.v) ? (
                        <N n="1-5">
                          <Stack gap={4}>
                            {r.v.map((x) => (
                              <TableCellText key={x} type="bullet" text={x} style={{ width: 'auto' }} />
                            ))}
                          </Stack>
                        </N>
                      ) : (
                        <TableCellText text={r.v} style={{ width: 'auto' }} />
                      )}
                    </TableCell>
                  </Fragment>
                ))}
                <Area n="1-1" col="1" row="1 / -1" />
                <Area n="1-4" col="2" row="1 / -1" />
              </div>
            </Pin>,
          ],
        ]}
      />
    );
  },

  statusbar_paging: () => {
    // 스펙: 좌 총 건수 → 가운데 페이지네이션(항상 가운데) → 우 부가 정보 · 목록 개수 select · 전체보기. 0건이면 총 건수만
    const size = (v = '10개씩 보기', off?: boolean) => (
      <Select size="medium" importance="none" state={off ? 'disabled' : 'default'} options={['10개씩 보기', '20개씩 보기', '30개씩 보기', '50개씩 보기']} defaultValue={v} width={W(3.5)} minWidth={0} />
    );
    const bar = (on: boolean | string[], total: string, pager: ReactNode, right: ReactNode, slot?: boolean) => {
      const n = mk(on);
      return (
        <Card pad={0} style={{ overflow: 'hidden' }}>
          {slot ? <TableSlot name="table_basic" /> : null}
          <StatusBar top={!!slot}>
            <Side>
              {n(
                '1-1',
                <Count>
                  총 <Em>{total}</Em>건
                </Count>,
              )}
            </Side>
            {pager ? n('1-2', <div style={{ flexShrink: 0 }}>{pager}</div>) : null}
            {right ? <Side end>{right}</Side> : null}
          </StatusBar>
        </Card>
      );
    };
    const n1 = mk(true);
    return (
      <States
        note="페이지네이션 방식 테이블 바로 아래에 붙는 스테이터스 바. 총 건수 · 페이지 이동 · 목록 개수 · 전체보기. 페이지네이션은 늘 가운데, 0건이면 총 건수만 남긴다."
        items={[
          [
            '1. 기본 · 총 42건, 10개씩 보기, 1페이지(전체 5페이지: 처음 · 마지막 버튼 없음, 이전 비활성)',
            bar(true, '42', <Pagination total={5} defaultPage={1} showBoundaryControls={false} />, <>{n1('1-4', size())}{n1('1-5', <FullView />)}</>, true),
          ],
          ['2. 부가 정보 사용 · 우측 목록 개수 앞에 문의 연락처 · 관련 업무 링크', bar(false, '42', <Pagination total={5} defaultPage={1} showBoundaryControls={false} />, <><Extra n={['1-3', '1-3-1']} />{size()}<FullView /></>)],
          [
            '3. 6페이지 이상 · 총 120건(전체 12페이지) · 처음 · 마지막 버튼 노출, 번호는 10개 묶음(1~10)',
            // 페이지네이션 안 버튼 번호: 나란한 작은 버튼이라 배지는 번호 층이 겹치지 않는 자리로 비켜 놓는다 (그만큼 위 여백)
            <div style={{ paddingTop: tok('space-24') }}>
              {bar(
                false,
                '120',
                <Pin
                  marks={[
                    ['1-2-1', '[aria-label="처음 쪽"]', true],
                    ['1-2-2', '[aria-label="이전 쪽"]', true],
                    ['1-2-3', '[data-part="pageItems"]'],
                    ['1-2-4', '[aria-label="다음 쪽"]', true],
                    ['1-2-5', '[aria-label="마지막 쪽"]', true],
                  ]}
                >
                  <Pagination total={12} defaultPage={1} showBoundaryControls>
                    {Array.from({ length: 10 }, (_, i) => (
                      <PaginationPage key={i} page={i + 1} selected={i === 0} />
                    ))}
                  </Pagination>
                </Pin>,
                <>{size()}<FullView /></>,
              )}
            </div>,
          ],
          ['4. 10건 이하 · 총 7건 · 번호 1만, 이전 · 다음 비활성, 목록 개수 비활성', bar(false, '7', <Pagination total={1} defaultPage={1} showBoundaryControls={false} />, <>{size('10개씩 보기', true)}<FullView /></>)],
          ['5. 결과 없음 · 총 0건만 표시, 페이지네이션 · 우측 영역 숨김', bar(false, '0', null, null)],
        ]}
      />
    );
  },

  statusbar_pivot: () => {
    // 스펙: 좌 [전체 펼치기] · [전체 접기] | 요약 카운트("총 4개 기준 A · 16건") → 우 부가 정보 · 전체보기. 페이지네이션 없음, 높이 56 고정
    const bar = (on: boolean | string[], state: 'collapsed' | 'expanded' | 'empty', extra?: boolean) => {
      const n = mk(on);
      return (
        <Card pad={0} style={{ overflow: 'hidden' }}>
          {state === 'collapsed' ? <TableSlot name="table_pivot (전체 접힘)" /> : null}
          <StatusBar top={state === 'collapsed'}>
            <Side>
              {state === 'empty' ? (
                <Count>
                  총 <Em>0</Em>개
                </Count>
              ) : (
                <>
                  {n('1-1', <Button type="text" appearance="base" size="fixed" label="전체 펼치기" state={state === 'expanded' ? 'disabled' : undefined} disabled={state === 'expanded'} />)}
                  <Dot />
                  {n('1-2', <Button type="text" appearance="base" size="fixed" label="전체 접기" state={state === 'collapsed' ? 'disabled' : undefined} disabled={state === 'collapsed'} />)}
                  <Divider direction="vertical" type="solid" length={tok('size-16')} />
                  {n(
                    '1-3',
                    <Row gap={8} style={{ flexShrink: 0 }}>
                      <Count>
                        총 <Em>4</Em>개 기준 A
                      </Count>
                      <Dot />
                      <Count>
                        <Em>16</Em>건
                      </Count>
                    </Row>,
                  )}
                </>
              )}
            </Side>
            {state === 'empty' ? null : (
              <Side end>
                {extra ? <Extra n={['1-4', '1-4-1']} /> : null}
                {n('1-5', <FullView />)}
              </Side>
            )}
          </StatusBar>
        </Card>
      );
    };
    return (
      <States
        note="피벗형 테이블 전용 스테이터스 바. 전체 펼치기 · 접기, 요약 카운트, 전체보기. 모든 결과를 한 화면에 보여 페이지네이션 · 목록 개수는 두지 않는다."
        items={[
          ['1. 첫 화면 · 전체 접힘 · [전체 접기] 비활성, 요약 카운트 총 4개 기준 A · 16건', bar(true, 'collapsed')],
          ['2. 모두 펼침 · 부가 정보 사용 · [전체 펼치기] 비활성, 우측 문의 연락처 · 관련 업무 링크 → 전체보기', bar(false, 'expanded', true)],
          ['3. 데이터 없음 · 요약 카운트 총 0개만 표시', bar(false, 'empty')],
        ]}
      />
    );
  },

  statusbar_scroll: () => {
    // 스펙: 좌 "표시 n건 | 총 N건"(표시 건수만 강조) → 가운데 로드 상태 안내(항상 가운데) → 우 부가 정보 · 전체보기. 페이지네이션 · 목록 개수 없음
    const bar = (on: boolean | string[], shown: string, total: string, msg: string | null, extra?: boolean, slot?: boolean) => {
      const n = mk(on);
      return (
      <Card pad={0} style={{ overflow: 'hidden' }}>
        {slot ? <TableSlot name="스크롤 로딩 테이블" /> : null}
        <StatusBar top={!!slot}>
          <Side>
            {n(
              '1-1',
              <Row gap={8} style={{ flexShrink: 0 }}>
                <Count>
                  표시 <Em>{shown}</Em>건
                </Count>
                <Divider direction="vertical" type="solid" length={tok('size-16')} />
                <Count>총 {total}건</Count>
              </Row>,
            )}
          </Side>
          {msg
            ? n(
                '1-2',
                <Text size={14} tone="faint" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                  {msg}
                </Text>,
              )
            : null}
          {msg ? (
            <Side end>
              {extra ? <Extra accent n={['1-3', '1-3-1']} /> : null}
              {n('1-4', <FullView />)}
            </Side>
          ) : null}
        </StatusBar>
      </Card>
      );
    };
    return (
      <States
        note="스크롤로 이어 불러오는 표 아래 스테이터스 바. 페이지네이션 대신 표시 건수와 로드 상태 안내를 보인다."
        items={[
          ['1. 기본 · 이어 불러오기 가능 · 표시 42건 | 총 142건, 가운데 이어서 불러오기 안내', bar(['1-1', '1-2', '1-4'], '42', '142', '아래로 스크롤하면 이어서 불러옵니다', false, true)],
          ['2. 부가 정보 사용 · 우측 문의 연락처 · 관련 업무 바로가기(강조 링크) → 전체보기', bar(['1-3'], '42', '142', '아래로 스크롤하면 이어서 불러옵니다', true)],
          ['3. 추가 로드 중 · 가운데 안내 "불러오는 중입니다"', bar(false, '42', '142', '불러오는 중입니다')],
          ['4. 모두 불러옴 · 표시 142건 | 총 142건, "모든 데이터를 불러왔습니다"', bar(false, '142', '142', '모든 데이터를 불러왔습니다')],
          ['5. 결과 없음 · 표시 0건 | 총 0건만 표시', bar(false, '0', '0', null)],
        ]}
      />
    );
  },

  statusbar_tree: () => {
    // 스펙: 좌 "펼침 레벨" 라벨 → 펼침 레벨 select → 총 건수, 가운데 안내(항상 가운데), 우 부가 정보 · 전체보기. 예시 순서: 기본 → 부가 정보 → 모두 불러옴 → 첫 로딩 → 결과 없음
    type K = 'base' | 'extra' | 'done' | 'loading' | 'empty';
    const bar = (on: boolean, k: K) => {
      const n = mk(on);
      const left =
        k === 'loading' ? (
          <Skeleton shape="rectangle" />
        ) : k === 'empty' ? (
          <Count>
            총 <Em>0</Em>건
          </Count>
        ) : (
          <>
            {n(
              '1-1',
              <>
                <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
                  펼침 레벨
                </Text>
                <Select size="medium" importance="none" state="selected" options={['1레벨', '2레벨', '전체']} defaultValue={k === 'done' ? '전체' : '1레벨'} width={W(3)} minWidth={0} />
              </>,
            )}
            {n(
              '1-2',
              <Count>
                총 <Em>72</Em>건
              </Count>,
            )}
          </>
        );
      const full = k !== 'loading' && k !== 'empty';
      return (
        <Card pad={0} style={{ overflow: 'hidden' }}>
          {on ? <TableSlot name="table_tree" /> : null}
          <StatusBar top={on}>
            <Side>
              <Row gap={12}>{left}</Row>
            </Side>
            {full
              ? n(
                  '1-3',
                  <Text size={14} tone="faint" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>
                    {k === 'done' ? '모두 불러왔습니다' : '아래로 스크롤하면 이어서 불러옵니다'}
                  </Text>,
                )
              : null}
            {full ? (
              <Side end>
                {k === 'extra' ? <Extra accent n={['1-4', '1-4-1']} /> : null}
                {n('1-5', <FullView />)}
              </Side>
            ) : null}
          </StatusBar>
        </Card>
      );
    };
    return (
      <States
        note="트리형 테이블 전용 스테이터스 바. 좌측 펼침 레벨 선택 · 총 건수, 가운데 스크롤 로드 안내, 우측 전체보기. 페이지네이션은 두지 않는다."
        items={[
          ['1. 기본 · 이어 불러오기 가능 · 펼침 레벨 1레벨, 총 72건', bar(true, 'base')],
          ['2. 부가 정보 사용 · 우측 문의 연락처 · 관련 업무 바로가기(강조 링크) → 전체보기', bar(false, 'extra')],
          ['3. 모두 불러옴 · 펼침 레벨 전체, "모두 불러왔습니다"', bar(false, 'done')],
          ['4. 첫 로딩 · 좌측 스켈레톤만 표시', bar(false, 'loading')],
          ['5. 결과 없음 · 총 0건만 표시', bar(false, 'empty')],
        ]}
      />
    );
  },
};
