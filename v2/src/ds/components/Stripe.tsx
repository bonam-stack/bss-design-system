// Stripe: 시스템 전역 · 업무환경 메시지를 화면 상단 콘텍스트 바 가운데에 겹쳐 보여 주는 한 줄 알림.
// 업무처리 결과는 Toast · Snackbar, 입력 오류는 HelperText를 쓴다. 여러 개면 danger → warning → attention → info 순으로 먼저 보인다.
// showClose를 켜면 고정형(× 눌러 닫을 때까지), 끄면 삭제형(DS 기준 4초 뒤 사라짐: duration={4000}).
// Figma: BSS_DS_Library_Component_v2.0 ❖ Stripe › Stripe (15072:520) · tone 4, message · showClose
// 토큰: DS 전달본 tokens.css에 아직 stripe-* 토큰이 없어 Figma stripe/* 배리어블이 가리키는 별칭 토큰을 쓴다.
//   테두리 info · attention · warning의 color/border/*/strong도 전달본에 없어 같은 값의 기본 색 토큰(blue-500 · yellow-600 · orange-500)을 쓴다.
//   모서리 8 · 테두리 1 · 그림자 shadow/xsmall (Figma에서 배리어블 연결 없음)
import { useEffect, useState } from 'react';
import type { HTMLAttributes } from 'react';
import { Icon, textStyle, tok } from '../shared';
import { Button } from './Button';

export type StripeTone = 'info' | 'attention' | 'warning' | 'danger';

export interface StripeProps extends HTMLAttributes<HTMLDivElement> {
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

/** tone별 색 (Figma stripe/{tone}/* → 별칭) */
const TONE: Record<StripeTone, { bg: string; border: string; icon: string; message: string; glyph: string }> = {
  info: { bg: 'color-bg-info-faint', border: 'color-blue-500', icon: 'color-fg-info-muted', message: 'color-fg-info-strongest', glyph: 'filled/info' },
  attention: { bg: 'color-bg-attention-faint', border: 'color-yellow-600', icon: 'color-fg-attention-muted', message: 'color-fg-attention-strongest', glyph: 'filled/info' },
  warning: { bg: 'color-bg-warning-faint', border: 'color-orange-500', icon: 'color-fg-warning-muted', message: 'color-fg-warning-strongest', glyph: 'filled/warning' },
  danger: { bg: 'color-bg-danger-faint', border: 'color-border-danger-strong', icon: 'color-fg-danger-muted', message: 'color-fg-danger-strongest', glyph: 'filled/danger' },
};

export function Stripe({ tone = 'info', message = '메시지를 입력하세요.', showClose = true, onClose, duration, style, ...rest }: StripeProps) {
  const t = TONE[tone] || TONE.info;
  const [open, setOpen] = useState(true);
  const close = () => {
    setOpen(false);
    onClose?.();
  };
  useEffect(() => {
    if (showClose || !duration) return;
    const id = setTimeout(close, duration);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showClose, duration]);
  if (!open) return null;
  return (
    <div
      data-part="root"
      role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      data-tone={tone}
      {...rest}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: tok('space-24'),
        padding: `${tok('space-16')} ${tok('space-20')}`,
        borderRadius: tok('radius-8'),
        background: tok(t.bg),
        // Figma는 테두리를 자리에 넣는다 (테두리 1 + 안쪽 여백)
        border: `${tok('border-width-thin')} solid ${tok(t.border)}`,
        boxShadow: tok('shadow-xsmall'),
        ...style,
      }}
    >
      <div data-part="messageBox" style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}>
        <span data-part="icon" style={{ display: 'flex' }}>
          <Icon name={t.glyph} size={tok('size-icon-large')} color={tok(t.icon)} />
        </span>
        <span data-part="message" style={{ ...textStyle('font-label-16-600'), color: tok(t.message), whiteSpace: 'nowrap' }}>
          {message}
        </span>
      </div>
      {showClose ? (
        <span data-part="closeBox" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: tok('size-24'), height: tok('size-24') }}>
          <Button type="iconPlain" size="large" icon="line/close" label="닫기" onClick={close} />
        </span>
      ) : null}
    </div>
  );
}

/** 포털 미리보기 · 예시의 기본 글 */
Stripe.meta = { texts: { message: '메시지를 입력하세요.' } };
