// @bss/ds 빌드 마무리: 토큰 CSS · 글꼴을 dist에 넣고, 배포 사이트에서 받을 수 있게 묶음(.tgz)을 dist/v2/ds에 둔다.
// 토큰 값은 DS 전달본(v2/tokens/ds/tokens.css)을 그대로 복사한다 (고치지 않음).
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, 'dist');
const v2 = resolve(here, '..');
copyFileSync(join(v2, 'tokens/ds/tokens.css'), join(dist, 'tokens.css'));
mkdirSync(join(dist, 'fonts'), { recursive: true });
copyFileSync(join(v2, 'src/site/styles/fonts/PretendardVariable.woff2'), join(dist, 'fonts/PretendardVariable.woff2'));
// @import는 맨 앞에 와야 한다
writeFileSync(
  join(dist, 'styles.css'),
  `/* @bss/ds: 디자인 토큰 + 글꼴(Pretendard). 앱 진입점에서 한 번 import 한다 */
@import url('./tokens.css');
@font-face {
  font-family: 'Pretendard';
  src: url('./fonts/PretendardVariable.woff2') format('woff2-variations');
  font-weight: 45 920;
  font-display: swap;
}
`,
);
const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
const out = resolve(v2, '../dist/v2/ds');
mkdirSync(out, { recursive: true });
const name = execFileSync('npm', ['pack', '--silent', '--pack-destination', out], { cwd: here, encoding: 'utf8' }).trim().split('\n').pop();
copyFileSync(join(out, name), join(out, 'bss-ds.tgz'));
console.log(`@bss/ds ${pkg.version} → dist/v2/ds/${name} (bss-ds.tgz)`);
