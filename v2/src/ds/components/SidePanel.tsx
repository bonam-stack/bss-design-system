// SidePanel: 화면 오른쪽에 열리는 패널. 열려 있는 동안에도 뒤 화면을 계속 조작할 수 있다(뒷배경 없음).
// 머리(제목 · 배지(선택) · 닫기) + 세로로 스크롤되는 본문(content 슬롯, 스크롤바 선택) + 아래 버튼 영역(actions 슬롯).
// Figma: BSS_DS_Library_Component_v2.0 ❖ Side Panel › SidePanel (7916:479) · showScrollbar · showBadge, title, 슬롯 content · actions
// 토큰: DS 컴포넌트 명세 sidePanel (side-panel-*, 배지 Badge basic highlight, 닫기 button-iconOnly plain medium, 스크롤바 scrollbar medium, 아래 버튼 button-action xlarge)
// 기본은 포털 미리보기 안에 보이도록 제자리에 그린다(화면에 붙이는 위치는 쓰는 쪽이 정한다). portal을 켜면 화면 오른쪽에 고정되고
// 열릴 때 패널로 포커스를 옮기며, 닫히면 열기 전 포커스로 돌려준다. 뒤 화면 조작을 막지 않으므로 포커스는 가두지 않는다(parts/Layer).
import { useId } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { Badge } from './Badge';
import { Button } from './Button';
import { ContentPlaceholder, escToClose } from './Modal';
import { Scrollbar, scrollbarOverlay } from '../parts/Scrollbar';
import { textStyle, tok, ds } from '../shared';
import { useLayer } from '../parts/Layer';
import type { LayerProps } from '../parts/Layer';
import { Inside, useHeld } from '../parts/Presence';

export interface SidePanelProps extends Omit<HTMLAttributes<HTMLElement>, 'title' | 'content'>, Omit<LayerProps, 'trapFocus' | 'closeOnBackdrop'> {
  showScrollbar?: boolean;
  /** 제목 옆 배지 */
  showBadge?: boolean;
  title?: string;
  badgeLabel?: string;
  /** Figma content 슬롯: 본문 (여백 없음, 세로 스크롤) */
  content?: ReactNode;
  /** Figma actions 슬롯: 아래 버튼 (최대 2개) */
  actions?: ReactNode;
  onClose?: () => void;
}

export const SidePanel = ds<HTMLElement, SidePanelProps>(function SidePanel(props: SidePanelProps, ref) {
  const { showScrollbar = false, showBadge = false, title = 'Title', badgeLabel = 'Badge', content, actions, onClose, open, portal, initialFocus, restoreFocus, className, style, onKeyDown, ...rest } = useHeld(props);
  const titleId = useId();
  const layer = useLayer(ref, { open, portal, initialFocus, restoreFocus }, { modal: false, onClose, showBackdrop: false, align: 'end' });
  if (!layer.mounted) return null;
  return layer.frame(
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby={titleId}
      ref={layer.ref} {...rest}
      className={`ds-side-panel__root${className ? ` ${className}` : ''}`}
      onKeyDown={(e) => {
        escToClose(onClose)(e);
        onKeyDown?.(e);
      }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
        width: tok('side-panel-size-width'),
        maxWidth: '100%',
        // 높이는 놓는 자리를 채운다 (Figma는 화면 높이로 고정). 자리에 높이가 없으면 내용만큼
        height: '100%',
        overflow: 'hidden',
        // 모서리는 각지게 (Figma 2026-12 갱신에서 바깥 모서리 둥글기 삭제 · 화면 가장자리에 붙는 패널)
        background: tok('side-panel-color-bg-default'),
        boxShadow: tok('side-panel-shadow'),
        // 화면 고정 층은 마우스를 통과시키므로 패널만 받는다
        pointerEvents: layer.floating ? 'auto' : undefined,
        ...layer.fade,
        ...style,
      }}
    >
      <Inside p={layer.presence}>
      <div
        className="ds-side-panel__header"
        style={{
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
          gap: tok('side-panel-header-space-gap'),
          padding: `${tok('side-panel-header-space-padding-top')} ${tok('side-panel-header-space-padding-x')} ${tok('side-panel-header-space-padding-bottom')}`,
          // 헤더 아래 구분선 (Figma sidePanel/header/color/border/default · borderWidth, 안쪽 선이라 높이는 그대로).
          // side-panel-header-* 선 토큰은 tokens.css 끝 'Figma 보충'에 있다 (명세 v2.0.1에 아직 없음)
          boxShadow: `inset 0 calc(-1 * ${tok('side-panel-header-border-width')}) 0 ${tok('side-panel-header-color-border-default')}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flex: 1, minWidth: 0, gap: tok('side-panel-header-space-gap') }}>
          <h2 id={titleId} className="ds-side-panel__title" style={{ ...textStyle('title-16-700'), margin: 0, color: tok('side-panel-title-color-fg-default'), overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {title}
          </h2>
          {showBadge ? <Badge className="ds-side-panel__badge" type="basic" tone="highlight" label={badgeLabel} /> : null}
        </div>
        <Button className="ds-side-panel__close" type="iconPlain" size="medium" icon="line/close" label="Close" onClick={onClose} />
      </div>
      <div className="ds-side-panel__content" style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1, minHeight: tok('size-360'), overflow: 'auto' }}>
        {content ?? <ContentPlaceholder style={{ borderRadius: 0 }} />}
        {/* Figma 예시: 길 698 안에 막대 60 (위아래 여백 2) */}
        {showScrollbar ? <Scrollbar className="ds-side-panel__scrollbar" direction="vertical" size="medium" length="auto" thumbRatio={8.65} style={scrollbarOverlay} /> : null}
      </div>
      <div
        className="ds-side-panel__footer"
        style={{
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
          gap: tok('side-panel-group-space-gap'),
          padding: `${tok('side-panel-footer-space-padding-y')} ${tok('side-panel-footer-space-padding-x')}`,
          borderTop: `${tok('side-panel-footer-border-width')} solid ${tok('side-panel-footer-color-border-default')}`,
        }}
      >
        {actions ?? (
          <>
            <Button appearance="base" size="xlarge" label="Button" onClick={onClose} style={{ flex: 1 }} />
            <Button appearance="primary" size="xlarge" label="Button" style={{ flex: 1 }} />
          </>
        )}
      </div>
      </Inside>
    </aside>,
    (c) => c,
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
SidePanel.meta = { texts: { title: 'Title' }, fill: true };
