// SB 블록 베리언트(케이스): 블록마다 고를 수 있는 상태 · 옵션. 디스크립션의 조건을 바탕으로 정한 것(스펙에 베리언트 정의가 없어 AI 판단).
// 미리보기는 useVars()로 지금 고른 값을 읽는다. 첫 번째 선택지가 기본값이다.
import { createContext, useContext } from 'react';

export interface VarDef {
  name: string;
  options: string[];
}
export type VarDefs = Record<string, VarDef[]>;
export type VarValues = Record<string, string>;

export const VarCtx = createContext<VarValues>({});

/** 지금 고른 값: v('상태') === '오류' 처럼 쓴다. 고르지 않았으면 빈 글자 */
export function useVars() {
  const vals = useContext(VarCtx);
  return (name: string) => vals[name] ?? '';
}

export const defaultsOf = (defs: VarDef[] = []): VarValues => Object.fromEntries(defs.map((d) => [d.name, d.options[0]]));
