// 공용 미리보기 섬네일: 매핑표(#ds-map) 표 칸 · 빠른 보기와 DS라이브러리 목록 카드(#components · #blocks)가 함께 쓴다.
// 그림은 모두 실제 DS 컴포넌트 · SB 블록 미리보기로 그린다(떠 온 HTML · 이미지 없음). 미리보기는 그림일 뿐이라 칸은 inert · aria-hidden —
// 안의 단추 · 입력이 Tab · 화면 읽기에 잡히지 않고, 안의 제목(h1~h3)은 목차(App.tsx)가 건너뛴다.
// 목록 카드 칸은 매핑표 칸과 같은 미리보기 범위(.sbm-thumb, theme.ts LIGHT_SCOPE)라 다크에서도 라이트 원소스 그대로다.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { components } from './data';
import { pascal, repoComponent, sampleFor } from './live';
import { Boundary } from './pages/ComponentPage';
import { PREVIEWS } from './sbp/previews';
import { CaseCtx } from './sbp/kit';
import { dsPreviewId } from './sbp/data';
import type { MapRow } from './map-core.js';

/** 미리보기는 그림일 뿐: 안의 단추 · 입력이 Tab · 스크린리더에 잡히지 않게 inert (React 18은 inert 속성을 모른다) */
export const inert = (el: HTMLElement | null) => el?.setAttribute('inert', '');
/** 블록 미리보기에서는 첫 케이스(기본 상태)만 */
export const noCases = { one: true, sel: 0, setCaps: () => {} };

/** DS 컴포넌트 기본 모양 (Figma 기본 속성 + 미리보기 글). 컴포넌트가 없으면 null */
function compNode(code: string): ReactNode | null {
  const sc = components.find((c) => c.data.key === code.slice(2));
  const C = repoComponent(pascal(code.slice(2)));
  if (!sc || !C) return null;
  const props: Record<string, unknown> = {};
  for (const p of sc.data.props || []) if ((p.type === 'variant' || p.type === 'boolean') && p.default != null) props[p.name.replace(/[^a-zA-Z0-9]/g, '')] = p.type === 'boolean' ? p.default === true || p.default === 'true' : p.default;
  const all = { ...props, ...(C.meta?.texts || {}), ...(sampleFor(C.meta, props) || {}) };
  return (
    <Boundary resetKey={code}>
      <C {...all} />
    </Boundary>
  );
}

/** SB 블록 미리보기 (첫 케이스) */
function blockNode(id: string, key: string): ReactNode | null {
  const Pv = PREVIEWS[id];
  if (!Pv) return null;
  return (
    <Boundary resetKey={key}>
      <CaseCtx.Provider value={noCases}>
        <Pv />
      </CaseCtx.Provider>
    </Boundary>
  );
}

/** DS 컴포넌트 기본 모양. 매핑표 표에서는 줄여서(sbm-cthumb), 빠른 보기에서는 제 크기로(big) */
export function CompThumb({ code, big = false }: { code: string; big?: boolean }) {
  const node = compNode(code);
  if (!node) return <span className="sbm-none">미리보기 없음</span>;
  return (
    <span className={big ? 'sbm-cbig' : 'sbm-cthumb'} aria-hidden="true">
      {node}
    </span>
  );
}

/** SB 블록 주소(#sbp-<id>) → 미리보기 id */
export const sbPreviewId = (url: string) => {
  const h = url.split('#')[1] || '';
  return h.startsWith('sbp-') ? h.slice(4) : null;
};
/** 블록 미리보기에 쓸 SB 블록 (미리보기가 있는 것만) */
export const sbWithPreview = (r: MapRow) => r.sb.items.filter((x) => { const id = sbPreviewId(x.url); return !!id && !!PREVIEWS[id]; });

/** 매핑표 표 미리보기 칸: 컴포넌트는 기본 모양, 블록은 SB 블록 미리보기를 줄여서 */
export function Thumb({ r }: { r: MapRow }) {
  if (r.kind === 'comp' && r.ds.exists) return <CompThumb code={r.code} />;
  const it = sbWithPreview(r)[0];
  const node = it ? blockNode(sbPreviewId(it.url)!, r.code) : null;
  if (!node) return <span className="sbm-none">미리보기 없음</span>;
  return (
    <span className="sbm-bthumb" aria-hidden="true">
      <span className="sbm-bzoom">{node}</span>
    </span>
  );
}

// ---------- 목록 카드 섬네일 ----------

/** 화면에 들어올 때(앞뒤 한 화면 여유) 한 번 true가 된다. 46장을 한꺼번에 그리지 않게 — 한 번 그린 칸은 다시 지우지 않는다.
 *  포털 본문은 창이 아니라 바깥 틀(.layout)이 굴러가므로, 여유(rootMargin)가 먹도록 가장 가까운 굴림 틀을 root로 잡는다 */
const seen = new WeakSet<Element>();
const waiting = new Map<Element, () => void>();
const observers = new Map<Element | null, IntersectionObserver>();
function scroller(el: Element): Element | null {
  for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowY)) return p;
  return null;
}
function watch(el: Element, on: () => void) {
  if (seen.has(el) || typeof IntersectionObserver === 'undefined') return on();
  const root = scroller(el);
  let io = observers.get(root);
  if (!io) {
    const made = new IntersectionObserver(
      (list) => {
        for (const e of list) {
          if (!e.isIntersecting) continue;
          seen.add(e.target);
          made.unobserve(e.target);
          waiting.get(e.target)?.();
          waiting.delete(e.target);
        }
      },
      { root, rootMargin: '100% 0px' },
    );
    observers.set(root, made);
    io = made;
  }
  waiting.set(el, on);
  io.observe(el);
  return () => {
    io.unobserve(el);
    waiting.delete(el);
  };
}
export function useInView(ref: RefObject<Element>) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || on) return;
    return watch(el, () => setOn(true)) || undefined;
  }, [ref, on]);
  return on;
}

export interface Fit {
  /** 줄임 배율 (1 = 제 크기) */
  scale: number;
  /** 무대 안쪽 왼쪽 위에서 그림을 옮길 거리(px, 줄인 뒤 값) — 잰 상자의 가운데가 무대 가운데에 오게 */
  x: number;
  y: number;
  /** 가장 작은 배율로도 칸보다 넓다: 왼쪽부터 보인다 */
  wide: boolean;
  /** 가장 작은 배율로도 칸보다 높다: 위부터 보인다 */
  tall: boolean;
}

/**
 * 칸(box)에 그림(body)이 들어가는 배율과 자리. 그림 크기는 안쪽 요소를 모두 합친 상자(달력 · 펼친 목록처럼 absolute로 넘친 것 포함)로 재고,
 * 칸 안쪽 여백(CSS padding — 토큰)을 뺀 자리에 max 배율까지 키운다. 가로로 긴 것 · 큰 팝업도 자르지 않고 칸에 다 들어가는 배율을 쓴다(min까지).
 * 가운데 맞춤도 같은 합친 상자로 한다: flex 가운데 맞춤은 그림 자신의 상자(입력 칸 하나)만 보고 넘친 달력을 무대 밖으로 밀기 때문이다.
 * 그림은 transform(translate + scale, 기준점 왼쪽 위)으로 옮기고 줄이므로 재는 크기(레이아웃)는 배율과 상관없다.
 * 지금 걸린 transform은 계산된 값에서 읽는다(처음 그린 배율과 잰 배율이 어긋나지 않게). 칸 · 그림 크기가 바뀌면(글꼴을 늦게 받는 등) 다시 잰다.
 */
export function useFitScale(box: RefObject<HTMLElement>, body: RefObject<HTMLElement>, { active, max = 0.8, min = 0.12 }: { active: boolean; max?: number; min?: number }): Fit | null {
  const [fit, setFit] = useState<Fit | null>(null);
  useLayoutEffect(() => {
    const B = box.current, el = body.current;
    if (!active || !B || !el) return;
    let live = true;
    const measure = () => {
      if (!live) return;
      const tf = getComputedStyle(el).transform;
      const s = tf && tf !== 'none' ? new DOMMatrixReadOnly(tf).a || 1 : 1;
      const o = el.getBoundingClientRect();
      let l = o.left, t = o.top, r = o.right, b = o.bottom;
      for (const e of el.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (!q.width || !q.height) continue;
        l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom);
      }
      // 그림 자신의 왼쪽 위(0, 0)를 기준으로 한 합친 상자 (줄이기 전 값)
      const ox = (l - o.left) / s, oy = (t - o.top) / s;
      const w = (r - l) / s, h = (b - t) / s;
      const cs = getComputedStyle(B);
      const pl = parseFloat(cs.paddingLeft), pt = parseFloat(cs.paddingTop);
      const W = B.clientWidth - pl - parseFloat(cs.paddingRight), H = B.clientHeight - pt - parseFloat(cs.paddingBottom);
      if (!w || !h || W <= 0 || H <= 0) return;
      const k = Math.round(Math.max(min, Math.min(max, W / w, H / h)) * 1000) / 1000;
      const wide = w * k > W + 1, tall = h * k > H + 1;
      const next = { scale: k, x: Math.round(pl + (wide ? 0 : (W - w * k) / 2) - ox * k), y: Math.round(pt + (tall ? 0 : (H - h * k) / 2) - oy * k), wide, tall };
      setFit((cur) => (cur && cur.scale === next.scale && cur.x === next.x && cur.y === next.y && cur.wide === next.wide && cur.tall === next.tall ? cur : next));
    };
    measure();
    // 늦게 펼쳐지는 부분(달력 · 목록)은 그림 자신의 크기를 바꾸지 않아 ResizeObserver가 못 잡는다 — 다음 장면 · 조금 뒤 · 글꼴을 받은 뒤 한 번씩 더 잰다
    const raf = requestAnimationFrame(measure);
    const late = setTimeout(measure, 400);
    document.fonts?.ready.then(measure).catch(() => {});
    const ro = new ResizeObserver(measure);
    ro.observe(B);
    ro.observe(el);
    return () => {
      live = false;
      cancelAnimationFrame(raf);
      clearTimeout(late);
      ro.disconnect();
    };
  }, [active, box, body, max, min]);
  return fit;
}

/** 목록 카드에 그릴 미리보기: 컴포넌트 · DS 블록(같은 SB 블록 미리보기, sbp/data.ts DS_PREVIEW). 없으면 null */
export function hasCardThumb(code: string) {
  if (code.startsWith('c-')) return !!(components.some((c) => c.data.key === code.slice(2)) && repoComponent(pascal(code.slice(2))));
  const id = dsPreviewId(code);
  return !!(id && PREVIEWS[id]);
}

/**
 * 목록 카드 위 미리보기 칸 안쪽 (칸 = 쓰는 쪽의 .sbm-thumb 무대). 화면에 들어오면 그린다.
 * 컴포넌트는 칸에 다 들어가게 줄여(0.12 ~ 0.8) 넘친 부분까지 합친 상자를 가운데에 놓고, 블록은 흰 화면 한 장을 0.4로 줄여 왼쪽 위에서 들어온 모양.
 * 미리보기가 없으면 '미리보기 준비 중' 빈 무대.
 */
export function CardThumb({ code }: { code: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const body = useRef<HTMLSpanElement>(null);
  const on = useInView(box);
  const isComp = code.startsWith('c-');
  const ready = hasCardThumb(code);
  const fit = useFitScale(box, body, { active: on && ready && isComp });
  useLayoutEffect(() => inert(box.current), []);
  if (!ready)
    return (
      <span ref={box} className="lib-thumb is-none" aria-hidden="true">
        <span className="lib-thumb-none">미리보기 준비 중</span>
      </span>
    );
  const cls = `lib-thumb ${isComp ? 'is-comp' : 'is-block'}${fit?.wide ? ' is-wide' : ''}${fit?.tall ? ' is-tall' : ''}`;
  return (
    <span ref={box} className={cls} aria-hidden="true">
      {on ? (
        isComp ? (
          <span ref={body} className="lib-fit" style={{ transform: fit ? `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})` : undefined, visibility: fit ? undefined : 'hidden' }}>
            {compNode(code)}
          </span>
        ) : (
          <span className="lib-paper">
            <span className="lib-paper-in">{blockNode(dsPreviewId(code)!, code)}</span>
          </span>
        )
      ) : null}
    </span>
  );
}
