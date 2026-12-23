// SB 블록의 Figma 마스터 (NEXT BSS StoryBoard Guide · Block List).
// 문서에는 레이어 ID(머리 정보 줄) · 변형 · 속성(02 Properties › 속성 목록) · Figma 노드(04 개발 정보 › Figma 정보)만 보인다. 미리보기는 previews · demos가 DS 컴포넌트로 조립해 그린다.
// 어느 SB 블록에 붙는지(on)와 레이어 ID는 catalog/sb-masters.config.json, 값은 scripts/build_sb_masters.mjs가 Figma에서 만든다.
import { useEffect, useState } from 'react';
import configJson from '../../../catalog/sb-masters.config.json';
import { CodeLink, CopyBtn, joinNodes } from '../ui';

export interface MasterRef {
  id: string;
  /** Figma 레이어 ID (#b-ps-…). 정해지지 않았으면 없음 */
  layer?: string;
  node?: string;
  frames?: [string, string][];
  on: string[];
}
export interface MasterData {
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
/** 마스터 파일 하나 (없으면 null) */
export const loadMaster = (id: string): Promise<MasterData | null> => files[`../../../catalog/sb-masters/${id}.json`]?.().then((m) => m.default) ?? Promise.resolve(null);
/** 이 블록에 붙는 마스터들의 파일 (mastersOf 순서) */
export const loadMastersOf = (code: string) => Promise.all(mastersOf(code).map((m) => loadMaster(m.id)));
/** 레이어 ID (겹치지 않게) */
export const layerIdsOf = (code: string) => [...new Set(mastersOf(code).flatMap((m) => (m.layer ? [m.layer] : [])))];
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

/** 04 개발 정보 › Figma 정보: 레이어 ID · 기준 · Figma 링크 · 같은 마스터를 쓰는 블록 · 그 밖에 쓰는 것(DS라이브러리 밖 Figma 이름).
 *  변형 · 속성은 02 Properties › 속성 목록(MasterProps), DS 컴포넌트는 04 DS라이브러리 연결 표에 있다. isDs = DS라이브러리 컴포넌트 이름인가 */
export function MasterInfo({ code, isDs }: { code: string; isDs?: (name: string) => boolean }) {
  const L = mastersOf(code);
  return (
    <>
      {L.length ? (
        L.map((m) => <InfoOne key={m.id} m={m} self={code} isDs={isDs} />)
      ) : (
        <p className="note">NEXT BSS StoryBoard Guide v{masterSource.version}에 이 블록의 마스터 컴포넌트 · 견본 프레임이 연결되어 있지 않습니다.</p>
      )}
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
function InfoOne({ m, self, isDs }: { m: MasterRef; self: string; isDs?: (name: string) => boolean }) {
  const d = useMaster(m.id);
  const nodes: [string, string][] = m.node ? [['마스터 컴포넌트', m.node]] : m.frames || [];
  const others = m.on.filter((c) => c !== self);
  // Figma 레이어 이름 그대로 (내부 조각 _ · 아이콘 자리는 뺌). DS 컴포넌트는 DS라이브러리 연결 표에 있으므로 isDs가 있으면 그 밖의 것만
  const uses = (d?.uses || []).filter((u) => !/^_|^Icon|^IconSlot$/.test(u) && !isDs?.(u));
  return (
    <dl className="kv">
      <dt>레이어 ID</dt>
      <dd>{m.layer ? <CopyBtn value={m.layer} /> : '정해지지 않음 (Figma Block List에 ID가 없음)'}</dd>
      <dt>기준</dt>
      <dd>{m.node ? '마스터 컴포넌트의 값' : '마스터 컴포넌트가 없어 견본 프레임의 값'} · NEXT BSS StoryBoard Guide v{masterSource.version} ({masterSource.date})</dd>
      <dt>Figma</dt>
      <dd>{joinNodes(nodes.map(([n, id]) => <a key={id} href={figmaUrl(id)} target="_blank" rel="noreferrer">{n} ↗</a>), ' · ')}</dd>
      {others.length ? (
        <>
          <dt>같은 마스터를 쓰는 블록</dt>
          <dd>{joinNodes(others.map((c) => (c.startsWith('b-') ? <CodeLink key={c} code={c} /> : <a key={c} href={`#sbp-${c}`} className="mono">{c}</a>)), ' · ')}</dd>
        </>
      ) : null}
      {uses.length ? (
        <>
          <dt>{isDs ? '그 밖에 쓰는 것' : '안에 쓰는 것'}</dt>
          <dd>{uses.join(' · ')}</dd>
        </>
      ) : null}
    </dl>
  );
}

/** 마스터의 속성 목록 행: 변형 속성은 값을 모아서, 그 밖의 속성(slot · boolean · text …)은 종류만. 견본 프레임만 있으면 없음 */
export function masterPropRows(m: MasterRef, d: MasterData | null): [string, string, string][] {
  if (!m.node || !d) return [];
  const axes = new Map<string, Set<string>>();
  d.variants.forEach((v) => Object.entries(v.props).forEach(([k, x]) => axes.set(k, (axes.get(k) || new Set()).add(x))));
  return [...[...axes].map(([k, s]): [string, string, string] => [k, 'variant', [...s].join(' · ')]), ...d.props.filter((p) => p.type !== 'variant').map((p): [string, string, string] => [p.name, p.type, '—'])];
}

/** 02 Properties › 속성 목록의 Figma 마스터 표 (data를 주면 그것으로, 없으면 불러와서). 여러 마스터면 마스터마다.
 *  head면 표가 있을 때만 소제목(h3 속성 목록)과 설명을 함께 그린다 (DS라이브러리 블록 문서) */
export function MasterProps({ code, data, head }: { code: string; data?: (MasterData | null)[]; head?: boolean }) {
  const L = mastersOf(code);
  const [got, setGot] = useState<(MasterData | null)[] | null>(data ?? null);
  useEffect(() => {
    if (data) return setGot(data);
    let on = true;
    setGot(null);
    loadMastersOf(code).then((v) => on && setGot(v));
    return () => {
      on = false;
    };
  }, [code, data]);
  if (!got) return null;
  const parts = L.map((m, i) => [m, masterPropRows(m, got[i] ?? null)] as const).filter(([, r]) => r.length);
  if (!parts.length) return null;
  return (
    <>
      {head ? (
        <>
          <h3 id="sb-props">속성 목록</h3>
          <p className="note">Figma 마스터 컴포넌트의 변형 · 속성입니다.</p>
        </>
      ) : null}
      {parts.map(([m, rows]) => (
        <div key={m.id} className="tw">
          <table className="data sbp-pol sbp-mprops">
            {parts.length > 1 ? <caption>{m.layer || m.id}</caption> : null}
            <thead>
              <tr>
                <th>속성</th>
                <th>종류</th>
                <th>값</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([k, t, v]) => (
                <tr key={k}>
                  <td><code>{k}</code></td>
                  <td>{t}</td>
                  <td>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
