// (개발 검증용 · 사이트에서는 쓰지 않음) Figma 플러그인 안에서 Plugin API 노드를 REST API 모양으로 옮긴다.
// 이걸 거쳐 v2/src/site/figma-extract.js의 restToComponent를 돌리면 포털 소스 변환과 같은 규칙으로 추출된다.
/**
 * (Figma 플러그인 안에서만) Plugin API 노드 → REST nodes[id] 모양. 숨긴 인스턴스는 Plugin API가 자식을 주지 않으므로
 * 원본 컴포넌트에서 채운다 (REST API는 숨긴 레이어의 자식도 준다).
 * @returns {Promise<{document, components, componentSets, styles}>}
 */
async function pluginToRest(root) {
  /* global figma */
  const components = {};
  const componentSets = {};
  const styles = {};
  const C = { MIN: null, MAX: null, CENTER: 'CENTER', STRETCH: null, SCALE: 'SCALE' };
  const cons = (v, axis) => (v === 'MIN' ? (axis === 'h' ? 'LEFT' : 'TOP') : v === 'MAX' ? (axis === 'h' ? 'RIGHT' : 'BOTTOM') : v === 'STRETCH' ? (axis === 'h' ? 'LEFT_RIGHT' : 'TOP_BOTTOM') : C[v] || v);
  const paint = (p) => {
    const o = { type: p.type };
    if (p.visible === false) o.visible = false;
    if (p.color) o.color = { ...p.color, a: 1 };
    if (p.opacity !== undefined) o.opacity = p.opacity;
    if (p.boundVariables && p.boundVariables.color) o.boundVariables = { color: p.boundVariables.color };
    return o;
  };
  const mixed = (x) => x === figma.mixed;
  async function addComp(m) {
    if (!m || components[m.id]) return;
    const set = m.parent && m.parent.type === 'COMPONENT_SET' ? m.parent : null;
    components[m.id] = { key: m.key, name: m.name, description: m.description || '', componentSetId: set ? set.id : undefined };
    if (set) componentSets[set.id] = { key: set.key, name: set.name, description: set.description || '' };
  }
  async function node(n, idPrefix, offset) {
    // 원본에서 채운 자식은 이 인스턴스 기준 id로: I<인스턴스>;<원본 쪽 경로>
    const o = { id: idPrefix ? idPrefix + n.id.replace(/^I/, '') : n.id, name: n.name, type: n.type };
    if (n.visible === false) o.visible = false;
    const bb = n.absoluteBoundingBox || { x: n.x, y: n.y, width: n.width, height: n.height };
    o.absoluteBoundingBox = { x: bb.x + (offset ? offset.x : 0), y: bb.y + (offset ? offset.y : 0), width: n.width, height: n.height };
    if (n.constraints) o.constraints = { horizontal: cons(n.constraints.horizontal, 'h'), vertical: cons(n.constraints.vertical, 'v') };
    if ('layoutPositioning' in n && n.layoutPositioning === 'ABSOLUTE') o.layoutPositioning = 'ABSOLUTE';
    if ('layoutMode' in n && n.layoutMode !== 'NONE') {
      o.layoutMode = n.layoutMode;
      if (n.layoutWrap === 'WRAP') o.layoutWrap = 'WRAP';
      o.itemSpacing = n.itemSpacing;
      o.paddingTop = n.paddingTop; o.paddingRight = n.paddingRight; o.paddingBottom = n.paddingBottom; o.paddingLeft = n.paddingLeft;
      o.primaryAxisAlignItems = n.primaryAxisAlignItems; o.counterAxisAlignItems = n.counterAxisAlignItems;
    }
    if ('layoutSizingHorizontal' in n) { try { o.layoutSizingHorizontal = n.layoutSizingHorizontal; o.layoutSizingVertical = n.layoutSizingVertical; } catch (e) { /* 그룹 등 */ } }
    for (const k of ['minWidth', 'maxWidth', 'minHeight', 'maxHeight']) if (k in n && n[k] != null) o[k] = n[k];
    if ('cornerRadius' in n && n.type !== 'TEXT') {
      if (mixed(n.cornerRadius)) o.rectangleCornerRadii = [n.topLeftRadius, n.topRightRadius, n.bottomRightRadius, n.bottomLeftRadius];
      else if (n.cornerRadius) o.cornerRadius = n.cornerRadius;
    }
    if ('fills' in n && !mixed(n.fills) && n.fills.length) o.fills = n.fills.map(paint);
    if ('strokes' in n && n.strokes.length) {
      o.strokes = n.strokes.map(paint);
      if (mixed(n.strokeWeight)) o.individualStrokeWeights = { top: n.strokeTopWeight, right: n.strokeRightWeight, bottom: n.strokeBottomWeight, left: n.strokeLeftWeight };
      else o.strokeWeight = n.strokeWeight;
      o.strokeAlign = n.strokeAlign;
      if (n.dashPattern && n.dashPattern.length) o.strokeDashes = n.dashPattern.slice();
    }
    if ('effects' in n && n.effects.length) o.effects = n.effects.map((e) => ({ type: e.type, visible: e.visible, color: e.color, offset: e.offset, radius: e.radius, spread: e.spread }));
    if ('opacity' in n && n.opacity < 1) o.opacity = n.opacity;
    if ('clipsContent' in n && n.clipsContent === true) o.clipsContent = true;
    if (n.type === 'TEXT') {
      o.characters = n.characters;
      const s = {};
      if (!mixed(n.fontName)) { s.fontFamily = n.fontName.family; s.fontStyle = n.fontName.style; }
      if (!mixed(n.fontWeight)) s.fontWeight = n.fontWeight;
      if (!mixed(n.fontSize)) s.fontSize = n.fontSize;
      const lh = n.lineHeight;
      if (!mixed(lh)) {
        if (lh.unit === 'AUTO') s.lineHeightUnit = 'INTRINSIC_%';
        else if (lh.unit === 'PERCENT') { s.lineHeightUnit = 'FONT_SIZE_%'; s.lineHeightPercentFontSize = lh.value; }
        else { s.lineHeightUnit = 'PIXELS'; s.lineHeightPx = lh.value; }
      }
      const ls = n.letterSpacing;
      if (!mixed(ls)) s.letterSpacing = ls.unit === 'PERCENT' && !mixed(n.fontSize) ? (ls.value * n.fontSize) / 100 : ls.value;
      s.textAlignHorizontal = n.textAlignHorizontal; s.textAlignVertical = n.textAlignVertical; s.textAutoResize = n.textAutoResize;
      if (!mixed(n.textCase)) s.textCase = n.textCase;
      if (!mixed(n.textDecoration)) s.textDecoration = n.textDecoration;
      if (n.textTruncation === 'ENDING') { s.textTruncation = 'ENDING'; if (n.maxLines) s.maxLines = n.maxLines; }
      o.style = s;
      if (n.textStyleId && !mixed(n.textStyleId)) {
        const st = await figma.getStyleByIdAsync(n.textStyleId);
        if (st) { styles[n.textStyleId] = { key: st.key, name: st.name, styleType: 'TEXT', remote: st.remote }; o.styles = { text: n.textStyleId }; }
      }
    }
    if (n.type === 'INSTANCE') {
      const m = await n.getMainComponentAsync();
      if (m) { o.componentId = m.id; await addComp(m); }
    }
    if (n.componentPropertyReferences) {
      const pr = {};
      for (const [k, v] of Object.entries(n.componentPropertyReferences)) if (v) pr[k] = v;
      if (Object.keys(pr).length) o.componentPropertyReferences = pr;
    }
    if (n.boundVariables && Object.keys(n.boundVariables).length) o.boundVariables = n.boundVariables;
    // 속성 정의: 세트, 또는 세트에 들지 않은 단일 컴포넌트 (Steps · Pagination처럼 변형 없는 컴포넌트)
    if (n.type === 'COMPONENT_SET' || (n.type === 'COMPONENT' && !(n.parent && n.parent.type === 'COMPONENT_SET') && !idPrefix)) o.componentPropertyDefinitions = n.componentPropertyDefinitions;
    if (n.type === 'COMPONENT' || n.type === 'COMPONENT_SET') await addComp(n.type === 'COMPONENT' ? n : null);
    if ('children' in n) {
      let src = n.children;
      let pre = idPrefix;
      let off = offset;
      // 숨긴 인스턴스: 원본 컴포넌트의 자식을 이 인스턴스 자리에 놓는다 (id는 I<인스턴스>;<원본 자식>)
      if (n.type === 'INSTANCE' && n.visible === false && n.children.length === 0) {
        const m = await n.getMainComponentAsync();
        if (m) {
          src = m.children;
          pre = 'I' + o.id.replace(/^I/, '') + ';';
          off = { x: bb.x - m.absoluteBoundingBox.x + (offset ? offset.x : 0), y: bb.y - m.absoluteBoundingBox.y + (offset ? offset.y : 0) };
        }
      }
      o.children = [];
      for (const c of src) o.children.push(await node(c, pre, off));
    }
    return o;
  }
  if (root.type === 'COMPONENT_SET') componentSets[root.id] = { key: root.key, name: root.name, description: root.description || '' };
  const document = await node(root, '', null);
  return { document, components, componentSets, styles };
}
