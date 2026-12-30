// CheckboxCard: 여러 개를 고를 수 있는 카드형 선택 항목 (예: 부가서비스 복수 선택). 왼쪽 Checkbox + 제목 · 보조 텍스트 + 오른쪽 값.
// Figma: BSS DS Library ❖ Checkbox › CheckboxCard (20746:686) · selection 2(unchecked · checked) × state 4(default · hover · pressed · disabled),
//        title · description · value · showDescription · showValue(기본 켬) · showFocus
// 짜임(Figma 레이어 이름): 카드(가로, 사이 space/8 · 안쪽 space/16 · 모서리 radius/12 · 최소 높이 70) › Checkbox(medium, 라벨 없음) · content(가로 Fill, 사이 space/8) › textGroup(세로 Fill, 사이 space/2) › title · description, value
//        체크 칸은 DS Checkbox를 그대로 쓰고 카드의 selection · state를 따라간다. 카드 테두리는 안쪽 선(checked면 강조색 1.5, 아니면 1), FocusRing은 카드 밖 2 · 모서리 12 + 2.
//        Figma는 카드 면 · 선 · 글자색을 의미 토큰이 아닌 Primitive 변수(color/white · color/tBlue/* · color/gray/*)에 연결했다 → 같은 이름의 토큰을 쓴다.
//        제목(13 · 600) · 값(13 · 700)은 Figma 글자 스타일이 없고 Primitive 글자 변수(font/size/13 · font/weight/* · font/lineHeight/20 · font/letterSpacing/minus0p2)에 연결돼 있다
//        → 같은 값을 가진 글자 스타일 label-13-500에 굵기만 같은 이름의 토큰(font-weight-600 · 700)으로 바꿔 쓴다.
// 동작: 실제 컨트롤은 안의 Checkbox(<input type="checkbox">)다. 카드 어디를 눌러도 켜고 끄며(체크 칸을 직접 누르면 체크박스가 처리), Tab은 카드마다 한 번 · Space로 켜고 끈다.
//        화면 읽기 이름은 제목, 보조 텍스트 · 값은 설명(aria-describedby)으로 읽는다. 키보드 포커스는 체크 칸이 아니라 카드 둘레에 링을 그린다.
// 너비: 화면에서는 Fill(놓인 칸 너비)로 쓴다(Figma 설명). 그래서 기본 너비를 두지 않고, 포털 예시만 Figma 크기(360, size-360)로 그린다(meta.samples).
import { useId, useRef, useState } from 'react';
import type { FocusEvent, InputHTMLAttributes, MouseEvent } from 'react';
import { FocusRing, motion, textStyle, tok, useInteraction, ds, useMergedRef } from '../shared';
import { Checkbox } from './Checkbox';

export type CheckboxCardSelection = 'unchecked' | 'checked';

export interface CheckboxCardProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'checked' | 'defaultChecked' | 'value' | 'title'> {
  /** 선택 상태. 주면 제어 컴포넌트 (onSelectionChange로 새 값을 받는다) */
  selection?: 'unchecked' | 'checked';
  defaultSelection?: CheckboxCardSelection;
  onSelectionChange?: (selection: CheckboxCardSelection) => void;
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 두면 포인터가 hover · pressed를 그린다 */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  /** 제목 (화면 읽기 이름) */
  title?: string;
  /** 보조 텍스트 (제목 아래) */
  description?: string;
  /** 오른쪽 값 글 (예: 월 이용료). 폼으로 보내는 값이 아니라 보이는 글이다 (폼 값은 formValue) */
  value?: string;
  /** 폼으로 보내는 값 (안 체크박스의 <input value>). Figma value가 보이는 글이라 이름을 따로 둔다 */
  formValue?: string;
  showDescription?: boolean;
  showValue?: boolean;
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
}

/** 카드 면 · 선 · 글자색 (Figma Primitive 변수 그대로) */
const BG = {
  checked: { default: 'color-white', hover: 'color-t-blue-50', pressed: 'color-t-blue-80', disabled: 'color-white' },
  unchecked: { default: 'color-white', hover: 'color-gray-50', pressed: 'color-gray-80', disabled: 'color-white' },
} as const;
const TITLE = { ...textStyle('label-13-500'), fontWeight: tok('font-weight-600') as unknown as number };
const VALUE = { ...textStyle('label-13-500'), fontWeight: tok('font-weight-700') as unknown as number };
const DESC = textStyle('label-12-400');
/** Figma 최소 높이 70 = 안쪽 위아래 + 제목 · 보조 텍스트 두 줄 (보조 텍스트를 숨겨도 높이를 지킨다) */
const MIN_H = `calc(2 * ${tok('space-16')} + ${tok('font-label-13-500-line-height')} + ${tok('space-2')} + ${tok('font-label-12-400-line-height')})`;

export const CheckboxCard = ds<HTMLInputElement, CheckboxCardProps>(function CheckboxCard({ selection, defaultSelection = 'unchecked', onSelectionChange, state, title = 'Title', description = 'Description', value = 'Value', showDescription = true, showValue = true, showFocus = false, formValue, disabled, className, style, onFocus, onBlur, ...input }: CheckboxCardProps, ref) {
  const [inner, setInner] = useState<CheckboxCardSelection>(defaultSelection);
  const sel = selection ?? inner;
  const it = useInteraction();
  const [ring, setRing] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const refs = useMergedRef(box, ref);
  const auto = useId();
  const off = !!disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const on = sel === 'checked';
  const ink = off ? tok('color-gray-400') : tok('color-gray-900');
  const descId = `${auto}-description`;
  const valueId = `${auto}-value`;
  const described = [input['aria-describedby'], showDescription ? descId : '', showValue ? valueId : ''].filter(Boolean).join(' ') || undefined;
  // 카드 빈 곳을 누르면 안의 체크박스를 누른 것과 같게 (체크 칸 · 체크박스 라벨 안을 누르면 체크박스가 스스로 처리하므로 건너뜀)
  const onCardClick = (e: MouseEvent<HTMLDivElement>) => {
    const own = (e.target as HTMLElement).closest('label');
    if (off || (own && e.currentTarget.contains(own))) return;
    // 네이티브 라벨처럼 체크박스로 포커스도 옮긴다. 마우스로 누른 것이라 카드 링은 그리지 않는다
    // (스크립트로 옮긴 포커스는 바로 앞 포커스가 키보드였으면 :focus-visible로 잡혀 onFocus가 링을 켜므로 다시 끈다)
    box.current?.focus({ preventScroll: true });
    setRing(false);
    box.current?.click();
  };
  return (
    <div
      data-part="root"
      className={className}
      data-selection={sel}
      {...it.pointer}
      onClick={onCardClick}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        gap: tok('space-8'),
        boxSizing: 'border-box',
        minHeight: MIN_H,
        padding: tok('space-16'),
        borderRadius: tok('radius-12'),
        background: tok(BG[sel][look]),
        // 테두리는 안쪽 선 (Figma strokeAlign INSIDE): checked는 강조색 1.5, unchecked · disabled는 회색 1
        boxShadow: `inset 0 0 0 ${on && !off ? tok('border-width-1p5') : tok('border-width-1')} ${off ? tok('color-gray-100') : on ? tok('color-t-blue-500') : tok('color-gray-200')}`,
        cursor: off ? 'not-allowed' : 'pointer',
        userSelect: 'none',
        transition: motion('state', 'background-color', 'box-shadow'),
        ...style,
      }}
    >
      {/* 체크 칸: DS Checkbox(medium · 라벨 없음)가 실제 입력이다. 카드 둘레에 포커스 링을 그리므로 체크 칸 자리 밖으로 그려지는 체크박스 자체의 링은 잘라 낸다 */}
      <span className="ds-checkbox-card__checkbox" style={{ display: 'flex', flexShrink: 0, overflow: 'hidden' }}>
        <Checkbox
          ref={refs}
          {...input}
          value={formValue}
          size="medium"
          showLabel={false}
          label={title}
          selection={sel}
          state={look}
          disabled={off}
          aria-describedby={described}
          onSelectionChange={(next) => {
            const v: CheckboxCardSelection = next === 'checked' ? 'checked' : 'unchecked';
            if (selection === undefined) setInner(v);
            onSelectionChange?.(v);
          }}
          onFocus={(e: FocusEvent<HTMLInputElement>) => {
            onFocus?.(e);
            setRing(e.currentTarget.matches(':focus-visible'));
          }}
          onBlur={(e: FocusEvent<HTMLInputElement>) => {
            onBlur?.(e);
            setRing(false);
          }}
        />
      </span>
      <span className="ds-checkbox-card__content" style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), flex: '1 1 0', minWidth: 0 }}>
        <span className="ds-checkbox-card__textGroup" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-2'), flex: '1 1 0', minWidth: 0 }}>
          <span className="ds-checkbox-card__title" style={{ ...TITLE, color: ink, transition: motion('state', 'color') }}>
            {title}
          </span>
          {showDescription ? (
            <span id={descId} className="ds-checkbox-card__description" style={{ ...DESC, color: off ? tok('color-gray-400') : tok('color-gray-600'), transition: motion('state', 'color') }}>
              {description}
            </span>
          ) : null}
        </span>
        {showValue ? (
          <span id={valueId} className="ds-checkbox-card__value" style={{ ...VALUE, flexShrink: 0, whiteSpace: 'nowrap', color: ink, transition: motion('state', 'color') }}>
            {value}
          </span>
        ) : null}
      </span>
      {showFocus || ring ? <FocusRing radius={`calc(${tok('radius-12')} + ${tok('focus-ring-space-offset')})`} /> : null}
    </div>
  );
});

/** 포털 미리보기 · 예시의 기본 글. value는 Figma 글 속성(오른쪽 값 글)이라 포털이 처음 값이 아니라 그 이름 그대로 넘긴다.
 *  화면에서는 Fill로 쓰므로 기본 너비가 없다: 포털 예시는 Figma 크기(360)로 그린다 */
CheckboxCard.meta = { texts: { title: 'Title', description: 'Description', value: 'Value' }, samples: { '*': { style: { width: tok('size-360') } } } };
