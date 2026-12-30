// 등록 UI 패턴 동작 예시 · statusbar (패턴 id → 직접 해보기). 틀과 규칙은 ./kit.tsx
// 상태 그림(previews/table.tsx의 statusbar_*)과 같은 모양으로 표 + 스테이터스 바를 그리고, 스펙의 동작(쪽 이동 · 목록 개수 · 이어 불러오기 · 펼침)을 화면 안 상태로 흉내 낸다.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FC, ReactNode, UIEvent } from 'react';
import { Badge, Button, Divider, GridCell, GridHeader, GridNumber, GridRowHeader, GridText, Pagination, PaginationPage, Scrollbar, Skeleton, Switch, tok } from '../../../ds';
import { Select } from '../pick';
import type { GridCellProps } from '../../../ds';
import { Card, Row, Text, useTableEdge } from '../kit';
import { Try } from './kit';

// ---------- 공통 도우미 (previews/table.tsx의 스테이터스 바 조각과 같은 모양) ----------

/** 열 너비: size-40 배수 */
const W = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 남는 폭 */
const FR = 'minmax(0, 1fr)';
/** 내용 폭 이상, 남는 폭은 비율로 */
const mc = (fr: number) => `minmax(max-content, ${fr}fr)`;
/** 천 단위 쉼표 */
const fmt = (n: number) => n.toLocaleString('ko-KR');
const pad2 = (n: number) => String(n).padStart(2, '0');

/** 스테이터스 바 우측 전체보기 (아이콘 버튼 OutlinedFullscreen) */
const FullView = () => <Button type="icon" appearance="base" size="medium" icon="line/fullscreen" label="전체보기" />;

/** 강조 숫자 (브랜드 글자색) */
const Em = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={500} tone="brand">
    {children}
  </Text>
);
/** 건수 글자 (본문 톤 · 중간 굵기) */
const Count = ({ children, id }: { children: ReactNode; id?: string }) => (
  <span data-demo={id} style={{ display: 'inline-flex' }}>
    <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
      {children}
    </Text>
  </span>
);
/** 작은 둥근 점 구분자 */
const Dot = () => <span aria-hidden="true" style={{ flexShrink: 0, width: tok('size-dot-small'), height: tok('size-dot-small'), borderRadius: tok('radius-full'), background: tok('color-fg-neutral-faint') }} />;

/** 표 아래 스테이터스 바 (높이 56 · 상하 12 · 좌우 24). 위 경계는 표 마지막 행의 하단 구분선을 쓴다 */
const StatusBar = ({ children }: { children: ReactNode }) => (
  <div
    data-demo="statusbar"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      flexWrap: 'wrap',
      gap: `${tok('space-8')} ${tok('space-16')}`,
      minHeight: tok('size-56'),
      boxSizing: 'border-box',
      padding: `${tok('space-12')} ${tok('space-24')}`,
      minWidth: 0,
    }}
  >
    {children}
  </div>
);
/** 스테이터스 바 좌 · 우 영역 (flex-1) */
const Side = ({ children, end, gap = 'space-8' }: { children?: ReactNode; end?: boolean; gap?: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: end ? 'flex-end' : 'flex-start', gap: tok(gap), flex: '1 1 0', minWidth: 'max-content' }}>{children}</div>
);
/** 가운데 안내 문구 (흐린 보조 톤) */
const Guide = ({ children }: { children: ReactNode }) => (
  <span data-demo="guide" style={{ display: 'inline-flex', flexShrink: 0 }}>
    <Text size={14} tone="faint" style={{ whiteSpace: 'nowrap' }}>
      {children}
    </Text>
  </span>
);
/** 부가 정보 한 줄 (문의 연락처 · 관련 업무 링크) */
const Extra = ({ accent }: { accent?: boolean }) => (
  <Row gap={8} style={{ flexShrink: 0 }}>
    <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
      문의 1234-5678
    </Text>
    <Text size={14} tone="faint">
      ·
    </Text>
    <Button type="text" appearance={accent ? 'accent' : 'base'} size="fixed" label="관련 업무 바로가기" />
  </Row>
);

/** 예시 조건 줄 (표 위): 데이터 건수 · 검색 조건 · 부가 정보 켜기 같은 예시 상황을 바꾼다 */
const Controls = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: `${tok('space-8')} ${tok('space-24')}`, marginBottom: tok('space-12') }}>{children}</div>
);
/** 이름 붙은 예시 조건 select */
const Pick = ({ label, value, options, onChange, width = 3 }: { label: string; value: string; options: string[]; onChange: (v: string) => void; width?: number }) => (
  <Row gap={8}>
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
      {label}
    </Text>
    <Select size="small" importance="none" options={options} value={value} onChange={onChange} width={W(width)} minWidth={0} aria-label={label} />
  </Row>
);
/** 이름 붙은 켬 · 끔 */
const Toggle = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => (
  <Row gap={8}>
    <Switch size="small" selection={on ? 'checked' : 'unchecked'} onSelectionChange={(s) => set(s === 'checked')} aria-label={label} />
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
      {label}
    </Text>
  </Row>
);

/** 예약한 일(가짜 조회 지연)을 화면이 내려가면 모두 취소 */
function useLater() {
  const ids = useRef<number[]>([]);
  useEffect(() => () => ids.current.forEach((t) => window.clearTimeout(t)), []);
  return (fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  };
}

// ---------- 표 (GridHeader · GridCell · GridRowHeader를 CSS grid에 직접 배치) ----------

type Align = 'left' | 'center' | 'right';
interface GCol {
  label: string;
  align?: Align;
  w?: string;
}

/** 칸 하나: 글자는 GridText, '#'로 시작하면 GridNumber, 그 밖의 노드는 그대로 */
const cellOf = (cols: GCol[]) => (v: ReactNode, ci: number, extra?: Partial<GridCellProps>) => {
  const align = cols[ci].align ?? 'left';
  const body = typeof v === 'string' ? v.startsWith('#') ? <GridNumber value={v.slice(1)} /> : <GridText text={v} align={align} /> : v;
  return (
    <GridCell align={align} showLeadingSpace={ci === 0} showTrailingSpace={ci === cols.length - 1} width="100%" {...extra}>
      {body}
    </GridCell>
  );
};
/** 불러오는 중인 행 (칸마다 스켈레톤) */
const skeletonRows = (cols: GCol[], n: number): ReactNode[][] =>
  Array.from({ length: n }, () => cols.map((_, ci) => cellOf(cols)(<Skeleton shape="rectangle" width="100%" height={tok('size-16')} />, ci)));
/** 결과 없음 행 (모든 열을 합친 한 칸) */
const emptyRow = (cols: GCol[], text: string): ReactNode[][] => [
  [
    <div key="e" style={{ gridColumn: `1 / span ${cols.length}`, display: 'flex', justifyContent: 'center', padding: `${tok('space-24')} 0`, borderBottom: `${tok('table-border-width')} solid ${tok('table-grid-cell-color-border-default')}` }}>
      <Text size={14} tone="muted">
        {text}
      </Text>
    </div>,
  ],
];

/** 그리드 표 한 벌. 머리 행은 스크롤해도 위에 붙어 있다.
 *  카드 테두리와 머리 행 위 선이 겹치게(useTableEdge가 표를 선 하나만큼 올림) 붙는 자리도 그만큼 위로 — top 0이면 붙임이 겹침을 되돌려
 *  카드 선 바로 아래 머리 선이 한 줄 더 그려져 위 테두리가 두 줄로 보인다 (12-30 사용자 '테이블에서 두 줄로 나와') */
function Grid({ cols, rows }: { cols: GCol[]; rows: ReactNode[][] }) {
  const [edgeRef, edge] = useTableEdge();
  const stickTop = edge.marginTop ?? 0;
  return (
    <div ref={edgeRef} style={{ display: 'grid', gridTemplateColumns: cols.map((c) => c.w ?? FR).join(' '), minWidth: 0, ...edge }}>
      {cols.map((c, i) => (
        <GridHeader key={`h${i}`} label={c.label} align={c.align ?? 'left'} showSort={false} showLeadingSpace={i === 0} showTrailingSpace={i === cols.length - 1} width="100%" style={{ position: 'sticky', top: stickTop, zIndex: 1 }} />
      ))}
      {rows.map((r, ri) => (
        <Fragment key={ri}>
          {r.map((v, ci) => (
            <Fragment key={ci}>{v}</Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/**
 * 표를 담는 세로 스크롤 상자. 기본 스크롤 막대는 숨기고 DS Scrollbar를 오른쪽에 겹쳐 위치만 따라 그린다(SidePanel과 같은 방식, 막대는 끌 수 없고 휠 · 키보드로 움직인다).
 * onEnd: 끝 가까이 스크롤하거나, 끝(또는 넘치지 않는 상자)에서 휠을 아래로 굴리면 부른다 (이어 불러오기).
 * resetKey가 바뀌면 맨 위로 돌린다. loading(이어 불러오는 중)이 켜지면 끝으로 내려 스켈레톤 행을 보인다.
 */
function ScrollBox({ max, children, onEnd, resetKey, loading }: { max: string; children: ReactNode; onEnd?: () => void; resetKey?: string | number; loading?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ ratio: number; pos: number } | null>(null);
  const sync = () => {
    const el = ref.current;
    if (!el) return;
    const over = el.scrollHeight - el.clientHeight;
    const next = over <= 1 ? null : { ratio: (el.clientHeight / el.scrollHeight) * 100, pos: (el.scrollTop / over) * 100 };
    setBar((prev) => (prev === next || (prev && next && Math.abs(prev.ratio - next.ratio) < 0.1 && Math.abs(prev.pos - next.pos) < 0.1) ? prev : next));
  };
  useLayoutEffect(sync);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
    sync();
  }, [resetKey]);
  // 이어 불러오는 중이면 아래에 붙은 스켈레톤 행이 보이게 끝으로 내린다
  useLayoutEffect(() => {
    if (loading && ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [loading]);
  const atEnd = (el: HTMLDivElement) => el.scrollTop + el.clientHeight >= el.scrollHeight - el.clientHeight * 0.1;
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    sync();
    if (onEnd && atEnd(e.currentTarget)) onEnd();
  };
  // 휠은 요소에 직접(passive 아님) 듣는다: 넘치지 않는 상자에서는 passive 리스너(React 루트 포함)에 휠 이벤트가 오지 않는 경우가 있다
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (endRef.current && e.deltaY > 0 && atEnd(el)) endRef.current();
    };
    el.addEventListener('wheel', onWheel);
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  return (
    <div style={{ position: 'relative', minWidth: 0 }}>
      <div ref={ref} data-demo="scroll" tabIndex={0} onScroll={onScroll} style={{ maxHeight: max, overflowY: 'auto', scrollbarWidth: 'none', outline: 'none', minWidth: 0 }}>
        {children}
      </div>
      {bar ? <Scrollbar direction="vertical" size="medium" length="auto" thumbRatio={bar.ratio} position={bar.pos} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, pointerEvents: 'none', zIndex: 2 }} /> : null}
    </div>
  );
}

// ---------- 예시 데이터 ----------

const NAMES = ['김민준', '이서연', '박지훈', '최수아', '정우진', '강하은', '조현우', '윤지민', '장서준', '임예린', '한도윤', '오유나'];
const PRODUCTS = ['5G 프리미엄', '5G 스탠다드', 'LTE 베이직', '인터넷 기가', 'IPTV 베이직', '인터넷 슬림'];
/** 고객 목록 n건 (번호 · 고객명 · 상품명 · 가입일 · 상태) */
const customers = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    no: i + 1,
    name: NAMES[(i * 7) % NAMES.length],
    product: PRODUCTS[(i * 5) % PRODUCTS.length],
    date: `2026.${pad2(((i * 5) % 12) + 1)}.${pad2(((i * 11) % 28) + 1)}`,
    state: i % 9 === 4 ? '정지' : i % 13 === 7 ? '해지 예정' : '정상',
  }));

// ---------- statusbar_paging ----------

const SIZES = ['10개씩 보기', '20개씩 보기', '30개씩 보기', '50개씩 보기'];
const PAGING_RESULTS = ['42건', '120건', '7건', '0건'];

function PagingDemo() {
  const later = useLater();
  const [result, setResult] = useState('42건');
  const [total, setTotal] = useState(42);
  const [loading, setLoading] = useState(false);
  const [sizeText, setSizeText] = useState(SIZES[0]);
  const [page, setPage] = useState(1);
  const [extra, setExtra] = useState(false);
  const size = parseInt(sizeText, 10);
  const pages = Math.max(1, Math.ceil(total / size));
  const data = customers(total).slice((page - 1) * size, page * size);
  // 번호는 10개 묶음: 현재 쪽이 속한 묶음만 (13쪽이면 11~20)
  const g0 = Math.floor((page - 1) / 10) * 10;
  const nums = Array.from({ length: Math.min(10, pages - g0) }, (_, i) => g0 + i + 1);

  const query = (v: string) => {
    setResult(v);
    setLoading(true);
    later(() => {
      setTotal(parseInt(v, 10));
      setPage(1);
      setLoading(false);
    }, 700);
  };
  const cols: GCol[] = [
    { label: '번호', align: 'center', w: W(2) },
    { label: '고객명', w: mc(1) },
    { label: '상품명', w: mc(1.5) },
    { label: '가입일', align: 'center', w: mc(1) },
    { label: '상태', align: 'center', w: mc(1) },
  ];
  const cell = cellOf(cols);
  const rows: ReactNode[][] = loading
    ? skeletonRows(cols, 5)
    : total === 0
      ? emptyRow(cols, '검색 결과가 없습니다.')
      : data.map((r) => [cell(String(r.no), 0), cell(r.name, 1), cell(r.product, 2), cell(r.date, 3), cell(r.state, 4)]);

  return (
    <>
      <Controls>
        <Pick label="조회 결과" value={result} options={PAGING_RESULTS} onChange={query} width={2.5} />
        <Toggle label="부가 정보" on={extra} set={setExtra} />
      </Controls>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <ScrollBox max={W(11.5)} resetKey={`${page}-${size}-${total}`}>
          <Grid cols={cols} rows={rows} />
        </ScrollBox>
        <StatusBar>
          <Side>
            {loading ? (
              <Skeleton shape="rectangle" width={W(2)} />
            ) : (
              <Count id="count">
                총 <Em>{fmt(total)}</Em>건
              </Count>
            )}
          </Side>
          {!loading && total > 0 ? (
            <div style={{ flexShrink: 0 }}>
              <Pagination aria-label="페이지네이션" total={pages} page={page} onPageChange={setPage} showBoundaryControls={pages >= 6}>
                {nums.map((p) => (
                  <PaginationPage key={p} page={p} selected={p === page} onSelect={setPage} />
                ))}
              </Pagination>
            </div>
          ) : null}
          {!loading && total > 0 ? (
            <Side end>
              {extra ? <Extra /> : null}
              <Select
                size="medium"
                importance="none"
                state={total <= 10 ? 'disabled' : undefined}
                options={SIZES}
                value={sizeText}
                onChange={(v) => {
                  setSizeText(v);
                  setPage(1);
                }}
                width={W(3.5)}
                minWidth={0}
                aria-label="목록 개수"
              />
              <FullView />
            </Side>
          ) : null}
        </StatusBar>
      </Card>
    </>
  );
}

// ---------- statusbar_pivot ----------

/** 피벗 잎 16건: 기준 A(A1~A4 각 4건) · 기준 B(B1~B3) */
const LEAVES = Array.from({ length: 16 }, (_, i) => {
  const v1 = 40000 + ((i * 37919) % 140000);
  const v2 = 25000 + ((i * 25391) % 90000);
  return { name: `항목 ${pad2(i + 1)}`, a: `A${(i % 4) + 1}`, b: `B${(i % 3) + 1}`, v1, v2 };
});
const BASES = ['기준 A', '기준 B'];

function PivotDemo() {
  const [basis, setBasis] = useState(BASES[0]);
  const [result, setResult] = useState('16건');
  const [open, setOpen] = useState<string[]>([]);
  const [extra, setExtra] = useState(false);
  const leaves = result === '0건' ? [] : LEAVES;
  const key = basis === '기준 A' ? 'a' : 'b';
  const other = key === 'a' ? 'b' : 'a';
  const groups = [...new Set(leaves.map((l) => l[key]))].sort().map((g) => ({ g, items: leaves.filter((l) => l[key] === g) }));
  const allOpen = groups.length > 0 && groups.every((x) => open.includes(x.g));
  const allClosed = groups.every((x) => !open.includes(x.g));
  const toggle = (g: string, on: boolean) => setOpen((o) => (on ? [...o, g] : o.filter((x) => x !== g)));

  const cols: GCol[] = [
    { label: '항목', w: 'minmax(0, 3fr)' },
    { label: '지표 1', align: 'right', w: mc(1) },
    { label: '지표 2', align: 'right', w: mc(1) },
    { label: '합계', align: 'right', w: mc(1) },
  ];
  const cell = cellOf(cols);
  const sum = (xs: typeof LEAVES) => [xs.reduce((s, x) => s + x.v1, 0), xs.reduce((s, x) => s + x.v2, 0), xs.reduce((s, x) => s + x.v1 + x.v2, 0)];
  const rows: ReactNode[][] = [];
  if (!leaves.length) rows.push(...emptyRow(cols, '조회 결과가 없습니다.'));
  else {
    rows.push([<GridRowHeader type="total" label="총계" showSecondLabel={false} showLeadingSpace width="100%" />, ...sum(leaves).map((v, i) => <GridCell type="total" value={fmt(v)} showTrailingSpace={i === 2} width="100%" />)]);
    for (const { g, items } of groups) {
      const on = open.includes(g);
      const s = on ? ('selected' as const) : undefined;
      rows.push([
        <GridRowHeader type="tree" depth="1" expanded={on} onExpandedChange={(v) => toggle(g, v)} label={g} count={`(${items.length})`} state={s} showLeadingSpace width="100%" data-demo={`group-${g}`} />,
        ...sum(items).map((v, i) => cell(`#${fmt(v)}`, i + 1, { state: s })),
      ]);
      if (on)
        for (const l of items)
          rows.push([
            <GridRowHeader type="leaf" depth="1" showLeadingSpace width="100%">
              <Row gap={6} style={{ paddingLeft: tok('space-12') }}>
                <GridText text={l.name} style={{ flex: '0 0 auto' }} />
                <Text size={12} tone="faint" style={{ whiteSpace: 'nowrap' }}>
                  {l[other]}
                </Text>
              </Row>
            </GridRowHeader>,
            ...[l.v1, l.v2, l.v1 + l.v2].map((v, i) => cell(`#${fmt(v)}`, i + 1)),
          ]);
    }
  }

  return (
    <>
      <Controls>
        <Pick
          label="그룹 기준"
          value={basis}
          options={BASES}
          onChange={(v) => {
            setBasis(v);
            setOpen([]);
          }}
          width={2.5}
        />
        <Pick
          label="조회 결과"
          value={result}
          options={['16건', '0건']}
          onChange={(v) => {
            setResult(v);
            setOpen([]);
          }}
          width={2.5}
        />
        <Toggle label="부가 정보" on={extra} set={setExtra} />
      </Controls>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <ScrollBox max={W(12)}>
          <Grid cols={cols} rows={rows} />
        </ScrollBox>
        <StatusBar>
          <Side>
            {!leaves.length ? (
              <Count id="count">
                총 <Em>0</Em>개
              </Count>
            ) : (
              <>
                <Button type="text" appearance="base" size="fixed" label="전체 펼치기" disabled={allOpen} onClick={() => setOpen(groups.map((x) => x.g))} />
                <Dot />
                <Button type="text" appearance="base" size="fixed" label="전체 접기" disabled={allClosed} onClick={() => setOpen([])} />
                <Divider direction="vertical" type="solid" length={tok('size-16')} />
                <Row gap={8} style={{ flexShrink: 0 }}>
                  <Count id="count">
                    총 <Em>{fmt(groups.length)}</Em>개 {basis}
                  </Count>
                  <Dot />
                  <Count id="leaf">
                    <Em>{fmt(leaves.length)}</Em>건
                  </Count>
                </Row>
              </>
            )}
          </Side>
          {leaves.length ? (
            <Side end>
              {extra ? <Extra /> : null}
              <FullView />
            </Side>
          ) : null}
        </StatusBar>
      </Card>
    </>
  );
}

// ---------- statusbar_scroll ----------

const SCROLL_TOTAL = 142;
const SCROLL_FIRST = 42;
const SCROLL_STEP = 25;
/** 주문 목록 (번호 · 주문번호 · 고객명 · 상품명 · 금액) */
const ORDERS = Array.from({ length: SCROLL_TOTAL }, (_, i) => ({
  no: i + 1,
  id: `ORD-2026${pad2(((i * 7) % 12) + 1)}-${String(1000 + i * 13).slice(-4)}`,
  name: NAMES[(i * 5) % NAMES.length],
  product: PRODUCTS[(i * 7) % PRODUCTS.length],
  amount: 19000 + ((i * 7331) % 90) * 1000,
}));

function ScrollDemo() {
  const later = useLater();
  const [result, setResult] = useState(`${SCROLL_TOTAL}건`);
  const [total, setTotal] = useState(SCROLL_TOTAL);
  const [first, setFirst] = useState(false);
  const [shown, setShown] = useState(SCROLL_FIRST);
  const [more, setMore] = useState(false);
  const [extra, setExtra] = useState(false);
  const [run, setRun] = useState(0);
  const shownNow = Math.min(shown, total);

  const query = (v: string) => {
    setResult(v);
    setFirst(true);
    setMore(false);
    setRun((x) => x + 1);
    later(() => {
      setTotal(parseInt(v, 10));
      setShown(SCROLL_FIRST);
      setFirst(false);
    }, 700);
  };
  const loadMore = () => {
    if (first || more || shownNow >= total) return;
    setMore(true);
    later(() => {
      setShown((s) => Math.min(total, s + SCROLL_STEP));
      setMore(false);
    }, 800);
  };
  const cols: GCol[] = [
    { label: '번호', align: 'center', w: W(2) },
    { label: '주문번호', w: mc(1.5) },
    { label: '고객명', w: mc(1) },
    { label: '상품명', w: mc(1.5) },
    { label: '금액(원)', align: 'right', w: mc(1) },
  ];
  const cell = cellOf(cols);
  const rows: ReactNode[][] = first
    ? skeletonRows(cols, 5)
    : total === 0
      ? emptyRow(cols, '검색 결과가 없습니다.')
      : [...ORDERS.slice(0, shownNow).map((r) => [cell(String(r.no), 0), cell(r.id, 1), cell(r.name, 2), cell(r.product, 3), cell(`#${fmt(r.amount)}`, 4)]), ...(more ? skeletonRows(cols, 3) : [])];
  const msg = more ? '불러오는 중입니다' : shownNow < total ? '아래로 스크롤하면 이어서 불러옵니다' : '모든 데이터를 불러왔습니다';

  return (
    <>
      <Controls>
        <Pick label="조회 결과" value={result} options={[`${SCROLL_TOTAL}건`, '0건']} onChange={query} width={2.5} />
        <Toggle label="부가 정보" on={extra} set={setExtra} />
      </Controls>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <ScrollBox max={W(9)} onEnd={loadMore} resetKey={run} loading={more}>
          <Grid cols={cols} rows={rows} />
        </ScrollBox>
        <StatusBar>
          <Side>
            {first ? (
              <Skeleton shape="rectangle" width={W(4)} />
            ) : (
              <Row gap={8} style={{ flexShrink: 0 }}>
                <Count id="shown">
                  표시 <Em>{fmt(shownNow)}</Em>건
                </Count>
                <Divider direction="vertical" type="solid" length={tok('size-16')} />
                <Count id="count">총 {fmt(total)}건</Count>
              </Row>
            )}
          </Side>
          {!first && total > 0 ? <Guide>{msg}</Guide> : null}
          {!first && total > 0 ? (
            <Side end>
              {extra ? <Extra accent /> : null}
              <FullView />
            </Side>
          ) : null}
        </StatusBar>
      </Card>
    </>
  );
}

// ---------- statusbar_tree ----------

const HQS = ['영업', '기술', '고객경험', '마케팅', '재무', '인사', '전략', '품질', '물류'];
const LEADS = ['김영업', '이기술', '박고객', '최마케', '정재무', '강인사', '조전략', '윤품질', '장물류', '임운영'];
/** 트리 잎(팀) 72건: 본부 9 › 실 2 › 팀 4. 12팀은 신설 */
const TEAMS = HQS.flatMap((hq, h) =>
  [1, 2].flatMap((s) =>
    [1, 2, 3, 4].map((t) => {
      const i = h * 8 + (s - 1) * 4 + (t - 1);
      return { hq: `${hq}본부`, sub: `${hq}${s}실`, name: `${hq}${s}실 ${t}팀`, code: `TEAM-${String(i + 1).padStart(3, '0')}`, lead: LEADS[(i * 3) % LEADS.length], people: 8 + ((i * 7) % 15), fresh: i % 6 === 2 };
    }),
  ),
);
const LEVELS = ['1레벨', '2레벨', '전체'];
const FILTERS = ['조건 없음', '신설 팀만', '폐지 팀만'];
/** 한 번에 불러오는 본부 수 */
const HQ_STEP = 3;

function TreeDemo() {
  const later = useLater();
  const [filter, setFilter] = useState(FILTERS[0]);
  const [first, setFirst] = useState(false);
  const [loadedHq, setLoadedHq] = useState(HQ_STEP);
  const [more, setMore] = useState(false);
  const [level, setLevel] = useState(LEVELS[0]);
  // 그룹별로 직접 접고 펼친 것 (레벨을 고르면 비운다)
  const [own, setOwn] = useState<Record<string, boolean>>({});
  const [extra, setExtra] = useState(false);
  const [run, setRun] = useState(0);

  const teams = filter === '신설 팀만' ? TEAMS.filter((t) => t.fresh) : filter === '폐지 팀만' ? [] : TEAMS;
  const hqs = [...new Set(teams.map((t) => t.hq))];
  const visibleHqs = hqs.slice(0, loadedHq);
  const depthOpen = level === '1레벨' ? 1 : level === '2레벨' ? 2 : 3;
  const isOpen = (k: string, depth: number) => own[k] ?? depth < depthOpen;
  const toggle = (k: string, v: boolean) => setOwn((o) => ({ ...o, [k]: v }));

  const query = (v: string) => {
    setFilter(v);
    setFirst(true);
    setMore(false);
    setRun((x) => x + 1);
    later(() => {
      setLoadedHq(HQ_STEP);
      setOwn({});
      setFirst(false);
    }, 700);
  };
  const loadMore = () => {
    if (first || more || loadedHq >= hqs.length) return;
    setMore(true);
    later(() => {
      setLoadedHq((n) => n + HQ_STEP);
      setMore(false);
    }, 800);
  };

  const cols: GCol[] = [
    { label: '조직', w: mc(3) },
    { label: '팀코드', w: mc(1) },
    { label: '팀장', w: mc(1) },
    { label: '구성원수', align: 'right', w: mc(1) },
    { label: '상태', align: 'center', w: mc(1) },
  ];
  const cell = cellOf(cols);
  const people = (xs: typeof TEAMS) => `#${fmt(xs.reduce((s, x) => s + x.people, 0))}`;
  const group = (k: string, depth: '1' | '2', xs: typeof TEAMS) => {
    const on = isOpen(k, Number(depth));
    const s = on ? ('selected' as const) : undefined;
    return [
      <GridRowHeader type="tree" depth={depth} expanded={on} onExpandedChange={(v) => toggle(k, v)} label={k} count={`(${xs.length})`} state={s} showLeadingSpace width="100%" data-demo={`group-${k}`} />,
      cell('', 1, { state: s }),
      cell('', 2, { state: s }),
      cell(people(xs), 3, { state: s }),
      cell('', 4, { state: s }),
    ];
  };
  const rows: ReactNode[][] = [];
  if (first) rows.push(...skeletonRows(cols, 5));
  else if (!teams.length) rows.push(...emptyRow(cols, '검색 결과가 없습니다.'));
  else {
    for (const hq of visibleHqs) {
      const inHq = teams.filter((t) => t.hq === hq);
      rows.push(group(hq, '1', inHq));
      if (!isOpen(hq, 1)) continue;
      for (const sub of [...new Set(inHq.map((t) => t.sub))]) {
        const inSub = inHq.filter((t) => t.sub === sub);
        rows.push(group(sub, '2', inSub));
        if (!isOpen(sub, 2)) continue;
        for (const t of inSub)
          rows.push([
            <GridRowHeader type="leaf" depth="3" showLeadingSpace width="100%">
              <GridText text={t.name} />
            </GridRowHeader>,
            cell(t.code, 1),
            cell(t.lead, 2),
            cell(`#${t.people}`, 3),
            cell(<Badge type="basic" tone={t.fresh ? 'success' : 'info'} size="fixed" emphasis="strong" label={t.fresh ? '신설' : '운영중'} showLeadingIcon={false} />, 4),
          ]);
      }
    }
    if (more) rows.push(...skeletonRows(cols, 3));
  }
  const filtered = filter !== FILTERS[0];
  const full = !first && teams.length > 0;

  return (
    <>
      <Controls>
        <Pick label="검색 조건" value={filter} options={FILTERS} onChange={query} width={3} />
        <Toggle label="부가 정보" on={extra} set={setExtra} />
      </Controls>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <ScrollBox max={W(9)} onEnd={loadMore} resetKey={run} loading={more}>
          <Grid cols={cols} rows={rows} />
        </ScrollBox>
        <StatusBar>
          <Side gap="space-12">
            {first ? (
              <Skeleton shape="rectangle" />
            ) : !teams.length ? (
              <Count id="count">
                총 <Em>0</Em>건
              </Count>
            ) : (
              <>
                <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
                  펼침 레벨
                </Text>
                <Select
                  size="medium"
                  importance="none"
                  options={LEVELS}
                  value={level}
                  onChange={(v) => {
                    setLevel(v);
                    setOwn({});
                  }}
                  width={W(3)}
                  minWidth={0}
                  aria-label="펼침 레벨"
                />
                {filtered ? (
                  <Count id="count">
                    검색결과 <Em>{fmt(teams.length)}</Em>건 / 총 {fmt(TEAMS.length)}건
                  </Count>
                ) : (
                  <Count id="count">
                    총 <Em>{fmt(TEAMS.length)}</Em>건
                  </Count>
                )}
              </>
            )}
          </Side>
          {full ? <Guide>{loadedHq < hqs.length ? '아래로 스크롤하면 이어서 불러옵니다' : '모두 불러왔습니다'}</Guide> : null}
          {full ? (
            <Side end>
              {extra ? <Extra accent /> : null}
              <FullView />
            </Side>
          ) : null}
        </StatusBar>
      </Card>
    </>
  );
}

export const statusbar: Record<string, FC> = {
  statusbar_paging: () => (
    <Try hint="쪽 번호 · 이전 · 다음 단추를 눌러 표의 행이 바뀌는 것을 보고, 목록 개수를 20개씩 보기로 바꾸거나 위 '조회 결과'를 120건 · 7건 · 0건으로 바꿔 보세요.">
      <PagingDemo />
    </Try>
  ),
  statusbar_pivot: () => (
    <Try hint="그룹 행의 펼침 단추나 [전체 펼치기] · [전체 접기]를 눌러 표와 단추 상태가 바뀌는 것을 보고, 그룹 기준을 바꿔 요약 카운트가 달라지는지 확인해 보세요.">
      <PivotDemo />
    </Try>
  ),
  statusbar_scroll: () => (
    <Try hint="표 안에서 아래로 스크롤하면 이어서 불러오며 표시 건수와 가운데 안내가 바뀌고, 끝까지 내리면 '모든 데이터를 불러왔습니다'가 됩니다.">
      <ScrollDemo />
    </Try>
  ),
  statusbar_tree: () => (
    <Try hint="펼침 레벨을 바꿔 트리를 한 번에 펼치고, 표 안에서 아래로 스크롤해 나머지 본부를 불러오거나 검색 조건을 바꿔 건수 표기가 달라지는지 확인해 보세요.">
      <TreeDemo />
    </Try>
  ),
};
