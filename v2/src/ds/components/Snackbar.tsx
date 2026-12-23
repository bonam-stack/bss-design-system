// Snackbar: 작업 결과를 잠시 알린다. 제목 · 처리 현황(건수) 또는 설명 문구 · 후속 액션(버튼 1개 + 닫기).
// Figma: BSS DS Library v2.0.1 ❖ Snackbar (type status · basic, title · statusContent 슬롯 · message · showAction · showClose,
//   내부 _Item/Snackbar/Status: tone info · success · danger, label · count · showSeparator)
import { useRef } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Button } from './Button';
import { textStyle, tok, ds, useMergedRef } from '../shared';
import { fadeSmall, isOpen, useHeld, usePresence } from '../parts/Presence';

export interface SnackbarStatus {
  tone: 'info' | 'success' | 'danger';
  label: string;
  count: string | number;
}

export interface SnackbarProps {
  /** 여닫는 값. false로 바꾸면 사라지는 움직임이 끝난 뒤 화면에서 빠진다. 넘기지 않으면 움직임 없이 놓인 자리에 그대로 보인다 */
  open?: boolean;
  /** status: 제목 + 처리 현황(건수) · basic: 제목 + 설명 문구 */
  type?: 'status' | 'basic';
  title?: string;
  /** 설명 문구 (type basic). 길면 줄을 바꾼다 */
  message?: string;
  /** 처리 현황 (Figma statusContent 슬롯). 빈 배열이면 제목만 보인다 */
  statuses?: SnackbarStatus[];
  /** statuses 대신 직접 넣는 처리 현황 */
  children?: ReactNode;
  /** 후속 액션 영역 (버튼 + 닫기) */
  showAction?: boolean;
  /** 액션 영역의 닫기 */
  showClose?: boolean;
  actionLabel?: string;
  onAction?: () => void;
  onClose?: () => void;
  className?: string;
  style?: CSSProperties;
}

const SAMPLE: SnackbarStatus[] = [
  { tone: 'info', label: '신청 건수', count: 10 },
  { tone: 'success', label: '정상처리 건수', count: 10 },
  { tone: 'danger', label: '오류 건수', count: 10 },
];

/** Figma _Item/Snackbar/Status: 처리 현황 한 칸 (앞 칸이 있으면 점으로 나눈다) */
export function SnackbarStatusItem({ tone, label, count, showSeparator = false }: SnackbarStatus & { showSeparator?: boolean }) {
  return (
    <span data-part="status" style={{ display: 'flex', alignItems: 'center', gap: tok('snackbar-group-space-gap'), flexShrink: 0 }}>
      {showSeparator ? <span data-part="separator" aria-hidden="true" style={{ flexShrink: 0, width: tok('snackbar-separator-size'), height: tok('snackbar-separator-size'), borderRadius: tok('snackbar-separator-radius'), background: tok('snackbar-separator-color-bg-default') }} /> : null}
      <span data-part="content" style={{ display: 'flex', alignItems: 'center', gap: tok('snackbar-label-space-gap') }}>
        <span style={{ ...textStyle('label-13-500'), color: tok('snackbar-label-color-fg-default'), whiteSpace: 'nowrap' }}>{label}</span>
        <span style={{ ...textStyle('label-14-500'), color: tok(`snackbar-${tone}-count-color-fg-default`), whiteSpace: 'nowrap' }}>{count}</span>
      </span>
    </span>
  );
}

export const Snackbar = ds<HTMLDivElement, SnackbarProps>(function Snackbar(props: SnackbarProps, ref) {
  const { type = 'status', title = 'Title', message = '설명 문구', statuses = SAMPLE, children, showAction = true, showClose = true, actionLabel = 'Button', onAction, onClose, open, className, style } = useHeld(props);
  const node = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(node, ref);
  const p = usePresence(node, isOpen(open), open !== undefined);
  if (!p.mounted) return null;
  const fg = tok('snackbar-action-group-color-fg-default');
  const status = children ?? statuses.map((s, i) => <SnackbarStatusItem key={i} {...s} showSeparator={i > 0} />);
  const hasStatus = type === 'status' && (children !== undefined || statuses.length > 0);
  return (
    <div ref={merged}
      role="status"
      data-part="snackbar"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        width: 506 /* Figma 예시 너비 (레이아웃 · style로 바꾼다) */,
        gap: tok('snackbar-space-gap'),
        padding: `${tok('snackbar-space-padding-y')} ${tok('snackbar-space-padding-x')}`,
        borderRadius: tok('snackbar-radius'),
        background: tok('snackbar-color-bg-default'),
        backdropFilter: `blur(${tok('snackbar-effect-blur')})`,
        WebkitBackdropFilter: `blur(${tok('snackbar-effect-blur')})`,
        ...fadeSmall(p),
        ...style,
      }}
    >
      <div data-part="contentGroup" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: tok('snackbar-content-space-gap') }}>
        <span data-part="title" style={{ ...textStyle('label-14-700'), color: tok('snackbar-title-color-fg-default'), overflowWrap: 'anywhere' }}>{title}</span>
        {type === 'basic' ? (
          <span data-part="message" style={{ ...textStyle('label-13-500'), color: tok('snackbar-message-color-fg-default'), overflowWrap: 'anywhere' }}>{message}</span>
        ) : null}
        {hasStatus ? <div data-part="statusContent" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tok('snackbar-group-space-gap') }}>{status}</div> : null}
      </div>
      {showAction ? (
        <div data-part="actionGroup" style={{ display: 'flex', alignItems: 'center', gap: tok('snackbar-action-group-space-gap'), flexShrink: 0 }}>
          <Button
            type="round"
            size="large"
            label={actionLabel}
            onClick={onAction}
            // 어두운 바탕 위 버튼: Snackbar 토큰으로 바탕 · 테두리 · 글자색을 덮는다
            style={{ background: tok('snackbar-action-group-color-bg-default'), boxShadow: `inset 0 0 0 ${tok('snackbar-action-group-border-width')} ${tok('snackbar-action-group-color-border-default')}`, color: fg }}
          />
          {showClose ? (
            <span data-part="closeBox" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: tok('snackbar-close-button-size'), height: tok('snackbar-close-button-size') }}>
              <Button type="iconPlain" size="medium" icon="line/close" label="닫기" onClick={onClose} style={{ color: fg }} />
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
});

Snackbar.meta = { texts: { title: 'Title', message: '설명 문구' } };
