// 토큰 추적: DS라이브러리 컴포넌트가 어떤 토큰을 쓰는지 실제로 그려서 모은다 (사람이 적지 않는다).
// 토큰 이름을 식으로 조합하고(`${pre}-size-height`) 공통 스타일을 서로 가져다 쓰는 곳이 많아(Dialog가 Modal의 상자 스타일) 글자 검색으로는 어느 컴포넌트 것인지 알 수 없다. 그래서
//   1) 컴포넌트를 Figma 변형 · 속성 타입에 있는 값 · 마우스 올림 / 누름 / 키보드 포커스 / 열림 상태로 바꿔 가며 그리고
//   2) 요소를 하나 만들 때마다 그 속성(style 등)에 든 var(--토큰)을, 그 요소를 만든 컴포넌트에 적는다.
//      공통 부품(field · parts · 포커스 링 · 가져다 쓰는 도우미)이 만든 요소는 그 부품을 쓴 컴포넌트 것이고, 안에 넣은 다른 DS 컴포넌트(모달 안 버튼)의 것은 그 컴포넌트 것이다.
// 코드에 이름이 그대로 적혔는데 한 번도 그려지지 않은 토큰은 missed로 알려 준다 (그리는 조건이 모자라거나, 쓰지 않는 코드).
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { readComponent } from './component-files.mjs';

const V2 = fileURLToPath(new URL('../../', import.meta.url));
const read = (p) => readFileSync(V2 + p, 'utf8');
const json = (p) => JSON.parse(read(p));
// 줄 주석을 먼저 지운다: 줄 주석 안의 'table/* 토큰' 같은 글이 여는 주석으로 읽혀 뒤 코드가 통째로 사라지지 않게
const strip = (s) => s.replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/\/\*[\s\S]*?\*\//g, '');
const FONT = ['family', 'weight', 'size', 'line-height', 'letter-spacing'];
const FONT_ALL = /^font-[a-z]+-\d+(?:-tabular)?-\d+$/;

/** 토큰 이름 → 바로 가리키는 토큰들 (전달본 CSS + 쓰고 있는 인터랙션 토큰) */
export function tokenGraph() {
  const g = new Map();
  for (const f of ['tokens/ds/tokens.css', 'tokens/interaction/interaction.css'])
    for (const m of read(f).replace(/@media[\s\S]*$/, '').matchAll(/^\s*--([a-z0-9-]+)\s*:\s*([^;]+);/gm)) g.set(m[1], [...m[2].matchAll(/var\(--([a-z0-9-]+)\)/g)].map((x) => x[1]));
  return g;
}

/** 소스에 이름 그대로 적힌 토큰 */
function literals(src, known) {
  const out = new Set();
  for (const m of src.matchAll(/['"`]([a-z][a-z0-9-]+)['"`]/g)) {
    if (known.has(m[1])) out.add(m[1]);
    const font = m[1].match(/^(?:font-)?([a-z]+-\d+(?:-tabular)?-\d+)$/);
    if (font) for (const p of FONT) if (known.has(`font-${font[1]}-${p}`)) out.add(`font-${font[1]}-${p}`);
  }
  for (const m of src.matchAll(/var\(--([a-z0-9-]+)\)/g)) {
    if (known.has(m[1])) out.add(m[1]);
    if (FONT_ALL.test(m[1])) for (const p of FONT) if (known.has(`${m[1]}-${p}`)) out.add(`${m[1]}-${p}`);
  }
  return out;
}

/** 파일을 맨 바깥 선언(함수 · 상수)별로 나눈다 → 이름: 글 */
function decls(src) {
  const at = [...src.matchAll(/^(?:export )?(?:default )?(?:async )?(?:function|const|let|class) ([A-Za-z0-9_]+)/gm)];
  return new Map(at.map((m, i) => [m[1], src.slice(m.index, at[i + 1]?.index ?? src.length)]));
}

const pascal = (k) => k.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
const value = (v) => (v === 'true' ? true : v === 'false' ? false : v);

/** 컴포넌트 · 도우미 이름 → { 속성: 넣어 볼 값들 }. 속성 타입(TypeScript)에서 읽어 Figma에 없는 속성(portal · showBackdrop 등)도 빠지지 않는다 */
async function propValues(entries) {
  const { default: ts } = await import('typescript');
  const conf = ts.parseJsonConfigFileContent(json('tsconfig.json'), ts.sys, V2);
  const program = ts.createProgram([`${V2}src/ds/index.ts`, ...conf.fileNames.filter((f) => f.endsWith('.d.ts'))], conf.options);
  const checker = program.getTypeChecker();
  const own = (sym) => (sym.declarations || []).some((d) => d.getSourceFile().fileName.includes('/src/ds/'));
  const parts = (t) => (t.isUnion() ? t.types : [t]);
  const is = (t, f) => (t.flags & f) !== 0;
  /** 타입 → 넣어 볼 값들. 항목 배열은 한 배열에 모든 경우를 담는다 (못 만드는 타입은 빈 목록) */
  const values = (type, deep = 0) => {
    const out = [];
    for (const t of parts(type)) {
      if (is(t, ts.TypeFlags.BooleanLiteral)) out.push(checker.typeToString(t) === 'true');
      else if (t.isStringLiteral() || t.isNumberLiteral()) out.push(value(t.value));
      else if (is(t, ts.TypeFlags.String)) out.push('Text');
      else if (is(t, ts.TypeFlags.Number)) out.push(2);
      else if (checker.isArrayType(t) && deep < 2) {
        const item = checker.getTypeArguments(t)[0];
        const L = parts(item).some((x) => is(x, ts.TypeFlags.Object)) ? objects(parts(item).find((x) => is(x, ts.TypeFlags.Object)), deep + 1) : values(item, deep + 1);
        // 고른 항목은 첫 항목이라, 항목마다 한 번씩 맨 앞에 세운다 (고른 채로 사용 불가인 탭 등)
        if (L.length) out.push(L, ...(typeof L[0] === 'object' ? L.slice(1).map((_, i) => [...L.slice(i + 1), ...L.slice(0, i + 1)]) : []));
      } else if (t.getCallSignatures().length) out.push(() => undefined);
    }
    return [...new Set(out)];
  };
  const fields = (t, deep) => Object.fromEntries(checker.getPropertiesOfType(t).filter((p) => own(p) && !/^(style|className|ref|key|id)$/.test(p.name)).map((p) => [p.name, values(checker.getTypeOfSymbol(p), deep)]).filter(([, L]) => L.length));
  /** 항목 하나 → 기본 + 속성마다 다른 값 하나씩 */
  const objects = (t, deep) => {
    const F = fields(t, deep);
    const base = Object.fromEntries(Object.entries(F).filter(([, L]) => typeof L[0] !== 'function').map(([k, L]) => [k, L.includes(false) ? false : L[0]]));
    return [base, ...Object.entries(F).flatMap(([k, L]) => L.filter((v) => v !== base[k]).map((v) => ({ ...base, [k]: v })))].map((x, i) => ({ ...x, ...('value' in x ? { value: `v${i}` } : {}) }));
  };
  const out = {};
  for (const { name, file } of entries) {
    const sf = program.getSourceFile(`${V2}src/ds/components/${file}.tsx`);
    const sym = checker.getExportsOfModule(checker.getSymbolAtLocation(sf)).find((s) => s.name === name);
    const sig = sym && checker.getTypeOfSymbolAtLocation(sym, sf).getCallSignatures()[0];
    const param = sig?.getParameters()[0];
    const t = param && checker.getTypeOfSymbolAtLocation(param, sf);
    out[name] = t ? fields(t, 0) : {};
    // HTML 속성을 그대로 받는 것 가운데 모양이 바뀌는 것
    if (t) for (const k of ['disabled', 'readOnly', 'required']) if (!out[name][k] && checker.getPropertyOfType(t, k)) out[name][k] = [true];
  }
  return out;
}

/** 컴포넌트를 묶되, 요소를 만들 때(jsx)와 상태를 읽을 때(useState)를 가로챌 수 있게 한다 (저장소 파일은 그대로) */
async function traced(names) {
  const { build } = await import('esbuild');
  const plugin = {
    name: 'token-usage',
    setup(b) {
      b.onResolve({ filter: /^react\/jsx-runtime$/ }, ({ importer }) => (importer.includes('/src/ds/') ? { path: 'jsx', namespace: 'token-usage' } : undefined));
      b.onLoad({ filter: /.*/, namespace: 'token-usage' }, () => ({
        contents: `import { jsx as a, jsxs as b, Fragment } from 'react/jsx-runtime'; export { Fragment };
          export const jsx = (t, p, k) => a(globalThis.__tu.made(t, p), p, k); export const jsxs = (t, p, k) => b(globalThis.__tu.made(t, p), p, k);`,
        resolveDir: V2,
      }));
      b.onLoad({ filter: /\/src\/ds\/.*\.tsx$/ }, ({ path }) => {
        let src = readFileSync(path, 'utf8')
          // 상태를 이름과 함께 넘겨 마우스 올림 · 누름 · 포커스 · 열림을 억지로 켠다
          .replace(/const \[(\w+), (\w+)\] = useState(?:<[^(]*>)?\(/g, 'const [$1, $2]: any = globalThis.__tu.state(useState, "$1", ')
          // 줄 · 칸마다 비교하는 상태(hoverKey === k)는 모든 칸이 그 상태인 것으로
          .replace(/\b(\w+(?:Key|Idx)) === (\w+)\b/g, 'globalThis.__tu.same("$1", $1, $2)');
        if (path.endsWith('/shared.tsx')) {
          src = src.replace(/import\.meta\.glob<[^>]*>\([\s\S]*?\);/g, '({} as Record<string, string>);');
          const to = src.replace('return forwardRef(render as', 'return globalThis.__tu.ds(forwardRef, render as');
          if (to === src) throw new Error('토큰 추적: shared.tsx의 ds()가 바뀌어 컴포넌트를 구분할 수 없음');
          src = to;
        }
        return { contents: src, loader: 'tsx' };
      });
    },
  };
  const out = await build({
    stdin: { contents: `${names.map((n) => `export * as ${n} from './src/ds/components/${n}.tsx';`).join('\n')} export { renderToStaticMarkup } from 'react-dom/server'; export { createElement } from 'react';`, resolveDir: V2, loader: 'ts' },
    bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', plugins: [plugin], logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' },
  });
  return out.outputFiles[0].text;
}

/** 억지로 켜 볼 상태. other = 이름을 모르는 켜고 끄기(목록 열림 · 비밀번호 보기 등) */
const MODES = [
  {},
  { hover: true },
  { hover: true, pressed: true },
  { focus: true },
  { other: true },
  { other: true, hover: true },
  { other: true, hover: true, pressed: true },
  { other: true, focus: true },
];

/** 값이 서로 맞아야 그려지는 것: 고른 옵션 · 오늘을 고른 날 · 고를 수 없는 기간 */
const DAY = { monthLabel: '2026.10', today: '2026.10.15' };
const EXTRA = {
  Select: ['v0', 'v1'].map((defaultValue) => ({ state: 'open', defaultValue, options: [{ value: 'v0' }, { value: 'v1', disabled: true }] })),
  Calendar: [
    { ...DAY, defaultValue: { start: '2026.10.15' } },
    { ...DAY, selectionMode: 'range', defaultValue: { start: '2026.10.12', end: '2026.10.18' } },
    { ...DAY, selectionMode: 'range', defaultValue: { start: '2026.10.12', end: '2026.10.18' }, max: '2026.10.13' },
  ],
};
/** 화면에서 크기를 재야 생기는 상태 (그려 보는 것만으로는 비어 있음) */
const MEASURED = { bar: { ratio: 50, pos: 0 } };

/** 추적 결과: 컴포넌트 이름 → 쓰는 토큰(이름순) */
export async function tokenUsage() {
  const graph = tokenGraph();
  const known = new Set(graph.keys());
  const names = readdirSync(`${V2}src/ds/components`).filter((x) => x.endsWith('.tsx')).map((f) => f.replace(/\.tsx$/, '')).sort();
  const used = Object.fromEntries(names.map((n) => [n, new Set()]));
  const files = Object.fromEntries(names.map((n) => [n, strip(read(`src/ds/components/${n}.tsx`))]));
  /** 다른 컴포넌트가 가져다 쓰는 이름 (Modal의 OverlayBackdrop · overlayBox …) */
  const shared = new Set(Object.values(files).flatMap((t) => [...t.matchAll(/^import \{([^}]*)\} from '\.\/[A-Z]\w*';$/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim()))));

  let owner = null; // 지금 요소를 만들고 있는 컴포넌트 { name, given: 밖에서 넘겨받은 토큰 }
  let mode = MODES[0];
  const comps = new Map(); // DS 컴포넌트 → 이름
  const run = (who, fn) => {
    const prev = owner;
    owner = who;
    try {
      return fn();
    } finally {
      owner = prev;
    }
  };
  /** 속성 값(글 · style 객체 · 배열)에 든 토큰. React 요소는 그것을 만들 때 이미 적었다 */
  const find = (v, out = new Set()) => {
    if (typeof v === 'string') {
      if (v.includes('var(--')) for (const m of v.matchAll(/var\(--([a-z0-9-]+)\)/g)) {
        if (known.has(m[1])) out.add(m[1]);
        // 글자 스타일을 한 번에 쓰는 이름(var(--font-label-14-400))은 다섯 토큰을 모두 쓴다
        if (FONT_ALL.test(m[1])) for (const p of FONT) if (known.has(`${m[1]}-${p}`)) out.add(`${m[1]}-${p}`);
      }
    } else if (Array.isArray(v)) for (const x of v) find(x, out);
    else if (v && typeof v === 'object' && !v.$$typeof && Object.getPrototypeOf(v) === Object.prototype) for (const x of Object.values(v)) find(x, out);
    return out;
  };
  globalThis.__tu = {
    ds: (forwardRef, render) => {
      // 쓰는 쪽이 넘긴 토큰(Snackbar가 Button에 준 색)은 넘긴 쪽 것이라 받은 컴포넌트에 적지 않는다
      const C = forwardRef((p, r) => run(comps.has(C) ? { name: comps.get(C), given: find(p) } : null, () => render(p, r)));
      return C;
    },
    made: (type, props) => {
      if (!owner) return type;
      for (const n of find(props)) if (!owner.given.has(n)) used[owner.name].add(n);
      if (typeof type !== 'function') return type;
      // 도우미 컴포넌트(FocusRing · FixedLayer …)가 만드는 요소는 그것을 쓴 컴포넌트 것
      const who = owner;
      return (p) => run(who, () => type(p));
    },
    state: (useState, name, init) => {
      const [v, set] = useState(init);
      // 열림 · 닫힘(parts/Presence): 닫힌 것은 사라지는 중인 모습으로 그려 exit-* 토큰까지 모은다
      if (name === 'stay') return [{ ...v, gone: false, round: 1 }, set];
      // 선택이 막 바뀐 순간(RemoveChip의 ×)의 앞 색
      if (name === 'was') return [mode.hover ? !v : v, set];
      if (/^(hover|pressed)$/.test(name)) return [!!mode[name], set];
      if (/^(focused|focusVisible|keyNav)$/.test(name)) return [!!mode.focus, set];
      if (name === 'active' && mode.focus) return [0, set];
      if (mode.other && MEASURED[name]) return [MEASURED[name], set];
      return [v === false && mode.other ? true : v, set];
    },
    same: (name, key, x) => (/^hover/.test(name) && mode.hover) || (/^press/.test(name) && mode.pressed) || (/^ring/.test(name) && mode.focus) || key === x,
  };
  const quiet = [console.warn, console.error];
  console.warn = console.error = () => {};
  const failed = [];
  let drawn = 0;
  try {
    const mod = { exports: {} };
    new Function('module', 'exports', 'require', await traced(names))(mod, mod.exports, createRequire(import.meta.url));
    const { renderToStaticMarkup, createElement } = mod.exports;
    for (const n of names) comps.set(mod.exports[n][n], n);
    const data = Object.fromEntries(json('components/index.json').components.map((k) => [pascal(k), readComponent(V2, k)]));
    // 같은 파일에서 함께 내보내는 도우미(StepsItem · PopoverText …)도 그 컴포넌트 것으로 그린다. 다른 컴포넌트가 가져다 쓰는 것(OverlayBackdrop …)은 가져다 쓴 쪽에서 그려진다
    const entries = names.flatMap((file) => Object.keys(mod.exports[file]).filter((n) => n === file || (/^[A-Z]\w*[a-z]/.test(n) && typeof mod.exports[file][n] === 'function' && !shared.has(n))).map((name) => ({ name, file })));
    const props = await propValues(entries);
    for (const { name, file } of entries) {
      const C = mod.exports[file][name];
      const P = Object.entries(props[name]);
      const pick = (f) => Object.fromEntries(P.map(([k, L]) => [k, f(L)]).filter(([, v]) => v !== undefined));
      const list = pick((L) => L.find(Array.isArray));
      const on = pick((L) => (L.includes(true) ? true : undefined));
      // 보이기 속성만 켬 (사용 불가 · 읽기 전용과 겹치면 그 색만 보인다)
      const shown = Object.fromEntries(Object.keys(on).filter((k) => k.startsWith('show')).map((k) => [k, true]));
      const off = pick((L) => (L.includes(false) ? false : undefined));
      const calls = pick((L) => L.find((v) => typeof v === 'function'));
      const each = P.flatMap(([k, L]) => L.filter((v) => typeof v !== 'function').map((v) => ({ [k]: v })));
      // 문서 예시 값(고른 날짜 · 입력한 글)
      const { '*': any, ...samples } = C.meta?.samples || {};
      const metas = [{ ...C.meta?.texts, ...any }, ...Object.values(samples).map((x) => ({ ...C.meta?.texts, ...any, ...x }))];
      // Figma 변형. 자료가 없는 컴포넌트(DateField)는 고르는 속성을 모두 곱해 만든다
      const variants = name !== file ? [] : data[name]?.variants?.length
        ? data[name].variants.map((v) => Object.fromEntries(Object.entries(v.props || {}).map(([k, x]) => [k, value(x)])))
        : P.filter(([k, L]) => /^(size|state|importance|invalid|disabled|readOnly)$/.test(k) && L.every((v) => typeof v !== 'function')).reduce((all, [k, L]) => all.flatMap((v) => L.map((x) => ({ ...v, [k]: x }))), [{}]);
      const seen = new Set();
      const draw = (p, m = MODES[0]) => {
        const k = JSON.stringify([MODES.indexOf(m), p, Object.keys(p).filter((x) => typeof p[x] === 'function')]);
        if (seen.has(k)) return;
        seen.add(k);
        mode = m;
        const el = comps.has(C) ? createElement(C, p) : createElement(() => run({ name: file, given: new Set() }, () => C(p)));
        try {
          renderToStaticMarkup(el);
          drawn++;
        } catch (e) {
          failed.push(`${name}: ${String(e.message).slice(0, 120)}`);
        }
      };
      // 속성 하나씩 · 모두 켬 · 모두 끔 × 상태, 그리고 속성 둘씩
      for (const s of [{}, calls, list, on, shown, off, ...metas, ...(EXTRA[name] || []), ...each, ...metas.flatMap((x) => each.map((y) => ({ ...x, ...calls, ...y }))), ...each.map((x) => ({ ...on, ...x }))]) for (const m of MODES) draw(s, m);
      each.forEach((x, i) => each.slice(i + 1).forEach((y) => draw({ ...x, ...y })));
      // 변형마다: 그대로 · 켜고 끄기 속성 · 항목 목록 · 예시 값, 그리고 상태(변형이 정한 state는 빼고 실제로 올리고 누른 것처럼)
      for (const v of variants) {
        for (const s of [{}, list, on, off, ...metas]) draw({ ...s, ...v });
        const { state: _, ...free } = v;
        for (const m of MODES) for (const s of [{}, { ...metas[0], ...calls, ...list, ...shown }, metas[metas.length - 1]]) draw({ ...s, ...free }, m);
      }
    }
  } finally {
    [console.warn, console.error] = quiet;
    delete globalThis.__tu;
  }
  // 코드에 이름 그대로 적혔는데 한 번도 그려지지 않은 것. 쓰는 곳을 빠뜨리지 않게 그 컴포넌트에 적고 알려 준다 (EXTRA에 그리는 조건을 더하면 된다)
  const missed = [];
  for (const n of names) {
    const own = [...decls(files[n])].filter(([d]) => d === n || !shared.has(d)).map(([, t]) => t).join('\n');
    for (const t of literals(own, known)) if (!used[n].has(t) && !(FONT_ALL.test(t) && used[n].has(`${t}-size`))) missed.push([n, t]);
    // 상태 앞부분(tokState)은 딸린 상태가 하나도 그려지지 않았을 때만
    for (const m of own.matchAll(/['"`]([a-z][a-z0-9-]+)['"`]/g)) if (!known.has(m[1]) && known.has(`${m[1]}-default`) && ![...used[n]].some((t) => t.startsWith(`${m[1]}-`))) missed.push([n, `${m[1]}-default`]);
  }
  for (const [n, t] of missed) used[n].add(t);
  const components = Object.fromEntries(names.map((n) => [n, [...used[n]].sort()]));

  // 블록 미리보기(SB라이브러리 · 직접 해보기)에 이름 그대로 적힌 것
  const blocks = new Set();
  for (const d of readdirSync(`${V2}src/site/sbp`, { recursive: true }).filter((x) => /\.(tsx?|css)$/.test(x))) {
    const t = strip(read(`src/site/sbp/${d}`));
    for (const n of literals(t, known)) blocks.add(n);
    // 크기 등을 끼워 넣는 이름(tok(`modal-${size}-size-width`))은 그 자리에 맞는 토큰을 모두
    for (const m of t.matchAll(/`([a-z][a-z0-9-]*-\$\{[^`]*)`/g)) if (/^[a-z0-9-]*$/.test(m[1].replace(/\$\{[^}]*\}/g, ''))) {
      const re = new RegExp(`^${m[1].replace(/\$\{[^}]*\}/g, '[a-z0-9]+')}$`);
      for (const n of known) if (re.test(n)) blocks.add(n);
    }
  }

  // 여러 토큰으로 만든 값(그림자 = 위치 · 흐림 · 색). variables.json에는 참조가 하나만 들어가 따로 적는다
  const parts = Object.fromEntries([...graph].filter(([n, r]) => r.length > 1 && !FONT_ALL.test(n)));
  return { components, blocks: [...blocks].filter((n) => !FONT_ALL.test(n)).sort(), parts, graph, drawn, failed: [...new Set(failed)], missed: missed.map((x) => x.join(': ')) };
}

/** 저장하는 모양: 컴포넌트마다 한 줄 (바뀐 컴포넌트만 diff에 보이게) */
export function usageText({ components, blocks, parts }) {
  const row = ([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`;
  return `{
  "$description": "토큰 추적: DS라이브러리 컴포넌트가 쓰는 토큰. v2 폴더에서 node scripts/build_token_usage.mjs로 만든다 (손으로 고치지 않음, npm run build:v2가 먼저 다시 만든다).",
  "components": {
${Object.entries(components).map(row).join(',\n')}
  },
  "blocks": ${JSON.stringify(blocks)},
  "parts": ${JSON.stringify(parts)}
}
`;
}
