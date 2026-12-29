// Alert: 꼭 알아야 할 정보를 알리고 확인 버튼 하나로만 닫는 알림 대화상자. 제목(선택) + 메시지 + primary 버튼 1개, 헤더 닫기 없음.
// Figma: BSS_DS_Library_Component_v2.0 ❖ Alert › Alert (7414:324) · 단일 컴포넌트, showTitle, title · message
// 토큰: DS 컴포넌트 명세 alert (overlay-* 바탕 · 모서리 · 여백 · 제목/메시지 색, alert-size-width 360, alert-content-space-gap, alert-shadow, 버튼 button-action large)
// 기본은 포털 미리보기 안에 보이도록 제자리에 그린다(뒤 배경(Dim)은 showBackdrop). portal을 켜면 Dialog처럼 화면 위 레이어 · 뒤 배경 · 포커스 가두기 · 포커스 복귀(parts/Layer).
// 확인 버튼으로만 닫는다: 배경을 눌러도(closeOnBackdrop 기본 false) · Esc로도 닫히지 않는다.
import { useId } from 'react';
import type { HTMLAttributes } from 'react';
import { Button } from './Button';
import { OverlayBackdrop, overlayBox, overlayTitle } from './Modal';
import { textStyle, tok, ds } from '../shared';
import { useLayer } from '../parts/Layer';
import type { LayerProps } from '../parts/Layer';
import { Inside, useHeld } from '../parts/Presence';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>, LayerProps {
  /** 여닫는 값. false로 바꾸면 사라지는 움직임이 끝난 뒤 화면에서 빠진다. 넘기지 않으면 움직임 없이 놓인 자리에 그대로 보인다 */
  open?: boolean;
  showTitle?: boolean;
  title?: string;
  message?: string;
  /** 확인 버튼 글자 (내용을 인지했음을 나타내는 문구) */
  actionLabel?: string;
  /** 확인 버튼을 누를 때 (Alert은 이 버튼으로만 닫는다. closeOnBackdrop을 켜면 배경을 눌러도 불린다) */
  onConfirm?: () => void;
  /** 뒤 배경(Dim)을 함께 그린다 (portal이면 기본 켬) */
  showBackdrop?: boolean;
}

export const Alert = ds<HTMLDivElement, AlertProps>(function Alert(props: AlertProps, ref) {
  const { showTitle = true, title = 'Title', message = 'Sample Text', actionLabel = 'Button', onConfirm, showBackdrop, open, portal, trapFocus, initialFocus, restoreFocus, closeOnBackdrop = false, className, style, ...rest } = useHeld(props);
  const layer = useLayer(ref, { open, portal, trapFocus, initialFocus, restoreFocus, closeOnBackdrop }, { modal: true, onClose: onConfirm, showBackdrop });
  const titleId = useId();
  const msgId = useId();
  if (!layer.mounted) return null;
  return layer.frame(
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={showTitle ? titleId : undefined}
        aria-describedby={msgId}
        ref={layer.ref} {...rest}
        className={`ds-alert__root${className ? ` ${className}` : ''}`}
        style={{ ...overlayBox, width: tok('alert-size-width'), boxShadow: tok('alert-shadow'), ...layer.fade, ...style }}
      >
        <Inside p={layer.presence}>
        <div className="ds-alert__contents" style={{ display: 'flex', flexDirection: 'column', gap: tok('alert-content-space-gap') }}>
          {showTitle ? (
            <h2 id={titleId} className="ds-alert__title" style={overlayTitle}>
              {title}
            </h2>
          ) : null}
          <p id={msgId} className="ds-alert__message" style={{ ...textStyle('body-16-400'), margin: 0, color: tok('overlay-message-color-fg-default'), whiteSpace: 'pre-line' }}>
            {message}
          </p>
        </div>
        <div className="ds-alert__actions" style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }}>
          <Button appearance="primary" size="large" label={actionLabel} onClick={onConfirm} />
        </div>
        </Inside>
      </div>,
    (c, p) => <OverlayBackdrop on={!!showBackdrop} presence={p}>{c}</OverlayBackdrop>,
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
Alert.meta = { texts: { title: 'Title', message: 'Sample Text' } };
