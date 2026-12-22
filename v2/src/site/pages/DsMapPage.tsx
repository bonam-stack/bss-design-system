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

/** 화면에는 주소의 # 뒤만 (전체 주소는 링크 title · AI 설명글에) */
const hashOf = (url: string) => url.replace(SITE, '');

/** SB 블록 주소: 4개까지 보이고 나머지는 '더 보기'로 (조회조건처럼 블록이 많은 줄이 길어지지 않게) */
function SbLinks({ items }: { items: MapRow['sb']['items'] }) {
  const [all, setAll] = useState(false);
  const MAX = 4;
  const list = all ? items : items.slice(0, MAX);
  return (
    <>
      {list.map((x) => (
        <a key={x.id} href={`#${x.url.split('#')[1]}`} className="mono sbm-url" title={x.url}>
          {hashOf(x.url).replace(/^#/, '')}
        </a>
      ))}
      {items.length > MAX ? (
        <button type="button" className="sbm-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? '접기' : `${items.length - MAX}개 더 보기`}
        </button>
      ) : null}
    </>
  );
}

/** 사용 안내 칸: 용도(굵게) · 자리 · 무엇, 그 아래 쓸 때 | 쓰지 않을 때를 나란히 */
function Usage({ r }: { r: MapRow }) {
  const u = r.usage;
  return (
    <div className="sbm-use">
      {r.short ? <p className="sbm-short">{r.short}</p> : null}
      {r.place.length ? (
        <p className="sbm-place">
          <span className="sbm-role">자리</span> {r.place.join(' / ')}
        </p>
      ) : null}
      {u.what && u.what !== r.short ? <p className="sbm-what">{u.what}</p> : null}
      {u.use.length || u.avoid.length ? (
        <div className="sbm-when">
          {u.use.length ? (
            <div>
              <span className="sbm-role">쓸 때</span>
              <ul>{u.use.slice(0, 4).map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          ) : null}
          {u.avoid.length ? (
            <div>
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
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

type Filter = 'all' | 'both' | 'ds' | 'sb';
type Kind = 'all' | 'comp' | 'block';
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
  const [kind, setKind] = useState<Kind>('all');
  // 사람은 표로, AI는 설명글로 본다. 표에 설명글 칸까지 두면 줄이 너무 길어져서 보기를 나눈다
  const [view, setView] = useState<'table' | 'ai'>('table');
  const test = (r: MapRow, v: Filter) => (v === 'all' ? true : v === 'both' ? r.ds.exists && r.sb.exists : v === 'ds' ? r.ds.exists && !r.sb.exists : !r.ds.exists);
  const testKind = (r: MapRow, k: Kind) => k === 'all' || r.kind === k;
  const n = (v: Filter) => rows.filter((r) => test(r, v) && testKind(r, kind)).length;
  const nk = (k: Kind) => rows.filter((r) => test(r, f) && testKind(r, k)).length;
  const shown = rows.filter((r) => test(r, f) && testKind(r, kind));
  const groups = groupRows(shown);
  const chip = (on: boolean, label: string, count: number, pick: () => void) => (
    <button key={label} type="button" className={`sbm-cat${on ? ' on' : ''}`} aria-pressed={on} onClick={pick}>
      {label} <span>{count}</span>
    </button>
  );
  const open = (r: MapRow) => (r.ds.exists ? `#${r.code}` : r.sb.items[0] ? `#${r.sb.items[0].url.split('#')[1]}` : null);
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
            <b>표에서 고른다.</b> 줄은 블록 → 컴포넌트(버튼 · 입력 · 내비게이션 · 피드백 · 알림 · 컨테이너 · 테이블 …) → SB에만 있는 것 순서로 묶여 있다. 사용 안내 칸의 굵은 글(용도)로 고르고, 맞지 않으면 쓰지 않을 때의 → 대신 코드로 간다. DS에 있는 것을 먼저 쓰고, SB에만 있는 것은 DS에 맞는 것이 없을 때 쓴다. 표에 없는 것은 지어내지 않고 "DS에 없음"으로 남긴다.
          </li>
          <li>
            <b>고른 것의 AI 설명글을 읽는다.</b> 표 오른쪽 위 보기를 'AI 설명글'로 바꾸면 이름마다 설명글이 나온다 ('AI 설명글 모두 복사'는 거른 것 전체). 항목은 늘 이 순서다: 용도 · 자리(블록) · DS · SB · 무엇 · 쓸 때 · 쓰지 않을 때 · 지킬 것 · 하지 말 것. 끝의 "정리 전:" 줄은 아직 안 적은 항목이다 (제한이 없다는 뜻이 아니다).
          </li>
          <li>
            <b>속성 · 상태는 DS 주소의 포털 문서에서 본다.</b> {AI_BASE}
          </li>
        </ol>
      </section>
      <div className="sbm-bar">
        <span className="sbm-filters">
          <span className="sbm-cats" role="group" aria-label="있는 곳으로 거르기">
            {chip(f === 'all', '전체', n('all'), () => setF('all'))}
            {chip(f === 'both', 'DS · SB 모두 있음', n('both'), () => setF('both'))}
            {chip(f === 'ds', 'DS에만 있음', n('ds'), () => setF('ds'))}
            {chip(f === 'sb', 'SB에만 있음', n('sb'), () => setF('sb'))}
          </span>
          <span className="sbm-sep" aria-hidden="true" />
          <span className="sbm-cats" role="group" aria-label="종류">
            {(['all', 'comp', 'block'] as const).map((k) => chip(kind === k, k === 'all' ? '모든 종류' : KIND[k], nk(k), () => setKind(k)))}
          </span>
        </span>
        <span className="sbm-actions">
          {view === 'ai' ? (
            <>
              <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText([AI_BASE, ...shown.map(aiText)].join('\n\n'), e.currentTarget)}>
                AI 설명글 모두 복사
              </button>
              <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(JSON.stringify(shown, null, 2), e.currentTarget)}>
                JSON 복사
              </button>
            </>
          ) : null}
          <span className="sbp-view sbm-view" role="tablist" aria-label="보기">
            <button type="button" role="tab" className={`sbp-view-t${view === 'table' ? ' on' : ''}`} aria-selected={view === 'table'} onClick={() => setView('table')}>
              표
            </button>
            <button type="button" role="tab" className={`sbp-view-t${view === 'ai' ? ' on' : ''}`} aria-selected={view === 'ai'} onClick={() => setView('ai')}>
              AI 설명글
            </button>
          </span>
        </span>
      </div>
      {!shown.length ? (
        <p className="note">고른 조건에 맞는 컴포넌트 · 블록이 없습니다.</p>
      ) : view === 'table' ? (
        <div className="sbm-wrap">
          <table className="sbm">
            <colgroup>
              <col className="sbm-c-name" />
              <col className="sbm-c-ds" />
              <col className="sbm-c-sb" />
              <col />
            </colgroup>
            <thead>
              <tr>
                <th>이름</th>
                <th>DS라이브러리</th>
                <th>SB라이브러리</th>
                <th>사용 안내</th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.group}>
                <tr className="sbm-grp">
                  <th colSpan={4} scope="colgroup">
                    {g.group} <span>{g.rows.length}</span>
                  </th>
                </tr>
                {g.rows.map((r) => {
                  const home = open(r);
                  return (
                    <tr key={r.code}>
                      <td className="sbm-name">
                        {home ? (
                          <a href={home} className="sbm-id">
                            {r.name}
                          </a>
                        ) : (
                          <span className="sbm-id">{r.name}</span>
                        )}
                        {r.name !== r.code ? <span className="mono sbm-code">{r.code}</span> : null}
                        {r.kind === 'comp' && r.ds.exists ? (
                          <div className="sbm-thumb" title={`${r.name} 열기`} onClick={() => home && (location.hash = home)}>
                            <CompThumb code={r.code} />
                          </div>
                        ) : null}
                      </td>
                      <td className="sbm-lib">
                        {r.ds.exists ? <b className="sbm-has on">있음</b> : <span className="sbm-has">없음</span>}
                        {r.ds.figmaKey ? (
                          <button type="button" className="sbm-key" title={`Figma 컴포넌트 키 ${r.ds.figmaKey} · 눌러서 복사`} onClick={(e) => copyText(r.ds.figmaKey!, e.currentTarget)}>
                            Figma 키 복사
                          </button>
                        ) : r.ds.exists && r.kind === 'comp' ? (
                          <span className="sbm-empty">Figma 키 없음</span>
                        ) : null}
                      </td>
                      <td className="sbm-lib">
                        {r.sb.exists ? <b className="sbm-has on">있음</b> : <span className="sbm-has">없음</span>}
                        <SbLinks items={r.sb.items} />
                      </td>
                      <td>
                        <Usage r={r} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      ) : (
        <div className="sbm-ailist">
          {groups.map((g) => (
            <section key={g.group} className="sbm-aigrp" aria-label={g.group}>
              <p className="sbm-grp-t">
                {g.group} <span>{g.rows.length}</span>
              </p>
              <div className="sbm-aigrid">
                {g.rows.map((r) => {
                  const text = aiText(r);
                  return (
                    <div key={r.code} className="sbm-aicard">
                      <pre>{secs ? text : '불러오는 중…'}</pre>
                      <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(`${AI_BASE}\n\n${text}`, e.currentTarget)}>
                        복사
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
      <p className="note">
        SB라이브러리 있음 = 이 DS를 바탕으로 SB라이브러리에 블록이 있음 (catalog/sb-ds-map.json). 사용 안내 · AI 설명글은 컴포넌트 사용 가이드 · 블록 정책 · SB 블록 스펙에서 옮겼습니다.
      </p>
    </>
  );
}
