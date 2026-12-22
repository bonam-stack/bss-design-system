// SB 블록 미리보기 · 절차형 화면 (캔버스 · 노드 · 컨트롤 바 · 액션바 · 범례 · 고객정보 위젯). DS 컴포넌트 + kit · parts · nodes 틀로 조립한다.
// 모양은 Figma 마스터, 마스터에 없는 상태(노드 상태별 테두리 · 위젯 펼침)는 UX 패턴 가이드 기준이며 캡션에 밝힌다.
import type { FC, ReactNode } from 'react';
import { Button, Callout, tok } from '../../../ds';
import { DataItem, Row, Stack, Text } from '../kit';
import { ActionBar, Canvas, ControlBar, Legend, NodeCard, PickCard, WidgetChip, WidgetTray } from '../nodes';
import type { NodeStatus } from '../nodes';
import { Out, Pin, States, mk, off } from './parts';
import type { Nf } from './parts';

const no = off;
const go = (label: string, disabled?: boolean) => <Button appearance="primary" size="large" label={label} disabled={disabled} style={{ width: '100%' }} />;
const sub = (label: string, disabled?: boolean) => <Button appearance="secondary" size="large" label={label} disabled={disabled} style={{ width: '100%' }} />;
const Customer = () => (
  <Stack gap={8}>
    <DataItem k="고객명" v="홍길동" />
    <DataItem k="회선번호" v="010-1234-5678" />
    <DataItem k="현재 요금제" v="5G 스탠다드" />
  </Stack>
);
/** 요금제 고르기 (선택형 노드 내용). 첫 카드에만 번호 */
const Plans = ({ sel, n = no, k = '', disabled }: { sel?: number; n?: Nf; k?: string; disabled?: boolean }) => (
  <div role="radiogroup" aria-label="요금제" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
    {[
      ['5G 프리미엄', '데이터 무제한', '95,000원'],
      ['5G 레귤러', '데이터 110GB', '63,000원'],
      ['5G 라이트', '데이터 14GB', '51,000원'],
    ].map(([t, d, p], i) => {
      const card = <PickCard on={sel === i} title={t} desc={d} price={p} disabled={disabled} />;
      return <div key={t}>{i ? card : n(k, <div>{card}</div>)}</div>;
    })}
  </div>
);
const Summary = () => (
  <Stack gap={8}>
    <DataItem k="변경 요금제" v="-" />
    <DataItem k="적용일" v="-" />
  </Stack>
);
/** 가운데 바탕: 캔버스 위에 떠 있는 부품을 따로 보일 때 */
const Ground = ({ children }: { children: ReactNode }) => <div style={{ display: 'flex', padding: tok('space-24'), borderRadius: tok('radius-16'), background: tok('color-bg-neutral-strong') }}>{children}</div>;

const flow = (st: NodeStatus[]) => [
  <NodeCard key="a" title="고객 확인" status={st[0]} actions={go('확인', true)}><Customer /></NodeCard>,
  <NodeCard key="b" title="변경할 요금제 선택" status={st[1]} actions={<>{sub('처리 불가')}{go('다음')}</>}><Plans sel={0} /></NodeCard>,
  <NodeCard key="c" title="변경 신청" status={st[2]} actions={go('신청', true)}><Summary /></NodeCard>,
];
const stepText = { title: '변경할 요금제 선택', desc: '고객에게 최적화된 요금제를 추천하고 선택을 지원합니다.' };

export const node: Record<string, FC> = {
  node_canvas: () => (
    <States
      all
      note="점 무늬 바탕 위에 노드를 순서대로 잇고, 컨트롤 바 · 범례 · 액션바는 캔버스에 고정한다. 진행 중인 노드가 늘 가로 가운데에 온다."
      items={[
        [
          '1. 진행 중 — 2단계 노드에 포커스, 컨트롤 바(위 가운데) · 범례(아래 왼쪽) · 액션바(아래 가운데)',
          <Canvas nodes={flow(['done', 'doing', 'wait'])} at={1} n={mk(true)} bar={<ControlBar currentStep="2" totalSteps="3" defaultZoom="100%" />} legend={<Legend open={false} />} action={<ActionBar {...stepText} style={{ width: `calc(${tok('size-82')} * 7)` }} actions={<><Button appearance="secondary" size="xlarge" label="처리 불가" /><Button appearance="primary" size="xlarge" label="다음" /></>} />} />,
        ],
        [
          '2. 전체뷰 — 모든 노드를 한눈에, 서랍형 위젯 접힘(아래 오른쪽)',
          <Canvas nodes={flow(['done', 'doing', 'wait'])} at="all" n={mk(['1-5'])} bar={<ControlBar currentStep="2" totalSteps="3" defaultZoom="100%" />} legend={<Legend open />} widget={<WidgetChip />} />,
        ],
        [
          '3. 위젯 펼침 — 캔버스 높이가 위젯 높이만큼 줄고 범례도 함께 올라감 (Figma 마스터에 없음 · UX 가이드 기준)',
          <Canvas nodes={flow(['done', 'doing', 'wait'])} at={1} bar={<ControlBar currentStep="2" totalSteps="3" defaultZoom="100%" />} legend={<Legend open={false} />} widget={<WidgetChip open />} tray={<WidgetTray />} />,
        ],
      ]}
    />
  ),

  node_block: () => {
    const n = mk(true);
    return (
      <States
        all
        note="제목 → 내용 → 버튼 순서. 폭 350 고정, 높이는 내용에 따라 달라진다. Figma 마스터의 테두리는 회색 한 가지이며, 상태별 테두리 색은 범례와 같은 색으로 그렸다."
        items={[
          [
            '1. 진행중 — 선택형, 진행 조건을 채워 주 버튼 활성',
            <NodeCard
              title="변경할 요금제 선택"
              n={(k, el) => (k === '1-1' ? <Out n="1-1">{el}</Out> : n(k, el))}
              k="1"
              actions={<>{n('1-3-1', <div>{sub('처리 불가')}</div>)}{n('1-3-2', <div>{go('다음')}</div>)}</>}
            >
              <Plans sel={0} n={n} k="1-2-1" />
            </NodeCard>,
          ],
          ['2. 진행중 — 아직 고르지 않아 주 버튼 비활성', <NodeCard title="변경할 요금제 선택" actions={<>{sub('처리 불가')}{go('다음', true)}</>}><Plans /></NodeCard>],
          ['3. 대기 — 앞 단계가 끝나지 않음', <NodeCard title="변경 신청" status="wait" actions={go('신청', true)}><Summary /></NodeCard>],
          ['4. 편집중 — 사이드 패널 · 팝업을 연 노드', <NodeCard title="변경할 요금제 선택" status="edit" actions={<>{sub('처리 불가')}{go('다음')}</>}><Plans sel={1} /></NodeCard>],
          ['5. 완료 — 본문을 펼친 채 두고 버튼은 비활성', <NodeCard title="고객 확인" status="done" actions={go('확인', true)}><Customer /></NodeCard>],
          [
            '6. 불가 — 그 자리에서 이유와 다음 조치를 알림',
            <NodeCard title="변경할 요금제 선택" status="fail" actions={go('다시 선택')}>
              <Callout tone="danger" layout="vertical" title="요금제를 변경할 수 없습니다" description="약정 기간 중 변경할 수 없는 요금제입니다. 다른 요금제를 선택해 주세요." />
            </NodeCard>,
          ],
        ]}
      />
    );
  },

  node_control_bar: () => (
    <States
      all
      note="DS Toolbar를 그대로 쓴다. 캔버스 위 가운데에 고정하고, 이동 · 확대해도 자리를 바꾸지 않는다."
      items={[
        [
          '1. 진행 — 8단계 중 2단계, 배율 110%',
          <Ground>
            <Pin marks={[{ n: '1-1', sel: '[data-part=content]' }, { n: '1-2', sel: '[data-part=stepCount]' }, { n: '1-3', sel: '[data-part=select]' }, { n: '1-4', sel: '[data-part=trailing] > button' }, { n: '1-5', sel: '[data-part=toggleButton]' }]}>
              <ControlBar />
            </Pin>
          </Ground>,
        ],
        [
          '2. 배율 목록 열림 — 0% · 100% · 150% · 200%',
          <Ground>
            <div style={{ position: 'relative', paddingBottom: `calc(${tok('size-40')} * 3 + ${tok('size-16')})` }}>
              <ControlBar />
              <Out n="1-6" style={{ position: 'absolute', right: `calc(${tok('size-40')} * 3)`, top: `calc(${tok('size-56')} + ${tok('space-6')})`, width: `calc(${tok('size-40')} * 3)` }}>
                <Stack gap={8} style={{ padding: tok('space-12'), borderRadius: tok('radius-8'), background: tok('color-bg-base'), boxShadow: tok('shadow-small') }}>
                  {['0%', '100%', '150%', '200%'].map((z) => <Text key={z} size={12} weight={500}>{z}</Text>)}
                </Stack>
              </Out>
            </div>
          </Ground>,
        ],
        ['3. 손 도구 켬 — 끌어서 캔버스를 옮기는 상태', <Ground><ControlBar currentStep="5" defaultZoom="100%" defaultPanMode /></Ground>],
      ]}
    />
  ),

  node_action_bar: () => {
    const n = mk(true);
    return (
      <States
        all
        note="왼쪽에 지금 단계에서 할 일, 오른쪽에 진행 버튼. 버튼 이름과 활성 상태는 현재 노드의 버튼과 늘 같다."
        items={[
          ['1. 진행할 수 있음 — 보조 · 주 버튼', <Ground><ActionBar {...stepText} n={n} k="1" actions={<>{n('1-2-1', <Button appearance="secondary" size="xlarge" label="처리 불가" />)}{n('1-2-2', <Button appearance="primary" size="xlarge" label="다음" />)}</>} /></Ground>],
          ['2. 진행 조건을 채우기 전 — 주 버튼 비활성', <Ground><ActionBar {...stepText} actions={<><Button appearance="secondary" size="xlarge" label="처리 불가" /><Button appearance="primary" size="xlarge" label="다음" disabled /></>} /></Ground>],
          ['3. 예외 처리가 없는 단계 — 주 버튼만', <Ground><ActionBar title="고객 확인" desc="고객 정보가 맞는지 확인합니다." actions={<Button appearance="primary" size="xlarge" label="확인" />} /></Ground>],
        ]}
      />
    );
  },

  node_legend: () => {
    const n = mk(true);
    return (
      <States
        all
        note="캔버스 아래 왼쪽에 고정한다. 색은 노드 테두리 · 컨트롤 바의 단계 표시와 같다."
        items={[
          ['1. State off — 접힘, 버튼만 보임', <Ground><Legend open={false} n={n} k="1" /></Ground>],
          ['2. State on — 펼침, 상태 다섯 가지', <Ground><Legend open n={n} k="1" /></Ground>],
        ]}
      />
    );
  },

  node_customer_widget: () => {
    const n = mk(true);
    return (
      <States
        all
        note="평소에는 칩으로 접어 두고, 필요할 때 펼쳐 고객 정보를 곁에 두고 본다."
        items={[
          ['1. 접힘 — Figma 마스터', <Ground><WidgetChip n={n} k="1" /></Ground>],
          ['2. 펼침 — 고정폭 카드를 좌우로 넘겨 봄 (Figma 마스터에 없음 · UX 가이드 기준)', <Ground><Stack gap={16} style={{ width: '100%' }}><Row justify="flex-end"><WidgetChip open /></Row><WidgetTray n={n} k="1" /></Stack></Ground>],
        ]}
      />
    );
  },
};
