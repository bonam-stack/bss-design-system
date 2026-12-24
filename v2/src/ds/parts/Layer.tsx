// 팝업 공통 층: 화면 위 레이어로 띄우기(portal) · 포커스 가두기 · 닫을 때 포커스 돌려주기 · 뒤 화면 스크롤 막기.
// Modal · Dialog · ViewerModal · SidePanel이 쓴다. portal을 켜지 않으면 지금처럼 제자리에 그린다(포털 미리보기 · 예시).
// 열림 · 닫힘 움직임은 parts/Presence가 한다. 포커스는 닫는 즉시 돌려주고, 상자는 사라지는 시간만큼 더 남았다가 없어진다.
import { useEffect, useRef, useState } from 'react';
import type { ForwardedRef, MouseEvent, ReactNode, RefObject } from 'react';
import { createPortal } from 'react-dom';
import { tok, useIsoLayoutEffect, useMergedRef } from '../shared';
import { fadeDim, isOpen, popLarge, slideLarge, useOuterLeaving, usePresence } from './Presence';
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

/** 요소 안에서 Tab으로 갈 수 있는 요소들 (보이는 것만: 크기가 있고 visibility가 visible — 숨긴 팝업 안 요소는 포커스를 받지 못한다) */
export function focusables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.hasAttribute('inert') && el.getClientRects().length > 0 && getComputedStyle(el).visibility === 'visible');
}

/**
 * 포커스 관리. active인 동안:
 * - 열릴 때 initialFocus → 첫 포커스 가능 요소 → 팝업 자체 순으로 포커스한다 (focusOnOpen)
 * - trap이면 Tab · Shift+Tab이 팝업 안에서 돌고, 바깥으로 나간 포커스를 다시 데려온다
 * - restore면 닫힐 때(active가 꺼지거나 사라질 때) 열기 전 포커스로 돌려준다
 */
export function useFocusManager(ref: RefObject<HTMLElement>, { active, trap, restore, focusOnOpen, initialFocus, preventScroll }: { active: boolean; trap: boolean; restore: boolean; focusOnOpen: boolean; initialFocus?: RefObject<HTMLElement>; preventScroll?: boolean }) {
  const last = useRef<Element | null>(null);
  useEffect(() => {
    if (!active) return;
    const root = ref.current;
    if (!root) return;
    last.current = document.activeElement;
    // 가두는 동안 표시: portal 달력 등이 Tab을 이 창 안에서 감쌀지 정한다 (가두지 않는 aria-modal 창에서는 문서 순서대로)
    if (trap) root.setAttribute('data-ds-trap', '');
    if (focusOnOpen && !root.contains(document.activeElement)) {
      const first = initialFocus?.current ?? focusables(root)[0];
      if (first) first.focus({ preventScroll });
      else {
        if (!root.hasAttribute('tabindex')) root.setAttribute('tabindex', '-1');
        root.focus({ preventScroll });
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
      // 창 밖의 다른 레이어(portal 달력)를 가리키는 펼친 단추의 Tab은 그 컴포넌트가 처리한다 (단추 → 달력 안).
      // 가리키는 것이 창 안(제자리 목록 · 펼친 아코디언 내용)이면 창이 그대로 가둔다 — closest가 이 창을 감싼 자기 층을 찾지 않게
      if (cur instanceof HTMLElement && cur.getAttribute('aria-expanded') === 'true') {
        const id = cur.getAttribute('aria-controls');
        const target = id ? document.getElementById(id) : null;
        const layer = target && !root.contains(target) ? target.closest<HTMLElement>('[data-ds-layer]') : null;
        if (layer && !layer.contains(root) && focusables(layer).some((x) => x.tabIndex >= 0)) return;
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
      if (trap) root.removeAttribute('data-ds-trap');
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
        // 사이드 패널이 옆에서 밀려 들어오는 동안 가로로 넘친 자리가 스크롤되지 않게 (세로는 짧은 창에서 굴려 볼 수 있게 그대로)
        overflowX: align === 'end' ? 'hidden' : 'auto',
        overflowY: 'auto',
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
  // 사이드 패널은 화면 밖(옆)에서 밀려 들어오는 중에 포커스가 들어가므로 브라우저가 그쪽으로 굴리지 않게 한다
  useFocusManager(node, { active: open, trap, restore: restoreFocus ?? floating, focusOnOpen: trap || floating || !!initialFocus, initialFocus, preventScroll: align === 'end' });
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
  // 상자에 거는 움직임: 사이드 패널(end)은 붙은 쪽에서 밀려 들어오고, 모달 · 다이얼로그 · 뷰어는 제자리에서 커지며 나타난다
  return { mounted: presence.mounted, presence, fade: align === 'end' ? slideLarge(presence) : popLarge(presence), ref: merged, floating, frame };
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
  /** 제자리 팝업을 위로 뒤집을 때 트리거 아래 끝에서 칸 위 끝까지 거리. 팝업의 CSS 길이(확대 · 축소 배율을 뺀 값)라 bottom에 그대로 쓴다 */
  lift: number;
  /** 팝업을 둔 쪽: 아래에 들어가면 'bottom', 아니면 위에 들어가거나(portal은 위가 더 넓을 때도) 'top' (트리거와의 간격은 그쪽에 둔다).
   *  제자리 팝업은 넘침을 자르는 상자 안에서 재고, 위아래 모두 모자라면 'bottom' (문서 · 스크롤 상자가 늘어나 굴려서 볼 수 있게 — 굴릴 수 없는 고정된 띠 · hidden 상자 안이면 넓은 쪽) */
  side: 'bottom' | 'top';
  /** 팝업의 위 · 왼쪽 끝(position: fixed). 화면 밖으로 넘치면 화면 안으로 밀되 트리거에서 떨어지지 않는 값 (트리거가 화면 밖으로 나가면 함께 나간다).
   *  위아래 모두 모자라면(열 때 opts.room이면 먼저 화면을 굴려 자리를 만든다) 원래 크기 그대로 화면 안으로 민 값 (더 굴릴 수 없을 때만 필드와 겹칠 수 있다) */
  y: number;
  x: number;
  /** 팝업이 화면 높이보다 클 때만 fit 상자에 줄 최대 높이 (그 안에서 스크롤, 마지막 수단). 굴려서 볼 수 없는 제자리 팝업은 고른 쪽 자리보다 클 때. 아니면 null */
  maxHeight: number | null;
  /** 트리거(칸)가 스크롤 상자 안에서 완전히 가려짐: 팝업을 숨긴다 (다시 보이면 함께 보인다). 팝업 안에 포커스가 있었으면 쓰는 쪽이 트리거로 옮긴다 */
  hidden: boolean;
}

export interface AnchorOptions {
  /** 위로 뒤집을 때 간격을 잴 칸 (라벨 · 도움말을 뺀 입력 상자 — select-list-space-offset · date-picker-space-offset 명세). 없으면 anchor 전체 */
  box?: () => HTMLElement | null;
  /** 팝업 안에서 높이를 줄일 스크롤 상자. 팝업이 화면 높이보다 클 때만 maxHeight를 돌려준다 (마지막 수단 — 위아래 모두 모자란 정도면 굴려 자리를 만들거나 원래 크기로 화면 안으로 밀어 넣는다) */
  fit?: () => HTMLElement | null;
  /** portal 팝업을 열 때 위아래 모두 모자라면 화면(굴릴 수 있는 상자 · 문서)을 굴려 자리를 만들지. 열고 처음 잴 때 한 번만 묻는다 — 사용자가 연 때만 true를 돌려준다
   *  (처음부터 펼쳐 둔 문서 예시 · 화면을 열자마자 뜬 팝업이 화면을 움직이지 않게). 없으면 굴리지 않는다 */
  room?: () => boolean;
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
 * 제자리 팝업이 트리거 아래로 넘칠 때 굴려서 볼 수 있는지. 가장 가까운 넘침 상자가 auto · scroll이면(그 상자의 스크롤이 늘어난다),
 * 넘침 상자 · 화면에 고정된 상자 없이 문서까지 가면(스크롤을 막지 않았을 때 — 문서가 늘어난다) true.
 * overflow hidden · clip 상자에 잘리거나 화면에 고정된 띠(position: fixed) 안이면 false — 아래로 두면 상자 · 화면 밖으로 나가 닿을 수 없다
 */
function growable(el: HTMLElement) {
  const html = document.documentElement;
  for (let p = el.parentElement; p && p !== document.body && p !== html; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (/(auto|scroll)/.test(cs.overflowY)) return true;
    if (/(hidden|clip)/.test(cs.overflowY) || cs.position === 'fixed') return false;
  }
  const hs = getComputedStyle(html).overflowY;
  const view = hs === 'visible' ? getComputedStyle(document.body).overflowY : hs;
  return !/(hidden|clip)/.test(view);
}

/**
 * 트리거를 움직일 수 있는 굴림 상자들 (안쪽부터): overflow-y가 auto · scroll이고 실제로 넘치는 상자, 화면에 고정된 상자를 만나지 않으면 끝에 문서(창).
 * overflow hidden · clip 상자는 굴리지 않는다 (스크립트로는 굴러가지만 사용자가 되돌릴 수 없다). 스크롤을 막은 문서(모달이 열린 동안 overflow hidden)도 빼고,
 * 트리거가 그 상자에 붙는 sticky 안에 있으면 그 상자도 뺀다 (굴려도 트리거가 움직이지 않을 수 있다)
 */
function scrollers(el: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  const html = document.documentElement;
  /** 지난 스크롤 상자 뒤로 sticky를 지났는지 (sticky는 가장 가까운 스크롤 상자에 붙는다) */
  let sticky = false;
  for (let p: HTMLElement | null = el; p && p !== html; p = p.parentElement) {
    // body의 넘침은 문서(창)로 넘어간다 (html이 visible일 때)
    if (p === document.body && getComputedStyle(html).overflowY === 'visible') break;
    const cs = getComputedStyle(p);
    // 자기 넘침을 먼저 본다: sticky 요소가 스스로 스크롤 상자이면(sticky 사이드바 · overflow hidden 카드) 그 안은 굴릴 수 있고, 붙어 있는 것은 그 바깥 스크롤 상자다
    if (p !== el && /(auto|scroll|hidden)/.test(cs.overflowY)) {
      if (!sticky && cs.overflowY !== 'hidden' && p.scrollHeight > p.clientHeight) out.push(p);
      sticky = false;
    }
    if (cs.position === 'sticky') sticky = true;
    if (cs.position === 'fixed') return out;
  }
  const doc = document.scrollingElement as HTMLElement | null;
  const hs = getComputedStyle(html).overflowY;
  const view = hs === 'visible' ? getComputedStyle(document.body).overflowY : hs;
  if (doc && !sticky && !/(hidden|clip)/.test(view) && doc.scrollHeight > doc.clientHeight) out.push(doc);
  return out;
}

/**
 * portal 팝업이 칸 위 · 아래 어디에도 다 들어가지 않을 때(칸이 화면 가운데쯤), 굴릴 수 있는 상자 · 문서를 필요한 만큼만 굴려 자리를 만든다 (팝업이 칸을 덮지 않게).
 * 아래(칸 전체 아래 끝부터)와 위(입력 상자 위 끝부터) 중 끝까지 들어가는 쪽, 둘 다면 덜 굴리는 쪽으로 (같으면 아래). 안쪽 상자부터 굴리고,
 * 입력 상자(box)는 굴린 뒤에도 각 상자 · 화면 안에 남긴다. 끝까지 굴려도 모자라면 덜 모자란 쪽으로 굴린 만큼만 두고, 나머지는 원래처럼 화면 안으로 민다.
 * h: 팝업 높이(간격 포함, 화면 px) · clips: 트리거를 자르는 조상. 굴렸으면 true
 */
function makeRoom(a: HTMLElement, box: HTMLElement | null, clips: HTMLElement[], h: number, vh: number): boolean {
  const list = scrollers(a);
  if (!list.length) return false;
  const r = a.getBoundingClientRect();
  const b = (box ?? a).getBoundingClientRect();
  /** 굴림 상자 s를 굴려도 움직이지 않는 자르는 상자(s와 그 바깥) · 화면이 칸을 보이게 둘 수 있는 위 · 아래 끝 */
  const edge = (s: HTMLElement) => {
    let top = 0;
    let bottom = vh;
    for (const c of clips) {
      if (c !== s && !c.contains(s)) continue;
      const q = c.getBoundingClientRect();
      // clientTop · clientHeight는 상자 자신의 CSS px: 조상의 CSS zoom 배율을 곱해 화면 길이로 (getBoundingClientRect는 화면 길이)
      const cz = (c as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
      top = Math.max(top, q.top + c.clientTop * cz);
      bottom = Math.min(bottom, q.top + (c.clientTop + c.clientHeight) * cz);
    }
    return { top, bottom };
  };
  /** dir 1: 내용을 위로 굴려 칸 아래에 자리, -1: 아래로 굴려 칸 위에 자리. 상자마다 굴릴 양(상자 자신의 CSS px) · 남은 부족분 · 굴린 합(화면 px) */
  const plan = (dir: 1 | -1) => {
    let need = dir > 0 ? r.bottom + h - vh : h - b.top;
    let moved = 0;
    const steps: [HTMLElement, number][] = [];
    for (const s of list) {
      if (need <= 0) break;
      // 상자의 CSS zoom 배율: scrollTop 1은 화면에서 k px
      const k = (s as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
      const e = edge(s);
      const range = (dir > 0 ? s.scrollHeight - s.clientHeight - s.scrollTop : s.scrollTop) * k;
      // 입력 상자가 이 상자 · 바깥 상자 · 화면 밖으로 나가지 않을 만큼만
      const keep = dir > 0 ? b.top - moved - e.top : e.bottom - (b.bottom + moved);
      const take = Math.max(0, Math.min(need, range, keep));
      if (take > 0) steps.push([s, (dir * take) / k]);
      need -= take;
      moved += take;
    }
    return { steps, left: Math.max(0, need), moved };
  };
  const down = plan(1);
  const up = plan(-1);
  const pick = !down.left && !up.left ? (down.moved <= up.moved ? down : up) : !down.left ? down : !up.left ? up : down.left <= up.left ? down : up;
  if (!pick.steps.length) return false;
  // 바로 (부드럽게 굴리면 그동안 팝업이 칸을 덮었다가 옮겨 간다)
  for (const [s, d] of pick.steps) s.scrollTo({ top: s.scrollTop + d, behavior: 'instant' });
  return true;
}

/**
 * 트리거 아래에 뜨는 목록 · 달력의 자리 (트리거의 화면 좌표, 스크롤 · 창 크기 변화를 따라간다). active가 아니면 null.
 * popup(팝업 상자)을 넘기면 그 높이(바깥 여백 포함)를 재서, 아래 자리가 모자라면 위로 뒤집고(간격은 opts.box 칸 위에서),
 * 위아래 모두 모자라면, 열 때 opts.room이면 화면(굴릴 수 있는 상자 · 문서)을 필요한 만큼만 굴려 자리를 만들고(makeRoom), 그래도 모자라면 넓은 쪽을 기준으로
 * 원래 크기 그대로 화면 안으로 밀어 넣는다(필드와 겹칠 수 있다). 화면보다 큰 팝업만 opts.fit 상자의 높이를 줄이게 한다.
 * 제자리 팝업(트리거 안에 그림)은 화면과 넘침을 자르는 상자가 겹친 안에서 자리를 재고, 위아래 모두 모자라면 아래로 둔다 (굴려서 볼 수 없는 화면에 고정된 띠 ·
 * overflow hidden 상자 안이면 넓은 쪽에 두고 opts.fit 상자를 그쪽 자리에 맞게 줄인다). CSS zoom 배율도 계산에 넣는다.
 * 팝업은 트리거에서 떨어지지 않는다: 스크롤로 트리거가 화면 밖으로 나가면 함께 나가고, 넘침을 자르는 상자에 가려지면 hidden.
 * 높이는 뒤집어도 같아야 한다: 트리거와의 간격은 margin · padding을 위 · 아래 중 한쪽에만 둔다
 */
export function useAnchorRect(anchor: RefObject<HTMLElement>, active: boolean, popup?: RefObject<HTMLElement>, opts?: AnchorOptions) {
  const [rect, setRect] = useState<AnchorPlace | null>(null);
  /** 마지막으로 넣은 자리 (같은 값이면 다시 넣지 않는다) */
  const last = useRef<AnchorPlace | null>(null);
  /** 트리거를 가릴 수 있는 조상 (열릴 때 한 번 찾는다) */
  const clips = useRef<HTMLElement[]>([]);
  /** 제자리 팝업을 아래로 넘겨도 굴려서 볼 수 있는지 (열릴 때 한 번 잰다 — growable) */
  const grow = useRef(true);
  /** 이번 열림에서 팝업을 처음 쟀는지 (화면을 굴려 자리를 만드는 것은 그때 한 번만 — 연 뒤의 스크롤 · 창 크기 · 달 바꿈으로는 굴리지 않는다) */
  const measured = useRef(false);
  /** 줄이기 전 fit 상자(목록)의 본래 높이 (CSS px, 이번 열림에서 줄이지 않은 동안 잰 값) */
  const natural = useRef(0);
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
    let lift = r.bottom - b.top;
    const el = popup?.current;
    if (el) {
      const cs = getComputedStyle(el);
      // 제자리 팝업: 트리거 안에 그려져 넘침을 자르는 상자에 함께 잘리고, 트리거와 같은 CSS zoom 배율을 받는다 (팝업 CSS 길이 × k = 화면 길이)
      const inline = a.contains(el);
      const k = (el as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
      const gap = (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0);
      const f = opts?.fit?.() ?? null;
      // 팝업 본래 높이 (offsetHeight는 나타남 움직임의 transform에 흔들리지 않는다). 줄여 둔 fit 상자만 가려진 만큼을 더한다 — 줄인 높이로 재면 다음 재기에서 '들어간다'로 바뀌어 흔들린다.
      // 줄이지 않았으면 더하지 않는다: 안에 제자리로 뜬 시간 목록의 넘침까지 scrollHeight에 들어가 높이를 부풀린다
      // 줄이지 않은 때의 fit 상자 높이를 기억해 두고, 줄인 뒤 다시 잴 때는 그 높이까지만 되돌린다 (scrollHeight는 전체 옵션 높이라 7개 상한을 넘는다)
      if (f && last.current?.maxHeight == null) natural.current = f.offsetHeight;
      const own = el.offsetHeight + gap;
      const h = (own + (f && last.current?.maxHeight != null ? Math.max(0, Math.min(f.scrollHeight, natural.current || f.scrollHeight) - f.clientHeight) : 0)) * k;
      const w = el.offsetWidth * k;
      // 들어갈 자리: portal은 화면, 제자리는 화면과 넘침을 자르는 상자가 겹친 안 (상자 밖으로 뒤집으면 잘려서 보이지 않는다)
      const below = (inline ? Math.min(vh, cb) : vh) - r.bottom;
      const above = b.top - (inline ? Math.max(0, ct) : 0);
      // portal 팝업을 열고 처음 잴 때, 위아래 모두 모자라면 화면을 굴려 자리를 만들고 다시 잰다 (화면보다 큰 팝업은 굴려도 들어가지 않아 아래에서 줄인다)
      if (!inline && !measured.current) {
        measured.current = true;
        if (h > below && h > above && h <= vh && !hidden && opts?.room?.() && makeRoom(a, bx, clips.current, h, vh)) return update.current();
      }
      let room = h;
      if (h <= below) side = 'bottom';
      else if (h <= above) side = 'top';
      else if (inline && grow.current) side = 'bottom'; // 제자리: 아래로 (문서 · 스크롤 상자가 늘어나 굴려서 볼 수 있다. 위로 넘기면 문서 위 끝 · 상자 밖이라 닿지 못한다)
      else {
        // 위아래 모두 모자라다: 넓은 쪽을 기준으로 원래 크기 그대로 화면 안으로 밀어 넣는다 (필드와 겹칠 수 있다 — 달력이 잘리거나 안에서 스크롤되지 않게).
        // 화면 높이보다 큰 팝업만 fit 상자를 줄여 안에서 스크롤한다 (마지막 수단).
        // 굴려서 볼 수 없는 제자리 팝업(화면에 고정된 띠 · overflow hidden 상자 안)은 넓은 쪽에 두고, 그쪽 자리보다 크면 fit 상자를 줄인다 (아래로 두면 상자 · 화면 밖으로 나가 닿을 수 없다)
        side = above > below ? 'top' : 'bottom';
        const fitIn = inline ? Math.max(0, above, below) : vh;
        if (f && h > fitIn) {
          room = fitIn;
          maxHeight = Math.max(0, fitIn / k - (own - f.offsetHeight));
        }
      }
      lift = (r.bottom - b.top) / k;
      const hh = Math.min(h, room);
      // 붙일 자리 → 화면 안으로 → 트리거와 떨어지지 않게(트리거 위 끝 - 높이 ~ 트리거 아래 끝)
      y = Math.min(Math.max(Math.max(0, Math.min(side === 'bottom' ? r.bottom : b.top - hh, vh - hh)), b.top - hh), r.bottom);
      x = Math.min(Math.max(Math.max(0, Math.min(r.left, vw - w)), r.left - w), r.right);
    }
    const o = last.current;
    if (o && o.top === r.top && o.bottom === r.bottom && o.left === r.left && o.width === r.width && o.boxTop === b.top && o.lift === lift && o.side === side && o.y === y && o.x === x && o.maxHeight === maxHeight && o.hidden === hidden) return;
    // 바뀐 때만, 값으로 넣는다 (갱신 함수로 넣으면 밀린 갱신을 건너뛴 다시 그리기에서 옛 값을 받아 끝없이 다시 그릴 수 있다)
    last.current = { top: r.top, bottom: r.bottom, left: r.left, width: r.width, boxTop: b.top, lift, side, y, x, maxHeight, hidden };
    setRect(last.current);
  };
  useIsoLayoutEffect(() => {
    if (!active) {
      clips.current = [];
      measured.current = false;
      if (last.current) {
        last.current = null;
        setRect(null);
      }
      return;
    }
    clips.current = anchor.current ? clipAncestors(anchor.current) : [];
    grow.current = anchor.current ? growable(anchor.current) : true;
    const run = () => update.current();
    // 팝업 안의 스크롤(옵션 · 시간 목록)은 트리거 자리를 바꾸지 않는다
    const onScroll = (e: Event) => {
      if (!(e.target instanceof Node && popup?.current?.contains(e.target))) run();
    };
    run();
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', run);
    return () => {
      window.removeEventListener('scroll', onScroll, true);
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
