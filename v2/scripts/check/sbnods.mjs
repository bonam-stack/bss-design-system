// DS에 없어 직접 그린 것 점검 (v2/catalog/sb-ds-missing.json)
// 없는 블록 · 디스크립션에 없는 번호 · 없는 DS 컴포넌트(near) · 빠진 칸을 잡는다.
// SB 스펙이 쓰는 컴포넌트가 DS에 없다고 적힌 블록(sb-ds-map.json componentAlias가 null)은 목록에 있어야 한다.
import { existsSync, readdirSync } from 'node:fs';
import { V2, readJson, report } from './lib.mjs';

export default function sbnods() {
  const r = report('SB 블록 · DS에 없어 직접 그린 것 (번호 · 컴포넌트)');
  const { blocks } = readJson(V2 + 'catalog/sb-ds-missing.json');
  const dir = V2 + 'catalog/sb-descriptions/';
  const desc = Object.assign({}, ...readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => readJson(dir + f)));
  const same = {};
  for (const [id, list] of Object.entries(blocks)) {
    if (!desc[id]) {
      r.fail(`${id}: 디스크립션이 없는 블록`);
      continue;
    }
    const nums = new Set(desc[id].rows.map((x) => x.num));
    for (const x of list) {
      const at = `${id} · ${x.name}`;
      const why = `${x.level} ${x.near || ''}`;
      if ((same[x.name] ??= why) !== why) r.fail(`${at}: 같은 이름인데 level · near가 다름 (매핑표에서 두 줄로 갈림)`);
      if (!x.name || !x.note || !['none', 'shape', 'swap'].includes(x.level) || !Array.isArray(x.nums)) r.fail(`${at}: name · level · nums · note를 모두 적는다`);
      for (const n of x.nums || []) if (!nums.has(n)) r.fail(`${at}: 디스크립션에 없는 번호 ${n}`);
      if ((x.level === 'shape') !== !!x.near) r.fail(`${at}: near는 level이 shape일 때만, 꼭 적는다`);
      if (x.near && !existsSync(V2 + `components/${x.near.slice(2)}/component.json`)) r.fail(`${at}: DS에 없는 컴포넌트 ${x.near}`);
    }
  }
  const alias = readJson(V2 + 'catalog/sb-ds-map.json').componentAlias;
  for (const p of [...readJson(V2 + 'catalog/sb-patterns.json').patterns, ...readJson(V2 + 'catalog/sb-blocks-figma.json').patterns])
    for (const c of p.components) if (c in alias && !alias[c] && !blocks[p.id]) r.fail(`${p.id}: ${c}가 DS에 없는데 목록에 없음`);
  return r.done();
}
