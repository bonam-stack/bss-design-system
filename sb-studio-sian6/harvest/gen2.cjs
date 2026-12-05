// 포털 v2 React 컴포넌트(v2/src/ds/components)를 실제로 그려(renderToStaticMarkup) 나온 인라인 스타일을
// 클래스 CSS로 옮긴다. 손으로 옮겨 적지 않으므로 값은 React 컴포넌트와 같다.
// 조합(props) 하나하나를 그려 부품(요소)마다 속성 값을 모으고, 값이 어느 props(차원)에 따라 바뀌는지 찾아
// 가장 적은 차원으로 묶은 규칙을 낸다.
//   class 차원(size · appearance 등)  → 뿌리 요소의 modifier 클래스 (ds-<컴포넌트>--<값>)
//   동적 차원(상태 · 선택 · 값 있음)   → CSS 의사 클래스 · 속성 선택자 (:hover · :disabled · [aria-selected] · :has(input:checked) …)
// React가 상태에 따라 그리거나 안 그리는 부품(체크 표시 · 지우기 버튼 · 자리표시 글 · 포커스 링)은
// 정적 HTML에서는 늘 두고, 그 상태가 아닐 때 display:none으로 숨긴다(이것만 React와 방식이 다름).
const D = require('./out/ds.cjs');
const fs = require('fs');

// ---------- React 정적 마크업 → 나무 ----------
const VOID = new Set(['input', 'br', 'img', 'hr', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr']);
function parse(html) {
  const root = { tag: '#root', attrs: {}, kids: [] };
  const st = [root];
  const re = /<!--[\s\S]*?-->|<\/([a-zA-Z0-9-]+)\s*>|<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s=>\/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(html))) {
    if (m[1]) { st.pop(); continue; }
    if (m[2]) {
      const attrs = {};
      (m[3] || '').replace(/([^\s=]+)(?:="([^"]*)")?/g, (_, k, v) => { attrs[k] = v === undefined ? '' : v.replace(/&quot;/g, '"').replace(/&amp;/g, '&'); });
      const n = { tag: m[2].toLowerCase(), attrs, kids: [], parent: st[st.length - 1] };
      st[st.length - 1].kids.push(n);
      if (!m[4] && !VOID.has(n.tag)) st.push(n);
      continue;
    }
    if (m[5]) st[st.length - 1].kids.push({ text: m[5], parent: st[st.length - 1] });
  }
  return root.kids.find(k => k.tag);
}
const esc = v => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function ser(n) {
  if (n.text !== undefined) return n.text;
  const a = Object.entries(n.attrs).map(([k, v]) => v === '' && k !== 'value' && k !== 'class' ? ` ${k}=""` : ` ${k}="${esc(v)}"`).join('');
  if (VOID.has(n.tag)) return `<${n.tag}${a}/>`;
  return `<${n.tag}${a}>${n.kids.map(ser).join('')}</${n.tag}>`;
}
const els = n => n.kids.filter(k => k.tag);
function decls(s) {
  const o = {};
  if (!s) return o;
  let depth = 0, cur = '';
  const parts = [];
  for (const ch of s) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  for (const p of parts) {
    const i = p.indexOf(':');
    if (i < 0) continue;
    o[p.slice(0, i).trim()] = p.slice(i + 1).trim();
  }
  return o;
}
const dsCls = n => { const L = (n.attrs.class || '').split(/\s+/).filter(c => /^ds-[a-z0-9-]+(__[a-zA-Z0-9-]+)?$/.test(c) && !c.includes('--')); return L.find(c => c !== 'ds-button__root') || L[0]; };
function nameOf(n) {
  // 선택자가 이웃 부품을 함께 잡지 않도록: 클래스 > data-part > role > (aria-hidden · 맨 태그는 클래스 · data-part 없는 것만)
  if (n.attrs['data-part']) return `${n.tag}[data-part="${n.attrs['data-part']}"]`;
  const c = dsCls(n);
  if (c) return '.' + c;
  if (n.attrs.role) return `${n.tag}[role="${n.attrs.role}"]`;
  if (n.tag === 'svg') return 'svg';
  if (n.attrs['aria-hidden'] === 'true') return `${n.tag}[aria-hidden="true"]:not([class]):not([data-part])`;
  // 폼 요소(input · textarea · select)는 부품마다 하나 · 쓰는 쪽이 id · name · class를 붙이므로 태그만으로
  if (n.tag === 'input' || n.tag === 'textarea' || n.tag === 'select') return n.tag;
  return `${n.tag}:not([class]):not([data-part]):not([role]):not([aria-hidden])`;
}
// 부품 목록: key = 뿌리에서 내려가는 경로(뿌리 ROOT). svg 안은 내려가지 않음(아이콘 그림)
const BTN_OWN = new Set(['position', 'display', 'align-items', 'justify-content', 'flex-shrink', 'margin', 'padding', 'border', 'outline', 'font', 'cursor', '-webkit-tap-highlight-color', 'height', 'min-width', 'gap', 'border-radius', 'background', 'box-shadow', 'color', 'width', 'min-height']);
function harvest(rootNode, skip, keepOwn) {
  const out = [];
  function go(n, key) {
    let d = decls(n.attrs.style);
    if (n.tag === 'svg') { if (n.attrs.width) d.width = n.attrs.width; if (n.attrs.height) d.height = n.attrs.height; }
    const nested = n !== rootNode && /(^|\s)ds-button__root(\s|$)/.test(n.attrs.class || '');
    if (nested) {
      // 안쪽 Button: 같은 props로 따로 그린 Button(기본 상태)과 다른 선언만 남김 = React에서 부모가 style로 덮은 것.
      // Button CSS도 정하는 속성을 덮은 것은 !important(React 인라인 style처럼 모든 상태에서 이김)
      const ref = btnRef(n.attrs.class || '');
      if (ref) d = Object.fromEntries(Object.entries(d).filter(([k, v]) => ref[k] !== v).map(([k, v]) => [k, k in ref ? v + ' !important' : v]));
      else d = Object.fromEntries(Object.entries(d).filter(([k, v]) => !BTN_OWN.has(k) || (keepOwn && keepOwn.includes(k)) || (k === 'position' && v !== 'relative')));
    }
    out.push({ key, d, n });
    if (n.tag === 'svg' || nested) return;
    const kids = els(n);
    const names = kids.map(nameOf);
    kids.forEach((k, i) => {
      if (skip && skip(k)) return;
      if (k.attrs['data-slot']) return;
      let nm = names[i];
      if (names.filter(x => x === nm).length > 1) nm += `:nth-child(${n.kids.filter(x => x.tag).indexOf(k) + 1})`;
      go(k, key + ' > ' + nm);
    });
  }
  go(rootNode, 'ROOT');
  return out;
}

// ---------- 묶기 ----------
function subsets(arr) {
  const r = [[]];
  for (const x of arr) { const n = r.length; for (let i = 0; i < n; i++) r.push(r[i].concat([x])); }
  return r.sort((a, b) => a.length - b.length);
}
const proj = (asg, S) => S.map(d => d + '=' + asg[d]).join('&');

// unit: { name, dims:[...], rows:[{asg, parts:[{key,d}]}], sel:(asgSubset)=>rootSelector, dyn:Set(dim names) }
function factor(unit) {
  const keys = [];
  const byKey = new Map();
  unit.rows.forEach(r => r.parts.forEach(p => { if (!byKey.has(p.key)) { byKey.set(p.key, []); keys.push(p.key); } byKey.get(p.key).push({ asg: r.asg, d: p.d }); }));
  const rules = new Map(); // ruleKey → {key, S, asg, decls: []}
  const add = (key, S, asg, prop, val) => {
    const rk = key + '|' + proj(asg, S);
    if (!rules.has(rk)) rules.set(rk, { key, S, asg: Object.fromEntries(S.map(d => [d, asg[d]])), decls: [] });
    rules.get(rk).decls.push([prop, val]);
  };
  const SUBS = subsets(unit.dims);
  const ALLV = Object.fromEntries((unit.struct || []).map(d => [d, new Set(unit.rows.map(r => r.asg[d])).size]));
  for (const key of keys) {
    const occ = byKey.get(key);
    // 구조 차원: 이 부품이 그 차원의 모든 값에 있지 않으면(예: DateField 시간 칸은 시간 모드에만) 선택자에 그 차원을 넣음
    const force = (unit.struct || []).filter(d => new Set(occ.map(o => o.asg[d])).size < ALLV[d]);
    const OK = s => force.every(d => s.includes(d));
    const props = [];
    occ.forEach(o => Object.keys(o.d).forEach(p => { if (!props.includes(p)) props.push(p); }));
    for (const prop of props) {
      let S = null;
      for (const s of SUBS) {
        if (!OK(s)) continue;
        const m = new Map(); let ok = true;
        for (const o of occ) { const k = proj(o.asg, s), v = o.d[prop] ?? null; if (m.has(k) && m.get(k) !== v) { ok = false; break; } m.set(k, v); }
        if (ok) { S = s; break; }
      }
      const seen = new Set();
      for (const o of occ) {
        const v = o.d[prop]; const k = proj(o.asg, S);
        if (seen.has(k)) continue; seen.add(k);
        if (v != null) add(key, S, o.asg, prop, v);
      }
    }
    // 있다 없다: 동적 차원에 따라 React가 그리지 않는 부품 → 그 조건에서 display:none
    const statics = unit.dims.filter(d => !unit.dyn.has(d));
    const present = new Set(occ.map(o => proj(o.asg, unit.dims)));
    const groups = new Set(occ.map(o => proj(o.asg, statics)));
    const missing = unit.rows.filter(r => groups.has(proj(r.asg, statics)) && !present.has(proj(r.asg, unit.dims)));
    if (missing.length) {
      const all = unit.rows.filter(r => groups.has(proj(r.asg, statics)));
      let S = null;
      for (const s of SUBS) {
        if (!OK(s)) continue;
        const m = new Map(); let ok = true;
        for (const r of all) { const k = proj(r.asg, s), v = present.has(proj(r.asg, unit.dims)) ? 1 : 0; if (m.has(k) && m.get(k) !== v) { ok = false; break; } m.set(k, v); }
        if (ok) { S = s; break; }
      }
      const seen = new Set();
      for (const r of missing) { const k = proj(r.asg, S); if (seen.has(k)) continue; seen.add(k); add(key, S, r.asg, 'display', 'none'); rules.get(key + '|' + k).presence = true; }
    }
  }
  return { keys, rules: [...rules.values()] };
}
const kebab = s => s.replace(/[A-Z]/g, c => '-' + c.toLowerCase());

// 규칙 → CSS 글. 부품 경로의 ROOT를 뿌리 선택자로 바꿈
function emit(unit, f, title) {
  const out = [`/* ── ${title} */`];
  const order = (a, b) => f.keys.indexOf(a.key) - f.keys.indexOf(b.key) || a.S.length - b.S.length || (a.presence ? 1 : 0) - (b.presence ? 1 : 0);
  const rs = f.rules.slice().sort(order);
  const merged = [];
  for (const r of rs) {
    const root = unit.sel(r.asg);
    const sel = r.key === 'ROOT' ? root : r.key.replace(/^ROOT/, root);
    const body = r.decls.map(([p, v]) => `${p}:${v}`).join(';');
    const m = merged.find(x => x.key === r.key && x.body === body && x.presence === !!r.presence && x.n === r.S.length);
    if (m) m.sels.push(sel); else merged.push({ key: r.key, body, sels: [sel], presence: !!r.presence, n: r.S.length });
  }
  for (const m of merged) out.push(`${m.sels.join(',\n')}{${m.body}}`);
  return out.join('\n');
}

// ---------- 컴포넌트 명세 ----------
let LAST='';
// 안쪽 Button: 정적 HTML에서는 React props를 modifier 클래스로 적어 Button CSS가 붙게 함 (부품 이름 → props)
const NEST = { clearButton: s => `icon-plain ${s}`, searchButton: s => `icon-plain ${s}`, resizeHandle: () => 'icon-plain medium', calendarButton: s => `icon-plain ${s}` };
// 안쪽 Button의 기준: modifier 클래스(type · appearance · size)로 따로 그린 Button 뿌리 선언
const BREF = {};
function btnRef(cls) {
  const m = [...cls.matchAll(/ds-button--([a-z-]+)/g)].map(x => x[1]); if (!m.length) return null;
  const k = m.join(' '); if (BREF[k]) return BREF[k];
  const type = m[0] === 'icon-plain' ? 'iconPlain' : m[0]; const rest = m.slice(1);
  const p = { type, label: 'L' }; if (type !== 'iconPlain') p.appearance = rest.shift(); if (type !== 'text') p.size = rest.shift();
  const t = parse(D.renderToStaticMarkup(D.h(D.Button, p)));
  return (BREF[k] = decls(t.attrs.style));
}
function nestOf(n, size) {
  const dp = n.attrs['data-part'], pc = (n.parent && n.parent.attrs && n.parent.attrs.class) || '', c = n.attrs.class || '';
  if (NEST[dp]) return NEST[dp](size);
  if (/ds-(modal|dialog|viewer-modal)__close/.test(pc)) return 'icon-plain large';
  if (/ds-popover__close/.test(pc)) return 'icon-plain small';
  if (/ds-side-panel__close/.test(c)) return 'icon-plain medium';
  if (n.parent && (n.parent.attrs.role === 'toolbar' || (n.parent.parent && n.parent.parent.attrs && n.parent.parent.attrs.role === 'toolbar'))) return 'icon-plain medium';
  if (/ds-dialog__secondaryAction/.test(c)) return 'square base xlarge';
  if (/ds-dialog__primaryAction/.test(c)) return 'square primary xlarge';
  const pdp = n.parent && n.parent.attrs && n.parent.attrs['data-part'];
  if (pdp === 'actionGroup') return 'round base large';  // Snackbar 후속 버튼
  if (pdp === 'closeBox') return 'icon-plain medium';     // Snackbar 닫기
  if (pdp === 'titleGroup') return 'icon base small';      // Calendar 이전 · 다음 달
  if (pdp === 'buttonGroup') return els(n.parent).indexOf(n) === 0 ? 'square base medium' : 'square primary medium'; // Calendar 취소 · 적용
  return null;
}
function nestMods(t, size) {
  (function go(n) {
    if (!n.tag) return;
    if (n !== t && /(^|\s)ds-button__root(\s|$)/.test(n.attrs.class || '')) { const m = nestOf(n, size); if (m) n.attrs.class += ' ' + m.split(' ').map(x => 'ds-button--' + x).join(' '); }
    n.kids.forEach(go);
  })(t);
}
const R = (C, p, size) => { const t = parse(D.renderToStaticMarkup(D.h(D[C], p))); nestMods(t, size); LAST = ser(t); return t; };
const combos = dims => {
  let r = [{}];
  for (const [k, vs] of Object.entries(dims)) r = r.flatMap(a => vs.map(v => Object.assign({}, a, { [k]: v })));
  return r;
};
const units = [];

// Button: type별로 따로 묶음(type마다 쓰는 차원이 다름). 상태 = :hover · :active · :disabled, 포커스 = :focus-visible
const BST = { default: ':not(:hover):not(:active):not(:disabled)', hover: ':hover:not(:active):not(:disabled)', pressed: ':active:not(:disabled)', disabled: ':disabled' };
const BTN = {
  square: { appearance: ['primary', 'secondary', 'base', 'accent', 'danger'], size: ['xlarge', 'large', 'medium', 'small'] },
  round: { appearance: ['base', 'accent', 'danger'], size: ['large', 'medium', 'small'] },
  icon: { appearance: ['base', 'accent', 'danger'], size: ['large', 'medium', 'small'] },
  iconPlain: { size: ['large', 'medium', 'small'] },
  text: { appearance: ['base', 'accent'], underline: [false, true] }, // underline: React showUnderline(밑줄 span) — 정적 차원(밑줄이 필요한 단추에만 HTML에 둠)
};
for (const [type, cd] of Object.entries(BTN)) {
  const dims = Object.assign({}, cd, { state: ['default', 'hover', 'pressed', 'disabled'], focus: [false, true] });
  const rows = combos(dims).map(asg => {
    const icons = type === 'square' || type === 'round' || type === 'text';
    const p = { type, appearance: asg.appearance, size: asg.size || (type === 'text' ? 'fixed' : undefined), state: asg.state, showFocus: asg.focus, label: 'L', showLeadingIcon: icons, showTrailingIcon: icons, showUnderline: !!asg.underline, className: `ds-button--${kebab(type)}` + (asg.appearance ? ` ds-button--${asg.appearance}` : '') + (asg.size ? ` ds-button--${asg.size}` : '') };
    const t = R('Button', p);
    return { asg, html: LAST, parts: harvest(t) };
  });
  units.push({
    title: `Button type=${type}`, comp: 'button', name: 'button-' + type, dims: Object.keys(dims), dyn: new Set(['state', 'focus']), rows,
    sel: a => `.ds-button__root.ds-button--${kebab(type)}` + (a.appearance ? `.ds-button--${a.appearance}` : '') + (a.size ? `.ds-button--${a.size}` : '') + (a.state ? BST[a.state] : '') + (a.focus === undefined ? '' : a.focus ? ':focus-visible' : ':not(:focus-visible)'),
  });
}

// Tabs: 목록(tablist) 뿌리 + 탭 하나하나. 탭: 선택 = [aria-selected] · 첫 탭 = :first-child · 상태(aria-disabled) · 포커스
const TST = { default: ':not(:hover):not(:active):not([aria-disabled="true"])', hover: ':hover:not(:active):not([aria-disabled="true"])', pressed: ':active:not([aria-disabled="true"])', disabled: '[aria-disabled="true"]' };
{
  const TT = { underline: ['large', 'medium'], contained: ['medium'], anchor: ['small'] };
  const listRows = [], tabRows = [];
  // count: 개수 배지(underline showCount · Badge count small subtle). 정적 차원 — 배지가 필요한 탭에만 HTML에 둠(선택자에는 안 씀)
  for (const [type, sizes] of Object.entries(TT)) for (const size of sizes) for (const cnt of (type === 'underline' ? [false, true] : [false])) for (const st of ['default', 'hover', 'pressed', 'disabled']) for (const focus of [false, true]) for (const pick of ['1', '2']) {
    const items = [{ value: '1', label: 'A', count: 1 }, { value: '2', label: 'B', count: 2 }, { value: '3', label: 'C', count: 3 }];
    const t = R('Tabs', { type, size, items, value: pick, state: st, showFocus: focus, showCount: cnt, className: `ds-tabs__root ds-tabs--${type} ds-tabs--${size}` });
    if (st === 'default' && !focus && pick === '1' && !cnt) listRows.push({ asg: { type, size }, parts: harvest(t, () => true) });
    t.kids.forEach((k, i) => {
      const asg = { type, size, count: cnt, selected: k.attrs['aria-selected'] === 'true', first: i === 0, state: st, focus: focus && k.attrs['aria-selected'] === 'true' };
      if (tabRows.some(r => JSON.stringify(r.asg) === JSON.stringify(asg))) return;
      tabRows.push({ asg, html: LAST, idx: i, parts: harvest(k) });
    });
  }
  const root = a => '.ds-tabs__root' + (a.type ? `.ds-tabs--${a.type}` : '') + (a.size ? `.ds-tabs--${a.size}` : '');
  units.push({ title: 'Tabs 목록', comp: 'tabs', name: 'tabs-list', dims: ['type', 'size'], dyn: new Set(), rows: listRows, sel: root });
  units.push({
    title: 'Tabs 탭', comp: 'tabs', name: 'tabs-tab', dims: ['type', 'size', 'count', 'selected', 'first', 'state', 'focus'], dyn: new Set(['selected', 'first', 'state', 'focus']), rows: tabRows,
    sel: a => root(a) + ' > [role="tab"]' + (a.selected === undefined ? '' : `[aria-selected="${a.selected}"]`) + (a.first === undefined ? '' : a.first ? ':first-child' : ':not(:first-child)') + (a.state ? TST[a.state] : '') + (a.focus === undefined ? '' : a.focus ? ':focus-visible' : ':not(:focus-visible)'),
  });
}

// Checkbox · Radio: 뿌리 label. 선택 · 상태 · 포커스는 안쪽 input으로(:has)
const CST = { default: ':not(:hover):not(:active):has(> input:not(:disabled))', hover: ':hover:not(:active):has(> input:not(:disabled))', pressed: ':active:has(> input:not(:disabled))', disabled: ':has(> input:disabled)' };
for (const [C, comp] of [['Checkbox', 'checkbox'], ['Radio', 'radio']]) {
  // lab: 글자 있음/없음(showLabel) — 글자 없는 것(표 행 선택 등)은 최소 높이가 없고 input에 aria-label
  const dims = { size: ['large', 'medium'], lab: [true, false], selection: ['unchecked', 'checked'], state: ['default', 'hover', 'pressed', 'disabled'], focus: [false, true] };
  const rows = combos(dims).map(asg => { const t = R(C, { size: asg.size, selection: asg.selection, state: asg.state, showFocus: asg.focus, showLabel: asg.lab, label: 'L', className: `ds-${comp}__root ds-${comp}--${asg.size}` }); return { asg, html: LAST, parts: harvest(t) }; });
  units.push({
    title: C, comp, name: comp, dims: Object.keys(dims), dyn: new Set(['lab', 'selection', 'state', 'focus']), rows,
    sel: a => `.ds-${comp}__root` + (a.size ? `.ds-${comp}--${a.size}` : '') + (a.lab === undefined ? '' : a.lab ? `:has(> .ds-${comp}__label)` : `:not(:has(> .ds-${comp}__label))`) + (a.selection ? (a.selection === 'checked' ? ':has(> input:checked)' : ':has(> input:not(:checked))') : '') + (a.state ? CST[a.state] : '') + (a.focus === undefined ? '' : a.focus ? ':has(> input:focus-visible)' : ':not(:has(> input:focus-visible))'),
  });
}

// Switch(v45): 뿌리 label[data-part=switch] > 숨은 input[role=switch] + 손잡이(thumb) + 포커스 링. 켬 · 상태 · 포커스는 안쪽 input으로(:has)
// 글자 칸 없음(컴포넌트 밖 옆 글 · aria-label). 손잡이 자리(justify-content) · 바탕색이 켬 · 상태에 따라 바뀜
{
  const dims = { size: ['large', 'medium', 'small'], selection: ['unchecked', 'checked'], state: ['default', 'hover', 'pressed', 'disabled'], focus: [false, true] };
  const rows = combos(dims).map(asg => { const t = R('Switch', { size: asg.size, selection: asg.selection, state: asg.state, showFocus: asg.focus, className: `ds-switch__root ds-switch--${asg.size}` }); return { asg, html: LAST, parts: harvest(t) }; });
  units.push({
    title: 'Switch', comp: 'switch', name: 'switch', dims: Object.keys(dims), dyn: new Set(['selection', 'state', 'focus']), rows,
    sel: a => '.ds-switch__root' + (a.size ? `.ds-switch--${a.size}` : '') + (a.selection ? (a.selection === 'checked' ? ':has(> input:checked)' : ':has(> input:not(:checked))') : '') + (a.state ? CST[a.state] : '') + (a.focus === undefined ? '' : a.focus ? ':has(> input:focus-visible)' : ':not(:has(> input:focus-visible))'),
  });
}

// 입력 칸(TextField · SearchField · TextArea): 상태 우선순위 disabled > readOnly > focus > hover > (값 있음 entered) > default
// 값 있음 = input:not(:placeholder-shown) (정적 HTML에서는 input에 placeholder=" "를 두어 판정. 보이는 자리표시 글은 React처럼 span)
const F = (tag) => {
  const IN = tag; // input · textarea
  // 마우스 올림: React는 칸 상자(라벨 · 도움말 말고 칸을 감싼 div)에만 pointer 이벤트를 단다
  const hov = `:has(> div > div:not([data-part]):hover)`;
  const not = (...xs) => `:not(:has(${xs.join(', ')}))`;
  return {
    disabled: `:has(${IN}:disabled)`,
    readOnly: `:has(${IN}[readonly])${not(`${IN}:disabled`)}`,
    focus: `:has(${IN}:focus)${not(`${IN}[readonly]`, `${IN}:disabled`)}`,
    hover: `${hov}${not(`${IN}:focus`, `${IN}[readonly]`, `${IN}:disabled`)}`,
    default: `:not(${hov})${not(`${IN}:focus`, `${IN}[readonly]`, `${IN}:disabled`)}`,
  };
};
for (const [C, comp, IN, sizes, extra] of [
  ['TextField', 'text-field', 'input', ['large', 'medium', 'small'], { showClear: true }],
  ['SearchField', 'search-field', 'input', ['large', 'medium', 'small'], { showClear: true, showSearchButton: true }],
  ['TextArea', 'text-area', 'textarea', [null], { showResizeHandle: true }],
  ['PasswordField', 'password-field', 'input', ['large', 'medium', 'small'], {}],
]) {
  const FS = F(IN);
  // frame: 라벨(Label · 필수 별표는 importance=required) · 도움말(HelperText) 있는 틀. 구조(부품 있음)로 갈리므로 선택자에는 안 씀
  const dims = { size: sizes, importance: ['none', 'attention', 'required'], invalid: [false, true], value: [false, true], state: ['default', 'hover', 'focus', 'readOnly', 'disabled'], frame: [false, true] };
  const rows = combos(dims).map(asg => {
    const p = Object.assign({ importance: asg.importance, invalid: asg.invalid, defaultValue: asg.value ? 'V' : '', state: asg.state === 'default' ? undefined : asg.state, showLabel: asg.frame, label: 'L', showHelperText: asg.frame, helperText: 'H', width: '100%', className: `ds-${comp}__root` + (asg.size ? ` ds-${comp}--${asg.size}` : '') + ` ds-${comp}--${asg.importance}` }, extra);
    if (asg.size) p.size = asg.size;
    if (asg.state === 'readOnly') p.readOnly = true;
    if (asg.state === 'disabled') p.disabled = true;
    const t = R(C, p, asg.size === 'small' ? 'small' : 'medium'); return { asg, html: LAST, parts: harvest(t) };
  });
  units.push({
    title: C, comp, name: comp, dims: Object.keys(dims).filter(d => !(d === 'size' && sizes[0] === null)), dyn: new Set(['invalid', 'value', 'state']), rows,
    sel: a => `.ds-${comp}__root` + (a.size ? `.ds-${comp}--${a.size}` : '') + (a.importance ? `.ds-${comp}--${a.importance}` : '') + (a.invalid === undefined ? '' : a.invalid ? `:has(${IN}[aria-invalid="true"])` : `:not(:has(${IN}[aria-invalid="true"]))`) + (a.value === undefined ? '' : a.value ? `:has(${IN}:not(:placeholder-shown))` : `:has(${IN}:placeholder-shown)`) + (a.state ? FS[a.state] : ''),
  });
}

// Select: 뿌리 = React가 그리는 바깥 틀 div(클래스 없음 — 칸 틀 .ds-select__root와 목록 div[data-part=list]를 감쌈).
//   칸 상태: 열림 = 칸 버튼 aria-expanded · 읽기 전용 = aria-readonly · 비활성 = :disabled · 마우스 올림 = 칸 상자 :hover · 포커스 링 = 칸 버튼 :focus-visible
//   값 없음(자리표시 글): React는 표시 없이 글과 색만 바꾸므로 정적 HTML은 span[data-part="value"]에 data-placeholder를 둔다(유일한 훅)
//   목록 · 스크롤바: React가 열렸을 때만 그림 → 정적 HTML은 늘 두고 닫힘이면 display:none. 스크롤바는 옵션이 넘칠 때만 넣음(over, 정적 차원)
//   스크롤바 막대 위치 · 길이(top · height %)는 스크롤에 따라 바뀌는 값이라 React처럼 인라인 style로 둠
{
  const SB = 'button[data-part="selectBox"]';
  const hov = ':has(> .ds-select__root > div > div:not([data-part]):hover)';
  const lk = `${SB}[aria-readonly="true"], ${SB}:disabled`;
  const SS = {
    disabled: `:has(${SB}:disabled)`,
    readOnly: `:has(${SB}[aria-readonly="true"]):not(:has(${SB}:disabled))`,
    open: `:has(${SB}[aria-expanded="true"]):not(:has(${lk}))`,
    hover: `${hov}:not(:has(${SB}[aria-expanded="true"], ${lk}))`,
    default: `:not(${hov}):not(:has(${SB}[aria-expanded="true"], ${lk}))`,
  };
  // 브라우저가 적은 style은 0을 0px로 바꿔 적음 → React 서버 렌더 표기(0)로 맞춤(같은 값이 두 규칙으로 갈리지 않게)
  const SR = JSON.parse(fs.readFileSync(__dirname + '/out/select-rows.json', 'utf8').replace(/(?<![\d.\w-])0px/g, '0'));
  const dropThumb = parts => { parts.forEach(x => { if (x.n.attrs && x.n.attrs['data-part'] === 'thumb') { delete x.d.top; delete x.d.height; } }); return parts; };
  const skipOpt = k => k.attrs['data-part'] === 'option';
  const dims = { size: ['large', 'medium', 'small'], importance: ['none', 'attention', 'required'], invalid: [false, true], value: [false, true], state: ['default', 'hover', 'open', 'readOnly', 'disabled'], focus: [false, true], frame: [false, true], over: [false] };
  const O3 = [{ value: 'a', label: 'A' }, { value: 'V', label: 'V' }, { value: 'c', label: 'C' }];
  const rows = combos(dims).map(asg => {
    const p = { size: asg.size, importance: asg.importance, invalid: asg.invalid, defaultValue: asg.value ? 'V' : '', options: O3, state: asg.state === 'default' ? undefined : asg.state, showFocus: asg.focus, showLabel: asg.frame, label: 'L', showHelperText: asg.frame, helperText: 'H', width: '100%', className: `ds-select__root ds-select--${asg.size} ds-select--${asg.importance}` };
    if (asg.state === 'readOnly') p.readOnly = true;
    if (asg.state === 'disabled') p.disabled = true;
    const t = R('Select', p); return { asg, html: LAST, parts: dropThumb(harvest(t, skipOpt)) };
  });
  for (const r of SR.list) rows.push({ asg: r.asg, html: r.html, parts: dropThumb(harvest(parse(r.html), skipOpt)) });
  dims.over = [false, true];
  const root = a => 'div:has(> .ds-select__root' + (a.size ? `.ds-select--${a.size}` : '') + (a.importance ? `.ds-select--${a.importance}` : '') + ')';
  units.push({
    title: 'Select', comp: 'select', name: 'select', dims: Object.keys(dims), dyn: new Set(['invalid', 'value', 'state', 'focus']), rows,
    sel: a => root(a) + (a.invalid === undefined ? '' : a.invalid ? `:has(${SB}[aria-invalid="true"])` : `:not(:has(${SB}[aria-invalid="true"]))`) + (a.value === undefined ? '' : a.value ? ':not(:has(span[data-part="value"][data-placeholder]))' : ':has(span[data-part="value"][data-placeholder])') + (a.state ? SS[a.state] : '') + (a.focus === undefined ? '' : a.focus ? `:has(${SB}:focus-visible)` : `:not(:has(${SB}:focus-visible))`),
  });
  // 옵션: 선택 = aria-selected · 비활성 = aria-disabled · 올림 = :hover 또는 방향키로 옮긴 옵션(React처럼 그 옵션에만 포커스 링 span을 넣음) · 누름 = :active
  const OST = { default: ':not(:hover):not(:active):not(:has(> span[data-part="focusRing"])):not([aria-disabled="true"])', hover: ':is(:hover, :has(> span[data-part="focusRing"])):not(:active):not([aria-disabled="true"])', pressed: ':active:not([aria-disabled="true"])', disabled: '[aria-disabled="true"]' };
  const nthOpt = (t, i) => { const all = []; (function go(n) { if (!n.tag) return; if (n.tag === 'li' && n.attrs.role === 'option') all.push(n); n.kids.forEach(go); })(t); return all[i]; };
  const orows = SR.option.map(r => ({ asg: r.asg, html: r.html, idx: r.idx, parts: harvest(nthOpt(parse(r.html), r.idx)) }));
  units.push({
    title: 'Select 옵션', comp: 'select', name: 'select-option', dims: ['size', 'selected', 'state', 'kn'], dyn: new Set(['selected', 'state', 'kn']), rows: orows,
    sel: a => root({ size: a.size }) + ' > div[data-part="list"] > ul[role="listbox"] > li[data-part="option"]' + (a.selected === undefined ? '' : `[aria-selected="${a.selected}"]`) + (a.state ? OST[a.state] : '') + (a.kn === undefined ? '' : a.kn ? ':has(> span[data-part="focusRing"])' : ':not(:has(> span[data-part="focusRing"]))'),
  });
}

// FilterChip: 선택 = aria-pressed
for (const _ of [1]) {
  const dims = { size: ['large', 'medium', 'small'], selection: ['unselected', 'selected'], state: ['default', 'hover', 'pressed', 'disabled'], focus: [false, true] };
  const rows = combos(dims).map(asg => { const t = R('FilterChip', { size: asg.size, selection: asg.selection, state: asg.state, showFocus: asg.focus, label: 'L', className: `ds-filter-chip__root ds-filter-chip--${asg.size}` }); return { asg, html: LAST, parts: harvest(t) }; });
  units.push({
    title: 'FilterChip', comp: 'filter-chip', name: 'filter-chip', dims: Object.keys(dims), dyn: new Set(['selection', 'state', 'focus']), rows,
    sel: a => '.ds-filter-chip__root' + (a.size ? `.ds-filter-chip--${a.size}` : '') + (a.selection ? `[aria-pressed="${a.selection === 'selected'}"]` : '') + (a.state ? BST[a.state] : '') + (a.focus === undefined ? '' : a.focus ? ':focus-visible' : ':not(:focus-visible)'),
  });
}

// 정적 차원만 있는 것: Tag · Badge · Tooltip · Toast · Snackbar · Callout
function simple(C, comp, dims, props, title, fixed) {
  const fx = fixed ? ` ds-${comp}--${fixed}` : '';
  const rows = combos(dims).map(asg => { const t = R(C, Object.assign(props(asg), { className: `ds-${comp}__root${fx} ` + Object.entries(asg).map(([k, v]) => `ds-${comp}--${kebab(String(v))}`).join(' ') })); return { asg, html: LAST, parts: harvest(t) }; });
  units.push({ title: title ? `${C} ${title}` : C, comp, name: comp + (title ? '-' + title : ''), dims: Object.keys(dims), dyn: new Set(), rows, sel: a => `.ds-${comp}__root` + (fixed ? `.ds-${comp}--${fixed}` : '') + Object.entries(a).map(([k, v]) => `.ds-${comp}--${kebab(String(v))}`).join('') });
}
const TONES_TAG = ['highlight', 'neutral', 'info', 'success', 'warning', 'danger', 'attention'];
simple('Tag', 'tag', { type: ['basic', 'keyword'], appearance: ['filled', 'outlined'], tone: ['highlight', 'neutral', 'info', 'success', 'danger'] }, a => ({ type: a.type, appearance: a.appearance, tone: a.tone, label: 'L' }));
simple('Badge', 'badge', { tone: ['highlight', 'neutral', 'info', 'success', 'warning', 'danger'] }, a => ({ type: 'basic', tone: a.tone, label: 'L' }), 'basic', 'basic');
simple('Badge', 'badge', { size: ['large', 'medium', 'small'], emphasis: ['strong', 'subtle'], tone: ['highlight', 'neutral'], state: ['default', 'disabled'] }, a => ({ type: 'count', size: a.size, emphasis: a.emphasis, tone: a.tone, state: a.state, count: '3' }), 'count', 'count');
// RadioGroup: 뿌리(가로 묶음 · 간격)만. 안의 Radio는 Radio 규칙이 그린다
simple('RadioGroup', 'radio-group', { size: ['large', 'medium'] }, a => ({ size: a.size, children: [] }));
// Badge notification(New 표시 'N') · dot(점 + 글자)
simple('Badge', 'badge', {}, a => ({ type: 'notification', indicator: 'new' }), 'notification', 'notification');
simple('Badge', 'badge', {}, a => ({ type: 'dot', label: 'L' }), 'dot', 'dot');
simple('Tooltip', 'tooltip', { state: ['default', 'error'], placement: ['top', 'bottom', 'left', 'right'], align: ['start', 'center', 'end'] }, a => ({ state: a.state, placement: a.placement, align: a.align, text: 'T' }));
// ProgressBar: 상태(status)만 class 차원. 막대 길이(뿌리 width)와 진행률(indicator width %)은 값이라 React처럼 인라인 style로 둠(규칙에서 뺌)
simple('ProgressBar', 'progress-bar', { status: ['default', 'error', 'completed', 'stopped'] }, a => ({ status: a.status, value: 50, label: 'P' }));
units[units.length - 1].rows.forEach(r => r.parts.forEach(p => { delete p.d.width; }));
simple('Toast', 'toast', { status: ['default', 'success', 'warning', 'danger', 'loading'] }, a => ({ status: a.status, message: 'M' }));
// Snackbar: 처리 현황(statuses) 없이 제목 + 후속 버튼 (+ 닫기). 폭 506은 포털 코드의 Figma 예시 값(쓰는 쪽이 style로 바꿈)
{
  // 포털 12/04: type basic(제목 + 설명 문구 message) 추가 → 설명 문구 부품 규칙도 냄. status는 처리 현황 없이 제목만(시안 쓰임)
  const rows = []; for (const type of ['status', 'basic']) for (const close of [false, true]) { const t = R('Snackbar', { type, title: 'T', message: 'M', statuses: [], showAction: true, showClose: close, actionLabel: 'A', className: 'ds-snackbar__root' }); rows.push({ asg: { type, close }, html: LAST, parts: harvest(t) }); }
  units.push({ title: 'Snackbar (제목 + 후속 버튼 · basic은 설명 문구)', comp: 'snackbar', name: 'snackbar', dims: ['type', 'close'], dyn: new Set(), rows, sel: () => '.ds-snackbar__root' });
}

// 오버레이: Dim(OverlayBackdrop) · Modal · Dialog · Popover · Viewer Modal · Side Panel. 내용 · 버튼 자리(슬롯)는 쓰는 쪽 것이라 뺌
{
  const S = D.h('div', { 'data-slot': '1' });
  const t = R('Modal', { showBackdrop: true, title: 'T', content: S, trailingActions: S, leadingActions: S, className: 'ds-modal--small' });
  units.push({ title: 'Dim (OverlayBackdrop · 모달 뒤 배경)', comp: 'dim', name: 'dim', dims: [], dyn: new Set(), rows: [{ asg: {}, html: LAST, parts: harvest(t, () => true) }], sel: () => 'div[data-part="dim"]' });
  const mrows = ['small', 'medium', 'large'].map(size => { const t = R('Modal', { size, title: 'T', content: S, trailingActions: S, leadingActions: S, className: `ds-modal--${size}` }); return { asg: { size }, html: LAST, parts: harvest(t) }; });
  units.push({ title: 'Modal', comp: 'modal', name: 'modal', dims: ['size'], dyn: new Set(), rows: mrows, sel: a => '.ds-modal__root' + (a.size ? `.ds-modal--${a.size}` : '') });
  const drows = [true, false].map(sec => { const t = R('Dialog', { title: 'T', message: 'M', showSecondaryAction: sec }); return { asg: { sec }, html: LAST, parts: harvest(t) }; });
  units.push({ title: 'Dialog', comp: 'dialog', name: 'dialog', dims: ['sec'], dyn: new Set(), rows: drows, sel: () => '.ds-dialog__root' });
  const prows = ['top', 'bottom', 'left', 'right'].map(placement => { const t = R('Popover', { placement, title: 'T', content: S, footer: S, className: `ds-popover--${placement}` }); return { asg: { placement }, html: LAST, parts: harvest(t) }; });
  units.push({ title: 'Popover', comp: 'popover', name: 'popover', dims: ['placement'], dyn: new Set(), rows: prows, sel: a => '.ds-popover__root' + (a.placement ? `.ds-popover--${a.placement}` : '') });
  { const vrows = [true, false].map(tb => { const t = R('ViewerModal', { title: 'T', content: S, trailingActions: S, leadingActions: S, showLeadingToolbar: tb, showTrailingToolbar: tb, showScrollbar: tb }); return { asg: { tb }, html: LAST, parts: harvest(t) }; });
    units.push({ title: 'Viewer Modal', comp: 'viewer-modal', name: 'viewer-modal', dims: ['tb'], dyn: new Set(), rows: vrows, sel: () => '.ds-viewer-modal__root' }); }
  { const t = R('SidePanel', { title: 'T', content: S, actions: S }); units.push({ title: 'Side Panel', comp: 'side-panel', name: 'side-panel', dims: [], dyn: new Set(), rows: [{ asg: {}, html: LAST, parts: harvest(t) }], sel: () => '.ds-side-panel__root' }); }
}

let out_date_supp = '';
// ── 날짜: DateField · DatePicker · Calendar (포털 v2 2026-12-04 추가)
// 정적 HTML 훅(React DOM에 없는 표시, Select의 data-placeholder와 같은 성격):
//   DateField 뿌리 data-open="true"  = DatePicker가 달력을 연 동안(React: DateField state='focus')
//   달력 날짜 칸 data-pos            = sel(고른 날 · 띠 없음) · start · end(기간 양 끝 · 반쪽 띠) · mid(기간 가운데 · 띠)
//   달력 날짜 칸 data-adjacent       = 보고 있는 달 밖의 날(앞뒤 달)
const CAL_ROOT = '.ds-calendar__root > div[role="grid"] > div[role="row"] > span[data-part="date"]';
const DAY_BTN = 'button:not([class]):not([data-part]):not([role]):not([aria-hidden])';
// React Calendar와 같은 판정으로 날짜 칸에 훅을 단다(view = 'YYYY.MM', v = {start, end}, range = 기간 달력)
function hookCal(t, view, v, range) {
  const both = range && v.start && v.end && v.start !== v.end;
  (function go(n) {
    if (!n.tag) return;
    if (n.attrs.role === 'gridcell') {
      const b = els(n).find(x => x.tag === 'button'); const k = b.attrs['data-date'];
      const isStart = k === v.start, isEnd = range && k === v.end, mid = !!both && k > v.start && k < v.end;
      const pos = mid ? 'mid' : both && isStart ? 'start' : both && isEnd ? 'end' : isStart || isEnd ? 'sel' : '';
      if (pos) n.attrs['data-pos'] = pos;
      if (k.slice(0, 7) !== view) n.attrs['data-adjacent'] = '';
      n.__pos = pos || 'none'; n.__adj = k.slice(0, 7) !== view;
    }
    n.kids.forEach(go);
  })(t);
}
// 달력 안 FilterChip(빠른 기간): 정적 HTML은 FilterChip 클래스(React props → modifier)로 FilterChip 규칙이 그림
function chipMods(t) {
  (function go(n) {
    if (!n.tag) return;
    if (n.tag === 'button' && n.parent && n.parent.attrs && n.parent.attrs['data-part'] === 'filters') n.attrs.class = 'ds-filter-chip__root ds-filter-chip--small';
    n.kids.forEach(go);
  })(t);
}
const findAll = (t, f) => { const r = []; (function go(n) { if (!n.tag) return; if (f(n)) r.push(n); n.kids.forEach(go); })(t); return r; };

// DateField: TextField와 같은 FieldFrame. 상태 우선순위 disabled > readOnly > focus > hover > default
//   '값 있음'(entered)은 React fieldColors에서 default와 같은 색이라 차원에서 뺌.
//   자리표시 글: React는 칸(input)마다 글자가 없을 때만 그림 → 정적 HTML은 늘 두고 그 칸에 값이 있으면 숨김(아래 날짜 보충 규칙)
{
  const hov = ':has(> div > div:not([data-part]):hover)';
  const OP = '[data-open="true"]';
  const LK = 'input[readonly], input:disabled';
  const DST = {
    disabled: ':has(input:disabled)',
    readOnly: ':has(input[readonly]):not(:has(input:disabled))',
    focus: `:is(:has(input:focus), ${OP}):not(:has(${LK}))`,
    hover: `${hov}:not(${OP}):not(:has(input:focus, ${LK}))`,
    default: `:not(${hov}):not(${OP}):not(:has(input:focus, ${LK}))`,
  };
  const dims = { mode: ['date', 'dateTime', 'dateRange', 'dateTimeRange'], size: ['large', 'medium', 'small'], importance: ['none', 'attention', 'required'], invalid: [false, true], state: ['default', 'hover', 'focus', 'readOnly', 'disabled'], frame: [false, true] };
  const rows = combos(dims).map(asg => {
    const p = { mode: asg.mode, size: asg.size, importance: asg.importance, invalid: asg.invalid, state: asg.state === 'default' ? undefined : asg.state, showLabel: asg.frame, label: 'L', showHelperText: asg.frame, helperText: 'H', className: `ds-date-field__root ds-date-field--${kebab(asg.mode)} ds-date-field--${asg.size} ds-date-field--${asg.importance}` };
    if (asg.state === 'readOnly') p.readOnly = true;
    if (asg.state === 'disabled') p.disabled = true;
    const t = R('DateField', p, asg.size === 'small' ? 'small' : 'medium'); return { asg, html: LAST, parts: harvest(t) };
  });
  units.push({
    title: 'DateField', comp: 'date-field', name: 'date-field', dims: Object.keys(dims), struct: ['mode'], dyn: new Set(['invalid', 'state']), rows,
    sel: a => '.ds-date-field__root' + (a.mode ? `.ds-date-field--${kebab(a.mode)}` : '') + (a.size ? `.ds-date-field--${a.size}` : '') + (a.importance ? `.ds-date-field--${a.importance}` : '') + (a.invalid === undefined ? '' : a.invalid ? ':has(input[aria-invalid="true"])' : ':not(:has(input[aria-invalid="true"]))') + (a.state ? DST[a.state] : ''),
  });
}

// Calendar: 상자 · 빠른 기간 줄 · 제목 줄 · 요일 머리 · 줄 · 아래 버튼. 날짜 칸은 아래 'Calendar 날짜 칸', 빠른 기간 칩은 FilterChip 규칙
//   시간 입력(showTime)은 시안에서 쓰지 않아 뺌(날짜 · 기간만)
const CAL_BASE = decls(parse(D.renderToStaticMarkup(D.h(D.Calendar, { selectionMode: 'single', showTime: false }))).attrs.style);
{
  const skipC = k => k.attrs.role === 'gridcell' || (k.tag === 'button' && k.parent && k.parent.attrs && k.parent.attrs['data-part'] === 'filters');
  const rows = ['single', 'range'].map(mode => {
    const t = R('Calendar', { selectionMode: mode, showTime: false, monthLabel: '2026.10', today: '2026.10.08', className: `ds-calendar__root ds-calendar--${mode}` });
    chipMods(t); hookCal(t, '2026.10', {}, mode === 'range');
    return { asg: { mode }, html: ser(t), parts: harvest(t, skipC) };
  });
  units.push({ title: 'Calendar', comp: 'calendar', name: 'calendar', dims: ['mode'], dyn: new Set(), rows, sel: a => '.ds-calendar__root' + (a.mode ? `.ds-calendar--${a.mode}` : '') });
}

// Calendar 날짜 칸: 고름(data-pos) · 앞뒤 달(data-adjacent) · 요일(일 = 첫 칸, 토 = 끝 칸) · 오늘(aria-current) · 못 고름(disabled) · 키보드 포커스 링(:focus-visible)
//   마우스 올림 · 누름은 React가 칸 상태(hoverKey · pressKey)로 바꾸는 색이라 조합으로 못 그림 → 아래 날짜 보충 규칙(같은 토큰 판정)
{
  const FRH = D.renderToStaticMarkup(D.h(D.FocusRing, { radius: D.tok('calendar-focus-ring-radius') }));
  const scenes = [
    { selectionMode: 'single', today: '2026.10.08', defaultValue: { start: '2026.10.15' } },
    { selectionMode: 'single', today: '2026.10.15', defaultValue: { start: '2026.10.15' } },
    { selectionMode: 'single', today: '2026.10.04', defaultValue: { start: '2026.10.10' }, min: '2026.10.02', max: '2026.10.29' },
    { selectionMode: 'single', today: '2026.10.31', defaultValue: { start: '2026.10.18' }, min: '2026.09.29', max: '2026.11.05' },
    { selectionMode: 'range', today: '2026.10.08', defaultValue: { start: '2026.10.12', end: '2026.10.18' } },
    { selectionMode: 'range', today: '2026.10.14', defaultValue: { start: '2026.10.03', end: '2026.10.25' } },
    { selectionMode: 'range', today: '2026.10.08', defaultValue: { start: '2026.09.29', end: '2026.11.03' } },
    { selectionMode: 'range', today: '2026.10.08', defaultValue: { start: '2026.10.20' } },
    { selectionMode: 'range', today: '2026.10.20', defaultValue: { start: '2026.10.20', end: '2026.10.20' } },
    { selectionMode: 'range', today: '2026.10.10', defaultValue: { start: '2026.10.04', end: '2026.10.17' }, min: '2026.10.01', max: '2026.10.24' },
    { selectionMode: 'range', today: '2026.10.18', defaultValue: { start: '2026.10.11', end: '2026.10.31' }, max: '2026.10.24' },
  ];
  const rows = [], seen = new Set();
  scenes.forEach((sc, si) => {
    const range = sc.selectionMode === 'range';
    const t = R('Calendar', Object.assign({ showTime: false, monthLabel: '2026.10', className: `ds-calendar__root ds-calendar--${sc.selectionMode}` }, sc));
    chipMods(t); hookCal(t, '2026.10', sc.defaultValue, range);
    let first = true;
    findAll(t, n => n.attrs.role === 'gridcell').forEach(cell => {
      const b = els(cell).find(x => x.tag === 'button'), col = els(cell.parent).indexOf(cell);
      const asg = { pos: cell.__pos, adj: cell.__adj, day: col === 0 ? 'sunday' : col === 6 ? 'saturday' : 'weekday', today: b.attrs['aria-current'] === 'date', dis: 'disabled' in b.attrs, focus: false };
      const key = JSON.stringify(asg);
      if (seen.has(key) && !first) return;
      seen.add(key);
      rows.push({ asg, html: first ? ser(t) : null, parts: harvest(cell) });
      first = false;
    });
    // 키보드 포커스 링: 한 장면에서 고른 칸 · 보통 칸 하나씩 (React: 포커스가 :focus-visible일 때 버튼 안에 FocusRing)
    if (si === 0 || si === 4) {
      findAll(t, n => n.attrs.role === 'gridcell').filter(c => c.__pos !== 'none' || els(c).find(x => x.tag === 'button').attrs['data-date'] === '2026.10.21').slice(0, 2).forEach(cell => {
        const b = els(cell).find(x => x.tag === 'button'), col = els(cell.parent).indexOf(cell);
        const ring = parse(FRH); ring.parent = b; b.kids.push(ring);
        const asg = { pos: cell.__pos, adj: cell.__adj, day: col === 0 ? 'sunday' : col === 6 ? 'saturday' : 'weekday', today: b.attrs['aria-current'] === 'date', dis: 'disabled' in b.attrs, focus: true };
        rows.push({ asg, html: ser(t), parts: harvest(cell) });
        b.kids.pop();
      });
    }
  });
  const DAY = { sunday: ':first-child', saturday: ':last-child', weekday: ':not(:first-child):not(:last-child)' };
  units.push({
    title: 'Calendar 날짜 칸', comp: 'calendar', name: 'calendar-date', dims: ['pos', 'adj', 'day', 'today', 'dis', 'focus'], dyn: new Set(['focus']), rows,
    sel: a => CAL_ROOT + (a.pos === undefined ? '' : a.pos === 'none' ? ':not([data-pos])' : `[data-pos="${a.pos}"]`) + (a.adj === undefined ? '' : a.adj ? '[data-adjacent]' : ':not([data-adjacent])') + (a.day ? DAY[a.day] : '')
      + (a.today === undefined ? '' : a.today ? ':has(> button[aria-current="date"])' : ':not(:has(> button[aria-current="date"]))') + (a.dis === undefined ? '' : a.dis ? ':has(> button:disabled)' : ':not(:has(> button:disabled))')
      + (a.focus === undefined ? '' : a.focus ? ':has(> button:focus-visible)' : ':not(:has(> button:focus-visible))'),
  });
}

// DatePicker: 뿌리(필드 + 달력 자리) · calendarAnchor(높이 0) · 달력 위치(필드 아래 date-picker-space-offset).
//   필드 모양은 DateField, 달력 모양은 Calendar 규칙 → 여기서는 DatePicker가 더한 것만(달력 뿌리는 Calendar 기본 선언을 뺌)
{
  const t = R('DatePicker', { mode: 'date', showCalendar: true, today: '2026.10.08', monthLabel: '2026.10', className: 'ds-date-picker__root' }, 'medium');
  const df = els(t)[0]; df.attrs.class = 'ds-date-field__root ds-date-field--date ds-date-field--large ds-date-field--none'; df.attrs['data-open'] = 'true';
  const cal = findAll(t, n => n.attrs['data-part'] === 'root' && n.attrs.role === 'group')[0]; cal.attrs.class = 'ds-calendar__root ds-calendar--single';
  chipMods(t); hookCal(t, '2026.10', {}, false);
  const parts = harvest(t, k => k === df || k.parent === cal);
  parts.forEach(p => { if (p.n === cal) Object.keys(p.d).forEach(k => { if (CAL_BASE[k] === p.d[k]) delete p.d[k]; }); });
  units.push({ title: 'DatePicker', comp: 'date-picker', name: 'date-picker', dims: [], dyn: new Set(), rows: [{ asg: {}, html: ser(t), parts }], sel: () => '.ds-date-picker__root' });
}

// 날짜 보충 규칙(React 칸 상태 → 같은 토큰 판정을 CSS 상태로)
{
  const L = [];
  // DateField 자리표시 글: 그 칸 input에 값이 있으면 숨김(React: !text일 때만 그림)
  L.push('/* ── DateField 자리표시 글: 칸마다 값이 있으면 숨김 (React: 글자가 없을 때만 그림). 정적 HTML에는 늘 있어 모드별 구조 규칙(display:flex, 우선순위가 더 높음)보다 늘 이기도록 !important */');
  L.push('.ds-date-field__root div[data-part="controlGroup"] input:not(:placeholder-shown) + span[aria-hidden="true"]{display:none !important}');
  // Calendar 날짜 칸 마우스 올림 · 누름: Calendar.tsx cell()과 같은 판정
  L.push('/* ── Calendar 날짜 칸 마우스 올림 · 누름 (React hoverKey · pressKey → look, Calendar.tsx cell()과 같은 토큰 판정) */');
  const DAY = { sunday: ':first-child', saturday: ':last-child', weekday: ':not(:first-child):not(:last-child)' };
  const merged = new Map();
  for (const look of ['hover', 'pressed']) for (const pos of ['none', 'sel', 'start', 'end', 'mid']) for (const adj of [false, true]) for (const day of ['weekday', 'sunday', 'saturday']) {
    const selected = pos === 'sel' || pos === 'start' || pos === 'end', middle = pos === 'mid';
    let fg, circle;
    if (selected) { fg = D.tok('calendar-selected-date-color-fg-default'); circle = D.tokState('calendar-selected-date-color-bg', look); }
    else if (middle) { fg = D.tokState('calendar-range-middle-date-color-fg', look); circle = 'transparent'; }
    else { fg = adj ? D.tok('calendar-adjacent-date-color-fg-default') : D.tokState(day === 'weekday' ? 'calendar-date-color-fg' : `calendar-${day}-date-color-fg`, look); circle = D.tokState('calendar-date-color-bg', look); }
    const st = look === 'hover' ? ':hover:not(:active):not(:disabled)' : ':active:not(:disabled)';
    const sel = CAL_ROOT + (pos === 'none' ? ':not([data-pos])' : `[data-pos="${pos}"]`) + (adj ? '[data-adjacent]' : ':not([data-adjacent])') + DAY[day] + ':not(:has(> button:disabled))' + ' > ' + DAY_BTN + st;
    const body = `background:${circle};color:${fg}`;
    if (!merged.has(body)) merged.set(body, []); merged.get(body).push(sel);
  }
  for (const [body, sels] of merged) L.push(`${sels.join(',\n')}{${body}}`);
  out_date_supp = L.join('\n');
}

// 실행 · 검사: 헥스 · px 없어야 함
const TOK = fs.readFileSync(require('./v2dir.cjs') + '/tokens/ds/tokens.css', 'utf8');
const NAMES = new Set([...TOK.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map(m => m[1]));
const out = [];
const meta = {};
for (const u of units) {
  const f = factor(u);
  out.push(emit(u, f, u.title));
  meta[u.name] = { rows: u.rows.length, rules: f.rules.length, keys: f.keys };
}
const HEAD = `/* BSS DS v2 컴포넌트 CSS — 자동 생성 파일(손으로 고치지 않음)
   만든 방법: 디자인 포털 v2 React 컴포넌트(v2/src/ds/components)를 props 조합마다 실제로 그려(renderToStaticMarkup)
   인라인 스타일을 모으고, 값이 어느 props에 따라 바뀌는지 찾아 클래스 규칙으로 옮김(harvest/gen2.cjs).
   검사: 같은 조합을 React 인라인 스타일로 그린 것과 이 CSS로 그린 것의 계산값이 모든 요소 · 속성에서 같음(harvest/verify.cjs, ${'${N}'}개 조합)
   값: DS 토큰(v2/tokens/ds/tokens.css)만. 이 파일 앞에 tokens.css를 불러야 한다. 헥스 없음. px는 포털 코드에 적힌 값뿐
     (shared.tsx visuallyHidden의 1px 숨김 입력 · Snackbar.tsx의 Figma 예시 폭 506 — 쓰는 쪽이 style로 바꾸는 값,
      DateField.tsx 모드 · 사이즈별 최소 너비 136 · 132 · 120 · 212 · 200 · 188 · 248 · 236 · 220 · 396 · 376 · 352 — DS 명세 dateFieldWidth 구현값, 너비 토큰 없음)
   안쪽 Button(모달 닫기 · 입력 칸 지우기 · Snackbar 후속 버튼 등): Button 규칙 + 부모가 React style로 덮은 선언만 따로.
     Button도 정하는 속성을 덮은 것은 !important (React 인라인 style이 hover · disabled 등 모든 상태에서 이기는 것과 같게)
   마크업: React가 그리는 DOM과 같은 구조 · 클래스 · data-part. React props → 뿌리 요소 modifier 클래스(ds-<컴포넌트>--<값>)
     예) <Button type="square" appearance="primary" size="large"> → class="ds-button__root ds-button--square ds-button--primary ds-button--large"
   상태: React가 마우스 · 키보드로 바꾸는 모양 → :hover · :active · :disabled · :focus-visible · [aria-selected] · [aria-pressed] · :checked · :placeholder-shown
   React와 방식이 다른 것(정적 HTML이라서): 상태에 따라 React가 그리거나 안 그리는 부품(포커스 링 · 체크 표시 · 입력 지우기 버튼 · 자리표시 글)은
     HTML에 늘 두고 그 상태가 아닐 때 display:none. 입력 칸의 '값 있음'은 input에 placeholder=" "를 두고 :placeholder-shown으로 판정
   포털에 없는 것(실제 화면에 띄울 때 필요한 것: 화면 고정 · z-index · 넘침 스크롤)은 sb-placement.css에 따로 둔다 */
`;
const BASE = `/* ── 공통: 포털 전역 규칙(v2/src/site/styles/site.css \`* { box-sizing: border-box; }\`)을 DS 부품 범위로 옮김.
   포털에서 컴포넌트는 이 규칙 아래에서 그려진다. :where()라 우선순위 0 → 컴포넌트 규칙이 이김.
   Select는 React가 클래스 없는 바깥 틀 div 안에 칸 틀(.ds-select__root)과 목록을 나란히 그리므로 그 틀도 범위에 넣음 */
:where([class^="ds-"],[class*=" ds-"],[class^="ds-"] *,[class*=" ds-"] *,div:has(> .ds-select__root),div:has(> .ds-select__root) *){box-sizing:border-box}`;
/* 안쪽 부품이 스스로 바꾸는 상태색(useInteraction · props로 고정할 수 없어 조합으로 못 모음): React와 같은 토큰 이름으로 :hover · :active.
   PasswordField 보기 단추 color = tokState('visibility-toggle-color-fg', pressed | hover | default) */
const IB = ' > div:not([class]):not([data-part]):not([role]):not([aria-hidden]) > div:not([class]):not([data-part]):not([role]):not([aria-hidden]) > div[data-part="inputBox"] > button[data-part="visibilityToggle"]';
const SUPP = `/* ── PasswordField 보기 단추: 마우스 올림 · 누름 (React useInteraction) */
.ds-password-field__root:not(:has(input[readonly], input:disabled))${IB}:hover:not(:active){color:var(--visibility-toggle-color-fg-hover)}
.ds-password-field__root:not(:has(input[readonly], input:disabled))${IB}:active{color:var(--visibility-toggle-color-fg-pressed)}`;
out.push(SUPP);
out.push(out_date_supp);
let css = HEAD.replace('${N}', String(units.reduce((a, u) => a + u.rows.length, 0))) + '\n' + BASE + '\n\n' + out.join('\n\n') + '\n';
const bad = [...css.matchAll(/var\((--[a-z0-9-]+)\)/g)].map(m => m[1]).filter(n => !NAMES.has(n));
const hex = css.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
const px = (css.match(/[^-\w.](\d*\.?\d+)px/g) || []);
fs.writeFileSync(process.argv[2] || 'out/gen2.css', css);
fs.writeFileSync('out/gen2-meta.json', JSON.stringify(meta, null, 1));
fs.writeFileSync('out/rows.json', JSON.stringify(units.map(u => ({ name: u.name, comp: u.comp, rows: u.rows.map(r => ({ asg: r.asg, html: r.html, idx: r.idx })) }))));
console.log('bytes', css.length, 'rules', css.split('\n').filter(l => l.includes('{')).length, 'unknown tokens', [...new Set(bad)].slice(0, 20), 'hex', hex.slice(0, 5), 'px', px.slice(0, 10));
for (const [k, v] of Object.entries(meta)) console.log(' ', k, 'rows', v.rows, 'rules', v.rules, 'parts', v.keys.length);
