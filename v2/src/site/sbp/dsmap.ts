// 매핑표 모델 (DS라이브러리 중심): DS 컴포넌트 · 블록마다 SB라이브러리에 겹치는 블록이 있는지, SB 블록이 쓰는지.
// 반대로 SB라이브러리에만 있는 것(DS에 바탕이 없는 SB 블록 · DS에 없는 컴포넌트 · 기능 블록)도 모은다.
// AI 규칙 묶음(scripts/build_ai_rules.mjs → mapping.md)도 같은 기준으로 만든다: catalog/sb-ds-map.json
import * as P from '../portal/store';
import { componentByKey } from '../data';
import { dsCode, sbBase, sbPatterns } from './data';

export type MapStatus = 'overlap' | 'used' | 'none';
export interface DsMapRow {
  code: string;
  kind: 'comp' | 'block';
  name: string;
  meaning: string;
  /** components/<key>/component.json figma.componentKey (블록은 아직 없음) */
  figmaKey: string | null;
  /** 겹침: 이 DS를 바탕으로 SB라이브러리에서 따로 짠 블록 (same = 이름까지 같음) */
  overlap: { id: string; same: boolean }[];
  /** 컴포넌트로 쓰는 SB 블록 (겹침 제외) */
  usedBy: string[];
  status: MapStatus;
}
export interface SbOnlyRow {
  id: string;
  /** pattern = 등록 UI 패턴(DS에 바탕 없음) · comp = DS에 없는 컴포넌트 · block = SB 기능 · BO · 임시 블록 */
  type: 'pattern' | 'comp' | 'block';
  name: string;
  meaning: string;
  /** 페이지 주소 (없으면 null) */
  href: string | null;
  /** comp: 쓰는 SB 블록 */
  usedBy: string[];
}

export const STATUS_LABEL: Record<MapStatus, string> = { overlap: '겹침 있음', used: 'SB에서 씀', none: 'SB에 없음' };
const KIND_LABEL = { comp: 'DS 컴포넌트', block: 'DS 블록' } as const;

export function dsMapRows(): DsMapRow[] {
  const items = P.items().filter((i) => (i.kind === 'comp' || i.kind === 'block') && !P.isSb(i) && i.status !== 'tmp');
  return items.map((i) => {
    const overlap = sbPatterns.filter((p) => sbBase(p.id) === i.code).map((p) => ({ id: p.id, same: p.id === i.code.slice(2) || p.id.replace(/_/g, '-') === i.code.slice(2) }));
    const usedBy = sbPatterns.filter((p) => !overlap.some((o) => o.id === p.id) && p.components.some((c) => dsCode(c) === i.code)).map((p) => p.id);
    const comp = i.kind === 'comp' ? componentByKey(i.code.slice(2)) : null;
    return {
      code: i.code,
      kind: i.kind as 'comp' | 'block',
      name: i.name,
      meaning: i.meaning || '',
      figmaKey: comp?.data.figma?.componentKey || null,
      overlap,
      usedBy,
      status: overlap.length ? 'overlap' : usedBy.length ? 'used' : 'none',
    };
  });
}

export function sbOnlyRows(): SbOnlyRow[] {
  const noBase = sbPatterns.filter((p) => !sbBase(p.id)).map((p): SbOnlyRow => ({ id: p.id, type: 'pattern', name: p.id, meaning: p.summary, href: `sbp-${p.id}`, usedBy: [] }));
  const names = [...new Set(sbPatterns.flatMap((p) => p.components))].filter((c) => {
    const k = dsCode(c);
    return !k || !P.item(k);
  });
  const comps = names.map((c): SbOnlyRow => ({ id: c, type: 'comp', name: c, meaning: 'Storyboard 컴포넌트 · DS라이브러리에 없음', href: null, usedBy: sbPatterns.filter((p) => p.components.includes(c)).map((p) => p.id) }));
  const blocks = P.items()
    .filter((i) => P.isSb(i))
    .map((i): SbOnlyRow => ({ id: i.code, type: 'block', name: i.name, meaning: `${P.SB_GROUP[P.sbDomain(i)!]}${i.status === 'tmp' ? ' (임시)' : ''} · ${i.meaning || ''}`, href: i.code, usedBy: [] }));
  return [...comps, ...noBase, ...blocks];
}

const list = (xs: string[], n = 12) => (xs.length > n ? `${xs.slice(0, n).join(' · ')} 외 ${xs.length - n}개` : xs.join(' · '));

/** AI가 매핑표에서 먼저 읽는 한 줄 묶음 */
export function dsAiText(r: DsMapRow) {
  const L = [`[${KIND_LABEL[r.kind]}] ${r.name} (${r.code})`, `Figma 컴포넌트 키: ${r.figmaKey || '없음'}`];
  if (r.meaning) L.push(`의미: ${r.meaning}`);
  L.push(`SB라이브러리 겹침: ${r.overlap.length ? `있음 ${r.overlap.length}개 — ${r.overlap.map((o) => o.id + (o.same ? '(같은 이름)' : '')).join(' · ')}` : '없음'}`);
  L.push(`SB라이브러리에서 쓰는 블록: ${r.usedBy.length ? `${r.usedBy.length}개 — ${list(r.usedBy)}` : '없음'}`);
  L.push(
    r.status === 'overlap'
      ? `판단: 이 DS를 업무에 맞게 짠 SB 블록이 따로 있다. 업무 화면에서는 겹치는 SB 블록의 설명을 먼저 보고 고르며, 같은 역할을 새로 만들지 않는다.`
      : r.status === 'used'
        ? `판단: SB 블록 안에서 이 DS ${r.kind === 'comp' ? '컴포넌트' : '블록'}를 그대로 쓴다. 겹치는 SB 블록은 없다.`
        : `판단: SB라이브러리에 겹치는 것도 쓰는 블록도 없다. 필요하면 이 DS를 그대로 쓴다.`,
  );
  return L.join('\n');
}

export function sbOnlyAiText(r: SbOnlyRow) {
  const T = { pattern: 'SB 블록 · DS에 바탕 없음', comp: 'SB 컴포넌트 · DS에 없음', block: 'SB 블록' }[r.type];
  const L = [`[${T}] ${r.name}${r.type === 'block' ? ` (${r.id})` : ''}`];
  if (r.meaning) L.push(`의미: ${r.meaning}`);
  if (r.usedBy.length) L.push(`쓰는 SB 블록: ${list(r.usedBy)}`);
  L.push(r.type === 'comp' ? '판단: DS라이브러리에 없다. 지어내지 말고 "DS에 없음"으로 남긴다.' : '판단: SB라이브러리에만 있다. DS에 같은 역할이 없으니 이 SB 블록을 쓴다.');
  return L.join('\n');
}
