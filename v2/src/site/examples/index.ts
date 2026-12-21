// UX 패턴 가이드 「실제 예시」 화면 모음: '문서 id#원본 절 앵커' → 예시 화면.
// 가이드 문서의 source 블록(원본 가이드로 가는 링크) 자리에 이 화면을 먼저 그리고, 링크는 그 아래에 남긴다. 없는 절은 링크만.
// 시범(2026-12-21): resp-dialog · grid-select · std-target-customer. 나머지 절은 원본 목업을 보고 차례로 늘린다.
import type { FC } from 'react';
import { RespDialogExample } from './respDialog';
import { GridSelectExample } from './gridSelect';
import { StdTargetCustomerExample } from './stdTargetCustomer';

export const EXAMPLES: Partial<Record<string, FC>> = {
  'resp-dialog#실제-예시': RespDialogExample,
  'grid-select#실제-예시': GridSelectExample,
  'std-target-customer#example': StdTargetCustomerExample,
};
