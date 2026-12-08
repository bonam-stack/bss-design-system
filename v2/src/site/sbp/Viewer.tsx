// SB 블록 보기 (SB Studio 화면 보기와 같은 짜임): 왼쪽 = 미리보기 캔버스 + 요소 번호 배지, 오른쪽 = 번호 · 디스크립션.
// 번호 배지 자리는 catalog/sb-marks.json(디스크립션 번호 → 미리보기 요소 찾는 법)에서 잡는다. 미리보기에 없는 요소는 배지 없이 디스크립션에만.
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import type { SbDescRow } from './data';

/** 요소 찾는 법: '@' = 블록 전체, t = 글자(또는 aria-label)가 같은 요소, q = CSS 선택자(i번째 · all이면 모두), up = 위로 올라갈 단계 수,
 *  row · col = 찾은 칸과 같은 줄(행) · 같은 열의 표 칸 모두 */
export type SbMark = '@' | { t?: string; q?: string; i?: number; all?: boolean; up?: number; row?: boolean; col?: boolean };
export type SbMarks = Record<string, SbMark | SbMark[]>;

const CELL = '[role="gridcell"], [role="rowheader"], [role="columnheader"]';
const CLICKABLE = 'button, [role="tab"], [role="button"], [role="menuitem"], a';
const txt = (e: Element) => (e.textContent || '').replace(/\s+/g, ' ').trim();

function find(stage: HTMLElement, m: SbMark): HTMLElement[] {
  const body = stage.querySelector<HTMLElement>('.sbp-mock-body') || stage;
  if (m === '@') return [...body.children].filter((c): c is HTMLElement => c instanceof HTMLElement);
  let L: HTMLElement[] = [];
  if (m.t) {
    const t = m.t;
    const hit = (e: Element) => txt(e) === t || e.getAttribute('aria-label') === t;
    L = [...body.querySelectorAll<HTMLElement>(CLICKABLE)].filter(hit);
    if (!L.length) L = [...body.querySelectorAll<HTMLElement>('*')].filter((e) => hit(e) && ![...e.children].some(hit));
  } else if (m.q) L = [...body.querySelectorAll<HTMLElement>(m.q)];
  if (!m.all) L = L[m.i ?? 0] ? [L[m.i ?? 0]] : [];
  const up = L.map((e) => {
    let x: HTMLElement = e;
    for (let k = 0; k < (m.up ?? 0) && x.parentElement && x.parentElement !== body; k++) x = x.parentElement;
    return x;
  });
  if (!m.row && !m.col) return up;
  return up.flatMap((e) => {
    const cell = e.closest<HTMLElement>(CELL);
    if (!cell?.parentElement) return [e];
    const r = cell.getBoundingClientRect();
    return [...cell.parentElement.children].filter((c): c is HTMLElement => {
      if (!(c instanceof HTMLElement) || !c.matches(CELL)) return false;
      const b = c.getBoundingClientRect();
      return m.row ? Math.abs(b.top - r.top) < 1 : Math.abs(b.left - r.left) < 1;
    });
  });
}

interface Box { num: string; x: number; y: number; w: number; h: number }

/** 디스크립션 한 줄 */
function Line({ l, go }: { l: string; go: (num: string) => void }) {
  const s = l.trim();
  if (!s) return <span className="sbv-gap" />;
  if (/^<[^>]+>$/.test(s)) return <span className="sbv-tag">{s}</span>;
  const sub = l.length - l.trimStart().length >= 2;
  const bul = s.startsWith('- ');
  let body = bul ? s.slice(2) : s;
  let ai: ReactNode = null;
  const m = body.match(/^(.*?)\s*\(AI 판단(?::\s*(묶음 전체))?\)$/);
  if (m) {
    body = m[1];
    ai = (
      <span className="sbv-ai" title="스펙에 근거가 없어 AI가 정한 내용입니다. 확인 후 확정하거나 고쳐 주세요.">
        {m[2] ? 'AI 판단 · 묶음 전체' : 'AI 판단'}
      </span>
    );
  }
  return (
    <span className={`sbv-l${bul ? ' b' : ''}${sub ? ' sub' : ''}${/^\(조건\) :/.test(body) ? ' ig' : ''}`}>
      {body.split(/\[@([\d-]+)\]/).map((x, i) =>
        i % 2 ? (
          <button
            key={i}
            type="button"
            className="sbv-ref"
            onClick={(e) => {
              e.stopPropagation();
              go(x);
            }}
          >
            [@{x}]
          </button>
        ) : (
          x
        ),
      )}
      {ai}
    </span>
  );
}

export function SbViewer({ Preview, rows, marks, head, onCopy }: { Preview?: ComponentType; rows: SbDescRow[] | null | undefined; marks: SbMarks; head: ReactNode; onCopy?: (el: HTMLElement) => void }) {
  const stage = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [hov, setHov] = useState<string | null>(null);

  const measure = useCallback(() => {
    const st = stage.current;
    if (!st) return;
    const o = st.getBoundingClientRect();
    const out: Box[] = [];
    for (const r of rows || []) {
      const m = marks[r.num];
      if (!m) continue;
      const els = (Array.isArray(m) ? m : [m]).flatMap((x) => find(st, x));
      const rs = els.map((e) => e.getBoundingClientRect()).filter((b) => b.width || b.height);
      if (!rs.length) continue;
      const x1 = Math.min(...rs.map((b) => b.left)), y1 = Math.min(...rs.map((b) => b.top));
      const x2 = Math.max(...rs.map((b) => b.right)), y2 = Math.max(...rs.map((b) => b.bottom));
      out.push({ num: r.num, x: x1 - o.left, y: y1 - o.top, w: x2 - x1, h: y2 - y1 });
    }
    setBoxes((old) => (JSON.stringify(old) === JSON.stringify(out) ? old : out));
  }, [rows, marks]);

  useLayoutEffect(() => {
    measure();
    const st = stage.current;
    if (!st) return;
    let raf = 0;
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    const ro = new ResizeObserver(later);
    ro.observe(st);
    const mo = new MutationObserver(later);
    mo.observe(st, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'aria-expanded', 'style'] });
    window.addEventListener('resize', later);
    document.fonts?.ready.then(later);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      window.removeEventListener('resize', later);
    };
  }, [measure]);

  // 배지가 겹치면 옆으로 민다 (같은 모서리에서 시작하는 블록 · 하위 요소)
  const placed: { num: string; x: number; y: number }[] = [];
  for (const b of boxes) {
    let x = b.x - 6, y = b.y - 10;
    const w = 10 + b.num.length * 7;
    while (placed.some((p) => Math.abs(p.y - y) < 18 && x < p.x + 10 + p.num.length * 7 + 4 && p.x < x + w)) x += 6;
    placed.push({ num: b.num, x, y });
  }

  const pick = (num: string, from: 'badge' | 'row') => {
    setSel(num);
    if (from === 'badge') {
      const p = panel.current, row = p?.querySelector<HTMLElement>(`[data-num="${num}"]`);
      if (p && row) p.scrollTo({ top: row.offsetTop - 44, behavior: 'smooth' });
    }
  };
  const on = hov ?? sel;
  const hl = boxes.find((b) => b.num === on);
  const has = new Set(boxes.map((b) => b.num));

  return (
    <div className="sbv">
      <div className="sbv-canvas">
        <div className="sbv-stage" ref={stage}>
          {Preview ? <Preview /> : <p className="note">미리보기 준비 중</p>}
          {hl ? <span className="sbv-hl" style={{ left: hl.x - 4, top: hl.y - 4, width: hl.w + 8, height: hl.h + 8 }} /> : null}
          {placed.map((p) => (
            <button
              key={p.num}
              type="button"
              className={`sbv-badge${p.num === on ? ' on' : ''}`}
              style={{ left: p.x, top: p.y }}
              onClick={() => pick(p.num, 'badge')}
              onMouseEnter={() => setHov(p.num)}
              onMouseLeave={() => setHov(null)}
              aria-label={`${p.num}번 디스크립션 보기`}
            >
              {p.num}
            </button>
          ))}
        </div>
      </div>
      <div className="sbv-panel">
        <div className="sbv-head">{head}</div>
        <div className="sbv-cols" aria-hidden="true">
          <span>번호</span>
          <span>디스크립션</span>
        </div>
        <div className="sbv-rows" ref={panel}>
          {rows === undefined ? <p className="note sbv-pad">불러오는 중…</p> : null}
          {rows === null ? <p className="note sbv-pad">이 블록은 디스크립션이 아직 없습니다.</p> : null}
          {(rows || []).map((r) => (
            <div
              key={r.num}
              data-num={r.num}
              className={`sbv-row${r.num === on ? ' on' : ''}`}
              onClick={() => pick(r.num, 'row')}
              onMouseEnter={() => has.has(r.num) && setHov(r.num)}
              onMouseLeave={() => setHov(null)}
            >
              <span className="sbv-n">{r.num}</span>
              <div className="sbv-d">
                <b>
                  {r.title}
                  {/\(TBD\)/.test(r.body) ? <span className="sbv-tbd">추후 결정</span> : null}
                </b>
                {has.has(r.num) || !rows?.length ? null : <span className="sbv-none">미리보기에 없는 요소</span>}
                <span className="sbv-dl">
                  {r.body.split('\n').map((l, i) => (
                    <Line key={i} l={l} go={(n) => pick(n, 'badge')} />
                  ))}
                </span>
              </div>
            </div>
          ))}
        </div>
        {onCopy && rows ? (
          <div className="sbv-foot">
            <button type="button" className="btn2 sm" onClick={(e) => onCopy(e.currentTarget)}>
              디스크립션 복사
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
