// Toolbar: 단계 진행 정보(제목 · Steps · 단계 수)와 보기 도구(배율 선택 · 전체뷰 버튼 · 이동 토글)를 한 막대에 둔다.
// Figma: BSS DS Library v2.0.1 ❖ Toolbar (title · currentStep · totalSteps,
//   안: Steps · Divider · Select(medium) · Button(square base medium) · _Item/Toolbar/ToggleButton)
import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { Button } from './Button';
import { Divider } from './Divider';
import { Steps } from './Steps';
import { FocusRing, Icon, motion, textStyle, tok, tokState, useInteraction, ds } from '../shared';

export interface ToolbarProps {
  title?: string;
  /** 지금 단계 (Steps와 단계 수에 함께 쓰인다) */
  currentStep?: string;
  totalSteps?: string;
  /** 배율 선택 */
  zoom?: string;
  defaultZoom?: string;
  zoomOptions?: string[];
  onZoomChange?: (value: string) => void;
  /** 가운데 버튼 글 */
  viewLabel?: string;
  onViewClick?: () => void;
  /** 이동(손) 토글 */
  panMode?: boolean;
  defaultPanMode?: boolean;
  onPanModeChange?: (on: boolean) => void;
  className?: string;
  style?: CSSProperties;
}

const ZOOMS = ['50%', '75%', '100%', '110%', '125%', '150%', '200%'];

/** Figma Select (size medium) 한 칸: 보이는 칸은 Figma 모양 그대로, 실제 선택은 위에 겹친 투명한 <select>가 받는다 */
function ZoomSelect({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) {
  const it = useInteraction();
  const look = it.focused ? 'focus' : it.hover ? 'hover' : 'default';
  const id = useId();
  return (
    <span data-part="select" {...it.pointer} style={{ position: 'relative', display: 'flex', flexShrink: 0, width: 120 /* Figma 예시 너비 (레이아웃) */ }}>
      <span
        data-part="selectBox"
        style={{
          flex: '1 1 0',
          minWidth: 0,
          display: 'flex',
          alignItems: 'center',
          gap: tok('select-space-gap'),
          height: tok('select-medium-size-height'),
          padding: `0 ${tok('select-medium-space-padding-end')} 0 ${tok('select-medium-space-padding-start')}`,
          borderRadius: tok('select-radius'),
          background: tokState('field-color-bg', look),
          boxShadow: `inset 0 0 0 ${tok('select-border-width')} ${tokState('field-color-border', look)}`,
          transition: motion('state', 'background-color'),
        }}
      >
        <span style={{ ...textStyle('label-15-400'), flex: '1 1 0', minWidth: 0, color: tok('field-color-fg-default'), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</span>
        <Icon name="line/chevron-down" size={tok('select-medium-icon-size')} color={tok('button-icon-only-plain-color-fg-default')} />
      </span>
      <select id={id} aria-label="배율" value={value} onChange={(e) => onChange(e.target.value)} {...it.focus} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', margin: 0, opacity: 0, cursor: 'pointer', ...textStyle('label-15-400') }}>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      {it.focusVisible ? <FocusRing radius={tok('select-medium-focus-ring-radius')} /> : null}
    </span>
  );
}

/** Figma _Item/Toolbar/ToggleButton: 켜고 끄는 아이콘 버튼 */
function ToggleButton({ pressed, onChange, label, icon }: { pressed: boolean; onChange: (on: boolean) => void; label: string; icon: string }) {
  const it = useInteraction();
  const look = it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const pre = pressed ? 'toggle-button-selected-color' : 'toggle-button-color';
  return (
    <button
      type="button"
      data-part="toggleButton"
      aria-pressed={pressed}
      aria-label={label}
      onClick={() => onChange(!pressed)}
      {...it.pointer}
      {...it.focus}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        width: tok('toggle-button-size'),
        height: tok('toggle-button-size'),
        margin: 0,
        padding: 0,
        border: 0,
        outline: 'none',
        borderRadius: tok('toggle-button-radius'),
        background: tokState(`${pre}-bg`, look),
        boxShadow: `inset 0 0 0 ${tok('toggle-button-border-width')} ${tokState(`${pre}-border`, look)}`,
        color: tokState(`${pre}-fg`, look),
        cursor: 'pointer',
        transition: motion('state', 'background-color', 'color', 'box-shadow'),
      }}
    >
      <Icon name={icon} size={tok('toggle-button-icon-size')} />
      {it.focusVisible ? <FocusRing radius={tok('toggle-button-focus-ring-radius')} /> : null}
    </button>
  );
}

export const Toolbar = ds<HTMLDivElement, ToolbarProps>(function Toolbar({ title = 'Title', currentStep = '2', totalSteps = '8', zoom, defaultZoom = '110%', zoomOptions = ZOOMS, onZoomChange, viewLabel = '전체뷰', onViewClick, panMode, defaultPanMode = false, onPanModeChange, className, style }: ToolbarProps, ref) {
  const [innerZoom, setInnerZoom] = useState(defaultZoom);
  const [innerPan, setInnerPan] = useState(defaultPanMode);
  const z = zoom ?? innerZoom;
  const pan = panMode ?? innerPan;
  const count = (n: string): CSSProperties => ({ ...textStyle('label-14-500'), fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', color: tok(n) });
  return (
    <div ref={ref}
      role="toolbar"
      aria-label={title}
      data-part="toolbar"
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: tok('toolbar-space-gap'),
        padding: `${tok('toolbar-space-padding-y')} ${tok('toolbar-space-padding-x')}`,
        borderRadius: tok('toolbar-radius'),
        background: tok('toolbar-color-bg-default'),
        boxShadow: tok('toolbar-shadow'),
        ...style,
      }}
    >
      <div data-part="leadingGroup" style={{ display: 'flex', alignItems: 'center', gap: tok('toolbar-space-gap') }}>
        <div data-part="stepInfo" style={{ display: 'flex', alignItems: 'center', gap: tok('toolbar-title-space-gap') }}>
          <span data-part="title" style={{ ...textStyle('label-14-600'), color: tok('toolbar-title-color-fg-default'), whiteSpace: 'nowrap' }}>{title}</span>
          <Steps total={Number(totalSteps) || 1} current={Number(currentStep) || 1} />
          <span data-part="stepCount" aria-label={`${totalSteps}단계 중 ${currentStep}단계`} style={{ display: 'flex', alignItems: 'center' }}>
            <span aria-hidden="true" style={count('toolbar-current-count-color-fg-default')}>{currentStep}</span>
            <span aria-hidden="true" style={{ ...textStyle('label-14-500'), color: tok('toolbar-separator-color-fg-default') }}>/</span>
            <span aria-hidden="true" style={count('toolbar-count-color-fg-default')}>{totalSteps}</span>
          </span>
        </div>
        <Divider direction="vertical" length={tok('font-label-14-600-line-height')} />
      </div>
      <div data-part="trailing" style={{ display: 'flex', alignItems: 'center', gap: tok('toolbar-group-space-gap') }}>
        <ZoomSelect
          value={z}
          options={zoomOptions.includes(z) ? zoomOptions : [z, ...zoomOptions]}
          onChange={(v) => {
            if (zoom === undefined) setInnerZoom(v);
            onZoomChange?.(v);
          }}
        />
        <Button type="square" appearance="base" size="medium" label={viewLabel} onClick={onViewClick} data-part="viewButton" />
        <ToggleButton
          label="화면 이동"
          icon="line/hand-grab"
          pressed={pan}
          onChange={(on) => {
            if (panMode === undefined) setInnerPan(on);
            onPanModeChange?.(on);
          }}
        />
      </div>
    </div>
  );
});

Toolbar.meta = { texts: { title: 'Title', currentStep: '2', totalSteps: '8' } };
