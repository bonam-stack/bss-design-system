// 등록 UI 패턴 동작 예시(직접 해보기) 모음: 패턴 id → 예시. 없는 패턴은 상태 그림만 보인다
import type { FC } from 'react';
import { area } from './area';
import { overlay } from './overlay';
import { search } from './search';
import { statusbar } from './statusbar';
import { table } from './table';
import { shell } from './shell';
import { node } from './node';
import { popup } from './popup';
import { content } from './content';
import { layer } from './layer';
import { contextbar } from './contextbar';
import { action } from './action';
import { vertical } from './vertical';
import { sidepanel } from './sidepanel';

export const DEMOS: Record<string, FC> = { ...area, ...overlay, ...search, ...table, ...statusbar, ...shell, ...node, ...popup, ...content, ...layer, ...contextbar, ...action, ...vertical, ...sidepanel };
