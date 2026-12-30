// 등록 UI 패턴 동작 예시 · table_vertical (세로형 표) — 직접 해보기. 틀과 규칙은 ./kit.tsx (12-30 사용자 '직접 해보기 없는 것 대부분 만들어 줘')
// 상태 그림(previews/table.tsx table_vertical)과 같은 5행 · 같은 값 · 같은 그리기(TableHeader + TableCell, 첫 행만 상단 구분선)로 시작한다.
// 블록은 읽기 전용 상세정보라 표 안에는 동작이 없다. 그래서 표 밖 예시 설정에서 항목명 · 값 · 머리 칸 표시(필수 · 정보)를 고치고 행을 더하거나 지워 보면서,
// 스펙의 배치 규칙(머리 칸 공통 폭 · 행 높이 · 첫 행 상단 구분선 · 점 아이콘)이 실제로 어떻게 따라 바뀌는지 보고, 아래에서 디스크립션 규칙에 맞는지 바로 확인한다.
// 규칙 문장은 디스크립션(catalog/sb-descriptions/table.json table_vertical) 원문 그대로다(번호 참조 표시 [@…]만 뺐다). (TBD) 항목은 정하지 않고 원문만 보인다.
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import { Button, Icon, RadioGroup, TableCell, TableCellText, TableHeader, TextArea, TextField, tok } from '../../../ds';
import { Select } from '../pick';
import { Card, Row, Stack, Text } from '../kit';
import { Try } from './kit';

/** 폭: size-40 × n */
const W = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 남는 폭 */
const FR = 'minmax(0, 1fr)';
/**
 * 머리 칸 줄바꿈 기준 폭 (예시 값): 스펙은 '항목명이 길면 2행으로 줄바꿈'만 정하고 기준 폭은 정하지 않아(컴포넌트 미정의),
 * 이 예시에서는 머리 칸 열을 fit-content(size-40 × 4)로 둔다 — 그보다 짧으면 가장 긴 항목명 폭에 모두 맞추고, 넘으면 줄바꿈한다.
 */
const HEAD_MAX = W(4);
const HEAD_MAX_TEXT = 'size-40 × 4';
/** 이 예시 표 상자(data-demo="table-vertical") 안 머리 칸 항목명만 줄바꿈 (DS 인라인 nowrap을 이기려고 !important) */
const VWRAP_CSS = '[data-demo="table-vertical"] > [role="rowheader"] [data-part="label"] { white-space: normal !important; }';
/** 설정 줄 이름 칸 폭 */
const KEY_W = W(2);

type Mark = 'none' | 'required' | 'info';
interface VRow {
  id: number;
  label: string;
  /** 값: 한 줄에 항목 하나 (2줄 이상 = 별개 항목 → 점 아이콘) */
  value: string;
  mark: Mark;
}

// 스펙 '항목 순서와 예시 데이터' 5행 그대로 (상태 그림과 같은 값)
const INIT: VRow[] = [
  { id: 1, label: '법인/기관명', value: '주식회사 넥스트', mark: 'required' },
  { id: 2, label: '계약번호', value: '2026-001234', mark: 'none' },
  { id: 3, label: '상품명', value: '5G 프리미엄', mark: 'none' },
  { id: 4, label: '가입일', value: '2026.10.20', mark: 'none' },
  { id: 5, label: '부가서비스', value: '데이터 추가 5GB\n해외 로밍', mark: 'info' },
];
/** [행 추가]로 더하는 항목 (항목 수가 바뀌어도 규칙이 유지되는지 보는 예시 데이터) */
const MORE: [string, string][] = [
  ['약정 기간', '24개월'],
  ['납부 방법', '자동이체'],
  ['담당 영업점', '강남지점'],
  ['약정 만료일', '2028.10.19'],
];
/** 예시 단추: 그 행(id)이 있으면 그 행을, 없으면 고른 행을 바꾸고 그 행을 고른다 */
const EXAMPLES: { name: string; id: number; set: Partial<VRow> }[] = [
  { name: '긴 항목명', id: 2, set: { label: '계약번호 및 통합 고객 관리번호' } },
  { name: '한 값이 긴 내용', id: 3, set: { value: '5G 프리미엄 가족결합 무제한 요금제 (데이터 무제한 · 음성 · 문자 기본 제공, 테더링 · 쉐어링 월 50GB, 해외 로밍 데이터 하루 1GB 포함)' } },
  { name: '여러 항목 값', id: 5, set: { value: '데이터 추가 5GB\n해외 로밍\n컬러링 플러스' } },
  { name: '날짜 형식 다르게', id: 4, set: { value: '2026-10-20' } },
  { name: '값 비우기', id: 2, set: { value: '' } },
];

/** 값 → 항목들 (빈 줄은 뺀다) */
const itemsOf = (v: string) =>
  v
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);

/** 날짜처럼 보이는 값 · 디스크립션 형식(YYYY.MM.DD) */
const DATE_LIKE = /^\d{4}\s*[-./년]\s*\d{1,2}\s*[-./월]\s*\d{1,2}\s*일?$/;
const DATE_OK = /^\d{4}\.\d{2}\.\d{2}$/;

// ---------- 화면에 그려진 표 재기 (줄 수 · 폭 · 높이 · 상단 구분선) ----------

interface RowMeas {
  /** 머리 칸 항목명 줄 수 · 내용 칸 줄 수(항목마다 더함) */
  hl: number;
  cl: number;
  /** 머리 칸 · 내용 칸 높이 */
  hh: number;
  ch: number;
  /** 머리 칸 폭 */
  hw: number;
  /** 줄바꿈 없이 한 줄로 놓았을 때의 머리 칸 내용 폭 (항목명 + 필수 표시 · 정보 아이콘) */
  nat: number;
  /** 상단 구분선 (머리 칸 · 내용 칸) */
  topH: boolean;
  topC: boolean;
  /** 필수 표시와 정보 아이콘이 한 머리 칸에 함께 있음 */
  both: boolean;
  /** 내용 칸에 그려진 점 아이콘 수 */
  dots: number;
}

/** 요소 안 글자가 몇 줄로 그려졌는지: 글자 줄 상자의 서로 다른 윗선 수 */
function linesOf(el: Element | null) {
  if (!el) return 0;
  const r = document.createRange();
  r.selectNodeContents(el);
  return new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top))).size;
}
/** 요소 안 글자를 한 줄로 이었을 때의 폭 (줄 상자 폭의 합) */
function textWidth(el: Element | null) {
  if (!el) return 0;
  const r = document.createRange();
  r.selectNodeContents(el);
  return [...r.getClientRects()].reduce((a, b) => a + b.width, 0);
}

function measure(g: HTMLElement): RowMeas[] {
  const heads = [...g.querySelectorAll<HTMLElement>('[role="rowheader"]')];
  const cells = [...g.querySelectorAll<HTMLElement>('[role="cell"]')];
  return heads.map((h, i) => {
    const c = cells[i];
    const gap = (el: Element | null) => (el ? parseFloat(getComputedStyle(el).columnGap) || 0 : 0);
    const req = h.querySelector('[data-part="requiredMark"]');
    const info = h.querySelector('[data-part="infoButton"]');
    const box = h.querySelector('[data-part="labelBox"]');
    const group = h.querySelector('[data-part="labelGroup"]');
    const nat = textWidth(h.querySelector('[data-part="label"]')) + (req ? req.getBoundingClientRect().width + gap(box) : 0) + (info ? info.getBoundingClientRect().width + gap(group) : 0);
    const hr = h.getBoundingClientRect();
    const cr = c?.getBoundingClientRect();
    return {
      hl: linesOf(h.querySelector('[data-part="label"]')),
      cl: c ? [...c.querySelectorAll('[data-part="text"]')].reduce((a, t) => a + linesOf(t), 0) : 0,
      hh: hr.height,
      ch: cr?.height ?? 0,
      hw: hr.width,
      nat,
      topH: !!h.querySelector('[data-part="topDivider"]'),
      topC: !!c?.querySelector('[data-part="topDivider"]'),
      both: !!req && !!info,
      dots: c ? c.querySelectorAll('[data-part="dotGroup"]').length : 0,
    };
  });
}

/** 규칙 한 줄: ok = 맞음 · 맞지 않음 · 'tbd'(담당자 확정 전, 판정하지 않음) */
interface Rule {
  n: string;
  ok: boolean | 'tbd';
  rule: string;
  /** 원문에서 rule 아래 들여 쓴 줄 (원문 그대로) */
  sub?: string;
  /** 지금 화면에서 잰 값 · 상황 (늘 보인다) */
  now?: string;
  /** 맞지 않을 때 이유 */
  why?: string;
  /** tbd 줄을 강조 (방금 관련 동작을 했을 때) */
  hot?: boolean;
}

function VerticalDemo() {
  const [rows, setRows] = useState<VRow[]>(INIT);
  const [sel, setSel] = useState(1);
  const [info, setInfo] = useState<string | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const pick = useRef<HTMLButtonElement>(null);
  const [meas, setMeas] = useState<RowMeas[]>([]);

  const cur = rows.find((r) => r.id === sel) ?? rows[0];
  const curAt = rows.indexOf(cur);
  const patch = (id: number, set: Partial<VRow>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...set } : r)));
  const next = MORE.find(([l]) => !rows.some((r) => r.label === l));
  const add = () => {
    if (!next) return;
    const id = Math.max(0, ...rows.map((r) => r.id)) + 1;
    setRows((rs) => [...rs, { id, label: next[0], value: next[1], mark: 'none' }]);
    setSel(id);
    // 마지막 예시 항목을 더해 [행 추가]가 꺼지면 포커스를 고칠 행 칸으로 옮긴다 (꺼진 단추에 포커스가 남지 않게)
    if (MORE.filter(([l]) => !rows.some((r) => r.label === l)).length <= 1) requestAnimationFrame(() => pick.current?.focus());
  };
  const remove = () => {
    if (rows.length <= 1) return;
    const rest = rows.filter((r) => r.id !== cur.id);
    setRows(rest);
    setSel(rest[Math.min(curAt, rest.length - 1)].id);
    if (rest.length <= 1) requestAnimationFrame(() => pick.current?.focus());
  };
  const example = (e: (typeof EXAMPLES)[number]) => {
    const target = rows.find((r) => r.id === e.id) ?? cur;
    patch(target.id, e.set);
    setSel(target.id);
  };

  // 표를 그린 뒤 잰다 (행 · 값이 바뀔 때, 폭이 바뀔 때, 글꼴을 다 받은 뒤)
  useLayoutEffect(() => {
    const g = grid.current;
    if (!g) return;
    let alive = true;
    const run = () => {
      if (!alive) return;
      const m = measure(g);
      setMeas((prev) => (JSON.stringify(prev) === JSON.stringify(m) ? prev : m));
    };
    run();
    const ro = new ResizeObserver(run);
    ro.observe(g);
    g.querySelectorAll('[role="rowheader"], [role="cell"]').forEach((el) => ro.observe(el));
    document.fonts?.ready.then(run);
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [rows]);

  // ---------- 규칙 확인 (디스크립션 원문) ----------
  const ready = meas.length === rows.length;
  const name = (i: number) => `'${rows[i]?.label || '(항목명 없음)'}'`;
  const hw = meas.map((m) => m.hw);
  const sameW = ready && Math.max(...hw) - Math.min(...hw) < 0.5;
  const widest = ready ? meas.reduce((b, m, i) => (m.nat > meas[b].nat ? i : b), 0) : 0;
  const wrapped = meas.map((m, i) => [i, m.hl] as const).filter(([, l]) => l > 1);
  const over2 = wrapped.filter(([, l]) => l > 2);
  const tall = meas.map((m, i) => [i, m] as const).filter(([, m]) => Math.max(m.hl, m.cl) > 1);
  const uneven = meas.map((m, i) => [i, m] as const).filter(([, m]) => Math.abs(m.hh - m.ch) >= 0.5);
  const tops = meas.map((m, i) => [i, m] as const).filter(([, m]) => m.topH || m.topC);
  const topsOk = ready && tops.length === 1 && tops[0][0] === 0 && meas[0].topH && meas[0].topC;
  const both = meas.filter((m) => m.both).length;
  const nReq = rows.filter((r) => r.mark === 'required').length;
  const nInfo = rows.filter((r) => r.mark === 'info').length;
  const multi = rows.map((r, i) => [i, itemsOf(r.value).length] as const).filter(([, k]) => k > 1);
  const longOne = rows.map((r, i) => [i, r] as const).filter(([i, r]) => itemsOf(r.value).length === 1 && (meas[i]?.cl ?? 0) > 1);
  // 1-5 판정: 그려진 점 아이콘 수 — 여러 항목 값은 항목마다 하나, 그 외(한 값 · 빈 값)는 0개
  const dotsMiss = ready ? multi.filter(([i, k]) => meas[i].dots !== k) : [];
  const dotsExtra = ready ? rows.map((r, i) => [i, itemsOf(r.value).length] as const).filter(([i, k]) => k <= 1 && meas[i].dots > 0) : [];
  const badDates = rows.flatMap((r) => itemsOf(r.value).filter((x) => DATE_LIKE.test(x) && !DATE_OK.test(x)));
  const badLabels = rows.map((r, i) => [i, r.label.trim()] as const).filter(([, l]) => !l || /[.?!。]$/.test(l) || /(니다|세요|해요|어요|아요)$/.test(l));
  const empty = rows.map((r, i) => [i, itemsOf(r.value).length] as const).filter(([, k]) => k === 0);

  const rules: Rule[] = [
    {
      n: '1-1',
      ok: sameW,
      rule: '머리 칸 폭 → 가장 긴 항목명을 기준으로 모든 행을 동일한 폭으로 맞춘다.',
      now: ready ? `지금 머리 칸 폭 ${Math.round(hw[0])}px · 기준 ${name(widest)}${wrapped.length ? ` (줄바꿈 기준 폭(예시: ${HEAD_MAX_TEXT})까지 늘어남)` : ''}` : undefined,
      why: '머리 칸 폭이 행마다 다릅니다.',
    },
    {
      n: '1-1',
      ok: ready && over2.length === 0,
      rule: '머리 칸 항목명이 길면 → 2행으로 줄바꿈한다.',
      now: wrapped.length ? `줄바꿈한 머리 칸: ${wrapped.map(([i, l]) => `${name(i)} ${l}줄`).join(' · ')}` : `줄바꿈한 머리 칸 없음 — 머리 칸 폭이 예시 기준(${HEAD_MAX_TEXT})을 넘을 만큼 길면 2줄로 줄바꿈합니다`,
      why: over2.length ? `${over2.map(([i, l]) => `${name(i)} ${l}줄`).join(' · ')} — 2행을 넘습니다. 항목명을 줄여 주세요.` : undefined,
    },
    {
      n: '1',
      ok: ready && uneven.length === 0,
      rule: '행 높이 → 머리 칸과 내용 칸 중 줄 수가 많은 쪽을 기준으로 맞춘다.',
      now: tall.length ? tall.map(([i, m]) => `${name(i)} 머리 칸 ${m.hl}줄 · 내용 칸 ${m.cl}줄 → ${m.hl === m.cl ? '두 칸 같은 줄 수' : m.hl > m.cl ? '머리 칸 기준' : '내용 칸 기준'}`).join(' / ') : '모든 행이 한 줄이라 같은 높이입니다',
      why: uneven.length ? `${uneven.map(([i]) => name(i)).join(' · ')} 머리 칸과 내용 칸 높이가 다릅니다.` : undefined,
    },
    {
      n: '1',
      ok: topsOk,
      rule: '행 구분 → 행 사이 간격 없이 하단 구분선으로 표기하고, 상단 구분선은 첫 행에만 표기한다.',
      now: ready ? `상단 구분선: 첫 행 ${name(0)} · 행 ${rows.length}개` : undefined,
      why: '상단 구분선이 첫 행이 아닌 곳에 있거나 빠졌습니다.',
    },
    {
      n: '1-2',
      ok: ready && both === 0,
      rule: '필수 표시와 정보 아이콘 → 한 머리 칸에 동시에 노출하지 않는다.',
      now: `필수 표시 ${nReq}개 · 정보 아이콘 ${nInfo}개 — 위 설정에서 한 머리 칸에 하나만 고를 수 있습니다`,
    },
    {
      n: '1-5',
      ok: ready && dotsMiss.length === 0,
      rule: '내용 칸 값이 2행 이상이고 각 행이 별개 항목이면 → 값을 한 행에 하나씩 나열하고, 각 행 앞에 점 아이콘을 노출한다.',
      now: ready ? (multi.length ? `점 아이콘: ${multi.map(([i, k]) => `${name(i)} ${k}항목 · 점 ${meas[i].dots}개`).join(' / ')}` : '여러 항목 값 없음 — 값을 여러 줄로 나눠 보세요') : undefined,
      why: dotsMiss.length ? `${dotsMiss.map(([i, k]) => `${name(i)} ${k}항목에 점 ${meas[i].dots}개`).join(' · ')} — 항목마다 점 아이콘이 있어야 합니다.` : undefined,
    },
    {
      n: '1-5',
      ok: ready && dotsExtra.length === 0,
      rule: '그 외 → 점 아이콘을 미노출한다.',
      sub: '(예외: 한 값이 길어 줄바꿈된 경우 점 아이콘 미노출)',
      now: ready ? (longOne.length ? `한 값 줄바꿈: ${longOne.map(([i]) => `${name(i)} ${meas[i].cl}줄 · 점 ${meas[i].dots}개`).join(' / ')}` : `점 아이콘 없는 값 ${rows.length - multi.length}개 — [한 값이 긴 내용]을 눌러 보세요`) : undefined,
      why: dotsExtra.length ? `${dotsExtra.map(([i]) => name(i)).join(' · ')} — 한 값인데 점 아이콘이 있습니다.` : undefined,
    },
    {
      n: '1-4',
      ok: badDates.length === 0,
      rule: "날짜 → 'YYYY.MM.DD' 형식으로 표기한다.",
      why: `${badDates.map((x) => `'${x}'`).join(' · ')} — 이 형식이 아닙니다.`,
    },
    {
      n: '1-1',
      ok: badLabels.length === 0,
      rule: '항목명 → 짧은 명사형으로 표기한다.',
      why: badLabels.map(([i, l]) => (l ? `'${l}' — 문장형입니다.` : `${i + 1}행 항목명이 비어 있습니다.`)).join(' '),
    },
    {
      n: '1',
      ok: 'tbd',
      rule: "(TBD) 값이 없는 항목 표기: '-'로 표기할지, 행을 미노출할지 여부 (담당자 확정)",
      now: empty.length ? `${empty.map(([i]) => name(i)).join(' · ')} 값이 비어 있어 내용 칸을 비워 두었습니다` : undefined,
      hot: empty.length > 0,
    },
    {
      n: '1-3',
      ok: 'tbd',
      rule: '(TBD) 정보 아이콘 동작: 마우스 오버로 툴팁을 노출할지, 선택으로 노출할지 여부와 문구 (담당자 확정)',
      now: info !== null ? `'${info || '(항목명 없음)'}' 정보 아이콘을 눌렀습니다 — 동작이 정해지지 않아 아무것도 띄우지 않습니다` : undefined,
      hot: info !== null,
    },
  ];
  const bad = rules.filter((r) => r.ok === false).length;

  return (
    <Stack gap={16}>
      {/* 예시 설정 (블록 밖): 고칠 행 · 항목명 · 머리 칸 표시 · 값 · 행 추가 / 지우기 · 예시 */}
      <Stack gap={12}>
        <Row gap={8} wrap style={{ rowGap: tok('space-8') }}>
          <Text size={12} tone="muted" style={{ flexShrink: 0, width: KEY_W }}>
            고칠 행
          </Text>
          <Select ref={pick} size="small" aria-label="고칠 행" options={rows.map((r, i) => ({ value: String(r.id), label: `${i + 1}행 · ${r.label || '(항목명 없음)'}` }))} value={String(cur.id)} onChange={(v) => setSel(Number(v))} width={W(6)} minWidth={0} />
          <Button type="square" appearance="secondary" size="small" label="행 추가" showLeadingIcon leadingIcon="line/plus" disabled={!next} onClick={add} />
          <Button type="square" appearance="secondary" size="small" label="이 행 지우기" showLeadingIcon leadingIcon="line/delete" disabled={rows.length <= 1} onClick={remove} />
        </Row>
        <Row gap={8} wrap style={{ rowGap: tok('space-8') }}>
          <Text size={12} tone="muted" style={{ flexShrink: 0, width: KEY_W }}>
            항목명
          </Text>
          <TextField size="small" aria-label="항목명" placeholder="항목명을 입력하세요" value={cur.label} onChange={(v) => patch(cur.id, { label: v })} maxLength={20} width={W(6)} />
          <Text size={12} tone="muted" style={{ flexShrink: 0, marginLeft: tok('space-16') }}>
            머리 칸 표시
          </Text>
          <RadioGroup
            size="medium"
            aria-label="머리 칸 표시"
            value={cur.mark}
            onValueChange={(v) => patch(cur.id, { mark: v as Mark })}
            options={[
              { value: 'none', label: '없음' },
              { value: 'required', label: '필수 표시' },
              { value: 'info', label: '정보 아이콘' },
            ]}
          />
        </Row>
        <Row gap={8} align="flex-start">
          <Text size={12} tone="muted" style={{ flexShrink: 0, width: KEY_W, paddingTop: tok('space-8') }}>
            값
          </Text>
          <Stack gap={4} style={{ flex: '1 1 0' }}>
            <TextArea aria-label="값" placeholder="값을 입력하세요" value={cur.value} onChange={(v) => patch(cur.id, { value: v })} showResizeHandle={false} width="100%" style={{ maxWidth: W(14) }} />
            <Text size={12} tone="faint">
              한 줄에 항목 하나 — 2줄 이상이면 별개 항목으로 보고 각 줄 앞에 점 아이콘을 붙입니다
            </Text>
          </Stack>
        </Row>
        <Row gap={6} wrap style={{ rowGap: tok('space-6') }}>
          <Text size={12} tone="muted" style={{ flexShrink: 0, width: KEY_W }}>
            예시
          </Text>
          {EXAMPLES.map((e) => (
            <Button key={e.name} type="square" appearance="secondary" size="small" label={e.name} onClick={() => example(e)} />
          ))}
        </Row>
      </Stack>

      {/* 화면: 세로형 표 (상태 그림과 같은 그리기) */}
      <Card pad={24}>
        {/* (컴포넌트 미정의) 머리 칸 항목명 줄바꿈: DS TableHeader 항목명은 한 줄 고정(인라인 white-space: nowrap)이고 줄바꿈 속성이 없다.
            스펙 '머리 칸 항목명이 길면 → 2행으로 줄바꿈한다.'를 보이려고, DOM은 건드리지 않고 이 예시 표 상자 안으로만 범위를 묶은 스타일로 줄바꿈을 연다 */}
        <style>{VWRAP_CSS}</style>
        <div ref={grid} data-demo="table-vertical" style={{ display: 'grid', gridTemplateColumns: `fit-content(${HEAD_MAX}) ${FR}`, minWidth: 0 }}>
          {rows.map((r, i) => {
            const items = itemsOf(r.value);
            return (
              <Fragment key={r.id}>
                <TableHeader label={r.label} showSecondLabel={false} showRequired={r.mark === 'required'} showInfo={r.mark === 'info'} onInfo={() => setInfo(r.label)} showTopDivider={i === 0} width="100%" />
                <TableCell showTopDivider={i === 0} width="100%">
                  {items.length > 1 ? (
                    <Stack gap={4}>
                      {items.map((x, k) => (
                        <TableCellText key={k} type="bullet" text={x} style={{ width: 'auto' }} />
                      ))}
                    </Stack>
                  ) : (
                    <TableCellText text={items[0] ?? ''} style={{ width: 'auto', minWidth: 0 }} />
                  )}
                </TableCell>
              </Fragment>
            );
          })}
        </div>
      </Card>

      {/* 규칙 확인: 디스크립션 원문 · 지금 표가 맞는지 */}
      <Stack gap={8}>
        <Text size={14} weight={600} tone={bad ? 'danger' : 'strong'}>
          {bad ? `규칙에 맞지 않는 곳 ${bad}개` : '규칙에 모두 맞습니다'}
        </Text>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
          {rules.map((r) => (
            <li key={r.rule} style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-8') }}>
              <span style={{ display: 'inline-flex', flexShrink: 0, paddingTop: tok('space-2'), color: tok(r.ok === 'tbd' ? 'color-fg-neutral-faint' : r.ok ? 'color-fg-success-strongest' : 'color-fg-danger-strong') }}>
                <Icon name={r.ok === 'tbd' ? 'line/info' : r.ok ? 'line/check' : 'line/close'} size={tok('size-16')} />
              </span>
              <Stack gap={2}>
                <Text size={14} tone={r.ok === false || r.hot ? 'strong' : 'muted'}>
                  <Text size={12} tone="faint" style={{ marginRight: tok('space-6') }}>
                    {r.n}
                  </Text>
                  {r.rule}
                  {r.sub ? <span style={{ display: 'block', paddingLeft: tok('space-16') }}>{r.sub}</span> : null}
                  {r.ok === true ? <span className="sr"> 맞음</span> : r.ok === 'tbd' ? <span className="sr"> 담당자 확정 전</span> : null}
                </Text>
                {r.ok === false && r.why ? (
                  <Text size={14} tone="danger">
                    {r.why}
                  </Text>
                ) : null}
                {r.now ? (
                  <Text size={12} tone={r.hot ? 'brand' : 'faint'}>
                    {r.now}
                  </Text>
                ) : null}
              </Stack>
            </li>
          ))}
        </ul>
      </Stack>
    </Stack>
  );
}

export const vertical: Record<string, FC> = {
  table_vertical: () => (
    <Try hint="고칠 행을 골라 항목명 · 값 · 머리 칸 표시(필수 · 정보)를 바꾸거나 [행 추가] · [이 행 지우기]를 눌러 보세요. 머리 칸 폭이 가장 긴 항목명에 맞춰 모든 행이 함께 바뀌고, 첫 행만 상단 구분선이 붙으며, 값을 여러 줄로 나누면 각 줄 앞에 점 아이콘이 붙습니다. 아래에서 디스크립션 규칙에 맞는지 바로 확인됩니다.">
      <VerticalDemo />
    </Try>
  ),
};
