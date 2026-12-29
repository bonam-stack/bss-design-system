// v2 검사 모음. 배포 전에 GitHub Actions가 돌리고, 하나라도 실패하면 배포하지 않는다.
//   npm run check:v2          빌드(포털 · @bss/ds 묶음) 후 전부
//   node v2/scripts/check/run.mjs --fast   브라우저 없이 (소스 · 변환기만)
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
let fails = 0;
fails += source();
fails += await interaction();
fails += extract();
fails += sbcheck();
fails += sbnods();
fails += dsdesc();
fails += dspolicy();
fails += sitecode();
if (!fast) {
  const site = await serve();
  const b = await browser();
  try {
    fails += await pages(site.url, b);
    fails += await dark(site.url, b);
    fails += await figmaCompare(site.url, b);
    fails += await codegen(site.url, b);
    fails += await behavior(site.url, b);
  } finally {
    await b.close();
    site.close();
  }
}
console.log(fails ? `\n검사 실패 ${fails}건 · 배포하지 않습니다` : '\n검사 모두 통과');
process.exit(fails ? 1 : 0);
