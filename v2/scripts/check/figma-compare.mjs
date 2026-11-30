// Figma 비교 (빌드 결과): #compare-<key>에서 React 칸과 Figma 원본 칸을 행마다 픽셀로 비교한다.
// 기본 상태 + 켜기/끄기 속성을 하나씩 켠 상태. 크기가 1px 넘게 다르거나 다른 픽셀이 30개 넘으면 다른 행.
import { allow, component, layeredKeys, report } from './lib.mjs';

const diffScript = async ([x, y]) => {
  const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
  const A = await load(x), B = await load(y);
  const w = Math.min(A.width, B.width), h = Math.min(A.height, B.height);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, w, h).data;
  g.clearRect(0, 0, w, h); g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, w, h).data;
  let n = 0;
  for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 60) n++;
  return [A.width, A.height, B.width, B.height, n];
};

async function compareOnce(p, scratch, site, key, flag) {
  // 같은 주소면 화면 상태(켠 토글)가 남으므로 매번 새로 불러온다
  await p.goto(`${site}#compare-${key}`);
  await p.reload();
  await p.waitForTimeout(1200);
  if (flag) { await p.click(`.cmp-flags [role=switch][aria-label="${flag}"]`); await p.waitForTimeout(300); }
  const bad = [];
  for (const row of await p.locator('.cmp-row').all()) {
    const name = (await row.locator('.cmp-name').textContent()).trim();
    const a = row.locator('.cmp-cell[data-side=react] > *').first();
    const f = row.locator('.cmp-cell[data-side=figma] > *').first();
    if (!(await a.count()) || !(await f.count())) { bad.push(`${name} (칸이 비었음)`); continue; }
    const d = await scratch.evaluate(diffScript, [(await a.screenshot()).toString('base64'), (await f.screenshot()).toString('base64')]);
    if (d[4] > 30 || Math.abs(d[0] - d[2]) > 1 || Math.abs(d[1] - d[3]) > 1) bad.push(`${name} (${d[0]}×${d[1]} ↔ ${d[2]}×${d[3]}, 다른 점 ${d[4]})`);
  }
  return bad;
}

export default async function figmaCompare(site, b) {
  const r = report('Figma 비교 (React ↔ Figma 원본 픽셀)');
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
  const scratch = await b.newPage();
  for (const key of layeredKeys()) {
    const flags = [null, ...component(key).props.filter((x) => x.type === 'boolean').map((x) => x.name)];
    const ok = allow.figmaCompare[key] || {};
    for (const flag of flags) {
      const bad = await compareOnce(p, scratch, site, key, flag);
      const max = ok[flag ?? '*'] ?? ok['*'] ?? 0;
      if (bad.length > max) r.fail(`${key}${flag ? ` (${flag} 켬)` : ''}: 다른 행 ${bad.length}개 (허용 ${max}) · ${bad.slice(0, 3).join(' · ')}`);
    }
  }
  await p.close();
  await scratch.close();
  return r.done();
}
