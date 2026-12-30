// Figma 비교 (빌드 결과): #compare-<key>에서 React 칸과 Figma 원본 칸을 행마다 픽셀로 비교한다.
// 기본 상태 + 켜기/끄기 속성을 하나씩 켠 상태. 크기가 1px 넘게 다르거나 다른 픽셀이 30개 넘으면 다른 행.
import { mkdirSync } from 'node:fs';
import { allow, component, inShard, layeredKeys, report, shard } from './lib.mjs';

if (process.env.CHECK_SHOTS) mkdirSync(process.env.CHECK_SHOTS, { recursive: true });

const diffScript = async ([x, y]) => {
  const load = (s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + s; });
  const A = await load(x), B = await load(y);
  const w = Math.min(A.width, B.width), h = Math.min(A.height, B.height);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.drawImage(A, 0, 0); const da = g.getImageData(0, 0, w, h).data;
  g.clearRect(0, 0, w, h); g.drawImage(B, 0, 0); const db = g.getImageData(0, 0, w, h).data;
  // 주변 1픽셀 안에 비슷한 색이 있으면 같은 점으로 본다 (기기마다 글자 가장자리 안티에일리어싱이 반 픽셀씩 어긋나는 것은 넘기고,
  // 아이콘이 빠지거나 색 · 크기가 바뀌는 실제 차이는 잡는다). 양쪽 방향 모두 본다
  const near = (p, q, x, y) => {
    const i = (y * w + x) * 4;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const j = (Y * w + X) * 4;
      if (Math.abs(p[i] - q[j]) + Math.abs(p[i + 1] - q[j + 1]) + Math.abs(p[i + 2] - q[j + 2]) <= 60) return true;
    }
    return false;
  };
  let n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!near(da, db, x, y) || !near(db, da, x, y)) n++;
  return [A.width, A.height, B.width, B.height, n];
};

/** 글꼴 · 그림 · 상태 변화가 다 그려질 때까지 */
async function settle(p) {
  await p.waitForLoadState('networkidle');
  await p.evaluate(() => document.fonts.ready.then(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))));
  await p.waitForTimeout(400);
}

export async function compareOnce(p, scratch, site, key, flag) {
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
    // 화면 가장자리에 걸치면 마지막 한 줄이 화면 밖에서 찍혀 달라진다 → 행을 화면 가운데로
    await row.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const shot = async () => scratch.evaluate(diffScript, [(await a.screenshot({ animations: 'disabled', timeout: 5000 })).toString('base64'), (await f.screenshot({ animations: 'disabled', timeout: 5000 })).toString('base64')]);
    // 칸이 크기 0이라 찍을 수 없으면 검사를 멈추지 않고 다른 행으로 센다
    let d;
    try { d = await shot(); } catch { bad.push(`${name} (칸이 보이지 않음)`); continue; }
    // 느린 기기에서 그리는 도중에 찍힌 경우: 잠시 뒤 한 번 더
    if (differs(d)) { await p.waitForTimeout(600); d = await shot().catch(() => d); }
    if (differs(d)) {
      bad.push(`${name} (${d[0]}×${d[1]} ↔ ${d[2]}×${d[3]}, 다른 점 ${d[4]})`);
      // CHECK_SHOTS=폴더: 다른 행 화면을 남긴다 (GitHub Actions는 실패하면 결과물로 올림)
      if (process.env.CHECK_SHOTS) await row.screenshot({ path: `${process.env.CHECK_SHOTS}/${key}${flag ? '-' + flag : ''}-${name.replace(/[^a-z0-9]+/gi, '_')}.png` }).catch(() => {});
    }
  }
  return bad;
}

export default async function figmaCompare(site, b) {
  let j = 0, ran = 0;
  const r = report(`Figma 비교 (React ↔ Figma 원본 픽셀)${shard()?.label ?? ''}`);
  const p = await b.newPage({ viewport: { width: 2400, height: 2000 } });
  const scratch = await b.newPage();
  for (const key of layeredKeys()) {
    const flags = [null, ...component(key).props.filter((x) => x.type === 'boolean').map((x) => x.name)];
    const ok = allow.figmaCompare[key] || {};
    for (const flag of flags) {
      if (!inShard(j++)) continue;
      ran++;
      const bad = await compareOnce(p, scratch, site, key, flag);
      const max = ok[flag ?? '*'] ?? ok['*'] ?? 0;
      if (bad.length > max) r.fail(`${key}${flag ? ` (${flag} 켬)` : ''}: 다른 행 ${bad.length}개 (허용 ${max}) · ${bad.slice(0, 3).join(' · ')}`);
    }
  }
  await p.close();
  await scratch.close();
  if (shard()) console.log(`  (Figma 비교 ${j}회 중 ${ran}회)`);
  return r.done();
}
