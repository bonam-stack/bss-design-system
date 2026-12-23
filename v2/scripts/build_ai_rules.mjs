// AI가 읽는 거버넌스 규칙 묶음 (빌드 결과 dist/v2/ai/). HTML 목업을 만드는 AI에게 이 폴더의 llms.txt부터 읽게 한다.
// 원본은 포털과 같은 저장소 데이터: 카탈로그 규칙 · UX 패턴 가이드(문서 · Do/Don't) · 컴포넌트 정책 · 속성 · 토큰 · 용어사전.
// 포털에서 게시만 하고 저장소에 아직 반영하지 않은 편집은 들어가지 않는다 (저장소 기준).
//   node v2/scripts/build_ai_rules.mjs [출력 폴더]   (기본 dist/v2/ai, npm run build:v2 마지막에 돈다)
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE } from '../src/site/map-core.js';
import { flatten, roles } from '../src/site/interaction-core.js';

const V2 = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(process.argv[2] || join(V2, '../dist/v2/ai'));
const json = (p) => JSON.parse(readFileSync(join(V2, p), 'utf8'));

const catalog = json('catalog/catalog.json');
const structure = json('guides/ux-pattern/structure.json');
const glossary = json('guides/ux-pattern/glossary.json');
const compKeys = json('components/index.json').components;
const guideKeys = new Set(json('components/guides.json').guides);
const docIds = readdirSync(join(V2, 'guides/ux-pattern/docs')).filter((f) => f.endsWith('.json')).map((f) => f.replace(/\.json$/, ''));
const docs = Object.fromEntries(docIds.map((id) => [id, json(`guides/ux-pattern/docs/${id}.json`)]));
const release = structure.source.replace(/^.*release\/(\d+)\/?$/, '$1');
const docTitle = (id) => docs[id]?.title || id;
const itemByCode = Object.fromEntries(catalog.items.map((i) => [i.code, i]));

// ---------- markdown ----------
/** 가이드 본문 안 링크(<id>.html)를 묶음 안 문서(<id>.md)로 */
const md = (s) => String(s ?? '').replace(/\]\(([a-z0-9-]+)\.html(#[^)]*)?\)/g, (_, id, h) => `](${id}.md${h || ''})`);
const cell = (s) => md(s).replace(/\|/g, '\\|').replace(/\n/g, '<br>');
const table = (head, rows) => [`| ${head.map(cell).join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map((r) => `| ${r.map(cell).join(' | ')} |`)].join('\n');
function block(b) {
  switch (b.type) {
    case 'text':
      return md(b.text);
    case 'note':
      return md(`**${b.title}**\n${b.text}`).split('\n').map((l) => `> ${l}`).join('\n');
    case 'list':
      return b.items.map((x) => `- ${md(x)}`).join('\n');
    case 'parts':
      return b.items.map((x) => `${x.n}. ${x.name ? `**${md(x.name)}** — ` : ''}${md(x.desc)}`).join('\n');
    case 'table':
      return table(b.head, b.rows);
    case 'h':
      return `### ${md(b.text)}`;
    case 'h4':
      return `#### ${md(b.text)}`;
    case 'when':
      return [`**${b.title}**`, ...(b.use || []).map((x) => `- 사용: ${md(x)}`), ...(b.avoid || []).map((x) => `- 다른 것을 씀: ${md(x.text)}${x.alt ? ` → ${md(x.alt)}` : ''}`)].join('\n');
    case 'cards':
      return b.items.map((c) => `- **${md(c.title)}**${c.tag ? ` (${md(c.tag)})` : ''}${c.chip ? ` · ${md(c.chip)}` : ''}\n${(c.body || []).map((x) => `  - ${md(x)}`).join('\n')}`).join('\n');
    default:
      return '';
  }
}
const blocks = (L) => (L || []).map(block).filter(Boolean).join('\n\n');
const KIND = { 권장: 'DO · 권장', 금지: "DON'T · 금지", 판정: '판정', 필수: 'MUST · 필수' };
const kindOf = (k) => KIND[k] || k;

// ---------- 규칙 모으기 ----------
/** 컴포넌트 사용 정책을 포털과 같은 번호(UX-<KEY>-NN)로 */
function compRules(key) {
  let g;
  try {
    g = json(`components/${key}/guide.json`).policy;
  } catch {
    return [];
  }
  if (!g) return [];
  const P = key.toUpperCase();
  let n = 0;
  const id = () => `UX-${P}-${String(++n).padStart(2, '0')}`;
  const text = (t) => (typeof t === 'string' ? t : t.text);
  return [
    ...(g.rules || []).map((r) => ({ id: id(), kind: '필수', text: `${r.name}: ${r.desc}` })),
    ...(g.do || []).map((t) => ({ id: id(), kind: '권장', text: text(t) })),
    ...(g.dont || []).map((t) => ({ id: id(), kind: '금지', text: text(t) })),
  ];
}
const comps = compKeys.map((key) => {
  const c = json(`components/${key}/component.json`);
  const item = catalog.items.find((i) => i.key === key);
  let policy = null;
  try {
    policy = guideKeys.has(key) ? json(`components/${key}/guide.json`).policy || null : null;
  } catch {}
  return { key, name: c.name, code: item?.code || `c-${key}`, nameKo: item?.nameKo, group: item?.group, meaning: item?.meaning || c.description || '', props: c.props || [], tokens: (c.tokens || []).filter((t) => t.collection === 'Component').map((t) => t.css), policy, rules: compRules(key) };
});
const motionGuide = json('tokens/interaction/guide.json');
const motionList = flatten(json('tokens/interaction/interaction.tokens.json'));
const SOURCE = { figma: 'DS Figma 모션 가이드', portal: '포털 제안', ux: 'UX 패턴 가이드' };
const allRules = [
  ...catalog.rules.map((r) => ({ id: r.id, kind: r.kind, text: r.text, source: '포털 카탈로그', doc: r.doc, section: r.section, targets: r.targets || [] })),
  ...structure.rules.map((r) => ({ id: r.id, kind: r.kind, text: r.text, source: `UX 패턴 가이드 ${release}`, doc: r.doc, section: r.section, targets: r.targets || [] })),
  ...comps.flatMap((c) => c.rules.map((r) => ({ ...r, source: `컴포넌트 ${c.name} 사용 정책`, doc: null, section: c.name, targets: [c.code] }))),
  ...motionGuide.rules.map((r) => ({ id: r.id, kind: r.kind, text: r.text, source: `모션 (${SOURCE[r.source]})`, doc: null, section: '모션', targets: [] })),
];

// ---------- 파일 ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'guides'), { recursive: true });
const write = (f, s) => writeFileSync(join(OUT, f), s.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n');
const today = new Date().toISOString().slice(0, 10);
const basis = `만든 날 ${today} · UX 패턴 가이드 ${release} 릴리스 · 규칙 ${allRules.length}개 · 컴포넌트 ${comps.length}개 · 가이드 문서 ${docIds.length}개`;

const MOCKUP = `## HTML 목업 규칙 (반드시 지킨다)

1. **먼저 본다**: DS ↔ SB 매핑표 화면(브라우저로 연다: ${SITE}#ds-map)에서 쓸 컴포넌트 · 블록이 어디 있고 언제 쓰는지부터 확인하고 → 화면 유형 판정 규칙([rules.md](rules.md)의 \`R-\` 규칙) → 해당 화면 가이드 문서([guides/](guides/index.md)) → 쓰는 컴포넌트의 정책([components.md](components.md)) 순서로 읽고 목업을 만든다.
2. **규칙은 어기지 않는다**: "DON'T · 금지" 규칙은 하나도 어기지 않는다. 지킬 수 없으면 목업을 만들기 전에 어떤 규칙과 왜 충돌하는지 먼저 말한다.
3. **근거를 남긴다**: 화면 구조 · 레이어 · 흐름을 정한 곳마다 HTML 주석으로 규칙 번호를 단다. 예) \`<!-- LAYOUT-LAYER-05: 팝업 트리거는 화면 안 요소에 둔다 -->\`
4. **컴포넌트는 DS 것만 쓴다**: [components.md](components.md)에 있는 컴포넌트만 쓰고, 요소에 \`data-ds="컴포넌트 이름"\`과 고른 속성을 단다. 예) \`<div data-ds="Modal" data-ds-props='{"size":"medium"}'>\`. 없는 컴포넌트가 필요하면 지어내지 말고 목업 끝에 "DS에 없음" 목록으로 남긴다.
5. **색 · 치수 · 글자는 토큰으로만**: [tokens.css](tokens.css)를 \`<link>\`로 불러 \`var(--토큰-이름)\`만 쓴다. 헥스 색 · 임의 px 값을 적지 않는다. 컴포넌트 토큰(예: \`--select-large-size-height\`)이 있으면 그것을 먼저 쓴다. 움직임은 [motion.md](motion.md)의 역할 토큰으로만 넣는다(ms · ease를 적지 않는다).
6. **화면 위에 뜨는 요소는 밴드를 단다**: 팝업 · 사이드 패널 · 다이얼로그 · 토스트 등은 [레이어 구조](guides/layout-layer.md)의 밴드 이름을 \`data-band="팝업"\`처럼 달고, 같은 문서의 흐름 표(✓ · ✕)를 지킨다. 겹침 순서는 밴드 순위대로만 정한다(드롭다운 · 툴팁은 밴드 없음).
7. **용어는 용어사전대로**: 화면 문구 · 항목 이름은 [glossary.md](glossary.md)의 대표어를 쓴다.
8. **끝에 스스로 검사한다**: 목업 마지막에 \`<!-- 검사: ... -->\` 주석으로 확인한 규칙 번호와 결과(지킴 · 해당 없음)를 남긴다. 특히 이 화면에 해당하는 "DON'T · 금지" 규칙은 빠짐없이 적는다.`;


const README = `# BSS 디자인 시스템 · 거버넌스 규칙 (AI용)

BSS SB Studio 디자인 포털 v2의 거버넌스를 AI가 읽도록 묶은 것입니다. 화면 목업(HTML)을 만들거나 검토하는 AI는 이 파일부터 읽고, 아래 규칙을 지켜 만듭니다.
${basis}

## 파일
- **매핑표는 화면으로 본다 (가장 먼저).** 브라우저로 ${SITE}#ds-map 을 연다. 컴포넌트 · 블록마다 DS라이브러리 · SB라이브러리에 있는지(포털 주소 · Figma 키)와 무엇이고 언제 쓰는지가 있다. 표 위의 'AI가 읽는 법'대로 읽는다
- [rules.md](rules.md): 모든 규칙(번호 · 종류 · 대상 · 근거 문서). 기계로 읽을 때는 [rules.json](rules.json)
- [components.md](components.md): DS 컴포넌트 목록 · 속성 · 사용 정책 · 쓰는 토큰
- [guides/index.md](guides/index.md): UX 패턴 가이드 전체 문서(화면 구조 · 화면 가이드 · 작성 가이드)
- [glossary.md](glossary.md): 용어사전(대표어 · 영문 · 약어)
- [motion.md](motion.md): 움직임의 시간 · 곡선(인터랙션 토큰)과 규칙 \`MOTION-\`
- [tokens.css](tokens.css): DS 토큰 + 인터랙션 토큰(CSS 변수). 목업에서 그대로 불러 쓴다

## 규칙 종류
- **판정**: 어느 화면 유형 · 구조를 쓸지 정하는 기준. 가장 먼저 적용한다
- **배치 · 구성 · 동작 · 표기**: 화면 구성 규칙(포털 카탈로그 \`R-\`)의 세부 종류. 판정과 같이 그대로 따른다
- **MUST · 필수**: 컴포넌트 규격(정렬 · 크기 · 동작). 그대로 따른다
- **DO · 권장**: 이렇게 만든다
- **DON'T · 금지**: 이렇게 만들지 않는다. 어기면 안 된다

${MOCKUP}
`;
write('README.md', README);
write('llms.txt', README);
write('mockup-rules.md', `# HTML 목업 규칙\n\n${basis}\n\n${MOCKUP}\n`);

// rules.md: 출처별 · 문서별
const byDoc = new Map();
for (const r of allRules) {
  const k = r.doc ? `doc:${r.doc}` : `src:${r.source}`;
  if (!byDoc.has(k)) byDoc.set(k, []);
  byDoc.get(k).push(r);
}
const ruleLine = (r) => `- **[${r.id}] ${kindOf(r.kind)}** ${md(r.text)}${r.targets.length ? ` — 대상: ${r.targets.map((t) => `\`${t}\`${itemByCode[t] ? ` ${itemByCode[t].name}` : ''}`).join(', ')}` : ''}`;
const decisionTables = (id) =>
  (docs[id]?.sections || []).flatMap((s) => s.blocks.filter((b) => b.type === 'table' && b.head.some((h) => /판정|순위|밴드/.test(h))).map((b) => table(b.head, b.rows)));
const parts = [`# 규칙 전체\n\n${basis}\n\n규칙 번호로 찾고, 목업 HTML 주석에 그 번호를 남깁니다. 종류는 [README](README.md#규칙-종류)를 봅니다.`];
const catRules = allRules.filter((r) => r.source === '포털 카탈로그');
parts.push(`## 1. 화면 구성 판정 (포털 카탈로그)\n\n${catRules.map((r) => `${ruleLine(r)}${r.doc ? ` · 근거: [${docTitle(r.doc)}](guides/${r.doc}.md)` : ''}`).join('\n')}`);
parts.push('## 2. UX 패턴 가이드 규칙 (문서별)');
for (const id of [...new Set(structure.rules.map((r) => r.doc))]) {
  const L = byDoc.get(`doc:${id}`)?.filter((r) => r.source !== '포털 카탈로그') || [];
  if (!L.length) continue;
  const tabs = decisionTables(id);
  parts.push(`### ${docTitle(id)} · [문서](guides/${id}.md)\n\n${L.map(ruleLine).join('\n')}${tabs.length ? `\n\n판정 · 순위 표:\n\n${tabs.join('\n\n')}` : ''}`);
}
parts.push('## 3. 컴포넌트 사용 정책');
for (const c of comps.filter((x) => x.rules.length)) parts.push(`### ${c.name} \`${c.code}\`\n\n${c.rules.map((r) => ruleLine({ ...r, targets: [] })).join('\n')}`);
parts.push(`## 4. 모션 · [문서](motion.md)\n\n${allRules.filter((r) => r.section === '모션' && r.id.startsWith('MOTION-')).map(ruleLine).join('\n')}`);
write('rules.md', parts.join('\n\n'));
writeFileSync(join(OUT, 'rules.json'), JSON.stringify({ basis, kinds: KIND, rules: allRules }, null, 2) + '\n');

// components.md
const compMd = [`# DS 컴포넌트\n\n${basis}\n\n목업에서는 이 목록에 있는 컴포넌트만 씁니다. 요소에 \`data-ds="이름"\`과 \`data-ds-props\`(JSON)를 답니다. 속성 이름 · 값은 아래 그대로 씁니다.`];
for (const c of comps) {
  const p = c.policy;
  const lines = [`## ${c.name}${c.nameKo ? ` (${c.nameKo})` : ''} \`${c.code}\``, md(c.meaning)];
  if (c.group) lines.push(`분류: ${c.group}`);
  if (p?.when?.use?.length) lines.push(`**쓸 때**\n${p.when.use.map((x) => `- ${md(x)}`).join('\n')}`);
  if (p?.when?.avoid?.length) lines.push(`**쓰지 않을 때**\n${p.when.avoid.map((x) => `- ${md(x.text)}${x.alt ? ` → ${md(x.alt)}` : ''}`).join('\n')}`);
  if (c.props.length)
    lines.push(
      `**속성**\n${table(
        ['이름', '종류', '기본값', '값'],
        c.props.map((x) => [x.name, x.type, x.default === null || x.default === undefined ? '-' : String(x.default), (x.options || []).join(' · ') || '-']),
      )}`,
    );
  if (c.rules.length) lines.push(`**규칙**\n${c.rules.map((r) => ruleLine({ ...r, targets: [] })).join('\n')}`);
  if (c.tokens.length) lines.push(`**토큰** (${c.tokens.length}): ${c.tokens.map((t) => `\`${t}\``).join(' ')}`);
  compMd.push(lines.join('\n\n'));
}
write('components.md', compMd.join('\n\n'));

// guides
const order = structure.docs.map((d) => d.id).filter((id) => docs[id]);
for (const id of docIds) {
  const d = docs[id];
  const meta = structure.docs.find((x) => x.id === id) || {};
  const L = [`# ${d.title}`, `${[d.section, d.group].filter(Boolean).join(' › ')}${d.targets?.length ? ` · 근거 대상: ${d.targets.map((t) => `\`${t}\``).join(', ')}` : ''} · UX 패턴 가이드 ${release}`, md(d.lead), blocks(d.overview)];
  if (d.when && (d.when.use?.length || d.when.avoid?.length)) L.push(block({ type: 'when', title: d.when.useTitle || '이럴 때 사용합니다', use: d.when.use, avoid: d.when.avoid }));
  for (const s of d.sections || []) L.push(`## ${s.title}`, blocks(s.blocks));
  const ids = d.ruleIds || { do: [], dont: [] };
  if (d.do?.length || d.dont?.length) {
    L.push('## 규칙');
    L.push([...(d.do || []).map((t, i) => `- **[${ids.do[i] || '-'}] DO · 권장** ${md(t)}`), ...(d.dont || []).map((t, i) => `- **[${ids.dont[i] || '-'}] DON'T · 금지** ${md(t)}`)].join('\n'));
  }
  if (d.links?.length || meta.links?.length) L.push(`관련 문서: ${(d.links || meta.links).map((x) => `[${docTitle(x)}](${x}.md)`).join(' · ')}`);
  write(`guides/${id}.md`, L.filter(Boolean).join('\n\n'));
}
const idx = [`# UX 패턴 가이드 문서 (${release})\n\n${basis}`];
for (const sec of [...new Set(order.map((id) => docs[id].section))]) {
  idx.push(`## ${sec}\n\n${order.filter((id) => docs[id].section === sec).map((id) => `- [${docs[id].title}](${id}.md)${docs[id].group ? ` · ${docs[id].group}` : ''} — ${md((docs[id].lead || '').split('\n')[0])}`).join('\n')}`);
}
write('guides/index.md', idx.join('\n\n'));

// glossary
write(
  'glossary.md',
  `# 용어사전\n\n${basis}\n\n화면 문구 · 항목 이름은 대표어를 씁니다.\n\n${table(
    ['분류', '대표어', '영문', '약어', '뜻', '관련 문서'],
    glossary.terms.map((t) => [[t.section, t.group].filter(Boolean).join(' › '), t.term + (t.extra ? ` (${t.extra})` : ''), t.en, t.abbr, t.meaning, t.docs.map((x) => `[${docTitle(x)}](guides/${x}.md)`).join(' · ')]),
  )}`,
);
// 모션: 역할 토큰 · 상태별 반응 · 규칙 (포털 #motion과 같은 자료)
write(
  'motion.md',
  `# 모션 (인터랙션 토큰)

${basis}

움직임의 시간과 곡선입니다. DS 전달본에 없어 포털이 관리하는 **제안값**입니다(DS 확인 전). 목업에는 '적용 중'인 토큰만 씁니다. '예정'은 tokens.css에 없습니다.

## 역할 토큰

${table(['역할', '시간', '곡선', '값', '쓰는 때', '상태'], roles(motionList).map((r) => [r.role, `\`${r.duration.name}\``, `\`${r.easing.name}\``, `${r.duration.value} · ${r.easing.value}`, r.duration.description, r.status === 'proposed' ? '적용 중' : '예정']))}

## 상태별 반응

${table(['상태', '바뀌는 것', '역할', '참고'], motionGuide.states.map((s) => [s.state, s.change, s.role ? `${[s.role, s.out].filter(Boolean).join(' / ')}${roles(motionList).find((r) => r.role === s.role).status === 'proposed' ? '' : ' (예정 · 아직 쓰지 않는다)'}` : '바로(움직임 없음)', s.note]))}

## 규칙

${motionGuide.rules.map((r) => `- **[${r.id}] ${kindOf(r.kind)}** ${r.text} — 출처: ${SOURCE[r.source]}`).join('\n')}`,
);
writeFileSync(join(OUT, 'tokens.css'), `${readFileSync(join(V2, 'tokens/ds/tokens.css'), 'utf8').trimEnd()}\n\n${readFileSync(join(V2, 'tokens/interaction/interaction.css'), 'utf8')}`);
console.log(`AI 규칙 묶음: ${OUT} · ${basis}`);
