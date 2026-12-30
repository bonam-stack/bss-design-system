// 레이어 → React 코드 생성기 검사 (빌드 결과): 포털 새 컴포넌트 페이지의 "Figma 레이어로 만들기"가 만드는 코드를
// 게시 코드로 넣고 #compare-<key>에서 Figma 원본과 픽셀 비교한다 (기본 상태). 생성 코드가 Figma와 다르게 그리면 실패.
// figma-codegen.ts는 TS + JSON import라 esbuild(Vite에 들어 있음)로 한 파일로 묶어 불러온다.
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, transform } from 'esbuild';
import { V2, allow, component, inShard, layeredKeys, report, shard } from './lib.mjs';
import { compareOnce } from './figma-compare.mjs';

export async function loadCodegen() {
  const out = join(mkdtempSync(join(tmpdir(), 'codegen-')), 'codegen.mjs');
  await build({ entryPoints: [V2 + 'src/site/figma-codegen.ts'], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'warning' });
  return import(pathToFileURL(out).href);
}

const pascal = (k) => k.replace(/(^|-)([a-z])/g, (_, __, x) => x.toUpperCase());

export default async function codegen(site, b) {
  const r = report(`레이어로 만든 코드 (생성 코드 ↔ Figma 원본 픽셀)${shard()?.label ?? ''}`);
  const { codeFromFigma } = await loadCodegen();
  // 슬롯 컴포넌트 (저장소에 아직 없는 ContextMenu, Figma 8487:11530에서 읽은 것): 슬롯 → children, 항목 → 작은 컴포넌트
  const cm = codeFromFigma('ContextMenu', JSON.parse(readFileSync(new URL('./fixtures/context-menu.json', import.meta.url), 'utf8')));
  try {
    await transform(cm.code, { loader: 'tsx' });
    if (!/children \?\? \(/.test(cm.code)) r.fail('context-menu: 슬롯이 children으로 바뀌지 않음');
    if (!/export function MenuItem\(\{[^}]*label = "Menu"[^}]*showDivider = false/.test(cm.code)) r.fail('context-menu: 슬롯 항목이 MenuItem(label · showDivider) 컴포넌트가 아님');
    if (!/<MenuItem [^>]*\bshowDivider(?=[\s/])/.test(cm.code)) r.fail('context-menu: 두 번째 항목의 구분선(showDivider)이 빠짐');
  } catch (e) {
    r.fail(`context-menu: 생성 코드 문법 오류 · ${e.message.split('\n')[0]}`);
  }
  const p = await b.newPage({ viewport: { width: 2400, height: 2000 } });
  const scratch = await b.newPage();
  await p.goto(site + '#overview');
  await p.waitForTimeout(500);
  for (const [j, key] of layeredKeys().entries()) {
    if (!inShard(j)) continue;
    const g = codeFromFigma(pascal(key), component(key));
    if (!g) { r.fail(`${key}: 코드를 만들지 못함`); continue; }
    await p.evaluate(([key, code]) => {
      const s = JSON.parse(localStorage.getItem('bss-ds-v2.portal'));
      s.pub.code[key] = code;
      localStorage.setItem('bss-ds-v2.portal', JSON.stringify(s));
    }, [key, g.code]);
    const bad = await compareOnce(p, scratch, site, key, null);
    const max = (allow.codegen || {})[key] ?? 0;
    if (bad.length > max) r.fail(`${key}: 다른 행 ${bad.length}개 (허용 ${max}) · ${bad.slice(0, 3).join(' · ')}`);
    // 다음 컴포넌트 검사에 섞이지 않게 게시 코드를 되돌린다
    await p.evaluate((key) => {
      const s = JSON.parse(localStorage.getItem('bss-ds-v2.portal'));
      delete s.pub.code[key];
      localStorage.setItem('bss-ds-v2.portal', JSON.stringify(s));
    }, key);
  }
  await p.close();
  await scratch.close();
  return r.done();
}
