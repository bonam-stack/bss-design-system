// 소스 점검: CLAUDE.md 코드 규칙(헥스 · px 금지, 토큰만) · 없는 토큰/아이콘 · Figma 속성 ↔ React 속성(이름 · 선택지 · 기본값) · 내보내기 · 가이드 · meta
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { V2, allow, component, componentKeys, readJson, report } from './lib.mjs';
import { validate } from './schema.mjs';

export default function source() {
  const r = report('소스 점검 (토큰 · 아이콘 · 속성)');
  const css = readFileSync(V2 + 'tokens/ds/tokens.css', 'utf8') + readFileSync(V2 + 'tokens/interaction/interaction.css', 'utf8');
  const tokens = new Set([...css.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1].slice(2)));
  const icons = new Set();
  const walk = (d, p = '') => { for (const f of readdirSync(d, { withFileTypes: true })) f.isDirectory() ? walk(d + '/' + f.name, p + f.name + '/') : f.name.endsWith('.svg') && icons.add(p + f.name.replace(/\.svg$/, '')); };
  walk(V2 + 'icons/svg');
  const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const files = [
    ...readdirSync(V2 + 'src/ds/components').map((f) => ['components/' + f, f]),
    ...readdirSync(V2 + 'src/ds/parts').map((f) => ['parts/' + f, f]),
    ['shared.tsx', 'shared.tsx'],
    ['field.tsx', 'field.tsx'],
  ].filter(([, f]) => f.endsWith('.tsx'));
  for (const [path, f] of files) {
    const src = strip(readFileSync(V2 + 'src/ds/' + path, 'utf8'));
    const ok = allow.numbers[f] || [];
    for (const m of src.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) r.fail(`${f}: 헥스 색 ${m[0]} (tok()로)`);
    for (const m of src.matchAll(/\b\d+(\.\d+)?px\b/g)) r.fail(`${f}: px 값 ${m[0]} (tok()로)`);
    // 글꼴: 글꼴 이름을 적지 않고 글자 스타일 토큰(textStyle · font)으로만. 직접 적은 fontFamily · font 줄임 속성 금지
    for (const m of src.matchAll(/\b(?:Pretendard|Noto Sans|Malgun Gothic|Apple SD Gothic|Roboto|Arial|Helvetica|serif|monospace)\b/g)) if (!/sans-serif/.test(src.slice(m.index - 5, m.index + 10))) r.fail(`${f}: 글꼴 이름 ${m[0]} (textStyle('…')로)`);
    for (const m of src.matchAll(/\bfontFamily\s*:\s*([^,}\n]+)/g)) if (!/tok\(/.test(m[1])) r.fail(`${f}: fontFamily를 직접 적음 ${m[1].trim()} (textStyle('…')로)`);
    for (const m of src.matchAll(/(?<![\w-])font\s*:\s*['"`](?!inherit['"`])/g)) r.fail(`${f}: font 줄임 속성을 직접 적음 (textStyle('…')로, 부모 글자를 그대로 쓸 때만 'inherit')`);
    for (const m of src.matchAll(/\b(width|height|gap|padding|margin|top|left|right|bottom|fontSize|borderRadius|minWidth|minHeight|maxWidth|maxHeight)\s*:\s*(-?\d+(\.\d+)?)\s*[,}]/g))
      if (!['0', '1'].includes(m[2]) && !ok.includes(`${m[1]}: ${m[2]}`)) r.fail(`${f}: 숫자 치수 ${m[1]}: ${m[2]} (tok()로)`);
    for (const m of src.matchAll(/\btok\(\s*'([a-z0-9-]+)'\s*\)/g)) if (!tokens.has(m[1])) r.fail(`${f}: 없는 토큰 ${m[1]}`);
    for (const m of src.matchAll(/\btokState\(\s*'([a-z0-9-]+)'/g)) if (![...tokens].some((t) => t.startsWith(m[1] + '-'))) r.fail(`${f}: 없는 상태 토큰 ${m[1]}-*`);
    for (const m of src.matchAll(/\btok\(\s*`([^`]+)`\s*\)/g)) {
      const re = new RegExp('^' + m[1].replace(/\$\{[^}]+\}/g, '[a-z0-9-]+') + '$');
      if (![...tokens].some((t) => re.test(t))) r.fail(`${f}: 맞는 토큰이 없는 식 ${m[1]}`);
    }
    for (const m of src.matchAll(/(?:name|icon|leadingIcon|trailingIcon)\s*[=:]\s*['"]((?:line|filled|colored)\/[a-z0-9-]+)['"]/g)) if (!icons.has(m[1])) r.fail(`${f}: 없는 아이콘 ${m[1]}`);
  }
  const index = readFileSync(V2 + 'src/ds/index.ts', 'utf8');
  const compSchema = readJson(V2 + 'components/schema/component.schema.json');
  const guideSchema = readJson(V2 + 'components/schema/guide.schema.json');
  const compGroups = readJson(V2 + 'catalog/catalog.json').meta.compGroups || [];
  for (const key of componentKeys()) {
    const Comp = key.replace(/(^|-)([a-z])/g, (_, __, c) => c.toUpperCase());
    const file = `${V2}src/ds/components/${Comp}.tsx`;
    if (!existsSync(file)) { r.fail(`${key}: React 파일 없음 (src/ds/components/${Comp}.tsx)`); continue; }
    const src = readFileSync(file, 'utf8');
    if (!new RegExp(`\\b${Comp}\\b`).test(index)) r.fail(`${key}: src/ds/index.ts에서 내보내지 않음`);
    if (!existsSync(`${V2}components/${key}/guide.json`)) r.fail(`${key}: guide.json 없음`);
    // 컴포넌트 소스 스키마 (v2/components/schema): component.json · guide.json 모양, 폴더 이름 = key, 묶음 = catalog compGroups
    else {
      const g = readJson(`${V2}components/${key}/guide.json`);
      for (const e of validate(guideSchema, g)) r.fail(`${key}/guide.json: ${e}`);
      if (g.group && !compGroups.includes(g.group)) r.fail(`${key}/guide.json: 묶음 ${g.group}가 catalog.json meta.compGroups(${compGroups.join(' · ')})에 없음`);
    }
    for (const e of validate(compSchema, component(key))) r.fail(`${key}/component.json: ${e}`);
    if (component(key).key !== key) r.fail(`${key}/component.json: key ${component(key).key}가 폴더 이름과 다름`);
    // 가벼운 본문(component.json)에는 레이어를 두지 않고, 레이어 원본은 layers.json(변형 nodeId → 레이어)에만
    {
      const raw = readJson(`${V2}components/${key}/component.json`);
      if (raw.variants.some((v) => v.layer)) r.fail(`${key}/component.json: 레이어가 들어 있음 → layers.json으로 (scripts/lib/component-files.mjs writeComponent)`);
      const lp = `${V2}components/${key}/layers.json`;
      if (existsSync(lp)) {
        const l = readJson(lp);
        if (l.key !== key) r.fail(`${key}/layers.json: key ${l.key}가 폴더 이름과 다름`);
        const ids = new Set(raw.variants.map((v) => v.nodeId));
        const stray = Object.keys(l.layers || {}).filter((id) => !ids.has(id));
        if (stray.length) r.fail(`${key}/layers.json: component.json 변형에 없는 nodeId ${stray.slice(0, 3).join(' · ')}`);
      }
    }
    if (!/\.meta\s*=/.test(src)) r.fail(`${key}: ${Comp}.meta 없음`);
    const c = component(key);
    if (!c.figma?.componentKey) r.fail(`${key}: Figma 컴포넌트 키 없음`);
    const iface = (src.match(new RegExp(`export interface ${Comp}Props[\\s\\S]*?\\n}`)) || [''])[0];
    const sig = (src.match(new RegExp(`function ${Comp}\\(\\{([\\s\\S]*?)\\}\\s*:`)) || ['', ''])[1];
    for (const p of c.props || []) {
      if (p.type === 'slot' || p.type === 'instance') continue;
      if (!new RegExp(`\\b${p.name}\\??:`).test(iface)) { r.fail(`${key}: Figma 속성 ${p.name}(${p.type})가 코드 Props에 없음`); continue; }
      if (p.type === 'variant' && p.options) {
        const line = (iface.match(new RegExp(`\\b${p.name}\\??:([^;]+);`)) || ['', ''])[1];
        const opts = [...line.matchAll(/'([^']+)'/g)].map((m) => m[1]);
        if (opts.length) {
          const miss = p.options.filter((o) => !opts.includes(o));
          if (miss.length) r.fail(`${key}: ${p.name} 선택지 ${miss.join(' · ')}가 코드에 없음`);
          const extra = opts.filter((o) => !p.options.includes(o));
          if (extra.length) r.fail(`${key}: ${p.name} 코드에만 있는 선택지 ${extra.join(' · ')}`);
        }
      }
      const dm = sig.match(new RegExp(`\\b${p.name}\\s*=\\s*([^,]+?)(?:,|$)`));
      if (dm && p.default != null && p.name !== 'state' && p.type !== 'text') {
        const v = dm[1].trim().replace(/^'|'$/g, '');
        if (v !== String(p.default) && !v.startsWith('`') && !v.includes('(')) r.fail(`${key}: 기본값 ${p.name} 코드 ${v} · Figma ${p.default}`);
      }
    }
  }
  // 맥은 파일 이름의 대소문자를 가리지 않는다. 한 폴더에 확장자를 뺀 이름이 대소문자만 다른 파일 · 폴더가 있으면(BlockSpec.tsx · blockspec.ts)
  // '../sbp/BlockSpec'이 맥에서만 blockspec.ts로 풀려 화면 전체가 하얗게 나온다(12-23). 리눅스 · CI에서는 드러나지 않으므로 이름으로 막는다.
  const caseWalk = (d) => {
    const seen = new Map();
    for (const f of readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) caseWalk(d + '/' + f.name);
      const stem = f.isDirectory() ? f.name : f.name.replace(/\..*$/, '');
      const k = stem.toLowerCase();
      if (seen.has(k) && seen.get(k) !== stem) r.fail(`${d.slice(V2.length)}: ${seen.get(k)} · ${stem} — 이름이 대소문자만 다름 (맥에서는 가져오기가 엉뚱한 파일로 풀려 화면이 하얗게 나옴, 이름을 바꿀 것)`);
      else seen.set(k, stem);
    }
  };
  caseWalk(V2 + 'src');
  caseWalk(V2 + 'scripts');
  return r.done();
}
