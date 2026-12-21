// 단계별 조회조건 지정하기 · 실제 예시: 조회조건 필드 하나 + 사이드 패널 안 아코디언 단계(검색 조건 → 고객 → 계약).
// 문서의 「들어오는 세 가지 경우」를 장면으로 나눈다. 장면마다 패널을 여는지, 어느 단계가 잠기고 어느 단계부터 고르는지가 다르다.
//  · 모두 정해져 있음: 패널을 열지 않고 바로 컨텐트를 불러온다
//  · 고객만 정해져 있음: 고객 단계는 잠근 채(펼치지 않음) 계약 단계부터 연다
//  · 업무세션 없음 2단계 / 3단계: 검색 조건부터 한 단계씩 연다 (앞 단계를 마쳐야 다음 단계가 열린다)
import { useEffect, useState } from 'react';
import { Accordion, Button, FilterChip, LookupField, Select, SidePanel, Skeleton, Tag, TextField, tok } from '../../ds';
import { textStyle } from '../../ds/shared';
import { ExEmpty, ExFrame, ExTable, ExTitle } from './frame';

const CUSTOMERS = [
  { key: 'C1', name: '홍*동', phone: '010-****-1234', birth: '1985.**.**', type: '개인' },
  { key: 'C2', name: '홍*영', phone: '010-****-1234', birth: '1992.**.**', type: '개인' },
  { key: 'C3', name: '(주)홍*', phone: '02-****-1234', birth: '-', type: '법인' },
];
const CONTRACTS = [
  { key: 'K1', no: '5G-2201-****', plan: '5G 프리미어 에센셜', state: '사용', since: '2024.03.02' },
  { key: 'K2', no: 'LTE-1803-****', plan: 'LTE 데이터 33', state: '사용', since: '2021.07.15' },
  { key: 'K3', no: 'IOT-2305-****', plan: '스마트워치 데이터', state: '정지', since: '2023.05.20' },
];
type Step = 'cond' | 'cust' | 'cont';
type Scene = 'full' | 'partial' | 'none2' | 'none3';
const SCENES: { key: Scene; label: string; hint: string }[] = [
  { key: 'full', label: '모두 정해져 있음', hint: '업무세션에 고객 · 계약이 모두 있어 사이드 패널을 열지 않고 바로 컨텐트를 불러옵니다. 계약을 바꾸려면 조회조건 필드의 검색 단추로 패널을 엽니다.' },
  { key: 'partial', label: '고객만 정해져 있음', hint: '업무세션의 고객은 잠긴 채(펼치지 않음) 패널이 열리고, 계약 단계부터 고릅니다. 계약을 고르면 패널이 닫히고 컨텐트를 불러옵니다.' },
  { key: 'none2', label: '업무세션 없음 · 2단계', hint: '검색 조건 → 고객 선택. 전화번호로 검색한 뒤 고객을 고르면 패널이 닫히고 컨텐트를 불러옵니다.' },
  { key: 'none3', label: '업무세션 없음 · 3단계', hint: '검색 조건 → 고객 선택 → 계약 선택. 앞 단계를 마쳐야 다음 단계가 열리고, 앞 단계를 바꾸면 뒤 단계 선택이 비워집니다.' },
];

export function StdTargetCustomerExample() {
  const [scene, setScene] = useState<Scene>('partial');
  const [open, setOpen] = useState(true);
  const [step, setStep] = useState<Step>('cont');
  const [kind, setKind] = useState('휴대전화번호');
  const [phone, setPhone] = useState('');
  const [found, setFound] = useState(false);
  const [cust, setCust] = useState('C1');
  const [cont, setCont] = useState('');
  const [applied, setApplied] = useState<{ cust: string; cont: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const locked = scene === 'full' || scene === 'partial'; // 업무세션에서 고객을 이어받음 → 고객 단계는 바꿀 수 없다
  const last: Step = scene === 'none2' ? 'cust' : 'cont'; // 이 업무가 정해야 하는 마지막 단계

  const start = (s: Scene) => {
    setScene(s);
    setKind('휴대전화번호');
    setPhone('');
    setFound(false);
    if (s === 'full') {
      setOpen(false);
      setStep('cont');
      setCust('C1');
      setCont('K1');
      setApplied({ cust: 'C1', cont: 'K1' });
      setLoading(true);
    } else if (s === 'partial') {
      setOpen(true);
      setStep('cont');
      setCust('C1');
      setCont('');
      setApplied(null);
      setLoading(false);
    } else {
      setOpen(true);
      setStep('cond');
      setCust('');
      setCont('');
      setApplied(null);
      setLoading(false);
    }
  };
  useEffect(() => {
    if (!loading) return;
    const t = setTimeout(() => setLoading(false), 900);
    return () => clearTimeout(t);
  }, [loading]);

  // 조회조건 필드에서 다시 열면 지금 적용된 값이 채워진 채로 열린다
  const openPanel = () => {
    if (applied) {
      setCust(applied.cust);
      setCont(applied.cont);
      if (!locked) setFound(true);
      setStep(last);
    }
    setOpen(true);
  };
  const apply = (v: { cust: string; cont: string }) => {
    setApplied(v);
    setOpen(false);
    setLoading(true); // 값을 바꾸면 앞 값의 결과를 남기지 않고 스켈레톤 뒤 다시 불러온다
  };
  const search = () => {
    if (!phone) return;
    setFound(true);
    setCust('');
    setCont('');
    setStep('cust');
  };
  const pickCust = (k: string) => {
    setCust(k);
    setCont(''); // 앞 단계를 바꾸면 뒤 단계의 선택을 비운다
    if (last === 'cust') apply({ cust: k, cont: '' });
    else setStep('cont');
  };
  const pickCont = (k: string) => {
    setCont(k);
    apply({ cust, cont: k });
  };
  // 초기화: 패널 안에서 고르던 값만 비운다 (업무세션 고객 · 이미 적용한 값은 그대로)
  const clearPanel = () => {
    setCont('');
    if (locked) {
      setStep('cont');
      return;
    }
    setPhone('');
    setFound(false);
    setCust('');
    setStep('cond');
  };
  const ready = last === 'cust' ? !!cust : !!cust && !!cont;

  const c = CUSTOMERS.find((x) => x.key === (applied?.cust || (locked ? 'C1' : '')));
  const k = CONTRACTS.find((x) => x.key === applied?.cont);
  const fieldValue = applied && c ? (k ? `${c.name} · ${k.no}` : `${c.name} · ${c.phone}`) : locked && c ? `${c.name} · 계약 선택 전` : '';
  const pc = CUSTOMERS.find((x) => x.key === cust);
  const acc = (s: Step) => (step === s ? 'expanded' : 'collapsed');
  const go = (s: Step) => (v: string) => v === 'expanded' && setStep(s);

  const panel = (
    <SidePanel
      title={last === 'cust' ? '고객 선택' : '계약 선택'}
      onClose={() => setOpen(false)}
      style={{ height: '100%' }}
      content={
        <div style={{ display: 'grid' }}>
          <Accordion type="basic" size="medium" title="검색 조건" listState={locked ? 'collapsed' : acc('cond')} disabled={locked} onListStateChange={go('cond')} width="100%">
            <div style={{ display: 'grid', gap: tok('space-8') }}>
              <Select size="small" label="조회 유형" showLabel={false} options={['휴대전화번호', '고객번호']} value={kind} onChange={setKind} width="100%" />
              <div className="gx-ex-search" onKeyDown={(e) => e.key === 'Enter' && search()}>
                <TextField size="small" label={kind} showLabel={false} placeholder={`${kind} 입력 (예. 1234)`} value={phone} onChange={setPhone} width="100%" />
                <Button type="square" appearance="primary" size="small" label="검색" disabled={!phone} onClick={search} />
              </div>
            </div>
          </Accordion>
          <Accordion
            type="basic"
            size="medium"
            title={locked ? `고객 · ${pc?.name ?? ''} ${pc?.phone ?? ''}` : `고객 선택${pc && step !== 'cust' ? ` · ${pc.name}` : ''}`}
            showBadge={locked}
            badgeLabel="업무세션"
            listState={locked ? 'collapsed' : acc('cust')}
            disabled={locked || !found}
            onListStateChange={go('cust')}
            width="100%"
          >
            <ExTable cols={[{ label: '고객명' }, { label: '유형', w: 'max-content' }, { label: '연락처', w: 'max-content' }, { label: '생년월일', w: 'max-content' }]} rows={CUSTOMERS.map((x) => ({ key: x.key, cells: [x.name, x.type, x.phone, x.birth] }))} onRow={pickCust} active={cust} />
          </Accordion>
          {last === 'cont' ? (
            <Accordion type="basic" size="medium" title="계약 선택" listState={acc('cont')} disabled={!cust} onListStateChange={go('cont')} width="100%">
              <ExTable cols={[{ label: '계약번호', w: 'max-content' }, { label: '요금제' }, { label: '상태', w: 'max-content' }]} rows={CONTRACTS.map((x) => ({ key: x.key, cells: [x.no, x.plan, [x.state, x.state === '사용' ? 'success' : 'warning']] }))} onRow={pickCont} active={cont} />
            </Accordion>
          ) : null}
        </div>
      }
      actions={
        <>
          <Button type="square" appearance="base" size="medium" label="초기화" onClick={clearPanel} />
          <Button type="square" appearance="primary" size="medium" label="조회" disabled={!ready} onClick={() => apply({ cust, cont: last === 'cust' ? '' : cont })} />
        </>
      }
    />
  );

  return (
    <ExFrame title="단계별 조회조건 지정하기 · 들어오는 경우별" onReset={() => start(scene)} side={open ? panel : null}
      scenes={
        <>
          <span className="gx-ex-hint">업무세션 상태</span>
          {SCENES.map((s) => (
            <FilterChip key={s.key} size="small" label={s.label} selection={scene === s.key ? 'selected' : 'unselected'} onSelectionChange={() => start(s.key)} />
          ))}
        </>
      }
    >
      <ExTitle path={last === 'cust' ? '고객관리 › 고객' : '고객관리 › 계약'} title={last === 'cust' ? '고객 정보 조회' : '계약 상세 조회'} />
      <div className="gx-ex-cond">
        <span style={{ ...textStyle('label-14-500'), color: tok('color-fg-neutral-strong') }}>조회조건</span>
        {locked ? <Tag type="basic" label="업무세션 · 고객 고정" /> : null}
        <LookupField size="small" label="조회조건" showLabel={false} placeholder={last === 'cust' ? '고객을 선택하세요' : '고객 · 계약을 선택하세요'} value={fieldValue} onSearch={openPanel} width="100%" />
      </div>
      <div className="gx-ex-body">
        {loading ? (
          <div style={{ display: 'grid', gap: tok('space-12'), padding: tok('space-16') }}>
            <Skeleton shape="rectangle" width="40%" />
            <Skeleton shape="rectangle" width="100%" />
            <Skeleton shape="rectangle" width="80%" />
          </div>
        ) : applied && c ? (
          <dl className="gx-ex-dl">
            <dt>고객</dt>
            <dd>
              {c.name} · {c.phone}
            </dd>
            {k ? (
              <>
                <dt>계약번호</dt>
                <dd>{k.no}</dd>
                <dt>요금제</dt>
                <dd>{k.plan}</dd>
                <dt>상태</dt>
                <dd>{k.state}</dd>
                <dt>가입일</dt>
                <dd>{k.since}</dd>
              </>
            ) : (
              <>
                <dt>유형</dt>
                <dd>{c.type}</dd>
                <dt>생년월일</dt>
                <dd>{c.birth}</dd>
              </>
            )}
          </dl>
        ) : (
          <ExEmpty title="조회조건을 입력해주세요" text={last === 'cust' ? '조회할 고객을 선택하면 결과가 표시됩니다.' : '조회할 계약을 선택하면 결과가 표시됩니다.'} />
        )}
      </div>
      <p className="gx-ex-hint">{SCENES.find((s) => s.key === scene)?.hint} 패널을 그냥 닫으면 기존 값은 그대로 둡니다.</p>
    </ExFrame>
  );
}
