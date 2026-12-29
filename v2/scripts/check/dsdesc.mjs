// 컴포넌트 디스크립션 점검 (v2/catalog/ds-descriptions/c-<key>.json · SB 블록 디스크립션과 같은 형식)
// 디스크립션 = 기획자 · 개발자에게 그 요소의 기능과 따라야 할 정책을 알리는 글 (UI 모양 설명이 아님, 12-29 사용자 '라인은 디자인요소고 디스크랩션에 왜 포함되는지').
// 모든 컴포넌트에 하나씩 · 파일 이름 = 안의 키 = 카탈로그 코드, 번호는 1(컴포넌트) → guide.json anatomy.parts 순서대로 기능 · 정책이 있는 부품만 1-n(차례로, 빈 번호 없이).
// 기능 · 정책 없이 모양만 있는 부품(구분선 · 연결선 · 장식 등)은 줄을 두지 않고 "design": ["부품 이름"]에 적는다 — 모든 부품은 줄이 있거나 design에 있어야 한다.
// 제목의 영문 이름은 Figma 부품 이름 그대로, [@n] 참조는 있는 번호, 섹션 태그는 정해진 것만 정해진 순서로, 숫자 값(px · ms · 헥스 색)은 적지 않는다.
// 기능 디스크립션이므로 화면 스펙(크기 값 · 토큰 · 아이콘 이름 · 속성 이름과 값 · ARIA 이름)은 쓰지 않고, 1번 700 · 부품 줄 300 · 전체 2400자 이하로 짧게.
// 컴포넌트 정책 코드(UX-<KEY>-NN, 포털이 guide.json policy의 rules → do → dont 순서로 매김)는 그 컴포넌트에 있는 번호여야 한다.
import { existsSync, readdirSync } from 'node:fs';
import { V2, componentKeys, readJson, report } from './lib.mjs';

const TAGS = ['<상태/조건>', '<적용 범위>', '<데이터>', '<인터랙션>', '<기타>'];
/** 컴포넌트 디스크립션은 기능 디스크립션: 기능과 기본 정책만 짧게, 화면 스펙은 쓰지 않는다 (12-24 사용자 '기본정책과 기능이 있어야하고 아이콘이 존재해도 그냥 아이콘이 있는 버튼인거지 스몰사이즈 뭐 이런게 너무 많아진거 같아') */
const LIMIT = { top: 700, part: 300, total: 2400 };
const SPEC = [
  [/\b(x?large|medium|x?small)\b/, '크기 값(small · medium · large …)'],
  [/\b(line|filled)\/[a-z0-9-]+/, '아이콘 이름'],
  [/\b(color|border|space|radius|size|font|shadow|motion|label|title|body)[-/][a-z0-9]/, '토큰 · 글자 스타일 이름'],
  [/'[A-Za-z][\w-]*'/, "따옴표 친 영문 속성 값('square' 같은)"],
  [/\bshow[A-Z]\w*/, '속성 이름(show…)'],
  [/\baria-[a-z]+|\brole\s*["'(]/, 'ARIA 속성 이름'],
];

export default function dsdesc() {
  const r = report('컴포넌트 디스크립션 (번호 · 부품 이름 · 형식)');
  const dir = V2 + 'catalog/ds-descriptions/';
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
  const keys = componentKeys();
  /** 컴포넌트별 정책 코드 수 (store.ts guide(): rules → do → dont) */
  const policyCount = (k) => {
    if (!existsSync(V2 + `components/${k}/guide.json`)) return -1;
    const pl = readJson(V2 + `components/${k}/guide.json`).policy || {};
    return (pl.rules || []).length + (pl.do || []).length + (pl.dont || []).length;
  };
  for (const k of keys) if (!files.includes(`c-${k}.json`)) r.fail(`c-${k}: 디스크립션 파일이 없음 (catalog/ds-descriptions/c-${k}.json)`);
  for (const f of files) {
    const id = f.slice(0, -'.json'.length);
    const key = id.slice(2);
    if (!id.startsWith('c-') || !keys.includes(key)) {
      r.fail(`${f}: 없는 컴포넌트`);
      continue;
    }
    const data = readJson(dir + f);
    const own = Object.keys(data);
    if (own.length !== 1 || own[0] !== id || !Array.isArray(data[id]?.rows)) {
      r.fail(`${f}: {"${id}": {"rows": [...]}} 모양이 아님 (키 ${own.join(', ')})`);
      continue;
    }
    const extra = Object.keys(data[id]).filter((x) => x !== 'rows' && x !== 'design');
    if (extra.length) r.fail(`${id}: rows · design 말고 다른 칸 ${extra.join(', ')}`);
    const rows = data[id].rows;
    const parts = readJson(V2 + `components/${key}/guide.json`).anatomy?.parts || [];
    /** 기능 · 정책 없이 모양만 있어 줄을 두지 않은 부품 (Anatomy 부품 이름 그대로) */
    const design = data[id].design ?? [];
    if (!Array.isArray(design) || design.some((x) => typeof x !== 'string')) r.fail(`${id}: design은 부품 이름 목록`);
    const names = parts.map((p) => p.name);
    for (const d of design) if (!names.includes(d)) r.fail(`${id}: design의 '${d}'는 Anatomy 부품이 아님 (${names.join(' · ')})`);
    if (new Set(design).size !== design.length) r.fail(`${id}: design에 같은 부품이 두 번`);
    const shown = parts.filter((p) => !design.includes(p.name));
    const nums = rows.map((x) => x.num);
    const top = nums.filter((n) => /^1(-\d+)?$/.test(n));
    const want = ['1', ...shown.map((_, i) => `1-${i + 1}`)];
    if (top.join(' ') !== want.join(' ')) r.fail(`${id}: 번호가 1 → 기능 부품 차례(${want.join(' ')}, design 뺌)와 다름 (${top.join(' ')})`);
    for (const n of nums) if (!/^1(-\d+){0,2}$/.test(n)) r.fail(`${id}: 번호 모양이 다름 ${n}`);
    if (new Set(nums).size !== nums.length) r.fail(`${id}: 같은 번호가 두 번 나옴`);
    shown.forEach((p, i) => {
      const row = rows.find((x) => x.num === `1-${i + 1}`);
      if (row && !row.title.endsWith(` · ${p.name}`)) r.fail(`${id} 1-${i + 1}: 제목의 영문 이름이 부품 이름 '${p.name}'과 다름 (${row.title}) — Anatomy 차례에서 design 부품을 뺀 ${i + 1}번째`);
    });
    for (const d of design) if (rows.some((x) => x.num !== '1' && x.title.endsWith(` · ${d}`))) r.fail(`${id}: design 부품 '${d}'에 줄이 있음 (줄을 빼거나 design에서 뺀다)`);
    const has = new Set(nums);
    for (const x of rows) {
      const at = `${id} ${x.num}`;
      if (!x.title || !x.body) {
        r.fail(`${at}: 제목 · 본문이 비어 있음`);
        continue;
      }
      for (const m of x.body.matchAll(/\[@([\d-]+)\]/g)) if (!has.has(m[1])) r.fail(`${at}: 없는 번호를 가리킴 [@${m[1]}]`);
      for (const m of x.body.matchAll(/\bUX-([A-Z]+(?:-[A-Z]+)*)-(\d+)\b/g)) {
        const k = m[1].toLowerCase();
        const n = policyCount(k);
        if (n < 0) r.fail(`${at}: 없는 컴포넌트의 정책 코드 ${m[0]}`);
        else if (+m[2] < 1 || +m[2] > n) r.fail(`${at}: 정책 코드 ${m[0]}가 없음 (${k} 정책은 UX-${m[1]}-01~${String(n).padStart(2, '0')})`);
      }
      if (/\b\d+(\.\d+)?(px|ms)\b|#[0-9a-fA-F]{6}\b/.test(x.body)) r.fail(`${at}: 숫자 값(px · ms · 헥스 색)을 적지 않는다 (속성 값 이름 · 토큰 이름으로)`);
      const tags = x.body
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => /^<[^>]+>$/.test(l));
      for (const t of tags) if (!TAGS.includes(t)) r.fail(`${at}: 정해지지 않은 섹션 태그 ${t}`);
      const order = tags.map((t) => TAGS.indexOf(t)).filter((v) => v >= 0);
      if (order.some((v, i) => i && v <= order[i - 1])) r.fail(`${at}: 섹션 태그 차례가 ${TAGS.join(' → ')}와 다름`);
      if (x.num !== '1' && tags.includes('<적용 범위>')) r.fail(`${at}: <적용 범위>는 1(컴포넌트 전체)에만 쓴다`);
      for (const [re, what] of SPEC) {
        const m = x.body.match(re);
        if (m) r.fail(`${at}: 화면 스펙(${what})은 쓰지 않는다 — 기능 · 기본 정책만 ("${m[0]}")`);
      }
      const lim = x.num === '1' ? LIMIT.top : LIMIT.part;
      if (x.body.length > lim) r.fail(`${at}: 너무 긺 ${x.body.length}자 (${x.num === '1' ? '1번' : '부품 줄'} ${lim}자 이하 — 짧은 기능 디스크립션으로)`);
    }
    const total = rows.reduce((n, x) => n + (x.body || '').length, 0);
    if (total > LIMIT.total) r.fail(`${id}: 전체 ${total}자 (${LIMIT.total}자 이하)`);
  }
  return r.done();
}
