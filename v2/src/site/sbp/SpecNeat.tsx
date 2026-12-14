import { Fragment, type ReactNode } from 'react';
import type { SbSection } from './data';

/**
 * SB 블록 스펙을 묶어서 보여 준다 (스펙 글은 그대로, 보여 주는 방식만 정리).
 * - 섹션을 사용 기준 · 구조 · 규칙 · 상태별 화면 · 사용 컴포넌트로 묶고(묶음 = h3, 목차에 이것만), 위에 바로가기
 * - "항목: 설명" 줄은 표, "~않는다" 규칙은 금지 표시, 긴 규칙은 첫 문장 + 세부 줄
 * - UX 사용 규칙 안의 굵은 머리 문단(State 조합 · 화면 생성 케이스)은 따로 떼어 상태별 화면으로
 * - 컴포넌트 속성 · 마크업 지시 줄은 '개발 참고'로 접는다
 */

type Inline = (t: string) => ReactNode[];
type Sec = { title: string; text: string; lead?: string };

export const SPEC_GROUPS = [
  ['use', '사용 기준'],
  ['build', '구조'],
  ['rules', '규칙'],
  ['states', '상태별 화면'],
  ['parts', '사용 컴포넌트'],
] as const;
export type G = (typeof SPEC_GROUPS)[number][0];

function groupOf(t: string): G {
  if (t.includes('상황') || t.includes('사용하지 않는')) return 'use';
  if (t.includes('Component') || t.includes('아이콘') || t.includes('UI 패턴')) return 'parts';
  if (t.includes('State') || t.includes('예시') || t.includes('케이스')) return 'states';
  if (['규칙', '예외', '결과', '복귀', 'Do', '원칙', '처리', '흐름', '미저장'].some((k) => t.includes(k))) return 'rules';
  return 'build';
}

const IMPL = /data-component|`|\(컴포넌트 미정의\)|Tailwind|flex|shrink-0|w-full/;
const KV = /^([^:：()]{1,40}?(?:\([^)]*\))?)\s*[:：]\s+(.+)$/;
const NEG = /(않는다|않게 한다|않도록 한다|금지한다|안 된다)\.?\s*$/;
const STATE = /^(\d+)\.\s+([^:]{1,40}):\s*(.+)$/;
const PROP = /(?<![\w`])([A-Za-z][\w.]*:[\w./%-]+(?:\s*,\s*[A-Za-z][\w.]*:[\w./%-]+)*)/g;

const sentences = (t: string) => t.split(/(?<=다\.)\s+|(?<=\.)\s+(?=[가-힣A-Z"'(])/).filter(Boolean);
const isNeg = (x: string) => NEG.test(sentences(x)[0].replace(/\([^()]*\)\.?\s*$/, '.'));
const isKv = (x: string) => {
  const m = x.match(KV);
  if (!m) return null;
  const k = m[1].trim();
  return k.length <= 44 && !k.includes('다 ') && !/[은는이가다]$/.test(k) ? ([k, m[2]] as const) : null;
};

/** UX 사용 규칙 안의 '**머리**' 문단부터는 따로 뗀다 */
function splitUx(s: SbSection): Sec[] {
  if (!s.title.startsWith('UX 사용 규칙')) return [s];
  const at = s.text.search(/^\*\*/m);
  if (at < 0) return [s];
  const out: Sec[] = [{ title: s.title, text: s.text.slice(0, at) }];
  for (const part of s.text.slice(at).split(/^(?=\*\*)/m)) {
    if (!part.trim()) continue;
    const m = part.match(/^\*\*(.+?)\*\*\s*[—-]?\s*/);
    const rest = m ? part.slice(m[0].length) : part;
    const nl = rest.indexOf('\n');
    out.push({ title: m ? m[1] : '기타', lead: nl < 0 ? rest : rest.slice(0, nl), text: nl < 0 ? '' : rest.slice(nl + 1) });
  }
  return out;
}

function Body({ text, inline }: { text: string; inline: Inline }) {
  // 속성 값(size:medium …)은 작은 회색 코드로
  const rich = (t: string): ReactNode[] =>
    t.split(/(`[^`]+`)/).flatMap((seg, i) =>
      seg.startsWith('`')
        ? inline(seg).map((n, j) => <Fragment key={`${i}-${j}`}>{n}</Fragment>)
        : seg.split(PROP).map((x, j) => (j % 2 ? <code key={`${i}-${j}`} className="sbp-prop">{x}</code> : <Fragment key={`${i}-${j}`}>{inline(x)}</Fragment>)),
    );
  const out: ReactNode[] = [];
  const impl: string[] = [];
  let rules: string[] = [];
  let kv: (readonly [string, string])[] = [];
  let st: string[][] = [];
  let rows: string[][] = [];
  let para: string[] = [];
  const k = () => out.length;
  const flush = () => {
    if (kv.length)
      out.push(
        <div key={k()} className="table-wrap">
          <table className="data sbp-kv">
            <tbody>
              {kv.map(([a, b], i) => (
                <tr key={i}>
                  <th>{rich(a)}</th>
                  <td>{rich(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    if (rules.length)
      out.push(
        <ul key={k()} className="sbp-rules">
          {rules.map((x, i) => {
            const neg = isNeg(x);
            const ss = sentences(x);
            return (
              <li key={i} className={neg ? 'neg' : undefined}>
                {neg ? <span className="sbp-no">금지</span> : null}
                <div>
                  {x.length > 150 && ss.length > 1 ? (
                    <>
                      <span className="sbp-lead">{rich(ss[0])}</span>
                      <ul>{ss.slice(1).map((s, j) => <li key={j}>{rich(s)}</li>)}</ul>
                    </>
                  ) : (
                    rich(x)
                  )}
                </div>
              </li>
            );
          })}
        </ul>,
      );
    if (st.length)
      out.push(
        <div key={k()} className="table-wrap">
          <table className="data sbp-st">
            <thead>
              <tr>
                <th>번호</th>
                <th>상태</th>
                <th>구성</th>
              </tr>
            </thead>
            <tbody>
              {st.map(([n, a, b], i) => (
                <tr key={i}>
                  <td className="n">{n}</td>
                  <td className="k">{rich(a)}</td>
                  <td>{rich(b)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    if (rows.length) {
      const rs = rows.filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
      out.push(
        <div key={k()} className="table-wrap">
          <table className="data sbp-table">
            <thead>
              <tr>{rs[0].map((c, i) => <th key={i}>{rich(c)}</th>)}</tr>
            </thead>
            <tbody>
              {rs.slice(1).map((r, i) => (
                <tr key={i}>{r.map((c, j) => <td key={j}>{rich(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    }
    if (para.length) out.push(<p key={k()}>{rich(para.join(' '))}</p>);
    rules = [];
    kv = [];
    st = [];
    rows = [];
    para = [];
  };
  for (const raw of text.split('\n')) {
    const l = raw.trim();
    if (!l) continue;
    if (l.startsWith('| ') && l.endsWith('|')) {
      if (!rows.length) flush();
      rows.push(l.slice(1, -1).split('|').map((c) => c.trim()));
      continue;
    }
    if (rows.length) flush();
    const head = l.match(/^\*\*(.+?)\*\*\s*[—-]\s*(.*)$/);
    if (head) {
      flush();
      out.push(<h5 key={k()}>{inline(head[1])}</h5>);
      if (head[2]) out.push(<p key={k()} className="note">{rich(head[2])}</p>);
      continue;
    }
    if (l.startsWith('- ')) {
      const x = l.slice(2);
      if (IMPL.test(x)) {
        impl.push(x);
        continue;
      }
      const pair = isKv(x);
      if (pair) {
        if (rules.length) flush();
        kv.push(pair);
        continue;
      }
      if (kv.length) flush();
      rules.push(x);
      continue;
    }
    const s = l.match(STATE);
    if (s) {
      if (rules.length || kv.length) flush();
      st.push([s[1], s[2], s[3]]);
      continue;
    }
    if (st.length || rules.length || kv.length) flush();
    para.push(l);
  }
  flush();
  if (impl.length)
    out.push(
      <details key={k()} className="sbp-impl">
        <summary>
          개발 참고 {impl.length}개 <span>컴포넌트 속성 · 마크업 지시</span>
        </summary>
        <ul>{impl.map((x, i) => <li key={i}>{rich(x)}</li>)}</ul>
      </details>,
    );
  return <>{out}</>;
}

/** 스펙 묶음별 글 수 (페이지가 섹션을 둘지 정할 때) */
export function specCount(secs: SbSection[], skip?: (s: SbSection) => boolean) {
  const n = Object.fromEntries(SPEC_GROUPS.map(([g]) => [g, 0])) as Record<G, number>;
  for (const s of secs.filter((x) => !skip?.(x)).flatMap(splitUx)) n[groupOf(s.title)]++;
  return n;
}

/** 스펙 본문. only를 주면 그 묶음만 (페이지 규칙의 섹션마다 나눠 그릴 때) — 이때는 묶음 바로가기를 두지 않는다 */
export function SpecNeat({ secs, inline, skip, only }: { secs: SbSection[]; inline: Inline; skip?: (s: SbSection) => boolean; only?: G[] }) {
  const by = new Map<G, Sec[]>(SPEC_GROUPS.map(([g]) => [g, []]));
  for (const s of secs.filter((x) => !skip?.(x)).flatMap(splitUx)) by.get(groupOf(s.title))!.push(s);
  const gs = SPEC_GROUPS.filter(([g]) => by.get(g)!.length && (!only || only.includes(g)));
  const go = (g: string) => document.getElementById(`sbp-g-${g}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <>
      {only ? null : (
        <nav className="sbp-gnav" aria-label="스펙 묶음 바로가기">
          {gs.map(([g, name]) => (
            <button key={g} type="button" onClick={() => go(g)}>
              {name}
              <i>{by.get(g)!.length}</i>
            </button>
          ))}
        </nav>
      )}
      {gs.map(([g, name]) => (
        <section key={g} id={`sbp-g-${g}`} className="sbp-grp">
          <h3>{name}</h3>
          {by.get(g)!.map((s, i) => (
            <div key={i} className="sbp-sec">
              {s.title ? <h4>{inline(s.title)}</h4> : null}
              {s.lead ? <p className="note">{inline(s.lead)}</p> : null}
              <Body text={s.text} inline={inline} />
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
