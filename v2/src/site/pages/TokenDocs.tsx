// Foundations › 디자인 토큰: DS 토큰 전달본에 함께 온 개발 가이드를 그대로 보여 주고, 그 아래에 포털이 관리하는 안내(인터랙션 토큰 · 쓰는 곳 찾기)를 출처를 나눠 붙인다. 전달본은 직접 고치지 않는다. (변경 이력 문서는 지금 화면에 두지 않는다)
import { Marked } from 'marked';
import { Head } from '../ui';
import guide from '../../../tokens/ds/00_개발-가이드.md?raw';
import portalGuide from '../../../guides/interaction-token-guide.md?raw';
import figmaGuide from '../../../guides/figma-guide.md?raw';
import variables from '../../../tokens/variables.json';

const md = new Marked({ gfm: true });
/** 큰 제목의 '1. ' 같은 번호는 뗀다: 섹션 번호는 페이지 틀(기준 문서)이 붙인다 — v2/PAGE_RULES.md §3-C */
const unnum = (t: string) => t.replace(/^(##\s+)\d+\.\s+/gm, '$1');
/** 표는 본문 폭을 다 쓰고, 넓은 표만 가로로 넘긴다 (표를 감싸는 칸이 가로 스크롤을 맡음).
 *  판정 코드 모양만 든 칸(예 FIG-01)은 한 줄로 둔다(.nw): 화면에 보이는 코드가 'FIG-' / '01'로 꺾이지 않게 (규칙서 Y-376) */
const html = (t: string) =>
  (md.parse(t) as string)
    .replace(/<table>/g, '<div class="ux-tbl"><table>')
    .replace(/<\/table>/g, '</table></div>')
    .replace(/<td( align="\w+")?>((?:<code>)?[A-Z]{2,}-\d[\w-]*(?:<\/code>)?)<\/td>/g, '<td$1 class="nw">$2</td>');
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
      <div className="ux-doc" dangerouslySetInnerHTML={{ __html: html(body) }} />
      <p className="gd-source td-portal">여기부터는 DS 전달본이 아니라 포털이 관리하는 안내입니다 (v2/guides/interaction-token-guide.md)</p>
      <div className="ux-doc" dangerouslySetInnerHTML={{ __html: html(portalGuide) }} />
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
      <div className="ux-doc" dangerouslySetInnerHTML={{ __html: html(unnum(body.join('\n\n'))) }} />
    </>
  );
}
