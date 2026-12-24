// SB 블록 직접 해보기 · 컨텐트 부품 (열 설정 · 값 찾기 · 값 복사 · 처리 대기 · 목록 · 카드 · 그래프 · 진행). 틀과 규칙은 ./kit.tsx
// 부품은 상태 그림과 같은 것(previews/content.tsx)을 쓰고, 여기서는 저장 · 시간 · 팝업 같은 동작을 화면 안 상태로 잇는다.
import { useEffect, useRef, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { Button, FilterChip, Modal, SearchField, Toast, tok } from '../../../ds';
import { DataGrid, Row, Stack, Text } from '../kit';
import { w } from '../previews/parts';
import { AccordionGroup, ActivityList, ACTIVITIES, AddCard, AREA, AreaGraph, AreaLegend, BARS, BarGraph, BASE_COLS, Box, Bullets, CarouselBox, ChartCard, CheckCards, COLUMNS, ColumnPanel, CopyField, CopyItems, CopyTable, DataList, FigureCard, LineGraph, LINES, LinkCard, NavList, ORGS, PIE, PieGraph, ProgressCard, RadioCards, Spinner, ValueFind, WaitField, WaitTable } from '../previews/content';
import type { WaitRow, WaitStatus } from '../previews/content';
import { Try } from './kit';
import { lightLayerHost } from '../../theme';

/** 잠시 보였다 사라지는 토스트 */
function useToast(): [ReactNode, (m: string) => void] {
  const [msg, setMsg] = useState('');
  const t = useRef(0);
  useEffect(() => () => window.clearTimeout(t.current), []);
  const show = (m: string) => {
    setMsg(m);
    window.clearTimeout(t.current);
    t.current = window.setTimeout(() => setMsg(''), 2000);
  };
  return [<div key="toast" aria-live="polite" style={{ minHeight: tok('size-52'), display: 'flex', justifyContent: 'center' }}>{msg ? <Toast message={msg} /> : null}</div>, show];
}

const CUST: Record<string, string>[] = [
  ['010-1234-5678', '김민수', '5G 프리미엄', '2021.03.15', '정상', '24개월', 'iPhone 17', '8210-0148', '가족결합', '카드', '이메일', '강남지점', '-'],
  ['010-9876-5432', '이서연', '5G 스탠다드', '2023.08.02', '정상', '무약정', '갤럭시 S26', '8210-0932', '-', '계좌', '모바일', '분당영업센터', 'VIP'],
  ['010-5555-0101', '박지훈', 'LTE 플러스', '2019.11.20', '정지', '만료', 'iPhone 14', '8210-1177', '복지', '지로', '우편', '부산지점', '-'],
].map((r) => Object.fromEntries(r.map((v, i) => [COLUMNS[i], v])));
function ColumnDemo() {
  const [cols, setCols] = useState(BASE_COLS);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  /** 패널을 닫는다. 포커스가 패널 안(또는 어디에도 없음)이면 '컬럼 표시 설정' 단추로 돌려준다 */
  const shut = () => {
    const a = document.activeElement;
    const back = !a || a === document.body || !!panel.current?.contains(a);
    setOpen(false);
    if (back) trigger.current?.focus({ preventScroll: true });
  };
  return (
    // Esc: 패널이 열린 동안은 단추에 포커스가 있어도 패널만 닫는다 (처리했다고 표시해 디스크립션 창이 함께 닫히지 않게)
    <div style={{ position: 'relative', minHeight: w(12) }} onKeyDown={(e) => open && e.key === 'Escape' && !e.defaultPrevented && (e.preventDefault(), shut())}>
      {/* 컬럼이 많아지면 표 안에서 가로로 스크롤한다 */}
      <div style={{ overflowX: 'auto' }}>
        <div style={{ minWidth: `calc(${w(3.5)} * ${cols.length})` }}>
          <DataGrid cols={[...cols.map((label) => ({ label, w: label === '서비스번호' ? 'minmax(0, 1.4fr)' : undefined })), { label: '', w: tok('size-44') }]} rows={CUST.map((c) => [...cols.map((k) => c[k]), ''])} />
        </div>
      </div>
      <span style={{ position: 'absolute', top: 0, right: 0, width: tok('size-44'), height: tok('size-40'), display: 'flex', alignItems: 'center', justifyContent: 'center', background: tok('table-grid-header-color-bg-default') }}>
        <Button ref={trigger} type="iconPlain" size="medium" icon="line/customize" label="컬럼 표시 설정" aria-expanded={open} onClick={() => setOpen(!open)} />
      </span>
      {open ? (
        <div ref={panel} style={{ position: 'absolute', top: tok('size-44'), right: 0, zIndex: 5 }}>
          <ColumnPanel applied={cols} onCancel={shut} onApply={(c) => (setCols(COLUMNS.filter((x) => c.includes(x))), shut())} />
        </div>
      ) : null}
    </div>
  );
}

function FindModal({ q0, multi, sel, onDone, onClose }: { q0: string; multi: boolean; sel: string[]; onDone: (c: string[]) => void; onClose: () => void }) {
  const [q, setQ] = useState(q0);
  const [pick, setPick] = useState(sel);
  const L = ORGS.filter((o) => !q.trim() || o.name.includes(q.trim()) || o.code.includes(q.trim().toUpperCase()));
  const press = (c: string) => (multi ? setPick(pick.includes(c) ? pick.filter((x) => x !== c) : [...pick, c]) : onDone([c]));
  return (
    <Modal
      portal={lightLayerHost()}
      showBackdrop
      size="small"
      title="조직 찾기"
      showBadge={false}
      showGuide={false}
      showHeaderActions={false}
      onClose={onClose}
      showAction={multi}
      leadingActions={<span />}
      trailingActions={<Row gap={8}><Button appearance="base" size="large" label="취소" onClick={onClose} /><Button size="large" label="적용" onClick={() => onDone(pick)} /></Row>}
      content={
        <Stack gap={12} style={{ padding: `${tok('space-16')} ${tok('space-24')} ${tok('space-24')}` }}>
          <SearchField width="100%" aria-label="조직 찾기" placeholder="조직명 또는 코드" value={q} onChange={setQ} />
          <div
            onClick={(e) => {
              const c = (e.target as HTMLElement).closest('[data-code]')?.getAttribute('data-code');
              if (c) press(c);
            }}
          >
            {L.length ? (
              <DataGrid
                selected={L.flatMap((o, i) => (pick.includes(o.code) ? [i] : []))}
                cols={[{ label: '조직명' }, { label: '상위 조직' }, { label: '코드' }]}
                rows={L.map((o) => [
                  <span key="n" data-code={o.code}><Button type="text" appearance="base" size="medium" label={o.name} aria-pressed={multi ? pick.includes(o.code) : undefined} /></span>,
                  <span key="u" data-code={o.code} style={{ flex: '1 1 0', cursor: 'pointer' }}><Text>{o.up}</Text></span>,
                  <span key="c" data-code={o.code} style={{ flex: '1 1 0', cursor: 'pointer' }}><Text>{o.code}</Text></span>,
                ])}
              />
            ) : (
              <Text tone="faint">일치하는 항목이 없습니다</Text>
            )}
          </div>
        </Stack>
      }
    />
  );
}
function FindDemo() {
  const [one, setOne] = useState<string[]>([]);
  const [many, setMany] = useState(['D1001', 'D1002', 'D1201', 'D2001']);
  const [pop, setPop] = useState<{ multi: boolean; q: string } | null>(null);
  return (
    <Stack gap={24} style={{ minHeight: w(13) }}>
      <ValueFind float label="담당 조직" sel={one} onSel={setOne} onFind={(q) => setPop({ multi: false, q })} />
      <ValueFind float multi label="적용 조직" sel={many} onSel={setMany} onFind={(q) => setPop({ multi: true, q })} />
      <Text size={12} tone="muted">저장되는 값: 담당 조직 {one[0] || '-'} · 적용 조직 {many.join(', ') || '-'}</Text>
      {pop ? <FindModal q0={pop.q} multi={pop.multi} sel={pop.multi ? many : one} onClose={() => setPop(null)} onDone={(c) => ((pop.multi ? setMany : setOne)(c), setPop(null))} /> : null}
    </Stack>
  );
}

function CopyDemo() {
  const [toast, show] = useToast();
  const copy = (v: string) => {
    navigator.clipboard?.writeText(v).catch(() => {});
    show('복사했습니다.');
  };
  return (
    <Stack gap={24}>
      <CopyTable onCopy={copy} />
      <CopyItems onCopy={copy} />
      <CopyField onCopy={copy} />
      {toast}
    </Stack>
  );
}

const LIMIT = 180;
const CODE = '123456';
const BAD = '인증번호가 맞지 않습니다.';
function WaitDemo() {
  const [s, setS] = useState<{ status: WaitStatus; code: string; left: number; error?: string }>({ status: 'before', code: '', left: 0 });
  const [rows, setRows] = useState<WaitRow[]>(['김민수', '이서연'].map((name) => ({ name, status: 'before', code: '', left: 0 })));
  const running = s.status === 'wait' || rows.some((r) => r.status === 'wait');
  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      setS((x) => (x.status === 'wait' ? { ...x, left: Math.max(0, x.left - 1) } : x));
      setRows((L) => L.map((r) => (r.status !== 'wait' ? r : r.left <= 1 ? { ...r, left: 0, status: 'late', error: undefined } : { ...r, left: r.left - 1 })));
    }, 1000);
    return () => window.clearInterval(t);
  }, [running]);
  const row = (i: number, p: Partial<WaitRow>) => setRows((L) => L.map((r, k) => (k === i ? { ...r, ...p } : r)));
  const start = { status: 'wait' as const, code: '', left: LIMIT, error: undefined };
  return (
    <Stack gap={32}>
      <WaitField {...s} onCode={(code) => setS({ ...s, code, error: undefined })} onSend={() => setS(start)} onCheck={() => setS(s.code === CODE ? { ...s, status: 'done' } : { ...s, error: BAD })} />
      <WaitTable rows={rows} onSend={(i) => row(i, start)} onCode={(i, code) => row(i, { code, error: undefined })} onCheck={(i) => row(i, rows[i].code === CODE ? { status: 'done' } : { error: BAD })} />
    </Stack>
  );
}

function ListDemo() {
  const [toast, show] = useToast();
  const [rows, setRows] = useState(ACTIVITIES);
  return (
    <Stack gap={16}>
      <Row gap={24} align="flex-start" wrap>
        <DataList />
        <Stack gap={8}>
          <Row gap={8}><Button appearance="base" size="medium" label="메모 남기기" onClick={() => setRows([['메모', `상담 메모 ${rows.length - 2}`, '나 · 방금 남김', '방금'], ...rows])} /></Row>
          <ActivityList rows={rows} />
        </Stack>
        <NavList onGo={(t) => show(`'${t}' 화면으로 이동합니다.`)} />
        <Bullets />
      </Row>
      {toast}
    </Stack>
  );
}

function ContainerDemo() {
  const [toast, show] = useToast();
  return (
    <Stack gap={16}>
      <Row gap={24} align="flex-start" wrap>
        <Stack gap={16}><RadioCards /><CheckCards /><AddCard onAdd={() => show('회선 추가를 시작합니다.')} /><LinkCard onGo={() => show('청구서 재발행 화면으로 이동합니다.')} /><FigureCard /></Stack>
        <Stack gap={16}><AccordionGroup /><CarouselBox /></Stack>
      </Row>
      {toast}
    </Stack>
  );
}

const KINDS = ['바', '라인', '파이', '영역'];
function GraphDemo() {
  const [kind, setKind] = useState('바');
  const [table, setTable] = useState(false);
  const pts = kind === '바' ? BARS : kind === '라인' ? LINES : PIE;
  return (
    <Stack gap={16}>
      <Row justify="space-between">
        <Row gap={8}>{KINDS.map((k) => <FilterChip key={k} size="medium" label={k} showCount={false} selection={k === kind ? 'selected' : 'unselected'} onSelectionChange={() => setKind(k)} />)}</Row>
        <Button type="text" appearance="accent" size="medium" label={table ? '표 닫기' : '표로 보기'} onClick={() => setTable(!table)} />
      </Row>
      <Row gap={24} align="flex-start" wrap>
        {kind === '바' ? <ChartCard title="채널별 처리율" note="(단위: %, 채널별 접수 건=100% 기준)"><BarGraph hot0={null} /></ChartCard> : null}
        {kind === '라인' ? <ChartCard title="목표 달성률" note="(단위: %, 월 목표=100%)"><LineGraph hot0={null} /></ChartCard> : null}
        {kind === '파이' ? <ChartCard title="상담 만족도" note="(단위: %, 전체 응답=100% 기준, N=200)"><PieGraph /></ChartCard> : null}
        {kind === '영역' ? <ChartCard title="월별 개통 건수" note="(단위: 건)" legend={<AreaLegend />}><AreaGraph hot0={null} /></ChartCard> : null}
        {table ? (
          <div style={{ width: tok('size-360') }}>
            {kind === '영역' ? (
              <DataGrid cols={[{ label: '월' }, { label: '지점', align: 'right' }, { label: '전국 평균', align: 'right' }]} rows={AREA.x.map((x, i) => [x, `#${AREA.a[i]}`, `#${AREA.b[i]}`])} />
            ) : (
              <DataGrid cols={[{ label: '항목' }, { label: '값(%)', align: 'right' }]} rows={pts.map(([k, v]) => [k, `#${v}`])} />
            )}
          </div>
        ) : null}
      </Row>
    </Stack>
  );
}

function ProgressDemo() {
  const [mode, setMode] = useState<'idle' | 'spin' | 'run' | 'error' | 'done'>('idle');
  const [v, setV] = useState(0);
  useEffect(() => {
    if (mode !== 'run') return;
    const t = window.setInterval(() => setV((x) => Math.min(100, x + 4)), 160);
    return () => window.clearInterval(t);
  }, [mode]);
  useEffect(() => {
    if (mode === 'run' && v >= 100) setMode('done');
  }, [mode, v]);
  useEffect(() => {
    if (mode !== 'spin') return;
    const t = window.setTimeout(() => setMode('idle'), 2000);
    return () => window.clearTimeout(t);
  }, [mode]);
  const st = { idle: ['대기', 'stopped'], spin: ['대기', 'stopped'], run: ['처리중', 'default'], error: ['오류가 발생했습니다.', 'error'], done: ['완료', 'completed'] } as const;
  return (
    <Stack gap={16}>
      <Row gap={8}>
        <Button size="medium" label="처리 시작" disabled={mode === 'run' || mode === 'spin'} onClick={() => (setV(0), setMode('run'))} />
        <Button appearance="base" size="medium" label="오류 내기" disabled={mode !== 'run'} onClick={() => setMode('error')} />
        <Button appearance="base" size="medium" label="짧은 처리 (Spinner)" disabled={mode === 'run' || mode === 'spin'} onClick={() => (setV(0), setMode('spin'))} />
      </Row>
      <Box tone="faint" gap="space-20">
        <ProgressCard text={st[mode][0]} value={v} status={st[mode][1]} />
        {mode === 'spin' ? <Row gap={12}><Spinner size="size-24" label="처리 중" /><Text weight={600}>처리 중입니다.</Text></Row> : null}
      </Box>
    </Stack>
  );
}

export const content: Record<string, FC> = {
  column_setting: () => <Try hint="표 오른쪽 위 아이콘을 누르고 컬럼을 넣거나 빼 보세요. [적용]을 눌러야 표가 바뀌고, 다시 열어도 유지됩니다. [초기화]는 기본 구성으로 돌립니다."><ColumnDemo /></Try>,
  value_find: () => <Try hint="'강'을 입력해 후보에서 고르거나, 고르지 않고 벗어나 보세요. D2001처럼 코드를 그대로 넣어도 값이 정해집니다. 오른쪽 버튼은 입력한 글자로 찾기 팝업을 엽니다."><FindDemo /></Try>,
  value_copy: () => <Try hint="값 뒤 아이콘을 누르면 값 전체가 복사되고 토스트가 뜹니다. 입력칸을 비우면 아이콘이 사라집니다."><CopyDemo /></Try>,
  form_input_wait: () => <Try hint="[인증번호 발송]을 누르고 123456을 입력해 확인해 보세요. 다른 번호는 오류로 보이고, [재발송]은 시간을 다시 잽니다. (예시 제한 시간 3분)"><WaitDemo /></Try>,
  content_list: () => <Try hint="화살표가 있는 항목을 눌러 보고, [메모 남기기]로 이력이 위에 쌓이는 것을 확인해 보세요."><ListDemo /></Try>,
  content_container: () => <Try hint="카드를 골라 보고, 아코디언에서 색상을 바꾸면 뒤에서 고른 용량이 지워지는 것을 확인해 보세요. 캐러셀은 화살표와 표시점으로 넘깁니다."><ContainerDemo /></Try>,
  content_graph: () => <Try hint="그래프 종류를 바꾸고 막대 · 조각 · 지점에 마우스를 올려 보세요. [표로 보기]로 같은 값을 표로 볼 수 있습니다."><GraphDemo /></Try>,
  content_progress: () => <Try hint="[처리 시작]으로 진행률이 차는 것을 보고, 도중에 [오류 내기]를 눌러 그 자리에서 멈추는 것을 확인해 보세요."><ProgressDemo /></Try>,
};
