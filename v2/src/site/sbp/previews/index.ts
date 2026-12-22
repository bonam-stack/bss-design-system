// 등록 UI 패턴 미리보기 모음: 패턴 id → 미리보기 (DS 컴포넌트로 다시 그린 것)
import type { FC } from 'react';
import { area } from './area';
import { search } from './search';
import { table } from './table';
import { overlay } from './overlay';
import { shell } from './shell';
import { node } from './node';
import { popup } from './popup';
import { content } from './content';

export const PREVIEWS: Record<string, FC> = { ...area, ...search, ...table, ...overlay, ...shell, ...node, ...popup, ...content };
