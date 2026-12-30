// v2 검사 모음. 배포 전에 GitHub Actions가 돌리고, 하나라도 실패하면 배포하지 않는다.
//   npm run check:v2          빌드(포털 · @bss/ds 묶음) 후 전부
//   node v2/scripts/check/run.mjs --fast   브라우저 없이 (소스 · 변환기만)
//   --part=main            Figma 비교 · 생성 코드 비교(느린 픽셀 비교)만 빼고 전부
//   --part=figma           Figma 비교 · 생성 코드 비교만. CHECK_SHARD=i/n이면 n대 중 i번째 몫만 (배포 때 여러 서버에 나눠 동시에)
// 로컬에 미리 깔린 Chrome을 쓰려면 CHROME_PATH=/usr/bin/google-chrome
import source from './source.mjs';
import interaction from './interaction.mjs';
import extract from './extract.mjs';
import sbcheck from './sbcheck.mjs';
import sbnods from './sbnods.mjs';
import dsdesc from './dsdesc.mjs';
import dspolicy from './dspolicy.mjs';
import sitecode from './sitecode.mjs';
import pages from './pages.mjs';
import dark from './dark.mjs';
import figmaCompare from './figma-compare.mjs';
import codegen from './codegen.mjs';
import behavior from './behavior.mjs';
import { browser, serve } from './lib.mjs';

const fast = process.argv.includes('--fast');
const part = process.argv.find((a) => a.startsWith('--part='))?.slice(7) ?? 'all';
if (!['all', 'main', 'figma'].includes(part)) {
  console.error(`--part는 main 또는 figma입니다: ${part}`);
  process.exit(2);
}
const rest = part !== 'figma';
const slow = part !== 'main';
let fails = 0;
if (rest) {
  fails += source();
  fails += await interaction();
  fails += extract();
  fails += sbcheck();
  fails += sbnods();
  fails += dsdesc();
  fails += dspolicy();
  fails += sitecode();
}
if (!fast) {
  const site = await serve();
  const b = await browser();
  try {
    if (rest) fails += await pages(site.url, b);
    if (rest) fails += await dark(site.url, b);
    if (slow) fails += await figmaCompare(site.url, b);
    if (slow) fails += await codegen(site.url, b);
    if (rest) fails += await behavior(site.url, b);
  } finally {
    await b.close();
    site.close();
  }
}
console.log(fails ? `\n검사 실패 ${fails}건 · 배포하지 않습니다` : '\n검사 모두 통과');
process.exit(fails ? 1 : 0);
