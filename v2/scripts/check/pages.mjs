// 화면 검사 (빌드 결과): 주요 페이지 · 컴포넌트 페이지가 오류 없이 열리는지, 구성 그림 번호가 다 붙는지, 미리보기가 그려지는지
import { componentKeys, readJson, V2, report } from './lib.mjs';

const MAIN = ['overview', 'updates', 'tokens', 'color', 'typography', 'icons', 'components', 'blocks', 'ux-guide', 'glossary', 'ui-rules', 'figma-guide', 'workboard'];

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
    if (!(await p.locator('.content h1').count())) r.fail(`${route}: 제목(h1)이 없음`);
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
