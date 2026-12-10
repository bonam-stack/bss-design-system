// 매핑표 (2뎁스 탭, #ds-map): DS라이브러리 중심. 컴포넌트 · 블록마다 DS라이브러리에 있는지(포털 주소 · Figma 키),
// SB라이브러리에 있는지(SB 블록 주소), 사용 안내, AI 설명글. AI는 화면을 만들 때 브라우저로 이 화면을 가장 먼저 연다
// (AI 규칙 묶음 llms.txt가 이 주소를 가리킨다). 계산과 글은 src/site/map-core.js
import { useEffect, useMemo, useState } from 'react';
import { Head, copy as copyText } from '../ui';
import { catalog, components } from '../data';
import { pascal, repoComponent, sampleFor } from '../live';
import { Boundary } from './ComponentPage';
import { loadSections, sbPatterns } from '../sbp/data';
import type { SbSection } from '../sbp/data';
import mapJson from '../../../catalog/sb-ds-map.json';
import { AI_BASE, SITE, aiText, buildMap, groupRows } from '../map-core.js';
import type { MapRow } from '../map-core.js';

const comps = Object.fromEntries(components.map((c) => [c.data.key, { figmaKey: c.data.figma?.componentKey || null, guide: c.guide || null }]));

/** DS 컴포넌트 기본 모양 (Figma 기본 속성 + 미리보기 글) */
function CompThumb({ code }: { code: string }) {
  const sc = components.find((c) => c.data.key === code.slice(2));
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

/** 화면에는 사이트 주소 뒤만 (전체 주소는 링크 · AI 설명글에) */
const short = (url: string) => url.replace(SITE, '…/v2/');

/** 있음 / 없음 */
const Has = ({ on }: { on: boolean }) => <b className={`sbm-has${on ? ' on' : ''}`}>{on ? '있음' : '없음'}</b>;

function Usage({ r }: { r: MapRow }) {
  const u = r.usage;
  return (
    <div className="sbm-use">
      {r.short ? <p className="sbm-short">{r.short}</p> : null}
      {r.place.length ? (
        <p>
          <span className="sbm-role">자리</span> {r.place.join(' / ')}
        </p>
      ) : null}
      {u.what && u.what !== r.short ? <p>{u.what}</p> : null}
      {u.use.length ? (
        <>
          <span className="sbm-role">쓸 때</span>
          <ul>{u.use.slice(0, 4).map((x) => <li key={x}>{x}</li>)}</ul>
        </>
      ) : null}
      {u.avoid.length ? (
        <>
          <span className="sbm-role">쓰지 않을 때</span>
          <ul>
            {u.avoid.slice(0, 4).map((a) => (
              <li key={a.text}>
                {a.text}
                {a.alt ? (
                  <span className="sbm-alt">
                    {' '}→ {a.alt}
                    {a.codes.map((c) => (
                      <a key={c} href={`#${c}`} className="mono sbm-altc">
                        {c}
                      </a>
                    ))}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

type Filter = 'all' | 'both' | 'ds' | 'sb';
const KIND = { comp: '컴포넌트', block: '블록' } as const;

export function DsMapPage() {
  const [secs, setSecs] = useState<Record<string, SbSection[]> | null>(null);
  useEffect(() => {
    let on = true;
    loadSections().then((m) => on && setSecs(m));
    return () => {
      on = false;
    };
  }, []);
  const rows = useMemo(() => groupRows(buildMap({ items: catalog.items, slots: (catalog as { slots?: unknown[] }).slots, comps, patterns: sbPatterns, sections: secs, map: mapJson as { base: Record<string, string>; sbBlocks: Record<string, string> } })).flatMap((g) => g.rows), [secs]);
  const [f, setF] = useState<Filter>('all');
  const [kind, setKind] = useState<'all' | 'comp' | 'block'>('all');
  const test = (r: MapRow, v: Filter) => (v === 'all' ? true : v === 'both' ? r.ds.exists && r.sb.exists : v === 'ds' ? r.ds.exists && !r.sb.exists : !r.ds.exists);
  const n = (v: Filter) => rows.filter((r) => test(r, v)).length;
  const shown = rows.filter((r) => test(r, f) && (kind === 'all' || r.kind === kind));
  const chip = (v: Filter, label: string) => (
    <button type="button" className={`sbm-cat${f === v ? ' on' : ''}`} aria-pressed={f === v} onClick={() => setF(v)}>
      {label} <span>{n(v)}</span>
    </button>
  );
  return (
    <>
      <Head
        eyebrow="매핑표 · DS라이브러리 ↔ SB라이브러리"
        title="DS ↔ SB 매핑표"
        lead="컴포넌트 · 블록마다 DS라이브러리와 SB라이브러리에 있는지, 무엇이고 언제 쓰는지를 한 줄로 모았습니다. 화면을 만드는 AI는 이 화면을 가장 먼저 봅니다."
      />
      <section className="sbm-howto" aria-label="AI가 읽는 법">
        <p className="sbm-howto-t">AI가 읽는 법</p>
        <ol>
          <li>
            <b>표에서 고른다.</b> 줄은 블록 → 컴포넌트(버튼 · 입력 · 내비게이션 · 피드백 · 알림 · 컨테이너 · 테이블 …) → SB에만 있는 것 순서다. 사용 안내 칸의 굵은 글(용도)로 고르고, 맞지 않으면 쓰지 않을 때의 → 대신 코드로 간다. DS에 있는 것을 먼저 쓰고, SB에만 있는 것은 DS에 맞는 것이 없을 때 쓴다. 표에 없는 것은 지어내지 않고 "DS에 없음"으로 남긴다.
          </li>
          <li>
            <b>고른 줄의 AI 설명글 칸을 읽는다.</b> 항목은 늘 이 순서다: 용도 · 자리(블록) · DS · SB · 무엇 · 쓸 때 · 쓰지 않을 때 · 지킬 것 · 하지 말 것. 끝의 "정리 전:" 줄은 아직 안 적은 항목이다 (제한이 없다는 뜻이 아니다).
          </li>
          <li>
            <b>속성 · 상태는 DS 주소의 포털 문서에서 본다.</b> {AI_BASE}
          </li>
        </ol>
      </section>
      <div className="sbm-bar">
        <span className="sbm-cats" role="group" aria-label="있는 곳으로 거르기">
          {chip('all', '전체')}
          {chip('both', 'DS · SB 모두 있음')}
          {chip('ds', 'DS에만 있음')}
          {chip('sb', 'SB에만 있음')}
        </span>
        <span className="sbm-actions">
          <span className="sbm-cats" role="group" aria-label="종류">
            {(['all', 'comp', 'block'] as const).map((k) => (
              <button key={k} type="button" className={`sbm-cat${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k === 'all' ? '모든 종류' : KIND[k]}
              </button>
            ))}
          </span>
          <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText([AI_BASE, ...shown.map(aiText)].join('\n\n'), e.currentTarget)}>
            AI 설명글 모두 복사
          </button>
          <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(JSON.stringify(shown, null, 2), e.currentTarget)}>
            JSON 복사
          </button>
        </span>
      </div>
      <div className="sbm-wrap">
        <table className="sbm">
          <thead>
            <tr>
              <th className="sbm-pv">미리보기</th>
              <th>이름</th>
              <th>DS라이브러리</th>
              <th>SB라이브러리</th>
              <th>사용 안내</th>
              <th className="sbm-ai">AI 설명글</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const home = r.ds.exists ? `#${r.code}` : r.sb.items[0] ? `#${r.sb.items[0].url.split('#')[1]}` : null;
              const text = aiText(r);
              return (
                <tr key={r.code}>
                  <td className="sbm-pv">
                    <div className="sbm-thumb sbm-thumb--ds" title={`${r.name} 열기`} onClick={() => home && (location.hash = home)}>
                      <span className="sbm-tag">{KIND[r.kind]}</span>
                      {r.kind === 'comp' && r.ds.exists ? <CompThumb code={r.code} /> : <span className="sbm-none">{r.name}</span>}
                    </div>
                  </td>
                  <td>
                    {home ? (
                      <a href={home} className="sbm-id">
                        {r.name}
                      </a>
                    ) : (
                      <span className="sbm-id">{r.name}</span>
                    )}
                    {r.name !== r.code ? <span className="mono sbm-code">{r.code}</span> : null}
                  </td>
                  <td className="sbm-lib">
                    <Has on={r.ds.exists} />
                    {r.ds.url ? (
                      <a href={`#${r.code}`} className="sbm-url" title={r.ds.url}>
                        {short(r.ds.url)}
                      </a>
                    ) : null}
                    {r.ds.figmaKey ? (
                      <>
                        <span className="sbm-role">Figma 컴포넌트 키</span>
                        <button type="button" className="sbm-key" title="눌러서 복사" onClick={(e) => copyText(r.ds.figmaKey!, e.currentTarget)}>
                          {r.ds.figmaKey}
                        </button>
                      </>
                    ) : r.ds.exists ? (
                      <span className="sbm-empty">Figma 컴포넌트 키 없음</span>
                    ) : null}
                  </td>
                  <td className="sbm-lib">
                    <Has on={r.sb.exists} />
                    {r.sb.items.map((x) => (
                      <a key={x.id} href={`#${x.url.split('#')[1]}`} className="sbm-url" title={x.url}>
                        {short(x.url)}
                      </a>
                    ))}
                  </td>
                  <td>
                    <Usage r={r} />
                  </td>
                  <td className="sbm-ai">
                    <pre>{secs ? text : '불러오는 중…'}</pre>
                    <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(`${AI_BASE}\n\n${text}`, e.currentTarget)}>
                      복사
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">
        SB라이브러리 있음 = 이 DS를 바탕으로 SB라이브러리에 블록이 있음 (catalog/sb-ds-map.json). 사용 안내 · AI 설명글은 컴포넌트 사용 가이드 · 블록 정책 · SB 블록 스펙에서 옮겼습니다.
      </p>
    </>
  );
}
