// 시안 6 · 7 색 차이 찾기: python3 ds/srv.py node ds/_s7same.js [테마들=light,dark] [폭=1600] [항목] [결과 json]  (env PORT=8765 · MODE=sb|all)
//   항목: 비우면 개발용 화면 목록 전부 + bp + area · blk · gap + node(노드형을 연 뒤에는 일반 SB 화면으로 못 돌아가 맨 끝). '3-9' · '3,9,60' · 'bp,node'처럼 고를 수 있음
//     bp   = UI 교체 창(목록 23)에서 첫 후보의 '속성 ›' → 버튼 속성 창(큰 미리보기 · variants 비교 · 고르기 타일)
//     node = 노드형 SB 확인 시연(부가서비스 가입) → 노드형 SB 화면 확대
//     area · blk · gap = SB 화면(목록 20)에서 보기 설정 '배지 연결영역' · '패턴/컴포넌트 보기' · '패턴 간격보기'를 차례로 켬(켠 채로 다음 것)
// 개발용 빌드(sian6n · sian7n)의 같은 화면을 나란히 열어, 요소(::before · ::after · svg 도형 포함)의 계산된 색을 하나하나 비교한다.
//   MODE=sb(기본): SB 시안 범위(SB 화면 .screen + 카드 밖 SB 미리보기)만 — 시안 7에서도 시안 6과 같아야 함(0이 정상).
//     같이 'SB 조각(블록 템플릿 클래스)이 SB 범위 밖에 보이는 곳'도 센다 — 0이 아니면 ds/sian7.py SB_PV에 자리가 빠진 것
//   MODE=all: 페이지 전체(env ROOT='#viewer'처럼 주면 그 안만)에서 색이 다른 요소를 묶음(가장 가까운 id · 클래스)별로 셈.
//     묶음 앞 [SB 범위]는 SB 범위 안, 나머지는 도구 화면(시안 7에서 검정으로 바뀌는 게 맞는 곳)
const { chromium } = require('playwright');
const fs = require('fs');
const THEMES = (process.argv[2] || 'light,dark').split(','), W = +(process.argv[3] || 1600);
const RANGE = process.argv[4] || '', OUT = process.argv[5] || '', MODE = process.env.MODE || 'sb', ROOT = process.env.ROOT || 'body';
const BASE = n => `http://127.0.0.1:${process.env.PORT || 8765}/sian${n}n/wrapped/index.html`;
const S2 = process.env.S2 || '7';  // 시안 8: env S2=8(sian8n과 비교)
// SB 범위 = SB 화면 카드 + 카드 밖 SB 미리보기(ds/sian7.py의 SB_PV를 그대로 읽음 — 두 곳 목록이 어긋나지 않게)
const SB_PV = fs.readFileSync(__dirname + '/sian7.py', 'utf8').match(/^SB_PV = \[(.*)\]/m)[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
const SB = ['.screen', ...SB_PV].join(', ');
// 카드 안 고정 요소(ds/sian7.py FIX — 블록 ID 플래그 · 화면 정보 표): 시안 7 · 8은 키 컬러가 맞으므로 비교에서 뺌
const FIX = fs.readFileSync(__dirname + '/sian7.py', 'utf8').match(/^FIX = \[(.*)\]/m)[1].match(/'[^']+'/g).map(x => x.slice(1, -1)).join(', ');
// SB 시안 조각: 블록 템플릿(TPL) · 노드형 화면이 쓰는 클래스
const ATOM = '.btn-s, .fld, .fl, .pl, .mtw, .note-bar, .cmp2, .txl, [class^="nd-"], [class*=" nd-"]';
const GO = { bp: [23, '.bp68-dr'], node: [20, '[data-act="scn-go"][data-id="node"]'],
  area: [20, '[data-sbv="area"]'], blk: [20, '[data-sbv="blk"]'], gap: [20, '[data-sbv="gap"]'] };

function grab(arg) {
  const { SB, ATOM, MODE, ROOT, FIX } = arg;
  const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'boxShadow', 'fill', 'stroke', 'accentColor', 'caretColor'];
  const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility === 'visible' && cs.display !== 'none'; };
  const path = e => { const ps = []; for (let x = e; x && x !== document.body; x = x.parentElement) { const p = x.parentElement; const i = p ? [...p.children].indexOf(x) : 0;
    ps.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + (typeof x.className === 'string' && x.className ? '.' + x.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + ':' + i); } return ps.join('>'); };
  const box = e => { for (let x = e; x && x !== document.body; x = x.parentElement) if (x.id) return '#' + x.id + (x.classList[0] ? '.' + x.classList[0] : ''); return 'body'; };
  const near = e => { const ps = []; for (let x = e, k = 0; x && x !== document.body && k < 3; x = x.parentElement, k++) ps.unshift(x.tagName.toLowerCase() + [...(x.classList || [])].slice(0, 2).map(c => '.' + c).join('')); return ps.join('>'); };
  const colors = cs => {
    const o = {};
    for (const p of PROPS) { const v = cs[p]; if (v && v !== 'none' && v !== 'auto') o[p] = v; }
    for (const s of SIDES) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') o['border' + s] = cs['border' + s + 'Color'];
    if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) o.outline = cs.outlineColor;
    if (cs.textDecorationLine && cs.textDecorationLine !== 'none') o.textDecoration = cs.textDecorationColor;
    return o;
  };
  const res = {};
  const add = (e, pseudo) => {
    const cs = getComputedStyle(e, pseudo || null);
    if (pseudo && (cs.content === 'none' || cs.content === 'normal' || cs.display === 'none')) return;
    const c = colors(cs);
    if (!pseudo && e.matches('#vw-b .screen > .sc-main > .el:has(> .s5-blk)')) for (const k of SIDES) delete c['border' + k];  // 9-5 블록 테두리(시안 A · B에만)
    if (!pseudo && e.matches('#vw-b .screen:has(> .mk-sx-info), #vw-b .screen:has(> .mk-sx-info) > .sc-main')) { delete c.backgroundColor; for (const k of SIDES) delete c['border' + k]; }  // 9-5 표는 바탕 위, 카드 모양은 화면 본문으로
    res[path(e) + (pseudo || '')] = { c, box: box(e), near: near(e) + (pseudo || ''), scr: !!e.closest('.screen'), sb: !!e.closest(SB) };
  };
  const els = [...document.querySelectorAll(MODE === 'sb' ? SB : ROOT)].flatMap(r => [r, ...r.querySelectorAll('*')]);
  const done = new Set();
  for (const e of els) {
    if (done.has(e)) continue; done.add(e);
    if (/^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT|defs)$/i.test(e.tagName)) continue;
    if (e.closest('#mk-dv, .mk-dv-btn')) continue;
    if (FIX && e.closest(FIX)) continue;
    const svgPart = e instanceof SVGElement && e.tagName.toLowerCase() !== 'svg';
    if (svgPart ? !vis(e.ownerSVGElement || e) : !vis(e)) continue;
    add(e);
    if (!svgPart) { add(e, '::before'); add(e, '::after'); }
  }
  // SB 조각이 SB 범위 밖에 보이는 곳
  const leak = [...new Set([...document.querySelectorAll(ATOM)].filter(e => !e.closest(SB) && !e.closest('#mk-dv, .mk-dv-btn') && vis(e)).map(e => box(e) + ' · ' + near(e)))];
  return { res, leak };
}

(async () => {
  const b = await chromium.launch();
  const report = {};
  console.log('SB 범위:', SB);
  for (const TH of THEMES) {
    const mk = async n => { const c = await b.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1 });
      await c.addInitScript(t => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('sbstudio-theme', t); localStorage.setItem('s4-nods', 'off'); sessionStorage.setItem('x', '1'); } } catch (e) {} }, TH);
      const p = await c.newPage(); p.on('pageerror', e => console.log(`[${n} ${TH}] page error`, e.message.slice(0, 120)));
      await p.goto(BASE(n) + '#dev'); await p.waitForTimeout(2500); return p; };
    const [p6, p7] = [await mk(6), await mk(S2)];
    const N = await p6.evaluate(() => document.querySelectorAll('[data-dv-go]').length);
    const items = [{ n: 0 }];
    for (const t of (RANGE || `1-${N},bp,area,blk,gap,node`).split(',')) {
      if (GO[t]) { items.push({ n: t }); continue; }
      let [a, z] = t.split('-').map(Number); z = z || a; for (let i = a; i <= z; i++) items.push({ n: i });
    }
    const rep = report[TH] = { diff: [], groups: {}, unmatched: [], sbCount: 0, leak: {} };
    for (const it of items) {
      const [dv, click] = GO[it.n] || [it.n, null];
      if (dv) await Promise.all([p6, p7].map(p => p.evaluate(n => { location.hash = 'dev/' + n; }, dv)));
      await p6.waitForTimeout(dv ? 2600 : 300);
      if (click) { const ok = await Promise.all([p6, p7].map(p => p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, click)));
        if (!ok[0] || !ok[1]) console.log(`\n[${it.n}] 누를 것을 못 찾음`, click, ok); await p6.waitForTimeout(3000); }
      const name = !dv ? '대문' : click ? it.n : await p6.evaluate(() => (document.querySelector('.mk-dv-btn') || {}).textContent || '');
      const tag = `${it.n} ${String(name).replace('개발용 화면 목록 · ', '').slice(0, 30)}`;
      const [r6, r7] = await Promise.all([p6.evaluate(grab, { SB, ATOM, MODE, ROOT, FIX }), p7.evaluate(grab, { SB, ATOM, MODE, ROOT, FIX })]);
      const g6 = r6.res, g7 = r7.res;
      for (const l of new Set([...r6.leak, ...r7.leak])) { const g = rep.leak[l] = rep.leak[l] || []; if (g.length < 4) g.push(it.n); }
      const k6 = Object.keys(g6), k7 = new Set(Object.keys(g7));
      const miss = k6.filter(k => !k7.has(k)).length + [...k7].filter(k => !(k in g6)).length;
      if (miss > Math.max(3, k6.length * 0.02)) rep.unmatched.push([it.n, k6.length, k7.size, miss]);
      rep.sbCount += k6.length;
      for (const k of k6) {
        if (!k7.has(k)) continue;
        const a = g6[k].c, c = g7[k].c;
        for (const p of new Set([...Object.keys(a), ...Object.keys(c)])) {
          if (a[p] === c[p]) continue;
          const row = { at: tag, k: k.slice(-160), p, v6: a[p] || '-', v7: c[p] || '-', scr: g7[k].scr, sb: g7[k].sb, box: g7[k].box, near: g7[k].near };
          if (MODE === 'sb') rep.diff.push(row);
          const gk = (row.scr ? '[SB 화면 안] ' : row.sb ? '[SB 범위] ' : '') + row.box + ' · ' + row.near;
          const g = rep.groups[gk] = rep.groups[gk] || { n: 0, props: {}, at: [] };
          g.n++; g.props[p] = (g.props[p] || 0) + 1; if (g.at.length < 4 && !g.at.includes(it.n)) g.at.push(it.n);
        }
      }
      process.stdout.write(`\r${TH} ${it.n}   `);
    }
    const gs = Object.entries(rep.groups).sort((x, y) => y[1].n - x[1].n);
    console.log(`\n[${TH} ${W} ${MODE}] 비교한 요소 ${rep.sbCount} · 색이 다른 곳 ${gs.reduce((s, [, g]) => s + g.n, 0)} (묶음 ${gs.length}) · 화면 상태 다름 ${rep.unmatched.length} · SB 범위 밖 SB 조각 ${Object.keys(rep.leak).length}곳`);
    for (const [k, g] of gs.slice(0, MODE === 'sb' ? 60 : 200)) console.log(`  ${g.n}\t${k}\t${Object.keys(g.props).join(',')}\t@${g.at.join(',')}`);
    if (rep.unmatched.length) console.log('  화면 상태 다름:', JSON.stringify(rep.unmatched));
    for (const [k, at] of Object.entries(rep.leak).slice(0, 60)) console.log(`  [SB 범위 밖] ${k}\t@${at.join(',')}`);
    await p6.context().close(); await p7.context().close();
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
  await b.close();
})();
