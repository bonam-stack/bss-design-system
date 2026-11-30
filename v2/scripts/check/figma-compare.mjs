// Figma 비교 (빌드 결과): #compare-<key>에서 React 칸과 Figma 원본 칸을 행마다 픽셀로 비교한다.
// 기본 상태 + 켜기/끄기 속성을 하나씩 켠 상태. 크기가 1px 넘게 다르거나 다른 픽셀이 30개 넘으면 다른 행.
import { mkdirSync } from 'node:fs';
import { allow, component, layeredKeys, report } from './lib.mjs';

if (process.env.CHECK_SHOTS) mkdirSync(process.env.CHECK_SHOTS, { recursive: true });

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

/** 글꼴 · 그림 · 상태 변화가 다 그려질 때까지 */
async function settle(p) {
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => document.fonts.ready.then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))));
  await p.waitForTimeout(400);
}

async function compareOnce(p, scratch, site, key, flag) {
  // 같은 주소면 화면 상태(켠 토글)가 남으므로 매번 새로 불러온다
  await p.goto(`${site}#compare-${key}`);
  await p.reload();
  await settle(p);
  if (flag) {
    await p.click(`.cmp-flags [role=switch][aria-label="${flag}"]`);
    await settle(p);
  }
  const bad = [];
  const differs = (d) => d[4] > 30 || Math.abs(d[0] - d[2]) > 1 || Math.abs(d[1] - d[3]) > 1;
  for (const row of await p.locator('.cmp-row').all()) {
    const name = (await row.locator('.cmp-name').textContent()).trim();
    const a = row.locator('.cmp-cell[data-side=react] > *').first();
    const f = row.locator('.cmp-cell[data-side=figma] > *').first();
    if (!(await a.count()) || !(await f.count())) { bad.push(`${name} (칸이 비었음)`); continue; }
    const shot = async () => scratch.evaluate(diffScript, [(await a.screenshot({ animations: 'disabled' })).toString('base64'), (await f.screenshot({ animations: 'disabled' })).toString('base64')]);
    let d = await shot();
    // 느린 기기에서 그리는 도중에 찍힌 경우: 잠시 뒤 한 번 더
    if (differs(d)) { await p.waitForTimeout(600); d = await shot(); }
    if (differs(d)) {
      bad.push(`${name} (${d[0]}×${d[1]} ↔ ${d[2]}×${d[3]}, 다른 점 ${d[4]})`);
      // CHECK_SHOTS=폴더: 다른 행 화면을 남긴다 (GitHub Actions는 실패하면 결과물로 올림)
      if (process.env.CHECK_SHOTS) await row.screenshot({ path: `${process.env.CHECK_SHOTS}/${key}${flag ? '-' + flag : ''}-${name.replace(/[^a-z0-9]+/gi, '_')}.png` }).catch(() => {});
    }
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
