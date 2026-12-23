// SB라이브러리 › 블록 › 기능 블록의 Storyboard 등록 UI 패턴 한 개 (#sbp-<패턴 id>).
// 미리보기 = DS 컴포넌트로 다시 그린 것(src/site/sbp/previews), DS라이브러리 연결 = 바탕 블록 · 쓰는 컴포넌트, 스펙 = Storyboard 원문.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { CodeLink, Head, joinNodes } from '../ui';
import * as P from '../portal/store';
import { MISS_LEVEL, descText, dsCode, loadDescriptions, loadSections, sbBase, sbBlockType, sbDiff, sbMissing, sbPatterns, sbRoute } from '../sbp/data';
import type { SbDescRow, SbDiffRef, SbPattern, SbSection } from '../sbp/data';
import { copy as copyText } from '../ui';
import { PREVIEWS } from '../sbp/previews';
import { LayerIds, MasterInfo } from '../sbp/master';
import { BlockJsonBar, SbKeysView, SbPolicy } from '../sbp/BlockSpec';
import { guideDoc, guideRoute } from '../guide';
import { DEMOS } from '../sbp/demos';
import { CaseCtx } from '../sbp/kit';
import { TryLayer } from '../sbp/pick';
import { SpecNeat, specCount } from '../sbp/SpecNeat';
import type { G } from '../sbp/SpecNeat';
import { Icon } from '../../ds/shared';
import { Badge, Button, Switch } from '../../ds';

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

/** 쓰는 DS 컴포넌트를 성격별로 묶는다 (필드 · 선택 · 칩 …). 순서는 화면을 짜는 순서에 가깝게 */
const COMP_GROUPS = ['버튼', '필드', '선택', '칩', '테이블 · 데이터', '내비게이션', '컨테이너', '피드백', '기타'] as const;
function compGroup(name: string): (typeof COMP_GROUPS)[number] {
  const code = dsCode(name);
  const it = code ? P.item(code) : null;
  const n = (it?.name || name).toLowerCase();
  if (/chip|^tag$/.test(n)) return '칩';
  if (/field|^select$|textarea|text-area|^label$|helpertext|helper-text|datepicker|calendar|stepper/.test(n)) return '필드';
  if (/checkbox|radio|switch/.test(n)) return '선택';
  if (/^button/.test(n)) return '버튼';
  if (/grid|table|dataitem/.test(n)) return '테이블 · 데이터';
  const g = (it as { group?: string } | null)?.group || '';
  if (g === '내비게이션') return '내비게이션';
  if (g === '컨테이너') return '컨테이너';
  if (g.startsWith('피드백')) return '피드백';
  if (/badge|alert|toast|snackbar|callout|skeleton/.test(n)) return '피드백';
  if (/tabs|breadcrumb|pagination/.test(n)) return '내비게이션';
  if (/modal|dialog|panel|accordion|divider|scrollbar/.test(n)) return '컨테이너';
  return '기타';
}

function CompGroups({ comps }: { comps: string[] }) {
  const by = new Map<string, string[]>();
  comps.forEach((c) => {
    const g = compGroup(c);
    by.set(g, [...(by.get(g) || []), c]);
  });
  return (
    <span className="sbp-cgrp">
      {COMP_GROUPS.filter((g) => by.has(g)).map((g) => (
        <span key={g} className="sbp-cgrp-row">
          <span className="sbp-cgrp-k">{g}</span>
          <span className="sbp-chips">{by.get(g)!.map((c) => <DsComp key={c} name={c} />)}</span>
        </span>
      ))}
    </span>
  );
}

/* DS에 없어 직접 그린 것 — 데이터 catalog/sb-ds-missing.json, 검사 scripts/check/sbnods.mjs */
const handDrawn = (id: string) => new Set(sbMissing(id).flatMap((x) => x.nums));

/** 미리보기 위: 직접 그린 부분 목록. 번호를 누르면 그림 번호 · 디스크립션 행으로 */
function SbMissingBar({ id, onPick }: { id: string; onPick: () => void }) {
  const list = sbMissing(id);
  if (!list.length) return null;
  return (
    <section className="sbp-nods" aria-label="DS에 없어 직접 그린 것">
      <p className="sbp-nods-h">
        <b>DS에 없어 직접 그린 것 {list.length}</b>
        <span className="note">나머지는 DS라이브러리 컴포넌트입니다. 그림에서는 주황색 번호로 표시합니다.</span>
      </p>
      <ul>
        {list.map((x) => {
          const near = x.near ? P.item(x.near) : null;
          return (
            <li key={x.name}>
              <Badge type="basic" tone={x.level === 'none' ? 'attention' : 'neutral'} label={MISS_LEVEL[x.level].label} title={MISS_LEVEL[x.level].desc} />
              <b>{x.name}</b>
              <span>{x.note}</span>
              {near ? <a href={`#${near.code}`}>{near.name}</a> : null}
              {x.nums.map((n) => (
                <button key={n} type="button" className="sbp-nods-n" aria-label={`${n}번 보기`} onClick={() => (onPick(), pickNum(n))}>
                  {n}
                </button>
              ))}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 블록 미리보기: 상태 그림 · 직접 해보기 · 케이스 고르기 · 번호 · 디스크립션. SB 블록 문서와 DS라이브러리 블록 문서가 같이 쓴다 (id = SB 블록 아이디) */
export function BlockPreview({ id }: { id: string }) {
  const Preview = PREVIEWS[id] as (typeof PREVIEWS)[string] | undefined;
  const Demo = DEMOS[id] as (typeof DEMOS)[string] | undefined;
  // 보기: 상태 그림(스펙의 State 조합을 정지 화면으로) · 직접 해보기(동작 예시). 브라우저에 기억
  type View = 'states' | 'try';
  const [view, setViewState] = useState<View>(() => {
    try {
      return localStorage.getItem('bss-ds-v2.sbp-view') === 'try' ? 'try' : 'states';
    } catch {
      return 'states';
    }
  });
  const setView = (v: View) => {
    setViewState(v);
    try {
      localStorage.setItem('bss-ds-v2.sbp-view', v);
    } catch {
      /* 저장 못 해도 지금 화면에는 적용 */
    }
  };
  const tryOn = !!Demo && view === 'try';
  const views: [View, string][] = [...(Preview ? [['states', '상태 그림'] as [View, string]] : []), ...(Demo ? [['try', '직접 해보기'] as [View, string]] : [])];
  const nowView: View = tryOn ? 'try' : 'states';
  const [active, setActive] = useState<string | null>(null);
  const [nums, setNumsState] = useState(() => {
    try {
      return localStorage.getItem('bss-ds-v2.sbp-nums') !== '0';
    } catch {
      return true;
    }
  });
  const setNums = (v: boolean) => {
    setNumsState(v);
    try {
      localStorage.setItem('bss-ds-v2.sbp-nums', v ? '1' : '0');
    } catch {
      /* 저장 못 해도 지금 화면에는 적용 */
    }
  };
  // 케이스별 보기: 미리보기가 알려 준 케이스(상태) 캡션 목록 · 보기 방식(전체 나열 · 하나씩, 브라우저에 기억) · 고른 케이스
  const [caps, setCaps] = useState<string[]>([]);
  const [one, setOneState] = useState(() => {
    try {
      return localStorage.getItem('bss-ds-v2.sbp-cases') === 'one';
    } catch {
      return false;
    }
  });
  const setOne = (v: boolean) => {
    setOneState(v);
    try {
      localStorage.setItem('bss-ds-v2.sbp-cases', v ? 'one' : 'all');
    } catch {
      /* 저장 못 해도 지금 화면에는 적용 */
    }
  };
  const [sel, setSel] = useState(0);
  useEffect(() => setSel(0), [id]);
  const caseCtx = useMemo(() => ({ one, sel, setCaps }), [one, sel]);
  const handNums = useMemo(() => handDrawn(id), [id]);
  const fitTry = useFitLayers();
  const fitPreview = useFitLayers();
  return (
    <>
      <SbMissingBar id={id} onPick={() => (setView('states'), setNums(true))} />
      {views.length > 1 ? (
        <div className="sbp-view" role="tablist" aria-label="미리보기 보기 방식">
          {views.map(([v, name]) => (
            <button key={v} type="button" role="tab" className={`sbp-view-t${nowView === v ? ' on' : ''}`} aria-selected={nowView === v} onClick={() => setView(v)}>
              {name}
            </button>
          ))}
        </div>
      ) : null}
      {tryOn && Demo ? (
        <div ref={fitTry} className="sbp-try">
          <TryLayer.Provider value>
            <Demo />
          </TryLayer.Provider>
        </div>
      ) : null}
      {!tryOn && caps.length > 1 ? (
        <div className="sbp-cases">
          <span className="sbp-cases-mode" role="group" aria-label="케이스 보기 방식">
            <button type="button" className={`btn2 sm${one ? '' : ' on'}`} aria-pressed={!one} onClick={() => setOne(false)}>
              전체 나열
            </button>
            <button type="button" className={`btn2 sm${one ? ' on' : ''}`} aria-pressed={one} onClick={() => setOne(true)}>
              하나씩 보기
            </button>
          </span>
          {one ? (
            <span className="sbp-case-list" role="group" aria-label="케이스 고르기">
              {caps.map((c, i) => (
                <button key={c} type="button" className={`sbp-case${i === sel ? ' on' : ''}`} aria-pressed={i === sel} title={c} onClick={() => setSel(i)}>
                  {caseName(c)}
                </button>
              ))}
            </span>
          ) : (
            <span className="note">케이스 {caps.length}개</span>
          )}
        </div>
      ) : null}
      <div ref={fitPreview} className={`sbp-preview${nums ? ' nums-on' : ''}`} hidden={tryOn}>
        <CaseCtx.Provider value={caseCtx}>{Preview ? <Preview /> : <p className="note">미리보기 준비 중</p>}</CaseCtx.Provider>
        <NumMarks show={nums && !tryOn} active={active} hand={handNums} />
      </div>
      <p className="note">
        {tryOn ? '직접 해보기는 같은 블록을 눌러 보고 끌어 볼 수 있게 만든 동작 예시입니다(저장 · 조회는 화면 안에서만 흉내 냅니다). 규격은 상태 그림과 스펙이 기준입니다. ' : ''}
        미리보기는 DS라이브러리 컴포넌트로 다시 그린 것입니다.{sbMissing(id).length ? ' DS에 없는 부분은 토큰으로 직접 그렸고, 그 번호는 주황색입니다.' : ''}
      </p>
      <SbDescription id={id} nums={nums} setNums={setNums} setActive={setActive} />
    </>
  );
}

/**
 * 틀 안에서 연 달력 · 목록 창(DS 컴포넌트가 필드 아래에 띄우는 창)이 틀 아래로 넘치면 틀 아래 여백을 그만큼 늘려 다 보이게 한다.
 * 틀(.sbp-preview · .sbp-try)은 좁은 창에서 가로로 스크롤되도록 overflow-x: auto라, 세로로 넘친 창도 잘린다(12-23 '끊기는 거 없게 다 움직여서 볼 수 있도록').
 * 창이 열리고 닫힐 때(요소가 생기고 없어짐)는 바로, 틀 크기가 바뀔 때는 다음 화면에서 다시 잰다.
 */
function fitLayers(el: HTMLElement) {
  let raf = 0;
  const fit = () => {
    raf = 0;
    el.style.paddingBottom = '';
    const over = el.scrollHeight - el.clientHeight;
    if (over > 1) el.style.paddingBottom = `${parseFloat(getComputedStyle(el).paddingBottom) + over}px`;
  };
  const mo = new MutationObserver(fit);
  mo.observe(el, { childList: true, subtree: true });
  const ro = new ResizeObserver(() => {
    if (!raf) raf = requestAnimationFrame(fit);
  });
  ro.observe(el);
  fit();
  return () => {
    mo.disconnect();
    ro.disconnect();
    cancelAnimationFrame(raf);
  };
}
const useFitLayers = () => {
  const off = useRef<() => void>();
  return useCallback((el: HTMLElement | null) => {
    off.current?.();
    off.current = el ? fitLayers(el) : undefined;
  }, []);
};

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
  const base = sbBase(p.id);
  // 같은 DS 컴포넌트로 이어지는 이름(gridCell · itemGridCellText …)은 한 번만
  const comps = p.components.filter((c, i) => { const k = dsCode(c) ?? c; return p.components.findIndex((x) => (dsCode(x) ?? x) === k) === i; });
  return (
    <>
      <Head eyebrow={`SB라이브러리 · 블록 · 기능 블록 · ${sbBlockType(p)}`} title={p.id} lead={p.summary} />
      <LayerIds code={p.id} />
      <SbDiffBar id={p.id} />
      <BlockPreview key={p.id} id={p.id} />
      {/* 핵심 요약은 미리보기 아래 (2026-12-15) */}
      {secs ? <PatternSummary p={p} secs={secs} /> : null}

      {/* 본문 = 항목 문서 틀 (v2/PAGE_RULES.md §3-B): 01 Anatomy · 02 Properties · 03 Guidelines · 04 개발 정보 · 05 Usage. 없는 섹션은 빼고 번호는 차례로 */}
      {secs === null ? <p className="note">불러오는 중…</p> : <PatternBody p={p} secs={secs} base={base} comps={comps} />}
    </>
  );
}

/** 번호 고르기: 미리보기 배지 · 본문 [@번호] → 서랍을 열어 그 번호 행으로 (SbDescription이 받는다) */
const pickNum = (n: string) => window.dispatchEvent(new CustomEvent<string>('sbp-pick', { detail: n }));
/** 줄 안의 [@번호]는 그 번호 행으로 가는 단추 */
const refs = (t: string): ReactNode[] =>
  t.split(/\[@([\d-]+)\]/).map((x, i) =>
    i % 2 ? (
      <button key={i} type="button" className="sbp-ref" onClick={() => pickNum(x)}>
        [@{x}]
      </button>
    ) : (
      x
    ),
  );

/** 디스크립션 줄: 태그 줄 · 서브태그 · [버튼] · '값' · "문구" · (TBD)를 구분해 보이게 */
function DescLine({ l }: { l: string }) {
  const s = l.trim();
  if (!s) return <div className="sbp-d-gap" />;
  if (/^<[^>]+>$/.test(s)) return <div className="sbp-d-tag">{s}</div>;
  const depth = l.length - l.trimStart().length >= 2 ? ' sbp-d-sub' : '';
  const tbd = /\(TBD\)/.test(s) ? ' sbp-d-tbd' : '';
  // '- ' 줄은 글머리(•) 줄로: 기호는 회색, 두 줄로 넘치면 글 시작선에 맞춰 들여 쓴다 (시안 디스크립션)
  if (/^- /.test(s)) {
    const t = s.slice(2);
    const ai2 = t.match(/^(.*?)\s*\(AI 판단(?::\s*(묶음 전체))?\)$/);
    return (
      <div className={`sbp-d-line sbp-d-li${depth}${tbd}`}>
        {ai2 ? (
          <>
            {refs(ai2[1])} <Badge className="sbp-d-ai" type="basic" tone="highlight" label={ai2[2] ? 'AI 판단 · 묶음 전체' : 'AI 판단'} title="스펙에 근거가 없어 AI가 정한 내용입니다. 확인 후 확정하거나 고쳐 주세요." />
          </>
        ) : (
          refs(t)
        )}
      </div>
    );
  }
  const ai = s.match(/^(.*?)\s*\(AI 판단(?::\s*(묶음 전체))?\)$/);
  if (ai)
    return (
      <div className={`sbp-d-line sbp-d-ailine${depth}${tbd}`}>
        {refs(ai[1])} <Badge className="sbp-d-ai" type="basic" tone="highlight" label={ai[2] ? 'AI 판단 · 묶음 전체' : 'AI 판단'} title="스펙에 근거가 없어 AI가 정한 내용입니다. 확인 후 확정하거나 고쳐 주세요." />
      </div>
    );
  return <div className={`sbp-d-line${depth}${tbd}`}>{refs(s)}</div>;
}

/** 케이스 칩 이름: 캡션 "{번호}. {상태명} · {설명}"에서 설명 앞까지 */
const caseName = (cap: string) => cap.split(/ · | — /)[0];

/** 미리보기 위 디스크립션 번호: [data-sbp-n] 영역(자식들의 합친 상자)에 점선 테두리와 번호 배지 */
function NumMarks({ show, active, hand }: { show: boolean; active: string | null; hand: Set<string> }) {
  // 자기 부모(미리보기 상자)를 잰다 (부모 ref는 자식 효과보다 늦게 붙어 쓰지 않는다)
  const layer = useRef<HTMLDivElement>(null);
  const [marks, setMarks] = useState<{ n: string; x: number; y: number; w: number; h: number; dx: number; dy: number }[]>([]);
  useLayoutEffect(() => {
    const el = layer.current?.parentElement;
    if (!el || !show) {
      setMarks([]);
      return;
    }
    const measure = () => {
      const base = el.getBoundingClientRect();
      // 미리보기 상자는 좁으면 가로로 스크롤된다: 스크롤한 만큼 더해 상자 안 자리로 잰다 (번호 층은 내용과 함께 스크롤)
      const sx = el.scrollLeft, sy = el.scrollTop;
      const out: { n: string; x: number; y: number; w: number; h: number; dx: number; dy: number }[] = [];
      el.querySelectorAll<HTMLElement>('[data-sbp-n]').forEach((m) => {
        // 자식이 상자 없는 번호 표시(display: contents)면 그 안까지 들어가 잰다 (번호 안에 하위 번호를 둔 경우)
        const boxes = (p: Element): DOMRect[] => [...p.children].flatMap((c) => (getComputedStyle(c).display === 'contents' ? boxes(c) : [c.getBoundingClientRect()]));
        const rs = boxes(m).filter((r) => r.width || r.height);
        if (!rs.length) return;
        const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top));
        const r = Math.max(...rs.map((q) => q.right)), b = Math.max(...rs.map((q) => q.bottom));
        out.push({ n: m.dataset.sbpN || '', x: l - base.left + sx, y: t - base.top + sy, w: r - l, h: b - t, dx: 0, dy: 0 });
      });
      // 배지 자리 정하기: 기본은 상자 왼쪽 위. 다른 배지 · 글자 · 아이콘 · 입력 요소를 가리면
      // 위 줄에서 오른쪽으로 밀기 → 상자 왼쪽 바깥 → 오른쪽 바깥 → 한 줄 더 위 순서로 빈 자리를 찾는다 (배지 폭은 글자 수로 어림)
      type R = { l: number; t: number; r: number; b: number };
      // 배지는 상자 윗선 바로 위에 붙여 앉는다(배지 아래 끝 = 윗선, 왼쪽 끝 = 상자 왼쪽 끝): 번호가 그 영역 선에 붙어 줄이 맞아 보이고 안쪽 글자를 가리지 않게
      const BH = 18, OFF = BH + 1, bw = (n: string) => Math.max(18, 8 + n.length * 7);
      const hitArea = (a: R, c: R) => Math.max(0, Math.min(a.r, c.r) - Math.max(a.l, c.l)) * Math.max(0, Math.min(a.b, c.b) - Math.max(a.t, c.t));
      const rel = (q: DOMRect): R => ({ l: q.left - base.left + sx, t: q.top - base.top + sy, r: q.right - base.left + sx, b: q.bottom - base.top + sy });
      // 가리면 안 되는 것: 글자 줄 · 아이콘 · 입력 요소 (번호 층은 뺀다)
      const ink: R[] = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let tn = walk.nextNode(); tn; tn = walk.nextNode()) {
        if (!tn.textContent?.trim() || layer.current?.contains(tn)) continue;
        const rg = document.createRange();
        rg.selectNodeContents(tn);
        for (const q of rg.getClientRects()) if (q.width && q.height) ink.push(rel(q));
      }
      el.querySelectorAll('svg, input, img, textarea, select').forEach((x) => {
        if (layer.current?.contains(x)) return;
        const q = x.getBoundingClientRect();
        if (q.width && q.height) ink.push(rel(q));
      });
      const boxR = (m: (typeof out)[number]): R => ({ l: m.x, t: m.y, r: m.x + m.w, b: m.y + m.h });
      const inside = (a: R, c: R) => c.l <= a.l + 1 && c.t <= a.t + 1 && c.r >= a.r - 1 && c.b >= a.b - 1;
      const placed: R[] = out.filter((m) => !m.n.includes('-')).map((m) => ({ l: m.x - 30, t: m.y - 1, r: m.x - 30 + bw(m.n), b: m.y - 1 + BH }));
      // 목록 항목 · 입력 필드처럼 같은 상위 번호의 형제 상자가 세로로 쌓였으면(사이 24 이하), 배지를 위 모서리가 아니라 그 줄 왼쪽 바깥 · 세로 가운데에 둔다
      // (위 모서리에 두면 윗줄과 경계에 떠서 어느 줄 번호인지 헷갈린다. 선은 평소에 숨기므로 배지 자리만으로 알아보게)
      const parentN = (n: string) => n.slice(0, n.lastIndexOf('-'));
      const stacked = (m: (typeof out)[number]) =>
        out.some((o) => o !== m && o.n.includes('-') && parentN(o.n) === parentN(m.n) && Math.abs(o.x - m.x) < 3 && (Math.abs(o.y - (m.y + m.h)) <= 24 || Math.abs(m.y - (o.y + o.h)) <= 24));
      const sideDy = (m: (typeof out)[number]) => OFF + Math.round((m.h - BH) / 2);
      // 얕은 번호부터 자리를 정한다: 상위(1-1 · 1-2 …) 배지는 늘 제 상자 왼쪽 위 윗선에 두고, 하위 배지가 겹치면 하위가 같은 윗선을 따라 오른쪽으로 비킨다
      const depth = (n: string) => n.split('-').length;
      const order = out.filter((m) => m.n.includes('-')).sort((a, b) => depth(a.n) - depth(b.n) || a.y - b.y || a.x - b.x);
      for (const mk of order) {
        const me = boxR(mk), w = bw(mk.n);
        const side = stacked(mk);
        // 세로로 쌓인 줄: 왼쪽 바깥 → (좁은 줄이면) 줄 안 오른쪽 끝. 그 밖: 왼쪽 위 → 같은 윗선 오른쪽으로. 다 막히면 왼쪽 바깥 · 한 줄 위
        // (줄 안 오른쪽 끝은 폭과 상관없이 후보: 넓은 화면에서 줄 사이 윗선에 걸리면 어느 줄 번호인지 헷갈린다)
        const sideCands: [number, number][] = side ? [[-w - 4 + 1, sideDy(mk)], [mk.w - w - 6 + 1, sideDy(mk)]] : [];
        const cands: [number, number][] = [...sideCands, [0, 0]];
        for (let dx = 8; dx <= Math.max(0, mk.w - w); dx += 8) cands.push([dx, 0]);
        cands.push([-w - 4 + 1, 0], [0, -BH - 2]);
        let best: [number, number] = [0, 0], bestCost = Infinity;
        for (const [ci, [dx, dy]] of cands.entries()) {
          const a: R = { l: mk.x - 1 + dx, t: mk.y - OFF + dy, r: mk.x - 1 + dx + w, b: mk.y - OFF + dy + BH };
          const pad: R = { l: a.l - 3, t: a.t - 2, r: a.r + 3, b: a.b + 2 };
          let cost = 0;
          for (const q of placed) cost += hitArea(pad, q) * 100;
          // 제 상자 안의 그림(아이콘 · 입력)은 따지지 않는다: 배지는 제 상자에 붙어 읽히는 편이 낫다
          for (const q of ink) if (!inside(q, me)) cost += hitArea(a, q) * 10;
          // 줄 옆에 둘 때는 다른 번호 상자(제 상위 번호 상자는 빼고) 안에 들어가면 그 상자 번호로 읽히므로 피한다
          if (ci < sideCands.length) for (const o of out) if (o !== mk && !mk.n.startsWith(o.n + '-')) cost += hitArea(a, boxR(o)) * 50;
          if (a.l < 0 || a.t < 0 || a.r > Math.max(base.width, el.scrollWidth)) cost += 1e6;
          if (cost < bestCost) [best, bestCost] = [[dx, dy], cost];
          if (!cost) break;
        }
        [mk.dx, mk.dy] = best;
        placed.push({ l: mk.x - 1 + best[0], t: mk.y - OFF + best[1], r: mk.x - 1 + best[0] + w, b: mk.y - OFF + best[1] + BH });
      }
      setMarks(out);
    };
    // 크기 바뀜 · 늦게 그려지는 조각(Pin 등 재어서 붙이는 상자) · 글꼴 로드 뒤에 다시 잰다 (한 프레임에 한 번)
    let raf = 0;
    const later = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };
    measure();
    const ro = new ResizeObserver(later);
    ro.observe(el);
    const mo = new MutationObserver((list) => {
      if (list.some((m) => !layer.current?.contains(m.target))) later();
    });
    mo.observe(el, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class', 'aria-expanded'] });
    document.fonts?.ready.then(later);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
    };
  }, [show]);
  return (
    <div className="sbp-marks" aria-hidden="true" ref={layer} hidden={!show}>
      {marks.map((m, i) => (
        <span key={i} className={`sbp-mark${active === m.n ? ' on' : ''}${hand.has(m.n) ? ' hand' : ''}${m.n.includes('-') ? '' : ' top'}${m.n.split('-').length <= 2 ? ' big' : ''}`} style={{ left: m.x, top: m.y, width: m.w, height: m.h }}>
          <b onClick={() => pickNum(m.n)} title={`${m.n}번 디스크립션 보기${hand.has(m.n) ? ' · DS에 없어 직접 그림' : ''}`} style={m.dx || m.dy ? { left: m.dx - 1, top: m.dy - 19 } : undefined}>
            {m.n}
          </b>
        </span>
      ))}
    </div>
  );
}

/** 디스크립션 1차 초안 행 (없으면 null, 불러오는 중이면 undefined) */
function useDescRows(id: string) {
  const [rows, setRows] = useState<SbDescRow[] | null | undefined>(undefined);
  useEffect(() => {
    let on = true;
    setRows(undefined);
    loadDescriptions().then((m) => on && setRows(m[id] || null));
    return () => {
      on = false;
    };
  }, [id]);
  return rows;
}

const DRAWER_KEY = 'bss-ds-v2.sbp-desc-open';
/** 처음 상태: 고른 적이 있으면 그대로, 없으면 넓은 화면(본문이 붙인 창 옆에 넉넉히 남는 1680 이상)에서만 열어 둔다 */
const drawerDefault = () => {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(DRAWER_KEY);
  } catch {
    /* 저장소를 못 쓰면 화면 폭으로 */
  }
  return saved ? saved === '1' : window.matchMedia('(min-width: 1680px)').matches;
};

const WIN_KEY = 'bss-ds-v2.sbp-desc-win';
type Win = { x: number; y: number; w: number; h: number };
const WIN_MIN = { w: 320, h: 200 };
/** 창 전체가 화면 안에 있게 (크기 바꾸는 모서리까지 늘 손이 닿게) */
const clampWin = (r: Win): Win => {
  const vw = window.innerWidth, vh = window.innerHeight;
  const w = Math.max(WIN_MIN.w, Math.min(r.w, vw - 16)), h = Math.max(WIN_MIN.h, Math.min(r.h, vh - 16));
  return { w, h, x: Math.max(8, Math.min(r.x, vw - w - 8)), y: Math.max(8, Math.min(r.y, vh - h - 8)) };
};
const winSaved = (): Win | null => {
  try {
    const v = JSON.parse(localStorage.getItem(WIN_KEY) || 'null');
    return v && [v.x, v.y, v.w, v.h].every((n) => typeof n === 'number') ? clampWin(v) : null;
  } catch {
    return null;
  }
};
const winSave = (r: Win | null) => {
  try {
    if (r) localStorage.setItem(WIN_KEY, JSON.stringify(r));
    else localStorage.removeItem(WIN_KEY);
  } catch {
    /* 저장 못 해도 지금 화면에는 적용 */
  }
};

const MODE_KEY = 'bss-ds-v2.sbp-desc-mode';
const DOCKW_KEY = 'bss-ds-v2.sbp-desc-dockw';
const lsGet = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const lsSet = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* 저장 못 해도 지금 화면에는 적용 */
  }
};
/** 오른쪽에 붙인 폭: 320 이상, 본문(왼쪽 메뉴 제외)이 640 이상 남게, 최대 720 */
const clampDock = (w: number) => {
  const side = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sidebar-w')) || 240;
  const max = Math.max(320, Math.min(720, window.innerWidth - side - 640));
  return Math.round(Math.max(320, Math.min(w, max)));
};
/** 떠 있는 창을 이만큼 화면 오른쪽 끝에 가까이 놓으면 오른쪽에 붙는다 */
const SNAP = 24;

/**
 * 디스크립션 1차 초안 (Num. / Description): 미리보기 아래 단추로 여는 떠 있는 창.
 * 오른쪽에 붙이면 본문을 그 폭만큼 밀어 나란히 보인다(왼쪽 끝을 끌어 폭 조절, 화면이 좁으면 밀지 않고 겹쳐 붙는다).
 * 떠 있는 창을 화면 오른쪽 끝으로 끌어 놓아도 붙고, 붙은 창의 머리 줄을 끌어 내면 다시 뜬다. 본문 폭을 줄이지 않고 위에 뜬다.
 * 머리 줄을 끌어 옮기고, 아래 두 모서리를 끌어 크기를 바꾸며, 접으면 머리 줄만 남는다. 머리 줄을 두 번 누르면 처음 자리로. 위치 · 크기는 브라우저에 기억
 */
export function SbDescription({ id, nums = false, setNums, setActive = () => {} }: { id: string; nums?: boolean; setNums?: (v: boolean) => void; setActive?: (n: string | null) => void }) {
  const rows = useDescRows(id);
  const [open, setOpenState] = useState(drawerDefault);
  const [sel, setSel] = useState<string | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLElement>(null);
  const [win, setWin] = useState<Win | null>(winSaved);
  // 고른 적이 없으면 오른쪽에 붙여 연다: 떠 있는 창은 넓은 화면에서도 미리보기 오른쪽(표 끝 열 · 버튼)을 가린다. 붙이면 본문이 그 폭만큼 비켜 가려지는 곳이 없다
  const [dock, setDockState] = useState(() => (lsGet(MODE_KEY) ?? 'dock') === 'dock');
  const [dockW, setDockW] = useState(() => Number(lsGet(DOCKW_KEY)) || 420);
  const [snap, setSnap] = useState(false);
  const setDock = (v: boolean) => {
    setDockState(v);
    lsSet(MODE_KEY, v ? 'dock' : 'float');
  };
  // 오른쪽에 붙어 열려 있으면 본문을 그 폭만큼 민다 (CSS: body.sbp-dock-on · --sbp-dock-w, 화면 폭이 바뀌면 폭을 다시 맞춘다)
  const docked = open && dock && rows !== null;
  useEffect(() => {
    if (!docked) return;
    const root = document.documentElement;
    const fit = () => root.style.setProperty('--sbp-dock-w', `${clampDock(dockW)}px`);
    fit();
    document.body.classList.add('sbp-dock-on');
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      document.body.classList.remove('sbp-dock-on');
    };
  }, [docked, dockW]);
  // 창 폭이 바뀌면 화면 안으로 다시 맞춘다
  useEffect(() => {
    const fit = () => setWin((r) => (r ? clampWin(r) : r));
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  /** 끌기: 'move' = 옮기기(붙은 창은 끌어 내면 뜬다), 'sw' · 'se' = 떠 있는 창 아래 모서리로 크기, 'w' = 붙은 창 왼쪽 끝으로 폭 */
  const drag = (mode: 'move' | 'sw' | 'se' | 'w') => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (mode === 'move' && (e.target as HTMLElement).closest('button'))) return;
    const el = box.current;
    if (!el) return;
    e.preventDefault();
    const a = el.getBoundingClientRect();
    let start: Win = { x: a.left, y: a.top, w: a.width, h: a.height };
    let sx = e.clientX, sy = e.clientY;
    const t = e.currentTarget;
    t.setPointerCapture(e.pointerId);
    let last = start;
    let floating = !dock;
    let dw = a.width;
    const near = (x: number) => x >= window.innerWidth - SNAP;
    const move = (ev: PointerEvent) => {
      if (mode === 'w') {
        dw = clampDock(window.innerWidth - ev.clientX);
        setDockW(dw);
        return;
      }
      if (mode === 'move' && !floating) {
        // 붙은 창: 30 넘게 끌면 떼어 내 손 아래에 떠 있는 창으로
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 30) return;
        const prev = winSaved();
        const w = prev?.w ?? 432, h = prev?.h ?? Math.min(736, window.innerHeight - 160);
        start = clampWin({ x: ev.clientX - Math.min(120, w / 2), y: ev.clientY - 20, w, h });
        sx = ev.clientX;
        sy = ev.clientY;
        floating = true;
        setDock(false);
        setWin(start);
        last = start;
        return;
      }
      if (mode === 'move') setSnap(near(ev.clientX));
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      const r =
        mode === 'move'
          ? { ...start, x: start.x + dx, y: start.y + dy }
          : mode === 'se'
            ? { ...start, w: start.w + dx, h: start.h + dy }
            : { ...start, x: start.x + Math.min(dx, start.w - WIN_MIN.w), w: start.w - dx, h: start.h + dy };
      if (mode !== 'move') {
        // 크기를 바꿀 때는 자리를 밀지 않고 화면 끝까지만 늘린다
        const vw = window.innerWidth, vh = window.innerHeight;
        r.h = Math.max(WIN_MIN.h, Math.min(r.h, vh - r.y - 8));
        if (mode === 'se') r.w = Math.max(WIN_MIN.w, Math.min(r.w, vw - r.x - 8));
        else if (r.x < 8) {
          r.w -= 8 - r.x;
          r.x = 8;
        }
      }
      last = clampWin(r);
      setWin(last);
    };
    const up = (ev: PointerEvent) => {
      t.removeEventListener('pointermove', move);
      t.removeEventListener('pointerup', up);
      t.removeEventListener('pointercancel', up);
      setSnap(false);
      if (mode === 'w') {
        lsSet(DOCKW_KEY, String(dw));
        return;
      }
      if (!floating) return;
      winSave(last);
      // 오른쪽 끝에 놓으면 붙인다
      if (mode === 'move' && ev.type === 'pointerup' && near(ev.clientX)) setDock(true);
    };
    t.addEventListener('pointermove', move);
    t.addEventListener('pointerup', up);
    t.addEventListener('pointercancel', up);
  };
  const resetWin = () => {
    setWin(null);
    winSave(null);
  };
  const setOpen = (v: boolean) => {
    setOpenState(v);
    try {
      localStorage.setItem(DRAWER_KEY, v ? '1' : '0');
    } catch {
      /* 저장 못 해도 지금 화면에는 적용 */
    }
  };
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  });
  // 배지 · [@번호]를 누르면: 서랍을 열고 그 행을 고른 채 보이는 곳으로
  useEffect(() => {
    const on = (e: Event) => {
      const n = (e as CustomEvent<string>).detail;
      setOpen(true);
      setSel(n);
      setActive(n);
      requestAnimationFrame(() => {
        const b = body.current, row = b?.querySelector<HTMLElement>(`[data-num="${n}"]`);
        if (b && row) b.scrollTo({ top: b.scrollTop + row.getBoundingClientRect().top - b.getBoundingClientRect().top - 8, behavior: 'smooth' });
      });
    };
    window.addEventListener('sbp-pick', on);
    return () => window.removeEventListener('sbp-pick', on);
  });
  useEffect(() => setSel(null), [id]);
  if (rows === null) return null;
  const copy = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (rows) copyText(descText(rows), e.currentTarget.closest('aside'));
  };
  return (
    <>
      {/* 디스크립션 열기: 화면 오른쪽 아래에 떠 있는 버튼 (창이 열리면 숨김, 닫기는 창 머리의 X) */}
      {open ? null : (
        <button type="button" className="sbp-desc-fab" aria-expanded={false} aria-controls="sbp-desc-drawer" onClick={() => setOpen(true)} title="디스크립션 열기">
          <Icon name="line/side-panel" size={16} />
          디스크립션
        </button>
      )}
      <aside
        id="sbp-desc-drawer"
        ref={box}
        className={`sbp-drawer${open ? ' open' : ''}${dock ? ' docked' : ''}${snap ? ' snap' : ''}`}
        aria-label="디스크립션"
        hidden={!open}
        style={!dock && win ? { left: win.x, top: win.y, width: win.w, height: win.h, right: 'auto', bottom: 'auto' } : undefined}
      >
        <div
          className="sbp-drawer-head"
          onPointerDown={drag('move')}
          onDoubleClick={(e) => !dock && !(e.target as HTMLElement).closest('button') && resetWin()}
          title={dock ? '끌어 내면 떠 있는 창으로' : '끌어서 옮기기 · 오른쪽 끝에 놓으면 붙이기 · 두 번 누르면 처음 자리로'}
        >
          <b className="sbp-drawer-t">디스크립션</b>
          {/* 머리 오른쪽: 복사 · 오른쪽 고정(핀 토글, 시안 7-2 B-14) · 닫기 — DS Button iconPlain large(칸 20) */}
          <Button type="iconPlain" size="large" icon="line/copy" label="디스크립션 복사" title="디스크립션 복사" onClick={copy} disabled={!rows} />
          <button type="button" className={`sbp-pin${dock ? ' on' : ''}`} aria-pressed={dock} aria-label="오른쪽에 고정" title={dock ? '끄면 떠 있는 창으로 바뀌어 끌어 옮길 수 있음' : '켜면 화면 오른쪽에 붙여 고정'} onClick={() => setDock(!dock)}>
            <svg data-pi="draft/pin" width="20" height="20" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 2.5h4M6.8 2.5v3.7L4.8 8.6v1h6.4v-1L9.2 6.2V2.5M8 9.6v3.9" />
            </svg>
          </button>
          <Button className="sbp-x" type="iconPlain" size="large" icon="line/close" label="디스크립션 닫기" title="디스크립션 닫기" onClick={() => setOpen(false)} />
        </div>
        <div className="sbp-drawer-body" ref={body}>
          {/* 기준 자료 상자(시안 Y-55 ①: 회색 면 · 제목. 건수(N행)는 쓸모없어 뺌 — 12-22 사용자) · 그 아래 오른쪽 끝 '번호 표시' 스위치(Y-55 ②: 글 → 스위치) */}
          <div className="sbp-d-src">
            <p className="sbp-d-src-h">
              1차 초안
            </p>
            <p className="sbp-d-src-n">
              <Badge type="basic" tone="highlight" label="AI 판단" /> 스펙 근거 없이 AI가 정한 줄 · <Badge type="basic" tone="warning" label="추후 결정" /> (TBD) 줄이 있는 항목 · 그림의 번호나 [@번호]를 누르면 그 항목으로
            </p>
          </div>
          {setNums ? (
            <label className="sbp-d-opt">
              번호 표시
              <Switch size="small" selection={nums ? 'checked' : 'unchecked'} onSelectionChange={(v) => setNums(v === 'checked')} aria-label="상태 그림에 번호 표시" />
            </label>
          ) : null}
          {rows === undefined ? (
            <p className="note">불러오는 중…</p>
          ) : (
            <table className="data sbp-desc">
              <thead>
                <tr>
                  <th>Num</th>
                  <th>디스크립션</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.num} data-num={r.num} className={r.num === sel ? 'on' : undefined} onClick={() => { setSel(r.num); setActive(r.num); }} onMouseEnter={() => setActive(r.num)} onMouseLeave={() => setActive(sel)}>
                    <td className="sbp-d-n">{r.num}</td>
                    <td>
                      <b className="sbp-d-title">
                        {r.title}
                        {/\(TBD\)/.test(r.body) ? <Badge className="sbp-d-tbdb" type="basic" tone="warning" label="추후 결정" /> : null}
                        {sbMissing(id).filter((x) => x.nums.includes(r.num)).map((x) => <Badge key={x.name} className="sbp-d-tbdb" type="basic" tone="attention" label={MISS_LEVEL[x.level].label} title={`${x.name} · ${x.note}`} />)}
                      </b>
                      {r.body.split('\n').map((l, i) => (
                        <DescLine key={i} l={l} />
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {dock ? (
          <span className="sbp-drawer-grip w" aria-hidden="true" title="끌어서 폭 조절" onPointerDown={drag('w')} />
        ) : (
          <>
            <span className="sbp-drawer-grip sw" aria-hidden="true" onPointerDown={drag('sw')} />
            <span className="sbp-drawer-grip se" aria-hidden="true" onPointerDown={drag('se')} />
          </>
        )}
      </aside>
    </>
  );
}

/** 요약에 넣을 "쓸 때" 한 문장: 사용 기준 글에서 "무엇"과 겹치는 문장은 빼고, 쓰는 때 · 경우를 말하는 첫 문장 (표 · 원문 전체는 아래 Guidelines) */
function useLine(text: string, summary: string) {
  const norm = (x: string) => x.replace(/[\s*`.]/g, '');
  const sum = norm(summary);
  const sents = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('|'))
    .flatMap((l) => l.replace(/^- /, '').split(/(?<=\.)\s+/))
    .map((x) => x.trim())
    .filter(Boolean);
  const fresh = sents.filter((x) => {
    const n = norm(x);
    return !(n.startsWith(sum.slice(0, 20)) || sum.startsWith(n.slice(0, 20)));
  });
  // 구조 설명(굵은 제목으로 시작) 말고, 쓰는 때 · 경우를 말하는 문장만. 없으면 빼고 "무엇"에 맡긴다
  return fresh.find((x) => !x.startsWith('**') && /(때|경우)/.test(x) && /(쓴다|사용한다)\.?$/.test(x)) ?? '';
}
/** 기준 한 줄은 첫 문장만 (원문 전체는 아래 Guidelines) */
const firstOf = (x: string) => x.split(/(?<=\.)\s+/)[0];

/** 요약에 보이는 개수 (나머지는 아래 Guidelines) */
const SUM_MAX = 3;

/** 핵심 요약 (항목 문서 틀의 맨 위): 무엇 · 쓸 때(한 문장) · 꼭 지킬 기준(3개) · 관련 블록(3개). 원문 전체는 아래 Guidelines */
function PatternSummary({ p, secs }: { p: SbPattern; secs: SbSection[] }) {
  const d = describe(p.id, secs);
  const top = d.rules.slice(0, SUM_MAX).map(firstOf);
  const use = useLine(d.text, p.summary);
  const rel = d.related.slice(0, SUM_MAX).map(firstOf);
  return (
    <section className="ai-sum" id="summary" aria-labelledby="summary-h" data-ai-summary={sbRoute(p.id)}>
      <div className="ai-sum-head">
        <h2 id="summary-h">핵심 요약</h2>
        <span className="ai-sum-tag">AI가 먼저 읽는 부분 · 스펙에서 뽑음</span>
      </div>
      <dl className="ai-sum-grid">
        <dt>무엇</dt>
        <dd>
          <b>{p.id}</b> · {p.summary}
        </dd>
        {use ? (
          <>
            <dt>쓸 때</dt>
            <dd>{inline(use)}</dd>
          </>
        ) : null}
        {top.length ? (
          <>
            <dt>꼭 지킬 기준</dt>
            <dd>
              <ul>{top.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>
              {d.rules.length > top.length ? <p className="note">전체 {d.rules.length}개는 아래 Guidelines에 있습니다.</p> : null}
            </dd>
          </>
        ) : null}
        {rel.length ? (
          <>
            <dt>관련 블록</dt>
            <dd>
              <ul>{rel.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>
              {d.related.length > rel.length ? <p className="note">나머지 {d.related.length - rel.length}개는 아래 Guidelines에 있습니다.</p> : null}
            </dd>
          </>
        ) : null}
      </dl>
    </section>
  );
}

/** 본문 01~05. 스펙 묶음을 섹션에 나눠 담는다: 구조 → Anatomy, 상태별 화면 → Properties, 사용 기준 · 규칙 → Guidelines, DS 연결 · 사용 컴포넌트 → 개발 정보, 이 블록을 안에 넣는 SB 블록 → Usage */
function PatternBody({ p, secs, base, comps }: { p: SbPattern; secs: SbSection[]; base: string | null | undefined; comps: string[] }) {
  const skip = (s: SbSection) => s.title === USE;
  const n = specCount(secs, skip);
  const usedBy = sbPatterns.filter((x) => x.subpatterns.includes(p.id));
  const spec = (only: G[]) => <SpecNeat secs={secs} inline={inline} skip={skip} only={only} />;
  return (
    <>
      {n.place + n.build + n.behave ? (
        <>
          <h2 className="sec-n">Anatomy</h2>
          {spec(['place', 'build', 'behave'])}
        </>
      ) : null}
      {n.states ? (
        <>
          <h2 className="sec-n">Properties</h2>
          {spec(['states'])}
        </>
      ) : null}
      {n.use || n.rules ? (
        <>
          <h2 className="sec-n">Guidelines</h2>
          {spec(['use', 'rules'])}
          <SbPolicy id={p.id} />
        </>
      ) : (
        <SbPolicy id={p.id} head />
      )}
      <h2 className="sec-n">개발 정보</h2>
      <BlockJsonBar id={p.id} />
      <h3>DS라이브러리 연결</h3>
      <dl className="kv">
        <dt>바탕 DS</dt>
        <dd>{base ? <CodeLink code={base} /> : '없음 (DS라이브러리에 맞는 블록이 아직 없음)'}</dd>
        <dt>쓰는 DS 컴포넌트</dt>
        <dd>{comps.length ? <CompGroups comps={comps} /> : '없음 (다른 SB 블록을 조합)'}</dd>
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
      <SbKeysView id={p.id} />
      <SbDiffs id={p.id} />
      <MasterInfo code={p.id} />
      {p.guides?.length ? (
        <>
          <h3>근거 가이드</h3>
          <p className="chips">{joinNodes(p.guides.map((g) => <a key={g} href={`#${guideRoute(g)}`}>{guideDoc(g)?.title || g}</a>), ' · ')}</p>
        </>
      ) : null}
      {n.parts ? spec(['parts']) : null}
      {usedBy.length ? (
        <>
          <h2 className="sec-n">Usage</h2>
          <SbUsedBy list={usedBy} />
        </>
      ) : null}
    </>
  );
}

/* DS · UX 패턴과 다른 점 — SB라이브러리는 기획자가 쓴 스펙이라 DS라이브러리(컴포넌트 · 블록) · UX 패턴 가이드와 다를 수 있다.
   확인용으로 표시만 하고 SB 원문은 고치지 않는다(12-22 사용자). 데이터 catalog/sb-ds-check.json, 인용 원문 확인 scripts/check/sbcheck.mjs */
const DIFF_ID = 'sb-diff';
const DIFF_LEVEL = { conflict: { label: '충돌', tone: 'danger', desc: '둘 다 지킬 수 없음' }, check: { label: '확인', tone: 'warning', desc: '해석이 갈림 · 정해야 함' } } as const;
const diffCount = (id: string) => {
  const d = sbDiff(id);
  return d ? { d, conflict: d.items.filter((x) => x.level === 'conflict').length, check: d.items.filter((x) => x.level === 'check').length } : null;
};

/** 제목 아래 한 줄: 다른 점 개수 → 누르면 개발 정보 › DS · UX 패턴과 다른 점으로 */
function SbDiffBar({ id }: { id: string }) {
  const n = diffCount(id);
  if (!n || !n.d.items.length) return null;
  const go = () => document.getElementById(DIFF_ID)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  return (
    <p className="sbp-diffbar">
      <b>DS · UX 패턴과 다른 점</b>
      {n.conflict ? <Badge type="basic" tone="danger" label={`충돌 ${n.conflict}`} /> : null}
      {n.check ? <Badge type="basic" tone="warning" label={`확인 ${n.check}`} /> : null}
      <span className="note">기획 스펙이 DS라이브러리 · UX 패턴 가이드와 다른 곳 · 확인용 표시 · 점검 {n.d.checked}</span>
      <Button className="sbp-diffbar-go" type="text" appearance="accent" size="medium" label="보기" showTrailingIcon trailingIcon="line/chevron-down" onClick={go} />
    </p>
  );
}

/** 인용의 출처 이름 (DS · 가이드는 그 문서로 링크) */
function DiffSrc({ r, self }: { r: SbDiffRef; self: string }) {
  const code = r.code || '';
  if (r.kind === 'spec' || r.kind === 'desc') {
    const what = r.kind === 'spec' ? '스펙' : '디스크립션';
    return code === self ? <>이 블록 {what}</> : <><SbLink id={code} /> {what}</>;
  }
  if (r.kind === 'comp' || r.kind === 'block') {
    const it = P.item(r.kind === 'comp' ? `c-${code}` : code);
    return <>{it ? <a href={`#${it.code}`}>{it.name}</a> : code} {r.kind === 'comp' ? '컴포넌트' : 'DS 블록'}</>;
  }
  if (r.kind === 'ux') {
    const g = guideDoc(code);
    return <>{g ? <a href={`#${guideRoute(code)}`}>{g.title}</a> : code} · UX 패턴 가이드</>;
  }
  return <>DS 확인</>;
}

function DiffRefs({ list, self }: { list: SbDiffRef[]; self: string }) {
  return (
    <ul className="sbd-refs">
      {list.map((r, i) => (
        <li key={i}>
          {r.kind === 'fact' ? <span>{r.text}</span> : <q>{r.quote}</q>}
          <span className="sbd-src">
            <DiffSrc r={r} self={self} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** 개발 정보 › DS · UX 패턴과 다른 점 */
function SbDiffs({ id }: { id: string }) {
  const n = diffCount(id);
  if (!n) return null;
  if (!n.d.items.length)
    return (
      <>
        <h3 id={DIFF_ID}>DS · UX 패턴과 다른 점</h3>
        <p className="note sbd-lead">점검 결과 DS라이브러리 · UX 패턴 가이드와 다른 점이 없습니다. 점검 {n.d.checked}</p>
      </>
    );
  return (
    <>
      <h3 id={DIFF_ID}>DS · UX 패턴과 다른 점</h3>
      <p className="note sbd-lead">
        SB 블록 스펙은 기획자가 쓴 것이라 DS라이브러리 · UX 패턴 가이드와 다를 수 있습니다. 확인용 표시이며 SB 원문은 고치지 않습니다. 인용은 원문 그대로이고, 원문이 바뀌면 검사가 다시 점검하라고 알립니다.
        <br />
        {(['conflict', 'check'] as const).map((l) => (n[l] ? <span key={l} className="sbd-legend"><Badge type="basic" tone={DIFF_LEVEL[l].tone} label={`${DIFF_LEVEL[l].label} ${n[l]}`} /> {DIFF_LEVEL[l].desc}</span> : null))}
        <span className="sbd-legend">점검 {n.d.checked}</span>
      </p>
      <ul className="sbd-list">
        {n.d.items.map((it, i) => (
          <li key={i} className={`sbd-item ${it.level}`}>
            <div className="sbd-head">
              <Badge type="basic" tone={DIFF_LEVEL[it.level].tone} label={DIFF_LEVEL[it.level].label} />
              <b>{it.topic}</b>
            </div>
            <dl className="sbd-grid">
              <dt>SB 블록</dt>
              <dd><DiffRefs list={it.sb} self={id} /></dd>
              <dt>DS · UX</dt>
              <dd><DiffRefs list={it.ds} self={id} /></dd>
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

/** DS 컴포넌트 · 블록 문서의 Usage 안: 이 코드를 쓰는 SB 블록 */
export function SbUsedBy({ list }: { list: SbPattern[] }) {
  if (!list.length) return null;
  return (
    <>
      <h3>쓰는 SB 블록</h3>
      <p className="chips sb-used">{list.map((x) => <a key={x.id} href={`#${sbRoute(x.id)}`} className="tagl">{x.id}</a>)}</p>
    </>
  );
}
