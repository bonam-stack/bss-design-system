// Foundations › 디자인 토큰: DS 토큰 전달본에 함께 온 개발 가이드를 그대로 보여 주고, 그 아래에 포털이 관리하는 안내(인터랙션 토큰 · 쓰는 곳 찾기)를 출처를 나눠 붙인다. 전달본은 직접 고치지 않는다. (변경 이력 문서는 지금 화면에 두지 않는다)
import { Marked } from 'marked';
import type { Token, TokensList } from 'marked';
import { CodeBlock, Head, ruleCodeHtml } from '../ui';
import guide from '../../../tokens/ds/00_개발-가이드.md?raw';
import portalGuide from '../../../guides/interaction-token-guide.md?raw';
import figmaGuide from '../../../guides/figma-guide.md?raw';
import variables from '../../../tokens/variables.json';

const md = new Marked({ gfm: true });
/** 큰 제목의 '1. ' 같은 번호는 뗀다: 섹션 번호는 페이지 틀(기준 문서)이 붙인다 — v2/PAGE_RULES.md §3-C */
const unnum = (t: string) => t.replace(/^(##\s+)\d+\.\s+/gm, '$1');
/** 표는 본문 폭을 다 쓰고, 넓은 표만 가로로 넘긴다 (표를 감싸는 칸이 가로 스크롤을 맡음).
 *  판정 코드 모양만 든 칸(예 FIG-01)은 판정 코드 꼬리표(RuleCode와 같은 꼴)로, 한 줄로 둔다(.nw): 'FIG-' / '01'로 꺾이지 않게 (규칙서 Y-376 · PAGE_RULES §8) */
const tidy = (h: string) =>
  h
    .replace(/<table>/g, '<div class="ux-tbl"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/<td( align="\w+")?>(?:<code>)?([A-Z]{2,}-\d[\w-]*)(?:<\/code>)?<\/td>/g, (_, al: string | undefined, id: string) => `<td${al || ''} class="nw">${ruleCodeHtml(id)}</td>`);
const LANG: Record<string, string> = { tsx: 'TSX', ts: 'TypeScript', css: 'CSS', json: 'JSON', js: 'JavaScript', html: 'HTML', sh: '명령' };
/** 마크다운 본문: 글은 HTML로, ``` 코드 블록은 포털 코드 블록(CodeBlock: 머리 줄 + [복사] + 고정폭 상자)으로 그린다 */
function MdDoc({ text }: { text: string }) {
  const tokens = md.lexer(text);
  const parts: (Token[] | Token)[] = [];
  for (const t of tokens) {
    if (t.type === 'code') parts.push(t);
    else if (Array.isArray(parts[parts.length - 1])) (parts[parts.length - 1] as Token[]).push(t);
    else parts.push([t]);
  }
  return (
    <div className="ux-doc">
      {parts.map((p, i) => {
        if (!Array.isArray(p)) {
          const c = p as Token & { lang?: string; text: string };
          return <CodeBlock key={i} label={`코드 · ${LANG[c.lang || ''] || c.lang || '글'}`} text={c.text} />;
        }
        const list = Object.assign([...p], { links: tokens.links }) as TokensList;
        // 감싸는 칸은 자리를 차지하지 않는다(display: contents) — 제목 · 문단 간격 규칙이 원래대로 걸리게
        return <div key={i} className="md-part" dangerouslySetInnerHTML={{ __html: tidy(md.parser(list)) }} />;
      })}
    </div>
  );
}
const V = variables as { source: { name: string; version?: string } };

export function TokenDoc(_: { which: 'guide' }) {
  const text = guide;
  // 첫 # 제목은 페이지 제목으로 쓰고 본문에서 뺀다
  const body = unnum(text.replace(/^#\s+.*\n/, ''));
  return (
    <>
      <Head
        eyebrow="Foundations · 디자인 토큰"
        title="토큰 개발 가이드"
        lead="토큰 파일을 받는 개발자를 위한 안내입니다. 받는 파일 · 이름 규칙 · 적용 방법을 정리했습니다."
        extra={<p className="gd-source">출처 {V.source.name} 전달본 · DS가 관리하는 원본에서 생성 (포털에서 고치지 않음) · 마지막 두 장(인터랙션 토큰 · 토큰이 쓰이는 곳 찾기)은 포털이 관리</p>}
      />
      <MdDoc text={body} />
      <p className="gd-source td-portal">여기부터는 DS 전달본이 아니라 포털이 관리하는 안내입니다 (v2/guides/interaction-token-guide.md)</p>
      <MdDoc text={portalGuide} />
    </>
  );
}

/** 거버넌스 › UI 가이드라인 › Figma 작성 기준 (v2/guides/figma-guide.md). 규칙 코드(FIG-xx)는 표에 그대로 보인다 */
export function FigmaGuidePage() {
  const [, title, rest] = figmaGuide.match(/^#\s+(.*)\n+([\s\S]*)$/) || ['', 'Figma 작성 기준', figmaGuide];
  const [lead, ...body] = rest.split(/\n\n/);
  return (
    <>
      <Head eyebrow="거버넌스 · UI 가이드라인" title={title} lead={lead.replace(/`/g, '')} />
      <MdDoc text={unnum(body.join('\n\n'))} />
    </>
  );
}
