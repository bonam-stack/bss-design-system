// 등록 UI 패턴 동작 예시 · table (패턴 id → 직접 해보기). 틀과 규칙은 ./kit.tsx
// 상태 그림(previews/table.tsx)과 같은 블록을 DS 컴포넌트로 다시 그리고, 스펙의 동작(정렬 · 행 hover · 행 액션 · 끌어서 순서 바꾸기 · 펼침 · 인라인 편집 · 선택 · 집계)을 화면 안 상태로 흉내 낸다.
// 표는 CSS grid에 GridHeader · GridCell · GridRowHeader를 직접 놓는다. 행은 display: contents 묶음이라 행 hover · 클릭을 묶음에서 받고, 같은 행 칸에 같은 state를 준다.
// 대화상자 · 사이드 패널 · 토스트는 예시 틀(position: relative) 안에 띄운다 (포털 화면 전체를 덮지 않게).
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, HTMLAttributes, KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode, Ref } from 'react';
import { Badge, Button, Dialog, FilterChip, GridCell, GridHeader, GridNumber, GridRowHeader, GridText, LookupField, Scrollbar, SidePanel, TextField, Toast, Tooltip, tok } from '../../../ds';
import { Select } from '../pick';
import type { CheckboxSelection, GridCellProps } from '../../../ds';
import type { BadgeTone } from '../../../ds/components/Badge';
import { Card, DataItem, Row, Stack, Text } from '../kit';
import { Try } from './kit';

// ---------- 공통 도우미 ----------

type Align = 'left' | 'center' | 'right';
type CellState = NonNullable<GridCellProps['state']>;
type Active = NonNullable<GridCellProps['active']>;
type Dir = 'asc' | 'desc';
interface Sort {
  key: string;
  dir: Dir;
}

/** 열 너비: size-40 배수 */
const W = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 남는 폭 */
const FR = 'minmax(0, 1fr)';
/** 구분선 */
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;

const fmt = (n: number) => n.toLocaleString('ko-KR');
const signed = (n: number) => (n > 0 ? `+${fmt(n)}` : fmt(n));
const pct = (n: number, sign?: boolean) => `${sign && n > 0 ? '+' : ''}${n.toFixed(1)}%`;

/** 헤더 정렬: 같은 열을 누르면 오름차순 ↔ 내림차순, 다른 열을 누르면 그 열 오름차순(이전 열은 미정렬) */
function useSort(init: Sort | null) {
  const [sort, setSort] = useState<Sort | null>(init);
  const toggle = (key: string) => setSort((s) => (s && s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }));
  return [sort, toggle] as const;
}
function sortBy<T>(list: T[], sort: Sort | null, get: (t: T, key: string) => string | number): T[] {
  if (!sort) return list;
  const m = sort.dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    const x = get(a, sort.key);
    const y = get(b, sort.key);
    return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'ko')) * m;
  });
}

/** 열 정의: key 정렬 키, w 열 너비(기본 남는 폭), trend면 '+' · '-'로 시작하는 숫자에 증감 색, head는 헤더 칸을 직접 */
interface Col {
  key: string;
  label: string;
  align?: Align;
  w?: string;
  sort?: boolean;
  trend?: boolean;
  head?: ReactNode;
  /** 고정열: 가로 스크롤해도 왼쪽에 붙는 위치(left). edge면 오른쪽 경계 실선 */
  fixed?: string;
  edge?: boolean;
}
/** 고정열 칸 스타일 (sticky + 경계선) */
const fixedStyle = (c: Col): CSSProperties | undefined => (c.fixed === undefined ? undefined : { position: 'sticky', left: c.fixed, zIndex: 1, borderRight: c.edge ? line : undefined });
/** 칸 값: 글자 · '#숫자' · 노드(GridCell 안에 넣는다) 또는 (행 state) => 칸 전체(GridRowHeader 등) */
type Cell = ReactNode | ((s: CellState) => ReactNode);
interface RowDef {
  key: string;
  cells: Cell[];
  /** 행 전체 상태 (selected · disabled). 비우면 hover를 따른다 */
  state?: CellState;
  active?: Active;
  invalid?: number[];
  /** 흐리게 (삭제 예정 행 · 끌고 있는 행 자리) */
  dim?: number;
  strike?: boolean;
  strong?: boolean;
  onClick?: (e: ReactMouseEvent<HTMLDivElement>) => void;
  /** 행 바로 아래 전체 폭 줄 (확장 영역) */
  after?: ReactNode;
  label?: string;
}

/** 정렬 헤더: 정렬 중이면 제목 뒤에 방향(↑ 오름차순 · ↓ 내림차순)을 붙인다 (GridHeader 정렬 아이콘은 방향을 그리지 않는다) */
function Head({ c, i, last, sort, onSort, onOver }: { c: Col; i: number; last: number; sort?: Sort | null; onSort?: (key: string) => void; onOver?: () => void }) {
  const on = !!sort && sort.key === c.key;
  return (
    <GridHeader
      data-col={c.label}
      label={on ? `${c.label} ${sort.dir === 'asc' ? '↑' : '↓'}` : c.label}
      align={c.align ?? 'left'}
      showSort={!!c.sort}
      onSort={c.sort ? () => onSort?.(c.key) : undefined}
      aria-sort={c.sort ? (on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
      showLeadingSpace={i === 0}
      showTrailingSpace={i === last}
      width="100%"
      onMouseOver={onOver}
      style={fixedStyle(c)}
    />
  );
}

/** 칸 하나 그리기 (표 · 끌고 있는 행 그림이 함께 쓴다) */
function renderCell(cols: Col[], v: Cell, ci: number, r: RowDef, s: CellState) {
  if (typeof v === 'function') return v(s);
  const c = cols[ci];
  const align = c.align ?? 'left';
  let body: ReactNode = v;
  if (typeof v === 'string') {
    if (v.startsWith('#')) {
      const num = v.slice(1);
      const trend = c.trend ? (num.startsWith('+') ? 'positive' : num.startsWith('-') ? 'negative' : 'none') : 'none';
      body = <GridNumber value={num} trend={trend} emphasis={r.strong ? 'strong' : 'default'} />;
    } else body = <GridText text={v} align={align} emphasis={r.strong ? 'strong' : 'default'} style={r.strike ? { textDecoration: 'line-through' } : undefined} />;
  }
  return (
    <GridCell
      align={align}
      state={s}
      active={r.active}
      invalid={r.invalid?.includes(ci)}
      showLeadingSpace={ci === 0}
      showTrailingSpace={ci === cols.length - 1}
      width="100%"
      style={{ cursor: r.onClick && s !== 'disabled' ? 'pointer' : undefined, opacity: r.dim, ...fixedStyle(c) }}
    >
      {body}
    </GridCell>
  );
}
const rowLook = (r: RowDef, hov: string | null): CellState => (r.state && r.state !== 'default' ? r.state : hov === r.key ? 'hover' : 'default');

/**
 * 그리드 표 한 벌. 행에 마우스를 올리면 그 행의 모든 칸을 hover로 (hover · onHover를 주면 바깥에서 관리: 고정열 · 스크롤열이 함께 쓴다).
 * 행 묶음(display: contents)에 data-row를 달아 행 첫 칸의 자리를 잴 수 있게 한다.
 */
function Table({ cols, rows, sort, onSort, hover, onHover, empty, overlay, gridRef, style, label }: { cols: Col[]; rows: RowDef[]; sort?: Sort | null; onSort?: (key: string) => void; hover?: string | null; onHover?: (key: string | null) => void; empty?: ReactNode; overlay?: ReactNode; gridRef?: Ref<HTMLDivElement>; style?: CSSProperties; label?: string }) {
  const [own, setOwn] = useState<string | null>(null);
  const hov = onHover ? (hover ?? null) : own;
  const setHov = onHover ?? setOwn;
  const last = cols.length - 1;
  return (
    <div ref={gridRef} role="grid" aria-label={label} onMouseLeave={onHover ? undefined : () => setOwn(null)} style={{ position: 'relative', display: 'grid', gridTemplateColumns: cols.map((c) => c.w ?? FR).join(' '), minWidth: 0, ...style }}>
      {cols.map((c, i) => (
        <Fragment key={`h-${c.key}`}>{c.head ?? <Head c={c} i={i} last={last} sort={sort} onSort={onSort} onOver={() => setHov(null)} />}</Fragment>
      ))}
      {rows.map((r) => {
        const s = rowLook(r, hov);
        return (
          <Fragment key={r.key}>
            <div role="row" aria-label={r.label} data-row={r.key} style={{ display: 'contents' }} onMouseOver={() => setHov(r.key)} onClick={s === 'disabled' ? undefined : r.onClick}>
              {r.cells.map((v, ci) => (
                <Fragment key={ci}>{renderCell(cols, v, ci, r, s)}</Fragment>
              ))}
            </div>
            {r.after ?? null}
          </Fragment>
        );
      })}
      {!rows.length && empty ? (
        <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: `${tok('space-40')} 0`, borderBottom: line }}>
          <Text size={14} tone="muted">
            {empty}
          </Text>
        </div>
      ) : null}
      {overlay}
    </div>
  );
}

/** 행 첫 칸의 자리 (기준 상자 안 좌표) */
function rowRect(host: HTMLElement | null, key: string, base: HTMLElement | null) {
  const el = host?.querySelector(`[data-row="${key}"]`)?.firstElementChild;
  if (!el || !base) return null;
  const r = el.getBoundingClientRect();
  const b = base.getBoundingClientRect();
  return { top: r.top - b.top, h: r.height };
}

/** 상태 배지 (basic · fixed · strong) */
const st = (label: string, tone: BadgeTone) => <Badge type="basic" tone={tone} size="fixed" emphasis="strong" label={label} showLeadingIcon={false} />;
/** 상태 배지 (dot) */
const dot = (label: string, tone: BadgeTone = 'neutral') => <Badge type="dot" tone={tone} size="fixed" label={label} />;

/** 예시 틀: 대화상자 · 패널 · 토스트가 이 안에 뜬다 */
const Frame = ({ children, minHeight }: { children: ReactNode; minHeight?: string }) => <div style={{ position: 'relative', minWidth: 0, minHeight }}>{children}</div>;

/** 표 위 액션영역 · 표 아래 스테이터스 바 (왼쪽 · 오른쪽) */
const Bar = ({ left, right, bottom }: { left?: ReactNode; right?: ReactNode; bottom?: boolean }) => (
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: `${tok('space-8')} ${tok('space-16')}`,
      minHeight: tok('size-56'),
      boxSizing: 'border-box',
      padding: `${tok('space-12')} ${tok('space-16')}`,
      borderBottom: bottom ? undefined : line,
      borderTop: bottom ? line : undefined,
    }}
  >
    <Row gap={8} wrap>
      {left}
    </Row>
    <Row gap={8} wrap>
      {right}
    </Row>
  </div>
);

/** 건수 (강조 숫자 + 단위) */
const Count = ({ n, unit = '건', pre }: { n: number | string; unit?: string; pre?: string }) => (
  <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
    {pre}
    <Text size={14} weight={600} tone="brand">
      {typeof n === 'number' ? fmt(n) : n}
    </Text>
    {unit}
  </Text>
);

/** 성공 토스트 (예시 틀 아래 가운데, 잠시 뒤 사라짐) */
function useToast() {
  const [msg, setMsg] = useState<string | null>(null);
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const show = (m: string) => {
    setMsg(m);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setMsg(null), 2600);
  };
  const node = msg ? (
    <div role="status" style={{ position: 'absolute', left: '50%', bottom: tok('space-24'), transform: 'translateX(-50%)', zIndex: 30, pointerEvents: 'none' }}>
      <Toast status="success" message={msg} />
    </div>
  ) : null;
  return [node, show] as const;
}

/** 확인 대화상자 (예시 틀을 덮는 뒷배경 + Dialog) */
const Confirm = ({ title, message, ok, danger, onOk, onCancel }: { title: string; message: string; ok: string; danger?: boolean; onOk: () => void; onCancel: () => void }) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 25, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tok('overlay-backdrop-color-bg-default'), borderRadius: tok('radius-8') }}>
    <Dialog title={title} message={message} primaryLabel={ok} primaryVariants={danger ? 'danger' : 'primary'} secondaryLabel="취소" onPrimary={onOk} onSecondary={onCancel} onClose={onCancel} />
  </div>
);

/** 사이드 패널 자리 (예시 틀 오른쪽에 붙는다, 뒤 화면은 계속 조작 가능) */
/** 표가 길면 패널이 스크롤 칸 위(--stick-top: 넓은 화면은 판 안 0, 좁은 화면은 포털 머리 아래)에 붙어 따라오고(sticky), 높이는 틀 높이와 size-360 × 1.75 중 작은 쪽 */
const PanelSlot = ({ children }: { children: ReactNode }) => (
  <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, zIndex: 15 }}>
    <div style={{ position: 'sticky', top: 'var(--stick-top, 0)', display: 'flex', height: `min(100%, calc(${tok('size-360')} * 1.75))` }}>{children}</div>
  </div>
);

/** 체크박스 행 머리 */
const checkCell = (on: boolean, s: CellState, onToggle?: () => void, label?: string) => <GridRowHeader type="checkbox" state={s} selection={on ? 'checked' : 'unchecked'} onSelectionChange={onToggle} showLeadingSpace width="100%" aria-label={label} />;
/** 체크박스 헤더 (전체 선택) */
const checkHead = (selection: CheckboxSelection, onToggle: () => void) => <GridHeader content="checkbox" align="center" selection={selection} onSelectionChange={onToggle} showLeadingSpace width="100%" />;
/** 체크박스(label · input)에서 온 클릭인지: 행 클릭 선택과 겹치지 않게 */
const fromCheckbox = (e: ReactMouseEvent) => !!(e.target as HTMLElement).closest('label, input');

// ---------- 상품 목록 데이터 (일반형 · 멀티선택형) ----------

interface Prod {
  id: number;
  code: string;
  name: string;
  who: string;
  st: [string, BadgeTone];
  date: string;
  fee: number;
}
const PRODS: Prod[] = [
  { id: 1, code: 'CODE-0001', name: '데이터 무제한', who: '홍길동', st: ['운영중', 'success'], date: '2026.01.05', fee: 70000 },
  { id: 2, code: 'CODE-0002', name: '로밍 베이직', who: '김서연', st: ['예정', 'warning'], date: '2026.01.12', fee: 107000 },
  { id: 3, code: 'CODE-0003', name: '갤럭시 다이렉트', who: '박민준', st: ['중지', 'danger'], date: '2026.01.19', fee: 24000 },
  { id: 4, code: 'CODE-0004', name: 'LTE 세이브', who: '이영희', st: ['운영중', 'success'], date: '2026.01.26', fee: 61000 },
  { id: 5, code: 'CODE-0005', name: '통화 100분', who: '최지우', st: ['운영중', 'success'], date: '2026.02.02', fee: 98000 },
  { id: 6, code: 'CODE-0006', name: '5G 프리미엄', who: '홍길동', st: ['예정', 'warning'], date: '2026.02.09', fee: 89000 },
  { id: 7, code: 'CODE-0007', name: '가족 결합 플러스', who: '김서연', st: ['운영중', 'success'], date: '2026.02.16', fee: 55000 },
  { id: 8, code: 'CODE-0008', name: '청소년 안심', who: '박민준', st: ['운영중', 'success'], date: '2026.02.23', fee: 33000 },
  { id: 9, code: 'CODE-0009', name: '실버 케어', who: '이영희', st: ['중지', 'danger'], date: '2026.03.02', fee: 29000 },
  { id: 10, code: 'CODE-0010', name: '태블릿 쉐어링', who: '최지우', st: ['운영중', 'success'], date: '2026.03.09', fee: 11000 },
];
const prodKey = (p: Prod, k: string): string | number => (k === 'code' ? p.code : k === 'name' ? p.name : k === 'who' ? p.who : k === 'st' ? p.st[0] : k === 'date' ? p.date : k === 'fee' ? p.fee : p.id);

/** 상품 상세 사이드 패널 */
const ProdPanel = ({ p, onClose }: { p: Prod; onClose: () => void }) => (
  <PanelSlot>
    <SidePanel
      title="상품 상세"
      onClose={onClose}
      content={
        <Stack gap={12} style={{ padding: `${tok('space-8')} ${tok('space-24')}` }}>
          <DataItem k="코드" v={p.code} />
          <DataItem k="상품명" v={p.name} />
          <DataItem k="담당자" v={p.who} />
          <DataItem k="상태" v={p.st[0]} />
          <DataItem k="등록일" v={p.date} />
          <DataItem k="월 요금" v={`${fmt(p.fee)}원`} />
        </Stack>
      }
      actions={<Button type="square" appearance="base" size="xlarge" label="닫기" onClick={onClose} style={{ flex: 1 }} />}
    />
  </PanelSlot>
);

// ---------- table_basic ----------

function BasicDemo() {
  const [list, setList] = useState(PRODS);
  const [sort, toggle] = useSort({ key: 'date', dir: 'desc' });
  const [sel, setSel] = useState<Set<number>>(() => new Set());
  const [view, setView] = useState<number | null>(null);
  const [ask, setAsk] = useState<number[] | null>(null);
  const [toast, show] = useToast();
  const rows = sortBy(list, sort, prodKey);
  const all = list.length > 0 && list.every((p) => sel.has(p.id));
  const head: CheckboxSelection = all ? 'checked' : sel.size ? 'indeterminate' : 'unchecked';
  const flip = (id: number) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const del = (ids: number[]) => {
    setList((l) => l.filter((p) => !ids.includes(p.id)));
    setSel((s) => new Set([...s].filter((id) => !ids.includes(id))));
    if (view !== null && ids.includes(view)) setView(null);
    setAsk(null);
    show(`${ids.length}건을 삭제했습니다`);
  };
  const viewing = list.find((p) => p.id === view);
  const cols: Col[] = [
    { key: 'check', label: '선택', w: tok('size-44'), head: checkHead(head, () => setSel(all ? new Set() : new Set(list.map((p) => p.id)))) },
    { key: 'no', label: 'No.', align: 'center', w: W(1.5) },
    { key: 'code', label: '코드', sort: true, w: W(3) },
    { key: 'name', label: '상품명', sort: true },
    { key: 'who', label: '담당자', sort: true, w: W(2.5) },
    { key: 'st', label: '상태', align: 'center', sort: true, w: W(2.5) },
    { key: 'date', label: '등록일', sort: true, w: W(3) },
    { key: 'fee', label: '월 요금(원)', align: 'right', sort: true, w: W(3.5) },
    { key: 'act', label: '행 액션', align: 'center', w: W(2.5) },
  ];
  return (
    <Frame>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Bar
          left={
            <>
              <Button type="square" appearance="base" size="medium" label="선택 삭제" disabled={!sel.size} onClick={() => setAsk([...sel])} />
              {sel.size ? <Count n={sel.size} unit="건 선택됨" /> : null}
            </>
          }
        />
        <Table
          label="상품 목록"
          cols={cols}
          sort={sort}
          onSort={toggle}
          empty="등록된 상품이 없습니다"
          rows={rows.map((p, i) => ({
            key: p.code,
            state: sel.has(p.id) || view === p.id ? 'selected' : undefined,
            cells: [
              (s: CellState) => checkCell(sel.has(p.id), s, () => flip(p.id), `${i + 1}행 선택`),
              String(i + 1),
              p.code,
              p.name,
              p.who,
              st(...p.st),
              p.date,
              `#${fmt(p.fee)}`,
              <Row gap={4} justify="center">
                <Button type="iconPlain" appearance="base" size="small" icon="line/side-panel" label="상세 조회" onClick={() => setView(p.id)} />
                <Button type="iconPlain" appearance="base" size="small" icon="line/delete" label="삭제" onClick={() => setAsk([p.id])} />
              </Row>,
            ],
          }))}
        />
        <Bar bottom left={<Count n={list.length} pre="총 " />} />
      </Card>
      {viewing ? <ProdPanel p={viewing} onClose={() => setView(null)} /> : null}
      {ask ? <Confirm title="상품 삭제" message={`${ask.length}건을 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`} ok="삭제" danger onOk={() => del(ask)} onCancel={() => setAsk(null)} /> : null}
      {toast}
    </Frame>
  );
}

// ---------- table_big ----------

interface Log {
  id: string;
  time: string;
  lv: [string, BadgeTone];
  ev: string;
  svc: string;
  ac: string;
  uid: string;
  name: string;
  dep: string;
  ip: string;
  ms: number;
  fee: number;
}
const LV: [string, BadgeTone][] = [
  ['INFO', 'info'],
  ['WARN', 'warning'],
  ['ERROR', 'danger'],
  ['DEBUG', 'neutral'],
];
const LOG_SRC: [string, number, string, string, string, string, string, string, number, number][] = [
  ['09:12', 0, '로그인', '인증', '조회', 'hong01', '홍길동', '영업팀', 85, 70000],
  ['09:08', 1, '상품조회', '상품', '조회', 'kim02', '김서연', '마케팅팀', 1240, 107000],
  ['09:02', 2, '상품수정', '상품', '수정', 'park03', '박민준', '운영팀', 320, 24000],
  ['08:57', 3, '상품삭제', '상품', '삭제', 'lee04', '이영희', '영업팀', 96, 61000],
  ['08:51', 0, '요금조회', '요금', '조회', 'choi05', '최지우', '고객팀', 142, 98000],
  ['08:46', 1, '가입신청', '가입', '등록', 'jung06', '정하늘', '영업팀', 870, 55000],
  ['08:40', 0, '로그아웃', '인증', '조회', 'kang07', '강민호', '운영팀', 64, 33000],
  ['08:33', 2, '결제실패', '결제', '수정', 'yoon08', '윤서준', '고객팀', 2310, 89000],
  ['08:29', 3, '배치실행', '배치', '등록', 'batch', '시스템', '운영팀', 4120, 29000],
  ['08:21', 0, '상품조회', '상품', '조회', 'han10', '한예린', '마케팅팀', 118, 11000],
];
const LOGS: Log[] = LOG_SRC.map(([t, lv, ev, svc, ac, uid, name, dep, ms, fee], i) => ({ id: `LOG-${String(i + 1).padStart(4, '0')}`, time: `2025.03.04 ${t}`, lv: LV[lv], ev, svc, ac, uid, name, dep, ip: `211.234.${18 + (i % 3)}.${42 + i * 7}`, ms, fee }));
const logKey = (l: Log, k: string): string | number => {
  const v = (l as unknown as Record<string, unknown>)[k];
  return k === 'lv' ? l.lv[0] : typeof v === 'number' ? v : String(v);
};

function BigDemo() {
  const [list, setList] = useState(LOGS);
  const [sort, toggle] = useSort({ key: 'time', dir: 'desc' });
  const [hov, setHov] = useState<string | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [ask, setAsk] = useState<string | null>(null);
  const [toast, show] = useToast();
  const [bar, setBar] = useState({ ratio: 100, pos: 0 });
  const [qa, setQa] = useState<{ top: number; h: number } | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const regionRef = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const rows = sortBy(list, sort, logKey);

  // 가로 스크롤바: 보이는 비율 · 위치
  const sync = () => {
    const el = scroller.current;
    if (!el) return;
    // 고정열 폭은 빼고 스크롤열 기준으로 잰다
    const head = el.querySelector('[data-col="코드"]');
    const fixedW = head ? head.getBoundingClientRect().right - el.getBoundingClientRect().left : 0;
    const over = el.scrollWidth - el.clientWidth;
    setBar({ ratio: Math.min(100, ((el.clientWidth - fixedW) / Math.max(1, el.scrollWidth - fixedW)) * 100), pos: over > 0 ? (el.scrollLeft / over) * 100 : 0 });
  };
  useLayoutEffect(() => {
    sync();
    const ro = new ResizeObserver(sync);
    if (scroller.current) ro.observe(scroller.current);
    return () => ro.disconnect();
  }, []);
  // 퀵 액션: 마우스를 올린 행 높이에 맞춰 스크롤열 보이는 오른쪽 끝에
  useLayoutEffect(() => {
    setQa(hov ? rowRect(gridRef.current, hov, regionRef.current) : null);
  }, [hov, sort, list]);
  // 스크롤바 끌기 · 누르기: 막대 위치 → 스크롤 위치
  const drag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = scroller.current;
    if (!el || (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    const b = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width));
    el.scrollLeft = ratio * (el.scrollWidth - el.clientWidth);
  };
  const state = (l: Log): CellState | undefined => (view === l.id ? 'selected' : undefined);
  const viewing = list.find((l) => l.id === view);
  // 고정열(No. · 코드, 오른쪽 실선 경계)은 sticky로 왼쪽에 붙고, 나머지 스크롤열과 한 표라 행 높이 · hover가 늘 맞는다
  const cols: Col[] = [
    { key: 'no', label: 'No.', align: 'center', w: W(1.5), fixed: '0' },
    { key: 'id', label: '코드', sort: true, w: W(2.75), fixed: W(1.5), edge: true },
    { key: 'time', label: '발생시각', sort: true, w: W(4.25) },
    { key: 'lv', label: '레벨', align: 'center', sort: true, w: W(2.5) },
    { key: 'ev', label: '이벤트유형', sort: true, w: W(3) },
    { key: 'svc', label: '서비스', sort: true, w: W(2.5) },
    { key: 'ac', label: '액션', sort: true, w: W(2.25) },
    { key: 'uid', label: '사용자ID', sort: true, w: W(3) },
    { key: 'name', label: '사용자명', sort: true, w: W(3) },
    { key: 'dep', label: '부서', sort: true, w: W(2.5) },
    { key: 'ip', label: 'IP주소', sort: true, w: W(3.5) },
    { key: 'ms', label: '응답(ms)', align: 'right', sort: true, w: W(3) },
    { key: 'fee', label: '월 요금(원)', align: 'right', sort: true, w: W(3.5) },
  ];
  return (
    <Frame>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <div ref={regionRef} style={{ position: 'relative', minWidth: 0 }} onMouseLeave={() => setHov(null)}>
          <div ref={scroller} data-scroller="" onScroll={sync} style={{ overflowX: 'auto', scrollbarWidth: 'none' }}>
            <Table
              label="로그 조회"
              gridRef={gridRef}
              style={{ width: 'max-content', minWidth: '100%' }}
              cols={cols}
              sort={sort}
              onSort={toggle}
              hover={hov}
              onHover={setHov}
              rows={rows.map((l, i) => ({ key: l.id, state: state(l), cells: [String(i + 1), l.id, l.time, st(...l.lv), l.ev, l.svc, l.ac, l.uid, l.name, l.dep, l.ip, `#${fmt(l.ms)}`, `#${fmt(l.fee)}`] }))}
            />
          </div>
          {hov && qa ? (
            <div
              data-quick-action=""
              style={{ position: 'absolute', right: 0, top: qa.top, height: qa.h, display: 'flex', alignItems: 'center', gap: tok('space-4'), padding: `0 ${tok('space-12')}`, boxSizing: 'border-box', background: tok('table-cell-color-bg-hover'), boxShadow: tok('shadow-small'), zIndex: 2 }}
            >
              <Button type="iconPlain" appearance="base" size="small" icon="line/side-panel" label="상세 조회" onClick={() => setView(hov)} />
              <Button type="iconPlain" appearance="base" size="small" icon="line/delete" label="삭제" onClick={() => setAsk(hov)} />
            </div>
          ) : null}
          {/* 가로 스크롤바: 스크롤열 아래에만 (고정열 폭만큼 비운다) */}
          <div onPointerDown={drag} onPointerMove={drag} style={{ padding: `${tok('space-2')} ${tok('space-4')}`, marginLeft: W(4.25), cursor: 'pointer', touchAction: 'none' }}>
            <Scrollbar direction="horizontal" size="medium" length="100%" thumbRatio={bar.ratio} position={bar.pos} aria-label="가로 스크롤" />
          </div>
        </div>
        <Bar bottom left={<Count n={list.length} pre="총 " />} />
      </Card>
      {viewing ? (
        <PanelSlot>
          <SidePanel
            title="로그 상세"
            onClose={() => setView(null)}
            content={
              <Stack gap={12} style={{ padding: `${tok('space-8')} ${tok('space-24')}` }}>
                <DataItem k="코드" v={viewing.id} />
                <DataItem k="발생시각" v={viewing.time} />
                <DataItem k="레벨" v={viewing.lv[0]} />
                <DataItem k="이벤트" v={`${viewing.ev} · ${viewing.svc} · ${viewing.ac}`} />
                <DataItem k="사용자" v={`${viewing.name}(${viewing.uid}) · ${viewing.dep}`} />
                <DataItem k="IP주소" v={viewing.ip} />
                <DataItem k="응답" v={`${fmt(viewing.ms)}ms`} />
              </Stack>
            }
            actions={<Button type="square" appearance="base" size="xlarge" label="닫기" onClick={() => setView(null)} style={{ flex: 1 }} />}
          />
        </PanelSlot>
      ) : null}
      {ask ? (
        <Confirm
          title="로그 삭제"
          message={`${ask}를 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`}
          ok="삭제"
          danger
          onOk={() => {
            setList((l) => l.filter((x) => x.id !== ask));
            if (view === ask) setView(null);
            setAsk(null);
            setHov(null);
            show('1건을 삭제했습니다');
          }}
          onCancel={() => setAsk(null)}
        />
      ) : null}
      {toast}
    </Frame>
  );
}

// ---------- table_form_drag ----------

/** 드래그 손잡이 (DS 아이콘에 grip-vertical이 없어 점 2 × 3을 토큰으로 그린다) */
function Grip({ lifted, off, ...rest }: { lifted?: boolean; off?: boolean } & HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      role="button"
      tabIndex={off ? -1 : 0}
      aria-label="끌어서 순서 변경"
      aria-disabled={off || undefined}
      aria-pressed={lifted || undefined}
      title={off ? '필터를 적용한 동안에는 순서를 바꿀 수 없습니다' : '끌어서 순서 변경'}
      {...rest}
      style={{
        display: 'grid',
        gridTemplateColumns: `${tok('size-dot-small')} ${tok('size-dot-small')}`,
        gap: `${tok('space-4')} ${tok('space-4')}`,
        padding: tok('space-6'),
        borderRadius: tok('radius-6'),
        cursor: off ? 'not-allowed' : lifted ? 'grabbing' : 'grab',
        background: lifted ? tok('color-bg-neutral-muted') : undefined,
        opacity: off ? 0.4 : undefined,
        touchAction: 'none',
        outlineColor: tok('color-border-brand-strong-default'),
      }}
    >
      {Array.from({ length: 6 }, (_, i) => (
        <span key={i} style={{ width: tok('size-dot-small'), height: tok('size-dot-small'), borderRadius: tok('radius-full'), background: tok(lifted ? 'color-fg-brand-strong-default' : 'color-fg-neutral-muted-default') }} />
      ))}
    </span>
  );
}

interface Item {
  no: number;
  code: string;
  name: string;
  cat: string;
  st: [string, BadgeTone];
  date: string;
  fee: number;
}
const ITEMS: Item[] = [
  ['데이터 무제한 플러스', '모바일', 0, 70000],
  ['로밍 베이직', '로밍', 1, 107000],
  ['갤럭시 다이렉트', '단말', 2, 24000],
  ['LTE 세이브', '모바일', 0, 61000],
  ['로밍 패스 7일', '로밍', 0, 33000],
  ['아이폰 슬림 요금', '단말', 1, 89000],
  ['5G 라이트', '모바일', 0, 49000],
  ['해외 데이터 무제한', '로밍', 2, 66000],
  ['태블릿 다이렉트', '단말', 0, 18000],
  ['청소년 데이터', '모바일', 1, 29000],
].map(([name, cat, s, fee], i) => ({
  no: i + 1,
  code: `CODE-${String(i + 1).padStart(4, '0')}`,
  name: name as string,
  cat: cat as string,
  st: ([['완료', 'success'], ['검토', 'warning'], ['이슈', 'danger']] as [string, BadgeTone][])[s as number],
  date: `2026.01.${String(5 + i * 2).padStart(2, '0')}`,
  fee: fee as number,
}));

interface Drag {
  code: string;
  from: number;
  y0: number;
  dy: number;
  tops: number[];
  hs: number[];
  target: number;
}

function DragDemo() {
  const start = ITEMS.map((x) => x.code);
  const [order, setOrder] = useState(start);
  const [saved, setSaved] = useState(start);
  const [cat, setCat] = useState('전체');
  const [ask, setAsk] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [kbd, setKbd] = useState<{ code: string; orig: string[] } | null>(null);
  const [live, setLive] = useState('');
  const [toast, show] = useToast();
  const gridRef = useRef<HTMLDivElement>(null);
  const dirty = order.join() !== saved.join();
  const byCode = (c: string) => ITEMS.find((x) => x.code === c) as Item;
  const visible = order.map(byCode).filter((x) => cat === '전체' || x.cat === cat);
  const off = cat !== '전체' || visible.length <= 1;
  const moved = (from: number, to: number) => (from === to ? '제자리에 놓았습니다' : `${from + 1}번째에서 ${to + 1}번째로 이동했습니다`);

  // 키보드 이동 뒤 손잡이 포커스 유지 (행 순서가 바뀌면 DOM이 옮겨져 포커스가 풀린다)
  useEffect(() => {
    if (kbd) (gridRef.current?.querySelector(`[data-grip="${kbd.code}"]`) as HTMLElement | null)?.focus();
  }, [kbd, order]);

  const down = (e: ReactPointerEvent<HTMLSpanElement>, idx: number, code: string) => {
    if (off || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const g = gridRef.current;
    const rs = visible.map((x) => rowRect(g, x.code, g) ?? { top: 0, h: 0 });
    setDrag({ code, from: idx, y0: e.clientY, dy: 0, tops: rs.map((r) => r.top), hs: rs.map((r) => r.h), target: idx });
  };
  const move = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!drag) return;
    const dy = e.clientY - drag.y0;
    const center = drag.tops[drag.from] + drag.hs[drag.from] / 2 + dy;
    const target = drag.tops.filter((t, i) => i !== drag.from && t + drag.hs[i] / 2 < center).length;
    setDrag({ ...drag, dy, target });
  };
  const up = () => {
    if (!drag) return;
    const next = order.filter((c) => c !== drag.code);
    next.splice(drag.target, 0, drag.code);
    setOrder(next);
    setLive(moved(drag.from, drag.target));
    setDrag(null);
  };
  const key = (e: ReactKeyboardEvent<HTMLSpanElement>, code: string) => {
    if (off) return;
    const idx = order.indexOf(code);
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      if (!kbd) {
        setKbd({ code, orig: order });
        setLive(`${idx + 1}번째 행을 집었습니다. ↑ · ↓로 옮기고 Space로 놓으세요 (Esc 취소)`);
      } else {
        setLive(moved(kbd.orig.indexOf(code), idx));
        setKbd(null);
      }
    } else if (kbd && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const to = Math.min(order.length - 1, Math.max(0, idx + (e.key === 'ArrowUp' ? -1 : 1)));
      const next = order.filter((c) => c !== code);
      next.splice(to, 0, code);
      setOrder(next);
      setLive(`${to + 1}번째 자리`);
    } else if (kbd && e.key === 'Escape') {
      e.preventDefault();
      setOrder(kbd.orig);
      setKbd(null);
      setLive('이동을 취소했습니다');
    }
  };

  const cols: Col[] = [
    { key: 'grip', label: '', align: 'center', w: W(1.25) },
    { key: 'no', label: 'No.', align: 'center', w: W(1.25) },
    { key: 'code', label: '코드', w: W(2.75) },
    { key: 'name', label: '상품명' },
    { key: 'cat', label: '카테고리', w: W(2.25) },
    { key: 'st', label: '상태', align: 'center', w: W(2) },
    { key: 'date', label: '등록일', w: W(2.75) },
    { key: 'fee', label: '월 요금(원)', align: 'right', w: W(3) },
  ];
  const cells = (x: Item, idx: number, lifted: boolean): Cell[] => [
    (s: CellState) => (
      <GridCell align="center" state={s} showLeadingSpace width="100%">
        <Grip lifted={lifted} off={off} data-grip={x.code} onPointerDown={(e) => down(e, idx, x.code)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => setDrag(null)} onKeyDown={(e) => key(e, x.code)} onBlur={() => kbd?.code === x.code && setKbd(null)} />
      </GridCell>
    ),
    String(x.no),
    x.code,
    x.name,
    x.cat,
    st(...x.st),
    x.date,
    `#${fmt(x.fee)}`,
  ];
  const rows: RowDef[] = visible.map((x, idx) => ({ key: x.code, state: kbd?.code === x.code ? 'hover' : undefined, dim: drag?.code === x.code ? 0.35 : undefined, cells: cells(x, idx, kbd?.code === x.code) }));

  // 끌고 있는 행 그림(커서를 따라감) + 놓일 자리 선(브랜드 색 2px)
  let overlay: ReactNode = null;
  if (drag) {
    const others = drag.tops.map((_, i) => i).filter((i) => i !== drag.from);
    const lastO = others[others.length - 1];
    const y = drag.target < others.length ? drag.tops[others[drag.target]] : drag.tops[lastO] + drag.hs[lastO];
    const x = visible[drag.from];
    const r: RowDef = { key: 'ghost', state: 'hover', cells: cells(x, drag.from, true) };
    overlay = (
      <>
        <span data-drop-line="" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: y, height: tok('border-width-2'), marginTop: `calc(-1 * ${tok('border-width-1')})`, background: tok('color-fg-brand-strong-default'), zIndex: 6, pointerEvents: 'none' }} />
        <div
          data-drag-ghost=""
          aria-hidden="true"
          style={{ position: 'absolute', left: 0, right: 0, top: drag.tops[drag.from] + drag.dy, display: 'grid', gridTemplateColumns: cols.map((c) => c.w ?? FR).join(' '), boxShadow: tok('shadow-medium'), zIndex: 5, pointerEvents: 'none' }}
        >
          {r.cells.map((v, ci) => (
            <Fragment key={ci}>{renderCell(cols, v, ci, r, 'hover')}</Fragment>
          ))}
        </div>
      </>
    );
  }
  const applyCat = (v: string) => {
    if (dirty) setAsk(v);
    else setCat(v);
  };
  return (
    <Frame>
      <Card pad={0} style={{ overflow: 'visible' }}>
        <Bar
          left={
            <>
              <Text size={14} tone="muted">
                카테고리
              </Text>
              <Select size="medium" options={['전체', '모바일', '로밍', '단말']} value={cat} onChange={applyCat} width={W(3.5)} aria-label="카테고리 필터" />
              <Text size={12} tone={off && cat !== '전체' ? 'danger' : 'muted'} style={{ whiteSpace: 'nowrap' }}>
                {cat !== '전체' ? '필터를 적용한 동안에는 순서를 바꿀 수 없습니다' : live}
              </Text>
            </>
          }
          right={
            <Button
              type="square"
              appearance="primary"
              size="medium"
              label="순서 저장"
              disabled={!dirty}
              onClick={() => {
                setSaved(order);
                setLive('');
                show('진열 순서를 저장했습니다');
              }}
            />
          }
        />
        <Table label="상품 진열 순서" gridRef={gridRef} cols={cols} rows={rows} overlay={overlay} style={{ userSelect: drag ? 'none' : undefined }} />
        <span aria-live="polite" style={{ position: 'absolute', width: tok('border-width-1'), height: tok('border-width-1'), overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }}>
          {live}
        </span>
      </Card>
      {ask ? (
        <Confirm
          title="저장하지 않은 변경"
          message="저장하지 않은 변경이 있습니다. 이동하면 변경이 사라집니다."
          ok="이동"
          onOk={() => {
            setOrder(saved);
            setCat(ask);
            setAsk(null);
            setLive('');
          }}
          onCancel={() => setAsk(null)}
        />
      ) : null}
      {toast}
    </Frame>
  );
}

// ---------- table_form_expand ----------

interface Line {
  name: string;
  qty: number;
  price: number;
}
interface Recv {
  name: string;
  phone: string;
  addr: string;
  status: string;
}
interface Order {
  id: string;
  who: string;
  date: string;
  items: Line[];
  recv: Recv;
}
const ORDER_ST: Record<string, BadgeTone> = { 접수: 'neutral', '배송 준비': 'info', '배송 중': 'warning', 완료: 'success' };
const ADDRS = ['부산광역시 해운대구 센텀중앙로 55(우동)', '서울특별시 강남구 테헤란로 152(역삼동)', '대전광역시 서구 둔산로 100(둔산동)', '광주광역시 북구 첨단과기로 123(오룡동)'];
const ORDERS: Order[] = [
  { id: '0000001', who: '홍길동', date: '2026.01.05', items: [{ name: '항목 A', qty: 1, price: 6000 }, { name: '항목 B', qty: 2, price: 2000 }], recv: { name: '홍길동', phone: '01012345678', addr: ADDRS[0], status: '접수' } },
  { id: '0000002', who: '김철수', date: '2026.01.06', items: [{ name: '항목 A', qty: 3, price: 6000 }, { name: '항목 C', qty: 1, price: 7000 }], recv: { name: '김철수', phone: '01023456789', addr: ADDRS[1], status: '배송 준비' } },
  { id: '0000003', who: '이영희', date: '2026.01.07', items: [{ name: '항목 B', qty: 2, price: 24000 }], recv: { name: '이영희', phone: '', addr: ADDRS[2], status: '배송 중' } },
  { id: '0000004', who: '박민수', date: '2026.01.08', items: [{ name: '항목 D', qty: 5, price: 2500 }], recv: { name: '박민수', phone: '01045678901', addr: ADDRS[3], status: '완료' } },
  { id: '0000005', who: '최지훈', date: '2026.01.09', items: [{ name: '항목 A', qty: 2, price: 6000 }, { name: '항목 E', qty: 2, price: 30500 }], recv: { name: '최지훈', phone: '01056789012', addr: ADDRS[0], status: '접수' } },
];
const sumAmt = (items: Line[]) => items.reduce((a, l) => a + l.qty * l.price, 0);
const sumQty = (items: Line[]) => items.reduce((a, l) => a + l.qty, 0);

function ExpandDemo() {
  const [list, setList] = useState(ORDERS);
  const [open, setOpen] = useState<string | null>('0000001');
  const [draft, setDraft] = useState<{ items: Line[]; recv: Recv } | null>(() => ({ items: ORDERS[0].items, recv: ORDERS[0].recv }));
  const [err, setErr] = useState<{ name?: string; phone?: string }>({});
  const [ask, setAsk] = useState<{ to: string | null } | null>(null);
  const [toast, show] = useToast();
  const areaRef = useRef<HTMLDivElement>(null);
  const cur = list.find((o) => o.id === open);
  const dirty = !!cur && !!draft && JSON.stringify({ items: cur.items, recv: cur.recv }) !== JSON.stringify(draft);

  const go = (to: string | null) => {
    const o = list.find((x) => x.id === to);
    setOpen(to);
    setDraft(o ? { items: o.items, recv: o.recv } : null);
    setErr({});
    setAsk(null);
  };
  const toggle = (id: string) => {
    const to = open === id ? null : id;
    if (dirty) setAsk({ to });
    else go(to);
  };
  const setRecv = (k: keyof Recv, v: string) => {
    if (!draft) return;
    setDraft({ ...draft, recv: { ...draft.recv, [k]: v } });
    if (k === 'name' || k === 'phone') setErr((e) => ({ ...e, [k]: undefined }));
  };
  const save = () => {
    if (!draft || !cur) return;
    const e: { name?: string; phone?: string } = {};
    if (!draft.recv.name.trim()) e.name = '수령인을 입력해 주세요';
    if (draft.recv.phone && !/^\d{10,11}$/.test(draft.recv.phone)) e.phone = "'-' 없이 숫자 10~11자리로 입력해 주세요";
    setErr(e);
    if (e.name || e.phone) {
      (areaRef.current?.querySelector(`[data-field="${e.name ? 'name' : 'phone'}"] input`) as HTMLInputElement | null)?.focus();
      return;
    }
    setList((l) => l.map((o) => (o.id === cur.id ? { ...o, items: draft.items, recv: draft.recv } : o)));
    setOpen(null);
    setDraft(null);
    show(`${cur.id} 주문을 저장했습니다`);
  };

  const cols: Col[] = [
    { key: 'id', label: '번호', w: W(3.25) },
    { key: 'who', label: '주문자' },
    { key: 'date', label: '주문일', w: W(2.75) },
    { key: 'amt', label: '금액(원)', align: 'right', w: W(2.5) },
    { key: 'qty', label: '수량', align: 'right', w: W(1.75) },
    { key: 'st', label: '상태', align: 'center', w: W(2.5) },
  ];
  const detail = (o: Order) => {
    if (!draft) return null;
    return (
      <div
        ref={areaRef}
        id={`detail-${o.id}`}
        role="region"
        aria-label={`${o.id} ${o.who} 주문 상세`}
        style={{ gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: tok('space-24'), padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-16')}`, background: tok('color-bg-base'), borderBottom: line }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-40'), flexWrap: 'wrap' }}>
          <Stack gap={12} style={{ flex: '1 1 0', minWidth: W(9) }}>
            <Row gap={8}>
              <Text size={14} weight={600}>
                상세목록
              </Text>
              <Count n={draft.items.length} />
              <span style={{ marginLeft: 'auto' }}>
                <Button
                  type="square"
                  appearance="base"
                  size="medium"
                  label="항목추가"
                  onClick={() => setDraft({ ...draft, items: [...draft.items, { name: `추가 항목 ${draft.items.length + 1}`, qty: 1, price: 3000 }] })}
                />
              </span>
            </Row>
            <Table
              cols={[
                { key: 'n', label: '항목', w: FR },
                { key: 'q', label: '수량', align: 'right', w: W(2) },
                { key: 'p', label: '단가(원)', align: 'right', w: W(2.5) },
                { key: 's', label: '소계(원)', align: 'right', w: W(2.5) },
              ]}
              rows={draft.items.map((l, i) => ({ key: String(i), cells: [l.name, `#${fmt(l.qty)}`, `#${fmt(l.price)}`, `#${fmt(l.qty * l.price)}`] }))}
            />
          </Stack>
          <Stack gap={12} style={{ width: W(7.5), flexShrink: 0 }}>
            <Text size={14} weight={600}>
              수령정보
            </Text>
            <div data-field="name">
              <TextField size="medium" showLabel label="수령인" importance="required" showRequired={false} value={draft.recv.name} onChange={(v) => setRecv('name', v)} invalid={!!err.name} helperText={err.name} showHelperText={!!err.name} aria-required="true" width="100%" />
            </div>
            <div data-field="phone">
              <TextField size="medium" showLabel label="휴대폰" placeholder="'-' 없이 입력" value={draft.recv.phone} onChange={(v) => setRecv('phone', v)} invalid={!!err.phone} helperText={err.phone} showHelperText={!!err.phone} width="100%" />
            </div>
            <LookupField size="medium" showLabel label="주소" actionType="round" showActionButton actionLabel="주소검색" value={draft.recv.addr} onSearch={() => setRecv('addr', ADDRS[(ADDRS.indexOf(draft.recv.addr) + 1) % ADDRS.length])} width="100%" />
            <Select size="medium" showLabel label="상태" options={Object.keys(ORDER_ST)} value={draft.recv.status} onChange={(v) => setRecv('status', v)} state="selected" width="100%" />
          </Stack>
        </div>
        <Row gap={8} justify="flex-end">
          <Button type="square" appearance="base" size="medium" label="취소" onClick={() => go(null)} />
          <Button type="square" appearance="primary" size="medium" label="저장" disabled={!dirty} onClick={save} />
        </Row>
      </div>
    );
  };
  return (
    <Frame>
      <Card pad={0} style={{ overflow: 'visible' }}>
        <Table
          label="주문 목록"
          cols={cols}
          rows={list.map((o) => {
            const on = open === o.id;
            const items = on && draft ? draft.items : o.items;
            return {
              key: o.id,
              state: on ? 'selected' : undefined,
              active: on ? 'edit' : undefined,
              onClick: () => toggle(o.id),
              cells: [
                (s: CellState) => <GridRowHeader type="tree" depth="1" expanded={on} label={o.id} count="" state={s} active={on ? 'edit' : undefined} showLeadingSpace width="100%" style={{ cursor: 'pointer' }} aria-controls={on ? `detail-${o.id}` : undefined} />,
                o.who,
                o.date,
                `#${fmt(sumAmt(items))}`,
                `#${fmt(sumQty(items))}`,
                dot(o.recv.status, ORDER_ST[o.recv.status]),
              ],
              after: on ? detail(o) : null,
            };
          })}
        />
        <Bar bottom left={<Count n={list.length} pre="총 " />} />
      </Card>
      {ask ? <Confirm title="저장하지 않은 변경" message="저장하지 않은 변경이 있습니다. 이동하면 변경이 사라집니다." ok="이동" onOk={() => go(ask.to)} onCancel={() => setAsk(null)} /> : null}
      {toast}
    </Frame>
  );
}

// ---------- table_form_inline ----------

interface Ed {
  key: string;
  no?: number;
  code?: string;
  name: string;
  who: string;
  addr: string;
  isNew?: boolean;
  del?: boolean;
}
const PEOPLE = ['박민준', '최지우', '김서연', '이영희'];
const ED0: Ed[] = [
  { key: 'e1', no: 1, code: 'CUST-0001', name: '김서연', who: '박민준', addr: '서울특별시 강남구 테헤란로 152' },
  { key: 'e2', no: 2, code: 'CUST-0002', name: '최지우', who: '최지우', addr: '부산광역시 해운대구 센텀중앙로 55' },
  { key: 'e3', no: 3, code: 'CUST-0003', name: '이영희', who: '김서연', addr: '대전광역시 서구 둔산로 100' },
  { key: 'e4', no: 4, code: 'CUST-0004', name: '박민수', who: '이영희', addr: '광주광역시 북구 첨단과기로 123' },
  { key: 'e5', no: 5, code: 'CUST-0005', name: '정하늘', who: '박민준', addr: '' },
];
type Errs = Record<string, { name?: string; who?: string }>;

/** 셀 오류 메시지: 셀 아래 툴팁 (마우스 오버 · 포커스 때만) */
function CellTip({ msg, field, onLeave, children }: { msg?: string; field: string; onLeave?: () => void; children: ReactNode }) {
  const [on, setOn] = useState(false);
  return (
    <div
      data-field={field}
      style={{ position: 'relative', width: '100%', minWidth: 0 }}
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => {
        setOn(false);
        onLeave?.();
      }}
    >
      {children}
      {msg && on ? (
        <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 12, width: 'max-content', pointerEvents: 'none' }}>
          <Tooltip role="tooltip" state="error" placement="bottom" align="start" text={msg} />
        </div>
      ) : null}
    </div>
  );
}

function InlineDemo() {
  const [base, setBase] = useState(ED0);
  const [rows, setRows] = useState(ED0);
  const [errs, setErrs] = useState<Errs>({});
  const [pick, setPick] = useState<string | null>(null);
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const [toast, show] = useToast();
  const seq = useRef(1);
  const gridRef = useRef<HTMLDivElement>(null);
  const orig = (k: string) => base.find((r) => r.key === k);
  const dirty = JSON.stringify(rows) !== JSON.stringify(base);

  useEffect(() => {
    if (!focusKey) return;
    (gridRef.current?.querySelector(`[data-row="${focusKey}"] [data-field="name"] input`) as HTMLInputElement | null)?.focus();
    setFocusKey(null);
  }, [focusKey]);

  const patch = (k: string, p: Partial<Ed>) => setRows((rs) => rs.map((r) => (r.key === k ? { ...r, ...p } : r)));
  const setErr = (k: string, f: 'name' | 'who', msg?: string) => setErrs((e) => ({ ...e, [k]: { ...e[k], [f]: msg } }));
  const check = (r: Ed) => ({ name: r.name.trim() ? undefined : '이름을 입력해 주세요', who: r.who ? undefined : '담당자를 선택해 주세요' });
  const add = () => {
    const key = `n${seq.current++}`;
    setRows((rs) => [{ key, name: '', who: '', addr: '', isNew: true }, ...rs]);
    setFocusKey(key);
  };
  const remove = (r: Ed) => {
    if (r.isNew) setRows((rs) => rs.filter((x) => x.key !== r.key));
    else patch(r.key, { del: !r.del });
    setErrs((e) => ({ ...e, [r.key]: {} }));
  };
  const save = () => {
    const e: Errs = {};
    let first: [string, string] | null = null;
    for (const r of rows) {
      if (r.del) continue;
      const c = check(r);
      if (c.name || c.who) {
        e[r.key] = c;
        if (!first) first = [r.key, c.name ? 'name' : 'who'];
      }
    }
    setErrs(e);
    if (first) {
      (gridRef.current?.querySelector(`[data-row="${first[0]}"] [data-field="${first[1]}"] ${first[1] === 'name' ? 'input' : 'button'}`) as HTMLElement | null)?.focus();
      return;
    }
    const added = rows.filter((r) => r.isNew).length;
    const removed = rows.filter((r) => r.del).length;
    const changed = rows.filter((r) => !r.isNew && !r.del && JSON.stringify(r) !== JSON.stringify(orig(r.key))).length;
    let n = Math.max(0, ...base.map((r) => r.no ?? 0));
    const next = rows
      .filter((r) => !r.del)
      .reverse()
      .map((r) => (r.isNew ? { key: r.key, no: ++n, code: `CUST-${String(n).padStart(4, '0')}`, name: r.name, who: r.who, addr: r.addr } : r))
      .reverse();
    setBase(next);
    setRows(next);
    show(`저장했습니다 (추가 ${added} · 수정 ${changed} · 삭제 ${removed})`);
  };

  const cols: Col[] = [
    { key: 'no', label: 'No.', align: 'center', w: W(1.25) },
    { key: 'code', label: '코드', w: W(2.75) },
    { key: 'name', label: '이름', w: W(4) },
    { key: 'who', label: '담당자', w: W(4) },
    { key: 'addr', label: '주소', w: `minmax(${W(8)}, 1fr)` },
    { key: 'act', label: '행 액션', align: 'center', w: W(2) },
  ];
  const picking = rows.find((r) => r.key === pick);
  return (
    <Frame>
      <Card pad={0} style={{ overflow: 'visible' }}>
        <Bar
          left={dirty ? <Text size={12} tone="muted">저장하지 않은 변경이 있습니다</Text> : null}
          right={
            <>
              <Button
                type="square"
                appearance="base"
                size="medium"
                label="변경 취소"
                disabled={!dirty}
                onClick={() => {
                  setRows(base);
                  setErrs({});
                }}
              />
              <Button type="square" appearance="primary" size="medium" label="저장" disabled={!dirty} onClick={save} />
            </>
          }
        />
        <Table
          label="고객 입력 테이블"
          gridRef={gridRef}
          cols={cols}
          rows={rows.map((r) => {
            const e = errs[r.key] ?? {};
            const o = orig(r.key);
            const off = !!r.del;
            return {
              key: r.key,
              label: r.isNew ? '신규 행' : off ? `${r.no}행, 삭제 예정` : undefined,
              state: off ? 'disabled' : undefined,
              active: pick === r.key ? 'search' : undefined,
              dim: off ? 0.5 : undefined,
              strike: off,
              invalid: [e.name ? 2 : -1, e.who ? 3 : -1],
              cells: [
                r.isNew ? '' : String(r.no),
                r.code ?? '-',
                <CellTip msg={e.name} field="name" onLeave={() => (r.isNew || r.name !== o?.name) && setErr(r.key, 'name', check(r).name)}>
                  <TextField size="medium" importance="required" placeholder="이름" value={r.name} onChange={(v) => { patch(r.key, { name: v }); if (v.trim()) setErr(r.key, 'name'); }} invalid={!!e.name} state={off ? 'disabled' : undefined} showClear={false} aria-required="true" aria-label="이름" width="100%" />
                </CellTip>,
                <CellTip msg={e.who} field="who">
                  <Select size="medium" importance="required" placeholder="담당자 선택" options={PEOPLE} value={r.who} onChange={(v) => { patch(r.key, { who: v }); setErr(r.key, 'who'); }} invalid={!!e.who} state={off ? 'disabled' : r.who ? 'selected' : undefined} aria-label="담당자" width="100%" minWidth={0} />
                </CellTip>,
                <LookupField size="medium" actionType="icon" showActionButton placeholder="주소 검색으로 입력" value={r.addr} onSearch={() => setPick(r.key)} state={off ? 'disabled' : undefined} aria-label="주소 검색" width="100%" />,
                // 행 액션 칸은 삭제 예정 행에서도 흐리게 하지 않는다 ([삭제 취소]를 누를 수 있게)
                (s: CellState) => (
                  <GridCell align="center" state={s} showTrailingSpace width="100%">
                    <Button type="icon" appearance="danger" size="medium" icon={off ? 'line/retry' : 'line/delete'} label={off ? '삭제 취소' : '삭제'} onClick={() => remove(r)} />
                  </GridCell>
                ),
              ],
            };
          })}
          empty="등록된 고객이 없습니다. 아래 [행 추가]로 추가해 주세요"
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-8'), background: tok('color-bg-neutral-faint'), borderBottom: line }}>
          <Button type="text" appearance="base" size="fixed" label="행 추가" showLeadingIcon leadingIcon="line/plus" onClick={add} />
        </div>
        <Bar bottom left={<Count n={rows.filter((r) => !r.isNew).length} pre="총 " />} />
      </Card>
      {picking ? (
        <PanelSlot>
          <SidePanel
            title="주소 검색"
            onClose={() => setPick(null)}
            content={
              <Stack gap={4} style={{ padding: `${tok('space-8')} ${tok('space-16')}` }} align="flex-start">
                <Text size={12} tone="muted">
                  예시 주소를 골라 셀에 채웁니다
                </Text>
                {ADDRS.map((a) => (
                  <Button
                    key={a}
                    type="text"
                    appearance={picking.addr.startsWith(a.split('(')[0]) ? 'accent' : 'base'}
                    size="fixed"
                    label={a.split('(')[0]}
                    onClick={() => {
                      patch(picking.key, { addr: a.split('(')[0] });
                      setPick(null);
                    }}
                  />
                ))}
              </Stack>
            }
            actions={<Button type="square" appearance="base" size="xlarge" label="닫기" onClick={() => setPick(null)} style={{ flex: 1 }} />}
          />
        </PanelSlot>
      ) : null}
      {toast}
    </Frame>
  );
}

// ---------- table_multi_select ----------

function MultiDemo() {
  const [list, setList] = useState(PRODS);
  const [sort, toggle] = useSort({ key: 'date', dir: 'desc' });
  const [sel, setSel] = useState<Set<number>>(() => new Set([1, 5, 7]));
  const [ask, setAsk] = useState(false);
  const [toast, show] = useToast();
  const rows = sortBy(list, sort, prodKey);
  const offRow = (p: Prod) => p.st[0] === '중지';
  const pickable = list.filter((p) => !offRow(p));
  const n = sel.size;
  const all = pickable.length > 0 && pickable.every((p) => sel.has(p.id));
  const head: CheckboxSelection = all ? 'checked' : n ? 'indeterminate' : 'unchecked';
  const total = list.filter((p) => sel.has(p.id)).reduce((a, p) => a + p.fee, 0);
  const flip = (id: number) =>
    setSel((s) => {
      const x = new Set(s);
      if (x.has(id)) x.delete(id);
      else x.add(id);
      return x;
    });
  const cols: Col[] = [
    { key: 'check', label: '선택', w: tok('size-44'), head: checkHead(head, () => setSel(all ? new Set() : new Set(pickable.map((p) => p.id)))) },
    { key: 'no', label: 'No.', align: 'center', w: W(1.25) },
    { key: 'code', label: '코드', sort: true, w: W(3) },
    { key: 'name', label: '상품명', sort: true },
    { key: 'who', label: '담당자', sort: true, w: W(2.5) },
    { key: 'st', label: '상태', align: 'center', sort: true, w: W(2.5) },
    { key: 'date', label: '등록일', sort: true, w: W(3) },
    { key: 'fee', label: '월 요금(원)', align: 'right', sort: true, w: W(3.5) },
  ];
  return (
    <Frame>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Bar
          left={
            <>
              <Count n={n} unit="건 선택됨" />
              <Button type="square" appearance="base" size="medium" label="선택 삭제" disabled={!n} onClick={() => setAsk(true)} />
            </>
          }
          right={
            <>
              <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
                선택 합계 {fmt(total)}원
              </Text>
              <Button
                type="square"
                appearance="primary"
                size="medium"
                label="선택 적용"
                disabled={!n}
                onClick={() => {
                  show(`${n}건을 적용했습니다`);
                  setSel(new Set());
                }}
              />
            </>
          }
        />
        <Table
          label="상품 목록"
          cols={cols}
          sort={sort}
          onSort={toggle}
          empty="등록된 상품이 없습니다"
          rows={rows.map((p, i) => {
            const off = offRow(p);
            return {
              key: p.code,
              state: off ? 'disabled' : sel.has(p.id) ? 'selected' : undefined,
              onClick: (e: ReactMouseEvent<HTMLDivElement>) => {
                if (!fromCheckbox(e)) flip(p.id);
              },
              cells: [(s: CellState) => checkCell(sel.has(p.id), s, () => flip(p.id), `${i + 1}행 선택`), String(i + 1), p.code, p.name, p.who, st(...p.st), p.date, `#${fmt(p.fee)}`],
            };
          })}
        />
        <Bar bottom left={<Count n={list.length} pre="총 " />} right={<Text size={12} tone="muted">상태가 중지인 행은 고를 수 없습니다</Text>} />
      </Card>
      {ask ? (
        <Confirm
          title="선택 삭제"
          message={`선택한 ${n}건을 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`}
          ok="삭제"
          danger
          onOk={() => {
            setList((l) => l.filter((p) => !sel.has(p.id)));
            show(`${n}건을 삭제했습니다`);
            setSel(new Set());
            setAsk(false);
          }}
          onCancel={() => setAsk(false)}
        />
      ) : null}
      {toast}
    </Frame>
  );
}

// ---------- table_pivot ----------

interface Leaf {
  name: string;
  A: string;
  B: string;
  C: string;
  m1: number;
  m2: number;
  m3: number;
}
const LEAVES: Leaf[] = Array.from({ length: 16 }, (_, k) => {
  const i = k + 1;
  const m1 = 40000 + ((i * 37) % 17) * 9100;
  return { name: `항목 ${String(i).padStart(2, '0')}`, A: `A${((i * 3) % 4) + 1}`, B: `B${((i * 5 + 1) % 4) + 1}`, C: `C${(i % 3) + 1}`, m1, m2: Math.round(m1 * 0.7 - i * 530), m3: (((i * 7) % 11) - 4) * 1130 + i * 15 };
});
type Dim = 'A' | 'B';

function PivotDemo() {
  const [by, setBy] = useState<Dim>('A');
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [sort, toggle] = useSort({ key: 'sum', dir: 'desc' });
  const val = (x: { m1: number; m2: number; m3: number }, k: string) => (k === 'm1' ? x.m1 : k === 'm2' ? x.m2 : k === 'm3' ? x.m3 : x.m1 + x.m2);
  const add = (xs: { m1: number; m2: number; m3: number }[]) => xs.reduce((a, x) => ({ m1: a.m1 + x.m1, m2: a.m2 + x.m2, m3: a.m3 + x.m3 }), { m1: 0, m2: 0, m3: 0 });
  const names = [...new Set(LEAVES.map((l) => l[by]))];
  const groups = names.map((g) => {
    const items = LEAVES.filter((l) => l[by] === g);
    return { g, items, ...add(items) };
  });
  // 2단 정렬: 그룹을 소계로 먼저, 그룹 안 항목을 같은 기준으로
  const sorted = sort ? sortBy(groups, sort, (x, k) => (k === 'name' ? x.g : val(x, k))) : groups;
  const all = add(LEAVES);
  const fmtV = (x: { m1: number; m2: number; m3: number }) => [`#${fmt(x.m1)}`, `#${fmt(x.m2)}`, `#${signed(x.m3)}`, `#${fmt(x.m1 + x.m2)}`];
  const other: Record<Dim, ('A' | 'B' | 'C')[]> = { A: ['B', 'C'], B: ['A', 'C'] };
  const rows: RowDef[] = [];
  for (const grp of sorted) {
    const on = open.has(grp.g);
    rows.push({
      key: `g-${grp.g}`,
      state: on ? 'selected' : undefined,
      strong: true,
      onClick: () =>
        setOpen((s) => {
          const x = new Set(s);
          if (x.has(grp.g)) x.delete(grp.g);
          else x.add(grp.g);
          return x;
        }),
      cells: [(s: CellState) => <GridRowHeader type="tree" depth="1" expanded={on} label={grp.g} count={`(${grp.items.length})`} state={s} showLeadingSpace width="100%" style={{ cursor: 'pointer' }} />, ...fmtV(grp)],
    });
    if (!on) continue;
    for (const l of sortBy(grp.items, sort, (x, k) => (k === 'name' ? x.name : val(x, k)))) {
      rows.push({
        key: `l-${l.name}`,
        cells: [
          (s: CellState) => (
            <GridRowHeader type="leaf" depth="2" state={s} showLeadingSpace width="100%">
              <Row gap={6}>
                <GridText text={l.name} style={{ flex: '0 0 auto' }} />
                <Text size={12} tone="faint" style={{ whiteSpace: 'nowrap' }}>
                  {other[by].map((d) => l[d]).join(' · ')}
                </Text>
              </Row>
            </GridRowHeader>
          ),
          ...fmtV(l),
        ],
      });
    }
  }
  const num = 'minmax(max-content, 1fr)';
  const cols: Col[] = [
    { key: 'name', label: '항목', w: 'minmax(0, 3fr)' },
    { key: 'm1', label: '지표 1', align: 'right', sort: true, w: num },
    { key: 'm2', label: '지표 2', align: 'right', sort: true, w: num },
    { key: 'm3', label: '지표 3', align: 'right', sort: true, w: num, trend: true },
    { key: 'sum', label: '합계', align: 'right', sort: true, w: num },
  ];
  const tot = (v: string, i: number) => <GridCell type="total" value={v.slice(1)} trend={i === 2 ? (v.startsWith('#-') ? 'negative' : 'positive') : 'none'} showTrailingSpace={i === 3} width="100%" />;
  return (
    <Card pad={0} style={{ overflow: 'visible' }}>
      <Bar
        left={
          <>
            <Text size={14} tone="muted">
              그룹 기준
            </Text>
            <Select
              size="medium"
              options={[
                { value: 'A', label: '지역(A)' },
                { value: 'B', label: '채널(B)' },
              ]}
              value={by}
              onChange={(v) => {
                setBy(v as Dim);
                setOpen(new Set());
              }}
              width={W(3.5)}
              aria-label="그룹 기준"
            />
          </>
        }
        right={<Button type="square" appearance="base" size="medium" label="엑셀 다운로드" disabled />}
      />
      <Table
        label="피벗 집계"
        cols={cols}
        sort={sort}
        onSort={toggle}
        rows={[{ key: 'total', cells: [() => <GridRowHeader type="total" label="총계" showSecondLabel={false} showLeadingSpace width="100%" />, ...fmtV(all).map((v, i) => () => tot(v, i))] }, ...rows]}
      />
      <Bar
        bottom
        left={
          <>
            <Button type="square" appearance="base" size="small" label="전체 펼치기" disabled={open.size === names.length} onClick={() => setOpen(new Set(names))} />
            <Button type="square" appearance="base" size="small" label="전체 접기" disabled={!open.size} onClick={() => setOpen(new Set())} />
          </>
        }
        right={
          <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
            그룹 {names.length}개 · 항목 {LEAVES.length}개 · 펼침 {open.size}개
          </Text>
        }
      />
    </Card>
  );
}

// ---------- table_sum ----------

interface SumItem {
  name: string;
  type: 'A' | 'B' | 'C';
  qty: number;
  amt: number;
  rate: number;
}
const SUM_ITEMS: SumItem[] = [
  { name: '항목 06', type: 'A', qty: 812, amt: 24860000, rate: 6.2 },
  { name: '항목 14', type: 'A', qty: 745, amt: 22540000, rate: 8.1 },
  { name: '항목 05', type: 'A', qty: 631, amt: 19320000, rate: -1.4 },
  { name: '항목 13', type: 'A', qty: 528, amt: 16410000, rate: 0.5 },
  { name: '항목 01', type: 'A', qty: 442, amt: 12498000, rate: 2.3 },
  { name: '항목 02', type: 'B', qty: 903, amt: 27150000, rate: 4.4 },
  { name: '항목 07', type: 'B', qty: 377, amt: 9820000, rate: -3.2 },
  { name: '항목 09', type: 'B', qty: 615, amt: 18740000, rate: 1.8 },
  { name: '항목 03', type: 'C', qty: 288, amt: 7640000, rate: 9.6 },
  { name: '항목 10', type: 'C', qty: 512, amt: 15230000, rate: -0.7 },
  { name: '항목 11', type: 'C', qty: 194, amt: 5120000, rate: 3.1 },
  { name: '항목 12', type: 'C', qty: 701, amt: 21480000, rate: 5.5 },
];
/** 열별 집계 기준 (info 툴팁) */
const SUM_TIP: Record<string, string> = {
  qty: '집계 기준 ∙ 수량\n총계 = 합계 / 평균 = 단순평균',
  amt: '집계 기준 ∙ 금액\n총계 = 합계 / 평균 = 단순평균',
  rate: '집계 기준 ∙ 증감률\n총계 = 가중평균(금액) / 평균 = 단순평균',
  share: '집계 기준 ∙ 구성비(금액)\n총계 = 100% / 평균 = 단순평균',
};

function SumDemo() {
  const [type, setType] = useState<'all' | 'A' | 'B' | 'C'>('A');
  const [sort, toggle] = useSort({ key: 'amt', dir: 'desc' });
  const [tip, setTip] = useState<string | null>(null);
  const data = SUM_ITEMS.filter((x) => type === 'all' || x.type === type);
  const n = data.length;
  const sumQ = data.reduce((a, x) => a + x.qty, 0);
  const sumA = data.reduce((a, x) => a + x.amt, 0);
  const rows = data.map((x) => ({ ...x, share: sumA ? (x.amt / sumA) * 100 : 0 }));
  const sorted = sortBy(rows, sort, (x, k) => (k === 'name' ? x.name : k === 'qty' ? x.qty : k === 'amt' ? x.amt : k === 'rate' ? x.rate : x.share));
  const avg = n ? { qty: Math.round(sumQ / n), amt: Math.round(sumA / n), rate: rows.reduce((a, x) => a + x.rate, 0) / n, share: rows.reduce((a, x) => a + x.share, 0) / n } : { qty: 0, amt: 0, rate: 0, share: 0 };
  const wRate = sumA ? rows.reduce((a, x) => a + x.rate * x.amt, 0) / sumA : 0;
  const label = type === 'all' ? `${fmt(n)}개 항목` : `유형 ${type} · ${fmt(n)}개 항목`;
  const keys = ['name', 'qty', 'amt', 'rate', 'share'];
  const base: Col[] = [
    { key: 'name', label: '항목명', sort: true, w: 'minmax(max-content, 1.5fr)' },
    { key: 'qty', label: '수량', align: 'right', sort: true, w: 'minmax(max-content, 1fr)' },
    { key: 'amt', label: '금액', align: 'right', sort: true, w: 'minmax(max-content, 1.25fr)' },
    { key: 'rate', label: '증감률', align: 'right', sort: true, w: 'minmax(max-content, 1fr)', trend: true },
    { key: 'share', label: '구성비', align: 'right', sort: true, w: 'minmax(max-content, 1fr)' },
  ];
  // 숫자 열 헤더: 정보 아이콘에 마우스를 올리거나 포커스 · 탭하면 집계 기준 툴팁 (헤더 바로 아래, 오른쪽 끝 열은 오른쪽 맞춤)
  const cols: Col[] = base.map((c, i) => {
    if (c.key === 'name') return c;
    const on = !!sort && sort.key === c.key;
    const isInfo = (e: { target: EventTarget }) => !!(e.target as HTMLElement).closest('[data-part="infoButton"]');
    return {
      ...c,
      head: (
        <div style={{ position: 'relative', display: 'flex' }} onMouseOver={(e) => setTip(isInfo(e) ? c.key : null)} onMouseLeave={() => setTip(null)} onFocus={(e) => isInfo(e) && setTip(c.key)} onBlur={() => setTip(null)}>
          <GridHeader
            data-col={c.label}
            label={on ? `${c.label} ${sort.dir === 'asc' ? '↑' : '↓'}` : c.label}
            align="right"
            showSort
            showInfo
            onSort={() => toggle(c.key)}
            onInfo={() => setTip((t) => (t === c.key ? null : c.key))}
            aria-sort={on ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
            showTrailingSpace={i === keys.length - 1}
            width="100%"
          />
          {tip === c.key ? (
            <div style={{ position: 'absolute', top: '100%', ...(i === keys.length - 1 ? { right: 0 } : { left: '50%', transform: 'translateX(-50%)' }), width: 'max-content', zIndex: 6, whiteSpace: 'pre-line', pointerEvents: 'none' }}>
              <Tooltip role="tooltip" placement="bottom" align={i === keys.length - 1 ? 'end' : 'center'} text={SUM_TIP[c.key]} />
            </div>
          ) : null}
        </div>
      ),
    };
  });
  const aggCell = (t: 'average' | 'total', v: string, i: number) => () => <GridCell type={t} size="large" value={v} showTopDivider={t === 'average'} showTrailingSpace={i === 3} width="100%" />;
  const chip = (v: typeof type, label: string) => <FilterChip size="medium" label={label} selection={type === v ? 'selected' : 'unselected'} onSelectionChange={() => setType(v)} />;
  return (
    <Card pad={0} style={{ overflow: 'visible' }}>
      <Bar
        left={
          <>
            {chip('all', '전체')}
            {chip('A', '유형 A')}
            {chip('B', '유형 B')}
            {chip('C', '유형 C')}
          </>
        }
      />
      <Table
        label="합계 통계"
        cols={cols}
        sort={sort}
        onSort={toggle}
        rows={[
          ...sorted.map((x) => ({ key: x.name, cells: [x.name, `#${fmt(x.qty)}`, `#${fmt(x.amt)}`, `#${pct(x.rate, true)}`, `#${pct(x.share)}`] })),
          {
            key: 'avg',
            cells: [() => <GridRowHeader type="average" size="large" label="평균" showTopDivider showLeadingSpace width="100%" />, ...[fmt(avg.qty), fmt(avg.amt), pct(avg.rate, true), pct(avg.share)].map((v, i) => aggCell('average', v, i))],
          },
          {
            key: 'total',
            cells: [() => <GridRowHeader type="total" size="large" label="총계" secondLabel={label} showLeadingSpace width="100%" />, ...[fmt(sumQ), fmt(sumA), pct(wRate, true), n ? '100.0%' : '0.0%'].map((v, i) => aggCell('total', v, i))],
          },
        ]}
      />
    </Card>
  );
}

// ---------- table_tree ----------

interface Team {
  name: string;
  code: string;
  lead: string;
  people: number;
  st: '운영중' | '신설';
  date: string;
  budget: number;
}
interface Org {
  name: string;
  subs: { name: string; teams: Team[] }[];
}
const LEADS = ['김민수', '이수진', '박지훈', '최유나', '정우성', '한지민', '오세훈', '윤아름', '장도윤', '서하린', '임재현', '배수지'];
let teamSeq = 0;
const team = (name: string, people: number, st: Team['st'] = '운영중'): Team => {
  const i = teamSeq++;
  return { name, code: `TEAM-${String(i + 1).padStart(4, '0')}`, lead: LEADS[i % LEADS.length], people, st, date: `20${18 + (i % 7)}.0${(i % 9) + 1}.01`, budget: (people * 37 + (i % 5) * 11) * 1000000 };
};
const ORGS: Org[] = [
  {
    name: '영업본부',
    subs: [
      { name: '수도권지사', teams: [team('수도권1팀', 12), team('수도권2팀', 9)] },
      { name: '중부지사', teams: [team('중부1팀', 8), team('중부2팀', 5, '신설'), team('중부3팀', 7)] },
      { name: '영남지사', teams: [team('영남1팀', 10), team('영남2팀', 6), team('영남3팀', 4, '신설'), team('영남4팀', 7)] },
    ],
  },
  {
    name: '기술본부',
    subs: [
      { name: '플랫폼실', teams: [team('플랫폼1팀', 14), team('플랫폼2팀', 11), team('데이터팀', 6, '신설')] },
      { name: '개발실', teams: [team('앱개발팀', 13), team('웹개발팀', 9), team('QA팀', 5), team('보안팀', 4)] },
      { name: '품질실', teams: [team('품질1팀', 6), team('품질2팀', 3, '신설')] },
    ],
  },
  {
    name: '고객경험본부',
    subs: [
      { name: 'CS센터', teams: [team('상담1팀', 22), team('상담2팀', 19), team('상담3팀', 17), team('VIP팀', 6)] },
      { name: '디지털채널실', teams: [team('챗봇팀', 5, '신설'), team('채널운영팀', 8), team('콘텐츠팀', 4)] },
      { name: 'VOC실', teams: [team('VOC분석팀', 5), team('개선과제팀', 3)] },
    ],
  },
];

function TreeDemo() {
  const [orgs, setOrgs] = useState(ORGS);
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const [level, setLevel] = useState('1레벨');
  const [facet, setFacet] = useState<'전체' | Team['st']>('전체');
  const [sort, toggle] = useSort({ key: 'people', dir: 'desc' });
  const [edit, setEdit] = useState<{ code: string; people: string; err?: string } | null>(null);
  const [toast, show] = useToast();
  const match = (t: Team) => facet === '전체' || t.st === facet;
  // 필터 결과 기준으로 하위 항목 수 · 합계를 다시 계산하고, 맞는 항목이 없는 대표 행은 숨긴다
  const tree = orgs
    .map((o) => {
      const subs = o.subs.map((s) => ({ name: s.name, teams: s.teams.filter(match) })).filter((s) => s.teams.length);
      const teams = subs.flatMap((s) => s.teams);
      return { name: o.name, subs, teams };
    })
    .filter((o) => o.teams.length);
  const total = (ts: Team[]) => ({ people: ts.reduce((a, t) => a + t.people, 0), budget: ts.reduce((a, t) => a + t.budget, 0) });
  const key = (k: string) => (x: { name: string; teams: Team[] } | Team) => (k === 'name' ? x.name : 'teams' in x ? total(x.teams).people : x.people);
  const ord = <T extends { name: string; teams: Team[] } | Team>(xs: T[]) => sortBy(xs, sort, (x, k) => key(k)(x));
  const all = tree.flatMap((o) => o.teams);
  const flip = (name: string) =>
    setOpen((s) => {
      const x = new Set(s);
      if (x.has(name)) x.delete(name);
      else x.add(name);
      return x;
    });
  const applyLevel = (v: string) => {
    setLevel(v);
    setOpen(new Set(v === '1레벨' ? [] : v === '2레벨' ? orgs.map((o) => o.name) : orgs.flatMap((o) => [o.name, ...o.subs.map((s) => s.name)])));
  };
  const applyFacet = (v: typeof facet) => {
    setFacet(v);
    // 필터를 걸면 맞는 항목이 있는 대표 행을 자동으로 펼친다 (해제하면 지금 펼침 레벨로)
    if (v !== '전체') setOpen(new Set(orgs.flatMap((o) => [o.name, ...o.subs.map((s) => s.name)])));
    else applyLevel(level);
  };
  const group = (depth: '1' | '2', name: string, teams: Team[]): RowDef => {
    const on = open.has(name);
    const t = total(teams);
    return {
      key: `g-${name}`,
      state: on ? 'selected' : undefined,
      strong: true,
      cells: [(s: CellState) => <GridRowHeader type="tree" depth={depth} expanded={on} onExpandedChange={() => flip(name)} label={name} count={`(${teams.length})`} state={s} showLeadingSpace width="100%" />, '', '', `#${fmt(t.people)}`, '', '', `#${fmt(t.budget)}`],
    };
  };
  const rows: RowDef[] = [];
  for (const o of ord(tree)) {
    rows.push(group('1', o.name, o.teams));
    if (!open.has(o.name)) continue;
    for (const s of ord(o.subs)) {
      rows.push(group('2', s.name, s.teams));
      if (!open.has(s.name)) continue;
      for (const t of ord(s.teams)) {
        const on = edit?.code === t.code;
        rows.push({
          key: t.code,
          state: on ? 'selected' : undefined,
          active: on ? 'edit' : undefined,
          onClick: () => setEdit({ code: t.code, people: String(t.people) }),
          cells: [
            (s2: CellState) => (
              <GridRowHeader type="leaf" depth="2" state={s2} active={on ? 'edit' : undefined} showLeadingSpace width="100%" style={{ cursor: 'pointer' }}>
                <GridText text={t.name} />
              </GridRowHeader>
            ),
            t.code,
            t.lead,
            `#${fmt(t.people)}`,
            dotOrBadge(t.st),
            t.date,
            `#${fmt(t.budget)}`,
          ],
        });
      }
    }
  }
  const editing = orgs.flatMap((o) => o.subs.flatMap((s) => s.teams)).find((t) => t.code === edit?.code);
  const saveEdit = () => {
    if (!edit || !editing) return;
    const v = Number(edit.people);
    if (!/^\d+$/.test(edit.people) || v < 1) {
      setEdit({ ...edit, err: '1 이상의 숫자로 입력해 주세요' });
      return;
    }
    setOrgs((os) => os.map((o) => ({ ...o, subs: o.subs.map((s) => ({ ...s, teams: s.teams.map((t) => (t.code === edit.code ? { ...t, people: v } : t)) })) })));
    setEdit(null);
    show(`${editing.name} 구성원수를 저장했습니다`);
  };
  const mc = (fr: number) => `minmax(max-content, ${fr}fr)`;
  return (
    <Frame minHeight={`calc(${tok('size-360')} * 1.5)`}>
      <Card pad={0} style={{ overflow: 'visible' }}>
        <Bar
          left={(['전체', '운영중', '신설'] as const).map((v) => (
            <FilterChip key={v} size="medium" label={v} selection={facet === v ? 'selected' : 'unselected'} onSelectionChange={() => applyFacet(v)} />
          ))}
        />
        <Table
          label="조직 트리"
          cols={[
            { key: 'name', label: '조직', sort: true, w: mc(3) },
            { key: 'code', label: '팀코드', w: mc(1) },
            { key: 'lead', label: '팀장', w: mc(1) },
            { key: 'people', label: '구성원수', align: 'right', sort: true, w: mc(1) },
            { key: 'st', label: '상태', align: 'center', w: mc(1) },
            { key: 'date', label: '개설일', w: mc(1) },
            { key: 'budget', label: '예산(원)', align: 'right', w: mc(2) },
          ]}
          sort={sort}
          onSort={toggle}
          rows={rows}
          empty="조건에 맞는 팀이 없습니다"
        />
        <Bar
          bottom
          left={
            <>
              <Text size={14} tone="muted">
                펼침 레벨
              </Text>
              <Select size="small" options={['1레벨', '2레벨', '전체']} value={level} onChange={applyLevel} width={W(3)} aria-label="펼침 레벨" />
              <Count n={all.length} pre="총 " />
            </>
          }
        />
      </Card>
      {edit && editing ? (
        <PanelSlot>
          <SidePanel
            title={`${editing.name} 편집`}
            onClose={() => setEdit(null)}
            content={
              <Stack gap={16} style={{ padding: `${tok('space-8')} ${tok('space-24')}` }}>
                <DataItem k="팀코드" v={editing.code} />
                <DataItem k="팀장" v={editing.lead} />
                <TextField size="medium" showLabel label="구성원수" importance="required" showRequired={false} value={edit.people} onChange={(v) => setEdit({ ...edit, people: v, err: undefined })} invalid={!!edit.err} helperText={edit.err} showHelperText={!!edit.err} width="100%" />
                <Text size={12} tone="muted">
                  저장하면 이 팀과 상위 대표 행의 합계가 함께 바뀝니다
                </Text>
              </Stack>
            }
            actions={
              <>
                <Button type="square" appearance="base" size="xlarge" label="취소" onClick={() => setEdit(null)} style={{ flex: 1 }} />
                <Button type="square" appearance="primary" size="xlarge" label="저장" disabled={edit.people === String(editing.people)} onClick={saveEdit} style={{ flex: 1 }} />
              </>
            }
          />
        </PanelSlot>
      ) : null}
      {toast}
    </Frame>
  );
}
const dotOrBadge = (s: Team['st']) => (s === '신설' ? st('신설', 'success') : st('운영중', 'info'));

// ---------- 등록 ----------

export const table: Record<string, FC> = {
  table_basic: () => (
    <Try hint="헤더의 정렬 버튼으로 순서를 바꾸고, 체크박스로 행을 골라 [선택 삭제]를 누르거나 행 끝의 상세 조회 · 삭제 아이콘을 눌러 보세요.">
      <BasicDemo />
    </Try>
  ),
  table_big: () => (
    <Try hint="아래 스크롤바를 끌거나 Shift + 휠로 가로 스크롤해 고정열(No. · 코드)이 남는지 보고, 행에 마우스를 올려 오른쪽 끝 퀵 액션을 눌러 보세요.">
      <BigDemo />
    </Try>
  ),
  table_form_drag: () => (
    <Try hint="왼쪽 손잡이(점 6개)를 잡고 위아래로 끌어 순서를 바꾼 뒤 [순서 저장]을 눌러 보세요. 손잡이에 포커스를 두고 Space · ↑ · ↓ · Esc로도 옮길 수 있습니다.">
      <DragDemo />
    </Try>
  ),
  table_form_expand: () => (
    <Try hint="행을 눌러 상세를 펼치고 접어 보세요. 수령정보를 고치거나 [항목추가]를 누르면 [저장]이 켜지고, 고친 채 다른 행을 누르면 확인을 묻습니다.">
      <ExpandDemo />
    </Try>
  ),
  table_form_inline: () => (
    <Try hint="셀 값을 고치고 [행 추가] · 삭제(삭제 예정 · 삭제 취소)를 해 본 뒤 [저장]을 눌러 보세요. 필수 칸을 비우면 셀에 오류가 표시됩니다.">
      <InlineDemo />
    </Try>
  ),
  table_multi_select: () => (
    <Try hint="행 아무 곳이나 눌러 선택하고, 헤더 체크박스로 전체 선택 · 해제해 보세요. 선택 건수 · 합계와 [선택 삭제] · [선택 적용]이 함께 바뀝니다.">
      <MultiDemo />
    </Try>
  ),
  table_pivot: () => (
    <Try hint="그룹 소계 행을 눌러 접고 펼치고, 지표 헤더 정렬 · [전체 펼치기] · [전체 접기] · 그룹 기준 선택을 바꿔 보세요.">
      <PivotDemo />
    </Try>
  ),
  table_sum: () => (
    <Try hint="유형 칩을 바꿔 평균 · 총계 · 구성비가 다시 계산되는 것을 보고, 헤더 정렬(집계는 그대로)과 숫자 열 정보 아이콘(집계 기준)에 마우스를 올려 보세요.">
      <SumDemo />
    </Try>
  ),
  table_tree: () => (
    <Try hint="대표 행의 화살표로 접고 펼치고, 아래 펼침 레벨 · 위 상태 칩을 바꿔 보세요. 팀 행을 눌러 구성원수를 고치면 상위 합계도 바뀝니다.">
      <TreeDemo />
    </Try>
  ),
};
