// 인터랙션 토큰 공용 계산: 포털 화면 · CSS 생성 · 검사 · AI 규칙 묶음이 같은 함수를 쓴다 (원본 v2/tokens/interaction/interaction.tokens.json).

/** 토큰 경로 구간 → CSS 변수 이름. DS 전달본과 같은 규칙: 구간을 -로 잇고, 대문자 앞에 -를 넣어 소문자로 (enterSmall → enter-small) */
export const cssOf = (path) => '--' + path.map((s) => s.replace(/([A-Z])/g, '-$1').toLowerCase()).join('-');

const LAYER = { primitive: 'Primitive', semantic: 'Semantic', component: 'Component' };
const text = (type, v) => (type === 'cubicBezier' ? `cubic-bezier(${v.join(', ')})` : `${v.value}${v.unit}`);

/** DTCG 묶음 → 토큰 목록. 참조({primitive.motion.duration.100})는 끝까지 풀어 값도 함께 준다 */
export function flatten(json) {
  const list = [];
  const walk = (node, path, type) => {
    const t = node.$type || type;
    if ('$value' in node) {
      const ext = node.$extensions?.['com.bss'] || {};
      list.push({ id: path.join('.'), name: cssOf(path.slice(1)), figma: path.slice(1).join('/'), collection: LAYER[path[0]], type: t, raw: node.$value, description: node.$description || '', status: ext.status, stage: ext.stage });
      return;
    }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [...path, k], t);
  };
  for (const layer of Object.keys(LAYER)) if (json[layer]) walk(json[layer], [layer]);
  const by = new Map(list.map((t) => [t.id, t]));
  const target = (t) => (typeof t.raw === 'string' ? by.get(t.raw.replace(/^\{|\}$/g, '')) : null);
  const end = (t, seen = []) => {
    const next = target(t);
    if (typeof t.raw === 'string' && (!next || seen.includes(t.id))) throw new Error(`인터랙션 토큰 ${t.name}: 참조를 풀 수 없음 ${t.raw}`);
    return next ? end(next, [...seen, t.id]) : t;
  };
  return list.map((t) => {
    const e = end(t);
    return { ...t, ref: target(t)?.name || null, value: text(e.type, e.raw), ms: e.type === 'duration' ? e.raw.value * (e.raw.unit === 's' ? 1000 : 1) : null, curve: e.type === 'cubicBezier' ? e.raw : null };
  });
}

/** 역할(state · enter-small …)마다 시간 · 곡선 한 짝 */
export function roles(list) {
  const sem = list.filter((t) => t.collection === 'Semantic');
  return sem
    .filter((t) => t.type === 'duration')
    .map((duration) => {
      const role = duration.name.replace('--motion-duration-', '');
      return { role, duration, easing: sem.find((t) => t.name === `--motion-easing-${role}`) || null, status: duration.status, stage: duration.stage };
    });
}

/** interaction.css: 연결해 쓰는 토큰(proposed)만 내보낸다 */
export function toCss(list, version) {
  const on = list.filter((t) => t.status === 'proposed');
  const line = (t) => `  ${t.name}: ${t.ref ? `var(${t.ref})` : t.value};`;
  const part = (c) => on.filter((t) => t.collection === c).map(line);
  const still = on.filter((t) => t.collection === 'Semantic' && t.type === 'duration');
  return `/* BSS 인터랙션 토큰 v${version} — 제안 · DS 확인 전.
   DS 전달본(tokens/ds/tokens.css)에 없는 움직임 토큰을 포털이 따로 관리한다.
   interaction.tokens.json에서 만든 파일이라 직접 고치지 않는다 (v2 폴더에서 node scripts/build_interaction_tokens.mjs). */
:root {
  /* primitive: 컴포넌트에서 직접 쓰지 않는다 */
${part('Primitive').join('\n')}

  /* semantic: 역할. 시간과 곡선을 같은 역할끼리 짝으로 쓴다 */
${part('Semantic').join('\n')}
}
/* 동작 줄이기: 모든 역할의 시간을 0으로 (한 곳에서만 처리) */
@media (prefers-reduced-motion: reduce) {
  :root {
${still.map((t) => `    ${t.name}: 0ms;`).join('\n')}
  }
}
`;
}

/** 소스에서 motion('역할', …)을 쓰는지 */
export const usesRole = (source, role) => new RegExp(`\\bmotion\\(\\s*['"]${role}['"]`).test(source);
