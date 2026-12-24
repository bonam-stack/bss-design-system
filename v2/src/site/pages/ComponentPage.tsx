// 컴포넌트 페이지 (SEED 문서형): 미리보기 → Anatomy → Properties → Guidelines → Usage → 개발 정보.
// 미리보기 · 예시는 모두 src/ds/components의 React 컴포넌트로 그린다. 포털에 게시된 코드가 있으면 그 코드로 그린다.
// DS 담당자은 같은 페이지에서 코드를 고치고(미리보기 · 예시가 바로 바뀜) Figma 원본과 견준 뒤 초안으로 저장한다.
import { Component as ReactComponent, createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { CtlGroup, CtlIcon, CtlRow, CtlSelect, CtlText, CtlToggle } from '../controls';
import type { SiteComponent, Guide, GuideRow } from '../data';
import { patterns } from '../data';
import * as P from '../portal/store';
import { usePortal } from '../portal/ctx';
import type { ComponentData, Layer, PropValues } from '../../ds/figma/types';
import { analyze, defaultSelection, defaultValues, findVariant, fixSelection, optionsFor, propPlaces, propsFor, usedProps, variantOf } from '../../ds/figma/variants';
import { isRenderable } from '../../ds/figma/tree';
import { FigmaView } from '../../ds/figma/FigmaView';
import { compile, fileOf, fixSlot, liveComponent, repoSource, sampleFor, slotDefaults, slotProps } from '../live';
import { editWithChat, getApiKey, setApiKey } from '../codechat';
import type { ChatTurn } from '../codechat';
import type { LiveComponent, Meta, SlotMeta, SlotValue } from '../live';
import { CopyBtn, DraftBox, FlagChip, EditBtn, Editable, TextEditToggle, TextScope, TocInline, UxRef, copy, figmaUrl, propKey, textKey, Crumb, CodeLink, human, Table } from '../ui';
import { MotionDemo } from '../motionDemos';
import { MOTION, usersOf } from '../tokenUse';
import { AiSummary } from './AiSummary';
import { Badge } from '../../ds';
import { CompChecks, CompEditor, CompRules, CompUsage, GuideEditor, applyGuide, compRules } from './compPortal';
import { DescFact, SbDescription, useDescRows } from './SbPatternPage';
import { PolicyDiffs, PolicyFact, PolicyMark, policyDiff, policyLegend, policyRowNote } from './PolicyDiff';
import { dsDescId } from '../sbp/data';
import { ZoomCanvas } from '../ZoomCanvas';
import { familyOf } from '../family';

type Sel = Record<string, string>;

// ---------- 지금 그릴 React 컴포넌트 ----------

interface Live {
  C: LiveComponent | null;
  meta: Meta;
  /** 변형 · 불리언 값 · 글 → 컴포넌트 속성 */
  props: (sel: Sel, values?: PropValues, texts?: Record<string, string>) => Record<string, unknown>;
}
const LiveCtx = createContext<Live>(null as unknown as Live);

function makeLive(c: ComponentData, C: LiveComponent | null): Live {
  const meta: Meta = C?.meta || { texts: {} };
  const top = new Map(c.props.map((p) => [p.figmaName, p]));
  const defV = defaultValues(c);
  return {
    C,
    meta,
    props: (sel, values = defV, texts = meta.texts) => {
      const out: Record<string, unknown> = { ...sel };
      for (const [fig, v] of Object.entries(values)) {
        const p = top.get(fig);
        if (p && p.type === 'boolean') out[p.name] = v;
      }
      for (const [k, v] of Object.entries(texts)) if (k !== 'value' || v) out[k === 'value' ? 'defaultValue' : k] = v;
      // 상태를 고정한 예시에는 그 상태다운 값(entered → 'Text')을 넣는다
      const sample = sampleFor(meta, sel);
      if (sample && !texts.value) Object.assign(out, sample);
      return out;
    },
  };
}

/** 고친 코드에서 렌더 오류가 나도 페이지가 멈추지 않게 */
export class Boundary extends ReactComponent<{ resetKey: string; children: ReactNode }, { error: string | null; key: string }> {
  state = { error: null as string | null, key: this.props.resetKey };
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  static getDerivedStateFromProps(p: { resetKey: string }, s: { key: string }) {
    return p.resetKey !== s.key ? { error: null, key: p.resetKey } : null;
  }
  render() {
    return this.state.error ? <span className="error">그리는 중 오류: {this.state.error}</span> : this.props.children;
  }
}

/** 컴포넌트 하나 그리기 (문서 예시는 interactive=false: 포인터 · 키보드를 받지 않는다) */
function Render({ sel, values, texts, interactive = true, extra, k }: { sel: Sel; values?: PropValues; texts?: Record<string, string>; interactive?: boolean; extra?: Record<string, unknown>; k?: string }) {
  const live = useContext(LiveCtx);
  if (!live.C) return <span className="error">React 컴포넌트가 없습니다</span>;
  const C = live.C;
  const props = live.props(sel, values, texts);
  const el = (
    <Boundary resetKey={String(C)}>
      <C key={k ?? JSON.stringify(props.defaultValue ?? '')} {...props} {...extra} />
    </Boundary>
  );
  return interactive ? el : <span {...{ inert: '' }} style={{ display: 'contents', pointerEvents: 'none' }}>{el}</span>;
}

const jsxValue = (v: unknown) => (typeof v === 'boolean' ? `{${v}}` : typeof v === 'string' && !/["\n]/.test(v) ? `"${v}"` : `{${JSON.stringify(v)}}`);

/** 이 미리보기를 그대로 쓰는 JSX (기본값과 다른 속성만) */
function reactCode(name: string, c: ComponentData, meta: Meta, sel: Sel, values: PropValues, texts: Record<string, string>, slotV: Record<string, SlotValue> = {}) {
  const def = defaultSelection(c);
  const defV = defaultValues(c);
  const attrs: string[] = [];
  for (const p of c.props) {
    if (p.type === 'variant' && sel[p.name] !== def[p.name]) attrs.push(`${p.name}=${jsxValue(sel[p.name])}`);
    if (p.type === 'boolean' && values[p.figmaName] !== defV[p.figmaName]) attrs.push(`${p.name}=${jsxValue(values[p.figmaName])}`);
  }
  for (const [k, v] of Object.entries(texts)) if (v !== (meta.texts[k] ?? meta.icons?.[k] ?? '')) attrs.push(`${k === 'value' ? 'defaultValue' : k}=${jsxValue(v)}`);
  // 슬롯 칸에서 바꾼 값 (기본값과 다른 것만)
  const sp = slotProps(meta.slot, slotV);
  for (const ct of meta.slot?.controls || []) if (JSON.stringify(slotV[ct.prop] ?? ct.default) !== JSON.stringify(ct.default)) attrs.push(`${ct.prop}=${jsxValue(sp[ct.prop])}`);
  const open = attrs.length > 2 ? `<${name}\n${attrs.map((a) => `  ${a}`).join('\n')}\n/>` : `<${name}${attrs.length ? ` ${attrs.join(' ')}` : ''} />`;
  return `import { ${name} } from './ds'; // 이 저장소의 src/ds\n\n${open}`;
}

/** 함께 보는 컴포넌트를 바꾼 직후, 미리보기가 화면에 있던 높이 (새 페이지가 같은 자리에 미리보기를 놓는다) */
let famSbTop: number | null = null;
const scrollParent = (el: HTMLElement | null): HTMLElement | Window => {
  for (let e = el?.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight) return e;
  return window;
};

/** 함께 보는 컴포넌트 고르기 (Radio · RadioGroup): 고르면 그 컴포넌트 문서로 바뀐다 (주소도 바뀌어 공유 가능, 미리보기 자리는 유지) */
function FamilyBar({ k }: { k: string }) {
  const fam = familyOf(k);
  if (fam.length < 2) return null;
  return (
    <div className="sb-fam">
      <span>컴포넌트</span>
      <div className="seg" role="group" aria-label="함께 보는 컴포넌트">
        {fam.map((f) => {
          const it = P.itemByKey(f);
          return (
            <button
              key={f}
              type="button"
              aria-pressed={f === k}
              onClick={(e) => {
                if (f === k) return;
                famSbTop = (e.currentTarget.closest('.sb') as HTMLElement | null)?.getBoundingClientRect().top ?? null;
                location.hash = it?.code || `c-${f}`;
              }}
            >
              {it?.name || f}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function ComponentPage({ sc }: { sc: SiteComponent }) {
  const base = sc.data;
  const key = base.key;
  const c = (P.comp(key) as ComponentData & { figmaSyncedAt?: string }) || base;
  // 편집을 켜기 전에는 보기 역할과 같은 화면 (게시본만). 켜면 초안 글 · 담당 칸 · 코드 채팅이 나온다
  const { ui, can, role, act, closeEdit, textEdit } = usePortal();
  const g = useMemo(() => applyGuide(key, sc.guide, textEdit), [key, sc.guide, textEdit, P.revision()]); // eslint-disable-line react-hooks/exhaustive-deps
  const ok = isRenderable(base);
  const a = analyze(base);

  // 게시된 코드 → 저장소 코드 순. DS 담당자이 편집 중이면 편집 중인 코드
  const repo = repoSource(sc.name);
  const published = P.publishedCode(key);
  const current = published ?? repo;
  const pubCompiled = published ? compile(sc.name, published) : null;
  const editing = ui.edit === `code:${key}`;
  const [draftSrc, setDraftSrc] = useState<string | null>(null);
  const openDraft = P.openDraft('code', key);
  const editorSrc = draftSrc ?? openDraft?.after.source ?? current;
  const editCompiled = editing ? compile(sc.name, editorSrc) : null;
  // 게시본 · 쓰는 컴포넌트(Button 등)의 게시본까지 반영한 컴포넌트
  const C = (editing && editCompiled?.Component) || liveComponent(sc.name) || pubCompiled?.Component || sc.Component;
  const live = useMemo(() => makeLive(base, C), [base, C]);

  const [sel, setSel] = useState<Sel>(() => fixSelection(base, defaultSelection(base)));
  const [values, setValues] = useState<PropValues>(() => defaultValues(base));
  const [texts, setTexts] = useState<Record<string, string>>(() => ({ ...live.meta.texts, ...live.meta.icons }));
  const [slotV, setSlotV] = useState<Record<string, SlotValue>>(() => slotDefaults(live.meta.slot));
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [compare, setCompare] = useState(false);
  const sbRef = useRef<HTMLElement>(null);
  const update = (next: Sel) => setSel(fixSelection(base, next));
  // 함께 보는 컴포넌트에서 넘어왔으면 미리보기를 고르기 전 높이에 다시 놓는다
  useLayoutEffect(() => {
    if (famSbTop === null) return;
    const want = famSbTop;
    famSbTop = null;
    const place = () => {
      const el = sbRef.current;
      if (!el) return;
      const d = el.getBoundingClientRect().top - want;
      if (Math.abs(d) > 1) scrollParent(el).scrollBy(0, d);
    };
    place();
    requestAnimationFrame(() => requestAnimationFrame(place));
  }, []);
  const showVariant = (props: Sel) => {
    update({ ...sel, ...props });
    setTab('code');
    sbRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const ru = compRules(key);
  const itemMeaning = P.itemByKey(key)?.meaning;
  const itemCode = P.itemByKey(key)?.code;
  // 디스크립션 (catalog/ds-descriptions, SB 블록 디스크립션과 같은 형식 · 같은 창)
  const descId = itemCode ? dsDescId(itemCode) : null;
  // 정책과 다른 점 목록의 번호 단추에 보일 부품 이름 (디스크립션 행 제목)
  const descRows = useDescRows(descId || '');
  const descTitles = useMemo(() => Object.fromEntries((descRows || []).map((r) => [r.num, r.title])), [descRows]);
  const onSel = (v: string) => a.selectProp && update({ ...sel, [a.selectProp.name]: v });

  const saveDraft = () =>
    act(() => P.draftCode(role, key, fileOf(sc.name), editorSrc, repo), (d) => `초안 ${d.id} 저장 · 관리자가 배포하면 모두에게 반영`).then((d) => {
      if (d) {
        setDraftSrc(null);
        closeEdit();
      }
    });

  return (
    <TextScope.Provider value={{ key, name: base.name }}>
    <LiveCtx.Provider value={live}>
      <Crumb fallback="컴포넌트" />
      <div className="h1-row">
        <Editable as="h1" path="title" label="컴포넌트 제목" value={(textEdit && itemCode ? P.openDraft('item', itemCode)?.after.name : undefined) || P.itemByKey(key)?.name || base.name} onSave={itemCode ? (v) => P.draftItem(role, itemCode, { name: v.trim() }) : undefined} />
        {itemCode ? <FlagChip code={itemCode} /> : null}
        <TextEditToggle />
      </div>
      <Editable as="p" className="lead" path="lead" label="페이지 설명" value={(textEdit && itemCode ? P.openDraft('item', itemCode)?.after.meaning : undefined) || itemMeaning || c.description || ''} onSave={itemCode ? (v) => P.draftItem(role, itemCode, { meaning: v }) : undefined} />
      <CompChecks c={c} hasGuide={!!sc.guide} />
      {descId || policyDiff(key) ? (
        <dl className="bk-facts">
          {descId ? <DescFact id={descId} /> : null}
          <PolicyFact k={key} />
        </dl>
      ) : null}
      <TocInline />
      <PatternLinks k={key} />
      <CompEditor c={c} />
      {ok ? (
        <>
          <section className="sb" id="sb" ref={sbRef}>
            <FamilyBar k={key} />
            <div className="sb-tabs" role="tablist">
              {(['preview', 'code'] as const).map((t) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>
                  {t === 'preview' ? '미리보기' : '코드'}
                </button>
              ))}
              <label className="sb-compare">
                <input type="checkbox" checked={compare} onChange={(e) => setCompare(e.target.checked)} /> Figma 원본과 나란히
              </label>
            </div>
            {tab === 'preview' ? (
              <div className="sb-body">
                <ZoomCanvas bare className={compare ? 'sb-canvas--compare' : ''}>
                  <figure className="sb-fig">
                    {compare ? <figcaption>React{editing ? ' · 편집 중' : published ? ' · 게시된 코드' : ''}</figcaption> : null}
                    <div className="sb-stage">
                      <Render sel={sel} values={values} texts={texts} extra={{ onSelectionChange: onSel, ...slotProps(live.meta.slot, slotV) }} />
                    </div>
                  </figure>
                  {compare ? (
                    <figure className="sb-fig">
                      <figcaption>Figma 원본</figcaption>
                      <div className="sb-stage" {...{ inert: '' }}>
                        <FigmaView data={base} icons={sc.icons} selection={sel} values={values} />
                      </div>
                    </figure>
                  ) : null}
                </ZoomCanvas>
                <Controls c={base} icons={live.meta.icons} defaults={live.meta.texts} sel={sel} values={values} texts={texts} onSel={update} onValues={setValues} onTexts={setTexts} slot={live.meta.slot} slotV={slotV} onSlot={(v) => setSlotV(fixSlot(live.meta.slot, v))} />
              </div>
            ) : (
              <div className="sb-body sb-code">
                <CodeBlock label="사용 예" text={reactCode(sc.name, base, live.meta, sel, values, texts, slotV)} />
                <CodeBlock label={`${fileOf(sc.name)}${published ? ' (포털에 게시된 코드)' : ''}`} text={current} />
              </div>
            )}
          </section>
          {a.stateProp || a.selectProp ? <p className="note">마우스를 올리거나 누르고, 키보드 Tab으로 포커스해 보세요. 실제 입력 요소라 그대로 동작합니다.</p> : null}
          {textEdit && can('code') ? (
            <section className="ed-panel">
              <div className="ed-h">
                <b>컴포넌트 코드</b>
                <span>
                  {fileOf(sc.name)} · 고치면 위 미리보기와 아래 예시가 바로 바뀝니다. 초안으로 저장하면 관리자가 게시합니다{published ? ' · 지금 게시된 코드가 저장소 코드와 다릅니다' : ''}
                </span>
              </div>
              <div className="row">
                <EditBtn k={`code:${key}`} label="AI로 코드 고치기" />
                <a className="lnk" href={`#compare-${key}`}>
                  모든 변형 Figma와 비교
                </a>
              </div>
              {editing ? (
                <CodeChat
                  name={sc.name}
                  value={editorSrc}
                  onChange={setDraftSrc}
                  error={editCompiled?.error}
                  onSave={saveDraft}
                  onReset={() => setDraftSrc(current)}
                  onRepo={published ? () => setDraftSrc(repo) : undefined}
                  onCompare={() => {
                    setCompare(true);
                    setTab('preview');
                    sbRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                  }}
                />
              ) : null}
            </section>
          ) : (
            <DraftBox d={textEdit && !can('code') ? openDraft : null} />
          )}
        </>
      ) : (
        <p className="error">이 컴포넌트는 예전 형식 JSON이라 미리보기를 그릴 수 없어요. Figma 링크로 다시 읽으면 나타나요.</p>
      )}
      {textEdit && can('code') ? <DraftBox d={openDraft} /> : null}
      {/* 디스크립션 창: SB라이브러리 블록과 같은 창 (붙임 · 띄움, 번호 · 제목 · 본문) */}
      {descId ? <SbDescription id={descId} notes={policyRowNote(key)} legend={policyLegend(key)} /> : null}
      {/* 핵심 요약은 미리보기 아래 (2026-12-15) */}
      <AiSummary k={key} name={P.itemByKey(key)?.name || base.name} codeName={sc.name} meaning={itemMeaning || c.description || ''} props={base.props} policy={g?.policy} />
      <div id="guideBody">
        {g?.anatomy ? (
          <>
            <h2 className="sec-n">Anatomy</h2>
            <AnatomySection sc={sc} an={g.anatomy} desc={!!descId} />
          </>
        ) : null}
        <h2 className="sec-n">Properties</h2>
        {g?.states ? <StatesSection sc={sc} st={g.states} onCode={showVariant} /> : null}
        {g?.variants ? <VariantsSection sc={sc} vr={g.variants} onCode={showVariant} /> : null}
        {ok && !g?.states ? <Cases sc={sc} sel={sel} /> : null}
        {g?.spec ? <SpecSection sc={sc} sp={g.spec} /> : null}
        <h3>
          속성 목록 <span className="count">{base.props.length}</span>
        </h3>
        <div className="table-wrap">
          <table className="data pt-props">
            <thead>
              <tr>
                <th>이름</th>
                <th>타입</th>
                <th>기본값</th>
                <th>옵션</th>
              </tr>
            </thead>
            <tbody>
              {base.props.map((p) => (
                <tr key={p.name}>
                  <td className="mono">{p.type === 'slot' ? 'children' : p.name}</td>
                  <td>{p.type}</td>
                  <td className="mono">{JSON.stringify(p.default)}</td>
                  <td>{p.options ? <span className="pt-opts">{p.options.map((o) => <code key={o}>{o}</code>)}</span> : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {g || ru.length ? (
          <>
            <h2 className="sec-n">Guidelines</h2>
            {g?.overview ? <GuideIntro g={g} c={c} /> : null}
            <GuideEditor k={key} />
            {g?.policy ? <PolicySection pl={g.policy} /> : null}
            {(g?.notes || []).length ? (
              <ul className="gd-notes">
                {g!.notes!.map((n, i) => (
                  <li key={i}>
                    <Editable path={`notes.${textKey(n)}`} label={`메모 ${i + 1}`} value={n} />
                  </li>
                ))}
              </ul>
            ) : null}
            <CompRules k={key} />
            {/* 고정 칸 (v2/PAGE_RULES.md §3-B): 접근성 → 비슷한 컴포넌트와 차이. guide.json에 있을 때만 */}
            {(g?.a11y || []).length ? (
              <>
                <h3 id="a11y">접근성</h3>
                <ul>{g!.a11y!.map((t, i) => <li key={i}>{human(t)}</li>)}</ul>
              </>
            ) : null}
            {(g?.compare || []).length ? (
              <>
                <h3 id="compare">비슷한 컴포넌트와 차이</h3>
                <dl className="kv">
                  {g!.compare!.map((x) => [
                    <dt key={`t-${x.with}`}>
                      <CodeLink code={P.itemByKey(x.with)?.code || x.with} />
                    </dt>,
                    <dd key={`d-${x.with}`}>{human(x.diff)}</dd>,
                  ])}
                </dl>
              </>
            ) : null}
          </>
        ) : null}
        <UsageExamples k={key} />
      </div>
      {/* 04 개발 정보 → 05 Usage (BSS DS 포털 사이트맵 6-1) */}
      <h2 className="sec-n">개발 정보</h2>
      <DevDetails c={base} name={sc.name} />
      <PolicyDiffs k={key} titles={descTitles} />
      <CompUsage k={key} />
    </LiveCtx.Provider>
    </TextScope.Provider>
  );
}

export function CodeBlock({ label, text }: { label: string; text: string }) {
  // 넘쳐서 스크롤되면 Tab으로 갈 수 있게 (키보드로 스크롤 · 포커스를 가두는 창이 이 상자를 알게)
  const pre = useRef<HTMLPreElement>(null);
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const el = pre.current;
    if (!el) return;
    const check = () => setScrolls(el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
    check();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [text]);
  return (
    <>
      <div className="code-head">
        <span>{label}</span>
        <button className="btn" onClick={(e) => copy(text, e.currentTarget.parentElement!.nextElementSibling)}>
          복사
        </button>
      </div>
      <pre ref={pre} tabIndex={scrolls ? 0 : undefined} aria-label={scrolls ? `${label} 코드` : undefined}>{text}</pre>
    </>
  );
}

/** AI 채팅으로 코드 고치기: 말로 요청하면 Claude가 파일을 고쳐 미리보기에 바로 반영한다. 코드를 직접 보고 고칠 수도 있다 */
export function CodeChat(p: { name: string; value: string; onChange: (v: string) => void; error?: string; onSave: () => void; onReset: () => void; onRepo?: () => void; onCompare?: () => void; hint?: string }) {
  const [turns, setTurns] = useState<(ChatTurn & { mode?: string; failed?: boolean })[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState(getApiKey());
  const [keyInput, setKeyInput] = useState('');
  const [showCode, setShowCode] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [turns, busy]);
  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    const history = turns.filter((t) => !t.failed).map(({ role, text: t }) => ({ role, text: t }));
    setTurns((L) => [...L, { role: 'user', text }]);
    setBusy(true);
    try {
      const r = await editWithChat(p.name, p.value, text, history);
      if (r.source) p.onChange(r.source);
      setTurns((L) => [...L, { role: 'assistant', text: r.reply + (r.source ? '\n· 미리보기와 아래 예시에 반영했습니다. 마음에 들면 "초안 저장"을 누르세요.' : ''), mode: r.mode }]);
    } catch (e) {
      setTurns((L) => [...L, { role: 'assistant', text: (e as Error).message, failed: true }]);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="cc">
      <div className="cc-key">
        {key ? (
          <>
            <span className="cc-on">● AI 연결됨 (Claude Opus 5.5)</span>
            <button className="lnk" onClick={() => (setApiKey(''), setKey(''))}>
              키 지우기
            </button>
          </>
        ) : (
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              setApiKey(keyInput.trim());
              setKey(keyInput.trim());
              setKeyInput('');
            }}
          >
            <span className="muted">AI로 고치려면 Anthropic API 키를 넣으세요 (이 브라우저에만 저장). 없으면 글자 바꾸기 흉내 모드입니다.</span>
            <input type="password" className="in-sm" placeholder="sk-ant-…" aria-label="Anthropic API 키" value={keyInput} onChange={(e) => setKeyInput(e.target.value)} />
            <button className="btn2 sm" disabled={!keyInput.trim()}>
              연결
            </button>
          </form>
        )}
      </div>
      <div className="cc-log" ref={log} aria-live="polite">
        {!turns.length ? (
          <p className="cc-hint">
            {p.hint ? <>{p.hint}<br /></> : null}
            예: "체크됐을 때 색을 #E5007E로 바꿔 줘", "라벨과 체크박스 사이를 8px로", "disabled일 때 라벨에 취소선". 고친 코드는 바로 미리보기에 그려지고, 초안 저장 전까지는 이 브라우저에만 있습니다.
          </p>
        ) : null}
        {turns.map((t, i) => (
          <div key={i} className={`cc-msg ${t.role}${t.failed ? ' failed' : ''}`}>
            {t.mode === 'mock' ? <span className="cc-tag">흉내 모드</span> : null}
            {t.text}
          </div>
        ))}
        {busy ? <div className="cc-msg assistant busy">코드를 고치는 중…</div> : null}
      </div>
      <form
        className="cc-input"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <textarea
          rows={2}
          placeholder="무엇을 고칠지 말해 주세요 (Enter 보내기 · Shift+Enter 줄바꿈)"
          aria-label="코드 고칠 요청"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send();
            }
          }}
        />
        <button className="btn2 primary sm" disabled={busy || !input.trim()}>
          보내기
        </button>
      </form>
      <div className="row">
        <button className="btn2 sm" onClick={() => setShowCode((x) => !x)}>
          {showCode ? '코드 닫기' : '코드 보기 · 직접 고치기'}
        </button>
      </div>
      {showCode ? <CodeEditor {...p} /> : (
        <>
          <p className={`ce-status${p.error ? ' bad' : ''}`} role="status">
            {p.error ? `오류 · ${p.error} (미리보기는 마지막으로 돌던 코드)` : '✓ 컴파일됨 · 미리보기와 예시에 반영 중'}
          </p>
          <div className="row">
            <button className="btn2 primary sm" disabled={!!p.error} onClick={p.onSave}>
              초안 저장
            </button>
            {p.onCompare ? (
              <button className="btn2 sm" onClick={p.onCompare}>
                Figma 원본과 비교
              </button>
            ) : null}
            <button className="btn2 sm" onClick={p.onReset}>
              고친 것 되돌리기
            </button>
            {p.onRepo ? (
              <button className="btn2 sm" onClick={p.onRepo}>
                저장소 코드 불러오기
              </button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

/** 코드 편집기: 고정폭 글자, Tab은 공백 2칸, 줄 번호 */
function CodeEditor({ value, onChange, error, onSave, onReset, onRepo, onCompare }: { value: string; onChange: (v: string) => void; error?: string; onSave: () => void; onReset: () => void; onRepo?: () => void; onCompare?: () => void }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const gutter = useRef<HTMLPreElement>(null);
  const lines = value.split('\n').length;
  return (
    <div className="ce">
      <div className="ce-box">
        <pre className="ce-gutter" ref={gutter} aria-hidden="true">
          {Array.from({ length: lines }, (_, i) => i + 1).join('\n')}
        </pre>
        <textarea
          ref={ta}
          className="ce-text"
          spellCheck={false}
          aria-label="컴포넌트 코드"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={(e) => {
            if (gutter.current) gutter.current.scrollTop = e.currentTarget.scrollTop;
          }}
          onKeyDown={(e) => {
            if (e.key === 'Tab' && !e.shiftKey) {
              e.preventDefault();
              const t = e.currentTarget;
              const { selectionStart: s0, selectionEnd: s1 } = t;
              const next = `${value.slice(0, s0)}  ${value.slice(s1)}`;
              onChange(next);
              requestAnimationFrame(() => t.setSelectionRange(s0 + 2, s0 + 2));
            }
            if ((e.metaKey || e.ctrlKey) && e.key === 's') {
              e.preventDefault();
              onSave();
            }
          }}
        />
      </div>
      <p className={`ce-status${error ? ' bad' : ''}`} role="status">
        {error ? `오류 · ${error} (미리보기는 마지막으로 돌던 코드)` : '✓ 컴파일됨 · 미리보기와 예시에 반영 중'}
      </p>
      <div className="row">
        <button className="btn2 primary sm" disabled={!!error} onClick={onSave}>
          초안 저장 (Ctrl/Cmd+S)
        </button>
        {onCompare ? (
          <button className="btn2 sm" onClick={onCompare}>
            Figma 원본과 비교
          </button>
        ) : null}
        <button className="btn2 sm" onClick={onReset}>
          고친 것 되돌리기
        </button>
        {onRepo ? (
          <button className="btn2 sm" onClick={onRepo}>
            저장소 코드 불러오기
          </button>
        ) : null}
      </div>
    </div>
  );
}

function PatternLinks({ k }: { k: string }) {
  const used = patterns.filter((p) => (p.components || []).includes(k));
  if (!used.length) return null;
  return (
    <p className="pattern-links">
      사용 예시{' '}
      {used.map((p) => (
        <a key={p.key} className="chip" href={`#pattern-${p.key}`}>
          {p.name}
        </a>
      ))}
    </p>
  );
}

/** 사용 예시: 이 컴포넌트를 조합해 쓰는 방식 (Figma 패턴 문서의 유형). 여러 컴포넌트가 함께 쓰는 예시라 전체는 패턴 문서에서 본다 */
function UsageExamples({ k }: { k: string }) {
  const used = patterns.filter((p) => (p.components || []).includes(k));
  if (!used.length) return null;
  return (
    <>
      <h3>사용 예시</h3>
      {used.map((p) => (
        <div key={p.key} className="usage-ex">
          <p className="note">
            {p.name}: {p.overview.split('\n')[0]}{' '}
            <a href={`#pattern-${p.key}`}>전체 보기 →</a>
          </p>
          <table className="tbl-plain">
            <tbody>
              {p.types.rows.map((r) => (
                <tr key={r.name}>
                  <th>
                    <a href={`#pattern-${p.key}`}>{r.name}</a>
                  </th>
                  <td>{r.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}

// ---------- 미리보기 조절 ----------

function Controls({ c, icons, defaults, sel, values, texts, onSel, onValues, onTexts, slot, slotV = {}, onSlot }: { c: ComponentData; icons?: Record<string, string>; defaults: Record<string, string>; sel: Sel; values: PropValues; texts: Record<string, string>; onSel: (s: Sel) => void; onValues: (v: PropValues) => void; onTexts: (t: Record<string, string>) => void; slot?: SlotMeta; slotV?: Record<string, SlotValue>; onSlot?: (v: Record<string, SlotValue>) => void }) {
  const a = analyze(c);
  const layer = findVariant(c, sel).layer!;
  // 이 변형이 쓰는 불리언 속성만 (Figma 레이어 기준)
  const used = usedProps(c, layer, values);
  const iconKeys = Object.keys(icons || {});
  const textKeys = Object.keys(texts).filter((k) => !icons?.[k]);
  // 글 · 아이콘 · 켜기/끄기가 지금 변형에서 쓰이는지, 어느 켜기/끄기의 하위 속성인지
  const { places, bools } = propPlaces(c, layer, values, Object.fromEntries(textKeys.map((k) => [k, defaults[k] ?? ''])), iconKeys);
  const flags = [...a.flags, ...(a.focusFlag ? [a.focusFlag] : [])].filter((p) => used.top.has(p.figmaName));
  const shown = new Set(flags.map((p) => p.figmaName));
  const parentOf = (fig?: string) => (fig && shown.has(fig) ? fig : undefined);
  const textRow = (k: string, sub: number) => <CtlText key={`t-${k}`} sub={sub} name={k === 'value' ? 'value (처음 값)' : k} value={texts[k]} onChange={(x) => onTexts({ ...texts, [k]: x })} />;
  const iconRow = (k: string, sub: number) => <CtlIcon key={`i-${k}`} sub={sub} name={k} value={texts[k] ?? icons![k]} onChange={(x) => onTexts({ ...texts, [k]: x })} />;
  // Figma 속성 패널처럼: 변형 = 드롭다운, 켜기/끄기 = 토글, 글 = 입력칸, 아이콘 = 목록에서 고르기. 켜기/끄기에 딸린 속성은 켰을 때만 그 아래에 들여 쓴다
  const rows: ReactNode[] = a.vprops.map((p) => <CtlSelect key={p.name} name={p.name} value={String(sel[p.name] ?? '')} options={optionsFor(c, p, sel)} onChange={(o) => onSel({ ...sel, [p.name]: o })} />);
  // 하위 속성 순서: 글 · 아이콘 먼저, 그 다음 딸린 켜기/끄기 (그 아래 또 딸린 것은 한 단 더 들여 쓴다)
  const subsOf = (fig: string, depth: number): ReactNode[] => [
    ...textKeys.filter((k) => places[k]?.show && parentOf(places[k].parent) === fig).map((k) => textRow(k, depth)),
    ...iconKeys.filter((k) => places[k]?.show && parentOf(places[k].parent) === fig).map((k) => iconRow(k, depth)),
    ...flags.filter((p) => parentOf(bools[p.figmaName]) === fig).flatMap((p) => flagRows(p, depth)),
  ];
  function flagRows(p: (typeof flags)[number], depth: number): ReactNode[] {
    const row = <CtlToggle key={p.figmaName} sub={depth} name={p.name} checked={!!values[p.figmaName]} onChange={(v) => onValues({ ...values, [p.figmaName]: v })} />;
    return values[p.figmaName] && depth < 4 ? [row, ...subsOf(p.figmaName, depth + 1)] : [row];
  }
  for (const p of flags) if (!parentOf(bools[p.figmaName])) rows.push(...flagRows(p, 0));
  for (const k of textKeys) if ((places[k]?.show ?? true) && !parentOf(places[k]?.parent)) rows.push(textRow(k, 0));
  const iconRows = iconKeys.filter((k) => (places[k]?.show ?? true) && !parentOf(places[k]?.parent)).map((k) => iconRow(k, 0));
  // 슬롯: Figma처럼 슬롯 이름 줄 아래에 슬롯 안 항목의 속성을 하위 속성으로
  const slotProp = c.props.find((p) => p.type === 'slot');
  if (slot && slotProp && onSlot) {
    rows.push(
      <CtlRow key="slot" name={slotProp.name} hint="슬롯">
        <span className="ctl2-slot" title={slot.item}>{slot.item}</span>
      </CtlRow>,
    );
    for (const ct of slot.controls) {
      const v = slotV[ct.prop] ?? ct.default;
      const name = ct.name || ct.prop;
      const set = (x: SlotValue) => onSlot({ ...slotV, [ct.prop]: x });
      if (Array.isArray(v)) {
        const [min, max] = ct.count || [1, 9];
        const n = v.length;
        // 항목 수를 바꾸면 마지막 항목(현재 위치 등)은 그대로 두고 그 앞을 늘이거나 줄인다
        const resize = (m: number) => set(m > n ? [...v.slice(0, -1), ...Array.from({ length: m - n }, (_, i) => `Item ${n + i}`), v[n - 1]] : [...v.slice(0, m - 1), v[n - 1]]);
        rows.push(<CtlSelect key={`s-${ct.prop}`} sub={1} name={`${name} 수`} value={String(n)} options={Array.from({ length: max - min + 1 }, (_, i) => String(min + i))} onChange={(o) => resize(Number(o))} />);
        v.forEach((label, i) => rows.push(<CtlText key={`s-${ct.prop}-${i}`} sub={2} name={ct.itemName ? ct.itemName(i, n) : `${name} ${i + 1}`} value={label} onChange={(x) => set(v.map((y, j) => (j === i ? x : y)))} />));
      } else if (typeof v === 'boolean') rows.push(<CtlToggle key={`s-${ct.prop}`} sub={1} name={name} checked={v} onChange={set} />);
      else if (ct.options) {
        const opts = typeof ct.options === 'function' ? ct.options(slotV) : ct.options;
        rows.push(<CtlSelect key={`s-${ct.prop}`} sub={1} name={name} value={String(v)} options={opts.map(String)} onChange={(o) => set(typeof opts[0] === 'number' ? Number(o) : o)} />);
      } else rows.push(<CtlText key={`s-${ct.prop}`} sub={1} name={name} value={String(v)} onChange={set} />);
    }
  }
  return (
    <div className="sb-controls">
      <p className="ctl2-title">{c.name}</p>
      {rows}
      {iconRows.length ? (
        <>
          <CtlGroup>아이콘</CtlGroup>
          {iconRows}
        </>
      ) : null}
    </div>
  );
}

/** 가이드가 없는 페이지: 속성 선택지마다 한 장씩 (Figma 프레임처럼) */
function Cases({ sc, sel }: { sc: SiteComponent; sel: Sel }) {
  const c = sc.data;
  const a = analyze(c);
  const values = useMemo(() => defaultValues(c), [c]);
  // 카드는 가장 넓은 변형보다 넓게 해서 잘리지 않게
  const widest = Math.max(...c.variants.map((v) => v.size?.[0] || 0));
  return (
    <>
      <h3>케이스</h3>
      <p className="note">속성 조합별 모양입니다.</p>
      <div style={{ '--case-w': `${Math.max(150, Math.ceil(widest) + 40)}px` } as CSSProperties}>
        {a.vprops.map((p) => {
          const opts = optionsFor(c, p, sel);
          if (opts.length < 2) return null;
          return (
            <div key={p.name}>
              <h3>{p.name}</h3>
              <div className="cases">
                {opts.map((o) => (
                  <div key={o} className="case">
                    <span className="case-stage">
                      <Render interactive={false} sel={findVariant(c, { ...sel, [p.name]: o }, p.name).props} values={values} />
                    </span>
                    <span className="case-name">{o}</span>
                  </div>
                ))}
                {p === a.stateProp && a.focusFlag ? (
                  <div className="case">
                    <span className="case-stage">
                      <Render interactive={false} sel={findVariant(c, { ...sel, [p.name]: a.restOption! }).props} values={{ ...values, [a.focusFlag.figmaName]: true }} />
                    </span>
                    <span className="case-name">{a.focusFlag.name}</span>
                  </div>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

// ---------- 사용 가이드 (guide.json) ----------

export function GuideIntro({ g, c }: { g: Guide; c: ComponentData }) {
  const text = g.overview || c.description || g.policy?.lead || '';
  return (
    <>
      <p className="lead pt-text">
        <Editable path="overview" label="개요" value={text} />
      </p>
      {g.source ? (
        <p className="gd-source">
          가이드 출처{' '}
          <a href={g.source.url || figmaUrl(g.source.fileKey, g.source.nodeId)} target="_blank" rel="noopener">
            {g.source.fileName} · {g.source.name}
          </a>
        </p>
      ) : null}
    </>
  );
}

const itemText = (t: string | { id?: string; text: string }) => (typeof t === 'string' ? t : t.text);

/** 서비스 UI 가이드의 사용 정책 (언제 쓰나, 기준, Do · Don't). 기준 · Do · Don't에는 포털 규칙 번호가 붙을 수 있다 */
export function PolicySection({ pl }: { pl: NonNullable<Guide['policy']> }) {
  const src = pl.source;
  const scope = useContext(TextScope);
  const { role } = usePortal();
  const key = scope?.key || '';
  // UX 담당자이 고친 글: 열린 초안(없으면 게시본)의 규칙을 고쳐 사용 가이드 초안으로. 번호는 그대로
  const saveGuide = (fn: (g: P.GuideDoc) => P.GuideDoc) => {
    const cur = (P.openDraft('guide', key)?.after as P.GuideDoc | undefined) || P.guide(key);
    if (!cur) throw new Error('사용 가이드가 없는 컴포넌트입니다');
    const next = fn(JSON.parse(JSON.stringify(cur)));
    return P.draftGuide(role, key, { lead: next.lead, rules: next.rules });
  };
  const setRule = (id: string, text: (old: string) => string) => (v: string) =>
    saveGuide((g) => ({ ...g, rules: g.rules.map((r) => (r.id === id ? { ...r, text: text(r.text).replace('\u0000', v) } : r)) }));
  const split = (t: string) => {
    const i = t.indexOf(': ');
    return i > 0 ? [t.slice(0, i), t.slice(i + 2)] : ['기준', t];
  };
  const G = { perm: 'guide' as const };
  return (
    <>
      <h3>
        <Editable path="policy.title" label="Policy 제목" value={pl.title} />
      </h3>
      {pl.lead ? <Editable {...G} as="p" className="note" path="policy.lead" label="정책 요약" value={pl.lead} onSave={(v) => saveGuide((g) => ({ ...g, lead: v }))} /> : null}
      <div className="gd-when">
        <section className="gd-when-col gd-use">
          <h4>이럴 때 사용합니다</h4>
          <ul>
            {(pl.when?.use || []).map((t, i) => (
              <li key={i}>
                <Editable path={`policy.when.use.${textKey(t)}`} label={`이럴 때 사용 ${i + 1}`} value={t} />
              </li>
            ))}
          </ul>
        </section>
        <section className="gd-when-col gd-avoid">
          <h4>다른 컴포넌트를 사용합니다</h4>
          <ul>
            {(pl.when?.avoid || []).map((x, i) => (
              <li key={i}>
                <Editable path={`policy.when.avoid.${x.alt}.text`} label={`다른 컴포넌트 ${i + 1}`} value={x.text} />{' '}
                <span className="gd-alt">
                  → <Editable path={`policy.when.avoid.${x.alt}.alt`} label={`다른 컴포넌트 ${i + 1} 이름`} value={x.alt} />
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <h4>기준</h4>
      <div className="table-wrap">
        <table className="data gd-table gd-rules">
          <thead>
            <tr>
              <th>코드</th>
              <th>항목</th>
              <th>기준</th>
              <th>출처</th>
            </tr>
          </thead>
          <tbody>
            {pl.rules.map((r, i) => (
              <tr key={i} id={r.id ? `pol-${r.id}` : undefined}>
                <td className="mono nowrap">
                  {r.id || ''}
                  <PolicyMark k={key} code={r.id} />
                </td>
                <td className="pt-type">
                  {r.id ? <Editable {...G} path={`policy.${r.id}.name`} label={`${r.id} 항목`} value={r.name} onSave={setRule(r.id, (t) => `\u0000: ${split(t)[1]}`)} /> : r.name}
                </td>
                <td className="pt-text">
                  {r.id ? <Editable {...G} path={`policy.${r.id}.desc`} label={`${r.id} 기준`} value={r.desc} onSave={setRule(r.id, (t) => `${split(t)[0]}: \u0000`)} /> : r.desc}
                  {r.gap ? <span className="gd-gap-note">{r.gap}</span> : null}
                </td>
                <td className="gd-from">{r.from}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(pl.do || []).length || (pl.dont || []).length ? (
        <div className="gd-dodont">
          {(pl.do || []).length ? (
            <section className="gd-do">
              <h4><Badge type="basic" tone="success" label="Do" /> 이렇게 합니다</h4>
              <ul>{pl.do!.map((t, i) => <li key={i} id={typeof t !== 'string' && t.id ? `pol-${t.id}` : undefined}>{typeof t !== 'string' && t.id ? <><code className="rid">{t.id}</code><PolicyMark k={key} code={t.id} /> <Editable {...G} path={`policy.${t.id}`} label={`${t.id} Do`} value={t.text} onSave={setRule(t.id, () => '\u0000')} /></> : itemText(t)}</li>)}</ul>
            </section>
          ) : null}
          {(pl.dont || []).length ? (
            <section className="gd-dont">
              <h4><Badge type="basic" tone="danger" label="Don't" /> 이건 피합니다</h4>
              <ul>{pl.dont!.map((t, i) => <li key={i} id={typeof t !== 'string' && t.id ? `pol-${t.id}` : undefined}>{typeof t !== 'string' && t.id ? <><code className="rid">{t.id}</code><PolicyMark k={key} code={t.id} /> <Editable {...G} path={`policy.${t.id}`} label={`${t.id} Don't`} value={t.text} onSave={setRule(t.id, () => '\u0000')} /></> : itemText(t)}</li>)}</ul>
            </section>
          ) : null}
        </div>
      ) : null}
      {(pl.related || []).length ? (
        <p className="gd-related">
          함께 보기{' '}
          {pl.related!.map((r) => (
            <span key={r.name} className="chip">
              <UxRef r={r.file} label={r.name} /> · {r.desc}
            </span>
          ))}
        </p>
      ) : null}
      {src ? (
        <p className="gd-source">
          정책 출처 UX 패턴 가이드{src.release ? ` ${src.release}` : ''} ·{' '}
          {(pl.sources || [src]).map((x, i) => (
            <span key={x.id}>
              {i ? ' · ' : ''}
              <UxRef r={x.id} label={x.title} />
            </span>
          ))}
        </p>
      ) : null}
    </>
  );
}

/** 표 예시 칸에 쓸 수 있는 최대 폭. 이보다 넓은 컴포넌트(ViewerModal 1280 등)는 줄여서 그린다 */
const EXAMPLE_ROOM = 320;

/** 자리보다 넓은 예시는 자리에 맞게 줄이고 배율(%)을 붙인다.
 *  기본 배율은 class가 정한다(구성 그림 · 규격 그림은 gd-zoom 2.5배). 줄일 때만 style.zoom으로 덮어쓴다.
 *  zoom을 그리기 전에(레이아웃 효과에서) 바로 적용해, 구성 그림 번호가 줄인 크기로 자리를 잡게 한다 */
function Fit({ className, room, slotRef, children }: { className: string; room?: number; slotRef?: (el: HTMLSpanElement | null) => void; children: ReactNode }) {
  const inner = useRef<HTMLSpanElement | null>(null);
  const [pct, setPct] = useState<number | null>(null);
  const measure = () => {
    const el = inner.current;
    if (!el) return;
    el.style.zoom = '';
    el.style.marginRight = el.style.marginBottom = '';
    const base = parseFloat(getComputedStyle(el).zoom) || 1;
    const r = el.getBoundingClientRect();
    // 표 예시 칸: 떠 있는 층(열린 목록 · 달력)이 칸 밖으로 넘치면 옆 칸을 덮고 표 아래에서 잘린다 — 그만큼 자리를 잡아 칸 안에 다 보이게.
    // 여백은 줄이는 배율(zoom)이 걸리는 안쪽 요소에 주므로 배율과 함께 줄어든다. 포커스 고리처럼 조금 나오는 것(8 이하)은 그대로
    let over = { x: 0, y: 0 };
    if (room !== undefined) {
      for (const d of el.querySelectorAll<HTMLElement>('*')) {
        if (!/^(absolute|fixed)$/.test(getComputedStyle(d).position)) continue;
        const q = d.getBoundingClientRect();
        if (q.width && q.height) over = { x: Math.max(over.x, q.right - r.right), y: Math.max(over.y, q.bottom - r.bottom) };
      }
      over = { x: over.x > 8 ? over.x / base : 0, y: over.y > 8 ? over.y / base : 0 };
      if (over.x) el.style.marginRight = `${over.x}px`;
      if (over.y) el.style.marginBottom = `${over.y}px`;
    }
    const w = r.width / base + over.x;
    const box = el.parentElement?.closest('.gd-canvas, td') as HTMLElement | null;
    let avail = room;
    if (avail === undefined && box) {
      const cs = getComputedStyle(box);
      avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    }
    if (!avail || !w || w * base <= avail + 0.5) return setPct(null);
    const z = Math.max(0.1, Math.floor((avail / w) * 100) / 100);
    el.style.zoom = String(z);
    setPct(Math.round(z * 100));
  };
  useLayoutEffect(measure);
  useLayoutEffect(() => {
    const box = inner.current?.parentElement?.closest('.gd-canvas');
    if (!box) return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(box);
    return () => ro.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span className="gd-fit">
      <span
        className={className}
        ref={(el) => {
          inner.current = el;
          slotRef?.(el);
        }}
      >
        {children}
      </span>
      {pct !== null ? (
        <span className={`gd-fit-pct${room !== undefined ? ' gd-fit-pct--below' : ''}`} title="자리에 맞게 줄여 그렸습니다">
          {pct}%
        </span>
      ) : null}
    </span>
  );
}

/** 가이드 예시 하나: React 컴포넌트를 그림으로만 그린다 (포인터 · 키보드 없음) */
function Example({ sc, props, zoom, slotRef }: { sc: SiteComponent; props: Sel; zoom?: boolean; slotRef?: (el: HTMLSpanElement | null) => void }) {
  if (!variantOf(sc.data, props)) return <span className="error">변형 없음</span>;
  return (
    <Fit className={`gd-slot${zoom ? ' gd-zoom' : ''}`} room={zoom ? undefined : EXAMPLE_ROOM} slotRef={slotRef}>
      <Render interactive={false} sel={props} extra={Object.fromEntries(Object.entries(props).filter(([, v]) => typeof v === 'boolean'))} />
    </Fit>
  );
}

const CodeBtn = ({ props, onCode }: { props: Sel; onCode: (p: Sel) => void }) => (
  <button className="gd-code" title="위 미리보기에 이 변형을 띄우고 코드 보기" onClick={() => onCode(props)}>
    코드
  </button>
);

// 가이드 표에 없는 컴포넌트 선택지(예: pressed)도 빠지지 않게 "가이드 설명 없음" 줄로 더한다
function missingRows(c: ComponentData, rows: GuideRow[]): GuideRow[] {
  const extra: GuideRow[] = [];
  const shown = (name: string, o: string) => rows.some((r) => r.props[name] === o);
  for (const p of c.props) {
    if (p.type !== 'variant' || !rows.some((r) => p.name in r.props)) continue;
    // 모든 줄이 같은 값으로 고정한 속성(예: States 표의 type · size)은 이 표가 나누는 기준이 아니다
    if (new Set(rows.filter((r) => p.name in r.props).map((r) => r.props[p.name])).size <= 1) continue;
    for (const o of p.options!) if (!shown(p.name, o)) extra.push({ name: o[0].toUpperCase() + o.slice(1), props: { [p.name]: o }, desc: '', missing: true });
  }
  return extra;
}

function StatesSection({ sc, st, onCode }: { sc: SiteComponent; st: NonNullable<Guide['states']>; onCode: (p: Sel) => void }) {
  const c = sc.data;
  const rows = [...st.rows, ...missingRows(c, st.rows)];
  return (
    <>
      <h3>
        <Editable path="states.title" label="States 제목" value={st.title} />
      </h3>
      <Editable as="p" className="note" path="states.lead" label="States 설명" value={st.lead} />
      <div className="table-wrap">
        <table className="data gd-table">
          <thead>
            <tr>
              <th>State</th>
              <th>Example</th>
              <th>Use case</th>
              <th>
                <span className="sr-only">코드</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const props = propsFor(c, r.props, st.defaults);
              return (
                <tr key={i}>
                  <td className="pt-type">
                    {r.missing ? r.name : <Editable path={`states.${propKey(r.props)}.name`} label={`States ${i + 1} 이름`} value={r.name} />}
                  </td>
                  <td className="gd-ex">
                    <Example sc={sc} props={props} />
                  </td>
                  <td className="pt-text">
                    {r.missing ? (
                      <Editable className="gd-missing" path={`states.extra.${r.name}`} label={`States › ${r.name}`} value="" placeholder="가이드 설명 없음 · 컴포넌트에만 있는 상태입니다." />
                    ) : (
                      <Editable path={`states.${propKey(r.props)}.desc`} label={`States › ${r.name}`} value={r.desc} />
                    )}
                  </td>
                  <td className="gd-act">
                    <CodeBtn props={props} onCode={onCode} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function VariantsSection({ sc, vr, onCode }: { sc: SiteComponent; vr: NonNullable<Guide['variants']>; onCode: (p: Sel) => void }) {
  const c = sc.data;
  return (
    <>
      <h3>
        <Editable path="variants.title" label="Variants 제목" value={vr.title} />
      </h3>
      <Editable as="p" className="note" path="variants.lead" label="Variants 설명" value={vr.lead} />
      {vr.groups.map((grp, gi) => (
        <div key={gi}>
          <h4>
            <Editable path={`variants.${grp.title}.title`} label={`Variants 묶음 ${gi + 1} 제목`} value={grp.title} />
          </h4>
          <Editable as="p" className="note" path={`variants.${grp.title}.lead`} label={`Variants › ${grp.title} 설명`} value={grp.lead} />
          <div className="table-wrap">
            <table className="data gd-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Example</th>
                  <th>Description</th>
                  <th>
                    <span className="sr-only">코드</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {grp.rows.map((r, i) => {
                  const props = propsFor(c, r.props);
                  return (
                    <tr key={i}>
                      <td className="pt-type">
                        <Editable path={`variants.${grp.title}.${propKey(r.props)}.name`} label={`Variants › ${grp.title} ${i + 1} 이름`} value={r.name} />
                        <span className="gd-prop">{Object.entries(r.props).filter(([k]) => k === 'size').map(([k, v]) => `${k}=${v}`).join('')}</span>
                      </td>
                      <td className="gd-ex">
                        <Example sc={sc} props={props} />
                      </td>
                      <td className="pt-text">
                        <Editable path={`variants.${grp.title}.${propKey(r.props)}.desc`} label={`Variants › ${grp.title} › ${r.name}`} value={r.desc} />
                      </td>
                      <td className="gd-act">
                        <CodeBtn props={props} onCode={onCode} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </>
  );
}

// ---------- 측정 표시 (Anatomy 번호 · Spec 치수) ----------

/** 글꼴이 들어온 뒤와 창 크기가 바뀔 때 다시 잰다 */
function useMeasure(measure: () => void, deps: unknown[]) {
  const fn = useRef(measure);
  fn.current = measure;
  useLayoutEffect(() => {
    let alive = true;
    fn.current();
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => alive && fn.current());
    let t: ReturnType<typeof setTimeout>;
    const onResize = () => {
      clearTimeout(t);
      t = setTimeout(() => alive && fn.current(), 120);
    };
    window.addEventListener('resize', onResize);
    return () => {
      alive = false;
      clearTimeout(t);
      window.removeEventListener('resize', onResize);
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
}

const rel = (el: Element, host: Element) => {
  const a = el.getBoundingClientRect();
  const b = host.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
};
// 레이어 이름표: 컴포넌트 고유 클래스(ds-<key>__<레이어>)를 먼저, 없으면 data-part(여러 컴포넌트가 같이 쓰는 라벨 · 도움말 · 포커스 링 등)
const part = (slot: Element, key: string, layer: string) => ((/^[\w-]+$/.test(layer) && slot.querySelector(`.ds-${key}__${layer}`)) || slot.querySelector(`[data-part="${CSS.escape(layer)}"]`)) as HTMLElement | null;

interface Mark {
  cls: string;
  style: CSSProperties;
  text?: ReactNode;
  side?: string;
  y0?: number;
  y1?: number;
}

/** Anatomy 번호: 디스크립션이 있으면 누르면 디스크립션 창이 그 부품 줄(1-n)로 열린다 (SB 블록 그림 번호와 같은 동작) */
function NumBadge({ n, desc }: { n: number; desc: boolean }) {
  if (!desc) return <span className="pt-num-badge">{n}</span>;
  return (
    <button type="button" className="pt-num-badge pt-num-go" title={`디스크립션 1-${n} 보기`} aria-label={`디스크립션 1-${n} 보기`} onClick={() => window.dispatchEvent(new CustomEvent<string>('sbp-pick', { detail: `1-${n}` }))}>
      {n}
    </button>
  );
}

function AnatomySection({ sc, an, desc = false }: { sc: SiteComponent; an: NonNullable<Guide['anatomy']>; desc?: boolean }) {
  const c = sc.data;
  const host = useRef<HTMLDivElement>(null);
  // 첫 예시에 없는 요소(예: Text 버튼의 Underline)는 guide.json anatomy.more 예시로 함께 그린다
  const examples = [an.example, ...(an.more || [])];
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const [marks, setMarks] = useState<Mark[]>([]);
  // 펼친 목록 · 달력이 큰 예시는 2.5배로 그리면 그림이 화면보다 길어진다: 한 번 재어 크면 1.5배로 줄여 다시 잰다
  const [pop, setPop] = useState(false);
  useMeasure(() => {
    if (!host.current) return;
    const out: Mark[] = [];
    // 펼친 목록 · 달력처럼 떠 있는(absolute) 부분은 예시 상자 높이에 안 잡힌다: 그 아래 끝까지 재서
    // 그림 상자 아래 여백을 그만큼 늘리고(잘리지 않게), 아래로 빼는 번호도 그 아래로 내린다
    // (스크롤 · 잘림 상자 안쪽은 보이는 상자 끝까지만: 목록 안에서 스크롤로 가려진 항목은 세지 않는다)
    // 위쪽도 같은 방법으로: 요소 밖으로 그려지는 포커스 링 등의 위 끝까지
    const fullEdge = (sl: Element, side: 'top' | 'bottom') => {
      const pick = side === 'top' ? Math.min : Math.max;
      let m = sl.getBoundingClientRect()[side];
      const walk = (e: Element) => {
        for (const c of e.children) {
          const q = c.getBoundingClientRect();
          if (q.width || q.height) m = pick(m, q[side]); // 숨은 요소(display: none)는 0,0으로 잡혀 건너뜀
          if (getComputedStyle(c).overflowY === 'visible') walk(c);
        }
      };
      walk(sl);
      return m;
    };
    const fullBottom = (sl: Element) => fullEdge(sl, 'bottom');
    const extra = Math.max(0, ...slots.current.map((sl) => (sl ? fullBottom(sl) - sl.getBoundingClientRect().bottom : 0)));
    if (!pop && extra > 480) {
      setPop(true);
      return;
    }
    // 위아래 간격 규칙: 번호 ↔ 요소 점선은 위 · 아래 모두 요소 끝에 붙여 LINE, 그림 상자 끝 ↔ 그림(번호 포함) 끝은 위 · 아래 모두 PAD.
    // 먼저 위아래 여백을 PAD로 두고 재서, 번호까지 넣은 그림의 위 · 아래 끝을 구한 뒤 여백을 그만큼 늘린다
    const PAD = 40; // --space-40
    const LINE = 24; // --space-24
    const BADGE = 28; // .pt-num-badge 높이
    const hs = host.current.style;
    hs.paddingTop = hs.paddingBottom = `${PAD}px`;
    // 예시가 여러 줄로 놓이면 줄 사이도 같은 규칙: 위 줄 요소 → 점선 LINE → 번호 → PAD → 다음 줄
    hs.rowGap = `${LINE + BADGE + PAD}px`;
    // 번호: 바깥 틀(1번)은 위, 포커스 링은 오른쪽, 안쪽 요소는 아래로 빼서 서로 겹치지 않게
    for (const p of an.parts) {
      const slot = slots.current.find((sl) => sl && part(sl, c.key, p.layer));
      if (!slot) continue;
      const el = part(slot, c.key, p.layer)!;
      const r = rel(el, host.current);
      const box = rel(slot, host.current);
      box.h = fullBottom(slot) - slot.getBoundingClientRect().top;
      let side = p.n === 1 ? 'top' : /focus/i.test(p.layer) ? 'right' : 'bottom';
      // 오른쪽에 옆 요소(이웃 탭 · 글자)가 붙어 있어 번호가 그 글자를 덮으면 위쪽 오른쪽 끝으로 옮긴다
      let topX = r.x + r.w / 2;
      if (side === 'right') {
        const bx = r.x + r.w, by = r.y + r.h / 2;
        const hit = [...slot.parentElement!.querySelectorAll('*')].some((e) => {
          if (el.contains(e) || e.contains(el)) return false;
          const q = rel(e as HTMLElement, host.current!);
          return q.w > 0 && q.h > 0 && q.x < bx + 44 && q.x + q.w > bx + 2 && q.y < by + 12 && q.y + q.h > by - 12;
        });
        // 예시가 상자 폭을 다 써서 오른쪽에 번호 자리(14 + 16 + 28)가 없을 때도 위로 (확대율 표시 '215%'를 피해 조금 안쪽)
        const noRoom = bx + 14 + 16 + BADGE > host.current.clientWidth - 8;
        if (hit || noRoom) {
          side = 'top';
          topX = r.x + r.w - (noRoom ? 64 : 16);
        }
      }
      // 점선은 요소 끝에서 시작해 예시 전체(포커스 링 · 떠 있는 목록 포함) 바깥으로 LINE만큼 나온다
      const len = Math.max(LINE, box.y + box.h - (r.y + r.h) + LINE);
      const lenTop = Math.max(LINE, r.y - (fullEdge(slot, 'top') - host.current.getBoundingClientRect().top) + LINE);
      const style: CSSProperties & Record<string, string> =
        side === 'top'
          ? { left: `${topX}px`, top: `${r.y}px`, '--len': `${lenTop}px` }
          : side === 'right'
            ? { left: `${r.x + r.w + 14}px`, top: `${r.y + r.h / 2}px` }
            : { left: `${r.x + r.w / 2}px`, top: `${r.y + r.h}px`, '--len': `${len}px` };
      // 번호 동그라미의 위 · 아래 끝 (그림 범위 계산용)
      const y0 = side === 'top' ? r.y - lenTop - BADGE : side === 'right' ? r.y + r.h / 2 - BADGE / 2 : r.y + r.h + len;
      out.push({ cls: 'gd-mark gd-badge', side, style, text: <NumBadge n={p.n} desc={desc} />, y0, y1: y0 + BADGE });
    }
    // 그림(예시 + 떠 있는 목록 + 번호)의 위 · 아래 끝 → 위아래 여백을 PAD로 맞춘다
    const hb = host.current.getBoundingClientRect();
    let top = Infinity, bottom = -Infinity;
    for (const sl of slots.current) {
      if (!sl) continue;
      top = Math.min(top, sl.getBoundingClientRect().top - hb.top);
      bottom = Math.max(bottom, fullBottom(sl) - hb.top);
    }
    for (const m of out) {
      top = Math.min(top, m.y0!);
      bottom = Math.max(bottom, m.y1!);
    }
    if (Number.isFinite(top)) {
      const shift = Math.max(0, Math.ceil(PAD - top));
      hs.paddingTop = `${PAD + shift}px`;
      hs.paddingBottom = `${PAD + Math.max(0, Math.ceil(bottom - (hb.height - PAD)))}px`;
      if (shift) for (const m of out) m.style = { ...m.style, top: `${parseFloat(String(m.style.top)) + shift}px` };
    }
    // 아래로 빼는 번호끼리 겹치면 오른쪽으로 민다 (가운데가 같은 요소: 입력 상자 · 도움말 등)
    const px = (m: Mark) => parseFloat(String(m.style.left));
    let last = -Infinity;
    for (const m of out.filter((x) => x.side === 'bottom').sort((a, b) => px(a) - px(b))) {
      const x = Math.max(px(m), last + 30);
      m.style = { ...m.style, left: `${x}px` };
      last = x;
    }
    setMarks(out);
  }, [c.key, an, pop, desc]);
  return (
    <>
      <h3>
        <Editable path="anatomy.title" label="Anatomy 제목" value={an.title} />
      </h3>
      <Editable as="p" className="note" path="anatomy.lead" label="Anatomy 설명" value={an.lead} />
      <div className={`gd-canvas gd-anatomy${pop ? ' gd-anatomy--pop' : ''}`} ref={host}>
        {examples.map((ex, i) => (
          <Example key={i} sc={sc} props={propsFor(c, ex)} zoom slotRef={(el) => (slots.current[i] = el)} />
        ))}
        {marks.map((m, i) => (
          <span key={i} className={m.cls} style={m.style} data-side={m.side}>
            {m.text}
          </span>
        ))}
      </div>
      <ol className="pt-parts">
        {an.parts.map((x) => (
          <li key={x.n}>
            <NumBadge n={x.n} desc={desc} />
            <strong>
              <Editable path={`anatomy.${x.layer}.name`} label={`Anatomy ${x.n} 이름`} value={x.name} />
            </strong>
            <Editable path={`anatomy.${x.layer}.desc`} label={`Anatomy › ${x.name}`} value={x.desc} />
          </li>
        ))}
      </ol>
    </>
  );
}

function findLayer(layer: Layer, name: string): Layer | null {
  if (layer.name === name) return layer;
  for (const ch of layer.children || []) {
    const f = findLayer(ch, name);
    if (f) return f;
  }
  return null;
}

function SpecSection({ sc, sp }: { sc: SiteComponent; sp: NonNullable<Guide['spec']> }) {
  const c = sc.data;
  const figs = useRef<(HTMLElement | null)[]>([]);
  const slots = useRef<(HTMLSpanElement | null)[]>([]);
  const [marks, setMarks] = useState<Mark[][]>([]);
  useMeasure(() => {
    setMarks(
      sp.items.map((_, i) => {
        const fig = figs.current[i];
        const s = slots.current[i];
        if (!fig || !s) return [];
        const box = part(s, c.key, 'checkbox');
        const label = part(s, c.key, 'label');
        if (!box || !label) return [];
        const b = rel(box, fig);
        const l = rel(label, fig);
        const real = (n: number) => Math.round(n * 10) / 10;
        // getBoundingClientRect에는 확대가 들어 있으므로 컴포넌트의 CSS px로 되돌린다
        const scale = box.offsetHeight ? b.h / box.offsetHeight : 1;
        return [
          { cls: 'gd-mark gd-height', style: { left: `${b.x - 14}px`, top: `${b.y}px`, height: `${b.h}px` }, text: <span>{real(b.h / scale)}</span> },
          { cls: 'gd-mark gd-gap', style: { left: `${b.x + b.w}px`, top: `${b.y}px`, width: `${l.x - b.x - b.w}px`, height: `${b.h}px` }, text: <span>{real((l.x - b.x - b.w) / scale)}</span> },
          { cls: 'gd-mark gd-radius', style: { left: `${b.x - 6}px`, top: `${b.y - 22}px` }, text: <span>R{parseFloat(getComputedStyle(box).borderTopLeftRadius)}</span> },
        ];
      }),
    );
  }, [c.key, sp]);

  // 규격 표: 컴포넌트 JSON 값을 가이드 숫자와 견준다
  const tokenFor = (node: Layer | null, field: string) => {
    const name = node && node.variables && (node.variables[field] || node.variables[`${field}[0]`]);
    return name ? c.tokens.find((t) => t.figma === name) || { figma: name } : null;
  };
  const Tok = ({ t }: { t: { figma: string } | null }) => (t ? <> <code className="gd-token">{t.figma}</code></> : null);
  const Flag = ({ have, want }: { have?: number; want?: number }) =>
    want != null && have !== want ? (
      <>
        {' '}
        <span className="chip chip--warn" title="가이드 값">
          가이드 {want}
        </span>
      </>
    ) : null;
  return (
    <>
      <h3>
        <Editable path="spec.title" label="Spec 제목" value={sp.title} />
      </h3>
      <Editable as="p" className="note" path="spec.lead" label="Spec 설명" value={sp.lead} />
      <div className="gd-canvas gd-spec">
        {sp.items.map((it, i) => (
          <figure key={i} className="gd-spec-item" ref={(el) => (figs.current[i] = el)}>
            <figcaption>
              <Editable path={`spec.${propKey(it.props)}.name`} label={`Spec ${i + 1} 이름`} value={it.name} />
            </figcaption>
            <Example sc={sc} props={propsFor(c, it.props)} zoom slotRef={(el) => (slots.current[i] = el)} />
            {(marks[i] || []).map((m, j) => (
              <span key={j} className={m.cls} style={m.style}>
                {m.text}
              </span>
            ))}
          </figure>
        ))}
      </div>
      <div className="table-wrap gd-spec-table">
        <table className="data">
          <thead>
            <tr>
              <th>Type</th>
              <th>체크박스 크기</th>
              <th>체크박스–라벨 간격</th>
              <th>둥글기</th>
              <th>라벨 글자</th>
            </tr>
          </thead>
          <tbody>
            {sp.items.map((it, i) => {
              const v = variantOf(c, propsFor(c, it.props));
              const box = v?.layer && findLayer(v.layer, 'checkbox');
              const label = v?.layer && findLayer(v.layer, 'label');
              if (!v?.layer || !box) return null;
              const size = box.size[1];
              const gap = v.layer.layout?.gap;
              const radius = typeof box.radius === 'number' ? box.radius : undefined;
              const font = label && label.text ? `${label.text.fontSize ?? ''}${label.text.fontWeight ? ` / ${label.text.fontWeight}` : ''}` : '';
              return (
                <tr key={i}>
                  <td className="pt-type">
                    <Editable path={`spec.${propKey(it.props)}.name`} label={`Spec ${i + 1} 이름`} value={it.name} />
                  </td>
                  <td className="num">
                    {size}px
                    <Flag have={size} want={it.box} />
                    <Tok t={tokenFor(box, 'height')} />
                  </td>
                  <td className="num">
                    {gap}px
                    <Flag have={gap} want={it.gap} />
                    <Tok t={tokenFor(v.layer, 'itemSpacing')} />
                  </td>
                  <td className="num">
                    {radius}px
                    <Flag have={radius} want={it.radius} />
                    <Tok t={tokenFor(box, 'cornerRadius')} />
                  </td>
                  <td className="num">
                    {font}
                    <Tok t={tokenFor(label || null, 'fontSize')} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ---------- 개발 정보 ----------

/** 노드 ID · 키 · 토큰은 맨 아래 접힌 상자 하나에 */
function DevDetails({ c, name }: { c: ComponentData; name: string }) {
  const styles = [...(c.textStyles || []), ...(c.otherStyles || [])];
  return (
    <details className="dev">
      <summary>Figma 정보 · 노드 ID · 컴포넌트 키 · 변형 · 연결된 토큰 · 스타일 (펼치기)</summary>
      <div className="btn-row">
        <a className="btn" href={c.figma.url} target="_blank" rel="noopener">
          Figma에서 보기 ↗
        </a>
      </div>
      <h3>Figma 정보</h3>
      <dl className="dl">
        <dt>세트 노드 ID</dt>
        <dd>
          <CopyBtn value={c.figma.nodeId} />
        </dd>
        <dt>세트 컴포넌트 키</dt>
        <dd>{c.figma.componentKey ? <CopyBtn value={c.figma.componentKey} /> : '-'}</dd>
        <dt>Figma 페이지</dt>
        <dd>
          {c.figma.page?.name || '-'} <span className="count mono">{c.figma.page?.nodeId || ''}</span>
        </dd>
        <dt>JSON 파일</dt>
        <dd>
          <CopyBtn value={`components/${c.key}/component.json`} />
        </dd>
        <dt>React 컴포넌트</dt>
        <dd>
          <CopyBtn value={fileOf(name)} />
        </dd>
        <dt>읽은 날짜</dt>
        <dd>{c.figma.extractedAt || '-'}</dd>
      </dl>
      <VariantTable c={c} />
      <TokenTables c={c} />
      <MotionTokens name={name} />
      {styles.length ? (
        <>
          <h3>
            스타일 <span className="count">{styles.length}</span>
          </h3>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th>이름</th>
                  <th>종류</th>
                  <th>스타일 키</th>
                </tr>
              </thead>
              <tbody>
                {styles.map((s) => (
                  <tr key={s.key}>
                    <td className="mono">{s.name}</td>
                    <td className="mono">{s.type}</td>
                    <td>
                      <CopyBtn value={s.key} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </details>
  );
}

function VariantTable({ c }: { c: ComponentData }) {
  const vprops = c.props.filter((p) => p.type === 'variant');
  const [filter, setFilter] = useState<Sel>({});
  useEffect(() => setFilter({}), [c.key]);
  if (!c.variants.length) return null;
  const total = vprops.reduce((n, p) => n * p.options!.length, 1);
  const hit = (v: { props: Sel }) => Object.entries(filter).every(([k, val]) => v.props[k] === val);
  const n = c.variants.filter(hit).length;
  return (
    <>
      <h3>
        변형 <span className="count">{c.variants.length}</span>
      </h3>
      <p className="note">
        {c.variants.length === total ? `속성 값의 모든 조합(${total}가지)이 Figma에 있습니다.` : `속성 값을 곱하면 ${total}가지지만 Figma에는 실제로 쓰는 ${c.variants.length}가지만 있습니다.`} 노드 ID를 누르면 Figma에서 열리고, 컴포넌트 키를 누르면 복사됩니다.
      </p>
      <div className="filters">
        {vprops.map((p) => {
          const used = p.options!.filter((o) => c.variants.some((v) => v.props[p.name] === o));
          const set = (o: string) => setFilter((f) => {
            const next = { ...f };
            if (o) next[p.name] = o;
            else delete next[p.name];
            return next;
          });
          return (
            <div key={p.name} className="filter-row">
              <span className="label">{p.name}</span>
              <button className="chip" aria-pressed={!filter[p.name]} onClick={() => set('')}>
                전체
              </button>
              {used.map((o) => (
                <button key={o} className="chip" aria-pressed={filter[p.name] === o} onClick={() => set(o)}>
                  {o}
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <p className="note">{Object.keys(filter).length ? `조건에 맞는 변형 ${n}개` : ''}</p>
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              {vprops.map((p) => (
                <th key={p.name}>{p.name}</th>
              ))}
              <th>크기</th>
              <th>노드 ID</th>
              <th>컴포넌트 키</th>
            </tr>
          </thead>
          <tbody>
            {c.variants.map((v) => (
              <tr key={v.key} hidden={!hit(v)}>
                {vprops.map((p) => (
                  <td key={p.name} className="mono">
                    {v.props[p.name]}
                  </td>
                ))}
                <td className="num">{v.size ? `${Math.round(v.size[0])}×${Math.round(v.size[1])}` : ''}</td>
                <td className="nowrap">
                  <a className="mono" href={figmaUrl(c.figma.fileKey, v.nodeId)} target="_blank" rel="noopener">
                    {v.nodeId}
                  </a>
                </td>
                <td>
                  <CopyBtn value={v.key} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

/** 이 컴포넌트 코드가 쓰는 인터랙션 토큰 (Figma 변수가 아니라서 위 표에 없다) */
function MotionTokens({ name }: { name: string }) {
  const L = MOTION.filter((t) => usersOf(t.name).includes(name));
  if (!L.length) return null;
  return (
    <>
      <h3>
        인터랙션 토큰 <span className="count">{L.length}</span>
      </h3>
      <p className="note">
        코드에서 쓰는 움직임의 시간 · 곡선입니다. Figma 변수가 아니라 포털이 관리하는 제안값입니다. 규칙은 <a href="#motion">모션</a>에서 봅니다.
      </p>
      <MotionDemo name={name} />
      <Table
        cols={['CSS 변수', '값', '쓰는 때']}
        rows={L.map((t) => (
          <tr key={t.name}>
            <td>
              <CopyBtn value={`var(${t.name})`} label={t.name} />
            </td>
            <td className="mono">{t.value}</td>
            <td>{t.description}</td>
          </tr>
        ))}
      />
    </>
  );
}

function TokenTables({ c }: { c: ComponentData }) {
  if (!c.tokens.length) return null;
  const collections = [...new Set(c.tokens.map((t) => t.collection))];
  return (
    <>
      <h3>
        연결된 토큰 <span className="count">{c.tokens.length}</span>
      </h3>
      <p className="note">
        컴포넌트 안에 바인딩된 Figma 변수입니다. CSS 변수 이름을 누르면 <code>var(--…)</code> 형태로 복사됩니다. 값은 토큰 CSS를 만든 뒤에 연결합니다.
      </p>
      {collections.map((col) => {
        const list = c.tokens.filter((t) => t.collection === col);
        return (
          <div key={col || 'none'}>
            <h4>
              {col || '컬렉션 없음'} <span className="count">{list.length}</span>
            </h4>
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th>Figma 변수</th>
                    <th>CSS 변수</th>
                    <th>타입</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((t) => (
                    <tr key={t.figma}>
                      <td className="mono">{t.figma}</td>
                      <td>
                        <CopyBtn value={`var(${t.css})`} label={t.css} />
                      </td>
                      <td className="mono">{t.type}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </>
  );
}
