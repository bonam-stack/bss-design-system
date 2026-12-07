// Storyboard 디자인 시스템 › 등록된 UI 패턴 (catalog/ui-patterns.json · scripts/import_ui_patterns.py).
// 포털 블록 · 컴포넌트 = 묶음, 패턴 = 그 안의 변형. 블록 · 컴포넌트 문서 안 "UI 패턴" 섹션에서 고르고 읽는다.
// 목록은 바로 읽고, 본문(구조 · 슬롯 · 규칙)은 섹션을 열 때 불러온다 (ui-patterns-full.json).
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import indexJson from '../../../catalog/ui-patterns.json';
import * as P from '../portal/store';

export interface UiPatternMeta {
  id: string;
  n: string;
  kind: string;
  category: string;
  summary: string;
  subpatterns: string[];
  components: string[];
  keywords: string[];
  host: string;
  ruleCount: number;
}
interface UiPatternFull extends UiPatternMeta {
  sections: { title: string; text: string }[];
  rules: { id: string; text: string }[];
}

const index = indexJson as { source: { name: string; count: number; imported: string }; patterns: UiPatternMeta[] };
export const uiPatterns = index.patterns;
export const uiPatternSource = index.source;
export const uiPatternsOf = (host: string) => uiPatterns.filter((p) => p.host === host);
export const uiPattern = (id: string) => uiPatterns.find((p) => p.id === id) || null;

let full: Promise<UiPatternFull[]> | null = null;
const loadFull = () => (full ??= import('../../../catalog/ui-patterns-full.json').then((m) => (m.default as { patterns: UiPatternFull[] }).patterns));

/** 다른 문서의 패턴으로 넘어갈 때 그 문서에서 고를 패턴 (한 번 읽으면 지운다) */
const PICK = 'bss-ds-v2.ui-pattern';
const takePick = (host: string) => {
  try {
    const id = sessionStorage.getItem(PICK);
    if (!id || uiPattern(id)?.host !== host) return null;
    sessionStorage.removeItem(PICK);
    return id;
  } catch {
    return null;
  }
};

// ---------- 글 그리기: HTML은 그대로 넣지 않고 목록 · 코드 · 굵게만 ----------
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
          <table className="data uip-table">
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

const isRules = (title: string) => title.startsWith('UX 사용 규칙');
const compCode = (name: string) => P.itemByKey(name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase())?.code || null;

/** 블록 · 컴포넌트 문서 안 "UI 패턴" 섹션 */
export function UiPatterns({ host, heading = 'h2' }: { host: string; heading?: 'h2' | 'h3' }) {
  const list = uiPatternsOf(host);
  const [cur, setCur] = useState<string>(() => takePick(host) || list[0]?.id || '');
  const [data, setData] = useState<UiPatternFull | null>(null);
  useEffect(() => {
    let on = true;
    setData(null);
    if (cur) loadFull().then((L) => on && setData(L.find((p) => p.id === cur) || null));
    return () => {
      on = false;
    };
  }, [cur]);
  if (!list.length) return null;
  const meta = uiPattern(cur) || list[0];
  const H = heading;
  const go = (id: string) => {
    const p = uiPattern(id);
    if (!p) return null;
    if (p.host === host)
      return (
        <button type="button" className="uip-link" onClick={() => setCur(id)}>
          {id}
        </button>
      );
    return (
      <a
        className="uip-link"
        href={`#${p.host}`}
        onClick={() => {
          try {
            sessionStorage.setItem(PICK, id);
          } catch {}
        }}
      >
        {id}
      </a>
    );
  };
  return (
    <section className="uip" aria-labelledby="ui-patterns">
      <H id="ui-patterns">
        UI 패턴 <span className="count">{list.length}</span>
      </H>
      <p className="note">
        {uiPatternSource.name}입니다. 화면을 만들 때 따로 지정하지 않아도 기본으로 적용되며, 이 문서의 변형으로 묶었습니다. 규칙은 <code>UIP-패턴-번호</code>로 목업 · 검수에서 가리킵니다.
      </p>
      <div className="uip-tabs" role="tablist" aria-label="UI 패턴">
        {list.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={p.id === meta.id} onClick={() => setCur(p.id)}>
            <code>{p.id}</code>
            {p.kind ? <span className="uip-kind">{p.kind}</span> : null}
          </button>
        ))}
      </div>
      <div className="uip-body" role="tabpanel">
        <p className="uip-sum">{meta.summary}</p>
        <dl className="kv uip-kv">
          {meta.subpatterns.length ? (
            <>
              <dt>하위 패턴</dt>
              <dd className="uip-flow">{meta.subpatterns.map((s, i) => [i ? <span key={`a${i}`} aria-hidden="true"> → </span> : null, <span key={s}>{go(s) || <code>{s}</code>}</span>])}</dd>
            </>
          ) : null}
          {meta.components.length ? (
            <>
              <dt>쓰는 컴포넌트</dt>
              <dd className="uip-chips">
                {meta.components.map((c) => {
                  const code = compCode(c);
                  return code ? (
                    <a key={c} className="kv-chip" href={`#${code}`}>
                      {c}
                    </a>
                  ) : (
                    <span key={c} className="kv-chip">
                      {c}
                    </span>
                  );
                })}
              </dd>
            </>
          ) : null}
          {meta.keywords.length ? (
            <>
              <dt>키워드</dt>
              <dd>{meta.keywords.join(' · ')}</dd>
            </>
          ) : null}
          <dt>분류</dt>
          <dd>
            {meta.category} · {meta.n}번
          </dd>
        </dl>
        {!data ? (
          <p className="note">불러오는 중…</p>
        ) : (
          <>
            {data.rules.length ? (
              <details className="uip-sec" open>
                <summary>UX 사용 규칙 {data.rules.length}</summary>
                <ul className="uip-rules">
                  {data.rules.map((r) => (
                    <li key={r.id}>
                      <code className="uip-rid">{r.id}</code> {inline(r.text)}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
            {data.sections
              .filter((s) => !isRules(s.title) && s.text.trim())
              .map((s, i) => (
                <details key={i} className="uip-sec" open={i === 0}>
                  <summary>{s.title || '패턴을 사용하는 상황'}</summary>
                  <div className="uip-text">{blocks(s.text)}</div>
                </details>
              ))}
          </>
        )}
      </div>
    </section>
  );
}
