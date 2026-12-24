// 등록 UI 패턴 동작 예시 · search (패턴 id → 직접 해보기). 틀과 규칙은 ./kit.tsx
// 모양 · 배치 · 예시 값은 상태 그림(previews/search.tsx)을 옮겨 쓰고, 스펙(동작 규칙 · UX 사용 규칙)의 동작을 화면 안 상태로 흉내 낸다.
// 조회조건(search_*): [조회]로 아래 '컨텐트'에 결과를 그린다. 상세검색(search_sub_*): 아래 표의 로우를 좁힌다.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, KeyboardEvent, ReactNode } from 'react';
import { Accordion, Button, Checkbox, FilterChip, RemoveChip, SearchField, SidePanel, TextField, tok } from '../../../ds';
import { DatePicker, Select } from '../pick';
import type { DateFieldValue, SelectOption } from '../../../ds';
import { Card, DataGrid, Row, Slot, Stack, Text, VLine } from '../kit';
import type { Col } from '../kit';
import { Try } from './kit';

// ---------- 공통 모양 (상태 그림에서 옮김) ----------

/** '조회조건' 타이틀: 입력 칸 높이(medium)의 세로 가운데 */
const Title = () => (
  <Text size={12} weight={600} tone="muted" style={{ display: 'flex', alignItems: 'center', alignSelf: 'flex-start', height: tok('text-field-medium-size-height'), whiteSpace: 'nowrap', flexShrink: 0 }}>
    조회조건
  </Text>
);
/** 컨트롤 한 줄 높이 (medium 입력 칸) */
const ctrlH = tok('text-field-medium-size-height');
/** 폭: size-40 × n */
const w = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 조회조건 패널: 바탕 neutral 80 계열 · 큰 모서리 */
const Panel = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <Card style={{ background: tok('color-bg-neutral-muted'), borderRadius: tok('radius-large'), ...style }}>{children}</Card>;
/** 상세검색 한 줄 안쪽 여백 (py-3 · px-6) */
const subPad = `${tok('space-12')} ${tok('space-24')}`;

const Reset = ({ onClick }: { onClick: () => void }) => <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" onClick={onClick} />;
const Query = ({ onClick }: { onClick: () => void }) => <Button appearance="primary" size="medium" label="조회" onClick={onClick} />;
const Detail = ({ onClick }: { onClick: () => void }) => <Button appearance="base" size="medium" label="상세조회" onClick={onClick} />;
const PanelOpen = ({ onClick }: { onClick: () => void }) => <Button type="icon" appearance="base" size="medium" icon="line/side-panel" label="검색 패널 열기" onClick={onClick} />;
const ClearAll = ({ onClick }: { onClick: () => void }) => <Button type="text" appearance="base" label="전체 해제" showUnderline onClick={onClick} />;

/** 액션 영역 (초기화 → 다음 버튼, gap-x-4). 컨트롤 한 줄 높이 안에서 세로 가운데, 오른쪽 끝 */
const Actions = ({ onReset, last, style }: { onReset: () => void; last: ReactNode; style?: CSSProperties }) => (
  <Row gap={16} style={{ flexShrink: 0, height: ctrlH, marginLeft: 'auto', ...style }}>
    <Reset onClick={onReset} />
    {last}
  </Row>
);

/** 펼침 레이어(후보 · 옵션 목록)가 잘리지 않게 블록 아래 자리를 잡아 두는 틀 (예시 틀 안에서만 뜬다) */
const Room = ({ children, min = 10 }: { children: ReactNode; min?: number }) => <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: tok('space-16'), minHeight: w(min), minWidth: 0 }}>{children}</div>;

/** 받침에 따라 을/를 */
const eul = (word: string) => {
  const c = word.charCodeAt(word.length - 1);
  return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0 ? `${word}을` : `${word}를`;
};

/** 진입 시 비어 있는 첫 필수 입력란에 포커스 (화면을 끌어 올리지 않게 preventScroll) */
function useFocusFirst(sel: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>(sel)?.focus({ preventScroll: true });
    // 진입 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

// ---------- 조회 결과 · 표 ----------

type Result = { label: string; rows: string[][]; seq: number } | null;

/** 조회조건 아래 컨텐트: 조회 전이면 자리 안내, 조회하면 결과 건수 · 조건 · 표 */
function Content({ res, cols }: { res: Result; cols: Col[] }) {
  if (!res) return <Slot h="large">컨텐트 · 조회 전 (조건을 넣고 [조회]를 누르면 결과가 여기에 보입니다)</Slot>;
  return (
    <Stack gap={8} style={{ minWidth: 0 }}>
      <Row gap={8} wrap>
        <Text size={14} weight={600}>조회 결과 {res.rows.length}건</Text>
        <Text size={12} tone="muted">
          {res.label} · {res.seq}번째 조회
        </Text>
      </Row>
      {res.rows.length ? <DataGrid cols={cols} rows={res.rows} /> : <Slot h="medium">조건에 맞는 결과가 없습니다.</Slot>}
    </Stack>
  );
}

/** 상세검색 아래 대상 테이블: 좁힌 건수 / 전체 건수 + 표 */
function Table({ cols, rows, total }: { cols: Col[]; rows: string[][]; total: number }) {
  return (
    <Stack gap={8} style={{ minWidth: 0, padding: `0 ${tok('space-24')}` }}>
      <Text size={12} tone="muted">
        대상 테이블 · {rows.length === total ? `전체 ${total}건` : `${rows.length}건 / 전체 ${total}건`}
      </Text>
      {rows.length ? <DataGrid cols={cols} rows={rows} /> : <Slot h="medium">조건에 맞는 항목이 없습니다.</Slot>}
    </Stack>
  );
}

const cols = (...names: string[]): Col[] => names.map((label) => ({ label }));

// ---------- 자동완성 · 사이드 패널 · 멀티 셀렉트 (컴포넌트 미정의 자리) ----------

/** 자동완성 후보 목록 (select 목록 토큰으로 그린 최상위 레이어, 필드와 같은 폭). 후보가 없으면 안내 한 줄 */
function Candidates({ items, hi, onPick, onHover }: { items: string[]; hi: number; onPick: (t: string) => void; onHover: (i: number) => void }) {
  const row: CSSProperties = { display: 'flex', alignItems: 'center', height: tok('select-medium-option-size-height'), padding: `0 ${tok('select-option-space-padding-x')}`, borderRadius: tok('select-option-radius') };
  return (
    <div
      role="listbox"
      style={{
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: tok('select-list-space-gap'),
        marginTop: tok('select-list-space-offset'),
        padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}`,
        border: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`,
        borderRadius: tok('select-list-radius'),
        background: tok('select-list-color-bg-default'),
        boxShadow: tok('select-list-shadow'),
      }}
    >
      {items.length ? (
        items.map((t, i) => (
          <div
            key={t}
            role="option"
            aria-selected={i === hi}
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => onHover(i)}
            onClick={() => onPick(t)}
            style={{ ...row, cursor: 'pointer', background: tok(i === hi ? 'select-option-color-bg-hover' : 'select-option-color-bg-default') }}
          >
            <Text size={14} style={{ color: tok('select-option-color-fg-default'), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {t}
            </Text>
          </div>
        ))
      ) : (
        <div style={row}>
          <Text size={14} tone="muted">
            일치하는 항목이 없습니다.
          </Text>
        </div>
      )}
    </div>
  );
}

/**
 * 자동완성 검색 필드: 입력하면 후보를 아래에 띄우고, 고르면(클릭 · Enter) 필드에 반영하고 닫는다.
 * 방향키로 강조 후보를 옮기고 Esc로 닫는다. 목록이 닫혀 있을 때 Enter · 검색 버튼은 onEnter(조회 · 상세조회).
 */
function AutoField({ value, onChange, items, placeholder, importance = 'none', error, width, onEnter }: { value: string; onChange: (v: string) => void; items: string[]; placeholder: string; importance?: 'none' | 'required'; error?: string; width: string; onEnter: () => void }) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const q = value.trim().toLowerCase();
  const matches = q ? items.filter((t) => t.toLowerCase().includes(q)) : [];
  const show = open && !!q;
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const pick = (t: string) => {
    onChange(t);
    setOpen(false);
  };
  return (
    <div ref={root} style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
      <SearchField
        size="medium"
        importance={importance}
        placeholder={placeholder}
        value={value}
        onChange={(v) => {
          onChange(v);
          setOpen(true);
          setHi(0);
        }}
        // Enter · 검색 버튼: 목록이 열려 있으면 강조 후보를 고르고, 닫혀 있으면 조회
        onSearch={() => (show && matches.length ? pick(matches[hi]) : onEnter())}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          if (!show) return;
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            if (matches.length) setHi((i) => (i + (e.key === 'ArrowDown' ? 1 : matches.length - 1)) % matches.length);
          } else if (e.key === 'Escape') {
            // 처리한 Esc는 표시해 둔다: 디스크립션 창 등 바깥 Esc 처리가 함께 닫지 않게
            e.preventDefault();
            setOpen(false);
          }
        }}
        invalid={!!error}
        showHelperText={!!error}
        helperText={error}
        width={width}
      />
      {show ? <Candidates items={matches} hi={hi} onPick={pick} onHover={setHi} /> : null}
    </div>
  );
}

const ADDRS = ['서울시 강남구 테헤란로 123', '서울시 강남구 역삼로 45', '서울시 강남구 삼성로 210', '서울시 서초구 강남대로 77', '서울시 송파구 올림픽로 300'];
/** 값 표시 필드 문구: 단건은 그대로, 여러 건은 '{앞 값 시 · 구} 외 N건' */
const addrText = (list: string[]) => (list.length === 0 ? '' : list.length === 1 ? list[0] : `${list[0].split(' ').slice(0, 2).join(' ')} 외 ${list.length - 1}건`);

/**
 * 검색 패널(sidepanel_search 흉내, 한 단계): 주소를 체크박스로 고르고 아래 [조회]로 확정, [초기화]로 선택을 비운다.
 * 닫기(×) · Esc는 중단 = 기존 값 유지. 포털 화면이 아니라 예시 틀 안 오른쪽에 붙인다.
 */
function AddrPanel({ initial, onConfirm, onClose, top = '0' }: { initial: string[]; onConfirm: (list: string[]) => void; onClose: () => void; top?: string }) {
  const [sel, setSel] = useState<string[]>(initial);
  return (
    <div style={{ position: 'absolute', top, right: 0, bottom: 0, zIndex: 15, display: 'flex' }}>
      <SidePanel
        title="주소 선택"
        onClose={onClose}
        content={
          <Stack gap={12} style={{ padding: tok('space-20') }}>
            <Text size={12} tone="muted">
              조회할 주소를 고르세요 (여러 개 가능)
            </Text>
            {ADDRS.map((a) => (
              <Checkbox key={a} size="medium" label={a} selection={sel.includes(a) ? 'checked' : 'unchecked'} onSelectionChange={(s) => setSel((cur) => (s === 'checked' ? ADDRS.filter((x) => x === a || cur.includes(x)) : cur.filter((x) => x !== a)))} />
            ))}
          </Stack>
        }
        actions={
          <>
            <Button appearance="base" size="xlarge" label="초기화" style={{ flex: 1 }} onClick={() => setSel([])} />
            <Button appearance="primary" size="xlarge" label="조회" style={{ flex: 1 }} disabled={!sel.length} onClick={() => onConfirm(sel)} />
          </>
        }
      />
    </div>
  );
}

/**
 * 멀티 셀렉트: select 칸(state open)을 트리거로 쓰고, 옵션 목록은 체크박스 목록으로 같은 자리에 겹쳐 띄운다.
 * (DS Select는 단일 선택이라 목록 안 체크박스를 그릴 수 없어, select 목록 토큰으로 목록을 따로 그린다)
 * 1개면 그 값, 2개 이상이면 '{첫 값} 외 N'.
 */
function MultiSelect({ placeholder, options, value, onChange, width }: { placeholder: string; options: string[]; value: string[]; onChange: (v: string[]) => void; width: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  const text = value.length > 1 ? `${value[0]} 외 ${value.length - 1}` : value[0];
  return (
    <div ref={root} style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }}>
      {/* 칸을 누르거나 Enter · Space · 방향키를 누르면 이 목록을 연다 (Select 자체 목록이 열리지 않게 이벤트를 여기서 받는다) */}
      <div
        style={{ display: 'inline-flex' }}
        onClickCapture={(e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        onKeyDownCapture={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Escape') {
            e.stopPropagation();
            e.preventDefault();
            setOpen(e.key !== 'Escape');
          }
        }}
      >
        <Select size="medium" state={open ? 'open' : undefined} options={[]} value={value[0] ?? ''} valueText={text} placeholder={placeholder} width={width} showScrollbar={false} />
      </div>
      {open ? (
        <div
          role="listbox"
          aria-multiselectable="true"
          style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            zIndex: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: tok('select-list-space-gap'),
            marginTop: tok('select-list-space-offset'),
            padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}`,
            borderRadius: tok('select-list-radius'),
            background: tok('select-list-color-bg-default'),
            boxShadow: tok('select-list-shadow'),
          }}
        >
          {options.map((o) => {
            const on = value.includes(o);
            return (
              <div key={o} role="option" aria-selected={on} style={{ display: 'flex', alignItems: 'center', height: tok('select-medium-option-size-height'), padding: `0 ${tok('select-option-space-padding-x')}`, borderRadius: tok('select-option-radius') }}>
                <Checkbox size="medium" label={o} selection={on ? 'checked' : 'unchecked'} onSelectionChange={(s) => onChange(s === 'checked' ? options.filter((x) => x === o || value.includes(x)) : value.filter((x) => x !== o))} />
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** 적용 상태 칩: removeChip(outlined · selected · 앞 아이콘 · 개수 없음), ×로 그 조건만 해제 */
const Applied = ({ label, name, onRemove }: { label: string; name: string; onRemove: () => void }) => (
  <RemoveChip appearance="outlined" selection="selected" label={label} showLeadingIcon={false} showCount={false} removeLabel={`${name} 조건 해제`} onRemove={onRemove} />
);
/** 필터 상태 줄 (flex-wrap · gap-2 · py-3 px-6) */
const FilterRow = ({ children }: { children: ReactNode }) => (
  <Row gap={8} wrap style={{ padding: subPad }}>
    {children}
  </Row>
);
/** 적용 상태 칩 줄: 적용한 조건이 없으면 줄을 두지 않는다 */
function AppliedRow({ chips, onClearAll }: { chips: { name: string; label: string; clear: () => void }[]; onClearAll: () => void }) {
  if (!chips.length) return null;
  return (
    <FilterRow>
      {chips.map((c) => (
        <Applied key={c.name} name={c.name} label={c.label} onRemove={c.clear} />
      ))}
      <ClearAll onClick={onClearAll} />
    </FilterRow>
  );
}

// ---------- 날짜 ----------

const D = { monthLabel: '2026.10', today: '2026.10.08' };
const full = (s?: string) => !!s && s.length === 10;
/** 기간 검사: 오류 문구(없으면 '') */
function rangeError(v: DateFieldValue, required = false) {
  if (!v.date && !v.endDate) return required ? '조회 기간을 입력해 주세요.' : '';
  if (!full(v.date) || !full(v.endDate)) return '시작일과 마감일을 yyyy.mm.dd로 모두 입력해 주세요.';
  if (v.date! > v.endDate!) return '시작일은 마감일보다 늦을 수 없습니다.';
  return '';
}
const inRange = (d: string, v: DateFieldValue) => (!full(v.date) || d >= v.date!) && (!full(v.endDate) || d <= v.endDate!);

// ---------- 예시 데이터 ----------

const STORES: Record<string, string[]> = { 강남지사: ['강남역점', '역삼점', '선릉점', '삼성점'], 서초지사: ['서초점', '방배점', '교대점'], 송파지사: [] };
const ALL_STORES = Object.values(STORES).flat();

/** 판매 실적 (multi_toggle · select_target) */
const SALES = [
  ['강남역점', 'GN01', '오프라인', '직영', '2026.10.02', '홍*동', '갤럭시 S24'],
  ['강남역점', 'GN01', '온라인', '대리점', '2026.10.05', '김*수', '아이폰 16'],
  ['강남역점', 'GN01', '오프라인', '대리점', '2026.10.11', '이*영', '갤럭시 Z플립6'],
  ['역삼점', 'GN02', '오프라인', '직영', '2026.10.03', '박*민', '갤럭시 S24 울트라'],
  ['역삼점', 'GN02', '온라인', '직영', '2026.10.09', '최*희', '아이폰 16 프로'],
  ['선릉점', 'GN03', '오프라인', '직영', '2026.10.07', '정*호', '갤럭시 A35'],
  ['삼성점', 'GN04', '온라인', '대리점', '2026.10.12', '강*진', '갤럭시 Z폴드6'],
  ['서초점', 'SC01', '오프라인', '직영', '2026.10.04', '윤*아', '갤럭시 S24'],
  ['방배점', 'SC02', '오프라인', '대리점', '2026.10.08', '조*현', '아이폰 16'],
  ['교대점', 'SC03', '온라인', '직영', '2026.10.10', '한*솔', '갤럭시 Z플립6'],
];

const PRODUCTS = ['갤럭시 S24', '갤럭시 S24 울트라', '갤럭시 Z플립6', '갤럭시 Z폴드6', '갤럭시 A35', '아이폰 16', '아이폰 16 프로'];

// ---------- 패턴별 예시 ----------

/** search_input: 입력값 판별(서비스번호 · 고객명 · 계약번호) → 조회, 미입력 · 형식 오류 */
function InputDemo() {
  const ph = '서비스번호, 고객명, 계약번호 입력';
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const [res, setRes] = useState<Result>(null);
  const ref = useFocusFirst('input');
  const run = () => {
    const s = v.trim();
    if (!s) return setErr('조회할 값을 입력해 주세요.');
    let kind = '';
    let rows: string[][] = [];
    if (/^01[016789]-?\d{3,4}-?\d{4}$/.test(s)) {
      kind = '서비스번호';
      rows = [[s, '홍*동', '1234-5678-9012', '5GX 프라임', '사용중']];
    } else if (/^[가-힣]{2,5}$/.test(s)) {
      kind = '고객명';
      const m = `${s[0]}*${s.slice(2)}`;
      rows = [
        ['010-1234-5678', m, '1234-5678-9012', '5GX 프라임', '사용중'],
        ['010-9876-5432', m, '2222-3333-4444', 'LTE 베이직', '정지'],
      ];
    } else if (/^\d{4}-?\d{4}-?\d{4}$/.test(s)) {
      kind = '계약번호';
      rows = [['010-1234-5678', '홍*동', s, '5GX 프라임', '사용중']];
    } else return setErr('입력한 값의 형식을 확인해 주세요.');
    setErr('');
    setRes((r) => ({ label: `'${s}' · ${kind}로 판별`, rows, seq: (r?.seq ?? 0) + 1 }));
  };
  const error = !!err;
  return (
    <div ref={ref}>
      <Room min={8}>
        <Panel>
          <Row gap={16} wrap align={error ? 'flex-start' : 'center'} justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title />
              <SearchField
                size="medium"
                importance="required"
                placeholder={ph}
                value={v}
                onChange={(x) => {
                  setV(x);
                  if (err) setErr('');
                }}
                onSearch={run}
                invalid={error}
                showHelperText={error}
                helperText={err}
                width={w(7)}
              />
            </Row>
            <Actions
              onReset={() => {
                setV('');
                setErr('');
              }}
              last={<Query onClick={run} />}
              style={{ alignSelf: error ? 'flex-end' : 'center' }}
            />
          </Row>
        </Panel>
        <Content res={res} cols={cols('서비스번호', '고객명', '계약번호', '요금제', '상태')} />
      </Room>
    </div>
  );
}

/** search_assist: 자동완성 + 사이드 패널에서 확정한 값 표시, 필수 오류 */
function AssistDemo() {
  const [prod, setProd] = useState('');
  const [addrs, setAddrs] = useState<string[]>([]);
  const [panel, setPanel] = useState(true);
  const [err, setErr] = useState({ prod: false, addr: false });
  const [res, setRes] = useState<Result>(null);
  const search = (p: string, a: string[]) => {
    const e = { prod: !p.trim(), addr: !a.length };
    setErr(e);
    if (e.prod || e.addr) return;
    setRes((r) => ({ label: `${p} · ${addrText(a)}`, rows: a.map((x, i) => [p, x, `2026.10.${String(3 + i * 4).padStart(2, '0')}`, i % 2 ? '개통 대기' : '개통 완료']), seq: (r?.seq ?? 0) + 1 }));
  };
  const msg = '조회 대상을 지정해 주세요.';
  const anyErr = err.prod || err.addr;
  return (
    <Stack gap={16} style={{ minWidth: 0 }}>
      <Panel>
        <Row gap={16} wrap align="flex-start" justify="space-between">
          <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
            <Title />
            <Row gap={10} align={anyErr ? 'flex-start' : 'center'} style={{ minWidth: 0 }}>
              <AutoField
                value={prod}
                onChange={(v) => {
                  setProd(v);
                  if (err.prod && v) setErr((e) => ({ ...e, prod: false }));
                }}
                items={PRODUCTS}
                placeholder="상품명 입력"
                importance="required"
                error={err.prod ? msg : undefined}
                width={w(5)}
                onEnter={() => search(prod, addrs)}
              />
              <Row gap={10} align="flex-start" style={{ flexShrink: 0 }}>
                <TextField
                  size="medium"
                  importance="required"
                  state="readOnly"
                  readOnly
                  placeholder="주소 검색"
                  value={addrText(addrs)}
                  showClear={false}
                  width={w(6)}
                  invalid={err.addr}
                  showHelperText={err.addr}
                  helperText={msg}
                  onKeyDown={(e) => e.key === 'Enter' && search(prod, addrs)}
                />
                <PanelOpen onClick={() => setPanel(true)} />
              </Row>
            </Row>
          </Row>
          <Actions
            onReset={() => {
              setProd('');
              setAddrs([]);
              setErr({ prod: false, addr: false });
            }}
            last={<Query onClick={() => search(prod, addrs)} />}
          />
        </Row>
      </Panel>
      {/* 아래 컨텐트 자리 오른쪽에 검색 패널을 붙인다 (블록은 가리지 않는다) */}
      <Room min={14}>
        <div style={{ paddingRight: panel ? `calc(${tok('side-panel-size-width')} + ${tok('space-16')})` : undefined, minWidth: 0 }}>
          <Content res={res} cols={cols('상품', '설치 주소', '개통일', '상태')} />
        </div>
        {panel ? (
          <AddrPanel
            initial={addrs}
            onClose={() => setPanel(false)}
            onConfirm={(list) => {
              setAddrs(list);
              setPanel(false);
              setErr((e) => ({ ...e, addr: false }));
              // 확정하면 조회 버튼 없이 바로 다시 불러온다 (다른 필수 값이 채워져 있을 때)
              if (prod.trim()) search(prod, list);
            }}
          />
        ) : null}
      </Room>
    </Stack>
  );
}

/** search_multi_toggle: 필수 지사 · 매장 · 기간, 펼치기로 선택 조건, 필수 오류 */
function MultiToggleDemo() {
  const init = { branch: '강남지사', store: '', date: {} as DateFieldValue, kind: '전체', channel: '', q: '' };
  const [f, setF] = useState(init);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState({ store: '', branch: '', date: '' });
  const [res, setRes] = useState<Result>(null);
  const ref = useFocusFirst('[aria-required="true"][data-part="selectBox"]:not([data-filled])');
  const set = (p: Partial<typeof init>) => setF((x) => ({ ...x, ...p }));
  const run = () => {
    const e = { branch: f.branch ? '' : '지사를 선택해 주세요.', store: f.store ? '' : '매장을 선택해 주세요.', date: rangeError(f.date, true) };
    setErr(e);
    if (e.branch || e.store || e.date) return;
    const rows = SALES.filter((r) => r[0] === f.store && inRange(r[4], f.date) && (f.kind === '전체' || r[2] === f.kind) && (!f.channel || r[3] === f.channel) && (!f.q || r.join(' ').includes(f.q.trim()))).map((r) => [r[0], `${r[2]} · ${r[3]}`, r[4], r[6]]);
    const opt = [f.kind !== '전체' ? f.kind : '', f.channel, f.q.trim() ? `'${f.q.trim()}'` : ''].filter(Boolean).join(' · ');
    setRes((r) => ({ label: `${f.branch} ${f.store} · ${f.date.date} - ${f.date.endDate}${opt ? ` · ${opt}` : ''}`, rows, seq: (r?.seq ?? 0) + 1 }));
  };
  const reqSel = (k: 'branch' | 'store', v: string, ph: string, options: (string | SelectOption)[]) => (
    <Select
      size="medium"
      importance="required"
      options={options}
      value={v}
      placeholder={ph}
      data-filled={v ? '' : undefined}
      onChange={(x) => {
        set(k === 'branch' ? { branch: x, store: '' } : { store: x });
        setErr((e) => ({ ...e, [k]: '' }));
      }}
      invalid={!!err[k]}
      showHelperText={!!err[k]}
      helperText={err[k]}
      showScrollbar={false}
    />
  );
  const stores = STORES[f.branch] ?? [];
  // 필수 칸과 '펼치기'(접힘이면 그 뒤에 단추까지)는 한 줄에 이어 붙여, 폭이 모자라면 칸 단위로 다음 줄로 넘긴다
  // (칸이 눌려 '펼치기'가 기간 칸을 덮거나, 가로로 넘쳐 단추가 틀 밖으로 숨지 않게). 단추는 마지막 줄 오른쪽 끝.
  // 칸 줄은 가장 넓은 칸(기간)보다 좁아지지 않는다: 타이틀 옆에 그만큼 자리가 없으면 타이틀 아래로 내려가고, 틀이 그보다 좁으면 패널이 그 폭을 지킨 채 틀 안에서 가로로 스크롤
  const fields = (tail?: ReactNode) => (
    <Row gap={10} wrap align="flex-start" style={{ minWidth: 'min-content', ...(tail ? { flex: '1 1 0' } : null) }}>
      {reqSel('branch', f.branch, '지사 선택', Object.keys(STORES).slice(0, 2))}
      {reqSel('store', f.store, '매장 선택', stores)}
      <DatePicker
        showCalendar={false}
        size="medium"
        mode="dateRange"
        importance="required"
        value={f.date}
        onChange={(d) => {
          set({ date: d });
          if (err.date && !rangeError(d, true)) setErr((e) => ({ ...e, date: '' }));
        }}
        invalid={!!err.date}
        showHelperText={!!err.date}
        helperText={err.date}
        {...D}
      />
      {/* 칸 사이 10 · 칸과 '펼치기' 사이 16 */}
      <div style={{ display: 'flex', alignItems: 'center', height: ctrlH, flexShrink: 0, marginLeft: tok('space-6') }}>
        <Accordion type="text" size="fixed" title={open ? '접기' : '펼치기'} listState={open ? 'expanded' : 'collapsed'} onListStateChange={(s) => setOpen(s === 'expanded')} />
      </div>
      {tail}
    </Row>
  );
  const actions = (style: CSSProperties) => (
    <Actions
      onReset={() => {
        setF(init);
        setErr({ store: '', branch: '', date: '' });
      }}
      last={<Query onClick={run} />}
      style={style}
    />
  );
  return (
    <div ref={ref}>
      <Room min={13}>
        <Panel style={{ minWidth: 'min-content' }}>
          {open ? (
            <Row gap={16} wrap align="flex-start">
              <Title />
              <Stack gap={12} style={{ flex: '1 1 0', minWidth: 'min-content' }}>
                {fields()}
                <Row gap={16} wrap justify="space-between">
                  <Row gap={10} wrap style={{ minWidth: 0 }}>
                    <Select size="medium" options={['전체', '오프라인', '온라인']} value={f.kind} onChange={(x) => set({ kind: x })} showScrollbar={false} />
                    <Select size="medium" placeholder="판매채널 선택" options={['직영', '대리점']} value={f.channel} onChange={(x) => set({ channel: x })} showScrollbar={false} />
                    <SearchField size="medium" placeholder="통합검색어 입력" value={f.q} onChange={(x) => set({ q: x })} onSearch={run} width={w(5)} />
                  </Row>
                  {actions({ alignSelf: 'flex-end' })}
                </Row>
              </Stack>
            </Row>
          ) : (
            // 타이틀은 왼쪽에 두고, 칸 · '펼치기' · 단추를 이어 붙인다 (단추는 마지막 줄 오른쪽 끝). 좁으면 타이틀 아래로
            <Row gap={16} wrap align="flex-start">
              <Title />
              {fields(actions({ alignSelf: 'flex-start' }))}
            </Row>
          )}
        </Panel>
        <Content res={res} cols={cols('매장', '판매채널', '판매일', '상품')} />
      </Room>
    </div>
  );
}

/** search_multi_wrap: 필수 조건 6개를 이어 붙여 폭을 넘으면 줄바꿈, 연쇄 select, 필수 오류 */
function MultiWrapDemo() {
  const PLANS: Record<string, string[]> = { '5G 휴대폰': ['5GX 프라임', '5GX 스탠다드'], 'LTE 휴대폰': ['LTE 베이직', 'LTE 데이터 무제한'] };
  type K = 'branch' | 'store' | 'prod' | 'plan' | 'type' | 'no';
  const init: Record<K, string> = { branch: '강남지사', store: '강남역점', prod: '', plan: '', type: '', no: '' };
  const NAMES: Record<K, string> = { branch: '지사', store: '매장', prod: '상품', plan: '요금제', type: '판매유형', no: '계약번호' };
  const [f, setF] = useState(init);
  const [err, setErr] = useState<Partial<Record<K, string>>>({});
  const [narrow, setNarrow] = useState(false);
  const [res, setRes] = useState<Result>(null);
  const ref = useFocusFirst('[aria-required="true"][data-part="selectBox"][data-empty]');
  const run = () => {
    const e: Partial<Record<K, string>> = {};
    (Object.keys(init) as K[]).forEach((k) => {
      if (!f[k].trim()) e[k] = k === 'no' ? `${eul(NAMES[k])} 입력해 주세요.` : `${eul(NAMES[k])} 선택해 주세요.`;
    });
    setErr(e);
    if (Object.keys(e).length) return;
    setRes((r) => ({ label: `${f.branch} ${f.store} · ${f.prod} ${f.plan} · ${f.type}`, rows: [[f.no, f.store, f.prod, f.plan, f.type, '2026.10.12']], seq: (r?.seq ?? 0) + 1 }));
  };
  const pick = (k: K, v: string) => {
    const reset: Partial<Record<K, string>> = k === 'branch' ? { store: '' } : k === 'prod' ? { plan: '' } : {};
    setF((x) => ({ ...x, [k]: v, ...reset }));
    setErr((e) => ({ ...e, [k]: undefined }));
  };
  const sel = (k: K, options: string[]) => (
    <Select
      size="medium"
      importance="required"
      options={options}
      value={f[k]}
      placeholder={`${NAMES[k]} 선택`}
      data-empty={f[k] ? undefined : ''}
      onChange={(v) => pick(k, v)}
      invalid={!!err[k]}
      showHelperText={!!err[k]}
      helperText={err[k]}
      showScrollbar={false}
    />
  );
  return (
    <div ref={ref}>
      <Stack gap={12} style={{ minWidth: 0 }}>
        <Row gap={8}>
          <Text size={12} tone="muted">
            예시 폭
          </Text>
          {(['넓게', '좁게'] as const).map((t) => (
            <FilterChip key={t} size="small" label={t} selection={(t === '좁게') === narrow ? 'selected' : 'unselected'} onClick={() => setNarrow(t === '좁게')} />
          ))}
        </Row>
        <Room min={10}>
          <div style={{ width: narrow ? '70%' : '100%', minWidth: 0, transition: 'width 0.2s' }}>
            <Panel>
              <Row gap={16} align="flex-start">
                <Title />
                <Row gap={10} wrap align="flex-start" style={{ flex: '1 1 0', rowGap: tok('space-12'), minWidth: 0 }}>
                  {sel('branch', ['강남지사', '서초지사'])}
                  {sel('store', STORES[f.branch] ?? [])}
                  {sel('prod', Object.keys(PLANS))}
                  {sel('plan', PLANS[f.prod] ?? [])}
                  {sel('type', ['신규가입', '기기변경', '번호이동'])}
                  <TextField
                    size="medium"
                    importance="required"
                    placeholder="계약번호 입력"
                    value={f.no}
                    onChange={(v) => {
                      setF((x) => ({ ...x, no: v }));
                      if (v) setErr((e) => ({ ...e, no: undefined }));
                    }}
                    onKeyDown={(e) => e.key === 'Enter' && run()}
                    invalid={!!err.no}
                    showHelperText={!!err.no}
                    helperText={err.no}
                    width={w(5)}
                  />
                </Row>
                <Actions
                  onReset={() => {
                    setF(init);
                    setErr({});
                  }}
                  last={<Query onClick={run} />}
                  style={{ alignSelf: 'flex-end' }}
                />
              </Row>
            </Panel>
          </div>
          <Content res={res} cols={cols('계약번호', '매장', '상품', '요금제', '판매유형', '개통일')} />
        </Room>
      </Stack>
    </div>
  );
}

/** search_select: 분류 select가 입력값 성격을 정하고 placeholder · 오류 문구가 따라 바뀜 */
function SelectDemo() {
  const opts = ['서비스번호', '고객명', '계약번호'];
  const [kind, setKind] = useState('서비스번호');
  const [v, setV] = useState('');
  const [err, setErr] = useState(false);
  const [res, setRes] = useState<Result>(null);
  const ref = useFocusFirst('input');
  const run = () => {
    const s = v.trim();
    if (!s) return setErr(true);
    setErr(false);
    const rows =
      kind === '고객명'
        ? [
            ['010-1234-5678', `${s[0]}*${s.slice(2)}`, '1234-5678-9012', '사용중'],
            ['010-5555-0101', `${s[0]}*${s.slice(2)}`, '3333-1111-2222', '사용중'],
          ]
        : kind === '서비스번호'
          ? [[s, '홍*동', '1234-5678-9012', '사용중']]
          : [['010-1234-5678', '홍*동', s, '사용중']];
    setRes((r) => ({ label: `${kind} '${s}'`, rows, seq: (r?.seq ?? 0) + 1 }));
  };
  return (
    <div ref={ref}>
      <Room min={8}>
        <Panel>
          <Row gap={16} wrap align={err ? 'flex-start' : 'center'} justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title />
              <Row gap={10} align="flex-start" style={{ minWidth: 0 }}>
                <Select
                  size="medium"
                  options={opts}
                  value={kind}
                  onChange={(k) => {
                    // 분류를 바꾸면 입력값을 비우고 오류를 지운다 (조회는 하지 않는다)
                    if (k !== kind) setV('');
                    setKind(k);
                    setErr(false);
                  }}
                  showScrollbar={false}
                />
                <SearchField
                  size="medium"
                  importance="required"
                  placeholder={`${kind} 입력`}
                  value={v}
                  onChange={(x) => {
                    setV(x);
                    if (x) setErr(false);
                  }}
                  onSearch={run}
                  invalid={err}
                  showHelperText={err}
                  helperText={`${eul(kind)} 입력해 주세요.`}
                  width={w(5)}
                />
              </Row>
            </Row>
            <Actions
              onReset={() => {
                setKind('서비스번호');
                setV('');
                setErr(false);
              }}
              last={<Query onClick={run} />}
              style={{ alignSelf: 'flex-start' }}
            />
          </Row>
        </Panel>
        <Content res={res} cols={cols('서비스번호', '고객명', '계약번호', '상태')} />
      </Room>
    </div>
  );
}

/** search_select_target: 선행 select가 후행 옵션을 좁히는 연쇄 + 세분화 입력, 필수 매장 오류 */
function SelectTargetDemo() {
  const [lead, setLead] = useState('전체');
  const [store, setStore] = useState('');
  const [q, setQ] = useState('');
  const [err, setErr] = useState(false);
  const [res, setRes] = useState<Result>(null);
  const ref = useFocusFirst('[aria-required="true"][data-part="selectBox"]');
  const list = lead === '전체' ? ALL_STORES : STORES[lead] ?? [];
  // 쓸 수 없는 항목(휴점)은 보이되 고를 수 없게, 고를 항목이 없으면 목록 자리에 안내
  const options: SelectOption[] = list.length ? list.map((s) => (s === '삼성점' ? { value: s, label: '삼성점 (휴점)', disabled: true } : { value: s })) : [{ value: '-', label: '선택할 항목이 없습니다.', disabled: true }];
  const run = () => {
    if (!store) return setErr(true);
    const k = q.trim();
    const rows = SALES.filter((r) => r[0] === store && (!k || r.join(' ').includes(k))).map((r) => [r[0], r[1], r[5], r[6], r[4]]);
    setRes((r) => ({ label: `${lead} › ${store}${k ? ` · '${k}'` : ''}`, rows, seq: (r?.seq ?? 0) + 1 }));
  };
  return (
    <div ref={ref}>
      <Room min={10}>
        <Panel>
          <Row gap={16} wrap align="flex-start" justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title />
              <Row gap={10} align={err ? 'flex-start' : 'center'} style={{ minWidth: 0 }}>
                <Select
                  size="medium"
                  options={['전체', ...Object.keys(STORES)]}
                  value={lead}
                  onChange={(x) => {
                    // 선행을 바꾸면 후행 선택과 세분화 입력을 비운다
                    if (x !== lead) {
                      setStore('');
                      setQ('');
                    }
                    setLead(x);
                  }}
                  showScrollbar={false}
                />
                <Select
                  size="medium"
                  importance="required"
                  options={options}
                  value={store}
                  placeholder="매장 선택"
                  onChange={(x) => {
                    setStore(x);
                    setErr(false);
                  }}
                  invalid={err}
                  showHelperText={err}
                  helperText="매장을 선택해 주세요."
                  showScrollbar={false}
                />
                <SearchField size="medium" placeholder="매장명·코드 입력" value={q} onChange={setQ} onSearch={run} width={w(5)} />
              </Row>
            </Row>
            <Actions
              onReset={() => {
                setLead('전체');
                setStore('');
                setQ('');
                setErr(false);
              }}
              last={<Query onClick={run} />}
            />
          </Row>
        </Panel>
        <Content res={res} cols={cols('매장', '매장 코드', '고객명', '상품', '개통일')} />
      </Room>
    </div>
  );
}

/** search_sub_assist: 자동완성 · 사이드 패널 값을 채우고 [상세조회]로 표에 적용, 적용 칩 · 전체 해제 */
function SubAssistDemo() {
  const ITEMS = ['갤럭시 S24 · SM-S921', '갤럭시 Z플립6 · SM-F741', '갤럭시 Z폴드6 · SM-F956', '아이폰 16 · A3287', '갤럭시 A35 · SM-A356'];
  const DATA = [
    ['갤럭시 S24', 'SM-S921', ADDRS[0], '2026.10.02'],
    ['갤럭시 S24', 'SM-S921', ADDRS[3], '2026.10.04'],
    ['갤럭시 Z플립6', 'SM-F741', ADDRS[1], '2026.10.05'],
    ['갤럭시 Z폴드6', 'SM-F956', ADDRS[2], '2026.10.07'],
    ['아이폰 16', 'A3287', ADDRS[0], '2026.10.08'],
    ['아이폰 16', 'A3287', ADDRS[4], '2026.10.09'],
    ['갤럭시 A35', 'SM-A356', ADDRS[1], '2026.10.11'],
    ['갤럭시 S24', 'SM-S921', ADDRS[2], '2026.10.12'],
  ];
  const [prod, setProd] = useState('');
  const [addrs, setAddrs] = useState<string[]>([]);
  const [panel, setPanel] = useState(false);
  const [applied, setApplied] = useState<{ prod: string; addrs: string[] }>({ prod: '', addrs: [] });
  const apply = (a: { prod: string; addrs: string[] }) => setApplied(a);
  const reset = () => {
    setProd('');
    setAddrs([]);
    apply({ prod: '', addrs: [] });
  };
  const name = (p: string) => p.split(' · ')[0];
  const rows = DATA.filter((r) => (!applied.prod || r.join(' ').includes(name(applied.prod))) && (!applied.addrs.length || applied.addrs.includes(r[2])));
  return (
    <Room min={16}>
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Row gap={16} wrap align="flex-start" style={{ padding: subPad }}>
          <Row gap={12} align="flex-start" style={{ minWidth: 0 }}>
            <AutoField value={prod} onChange={setProd} items={ITEMS} placeholder="상품명∙코드 검색" width={w(5)} onEnter={() => apply({ prod: prod.trim(), addrs })} />
            <Row gap={6} style={{ flexShrink: 0 }}>
              <TextField size="medium" state="readOnly" readOnly placeholder="주소 검색" value={addrText(addrs)} showClear={false} width={w(6)} onKeyDown={(e) => e.key === 'Enter' && apply({ prod: prod.trim(), addrs })} />
              <PanelOpen onClick={() => setPanel(true)} />
            </Row>
          </Row>
          <Actions onReset={reset} last={<Detail onClick={() => apply({ prod: prod.trim(), addrs })} />} />
        </Row>
        <AppliedRow
          chips={[
            ...(applied.prod
              ? [
                  {
                    name: '상품',
                    label: `상품: ${name(applied.prod)}`,
                    clear: () => {
                      setProd('');
                      apply({ ...applied, prod: '' });
                    },
                  },
                ]
              : []),
            ...(applied.addrs.length
              ? [
                  {
                    name: '주소',
                    label: `주소: ${addrText(applied.addrs)}`,
                    clear: () => {
                      setAddrs([]);
                      apply({ ...applied, addrs: [] });
                    },
                  },
                ]
              : []),
          ]}
          onClearAll={reset}
        />
      </div>
      <div style={{ paddingRight: panel ? `calc(${tok('side-panel-size-width')} + ${tok('space-16')})` : undefined, minWidth: 0 }}>
        <Table cols={cols('상품', '상품 코드', '설치 주소', '개통일')} rows={rows} total={DATA.length} />
      </div>
      {panel ? (
        // 확정하면 값만 채운다 (상세검색은 [상세조회]를 눌러야 표에 적용). 입력 줄 아래에 붙여 입력 줄은 가리지 않는다
        <AddrPanel
          top={`calc(${ctrlH} + ${tok('space-24')} + ${tok('space-12')})`}
          initial={addrs}
          onClose={() => setPanel(false)}
          onConfirm={(list) => {
            setAddrs(list);
            setPanel(false);
          }}
        />
      ) : null}
    </Room>
  );
}

const GEN = [
  ['5G 요금 안내문', 'DOC-101', '2026.10.01', '접수'],
  ['단말 할부 약정서', 'DOC-102', '2026.10.03', '처리중'],
  ['번호이동 신청서', 'DOC-103', '2026.10.05', '완료'],
  ['명의변경 신청서', 'DOC-104', '2026.10.08', '처리중'],
  ['요금제 변경 요청', 'DOC-105', '2026.10.12', '접수'],
  ['분실 신고 접수', 'DOC-106', '2026.10.15', '완료'],
  ['5G 결합 할인 신청', 'DOC-107', '2026.10.21', '처리중'],
  ['해지 신청서', 'DOC-108', '2026.10.28', '완료'],
  ['로밍 요금 문의', 'DOC-109', '2026.11.02', '접수'],
];

/** search_sub_general: 검색어 + 기간 + 상태를 [상세조회]로 표에 적용, 기간 오류, 적용 칩 */
function SubGeneralDemo() {
  type F = { q: string; date: DateFieldValue; status: string };
  const init: F = { q: '', date: {}, status: '' };
  const [f, setF] = useState<F>(init);
  const [err, setErr] = useState('');
  const [applied, setApplied] = useState<F>(init);
  const apply = (x: F) => {
    const e = rangeError(x.date);
    setErr(e);
    if (e) return;
    setApplied({ ...x, q: x.q.trim() });
  };
  const reset = () => {
    setF(init);
    setErr('');
    setApplied(init);
  };
  const remove = (p: Partial<F>) => {
    setF((x) => ({ ...x, ...p }));
    setApplied((a) => ({ ...a, ...p }));
  };
  const a = applied;
  const rows = GEN.filter((r) => (!a.q || r.join(' ').includes(a.q)) && inRange(r[2], a.date) && (!a.status || a.status === '전체' || r[3] === a.status));
  const dateLabel = full(a.date.date) || full(a.date.endDate) ? `${a.date.date ?? ''} - ${a.date.endDate ?? ''}` : '';
  return (
    <Room min={12}>
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <Row gap={16} wrap align={err ? 'flex-start' : 'center'} style={{ padding: subPad }}>
          <Row gap={12} align="flex-start" style={{ minWidth: 0 }}>
            <SearchField size="medium" placeholder="명칭∙코드 검색" value={f.q} onChange={(q) => setF((x) => ({ ...x, q }))} onSearch={() => apply(f)} width={w(5)} />
            <DatePicker
              showCalendar={false}
              size="medium"
              mode="dateRange"
              value={f.date}
              onChange={(date) => {
                setF((x) => ({ ...x, date }));
                if (err && !rangeError(date)) setErr('');
              }}
              invalid={!!err}
              showHelperText={!!err}
              helperText={err}
              {...D}
            />
            <Select size="medium" options={['전체', '접수', '처리중', '완료']} value={f.status} placeholder="상태 선택" onChange={(status) => setF((x) => ({ ...x, status }))} showScrollbar={false} />
          </Row>
          <Actions onReset={reset} last={<Detail onClick={() => apply(f)} />} style={{ alignSelf: 'flex-start' }} />
        </Row>
        <AppliedRow
          chips={[
            ...(a.q ? [{ name: '검색어', label: `검색어: ${a.q}`, clear: () => remove({ q: '' }) }] : []),
            ...(dateLabel ? [{ name: '등록일', label: `등록일: ${dateLabel}`, clear: () => remove({ date: {} }) }] : []),
            ...(a.status && a.status !== '전체' ? [{ name: '상태', label: `상태: ${a.status}`, clear: () => remove({ status: '' }) }] : []),
          ]}
          onClearAll={reset}
        />
      </div>
      <Table cols={cols('명칭', '코드', '등록일', '상태')} rows={rows} total={GEN.length} />
    </Room>
  );
}

const INST = [
  ['R-2101', '홍*동', '김상담', '미확인'],
  ['R-2102', '김*수', '이상담', '확인'],
  ['R-2103', '이*영', '김상담', '확인'],
  ['R-2104', '박*민', '박상담', '미확인'],
  ['R-2105', '최*희', '김상담', '미확인'],
  ['R-2106', '정*호', '이상담', '미확인'],
  ['R-2107', '강*진', '박상담', '확인'],
];

/** search_sub_instant: select · filterChip을 바꾸는 즉시 표에 반영 (버튼 · 칩 없음) */
function SubInstantDemo() {
  const [mine, setMine] = useState('전체 보기');
  const [chip, setChip] = useState('전체');
  const rows = INST.filter((r) => (mine === '전체 보기' || r[2] === '김상담') && (chip === '전체' || r[3] === chip));
  return (
    <Room min={10}>
      <FilterRow>
        <Select size="medium" options={['전체 보기', '내 담당만']} value={mine} onChange={setMine} showScrollbar={false} />
        <div role="radiogroup" aria-label="확인 상태" style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}>
          {['전체', '미확인', '확인'].map((t) => (
            <FilterChip key={t} size="medium" label={t} role="radio" aria-checked={chip === t} selection={chip === t ? 'selected' : 'unselected'} onClick={() => setChip(t)} />
          ))}
        </div>
      </FilterRow>
      <Table cols={cols('접수 번호', '고객명', '담당자(나: 김상담)', '확인 상태')} rows={rows} total={INST.length} />
    </Room>
  );
}

const MULTI = [
  ['5G 신규 개통', '가입', '매장', '개인', '접수', '2026.10.02'],
  ['법인 회선 증설', '변경', '온라인', '법인', '처리중', '2026.10.04'],
  ['외국인 선불 개통', '가입', '매장', '외국인', '완료', '2026.10.06'],
  ['기관 회선 해지', '해지', '콜센터', '공공기관', '접수', '2026.10.09'],
  ['요금제 변경', '변경', '온라인', '개인', '완료', '2026.10.11'],
  ['법인 단말 교체', '변경', '매장', '법인', '처리중', '2026.10.15'],
  ['번호이동 개통', '가입', '콜센터', '개인', '처리중', '2026.10.18'],
  ['외국인 회선 해지', '해지', '매장', '외국인', '접수', '2026.10.24'],
  ['기관 신규 개통', '가입', '온라인', '공공기관', '완료', '2026.10.29'],
];

/** search_sub_multi: 첫 줄 4개 + [상세 조건]으로 접은 줄(멀티 셀렉트), [상세조회]로 적용, 기간 오류, 적용 칩 */
function SubMultiDemo() {
  type F = { kind: string; ch: string; date: DateFieldValue; q: string; types: string[]; status: string };
  const init: F = { kind: '', ch: '', date: {}, q: '', types: [], status: '' };
  const [f, setF] = useState<F>(init);
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState('');
  const [applied, setApplied] = useState<F>(init);
  const set = (p: Partial<F>) => setF((x) => ({ ...x, ...p }));
  const apply = (x: F) => {
    const e = rangeError(x.date);
    setErr(e);
    if (e) return;
    setApplied({ ...x, q: x.q.trim() });
  };
  const reset = () => {
    setF(init);
    setErr('');
    setApplied(init);
  };
  const remove = (p: Partial<F>) => {
    set(p);
    setApplied((a) => ({ ...a, ...p }));
  };
  const a = applied;
  const rows = MULTI.filter((r) => (!a.kind || r[1] === a.kind) && (!a.ch || r[2] === a.ch) && inRange(r[5], a.date) && (!a.q || r[0].includes(a.q)) && (!a.types.length || a.types.includes(r[3])) && (!a.status || r[4] === a.status));
  const dateLabel = full(a.date.date) || full(a.date.endDate) ? `${a.date.date ?? ''} - ${a.date.endDate ?? ''}` : '';
  const sel = (ph: string, options: string[], v: string, on: (x: string) => void) => <Select size="medium" placeholder={ph} options={options} value={v} onChange={on} width={w(3)} showScrollbar={false} />;
  const line1 = (
    <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
      <Row gap={10} align="flex-start" style={{ flexShrink: 0 }}>
        {sel('구분 선택', ['가입', '변경', '해지'], f.kind, (kind) => set({ kind }))}
        <VLine />
        {sel('채널 선택', ['매장', '온라인', '콜센터'], f.ch, (ch) => set({ ch }))}
        <VLine />
        <DatePicker
          showCalendar={false}
          size="medium"
          mode="dateRange"
          value={f.date}
          onChange={(date) => {
            set({ date });
            if (err && !rangeError(date)) setErr('');
          }}
          invalid={!!err}
          showHelperText={!!err}
          helperText={err}
          {...D}
        />
        <VLine />
        <SearchField size="medium" placeholder="명칭 검색" value={f.q} onChange={(q) => set({ q })} onSearch={() => apply(f)} width={w(3)} />
      </Row>
      <div style={{ display: 'flex', alignItems: 'center', height: ctrlH, flexShrink: 0 }}>
        <Accordion type="text" size="fixed" title="상세 조건" listState={open ? 'expanded' : 'collapsed'} onListStateChange={(s) => setOpen(s === 'expanded')} />
      </div>
    </Row>
  );
  const actions = <Actions onReset={reset} last={<Detail onClick={() => apply(f)} />} style={{ alignSelf: open ? 'flex-end' : 'flex-start' }} />;
  return (
    <Room min={13}>
      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ padding: subPad }}>
          {open ? (
            <Stack gap={12}>
              {line1}
              <Row gap={32} wrap>
                <Row gap={10}>
                  <MultiSelect placeholder="유형 선택" options={['개인', '법인', '외국인', '공공기관']} value={f.types} onChange={(types) => set({ types })} width={w(3)} />
                  {sel('상태 선택', ['접수', '처리중', '완료'], f.status, (status) => set({ status }))}
                </Row>
                {actions}
              </Row>
            </Stack>
          ) : (
            <Row gap={32} wrap align="flex-start">
              {line1}
              {actions}
            </Row>
          )}
        </div>
        <AppliedRow
          chips={[
            ...(a.kind ? [{ name: '구분', label: `구분: ${a.kind}`, clear: () => remove({ kind: '' }) }] : []),
            ...(a.ch ? [{ name: '채널', label: `채널: ${a.ch}`, clear: () => remove({ ch: '' }) }] : []),
            ...(dateLabel ? [{ name: '등록일', label: `등록일: ${dateLabel}`, clear: () => remove({ date: {} }) }] : []),
            ...(a.q ? [{ name: '명칭', label: `명칭: ${a.q}`, clear: () => remove({ q: '' }) }] : []),
            ...(a.types.length ? [{ name: '유형', label: `유형: ${a.types.join(', ')}`, clear: () => remove({ types: [] }) }] : []),
            ...(a.status ? [{ name: '상태', label: `상태: ${a.status}`, clear: () => remove({ status: '' }) }] : []),
          ]}
          onClearAll={reset}
        />
      </div>
      <Table cols={cols('명칭', '구분', '채널', '고객 유형', '상태', '등록일')} rows={rows} total={MULTI.length} />
    </Room>
  );
}

export const search: Record<string, FC> = {
  search_input: () => (
    <Try hint="'010-1234-5678' · '홍길동' · '1234-5678-9012'처럼 넣고 Enter나 [조회]를 눌러 판별 결과를 보고, 비우거나 '12ab'를 넣어 오류도 확인해 보세요.">
      <InputDemo />
    </Try>
  ),
  search_assist: () => (
    <Try hint="오른쪽 검색 패널에서 주소를 골라 [조회]로 확정하고, 상품명 칸에 '갤럭시'를 쳐서 후보를 고른 뒤 [조회]를 눌러 보세요(비워 두고 누르면 오류).">
      <AssistDemo />
    </Try>
  ),
  search_multi_toggle: () => (
    <Try hint="매장과 기간을 비운 채 [조회]를 눌러 오류를 보고, 값을 채운 뒤 [펼치기]로 선택 조건을 열어 바꿔 가며 다시 조회해 보세요.">
      <MultiToggleDemo />
    </Try>
  ),
  search_multi_wrap: () => (
    <Try hint="비어 있는 필수 조건을 둔 채 [조회]를 눌러 칸마다 오류를 보고, 상품을 바꾸면 요금제가 비는지, [좁게]로 폭을 줄이면 줄이 어떻게 바뀌는지 확인해 보세요.">
      <MultiWrapDemo />
    </Try>
  ),
  search_select: () => (
    <Try hint="분류를 고객명 · 계약번호로 바꿔 입력 안내와 오류 문구가 따라 바뀌는지 보고, 값을 넣어 Enter나 [조회]를 눌러 보세요.">
      <SelectDemo />
    </Try>
  ),
  search_select_target: () => (
    <Try hint="조직을 강남지사 · 송파지사로 바꿔 매장 목록이 좁혀지는지(송파지사는 고를 항목 없음) 보고, 매장을 고르지 않고 [조회]를 눌러 오류도 확인해 보세요.">
      <SelectTargetDemo />
    </Try>
  ),
  search_sub_assist: () => (
    <Try hint="'갤럭시'를 쳐서 후보를 고르고 패널 열기로 주소를 확정한 뒤 [상세조회]를 눌러 표가 좁혀지고 칩이 생기는지, 칩 ×와 [전체 해제]도 눌러 보세요.">
      <SubAssistDemo />
    </Try>
  ),
  search_sub_general: () => (
    <Try hint="검색어 · 기간 · 상태를 넣고 [상세조회]로 표를 좁혀 보고, 기간을 2026.10.31 - 2026.10.01처럼 거꾸로 넣어 오류도 확인해 보세요.">
      <SubGeneralDemo />
    </Try>
  ),
  search_sub_instant: () => (
    <Try hint="'내 담당만'을 고르거나 칩 '미확인' · '확인'을 누르면 버튼 없이 바로 표가 바뀝니다.">
      <SubInstantDemo />
    </Try>
  ),
  search_sub_multi: () => (
    <Try hint="[상세 조건]을 펼쳐 유형을 여러 개 고르고(개인 외 N) [상세조회]를 눌러 표와 칩이 바뀌는지, 접어도 값이 남는지 확인해 보세요.">
      <SubMultiDemo />
    </Try>
  ),
};
