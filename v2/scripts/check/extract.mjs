// 추출 변환기 검사: 저장소 component.json을 Figma REST 응답 모양으로 되돌려 figma-extract.js에 넣으면 원래와 같은지.
// 포털 소스 변환(REST)이 저장소 형식을 그대로 다시 만드는지 지킨다. 노드 응답 흉내(restOf)는 e2e 검사도 쓴다.
import { restToComponent } from '../../src/site/figma-extract.js';
import { component, layeredKeys, report } from './lib.mjs';

const H = { MIN: 'LEFT', MAX: 'RIGHT', STRETCH: 'LEFT_RIGHT', CENTER: 'CENTER', SCALE: 'SCALE' };
const V = { MIN: 'TOP', MAX: 'BOTTOM', STRETCH: 'TOP_BOTTOM', CENTER: 'CENTER', SCALE: 'SCALE' };
const TYPE = { boolean: 'BOOLEAN', text: 'TEXT', variant: 'VARIANT', instance: 'INSTANCE_SWAP' };
const rgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255, a: 1 });

/** component.json → REST GET /v1/files/:key/nodes 응답의 nodes[id] 모양 + 변수 이름 표 */
export function restOf(c) {
  const vid = new Map();
  const id = (name) => { if (!vid.has(name)) vid.set(name, `VariableID:9:${vid.size + 1}`); return { type: 'VARIABLE_ALIAS', id: vid.get(name) }; };
  const comps = {}, sets = {}, styles = {};
  const paint = (p) => { const o = { type: p.type }; if (p.visible === false) o.visible = false; if (p.color) { o.color = rgb(p.color); if (p.color.length > 7) o.opacity = parseInt(p.color.slice(7, 9), 16) / 255; } if (p.variable) o.boundVariables = { color: id(p.variable) }; return o; };
  const rest = (n, px, py, parent) => {
    const [x, y] = n.position ? [px + n.position[0], py + n.position[1]] : [px, py];
    const o = { id: n.id, name: n.name, type: n.type, absoluteBoundingBox: { x, y, width: n.size[0], height: n.size[1] } };
    if (n.visible === false) o.visible = false;
    if (n.position && parent && parent.layout) o.layoutPositioning = 'ABSOLUTE';
    if (n.constraints) o.constraints = { horizontal: H[n.constraints[0]], vertical: V[n.constraints[1]] };
    if (n.layout) Object.assign(o, { layoutMode: n.layout.mode, itemSpacing: n.layout.gap, paddingTop: n.layout.padding[0], paddingRight: n.layout.padding[1], paddingBottom: n.layout.padding[2], paddingLeft: n.layout.padding[3], primaryAxisAlignItems: n.layout.align[0], counterAxisAlignItems: n.layout.align[1] }, n.layout.wrap ? { layoutWrap: 'WRAP' } : {});
    if (n.sizing) { o.layoutSizingHorizontal = n.sizing[0]; o.layoutSizingVertical = n.sizing[1]; }
    if (n.minMaxWidth) { o.minWidth = n.minMaxWidth[0]; o.maxWidth = n.minMaxWidth[1]; }
    if (n.minMaxHeight) { o.minHeight = n.minMaxHeight[0]; o.maxHeight = n.minMaxHeight[1]; }
    if (Array.isArray(n.radius)) o.rectangleCornerRadii = n.radius; else if (n.radius) o.cornerRadius = n.radius;
    if (n.fills) o.fills = n.fills.map(paint);
    if (n.strokes) { o.strokes = n.strokes.map(paint); if (Array.isArray(n.strokeWeight)) o.individualStrokeWeights = { top: n.strokeWeight[0], right: n.strokeWeight[1], bottom: n.strokeWeight[2], left: n.strokeWeight[3] }; else o.strokeWeight = n.strokeWeight; o.strokeAlign = n.strokeAlign; if (n.dash) o.strokeDashes = n.dash; }
    if (n.effects) o.effects = n.effects.map((e) => ({ type: e.type, visible: e.visible, offset: { x: e.offset[0], y: e.offset[1] }, radius: e.radius, spread: e.spread, color: { ...rgb(e.color), a: e.color.length > 7 ? parseInt(e.color.slice(7, 9), 16) / 255 : 1 } }));
    if (n.opacity !== undefined) o.opacity = n.opacity;
    if (n.clips) o.clipsContent = true;
    if (n.text) {
      const t = n.text;
      o.characters = t.characters;
      o.style = { fontFamily: t.fontFamily, fontStyle: t.fontStyle, fontWeight: t.fontWeight, fontSize: t.fontSize, letterSpacing: t.letterSpacing?.value, textAlignHorizontal: t.align[0], textAlignVertical: t.align[1], textAutoResize: t.autoResize, textCase: t.case, textDecoration: t.decoration };
      if (t.lineHeight === 'AUTO') o.style.lineHeightUnit = 'INTRINSIC_%';
      else if (t.lineHeight?.unit === 'PERCENT') Object.assign(o.style, { lineHeightUnit: 'FONT_SIZE_%', lineHeightPercentFontSize: t.lineHeight.value });
      else if (t.lineHeight) Object.assign(o.style, { lineHeightUnit: 'PIXELS', lineHeightPx: t.lineHeight.value });
      if (t.truncate) { o.style.textTruncation = 'ENDING'; if (t.truncate !== true) o.style.maxLines = t.truncate; }
      if (n.styles?.text) { const s = c.textStyles.find((x) => x.name === n.styles.text); const sid = 'S:' + (s?.key || n.styles.text); styles[sid] = { key: s?.key, name: n.styles.text, styleType: 'TEXT', remote: s?.remote }; o.styles = { text: sid }; }
    }
    if (n.main) { o.componentId = n.main.id; comps[n.main.id] = { key: n.main.key, name: n.main.name, componentSetId: n.main.set?.id }; if (n.main.set) sets[n.main.set.id] = { key: n.main.set.key, name: n.main.set.name }; }
    if (n.propRefs) o.componentPropertyReferences = n.propRefs;
    if (n.variables) { o.boundVariables = {}; for (const [k, v] of Object.entries(n.variables)) { const m = k.match(/^(.*)\[(\d+)\]$/); if (m) (o.boundVariables[m[1]] ||= [])[+m[2]] = id(v); else o.boundVariables[k] = id(v); } }
    if (n.children) o.children = n.children.map((ch) => rest(ch, x, y, n));
    return o;
  };
  const document = { id: c.figma.nodeId, name: c.name, type: c.figma.type, absoluteBoundingBox: { x: 0, y: 0, width: 1, height: 1 }, componentPropertyDefinitions: Object.fromEntries(c.props.map((p) => [p.figmaName, { type: TYPE[p.type] || p.type.toUpperCase(), defaultValue: p.default, variantOptions: p.options, preferredValues: p.preferredValues }])), children: c.variants.map((v) => { comps[v.nodeId] = { key: v.key, name: v.layer.name }; return rest(v.layer, 0, 0); }) };
  sets[document.id] = { key: c.figma.componentKey, name: c.name, description: c.description };
  if (c.figma.type === 'COMPONENT') {
    // 세트에 들지 않은 단일 컴포넌트 (Steps · Pagination …): 문서가 곧 그 컴포넌트(변형 하나)다
    const v = c.variants[0];
    const single = { ...rest(v.layer, 0, 0), absoluteBoundingBox: { x: 0, y: 0, width: v.size[0], height: v.size[1] }, componentPropertyDefinitions: document.componentPropertyDefinitions };
    delete sets[document.id];
    comps[single.id] = { key: c.figma.componentKey, name: c.name, description: c.description };
    return { entry: { document: single, components: comps, componentSets: sets, styles }, vid };
  }
  return { entry: { document, components: comps, componentSets: sets, styles }, vid };
}

const sortDeep = (x) => (Array.isArray(x) ? x.map(sortDeep) : x && typeof x === 'object' ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, sortDeep(x[k])])) : x);
const firstDiff = (a, b, p = '') => {
  if (JSON.stringify(sortDeep(a)) === JSON.stringify(sortDeep(b))) return null;
  if (a && b && typeof a === 'object' && typeof b === 'object') for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) { const d = firstDiff(a[k], b[k], p + '.' + k); if (d) return d; }
  return `${p}: ${JSON.stringify(a)?.slice(0, 100)} ≠ ${JSON.stringify(b)?.slice(0, 100)}`;
};
// 루트 변형의 위치는 세트 안 배치라 비교하지 않는다
const plain = (v) => { const x = JSON.parse(JSON.stringify(v)); if (x?.layer) { delete x.layer.position; delete x.layer.constraints; } return x; };

export default function extract() {
  const r = report('추출 변환기 (저장소 데이터 ↔ figma-extract.js)');
  for (const key of layeredKeys()) {
    const c = component(key);
    const { entry, vid } = restOf(c);
    const tok = new Map(c.tokens.map((t) => [t.figma, t]));
    const byId = new Map([...vid].map(([n, i]) => [i, n]));
    const { component: out, unknownVariables } = restToComponent(entry, { fileKey: c.figma.fileKey, nodeId: c.figma.nodeId, page: c.figma.page, today: c.figma.extractedAt, varInfo: (i) => { const name = byId.get(i); const t = tok.get(name); return name ? { name, collection: t?.collection, type: t?.type, value: t?.value, alias: t?.alias, key: t?.key } : null; } });
    if (unknownVariables.length) r.fail(`${key}: 모르는 변수 ${unknownVariables.length}개`);
    let bad = 0;
    c.variants.forEach((v, i) => { const d = firstDiff(plain(v), plain(out.variants[i])); if (d) { bad++; if (bad <= 2) r.fail(`${key} 변형 ${v.nodeId} ${d}`); } });
    if (bad > 2) r.fail(`${key}: 다른 변형 모두 ${bad}개`);
    for (const k of ['key', 'name', 'description', 'props', 'tokens', 'textStyles', 'figma']) { const d = firstDiff(c[k], out[k]); if (d) r.fail(`${key} ${k}${d}`); }
  }
  return r.done();
}
