// 움직임을 실제 컴포넌트로 눌러 보는 예시: 모션 문서(#motion)와 컴포넌트 문서(04 개발 정보 › 인터랙션 토큰)가 같이 쓴다.
// 그림을 따로 그리지 않는다. 컴포넌트에 들어 있는 움직임이 그대로 보인다.
// 화면 위로 뜨는 창은 미리보기 라이트 층(theme.ts)에 붙인다: 포털이 다크여도 컴포넌트는 원소스 그대로 보인다.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Accordion, Alert, Button, DatePicker, Dialog, Modal, Popover, Select, SidePanel, Snackbar, Stripe, Switch, Toast, Tooltip, ViewerModal } from '../ds';
import { lightLayerHost } from './theme';

/** 버튼으로 여닫는 예시 한 벌 */
function Toggle({ on, off = '닫기', children }: { on: string; off?: string; children: (open: boolean, set: (v: boolean) => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="square" size="small" label={open ? off : on} aria-expanded={open} onClick={() => setOpen(!open)} />
      {children(open, setOpen)}
    </>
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
  Toast: () => <Toggle on="토스트 띄우기" off="토스트 닫기">{(open) => <Toast open={open} status="success" message="저장했습니다." />}</Toggle>,
  Snackbar: () => (
    <Toggle on="스낵바 띄우기" off="스낵바 닫기">
      {(open, set) => <Snackbar open={open} type="basic" title="보관했습니다" message="보관함에서 볼 수 있습니다." actionLabel="실행 취소" style={{ width: '100%', boxSizing: 'border-box' }} onAction={() => set(false)} onClose={() => set(false)} />}
    </Toggle>
  ),
  Stripe: () => <Toggle on="스트라이프 띄우기" off="스트라이프 닫기">{(open, set) => <Stripe open={open} tone="info" message="점검이 예정되어 있습니다." onClose={() => set(false)} />}</Toggle>,
  Modal: () => <Toggle on="모달 열기">{(open, set) => <Modal open={open} portal={lightLayerHost()} title="고객 정보 수정" onClose={() => set(false)} content={<p className="mo-text">닫기 버튼이나 Esc, 뒤 배경을 눌러 닫습니다.</p>} showContentPadding trailingActions={<Button appearance="base" size="large" label="닫기" onClick={() => set(false)} />} />}</Toggle>,
  Dialog: () => (
    <Toggle on="다이얼로그 열기">
      {(open, set) => <Dialog open={open} portal={lightLayerHost()} title="저장할까요?" message="입력한 내용을 저장합니다." secondaryLabel="취소" primaryLabel="저장" onPrimary={() => set(false)} onSecondary={() => set(false)} onClose={() => set(false)} />}
    </Toggle>
  ),
  ViewerModal: () => <Toggle on="뷰어 열기">{(open, set) => <ViewerModal open={open} portal={lightLayerHost()} title="신청서" onClose={() => set(false)} trailingActions={<Button appearance="base" size="xlarge" label="닫기" onClick={() => set(false)} />} />}</Toggle>,
  SidePanel: () => (
    <Toggle on="사이드 패널 열기" off="사이드 패널 닫기">
      {(open, set) => <SidePanel open={open} portal={lightLayerHost()} title="요금제 정보" onClose={() => set(false)} actions={<Button appearance="base" size="xlarge" label="닫기" onClick={() => set(false)} style={{ flex: 1 }} />} />}
    </Toggle>
  ),
  Alert: () => <Toggle on="얼럿 띄우기" off="얼럿 닫기">{(open, set) => <Alert open={open} title="저장하지 못했습니다" message="잠시 후 다시 시도해 주세요." actionLabel="확인" style={{ width: '100%' }} onConfirm={() => set(false)} />}</Toggle>,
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
