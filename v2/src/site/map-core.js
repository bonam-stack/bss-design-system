// 매핑표 공용 계산 (포털 #ds-map · AI 규칙 묶음 mapping.md가 함께 쓴다. 같은 글이 나오게 여기 한 곳에서 만든다).
// 줄 = DS라이브러리 컴포넌트 · 블록 (+ DS에 없고 SB라이브러리에만 있는 블록).
// 줄마다: DS라이브러리에 있는지(포털 주소 · Figma 컴포넌트 키) · SB라이브러리에 있는지(SB 블록 주소) · 사용 안내 · AI 설명글.
// 입력은 저장소 데이터 그대로: catalog.json items · components/<key>(Figma 키 · guide.json) · sb-patterns(.json · -full.json) · sb-ds-map.json

export const SITE = 'https://bonam-stack.github.io/bss-design-system/v2/';

const clean = (s) => String(s ?? '').replace(/\*\*|`/g, '').trim();
const bullets = (text) =>
  String(text || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.startsWith('- '))
    .map((l) => clean(l.slice(2)));
/** 스펙 글의 첫 문단들 (목록 · 표 앞까지, '패턴 이름은 …' 문장 뺌) */
const lead = (text) => {
  const out = [];
  for (const l of String(text || '').split('\n')) {
    const t = l.trim();
    if (t.startsWith('- ') || t.startsWith('|')) break;
    if (t) out.push(t);
  }
  return clean(out.join(' ').split(/(?<=[.다])\s+/).filter((x) => !/^패턴 이름은 /.test(x)).join(' '));
};
const avoidOf = (xs) => (xs || []).map((a) => (typeof a === 'string' ? { text: clean(a), alt: '' } : { text: clean(a.text), alt: clean(a.alt || '') }));

const sentences = (t, n) => {
  const xs = String(t || '').split(/(?<=\.)\s+/).filter(Boolean);
  return xs.slice(0, n).join(' ');
};
/** 거의 같은 문장 빼기 (가이드 · 정책을 합치며 겹친 말) */
const norm = (t) => String(t).replace(/\([^)]*\)/g, '').replace(/[^0-9a-zA-Z가-힣]/g, '').toLowerCase();
const bigrams = (t) => {
  const n = norm(t);
  const out = new Set();
  for (let i = 0; i < n.length - 1; i++) out.add(n.slice(i, i + 2));
  return out;
};
const dedupe = (xs) => {
  const kept = [];
  for (const x of xs) {
    const b = bigrams(x);
    const dup = kept.some((k) => {
      const kb = bigrams(k);
      let n = 0;
      b.forEach((g) => kb.has(g) && n++);
      return (2 * n) / (b.size + kb.size || 1) >= 0.6;
    });
    if (!dup) kept.push(x);
  }
  return kept;
};
/** '대신' 글자에서 DS 코드 찾기 (이름 · 코드 · 몇 가지 한국어 이름) */
const ALIAS = { 토스트: 'c-toast', 스낵바: 'c-snackbar', datefield: 'c-date-picker', 다이얼로그: 'c-dialog', 모달: 'c-modal', 버튼: 'c-button' };
const altIndex = (items) => {
  const ix = { ...ALIAS };
  for (const i of items) if (i.kind === 'comp' || i.kind === 'block') {
    ix[norm(i.name)] = i.code;
    ix[norm(i.code.slice(2))] = i.code;
  }
  return ix;
};
const altCodes = (alt, ix) => [...new Set(String(alt || '').split(/\s*[·,/]\s*|\s+또는\s+/).map((x) => ix[norm(x.replace(/\[[^\]]*\]/g, ''))]).filter(Boolean))];
/** 컴포넌트 묶음 이름 (가이드 group) */
const groupName = (g) => (!g ? '기타' : /^피드백/.test(g) ? '피드백 · 알림' : g);
const GROUP_ORDER = ['블록', '컴포넌트 › 버튼', '컴포넌트 › 입력', '컴포넌트 › 내비게이션', '컴포넌트 › 피드백 · 알림', '컴포넌트 › 컨테이너', '컴포넌트 › 테이블', '컴포넌트 › 리스트', '컴포넌트 › 기타'];
/** 묶음별로 나누기: 블록 → 컴포넌트(묶음 순) → SB에만 있음. 묶음 안은 원래 순서 */
export function groupRows(rows) {
  const keys = [...new Set(rows.map((r) => r.group))];
  const rank = (g) => {
    const i = GROUP_ORDER.indexOf(g);
    return i >= 0 ? i : g.startsWith('컴포넌트') ? GROUP_ORDER.length - 1 : 100;
  };
  keys.sort((a, b) => rank(a) - rank(b));
  return keys.map((g) => ({ group: g, rows: rows.filter((r) => r.group === g) }));
}
/** 개요 글에서 쓰임 문장 뽑기: '…곳에/때/에만 씁니다' → 쓸 때, '…은/면 X를 씁니다'(X는 다른 DS 컴포넌트) → 쓰지 않을 때 */
const overviewUsage = (text, self, ix) => {
  const use = [];
  const avoid = [];
  for (const t of clean(text).split(/(?<=\.)\s+/).slice(1)) {
    if (!/(씁니다|사용합니다)\.$/.test(t)) continue;
    const m = t.match(/^(.*?)\s*([A-Za-z가-힣]+(?: · [A-Za-z가-힣]+)*)(?:을|를) (?:씁니다|사용합니다)\.$/);
    const codes = m ? altCodes(m[2], ix).filter((c) => c !== self) : [];
    if (m && codes.length) avoid.push({ text: m[1], alt: m[2], codes });
    else if (/(곳|때|에만)/.test(t)) use.push(t);
  }
  return { use, avoid };
};
/** 블록이 놓이는 자리: 'l-general.title' → '일반형 › 페이지 타이틀' */
const placeOf = (slot, items, slots) =>
  String(slot || '')
    .split(/\s*·\s*/)
    .map((p) => p.replace(/\(.*\)$/, '').trim())
    .filter(Boolean)
    .map((p) => {
      const s = (slots || []).find((x) => x.path === p);
      const owner = p.split('.')[0];
      const on = owner === 'app' ? '앱 공통' : items.find((i) => i.code === owner)?.name || owner;
      return `${on} › ${s?.name || p.slice(owner.length + 1)} (${p})`;
    });

/**
 * @param {{ items: any[], slots?: any[], comps: Record<string, { figmaKey?: string|null, guide?: any }>, patterns: any[], sections?: Record<string, {title:string,text:string}[]>|null, map: { base: Record<string,string>, sbBlocks: Record<string,string> } }} d
 */
export function buildMap({ items, slots, comps, patterns, sections, map }) {
  const ix = altIndex(items);
  const secOf = (id) => sections?.[id] || [];
  const tidy = (u) => {
    u.what = sentences(u.what, 2);
    u.use = dedupe(u.use);
    u.do = dedupe(u.do);
    u.dont = dedupe(u.dont);
    u.avoid = u.avoid.map((a) => ({ ...a, codes: altCodes(a.alt, ix) }));
    return u;
  };
  const alts = (u) => [...new Set(u.avoid.flatMap((a) => a.codes))];
  const isSbItem = (i) => i.kind === 'block' && (map.sbBlocks[i.code] || /^tb-/.test(i.code));
  const sbOf = (code) => patterns.filter((p) => map.base[p.id] === code).map((p) => ({ id: p.id, url: `${SITE}#sbp-${p.id}` }));
  const ds = items
    .filter((i) => (i.kind === 'comp' || i.kind === 'block') && !isSbItem(i) && i.status !== 'tmp')
    .map((i) => {
      const key = i.code.slice(2);
      const c = i.kind === 'comp' ? comps[key] : null;
      const g = c?.guide?.policy;
      const desc = (i.lines || []).find((l) => l.kind === 'desc')?.text;
      const usage = tidy(
        g
          ? { what: clean(c.guide.overview || i.meaning), use: (g.when?.use || []).map(clean), avoid: avoidOf(g.when?.avoid), do: (g.do || []).map(clean), dont: (g.dont || []).map(clean) }
          : { what: clean(c?.guide?.overview || desc || i.meaning), use: (i.policy?.use || []).map(clean), avoid: avoidOf(i.policy?.avoid), do: (i.policy?.do || []).map(clean), dont: (i.policy?.dont || []).map(clean) },
      );
      if (!usage.what) usage.what = clean(i.meaning);
      const sb = sbOf(i.code);
      // DS 글에 '쓸 때' · '지킬 것'이 없으면 같은 블록의 SB 패턴 글(패턴을 사용하는 상황 · UX 사용 규칙)로 채운다
      const fromSb = (pick) => dedupe(sb.flatMap((x) => bullets(secOf(x.id).find(pick)?.text)));
      if (!usage.use.length) usage.use = fromSb((x) => x.title === '패턴을 사용하는 상황');
      // 그래도 비면 컴포넌트 개요 글의 '…에 씁니다' 문장으로 채운다 (다른 컴포넌트를 쓰라는 문장은 '쓰지 않을 때')
      if (c?.guide?.overview && (!usage.use.length || !usage.avoid.length)) {
        const fromOv = overviewUsage(c.guide.overview, i.code, ix);
        if (!usage.use.length) usage.use = fromOv.use;
        if (!usage.avoid.length) usage.avoid = fromOv.avoid;
      }
      if (!usage.do.length) usage.do = fromSb((x) => x.title.startsWith('UX 사용 규칙'));
      return {
        code: i.code,
        kind: i.kind,
        name: i.name,
        short: clean(i.meaning),
        group: i.kind === 'block' ? '블록' : `컴포넌트 › ${groupName(c?.guide?.group)}`,
        place: placeOf(i.slot, items, slots),
        alts: alts(usage),
        ds: { exists: true, url: `${SITE}#${i.code}`, figmaKey: c?.figmaKey || null },
        sb: { exists: sb.length > 0, items: sb },
        usage,
      };
    });
  // DS에 없고 SB라이브러리에만 있는 블록: 바탕 DS가 없는 등록 UI 패턴 · 기능 · BO · 임시 블록
  const sbPats = patterns
    .filter((p) => !map.base[p.id])
    .map((p) => {
      const s = secOf(p.id);
      const use = s.find((x) => x.title === '패턴을 사용하는 상황')?.text || '';
      const rules = s.find((x) => x.title.startsWith('UX 사용 규칙'))?.text || '';
      const usage = tidy({ what: lead(use) || clean(p.summary), use: bullets(use), avoid: [], do: bullets(rules), dont: [] });
      return {
        code: p.id,
        kind: 'block',
        name: p.id,
        short: clean(p.summary),
        group: `SB에만 있음 › ${p.category || '기타'}`,
        place: [],
        alts: [],
        ds: { exists: false, url: null, figmaKey: null },
        sb: { exists: true, items: [{ id: p.id, url: `${SITE}#sbp-${p.id}` }] },
        usage,
      };
    });
  const sbBlocks = items.filter(isSbItem).map((i) => {
    const usage = tidy({ what: clean((i.lines || []).find((l) => l.kind === 'desc')?.text || i.meaning), use: (i.policy?.use || []).map(clean), avoid: avoidOf(i.policy?.avoid), do: (i.policy?.do || []).map(clean), dont: (i.policy?.dont || []).map(clean) });
    return {
      code: i.code,
      kind: 'block',
      name: i.name,
      short: clean(i.meaning),
      group: 'SB에만 있음 › 앱 공통 · 임시',
      place: placeOf(i.slot, items, slots),
      alts: alts(usage),
      ds: { exists: false, url: null, figmaKey: null },
      sb: { exists: true, items: [{ id: i.code, url: `${SITE}#${i.code}` }] },
      usage,
    };
  });
  return [...ds, ...sbPats, ...sbBlocks];
}

const KIND = { comp: '컴포넌트', block: '블록' };
const N = 4;
const hash = (url) => url.replace(SITE, '');
const TODO = '정리 전';
/** 주소 기준 한 줄 (설명글의 #… 주소는 모두 이 주소 뒤에 붙는다) */
export const AI_BASE = `주소는 모두 ${SITE} 뒤에 붙입니다 (#c-button → ${SITE}#c-button).`;
/** '대신' 표시: 글자 + 찾은 DS 코드 */
export const altLabel = (a) => `${a.alt}${a.codes?.length ? ` (${a.codes.map((c) => `\`${c}\``).join(', ')})` : ''}`;

/** AI가 매핑표에서 가장 먼저 읽는 설명. 항목 순서는 늘 같고, 빈 항목은 '정리 전'으로 적는다 */
export function aiText(r) {
  const u = r.usage;
  const todo = [];
  const list = (label, xs) => {
    if (!xs.length) {
      todo.push(label);
      return [];
    }
    return [`- ${label}:`, ...xs.slice(0, N).map((x) => `  - ${x}`)];
  };
  const L = [`### ${r.name}${r.name !== r.code ? ` · \`${r.code}\`` : ''} · ${r.ds.exists ? 'DS' : 'SB'} ${KIND[r.kind]}`];
  L.push(`- 용도: ${r.short || TODO}`);
  if (r.place.length) L.push(`- 자리: ${r.place.join(' / ')}`);
  L.push(`- DS: ${r.ds.exists ? `있음 · ${hash(r.ds.url)}${r.ds.figmaKey ? ` · Figma 키 ${r.ds.figmaKey}` : ' · Figma 키 없음'}` : '없음'}`);
  L.push(`- SB: ${r.sb.exists ? `있음 · ${r.sb.items.map((x) => hash(x.url)).join(', ')}` : '없음'}`);
  if (u.what && u.what !== r.short) L.push(`- 무엇: ${u.what}`);
  L.push(...list('쓸 때', u.use));
  L.push(...list('쓰지 않을 때', u.avoid.map((a) => `${a.text}${a.alt ? ` → 대신 ${altLabel(a)}` : ''}`)));
  L.push(...list('지킬 것', u.do));
  L.push(...list('하지 말 것', u.dont));
  if (todo.length) L.push(`- ${TODO}: ${todo.join(' · ')}`);
  return L.join('\n');
}
