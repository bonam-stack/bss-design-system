// 시안 7 색 점검: python3 ds/srv.py node ds/_s7scan.js [테마들=light,dark] [폭=1600] [항목] [결과 json]  (env PORT=8765)
// 시안 8(포인트 남색): env S2=8 (sian8n과 비교 · SIAN=8 OUTD=sian8n으로 빌드). 남색은 색상 약 235°라 (3) 보라는 240~300°만 셈(시안 6 보라 243~251°)
//   항목: 비우면 개발용 화면 목록 전부 + bp(버튼 속성 창) + node(노드형 SB 화면). '3-9' · '3,9,60' · 'bp,node'처럼 고를 수 있음(ds/_s7same.js와 같음)
// 개발용 빌드(OUTD=sian6n · SIAN=7 OUTD=sian7n — 개발용 화면 목록 #dev/번호가 살아 있음)의 같은 화면을 나란히 열어 비교:
//  (1) 글자 대비가 나빠진 곳: 시안 7 < 3:1인데 시안 6 ≥ 3:1 (4.5 아래로 떨어진 곳은 참고로). 비활성(:disabled · aria-disabled) 요소는 따로 셈
//  (2) 아이콘(svg) · 점 같은 작은 바탕 그림이 바탕과 구분 안 되게 된 곳(2:1 아래로)
//  (3) 시안 7 쉘(SB 시안 범위 밖: SB 화면 .screen과 ds/sian7.py SB_PV 자리를 뺀 곳)에 남은 보라(색상 228~300° · 채도 있는 색)
const { chromium } = require('playwright');
const fs = require('fs');
const THEMES = (process.argv[2] || 'light,dark').split(','), W = +(process.argv[3] || 1600);
const RANGE = process.argv[4] || '', OUT = process.argv[5] || '';
const BASE = n => `http://127.0.0.1:${process.env.PORT || 8765}/sian${n}n/wrapped/index.html`;
const S2 = process.env.S2 || '7', H0 = S2 === '8' ? 240 : 228;  // 비교할 시안 · 보라로 셀 색상 아래 끝
const SB_PV = fs.readFileSync(__dirname + '/sian7.py', 'utf8').match(/^SB_PV = \[(.*)\]/m)[1].match(/'[^']+'/g).map(x => x.slice(1, -1));
const SB = ['.screen', ...SB_PV].join(', ');
const GO = { bp: [23, '.bp68-dr'], node: [20, '[data-act="scn-go"][data-id="node"]'] };

function scan([SB, H0]) {
  const P = s => { // 계산된 색 → [r,g,b,a] (0~255, a 0~1)
    if (!s || s === 'none' || s === 'transparent') return null;
    let m = s.match(/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
    if (m) return [+m[1], +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
    m = s.match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.e-]+))?\)/);
    if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] === undefined ? 1 : +m[4]];
    return null;
  };
  const ALL = s => (s.match(/rgba?\([^)]*\)|color\(srgb[^)]*\)/g) || []).map(P).filter(Boolean);
  const over = (top, bot) => { const a = top[3]; return [top[0] * a + bot[0] * (1 - a), top[1] * a + bot[1] * (1 - a), top[2] * a + bot[2] * (1 - a), 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = c => '#' + c.slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const purple = c => { if (!c || c[3] < 0.15) return false; const [r, g, b] = c, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 3) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return h >= H0 && h <= 300; };
  const effBg = el => { // el 뒤(자기 포함) 바탕 겹을 위에서 아래로 모아 합성
    const layers = [];
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      const im = cs.backgroundImage !== 'none' && cs.backgroundClip !== 'text' ? ALL(cs.backgroundImage) : [];
      if (im.length) { const av = im.reduce((s, c) => s.map((v, i) => v + c[i] / im.length), [0, 0, 0, 0]); layers.push(av); }
      const bc = P(cs.backgroundColor); if (bc && bc[3] > 0) layers.push(bc);
      if (layers.length && layers[layers.length - 1][3] >= 0.99) break;
    }
    let c = [255, 255, 255, 1];
    for (let i = layers.length - 1; i >= 0; i--) c = over(layers[i], c);
    return c;
  };
  const vis = e => { const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(e); return cs.visibility === 'visible' && cs.display !== 'none'; };
  const op = e => { let o = 1; for (; e && e.nodeType === 1; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
  const seen = {};
  const key = (e, txt) => { const ps = []; for (let x = e, k = 0; x && x !== document.body && k < 7; x = x.parentElement, k++) ps.unshift(x.tagName.toLowerCase() + (x.id ? '#' + x.id : '') + [...x.classList].slice(0, 2).map(c => '.' + c).join(''));
    let s = ps.join('>') + (txt ? ' "' + txt.slice(0, 18) + '"' : ''); seen[s] = (seen[s] || 0) + 1; return s + (seen[s] > 1 ? ' #' + seen[s] : ''); };
  const dis = e => !!e.closest(':disabled, [aria-disabled="true"], label:has(> input:disabled)');
  const out = [], pur = [];
  for (const e of document.body.querySelectorAll('*')) {
    if (/^(SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT|path|circle|rect|line|polyline|polygon|g|defs|use|ellipse)$/i.test(e.tagName)) continue;
    if (e.closest('#mk-dv, .mk-dv-btn')) continue;
    if (!vis(e)) continue;
    const cs = getComputedStyle(e), scr = !!e.closest(SB);
    const own = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim()).map(n => n.textContent.trim()).join(' ');
    if (e.tagName.toLowerCase() === 'svg') {
      const sh = e.querySelector('path, circle, rect, line, polyline, polygon, ellipse');
      let c = null; if (sh) { const s2 = getComputedStyle(sh); c = P(s2.fill) && P(s2.fill)[3] > 0 ? P(s2.fill) : P(s2.stroke); }
      if (!c) c = P(cs.color);
      if (c && e.parentElement) { const bg = effBg(e.parentElement); out.push({ k: key(e, ''), t: 'svg', r: +cr(over(c, bg), bg).toFixed(2), fg: hex(c), bg: hex(bg), scr, o: +op(e).toFixed(2) }); if (!scr && purple(c)) pur.push({ k: key(e, '') + ' (svg)', v: hex(c) }); }
      continue;
    }
    const bg = effBg(e);
    if (own && cs.webkitTextFillColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundClip !== 'text') {
      const fg = P(cs.color); if (fg) out.push({ k: key(e, own), t: 'txt', r: +cr(over(fg, bg), bg).toFixed(2), fg: hex(fg), bg: hex(bg), scr, o: +op(e).toFixed(2), d: dis(e) });
    }
    const r = e.getBoundingClientRect(), ob = P(cs.backgroundColor);
    if (!own && ob && ob[3] > 0.5 && r.width <= 40 && r.height <= 40 && e.parentElement) {
      const pb = effBg(e.parentElement); out.push({ k: key(e, ''), t: 'gfx', r: +cr(over(ob, pb), pb).toFixed(2), fg: hex(ob), bg: hex(pb), scr, o: +op(e).toFixed(2) });
    }
    if (!scr) {
      const props = [['color', cs.color], ['background', cs.backgroundColor], ['background-image', cs.backgroundImage], ['box-shadow', cs.boxShadow]];
      for (const s of ['Top', 'Right', 'Bottom', 'Left']) if (parseFloat(cs['border' + s + 'Width']) > 0 && cs['border' + s + 'Style'] !== 'none') props.push(['border-' + s.toLowerCase(), cs['border' + s + 'Color']]);
      if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) props.push(['outline', cs.outlineColor]);
      for (const [p, v] of props) { const cs_ = p === 'background-image' || p === 'box-shadow' ? ALL(v) : [P(v)]; const hit = cs_.find(purple); if (hit && !(p === 'color' && !own)) pur.push({ k: key(e, own), p, v: hex(hit) }); }
    }
  }
  return { n: out.length, out, pur };
}

(async () => {
  const b = await chromium.launch();
  const report = {};
  for (const TH of THEMES) {
    const mk = async n => { const c = await b.newContext({ viewport: { width: W, height: 900 }, deviceScaleFactor: 1 });
      await c.addInitScript(t => { try { if (!sessionStorage.getItem('x')) { localStorage.clear(); localStorage.setItem('sbstudio-theme', t); localStorage.setItem('s4-nods', 'off'); sessionStorage.setItem('x', '1'); } } catch (e) {} }, TH);
      const p = await c.newPage(); p.on('pageerror', e => console.log(`[${n} ${TH}] page error`, e.message.slice(0, 120)));
      await p.goto(BASE(n) + '#dev'); await p.waitForTimeout(2500); return p; };
    const [p6, p7] = [await mk(6), await mk(S2)];
    const N = await p6.evaluate(() => document.querySelectorAll('[data-dv-go]').length);
    const items = [{ n: 0, name: '대문' }];
    for (const t of (RANGE || `1-${N},bp,node`).split(',')) {
      if (GO[t]) { items.push({ n: t }); continue; }
      let [a, z] = t.split('-').map(Number); z = z || a; for (let i = a; i <= z; i++) items.push({ n: i });
    }
    const z = items[items.length - 1].n;
    const rep = report[TH] = { worse: [], worse45: [], dis: [], gfx: [], pur: {}, mismatch: [] };
    for (const it of items) {
      const [dv, click] = GO[it.n] || [it.n, null];
      if (dv) await Promise.all([p6, p7].map(p => p.evaluate(n => { location.hash = 'dev/' + n; }, dv)));
      await p6.waitForTimeout(dv ? 2600 : 300);
      if (click) { await Promise.all([p6, p7].map(p => p.evaluate(s => { const e = document.querySelector(s); if (e) e.click(); }, click))); await p6.waitForTimeout(3000); }
      const name = !dv ? '대문' : click ? String(it.n) : await p6.evaluate(() => (document.querySelector('.mk-dv-btn') || {}).textContent || '');
      const [r6, r7] = await Promise.all([p6.evaluate(scan, [SB, H0]), p7.evaluate(scan, [SB, H0])]);
      if (Math.abs(r6.n - r7.n) > Math.max(3, r6.n * 0.02)) rep.mismatch.push([it.n, r6.n, r7.n]);
      const m6 = new Map(r6.out.map(x => [x.t + '|' + x.k, x]));
      for (const x of r7.out) {
        const y = m6.get(x.t + '|' + x.k); if (!y) continue;
        const tag = `${it.n} ${name.replace('개발용 화면 목록 · ', '').slice(0, 30)}`;
        const row = { at: tag, k: x.k.slice(-150), r6: y.r, r7: x.r, c6: y.fg + '/' + y.bg, c7: x.fg + '/' + x.bg, scr: x.scr, o: x.o };
        if (x.t === 'txt') { if (x.r < 3 && y.r >= 3) (x.d ? rep.dis : rep.worse).push(row); else if (x.r < 4.5 && y.r >= 4.5 && !x.d) rep.worse45.push(row); }
        else if (x.r < 2 && y.r >= 2) rep.gfx.push(Object.assign(row, { t: x.t }));
      }
      for (const q of r7.pur) { const kk = q.k.slice(-110) + ' ' + (q.p || 'svg') + ' ' + q.v; rep.pur[kk] = rep.pur[kk] || []; if (rep.pur[kk].length < 3) rep.pur[kk].push(it.n); }
      process.stdout.write(`\r${TH} ${it.n}/${z}   `);
    }
    console.log(`\n[${TH} ${W}] 글자 대비 나빠짐(<3) ${rep.worse.length} · (<4.5) ${rep.worse45.length} · 비활성 ${rep.dis.length} · 그림 ${rep.gfx.length} · 남은 보라 ${Object.keys(rep.pur).length} · 화면 상태 다름 ${rep.mismatch.length}`);
    await p6.context().close(); await p7.context().close();
  }
  if (OUT) fs.writeFileSync(OUT, JSON.stringify(report, null, 1));
  await b.close();
})();
