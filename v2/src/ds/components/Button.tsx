// Button: 실제 <button>. type 5종(square · round · icon · iconPlain · text) × appearance × size × state.
// Figma: BSS DS Library v2.0.1 ❖ Button (type → size → appearance → state · showLeadingIcon · showTrailingIcon · showUnderline · showFocus · label)
// text(2026-12 갱신): size large(label/16/500 · 아이콘 20) · medium(label/14/400 · 아이콘 16) × appearance strong · subtle (+ medium accent). 예전 base · fixed = subtle · medium
import type { ButtonHTMLAttributes, CSSProperties } from 'react';
import { FocusRing, Icon, font, motion, tok, tokState, useInteraction, ds } from '../shared';

type Look = 'default' | 'hover' | 'pressed' | 'disabled';
type Size = 'xlarge' | 'large' | 'medium' | 'small' | 'fixed';

export interface ButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** square 기본 버튼 · round 알약형 · icon 테두리 아이콘 · iconPlain 아이콘만 · text 글자 링크형 */
  type?: 'square' | 'round' | 'icon' | 'iconPlain' | 'text';
  /** square: primary · secondary · base · accent · danger / round · icon: base · accent · danger / text: strong · subtle · accent(medium) (예전 base = subtle) */
  appearance?: 'primary' | 'secondary' | 'base' | 'accent' | 'danger' | 'strong' | 'subtle';
  /** @deprecated 예전 이름. Figma에서 appearance로 바뀌었다 */
  variants?: ButtonProps['appearance'];
  /** square: xlarge~small / round · icon · iconPlain: large~small / text: large · medium (예전 fixed = medium, 비우면 medium) */
  size?: Size;
  /** 모양을 이 상태로 고정 (문서 예시용) */
  state?: Look;
  /** 글자 (icon · iconPlain에서는 보조기기용 이름) */
  label?: string;
  showLeadingIcon?: boolean;
  showTrailingIcon?: boolean;
  /** text 버튼 밑줄 */
  showUnderline?: boolean;
  showFocus?: boolean;
  /** icons/svg 아래 이름 (예: line/search) */
  leadingIcon?: string;
  trailingIcon?: string;
  icon?: string;
  /** <button type> */
  htmlType?: 'button' | 'submit' | 'reset';
}

// 크기별 글자 스타일 (DS 컴포넌트 명세 textStyles). 높이 · 여백 · 모서리 · 아이콘은 모두 크기별 토큰으로 읽는다
const TEXT = { xlarge: font('label', 16, 600), large: font('label', 15, 600), medium: font('label', 15, 500), small: font('label', 14, 500) };

export const Button = ds<HTMLButtonElement, ButtonProps>(function Button({ type = 'square', appearance, variants: legacy, size = 'xlarge', state, label = 'Button', showLeadingIcon = false, showTrailingIcon = false, showUnderline = false, showFocus = false, leadingIcon = 'line/search', trailingIcon = 'line/search', icon = 'line/search', htmlType = 'button', disabled, style, className, ...rest }: ButtonProps, ref) {
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const variants = appearance ?? legacy ?? 'base';
  const off = disabled || state === 'disabled';
  const look: Look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  // fixed는 text의 예전 이름(= medium). 다른 type에 넘겨도 medium으로 받는다 (button-*-fixed-* 토큰은 없음)
  const sz = (type === 'text' ? (size === 'large' ? 'large' : 'medium') : size === 'fixed' ? 'medium' : type !== 'square' && size === 'xlarge' ? 'large' : size) as Size;

  let box: CSSProperties = {};
  let fg = '';
  let ring = tok('focus-ring-radius');
  let content: JSX.Element;

  if (type === 'square' || type === 'round') {
    const pre = type === 'square' ? `button-action-${sz}` : `button-inline-${sz}`;
    // strong · subtle은 text 전용 appearance라 square · round에서는 기본(base)으로 받는다 (button-strong-* · button-subtle-* 토큰은 없음)
    const v = (type === 'round' && variants === 'primary') || variants === 'strong' || variants === 'subtle' ? 'base' : variants;
    fg = tokState(`button-${v}-color-fg`, look);
    box = {
      height: tok(`${pre}-size-height`),
      minWidth: tok(`${pre}-size-min-width`),
      padding: `0 ${tok(`${pre}-space-padding-x`)}`,
      gap: tok(type === 'square' ? 'button-action-space-gap' : 'button-inline-space-gap'),
      borderRadius: type === 'square' ? tok(`${pre}-radius`) : tok('button-inline-radius'),
      background: tokState(`button-${v}-color-bg`, look),
      boxShadow: v === 'primary' ? undefined : `inset 0 0 0 ${tok(type === 'square' ? 'button-action-border-width' : 'button-inline-border-width')} ${tokState(`button-${v}-color-border`, look)}`,
      color: fg,
    };
    ring = type === 'square' ? tok(`${pre}-focus-ring-radius`) : tok(`${pre}-focus-ring-radius`);
    content = (
      <>
        {showLeadingIcon ? <span className="ds-button__iconslot" style={{ display: 'inline-flex' }}><Icon name={leadingIcon} size={tok(`${pre}-icon-size`)} /></span> : null}
        <span className="ds-button__label" style={{ ...TEXT[sz as keyof typeof TEXT], whiteSpace: 'nowrap', textAlign: 'center' }}>{label}</span>
        {showTrailingIcon ? <span className="ds-button__trailing" style={{ display: 'inline-flex' }}><Icon name={trailingIcon} size={tok(`${pre}-icon-size`)} /></span> : null}
      </>
    );
  } else if (type === 'icon' || type === 'iconPlain') {
    if (type === 'icon') {
      const v = variants === 'primary' || variants === 'secondary' || variants === 'strong' || variants === 'subtle' ? 'base' : variants;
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
      fg = tokState(`button-icon-only-plain-color-fg`, look);
      box = { width: tok(`button-icon-only-${sz}-icon-size`), height: tok(`button-icon-only-${sz}-icon-size`), background: tok('button-icon-only-plain-color-bg-default'), color: fg };
    }
    content = <Icon name={icon} size={tok(`button-icon-only-${sz}-icon-size`)} />;
  } else {
    // text: strong · subtle · accent. 예전 base는 subtle. accent는 medium에만 있다
    const v = variants === 'accent' ? 'accent' : variants === 'strong' ? 'strong' : 'subtle';
    const large = sz === 'large';
    // DS 명세 v2.0.1은 글자 버튼을 appearance=accent · base(size=fixed)로만 적는다: accent = button-text-*, base = 코드의 subtle · medium = button-text-base-*
    // strong · large subtle은 명세에도 토큰이 없어 Figma 색(회색 단계)을 쓴다. 사용 불가는 accent만 button-text-color-fg-disabled, 나머지는 button-text-base-color-fg-disabled
    const GRAY = { strong: { default: 'color-gray-900', hover: 'color-gray-800', pressed: 'color-gray-700' }, subtle: { default: 'color-gray-600', hover: 'color-gray-700', pressed: 'color-gray-800' } } as const;
    if (v === 'accent') fg = tokState('button-text-color-fg', look);
    else if (look === 'disabled') fg = tok('button-text-base-color-fg-disabled');
    else if (v === 'subtle' && !large) fg = tokState('button-text-base-color-fg', look);
    else fg = tok(GRAY[v][look]);
    // 밑줄 · 아이콘은 Figma에서 strong · subtle 모두 button/text/base 색 (accent는 글자색)
    const line = v === 'accent' ? fg : tokState('button-text-base-color-fg', look);
    // 아이콘은 색이 따로 정해져 있어 글자와 같은 시간으로 함께 바꾼다
    const iconMotion = { transition: motion('state', 'color') };
    const lh = large ? tok('font-label-16-500-line-height') : tok('font-label-14-400-line-height');
    const iconSize = large ? tok('size-icon-large') : tok('button-text-icon-size');
    box = { gap: tok('button-text-space-gap'), minHeight: lh, background: tok('button-text-color-bg-default'), color: fg };
    content = (
      <>
        {showLeadingIcon ? <span className="ds-button__iconslot" style={{ display: 'inline-flex' }}><Icon name={leadingIcon} size={iconSize} color={line} style={iconMotion} /></span> : null}
        <span style={{ position: 'relative', display: 'flex', alignItems: 'center', minHeight: lh }}>
          <span className="ds-button__label" style={{ ...(large ? font('label', 16, 500) : font('label', 14, 400)), whiteSpace: 'nowrap' }}>{label}</span>
          {showUnderline ? <span className="ds-button__underline" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: tok('border-width-1'), background: line, transition: motion('state', 'background-color') }} /> : null}
        </span>
        {showTrailingIcon ? <span className="ds-button__trailing" style={{ display: 'inline-flex' }}><Icon name={trailingIcon} size={iconSize} color={line} style={iconMotion} /></span> : null}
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

Button.meta = { texts: { label: 'Button' }, icons: { leadingIcon: 'line/search', trailingIcon: 'line/search', icon: 'line/search' } };
