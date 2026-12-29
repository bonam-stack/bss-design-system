// 움직임을 실제 컴포넌트로 눌러 보는 예시: 모션 문서(#motion)와 컴포넌트 문서(04 개발 정보 › 인터랙션 토큰)가 같이 쓴다.
// 그림을 따로 그리지 않는다. 컴포넌트에 들어 있는 움직임이 그대로 보인다.
// 화면 위로 뜨는 창은 미리보기 라이트 층(theme.ts)에 붙인다: 포털이 다크여도 컴포넌트는 원소스 그대로 보인다.
// 화면 위 자리가 정해진 것은 카드 안이 아니라 그 자리에 띄운다 (UX 패턴 가이드 '토스트 · 스낵바' · '피드백 체계'):
//   Toast · Snackbar = 화면 아래 가운데(포털 짧은 알림과 같은 자리, Y-504) · Stripe = GNB 아래 머리 줄 가운데 · 모달 · 다이얼로그 · 얼럿 = 뒤 배경 + 화면 가운데.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Accordion, Alert, Button, DatePicker, Dialog, Modal, Popover, Select, SidePanel, Snackbar, Stripe, Switch, Toast, Tooltip, ViewerModal } from '../ds';
import { lightLayerHost } from './theme';
import { placeStripe, placeToast } from './floatPlace';

/** 띄운 예시는 한 번에 하나: 다른 예시를 띄우면 앞의 것을 닫는다(12-29 사용자 '다른 액션 띄우면 사라져야'). 가이드도 알림을 여러 개 겹쳐 쌓지 않는다 */
let closeOpen: (() => void) | null = null;

/** 버튼으로 여닫는 예시 한 벌. 띄운 알림 안에서 닫으면 포커스를 버튼으로 돌려준다.
 *  열려 있는 동안 다른 예시 칸(.mo-live — 스위치 · 아코디언 · 선택 목록 등)을 눌러도 닫는다. 띄운 알림 자체(라이트 층)를 누르는 것은 그대로 */
function Toggle({ on, off = '닫기', children }: { on: string; off?: string; children: (open: boolean, set: (v: boolean) => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  // 스스로 닫을 때(닫기 · Esc)만 포커스를 이 버튼으로 돌려준다. 다른 예시 때문에 닫힐 때는 돌려주지 않는다:
  // 돌려주면 화면이 이 버튼으로 굴러 가 방금 누른 단추를 놓친다 (그래서 사이드 패널은 restoreFocus를 끄고 여기서 돌려준다)
  const set = (v: boolean) => {
    const cur = document.activeElement;
    if (!v && cur instanceof HTMLElement && cur.closest('.mo-float, [data-ds-layer]')) btn.current?.focus();
    setOpen(v);
  };
  useEffect(() => {
    if (!open) return;
    closeOpen?.();
    const mine = () => setOpen(false);
    closeOpen = mine;
    const away = (e: PointerEvent) => {
      const card = e.target instanceof Element ? e.target.closest('.mo-live') : null;
      if (card && !card.contains(btn.current)) mine();
    };
    document.addEventListener('pointerdown', away, true);
    return () => {
      document.removeEventListener('pointerdown', away, true);
      if (closeOpen === mine) closeOpen = null;
    };
  }, [open]);
  return (
    <>
      <Button ref={btn} type="square" size="small" label={open ? off : on} aria-expanded={open} onClick={() => set(!open)} />
      {children(open, set)}
    </>
  );
}

/** 화면 위 정해진 자리에 띄우는 칸 (라이트 층). bottom = 화면 아래 가운데(편집 막대 · 창 아래 단추 줄이 있으면 그 위) · top = GNB 아래 머리 줄 가운데 */
function Float({ at, open, children }: { at: 'bottom' | 'top'; open: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const run = () => (at === 'top' ? placeStripe : placeToast)(box.current);
    run();
    window.addEventListener('resize', run);
    return () => window.removeEventListener('resize', run);
  }, [open, at]);
  return createPortal(
    <div ref={box} className={`mo-float mo-float--${at}`}>
      {children}
    </div>,
    lightLayerHost(),
  );
}

/** 토스트: 4초 뒤 스스로 사라지고, 마우스를 올린 동안은 시간을 멈춘다 (가이드 표시 규칙) */
function ToastDemo() {
  return <Toggle on="토스트 띄우기" off="토스트 닫기">{(open, set) => <ToastFloat open={open} onDone={() => set(false)} />}</Toggle>;
}
function ToastFloat({ open, onDone }: { open: boolean; onDone: () => void }) {
  const [hold, setHold] = useState(false);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!open) setHold(false);
  }, [open]);
  useEffect(() => {
    if (!open || hold) return;
    const t = setTimeout(() => done.current(), 4000);
    return () => clearTimeout(t);
  }, [open, hold]);
  return (
    <Float at="bottom" open={open}>
      <div onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
        <Toast open={open} status="success" message="저장했습니다." />
      </div>
    </Float>
  );
}

function TooltipDemo() {
  const [open, setOpen] = useState(false);
  return (
    <span className="mo-at" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Button type="square" size="small" label="마우스를 올려 보세요" onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
      <Tooltip open={open} placement="top" align="center" text="보조 설명입니다" style={{ position: 'absolute', bottom: 'calc(100% + var(--space-8))', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap' }} />
    </span>
  );
}

const DEMOS: Record<string, () => ReactNode> = {
  Switch: () => <Switch size="large" aria-label="움직여 보기" />,
  Accordion: () => (
    <Accordion type="basic" size="medium" width="100%" title="기본 정보">
      <p className="mo-text">접힌 내용이 높이만큼 펼쳐지며 서서히 보이고, 꺾쇠가 같은 시간으로 돕니다. 다 펼쳐지면 높이를 고정하지 않습니다.</p>
    </Accordion>
  ),
  Select: () => <Select portal={lightLayerHost()} size="medium" width="100%" aria-label="요금제" placeholder="요금제 선택" options={['5G 프리미엄', '5G 스탠다드', 'LTE 플러스']} />,
  DatePicker: () => <DatePicker portal={lightLayerHost()} showCalendar={false} size="medium" label="조회일" />,
  Tooltip: () => <TooltipDemo />,
  Popover: () => (
    <Toggle on="팝오버 열기">
      {(open, set) => (
        <span className="mo-over">
          <Popover open={open} placement="bottom" showFooter={false} title="집계 기준" content="부가세를 뺀 금액입니다." onClose={() => set(false)} />
        </span>
      )}
    </Toggle>
  ),
  Toast: () => <ToastDemo />,
  Snackbar: () => (
    <Toggle on="스낵바 띄우기" off="스낵바 닫기">
      {(open, set) => (
        <Float at="bottom" open={open}>
          <Snackbar open={open} type="basic" title="보관했습니다" message="보관함에서 볼 수 있습니다." actionLabel="실행 취소" style={{ maxWidth: '100%', boxSizing: 'border-box' }} onAction={() => set(false)} onClose={() => set(false)} />
        </Float>
      )}
    </Toggle>
  ),
  Stripe: () => (
    <Toggle on="스트라이프 띄우기" off="스트라이프 닫기">
      {(open, set) => (
        <Float at="top" open={open}>
          <Stripe open={open} tone="info" message="점검이 예정되어 있습니다." onClose={() => set(false)} />
        </Float>
      )}
    </Toggle>
  ),
  Modal: () => <Toggle on="모달 열기">{(open, set) => <Modal open={open} portal={lightLayerHost()} title="고객 정보 수정" onClose={() => set(false)} content={<p className="mo-text">닫기 버튼이나 Esc, 뒤 배경을 눌러 닫습니다.</p>} showContentPadding trailingActions={<Button appearance="base" size="large" label="닫기" onClick={() => set(false)} />} />}</Toggle>,
  Dialog: () => (
    <Toggle on="다이얼로그 열기">
      {(open, set) => <Dialog open={open} portal={lightLayerHost()} title="저장할까요?" message="입력한 내용을 저장합니다." secondaryLabel="취소" primaryLabel="저장" onPrimary={() => set(false)} onSecondary={() => set(false)} onClose={() => set(false)} />}
    </Toggle>
  ),
  ViewerModal: () => <Toggle on="뷰어 열기">{(open, set) => <ViewerModal open={open} portal={lightLayerHost()} title="신청서" onClose={() => set(false)} trailingActions={<Button appearance="base" size="xlarge" label="닫기" onClick={() => set(false)} />} />}</Toggle>,
  SidePanel: () => (
    <Toggle on="사이드 패널 열기" off="사이드 패널 닫기">
      {(open, set) => <SidePanel open={open} portal={lightLayerHost()} restoreFocus={false} title="요금제 정보" onClose={() => set(false)} actions={<Button appearance="base" size="xlarge" label="닫기" onClick={() => set(false)} style={{ flex: 1 }} />} />}
    </Toggle>
  ),
  Alert: () => <Toggle on="얼럿 띄우기" off="얼럿 닫기">{(open, set) => <Alert open={open} portal={lightLayerHost()} title="저장하지 못했습니다" message="잠시 후 다시 시도해 주세요." actionLabel="확인" onConfirm={() => set(false)} />}</Toggle>,
};
export const MOTION_DEMO_NAMES = Object.keys(DEMOS);

/** 컴포넌트 하나의 움직임을 눌러 보는 칸 (예시가 없으면 아무것도 그리지 않는다) */
export function MotionDemo({ name }: { name: string }) {
  const Demo = DEMOS[name];
  return Demo ? (
    <div className="mo-live">
      <Demo />
    </div>
  ) : null;
}
