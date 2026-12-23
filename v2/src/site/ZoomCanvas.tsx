// 미리보기 칸 확대 · 축소 (컴포넌트 문서 페이지 · 포털 새 컴포넌트 페이지가 같이 쓴다)
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2];

/** 미리보기 칸: 확대 · 축소 (기본은 칸에 맞춤 = 원본이 칸보다 크면 줄이고, 작으면 100%).
 *  안의 링크는 미리보기에서 페이지를 옮기지 않는다 */
export function ZoomCanvas({ children, className = '', bare = false }: { children: ReactNode; className?: string; /** children을 무대(figure)로 감싸지 않고 그대로 배율을 적용 (Figma 원본과 나란히: 그림 둘을 같은 배율로) */ bare?: boolean }) {
  const canvas = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoomNow] = useState<number | 'fit'>('fit');
  const [fit, setFit] = useState(1);
  // 배율을 바꿀 때 칸 가운데에 보이던 점(스크롤 폭에서의 비율)을 적어 두고, 바뀐 뒤 그 점이 다시 칸 가운데에 오도록 가로 스크롤을 맞춘다
  // (12-23 사용자 '퍼센트 올리니깐 갑자기 위치가 변경': 그림이 칸보다 넓어져도 왼쪽 끝으로 튀지 않게)
  const keep = useRef<number | null>(null);
  const setZoom = (next: number | 'fit') => {
    const cv = canvas.current;
    keep.current = cv && cv.scrollWidth ? (cv.scrollLeft + cv.clientWidth / 2) / cv.scrollWidth : null;
    setZoomNow(next);
  };
  useLayoutEffect(() => {
    const cv = canvas.current;
    const st = stage.current;
    if (!cv || !st) return;
    const ro = new ResizeObserver(() => measure());
    const measure = () => {
      // 지금 배율로 그려진 크기 ÷ 배율 = 원본 크기
      const z = Number(st.style.zoom) || 1;
      const r = st.getBoundingClientRect();
      // 무대 밖으로 나온 띄움 층(DatePicker 달력 · Select 목록처럼 absolute로 펼쳐지는 것)도 칸 안에 들도록
      // 넘친 만큼 무대 바깥 여백으로 자리를 잡는다 (여백은 배율 전 값)
      let { left, top, right, bottom } = r;
      for (const el of st.querySelectorAll<HTMLElement>('*')) {
        if (el.style.position !== 'absolute' && getComputedStyle(el).position !== 'absolute') continue;
        const b = el.getBoundingClientRect();
        if (!b.width && !b.height) continue;
        if (b.left < left) left = b.left;
        if (b.top < top) top = b.top;
        if (b.right > right) right = b.right;
        if (b.bottom > bottom) bottom = b.bottom;
      }
      const px = (v: number) => (v > 0 ? `${Math.ceil(v / z)}px` : '');
      st.style.marginLeft = px(r.left - left);
      st.style.marginTop = px(r.top - top);
      st.style.marginRight = px(right - r.right);
      st.style.marginBottom = px(bottom - r.bottom);
      // 맞춤 크기에는 무대보다 넓게 그려진 것(고정 폭 Toolbar · Modal 등)도 넣는다. 무대 · 안쪽 무대(Figma 원본과 나란히 틀)는 칸 폭에서
      // 잘리므로(fit-content) 무대 크기만 재면 '맞춤'이 100%로 남아 컴포넌트가 칸 밖(속성 칸 위)으로 삐져나왔다 (12-23).
      // 무대 안은 safe center라 넘침은 오른쪽 · 아래로만. 여백으로는 잡지 않는다(여백이 무대 폭을 줄여 다시 넘치는 되먹임).
      // 스크롤 · 잘림 칸(overflow) 안쪽은 보지 않는다 — 가려진 내용까지 넣으면 지나치게 작아진다
      const grow = (el: Element) => {
        for (const c of Array.from(el.children)) {
          const cs = getComputedStyle(c);
          if (cs.display === 'none' || cs.position === 'absolute' || cs.position === 'fixed') continue;
          const b = c.getBoundingClientRect();
          if (b.width || b.height) {
            if (b.left < left) left = b.left;
            if (b.top < top) top = b.top;
            if (b.right > right) right = b.right;
            if (b.bottom > bottom) bottom = b.bottom;
          }
          if (c.classList.contains('sb-stage')) ro.observe(c); // 안쪽 무대 크기가 바뀌어도(속성 바꿈) 다시 잰다
          if (cs.overflowX === 'visible' && cs.overflowY === 'visible') grow(c);
        }
      };
      grow(st);
      const w = (right - left) / z;
      const h = (bottom - top) / z;
      const cs = getComputedStyle(cv);
      const aw = cv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const ah = Math.max(560, window.innerHeight * 0.7);
      const f = Math.min(1, aw / Math.max(1, w), ah / Math.max(1, h));
      setFit(Math.max(0.2, Math.floor(f * 100) / 100));
    };
    measure();
    ro.observe(cv);
    ro.observe(st);
    // 띄움 층이 열리고 닫힐 때(무대 크기는 그대로) 다시 잰다
    const mo = new MutationObserver(() => requestAnimationFrame(measure));
    mo.observe(st, { childList: true, subtree: true });
    return () => (ro.disconnect(), mo.disconnect());
  }, []);
  const z = zoom === 'fit' ? fit : zoom;
  // 배율 단추 묶음은 칸이 가로로 스크롤돼도 보이는 칸의 오른쪽 위에 그대로 (absolute라 내용과 같이 밀려났다, 12-23)
  const bar = useRef<HTMLDivElement>(null);
  const pinBar = () => {
    const cv = canvas.current;
    if (cv && bar.current) bar.current.style.transform = cv.scrollLeft || cv.scrollTop ? `translate(${cv.scrollLeft}px, ${cv.scrollTop}px)` : '';
  };
  useLayoutEffect(() => {
    const k = keep.current;
    keep.current = null;
    const cv = canvas.current;
    if (k !== null && cv) cv.scrollLeft = k * cv.scrollWidth - cv.clientWidth / 2;
    pinBar();
  }, [z]);
  const step = (d: number) => {
    const i = ZOOMS.findIndex((x) => x >= z - 0.001);
    const cur = i < 0 ? ZOOMS.length - 1 : ZOOMS[i] > z + 0.001 && d > 0 ? i - 1 : i;
    setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, cur + d))]);
  };
  return (
    <div className={`sb-canvas sb-zoomable${z > fit + 0.001 ? ' sb-scroll' : ''}${className ? ` ${className}` : ''}`} ref={canvas} onScroll={pinBar}>
      <div className="sb-zoom" role="group" aria-label="미리보기 배율" ref={bar}>
        <button type="button" onClick={() => step(-1)} disabled={z <= ZOOMS[0] + 0.001} aria-label="축소">−</button>
        <span className="sb-zoom-v" aria-live="polite">{Math.round(z * 100)}%</span>
        <button type="button" onClick={() => step(1)} disabled={z >= ZOOMS[ZOOMS.length - 1] - 0.001} aria-label="확대">+</button>
        <button type="button" className={zoom === 'fit' ? 'on' : ''} onClick={() => setZoom('fit')}>맞춤</button>
        <button type="button" className={zoom === 1 ? 'on' : ''} onClick={() => setZoom(1)}>원본</button>
      </div>
      {bare ? (
        <div className="sb-zoomwrap" ref={stage} style={{ zoom: z } as CSSProperties}>
          {children}
        </div>
      ) : (
        <figure className="sb-fig">
          <div
            className="sb-stage"
            ref={stage}
            style={{ zoom: z } as CSSProperties}
            onClickCapture={(e) => {
              const a = (e.target as HTMLElement).closest('a[href]');
              if (a) e.preventDefault();
            }}
          >
            {children}
          </div>
        </figure>
      )}
    </div>
  );
}
