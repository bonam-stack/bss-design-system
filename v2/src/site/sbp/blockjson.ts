// SB 블록 정의: Figma 컴포넌트 키 · 인터랙션 정책 · 필수값 설정 (+ 레이어 ID)
// - 인터랙션 · 필수값: SB 디스크립션(catalog/sb-descriptions, 기획자 원문)의 <인터랙션> (조건) · (이벤트) · (액션) · (대상/값) 묶음과
//   '필수'가 든 줄을 그대로 읽어 표로 나눈다. 글을 고치거나 새로 짓지 않는다.
// - 컴포넌트 키: catalog/sb-keys.json (scripts/build_sb_keys.mjs가 DS component.json의 Figma 키와 맞춰 만든 파일)
// 화면: 02 Properties › 인터랙션 정책 · 필수값 설정, 04 개발 정보 › DS라이브러리 연결(컴포넌트 키) · block.json 받기
import type { SbDescRow } from './data';
import { mastersOf, masterSource } from './master';

export interface SbInteraction {
  /** 디스크립션 번호 · 대상 (예: 1-2 · [송신] (Button)) */
  num: string;
  target: string;
  when: string;
  event: string;
  action: string;
  value: string;
  /** (TBD) · (예외: …) · (사유: …) 같은 덧붙임 */
  notes: string[];
}

export type SbRequiredKind = '필수' | '선택' | '조건부' | '제출 · 검증' | '확정 필요' | '규칙';
export interface SbRequired {
  num: string;
  target: string;
  kind: SbRequiredKind;
  text: string;
}

export interface SbKeyVariant {
  spec: string;
  props: Record<string, string>;
  key: string | null;
  nodeId?: string;
  miss?: string[];
}
export interface SbKeyComp {
  name: string;
  ds: string | null;
  title?: string;
  componentKey: string | null;
  nodeId?: string;
  /** 나온 원문: spec 스펙 '사용되는 UI Component' · block 블록 목록 components · master Figma 마스터 uses */
  from?: ('spec' | 'block' | 'master')[];
  variants?: SbKeyVariant[];
}
export interface SbKeys {
  fileKey: string;
  blocks: Record<string, SbKeyComp[]>;
}

let keys: Promise<SbKeys> | null = null;
/** 컴포넌트 키 (필요할 때만 불러옴) */
export const loadKeys = () => (keys ??= import('../../../catalog/sb-keys.json').then((m) => m.default as unknown as SbKeys));

const LABEL: Record<string, keyof Pick<SbInteraction, 'when' | 'event' | 'action' | 'value'>> = { 조건: 'when', 이벤트: 'event', 액션: 'action', '대상/값': 'value' };

/** 디스크립션 → 인터랙션 정책 (빈 줄로 나뉜 (조건) · (이벤트) · (액션) · (대상/값) 묶음 하나가 한 줄) */
export function interactionsOf(rows: SbDescRow[]): SbInteraction[] {
  const out: SbInteraction[] = [];
  for (const r of rows) {
    let tag = '';
    let cur: SbInteraction | null = null;
    const flush = () => {
      if (cur && (cur.event || cur.action)) out.push(cur);
      else if (cur?.notes.length && out.length && out[out.length - 1].num === r.num) out[out.length - 1].notes.push(...cur.notes);
      cur = null;
    };
    for (const line of r.body.split('\n')) {
      const t = line.match(/^<([^>]+)>\s*$/);
      if (t) {
        flush();
        tag = t[1];
        continue;
      }
      if (tag !== '인터랙션') continue;
      if (!line.trim()) {
        flush();
        continue;
      }
      cur ??= { num: r.num, target: r.title, when: '', event: '', action: '', value: '', notes: [] };
      const m = line.match(/^\s*-\s*\(([^)]+)\)\s*:?\s*(.*)$/);
      const f = m && LABEL[m[1].trim()];
      if (f && m) cur[f] = m[2].trim();
      else cur.notes.push(line.replace(/^\s*-\s*/, '').trim());
    }
    flush();
  }
  return out;
}

/** '필수'가 든 줄의 구분 (글자 그대로 보고 나눔).
 *  '필수 조건으로 표시하지 않는다'처럼 필수를 부정하는 줄은 선택, '… 화면 → 적용하지 않는다'처럼 블록을 쓸지 정하는 줄은 규칙 (12-23 바로잡음) */
export function kindOf(s: string): SbRequiredKind {
  if (/\(TBD\)|확정 필요/.test(s)) return '확정 필요';
  if (/선택 항목|아니므로|필수 표시를 노출하지 않|필수 배지를 노출하지 않|필수가 아닌|필수 조건으로 표시하지 않|필수로 표시하지 않/.test(s)) return '선택';
  if (/→\s*적용(하지 않|한다)/.test(s)) return '규칙';
  if (/조건부/.test(s)) return '조건부';
  if (/비활성|활성|미입력|미충족|검사|오류|빈 값|비어/.test(s)) return '제출 · 검증';
  if (/필수 (항목|그룹|편집 셀|상태|조건|표시|점|배지|값|입력)/.test(s)) return '필수';
  return '규칙';
}

/** 디스크립션 → 필수값 설정 ('필수'가 든 <상태/조건> · <적용 범위> 줄. 인터랙션 묶음 안의 조건은 인터랙션 정책에 있음) */
export function requiredOf(rows: SbDescRow[]): SbRequired[] {
  const out: SbRequired[] = [];
  for (const r of rows) {
    let tag = '';
    for (const line of r.body.split('\n')) {
      const t = line.match(/^<([^>]+)>\s*$/);
      if (t) {
        tag = t[1];
        continue;
      }
      if (tag === '인터랙션' || !line.includes('필수')) continue;
      const text = line.replace(/^\s*-\s*/, '').trim();
      if (text) out.push({ num: r.num, target: r.title, kind: kindOf(text), text });
    }
  }
  return out;
}

/** 내려받기용 block.json (블록 하나: 레이어 ID · Figma 마스터 · 컴포넌트 키 · 인터랙션 정책 · 필수값 설정) */
export function blockJson(id: string, rows: SbDescRow[], k: SbKeys) {
  const ms = mastersOf(id);
  return {
    schemaVersion: 1,
    id,
    layerId: [...new Set(ms.flatMap((m) => (m.layer ? [m.layer] : [])))],
    figma: { fileKey: masterSource.fileKey, masters: ms.map((m) => ({ name: m.id, layerId: m.layer || null, nodeId: m.node || null })) },
    components: { fileKey: k.fileKey, list: k.blocks[id] || [] },
    interactions: interactionsOf(rows),
    required: requiredOf(rows),
    source: { description: 'SB 디스크립션 원문(catalog/sb-descriptions)을 나눈 것', keys: 'DS component.json Figma 키(catalog/sb-keys.json)' },
  };
}
