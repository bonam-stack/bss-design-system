// 입력 칸 공통 (TextField · PasswordField · TextArea): 상태 판정, 칸 색, 라벨(FieldLabel), 도움말(HelperText), 포커스 링.
// Figma: 세 컴포넌트가 같은 field/* 토큰과 구조(Label → textfieldGroup[invalidBox › inputBox] → HelperText)를 쓴다.
import type { CSSProperties, ReactNode } from 'react';
import { FocusRing, tok, tokState } from './shared';
import type { useInteraction } from './shared';
import { FieldLabel } from './components/Label';
import { HelperText } from './components/HelperText';

// Figma 2026-12 갱신: TextField · PasswordField · TextArea · SearchField · NumberField의 state focus → typing (토큰 이름은 그대로 *-focus).
// DateField · DatePicker는 아직 focus. 둘 다 받아 같은 모양(*-focus 토큰)으로 그린다
export type FieldState = 'default' | 'hover' | 'focus' | 'typing' | 'entered' | 'readOnly' | 'disabled';
export type Importance = 'none' | 'attention' | 'required';

/** 모양을 정하는 상태: 고정한 state가 있으면 그것, 없으면 실제 상태(비활성 → 읽기 전용 → 포커스 → hover → 값 있음) */
export function fieldLook(o: { state?: FieldState; disabled?: boolean; readOnly?: boolean; focused: boolean; hover: boolean; hasValue: boolean }): FieldState {
  if (o.disabled) return 'disabled';
  if (o.state && o.state !== 'default') return o.state;
  if (o.readOnly) return 'readOnly';
  if (o.focused) return 'focus';
  if (o.hover) return 'hover';
  return o.hasValue ? 'entered' : 'default';
}


/** 상태 · 중요도 · 오류에 따른 칸 색 */
export function fieldColors(look: FieldState, importance: Importance, invalid: boolean) {
  const t = look === 'entered' ? 'default' : look === 'readOnly' ? 'readonly' : look === 'typing' ? 'focus' : look;
  const pre = importance === 'none' ? 'field' : `field-${importance}`;
  const error = invalid && ['default', 'hover', 'focus', 'typing', 'entered'].includes(look);
  const bgKey = error && t === 'default' ? 'error' : t;
  const borderKey = error ? 'error' : t;
  const fgKey = t === 'hover' ? 'default' : t;
  return {
    error,
    background: tokState(`${pre}-color-bg`, bgKey),
    border: tokState(`${pre}-color-border`, borderKey),
    /** 바깥 2px 띠: 상태별 field-ring 토큰 (지금 DS 값은 오류만 색이 있고 나머지는 투명) */
    ring: `${tok('field-ring-border-width')} solid ${tokState('field-ring-color-border', borderKey)}`,
    text: tokState(`field-color-fg`, fgKey),
    placeholder: tok('field-placeholder-color-fg-default'),
  };
}

/** 입력 요소 기본 모양 지우기 */
export const bareInput: CSSProperties = { display: 'block', width: '100%', minWidth: 0, margin: 0, padding: 0, border: 0, outline: 'none', background: 'transparent', color: 'inherit', font: 'inherit', letterSpacing: 'inherit' };

/** 라벨 · 칸 · 도움말을 세로로 쌓는 바깥 틀 */
/** 칸 + 도움말 묶음 (FieldFrame 안) */
function group(p: Parameters<typeof FieldFrame>[0], helperError: boolean, box: CSSProperties) {
  return (
    <div style={{ position: 'relative', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: tok(`${p.name}-helper-space-gap`), ...(p.height ? { flex: '1 1 0', minHeight: 0 } : {}), ...box }}>
      <div {...p.pointer} style={{ position: 'relative', display: 'flex', ...(p.height ? { flex: '1 1 0', minHeight: 0 } : {}) }}>
        {p.children}
        {p.showRing ? <FocusRing radius={p.ringRadius} /> : null}
      </div>
      {p.showHelperText && p.helperText ? (
        <HelperText id={`${p.id}-help`} state={helperError ? 'error' : 'default'} message={p.helperText} showCount={!!p.count} count={p.count?.count} max={p.count?.max} style={{ width: 'auto', alignSelf: 'stretch' }} />
      ) : null}
    </div>
  );
}

export function FieldFrame(p: {
  /** 토큰 앞자리: text-field · password-field · text-area */
  name: string;
  id: string;
  width: number | string;
  /** 최소 너비 (기본: 예시 레이아웃 120 = size-40 × 3). 좁은 자리에 넣을 때 0 등으로 줄인다 */
  minWidth?: number | string;
  /** 전체 높이 (TextArea: Figma처럼 라벨 · 도움말을 포함한 틀 높이를 정하고, 칸이 남는 높이를 채운다) */
  height?: number | string;
  minHeight?: number | string;
  label?: string;
  showLabel: boolean;
  /** 라벨 필수 별표. 비우면 importance=required일 때 붙인다 (Figma 레이어가 있는 필드는 Label › showRequired를 따로 받는다) */
  showRequired?: boolean;
  importance: Importance;
  helperText?: string;
  showHelperText: boolean;
  invalid: boolean;
  look: FieldState;
  count?: { count: number; max?: number };
  ringRadius: string;
  showRing: boolean;
  className?: string;
  style?: CSSProperties;
  pointer: ReturnType<typeof useInteraction>['pointer'];
  children: ReactNode;
  /** 칸 오른쪽 버튼 (Figma fieldRow › trailingButton, 칸–버튼 간격 space/8). 있으면 칸 너비는 width, 전체는 버튼만큼 넓어진다 */
  trailing?: ReactNode;
}) {
  const helperError = p.invalid && ['default', 'hover', 'focus', 'typing', 'entered'].includes(p.look);
  return (
    <div className={p.className} style={{ display: 'inline-flex', flexDirection: 'column', gap: tok(`${p.name}-label-space-gap`), width: p.trailing ? undefined : p.width, minWidth: p.trailing ? undefined : p.minWidth ?? `calc(${tok('size-40')} * 3)`, height: p.height, minHeight: p.minHeight, boxSizing: p.height ? 'border-box' : undefined, ...p.style }}>
      {p.showLabel && p.label ? (
        <FieldLabel htmlFor={p.id} emphasis="subtle" showRequired={p.showRequired ?? p.importance === 'required'}>
          {p.label}
        </FieldLabel>
      ) : null}
      {p.trailing ? (
        <div data-part="fieldRow" style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-8') }}>
          {group(p, helperError, { width: p.width, minWidth: p.minWidth ?? `calc(${tok('size-40')} * 3)`, flexShrink: 1 })}
          {p.trailing}
        </div>
      ) : (
        group(p, helperError, { alignSelf: 'stretch' })
      )}
    </div>
  );
}
