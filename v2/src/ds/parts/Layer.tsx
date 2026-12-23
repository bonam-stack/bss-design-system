// 팝업 공통 층: 화면 위 레이어로 띄우기(portal) · 포커스 가두기 · 닫을 때 포커스 돌려주기 · 뒤 화면 스크롤 막기.
// Modal · Dialog · ViewerModal · SidePanel이 쓴다. portal을 켜지 않으면 지금처럼 제자리에 그린다(포털 미리보기 · 예시).
// 열림 · 닫힘 움직임은 parts/Presence가 한다. 포커스는 닫는 즉시 돌려주고, 상자는 사라지는 시간만큼 더 남았다가 없어진다.
import { useEffect, useRef, useState } from 'react';
import type { ForwardedRef, MouseEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { tok, useIsoLayoutEffect, useMergedRef } from '../shared';
import { fadeDim, fadeLarge, isOpen, useOuterLeaving, usePresence } from './Presence';
import type { Presence } from './Presence';

/** 팝업 컴포넌트가 함께 받는 속성 */
export interface LayerProps {
  /** false면 그리지 않는다 (기본 true: 쓰는 쪽이 열림 상태를 들고 있다가 넘긴다). false로 바꾸면 사라지는 움직임이 끝난 뒤 화면에서 빠진다 */
  open?: boolean;
  /** 화면 위 레이어로 띄운다. true면 document.body에, 요소를 넘기면 그 안에 그린다 (기본 false = 제자리) */
  portal?: boolean | Element;
  /** 포커스를 팝업 안에 가둔다 (기본: portal일 때 켬, aria-modal 팝업만) */
  trapFocus?: boolean;
  /** 열릴 때 처음 포커스할 요소 (기본: 팝업 안 첫 번째 포커스 가능 요소, 없으면 팝업 자체) */
  initialFocus?: RefObject<HTMLElement>;
  /** 닫힐 때 열기 전 포커스로 돌려준다 (기본: portal일 때 켬) */
  restoreFocus?: boolean;
  /** 뒤 배경(Dim)을 누르면 onClose (기본 true, portal일 때만) */
  closeOnBackdrop?: boolean;
}

/** 팝업 층 순서 (토큰 없음: 치수 · 색이 아닌 쌓임 순서) */
export const LAYER_Z = 1000;

const FOCUSABLE = 'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),iframe,[contenteditable="true"],[tabindex]:not([tabindex="-1"])';

/** 요소 안에서 Tab으로 갈 수 있는 요소들 (보이는 것만) */
export function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hasAttribute('inert') && el.getClientRects().length > 0);
}

/**
 * 포커스 관리. active인 동안:
 * - 열릴 때 initialFocus → 첫 포커스 가능 요소 → 팝업 자체 순으로 포커스한다 (focusOnOpen)
 * - trap이면 Tab · Shift+Tab이 팝업 안에서 돌고, 바깥으로 나간 포커스를 다시 데려온다
 * - restore면 닫힐 때(active가 꺼지거나 사라질 때) 열기 전 포커스로 돌려준다
 */
export function useFocusManager(ref: RefObject<HTMLElement>, { active, trap, restore, focusOnOpen, initialFocus }: { active: boolean; trap: boolean; restore: boolean; focusOnOpen: boolean; initialFocus?: RefObject<HTMLElement> }) {
  const last = useRef<Element | null>(null);
  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    if (!root) return;
    last.current = document.activeElement;
    if (focusOnOpen && !root.contains(document.activeElement)) {
      const first = initialFocus?.current ?? focusables(root)[0];
      if (first) first.focus();
      else {
        if (!root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
        root.focus();
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (!trap || e.key !== 'Tab') return;
      const cur = document.activeElement;
      // 팝업 위에 뜬 다른 레이어(portal로 띄운 달력 등) 안의 Tab은 그 레이어가 처리한다
      if (cur instanceof Element && !root.contains(cur) && cur.closest('[data-ds-layer]')) return;
      const list = focusables(root);
      if (!list.length) {
        e.preventDefault();
        return;
      }
      const first = list[0];
      const end = list[list.length - 1];
      if (e.shiftKey && (cur === first || !root.contains(cur))) {
        e.preventDefault();
        end.focus();
      } else if (!e.shiftKey && (cur === end || !root.contains(cur))) {
        e.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!trap) return;
      const t = e.target as Node | null;
      // 팝업 위에 뜬 다른 레이어(목록 · 달력 등, portal로 body에 붙은 것)는 막지 않는다
      if (t && !root.contains(t) && !(t instanceof Element && t.closest('[data-ds-layer]'))) (focusables(root)[0] ?? root).focus();
    };
    document.addEventListener('keydown', onKey, true);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocusIn);
      const back = last.current as HTMLElement | null;
      if (restore && back && typeof back.focus === 'function' && back.isConnected) back.focus();
    };
    // 열려 있는 동안 한 번만 (내용이 바뀌어도 포커스를 다시 옮기지 않는다)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, trap, restore]);
}

/** 스크롤을 막은 레이어 수와 막기 전 값: 하나가 사라지는 동안 다른 것이 열려도 마지막 것이 사라질 때 한 번만 되돌린다 */
let locks = 0;
let unlocked = '';

/** 레이어가 열린 동안 뒤 화면(body) 스크롤을 막는다 */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const { style } = document.body;
    if (!locks++) {
      unlocked = style.overflow;
      style.overflow = 'hidden';
    }
    return () => {
      if (!--locks) style.overflow = unlocked;
    };
  }, [active]);
}

/** portal이면 body(또는 넘긴 요소)에, 아니면 제자리에 그린다 */
export function Layer({ portal, children }: { portal?: boolean | Element; children: ReactNode }) {
  if (!portal || typeof document === 'undefined') return <>{children}</>;
  return createPortal(children, portal === true ? document.body : portal);
}

/**
 * 화면 전체를 덮는 고정 층 (portal일 때). dim이면 뒤 배경색을 깔고, 배경을 누르면 onBackdrop.
 * align: center(모달 · 다이얼로그) · end(오른쪽에 붙는 사이드 패널)
 */
export function FixedLayer({ dim, presence, align = 'center', onBackdrop, children }: { dim: boolean; presence: Presence; align?: 'center' | 'end'; onBackdrop?: () => void; children: ReactNode }) {
  const down = useRef<EventTarget | null>(null);
  return (
    <div
      data-ds-layer=""
      data-part="dim"
      onMouseDown={(e: MouseEvent) => {
        down.current = e.target;
      }}
      onClick={(e: MouseEvent) => {
        // 배경에서 누르고 뗐을 때만 (팝업 안에서 끌다가 밖에서 뗀 경우는 닫지 않는다)
        if (onBackdrop && e.target === e.currentTarget && down.current === e.currentTarget) onBackdrop();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: LAYER_Z,
        display: 'flex',
        alignItems: align === 'end' ? 'stretch' : 'center',
        justifyContent: align === 'end' ? 'flex-end' : 'center',
        boxSizing: 'border-box',
        padding: align === 'end' ? 0 : tok('space-24'),
        overflow: 'auto',
        ...fadeDim(presence, dim ? tok('overlay-backdrop-color-bg-default') : 'transparent'),
        // 사이드 패널은 뒤 화면을 계속 조작할 수 있게 층 자체는 마우스를 통과시킨다
        ...(align === 'end' && !dim ? { pointerEvents: 'none' } : null),
      }}
    >
      {children}
    </div>
  );
}

/**
 * 팝업 컴포넌트가 한 번에 쓰는 묶음. 돌려주는 ref · fade를 팝업 상자에 걸고, 안쪽 내용은 Inside로, 전체는 frame으로 감싼다.
 * modal: aria-modal 팝업(Modal · Dialog · ViewerModal)이면 true — 포커스 가두기 · 스크롤 막기 · 배경 누르면 닫기
 */
export function useLayer<E extends HTMLElement>(
  ref: ForwardedRef<E>,
  { open: given, portal, trapFocus, initialFocus, restoreFocus, closeOnBackdrop = true }: LayerProps,
  { modal, onClose, showBackdrop, align = 'center' }: { modal: boolean; onClose?: () => void; showBackdrop?: boolean; align?: 'center' | 'end' },
) {
  const node = useRef<E>(null);
  const merged = useMergedRef<E>(node, ref);
  const floating = !!portal;
  // 이 창을 띄운 바깥 창이 사라지면 함께 닫는다
  const outer = useOuterLeaving();
  const open = isOpen(given) && !(floating && outer);
  // 화면 위로 띄웠거나 open으로 여닫는 것만 처음에도 움직인다 (제자리에 펼쳐 둔 문서 미리보기는 그대로)
  const presence = usePresence(node, open, floating || given !== undefined);
  const trap = modal && (trapFocus ?? floating);
  useFocusManager(node, { active: open, trap, restore: restoreFocus ?? floating, focusOnOpen: trap || floating || !!initialFocus, initialFocus });
  // 스크롤은 다 사라진 뒤에 푼다: 먼저 풀면 스크롤바가 생기며 상자가 옆으로 밀린다
  useScrollLock(presence.mounted && floating && modal);
  /** portal이면 화면 고정 층(뒤 배경 기본 켬)에, 아니면 inline(제자리 그리기)대로 */
  const frame = (children: ReactNode, inline: (c: ReactNode, p: Presence) => ReactNode) =>
    floating ? (
      <Layer portal={portal}>
        <FixedLayer dim={showBackdrop ?? modal} presence={presence} align={align} onBackdrop={modal && closeOnBackdrop ? onClose : undefined}>
          {children}
        </FixedLayer>
      </Layer>
    ) : (
      inline(children, presence)
    );
  return { mounted: presence.mounted, presence, fade: fadeLarge(presence), ref: merged, floating, frame };
}

/** 트리거에 붙어 뜨는 목록 · 달력의 자리 (화면 좌표) */
export interface AnchorPlace {
  /** 트리거의 위 · 아래 · 왼쪽 끝과 폭 */
  top: number;
  bottom: number;
  left: number;
  width: number;
  /** 팝업을 둔 쪽: 아래 자리가 모자라고 위에 들어가거나 위가 더 넓으면 'top' (트리거와의 간격은 그쪽에 둔다) */
  side: 'bottom' | 'top';
  /** 팝업의 위 · 왼쪽 끝(position: fixed). 위아래 · 오른쪽 모두 모자라면 화면 안으로 밀어 넣은 값 */
  y: number;
  x: number;
}

/**
 * 트리거 아래에 뜨는 목록 · 달력을 화면 위 레이어로 띄울 때의 자리 (트리거의 화면 좌표, 스크롤 · 창 크기 변화를 따라간다).
 * active가 아니면 null. 모달처럼 넘침을 자르는 상자 안에서도 목록이 잘리지 않게 한다.
 * popup(팝업 상자)을 넘기면 그 높이(바깥 여백 포함)를 재서, 아래 자리가 모자라면 위로 뒤집고 위아래 모두 모자라면 화면 안으로 밀어 넣는다.
 * 높이는 뒤집어도 같아야 한다: 트리거와의 간격은 margin · padding을 위 · 아래 중 한쪽에만 둔다
 */
export function useAnchorRect(anchor: RefObject<HTMLElement>, active: boolean, popup?: RefObject<HTMLElement>) {
  const [rect, setRect] = useState<AnchorPlace | null>(null);
  /** 마지막으로 넣은 자리 (같은 값이면 다시 넣지 않는다) */
  const last = useRef<AnchorPlace | null>(null);
  const update = useRef(() => {});
  update.current = () => {
    const r = anchor.current?.getBoundingClientRect();
    if (!r) return;
    const el = popup?.current;
    let side: AnchorPlace['side'] = 'bottom';
    let y = r.bottom;
    let x = r.left;
    if (el) {
      const cs = getComputedStyle(el);
      // offsetHeight · offsetWidth는 나타남 움직임(transform)에 흔들리지 않는다
      const h = el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      const w = el.offsetWidth;
      const vh = document.documentElement.clientHeight;
      const vw = document.documentElement.clientWidth;
      const below = vh - r.bottom;
      const above = r.top;
      if (h > below && (h <= above || above > below)) side = 'top';
      y = Math.max(0, Math.min(side === 'bottom' ? r.bottom : r.top - h, vh - h));
      x = Math.max(0, Math.min(r.left, vw - w));
    }
    const o = last.current;
    if (o && o.top === r.top && o.bottom === r.bottom && o.left === r.left && o.width === r.width && o.side === side && o.y === y && o.x === x) return;
    // 바뀐 때만, 값으로 넣는다 (갱신 함수로 넣으면 밀린 갱신을 건너뛴 다시 그리기에서 옛 값을 받아 끝없이 다시 그릴 수 있다)
    last.current = { top: r.top, bottom: r.bottom, left: r.left, width: r.width, side, y, x };
    setRect(last.current);
  };
  useIsoLayoutEffect(() => {
    if (!active) {
      if (last.current) {
        last.current = null;
        setRect(null);
      }
      return;
    }
    const run = () => update.current();
    run();
    window.addEventListener('scroll', run, true);
    window.addEventListener('resize', run);
    return () => {
      window.removeEventListener('scroll', run, true);
      window.removeEventListener('resize', run);
    };
  }, [active, anchor]);
  // 팝업이 붙으면(처음 자리를 정한 다음 그리기) 높이를 재서 자리를 정하고, 크기가 바뀌면(달력 달 바꿈 등) ResizeObserver로 다시 잰다 — 그리기 전이라 깜빡이지 않는다.
  // 그리기마다 재지 않는다: 팝업 요소가 바뀔 때만 (그리기마다 자리를 넣으면 끝없이 다시 그릴 수 있다)
  const sizes = useRef<{ el: HTMLElement | null; ro: ResizeObserver | null }>({ el: null, ro: null });
  useIsoLayoutEffect(() => {
    const el = active ? popup?.current ?? null : null;
    const s = sizes.current;
    if (el === s.el) return;
    s.ro?.disconnect();
    s.el = el;
    s.ro = el && typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => update.current()) : null;
    if (el) {
      s.ro?.observe(el);
      update.current();
    }
  });
  useEffect(
    () => () => {
      // 떼어질 때 (StrictMode가 다시 붙이면 위 효과가 새로 단다)
      sizes.current.ro?.disconnect();
      sizes.current = { el: null, ro: null };
    },
    [],
  );
  return rect;
}
