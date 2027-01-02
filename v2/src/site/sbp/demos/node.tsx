// SB 블록 직접 해보기 · 절차형 화면 (캔버스 · 노드 · 컨트롤 바 · 액션바 · 범례 · 고객정보 위젯). 틀과 규칙은 ./kit.tsx, 부품은 ../nodes.tsx
import { useState } from 'react';
import type { FC, ReactNode } from 'react';
import { Button, Callout, Checkbox, tok } from '../../../ds';
import { DataItem, Row, Stack, Text } from '../kit';
import { ActionBar, Canvas, ControlBar, Legend, NodeCard, PickCard, WidgetChip, WidgetTray, ZOOM } from '../nodes';
import type { NodeStatus, ViewMode } from '../nodes';
import { Try } from './kit';

const PLANS = [
  { t: '5G 프리미엄', d: '데이터 무제한', p: '95,000원' },
  { t: '5G 레귤러', d: '데이터 110GB', p: '63,000원' },
  { t: '5G 라이트', d: '약정 중 변경 불가', p: '51,000원' },
];
const ADDONS = ['V컬러링', '휴대폰 분실보호', '로밍 자동 차단'];
const STEPS = [
  { title: '고객 확인', desc: '고객 정보가 맞는지 확인합니다.', go: '확인' },
  { title: '변경할 요금제 선택', desc: '고객에게 최적화된 요금제를 추천하고 선택을 지원합니다.', go: '다음' },
  { title: '부가서비스 선택', desc: '함께 가입할 부가서비스를 고릅니다. 고르지 않아도 됩니다.', go: '다음' },
  { title: '변경 신청', desc: '선택한 내용을 확인하고 신청합니다.', go: '신청' },
];

/** 요금제 변경 4단계: 노드 하단 버튼과 액션바 버튼은 같은 상태를 쓴다 */
function useFlow() {
  const [cur, setCur] = useState(0);
  const [plan, setPlan] = useState<number | null>(null);
  const [adds, setAdds] = useState<string[]>([]);
  const [fail, setFail] = useState(false);
  const done = cur >= STEPS.length;
  const ready = cur !== 1 || plan !== null;
  const next = () => {
    if (cur === 1 && plan === 2) setFail(true);
    else setCur(cur + 1);
  };
  const retry = () => {
    setFail(false);
    setPlan(null);
  };
  const buttons = (i: number, size: 'large' | 'xlarge') => {
    const fill = size === 'large' ? { width: '100%' } : undefined;
    if (i === cur && fail) return <Button appearance="primary" size={size} label="다시 선택" onClick={retry} style={fill} />;
    return <Button appearance="primary" size={size} label={STEPS[i].go} disabled={i !== cur || !ready} onClick={next} style={fill} />;
  };
  const body: ReactNode[] = [
    <Stack gap={8}><DataItem k="고객명" v="홍길동" /><DataItem k="회선번호" v="010-1234-5678" /><DataItem k="현재 요금제" v="5G 스탠다드" /></Stack>,
    fail ? (
      <Callout tone="danger" layout="vertical" title="요금제를 변경할 수 없습니다" description="약정 기간 중 변경할 수 없는 요금제입니다. 다른 요금제를 선택해 주세요." />
    ) : (
      <div role="radiogroup" aria-label="요금제" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
        {PLANS.map((p, i) => <PickCard key={p.t} on={plan === i} title={p.t} desc={p.d} price={p.p} disabled={cur !== 1} onClick={() => setPlan(i)} />)}
      </div>
    ),
    <Stack gap={8} align="flex-start">
      {ADDONS.map((a) => <Checkbox key={a} label={a} disabled={cur !== 2} selection={adds.includes(a) ? 'checked' : 'unchecked'} onSelectionChange={(s) => setAdds(s === 'checked' ? [...adds, a] : adds.filter((x) => x !== a))} />)}
    </Stack>,
    <Stack gap={8}><DataItem k="변경 요금제" v={plan === null ? '-' : PLANS[plan].t} /><DataItem k="부가서비스" v={cur > 2 ? adds.join(', ') || '없음' : '-'} />{done ? <Callout tone="success" title="신청했습니다" showDescription={false} /> : null}</Stack>,
  ];
  const status = (i: number): NodeStatus => (i < cur ? 'done' : i > cur ? 'wait' : fail ? 'fail' : 'doing');
  const card = (i: number) => <NodeCard key={i} title={STEPS[i].title} status={status(i)} actions={buttons(i, 'large')}>{body[i]}</NodeCard>;
  const now = Math.min(cur, STEPS.length - 1);
  return { cur, now, done, card, buttons, fail };
}

function CanvasDemo() {
  const f = useFlow();
  const [zoom, setZoom] = useState(ZOOM.base);
  const [all, setAll] = useState(false);
  const [fit, setFit] = useState(0);
  const [legend, setLegend] = useState(false);
  const [tray, setTray] = useState(false);
  return (
    <Canvas
      nodes={STEPS.map((_, i) => f.card(i))}
      at={all ? 'all' : f.now}
      zoom={zoom / 100}
      pan
      fit={fit}
      bar={
        <ControlBar
          current={f.now + 1}
          total={STEPS.length}
          mode={all ? 'all' : 'focus'}
          onModeChange={(m) => { setAll(m === 'all'); setFit(fit + 1); }}
          zoom={zoom}
          onZoomChange={(v) => { setZoom(v); setAll(false); }}
          onZoomReset={() => setFit(fit + 1)}
        />
      }
      legend={<Legend open={legend} onToggle={() => setLegend(!legend)} />}
      action={f.done ? null : <ActionBar title={STEPS[f.now].title} desc={STEPS[f.now].desc} actions={f.buttons(f.now, 'xlarge')} style={{ width: `calc(${tok('size-82')} * 7)` }} />}
      tray={<><Row justify="flex-end"><WidgetChip open={tray} onToggle={() => setTray(!tray)} /></Row>{tray ? <WidgetTray /> : null}</>}
    />
  );
}

function BlockDemo() {
  const f = useFlow();
  return (
    <Row gap={24} align="flex-start" wrap>
      {f.card(f.now)}
      {f.now ? f.card(f.now - 1) : null}
    </Row>
  );
}

function BarDemo() {
  const total = 8;
  const [step, setStep] = useState(3);
  const [mode, setMode] = useState<ViewMode>('focus');
  const [zoom, setZoom] = useState(ZOOM.base);
  return (
    <Stack gap={16} align="flex-start">
      <ControlBar current={step} total={total} mode={mode} onModeChange={setMode} zoom={zoom} onZoomChange={setZoom} />
      <Row gap={8}>
        <Button size="medium" appearance="base" type="square" label="이전 단계" disabled={step === 1} onClick={() => setStep(step - 1)} />
        <Button size="medium" appearance="base" type="square" label="다음 단계" disabled={step === total} onClick={() => setStep(step + 1)} />
      </Row>
      <Text size={14} tone="muted">{`모드 ${mode === 'all' ? '전체보기' : '처리중'} · 단계 ${step}/${total} · 배율 ${zoom}%`}</Text>
    </Stack>
  );
}

function ActionDemo() {
  const f = useFlow();
  return (
    <Stack gap={20}>
      {f.card(f.now)}
      {f.done ? null : <ActionBar title={STEPS[f.now].title} desc={STEPS[f.now].desc} actions={f.buttons(f.now, 'xlarge')} />}
    </Stack>
  );
}

function LegendDemo() {
  const [open, setOpen] = useState(false);
  return <Legend open={open} onToggle={() => setOpen(!open)} />;
}

function WidgetDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Stack gap={16}>
      <Row justify="flex-end"><WidgetChip open={open} onToggle={() => setOpen(!open)} /></Row>
      {open ? <WidgetTray /> : null}
    </Stack>
  );
}

export const node: Record<string, FC> = {
  node_canvas: () => <Try hint="노드의 버튼이나 액션바로 진행하면 다음 노드가 가운데로 옵니다. 컨트롤 바의 [전체보기] · [처리중], 배율 − · + · [100%], 범례 · 고객 관련정보도 눌러 보세요. 빈 캔버스를 끌면 화면이 움직이고, [100%]를 누르면 기본 배율로 돌아와 진행 중 노드가 다시 가운데로 옵니다. '5G 라이트'를 고르고 [다음]을 누르면 불가 상태가 됩니다."><CanvasDemo /></Try>,
  node_block: () => <Try hint="[확인]을 누르면 노드가 완료로 바뀌고 다음 노드가 열립니다. 요금제를 골라야 [다음]이 활성으로 바뀌고, '5G 라이트'를 고르면 불가 상태가 됩니다."><BlockDemo /></Try>,
  node_control_bar: () => <Try hint="[이전 단계] · [다음 단계]로 단계를 옮기고, [전체보기] · [처리중]으로 모드를 바꿔 보세요. 배율은 − · +로 10%씩(50~200%) 바뀌고, [100%]를 누르면 기본 배율로 돌아갑니다. 전체보기에서 배율을 바꾸면 처리중으로 돌아옵니다."><BarDemo /></Try>,
  node_action_bar: () => <Try hint="위 노드의 버튼과 아래 액션바의 버튼은 이름과 활성 상태가 늘 같습니다. 어느 쪽을 눌러도 진행됩니다."><ActionDemo /></Try>,
  node_legend: () => <Try hint="버튼을 누르면 범례가 펼쳐지고, 오른쪽 위 아이콘으로 접습니다."><LegendDemo /></Try>,
  node_customer_widget: () => <Try hint="칩을 누르면 위젯이 펼쳐집니다. 좌우 화살표로 카드를 넘겨 보세요."><WidgetDemo /></Try>,
};
