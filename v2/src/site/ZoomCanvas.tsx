// 미리보기 칸 확대 · 축소 (컴포넌트 문서 페이지 · 포털 새 컴포넌트 페이지가 같이 쓴다)
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';

const ZOOMS = [0.25, 0.33, 0.5, 0.67, 0.75, 0.9, 1, 1.25, 1.5, 2];

/** 미리보기 칸: 확대 · 축소 (기본은 칸에 맞춤 = 원본이 칸보다 크면 줄이고, 작으면 100%).
 *  안의 링크는 미리보기에서 페이지를 옮기지 않는다 */
export function ZoomCanvas({ children, className = '', bare = false }: { children: ReactNode; className?: string; /** children을 무대(figure)로 감싸지 않고 그대로 배율을 적용 (Figma 원본과 나란히: 그림 둘을 같은 배율로) */ bare?: boolean }) {
  const canvas = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState<number | 'fit'>('fit');
  const [fit, setFit] = useState(1);
  useLayoutEffect(() => {
    const cv = canvas.current;
    const st = stage.current;
    if (!cv || !st) return;
    const measure = () => {
      // 지금 배율로 그려진 크기 ÷ 배율 = 원본 크기
      const z = Number(st.style.zoom) || 1;
      const r = st.getBoundingClientRect();
      const w = r.width / z;
      const h = r.height / z;
      const cs = getComputedStyle(cv);
      const aw = cv.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const ah = Math.max(560, window.innerHeight * 0.7);
      const f = Math.min(1, aw / Math.max(1, w), ah / Math.max(1, h));
      setFit(Math.max(0.2, Math.floor(f * 100) / 100));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(cv);
    ro.observe(st);
    return () => ro.disconnect();
  }, []);
  const z = zoom === 'fit' ? fit : zoom;
  const step = (d: number) => {
    const i = ZOOMS.findIndex((x) => x >= z - 0.001);
    const cur = i < 0 ? ZOOMS.length - 1 : ZOOMS[i] > z + 0.001 && d > 0 ? i - 1 : i;
    setZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, cur + d))]);
  };
  return (
    <div className={`sb-canvas sb-zoomable${z > fit + 0.001 ? ' sb-scroll' : ''}${className ? ` ${className}` : ''}`} ref={canvas}>
      <div className="sb-zoom" role="group" aria-label="미리보기 배율">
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
