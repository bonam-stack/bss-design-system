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

/**
 * @param {{ items: any[], comps: Record<string, { figmaKey?: string|null, guide?: any }>, patterns: any[], sections?: Record<string, {title:string,text:string}[]>|null, map: { base: Record<string,string>, sbBlocks: Record<string,string> } }} d
 */
export function buildMap({ items, comps, patterns, sections, map }) {
  const isSbItem = (i) => i.kind === 'block' && (map.sbBlocks[i.code] || /^tb-/.test(i.code));
  const sbOf = (code) => patterns.filter((p) => map.base[p.id] === code).map((p) => ({ id: p.id, url: `${SITE}#sbp-${p.id}` }));
  const ds = items
    .filter((i) => (i.kind === 'comp' || i.kind === 'block') && !isSbItem(i) && i.status !== 'tmp')
    .map((i) => {
      const key = i.code.slice(2);
      const c = i.kind === 'comp' ? comps[key] : null;
      const g = c?.guide?.policy;
      const desc = (i.lines || []).find((l) => l.kind === 'desc')?.text;
      const usage = g
        ? { what: clean(c.guide.overview || i.meaning), use: (g.when?.use || []).map(clean), avoid: avoidOf(g.when?.avoid), do: (g.do || []).map(clean), dont: (g.dont || []).map(clean) }
        : { what: clean(desc || i.meaning), use: (i.policy?.use || []).map(clean), avoid: avoidOf(i.policy?.avoid), do: (i.policy?.do || []).map(clean), dont: (i.policy?.dont || []).map(clean) };
      if (!usage.what) usage.what = clean(i.meaning);
      const sb = sbOf(i.code);
      return {
        code: i.code,
        kind: i.kind,
        name: i.name,
        ds: { exists: true, url: `${SITE}#${i.code}`, figmaKey: c?.figmaKey || null },
        sb: { exists: sb.length > 0, items: sb },
        usage,
      };
    });
  // DS에 없고 SB라이브러리에만 있는 블록: 바탕 DS가 없는 등록 UI 패턴 · 기능 · BO · 임시 블록
  const secOf = (id) => sections?.[id] || [];
  const sbPats = patterns
    .filter((p) => !map.base[p.id])
    .map((p) => {
      const s = secOf(p.id);
      const use = s.find((x) => x.title === '패턴을 사용하는 상황')?.text || '';
      const rules = s.find((x) => x.title.startsWith('UX 사용 규칙'))?.text || '';
      return {
        code: p.id,
        kind: 'block',
        name: p.id,
        ds: { exists: false, url: null, figmaKey: null },
        sb: { exists: true, items: [{ id: p.id, url: `${SITE}#sbp-${p.id}` }] },
        usage: { what: lead(use) || clean(p.summary), use: bullets(use), avoid: [], do: bullets(rules), dont: [] },
      };
    });
  const sbBlocks = items.filter(isSbItem).map((i) => ({
    code: i.code,
    kind: 'block',
    name: i.name,
    ds: { exists: false, url: null, figmaKey: null },
    sb: { exists: true, items: [{ id: i.code, url: `${SITE}#${i.code}` }] },
    usage: { what: clean((i.lines || []).find((l) => l.kind === 'desc')?.text || i.meaning), use: (i.policy?.use || []).map(clean), avoid: avoidOf(i.policy?.avoid), do: (i.policy?.do || []).map(clean), dont: (i.policy?.dont || []).map(clean) },
  }));
  return [...ds, ...sbPats, ...sbBlocks];
}

const KIND = { comp: '컴포넌트', block: '블록' };
const cap = (xs, n) => (xs.length > n ? xs.slice(0, n) : xs);

/** AI가 매핑표에서 가장 먼저 읽는 설명: 무엇인지 · 어디 있는지 · 언제 쓰고 언제 쓰지 않는지 · 지킬 것 */
export function aiText(r) {
  const u = r.usage;
  const L = [`### ${r.name}${r.name !== r.code ? ` (${r.code})` : ''} · ${r.ds.exists ? 'DS' : 'SB'} ${KIND[r.kind]}`];
  L.push(`- DS라이브러리: ${r.ds.exists ? `있음 · ${r.ds.url}${r.ds.figmaKey ? ` · Figma 컴포넌트 키 ${r.ds.figmaKey}` : ''}` : '없음'}`);
  L.push(`- SB라이브러리: ${r.sb.exists ? `있음 · ${r.sb.items.map((x) => (x.id === r.code ? x.url : `${x.id} ${x.url}`)).join(' · ')}` : '없음'}`);
  if (u.what) L.push(`- 무엇: ${u.what}`);
  if (u.use.length) L.push('- 쓸 때:', ...cap(u.use, 6).map((x) => `  - ${x}`));
  if (u.avoid.length) L.push('- 쓰지 않을 때:', ...cap(u.avoid, 6).map((a) => `  - ${a.text}${a.alt ? ` → 대신 ${a.alt}` : ''}`));
  if (u.do.length) L.push('- 지킬 것:', ...cap(u.do, 6).map((x) => `  - ${x}`));
  if (u.dont.length) L.push('- 하지 말 것:', ...cap(u.dont, 6).map((x) => `  - ${x}`));
  return L.join('\n');
}
