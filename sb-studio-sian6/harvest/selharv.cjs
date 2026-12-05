// Select: 정적 렌더로 안 나오는 상태(옵션 마우스 올림 · 누름 · 방향키 이동, 목록 스크롤바)를 브라우저에서 React를 실제로 띄워 마크업으로 모음
// 결과 out/select-rows.json: { list: [{asg, html}], option: [{asg, html, idx}] } — gen2.cjs가 읽어 같은 방식으로 CSS를 냄
const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 800, height: 900 } });
  await p.setContent('<!doctype html><html><head><style>' + fs.readFileSync(require('./v2dir.cjs') + '/tokens/ds/tokens.css', 'utf8') + '*{box-sizing:border-box}</style></head><body style="margin:0"><div id="h" style="padding:40px;width:400px"></div></body></html>');
  await p.addScriptTag({ content: fs.readFileSync(__dirname + '/out/dsb.js', 'utf8') });
  const out = { list: [], option: [] };
  const mount = (props) => p.evaluate(props => { const h = document.getElementById('h'); if (window.__r) window.__r.unmount(); h.innerHTML = ''; window.__r = DSB.createRoot(h); DSB.flushSync(() => window.__r.render(DSB.h(DSB.Select, props))); }, props);
  const html = () => p.evaluate(() => document.getElementById('h').innerHTML);
  const park = async () => { await p.mouse.move(790, 890); await p.waitForTimeout(30); };
  const seen = new Set();
  const grabOpts = async (size, extra) => {
    const h = await html();
    const lis = await p.evaluate(() => [...document.querySelectorAll('#h li[role=option]')].map(li => ({ sel: li.getAttribute('aria-selected') === 'true', dis: li.getAttribute('aria-disabled') === 'true', kn: !!li.querySelector('[data-part=focusRing]') })));
    lis.forEach((o, i) => {
      const st = o.dis ? 'disabled' : (extra[i] || (o.kn ? 'hover' : 'default'));
      const asg = { size, selected: o.sel, state: st, kn: o.kn };
      const k = JSON.stringify(asg); if (seen.has(k)) return; seen.add(k);
      out.option.push({ asg, html: h, idx: i });
    });
  };
  const O4 = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C', disabled: true }, { value: 'd', label: 'D' }];
  for (const size of ['large', 'medium', 'small']) {
    const base = { size, options: O4, width: '100%', className: `ds-select__root ds-select--${size} ds-select--none` };
    // 마우스로 열기 → 기본 · 올림 · 누름
    await mount({ ...base, defaultValue: 'b' });
    await p.click('#h [data-part=selectBox]'); await park(); await grabOpts(size, {});
    for (const i of [0, 1]) {
      const li = p.locator('#h li[role=option]').nth(i);
      await li.hover(); await p.waitForTimeout(30); await grabOpts(size, { [i]: 'hover' });
      await p.mouse.down(); await p.waitForTimeout(30); await grabOpts(size, { [i]: 'pressed' });
      await park(); await p.mouse.up(); await p.waitForTimeout(30);
    }
    // 방향키로 열기 · 옮기기 → 방향키 표시(포커스 링) + 올림 모양
    await mount({ ...base, defaultValue: 'b' });
    await p.focus('#h [data-part=selectBox]'); await p.keyboard.press('ArrowDown'); await p.waitForTimeout(30); await park(); await grabOpts(size, {});
    await p.keyboard.press('ArrowDown'); await p.waitForTimeout(30); await grabOpts(size, {});
    // 고른 값이 비활성 옵션
    await mount({ ...base, defaultValue: 'c' });
    await p.click('#h [data-part=selectBox]'); await park(); await grabOpts(size, {});
    // 목록 스크롤바: 옵션이 7개를 넘을 때 (목록 틀 단위 — 칸 · 목록 · 스크롤바)
    await mount({ ...base, defaultValue: 'o3', options: Array.from({ length: 12 }, (_, i) => ({ value: 'o' + i, label: 'O' + i })) });
    await p.click('#h [data-part=selectBox]'); await park();
    out.list.push({ asg: { size, importance: 'none', invalid: false, value: true, state: 'open', focus: false, frame: false, over: true }, html: await html() });
  }
  fs.writeFileSync(__dirname + '/out/select-rows.json', JSON.stringify(out));
  console.log('list', out.list.length, 'option', out.option.length, out.option.map(o => JSON.stringify(o.asg)).join('\n'));
  console.log(out.list[1].html.replace(/<svg.*?<\/svg>/g, '<svg/>').replace(/<li[\s\S]*<\/li>/, '<li…/>'));
  await b.close();
})();
