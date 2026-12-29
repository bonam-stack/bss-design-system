// 코드 · 복사 표시 점검 (규칙서 v2/PAGE_RULES.md §8): 포털 화면 코드(v2/src/site)는 종류마다 ui.tsx의 공용 컴포넌트 하나만 쓴다.
//   판정 코드 → RuleCode · 복사 값 → CopyBtn · 단추로 복사 → CopyButton · 파일 받기 → SaveButton · 여러 줄 코드 → CodeBlock · 글 속 코드 → class 없는 <code>
// 페이지에서 복사 단추 · 꼬리표 · 코드 상자를 따로 만들거나 클립보드를 직접 부르면 실패한다. 허용 예외는 아래 ALLOW에 이유와 함께 적는다.
import { readFileSync, readdirSync } from 'node:fs';
import { V2, report } from './lib.mjs';

const SITE = V2 + 'src/site/';
const HOME = 'ui.tsx'; // 공용 컴포넌트가 사는 곳 — 여기만 직접 만든다

/** 규칙마다 허용하는 파일 (site 기준 경로) · 이유 */
const ALLOW = {
  clipboard: {
    'sbp/demos/content.tsx': "SB 블록 '값 복사(value_copy)' 기능 자체를 시연하는 직접 해보기 — 블록 동작(DS Toast '복사했습니다.')이라 포털 복사 규칙 밖",
  },
  pre: {
    'pages/ComponentPage.tsx': '코드 편집 칸의 줄 번호(pre.ce-gutter, 편집 역할만) — 보여 주는 코드 블록이 아니라 입력 칸의 일부',
  },
};

const RULES = [
  { id: 'clipboard', re: /navigator\s*(?:\.\s*clipboard|\[\s*['"`]clipboard['"`]\s*\])|execCommand\(\s*['"`]copy['"`]/g, why: '클립보드를 직접 부름 → CopyBtn · CopyButton · CodeBlock (복사는 ui.tsx copy() 하나)' },
  { id: 'import-copy', re: /import\s*\{[^}]*\b(?:copy|download)\b[^}]*\}\s*from\s*['"](?:\.\.?\/)+ui['"]/g, why: 'copy() · download()를 페이지에서 직접 씀 → CopyBtn · CopyButton · SaveButton · CodeBlock' },
  // class 값: "…" · '…' · {…}(템플릿 · 조건식 포함) 안에 이름이 단어로 있으면 (하이픈 이름 ds-copy-hint 같은 것은 아님)
  { id: 'rid', re: /class(?:Name)?=(?:"[^"]*(?<![\w-])rid(?![\w-])[^"]*"|'[^']*(?<![\w-])rid(?![\w-])[^']*'|\{[^}]*(?<![\w-])rid(?![\w-])[^}]*\})/g, why: '판정 코드 꼬리표(rid)를 직접 그림 → <RuleCode id=… /> (HTML 글이면 ruleCodeHtml)' },
  { id: 'copy-class', re: /className=(?:"[^"]*(?<![\w-])(?:copy|sbm-key|code-head|code-box|code-block|code-acts)(?![\w-])[^"]*"|'[^']*(?<![\w-])(?:copy|sbm-key|code-head|code-box|code-block|code-acts)(?![\w-])[^']*'|\{[^}]*(?<![\w-])(?:copy|sbm-key|code-head|code-box|code-block|code-acts)(?![\w-])[^}]*\})/g, why: '복사 값 · 복사 단추 · 코드 블록 모양을 직접 만듦 → CopyBtn · CopyButton · CodeBlock' },
  { id: 'code-class', re: /<code\s+[^>]*className=/g, why: '글 속 코드에 class를 붙여 따로 꾸밈 → class 없는 <code> (판정 코드는 RuleCode, 복사할 값은 CopyBtn, 식별자 글자는 <span className="mono">)' },
  { id: 'pre', re: /<pre[\s>]/g, why: '코드 상자를 직접 그림 → <CodeBlock label=… text=… /> (머리 줄 + [복사] + 고정폭 상자)' },
  { id: 'mono-font', re: /fontFamily\s*:\s*['"`][^'"`]*(?:mono|Courier|Menlo|Consolas)/gi, why: '인라인 스타일로 고정폭 글꼴을 씀 → 코드는 CodeBlock, 나머지 글자는 Pretendard' },
];

function walk(dir, base = '') {
  const out = [];
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    const p = base + f.name;
    if (f.isDirectory()) out.push(...walk(dir + f.name + '/', p + '/'));
    else if (/\.(tsx|ts)$/.test(f.name) && !f.name.endsWith('.d.ts')) out.push(p);
  }
  return out;
}

const lineOf = (src, i) => src.slice(0, i).split('\n').length;
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, (m, a) => a + ' '.repeat(m.length - a.length));

export default function sitecode() {
  const r = report('코드 · 복사 표시 (PAGE_RULES §8)');
  for (const f of walk(SITE)) {
    if (f === HOME) continue;
    const src = strip(readFileSync(SITE + f, 'utf8'));
    for (const rule of RULES) {
      if (ALLOW[rule.id]?.[f]) continue;
      for (const m of src.matchAll(rule.re)) r.fail(`${f}:${lineOf(src, m.index)}: ${rule.why} — ${m[0].slice(0, 60)}`);
    }
  }
  // 허용 예외가 아직 필요한지 (고쳐서 필요 없어진 예외는 지운다)
  for (const [id, files] of Object.entries(ALLOW)) {
    const rule = RULES.find((x) => x.id === id);
    for (const f of Object.keys(files)) {
      let src = '';
      try {
        src = strip(readFileSync(SITE + f, 'utf8'));
      } catch {
        r.fail(`허용 예외 ${id} · ${f}: 파일이 없음 → ALLOW에서 지울 것`);
        continue;
      }
      if (![...src.matchAll(rule.re)].length) r.fail(`허용 예외 ${id} · ${f}: 이제 해당하는 곳이 없음 → ALLOW에서 지울 것`);
    }
  }
  // CSS: 고정폭 글꼴은 --code-font 한 곳에서만 정하고 코드 블록 상자(pre.code-box) · 코드 편집 칸(.ce-gutter · .ce-text)에서만 쓴다.
  //      판정 코드 · 복사 값 · 코드 블록 꼴(.rid · .copy · .code-*)은 portal.css '코드 · 복사' 블록에서만 정한다 — 밖에서는 자리 맞춤(바깥 여백 · 그리드)만
  const FONT = /ui-monospace|SFMono|'SF Mono'|\bMenlo\b|\bConsolas\b|\bmonospace\b|\bCourier\b|Roboto Mono|Fira (?:Code|Mono)|JetBrains Mono|Source Code|D2Coding/g;
  const OWN = /\.(?:rid|copy|code-box|code-head|code-block|code-acts)(?![\w-])/;
  const LAYOUT = /^(?:margin(?:-[a-z]+)?|display|grid(?:-[a-z]+)*|column-gap|row-gap|gap|align-items|align-self|justify-self|place-self|order)$/;
  for (const css of ['site.css', 'portal.css', 'dark.css']) {
    const raw = readFileSync(SITE + 'styles/' + css, 'utf8');
    const zoneAt = css === 'portal.css' ? raw.indexOf('/* ---------- 코드 · 복사 (') : -1;
    const zoneEnd = zoneAt < 0 ? -1 : (() => { const n = raw.indexOf('/* ----------', zoneAt + 10); return n < 0 ? raw.length : n; })();
    const src = raw.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    const seen = new Set();
    for (const m of src.matchAll(FONT)) {
      const n = lineOf(src, m.index);
      const line = src.split('\n')[n - 1];
      if (seen.has(n) || /^\s*--code-font\s*:/.test(line)) continue;
      seen.add(n);
      r.fail(`styles/${css}:${n}: 고정폭 글꼴 이름을 직접 적음 → var(--code-font)(코드 상자) 또는 Pretendard(나머지)`);
    }
    for (const m of src.matchAll(/\.(?:sbm-key|kv-chip|pd-code|sbp-prop|rule-id)\b/g)) r.fail(`styles/${css}:${lineOf(src, m.index)}: 따로 만든 코드 · 복사 꼴 ${m[0]} → 공용 컴포넌트(§8)`);
    for (const m of src.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const sel = m[1].trim(), body = m[2], at = m.index + m[1].length - m[1].trimStart().length, n = lineOf(src, at);
      if (/var\(\s*--code-font\s*\)/.test(body) && !/code-box|\.ce-gutter|\.ce-text/.test(sel)) r.fail(`styles/${css}:${n}: 고정폭 글꼴(--code-font)을 코드 상자 · 편집 칸 밖에 씀 — ${sel.slice(0, 60)}`);
      if (!OWN.test(sel) || (at >= zoneAt && at < zoneEnd)) continue;
      const props = [...body.matchAll(/(?:^|;)\s*([a-z-]+)\s*:/g)].map((x) => x[1]);
      const bad = props.filter((x) => !LAYOUT.test(x));
      if (bad.length) r.fail(`styles/${css}:${n}: 코드 · 복사 꼴(${sel.match(OWN)[0]})을 '코드 · 복사' 블록 밖에서 꾸밈(${bad.join(' · ')}) → portal.css '코드 · 복사' 블록에서만 (밖에서는 자리 맞춤만)`);
    }
  }
  return r.done();
}
