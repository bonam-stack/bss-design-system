// StatusText: 상태를 아이콘과 문구로 표시한다. 입력 필드 안내 · 오류 문구는 HelperText를 쓴다.
// Figma: BSS DS Library v2.0.1 ❖ StatusText › StatusText (19182:6021) · size(medium · small) × tone(neutral · info · success · warning · danger), label
// 구성: IconSlot(tone별 filled 아이콘) + label. 아이콘 · 글자는 같은 색 토큰(tone별 color/fg 의미 토큰)을 쓴다.
import { createContext, useContext } from 'react';
import type { HTMLAttributes } from 'react';
import { Icon, textStyle, tok, ds } from '../shared';

export type StatusTextTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type StatusTextSize = 'medium' | 'small';

/** StatusTextGroup이 내려 주는 것 (안의 StatusText가 그룹과 같은 size를 쓴다) */
export const StatusTextGroupContext = createContext<{ size?: StatusTextSize } | null>(null);

export interface StatusTextProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** medium 아이콘 16 · label/13/500, small 아이콘 14 · caption/12/400. StatusTextGroup 안에서는 그룹 size를 따른다 */
  size?: 'medium' | 'small';
  /** 상태 색 · 아이콘: neutral(정보 아이콘 · 흐린 회색) · info · success · warning · danger */
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** 상태 문구 (색 · 아이콘 없이도 상태가 읽히게 쓴다) */
  label?: string;
}

// tone → 색 (Figma 변수 그대로) · 아이콘 (Icon/Filled…)
const TONE = {
  neutral: { color: tok('color-fg-neutral-muted-default'), icon: 'filled/info' },
  info: { color: tok('color-fg-info-strong'), icon: 'filled/info' },
  success: { color: tok('color-fg-success-strong'), icon: 'filled/success' },
  warning: { color: tok('color-fg-warning-strongest'), icon: 'filled/warning' },
  danger: { color: tok('color-fg-danger-strong'), icon: 'filled/danger' },
} as const;

const SIZE = {
  medium: { gap: tok('space-6'), icon: tok('size-icon-medium'), text: textStyle('label-13-500') },
  small: { gap: tok('space-4'), icon: tok('size-icon-small'), text: textStyle('caption-12-400') },
} as const;

export const StatusText = ds<HTMLSpanElement, StatusTextProps>(function StatusText({ size, tone = 'neutral', label = 'Label', style, ...rest }: StatusTextProps, ref) {
  const group = useContext(StatusTextGroupContext);
  const s = SIZE[size ?? group?.size ?? 'medium'];
  const t = TONE[tone] ?? TONE.neutral;
  return (
    <span
      ref={ref}
      data-part="statusText"
      {...rest}
      style={{ display: 'inline-flex', alignItems: 'center', flexShrink: 0, gap: s.gap, color: t.color, whiteSpace: 'nowrap', verticalAlign: 'middle', ...style }}
    >
      <span data-part="icon" style={{ display: 'flex', flexShrink: 0 }}>
        <Icon name={t.icon} size={s.icon} color={t.color} />
      </span>
      <span data-part="label" style={{ ...s.text, color: t.color }}>{label}</span>
    </span>
  );
});

StatusText.meta = { texts: { label: 'Label' } };
