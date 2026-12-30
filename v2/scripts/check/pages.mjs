// 화면 검사 (빌드 결과): 주요 페이지 · 컴포넌트 페이지가 오류 없이 열리는지, 구성 그림 번호가 다 붙는지, 미리보기가 그려지는지,
// 그리고 페이지 틀 규칙(v2/PAGE_RULES.md)을 지키는지 — 제목 하나 · 분류 줄 · 항목 문서 섹션 순서와 번호 · 기준 문서 손번호 없음
// · 블록 문서 머리(확인 줄 · 정보 줄) · SB 블록 소제목 이름과 차례 · 컴포넌트 문서(c-)는 모두 LibHero 머리 · 판(.studio-panel)이 넘치지 않음
import { componentKeys, readJson, V2, report } from './lib.mjs';

const MAIN = ['overview', 'updates', 'tokens', 'color', 'typography', 'icons', 'images', 'components', 'blocks', 'ux-guide', 'glossary', 'ui-rules', 'figma-guide', 'workboard', 'token-guide', 'foundations', 'motion', 'ds-map'];
/** 항목 문서 섹션 순서 (PAGE_RULES §3-B). 없는 섹션은 빠져도 되지만 순서는 이대로 */
const ITEM_SECTIONS = ['Anatomy', 'Properties', 'Guidelines', '개발 정보', 'Usage'];

/** 블록 문서(SB 블록 sbp- · DS라이브러리 블록 b-) 소제목(h3) 이름 · 차례 (PAGE_RULES §3-B). 없는 것은 빠져도 되지만 이 이름 · 차례대로 */
const SB_H3 = {
  Anatomy: ['구성표', '배치', '구성', '안에 넣는 SB 블록'],
  Properties: ['상태별 화면', '동작', '인터랙션 정책', '필수값 설정', '속성 목록'],
  Guidelines: ['사용 정책', 'UX 패턴 가이드', '사용 규칙'],
  '개발 정보': ['Figma 정보', 'DS라이브러리 연결', 'DS에 없어 직접 그린 것', 'DS · UX 패턴과 다른 점'],
  Usage: ['쓰는 SB 블록'],
};

/** 블록 문서 머리 · 본문 위반 목록: 확인 줄(Figma · UX 패턴 가이드) → 정보 줄(레이어 ID …), SB 블록 소제목 이름 · 차례, 다른 점 · 직접 그린 것은 04 개발 정보 안 */
async function blockRules(p, sb) {
  const s = await p.evaluate(() => {
    const c = document.querySelector('.content');
    const own = (h) => !h.closest('.sbp-preview, .sbp-try, .sb-stage, .sbm, dialog, .ed-panel, .dbox, .ai-sum, details, .sbp-drawer, [inert], [aria-hidden="true"]') && !/(^|\s)ds-/.test(h.className) && !h.classList.contains('sr');
    const hs = [...c.querySelectorAll('h2, h3')].filter(own).map((h) => [h.tagName, h.textContent.trim()]);
    const dev = [...c.querySelectorAll('h2')].find((h) => h.textContent.trim().startsWith('개발 정보'));
    const inDev = (id) => { const el = document.getElementById(id); return !el || !!(dev && dev.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING); };
    return {
      checks: c.querySelector('.checks')?.textContent || '',
      facts: [...c.querySelectorAll('.bk-facts .bk-fact > dt')].map((x) => x.textContent.trim()),
      old: [...c.querySelectorAll('.sbp-diffbar, .sbp-layer, .sbp-nods')].length,
      hs,
      diff: !!document.getElementById('sb-diff'),
      devOk: inDev('sb-diff') && inDev('sb-missing'),
    };
  });
  const bad = [];
  if (!/Figma/.test(s.checks) || !/UX 패턴 가이드/.test(s.checks)) bad.push(`머리 확인 줄에 Figma · UX 패턴 가이드가 없음: ${s.checks.trim() || '(확인 줄 없음)'}`);
  if (s.facts[0] !== '레이어 ID') bad.push(`머리 정보 줄(bk-facts)이 없거나 레이어 ID로 시작하지 않음: ${s.facts.join(' · ') || '(없음)'}`);
  if (s.old) bad.push('옛 머리 칸(sbp-diffbar · sbp-layer · sbp-nods)이 남음');
  if (!s.devOk) bad.push('DS · UX 패턴과 다른 점 · DS에 없어 직접 그린 것이 04 개발 정보 밖에 있음');
  if (sb) {
    if (!s.diff) bad.push('04 개발 정보 › DS · UX 패턴과 다른 점(#sb-diff)이 없음');
    let cur = null;
    const seen = {};
    for (const [tag, t] of s.hs) {
      if (tag === 'H2') { cur = Object.keys(SB_H3).find((k) => t.startsWith(k)) || null; seen[cur] = []; continue; }
      if (!cur) continue;
      const i = SB_H3[cur].indexOf(t);
      if (i < 0) bad.push(`${cur}에 정해지지 않은 소제목: ${t}`);
      else if (seen[cur].length && i <= seen[cur].at(-1)) bad.push(`${cur} 소제목 차례가 ${SB_H3[cur].join(' → ')}와 다름: ${t}`);
      else seen[cur].push(i);
    }
  }
  return bad;
}

/** 지금 열린 페이지의 페이지 틀 위반 목록 */
async function pageRules(p) {
  const s = await p.evaluate(() => {
    const c = document.querySelector('.content');
    // 미리보기 · DS 컴포넌트 안 제목은 페이지 제목이 아니다 (그림으로만 둔 미리보기 = inert · aria-hidden, 예: 목록 카드 섬네일)
    const own = (h) => !h.closest('.sbp-preview, .sbp-try, .sb-stage, .sbm, dialog, [role="dialog"], [role="alertdialog"], .ed-panel, .dbox, [inert], [aria-hidden="true"]') && !/(^|\s)ds-/.test(h.className) && !h.classList.contains('sr');
    const h2 = [...c.querySelectorAll('h2')].filter(own).filter((h) => !h.closest('.ai-sum'));
    const pn = document.querySelector('.studio-panel');
    return {
      kind: c.dataset.kind,
      route: location.hash.slice(1),
      libDoc: c.classList.contains('lib-doc') && !!c.querySelector('.lib-hero'),
      // 판(.studio-panel)은 overflow hidden: 안에 넘침이 생기면 목차 · scrollIntoView가 판까지 굴려 포털 머리 · 2뎁스 탭이 가려지고 되돌릴 수 없다
      panel: pn ? pn.scrollHeight - pn.clientHeight : 0,
      h1: [...c.querySelectorAll('h1')].filter(own).length,
      eyebrow: c.querySelector('.eyebrow')?.textContent.trim() || '',
      h2: h2.map((h) => ({ t: h.textContent.trim(), n: h.classList.contains('sec-n') })),
    };
  });
  const bad = [];
  if (s.panel > 1) bad.push(`판(.studio-panel)이 ${s.panel}px 넘침 — 본문 안 absolute 요소(화면 읽기 글 .sr 등)가 위치 기준 없이 판을 기준으로 잡힘. 감싸는 요소에 position: relative`);
  if (/^c-/.test(s.route) && !s.libDoc) bad.push('DS라이브러리 컴포넌트 문서인데 머리가 LibHero(.lib-doc · .lib-hero)가 아님 (PAGE_RULES §1)');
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
  const sbIds = ['sb-patterns', 'sb-blocks-figma'].flatMap((f) => readJson(V2 + `catalog/${f}.json`).patterns.map((x) => `sbp-${x.id}`));
  const blocks = cat.filter((i) => i.kind === 'block').map((i) => i.code);
  for (const route of [...sbIds, ...blocks]) {
    cur = route;
    await p.goto(`${site}#${route}`);
    await p.waitForTimeout(700);
    // SB 블록 본문은 스펙 · 디스크립션 · 키 · 마스터를 다 불러온 뒤 한꺼번에 그린다
    if (route.startsWith('sbp-')) await p.waitForFunction(() => [...document.querySelectorAll('.content h2')].some((h) => h.textContent.trim().startsWith('개발 정보')), null, { timeout: 15000 }).catch(() => r.fail(`${route}: 본문(04 개발 정보)이 15초 안에 그려지지 않음`));
    for (const b of await pageRules(p)) r.fail(`${route}: ${b}`);
    for (const b of await blockRules(p, route.startsWith('sbp-'))) r.fail(`${route}: ${b}`);
  }
  // 상세 코드가 없는 카탈로그 컴포넌트(PageHeader 등 — portal.tsx ItemPage)도 같은 컴포넌트 문서 머리 · 틀
  for (const it of cat.filter((i) => i.kind === 'comp' && !i.key)) {
    cur = it.code;
    await p.goto(`${site}#${cur}`);
    await p.waitForTimeout(700);
    for (const b of await pageRules(p)) r.fail(`${cur}: ${b}`);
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
  // 아이콘 고르기(조절 칸): 목록 안 포커스를 받지 않는 곳(안쪽 여백 · '맞는 아이콘이 없습니다')을 눌러도 닫히지 않는다 (포커스가 main으로 빠져 닫히던 것)
  {
    // RemoveChip은 12-30 새 Figma 세트에서 앞 아이콘이 없어졌다 → Badge의 앞 아이콘(showLeadingIcon을 켜면 나오는 조절 칸)으로 본다
    cur = 'c-badge';
    await p.goto(`${site}#${cur}`);
    await p.waitForTimeout(600);
    await p.locator('[role=switch][aria-label="showLeadingIcon"]').first().click().catch(() => {});
    await p.waitForTimeout(200);
    const btn = p.locator('.ctl2-icon-btn').first();
    if (!(await btn.count())) r.fail(`${cur}: 아이콘 조절 칸이 없음`);
    else {
      await btn.click();
      const pop = p.locator('.ctl2-icon-pop');
      await pop.waitFor();
      await pop.click({ position: { x: 2, y: 2 } });
      await p.waitForTimeout(100);
      const pad = await pop.count();
      let msg = 0;
      if (pad) {
        await p.fill('.ctl2-icon-pop input', 'zzzz-없는-아이콘');
        await p.click('.ctl2-icon-pop .muted');
        await p.waitForTimeout(100);
        msg = await pop.count();
      }
      if (!pad || !msg) r.fail(`${cur}: 아이콘 목록 안의 여백 · '맞는 아이콘이 없습니다'를 누르면 목록이 닫힘 (여백 ${pad ? '열림' : '닫힘'} · 글 ${msg ? '열림' : '닫힘'})`);
    }
  }
  // 디스크립션 창과 맨 위로 단추: 오른쪽에 붙인 창이면 단추는 창 왼쪽(겹치지 않음), 떠 있는 창이면 창이 단추 위 (단추가 창 글자를 가리지 않게)
  {
    cur = 'c-button';
    await p.goto(`${site}#${cur}`);
    await p.waitForTimeout(900);
    await p.click('.bk-fact button:has-text("열기")');
    await p.waitForSelector('.sbp-drawer.open');
    await p.evaluate(() => { const l = document.querySelector('.layout'); (l && /auto|scroll/.test(getComputedStyle(l).overflowY) ? l : window).scrollBy(0, 3000); });
    await p.waitForTimeout(500);
    const probe = () => p.evaluate(() => {
      const t = document.querySelector('.to-top'), d = document.querySelector('.sbp-drawer.open');
      if (!t || !d) return null;
      const a = t.getBoundingClientRect(), c = d.getBoundingClientRect();
      const hit = !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom);
      const at = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
      return { show: t.classList.contains('show'), docked: d.classList.contains('docked'), hit, top: at && (t.contains(at) ? 'to-top' : d.contains(at) ? 'drawer' : 'other') };
    });
    const dk = await probe();
    if (!dk || !dk.show || !dk.docked) r.fail(`${cur}: 디스크립션 창(오른쪽에 붙음)을 열고 내렸는데 창 · 맨 위로 단추가 준비되지 않음 ${JSON.stringify(dk)}`);
    else if (dk.hit || dk.top !== 'to-top') r.fail(`${cur}: 오른쪽에 붙인 디스크립션 창과 맨 위로 단추가 겹침 (단추는 창 왼쪽에 보여야 함) ${JSON.stringify(dk)}`);
    await p.click('.sbp-pin');
    await p.waitForTimeout(300);
    const fl = await probe();
    if (!fl || fl.docked) r.fail(`${cur}: 디스크립션 창을 떠 있는 창으로 바꾸지 못함 ${JSON.stringify(fl)}`);
    else if (fl.hit && fl.top !== 'drawer') r.fail(`${cur}: 떠 있는 디스크립션 창 위에 맨 위로 단추가 올라와 창 글자를 가림 ${JSON.stringify(fl)}`);
    await p.click('.sbp-pin');
    await p.waitForTimeout(200);
  }
  // 정책과 다른 점 (catalog/ds-policy-check.json): 머리 정보 줄 칸 · 04 개발 정보 안 목록 · 번호 단추 → 디스크립션 창 그 행의 '정책과 다름' → 목록 그 항목
  {
    const pd = readJson(V2 + 'catalog/ds-policy-check.json').components;
    const k = Object.keys(pd).find((x) => pd[x].items.length);
    if (k) {
      cur = codeOf(k);
      await p.goto(`${site}#${cur}`);
      await p.waitForTimeout(900);
      const s = await p.evaluate(() => {
        const dev = [...document.querySelectorAll('.content h2')].find((h) => h.textContent.trim().startsWith('개발 정보'));
        const el = document.getElementById('policy-diff');
        return {
          fact: [...document.querySelectorAll('.bk-facts .bk-fact > dt')].some((x) => x.textContent.trim() === '정책과 다른 점'),
          inDev: !!(el && dev && dev.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING),
          items: document.querySelectorAll('#policy-diff ~ .sbd-list > .sbd-item').length,
        };
      });
      if (!s.fact) r.fail(`${cur}: 머리 정보 줄에 '정책과 다른 점' 칸이 없음`);
      if (!s.inDev) r.fail(`${cur}: 정책과 다른 점(#policy-diff)이 없거나 04 개발 정보 밖에 있음`);
      if (s.items !== pd[k].items.length) r.fail(`${cur}: 정책과 다른 점 항목 ${s.items}개 (데이터 ${pd[k].items.length}개)`);
      const n = pd[k].items[0].nums[0];
      await p.locator('.sbd-item .pd-num').first().click();
      await p.waitForSelector('.sbp-drawer.open');
      await p.waitForTimeout(400);
      const row = await p.evaluate((n) => { const tr = document.querySelector(`.sbp-drawer tr[data-num="${n}"]`); return { on: !!tr?.classList.contains('on'), note: !!tr?.querySelector('.pd-note') }; }, n);
      if (!row.on || !row.note) r.fail(`${cur}: 번호 단추(${n})를 눌러도 디스크립션 창의 그 행이 골라지지 않거나 '정책과 다름' 표시가 없음 ${JSON.stringify(row)}`);
      else {
        await p.locator(`.sbp-drawer tr[data-num="${n}"] .pd-note`).first().click();
        await p.waitForTimeout(400);
        const at = await p.evaluate(() => document.activeElement?.id || '');
        if (!/^pd-\d+$/.test(at)) r.fail(`${cur}: 디스크립션 창의 '정책과 다름'을 눌러도 목록의 그 항목으로 가지 않음 (포커스 ${at || '없음'})`);
      }
    }
  }
  await p.close();
  return r.done();
}
