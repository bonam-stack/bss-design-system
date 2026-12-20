// Toast: 한 줄 결과 알림. 액션 · 닫기 없이 잠시 보였다 사라진다 (보이는 시간은 쓰는 쪽이 정한다).
// Figma: BSS DS Library v2.0.1 ❖ Toast (status default · success · warning · danger · loading, message)
import type { CSSProperties } from 'react';
import { Icon, textStyle, tok, ds } from '../shared';

export interface ToastProps {
  /** default: 아이콘 없음 · success · warning · danger · loading: 앞 아이콘 */
  status?: 'default' | 'success' | 'warning' | 'danger' | 'loading';
  message?: string;
  className?: string;
  style?: CSSProperties;
}

const ICON = { success: 'colored/success', warning: 'colored/warning', danger: 'colored/error', loading: 'colored/loading' } as const;

export const Toast = ds<HTMLDivElement, ToastProps>(function Toast({ status = 'default', message = 'Message', className, style }: ToastProps, ref) {
  return (
    <div ref={ref}
      role={status === 'danger' ? 'alert' : 'status'}
      aria-busy={status === 'loading' || undefined}
      data-part="toast"
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: tok('toast-space-gap'),
        padding: `${tok('toast-space-padding-y')} ${tok('toast-space-padding-x')}`,
        borderRadius: tok('toast-radius'),
        background: tok('toast-color-bg-default'),
        backdropFilter: `blur(${tok('toast-effect-blur')})`,
        WebkitBackdropFilter: `blur(${tok('toast-effect-blur')})`,
        ...style,
      }}
    >
      {status !== 'default' ? <span data-part="icon" style={{ display: 'flex', flexShrink: 0 }}><Icon name={ICON[status]} size={tok('toast-icon-size')} /></span> : null}
      <span data-part="message" style={{ ...textStyle('label-14-500'), color: tok('toast-color-fg-default'), whiteSpace: 'nowrap' }}>{message}</span>
    </div>
  );
});

Toast.meta = { texts: { message: 'Message' } };
