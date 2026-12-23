// Stripe: 시스템 전역 · 업무환경 메시지를 화면 상단 콘텍스트 바 가운데에 겹쳐 보여 주는 한 줄 알림.
// 업무처리 결과는 Toast · Snackbar, 입력 오류는 HelperText를 쓴다. 여러 개면 danger → warning → attention → info 순으로 먼저 보인다.
// showClose를 켜면 고정형(× 눌러 닫을 때까지), 끄면 삭제형(DS 기준 4초 뒤 사라짐: duration={4000}).
// Figma: BSS_DS_Library_Component_v2.0 ❖ Stripe › Stripe (15072:520) · tone 4, message · showClose
// 토큰: stripe-* (DS 명세 v2.0.1 · Figma stripe/* 배리어블). 그림자는 stripe-shadow(= shadow-xsmall)
import { useEffect, useRef, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Icon, textStyle, tok, ds, useMergedRef } from '../shared';
import { fadeSmall, isOpen, useHeld, usePresence } from '../parts/Presence';
import { Button } from './Button';

export type StripeTone = 'info' | 'attention' | 'warning' | 'danger';

export interface StripeProps extends HTMLAttributes<HTMLDivElement> {
  /** 여닫는 값. false로 바꾸면 사라지는 움직임이 끝난 뒤 화면에서 빠진다. 넘기지 않으면 스스로 닫힌다 (× · duration) */
  open?: boolean;
  /** info 안내 · 진행 · attention 사전 경고 · warning 확인 필요 · danger 오류 · 차단 */
  tone?: StripeTone;
  message?: string;
  /** 닫기 버튼 (켜면 고정형, 끄면 duration 뒤 사라지는 삭제형) */
  showClose?: boolean;
  /** 닫기 버튼을 누를 때 · 삭제형이 사라질 때 */
  onClose?: () => void;
  /** 삭제형(showClose 끔)이 사라지기까지 ms. DS 기준 4000. 비우면 사라지지 않는다 (문서 미리보기) */
  duration?: number;
}

/** tone별 아이콘 (색은 stripe-{tone}-* 토큰) */
const TONE: Record<StripeTone, { bg: string; border: string; icon: string; message: string; glyph: string }> = {
  info: { bg: 'stripe-info-color-bg-default', border: 'stripe-info-color-border-default', icon: 'stripe-info-icon-color-fg-default', message: 'stripe-info-message-color-fg-default', glyph: 'filled/info' },
  attention: { bg: 'stripe-attention-color-bg-default', border: 'stripe-attention-color-border-default', icon: 'stripe-attention-icon-color-fg-default', message: 'stripe-attention-message-color-fg-default', glyph: 'filled/info' },
  warning: { bg: 'stripe-warning-color-bg-default', border: 'stripe-warning-color-border-default', icon: 'stripe-warning-icon-color-fg-default', message: 'stripe-warning-message-color-fg-default', glyph: 'filled/warning' },
  danger: { bg: 'stripe-danger-color-bg-default', border: 'stripe-danger-color-border-default', icon: 'stripe-danger-icon-color-fg-default', message: 'stripe-danger-message-color-fg-default', glyph: 'filled/danger' },
};

export const Stripe = ds<HTMLDivElement, StripeProps>(function Stripe(props: StripeProps, ref) {
  // 넘긴 open이 없으면 스스로 여닫는다 (× · duration)
  const [inner, setInner] = useState(true);
  const given = props.open !== undefined;
  const { open, tone = 'info', message = '메시지를 입력하세요.', showClose = true, onClose, duration, style, ...rest } = useHeld({ ...props, open: given ? !!props.open : inner });
  const t = TONE[tone] || TONE.info;
  const node = useRef<HTMLDivElement>(null);
  const merged = useMergedRef(node, ref);
  const p = usePresence(node, isOpen(open), given);
  const close = () => {
    if (!given) setInner(false);
    onClose?.();
  };
  useEffect(() => {
    if (!open || showClose || !duration) return;
    const id = setTimeout(close, duration);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, showClose, duration]);
  if (!p.mounted) return null;
  return (
    <div
      data-part="root"
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      data-tone={tone}
      ref={merged} {...rest}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: tok('stripe-space-gap'),
        padding: `${tok('stripe-space-padding-y')} ${tok('stripe-space-padding-x')}`,
        borderRadius: tok('stripe-radius'),
        background: tok(t.bg),
        // Figma는 테두리를 자리에 넣는다 (테두리 1 + 안쪽 여백)
        border: `${tok('stripe-border-width')} solid ${tok(t.border)}`,
        boxShadow: tok('stripe-shadow'),
        ...fadeSmall(p),
        ...style,
      }}
    >
      <div data-part="messageBox" style={{ display: 'flex', alignItems: 'center', gap: tok('stripe-message-space-gap') }}>
        <span data-part="icon" style={{ display: 'flex' }}>
          <Icon name={t.glyph} size={tok('stripe-icon-size')} color={tok(t.icon)} />
        </span>
        <span data-part="message" style={{ ...textStyle('font-label-16-600'), color: tok(t.message), whiteSpace: 'nowrap' }}>
          {message}
        </span>
      </div>
      {showClose ? (
        <span data-part="closeBox" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: tok('stripe-close-button-size'), height: tok('stripe-close-button-size') }}>
          <Button type="iconPlain" size="large" icon="line/close" label="닫기" onClick={close} />
        </span>
      ) : null}
    </div>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
Stripe.meta = { texts: { message: '메시지를 입력하세요.' } };
