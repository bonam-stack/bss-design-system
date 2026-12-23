// 등록 UI 패턴 동작 예시 · overlay (패턴 id → 직접 해보기). 틀과 규칙은 ./kit.tsx
// 상태 그림(previews/overlay.tsx)과 같은 배치 · 데이터를 쓰되, 스펙의 동작(검증 · 조건부 노출 · 반복 그룹 · 옮겨 담기 · 실시간 요약 · 앵커 스크롤 · 탭 전환 · 단계 선택)을 화면 안 상태로 흉내 낸다.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Button, Callout, Checkbox, Dialog, GridCell, GridHeader, GridRowHeader, GridText, Icon, RadioGroup, SearchField, SidePanel, Skeleton, TableCell, TableCellText, TableHeader, Tabs, TextField, tok } from '../../../ds';
import { DatePicker, Select } from '../pick';
import type { CheckboxSelection, DateFieldValue } from '../../../ds';
import { Bar, Card, DataItem, Grow, Row, Slot, Stack, Text } from '../kit';
import { afterOpen, Try } from './kit';

// ---------- 공통 도우미 (previews/overlay.tsx에서 옮겨 온 것 + 동작용) ----------

/** 얇은 중립 구분선 */
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;
const tabs = (labels: string[]) => labels.map((label, i) => ({ value: String(i), label }));
/** 폭: size-40 × n */
const w = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 카드 폭 (원본 약 420) */
const CARD_W = `calc(${tok('size-360')} + ${tok('size-64')})`;
const grid2: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: tok('space-24'), rowGap: tok('space-20') };

/** 레이블(보조 톤) – 값(본문 톤 · 굵게) 한 줄. between이면 양 끝 정렬 */
const Pair = ({ k, v, between, tone }: { k: string; v: ReactNode; between?: boolean; tone?: 'danger' | 'brand' }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: between ? 'space-between' : undefined, gap: tok('space-8'), minWidth: 0 }}>
    <Text size={14} weight={500} tone="muted" style={{ whiteSpace: 'nowrap' }}>
      {k}
    </Text>
    <Text size={14} weight={600} tone={tone} style={{ whiteSpace: 'nowrap' }}>
      {v}
    </Text>
  </div>
);

/** 컨트롤에 상단 라벨이 없는 필드의 라벨 텍스트 (보조 톤 · 중간 굵기, 필수면 뒤에 위험색 점) */
const FieldLabel = ({ children, req }: { children: string; req?: boolean }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-4') }}>
    <Text size={14} weight={500} tone="muted">
      {children}
    </Text>
    {req ? <span aria-label="필수" style={{ width: tok('size-4'), height: tok('size-4'), borderRadius: tok('radius-full'), background: tok('color-fg-danger-strong') }} /> : null}
  </span>
);

/** 예시 안 구역 이름 (상태 그림의 캡션과 같은 글자) */
const Caption = ({ children }: { children: ReactNode }) => (
  <Text size={12} weight={500} tone="muted">
    {children}
  </Text>
);

/** 화면 낭독기에 알리고 화면에도 보이는 한 줄 (aria-live) */
const Live = ({ children, tone = 'muted' }: { children: ReactNode; tone?: 'muted' | 'danger' | 'brand' }) => (
  <span aria-live="polite" style={{ minWidth: 0 }}>
    {children ? (
      <Text size={12} weight={500} tone={tone}>
        {children}
      </Text>
    ) : null}
  </span>
);

/** 가운데 안내 (빈 목록 · 처리 대기) */
const Empty = ({ children, pad = 'space-24' }: { children: ReactNode; pad?: string }) => (
  <div style={{ display: 'flex', flex: '1 1 auto', alignItems: 'center', justifyContent: 'center', padding: tok(pad), textAlign: 'center' }}>
    <Text size={14} tone="faint">
      {children}
    </Text>
  </div>
);

/** 날짜 칸 값이 YYYY.MM.DD 꼴인지 */
const isDate = (d?: string) => !!d && /^\d{4}\.\d{2}\.\d{2}$/.test(d);

/** 감싼 상자 안 data-f="key" 필드의 입력(또는 select 단추)에 포커스 */
function focusField(root: HTMLElement | null, key: string) {
  const el = root?.querySelector<HTMLElement>(`[data-f="${key}"] input:not([type="radio"]), [data-f="${key}"] button, [data-f="${key}"] input`);
  el?.focus();
  return el;
}

/** 예시가 다시 그려지거나([처음 상태로]) 사라질 때 걸어 둔 타이머를 함께 지운다 */
function useLater() {
  const ids = useRef<number[]>([]);
  useEffect(() => () => ids.current.forEach((id) => window.clearTimeout(id)), []);
  return (fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  };
}

/**
 * 앵커 내비게이션: 스크롤 본문(body) 안의 섹션(data-anchor="key")과 탭을 맞춘다.
 * go(key) = 그 섹션 시작 위치로 본문을 부드럽게 스크롤, 본문을 직접 스크롤하면 보이는 섹션의 탭을 고른다.
 */
function useAnchor(keys: string[]) {
  const body = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(keys[0] ?? '');
  const lock = useRef(0);
  const sections = () => {
    const el = body.current;
    return el ? keys.map((k) => el.querySelector<HTMLElement>(`[data-anchor="${k}"]`)) : [];
  };
  const onScroll = () => {
    const el = body.current;
    if (!el || Date.now() < lock.current) return;
    const top = el.getBoundingClientRect().top;
    const list = sections();
    let cur = keys[0];
    // 맨 아래까지 내리면 마지막 섹션, 아니면 본문 위쪽 1/3 선을 지난 마지막 섹션
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) cur = keys[keys.length - 1];
    else list.forEach((s, i) => s && s.getBoundingClientRect().top - top <= el.clientHeight / 3 && (cur = keys[i]));
    setActive(cur);
  };
  const go = (key: string) => {
    setActive(key);
    lock.current = Date.now() + 800;
    // 접힌 그룹이 다 펼쳐진 뒤의 자리로 가도록 그때 잰다
    afterOpen(body.current, () => {
      const el = body.current;
      const s = el?.querySelector<HTMLElement>(`[data-anchor="${key}"]`);
      if (!el || !s) return;
      lock.current = Date.now() + 800;
      el.scrollTo({ top: s.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop, behavior: 'smooth' });
    });
  };
  // 섹션이 빠져 지금 탭이 없어지면 첫 탭으로
  const current = keys.includes(active) ? active : keys[0] ?? '';
  return { body, active: current, onScroll, go };
}

/** 본문 스크롤 상자 안에서 필드가 보이게 스크롤하고 포커스 */
function scrollToField(body: HTMLElement | null, key: string) {
  const f = body?.querySelector<HTMLElement>(`[data-f="${key}"]`);
  if (!body || !f) return;
  const y = f.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
  body.scrollTo({ top: Math.max(0, y - body.clientHeight / 4), behavior: 'smooth' });
  const el = focusField(body, key);
  el?.focus({ preventScroll: true });
}

type GRow = { key: string; cells: ReactNode[]; sel?: boolean; off?: boolean };
/**
 * 표 한 벌 (GridHeader · GridRowHeader · GridCell), 누를 수 있다.
 * check: 맨 앞 체크박스 열(onToggle · onToggleAll), onRow: 행을 눌러 고르기(단건). rowClick이면 체크 표도 칸을 눌러 행을 고른다.
 */
const LiveGrid = ({ cols, rows, check, widths, onToggle, onToggleAll, onRow, rowClick = true, label }: { cols: string[]; rows: GRow[]; check?: boolean; widths?: string[]; onToggle?: (key: string) => void; onToggleAll?: (on: boolean) => void; onRow?: (key: string) => void; rowClick?: boolean; label?: string }) => {
  const live = rows.filter((r) => !r.off);
  const picked = live.filter((r) => r.sel).length;
  const all: CheckboxSelection = picked === 0 ? 'unchecked' : picked === live.length ? 'checked' : 'indeterminate';
  const tmpl = [check ? tok('size-44') : null, ...cols.map((_, i) => widths?.[i] ?? 'minmax(0, 1fr)')].filter(Boolean).join(' ');
  const act = (r: GRow) => (r.off ? undefined : check ? (rowClick ? () => onToggle?.(r.key) : undefined) : onRow ? () => onRow(r.key) : undefined);
  return (
    <div role="grid" aria-label={label} style={{ display: 'grid', gridTemplateColumns: tmpl, minWidth: 0 }}>
      {check ? <GridHeader content="checkbox" align="center" selection={all} onSelectionChange={() => onToggleAll?.(all !== 'checked')} width="100%" /> : null}
      {cols.map((c) => (
        <GridHeader key={c} label={c} showSort={false} width="100%" />
      ))}
      {rows.map((r) => {
        const st = r.off ? 'disabled' : r.sel ? 'selected' : 'default';
        const fn = act(r);
        return [
          check ? <GridRowHeader key={`h${r.key}`} type="checkbox" state={st} selection={r.sel ? 'checked' : 'unchecked'} onSelectionChange={() => onToggle?.(r.key)} width="100%" /> : null,
          ...r.cells.map((c, ci) => (
            <GridCell
              key={`${r.key}-${ci}`}
              state={st}
              width="100%"
              onClick={fn}
              tabIndex={fn && !check && ci === 0 ? 0 : undefined}
              onKeyDown={
                fn && !check && ci === 0
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        fn();
                      }
                    }
                  : undefined
              }
              style={{ cursor: r.off ? 'not-allowed' : fn ? 'pointer' : undefined }}
            >
              {typeof c === 'string' ? <GridText text={c} /> : c}
            </GridCell>
          )),
        ];
      })}
    </div>
  );
};

/** 미충족 항목 한 줄 (위험 톤 아이콘 + 문구). 누르면 해당 필드로 */
const MissButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), padding: 0, margin: 0, border: 0, background: 'transparent', cursor: 'pointer', textAlign: 'left', font: 'inherit' }}
  >
    <Icon name="filled/danger" size={tok('size-16')} color={tok('color-fg-danger-strong')} />
    <Text size={14} tone="danger" style={{ textDecoration: 'underline' }}>
      {label}
    </Text>
  </button>
);

/** 성공 한 줄 (미충족 0건) */
const AllDone = ({ children }: { children: string }) => (
  <Row gap={8}>
    <Icon name="filled/success" size={tok('size-16')} color={tok('color-fg-success-strongest')} />
    <Text size={14} weight={500} style={{ color: tok('color-fg-success-strongest') }}>
      {children}
    </Text>
  </Row>
);

// ---------- form_input ----------

/** 단순형: 송신은 항상 활성, 누르면 필수 미입력 칸 아래에 오류를 보이고 첫 오류 칸으로 포커스 */
function SimpleForm() {
  const later = useLater();
  const root = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('');
  const [doc, setDoc] = useState('');
  const [date, setDate] = useState<DateFieldValue>({});
  const [tried, setTried] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const errs = { name: name.trim() ? '' : '신청자명을 입력해 주세요.', doc: doc ? '' : '증빙자료 유형을 선택해 주세요.', date: isDate(date.date) ? '' : '발급일을 YYYY.MM.DD 형식으로 입력해 주세요.' };
  const bad = (k: keyof typeof errs) => tried && !!errs[k];
  const lock = phase === 'sending';
  const edit = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    if (phase === 'done') setPhase('idle');
  };
  const send = () => {
    setTried(true);
    const first = (Object.keys(errs) as (keyof typeof errs)[]).find((k) => errs[k]);
    if (first) {
      focusField(root.current, first);
      return;
    }
    setPhase('sending');
    later(() => setPhase('done'), 900);
  };
  return (
    <div ref={root} style={{ maxWidth: CARD_W, width: '100%' }}>
      <Card pad={0}>
        <Bar top={false} bottom>
          <Text size={16} weight={600}>
            발급 정보 입력
          </Text>
          <Grow />
          <Button appearance="primary" size="medium" label={lock ? '송신 중…' : '송신'} disabled={lock} aria-busy={lock || undefined} onClick={send} />
        </Bar>
        <Stack gap={20} style={{ padding: tok('space-16') }}>
          <div data-f="name">
            <TextField size="large" label="신청자명" showLabel importance="required" showRequired aria-required="true" placeholder="신청자명 입력" width="100%" value={name} onChange={edit(setName)} invalid={bad('name')} showHelperText={bad('name')} helperText={errs.name} disabled={lock} />
          </div>
          <div data-f="doc">
            <Select size="large" label="증빙자료 유형" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['사업자등록증', '법인등기부등본', '신분증 사본']} width="100%" showScrollbar={false} value={doc} onChange={edit(setDoc)} invalid={bad('doc')} showHelperText={bad('doc')} helperText={errs.doc} disabled={lock} />
          </div>
          <div data-f="date">
            <DatePicker showCalendar={false} mode="date" size="large" label="발급일" showLabel importance="required" width="100%" style={{ width: '100%' }} value={date} onChange={edit(setDate)} invalid={bad('date')} showHelperText={bad('date')} helperText={errs.date} disabled={lock} today="2026.12.12" />
          </div>
        </Stack>
        <Bar pad={10}>
          <Pair k="담당자 연락처" v="010-1234-5678" />
          <Grow />
          <Live tone={phase === 'done' ? 'brand' : 'muted'}>{phase === 'sending' ? '송신 중입니다…' : phase === 'done' ? '송신했습니다 · 결과는 처리 결과 모듈에서 확인' : ''}</Live>
        </Bar>
      </Card>
    </div>
  );
}

type Line = { id: number; no: string; plan: string };
const PLAN_FEE: Record<string, string> = { '5G 프리미엄': '59,000원', '5G 베이직': '45,000원', 'LTE 세이브': '20,000원' };
const PLANS = Object.keys(PLAN_FEE);

/** 그룹형: 그룹 바로가기 ↔ 본문 스크롤, 아코디언 그룹, 조건부 그룹 · 필드, 반복 그룹, 필수를 다 채워야 켜지는 제출 */
function GroupForm() {
  const later = useLater();
  const [name, setName] = useState('홍길동');
  const [sex, setSex] = useState('f');
  const [birth, setBirth] = useState<DateFieldValue>({ date: '2026.08.12' });
  const [phone, setPhone] = useState('');
  const [join, setJoin] = useState('new');
  const [carrier, setCarrier] = useState('');
  const [plan, setPlan] = useState('');
  const [term, setTerm] = useState('24개월');
  const [device, setDevice] = useState(false);
  const [model, setModel] = useState('');
  const [inst, setInst] = useState('24개월');
  const [safe, setSafe] = useState(false);
  const [ring, setRing] = useState(false);
  const [pay, setPay] = useState('');
  const [bill, setBill] = useState('모바일 청구서');
  const [lines, setLines] = useState<Line[]>([{ id: 1, no: '', plan: '5G 베이직' }]);
  const nextId = useRef(2);
  const [agree, setAgree] = useState(false);
  const [mkt, setMkt] = useState(false);
  const [open, setOpen] = useState<Record<string, boolean>>({ cust: true, plan: true });
  const [phase, setPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const lock = phase !== 'idle';
  const MAX = 3;

  // 조건부 그룹: '단말 함께 구매'를 켜야 단말/할부 그룹이 본문 · 바로가기에 나온다
  const groups = [
    { k: 'cust', t: '고객 정보', req: true },
    { k: 'plan', t: '상품/요금제', req: true },
    { k: 'addon', t: '부가서비스', req: false },
    ...(device ? [{ k: 'device', t: '단말/할부', req: true }] : []),
    { k: 'pay', t: '결제/청구', req: true },
    { k: 'lines', t: '함께 가입 회선', req: true, note: ' · 최대 3개' },
    { k: 'agree', t: '약정/동의', req: true },
  ];
  const anchor = useAnchor(groups.map((g) => g.k));

  // 노출된 필수 항목만 센다 (꺼진 그룹 · 필드는 빼고)
  const reqs = [
    { k: 'name', g: 'cust', label: '고객명 미입력', ok: !!name.trim() },
    { k: 'birth', g: 'cust', label: '생년월일 미입력', ok: isDate(birth.date) },
    ...(join === 'mnp' ? [{ k: 'carrier', g: 'cust', label: '이전 통신사 미선택', ok: !!carrier }] : []),
    { k: 'plan', g: 'plan', label: '요금제 미선택', ok: !!plan.trim() },
    ...(device ? [{ k: 'model', g: 'device', label: '단말 모델 미선택', ok: !!model }] : []),
    { k: 'pay', g: 'pay', label: '결제수단 미선택', ok: !!pay },
    ...lines.map((l, i) => ({ k: `line${l.id}`, g: 'lines', label: `함께 가입 회선 ${i + 1} 회선번호 미입력`, ok: !!l.no.trim() })),
    { k: 'agree', g: 'agree', label: '약관 동의 미완료', ok: agree },
  ];
  const unmet = reqs.filter((r) => !r.ok);
  const missIn = (g: string) => unmet.filter((r) => r.g === g).length;

  const toggle = (k: string, v: boolean) => setOpen((o) => ({ ...o, [k]: v }));
  const goGroup = (k: string) => {
    toggle(k, true);
    anchor.go(k);
  };
  const jump = (k: string, g: string) => {
    toggle(g, true);
    afterOpen(anchor.body.current, () => scrollToField(anchor.body.current, k));
  };
  const addLine = () => {
    const id = nextId.current++;
    setLines((ls) => [...ls, { id, no: '', plan: '5G 베이직' }]);
    // 새 묶음의 첫 필드로 포커스
    requestAnimationFrame(() => scrollToField(anchor.body.current, `line${id}`));
  };
  const setLine = (id: number, patch: Partial<Line>) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  const submit = () => {
    setPhase('sending');
    later(() => setPhase('done'), 1000);
  };

  const fields: Record<string, ReactNode> = {
    cust: (
      <div style={grid2}>
        <div data-f="name">
          <TextField size="medium" label="고객명" showLabel importance="required" showRequired aria-required="true" width="100%" value={name} onChange={setName} disabled={lock} />
        </div>
        <Stack gap={8}>
          <FieldLabel>성별</FieldLabel>
          <RadioGroup size="medium" value={sex} onValueChange={setSex} disabled={lock} options={[{ value: 'm', label: '남' }, { value: 'f', label: '여' }]} aria-label="성별" />
        </Stack>
        <div data-f="birth">
          <DatePicker showCalendar={false} mode="date" size="medium" label="생년월일" showLabel importance="required" value={birth} onChange={setBirth} width="100%" style={{ width: '100%' }} disabled={lock} today="2026.12.12" />
        </div>
        <TextField size="medium" label="휴대폰" showLabel placeholder="'-' 없이 입력" width="100%" value={phone} onChange={setPhone} disabled={lock} />
        <Stack gap={8}>
          <FieldLabel>가입 구분</FieldLabel>
          <RadioGroup size="medium" value={join} onValueChange={setJoin} disabled={lock} options={[{ value: 'new', label: '신규 가입' }, { value: 'mnp', label: '번호 이동' }]} aria-label="가입 구분" />
        </Stack>
        {join === 'mnp' ? (
          <div data-f="carrier">
            <Select size="medium" label="이전 통신사" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['A 통신', 'B 통신', '알뜰폰']} width="100%" showScrollbar={false} value={carrier} onChange={setCarrier} disabled={lock} />
          </div>
        ) : null}
      </div>
    ),
    plan: (
      <div style={grid2}>
        <div data-f="plan">
          <Stack gap={8}>
            <FieldLabel req>요금제 선택</FieldLabel>
            <Row gap={8}>
              <div style={{ flex: '1 1 0', minWidth: 0 }}>
                <TextField size="medium" importance="required" aria-required="true" aria-label="요금제" placeholder="요금제 선택" width="100%" value={plan} onChange={setPlan} disabled={lock} />
              </div>
              {/* 사이드 패널(sidepanel_search 등)에서 고른 값을 담는 자리: 이 예시는 패널 대신 누를 때마다 다음 요금제를 담는다 */}
              <Button appearance="base" size="medium" label="선택" showLeadingIcon leadingIcon="line/side-panel" disabled={lock} onClick={() => setPlan(PLANS[(PLANS.indexOf(plan) + 1) % PLANS.length])} />
            </Row>
          </Stack>
        </div>
        <Select size="medium" label="약정" showLabel options={['24개월', '12개월', '무약정']} width="100%" showScrollbar={false} value={term} onChange={setTerm} disabled={lock} />
        <Stack gap={8}>
          <FieldLabel>월정액</FieldLabel>
          <Text size={16} weight={600}>
            {PLAN_FEE[plan] ?? '-'}
          </Text>
        </Stack>
        <Stack gap={8}>
          <FieldLabel>단말</FieldLabel>
          <Checkbox size="medium" label="단말 함께 구매" selection={device ? 'checked' : 'unchecked'} onSelectionChange={(s) => setDevice(s === 'checked')} disabled={lock} />
        </Stack>
      </div>
    ),
    addon: (
      <Row gap={24} wrap>
        <Checkbox size="medium" label="데이터 안심 옵션" selection={safe ? 'checked' : 'unchecked'} onSelectionChange={(s) => setSafe(s === 'checked')} disabled={lock} />
        <Checkbox size="medium" label="통화 연결음" selection={ring ? 'checked' : 'unchecked'} onSelectionChange={(s) => setRing(s === 'checked')} disabled={lock} />
      </Row>
    ),
    device: (
      <div style={grid2}>
        <div data-f="model">
          <Select size="medium" label="단말 모델" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['5G 단말 A', '5G 단말 B', 'LTE 단말 C']} width="100%" showScrollbar={false} value={model} onChange={setModel} disabled={lock} />
        </div>
        <Select size="medium" label="할부 개월" showLabel options={['24개월', '36개월', '일시불']} width="100%" showScrollbar={false} value={inst} onChange={setInst} disabled={lock} />
      </div>
    ),
    pay: (
      <div style={grid2}>
        <div data-f="pay">
          <Select size="medium" label="결제수단" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['계좌이체', '신용카드', '지로']} width="100%" showScrollbar={false} value={pay} onChange={setPay} disabled={lock} />
        </div>
        <Select size="medium" label="청구서 수령" showLabel options={['모바일 청구서', '이메일', '우편']} width="100%" showScrollbar={false} value={bill} onChange={setBill} disabled={lock} />
      </div>
    ),
    lines: (
      // 반복 그룹: 최소 1건(묶음 1개만 남으면 삭제 비활성) · 최대 3개(이르면 추가 비활성)
      <Stack gap={12}>
        {lines.map((l, i) => (
          <Card key={l.id} tone="faint" pad={12}>
            <Stack gap={12}>
              <Row gap={8}>
                <Text size={14} weight={600}>
                  회선 {i + 1}
                </Text>
                <Grow />
                <Button type="text" appearance="base" label="삭제" showLeadingIcon leadingIcon="line/delete" disabled={lock || lines.length <= 1} onClick={() => setLines((ls) => ls.filter((x) => x.id !== l.id))} />
              </Row>
              <div style={grid2}>
                <div data-f={`line${l.id}`}>
                  <TextField size="medium" label="회선번호" showLabel importance="required" showRequired aria-required="true" placeholder="'-' 없이 입력" width="100%" value={l.no} onChange={(v) => setLine(l.id, { no: v })} disabled={lock} />
                </div>
                <Select size="medium" label="요금제" showLabel options={PLANS} width="100%" showScrollbar={false} value={l.plan} onChange={(v) => setLine(l.id, { plan: v })} disabled={lock} />
              </div>
            </Stack>
          </Card>
        ))}
        <Row gap={8}>
          <Button appearance="base" size="medium" label="추가" showLeadingIcon leadingIcon="line/plus" disabled={lock || lines.length >= MAX} onClick={addLine} />
          <Text size={12} tone="muted">
            {lines.length} / {MAX}개{lines.length >= MAX ? ' · 상한에 이르러 더 추가할 수 없습니다' : ''}
          </Text>
        </Row>
      </Stack>
    ),
    agree: (
      <Stack gap={12}>
        <div data-f="agree">
          <Checkbox size="medium" label="서비스 이용 약관 동의(필수)" aria-required="true" selection={agree ? 'checked' : 'unchecked'} onSelectionChange={(s) => setAgree(s === 'checked')} disabled={lock} />
        </div>
        <Checkbox size="medium" label="마케팅 정보 수신 동의(선택)" selection={mkt ? 'checked' : 'unchecked'} onSelectionChange={(s) => setMkt(s === 'checked')} disabled={lock} />
      </Stack>
    ),
  };

  return (
    <Stack gap={12}>
      <Card pad={0}>
        <div style={{ padding: `${tok('space-20')} ${tok('space-16')} 0`, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <Tabs type="anchor" size="small" items={groups.map((g) => ({ value: g.k, label: g.t }))} value={anchor.active} onValueChange={goGroup} aria-label="그룹 바로가기" />
        </div>
        <div ref={anchor.body} onScroll={anchor.onScroll} style={{ position: 'relative', height: w(11), overflowY: 'auto' }}>
          {groups.map((g) => {
            const isOpen = !!open[g.k];
            const miss = missIn(g.k);
            return (
              <section key={g.k} data-anchor={g.k} id={`group-${g.k}`}>
                <Accordion
                  type="basic"
                  size="large"
                  title={`${g.t}${g.note ?? ''}`}
                  showBadge={g.req}
                  badgeLabel={!isOpen && miss ? `필수 · 미충족 ${miss}` : '필수'}
                  listState={isOpen ? 'expanded' : 'collapsed'}
                  onListStateChange={(s) => toggle(g.k, s === 'expanded')}
                  width="100%"
                >
                  {fields[g.k]}
                </Accordion>
              </section>
            );
          })}
        </div>
        <Bar pad={10}>
          <Pair k="가입 상담" v="0000-0000" />
          <Row gap={8} style={{ marginLeft: 'auto' }}>
            <Button appearance="base" size="medium" label="고객인증" />
            <Button appearance="base" size="medium" label="적격심사" />
          </Row>
        </Bar>
      </Card>
      {/* 레이아웃 CTA 자리: 그룹형은 노출된 필수 항목을 다 채워야 제출이 켜진다. 미충족 목록을 누르면 그 필드로 이동(접힌 그룹은 펼침) */}
      <Card pad={12} tone="faint">
        <Row gap={12} align="flex-start">
          <Stack gap={8} style={{ flex: '1 1 0' }}>
            {phase === 'done' ? (
              <AllDone>접수완료 · 접수번호 2026-1212-0001 (입력은 잠기고 그룹 헤더 · 바로가기는 계속 쓸 수 있습니다)</AllDone>
            ) : unmet.length ? (
              <>
                <Text size={14} weight={500}>
                  미충족{' '}
                  <Text size={14} weight={600} tone="danger">
                    {unmet.length}
                  </Text>
                  건 · 누르면 해당 필드로 이동
                </Text>
                <Row gap={16} wrap>
                  {unmet.map((r) => (
                    <MissButton key={r.k} label={r.label} onClick={() => jump(r.k, r.g)} />
                  ))}
                </Row>
              </>
            ) : (
              <AllDone>제출 가능 · 필수 항목을 모두 입력했습니다.</AllDone>
            )}
          </Stack>
          {phase === 'done' ? null : <Button appearance="primary" size="medium" label={phase === 'sending' ? '제출 중…' : '제출'} disabled={!!unmet.length || lock} aria-busy={phase === 'sending' || undefined} onClick={submit} />}
        </Row>
      </Card>
    </Stack>
  );
}

// ---------- form_input_transfer ----------

const OWNED: [string, string][] = [
  ['010-1234-5678', '5G 프리미엄'],
  ['010-2345-6789', 'LTE 세이브'],
  ['010-3456-7890', '5G 베이직'],
  ['010-4567-8901', '5G 슬림'],
  ['010-5678-9012', 'LTE 데이터'],
];
const PUT_MAX = 3;

function TransferDemo() {
  const later = useLater();
  const [q, setQ] = useState('');
  const [applied, setApplied] = useState('');
  const [fromSel, setFromSel] = useState<string[]>([]);
  const [to, setTo] = useState<{ no: string; role: string }[]>([]);
  const [toSel, setToSel] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ t: string; tone: 'muted' | 'danger' | 'brand' }>({ t: '', tone: 'muted' });
  const [tried, setTried] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const lock = phase !== 'idle';

  const inTo = (no: string) => to.some((x) => x.no === no);
  const shown = OWNED.filter(([no]) => no.replace(/-/g, '').includes(applied.replace(/-/g, '')));
  const room = PUT_MAX - to.length;
  const flip = (list: string[], k: string) => (list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);

  const put = () => {
    if (fromSel.length > room) {
      setMsg({ t: `최대 ${PUT_MAX}개까지 담을 수 있습니다. ${room}개만 더 담을 수 있어 담지 않았습니다.`, tone: 'danger' });
      return;
    }
    // 담는 쪽 순서대로 담기는 쪽 맨 아래에 붙인다
    const add = OWNED.filter(([no]) => fromSel.includes(no)).map(([no]) => ({ no, role: '' }));
    setTo((t) => [...t, ...add]);
    setFromSel([]);
    setMsg({ t: `${add.length}개 항목을 담았습니다.`, tone: 'muted' });
  };
  const pull = () => {
    setTo((t) => t.filter((x) => !toSel.includes(x.no)));
    setMsg({ t: `${toSel.length}개 항목을 뺐습니다. 넣은 결합 역할도 함께 지웠습니다.`, tone: 'muted' });
    setToSel([]);
  };
  const roleMiss = to.filter((x) => !x.role).length;
  const ready = to.length >= 1 && roleMiss === 0;
  const submit = () => {
    setTried(true);
    if (!ready) return;
    setPhase('sending');
    later(() => setPhase('done'), 900);
  };

  const side = (head: string, body: ReactNode, grow = 1) => (
    <Card pad={0} style={{ flex: `${grow} 1 0`, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
      <Bar top={false} bottom pad={10} style={{ background: tok('color-bg-neutral-faint') }}>
        <Text size={12} weight={600} tone="muted">
          {head}
        </Text>
      </Bar>
      {body}
    </Card>
  );
  const listH = w(6);

  return (
    <Stack gap={16}>
      <Stack gap={20}>
        <div style={{ display: 'flex' }}>
          <FieldLabel req>결합 회선</FieldLabel>
        </div>
        <Row gap={16} align="stretch">
          {side(
            `보유 회선 ${shown.length}건`,
            <>
              <Row gap={8} wrap style={{ padding: tok('space-8'), borderBottom: line }}>
                <div style={{ flex: `1 1 ${w(4)}`, minWidth: w(4) }}>
                  <SearchField size="medium" placeholder="회선번호 입력" width="100%" value={q} onChange={setQ} onSearch={(v) => setApplied(v.trim())} disabled={lock} />
                </div>
                <Row gap={12} style={{ flexShrink: 0, marginLeft: 'auto' }}>
                  <Button
                    type="text"
                    appearance="base"
                    label="초기화"
                    showLeadingIcon
                    leadingIcon="line/retry"
                    disabled={lock}
                    onClick={() => {
                      setQ('');
                      setApplied('');
                    }}
                  />
                  <Button appearance="base" size="medium" label="상세조회" disabled={lock} />
                </Row>
              </Row>
              <div style={{ height: listH, overflowY: 'auto' }}>
                {shown.length ? (
                  <LiveGrid
                    label="보유 회선"
                    check
                    cols={['회선번호', '요금제']}
                    widths={['max-content', 'minmax(max-content, 1fr)']}
                    rows={shown.map(([no, plan]) => ({ key: no, cells: [no, plan], sel: fromSel.includes(no), off: lock || inTo(no) }))}
                    onToggle={(k) => setFromSel((s) => flip(s, k))}
                    onToggleAll={(on) => setFromSel((s) => (on ? [...new Set([...s, ...shown.filter(([no]) => !inTo(no)).map(([no]) => no)])] : s.filter((k) => !shown.some(([no]) => no === k))))}
                  />
                ) : (
                  <Empty>검색 결과가 없습니다.</Empty>
                )}
              </div>
            </>,
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8'), alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Button type="icon" appearance="base" size="medium" icon="line/chevron-right" label="선택 항목 담기" disabled={lock || !fromSel.length || room <= 0} onClick={put} />
            <Button type="icon" appearance="base" size="medium" icon="line/chevron-left" label="선택 항목 빼기" disabled={lock || !toSel.length} onClick={pull} />
          </div>
          {side(
            `결합 회선 ${to.length}건 · 최대 ${PUT_MAX}개`,
            <div style={{ height: `calc(${listH} + ${tok('size-56')})`, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
              {to.length ? (
                <LiveGrid
                  label="결합 회선"
                  check
                  rowClick={false}
                  cols={['회선번호', '결합 역할']}
                  widths={['max-content']}
                  rows={to.map((x) => ({
                    key: x.no,
                    sel: toSel.includes(x.no),
                    off: lock,
                    cells: [
                      x.no,
                      <Select
                        size="medium"
                        importance="required"
                        aria-label={`${x.no} 결합 역할`}
                        placeholder="선택"
                        options={['대표 회선', '일반']}
                        value={x.role}
                        onChange={(v) => setTo((t) => t.map((y) => (y.no === x.no ? { ...y, role: v } : y)))}
                        invalid={tried && !x.role}
                        disabled={lock}
                        width="100%"
                        minWidth={0}
                        showScrollbar={false}
                      />,
                    ],
                  }))}
                  onToggle={(k) => setToSel((s) => flip(s, k))}
                  onToggleAll={(on) => setToSel(on ? to.map((x) => x.no) : [])}
                />
              ) : (
                <Empty>왼쪽 목록에서 항목을 골라 담아 주세요.</Empty>
              )}
            </div>,
            1.2,
          )}
        </Row>
        <Live tone={msg.tone}>{msg.t}</Live>
      </Stack>
      {/* 레이아웃 CTA 자리: 담은 항목과 결합 역할은 여기서 다른 입력과 함께 확정한다 (이 패턴 안에는 저장 버튼이 없다) */}
      <Card pad={12} tone="faint">
        <Row gap={12}>
          <Stack gap={4} style={{ flex: '1 1 0' }}>
            {phase === 'done' ? (
              <AllDone>{`제출했습니다 · 결합 회선 ${to.length}건`}</AllDone>
            ) : ready ? (
              <AllDone>제출 가능</AllDone>
            ) : (
              <Text size={14} tone={tried ? 'danger' : 'muted'}>
                {to.length === 0 ? '결합 회선을 1건 이상 담아 주세요.' : `결합 역할 미선택 ${roleMiss}건`}
              </Text>
            )}
          </Stack>
          {phase === 'done' ? null : <Button appearance="primary" size="medium" label={phase === 'sending' ? '제출 중…' : '제출'} disabled={!ready || lock} onClick={submit} />}
        </Row>
      </Card>
    </Stack>
  );
}

// ---------- form_preview ----------

const FEE: Record<string, number> = { '5G 프리미엄': 59000, '5G 베이직': 45000, 'LTE 세이브': 20000 };
const TERM_OFF: Record<string, number> = { 무약정: 0, '12개월': -3000, '24개월': -5000 };
const DEVICE_FEE: Record<string, number> = { 미구매: 0, '5G 단말 A (월 25,000)': 25000 };
const won = (n: number) => n.toLocaleString('ko-KR');

/** 실시간 프리뷰형: 입력이 바뀔 때마다 금액 · 요약 · 미충족을 갱신, 미충족 0건이면 제출 → 확인 → 처리 중 → 접수완료 */
function LivePreview() {
  const later = useLater();
  const root = useRef<HTMLDivElement>(null);
  const [kind, setKind] = useState('번호 이동(MNP)');
  const [name, setName] = useState('홍길동');
  const [plan, setPlan] = useState('LTE 세이브');
  const [term, setTerm] = useState('24개월');
  const [safe, setSafe] = useState(false);
  const [device, setDevice] = useState('미구매');
  const [pay, setPay] = useState('');
  const [agree, setAgree] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const [saved, setSaved] = useState('');
  const lock = phase !== 'idle';

  const rows: [string, number][] = [
    ['요금제', FEE[plan] ?? 0],
    ['부가서비스', safe ? 3000 : 0],
    ['약정할인', TERM_OFF[term] ?? 0],
    ['단말 월 할부금', DEVICE_FEE[device] ?? 0],
  ];
  const total = rows.reduce((s, [, v]) => s + v, 0);
  const miss = [
    { k: 'name', label: '고객명 미입력', ok: !!name.trim() },
    { k: 'pay', label: '결제수단 미입력', ok: !!pay },
    { k: 'agree', label: '약정 · 동의 미완료', ok: agree },
  ].filter((m) => !m.ok);
  const goField = (k: string) => {
    const el = focusField(root.current, k);
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  const sect: CSSProperties = { padding: `${tok('space-12')} ${tok('space-16')}`, borderBottom: line };
  const ok = () => {
    setConfirm(false);
    setPhase('sending');
    later(() => setPhase('done'), 1200);
  };

  return (
    <div ref={root} style={{ position: 'relative' }}>
      <Row gap={16} align="stretch" wrap>
        <Card pad={0} style={{ flex: `1 1 ${w(9)}`, display: 'flex', flexDirection: 'column' }}>
          <Bar top={false} bottom>
            <Text size={16} weight={600}>
              신규 가입 신청
            </Text>
            <Grow />
            <Live>{saved}</Live>
          </Bar>
          <div style={{ ...grid2, padding: tok('space-16') }}>
            <Select size="medium" label="가입유형" showLabel options={['신규 가입', '번호 이동(MNP)', '기기 변경']} width="100%" showScrollbar={false} value={kind} onChange={setKind} disabled={lock} />
            <div data-f="name">
              <TextField size="medium" label="고객명" showLabel importance="required" showRequired aria-required="true" width="100%" value={name} onChange={setName} disabled={lock} />
            </div>
            <Select size="medium" label="요금제" showLabel options={Object.keys(FEE)} width="100%" showScrollbar={false} value={plan} onChange={setPlan} disabled={lock} />
            <Select size="medium" label="약정" showLabel options={Object.keys(TERM_OFF)} width="100%" showScrollbar={false} value={term} onChange={setTerm} disabled={lock} />
            <Select size="medium" label="단말" showLabel options={Object.keys(DEVICE_FEE)} width="100%" showScrollbar={false} value={device} onChange={setDevice} disabled={lock} />
            <div data-f="pay">
              <Select size="medium" label="결제수단" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['계좌이체', '신용카드']} width="100%" showScrollbar={false} value={pay} onChange={setPay} disabled={lock} />
            </div>
            <Stack gap={8}>
              <FieldLabel>부가서비스</FieldLabel>
              <Checkbox size="medium" label="데이터 안심 옵션 (월 3,000원)" selection={safe ? 'checked' : 'unchecked'} onSelectionChange={(s) => setSafe(s === 'checked')} disabled={lock} />
            </Stack>
            <Stack gap={8}>
              <FieldLabel req>약정 · 동의</FieldLabel>
              <div data-f="agree">
                <Checkbox size="medium" label="약관에 모두 동의" aria-required="true" selection={agree ? 'checked' : 'unchecked'} onSelectionChange={(s) => setAgree(s === 'checked')} disabled={lock} />
              </div>
            </Stack>
          </div>
        </Card>
        <Card pad={0} style={{ flex: `0 1 ${CARD_W}`, minWidth: w(8), display: 'flex', flexDirection: 'column' }}>
          <Bar top={false} bottom>
            <Text size={14} tone="brand">
              예상 월 청구액
            </Text>
            <Grow />
            <Text size={16} weight={600} tone="brand">
              {won(total)}원
            </Text>
          </Bar>
          <div style={{ flex: '1 1 auto' }}>
            {phase === 'done' ? (
              <div style={sect}>
                <Callout tone="success" title="접수완료" description="접수번호 2026-1212-0001" showClose={false} />
              </div>
            ) : null}
            <Stack gap={6} style={sect}>
              {rows.map(([k, v]) => (
                <Pair key={k} between k={k} v={won(v)} />
              ))}
            </Stack>
            <Stack gap={6} style={sect}>
              <Text size={12} weight={600} tone="faint">
                신청 요약
              </Text>
              <Pair between k="가입유형" v={kind} />
              <Pair between k="고객명" v={name.trim() || '-'} />
              <Pair between k="요금제" v={plan} />
              <Pair between k="약정" v={term} />
              <Pair between k="부가서비스" v={safe ? '데이터 안심 옵션' : '-'} />
              <Pair between k="단말" v={device} />
              <Pair between k="결제수단" v={pay || '-'} />
            </Stack>
            <Stack gap={8} style={{ padding: `${tok('space-12')} ${tok('space-16')}` }}>
              <Text size={12} weight={600} tone="faint">
                제출 전 확인
              </Text>
              {miss.length ? miss.map((m) => <MissButton key={m.k} label={m.label} onClick={() => goField(m.k)} />) : <AllDone>필수 항목을 모두 입력했습니다.</AllDone>}
            </Stack>
          </div>
          <Bar pad={10}>
            {phase === 'done' ? null : phase === 'sending' ? (
              <Live>접수 처리 중…</Live>
            ) : miss.length ? (
              <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
                미충족{' '}
                <Text size={14} weight={600} tone="danger">
                  {miss.length}
                </Text>
                건
              </Text>
            ) : (
              <Text size={14} weight={600} style={{ whiteSpace: 'nowrap' }}>
                제출 가능
              </Text>
            )}
            <Row gap={8} style={{ marginLeft: 'auto' }}>
              <Button appearance="base" size="medium" label="예상청구서" />
              {phase === 'done' ? null : (
                <>
                  <Button appearance="base" size="medium" label="임시저장" disabled={lock} onClick={() => setSaved('임시저장했습니다.')} />
                  <Button appearance="primary" size="medium" label="제출" disabled={!!miss.length || lock} aria-busy={phase === 'sending' || undefined} onClick={() => setConfirm(true)} />
                </>
              )}
            </Row>
          </Bar>
        </Card>
      </Row>
      {confirm ? (
        // 제출 확인 팝업: 예시 틀 안에만 딤을 깐다
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: tok('color-bg-backdrop'), borderRadius: tok('radius-8') }}>
          <Dialog title="제출 확인" message={'입력한 내용으로 가입 신청을 제출할까요?\n제출하면 입력을 고칠 수 없습니다.'} secondaryLabel="취소" primaryLabel="제출" onSecondary={() => setConfirm(false)} onClose={() => setConfirm(false)} onPrimary={ok} />
        </div>
      ) : null}
    </div>
  );
}

/** 처리 결과형: 송신 → 처리 중(스켈레톤) → 결과(처리 가능 · 불가), 송신 뒤 입력을 바꾸면 변경 안내 + 주 동작 비활성 */
function ResultPreview() {
  const later = useLater();
  const root = useRef<HTMLDivElement>(null);
  const [name, setName] = useState('홍길동');
  const [plan, setPlan] = useState('');
  const [tried, setTried] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'ok' | 'ng'>('idle');
  const [sent, setSent] = useState('');
  const [note, setNote] = useState('');
  const key = `${name}|${plan}`;
  const changed = (phase === 'ok' || phase === 'ng') && key !== sent;
  const errs = { rname: name.trim() ? '' : '고객명을 입력해 주세요.', rplan: plan ? '' : '변경 요금제를 선택해 주세요.' };
  const send = () => {
    setTried(true);
    const first = (Object.keys(errs) as (keyof typeof errs)[]).find((k) => errs[k]);
    if (first) {
      focusField(root.current, first);
      return;
    }
    setNote('');
    setSent(key);
    setPhase('loading');
    // 'LTE 세이브'는 약정 중이라 처리 불가로 흉내 낸다
    later(() => setPhase(plan === 'LTE 세이브' ? 'ng' : 'ok'), 1000);
  };
  const resultRow = (k: string, v: string, detail?: boolean) => (
    <>
      <TableHeader label={k} showSecondLabel={false} showRequired={false} width="100%" />
      <TableCell width="100%">
        <Row gap={8} justify="space-between" style={{ width: '100%' }}>
          <TableCellText text={v} style={{ width: 'auto' }} />
          {detail ? <Button type="text" appearance="base" label="상세" onClick={() => setNote(`${k} 상세를 엽니다 (이 예시에서는 열지 않습니다).`)} /> : null}
        </Row>
      </TableCell>
    </>
  );
  const done = phase === 'ok' || phase === 'ng';
  return (
    <div ref={root}>
      <Row gap={16} align="stretch" wrap>
        <Card pad={0} style={{ flex: `0 1 ${CARD_W}`, minWidth: w(8) }}>
          <Bar top={false} bottom>
            <Text size={16} weight={600}>
              요금제 변경 입력
            </Text>
            <Grow />
            <Button appearance="primary" size="medium" label={phase === 'loading' ? '송신 중…' : '송신'} disabled={phase === 'loading'} onClick={send} />
          </Bar>
          <Stack gap={20} style={{ padding: tok('space-16') }}>
            <div data-f="rname">
              <TextField size="large" label="고객명" showLabel importance="required" showRequired aria-required="true" width="100%" value={name} onChange={setName} invalid={tried && !!errs.rname} showHelperText={tried && !!errs.rname} helperText={errs.rname} disabled={phase === 'loading'} />
            </div>
            <div data-f="rplan">
              <Select size="large" label="변경 요금제" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={PLANS} width="100%" showScrollbar={false} value={plan} onChange={setPlan} invalid={tried && !!errs.rplan} showHelperText={tried && !!errs.rplan} helperText={errs.rplan} disabled={phase === 'loading'} />
            </div>
          </Stack>
        </Card>
        <Card pad={0} style={{ flex: `1 1 ${w(9)}`, maxWidth: w(14), display: 'flex', flexDirection: 'column' }}>
          <Bar top={false} bottom style={{ justifyContent: 'flex-end' }}>
            <Live>{note}</Live>
            <Grow />
            <Button appearance="secondary" size="medium" label="강제 처리" disabled={phase !== 'ng' || changed} onClick={() => setNote('강제 처리 확인 팝업을 엽니다 (이 예시에서는 열지 않습니다).')} />
            <Button appearance="primary" size="medium" label="승인요청" showTrailingIcon trailingIcon="line/side-panel" disabled={phase !== 'ok' || changed} onClick={() => setNote('승인요청 사이드 패널을 엽니다 (이 예시에서는 열지 않습니다).')} />
          </Bar>
          <div aria-live="polite" style={{ flex: '1 1 auto', display: 'flex', flexDirection: 'column', minHeight: w(5) }}>
            {phase === 'idle' ? (
              <Empty>정보를 입력하고 송신하면 처리 결과가 표시됩니다.</Empty>
            ) : phase === 'loading' ? (
              <Stack gap={16} style={{ padding: tok('space-16') }}>
                <Skeleton width="100%" height={tok('size-56')} />
                <Skeleton width="60%" />
                <Skeleton width="40%" />
              </Stack>
            ) : (
              <Stack gap={32} style={{ padding: `${tok('space-16')} ${tok('space-16')} ${tok('space-20')}` }}>
                <Stack gap={12}>
                  {changed ? <Callout tone="attention" title="입력값이 변경되었습니다." description="다시 송신해 주세요." showClose={false} /> : null}
                  {phase === 'ok' ? <Callout tone="success" title="처리 가능" description="승인요청을 진행할 수 있습니다." showClose={false} /> : <Callout tone="danger" title="처리 불가" description="약정 기간 중에는 이 요금제로 바꿀 수 없습니다. 강제 처리로 진행할 수 있습니다." showClose={false} />}
                </Stack>
                <div style={{ display: 'grid', gridTemplateColumns: `${w(3)} minmax(0, 1fr)` }}>
                  {resultRow('처리일', '2026.12.12')}
                  {resultRow('변경 요금제', done ? sent.split('|')[1] : '-', true)}
                  {resultRow('기존 요금제', '5G 베이직', true)}
                </div>
              </Stack>
            )}
          </div>
        </Card>
      </Row>
    </div>
  );
}

// ---------- 탭 ----------

const ANCHOR_LABELS = ['고객 정보', '상품 · 요금제', '부가서비스', '단말 · 할부', '결제 · 청구', '함께 가입 회선', '약정 · 동의'];
const ANCHOR_BODY: [string, string][][] = [
  [['고객명', '홍길동'], ['생년월일', '1990.08.12'], ['휴대폰', '010-1234-5678'], ['주소', '서울시 중구 세종대로 00']],
  [['요금제', '5G 프리미엄'], ['약정', '24개월'], ['월정액', '59,000원']],
  [['데이터 안심 옵션', '신청'], ['통화 연결음', '미신청']],
  [['단말 모델', '5G 단말 A'], ['할부 개월', '24개월'], ['월 할부금', '25,000원'], ['출고가', '1,200,000원']],
  [['결제수단', '계좌이체'], ['청구서 수령', '모바일 청구서']],
  [['회선 1', '010-2345-6789 · 5G 베이직'], ['회선 2', '010-3456-7890 · LTE 세이브']],
  [['서비스 이용 약관', '동의'], ['개인정보 수집 · 이용', '동의'], ['마케팅 정보 수신', '미동의']],
];

function AnchorDemo() {
  const keys = ANCHOR_LABELS.map((_, i) => String(i));
  const a = useAnchor(keys);
  return (
    <Card pad={0}>
      <div style={{ borderBottom: line, overflowX: 'auto', scrollbarWidth: 'none', padding: `0 ${tok('space-16')}` }}>
        <div style={{ width: 'max-content' }}>
          <Tabs type="anchor" size="small" items={tabs(ANCHOR_LABELS)} value={a.active} onValueChange={a.go} aria-label="섹션 바로가기" />
        </div>
      </div>
      <div ref={a.body} onScroll={a.onScroll} style={{ position: 'relative', height: w(10), overflowY: 'auto' }}>
        {ANCHOR_LABELS.map((label, i) => (
          <section key={label} data-anchor={String(i)} aria-label={label} style={{ padding: `${tok('space-20')} ${tok('space-16')}`, borderBottom: i < ANCHOR_LABELS.length - 1 ? line : undefined }}>
            <Stack gap={12}>
              <Text size={16} weight={600}>
                {label}
              </Text>
              <div style={grid2}>
                {ANCHOR_BODY[i].map(([k, v]) => (
                  <DataItem key={k} k={k} v={v} dir="column" />
                ))}
              </div>
              <Slot h={i % 2 ? 'medium' : 'large'}>{label} 입력 영역</Slot>
            </Stack>
          </section>
        ))}
      </div>
    </Card>
  );
}

const BILLS: GRow[] = ['2026.11', '2026.10', '2026.09', '2026.08', '2026.07', '2026.06', '2026.05', '2026.04'].map((m, i) => ({ key: m, cells: [m, `${won(54000 + (i % 3) * 1500)}원`, i === 0 ? '미납' : '납부 완료'] }));
const HISTORY: [string, string][] = [
  ['2026.12.02', '요금제 변경 · LTE 세이브 → 5G 프리미엄'],
  ['2026.11.18', '부가서비스 신청 · 데이터 안심 옵션'],
  ['2026.10.30', '청구지 주소 변경'],
  ['2026.09.12', '단말 할부 개시 · 24개월'],
  ['2026.08.01', '결합 할인 적용 · 가족 결합'],
  ['2026.06.21', '명의 정보 확인'],
  ['2026.04.15', '로밍 요금제 신청 · 7일'],
  ['2026.03.02', '청구서 수령 방법 변경 · 모바일'],
  ['2026.01.09', '번호 이동 개통'],
];

function ContentTabsDemo() {
  const labels = ['기본정보', '청구', '이력'];
  const [sel, setSel] = useState('0');
  const i = Number(sel);
  const body: ReactNode[] = [
    <div style={grid2}>
      {[
        ['고객명', '홍길동'],
        ['고객번호', '1000-2345'],
        ['고객 유형', '개인'],
        ['가입일', '2019.03.02'],
        ['연락처', '010-****-5678'],
        ['이메일', 'hong***@example.com'],
        ['주소', '서울시 중구 세종대로 00'],
        ['고객 등급', '골드'],
      ].map(([k, v]) => (
        <DataItem key={k} k={k} v={v} dir="column" />
      ))}
    </div>,
    <LiveGrid label="청구 내역" cols={['청구월', '청구액', '납부 상태']} rows={BILLS} />,
    <Stack gap={0}>
      {HISTORY.map(([d, t]) => (
        <Row key={d} gap={16} style={{ padding: `${tok('space-10')} 0`, borderBottom: line }}>
          <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
            {d}
          </Text>
          <Text size={14}>{t}</Text>
        </Row>
      ))}
    </Stack>,
  ];
  const heads = ['2026.12.12 기준 고객 기본정보', '최근 8개월 청구 · 미납 1건', '최근 1년 변경 이력 9건'];
  return (
    <Stack gap={12}>
      <Text size={14} tone="muted">
        보고 있는 대상: 홍길동 (고객번호 1000-2345) · 탭을 바꿔도 대상은 그대로입니다
      </Text>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <Tabs type="contained" size="medium" items={tabs(labels)} value={sel} onValueChange={setSel} aria-label="고객 정보 나눠 보기" />
        {/* key로 탭마다 패널을 새로 그려 스크롤이 처음 위치에서 시작한다 */}
        <div key={sel} role="tabpanel" aria-label={labels[i]}>
          <Card style={{ borderTop: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0, display: 'flex', flexDirection: 'column', gap: tok('space-12'), height: w(8) }}>
            <Row gap={8}>
              <Text size={16} weight={600}>
                {labels[i]}
              </Text>
              <Text size={12} tone="muted">
                {heads[i]}
              </Text>
            </Row>
            <div style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto' }}>{body[i]}</div>
          </Card>
        </div>
      </div>
    </Stack>
  );
}

const PAGE_LABELS = ['상품', '부가서비스', '할인', '청구'];
const PERIODS: Record<string, number[]> = { '최근 1개월': [42, 8, 3, 0], '최근 3개월': [57, 11, 5, 2], '최근 6개월': [88, 15, 6, 4] };
const PAGE_COLS = [
  ['상품명', '상태', '가입일'],
  ['서비스명', '월 요금', '신청일'],
  ['할인명', '할인액', '종료일'],
  ['청구월', '청구액', '납부 상태'],
];
const pageRow = (tab: number, i: number): string[] => {
  const d = `2026.${String(12 - (i % 11)).padStart(2, '0')}.${String(1 + ((i * 7) % 27)).padStart(2, '0')}`;
  if (tab === 0) return [['5G 프리미엄', '5G 베이직', 'LTE 세이브', '인터넷 500M', 'IPTV 베이직'][i % 5], i % 4 ? '사용중' : '정지', d];
  if (tab === 1) return [['데이터 안심 옵션', '통화 연결음', '로밍 7일', '보험 플러스'][i % 4], `${won(1000 + (i % 4) * 1500)}원`, d];
  if (tab === 2) return [['가족 결합', '선택 약정', '장기 고객'][i % 3], `${won(3000 + (i % 3) * 2000)}원`, d];
  return [`2026.${String(11 - (i % 11)).padStart(2, '0')}`, `${won(54000 + (i % 3) * 1500)}원`, i === 0 ? '미납' : '납부 완료'];
};

function PageTabsDemo() {
  const later = useLater();
  const [period, setPeriod] = useState('최근 1개월');
  const [appliedPeriod, setAppliedPeriod] = useState('최근 1개월');
  const [sel, setSel] = useState('0');
  const [loading, setLoading] = useState(false);
  const counts = PERIODS[appliedPeriod];
  const i = Number(sel);
  const n = counts[i];
  const query = () => {
    setLoading(true);
    // 다시 조회하면 모든 탭의 건수를 함께 갱신하고, 고른 탭은 그대로 둔다
    later(() => {
      setAppliedPeriod(period);
      setLoading(false);
    }, 600);
  };
  const items = PAGE_LABELS.map((label, k) => ({ value: String(k), label, count: loading ? '…' : counts[k] }));
  const shown = Math.min(n, 5);
  return (
    <Stack gap={12}>
      <Card tone="faint" pad={12}>
        <Row gap={12} align="flex-end">
          <Select size="medium" label="조회 기간" showLabel options={Object.keys(PERIODS)} width={w(5)} showScrollbar={false} value={period} onChange={setPeriod} />
          <Button appearance="primary" size="medium" label="조회" disabled={loading} onClick={query} />
          <Text size={12} tone="muted" style={{ marginLeft: 'auto' }}>
            적용된 조회조건: {appliedPeriod}
          </Text>
        </Row>
      </Card>
      <div style={{ alignSelf: 'flex-start' }}>
        <Tabs type="underline" size="large" showCount items={items} value={sel} onValueChange={setSel} aria-label="조회 결과 묶음" />
      </div>
      <div role="tabpanel" aria-label={`${PAGE_LABELS[i]} 컨텐트 모듈`}>
      <Card pad={0}>
        <Bar top={false} bottom pad={10}>
          <Text size={14} weight={600}>
            {PAGE_LABELS[i]}
          </Text>
          <Text size={14} tone="muted">
            총 {loading ? '…' : n}건
          </Text>
        </Bar>
        <div style={{ minHeight: w(6), display: 'flex', flexDirection: 'column' }}>
          {loading ? (
            <Stack gap={12} style={{ padding: tok('space-16') }}>
              <Skeleton width="100%" />
              <Skeleton width="100%" />
              <Skeleton width="70%" />
            </Stack>
          ) : n === 0 ? (
            <Empty>조회 결과가 없습니다.</Empty>
          ) : (
            <>
              <LiveGrid label={`${PAGE_LABELS[i]} 목록`} cols={PAGE_COLS[i]} rows={Array.from({ length: shown }, (_, r) => ({ key: String(r), cells: pageRow(i, r) }))} />
              {n > shown ? (
                <Bar top={false} pad={10}>
                  <Text size={12} tone="muted">
                    외 {n - shown}건 (페이지 넘김은 컨텐트 모듈의 상태바 몫)
                  </Text>
                </Bar>
              ) : null}
            </>
          )}
        </div>
      </Card>
      </div>
    </Stack>
  );
}

// ---------- sidepanel_search ----------

const CUSTS: GRow[] = [
  { key: '홍*동', cells: ['홍*동', '개인', '2019.03.02'] },
  { key: '홍*순', cells: ['홍*순', '개인', '2021.11.15'] },
  { key: '홍*기업', cells: ['홍*기업', '법인', '2016.06.30'] },
  { key: '홍*민', cells: ['홍*민', '개인', '2023.01.09'], off: true },
  { key: '홍*희', cells: ['홍*희', '개인', '2024.07.21'] },
];
const CONTRACTS: [string, string, string][] = [
  ['C-1001', '사용중', '5G'],
  ['C-1002', '사용중', '인터넷'],
  ['C-1003', '정지', 'IPTV'],
  ['C-1004', '해지', 'LTE'],
  ['C-1005', '사용중', '로밍'],
];

function SidePanelSearchDemo() {
  const later = useLater();
  const [panel, setPanel] = useState(true);
  const [multi, setMulti] = useState('single');
  const [step, setStep] = useState(1);
  const [cond, setCond] = useState('');
  const [condBad, setCondBad] = useState(false);
  const [searched, setSearched] = useState<{ v: string; found: boolean } | null>(null);
  const [cust, setCust] = useState<string | null>(null);
  const [picks, setPicks] = useState<string[]>([]);
  const [applied, setApplied] = useState<{ cust: string; list: string[] } | null>(null);
  const [loading, setLoading] = useState(false);
  const isMulti = multi === 'multi';

  const search = () => {
    const v = cond.trim();
    if (!v) {
      setCondBad(true);
      return;
    }
    setCondBad(false);
    // 앞 단계를 바꾸면 뒤 단계 선택을 비운다
    setCust(null);
    setPicks([]);
    if (v.replace(/-/g, '') === '01000000000') {
      setSearched({ v, found: false });
      setStep(1);
    } else {
      setSearched({ v, found: true });
      setStep(2);
    }
  };
  const pickCust = (k: string) => {
    setCust(k);
    setPicks([]);
    setStep(3);
  };
  const apply = (list: string[]) => {
    if (!cust) return;
    setApplied({ cust, list });
    setPanel(false);
    setLoading(true);
    later(() => setLoading(false), 800);
  };
  const reset = () => {
    setCond('');
    setCondBad(false);
    setSearched(null);
    setCust(null);
    setPicks([]);
    setStep(1);
  };
  const flip = (k: string) => setPicks((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const contractRows: GRow[] = CONTRACTS.map(([no, st, prod]) => ({ key: no, cells: [no, st, prod], off: st === '해지', sel: picks.includes(no) }));
  const usable = contractRows.filter((r) => !r.off).map((r) => r.key);

  /** 단계 한 칸: 진행 중이면 펼침, 마친 단계는 접고 고른 값을 헤더 오른쪽에(눌러 다시 펼침), 아직 열 수 없는 단계는 비활성 */
  const stepBox = (n: number, title: string, canOpen: boolean, value: string | undefined, body: ReactNode) => (
    <Accordion
      type="basic"
      size="medium"
      title={`${n}. ${title}`}
      listState={step === n ? 'expanded' : 'collapsed'}
      onListStateChange={(s) => s === 'expanded' && setStep(n)}
      state={step === n || canOpen ? 'default' : 'disabled'}
      showBadge={step !== n && !!value}
      badgeLabel={value}
      width="100%"
    >
      {body}
    </Accordion>
  );

  const fieldValue = applied ? (applied.list.length > 1 ? `${applied.cust} · 계약 ${applied.list.length}건` : `${applied.cust} · ${applied.list[0]}`) : '';

  return (
    <div style={{ position: 'relative', height: w(14), overflow: 'hidden', borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint') }}>
      {/* 기준 화면: 조회조건(search_assist의 대상 필드) + 컨텐트 */}
      <Stack gap={16} style={{ padding: tok('space-16') }}>
        <Card pad={12}>
          <Row gap={12} wrap>
            <FieldLabel req>계약</FieldLabel>
            <div style={{ flex: `0 1 ${w(7)}`, minWidth: w(5) }}>
              <TextField size="medium" readOnly aria-label="계약" placeholder="계약을 선택해 주세요" width="100%" value={fieldValue} showClear={false} />
            </div>
            <Button appearance="base" size="medium" label="선택" showLeadingIcon leadingIcon="line/side-panel" onClick={() => setPanel(true)} />
            <Row gap={8} style={{ marginLeft: tok('space-16') }}>
              <Text size={12} tone="muted">
                선택 방식
              </Text>
              <RadioGroup
                size="medium"
                value={multi}
                onValueChange={(v) => {
                  setMulti(v);
                  setPicks([]);
                }}
                options={[
                  { value: 'single', label: '단건' },
                  { value: 'multi', label: '다건' },
                ]}
                aria-label="선택 방식"
              />
            </Row>
          </Row>
        </Card>
        <Card pad={16} style={{ minHeight: w(6), maxWidth: `calc(100% - ${tok('side-panel-size-width')} - ${tok('space-16')})` }}>
          {loading ? (
            <Stack gap={12}>
              <Skeleton width="50%" />
              <Skeleton width="100%" />
              <Skeleton width="80%" />
            </Stack>
          ) : applied ? (
            <Stack gap={12}>
              <Text size={16} weight={600}>
                {applied.cust} 고객 · 계약 {applied.list.length}건
              </Text>
              {applied.list.map((no) => {
                const c = CONTRACTS.find(([x]) => x === no);
                return (
                  <Row key={no} gap={24}>
                    <DataItem k="계약번호" v={no} />
                    <DataItem k="상태" v={c?.[1] ?? '-'} />
                    <DataItem k="상품" v={c?.[2] ?? '-'} />
                  </Row>
                );
              })}
            </Stack>
          ) : (
            <Empty>계약을 선택하면 내용을 불러옵니다.</Empty>
          )}
        </Card>
      </Stack>
      {panel ? (
        <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, display: 'flex' }}>
          <SidePanel
            title="계약 선택"
            onClose={() => setPanel(false)}
            content={
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {stepBox(
                  1,
                  '조건 입력',
                  true,
                  searched?.found ? searched.v : undefined,
                  <Stack gap={12}>
                    <Row gap={8} align="flex-start">
                      <div style={{ flex: '1 1 0', minWidth: 0 }}>
                        <TextField
                          size="medium"
                          aria-label="전화번호"
                          placeholder="전화번호 입력"
                          width="100%"
                          value={cond}
                          onChange={setCond}
                          onKeyDown={(e) => e.key === 'Enter' && search()}
                          invalid={condBad}
                          showHelperText
                          helperText={condBad ? '전화번호를 입력해 주세요.' : '010-0000-0000을 넣으면 결과 없음'}
                        />
                      </div>
                      <Button appearance="base" size="medium" label="검색" onClick={search} />
                    </Row>
                    {searched && !searched.found ? <Empty pad="space-16">조건에 맞는 항목이 없습니다.</Empty> : null}
                  </Stack>,
                )}
                {stepBox(2, '고객 선택', !!searched?.found, cust ?? undefined, <LiveGrid label="고객 목록" cols={['고객명', '고객 유형', '가입일']} rows={CUSTS.map((r) => ({ ...r, sel: r.key === cust }))} onRow={pickCust} />)}
                {stepBox(
                  3,
                  '계약 선택',
                  !!cust,
                  isMulti && picks.length ? `계약 ${picks.length}건` : undefined,
                  isMulti ? (
                    <LiveGrid label="계약 목록" check cols={['계약번호', '상태', '상품']} rows={contractRows} onToggle={flip} onToggleAll={(on) => setPicks(on ? usable : [])} />
                  ) : (
                    <LiveGrid label="계약 목록" cols={['계약번호', '상태', '상품']} rows={contractRows} onRow={(k) => apply([k])} />
                  ),
                )}
              </div>
            }
            actions={
              <>
                <Button appearance="base" size="xlarge" label="초기화" style={{ flex: 1 }} onClick={reset} />
                {isMulti ? <Button appearance="primary" size="xlarge" label="조회" style={{ flex: 1 }} disabled={step !== 3 || !picks.length} onClick={() => apply(picks)} /> : null}
              </>
            }
          />
        </div>
      ) : null}
    </div>
  );
}

// ---------- 등록 ----------

export const overlay: Record<string, FC> = {
  form_input: () => (
    <Try hint="단순형은 빈 칸 그대로 [송신]을 눌러 칸 아래 오류를 보고, 그룹형은 바로가기 · 가입 구분(번호 이동) · 단말 함께 구매 · 회선 [추가]를 눌러 보며 필수를 다 채우면 [제출]이 켜집니다.">
      <Stack gap={32}>
        <Stack gap={12}>
          <Caption>단순형 · 송신은 항상 활성, 누르면 필수 미입력 칸에 오류 표시</Caption>
          <SimpleForm />
        </Stack>
        <Stack gap={12}>
          <Caption>그룹형 · 바로가기 ↔ 본문 스크롤, 조건부 그룹 · 필드, 반복 그룹(최대 3개), 미충족 목록 → 필드 이동</Caption>
          <GroupForm />
        </Stack>
      </Stack>
    </Try>
  ),
  form_input_transfer: () => (
    <Try hint="왼쪽에서 회선을 체크하고 › 로 담아 결합 역할을 고른 뒤, 오른쪽에서 체크해 ‹ 로 빼 보세요(최대 3개, 검색어를 넣고 Enter로 좁혀도 고른 것은 유지).">
      <TransferDemo />
    </Try>
  ),
  form_preview: () => (
    <Try hint="왼쪽 입력을 바꾸면 오른쪽 금액 · 신청 요약 · 제출 전 확인이 바로 바뀌고, 미충족을 모두 채운 뒤 [제출] → 확인하면 접수완료가 표시됩니다(아래 처리 결과형은 [송신] 후 요금제를 바꿔 보세요).">
      <Stack gap={32}>
        <Stack gap={12}>
          <Caption>실시간 프리뷰형 · 미충족 항목을 누르면 해당 입력으로 이동</Caption>
          <LivePreview />
        </Stack>
        <Stack gap={12}>
          <Caption>처리 결과형 · LTE 세이브는 처리 불가로 흉내 냄</Caption>
          <ResultPreview />
        </Stack>
      </Stack>
    </Try>
  ),
  tab_anchor: () => (
    <Try hint="탭을 누르면 아래 본문이 그 섹션으로 스크롤되고, 본문을 직접 스크롤하면 보이는 섹션의 탭이 선택됩니다.">
      <AnchorDemo />
    </Try>
  ),
  tab_content: () => (
    <Try hint="탭을 바꾸면 아래 패널 내용만 바뀌고 보고 있는 대상은 그대로이며, 패널 스크롤은 탭마다 처음 위치에서 시작합니다.">
      <ContentTabsDemo />
    </Try>
  ),
  tab_page: () => (
    <Try hint="탭을 눌러 컨텐트 모듈을 바꾸고(청구 0건은 결과 없음), 조회 기간을 바꿔 [조회]하면 고른 탭은 그대로 둔 채 모든 탭의 건수가 함께 바뀝니다.">
      <PageTabsDemo />
    </Try>
  ),
  sidepanel_search: () => (
    <Try hint="전화번호를 넣고 [검색](또는 Enter) → 고객 행 → 계약 행을 누르면 패널이 닫히며 조회조건에 담기고, 다건으로 바꾸면 계약을 체크해 [조회]로 확정합니다.">
      <SidePanelSearchDemo />
    </Try>
  ),
};
