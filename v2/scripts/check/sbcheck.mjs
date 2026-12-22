// SB 블록 ↔ DS · UX 패턴 다른 점 점검 (v2/catalog/sb-ds-check.json)
// 인용(quote)이 원문에 그대로 있는지 확인한다. 원문(SB 스펙 · 디스크립션 · DS 컴포넌트 · 블록 · UX 가이드)이 바뀌어
// 인용이 사라지면 실패 → 그 블록을 다시 점검하고 항목을 고치거나 뺀다. SB 원문은 고치지 않는다.
import { existsSync, readdirSync } from 'node:fs';
import { V2, readJson, report } from './lib.mjs';

/** JSON 안의 글을 모두 이어 붙인다 (줄바꿈 · 따옴표는 원래 글자로, 폭 없는 공백은 뺌) */
const text = (o) => {
  const out = [];
  const walk = (v) => (typeof v === 'string' ? out.push(v) : v && typeof v === 'object' ? Object.values(v).forEach(walk) : null);
  walk(o);
  return out.join('\n').replace(/\u200b/g, '');
};

export default function sbcheck() {
  const r = report('SB 블록 ↔ DS · UX 다른 점 (인용 원문 확인)');
  const data = readJson(V2 + 'catalog/sb-ds-check.json');
  const spec = Object.fromEntries(readJson(V2 + 'catalog/sb-patterns-full.json').patterns.map((p) => [p.id, text(p)]));
  for (const p of readJson(V2 + 'catalog/sb-blocks-figma.json').patterns || []) spec[p.id] ??= text(p);
  const known = new Set(readJson(V2 + 'catalog/sb-patterns.json').patterns.map((p) => p.id));
  const descDir = V2 + 'catalog/sb-descriptions/';
  const desc = {};
  for (const f of readdirSync(descDir).filter((f) => f.endsWith('.json'))) for (const [k, v] of Object.entries(readJson(descDir + f))) desc[k] = (desc[k] || '') + '\n' + text(v);
  const catalog = readJson(V2 + 'catalog/catalog.json');
  const block = Object.fromEntries((catalog.items || catalog).filter((i) => i && i.code).map((i) => [i.code, text(i)]));
  const comp = (c) => ['component.json', 'guide.json'].map((f) => V2 + `components/${c}/${f}`).filter(existsSync).map((f) => text(readJson(f))).join('\n') || null;
  const ux = (c) => (existsSync(V2 + `guides/ux-pattern/docs/${c}.json`) ? text(readJson(V2 + `guides/ux-pattern/docs/${c}.json`)) : null);
  const src = (s) => (s.kind === 'spec' ? spec[s.code] : s.kind === 'desc' ? desc[s.code] : s.kind === 'comp' ? comp(s.code) : s.kind === 'block' ? block[s.code] : s.kind === 'ux' ? ux(s.code) : undefined);
  for (const [id, b] of Object.entries(data.blocks)) {
    if (!known.has(id)) r.fail(`${id}: SB라이브러리에 없는 블록`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.checked || '')) r.fail(`${id}: checked 날짜(YYYY-MM-DD) 없음`);
    b.items.forEach((it, i) => {
      const at = `${id} #${i + 1} ${it.topic}`;
      if (!['conflict', 'check'].includes(it.level)) r.fail(`${at}: level은 conflict · check`);
      if (!it.topic || !it.why) r.fail(`${at}: topic · why 필요`);
      if (!it.sb?.length || !it.ds?.length) r.fail(`${at}: sb · ds 인용이 하나 이상 필요`);
      for (const s of [...(it.sb || []), ...(it.ds || [])]) {
        if (s.kind === 'fact') {
          if (!s.text) r.fail(`${at}: fact에 text 없음`);
          continue;
        }
        const t = src(s);
        if (t == null) r.fail(`${at}: 원문 없음 (${s.kind} ${s.code})`);
        else if (!t.includes(s.quote)) r.fail(`${at}: 인용이 원문에 없음 (${s.kind} ${s.code}) "${s.quote}" — 원문이 바뀌었으면 다시 점검`);
      }
    });
  }
  return r.done();
}
