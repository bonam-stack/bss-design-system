// SB 블록 직접 해보기 · 레이어 · 알림 (alert · dialog · popup_full · popup_fixed · snackbar · toast). 틀과 규칙은 ./kit.tsx
// 스펙의 열기 · 닫기 · 표시 규칙을 화면 안 상태로만 흉내 낸다. 팝업은 예시 틀 안에서만 열리고 딤도 예시 틀만 덮는다. 서버 호출 없음.
// 기능정의서 FN-402(BR-402-01 · 03): 스펙에 열기 · 닫기 · 표시 · 제출 규칙이 있는 8개 — 12-22 사용자 요청(문서 담당 세션 전달).
// 그중 sidepanel_basic은 ./sidepanel.tsx, action_bottom은 ./action.tsx의 새 예시로 옮겼다(12-30, 같은 키가 겹쳐 이쪽 것이 가려져 있던 것을 정리).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, KeyboardEvent, MutableRefObject, ReactNode } from 'react';
import { Alert, Button, Checkbox, Dialog, GridCell, GridHeader, GridText, Snackbar, TextField, Toast, tok } from '../../../ds';
import type { FC } from 'react';
import { Icon } from '../../../ds/shared';
import { Card, Row, Stack, Text } from '../kit';
import { Pair } from '../previews/parts';
import { Pop } from '../previews/popup';
import { Try } from './kit';

// ---------- 공통 ----------

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * DS Dialog · Modal(Pop)은 Esc를 스스로 받아 onClose를 부르고 이벤트를 멈춘다 — 딤 층 onEsc까지 오지 않고, onClose 하나가 닫기(X)와 Esc를 함께 받는다.
 * 그래서 딤 층(esc 속성)이 잡기 단계에서 Esc인지 적어 두고(다른 키 · 누르기면 지움), how()가 읽은 뒤 지운다(sidepanel.tsx escNow와 같은 방식)
 */
function useEscNow() {
  const ref = useRef(false);
  const how = (x: string) => {
    const esc = ref.current;
    ref.current = false;
    return esc ? 'Esc' : x;
  };
  return [ref, how] as const;
}

/**
 * 딤 층 하나: 예시 틀(부모 relative)을 덮고 가운데(또는 지정 위치)에 내용. 딤 클릭 · Tab 가두기 · Esc.
 * onEsc는 Esc를 스스로 받지 않는 내용(Alert)에만 온다. Dialog · Pop의 Esc는 그 onClose로 가고, esc(useEscNow)로 닫기(X)와 가린다
 */
function Dim({ children, onDim, onEsc, esc, focus, pad = 'space-24' }: { children: ReactNode; onDim?: () => void; onEsc?: () => void; esc?: MutableRefObject<boolean>; focus?: string; pad?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const mid = useRef<HTMLDivElement>(null);
  // 열 때 첫 포커스(focus 선택자 → 첫 포커스 가능 요소), 닫힐 때 연 자리로 되돌림.
  // 포커스가 이미 딤 층 밖의 다른 곳(예: [처음 상태로])에 있으면 되돌리지 않는다 — 예시를 새로 그리면서 사라질 연 자리로 옮겼다가 body로 빠지지 않게
  useLayoutEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const el = (focus && box.current?.querySelector<HTMLElement>(focus)) || box.current?.querySelector<HTMLElement>(FOCUSABLE);
    el?.focus({ preventScroll: true });
    return () => {
      const now = document.activeElement;
      const lost = !now || now === document.body || !!now.closest('[data-sbp-dim]');
      if (lost && back && document.contains(back)) back.focus({ preventScroll: true });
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
      data-sbp-dim=""
      onKeyDownCapture={(e) => {
        if (esc) esc.current = e.key === 'Escape';
      }}
      onPointerDownCapture={() => {
        if (esc) esc.current = false;
      }}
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

/**
 * 누른 단추가 곧 잠기거나(선택 0건) 사라지면(같은 팝업의 상태 바꿈) 포커스가 body로 빠져 Tab 가두기도 풀린다. 그럴 때 쓴다:
 * 다음 그리기가 끝난 뒤(딤 층이 연 자리로 포커스를 되돌린 다음) to()가 고른 칸 안의 첫 포커스 가능 요소로, 없으면 그 칸(tabIndex -1)으로 옮긴다
 */
function useFocusAfter() {
  const [req, setReq] = useState<{ to: () => HTMLElement | null | undefined } | null>(null);
  useEffect(() => {
    const box = req?.to();
    if (!box) return;
    const el = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].find((x) => x.offsetParent !== null) ?? box;
    el.focus({ preventScroll: true });
  }, [req]);
  return (to: () => HTMLElement | null | undefined) => setReq({ to });
}

/** 표 한 벌 (DS GridHeader · GridCell). on = 강조할 행(방금 고친 · 등록한 행) */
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

/** 표 안 글자 링크 + 팝업을 연다고 알리는 아이콘(사각형 밖으로 나가는 화살표) */
const OpenLink = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    onClick={onClick}
    style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-4'), padding: 0, border: 0, background: 'transparent', cursor: 'pointer', font: 'inherit', color: tok('color-fg-brand-strong-default'), textDecoration: 'underline', minWidth: 0 }}
  >
    <Text size={14} style={{ color: 'inherit' }}>
      {label}
    </Text>
    <Icon name="line/external-link" size={tok('size-16')} />
  </button>
);

const fill: CSSProperties = { flex: '1 1 0' };

// ---------- alert ----------

function AlertDemo() {
  const [open, setOpen] = useState(false);
  const [how, setHow] = useState('');
  // h = 조사까지 붙인 말('딤 클릭으로' · 'Esc로'): 받침에 따라 '로' · '으로'가 갈려 뒤에서 붙이지 않는다
  const close = (h: string) => (setOpen(false), setHow(`${h} 닫힘 · 여는 버튼으로 포커스 복귀`));
  return (
    <Stack gap={8}>
      <Screen
        minH={`calc(${tok('size-82')} * 4)`}
        layers={
          open ? (
            <Dim focus=".ds-alert__actions button" onDim={() => close('딤 클릭으로')} onEsc={() => close('Esc로')}>
              <Alert title="일괄 처리 결과" message="총 20건 중 18건 처리, 2건 실패. 실패 건은 목록에서 확인 후 다시 시도하세요." actionLabel="확인" onConfirm={() => close('확인으로')} />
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
  const [fail, setFail] = useState(false);
  const [err, setErr] = useState<'delete' | 'move' | null>(null);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const [esc, how] = useEscNow();
  const list = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const close = (h: string) => (setAsk(null), setLog(`${h} · 아무것도 바뀌지 않음`));
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const n = sel.length;
  const run = () => {
    setAsk(null);
    // 디스크립션 999-2 '(조건) : 실행 실패 또는 일부 실패 … (액션) : 얼럿 노출'. 얼럿으로 알린 결과에는 토스트를 함께 띄우지 않는다. 고른 항목은 그대로 둔다
    if (fail) return (setErr(ask), setLog(`${ask === 'delete' ? '삭제' : '이동'} 실패 · Dialog를 닫은 뒤 Alert(토스트 없음) · 고른 항목은 그대로`));
    if (ask === 'delete') {
      setRows((r) => r.filter((x) => !sel.includes(x.id)));
      say(`${n}건을 삭제했습니다.`);
      setLog('삭제 실행 · Dialog가 닫힌 뒤 토스트 · 선택이 0건이 되어 여는 버튼이 잠기므로 포커스는 목록으로');
    } else {
      setRows((r) => r.map((x) => (sel.includes(x.id) ? { ...x, group: '법인 요금제' } : x)));
      say(`${n}건을 ‘법인 요금제’로 이동했습니다.`);
      setLog('이동 실행 · Dialog가 닫힌 뒤 토스트 · 선택이 0건이 되어 여는 버튼이 잠기므로 포커스는 목록으로');
    }
    setSel([]);
    // 여는 버튼이 잠기면 딤 층이 포커스를 되돌릴 자리가 없다 → 목록의 첫 체크박스로(다 지웠으면 목록 자리로)
    focusAfter(() => list.current);
  };
  return (
    <Stack gap={8}>
      <Opt label="실행 실패로 흉내" on={fail} set={setFail} />
      <Screen
        minH={`calc(${tok('size-82')} * 4)`}
        notice={toast}
        layers={
          <>
            {ask ? (
              <Dim focus=".ds-dialog__secondaryAction" esc={esc} onDim={() => setLog('딤 클릭 · Dialog는 닫히지 않음')}>
                {ask === 'delete' ? (
                  <Dialog title="항목 삭제" message={`선택한 ${n}건이 삭제되며 복구할 수 없습니다.`} secondaryLabel="취소" primaryLabel="삭제" primaryVariants="danger" onSecondary={() => close('취소')} onClose={() => close(how('닫기(X)'))} onPrimary={run} />
                ) : (
                  <Dialog
                    title="그룹 이동"
                    message={`선택한 ${n}건을 ‘법인 요금제’ 그룹으로 이동합니다. 이동하면 대상 그룹의 요금 조건이 함께 적용되며 이전 그룹으로 되돌리려면 다시 이동해야 합니다.`}
                    secondaryLabel="취소"
                    primaryLabel="이동"
                    onSecondary={() => close('취소')}
                    onClose={() => close(how('닫기(X)'))}
                    onPrimary={run}
                  />
                )}
              </Dim>
            ) : null}
            {err ? (
              <Dim focus=".ds-alert__actions button" onDim={() => setErr(null)} onEsc={() => setErr(null)}>
                <Alert
                  title={err === 'delete' ? '항목 삭제 실패' : '그룹 이동 실패'}
                  message={`총 ${n}건 중 0건 처리, ${n}건 실패. 고른 항목은 그대로 남아 있으니 잠시 후 다시 시도하세요.`}
                  actionLabel="확인"
                  onConfirm={() => setErr(null)}
                />
              </Dim>
            ) : null}
          </>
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
            <div ref={list} tabIndex={-1}>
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
            </div>
          </Stack>
        </Card>
      </Screen>
      <Log>{log}</Log>
    </Stack>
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
  const [ask, setAsk] = useState(false);
  const [fail, setFail] = useState(false);
  const [err, setErr] = useState(false);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const [esc, how] = useEscNow();
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const n = sel.length;
  const close = (h: string) => (setOpen(false), setSel([]), setLog(`${h}로 닫힘 · 여는 아이콘으로 포커스 복귀`));
  // 디스크립션 999-2: [변경 적용] → 실행 확인 다이얼로그 → 실행 버튼 → 성공이면 팝업을 닫고 기준 화면의 바뀐 영역만 갱신, 실패면 얼럿 · 팝업 유지
  const apply = () => {
    setAsk(false);
    if (fail) return (setErr(true), setLog('저장 실패 · Dialog를 닫은 뒤 팝업 위에 Alert(팝업은 그대로)'));
    setPlans((p) => ({ ...p, ...Object.fromEntries(sel.map((k) => [k, '5G 스탠다드'])) }));
    setOpen(false);
    say(`${n}건에 변경을 적용했습니다.`);
    setLog(`변경 적용 · Dialog와 팝업을 닫고 기준 화면의 ${n}건만 갱신 · 여는 아이콘으로 포커스 복귀`);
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
    <div ref={root}>
      <Stack gap={8}>
        <Opt label="저장 실패로 흉내" on={fail} set={setFail} />
        <Screen
          minH={`calc(${tok('size-82')} * 8)`}
          notice={toast}
          layers={
            <>
              {open ? (
                <Dim pad="space-12" esc={esc} onDim={() => setLog('딤 클릭 · 전체 화면 팝업은 닫히지 않음')}>
                  <Pop
                    size="large"
                    title="요금제 일괄 변경 대상"
                    badge="조회/수정"
                    onClose={() => close(how('닫기(X)'))}
                    footer={
                      <>
                        <Button appearance="base" size="xlarge" label="닫기" onClick={() => close('[닫기]')} />
                        <Button appearance="primary" size="xlarge" label="변경 적용" disabled={!n} onClick={() => (setAsk(true), setLog(''))} />
                      </>
                    }
                  >
                    <Row gap={8} wrap>
                      <Text size={14} weight={500}>{`총 ${SUBS.length}건 · 선택 ${n}건`}</Text>
                      <span style={fill} />
                      {/* 누르면 자기가 잠긴다 → 포커스를 표의 첫 체크박스로(팝업 밖으로 빠지지 않게) */}
                      <Button appearance="base" size="small" label="선택 해제" disabled={!n} onClick={() => (setSel([]), focusAfter(() => root.current?.querySelector<HTMLElement>('.ds-modal__content')))} />
                    </Row>
                    <Table cols={['회선번호', '고객명', '요금제']} rows={SUBS.map(row)} />
                    <Text size={14} tone="muted">
                      1 / 1 페이지
                    </Text>
                  </Pop>
                </Dim>
              ) : null}
              {open && ask ? (
                <Dim focus=".ds-dialog__secondaryAction" esc={esc} onDim={() => setLog('딤 클릭 · Dialog는 닫히지 않음')}>
                  <Dialog
                    title="요금제 일괄 변경"
                    message={`선택한 ${n}건의 요금제를 ‘5G 스탠다드’로 변경합니다. 이전 요금제로 되돌리려면 다시 변경해야 합니다.`}
                    secondaryLabel="취소"
                    primaryLabel="변경"
                    onSecondary={() => (setAsk(false), setLog('취소 · 변경하지 않음'))}
                    onClose={() => (setAsk(false), setLog(`${how('닫기(X)')} · 변경하지 않음`))}
                    onPrimary={apply}
                  />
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
              <Table cols={['회선번호', '고객명', '요금제']} rows={SUBS.map((s) => ({ key: s.key, cells: [s.no, s.name, plans[s.key] ?? s.plan] }))} />
            </Stack>
          </Card>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </div>
  );
}

// ---------- popup_fixed ----------

const DISPLAYS = [
  { key: 'd1', title: '연말 요금제 혜택', from: '2026.12.01', text: '연말까지 5G 요금제 가입 시 첫 달 50% 할인' },
  { key: 'd2', title: '가족 결합 안내', from: '2026.11.15', text: '가족 3명 이상 결합 시 월 요금 할인' },
  { key: 'd3', title: '데이터 쉐어링', from: '2026.10.01', text: '태블릿 · 워치와 데이터를 나눠 쓰기' },
];
const HIST = [
  { key: 'h1', at: '2026.12.20', title: '연말 요금제 혜택', what: '노출 문구 변경' },
  { key: 'h2', at: '2026.12.01', title: '연말 요금제 혜택', what: '전시 등록' },
  { key: 'h3', at: '2026.11.15', title: '가족 결합 안내', what: '전시 등록' },
];
/** 스펙의 네 상태: 조회(view) · 조회/수정(edit) · 신규(new) · 조회 · 선택 삭제(hist). 어떤 상태로 열렸는지에 따라 배지와 푸터가 달라진다 */
type FixMode = { kind: 'view' | 'edit'; key: string } | { kind: 'new' } | { kind: 'hist' };

function PopupFixedDemo() {
  const [items, setItems] = useState(DISPLAYS);
  const [hist, setHist] = useState(HIST);
  const [mode, setMode] = useState<FixMode | null>(null);
  const [draft, setDraft] = useState({ title: '', text: '' });
  const [pick, setPick] = useState<string[]>([]);
  const [ask, setAsk] = useState(false);
  const [fail, setFail] = useState(false);
  const [err, setErr] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [log, setLog] = useState('');
  const [toast, say] = useToast();
  const [esc, how] = useEscNow();
  const root = useRef<HTMLDivElement>(null);
  const focusAfter = useFocusAfter();
  const cur = mode && 'key' in mode ? items.find((x) => x.key === mode.key) : undefined;
  const kind = mode?.kind;
  const openAs = (m: FixMode) => {
    setMode(m);
    setDraft({ title: '', text: '' });
    setPick([]);
    setDone(null);
    setLog('');
  };
  const close = (h: string) => (setMode(null), setAsk(false), setLog(`${h}로 닫힘 · ${kind === 'new' || kind === 'hist' ? '여는 버튼으로' : '여는 링크로'} 포커스 복귀`));
  const failed = (what: string) => (setErr(true), setLog(`${what} 실패 · 팝업을 닫지 않고 그 자리에서 Alert · 팝업과 입력값은 그대로`));
  // 조회/수정의 [저장]은 묻지 않고 바로 저장한다(디스크립션 '다이얼로그의 실행 버튼 선택 또는 [저장] 선택 → API 호출')
  const save = () => {
    if (fail) return failed('저장');
    setItems((L) => L.map((x) => (x.key === cur?.key ? { ...x, text: draft.text.trim() } : x)));
    setDone(cur?.key ?? null);
    setMode(null);
    say('저장했습니다.');
    setLog('저장 · 팝업을 닫고 기준 화면의 바뀐 행만 갱신(강조) · 여는 링크로 포커스 복귀');
  };
  // 신규의 [등록] · 조회 · 선택 삭제의 [삭제]는 Dialog로 한 번 묻고, Dialog의 실행 버튼에서 처리한다
  const run = () => {
    setAsk(false);
    if (fail) return failed(kind === 'new' ? '등록' : '삭제');
    if (kind === 'new') {
      const key = `d${items.length + 1}`;
      setItems((L) => [...L, { key, title: draft.title.trim(), from: '2026.12.30', text: draft.text.trim() }]);
      setDone(key);
      say('등록했습니다.');
      setLog('등록 · Dialog와 팝업을 닫고 기준 화면에 등록한 행만 더함(강조) · 여는 버튼으로 포커스 복귀');
    } else {
      setHist((L) => L.filter((x) => !pick.includes(x.key)));
      say(`${pick.length}건을 삭제했습니다.`);
      setLog(`이력 ${pick.length}건 삭제 · Dialog와 팝업을 닫고 기준 화면의 이력 건수만 갱신 · 여는 버튼으로 포커스 복귀`);
    }
    setMode(null);
  };
  const body =
    kind === 'new' ? (
      <>
        <TextField size="medium" label="전시명" showLabel importance="required" placeholder="전시명 입력" value={draft.title} onChange={(v) => setDraft((d) => ({ ...d, title: v }))} width="100%" />
        <TextField size="medium" label="노출 문구" showLabel importance="required" placeholder="노출 문구 입력" value={draft.text} onChange={(v) => setDraft((d) => ({ ...d, text: v }))} width="100%" />
      </>
    ) : kind === 'hist' ? (
      hist.length ? (
        <Table
          cols={['변경일', '전시명', '변경 내용']}
          widths={['max-content', 'minmax(0, 1fr)', 'minmax(0, 1fr)']}
          rows={hist.map((h) => ({
            key: h.key,
            cells: [<Checkbox size="medium" label={h.at} selection={pick.includes(h.key) ? 'checked' : 'unchecked'} onSelectionChange={() => setPick((x) => (x.includes(h.key) ? x.filter((k) => k !== h.key) : [...x, h.key]))} />, h.title, h.what],
          }))}
        />
      ) : (
        <Text tone="muted">남은 이력이 없습니다.</Text>
      )
    ) : cur ? (
      <>
        <Pair k="전시명" v={cur.title} />
        <Pair k="노출 시작" v={cur.from} />
        {kind === 'edit' ? (
          <TextField size="medium" label="노출 문구" showLabel importance="required" placeholder="노출 문구 입력" value={draft.text} onChange={(v) => setDraft((d) => ({ ...d, text: v }))} width="100%" />
        ) : (
          <>
            <Pair k="노출 문구" v={cur.text} />
            <Row gap={8}>
              {/* 누르면 자기가 사라진다 → 포커스를 같은 팝업의 노출 문구 칸으로(팝업 밖으로 빠지지 않게) */}
              <Button
                type="text"
                appearance="accent"
                size="medium"
                label="수정"
                onClick={() => (setMode({ kind: 'edit', key: cur.key }), setDraft({ title: cur.title, text: cur.text }), setLog('같은 팝업을 조회/수정 상태로 바꿈'), focusAfter(() => root.current?.querySelector<HTMLElement>('.ds-modal__content')))}
              />
            </Row>
          </>
        )}
      </>
    ) : null;
  const footer =
    kind === 'view' ? (
      <Button appearance="base" size="xlarge" label="닫기" onClick={() => close('[닫기]')} />
    ) : (
      <>
        <Button appearance="base" size="xlarge" label="취소" onClick={() => close('[취소]')} />
        {kind === 'edit' ? (
          <Button appearance="primary" size="xlarge" label="저장" disabled={!draft.text.trim()} onClick={save} />
        ) : kind === 'new' ? (
          <Button appearance="primary" size="xlarge" label="등록" disabled={!draft.title.trim() || !draft.text.trim()} onClick={() => (setAsk(true), setLog(''))} />
        ) : (
          <Button appearance="danger" size="xlarge" label="삭제" disabled={!pick.length} onClick={() => (setAsk(true), setLog(''))} />
        )}
      </>
    );
  const askNo = (h: string) => (setAsk(false), setLog(`${h} · 실행하지 않음`));
  return (
    <div ref={root}>
      <Stack gap={8}>
        <Opt label="처리 실패로 흉내(저장 · 등록 · 삭제)" on={fail} set={setFail} />
        <Screen
          minH={`calc(${tok('size-82')} * 6)`}
          notice={toast}
          layers={
            <>
              {mode && (cur || kind === 'new' || kind === 'hist') ? (
                <Dim esc={esc} onDim={() => setLog('딤 클릭 · 팝업은 닫히지 않음')}>
                  <Pop title={kind === 'hist' ? '전시정보 이력' : '전시정보'} badge={kind === 'edit' ? '조회/수정' : kind === 'new' ? '신규' : '조회'} onClose={() => close(how('닫기(X)'))} footer={footer}>
                    {body}
                  </Pop>
                </Dim>
              ) : null}
              {mode && ask ? (
                <Dim focus=".ds-dialog__secondaryAction" esc={esc} onDim={() => setLog('딤 클릭 · Dialog는 닫히지 않음')}>
                  {kind === 'new' ? (
                    <Dialog
                      title="전시정보 등록"
                      message={`‘${draft.title.trim()}’ 전시정보를 등록합니다. 등록하면 목록에 바로 추가되며, 노출 문구는 등록한 뒤에도 고칠 수 있습니다.`}
                      secondaryLabel="취소"
                      primaryLabel="등록"
                      onSecondary={() => askNo('취소')}
                      onClose={() => askNo(how('닫기(X)'))}
                      onPrimary={run}
                    />
                  ) : (
                    <Dialog title="이력 삭제" message={`선택한 ${pick.length}건이 삭제되며 복구할 수 없습니다.`} secondaryLabel="취소" primaryLabel="삭제" primaryVariants="danger" onSecondary={() => askNo('취소')} onClose={() => askNo(how('닫기(X)'))} onPrimary={run} />
                  )}
                </Dim>
              ) : null}
              {mode && err ? (
                <Dim focus=".ds-alert__actions button" onDim={() => setErr(false)} onEsc={() => setErr(false)}>
                  <Alert
                    title={kind === 'new' ? '등록하지 못했습니다' : kind === 'hist' ? '삭제하지 못했습니다' : '저장하지 못했습니다'}
                    message={`잠시 후 다시 시도해 주세요. ${kind === 'hist' ? '고른 항목은' : '입력한 내용은'} 그대로 남아 있습니다.`}
                    actionLabel="확인"
                    onConfirm={() => setErr(false)}
                  />
                </Dim>
              ) : null}
            </>
          }
        >
          <Card>
            <Stack gap={12}>
              <Row gap={8} wrap>
                <Text weight={500}>{`전시정보 ${items.length}건 · 이력 ${hist.length}건`}</Text>
                <span style={fill} />
                <Button appearance="secondary" size="medium" label="이력 보기" showTrailingIcon trailingIcon="line/external-link" onClick={() => openAs({ kind: 'hist' })} />
                <Button appearance="primary" size="medium" label="등록" showTrailingIcon trailingIcon="line/external-link" onClick={() => openAs({ kind: 'new' })} />
              </Row>
              <Table
                cols={['전시명', '노출 시작', '노출 문구']}
                widths={['max-content', 'max-content', 'minmax(0, 1fr)']}
                on={done}
                rows={items.map((x) => ({ key: x.key, cells: [<OpenLink label={x.title} onClick={() => openAs({ kind: 'view', key: x.key })} />, x.from, x.text] }))}
              />
            </Stack>
          </Card>
        </Screen>
        <Log>{log}</Log>
      </Stack>
    </div>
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
  const [errs, setErrs] = useState(false);
  const [log, setLog] = useState('');
  const [esc, how] = useEscNow();
  // 스낵바를 띄운 버튼. 누른 [실행 취소] · ×가 스낵바와 함께 사라지면 포커스가 body로 빠지므로 이 버튼으로 옮긴다
  const from = useRef<HTMLElement | null>(null);
  const refocus = () => {
    const el = from.current;
    if (el && document.contains(el)) el.focus({ preventScroll: true });
  };
  const show = (x: Omit<Snack, 'k'> & { m?: string }, by?: HTMLElement) => ((from.current = by ?? null), setN((p) => ({ ...(x as Snack), k: (p?.k ?? 0) + 1 })));
  const ms = !n ? null : n.kind === 'normal' ? 8000 : n.kind === 'toast' ? 4000 : null;
  const { left, hold, hover } = useAutoClose(n?.k ?? 0, ms, () => (setN(null), setLog('시간이 다 되어 저절로 닫힘')));
  const closeErrs = (h: string) => (setErrs(false), setLog(`오류 내역 ${h} 닫힘 · [오류 내역 보기]로 포커스 복귀, 스낵바는 ×로 닫기 전까지 그대로`));
  // 디스크립션 1-3: '실행 취소' → (액션) API 호출(TBD), 스낵바 닫힘 · (대상/값) 직전 처리 되돌리기 — 결과 안내 방식은 TBD라 알림을 지어내지 않는다.
  // '오류 내역 보기' → (액션) 팝업 호출 · (대상/값) [오류 내역(TBD)]
  const onAction = () =>
    n?.kind === 'fail'
      ? (setErrs(true), setLog('오류 내역 보기 · 오류 내역 팝업 호출(디스크립션 [오류 내역(TBD)])'))
      : (refocus(), setN(null), setLog('실행 취소 · 스낵바 닫힘 · 직전 처리 되돌림 (결과 안내 방식 TBD) · 띄운 버튼으로 포커스'));
  const notice = !n ? null : n.kind === 'toast' ? (
    <span {...hover}>
      <Toast key={n.k} status="success" message={n.m} />
    </span>
  ) : (
    // 상태 알림(role="status")은 Snackbar 안에 이미 있다 — 감싸는 칸에는 마우스 멈춤만
    <span {...hover} style={{ display: 'flex' }}>
      <Snackbar
        key={n.k}
        title={n.kind === 'normal' ? '요금제 이용 현황' : '보관 처리 현황'}
        statuses={n.kind === 'fail' ? SNACK_ST(9, 1) : SNACK_ST(10, 0)}
        showAction={n.kind !== 'normal'}
        showClose={n.kind !== 'normal'}
        actionLabel={n.kind === 'fail' ? '오류 내역 보기' : '실행 취소'}
        onAction={onAction}
        onClose={() => (refocus(), setN(null), setLog('닫기로 닫힘 · 띄운 버튼으로 포커스'))}
      />
    </span>
  );
  return (
    <Stack gap={8}>
      {/* 높이: 오류 내역 팝업(딤 여백 포함)이 예시 틀 안에 다 들어가게 */}
      <Screen
        minH={`calc(${tok('size-82')} * 5)`}
        notice={notice}
        layers={
          <>
            {ask ? (
              <Dim focus=".ds-dialog__secondaryAction" esc={esc} onDim={() => setLog('딤 클릭 · Dialog는 닫히지 않음')}>
                <Dialog
                  title="보관함 비우기"
                  message="보관된 10건이 삭제되며 복구할 수 없습니다."
                  secondaryLabel="취소"
                  primaryLabel="삭제"
                  primaryVariants="danger"
                  onSecondary={() => (setAsk(false), setLog('취소 · 알림 없음'))}
                  onClose={() => (setAsk(false), setLog(`${how('닫기(X)')} · 알림 없음`))}
                  // 스펙 '되돌릴 수 없음: 실행 전 dialog로 확인하고, 실행 후 토스트로 결과를 알린다' — 되돌릴 수 없으니 실행 취소를 주는 스낵바는 쓰지 않는다
                  onPrimary={() => (setAsk(false), show({ kind: 'toast', m: '보관된 10건을 삭제했습니다.' }), setLog('삭제 실행 · Dialog가 닫힌 뒤 토스트(되돌릴 수 없어 실행 취소 없음)'))}
                />
              </Dim>
            ) : null}
            {errs ? (
              <Dim esc={esc} onDim={() => setLog('딤 클릭 · 팝업은 닫히지 않음')}>
                <Pop title="오류 내역" badge="조회" onClose={() => closeErrs(`${how('닫기(X)')}로`)} footer={<Button appearance="base" size="xlarge" label="닫기" onClick={() => closeErrs('[닫기]로')} />}>
                  <Text size={14} tone="muted">
                    오류 1건 · 내역 구성은 정해지지 않았습니다(디스크립션 [오류 내역(TBD)]). 아래 행은 예시입니다.
                  </Text>
                  <Table cols={['번호', '항목', '오류 사유']} widths={['max-content', 'minmax(0, 1fr)', 'minmax(0, 1fr)']} rows={[{ key: 'e1', cells: ['1', '예시 항목', '예시 사유'] }]} />
                </Pop>
              </Dim>
            ) : null}
          </>
        }
      >
        <Card>
          <Stack gap={12}>
            <Text weight={500}>보관함 · 10건 선택</Text>
            <Row gap={8} wrap>
              <Button appearance="secondary" size="medium" label="이용 현황 알림(알림만)" onClick={() => (show({ kind: 'normal' }), setLog('알림만 · 8초 뒤 닫힘'))} />
              <Button appearance="secondary" size="medium" label="보관(전건 성공)" onClick={(e) => (show({ kind: 'ok' }, e.currentTarget), setLog('액션 포함 · 되돌릴 수 있어 묻지 않고 실행 · 실행 취소'))} />
              <Button appearance="secondary" size="medium" label="보관(1건 실패)" onClick={(e) => (show({ kind: 'fail' }, e.currentTarget), setLog('액션 포함 · 오류 내역 보기'))} />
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
  );
}

// [처음 상태로]가 상태까지 처음으로 돌리도록 Try는 예시 바깥에 둔다(Try가 key로 새로 그리는 것은 children뿐 — 예시 안에 두면 예시의 useState가 그대로 남는다)
export const layer: Record<string, FC> = {
  alert: () => (
    <Try hint="[일괄 처리 실행]을 누르면 결과 Alert이 뜹니다. 확인 · Esc · 딤(바깥) 클릭이 모두 같은 닫기이고, 닫히면 포커스가 여는 버튼으로 돌아갑니다. 떠 있는 동안 뒤 화면은 누를 수 없습니다.">
      <AlertDemo />
    </Try>
  ),
  dialog: () => (
    <Try hint="항목을 고르고 [삭제](위험 Dialog · 실행 버튼 danger) 또는 [그룹 이동](확인 Dialog · 실행 버튼 primary)을 눌러 보세요. 열리면 포커스는 [취소]에 놓입니다. 취소 · 닫기(X) · Esc로만 닫히고, 딤을 눌러도 닫히지 않습니다. 실행하면 Dialog가 닫힌 뒤 토스트가 뜨고, ‘실행 실패’를 켜면 토스트 대신 Alert이 뜹니다. 토스트 · Alert 문구는 예시입니다(디스크립션에서 문구 TBD).">
      <DialogDemo />
    </Try>
  ),
  popup_full: () => (
    <Try hint="여는 아이콘(사각형 밖으로 나가는 화살표)을 누르면 딤과 전체 화면 팝업이 함께 열립니다. 닫기(X) · [닫기] · Esc로 닫히고 딤 클릭으로는 닫히지 않습니다. 행을 골라 [변경 적용]을 누르면 확인 Dialog를 거친 뒤 팝업을 닫고 기준 화면의 바뀐 행만 갱신합니다. ‘저장 실패’를 켜면 Dialog가 닫힌 뒤 팝업 위에 Alert이 뜨고 팝업은 그대로 남습니다. 토스트 · Alert 문구는 예시입니다(디스크립션에서 오류 얼럿 문구 TBD, 성공 토스트는 디스크립션에 없어 Dialog 스펙 ‘확인 Dialog → 실행 → 토스트’를 따름).">
      <PopupFullDemo />
    </Try>
  ),
  popup_fixed: () => (
    <Try hint="표의 전시명(팝업 아이콘)을 누르면 가운데 고정 팝업이 조회 상태로 열리고, [수정]을 누르면 같은 팝업이 조회/수정 상태로 바뀝니다(새 팝업을 쌓지 않음). [등록]은 신규 상태(취소 + 등록), [이력 보기]는 조회 · 선택 삭제 상태(취소 + 삭제)로 엽니다. 등록 · 삭제는 Dialog로 한 번 더 묻습니다. 닫기(X) · [닫기] · [취소] · Esc로 닫히고 딤 클릭으로는 닫히지 않습니다. 토스트 · Alert 문구는 예시입니다(디스크립션에서 문구 TBD).">
      <PopupFixedDemo />
    </Try>
  ),
  snackbar: () => (
    <Try hint="버튼을 눌러 스낵바를 띄워 보세요. 알림만(Normal)은 8초 뒤 닫히고 마우스를 올리면 멈춥니다. 액션 포함은 닫기 전까지 남습니다. 한 번에 하나만 뜨고 새 알림이 직전 것(토스트 포함)을 대체합니다. [오류 내역 보기]는 오류 내역 팝업을 엽니다(내역 구성은 TBD라 예시 행). [삭제 후 알림]은 되돌릴 수 없는 삭제라 Dialog로 먼저 묻고, Dialog가 닫힌 뒤 스낵바가 아니라 토스트로 결과를 알립니다(실행 취소 없음).">
      <SnackbarDemo />
    </Try>
  ),
  toast: () => (
    <Try hint="버튼을 눌러 토스트를 띄워 보세요. 본문 아래 가운데에 한 줄로 뜨고 4초 뒤 사라집니다. 마우스를 올리면 멈추고 벗어나면 다시 셉니다. 닫기 · 액션 버튼은 없고, 새 토스트가 직전 것을 대체합니다.">
      <ToastDemo />
    </Try>
  ),
};
