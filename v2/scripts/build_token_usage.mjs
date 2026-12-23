// 토큰 추적 자료: 컴포넌트를 상태별로 그려 쓰는 토큰을 모아 catalog/token-usage.json에 적는다 (토큰 목록 · 인터랙션 토큰 화면이 읽는다)
// v2 폴더에서: node scripts/build_token_usage.mjs   (npm run build:v2가 먼저 돌리고, 컴포넌트를 고친 뒤 다시 만들지 않으면 검사가 실패한다)
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tokenUsage, usageText } from './lib/token-usage.mjs';

const u = await tokenUsage();
if (u.failed.length) {
  console.error(`토큰 추적: 그리지 못한 컴포넌트가 있어 만들지 않음\n  ${u.failed.join('\n  ')}`);
  process.exit(1);
}
writeFileSync(fileURLToPath(new URL('../catalog/token-usage.json', import.meta.url)), usageText(u));
if (u.missed.length) console.warn(`토큰 추적: 코드에 있는데 그려지지 않은 토큰 (쓰는 것으로 적음. lib/token-usage.mjs의 EXTRA에 그리는 조건을 더한다)\n  ${u.missed.join('\n  ')}`);
console.log(`token-usage.json: 컴포넌트 ${Object.keys(u.components).length}개를 ${u.drawn}번 그려 토큰 ${new Set(Object.values(u.components).flat()).size}개를 모음`);
