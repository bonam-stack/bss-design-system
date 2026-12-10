// map-core.js의 타입 (매핑표 공용 계산)
export const SITE: string;
export interface MapRow {
  code: string;
  kind: 'comp' | 'block';
  name: string;
  ds: { exists: boolean; url: string | null; figmaKey: string | null };
  sb: { exists: boolean; items: { id: string; url: string }[] };
  usage: { what: string; use: string[]; avoid: { text: string; alt: string }[]; do: string[]; dont: string[] };
}
export function buildMap(d: {
  items: unknown[];
  comps: Record<string, { figmaKey?: string | null; guide?: unknown }>;
  patterns: unknown[];
  sections?: Record<string, { title: string; text: string }[]> | null;
  map: { base: Record<string, string>; sbBlocks: Record<string, string> };
}): MapRow[];
export function aiText(r: MapRow): string;
