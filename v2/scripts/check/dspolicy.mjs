// 컴포넌트 정책과 다른 점 점검 (v2/catalog/ds-policy-check.json — 컴포넌트 페이지 '정책과 다른 점' · 디스크립션 창 번호 표시)
// 모든 컴포넌트를 점검했는지(다른 점이 없으면 items: []), 칸 모양, 디스크립션 번호(nums)가 그 컴포넌트 디스크립션에 있는지,
// 인용(quote)이 원문에 그대로 있는지 확인한다. 원문(코드 · 스펙 · 정책 · UX 가이드)이 바뀌어 인용이 사라지면 실패 → 그 컴포넌트를 다시 점검하고 항목을 고치거나 뺀다.
//   지금 동작(impl): fact(글) · code(v2/src/ds 아래 파일) · comp(component.json + guide.json)
//   정책(policy): policy(UX-<KEY>-NN, 포털이 guide.json policy의 rules → do → dont 순서로 매긴 번호의 그 글) · rule(UX 패턴 가이드 권장 · 금지 판정 코드의 그 글) · ux(가이드 문서)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { V2, componentKeys, readJson, report } from './lib.mjs';

/** JSON 안의 글을 모두 이어 붙인다 (sbcheck.mjs와 같음) */
const text = (o) => {
  const out = [];
  const walk = (v) => (typeof v === 'string' ? out.push(v) : v && typeof v === 'object' ? Object.values(v).forEach(walk) : null);
  walk(o);
  return out.join('\n').replace(/\u200b/g, '');
};

/** 컴포넌트 정책 글 목록 (store.ts guide(): rules → do → dont, 번호 = 자리 + 1) */
const policyRules = (k) => {
  const p = V2 + `components/${k}/guide.json`;
  if (!existsSync(p)) return null;
  const pl = readJson(p).policy || {};
  const t = (x) => (typeof x === 'string' ? x : x.text);
  return [...(pl.rules || []).map((r) => `${r.name}: ${r.desc}`), ...(pl.do || []).map(t), ...(pl.dont || []).map(t)];
};

/** UX 패턴 가이드 권장 · 금지 판정 코드 → 그 줄 글 */
function guideRuleText() {
  const m = {};
  const dir = V2 + 'guides/ux-pattern/docs/';
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const d = readJson(dir + f);
    for (const side of ['do', 'dont'])
      (d.ruleIds?.[side] || []).forEach((id, i) => {
        const x = d[side]?.[i];
        if (x != null) m[id] = typeof x === 'string' ? x : x.text || '';
      });
  }
  return m;
}

const IMPL = ['fact', 'code', 'comp'];
const POLICY = ['policy', 'rule', 'ux'];

export default function dspolicy() {
  const r = report('컴포넌트 정책과 다른 점 (번호 · 인용)');
  const file = V2 + 'catalog/ds-policy-check.json';
  if (!existsSync(file)) {
    r.fail('catalog/ds-policy-check.json 없음');
    return r.done();
  }
  const data = readJson(file);
  const comps = data.components || {};
  const keys = componentKeys();
  const rules = guideRuleText();
  const comp = (c) => ['component.json', 'guide.json'].map((f) => V2 + `components/${c}/${f}`).filter(existsSync).map((f) => text(readJson(f))).join('\n') || null;
  const ux = (c) => (existsSync(V2 + `guides/ux-pattern/docs/${c}.json`) ? text(readJson(V2 + `guides/ux-pattern/docs/${c}.json`)) : null);
  const code = (c) => (c && !c.includes('..') && existsSync(V2 + 'src/ds/' + c) ? readFileSync(V2 + 'src/ds/' + c, 'utf8') : null);
  for (const k of keys) if (!comps[k]) r.fail(`${k}: 점검 결과가 없음 — 정책과 비교해 다른 점을 적거나, 없으면 items: []`);
  for (const [k, c] of Object.entries(comps)) {
    if (!keys.includes(k)) {
      r.fail(`${k}: 없는 컴포넌트`);
      continue;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.checked || '')) r.fail(`${k}: checked 날짜(YYYY-MM-DD) 없음`);
    if (!Array.isArray(c.items)) {
      r.fail(`${k}: items 배열 없음`);
      continue;
    }
    const descFile = V2 + `catalog/ds-descriptions/c-${k}.json`;
    const nums = existsSync(descFile) ? (readJson(descFile)[`c-${k}`]?.rows || []).map((x) => x.num) : [];
    c.items.forEach((it, i) => {
      const at = `${k} #${i + 1} ${it.topic || ''}`;
      if (!['conflict', 'check'].includes(it.level)) r.fail(`${at}: level은 conflict · check`);
      if (!it.topic || !it.why) r.fail(`${at}: topic · why 필요`);
      if (!Array.isArray(it.nums) || !it.nums.length) r.fail(`${at}: nums(디스크립션 번호) 필요`);
      else for (const n of it.nums) if (!nums.includes(n)) r.fail(`${at}: 디스크립션에 없는 번호 ${n} (catalog/ds-descriptions/c-${k}.json)`);
      if (!it.impl?.length || !it.policy?.length) r.fail(`${at}: impl(지금 동작) · policy(정책) 근거가 하나 이상 필요`);
      for (const [side, list, kinds] of [['impl', it.impl || [], IMPL], ['policy', it.policy || [], POLICY]]) {
        for (const s of list) {
          if (!kinds.includes(s.kind)) {
            r.fail(`${at}: ${side}의 kind는 ${kinds.join(' · ')} (지금 ${s.kind})`);
            continue;
          }
          if (s.kind === 'fact') {
            if (!s.text) r.fail(`${at}: fact에 text 없음`);
            continue;
          }
          if (!s.quote) {
            r.fail(`${at}: quote 없음 (${s.kind} ${s.code})`);
            continue;
          }
          let t = null;
          if (s.kind === 'code') t = code(s.code);
          else if (s.kind === 'comp') t = comp(s.code);
          else if (s.kind === 'ux') t = ux(s.code);
          else if (s.kind === 'rule') t = rules[s.code] ?? null;
          else {
            const m = /^UX-([A-Z]+(?:-[A-Z]+)*)-(\d{2})$/.exec(s.code || '');
            const list2 = m ? policyRules(m[1].toLowerCase()) : null;
            if (!m) r.fail(`${at}: 정책 코드는 UX-<KEY>-NN (지금 ${s.code})`);
            else if (!list2) r.fail(`${at}: ${s.code}의 컴포넌트가 없음`);
            else if (+m[2] < 1 || +m[2] > list2.length) r.fail(`${at}: ${s.code}은 없는 번호 (1~${list2.length})`);
            else t = list2[+m[2] - 1];
            if (!t) continue;
          }
          if (t == null) r.fail(`${at}: 원문 없음 (${s.kind} ${s.code})`);
          else if (!t.includes(s.quote)) r.fail(`${at}: 인용이 원문에 없음 (${s.kind} ${s.code}) "${s.quote}" — 원문이 바뀌었으면 다시 점검`);
        }
      }
    });
  }
  return r.done();
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) process.exit(dspolicy() ? 1 : 0);
