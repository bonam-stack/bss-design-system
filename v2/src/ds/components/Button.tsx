// Button: 실제 <button>. type 5종(square · round · icon · iconPlain · text) × appearance × emphasis × size × state.
// Figma: BSS DS Library ❖ Button 7225:918 (type → appearance → emphasis → size → state · showLeadingIcon · showTrailingIcon · showUnderline · showFocus · label), 변형 212개
// 2026-12-30 갱신: appearance에 inverse(round · iconPlain, 어두운 바탕 위) · overlay(icon, 이미지 위 · xsmall 20)가 생기고, text의 strong · subtle은 emphasis로 옮겼다
//   text = appearance base × emphasis strong · subtle(large · medium) + appearance accent × emphasis default(medium). 다른 type의 emphasis는 default
//   예전 appearance strong · subtle(text) = appearance base + emphasis strong · subtle, 예전 size fixed = medium으로 그대로 받는다
// 앞 · 뒤 아이콘 자리(showLeadingIcon · showTrailingIcon)의 Figma 기본 아이콘은 Icon/Blank(자리 표시)다. Blank는 Figma처럼 제 색(gray/900)으로,
// 넘긴 실제 아이콘은 버튼 글자색을 따라 그린다
import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { FocusRing, Icon, font, motion, tok, tokState, useInteraction, ds } from '../shared';

type Look = 'default' | 'hover' | 'pressed' | 'disabled';
type Appearance = 'base' | 'primary' | 'secondary' | 'accent' | 'danger' | 'inverse' | 'overlay';
type Size = 'xlarge' | 'large' | 'medium' | 'small' | 'xsmall';
/** @deprecated text의 예전 appearance. appearance="base"와 emphasis="strong" · "subtle"로 쓴다 */
type LegacyAppearance = 'strong' | 'subtle';
/** @deprecated text의 예전 size 이름(= medium). size="medium"으로 쓴다 */
type LegacySize = 'fixed';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** square 기본 버튼 · round 알약형 · icon 바탕이 있는 아이콘 · iconPlain 아이콘만 · text 글자 버튼 */
  type?: 'square' | 'round' | 'icon' | 'iconPlain' | 'text';
  /** square: base · primary · secondary · accent · danger / round: base · accent · danger · inverse / icon: base · accent · danger · overlay(xsmall) / iconPlain: base · inverse / text: base · accent(medium).
   *  inverse는 어두운 바탕 위, overlay는 이미지 위에 놓는다. 예전 strong · subtle(@deprecated)은 base + 같은 이름의 emphasis로 받는다 */
  appearance?: 'base' | 'primary' | 'secondary' | 'accent' | 'danger' | 'inverse' | 'overlay' | LegacyAppearance;
  /** text의 base에서 strong(진한 글자) · subtle(연한 글자). 그 밖의 조합은 default (text base에서 default · 비우면 subtle) */
  emphasis?: 'default' | 'strong' | 'subtle';
  /** @deprecated 예전 이름. Figma에서 appearance로 바뀌었다 */
  variants?: ButtonProps['appearance'];
  /** square: xlarge~small / round · icon · iconPlain: large~small / icon overlay: xsmall / text: large · medium (예전 fixed(@deprecated) = medium) */
  size?: 'xlarge' | 'large' | 'medium' | 'small' | 'xsmall' | LegacySize;
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: Look;
  /** 글자 (icon · iconPlain에서는 보조기기용 이름) */
  label?: string;
  showLeadingIcon?: boolean;
  showTrailingIcon?: boolean;
  /** text 버튼 밑줄 */
  showUnderline?: boolean;
  showFocus?: boolean;
  /** icons/svg 아래 이름 (예: line/search). 앞 · 뒤 아이콘의 기본은 Figma처럼 line/blank(자리 표시) */
  leadingIcon?: string;
  trailingIcon?: string;
  icon?: string;
  /** <button type> */
  htmlType?: 'button' | 'submit' | 'reset';
}

// 크기별 글자 스타일 (DS 컴포넌트 명세 textStyles). 높이 · 여백 · 모서리 · 아이콘은 모두 크기별 토큰으로 읽는다
const TEXT = { xlarge: font('label', 16, 600), large: font('label', 15, 600), medium: font('label', 15, 500), small: font('label', 14, 500) };
// 컴포넌트 토큰이 없는 조합은 Figma가 연결한 Primitive · Semantic 변수 그대로 (상태별)
const INVERSE = {
  border: { default: 'color-gray-400', hover: 'color-gray-300', pressed: 'color-gray-200', disabled: 'color-gray-600' },
  fg: { default: 'color-fg-on-inverse', hover: 'color-fg-on-inverse', pressed: 'color-fg-on-inverse', disabled: 'color-gray-600' },
  icon: { default: 'color-fg-on-inverse', hover: 'color-gray-200', pressed: 'color-gray-300', disabled: 'color-gray-600' },
} as const;
const OVERLAY_BG = { default: 'color-gray-600', hover: 'color-gray-700', pressed: 'color-gray-800', disabled: 'color-gray-400' } as const;
const STRONG_FG = { default: 'color-gray-900', hover: 'color-gray-800', pressed: 'color-gray-700', disabled: 'color-gray-400' } as const;
/** 아이콘 자리의 Figma 기본(Icon/Blank)은 제 색 그대로, 실제 아이콘은 글자색(currentColor) */
const BLANK = 'line/blank';
const slotColor = (name: string) => (name === BLANK ? tok('color-gray-900') : undefined);

export const Button = ds<HTMLButtonElement, ButtonProps>(function Button({ type = 'square', appearance, variants: legacy, emphasis = 'default', size = 'xlarge', state, label = 'Button', showLeadingIcon = false, showTrailingIcon = false, showUnderline = false, showFocus = false, leadingIcon = BLANK, trailingIcon = BLANK, icon = 'line/search', htmlType = 'button', disabled, style, className, ...rest }: ButtonProps, ref) {
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const raw = appearance ?? legacy ?? 'base';
  // 예전 appearance strong · subtle = base + 같은 이름의 emphasis (따로 넘긴 emphasis가 먼저)
  const old = raw === 'strong' || raw === 'subtle' ? raw : null;
  const app: Appearance = old ? 'base' : (raw as Appearance);
  const emph = emphasis !== 'default' ? emphasis : old ?? 'default';
  const off = disabled || state === 'disabled';
  const look: Look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  // fixed는 text의 예전 이름(= medium). 다른 type에 넘겨도 medium으로 받는다 (button-*-fixed-* 토큰은 없음)
  // xsmall은 icon overlay 전용(20): 다른 type · appearance에서는 small로 받는다 (button-*-xsmall-* 토큰은 없음)
  const s0: Size = size === 'fixed' ? 'medium' : size;
  const sz: Size = type === 'text' ? (s0 === 'large' ? 'large' : 'medium') : type !== 'square' && s0 === 'xlarge' ? 'large' : s0 === 'xsmall' ? 'small' : s0;

  let box: CSSProperties = {};
  let fg = '';
  let ring = tok('focus-ring-radius');
  let content: JSX.Element;
  const slot = (name: string, dim: string, cls: string) => (
    <span className={cls} style={{ display: 'inline-flex' }}>
      <Icon name={name} size={dim} color={slotColor(name)} />
    </span>
  );

  if (type === 'square' || type === 'round') {
    const pre = type === 'square' ? `button-action-${sz}` : `button-inline-${sz}`;
    // Figma에 없는 조합은 기본(base)으로 받는다: square의 inverse · overlay, round의 primary · overlay
    const v = (type === 'square' && (app === 'inverse' || app === 'overlay')) || (type === 'round' && (app === 'primary' || app === 'overlay')) ? 'base' : app;
    const borderWidth = tok(type === 'square' ? 'button-action-border-width' : 'button-inline-border-width');
    if (v === 'inverse') {
      // round inverse: 어두운 바탕 위 투명 버튼 (회색 테두리 · 흰 글자, 컴포넌트 토큰 없이 Figma 변수 그대로)
      fg = tok(INVERSE.fg[look]);
      box = { background: tok('color-bg-transparent'), boxShadow: `inset 0 0 0 ${borderWidth} ${tok(INVERSE.border[look])}`, color: fg };
    } else {
      fg = tokState(`button-${v}-color-fg`, look);
      box = {
        background: tokState(`button-${v}-color-bg`, look),
        boxShadow: v === 'primary' ? undefined : `inset 0 0 0 ${borderWidth} ${tokState(`button-${v}-color-border`, look)}`,
        color: fg,
      };
    }
    box = {
      height: tok(`${pre}-size-height`),
      minWidth: tok(`${pre}-size-min-width`),
      padding: `0 ${tok(`${pre}-space-padding-x`)}`,
      gap: tok(type === 'square' ? 'button-action-space-gap' : 'button-inline-space-gap'),
      borderRadius: type === 'square' ? tok(`${pre}-radius`) : tok('button-inline-radius'),
      ...box,
    };
    ring = tok(`${pre}-focus-ring-radius`);
    content = (
      <>
        {showLeadingIcon ? slot(leadingIcon, tok(`${pre}-icon-size`), 'ds-button__iconslot') : null}
        <span className="ds-button__label" style={{ ...TEXT[sz as keyof typeof TEXT], whiteSpace: 'nowrap', textAlign: 'center' }}>{label}</span>
        {showTrailingIcon ? slot(trailingIcon, tok(`${pre}-icon-size`), 'ds-button__trailing') : null}
      </>
    );
  } else if (type === 'icon' || type === 'iconPlain') {
    let iconSize = tok(`button-icon-only-${sz}-icon-size`);
    if (type === 'icon' && app === 'overlay') {
      // icon overlay: 이미지 위에 올리는 진한 바탕 아이콘 버튼. xsmall(20 · 아이콘 12) 하나뿐이라 size와 상관없이 이 크기로 그린다
      fg = tok('color-white');
      iconSize = tok('size-icon-xsmall');
      box = { width: tok('size-20'), height: tok('size-20'), borderRadius: tok('radius-6'), background: tok(OVERLAY_BG[look]), color: fg };
      ring = tok('button-icon-only-small-focus-ring-radius');
    } else if (type === 'icon') {
      const v = app === 'primary' || app === 'secondary' || app === 'inverse' ? 'base' : app;
      fg = tokState(`button-${v}-color-fg`, look);
      box = {
        width: tok(`button-icon-only-${sz}-size`),
        height: tok(`button-icon-only-${sz}-size`),
        borderRadius: tok('button-icon-only-radius'),
        background: tokState(`button-${v}-color-bg`, look),
        boxShadow: `inset 0 0 0 ${tok('button-icon-only-border-width')} ${tokState(`button-${v}-color-border`, look)}`,
        color: fg,
      };
      ring = tok(`button-icon-only-${sz}-focus-ring-radius`);
    } else {
      // iconPlain: base(button-iconOnly-plain) · inverse(어두운 바탕 위 흰 아이콘)
      const inverse = app === 'inverse';
      fg = inverse ? tok(INVERSE.icon[look]) : tokState('button-icon-only-plain-color-fg', look);
      box = { width: iconSize, height: iconSize, background: inverse ? tok('color-bg-transparent') : tok('button-icon-only-plain-color-bg-default'), color: fg };
    }
    content = <Icon name={icon} size={iconSize} />;
  } else {
    // text: base × emphasis strong · subtle(비우면 subtle, 예전 base) + accent(Figma는 medium만)
    const v = app === 'accent' ? 'accent' : emph === 'strong' ? 'strong' : 'subtle';
    const large = sz === 'large';
    // accent = button-text-*, subtle = button-text-base-*, strong은 컴포넌트 토큰이 없어 Figma 변수(gray 단계) 그대로
    fg = v === 'accent' ? tokState('button-text-color-fg', look) : v === 'subtle' ? tokState('button-text-base-color-fg', look) : tok(STRONG_FG[look]);
    const lh = large ? tok('font-label-16-500-line-height') : tok('font-label-14-400-line-height');
    const iconSize = large ? tok('size-icon-large') : tok('button-text-icon-size');
    box = { gap: tok('button-text-space-gap'), minHeight: lh, background: tok('button-text-color-bg-default'), color: fg };
    content = (
      <>
        {showLeadingIcon ? slot(leadingIcon, iconSize, 'ds-button__iconslot') : null}
        <span style={{ position: 'relative', display: 'flex', alignItems: 'center', minHeight: lh }}>
          <span className="ds-button__label" style={{ ...(large ? font('label', 16, 500) : font('label', 14, 400)), whiteSpace: 'nowrap' }}>{label}</span>
          {/* 밑줄은 Figma에서 글자와 같은 색 */}
          {showUnderline ? <span className="ds-button__underline" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: tok('border-width-1'), background: 'currentColor' }} /> : null}
        </span>
        {showTrailingIcon ? slot(trailingIcon, iconSize, 'ds-button__trailing') : null}
      </>
    );
  }

  return (
    <button
      ref={ref} {...rest}
      type={htmlType}
      disabled={off}
      // 아이콘형은 글이 안 보이므로 이름이 필요: 넘긴 aria-label, 없으면 label (전에는 넘긴 aria-label이 label 기본 글 'Button'에 덮였다)
      aria-label={type === 'icon' || type === 'iconPlain' ? (rest['aria-label'] ?? label) : rest['aria-label']}
      className={['ds-button__root', className].filter(Boolean).join(' ')}
      {...it.pointer}
      {...it.focus}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        margin: 0,
        padding: 0,
        border: 0,
        outline: 'none',
        font: 'inherit',
        cursor: off ? 'not-allowed' : 'pointer',
        WebkitTapHighlightColor: 'transparent',
        // 상태가 바뀔 때 바탕 · 글자 · 테두리(안쪽 그림자)가 함께 바뀐다
        transition: motion('state', 'background-color', 'color', 'box-shadow'),
        ...box,
        ...style,
      }}
    >
      {content}
      {showFocus || it.focusVisible ? <FocusRing radius={ring} className="ds-button__focusring" /> : null}
    </button>
  );
});

Button.meta = { texts: { label: 'Button' }, icons: { leadingIcon: BLANK, trailingIcon: BLANK, icon: 'line/search' } };
