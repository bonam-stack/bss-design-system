// BSS 디자인 시스템 React 컴포넌트가 함께 쓰는 것: 토큰 값, 글자 스타일, 아이콘, 상호작용 상태, 포커스 링.
// 스타일은 CSS 파일 없이 style 객체로 쓴다. 색 · 치수 · 글자는 모두 DS 토큰(CSS 변수)으로만 쓴다. 값(헥스 · px)을 코드에 적지 않는다.
// 토큰 값은 DS 전달본의 tokens.css가 정한다 (v2/tokens/ds). 움직임(시간 · 곡선)만 포털이 관리하는 인터랙션 토큰을 쓴다 (v2/tokens/interaction).
import { forwardRef, useCallback, useEffect, useLayoutEffect, useState } from 'react';
import variables from '../../tokens/variables.json';
import type { CSSProperties, FocusEvent, ForwardRefExoticComponent, ForwardRefRenderFunction, MutableRefObject, PointerEvent, PropsWithoutRef, Ref, RefAttributes } from 'react';

// ---------- 컴포넌트 틀 ----------

/** 포털 문서가 읽는 기본 글 · 아이콘 (Name.meta) */
export interface DsMeta {
  texts?: Record<string, string>;
  icons?: Record<string, string>;
  /** 문서 예시 값 (입력 칸 등) */
  samples?: Record<string, unknown>;
  /** 문서 미리보기에서 칸을 꽉 채워 그린다 */
  fill?: boolean;
  /** Figma 슬롯 안을 고르는 칸 (속성이 슬롯 하나뿐인 Breadcrumb · Steps). 문서 조절 칸에서 슬롯 이름 아래 하위 속성으로 보인다 */
  slot?: DsSlotMeta;
}
/** 슬롯 안 항목(Figma 안쪽 컴포넌트)과 그 속성을 미리보기에서 고르는 칸 */
export interface DsSlotMeta {
  /** 슬롯 안에 넣는 Figma 컴포넌트 이름 (원본 그대로) */
  item: string;
  controls: DsSlotControl[];
}
export type DsSlotValue = string | number | boolean | string[];
export interface DsSlotControl {
  /** 컴포넌트 속성 이름 */
  prop: string;
  /** 조절 칸에 보일 이름 (없으면 prop) */
  name?: string;
  default: DsSlotValue;
  /** 고르기 선택지 (다른 칸 값에 따라 바뀌면 함수). 없으면 기본값 종류로: 참거짓 → 켜기/끄기, 글 → 입력칸, 글 목록 → 항목 수 + 항목마다 입력칸 */
  options?: (string | number)[] | ((v: Record<string, DsSlotValue>) => (string | number)[]);
  /** 글 목록: 고를 수 있는 항목 수 [최소, 최대] · 항목마다 붙일 이름 (i번째, 전체 n개) */
  count?: [number, number];
  itemName?: (i: number, n: number) => string;
  /** 칸 값 → 컴포넌트에 넘길 값 (없으면 그대로) */
  toProp?: (v: DsSlotValue) => unknown;
}
/** DS 컴포넌트: ref를 주 요소(입력 · 버튼 · 바깥 칸)에 넘기고 meta를 단다 */
export type Ds<P, E> = ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<E>> & { meta?: DsMeta };
/** forwardRef + meta 타입. `export const Button = ds<HTMLButtonElement, ButtonProps>(function Button(props, ref) { … })` */
export function ds<E, P>(render: ForwardRefRenderFunction<E, P>): Ds<P, E> {
  return forwardRef(render as ForwardRefRenderFunction<E, PropsWithoutRef<P>>) as Ds<P, E>;
}
/** 브라우저에서는 useLayoutEffect, 서버 렌더(SSR)에서는 useEffect (서버 경고 없이) */
export const useIsoLayoutEffect = typeof document !== 'undefined' ? useLayoutEffect : useEffect;
/** 바깥에서 받은 ref와 안에서 쓰는 ref를 한 요소에 같이 건다 */
export function useMergedRef<T>(...refs: (Ref<T> | undefined)[]) {
  return useCallback(
    (el: T | null) => {
      for (const r of refs) {
        if (typeof r === 'function') r(el);
        else if (r) (r as MutableRefObject<T | null>).current = el;
      }
    },
    refs, // eslint-disable-line react-hooks/exhaustive-deps
  );
}
/** 사용자 핸들러를 먼저 부르고 안의 핸들러를 부른다 (사용자가 넘긴 onClick · onKeyDown 등이 덮이지 않게) */
export function chain<A extends unknown[]>(...fns: (((...a: A) => void) | undefined)[]) {
  return (...a: A) => {
    for (const f of fns) f?.(...a);
  };
}

/** 디자인 토큰: var(--name). 값은 tokens.css가 정한다 */
export const tok = (name: string) => `var(--${name})`;

/** DS 전달본에 있는 토큰 이름 (상태 토큰이 있는지 보는 데 쓴다) */
const NAMES = new Set(Object.keys((variables as { tokens: Record<string, unknown> }).tokens));
/**
 * 상태 토큰: <이름>-<상태>가 있으면 그것, 없으면 <이름>-default.
 * DS 규칙: -default만 있는 속성은 모든 상태에서 그 값을 쓴다 (예: primary 버튼 글자색은 hover · pressed · disabled에도 default).
 */
export const tokState = (base: string, state: string) => tok(NAMES.has(`--${base}-${state}`) ? `${base}-${state}` : `${base}-default`);

/** 연결해 쓰는 인터랙션 역할 (tokens/interaction/interaction.tokens.json의 status: proposed) */
export type MotionRole = 'state' | 'move' | 'expand' | 'enter-small' | 'exit-small' | 'enter-large' | 'exit-large' | 'dim';
/**
 * 움직임: 역할의 시간 · 곡선 토큰을 짝으로 묶어 transition 값을 만든다. 시간(ms) · 곡선을 컴포넌트에 적지 않는다.
 * 예) transition: motion('state', 'background-color', 'color'). 동작 줄이기 설정에서는 토큰 쪽에서 시간이 0이 된다.
 */
export const motion = (role: MotionRole, ...props: string[]) => props.map((p) => `${p} ${tok(`motion-duration-${role}`)} ${tok(`motion-easing-${role}`)}`).join(', ');

/** 글자 스타일 토큰 (Figma 텍스트 스타일 label/16/500 → font-label-16-500-*) */
export function font(kind: 'label' | 'body' | 'caption', size: 12 | 14 | 15 | 16, weight: 400 | 500 | 600): CSSProperties {
  const p = `font-${kind}-${size}-${weight}`;
  return {
    fontFamily: `${tok(`${p}-family`)}, sans-serif`,
    fontWeight: tok(`${p}-weight`) as unknown as number,
    fontSize: tok(`${p}-size`),
    lineHeight: tok(`${p}-line-height`),
    letterSpacing: tok(`${p}-letter-spacing`),
  };
}

/** 글자 스타일 토큰 이름으로 (DS 컴포넌트 명세 textStyles의 style: 'font-title-14-700' 또는 'title-14-700') */
export function textStyle(style: string): CSSProperties {
  const p = style.startsWith('font-') ? style : `font-${style}`;
  return {
    fontFamily: `${tok(`${p}-family`)}, sans-serif`,
    fontWeight: tok(`${p}-weight`) as unknown as number,
    fontSize: tok(`${p}-size`),
    lineHeight: tok(`${p}-line-height`),
    letterSpacing: tok(`${p}-letter-spacing`),
  };
}

// ---------- 아이콘 (icons/svg, Figma ❖ Icon Resource) ----------

const svgs = import.meta.glob<string>('../../icons/svg/**/*.svg', { eager: true, query: '?raw', import: 'default' });

/** name: 'line/check-box' · 'filled/close-circle' … (icons/svg 아래 경로). line · filled는 color를 따른다 */
export function Icon({ name, size = 16, color, style }: { name: string; size?: number | string; color?: string; style?: CSSProperties }) {
  const raw = svgs[`../../icons/svg/${name}.svg`] || '';
  // 아이콘 파일에 없는 이름이면 빈칸 대신 알린다 (아이콘 이름이 바뀌었는지 icons/svg를 확인)
  if (!raw && typeof console !== 'undefined') console.warn(`[Icon] 없는 아이콘 이름입니다: ${name}`);
  const svg = raw.replace(/width="\d+" height="\d+"/, 'width="100%" height="100%" style="display:block"');
  const s = typeof size === 'number' ? `${size}px` : size;
  return <span aria-hidden="true" style={{ display: 'block', flexShrink: 0, width: s, height: s, color, ...style }} dangerouslySetInnerHTML={{ __html: svg }} />;
}

// ---------- 상호작용 ----------

/** useInteraction에 넘기는 사용자 핸들러 (같은 요소에 걸리는 것만 넘긴다) */
export interface UserHandlers {
  onPointerEnter?: (e: PointerEvent<never>) => void;
  onPointerLeave?: (e: PointerEvent<never>) => void;
  onPointerDown?: (e: PointerEvent<never>) => void;
  onPointerUp?: (e: PointerEvent<never>) => void;
  onFocus?: (e: FocusEvent<never>) => void;
  onBlur?: (e: FocusEvent<never>) => void;
}

/** 포인터 · 키보드 상태. forced(state 속성)를 주면 그 상태로 고정해서 그린다 (Figma 변형처럼).
 *  user: 같은 요소에 사용자가 넘긴 핸들러 — 안의 핸들러가 덮지 않고 함께 부른다 */
export function useInteraction(user: UserHandlers = {}) {
  const [hover, setHover] = useState(false);
  const [pressed, setPressed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [focusVisible, setFocusVisible] = useState(false);
  type PE = PointerEvent<HTMLElement>;
  type FE = FocusEvent<HTMLElement>;
  return {
    hover,
    pressed,
    focused,
    focusVisible,
    /** 바깥 요소에 */
    pointer: {
      onPointerEnter: (e: PE) => {
        user.onPointerEnter?.(e as never);
        setHover(true);
      },
      onPointerLeave: (e: PE) => {
        user.onPointerLeave?.(e as never);
        setHover(false);
        setPressed(false);
      },
      onPointerDown: (e: PE) => {
        user.onPointerDown?.(e as never);
        setPressed(true);
      },
      onPointerUp: (e: PE) => {
        user.onPointerUp?.(e as never);
        setPressed(false);
      },
    },
    /** 포커스를 받는 요소(input · button)에 */
    focus: {
      onFocus: (e: FE) => {
        user.onFocus?.(e as never);
        setFocused(true);
        setFocusVisible(e.currentTarget.matches(':focus-visible'));
      },
      onBlur: (e: FE) => {
        user.onBlur?.(e as never);
        setFocused(false);
        setFocusVisible(false);
      },
    },
  };
}

/** 키보드 포커스 링 (Figma _FocusRing): 부모는 position: relative */
export function FocusRing({ radius, style, className }: { radius: string; style?: CSSProperties; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-part="focusRing"
      className={className}
      style={{
        position: 'absolute',
        // 링은 칸 밖으로 focus-ring-space-offset만큼 떨어진다
        inset: `calc(-1 * ${tok('focus-ring-space-offset')})`,
        borderRadius: radius,
        outline: `${tok('focus-ring-border-width')} solid ${tok('focus-ring-color-border')}`,
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
}

/** 화면에는 안 보이고 보조기기 · 폼에는 있는 실제 입력 요소 */
export const visuallyHidden: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
};

/** 'true' · 'false' 문자열(Figma 변형)과 boolean을 함께 받는다 */
export const bool = (v: boolean | 'true' | 'false' | undefined) => v === true || v === 'true';
