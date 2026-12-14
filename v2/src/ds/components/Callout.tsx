// Callout: 화면 안 안내 사항을 바탕 색과 앞 아이콘으로 눈에 띄게 전한다.
// Figma: BSS DS Library v2.0.1 ❖ Callout (tone 7 × layout horizontal · vertical,
//   showLeadingIcon · showTitle · showDescription · showBackground · showClose · title · description)
// horizontal은 제목 옆에 본문을 한 줄로 두고 showTitle을 쓰지 않는다(제목 항상 표시). vertical은 제목 줄 아래 본문을 두고 showBackground를 쓰지 않는다(바탕 항상 표시).
import type { CSSProperties } from 'react';
import { Button } from './Button';
import { Icon, textStyle, tok, ds } from '../shared';

export interface CalloutProps {
  tone?: 'neutral' | 'info' | 'success' | 'attention' | 'warning' | 'danger' | 'highlight';
  layout?: 'horizontal' | 'vertical';
  showLeadingIcon?: boolean;
  /** vertical만 (horizontal은 제목을 늘 보인다) */
  showTitle?: boolean;
  showDescription?: boolean;
  /** horizontal만 (vertical은 바탕을 늘 깐다) */
  showBackground?: boolean;
  showClose?: boolean;
  title?: string;
  description?: string;
  /** 닫기 버튼을 눌렀을 때 */
  onClose?: () => void;
  className?: string;
  style?: CSSProperties;
}

// tone → 앞 아이콘 (색은 callout-<tone>-icon-color-fg-default)
const ICON = { neutral: 'filled/info', info: 'filled/info', success: 'filled/success', attention: 'filled/info', warning: 'filled/warning', danger: 'filled/danger', highlight: 'filled/info' } as const;

export const Callout = ds<HTMLDivElement, CalloutProps>(function Callout({ tone = 'neutral', layout = 'horizontal', showLeadingIcon = true, showTitle = true, showDescription = true, showBackground = true, showClose = true, title = 'Title', description = 'Description', onClose, className, style }: CalloutProps, ref) {
  const vertical = layout === 'vertical';
  const bg = tok(`callout-${tone}-color-bg-default`);
  // 제목 한 줄 높이: 아이콘 칸 · 닫기 칸이 제목 줄에 맞춰 선다
  const line = tok('font-label-15-600-line-height');
  const titleEl = <span data-part="title" style={{ ...textStyle('label-15-600'), color: tok('callout-title-color-fg-default'), whiteSpace: 'nowrap', flexShrink: 0 }}>{title}</span>;
  return (
    <div ref={ref}
      role="note"
      data-part="callout"
      className={className}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'flex-start',
        gap: tok('callout-space-gap'),
        padding: `${tok('callout-space-padding-y')} ${tok(vertical ? 'callout-vertical-space-padding-x' : 'callout-horizontal-space-padding-x')}`,
        borderRadius: tok('callout-radius'),
        background: vertical ? bg : undefined,
        ...style,
      }}
    >
      {!vertical && showBackground ? <span data-part="background" aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: tok('callout-radius'), background: bg }} /> : null}
      <div data-part="contentsGroup" style={{ position: 'relative', flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'flex-start', gap: tok('callout-space-gap') }}>
        {showLeadingIcon ? (
          <span data-part="iconBox" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, height: line }}>
            <Icon name={ICON[tone]} size={tok('callout-icon-size')} color={tok(`callout-${tone}-icon-color-fg-default`)} />
          </span>
        ) : null}
        {vertical ? (
          <div data-part="textBox" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: tok('callout-vertical-content-space-gap') }}>
            {showTitle ? <div data-part="titleLine" style={{ display: 'flex', alignItems: 'center' }}>{titleEl}</div> : null}
            {showDescription ? (
              <div data-part="subLine" style={{ display: 'flex', paddingTop: tok('callout-vertical-message-space-padding-top') }}>
                <span data-part="description" style={{ ...textStyle('label-14-400'), flex: '1 1 0', minWidth: 0, color: tok('callout-vertical-message-color-fg-default'), overflowWrap: 'anywhere' }}>{description}</span>
              </div>
            ) : null}
          </div>
        ) : (
          <div data-part="textBox" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'baseline', gap: tok('callout-horizontal-title-space-gap') }}>
            {titleEl}
            {showDescription ? <span data-part="description" style={{ ...textStyle('label-14-400'), flex: '1 1 0', minWidth: 0, color: tok('callout-horizontal-message-color-fg-default'), overflowWrap: 'anywhere' }}>{description}</span> : null}
          </div>
        )}
      </div>
      {showClose ? (
        <span data-part="closeBox" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: line, height: line }}>
          <Button type="iconPlain" size="large" icon="line/close" label="닫기" onClick={onClose} />
        </span>
      ) : null}
    </div>
  );
});

Callout.meta = { texts: { title: 'Title', description: 'Description' } };
