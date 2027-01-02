// 등록 UI 패턴 동작 예시 · area (패턴 id → 직접 해보기). 틀과 규칙은 ./kit.tsx
// 상태 그림(previews/area.tsx)과 같은 모양 · 데이터를 쓰되, 스펙의 동작(펼침 · 전환 · 검증 · 미저장 확인 · 닫기 …)을 화면 안 상태로 실제로 움직이게 했다.
// 미리보기 쪽 도우미는 내보내지 않아 필요한 것만 옮겨 왔다(번호 배지 N · Pin은 동작 예시에 쓰지 않는다).
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode, RefObject } from 'react';
import { Accordion, Badge, Breadcrumb, Button, Callout, Checkbox, Dialog, Divider, FilterChip, GridCell, GridHeader, GridNumber, GridRowHeader, GridText, Icon, LookupField, Pagination, RemoveChip, SearchField, Skeleton, Switch, Tabs, TextField, tok } from '../../../ds';
import { DatePicker, Select } from '../pick';
import type { CalloutProps, CheckboxSelection } from '../../../ds';
import type { DateFieldValue } from '../../../ds/components/DateField';
import { Bar, Card, Grow, Row, Slot, Stack, Text } from '../kit';
import { afterOpen, Try } from './kit';

// ---------- 공통 도우미 (previews/area.tsx에서 옮김) ----------

/** 얇은 중립 구분선 */
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;
/** 폭: size-40 × n */
const w = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 높이: size-82 × n */
const h82 = (n: number) => `calc(${tok('size-82')} * ${n})`;
const px24 = `0 ${tok('space-24')}`;
const pad1224 = `${tok('space-12')} ${tok('space-24')}`;
const tabs = (labels: string[]) => labels.map((label, i) => ({ value: String(i), label }));
/** 12칸 그리드 */
const grid12: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' };
const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

/** 한 줄 말줄임 글자 (마우스를 올리면 전체 문구) */
const Ellipsis = ({ children, title, style }: { children: string; title?: boolean; style?: CSSProperties }) => (
  <span title={title ? children : undefined} style={{ display: 'flex', minWidth: 0 }}>
    <Text size={14} weight={500} style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...style }}>
      {children}
    </Text>
  </span>
);

/** 레이블-값 쌍 (읽기 전용 · 둘 다 한 줄, 값이 길면 말줄임 + 툴팁, 값이 없으면 '-') */
const Pair = ({ k, v }: { k: string; v: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), minWidth: 0, maxWidth: '100%' }}>
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
      {k}
    </Text>
    <Ellipsis title>{v || '-'}</Ellipsis>
  </div>
);

/** 가운데 안내 문구 (선택 대기 · 처리 대기 등) */
const Hint = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), textAlign: 'center', minHeight: h82(2), ...style }}>
    <Text size={14} tone="faint">
      {children}
    </Text>
  </div>
);

/** 액션 영역 띠 (높이 60 · 상하 12 · 좌우 24) */
const actionBar: CSSProperties = { padding: pad1224, minHeight: `calc(${tok('size-20')} * 3)`, boxSizing: 'border-box', flexWrap: 'wrap', gap: tok('space-16') };

/** 슬롯 카드: 헤더(또는 상단 바) · 본문 · 하단 바를 세로로 */
const SlotCard = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <Card pad={0} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%', boxSizing: 'border-box', ...style }}>
    {children}
  </Card>
);
const SlotHead = ({ title, children }: { title: ReactNode; children?: ReactNode }) => (
  <Bar top={false} bottom style={{ padding: pad1224, flexWrap: 'wrap', flexShrink: 0 }}>
    <Text size={16} weight={600}>
      {title}
    </Text>
    {children ? (
      <Row gap={8} style={{ marginLeft: 'auto' }}>
        {children}
      </Row>
    ) : null}
  </Bar>
);
const SlotFoot = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <Bar pad={12} style={{ padding: pad1224, flexWrap: 'wrap', marginTop: 'auto', flexShrink: 0, ...style }}>
    {children}
  </Bar>
);
const body: CSSProperties = { padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-16')}` };

/** 잠깐 보였다 사라지는 처리 결과 문구 (저장했습니다 등) */
function useFlash(): [string, (m: string) => void] {
  const [msg, setMsg] = useState('');
  const t = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(t.current), []);
  return [
    msg,
    (m: string) => {
      setMsg(m);
      window.clearTimeout(t.current);
      t.current = window.setTimeout(() => setMsg(''), 2600);
    },
  ];
}
const Flash = ({ msg }: { msg: string }) =>
  msg ? (
    <Row gap={6} style={{ minWidth: 0 }}>
      <Icon name="colored/success" size={tok('size-16')} />
      <Text size={12} weight={500} tone="brand">
        {msg}
      </Text>
    </Row>
  ) : null;

/** 서버 응답을 흉내 내는 지연 (사라질 때 남은 타이머를 지운다) */
function useLater() {
  const ids = useRef<number[]>([]);
  useEffect(() => () => ids.current.forEach((i) => window.clearTimeout(i)), []);
  return (fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  };
}

/** 예시 위 구성 바꾸기 (예시 자체의 조작이 아니라 어느 조합을 볼지 고르는 것) */
const Mode = ({ items, value, onChange }: { items: [string, string][]; value: string; onChange: (v: string) => void }) => (
  <Row gap={12} wrap>
    <Text size={12} tone="muted">
      구성
    </Text>
    <Tabs type="contained" size="medium" items={items.map(([v, label]) => ({ value: v, label }))} value={value} onValueChange={onChange} />
  </Row>
);

/** 확인 대화상자 (예시 영역 위에 딤과 함께 띄운다. 감싼 상자는 position: relative여야 한다) */
const Confirm = ({ title, message, primary, danger, onOk, onCancel }: { title: string; message: string; primary: string; danger?: boolean; onOk: () => void; onCancel: () => void }) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), borderRadius: tok('radius-8'), background: tok('overlay-backdrop-color-bg-default') }}>
    <Dialog title={title} message={message} primaryLabel={primary} primaryVariants={danger ? 'danger' : 'primary'} secondaryLabel="취소" onPrimary={onOk} onSecondary={onCancel} onClose={onCancel} />
  </div>
);

/** 스크롤 상자 안에서 el이 맨 위(offset 아래)에 오도록 */
function scrollInside(box: HTMLElement | null, el: HTMLElement | null, offset = 0) {
  if (!box || !el) return;
  box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top - offset;
}

// ---------- 움직이는 표 (GridHeader · GridCell · GridRowHeader) ----------

interface LCol {
  key: string;
  label: string;
  align?: 'left' | 'center' | 'right';
  w?: string;
  sort?: boolean;
}
type LRow = { id: string } & Record<string, string>;

/**
 * kit의 DataGrid와 같은 모양에 동작을 붙인 표: 체크박스 선택(머리 = 전체 선택), 행 누르기(활성 행), 정렬, 칸 그리기(render).
 * DataGrid는 선택 · 클릭 콜백이 없어 같은 DS 그리드 부품으로 다시 짰다.
 */
function LiveGrid({
  cols,
  rows,
  select,
  selected = [],
  onSelect,
  active,
  onRowClick,
  onSort,
  render,
  empty = '데이터가 없습니다.',
}: {
  cols: LCol[];
  rows: LRow[];
  select?: boolean;
  selected?: string[];
  onSelect?: (ids: string[]) => void;
  active?: string | null;
  onRowClick?: (id: string) => void;
  onSort?: (key: string) => void;
  render?: (r: LRow, c: LCol) => ReactNode;
  empty?: string;
}) {
  const tmpl = [select ? tok('size-44') : null, ...cols.map((c) => c.w || 'minmax(0, 1fr)')].filter(Boolean).join(' ');
  const ids = rows.map((r) => r.id);
  const n = ids.filter((i) => selected.includes(i)).length;
  const all: CheckboxSelection = n === 0 ? 'unchecked' : n === ids.length ? 'checked' : 'indeterminate';
  return (
    <div style={{ display: 'grid', gridTemplateColumns: tmpl, minWidth: 0 }}>
      {select ? <GridHeader content="checkbox" align="center" selection={rows.length ? all : 'unchecked'} onSelectionChange={() => onSelect?.(all === 'checked' ? [] : ids)} width="100%" /> : null}
      {cols.map((c) => (
        <GridHeader key={c.key} label={c.label} align={c.align} showSort={!!c.sort} onSort={() => onSort?.(c.key)} showLeadingSpace={c.align !== 'right'} showTrailingSpace={c.align === 'right'} width="100%" />
      ))}
      {rows.length === 0 ? (
        <div style={{ gridColumn: '1 / -1', borderBottom: line }}>
          <Hint>{empty}</Hint>
        </div>
      ) : (
        rows.map((r) => {
          const on = selected.includes(r.id);
          const st = on || active === r.id ? 'selected' : 'default';
          const click = onRowClick ? { onClick: () => onRowClick(r.id), style: { cursor: 'pointer' } } : {};
          return (
            <Fragment key={r.id}>
              {select ? <GridRowHeader type="checkbox" state={st} selection={on ? 'checked' : 'unchecked'} onSelectionChange={() => onSelect?.(on ? selected.filter((x) => x !== r.id) : [...selected, r.id])} width="100%" /> : null}
              {cols.map((c) => (
                <GridCell key={c.key} align={c.align} state={st} showLeadingSpace={c.align !== 'right'} showTrailingSpace={c.align === 'right'} width="100%" data-row={r.id} {...click}>
                  {render?.(r, c) ?? (c.align === 'right' ? <GridNumber value={r[c.key]} /> : <GridText text={r[c.key]} align={c.align} />)}
                </GridCell>
              ))}
            </Fragment>
          );
        })
      )}
    </div>
  );
}

// =====================================================================
// detail_info · 상세정보
// =====================================================================

type InfoData = { label: string; summary: [string, string][]; detail: [string, string][][] };
/** 레이블-값 쌍 (Figma DataItem: 레이블 14/400 · 값 14/600, 사이 12). 값이 길면 말줄임 + 툴팁 */
const DataPair = ({ k, v }: { k: string; v: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-12'), minWidth: 0, maxWidth: '100%' }}>
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
      {k}
    </Text>
    <span title={v || '-'} style={{ display: 'flex', minWidth: 0 }}>
      <Text size={14} weight={600} style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {v || '-'}
      </Text>
    </span>
  </div>
);
/** 상세 영역 열 수는 SB 원문 전제(4열 2행)대로. 마스터의 상세 영역은 슬롯이라 견본 3열은 내용 예시. 두 번째 고객의 빈 '담당자'는 '-' 표기를 보인다 */
const INFO: InfoData[] = [
  {
    label: '홍길동 · 010-0000-0000',
    summary: [
      ['회선번호', '010-0000-0000'],
      ['고객명', '홍길동'],
      ['코드', '0000-0000'],
      ['등록일', '0000.00.00'],
    ],
    detail: [
      [['구분', '옵션 1'], ['등록일', '0000.00.00']],
      [['등급', '옵션 2'], ['변경일시', '0000.00.00 00:00:00']],
      [['채널', '옵션 3'], ['금액', '10,000원']],
      [['담당자', '홍길동'], ['건수', '000']],
    ],
  },
  {
    label: '김민지 · 010-1234-5678',
    summary: [
      ['회선번호', '010-1234-5678'],
      ['고객명', '김민지'],
      ['코드', '2041-0087'],
      ['등록일', '2025.03.14'],
    ],
    detail: [
      [['구분', '개인'], ['등록일', '2025.03.14']],
      [['등급', 'VIP · 장기 우수 고객 · 가족 결합 대표 회선 보유'], ['변경일시', '2026.11.02 14:20:05']],
      [['채널', '대리점'], ['금액', '1,250,000원']],
      [['담당자', ''], ['건수', '1,204']],
    ],
  },
];

function DetailInfoDemo() {
  const [pick, setPick] = useState(INFO[0].label);
  const [shown, setShown] = useState(0);
  const [open, setOpen] = useState(false);
  const d = INFO[shown];
  return (
    <Stack gap={16}>
      {/* 조회조건 자리 (이 패턴 밖, 위): 조회하면 상세정보 값이 그 대상으로 갱신된다 */}
      <Card tone="faint" pad={16}>
        <Row gap={12} wrap>
          <Select size="medium" label="고객" showLabel={false} options={INFO.map((x) => x.label)} value={pick} onChange={setPick} width={w(6)} minWidth={0} />
          <Button appearance="primary" size="medium" label="조회" onClick={() => setShown(Math.max(0, INFO.findIndex((x) => x.label === pick)))} />
        </Row>
      </Card>
      {/* 상세정보 모듈 (Figma [#b-ps-detail] v2.6): 요약(쌍 그룹) + 줄 오른쪽 끝 토글 [열기] / [접기] → 펼치면 상세 영역 */}
      <div data-demo="detail-info" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-16'), padding: tok('space-16'), border: line, borderRadius: tok('radius-12'), minWidth: 0 }}>
        <Row gap={16} wrap style={{ padding: `${tok('space-4')} 0 ${tok('space-4')} ${tok('space-6')}`, rowGap: tok('space-12') }}>
          <Row gap={32} wrap style={{ rowGap: tok('space-12') }}>
            {d.summary.map(([k, v]) => (
              <DataPair key={k} k={k} v={v} />
            ))}
          </Row>
          <span style={{ marginLeft: 'auto', display: 'flex' }}>
            <Button type="text" appearance="base" label={open ? '접기' : '열기'} showTrailingIcon trailingIcon={open ? 'line/chevron-up' : 'line/chevron-down'} aria-expanded={open} onClick={() => setOpen((o) => !o)} style={{ flexShrink: 0 }} />
          </span>
        </Row>
        {open ? (
          <div data-part="detail" style={{ display: 'flex', alignItems: 'stretch', gap: tok('space-20'), padding: `${tok('space-16')} ${tok('space-20')}`, borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint'), minWidth: 0 }}>
            {d.detail.map((col, i) => (
              <Fragment key={i}>
                {i ? <Divider direction="vertical" length="auto" style={{ alignSelf: 'stretch' }} /> : null}
                <Stack gap={8} align="flex-start" style={{ flex: '1 1 0' }}>
                  {col.map(([k, v]) => (
                    <DataPair key={k} k={k} v={v} />
                  ))}
                </Stack>
              </Fragment>
            ))}
          </div>
        ) : null}
      </div>
    </Stack>
  );
}

// =====================================================================
// layout_content_basic · 단일형 컨텐트 영역
// =====================================================================

const CB_TABS = ['요금 정보', '부가서비스', '할인 내역'];
const CB_NAMES = [
  ['5G 프리미엄', '5G 스탠다드', '5G 슬림', 'LTE 데이터 무제한', 'LTE 베이직', '인터넷 500M', '인터넷 1G', 'IPTV 베이직', 'IPTV 프리미엄', '홈 와이파이', '청소년 5G', '시니어 LTE'],
  ['컬러링', '데이터 쉐어링', '안심 차단', '통화 매니저', '로밍 데이터', '클라우드 50G', '보험 플러스'],
  ['가족 결합 할인', '선택약정 25%', '신규 가입 할인', '장기 고객 할인', '인터넷 결합 할인'],
];
const pad2 = (n: number) => String(n).padStart(2, '0');
/** 탭마다 목록 (등록일 일부는 7월이라 기본 등록일 조건에서 빠진다) */
const CB_DATA: LRow[][] = CB_NAMES.map((names, t) =>
  Array.from({ length: names.length * 2 }, (_, i) => ({
    id: `${t}-${i}`,
    code: String(1024 - t * 300 - i),
    name: names[i % names.length] + (i >= names.length ? ' (구형)' : ''),
    status: i % 3 === 2 ? '대기' : '운영중',
    fee: t === 2 ? `-${(5500 + (i % 4) * 2750).toLocaleString('ko-KR')}` : (t === 1 ? 1100 + ((i * 3) % 5) * 1100 : 19800 + ((i * 4) % 7) * 7000).toLocaleString('ko-KR'),
    date: `2026.${i % 4 === 3 ? '07' : '08'}.${pad2(((i * 5) % 28) + 1)}`,
  })),
);
type CbApplied = { date?: { from: string; to: string }; status?: string; q?: string };
const CB_INIT: CbApplied = { date: { from: '2026.08.01', to: '2026.08.31' }, status: '운영중' };
const CB_COLS: LCol[] = [
  { key: 'code', label: '상품코드', sort: true, w: `calc(${tok('size-40')} * 2.75)` },
  { key: 'name', label: '상품명', sort: true },
  { key: 'status', label: '상태', sort: true, w: `calc(${tok('size-40')} * 2.25)` },
  { key: 'fee', label: '월정액', align: 'right', sort: true, w: `calc(${tok('size-40')} * 2.5)` },
  { key: 'date', label: '등록일', sort: true, w: `calc(${tok('size-40')} * 3)` },
];
const SIZES = ['10개씩 보기', '20개씩 보기', '30개씩 보기', '50개씩 보기'];

function ContentBasicDemo() {
  const [tab, setTab] = useState('0');
  const [q, setQ] = useState('');
  const [date, setDate] = useState<DateFieldValue>({ date: '2026.08.01', endDate: '2026.08.31' });
  const [applied, setApplied] = useState<CbApplied>(CB_INIT);
  const [sel, setSel] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(SIZES[0]);
  const [sort, setSort] = useState<{ key: string; dir: 1 | -1 } | null>(null);
  const [msg, flash] = useFlash();

  const apply = (a: CbApplied) => {
    setApplied(a);
    setSel([]);
    setPage(1);
  };
  const search = () => apply({ ...applied, q: q.trim() || undefined, date: date.date && date.endDate ? { from: date.date, to: date.endDate } : undefined });
  const reset = () => {
    setQ('');
    setDate({ date: '2026.08.01', endDate: '2026.08.31' });
    apply(CB_INIT);
  };
  const drop = (k: keyof CbApplied) => {
    const next = { ...applied };
    delete next[k];
    apply(next);
  };

  const per = parseInt(size, 10);
  let rows = CB_DATA[Number(tab)].filter((r) => (!applied.status || r.status === applied.status) && (!applied.q || r.name.includes(applied.q) || r.code.includes(applied.q)) && (!applied.date || (r.date >= applied.date.from && r.date <= applied.date.to)));
  if (sort) {
    const num = sort.key === 'fee' || sort.key === 'code';
    const v = (r: LRow) => (num ? Number(r[sort.key].replace(/,/g, '')) : r[sort.key]);
    rows = [...rows].sort((a, b) => (v(a) > v(b) ? 1 : v(a) < v(b) ? -1 : 0) * sort.dir);
  }
  const pages = Math.max(1, Math.ceil(rows.length / per));
  const cur = Math.min(page, pages);
  const pageRows = rows.slice((cur - 1) * per, cur * per);
  const ctrlRow: CSSProperties = { padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-12')}` };
  const chips: [keyof CbApplied, string][] = [];
  if (applied.q) chips.push(['q', `검색어: ${applied.q}`]);
  if (applied.date) chips.push(['date', `등록일: ${applied.date.from} - ${applied.date.to}`]);
  if (applied.status) chips.push(['status', `상태: ${applied.status}`]);

  return (
    <Card pad={0} style={{ overflow: 'visible', paddingTop: tok('space-12'), display: 'flex', flexDirection: 'column' }}>
      {/* 슬롯 1 탭: 묶음을 바꾸면 컨텐트 · 선택 · 페이지가 그 묶음 기준으로 바뀐다 */}
      <div style={{ padding: px24, borderBottom: line }}>
        <Tabs
          type="anchor"
          size="small"
          items={tabs(CB_TABS)}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setSel([]);
            setPage(1);
          }}
        />
      </div>
      {/* 슬롯 2 상세 검색: 콜아웃 → 입력 줄 → 적용 조건 칩 (아래 액션영역과 하단 구분선) */}
      <div style={{ borderBottom: line }}>
        <div style={{ padding: `${tok('space-6')} ${tok('space-24')} 0`, borderBottom: line }}>
          <Callout tone="highlight" layout="horizontal" showBackground={false} showClose={false} title="안내" description="이 목록에만 적용되는 상세 검색입니다." />
        </div>
        <Row gap={16} wrap style={ctrlRow}>
          <Row gap={12} align="flex-start" wrap style={{ minWidth: 0 }}>
            <SearchField size="medium" placeholder="상품명 · 코드 검색" width={w(5)} value={q} onChange={setQ} onSearch={search} />
            <DatePicker showCalendar={false} size="medium" mode="dateRange" value={date} onChange={setDate} />
          </Row>
          <Row gap={16} style={{ marginLeft: 'auto' }}>
            <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" onClick={reset} />
            <Button appearance="base" size="medium" label="상세조회" onClick={search} />
          </Row>
        </Row>
        <Row gap={8} wrap style={{ ...ctrlRow, paddingTop: tok('space-20'), rowGap: tok('space-12'), minHeight: tok('size-32') }}>
          {chips.length ? (
            <>
              {chips.map(([k, label]) => (
                <RemoveChip key={k} label={label} removeLabel={`${label} 조건 해제`} onRemove={() => drop(k)} />
              ))}
              <Button type="text" appearance="base" label="전체 해제" showLeadingIcon leadingIcon="line/retry" onClick={() => apply({})} />
            </>
          ) : (
            <Text size={12} tone="faint">
              적용된 조건 없음 · 전체 목록
            </Text>
          )}
        </Row>
      </div>
      {/* 슬롯 3 액션: 선택 건수 · 선택 해제(0건이면 전체 선택) / 엑셀 다운로드 · 저장 */}
      <Row gap={12} wrap style={{ padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-12')}`, boxSizing: 'border-box' }}>
        <Text size={14}>
          <Text size={14} weight={600} tone="brand">
            {sel.length}건
          </Text>{' '}
          선택됨
        </Text>
        <Button type="text" appearance="base" label={sel.length ? '선택 해제' : '전체 선택'} onClick={() => setSel(sel.length ? [] : pageRows.map((r) => r.id))} />
        <Flash msg={msg} />
        <Row gap={12} style={{ marginLeft: 'auto' }}>
          <Button appearance="secondary" size="medium" label="엑셀 다운로드" showLeadingIcon leadingIcon="line/download" onClick={() => flash(`${rows.length}건을 엑셀로 내려받았습니다 (흉내)`)} />
          <Button appearance="primary" size="medium" label="저장" onClick={() => flash(sel.length ? `선택한 ${sel.length}건을 저장했습니다` : '저장했습니다')} />
        </Row>
      </Row>
      {/* 슬롯 4 컨텐트: 표 (행 선택 · 열 머리 정렬) */}
      <div style={{ paddingTop: tok('space-12') }}>
        <LiveGrid
          cols={CB_COLS}
          rows={pageRows}
          select
          selected={sel}
          onSelect={setSel}
          onSort={(key) => setSort((s) => (s && s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }))}
          empty="조건에 맞는 결과가 없습니다. 조건을 바꾸거나 해제해 보세요."
        />
      </div>
      {/* 슬롯 5 스테이터스 바: 건수 · 페이지 · 보기 개수 */}
      <Bar style={{ padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-12')}`, flexWrap: 'wrap', gap: tok('space-16') }}>
        <Text size={14} tone="muted">
          총 <b>{rows.length}</b>건
        </Text>
        <Grow />
        <Pagination key={`${pages}`} total={pages} page={cur} onPageChange={setPage} showBoundaryControls={false} />
        <Grow />
        <Select
          size="medium"
          importance="none"
          options={SIZES}
          value={size}
          onChange={(v) => {
            setSize(v);
            setPage(1);
          }}
          width={w(3.5)}
          minWidth={0}
        />
        <Button type="icon" appearance="base" size="medium" icon="line/fullscreen" label="전체보기" />
      </Bar>
    </Card>
  );
}

// =====================================================================
// layout_content_columns · 다단 영역
// =====================================================================

const COL_ROWS: LRow[] = [
  { id: 'p1', name: '5G 프리미엄', status: '운영중', fee: '89,000' },
  { id: 'p2', name: '5G 스탠다드', status: '운영중', fee: '69,000' },
  { id: 'p3', name: '5G 슬림', status: '대기', fee: '49,000' },
  { id: 'p4', name: '인터넷 500M', status: '대기', fee: '33,000' },
  { id: 'p5', name: '인터넷 1G', status: '운영중', fee: '38,500' },
];
const STATUS = ['운영중', '대기', '중지'];

/** 하단 제출 바 (action_bottom): 왼쪽 미충족 건수(또는 처리 결과 문구), 오른쪽 끝 [임시저장] · [신청제출]. 미충족이 있으면 [신청제출] 비활성 */
const SubmitBarLive = ({ unmet, msg, done, onTemp, onSubmit }: { unmet: number; msg?: string; done?: boolean; onTemp: () => void; onSubmit: () => void }) => (
  <div
    data-demo="submit-bar"
    style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: tok('space-8'), minHeight: tok('size-64'), boxSizing: 'border-box', padding: `${tok('space-8')} ${tok('space-24')}`, border: line, borderRadius: tok('radius-12'), background: tok('color-bg-base') }}
  >
    {unmet && !done ? (
      <Row gap={8}>
        <Icon name="colored/error" size={tok('size-20')} />
        <Text size={14} weight={500}>
          미충족 항목이{' '}
          <Text size={14} weight={500} tone="danger">
            {unmet}건
          </Text>{' '}
          있습니다
        </Text>
      </Row>
    ) : (
      <Flash msg={msg ?? ''} />
    )}
    <Row gap={8} style={{ marginLeft: 'auto', flexShrink: 0 }}>
      <Button appearance="secondary" size="large" label="임시저장" onClick={onTemp} disabled={done} />
      <Button appearance="primary" size="large" label={done ? '제출 완료' : '신청제출'} showLeadingIcon leadingIcon="line/check" disabled={!!unmet || done} onClick={onSubmit} />
    </Row>
  </div>
);

/** 종속 · 세트 액션 있음: 앞 단 목록에서 고르면 뒤 단이 채워지고, 고친 값은 세트 액션 [저장]으로 모든 단에 반영 */
function ColumnsDependent() {
  const [data, setData] = useState(COL_ROWS);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, { fee: string; status: string }>>({});
  const [msg, flash] = useFlash();
  const list = data.filter((r) => !query || r.name.includes(query));
  const row = data.find((r) => r.id === sel);
  const e = row ? (edits[row.id] ?? { fee: row.fee, status: row.status }) : null;
  const dirty = Object.keys(edits).filter((id) => {
    const r = data.find((x) => x.id === id);
    return r && (r.fee !== edits[id].fee || r.status !== edits[id].status);
  });
  const edit = (patch: Partial<{ fee: string; status: string }>) => row && e && setEdits({ ...edits, [row.id]: { ...e, ...patch } });
  const save = () => {
    setData(data.map((r) => (edits[r.id] ? { ...r, ...edits[r.id] } : r)));
    setEdits({});
    flash(`${dirty.length}건을 저장했습니다`);
  };
  return (
    <Card pad={0} style={{ overflow: 'hidden' }}>
      {/* 세트 액션 (action_basic): 서브 타이틀 · 저장 */}
      <Bar top={false} bottom style={actionBar}>
        <Text size={16} weight={600}>
          요금제 일괄 변경
        </Text>
        <Row gap={12} style={{ marginLeft: 'auto' }}>
          {dirty.length ? (
            <Text size={14} tone="muted">
              저장 전 변경{' '}
              <Text size={14} weight={600} tone="brand">
                {dirty.length}건
              </Text>
            </Text>
          ) : (
            <Flash msg={msg} />
          )}
          <Button appearance="primary" size="medium" label="저장" disabled={!dirty.length} onClick={save} />
        </Row>
      </Bar>
      <div style={{ ...grid12, alignItems: 'stretch', minHeight: h82(4) }}>
        {/* 앞 단: 단 안 조회 → 목록. 다시 조회하면 뒤 단을 비운다 */}
        <div style={{ gridColumn: 'span 5', minWidth: 0 }}>
          <Row gap={8} style={{ padding: `${tok('space-16')} ${tok('space-16')} ${tok('space-12')}` }}>
            <SearchField
              size="small"
              placeholder="상품명"
              value={q}
              onChange={setQ}
              onSearch={() => {
                setQuery(q.trim());
                setSel(null);
              }}
              width="100%"
            />
            <Button
              appearance="base"
              size="small"
              label="조회"
              onClick={() => {
                setQuery(q.trim());
                setSel(null);
              }}
            />
          </Row>
          <LiveGrid
            cols={[
              { key: 'name', label: '상품명' },
              { key: 'status', label: '상태', w: tok('size-82') },
            ]}
            rows={list}
            active={sel}
            onRowClick={setSel}
            empty="조회 결과가 없습니다."
          />
        </div>
        {/* 뒤 단: 앞 단에서 고른 상품 (선택 전에는 선택 대기 안내) */}
        <div data-demo="col-detail" style={{ gridColumn: 'span 7', borderLeft: line, minWidth: 0 }}>
          {row && e ? (
            <Stack gap={20} style={{ padding: tok('space-24') }}>
              <Row gap={8}>
                <Text size={16} weight={600}>
                  {row.name}
                </Text>
                {dirty.includes(row.id) ? <Badge type="basic" tone="attention" label="저장 전" /> : null}
              </Row>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: tok('space-16') }}>
                <TextField size="medium" label="월정액(원)" showLabel value={e.fee} onChange={(v) => edit({ fee: v.replace(/[^\d,]/g, '') })} width="100%" />
                <Select size="medium" label="상태" showLabel options={STATUS} value={e.status} onChange={(v) => edit({ status: v })} width="100%" />
              </div>
              <Text size={12} tone="faint">
                고친 값은 위 세트 액션의 [저장]으로 한꺼번에 저장합니다. 저장하면 앞 단 목록에도 반영됩니다.
              </Text>
            </Stack>
          ) : (
            <Hint style={{ height: '100%', boxSizing: 'border-box' }}>상품을 선택해주세요</Hint>
          )}
        </div>
      </div>
    </Card>
  );
}

/** 동위 · 하단 액션: 한 번의 조회가 두 단을 채우고, 고친 값은 저장 전에도 다른 단에 곧바로 비친다 */
function ColumnsPeer() {
  const [no, setNo] = useState('');
  const [noErr, setNoErr] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [v, setV] = useState({ name: '', phone: '', addr: '' });
  const [done, setDone] = useState(false);
  const [msg, flash] = useFlash();
  const unmet = loaded ? [v.name, v.phone].filter((x) => !x.trim()).length : 2;
  const query = () => {
    if (!no.trim()) {
      setNoErr(true);
      return;
    }
    setNoErr(false);
    setLoaded(true);
    setDone(false);
    setV({ name: '홍길동', phone: '010-1234-5678', addr: '서울시 중구 세종대로 110' });
  };
  const wait = <Hint style={{ height: '100%', boxSizing: 'border-box' }}>조회조건을 입력한 뒤 조회해 주세요.</Hint>;
  return (
    <Stack gap={20}>
      {/* 조회조건 (세트 밖 위) */}
      <Card tone="faint" pad={16}>
        <Row gap={12} align="flex-start" wrap>
          <TextField size="medium" label="고객번호" aria-label="고객번호" placeholder="고객번호 (예: 1001)" value={no} onChange={(x) => (setNo(x), x && setNoErr(false))} invalid={noErr} showHelperText={noErr} helperText="고객번호를 입력해 주세요." width={w(6)} onKeyDown={(ev) => ev.key === 'Enter' && query()} />
          <Button appearance="primary" size="medium" label="조회" onClick={query} />
        </Row>
      </Card>
      <div style={{ ...grid12, gap: tok('space-12'), alignItems: 'stretch' }}>
        <Card pad={0} style={{ gridColumn: 'span 5', overflow: 'hidden' }}>
          {loaded ? (
            <Stack gap={16} style={{ padding: tok('space-24') }}>
              <Text size={16} weight={600}>
                고객 정보
              </Text>
              <TextField size="medium" label="고객명" showLabel importance="required" value={v.name} onChange={(x) => setV({ ...v, name: x })} invalid={!v.name.trim()} showHelperText={!v.name.trim()} helperText="고객명을 입력해 주세요." width="100%" disabled={done} />
              <TextField size="medium" label="연락처" showLabel importance="required" value={v.phone} onChange={(x) => setV({ ...v, phone: x })} invalid={!v.phone.trim()} showHelperText={!v.phone.trim()} helperText="연락처를 입력해 주세요." width="100%" disabled={done} />
              <TextField size="medium" label="주소" showLabel value={v.addr} onChange={(x) => setV({ ...v, addr: x })} width="100%" disabled={done} />
            </Stack>
          ) : (
            wait
          )}
        </Card>
        <Card pad={0} style={{ gridColumn: 'span 7', overflow: 'hidden' }}>
          {loaded ? (
            <Stack gap={12} style={{ padding: tok('space-24') }}>
              <Row gap={8}>
                <Text size={16} weight={600}>
                  청구서 미리보기
                </Text>
                <Text size={12} tone="faint">
                  왼쪽 단에서 고친 값이 저장 전에도 곧바로 비칩니다
                </Text>
              </Row>
              <div data-demo="peer-preview">
                <Stack gap={10}>
                  <Pair k="받는 분" v={v.name} />
                  <Pair k="연락처" v={v.phone} />
                  <Pair k="청구지" v={v.addr} />
                  <Pair k="이번 달 청구액" v="89,000원" />
                </Stack>
              </div>
            </Stack>
          ) : (
            wait
          )}
        </Card>
      </div>
      {/* 하단 액션 (action_bottom): 단 그리드 맨 아래 한 번 */}
      <SubmitBarLive
        unmet={unmet}
        msg={msg}
        done={done}
        onTemp={() => flash('임시저장했습니다')}
        onSubmit={() => {
          setDone(true);
          flash('신청을 접수했습니다');
        }}
      />
    </Stack>
  );
}

function ColumnsDemo() {
  const [mode, setMode] = useState('dep');
  return (
    <Stack gap={16}>
      <Mode
        items={[
          ['dep', '종속 · 세트 액션 있음'],
          ['peer', '동위 · 하단 액션'],
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'dep' ? <ColumnsDependent /> : <ColumnsPeer />}
    </Stack>
  );
}

// =====================================================================
// layout_form_big · layout_form_stack (같은 입력 · 결과 슬롯을 좌우 / 상하로)
// =====================================================================

type Outcome = 'ok' | 'deny' | 'fail';
const PLANS: { name: string; fee: number; note: string; outcome: Outcome }[] = [
  { name: '5G 프리미엄', fee: 89000, note: '처리 가능', outcome: 'ok' },
  { name: '5G 스탠다드', fee: 69000, note: '처리 가능', outcome: 'ok' },
  { name: '5G 시니어', fee: 49000, note: '처리 불가 결과를 흉내 냅니다', outcome: 'deny' },
  { name: 'LTE 베이직', fee: 33000, note: '송신 실패를 흉내 냅니다', outcome: 'fail' },
];
const planOf = (n: string) => PLANS.find((p) => p.name === n);

/** 값 찾기 목록 (lookupField 검색 창 자리: 사이드 패널 대신 필드 아래에 펼친다) */
const PlanPicker = ({ onPick, onClose, withNote }: { onPick: (name: string) => void; onClose: () => void; withNote?: boolean }) => (
  <div role="listbox" aria-label="요금제 고르기" style={{ display: 'flex', flexDirection: 'column', marginTop: tok('space-6'), padding: tok('space-6'), border: line, borderRadius: tok('radius-8'), background: tok('color-bg-base'), boxShadow: tok('shadow-medium') }}>
    {PLANS.map((p) => (
      <button
        key={p.name}
        type="button"
        role="option"
        aria-selected={false}
        onClick={() => onPick(p.name)}
        style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), padding: `${tok('space-8')} ${tok('space-10')}`, border: 0, borderRadius: tok('radius-6'), background: 'transparent', cursor: 'pointer', textAlign: 'left', font: 'inherit' }}
      >
        <Text size={14} weight={500}>
          {p.name}
        </Text>
        <Text size={12} tone="muted">
          {won(p.fee)}
          {withNote ? ` · ${p.note}` : ''}
        </Text>
      </button>
    ))}
    <Row gap={8} justify="flex-end" style={{ padding: `${tok('space-4')} ${tok('space-6')} 0` }}>
      <Button type="text" appearance="base" label="선택 해제" onClick={() => onPick('')} />
      <Button type="text" appearance="base" label="닫기" onClick={onClose} />
    </Row>
  </div>
);

type Phase = 'idle' | 'sending' | Outcome;

/**
 * 기본 조합: 입력(단순형, 헤더 [송신] 항상 활성) | 결과(처리 결과형).
 * 송신 → 검증 오류면 인라인 오류 · 첫 오류로 포커스, 통과면 슬롯 1 잠금 · 슬롯 2 처리 중 → 결과(처리 가능 · 처리 불가 · 송신 실패).
 * 결과 뒤 입력을 고치면 결과는 두고 주의 콜아웃 + 후속 버튼 비활성.
 */
function BasicCombo({ stack, scroller }: { stack?: boolean; scroller?: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const [name, setName] = useState('홍길동');
  const [plan, setPlan] = useState('5G 프리미엄');
  const [err, setErr] = useState<{ name?: boolean; plan?: boolean }>({});
  const [phase, setPhase] = useState<Phase>('idle');
  const [changed, setChanged] = useState(false);
  const [sent, setSent] = useState({ name: '', plan: '' });
  const [picker, setPicker] = useState(false);
  const [follow, setFollow] = useState('');
  const result = useRef<HTMLDivElement>(null);
  const later = useLater();
  const locked = phase === 'sending';
  const touched = () => (phase === 'ok' || phase === 'deny') && setChanged(true);

  const send = () => {
    const e = { name: !name.trim(), plan: !plan };
    setErr(e);
    if (e.name || e.plan) {
      document.getElementById(`${uid}-${e.name ? 'name' : 'plan'}`)?.focus();
      return;
    }
    setPicker(false);
    setPhase('sending');
    setFollow('');
    later(() => {
      setPhase(planOf(plan)?.outcome ?? 'ok');
      setChanged(false);
      setSent({ name: name.trim(), plan });
      // 상하 배치: 결과가 아래에 있으므로 결과 위치로 스크롤
      if (stack) scrollInside(scroller?.current ?? null, result.current);
    }, 900);
  };

  const ok = phase === 'ok' && !changed && !follow;
  const deny = phase === 'deny' && !changed && !follow;
  const input = (
    <SlotCard>
      <SlotHead title="발급 정보 입력">
        <Button appearance="primary" size="medium" label={locked ? '송신 중' : '송신'} disabled={locked} onClick={send} />
      </SlotHead>
      <Stack gap={24} style={body}>
        <TextField
          id={`${uid}-name`}
          size="large"
          label="신청자명"
          showLabel
          importance="required"
          showRequired
          value={name}
          onChange={(v) => {
            setName(v);
            if (v.trim()) setErr({ ...err, name: false });
            touched();
          }}
          invalid={!!err.name}
          showHelperText={!!err.name}
          helperText="신청자명을 입력해 주세요."
          disabled={locked}
          width="100%"
        />
        <div>
          <LookupField
            id={`${uid}-plan`}
            size="medium"
            label="요금제"
            showLabel
            importance="required"
            actionType="square"
            actionLabel="검색"
            placeholder="요금제를 검색해 고르세요"
            value={plan}
            onSearch={() => setPicker((o) => !o)}
            invalid={!!err.plan}
            showHelperText={!!err.plan}
            helperText="요금제를 선택해 주세요."
            disabled={locked}
            width="100%"
          />
          {picker ? (
            <PlanPicker
              withNote
              onClose={() => setPicker(false)}
              onPick={(p) => {
                setPlan(p);
                setPicker(false);
                if (p) setErr({ ...err, plan: false });
                touched();
              }}
            />
          ) : null}
        </div>
      </Stack>
      <SlotFoot>
        <Text size={12} tone="muted">
          담당자 연락처
        </Text>
        <Text size={12} weight={600}>
          010-1234-5678
        </Text>
      </SlotFoot>
    </SlotCard>
  );

  const output = (
    <SlotCard>
      <Bar top={false} bottom style={{ padding: pad1224, flexWrap: 'wrap', flexShrink: 0 }}>
        <Text size={16} weight={600}>
          처리 결과
        </Text>
        <Row gap={8} style={{ marginLeft: 'auto' }}>
          <Button appearance="secondary" size="medium" label="반려" disabled={!deny} onClick={() => setFollow('반려를 요청했습니다 (사이드 패널 처리는 흉내만 냅니다)')} />
          <Button appearance="primary" size="medium" label="승인요청" disabled={!ok} onClick={() => setFollow('승인요청을 보냈습니다 (사이드 패널 처리는 흉내만 냅니다)')} />
        </Row>
      </Bar>
      <div data-demo="result" style={{ minWidth: 0 }}>
        {phase === 'idle' ? (
          <Hint>처리 대기 · 입력값을 송신하면 처리 결과가 여기에 표시됩니다.</Hint>
        ) : phase === 'sending' ? (
          <Stack gap={12} style={body}>
            <Skeleton shape="rectangle" width="60%" height={tok('size-20')} />
            <Skeleton shape="rectangle" width="100%" height={tok('size-44')} />
            <Skeleton shape="rectangle" width="100%" height={tok('size-44')} />
          </Stack>
        ) : phase === 'fail' ? (
          <Stack gap={12} style={body}>
            <Callout tone="danger" layout="horizontal" title="송신 실패" description="일시적인 오류로 송신하지 못했습니다. 잠시 후 다시 송신해 주세요." showClose={false} />
          </Stack>
        ) : (
          <Stack gap={12} style={body}>
            {changed ? <Callout tone="attention" layout="horizontal" title="입력값 변경" description="입력값이 변경되었습니다. 다시 송신해 주세요." showClose={false} /> : null}
            {phase === 'ok' ? (
              <Callout tone="success" layout="horizontal" title="처리 가능" description="발급 조건을 모두 충족했습니다. [승인요청]으로 진행하세요." showClose={false} />
            ) : (
              <Callout tone="danger" layout="horizontal" title="처리 불가" description="선택한 요금제는 신청자 연령 조건을 충족하지 않습니다. [반려]만 할 수 있습니다." showClose={false} />
            )}
            <div style={{ border: line, borderRadius: tok('radius-8'), overflow: 'hidden' }}>
              <LiveGrid
                cols={[
                  { key: 'k', label: '항목', w: w(3) },
                  { key: 'v', label: '송신 값' },
                ]}
                rows={[
                  { id: 'a', k: '신청자명', v: sent.name },
                  { id: 'b', k: '요금제', v: sent.plan },
                  { id: 'c', k: '월 요금', v: won(planOf(sent.plan)?.fee ?? 0) },
                ]}
              />
            </div>
            {follow ? <Flash msg={follow} /> : null}
          </Stack>
        )}
      </div>
    </SlotCard>
  );

  return stack ? (
    <Stack gap={40}>
      {input}
      <div ref={result}>{output}</div>
    </Stack>
  ) : (
    <Row gap={40} align="stretch" wrap style={{ rowGap: tok('space-40') }}>
      <div style={{ flex: `0 0 ${w(8)}`, maxWidth: '100%' }}>{input}</div>
      <div ref={result} style={{ flex: `1 1 ${w(8)}`, minWidth: 0 }}>
        {output}
      </div>
    </Row>
  );
}

// ---------- 그룹 조합 (빅 폼 · 그룹형 입력 + 실시간 프리뷰) ----------

const GROUPS: [string, boolean][] = [
  ['고객 정보', true],
  ['상품/요금제', true],
  ['부가서비스', false],
  ['단말/할부', false],
  ['결제/청구', true],
  ['함께 가입 회선', false],
  ['약정/동의', true],
];
type GV = { name: string; birth: string; plan: string; addon: string[]; device: string; inst: string; pay: string; line: string; agree: boolean };
const GV_INIT: GV = { name: '홍길동', birth: '', plan: '', addon: [], device: '', inst: '', pay: '자동이체', line: '', agree: false };
const ADDONS: [string, number][] = [
  ['컬러링', 3300],
  ['데이터 쉐어링', 5500],
];
const birthOk = (s: string) => /^\d{4}\.?\d{2}\.?\d{2}$/.test(s.trim());
/** 필수 항목: [키, 이름, 그룹 번호, 미충족이면 true] */
const unmetOf = (v: GV): { key: string; label: string; g: number }[] =>
  [
    { key: 'name', label: '고객명', g: 0, bad: !v.name.trim() },
    { key: 'birth', label: '생년월일', g: 0, bad: !birthOk(v.birth) },
    { key: 'plan', label: '요금제', g: 1, bad: !v.plan },
    { key: 'pay', label: '결제수단', g: 4, bad: !v.pay },
    { key: 'agree', label: '약관 동의', g: 6, bad: !v.agree },
  ].filter((x) => x.bad);

type GPhase = 'input' | 'confirm' | 'submitting' | 'done';

/**
 * 그룹 조합: 입력(그룹 바로가기 tab_anchor · 폼 그룹 accordion) → 결과(신청 요약 · 제출 전 확인 · 제출 바).
 * 값을 고치면 요약 · 미충족이 바로 갱신, 미충족 항목을 누르면 그 그룹을 펼쳐 필드로 포커스, 바로가기를 누르면 그 그룹으로 스크롤,
 * 스크롤하면 바로가기 선택이 따라 바뀐다. 미충족 0건이면 제출 → 확인 → 제출 중 → 접수완료(잠금).
 * stack: 상하 배치(컨텐트 영역 전체 스크롤, 바로가기 상단 고정 · 제출 바 하단 고정)
 */
function GroupCombo({ stack, scroller }: { stack?: boolean; scroller?: RefObject<HTMLDivElement | null> }) {
  const uid = useId();
  const [v, setV] = useState<GV>(GV_INIT);
  const [open, setOpen] = useState<boolean[]>(GROUPS.map((_, i) => i < 2));
  const [active, setActive] = useState('0');
  const [picker, setPicker] = useState(false);
  const [bill, setBill] = useState(false);
  const [phase, setPhase] = useState<GPhase>('input');
  const [msg, flash] = useFlash();
  const [footMsg, footFlash] = useFlash();
  const groupEls = useRef<(HTMLDivElement | null)[]>([]);
  const ownScroll = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const check = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const later = useLater();
  const box = () => (stack ? (scroller?.current ?? null) : ownScroll.current);
  const offset = () => (stack ? (head.current?.offsetHeight ?? 0) : 0);
  const locked = phase === 'submitting' || phase === 'done';
  const unmet = unmetOf(v);
  const set = (patch: Partial<GV>) => setV({ ...v, ...patch });
  const fee = planOf(v.plan)?.fee ?? 0;
  const addFee = ADDONS.filter(([a]) => v.addon.includes(a)).reduce((s, [, f]) => s + f, 0);
  const disc = v.pay === '자동이체' && fee ? 1000 : 0;
  const total = fee ? fee + addFee - disc : 0;
  const reqDone = GROUPS.filter(([, r], i) => r && !unmet.some((u) => u.g === i)).length;

  const openGroup = (g: number) => setOpen((o) => o.map((x, i) => (i === g ? true : x)));
  const goGroup = (g: number) => {
    openGroup(g);
    setActive(String(g));
    afterOpen(groupEls.current[g], () => scrollInside(box(), groupEls.current[g], offset()));
  };
  const goField = (key: string, g: number) => {
    openGroup(g);
    setActive(String(g));
    window.setTimeout(() => document.getElementById(`${uid}-${key}`)?.focus({ preventScroll: true }), 0);
    afterOpen(groupEls.current[g], () => scrollInside(box(), groupEls.current[g], offset()));
  };
  // 스크롤하면 그룹 바로가기 선택이 지금 보이는 그룹으로 바뀐다
  useEffect(() => {
    const sc = box();
    if (!sc) return;
    const onScroll = () => {
      const t = sc.getBoundingClientRect().top + offset() + 1;
      let cur = 0;
      groupEls.current.forEach((el, i) => {
        if (el && el.getBoundingClientRect().top <= t) cur = i;
      });
      setActive(String(cur));
    };
    sc.addEventListener('scroll', onScroll);
    return () => sc.removeEventListener('scroll', onScroll);
    // 스크롤 상자는 처음 그린 뒤 바뀌지 않는다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const submit = () => {
    setPhase('submitting');
    later(() => {
      setPhase('done');
      requestAnimationFrame(() => {
        if (stack) scrollInside(box(), top.current, 0);
      });
    }, 900);
  };

  const fieldGrid: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: tok('space-16'), paddingTop: tok('space-12') };
  const fields: ReactNode[] = [
    <div key="0" style={fieldGrid}>
      <TextField id={`${uid}-name`} size="medium" label="고객명" showLabel importance="required" showRequired value={v.name} onChange={(x) => set({ name: x })} invalid={!v.name.trim()} showHelperText={!v.name.trim()} helperText="고객명을 입력해 주세요." disabled={locked} width="100%" />
      <TextField
        id={`${uid}-birth`}
        size="medium"
        label="생년월일"
        showLabel
        importance="required"
        showRequired
        placeholder="예: 1990.01.01"
        value={v.birth}
        onChange={(x) => set({ birth: x })}
        invalid={!!v.birth && !birthOk(v.birth)}
        showHelperText={!!v.birth && !birthOk(v.birth)}
        helperText="생년월일 8자리를 입력해 주세요 (예: 1990.01.01)."
        disabled={locked}
        width="100%"
      />
    </div>,
    <div key="1" style={fieldGrid}>
      <div style={{ gridColumn: 'span 2' }}>
        <LookupField id={`${uid}-plan`} size="medium" label="요금제" showLabel importance="required" actionType="square" actionLabel="검색" placeholder="요금제를 검색해 고르세요" value={v.plan} onSearch={() => setPicker((o) => !o)} disabled={locked} width="100%" />
        {picker ? (
          <PlanPicker
            onClose={() => setPicker(false)}
            onPick={(p) => {
              set({ plan: p });
              setPicker(false);
            }}
          />
        ) : null}
      </div>
    </div>,
    <div key="2" style={fieldGrid}>
      {ADDONS.map(([a, f]) => (
        <Checkbox key={a} size="medium" label={`${a} (${won(f)})`} selection={v.addon.includes(a) ? 'checked' : 'unchecked'} onSelectionChange={(s) => set({ addon: s === 'checked' ? [...v.addon, a] : v.addon.filter((x) => x !== a) })} disabled={locked} />
      ))}
    </div>,
    <div key="3" style={fieldGrid}>
      <Select size="medium" label="단말" showLabel options={['유심 단독', '갤럭시 S26', '아이폰 18']} placeholder="선택" value={v.device} onChange={(x) => set({ device: x })} disabled={locked} width="100%" />
      <Select size="medium" label="할부 개월" showLabel options={['일시불', '12개월', '24개월', '36개월']} placeholder="선택" value={v.inst} onChange={(x) => set({ inst: x })} disabled={locked} width="100%" />
    </div>,
    <div key="4" style={fieldGrid}>
      <Select id={`${uid}-pay`} size="medium" label="결제수단" showLabel showRequired importance="required" options={['자동이체', '신용카드', '지로']} placeholder="선택" value={v.pay} onChange={(x) => set({ pay: x })} disabled={locked} width="100%" />
    </div>,
    <div key="5" style={fieldGrid}>
      <TextField size="medium" label="함께 가입할 회선번호" showLabel placeholder="010-0000-0000" value={v.line} onChange={(x) => set({ line: x })} disabled={locked} width="100%" />
    </div>,
    <div key="6" style={fieldGrid}>
      <div style={{ gridColumn: 'span 2' }}>
        <Checkbox id={`${uid}-agree`} size="medium" label="이용약관 · 개인정보 수집에 동의합니다 (필수)" selection={v.agree ? 'checked' : 'unchecked'} onSelectionChange={(s) => set({ agree: s === 'checked' })} disabled={locked} />
      </div>
    </div>,
  ];

  const tabBar = (
    <div ref={head} style={{ borderBottom: line, paddingTop: tok(stack ? 'space-6' : 'space-24'), overflowX: 'auto', scrollbarWidth: 'none', flexShrink: 0, background: tok('color-bg-base'), ...(stack ? { position: 'sticky', top: 0, zIndex: 2, borderRadius: `${tok('radius-8')} ${tok('radius-8')} 0 0` } : {}) }}>
      <div style={{ padding: px24, width: 'max-content' }}>
        <Tabs type="anchor" size="small" items={tabs(GROUPS.map(([g]) => g))} value={active} onValueChange={(x) => goGroup(Number(x))} />
      </div>
    </div>
  );
  const groupList = (
    <div style={{ paddingTop: tok('space-20') }}>
      {GROUPS.map(([g, req], i) => (
        <div key={g} ref={(el) => (groupEls.current[i] = el)} data-group={g}>
          <Accordion
            type="basic"
            size="large"
            title={g}
            showBadge={req}
            badgeLabel="필수"
            listState={open[i] ? 'expanded' : 'collapsed'}
            onListStateChange={(s) => setOpen((o) => o.map((x, j) => (j === i ? s === 'expanded' : x)))}
            width="100%"
          >
            {fields[i]}
          </Accordion>
        </div>
      ))}
    </div>
  );
  const inputFoot = (
    <SlotFoot>
      {footMsg ? (
        <Flash msg={footMsg} />
      ) : (
        <Text size={12} tone="muted">
          필수 그룹 4개 중 {reqDone}개 입력
        </Text>
      )}
      <Row gap={8} style={{ marginLeft: 'auto' }}>
        <Button appearance="base" size="medium" label="고객인증" disabled={locked} onClick={() => footFlash(v.name.trim() ? `${v.name.trim()} 고객 인증을 완료했습니다 (흉내)` : '고객명을 먼저 입력해 주세요')} />
        <Button appearance="base" size="medium" label="적격심사" disabled={locked} onClick={() => footFlash(v.plan ? '적격심사를 통과했습니다 (흉내)' : '요금제를 먼저 골라 주세요')} />
      </Row>
    </SlotFoot>
  );

  const badge = phase === 'done' ? <Badge type="basic" tone="success" label="접수완료" /> : unmet.length ? <Badge type="basic" tone="attention" label={`미충족 ${unmet.length}건`} /> : <Badge type="basic" tone="success" label="제출 가능" />;
  const resultBody = (
    <Stack gap={12} style={{ ...body, flex: stack ? undefined : '1 1 auto', minHeight: 0, overflowY: stack ? undefined : 'auto' }}>
      {phase === 'done' ? <div ref={top}><Callout tone="success" layout="vertical" title="접수완료" description="신청번호 R-2026-1212-001 · 입력 내용은 조회만 할 수 있습니다." showClose={false} /></div> : null}
      <Row justify="space-between">
        <Text size={14} tone="muted">
          월 예상 요금
        </Text>
        <Text size={16} weight={600}>
          {total ? won(total) : '-'}
        </Text>
      </Row>
      {bill && fee ? (
        <Stack gap={6} style={{ padding: tok('space-12'), borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint') }}>
          <Pair k="기본료" v={won(fee)} />
          <Pair k="부가서비스" v={won(addFee)} />
          <Pair k="자동이체 할인" v={disc ? `-${won(disc)}` : '0원'} />
        </Stack>
      ) : null}
      <Pair k="고객명" v={v.name.trim()} />
      <Pair k="요금제" v={v.plan} />
      <Pair k="결제수단" v={v.pay} />
      <div ref={check}>
        <Stack gap={6} style={{ borderTop: line, paddingTop: tok('space-10') }}>
          <Text size={12} tone="faint">
            제출 전 확인
          </Text>
          <div data-demo="unmet" style={{ paddingTop: tok('space-12') }}>
            {unmet.length ? (
              <Stack gap={8}>
                <Callout tone="danger" title={`${unmet.map((u) => u.label).join(' · ')} 미입력`} showDescription={false} showClose={false} />
                <Row gap={12} wrap>
                  {unmet.map((u) => (
                    <Button key={u.key} type="text" appearance="base" showUnderline label={`${u.label} 입력하기`} onClick={() => goField(u.key, u.g)} />
                  ))}
                </Row>
              </Stack>
            ) : (
              <Callout tone="success" title="필수 항목을 모두 입력했습니다" showDescription={false} showClose={false} />
            )}
          </div>
        </Stack>
      </div>
    </Stack>
  );
  const submitBar = (
    <SlotFoot style={stack ? { position: 'sticky', bottom: 0, zIndex: 2, background: tok('color-bg-base'), border: line, borderRadius: `0 0 ${tok('radius-8')} ${tok('radius-8')}` } : undefined}>
      {msg ? (
        <Flash msg={msg} />
      ) : stack && unmet.length && phase !== 'done' ? (
        <button type="button" onClick={() => scrollInside(box(), check.current, offset())} style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', font: 'inherit' }} aria-label="제출 전 확인으로 이동">
          <Text size={14} weight={500}>
            미충족{' '}
            <Text size={14} weight={500} tone="danger" style={{ textDecoration: 'underline' }}>
              {unmet.length}건
            </Text>
          </Text>
        </button>
      ) : phase === 'submitting' ? (
        <Text size={14} tone="muted">
          제출 중입니다…
        </Text>
      ) : null}
      <Row gap={12} wrap justify="flex-end" style={{ marginLeft: 'auto', rowGap: tok('space-12') }}>
        <Button appearance="base" size="medium" label={bill ? '예상청구서 닫기' : '예상청구서'} disabled={!fee} onClick={() => setBill((b) => !b)} />
        {phase === 'done' ? null : (
          <>
            <Button appearance="base" size="medium" label="임시저장" disabled={locked} onClick={() => flash('임시저장했습니다 (확정되지 않음)')} />
            <Button appearance="primary" size="medium" label={phase === 'submitting' ? '제출 중' : '제출'} disabled={!!unmet.length || locked} onClick={() => setPhase('confirm')} />
          </>
        )}
      </Row>
    </SlotFoot>
  );
  const dialog =
    phase === 'confirm' ? (
      <Confirm
        title="신청 제출"
        message={`${v.name.trim()} 고객의 ${v.plan} 신청을 제출할까요? 제출하면 입력 내용을 고칠 수 없습니다.`}
        primary="제출"
        onOk={submit}
        onCancel={() => setPhase('input')}
      />
    ) : null;

  if (stack) {
    // 상하: 카드 본문 스크롤 없이 바깥(컨텐트 영역)이 스크롤. 제출 바는 컨텐트 끝까지 하단 고정되도록 결과 카드 밖, 같은 층에 둔다
    return (
      <div style={{ position: 'relative' }}>
        <Card pad={0} style={{ display: 'flex', flexDirection: 'column' }}>
          {tabBar}
          {groupList}
          {inputFoot}
        </Card>
        <div style={{ height: tok('space-40') }} />
        <Card pad={0} style={{ borderBottom: 0, borderRadius: `${tok('radius-8')} ${tok('radius-8')} 0 0` }}>
          <SlotHead title="신청 요약">{badge}</SlotHead>
          {resultBody}
        </Card>
        {submitBar}
        {dialog}
      </div>
    );
  }
  // 좌우: 두 카드는 같은 높이, 본문은 각자 안에서 스크롤 (헤더 · 바로가기 · 하단 바는 고정)
  return (
    <div style={{ position: 'relative' }}>
      <Row gap={40} align="stretch" wrap style={{ rowGap: tok('space-40'), height: h82(7) }}>
        <div style={{ flex: `999 1 ${w(12)}`, minWidth: 0, height: '100%' }}>
          <SlotCard>
            {tabBar}
            <div ref={ownScroll} data-demo="group-scroll" style={{ flex: '1 1 auto', minHeight: 0, overflowY: 'auto' }}>
              {groupList}
            </div>
            {inputFoot}
          </SlotCard>
        </div>
        <div style={{ flex: `1 0 ${w(8)}`, minWidth: 0, height: '100%' }}>
          <SlotCard>
            <SlotHead title="신청 요약">{badge}</SlotHead>
            {resultBody}
            {submitBar}
          </SlotCard>
        </div>
      </Row>
      {dialog}
    </div>
  );
}

function FormBigDemo() {
  const [mode, setMode] = useState('basic');
  return (
    <Stack gap={16}>
      <Mode
        items={[
          ['basic', '기본 조합'],
          ['big', '빅 폼 조합'],
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'basic' ? <BasicCombo /> : <GroupCombo />}
    </Stack>
  );
}

function FormStackDemo() {
  const [mode, setMode] = useState('basic');
  const sc = useRef<HTMLDivElement>(null);
  return (
    <Stack gap={16}>
      <Mode
        items={[
          ['basic', '기본 조합'],
          ['group', '그룹 조합'],
        ]}
        value={mode}
        onChange={setMode}
      />
      {/* 컨텐트 영역 자리: 이 상자 전체가 세로로 스크롤된다 (카드 본문 스크롤 없음) */}
      <div ref={sc} data-demo="content-scroll" style={{ height: h82(7), overflowY: 'auto', borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint') }}>
        {/* 여백은 안쪽 상자에: 스크롤 상자에 여백을 두면 고정 요소(바로가기 · 제출 바) 위아래로 내용이 비친다 */}
        <div style={{ padding: `0 ${tok('space-16')}` }}>
          <div style={{ height: tok('space-16') }} />
          {mode === 'basic' ? <BasicCombo key="b" stack scroller={sc} /> : <GroupCombo key="g" stack scroller={sc} />}
          <div style={{ height: tok('space-16') }} />
        </div>
      </div>
    </Stack>
  );
}

// =====================================================================
// layout_form_split · 분할 영역 (내비게이션 | 컨텐트)
// =====================================================================

/** 세로 탭 · 다단 탭 항목: 라벨(말줄임 + 툴팁) + 오른쪽 끝 건수. 선택 = 브랜드 글자 · 옅은 브랜드 바탕 · 안쪽 강조 선 */
const NavItem = ({ label, count, on, inner, onClick }: { label: string; count?: string; on?: boolean; inner?: boolean; onClick: () => void }) => (
  <div
    role="tab"
    tabIndex={0}
    aria-selected={!!on}
    title={label}
    onClick={onClick}
    onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onClick())}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: tok('space-8'),
      height: tok('size-44'),
      padding: `0 ${tok('space-12')} 0 ${tok(inner ? 'space-12' : 'space-24')}`,
      cursor: 'pointer',
      background: on ? tok('color-bg-brand-faint-default') : undefined,
      boxShadow: on ? `inset ${tok('border-width-2')} 0 0 ${tok('color-border-brand-strong-default')}` : undefined,
    }}
  >
    <Text size={14} weight={on ? 600 : 400} tone={on ? 'brand' : 'strong'} style={{ display: 'block', flex: '1 1 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
      {label}
    </Text>
    {count !== undefined ? <Badge type="count" tone={on ? 'highlight' : 'neutral'} emphasis="subtle" size="small" count={count} /> : null}
  </div>
);

type StepSt = 'completed' | 'current' | 'upcoming' | 'error';
/** 단계형 항목: 단계 표시(원) → 단계 이름 → 보조 상태 문구, 단계 사이 세로 연결선. 완료 단계는 눌러 다시 보고, 미진행은 누를 수 없다 */
function StepNav({ n, name, sub, status, last, onClick }: { n: number; name: string; sub: string; status: StepSt; last?: boolean; onClick?: () => void }) {
  const err = status === 'error';
  const ind = err ? 'color-bg-danger-strong' : `steps-${status}-indicator-color-bg-default`;
  const fg = err ? 'color-fg-neutral-on-inverse' : `steps-${status}-indicator-color-fg-default`;
  const can = status === 'completed' && !!onClick;
  return (
    <button
      type="button"
      data-step={n}
      aria-current={status === 'current' ? 'step' : undefined}
      disabled={!can}
      onClick={can ? onClick : undefined}
      style={{ display: 'flex', gap: tok('space-10'), width: '100%', margin: 0, border: 0, background: 'transparent', font: 'inherit', textAlign: 'left', cursor: can ? 'pointer' : 'default', padding: `${tok('space-8')} ${tok('space-12')} 0 ${tok('space-24')}` }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0, alignSelf: 'stretch' }}>
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: tok('steps-indicator-size'), height: tok('steps-indicator-size'), borderRadius: tok('steps-indicator-radius'), background: tok(ind), color: tok(fg) }}>
          {status === 'completed' || err ? (
            <Icon name={err ? 'line/danger' : 'line/check'} size={tok('steps-icon-size')} color={tok(fg)} />
          ) : (
            <Text size={12} weight={600} style={{ color: tok(fg) }}>
              {n}
            </Text>
          )}
        </span>
        {last ? null : <span style={{ flex: '1 1 auto', minHeight: tok('space-8'), borderLeft: `${tok('steps-connector-border-width')} solid ${tok('steps-connector-color-border-default')}` }} />}
      </div>
      <Stack gap={2} style={{ paddingBottom: tok('space-12'), minWidth: 0 }}>
        <Text size={14} weight={status === 'current' ? 600 : 400} tone={status === 'current' ? 'brand' : status === 'upcoming' ? 'faint' : err ? 'danger' : 'strong'}>
          {name}
        </Text>
        <Text size={12} tone={err ? 'danger' : 'faint'}>
          {sub}
        </Text>
      </Stack>
    </button>
  );
}

/** 분할 영역: 12 그리드, 카드 없이(레이아웃 카드 자리만) 세로 구분선 하나로 내비게이션 | 컨텐트. detail: 오른쪽 상세 패널(Figma 견본 P-Detail Panel)을 4칸으로 더한다 */
const Split = ({ nav, span, detail, children }: { nav: ReactNode; span: number; detail?: ReactNode; children: ReactNode }) => (
  <Card pad={0} style={{ position: 'relative', overflow: 'hidden' }}>
    <div style={{ ...grid12, minHeight: h82(5) }}>
      <div data-demo="split-nav" style={{ gridColumn: `span ${span}`, borderRight: line, paddingTop: tok('space-24'), paddingBottom: tok('space-8'), minWidth: 0 }}>
        {nav}
      </div>
      <div data-demo="split-content" style={{ gridColumn: `span ${12 - span - (detail ? 4 : 0)}`, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
      {detail ? (
        <div data-demo="split-detail" style={{ gridColumn: 'span 4', borderLeft: line, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          {detail}
        </div>
      ) : null}
    </div>
  </Card>
);

/** 상세 패널 묶음 제목 */
const PanelTitle = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={600}>
    {children}
  </Text>
);
/**
 * 상세 패널 (Figma 분할블록 <탭> · <다단 탭> 견본의 P-Detail Panel, 속성 1=조회후 · SB 원문에 없음): 표에서 고른 행의 상세.
 * Title Area(오른쪽 버튼 2개) → Container(타이틀 · 텍스트 / 칩 3개 / 청구액 / 타이틀 + 쌍) → footer('레이블 : 값'). 고른 행이 없으면 안내(Figma에 없음)
 */
function SplitDetail({ prod, on, onAct }: { prod?: Prod; on: boolean; onAct: (m: string) => void }) {
  const [kind, setKind] = useState('전체');
  if (!prod) return <Hint style={{ flex: '1 1 auto' }}>표에서 행을 고르면 상세가 보입니다.</Hint>;
  const fee = Number(prod.fee.replace(/,/g, ''));
  const bill = kind === '법인' ? Math.round((fee * 0.9) / 10) * 10 : fee;
  const code = `P-${prod.id.slice(1).padStart(4, '0')}`;
  return (
    <>
      <Bar top={false} bottom style={{ padding: `${tok('space-12')} ${tok('space-24')}`, flexShrink: 0 }}>
        <Row gap={8} style={{ marginLeft: 'auto' }}>
          <Button appearance="secondary" size="medium" label="복사" onClick={() => onAct(`‘${prod.name}’ 정보를 복사했습니다 (흉내)`)} />
          <Button appearance="primary" size="medium" label="수정" onClick={() => onAct(`‘${prod.name}’ 수정 화면을 엽니다 (흉내)`)} />
        </Row>
      </Bar>
      <Stack gap={24} style={{ padding: tok('space-24'), flex: '1 1 auto' }}>
        <Stack gap={4}>
          <PanelTitle>상품 요약</PanelTitle>
          <Text size={14} tone="muted">
            {[prod.cat, prod.sub].filter(Boolean).join(' › ')} · {prod.name}
          </Text>
        </Stack>
        <Row gap={8} wrap>
          {['전체', '개인', '법인'].map((t) => (
            <FilterChip key={t} size="medium" label={t} selection={t === kind ? 'selected' : 'unselected'} onSelectionChange={() => setKind(t)} />
          ))}
        </Row>
        <Row gap={12}>
          <Text size={14} tone="muted">
            청구액{kind === '법인' ? ' (법인 10% 할인 흉내)' : ''}
          </Text>
          <Text size={16} weight={600} style={{ marginLeft: 'auto' }}>
            {won(bill)}
          </Text>
        </Row>
        <Stack gap={8}>
          <PanelTitle>기본 정보</PanelTitle>
          <DataPair k="상품명" v={prod.name} />
          <DataPair k="분류" v={[prod.cat, prod.sub].filter(Boolean).join(' › ')} />
          <DataPair k="월정액" v={won(fee)} />
        </Stack>
        <Stack gap={8}>
          <PanelTitle>판매 정보</PanelTitle>
          <DataPair k="판매" v={on ? '판매중' : '중지'} />
          <DataPair k="등록일" v={prod.date} />
        </Stack>
      </Stack>
      <Bar style={{ padding: `${tok('space-16')} ${tok('space-24')}`, marginTop: 'auto', flexShrink: 0 }}>
        <Text size={14} tone="muted">
          상품 코드 : {code}
        </Text>
      </Bar>
    </>
  );
}

type Prod = { id: string; cat: string; sub: string; name: string; fee: string; on: boolean; date: string };
const PRODS: Prod[] = [
  ['모바일', '5G', '5G 프리미엄', '89,000', true],
  ['모바일', '5G', '5G 스탠다드', '69,000', true],
  ['모바일', '5G', '5G 슬림', '49,000', false],
  ['모바일', 'LTE', 'LTE 데이터 무제한', '69,000', true],
  ['모바일', 'LTE', 'LTE 베이직', '33,000', false],
  ['모바일', '데이터 쉐어링', '데이터 쉐어링 1회선', '11,000', true],
  ['모바일', '데이터 쉐어링', '데이터 쉐어링 2회선', '19,800', true],
  ['인터넷', '기가', '기가 인터넷 1G', '38,500', true],
  ['인터넷', '기가', '기가 와이파이 플러스', '44,000', false],
  ['인터넷', '500M', '인터넷 500M', '33,000', true],
  ['인터넷', '100M', '인터넷 100M', '22,000', true],
  ['인터넷', '100M', '인터넷 슬림 100M', '19,800', false],
  ['로밍', '데이터 로밍', '데이터 로밍 하루', '11,000', true],
  ['로밍', '데이터 로밍', '데이터 로밍 7일', '44,000', true],
  ['로밍', '음성 로밍', '음성 로밍 기본', '5,500', false],
  ['부가서비스', '', '컬러링', '3,300', true],
  ['부가서비스', '', '안심 차단', '2,200', true],
  ['부가서비스', '', '통화 매니저', '1,100', false],
].map(([cat, sub, name, fee, on], i) => ({ id: `s${i}`, cat: cat as string, sub: sub as string, name: name as string, fee: fee as string, on: on as boolean, date: `2026.08.${pad2(28 - i)}` }));
const V_TABS = ['전체 상품', '모바일', '인터넷', '로밍', '부가서비스'];
const M_TREE: [string, string[]][] = [
  ['모바일', ['5G', 'LTE', '데이터 쉐어링']],
  ['인터넷', ['기가', '500M', '100M']],
  ['로밍', ['데이터 로밍', '음성 로밍']],
];

/**
 * 세로 탭 · 다단 탭: 항목을 고르면 컨텐트(표)와 활성 항목 전용 액션 · 상태바가 그 항목 기준으로 바뀐다.
 * 판매 스위치를 바꾸면 저장 전 변경이 생기고, 그 상태로 다른 항목을 고르면 확인 대화상자. 저장하면 항목의 판매중 건수가 갱신된다.
 */
function SplitTabs({ multi }: { multi?: boolean }) {
  const [data, setData] = useState(PRODS);
  const [edits, setEdits] = useState<Record<string, boolean>>({});
  const [vt, setVt] = useState(V_TABS[0]);
  const [up, setUp] = useState(M_TREE[0][0]);
  const [low, setLow] = useState(M_TREE[0][1][0]);
  const [ask, setAsk] = useState<null | (() => void)>(null);
  const [cur, setCur] = useState<string | null>(null);
  const [msg, flash] = useFlash();
  const dirty = Object.keys(edits).filter((id) => data.find((p) => p.id === id)?.on !== edits[id]);
  const guard = (go: () => void) => (dirty.length ? setAsk(() => go) : go());
  const inV = (p: Prod, t: string) => t === '전체 상품' || p.cat === t;
  const rows = data.filter((p) => (multi ? p.cat === up && p.sub === low : inV(p, vt)));
  // 상세 패널: 고른 행(없거나 목록에서 빠지면 첫 행 = 조회 후)
  const pick = rows.find((p) => p.id === cur) ?? rows[0];
  const onCount = (f: (p: Prod) => boolean) => String(data.filter((p) => f(p) && p.on).length);
  const save = () => {
    setData(data.map((p) => (p.id in edits ? { ...p, on: edits[p.id] } : p)));
    setEdits({});
    flash(`${dirty.length}건을 저장했습니다 · 항목 건수에 반영`);
  };
  const nav = multi ? (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', height: '100%' }}>
      <div style={{ borderRight: line }}>
        {M_TREE.map(([u, subs]) => (
          <NavItem
            key={u}
            label={u}
            count={onCount((p) => p.cat === u)}
            on={u === up}
            onClick={() =>
              u !== up &&
              guard(() => {
                setUp(u);
                setLow(subs[0]);
                setEdits({});
              })
            }
          />
        ))}
      </div>
      <div>
        {(M_TREE.find(([u]) => u === up)?.[1] ?? []).map((s) => (
          <NavItem
            key={s}
            inner
            label={s}
            count={onCount((p) => p.cat === up && p.sub === s)}
            on={s === low}
            onClick={() =>
              s !== low &&
              guard(() => {
                setLow(s);
                setEdits({});
              })
            }
          />
        ))}
      </div>
    </div>
  ) : (
    V_TABS.map((t) => (
      <NavItem
        key={t}
        label={t}
        count={onCount((p) => inV(p, t))}
        on={t === vt}
        onClick={() =>
          t !== vt &&
          guard(() => {
            setVt(t);
            setEdits({});
          })
        }
      />
    ))
  );
  return (
    <Split span={multi ? 4 : 3} nav={nav} detail={<SplitDetail key={pick?.id ?? 'none'} prod={pick} on={pick ? (edits[pick.id] ?? pick.on) : false} onAct={flash} />}>
      {/* 활성 항목 전용 액션 (table 바로 위) */}
      <Bar top={false} bottom style={actionBar}>
        {dirty.length ? (
          <Text size={14} tone="muted">
            저장 전 변경{' '}
            <Text size={14} weight={600} tone="brand">
              {dirty.length}건
            </Text>
          </Text>
        ) : (
          <Flash msg={msg} />
        )}
        <Row gap={12} style={{ marginLeft: 'auto' }}>
          <Button appearance="secondary" size="medium" label="변경 취소" disabled={!dirty.length} onClick={() => setEdits({})} />
          <Button appearance="primary" size="medium" label="저장" disabled={!dirty.length} onClick={save} />
        </Row>
      </Bar>
      {/* 등록일은 오른쪽 상세 패널로 옮겨 표는 3열 */}
      <LiveGrid
        cols={[
          { key: 'name', label: '상품명' },
          { key: 'fee', label: '월정액', align: 'right' },
          { key: 'on', label: '판매', w: `calc(${tok('size-40')} * 3)` },
        ]}
        rows={rows.map((p) => ({ id: p.id, name: p.name, fee: p.fee, on: '' }))}
        active={pick?.id ?? null}
        onRowClick={setCur}
        render={(r, c) => {
          if (c.key !== 'on') return null;
          const cur = edits[r.id] ?? data.find((p) => p.id === r.id)?.on ?? false;
          return (
            <Row gap={8}>
              <Switch size="small" selection={cur ? 'checked' : 'unchecked'} aria-label={`${r.name} 판매`} onSelectionChange={(s) => setEdits({ ...edits, [r.id]: s === 'checked' })} />
              <Text size={12} tone={cur ? 'strong' : 'faint'} style={{ whiteSpace: 'nowrap' }}>
                {cur ? '판매중' : '중지'}
              </Text>
            </Row>
          );
        }}
      />
      {/* 활성 항목 전용 상태바 (table 바로 아래) */}
      <Bar style={{ padding: pad1224, marginTop: 'auto' }}>
        <Text size={14} tone="muted">
          총 <b>{rows.length}</b>건 · 판매중 {rows.filter((r) => edits[r.id] ?? r.on).length}건
        </Text>
      </Bar>
      {ask ? (
        <Confirm
          title="저장하지 않은 변경"
          message="저장하지 않은 변경이 있습니다. 이동하면 변경이 사라집니다."
          primary="이동"
          onOk={() => {
            ask();
            setAsk(null);
          }}
          onCancel={() => setAsk(null)}
        />
      ) : null}
    </Split>
  );
}

const STEP_NAMES = ['기본 정보', '회선 정보', '부가서비스', '확인'];
type StepVals = { name: string; phone: string; lines: { id: string; plan: string; no: string }[]; addon: string[] };
const STEP_INIT: StepVals = {
  name: '홍길동',
  phone: '010-1234-5678',
  lines: [
    { id: 'l1', plan: '5G 프리미엄', no: '010-1111-2222' },
    { id: 'l2', plan: '5G 스탠다드', no: '' },
    { id: 'l3', plan: 'LTE 베이직', no: '' },
  ],
  addon: [],
};
const phoneOk = (s: string) => /^01\d-?\d{3,4}-?\d{4}$/.test(s.trim());
/** 단계별 오류 필드 키 */
const stepErrors = (i: number, v: StepVals): string[] =>
  i === 0 ? [...(v.name.trim() ? [] : ['name']), ...(phoneOk(v.phone) ? [] : ['phone'])] : i === 1 ? v.lines.filter((l) => !phoneOk(l.no)).map((l) => l.id) : [];

/**
 * 단계형: [다음 단계]에서 현재 단계를 검증 → 오류면 넘어가지 않고 단계 표시를 오류로, 첫 오류 필드로 포커스.
 * 완료한 앞 단계는 눌러 다시 보고(입력값 유지), 미진행 단계는 누를 수 없다. 첫 단계는 [이전] 없음, 마지막 단계는 [완료].
 */
function SplitSteps() {
  const uid = useId();
  const [v, setV] = useState<StepVals>(STEP_INIT);
  const [cur, setCur] = useState(1);
  const [done, setDone] = useState<boolean[]>([true, false, false, false]);
  const [shown, setShown] = useState<boolean[]>([false, false, false, false]);
  const [finished, setFinished] = useState(false);
  const errs = (i: number) => (shown[i] ? stepErrors(i, v) : []);
  const status = (i: number): StepSt => (shown[i] && stepErrors(i, v).length ? 'error' : i === cur && !finished ? 'current' : done[i] ? 'completed' : 'upcoming');
  const sub = (i: number) => {
    const s = status(i);
    return s === 'error' ? `확인 필요 ${stepErrors(i, v).length}건` : s === 'completed' ? '완료' : s === 'current' ? '진행 중' : '대기';
  };
  const next = () => {
    const e = stepErrors(cur, v);
    if (e.length) {
      setShown(shown.map((x, i) => (i === cur ? true : x)));
      window.setTimeout(() => document.getElementById(`${uid}-${e[0]}`)?.focus(), 0);
      return;
    }
    setDone(done.map((x, i) => (i === cur ? true : x)));
    if (cur === STEP_NAMES.length - 1) setFinished(true);
    else setCur(cur + 1);
  };
  const bad = (key: string) => errs(cur).includes(key);
  const content: ReactNode[] = [
    <div key="0" style={{ ...body, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: tok('space-16') }}>
      <TextField id={`${uid}-name`} size="medium" label="고객명" showLabel importance="required" value={v.name} onChange={(x) => setV({ ...v, name: x })} invalid={bad('name')} showHelperText={bad('name')} helperText="고객명을 입력해 주세요." width="100%" />
      <TextField id={`${uid}-phone`} size="medium" label="연락처" showLabel importance="required" value={v.phone} onChange={(x) => setV({ ...v, phone: x })} invalid={bad('phone')} showHelperText={bad('phone')} helperText="연락처를 010-0000-0000 형식으로 입력해 주세요." width="100%" />
    </div>,
    <LiveGrid
      key="1"
      cols={[
        { key: 'n', label: '회선', w: w(2) },
        { key: 'plan', label: '요금제', w: w(4) },
        { key: 'no', label: '회선번호 (필수)' },
      ]}
      rows={v.lines.map((l, i) => ({ id: l.id, n: `회선 ${i + 1}`, plan: l.plan, no: l.no }))}
      render={(r, c) =>
        c.key === 'no' ? (
          <TextField
            id={`${uid}-${r.id}`}
            size="small"
            placeholder="010-0000-0000"
            value={r.no}
            onChange={(x) => setV({ ...v, lines: v.lines.map((l) => (l.id === r.id ? { ...l, no: x } : l)) })}
            invalid={bad(r.id)}
            showHelperText={bad(r.id)}
            helperText="회선번호를 010-0000-0000 형식으로 입력해 주세요."
            width="100%"
          />
        ) : null
      }
    />,
    <Stack key="2" gap={12} style={body}>
      {ADDONS.map(([a, f]) => (
        <Checkbox key={a} size="medium" label={`${a} (${won(f)})`} selection={v.addon.includes(a) ? 'checked' : 'unchecked'} onSelectionChange={(s) => setV({ ...v, addon: s === 'checked' ? [...v.addon, a] : v.addon.filter((x) => x !== a) })} />
      ))}
      <Text size={12} tone="faint">
        고르지 않아도 다음 단계로 넘어갈 수 있습니다.
      </Text>
    </Stack>,
    <Stack key="3" gap={10} style={body}>
      {finished ? <Callout tone="success" layout="horizontal" title="등록 완료" description="모든 단계를 마쳤습니다. 입력 내용은 조회만 할 수 있습니다." showClose={false} /> : null}
      <Pair k="고객명" v={v.name} />
      <Pair k="연락처" v={v.phone} />
      {v.lines.map((l, i) => (
        <Pair key={l.id} k={`회선 ${i + 1}`} v={`${l.plan} · ${l.no}`} />
      ))}
      <Pair k="부가서비스" v={v.addon.join(', ')} />
    </Stack>,
  ];
  const last = cur === STEP_NAMES.length - 1;
  return (
    <Split
      span={3}
      nav={STEP_NAMES.map((name, i) => (
        <StepNav key={name} n={i + 1} name={name} sub={sub(i)} status={status(i)} last={i === STEP_NAMES.length - 1} onClick={finished ? undefined : () => setCur(i)} />
      ))}
    >
      {/* 컨텐트 안 액션 (action_basic 오른쪽: 단계 이동 버튼만) */}
      <Bar top={false} bottom style={actionBar}>
        {errs(cur).length ? (
          <Text size={14} weight={500} tone="danger">
            확인이 필요한 항목이 {errs(cur).length}건 있습니다
          </Text>
        ) : null}
        <Row gap={12} style={{ marginLeft: 'auto' }}>
          {cur > 0 && !finished ? <Button appearance="secondary" size="medium" label="이전" onClick={() => setCur(cur - 1)} /> : null}
          {finished ? null : last ? <Button appearance="primary" size="medium" label="완료" showLeadingIcon leadingIcon="line/check" onClick={next} /> : <Button appearance="primary" size="medium" label="다음 단계" showTrailingIcon trailingIcon="line/arrow-right" onClick={next} />}
        </Row>
      </Bar>
      {content[cur]}
    </Split>
  );
}

function FormSplitDemo() {
  const [mode, setMode] = useState('v');
  return (
    <Stack gap={16}>
      <Mode
        items={[
          ['v', '세로 탭'],
          ['m', '다단 탭'],
          ['s', '단계형'],
        ]}
        value={mode}
        onChange={setMode}
      />
      {mode === 'v' ? <SplitTabs key="v" /> : mode === 'm' ? <SplitTabs key="m" multi /> : <SplitSteps />}
    </Stack>
  );
}

// =====================================================================
// page_callout · 사용 안내 콜아웃
// =====================================================================

const TONES: [NonNullable<CalloutProps['tone']>, string][] = [
  ['info', '안내'],
  ['attention', '주의'],
  ['success', '정상'],
  ['warning', '경고'],
  ['danger', '오류'],
  ['neutral', '메모'],
  ['highlight', 'AI'],
];
const LONG = '평면 데이터(팀 목록)를 본부∙지사 기준으로 묶어 계층으로 보여주는 그룹핑 그리드입니다. 그룹 행에는 하위 집계(구성원수∙예산 합계, 팀 수)가 펼치면 실제 팀 행이 나옵니다. 최상위(본부) 단위로 스크롤 로드됩니다.';

function CalloutDemo() {
  const [tone, setTone] = useState('안내');
  const [layout, setLayout] = useState<'horizontal' | 'vertical'>('horizontal');
  const [nextFail, setNextFail] = useState('실패');
  const [err, setErr] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [res, setRes] = useState<'none' | 'ok' | 'fail'>('none');
  const t = TONES.find(([, l]) => l === tone)?.[0] ?? 'info';
  const query = () => {
    if (nextFail === '실패') {
      setRes('fail');
      // 닫은 한시적 콜아웃은 같은 화면에 머무는 동안 다시 띄우지 않는다
      if (!dismissed) setErr(true);
    } else {
      setRes('ok');
      setErr(false); // 원인 해소 → 한시적 콜아웃 사라짐
    }
  };
  return (
    <Stack gap={16}>
      {/* 예시 설정 (패턴 밖): 상시 콜아웃의 성격 · 배치, 다음 조회 결과 */}
      <Row gap={16} wrap style={{ rowGap: tok('space-12') }}>
        <Row gap={8}>
          <Text size={12} tone="muted">
            상시 콜아웃 성격
          </Text>
          <Select size="small" options={TONES.map(([, l]) => l)} value={tone} onChange={setTone} width={w(3)} minWidth={0} />
        </Row>
        <Row gap={8}>
          <Text size={12} tone="muted">
            배치
          </Text>
          <Tabs
            type="contained"
            size="medium"
            items={[
              { value: 'horizontal', label: '가로형' },
              { value: 'vertical', label: '세로형' },
            ]}
            value={layout}
            onValueChange={(x) => setLayout(x as 'horizontal' | 'vertical')}
          />
        </Row>
        <Row gap={8}>
          <Text size={12} tone="muted">
            다음 조회 결과
          </Text>
          <Tabs
            type="contained"
            size="medium"
            items={[
              { value: '실패', label: '실패' },
              { value: '정상', label: '정상' },
            ]}
            value={nextFail}
            onValueChange={setNextFail}
          />
        </Row>
      </Row>
      {/* 화면: 페이지 타이틀 → 사용 안내(상시) · 한시적 오류 → 조회조건 → 결과 */}
      <Card pad={24} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-16') }}>
        <h1 style={{ margin: 0, font: tok('font-heading-24-700'), letterSpacing: tok('font-heading-24-700-letter-spacing'), color: tok('color-fg-neutral-strong-default') }}>조직 예산 조회</h1>
        <div data-demo="callout-fixed">
          <Callout tone={t} layout={layout} title={tone === '안내' ? '트리형(로우 그룹핑)' : tone} description={LONG} showClose={false} />
        </div>
        {err ? (
          <div data-demo="callout-temp">
            <Callout
              tone="danger"
              layout="horizontal"
              title="조회 오류"
              description="조회에 실패했습니다. 잠시 후 다시 조회해 주세요."
              onClose={() => {
                setErr(false);
                setDismissed(true);
              }}
            />
          </div>
        ) : null}
        <Card tone="faint" pad={16}>
          <Row gap={12} wrap>
            <Select size="medium" label="본부" options={['전체 본부', '영업본부', '기술본부']} defaultValue="전체 본부" width={w(5)} minWidth={0} />
            <Button appearance="primary" size="medium" label="조회" onClick={query} />
            {dismissed ? (
              <Text size={12} tone="faint">
                닫은 오류 콜아웃은 이 화면에 머무는 동안 다시 뜨지 않습니다
              </Text>
            ) : null}
          </Row>
        </Card>
        <Card pad={0} style={{ overflow: 'hidden' }}>
          {res === 'ok' ? (
            <LiveGrid
              cols={[
                { key: 'org', label: '본부' },
                { key: 'teams', label: '팀 수', align: 'right' },
                { key: 'budget', label: '예산 합계', align: 'right' },
              ]}
              rows={[
                { id: 'a', org: '영업본부', teams: '12', budget: '1,240,000,000' },
                { id: 'b', org: '기술본부', teams: '9', budget: '980,000,000' },
              ]}
            />
          ) : (
            <Hint>{res === 'fail' ? '조회 결과를 불러오지 못했습니다.' : '조회조건을 고른 뒤 조회해 주세요.'}</Hint>
          )}
        </Card>
      </Card>
    </Stack>
  );
}

// =====================================================================

// ---------- page_title: 페이지 타이틀 (제목 문구를 바꿔 보며 스펙 규칙에 맞는지 바로 확인) ----------
// 스펙: 상태 하나 · 변형 없음 · 제목 텍스트(h1) 하나뿐. 바꿀 수 있는 것은 제목 문구라서, 문구를 넣어 보고 디스크립션 1-1의 규칙에 걸리는지 보여 준다.
// 규칙 문장은 디스크립션(catalog/sb-descriptions/area.json page_title 1-1) 원문을 그대로 옮겼다. 판정은 예시용으로 겉모양(글자)만 본다.
const PT_EXAMPLES = ['고객 상세', '요금제 변경', '고객정보 관리', '고객 정보를 조회합니다.', '고객 상세 (해지 고객 포함)', '고객의 가입 이력과 요금 납부 현황, 부가서비스 사용 내역을 한 화면에서 함께 조회하는 통합 상세 화면'];

function PageTitleDemo() {
  const [title, setTitle] = useState('고객 상세');
  const h1 = useRef<HTMLHeadingElement>(null);
  const [lines, setLines] = useState(1);
  // 제목이 몇 줄로 그려졌는지: 글자 줄 상자의 서로 다른 윗선 수 (폭이 바뀌어도 다시 잰다)
  useEffect(() => {
    const el = h1.current;
    if (!el) return;
    const count = () => {
      const r = document.createRange();
      r.selectNodeContents(el);
      const tops = new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top)));
      setLines(Math.max(1, tops.size));
    };
    count();
    const ro = new ResizeObserver(count);
    ro.observe(el);
    return () => ro.disconnect();
  }, [title]);
  const t = title.trim();
  // rule = 디스크립션 1-1 문장 원문(여러 문장이면 줄마다 하나)
  const sentence = /[.?!。]/.test(t) || /(니다|세요|해요|어요|아요)$/.test(t);
  const extra = /[()[\]]/.test(t);
  const rules: { ok: boolean; rule: string[]; why: string }[] = [
    { ok: t.length > 0, rule: ['화면의 최상위 제목(h1)으로 화면당 한 번만 노출한다.'], why: '제목이 비어 있습니다.' },
    { ok: lines <= 1, rule: ['제목 → 왼쪽 정렬, 1행으로 노출하며 가운데 정렬, 오른쪽 정렬은 적용하지 않는다.', '줄바꿈이 필요한 긴 설명 → 이 영역에 넣지 않는다.'], why: `제목이 ${lines}줄로 넘어갑니다.` },
    { ok: !sentence && !extra, rule: ['제목 문구 → 화면 이름을 나타내는 짧은 명사형으로 적용하고, 문장형 설명, 마침표, 부가 설명은 넣지 않는다.'], why: [sentence ? '문장형이거나 마침표가 있습니다.' : '', extra ? '괄호로 덧붙인 부가 설명이 있습니다.' : ''].filter(Boolean).join(' ') },
    { ok: !/관리$/.test(t), rule: ["모호하거나 왜곡된 명칭('~관리', 중간 과정 업무를 전체 명칭으로 쓰는 경우) → 적용하지 않는다."], why: "'~관리'로 끝나는 모호한 명칭입니다." },
  ];
  const bad = rules.filter((r) => !r.ok).length;
  return (
    <Stack gap={16}>
      {/* 예시 설정 (블록 밖): 제목 문구 입력 · 예시 문구 */}
      <Stack gap={8}>
        <Row gap={8}>
          <Text size={12} tone="muted" style={{ flexShrink: 0 }}>
            제목 문구
          </Text>
          <TextField size="small" aria-label="제목 문구" placeholder="화면 이름을 입력하세요" value={title} onChange={setTitle} width={w(10)} />
        </Row>
        <Row gap={6} wrap style={{ rowGap: tok('space-6') }}>
          <Text size={12} tone="muted" style={{ flexShrink: 0 }}>
            예시
          </Text>
          {PT_EXAMPLES.map((x) => (
            <Button key={x} type="square" appearance="secondary" size="small" label={x.length > 18 ? `${x.slice(0, 16)}…` : x} aria-label={x} aria-pressed={title === x} onClick={() => setTitle(x)} />
          ))}
        </Row>
      </Stack>
      {/* 화면: 콘텍스트 바(브레드크럼 마지막 = 제목) → 페이지 타이틀 → 페이지 컨텐트 */}
      <Card pad={24} style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ paddingBottom: tok('space-20') }}>
          <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 0 }}>
            <Breadcrumb items={[{ label: 'Home', href: '#' }, { label: '고객', href: '#' }, { label: t || '(제목 없음)' }]} />
          </Bar>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: tok('space-8'), padding: `${tok('space-6')} 0 ${tok('space-16')}` }}>
          <h1 ref={h1} style={{ margin: 0, minWidth: 0, overflowWrap: 'anywhere', font: tok('font-heading-24-700'), letterSpacing: tok('font-heading-24-700-letter-spacing'), color: tok('color-fg-neutral-strong-default') }}>
            {t}
          </h1>
        </div>
        <Slot h="large">페이지 컨텐트</Slot>
      </Card>
      {/* 규칙 확인: 디스크립션 1-1 원문 · 지금 문구가 맞는지 */}
      <Stack gap={8}>
        <Text size={14} weight={600} tone={bad ? 'danger' : 'strong'}>
          {bad ? `규칙에 맞지 않는 곳 ${bad}개` : '규칙에 모두 맞습니다'}
        </Text>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: tok('space-6') }}>
          {rules.map((r) => (
            <li key={r.rule[0]} style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-8') }}>
              <span style={{ display: 'inline-flex', flexShrink: 0, paddingTop: tok('space-2'), color: tok(r.ok ? 'color-fg-success-strongest' : 'color-fg-danger-strong') }}>
                <Icon name={r.ok ? 'line/check' : 'line/close'} size={tok('size-16')} />
              </span>
              <Text size={14} tone={r.ok ? 'muted' : 'strong'}>
                {r.rule.map((x) => (
                  <span key={x} style={{ display: 'block' }}>
                    {x}
                  </span>
                ))}
                {r.ok ? <span className="sr"> 맞음</span> : <Text size={14} tone="danger" style={{ display: 'block' }}>{r.why}</Text>}
              </Text>
            </li>
          ))}
        </ul>
        <Text size={12} tone="muted">
          제목 → 콘텍스트 바 브레드크럼의 마지막 항목과 동일한 명칭을 적용한다. (AI 판단) — 위 브레드크럼 마지막 항목이 제목을 따라 바뀝니다.
        </Text>
      </Stack>
    </Stack>
  );
}

export const area: Record<string, FC> = {
  detail_info: () => (
    <Try hint="요약 줄 오른쪽 끝 [열기]를 눌러 상세 영역을 펼치고 [접기]로 접어 보세요. 위에서 다른 고객을 조회하면 값이 갱신되고, 긴 값에 마우스를 올리면 전체 값이 보입니다.">
      <DetailInfoDemo />
    </Try>
  ),
  layout_content_basic: () => (
    <Try hint="탭을 바꾸고, 검색어 · 기간으로 상세조회하거나 조건 칩을 지워 보세요. 행을 골라 선택 건수를 바꾸고, 열 머리 정렬 · 페이지 · 보기 개수도 눌러 보세요.">
      <ContentBasicDemo />
    </Try>
  ),
  layout_content_columns: () => (
    <Try hint="종속: 앞 단에서 상품을 고르면 뒤 단이 채워집니다. 값을 고친 뒤 세트 액션 [저장]을 눌러 보세요. 동위: 고객번호로 조회한 뒤 왼쪽 단 값을 고치면 오른쪽 단에 바로 비칩니다.">
      <ColumnsDemo />
    </Try>
  ),
  layout_form_big: () => (
    <Try hint="기본 조합: 값을 비우거나 요금제를 바꿔 [송신]해 보세요(5G 시니어 = 처리 불가, LTE 베이직 = 송신 실패). 빅 폼 조합: 오른쪽 미충족 항목을 눌러 채우면 [제출]이 켜집니다.">
      <FormBigDemo />
    </Try>
  ),
  layout_form_split: () => (
    <Try hint="세로 탭 · 다단 탭: 항목을 바꿔 보고, 판매 스위치를 바꾼 채 다른 항목을 눌러 보세요. 표의 행을 누르면 오른쪽 상세 패널이 그 행으로 바뀝니다. 단계형: 회선번호를 비운 채 [다음 단계]를 눌러 오류 표시를 확인해 보세요.">
      <FormSplitDemo />
    </Try>
  ),
  layout_form_stack: () => (
    <Try hint="기본 조합: [송신]하면 아래 결과 위치로 스크롤됩니다. 그룹 조합: 스크롤해도 그룹 바로가기(위)와 제출 바(아래)가 고정되고, ‘미충족 n건’을 누르면 제출 전 확인으로 이동합니다.">
      <FormStackDemo />
    </Try>
  ),
  page_title: () => (
    <Try hint="제목 문구를 입력하거나 예시를 눌러 보세요. 브레드크럼 마지막 항목이 함께 바뀌고, 아래에서 디스크립션 규칙(한 줄 · 마침표 · 부가 설명 · '~관리' 같은 모호한 명칭)에 맞는지 바로 확인됩니다.">
      <PageTitleDemo />
    </Try>
  ),
  page_callout: () => (
    <Try hint="[조회]를 눌러 오류 콜아웃을 띄운 뒤 [닫기]로 닫거나, 다음 조회 결과를 ‘정상’으로 바꿔 다시 조회해 사라지게 해 보세요. 상시 콜아웃의 성격 · 배치도 바꿀 수 있습니다.">
      <CalloutDemo />
    </Try>
  ),
};
