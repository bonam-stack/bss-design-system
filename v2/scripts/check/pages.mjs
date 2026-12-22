// 화면 검사 (빌드 결과): 주요 페이지 · 컴포넌트 페이지가 오류 없이 열리는지, 구성 그림 번호가 다 붙는지, 미리보기가 그려지는지,
// 그리고 페이지 틀 규칙(v2/PAGE_RULES.md)을 지키는지 — 제목 하나 · 분류 줄 · 항목 문서 섹션 순서와 번호 · 기준 문서 손번호 없음
import { componentKeys, readJson, V2, report } from './lib.mjs';

const MAIN = ['overview', 'updates', 'tokens', 'color', 'typography', 'icons', 'components', 'blocks', 'ux-guide', 'glossary', 'ui-rules', 'figma-guide', 'workboard', 'token-guide', 'foundations', 'ds-map', 'sb-list'];
/** 항목 문서 섹션 순서 (PAGE_RULES §3-B). 없는 섹션은 빠져도 되지만 순서는 이대로 */
const ITEM_SECTIONS = ['Anatomy', 'Properties', 'Guidelines', '개발 정보', 'Usage'];

/** 지금 열린 페이지의 페이지 틀 위반 목록 */
async function pageRules(p) {
  const s = await p.evaluate(() => {
    const c = document.querySelector('.content');
    // 미리보기 · DS 컴포넌트 안 제목은 페이지 제목이 아니다
    const own = (h) => !h.closest('.sbp-preview, .sbp-try, .sb-stage, .sbm, dialog, .ed-panel, .dbox') && !/(^|\s)ds-/.test(h.className) && !h.classList.contains('sr');
    const h2 = [...c.querySelectorAll('h2')].filter(own).filter((h) => !h.closest('.ai-sum'));
    return {
      kind: c.dataset.kind,
      h1: [...c.querySelectorAll('h1')].filter(own).length,
      eyebrow: c.querySelector('.eyebrow')?.textContent.trim() || '',
      h2: h2.map((h) => ({ t: h.textContent.trim(), n: h.classList.contains('sec-n') })),
    };
  });
  const bad = [];
  if (s.h1 !== 1) bad.push(`제목(h1)이 ${s.h1}개 (하나여야 함)`);
  if (!s.eyebrow) bad.push('분류 줄 없음');
  else if (/^(Components|Blocks|Foundations)\b/.test(s.eyebrow)) bad.push(`분류 줄이 메뉴와 다름: ${s.eyebrow}`);
  if (s.kind === 'item') {
    const names = s.h2.map((h) => ITEM_SECTIONS.find((x) => h.t.startsWith(x)));
    const extra = s.h2.filter((h, i) => !names[i]).map((h) => h.t);
    if (extra.length) bad.push(`항목 문서에 정해지지 않은 섹션: ${extra.join(' · ')}`);
    const idx = names.filter(Boolean).map((x) => ITEM_SECTIONS.indexOf(x));
    if (idx.some((v, i) => i && v <= idx[i - 1])) bad.push(`섹션 순서가 ${ITEM_SECTIONS.join(' → ')}와 다름: ${names.filter(Boolean).join(' → ')}`);
    const unnum = s.h2.filter((h, i) => names[i] && !h.n).map((h) => h.t);
    if (unnum.length) bad.push(`번호(sec-n) 없는 섹션: ${unnum.join(' · ')}`);
  }
  if (s.kind === 'doc') {
    const hand = s.h2.filter((h) => /^\d+\.\s/.test(h.t)).map((h) => h.t);
    if (hand.length) bad.push(`손으로 쓴 번호: ${hand.join(' · ')} (번호는 페이지 틀이 붙임)`);
  }
  return bad;
}

export default async function pages(site, b) {
  const r = report('화면 (페이지 오류 · 구성 그림 번호 · 미리보기)');
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  let cur = '';
  p.on('pageerror', (e) => r.fail(`${cur}: 페이지 오류 ${e.message.slice(0, 160)}`));
  p.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /\[Icon\]/.test(m.text()))) { const t = m.text(); if (!/favicon|404/.test(t)) r.fail(`${cur}: 콘솔 ${t.slice(0, 160)}`); } });
  const cat = readJson(V2 + 'catalog/catalog.json').items;
  const codeOf = (k) => cat.find((i) => i.key === k)?.code || `c-${k}`;
  for (const route of MAIN) {
    cur = route;
    await p.goto(`${site}#${route}`);
    await p.waitForTimeout(500);
    for (const b of await pageRules(p)) r.fail(`${route}: ${b}`);
  }
  // SB 블록 · 블록 페이지도 같은 틀
  const sbIds = readJson(V2 + 'catalog/sb-patterns.json').patterns.map((x) => `sbp-${x.id}`);
  const sblIds = readJson(V2 + 'catalog/sb-block-list.json').blocks.filter((x) => x.images.length).map((x) => `sbl-${x.id}`);
  const blocks = cat.filter((i) => i.kind === 'block').map((i) => i.code);
  for (const route of [...sbIds, ...sblIds, ...blocks]) {
    cur = route;
    await p.goto(`${site}#${route}`);
    await p.waitForTimeout(700);
    for (const b of await pageRules(p)) r.fail(`${route}: ${b}`);
  }
  for (const k of componentKeys()) {
    cur = codeOf(k);
    await p.goto(`${site}#${cur}`);
    await p.waitForTimeout(900);
    const s = await p.evaluate(() => {
      const an = document.querySelector('.gd-anatomy');
      return {
        hash: location.hash,
        parts: document.querySelectorAll('.pt-parts li').length,
        marks: an ? an.querySelectorAll('.gd-badge').length : null,
        errs: [...document.querySelectorAll('.content .error')].map((e) => e.textContent.slice(0, 80)),
        stage: (() => { const el = document.querySelector('.sb-stage > *, .sb-stage'); if (!el) return null; const b = el.getBoundingClientRect(); return [b.width, b.height]; })(),
      };
    });
    if (s.hash !== `#${cur}`) r.fail(`${k}: ${cur}가 열리지 않고 ${s.hash}로 넘어감`);
    else for (const b of await pageRules(p)) r.fail(`${cur}: ${b}`);
    if (s.marks !== null && s.marks < s.parts) r.fail(`${k}: 구성 그림 번호 ${s.marks}/${s.parts}만 붙음 (레이어 이름표 data-part 확인)`);
    if (s.errs.length) r.fail(`${k}: 화면 오류 ${s.errs.join(' | ')}`);
    if (!s.stage || s.stage[0] < 1 || s.stage[1] < 1) r.fail(`${k}: 미리보기가 비었음`);
    const cmp = `compare-${k}`;
    cur = cmp;
    await p.goto(`${site}#${cmp}`);
    await p.waitForTimeout(600);
    if (!(await p.locator('.cmp-row').count())) r.fail(`${cmp}: Figma 비교 행이 없음`);
  }
  await p.close();
  return r.done();
}
