// (개발 검증용 · DS 담당자는 쓰지 않는다. 사이트 소스 변환은 Figma REST API로 읽는다)
// 변환기(v2/src/site/figma-extract.js)를 Figma 안에서 그대로 돌려 저장소 component.json과 같은지 맞춰 보는 스크립트를 만든다.
// 변환 규칙은 figma-extract.js 하나뿐이고, 여기서는 플러그인 노드를 REST 모양으로 옮기는 shim과 실행부만 덧붙인다.
//
//   node v2/scripts/figma-plugin-extract.mjs json <세트 nodeId> [<nodeId> …] [시작 변형] [끝 변형]  → component.json (변형 범위만 · 크기 제한 때문에 나눠 받기)
//     받은 것은 합친 모양이다. 저장소에 쓸 때는 scripts/lib/component-files.mjs의 writeComponent로 component.json · layers.json으로 나눠 쓴다
//   node v2/scripts/figma-plugin-extract.mjs hash <세트 nodeId> [<nodeId> …]          → 변형별 요약값 (저장소 파일과 비교: compare-extract.mjs)
//
// 출력된 코드를 Figma 플러그인 콘솔이나 use_figma에 그대로 넣는다. 결과는 JSON 문자열.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const lib = readFileSync(here + '../src/site/figma-extract.js', 'utf8').replace(/^export /gm, '') + '\n' + readFileSync(here + 'figma-plugin-shim.js', 'utf8');
const [mode = 'json', ...rest] = process.argv.slice(2);
const ids = rest.filter((x) => x.includes(':'));
const nums = rest.filter((x) => !x.includes(':')).map(Number);
const range = [nums[0] || 0, nums[1] ?? null];
if (!ids[0]) {
  console.error('세트 nodeId를 주세요 (예: 7225:918)');
  process.exit(1);
}

const runner = `
const MODE = ${JSON.stringify(mode)}, SETS = ${JSON.stringify(ids)}, RANGE = ${JSON.stringify(range)};
// 변수 표: id → { name, collection, type, value(끝까지 따라간 값), alias(별칭 이름), key }
const vinfo = new Map();
const colCache = {};
async function col(id) { return colCache[id] || (colCache[id] = await figma.variables.getVariableCollectionByIdAsync(id)); }
async function value(v) {
  let cur = v;
  for (let i = 0; cur && i < 20; i++) {
    const c = await col(cur.variableCollectionId);
    const val = cur.valuesByMode[c.defaultModeId] ?? Object.values(cur.valuesByMode)[0];
    if (val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS') { cur = await figma.variables.getVariableByIdAsync(val.id); continue; }
    if (val && typeof val === 'object' && 'r' in val) return hexColor(val, val.a);
    return typeof val === 'number' ? Math.round(val * 100) / 100 : val;
  }
  return null;
}
async function load(id) {
  if (vinfo.has(id)) return;
  const v = await figma.variables.getVariableByIdAsync(id);
  if (!v) { vinfo.set(id, null); return; }
  const c = await col(v.variableCollectionId);
  const raw = v.valuesByMode[c.defaultModeId] ?? Object.values(v.valuesByMode)[0];
  let alias;
  if (raw && typeof raw === 'object' && raw.type === 'VARIABLE_ALIAS') { const a = await figma.variables.getVariableByIdAsync(raw.id); alias = a ? a.name : undefined; }
  vinfo.set(id, { name: v.name, collection: c.name, type: v.resolvedType, value: await value(v), alias, key: v.key });
}
async function collect(n) {
  const take = async (x) => { if (Array.isArray(x)) { for (const y of x) await take(y); } else if (x && x.id && String(x.id).startsWith('VariableID')) await load(x.id); else if (x && typeof x === 'object') for (const y of Object.values(x)) await take(y); };
  if (n.boundVariables) await take(n.boundVariables);
  for (const p of [...(n.fills || []), ...(n.strokes || [])]) if (p.boundVariables) await take(p.boundVariables);
  for (const c of n.children || []) await collect(c);
}
const today = new Date().toISOString().slice(0, 10);
async function extract(id) {
  const node = await figma.getNodeByIdAsync(id);
  if (!node) throw new Error('노드 없음 ' + id);
  let page = node; while (page && page.type !== 'PAGE') page = page.parent;
  const entry = await pluginToRest(node);
  await collect(entry.document);
  return restToComponent(entry, { fileKey: figma.fileKey, nodeId: id, page: page ? { nodeId: page.id, name: page.name } : null, today, varInfo: (vid) => vinfo.get(vid) || null });
}
// 요약값: 레이어마다 정렬한 JSON의 해시 (숨긴 레이어의 자식은 빼고 비교 · 예전 추출은 그 자식을 담지 않았다)
function sortDeep(x) { if (Array.isArray(x)) return x.map(sortDeep); if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x).sort()) o[k] = sortDeep(x[k]); return o; } return x; }
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
function canon(n) { const o = {}; for (const k of Object.keys(n)) { if (k === 'children' || k === 'id') continue; if (k === 'main') { o.main = { id: n.main.id, name: n.main.name }; if (n.main.set) o.main.set = { id: n.main.set.id, name: n.main.set.name }; continue; } o[k] = n[k]; } const kids = n.visible === false ? [] : n.children || []; o.kids = n.children ? kids.map((c) => c.id) : null; return JSON.stringify(sortDeep(o)); }
function vhash(L) { let s = ''; const walk = (n) => { s += n.id + '=' + fnv(canon(n)) + ';'; if (n.visible !== false) (n.children || []).forEach(walk); }; walk(L); return fnv(s); }
const out = {};
for (const id of SETS) {
  const { component: c, unknownVariables } = await extract(id);
  if (MODE === 'hash') out[c.key] = { variants: Object.fromEntries(c.variants.map((v) => [v.nodeId, vhash(v.layer)])), props: fnv(JSON.stringify(sortDeep(c.props))), tokens: c.tokens.map((t) => t.figma + '=' + t.value + (t.alias ? '>' + t.alias : '')).join('|').length + ':' + fnv(c.tokens.map((t) => t.figma + '=' + t.value + (t.alias ? '>' + t.alias : '')).join('|')), textStyles: c.textStyles.map((s) => s.name).join(','), unknownVariables };
  else { const [a, b] = RANGE; out[c.key] = { component: { ...c, variants: c.variants.slice(a, b ?? undefined) }, total: c.variants.length, unknownVariables }; }
}
return JSON.stringify(out);
`;

process.stdout.write(lib + '\n' + runner);
