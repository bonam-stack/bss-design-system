// SB라이브러리 › 블록 › 매핑표 (#sb-map): 등록 UI 패턴(SB 블록)마다 DS라이브러리 · SB라이브러리 Figma 컴포넌트 키와 AI가 읽을 설명글을 한 줄로.
// DS 키 = components/<key>/component.json의 figma.componentKey. SB 블록 Figma 키는 아직 저장소에 없다(SB 라이브러리 Figma 파일 연결 전).
import { useEffect, useMemo, useState } from 'react';
import { Head, copy as copyText } from '../ui';
import * as P from '../portal/store';
import { componentByKey } from '../data';
import { dsCode, loadSections, sbBase, sbCategories, sbPatterns, sbRoute, sbSource } from '../sbp/data';
import type { SbPattern, SbSection } from '../sbp/data';
import { PREVIEWS } from '../sbp/previews';
import { CaseCtx } from '../sbp/kit';

/** SB 블록 Figma 컴포넌트 키 (SB 라이브러리 Figma 파일을 연결하면 채운다) */
const SB_KEYS: Record<string, string> = {};

interface DsRef {
  /** Storyboard 컴포넌트 이름 */
  sb: string;
  /** DS 카탈로그 코드 (c-…) · 없으면 null */
  code: string | null;
  name: string;
  key: string | null;
}
const dsRefs = (p: SbPattern): DsRef[] => {
  const seen = new Set<string>();
  const out: DsRef[] = [];
  for (const c of p.components) {
    const code = dsCode(c);
    const it = code ? P.item(code) : null;
    const k = it ? it.code : c;
    if (seen.has(k)) continue;
    seen.add(k);
    const comp = it && it.code.startsWith('c-') ? componentByKey(it.code.slice(2)) : null;
    out.push({ sb: c, code: it ? it.code : null, name: it ? it.name : c, key: comp?.data.figma?.componentKey || null });
  }
  return out;
};

/** 스펙 'UX 사용 규칙'의 항목 */
const rulesOf = (secs: SbSection[] | undefined) =>
  (secs?.find((s) => s.title.startsWith('UX 사용 규칙'))?.text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('- '))
    .map((l) => l.slice(2).replace(/\*\*|`/g, ''));

/** AI가 읽는 설명글: 한 블록을 이 글만으로 고르고 조립할 수 있게 (이름 · 쓰는 상황 · 바탕 DS · DS 컴포넌트와 키 · 하위 블록 · 규칙) */
function aiText(p: SbPattern, refs: DsRef[], secs: SbSection[] | undefined) {
  const base = sbBase(p.id);
  const baseIt = base ? P.item(base) : null;
  const L = [
    `[SB 블록] ${[p.id, p.kind, p.category].filter(Boolean).join(' · ')}`,
    `용도: ${p.summary}`,
    `SB 라이브러리 Figma 컴포넌트 키: ${SB_KEYS[p.id] || '미등록'}`,
    `바탕 DS: ${baseIt ? `${baseIt.name} (${baseIt.code})` : '없음'}`,
    `DS 컴포넌트: ${refs.length ? refs.map((r) => (r.code ? `${r.name} (${r.code}${r.key ? `, Figma 키 ${r.key}` : ''})` : `${r.sb} (DS에 없음)`)).join(' · ') : '없음 (하위 SB 블록을 조합)'}`,
  ];
  if (p.subpatterns.length) L.push(`하위 SB 블록: ${p.subpatterns.join(' · ')}`);
  const rules = rulesOf(secs);
  if (rules.length) L.push('규칙:', ...rules.map((r) => `- ${r}`));
  if (p.keywords.length) L.push(`키워드: ${p.keywords.join(' · ')}`);
  return L.join('\n');
}

const noCases = { one: true, sel: 0, setCaps: () => {} };

type SortKey = 'n' | 'id' | 'category' | 'ds';

export function SbMapPage() {
  const [secs, setSecs] = useState<Record<string, SbSection[]> | null>(null);
  useEffect(() => {
    let on = true;
    loadSections().then((m) => on && setSecs(m));
    return () => {
      on = false;
    };
  }, []);
  const [cat, setCat] = useState<string | null>(null);
  const [sort, setSort] = useState<[SortKey, 1 | -1]>(['n', 1]);
  const rows = useMemo(() => sbPatterns.map((p) => ({ p, refs: dsRefs(p) })), []);
  const shown = useMemo(() => {
    const val = (r: (typeof rows)[number]) => (sort[0] === 'ds' ? String(r.refs.length).padStart(3, '0') : r.p[sort[0]]);
    return rows.filter((r) => !cat || r.p.category === cat).sort((a, b) => val(a).localeCompare(val(b), 'ko') * sort[1]);
  }, [rows, cat, sort]);
  const th = (k: SortKey, label: string) => (
    <button type="button" className="sbm-sort" aria-label={`${label} 정렬`} onClick={() => setSort(([s, d]) => [k, s === k ? (-d as 1 | -1) : 1])}>
      {label}
      <span aria-hidden="true">{sort[0] === k ? (sort[1] === 1 ? '▲' : '▼') : '↕'}</span>
    </button>
  );
  const all = () => shown.map((r) => aiText(r.p, r.refs, secs?.[r.p.id])).join('\n\n');
  const json = () =>
    JSON.stringify(
      shown.map(({ p, refs }) => ({
        id: p.id,
        kind: p.kind,
        category: p.category,
        summary: p.summary,
        sbFigmaComponentKey: SB_KEYS[p.id] || null,
        dsBase: sbBase(p.id),
        dsComponents: refs.map((r) => ({ storyboard: r.sb, code: r.code, name: r.name, figmaComponentKey: r.key })),
        subBlocks: p.subpatterns,
        rules: rulesOf(secs?.[p.id]),
        keywords: p.keywords,
      })),
      null,
      2,
    );
  const noKey = rows.filter((r) => !SB_KEYS[r.p.id]).length;
  return (
    <>
      <Head eyebrow="SB라이브러리 · 블록" title="매핑표" lead="SB 블록마다 DS라이브러리 · SB라이브러리 Figma 컴포넌트 키와, AI가 읽고 블록을 고를 때 쓰는 설명글을 한 줄로 모았습니다." />
      {noKey ? (
        <p className="sbp-nods">
          <b>SB 키 미등록 {noKey}개</b>
          <span className="note">SB 라이브러리 Figma 파일을 연결하면 SB 블록 컴포넌트 키를 채웁니다</span>
        </p>
      ) : null}
      <div className="sbm-bar">
        <span className="sbm-cats" role="group" aria-label="분류 고르기">
          <button type="button" className={`sbm-cat${cat ? '' : ' on'}`} aria-pressed={!cat} onClick={() => setCat(null)}>
            전체 <span>{rows.length}</span>
          </button>
          {sbCategories.map((c) => (
            <button key={c} type="button" className={`sbm-cat${cat === c ? ' on' : ''}`} aria-pressed={cat === c} onClick={() => setCat(cat === c ? null : c)}>
              {c} <span>{rows.filter((r) => r.p.category === c).length}</span>
            </button>
          ))}
        </span>
        <span className="sbm-actions">
          <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(all(), e.currentTarget)}>
            설명글 모두 복사
          </button>
          <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(json(), e.currentTarget)}>
            JSON 복사
          </button>
        </span>
      </div>
      <div className="sbm-wrap">
        <table className="sbm">
          <thead>
            <tr>
              <th className="sbm-pv">미리보기</th>
              <th>{th('id', '블록명')}</th>
              <th>{th('category', '분류')}</th>
              <th>SB라이브러리 (Figma 컴포넌트 키)</th>
              <th>{th('ds', 'DS라이브러리 (Figma 컴포넌트 키)')}</th>
              <th className="sbm-ai">AI 설명글</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ p, refs }) => {
              const Preview = PREVIEWS[p.id];
              const base = sbBase(p.id);
              const baseIt = base ? P.item(base) : null;
              const text = aiText(p, refs, secs?.[p.id]);
              return (
                <tr key={p.id}>
                  <td className="sbm-pv">
                    <div className="sbm-thumb" title={`${p.id} 열기`} onClick={() => (location.hash = sbRoute(p.id))}>
                      <span className="sbm-tag">{p.category}</span>
                      <span className="sbm-zoom" aria-hidden="true">
                        <CaseCtx.Provider value={noCases}>{Preview ? <Preview /> : <span className="note">미리보기 준비 중</span>}</CaseCtx.Provider>
                      </span>
                    </div>
                  </td>
                  <td>
                    <a href={`#${sbRoute(p.id)}`} className="mono sbm-id">
                      {p.id}
                    </a>
                    <span className="sbm-sum">{p.summary}</span>
                  </td>
                  <td className="sbm-nowrap">{p.category}</td>
                  <td>
                    {SB_KEYS[p.id] ? (
                      <button type="button" className="sbm-key" title="눌러서 복사" onClick={(e) => copyText(SB_KEYS[p.id], e.currentTarget)}>
                        {SB_KEYS[p.id]}
                      </button>
                    ) : (
                      <span className="sbm-empty">키 미등록</span>
                    )}
                  </td>
                  <td>
                    <ul className="sbm-ds">
                      {baseIt ? (
                        <li>
                          <span className="sbm-role">바탕</span>
                          <a href={`#${baseIt.code}`}>{baseIt.name}</a>
                          <span className="sbm-empty">키 없음 (블록)</span>
                        </li>
                      ) : null}
                      {refs.map((r) => (
                        <li key={r.sb}>
                          {r.code ? <a href={`#${r.code}`}>{r.name}</a> : <span className="sbp-ds--none">{r.sb} · DS에 없음</span>}
                          {r.key ? (
                            <button type="button" className="sbm-key" title="눌러서 복사" onClick={(e) => copyText(r.key!, e.currentTarget)}>
                              {r.key}
                            </button>
                          ) : r.code ? (
                            <span className="sbm-empty">키 없음</span>
                          ) : null}
                        </li>
                      ))}
                      {!refs.length && !baseIt ? <li className="sbm-empty">없음 (하위 SB 블록을 조합)</li> : null}
                    </ul>
                  </td>
                  <td className="sbm-ai">
                    <pre>{secs ? text : '불러오는 중…'}</pre>
                    <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(text, e.currentTarget)}>
                      복사
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="note">미리보기는 첫 번째 케이스만 줄여 보여 줍니다. 원본: {sbSource.name}</p>
    </>
  );
}
