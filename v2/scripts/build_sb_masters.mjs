// Figma BSS Block List의 블록 → v2/catalog/sb-masters/<이름>.json (마스터 컴포넌트의 속성 · 변형 · 레이어 값)
//   FIGMA_TOKEN=<토큰> node v2/scripts/build_sb_masters.mjs [이름 …]
// 미리보기는 이 값을 포털이 코드로 그린다(src/ds/figma/FigmaView). 그림 파일은 쓰지 않는다.
// 무엇을 어느 SB 블록에 넣을지는 v2/catalog/sb-masters.config.json에 적는다.
//   nodes: 마스터(세트) 노드 id · 마스터가 없으면 frames: [보기 이름, 견본 프레임 id]
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hexColor, restToComponent } from '../src/site/figma-extract.js';

const V2 = fileURLToPath(new URL('../', import.meta.url));
const OUT = `${V2}catalog/sb-masters/`;
const cfg = JSON.parse(readFileSync(`${V2}catalog/sb-masters.config.json`, 'utf8'));
const FILE = cfg.source.fileKey;
const only = process.argv.slice(2);
const CACHE = process.env.SB_CACHE; // 받은 응답을 두고 다시 쓰는 폴더 (개발용)
const headers = process.env.FIGMA_TOKEN ? { 'X-Figma-Token': process.env.FIGMA_TOKEN } : {};

async function cached(name, load) {
  const f = CACHE && `${CACHE}/${name}`;
  if (f && existsSync(f)) return readFileSync(f, 'utf8');
  const t = await load();
  if (f) writeFileSync(f, t);
  return t;
}
async function get(path, n = 3) {
  try {
    const r = await fetch(`https://api.figma.com/v1/${path}`, { headers, signal: AbortSignal.timeout(90000) });
    if (!r.ok) throw new Error(`Figma API ${r.status} ${path.slice(0, 80)}`);
    return await r.text();
  } catch (e) {
    if (n <= 1) throw e;
    return get(path, n - 1);
  }
}
async function pool(list, size, fn) {
  const it = list.values();
  await Promise.all(Array.from({ length: size }, async () => { for (const x of it) await fn(x); }));
}

const { meta } = JSON.parse(await cached('vars.json', () => get(`files/${FILE}/variables/local`)));
const resolve = (v) => {
  let cur = v;
  for (let i = 0; cur && i < 20; i++) {
    const col = meta.variableCollections[cur.variableCollectionId];
    const val = cur.valuesByMode[col?.defaultModeId] ?? Object.values(cur.valuesByMode)[0];
    if (val && typeof val === 'object' && val.type === 'VARIABLE_ALIAS') { cur = meta.variables[val.id]; continue; }
    if (val && typeof val === 'object' && 'r' in val) return hexColor(val, val.a);
    return typeof val === 'number' ? Math.round(val * 100) / 100 : val;
  }
  return null;
};
const varInfo = (id) => {
  const v = meta.variables[id];
  return v ? { name: v.name, collection: meta.variableCollections[v.variableCollectionId]?.name, type: v.resolvedType, value: resolve(v) } : null;
};

// 포털 아이콘: Icon/Line/ChevronDown → line/chevron-down
const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const icons = new Map(JSON.parse(readFileSync(`${V2}icons/icons.json`, 'utf8')).icons.map((i) => [`${i.style}/${flat(i.name)}`, i.key]));
const iconKey = (name) => {
  const m = /Icon\/(Line|Filled|Colored)\/(\w+)$/.exec(name || '');
  return m ? icons.get(`${m[1].toLowerCase()}/${flat(m[2])}`) || null : null;
};
const SHAPE = new Set(['VECTOR', 'ELLIPSE', 'BOOLEAN_OPERATION', 'STAR', 'REGULAR_POLYGON', 'LINE']);

const jobs = Object.entries(cfg.masters).filter(([id]) => !only.length || only.includes(id));
const entries = new Map();
const ids = [...new Set(jobs.flatMap(([, m]) => (m.node ? [m.node] : m.frames.map((f) => f[1]))))];
await pool(ids, 4, async (id) => {
  const e = JSON.parse(await cached(`n-${id.replace(/\W/g, '-')}.json`, () => get(`files/${FILE}/nodes?ids=${id}`))).nodes[id];
  if (!e) throw new Error(`Figma에 노드가 없음: ${id}`);
  entries.set(id, e);
});

// 회전 · 부분 원은 그려진 자리로 맞춘다 (REST의 상자는 원 전체 · SVG는 그려진 만큼만 온다)
const raw = new Map(); // 노드 id → REST 노드
function prepare(n, turn = 0) {
  const angle = turn + (n.rotation || 0);
  raw.set(n.id, n);
  const quarter = Math.abs(Math.cos(angle)) < 0.01;
  if (SHAPE.has(n.type) && n.type !== 'LINE' && n.absoluteRenderBounds && ((n.arcData && Math.abs(n.arcData.endingAngle - n.arcData.startingAngle) < 6.28) || Math.abs(n.rotation || 0) > 0.01)) n.absoluteBoundingBox = n.absoluteRenderBounds;
  // 90° 돌린 오토 레이아웃은 화면에서 방향이 바뀌므로 자식을 보이는 자리(x · y)에 둔다
  if (n.layoutMode && quarter) { delete n.layoutMode; (n.children || []).forEach((c) => { c.layoutSizingHorizontal = c.layoutSizingVertical = c.type === 'TEXT' ? 'HUG' : 'FIXED'; }); }
  (n.children || []).forEach((c) => prepare(c, angle));
}
for (const e of entries.values()) prepare(e.document);
const css = (c, o = 1) => hexColor(c, (c.a ?? 1) * o);
/** 단색이 아닌 채움: 선형 그라데이션은 CSS로, 사진은 회색 자리표시로 */
const otherFill = (id) => {
  const f = (raw.get(id)?.fills || []).filter((x) => x.visible !== false);
  if (!f.length || f.some((x) => x.type === 'SOLID')) return null;
  const g = f.find((x) => x.type === 'GRADIENT_LINEAR');
  if (g) {
    const [a, b] = g.gradientHandlePositions, bb = raw.get(id).absoluteBoundingBox;
    const deg = Math.round((Math.atan2((b.x - a.x) * bb.width, -(b.y - a.y) * bb.height) * 180) / Math.PI);
    return [{ type: g.type, color: `linear-gradient(${deg}deg, ${g.gradientStops.map((x) => `${css(x.color, g.opacity)} ${r1(x.position * 100)}%`).join(', ')})` }];
  }
  return f.some((x) => x.type === 'IMAGE') ? [{ type: 'IMAGE', color: '#E8EBEE' }] : null;
};
const r1 = (x) => Math.round(x * 10) / 10;

const need = new Map(); // SVG로 받을 도형 노드 id → 쓸 레이어들
const built = [];
for (const [id, m] of jobs) {
  let entry;
  if (m.node) {
    entry = entries.get(m.node);
    if (m.variants && entry.document.type === 'COMPONENT_SET') entry = { ...entry, document: { ...entry.document, children: m.variants.map((v) => entry.document.children.find((c) => c.name === v) || (() => { throw new Error(`${id}: 변형 없음 ${v}`); })()) } };
  } else {
    const L = m.frames.map(([name, nid]) => [name, entries.get(nid)]);
    entry = {
      components: Object.assign({}, ...L.map(([, e]) => e.components)), componentSets: Object.assign({}, ...L.map(([, e]) => e.componentSets)), styles: Object.assign({}, ...L.map(([, e]) => e.styles)),
      document: { id: m.frames[0][1], name: m.layer || id, type: 'COMPONENT_SET', children: L.map(([name, e]) => ({ ...e.document, type: 'COMPONENT', name: `보기=${name}` })) },
    };
  }
  const { component: c, unknownVariables } = restToComponent(entry, { fileKey: FILE, nodeId: m.node || m.frames[0][1], page: null, varInfo });
  if (unknownVariables.length) console.log(`주의 ${id}: 모르는 변수 ${unknownVariables.length}개 (값은 그대로 씀)`);
  const refs = new Set(c.props.map((p) => p.figmaName));
  // 끌 수 없는 숨은 레이어는 뺀다 · 아이콘은 포털 아이콘으로 · 도형은 SVG로
  const slim = (n) => {
    const ref = n.propRefs?.visible;
    if (n.visible === false && !(ref && refs.has(ref))) return null;
    const key = n.type === 'INSTANCE' && n.main ? iconKey(n.main.name) || iconKey(n.main.set?.name) : null;
    if (key) return { ...n, main: { key, name: n.main.name } };
    if (n.type === 'INSTANCE' && /(^|\/)Icon\//.test(n.main?.name || '') || (SHAPE.has(n.type) && n.size[0] > 0 && n.size[1] > 0 && n.size.some((x) => x > 1))) {
      const { children, fills, strokes, effects, strokeWeight, radius, layout, ...rest } = n;
      const o = { ...rest, type: 'INSTANCE', main: { key: `svg:${n.id}`, name: n.name } };
      need.set(n.id, [...(need.get(n.id) || []), id]);
      return o;
    }
    const o = { ...n };
    if (n.type !== 'TEXT') { const f = otherFill(n.id); if (f) o.fills = f; }
    // Figma에서 한 줄인 글자는 브라우저 글자 폭이 조금 넓어도 두 줄로 꺾이지 않게
    const lh = raw.get(n.id)?.style?.lineHeightPx;
    if (n.type === 'TEXT' && lh && n.size[1] < lh * 1.5) o.oneLine = true;
    if (o.propRefs) {
      o.propRefs = Object.fromEntries(Object.entries(o.propRefs).filter(([, v]) => refs.has(v)));
      if (!Object.keys(o.propRefs).length) delete o.propRefs;
    }
    if (o.main) o.main = { key: o.main.key, name: o.main.set?.name || o.main.name };
    if (n.children) o.children = n.children.map(slim).filter(Boolean);
    return o;
  };
  for (const v of c.variants) {
    v.layer = slim(v.layer);
    // 맨 위 레이어는 부모가 없으니 '채우기' 너비를 Figma 너비로
    v.layer.sizing = (v.layer.sizing || ['FIXED', 'FIXED']).map((x) => (x === 'FILL' ? 'FIXED' : x));
  }
  built.push([id, m, c]);
}

// 도형 SVG: 인스턴스 안 노드(I…;…)도 그대로 받는다
const svgs = {};
const ask = [...need.keys()];
const lots = Array.from({ length: Math.ceil(ask.length / 40) }, (_, i) => ask.slice(i * 40, i * 40 + 40));
await pool(lots, 3, async (b) => {
  const name = `s-${b[0].replace(/\W/g, '-').slice(0, 80)}-${b.length}.json`;
  const got = JSON.parse(await cached(name, async () => {
    const { images } = JSON.parse(await get(`images/${FILE}?format=svg&ids=${encodeURIComponent(b.join(','))}`));
    const o = {};
    await pool(Object.entries(images), 8, async ([k, u]) => { if (u) o[k] = await (await fetch(u, { signal: AbortSignal.timeout(60000) })).text(); });
    return JSON.stringify(o);
  }));
  Object.assign(svgs, got);
});

mkdirSync(OUT, { recursive: true });
for (const [id, m, c] of built) {
  const mine = {};
  const names = new Set();
  const walk = (n, f) => { f(n); (n.children || []).forEach((x) => walk(x, f)); };
  for (const v of c.variants) walk(v.layer, (n) => {
    if (n.main?.key.startsWith('svg:')) {
      const s = svgs[n.id];
      if (!s) { console.log(`주의 ${id}: SVG를 못 받음 ${n.name} ${n.id}`); return; }
      // 같은 그림은 한 번만. 색 이름(id)은 다른 그림과 겹치지 않게
      const same = Object.keys(mine).find((k) => mine[k] === s);
      if (same) n.main.key = same; else mine[n.main.key] = s;
    } else if (n.type === 'INSTANCE' && n.main) names.add(n.main.name);
  });
  // 점 무늬 바탕(노드 캔버스)은 점 만 개 대신 무늬 하나로
  for (const [k, s] of Object.entries(mine)) if (s.length > 500000) {
    const dots = [...s.matchAll(/d="M([\d.]+) ([\d.]+)/g)], xs = [...new Set(dots.map((a) => Math.round(Number(a[1]))))].sort((a, b) => a - b);
    const [, size] = /viewBox="0 0 ([\d.]+)/.exec(s), fill = /fill="(#\w+)" fill-opacity="([\d.]+)"/.exec(s);
    if (dots.length < 1000 || !fill) throw new Error(`${id}: 큰 그림을 무늬로 바꿀 수 없음`);
    const step = (xs.at(-1) - xs[0]) / (Math.round(Math.sqrt(dots.length)) - 1);
    mine[k] = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="dot" width="${r1(step)}" height="${r1(step)}" patternUnits="userSpaceOnUse"><circle cx="1.48" cy="1.48" r="1.48" fill="${fill[1]}" fill-opacity="${fill[2]}"/></pattern></defs><rect width="${size}" height="${size}" fill="url(#dot)"/></svg>`;
  }
  const svg = Object.fromEntries(Object.entries(mine).map(([k, s], i) => {
    const p = `${id}-${i}-`;
    return [k, s.trim().replace(/\bid="([^"]+)"/g, `id="${p}$1"`).replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`)];
  }));
  // 번호: 디스크립션 번호 → 레이어 이름(여럿이면 앞의 것). '이름@2'는 두 번째 것
  const missing = [];
  for (const v of c.variants) {
    v.marks = {};
    for (const [n, where] of Object.entries(m.marks || {})) {
      const [name, nth] = where.split('@');
      const hit = [];
      walk(v.layer, (x) => (x.name.trim() === name || x.text?.characters === name) && x.visible !== false && hit.push(x.id));
      const h = hit[(Number(nth) || 1) - 1];
      if (h) v.marks[h] = n;
    }
  }
  for (const n of Object.keys(m.marks || {})) if (!c.variants.some((v) => Object.values(v.marks).includes(n))) missing.push(`${n} ${m.marks[n]}`);
  if (missing.length) console.log(`주의 ${id}: 번호를 붙일 레이어가 없음 — ${missing.join(' · ')}`);
  delete c.otherStyles;
  const out = { ...c, key: id, layerId: m.layer || null, isMaster: !!m.node, uses: [...names].sort(), svg };
  writeFileSync(`${OUT}${id}.json`, JSON.stringify(out) + '\n');
}
if (!only.length) for (const f of readdirSync(OUT)) if (!cfg.masters[f.replace(/\.json$/, '')]) unlinkSync(OUT + f);
console.log(`${built.length}개 · SVG ${Object.keys(svgs).length}개`);
