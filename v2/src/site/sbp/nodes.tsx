// 노드형 화면 부품: 노드 · 컨트롤 바 · 액션바 · 범례 · 서랍형 위젯 · 캔버스 (상태 그림 previews/node.tsx와 동작 예시 demos/node.tsx가 같이 쓴다).
// 값은 Figma Block List 마스터(#b-ps-node · #TB-ps-canvasControlBar · #b-ps-actionBar · #b-ps-legend · #b-ps-custWidget · #b-ps-canvas)의 크기 · 여백 · 둥글기를 DS 토큰으로 옮긴 것이다.
// 버튼 · 단계 표시 · 배율 · 선택은 DS 컴포넌트를 그대로 쓴다.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { Button, Divider, Icon, NumberField, Steps, StepsItem, tok } from '../../ds';
import { textStyle } from '../../ds/shared';
import { DataItem, Row, Stack, Text } from './kit';

export type NodeStatus = 'wait' | 'doing' | 'edit' | 'done' | 'fail';
/** 상태 이름과 색: 범례 · 노드 테두리에 똑같이 쓴다 */
export const NODE_STATUS: Record<NodeStatus, { name: string; dot: string; border: string }> = {
  wait: { name: '대기', dot: 'color-bg-neutral-stronger-default', border: 'color-border-neutral-stronger' },
  doing: { name: '진행중', dot: 'color-bg-brand-strongest-default', border: 'color-border-brand-strong-default' },
  edit: { name: '편집중', dot: 'color-bg-warning-strongest', border: 'color-border-warning-strong' },
  done: { name: '완료', dot: 'color-bg-success-stronger', border: 'color-bg-success-stronger' },
  fail: { name: '불가', dot: 'color-bg-danger-stronger', border: 'color-border-danger-strong' },
};
/** 번호 붙이기 (상태 그림만). 동작 예시는 그대로 그린다 */
export type Num = (k: string, el: ReactNode) => ReactNode;
const plain: Num = (_, el) => el;
const Title = ({ children }: { children: ReactNode }) => <span style={{ ...textStyle('label-16-700'), color: tok('color-fg-neutral-strong-default') }}>{children}</span>;
/** 캔버스 위에 뜨는 판 (컨트롤 바 · 액션바 · 범례 · 위젯 칩 공통) */
const floating: CSSProperties = { background: tok('color-bg-base'), boxShadow: tok('shadow-small'), boxSizing: 'border-box' };
export const NODE_WIDTH = `calc(${tok('size-340')} + ${tok('size-10')})`;

/** 노드 (#b-ps-node): 폭 350 · 둥글기 16 · 여백 20. 제목 → 내용 → 버튼(같은 폭 두 개, 높이 40). actions를 비우면 버튼 영역을 숨긴다(처리 중) */
export function NodeCard({ title, status = 'doing', children, actions, n = plain, k = '', style }: { title: string; status?: NodeStatus; children?: ReactNode; actions?: ReactNode; n?: Num; k?: string; style?: CSSProperties }) {
  const st = NODE_STATUS[status];
  return (
    <section
      aria-label={`${title} · ${st.name}`}
      data-node={status}
      style={{ width: NODE_WIDTH, flexShrink: 0, boxSizing: 'border-box', border: `${tok(status === 'wait' ? 'border-width-1' : 'border-width-2')} solid ${tok(st.border)}`, borderRadius: tok('radius-16'), background: tok('color-bg-base'), ...style }}
    >
      <div style={{ padding: `${tok('space-16')} ${tok('space-20')} 0` }}>{n(`${k}-1`, <div><Title>{title}</Title></div>)}</div>
      <div style={{ padding: tok('space-20') }}>{n(`${k}-2`, <div style={{ minWidth: 0 }}>{children}</div>)}</div>
      {actions ? <div style={{ padding: `0 ${tok('space-20')} ${tok('space-20')}` }}>{n(`${k}-3`, <div style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: 'minmax(0, 1fr)', gap: tok('space-20') }}>{actions}</div>)}</div> : null}
    </section>
  );
}

/** 노드 안 선택 카드 한 장 (한 번 눌러 고른다) */
export function PickCard({ on, title, desc, price, disabled, onClick }: { on?: boolean; title: string; desc: string; price: string; disabled?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={!!on}
      disabled={disabled}
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: tok('space-12'), width: '100%', margin: 0, textAlign: 'left', font: 'inherit', cursor: disabled ? 'default' : 'pointer',
        padding: `${tok('space-12')} ${tok('space-16')}`, borderRadius: tok('radius-8'), border: `${tok('border-width-1')} solid ${tok(on ? 'color-border-brand-strong-default' : 'color-border-neutral-muted')}`, background: tok(on ? 'color-bg-brand-faint-default' : 'color-bg-base'),
      }}
    >
      <Stack gap={2} style={{ flex: '1 1 0' }}>
        <Text size={14} weight={600} tone={on ? 'brand' : 'strong'}>{title}</Text>
        <Text size={12} tone="muted">{desc}</Text>
      </Stack>
      <Text size={14} weight={600} style={{ whiteSpace: 'nowrap' }}>{price}</Text>
    </button>
  );
}

/** 보기 모드: all = [전체보기](모든 노드 조망) · focus = [처리중](처리할 노드에 포커스) */
export type ViewMode = 'all' | 'focus';
/** 배율(%): Figma 마스터는 기본 100%만 정한다. 단계 · 최소 · 최대는 TBD라 직접 해보기용으로 10% 단위 · 50~200%로 둔다 */
export const ZOOM = { base: 100, min: 50, max: 200, step: 10 };
export interface ControlBarProps {
  /** 지금 단계 (1부터, Figma current) */
  current?: number;
  /** 단계 수 (Figma total '/8') */
  total?: number;
  mode?: ViewMode;
  onModeChange?: (mode: ViewMode) => void;
  /** 배율 % (Figma zoom '100%') */
  zoom?: number;
  onZoomChange?: (zoom: number) => void;
  /** [100%]을 누름 (기본 배율로 되돌린 뒤 지금 노드에 다시 포커스할 때) */
  onZoomReset?: () => void;
  /** Figma showMode: 모드 버튼 묶음 */
  showMode?: boolean;
  /** Figma showZoom: 구분선 · 배율 · [100%] */
  showZoom?: boolean;
  n?: Num;
  k?: string;
}
/**
 * 컨트롤 바 (#TB-ps-canvasControlBar · 목록 줄 이름 #b-ps-hud · 제목 글 #b-ps-canvasControlBar): 613×46 알약(둥글기 full · 흰 바탕 · neutral muted 테두리 · 그림자), 한 줄 간격 12 · 여백 8 · 12.
 * 왼쪽부터 모드 [전체보기] · [처리중](DS Button square · base · small, 지금 모드는 pressed) → 단계 표시(DS Steps, 번호 원만 간격 8 · Figma TC-StepperH) → 진행 수 '3/8'
 * → 세로 구분선(DS Divider) → 배율(DS NumberField small, − 100% +) · [100%](DS Button small). mode · zoom은 넘기면 그대로 쓰고, 비우면 안에서 들고 있는다.
 */
export function ControlBar({ current = 3, total = 8, mode, onModeChange, zoom, onZoomChange, onZoomReset, showMode = true, showZoom = true, n = plain, k = '' }: ControlBarProps) {
  const [ownMode, setOwnMode] = useState<ViewMode>('focus');
  const [ownZoom, setOwnZoom] = useState(ZOOM.base);
  const view = mode ?? ownMode;
  const z = zoom ?? ownZoom;
  const pick = (v: ViewMode) => {
    setOwnMode(v);
    onModeChange?.(v);
  };
  // 전체보기에서 배율을 바꾸면 처리중으로 돌아간다 (디스크립션 1-4 · AI 판단)
  const scale = (v: number) => {
    if (view === 'all') pick('focus');
    setOwnZoom(v);
    onZoomChange?.(v);
  };
  const modeButton = (v: ViewMode, label: string) => <Button type="square" appearance="base" size="small" label={label} state={view === v ? 'pressed' : undefined} aria-pressed={view === v} onClick={() => pick(v)} />;
  return (
    <div
      role="group"
      aria-label="캔버스 컨트롤"
      style={{ ...floating, display: 'inline-flex', alignItems: 'center', gap: tok('space-12'), padding: `${tok('space-8')} ${tok('space-12')}`, border: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`, borderRadius: tok('radius-full'), whiteSpace: 'nowrap' }}
    >
      {/* 두 버튼 사이 Figma 5 → 가까운 간격 토큰 4 */}
      {showMode ? n(`${k}-1`, <div role="group" aria-label="보기 모드" style={{ display: 'flex', alignItems: 'center', gap: tok('space-4') }}>{modeButton('all', '전체보기')}{modeButton('focus', '처리중')}</div>) : null}
      {n(
        `${k}-2`,
        <Steps aria-label="진행 단계" style={{ gap: tok('space-8') }}>
          {Array.from({ length: total }, (_, i) => <StepsItem key={i} number={i + 1} status={i + 1 < current ? 'completed' : i + 1 === current ? 'current' : 'upcoming'} showConnector={false} />)}
        </Steps>,
      )}
      {/* 진행 수: Figma 지금 단계 12/700 · strongest → 글자 스타일 토큰이 12-600까지라 label-12-600, '/총 단계' 12/400 · faint */}
      {n(
        `${k}-3`,
        <span style={{ display: 'inline-flex', alignItems: 'baseline' }}>
          <span style={{ ...textStyle('label-12-600'), color: tok('color-fg-neutral-strongest') }}>{current}</span>
          <span style={{ ...textStyle('label-12-400'), color: tok('color-fg-neutral-faint') }}>/{total}</span>
        </span>,
      )}
      {showZoom ? <Divider direction="vertical" length={tok('size-20')} /> : null}
      {showZoom ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-6') }}>
          {n(`${k}-4`, <div style={{ display: 'flex' }}><NumberField size="small" aria-label="배율" value={z} min={ZOOM.min} max={ZOOM.max} step={ZOOM.step} suffix="%" onChange={scale} /></div>)}
          {n(
            `${k}-5`,
            <div style={{ display: 'flex' }}>
              <Button type="square" appearance="base" size="small" label={`${ZOOM.base}%`} aria-label={`기본 배율 ${ZOOM.base}%로`} onClick={() => { scale(ZOOM.base); onZoomReset?.(); }} />
            </div>,
          )}
        </div>
      ) : null}
    </div>
  );
}

/** 액션바 (#b-ps-actionBar): 폭 700 · 여백 16 · 20 · 둥글기 12. 왼쪽 단계 안내, 오른쪽 버튼(높이 48) */
export function ActionBar({ title, desc, actions, n = plain, k = '', style }: { title: string; desc: string; actions?: ReactNode; n?: Num; k?: string; style?: CSSProperties }) {
  return (
    <div role="group" aria-label="진행" style={{ ...floating, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: tok('space-12'), width: `calc(${tok('size-720')} - ${tok('size-20')})`, maxWidth: '100%', padding: `${tok('space-16')} ${tok('space-20')}`, borderRadius: tok('radius-12'), ...style }}>
      {n(`${k}-1`, <div><Stack gap={4}><Title>{title}</Title><Text size={14} tone="muted">{desc}</Text></Stack></div>)}
      {actions ? n(`${k}-2`, <div><Row gap={8} style={{ flexShrink: 0 }}>{actions}</Row></div>) : null}
    </div>
  );
}

/** 범례 (#b-ps-legend): off = 40 원형 버튼 · on = 상태 다섯 줄 */
export function Legend({ open, onToggle, n = plain, k = '' }: { open: boolean; onToggle?: () => void; n?: Num; k?: string }) {
  if (!open)
    return n(
      `${k}-1`,
      <button type="button" aria-label="범례 펼치기" aria-expanded={false} onClick={onToggle} style={{ ...floating, display: 'flex', alignItems: 'center', justifyContent: 'center', width: tok('size-40'), height: tok('size-40'), margin: 0, padding: 0, border: 0, borderRadius: tok('radius-full'), cursor: 'pointer' }}>
        <Icon name="line/info" size={tok('size-20')} color={tok('color-fg-neutral-faint')} />
      </button>,
    );
  return (
    <div style={{ ...floating, display: 'inline-flex', alignItems: 'flex-start', gap: tok('space-12'), padding: tok('space-12'), borderRadius: tok('radius-12') }}>
      {n(
        `${k}-2`,
        <ul aria-label="노드 상태" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-4'), margin: 0, padding: 0, listStyle: 'none' }}>
          {Object.values(NODE_STATUS).map((s) => (
            <li key={s.name} style={{ display: 'flex', alignItems: 'center', gap: tok('space-4') }}>
              <span style={{ width: tok('size-8'), height: tok('size-8'), borderRadius: tok('radius-full'), background: tok(s.dot) }} />
              <Text size={12} weight={500}>{s.name}</Text>
            </li>
          ))}
        </ul>,
      )}
      {n(`${k}-3`, <Button type="iconPlain" size="small" icon="line/zoom-in" aria-label="범례 접기" aria-expanded onClick={onToggle} style={{ margin: `calc(-1 * ${tok('space-6')})` }} />)}
    </div>
  );
}

/** 서랍형 위젯에 담는 고객 관련정보 */
export const WIDGETS: [string, [string, string][]][] = [
  ['고객정보', [['고객명', '홍길동'], ['생년월일', '1988.03.12'], ['고객등급', 'VIP']]],
  ['이용 서비스', [['회선번호', '010-1234-5678'], ['요금제', '5G 스탠다드'], ['개통일', '2024.05.20']]],
  ['납부', [['납부방법', '카드 자동이체'], ['당월 요금', '75,000원'], ['미납', '없음']]],
  ['약정', [['약정기간', '24개월'], ['만료일', '2026.05.19'], ['위약금', '32,000원']]],
  ['단말', [['모델', 'Galaxy S24'], ['할부 잔여', '8개월'], ['잔여 할부금', '312,000원']]],
  ['결합', [['결합상품', '가족결합'], ['결합 회선', '3회선'], ['할인', '11,000원']]],
];
/** 위젯 칩 (#b-ps-custWidget): 높이 68 · 좌우 32. 왼쪽 표시는 Figma의 그라데이션 원 대신 DS 아이콘을 쓴다(DS에 없는 그림) */
export function WidgetChip({ open, onToggle, n = plain, k = '' }: { open?: boolean; onToggle?: () => void; n?: Num; k?: string }) {
  return (
    <button type="button" aria-expanded={!!open} onClick={onToggle} style={{ ...floating, display: 'inline-flex', alignItems: 'center', gap: tok('space-16'), height: `calc(${tok('size-64')} + ${tok('size-4')})`, margin: 0, border: 0, font: 'inherit', padding: `0 ${tok('space-32')}`, borderRadius: tok('radius-full'), cursor: 'pointer' }}>
      {n(`${k}-1`, <span style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}><Icon name="filled/ai" size={tok('size-22')} color={tok('color-fg-brand-strong-default')} /><Title>고객 관련정보 {WIDGETS.length}개</Title></span>)}
      {n(
        `${k}-2`,
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: tok('size-22'), height: tok('size-22'), borderRadius: tok('radius-full'), background: tok('color-bg-neutral-strong') }}>
          <Icon name={open ? 'line/chevron-down' : 'line/chevron-up'} size={tok('size-14')} color={tok('color-fg-neutral-strong-default')} />
        </span>,
      )}
    </button>
  );
}
/** 펼친 위젯 줄: 고정폭 카드가 가로로 놓이고 좌우 화살표로 넘긴다 */
export function WidgetTray({ n = plain, k = '' }: { n?: Num; k?: string }) {
  const [at, setAt] = useState(0);
  const step = `calc(${tok('size-274')} + ${tok('space-12')})`;
  const last = WIDGETS.length - 3;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-12'), minWidth: 0 }}>
      {n(`${k}-4`, <Button type="icon" appearance="base" size="medium" icon="line/chevron-left" aria-label="이전 위젯" disabled={at === 0} onClick={() => setAt(at - 1)} />)}
      {n(
        `${k}-3`,
        <div style={{ flex: '1 1 0', minWidth: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', gap: tok('space-12'), transform: `translateX(calc(-${at} * ${step}))`, transition: 'transform .2s' }}>
            {WIDGETS.map(([t, rows]) => (
              <Stack key={t} gap={8} style={{ flex: `0 0 ${tok('size-274')}`, boxSizing: 'border-box', padding: tok('space-16'), border: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`, borderRadius: tok('radius-12'), background: tok('color-bg-base') }}>
                <Text size={14} weight={600}>{t}</Text>
                {rows.map(([a, b]) => <DataItem key={a} k={a} v={b} />)}
              </Stack>
            ))}
          </div>
        </div>,
      )}
      {n(`${k}-5`, <Button type="icon" appearance="base" size="medium" icon="line/chevron-right" aria-label="다음 위젯" disabled={at >= last} onClick={() => setAt(at + 1)} />)}
    </div>
  );
}

/**
 * 캔버스 (#b-ps-canvas): 점 무늬 바탕 위에 노드를 진행 순서대로 잇는다. at번째 노드를 가로 가운데에 두고(fit이 바뀌어도 다시 가운데로),
 * pan이면 빈 곳(노드 · 고정 부품 밖)을 끌어서 옮긴다 — 컨트롤 바에 손 도구 버튼이 없어 UX 가이드의 '빈 캔버스에서 바로 끌기'를 따른다.
 * bar · action · legend · widget은 캔버스에 고정(위 가운데 · 아래 가운데 · 아래 왼쪽 · 아래 오른쪽). tray는 캔버스 아래에서 높이를 나눠 쓴다.
 */
export function Canvas({ nodes, at, zoom = 1, pan, fit = 0, bar, action, legend, widget, tray, n = plain }: { nodes: ReactNode[]; at: number | 'all'; zoom?: number; pan?: boolean; fit?: number; bar?: ReactNode; action?: ReactNode; legend?: ReactNode; widget?: ReactNode; tray?: ReactNode; n?: Num }) {
  const view = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0, z: zoom });
  useLayoutEffect(() => {
    const v = view.current;
    const w = world.current;
    if (!v || !w) return;
    const place = () => {
      const top = 84;
      const bottom = 112;
      const z = at === 'all' ? Math.min(1, (v.clientWidth - 48) / w.offsetWidth, (v.clientHeight - top - bottom) / w.offsetHeight) : zoom;
      const el = at === 'all' ? null : (w.children[at * 2] as HTMLElement | undefined);
      const cx = el ? el.offsetLeft + el.offsetWidth / 2 : w.offsetWidth / 2;
      setPos({ x: v.clientWidth / 2 - cx * z, y: top, z });
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(v);
    ro.observe(w);
    return () => ro.disconnect();
  }, [at, zoom, fit]);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    // 노드 · 고정 부품 위에서 누르면 그 부품의 동작(버튼 · 선택)을 그대로 둔다
    if (!pan || (e.target as Element).closest('[data-node], [data-pin]')) return;
    drag.current = { x: e.clientX, y: e.clientY };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    setPos((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
  };
  const up = () => {
    drag.current = null;
    setDragging(false);
  };
  const plainCursor: CSSProperties | undefined = pan ? { cursor: 'auto' } : undefined;
  const pin = (s: CSSProperties, el: ReactNode) => (el ? <div data-pin="" style={{ position: 'absolute', maxWidth: '100%', ...plainCursor, ...s }}>{el}</div> : null);
  const mid: CSSProperties = { left: '50%', transform: 'translateX(-50%)' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), height: `calc(${tok('size-82')} * 8)`, minWidth: 0 }}>
      <div
        ref={view}
        data-demo="canvas"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={{ position: 'relative', flex: '1 1 0', minHeight: 0, overflow: 'hidden', borderRadius: tok('radius-16'), background: tok('color-bg-neutral-strong'), backgroundImage: `radial-gradient(${tok('color-border-neutral-strong')} ${tok('border-width-1')}, transparent ${tok('border-width-1')})`, backgroundSize: `${tok('size-20')} ${tok('size-20')}`, cursor: pan ? (dragging ? 'grabbing' : 'grab') : undefined, touchAction: pan ? 'none' : undefined }}
      >
        {
          <div ref={world} style={{ position: 'absolute', left: 0, top: 0, display: 'flex', alignItems: 'flex-start', transformOrigin: '0 0', transform: `translate(${pos.x}px, ${pos.y}px) scale(${pos.z})`, transition: dragging ? undefined : 'transform .25s' }}>
            {nodes.flatMap((el, i) => [
              i ? <span key={`l${i}`} aria-hidden="true" style={{ flexShrink: 0, width: tok('size-48'), marginTop: tok('size-28'), borderTop: `${tok('border-width-2')} solid ${tok('color-border-neutral-stronger')}` }} /> : null,
              <div key={i} style={plainCursor}>{i === at ? n('1-1', <div>{el}</div>) : el}</div>,
            ]).filter(Boolean)}
          </div>
        }
        {pin({ top: tok('space-16'), ...mid }, bar ? n('1-2', <div>{bar}</div>) : null)}
        {pin({ bottom: tok('space-16'), left: tok('space-16') }, legend ? n('1-3', <div>{legend}</div>) : null)}
        {pin({ bottom: tok('space-16'), ...mid }, action ? n('1-4', <div>{action}</div>) : null)}
        {pin({ bottom: tok('space-16'), right: tok('space-16') }, widget ? n('1-5', <div>{widget}</div>) : null)}
      </div>
      {tray}
    </div>
  );
}
