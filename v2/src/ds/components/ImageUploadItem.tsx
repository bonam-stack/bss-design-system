// ImageUploadItem: 첨부한 이미지 한 건을 썸네일(144×108)과 파일 이름 · 크기(또는 오류 문구)로 보여 준다.
// Figma: BSS DS Library ❖ File Upload › ImageUploadItem (21625:496) · status(completed · error), showRemove · showOpen · fileName · fileSize · errorMessage
// 구성: thumbnail(모서리 12 · 안쪽 선) 위 오른쪽에 removeButton(위) · openButton(아래, completed만) = Button type=icon · appearance=overlay · size=xsmall,
//   아래 info(fileName label/14/500 + fileSize · errorMessage caption/12/400). 이미지 추가 칸은 ImageAddButton을 옆에 함께 둔다.
// 썸네일: Figma는 ImgSlot(ratio=landscape · size=144) 자리다. src를 주면 그 이미지를 칸에 꽉 채워(object-fit cover) 보이고,
//   주지 않으면 Figma 자리 표시 모양(옅은 회색 바탕 + 안쪽 선)만 그린다. error는 옅은 빨강 바탕 · 빨강 선 + 이미지 아이콘(40).
//   안쪽 선은 Figma처럼 이미지 위에 그린다(이미지가 칸 가장자리를 덮지 않게).
import type { HTMLAttributes, MouseEvent } from 'react';
import { Icon, textStyle, tok, ds } from '../shared';
import { Button } from './Button';

export interface ImageUploadItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** completed 완료(썸네일 · 파일 크기) · error 오류(이미지 아이콘 · 오류 문구) */
  status?: 'completed' | 'error';
  /** 썸네일 오른쪽 위 삭제 버튼 */
  showRemove?: boolean;
  /** 썸네일 오른쪽 아래 크게 보기 버튼 (completed만) */
  showOpen?: boolean;
  fileName?: string;
  /** 파일 크기 (completed) */
  fileSize?: string;
  /** 오류 문구 (error) */
  errorMessage?: string;
  /** 썸네일 이미지 주소 (completed). 비우면 Figma 자리 표시 모양 */
  src?: string;
  /** 썸네일 대체 글 (비우면 파일 이름) */
  alt?: string;
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void;
  onOpen?: (event: MouseEvent<HTMLButtonElement>) => void;
  /** 삭제 · 크게 보기 버튼의 보조기기용 이름 (비우면 '<파일 이름> 삭제' · '<파일 이름> 크게 보기') */
  removeLabel?: string;
  openLabel?: string;
}

export const ImageUploadItem = ds<HTMLDivElement, ImageUploadItemProps>(function ImageUploadItem({ status = 'completed', showRemove = true, showOpen = true, fileName = 'File name', fileSize = '0.0MB', errorMessage = 'Error message', src, alt, onRemove, onOpen, removeLabel, openLabel, style, ...rest }: ImageUploadItemProps, ref) {
  const error = status === 'error';
  // removeButton · openButton: 썸네일 오른쪽 가장자리에서 8 (Figma 제약 오른쪽 · 위/아래)
  const corner = tok('space-8');
  return (
    <div
      ref={ref}
      data-part="root"
      data-status={status}
      {...rest}
      style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: tok('space-8'), width: `calc(${tok('size-72')} * 2)`, flexShrink: 0, verticalAlign: 'top', ...style }}
    >
      <div
        data-part="thumbnail"
        style={{
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          width: '100%',
          height: `calc(${tok('size-36')} * 3)`,
          borderRadius: tok('radius-12'),
          overflow: 'hidden',
          background: tok(error ? 'color-red-50' : 'color-gray-50'),
        }}
      >
        {error ? (
          <span data-part="IconSlot" style={{ display: 'flex' }}>
            <Icon name="line/image" size={tok('size-spot-icon-xlarge')} color={tok('color-red-200')} />
          </span>
        ) : src ? (
          <img data-part="ImgSlot" src={src} alt={alt ?? fileName} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <span data-part="ImgSlot" role="img" aria-label={alt ?? fileName} style={{ display: 'block', width: '100%', height: '100%' }} />
        )}
        {/* 안쪽 선: 이미지 위에 */}
        <span aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', boxShadow: `inset 0 0 0 ${tok('border-width-1')} ${tok(error ? 'color-red-600' : 'color-gray-300')}`, pointerEvents: 'none' }} />
        {showRemove ? (
          <Button
            className="ds-image-upload-item__removeButton"
            type="icon"
            appearance="overlay"
            size="xsmall"
            icon="line/close"
            label={removeLabel ?? `${fileName} 삭제`}
            onClick={onRemove}
            style={{ position: 'absolute', top: corner, right: corner }}
          />
        ) : null}
        {showOpen && !error ? (
          <Button
            className="ds-image-upload-item__openButton"
            type="icon"
            appearance="overlay"
            size="xsmall"
            icon="line/external-link"
            label={openLabel ?? `${fileName} 크게 보기`}
            onClick={onOpen}
            style={{ position: 'absolute', bottom: corner, right: corner }}
          />
        ) : null}
      </div>
      <div data-part="info" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-2'), alignSelf: 'stretch' }}>
        <span data-part="fileName" style={{ ...textStyle('label-14-500'), color: tok('color-gray-900'), overflowWrap: 'anywhere' }}>{fileName}</span>
        {error ? (
          <span data-part="errorMessage" role="alert" style={{ ...textStyle('caption-12-400'), color: tok('color-red-600'), overflowWrap: 'anywhere' }}>{errorMessage}</span>
        ) : (
          <span data-part="fileSize" style={{ ...textStyle('caption-12-400'), color: tok('color-gray-600'), overflowWrap: 'anywhere' }}>{fileSize}</span>
        )}
      </div>
    </div>
  );
});

ImageUploadItem.meta = { texts: { fileName: 'File name', fileSize: '0.0MB', errorMessage: 'Error message' } };
