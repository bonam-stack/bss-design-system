// FileUploadItem: 업로드할 파일 한 건의 이름 · 크기와 업로드 진행 상태를 보여 준다.
// Figma: BSS DS Library ❖ File Upload › FileUploadItem (21499:319) · status(waiting · uploading · completed · error), showFileSize · showValue · showActions · fileName · fileSize
// 구성 (Figma 레이어 그대로):
//   fileGroup = ColorIconSlot(28, 파일 아이콘) + info[ nameRow[ meta(fileName · Divider · fileSize) · value(진행률 %) ] · ProgressBar | HelperText(error) ]
//   actions(showActions) = Badge basic(대기 neutral · 업로드중 highlight · 완료 success · 오류 danger) + 상태별 아이콘 버튼(Button iconPlain · base · medium)
//     waiting: removeButton(삭제) / uploading: cancelButton(업로드 취소) / completed: viewButton(보기) + removeButton / error: removeButton
//   value · ProgressBar는 uploading · completed만, 오류 문구(HelperText error, 아이콘 없음)는 error만 있다.
// 가로를 줄이면 fileGroup만 줄고(파일 이름은 말줄임) actions는 그대로다. showActions를 끄면 파일 정보가 그 자리까지 넓어진다.
import type { HTMLAttributes, MouseEvent } from 'react';
import { Icon, textStyle, tok, ds } from '../shared';
import { Badge } from './Badge';
import { Button } from './Button';
import { Divider } from './Divider';
import { HelperText } from './HelperText';
import { ProgressBar } from './ProgressBar';

export type FileUploadItemStatus = 'waiting' | 'uploading' | 'completed' | 'error';

export interface FileUploadItemProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** waiting 대기 · uploading 업로드중(진행률) · completed 완료(진행률) · error 오류(오류 문구) */
  status?: 'waiting' | 'uploading' | 'completed' | 'error';
  /** 파일 이름 뒤 구분선 · 파일 크기 */
  showFileSize?: boolean;
  /** 진행률(%) 글자 (uploading · completed) */
  showValue?: boolean;
  /** 오른쪽 상태 배지 · 버튼 */
  showActions?: boolean;
  fileName?: string;
  fileSize?: string;
  /** 진행률 0~100 (uploading). completed는 100으로 그린다 */
  value?: number;
  /** 오류 문구 (error) */
  errorMessage?: string;
  /** 파일 아이콘 (icons/svg 아래 이름, 기본 Figma처럼 colored/file-pdf) */
  icon?: string;
  /** 상태 배지 글 (비우면 대기 · 업로드중 · 완료 · 오류) */
  statusLabel?: string;
  onRemove?: (event: MouseEvent<HTMLButtonElement>) => void;
  onCancel?: (event: MouseEvent<HTMLButtonElement>) => void;
  onView?: (event: MouseEvent<HTMLButtonElement>) => void;
}

// 상태별 배지 (Figma Badge type=basic · 글은 Figma 그대로)와 진행 막대 · 진행률이 있는지
const STATUS = {
  waiting: { tone: 'neutral', label: '대기', progress: false },
  uploading: { tone: 'highlight', label: '업로드중', progress: true },
  completed: { tone: 'success', label: '완료', progress: true },
  error: { tone: 'danger', label: '오류', progress: false },
} as const;

export const FileUploadItem = ds<HTMLDivElement, FileUploadItemProps>(function FileUploadItem({ status = 'waiting', showFileSize = true, showValue = true, showActions = true, fileName = 'File name', fileSize = '0.0MB', value = 0, errorMessage = 'Error message', icon = 'colored/file-pdf', statusLabel, onRemove, onCancel, onView, style, ...rest }: FileUploadItemProps, ref) {
  const s = STATUS[status] ?? STATUS.waiting;
  const pct = status === 'completed' ? 100 : Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const iconButton = (part: string, name: string, label: string, onClick?: (e: MouseEvent<HTMLButtonElement>) => void) => (
    <Button className={`ds-file-upload-item__${part}`} type="iconPlain" appearance="base" size="medium" icon={name} label={label} onClick={onClick} />
  );
  return (
    <div
      ref={ref}
      data-part="root"
      data-status={status}
      {...rest}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: tok('space-32'),
        boxSizing: 'border-box',
        width: `calc(${tok('size-960')} / 2)`,
        padding: `${tok('space-20')} ${tok('space-24')}`,
        borderRadius: tok('radius-12'),
        background: tok('color-white'),
        boxShadow: `inset 0 0 0 ${tok('border-width-1')} ${tok('color-gray-300')}`,
        ...style,
      }}
    >
      <div data-part="fileGroup" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', alignItems: 'center', gap: tok('space-16') }}>
        <span data-part="ColorIconSlot" style={{ display: 'flex', flexShrink: 0 }}>
          <Icon name={icon} size={tok('size-spot-icon-small')} />
        </span>
        <div data-part="info" style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column', gap: tok(status === 'error' ? 'space-4' : 'space-6') }}>
          <div data-part="nameRow" style={{ display: 'flex', alignItems: 'center', gap: tok('space-16') }}>
            {/* 좁아지면 파일 이름부터 말줄임으로 줄고, 아주 좁으면 파일 크기도 줄어 진행률(%) · 배지와 겹치지 않는다
                (flex로 두면 meta가 파일 크기보다 좁아져 파일 크기 글자가 진행률 위로 넘침) */}
            <div data-part="meta" style={{ flex: '1 1 0', display: 'grid', gridTemplateColumns: showFileSize ? 'minmax(0, max-content) auto minmax(0, max-content)' : 'minmax(0, max-content)', justifyContent: 'start', alignItems: 'center', columnGap: tok('space-6'), minHeight: tok('font-label-14-500-line-height') }}>
              <span data-part="fileName" style={{ ...textStyle('label-14-500'), minWidth: 0, color: tok('color-gray-900'), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fileName}</span>
              {showFileSize ? (
                <>
                  <Divider direction="vertical" length={tok('size-10')} />
                  <span data-part="fileSize" style={{ ...textStyle('label-12-400'), minWidth: 0, color: tok('color-gray-600'), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{fileSize}</span>
                </>
              ) : null}
            </div>
            {s.progress && showValue ? (
              <span data-part="value" aria-hidden="true" style={{ ...textStyle('label-14-700'), flexShrink: 0, color: tok('color-t-blue-600'), whiteSpace: 'nowrap' }}>{pct}%</span>
            ) : null}
          </div>
          {s.progress ? <ProgressBar className="ds-file-upload-item__progressbar" value={pct} width="100%" label={`${fileName} 업로드 진행률`} /> : null}
          {status === 'error' ? <HelperText state="error" message={errorMessage} showLeadingIcon={false} style={{ width: '100%' }} /> : null}
        </div>
      </div>
      {showActions ? (
        <div data-part="actions" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: tok('space-16'), flexShrink: 0 }}>
          {/* Figma Badge(size=fixed)의 최소 너비 40 (변수 없음): 두 글자 배지도 같은 폭 */}
          <Badge className="ds-file-upload-item__badge" type="basic" tone={s.tone} label={statusLabel ?? s.label} style={{ minWidth: tok('size-40') }} />
          {status === 'uploading' ? iconButton('cancelButton', 'line/close', `${fileName} 업로드 취소`, onCancel) : null}
          {status === 'completed' ? iconButton('viewButton', 'line/visibility', `${fileName} 보기`, onView) : null}
          {status !== 'uploading' ? iconButton('removeButton', 'line/delete', `${fileName} 삭제`, onRemove) : null}
        </div>
      ) : null}
    </div>
  );
});

FileUploadItem.meta = { texts: { fileName: 'File name', fileSize: '0.0MB', errorMessage: 'Error message' }, samples: { uploading: { value: 50 } } };
