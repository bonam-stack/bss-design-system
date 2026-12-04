// Figma 컴포넌트 → component.json (schemaVersion 2) 변환기. 추출 규칙은 v2/components/SCHEMA.md.
// 규칙은 여기 한 곳에만 있다. 포털 소스 변환이 Figma REST API(GET /v1/files/:key/nodes)로 받은 응답을 이것으로 바꾼다.
// (개발 검증용: v2/scripts/figma-plugin-extract.mjs가 같은 파일을 Figma 안에서 돌려 저장소 파일과 같은지 맞춰 본다.
//  그래서 이 파일은 import 없이 홀로 돌아야 한다.)
//  - restToComponent(entry, opts): REST 응답의 nodes[id] → component.json

export const SCHEMA_VERSION = 2;

const r2 = (n) => Math.round(n * 100) / 100;
const hex2 = (x) => Math.round(x * 255).toString(16).padStart(2, '0').toUpperCase();
/** {r,g,b} (+ 따로 준 불투명도) → #RRGGBB(AA) */
export function hexColor(c, alpha) {
  let s = '#' + hex2(c.r) + hex2(c.g) + hex2(c.b);
  const a = alpha !== undefined ? alpha : c.a;
  if (a !== undefined && a < 1) s += hex2(a);
  return s;
}

/** Figma 변수 이름 → CSS 토큰 이름: button/iconOnly/medium/icon/size → --button-icon-only-medium-icon-size */
export const cssName = (figmaName) => '--' + figmaName.split('/').map((p) => p.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()).join('-');

/** 컴포넌트 이름 → key: "❖ Text Field" · "TextField" → text-field */
export const keyOf = (name) =>
  String(name).replace(/^\s*❖\s*/, '').trim().replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const PROP_TYPE = { BOOLEAN: 'boolean', TEXT: 'text', VARIANT: 'variant', INSTANCE_SWAP: 'instance' };
// REST 제약(LEFT · RIGHT …) → 저장 형식(Plugin API와 같은 MIN · MAX …)
const CONSTRAINT = { LEFT: 'MIN', TOP: 'MIN', RIGHT: 'MAX', BOTTOM: 'MAX', CENTER: 'CENTER', LEFT_RIGHT: 'STRETCH', TOP_BOTTOM: 'STRETCH', SCALE: 'SCALE' };
const SKIP_BV = new Set(['fills', 'strokes', 'effects', 'componentProperties', 'textRangeFills', 'layoutGrids']);

/**
 * @param entry REST nodes[id]: { document, components, componentSets, styles }
 * @param opts { fileKey, nodeId, page?: {nodeId,name}, today?: 'YYYY-MM-DD', varInfo(id) → {name, collection, type, value, alias?, key?} | null }
 * @returns { component, unknownVariables: string[] }
 */
export function restToComponent(entry, opts) {
  const doc = entry.document;
  if (!doc || (doc.type !== 'COMPONENT_SET' && doc.type !== 'COMPONENT')) throw new Error(`컴포넌트(세트) 노드가 아닙니다 (${doc ? doc.type : '노드 없음'})`);
  const comps = entry.components || {};
  const sets = entry.componentSets || {};
  const styles = entry.styles || {};
  const usedVars = new Map(); // id → 이름
  const unknown = new Set();
  const usedStyles = new Map(); // id → {name,type,key,remote}

  const vname = (alias) => {
    if (!alias || !alias.id) return null;
    if (usedVars.has(alias.id)) return usedVars.get(alias.id);
    const info = opts.varInfo(alias.id);
    if (!info) {
      unknown.add(alias.id);
      return null;
    }
    usedVars.set(alias.id, info.name);
    return info.name;
  };
  const paints = (list) => {
    if (!list || !list.length) return null;
    return list.map((p) => {
      const o = { type: p.type };
      if (p.visible === false) o.visible = false;
      if (p.type === 'SOLID' && p.color) o.color = hexColor(p.color, p.opacity !== undefined && p.opacity < 1 ? p.opacity : undefined);
      const vn = p.boundVariables && p.boundVariables.color ? vname(p.boundVariables.color) : null;
      if (vn) o.variable = vn;
      return o;
    });
  };
  const REST_SIDES = {
    rectangleCornerRadii: { RECTANGLE_TOP_LEFT_CORNER_RADIUS: 'topLeftRadius', RECTANGLE_TOP_RIGHT_CORNER_RADIUS: 'topRightRadius', RECTANGLE_BOTTOM_RIGHT_CORNER_RADIUS: 'bottomRightRadius', RECTANGLE_BOTTOM_LEFT_CORNER_RADIUS: 'bottomLeftRadius' },
    individualStrokeWeights: { BORDER_TOP_WEIGHT: 'strokeTopWeight', BORDER_RIGHT_WEIGHT: 'strokeRightWeight', BORDER_BOTTOM_WEIGHT: 'strokeBottomWeight', BORDER_LEFT_WEIGHT: 'strokeLeftWeight' },
  };
  const vars = (n) => {
    const bv = n.boundVariables || {};
    const out = {};
    for (const k of Object.keys(bv)) {
      if (SKIP_BV.has(k)) continue;
      const val = bv[k];
      if (k === 'size' && val && !Array.isArray(val) && (val.x || val.y)) {
        if (val.x) { const nm = vname(val.x); if (nm) out.width = nm; }
        if (val.y) { const nm = vname(val.y); if (nm) out.height = nm; }
      } else if (REST_SIDES[k] && val && !Array.isArray(val) && !val.id) {
        // REST는 모서리 · 선 두께 변수를 모서리 · 변 이름으로 묶어 준다 (Plugin API는 topLeftRadius · strokeTopWeight …를 따로 준다)
        for (const [side, name] of Object.entries(REST_SIDES[k])) { const nm = val[side] ? vname(val[side]) : null; if (nm) out[name] = nm; }
      } else if (Array.isArray(val)) {
        val.forEach((x, i) => { const nm = vname(x); if (nm) out[`${k}[${i}]`] = nm; });
      } else {
        const nm = vname(val);
        if (nm) out[k] = nm;
      }
    }
    const c = ['topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius'];
    if (c.every((k) => out[k]) && c.every((k) => out[k] === out.topLeftRadius)) { out.cornerRadius = out.topLeftRadius; c.forEach((k) => delete out[k]); }
    const s = ['strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'];
    if (s.every((k) => out[k]) && s.every((k) => out[k] === out.strokeTopWeight)) { out.strokeWeight = out.strokeTopWeight; s.forEach((k) => delete out[k]); }
    return Object.keys(out).length ? out : null;
  };
  const box = (n) => n.absoluteBoundingBox || { x: 0, y: 0, width: (n.size && n.size.x) || 0, height: (n.size && n.size.y) || 0 };
  const useStyle = (id) => {
    const s = styles[id];
    if (!s) return null;
    if (!usedStyles.has(id)) usedStyles.set(id, { name: s.name, type: s.styleType, key: s.key, remote: !!s.remote });
    return s.name;
  };

  function layer(n, parent) {
    const o = { id: n.id, name: n.name, type: n.type };
    if (n.visible === false) o.visible = false;
    const b = box(n);
    o.size = [r2(b.width), r2(b.height)];
    // 가로 · 세로 오토 레이아웃만 흐름 배치로 본다 (그리드 오토 레이아웃은 자식 위치를 적는다)
    const parentAuto = parent && (parent.layoutMode === 'HORIZONTAL' || parent.layoutMode === 'VERTICAL');
    if (parent && (!parentAuto || n.layoutPositioning === 'ABSOLUTE')) {
      const pb = box(parent);
      o.position = [r2(b.x - pb.x), r2(b.y - pb.y)];
      if (n.constraints) o.constraints = [CONSTRAINT[n.constraints.horizontal] || n.constraints.horizontal, CONSTRAINT[n.constraints.vertical] || n.constraints.vertical];
    }
    if (n.layoutMode === 'HORIZONTAL' || n.layoutMode === 'VERTICAL') {
      o.layout = { mode: n.layoutMode };
      if (n.layoutWrap === 'WRAP') o.layout.wrap = true;
      o.layout.gap = r2(n.itemSpacing || 0);
      o.layout.padding = [n.paddingTop || 0, n.paddingRight || 0, n.paddingBottom || 0, n.paddingLeft || 0].map(r2);
      o.layout.align = [n.primaryAxisAlignItems || 'MIN', n.counterAxisAlignItems || 'MIN'];
    }
    o.sizing = [n.layoutSizingHorizontal || 'FIXED', n.layoutSizingVertical || 'FIXED'];
    if (n.minWidth != null || n.maxWidth != null) o.minMaxWidth = [n.minWidth ?? null, n.maxWidth ?? null];
    if (n.minHeight != null || n.maxHeight != null) o.minMaxHeight = [n.minHeight ?? null, n.maxHeight ?? null];
    if (n.type !== 'TEXT') {
      const rc = n.rectangleCornerRadii;
      if (rc && rc.some((x) => x !== rc[0])) o.radius = rc.slice();
      else if (n.cornerRadius) o.radius = n.cornerRadius;
    }
    const f = paints(n.fills);
    if (f) o.fills = f;
    const st = paints(n.strokes);
    if (st) {
      o.strokes = st;
      const iw = n.individualStrokeWeights;
      o.strokeWeight = iw ? [iw.top, iw.right, iw.bottom, iw.left] : n.strokeWeight ?? 1;
      o.strokeAlign = n.strokeAlign || 'INSIDE';
      if (n.strokeDashes && n.strokeDashes.length) o.dash = n.strokeDashes.slice();
    }
    if (n.effects && n.effects.length) {
      o.effects = n.effects.map((e) => {
        const x = { type: e.type };
        if (e.visible === false) x.visible = false;
        x.offset = e.offset ? [e.offset.x, e.offset.y] : [0, 0];
        x.radius = e.radius;
        if (e.spread) x.spread = e.spread;
        x.color = e.color ? hexColor(e.color) : '#000000';
        return x;
      });
    }
    if (n.opacity !== undefined && n.opacity < 1) o.opacity = r2(n.opacity);
    if (n.clipsContent === true) o.clips = true;
    if (n.type === 'TEXT') {
      const ts = n.styles && n.styles.text ? useStyle(n.styles.text) : null;
      if (ts) o.styles = { text: ts };
      const s = n.style || {};
      const t = { characters: n.characters || '' };
      if (s.fontFamily) t.fontFamily = s.fontFamily;
      const fs = s.fontStyle || (s.fontPostScriptName && s.fontPostScriptName.includes('-') ? s.fontPostScriptName.split('-').pop() : undefined);
      if (fs) t.fontStyle = fs;
      if (s.fontWeight !== undefined) t.fontWeight = s.fontWeight;
      if (s.fontSize !== undefined) t.fontSize = s.fontSize;
      if (s.lineHeightUnit === 'INTRINSIC_%') t.lineHeight = 'AUTO';
      else if (s.lineHeightUnit === 'FONT_SIZE_%') t.lineHeight = { unit: 'PERCENT', value: r2(s.lineHeightPercentFontSize) };
      else if (s.lineHeightPx !== undefined) t.lineHeight = { unit: 'PIXELS', value: r2(s.lineHeightPx) };
      t.letterSpacing = { unit: 'PIXELS', value: r2(s.letterSpacing || 0) };
      t.align = [s.textAlignHorizontal || 'LEFT', s.textAlignVertical || 'TOP'];
      t.autoResize = s.textAutoResize || 'NONE';
      if (s.textCase && s.textCase !== 'ORIGINAL') t.case = s.textCase;
      if (s.textDecoration && s.textDecoration !== 'NONE') t.decoration = s.textDecoration;
      if (s.textTruncation === 'ENDING') t.truncate = s.maxLines || true;
      o.text = t;
    } else if (n.styles) {
      for (const id of Object.values(n.styles)) useStyle(id);
    }
    if (n.type === 'INSTANCE' && n.componentId) {
      const m = comps[n.componentId] || {};
      o.main = { id: n.componentId, name: m.name, key: m.key };
      if (m.componentSetId) {
        const ms = sets[m.componentSetId] || {};
        o.main.set = { id: m.componentSetId, name: ms.name, key: ms.key };
      }
    }
    if (n.componentPropertyReferences && Object.keys(n.componentPropertyReferences).length) o.propRefs = { ...n.componentPropertyReferences };
    const v = vars(n);
    if (v) o.variables = v;
    if (n.children) o.children = n.children.map((c) => layer(c, n));
    return o;
  }

  const variantNodes = doc.type === 'COMPONENT_SET' ? (doc.children || []).filter((c) => c.type === 'COMPONENT') : [doc];
  const parseProps = (name) => Object.fromEntries(String(name).split(',').map((x) => x.split('=').map((y) => y.trim())).filter((x) => x.length === 2));
  // 변형 맨 위 레이어에는 세트 안 위치를 붙이지 않는다 (세트 배치일 뿐 모양이 아니고, 붙이면 Figma 원본 그리기가 칸 밖으로 민다)
  const variants = variantNodes.map((v) => {
    const b = box(v);
    return { nodeId: v.id, key: (comps[v.id] || {}).key || null, props: doc.type === 'COMPONENT_SET' ? parseProps(v.name) : {}, size: [r2(b.width), r2(b.height)], layer: layer(v, null) };
  });

  const defs = doc.componentPropertyDefinitions || {};
  const props = Object.entries(defs).map(([k, d]) => {
    const p = { name: k.replace(/#[^#]*$/, ''), figmaName: k, type: PROP_TYPE[d.type] || String(d.type).toLowerCase(), default: d.type === 'SLOT' ? null : d.defaultValue ?? null };
    if (d.variantOptions) p.options = d.variantOptions.slice();
    // 슬롯 · 인스턴스 교체: 넣을 수 있는 컴포넌트(키)
    if (d.preferredValues && d.preferredValues.length && d.type !== 'INSTANCE_SWAP') p.preferredValues = d.preferredValues.map((x) => ({ type: x.type, key: x.key }));
    return p;
  });

  const meta = doc.type === 'COMPONENT_SET' ? sets[doc.id] || {} : comps[doc.id] || {};
  const name = String(doc.name).replace(/^\s*❖\s*/, '').trim();
  const tokens = [...usedVars.entries()]
    .map(([id, nm]) => {
      const i = opts.varInfo(id) || {};
      const t = { figma: nm, css: cssName(nm), collection: i.collection, type: i.type, value: i.value };
      if (i.alias) t.alias = i.alias;
      if (i.key) t.key = i.key;
      return t;
    })
    .sort((a, b) => (a.figma < b.figma ? -1 : a.figma > b.figma ? 1 : 0));
  const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  const all = [...usedStyles.values()];
  const component = {
    schemaVersion: SCHEMA_VERSION,
    key: keyOf(name),
    name,
    description: meta.description || doc.description || '',
    figma: {
      fileKey: opts.fileKey,
      nodeId: opts.nodeId,
      url: `https://www.figma.com/design/${opts.fileKey}?node-id=${String(opts.nodeId).replace(/:/g, '-')}`,
      page: opts.page || null,
      type: doc.type,
      componentKey: meta.key || null,
      requestedFrom: null,
      extractedAt: opts.today || new Date().toISOString().slice(0, 10),
    },
    props,
    variants,
    tokens,
    textStyles: all.filter((s) => s.type === 'TEXT').sort(byName),
    otherStyles: all.filter((s) => s.type !== 'TEXT').sort(byName),
  };
  return { component, unknownVariables: [...unknown] };
}
