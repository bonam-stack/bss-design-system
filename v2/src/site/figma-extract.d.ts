// figma-extract.js(변환기)의 타입. 규칙은 v2/components/SCHEMA.md.
import type { ComponentData } from '../ds/figma/types';

export interface VarInfo {
  name: string;
  collection?: string;
  type?: string;
  value?: unknown;
  alias?: string;
  key?: string;
}
export const SCHEMA_VERSION: 2;
export function hexColor(c: { r: number; g: number; b: number; a?: number }, alpha?: number): string;
export function cssName(figmaName: string): string;
export function keyOf(name: string): string;
export function restToComponent(
  entry: { document: unknown; components?: unknown; componentSets?: unknown; styles?: unknown },
  opts: { fileKey: string; nodeId: string; page?: { nodeId: string; name: string } | null; today?: string; varInfo: (id: string) => VarInfo | null },
): { component: ComponentData; unknownVariables: string[] };
