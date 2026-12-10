// 매핑표 (2뎁스 탭, #ds-map): DS라이브러리 중심. DS 컴포넌트 · 블록마다 SB라이브러리에 겹치는 것이 있는지(중복 확인)부터 보이고,
// AI가 화면을 만들 때 이 표를 가장 먼저 읽는다 (AI 규칙 묶음의 mapping.md도 같은 기준).
// 아래에 SB라이브러리에만 있는 것(DS에 바탕이 없는 SB 블록 · DS에 없는 컴포넌트 · 기능 블록)을 따로 둔다.
import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Head, copy as copyText } from '../ui';
import { componentByKey } from '../data';
import { pascal, repoComponent, sampleFor } from '../live';
import { Boundary } from './ComponentPage';
import { sbRoute } from '../sbp/data';
import { STATUS_LABEL, dsAiText, dsMapRows, sbOnlyAiText, sbOnlyRows } from '../sbp/dsmap';
import type { DsMapRow, MapStatus } from '../sbp/dsmap';

/** DS 컴포넌트 기본 모양 (Figma 기본 속성 + 미리보기 글) */
function CompThumb({ code }: { code: string }) {
  const sc = componentByKey(code.slice(2));
  const C = repoComponent(pascal(code.slice(2)));
  if (!sc || !C) return <span className="sbm-none">미리보기 없음</span>;
  const props: Record<string, unknown> = {};
  for (const p of sc.data.props || []) if ((p.type === 'variant' || p.type === 'boolean') && p.default != null) props[p.name.replace(/[^a-zA-Z0-9]/g, '')] = p.type === 'boolean' ? p.default === true || p.default === 'true' : p.default;
  const all = { ...props, ...(C.meta?.texts || {}), ...(sampleFor(C.meta, props) || {}) };
  return (
    <span className="sbm-cthumb" aria-hidden="true">
      <Boundary resetKey={code}>
        <C {...all} />
      </Boundary>
    </span>
  );
}

const SbLink = ({ id }: { id: string }) => (
  <a href={`#${sbRoute(id)}`} className="mono">
    {id}
  </a>
);

/** 길면 앞부분만, 눌러서 펼침 */
function More({ ids, n = 6 }: { ids: string[]; n?: number }) {
  const [open, setOpen] = useState(false);
  const shown = open ? ids : ids.slice(0, n);
  return (
    <span className="sbm-ids">
      {shown.map((id) => <SbLink key={id} id={id} />)}
      {ids.length > n ? (
        <button type="button" className="sbm-more" onClick={() => setOpen(!open)}>
          {open ? '접기' : `외 ${ids.length - n}개`}
        </button>
      ) : null}
    </span>
  );
}

type Filter = 'all' | MapStatus | 'sbonly';
const KIND = { comp: '컴포넌트', block: '블록' } as const;

export function DsMapPage() {
  const rows = useMemo(dsMapRows, []);
  const only = useMemo(sbOnlyRows, []);
  const [f, setF] = useState<Filter>('all');
  const [kind, setKind] = useState<'all' | 'comp' | 'block'>('all');
  const count = (s: MapStatus) => rows.filter((r) => r.status === s).length;
  const shown = rows.filter((r) => (f === 'all' || f === r.status) && (kind === 'all' || r.kind === kind));
  const showDs = f !== 'sbonly';
  const showOnly = f === 'all' || f === 'sbonly';
  const allText = () => [...(showDs ? shown.map(dsAiText) : []), ...(showOnly ? only.map(sbOnlyAiText) : [])].join('\n\n');
  const json = () => JSON.stringify({ ds: showDs ? shown : [], sbOnly: showOnly ? only : [] }, null, 2);
  const chip = (v: Filter, label: ReactNode, n: number) => (
    <button type="button" className={`sbm-cat${f === v ? ' on' : ''}`} aria-pressed={f === v} onClick={() => setF(v)}>
      {label} <span>{n}</span>
    </button>
  );
  return (
    <>
      <Head
        eyebrow="매핑표 · DS라이브러리 ↔ SB라이브러리"
        title="DS ↔ SB 매핑표"
        lead="DS라이브러리 컴포넌트 · 블록마다 SB라이브러리에 겹치는 것이 있는지부터 봅니다. 화면을 만드는 AI는 이 표를 가장 먼저 읽고, 겹치는 것이 있으면 새로 만들지 않고 고릅니다."
      />
      <div className="sbm-sum3">
        <span className="warn">
          <b>{count('overlap')}</b> 겹침 있음
        </span>
        <span>
          <b>{count('used')}</b> SB에서 씀
        </span>
        <span>
          <b>{count('none')}</b> SB에 없음
        </span>
        <span>
          <b>{only.length}</b> SB에만 있음
        </span>
      </div>
      <div className="sbm-bar">
        <span className="sbm-cats" role="group" aria-label="겹침 상태로 거르기">
          {chip('all', '전체', rows.length + only.length)}
          {chip('overlap', '겹침 있음', count('overlap'))}
          {chip('used', 'SB에서 씀', count('used'))}
          {chip('none', 'SB에 없음', count('none'))}
          {chip('sbonly', 'SB에만 있음', only.length)}
        </span>
        <span className="sbm-actions">
          <span className="sbm-cats" role="group" aria-label="종류">
            {(['all', 'comp', 'block'] as const).map((k) => (
              <button key={k} type="button" className={`sbm-cat${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k === 'all' ? '모든 종류' : KIND[k]}
              </button>
            ))}
          </span>
          <button type="button" className="btn2 sm" onClick={(e) => copyText(allText(), e.currentTarget)}>
            AI 설명글 모두 복사
          </button>
          <button type="button" className="btn2 sm" onClick={(e) => copyText(json(), e.currentTarget)}>
            JSON 복사
          </button>
        </span>
      </div>

      {showDs ? (
        <div className="sbm-wrap">
          <table className="sbm">
            <thead>
              <tr>
                <th className="sbm-pv">미리보기</th>
                <th>DS라이브러리 (Figma 컴포넌트 키)</th>
                <th>SB라이브러리 겹침</th>
                <th>SB에서 쓰는 블록</th>
                <th className="sbm-ai">AI 설명글</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r: DsMapRow) => (
                <tr key={r.code} className={r.status === 'overlap' ? 'is-overlap' : undefined}>
                  <td className="sbm-pv">
                    <div className="sbm-thumb sbm-thumb--ds" title={`${r.name} 열기`} onClick={() => (location.hash = r.code)}>
                      <span className="sbm-tag">{KIND[r.kind]}</span>
                      {r.kind === 'comp' ? <CompThumb code={r.code} /> : <span className="sbm-none">{r.name}</span>}
                    </div>
                  </td>
                  <td>
                    <a href={`#${r.code}`} className="sbm-id">
                      {r.name}
                    </a>
                    <span className="mono sbm-code">{r.code}</span>
                    {r.figmaKey ? (
                      <button type="button" className="sbm-key" title="눌러서 복사" onClick={(e) => copyText(r.figmaKey!, e.currentTarget)}>
                        {r.figmaKey}
                      </button>
                    ) : (
                      <span className="sbm-empty">Figma 키 없음</span>
                    )}
                    {r.meaning ? <span className="sbm-sum">{r.meaning}</span> : null}
                  </td>
                  <td>
                    <span className={`sbm-st sbm-st--${r.status}`}>{r.status === 'overlap' ? `겹침 ${r.overlap.length}` : r.status === 'used' ? '겹침 없음' : STATUS_LABEL.none}</span>
                    {r.overlap.length ? (
                      <ul className="sbm-ov">
                        {r.overlap.map((o) => (
                          <li key={o.id}>
                            <SbLink id={o.id} />
                            <span className="sbm-empty">{o.same ? '같은 이름 · 이 DS를 바탕으로 짬' : '이 DS를 바탕으로 짬'}</span>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </td>
                  <td>{r.usedBy.length ? <More ids={r.usedBy} /> : <span className="sbm-empty">없음</span>}</td>
                  <td className="sbm-ai">
                    <pre>{dsAiText(r)}</pre>
                    <button type="button" className="btn2 sm" onClick={(e) => copyText(dsAiText(r), e.currentTarget)}>
                      복사
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {showOnly ? (
        <>
          <h2 className="sbm-h2">SB라이브러리에만 있음 · DS에 없음</h2>
          <p className="note">DS라이브러리에 같은 역할이 없는 것입니다. DS 쪽으로 옮길지(승격) 확인할 때 봅니다.</p>
          <div className="sbm-wrap">
            <table className="sbm sbm--only">
              <thead>
                <tr>
                  <th>SB라이브러리</th>
                  <th>종류</th>
                  <th>쓰는 SB 블록</th>
                  <th className="sbm-ai">AI 설명글</th>
                </tr>
              </thead>
              <tbody>
                {only.map((r) => (
                  <tr key={r.type + r.id}>
                    <td>
                      {r.href ? (
                        <a href={`#${r.href}`} className="sbm-id">
                          {r.name}
                        </a>
                      ) : (
                        <span className="sbm-id mono">{r.name}</span>
                      )}
                      <span className="sbm-sum">{r.meaning}</span>
                    </td>
                    <td className="sbm-nowrap">{{ pattern: 'SB 블록 (DS에 바탕 없음)', comp: '컴포넌트 (DS에 없음)', block: 'SB 블록' }[r.type]}</td>
                    <td>{r.usedBy.length ? <More ids={r.usedBy} /> : <span className="sbm-empty">-</span>}</td>
                    <td className="sbm-ai">
                      <pre>{sbOnlyAiText(r)}</pre>
                      <button type="button" className="btn2 sm" onClick={(e) => copyText(sbOnlyAiText(r), e.currentTarget)}>
                        복사
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <p className="note">
        겹침 = SB 블록이 이 DS 컴포넌트 · 블록을 바탕으로 업무에 맞게 다시 짠 것 (catalog/sb-ds-map.json의 base). SB에서 씀 = SB 블록 안에서 그대로 쓰는 것. AI용 같은 내용: 규칙 묶음 ai/mapping.md
      </p>
    </>
  );
}
