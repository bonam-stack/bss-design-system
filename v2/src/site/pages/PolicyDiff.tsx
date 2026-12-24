// 컴포넌트가 정책과 다른 곳 (catalog/ds-policy-check.json) — 확인용으로 표시만 하고 코드는 고치지 않는다 (12-24 사용자 '정책이랑 다른건 표시해죠').
// 항목마다 디스크립션 번호(nums)를 달아 디스크립션 창의 그 번호 · Guidelines 기준 표의 그 정책 코드에도 표시한다 ('디스크랩션에 번호까지 체크되어야하고').
// SB 블록의 'DS · UX 패턴과 다른 점'과 같은 모양. 인용 원문 확인 scripts/check/dspolicy.mjs
import type { ReactNode } from 'react';
import data from '../../../catalog/ds-policy-check.json';
import { Badge, Button } from '../../ds';
import { guideDoc, guideRoute, guideRules } from '../guide';
import * as P from '../portal/store';

export interface PdRef {
  /** 지금 동작: fact(글) · code(v2/src/ds 아래 파일) · comp(component.json + guide.json) / 정책: policy(UX-<KEY>-NN) · rule(UX 패턴 가이드 권장 · 금지 판정 코드) · ux(가이드 문서) */
  kind: 'fact' | 'code' | 'comp' | 'policy' | 'rule' | 'ux';
  code?: string;
  quote?: string;
  text?: string;
}
export interface PdItem {
  level: 'conflict' | 'check';
  topic: string;
  /** 다른 점이 있는 디스크립션 번호 */
  nums: string[];
  impl: PdRef[];
  policy: PdRef[];
  why: string;
  hint?: string;
}
const all = (data as unknown as { components: Record<string, { checked: string; items: PdItem[] }> }).components;
export const policyDiff = (k: string) => all[k] || null;

export const PD_ID = 'policy-diff';
const PD_LEVEL = {
  conflict: { label: '충돌', tone: 'danger', desc: '지금 컴포넌트로는 정책대로 만들 수 없음' },
  check: { label: '확인', tone: 'warning', desc: '해석이 갈리거나 기본값이 정책과 다름 · 정해야 함' },
} as const;
const itemId = (i: number) => `pd-${i + 1}`;
const smooth = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 본문의 그 칸으로 (항목은 포커스까지 옮겨 키보드로 이어 읽게) */
const goTo = (id: string, focus = false) => {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: smooth() ? 'smooth' : 'auto', block: 'start' });
  if (focus) el.focus({ preventScroll: true });
};
const pick = (n: string) => window.dispatchEvent(new CustomEvent<string>('sbp-pick', { detail: n }));
const count = (k: string) => {
  const d = policyDiff(k);
  return d ? { d, conflict: d.items.filter((x) => x.level === 'conflict').length, check: d.items.filter((x) => x.level === 'check').length } : null;
};

/** 머리 정보 줄의 '정책과 다른 점' 칸: 충돌 · 확인 수와 아래 목록으로 가기 */
export function PolicyFact({ k }: { k: string }) {
  const n = count(k);
  const none = (t: string) => <span className="bk-none">{t}</span>;
  return (
    <div className="bk-fact" title={n ? `컴포넌트가 정책(컴포넌트 정책 · UX 패턴 가이드)과 다른 곳 · 확인용 표시 · 점검 ${n.d.checked}` : undefined}>
      <dt>정책과 다른 점</dt>
      <dd>
        {!n ? (
          none('점검 전')
        ) : !n.d.items.length ? (
          none('없음')
        ) : (
          <>
            {n.conflict ? <Badge type="basic" tone="danger" label={`충돌 ${n.conflict}`} /> : null}
            {n.check ? <Badge type="basic" tone="warning" label={`확인 ${n.check}`} /> : null}
            <Button className="bk-go" type="text" appearance="accent" size="medium" label="보기" showTrailingIcon trailingIcon="line/chevron-down" onClick={() => goTo(PD_ID)} />
          </>
        )}
      </dd>
    </div>
  );
}

/** 정책 코드(UX-<KEY>-NN)의 컴포넌트 키 */
const keyOfCode = (code: string) => /^UX-(.+)-\d+$/.exec(code)?.[1].toLowerCase() || '';

function RefSrc({ r, k }: { r: PdRef; k: string }) {
  const code = r.code || '';
  if (r.kind === 'code') return <span className="mono">코드 {code.split('/').pop()}</span>;
  if (r.kind === 'comp') return <>{code === k ? '이 컴포넌트' : P.item(`c-${code}`)?.name || code} Figma 스펙</>;
  if (r.kind === 'policy') {
    const owner = keyOfCode(code);
    if (owner === k)
      return (
        <>
          <button type="button" className="lnk mono" onClick={() => goTo(`pol-${code}`)}>{code}</button> 이 컴포넌트 정책
        </>
      );
    const it = P.item(`c-${owner}`);
    return (
      <>
        <span className="mono">{code}</span> {it ? <a href={`#${it.code}`}>{it.name}</a> : owner} 정책
      </>
    );
  }
  const doc = r.kind === 'rule' ? guideRules.find((x) => x.id === code)?.doc || '' : code;
  const g = guideDoc(doc);
  return (
    <>
      {r.kind === 'rule' ? <span className="mono">{code} </span> : null}
      {g ? <a href={`#${guideRoute(doc)}`}>{g.title}</a> : doc} · UX 패턴 가이드
    </>
  );
}

function Refs({ list, k }: { list: PdRef[]; k: string }) {
  return (
    <ul className="sbd-refs">
      {list.map((r, i) => (
        <li key={i}>
          {r.kind === 'fact' ? <span>{r.text}</span> : r.kind === 'code' ? <code className="pd-code">{r.quote}</code> : <q>{r.quote}</q>}
          {r.kind === 'fact' ? null : (
            <span className="sbd-src">
              <RefSrc r={r} k={k} />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** 디스크립션 번호 단추: 누르면 디스크립션 창을 열어 그 번호로 */
function NumChips({ nums, titles }: { nums: string[]; titles: Record<string, string> }) {
  return (
    <span className="pd-nums">
      {nums.map((n) => {
        const t = titles[n] || '';
        const ko = n === '1' ? '컴포넌트 전체' : t.includes(' · ') ? t.slice(0, t.lastIndexOf(' · ')) : t;
        return (
          <button key={n} type="button" className="pd-num" title={`디스크립션 ${n} 보기${t ? ` · ${t}` : ''}`} onClick={() => pick(n)}>
            <b>{n}</b>
            {ko ? <span>{ko}</span> : null}
          </button>
        );
      })}
    </span>
  );
}

/** 04 개발 정보 › 정책과 다른 점 */
export function PolicyDiffs({ k, titles }: { k: string; titles: Record<string, string> }) {
  const n = count(k);
  if (!n) return null;
  if (!n.d.items.length)
    return (
      <>
        <h3 id={PD_ID}>정책과 다른 점</h3>
        <p className="note sbd-lead">점검 결과 컴포넌트 정책 · UX 패턴 가이드와 다른 점이 없습니다. 점검 {n.d.checked}</p>
      </>
    );
  return (
    <>
      <h3 id={PD_ID}>정책과 다른 점</h3>
      <p className="note sbd-lead">
        지금 컴포넌트(코드 · Figma 스펙)가 컴포넌트 정책 · UX 패턴 가이드와 다르게 동작하는 곳입니다. 확인용 표시이며 코드는 고치지 않았습니다. 디스크립션은 지금 동작대로 쓰고, 그 번호에 '정책과 다름'을 붙였습니다. 인용은 원문 그대로이고, 원문이 바뀌면 검사가 다시 점검하라고 알립니다.
        <br />
        {(['conflict', 'check'] as const).map((l) =>
          n[l] ? (
            <span key={l} className="sbd-legend">
              <Badge type="basic" tone={PD_LEVEL[l].tone} label={`${PD_LEVEL[l].label} ${n[l]}`} /> {PD_LEVEL[l].desc}
            </span>
          ) : null,
        )}
        <span className="sbd-legend">점검 {n.d.checked}</span>
      </p>
      <ul className="sbd-list">
        {n.d.items.map((it, i) => (
          <li key={i} id={itemId(i)} tabIndex={-1} className={`sbd-item ${it.level}`}>
            <div className="sbd-head">
              <Badge type="basic" tone={PD_LEVEL[it.level].tone} label={PD_LEVEL[it.level].label} />
              <b>{it.topic}</b>
            </div>
            <dl className="sbd-grid">
              <dt>디스크립션</dt>
              <dd>
                <NumChips nums={it.nums} titles={titles} />
              </dd>
              <dt>지금 컴포넌트</dt>
              <dd>
                <Refs list={it.impl} k={k} />
              </dd>
              <dt>정책</dt>
              <dd>
                <Refs list={it.policy} k={k} />
              </dd>
              <dt>다른 점</dt>
              <dd>
                {it.why}
                {it.hint ? <span className="sbd-hint">{it.hint}</span> : null}
              </dd>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

/** 디스크립션 창 행 아래: 그 번호에 걸린 정책과 다른 점 (누르면 아래 목록의 그 항목으로) */
export function policyRowNote(k: string) {
  const d = policyDiff(k);
  if (!d?.items.length) return undefined;
  return (num: string): ReactNode => {
    const hits = d.items.map((it, i) => ({ it, i })).filter((x) => x.it.nums.includes(num));
    if (!hits.length) return null;
    return (
      <span className="pd-notes">
        {hits.map(({ it, i }) => (
          <button
            key={i}
            type="button"
            className="pd-note"
            title={`${PD_LEVEL[it.level].label} · ${PD_LEVEL[it.level].desc} — 누르면 04 개발 정보 › 정책과 다른 점의 이 항목으로`}
            onClick={(e) => {
              e.stopPropagation();
              goTo(itemId(i), true);
            }}
          >
            <Badge type="basic" tone={PD_LEVEL[it.level].tone} label="정책과 다름" />
            <span>{it.topic}</span>
          </button>
        ))}
      </span>
    );
  };
}

/** 디스크립션 창 위 안내 상자에 덧붙일 설명 (다른 점이 있는 컴포넌트만) */
export function policyLegend(k: string): ReactNode {
  const d = policyDiff(k);
  if (!d?.items.length) return null;
  return (
    <>
      {' · '}
      <Badge type="basic" tone="danger" label="정책과 다름" /> 정책과 다르게 동작하는 번호 (누르면 아래 목록의 그 항목으로)
    </>
  );
}

/** Guidelines 기준 표 · Do · Don't의 정책 코드 옆: 이 코드와 다른 점이 있으면 표시 (누르면 아래 목록의 그 항목으로) */
export function PolicyMark({ k, code }: { k: string; code?: string }) {
  const d = code ? policyDiff(k) : null;
  const hits = d ? d.items.map((it, i) => ({ it, i })).filter((x) => x.it.policy.some((r) => r.kind === 'policy' && r.code === code)) : [];
  if (!hits.length) return null;
  return (
    <>
      {hits.map(({ it, i }) => (
        <button key={i} type="button" className="pd-mark" title={`컴포넌트가 이 정책과 다름 · ${it.topic} — 누르면 04 개발 정보 › 정책과 다른 점의 이 항목으로`} onClick={() => goTo(itemId(i), true)}>
          <Badge type="basic" tone={PD_LEVEL[it.level].tone} label="다름" />
        </button>
      ))}
    </>
  );
}
