// 토큰 추적: 토큰마다 바로 쓰는 컴포넌트 · 가리키는 토큰을 찾는다.
// 자료는 코드에서 모은 catalog/token-usage.json(v2/scripts/build_token_usage.mjs)과 인터랙션 토큰 원본(tokens/interaction). 화면에서 손으로 적지 않는다.
import usageJson from '../../catalog/token-usage.json';
import motionJson from '../../tokens/interaction/interaction.tokens.json';
import { flatten } from './interaction-core.js';
import * as P from './portal/store';
import { joinNodes } from './ui';

const U = usageJson as { components: Record<string, string[]>; blocks: string[]; parts: Record<string, string[]> };

/** 인터랙션 토큰 (포털이 관리하는 제안값) */
export const MOTION = flatten(motionJson);
export const MOTION_INFO = (motionJson as { $extensions: { 'com.bss': { version: string; figma: string } } }).$extensions['com.bss'];
/** 추적한 컴포넌트 (React 이름) */
export const TRACKED = Object.keys(U.components);

const byToken = new Map<string, string[]>();
for (const [comp, L] of Object.entries(U.components)) for (const n of L) byToken.set(`--${n}`, [...(byToken.get(`--${n}`) || []), comp]);
const inBlocks = new Set(U.blocks.map((n) => `--${n}`));

/** 이 토큰을 코드에서 바로 쓰는 컴포넌트 (React 이름) */
export const usersOf = (name: string): string[] => byToken.get(name) || [];

/** direct 컴포넌트가 바로 씀 · via 다른 토큰을 거쳐 씀 · block 블록 미리보기에서만 씀 · none 쓰는 곳 없음 */
export type Use = 'direct' | 'via' | 'block' | 'none';
export interface Tracked {
  use: Use;
  /** 바로 쓰는 컴포넌트 */
  users: string[];
  /** 이 토큰을 가리키는 토큰을 거쳐 쓰는 컴포넌트 (바로 쓰는 것은 뺌) */
  via: string[];
  /** 이 토큰을 바로 가리키는 토큰 */
  refs: string[];
}

/** 토큰 목록(게시된 수정까지 합친 것)으로 모든 토큰의 쓰임을 한 번에 계산한다 */
export function track(list: { name: string; ref?: string | null }[]): Map<string, Tracked> {
  const refs = new Map<string, string[]>();
  for (const t of list) for (const r of t.ref ? [t.ref] : (U.parts[t.name.slice(2)] || []).map((n) => `--${n}`)) refs.set(r, [...(refs.get(r) || []), t.name]);
  /** 자기와, 자기를 가리키는 모든 토큰을 쓰는 컴포넌트. 토큰마다 따로 거슬러 올라간다 (게시된 수정으로 참조가 돌아도 빠지지 않게) */
  const reach = (name: string) => {
    const seen = new Set([name]);
    for (const n of seen) for (const r of refs.get(n) || []) seen.add(r);
    return { all: new Set([...seen].flatMap(usersOf)), block: [...seen].some((n) => inBlocks.has(n)) };
  };
  return new Map(
    list.map((t) => {
      const users = usersOf(t.name);
      const { all, block } = reach(t.name);
      const via = [...all].filter((c) => !users.includes(c)).sort();
      return [t.name, { use: users.length ? 'direct' : via.length ? 'via' : block ? 'block' : 'none', users, via, refs: refs.get(t.name) || [] } as Tracked];
    }),
  );
}

/** 컴포넌트 키 → 문서 코드. P.items()는 부를 때마다 카탈로그를 통째로 복제하므로, 게시본이 바뀔 때만 다시 만든다 */
let codes = { rev: -1, by: new Map<string, string>() };
function codeOf(name: string) {
  if (codes.rev !== P.revision()) {
    codes = { rev: P.revision(), by: new Map() };
    for (const i of P.items()) if (i.key && !codes.by.has(i.key)) codes.by.set(i.key, i.code);
  }
  return codes.by.get(name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase());
}
/** 컴포넌트 이름 → 그 문서 링크 (문서가 없는 것은 글자만: DateField) */
export function CompLink({ name }: { name: string }) {
  const code = codeOf(name);
  return code ? <a href={`#${code}`}>{name}</a> : <>{name}</>;
}
export const CompLinks = ({ names }: { names: string[] }) => <>{joinNodes(names.map((n) => <CompLink key={n} name={n} />), ' · ')}</>;
