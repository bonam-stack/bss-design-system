// 플러그인 추출 요약값(figma-plugin-extract.mjs hash 결과)과 저장소 component.json을 비교한다.
//   node v2/scripts/compare-extract.mjs <hash 결과 JSON 파일>
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { readComponent } from './lib/component-files.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const fig = JSON.parse(readFileSync(process.argv[2], 'utf8'));
function sortDeep(x) { if (Array.isArray(x)) return x.map(sortDeep); if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x).sort()) o[k] = sortDeep(x[k]); return o; } return x; }
function fnv(s) { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
function canon(n) { const o = {}; for (const k of Object.keys(n)) { if (k === 'children' || k === 'id') continue; if (k === 'main') { o.main = { id: n.main.id, name: n.main.name }; if (n.main.set) o.main.set = { id: n.main.set.id, name: n.main.set.name }; continue; } o[k] = n[k]; } const kids = n.visible === false ? [] : n.children || []; o.kids = n.children ? kids.map((c) => c.id) : null; return JSON.stringify(sortDeep(o)); }
function vhash(L) { let s = ''; const walk = (n) => { s += n.id + '=' + fnv(canon(n)) + ';'; if (n.visible !== false) (n.children || []).forEach(walk); }; walk(L); return fnv(s); }
const tokStr = (c) => c.tokens.map((t) => t.figma + '=' + t.value + (t.alias ? '>' + t.alias : '')).join('|');
let bad = 0;
for (const [key, f] of Object.entries(fig)) {
  const c = readComponent(root, key);
  const diff = c.variants.filter((v) => f.variants[v.nodeId] !== vhash(v.layer)).map((v) => v.nodeId);
  const missing = Object.keys(f.variants).filter((id) => !c.variants.some((v) => v.nodeId === id));
  const props = fnv(JSON.stringify(sortDeep(c.props))) === f.props;
  const ts = tokStr(c);
  const tokens = `${ts.length}:${fnv(ts)}` === f.tokens;
  const styles = c.textStyles.map((s) => s.name).join(',') === f.textStyles;
  const ok = !diff.length && !missing.length && props && tokens && styles && !f.unknownVariables.length;
  if (!ok) bad++;
  console.log(`${ok ? '같음' : '다름'} ${key}: 변형 ${c.variants.length} · 다른 변형 ${diff.length}${missing.length ? ` · 저장소에 없는 변형 ${missing.length}` : ''} · 속성 ${props ? '같음' : '다름'} · 토큰 ${tokens ? '같음' : '다름'} · 글자 스타일 ${styles ? '같음' : '다름'}${f.unknownVariables.length ? ` · 모르는 변수 ${f.unknownVariables.length}` : ''}`);
  if (diff.length) console.log('  다른 변형:', diff.slice(0, 8).join(' '));
}
process.exit(bad ? 1 : 0);
