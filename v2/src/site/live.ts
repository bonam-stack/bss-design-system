// 포털에서 고친 컴포넌트 코드(TSX)를 브라우저에서 바로 돌린다.
// sucrase로 TypeScript · JSX를 걷어 내고, import는 사이트가 가진 모듈(react · ../shared · ../field · ./다른컴포넌트)로 잇는다.
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import type { ComponentType } from 'react';
import { transform } from 'sucrase';
import * as shared from '../ds/shared';
import * as field from '../ds/field';

const modules = import.meta.glob<Record<string, unknown>>('../ds/components/*.tsx', { eager: true });
// 예전 경로 ../parts/FieldLabel · ../parts/Scrollbar (게시된 코드가 가져다 쓸 수 있게 남김)
const parts = import.meta.glob<Record<string, unknown>>('../ds/parts/*.tsx', { eager: true });
/** 저장소에 있는 컴포넌트 원본 코드 (src/ds/components/<Name>.tsx) */
export const repoSources = import.meta.glob<string>('../ds/components/*.tsx', { eager: true, query: '?raw', import: 'default' });

export const pascal = (key: string) => key.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((s) => s[0].toUpperCase() + s.slice(1)).join('');
export const fileOf = (name: string) => `src/ds/components/${name}.tsx`;
export const repoComponent = (name: string) => (modules[`../ds/components/${name}.tsx`]?.[name] as ComponentType<Record<string, unknown>> & { meta?: Meta }) || null;
export const repoSource = (name: string) => repoSources[`../ds/components/${name}.tsx`] || '';

/** 변형(속성 값들)에 맞는 예시 값: '*' + 각 속성 값 이름의 예시를 합친다. 없으면 undefined */
export function sampleFor(meta: { samples?: Record<string, Record<string, unknown>> } | undefined, props: Record<string, unknown>) {
  const s = meta?.samples;
  if (!s) return undefined;
  const parts = [s['*'], ...Object.values(props).map((v) => (typeof v === 'string' ? s[v] : undefined))].filter(Boolean);
  return parts.length ? Object.assign({}, ...parts) : undefined;
}

export interface Meta {
  /** 미리보기 글 칸의 기본값 */
  texts: Record<string, string>;
  /** 변형 속성 값에 함께 넣는 예시 값 (state entered → defaultValue 'Text', selectionMode range → 기간). '*'는 모든 변형 */
  samples?: Record<string, Record<string, unknown>>;
  /** 아이콘을 받는 속성과 기본 아이콘 (미리보기에서 아이콘 목록으로 고른다) */
  icons?: Record<string, string>;
  /** 놓는 자리의 높이를 채운다 (Figma에서 높이를 고정한 패널). 미리보기 · 비교는 Figma 높이의 자리에 놓는다 */
  fill?: boolean;
  /** Figma 슬롯 안을 고르는 칸 (속성이 슬롯 하나뿐인 Breadcrumb · Steps). 조절 칸에서 슬롯 이름 아래 하위 속성으로 보인다 */
  slot?: SlotMeta;
}
/** 슬롯 안 항목(Figma 안쪽 컴포넌트)과 그 속성을 미리보기에서 고르는 칸 */
export interface SlotMeta {
  /** 슬롯 안에 넣는 Figma 컴포넌트 이름 (원본 그대로) */
  item: string;
  controls: SlotControl[];
}
export type SlotValue = string | number | boolean | string[];
export interface SlotControl {
  /** 컴포넌트 속성 이름 */
  prop: string;
  /** 조절 칸에 보일 이름 (없으면 prop) */
  name?: string;
  default: SlotValue;
  /** 고르기 선택지 (다른 칸 값에 따라 바뀌면 함수). 없으면 기본값 종류로: 참거짓 → 켜기/끄기, 글 → 입력칸, 글 목록 → 항목 수 + 항목마다 입력칸 */
  options?: (string | number)[] | ((v: Record<string, SlotValue>) => (string | number)[]);
  /** 글 목록: 고를 수 있는 항목 수 [최소, 최대] · 항목마다 붙일 이름 (i번째, 전체 n개) */
  count?: [number, number];
  itemName?: (i: number, n: number) => string;
  /** 칸 값 → 컴포넌트에 넘길 값 (없으면 그대로) */
  toProp?: (v: SlotValue) => unknown;
}
/** 슬롯 칸 값 → 컴포넌트 속성 (선택지가 바뀌어 벗어난 값은 가까운 값으로) */
export function slotProps(slot: SlotMeta | undefined, v: Record<string, SlotValue>) {
  const out: Record<string, unknown> = {};
  for (const c of slot?.controls || []) {
    const x = v[c.prop] ?? c.default;
    out[c.prop] = c.toProp ? c.toProp(x) : x;
  }
  return out;
}
/** 다른 칸에 따라 선택지가 바뀐 칸: 벗어난 값은 선택지 안 가장 가까운 값으로 (Step 수를 줄이면 지금 단계도 줄인다) */
export function fixSlot(slot: SlotMeta | undefined, v: Record<string, SlotValue>) {
  const out = { ...v };
  for (const c of slot?.controls || []) {
    if (typeof c.options !== 'function') continue;
    const opts = c.options(out);
    const x = out[c.prop] ?? c.default;
    if (opts.length && !opts.includes(x as string | number)) out[c.prop] = typeof x === 'number' && typeof opts[0] === 'number' ? Math.min(Math.max(x, opts[0] as number), opts[opts.length - 1] as number) : opts[0];
  }
  return out;
}
export const slotDefaults = (slot: SlotMeta | undefined): Record<string, SlotValue> => Object.fromEntries((slot?.controls || []).map((c) => [c.prop, c.default]));
export type LiveComponent = ComponentType<Record<string, unknown>> & { meta?: Meta };

// ---------- 컴포넌트끼리 연결 ----------
// 컴포넌트는 다른 컴포넌트를 './Button'처럼 가져다 쓴다 (Modal → Button). 포털에 게시된 코드가 있으면
// 그 컴포넌트를 쓰는 다른 컴포넌트도 게시본으로 그린다: Button을 고쳐 게시하면 Modal 안의 버튼도 바뀐다.

/** 이름(Button) → 포털에 게시된 코드 (없으면 null). 사이트가 시작할 때 store와 잇는다 */
let overrideOf: (name: string) => string | null = () => null;
export function setOverrideSource(f: (name: string) => string | null) {
  overrideOf = f;
}
/** 지금 그릴 코드: 게시본 → 저장소 */
const sourceOf = (name: string) => overrideOf(name) ?? repoSource(name);
/** 이 코드가 가져다 쓰는 컴포넌트 이름 */
export const depsOf = (source: string) => [...new Set([...source.matchAll(/from\s+['"]\.\/([A-Za-z0-9]+)['"]/g)].map((m) => m[1]))];
/** 이 컴포넌트가 직접 · 간접으로 쓰는 컴포넌트 (자기 자신 빼고) */
export function depTree(name: string, seen = new Set<string>()): string[] {
  for (const d of depsOf(sourceOf(name))) {
    if (seen.has(d) || d === name) continue;
    seen.add(d);
    depTree(d, seen);
  }
  return [...seen];
}
/** 게시본이 섞여 있으면 그 조합을 나타내는 표시 (없으면 빈 글) */
const sig = (names: string[]) => names.filter((n) => overrideOf(n) !== null).map((n) => `${n}:${overrideOf(n)!.length}:${hash(overrideOf(n)!)}`).join('|');
const hash = (t: string) => {
  let h = 0;
  for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0;
  return h.toString(36);
};
/** 쓰는 컴포넌트 중 게시본이 있는가 (있으면 저장소 모듈 대신 코드로 다시 그려야 이어진다) */
const touched = (name: string) => overrideOf(name) !== null || depTree(name).some((d) => overrideOf(d) !== null);

/** 다른 컴포넌트를 가져올 때: 게시본이 닿아 있으면 코드로 다시 만든 모듈, 아니면 저장소 모듈 */
function moduleOf(name: string): Record<string, unknown> | undefined {
  if (touched(name)) {
    const m = compileModule(name, sourceOf(name));
    if (m.exports) return m.exports;
  }
  return modules[`../ds/components/${name}.tsx`];
}

function requireFor(spec: string): unknown {
  if (spec === 'react') return React;
  if (spec === 'react/jsx-runtime') return jsxRuntime;
  if (spec === '../shared') return shared;
  if (spec === '../field') return field;
  const pm = spec.match(/^\.\.\/parts\/([A-Za-z0-9]+)$/);
  if (pm && parts[`../ds/parts/${pm[1]}.tsx`]) return parts[`../ds/parts/${pm[1]}.tsx`];
  const m = spec.match(/^\.\/([A-Za-z0-9]+)$/);
  const mod = m ? moduleOf(m[1]) : undefined;
  if (mod) return mod;
  throw new Error(`가져올 수 없는 모듈입니다: ${spec} (react · ../shared · ../field · ../parts/부품 · ./컴포넌트만 쓸 수 있습니다)`);
}

const modCache = new Map<string, { exports?: Record<string, unknown>; error?: string }>();
/** 코드 → 모듈 (export 전부). 가져다 쓰는 컴포넌트의 게시본까지 반영한다 */
function compileModule(name: string, source: string): { exports?: Record<string, unknown>; error?: string } {
  const k = `${name}\n${sig(depsOf(source).flatMap((d) => [d, ...depTree(d)]))}\n${source}`;
  const hit = modCache.get(k);
  if (hit) return hit;
  let out: { exports?: Record<string, unknown>; error?: string };
  try {
    const { code } = transform(source, { transforms: ['typescript', 'jsx', 'imports'], jsxRuntime: 'automatic', production: true });
    const exports: Record<string, unknown> = {};
    const module = { exports };
    new Function('require', 'exports', 'module', code)(requireFor, exports, module);
    out = { exports: module.exports as Record<string, unknown> };
  } catch (e) {
    out = { error: (e as Error).message };
  }
  if (modCache.size > 200) modCache.clear();
  modCache.set(k, out);
  return out;
}

/** 지금 그릴 컴포넌트: 자기 · 쓰는 컴포넌트에 게시본이 있으면 코드로 다시 만들고, 없으면 저장소 컴포넌트 */
export function liveComponent(name: string): LiveComponent | null {
  if (!touched(name)) return repoComponent(name);
  return compile(name, sourceOf(name)).Component || repoComponent(name);
}

/** 코드 → 컴포넌트. 실패하면 이유 (문법 오류 · 이름 없음 · import 불가). 가져다 쓰는 컴포넌트는 게시본까지 반영 */
export function compile(name: string, source: string): { Component?: LiveComponent; error?: string } {
  const m = compileModule(name, source);
  if (m.error) return { error: m.error };
  const C = m.exports![name] as LiveComponent | undefined;
  // 함수 컴포넌트 · forwardRef 컴포넌트(객체) 둘 다 받는다
  const ok = typeof C === 'function' || (!!C && typeof C === 'object' && '$$typeof' in C);
  return ok ? { Component: C } : { error: `export const ${name} = ds(…) 또는 export function ${name}(…)이 없습니다. 컴포넌트 이름은 그대로 두세요` };
}
