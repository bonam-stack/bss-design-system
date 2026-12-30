// SearchField: 검색어 입력. Enter(또는 칸 오른쪽 조회 버튼)로 검색하고, 값이 있으면 지우기 버튼을 보인다. 실제 <input role="searchbox"> (브라우저 기본 지우기 버튼이 겹치지 않게 type은 text).
// Figma: BSS_DS_Library_Component_v2.0.1 ❖ Search Field › SearchField (5168:15712) · actionType 3 × importance 3 × state 6 × invalid 2 × size 3 (변형 324개),
//        showLabel · showHelperText · showLeadingIcon · showFocus
// 2026-12-30 갱신: showClear · showSearchButton · showTrailingButton이 Figma에서 빠지고 showLeadingIcon · actionType이 생겼다. state focus → typing (토큰은 그대로 field-*-focus)
//   leadingIcon = 칸 안 앞 검색 아이콘(누르지 않는 표시용, actionType none에서만). actionType icon = 칸 오른쪽 Button type=icon · base(돋보기),
//   round = 칸 오른쪽 Button type=round · base(문구 actionLabel). 버튼 size는 필드 size, 필드가 hover · typing이어도 버튼은 기본 모양, readOnly · disabled이면 비활성. 칸–버튼 간격 space/8
//   지우기 버튼(clearButton)은 Figma에서 늘 있는 부품(typing · entered에 보임)이라 그대로 둔다
// 토큰: DS 컴포넌트 명세 searchField (칸 search-field-*, 색 field-*, 지우기 버튼은 Button type=iconPlain, 조회 버튼은 button-icon-only-* · button-inline-* · button-base-*)
import { useId, useRef, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import { Icon, bool, motion, textStyle, tok, useInteraction, ds, useMergedRef } from '../shared';
import { Button } from './Button';
import { FieldFrame, bareInput, fieldColors, fieldLook } from '../field';
import type { FieldState, Importance } from '../field';

export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'type' | 'value' | 'defaultValue' | 'onChange'> {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Enter를 누르거나 조회 버튼(actionType icon · round)을 누를 때 */
  onSearch?: (value: string) => void;
  size?: 'large' | 'medium' | 'small';
  /** none 기본 · attention 주의 · required 필수 (칸 배경색으로 표시) */
  importance?: Importance;
  invalid?: boolean | 'true' | 'false';
  /** 모양을 이 상태로 고정 (문서 예시용). 실제 화면에서는 비워 둔다. 예전 focus(@deprecated)는 typing과 같다 */
  state?: FieldState;
  label?: string;
  showLabel?: boolean;
  /** 라벨 필수 별표 (기본 끔). Figma 2026-12-30부터 required 변형도 Label › showRequired를 끈다:
   *  필수는 칸 바탕과 입력 요소의 aria-required(importance=required이고 읽기 전용 · 비활성이 아닐 때 자동)로 알린다 */
  showRequired?: boolean;
  helperText?: string;
  showHelperText?: boolean;
  /** 칸 안 앞 검색 아이콘 (누르지 않는 표시용). actionType none에서만 보인다 */
  showLeadingIcon?: boolean;
  /** 칸 오른쪽 조회 버튼: none 없음(기본) · icon 아이콘 버튼(돋보기) · round 문구 버튼(예: 주소검색) */
  actionType?: 'none' | 'icon' | 'round';
  /** round 조회 버튼 글 (icon이면 보조기기용 이름은 '검색') */
  actionLabel?: string;
  showFocus?: boolean;
  /** 필드 전체 폭 (조회 버튼 포함). 입력 상자가 나머지를 채운다 (최소 120). 기본은 Figma 변형의 폭 (none 200) */
  width?: number | string;
  /** @deprecated Figma에서 빠졌다(지우기 버튼은 값이 있을 때 늘 보인다). false이면 지우기 버튼을 숨긴다 */
  showClear?: boolean;
  /** @deprecated Figma에서 빠졌다. 앞 아이콘은 누르지 않는 표시용(showLeadingIcon)이 되었다. false이면 앞 아이콘을 숨긴다 */
  showSearchButton?: boolean;
  /** @deprecated Figma에서 빠졌다. actionType="round"(문구 조회 버튼)로 쓴다. true이면 actionType none을 round로 받는다 */
  showTrailingButton?: boolean;
  /** @deprecated actionLabel의 예전 이름 (showTrailingButton 버튼 글, 비우면 예전처럼 '검색') */
  trailingLabel?: string;
}

/** Figma 변형의 기본 전체 폭 (입력 상자 200 + 간격 + 조회 버튼, Figma에서 고정). 쓰는 자리에서 width로 바꾼다 */
const FIGMA_WIDTH = { none: { large: 200, medium: 200, small: 200 }, icon: { large: 248, medium: 244, small: 236 }, round: { large: 286, medium: 281, small: 274 } };

const TEXT = { large: textStyle('font-label-16-400'), medium: textStyle('font-label-15-400'), small: textStyle('font-label-14-400') };

export const SearchField = ds<HTMLInputElement, SearchFieldProps>(function SearchField({ value, defaultValue = '', onChange, onSearch, size = 'large', importance = 'none', invalid, state, label = 'Label', showLabel = false, showRequired, helperText = 'HelperText', showHelperText = false, showLeadingIcon = true, actionType = 'none', actionLabel, showFocus = false, width, showClear = true, showSearchButton, showTrailingButton = false, trailingLabel, placeholder = 'Placeholder', disabled, readOnly, id, className, style, onKeyDown, ...input }: SearchFieldProps, ref) {
  const auto = useId();
  const fid = id ?? auto;
  const [inner, setInner] = useState(defaultValue);
  const v = value ?? inner;
  const set = (x: string) => {
    if (value === undefined) setInner(x);
    onChange?.(x);
  };
  const it = useInteraction({ onFocus: input.onFocus, onBlur: input.onBlur }); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  // 지우기 단추를 키보드로 누르면 단추가 사라지므로 입력 칸으로 포커스를 돌려줄 때 쓴다 (바깥 ref와 같은 input)
  const box = useRef<HTMLInputElement>(null);
  const refs = useMergedRef(box, ref);
  const look = fieldLook({ state, disabled: disabled || state === 'disabled', readOnly: readOnly || state === 'readOnly', focused: it.focused, hover: it.hover, hasValue: !!v });
  const bad = bool(invalid);
  const c = fieldColors(look, importance, bad);
  const locked = look === 'readOnly' || look === 'disabled';
  // 예전 showTrailingButton(문구 버튼)은 actionType이 none이면 round로 받는다
  const action = showTrailingButton && actionType === 'none' ? 'round' : actionType;
  const lead = action === 'none' && (showSearchButton ?? showLeadingIcon);
  // Figma: 지우기 버튼은 입력 중(typing) · 값 입력 완료(entered)에 보인다. 값이 있는 칸 위에 커서를 올려도(hover) 누를 수 있게 남긴다
  const clear = showClear && !!v && (look === 'typing' || look === 'focus' || look === 'entered' || look === 'hover');
  const btnSize = size === 'small' ? 'small' : 'medium';
  const total = width ?? FIGMA_WIDTH[action][size];
  // 조회 버튼: 필드 size와 같고, 필드가 hover · typing이어도 기본 모양, readOnly · disabled이면 비활성 (Figma 변형)
  const actionButton =
    action === 'none' ? undefined : (
      <span data-part="actionButton" style={{ display: 'flex', flexShrink: 0 }}>
        {action === 'icon' ? (
          <Button type="icon" appearance="base" size={size} icon="line/search" label="검색" state={locked ? 'disabled' : undefined} onClick={() => onSearch?.(v)} />
        ) : (
          <Button type="round" appearance="base" size={size} label={actionLabel ?? trailingLabel ?? (showTrailingButton ? '검색' : 'Button')} state={locked ? 'disabled' : undefined} onClick={() => onSearch?.(v)} />
        )}
      </span>
    );

  return (
    <FieldFrame
      showRequired={showRequired ?? false}
      name="search-field"
      id={fid}
      // 조회 버튼이 있으면 Figma처럼 전체 폭을 정하고 입력 상자(searchFieldGroup)가 버튼을 뺀 나머지를 채운다
      width={actionButton ? '100%' : total}
      label={label}
      showLabel={showLabel}
      importance={importance}
      helperText={helperText}
      showHelperText={showHelperText}
      invalid={bad}
      look={look}
      ringRadius={tok(`search-field-${size}-focus-ring-radius`)}
      showRing={showFocus || it.focusVisible}
      className={className}
      style={actionButton ? { width: total, ...style } : style}
      pointer={it.pointer}
      trailing={actionButton}
    >
      <div
        role="search"
        data-part="inputBox"
        style={{
          flex: '1 1 0',
          minWidth: 0,
          height: tok(`search-field-${size}-size-height`),
          display: 'flex',
          alignItems: 'center',
          gap: tok('search-field-space-gap'),
          padding: `0 ${tok(`search-field-${size}-space-padding-x`)}`,
          borderRadius: tok('search-field-radius'),
          background: c.background,
          boxShadow: `inset 0 0 0 ${tok('search-field-border-width')} ${c.border}`,
          outline: c.ring,
          transition: motion('state', 'background-color'),
          ...TEXT[size],
          color: c.text,
        }}
      >
        {lead ? (
          <span data-part="leadingIcon" style={{ display: 'flex', flexShrink: 0 }}>
            <Icon name="line/search" size={tok(size === 'small' ? 'size-icon-small' : 'size-icon-medium')} color={tok(locked ? 'color-fg-neutral-disabled' : 'color-fg-neutral-strong-default')} />
          </span>
        ) : null}
        <span style={{ position: 'relative', flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'center' }}>
          <input
            ref={refs} {...input}
            id={fid}
            type="text"
            role="searchbox"
            enterKeyHint="search"
            value={v}
            disabled={look === 'disabled'}
            readOnly={readOnly || state === 'readOnly'}
            aria-invalid={bad || undefined}
            aria-required={input['aria-required'] ?? (importance === 'required' && !locked ? true : undefined)}
            aria-describedby={showHelperText ? `${fid}-help` : undefined}
            onChange={(e) => set(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !locked) onSearch?.(v);
              onKeyDown?.(e);
            }}
            {...it.focus}
            data-part="inputText"
            style={{ ...bareInput, cursor: look === 'disabled' ? 'not-allowed' : undefined }}
          />
          {!v ? (
            <span aria-hidden="true" data-part="placeholder" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', color: c.placeholder, pointerEvents: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {placeholder}
            </span>
          ) : null}
        </span>
        {clear ? <Button data-part="clearButton" type="iconPlain" size={btnSize} icon="filled/close-circle" label="지우기" onMouseDown={(e) => e.preventDefault()} onClick={(e) => { const kb = e.currentTarget === document.activeElement; set(''); if (kb) box.current?.focus(); }} /> : null}
      </div>
    </FieldFrame>
  );
});

/** 포털 미리보기 · 예시의 기본 글 */
SearchField.meta = { texts: { actionLabel: 'Button', label: 'Label', helperText: 'HelperText', placeholder: 'Placeholder', value: '' }, samples: { typing: { defaultValue: 'Text' }, focus: { defaultValue: 'Text' }, entered: { defaultValue: 'Text' }, readOnly: { defaultValue: 'Text' }, disabled: { defaultValue: 'Text' } } };
