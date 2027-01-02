// SB 블록 미리보기 · 팝업 · 표 도구 (유틸리티 팝업 · 주소 찾기 · 파일 · 엑셀 · 크게 보기 · 자동완성 · 텍스트 검색). DS 컴포넌트 + kit · parts 틀로 조립한다.
// 영역 순서 · 여백 · 버튼 종류와 크기는 Figma 마스터(catalog/sb-masters)의 값을 DS 컴포넌트 속성과 토큰으로 옮긴 것이다.
// 번호: 섹션 '1'(블록 전체) → 1-n(영역) → 1-n-m(영역 안에서 동작이 있는 요소). 같은 요소가 여러 상태에 나오면 처음 나온 상태에만 붙인다.
// 블록 하나 = 컴포넌트 하나(…Pop · …Bar). 상태 그림은 값만 넣어 그리고, 직접 해보기(demos/popup.tsx)는 같은 컴포넌트에 동작을 넣는다.
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Accordion, Badge, Button, Callout, Divider, FileUploadItem, FilterChip, GridCell, GridHeader, GridNumber, GridText, Icon, ImageAddButton, LookupField, Modal, NumberField, Pagination, PasswordField, ProgressBar, RadioGroup, Scrollbar, SearchField, SidePanel, Tabs, TextArea, TextField, Toast, tok } from '../../../ds';
import { textStyle } from '../../../ds/shared';
import { Select } from '../pick';
import type { ModalSize } from '../../../ds/components/Modal';
import { Card, DataGrid, DataItem, Grow, N, Row, Slot, Stack, Stage, Text } from '../kit';
import { Pin, States, line, mk, off, tabs, w } from './parts';
import type { Mark, Nf } from './parts';

/** 영역 상자: 여러 요소를 한 번호로 묶을 때 */
const Area = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => <div style={{ minWidth: 0, ...style }}>{children}</div>;
const nowrap: CSSProperties = { whiteSpace: 'nowrap', flexShrink: 0 };
/** 마스터의 둥근 상자 (둥글기 12 · 안 여백 20/24) */
const box12: CSSProperties = { borderRadius: tok('radius-12'), padding: `${tok('space-20')} ${tok('space-24')}` };
/** 한 줄 말줄임 */
const cut: CSSProperties = { whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' };
/** 표 위 액션 줄(위아래 16 · 좌우 24) · 표 아래 상태바(높이 64) */
const actBar: CSSProperties = { padding: `${tok('space-16')} ${tok('space-24')}`, borderTop: line };
const statBar: CSSProperties = { minHeight: tok('size-64'), padding: `0 ${tok('space-10')}` };

/** 팝업 한 장 (DS Modal). 폭은 크기 토큰까지, 좁은 자리에서는 칸에 맞춰 줄어든다. marks = Modal 안쪽 요소(머리 · 닫기 …) 번호 */
export function Pop({ size = 'small', title, badge, actions, children, footer, onClose, marks = [] }: { size?: ModalSize; title: string; badge?: string; actions?: ReactNode; children?: ReactNode; footer?: ReactNode; onClose?: () => void; marks?: Mark[] }) {
  return (
    <Pin marks={marks} style={{ width: '100%', maxWidth: tok(`modal-${size}-size-width`) }}>
      <Modal
        // 머리 오른쪽 액션(확대 · 창 버튼)은 Modal large에만 있다. 폭은 위 maxWidth가 정한다
        size={actions ? 'large' : size}
        title={title}
        showBadge={!!badge}
        badgeLabel={badge}
        showHeaderActions={!!actions}
        headerActions={actions}
        showContentPadding={!!children}
        content={children ? <Stack gap={16}>{children}</Stack> : <></>}
        showAction={!!footer}
        trailingActions={footer}
        onClose={onClose}
        style={{ width: '100%' }}
      />
    </Pin>
  );
}

// ---------- 유틸리티 팝업 ----------

/** 창 버튼 (최소화 · 최대화). Figma 마스터에는 없고 UX 패턴 가이드에만 있다 */
export const WinButtons = ({ n = off, max, onMin, onMax }: { n?: Nf; max?: boolean; onMin?: () => void; onMax?: () => void }) => (
  <>
    {n('1-1-1', <Button type="iconPlain" size="large" icon="line/minus" label="최소화" onClick={onMin} />)}
    {n('1-1-2', <Button type="iconPlain" size="large" icon={max ? 'line/expand' : 'line/maximize'} label={max ? '원래 크기' : '최대화'} aria-pressed={!!max} onClick={onMax} />)}
  </>
);
export const PLANS = [
  ['5G 프리미엄', 105000],
  ['5G 스탠다드', 75000],
  ['LTE 베이직', 33000],
] as const;
export const wonText = (v: number) => `${v.toLocaleString('ko-KR')}원`;
/** 요금제 계산기 본문 (동작 버튼은 본문 안에 둔다) */
export function PlanCalc({ plan = PLANS[0][0], lines = 2, sale = '선택약정 25%', total, onPlan, onLines, onSale, onCalc }: { plan?: string; lines?: number; sale?: string; total?: string; onPlan?: (v: string) => void; onLines?: (v: number) => void; onSale?: (v: string) => void; onCalc?: () => void }) {
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: tok('space-16') }}>
        <Select size="large" showLabel label="요금제" value={plan} onChange={onPlan} options={PLANS.map((p) => p[0])} width="100%" minWidth={0} />
        <NumberField size="large" showLabel label="회선 수" value={lines} onChange={onLines} min={1} max={10} suffix="회선" width="100%" />
        <Select size="large" showLabel label="할인" value={sale} onChange={onSale} options={['없음', '선택약정 25%']} width="100%" minWidth={0} />
      </div>
      <Card tone="faint" style={{ ...box12, border: 0 }}>
        <Row gap={16}>
          <Text tone="muted">월 예상 요금</Text>
          <Text size={16} weight={600} tone="brand">
            {total ?? '-'}
          </Text>
          <Grow />
          <Button appearance="primary" size="large" label="계산" onClick={onCalc} />
        </Row>
      </Card>
    </>
  );
}

// ---------- 주소찾기 ----------

export interface Addr {
  zip: string;
  road: string;
  jibun: string;
}
export const ADDRS: Addr[] = [
  { zip: '06236', road: '서울 강남구 테헤란로 152 (역삼동, 강남파이낸스센터)', jibun: '서울 강남구 역삼동 737' },
  { zip: '06235', road: '서울 강남구 테헤란로 152-1 (역삼동)', jibun: '서울 강남구 역삼동 736-1' },
  { zip: '06164', road: '서울 강남구 영동대로 513 (삼성동, 코엑스)', jibun: '서울 강남구 삼성동 159' },
];
const HOW = ['도로명 + 건물번호 (예. 테헤란로 152)', '동/읍/면 + 지번 (예. 역삼동 737)', '건물명 (예. 강남파이낸스센터)'];
/** 주소 한 줄 (구분 배지 + 주소). 줄 전체가 고르는 단추 */
const AddrLine = ({ kind, text, onClick }: { kind: string; text: string; onClick?: () => void }) => (
  <button type="button" onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: tok('space-10'), margin: 0, border: 0, padding: 0, background: 'transparent', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
    <span style={{ display: 'flex', width: tok('size-50'), flexShrink: 0 }}>
      <Badge type="basic" tone="info" label={kind} showLeadingIcon={false} />
    </span>
    <Text weight={500}>{text}</Text>
  </button>
);
export interface AddressPopProps {
  n?: Nf;
  step: 'default' | 'result' | 'noResult' | 'detail';
  q?: string;
  list?: Addr[];
  picked?: { zip: string; main: string; sub: string };
  detail?: string;
  onQ?: (v: string) => void;
  onSearch?: () => void;
  onPick?: (a: Addr, jibun: boolean) => void;
  onDetail?: (v: string) => void;
  onBack?: () => void;
  onApply?: () => void;
  onClose?: () => void;
}
export function AddressPop({ n = off, step, q = '', list = ADDRS, picked, detail, onQ, onSearch, onPick, onDetail, onBack, onApply, onClose }: AddressPopProps) {
  return (
    <Pop title="주소찾기" onClose={onClose} footer={step === 'detail' ? n('1-4', <Button appearance="primary" size="xlarge" label="적용" onClick={onApply} />) : undefined}>
      {step !== 'detail' ? (
        <>
          {n(
            '1-1',
            <Row gap={6}>
              {n(
                '1-1-1',
                <Area style={{ flex: '1 1 0' }}>
                  <TextField size="medium" aria-label="주소 검색어" value={q} onChange={onQ} onKeyDown={(e) => e.key === 'Enter' && onSearch?.()} placeholder="예. 테헤란로 152 역삼동 737" width="100%" />
                </Area>,
              )}
              {n('1-1-2', <Button appearance="primary" size="medium" label="검색" onClick={onSearch} />)}
            </Row>,
          )}
          {step === 'noResult' ? (
            <Stack gap={8}>
              <Text size={16} weight={600}>
                검색 결과가 없습니다.
              </Text>
              {HOW.map((t) => (
                <Text key={t}>{`· ${t}`}</Text>
              ))}
            </Stack>
          ) : (
            <Text size={12} weight={500} tone="muted">
              도로명 + 건물번호, 동/읍/면 + 지번, 건물명으로 찾습니다.
            </Text>
          )}
          {step === 'result'
            ? n(
                '1-2',
                <Stack gap={8}>
                  <Text size={12} weight={500}>{`검색 결과 ${list.length}건`}</Text>
                  {list.map((a, i) => {
                    const m = i ? off : n;
                    return (
                      <Fragment key={a.zip}>
                        {i ? <Divider length="100%" /> : null}
                        <Stack gap={2} align="flex-start">
                          {m('1-2-1', <AddrLine kind="도로명" text={a.road} onClick={() => onPick?.(a, false)} />)}
                          {m('1-2-2', <AddrLine kind="지번" text={a.jibun} onClick={() => onPick?.(a, true)} />)}
                        </Stack>
                      </Fragment>
                    );
                  })}
                </Stack>,
              )
            : null}
        </>
      ) : (
        n(
          '1-3',
          <Stack gap={16}>
            <Stack gap={2} style={{ padding: tok('space-12'), border: `${tok('border-width-1')} solid ${tok('color-border-brand-strong-default')}`, borderRadius: tok('radius-8'), background: tok('color-bg-brand-faint-default') }}>
              <Row gap={8}>
                <Text weight={600} tone="brand">{`(${picked?.zip})`}</Text>
                <Text weight={500}>{picked?.main}</Text>
              </Row>
              <Text size={12} tone="muted">
                {picked?.sub}
              </Text>
            </Stack>
            {n(
              '1-3-1',
              <Area>
                <TextField size="medium" showLabel label="상세 주소" value={detail} onChange={onDetail} placeholder="상세 주소 입력 (선택)" width="100%" />
              </Area>,
            )}
            <Row>{n('1-3-2', <Button type="text" size="small" showUnderline label="다시검색" onClick={onBack} />)}</Row>
          </Stack>,
        )
      )}
    </Pop>
  );
}

/** 번호를 켠 키인지 (mk는 켠 키만 N으로 감싸고, 끈 키는 넘긴 요소를 그대로 돌려준다) */
const isOn = (n: Nf, k: string) => n(k, null) !== null;
/** DS 컴포넌트 안쪽 작은 요소 하나에 번호 (켠 키일 때만) */
const pinIf = (n: Nf, k: string, sel: string): Mark[] => (isOn(n, k) ? [{ n: k, sel, mode: 'small' }] : []);

// 쓰는 자리 두 가지 (Figma 주소찾기_v2.6). 주소 칸은 값을 직접 입력하지 않고 [주소찾기]로만 넣으므로 LookupField(조회 버튼 square · '주소찾기')로 그린다
/** 예시 주소 (Figma 예시 값) */
export const BILL_ADDR = '(13529) 경기 성남시 분당구 판교역로 166 (백현동, 카카오 판교)';
/** 주소 칸: 텍스트필드 + [주소찾기] 버튼 (Figma TC-content_input 유형 '텍스트필드+버튼') */
const AddrField = ({ value, label, onFind }: { value?: string; label: string; onFind?: () => void }) => (
  <LookupField size="medium" actionType="square" actionLabel="주소찾기" value={value ?? ''} placeholder="주소찾기로 입력" onSearch={onFind} aria-label={label} width="100%" />
);
/** ① 입력폼 · 인라인 편집 안: 편집 중인 행의 주소 셀에서 [주소찾기]를 누르면 바로 주소찾기 팝업 */
export function AddrEditRow({ n = off, addr, onFind }: { n?: Nf; addr?: string; onFind?: () => void }) {
  return n(
    '1-5',
    <Card pad={0} style={{ overflow: 'hidden' }}>
      <Pin marks={pinIf(n, '1-5-1', '[data-part="actionButton"]')}>
        <DataGrid
          cols={[{ label: '구분', w: w(2.5) }, { label: '요금제', w: w(4.5) }, { label: '전화번호', w: w(4.5) }, { label: '설치 주소' }]}
          active={{ 0: 'new' }}
          rows={[
            [
              '신규',
              <Select size="medium" aria-label="요금제" state="selected" options={['5GX 레귤러', '5GX 프라임']} defaultValue="5GX 레귤러" width="100%" minWidth={0} />,
              <TextField size="medium" aria-label="전화번호" defaultValue="010-7171-2860" showClear={false} width="100%" />,
              <AddrField value={addr} label="설치 주소" onFind={onFind} />,
            ],
          ]}
        />
      </Pin>
    </Card>,
  );
}
/** ② 데이터행 안: 읽기 전용 행 오른쪽의 플로팅 버튼(Figma TC-floating Button · action=sidePanel)으로 편집 사이드 패널을 연다 */
export function AddrDataRow({ n = off, addr = BILL_ADDR, onEdit }: { n?: Nf; addr?: string; onEdit?: () => void }) {
  return n(
    '1-6',
    <Card pad={0} style={{ overflow: 'hidden' }}>
      <DataGrid
        cols={[{ label: '청구계정번호', w: w(3.5) }, { label: '청구방법', w: w(2.5) }, { label: '청구주소' }]}
        rows={[
          [
            'BA-20481',
            '우편',
            <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), width: '100%', minWidth: 0 }}>
              {/* GridText 글자 그대로, 넘치면 한 줄 말줄임 (마우스를 올리면 전체) */}
              <span title={addr} style={{ ...textStyle('label-14-400'), ...cut, flex: '1 1 0', minWidth: 0, color: tok('table-cell-color-fg-default') }}>
                {addr}
              </span>
              {n('1-6-1', <Button type="icon" appearance="accent" size="small" icon="line/side-panel" label="청구 계정 변경" onClick={onEdit} />)}
            </div>,
          ],
        ]}
      />
    </Card>,
  );
}
/** ② 의 편집 사이드 패널 (Figma [#b-ps-sidePanel] type=편집 '청구 계정 변경'): 섹션 '기본정보' 안 청구주소 [주소찾기] → 주소찾기 팝업, 하단 취소 · 저장 */
export function AddrEditPanel({ n = off, addr = BILL_ADDR, onFind, onCancel, onSave, onClose }: { n?: Nf; addr?: string; onFind?: () => void; onCancel?: () => void; onSave?: () => void; onClose?: () => void }) {
  return (
    <SidePanel
      title="청구 계정 변경"
      showBadge
      badgeLabel="편집"
      onClose={onClose}
      style={{ height: 'auto', flexShrink: 0 }}
      content={
        <Accordion type="basic" size="medium" title="기본정보" defaultListState="expanded" width="100%">
          <Stack gap={16}>
            <DataItem k="청구계정번호" v="BA-20481" dir="column" />
            <DataItem k="청구방법" v="우편" dir="column" />
            <Stack gap={4}>
              <Text tone="muted">청구주소</Text>
              <Pin marks={pinIf(n, '1-6-2', '[data-part="actionButton"]')}>
                <AddrField value={addr} label="청구주소" onFind={onFind} />
              </Pin>
            </Stack>
          </Stack>
        </Accordion>
      }
      actions={
        <>
          <Button appearance="secondary" size="xlarge" label="취소" onClick={onCancel} style={{ flex: 1 }} />
          {n('1-6-3', <Button appearance="primary" size="xlarge" label="저장" onClick={onSave} style={{ flex: 1 }} />)}
        </>
      }
    />
  );
}
/** 흐름 화살표 (앞 단계 → 다음 단계) */
const Next = ({ dir = 'down' }: { dir?: 'down' | 'right' }) => (
  <span aria-hidden="true" style={{ display: 'flex', justifyContent: 'center', alignSelf: dir === 'right' ? 'center' : 'stretch', flexShrink: 0 }}>
    <Icon name={dir === 'right' ? 'line/arrow-right' : 'line/arrow-down'} size={tok('size-20')} color={tok('color-fg-neutral-faint')} />
  </span>
);

// ---------- 파일 업로드 ----------

export interface UFile {
  id: number;
  name: string;
  mb: string;
  st: 'wait' | 'up' | 'done' | 'err';
  pct?: number;
  why?: string;
}
export const FILE_MAX = 5;
/** 제한 안내 한 줄 (형식 · 용량은 예시 값, TBD) */
const limitText = (types: string, max: number) => `${types} · 파일당 최대 10MB · 최대 ${max}개`;
const LIMIT = limitText('PDF · JPG · PNG', FILE_MAX);
export interface FileActs {
  onRemove?: (id: number) => void;
  onView?: (f: UFile) => void;
}
/** 좁은 자리 한 줄의 버튼: 완료 = 미리보기 + 삭제, 업로드 중 = 전송 취소, 그 밖 = 삭제 */
const FileBtns = ({ f, onRemove, onView }: { f: UFile } & FileActs) => (
  <>
    {f.st === 'done' ? <Button type="iconPlain" size="small" icon="line/visibility" label={`${f.name} 미리보기`} onClick={() => onView?.(f)} /> : null}
    {f.st === 'up' ? <Button type="iconPlain" size="small" icon="line/close" label={`${f.name} 전송 취소`} onClick={() => onRemove?.(f.id)} /> : <Button type="iconPlain" size="small" icon="line/delete" label={`${f.name} 삭제`} onClick={() => onRemove?.(f.id)} />}
  </>
);
/** 파일 형식 아이콘 (Figma ColoredFilePdf · ColoredFileJpg, 그 밖은 문서 아이콘) */
const fileIcon = (name: string) => (/\.pdf$/i.test(name) ? 'colored/file-pdf' : /\.jpe?g$/i.test(name) ? 'colored/file-jpg' : 'colored/paper');
/** 좁은 자리(사이드 패널 안) 한 줄: 둥글기 6 · 상태 표시 없음. 형식 아이콘은 목록형 행과 같다 */
export const FileRow = ({ f, ...acts }: { f: UFile } & FileActs) => (
  <Card pad={0} style={{ borderRadius: tok('radius-6'), padding: `${tok('space-8')} ${tok('space-12')}`, ...(f.st === 'err' ? { background: tok('color-bg-danger-faint') } : {}) }}>
    <Row gap={16}>
      <Icon name={fileIcon(f.name)} size={tok('size-28')} />
      <Stack gap={6} style={{ flex: '1 1 0' }}>
        <Row gap={10}>
          <Text weight={500} style={cut}>
            {f.name}
          </Text>
          <Text size={12} tone="muted" style={nowrap}>
            {f.mb}
          </Text>
          {f.st === 'up' ? (
            <>
              <Grow />
              <Text weight={600} tone="brand">{`${f.pct ?? 0}%`}</Text>
            </>
          ) : null}
        </Row>
        {f.st === 'up' ? <ProgressBar label={`${f.name} 업로드`} value={f.pct ?? 0} width="100%" /> : null}
        {f.why ? (
          <Text size={12} tone="danger">
            {f.why}
          </Text>
        ) : null}
      </Stack>
      <Row gap={16} style={{ flexShrink: 0 }}>
        <FileBtns f={f} {...acts} />
      </Row>
    </Row>
  </Card>
);
/** 파일 상태 → DS FileUploadItem status */
const FST = { wait: 'waiting', up: 'uploading', done: 'completed', err: 'error' } as const;
/** 목록형 행 버튼 번호 자리 (FileUploadItem 안쪽 버튼) */
const ITEM_BTN: [string, string][] = [
  ['1-2-1', '.ds-file-upload-item__viewButton'],
  ['1-2-2', '.ds-file-upload-item__removeButton'],
  ['1-2-3', '.ds-file-upload-item__cancelButton'],
];
/**
 * 목록형 파일 한 줄 = DS FileUploadItem. Figma 마스터 행과 짜임이 같다: 형식 아이콘 · 이름 | 크기 · 진행률(업로드중 · 완료 100%) · 상태 · 버튼(대기 · 오류 = 삭제, 완료 = 미리보기 + 삭제, 업로드중 = 취소).
 * 상태 표시는 마스터의 Tag 대신 FileUploadItem이 정한 Badge(대기 · 업로드중 · 완료 · 오류)를 그대로 쓴다. 오류 행 바탕은 마스터대로 red/100
 */
export const FileItem = ({ f, marks = [], onRemove, onView }: { f: UFile; marks?: Mark[] } & FileActs) => (
  <Pin marks={marks}>
    <FileUploadItem
      status={FST[f.st]}
      fileName={f.name}
      fileSize={f.mb}
      value={f.pct ?? 0}
      errorMessage={f.why ?? '전송에 실패했습니다.'}
      icon={fileIcon(f.name)}
      onRemove={() => onRemove?.(f.id)}
      onCancel={() => onRemove?.(f.id)}
      onView={() => onView?.(f)}
      style={{ width: '100%', ...(f.st === 'err' ? { background: tok('color-red-100') } : {}) }}
    />
  </Pin>
);
/**
 * 드롭존 (둥글기 12 · 안 여백 48/24, Figma 마스터: Neutral/300 점선 · 파일 추가 컬러 아이콘 · [파일 선택] accent large). 버튼이 기본, 끌어다 놓기는 보조. 개수 상한이면 비활성.
 * 드래그오버는 가이드대로 실선 · 강조 색이고 문구는 그대로다. DS FileDropzone은 드래그오버가 회색 바탕 · 점선이고 버튼이 medium이라 마스터 · 가이드에 맞춰 여기서 조립한다
 */
export const DropZone = ({ n = off, disabled, over, limit = LIMIT, onPick }: { n?: Nf; disabled?: boolean; over?: boolean; limit?: string; onPick?: () => void }) => (
  <div
    aria-disabled={disabled || undefined}
    style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tok('space-16'), padding: `${tok('size-48')} ${tok('space-24')}`, borderRadius: tok('radius-12'), border: `${tok('border-width-1')} ${over ? 'solid' : 'dashed'} ${tok(over ? 'color-border-brand-strong-default' : 'color-border-neutral-strong')}`, background: tok(disabled ? 'color-bg-neutral-disabled' : over ? 'color-bg-brand-faint-default' : 'color-bg-base'), textAlign: 'center' }}
  >
    <Icon name="colored/file-add" size={tok('size-48')} />
    <Stack gap={4} align="center">
      <Text size={16} weight={500}>
        파일을 이곳에 끌어다 놓거나, [파일 선택] 버튼을 눌러 첨부해주세요.
      </Text>
      <Text tone="muted">{limit}</Text>
    </Stack>
    {n('1-1-1', <Button appearance="accent" size="large" label="파일 선택" disabled={disabled} onClick={onPick} />)}
  </div>
);
/** 위험 아이콘 + 한 줄 안내 (거절 사유 · 검증 중단) */
const Notice = ({ children, tone = 'muted' }: { children: string; tone?: 'muted' | 'danger' }) => (
  <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}>
    <Icon name="colored/error" size={tok('size-16')} />
    <Text tone={tone}>{children}</Text>
  </div>
);
/** 팝업 하단 버튼 (취소 · 확인) */
const FileFoot = ({ n = off, ready, onCancel, onOk }: { n?: Nf; ready?: boolean; onCancel?: () => void; onOk?: () => void }) => (
  <>
    {n(
      '1-4',
      <Row gap={8}>
        {n('1-4-1', <Button appearance="secondary" size="xlarge" label="취소" onClick={onCancel} />)}
        {n('1-4-2', <Button appearance="primary" size="xlarge" label="확인" disabled={!ready} onClick={onOk} />)}
      </Row>,
    )}
  </>
);
/**
 * 인라인형(card · list) 틀: 팝업 틀 없이 본문 폭에 놓는다(Figma 새 변형 card · list, 1386 폭). 머리는 제목(heading 20/700)만,
 * 하단 버튼 줄(취소 · 확인)이 없다 — 첨부는 화면의 [저장]을 누를 때 함께 보낸다
 */
const FileInline = ({ title = '파일 업로드', children }: { title?: string; children: ReactNode }) => (
  <Card pad={0} style={{ width: '100%' }}>
    <div style={{ padding: `${tok('space-24')} ${tok('space-24')} 0`, ...textStyle('heading-20-700'), color: tok('overlay-title-color-fg-default') }}>{title}</div>
    <Stack gap={16} style={{ padding: `${tok('space-20')} ${tok('space-24')} ${tok('space-24')}` }}>
      {children}
    </Stack>
  </Card>
);
export interface FilePopProps extends FileActs {
  n?: Nf;
  files: UFile[];
  reject?: string;
  over?: boolean;
  ready?: boolean;
  /** 인라인형(card · list): 팝업 없이 본문 폭, 하단 버튼 없음 */
  inline?: boolean;
  /** 최대 개수 (기본 FILE_MAX) */
  max?: number;
  onPick?: () => void;
  onClose?: () => void;
  onOk?: () => void;
}
/** 목록형 본문: 영역 제목 → 드롭존 → 거절 사유 → 파일 목록 */
function FileListBody({ n = off, files, reject, over, max = FILE_MAX, onPick, onRemove, onView }: FilePopProps) {
  // 버튼 번호는 그 버튼이 처음 나오는 줄에만
  const first: Record<string, number> = { '1-2-1': files.findIndex((f) => f.st === 'done'), '1-2-2': files.findIndex((f) => f.st !== 'up'), '1-2-3': files.findIndex((f) => f.st === 'up') };
  return (
    <>
      <Text weight={600}>첨부 서류</Text>
      {n('1-1', <DropZone n={n} disabled={files.length >= max} over={over} limit={limitText('PDF · JPG · PNG', max)} onPick={onPick} />)}
      {reject ? n('1-3', <Notice>{reject}</Notice>) : null}
      {files.length
        ? n(
            '1-2',
            <Stack gap={12}>
              {files.map((f, i) => (
                <FileItem key={f.id} f={f} marks={ITEM_BTN.filter(([k]) => first[k] === i).flatMap(([k, sel]) => pinIf(n, k, sel))} onRemove={onRemove} onView={onView} />
              ))}
            </Stack>,
          )
        : null}
    </>
  );
}
/** 목록형: 팝업(listPopup · sidePopup) 또는 인라인(list) */
export function FileListPop({ inline, ready, onClose, onOk, ...rest }: FilePopProps) {
  const body = <FileListBody {...rest} />;
  return inline ? (
    <FileInline>{body}</FileInline>
  ) : (
    <Pop size="medium" title="파일 업로드" onClose={onClose} footer={<FileFoot n={rest.n} ready={ready} onCancel={onClose} onOk={onOk} />}>
      {body}
    </Pop>
  );
}
/**
 * 가로로 넘치는 줄: 브라우저 스크롤바 대신 Figma 마스터처럼 DS Scrollbar(가로 · large)를 아래에 둔다. 넘칠 때만 보이고,
 * 줄은 휠 · 터치패드 · 키보드 포커스로, 막대는 누르거나 끌어서 옮긴다
 */
function HScroll({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState({ ratio: 100, pos: 0 });
  const sync = () => {
    const el = box.current;
    if (!el) return;
    const over = el.scrollWidth - el.clientWidth;
    const ratio = Math.min(100, (el.clientWidth / Math.max(1, el.scrollWidth)) * 100);
    const pos = over > 0 ? (el.scrollLeft / over) * 100 : 0;
    setBar((b) => (b.ratio === ratio && b.pos === pos ? b : { ratio, pos }));
  };
  useLayoutEffect(() => {
    sync();
    const ro = new ResizeObserver(sync);
    if (box.current) ro.observe(box.current);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, []);
  const drag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = box.current;
    if (!el || (e.type === 'pointermove' && !e.currentTarget.hasPointerCapture(e.pointerId))) return;
    if (e.type === 'pointerdown') e.currentTarget.setPointerCapture(e.pointerId);
    const b = e.currentTarget.getBoundingClientRect();
    el.scrollLeft = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * (el.scrollWidth - el.clientWidth);
  };
  return (
    <Stack gap={8}>
      <div ref={box} onScroll={sync} style={{ overflowX: 'auto', scrollbarWidth: 'none', minWidth: 0 }}>
        <div ref={track} style={{ display: 'flex', gap: tok('space-12'), width: 'max-content' }}>
          {children}
        </div>
      </div>
      {bar.ratio < 100 ? (
        <div onPointerDown={drag} onPointerMove={drag} style={{ alignSelf: 'flex-start', cursor: 'pointer', touchAction: 'none' }}>
          <Scrollbar direction="horizontal" size="large" thumbRatio={bar.ratio} position={bar.pos} />
        </div>
      ) : null}
    </Stack>
  );
}
/** 카드 한 장: 썸네일(위) + 정보(아래 80). Figma 146×188 */
const cardCell: CSSProperties = { display: 'flex', flexDirection: 'column', flexShrink: 0, width: `calc(${tok('size-72')} * 2)`, height: `calc(${tok('size-64')} * 3)`, boxSizing: 'border-box', borderRadius: tok('radius-12'), overflow: 'hidden' };
/** 썸네일 위 버튼 (Figma 24 진한 바탕 · 흰 아이콘 = DS Button icon · overlay · xsmall): 완료 = 미리보기 + 삭제, 업로드 중 = 전송 취소, 그 밖 = 삭제. 삭제 아이콘은 마스터대로 Close */
const CardBtns = ({ f, onRemove, onView }: { f: UFile } & FileActs) => (
  <>
    {f.st === 'done' ? <Button type="icon" appearance="overlay" size="xsmall" icon="line/visibility" label={`${f.name} 미리보기`} onClick={() => onView?.(f)} /> : null}
    <Button type="icon" appearance="overlay" size="xsmall" icon="line/close" label={`${f.name} ${f.st === 'up' ? '전송 취소' : '삭제'}`} onClick={() => onRemove?.(f.id)} />
  </>
);
/** 카드형 본문: 영역 제목 → 썸네일 줄(끝에 추가 칸, 넘치면 가로 스크롤) → 거절 사유 → 제한 안내 */
function FileCardBody({ n = off, files, reject, max = FILE_MAX, onPick, onRemove, onView }: FilePopProps) {
  return (
    <>
      <Text weight={600}>이미지</Text>
      <HScroll>
        {files.map((f) => {
          const bad = f.st === 'err';
          const bd = `${tok('border-width-1')} solid ${tok(bad ? 'color-border-danger-strong' : 'color-border-neutral-strong')}`;
          return (
            <div key={f.id} style={{ ...cardCell, border: bd }}>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '1 1 0', minHeight: 0, borderBottom: bd, background: tok(bad ? 'color-red-100' : 'color-bg-neutral-faint') }}>
                <Icon name="line/fullscreen" size={tok('size-24')} color={tok(bad ? 'color-fg-danger-strong' : 'color-fg-neutral-faint')} />
                <span style={{ position: 'absolute', top: tok('space-8'), right: tok('space-8'), display: 'flex', gap: tok('space-4') }}>
                  <CardBtns f={f} onRemove={onRemove} onView={onView} />
                </span>
              </div>
              {/* 정보 칸 높이는 고정(Figma 80). 진행률 글이 줄바꿈되면 이름 줄이 눌려 잘리므로 글은 한 줄로 두고 막대가 남는 폭을 쓴다 */}
              <Stack gap={4} style={{ flexShrink: 0, height: tok('size-82'), boxSizing: 'border-box', padding: tok('space-10') }}>
                <Text weight={600} style={{ ...cut, flexShrink: 0 }}>
                  {f.name}
                </Text>
                <Text size={12} tone={bad ? 'danger' : 'muted'} style={{ flexShrink: 0 }}>
                  {f.why ?? f.mb}
                </Text>
                {f.st === 'up' ? (
                  <Row gap={8} style={{ flexShrink: 0 }}>
                    <ProgressBar label={`${f.name} 업로드`} value={f.pct ?? 0} width="100%" style={{ flex: '1 1 0', minWidth: 0 }} />
                    <Text size={12} weight={600} tone="brand" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>{`${f.pct ?? 0}%`}</Text>
                  </Row>
                ) : null}
              </Stack>
            </div>
          );
        })}
        {/* 추가 칸 = DS ImageAddButton (점선 칸 · + · 글). 높이만 카드에 맞춘다 */}
        {files.length < max ? n('1-1-2', <ImageAddButton label="추가" onClick={onPick} style={{ height: cardCell.height }} />) : null}
      </HScroll>
      {reject ? <Notice>{reject}</Notice> : null}
      <Text tone="muted">{limitText('JPG · PNG', max)}</Text>
    </>
  );
}
/** 카드형: 팝업(cardPopup · 기본값) 또는 인라인(card) */
export function FileCardPop({ inline, ready, onClose, onOk, ...rest }: FilePopProps) {
  const body = <FileCardBody {...rest} />;
  return inline ? (
    <FileInline>{body}</FileInline>
  ) : (
    <Pop title="파일 업로드" onClose={onClose} footer={<FileFoot n={rest.n} ready={ready} onCancel={onClose} onOk={onOk} />}>
      {body}
    </Pop>
  );
}

// ---------- 엑셀 업로드 ----------

export interface XRow {
  no: number;
  phone: string;
  type: string;
  limit: string;
  err?: string;
}
const XERR: Record<number, string> = { 3: '필수값 누락 (제한 수)', 8: '중복된 회선번호', 14: '날짜 형식 오류' };
export const XROWS: XRow[] = Array.from({ length: 20 }, (_, i) => ({ no: i + 1, phone: `010-****-${1204 + i * 37}`, type: ['이동전화', '인터넷', '태블릿'][i % 3], limit: i === 3 ? '-' : `${(i % 4) + 2}회선`, err: XERR[i] }));
export type XFilter = '전체' | '정상' | '오류';
export interface ExcelPopProps {
  n?: Nf;
  step: 'default' | 'validating' | 'result' | 'error';
  open?: boolean;
  file?: string;
  mode?: string;
  dup?: string;
  pct?: number;
  filter?: XFilter;
  page?: number;
  rows?: XRow[];
  onOpen?: () => void;
  onMode?: (v: string) => void;
  onDup?: (v: string) => void;
  onFile?: () => void;
  onCheck?: () => void;
  onStop?: () => void;
  onBack?: () => void;
  onFilter?: (v: XFilter) => void;
  onPage?: (p: number) => void;
  onUpload?: () => void;
  onDown?: (what: string) => void;
  onClose?: () => void;
}
const XPAGE = 5;
export function ExcelPop({ n = off, step, open, file = '', mode = 'except', dup = 'error', pct = 0, filter = '전체', page = 1, rows = XROWS, onOpen, onMode, onDup, onFile, onCheck, onStop, onBack, onFilter, onPage, onUpload, onDown, onClose }: ExcelPopProps) {
  const busy = step === 'validating';
  const bad = rows.filter((r) => r.err);
  const good = rows.length - bad.length;
  const list = filter === '전체' ? rows : filter === '오류' ? bad : rows.filter((r) => !r.err);
  const shown = list.slice((page - 1) * XPAGE, page * XPAGE);
  const opt = (label: string, el: ReactNode) => (
    <Row gap={16} style={{ minHeight: tok('size-32') }}>
      <Text weight={500} style={{ ...nowrap, width: w(3.5) }}>
        {label}
      </Text>
      {el}
    </Row>
  );
  return (
    <Pop
      title="엑셀 업로드"
      onClose={onClose}
      footer={
        busy
          ? n(
              '1-5',
              <Row gap={8}>
                {n('1-5-1', <Button appearance="danger" size="xlarge" label="검사 중지" onClick={onStop} />)}
                {n('1-5-2', <Button appearance="secondary" size="xlarge" label="백그라운드에서 진행" onClick={onBack} />)}
              </Row>,
            )
          : undefined
      }
    >
      {n(
        '1-1',
        <Stack gap={10}>
          <Row style={{ minHeight: tok('size-36') }}>
            {n('1-1-1', <Button type="text" size="medium" label="업로드 안내 · 옵션" showTrailingIcon trailingIcon={open ? 'line/chevron-up' : 'line/chevron-down'} aria-expanded={!!open} onClick={onOpen} />)}
            <Grow />
            {open ? n('1-1-2', <Button appearance="secondary" size="medium" showLeadingIcon leadingIcon="line/download" label="템플릿 다운로드" onClick={() => onDown?.('템플릿')} />) : null}
          </Row>
          {open ? (
            <>
              <Stack gap={4}>
                {['업로드 가능 파일 : xlsx, xls, xlsm, xlsb, csv, tsv, ods, numbers', '지정된 템플릿 양식에 맞춰 작성한 엑셀 파일만 업로드할 수 있습니다.', '파일 업로드 후 유효성 검사를 통과한 건만 리스트에 반영됩니다.'].map((t) => (
                  <Text key={t}>{`· ${t}`}</Text>
                ))}
              </Stack>
              <Card pad={0} style={box12}>
                <Stack gap={8}>
                  {opt('Validation 방식', n('1-1-3', <RadioGroup size="medium" aria-label="Validation 방식" value={mode} onValueChange={onMode} disabled={busy} options={[{ value: 'except', label: '예외 처리 방식' }, { value: 'strict', label: '무결성 검증 방식' }]} />))}
                  {opt('중복 데이터 처리', n('1-1-4', <RadioGroup size="medium" aria-label="중복 데이터 처리" value={dup} onValueChange={onDup} disabled={busy} options={[{ value: 'error', label: '오류처리' }, { value: 'skip', label: '건너뛰기' }, { value: 'over', label: '덮어쓰기' }]} />))}
                </Stack>
              </Card>
            </>
          ) : null}
        </Stack>,
      )}
      {n(
        '1-2',
        <Row gap={8}>
          {n('1-2-1', <Button appearance="secondary" size="large" label="파일 선택" disabled={busy} onClick={onFile} />)}
          <Area style={{ flex: '1 1 0' }}>
            <TextField size="large" aria-label="선택한 파일" value={file} disabled placeholder="" width="100%" />
          </Area>
          {n('1-2-2', <Button appearance="accent" size="large" label="유효성 검사" disabled={busy || !file} onClick={onCheck} />)}
        </Row>,
      )}
      {busy
        ? n(
            '1-3',
            <Card tone="faint" pad={0} style={{ border: 0, borderRadius: tok('radius-12'), padding: `${tok('space-24')} ${tok('space-40')}` }}>
              <Stack gap={16}>
                <Stack gap={12}>
                  <Row>
                    <Text size={16} weight={600}>
                      유효성 검사 진행 중
                    </Text>
                    <Grow />
                    <Text size={16} weight={600} tone="brand">{`${pct}%`}</Text>
                  </Row>
                  <ProgressBar label="유효성 검사" value={pct} width="100%" />
                </Stack>
                <Text size={12} tone="muted">
                  * 검사하는 동안 다른 업무를 진행하려면 [백그라운드에서 진행]을 눌러주세요. 팝업을 닫아도 검사는 계속되며, 완료 시 알림으로 알려드립니다. 검사를 멈추려면 [검사 중지]를 누르세요.
                </Text>
              </Stack>
            </Card>,
          )
        : null}
      {step === 'error' ? n('1-4-4', <Notice tone="danger">오류가 발견되어 검증을 중단했습니다.</Notice>) : null}
      {step === 'result' || step === 'error'
        ? n(
            '1-4',
            <Area>
              <Row gap={10} style={actBar}>
                {n(
                  '1-4-1',
                  <Row gap={10}>
                    {(
                      [
                        ['전체', rows.length],
                        ['정상', good],
                        ['오류', bad.length],
                      ] as const
                    ).map(([k, c]) => (
                      <FilterChip key={k} size="medium" type="count" label={k} count={String(c)} selection={filter === k ? 'selected' : 'unselected'} onSelectionChange={() => onFilter?.(k)} />
                    ))}
                  </Row>,
                )}
                <Grow />
                {n('1-4-2', <Button appearance="secondary" size="medium" showLeadingIcon leadingIcon="line/download" label="오류행 다운로드" onClick={() => onDown?.('오류행')} />)}
              </Row>
              <DataGrid
                cols={[{ label: 'No.', align: 'center', w: tok('size-64') }, { label: '회선번호', w: '1.5fr' }, { label: '회선 유형' }, { label: '제한 수' }, { label: '검증', align: 'center', w: tok('size-82') }, { label: '오류 사유', w: '1.8fr' }]}
                rows={shown.map((r) => [
                  String(r.no),
                  r.phone,
                  r.type,
                  r.limit,
                  <Badge key="b" type="basic" tone={r.err ? 'danger' : 'success'} label={r.err ? '오류' : '정상'} showLeadingIcon={false} />,
                  r.err ? (
                    <Text key="e" tone="danger">
                      {r.err}
                    </Text>
                  ) : (
                    '-'
                  ),
                ])}
              />
              <div style={{ ...statBar, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
                <span />
                {n('1-4-3', <Pagination page={page} total={Math.max(1, Math.ceil(list.length / XPAGE))} showBoundaryControls={false} onPageChange={onPage} aria-label="검증 결과 페이지" />)}
                <Row justify="flex-end">{step === 'result' ? n('1-5-3', <Button appearance="primary" size="medium" showLeadingIcon leadingIcon="line/upload" label={`정상 ${good}건 업로드`} onClick={onUpload} />) : null}</Row>
              </div>
            </Area>,
          )
        : null}
    </Pop>
  );
}

// ---------- 다운로드 설정 ----------

export const REASONS = ['업무 보고', '고객 요청', '기타'];
/** 비밀번호 조건 (이름, 충족 여부) */
export const pwRules = (a: string, b: string): [string, boolean][] => [
  ['8자 이상', a.length >= 8],
  ['영문', /[a-z]/i.test(a)],
  ['숫자', /\d/.test(a)],
  ['특수문자', /[^a-z0-9]/i.test(a)],
  ['두 칸 일치', !!a && a === b],
];
export interface DownPopProps {
  n?: Nf;
  mask?: string;
  reason?: string;
  why?: string;
  pw?: string;
  pw2?: string;
  onMask?: (v: string) => void;
  onReason?: (v: string) => void;
  onWhy?: (v: string) => void;
  onPw?: (v: string) => void;
  onPw2?: (v: string) => void;
  onOk?: () => void;
  onClose?: () => void;
}
export function DownPop({ n = off, mask = 'mask', reason = '', why = '', pw = '', pw2 = '', onMask, onReason, onWhy, onPw, onPw2, onOk, onClose }: DownPopProps) {
  const rules = pwRules(pw, pw2);
  const etc = reason === '기타';
  const raw = mask === 'raw';
  const ready = !!reason && (!etc || !!why.trim()) && rules.every((r) => r[1]);
  return (
    <Pop
      title="다운로드 설정"
      onClose={onClose}
      footer={n(
        '1-5',
        <Row gap={8}>
          {n('1-5-1', <Button appearance="secondary" size="xlarge" label="취소" onClick={onClose} />)}
          {n('1-5-2', <Button appearance="primary" size="xlarge" showLeadingIcon leadingIcon="line/download" label={raw ? '다운로드 요청' : '다운로드'} disabled={!ready} onClick={onOk} />)}
        </Row>,
      )}
    >
      {n(
        '1-1',
        <Card pad={0} style={box12}>
          <Row gap={16}>
            <Icon name="colored/paper" size={tok('size-28')} />
            <Text weight={500} style={cut}>{`청구내역조회_20261222_143000${raw ? '_해제' : ''}.xlsx`}</Text>
            <Text size={12} tone="muted" style={nowrap}>
              조회 결과 전체 · 42건
            </Text>
          </Row>
        </Card>,
      )}
      {n(
        '1-2',
        <Stack gap={8}>
          <Text weight={500} tone="muted">
            개인정보 칼럼을 어떻게 받을지 고릅니다.
          </Text>
          <RadioGroup size="medium" aria-label="개인정보 마스킹" value={mask} onValueChange={onMask} options={[{ value: 'mask', label: '마스킹한 파일 (바로 받습니다.)' }, { value: 'raw', label: '해제한 파일 (승인 후 알림에서 받습니다.)' }]} style={{ minHeight: tok('size-32') }} />
        </Stack>,
      )}
      <Divider length="100%" />
      {n(
        '1-3',
        <Stack gap={8}>
          <Text weight={500} tone="muted">
            다운로드 사유 - 다운로드 이력에 함께 남습니다.
          </Text>
          {n(
            '1-3-1',
            <Area>
              <Select size="medium" aria-label="사유코드" importance="required" value={reason} onChange={onReason} options={REASONS} placeholder="사유코드 선택" width="100%" />
            </Area>,
          )}
          {etc
            ? n(
                '1-3-2',
                <Area>
                  <TextField size="medium" aria-label="상세 사유" importance="required" value={why} onChange={onWhy} placeholder="상세 사유 입력" width="100%" />
                </Area>,
              )
            : null}
        </Stack>,
      )}
      <Divider length="100%" />
      {n(
        '1-4',
        <Stack gap={16}>
          <Stack gap={10}>
            <Text weight={500} tone="muted">
              파일보호 - 파일을 열 때 쓸 비밀번호를 정합니다.
            </Text>
            {n(
              '1-4-1',
              <Area>
                <PasswordField size="large" aria-label="비밀번호" importance="required" value={pw} onChange={onPw} placeholder="비밀번호 입력" width="100%" autoComplete="new-password" />
              </Area>,
            )}
          </Stack>
          {n(
            '1-4-2',
            <Area>
              <PasswordField size="large" aria-label="비밀번호 확인" importance="required" value={pw2} onChange={onPw2} placeholder="비밀번호 다시 입력" width="100%" autoComplete="new-password" />
            </Area>,
          )}
          <Row gap={16} wrap>
            {rules.map(([t, ok]) => (
              <Row key={t} gap={6}>
                {/* 충족 = 성공, 아직 = 안내, 두 칸이 다르면 오류 (Figma 마스터의 아이콘 세 가지) */}
                <Icon name={ok ? 'colored/success' : t === '두 칸 일치' && pw2 ? 'colored/error' : 'colored/info'} size={tok('size-16')} />
                <Text weight={500} tone="muted">
                  {t}
                </Text>
              </Row>
            ))}
          </Row>
        </Stack>,
      )}
      {raw ? <Callout tone="info" layout="horizontal" showTitle title="승인 필요" showDescription description="개인정보를 해제한 파일은 승인 후 알림에서 받습니다." showClose={false} style={{ width: '100%' }} /> : null}
    </Pop>
  );
}

// ---------- 테이블 전체보기 ----------

export interface Bill {
  no: number;
  ym: string;
  type: string;
  name: string;
  won: number;
  st: string;
  day: string;
}
export const BILLS: Bill[] = Array.from({ length: 42 }, (_, i) => {
  const mm = String(12 - (i % 12)).padStart(2, '0');
  return { no: i + 1, ym: `2026-${mm}`, type: ['모바일', '인터넷', 'IPTV'][i % 3], name: ['5G 프리미엄', '기가 인터넷', 'IPTV 스탠다드'][i % 3], won: [70000, 107000, 24000, 61000, 98000, 135000, 52000][i % 7], st: ['완납', '미납', '부분납'][i % 3], day: i % 3 === 1 ? '-' : `2026-${mm}-25` };
});
/** 열 이름 · 정렬 · 폭 비율 (Figma 64 · 200 · 200 · 268 · 160 · 140 · 200) */
const BILL_COLS: [string, 'left' | 'center' | 'right', string][] = [
  ['No.', 'center', tok('size-64')],
  ['청구년월', 'center', 'minmax(max-content, 200fr)'],
  ['상품유형', 'left', 'minmax(max-content, 200fr)'],
  ['상품명', 'left', 'minmax(max-content, 268fr)'],
  ['청구금액', 'right', 'minmax(max-content, 160fr)'],
  ['납부상태', 'center', 'minmax(max-content, 140fr)'],
  ['납부일', 'center', 'minmax(max-content, 200fr)'],
];
/** 머리글이 위에 고정되는 표 (GridHeader · GridCell). 배율은 표에만 걸린다 */
const BillTable = ({ rows, zoom, h, onZoom }: { rows: Bill[]; zoom: number; h: string; onZoom?: (v: number) => void }) => (
  <div
    // Ctrl + 휠은 브라우저 확대를 막아야 해서 직접 건다 (React onWheel은 passive)
    ref={(el) => {
      if (el) el.onwheel = onZoom ? (e) => { if (e.ctrlKey) { e.preventDefault(); onZoom(zoom + (e.deltaY < 0 ? 10 : -10)); } } : null;
    }}
    tabIndex={0}
    role="region"
    aria-label="청구 내역 표"
    style={{ height: h, overflow: 'auto', borderBottom: line }}
  >
    <div style={{ zoom: zoom / 100, display: 'grid', gridTemplateColumns: BILL_COLS.map((c) => c[2]).join(' ') }}>
      {BILL_COLS.map(([label, align]) => (
        <div key={label} style={{ position: 'sticky', top: 0, zIndex: 1, minWidth: 0 }}>
          <GridHeader label={label} align={align} showSort={false} width="100%" />
        </div>
      ))}
      {rows.map((r) =>
        [String(r.no), r.ym, r.type, r.name, r.won.toLocaleString('ko-KR'), r.st, r.day].map((v, i) => (
          <GridCell key={`${r.no}-${i}`} align={BILL_COLS[i][1]} width="100%">
            {i === 4 ? <GridNumber value={v} /> : <GridText text={v} align={BILL_COLS[i][1]} />}
          </GridCell>
        )),
      )}
    </div>
    {rows.length ? null : (
      <Stack align="center" style={{ padding: tok('space-40') }}>
        <Text tone="muted">조회 결과가 없습니다.</Text>
      </Stack>
    )}
  </div>
);
export interface FullPopProps {
  n?: Nf;
  zoom?: number;
  st?: string;
  q?: string;
  kind?: string;
  page?: number;
  per?: number;
  rows?: Bill[];
  h?: string;
  onZoom?: (v: number) => void;
  onSt?: (v: string) => void;
  onQ?: (v: string) => void;
  onReset?: () => void;
  onSearch?: () => void;
  onKind?: (v: string) => void;
  onPage?: (p: number) => void;
  onPer?: (v: number) => void;
  onAct?: (what: string) => void;
  onClose?: () => void;
}
export function FullPop({ n = off, zoom = 100, st = '', q = '', kind = '전체', page = 1, per = 10, rows = BILLS, h = w(9), onZoom, onSt, onQ, onReset, onSearch, onKind, onPage, onPer, onAct, onClose }: FullPopProps) {
  return (
    <Pop
      size="large"
      title="전체보기"
      badge="Ctrl + 마우스 휠로 표 확대 / 축소"
      marks={
        n !== off
          ? [
              { n: '1-1', sel: '.ds-modal__header' },
              { n: '1-1-4', sel: '.ds-modal__close', mode: 'small' },
            ]
          : []
      }
      onClose={onClose}
      actions={
        <Row gap={10} style={{ marginRight: tok('space-16') }}>
          {n('1-1-1', <Button type="iconPlain" size="medium" icon="line/plus" label="확대" onClick={() => onZoom?.(zoom + 10)} />)}
          <span aria-live="polite">
            <Text size={12} weight={500} tone="muted">{`${zoom}%`}</Text>
          </span>
          {n('1-1-2', <Button type="iconPlain" size="medium" icon="line/minus" label="축소" onClick={() => onZoom?.(zoom - 10)} />)}
          <span style={{ width: tok('space-8') }} />
          {n('1-1-3', <Button type="text" size="medium" showLeadingIcon leadingIcon="line/retry" label="초기화" onClick={() => onZoom?.(100)} />)}
        </Row>
      }
    >
      {n(
        '1-2',
        <Card tone="faint" pad={0} style={{ border: 0, borderRadius: tok('radius-12'), padding: `${tok('space-16')} ${tok('space-24')}` }}>
          <Row gap={10}>
            <Text weight={500} style={{ ...nowrap, marginRight: tok('space-6') }}>
              조회조건
            </Text>
            {n('1-2-1', <Select size="large" aria-label="납부상태" value={st} onChange={onSt} options={['완납', '미납', '부분납']} placeholder="상태 선택" width={w(5)} minWidth={0} />)}
            {n('1-2-2', <TextField size="large" aria-label="검색어" value={q} onChange={onQ} onKeyDown={(e) => e.key === 'Enter' && onSearch?.()} placeholder="검색어 입력" width={w(5)} />)}
            <Grow />
            {n('1-2-3', <Button type="text" size="medium" showLeadingIcon leadingIcon="line/retry" label="초기화" onClick={onReset} />)}
            {n('1-2-4', <Button appearance="base" size="large" showLeadingIcon leadingIcon="line/search" label="조회" onClick={onSearch} />)}
          </Row>
        </Card>,
      )}
      {n(
        '1-3',
        <Stack gap={10}>
          <Row justify="flex-end">{n('1-3-1', <Button appearance="primary" size="medium" showLeadingIcon leadingIcon="line/side-panel" label="등록" onClick={() => onAct?.('등록')} />)}</Row>
          <Row gap={8} style={actBar}>
            {n(
              '1-3-2',
              <Row gap={8}>
                {['전체', '모바일', '인터넷', 'IPTV'].map((k) => (
                  <FilterChip key={k} size="medium" label={k} selection={k === kind ? 'selected' : 'unselected'} onSelectionChange={() => onKind?.(k)} />
                ))}
              </Row>,
            )}
            <Grow />
            {n('1-3-3', <Button appearance="secondary" size="medium" showLeadingIcon leadingIcon="line/download" label="엑셀 다운로드" onClick={() => onAct?.('엑셀 다운로드')} />)}
          </Row>
        </Stack>,
      )}
      {n('1-4', <BillTable rows={rows.slice((page - 1) * per, page * per)} zoom={zoom} h={h} onZoom={onZoom} />)}
      {n(
        '1-5',
        <div style={{ ...statBar, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
          <Row gap={2} style={nowrap}>
            <Text style={{ marginRight: tok('space-4') }}>총</Text>
            <Text weight={600} tone="brand">
              {rows.length}
            </Text>
            <Text>건</Text>
          </Row>
          {n('1-5-1', <Pagination page={page} total={Math.max(1, Math.ceil(rows.length / per))} showBoundaryControls={false} onPageChange={onPage} aria-label="목록 페이지" />)}
          <Row gap={8} justify="flex-end">
            {n('1-5-2', <Select size="medium" aria-label="목록 개수" value={String(per)} onChange={(v) => onPer?.(Number(v))} options={[10, 20, 50].map((x) => ({ value: String(x), label: `${x}개씩 보기` }))} width={w(3.5)} minWidth={0} />)}
            {n('1-5-3', <Button appearance="base" size="medium" label="닫기" onClick={onClose} />)}
          </Row>
        </div>,
      )}
    </Pop>
  );
}

// ---------- 가상 키보드용 자동완성 ----------

export const TASKS: [string, string][] = [
  ['요금제 변경', '회선 › 요금제'],
  ['요금 조회', '청구 › 조회'],
  ['요금 납부', '청구 › 수납'],
  ['요금 이의신청', '청구 › 조정'],
  ['명의 변경', '회선 › 명의'],
  ['부가서비스 가입', '회선 › 부가서비스'],
  ['번호이동 요금 정산', '회선 › 번호이동'],
];
/** 일치하는 글자 강조 (브랜드 글자) */
const Hit = ({ text, q }: { text: string; q: string }) => (
  <Text weight={500}>
    {q
      ? text.split(q).map((s, i) => (
          <Fragment key={i}>
            {i ? <span style={{ color: tok('color-fg-brand-strong-default') }}>{q}</span> : null}
            {s}
          </Fragment>
        ))
      : text}
  </Text>
);
export interface KeyboardPopProps {
  n?: Nf;
  q?: string;
  tab?: string;
  onQ?: (v: string) => void;
  onTab?: (v: string) => void;
  onPick?: (name: string) => void;
  onClose?: () => void;
}
/** 왼쪽 250(제목 · 입력 · 슬롯) | 오른쪽(탭 · 결과) 두 칸, 640 × 380. DS Modal은 머리가 전체 폭이라 쓰지 않고 오버레이 토큰으로 틀만 그린다 */
export function KeyboardPop({ n = off, q = '', tab = '0', onQ, onTab, onPick, onClose }: KeyboardPopProps) {
  const pool = tab === '0' ? TASKS : TASKS.filter((t) => t[1].startsWith(tab === '1' ? '회선' : '청구'));
  const hits = q ? pool.filter((t) => t[0].includes(q)) : pool.slice(0, 4);
  return (
    <div role="dialog" aria-label="업무 추가" onKeyDown={(e) => e.key === 'Escape' && onClose && (e.preventDefault(), onClose())} style={{ display: 'grid', gridTemplateColumns: '250fr 390fr', width: '100%', maxWidth: w(16), height: w(9.5), boxSizing: 'border-box', border: line, borderRadius: tok('overlay-radius'), overflow: 'hidden', background: tok('overlay-color-bg-default'), boxShadow: tok('modal-shadow') }}>
      <Stack gap={16} style={{ padding: `${tok('space-20')} ${tok('space-16')}`, background: tok('color-bg-neutral-faint'), borderRight: line }}>
        {n(
          '1-1',
          <Row style={{ minHeight: tok('size-24') }}>
            <Text size={16} weight={600}>
              업무 추가
            </Text>
            <Grow />
            {n('1-1-1', <Button type="iconPlain" size="medium" icon="line/close" label="닫기" onClick={onClose} />)}
          </Row>,
        )}
        {n(
          '1-2',
          <Area>
            <SearchField size="large" aria-label="업무 검색어" value={q} onChange={onQ} placeholder="업무 이름 입력" width="100%" />
          </Area>,
        )}
        {n(
          '1-3',
          <Slot h="large" style={{ flex: '1 1 0', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            커스텀 영역
          </Slot>,
        )}
      </Stack>
      <Stack gap={0} style={{ minHeight: 0 }}>
        {n(
          '1-4',
          <Area style={{ flexShrink: 0, paddingLeft: tok('space-12'), borderBottom: line }}>
            <Tabs type="underline" size="medium" aria-label="결과 분류" items={tabs(['전체', '회선', '청구'])} value={tab} onValueChange={onTab} />
          </Area>,
        )}
        {n(
          '1-5',
          <div style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', padding: `${tok('space-16')} ${tok('space-20')} 0` }}>
            <Text size={12} weight={500} tone="muted">
              {q ? `검색 결과 ${hits.length}건` : '추천 업무'}
            </Text>
            {hits.map(([name, path], i) => (
              <Fragment key={name}>
                {(i ? off : n)(
                  '1-5-1',
                  <button type="button" onClick={() => onPick?.(name)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: tok('space-8'), width: '100%', margin: 0, border: 0, borderBottom: line, padding: `${tok('space-10')} ${tok('space-12')}`, background: 'transparent', font: 'inherit', textAlign: 'left', cursor: 'pointer' }}>
                    <Hit text={name} q={q} />
                    <Text size={12} tone="muted" style={nowrap}>
                      {path}
                    </Text>
                  </button>,
                )}
              </Fragment>
            ))}
            {hits.length ? null : (
              <Stack align="center" style={{ padding: `${tok('space-40')} 0` }}>
                <Text weight={500}>검색 결과가 없습니다.</Text>
              </Stack>
            )}
          </div>,
        )}
      </Stack>
    </div>
  );
}

// ---------- 텍스트 검색 바 ----------

export interface FindBarProps {
  n?: Nf;
  q?: string;
  pos: string;
  col?: string;
  onQ?: (v: string) => void;
  onCol?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onClose?: () => void;
}
/** 검색 바 (둥글기 12 · 안 여백 12/16 · 사이 16) */
export function FindBar({ n = off, q = '', pos, col, onQ, onCol, onPrev, onNext, onClose }: FindBarProps) {
  return (
    <div
      role="search"
      aria-label="표 안에서 찾기"
      onKeyDown={(e) => {
        const enter = e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT';
        if (e.key === 'Escape') onClose?.();
        else if (e.key === 'ArrowDown' || (enter && !e.shiftKey)) onNext?.();
        else if (e.key === 'ArrowUp' || (enter && e.shiftKey)) onPrev?.();
        else return;
        e.preventDefault();
      }}
      style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-16'), padding: `${tok('space-12')} ${tok('space-16')}`, border: line, borderRadius: tok('radius-12'), background: tok('color-bg-base'), boxShadow: tok('shadow-large') }}
    >
      {n('1-1', <SearchField size="large" aria-label="찾을 글자" value={q} onChange={onQ} placeholder="찾을 글자 입력" width={tok('size-274')} />)}
      <Row gap={8}>
        {n(
          '1-2',
          <span aria-live="polite" style={{ minWidth: tok('size-44'), textAlign: 'center' }}>
            <Text weight={500} style={nowrap}>
              {pos}
            </Text>
          </span>,
        )}
        {n('1-3', <Button appearance="base" size="medium" label={col ?? '열을 누르세요'} showTrailingIcon trailingIcon="line/close" aria-pressed={!!col} onClick={onCol} />)}
        {n(
          '1-4',
          <Row gap={8}>
            {n('1-4-1', <Button type="iconPlain" size="medium" icon="line/chevron-up" label="이전 결과" onClick={onPrev} />)}
            {n('1-4-2', <Button type="iconPlain" size="medium" icon="line/chevron-down" label="다음 결과" onClick={onNext} />)}
          </Row>,
        )}
        <Divider direction="vertical" length={tok('size-20')} />
        {n('1-5', <Button type="iconPlain" size="medium" icon="line/close" label="검색 닫기" onClick={onClose} />)}
      </Row>
    </div>
  );
}
export const FIND_COLS = ['상품명', '상품유형', '납부상태', '비고'];
export const FIND_ROWS = [
  ['5G 프리미엄', '모바일', '완납', '5G 요금제 변경'],
  ['기가 인터넷', '인터넷', '미납', '설치 주소 변경'],
  ['5G 스탠다드', '모바일', '완납', '-'],
  ['IPTV 스탠다드', 'IPTV', '부분납', '5G 결합 할인'],
  ['LTE 베이직', '모바일', '미납', '-'],
  ['LTE 라이트', '모바일', '완납', '-'],
];
/** 찾은 자리 '행-열' 목록 (칸 하나 = 결과 하나) */
export const findHits = (q: string, col: number | null) => (q ? FIND_ROWS.flatMap((r, ri) => r.flatMap((v, ci) => ((col === null || col === ci) && v.toLowerCase().includes(q.toLowerCase()) ? [`${ri}-${ci}`] : []))) : []);
/** 찾은 글자를 칠한 표 + 상태바. 행을 걸러 내지 않는다 */
export function FindTable({ q, col = null, cur, onCell, bar, onOpen }: { q: string; col?: number | null; cur?: string; onCell?: (ci: number) => void; bar?: ReactNode; onOpen?: () => void }) {
  const hits = findHits(q, col);
  const paint = (v: string, id: string) => {
    if (!hits.includes(id)) return <GridText text={v} />;
    const at = v.toLowerCase().indexOf(q.toLowerCase());
    const on = id === cur;
    return (
      <Text>
        {v.slice(0, at)}
        <mark aria-current={on || undefined} style={{ color: tok(on ? 'color-fg-neutral-on-inverse' : 'color-fg-neutral-strong-default'), background: tok(on ? 'color-bg-brand-strongest-default' : 'color-bg-brand-muted') }}>
          {v.slice(at, at + q.length)}
        </mark>
        {v.slice(at + q.length)}
      </Text>
    );
  };
  return (
    <Card pad={0} style={{ position: 'relative', overflow: 'hidden' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
        {FIND_COLS.map((c, ci) => (
          <div key={c} onClick={() => onCell?.(ci)} style={{ minWidth: 0 }}>
            <GridHeader label={c} showSort={false} width="100%" />
          </div>
        ))}
        {FIND_ROWS.map((r, ri) =>
          r.map((v, ci) => (
            <div key={`${ri}-${ci}`} onClick={() => onCell?.(ci)} style={{ minWidth: 0 }}>
              <GridCell width="100%">{paint(v, `${ri}-${ci}`)}</GridCell>
            </div>
          )),
        )}
      </div>
      {/* 검색 바는 상태바의 검색 버튼 위에 떠서 표와 겹친다 (표를 밀어내지 않는다) */}
      {bar ? <div style={{ position: 'absolute', right: tok('space-10'), bottom: `calc(${tok('size-64')} - ${tok('space-4')})` }}>{bar}</div> : null}
      <div style={{ ...statBar, display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center' }}>
        <Text>총 18건</Text>
        <Pagination page={1} total={3} showBoundaryControls={false} aria-label="목록 페이지" />
        <Row gap={8} justify="flex-end">
          <Button type="icon" size="medium" icon="line/search" label="표 안에서 찾기" aria-expanded={!!bar} onClick={onOpen} />
          <Button type="icon" size="medium" icon="line/fullscreen" label="전체보기" />
        </Row>
      </div>
    </Card>
  );
}

// ---------- 상태 그림 ----------

const all = mk(true);
const F = (id: number, name: string, mb: string, st: UFile['st'], more?: Partial<UFile>): UFile => ({ id, name, mb, st, ...more });
const XFILE = '회선수제한예외처리_업로드.xlsx';

export const popup: Record<string, FC> = {
  popup_utility: () => (
    <States
      all
      note="메인 화면보다 늘 위에 있고 업무를 바꿔도 닫히지 않는 별도 창(폭 = 화면의 50% 권장). 하단 버튼은 Figma 마스터에만, 최소화 · 최대화는 UX 패턴 가이드에만 있어 확인이 필요하다."
      items={[
        [
          '1. Figma 마스터 · 메모장 — 헤더(닫기) → 본문 → 하단(취소 · 저장)',
          <Stage>
            <Pop
              size="large"
              title="메모장"
              marks={[
                { n: '1-1', sel: '.ds-modal__header' },
                { n: '1-1-3', sel: '.ds-modal__close', mode: 'small' },
              ]}
              footer={
                <N n="1-3">
                  <Row gap={8}>
                    {all('1-3-1', <Button appearance="secondary" size="xlarge" label="취소" />)}
                    {all('1-3-2', <Button appearance="primary" size="xlarge" label="저장" />)}
                  </Row>
                </N>
              }
            >
              <N n="1-2">
                <Area>
                  <TextArea aria-label="메모" defaultValue={'홍길동 고객 14시 재통화\n요금제 변경 전 약정 위약금 확인'} width="100%" />
                </Area>
              </N>
            </Pop>
          </Stage>,
        ],
        [
          '2. UX 가이드 기준(Figma에 없음) · 요금제 계산기 — 창 버튼 추가, 하단 없이 동작 버튼은 본문 안',
          <Stage>
            <Pop title="요금제 계산기" actions={<WinButtons n={all} />}>
              <PlanCalc total={wonText(157500)} />
            </Pop>
          </Stage>,
        ],
        [
          '3. 최소화(Figma에 없음) · 헤더만 남김',
          <Stage>
            <Pop title="요금제 계산기" actions={<WinButtons />} />
          </Stage>,
        ],
      ]}
    />
  ),

  address_search: () => (
    <States
      all
      note="검색 → 주소 선택 → 상세 주소 → 적용을 팝업 하나에서 끝낸다. 적용하면 입력란 하나에 '(우편번호) 주소, 상세 주소'로 넣는다. 쓰는 자리는 두 가지다(Figma 주소찾기_v2.6): 입력폼 · 인라인 편집 셀의 텍스트필드+버튼, 데이터행의 플로팅 버튼 → 편집 사이드 패널."
      items={[
        ['1. 검색 전 (default) · 검색 입력과 검색 방법 안내', <Stage><AddressPop n={all} step="default" /></Stage>],
        ['2. 검색 결과 (result) · 한 건마다 도로명주소와 지번주소', <Stage><AddressPop n={mk(['1-2', '1-2-1', '1-2-2'])} step="result" q="강남구" /></Stage>],
        ['3. 결과 없음 (noResult) · 검색 방법 예시', <Stage><AddressPop step="noResult" q="테헤란" /></Stage>],
        ['4. 상세 주소 (detail) · 고른 주소와 상세 주소 입력, 적용', <Stage><AddressPop n={all} step="detail" picked={{ zip: ADDRS[0].zip, main: ADDRS[0].road, sub: `(지번) ${ADDRS[0].jibun}` }} /></Stage>],
        [
          '5. 입력폼 · 인라인 편집 안에서 (텍스트필드+버튼) · 편집 중인 행의 주소 셀 [주소찾기] → 주소찾기 팝업, 적용하면 그 셀에 표기',
          <Stack gap={12}>
            <AddrEditRow n={all} addr={BILL_ADDR} />
            <Next />
            <Stage>
              <AddressPop step="default" />
            </Stage>
          </Stack>,
        ],
        [
          '6. 데이터행 안에서 (플로팅 버튼, v2.6) · 행 오른쪽 플로팅 버튼 → 편집 사이드 패널(청구 계정 변경) → 패널의 [주소찾기] → 주소찾기 팝업, 패널 [저장]으로 행에 반영',
          <Stack gap={12}>
            <AddrDataRow n={all} />
            <Next />
            <Row gap={12} align="flex-start">
              <AddrEditPanel n={all} />
              <Next dir="right" />
              <Stage style={{ flex: '1 1 0', minWidth: 0 }}>
                <AddressPop step="default" />
              </Stage>
            </Row>
          </Stack>,
        ],
      ]}
    />
  ),

  file_upload: () => (
    <States
      all
      note="유형은 카드형 · 목록형 각각 팝업과 인라인, 그리고 사이드 패널의 진입점(sidepanel)과 거기서 연 팝업(sidePopup)이다(기본값 cardPopup). 고른 즉시 보내지 않고 팝업은 [확인], 인라인은 화면의 [저장]을 누를 때 함께 전송한다. 제한에 어긋난 파일은 목록에 담지 않고 사유만 남긴다. 형식 · 용량 · 개수는 예시 값이다(TBD)."
      items={[
        [
          '1. 목록형 팝업 (listPopup) · 대기 · 오류 · 완료 · 업로드중, 거절 사유',
          <Stage>
            <FileListPop
              n={all}
              reject="사본.zip은 지원하지 않은 형식이라 제외했습니다."
              files={[F(1, '가입신청서.pdf', '1.2MB', 'wait'), F(2, '인감증명서.pdf', '2.1MB', 'err', { why: '전송에 실패했습니다.' }), F(3, '신분증_사본.jpg', '0.8MB', 'done'), F(4, '위임장.pdf', '0.4MB', 'up', { pct: 32 })]}
            />
          </Stage>,
        ],
        [
          '2. 목록형 인라인 (list) · 팝업 틀 없이 본문 폭, 하단 버튼 없음(화면 [저장] 때 전송) — 끌어 놓기 칸 · 제외 안내 · 파일 행 상태',
          <FileListPop
            inline
            reject="사본.zip은 지원하지 않은 형식이라 제외했습니다."
            files={[F(1, '가입신청서.pdf', '1.2MB', 'wait'), F(2, '매장도면.pdf', '2.4MB', 'err', { why: '전송에 실패했습니다.' }), F(3, '신분증_사본.jpg', '0.8MB', 'done'), F(4, '위임장.pdf', '0.4MB', 'up', { pct: 32 })]}
          />,
        ],
        [
          '3. 카드형 팝업 (cardPopup · 기본값) · 썸네일이 판단 근거일 때, 끝에 추가 칸',
          <Stage>
            <FileCardPop n={mk(['1-1-2'])} files={[F(1, '전면.jpg', '1.1MB', 'done'), F(2, '후면.jpg', '1.4MB', 'up', { pct: 60 }), F(3, '파손부위.jpg', '3.0MB', 'err', { why: '전송 실패' })]} />
          </Stage>,
        ],
        [
          '4. 카드형 인라인 (card) · 본문 폭의 썸네일 줄 + 끝에 추가 칸, 넘치면 가로 스크롤, 아래 제한 안내',
          <FileCardPop
            inline
            max={10}
            files={[F(1, '전면.jpg', '1.1MB', 'done'), F(2, '후면.jpg', '1.4MB', 'done'), F(3, '좌측면.jpg', '0.9MB', 'up', { pct: 60 }), F(4, '파손부위.jpg', '3.0MB', 'err', { why: '전송 실패' }), F(5, '우측면.jpg', '1.0MB', 'done'), F(6, '계기판.jpg', '0.7MB', 'done'), F(7, '차대번호.jpg', '0.6MB', 'done')]}
          />,
        ],
        [
          '5. 개수 상한 (sidePopup) · 드롭존 비활성',
          <Stage>
            <FileListPop ready files={['가입신청서.pdf', '신분증_사본.jpg', '위임장.pdf', '인감증명서.pdf', '통장사본.jpg'].map((x, i) => F(i, x, '1.0MB', 'wait'))} />
          </Stage>,
        ],
        [
          '6. 좁은 자리 (sidepanel) · 읽기 전용 입력 + [찾기]',
          <Row justify="center">
            <SidePanel
              title="서류 등록"
              showBadge
              badgeLabel="신규"
              content={
                <Stack gap={12} style={{ padding: tok('space-20') }}>
                  <Text size={16} weight={600}>
                    첨부 파일
                  </Text>
                  <Row gap={8}>
                    <Area style={{ flex: '1 1 0' }}>
                      <TextField size="large" aria-label="첨부 파일" value="" placeholder="파일을 선택하세요" onChange={() => {}} width="100%" />
                    </Area>
                    <N n="1-1-3">
                      <Button appearance="secondary" size="large" label="찾기" />
                    </N>
                  </Row>
                  <Text size={12} tone="muted">
                    {LIMIT}
                  </Text>
                  <Stack gap={8}>
                    <FileRow f={F(1, '가입신청서.pdf', '1.2MB', 'done')} />
                    <FileRow f={F(2, '신분증.jpg', '0.8MB', 'up', { pct: 60 })} />
                    <FileRow f={F(3, '위임장.pdf', '0.4MB', 'err', { why: '전송에 실패했습니다.' })} />
                  </Stack>
                </Stack>
              }
              actions={<Button appearance="primary" size="xlarge" label="저장" style={{ flex: 1 }} />}
            />
          </Row>,
        ],
      ]}
    />
  ),

  excel_upload: () => (
    <States
      all
      note="올리기보다 유효성 검증이 핵심. 예외 처리 방식은 정상 건만 업로드하고, 무결성 검증 방식은 첫 오류에서 멈춘다. 검증 중에도 다른 업무를 할 수 있다."
      items={[
        ['1. 파일 선택 전 (default) · 안내와 옵션 펼침', <Stage><ExcelPop n={all} step="default" open /></Stage>],
        ['2. 검증 중 (validating) · 진행률, 백그라운드 전환', <Stage><ExcelPop n={mk(['1-3', '1-5', '1-5-1', '1-5-2'])} step="validating" file={XFILE} pct={50} /></Stage>],
        ['3. 검증 결과 (result) · 예외 처리 방식, 정상 건만 업로드', <Stage><ExcelPop n={mk(['1-4', '1-4-1', '1-4-2', '1-4-3', '1-5-3'])} step="result" file={XFILE} /></Stage>],
        ['4. 검증 중단 (error) · 무결성 검증 방식, 업로드 버튼 없음', <Stage><ExcelPop n={mk(['1-4-4'])} step="error" file={XFILE} rows={XROWS.slice(0, 4)} /></Stage>],
      ]}
    />
  ),

  file_download: () => (
    <States
      all
      note="걸리는 관문(마스킹 · 사유 · 비밀번호)만 한 팝업에 담는다. 하나도 걸리지 않으면 열지 않고 바로 받는다."
      items={[
        ['1. 처음 · 마스킹한 파일(기본값), 필수 항목 입력 전이라 [다운로드] 비활성', <Stage><DownPop n={all} /></Stage>],
        ['2. 즉시형(Figma에 없음) · 필수 항목 입력 완료, [다운로드] 활성', <Stage><DownPop reason="업무 보고" pw="Sample#2026" pw2="Sample#2026" /></Stage>],
        ['3. 요청형(Figma에 없음) · 해제한 파일 + 기타 사유 → 상세 사유 필수, [다운로드 요청]', <Stage><DownPop n={mk(['1-3-2'])} mask="raw" reason="기타" pw="Sample#1" pw2="Sample" /></Stage>],
      ]}
    />
  ),

  table_fullview: () => (
    <States
      all
      note="원본 목록과 같은 데이터 · 구조를 딤 팝업으로 크게 본다. 검색 · 필터 · 페이지는 팝업 안에서만 적용하고, 배율은 표에만 적용한다."
      items={[
        ['1. 기본 · 배율 100%', <Stage><FullPop n={all} /></Stage>],
        ['2. 확대(Figma에 없음) · 배율 150%, 표만 커지고 넘치면 표 안에서 스크롤', <Stage><FullPop zoom={150} /></Stage>],
        ['3. 결과 없음(Figma에 없음)', <Stage><FullPop st="미납" q="국제전화" rows={[]} h={w(5)} /></Stage>],
      ]}
    />
  ),

  autocomplete_keyboard: () => {
    const kb = (el: ReactNode) => (
      <Stack gap={12}>
        <Stage>{el}</Stage>
        <Slot h="medium">가상 키보드 자리</Slot>
      </Stack>
    );
    return (
      <States
        all
        note="기기 종류가 아니라 가상 키보드가 올라오는지로 판단한다. 화면 위쪽부터 키보드 바로 위까지, 폭은 화면의 약 70%. 헤더와 검색 입력은 가리지 않는다."
        items={[
          ['1. 입력 중 · 일치하는 글자 강조', kb(<KeyboardPop n={all} q="요금" />)],
          ['2. 입력 전(Figma에 없음) · 추천 업무', kb(<KeyboardPop />)],
          ['3. 결과 없음(Figma에 없음)', kb(<KeyboardPop q="로밍" />)],
        ]}
      />
    );
  },

  text_search: () => (
    <States
      all
      note="상태바의 검색 버튼 위에 떠서 표와 겹친다. 찾은 글자를 모두 칠하고 보고 있는 결과 하나만 다른 색으로 칠하며, 행을 걸러 내지 않는다."
      items={[
        ['1. 찾은 결과 · 2번째 결과 보는 중, 더 불러올 행 있음(+), 열 고르기 전', <FindTable q="5G" cur="0-3" bar={<FindBar n={all} q="5G" pos="2 / 4+" />} />],
        ['2. 열 고른 뒤(Figma에 없음) · 상품명 열에서만 찾기', <FindTable q="5G" col={0} cur="0-0" bar={<FindBar q="5G" pos="1 / 2+" col="상품명" />} />],
        [
          '3. 결과 없음(Figma에 없음) · 0 / 0, 토스트로 안내',
          <Stack gap={12} align="center">
            <div style={{ width: '100%' }}>
              <FindTable q="로밍" bar={<FindBar q="로밍" pos="0 / 0" />} />
            </div>
            <Toast message="1페이지에서 결과를 찾을 수 없습니다. Enter를 누르면 다음 페이지에서 찾습니다." />
          </Stack>,
        ],
      ]}
    />
  ),
};
