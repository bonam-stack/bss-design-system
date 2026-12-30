// Select: 목록에서 값 하나를 고른다. 칸(버튼)을 누르면 옵션 목록(listbox)이 열리고, 방향키 · Enter · Esc로도 고른다.
// Figma: BSS_DS_Library_Component_v2.0 ❖ Select / Dropdown › Select (3053:37864) · importance 3 × state 6 × invalid 2 × size 3, showLabel · showHelperText · showFocus
//        펼친 목록은 OptionList (21680:1334) type=select 인스턴스, 옵션 Item/OptionList/SelectOption (3082:38648) · selection 2 × size 3 × state 4
//        목록 스크롤바(showScrollbar)는 Select 속성에서 빠지고 OptionList 속성이 되었다. 여기서는 옵션이 넘칠 때만 스크롤바를 그린다
// 토큰: DS 컴포넌트 명세 select (칸 select-*, 색 field-*, 목록 select-list-*, 옵션 select-option-* · select-selected-option-*, 꺾쇠 button-icon-only-plain-*)
import { useEffect, useId, useRef, useState } from 'react';
import type { ButtonHTMLAttributes, KeyboardEvent } from 'react';
import { FocusRing, Icon, bool, motion, textStyle, tok, tokState, useInteraction, ds, useIsoLayoutEffect } from '../shared';
import { FieldFrame, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';
import { Scrollbar } from '../parts/Scrollbar';
import { Layer, LAYER_Z, useAnchorRect } from '../parts/Layer';
import { fadeSmall, useOuterLeaving, usePresence } from '../parts/Presence';

/** Figma state: open은 목록을 펼친 모양(코드 상태는 focus), selected는 값을 고른 모양(코드 상태는 default) */
export type SelectState = 'default' | 'hover' | 'open' | 'selected' | 'readOnly' | 'disabled';
export interface SelectOption {
  value: string;
  label?: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'defaultValue' | 'onChange' | 'type'> {
  /** 고른 값. 주면 제어 컴포넌트 (onChange로 새 값을 받는다) */
  value?: string;
  defaultValue?: string;
  /** 목록을 화면 위 레이어로 띄운다 (모달처럼 넘침을 자르는 상자 안에서 쓸 때). true면 document.body에, 요소를 넘기면 그 안에 (기본 false = 필드 아래 제자리) */
  portal?: boolean | Element;
  onChange?: (value: string) => void;
  /** 옵션 목록 (글자만 주면 값 = 글자) */
  options?: (string | SelectOption)[];
  size?: 'large' | 'medium' | 'small';
  importance?: Importance;
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용). open이면 목록을 펼쳐 보인다 */
  state?: SelectState;
  readOnly?: boolean;
  label?: string;
  showLabel?: boolean;
  /** 라벨 필수 별표 (Figma Select는 required 변형에서도 Label › showRequired를 꺼 두었다) */
  showRequired?: boolean;
  placeholder?: string;
  helperText?: string;
  showHelperText?: boolean;
  /** @deprecated Figma Select 속성에서 빠졌다(목록 스크롤바는 안의 OptionList 속성). 옵션이 목록 높이(7개)를 넘을 때만 스크롤바를 그리므로 따로 줄 필요가 없다.
   *  false이면 예전처럼 옵션을 모두 펼치고 스크롤바를 그리지 않는다 */
  showScrollbar?: boolean;
  showFocus?: boolean;
  /** 칸 폭 (기본 Figma 200). '100%'면 놓인 자리를 채운다 */
  width?: number | string;
  /** 칸 최소 너비 (기본 120). 시간 칸처럼 좁은 자리에서는 0으로 줄인다 */
  minWidth?: number | string;
  /** 칸에 보일 글. 기본은 고른 옵션의 글 */
  valueText?: string;
}

const TEXT = { large: textStyle('font-label-16-400'), medium: textStyle('font-label-15-400'), small: textStyle('font-label-14-400') };
/** Figma open 변형의 스크롤 막대 길이 · 스크롤바 위아래 여백(scrollbar-medium-space-padding-y). 막대 비율(%) 계산에만 쓴다 */
const FIGMA_THUMB = 60;
const SCROLLBAR_PAD = 2;
/** 목록에 한 번에 보이는 옵션 수 (Figma open 변형의 OptionList = 옵션 7개, 넘치면 스크롤) */
const ROWS = 7;
/** 옵션 좌우 여백: small만 따로 (Figma select/small/option/space/paddingX) */
const OPTION_PAD = { large: tok('select-option-space-padding-x'), medium: tok('select-option-space-padding-x'), small: tok('select-small-option-space-padding-x') };
const norm = (o: string | SelectOption): SelectOption => (typeof o === 'string' ? { value: o } : o);

export const Select = ds<HTMLButtonElement, SelectProps>(function Select({ value, defaultValue = '', onChange, options = ['Option 1', 'Option 2', 'Option 3'], size = 'large', importance = 'none', invalid, state, readOnly, label = 'Label', showLabel = false, showRequired = false, placeholder = 'Placeholder', helperText = 'HelperText', showHelperText = false, showScrollbar = true, showFocus = false, width = 200, minWidth, valueText, disabled, id, portal, className, style, onKeyDown, onClick, ...rest }: SelectProps, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const [openInner, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [hoverIdx, setHoverIdx] = useState(-1);
  const [pressIdx, setPressIdx] = useState(-1);
  const [keyNav, setKeyNav] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLUListElement>(null);
  const listBox = useRef<HTMLDivElement>(null);
  // 목록 스크롤바: 보이는 비율(%) · 스크롤 위치(%). 넘치지 않으면 null
  const [bar, setBar] = useState<{ ratio: number; pos: number } | null>(null);
  const it = useInteraction({ onFocus: rest.onFocus, onBlur: rest.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const list = options.map(norm);

  const off = disabled || state === 'disabled';
  const ro = readOnly || state === 'readOnly';
  const locked = off || ro;
  const open = !locked && (state === 'open' || openInner);
  const forced: FieldState | undefined = state === 'open' ? 'focus' : state === 'selected' ? 'entered' : state;
  const look = fieldLook({ state: forced, disabled: off, readOnly: ro, focused: open, hover: it.hover, hasValue: !!v });
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);
  const current = list.find((o) => o.value === v);
  const shown = valueText ?? (current ? current.label ?? current.value : v);

  useEffect(() => {
    if (!openInner) return;
    const close = (e: MouseEvent) => {
      const t = e.target as Node;
      if (root.current && !root.current.contains(t) && !listBox.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [openInner]);

  const pick = (o: SelectOption) => {
    if (o.disabled) return;
    if (value === undefined) setInner(o.value);
    onChange?.(o.value);
    setOpen(false);
  };
  const move = (from: number, dir: 1 | -1) => {
    for (let i = 1; i <= list.length; i++) {
      const n = (from + dir * i + list.length * 2) % list.length;
      if (!list[n].disabled) return n;
    }
    return from;
  };
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    if (locked) return;
    // 닫기(Esc · Tab)는 옵션이 없어도 받는다
    if (e.key === 'Escape' && open) {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === 'Tab' && openInner) {
      // 포커스가 다음 칸으로 가면 목록을 닫는다 (값은 바꾸지 않는다)
      setOpen(false);
      return;
    }
    if (!list.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setKeyNav(true);
      if (!open) {
        setOpen(true);
        setActive(Math.max(0, list.findIndex((o) => o.value === v)));
      } else setActive(move(active < 0 ? (e.key === 'ArrowDown' ? -1 : 0) : active, e.key === 'ArrowDown' ? 1 : -1));
    } else if ((e.key === 'Enter' || e.key === ' ') && open && active >= 0) {
      e.preventDefault();
      pick(list[active]);
    }
  };

  // 꺾쇠: 열림이면 위쪽, 잠김이면 비활성 색
  const chevron = locked ? tok('button-icon-only-plain-color-fg-disabled') : tok('button-icon-only-plain-color-fg-default');
  // 목록은 옵션 7개까지 보이고 넘치면 스크롤 (Figma 목록 안쪽 높이 = 옵션 7개 + 간격 6개, 높이 토큰 없음)
  const maxHeight = `calc(${tok(`select-${size}-option-size-height`)} * ${ROWS} + ${tok('select-list-space-gap')} * ${ROWS - 1})`;

  const syncBar = () => {
    const el = scroller.current;
    if (!el || !scrolls) return setBar(null);
    const over = el.scrollHeight - el.clientHeight;
    // 넘치지 않으면 스크롤바를 숨긴다. 문서 예시(state=open)는 목록이 꽉 찼을 때(옵션 7개, Figma open 변형) Figma 예시 막대(길이 60, 크기와 상관없이 같음)로 그린다
    if (over <= 1) return setBar(state === 'open' && list.length >= ROWS ? { ratio: (FIGMA_THUMB / Math.max(1, el.clientHeight - 2 * SCROLLBAR_PAD)) * 100, pos: 0 } : null);
    setBar({ ratio: (el.clientHeight / el.scrollHeight) * 100, pos: (el.scrollTop / over) * 100 });
  };
  // portal이면 필드의 화면 좌표 바로 아래에 띄운다
  // 필드를 담은 창이 사라지면 화면 위로 띄운 것도 함께 닫는다
  const outer = useOuterLeaving();
  const p = usePresence(listBox, open && !(portal && outer), false);
  // 아래 자리가 모자라면 위로 뒤집는다 (간격은 뒤집은 쪽에, 위로는 라벨이 아니라 칸 위 4px). 제자리 목록도 사용자가 연 것은 뒤집는다 (문서 예시 state=open은 그대로).
  // portal 목록이 위아래 모두 모자라면 사용자가 연 때 화면을 굴려 자리를 만든다. 굴려서 볼 수 없는 자리(화면에 고정된 띠 안 제자리 · 화면보다 긴 목록)는 목록 높이를 줄여 안에서 스크롤
  const anchor = useAnchorRect(root, p.mounted && (!!portal || state !== 'open'), listBox, { box: () => root.current?.querySelector<HTMLElement>('[data-part="selectBox"]') ?? null, fit: () => scroller.current, room: () => state !== 'open' });
  /** 줄인 목록 높이 (자리에 맞춰 줄였을 때만) */
  const fitH = anchor?.maxHeight ?? null;
  /** 목록 안 스크롤: 스크롤바를 켰거나 자리에 맞춰 줄였을 때 */
  const scrolls = showScrollbar || fitH !== null;
  // portal 목록은 자리(anchor)를 잰 다음 그림에서 붙으므로, 그때 다시 스크롤바를 맞춘다 (처음에는 목록이 없어 막대를 지운다)
  useIsoLayoutEffect(syncBar, [open, showScrollbar, options.length, size, state, fitH, !!anchor]);
  // 키보드로 옮긴 옵션이 목록 스크롤 밖이면 목록 안만 굴려 보이게 한다 (문서 · 바깥 상자는 움직이지 않는다)
  useIsoLayoutEffect(() => {
    const ul = scroller.current;
    const li = ul && keyNav && active >= 0 ? (ul.children[active] as HTMLElement | undefined) : undefined;
    if (!ul || !li) return;
    const u = ul.getBoundingClientRect();
    const q = li.getBoundingClientRect();
    const k = (ul as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
    if (q.top < u.top) ul.scrollTop -= (u.top - q.top) / k;
    else if (q.bottom > u.bottom) ul.scrollTop += (q.bottom - u.bottom) / k;
  }, [active, keyNav, open, !!anchor, fitH]);

  return (
    <div ref={root} style={{ display: 'inline-flex', position: 'relative', ...(typeof width === 'string' && width.endsWith('%') ? { width, minWidth: 0 } : null) }}>
      <FieldFrame
        name="select"
        id={fid}
        width={width}
        minWidth={minWidth}
        label={label}
        showLabel={showLabel}
        showRequired={showRequired}
        importance={importance}
        helperText={helperText}
        showHelperText={showHelperText}
        invalid={bad}
        look={look}
        ringRadius={tok(`select-${size}-focus-ring-radius`)}
        showRing={showFocus || it.focusVisible}
        className={className}
        style={style}
        pointer={it.pointer}
      >
        <button
          ref={ref} {...rest}
          id={fid}
          data-part="selectBox"
          type="button"
          disabled={off}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${fid}-list`}
          aria-readonly={ro || undefined}
          aria-invalid={c.error || undefined}
          aria-required={importance === 'required' || undefined}
          aria-describedby={showHelperText ? `${fid}-help` : undefined}
          aria-activedescendant={open && active >= 0 ? `${fid}-opt-${active}` : undefined}
          onClick={(e) => {
            onClick?.(e);
            if (locked) return;
            // 옵션이 없으면 빈 목록을 열지 않는다 (열려 있으면 닫기만)
            if (!list.length && !openInner) return;
            setKeyNav(false);
            setOpen(!openInner);
            setActive(list.findIndex((o) => o.value === v));
          }}
          onKeyDown={onKey}
          {...it.focus}
          style={{
            flex: '1 1 0',
            minWidth: 0,
            height: tok(`select-${size}-size-height`),
            display: 'flex',
            alignItems: 'center',
            gap: tok('select-space-gap'),
            margin: 0,
            padding: `0 ${tok(`select-${size}-space-padding-end`)} 0 ${tok(`select-${size}-space-padding-start`)}`,
            border: 0,
            borderRadius: tok('select-radius'),
            background: c.background,
            boxShadow: `inset 0 0 0 ${tok('select-border-width')} ${c.border}`,
            outline: c.ring,
            transition: motion('state', 'background-color'),
            ...TEXT[size],
            color: v || look === 'disabled' ? c.text : c.placeholder,
            textAlign: 'left',
            cursor: off ? 'not-allowed' : ro ? 'default' : 'pointer',
          }}
        >
          <span data-part="value" style={{ flex: '1 1 0', minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v ? shown : placeholder}</span>
          <span data-part="icon" style={{ display: 'flex', flexShrink: 0 }}>
            <Icon name={open ? 'line/chevron-up' : 'line/chevron-down'} size={tok(`select-${size}-icon-size`)} color={chevron} />
          </span>
        </button>
      </FieldFrame>
      {p.mounted && (!portal || anchor) ? (
        // 목록은 필드(칸 · 도움말) 아래 4px에 뜬다 (Figma listAnchor). 아래 자리가 모자라면 칸 위 4px로 뒤집는다 (select-list-space-offset)
        <Layer portal={portal}>
        <div
          ref={listBox}
          data-part="list"
          data-ds-layer={portal ? '' : undefined}
          style={{
            ...(portal && anchor
              ? { position: 'fixed', top: anchor.y, left: anchor.x, width: anchor.width, zIndex: LAYER_Z + 1, ...(anchor.hidden ? { visibility: 'hidden' } : null) }
              : anchor?.side === 'top'
                ? { position: 'absolute', bottom: anchor.lift, left: 0, right: 0, zIndex: 10 }
                : { position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 10 }),
            display: 'flex',
            ...(anchor?.side === 'top' ? { marginBottom: tok('select-list-space-offset') } : { marginTop: tok('select-list-space-offset') }),
            padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}`,
            borderRadius: tok('select-list-radius'),
            background: tok('select-list-color-bg-default'),
            boxShadow: tok('select-list-shadow'),
            overflow: 'hidden',
            boxSizing: 'border-box',
            ...fadeSmall(p),
          }}
        >
          <ul
            ref={scroller}
            id={`${fid}-list`}
            role="listbox"
            aria-labelledby={fid}
            onScroll={syncBar}
            style={{
              flex: '1 1 0',
              minWidth: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: tok('select-list-space-gap'),
              margin: 0,
              padding: 0,
              listStyle: 'none',
              // 자리에 맞춰 줄여도 7개 상한은 넘지 않는다
              maxHeight: fitH !== null ? (showScrollbar ? `min(${fitH}px, ${maxHeight})` : fitH) : showScrollbar ? maxHeight : undefined,
              // 7개 이하는 넘칠 수 없으므로 스크롤 상자로 만들지 않는다 (스크롤 상자는 칸 밖으로 나온 키보드 옵션 FocusRing의 좌우를 자른다)
              overflowY: fitH !== null || (showScrollbar && list.length > ROWS) ? 'auto' : 'visible',
              scrollbarWidth: 'none',
            }}
          >
            {list.map((o, i) => {
              const sel = o.value === v;
              const st = o.disabled ? 'disabled' : pressIdx === i ? 'pressed' : hoverIdx === i || (keyNav && active === i) ? 'hover' : 'default';
              return (
                <li
                  key={`${o.value}-${i}`}
                  id={`${fid}-opt-${i}`}
                  role="option"
                  data-part="option"
                  aria-selected={sel}
                  aria-disabled={o.disabled || undefined}
                  onPointerEnter={() => setHoverIdx(i)}
                  onPointerLeave={() => {
                    setHoverIdx(-1);
                    setPressIdx(-1);
                  }}
                  onPointerDown={() => setPressIdx(i)}
                  onPointerUp={() => setPressIdx(-1)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(o)}
                  style={{
                    position: 'relative',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    height: tok(`select-${size}-option-size-height`),
                    padding: `0 ${OPTION_PAD[size]}`,
                    borderRadius: tok('select-option-radius'),
                    background: tokState(sel ? 'select-selected-option-color-bg' : 'select-option-color-bg', st),
                    color: tokState(sel ? 'select-selected-option-color-fg' : 'select-option-color-fg', st),
                    ...TEXT[size],
                    whiteSpace: 'nowrap',
                    cursor: o.disabled ? 'not-allowed' : 'pointer',
                  }}
                >
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.label ?? o.value}</span>
                  {/* 키보드로 옮긴 옵션 표시 (Figma 옵션에서는 FocusRing이 빠졌지만 aria-activedescendant 위치를 보이려고 남긴다) */}
                  {keyNav && active === i ? <FocusRing radius={tok('select-option-focus-ring-radius')} /> : null}
                </li>
              );
            })}
          </ul>
          {bar ? (
            // DS 스크롤바: 목록 오른쪽 안쪽 여백 자리에 겹쳐 놓는다 (Figma: 길 두께 = 막대 두께)
            <Scrollbar
              data-part="scrollbar"
              direction="vertical"
              size="medium"
              length="auto"
              thumbRatio={bar.ratio}
              position={bar.pos}
              style={{ position: 'absolute', top: tok('select-list-space-padding-y'), bottom: tok('select-list-space-padding-y'), right: tok('select-list-space-padding-x'), width: tok('scrollbar-medium-size'), pointerEvents: 'none' }}
            />
          ) : null}
        </div>
        </Layer>
      ) : null}
    </div>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
Select.meta = {
  texts: { label: 'Label', helperText: 'HelperText', placeholder: 'Placeholder', value: '' },
  samples: {
    selected: { defaultValue: 'Selected' },
    readOnly: { defaultValue: 'Selected' },
    disabled: { defaultValue: 'Selected' },
    // Figma open 변형: 칸에는 고른 값 'Selected', 목록(OptionList)은 옵션 7개(모두 'Label', 둘째가 고른 옵션, 모두 default 모양) · 예시 스크롤 막대
    open: { defaultValue: 'Selected', valueText: 'Selected', options: ['a', 'Selected', 'c', 'd', 'e', 'f', 'g'].map((value) => ({ value, label: 'Label' })) },
  },
};
