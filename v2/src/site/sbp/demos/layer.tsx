// SB 블록 직접 해보기 · 레이어 · 알림 · 제출 (alert · dialog · popup_full · popup_fixed · sidepanel_basic · snackbar · toast · action_bottom). 틀과 규칙은 ./kit.tsx
// 스펙의 열기 · 닫기 · 표시 · 제출 규칙을 화면 안 상태로만 흉내 낸다. 팝업 · 패널은 예시 틀 안에서만 열리고 딤도 예시 틀만 덮는다. 서버 호출 없음.
// 기능정의서 FN-402(BR-402-01 · 03): 스펙에 열기 · 닫기 · 표시 · 제출 규칙이 있는 8개 — 12-22 사용자 요청(문서 담당 세션 전달)
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import { Alert, Button, Checkbox, Dialog, GridCell, GridHeader, GridText, SidePanel, Snackbar, TextField, Toast, tok } from '../../../ds';
import { Select } from '../pick';
import type { FC } from 'react';
import { Icon } from '../../../ds/shared';
import { Card, Row, Stack, Text } from '../kit';
import { Pair } from '../previews/parts';
import { Pop } from '../previews/popup';
import { Try } from './kit';

// ---------- 공통 ----------

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/** 딤 층 하나: 예시 틀(부모 relative)을 덮고 가운데(또는 지정 위치)에 내용. 딤 클릭 · Esc · Tab 가두기 */
function Dim({ children, onDim, onEsc, focus, pad = 'space-24' }: { children: ReactNode; onDim?: () => void; onEsc?: () => void; focus?: string; pad?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const mid = useRef<HTMLDivElement>(null);
  // 열 때 첫 포커스(focus 선택자 → 첫 포커스 가능 요소), 닫힐 때 연 자리로 되돌림
  useLayoutEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const el = (focus && box.current?.querySelector<HTMLElement>(focus)) || box.current?.querySelector<HTMLElement>(FOCUSABLE);
    el?.focus({ preventScroll: true });
    return () => {
      if (back && document.contains(back)) back.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onEsc?.();
    }
    if (e.key !== 'Tab' || !box.current) return;
    const L = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null);
    if (!L.length) return;
    const [a, z] = [L[0], L[L.length - 1]];
    if (e.shiftKey && document.activeElement === a) (e.preventDefault(), z.focus());
    else if (!e.shiftKey && document.activeElement === z) (e.preventDefault(), a.focus());
  };
  return (
    <div
      ref={box}
      role="presentation"
      onMouseDown={(e) => {
        // 딤 = 바깥 층이나 가운데 맞춤 틀(상자 옆 빈 곳)을 누른 것. 기본 동작을 막아 포커스가 body로 빠지지 않게 한다
        // (빠지면 Esc · Tab 가두기가 먹지 않고, 딤으로 닫을 때 연 자리로 돌아간 포커스도 다시 잃는다 — 12-30 검토)
        if (e.target !== e.currentTarget && e.target !== mid.current) return;
        e.preventDefault();
        onDim?.();
      }}
      onKeyDown={key}
      style={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', padding: tok(pad), background: tok('color-bg-backdrop'), overflow: 'auto' }}
    >
      {/* margin auto: 예시 틀보다 높아도 위가 잘리지 않고 스크롤된다 */}
      <div ref={mid} style={{ margin: 'auto', display: 'flex', justifyContent: 'center', width: '100%', minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}

/** 예시 화면: 뒤 화면 + (있으면) 아래 가운데 알림 + 딤 층. 딤이 덮는 동안 뒤 화면은 누를 수 없다 */
function Screen({ children, notice, layers, minH }: { children: ReactNode; notice?: ReactNode; layers?: ReactNode; minH?: string }) {
  return (
    <div style={{ position: 'relative', minHeight: minH, borderRadius: tok('radius-8'), overflow: 'hidden', background: tok('color-bg-neutral-faint'), padding: tok('space-16') }}>
      {children}
      {notice ? (
        <div aria-live="polite" style={{ position: 'absolute', left: '50%', bottom: tok('space-16'), transform: 'translateX(-50%)', zIndex: 1, display: 'flex', justifyContent: 'center', whiteSpace: 'nowrap' }}>
          {notice}
        </div>
      ) : (
        <div aria-live="polite" />
      )}
      {layers}
    </div>
  );
}

/** 예시 아래 한 줄: 방금 일어난 일 */
const Log = ({ children }: { children?: ReactNode }) => (
  <Text size={14} tone="muted" style={{ minHeight: tok('size-20') }}>
    {children ? <>최근 동작 · {children}</> : '\u00a0'}
  </Text>
);

/** 흉내 옵션 (실패 등) */
const Opt = ({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) => (
  <Checkbox size="medium" label={label} selection={on ? 'checked' : 'unchecked'} onSelectionChange={(s) => set(s === 'checked')} />
);

/**
 * 저절로 닫히는 알림 시간: key가 바뀌면 ms부터 다시 센다. 마우스를 올리면 멈추고, 벗어나면 처음부터 다시 센다(스펙 '벗어나면 다시 셈').
 * ms가 null이면 시간 제한 없음
 */
function useAutoClose(key: number, ms: number | null, onDone: () => void) {
  // 남은 시간은 알림(key)마다 따로 센다 — 직전 알림의 남은 시간이 새 알림을 바로 닫지 않게
  const [st, setSt] = useState({ key: 0, left: 0, hold: false });
  const cur = st.key === key ? st : { key, left: ms ?? 0, hold: false };
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    setSt({ key, left: ms ?? 0, hold: false });
  }, [key, ms]);
  useEffect(() => {
    if (!key || ms == null || cur.hold) return;
    const id = window.setInterval(() => setSt((s) => (s.key === key ? { ...s, left: s.left - 250 } : s)), 250);
    return () => window.clearInterval(id);
  }, [key, ms, cur.hold]);
  useEffect(() => {
    if (key && ms != null && st.key === key && !st.hold && st.left <= 0) done.current();
  }, [key, ms, st]);
  const hover = {
    onMouseEnter: () => setSt((s) => (s.key === key ? { ...s, hold: true } : s)),
    onMouseLeave: () => setSt((s) => (s.key === key ? { ...s, hold: false, left: ms ?? 0 } : s)),
  };
  return { left: cur.left, hold: cur.hold, hover };
}

/** 토스트 하나 (4초, 마우스를 올리면 멈춤). show로 새 알림이 직전 것을 대체 */
function useToast(): [ReactNode, (m: string, status?: ToastStatus) => void] {
  const [t, setT] = useState<{ m: string; s: ToastStatus; k: number } | null>(null);
  const k = t?.k ?? 0;
  const { hover } = useAutoClose(t ? k : 0, 4000, () => setT(null));
  return [t ? <span {...hover}><Toast key={k} status={t.s} message={t.m} /></span> : null, (m, s = 'success') => setT((x) => ({ m, s, k: (x?.k ?? 0) + 1 }))];
}
type ToastStatus = 'default' | 'success' | 'warning' | 'loading';

/** 표 한 벌 (DS GridHeader · GridCell). on = 강조할 행(사이드 패널을 연 행 · 방금 고친 행) */
function Table({ cols, rows, on, widths }: { cols: string[]; rows: { key: string; cells: ReactNode[] }[]; on?: string | null; widths?: string[] }) {
  return (
    <div role="table" style={{ display: 'grid', gridTemplateColumns: cols.map((_, i) => widths?.[i] ?? 'minmax(0, 1fr)').join(' '), minWidth: 0, background: tok('color-bg-base') }}>
      {cols.map((c) => (
        <GridHeader key={c} label={c} showSort={false} width="100%" />
      ))}
      {rows.flatMap((r) =>
        r.cells.map((c, i) => (
          <GridCell key={`${r.key}-${i}`} state={on === r.key ? 'selected' : 'default'} width="100%">
            {typeof c === 'string' ? <GridText text={c} /> : c}
          </GridCell>
        )),
      )}
    </div>
  );
}

/** 표 안 글자 링크 + 여는 것을 알리는 아이콘(팝업 external-link · 사이드 패널 side-panel) */
const OpenLink = ({ label, icon, onClick }: { label: string; icon: 'line/external-link' | 'line/side-panel'; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-4'), padding: 0, border: 0, background: 'transparent', cursor: 'pointer', font: 'inherit', color: tok('color-fg-brand-strong-default'), textDecoration: 'underline', minWidth: 0 }}
  >
    <Text size={14} style={{ color: 'inherit' }}>
      {label}
    </Text>
    <Icon name={icon} size={tok('size-16')} />
  </button>
);

const fill: CSSProperties = { flex: '1 1 0' };

// ---------- alert ----------

function AlertDemo() {
  const [open, setOpen] = useState(false);
  const [how, setHow] = useState('');
  const close = (h: string) => (setOpen(false), setHow(`${h}로 닫힘 · 여는 버튼으로 포커스 복귀`));
  return (
    <Try hint="[일괄 처리 실행]을 누르면 결과 Alert이 뜹니다. 확인 · Esc · 딤(바깥) 클릭이 모두 같은 닫기이고, 닫히면 포커스가 여는 버튼으로 돌아갑니다. 떠 있는 동안 뒤 화면은 누를 수 없습니다.">
      <Stack gap={8}>
        <Screen
          minH={`calc(${tok('size-82')} * 4)`}
          layers={
            open ? (
              <Dim focus=".ds-alert__actions button" onDim={() => close('딤 클릭')} onEsc={() => close('Esc')}>
                <Alert title="일괄 처리 결과" message="총 20건 중 18건 처리, 2건 실패. 실패 건은 목록에서 확인 후 다시 시도하세요." actionLabel="확인" onConfirm={() => close('확인')} />
              </Dim>
            ) : null
          }
        >
          <Card>
            <Row gap={12} wrap>
              <Text weight={500}>요금제 일괄 변경 · 20건 선택</Text>
              <span style={fill} />
              <Button appearance="primary" size="medium" label="일괄 처리 실행" onClick={() => (setOpen(true), setHow(''))} />
            </Row>
          </Card>
        </Screen>
        <Log>{how}</Log>
      </Stack>
    </Try>
  );
}

// ---------- dialog ----------

const PLAN_ROWS = [
  { id: 'P-101', name: '5G 프리미엄', group: '개인 요금제' },
  { id: 'P-102', name: '5G 스탠다드', group: '개인 요금제' },
  { id: 'P-103', name: 'LTE 베이직', group: '개인 요금제' },
  { id: 'P-104', name: '데이터 쉐어링', group: '개인 요금제' },
];

function DialogDemo() {
  const [rows, setRows] = useState(PLAN_ROWS);
  const [sel, setSel] = useState<string[]>(['P-101', 'P-102']);
  const [ask, setAsk] = useState<'delete' | 'move' | null>(null);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const close = (h: string) => (setAsk(null), setLog(`${h} · 아무것도 바뀌지 않음`));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const n = sel.length;
  const run = () => {
    if (ask === 'delete') {
      setRows((r) => r.filter((x) => !sel.includes(x.id)));
      say(`${n}건을 삭제했습니다.`);
      setLog('삭제 실행 · Dialog가 닫힌 뒤 토스트');
    } else {
      setRows((r) => r.map((x) => (sel.includes(x.id) ? { ...x, group: '법인 요금제' } : x)));
      say(`${n}건을 ‘법인 요금제’로 이동했습니다.`);
      setLog('이동 실행 · Dialog가 닫힌 뒤 토스트');
    }
    setSel([]);
    setAsk(null);
  };
  return (
    <Try hint="항목을 고르고 [삭제](위험 Dialog · 실행 버튼 danger) 또는 [그룹 이동](확인 Dialog · 실행 버튼 primary)을 눌러 보세요. 취소 · 닫기(X) · Esc로만 닫히고, 딤을 눌러도 닫히지 않습니다.">
      <Stack gap={8}>
        <Screen
          minH={`calc(${tok('size-82')} * 4)`}
          notice={toast}
          layers={
            ask ? (
              <Dim onDim={() => setLog('딤 클릭 · Dialog는 닫히지 않음')} onEsc={() => close('Esc로 닫힘')}>
                {ask === 'delete' ? (
                  <Dialog title="항목 삭제" message={`선택한 ${n}건이 삭제되며 복구할 수 없습니다.`} secondaryLabel="취소" primaryLabel="삭제" primaryVariants="danger" onSecondary={() => close('취소')} onClose={() => close('닫기(X)')} onPrimary={run} />
                ) : (
                  <Dialog
                    title="그룹 이동"
                    message={`선택한 ${n}건을 ‘법인 요금제’ 그룹으로 이동합니다. 이동하면 대상 그룹의 요금 조건이 함께 적용됩니다.`}
                    secondaryLabel="취소"
                    primaryLabel="이동"
                    onSecondary={() => close('취소')}
                    onClose={() => close('닫기(X)')}
                    onPrimary={run}
                  />
                )}
              </Dim>
            ) : null
          }
        >
          <Card>
            <Stack gap={12}>
              <Row gap={8} wrap>
                <Text weight={500}>{`요금제 ${rows.length}건 · 선택 ${n}건`}</Text>
                <span style={fill} />
                <Button appearance="secondary" size="medium" label="그룹 이동" disabled={!n} onClick={() => setAsk('move')} />
                <Button appearance="danger" size="medium" label="삭제" disabled={!n} onClick={() => setAsk('delete')} />
              </Row>
              {rows.length ? (
                <Stack gap={8}>
                  {rows.map((r) => (
                    <Row key={r.id} gap={12}>
                      <Checkbox size="medium" label={`${r.id} ${r.name}`} selection={sel.includes(r.id) ? 'checked' : 'unchecked'} onSelectionChange={() => toggle(r.id)} />
                      <Text size={14} tone="muted">
                        {r.group}
                      </Text>
                    </Row>
                  ))}
                </Stack>
              ) : (
                <Text tone="muted">남은 항목이 없습니다. [처음 상태로]를 눌러 다시 해 보세요.</Text>
              )}
            </Stack>
          </Card>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

// ---------- popup_full ----------

const SUBS = [
  { key: 's1', no: '010-1234-5678', name: '홍*동', plan: '5G 프리미엄' },
  { key: 's2', no: '010-2345-6789', name: '김*수', plan: '5G 스탠다드' },
  { key: 's3', no: '010-3456-7890', name: '이*영', plan: 'LTE 베이직' },
  { key: 's4', no: '010-4567-8901', name: '박*민', plan: '5G 프리미엄' },
  { key: 's5', no: '010-5678-9012', name: '최*희', plan: '5G 스탠다드' },
];

function PopupFullDemo() {
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [plans, setPlans] = useState<Record<string, string>>({});
  const [fail, setFail] = useState(false);
  const [err, setErr] = useState(false);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const close = (h: string) => (setOpen(false), setSel([]), setLog(`${h}로 닫힘 · 여는 아이콘으로 포커스 복귀`));
  const apply = () => {
    if (fail) return setErr(true);
    setPlans((p) => ({ ...p, ...Object.fromEntries(sel.map((k) => [k, '5G 스탠다드'])) }));
    setOpen(false);
    say(`${sel.length}건에 변경을 적용했습니다.`);
    setLog(`변경 적용 · 팝업을 닫고 기준 화면의 ${sel.length}건만 갱신`);
    setSel([]);
  };
  const row = (s: (typeof SUBS)[number]) => ({
    key: s.key,
    cells: [
      <Checkbox size="medium" label={s.no} selection={sel.includes(s.key) ? 'checked' : 'unchecked'} onSelectionChange={() => setSel((x) => (x.includes(s.key) ? x.filter((k) => k !== s.key) : [...x, s.key]))} />,
      s.name,
      plans[s.key] ?? s.plan,
    ],
  });
  return (
    <Try hint="여는 아이콘(사각형 밖으로 나가는 화살표)을 누르면 딤과 전체 화면 팝업이 함께 열립니다. 닫기(X) · [닫기] · Esc로 닫히고 딤 클릭으로는 닫히지 않습니다. 행을 골라 [요금제 일괄 변경]을 누르면 팝업을 닫고 기준 화면을 갱신합니다. ‘저장 실패’를 켜면 팝업 위에 Alert이 뜨고 팝업은 그대로 남습니다.">
      <Stack gap={8}>
        <Opt label="저장 실패로 흉내" on={fail} set={setFail} />
        <Screen
          minH={`calc(${tok('size-82')} * 8)`}
          notice={toast}
          layers={
            <>
              {open ? (
                <Dim pad="space-12" onDim={() => setLog('딤 클릭 · 전체 화면 팝업은 닫히지 않음')} onEsc={() => (err ? setErr(false) : close('Esc'))}>
                  <Pop
                    size="large"
                    title="가입자 목록"
                    badge="조회/수정"
                    onClose={() => close('닫기(X)')}
                    footer={
                      <>
                        <Button appearance="base" size="xlarge" label="닫기" onClick={() => close('[닫기]')} />
                        <Button appearance="primary" size="xlarge" label="요금제 일괄 변경" disabled={!sel.length} onClick={apply} />
                      </>
                    }
                  >
                    <Row gap={8} wrap>
                      <Text size={14} weight={500}>{`총 ${SUBS.length}건 · 선택 ${sel.length}건`}</Text>
                      <span style={fill} />
                      <Button appearance="base" size="small" label="선택 해제" disabled={!sel.length} onClick={() => setSel([])} />
                    </Row>
                    <Table cols={['회선번호', '고객명', '요금제']} rows={SUBS.map(row)} />
                    <Text size={14} tone="muted">
                      1 / 1 페이지
                    </Text>
                  </Pop>
                </Dim>
              ) : null}
              {open && err ? (
                <Dim focus=".ds-alert__actions button" onDim={() => setErr(false)} onEsc={() => setErr(false)}>
                  <Alert title="저장하지 못했습니다" message="잠시 후 다시 시도해 주세요. 고른 항목은 그대로 남아 있습니다." actionLabel="확인" onConfirm={() => (setErr(false), setLog('저장 실패 · 팝업은 닫지 않고 그 자리에서 알림(팝업 위 Alert 허용)'))} />
                </Dim>
              ) : null}
            </>
          }
        >
          <Card>
            <Stack gap={12}>
              <Row gap={8}>
                <Text weight={500}>{`가입자 목록 · 총 ${SUBS.length}건`}</Text>
                <span style={fill} />
                <Button type="icon" size="medium" icon="line/external-link" label="전체 화면 팝업 열기" onClick={() => (setOpen(true), setLog(''))} />
              </Row>
              <Table cols={['회선번호', '고객명', '요금제']} rows={SUBS.slice(0, 3).map((s) => ({ key: s.key, cells: [s.no, s.name, plans[s.key] ?? s.plan] }))} />
            </Stack>
          </Card>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

// ---------- popup_fixed ----------

const DISPLAYS = [
  { key: 'd1', title: '연말 요금제 혜택', from: '2026.12.01', text: '연말까지 5G 요금제 가입 시 첫 달 50% 할인' },
  { key: 'd2', title: '가족 결합 안내', from: '2026.11.15', text: '가족 3명 이상 결합 시 월 요금 할인' },
  { key: 'd3', title: '데이터 쉐어링', from: '2026.10.01', text: '태블릿 · 워치와 데이터를 나눠 쓰기' },
];

function PopupFixedDemo() {
  const [items, setItems] = useState(DISPLAYS);
  const [at, setAt] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [draft, setDraft] = useState('');
  const [fail, setFail] = useState(false);
  const [err, setErr] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const cur = items.find((x) => x.key === at);
  const close = (h: string) => (setAt(null), setEdit(false), setLog(`${h}로 닫힘 · 여는 링크로 포커스 복귀`));
  const save = () => {
    if (fail) return setErr(true);
    setItems((L) => L.map((x) => (x.key === at ? { ...x, text: draft.trim() } : x)));
    setDone(at);
    setAt(null);
    setEdit(false);
    say('저장했습니다.');
    setLog('저장 · 팝업을 닫고 기준 화면의 바뀐 행만 갱신(강조)');
  };
  return (
    <Try hint="표의 전시명(팝업 아이콘)을 누르면 가운데 고정 팝업이 조회 상태로 열립니다. [수정]을 누르면 같은 팝업이 조회/수정 상태로 바뀝니다(새 팝업을 쌓지 않음). 닫기(X) · [닫기] · [취소] · Esc로 닫히고 딤 클릭으로는 닫히지 않습니다.">
      <Stack gap={8}>
        <Opt label="저장 실패로 흉내" on={fail} set={setFail} />
        <Screen
          minH={`calc(${tok('size-82')} * 5)`}
          notice={toast}
          layers={
            <>
              {cur ? (
                <Dim onDim={() => setLog('딤 클릭 · 팝업은 닫히지 않음')} onEsc={() => (err ? setErr(false) : close('Esc'))}>
                  <Pop
                    title="전시정보"
                    badge={edit ? '조회/수정' : '조회'}
                    onClose={() => close('닫기(X)')}
                    footer={
                      edit ? (
                        <>
                          <Button appearance="base" size="xlarge" label="취소" onClick={() => close('[취소]')} />
                          <Button appearance="primary" size="xlarge" label="저장" disabled={!draft.trim()} onClick={save} />
                        </>
                      ) : (
                        <Button appearance="base" size="xlarge" label="닫기" onClick={() => close('[닫기]')} />
                      )
                    }
                  >
                    <Pair k="전시명" v={cur.title} />
                    <Pair k="노출 시작" v={cur.from} />
                    {edit ? (
                      <TextField size="medium" label="노출 문구" showLabel importance="required" value={draft} onChange={setDraft} width="100%" />
                    ) : (
                      <>
                        <Pair k="노출 문구" v={cur.text} />
                        <Row gap={8}>
                          <Button type="text" appearance="accent" size="medium" label="수정" onClick={() => (setEdit(true), setDraft(cur.text), setLog('같은 팝업을 조회/수정 상태로 바꿈'))} />
                        </Row>
                      </>
                    )}
                  </Pop>
                </Dim>
              ) : null}
              {cur && err ? (
                <Dim focus=".ds-alert__actions button" onDim={() => setErr(false)} onEsc={() => setErr(false)}>
                  <Alert title="저장하지 못했습니다" message="잠시 후 다시 시도해 주세요. 입력한 내용은 그대로 남아 있습니다." actionLabel="확인" onConfirm={() => (setErr(false), setLog('저장 실패 · 팝업은 닫지 않고 그 자리에서 알림'))} />
                </Dim>
              ) : null}
            </>
          }
        >
          <Card>
            <Table
              cols={['전시명', '노출 시작', '노출 문구']}
              widths={['max-content', 'max-content', 'minmax(0, 1fr)']}
              on={done}
              rows={items.map((x) => ({ key: x.key, cells: [<OpenLink label={x.title} icon="line/external-link" onClick={() => (setAt(x.key), setEdit(false), setDone(null), setLog(''))} />, x.from, x.text] }))}
            />
          </Card>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

// ---------- sidepanel_basic ----------

const PLANS = [
  { key: 'p1', name: '5G 프리미엄', st: '운영중', fee: '105,000원', mail: 'plan@sk.com' },
  { key: 'p2', name: '5G 스탠다드', st: '운영중', fee: '75,000원', mail: '' },
  { key: 'p3', name: 'LTE 베이직', st: '대기', fee: '33,000원', mail: '' },
];
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAIL_MSG = 'example@sk.com 형식으로 입력해 주세요';

function SidePanelDemo() {
  const [rows, setRows] = useState(PLANS);
  const [at, setAt] = useState<string | null>(null);
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ name: '', st: '', mail: '' });
  const [mailBad, setMailBad] = useState(false);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const cur = rows.find((r) => r.key === at);
  const openAt = (key: string, e: boolean) => {
    const r = rows.find((x) => x.key === key)!;
    setAt(key);
    setEdit(e);
    setF({ name: r.name, st: r.st, mail: r.mail });
    setMailBad(false);
    setLog(`${r.name} 행에서 ${e ? '편집' : '조회'} 상태로 열림 · 행 강조, 기준 화면은 딤 없이 그대로 조작 가능`);
  };
  const close = (h: string) => (setAt(null), setLog(`${h}로 닫힘 · 행 강조 해제`));
  const missing = !f.name.trim() || !f.st;
  const save = () => {
    if (f.mail && !MAIL.test(f.mail)) {
      setMailBad(true);
      setLog('저장 누름 · 형식 오류는 그 필드 아래 인라인으로');
      return;
    }
    setRows((L) => L.map((r) => (r.key === at ? { ...r, name: f.name.trim(), st: f.st, mail: f.mail } : r)));
    setAt(null);
    say('저장했습니다.');
    setLog('저장 · 패널을 닫고 행 강조 해제');
  };
  const body = cur ? (
    <Stack gap={16} style={{ padding: `${tok('space-4')} ${tok('side-panel-header-space-padding-x')} ${tok('space-16')}` }}>
      {edit ? (
        <>
          <TextField size="medium" label="요금제명" showLabel importance="required" value={f.name} onChange={(v) => setF({ ...f, name: v })} width="100%" />
          <Select size="medium" label="상태" showLabel importance="required" placeholder="상태 선택" options={['운영중', '대기', '중지']} value={f.st} onChange={(v) => setF({ ...f, st: v })} width="100%" showScrollbar={false} />
          <TextField
            size="medium"
            label="담당자 이메일"
            showLabel
            placeholder="example@sk.com"
            value={f.mail}
            onChange={(v) => (setF({ ...f, mail: v }), mailBad && (!v || MAIL.test(v)) && setMailBad(false))}
            onBlur={() => f.mail && !MAIL.test(f.mail) && setMailBad(true)}
            invalid={mailBad}
            showHelperText={mailBad}
            helperText={MAIL_MSG}
            width="100%"
          />
        </>
      ) : (
        <>
          <Pair k="요금제명" v={cur.name} />
          <Pair k="상태" v={cur.st} />
          <Pair k="월정액" v={cur.fee} />
          <Pair k="담당자 이메일" v={cur.mail || '없음'} />
        </>
      )}
    </Stack>
  ) : null;
  return (
    <Try hint="요금제명(사이드 패널 아이콘)을 누르면 조회 상태로, [편집]을 누르면 편집 상태로 오른쪽 패널이 열리고 그 행이 강조됩니다. 패널이 열려 있어도 표는 딤 없이 조작됩니다. 필수를 비우면 [저장]이 잠기고, 이메일 형식은 칸을 벗어날 때 그 칸 아래에 알립니다.">
      <Stack gap={8}>
        <Screen minH={`calc(${tok('size-82')} * 6)`} notice={toast}>
          <div style={{ display: 'flex', gap: tok('space-16'), alignItems: 'stretch', minWidth: 0 }}>
            <Card style={{ flex: '1 1 0', minWidth: 0 }}>
              <Table
                cols={['요금제명', '상태', '월정액', '']}
                widths={['minmax(0, 1fr)', 'max-content', 'max-content', 'max-content']}
                on={at}
                rows={rows.map((r) => ({
                  key: r.key,
                  cells: [<OpenLink label={r.name} icon="line/side-panel" onClick={() => openAt(r.key, false)} />, r.st, r.fee, <Button appearance="base" size="small" label="편집" onClick={() => openAt(r.key, true)} />],
                }))}
              />
            </Card>
            {cur ? (
              <SidePanel
                title="요금제 정보"
                showBadge
                badgeLabel={edit ? '편집' : '조회'}
                onClose={() => close('닫기(X)')}
                style={{ height: 'auto', flexShrink: 0 }}
                content={body}
                actions={
                  edit ? (
                    <>
                      <Button appearance="base" size="xlarge" label="취소" style={fill} onClick={() => close('[취소]')} />
                      <Button appearance="primary" size="xlarge" label="저장" style={fill} disabled={missing} onClick={save} />
                    </>
                  ) : (
                    <>
                      <Button appearance="base" size="xlarge" label="닫기" style={fill} onClick={() => close('[닫기]')} />
                      <Button appearance="primary" size="xlarge" label="편집" style={fill} onClick={() => openAt(cur.key, true)} />
                    </>
                  )
                }
              />
            ) : null}
          </div>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

// ---------- snackbar ----------

type Snack = { k: number; kind: 'normal' | 'ok' | 'fail' } | { k: number; kind: 'toast'; m: string };
const SNACK_ST = (ok: number, err: number) => [
  { tone: 'info' as const, label: '선택 건수', count: ok + err },
  { tone: 'success' as const, label: '정상처리 건수', count: ok },
  { tone: 'danger' as const, label: '오류 건수', count: err },
];

function SnackbarDemo() {
  const [n, setN] = useState<Snack | null>(null);
  const [ask, setAsk] = useState(false);
  const [log, setLog] = useState('');
  const show = (x: Omit<Snack, 'k'> & { m?: string }) => setN((p) => ({ ...(x as Snack), k: (p?.k ?? 0) + 1 }));
  const ms = !n ? null : n.kind === 'normal' ? 8000 : n.kind === 'toast' ? 4000 : null;
  const { left, hold, hover } = useAutoClose(n?.k ?? 0, ms, () => (setN(null), setLog('시간이 다 되어 저절로 닫힘')));
  const notice = !n ? null : n.kind === 'toast' ? (
    <span {...hover}>
      <Toast key={n.k} status="success" message={n.m} />
    </span>
  ) : (
    <span {...hover} role="status" style={{ display: 'flex' }}>
      <Snackbar
        key={n.k}
        title={n.kind === 'normal' ? '요금제 이용 현황' : '보관 처리 현황'}
        statuses={n.kind === 'fail' ? SNACK_ST(9, 1) : SNACK_ST(10, 0)}
        showAction={n.kind !== 'normal'}
        showClose={n.kind !== 'normal'}
        actionLabel={n.kind === 'fail' ? '오류 내역 보기' : '실행 취소'}
        onAction={() => (n.kind === 'fail' ? (setN(null), setLog('오류 내역 보기 · C-1003 이미 보관된 항목')) : (show({ kind: 'toast', m: '보관을 취소했습니다.' }), setLog('실행 취소 · 새 알림(토스트)이 스낵바를 대체')))}
        onClose={() => (setN(null), setLog('닫기로 닫힘'))}
      />
    </span>
  );
  return (
    <Try hint="버튼을 눌러 스낵바를 띄워 보세요. 알림만(Normal)은 8초 뒤 닫히고 마우스를 올리면 멈춥니다. 액션 포함은 닫기 전까지 남습니다. 한 번에 하나만 뜨고 새 알림이 직전 것(토스트 포함)을 대체합니다. [삭제 후 알림]은 Dialog가 닫힌 뒤에 뜹니다.">
      <Stack gap={8}>
        <Screen
          minH={`calc(${tok('size-82')} * 4)`}
          notice={notice}
          layers={
            ask ? (
              <Dim onEsc={() => (setAsk(false), setLog('Esc로 Dialog 닫힘 · 알림 없음'))}>
                <Dialog
                  title="보관함 비우기"
                  message="보관된 10건이 삭제되며 복구할 수 없습니다."
                  secondaryLabel="취소"
                  primaryLabel="삭제"
                  primaryVariants="danger"
                  onSecondary={() => (setAsk(false), setLog('취소 · 알림 없음'))}
                  onClose={() => (setAsk(false), setLog('닫기(X) · 알림 없음'))}
                  onPrimary={() => (setAsk(false), show({ kind: 'ok' }), setLog('Dialog가 닫힌 뒤 스낵바'))}
                />
              </Dim>
            ) : null
          }
        >
          <Card>
            <Stack gap={12}>
              <Text weight={500}>보관함 · 10건 선택</Text>
              <Row gap={8} wrap>
                <Button appearance="secondary" size="medium" label="이용 현황 알림(알림만)" onClick={() => (show({ kind: 'normal' }), setLog('알림만 · 8초 뒤 닫힘'))} />
                <Button appearance="secondary" size="medium" label="보관(전건 성공)" onClick={() => (show({ kind: 'ok' }), setLog('액션 포함 · 실행 취소'))} />
                <Button appearance="secondary" size="medium" label="보관(1건 실패)" onClick={() => (show({ kind: 'fail' }), setLog('액션 포함 · 오류 내역 보기'))} />
                <Button appearance="base" size="medium" label="토스트 띄우기" onClick={() => (show({ kind: 'toast', m: '저장했습니다.' }), setLog('토스트가 스낵바를 대체'))} />
                <Button appearance="danger" size="medium" label="삭제 후 알림" onClick={() => setAsk(true)} />
              </Row>
            </Stack>
          </Card>
        </Screen>
        <Text size={14} tone="muted">
          {!n ? '\u00a0' : ms == null ? '시간 제한 없음 · 닫기 전까지 유지' : hold ? '마우스를 올려 멈춤 · 벗어나면 처음부터 다시 셈' : `${Math.ceil(left / 1000)}초 뒤 닫힘`}
        </Text>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

// ---------- toast ----------

const TOASTS: [string, ToastStatus, string][] = [
  ['기본(진행 시작)', 'default', '내려받기를 시작했습니다.'],
  ['성공(저장)', 'success', '저장했습니다.'],
  ['경고(일부 제외)', 'warning', '이미 적용된 3건은 제외했습니다.'],
  ['로딩(재계산)', 'loading', '요금을 다시 계산하고 있습니다.'],
];

function ToastDemo() {
  const [t, setT] = useState<{ k: number; s: ToastStatus; m: string } | null>(null);
  const [log, setLog] = useState('');
  const show = (s: ToastStatus, m: string) => setT((p) => ({ k: (p?.k ?? 0) + 1, s, m }));
  const { left, hold, hover } = useAutoClose(t?.k ?? 0, 4000, () => (setT(null), setLog('4초가 지나 저절로 사라짐')));
  // 로딩은 2초 뒤 결과 토스트가 대체 (하나만 띄움)
  useEffect(() => {
    if (t?.s !== 'loading') return;
    const id = window.setTimeout(() => (show('success', '요금을 다시 계산했습니다.'), setLog('결과 토스트가 로딩 토스트를 대체')), 2000);
    return () => window.clearTimeout(id);
  }, [t]);
  return (
    <Try hint="버튼을 눌러 토스트를 띄워 보세요. 본문 아래 가운데에 한 줄로 뜨고 4초 뒤 사라집니다. 마우스를 올리면 멈추고 벗어나면 다시 셉니다. 닫기 · 액션 버튼은 없고, 새 토스트가 직전 것을 대체합니다.">
      <Stack gap={8}>
        <Screen
          minH={`calc(${tok('size-82')} * 3)`}
          notice={
            t ? (
              <span {...hover}>
                <Toast key={t.k} status={t.s} message={t.m} />
              </span>
            ) : null
          }
        >
          <Card>
            <Row gap={8} wrap>
              {TOASTS.map(([label, s, m]) => (
                <Button key={s} appearance="secondary" size="medium" label={label} onClick={() => (show(s, m), setLog(t ? '새 토스트가 직전 것을 대체' : `${label} 토스트`))} />
              ))}
            </Row>
          </Card>
        </Screen>
        <Text size={14} tone="muted">
          {!t ? '\u00a0' : hold ? '마우스를 올려 멈춤 · 벗어나면 처음부터 다시 셈' : `${Math.ceil(left / 1000)}초 뒤 사라짐`}
        </Text>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

// ---------- action_bottom ----------

function ActionBottomDemo() {
  const [name, setName] = useState('');
  const [plan, setPlan] = useState('');
  const [agree, setAgree] = useState(false);
  const [fail, setFail] = useState(false);
  const [ask, setAsk] = useState<'confirm' | 'fail' | null>(null);
  const [done, setDone] = useState(false);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const unmet = [!name.trim(), !plan, !agree].filter(Boolean).length;
  const submit = () => {
    if (fail) return (setAsk('fail'), setLog('제출 실패 · Alert으로 알리고 입력 내용은 그대로'));
    setAsk(null);
    setDone(true);
    setLog('제출 완료 · 같은 페이지에서 접수완료로 닫음(다른 페이지로 이동하지 않음)');
  };
  return (
    <Try hint="필수 항목 3개를 채우면 [신청제출]이 활성화되고 미충족 안내가 사라집니다. [신청제출]은 확인 Dialog를 한 번 거친 뒤 실행되고, 끝나면 같은 페이지에서 접수완료로 닫습니다. ‘제출 실패’를 켜면 Alert으로 알리고 입력은 그대로 남습니다.">
      <Stack gap={8}>
        <Opt label="제출 실패로 흉내" on={fail} set={setFail} />
        <Screen
          notice={toast}
          layers={
            ask === 'confirm' ? (
              <Dim onEsc={() => (setAsk(null), setLog('Esc · 제출하지 않음'))}>
                <Dialog title="신청 제출" message="입력한 내용으로 신청을 제출합니다. 제출 후에는 이 화면에서 고칠 수 없습니다." secondaryLabel="취소" primaryLabel="제출" onSecondary={() => (setAsk(null), setLog('취소 · 제출하지 않음'))} onClose={() => (setAsk(null), setLog('닫기(X) · 제출하지 않음'))} onPrimary={submit} />
              </Dim>
            ) : ask === 'fail' ? (
              <Dim focus=".ds-alert__actions button" onDim={() => setAsk(null)} onEsc={() => setAsk(null)}>
                <Alert title="제출하지 못했습니다" message="잠시 후 다시 시도해 주세요. 입력한 내용은 그대로 남아 있습니다." actionLabel="확인" onConfirm={() => setAsk(null)} />
              </Dim>
            ) : null
          }
        >
          <Stack gap={12}>
            <Card>
              <Stack gap={16}>
                <Text weight={500}>신규 가입 신청</Text>
                <Row gap={16} wrap align="flex-start">
                  <TextField size="medium" label="고객명" showLabel importance="required" value={name} onChange={setName} readOnly={done} />
                  <Select size="medium" label="요금제" showLabel importance="required" placeholder="요금제 선택" options={['5G 프리미엄', '5G 스탠다드', 'LTE 베이직']} value={plan} onChange={setPlan} disabled={done} showScrollbar={false} />
                </Row>
                <Checkbox size="medium" label="필수 약관에 동의합니다" selection={agree ? 'checked' : 'unchecked'} onSelectionChange={(s) => setAgree(s === 'checked')} disabled={done} />
              </Stack>
            </Card>
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: tok('space-8'), minHeight: tok('size-64'), boxSizing: 'border-box', padding: `${tok('space-8')} ${tok('space-24')}`, border: `${tok('border-width-thin')} solid ${tok('color-border-neutral-faint')}`, borderRadius: tok('radius-12'), background: tok('color-bg-base') }}>
              {done ? (
                <Row gap={8}>
                  <Icon name="filled/success" size={tok('size-20')} color={tok('color-fg-success-strongest')} />
                  <Text weight={500} style={{ color: tok('color-fg-success-strongest') }}>
                    접수완료 · 접수번호 R-20261222-0001
                  </Text>
                </Row>
              ) : unmet ? (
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
              ) : null}
              {done ? null : (
                <Row gap={8} style={{ marginLeft: 'auto', flexShrink: 0 }}>
                  <Button appearance="secondary" size="large" label="임시저장" onClick={() => (say('임시저장했습니다.'), setLog('임시저장 · 토스트'))} />
                  <Button appearance="primary" size="large" label="신청제출" showLeadingIcon leadingIcon="line/check" disabled={!!unmet} onClick={() => setAsk('confirm')} />
                </Row>
              )}
            </div>
          </Stack>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </Try>
  );
}

export const layer: Record<string, FC> = {
  alert: AlertDemo,
  dialog: DialogDemo,
  popup_full: PopupFullDemo,
  popup_fixed: PopupFixedDemo,
  sidepanel_basic: SidePanelDemo,
  snackbar: SnackbarDemo,
  toast: ToastDemo,
  action_bottom: ActionBottomDemo,
};
