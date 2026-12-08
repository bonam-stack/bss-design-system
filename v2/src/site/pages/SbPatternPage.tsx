// SB라이브러리 › 블록 › 등록 UI 패턴 한 개 (#sbp-<패턴 id>).
// 미리보기 = DS 컴포넌트로 다시 그린 것(src/site/sbp/previews), DS라이브러리 연결 = 바탕 블록 · 쓰는 컴포넌트, 스펙 = Storyboard 원문.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { CodeLink, Head, joinNodes } from '../ui';
import * as P from '../portal/store';
import { descText, dsCode, loadDescriptions, loadMarks, loadSections, sbBase, sbPatterns, sbRoute, sbSource } from '../sbp/data';
import type { SbDescRow, SbPattern, SbSection } from '../sbp/data';
import { copy as copyText } from '../ui';
import { PREVIEWS, VARS } from '../sbp/previews';
import { SbViewer } from '../sbp/Viewer';
import type { SbMarks } from '../sbp/Viewer';

// ---------- 스펙 글: HTML은 넣지 않고 목록 · 표 · 코드 · 굵게만. 글 속 다른 SB 블록 이름은 링크로 ----------
const ID_RX = new RegExp(`\\b(${sbPatterns.map((x) => x.id).sort((a, b) => b.length - a.length).join('|')})\\b`, 'g');
function linkIds(t: string, k: number): ReactNode[] {
  return t.split(ID_RX).map((x, i) => (i % 2 ? <a key={`${k}-${i}`} href={`#${sbRoute(x)}`} className="mono">{x}</a> : x));
}
function inline(t: string): ReactNode[] {
  return t.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).flatMap<ReactNode>((x, i) =>
    x.startsWith('`') && x.endsWith('`') && x.length > 1 ? [<code key={i}>{x.slice(1, -1)}</code>] : x.startsWith('**') && x.endsWith('**') && x.length > 3 ? [<b key={i}>{x.slice(2, -2)}</b>] : linkIds(x, i),
  );
}

// ---------- 설명: 스펙의 '패턴을 사용하는 상황'과 'UX 사용 규칙'에서 뽑는다 (새로 지어 쓰지 않음) ----------
const USE = '패턴을 사용하는 상황';
const isRules = (t: string) => t.startsWith('UX 사용 규칙');
/** 다른 SB 블록 이름이 나오는 문장인가 */
const mentionsOther = (sentence: string, self: string) => [...sentence.matchAll(ID_RX)].some((m) => m[1] !== self);
function describe(id: string, secs: SbSection[]) {
  const use = secs.find((x) => x.title === USE)?.text || '';
  const keep: string[] = [];
  const related: string[] = [];
  for (const line of use.split('\n')) {
    const l = line.trim();
    if (!l || l.startsWith('|')) {
      keep.push(line);
      continue;
    }
    const pre = l.startsWith('- ') ? '- ' : '';
    const sentences = (pre ? l.slice(2) : l).split(/(?<=\.)\s+/).filter((x) => !/^패턴 이름은 /.test(x));
    const own = sentences.filter((x) => !mentionsOther(x, id));
    related.push(...sentences.filter((x) => mentionsOther(x, id)));
    if (own.length) keep.push(pre + own.join(' '));
  }
  const rules = (secs.find((x) => isRules(x.title))?.text || '').split('\n').filter((l) => l.trim().startsWith('- ')).map((l) => l.trim().slice(2));
  return { text: keep.join('\n'), related, rules };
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
      <SbBlockView id={p.id} Preview={Preview} />
      <p className="note">
        미리보기는 DS라이브러리 컴포넌트로 다시 그린 것입니다(원본: {sbSource.name}). 디스크립션은 BSS/BO 통합 디스크립션 가이드 v0.5 형식의 1차 초안이고, 번호 배지는 디스크립션 번호와 같은 요소를 가리킵니다. <span className="sbv-ai">AI 판단</span>은 스펙에 근거가 없어 AI가 정한 줄, <span className="sbv-tbd">추후 결정</span>은 (TBD) 줄이 있는 항목입니다.
      </p>

      <h2>설명</h2>
      {secs === null ? (
        <p className="note">불러오는 중…</p>
      ) : (
        <Description id={p.id} secs={secs} />
      )}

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
        secs.filter((s) => s.title !== USE).map((s, i) => (
          <div key={i} className="sbp-sec">
            {s.title ? <h3>{s.title}</h3> : null}
            {blocks(s.text)}
          </div>
        ))
      )}
    </>
  );
}

/** 미리보기(번호 배지) + 번호 · 디스크립션 (SB Studio 화면 보기와 같은 짜임) */
function SbBlockView({ id, Preview }: { id: string; Preview?: React.ComponentType }) {
  const [rows, setRows] = useState<SbDescRow[] | null | undefined>(undefined);
  const [marks, setMarks] = useState<SbMarks>({});
  useEffect(() => {
    let on = true;
    setRows(undefined);
    setMarks({});
    loadDescriptions().then((m) => on && setRows(m[id] || null));
    loadMarks().then((m) => on && setMarks((m[id] || {}) as SbMarks));
    return () => {
      on = false;
    };
  }, [id]);
  const p = sbPatterns.find((x) => x.id === id);
  return (
    <SbViewer
      key={id}
      Preview={Preview}
      name={id}
      vars={VARS[id]}
      rows={rows}
      marks={marks}
      head={
        <>
          <b>디스크립션</b>
          <span className="mono">{p?.id}</span>
        </>
      }
      onCopy={(el) => rows && copyText(descText(rows), el.closest('section, div'))}
    />
  );
}

/** 블록 설명: 언제 쓰나(스펙 원문) · 관련 블록 · 핵심 규칙 (스펙에서 뽑음) */
function Description({ id, secs }: { id: string; secs: SbSection[] }) {
  const d = describe(id, secs);
  const top = d.rules.slice(0, 5);
  return (
    <div className="sbp-sec">
      {blocks(d.text)}
      {d.related.length ? (
        <>
          <h3>관련 블록</h3>
          <ul>{d.related.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>
        </>
      ) : null}
      {top.length ? (
        <>
          <h3>핵심 규칙</h3>
          <ul>{top.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>
          {d.rules.length > top.length ? <p className="note">전체 {d.rules.length}개는 아래 스펙 › UX 사용 규칙에 있습니다.</p> : null}
        </>
      ) : null}
    </div>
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
