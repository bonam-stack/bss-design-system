// ImageAddButton: 눌러서 이미지를 고르는 추가 칸. 칸 전체가 실제 <button>이다.
// Figma: BSS DS Library ❖ File Upload › ImageAddButton (21625:635) · state(default · hover · pressed · disabled), label · showFocus
// 구성: 점선 테두리 칸(144×108, 모서리 12) 안에 + 아이콘(28) + label(label/16/400, 칸 폭에서 줄바꿈). 고른 이미지는 옆의 ImageUploadItem으로 보여 준다.
// onFiles를 주면 숨은 <input type="file">(기본 accept image/*)을 열어 고른 파일을 넘긴다. 주지 않으면 onClick만 부르는 버튼이다.
// 점선은 Figma dash 4·4를 CSS 점선 바깥선(outline, 안쪽으로 1)으로 그린다 — Figma 안쪽 선처럼 크기 · 배치에 영향이 없다.
import { useRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { FocusRing, Icon, motion, textStyle, tok, useInteraction, ds } from '../shared';

type Look = 'default' | 'hover' | 'pressed' | 'disabled';

export interface ImageAddButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  /** 칸 안 문구 (예: 이미지 추가) */
  label?: string;
  /** 포커스 링을 늘 표시 (키보드 포커스 때는 자동으로 표시, disabled에도 표시) */
  showFocus?: boolean;
  /** 모양을 이 상태로 고정 (문서 예시용). 비워 두면 포인터가 hover · pressed를 그린다 */
  state?: 'default' | 'hover' | 'pressed' | 'disabled';
  /** 주면 누를 때 파일 고르기 창을 열고, 고른 파일을 넘긴다 */
  onFiles?: (files: File[]) => void;
  /** 고를 수 있는 파일 (기본 image/*) */
  accept?: string;
  /** 여러 장 고르기 */
  multiple?: boolean;
}

// Figma 변수 그대로 (컴포넌트 토큰 없음): 칸 바탕 · 아이콘 · 글자
const BG: Record<Look, string> = { default: 'color-white', hover: 'color-gray-50', pressed: 'color-gray-100', disabled: 'color-gray-100' };

export const ImageAddButton = ds<HTMLButtonElement, ImageAddButtonProps>(function ImageAddButton({ label = 'Label', showFocus = false, state, onFiles, accept = 'image/*', multiple, disabled, onClick, style, className, ...rest }: ImageAddButtonProps, ref) {
  const it = useInteraction(rest); // 사용자가 넘긴 같은 요소 핸들러도 함께 부른다
  const input = useRef<HTMLInputElement>(null);
  const off = disabled || state === 'disabled';
  const look: Look = off ? 'disabled' : state && state !== 'default' ? state : it.pressed ? 'pressed' : it.hover ? 'hover' : 'default';
  return (
    <>
      <button
        ref={ref}
        {...rest}
        type="button"
        data-part="root"
        disabled={off}
        className={className}
        {...it.pointer}
        {...it.focus}
        onClick={(e) => {
          onClick?.(e);
          if (onFiles && !e.defaultPrevented) input.current?.click();
        }}
        style={{
          position: 'relative',
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: tok('space-4'),
          flexShrink: 0,
          boxSizing: 'border-box',
          width: `calc(${tok('size-72')} * 2)`,
          height: `calc(${tok('size-36')} * 3)`,
          margin: 0,
          padding: `0 ${tok('space-24')}`,
          border: 0,
          borderRadius: tok('radius-12'),
          background: tok(BG[look]),
          outline: `${tok('border-width-1')} dashed ${tok('color-gray-300')}`,
          outlineOffset: `calc(-1 * ${tok('border-width-1')})`,
          cursor: off ? 'not-allowed' : 'pointer',
          WebkitTapHighlightColor: 'transparent',
          transition: motion('state', 'background-color'),
          ...style,
        }}
      >
        <span data-part="IconSlot" style={{ display: 'flex' }}>
          <Icon name="line/plus" size={tok('size-spot-icon-small')} color={tok(off ? 'color-gray-300' : 'color-gray-400')} />
        </span>
        <span data-part="label" style={{ ...textStyle('label-16-400'), alignSelf: 'stretch', textAlign: 'center', overflowWrap: 'anywhere', color: tok(off ? 'color-gray-400' : 'color-gray-600') }}>
          {label}
        </span>
        {/* Figma FocusRing: 칸 밖 2 · 두께 2, 모서리 = 칸 모서리 + 떨어진 거리 */}
        {showFocus || it.focusVisible ? <FocusRing radius={`calc(${tok('radius-12')} + ${tok('focus-ring-space-offset')})`} className="ds-image-add-button__focusring" /> : null}
      </button>
      {onFiles ? (
        <input
          ref={input}
          type="file"
          hidden
          tabIndex={-1}
          aria-hidden="true"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files || []);
            // 같은 파일을 다시 골라도 change가 나게 비운다
            e.currentTarget.value = '';
            if (files.length) onFiles(files);
          }}
        />
      ) : null}
    </>
  );
});

ImageAddButton.meta = { texts: { label: 'Label' } };
