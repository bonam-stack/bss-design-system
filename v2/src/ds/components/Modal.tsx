// Modal: 화면 위에 레이어로 열려 정보 입력 · 수정 · 상세 확인 같은 별도 작업을 하게 하는 창. 제목 + 닫기 · content 슬롯 · 아래 버튼 영역.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Modal › Modal (3863:861) · size 3 (small 720 · medium 960 · large 1280), showClose · showAction · showBadge · showGuide · showHeaderActions · showContentPadding, title · guide, 슬롯 content · headerActions · leadingActions · trailingActions
// 구조(2026-12 갱신): header(제목 · 배지 · 안내 · 헤더 액션 · 닫기, 아래 구분선) / 본문(기본 여백 없음) / footer(위 구분선, 버튼 large)
// 토큰: DS 컴포넌트 명세 modal (overlay-* 공통 바탕 · 모서리 · 여백, modal-<size>-size-width, modal-content/footer-space-gap, modal-shadow)
// 기본은 포털 미리보기 안에 보이도록 제자리에 그린다(뒤 배경(Dim)은 showBackdrop). 실제 화면에서는 portal을 켜면 화면 위 레이어로 뜨고
// 포커스를 안에 가두며, 닫히면 열기 전 포커스로 돌려준다(parts/Layer).
import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { useId } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { Stepper } from './Stepper';
import { textStyle, tok, ds } from '../shared';
import { useLayer } from '../parts/Layer';
import type { LayerProps } from '../parts/Layer';

export type ModalSize = 'small' | 'medium' | 'large';

/** Figma 예시 내용(_ContentPlaceholder) 높이: 슬롯에 내용을 넣지 않았을 때 그리는 자리 크기 (토큰 없음 · 예시 전용) */
const SAMPLE_HEIGHT: Record<ModalSize, number> = { small: 450, medium: 450, large: 638 };
export const VIEWER_SAMPLE_HEIGHT = SAMPLE_HEIGHT.large;

export interface ModalProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'content'>, LayerProps {
  size?: ModalSize;
  /** 제목 오른쪽 닫기 버튼 */
  showClose?: boolean;
  /** 아래 버튼 영역(leadingActions · trailingActions) */
  showAction?: boolean;
  title?: string;
  /** 제목 옆 배지 (Badge basic · highlight) */
  showBadge?: boolean;
  /** 배지 글자 */
  badgeLabel?: string;
  /** 제목 옆 안내 문구 (Figma guide, size=large에 있음) */
  showGuide?: boolean;
  guide?: string;
  /** 닫기 왼쪽 헤더 액션 (Figma headerActions 슬롯, size=large에만 있음) */
  showHeaderActions?: boolean;
  /** Figma headerActions 슬롯 (기본: 확대 비율 Stepper small · 되돌리기 Button icon small) */
  headerActions?: ReactNode;
  /** 본문 둘레 여백 24 (기본 끔 = 본문이 모달 폭을 채움) */
  showContentPadding?: boolean;
  /** Figma content 슬롯 (기본: 내용 자리 표시) */
  content?: ReactNode;
  /** Figma leadingActions 슬롯: 아래 왼쪽 버튼 */
  leadingActions?: ReactNode;
  /** Figma trailingActions 슬롯: 아래 오른쪽 버튼 (기본: secondary · primary 버튼 large) */
  trailingActions?: ReactNode;
  /** 닫기 버튼 · Esc */
  onClose?: () => void;
  /** 뒤 배경(Dim)을 함께 그린다 (Figma 컴포넌트에는 없고 Usage Examples 배경). 기본: 제자리면 끔, portal이면 켬 */
  showBackdrop?: boolean;
}

/** Figma _ContentPlaceholder: 슬롯에 넣을 내용 자리 (회색 바탕 가운데 "Contents Area") */
export function ContentPlaceholder({ label = 'Contents Area', minHeight, style }: { label?: string; minHeight?: string; style?: CSSProperties }) {
  return (
    <div
      data-part="contentPlaceholder"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
        width: '100%',
        minHeight,
        flex: 1,
        background: tok('color-t-gray-80'),
        color: tok('color-gray-600'),
        textAlign: 'center',
        ...textStyle('label-13-400'),
        ...style,
      }}
    >
      {label}
    </div>
  );
}

/** 모달 · 다이얼로그 뒤 배경(Dim): overlay-backdrop-color-bg-default. on이 아니면 그대로 돌려준다 */
export function OverlayBackdrop({ on, children }: { on: boolean; children: ReactNode }) {
  if (!on) return <>{children}</>;
  return (
    <div data-part="dim" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', width: '100%', padding: tok('space-24'), background: tok('overlay-backdrop-color-bg-default') }}>
      {children}
    </div>
  );
}

/** 오버레이 공통 상자 (overlay-* 바탕 · 모서리 · 여백 · 간격) */
export const overlayBox: CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
  // 화면보다 넓어지지 않게 (부모 % 기준이면 미리보기 칸에서 Figma 너비보다 줄어든다)
  maxWidth: '100vw',
  gap: tok('overlay-space-gap'),
  padding: `${tok('overlay-space-padding-y')} ${tok('overlay-space-padding-x')}`,
  borderRadius: tok('overlay-radius'),
  background: tok('overlay-color-bg-default'),
};

/** 오버레이 제목 글자 (overlay-title, heading/20/700) */
export const overlayTitle: CSSProperties = { ...textStyle('heading-20-700'), flex: 1, minWidth: 0, margin: 0, color: tok('overlay-title-color-fg-default') };

/** 제목 옆 닫기 버튼 (button-iconOnly plain large, 28 상자 안) */
export function OverlayClose({ className, onClose }: { className: string; onClose?: () => void }) {
  return (
    <span className={className} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: tok('size-28'), height: tok('size-28') }}>
      <Button type="iconPlain" size="large" icon="line/close" label="Close" onClick={onClose} />
    </span>
  );
}

export const escToClose = (onClose?: () => void) => (e: KeyboardEvent<HTMLElement>) => {
  if (e.key === 'Escape' && onClose) {
    e.stopPropagation();
    onClose();
  }
};

// DS 전달본에 아직 없는 Figma 변수(modal/header/* · modal/footer/color/border · modal/borderWidth)는 Figma가 가리키는 토큰을 쓴다
//   modal/header/space/paddingY → space/20 · modal/borderWidth → borderWidth/thin
//   modal/header/color/border/default → color/border/neutral/strong · modal/footer/color/border/default → color/border/neutral/faint
/** 안쪽 선 (Figma INSIDE 선: 높이는 그대로) */
const innerLine = (side: 'top' | 'bottom', color: string) => `inset 0 ${side === 'top' ? tok('border-width-thin') : `calc(-1 * ${tok('border-width-thin')})`} 0 ${tok(color)}`;

/** 기본 헤더 액션: 확대 비율 Stepper(small, 100%) · 되돌리기 Button(icon, small) */
function SampleHeaderActions() {
  return (
    <>
      <Stepper size="small" defaultValue={100} suffix="%" step={10} min={10} label="확대 비율" aria-label="확대 비율" />
      <Button type="icon" size="small" icon="line/retry" label="원래 크기" />
    </>
  );
}

export const Modal = ds<HTMLDivElement, ModalProps>(function Modal({ size = 'small', showClose = true, showAction = true, title = 'Title', showBadge = false, badgeLabel = 'Badge', showGuide = false, guide = 'Ctrl + 마우스 휠로 표 확대/축소', showHeaderActions = true, headerActions, showContentPadding = false, content, leadingActions, trailingActions, onClose, showBackdrop, open, portal, trapFocus, initialFocus, restoreFocus, closeOnBackdrop, className, style, onKeyDown, ...rest }: ModalProps, ref) {
  const titleId = useId();
  const layer = useLayer(ref, { open, portal, trapFocus, initialFocus, restoreFocus, closeOnBackdrop }, { modal: true, onClose, showBackdrop });
  // headerActions · guide는 Figma size=large에만 있다
  const large = size === 'large';
  if (!layer.open) return null;
  return layer.frame(
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        ref={layer.ref} {...rest}
        className={`ds-modal__root${className ? ` ${className}` : ''}`}
        onKeyDown={(e) => {
          escToClose(onClose)(e);
          onKeyDown?.(e);
        }}
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          boxSizing: 'border-box',
          maxWidth: '100vw',
          overflow: 'hidden',
          width: tok(`modal-${size}-size-width`),
          borderRadius: tok('overlay-radius'),
          background: tok('overlay-color-bg-default'),
          boxShadow: tok('modal-shadow'),
          ...style,
        }}
      >
        <div
          className="ds-modal__header"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: tok('overlay-header-space-gap'),
            padding: `${tok('space-20')} ${tok('overlay-space-padding-x')}`,
            boxShadow: innerLine('bottom', 'color-border-neutral-strong'),
          }}
        >
          <div className="ds-modal__title-box" style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0, gap: tok('overlay-header-space-gap') }}>
            <h2 id={titleId} className="ds-modal__title" style={{ ...overlayTitle, flex: '0 1 auto' }}>
              {title}
            </h2>
            {showBadge ? <Badge className="ds-modal__badge" type="basic" tone="highlight" label={badgeLabel} /> : null}
            {large && showGuide ? (
              <span className="ds-modal__guide" style={{ paddingLeft: tok('space-4'), color: tok('color-gray-700'), ...textStyle('label-14-400') }}>
                {guide}
              </span>
            ) : null}
          </div>
          {large && showHeaderActions ? (
            <div className="ds-modal__header-actions" style={{ display: 'flex', alignItems: 'center', gap: tok('overlay-group-space-gap') }}>
              {headerActions ?? <SampleHeaderActions />}
            </div>
          ) : null}
          {showClose ? <OverlayClose className="ds-modal__close" onClose={onClose} /> : null}
        </div>
        <div className="ds-modal__content" style={{ display: 'flex', flexDirection: 'column', padding: showContentPadding ? `${tok('overlay-space-padding-y')} ${tok('overlay-space-padding-x')}` : undefined }}>
          {content ?? <ContentPlaceholder style={{ minHeight: SAMPLE_HEIGHT[size] }} />}
        </div>
        {showAction ? (
          <div
            className="ds-modal__footer"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: tok('modal-footer-space-gap'),
              padding: `${tok('overlay-space-padding-y')} ${tok('overlay-space-padding-x')}`,
              boxShadow: innerLine('top', 'color-border-neutral-faint'),
            }}
          >
            <div style={{ display: 'flex', flex: 1, gap: tok('overlay-group-space-gap') }}>{leadingActions}</div>
            <div className="ds-modal__actions" style={{ display: 'flex', gap: tok('overlay-group-space-gap') }}>
              {trailingActions ?? (
                <>
                  <Button appearance="secondary" size="large" label="취소" onClick={onClose} />
                  <Button appearance="primary" size="large" label="저장" />
                </>
              )}
            </div>
          </div>
        ) : null}
      </div>,
    (c) => <OverlayBackdrop on={!!showBackdrop}>{c}</OverlayBackdrop>,
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
Modal.meta = { texts: { title: 'Title', badgeLabel: 'Badge', guide: 'Ctrl + 마우스 휠로 표 확대/축소' } };
