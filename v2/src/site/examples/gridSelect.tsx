// 멀티선택형 목록 · 실제 예시: 여러 행을 체크박스로 고르면 왼쪽 선택 처리 액션이 켜지고, 오른쪽 CTA 캡슐(선택 합계 + 선택 이동)이 실시간으로 집계된다.
import { useState } from 'react';
import { Button, TextField, tok } from '../../ds';
import { textStyle } from '../../ds/shared';
import { ExBar, ExEmpty, ExFrame, ExTable, ExTitle, useToast, won } from './frame';
import type { ExCell } from './frame';

const ROWS: [string, string, string, ExCell, string, number][] = [
  ['CODE-0001', '데이터 무제한', '홍길동', ['판매중', 'success'], '2026.10.27', 70000],
  ['CODE-0002', '로밍 베이직', '김철수', ['판매중', 'success'], '2026.10.26', 107000],
  ['CODE-0003', '갤럭시 다이렉트', '이영희', ['중지', 'warning'], '2026.10.25', 24000],
  ['CODE-0004', 'LTE 세이브', '박민수', ['판매중', 'success'], '2026.10.24', 61000],
  ['CODE-0005', '통화 100분', '최지우', ['검토', 'neutral'], '2026.10.23', 98000],
  ['CODE-0006', '시니어 케어', '정다은', ['판매중', 'success'], '2026.10.22', 135000],
  ['CODE-0007', '5G 라이트', '한수진', ['중지', 'warning'], '2026.10.21', 52000],
  ['CODE-0008', '부가서비스 A', '오세훈', ['판매중', 'success'], '2026.10.20', 69000],
];

export function GridSelectExample() {
  const [q, setQ] = useState('');
  const [applied, setApplied] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [toast, setToast] = useToast();
  const shown = ROWS.filter((r) => !applied || r[1].includes(applied) || r[0].includes(applied));
  // 선택 · 집계는 보이는 행 기준 (조회를 다시 하면 안 보이게 된 행의 선택은 풀린다)
  const picked = shown.filter((r) => sel.includes(r[0]));
  const sum = picked.reduce((a, r) => a + r[5], 0);
  const n = picked.length;
  const search = () => {
    setApplied(q.trim());
    setSel([]);
  };
  const reset = () => {
    setQ('');
    setApplied('');
    setSel([]);
  };
  return (
    <ExFrame title="멀티선택형 목록 · 선택 이동 화면" onReset={reset} toast={toast}>
      <ExTitle path="상품관리 › 상품" title="상품 목록" />
      <div className="gx-ex-search" onKeyDown={(e) => e.key === 'Enter' && search()}>
        <TextField size="small" label="상품명" showLabel={false} placeholder="상품명 또는 코드 입력" value={q} onChange={setQ} width="100%" />
        <Button type="square" appearance="primary" size="small" label="조회" onClick={search} />
      </div>
      <ExBar
        left={
          <>
            {n ? <span style={{ ...textStyle('label-13-500'), color: tok('color-fg-neutral-strongest') }}>{n}건 선택됨</span> : null}
            <Button type="square" appearance="base" size="small" label="선택 삭제" disabled={!n} onClick={() => (setSel([]), setToast(`${n}건을 삭제 요청했습니다.`))} />
            <Button type="square" appearance="base" size="small" label="상태 변경" disabled={!n} onClick={() => setToast(`${n}건의 상태 변경 창을 엽니다.`)} />
          </>
        }
        right={
          <>
            <Button type="square" appearance="base" size="small" label="상품 등록" onClick={() => setToast('상품 등록 화면으로 이동합니다.')} />
            <span className="gx-ex-cta">
              <span style={{ ...textStyle('label-13-500'), color: n ? tok('color-fg-neutral-strongest') : tok('color-fg-neutral-muted-default') }}>
                선택 {n}건 · 합계 {won(sum)}원
              </span>
              <Button type="square" appearance="primary" size="small" label="선택 이동" disabled={!n} onClick={() => (setSel([]), setToast(`${n}건(${won(sum)}원)을 다음 단계로 넘겼습니다.`))} />
            </span>
          </>
        }
      />
      {shown.length ? (
        <ExTable
          cols={[{ label: '코드', w: 'max-content' }, { label: '상품명' }, { label: '담당자', w: 'max-content' }, { label: '상태', align: 'center', w: 'max-content' }, { label: '등록일', w: 'max-content' }, { label: '월 요금(원)', align: 'right', w: 'max-content' }]}
          rows={shown.map((r) => ({ key: r[0], cells: [r[0], r[1], r[2], r[3], r[4], `#${won(r[5])}`] }))}
          selected={sel}
          onSelect={setSel}
        />
      ) : (
        <ExEmpty title="조회 결과가 없습니다" text="상품명이나 코드를 바꿔 다시 조회하세요." />
      )}
      <p className="gx-ex-hint">행을 여러 개 골라 보세요. 선택이 없으면 왼쪽 선택 처리 · 오른쪽 ‘선택 이동’이 꺼져 있고, 고를 때마다 캡슐의 건수 · 합계가 바뀝니다.</p>
    </ExFrame>
  );
}
