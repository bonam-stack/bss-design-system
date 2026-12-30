// FileDropzone: 파일을 끌어다 놓거나 [파일 선택] 버튼으로 첨부하는 영역.
// Figma: BSS DS Library ❖ File Upload › FileDropzone (21518:447) · state(default · dragOver · disabled), title · description · showDescription · showButton
// 구성: 점선 테두리 영역(모서리 12, 위아래 48 · 좌우 24) 안에 ColorIconSlot(48, 파일 추가 아이콘) → text(title label/16/500 · description body/14/400, 가운데 · 폭에서 줄바꿈)
//   → Button(type=square · appearance=accent · size=medium). 영역은 파일을 놓는 곳이고, 누르는 동작 · hover · pressed · 포커스 링은 안의 Button이 맡는다.
// 동작: 버튼을 누르면 숨은 <input type="file">이 열리고, 파일을 끌어 올리면 dragOver 모양이 되며(disabled 제외), 놓거나 고른 파일을 onFiles로 넘긴다.
//   첨부한 파일의 업로드 중 · 완료 · 오류는 FileUploadItem이 보여 주고, 드롭존은 계속 default로 다음 파일을 받는다.
//   state를 주면 그 모양으로 고정한다(문서 예시용, disabled는 실제로 막는다).
// 점선은 Figma dash 4·4를 CSS 점선 바깥선(outline, 안쪽으로 1)으로 그린다 — Figma 안쪽 선처럼 크기 · 배치에 영향이 없다.
import { useId, useRef, useState } from 'react';
import type { DragEvent, HTMLAttributes } from 'react';
import { Icon, chain, motion, textStyle, tok, ds } from '../shared';
import { Button } from './Button';

type Look = 'default' | 'dragOver' | 'disabled';

export interface FileDropzoneProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: string;
  description?: string;
  showDescription?: boolean;
  /** [파일 선택] 버튼 (기본 표시) */
  showButton?: boolean;
  /** 모양을 이 상태로 고정 (문서 예시용). 비워 두면 파일을 끌어 올릴 때 dragOver가 된다. disabled는 첨부를 막는다 */
  state?: 'default' | 'dragOver' | 'disabled';
  /** 첨부를 막는다 (state="disabled"와 같다) */
  disabled?: boolean;
  /** 버튼 글 */
  buttonLabel?: string;
  /** 놓거나 고른 파일 */
  onFiles?: (files: File[]) => void;
  /** 고를 수 있는 파일 (input accept, 예: '.pdf,image/*'). 끌어 놓은 파일은 거르지 않으므로 onFiles에서 확인한다 */
  accept?: string;
  /** 여러 파일 (기본 켬) */
  multiple?: boolean;
}

// Figma 변수 그대로 (컴포넌트 토큰 없음): 영역 바탕
const BG: Record<Look, string> = { default: 'color-white', dragOver: 'color-gray-50', disabled: 'color-gray-100' };

export const FileDropzone = ds<HTMLDivElement, FileDropzoneProps>(function FileDropzone({ title = 'Title', description = 'Description', showDescription = true, showButton = true, state, disabled, buttonLabel = '파일 선택', onFiles, accept, multiple = true, onDragEnter, onDragOver, onDragLeave, onDrop, style, ...rest }: FileDropzoneProps, ref) {
  const [dragging, setDragging] = useState(false);
  // 안쪽 요소를 지날 때마다 enter · leave가 나므로 깊이를 센다
  const depth = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  const auto = useId();
  const off = !!disabled || state === 'disabled';
  const look: Look = off ? 'disabled' : state === 'dragOver' || dragging ? 'dragOver' : 'default';
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types || []).includes('Files');
  const give = (list: FileList | null | undefined) => {
    const files = Array.from(list || []);
    if (files.length) onFiles?.(multiple ? files : files.slice(0, 1));
  };
  return (
    <div
      ref={ref}
      role="group"
      aria-labelledby={`${auto}-title`}
      aria-describedby={showDescription ? `${auto}-desc` : undefined}
      aria-disabled={off || undefined}
      data-part="root"
      data-state={look}
      {...rest}
      onDragEnter={chain(onDragEnter, (e: DragEvent<HTMLDivElement>) => {
        if (off || !hasFiles(e)) return;
        e.preventDefault();
        depth.current += 1;
        setDragging(true);
      })}
      onDragOver={chain(onDragOver, (e: DragEvent<HTMLDivElement>) => {
        if (off || !hasFiles(e)) return;
        // 놓을 수 있게 (기본 동작은 브라우저가 파일을 연다)
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
      })}
      onDragLeave={chain(onDragLeave, () => {
        if (off) return;
        depth.current = Math.max(0, depth.current - 1);
        if (!depth.current) setDragging(false);
      })}
      onDrop={chain(onDrop, (e: DragEvent<HTMLDivElement>) => {
        depth.current = 0;
        setDragging(false);
        if (off || !hasFiles(e)) return;
        e.preventDefault();
        give(e.dataTransfer.files);
      })}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: tok('space-16'),
        boxSizing: 'border-box',
        width: `calc(${tok('size-960')} / 2)`,
        // 위아래 48은 Figma에서 변수에 묶이지 않은 값 (space-24의 두 배)
        padding: `calc(${tok('space-24')} * 2) ${tok('space-24')}`,
        borderRadius: tok('radius-12'),
        background: tok(BG[look]),
        outline: `${tok('border-width-1')} dashed ${tok('color-gray-300')}`,
        outlineOffset: `calc(-1 * ${tok('border-width-1')})`,
        transition: motion('state', 'background-color'),
        ...style,
      }}
    >
      <span data-part="ColorIconSlot" style={{ display: 'flex', flexShrink: 0 }}>
        <Icon name="colored/file-add" size={tok('size-48')} />
      </span>
      <div data-part="text" style={{ alignSelf: 'stretch', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tok('space-4') }}>
        <span id={`${auto}-title`} data-part="title" style={{ ...textStyle('label-16-500'), alignSelf: 'stretch', textAlign: 'center', overflowWrap: 'anywhere', color: tok('color-gray-900') }}>{title}</span>
        {showDescription ? (
          <span id={`${auto}-desc`} data-part="description" style={{ ...textStyle('body-14-400'), alignSelf: 'stretch', textAlign: 'center', overflowWrap: 'anywhere', color: tok('color-gray-600') }}>{description}</span>
        ) : null}
      </div>
      {showButton ? (
        <Button className="ds-file-dropzone__button" type="square" appearance="accent" size="medium" label={buttonLabel} disabled={off} onClick={() => input.current?.click()} />
      ) : null}
      <input
        ref={input}
        type="file"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        accept={accept}
        multiple={multiple}
        disabled={off}
        onChange={(e) => {
          give(e.currentTarget.files);
          // 같은 파일을 다시 골라도 change가 나게 비운다
          e.currentTarget.value = '';
        }}
      />
    </div>
  );
});

FileDropzone.meta = { texts: { title: 'Title', description: 'Description', buttonLabel: 'Button' } };
