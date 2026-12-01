// 모든 변형을 React 컴포넌트와 Figma 원본으로 나란히 그린다 (#compare-<key>). DS 담당자이 코드를 고친 뒤 확인하는 화면.
import { Component as ReactComponent, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { SiteComponent } from '../data';
import * as P from '../portal/store';
import { FigmaView } from '../../ds/figma/FigmaView';
import { defaultValues } from '../../ds/figma/variants';
import { compile, liveComponent } from '../live';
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
  const fit = (n: ReactNode, w: number) => (wide ? <span style={{ display: 'flex', flexShrink: 0, zoom: Math.min(1, avail / Math.max(1, w)) }}>{n}</span> : n);
  return (
    <>
      <Head eyebrow="Components" title={`${c.name} · Figma 비교`} lead={`변형 ${c.variants.length}개를 React 컴포넌트(왼쪽)와 Figma 원본(오른쪽)으로 나란히 그립니다.${published ? ' 포털에 게시된 코드로 그렸습니다.' : ''}`} extra={<p><a className="lnk" href={`#${code}`}>← {c.name} 문서로</a></p>} />
      {flags.length ? (
        <div className="cmp-flags" role="group" aria-label="모든 칸에 켜기">
          {flags.map((p) => (
            <CtlToggle key={p.figmaName} name={p.name} checked={!!values[p.figmaName]} onChange={(v) => setValues({ ...values, [p.figmaName]: v })} />
          ))}
        </div>
      ) : null}
      <div className="cmp" ref={box}>
        {c.variants.map((v) => {
          const sample = v.props.state ? meta.samples?.[v.props.state] : undefined;
          return (
            <div key={v.key} className={`cmp-row${wide ? ' wide' : ''}`} data-variant={JSON.stringify(v.props)}>
              <span className="cmp-name">{Object.values(v.props).join(' · ')}</span>
              <span className="cmp-cell" data-side="react" {...{ inert: '' }}>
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
              </span>
              <span className="cmp-cell" data-side="figma" {...{ inert: '' }}>
                {fit(<FigmaView data={c} icons={sc.icons} selection={v.props} values={values} />, v.size ? v.size[0] : widest)}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
}
