// 컴포넌트 소스 파일 나누기 · 합치기
//   components/<key>/component.json : 가벼운 본문 — 이름 · 설명 · Figma 주소 · 속성 · 변형 목록(nodeId · key · props · size) · 토큰 · 글자 스타일. AI · Studio가 읽는 파일
//   components/<key>/layers.json    : 무거운 Figma 레이어 원본 — 변형 nodeId → 레이어 트리. Figma 원본 그리기 · Figma 비교 · 변환기 검사만 쓴다
// 둘을 합치면 예전 component.json(schemaVersion 2) 한 덩어리와 같다. 이름(속성 · 선택지)은 Figma 원본 그대로.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export const LAYERS_NOTE = 'component.json의 변형별 Figma 레이어 원본 (변형 nodeId → 레이어). 사람이 고치지 않고 Figma에서 다시 읽는다. 합치는 법: v2/scripts/lib/component-files.mjs';

/** 합친 컴포넌트 → { component(가벼운 본문), layers(파일 내용) } */
export function splitComponent(c) {
  const layers = {};
  const variants = c.variants.map(({ layer, ...v }) => {
    if (layer) layers[v.nodeId] = layer;
    return v;
  });
  return { component: { ...c, variants }, layers: { $description: LAYERS_NOTE, key: c.key, layers } };
}

/** 가벼운 본문 + layers.json 내용 → 합친 컴포넌트 */
export function joinComponent(c, l) {
  if (!l) return c;
  return { ...c, variants: c.variants.map((v) => (l.layers[v.nodeId] ? { ...v, layer: l.layers[v.nodeId] } : v)) };
}

const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
/** 저장소에서 합쳐 읽기 (root = v2/) */
export function readComponent(root, key) {
  const dir = `${root}components/${key}/`;
  return joinComponent(readJson(dir + 'component.json'), existsSync(dir + 'layers.json') ? readJson(dir + 'layers.json') : null);
}

/** 합친 컴포넌트를 둘로 나눠 쓰기. 레이어가 없으면 layers.json을 쓰지 않는다 */
export function writeComponent(root, c) {
  const dir = `${root}components/${c.key}/`;
  mkdirSync(dir, { recursive: true });
  const { component, layers } = splitComponent(c);
  writeFileSync(dir + 'component.json', JSON.stringify(component, null, 2) + '\n');
  if (Object.keys(layers.layers).length) writeFileSync(dir + 'layers.json', JSON.stringify(layers) + '\n');
}
