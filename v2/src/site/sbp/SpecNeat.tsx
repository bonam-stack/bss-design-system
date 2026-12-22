import { Fragment, type ReactNode } from 'react';
import type { SbSection } from './data';
import { Badge } from '../../ds';

/**
 * SB 블록 스펙을 묶어서 보여 준다 (스펙 글은 그대로, 보여 주는 방식만 정리).
 * - 섹션을 사용 기준 · 구조 · 규칙 · 상태별 화면 · 사용 컴포넌트로 묶고(묶음 = h3, 목차에 이것만), 위에 바로가기
 * - "항목: 설명" 줄은 표, "~않는다" 규칙은 금지 표시, 긴 규칙은 첫 문장 + 세부 줄
 * - UX 사용 규칙 안의 굵은 머리 문단(State 조합 · 화면 생성 케이스)은 따로 떼어 상태별 화면으로
 * - 컴포넌트 속성 · 마크업 지시 줄은 '개발 참고'로 접는다
 * - 구조 섹션이 4개 이상이면 배치(위치 · 슬롯 · 조합) → 구성(영역 · 유형) → 동작 · 상태로 나눠 묶는다 (2026-12-22)
 * - 규칙 목록 안의 짧은 머리 줄('- 세로 탭'처럼 마침표 없는 줄 다음에 규칙이 이어지면)은 작은 소제목으로 떼고 번호를 다시 1부터
 * - '구분 | 내용' 표의 Do · Don't 줄은 컴포넌트 문서와 같은 Do / Don't 카드로
 */

type Inline = (t: string) => ReactNode[];
type Sec = { title: string; text: string; lead?: string };

export const SPEC_GROUPS = [
  ['use', '사용 기준'],
  ['place', '배치'],
  ['build', '구성'],
  ['behave', '동작 · 상태'],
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
  // 구조 섹션을 셋으로: 배치(어디에 · 무엇과 함께) → 구성(무엇으로 이뤄지나) → 동작 · 상태(어떻게 바뀌나)
  if (/위치|배치|슬롯|조합|레이아웃|폼 안에서|고정 요소|단에 올릴|단끼리/.test(t)) return 'place';
  if (/구성|구조|유형|(?:^|\s)열$|영역$/.test(t)) return 'build';
  if (/동작|상태|연동|정렬|선택|스크롤|검증|오류|저장|이탈|변경|hover|클릭|펼침|필터|전환|툴팁|표시/.test(t)) return 'behave';
  return 'build';
}
const ANATOMY: G[] = ['place', 'build', 'behave'];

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
  // 문장 속 비율(내비게이션 3 : 컨텐트 9)은 항목으로 떼지 않는다
  return k.length <= 44 && !/다[ .]/.test(k) && !/[은는이가다]$/.test(k) && !/\d$/.test(k) ? ([k, m[2]] as const) : null;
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
  let rn = 0; // 규칙 번호: 섹션 안에서 이어 세고, 소제목에서 1부터 다시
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
            rn += 1;
            return (
              <li key={i} className={neg ? 'neg' : undefined} data-n={rn}>
                {neg ? <Badge className="sbp-no" type="basic" tone="danger" label="금지" /> : null}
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
    const dd = (r: string[]) => (/^do$/i.test(r[0]) ? 'do' : /^don['’]t$/i.test(r[0]) ? 'dont' : null);
    const rs = rows.filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
    if (rs.length > 1 && rs[0][0] === '구분' && rs.slice(1).every(dd)) {
      const pick = (w: string) => rs.slice(1).filter((r) => dd(r) === w);
      out.push(
        <div key={k()} className="gd-dodont">
          {pick('do').length ? (
            <section className="gd-do">
              <h4><Badge type="basic" tone="success" label="Do" /> 이렇게 합니다</h4>
              <ul>{pick('do').map((r, i) => <li key={i}>{rich(r.slice(1).join(' · '))}</li>)}</ul>
            </section>
          ) : null}
          {pick('dont').length ? (
            <section className="gd-dont">
              <h4><Badge type="basic" tone="danger" label="Don't" /> 이건 피합니다</h4>
              <ul>{pick('dont').map((r, i) => <li key={i}>{rich(r.slice(1).join(' · '))}</li>)}</ul>
            </section>
          ) : null}
        </div>,
      );
    } else if (rows.length) {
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
  const lines = text.split('\n').map((x) => x.trim()).filter(Boolean);
  // 규칙 목록 안의 머리 줄: 짧고(24자 이하) 한글이 있고 마침표 · 쌍점이 없으며, 다음 줄이 머리 줄이 아닌 규칙일 때
  const headish = (x: string) => x.length <= 24 && /[가-힣]/.test(x) && !/[.다)]$/.test(x) && !/[:：]/.test(x);
  for (const [li, l] of lines.entries()) {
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
      const nx = lines[li + 1];
      const pv = lines[li - 1];
      if (headish(x) && !/때$/.test(x) && nx?.startsWith('- ') && !headish(nx.slice(2)) && !(pv?.startsWith('- ') && headish(pv.slice(2)))) {
        flush();
        rn = 0;
        out.push(<h5 key={k()} className="sbp-subh">{inline(x)}</h5>);
        continue;
      }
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

/** 구조 섹션이 3개 이하면 나누지 않고 한 묶음('구조')으로 */
const anatomySplit = (by: Map<G, Sec[]>) => ANATOMY.reduce((a, g) => a + by.get(g)!.length, 0) >= 4;

/** 스펙 본문. only를 주면 그 묶음만 (페이지 규칙의 섹션마다 나눠 그릴 때) — 이때는 묶음 바로가기를 두지 않는다 */
export function SpecNeat({ secs, inline, skip, only }: { secs: SbSection[]; inline: Inline; skip?: (s: SbSection) => boolean; only?: G[] }) {
  const by = new Map<G, Sec[]>(SPEC_GROUPS.map(([g]) => [g, []]));
  for (const s of secs.filter((x) => !skip?.(x)).flatMap(splitUx)) by.get(groupOf(s.title))!.push(s);
  const split = anatomySplit(by);
  if (!split) {
    by.set('build', secs.filter((x) => !skip?.(x)).flatMap(splitUx).filter((x) => ANATOMY.includes(groupOf(x.title))));
    by.set('place', []);
    by.set('behave', []);
  }
  const label = (g: G, name: string) => (g === 'build' && !split ? '구조' : name);
  const gs = SPEC_GROUPS.filter(([g]) => by.get(g)!.length && (!only || only.includes(g)));
  const go = (g: string) => document.getElementById(`sbp-g-${g}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <>
      {only ? null : (
        <nav className="sbp-gnav" aria-label="스펙 묶음 바로가기">
          {gs.map(([g, name]) => (
            <button key={g} type="button" onClick={() => go(g)}>
              {label(g, name)}
              <i>{by.get(g)!.length}</i>
            </button>
          ))}
        </nav>
      )}
      {gs.map(([g, name]) => (
        <section key={g} id={`sbp-g-${g}`} className="sbp-grp">
          <h3>
            {label(g, name)} {only && split && ANATOMY.includes(g) ? <span className="sbp-grp-n">{by.get(g)!.length}</span> : null}
          </h3>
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
