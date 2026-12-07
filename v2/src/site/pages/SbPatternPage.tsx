// SB라이브러리 › 블록 › 등록 UI 패턴 한 개 (#sbp-<패턴 id>).
// 미리보기 = DS 컴포넌트로 다시 그린 것(src/site/sbp/previews), DS라이브러리 연결 = 바탕 블록 · 쓰는 컴포넌트, 스펙 = Storyboard 원문.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { CodeLink, Head, joinNodes } from '../ui';
import * as P from '../portal/store';
import { dsCode, loadSections, sbBase, sbPatterns, sbRoute, sbSource } from '../sbp/data';
import type { SbPattern, SbSection } from '../sbp/data';
import { PREVIEWS } from '../sbp/previews';

// ---------- 스펙 글: HTML은 넣지 않고 목록 · 표 · 코드 · 굵게만 ----------
function inline(t: string): ReactNode[] {
  return t.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((x, i) =>
    x.startsWith('`') && x.endsWith('`') && x.length > 1 ? <code key={i}>{x.slice(1, -1)}</code> : x.startsWith('**') && x.endsWith('**') && x.length > 3 ? <b key={i}>{x.slice(2, -2)}</b> : x,
  );
}
function blocks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  let rows: string[][] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={out.length}>{list.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>);
    if (para.length) out.push(<p key={out.length}>{inline(para.join(' '))}</p>);
    if (rows.length)
      out.push(
        <div key={out.length} className="table-wrap">
          <table className="data sbp-table">
            <thead>
              <tr>{rows[0].map((c, i) => <th key={i}>{inline(c)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.slice(1).map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    list = [];
    para = [];
    rows = [];
  };
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    if (!l) {
      flush();
      continue;
    }
    if (l.startsWith('| ') && l.endsWith('|')) {
      if (list.length || para.length) flush();
      rows.push(l.slice(1, -1).split('|').map((c) => c.trim()));
      continue;
    }
    if (rows.length) flush();
    if (l.startsWith('- ')) {
      if (para.length) flush();
      list.push(l.slice(2));
    } else {
      if (list.length) flush();
      para.push(l);
    }
  }
  flush();
  return out;
}

/** 다른 SB 블록 이름 (있으면 링크) */
function SbLink({ id }: { id: string }) {
  const base = id.replace(/\s*\(.*$/, '');
  const p = sbPatterns.find((x) => x.id === base);
  return p ? <a href={`#${sbRoute(p.id)}`} className="mono">{id}</a> : <span className="mono">{id}</span>;
}

/** DS 컴포넌트 이름 → 링크 (DS에 없으면 표시) */
function DsComp({ name }: { name: string }) {
  const code = dsCode(name);
  const it = code ? P.item(code) : null;
  return it ? (
    <a href={`#${it.code}`} className="sbp-ds">
      {it.name}
    </a>
  ) : (
    <span className="sbp-ds sbp-ds--none" title="DS라이브러리에 아직 없는 컴포넌트">
      {name} · DS에 없음
    </span>
  );
}

export function SbPatternPage({ p }: { p: SbPattern }) {
  const [secs, setSecs] = useState<SbSection[] | null>(null);
  useEffect(() => {
    let on = true;
    setSecs(null);
    loadSections().then((m) => on && setSecs(m[p.id] || []));
    return () => {
      on = false;
    };
  }, [p.id]);
  const Preview = PREVIEWS[p.id];
  const base = sbBase(p.id);
  // 같은 DS 컴포넌트로 이어지는 이름(gridCell · itemGridCellText …)은 한 번만
  const comps = p.components.filter((c, i) => { const k = dsCode(c) ?? c; return p.components.findIndex((x) => (dsCode(x) ?? x) === k) === i; });
  return (
    <>
      <Head eyebrow={`SB라이브러리 · 블록 · 등록 UI 패턴 · ${p.category}`} title={p.id} lead={p.summary} />
      <div className="sbp-preview">{Preview ? <Preview /> : <p className="note">미리보기 준비 중</p>}</div>
      <p className="note">미리보기는 DS라이브러리 컴포넌트로 다시 그린 것입니다. 원본: {sbSource.name}</p>

      <h2>DS라이브러리 연결</h2>
      <dl className="kv">
        <dt>바탕 DS</dt>
        <dd>{base ? <CodeLink code={base} /> : '없음 (DS라이브러리에 맞는 블록이 아직 없음)'}</dd>
        <dt>쓰는 DS 컴포넌트</dt>
        <dd>{comps.length ? <span className="sbp-chips">{comps.map((c) => <DsComp key={c} name={c} />)}</span> : '없음 (다른 SB 블록을 조합)'}</dd>
        {p.subpatterns.length ? (
          <>
            <dt>안에 넣는 SB 블록</dt>
            <dd>{joinNodes(p.subpatterns.map((s) => <SbLink key={s} id={s} />), ' → ')}</dd>
          </>
        ) : null}
        {p.keywords.length ? (
          <>
            <dt>키워드</dt>
            <dd>{p.keywords.join(' · ')}</dd>
          </>
        ) : null}
      </dl>

      <h2>스펙</h2>
      {secs === null ? (
        <p className="note">불러오는 중…</p>
      ) : (
        secs.map((s, i) => (
          <div key={i} className="sbp-sec">
            {s.title ? <h3>{s.title}</h3> : null}
            {blocks(s.text)}
          </div>
        ))
      )}
    </>
  );
}

/** DS 컴포넌트 · 블록 문서의 Usage 안: 이 코드를 쓰는 SB 블록 */
export function SbUsedBy({ list }: { list: SbPattern[] }) {
  if (!list.length) return null;
  return (
    <>
      <h3>쓰는 SB 블록</h3>
      <p className="chips">{joinNodes(list.map((x) => <a key={x.id} href={`#${sbRoute(x.id)}`} className="mono">{x.id}</a>), ' · ')}</p>
    </>
  );
}
