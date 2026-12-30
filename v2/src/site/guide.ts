// NEXT BSS UX Pattern Guide를 포털 구조로 나눈 것 (scripts/structure_ux_guide.py → guides/ux-pattern/structure.json · docs/<id>.json).
//   UX 원칙 · 파운데이션(구조 · 화면 유형 · 사용 환경) · 패턴 → UX 가이드라인, 블록 → Blocks › 블록 정의, 컴포넌트 가이드 → Components
//   SB 작성 가이드 · 용어사전 → 거버넌스 › 기준 문서 · Do/Don't → 거버넌스 › UX 규칙
// 문서 목록 · 규칙은 바로 읽고, 문서 구조는 페이지를 열 때 불러온다.
import { Marked } from 'marked';
import structureJson from '../../guides/ux-pattern/structure.json';
import glossaryJson from '../../guides/ux-pattern/glossary.json';
import type { Rule } from './portal/store';

export type Place = 'start' | 'foundations' | 'patterns' | 'blocks' | 'components' | 'governance';

export interface GuideDocMeta {
  id: string;
  title: string;
  /** 가이드의 섹션 (UX 원칙 · 파운데이션 · 패턴 · 모듈 · 컴포넌트 · 가이드 활용) */
  section: string;
  /** 섹션 안의 묶음 (조회·목록 · 노드 모듈 …) */
  group: string;
  /** 포털에서 놓이는 섹션 */
  place: Place;
  /** 이 문서를 근거로 하는 카탈로그 코드 (레이아웃 · 블록 · 컴포넌트) */
  targets: string[];
  /** 본문에서 가리키는 다른 문서 */
  links: string[];
  lead: string;
}

export type Block =
  | { type: 'text'; text: string }
  | { type: 'note'; title: string; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'parts'; items: { n: number; name: string; desc: string }[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'h' | 'h4'; text: string }
  | { type: 'when'; title: string; use?: string[]; avoid?: { text: string; alt?: string }[] }
  | { type: 'cards'; items: { tag: string; title: string; body: string[]; chip: string }[] }
  /** 목업 · 예시 화면 절: 본문 없이 원본 가이드의 그 절(pages/<page>.html#<anchor>)로 연결 */
  | { type: 'source'; page: string; anchor: string };

export interface GuideDoc extends GuideDocMeta {
  overview: Block[];
  when: { use: string[]; avoid: { text: string; alt?: string }[]; useTitle?: string; avoidTitle?: string };
  sections: { title: string; blocks: Block[] }[];
  do: string[];
  dont: string[];
  ruleIds: { do: string[]; dont: string[] };
}

export interface GlossaryTerm {
  section: string;
  group: string;
  term: string;
  extra: string;
  en: string;
  abbr: string;
  meaning: string;
  docs: string[];
}

const structure = structureJson as { source: string; generated: string; docs: GuideDocMeta[]; rules: (Rule & { source: string })[] };
export const guideSource = { url: structure.source, generated: structure.generated, release: structure.source.replace(/^.*release\/(\d+)\/?$/, '$1') };
export const guideDocs = structure.docs;
/** Do/Don't에서 온 거버넌스 UX 규칙 (kind: 권장 · 금지, source: UX 패턴 가이드) */
export const guideRules = structure.rules;
export const glossary = (glossaryJson as { terms: GlossaryTerm[] }).terms;

export const guideDoc = (id: string) => guideDocs.find((d) => d.id === id) || null;
export const guideRoute = (id: string) => `g-${id}`;
export const docsIn = (place: Place) => guideDocs.filter((d) => d.place === place);
/** 이 카탈로그 코드를 근거로 하는 가이드 문서 */
export const docsFor = (code: string) => guideDocs.filter((d) => d.targets.includes(code));

const files = import.meta.glob<GuideDoc>('../../guides/ux-pattern/docs/*.json', { import: 'default' });
const cache = new Map<string, GuideDoc>();
export async function loadGuideDoc(id: string): Promise<GuideDoc> {
  if (cache.has(id)) return cache.get(id)!;
  const load = files[`../../guides/ux-pattern/docs/${id}.json`];
  if (!load) throw new Error(`${id} 문서가 없습니다`);
  const d = tidyDoc(await load());
  cache.set(id, d);
  return d;
}

// ---- 가이드 원문을 옮길 때 생긴 흔적 정리 (원문 데이터는 그대로 두고 화면에 그릴 때만) ----
// 1) 굵게 · 링크 앞뒤에서 문장이 끊겨 줄이 바뀐 것(상태 표현은⏎**공통 권장 방식**⏎입니다.)은 한 문장으로 잇는다.
//    문장 끝(. ! ? : · ~다 · ~요 · 괄호 닫힘)에서 바뀐 줄과 → · 목록 · ① 줄은 그대로 둔다.
// 2) 소개글 머리의 '### 제목' 줄은 뺀다(페이지 제목과 겹침). 소개글 안의 '###### ✓ 이럴 때 사용합니다' 목록은 Overview의 사용 · 대체 칸으로 옮긴다.
const FINAL = /([.!?。:]|다|요|\)|」|"|”|’)$/;
const LINK_END = /\]\([^)]*\)$/;
const LINE_MARK = /^(→|[-•]\s|[①-⑳]|#{1,6}\s|\d+[.)]\s|>)/;
const PARTICLE = /^(입니다|이며|이고|이다|에서|에게|으로|로|을|를|은|는|이|가|의|와|과|도|만|까지|부터|처럼|보다|에)(?![가-힣])/;
export function mendBreaks(text: string): string {
  if (!text.includes('\n')) return text;
  const out: string[] = [];
  // 인용 표시(> )만 붙은 줄은 표시를 뗀다 (원문 강조 상자를 글로 옮긴 흔적)
  for (const raw of text.split('\n')) {
    let line = raw.replace(/^>\s?/, '');
    const prev = out.length ? out[out.length - 1] : '';
    const odd = (prev.match(/\*\*/g) || []).length % 2 === 1;
    // 굵게 닫는 표시만 다음 줄 맨 앞으로 넘어간 것(…흐릅니다.⏎** 다음 문장)은 앞 줄 끝으로
    if (out.length && odd && /^\*\*(\s|$)/.test(line.trim())) {
      out[out.length - 1] = prev.trimEnd() + '**';
      line = line.trim().slice(2).trim();
      if (!line) continue;
    }
    const t = line.trim();
    if (out.length && out[out.length - 1].trim() && t) {
      const prev = out[out.length - 1];
      const open = LINK_END.test(prev) || !FINAL.test(prev.replace(/\*+$/, '').trimEnd());
      if (open && !LINE_MARK.test(prev.trimStart()) && !LINE_MARK.test(t)) {
        const glue = /(\*\*|\))$/.test(prev.trimEnd()) && PARTICLE.test(t) ? '' : ' ';
        out[out.length - 1] = prev.trimEnd() + glue + t;
        continue;
      }
    }
    out.push(line);
  }
  return out.join('\n');
}

/** 소개글 첫 줄의 마크다운 제목 표시(### Graph)를 뺀 글 (문서 목록 · 펼침 요약용) */
export const leadText = (lead: string) => lead.replace(/^#{1,6}\s+/, '');

function splitLead(lead: string): { text: string; when?: GuideDoc['when'] } {
  const text = lead.replace(/^#{1,6}\s[^\n]*\n+/, '');
  const at = text.search(/(^|\n)#{1,6}\s*[✓✕]/);
  if (at < 0) return { text };
  const when: GuideDoc['when'] = { use: [], avoid: [] };
  for (const part of text.slice(at).split(/\n(?=#{1,6}\s*[✓✕])/)) {
    const [head, ...rest] = part.trim().split('\n');
    const items = rest.map((l) => l.trim()).filter((l) => /^-\s/.test(l)).map((l) => l.replace(/^-\s+/, ''));
    const title = head.replace(/^#{1,6}\s*[✓✕]\s*/, '');
    if (/✓/.test(head)) Object.assign(when, { use: items, useTitle: title });
    else Object.assign(when, { avoid: items.map((x) => { const [t, alt] = x.split(/\s*→\s*/); return alt ? { text: t, alt } : { text: t }; }), avoidTitle: title });
  }
  return { text: text.slice(0, at).trim(), when };
}

function tidyDoc(d: GuideDoc): GuideDoc {
  const walk = (v: unknown): unknown => (typeof v === 'string' ? mendBreaks(v) : Array.isArray(v) ? v.map(walk) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) : v);
  const t = walk(d) as GuideDoc;
  const { text, when } = splitLead(t.lead || '');
  const empty = !t.when.use.length && !t.when.avoid.length;
  return { ...t, lead: text, when: when && empty ? when : t.when };
}

/** 근거 문서 표기(work-composition, form-big.html)를 가이드 문서로 */
export function guideRef(ref?: string): GuideDocMeta | null {
  if (!ref) return null;
  const m = ref.match(/^(?:pages\/)?([a-z0-9-]+?)(?:\.html)?$/);
  return m ? guideDoc(m[1]) : null;
}

// 글 안의 굵게 · 코드 · 링크. 가이드의 다른 문서 링크(grid-board.html)는 포털 페이지로, 같은 문서 안 링크(#steps)는 글자만.
const md = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    link({ href, tokens }) {
      const text = this.parser.parseInline(tokens);
      const m = href.match(/^(?:\.\/|pages\/)?([a-z0-9-]+)\.html(?:#.*)?$/);
      // v2에 페이지가 없는 문서(UX 가이드라인 · 거버넌스)는 글자만
      if (m && guideDoc(m[1])) return shownDoc(m[1]) ? `<a href="#${guideRoute(m[1])}">${text}</a>` : text;
      return /^https?:/.test(href) ? `<a href="${href}" target="_blank" rel="noopener">${text}</a>` : text;
    },
  },
});
// **굵게** 뒤에 조사가 바로 붙고 굵은 글 끝이 따옴표 · 괄호면(**'컨텐트 유틸리티'**로) 마크다운 규칙상 굵게가 안 되므로 먼저 태그로 바꾼다.
// 가린 값(010-****-1234)은 별표 넷이 붙어 있어 건드리지 않는다.
const BOLD = /(?<![*\w])\*\*(?=[^\s*])([^*\n]*?[^\s*])\*\*(?!\*)/g;
export const inline = (text: string) => md.parseInline(text.replace(BOLD, '<strong>$1</strong>')) as string;

/** v2에서 페이지가 있는 가이드 문서: 사이트맵대로 UX 패턴 가이드 전체(거버넌스 › UX 패턴 가이드) + 컴포넌트 · 블록(모듈) 가이드(그 페이지 안) */
export const shownDoc = (id: string) => !!guideDoc(id);
