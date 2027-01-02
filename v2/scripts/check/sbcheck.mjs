// SB 블록 점검: ① DS · UX 패턴 다른 점 (v2/catalog/sb-ds-check.json) ② 레이어 ID가 Figma 규칙 그대로인지 (sb-masters)
// 인용(quote)이 원문에 그대로 있는지 확인한다. 원문(SB 스펙 · 디스크립션 · DS 컴포넌트 · 블록 · UX 가이드)이 바뀌어
// 인용이 사라지면 실패 → 그 블록을 다시 점검하고 항목을 고치거나 뺀다. SB 원문은 고치지 않는다.
import { existsSync, readdirSync } from 'node:fs';
import { V2, readJson, report } from './lib.mjs';
import { OUT as KEYS_OUT, buildSbKeys } from '../build_sb_keys.mjs';

/** JSON 안의 글을 모두 이어 붙인다 (줄바꿈 · 따옴표는 원래 글자로, 폭 없는 공백은 뺌) */
const text = (o) => {
  const out = [];
  const walk = (v) => (typeof v === 'string' ? out.push(v) : v && typeof v === 'object' ? Object.values(v).forEach(walk) : null);
  walk(o);
  return out.join('\n').replace(/\u200b/g, '');
};

/** 다른 점 데이터({ blocks: { id: { checked, items } } })의 칸 · 인용 확인. r = report */
function diffs(r, data) {
  const spec = Object.fromEntries(readJson(V2 + 'catalog/sb-patterns-full.json').patterns.map((p) => [p.id, text(p)]));
  const figma = readJson(V2 + 'catalog/sb-blocks-figma.json').patterns || [];
  for (const p of figma) spec[p.id] ??= text(p);
  const known = new Set([...readJson(V2 + 'catalog/sb-patterns.json').patterns.map((p) => p.id), ...figma.map((p) => p.id)]);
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
        else if (!s.quote) r.fail(`${at}: quote 없음 (${s.kind} ${s.code})`);
        else if (!t.includes(s.quote)) r.fail(`${at}: 인용이 원문에 없음 (${s.kind} ${s.code}) "${s.quote}" — 원문이 바뀌었으면 다시 점검`);
      }
    });
  }
}

export default function sbcheck() {
  const r = report('SB 블록 (DS · UX 다른 점 인용 · 레이어 ID 규칙 · 컴포넌트 키)');
  diffs(r, readJson(V2 + 'catalog/sb-ds-check.json'));
  // 컴포넌트 키 파일이 지금 원문(블록 스펙 · DS component.json)으로 만든 것과 같은지
  if (!existsSync(V2 + KEYS_OUT)) r.fail(`${KEYS_OUT} 없음 — v2 폴더에서 node scripts/build_sb_keys.mjs`);
  else if (JSON.stringify(readJson(V2 + KEYS_OUT)) !== JSON.stringify(buildSbKeys())) r.fail(`${KEYS_OUT}이 원문과 다름 — v2 폴더에서 node scripts/build_sb_keys.mjs 로 다시 만들기`);

  // 레이어 ID: Figma BSS Block List 표기 그대로 (#b-ps- PC 블록 · #b-ms- 모바일 블록 · #TB-ps- …). 목록 줄 제목 글과 ID(레이어 이름)가 다르면 ID를 따른다
  // (01-02 사용자 '목록 말고 id기준으로' — 페이지 CTA #b-ps-PageCTA, 캔버스 컨트롤 바 #TB-ps-canvasControlBar). 블록 이름이 이 규칙으로 정해지므로
  // 바꾸거나 새로 짓지 않는다 — 12-22 사용자. Figma에 ID가 없는 블록은 비워 둔다. 마스터 파일(sb-masters/*.json)은 설정에서 만든 그대로여야 한다
  const cfg = readJson(V2 + 'catalog/sb-masters.config.json').masters;
  const seen = new Map();
  for (const [k, m] of Object.entries(cfg)) {
    if (!m.layer) continue;
    if (!/^#(b|TB)-(ps|ms)-[A-Za-z][A-Za-z0-9]*$/.test(m.layer)) r.fail(`sb-masters.config ${k}: 레이어 ID "${m.layer}"가 Figma 규칙(#b-ps-… · #b-ms-… · #TB-ps-…) 모양이 아님 — Figma 표기 그대로 적는다`);
    if (seen.has(m.layer)) r.fail(`sb-masters.config ${k}: 레이어 ID ${m.layer}가 ${seen.get(m.layer)}와 겹침`);
    seen.set(m.layer, k);
  }
  const mdir = V2 + 'catalog/sb-masters/';
  for (const f of readdirSync(mdir).filter((f) => f.endsWith('.json'))) {
    const d = readJson(mdir + f);
    if (!cfg[d.key]) r.fail(`sb-masters/${f}: 설정(sb-masters.config.json)에 없는 마스터`);
    else if ((d.layerId || null) !== (cfg[d.key].layer || null)) r.fail(`sb-masters/${f}: 레이어 ID ${d.layerId}가 설정 ${cfg[d.key].layer}와 다름 — 손으로 고치지 말고 build_sb_masters.mjs로 다시 만든다`);
  }
  return r.done();
}

// 따로 돌리기: node v2/scripts/check/sbcheck.mjs <파일.json> — 저장소에 넣기 전의 다른 점 데이터(같은 모양)만 확인한다
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop()) && process.argv[2]) {
  const r = report(`다른 점 데이터 확인 (${process.argv[2]})`);
  diffs(r, readJson(process.argv[2]));
  process.exit(r.done() ? 1 : 0);
}
