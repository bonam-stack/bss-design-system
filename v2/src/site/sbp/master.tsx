// SB 블록의 Figma 마스터 (NEXT BSS StoryBoard Guide · Block List).
// 마스터 컴포넌트의 속성 · 변형 · 레이어 값(catalog/sb-masters/<이름>.json)을 코드로 그린다. 그림 파일은 쓰지 않는다.
// 어느 SB 블록에 붙는지(on)와 레이어 ID는 catalog/sb-masters.config.json, 값은 scripts/build_sb_masters.mjs가 Figma에서 만든다.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import configJson from '../../../catalog/sb-masters.config.json';
import { icons as portalIcons } from '../data';
import { FigmaView } from '../../ds/figma/FigmaView';
import { defaultValues } from '../../ds/figma/variants';
import type { ComponentData, IconMap, PropValues, Variant } from '../../ds/figma/types';
import { CopyBtn, joinNodes } from '../ui';
import { CtlToggle } from '../controls';
import { useCases } from './kit';

export interface MasterRef {
  id: string;
  /** Figma 레이어 ID (#b-ps-…). 정해지지 않았으면 없음 */
  layer?: string;
  node?: string;
  frames?: [string, string][];
  on: string[];
}
type MasterData = ComponentData & { layerId: string | null; isMaster: boolean; uses: string[]; svg: Record<string, string>; variants: (Variant & { marks?: Record<string, string> })[] };

const cfg = configJson as unknown as { source: { fileKey: string; version: string; date: string }; masters: Record<string, Omit<MasterRef, 'id'>> };
export const masterSource = cfg.source;
export const masters: MasterRef[] = Object.entries(cfg.masters).map(([id, m]) => ({ id, ...m }));
/** 이 SB 블록(패턴 id) · 카탈로그 블록 코드에 붙는 마스터 */
export const mastersOf = (code: string) => masters.filter((m) => m.on.includes(code));

const files = import.meta.glob<{ default: MasterData }>('../../../catalog/sb-masters/*.json');
export function useMaster(id: string): MasterData | null {
  const [d, setD] = useState<MasterData | null>(null);
  useEffect(() => {
    let on = true;
    setD(null);
    files[`../../../catalog/sb-masters/${id}.json`]?.().then((m) => on && setD(m.default));
    return () => {
      on = false;
    };
  }, [id]);
  return d;
}

const PORTAL_ICONS: IconMap = Object.fromEntries(portalIcons.icons.filter((i) => i.svg).map((i) => [i.key, { svg: i.svg!, colored: i.style === 'colored' }]));

/** 변형 이름: 속성 이름이 뜻 없는 것(속성 1 · Property 1)은 값만 */
const label = (v: Variant) => Object.entries(v.props).map(([k, x]) => (/^(속성|Property) ?\d+$|^보기$|^type$/i.test(k) ? x : `${k} ${x}`)).join(' · ');

function One({ d, v, icons, values, note, marked }: { d: MasterData; v: MasterData['variants'][number]; icons: IconMap; values: PropValues; note: string; marked: boolean }) {
  // 미리보기 칸보다 넓은 블록은 칸에 맞춰 줄인다 (40%까지, 그보다 넓으면 가로 스크롤)
  const box = useRef<HTMLDivElement>(null);
  const [z, setZ] = useState(1);
  const w = v.size?.[0] || 1;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setZ(Math.max(0.4, Math.min(1, el.clientWidth / w)));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w]);
  return (
    <div className="sbp-mock" ref={box}>
      <div className="sbp-master" style={{ zoom: z }} {...{ inert: '' }}>
        <FigmaView data={d} icons={icons} selection={v.props} values={values} prefix={`sbm-${d.key}`} marks={marked ? v.marks : undefined} />
      </div>
      {note ? <p className="sbp-mock-note">{note}{z < 1 ? ` (${Math.round(z * 100)}%로 줄여 보임)` : ''}</p> : null}
    </div>
  );
}

/** Figma 레이어 ID (복사 단추): 화면 설계에서 이 이름을 레이어에 그대로 쓴다 */
export function LayerIds({ code }: { code: string }) {
  const ids = [...new Set(mastersOf(code).flatMap((m) => (m.layer ? [m.layer] : [])))];
  if (!ids.length) return null;
  return (
    <p className="sbp-layer">
      <span className="note">레이어 ID</span>
      {ids.map((x) => (
        <span key={x} className="sbp-layer-id">
          <CopyBtn value={x} />
        </span>
      ))}
    </p>
  );
}

/** 개발 정보 안의 마스터 정보: 레이어 ID · Figma 노드 · 변형 · 속성 · 안에 쓰는 컴포넌트 */
export function MasterInfo({ code }: { code: string }) {
  const L = mastersOf(code);
  if (!L.length) return null;
  return (
    <>
      <h3>Figma 마스터</h3>
      {L.map((m) => (
        <InfoOne key={m.id} m={m} />
      ))}
    </>
  );
}
const figmaUrl = (node: string) => `https://www.figma.com/design/${masterSource.fileKey}/?node-id=${node.replace(':', '-')}`;
function InfoOne({ m }: { m: MasterRef }) {
  const d = useMaster(m.id);
  const nodes: [string, string][] = m.node ? [['마스터 컴포넌트', m.node]] : m.frames || [];
  // 뜻이 같은 이름이 여러 번 나오므로 변형 속성은 이름마다 값을 모은다
  const axes = new Map<string, Set<string>>();
  if (m.node) d?.variants.forEach((v) => Object.entries(v.props).forEach(([k, x]) => axes.set(k, (axes.get(k) || new Set()).add(x))));
  const props = d?.props.filter((p) => p.type !== 'variant') || [];
  return (
    <dl className="kv">
      <dt>레이어 ID</dt>
      <dd>{m.layer ? <CopyBtn value={m.layer} /> : '정해지지 않음 (Figma Block List에 ID가 없음)'}</dd>
      <dt>기준</dt>
      <dd>{m.node ? '마스터 컴포넌트의 값' : '마스터 컴포넌트가 없어 견본 프레임의 값'} · NEXT BSS StoryBoard Guide v{masterSource.version} ({masterSource.date})</dd>
      <dt>Figma</dt>
      <dd>{joinNodes(nodes.map(([n, id]) => <a key={id} href={figmaUrl(id)} target="_blank" rel="noreferrer">{n}</a>), ' · ')}</dd>
      {axes.size ? (
        <>
          <dt>변형</dt>
          <dd>{[...axes].map(([k, s]) => <div key={k}><code>{k}</code> {[...s].join(' · ')}</div>)}</dd>
        </>
      ) : null}
      {props.length ? (
        <>
          <dt>속성</dt>
          <dd>{props.map((p) => `${p.name} (${p.type})`).join(' · ')}</dd>
        </>
      ) : null}
      {d?.uses.length ? (
        <>
          <dt>안에 쓰는 것</dt>
          <dd>{d.uses.filter((u) => !/^_|^Icon|^IconSlot$/.test(u)).join(' · ') || '없음'}</dd>
        </>
      ) : null}
    </dl>
  );
}

/** 마스터 하나: 변형마다 한 장. 켜기/끄기 속성은 위 토글로 모든 변형에 한 번에 */
export function MasterPreview({ id }: { id: string }) {
  const d = useMaster(id);
  return d ? <Loaded key={id} d={d} /> : <p className="note">불러오는 중…</p>;
}
function Loaded({ d }: { d: MasterData }) {
  const icons = useMemo<IconMap>(() => ({ ...PORTAL_ICONS, ...Object.fromEntries(Object.entries(d.svg).map(([k, svg]) => [k, { svg, colored: true }])) }), [d]);
  const [values, setValues] = useState<PropValues>(() => defaultValues(d));
  // 어느 레이어도 움직이지 않는 속성(안쪽 부품에만 이어진 것)은 토글을 두지 않는다
  const flags = useMemo(() => {
    const used = new Set<string>();
    const walk = (n: NonNullable<Variant['layer']>) => {
      Object.values(n.propRefs || {}).forEach((r) => used.add(r));
      (n.children || []).forEach(walk);
    };
    d.variants.forEach((v) => v.layer && walk(v.layer));
    return d.props.filter((p) => p.type === 'boolean' && used.has(p.figmaName));
  }, [d]);
  const cases = useCases(d.variants.map((v, i) => [d.variants.length > 1 ? `${i + 1}. ${label(v)}` : '', v] as [string, MasterData['variants'][number]]));
  return (
    <>
      {flags.length ? (
        <div className="cmp-flags" role="group" aria-label="마스터 속성 켜기 · 끄기">
          {flags.map((p) => (
            <CtlToggle key={p.figmaName} name={p.name} checked={!!values[p.figmaName]} onChange={(v) => setValues({ ...values, [p.figmaName]: v })} />
          ))}
        </div>
      ) : null}
      {cases.map(([note, v], i) => (
        <One key={v.nodeId} d={d} v={v} icons={icons} values={values} note={note} marked={i === 0 || Object.keys(v.marks || {}).length > 0} />
      ))}
    </>
  );
}
