// SB 블록이 쓰는 DS 컴포넌트의 Figma 키 → v2/catalog/sb-keys.json (만든 파일 · 손으로 고치지 않음)
// 실행: v2 폴더에서 node scripts/build_sb_keys.mjs   ·   검사(sbcheck)가 지금 원문으로 다시 만들어 같은지 본다.
// 원문: 블록 스펙 '사용되는 UI Component' 절(속성 조합) · 블록 components · Figma 마스터 uses → DS components/<폴더>/component.json
//   figma.componentKey(컴포넌트 세트 키) · variants[].key(변형 키). 스펙의 속성 조합이 DS 변형과 맞지 않으면 key null + miss(맞지 않는 값).
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const V2 = join(dirname(fileURLToPath(import.meta.url)), '..') + '/';
const J = (p) => JSON.parse(readFileSync(V2 + p, 'utf8'));
export const OUT = 'catalog/sb-keys.json';

/** 스펙 이름(textField · GridCell …) → DS 컴포넌트 폴더 (sb-ds-map componentAlias 먼저) */
function folderOf(name, alias) {
  if (name in alias) return alias[name] ? alias[name].replace(/^c-/, '') : null;
  const k = name.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  return existsSync(`${V2}components/${k}/component.json`) ? k : null;
}

/** "a:b, c:d (메모) / e:f" → [{ spec, pairs }] (괄호 메모는 뺀다) */
function combos(line) {
  return line
    .replace(/\([^()]*\)/g, '')
    .split(' / ')
    .map((s) => s.trim().replace(/,\s*$/, ''))
    .filter(Boolean)
    .map((spec) => ({ spec, pairs: spec.split(/,\s*/).map((x) => x.split(':').map((y) => y.trim())).filter((x) => x.length === 2 && x[0] && x[1]) }));
}

/** 속성 조합 → DS 변형 (지정 안 한 변형 속성은 기본값) */
function matchVariant(comp, pairs) {
  const vprops = comp.props.filter((p) => p.type === 'variant');
  const want = {};
  const miss = [];
  for (const p of vprops) {
    const got = pairs.find(([k]) => k === p.name);
    if (got) {
      // 값 뒤에 붙은 설명 문장은 뗀다. 'large 또는 medium' · 'a | b' 처럼 고르게 둔 값은 변형 하나로 정할 수 없다
      const v = got[1].split(/\.\s/)[0].trim();
      want[p.name] = v;
      if (/\s/.test(v)) miss.push(`${p.name}: 여러 값 중 선택`);
      else if (p.options && !p.options.includes(v)) miss.push(`${p.name}:${v}`);
    } else want[p.name] = p.default;
  }
  const hit = miss.length ? null : comp.variants.find((v) => vprops.every((p) => String(v.props[p.name]) === String(want[p.name])));
  return hit ? { props: want, key: hit.key, nodeId: hit.nodeId } : { props: want, key: null, miss: miss.length ? miss : ['이 조합의 변형 없음'] };
}

export function buildSbKeys() {
  const alias = J('catalog/sb-ds-map.json').componentAlias;
  const full = J('catalog/sb-patterns-full.json').patterns;
  const figma = J('catalog/sb-blocks-figma.json').patterns;
  const idx = J('catalog/sb-patterns.json').patterns;
  const cfg = J('catalog/sb-masters.config.json').masters;
  const comp = {};
  const load = (f) => (comp[f] ??= J(`components/${f}/component.json`));
  const ids = [...new Set([...idx.map((p) => p.id), ...figma.map((p) => p.id)])];
  const secsOf = (id) => [...(full.find((p) => p.id === id)?.sections || []), ...(full.find((p) => p.id === id) ? [] : figma.find((p) => p.id === id)?.sections || [])];
  const namesOf = (id) => [...(idx.find((p) => p.id === id)?.components || []), ...(figma.find((p) => p.id === id)?.components || [])];
  let fileKey = null;
  const blocks = {};
  for (const id of ids) {
    const order = [];
    const byName = new Map();
    // from: 이 컴포넌트가 나온 원문 — spec(스펙 '사용되는 UI Component') · block(블록 목록 components) · master(Figma 마스터 uses)
    const add = (name, from) => {
      const f = folderOf(name, alias);
      const k = f || `?${name}`;
      if (!byName.has(k)) {
        byName.set(k, { name, folder: f, specs: [], from: [] });
        order.push(k);
      }
      const e = byName.get(k);
      if (!e.from.includes(from)) e.from.push(from);
      return e;
    };
    const sec = secsOf(id).find((s) => /사용되는 UI Component/.test(s.title || ''));
    for (const ln of (sec?.text || '').split('\n')) {
      const m = ln.match(/^\s*-\s*([A-Za-z][A-Za-z0-9]*)\s*:\s*(.+)$/);
      if (m) add(m[1], 'spec').specs.push(...combos(m[2]));
    }
    namesOf(id).forEach((n) => add(n, 'block'));
    for (const [mk, m] of Object.entries(cfg)) {
      if (!m.on.includes(id) || !existsSync(`${V2}catalog/sb-masters/${mk}.json`)) continue;
      for (const u of J(`catalog/sb-masters/${mk}.json`).uses || []) if (folderOf(u, alias)) add(u, 'master');
    }
    blocks[id] = order.map((k) => {
      const e = byName.get(k);
      if (!e.folder) return { name: e.name, ds: null, componentKey: null, from: e.from };
      const c = load(e.folder);
      fileKey ??= c.figma.fileKey;
      const seen = new Set();
      const variants = e.specs
        .filter((s) => !seen.has(s.spec) && seen.add(s.spec))
        .map((s) => ({ spec: s.spec, ...matchVariant(c, s.pairs) }));
      return { name: e.name, ds: `c-${e.folder}`, title: c.name, componentKey: c.figma.componentKey, nodeId: c.figma.nodeId, from: e.from, ...(variants.length ? { variants } : {}) };
    });
  }
  return {
    $description:
      'SB 블록이 쓰는 DS 컴포넌트의 Figma 키 (scripts/build_sb_keys.mjs가 만든 파일, 손으로 고치지 않음). componentKey = 컴포넌트 세트 키, from = 나온 원문(spec 스펙 사용되는 UI Component · block 블록 목록 · master Figma 마스터), variants = 블록 스펙의 속성 조합과 맞는 변형 키(맞지 않으면 key null · miss). 원문이 바뀌면 다시 만든다(검사 sbcheck).',
    fileKey,
    blocks,
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const d = buildSbKeys();
  writeFileSync(V2 + OUT, JSON.stringify(d, null, 1) + '\n');
  const all = Object.values(d.blocks).flat();
  const vs = all.flatMap((c) => c.variants || []);
  console.log(`${OUT}: 블록 ${Object.keys(d.blocks).length} · 컴포넌트 ${all.length}(DS에 없음 ${all.filter((c) => !c.ds).length}) · 속성 조합 ${vs.length}(변형 키 찾음 ${vs.filter((v) => v.key).length})`);
}
