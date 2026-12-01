// Figma REST API로 컴포넌트 세트를 읽어 v2/components/<key>/component.json에 쓴다 (포털 소스 변환과 같은 변환기 · 같은 API).
//   FIGMA_TOKEN=<개인 토큰> node v2/scripts/figma-rest-extract.mjs <세트 nodeId>[@<페이지 nodeId>] …
// 토큰에는 File content · Variables(file_variables:read) 읽기 권한이 있어야 한다.
// 페이지 정보는 노드 응답에 없어 @<페이지 nodeId>로 받는다 (없으면 예전 파일 값을 둔다).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { restToComponent, hexColor } from '../src/site/figma-extract.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const FILE = process.env.FIGMA_FILE || 'WcoI745J38TaON7iCKcutW';
const token = process.env.FIGMA_TOKEN;
const args = process.argv.slice(2).map((x) => x.replace(/-/g, ':').split('@'));
const ids = args.map((a) => a[0]);
const pageIdOf = Object.fromEntries(args.map((a) => [a[0], a[1]]));
if (!token || !ids.length) {
  console.error('사용: FIGMA_TOKEN=<토큰> node v2/scripts/figma-rest-extract.mjs <세트 nodeId> …');
  process.exit(1);
}
async function get(path) {
  const r = await fetch(`https://api.figma.com/v1/${path}`, { headers: { 'X-Figma-Token': token } });
  if (!r.ok) throw new Error(`Figma API ${r.status} ${path}`);
  return r.json();
}

const [{ meta }, nodes, file] = await Promise.all([
  get(`files/${FILE}/variables/local`),
  get(`files/${FILE}/nodes?ids=${encodeURIComponent(ids.join(','))}`),
  get(`files/${FILE}?depth=1`),
]);
const variables = meta.variables || {};
const collections = meta.variableCollections || {};
const resolve = (v) => {
  let cur = v;
  for (let i = 0; cur && i < 20; i++) {
    const col = collections[cur.variableCollectionId];
    const val = cur.valuesByMode[col?.defaultModeId] ?? Object.values(cur.valuesByMode)[0];
    if (val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS') { cur = variables[val.id]; continue; }
    if (val && typeof val === 'object' && 'r' in val) return hexColor(val, val.a);
    return typeof val === 'number' ? Math.round(val * 100) / 100 : val;
  }
  return null;
};
const varInfo = (id) => {
  const v = variables[id];
  if (!v) return null;
  const col = collections[v.variableCollectionId];
  const raw = v.valuesByMode[col?.defaultModeId];
  const alias = raw && typeof raw === 'object' && raw.type === 'VARIABLE_ALIAS' ? variables[raw.id]?.name : undefined;
  return { name: v.name, collection: col?.name, type: v.resolvedType, value: resolve(v), alias, key: v.key };
};

const pages = file.document.children.map((p) => ({ nodeId: p.id, name: p.name }));

for (const id of ids) {
  const entry = nodes.nodes[id];
  if (!entry?.document) { console.error(`노드 없음 ${id}`); process.exitCode = 1; continue; }
  const { component: c, unknownVariables } = restToComponent(entry, { fileKey: FILE, nodeId: id, page: null, varInfo });
  const out = `${root}components/${c.key}/component.json`;
  const prev = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : null;
  c.figma.page = pages.find((p) => p.nodeId === pageIdOf[id]) || prev?.figma?.page || null;
  mkdirSync(`${root}components/${c.key}`, { recursive: true });
  writeFileSync(out, JSON.stringify(c, null, 2) + '\n');
  console.log(`${prev ? '갱신' : '새로'} ${c.key}: 변형 ${c.variants.length} · 속성 ${c.props.length} · 토큰 ${c.tokens.length}${unknownVariables.length ? ` · 모르는 변수 ${unknownVariables.length}` : ''}`);
}
