// 매핑표 (2뎁스 탭, #ds-map): DS라이브러리 중심. 컴포넌트 · 블록마다 DS라이브러리에 있는지(포털 주소 · Figma 키),
// SB라이브러리에 있는지(SB 블록 주소), 사용 안내, AI 설명글. AI는 화면을 만들 때 브라우저로 이 화면을 가장 먼저 연다
// (AI 규칙 묶음 llms.txt가 이 주소를 가리킨다). 계산과 글은 src/site/map-core.js
// 위 탭(DS Tabs)으로 컴포넌트 · 블록을 나누고, 표 하나에 미리보기 · 이름 · DS · SB · 사용 안내 · AI 설명글(앞부분)을 둔다.
// 세 번째 탭 'DS에 없는 것'은 SB 블록 미리보기에서 직접 그린 부품을 부품별로 모은다 (catalog/sb-ds-missing.json)
// 미리보기 · 이름 · 대신 코드 · '전체 보기'를 누르면 페이지를 떠나지 않고 빠른 보기(DS Modal)로 본다. 문서로는 '문서 열기'로만 간다
import { useEffect, useMemo, useState } from 'react';
import type { MouseEvent } from 'react';
import { Head, copy as copyText, download } from '../ui';
import { catalog, components } from '../data';
import { pascal, repoComponent, sampleFor } from '../live';
import { Boundary } from './ComponentPage';
import { MISS_LEVEL, loadSections, sbMissingParts, sbPatterns, sbRoute } from '../sbp/data';
import type { SbMissingPart, SbSection } from '../sbp/data';
import mapJson from '../../../catalog/sb-ds-map.json';
import { AI_BASE, SITE, aiText, buildMap, groupRows } from '../map-core.js';
import type { MapRow } from '../map-core.js';
import { PREVIEWS } from '../sbp/previews';
import { CaseCtx } from '../sbp/kit';
import { Badge, Button, Modal, Tabs } from '../../ds';

const comps = Object.fromEntries(components.map((c) => [c.data.key, { figmaKey: c.data.figma?.componentKey || null, guide: c.guide || null }]));

/** DS 컴포넌트 기본 모양 (Figma 기본 속성 + 미리보기 글). 표에서는 줄여서(sbm-cthumb), 빠른 보기에서는 제 크기로(big) */
function CompThumb({ code, big = false }: { code: string; big?: boolean }) {
  const sc = components.find((c) => c.data.key === code.slice(2));
  const C = repoComponent(pascal(code.slice(2)));
  if (!sc || !C) return <span className="sbm-none">미리보기 없음</span>;
  const props: Record<string, unknown> = {};
  for (const p of sc.data.props || []) if ((p.type === 'variant' || p.type === 'boolean') && p.default != null) props[p.name.replace(/[^a-zA-Z0-9]/g, '')] = p.type === 'boolean' ? p.default === true || p.default === 'true' : p.default;
  const all = { ...props, ...(C.meta?.texts || {}), ...(sampleFor(C.meta, props) || {}) };
  return (
    <span className={big ? 'sbm-cbig' : 'sbm-cthumb'} aria-hidden="true">
      <Boundary resetKey={code}>
        <C {...all} />
      </Boundary>
    </span>
  );
}

/** 화면에는 주소의 # 뒤만 (전체 주소는 링크 title · AI 설명글에) */
const hashOf = (url: string) => url.replace(SITE, '');

/** SB 블록 주소: 4개까지 보이고 나머지는 '더 보기'로 (조회조건처럼 블록이 많은 줄이 길어지지 않게) */
function SbLinks({ items }: { items: MapRow['sb']['items'] }) {
  const [all, setAll] = useState(false);
  const MAX = 4;
  const list = all ? items : items.slice(0, MAX);
  return (
    <>
      {list.map((x) => (
        <a key={x.id} href={`#${x.url.split('#')[1]}`} className="mono sbm-url" title={x.url}>
          {hashOf(x.url).replace(/^#/, '')}
        </a>
      ))}
      {items.length > MAX ? (
        <button type="button" className="sbm-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? '접기' : `${items.length - MAX}개 더 보기`}
        </button>
      ) : null}
    </>
  );
}

/** 그냥 누름이면 페이지 안에서 처리하고(빠른 보기), Ctrl · ⌘ · Shift · 가운데 단추면 링크대로(새 탭 등) */
const plainClick = (e: MouseEvent, act: () => void) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  act();
};

/** 사용 안내. 표(compact): 용도(굵게) · 자리 · 쓸 때 / 쓰지 않을 때 앞 2개씩. 빠른 보기: 무엇까지 전부, 쓸 때 | 쓰지 않을 때 나란히.
 *  대신 코드는 빠른 보기로(onPick) */
function Usage({ r, onPick, compact = false }: { r: MapRow; onPick?: (code: string) => void; compact?: boolean }) {
  const u = r.usage;
  const N = compact ? 2 : 4;
  const more = (n: number) => (compact && n > N ? <li className="sbm-moreli">외 {n - N}개</li> : null);
  return (
    <div className={`sbm-use${compact ? ' is-compact' : ''}`}>
      {r.short ? <p className="sbm-short">{r.short}</p> : null}
      {r.place.length ? (
        <p className="sbm-place">
          <span className="sbm-role">자리</span> {r.place.join(' / ')}
        </p>
      ) : null}
      {!compact && u.what && u.what !== r.short ? <p className="sbm-what">{u.what}</p> : null}
      {u.use.length || u.avoid.length ? (
        <div className="sbm-when">
          {u.use.length ? (
            <div>
              <span className="sbm-role">쓸 때</span>
              <ul>
                {u.use.slice(0, N).map((x) => <li key={x}>{x}</li>)}
                {more(u.use.length)}
              </ul>
            </div>
          ) : null}
          {u.avoid.length ? (
            <div>
              <span className="sbm-role">쓰지 않을 때</span>
              <ul>
                {u.avoid.slice(0, N).map((a) => (
                  <li key={a.text}>
                    {a.text}
                    {a.alt ? (
                      <span className="sbm-alt">
                        {' '}→ {a.alt}
                        {a.codes.map((c) => (
                          <a key={c} href={`#${c}`} className="mono sbm-altc" onClick={onPick ? (e) => plainClick(e, () => onPick(c)) : undefined}>
                            {c}
                          </a>
                        ))}
                      </span>
                    ) : null}
                  </li>
                ))}
                {more(u.avoid.length)}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** 줄의 문서 주소: DS에 있으면 DS 문서, 없으면 첫 SB 블록 문서 */
const homeOf = (r: MapRow) => (r.ds.exists ? `#${r.code}` : r.sb.items[0] ? `#${r.sb.items[0].url.split('#')[1]}` : null);
/** SB 블록 주소(#sbp-<id>) → 미리보기 id */
const sbPreviewId = (url: string) => {
  const h = url.split('#')[1] || '';
  return h.startsWith('sbp-') ? h.slice(4) : null;
};

/** 미리보기는 그림일 뿐: 안의 단추 · 입력이 Tab · 스크린리더에 잡히지 않게 inert (React 18은 inert 속성을 모른다) */
const inert = (el: HTMLElement | null) => el?.setAttribute('inert', '');
/** 블록 미리보기에서는 첫 케이스(기본 상태)만 */
const noCases = { one: true, sel: 0, setCaps: () => {} };
/** 블록 미리보기에 쓸 SB 블록 (미리보기가 있는 것만) */
const sbWithPreview = (r: MapRow) => r.sb.items.filter((x) => { const id = sbPreviewId(x.url); return !!id && !!PREVIEWS[id]; });

/** 표 미리보기 칸: 컴포넌트는 기본 모양, 블록은 SB 블록 미리보기를 줄여서 */
function Thumb({ r }: { r: MapRow }) {
  if (r.kind === 'comp' && r.ds.exists) return <CompThumb code={r.code} />;
  const it = sbWithPreview(r)[0];
  const Pv = it ? PREVIEWS[sbPreviewId(it.url)!] : null;
  if (!Pv) return <span className="sbm-none">미리보기 없음</span>;
  return (
    <span className="sbm-bthumb" aria-hidden="true">
      <span className="sbm-bzoom">
        <Boundary resetKey={r.code}>
          <CaseCtx.Provider value={noCases}>
            <Pv />
          </CaseCtx.Provider>
        </Boundary>
      </span>
    </span>
  );
}

/** 빠른 보기 (DS Modal): 미리보기(컴포넌트는 제 크기 · 블록은 SB 블록 미리보기와 상태 고르기) + 사용 안내 + DS · SB. 문서로는 '문서 열기'로만 */
/** 빠른 보기 고르기: 드롭다운 대신 칩을 다 펼쳐 둔다 (한 번에 눌러 바꿈 · 표의 거르기 칩과 같은 모양) */
function Chips({ label, items, value, onPick }: { label: string; items: string[]; value: number; onPick: (i: number) => void }) {
  return (
    <div className="sbm-pop-pick">
      <span className="sbm-pop-pick-t">{label}</span>
      <span className="sbm-cats" role="group" aria-label={label}>
        {items.map((t, i) => (
          <button key={t + i} type="button" className={`sbm-cat${value === i ? ' on' : ''}`} aria-pressed={value === i} onClick={() => onPick(i)}>
            {t}
          </button>
        ))}
      </span>
    </div>
  );
}

function QuickView({ r, ready, onPick, onClose }: { r: MapRow; ready: boolean; onPick: (code: string) => void; onClose: () => void }) {
  const pvs = sbWithPreview(r);
  const [sb, setSb] = useState(0);
  const [caps, setCaps] = useState<string[]>([]);
  const [sel, setSel] = useState(0);
  useEffect(() => setSb(0), [r.code]);
  useEffect(() => {
    setSel(0);
    setCaps([]);
  }, [r.code, sb]);
  const ctx = useMemo(() => ({ one: true, sel, setCaps }), [sel]);
  const cur = pvs[sb] || pvs[0];
  const Preview = r.kind === 'block' && cur ? PREVIEWS[sbPreviewId(cur.url)!] : null;
  const home = homeOf(r);
  const go = (h: string) => {
    onClose();
    location.hash = h;
  };
  return (
    <Modal
      open
      portal
      className="sbm-pop"
      size={r.kind === 'block' ? 'large' : 'medium'}
      title={r.name}
      showBadge
      badgeLabel={KIND[r.kind]}
      showHeaderActions={false}
      onClose={onClose}
      content={
        <div className="sbm-pop-body">
          {r.kind === 'block' && (pvs.length > 1 || caps.length > 1) ? (
            <div className="sbm-pop-tools">
              {pvs.length > 1 ? <Chips label="SB 블록" items={pvs.map((x) => sbPreviewId(x.url)!)} value={sb} onPick={setSb} /> : null}
              {caps.length > 1 ? <Chips label="상태" items={caps} value={sel} onPick={setSel} /> : null}
            </div>
          ) : null}
          <div className={`sbm-pop-pv${r.kind === 'block' ? ' is-block' : ''}`} ref={inert}>
            {r.kind === 'comp' && r.ds.exists ? (
              <CompThumb code={r.code} big />
            ) : Preview ? (
              <CaseCtx.Provider value={ctx}>
                <Preview />
              </CaseCtx.Provider>
            ) : (
              <span className="sbm-none">미리보기 없음</span>
            )}
          </div>
          <div className="sbm-pop-info">
            <Usage r={r} onPick={onPick} />
            <dl className="sbm-pop-meta">
              <div>
                <dt>코드</dt>
                <dd className="mono">{r.code}</dd>
              </div>
              <div>
                <dt>DS라이브러리</dt>
                <dd>
                  {r.ds.exists ? <b>있음</b> : <span className="sbm-no">없음</span>}
                  {r.ds.figmaKey ? (
                    <button type="button" className="sbm-key" title={`Figma 컴포넌트 키 ${r.ds.figmaKey} · 눌러서 복사`} onClick={(e) => copyText(r.ds.figmaKey!, e.currentTarget)}>
                      Figma 키 복사
                    </button>
                  ) : null}
                </dd>
              </div>
              <div>
                <dt>SB라이브러리</dt>
                <dd>
                  {r.sb.exists ? <b>있음</b> : <span className="sbm-no">없음</span>}
                  {r.sb.items.map((x) => (
                    <a key={x.id} href={`#${x.url.split('#')[1]}`} className="mono sbm-url" title={`${x.url} (문서로 이동)`}>
                      {x.url.split('#')[1]}
                    </a>
                  ))}
                </dd>
              </div>
            </dl>
          </div>
          <div className="sbm-pop-ai">
            <p className="sbm-pop-ai-t">
              AI 설명글
              <button type="button" className="btn2 sm" disabled={!ready} onClick={(e) => copyText(`${AI_BASE}\n\n${aiText(r)}`, e.currentTarget)}>
                복사
              </button>
            </p>
            <pre>{ready ? aiText(r) : '불러오는 중…'}</pre>
          </div>
        </div>
      }
      trailingActions={
        <>
          <Button appearance="secondary" size="large" label="닫기" onClick={onClose} />
          {home ? <Button appearance="primary" size="large" label="문서 열기" onClick={() => go(home)} /> : null}
        </>
      }
    />
  );
}

type Filter = 'all' | 'both' | 'ds' | 'sb';
type Kind = 'comp' | 'block';
const KIND = { comp: '컴포넌트', block: '블록' } as const;
/** 묶음 이름: 탭이 이미 컴포넌트 · 블록을 나누므로 앞의 '컴포넌트 › '는 뺀다 */
const groupLabel = (g: string) => (g === '블록' ? 'DS에 있는 블록' : g.replace(/^컴포넌트 › /, ''));
const FILTER: Record<Filter, string> = { all: '전체', both: 'DS · SB 모두 있음', ds: 'DS에만 있음', sb: 'SB에만 있음' };

/** 'AI 설명글 .md 받기' 파일 이름: bss-ds-sb-map-<종류>[-<거르기>]-<날짜>.md */
const mdFile = (kind: Kind, f: Filter) => `bss-ds-sb-map-${kind === 'comp' ? 'components' : 'blocks'}${f === 'all' ? '' : `-${f}`}-${new Date().toISOString().slice(0, 10)}.md`;

/** 지금 탭 · 거르기의 줄을 마크다운 한 파일로: 머리(출처 · 받은 날 · 읽는 법) → 묶음(##) → 줄마다 AI 설명글(###) */
function mapMarkdown(rows: MapRow[], kind: Kind, f: Filter) {
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const L = [
    `# DS ↔ SB 매핑표 · ${KIND[kind]}${f === 'all' ? '' : ` (${FILTER[f]})`}`,
    '',
    `- 출처: ${SITE}#ds-map`,
    `- 받은 날: ${day}`,
    `- 줄 수: ${rows.length}`,
    `- ${AI_BASE}`,
    '',
    '## 읽는 법',
    '',
    '1. 묶음에서 용도로 고르고, 맞지 않으면 "쓰지 않을 때"의 → 대신 코드로 간다. DS에 있는 것을 먼저 쓰고, SB에만 있는 것은 DS에 맞는 것이 없을 때 쓴다. 여기 없는 것은 지어내지 않고 "DS에 없음"으로 남긴다.',
    '2. 항목은 늘 이 순서다: 용도 · 자리(블록) · DS · SB · 무엇 · 쓸 때 · 쓰지 않을 때 · 지킬 것 · 하지 말 것. 끝의 "정리 전:" 줄은 아직 안 적은 항목이다 (제한이 없다는 뜻이 아니다).',
    '3. 속성 · 상태는 DS 주소의 포털 문서에서 본다.',
  ];
  for (const g of groupRows(rows)) {
    L.push('', `## ${groupLabel(g.group)} (${g.rows.length})`);
    for (const r of g.rows) L.push('', aiText(r));
  }
  return `${L.join('\n')}\n`;
}

// ---------- DS에 없는 것: 부품마다 이유 · 비슷한 DS 컴포넌트 · 쓰는 SB 블록 ----------
type Level = SbMissingPart['level'];
const LEVELS = ['none', 'shape', 'swap'] as const;
const compName = (code?: string) => (code ? catalog.items.find((i) => i.code === code)?.name || code : '');
const blockHash = (id: string) => (id.startsWith('b-') ? id : sbRoute(id));
const blockText = (b: SbMissingPart['blocks'][number]) => (b.nums.length ? `${b.id} (${b.nums.join(', ')})` : b.id);
/** 엑셀에 붙여 넣을 표 (탭으로 나눔) */
const missTsv = (list: SbMissingPart[]) =>
  [['부품', '이유', '비슷한 DS 컴포넌트', '설명', '블록 수', '쓰는 SB 블록 (그림 번호)'], ...list.map((x) => [x.name, MISS_LEVEL[x.level].label, compName(x.near), x.notes.join(' / '), String(x.blocks.length), x.blocks.map(blockText).join(', ')])].map((row) => row.join('\t')).join('\n');
/** DS 담당에게 보낼 목록 (.md) */
const missMd = (list: SbMissingPart[]) => {
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
  const L = ['# DS라이브러리에 없는 것', '', `- 출처: ${SITE}#ds-map`, `- 받은 날: ${day}`, `- 부품 ${list.length}개 · SB 블록 미리보기에서 토큰으로 직접 그린 것`];
  for (const l of LEVELS) {
    const rows = list.filter((x) => x.level === l);
    if (!rows.length) continue;
    L.push('', `## ${MISS_LEVEL[l].label} (${rows.length})`, '', MISS_LEVEL[l].desc);
    for (const x of rows) L.push('', `### ${x.name}`, '', ...x.notes.map((t) => `- ${t}`), ...(x.near ? [`- 비슷한 DS 컴포넌트: ${compName(x.near)}`] : []), `- 쓰는 SB 블록: ${x.blocks.map(blockText).join(' · ')}`);
  }
  return `${L.join('\n')}\n`;
};

function MissingTable() {
  const [f, setF] = useState<Level | 'all'>('all');
  const n = (v: Level | 'all') => sbMissingParts.filter((x) => v === 'all' || x.level === v).length;
  const list = sbMissingParts.filter((x) => f === 'all' || x.level === f);
  return (
    <>
      <div className="sbm-bar">
        <span className="sbm-cats" role="group" aria-label="이유로 거르기">
          {(['all', ...LEVELS] as const).map((v) => (
            <button key={v} type="button" className={`sbm-cat${f === v ? ' on' : ''}`} aria-pressed={f === v} onClick={() => setF(v)}>
              {v === 'all' ? '전체' : MISS_LEVEL[v].label} <span>{n(v)}</span>
            </button>
          ))}
        </span>
        <span className="sbm-actions">
          <button type="button" className="btn2 sm" title="지금 거른 줄을 .md 파일 하나로 받습니다" onClick={() => download(`bss-ds-missing${f === 'all' ? '' : `-${f}`}-${new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })}.md`, missMd(list), 'text/markdown')}>
            목록 .md 받기
          </button>
          <button type="button" className="btn2 sm" title="엑셀에 붙여 넣을 수 있게 복사합니다" onClick={(e) => copyText(missTsv(list), e.currentTarget)}>
            표 복사
          </button>
        </span>
      </div>
      <div className="sbm-scroll">
        <div className="sbm-wrap">
          <table className="sbm sbm--miss">
            <colgroup>
              <col className="sbm-m-name" />
              <col />
              <col className="sbm-m-near" />
              <col className="sbm-m-n" />
              <col className="sbm-m-blk" />
            </colgroup>
            <thead>
              <tr>
                <th>부품</th>
                <th>설명</th>
                <th>비슷한 DS 컴포넌트</th>
                <th>블록 수</th>
                <th>쓰는 SB 블록 · 그림 번호</th>
              </tr>
            </thead>
            {LEVELS.filter((l) => list.some((x) => x.level === l)).map((l) => (
              <tbody key={l}>
                <tr className="sbm-grp">
                  <th colSpan={5} scope="colgroup">
                    {MISS_LEVEL[l].label} <span>{n(l)} · {MISS_LEVEL[l].desc}</span>
                  </th>
                </tr>
                {list.filter((x) => x.level === l).map((x) => (
                  <tr key={x.name}>
                    <td>
                      <b className="sbm-id">{x.name}</b>
                      <Badge type="basic" tone={l === 'none' ? 'attention' : 'neutral'} label={MISS_LEVEL[l].label} />
                    </td>
                    <td>
                      {x.notes.map((t) => (
                        <p key={t}>{t}</p>
                      ))}
                    </td>
                    <td>{x.near ? <a href={`#${x.near}`}>{compName(x.near)}</a> : <span className="sbm-empty">없음</span>}</td>
                    <td>{x.blocks.length}</td>
                    <td>
                      {x.blocks.map((b) => (
                        <p key={b.id}>
                          <a href={`#${blockHash(b.id)}`} className="mono">
                            {b.id}
                          </a>
                          {b.nums.length ? <span className="sbm-m-nums">{b.nums.join(' · ')}</span> : null}
                        </p>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      </div>
      <p className="note">SB 블록 미리보기를 만들면서 DS라이브러리에 없어 토큰으로 직접 그린 부품입니다 (catalog/sb-ds-missing.json). 그림 번호는 그 블록 문서의 주황색 번호이고, 번호가 없으면 번호 없이 그린 부분입니다.</p>
    </>
  );
}

export function DsMapPage() {
  const [secs, setSecs] = useState<Record<string, SbSection[]> | null>(null);
  useEffect(() => {
    let on = true;
    loadSections().then((m) => on && setSecs(m));
    return () => {
      on = false;
    };
  }, []);
  const rows = useMemo(() => groupRows(buildMap({ items: catalog.items, slots: (catalog as { slots?: unknown[] }).slots, comps, patterns: sbPatterns, sections: secs, map: mapJson as { base: Record<string, string>; sbBlocks: Record<string, string> } })).flatMap((g) => g.rows), [secs]);
  const [f, setF] = useState<Filter>('all');
  const [tab, setTab] = useState<Kind | 'miss'>('comp');
  const kind: Kind = tab === 'block' ? 'block' : 'comp';
  // 빠른 보기로 연 줄 (코드). 대신 코드처럼 지금 탭 밖의 것도 열 수 있게 전체 줄에서 찾는다
  const [pop, setPop] = useState<string | null>(null);
  const popRow = pop ? rows.find((r) => r.code === pop) || null : null;
  const pick = (code: string) => (rows.some((r) => r.code === code) ? setPop(code) : (location.hash = code));
  const test = (r: MapRow, v: Filter) => (v === 'all' ? true : v === 'both' ? r.ds.exists && r.sb.exists : v === 'ds' ? r.ds.exists && !r.sb.exists : !r.ds.exists);
  const inKind = rows.filter((r) => r.kind === kind);
  const n = (v: Filter) => inKind.filter((r) => test(r, v)).length;
  const shown = inKind.filter((r) => test(r, f));
  const groups = groupRows(shown);
  const chip = (v: Filter, label: string) => (
    <button key={v} type="button" className={`sbm-cat${f === v ? ' on' : ''}`} aria-pressed={f === v} disabled={!n(v) && f !== v} onClick={() => setF(v)}>
      {label} <span>{n(v)}</span>
    </button>
  );
  return (
    <>
      <Head
        eyebrow="매핑표 · DS라이브러리 ↔ SB라이브러리"
        title="DS ↔ SB 매핑표"
        lead="컴포넌트 · 블록마다 DS라이브러리와 SB라이브러리에 있는지, 무엇이고 언제 쓰는지를 한 줄로 모았습니다. 화면을 만드는 AI는 이 화면을 가장 먼저 봅니다."
      />
      <section className="sbm-howto" aria-label="AI가 읽는 법">
        <p className="sbm-howto-t">AI가 읽는 법</p>
        <ol>
          <li>
            <b>탭에서 컴포넌트 · 블록을 고르고 표에서 고른다.</b> 표는 묶음(컴포넌트: 버튼 · 입력 · 내비게이션 · 피드백 · 알림 · 컨테이너 · 테이블 … / 블록: DS에 있는 블록 → SB에만 있는 것)으로 나뉘어 있다. 사용 안내 칸의 굵은 글(용도)로 고르고, 맞지 않으면 쓰지 않을 때의 → 대신 코드로 간다. DS에 있는 것을 먼저 쓰고, SB에만 있는 것은 DS에 맞는 것이 없을 때 쓴다. 표에 없는 것은 지어내지 않고 "DS에 없음"으로 남긴다.
          </li>
          <li>
            <b>고른 줄의 AI 설명글 칸을 읽는다.</b> 칸에는 앞부분만 보이니 '전체 보기'로 펼치거나 '복사'한다 ('AI 설명글 .md 받기'는 지금 탭에서 거른 줄 전체를 파일 하나로). 항목은 늘 이 순서다: 용도 · 자리(블록) · DS · SB · 무엇 · 쓸 때 · 쓰지 않을 때 · 지킬 것 · 하지 말 것. 끝의 "정리 전:" 줄은 아직 안 적은 항목이다 (제한이 없다는 뜻이 아니다).
          </li>
          <li>
            <b>속성 · 상태는 DS 주소의 포털 문서에서 본다.</b> {AI_BASE}
          </li>
        </ol>
      </section>
      <div className="sbm-tabbar">
      <Tabs
        className="sbm-tabs"
        type="underline"
        size="medium"
        showCount
        aria-label="종류"
        value={tab}
        onValueChange={(v) => {
          setTab(v as Kind | 'miss');
          setF('all');
        }}
        items={[...(['comp', 'block'] as const).map((k) => ({ value: k, label: KIND[k], count: rows.filter((r) => r.kind === k).length })), { value: 'miss', label: 'DS에 없는 것', count: sbMissingParts.length }]}
      />
      </div>
      {tab === 'miss' ? (
        <MissingTable />
      ) : (
      <>
      <div className="sbm-bar">
        <span className="sbm-cats" role="group" aria-label="있는 곳으로 거르기">
          {chip('all', '전체')}
          {chip('both', 'DS · SB 모두 있음')}
          {chip('ds', 'DS에만 있음')}
          {chip('sb', 'SB에만 있음')}
        </span>
        <span className="sbm-actions">
          <button type="button" className="btn2 sm" disabled={!secs} title="지금 탭에서 거른 줄의 AI 설명글을 .md 파일 하나로 받습니다" onClick={() => download(mdFile(kind, f), mapMarkdown(shown, kind, f), 'text/markdown')}>
            AI 설명글 .md 받기
          </button>
          <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(JSON.stringify(shown, null, 2), e.currentTarget)}>
            JSON 복사
          </button>
        </span>
      </div>
      {!shown.length ? (
        <p className="note">고른 조건에 맞는 {KIND[kind]}이(가) 없습니다.</p>
      ) : (
        <div className="sbm-scroll">
        <div className="sbm-wrap">
          <table className="sbm">
            <colgroup>
              <col className="sbm-c-pv" />
              <col className="sbm-c-name" />
              <col className="sbm-c-ds" />
              <col className="sbm-c-sb" />
              <col />
              <col className="sbm-c-ai" />
            </colgroup>
            <thead>
              <tr>
                <th>미리보기</th>
                <th>이름</th>
                <th>DS라이브러리</th>
                <th>SB라이브러리</th>
                <th>사용 안내</th>
                <th>AI 설명글</th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.group}>
                <tr className="sbm-grp">
                  <th colSpan={6} scope="colgroup">
                    {groupLabel(g.group)} <span>{g.rows.length}</span>
                  </th>
                </tr>
                {g.rows.map((r) => {
                  const home = homeOf(r);
                  const text = aiText(r);
                  return (
                    <tr key={r.code}>
                      <td>
                        <div
                          className="sbm-thumb"
                          role="button"
                          tabIndex={0}
                          title={`${r.name} 빠른 보기`}
                          aria-label={`${r.name} 빠른 보기`}
                          onClick={() => setPop(r.code)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setPop(r.code);
                            }
                          }}
                        >
                          <span className="sbm-thumb-in" ref={inert}>
                            <Thumb r={r} />
                          </span>
                        </div>
                      </td>
                      <td>
                        {home ? (
                          <a href={home} className="sbm-id" title="눌러서 빠른 보기 (Ctrl · ⌘ + 누르면 새 탭으로 문서)" onClick={(e) => plainClick(e, () => setPop(r.code))}>
                            {r.name}
                          </a>
                        ) : (
                          <span className="sbm-id">{r.name}</span>
                        )}
                        {r.name !== r.code ? <span className="mono sbm-code">{r.code}</span> : null}
                      </td>
                      <td className="sbm-lib">
                        {r.ds.exists ? <b className="sbm-has on">있음</b> : <span className="sbm-has">없음</span>}
                        {r.ds.figmaKey ? (
                          <button type="button" className="sbm-key" title={`Figma 컴포넌트 키 ${r.ds.figmaKey} · 눌러서 복사`} onClick={(e) => copyText(r.ds.figmaKey!, e.currentTarget)}>
                            Figma 키 복사
                          </button>
                        ) : r.ds.exists && r.kind === 'comp' ? (
                          <span className="sbm-empty">Figma 키 없음</span>
                        ) : null}
                      </td>
                      <td className="sbm-lib">
                        {r.sb.exists ? <b className="sbm-has on">있음</b> : <span className="sbm-has">없음</span>}
                        <SbLinks items={r.sb.items} />
                      </td>
                      <td>
                        <Usage r={r} onPick={pick} compact />
                      </td>
                      <td className="sbm-ai">
                        <pre>{secs ? text : '불러오는 중…'}</pre>
                        <span className="sbm-aiacts">
                          <button type="button" className="btn2 sm" onClick={() => setPop(r.code)}>
                            전체 보기
                          </button>
                          <button type="button" className="btn2 sm" disabled={!secs} onClick={(e) => copyText(`${AI_BASE}\n\n${text}`, e.currentTarget)}>
                            복사
                          </button>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
        </div>
      )}
      {popRow ? <QuickView r={popRow} ready={!!secs} onPick={pick} onClose={() => setPop(null)} /> : null}
      <p className="note">
        SB라이브러리 있음 = 이 DS를 바탕으로 SB라이브러리에 블록이 있음 (catalog/sb-ds-map.json). 사용 안내 · AI 설명글은 컴포넌트 사용 가이드 · 블록 정책 · SB 블록 스펙에서 옮겼습니다.
      </p>
      </>
      )}
    </>
  );
}
