// 브라우저에서 Figma를 읽는다: 담당이 이 브라우저에 넣은 개인 Figma 토큰(figd_…)으로 api.figma.com을 바로 부른다.
// 토큰이 없으면 포털 코어가 흉내 모드(운영 기준 · 예시 노드)로 읽는다. 토큰은 이 브라우저에만 저장하고 다른 곳으로 보내지 않는다.
import { parseFigmaUrl, setFigmaToken } from './portal/portal-core.js';
import { hexColor, restToComponent } from './figma-extract.js';
import type { VarInfo } from './figma-extract.js';

const KEY = 'bss-portal.figma-token';
export const getFigmaToken = () => {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
};
export const saveFigmaToken = (t: string) => {
  try {
    if (t) localStorage.setItem(KEY, t);
    else localStorage.removeItem(KEY);
  } catch {
    /* 저장 못 하면 이번 화면에서만 */
  }
  setFigmaToken(t);
};
setFigmaToken(getFigmaToken());

type Node = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const hex = (c?: { r: number; g: number; b: number; a?: number }) => {
  if (!c) return undefined;
  const h = (x: number) => Math.round(x * 255).toString(16).padStart(2, '0');
  return `#${h(c.r)}${h(c.g)}${h(c.b)}${c.a !== undefined && c.a < 1 ? h(c.a) : ''}`.toUpperCase();
};
const paints = (L?: Node[]) => (L || []).filter((p) => p.visible !== false && p.type === 'SOLID').map((p) => hex({ ...p.color, a: (p.opacity ?? 1) * (p.color?.a ?? 1) }));

/** 코드를 만들 때 AI에게 보여 줄 만큼만 (이름 · 크기 · 자동 레이아웃 · 색 · 글자) */
export function trimNode(n: Node, depth = 0): Node {
  const b = n.absoluteBoundingBox;
  const out: Node = { name: n.name, type: n.type };
  if (b) out.size = [Math.round(b.width), Math.round(b.height)];
  if (n.layoutMode && n.layoutMode !== 'NONE') {
    out.layout = { dir: n.layoutMode, gap: n.itemSpacing, pad: [n.paddingTop, n.paddingRight, n.paddingBottom, n.paddingLeft], align: [n.primaryAxisAlignItems, n.counterAxisAlignItems] };
  }
  const fill = paints(n.fills);
  if (fill.length && n.type !== 'TEXT') out.fill = fill;
  const stroke = paints(n.strokes);
  if (stroke.length) out.stroke = { color: stroke, weight: n.strokeWeight };
  if (n.cornerRadius) out.radius = n.cornerRadius;
  if (n.type === 'TEXT') {
    out.text = n.characters;
    out.font = { size: n.style?.fontSize, weight: n.style?.fontWeight, lineHeight: n.style?.lineHeightPx, color: fill[0] };
  }
  if (n.boundVariables && Object.keys(n.boundVariables).length) out.vars = Object.keys(n.boundVariables);
  if (n.componentProperties) out.props = Object.fromEntries(Object.entries(n.componentProperties).map(([k, v]) => [k.replace(/#[\d:]+$/, ''), (v as Node).value]));
  if (n.visible === false) out.hidden = true;
  if (n.children && depth < 8) out.children = n.children.map((c: Node) => trimNode(c, depth + 1));
  return out;
}

/** Figma 노드의 레이어 구조 (토큰이 있을 때만). 변형이 많으면 앞쪽 몇 개만 */
export async function fetchFigmaLayers(url: string, maxVariants = 6): Promise<Node | null> {
  const token = getFigmaToken();
  if (!token) return null;
  const at = parseFigmaUrl(url);
  if (!at) throw new Error("Figma 노드 주소가 아닙니다");
  const { fileKey, nodeId } = at;
  const r = await fetch(`https://api.figma.com/v1/files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}`, { headers: { 'X-Figma-Token': token } });
  if (r.status === 403) throw new Error('Figma 토큰이 맞지 않거나 이 파일을 볼 권한이 없습니다');
  if (!r.ok) throw new Error(`Figma API ${r.status}`);
  const doc = (await r.json()).nodes?.[nodeId]?.document;
  if (!doc) throw new Error(`노드 ${nodeId}를 찾지 못했습니다`);
  const t = trimNode(doc);
  if (t.children && t.children.length > maxVariants) {
    t.note = `변형 ${t.children.length}개 중 앞 ${maxVariants}개만 보냄`;
    t.children = t.children.slice(0, maxVariants);
  }
  return t;
}

// ---------- 소스 변환: Figma 주소 → component.json 전체 (레이어 · 토큰 · 글자 스타일) ----------
// 규칙은 figma-extract.js 하나. 변수 이름은 Figma 변수 API(GET /v1/files/:key/variables/local, Enterprise 플랜 ·
// 토큰에 file_variables:read 권한)로 받는다. 노드 응답에는 변수 ID만 오기 때문이다.

type Rgba = { r: number; g: number; b: number; a?: number };
interface FigmaVariable { id: string; name: string; key: string; variableCollectionId: string; resolvedType: string; valuesByMode: Record<string, unknown> }
const varCache = new Map<string, { variables: Record<string, FigmaVariable>; collections: Record<string, { name: string; defaultModeId: string }> }>();

async function figmaGet(path: string, token: string) {
  let r: Response;
  try {
    r = await fetch(`https://api.figma.com/v1/${path}`, { headers: { 'X-Figma-Token': token } });
  } catch {
    throw new Error('Figma에 연결하지 못했습니다. 인터넷 연결이나 회사 방화벽(api.figma.com)을 확인해 주세요');
  }
  if (r.status === 429) throw new Error('Figma 요청이 많아 잠시 막혔습니다. 조금 뒤에 다시 읽어 주세요');
  return r;
}

/** 이 파일의 변수 표 (한 번 읽으면 이 화면에서는 다시 읽지 않는다) */
async function fileVariables(fileKey: string, token: string) {
  const hit = varCache.get(fileKey);
  if (hit) return hit;
  const r = await figmaGet(`files/${fileKey}/variables/local`, token);
  if (r.status === 403) throw new Error('Figma 변수를 읽을 권한이 없습니다. Figma 개인 토큰을 만들 때 "File content"와 "Variables" 읽기 권한(file_variables:read)을 켜 주세요 (Enterprise 플랜 조직 멤버만 가능)');
  if (!r.ok) throw new Error(`Figma 변수 API ${r.status}`);
  const meta = (await r.json()).meta || {};
  const out = { variables: meta.variables || {}, collections: meta.variableCollections || {} };
  varCache.set(fileKey, out);
  return out;
}

/** Figma 주소의 컴포넌트(세트)를 component.json 전체로. 토큰이 없으면 null (흉내 모드) */
export async function extractFromUrl(url: string, prev?: { page?: { nodeId: string; name: string } | null }) {
  const token = getFigmaToken();
  if (!token) return null;
  const at = parseFigmaUrl(url);
  if (!at) throw new Error('Figma 노드 주소가 아닙니다 (figma.com/design/<파일>?node-id=<노드>)');
  const { fileKey, nodeId } = at;
  const [nr, vars] = await Promise.all([figmaGet(`files/${fileKey}/nodes?ids=${encodeURIComponent(nodeId)}`, token), fileVariables(fileKey, token)]);
  if (nr.status === 403) throw new Error('Figma 토큰이 맞지 않거나, 이 토큰의 계정이 이 파일을 볼 권한이 없습니다');
  if (nr.status === 404) throw new Error(`Figma 파일 ${fileKey}을 찾지 못했습니다`);
  if (!nr.ok) throw new Error(`Figma API ${nr.status}`);
  const entry = (await nr.json()).nodes?.[nodeId];
  if (!entry?.document) throw new Error(`파일 ${fileKey}에 노드 ${nodeId}가 없습니다`);
  const { variables, collections } = vars;
  // 별칭을 끝까지 따라가 실제 값을 얻는다 (색은 #RRGGBB(AA), 숫자는 소수 둘째 자리)
  const resolve = (v: FigmaVariable): unknown => {
    let cur: FigmaVariable | undefined = v;
    for (let i = 0; cur && i < 20; i++) {
      const col = collections[cur.variableCollectionId];
      const val: unknown = cur.valuesByMode[col?.defaultModeId] ?? Object.values(cur.valuesByMode)[0];
      if (val && typeof val === 'object' && (val as { type?: string }).type === 'VARIABLE_ALIAS') {
        cur = variables[(val as { id: string }).id];
        continue;
      }
      if (val && typeof val === 'object' && 'r' in (val as object)) return hexColor(val as Rgba, (val as Rgba).a);
      return typeof val === 'number' ? Math.round(val * 100) / 100 : val;
    }
    return null;
  };
  const varInfo = (id: string): VarInfo | null => {
    const v = variables[id];
    if (!v) return null;
    const col = collections[v.variableCollectionId];
    const raw = v.valuesByMode[col?.defaultModeId];
    const alias = raw && typeof raw === 'object' && (raw as { type?: string }).type === 'VARIABLE_ALIAS' ? variables[(raw as { id: string }).id]?.name : undefined;
    return { name: v.name, collection: col?.name, type: v.resolvedType, value: resolve(v), alias, key: v.key };
  };
  // 노드 응답에는 페이지가 없어 다시 읽을 때는 예전 페이지 정보를 둔다
  return restToComponent(entry, { fileKey, nodeId, page: prev?.page ?? null, varInfo });
}
