// SB라이브러리 › Block List: Figma BSS Block List의 블록 · 패턴과 레이어 ID (#b-ps-… PC Shell · #b-ms-… Mobile Shell).
// 데이터 · 그림은 scripts/build_sb_block_list.py가 Figma에서 만든다.
import listJson from '../../../catalog/sb-block-list.json';

export type SblStatus = 'ready' | 'tbd' | 'todo' | 'off';
export interface SblBlock {
  id: string;
  /** Figma 레이어 ID (미정이면 null) */
  layerId: string | null;
  name: string;
  group: string;
  status: SblStatus;
  isNew: boolean;
  nodeId: string;
  images: { file: string; w: number; h: number; caption: string }[];
  /** 안에 든 블록의 레이어 이름 */
  inner: string[];
  /** 같은 것을 그린 SB 블록(#sbp-…) */
  sb: string[];
  /** 같은 것을 그린 DS 블록 · 컴포넌트 */
  ds: string[];
  components: string[];
  docs: string[];
  notes: string[];
}
const data = listJson as { source: { name: string; version: string; date: string; fileKey: string; nodeId: string }; groups: string[]; blocks: SblBlock[] };
export const sblSource = data.source;
export const sblGroups = data.groups;
export const sblBlocks = data.blocks;
export const SBL_STATUS: Record<SblStatus, string> = { ready: '견본 있음', tbd: '정의 전 (TBD)', todo: '작업필요', off: '쓰지 않음' };
/** 주소: #sbl-<레이어 ID에서 #을 뗀 것> (ID가 없는 카드는 따로 정한 이름) */
export const sblRoute = (id: string) => `sbl-${id}`;
/** 견본이 있는 것만 문서가 있다. 정의 전 · 작업필요는 전체 표에만 */
export const sblHasDoc = (b: SblBlock) => b.images.length > 0;
export const sblBlock = (route: string) => (route.startsWith('sbl-') ? sblBlocks.find((b) => b.id === route.slice(4) && sblHasDoc(b)) || null : null);
export const sblById = (id: string) => sblBlocks.find((b) => b.id === id) || null;
/** SB 블록 · DS 코드 → 레이어 ID가 있는 Block List 항목 */
export const sblOf = (code: string) => sblBlocks.filter((b) => b.layerId && (b.sb.includes(code) || b.ds.includes(code)));

const imgs = import.meta.glob<string>('./img/*.webp', { eager: true, query: '?url', import: 'default' });
export const sblImg = (file: string) => imgs[`./img/${file}`];
