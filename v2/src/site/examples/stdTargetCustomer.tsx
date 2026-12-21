// 단계별 조회조건 지정하기 · 실제 예시: 조회조건 필드 하나 + 사이드 패널 안 아코디언 단계(조건 입력 → 고객 선택 → 계약 선택).
// 업무세션에 고객이 정해져 있으면 고객 단계를 채운 채 패널을 열고 계약 단계부터, 없으면 조건 입력부터 시작한다. 확정하면 패널을 닫고 스켈레톤 뒤 컨텐트를 불러온다.
import { useEffect, useState } from 'react';
import { Accordion, Button, FilterChip, LookupField, SidePanel, Skeleton, Tag, TextField, tok } from '../../ds';
import { textStyle } from '../../ds/shared';
import { ExEmpty, ExFrame, ExTable, ExTitle } from './frame';

const CUSTOMERS = [
  { key: 'C1', name: '홍*동', phone: '010-****-1234', birth: '1985.**.**' },
  { key: 'C2', name: '홍*영', phone: '010-****-1234', birth: '1992.**.**' },
];
const CONTRACTS = [
  { key: 'K1', no: '5G-2201-****', plan: '5G 프리미어 에센셜', state: '사용', since: '2024.03.02' },
  { key: 'K2', no: 'LTE-1803-****', plan: 'LTE 데이터 33', state: '사용', since: '2021.07.15' },
  { key: 'K3', no: 'IOT-2305-****', plan: '스마트워치 데이터', state: '정지', since: '2023.05.20' },
];
type Step = 'cond' | 'cust' | 'cont';

export function StdTargetCustomerExample() {
  const [session, setSession] = useState(true);
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState<Step>('cont');
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState(false);
  const [cust, setCust] = useState<string>('C1');
  const [cont, setCont] = useState<string>('');
  const [applied, setApplied] = useState<{ cust: string; cont: string } | null>(null);
  const [loading, setLoading] = useState(false);

  // 장면 바꾸기 · 처음으로: 업무세션에 고객이 있으면 고객 단계를 채우고 계약 단계부터, 없으면 조건 입력부터
  const start = (s: boolean) => {
    setSession(s);
    setOpen(true);
    setStep(s ? 'cont' : 'cond');
    setPhone('');
    setFound(false);
    setCust(s ? 'C1' : '');
    setCont('');
    setApplied(null);
    setLoading(false);
  };
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, [loading]);

  const pickCust = (k: string) => {
    setCust(k);
    setCont(''); // 앞 단계를 바꾸면 뒤 단계의 선택을 비운다
    setStep('cont');
  };
  const pickCont = (k: string) => {
    setCont(k);
    setApplied({ cust, cont: k });
    setOpen(false);
    setLoading(true);
  };
  const clearPanel = () => {
    // 초기화: 패널 안에서 고르던 값만 비운다 (업무세션 고객 · 이미 적용한 값은 그대로)
    setCont('');
    if (!session) {
      setPhone('');
      setFound(false);
      setCust('');
      setStep('cond');
    }
  };
  const c = CUSTOMERS.find((x) => x.key === (applied?.cust || cust));
  const k = CONTRACTS.find((x) => x.key === applied?.cont);
  const fieldValue = applied && c && k ? `${c.name} · ${k.no}` : session && c ? `${c.name} · 계약 선택 전` : '';
  const pc = CUSTOMERS.find((x) => x.key === cust); // 패널에서 고른(또는 업무세션) 고객
  const acc = (s: Step) => (step === s ? 'expanded' : 'collapsed');

  const panel = (
    <SidePanel
      title="계약 선택"
      onClose={() => setOpen(false)}
      style={{ height: '100%' }}
      content={
        <div style={{ display: 'grid' }}>
          {!session ? (
            <Accordion type="basic" size="medium" title="1. 조건 입력" listState={acc('cond')} onListStateChange={(v) => v === 'expanded' && setStep('cond')} width="100%">
              <div className="gx-ex-search" onKeyDown={(e) => e.key === 'Enter' && phone && (setFound(true), setStep('cust'))}>
                <TextField size="small" label="전화번호" showLabel={false} placeholder="전화번호 입력 (예. 1234)" value={phone} onChange={setPhone} width="100%" />
                <Button type="square" appearance="base" size="small" label="검색" disabled={!phone} onClick={() => (setFound(true), setStep('cust'))} />
              </div>
            </Accordion>
          ) : null}
          <Accordion type="basic" size="medium" title={`${session ? '고객' : '2. 고객 선택'}${pc ? ` · ${pc.name} ${pc.phone}` : ''}`} showBadge={session} badgeLabel="업무세션" listState={session ? 'collapsed' : acc('cust')} disabled={session || !found} onListStateChange={(v) => v === 'expanded' && setStep('cust')} width="100%">
              <ExTable cols={[{ label: '고객명' }, { label: '연락처', w: 'max-content' }, { label: '생년월일', w: 'max-content' }]} rows={CUSTOMERS.map((x) => ({ key: x.key, cells: [x.name, x.phone, x.birth] }))} onRow={pickCust} active={cust} />
          </Accordion>
          <Accordion type="basic" size="medium" title={session ? '계약 선택' : '3. 계약 선택'} listState={acc('cont')} disabled={!cust} onListStateChange={(v) => v === 'expanded' && setStep('cont')} width="100%">
            <ExTable cols={[{ label: '계약번호', w: 'max-content' }, { label: '요금제' }, { label: '상태', w: 'max-content' }]} rows={CONTRACTS.map((x) => ({ key: x.key, cells: [x.no, x.plan, [x.state, x.state === '사용' ? 'success' : 'warning']] }))} onRow={pickCont} active={cont} />
          </Accordion>
        </div>
      }
      actions={<Button type="square" appearance="base" size="medium" label="초기화" onClick={clearPanel} />}
    />
  );

  return (
    <ExFrame title="단계별 조회조건 지정하기 · 고객 → 계약" onReset={() => start(session)} side={open ? panel : null}>
      <div style={{ display: 'flex', gap: tok('space-8'), flexWrap: 'wrap' }}>
        <FilterChip size="small" label="업무세션에 고객 있음" selection={session ? 'selected' : 'unselected'} onSelectionChange={() => start(true)} />
        <FilterChip size="small" label="업무세션 없음 · 3단계" selection={!session ? 'selected' : 'unselected'} onSelectionChange={() => start(false)} />
      </div>
      <ExTitle path="고객관리 › 계약" title="계약 상세 조회" />
      <div className="gx-ex-cond">
        <span style={{ ...textStyle('label-14-500'), color: tok('color-fg-neutral-strong') }}>조회조건</span>
        {session ? <Tag type="basic" label="업무세션" /> : null}
        <LookupField size="small" label="고객 · 계약" showLabel={false} placeholder="고객 · 계약을 선택하세요" value={fieldValue} onSearch={() => setOpen(true)} width="100%" />
      </div>
      <div className="gx-ex-body">
        {loading ? (
          <div style={{ display: 'grid', gap: tok('space-12'), padding: tok('space-16') }}>
            <Skeleton shape="rectangle" width="40%" />
            <Skeleton shape="rectangle" width="100%" />
            <Skeleton shape="rectangle" width="80%" />
          </div>
        ) : applied && c && k ? (
          <dl className="gx-ex-dl">
            <dt>고객</dt>
            <dd>
              {c.name} · {c.phone}
            </dd>
            <dt>계약번호</dt>
            <dd>{k.no}</dd>
            <dt>요금제</dt>
            <dd>{k.plan}</dd>
            <dt>상태</dt>
            <dd>{k.state}</dd>
            <dt>가입일</dt>
            <dd>{k.since}</dd>
          </dl>
        ) : (
          <ExEmpty title="조회조건을 입력해주세요" text="조회 조건을 선택하면 결과가 표시됩니다." />
        )}
      </div>
      <p className="gx-ex-hint">
        {session ? '업무세션의 고객이 채워진 채 패널이 열립니다. 계약을 고르면 패널이 닫히고 컨텐트를 불러옵니다.' : '전화번호를 입력하고 검색 → 고객 → 계약을 차례로 고릅니다. 앞 단계를 바꾸면 뒤 단계 선택이 비워집니다.'} 조회조건 필드의 검색 단추로 패널을 다시 엽니다.
      </p>
    </ExFrame>
  );
}
