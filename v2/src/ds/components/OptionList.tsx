// OptionList: 옵션을 세로로 모아 보여 주는 목록(listbox). 항목을 눌러 고르고, 방향키 · Home · End · Enter · Space · 첫 글자로도 고른다.
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Select / Dropdown › OptionList (21680:1334) · type 2(select · suggestion) × size 3(large · medium · small), showScrollbar
//        항목: select → Item/OptionList/SelectOption (3082:38648) · selection 2 × size 3 × state 4, suggestion → Item/OptionList/Suggestion (21680:967) · size 3 × state 4 (고른 표시 없음)
//        optionItems 프레임에 Item1~20(기본 7개 보임, select는 둘째가 selected), 간격 select/list/space/gap. 항목 모양은 안쪽 OptionItem(따로 문서가 없는 Item/* 세트)
//        스크롤바: 목록 오른쪽 안쪽 여백 자리에 겹쳐 놓은 Scrollbar(vertical · medium, 길 두께 = 막대 두께 4). Figma는 예시라 항상 그리고, 코드는 항목이 넘칠 때만 그린다
// 토큰: DS 컴포넌트 명세 select (목록 select-list-*, 항목 select-option-* · select-selected-option-*, 높이 select-<size>-option-size-height). Select 펼친 목록과 같은 값
import { useId, useRef, useState } from 'react';
import type { HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { FocusRing, motion, textStyle, tok, tokState, useInteraction, useIsoLayoutEffect, useMergedRef, ds } from '../shared';
import { Scrollbar } from './Scrollbar';

export interface OptionListOption {
  value: string;
  /** 보이는 글 (없으면 value) */
  label?: string;
  disabled?: boolean;
}

export interface OptionListProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue'> {
  /** 항목 모양. select = Select 펼친 목록(고른 항목을 브랜드 색으로), suggestion = SearchField 검색 결과 목록(고른 표시 없음) */
  type?: 'select' | 'suggestion';
  /** 붙는 필드 크기를 따른다 (항목 높이 · 글자) */
  size?: 'large' | 'medium' | 'small';
  /** 항목이 목록 높이(rows)를 넘칠 때 스크롤바를 그린다. 끄면 막대 없이 목록 안에서만 스크롤한다 */
  showScrollbar?: boolean;
  /** 옵션 (글자만 주면 값 = 글자). 주지 않으면 Figma 예시(항목 7개 'Label' · 예시 스크롤 막대)로 그린다 */
  options?: (string | OptionListOption)[];
  /** 고른 값 (select에서 브랜드 색으로 표시). 주면 제어 컴포넌트 */
  value?: string;
  defaultValue?: string;
  /** 항목을 누르거나 Enter · Space로 골랐을 때 */
  onChange?: (value: string) => void;
  /** 키보드로 가리킨 항목 순서 (aria-activedescendant). 주면 제어: 입력 칸에 포커스를 두고 목록을 움직이는 콤보박스에서 쓴다 */
  activeIndex?: number;
  onActiveIndexChange?: (index: number) => void;
  /** 한 번에 보이는 항목 수 (기본 Figma 7). 넘치면 목록 안에서 스크롤. 0이면 모두 펼친다 */
  rows?: number;
  /** 목록 폭 (기본 Figma 200). 붙는 필드에 맞추려면 '100%' */
  width?: number | string;
  /** 항목 글을 직접 그린다 (예: 검색어 강조). 없으면 label */
  renderLabel?: (option: OptionListOption, index: number) => ReactNode;
}

/** 목록에 한 번에 보이는 항목 수 (Figma optionItems = 항목 7개) */
const ROWS = 7;
/** Figma 예시 스크롤 막대 길이 · 스크롤바 위아래 여백(scrollbar-medium-space-padding-y). 막대 비율(%) 계산에만 쓴다 */
const FIGMA_THUMB = 60;
const SCROLLBAR_PAD = 2;
/** Figma 기본 폭 200 */
const DEFAULT_WIDTH = `calc(${tok('size-40')} * 5)`;
const TEXT = { large: textStyle('font-label-16-400'), medium: textStyle('font-label-15-400'), small: textStyle('font-label-14-400') };
/** 항목 좌우 여백: small만 따로 (Figma select/small/option/space/paddingX) */
const OPTION_PAD = { large: tok('select-option-space-padding-x'), medium: tok('select-option-space-padding-x'), small: tok('select-small-option-space-padding-x') };
/** Figma 예시: 항목 7개, 글은 모두 'Label' */
const SAMPLE: OptionListOption[] = ['1', '2', '3', '4', '5', '6', '7'].map((value) => ({ value, label: 'Label' }));
const norm = (o: string | OptionListOption): OptionListOption => (typeof o === 'string' ? { value: o } : o);
const textOf = (o: OptionListOption) => o.label ?? o.value;

type ItemState = 'default' | 'hover' | 'pressed' | 'disabled';
interface ItemProps extends HTMLAttributes<HTMLDivElement> {
  type: 'select' | 'suggestion';
  size: 'large' | 'medium' | 'small';
  /** 고른 항목 (select만 모양이 바뀐다) */
  selected: boolean;
  state: ItemState;
  /** 키보드로 가리킨 항목 표시 (Figma 항목 showFocus) */
  showFocus: boolean;
}

/** 목록 항목 하나 (Figma Item/OptionList/SelectOption · Item/OptionList/Suggestion, 따로 문서가 없는 안쪽 부품). 역할(option) · 선택 상태는 OptionList가 붙인다 */
function OptionItem({ type, size, selected, state, showFocus, children, style, ...rest }: ItemProps) {
  const sel = type === 'select' && selected;
  return (
    <div
      data-part="option"
      {...rest}
      style={{
        position: 'relative',
        flexShrink: 0,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        height: tok(`select-${size}-option-size-height`),
        padding: `0 ${OPTION_PAD[size]}`,
        borderRadius: tok('select-option-radius'),
        background: tokState(sel ? 'select-selected-option-color-bg' : 'select-option-color-bg', state),
        color: tokState(sel ? 'select-selected-option-color-fg' : 'select-option-color-fg', state),
        ...TEXT[size],
        whiteSpace: 'nowrap',
        cursor: state === 'disabled' ? 'not-allowed' : 'pointer',
        transition: motion('state', 'background-color', 'color'),
        ...style,
      }}
    >
      <span data-part="label" style={{ flex: '1 1 0', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', textAlign: 'left' }}>
        {children}
      </span>
      {showFocus ? <FocusRing radius={tok('select-option-focus-ring-radius')} /> : null}
    </div>
  );
}

export const OptionList = ds<HTMLDivElement, OptionListProps>(function OptionList({ type = 'select', size = 'large', showScrollbar = true, options, value, defaultValue = '', onChange, activeIndex, onActiveIndexChange, rows = ROWS, width, renderLabel, id, tabIndex = 0, onKeyDown, onMouseDown, style, ...rest }: OptionListProps, ref) {
  const auto = useId();
  const lid = id ?? auto;
  const sample = !options;
  const list = (options ?? SAMPLE).map(norm);
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  // 가리킨 항목: 제어(activeIndex)가 아니면 안에서 기억한다
  const [active, setOwn] = useState(-1);
  const cur = activeIndex ?? active;
  const [hoverIdx, setHoverIdx] = useState(-1);
  const [pressIdx, setPressIdx] = useState(-1);
  const [keyNav, setKeyNav] = useState(false);
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const box = useRef<HTMLDivElement>(null);
  const rootRef = useMergedRef(ref, box);
  const scroller = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });
  /** 마우스로 눌러 목록에 포커스를 줄 때: 앞서 입력 칸에 있던 포커스 때문에 :focus-visible로 잡혀도 키보드 표시(FocusRing)를 켜지 않는다 */
  const byMouse = useRef(false);
  // 스크롤바: 보이는 비율(%) · 스크롤 위치(%). 그리지 않으면 null
  const [bar, setBar] = useState<{ ratio: number; pos: number } | null>(null);

  const limit = rows > 0 && Number.isFinite(rows) ? rows : 0;
  const selIdx = type === 'select' ? list.findIndex((o) => o.value === v) : -1;
  const pickable = (i: number) => i >= 0 && i < list.length && !list[i].disabled;
  /** 키보드로 가리킨 항목을 보인다: 제어(activeIndex)면 늘, 아니면 목록에 키보드 포커스가 있을 때 */
  const showActive = activeIndex !== undefined || (keyNav && it.focused);
  const optId = (i: number) => `${lid}-opt-${i}`;
  const setActive = (i: number) => {
    if (activeIndex === undefined) setOwn(i);
    onActiveIndexChange?.(i);
  };
  const move = (from: number, dir: 1 | -1) => {
    for (let i = 1; i <= list.length; i++) {
      const n = (from + dir * i + list.length * 2) % list.length;
      if (pickable(n)) return n;
    }
    return -1;
  };
  const pick = (i: number) => {
    if (!pickable(i)) return;
    if (value === undefined) setInner(list[i].value);
    onChange?.(list[i].value);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || !list.length) return;
    let next = -2;
    if (e.key === 'ArrowDown') next = move(cur < 0 ? -1 : cur, 1);
    else if (e.key === 'ArrowUp') next = move(cur < 0 ? 0 : cur, -1);
    else if (e.key === 'Home') next = move(-1, 1);
    else if (e.key === 'End') next = move(0, -1);
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setKeyNav(true);
      pick(cur);
      return;
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // 첫 글자로 찾기: 잠깐 사이에 이어 친 글자는 이어서 찾는다
      const now = Date.now();
      const t = typed.current;
      t.text = (now - t.at < 500 ? t.text : '') + e.key.toLowerCase();
      t.at = now;
      const start = t.text.length > 1 ? Math.max(cur, 0) : cur + 1;
      for (let k = 0; k < list.length; k++) {
        const n = (start + k + list.length) % list.length;
        if (pickable(n) && textOf(list[n]).toLowerCase().startsWith(t.text)) {
          next = n;
          break;
        }
      }
      if (next === -2) return;
    } else return;
    e.preventDefault();
    setKeyNav(true);
    if (next >= 0) setActive(next);
  };

  // 넘치면 스크롤바 막대를 보이는 비율 · 위치로. 예시(옵션을 주지 않음)는 넘치지 않아도 Figma 예시 막대(길이 60, 크기와 상관없이 같음)
  const syncBar = () => {
    const el = scroller.current;
    if (!el || !showScrollbar) return setBar(null);
    const over = el.scrollHeight - el.clientHeight;
    if (over <= 1) return setBar(sample && limit > 0 && list.length >= limit ? { ratio: (FIGMA_THUMB / Math.max(1, el.clientHeight - 2 * SCROLLBAR_PAD)) * 100, pos: 0 } : null);
    setBar({ ratio: (el.clientHeight / el.scrollHeight) * 100, pos: (el.scrollTop / over) * 100 });
  };
  useIsoLayoutEffect(syncBar, [showScrollbar, list.length, size, limit, sample]);
  // 키보드로 옮긴 항목이 목록 스크롤 밖이면 목록 안만 굴려 보이게 한다 (문서 · 바깥 상자는 움직이지 않는다)
  useIsoLayoutEffect(() => {
    const sc = scroller.current;
    const el = sc && showActive && cur >= 0 ? (sc.children[cur] as HTMLElement | undefined) : undefined;
    if (!sc || !el) return;
    const u = sc.getBoundingClientRect();
    const q = el.getBoundingClientRect();
    const k = (sc as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
    // 스크롤 상자의 위아래 안쪽 여백(목록 여백 자리)만큼 더 굴려 FocusRing이 잘리지 않게 한다
    const pad = (parseFloat(getComputedStyle(sc).paddingTop) || 0) * k;
    if (q.top < u.top + pad) sc.scrollTop -= (u.top + pad - q.top) / k;
    else if (q.bottom > u.bottom - pad) sc.scrollTop += (q.bottom - u.bottom + pad) / k;
  }, [cur, showActive]);

  const rowH = tok(`select-${size}-option-size-height`);
  const maxHeight = limit ? `calc(${rowH} * ${limit} + ${tok('select-list-space-gap')} * ${limit - 1})` : undefined;
  const ringOn = showActive && pickable(cur);
  const scrolls = limit > 0 && list.length > limit;

  return (
    <div
      ref={rootRef}
      data-part="list"
      {...rest}
      {...it.pointer}
      id={lid}
      role="listbox"
      tabIndex={tabIndex}
      aria-activedescendant={ringOn ? optId(cur) : undefined}
      onKeyDown={onKey}
      // 목록 안을 눌러도 포커스를 옮기지 않는다 (입력 칸에 포커스를 둔 콤보박스). 목록이 포커스를 받는 단독 목록이면 목록으로 옮긴다
      onMouseDown={(e) => {
        onMouseDown?.(e);
        e.preventDefault();
        setKeyNav(false);
        if (tabIndex < 0) return;
        byMouse.current = true;
        box.current?.focus({ preventScroll: true });
        byMouse.current = false;
      }}
      onFocus={(e) => {
        it.focus.onFocus(e);
        if (e.target !== e.currentTarget) return;
        setKeyNav(!byMouse.current && e.currentTarget.matches(':focus-visible'));
        // 처음 들어오면 고른 항목(없으면 첫 항목)을 가리킨다
        if (!pickable(cur)) setActive(pickable(selIdx) ? selIdx : move(-1, 1));
      }}
      onBlur={(e) => {
        it.focus.onBlur(e);
        setKeyNav(false);
      }}
      style={{
        position: 'relative',
        boxSizing: 'border-box',
        display: 'flex',
        width: width ?? DEFAULT_WIDTH,
        padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}`,
        borderRadius: tok('select-list-radius'),
        background: tok('select-list-color-bg-default'),
        boxShadow: tok('select-list-shadow'),
        // 가리킨 항목의 FocusRing이 포커스 표시를 맡는다. 마우스로 누른 뒤(keyNav 아님)에도 목록 전체에 브라우저 기본 링을 두르지 않는다
        ...(ringOn || !keyNav ? { outline: 'none' } : null),
        ...style,
      }}
    >
      <div
        ref={scroller}
        role="presentation"
        // 넘쳐서 스크롤 상자가 되어도 Tab이 서지 않게 (키보드는 목록이 맡는다)
        tabIndex={-1}
        data-part="optionItems"
        onScroll={syncBar}
        style={{
          flex: '1 1 0',
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          gap: tok('select-list-space-gap'),
          maxHeight,
          // 넘칠 수 없으면 스크롤 상자로 만들지 않는다. 넘치면 스크롤 상자를 목록 안쪽 여백 자리까지 넓혀(음수 여백 + 같은 안쪽 여백, 항목 자리는 그대로)
          // 칸 밖으로 나온 키보드 항목 FocusRing이 스크롤 상자에 잘리지 않게 한다
          ...(scrolls ? { margin: `calc(-1 * ${tok('select-list-space-padding-y')}) calc(-1 * ${tok('select-list-space-padding-x')})`, padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}` } : null),
          overflowY: scrolls ? 'auto' : 'visible',
          scrollbarWidth: 'none',
        }}
      >
        {list.map((o, i) => (
          <OptionItem
            key={`${o.value}-${i}`}
            id={optId(i)}
            role="option"
            aria-selected={type === 'select' ? i === selIdx : ringOn && i === cur}
            aria-disabled={o.disabled || undefined}
            type={type}
            size={size}
            selected={i === selIdx}
            state={o.disabled ? 'disabled' : pressIdx === i ? 'pressed' : hoverIdx === i || (showActive && cur === i) ? 'hover' : 'default'}
            showFocus={showActive && cur === i}
            onPointerEnter={() => setHoverIdx(i)}
            onPointerLeave={() => {
              setHoverIdx(-1);
              setPressIdx(-1);
            }}
            onPointerDown={() => setPressIdx(i)}
            onPointerUp={() => setPressIdx(-1)}
            onClick={() => {
              if (!pickable(i)) return;
              setKeyNav(false);
              setActive(i);
              pick(i);
            }}
          >
            {renderLabel ? renderLabel(o, i) : textOf(o)}
          </OptionItem>
        ))}
      </div>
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
  );
});

/** 포털 미리보기 · 예시: Figma 변형처럼 type=select는 둘째 항목을 고른 모양 (options를 주지 않으면 Figma 예시 항목 7개) */
OptionList.meta = {
  texts: {},
  samples: { select: { defaultValue: '2' } },
};
