// map-core.js의 타입 (매핑표 공용 계산)
export const SITE: string;
export const AI_BASE: string;
export interface MapAvoid { text: string; alt: string; codes: string[] }
export interface MapRow {
  code: string;
  kind: 'comp' | 'block';
  name: string;
  /** 한 줄 용도 */
  short: string;
  /** 묶음: 블록 · 컴포넌트 › 입력 · SB에만 있음 › … */
  group: string;
  /** 블록이 놓이는 자리 (레이아웃 › 영역 (슬롯 경로)) */
  place: string[];
  /** '쓰지 않을 때'의 대신 쓸 DS 코드 */
  alts: string[];
  ds: { exists: boolean; url: string | null; figmaKey: string | null };
  sb: { exists: boolean; items: { id: string; url: string }[] };
  usage: { what: string; use: string[]; avoid: MapAvoid[]; do: string[]; dont: string[] };
}
export function buildMap(d: {
  items: unknown[];
  slots?: unknown[];
  comps: Record<string, { figmaKey?: string | null; guide?: unknown }>;
  patterns: unknown[];
  sections?: Record<string, { title: string; text: string }[]> | null;
  map: { base: Record<string, string>; sbBlocks: Record<string, string> };
}): MapRow[];
export function aiText(r: MapRow): string;
export function altLabel(a: MapAvoid): string;
export function groupRows(rows: MapRow[]): { group: string; rows: MapRow[] }[];
