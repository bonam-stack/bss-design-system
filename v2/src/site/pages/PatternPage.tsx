// 패턴 가이드 (patterns/<key>/pattern.json): 개요, 번호 붙은 Anatomy, 유형 표, 간격 Spec. 모두 Figma 가이드에서 옮겼다.
// 예시 입력은 Figma에서 읽은 크기 · 색을 쓰고, Spec의 간격 표시는 그려진 예시를 재서 붙인다.
// 그래서 Figma와 다른 간격은 다른 숫자로 보인다.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { PNode, Pattern } from '../data';
import { Editable, TextEditToggle, TextScope, TocInline, Crumb } from '../ui';

const Svg = ({ svg, className }: { svg?: string; className?: string }) => <span className={className} dangerouslySetInnerHTML={{ __html: svg || '' }} />;

function Node({ n, marks, icons }: { n: PNode; marks: boolean; icons: Record<string, string> }): ReactNode {
  const mark = marks && n.mark ? (
    <span className="pt-mark" style={{ left: `${n.markX}px` }} aria-hidden="true">
      <span>{n.mark}</span>
    </span>
  ) : null;
  const size: CSSProperties = { ...(n.w ? { width: `${n.w}px` } : {}), ...(n.h ? { height: `${n.h}px` } : {}) };
  const id = n.id ? { 'data-pt': n.id } : {};
  if (n.row)
    return (
      <div className="pt-row" {...id} style={{ gap: `${n.gap}px` }}>
        {mark}
        {n.row.map((c, i) => (
          <Node key={i} n={c} marks={marks} icons={icons} />
        ))}
      </div>
    );
  if (n.label)
    return (
      <span className="pt-label" {...id}>
        {mark}
        {n.label}
      </span>
    );
  if (n.select)
    return (
      <span className="pt-box pt-select" {...id} style={size}>
        {mark}
        <span className="pt-value">{n.select}</span>
        <Svg svg={icons.chevron} className="pt-ico" />
      </span>
    );
  if (n.date)
    return (
      <span className="pt-box pt-date" {...id} style={size}>
        {mark}
        <span className="pt-value pt-num">{n.date}</span>
        <Svg svg={icons.calendar} className="pt-cal" />
      </span>
    );
  if (n.field)
    return (
      <span className="pt-box pt-field" {...id} style={size}>
        {mark}
        <span className="pt-value">{n.field}</span>
      </span>
    );
  if (n.button)
    return (
      <span className="pt-button" {...id}>
        {mark}
        {n.button}
      </span>
    );
  if (n.divider)
    return (
      <span className="pt-divider" {...id} style={{ height: `${n.divider}px` }}>
        {mark}
      </span>
    );
  return null;
}

const Figure = ({ p, k, marks }: { p: Pattern; k: string; marks: boolean }) => (
  <div className="pt-figure">
    <Node n={p.figures[k].layout} marks={marks} icons={p.iconSvg} />
  </div>
);

interface Gap {
  style: CSSProperties;
  width: number;
  center?: CSSProperties;
}

/** 간격 표시: 간격 위에 반투명 칸, 아래에 너비 (Figma Spec처럼). 잰 위치로 놓으므로 글꼴이 들어온 뒤와 창 크기가 바뀔 때 다시 그린다 */
function SpecCanvas({ p, i }: { p: Pattern; i: number }) {
  const ex = p.spec.examples[i];
  const ref = useRef<HTMLElement>(null);
  const [gaps, setGaps] = useState<Gap[]>([]);
  useLayoutEffect(() => {
    let alive = true;
    const draw = () => {
      const canvas = ref.current;
      if (!canvas || !alive) return;
      const box = canvas.getBoundingClientRect();
      const at = (id: string) => canvas.querySelector(`[data-pt="${id}"]`)!.getBoundingClientRect();
      const out: Gap[] = [];
      const off: string[] = [];
      for (const g of ex.gaps) {
        const a = at(g.from);
        const b = at(g.to);
        const top = Math.min(a.top, b.top);
        const bottom = Math.max(a.bottom, b.bottom);
        const width = Math.round(b.left - a.right);
        if (width !== g.value) off.push(`${g.from}→${g.to}: ${width}px (Figma ${g.value}px)`);
        const c = g.center ? at(g.center) : null;
        out.push({
          style: { left: `${a.right - box.left}px`, top: `${top - box.top}px`, width: `${b.left - a.right}px`, height: `${bottom - top}px` },
          width,
          center: c ? { left: `${c.left + c.width / 2 - box.left}px`, top: `${c.top - box.top}px` } : undefined,
        });
      }
      if (off.length) console.warn('pattern spacing differs from Figma', off);
      setGaps(out);
    };
    draw();
    document.fonts.ready.then(draw);
    window.addEventListener('resize', draw);
    return () => {
      alive = false;
      window.removeEventListener('resize', draw);
    };
  }, [p, ex]);
  return (
    <section className="pt-canvas pt-spec" ref={ref}>
      <Figure p={p} k={ex.figure} marks={false} />
      {gaps.map((g, j) => (
        <span key={j}>
          <span className="pt-gap" style={g.style}>
            <span className="pt-gap-num">{g.width}</span>
          </span>
          {g.center ? (
            <span className="pt-center" style={g.center}>
              <span>Center</span>
            </span>
          ) : null}
        </span>
      ))}
    </section>
  );
}

export function PatternPage({ p }: { p: Pattern }) {
  const a = p.anatomy;
  const t = p.types;
  const s = p.spec;
  // Figma 가이드에서 가져온 글은 모두 편집 칸 (DS · UX 담당자 → 초안 → 배포)
  return (
    <TextScope.Provider value={{ key: `pattern-${p.key}`, name: `${p.name} 사용 예시` }}>
      <Crumb fallback="컴포넌트" suffix="사용 예시" />
      <div className="h1-row">
        <h1>
          <Editable path="name" label="사용 예시 제목" value={p.name} />
        </h1>
        <TextEditToggle />
      </div>
      <TocInline />
      <h2 className="sec-n">Overview</h2>
      <Editable as="p" className="lead pt-text" path="overview" label="Overview" value={p.overview} />

      <h2 className="sec-n">
        <Editable path="anatomy.title" label="Anatomy 제목" value={a.title} />
      </h2>
      <Editable as="p" className="note" path="anatomy.lead" label="Anatomy 설명" value={a.lead} />
      <div className="pt-canvases">
        {a.examples.map((e) => (
          <section key={e.figure} className="pt-canvas pt-marked">
            <h3>
              <Editable path={`anatomy.examples.${e.figure}.title`} label={`Anatomy 예시 제목`} value={e.title} />
            </h3>
            <Figure p={p} k={e.figure} marks />
          </section>
        ))}
      </div>
      <ol className="pt-parts">
        {a.parts.map((x) => (
          <li key={x.n}>
            <span className="pt-num-badge">{x.n}</span>
            <strong>
              <Editable path={`anatomy.parts.${x.n}.name`} label={`Anatomy ${x.n} 이름`} value={x.name} />
            </strong>
            <Editable path={`anatomy.parts.${x.n}.desc`} label={`Anatomy › ${x.name}`} value={x.desc} />
          </li>
        ))}
      </ol>

      <h2 className="sec-n">
        <Editable path="types.title" label="Type 제목" value={t.title} />
      </h2>
      <Editable as="p" className="note" path="types.lead" label="Type 설명" value={t.lead} />
      <div className="table-wrap">
        <table className="data pt-types">
          <thead>
            <tr>
              <th>Type</th>
              <th>Example</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            {t.rows.map((r, i) => (
              <tr key={r.name}>
                <td className="pt-type">
                  <Editable path={`types.${r.figure || r.name}.name`} label={`Type ${i + 1} 이름`} value={r.name} />
                </td>
                <td>
                  <div className="pt-example">
                    <Figure p={p} k={r.figure} marks={false} />
                  </div>
                </td>
                <td className="pt-text">
                  <Editable path={`types.${r.figure || r.name}.desc`} label={`Type › ${r.name}`} value={r.desc} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="sec-n">
        <Editable path="spec.title" label="Spec 제목" value={s.title} />
      </h2>
      <Editable as="p" className="note" path="spec.lead" label="Spec 설명" value={s.lead} />
      <div className="pt-canvases">
        {s.examples.map((_, i) => (
          <SpecCanvas key={i} p={p} i={i} />
        ))}
      </div>
    </TextScope.Provider>
  );
}
