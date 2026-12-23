// SB 블록의 Figma 마스터 (NEXT BSS StoryBoard Guide · Block List).
// 문서에는 레이어 ID · Figma 노드 · 변형 · 속성만 보인다(개발 정보). 미리보기는 previews · demos가 DS 컴포넌트로 조립해 그린다.
// 어느 SB 블록에 붙는지(on)와 레이어 ID는 catalog/sb-masters.config.json, 값은 scripts/build_sb_masters.mjs가 Figma에서 만든다.
import { useEffect, useState } from 'react';
import configJson from '../../../catalog/sb-masters.config.json';
import { CopyBtn, joinNodes } from '../ui';

export interface MasterRef {
  id: string;
  /** Figma 레이어 ID (#b-ps-…). 정해지지 않았으면 없음 */
  layer?: string;
  node?: string;
  frames?: [string, string][];
  on: string[];
}
interface MasterData {
  props: { name: string; type: string }[];
  variants: { props: Record<string, string> }[];
  uses: string[];
}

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
/** 머리 확인 줄의 'Figma ↗' 링크: 마스터 컴포넌트(없으면 첫 견본 프레임) 노드 주소. 마스터가 없으면 null */
export function masterUrl(code: string): string | null {
  const m = mastersOf(code).find((x) => x.node || x.frames?.length);
  const node = m?.node || m?.frames?.[0]?.[1];
  return node ? figmaUrl(node) : null;
}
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
