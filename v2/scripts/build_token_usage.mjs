// 토큰 추적 자료: 컴포넌트를 상태별로 그려 쓰는 토큰을 모아 catalog/token-usage.json에 적는다 (토큰 목록 · 인터랙션 토큰 화면이 읽는다)
// v2 폴더에서: node scripts/build_token_usage.mjs
// 빌드(npm run build:v2)가 먼저 다시 만들므로 배포본은 늘 맞다. 개발 서버(5173)는 저장소 파일을 그대로 읽으니, 컴포넌트를 고친 뒤 돌려서 함께 커밋한다.
// 잊은 것은 빌드 없이 도는 검사(run.mjs --fast)가 잡고, 빌드하다 달라졌으면 여기서 알린다.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { tokenUsage, usageText } from './lib/token-usage.mjs';

const u = await tokenUsage();
if (u.failed.length) {
  console.error(`토큰 추적: 그리지 못한 컴포넌트가 있어 만들지 않음\n  ${u.failed.join('\n  ')}`);
  process.exit(1);
}
const file = fileURLToPath(new URL('../catalog/token-usage.json', import.meta.url));
const next = usageText(u);
if (!existsSync(file) || readFileSync(file, 'utf8') !== next) {
  writeFileSync(file, next);
  console.warn('토큰 추적: catalog/token-usage.json이 바뀜 → 함께 커밋한다');
}
if (u.missed.length) console.warn(`토큰 추적: 코드에 있는데 그려지지 않은 토큰 (쓰는 것으로 적음. lib/token-usage.mjs의 EXTRA에 그리는 조건을 더한다)\n  ${u.missed.join('\n  ')}`);
console.log(`token-usage.json: 컴포넌트 ${Object.keys(u.components).length}개를 ${u.drawn}번 그려 토큰 ${new Set(Object.values(u.components).flat()).size}개를 모음`);
