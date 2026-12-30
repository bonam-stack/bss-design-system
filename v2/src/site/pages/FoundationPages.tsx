// Foundations · 디자인 에셋: 컬러 · 타이포그래피 · 디자인 토큰. 모두 tokens/variables.json(Figma 변수에서 읽은 값)으로 그린다.
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import variables from '../../../tokens/variables.json';
import { Button, Icon, Popover, SearchField, Select } from '../../ds';
import { PopoverText } from '../../ds/components/Popover';
import { CopyBtn, Head, Table, tokenName } from '../ui';
import * as P from '../portal/store';
import { takeSearch } from '../nav';
import { usePortal } from '../portal/ctx';
import { TokenEditor } from './foundations';
import { CompLinks, MOTION, TRACKED, track } from '../tokenUse';
import type { Tracked, Use } from '../tokenUse';

interface Token {
  name: string;
  figma: string;
  collection: 'Primitive' | 'Semantic' | 'Component';
  type: 'COLOR' | 'FLOAT' | 'STRING' | 'MOTION';
  value?: string;
  ref?: string | null;
  description?: string;
  /** Semantic 파일 없이 Component 토큰에서 거꾸로 찾은 값 */
  derived?: boolean;
  /** 인터랙션 토큰만: proposed 적용 중 · planned 예정(CSS에 아직 없음) */
  status?: 'proposed' | 'planned';
  stage?: number;
}
const V = variables as { source: { name: string; note?: string }; tokens: Record<string, Omit<Token, 'name'>> };
// 화면 묶음은 토큰 경로(color/bg/brand/strong)로 나눈다. Figma 변수 이름은 경로와 다를 수 있다
const TOKENS: Token[] = Object.entries(V.tokens).map(([name, t]) => ({ name, ...t, figma: (t as { path?: string }).path || t.figma }));
/** 게시된 토큰 추가 · 수정까지 합친 목록 (DS 담당자가 디자인 토큰 문서에서 고친 것) */
const live = (): Token[] => Object.entries(P.tokens()).map(([name, t]) => ({ ...(V.tokens[name] || {}), ...t, name }) as Token);
const SRC = `${V.source.name}`;
/** 인터랙션 토큰: DS 전달본에 없어 포털이 따로 관리한다. 토큰 목록에는 넣지 않고 모션 페이지의 목록에 따로 보인다 (편집 칸에서는 고치지 않음) */
export const MOTION_TOKENS: Token[] = MOTION.map((t) => ({ name: t.name, figma: t.figma, collection: t.collection, type: 'MOTION', value: t.value, ref: t.ref, description: t.description, status: t.status, stage: t.stage }));

/** 값이 없는 토큰(알파 색 등)은 Figma에서 값을 다시 읽어야 한다. 값은 견본 옆에 글로 보이므로 견본에는 title 툴팁을 달지 않는다(규칙서 B-15) */
const Swatch = ({ value, big, small }: { value?: string; big?: boolean; small?: boolean }) => (
  <i className={`fd-sw${big ? ' big' : ''}${small ? ' sm' : ''}${value ? '' : ' none'}`} style={value ? ({ '--sw': value } as CSSProperties) : undefined} aria-hidden="true" />
);
const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const PRIM_ORDER = ['gray', 'tGray', 'tBlue', 'blue', 'green', 'yellow', 'orange', 'red', 'white', 'grayAlpha', 'blackAlpha', 'whiteAlpha', 'transparent'];
const FAMILY_LABEL: Record<string, string> = { gray: 'Gray', tGray: 'T Gray', tBlue: 'T Blue (브랜드)', blue: 'Blue', green: 'Green', yellow: 'Yellow', orange: 'Orange', red: 'Red', white: 'White', grayAlpha: 'Gray Alpha', blackAlpha: 'Black Alpha', whiteAlpha: 'White Alpha', transparent: 'Transparent' };
const PROP_LABEL: Record<string, string> = { bg: '배경 (bg)', fg: '글자 · 아이콘 (fg)', border: '테두리 (border)', shadow: '그림자 (shadow)' };
const ROLE_LABEL: Record<string, string> = { neutral: '기본', brand: '브랜드', danger: '위험', warning: '경고', attention: '주의', success: '성공', info: '정보', base: '바탕', backdrop: '딤', transparent: '투명', onStrongest: '진한 배경 위', focusRing: '포커스 링', small: 'small', medium: 'medium', large: 'large', xlarge: 'xlarge' };

/** 맨 위 Primitive 팔레트 띠에 올리는 11단계 계열 (Gray는 한 줄 전체, 나머지는 두 계열씩) — 알파 · 흰색 · 투명은 아래 팔레트에만 */
const BAND = ['gray', 't-blue', 'tBlue', 'blue', 'green', 'yellow', 'orange', 'red'];
const famOf = (t: Token) => t.figma.split('/')[1];

/** Primitive 팔레트 띠: 계열마다 이름 + 단계 칸 줄. 줄을 누르면 아래 그 계열(#prim-…)로 간다.
 *  칸 색은 실제 값이고 다크에서도 원래 색(theme.ts LIGHT_SCOPE .lib-pal-strip), 단계 이름 · 값은 화면 읽기용 글로 (title 툴팁 없음, B-15) */
function PaletteBand({ prim }: { prim: Token[] }) {
  const rows = BAND.map((f) => ({ f, L: prim.filter((t) => famOf(t) === f) })).filter((r) => r.L.length >= 5);
  if (!rows.length) return null;
  const go = (f: string) => document.getElementById(`prim-${f}`)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  return (
    <section className="lib-color lib-pal" aria-labelledby="lib-pal-t">
      <div className="lib-pal-head">
        <b id="lib-pal-t">Primitive 팔레트</b>
        <span>계열을 누르면 아래 단계별 값으로 갑니다</span>
      </div>
      <div className="lib-pal-rows">
        {rows.map(({ f, L }) => {
          const name = FAMILY_LABEL[f] || f;
          return (
            <div key={f} className="lib-pal-row">
              <button type="button" className="lib-pal-n" onClick={() => go(f)}>
                {name}
                <span className="sr"> 계열 단계별 값으로 가기</span>
              </button>
              <ul className="lib-pal-strip" aria-label={`${name} 단계`}>
                {L.map((t) => (
                  <li key={t.name} className="lib-pal-c" style={t.value ? ({ '--sw': t.value } as CSSProperties) : undefined}>
                    <span className="sr">
                      {t.figma.split('/').slice(2).join('/') || f} {t.value || '값 없음'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** 그림자 견본: 같은 크기 이름의 DS 그림자(offset · blur)에 이 색을 쓴다 */
const SHADOW_SIZES = ['xsmall', 'small', 'medium', 'large', 'xlarge'];
/** 진한 배경 위에 쓰는 글자 색(on-inverse · on-strongest)은 어두운 견본 위에 */
const onDark = (t: Token) => /-on-(?:inverse|strongest)(?:-|$)/.test(t.name);

/** Semantic 견본 카드 하나: 견본(배경 = 색 면 · 글자 = '가 Aa' · 테두리 = 선 상자 · 그림자 = 종이) 아래 이름 · 토큰 이름(누르면 복사) · 값 · Primitive.
 *  견본 무대는 다크에서도 원래 색(theme.ts LIGHT_SCOPE .lib-sw-stage) */
function SemCard({ p, t, name, role }: { p: string; t: Token; name: string; role: string }) {
  const v = t.value;
  const stage = `lib-sw-stage${p === 'fg' && onDark(t) ? ' is-dark' : ''}${v ? '' : ' is-none'}`;
  return (
    <li className={`lib-sw lib-sw--${p}`}>
      <span className={stage} style={v ? ({ '--sw': v } as CSSProperties) : undefined} aria-hidden="true">
        {!v ? <span className="lib-sw-empty">값 없음</span> : p === 'fg' ? <span className="lib-sw-glyph">가 Aa</span> : p === 'border' ? <span className="lib-sw-box" /> : p === 'shadow' ? <span className="lib-sw-paper" style={{ boxShadow: SHADOW_SIZES.includes(role) ? `var(--shadow-${role})` : `var(--shadow-small)` }} /> : null}
      </span>
      <span className="lib-sw-body">
        <b className="lib-sw-name">{name}</b>
        <CopyBtn value={tokenName(t.name)} />
        <span className="lib-sw-meta">
          <span className="mono">{v || '값 없음'}</span>
          <span className="mono lib-sw-prim">{t.ref ? t.ref.replace(/^--color-/, '') : '—'}</span>
        </span>
        {t.derived ? <span className="fd-flag">Component에서 찾은 값</span> : null}
      </span>
    </li>
  );
}

/** 용도 묶음별 견본 카드 (4열). 묶음 머리 = 용도 이름 + 개수, 카드 이름은 용도 낱말을 되풀이하지 않는 나머지 경로(muted / hover).
 *  나머지 경로가 없는 한 장짜리 용도(바탕 · 딤 …)는 '그 밖의 용도' 한 묶음으로 모은다. 1~3장 묶음은 4칸 선반에 이어 놓아 빈 줄을 줄인다 */
function SemSwatches({ p, L }: { p: string; L: Token[] }) {
  const roleOf = (t: Token) => t.figma.split('/')[2];
  const subOf = (t: Token) => t.figma.split('/').slice(3).join(' / ');
  const roles = [...new Set(L.map(roleOf))];
  const named = roles.filter((r) => L.some((t) => roleOf(t) === r && subOf(t)));
  const solo = roles.filter((r) => !named.includes(r));
  const card = (t: Token, name: string) => ({ t, name, role: roleOf(t) });
  const groups = [
    ...named.map((r) => ({ key: r, label: ROLE_LABEL[r] || r, items: L.filter((t) => roleOf(t) === r).map((t) => card(t, subOf(t) || ROLE_LABEL[r] || r)) })),
    ...(solo.length ? [{ key: '', label: '그 밖의 용도', items: solo.flatMap((r) => L.filter((t) => roleOf(t) === r).map((t) => card(t, ROLE_LABEL[r] || r))) }] : []),
  ];
  // 묶음이 하나뿐이면(그림자) 머리를 두지 않는다 — 바로 위 소제목과 같은 말이 된다
  const heads = groups.length > 1;
  return (
    <div className={`lib-color lib-sw-wrap lib-sw-wrap--${p}`}>
      {groups.map((g) => (
        <div key={g.key} className={`lib-sw-grp n${Math.min(g.items.length, 4)}`}>
          {heads ? (
            <h4 className="lib-sw-gh">
              {g.label}
              <span className="lib-sw-n">
                {g.items.length}
                <span className="sr">개</span>
              </span>
            </h4>
          ) : null}
          <ul className="lib-sw-grid">
            {g.items.map((c) => (
              <SemCard key={c.t.name} p={p} t={c.t} name={c.name} role={c.role} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function ColorPage() {
  const ALL = live();
  const prim = ALL.filter((t) => t.collection === 'Primitive' && t.type === 'COLOR');
  const fams = [...new Set(prim.map(famOf))].sort((a, b) => (PRIM_ORDER.indexOf(a) + 99) % 99 - (PRIM_ORDER.indexOf(b) + 99) % 99);
  const sem = ALL.filter((t) => t.collection === 'Semantic' && t.type === 'COLOR');
  const props = [...new Set(sem.map((t) => t.figma.split('/')[1]))];
  const missing = prim.filter((t) => !t.value).length + sem.filter((t) => !t.value).length;
  const derived = sem.filter((t) => t.derived).length;
  // 출처 줄 = 라벨 '출처' + 칩 (전달본 이름 · 판 · 개수)
  const chips = [...SRC.split(' · '), `Primitive ${prim.length}`, `Semantic ${sem.length}`];
  return (
    <>
      <Head
        eyebrow="Foundations · 디자인 에셋"
        title="컬러"
        lead="색은 두 층으로 씁니다. Primitive는 색 이름(gray-500)이고, 화면과 컴포넌트는 그 위의 Semantic 색(용도 이름: 배경 · 글자 · 테두리)만 씁니다. Primitive를 직접 쓰지 않습니다."
        extra={
          <p className="gd-source lib-color lib-src">
            <span className="lib-src-t">출처</span>
            {chips.map((c) => (
              <span key={c} className="lib-src-chip">
                {c}
              </span>
            ))}
            {missing ? <span className="lib-src-chip is-warn">값이 비어 있는 {missing}개는 Figma에서 다시 읽어야 합니다</span> : null}
            {derived ? <span className="lib-src-chip is-warn">Semantic {derived}개는 Component 토큰에서 거꾸로 찾은 값입니다</span> : null}
          </p>
        }
      />
      <PaletteBand prim={prim} />
      <h2 id="semantic" className="lib-color-h">Semantic 색</h2>
      <p className="note">컴포넌트 코드에서는 <code>tok('color-bg-brand-strongest-default', '#3617CE')</code>처럼 Semantic 토큰 이름으로 씁니다. 이름을 누르면 복사됩니다.</p>
      {props.map((p) => (
        <div key={p}>
          <h3 id={`sem-${p}`} className="lib-color-h3">{PROP_LABEL[p] || p}</h3>
          <SemSwatches p={p} L={sem.filter((t) => t.figma.split('/')[1] === p)} />
        </div>
      ))}
      <h2 id="primitive" className="lib-color-h">Primitive 팔레트</h2>
      <p className="note">Semantic 색이 가리키는 원색입니다. 화면 설계와 컴포넌트 코드에서 직접 쓰지 않습니다.</p>
      {fams.map((f) => {
        const L = prim.filter((t) => famOf(t) === f);
        return (
          <div key={f} className="fd-fam">
            <h3 id={`prim-${f}`} className="lib-color-h3">{FAMILY_LABEL[f] || f}</h3>
            <div className="fd-ramp">
              {L.map((t) => (
                <div key={t.name} className="fd-step">
                  <Swatch value={t.value} big />
                  <b>{t.figma.split('/').slice(2).join('/') || f}</b>
                  <span className="mono">{t.value || '값 없음'}</span>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

interface TypeStyle {
  key: string;
  kind: string;
  size: number;
  weight: number;
  lineHeight?: string;
  letterSpacing?: string;
  family?: string;
}
const KIND_INFO: Record<string, string> = { display: '화면 대표 숫자 · 큰 제목', heading: '페이지 · 영역 제목', title: '모듈 · 카드 제목', label: '라벨 · 버튼 · 입력값처럼 한 줄로 쓰는 글자', body: '여러 줄로 읽는 본문', caption: '도움말 · 보조 설명처럼 작은 글자' };

export function TypographyPage() {
  const map = new Map<string, TypeStyle>();
  for (const t of TOKENS) {
    const m = t.figma.match(/^font\/(\w+)\/(\d+)\/(\d+)\/(\w+)$/);
    if (!m) continue;
    const [, kind, size, weight, prop] = m;
    const k = `${kind}/${size}/${weight}`;
    const s = map.get(k) || { key: k, kind, size: +size, weight: +weight };
    if (prop === 'lineHeight') s.lineHeight = t.value;
    if (prop === 'letterSpacing') s.letterSpacing = t.value;
    if (prop === 'family') s.family = t.value;
    map.set(k, s);
  }
  const KORDER = ['display', 'heading', 'title', 'body', 'label', 'caption'];
  const styles = [...map.values()].sort((a, b) => KORDER.indexOf(a.kind) - KORDER.indexOf(b.kind) || b.size - a.size || a.weight - b.weight);
  const kinds = [...new Set(styles.map((s) => s.kind))];
  const families = [...new Set(styles.map((s) => s.family).filter(Boolean))];
  const [sample, setSample] = useState('조회 조건을 입력해 주세요 · BSS Design 0123');
  return (
    <>
      <Head
        eyebrow="Foundations · 디자인 에셋"
        title="타이포그래피"
        lead={`글꼴은 ${families.join(' · ') || 'Pretendard'} 하나를 씁니다. 글자 스타일은 종류(label · body · caption) × 크기 × 굵기로 정해져 있고, 줄 높이와 자간이 함께 묶여 있습니다.`}
        extra={<p className="gd-source">출처 {SRC} · 글자 스타일 {styles.length}개</p>}
      />
      <div className="toolbar">
        <input className="search" value={sample} onChange={(e) => setSample(e.target.value)} aria-label="미리보기 문장" placeholder="미리보기 문장" />
      </div>
      {kinds.map((k) => (
        <div key={k}>
          <h2 id={`type-${k}`}>
            {k} <span className="count">{styles.filter((s) => s.kind === k).length}</span>
          </h2>
          <p className="note">{KIND_INFO[k] || ''}</p>
          <div className="fd-types">
            {styles
              .filter((s) => s.kind === k)
              .map((s) => (
                <div key={s.key} className="fd-type">
                  <p style={{ fontFamily: `'${s.family || 'Pretendard'}', var(--font)`, fontSize: s.size, fontWeight: s.weight, lineHeight: s.lineHeight, letterSpacing: s.letterSpacing, margin: 0 }}>{sample || ' '}</p>
                  <div className="fd-type-meta">
                    <b>
                      {s.kind} {s.size} / {s.weight}
                    </b>
                    <span>
                      크기 {s.size}px · 줄 높이 {s.lineHeight || '—'} · 굵기 {s.weight} · 자간 {s.letterSpacing || '0'}
                    </span>
                    <CopyBtn value={`font('${s.kind}', ${s.size}, ${s.weight})`} />
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
      <h2 id="raw">글꼴 원값 (Primitive)</h2>
      <p className="note">글자 스타일이 가리키는 크기 · 굵기 · 줄 높이 · 자간 값입니다. 화면과 컴포넌트에서 직접 쓰지 않고 위 글자 스타일로 씁니다.</p>
      <div className="fd-chips">
        {TOKENS.filter((t) => t.collection === 'Primitive' && t.name.startsWith('--font-')).map((t) => (
          <span key={t.name} className="fd-chip" title={t.description}>
            <CopyBtn value={tokenName(t.name)} /> <b className="mono">{t.value}</b>
          </span>
        ))}
      </div>
      <h2 id="use">쓰는 법</h2>
      <p className="pt-text">
        컴포넌트 코드에서는 <code>font('label', 14, 500)</code>처럼 종류 · 크기 · 굵기로 부르면 크기 · 줄 높이 · 굵기 · 자간이 함께 들어갑니다(<code>src/ds/shared.tsx</code>). 여기에 없는 크기나 굵기는 쓰지 않습니다.
      </p>
    </>
  );
}

// 층 칩: 전체 → 계층 순서(Primitive 원값 → Semantic 용도 → Component 컴포넌트별)
const COLL = ['Primitive', 'Semantic', 'Component'] as const;
const USE_LABEL: Record<Use, string> = { direct: '컴포넌트가 바로 씀', via: '다른 토큰을 거쳐 씀', block: '블록 미리보기에서만 씀', none: '쓰는 곳 없음' };

/** 쓰는 곳 칸: 한 줄 요약, 펼치면 컴포넌트와 이 토큰을 가리키는 토큰 전체 (줄이 많아 펼친 칸만 속을 그린다) */
function UseCell({ t, u }: { t: Token; u: Tracked }) {
  const [open, setOpen] = useState(false);
  if (t.status === 'planned') return <span className="fd-flag plan">예정{t.stage ? ` · ${t.stage}차` : ''}</span>;
  const brief = (L: string[]) => `${L.slice(0, 2).join(' · ')}${L.length > 2 ? ` 외 ${L.length - 2}개` : ''}`;
  const sum = u.users.length ? brief(u.users) : u.via.length ? `거쳐서 ${brief(u.via)}` : u.use === 'block' ? '블록 미리보기에서만' : '';
  if (!sum && !u.refs.length) return <span className="fd-flag none">쓰는 곳 없음</span>;
  return (
    <details className="fd-use" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{sum || <span className="fd-flag none">쓰는 곳 없음</span>}</summary>
      {open ? (
        <dl>
          {u.users.length ? (
            <>
              <dt>바로 쓰는 컴포넌트 {u.users.length}</dt>
              <dd>
                <CompLinks names={u.users} />
              </dd>
            </>
          ) : null}
          {u.via.length ? (
            <>
              <dt>거쳐서 쓰는 컴포넌트 {u.via.length}</dt>
              <dd>
                <CompLinks names={u.via} />
              </dd>
            </>
          ) : null}
          {u.refs.length ? (
            <>
              <dt>이 토큰을 가리키는 토큰 {u.refs.length}</dt>
              <dd className="mono">{u.refs.map((r) => r.slice(2)).join(' · ')}</dd>
            </>
          ) : null}
        </dl>
      ) : null}
    </details>
  );
}

/** 긴 토큰 이름은 하이픈(-) 뒤에서만 줄을 바꾼다 (글자 중간에서 끊기지 않게) */
const hyphenBreaks = (name: string) => name.split('-').map((part, i) => (i ? <span key={i}>-<wbr />{part}</span> : <span key={i}>{part}</span>));
/** 이 토큰이 가리키는 토큰을 Primitive(원값)까지 차례로 */
const chainOf = (t: Token, by: Map<string, Token>): Token[] => {
  const out: Token[] = [];
  for (let r = t.ref ? by.get(t.ref) : undefined; r && out.length < 6 && !out.includes(r); r = r.ref ? by.get(r.ref) : undefined) out.push(r);
  return out;
};
/** 이 토큰을 끌어 쓰는가 (참조 사슬 어딘가에 target이 있음) */
const pullsFrom = (t: Token, target: string, by: Map<string, Token>) => chainOf(t, by).some((r) => r.name === target);

/** 참조 칸: Component → Semantic → Primitive 사슬. 이름을 누르면 onPick (토큰 목록 = 그 토큰과 그 토큰을 끌어 쓰는 토큰 보기 · 모션 = 그 줄로 가기).
 *  pickHint = 단추가 하는 일을 화면 읽기로 알리는 글 — 쓰는 쪽의 실제 동작과 같게 */
function RefChain({ t, by, onPick, pickHint = '이 토큰과 이 토큰을 끌어 쓰는 토큰 보기' }: { t: Token; by: Map<string, Token>; onPick?: (name: string) => void; pickHint?: string }) {
  if (!t.ref) return t.collection === 'Primitive' ? <span className="fd-sub2 fd-raw">원값</span> : <span className="fd-sub2">—</span>;
  const chain = chainOf(t, by);
  if (!chain.length) return <span className="mono fd-sub2">{t.ref.slice(2)}</span>;
  return (
    <span className="fd-chain">
      {chain.map((r, i) => {
        const label = (
          <>
            {r.type === 'COLOR' ? <Swatch value={r.value} small /> : null}
            <span className="mono">{hyphenBreaks(r.name.slice(2))}</span>
          </>
        );
        return (
          <span key={r.name} className="fd-chain-step">
            {i ? <span className="fd-chain-arrow" aria-hidden="true">↳</span> : null}
            {onPick ? (
              <button type="button" className="fd-chain-link" onClick={() => onPick(r.name)}>
                {label}
                <span className="sr"> · {pickHint}</span>
              </button>
            ) : (
              <span className="fd-chain-link">{label}</span>
            )}
            <span className={`fd-layer is-${r.collection.toLowerCase()}`}>{r.collection}</span>
          </span>
        );
      })}
    </span>
  );
}

/** 토큰 표 (토큰 목록 · 모션 공통): 토큰 · 값 · 참조(Primitive까지) · 쓰는 곳 · 설명 */
export function TokenTable({ list, by, uses, onPick, pickHint }: { list: Token[]; by: Map<string, Token>; uses: Map<string, Tracked>; onPick?: (name: string) => void; /** 참조 이름 단추의 화면 읽기 글 (RefChain) */ pickHint?: string }) {
  return (
    <div className="fd-token-table">
      <Table
      cols={['토큰', '값', '참조 (Primitive까지)', '쓰는 곳', '설명']}
      rows={list.map((t) => (
        <tr key={t.name} id={`tok-${t.name.slice(2)}`}>
          <td>
            <CopyBtn value={tokenName(t.name)} />
            <span className="fd-sub mono">{t.figma}</span>
          </td>
          <td className={t.type === 'MOTION' ? 'mono' : 'mono nowrap'}>
            {t.type === 'COLOR' ? <Swatch value={t.value} /> : null} {t.value ?? '—'}
          </td>
          <td>
            <RefChain t={t} by={by} onPick={onPick} pickHint={pickHint} />
          </td>
          <td>
            <UseCell t={t} u={uses.get(t.name)!} />
          </td>
          <td className="fd-desc">
            {t.description || ''}
            {t.derived ? <span className="fd-flag">Component에서 찾은 값</span> : null}
            {t.type === 'MOTION' ? <span className="fd-flag">포털 관리 · 제안</span> : null}
          </td>
        </tr>
      ))}
      />
    </div>
  );
}

/** 모션 페이지의 인터랙션 토큰 목록: 참조를 누르면 그 줄로 간다 */
export function MotionTokenTable() {
  const by = useMemo(() => new Map(MOTION_TOKENS.map((t) => [t.name, t])), []);
  const uses = useMemo(() => track(MOTION_TOKENS), []);
  const [hl, setHl] = useState('');
  const pick = (name: string) => {
    document.getElementById(`tok-${name.slice(2)}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    setHl(name);
  };
  return (
    <div className="fd-motion-list" data-hl={hl ? hl.slice(2) : undefined}>
      {hl ? <style>{`#tok-${hl.slice(2)} > td { background: var(--color-bg-brand-faint-default); }`}</style> : null}
      <TokenTable list={MOTION_TOKENS} by={by} uses={uses} onPick={pick} pickHint="이 토큰 줄로 가기" />
    </div>
  );
}

export function TokensPage() {
  const { can } = usePortal();
  // 토큰 목록과 쓰임은 게시본이 바뀔 때만 다시 계산한다 (검색 칸에 글자를 칠 때마다 하지 않게)
  const rev = P.revision();
  // 인터랙션(모션) 토큰은 모션 페이지에 따로 있다
  const { ALL, liveBy, uses } = useMemo(() => {
    const ALL = live();
    return { ALL, liveBy: new Map(ALL.map((t) => [t.name, t])), uses: track(ALL) };
  }, [rev]);
  // 왼쪽 DS라이브러리 검색에서 넘어오면 그 검색어로, 층은 전체에서 찾는다
  const [handed] = useState(() => takeSearch('tokens'));
  const [coll, setColl] = useState<string>('');
  const [q, setQ] = useState(handed);
  const [comp, setComp] = useState('');
  const [use, setUse] = useState<Use | ''>('');
  const [by, setBy] = useState('');
  const query = q.trim().toLowerCase();
  const comps = [...new Set(ALL.filter((t) => t.collection === 'Component').map((t) => t.figma.split('/')[0]))].sort();
  const inColl = (t: Token, c: string) => c === '' || t.collection === c;
  // 검색어가 토큰 이름 그대로면(참조를 누른 때도) 그 토큰과, 그 토큰을 끌어 쓰는 토큰만 본다
  const exact = query && liveBy.has(`--${query.replace(/^--/, '')}`) ? `--${query.replace(/^--/, '')}` : '';
  const pick = (name: string) => {
    setColl('');
    setComp('');
    setUse('');
    setBy('');
    setQ(name.slice(2));
    document.querySelector('.lib-tok-list')?.scrollIntoView({ block: 'start' });
  };
  // 예정 토큰은 아직 쓰지 않는 것이 맞으므로 '쓰는 곳 없음'에 넣지 않는다
  // 컴포넌트를 고르면 쓰임도 그 컴포넌트 기준으로 본다 (Button을 고르면: Button이 바로 씀 · Button이 거쳐 씀)
  const useOf = (t: Token): Use | '' => {
    if (t.status === 'planned') return '';
    const u = uses.get(t.name)!;
    if (!by) return u.use;
    return u.users.includes(by) ? 'direct' : u.via.includes(by) ? 'via' : '';
  };
  const L = ALL.filter(
    (t) =>
      inColl(t, coll) &&
      (coll !== 'Component' || !comp || t.figma.split('/')[0] === comp) &&
      (!use || useOf(t) === use) &&
      (!by || !!useOf(t)) &&
      (exact ? t.name === exact || pullsFrom(t, exact, liveBy) : !query || query.split(/\s+/).every((w) => `${t.name} ${t.figma} ${t.value || ''} ${t.ref || ''} ${t.description || ''}`.toLowerCase().includes(w))),
  );
  // 고른 토큰을 맨 위에
  if (exact) L.sort((a, b) => Number(b.name === exact) - Number(a.name === exact));
  const LIMIT = 500;
  const count = (c: string) => ALL.filter((t) => inColl(t, c)).length;
  // 조회 조건이 하나라도 걸렸는지 (초기화 단추 · '결과 n개 / 총 N개')
  const dirty = !!(coll || comp || use || by || q.trim());
  // 초기화하면 조건이 비어 단추가 꺼지므로(disabled) 포커스가 BODY로 떨어지지 않게 검색 칸으로 옮긴다
  const searchRef = useRef<HTMLInputElement>(null);
  const reset = () => {
    setColl('');
    setComp('');
    setUse('');
    setBy('');
    setQ('');
    searchRef.current?.focus({ preventScroll: true });
  };
  // 고르기 '전체'는 빈 값 대신 '*'로 둔다 — 빈 값이면 DS Select가 흐린 안내 글(placeholder)로 그린다
  const ALL_V = '*';
  return (
    <>
      <Head
        eyebrow="Foundations · 디자인 토큰"
        title="디자인 토큰"
        lead="색 · 글꼴 · 크기 · 여백 · 모서리 값은 모두 Figma 변수에서 읽은 디자인 토큰입니다. Primitive(원값) → Semantic(용도) → Component(컴포넌트별) 세 층이고, 위 층은 아래 층을 참조해 결국 Primitive 값을 끌어 씁니다."
        extra={
          <p className="gd-source">
            출처 {SRC} {ALL.length}개 · 움직임의 시간 · 곡선(인터랙션 토큰 {MOTION_TOKENS.length}개, 포털 관리 · 제안)은 <a href="#motion">모션</a>에 따로 있습니다 · 색은 <a href="#color">컬러</a>, 글자 스타일은 <a href="#typography">타이포그래피</a>에서 보기 좋게 볼 수 있습니다
          </p>
        }
      />
      {can('token') ? <TokenEditor /> : null}
      {/* 조회 줄: 회색 조회 조건 상자 없이 고르기 2개(스튜디오 모양 목록 = DS Select) · 검색(36 · 돋보기 · 지우기) · 초기화 */}
      <div className="lib-tokens lib-tok-query" role="search" aria-label="토큰 찾기">
        <span className="lib-tok-sel lib-tok-sel--use">
          <Select
            aria-label="쓰임"
            size="medium"
            width="100%"
            minWidth={0}
            portal
            value={use || ALL_V}
            onChange={(v) => setUse(v === ALL_V ? '' : (v as Use))}
            options={[{ value: ALL_V, label: '쓰임 전체' }, ...(Object.keys(USE_LABEL) as Use[]).map((k) => ({ value: k, label: `${USE_LABEL[k]} (${ALL.filter((t) => useOf(t) === k).length})` }))]}
          />
        </span>
        <span className="lib-tok-sel lib-tok-sel--by">
          <Select aria-label="쓰는 컴포넌트" size="medium" width="100%" minWidth={0} portal value={by || ALL_V} onChange={(v) => setBy(v === ALL_V ? '' : v)} options={[{ value: ALL_V, label: `쓰는 컴포넌트 전체 (${TRACKED.length})` }, ...TRACKED]} />
        </span>
        <span className="lib-tok-search">
          <SearchField ref={searchRef} size="medium" width="100%" aria-label="토큰 검색" placeholder="토큰 · 값 · 설명 검색 (예: radius)" value={q} onChange={setQ} />
        </span>
        <Button type="text" appearance="base" emphasis="subtle" size="medium" label="초기화" showLeadingIcon leadingIcon="line/retry" disabled={!dirty} onClick={reset} />
      </div>
      {/* 목록 카드: 윗줄(층 거름 칩 · 개수 · 읽는 법) → 표 → 꼬리 줄 */}
      <section className="lib-tokens lib-tok-list" aria-label="토큰 목록">
        <div className="lib-tok-top">
          <div className="lib-tok-chips" role="group" aria-label="토큰 층">
            <button type="button" className="lib-fchip" aria-pressed={coll === ''} onClick={() => setColl('')}>
              전체
            </button>
            {COLL.map((c) => (
              <button key={c} type="button" className="lib-fchip" aria-pressed={coll === c} onClick={() => setColl(c)}>
                {c} <span>{count(c)}</span>
              </button>
            ))}
            {coll === 'Component' ? (
              <span className="lib-tok-sel lib-tok-sel--comp">
                <Select aria-label="컴포넌트" size="small" width="100%" minWidth={0} portal value={comp || ALL_V} onChange={(v) => setComp(v === ALL_V ? '' : v)} options={[{ value: ALL_V, label: `컴포넌트 전체 (${comps.length})` }, ...comps]} />
              </span>
            ) : null}
          </div>
          <div className="lib-tok-tools">
            <span className="lib-tok-count" aria-live="polite">
              {dirty ? (
                <>
                  결과 <b>{L.length.toLocaleString()}</b>개 / 총 {ALL.length.toLocaleString()}개
                </>
              ) : (
                <>
                  총 <b>{ALL.length.toLocaleString()}</b>개
                </>
              )}
            </span>
            <HowToRead>
              '참조'는 이 토큰이 가리키는 토큰을 Primitive(원값)까지 차례로 보이며, 이름을 누르면 그 토큰과 그 토큰을 끌어 쓰는 토큰만 봅니다. '쓰는 곳'은 DS 컴포넌트 코드에서 자동으로 모으며, '거쳐서'는 이 토큰을 가리키는 다른 토큰으로 쓴다는 뜻입니다. 업무 화면에서 직접 쓰는 것은 알 수 없으니, '쓰는 곳 없음'이라고 해서 바로 지우지 말고 DS와 확인하세요.
            </HowToRead>
          </div>
        </div>
        {exact ? (
          <p className="lib-tok-picked">
            고른 토큰 <b className="mono">{exact.slice(2)}</b> · 이 토큰을 끌어 쓰는 토큰 {L.length - 1}개
            <button type="button" className="fd-chain-clear" onClick={() => setQ('')}>
              전체 목록 보기
            </button>
          </p>
        ) : null}
        <TokenTable list={L.slice(0, LIMIT)} by={liveBy} uses={uses} onPick={pick} />
        {L.length > LIMIT ? (
          <p className="lib-tok-foot">
            <Icon name="line/info" size="var(--size-16)" />
            앞 {LIMIT}개만 보입니다. 층 · 컴포넌트나 검색어로 좁혀 주세요
          </p>
        ) : null}
      </section>
    </>
  );
}

/** '읽는 법' 단추 + DS Popover (B-16): 열면 창으로 포커스, Esc · 닫기 단추로 닫으면 단추로 돌아온다. 밖을 누르거나 Tab으로 나가면 그냥 닫는다(간 곳의 포커스를 뺏지 않음).
 *  aria-controls는 창이 있을 때(열림)만 건다 */
function HowToRead({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const shut = () => {
    setOpen(false);
    btn.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    pop.current?.focus({ preventScroll: true });
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open]);
  return (
    <span
      className="lib-tok-how"
      ref={box}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open && !e.defaultPrevented) {
          e.preventDefault();
          shut();
        }
      }}
      onBlur={(e) => {
        // Tab으로 상자 밖에 나가면 닫는다 (블록 성격 기준 팝오버 InfoPop과 같게) — 열린 창이 다음 포커스 칸을 덮지 않게
        const to = e.relatedTarget as Node | null;
        if (open && to && !box.current?.contains(to)) setOpen(false);
      }}
    >
      <Button ref={btn} type="square" appearance="base" size="small" label="읽는 법" showLeadingIcon leadingIcon="line/info" aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((o) => !o)} />
      <span className="lib-tok-pop">
        <Popover ref={pop} id={id} tabIndex={-1} open={open} placement="bottom" showArrow={false} showFooter={false} title="읽는 법" content={<PopoverText text={children} />} onClose={shut} />
      </span>
    </span>
  );
}

// ---------- 여백 · 크기 · 모서리 · 선 두께 · 그림자 ----------

/** 이 토큰을 가리키는 토큰 수 (바로 · 한 번 건너) */
const usedBy = (() => {
  const direct = new Map<string, string[]>();
  for (const t of TOKENS) if (t.ref) direct.set(t.ref, [...(direct.get(t.ref) || []), t.name]);
  return (name: string) => {
    const a = direct.get(name) || [];
    return a.length + a.reduce((n, x) => n + (direct.get(x) || []).length, 0);
  };
})();
/** Semantic 파일이 없어 참조를 모르는 토큰: 같은 종류 원값 중 값이 같은 것 */
const guessRef = (t: Token) => {
  if (t.ref || !t.derived) return null;
  const kind = t.name.split('-').slice(0, t.name.startsWith('--border-width') ? 4 : 3).join('-') + '-';
  return TOKENS.find((x) => x.collection === 'Primitive' && x.name.startsWith(kind.replace(/-(?:control|icon|dot|bullet|arrow|thin|thick)-$/, '-')) && x.value === t.value)?.name || null;
};
const px = (v?: string) => parseFloat(v || '0') || 0;
const byPrefix = (coll: Token['collection'], prefix: string) => TOKENS.filter((t) => t.collection === coll && t.name.startsWith(prefix)).sort((a, b) => px(a.value) - px(b.value));

type Kind = 'space' | 'size' | 'radius' | 'border' | 'shadow';
function Visual({ kind, v }: { kind: Kind; v?: string }) {
  const n = px(v);
  if (kind === 'space') return <i className="fd-bar" style={{ width: Math.min(n, 240) }} />;
  if (kind === 'size') return <i className="fd-box" style={{ width: Math.min(n, 120), height: Math.min(n, 120) }} />;
  if (kind === 'radius') return <i className="fd-box rad" style={{ borderRadius: Math.min(n, 28) }} />;
  if (kind === 'border') return <i className="fd-box line" style={{ borderWidth: v }} />;
  if (kind === 'shadow') return <i className="fd-box sh" style={{ boxShadow: v }} />;
  return null;
}

function ScaleTable({ kind, list, semantic }: { kind: Kind; list: Token[]; semantic?: boolean }) {
  return (
    <Table
      cols={semantic ? ['', '이름', '값', '원값', '쓰는 토큰'] : ['', '토큰', '값', '쓰는 토큰']}
      rows={list.map((t) => (
        <tr key={t.name}>
          <td className={kind === 'shadow' ? 'fd-vis fd-lt' : 'fd-vis'}>
            <Visual kind={kind} v={t.value} />
          </td>
          <td>
            <CopyBtn value={tokenName(t.name)} />
            {t.description && !t.derived ? <span className="fd-sub">{t.description}</span> : null}
            {t.derived ? <span className="fd-flag">Component에서 찾은 값</span> : null}
          </td>
          <td className="mono nowrap">{t.value || '—'}</td>
          {semantic ? <td className="mono">{t.ref ? t.ref.slice(2) : guessRef(t) ? <>{guessRef(t)!.slice(2)} <span className="fd-sub2">(값으로 추정)</span></> : '—'}</td> : null}
          <td className="mono">{usedBy(t.name) || '—'}</td>
        </tr>
      ))}
    />
  );
}

const SCALES: Record<string, { title: string; kind: Kind; lead: string; prim: string[]; sem?: string[]; note?: string }> = {
  spacing: {
    title: '여백',
    kind: 'space',
    lead: '요소 사이 간격과 안쪽 여백에 쓰는 값입니다. 2 · 4 · 6 · 8 … 40px 안에서만 고르고, 임의 값(5px, 18px)을 쓰지 않습니다.',
    prim: ['--space-'],
  },
  sizing: {
    title: '크기',
    kind: 'size',
    lead: '컨트롤 높이 · 아이콘 크기처럼 정해진 크기입니다. 화면과 컴포넌트는 용도 이름(size-control-medium)으로 쓰고, 원값(size-32)은 그 뒤에서 값을 줍니다.',
    prim: ['--size-'],
    sem: ['--size-'],
  },
  radius: {
    title: '모서리',
    kind: 'radius',
    lead: '모서리 둥글기입니다. 용도 이름(xsmall 4 ~ xxlarge 20, full)으로 쓰며, 칩 · 배지처럼 알약 모양은 full을 씁니다.',
    prim: ['--radius-'],
    sem: ['--radius-'],
  },
  'border-width': {
    title: '선 두께',
    kind: 'border',
    lead: '테두리 두께입니다. 기본 테두리는 thin(1px), 포커스 링 · 강조 테두리는 thick(2px)을 씁니다.',
    prim: ['--border-width-'],
    sem: ['--border-width-'],
  },
  shadow: {
    title: '그림자',
    kind: 'shadow',
    lead: '떠 있는 요소(팝오버 · 다이얼로그 · 토스트)의 그림자입니다. 그림자는 세로 거리 · 흐림 · 퍼짐 · 색 재료를 묶어 small ~ xlarge 단계로 씁니다.',
    prim: ['--effect-'],
    sem: ['--shadow-'],
  },
};

export function ScalePage({ id }: { id: keyof typeof SCALES }) {
  const s = SCALES[id];
  const prim = s.prim.flatMap((p) => byPrefix('Primitive', p));
  const sem = (s.sem || []).flatMap((p) => byPrefix('Semantic', p));
  const shadowColors = id === 'shadow' ? TOKENS.filter((t) => t.name.startsWith('--color-shadow-') || t.name.startsWith('--color-black-alpha-')) : [];
  const groups = id === 'shadow' ? [...new Set(prim.map((t) => t.figma.split('/')[1]))] : [];
  const EFFECT_LABEL: Record<string, string> = { offsetX: '가로 거리', offsetY: '세로 거리', blur: '흐림', spread: '퍼짐' };
  return (
    <>
      <Head eyebrow="Foundations · 디자인 에셋" title={s.title} lead={s.lead} extra={<p className="gd-source">출처 {SRC} · 원값 {prim.length}{sem.length ? ` · 용도 이름 ${sem.length}` : ''}</p>} />
      {s.note ? <p className="note">{s.note}</p> : null}
      {sem.length ? (
        <>
          <h2 id="semantic">용도 이름 (Semantic)</h2>
          <p className="note">컴포넌트 코드와 화면 설계는 이 이름을 씁니다.</p>
          <ScaleTable kind={s.kind} list={sem} semantic />
        </>
      ) : null}
      {id === 'shadow' ? (
        <>
          {groups.map((g) => (
            <div key={g}>
              <h2 id={`fx-${g}`}>{EFFECT_LABEL[g] || g}</h2>
              <div className="fd-chips">
                {prim
                  .filter((t) => t.figma.split('/')[1] === g)
                  .map((t) => (
                    <span key={t.name} className="fd-chip fd-lt" title={t.description}>
                      <i className="fd-shadow-demo" style={{ boxShadow: g === 'blur' ? `0 2px ${t.value} rgba(0,0,0,.18)` : g === 'offsetY' ? `0 ${t.value} 6px rgba(0,0,0,.18)` : undefined }} />
                      <CopyBtn value={tokenName(t.name)} /> <b className="mono">{t.value}</b>
                    </span>
                  ))}
              </div>
            </div>
          ))}
          <h2 id="colors">그림자 색</h2>
          <div className="fd-chips">
            {shadowColors.map((t) => (
              <span key={t.name} className="fd-chip" title={t.description}>
                <Swatch value={t.value} /> <CopyBtn value={tokenName(t.name)} /> <b className="mono">{t.value || '값 없음'}</b>
              </span>
            ))}
          </div>
        </>
      ) : (
        <>
          <h2 id="primitive">원값 (Primitive)</h2>
          <p className="note">용도 이름이 가리키는 값입니다. 화면과 컴포넌트에서 직접 쓰지 않습니다.</p>
          <ScaleTable kind={s.kind} list={prim} />
        </>
      )}
    </>
  );
}
export const SCALE_ROUTES = Object.keys(SCALES);
