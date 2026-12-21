// 확인·경고 다이얼로그 · 실제 예시: 행을 고른 뒤 선택 삭제(위험 Dialog) · 선택 이동(확인 Dialog) · 일괄 처리(정보 Alert)를 차례로 확인한다.
import { useState } from 'react';
import { Alert, Button, Dialog } from '../../ds';
import { ExBar, ExFrame, ExTable, ExTitle, useToast, won } from './frame';
import type { ExCell } from './frame';

const SEED = [
  ['CODE-0001', '5G 프리미어 에센셜', '홍길동', ['사용', 'success'], '2026.10.27', 85000],
  ['CODE-0002', '5G 슬림', '김철수', ['사용', 'success'], '2026.10.26', 55000],
  ['CODE-0003', 'LTE 데이터 33', '이영희', ['중지', 'warning'], '2026.10.25', 33000],
  ['CODE-0004', '시니어 안심', '박민수', ['사용', 'success'], '2026.10.24', 29000],
  ['CODE-0005', '청소년 데이터', '최지우', ['검토', 'neutral'], '2026.10.23', 39000],
  ['CODE-0006', '로밍 베이직', '정다은', ['사용', 'success'], '2026.10.22', 11000],
] as const;

type Open = '' | 'delete' | 'move' | 'batch';

export function RespDialogExample() {
  const [rows, setRows] = useState(SEED.map((r) => r[0] as string));
  const [sel, setSel] = useState<string[]>([]);
  const [open, setOpen] = useState<Open>('');
  const [toast, setToast] = useToast();
  const n = sel.length;
  const reset = () => {
    setRows(SEED.map((r) => r[0]));
    setSel([]);
    setOpen('');
  };
  const close = () => setOpen('');
  const layer =
    open === 'delete' ? (
      <Dialog
        title="요금제 삭제"
        message={`선택한 ${n}건이 삭제되며 복구할 수 없습니다.`}
        secondaryLabel="취소"
        primaryLabel="삭제"
        primaryVariants="danger"
        onSecondary={close}
        onClose={close}
        onPrimary={() => {
          setRows(rows.filter((k) => !sel.includes(k)));
          setSel([]);
          close();
          setToast(`${n}건을 삭제했습니다.`);
        }}
      />
    ) : open === 'move' ? (
      <Dialog
        title="요금제 그룹 이동"
        message={`선택한 ${n}건을 ‘법인 요금제 그룹’으로 이동합니다. 이동하면 대상 그룹의 요금 조건이 함께 적용됩니다.`}
        secondaryLabel="취소"
        primaryLabel="이동"
        onSecondary={close}
        onClose={close}
        onPrimary={() => {
          setSel([]);
          close();
          setToast(`${n}건을 법인 요금제 그룹으로 이동했습니다.`);
        }}
      />
    ) : open === 'batch' ? (
      <Alert title="일괄 처리 결과" message={`총 ${rows.length}건 중 ${Math.max(rows.length - 1, 0)}건 처리, 1건 실패. 실패 건은 목록에서 확인 후 다시 시도하세요.`} actionLabel="확인" onConfirm={close} />
    ) : null;
  return (
    <ExFrame title="확인·경고 다이얼로그 · 세 유형 확인" onReset={reset} layer={layer} toast={toast}>
      <ExTitle path="상품관리 › 요금제" title="요금제 목록" />
      <ExBar
        left={
          <>
            <Button type="square" appearance="base" size="small" label="선택 삭제" disabled={!n} onClick={() => setOpen('delete')} />
            <Button type="square" appearance="base" size="small" label="선택 이동" disabled={!n} onClick={() => setOpen('move')} />
          </>
        }
        right={<Button type="square" appearance="primary" size="small" label="일괄 처리" disabled={!rows.length} onClick={() => setOpen('batch')} />}
      />
      <ExTable
        cols={[{ label: '코드', w: 'max-content' }, { label: '요금제명' }, { label: '담당자', w: 'max-content' }, { label: '상태', align: 'center', w: 'max-content' }, { label: '등록일', w: 'max-content' }, { label: '월 요금(원)', align: 'right', w: 'max-content' }]}
        rows={SEED.filter((r) => rows.includes(r[0])).map((r) => ({ key: r[0], cells: [r[0], r[1], r[2], r[3] as unknown as ExCell, r[4], `#${won(r[5])}`] }))}
        selected={sel}
        onSelect={setSel}
      />
      <p className="gx-ex-hint">행을 고르고 ① 선택 삭제 → 위험 Dialog ② 선택 이동 → 확인 Dialog ③ 일괄 처리 → 정보 Alert 순서로 눌러 보세요.</p>
    </ExFrame>
  );
}
