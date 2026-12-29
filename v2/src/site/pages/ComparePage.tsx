// 모든 변형을 React 컴포넌트와 Figma 원본으로 나란히 그린다 (#compare-<key>). 전체 검사(figma-compare · codegen · pages)가 픽셀로 견주는 화면이며, 12-29부터 화면 링크는 없다.
import { Component as ReactComponent, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { SiteComponent } from '../data';
import * as P from '../portal/store';
import { FigmaView } from '../../ds/figma/FigmaView';
import { defaultValues } from '../../ds/figma/variants';
import { compile, liveComponent, sampleFor } from '../live';
import { Head } from '../ui';
import { CtlToggle } from '../controls';

class Boundary extends ReactComponent<{ children: ReactNode }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  render() {
    return this.state.error ? <span className="error">{this.state.error}</span> : this.props.children;
  }
}

type Layer = { name: string; visible?: boolean; clips?: boolean; size: number[]; position?: number[]; children?: Layer[] };
/** Figma에서 부모 밖으로 크게(16px 넘게) 떠 있는 요소가 있는가 (Select의 열린 목록). 툴팁 꼬리처럼 조금 나온 것은 넣지 않는다 */
const floats = (n: Layer): boolean =>
  (n.children || []).some((c) => c.visible !== false && ((!!c.position && !n.clips && (c.position[1] + c.size[1] - n.size[1] > 16 || c.position[0] + c.size[0] - n.size[0] > 16)) || floats(c)));

/** 칸 밖으로 뜨는 부분(Select의 열린 목록)까지 비교 칸에 넣는다 (measure일 때만).
 *  컴포넌트 상자 밖으로 4px 넘게 나간 자손(넘침을 자르는 조상 안쪽만)이 있으면 그만큼 아래 · 오른쪽 여백을 붙인 틀로 감싼다 */
function Cell({ side, measure, children }: { side: 'react' | 'figma'; measure: boolean; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState<[number, number]>([0, 0]);
  const wrapped = over[0] > 0 || over[1] > 0;
  useLayoutEffect(() => {
    const cell = ref.current;
    if (!cell || !measure) return;
    const run = () => {
      const top = cell.firstElementChild;
      const comp = wrapped ? top?.firstElementChild : top;
      if (!comp) return;
      const r = comp.getBoundingClientRect();
      let right = r.right;
      let bottom = r.bottom;
      const walk = (el: Element, clip: { right: number; bottom: number } | null) => {
        for (const ch of Array.from(el.children)) {
          const b = ch.getBoundingClientRect();
          const cs = getComputedStyle(ch);
          if (cs.display === 'none' || cs.visibility === 'hidden') continue;
          if (b.width && b.height) {
            right = Math.max(right, clip ? Math.min(b.right, clip.right) : b.right);
            bottom = Math.max(bottom, clip ? Math.min(b.bottom, clip.bottom) : b.bottom);
          }
          const cut = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
          walk(ch, cut ? { right: clip ? Math.min(clip.right, b.right) : b.right, bottom: clip ? Math.min(clip.bottom, b.bottom) : b.bottom } : clip);
        }
      };
      walk(comp, null);
      const dx = right - r.right > 4 ? Math.ceil(right - r.right) : 0;
      const dy = bottom - r.bottom > 4 ? Math.ceil(bottom - r.bottom) : 0;
      if (dx !== over[0] || dy !== over[1]) setOver([dx, dy]);
    };
    run();
    let live = true;
    document.fonts.ready.then(() => live && run());
    return () => {
      live = false;
    };
  });
  return (
    <span className="cmp-cell" data-side={side} ref={ref} {...{ inert: '' }}>
      {wrapped ? <span style={{ display: 'flex', flexShrink: 0, alignItems: 'flex-start', paddingRight: over[0], paddingBottom: over[1] }}>{children}</span> : children}
    </span>
  );
}

export function ComparePage({ sc }: { sc: SiteComponent }) {
  const c = sc.data;
  const published = P.publishedCode(c.key);
  const C = liveComponent(sc.name) || (published && compile(sc.name, published).Component) || sc.Component;
  // 켜기/끄기 속성은 위 토글로 모든 칸에 한 번에 켠다 (아이콘 · 밑줄 · 포커스 링까지 비교)
  const [values, setValues] = useState(() => defaultValues(c));
  const flags = c.props.filter((p) => p.type === 'boolean');
  const bools = Object.fromEntries(flags.map((p) => [p.name, values[p.figmaName]]));
  const meta = C?.meta || { texts: {} };
  // value는 비워 두고(제어 컴포넌트가 되지 않게) 상태별 예시 값(sample)을 처음 값으로 넣는다
  const texts = Object.fromEntries(Object.entries(meta.texts).filter(([k]) => k !== 'value'));
  const code = P.itemByKey(c.key)?.code || `c-${c.key}`;
  // 칸보다 넓은 컴포넌트(모달 720~1280)는 React 아래에 Figma를 놓고(wide), 줄어들지 않게 제 너비로 그린 뒤
  // 양쪽을 같은 비율로 축소한다
  const widest = Math.max(0, ...c.variants.map((v) => (v.size ? v.size[0] : 0)));
  const wide = widest > 320;
  // 칸 너비(이름 칸 · 여백 뺀 나머지)에 맞춰 축소 비율을 정한다. 넓은 화면이면 줄이지 않는다
  const box = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(640);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setAvail(Math.max(200, el.clientWidth - 200 - 12 - 16 - 16 - 2));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // 변형마다: 칸에 들어가면 그대로, 넘치면 그 변형만 축소
  const measure = c.variants.some((v) => v.layer && floats(v.layer as unknown as Layer));
  const fit = (n: ReactNode, w: number) => (wide ? <span style={{ display: 'flex', flexShrink: 0, zoom: Math.min(1, avail / Math.max(1, w)) }}>{n}</span> : n);
  return (
    <>
      <Head eyebrow="Components" title={`${c.name} · Figma 비교`} lead={`변형 ${c.variants.length}개를 React 컴포넌트(왼쪽)와 Figma 원본(오른쪽)으로 나란히 그립니다. 자동 검사(React = Figma 픽셀 비교)가 쓰는 화면이라 메뉴 · 링크에는 없습니다.${published ? ' 포털에 게시된 코드로 그렸습니다.' : ''}`} extra={<p><a className="lnk" href={`#${code}`}>← {c.name} 문서로</a></p>} />
      {flags.length ? (
        <div className="cmp-flags" role="group" aria-label="모든 칸에 켜기">
          {flags.map((p) => (
            <CtlToggle key={p.figmaName} name={p.name} checked={!!values[p.figmaName]} onChange={(v) => setValues({ ...values, [p.figmaName]: v })} />
          ))}
        </div>
      ) : null}
      <div className="cmp" ref={box}>
        {c.variants.map((v) => {
          const sample = sampleFor(meta, v.props);
          return (
            <div key={v.key} className={`cmp-row${wide ? ' wide' : ''}`} data-variant={JSON.stringify(v.props)}>
              <span className="cmp-name">{Object.values(v.props).join(' · ')}</span>
              <Cell side="react" measure={measure}>
                <Boundary>
                  {C ? fit(
                    // 놓는 자리의 높이를 채우는 컴포넌트(meta.fill, 예: SidePanel)는 Figma 높이의 자리에 놓는다
                    meta.fill && v.size ? (
                      <span style={{ display: 'flex', height: v.size[1] }}>
                        <C {...v.props} {...bools} {...texts} {...sample} />
                      </span>
                    ) : (
                      <C {...v.props} {...bools} {...texts} {...sample} />
                    ),
                    v.size ? v.size[0] : widest,
                  ) : null}
                </Boundary>
              </Cell>
              <Cell side="figma" measure={measure}>{fit(<FigmaView data={c} icons={sc.icons} selection={v.props} values={values} />, v.size ? v.size[0] : widest)}</Cell>
            </div>
          );
        })}
      </div>
    </>
  );
}
