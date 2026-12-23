// 컴포넌트 코드 AI 채팅: DS 담당자이 말로 요청하면 Claude가 컴포넌트 TSX를 고쳐 돌려준다.
// 정적 사이트(GitHub Pages)라 서버가 없으므로, 담당이 이 브라우저에 넣은 자기 Anthropic API 키로 브라우저에서 바로 부른다.
// 키가 없으면 흉내 모드: "A를 B로 바꿔 줘"처럼 글자 바꾸기만 한다.

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

const KEY = 'bss-portal.anthropic-key';
export const getApiKey = () => {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
};
export const setApiKey = (k: string) => {
  try {
    if (k) localStorage.setItem(KEY, k);
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장 못 하면 이번 화면에서만 */
  }
};

const SYSTEM = `당신은 BSS 디자인 시스템의 React 컴포넌트 파일 하나를 고치는 프런트엔드 엔지니어입니다.
사용자는 DS 담당자이며, 한국어로 고칠 점을 말합니다.

파일 규칙 (어기면 포털 미리보기에서 돌지 않습니다):
- 컴포넌트 이름과 export(export const <이름> = ds<요소, <이름>Props>(function <이름>({…}: <이름>Props, ref) {…}))는 그대로 둡니다. ref는 rest를 받는 요소에 그대로 붙입니다. <이름>.meta 줄도 그대로 둡니다.
- import는 'react', '../shared', '../field', './다른컴포넌트'만 씁니다. 새 패키지를 가져오지 않습니다.
- 스타일은 CSS 파일 없이 style 객체로 씁니다. 색 · 치수 · 글자는 tok('토큰-이름')으로 DS 디자인 토큰 이름만 씁니다. 헥스 색 · px 값을 코드에 적지 않습니다 (토큰 값은 tokens.css가 정합니다).
- 상태가 바뀔 때의 움직임은 '../shared'의 motion('state', 'background-color', …)으로만 transition에 넣습니다. ms · ease · cubic-bezier를 직접 적지 않고, 포커스 링과 오류 테두리에는 움직임을 넣지 않습니다.
- 실제 입력 요소(<input> · <button> · <textarea>)와 접근성 속성은 유지합니다.
- 요청과 관계없는 부분은 바꾸지 않습니다.

답 형식:
1. 무엇을 어떻게 바꿨는지 한국어로 1~3문장.
2. 바꾼 파일 전체를 \`\`\`tsx 코드 블록 하나로. 잘라 내거나 "생략" 표시를 넣지 않습니다.
코드를 바꿀 필요가 없는 질문이면 코드 블록 없이 답만 합니다.`;

/** 답에서 ```tsx 블록과 그 앞의 설명을 나눈다 */
function split(text: string): { reply: string; source?: string } {
  const m = text.match(/```(?:tsx|typescript|ts|jsx)?\n([\s\S]*?)```/);
  if (!m) return { reply: text.trim() };
  return { reply: text.replace(m[0], '').trim() || '코드를 고쳤습니다.', source: m[1].trimEnd() + '\n' };
}

/** Claude에게 요청 (브라우저에서 바로, 사용자의 API 키) */
async function askClaude(apiKey: string, name: string, source: string, instruction: string, history: ChatTurn[]) {
  return ask(apiKey, SYSTEM, [
    // 앞선 대화는 요청과 답의 설명만 (코드는 지금 파일 하나만 보낸다)
    ...history.map((t) => ({ role: t.role, content: t.text })),
    { role: 'user' as const, content: `지금 파일: src/ds/components/${name}.tsx\n\`\`\`tsx\n${source}\`\`\`\n\n요청: ${instruction}` },
  ]);
}

async function ask(apiKey: string, system: string, messages: { role: 'user' | 'assistant'; content: string }[]) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
  try {
    const stream = client.beta.messages.stream({
      model: 'claude-opus-5-5',
      max_tokens: 64000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'medium' },
      system,
      messages,
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') return { reply: '이 요청은 처리할 수 없다는 답이 왔습니다. 요청을 바꿔 다시 시도해 주세요.' };
    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('');
    if (msg.stop_reason === 'max_tokens') return { reply: '답이 너무 길어 끝까지 받지 못했습니다. 요청을 나눠 주세요.' };
    return split(text);
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error('API 키가 맞지 않습니다. 키를 다시 넣어 주세요.');
    if (e instanceof Anthropic.APIConnectionError) throw new Error('Anthropic API에 연결하지 못했습니다. 인터넷 연결이나 회사 방화벽(api.anthropic.com)을 확인해 주세요.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('요청이 많아 잠시 막혔습니다. 조금 뒤에 다시 보내 주세요.');
    if (e instanceof Anthropic.APIError) throw new Error(`API 오류 ${e.status ?? ''}: ${e.message}`);
    throw e;
  }
}

/** 흉내 모드: "A를 B로 바꿔 줘" · "A → B" 글자 바꾸기 */
function mock(source: string, instruction: string) {
  const unq = (x: string) => x.trim().replace(/^['"“‘]|['"”’]$/g, '').trim();
  const m = instruction.match(/^(.+?)(?:을|를)\s*(.+?)(?:으로|로)\s*(?:바꿔|변경|수정|고쳐)/) || instruction.match(/^(.+?)\s*(?:→|->)\s*(.+)$/);
  if (!m) return { reply: '흉내 모드에서는 글자 바꾸기만 할 수 있습니다. 예: "#3617CE를 #E5007E로 바꿔 줘", "Label → 이름". AI로 고치려면 위에서 Anthropic API 키를 넣어 주세요.' };
  const from = unq(m[1]);
  const to = unq(m[2]);
  const n = from ? source.split(from).length - 1 : 0;
  if (!n) return { reply: `코드에서 "${from}"을(를) 찾지 못했습니다.` };
  return { reply: `"${from}" ${n}곳을 "${to}"(으)로 바꿨습니다.`, source: source.split(from).join(to) };
}

export async function editWithChat(name: string, source: string, instruction: string, history: ChatTurn[]): Promise<{ reply: string; source?: string; mode: 'ai' | 'mock' }> {
  const key = getApiKey();
  if (!key) return { ...mock(source, instruction), mode: 'mock' };
  return { ...(await askClaude(key, name, source, instruction, history)), mode: 'ai' };
}

const GEN = SYSTEM.replace('React 컴포넌트 파일 하나를 고치는', 'React 컴포넌트 파일 하나를 Figma 디자인을 보고 새로 만드는') + `

새로 만들 때:
- export interface <이름>Props와 export const <이름> = ds<요소, <이름>Props>(function <이름>({…}: <이름>Props, ref) {…})를 만들고(ds는 '../shared'에서 가져옴, ref는 rest를 받는 요소에 붙임), 파일 끝에 <이름>.meta = { texts: { 글속성: '기본 글' } }를 둡니다.
- Figma 변형 속성(variant)은 같은 이름의 문자열 유니언 속성으로, 불리언 · 글 속성도 같은 이름으로 받습니다. state 변형은 hover · pressed처럼 실제 상호작용으로 생기는 값이면 useInteraction으로 그립니다.
- 크기 · 여백 · 색 · 모서리는 Figma 레이어에 연결된 변수에 맞는 토큰 이름을 tok('토큰-이름')으로 씁니다(값을 적지 않음). 글꼴은 font(종류, 크기, 굵기)를 씁니다.
- 아래 예시 컴포넌트와 같은 방식(파일 머리 주석 · 속성 주석 · style 객체)으로 씁니다.`;

/** Figma 속성(과 레이어)으로 새 컴포넌트 코드를 처음부터 만든다. 키가 없으면 null */
export async function generateComponent(name: string, comp: { name: string; description: string; props: unknown; variants: unknown[]; figma?: { url?: string } }, layers: unknown, example: { name: string; source: string }, ask2?: string, base?: string): Promise<{ reply: string; source?: string } | null> {
  const key = getApiKey();
  if (!key) return null;
  const figma = { name: comp.name, description: comp.description, url: comp.figma?.url, props: comp.props, variants: comp.variants.length, layers: base ? '(아래 "레이어로 만든 첫 코드"에 레이어 · 토큰이 모두 반영돼 있습니다)' : layers ?? '(레이어 없음: Figma 토큰이 없어 속성만 읽었습니다. 모양은 이름과 설명으로 짐작합니다)' };
  const first = base ? `레이어로 만든 첫 코드 (모양 · 토큰은 Figma와 같습니다. 모양과 토큰은 그대로 두고, 이름이 뜻하는 동작 · 접근성 · 상태 처리를 더해 다듬어 주세요):\n\`\`\`tsx\n${base}\`\`\`\n\n` : '';
  return ask(key, GEN, [
    {
      role: 'user',
      content: `만들 파일: src/ds/components/${name}.tsx (컴포넌트 이름 ${name})\n\nFigma 노드:\n\`\`\`json\n${JSON.stringify(figma, null, 1).slice(0, 60000)}\n\`\`\`\n\n예시 (이 저장소의 ${example.name}.tsx):\n\`\`\`tsx\n${example.source}\`\`\`\n\n${first}${ask2 ? `덧붙임: ${ask2}\n\n` : ''}Figma 노드대로 ${name} 컴포넌트를 만들어 주세요.`,
    },
  ]);
}
