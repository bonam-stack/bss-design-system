// RadioCard: 여러 항목 중 하나를 고르는 카드형 선택 항목. 실제 <input type="radio">를 카드(라벨) 안에 숨겨 둔다.
// Figma: BSS DS Library ❖ Radio › RadioCard (20822:240) · layout 2(vertical · horizontal) × selection 2(unchecked · checked) × state 4(default · hover · pressed · disabled),
//        title · description · value · showImage · showDescription · showValue(기본 켬) · showFocus
// 짜임(Figma 레이어 이름):
//   vertical   카드(세로 · 가운데 정렬, 사이 space/6 · 안쪽 위 space/16 · 옆 · 아래 space/12 · 최소 너비 126) › ImgSlot(48) · content(세로, 사이 space/6) › textGroup(title · description) · value
//              예: 단말 선택. checked면 값 글이 강조색(color/tBlue/600)이 된다(표준패턴 기준)
//   horizontal 카드(가로, 안쪽 space/16) › content(가로 Fill, 사이 space/8) › textGroup(세로 Fill, 사이 space/2 · title · description) · value(오른쪽, 줄 바꿈 없음)
//              예: 요금제 선택. 값 글 색은 선택과 상관없이 같다
//   두 layout 모두 모서리 radius/12 · 최소 높이 70. Radio 동그라미는 없고 선택은 카드 테두리로만 보인다(안쪽 선, checked면 color/tBlue/500 1.5 · 아니면 color/gray/200 1 · disabled color/gray/100 1).
//   FocusRing은 카드 밖 2 · 모서리 12 + 2. CheckboxCard와 같은 Primitive 변수(color/white · color/tBlue/* · color/gray/*)를 쓴다.
// 글자: horizontal 제목(13 · 600) · 두 layout의 값(13 · 700)은 Figma 글자 스타일 없이 Primitive 글자 변수에 연결돼 있다 → 같은 값의 label-13-500에 굵기만 같은 이름의 토큰(font-weight-600 · 700)으로 바꾼다(CheckboxCard와 같게).
//   vertical 제목(12 · 600 · 줄 16)은 크기 · 줄 높이 변수가 없어 같은 값의 글자 스타일 label-12-600, vertical 보조 텍스트(11 · 400 · 줄 16)는 label/12/400의 글꼴 · 굵기 · 자간 변수에 크기 11이 직접 적혀 있어 같은 값의 label-11-400을 쓴다.
// 이미지: vertical의 ImgSlot(ratio=square · size=48) 자리. src를 주면 그 이미지를 칸 안에 다 보이게(contain) 넣고, 주지 않으면 Figma 기본 이미지 Image/Blank(회색 이미지 아이콘, 칸 높이의 반)를 그린다.
//   horizontal에는 ImgSlot이 없어 showImage가 쓰이지 않는다.
// 동작: 카드 전체가 라벨이라 어디를 눌러도 고른다. RadioCardGroup(또는 RadioGroup) 안에서는 같은 name · 그룹 값을 나눠 써서 Tab은 그룹에 한 번, 방향키로 고른다(RadioGroup과 같은 키보드).
//   화면 읽기 이름은 제목, 보조 텍스트 · 값은 설명(aria-describedby)으로 읽는다. 키보드 포커스는 카드 둘레에 링을 그린다.
// 너비: horizontal은 화면에서 Fill(놓인 칸 너비)로 쓰므로 기본 너비가 없고 포털 예시만 Figma 크기(360, size-360)로 그린다(meta.samples).
//   vertical은 Figma 카드가 너비 126 고정(최소 126)이지만 화면에서는 그룹 행 안에서 행 너비를 나눠 늘어나므로, React는 최소 126만 두고 내용만큼 그린다(혼자 둔 카드에 긴 제목을 넣으면 줄을 바꾸지 않고 넓어진다).
import { useContext, useId, useState } from 'react';
import type { CSSProperties, InputHTMLAttributes } from 'react';
import { FocusRing, Icon, motion, textStyle, tok, useInteraction, visuallyHidden, ds } from '../shared';
import { RadioGroupContext } from './Radio';

export type RadioCardSelection = 'unchecked' | 'checked';

export interface RadioCardProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'checked' | 'defaultChecked' | 'value' | 'title' | 'src' | 'alt'> {
  /** vertical 이미지 + 제목 · 보조 텍스트 + 값, 가운데 정렬(예: 단말 선택) · horizontal 제목 · 보조 텍스트 + 오른쪽 값(예: 요금제 선택) */
  layout?: 'vertical' | 'horizontal';
  /** 선택 상태. RadioCardGroup 안에서는 그룹 값이 정한다. 주면 제어 컴포넌트 (onSelectionChange로 새 값을 받는다) */
  selection?: 'unchecked' | 'checked';
  defaultSelection?: RadioCardSelection;
  onSelectionChange?: (selection: RadioCardSelection) => void;
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 두면 포인터가 hover · pressed를 그린다 */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  /** 제목 (화면 읽기 이름) */
  title?: string;
  /** 보조 텍스트 (제목 아래) */
  description?: string;
  /** 값 글 (예: 가격 · 월 이용료). 폼으로 보내는 값이 아니라 보이는 글이다 (폼 값 · 그룹 안 고르기 값은 formValue) */
  value?: string;
  /** 폼으로 보내는 값이자 RadioCardGroup 안에서 고르기 값 (<input value>). Figma value가 보이는 글이라 이름을 따로 둔다 */
  formValue?: string;
  /** 이미지 칸 (vertical만, ImgSlot 48) */
  showImage?: boolean;
  showDescription?: boolean;
  showValue?: boolean;
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시) */
  showFocus?: boolean;
  /** 이미지 주소 (vertical ImgSlot). 비우면 Figma 기본 이미지(Image/Blank) */
  src?: string;
  /** 이미지 대체 글. 제목이 카드 이름이라 비우면 장식 이미지로 둔다 */
  alt?: string;
}

/** 카드 면 색 (Figma Primitive 변수 그대로, CheckboxCard와 같다) */
const BG = {
  checked: { default: 'color-white', hover: 'color-t-blue-50', pressed: 'color-t-blue-80', disabled: 'color-white' },
  unchecked: { default: 'color-white', hover: 'color-gray-50', pressed: 'color-gray-80', disabled: 'color-white' },
} as const;
const bold = (w: '600' | '700'): CSSProperties => ({ ...textStyle('label-13-500'), fontWeight: tok(`font-weight-${w}`) as unknown as number });
const TEXT = {
  horizontal: { title: bold('600'), description: textStyle('label-12-400'), value: bold('700') },
  vertical: { title: textStyle('label-12-600'), description: textStyle('label-11-400'), value: bold('700') },
};
/** Figma 최소 높이 70 = 안쪽 위아래 + 제목 · 보조 텍스트 두 줄 (CheckboxCard와 같다. 글을 숨겨도 높이를 지킨다) */
const MIN_H = `calc(2 * ${tok('space-16')} + ${tok('font-label-13-500-line-height')} + ${tok('space-2')} + ${tok('font-label-12-400-line-height')})`;

export const RadioCard = ds<HTMLInputElement, RadioCardProps>(function RadioCard({ layout = 'vertical', selection, defaultSelection = 'unchecked', onSelectionChange, state, title = 'Title', description = 'Description', value = 'Value', formValue, showImage = true, showDescription = true, showValue = true, showFocus = false, src, alt = '', disabled, name, onChange, className, style, onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onFocus, onBlur, ...input }: RadioCardProps, ref) {
  const group = useContext(RadioGroupContext);
  const [inner, setInner] = useState<RadioCardSelection>(defaultSelection);
  // 사용자가 넘긴 포인터 · 포커스 핸들러도 함께 부른다 (포인터는 카드에, 포커스는 숨은 입력에)
  const it = useInteraction({ onPointerEnter, onPointerLeave, onPointerDown, onPointerUp, onFocus, onBlur });
  const auto = useId();
  const inGroup = !!group && formValue !== undefined && group.value !== undefined;
  const on = inGroup ? group!.value === formValue : (selection ?? inner) === 'checked';
  const sel: RadioCardSelection = on ? 'checked' : 'unchecked';
  const off = !!disabled || !!group?.disabled || state === 'disabled';
  const look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  const vertical = layout === 'vertical';
  const t = TEXT[layout];
  const ink = off ? tok('color-gray-400') : tok('color-gray-900');
  // 값 글: vertical은 checked면 강조색 (horizontal은 선택과 상관없이 기본 글자색)
  const valueInk = off ? tok('color-gray-400') : vertical && on ? tok('color-t-blue-600') : tok('color-gray-900');
  const titleId = `${auto}-title`;
  const descId = `${auto}-description`;
  const valueId = `${auto}-value`;
  const described = [input['aria-describedby'], showDescription ? descId : '', showValue ? valueId : ''].filter(Boolean).join(' ') || undefined;
  const align = vertical ? 'center' : 'left';

  const titleEl = (
    <span id={titleId} className="ds-radio-card__title" style={{ ...t.title, alignSelf: 'stretch', textAlign: align, color: ink, transition: motion('state', 'color') }}>
      {title}
    </span>
  );
  const descEl = showDescription ? (
    <span id={descId} className="ds-radio-card__description" style={{ ...t.description, alignSelf: 'stretch', textAlign: align, color: off ? tok('color-gray-400') : tok('color-gray-600'), transition: motion('state', 'color') }}>
      {description}
    </span>
  ) : null;
  const valueEl = showValue ? (
    <span
      id={valueId}
      className="ds-radio-card__value"
      style={{ ...t.value, color: valueInk, transition: motion('state', 'color'), ...(vertical ? { alignSelf: 'stretch', textAlign: 'center' } : { flexShrink: 0, whiteSpace: 'nowrap' }) }}
    >
      {value}
    </span>
  ) : null;

  return (
    <label
      data-part="root"
      className={className}
      data-layout={layout}
      data-selection={sel}
      {...it.pointer}
      style={{
        position: 'relative',
        display: vertical ? 'inline-flex' : 'flex',
        flexDirection: vertical ? 'column' : 'row',
        alignItems: 'center',
        gap: tok(vertical ? 'space-6' : 'space-8'),
        boxSizing: 'border-box',
        // vertical: Figma 최소 너비 126 (minWidth, 변수 연결 없음 · 맞는 토큰이 없어 값으로 둔다 — scripts/check/allow.json numbers)
        ...(vertical ? { minWidth: 126 } : null),
        minHeight: MIN_H,
        padding: vertical ? `${tok('space-16')} ${tok('space-12')} ${tok('space-12')}` : tok('space-16'),
        borderRadius: tok('radius-12'),
        background: tok(BG[sel][look]),
        // 테두리는 안쪽 선 (Figma strokeAlign INSIDE): checked는 강조색 1.5, unchecked · disabled는 회색 1
        boxShadow: `inset 0 0 0 ${on && !off ? tok('border-width-1p5') : tok('border-width-1')} ${off ? tok('color-gray-100') : on ? tok('color-t-blue-500') : tok('color-gray-200')}`,
        cursor: off ? 'not-allowed' : 'pointer',
        userSelect: 'none',
        verticalAlign: 'top',
        transition: motion('state', 'background-color', 'box-shadow'),
        ...style,
      }}
    >
      <input
        ref={ref}
        {...input}
        type="radio"
        name={name ?? group?.name}
        value={formValue}
        checked={on}
        disabled={off}
        // 이름은 제목, 보조 텍스트 · 값은 설명으로 (카드 글 전체가 이름으로 이어 읽히지 않게)
        aria-labelledby={input['aria-labelledby'] ?? (input['aria-label'] ? undefined : titleId)}
        aria-describedby={described}
        onChange={(e) => {
          if (group?.select && formValue !== undefined) group.select(formValue);
          if (selection === undefined) setInner('checked');
          onSelectionChange?.('checked');
          onChange?.(e);
        }}
        {...it.focus}
        style={visuallyHidden}
      />
      {vertical && showImage ? (
        // ImgSlot(ratio=square · size=48): 이미지가 없으면 Figma 기본 이미지 Image/Blank (이미지 아이콘, 칸 높이의 반)
        <span className="ds-radio-card__imgSlot" data-part="ImgSlot" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, width: tok('size-48'), height: tok('size-48'), overflow: 'hidden' }}>
          {src ? <img src={src} alt={alt} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'contain' }} /> : <Icon name="line/image" size={tok('size-icon-xlarge')} color={tok('color-gray-400')} />}
        </span>
      ) : null}
      {vertical ? (
        <span className="ds-radio-card__content" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', alignSelf: 'stretch', gap: tok('space-6'), minWidth: 0 }}>
          <span className="ds-radio-card__textGroup" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', alignSelf: 'stretch', minWidth: 0 }}>
            {titleEl}
            {descEl}
          </span>
          {valueEl}
        </span>
      ) : (
        <span className="ds-radio-card__content" style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), flex: '1 1 0', minWidth: 0 }}>
          <span className="ds-radio-card__textGroup" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-2'), flex: '1 1 0', minWidth: 0 }}>
            {titleEl}
            {descEl}
          </span>
          {valueEl}
        </span>
      )}
      {showFocus || it.focusVisible ? <FocusRing radius={`calc(${tok('radius-12')} + ${tok('focus-ring-space-offset')})`} /> : null}
    </label>
  );
});

/** 포털 미리보기 · 예시의 기본 글. value는 Figma 글 속성(값 글)이라 포털이 처음 값이 아니라 그 이름 그대로 넘긴다.
 *  horizontal은 화면에서 Fill로 쓰므로 기본 너비가 없다: 포털 예시는 Figma 크기(360)로 그린다 */
RadioCard.meta = { texts: { title: 'Title', description: 'Description', value: 'Value' }, samples: { horizontal: { style: { width: tok('size-360') } } } };
