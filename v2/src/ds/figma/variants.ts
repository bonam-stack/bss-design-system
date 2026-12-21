// 변형 고르기와 속성 분석. React 컴포넌트와 문서 사이트 미리보기가 함께 쓴다.

import type { ComponentData, Layer, PropDef, PropValues, Variant } from './types';

/** 포인터 · 키보드가 움직이는 상태 값 (state 속성의 선택지) */
export const INTERACTIVE = ['hover', 'pressed', 'focus'];
const ON = ['checked', 'selected', 'on'];
const OFF = ['unchecked', 'unselected', 'off'];

export interface Analysis {
  vprops: PropDef[];
  /** hover · pressed가 있는 변형 속성 (보통 state) */
  stateProp?: PropDef;
  /** 켜기 · 끄기 선택 속성 (selection: checked · unchecked) */
  selectProp?: PropDef;
  flags: PropDef[];
  focusFlag?: PropDef;
  texts: PropDef[];
  /** 포인터가 상태를 움직여도 되는 쉬는 값 (default) */
  restOption?: string;
  on?: string;
  off?: string;
}

const cache = new WeakMap<ComponentData, Analysis>();

export function analyze(c: ComponentData): Analysis {
  const hit = cache.get(c);
  if (hit) return hit;
  const vprops = c.props.filter((p) => p.type === 'variant');
  const stateProp = vprops.find((p) => p.options!.some((o) => INTERACTIVE.includes(o)));
  const selectProp = vprops.find((p) => p.options!.some((o) => ON.includes(o)) && p.options!.some((o) => OFF.includes(o)));
  const a: Analysis = {
    vprops,
    stateProp,
    selectProp,
    flags: c.props.filter((p) => p.type === 'boolean' && !/focus/i.test(p.name)),
    focusFlag: c.props.find((p) => p.type === 'boolean' && /focus/i.test(p.name)),
    texts: c.props.filter((p) => p.type === 'text'),
    restOption: stateProp && (stateProp.options!.find((o) => !INTERACTIVE.includes(o) && o !== 'disabled') || String(stateProp.default)),
    on: selectProp?.options!.find((o) => ON.includes(o)),
    off: selectProp?.options!.find((o) => OFF.includes(o)),
  };
  cache.set(c, a);
  return a;
}

/** 변형 속성 기본값 */
export const defaultSelection = (c: ComponentData): Record<string, string> =>
  Object.fromEntries(c.props.filter((p) => p.type === 'variant').map((p) => [p.name, String(p.default)]));

/** 불리언 · 텍스트 속성 기본값 (Figma 속성 이름 → 값) */
export const defaultValues = (c: ComponentData): PropValues =>
  Object.fromEntries(c.props.filter((p) => p.type === 'boolean' || p.type === 'text').map((p) => [p.figmaName, p.default as string | boolean]));

/** 정확히 맞는 변형, 없으면 가장 많은 속성이 같은 변형 (Figma 세트는 비어 있는 조합이 있다).
 *  must는 반드시 같아야 하는 속성 (그 선택지의 케이스 카드) */
export function findVariant(c: ComponentData, want: Record<string, string>, must?: string): Variant {
  let best: Variant | null = null;
  let score = -1;
  for (const v of c.variants) {
    if (must && v.props[must] !== want[must]) continue;
    const s = Object.entries(want).filter(([k, val]) => v.props[k] === val).length;
    if (s > score) {
      best = v;
      score = s;
    }
  }
  return best || c.variants[0];
}

/** 예시에 쓸 변형 속성: 가이드가 적지 않은 속성은 컴포넌트 기본값으로 채운다 */
export const propsFor = (c: ComponentData, want: Record<string, string>, base: Record<string, string> = {}) => ({ ...defaultSelection(c), ...base, ...want });

/** 모든 속성이 정확히 맞는 변형 (없으면 null) */
export const variantOf = (c: ComponentData, props: Record<string, string>) => c.variants.find((v) => Object.entries(props).every(([k, val]) => !(k in v.props) || v.props[k] === val)) || null;

/** 앞에서 고른 속성들과 함께 있을 수 있는 선택지 */
export function optionsFor(c: ComponentData, p: PropDef, sel: Record<string, string>): string[] {
  const { vprops } = analyze(c);
  const before = vprops.slice(0, vprops.indexOf(p));
  return p.options!.filter((o) => c.variants.some((v) => v.props[p.name] === o && before.every((q) => v.props[q.name] === sel[q.name])));
}

/** 없는 조합을 고르면 앞에서부터 있는 선택지로 맞춘다 */
export function fixSelection(c: ComponentData, sel: Record<string, string>): Record<string, string> {
  const out = { ...sel };
  for (const p of analyze(c).vprops) {
    const opts = optionsFor(c, p, out);
    if (!opts.includes(out[p.name])) out[p.name] = opts[0];
  }
  return out;
}

export interface UsedGroup {
  name: string;
  items: { figmaName: string; name: string; type: 'boolean' | 'text'; value: string | boolean }[];
}

/** 이 변형이 실제로 쓰는 속성: 보이는 레이어가 가리키는 맨 위 속성과, 안쪽 인스턴스(HelperText의 message, showCount …)의
 *  불리언 · 텍스트 속성을 인스턴스별로 묶는다. Figma에서 `_…` 이름의 인스턴스는 내부 부품이라 빼고, 아이콘 바꾸기도 뺀다. */
export function usedProps(c: ComponentData, layer: Layer, values: PropValues): { top: Set<string>; groups: UsedGroup[] } {
  const topNames = new Set(c.props.map((p) => p.figmaName));
  const top = new Set<string>();
  const groups = new Map<string, UsedGroup>();
  const walk = (l: Layer, group: UsedGroup | null) => {
    const refs = l.propRefs || {};
    for (const [kind, fig] of Object.entries(refs)) {
      if (kind === 'mainComponent' || kind === 'slotContentId') continue;
      if (topNames.has(fig)) top.add(fig);
      else if (group && !group.items.some((i) => i.figmaName === fig)) {
        group.items.push({ figmaName: fig, name: fig.replace(/#.*$/, ''), type: kind === 'visible' ? 'boolean' : 'text', value: kind === 'visible' ? l.visible !== false : l.text?.characters ?? '' });
      }
    }
    const visible = refs.visible && refs.visible in values ? !!values[refs.visible] : l.visible !== false;
    if (!visible) return;
    let next = group;
    if (l !== layer && l.type === 'INSTANCE') {
      if (l.name.startsWith('_')) next = null;
      else {
        if (!groups.has(l.name)) groups.set(l.name, { name: l.name, items: [] });
        next = groups.get(l.name)!;
      }
    }
    (l.children || []).forEach((ch) => walk(ch, next));
  };
  walk(layer, null);
  return { top, groups: [...groups.values()].filter((g) => g.items.length) };
}

export interface PropPlace {
  /** 이 변형 · 켜기/끄기 값에서 보여 줄지 */
  show: boolean;
  /** 딸린 켜기/끄기 속성 (Figma 이름). 하위 속성으로 그 아래에 둔다 */
  parent?: string;
}

const lc = (s: string) => s.toLowerCase();
const refName = (s?: string) => (s ? lc(s.replace(/#.*$/, '')) : '');
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

interface Hit {
  l: Layer;
  /** 가장 가까운 맨 위 켜기/끄기 속성 (Figma 이름) */
  gate?: string;
  /** 켜기/끄기(안쪽 인스턴스 것 포함)가 걸린 자리 안인지 */
  gated: boolean;
}

/** 레이어를 돌며 각 레이어에 걸린 켜기/끄기를 함께 넘긴다 (숨은 레이어도 돈다) */
function eachLayer(layer: Layer, top: Set<string>, fn: (h: Hit) => void) {
  const walk = (l: Layer, gate: string | undefined, gated: boolean) => {
    const vis = l.propRefs?.visible;
    const g = vis && top.has(vis) ? vis : gate;
    const gd = gated || !!vis;
    fn({ l, gate: g, gated: gd });
    (l.children || []).forEach((ch) => walk(ch, g, gd));
  };
  walk(layer, undefined, false);
}

const textHit = (key: string, l: Layer) => {
  const k = lc(key);
  if (l.type === 'TEXT') return lc(l.name) === k || refName(l.propRefs?.characters) === k;
  return l.type === 'INSTANCE' || l.type === 'FRAME' ? lc(l.name) === k : false;
};

/** showX 켜기/끄기 중 이름이 key 앞부분과 같은 것 (badgeLabel → showBadge) */
function showBool(c: ComponentData, key: string, exact = false) {
  let best: PropDef | undefined;
  for (const p of c.props) {
    if (p.type !== 'boolean') continue;
    const m = /^show(.+)$/.exec(p.name);
    if (!m) continue;
    const ok = exact ? lc(m[1]) === lc(key) : lc(key).startsWith(lc(m[1]));
    if (ok && (!best || p.name.length > best.name.length)) best = p;
  }
  return best?.figmaName;
}

/** 미리보기 조절 칸 배치: React 글 · 아이콘 속성이 지금 변형에서 쓰이는지, 어느 켜기/끄기 아래인지 (Figma 레이어 기준).
 *  - 글: 이름이 같은 레이어(글 레이어 · 글 속성 · 인스턴스 이름), 없으면 기본 글이 같은 글 레이어(trailingLabel '유효성 검사')를 찾는다.
 *    다른 변형에만 있으면 숨긴다(placeholder ↔ value).
 *    레이어가 어디에도 없으면 showX 이름으로 잇고, 그것도 없으면 늘 보인다.
 *  - 아이콘: show + 이름(leadingIcon → showLeadingIcon) 아래. 그런 켜기/끄기가 없으면 켜기/끄기 없이 늘 보이는 아이콘이 있는 변형에서만 보인다.
 *  - 켜기/끄기: 다른 맨 위 켜기/끄기 레이어 안에 있으면 그 하위 속성. */
export function propPlaces(c: ComponentData, layer: Layer, values: PropValues, texts: Record<string, string>, icons: string[]) {
  const top = new Set(c.props.filter((p) => p.type === 'boolean').map((p) => p.figmaName));
  const used = usedProps(c, layer, values).top;
  const on = (fig: string) => used.has(fig) && !!values[fig];
  const hits: Hit[] = [];
  eachLayer(layer, top, (h) => hits.push(h));
  const bools: Record<string, string | undefined> = {};
  for (const h of hits) {
    const vis = h.l.propRefs?.visible;
    if (!vis || !top.has(vis) || vis in bools) continue;
    const up = hits.find((x) => x.l.children?.some((ch) => ch === h.l));
    bools[vis] = up?.gate && up.gate !== vis ? up.gate : undefined;
  }
  const out: Record<string, PropPlace> = {};
  const valueHit = (key: string, l: Layer) => l.type === 'TEXT' && !!texts[key] && l.text?.characters === texts[key];
  const find = (key: string, L: Hit[]) => L.find((h) => textHit(key, h.l)) || L.find((h) => valueHit(key, h.l));
  const all = c.variants.map((v) => {
    const L: Hit[] = [];
    if (v.layer) eachLayer(v.layer, top, (h) => L.push(h));
    return L;
  });
  for (const key of Object.keys(texts)) {
    const here = find(key, hits);
    if (here) {
      out[key] = { show: !here.gate || on(here.gate), parent: here.gate };
      continue;
    }
    const anywhere = all.some((L) => find(key, L));
    const b = anywhere ? undefined : showBool(c, key);
    out[key] = anywhere ? { show: false } : b ? { show: on(b), parent: b } : { show: true };
  }
  const isIcon = (l: Layer) => !!l.propRefs?.mainComponent;
  const anyFree = all.some((L) => L.some((h) => isIcon(h.l) && !h.gated));
  for (const key of icons) {
    const b = showBool(c, key, true);
    if (b) out[key] = { show: on(b), parent: b };
    else out[key] = { show: !anyFree || hits.some((h) => isIcon(h.l) && !h.gated) };
  }
  return { places: out, bools };
}

/** 컴포넌트 안에서 쓰는 아이콘의 Figma 컴포넌트 키 */
export function iconKeys(c: ComponentData, known: Set<string>): string[] {
  const keys = new Set<string>();
  const walk = (l: Layer) => {
    if (l.main && known.has(l.main.key)) keys.add(l.main.key);
    (l.children || []).forEach(walk);
  };
  c.variants.forEach((v) => v.layer && walk(v.layer));
  if (c.layer) walk(c.layer);
  return [...keys];
}
