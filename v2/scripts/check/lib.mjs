// 검사 공용: 저장소 경로 · 컴포넌트 목록 · 빌드 결과(dist/v2)를 띄우는 작은 서버 · 브라우저
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readComponent } from '../lib/component-files.mjs';

export const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
export const V2 = ROOT + 'v2/';
export const DIST = ROOT + 'dist/v2/';
export const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
export const componentKeys = () => readJson(V2 + 'components/index.json').components;
/** component.json + layers.json을 합친 것 (예전 한 덩어리 모양) */
export const component = (k) => readComponent(V2, k);
/** Figma 레이어 데이터가 있는 컴포넌트 (Figma 비교 · 변환기 검사 대상) */
export const layeredKeys = () => componentKeys().filter((k) => component(k).variants?.some((v) => v.layer));
/** 허용 목록 (이유와 함께 적어 둔 알려진 차이) */
export const allow = readJson(new URL('./allow.json', import.meta.url));

/** CHECK_SHARD=i/n (1부터): 느린 Figma 비교를 배포 서버 n대에 나눠 돌릴 때 i번째 몫만 (j번째 검사는 j % n번 서버). 없으면 전부 */
export function shard() {
  const v = process.env.CHECK_SHARD;
  if (!v) return null;
  const m = /^(\d+)\/(\d+)$/.exec(v);
  if (!m || +m[1] < 1 || +m[1] > +m[2]) throw new Error(`CHECK_SHARD 형식 오류: ${v} (예: 2/8)`);
  return { i: +m[1] - 1, n: +m[2], label: ` · 나눔 ${m[1]}/${m[2]}` };
}
export const inShard = (j) => { const s = shard(); return !s || j % s.n === s.i; };

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' };
/** dist/v2를 띄운다 (빌드가 base './'라 루트에 그대로) */
export function serve() {
  if (!existsSync(DIST + 'index.html')) throw new Error('dist/v2가 없습니다. 먼저 npm run build:v2');
  const server = createServer((req, res) => {
    let p = normalize(decodeURIComponent(req.url.split('?')[0])).replace(/^(\.\.[/\\])+/, '');
    let f = join(DIST, p);
    if (!existsSync(f) || statSync(f).isDirectory()) f = join(DIST, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' });
    res.end(readFileSync(f));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() })));
}

/** 브라우저. CHROME_PATH가 있으면 그 Chrome을 쓴다 (로컬에 미리 깔린 Chrome) */
export async function browser() {
  const { chromium } = await import('playwright');
  // 기기마다 글자 렌더링이 달라 픽셀 비교가 흔들리지 않게: LCD(색 테두리) 렌더링 끄기 · 힌팅 고정
  const args = ['--disable-lcd-text', '--font-render-hinting=none', '--force-color-profile=srgb'];
  return chromium.launch({ args, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
}

/** 결과 모으기: fail(이름, 내용) · 끝에 요약 */
export function report(name) {
  const fails = [];
  return {
    fail: (what) => fails.push(what),
    done() {
      if (fails.length) console.log(`✗ ${name}: ${fails.length}건\n` + fails.map((f) => '  - ' + f).join('\n'));
      else console.log(`✓ ${name}`);
      return fails.length;
    },
  };
}
