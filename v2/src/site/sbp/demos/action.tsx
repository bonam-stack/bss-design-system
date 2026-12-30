// 등록 UI 패턴 동작 예시 · action_basic · action_bottom (액션 영역) — 직접 해보기. 틀과 규칙은 ./kit.tsx (12-30 사용자 '직접 해보기 없는 것 대부분 만들어 줘')
// 상태 그림(previews/area.tsx ActionBasic · SubmitBar)과 같은 모양 · 데이터를 쓰고, 스펙 · 디스크립션(catalog/sb-descriptions/area.json)의 동작을 화면 안 상태로 흉내 낸다.
// 확인 다이얼로그 · 실패 얼럿은 실제 화면처럼 화면 위 레이어(미리보기 라이트 층)에 띄워 포커스를 가두고 닫으면 연 단추로 돌려준다.
// 결과 토스트는 포털 짧은 알림과 같은 자리(화면 아래 가운데 · floatPlace)에 뜬다. 서버 호출은 없다.
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, FC, KeyboardEvent as ReactKeyboardEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { Alert, Badge, Button, Checkbox, Dialog, GridCell, GridHeader, GridNumber, GridRowHeader, GridText, Icon, Label, RadioGroup, TextField, Toast, tok } from '../../../ds';
import type { CheckboxSelection } from '../../../ds';
import { LAYER_Z, useAnchorRect } from '../../../ds/parts/Layer';
import { Select } from '../pick';
import { Bar, Card, Row, Stack, Text } from '../kit';
import { line, pad1224, w } from '../previews/parts';
import { lightLayerHost } from '../../theme';
import { placeToast } from '../../floatPlace';
import { Try } from './kit';

// ---------- 공통 도우미 ----------

const won = (n: number) => `${n.toLocaleString('ko-KR')}원`;

type ToastStatus = 'success' | 'loading';

/** 화면 아래 가운데(포털 짧은 알림 자리)에 뜨는 토스트 — 라이트 층에 붙여 다크 모드에서도 원소스로 그린다 */
function FloatToast({ status, message }: { status: ToastStatus; message: string }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const run = () => placeToast(box.current);
    run();
    window.addEventListener('resize', run);
    return () => window.removeEventListener('resize', run);
  }, [message]);
  return createPortal(
    <div ref={box} className="mo-float mo-float--bottom" data-demo="toast">
      <Toast status={status} message={message} />
    </div>,
    lightLayerHost(),
  );
}

/** 잠깐 보였다 사라지는 결과 토스트 (처리 중 토스트는 hide를 부를 때까지 남는다). 예시가 사라지면 타이머도 지운다 */
function useToast(): [ReactNode, (message: string, status?: ToastStatus) => void, () => void] {
  const [msg, setMsg] = useState<{ message: string; status: ToastStatus; k: number } | null>(null);
  useEffect(() => {
    if (!msg || msg.status === 'loading') return;
    const id = window.setTimeout(() => setMsg(null), 2600);
    return () => window.clearTimeout(id);
  }, [msg]);
  return [msg ? <FloatToast key={msg.k} status={msg.status} message={msg.message} /> : null, (message, status = 'success') => setMsg((m) => ({ message, status, k: (m?.k ?? 0) + 1 })), () => setMsg(null)];
}

/** 서버 응답을 흉내 내는 지연 (예시가 다시 그려지거나 사라질 때 남은 타이머를 지운다) */
function useLater() {
  const ids = useRef<number[]>([]);
  useEffect(() => () => ids.current.forEach((i) => window.clearTimeout(i)), []);
  return (fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  };
}

/**
 * 확인 Dialog 공통 — dialog 스펙 '딤을 클릭해도 닫히지 않는다. 취소·닫기(X)·Esc로만 닫으며 … 초기 포커스는 취소 버튼' (디스크립션 dialog 100 포커스 이동, layer.tsx DialogDemo와 같은 동작).
 * - 첫 포커스 [취소]: DS Dialog는 보조 버튼의 ref를 받지 않으므로, Dialog 상자에 ref를 걸고 열릴 때 그 안의 [취소](ds-dialog__secondaryAction)를 찾아 initialFocus로 넘긴다.
 * - 딤 클릭으로 닫지 않는다(Dialog closeOnBackdrop={false}). 화면 고정 층(딤)을 누르면 포커스가 body로 빠져 Esc가 먹지 않으므로,
 *   열린 동안 그 딤(상자의 바로 바깥 층)을 누른 mousedown의 기본 동작만 막아 포커스를 Dialog 안에 둔다 (layer.tsx Dim과 같은 처리). 닫히면 듣기를 뗀다.
 * 쓰는 법: const dlg = useConfirmDialog(open); <Dialog ref={dlg.box} initialFocus={dlg.first} closeOnBackdrop={false} open={open} …/>
 */
function useConfirmDialog(open: boolean): { box: RefObject<HTMLDivElement>; first: RefObject<HTMLElement> } {
  const box = useRef<HTMLDivElement>(null);
  const first = useMemo<RefObject<HTMLElement>>(
    () => ({
      get current() {
        return box.current?.querySelector<HTMLElement>('.ds-dialog__secondaryAction') ?? null;
      },
    }),
    [],
  );
  useEffect(() => {
    if (!open) return;
    const keep = (e: MouseEvent) => {
      const dim = box.current?.parentElement;
      if (dim && e.target === dim) e.preventDefault();
    };
    document.addEventListener('mousedown', keep, true);
    return () => document.removeEventListener('mousedown', keep, true);
  }, [open]);
  return { box, first };
}

// =====================================================================
// action_basic · 액션 영역 (좌측 선택 처리 1-1 ~ 1-4 / 우측 집계 · 비선택 · CTA 1-5 ~ 1-8)
// =====================================================================

/**
 * 액션 영역 띠 (높이 60 · 상하 12 · 좌우 24, 자체 테두리 · 바탕 없음) — 상태 그림과 같은 값.
 * 스펙 '높이 60px로 고정된 한 줄 컨테이너'를 지키려고 줄을 바꾸지 않는다(nowrap). 두 묶음 사이는 최소 space-16, 남는 폭은 오른쪽 묶음이 밀려 양 끝 배치.
 * 예시 칸이 띠 한 줄보다 좁으면(창 폭 1366 이하) 카드가 줄 폭을 지키고 예시 칸 안에서 옆으로 스크롤된다 (ActionBasicDemo)
 */
const actionBar: CSSProperties = { padding: pad1224, minHeight: `calc(${tok('size-20')} * 3)`, boxSizing: 'border-box', flexWrap: 'nowrap', gap: tok('space-16') };
/** 좌 · 우 묶음 (가로 한 줄 gap-3, 줄을 바꾸거나 줄어들지 않는다) */
const actionGroup: CSSProperties = { display: 'flex', alignItems: 'center', flexWrap: 'nowrap', flexShrink: 0, gap: tok('space-12') };

/** '관련 기능' 메뉴 항목 (디스크립션 1-6-1 ~ 1-6-5 제목 / 설명 원문) */
const MENU: [string, string][] = [
  ['이력 조회', '변경 이력을 확인합니다.'],
  ['담당자 지정', '담당자를 지정·변경합니다.'],
  ['알림 발송', '관련자에게 알림을 보냅니다.'],
  ['복사', '선택 항목을 복사합니다.'],
  ['내보내기', '외부 포맷으로 내보냅니다.'],
];

/**
 * '관련 기능' 버튼 그룹 (1-6): 트리거를 누르면 바로 아래(왼쪽 끝 맞춤)에 메뉴 패널이 최상위 레이어로 떠 액션 영역 높이를 바꾸지 않는다.
 * 패널은 화면 위 레이어(미리보기 라이트 층, portal)에 그리고 트리거 화면 좌표에 붙인다 — 옆 스크롤 상자 · 카드에 잘리지 않고, 화면 · 상자를 굴리면 따라간다.
 * 자리는 DS Select 목록과 같은 계산(useAnchorRect)을 쓴다: 아래 자리가 모자라면 트리거 위로 뒤집고(간격은 뒤집은 쪽에), 위아래 모두 모자라면 연 때 화면을 굴려 자리를 만든다.
 * 그래서 마지막 항목('내보내기')까지 늘 화면 안에 보인다. 트리거가 옆 스크롤 상자 밖으로 밀려 가려지면 패널도 함께 숨는다.
 * 열린 동안 트리거 강조(accent 눌림), 트리거 · 메뉴 밖을 누르거나 항목을 고르거나 Esc를 누르면 닫힌다. 키보드: ↓로 메뉴 안, ↑↓ · Home · End로 이동,
 * 메뉴 안에서 Tab은 메뉴를 닫고 트리거 다음 요소로(Shift+Tab은 트리거로) 간다
 */
function RelatedMenu({ onPick }: { onPick: (title: string) => void }) {
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useState(-1);
  const [focusAt, setFocusAt] = useState(-1);
  const box = useRef<HTMLSpanElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  /** 트리거 묶음 또는 (portal로 띄운) 메뉴 패널 안인지 */
  const inside = (n: EventTarget | null) => n instanceof Node && (!!box.current?.contains(n) || !!panel.current?.contains(n));
  const close = (back: boolean) => {
    setOpen(false);
    setHot(-1);
    setFocusAt(-1);
    if (back) trigger.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!inside(e.target)) close(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault(); // 처리한 Esc 표시 (디스크립션 창이 함께 닫히지 않게)
      close(inside(document.activeElement));
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  // 패널 자리: 트리거 왼쪽 아래 끝(화면 좌표), 아래가 모자라면 위로 뒤집는다. 그리기 전에 재고, 창 크기 · 화면 · 옆 스크롤 상자가 움직이면 다시 잰다.
  // 화면을 굴려 자리를 만드는 것(room)은 열고 처음 잴 때만 묻는다 — 이 메뉴는 늘 사용자가 눌러서 연다
  const place = useAnchorRect(trigger, open, panel, { room: () => true });
  // 키보드로 연 경우 · 화살표로 옮긴 경우 그 항목에 포커스 (패널은 자리를 잰 다음 그림에서 붙으므로 그때도 다시 본다)
  useEffect(() => {
    if (open && focusAt >= 0) items.current[focusAt]?.focus({ preventScroll: true });
  }, [open, focusAt, !!place]);
  const move = (e: ReactKeyboardEvent, i: number) => {
    if (e.key === 'Tab') {
      // 패널은 문서 맨 끝(portal)에 있어 Tab이 그대로 가면 예시 밖으로 나간다: 트리거로 포커스를 돌린 뒤
      // Tab은 기본 동작이 이어져 트리거 다음 요소로, Shift+Tab은 트리거에 머문다
      if (e.shiftKey) e.preventDefault();
      close(true);
      return;
    }
    const last = MENU.length - 1;
    const to = e.key === 'ArrowDown' ? (i >= last ? 0 : i + 1) : e.key === 'ArrowUp' ? (i <= 0 ? last : i - 1) : e.key === 'Home' ? 0 : e.key === 'End' ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    setFocusAt(to);
  };
  return (
    <span
      ref={box}
      style={{ display: 'inline-flex' }}
      onBlur={(e) => {
        // Tab으로 버튼 그룹 밖으로 나가면 닫는다 (portal 패널의 blur도 React 트리로 여기 온다 — 패널 안 이동은 안쪽)
        const to = e.relatedTarget;
        if (open && to && !inside(to)) close(false);
      }}
    >
      <Button
        ref={trigger}
        appearance="accent"
        size="medium"
        label="관련 기능"
        showLeadingIcon
        leadingIcon="line/layers"
        state={open ? 'pressed' : undefined}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? close(false) : setOpen(true))}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowDown') return;
          e.preventDefault();
          setOpen(true);
          setFocusAt(0);
        }}
      />
      {open && place
        ? createPortal(
            <div
              ref={panel}
              role="menu"
              aria-label="관련 기능"
              data-demo="related-menu"
              data-side={place.side}
              style={{
                position: 'fixed',
                top: place.y,
                left: place.x,
                // 쌓임 순서 (토큰 없음): DS Select가 portal로 띄운 목록과 같은 층
                zIndex: LAYER_Z + 1,
                ...(place.hidden ? { visibility: 'hidden' } : null),
                // 트리거와의 간격은 패널이 놓인 쪽에만 (뒤집어도 높이가 같아야 자리 계산이 흔들리지 않는다)
                ...(place.side === 'top' ? { marginBottom: tok('space-4') } : { marginTop: tok('space-4') }),
                width: tok('size-274'),
                padding: `${tok('space-24')} ${tok('space-6')} ${tok('space-6')}`,
                boxSizing: 'border-box',
                background: tok('color-bg-base'),
                border: line,
                borderRadius: tok('radius-8'),
                boxShadow: tok('shadow-medium'),
                display: 'flex',
                flexDirection: 'column',
                gap: tok('space-20'),
              }}
            >
              {MENU.map(([t, d], i) => (
                <button
                  key={t}
                  ref={(el) => {
                    items.current[i] = el;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  onMouseEnter={() => setHot(i)}
                  onMouseLeave={() => setHot((h) => (h === i ? -1 : h))}
                  onFocus={() => setHot(i)}
                  onKeyDown={(e) => move(e, i)}
                  onClick={() => {
                    close(true);
                    onPick(t);
                  }}
                  style={{
                    all: 'unset',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: tok('space-2'),
                    padding: `${tok('space-4')} ${tok('space-10')}`,
                    borderRadius: tok('context-menu-menu-item-radius'),
                    background: hot === i ? tok('context-menu-menu-item-color-bg-hover') : 'transparent',
                    boxShadow: focusAt === i ? `inset 0 0 0 ${tok('focus-ring-border-width')} ${tok('focus-ring-color-border')}` : undefined,
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <Text size={14} weight={600}>
                    {t}
                  </Text>
                  <Text size={12} tone="muted">
                    {d}
                  </Text>
                </button>
              ))}
            </div>,
            lightLayerHost(),
          )
        : null}
    </span>
  );
}

/** 컨텐트 테이블 현재 페이지 8행. 청구 금액 8행 합계 = 상태 그림 대표 예시의 '선택 합계 636,000원' */
type BRow = { id: string; name: string; no: string; plan: string; fee: number };
const B_ROWS: BRow[] = [
  { id: 'r1', name: '김민수', no: '010-1234-5678', plan: '5G 프리미엄', fee: 89000 },
  { id: 'r2', name: '이서연', no: '010-9876-5432', plan: '5G 스탠다드', fee: 69000 },
  { id: 'r3', name: '박지훈', no: '010-5555-0101', plan: '5G 슬림', fee: 49000 },
  { id: 'r4', name: '최유진', no: '010-2222-3333', plan: '인터넷 500M', fee: 33000 },
  { id: 'r5', name: '정하늘', no: '010-4444-7777', plan: '인터넷 1G', fee: 38500 },
  { id: 'r6', name: '한지민', no: '010-8888-1212', plan: '5G 프리미엄 + 인터넷 결합', fee: 110000 },
  { id: 'r7', name: '오세진', no: '010-3030-4040', plan: 'LTE 플러스', fee: 55000 },
  { id: 'r8', name: '윤아름', no: '010-6060-7070', plan: '기업 회선 묶음', fee: 192500 },
];
const B_COLS: { key: keyof BRow; label: string; right?: boolean; w?: string }[] = [
  { key: 'name', label: '고객명', w: `minmax(0, ${w(3)})` },
  { key: 'no', label: '서비스번호' },
  { key: 'plan', label: '요금제' },
  { key: 'fee', label: '청구 금액(원)', right: true },
];

/** 컨텐트 테이블 (table_basic 자리): 체크박스로 행 선택, 머리 체크박스 = 현재 페이지 전체 */
function SelectGrid({ rows, selected, onSelect }: { rows: BRow[]; selected: string[]; onSelect: (ids: string[]) => void }) {
  const ids = rows.map((r) => r.id);
  const n = ids.filter((i) => selected.includes(i)).length;
  const all: CheckboxSelection = n === 0 ? 'unchecked' : n === ids.length ? 'checked' : 'indeterminate';
  const tmpl = [tok('size-44'), ...B_COLS.map((c) => c.w ?? 'minmax(0, 1fr)')].join(' ');
  return (
    <div data-demo="grid" style={{ display: 'grid', gridTemplateColumns: tmpl, minWidth: 0 }}>
      <GridHeader content="checkbox" align="center" selection={rows.length ? all : 'unchecked'} onSelectionChange={() => onSelect(all === 'checked' ? [] : ids)} width="100%" aria-label="현재 페이지 전체 선택" />
      {B_COLS.map((c) => (
        <GridHeader key={c.key} label={c.label} align={c.right ? 'right' : 'left'} showSort={false} showLeadingSpace={!c.right} showTrailingSpace={!!c.right} width="100%" />
      ))}
      {rows.length === 0 ? (
        <div style={{ gridColumn: '1 / -1', borderBottom: line, padding: tok('space-24'), textAlign: 'center' }}>
          <Text size={14} tone="faint">
            데이터가 없습니다. [처음 상태로]를 눌러 다시 해 보세요.
          </Text>
        </div>
      ) : (
        rows.map((r) => {
          const on = selected.includes(r.id);
          const st = on ? 'selected' : 'default';
          return (
            <Fragment key={r.id}>
              <GridRowHeader type="checkbox" state={st} selection={on ? 'checked' : 'unchecked'} onSelectionChange={() => onSelect(on ? selected.filter((x) => x !== r.id) : [...selected, r.id])} width="100%" aria-label={`${r.name} 선택`} />
              {B_COLS.map((c) => (
                <GridCell key={c.key} align={c.right ? 'right' : 'left'} state={st} showLeadingSpace={!c.right} showTrailingSpace={!!c.right} width="100%">
                  {c.right ? <GridNumber value={r.fee.toLocaleString('ko-KR')} /> : <GridText text={String(r[c.key])} />}
                </GridCell>
              ))}
            </Fragment>
          );
        })
      )}
    </div>
  );
}

function ActionBasicDemo() {
  const [rows, setRows] = useState(B_ROWS);
  const [sel, setSel] = useState<string[]>([]);
  const [ask, setAsk] = useState(false);
  const [toast, show] = useToast();
  const dlg = useConfirmDialog(ask);
  const toggle = useRef<HTMLButtonElement>(null);
  const picked = rows.filter((r) => sel.includes(r.id));
  const n = picked.length;
  const sum = picked.reduce((s, r) => s + r.fee, 0);
  const remove = () => {
    setRows(rows.filter((r) => !sel.includes(r.id)));
    setSel([]);
    setAsk(false);
    show(`${n}건을 삭제했습니다.`);
    // [선택 삭제]는 0건이 되어 비활성이므로 포커스를 선택 상태 옆 [전체 선택]으로
    requestAnimationFrame(() => toggle.current?.focus({ preventScroll: true }));
  };
  return (
    // 예시 칸이 액션 영역 한 줄보다 좁으면 카드는 그 줄 폭(min-content: 두 묶음 + 간격 + 좌우 여백)을 지키고 이 상자 안에서 옆으로 스크롤된다 — 띠는 줄을 바꾸지 않아 높이 60 그대로.
    // 상자가 넘침을 자르므로 '관련 기능' 메뉴 패널은 화면 위 레이어(portal)로 띄운다 (RelatedMenu)
    <div data-demo="action-scroll" style={{ overflowX: 'auto', minWidth: 0 }}>
      <Card pad={0} style={{ overflow: 'visible', minWidth: 'min-content' }}>
        {/* 액션 영역: 좌측 선택 처리 / 우측 집계 · 비선택 · CTA */}
        <Bar top={false} bottom style={actionBar}>
          <div data-demo="action-left" style={actionGroup}>
            <Text size={14} style={{ whiteSpace: 'nowrap' }}>
              <Text size={14} weight={600} tone="brand">
                {n}건
              </Text>{' '}
              선택됨
            </Text>
            <Button ref={toggle} type="text" appearance="base" label={n ? '선택 해제' : '전체 선택'} onClick={() => setSel(n ? [] : rows.map((r) => r.id))} />
            <Button appearance="secondary" size="medium" label="일괄 적용" disabled={!n} onClick={() => show(`선택한 ${n}건에 일괄 적용했습니다.`)} />
            <Button appearance="danger" size="medium" label="선택 삭제" showLeadingIcon leadingIcon="line/delete" disabled={!n} onClick={() => setAsk(true)} />
          </div>
          <div data-demo="action-right" style={{ ...actionGroup, justifyContent: 'flex-end', marginLeft: 'auto' }}>
            <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
              선택 합계{' '}
              <Text size={14} weight={600}>
                {won(sum)}
              </Text>
            </Text>
            <RelatedMenu onPick={(t) => show(`‘${t}’ 기능을 실행했습니다.`)} />
            <Button appearance="secondary" size="medium" label="엑셀 다운로드" showLeadingIcon leadingIcon="line/download" onClick={() => show('엑셀 파일을 내려받았습니다.')} />
            <Button appearance="primary" size="medium" label="저장" onClick={() => show('저장했습니다.')} />
          </div>
        </Bar>
        <SelectGrid rows={rows} selected={sel} onSelect={setSel} />
        {/* 되돌리기 어려운 [선택 삭제]는 확인 다이얼로그를 한 단계 거친다 (디스크립션 1-4). 열리면 포커스는 [취소](Enter가 바로 삭제하지 않게), 딤을 눌러도 닫히지 않는다 */}
        <Dialog
          ref={dlg.box}
          initialFocus={dlg.first}
          closeOnBackdrop={false}
          open={ask}
          portal={lightLayerHost()}
          showBackdrop
          title="선택 삭제"
          message={`선택한 ${n}건을 삭제할까요?\n삭제하면 되돌릴 수 없습니다.`}
          primaryLabel="삭제"
          primaryVariants="danger"
          secondaryLabel="취소"
          onPrimary={remove}
          onSecondary={() => setAsk(false)}
          onClose={() => setAsk(false)}
        />
        {toast}
      </Card>
    </div>
  );
}

// =====================================================================
// action_bottom · 하단 제출 바 (상태 메시지 1-1 / [임시저장] 1-2 / [신청제출] 1-3)
// =====================================================================

type BV = { name: string; phone: string; birth: string; plan: string; pay: string; bank: string; account: string; agree: boolean };
const BV0: BV = { name: '', phone: '', birth: '', plan: '', pay: '지로', bank: '', account: '', agree: false };

/** 노출된 필수 항목 중 비어 있는 것 수. 납부 방법이 자동이체가 아니면 자동이체 정보(은행 · 계좌번호)는 꺼진 그룹이라 세지 않는다 */
const unmetOf = (v: BV) => [v.name.trim(), v.phone.trim(), v.birth.trim(), v.plan, ...(v.pay === '자동이체' ? [v.bank, v.account.trim()] : []), v.agree].filter((x) => !x).length;

/** 폼 안 묶음 제목 */
const GroupTitle = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={600}>
    {children}
  </Text>
);

const grid3: CSSProperties = { display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(min(100%, ${w(6)}), 1fr))`, columnGap: tok('space-24'), rowGap: tok('space-20') };

function ActionBottomDemo() {
  const later = useLater();
  const [v, setV] = useState<BV>(BV0);
  const [failNext, setFailNext] = useState(false);
  const [ask, setAsk] = useState(false);
  const [fail, setFail] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'sending' | 'done'>('idle');
  const [toast, show, hide] = useToast();
  const dlg = useConfirmDialog(ask);
  const submitBtn = useRef<HTMLButtonElement>(null);
  const doneMark = useRef<HTMLDivElement>(null);
  const unmet = unmetOf(v);
  const lock = phase !== 'idle';
  const sending = phase === 'sending';
  const set = (patch: Partial<BV>) => setV((x) => ({ ...x, ...patch }));
  /** 실패 얼럿 닫기 (확인 · Esc · 딤 클릭 모두 이것): 얼럿이 연 자리로 포커스를 돌려주고, 한 번 더 [신청제출]로 맞춘다 */
  const closeFail = () => {
    setFail(false);
    requestAnimationFrame(() => submitBtn.current?.focus({ preventScroll: true }));
  };
  const send = () => {
    setAsk(false);
    setPhase('sending');
    show('신청 내용을 제출하는 중입니다.', 'loading');
    later(() => {
      hide();
      if (failNext) {
        // 제출 실패: 얼럿으로 알리고 입력 내용은 그대로 둔다
        setPhase('idle');
        setFail(true);
      } else {
        // 제출 성공: 같은 화면에서 접수완료로 닫는다 (다른 화면으로 이동하지 않음)
        setPhase('done');
        show('신청이 접수되었습니다.');
        requestAnimationFrame(() => {
          // 폼 머리의 '접수완료' 표시로 포커스를 옮기고 보이게 (같은 화면 안에서)
          doneMark.current?.focus({ preventScroll: true });
          doneMark.current?.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        });
      }
    }, 1200);
  };
  return (
    <Stack gap={16}>
      {/* 예시 설정 (블록 밖): 다음 제출을 실패로 흉내 · 필수 항목 한 번에 채우기 (다른 예시의 '… 실패로 흉내'와 같은 체크박스 — 이름은 라벨) */}
      <Row gap={16} wrap style={{ rowGap: tok('space-12') }}>
        <Checkbox size="medium" label="제출 실패로 흉내" selection={failNext ? 'checked' : 'unchecked'} onSelectionChange={(s) => setFailNext(s === 'checked')} />
        <Button type="square" appearance="secondary" size="small" label="필수 항목 채우기" disabled={lock} onClick={() => set({ name: '홍길동', phone: '010-1234-5678', birth: '1990.01.01', plan: '5G 스탠다드', agree: true, ...(v.pay === '자동이체' ? { bank: '한빛은행', account: '123-456-789012' } : null) })} />
      </Row>
      <Stack gap={12}>
        {/* 빅 폼 (블록 밖 · 이 바가 놓이는 자리) */}
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Bar top={false} bottom style={{ padding: pad1224, minHeight: tok('size-52'), boxSizing: 'border-box' }}>
            <Text size={16} weight={600}>
              가입 신청서
            </Text>
            {phase === 'done' ? (
              <div ref={doneMark} tabIndex={-1} data-demo="done" style={{ display: 'inline-flex', outline: 'none' }}>
                <Badge type="basic" tone="success" label="접수완료" />
              </div>
            ) : null}
          </Bar>
          <Stack gap={24} style={{ padding: tok('space-24') }}>
            <Stack gap={12}>
              <GroupTitle>신청인 정보</GroupTitle>
              <div style={grid3}>
                <TextField size="medium" label="신청인명" showLabel importance="required" showRequired aria-required="true" placeholder="이름 입력" width="100%" value={v.name} onChange={(x) => set({ name: x })} disabled={lock} />
                <TextField size="medium" label="연락처" showLabel importance="required" showRequired aria-required="true" placeholder="010-0000-0000" width="100%" value={v.phone} onChange={(x) => set({ phone: x })} disabled={lock} />
                <TextField size="medium" label="생년월일" showLabel importance="required" showRequired aria-required="true" placeholder="YYYY.MM.DD" width="100%" value={v.birth} onChange={(x) => set({ birth: x })} disabled={lock} />
              </div>
            </Stack>
            <Stack gap={12}>
              <GroupTitle>가입 정보</GroupTitle>
              <div style={grid3}>
                <Select size="medium" label="요금제" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['5G 프리미엄', '5G 스탠다드', 'LTE 플러스']} width="100%" showScrollbar={false} value={v.plan} onChange={(x) => set({ plan: x })} disabled={lock} />
                <Stack gap={8}>
                  <Label emphasis="subtle" label="납부 방법" />
                  <RadioGroup
                    size="medium"
                    value={v.pay}
                    onValueChange={(x) => set({ pay: x })}
                    disabled={lock}
                    options={[
                      { value: '지로', label: '지로' },
                      { value: '자동이체', label: '자동이체' },
                    ]}
                    aria-label="납부 방법"
                  />
                </Stack>
              </div>
            </Stack>
            {/* 조건부 그룹: 자동이체를 고를 때만 보이고, 꺼져 있으면 검증 · 미충족 건수에서 빠진다 */}
            {v.pay === '자동이체' ? (
              <Stack gap={12}>
                <GroupTitle>자동이체 정보</GroupTitle>
                <div data-demo="autopay" style={grid3}>
                  <Select size="medium" label="은행" showLabel importance="required" showRequired aria-required="true" placeholder="선택" options={['한빛은행', '푸른은행', '새벽은행']} width="100%" showScrollbar={false} value={v.bank} onChange={(x) => set({ bank: x })} disabled={lock} />
                  <TextField size="medium" label="계좌번호" showLabel importance="required" showRequired aria-required="true" placeholder="'-' 포함 입력" width="100%" value={v.account} onChange={(x) => set({ account: x })} disabled={lock} />
                </div>
              </Stack>
            ) : null}
            <Stack gap={8}>
              <Label emphasis="subtle" label="약관 동의" showRequired />
              <Checkbox size="medium" label="개인정보 수집 · 이용에 동의합니다" aria-required="true" selection={v.agree ? 'checked' : 'unchecked'} onSelectionChange={(s) => set({ agree: s === 'checked' })} disabled={lock} />
            </Stack>
          </Stack>
        </Card>
        {/* 하단 제출 바: 높이 64 · 좌우 24 · 모서리 12, 왼쪽 상태 메시지(미충족이 있을 때만) · 오른쪽 끝 [임시저장] · [신청제출] */}
        <div
          data-demo="submit-bar"
          style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: tok('space-8'), minHeight: tok('size-64'), boxSizing: 'border-box', padding: `${tok('space-8')} ${tok('space-24')}`, border: line, borderRadius: tok('radius-12'), background: tok('color-bg-base') }}
        >
          <div aria-live="polite" style={{ flex: '1 1 0', minWidth: 0 }}>
            {unmet && phase !== 'done' ? (
              <Row gap={8} style={{ minWidth: 0 }}>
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
          </div>
          <Row gap={8} style={{ flexShrink: 0 }}>
            <Button appearance="secondary" size="large" label="임시저장" disabled={lock} onClick={() => show('입력한 내용을 임시저장했습니다.')} />
            {/* 제출 중에는 disabled로 바꾸지 않는다: 확인 다이얼로그가 닫히며 포커스를 이 단추로 돌려주는데, 그때 꺼져 있으면 포커스가 사라진다.
                대신 aria-disabled · aria-busy로 알리고 누름은 막는다 (스펙 상태표에 '제출 중' 상태는 없어 모습은 default 그대로) */}
            <Button
              ref={submitBtn}
              appearance="primary"
              size="large"
              label="신청제출"
              showLeadingIcon
              leadingIcon="line/check"
              disabled={!!unmet || phase === 'done'}
              aria-disabled={sending || undefined}
              aria-busy={sending || undefined}
              onClick={() => {
                if (!sending) setAsk(true);
              }}
            />
          </Row>
        </div>
      </Stack>
      {/* 신청제출 → 확인 다이얼로그 → 제출 (제출 흐름). 열리면 포커스는 [취소], 딤을 눌러도 닫히지 않는다 */}
      <Dialog
        ref={dlg.box}
        initialFocus={dlg.first}
        closeOnBackdrop={false}
        open={ask}
        portal={lightLayerHost()}
        showBackdrop
        title="신청 제출"
        message={'입력한 신청 내용을 제출할까요?\n제출하면 접수완료로 처리됩니다.'}
        primaryLabel="확인"
        secondaryLabel="취소"
        onPrimary={send}
        onSecondary={() => setAsk(false)}
        onClose={() => setAsk(false)}
      />
      {/* 제출 실패 → 얼럿, 입력 내용은 그대로. SB alert 스펙 '닫힘: 확인 버튼, Esc, 딤 클릭 모두 닫히며 모두 확인과 같은 동작' —
          DS Alert 기본(확인으로만 닫힘)과 다른 점은 closeOnBackdrop(딤 클릭 → onConfirm)과 Esc 처리로 맞춘다 (layer.tsx AlertDemo와 같은 닫기) */}
      <Alert
        open={fail}
        portal={lightLayerHost()}
        showBackdrop
        closeOnBackdrop
        title="제출 실패"
        message={'신청을 제출하지 못했습니다.\n입력한 내용은 그대로 남아 있으니 잠시 후 다시 제출해 주세요.'}
        actionLabel="확인"
        onConfirm={closeFail}
        onKeyDown={(e) => {
          if (e.key !== 'Escape' || e.defaultPrevented) return;
          // 처리한 Esc 표시: 디스크립션 창 등 바깥의 Esc 닫기가 함께 돌지 않게
          e.preventDefault();
          e.stopPropagation();
          closeFail();
        }}
      />
      {toast}
    </Stack>
  );
}

export const action: Record<string, FC> = {
  action_basic: () => (
    <Try hint="표에서 행을 고르거나 [전체 선택]을 눌러 보세요. 선택 건수 · 선택 합계가 바뀌고 [일괄 적용] · [선택 삭제]가 켜집니다. [선택 삭제]는 확인 다이얼로그(처음 포커스는 [취소])를 거쳐 삭제되고, [관련 기능]을 누르면 메뉴가 떠도 액션 영역 높이는 그대로입니다(아래 자리가 모자라면 위로 열림). 창이 좁아도 액션 영역은 줄을 바꾸지 않고 한 줄을 지키며, 예시를 옆으로 밀어 볼 수 있습니다. 다이얼로그 · 토스트 문구와 메뉴 항목의 실행 결과는 예시입니다(디스크립션에서 문구 · 동작 TBD).">
      <ActionBasicDemo />
    </Try>
  ),
  action_bottom: () => (
    <Try hint="필수 항목을 채우면 ‘미충족 항목이 N건 있습니다’가 실시간으로 줄고, 0건이 되면 문구가 사라지며 [신청제출]이 켜집니다. 납부 방법을 자동이체로 바꾸면 필수 항목이 2건 늘어납니다. [신청제출]을 누르면 확인 다이얼로그(처음 포커스는 [취소])가 뜨고 [확인]으로 접수완료를 확인할 수 있습니다. ‘제출 실패로 흉내’를 켜고 제출하면 실패 얼럿이 뜨고(확인 · Esc · 딤 클릭 모두 같은 닫기) 입력 내용은 그대로 남습니다. 다이얼로그 · 얼럿 · 토스트 문구는 예시입니다(디스크립션에서 문구 TBD).">
      <ActionBottomDemo />
    </Try>
  ),
};
