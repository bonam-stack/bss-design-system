// Figma 레이어(component.json 전체) → React 코드 첫 초안. AI 없이, 소스 변환이 읽은 레이어 · 연결 토큰 · 글자 스타일만으로 만든다.
// 규칙 (CLAUDE.md 코드 규칙과 같음)
//  - 레이어 구조를 그대로 JSX로. 레이어마다 data-part=<Figma 레이어 이름> (사용 가이드 구성 그림 번호가 이 이름으로 자리를 찾는다)
//  - 색 · 치수 · 글자는 Figma에 연결된 변수를 토큰으로: tok('…') · 상태가 있으면 tokState('…', 상태) · 글자 스타일은 textStyle('…')
//  - 변형마다 바뀌는 토큰은 속성으로 묶는다: tok(`stepper-${size}-size-height`). 묶을 수 없으면 속성별 표로
//  - 안에 든 아이콘 · 포커스 링 · 우리 컴포넌트(Button 등)는 그대로 재사용
//  - 변수가 연결되지 않은 값은 숫자로 두고 "토큰 없음" 주석을 단다 (Figma에서 변수를 연결한 뒤 다시 읽으면 사라진다)
// 동작(입력 · 증감 · 열고 닫기)은 Figma에 없으므로 만든 뒤 AI 채팅이나 직접 고쳐 넣는다.
import type { ComponentData, Layer } from '../ds/figma/types';
import { cssName } from './figma-extract.js';
import iconsJson from '../../icons/icons.json';
import variables from '../../tokens/variables.json';

const icons = iconsJson as { icons: { figmaName: string; file?: string }[] };

type Variant = ComponentData['variants'][number];
type Expr = string; // 코드 조각 (JS 식)

const camel = (s: string) => {
  const w = s.replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
  const id = w.map((x, i) => (i ? x[0].toUpperCase() + x.slice(1) : x[0].toLowerCase() + x.slice(1))).join('');
  return /^[a-zA-Z_]/.test(id) ? id : `p${id}`;
};
const kebab = (v: string) => v.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
/** DS 전달본(tokens.css)에 있는 토큰 이름 */
const NAMES = new Set(Object.keys((variables as { tokens: Record<string, unknown> }).tokens));
/** 이번 컴포넌트의 Figma 변수 → 별칭 (전달본에 없는 컴포넌트 토큰은 별칭을 따라가 있는 이름을 쓴다) */
let ALIAS = new Map<string, string>();
/** 전달본에도 별칭에도 없는 토큰 (메모로 알린다) */
let MISSING = new Set<string>();
/** 그림자 값 → 그림자 토큰 이름들 */
const SHADOWS = new Map<string, string[]>();
for (const [k, t] of Object.entries((variables as { tokens: Record<string, { type?: string; value?: unknown }> }).tokens)) {
  if (t.type !== 'SHADOW' || typeof t.value !== 'string') continue;
  const v = t.value.toUpperCase().replace(/PX/g, 'px');
  SHADOWS.set(v, [...(SHADOWS.get(v) || []), k]);
}
const tokOf = (figmaVar: string) => {
  let v = figmaVar;
  for (let i = 0; i < 10; i++) {
    const css = cssName(v).slice(2);
    if (NAMES.has('--' + css)) return css;
    const a = ALIAS.get(v);
    if (!a) break;
    v = a;
  }
  MISSING.add(figmaVar);
  return cssName(figmaVar).slice(2);
};
const q = (v: unknown) => JSON.stringify(v);
const ICON = new Map(icons.icons.filter((i) => i.file).map((i) => [i.figmaName, i.file!.replace(/^svg\//, '').replace(/\.svg$/, '')]));
/** Figma 컴포넌트 세트 이름 → 우리 코드 (같은 컴포넌트를 재사용) */
const REUSE: Record<string, { name: string; from: string; text?: string }> = {
  Button: { name: 'Button', from: './Button', text: 'label' },
  Checkbox: { name: 'Checkbox', from: './Checkbox', text: 'label' },
  Radio: { name: 'Radio', from: './Radio', text: 'label' },
  Divider: { name: 'Divider', from: './Divider' },
  HelperText: { name: 'HelperText', from: './HelperText', text: 'message' },
  TextField: { name: 'TextField', from: './TextField', text: 'label' },
  Label: { name: 'FieldLabel', from: '../parts/FieldLabel', text: 'label' },
  Scrollbar: { name: 'Scrollbar', from: '../parts/Scrollbar' },
};

interface Ctx {
  variants: Variant[];
  /** 변형 속성: 코드 이름 · 선택지 */
  vprops: { name: string; id: string; options: string[] }[];
  stateId: string | null;
  /** state 대신 쓰는 이름 (마우스 · 키보드로 바뀌는 상태) */
  look: string | null;
  bools: Map<string, string>; // figmaName → 코드 이름
  texts: Map<string, string>;
  imports: Set<string>;
  reuse: Map<string, string>; // 코드 이름 → 경로
  notes: string[];
  needsKebab: boolean;
  key: string;
  /** 슬롯 (Figma SLOT → 하나면 children, 여럿이면 슬롯 이름의 속성) */
  slot: boolean;
  slotNames: Set<string>;
  multiSlot: boolean;
  inSlot: boolean;
  /** 슬롯 안에 반복해 넣는 항목 → 같은 파일의 작은 컴포넌트 (세트 이름 → 코드 이름 · 코드) */
  subs: Map<string, { name: string; code: string; texts: Map<string, string>; bools: Map<string, string>; vkeys: string[]; sizeAtUse?: { width: boolean; height: boolean } }>;
  /** 이 컴포넌트 안의 모든 레이어 (반복 항목 찾기) */
  all: Layer[];
  /** 슬롯 항목 컴포넌트에서 인스턴스마다 크기가 다른 축: 루트에 두지 않고 쓰는 자리에서 준다 */
  skipRoot?: { width: boolean; height: boolean };
}

// 경로 구분자: 레이어 이름에 / 가 들어갈 수 있다 (_Item/TextField/InputText)
const SEP = '\u0001';
/** 레이어 경로(이름 · 같은 이름이면 순번) → 레이어, 변형마다 */
function pathMap(root: Layer) {
  const m = new Map<string, Layer>();
  const walk = (n: Layer, p: string) => {
    m.set(p, n);
    const seen = new Map<string, number>();
    for (const c of n.children || []) {
      // 이름이 같아도 글자 레이어와 틀은 다른 요소다 (변형마다 label이 TEXT였다 FRAME이었다 하는 경우)
      const nm = c.type === 'TEXT' ? `${c.name}\u0003` : c.name;
      const k = seen.get(nm) || 0;
      seen.set(nm, k + 1);
      walk(c, `${p}${SEP}${nm}${k ? `#${k}` : ''}`);
    }
  };
  walk(root, '');
  return m;
}

/** 변형마다의 값(토큰 이름 · 원래 값)을 하나의 식으로: 같으면 그대로 · 속성으로 묶이면 템플릿 · 속성 하나로 나눠 다시 묶기(두 단계까지) */
function unify(ctx: Ctx, vals: (string | undefined)[], make: (inner: Expr, state: boolean) => Expr, lit: (v: string) => Expr): Expr | null {
  const all = vals.map((_, i) => i).filter((i) => vals[i] !== undefined);
  if (!all.length) return null;
  const e = solve(ctx, vals, make, lit, all, 0, false);
  if (e) return e;
  // 엄격하게 안 되면: 끝까지 갈린 작은 묶음은 가장 많은 값으로 (메모를 남긴다)
  const loose: string[] = [];
  const e2 = solve(ctx, vals, make, lit, all, 0, loose);
  if (e2) {
    ctx.notes.push(`일부 변형만 값이 달라 가장 많은 값으로 둠: ${[...new Set(loose)].slice(0, 3).join(' · ')}`);
    return e2;
  }
  const uniq = [...new Set(all.map((i) => vals[i]!))];
  ctx.notes.push(`변형마다 달라 묶지 못한 값: ${uniq.slice(0, 3).join(' · ')}${uniq.length > 3 ? ' …' : ''} (첫 변형 값으로 둠)`);
  return lit(vals[all[0]]!);
}

const idOf = (ctx: Ctx, p: Ctx['vprops'][number]) => (p.id === ctx.stateId && ctx.look ? ctx.look : p.id);

function solve(ctx: Ctx, vals: (string | undefined)[], make: (inner: Expr, state: boolean) => Expr, lit: (v: string) => Expr, idx: number[], depth: number, loose: string[] | false): Expr | null {
  const uniq = [...new Set(idx.map((i) => vals[i]!))];
  if (uniq.length === 1) return lit(uniq[0]);
  const props = ctx.vprops;
  // 1) 속성 값으로 이름을 묶어 본다 (가장 적은 속성으로)
  const subsets: number[][] = [];
  for (let mask = 1; mask < 1 << props.length; mask++) subsets.push(props.map((_, i) => i).filter((i) => mask & (1 << i)));
  subsets.sort((a, b) => a.length - b.length);
  for (const sub of subsets) {
    const tmpl = idx.map((i) => {
      let s = `-${vals[i]}-`;
      for (const pi of sub) {
        const val = kebab(String(ctx.variants[i].props[props[pi].name] ?? ''));
        if (!val || !s.includes(`-${val}-`)) return null;
        s = s.replace(`-${val}-`, `-\u0000${pi}\u0000-`);
      }
      return s.slice(1, -1);
    });
    if (tmpl.some((t) => t === null) || new Set(tmpl).size !== 1) continue;
    let t = tmpl[0]!;
    // 상태가 끝에 오면 tokState (없는 상태 토큰은 -default로)
    const st = ctx.stateId ? props.findIndex((p) => p.id === ctx.stateId) : -1;
    const stateLast = st >= 0 && sub.includes(st) && t.endsWith(`-\u0000${st}\u0000`);
    if (stateLast) t = t.slice(0, -`-\u0000${st}\u0000`.length);
    const body = t.replace(/\u0000(\d+)\u0000/g, (_, pi) => {
      const p = props[Number(pi)];
      const camelValues = p.options.some((o) => kebab(o) !== o);
      if (camelValues) ctx.needsKebab = true;
      return camelValues ? `\${kebab(${idOf(ctx, p)})}` : `\${${idOf(ctx, p)}}`;
    });
    return make(body.includes('${') ? `\`${body}\`` : q(body), stateLast);
  }
  // 2) 속성 하나로 값이 갈리면 표 (없는 값이 섞이면 3으로)
  if (!idx.some((i) => vals[i] === NONE)) for (const p of props) {
    const byVal = new Map<string, string>();
    if (idx.every((i) => { const pv = String(ctx.variants[i].props[p.name]); if (byVal.has(pv) && byVal.get(pv) !== vals[i]) return false; byVal.set(pv, vals[i]!); return true; }))
      return make(`(${q(Object.fromEntries(byVal))} as Record<string, string>)[${idOf(ctx, p)}]`, false);
  }
  // 3) 속성 하나로 나눠 각 묶음을 다시 묶는다 (엄격하게는 두 단계, 느슨하게는 세 단계까지 — 한 변형만 변수가 빠진 묶음이 통째로 다수결로 묻히지 않게)
  if (depth >= (loose ? 3 : 2)) {
    if (!loose) return null;
    // 속성 하나로 값이 거의 갈리면(튀는 변형 몇 개만 다름) 그 속성 표를 다수결로
    let bestTable: { p: Ctx['vprops'][number]; table: Map<string, string>; miss: number[] } | null = null;
    if (!idx.some((i) => vals[i] === NONE)) for (const p of props) {
      const byVal = new Map<string, Map<string, number>>();
      for (const i of idx) { const pv = String(ctx.variants[i].props[p.name]); const m = byVal.get(pv) || new Map(); m.set(vals[i]!, (m.get(vals[i]!) || 0) + 1); byVal.set(pv, m); }
      if (byVal.size < 2) continue;
      const table = new Map([...byVal].map(([pv, m]) => [pv, [...m].sort((a, b) => b[1] - a[1])[0][0]]));
      const miss = idx.filter((i) => table.get(String(ctx.variants[i].props[p.name])) !== vals[i]);
      if (new Set(table.values()).size > 1 && (!bestTable || miss.length < bestTable.miss.length)) bestTable = { p, table, miss };
    }
    if (bestTable && bestTable.miss.length * 4 <= idx.length) {
      loose.push(...bestTable.miss.map((i) => Object.values(ctx.variants[i].props).join(' · ')));
      return make(`(${q(Object.fromEntries(bestTable.table))} as Record<string, string>)[${idOf(ctx, bestTable.p)}]`, false);
    }
    const count = new Map<string, number>();
    for (const i of idx) count.set(vals[i]!, (count.get(vals[i]!) || 0) + 1);
    const top = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const names = idx.filter((i) => vals[i] !== top).map((i) => Object.values(ctx.variants[i].props).join(' · '));
    loose.push(...names);
    return lit(top);
  }
  for (const p of [...props].sort((a, b) => a.options.length - b.options.length)) {
    const groups = new Map<string, number[]>();
    for (const i of idx) { const pv = String(ctx.variants[i].props[p.name]); groups.set(pv, [...(groups.get(pv) || []), i]); }
    if (groups.size < 2) continue;
    const parts: [string, Expr][] = [];
    let ok = true;
    for (const [pv, g] of groups) { const e = solve(ctx, vals, make, lit, g, depth + 1, loose); if (!e) { ok = false; break; } parts.push([pv, e]); }
    if (!ok) continue;
    const id = idOf(ctx, p);
    return parts.slice(0, -1).reduceRight((acc, [pv, e]) => `${id} === ${q(pv)} ? ${e} : ${acc}`, parts[parts.length - 1][1]);
  }
  return null;
}

const tokExpr = (ctx: Ctx) => (inner: Expr, state: boolean) => (state ? `tokState(${inner}, ${ctx.look || ctx.stateId})` : `tok(${inner})`);
/** 어떤 변형에는 없는 값 (그 변형에서는 undefined) */
const NONE = '\u0002';
const tokLit = (v: string) => (v === NONE ? 'undefined' : `tok(${q(v)})`);
const num = (v: number) => (Number.isNaN(v) ? 'undefined' : `${v} /* Figma 값 · 토큰 없음 */`);

function styleOf(ctx: Ctx, nodes: (Layer | undefined)[], parent: (Layer | undefined)[], isRoot: boolean): [string, Expr][] {
  const base = nodes.find(Boolean)!;
  const out: [string, Expr][] = [];
  // 있는 레이어인데 값이 없으면 NONE (다른 변형에만 있는 값이 이 변형에 붙지 않게)
  const fillNone = (vs: (string | undefined)[]) => (vs.some((v) => v !== undefined) ? vs.map((v, i) => (nodes[i] && v === undefined ? NONE : v)) : vs);
  const tokVals = (pick: (n: Layer) => string | undefined) => fillNone(nodes.map((n) => (n ? pick(n) : undefined)).map((v) => (v ? tokOf(v) : undefined)));
  const put = (prop: string, pick: (n: Layer) => string | undefined, raw?: (n: Layer) => number | undefined, wrap?: (e: Expr) => Expr) => {
    const e = unify(ctx, tokVals(pick), tokExpr(ctx), tokLit);
    if (e === 'undefined') return;
    if (e) return out.push([prop, wrap ? wrap(e) : e]);
    if (!raw) return;
    // 토큰이 없는 값: 변형마다 다르면 속성으로 묶는다
    const rs = fillNone(nodes.map((n) => (n ? raw(n) : undefined)).map((v) => (v === undefined || v === null ? undefined : String(v))));
    if (rs.every((v) => v === undefined || v === NONE || v === '0')) return;
    const re = unify(ctx, rs, (inner) => `Number(${inner}) /* Figma 값 · 토큰 없음 */`, (v) => num(v === NONE ? NaN : Number(v)));
    if (re && re !== 'undefined') out.push([prop, wrap ? wrap(re) : re]);
  };
  const V = (k: string) => (n: Layer) => n.variables?.[k];
  const pAuto = parent.find(Boolean)?.layout;
  // 변형마다 계산해서 묶는다 (가로 · 세로 변형처럼 방향 · 늘이기가 바뀌는 경우)
  const each = (prop: string, f: (n: Layer, p?: Layer) => string | undefined) => {
    const e = unify(ctx, fillNone(nodes.map((n, i) => (n ? f(n, parent[i]) : undefined))), (inner) => inner, (v) => (v === NONE ? 'undefined' : /^[0-9]+$/.test(v) ? v : q(v)));
    if (e && e !== 'undefined') out.push([prop, e]);
  };
  const AL: Record<string, string> = { MIN: 'flex-start', CENTER: 'center', MAX: 'flex-end', SPACE_BETWEEN: 'space-between', BASELINE: 'baseline' };
  if (nodes.some((n) => n?.layout)) {
    out.push(['display', q('flex')]);
    each('flexDirection', (n) => (n.layout?.mode === 'VERTICAL' ? 'column' : 'row'));
    each('justifyContent', (n) => AL[n.layout?.align[0] || 'MIN']);
    each('alignItems', (n) => AL[n.layout?.align[1] || 'MIN']);
    put('gap', V('itemSpacing'), (n) => n.layout?.gap);
    const pad = ['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
    pad.forEach((k, i) => put(k, V(k), (n) => n.layout?.padding[i]));
  }
  const dir = pAuto?.mode;
  // 부모 오토 레이아웃 안의 크기 방식 (FIXED · FILL · HUG). 변형마다 부모 방향이 다를 수 있다
  const sizingCss = (n: Layer, p: Layer | undefined, key: 'flex' | 'alignSelf' | 'minW' | 'minH' | 'shrink') => {
    const d = p?.layout?.mode;
    if (!d) return undefined;
    const [w, h] = n.sizing || ['FIXED', 'FIXED'];
    const mainS = d === 'HORIZONTAL' ? w : h;
    const crossS = d === 'HORIZONTAL' ? h : w;
    if (key === 'flex') return mainS === 'FILL' ? '1 1 0' : undefined;
    if (key === 'minW') return mainS === 'FILL' && d === 'HORIZONTAL' ? '0' : undefined;
    if (key === 'minH') return mainS === 'FILL' && d === 'VERTICAL' ? '0' : undefined;
    if (key === 'alignSelf') return crossS === 'FILL' ? 'stretch' : undefined;
    return mainS === 'FIXED' ? '0' : undefined;
  };
  if (dir || parent.some((p) => p?.layout)) {
    each('flex', (n, p) => sizingCss(n, p, 'flex'));
    each('alignSelf', (n, p) => sizingCss(n, p, 'alignSelf'));
    each('flexShrink', (n, p) => sizingCss(n, p, 'shrink'));
    each('minWidth', (n, p) => sizingCss(n, p, 'minW'));
    each('minHeight', (n, p) => sizingCss(n, p, 'minH'));
  }
  // 고정 크기: 그 축이 FIXED인 변형의 값만
  const fixed = (n: Layer, idx: 0 | 1) => (n.sizing || ['FIXED', 'FIXED'])[idx] === 'FIXED' && (isRoot || n.type !== 'TEXT');
  if (!(isRoot && ctx.skipRoot?.width)) put('width', (n) => (fixed(n, 0) ? n.variables?.width : undefined), (n) => (fixed(n, 0) ? n.size[0] : undefined));
  if (!(isRoot && ctx.skipRoot?.height)) put('height', (n) => (fixed(n, 1) ? n.variables?.height : undefined), (n) => (fixed(n, 1) ? n.size[1] : undefined));
  put('minWidth', V('minWidth'), (n) => n.minMaxWidth?.[0] ?? undefined);
  put('minHeight', V('minHeight'), (n) => n.minMaxHeight?.[0] ?? undefined);
  if (typeof base.radius === 'number' || base.variables?.cornerRadius) put('borderRadius', V('cornerRadius'), (n) => (typeof n.radius === 'number' ? n.radius : undefined));
  const solid = (L?: Layer['fills']) => (L || []).find((p) => p.type === 'SOLID' && p.visible !== false);
  const fillProp = base.type === 'TEXT' || base.type === 'VECTOR' ? 'color' : 'background';
  const fe = unify(ctx, tokVals((n) => solid(n.fills)?.variable), tokExpr(ctx), tokLit);
  if (fe) out.push([fillProp, fe]);
  else if (solid(base.fills)) out.push([fillProp, `${q(solid(base.fills)!.color)} /* 토큰 없음 */`]);
  const shadows: string[] = [];
  const se = unify(ctx, tokVals((n) => solid(n.strokes)?.variable), tokExpr(ctx), tokLit);
  if (se || solid(base.strokes)) {
    const color = se || `${q(solid(base.strokes)!.color)} /* 토큰 없음 */`;
    // 토큰이 없는 두께는 단위를 붙인 글자로 (템플릿 안에 숫자만 들어가면 CSS가 무시한다)
    const we = unify(ctx, tokVals(V('strokeWeight')), tokExpr(ctx), tokLit) || `${q(`${typeof base.strokeWeight === 'number' ? base.strokeWeight : 1}px`)} /* Figma 값 · 토큰 없음 */`;
    const zero = base.size[0] === 0 || base.size[1] === 0;
    if (Array.isArray(base.strokeWeight) && !zero) {
      // 변마다 다른 두께(예: 아래만 2 · 위 · 오른쪽만 1): Figma처럼 테두리로 (너비에 포함)
      const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
      // 토큰이 있는 변은 tok(), 없는 변은 그 값(0이면 "0") — 식으로 묶어 템플릿에 넣는다
      const parts = sides.map((side, i) => {
        const vals = nodes.map((n) => {
          if (!n) return undefined;
          const vr = n.variables?.[`stroke${side}Weight`];
          if (vr) return tokOf(vr);
          const w = Array.isArray(n.strokeWeight) ? n.strokeWeight[i] : (n.strokeWeight ?? 0);
          return w ? `${w}px` : NONE;
        });
        const e = unify(ctx, vals, (inner) => `tok(${inner})`, (v) => (v === NONE ? q('0') : /px$/.test(v) ? q(v) : `tok(${q(v)})`));
        return e ? `\${${e}}` : '0';
      });
      if (parts.some((x) => x.includes('px'))) ctx.notes.push(`테두리 두께 일부가 토큰 없이 값으로 들어감: ${base.name}`);
      out.push(['boxSizing', q('border-box')], ['borderStyle', q('solid')], ['borderColor', color], ['borderWidth', `\`${parts.join(' ')}\``]);
    } else if (zero) {
      // 두께 0인 선: 선 방향의 테두리 하나 (변형마다 방향 · 점선이 바뀌면 속성으로)
      const side = unify(ctx, nodes.map((n) => (n ? (n.size[0] === 0 ? 'borderLeft' : 'borderTop') : undefined)), (i) => i, (v) => q(v))!;
      const dash = unify(ctx, nodes.map((n) => (n ? (n.dash?.length ? 'dashed' : 'solid') : undefined)), (i) => i, (v) => q(v))!;
      out.push([side.startsWith('"') ? JSON.parse(side) : `[${side}]`, `\`\${${we}} \${${dash}} \${${color}}\``]);
    } else if (nodes.every((n) => !n || n.dash?.length)) {
      // 점선 테두리(예: FileDropzone · ImageAddButton dash 4·4): 그림자로는 점선을 못 그리므로 점선 바깥선으로 (안쪽 선은 두께만큼 안으로)
      const off = unify(ctx, nodes.map((n) => (n ? (n.strokeAlign === 'INSIDE' ? 'in' : n.strokeAlign === 'CENTER' ? 'mid' : 'out') : undefined)), (i) => i, (v) => q(v))!;
      out.push(['outline', `\`\${${we}} dashed \${${color}}\``]);
      out.push(['outlineOffset', off === '"in"' ? `\`calc(-1 * \${${we}})\`` : off === '"mid"' ? `\`calc(\${${we}} / -2)\`` : q('0')]);
    } else {
      // 안쪽 선은 inset, 바깥 선(OUTSIDE)은 바깥 그림자
      const ins = unify(ctx, nodes.map((n) => (n ? (n.strokeAlign === 'OUTSIDE' ? '' : 'inset ') : undefined)), (i) => i, (v) => q(v))!;
      shadows.push(ins === '"inset "' ? `inset 0 0 0 \${${we}} \${${color}}` : ins === '""' ? `0 0 0 \${${we}} \${${color}}` : `\${${ins}}0 0 0 \${${we}} \${${color}}`);
    }
  }
  // 그림자 효과: 같은 값의 그림자 토큰 (컴포넌트 토큰 우선)
  for (const fx of (base.effects || []).filter((x) => x.visible !== false && (x.type === 'DROP_SHADOW' || x.type === 'INNER_SHADOW'))) {
    const val = `${fx.offset[0]}px ${fx.offset[1]}px ${fx.radius}px ${fx.spread || 0}px ${fx.color.toUpperCase()}`;
    const names = SHADOWS.get(val) || [];
    const t = names.find((n) => n.startsWith(`--${ctx.key}-`)) || names.find((n) => n.startsWith('--shadow-')) || names[0];
    const pre = fx.type === 'INNER_SHADOW' ? 'inset ' : '';
    if (t) shadows.push(`${pre}\${tok(${q(t.slice(2))})}`);
    else {
      shadows.push(`${pre}${val}`);
      ctx.notes.push(`그림자 토큰이 없어 값으로 둠: ${val}`);
    }
  }
  if (shadows.length) out.push(['boxShadow', `\`${shadows.join(', ')}\``]);
  if (base.opacity !== undefined) out.push(['opacity', String(base.opacity)]);
  if (base.clips) out.push(['overflow', q('hidden')]);
  if (base.type === 'TEXT') {
    // 같은 자리에 글자 스타일이 없는 변형도 있다 (그 변형에선 undefined → 펼치지 않음)
    // 'label/14/tabular/600'처럼 tabular가 든 스타일은 숫자 고정폭: 글자 토큰은 tabular를 뺀 이름
    const styleName = (t: string) => `font-${kebab(t.replace(/\/tabular\//, '/').replace(/\//g, '-'))}`;
    if (nodes.some((n) => /\/tabular\//.test(n?.styles?.text || ''))) out.push(['fontVariantNumeric', q('tabular-nums')]);
    const te = unify(ctx, fillNone(nodes.map((n) => (n?.styles?.text ? styleName(n.styles.text) : undefined))), (inner) => `textStyle(${inner})`, (v) => (v === NONE ? 'undefined' : `textStyle(${q(v)})`));
    if (te) out.push(['', te.startsWith('textStyle(') && !te.includes('?') ? `...${te}` : `...(${te})`]);
    out.push(['whiteSpace', q(base.text?.autoResize === 'WIDTH_AND_HEIGHT' ? 'nowrap' : 'normal')]);
    const ta = unify(ctx, nodes.map((n) => (n?.text?.align?.[0] ? ({ LEFT: 'left', CENTER: 'center', RIGHT: 'right', JUSTIFIED: 'justify' } as Record<string, string>)[n.text.align[0]] : undefined)), (i) => i, (v) => q(v));
    if (ta && ta !== '"left"') out.push(['textAlign', ta]);
  }
  if ((base.children || []).some((c) => c.position)) out.push(['position', q('relative')]);
  // Figma는 레이어 순서대로 쌓는다. 앞 형제가 절대 위치(예: Callout 배경)면 흐름 안 레이어도 위치를 줘서 그 위에 오게
  const pb0 = parent.find(Boolean);
  if (!base.position && pb0?.layout) {
    const sibs = pb0.children || [];
    const at = sibs.findIndex((x) => x.name === base.name);
    if (at > 0 && sibs.slice(0, at).some((x) => x.position)) out.push(['position', q('relative')]);
  }
  if (base.position && parent.find(Boolean) && (!pAuto || true)) {
    out.push(['position', q('absolute')]);
    const [h, v] = base.constraints || ['MIN', 'MIN'];
    const pb = parent.find(Boolean)!;
    const right = pb.size[0] - base.position[0] - base.size[0], bottom = pb.size[1] - base.position[1] - base.size[1];
    // STRETCH: 양쪽에 붙여 부모와 함께 늘어난다
    if (h === 'STRETCH') out.push(['left', num(base.position[0])], ['right', num(right)]);
    else out.push([h === 'MAX' ? 'right' : 'left', num(h === 'MAX' ? right : base.position[0])]);
    if (v === 'STRETCH') out.push(['top', num(base.position[1])], ['bottom', num(bottom)]);
    else out.push([v === 'MAX' ? 'bottom' : 'top', num(v === 'MAX' ? bottom : base.position[1])]);
  }
  return out;
}

/** 같은 키는 마지막 값만 (예: flexShrink) */
const styleText = (s: [string, Expr][], extra = '') => {
  const seen = new Map<string, Expr>();
  const spread: Expr[] = [];
  for (const [k, v] of s) (k ? seen.set(k, v) : spread.push(v));
  return `{{ ${[...[...seen].map(([k, v]) => `${k}: ${v}`), ...spread, ...(extra ? [extra] : [])].join(', ')} }}`;
};

/** 레이어가 어떤 변형에만 있으면 그 조건 (속성 하나로 갈릴 때) */
function presence(ctx: Ctx, nodes: (Layer | undefined)[]): Expr | null {
  const has = nodes.map((n) => !!n && n.visible !== false);
  if (has.every(Boolean)) return null;
  for (const p of ctx.vprops) {
    const yes = new Set<string>(), no = new Set<string>();
    ctx.variants.forEach((v, i) => (has[i] ? yes : no).add(String(v.props[p.name])));
    if ([...yes].every((x) => !no.has(x))) {
      const id = p.id === ctx.stateId && ctx.look ? p.id : p.id;
      return yes.size === 1 ? `${id} === ${q([...yes][0])}` : `${q([...yes])}.includes(${id})`;
    }
  }
  // 속성 두 개 조합으로 갈리는지 (예: type=dot 또는 type=notification이면서 indicator=dot)
  const P = ctx.vprops;
  for (let a = 0; a < P.length; a++) for (let b = 0; b < P.length; b++) {
    if (a === b) continue;
    const yes = new Map<string, Set<string>>(), no = new Map<string, Set<string>>();
    ctx.variants.forEach((v, i) => { const m = has[i] ? yes : no; const k = String(v.props[P[a].name]); m.set(k, (m.get(k) || new Set()).add(String(v.props[P[b].name]))); });
    if ([...yes].some(([k, vs]) => [...vs].some((x) => no.get(k)?.has(x)))) continue;
    const parts = [...yes].map(([k, vs]) => (no.has(k) ? `(${P[a].id} === ${q(k)} && ${vs.size === 1 ? `${P[b].id} === ${q([...vs][0])}` : `${q([...vs])}.includes(${P[b].id})`})` : `${P[a].id} === ${q(k)}`));
    return parts.join(' || ');
  }
  ctx.notes.push(`어떤 변형에서만 보이는 레이어: ${nodes.find(Boolean)?.name} (속성 두 개로도 갈리지 않아 늘 그림)`);
  return null;
}

/** 재사용 컴포넌트 · 아이콘에 붙일 자리 스타일 (부모 안에서 늘이기 · 절대 위치) */
const PLACE = new Set(['flex', 'alignSelf', 'flexShrink', 'position', 'left', 'right', 'top', 'bottom']);
function placeStyle(ctx: Ctx, nodes: (Layer | undefined)[], parent: (Layer | undefined)[], extra: string[] = []): string | null {
  if (!parent.some(Boolean)) return null;
  const notes = ctx.notes.length;
  const s = styleOf(ctx, nodes, parent, false).filter(([k]) => PLACE.has(k) || extra.includes(k));
  ctx.notes.length = notes; // 컴포넌트 안쪽 값 메모는 버린다 (그 컴포넌트가 정한다)
  return s.length ? styleText(s) : null;
}

function el(ctx: Ctx, maps: Map<string, Layer>[], path: string, indent: string, isRoot = false, parentPath?: string): string {
  const nodes = maps.map((m) => m.get(path));
  const base = nodes.find((n) => n && n.visible !== false) || nodes.find(Boolean)!;
  const parent = parentPath !== undefined ? maps.map((m) => m.get(parentPath)) : [];
  // 켜기/끄기 속성으로 보이는 레이어
  const vis = base.propRefs?.visible;
  // 켜기/끄기 속성과 변형 조건을 함께 (예: showClear이면서 입력 중일 때만)
  const boolCond: Expr | null = vis && ctx.bools.has(vis) ? ctx.bools.get(vis)! : null;
  let cond: Expr | null = boolCond;
  if (!isRoot) {
    const visible = nodes.map((n) => (n && (n.visible !== false || (boolCond && n.propRefs?.visible === vis)) ? n : undefined));
    if (!boolCond && nodes.every((n) => !n || n.visible === false)) return '';
    const before = ctx.notes.length;
    const pc = presence(ctx, boolCond ? visible : nodes);
    if (pc) cond = cond ? `${cond} && (${pc})` : pc;
    else if (boolCond) ctx.notes.length = before; // 켜기/끄기 속성이 있으면 그것으로 충분
  }
  const wrap = (s: string) => (cond ? `${indent}{${cond} ? (\n${s}\n${indent}) : null}` : s);
  const part = `data-part=${q(isRoot ? 'root' : base.name)}`;
  const main = base.main;
  // 포커스 링
  if (/focus ?ring/i.test(base.name) || main?.name === '_FocusRing') {
    ctx.imports.add('FocusRing');
    const r = unify(ctx, nodes.map((n) => (n?.variables?.cornerRadius ? tokOf(n.variables.cornerRadius) : undefined)), tokExpr(ctx), tokLit) || "tok('focus-ring-radius')";
    return wrap(`${indent}<FocusRing radius={${r}} />`);
  }
  // 아이콘 (아이콘 자리 안의 아이콘 포함)
  const iconOf = (n?: Layer): Layer | undefined => (n?.main?.name && ICON.has(n.main.name) ? n : n?.children?.map(iconOf).find(Boolean));
  if (main && (main.set?.name === 'IconSlot' || ICON.has(main.name))) {
    ctx.imports.add('Icon');
    const icon = nodes.map(iconOf);
    const name = unify(ctx, icon.map((n) => (n?.main ? ICON.get(n.main.name) : undefined)), (inner) => inner, (v) => q(v)) || q('line/search');
    const size = unify(ctx, nodes.map((n) => (n?.variables?.width ? tokOf(n.variables.width) : undefined)), tokExpr(ctx), tokLit) || num(base.size[0]);
    const vec = (n?: Layer): Layer | undefined => (n?.type === 'VECTOR' ? n : n?.children?.map(vec).find(Boolean));
    const color = unify(ctx, nodes.map((n) => vec(n)?.fills?.[0]?.variable).map((v) => (v ? tokOf(v) : undefined)), tokExpr(ctx), tokLit);
    const place = placeStyle(ctx, nodes, parent);
    return wrap(`${indent}<span ${part} style={{ display: 'flex'${color ? `, color: ${color}` : ''}${place ? `, ${place.slice(3, -3)}` : ''} }}>\n${indent}  <Icon name={${name}} size={${size}} />\n${indent}</span>`);
  }
  // 슬롯 안의 항목 인스턴스 → 같은 파일의 작은 컴포넌트 (항목마다 글자 · 켜기/끄기를 속성으로)
  if (ctx.inSlot && main && !isRoot && !REUSE[main.set?.name?.trim() || '']) {
    const sub = subComponent(ctx, main.set?.name || main.name);
    const attrs: string[] = [];
    const parse = (n?: Layer) => (n?.main ? Object.fromEntries(String(n.main.name).split(',').map((x) => x.split('=').map((y) => y.trim())).filter((x) => x.length === 2)) : undefined);
    for (const k of sub.vkeys) {
      const e = unify(ctx, nodes.map((n) => parse(n)?.[k]), (i) => i, (v) => q(v));
      if (e) attrs.push(e.startsWith('"') ? `${camel(k)}=${e}` : `${camel(k)}={${e}}`);
    }
    const within = (n: Layer | undefined, f: (x: Layer) => boolean): Layer | undefined => (n && f(n) ? n : n?.children?.map((c) => within(c, f)).find(Boolean));
    for (const [ref, id] of sub.texts) {
      const e = unify(ctx, nodes.map((n) => (n ? within(n, (x) => x.propRefs?.characters === ref)?.text?.characters : undefined)), (i) => i, (v) => q(v));
      if (e) attrs.push(`${id}=${e.startsWith('"') ? e : `{${e}}`}`);
    }
    for (const [ref, id] of sub.bools) {
      const e = unify(ctx, nodes.map((n) => (n ? String(!!within(n, (x) => x.propRefs?.visible === ref && x.visible !== false)) : undefined)), (i) => i, (v) => v);
      if (e) attrs.push(e === 'true' ? id : `${id}={${e}}`);
    }
    const extra = [...(sub.sizeAtUse?.width ? ['width'] : []), ...(sub.sizeAtUse?.height ? ['height'] : [])];
    const place = placeStyle(ctx, nodes, parent, extra);
    if (place) attrs.push(`style=${place}`);
    return wrap(`${indent}<${sub.name} ${part}${attrs.length ? ' ' + attrs.join(' ') : ''} />`);
  }
  // 우리 컴포넌트 재사용 (Figma 변형 이름 → 속성)
  const reuse = main?.set?.name ? REUSE[main.set.name.trim()] : undefined;
  if (reuse && !isRoot) {
    ctx.reuse.set(reuse.name, reuse.from);
    // 변형 이름(type=iconPlain, size=small …) → 속성. 바깥 변형마다 다르면 묶는다
    const parse = (n?: Layer) => (n?.main ? Object.fromEntries(String(n.main.name).split(',').map((x) => x.split('=').map((y) => y.trim())).filter((x) => x.length === 2)) : undefined);
    const per = nodes.map(parse);
    const keys = [...new Set(per.flatMap((p) => (p ? Object.keys(p) : [])))];
    const attrs = keys.map((k) => {
      const e = unify(ctx, per.map((p) => p?.[k]), (inner) => inner, (v) => q(v))!;
      return e.startsWith('"') ? `${k}=${e}` : `${k}={${e}}`;
    });
    const find = (n: Layer | undefined, f: (x: Layer) => boolean): Layer | undefined => (n && f(n) ? n : n?.children?.map((c) => find(c, f)).find(Boolean));
    const text = find(base, (x) => x.type === 'TEXT')?.text?.characters;
    if (text && reuse.text) attrs.push(`${reuse.text}=${q(text)}`);
    // 안에 든 아이콘 (Button의 아이콘 교체)
    const icon = find(base, (x) => !!x.main && ICON.has(x.main.name));
    if (icon && reuse.name === 'Button') attrs.push(`${/icon/i.test(String(per.find(Boolean)?.type)) ? 'icon' : 'leadingIcon'}=${q(ICON.get(icon.main!.name))}`);
    const place = placeStyle(ctx, nodes, parent);
    if (place) attrs.push(`style=${place}`);
    return wrap(`${indent}<${reuse.name} ${part} ${attrs.join(' ')} />`);
  }
  const style = styleText(styleOf(ctx, nodes, parent, isRoot), isRoot ? '...style' : '');
  if (base.type === 'TEXT') {
    const ref = base.propRefs?.characters;
    const content = ref && ctx.texts.has(ref) ? `{${ctx.texts.get(ref)}}` : `{${unify(ctx, nodes.map((n) => n?.text?.characters), (i) => i, (v) => q(v))}}`;
    return wrap(`${indent}<span ${part} style=${style}>${content}</span>`);
  }
  // 자식: 모든 변형의 자식을 합친다 (체크 표시처럼 어떤 변형에만 있는 레이어도 조건으로 그린다)
  const childPaths: string[] = [];
  // 새로 나온 자식은 그 변형에서 바로 앞 형제 뒤에 끼운다 (순서 유지)
  for (const m of maps) {
    let prev = -1;
    for (const p of m.keys()) {
      if (!p.startsWith(path + SEP) || p.slice(path.length + 1).includes(SEP)) continue;
      let at = childPaths.indexOf(p);
      if (at < 0) { at = prev + 1; childPaths.splice(at, 0, p); }
      prev = at;
    }
  }
  const slot = base.type === 'SLOT' || !!base.propRefs?.slotContentId;
  const wasIn = ctx.inSlot;
  if (slot) ctx.inSlot = true;
  const kids = childPaths.map((p) => el(ctx, maps, p, indent + (slot ? '    ' : '  '), false, path)).filter(Boolean);
  ctx.inSlot = wasIn;
  if (slot) {
    // 슬롯: 넣은 내용(children)을 그리고, 없으면 Figma 예시를 그린다
    ctx.slot = true;
    const ref = base.propRefs?.slotContentId;
    const slotProp = ctx.multiSlot && ref ? camel(ref.replace(/#[^#]*$/, '')) : 'children';
    ctx.slotNames.add(slotProp);
    const sample = kids.length ? `(\n${indent}    <>\n${kids.join('\n')}\n${indent}    </>\n${indent}  )` : 'null';
    return wrap(`${indent}<div ${part} style=${style}>\n${indent}  {${slotProp} ?? ${sample}}\n${indent}</div>`);
  }
  const attrs = isRoot ? `className={className} ${part}${ctx.look ? ' {...it.pointer}' : ''} {...rest}` : part;
  if (!kids.length) return wrap(`${indent}<div ${attrs} style=${style} />`);
  return wrap(`${indent}<div ${attrs} style=${style}>\n${kids.join('\n')}\n${indent}</div>`);
}

/** 슬롯에 넣는 항목(인스턴스)을 같은 파일의 작은 컴포넌트로. 이 컴포넌트 안의 같은 항목 인스턴스를 모두 모아 모양을 합친다 */
function subComponent(ctx: Ctx, setName: string) {
  const got = ctx.subs.get(setName);
  if (got) return got;
  const last = setName.split('/').pop()!.trim();
  let name = camel(last).replace(/^./, (x) => x.toUpperCase());
  if (name === ctx.key || new Set([...ctx.subs.values()].map((x) => x.name)).has(name)) name += 'Item';
  const inst = ctx.all.filter((n) => n.type === 'INSTANCE' && (n.main?.set?.name || n.main?.name) === setName);
  const parse = (n: Layer) => Object.fromEntries(String(n.main?.name || '').split(',').map((x) => x.split('=').map((y) => y.trim())).filter((x) => x.length === 2)) as Record<string, string>;
  const vkeys = [...new Set(inst.flatMap((n) => Object.keys(parse(n))))];
  const texts = new Map<string, string>(), bools = new Map<string, string>();
  const walk = (n: Layer) => {
    if (n.propRefs?.characters) texts.set(n.propRefs.characters, camel(n.propRefs.characters.replace(/#[^#]*$/, '')));
    if (n.propRefs?.visible) bools.set(n.propRefs.visible, camel(n.propRefs.visible.replace(/#[^#]*$/, '')));
    (n.children || []).forEach(walk);
  };
  inst.forEach(walk);
  const entry: { name: string; code: string; texts: Map<string, string>; bools: Map<string, string>; vkeys: string[]; sizeAtUse?: { width: boolean; height: boolean } } = { name, code: '', texts, bools, vkeys };
  ctx.subs.set(setName, entry);
  const vprops = vkeys.map((k) => ({ name: k, id: camel(k), options: [...new Set(inst.map((n) => parse(n)[k]).filter(Boolean))] }));
  const sctx: Ctx = { ...ctx, variants: inst.map((l, i) => ({ nodeId: l.id || String(i), key: '', props: parse(l), layer: l })), vprops, stateId: null, look: null, bools, texts, inSlot: false, slot: false, slotNames: new Set(), multiSlot: false, needsKebab: false };
  const differs = (i: 0 | 1) => new Set(inst.filter((l) => (l.sizing || ['FIXED', 'FIXED'])[i] === 'FIXED').map((l) => l.variables?.[i ? 'height' : 'width'] || l.size[i])).size > 1;
  sctx.skipRoot = { width: differs(0), height: differs(1) };
  entry.sizeAtUse = sctx.skipRoot;
  const maps = inst.map((l) => pathMap(l));
  const jsx = el(sctx, maps, '', '    ', true);
  if (sctx.needsKebab) ctx.needsKebab = true;
  const props = [
    ...vprops.map((p) => ({ id: p.id, type: p.options.map(q).join(' | ') || 'string', def: q(p.options[0] ?? '') })),
    ...[...texts].map(([ref, id]) => {
      const n = inst.map((l) => (function f(x: Layer): Layer | undefined { return x.propRefs?.characters === ref ? x : x.children?.map(f).find(Boolean); })(l)).find(Boolean);
      return { id, type: 'string', def: q(n?.text?.characters ?? '') };
    }),
    // 켜기/끄기 기본값: 항목 대부분에서 보이면 true
    ...[...bools].map(([ref, id]) => {
      const on = inst.filter((l) => (function f(x: Layer): boolean { return (x.propRefs?.visible === ref && x.visible !== false) || !!x.children?.some(f); })(l)).length;
      return { id, type: 'boolean', def: String(on * 2 > inst.length) };
    }),
  ];
  entry.code = [
    `/** ${setName} (슬롯에 넣는 항목) */`,
    `export interface ${name}Props extends Omit<HTMLAttributes<HTMLDivElement>, 'style'> {`,
    ...props.map((p) => `  ${p.id}?: ${p.type};`),
    `  className?: string;`,
    `  style?: CSSProperties;`,
    `}`,
    '',
    `export function ${name}({ ${[...props.map((p) => `${p.id} = ${p.def}`), 'className', 'style', '...rest'].join(', ')} }: ${name}Props) {`,
    `  return (`,
    jsx,
    `  );`,
    `}`,
    '',
  ].join('\n');
  return entry;
}

/** Figma 레이어로 React 코드 만들기. 레이어가 없으면 null */
export function codeFromFigma(name: string, c: ComponentData): { code: string; notes: string[] } | null {
  const variants = c.variants.filter((v) => v.layer);
  if (!variants.length) return null;
  ALIAS = new Map((c.tokens || []).filter((t) => t.alias).map((t) => [t.figma, t.alias!]));
  MISSING = new Set();
  const vprops = c.props.filter((p) => p.type === 'variant').map((p) => ({ name: p.name, id: camel(p.name), options: p.options || [] }));
  const stateP = vprops.find((p) => p.name === 'state');
  const interactive = !!stateP?.options.some((o) => /hover|pressed/.test(o));
  const ctx: Ctx = {
    variants,
    vprops,
    stateId: stateP?.id || null,
    look: interactive ? 'look' : null,
    bools: new Map(c.props.filter((p) => p.type === 'boolean').map((p) => [p.figmaName, camel(p.name)])),
    texts: new Map(c.props.filter((p) => p.type === 'text').map((p) => [p.figmaName, camel(p.name)])),
    imports: new Set(['tok', 'tokState', 'textStyle']),
    reuse: new Map(),
    notes: [],
    needsKebab: false,
    key: c.key,
    slot: false,
    slotNames: new Set(),
    multiSlot: c.props.filter((p) => p.type === 'slot').length > 1,
    inSlot: false,
    subs: new Map(),
    all: [],
  };
  const collect = (n: Layer) => { ctx.all.push(n); (n.children || []).forEach(collect); };
  variants.forEach((v) => collect(v.layer!));
  const def = Object.fromEntries(c.props.filter((p) => p.type === 'variant').map((p) => [p.name, String(p.default)]));
  const order = [...variants].sort((a, b) => Number(Object.entries(def).every(([k, v]) => b.props[k] === v)) - Number(Object.entries(def).every(([k, v]) => a.props[k] === v)));
  ctx.variants = order;
  const maps = order.map((v) => pathMap(v.layer!));
  const jsx = el(ctx, maps, '', '    ', true);
  if (ctx.look) ctx.imports.add('useInteraction');
  const subCode = [...ctx.subs.values()].map((x) => x.code).join('\n');
  const used = [...ctx.imports].filter((x) => x === 'useInteraction' || new RegExp(`\\b${x}\\(|<${x}\\b`).test(jsx + subCode));
  const allProps = c.props.filter((p) => p.type !== 'instance' && p.type !== 'slot');
  const iface = allProps.map((p) => `  ${camel(p.name)}?: ${p.type === 'variant' ? (p.options || []).map(q).join(' | ') : p.type === 'boolean' ? 'boolean' : 'string'};`);
  const defaults = allProps.map((p) => `${camel(p.name)} = ${q(p.type === 'boolean' ? p.default === true || p.default === 'true' : p.default ?? '')}`);
  const meta = Object.fromEntries(c.props.filter((p) => p.type === 'text').map((p) => [camel(p.name), String(p.default ?? '')]));
  const lines = [
    `// ${name}: ${(c.description || c.name).split('\n')[0].slice(0, 120)}`,
    `// Figma: ${c.figma?.url || c.name} · 변형 ${c.variants.length}개 · 포털이 Figma 레이어로 만든 첫 코드입니다 (동작은 채팅이나 직접 더하세요)`,
    `import type { CSSProperties, HTMLAttributes${ctx.slot ? ', ReactNode' : ''} } from 'react';`,
    `import { ${used.join(', ')} } from '../shared';`,
    ...[...ctx.reuse].map(([n, f]) => `import { ${n} } from '${f}';`),
    '',
    `export interface ${name}Props extends Omit<HTMLAttributes<HTMLDivElement>, ${['style', ...ctx.slotNames].map((n) => q(n).replace(/"/g, "'")).join(' | ')}> {`,
    ...iface,
    ...[...ctx.slotNames].flatMap((n) => [`  /** ${n === 'children' ? '슬롯' : `${n} 슬롯`} 내용 (없으면 Figma 예시) */`, `  ${n}?: ReactNode;`]),
    `  className?: string;`,
    `  style?: CSSProperties;`,
    `}`,
    '',
    ...(subCode ? [subCode] : []),
    ...(ctx.needsKebab ? ["const kebab = (v: string) => v.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();", ''] : []),
    `export function ${name}({ ${[...defaults, ...ctx.slotNames, 'className', 'style', '...rest'].join(', ')} }: ${name}Props) {`,
    ...(ctx.look
      ? [
          `  const it = useInteraction();`,
          `  // state를 고정하지 않으면(default) 마우스 · 키보드로 상태를 그린다`,
          `  const look = ${ctx.stateId} !== 'default' ? ${ctx.stateId} : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';`,
        ]
      : []),
    `  return (`,
    jsx,
    `  );`,
    `}`,
    '',
    `${name}.meta = { texts: ${q(meta)} };`,
    '',
  ];
  let code = lines.join('\n');
  // 쓰지 않는 속성 이름은 _로 (타입 검사 경고 방지)
  for (const p of allProps) {
    const id = camel(p.name);
    const body = code.slice(code.indexOf('return ('));
    if (!new RegExp(`\\b${id}\\b`).test(body) && !(ctx.look && id === ctx.stateId)) code = code.replace(new RegExp(`(\\{ [^}]*?)\\b${id} = `), `$1${id}: _${id} = `);
  }
  if (MISSING.size) ctx.notes.push(`DS 토큰 파일에 없는 토큰: ${[...MISSING].slice(0, 4).join(' · ')}${MISSING.size > 4 ? ' …' : ''} (전달본에 추가 필요)`);
  return { code, notes: [...new Set(ctx.notes)] };
}
