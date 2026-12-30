// 등록 UI 패턴 동작 예시 · contextbar_basic · contextbar_sub (콘텍스트 바) — 직접 해보기. 틀과 규칙은 ./kit.tsx (12-30 사용자 '직접 해보기 없는 것 대부분 만들어 줘')
// 콘텍스트 바는 상태가 하나뿐인 블록이라, 바뀌는 것은 '어느 화면에 있느냐'다. 예시 틀 안에 LNB 메뉴(예시) · 화면을 두고 화면 이동을 흉내 낸다:
//  - basic: 메뉴로 직접 진입한 화면 → 브레드크럼이 Home부터 실제 메뉴 뎁스만큼, 상위 항목을 누르면 그 화면으로 이동, 같은 화면 안 탭 전환은 바 그대로.
//  - sub: 목록 · 다른 화면의 버튼으로 진입한 하위 화면 → [뒤로] · 브레드크럼이 진입 경로를 따른다. 변경 사항이 있으면 [뒤로]가 미저장 확인 다이얼로그를 거친다.
// 모양 · 데이터는 상태 그림(previews/area.tsx contextbar_basic · contextbar_sub)과 같게, 이동 · 문구는 스펙과 디스크립션(catalog/sb-descriptions/area.json)을 따른다.
// 단 sub 브레드크럼은 디스크립션 1-2 최소 구성('Home' / 이전 페이지 / 현재 화면)대로 'Home'부터 둔다 — 'Home' 없는 상태 그림과 다른 점은 예시 아래 한 줄로 알린다.
// 디스크립션의 이동 대상이 (TBD)인 화면(Home · 상위 메뉴 화면)은 (TBD) 자리로만 그린다. 서버 호출 없음.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode, RefObject } from 'react';
import { Breadcrumb, Button, Checkbox, Dialog, Divider, Tabs, TextField, tok } from '../../../ds';
import { textStyle } from '../../../ds/shared';
import { Select } from '../pick';
import { Bar, Card, DataGrid, DataItem, Row, Slot, Stack, Text } from '../kit';
import { line, w } from '../previews/parts';
import { Try } from './kit';

// ---------- 공통: 메뉴 트리 · 예시 화면 틀 · 콘텍스트 바 · 페이지 타이틀 ----------

/** 메뉴 하나 (kids가 있으면 상위 메뉴, 없으면 화면으로 들어가는 메뉴) */
type MenuNode = { label: string; kids?: MenuNode[] };

/** 라벨 경로로 메뉴 찾기 */
function nodeAt(tree: MenuNode[], path: string[]): MenuNode | undefined {
  let list = tree;
  let n: MenuNode | undefined;
  for (const p of path) {
    n = list.find((x) => x.label === p);
    if (!n) return undefined;
    list = n.kids ?? [];
  }
  return n;
}
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
const last = (a: string[]) => a[a.length - 1];
/** 브레드크럼 항목: 마지막(현재 화면)만 링크가 아니다 */
const crumbs = (labels: string[]) => labels.map((label, i) => (i < labels.length - 1 ? { label, href: '#' } : { label }));

const ul: CSSProperties = { listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: tok('space-8') };

/** 예시 화면 왼쪽 LNB 메뉴 (블록 밖, 진입 경로를 고르는 용도). 화면 메뉴는 글자 버튼, 상위 메뉴는 이름만 */
function MenuNav({ tree, cur, onPick }: { tree: MenuNode[]; cur: string[]; onPick: (path: string[]) => void }) {
  const items = (list: MenuNode[], base: string[], depth: number): ReactNode =>
    list.map((n) => {
      const path = [...base, n.label];
      const on = same(path, cur);
      const indent: CSSProperties = { paddingLeft: `calc(${tok('space-12')} * ${depth})` };
      return n.kids ? (
        <li key={n.label} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
          <span style={indent}>
            <Text size={depth ? 12 : 14} weight={600} tone={on ? 'brand' : depth ? 'muted' : 'strong'}>
              {n.label}
            </Text>
          </span>
          <ul style={ul}>{items(n.kids, path, depth + 1)}</ul>
        </li>
      ) : (
        <li key={n.label} style={indent}>
          <Button type="text" appearance={on ? 'accent' : 'base'} size="medium" label={n.label} aria-current={on ? 'page' : undefined} onClick={() => onPick(path)} />
        </li>
      );
    });
  return (
    <nav aria-label="LNB 메뉴 (예시)" style={{ width: w(4), flexShrink: 0, boxSizing: 'border-box', padding: `${tok('space-16')} ${tok('space-16')}`, borderRight: line, background: tok('color-bg-neutral-faint'), display: 'flex', flexDirection: 'column', gap: tok('space-16') }}>
      <Text size={12} tone="muted">
        LNB 메뉴 (예시)
      </Text>
      <ul style={{ ...ul, gap: tok('space-16') }}>{items(tree, [], 0)}</ul>
    </nav>
  );
}

/** 예시 화면: 왼쪽 LNB + 오른쪽 화면 본문(일반형 화면, 본문 여백 24). 다이얼로그 층(layer)은 이 틀 안만 덮는다 */
function Screen({ nav, top, children, layer }: { nav: ReactNode; top: RefObject<HTMLDivElement>; children: ReactNode; layer?: ReactNode }) {
  return (
    // 패널이 아주 좁아지면(디스크립션 창을 붙인 작은 창) 틀이 패널 밖으로 넘치지 않고 이 상자 안에서 가로로 스크롤된다
    <div style={{ overflowX: 'auto', minWidth: 0 }}>
      <div style={{ position: 'relative', display: 'flex', minWidth: w(16), minHeight: `calc(${tok('size-82')} * 5)`, border: line, borderRadius: tok('radius-8'), overflow: 'hidden', background: tok('color-bg-base') }}>
        {nav}
        {/* 화면이 바뀌면 여기(또는 안의 h1)로 포커스를 옮긴다 */}
        <div ref={top} tabIndex={-1} aria-label="예시 화면" role="region" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', padding: tok('space-24'), outline: 'none' }}>
          {children}
        </div>
        {layer}
      </div>
    </div>
  );
}

/** 화면을 옮긴 뒤 새 화면의 제목(h1, 없으면 화면 본문)으로 포커스 — 누른 링크 · 버튼이 사라져 포커스를 잃지 않게. 처음 그릴 때는 옮기지 않는다 */
function useFocusOnMove(top: RefObject<HTMLDivElement>) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!n) return;
    (top.current?.querySelector<HTMLElement>('h1') ?? top.current)?.focus({ preventScroll: true });
  }, [n, top]);
  return () => setN((x) => x + 1);
}

/** 설명용 영역 표시 (예시 안내일 뿐 블록의 일부가 아니다) */
const guideLine = `${tok('border-width-1')} dashed ${tok('color-border-brand-strong-default')}`;
const guideFill: CSSProperties = { background: tok('color-bg-brand-faint-default'), outline: guideLine, outlineOffset: `calc(-1 * ${tok('border-width-1')})` };

/**
 * contextbar_basic: 바(아래 구분선, 좌측 여백 없음, 바탕 없음) 안에 왼쪽 브레드크럼 영역(shrink-0) · 오른쪽 편의 기능 빈 슬롯(flex-1, 오른쪽 정렬), 바 아래 20 간격.
 * guide: 설명용 영역 표시
 */
function BasicBar({ labels, onGo, guide }: { labels: string[]; onGo: (i: number) => void; guide?: boolean }) {
  return (
    <div data-uipattern-name="contextbar_basic" data-demo="contextbar" style={{ display: 'flex', flexDirection: 'column' }}>
      <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 0 }}>
        <div data-demo="crumb-area" style={{ flexShrink: 0, display: 'flex', justifyContent: 'flex-start', alignItems: 'center', outline: guide ? guideLine : undefined }}>
          <Breadcrumb items={crumbs(labels)} onNavigate={(_, i, e) => (e.preventDefault(), onGo(i))} />
        </div>
        <div data-slot="convenience" style={{ flex: '1 1 0', alignSelf: 'stretch', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', ...(guide ? guideFill : null) }}>
          {guide ? (
            <Text size={12} tone="brand" style={{ paddingRight: tok('space-8') }}>
              편의 기능 영역 (비워 둠)
            </Text>
          ) : null}
        </div>
      </Bar>
      <div style={{ height: tok('space-20'), display: 'flex', alignItems: 'center', ...(guide ? guideFill : null) }}>
        {guide ? (
          <Text size={12} tone="brand" style={{ paddingLeft: tok('space-8') }}>
            구분선 아래 간격 20
          </Text>
        ) : null}
      </div>
    </div>
  );
}

/**
 * contextbar_sub: 바(아래 구분선, 위 모서리만 둥글게, 좌측 여백 없음 · 우측만 여백) 안에 왼쪽부터 [뒤로 + 세로 구분선] 묶음(shrink-0) → 브레드크럼, 같은 가로 간격. 바 아래 20 간격.
 * 편의 기능 영역은 아무것도 그리지 않는다
 */
function SubBar({ labels, onGo, onBack }: { labels: string[]; onGo: (i: number) => void; onBack: () => void }) {
  return (
    <div data-uipattern-name="contextbar_sub" data-demo="contextbar" style={{ display: 'flex', flexDirection: 'column' }}>
      <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingTop: 0, gap: tok('space-12'), justifyContent: 'flex-start', borderTopLeftRadius: tok('radius-8'), borderTopRightRadius: tok('radius-8') }}>
        <div style={{ flexShrink: 0, display: 'flex', justifyContent: 'flex-start', alignItems: 'center', gap: tok('space-12') }}>
          <Button type="text" appearance="base" size="fixed" label="뒤로" showLeadingIcon leadingIcon="line/chevron-left" onClick={onBack} />
          <Divider direction="vertical" length={tok('size-16')} />
        </div>
        <Breadcrumb items={crumbs(labels)} onNavigate={(_, i, e) => (e.preventDefault(), onGo(i))} />
      </Bar>
      <div style={{ height: tok('space-20') }} />
    </div>
  );
}

/** 페이지 타이틀 (화면당 하나의 h1, 브레드크럼 마지막 항목과 같은 명칭) */
const PageTitle = ({ children }: { children: string }) => (
  <div style={{ padding: `${tok('space-6')} 0 ${tok('space-16')}` }}>
    <h1 tabIndex={-1} style={{ margin: 0, ...textStyle('heading-24-700'), color: tok('color-fg-neutral-strong-default'), outline: 'none' }}>
      {children}
    </h1>
  </div>
);

/** 디스크립션 이동 대상이 (TBD)인 화면 자리 */
const Tbd = ({ children }: { children: ReactNode }) => (
  <Slot h="large" style={{ flex: '1 1 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    {children}
  </Slot>
);

/**
 * 확인 Dialog를 열 때 첫 포커스를 [취소](보조 버튼)에 두기 — dialog 스펙 '초기 포커스는 취소 버튼', 디스크립션 dialog 100 (화면 진입 → 포커스 이동).
 * DS Dialog는 그 버튼의 ref를 내주지 않으므로, Dialog 상자에 거는 ref(box)와 그 안의 [취소]를 가리키는 initialFocus(first)를 함께 돌려준다.
 * first는 Dialog가 열릴 때(포커스 관리 effect) 읽으므로 그때 그려진 [취소]를 찾는다
 */
function useCancelFirst() {
  const box = useRef<HTMLDivElement>(null);
  const [first] = useState<RefObject<HTMLElement>>(() => ({
    get current() {
      return box.current?.querySelector<HTMLElement>('.ds-dialog__secondaryAction') ?? null;
    },
  }));
  return { box, first };
}

/** 예시 아래 줄: 지금 화면 · 방금 일어난 일 */
const Status = ({ now, log }: { now: ReactNode; log: string }) => (
  <Stack gap={4}>
    <Text size={14} weight={500}>
      {now}
    </Text>
    <div aria-live="polite" style={{ minHeight: tok('size-20') }}>
      <Text size={14} tone="muted">
        {log ? `최근 동작 · ${log}` : '\u00a0'}
      </Text>
    </div>
  </Stack>
);

// =====================================================================
// contextbar_basic · 메뉴 진입 화면의 콘텍스트 바
// =====================================================================

// 디스크립션 데이터 전제: 'Home' / '고객' / '고객정보'. 3뎁스 메뉴(고객 이력 › …)는 '최대 뎁스 제한 없음'을 보이려고 둔 예시 메뉴
const B_MENU: MenuNode[] = [
  {
    label: '고객',
    kids: [{ label: '고객정보' }, { label: '고객 이력', kids: [{ label: '상담 이력' }, { label: '변경 이력' }] }],
  },
  { label: '상품', kids: [{ label: '요금제' }, { label: '부가서비스' }] },
];
const B_TABS = ['기본 정보', '가입 정보', '요금 정보'];
const B_INFO: [string, string][][] = [
  [
    ['고객명', '홍길동'],
    ['생년월일', '1985.03.15'],
    ['연락처', '010-1234-5678'],
  ],
  [
    ['가입일', '2021.03.15'],
    ['약정', '24개월'],
    ['회선 상태', '이용중'],
  ],
  [
    ['요금제', '5G 프리미엄'],
    ['결합 할인', '가족결합'],
    ['납부 방법', '자동이체'],
  ],
];
const KEEP = '“탭 전환, 조회 결과 변경 같은 같은 화면 안 상태 변화 → 하위 화면으로 보지 않고 contextbar_basic 블록을 유지한다.”';

function BasicDemo() {
  const [path, setPath] = useState<string[]>(['고객', '고객정보']);
  const [tab, setTab] = useState('0');
  const [guide, setGuide] = useState(false);
  const [log, setLog] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const moved = useFocusOnMove(top);
  const go = (p: string[], msg: string) => {
    setPath(p);
    setTab('0');
    setLog(msg);
    moved();
  };
  const labels = ['Home', ...path];
  const node = nodeAt(B_MENU, path);
  const name = last(path);
  const onGo = (i: number) => (i === 0 ? go([], "'Home' 선택 → 화면 이동 [Home 화면(TBD)]") : go(path.slice(0, i), `'${labels[i]}' 선택 → 화면 이동 [선택한 상위 메뉴 화면(TBD)]`));
  const pick = (p: string[]) => go(p, `LNB '${last(p)}'(으)로 직접 진입 → 브레드크럼 ${['Home', ...p].join(' > ')} · 이전 페이지 이동 버튼 없음`);
  let body: ReactNode;
  if (!path.length) body = <Tbd>Home 화면 (TBD) — 왼쪽 LNB 메뉴에서 화면을 골라 진입해 보세요</Tbd>;
  else if (node?.kids) body = <Tbd>'{name}' 메뉴 화면 (TBD)</Tbd>;
  else if (name === '고객정보')
    body = (
      <Stack gap={16}>
        <Tabs
          type="underline"
          size="medium"
          items={B_TABS.map((label, i) => ({ value: String(i), label }))}
          value={tab}
          onValueChange={(v) => {
            setTab(v);
            setLog(`'${B_TABS[+v]}' 탭으로 전환 · 콘텍스트 바 그대로 — ${KEEP}`);
          }}
        />
        <Card pad={16}>
          <Row gap={32} wrap style={{ rowGap: tok('space-12') }}>
            {B_INFO[+tab].map(([k, v]) => (
              <DataItem key={k} k={k} v={v} />
            ))}
          </Row>
        </Card>
      </Stack>
    );
  else body = <Tbd>페이지 컨텐트</Tbd>;
  return (
    <Stack gap={12}>
      {/* 예시 설정 (블록 밖) */}
      <Row gap={8}>
        <Checkbox size="medium" label="영역 표시 (설명용 · 실제 화면에는 그리지 않음)" selection={guide ? 'checked' : 'unchecked'} onSelectionChange={(s) => setGuide(s === 'checked')} />
      </Row>
      <Screen top={top} nav={<MenuNav tree={B_MENU} cur={path} onPick={pick} />}>
        {path.length ? (
          <>
            <BasicBar labels={labels} onGo={onGo} guide={guide} />
            <PageTitle>{name}</PageTitle>
          </>
        ) : null}
        {body}
      </Screen>
      <Status now={path.length ? `지금 화면: ${name} · 메뉴로 직접 진입한 화면 → contextbar_basic · 브레드크럼 ${labels.length}개 항목 (최소 Home → 현재 화면)` : '지금 화면: Home (TBD)'} log={log} />
    </Stack>
  );
}

// =====================================================================
// contextbar_sub · 하위 화면의 콘텍스트 바
// =====================================================================

// 디스크립션 데이터 전제: '고객' / '고객정보' / '고객정보 조회' / '고객 상세' (앞에 'Home' — 최소 구성 'Home' / 이전 페이지 / 현재 화면)
const S_MENU: MenuNode[] = [
  { label: '고객', kids: [{ label: '고객정보', kids: [{ label: '고객정보 조회' }] }] },
  { label: '상담', kids: [{ label: '상담 이력' }] },
];
const LIST_PATH = ['고객', '고객정보', '고객정보 조회'];
const CONSULT_PATH = ['상담', '상담 이력'];
const SUB_NAME = '고객 상세';

type Cust = { id: string; name: string; phone: string; plan: string; st: string };
const CUSTS: Cust[] = [
  { id: 'c1', name: '홍길동', phone: '010-1234-5678', plan: '5G 프리미엄', st: '이용중' },
  { id: 'c2', name: '김민수', phone: '010-2345-6789', plan: '5G 스탠다드', st: '이용중' },
  { id: 'c3', name: '이서연', phone: '010-9876-5432', plan: 'LTE 베이직', st: '해지' },
  { id: 'c4', name: '박지훈', phone: '010-5555-0101', plan: 'LTE 플러스', st: '이용중' },
  { id: 'c5', name: '최유진', phone: '010-3141-5926', plan: '5G 슬림', st: '해지' },
  { id: 'c6', name: '정하늘', phone: '010-2718-2818', plan: '5G 프리미엄', st: '이용중' },
  { id: 'c7', name: '한지우', phone: '010-1618-0339', plan: '5G 스탠다드', st: '이용중' },
  { id: 'c8', name: '강도윤', phone: '010-1414-2135', plan: 'LTE 베이직', st: '해지' },
];
const custOf = (id: string) => CUSTS.find((c) => c.id === id) ?? CUSTS[0];
const CONSULTS: [at: string, cust: string, kind: string][] = [
  ['2026.12.29', 'c2', '요금제 상담'],
  ['2026.12.28', 'c3', '해지 문의'],
  ['2026.12.27', 'c1', '부가서비스 문의'],
];

/** 고객정보 조회 화면 상태 (진입 전 화면으로 돌아올 때 조회조건 · 스크롤 위치를 유지) */
type ListSt = { q: string; st: string; applied: { q: string; st: string }; scroll: number };
const LIST0: ListSt = { q: '', st: '전체', applied: { q: '', st: '전체' }, scroll: 0 };

/** 화면: 메뉴 화면(path, [] = Home) 또는 하위 화면 '고객 상세'(진입 전 화면 from) */
type Scr = { k: 'menu'; path: string[] } | { k: 'detail'; from: string[]; cust: string };

/** 고객정보 조회: 조회조건 → 결과 목록(고객명을 누르면 고객 상세). 결과는 상자 안에서 스크롤, 돌아오면 그 위치로 */
function ListScreen({ st, set, onOpen }: { st: ListSt; set: (f: (s: ListSt) => ListSt) => void; onOpen: (id: string, scroll: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (box.current) box.current.scrollTop = st.scroll;
    // 돌아온 순간 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { q, st: s } = st.applied;
  const rows = CUSTS.filter((c) => (!q.trim() || c.name.includes(q.trim())) && (s === '전체' || c.st === s));
  return (
    <Stack gap={16}>
      <Card tone="faint" pad={16}>
        <Row gap={12} wrap>
          <TextField size="medium" aria-label="고객명" placeholder="고객명" value={st.q} onChange={(v) => set((x) => ({ ...x, q: v }))} width={w(4)} />
          <Select size="medium" aria-label="회선 상태" options={['전체', '이용중', '해지']} value={st.st} onChange={(v) => set((x) => ({ ...x, st: v }))} width={w(3)} minWidth={0} />
          <Button appearance="primary" size="medium" label="조회" onClick={() => set((x) => ({ ...x, applied: { q: x.q, st: x.st }, scroll: 0 }))} />
        </Row>
      </Card>
      <Stack gap={8}>
        <Text size={14} weight={500}>{`조회 결과 ${rows.length}건`}</Text>
        <div ref={box} data-demo="list-scroll" style={{ maxHeight: `calc(${tok('size-40')} * 5)`, overflowY: 'auto', border: line, borderRadius: tok('radius-8') }}>
          {rows.length ? (
            <DataGrid
              cols={[{ label: '고객명' }, { label: '회선번호', w: 'minmax(0, 1.4fr)' }, { label: '회선 상태' }]}
              rows={rows.map((c) => [<Button key="n" type="text" appearance="accent" size="medium" label={c.name} onClick={() => onOpen(c.id, box.current?.scrollTop ?? 0)} />, c.phone, c.st])}
            />
          ) : (
            <div style={{ padding: tok('space-24'), textAlign: 'center' }}>
              <Text size={14} tone="faint">
                조회 결과가 없습니다
              </Text>
            </div>
          )}
        </div>
      </Stack>
    </Stack>
  );
}

/** 상담 이력: 행마다 [고객 상세] 버튼 (다른 화면의 버튼으로 하위 화면 진입) */
const ConsultScreen = ({ onOpen }: { onOpen: (id: string) => void }) => (
  <div style={{ border: line, borderRadius: tok('radius-8'), overflow: 'hidden' }}>
    <DataGrid
      cols={[{ label: '상담일' }, { label: '고객명' }, { label: '상담 유형', w: 'minmax(0, 1.4fr)' }, { label: '', w: w(2.5) }]}
      rows={CONSULTS.map(([at, id, kind]) => [at, custOf(id).name, kind, <Button key="b" type="square" appearance="secondary" size="small" label="고객 상세" aria-label={`${custOf(id).name} 고객 상세`} onClick={() => onOpen(id)} />])}
    />
  </div>
);

function SubDemo() {
  const [scr, setScr] = useState<Scr>({ k: 'detail', from: LIST_PATH, cust: 'c1' });
  const [list, setList] = useState<ListSt>(LIST0);
  const [memos, setMemos] = useState<Record<string, string>>({});
  const [draft, setDraft] = useState('');
  const [ask, setAsk] = useState(false);
  const [log, setLog] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const moved = useFocusOnMove(top);
  const askFocus = useCancelFirst();
  const saved =scr.k === 'detail' ? memos[scr.cust] ?? '' : '';
  const dirty = scr.k === 'detail' && draft !== saved;

  const toMenu = (path: string[], msg: string, fresh = false) => {
    if (fresh && same(path, LIST_PATH)) setList(LIST0); // 메뉴로 새로 진입하면 조회조건을 처음 값으로
    setScr({ k: 'menu', path });
    setAsk(false);
    setLog(msg);
    moved();
  };
  const open = (from: string[], id: string, msg: string) => {
    setScr({ k: 'detail', from, cust: id });
    setDraft(memos[id] ?? '');
    setLog(msg);
    moved();
  };
  /** 진입 전 화면으로 (고객정보 조회면 조회조건 · 스크롤 위치 유지) */
  const keepNote = (from: string[]) => (same(from, LIST_PATH) ? ' · 조회조건 · 스크롤 위치 유지' : '');

  const back = () => {
    if (scr.k !== 'detail') return;
    if (dirty) {
      setAsk(true);
      setLog('[뒤로] 선택 · 편집 중 변경 사항 있음 → 미저장 확인 다이얼로그 노출');
      return;
    }
    toMenu(scr.from, `[뒤로] 선택 → 화면 이동 [진입 전 화면] '${last(scr.from)}'${keepNote(scr.from)}`);
  };
  const cancelAsk = (how: string) => {
    setAsk(false);
    setLog(`다이얼로그 ${how} · 화면 그대로 (변경 내용 유지)`);
  };

  // 브레드크럼 상위 항목: Home · 상위 메뉴 화면(TBD) · 진입 전 화면
  const goCrumb = (labels: string[], i: number, from?: string[]) => {
    if (i === 0) return toMenu([], "'Home' 선택 → 화면 이동 [Home 화면(TBD)]");
    const path = labels.slice(1, i + 1);
    if (from && same(path, from)) return toMenu(path, `'${labels[i]}' 선택 → 화면 이동 [진입 전 화면]${keepNote(from)}${dirty ? ' · 저장하지 않은 변경 내용은 사라짐 (디스크립션에서 미저장 확인은 [뒤로]에만 있음)' : ''}`);
    const kids = nodeAt(S_MENU, path)?.kids;
    toMenu(path, kids ? `'${labels[i]}' 선택 → 화면 이동 ['${labels[i]}' 메뉴 화면(TBD)]` : `'${labels[i]}' 선택 → 화면 이동`);
  };

  let bar: ReactNode = null;
  let title = '';
  let body: ReactNode;
  if (scr.k === 'detail') {
    const c = custOf(scr.cust);
    const labels = ['Home', ...scr.from, SUB_NAME];
    bar = <SubBar labels={labels} onGo={(i) => goCrumb(labels, i, (scr as { from: string[] }).from)} onBack={back} />;
    title = SUB_NAME;
    body = (
      <Card pad={0} style={{ display: 'flex', flexDirection: 'column' }}>
        <Stack gap={16} style={{ padding: tok('space-16') }}>
          <Row gap={32} wrap style={{ rowGap: tok('space-12') }}>
            <DataItem k="고객명" v={c.name} />
            <DataItem k="회선번호" v={c.phone} />
            <DataItem k="요금제" v={c.plan} />
            <DataItem k="회선 상태" v={c.st} />
          </Row>
          <TextField size="medium" label="상담 메모" showLabel placeholder="메모를 입력하세요" value={draft} onChange={setDraft} showModifiedMark={dirty} width="100%" />
        </Stack>
        {/* 액션 영역: [저장]만 둔다 ('목록' 같은 [뒤로]와 같은 기능의 버튼은 두지 않는다) */}
        <Bar top bottom={false} pad={12} style={{ justifyContent: 'flex-end' }}>
          <Button
            appearance="primary"
            size="medium"
            label="저장"
            // 사용 불가로 바꾸지 않는다: 누른 뒤 단추가 꺼지면 포커스를 잃는다
            onClick={() => {
              setMemos((m) => ({ ...m, [c.id]: draft }));
              setLog('저장했습니다 · 이제 [뒤로]를 누르면 바로 진입 전 화면으로 이동');
            }}
          />
        </Bar>
      </Card>
    );
  } else {
    const path = scr.path;
    const labels = ['Home', ...path];
    if (path.length) {
      bar = <BasicBar labels={labels} onGo={(i) => goCrumb(labels, i)} />;
      title = last(path);
    }
    if (!path.length) body = <Tbd>Home 화면 (TBD) — 왼쪽 LNB 메뉴에서 화면을 골라 진입해 보세요</Tbd>;
    else if (same(path, LIST_PATH))
      body = (
        <ListScreen
          st={list}
          set={setList}
          onOpen={(id, scroll) => {
            setList((x) => ({ ...x, scroll }));
            open(LIST_PATH, id, `목록에서 '${custOf(id).name}' 선택 → 하위 화면 '${SUB_NAME}' 진입 · contextbar_sub (진입한 메뉴 경로 뒤에 하위 화면명)`);
          }}
        />
      );
    else if (same(path, CONSULT_PATH)) body = <ConsultScreen onOpen={(id) => open(CONSULT_PATH, id, `'상담 이력'의 [고객 상세] 버튼으로 진입 → contextbar_sub · [뒤로] 이동 대상 = 상담 이력`)} />;
    else body = <Tbd>'{last(path)}' 메뉴 화면 (TBD)</Tbd>;
  }

  const navCur = scr.k === 'detail' ? scr.from : scr.path;
  const now =
    scr.k === 'detail'
      ? `지금 화면: ${SUB_NAME} · 하위 화면 → contextbar_sub · [뒤로] 이동 대상: ${last(scr.from)} · 편집 중 변경 사항 ${dirty ? '있음' : '없음'}`
      : scr.path.length
        ? `지금 화면: ${last(scr.path)} · 메뉴로 직접 진입한 화면 → contextbar_basic`
        : '지금 화면: Home (TBD)';

  return (
    <Stack gap={12}>
      <Screen
        top={top}
        nav={<MenuNav tree={S_MENU} cur={navCur} onPick={(p) => toMenu(p, `LNB '${last(p)}'(으)로 직접 진입 → 메뉴 첫 진입 화면이라 contextbar_basic`, true)} />}
        layer={
          ask ? (
            // 미저장 확인: 예시 화면만 덮는 딤 위 가운데. 열리면 포커스는 [취소](dialog 스펙 · 디스크립션 dialog 100).
            // 딤을 눌러도 닫히지 않고 [취소] · 닫기 · Esc로 닫는다. 닫으면 [뒤로]로 포커스가 돌아간다
            <div style={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), background: tok('overlay-backdrop-color-bg-default') }}>
              <Dialog
                ref={askFocus.box}
                trapFocus
                initialFocus={askFocus.first}
                restoreFocus
                title="저장하지 않고 이동"
                message={'변경한 내용이 저장되지 않았습니다.\n이동하면 변경한 내용이 사라집니다.'}
                secondaryLabel="취소"
                primaryLabel="확인"
                onSecondary={() => cancelAsk('[취소]')}
                onClose={() => cancelAsk('닫기 · Esc')}
                onPrimary={() => scr.k === 'detail' && toMenu(scr.from, `다이얼로그 [확인] 선택 → 화면 이동 [진입 전 화면] '${last(scr.from)}'${keepNote(scr.from)} · 변경 내용은 저장하지 않음`)}
              />
            </div>
          ) : null
        }
      >
        {bar}
        {title ? <PageTitle>{title}</PageTitle> : null}
        {body}
      </Screen>
      <Status now={now} log={log} />
      {scr.k === 'detail' ? (
        <Text size={12} tone="faint">
          미저장 확인 다이얼로그 문구 · 버튼 구성은 디스크립션에서 (TBD)라 예시 문구입니다.
        </Text>
      ) : null}
      {/* 상태 그림(previews/area.tsx)은 1-2 <데이터> 전제 경로대로 'Home' 없이 그렸다. 예시는 1-2 최소 구성을 따른다 */}
      <Text size={12} tone="muted">
        상태 그림은 'Home' 없이 그렸고, 이 예시는 디스크립션 1-2 “최소 구성 → 'Home' / 이전 페이지 / 현재 화면 3개 항목이며, 최대 뎁스는 제한하지 않는다.”를 따라 'Home'부터 둡니다.
      </Text>
    </Stack>
  );
}

export const contextbar: Record<string, FC> = {
  contextbar_basic: () => (
    <Try hint="왼쪽 LNB 메뉴에서 화면을 골라 진입해 보세요. 브레드크럼이 Home부터 실제 메뉴 뎁스만큼 바뀌고, 마지막 항목은 페이지 타이틀과 같습니다. 브레드크럼 상위 항목('Home' · '고객' 등)을 누르면 그 화면으로 이동하고, ‘고객정보’ 화면에서 탭을 바꿔도 콘텍스트 바는 그대로입니다.">
      <BasicDemo />
    </Try>
  ),
  contextbar_sub: () => (
    <Try hint="[뒤로]를 누르면 진입 전 화면(고객정보 조회)으로 돌아갑니다. 상담 메모를 고친 뒤 [뒤로]를 누르면 미저장 확인 다이얼로그가 뜨고 포커스는 [취소]에 놓입니다([확인] 이동 · [취소] · Esc 닫기, [저장]한 뒤에는 바로 이동). LNB ‘상담 이력’의 [고객 상세]로 들어가면 브레드크럼과 [뒤로] 이동 대상이 진입 경로를 따라 바뀝니다.">
      <SubDemo />
    </Try>
  ),
};
