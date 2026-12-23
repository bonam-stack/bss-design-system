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

const FOCUSABLE = 'a[href],area[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),iframe,[contenteditable="true"],details > summary:first-of-type,[tabindex]:not([tabindex="-1"])';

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
    /** 마지막 Tab이 Shift+Tab이었는지 (밖으로 나간 포커스를 되돌릴 방향) */
    let backward = false;
    const onKey = (e: KeyboardEvent) => {
      if (!trap || e.key !== 'Tab') return;
      backward = e.shiftKey;
      const cur = document.activeElement;
      // 팝업 위에 뜬 다른 레이어(portal로 띄운 달력 등) 안의 Tab은 그 레이어가 처리한다
      if (cur instanceof Element && !root.contains(cur) && cur.closest('[data-ds-layer]')) return;
      // 열린 레이어 중 포커스할 것이 있는 것(portal 달력)을 가리키는 단추의 Tab도 그 컴포넌트가 처리한다 (단추 → 달력 안)
      if (cur instanceof HTMLElement && cur.getAttribute('aria-expanded') === 'true') {
        const id = cur.getAttribute('aria-controls');
        const layer = id ? document.getElementById(id)?.closest<HTMLElement>('[data-ds-layer]') : null;
        if (layer && !root.contains(layer) && focusables(layer).some((x) => x.tabIndex >= 0)) return;
      }
      const list = focusables(root);
      if (!list.length) {
        e.preventDefault();
        return;
      }
      const first = list[0];
      const end = list[list.length - 1];
      // 열린 직후(포커스 = 팝업 자체)에도 방향대로: Shift+Tab → 끝, Tab → 처음
      if (e.shiftKey && (cur === first || cur === root || !root.contains(cur))) {
        e.preventDefault();
        end.focus();
      } else if (!e.shiftKey && (cur === end || cur === root || !root.contains(cur))) {
        e.preventDefault();
        first.focus();
      }
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!trap) return;
      const t = e.target as Node | null;
      const back = backward;
      backward = false;
      // 팝업 위에 뜬 다른 레이어(목록 · 달력 등, portal로 body에 붙은 것)는 막지 않는다. 밖으로 나간 포커스는 Tab 방향대로 처음 · 끝으로
      if (t && !root.contains(t) && !(t instanceof Element && t.closest('[data-ds-layer]'))) {
        const list = focusables(root);
        (list[back ? list.length - 1 : 0] ?? root).focus();
      }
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
  /** 트리거(필드 전체)의 위 · 아래 · 왼쪽 끝과 폭 */
  top: number;
  bottom: number;
  left: number;
  width: number;
  /** 위로 뒤집을 때 간격을 재는 칸(입력 상자)의 위 끝. box를 넘기지 않으면 top */
  boxTop: number;
  /** 팝업을 둔 쪽: 아래에 들어가면 'bottom', 아니면 위에 들어가거나 위가 더 넓을 때 'top' (트리거와의 간격은 그쪽에 둔다) */
  side: 'bottom' | 'top';
  /** 팝업의 위 · 왼쪽 끝(position: fixed). 화면 밖으로 넘치면 화면 안으로 밀되 트리거에서 떨어지지 않는 값 (트리거가 화면 밖으로 나가면 함께 나간다).
   *  위아래 모두 모자라면 원래 크기 그대로 화면 안으로 민 값 (필드와 겹칠 수 있다) */
  y: number;
  x: number;
  /** 팝업이 화면 높이보다 클 때만 fit 상자에 줄 최대 높이 (그 안에서 스크롤, 마지막 수단). 아니면 null */
  maxHeight: number | null;
  /** 트리거(칸)가 스크롤 상자 안에서 완전히 가려짐: 팝업을 숨긴다 (다시 보이면 함께 보인다). 팝업 안에 포커스가 있었으면 쓰는 쪽이 트리거로 옮긴다 */
  hidden: boolean;
}

export interface AnchorOptions {
  /** 위로 뒤집을 때 간격을 잴 칸 (라벨 · 도움말을 뺀 입력 상자 — select-list-space-offset · date-picker-space-offset 명세). 없으면 anchor 전체 */
  box?: () => HTMLElement | null;
  /** 팝업 안에서 높이를 줄일 스크롤 상자. 팝업이 화면 높이보다 클 때만 maxHeight를 돌려준다 (마지막 수단 — 위아래 모두 모자란 정도면 원래 크기로 화면 안으로 밀어 넣는다) */
  fit?: () => HTMLElement | null;
}

/** 트리거를 스크롤로 가릴 수 있는 조상들(넘침을 자르는 상자). 화면에 고정된 상자까지만 (그 위쪽 스크롤은 고정된 상자 안을 가리지 않는다) */
function clipAncestors(el: HTMLElement) {
  const out: HTMLElement[] = [];
  for (let p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (/(auto|scroll|hidden|clip)/.test(`${cs.overflowX} ${cs.overflowY}`)) out.push(p);
    if (cs.position === 'fixed') break;
  }
  return out;
}

/**
 * 트리거 아래에 뜨는 목록 · 달력의 자리 (트리거의 화면 좌표, 스크롤 · 창 크기 변화를 따라간다). active가 아니면 null.
 * popup(팝업 상자)을 넘기면 그 높이(바깥 여백 포함)를 재서, 아래 자리가 모자라면 위로 뒤집고(간격은 opts.box 칸 위에서),
 * 위아래 모두 모자라면 넓은 쪽을 기준으로 원래 크기 그대로 화면 안으로 밀어 넣는다(필드와 겹칠 수 있다). 화면보다 큰 팝업만 opts.fit 상자의 높이를 줄이게 한다.
 * 팝업은 트리거에서 떨어지지 않는다: 스크롤로 트리거가 화면 밖으로 나가면 함께 나가고, 넘침을 자르는 상자에 가려지면 hidden.
 * 높이는 뒤집어도 같아야 한다: 트리거와의 간격은 margin · padding을 위 · 아래 중 한쪽에만 둔다
 */
export function useAnchorRect(anchor: RefObject<HTMLElement>, active: boolean, popup?: RefObject<HTMLElement>, opts?: AnchorOptions) {
  const [rect, setRect] = useState<AnchorPlace | null>(null);
  /** 마지막으로 넣은 자리 (같은 값이면 다시 넣지 않는다) */
  const last = useRef<AnchorPlace | null>(null);
  /** 트리거를 가릴 수 있는 조상 (열릴 때 한 번 찾는다) */
  const clips = useRef<HTMLElement[]>([]);
  const update = useRef(() => {});
  update.current = () => {
    const a = anchor.current;
    if (!a) return;
    const r = a.getBoundingClientRect();
    const bx = opts?.box?.() ?? null;
    const b = bx ? bx.getBoundingClientRect() : r;
    const vh = document.documentElement.clientHeight;
    const vw = document.documentElement.clientWidth;
    // 칸이 넘침을 자르는 조상(스크롤 상자)에 완전히 가려졌는지. 화면(문서 스크롤)은 보지 않는다 — 팝업이 칸에 붙어 함께 화면 밖으로 나간다
    let ct = -Infinity;
    let cb = Infinity;
    let cl = -Infinity;
    let cr = Infinity;
    for (const c of clips.current) {
      const q = c.getBoundingClientRect();
      ct = Math.max(ct, q.top);
      cb = Math.min(cb, q.bottom);
      cl = Math.max(cl, q.left);
      cr = Math.min(cr, q.right);
    }
    const hidden = b.bottom <= ct || b.top >= cb || b.right <= cl || b.left >= cr;
    let side: AnchorPlace['side'] = 'bottom';
    let y = r.bottom;
    let x = r.left;
    let maxHeight: number | null = null;
    const el = popup?.current;
    if (el) {
      const cs = getComputedStyle(el);
      const gap = (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      const f = opts?.fit?.() ?? null;
      // 팝업 본래 높이 (offsetHeight는 나타남 움직임의 transform에 흔들리지 않는다). 줄여 둔 fit 상자는 가려진 만큼을 더한다 — 줄인 높이로 재면 다음 재기에서 '들어간다'로 바뀌어 흔들린다
      const h = el.offsetHeight + gap + (f ? Math.max(0, f.scrollHeight - f.clientHeight) : 0);
      const w = el.offsetWidth;
      const below = vh - r.bottom;
      const above = b.top;
      let room = h;
      if (h <= below) side = 'bottom';
      else if (h <= above) side = 'top';
      else {
        // 위아래 모두 모자라다: 넓은 쪽을 기준으로 원래 크기 그대로 화면 안으로 밀어 넣는다 (필드와 겹칠 수 있다 — 달력이 잘리거나 안에서 스크롤되지 않게).
        // 화면 높이보다 큰 팝업만 fit 상자를 줄여 안에서 스크롤한다 (마지막 수단)
        side = above > below ? 'top' : 'bottom';
        if (f && h > vh) {
          room = vh;
          maxHeight = Math.max(0, vh - (el.offsetHeight + gap - f.offsetHeight));
        }
      }
      const hh = Math.min(h, room);
      // 붙일 자리 → 화면 안으로 → 트리거와 떨어지지 않게(트리거 위 끝 - 높이 ~ 트리거 아래 끝)
      y = Math.min(Math.max(Math.max(0, Math.min(side === 'bottom' ? r.bottom : b.top - hh, vh - hh)), b.top - hh), r.bottom);
      x = Math.min(Math.max(Math.max(0, Math.min(r.left, vw - w)), r.left - w), r.right);
    }
    const o = last.current;
    if (o && o.top === r.top && o.bottom === r.bottom && o.left === r.left && o.width === r.width && o.boxTop === b.top && o.side === side && o.y === y && o.x === x && o.maxHeight === maxHeight && o.hidden === hidden) return;
    // 바뀐 때만, 값으로 넣는다 (갱신 함수로 넣으면 밀린 갱신을 건너뛴 다시 그리기에서 옛 값을 받아 끝없이 다시 그릴 수 있다)
    last.current = { top: r.top, bottom: r.bottom, left: r.left, width: r.width, boxTop: b.top, side, y, x, maxHeight, hidden };
    setRect(last.current);
  };
  useIsoLayoutEffect(() => {
    if (!active) {
      clips.current = [];
      if (last.current) {
        last.current = null;
        setRect(null);
      }
      return;
    }
    clips.current = anchor.current ? clipAncestors(anchor.current) : [];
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
