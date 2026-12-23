// 인터랙션 토큰 검사: 원본 ↔ CSS가 같은지, 이름 · 참조 · 짝이 맞는지, 컴포넌트가 규칙(tokens/interaction/guide.json의 check: auto)을 지키는지,
// 그리고 토큰 추적 자료(catalog/token-usage.json)가 지금 코드와 같은지. 화면 없이 돈다 (run.mjs --fast에 들어 있음).
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { V2, readJson, report } from './lib.mjs';
import { flatten, roles, toCss, usesRole } from '../../src/site/interaction-core.js';
import { tokenUsage, usageText } from '../lib/token-usage.mjs';

const read = (p) => readFileSync(V2 + p, 'utf8');
const strip = (s) => s.replace(/(^|[^:])\/\/.*$/gm, '$1').replace(/\/\*[\s\S]*?\*\//g, '');

/** i부터 그 속성 값 끝까지 (괄호 밖의 쉼표 · 닫는 괄호 · 세미콜론 앞까지. 여러 줄이어도 됨) */
function valueAt(src, i) {
  let depth = 0;
  let quote = '';
  let j = i;
  for (; j < src.length; j++) {
    const c = src[j];
    if (quote) { if (c === '\\') j++; else if (c === quote) quote = ''; continue; }
    if (`'"\``.includes(c)) quote = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) { if (!depth--) break; }
    else if (!depth && (c === ',' || c === ';')) break;
  }
  return src.slice(i, j).trim();
}
/** 움직임을 끄는 값만 있는 식: undefined · 'none' · off ? 'none' : undefined */
const OFF = `(?:undefined|null|'none'|"none")`;
const isOff = (v) => new RegExp(`^(?:[^?]+\\?\\s*${OFF}\\s*:\\s*)*${OFF}$`).test(v);

/** 컴포넌트 소스 한 개에서 규칙을 어긴 곳 (검사를 시험할 수 있게 따로 둔다) */
export function motionFaults(src, list) {
  const bad = [];
  const role = new Map(roles(list).map((r) => [r.role, r]));
  // MOTION-01: 시간 · 곡선을 직접 적지 않는다. 기다리는 시간(setTimeout 등)은 숫자라 걸리지 않는다
  for (const m of src.matchAll(/\b\d+(?:\.\d+)?m?s\b|\$\{[^{}]*\}ms\b/g)) bad.push(`MOTION-01 시간을 직접 적음 ${m[0]} (motion('역할', …)로)`);
  for (const m of src.matchAll(/cubic-bezier\(|\b(?:ease-in-out|ease-in|ease-out)\b|['"`\s](?:ease|linear)['"`\s,]|\blinear\(|\bsteps\(\s*\d/g)) bad.push(`MOTION-01 곡선을 직접 적음 ${m[0].trim()} (motion('역할', …)로)`);
  // MOTION-03: transition은 motion()으로만 (끄는 값 undefined · 'none'은 됨). 요소에 직접 걸거나 Web Animations로 만들지 않는다
  for (const m of src.matchAll(/\btransition['"]?\s*:\s*/g)) {
    const v = valueAt(src, m.index + m[0].length);
    if (!/\bmotion\(/.test(v) && !isOff(v)) bad.push(`MOTION-03 transition을 motion() 없이 씀: ${v.replace(/\s+/g, ' ').slice(0, 60)}`);
  }
  for (const m of src.matchAll(/[{,]\s*transition\s*(?=[,}])/g)) bad.push(`MOTION-03 transition을 줄여 씀 (transition: motion('역할', …)로 적는다)`);
  for (const m of src.matchAll(/\.style\.(?:transition|animation)\w*\s*=(?!=)|\bsetProperty\(\s*['"`](?:transition|animation)|\.animate\(/g)) bad.push(`MOTION-03 요소에 직접 움직임을 검 ${m[0].trim()} (style의 transition: motion('역할', …)로)`);
  for (const m of src.matchAll(/\b(?:transition(?:Duration|TimingFunction|Property|Delay)|animation\w*)\s*:/g)) bad.push(`MOTION-03 ${m[0].replace(':', '').trim()}을 따로 적음 (transition: motion('역할', …)로)`);
  // MOTION-02: 원값 · 역할 토큰을 tok()으로 바로 부르지 않는다
  for (const m of src.matchAll(/\btok\(\s*['"`](motion-[^'"`]*)/g)) bad.push(`MOTION-02 ${m[1]}을 바로 부름 (motion('역할', …)로)`);
  for (const m of src.matchAll(/var\(\s*(--motion-[^)\s,]*)/g)) bad.push(`MOTION-02 ${m[1]}을 바로 씀 (motion('역할', …)로)`);
  for (const m of src.matchAll(/\bmotion\(\s*([^,)]+)/g)) {
    const name = m[1].trim().match(/^['"]([a-z-]+)['"]$/)?.[1];
    if (!name) bad.push(`motion()의 역할은 글자로 적는다: ${m[1].trim()}`);
    else if (!role.has(name)) bad.push(`없는 역할 motion('${name}')`);
    else if (role.get(name).status !== 'proposed') bad.push(`예정 역할 motion('${name}')을 씀 (원본에서 status를 proposed로 바꾸고 CSS를 다시 만든 뒤에)`);
  }
  return bad;
}

export default async function interaction() {
  const r = report('인터랙션 토큰 · 토큰 추적');
  const json = readJson(V2 + 'tokens/interaction/interaction.tokens.json');
  const guide = readJson(V2 + 'tokens/interaction/guide.json');
  let list;
  try {
    list = flatten(json);
  } catch (e) {
    r.fail(e.message);
    return r.done();
  }
  const R = roles(list);
  const css = read('tokens/interaction/interaction.css');
  if (css !== toCss(list, json.$extensions['com.bss'].version)) r.fail('interaction.css가 원본과 다름 → v2 폴더에서 node scripts/build_interaction_tokens.mjs');

  // 이름 · 참조 · 짝
  const ds = new Set([...read('tokens/ds/tokens.css').matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1]));
  for (const t of list) {
    if (!/^--motion-(duration|easing)-[a-z0-9]+(-[a-z0-9]+)*$/.test(t.name)) r.fail(`${t.name}: 이름은 motion-(duration|easing)-…`);
    if (ds.has(t.name)) r.fail(`${t.name}: DS 전달본에 같은 이름이 생김 → 포털 것을 지우고 전달본 토큰으로 바꾼다`);
    if (!['proposed', 'planned'].includes(t.status)) r.fail(`${t.name}: status는 proposed · planned 중 하나`);
    if (!t.description) r.fail(`${t.name}: 설명 없음`);
    if (t.collection === 'Semantic' && !t.ref) r.fail(`${t.name}: 역할 토큰은 원값 토큰을 가리켜야 함`);
    if (t.collection === 'Primitive' && t.type === 'duration' && t.name !== `--motion-duration-${t.ms}`) r.fail(`${t.name}: 이름과 값(${t.value})이 다름`);
    if (t.curve && (t.curve.length !== 4 || t.curve[0] < 0 || t.curve[0] > 1 || t.curve[2] < 0 || t.curve[2] > 1)) r.fail(`${t.name}: 곡선 값이 잘못됨`);
    if (t.collection === 'Primitive' && !list.some((x) => x.ref === t.name)) r.fail(`${t.name}: 가리키는 역할이 없음`);
    if (t.status === 'proposed' && t.ref && list.find((x) => x.name === t.ref).status !== 'proposed') r.fail(`${t.name}: 적용 중인데 가리키는 ${t.ref}는 예정이라 CSS에 없음`);
  }
  for (const x of R) {
    if (!x.easing) r.fail(`역할 ${x.role}: 곡선 짝이 없음 (MOTION-03)`);
    else if (x.easing.status !== x.status) r.fail(`역할 ${x.role}: 시간과 곡선의 상태가 다름`);
    // MOTION-04: 동작 줄이기
    if (x.status === 'proposed' && !new RegExp(`prefers-reduced-motion: reduce[\\s\\S]*${x.duration.name}: 0ms`).test(css)) r.fail(`역할 ${x.role}: 동작 줄이기에서 0ms가 아님 (MOTION-04)`);
    // MOTION-08: 퇴장 ≤ 등장
    if (x.role.startsWith('enter-')) {
      const out = R.find((y) => y.role === x.role.replace('enter-', 'exit-'));
      if (!out) r.fail(`역할 ${x.role}: 짝이 되는 퇴장 역할이 없음`);
      else if (out.duration.ms > x.duration.ms) r.fail(`역할 ${out.role}(${out.duration.value})이 ${x.role}(${x.duration.value})보다 김 (MOTION-08)`);
    }
  }

  // 컴포넌트가 규칙을 지키는지
  const files = ['components', 'parts'].flatMap((d) => readdirSync(`${V2}src/ds/${d}`).filter((f) => f.endsWith('.tsx')).map((f) => `${d}/${f}`)).concat('field.tsx');
  const src = Object.fromEntries(files.map((f) => [f, strip(read(`src/ds/${f}`))]));
  for (const [f, s] of Object.entries(src)) for (const b of motionFaults(s, list)) r.fail(`${f}: ${b}`);
  // shared.tsx의 포커스 링 · 아이콘은 모든 컴포넌트가 쓴다. motion()을 정의한 줄만 빼고 같은 규칙으로 본다
  const shared = strip(read('src/ds/shared.tsx'));
  const def = /^export const motion = .*$/m;
  if (!def.test(shared)) r.fail('shared.tsx: motion() 정의를 찾지 못함 (이 검사의 정규식을 고친다)');
  for (const b of motionFaults(shared.replace(def, ''), list)) r.fail(`shared.tsx: ${b}`);
  for (const x of R.filter((y) => y.status === 'proposed')) if (!Object.values(src).some((s) => usesRole(s, x.role))) r.fail(`역할 ${x.role}: 적용 중인데 쓰는 컴포넌트가 없음 (planned로 되돌리거나 연결)`);
  const typed = (read('src/ds/shared.tsx').match(/export type MotionRole = ([^;]+);/)?.[1] || '').match(/[a-z-]+/g) || [];
  const live = R.filter((x) => x.status === 'proposed').map((x) => x.role);
  if (typed.slice().sort().join() !== live.slice().sort().join()) r.fail(`shared.tsx MotionRole(${typed.join(' · ')})이 적용 중인 역할(${live.join(' · ')})과 다름`);

  // 규칙 자료
  const ids = guide.rules.map((x) => x.id);
  ids.forEach((id, i) => { if (id !== `MOTION-${String(i + 1).padStart(2, '0')}`) r.fail(`guide.json: 규칙 번호 ${id}가 차례와 다름`); });
  for (const x of guide.rules) if (!['필수', '권장', '금지'].includes(x.kind) || !['figma', 'portal', 'ux'].includes(x.source) || !['auto', 'person'].includes(x.check)) r.fail(`guide.json ${x.id}: kind · source · check 값이 잘못됨`);
  for (const s of guide.states) for (const n of [s.role, s.out].filter(Boolean)) if (!R.some((x) => x.role === n)) r.fail(`guide.json 상태 '${s.state}': 없는 역할 ${n}`);
  for (const p of guide.plan) {
    for (const n of p.role) if (!R.some((x) => x.role === n)) r.fail(`guide.json 연결 ${p.title}: 없는 역할 ${n}`);
    for (const c of p.components) if (!existsSync(`${V2}src/ds/components/${c}.tsx`)) r.fail(`guide.json 연결 ${p.title}: 없는 컴포넌트 ${c}`);
  }
  const planned = new Set(guide.plan.flatMap((p) => p.components));
  for (const f of files.filter((x) => x.startsWith('components/'))) { const c = f.replace(/^components\/|\.tsx$/g, ''); if (!planned.has(c)) r.fail(`guide.json 연결(plan): ${c}가 어느 묶음에도 없음 (움직임을 넣을지 · 제외할지 적는다)`); }
  for (const m of JSON.stringify([guide.states, guide.plan]).matchAll(/MOTION-\d+/g)) if (!ids.includes(m[0])) r.fail(`guide.json: 없는 규칙 ${m[0]}`);

  // 토큰 추적 자료가 지금 코드와 같은지
  const u = await tokenUsage();
  for (const f of u.failed) r.fail(`토큰 추적: ${f}`);
  if (usageText(u) !== read('catalog/token-usage.json')) r.fail('catalog/token-usage.json이 지금 코드와 다름 → v2 폴더에서 node scripts/build_token_usage.mjs');
  return r.done();
}
