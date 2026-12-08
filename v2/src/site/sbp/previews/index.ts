// 등록 UI 패턴 미리보기 모음: 패턴 id → 미리보기 (DS 컴포넌트로 다시 그린 것) · 베리언트(케이스)
import type { FC } from 'react';
import type { VarDefs } from '../vars';
import { area, areaVars } from './area';
import { search, searchVars } from './search';
import { table, tableVars } from './table';
import { overlay, overlayVars } from './overlay';

export const PREVIEWS: Record<string, FC> = { ...area, ...search, ...table, ...overlay };
export const VARS: VarDefs = { ...areaVars, ...searchVars, ...tableVars, ...overlayVars };
