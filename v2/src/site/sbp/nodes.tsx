// 노드형 화면 부품: 노드 · 컨트롤 바 · 액션바 · 범례 · 서랍형 위젯 · 캔버스 (상태 그림 previews/node.tsx와 동작 예시 demos/node.tsx가 같이 쓴다).
// 값은 Figma Block List 마스터(#b-ps-node · #b-ps-canvasControlBar · #b-ps-actionBar · #b-ps-legend · #b-ps-custWidget · #b-ps-canvas)의 크기 · 여백 · 둥글기를 DS 토큰으로 옮긴 것이다.
// 버튼 · 단계 표시 · 배율 · 선택은 DS 컴포넌트를 그대로 쓴다.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { Button, Icon, Toolbar, tok } from '../../ds';
import type { ToolbarProps } from '../../ds';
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

/** 컨트롤 바 (#b-ps-canvasControlBar) = DS Toolbar. 배율 선택지는 Figma 마스터의 네 가지 */
export const ZOOMS = ['0%', '100%', '150%', '200%'];
export const ControlBar = (p: ToolbarProps) => <Toolbar title="요금제 변경" zoomOptions={ZOOMS} {...p} />;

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
 * 캔버스 (#b-ps-canvas): 점 무늬 바탕 위에 노드를 진행 순서대로 잇는다. at번째 노드를 가로 가운데에 두고, pan이면 끌어서 옮긴다.
 * bar · action · legend · widget은 캔버스에 고정(위 가운데 · 아래 가운데 · 아래 왼쪽 · 아래 오른쪽). tray는 캔버스 아래에서 높이를 나눠 쓴다.
 */
export function Canvas({ nodes, at, zoom = 1, pan, bar, action, legend, widget, tray, n = plain }: { nodes: ReactNode[]; at: number | 'all'; zoom?: number; pan?: boolean; bar?: ReactNode; action?: ReactNode; legend?: ReactNode; widget?: ReactNode; tray?: ReactNode; n?: Num }) {
  const view = useRef<HTMLDivElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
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
  }, [at, zoom]);
  const move = (e: PointerEvent) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    drag.current = { x: e.clientX, y: e.clientY };
    setPos((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
  };
  const pin = (s: CSSProperties, el: ReactNode) => (el ? <div style={{ position: 'absolute', maxWidth: '100%', ...s }}>{el}</div> : null);
  const mid: CSSProperties = { left: '50%', transform: 'translateX(-50%)' };
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), height: `calc(${tok('size-82')} * 8)`, minWidth: 0 }}>
      <div
        ref={view}
        data-demo="canvas"
        onPointerDown={(e) => { if (pan) { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); } }}
        onPointerMove={move}
        onPointerUp={() => { drag.current = null; }}
        style={{ position: 'relative', flex: '1 1 0', minHeight: 0, overflow: 'hidden', borderRadius: tok('radius-16'), background: tok('color-bg-neutral-strong'), backgroundImage: `radial-gradient(${tok('color-border-neutral-strong')} ${tok('border-width-1')}, transparent ${tok('border-width-1')})`, backgroundSize: `${tok('size-20')} ${tok('size-20')}`, cursor: pan ? 'grab' : undefined, touchAction: pan ? 'none' : undefined }}
      >
        {
          <div ref={world} style={{ position: 'absolute', left: 0, top: 0, display: 'flex', alignItems: 'flex-start', transformOrigin: '0 0', transform: `translate(${pos.x}px, ${pos.y}px) scale(${pos.z})`, transition: pan ? undefined : 'transform .25s', pointerEvents: pan ? 'none' : undefined }}>
            {nodes.flatMap((el, i) => [
              i ? <span key={`l${i}`} aria-hidden="true" style={{ flexShrink: 0, width: tok('size-48'), marginTop: tok('size-28'), borderTop: `${tok('border-width-2')} solid ${tok('color-border-neutral-stronger')}` }} /> : null,
              <div key={i}>{i === at ? n('1-1', <div>{el}</div>) : el}</div>,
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
