// SB 블록 미리보기 · 앱 셸 · 화면 틀 (커뮤니케이터 · 본문 · 상세페이지 · 오류 화면 · GNB · 사이드 내비게이션 바). DS 컴포넌트 + kit · parts 틀로 조립한다
// 영역 순서 · 높이 · 여백 · 버튼 종류는 Figma 소스(catalog/sb-masters)의 값을 DS 속성과 토큰으로 옮긴 것이다. Figma에 없는 상태는 캡션에 "Figma에 없음"으로 적는다.
// 번호 규칙은 area.tsx 머리말과 같다(1 블록 전체 → 1-n 부품 → 1-n-m 동작 요소). 같은 부품을 직접 해보기(demos/shell.tsx)도 가져다 쓴다(번호는 끄고 동작 함수만 넘긴다).
import { Fragment } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Badge, Breadcrumb, Button, Callout, Divider, FilterChip, GridCell, Icon, Pagination, RadioGroup, RemoveChip, Skeleton, Tabs, TextField, tok } from '../../../ds';
import { DatePicker, Select } from '../pick';
import { textStyle } from '../../../ds/shared';
import type { TabItem } from '../../../ds/components/Tabs';
import { Bar, Card, DataGrid, Row, Slot, Stack, Text } from '../kit';
import type { CellValue } from '../kit';
import { Out, States, line, mk, off, w } from './parts';
import type { Nf } from './parts';

const h82 = (k: number) => `calc(${tok('size-82')} * ${k})`;
const sum = (...t: string[]) => `calc(${t.map((x) => tok(x)).join(' + ')})`;
const noop = () => {};
/** 모양 없는 버튼 (DS에 없는 셸 부품의 누르는 자리) */
const bare: CSSProperties = { display: 'inline-flex', alignItems: 'center', margin: 0, padding: 0, border: 0, background: 'transparent', font: 'inherit', color: 'inherit', cursor: 'pointer', minWidth: 0 };
/** 셸 바탕 (GNB · 사이드 내비게이션 바 · 커뮤니케이터 공통, Figma color/canvas) */
const shellBg = tok('color-t-gray-100');
const white = 'color-white';
const strong = 'color-fg-neutral-strongest';
/** 13 크기 글자 (kit Text에 없는 크기) */
const T13 = ({ children, weight = 400, color = strong }: { children: ReactNode; weight?: 400 | 500; color?: string }) => <span style={{ ...textStyle(`label-13-${weight}`), color: tok(color), whiteSpace: weight === 500 ? 'nowrap' : undefined }}>{children}</span>;
/** 영역 번호: 번호를 켠 그림에서만 감싼다 */
const area = (n: Nf, k: string, el: ReactNode, style?: CSSProperties) => (n === off ? <div style={{ minWidth: 0, ...style }}>{el}</div> : <Out n={k} style={style}>{el}</Out>);

// ---------- 커뮤니케이터 (communicator) ----------

export type CallState = 'on' | 'idle';
export interface Request {
  id: string;
  title: string;
  badge: string;
  desc: string;
  actions: string[];
}
export const ARS: Request = { id: 'ars', title: 'ARS 인입 카테고리 : 요금제 상담', badge: '인입', desc: '데이터 사용량 증가, 요금제 검색 이력 있음', actions: ['요금제 변경', '할인혜택 문의'] };
export const REQUESTS: Request[] = [
  { id: 'plan', title: '요금제 변경', badge: '옵션 3건', desc: '통신비 부담으로 더 저렴한 요금제 상담신청', actions: ['요금제 변경'] },
  { id: 'addr', title: '주소 변경', badge: '대기', desc: '이사로 청구지 주소 변경 요청', actions: ['주소 변경'] },
  { id: 'after', title: '상담 후 처리', badge: '대기', desc: '상담 이력 등록과 만족도 문자 발송', actions: ['이력 등록'] },
];
const TALK: [string, string, string][] = [
  ['고객', '02:51', '요금이 너무 많이 나와서요. 더 저렴한 요금제가 있을까요?'],
  ['상담사', '03:04', '최근 사용량을 확인해 드리겠습니다. 잠시만 기다려 주세요.'],
  ['고객', '03:22', '네, 그리고 이사해서 청구지 주소도 바꾸고 싶어요.'],
];

/** 콜 제어 항목: 원 60 + 이름 12 (DS에 원형 큰 아이콘 버튼이 없어 틀로 그린다) */
const CallBtn = ({ icon, label, text, live, disabled, onClick }: { icon?: string; label: string; text?: string; live?: boolean; disabled?: boolean; onClick?: () => void }) => {
  const d = `calc(${tok('size-20')} * 3)`;
  const inner = (
    <>
      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: d, height: d, borderRadius: tok('radius-full'), background: tok(live ? 'color-bg-success-stronger' : 'color-bg-neutral-muted') }}>
        {text ? (
          <span style={{ ...textStyle('label-14-700'), color: tok(live ? white : 'color-fg-neutral-muted-default') }}>{text}</span>
        ) : (
          <Icon name={icon!} size={tok('size-28')} color={tok(disabled ? 'color-fg-neutral-disabled' : 'color-fg-neutral-muted-default')} />
        )}
      </span>
      <Text size={12} weight={500} tone={disabled ? 'faint' : 'strong'} style={{ whiteSpace: 'nowrap' }}>
        {label}
      </Text>
    </>
  );
  const st: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tok('space-6') };
  return text ? (
    <div role="status" style={st}>
      {inner}
    </div>
  ) : (
    <button type="button" disabled={disabled} onClick={onClick} style={{ ...bare, ...st, cursor: disabled ? 'default' : 'pointer' }}>
      {inner}
    </button>
  );
};

/** 요청사항 카드 (여백 16 · 18, 둥글기 16): 제목 · 배지 · 접기 → 설명 · 이어서 할 업무 버튼 */
const RequestCard = ({ r, open, n = off, onToggle, onAction }: { r: Request; open: boolean; n?: Nf; onToggle?: () => void; onAction?: (a: string) => void }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      flexShrink: 0,
      gap: tok('space-20'),
      padding: `${tok('space-16')} ${sum('space-16', 'space-2')}`,
      border: `${tok('border-width-1')} solid ${tok(open ? 'color-border-brand-strong-default' : 'color-border-neutral-muted')}`,
      borderRadius: tok('radius-16'),
      background: tok(open ? 'color-bg-brand-faint-default' : 'color-t-gray-80'),
    }}
  >
    <Stack gap={6}>
      <Row gap={6}>
        <Icon name="filled/ai" size={tok('size-20')} color={tok('color-fg-brand-strong-default')} />
        <Text size={14} weight={600} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          <span title={r.title}>{r.title}</span>
        </Text>
        <Badge tone="info" emphasis="subtle" size="medium" label={r.badge} style={{ flexShrink: 0 }} />
        <span style={{ marginLeft: 'auto', flexShrink: 0, display: 'flex' }}>
          {n('1-4-2', <Button type="iconPlain" size="large" icon={open ? 'line/chevron-up' : 'line/chevron-down'} label={`${r.title} ${open ? '접기' : '펼치기'}`} aria-expanded={open} onClick={onToggle} />)}
        </span>
      </Row>
      {open ? (
        <div style={{ paddingLeft: sum('size-20', 'space-6') }}>
          <T13>{r.desc}</T13>
        </div>
      ) : null}
    </Stack>
    {open ? (
      <Row justify="flex-end">
        {n(
          '1-4-3',
          <Row gap={6}>
            {r.actions.map((a) => (
              <Button key={a} appearance="secondary" size="medium" label={a} onClick={() => onAction?.(a)} />
            ))}
          </Row>,
        )}
      </Row>
    ) : null}
  </div>
);

/** 1뎁스 탭: 둥근 바탕 44 안의 칸 36. 고른 칸만 색 (DS Tabs에 이 모양이 없어 틀로 그린다. AI Gradient 토큰이 없어 가까운 파랑 토큰으로 잇는다) */
const Tab1 = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => (
  <div role="tablist" aria-label="커뮤니케이터" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', padding: tok('space-4'), borderRadius: tok('radius-full'), background: tok('color-t-gray-80') }}>
    {[
      ['ai', 'AI Chat'],
      ['box', '수/발신함'],
      ['peer', '동료채팅'],
    ].map(([v, l]) => {
      const on = v === value;
      return (
        <button key={v} type="button" role="tab" aria-selected={on} onClick={() => onChange(v)} style={{ ...bare, justifyContent: 'center', gap: tok('space-4'), height: tok('size-36'), borderRadius: tok('radius-full'), background: on ? `linear-gradient(90deg, ${tok('color-t-blue-400')}, ${tok('color-blue-400')})` : 'transparent' }}>
          {v === 'ai' ? <Icon name="filled/ai" size={tok('size-16')} color={tok(on ? white : 'color-fg-neutral-muted-default')} /> : null}
          <Text size={14} weight={on ? 600 : 500} style={{ color: tok(on ? white : 'color-fg-neutral-muted-default') }}>
            {l}
          </Text>
        </button>
      );
    })}
  </div>
);
/** 2뎁스 탭: 알약 40, 좌우 20. 고른 칸은 브랜드 바탕 */
const Tab2 = ({ value, onChange }: { value: string; onChange?: (v: string) => void }) => (
  <div role="tablist" aria-label="상담 보기" style={{ display: 'flex', gap: tok('space-6') }}>
    {[
      ['ctx', '상담 컨텍스트'],
      ['ai', 'AI 상담지원'],
      ['stt', 'STT'],
    ].map(([v, l]) => {
      const on = v === value;
      return (
        <button key={v} type="button" role="tab" aria-selected={on} onClick={() => onChange?.(v)} style={{ ...bare, height: tok('size-40'), boxSizing: 'border-box', padding: `0 ${tok('space-20')}`, borderRadius: tok('radius-full'), border: `${tok('border-width-1')} solid ${tok(on ? 'color-bg-brand-strongest-default' : 'color-border-neutral-strong')}`, background: tok(on ? 'color-bg-brand-strongest-default' : 'color-bg-base') }}>
          <Text size={14} weight={500} style={{ color: tok(on ? white : strong), whiteSpace: 'nowrap' }}>
            {l}
          </Text>
        </button>
      );
    })}
  </div>
);

/** 커뮤니케이터 (폭 400): 콜 제어 → 1뎁스 탭 → 상담 대상 → 2뎁스 탭과 내용. menu = [더보기] 메뉴 */
export function Communicator({
  n = off,
  call = 'on',
  time = '+3:30',
  tab = 'ai',
  sub = 'ctx',
  opened = ['ars', 'plan'],
  children,
  menu,
  onEnd,
  onDial,
  onMore,
  onTab = noop,
  onSub,
  onToggle,
  onAction,
}: {
  n?: Nf;
  call?: CallState;
  time?: string;
  tab?: string;
  sub?: string;
  opened?: string[];
  /** 1뎁스 탭이 AI Chat이 아닐 때의 내용 */
  children?: ReactNode;
  menu?: ReactNode;
  onEnd?: () => void;
  onDial?: () => void;
  onMore?: () => void;
  onTab?: (v: string) => void;
  onSub?: (v: string) => void;
  onToggle?: (id: string) => void;
  onAction?: (a: string) => void;
}) {
  const on = call === 'on';
  return (
    <div style={{ width: w(10), maxWidth: '100%', boxSizing: 'border-box', padding: tok('space-20'), background: shellBg }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-20'), height: h82(10), boxSizing: 'border-box', padding: tok('space-20'), borderRadius: tok('radius-20'), background: tok('color-bg-base') }}>
        <span aria-hidden="true" style={{ alignSelf: 'center', flexShrink: 0, display: 'grid', gridTemplateColumns: 'repeat(3, auto)', gap: tok('size-3') }}>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} style={{ width: tok('size-4'), height: tok('size-4'), borderRadius: tok('radius-full'), background: tok('color-border-neutral-muted') }} />
          ))}
        </span>
        <div style={{ position: 'relative' }}>
          {area(
            n,
            '1-1',
            <Row justify="space-between" align="flex-start" style={{ padding: `0 ${tok('space-10')}` }}>
              <CallBtn label={on ? '콜 업무중' : '콜 대기'} text={on ? time : '0:00'} live={on} />
              {n('1-1-1', <CallBtn icon="filled/end-call" label="상담종료" disabled={!on} onClick={onEnd} />)}
              {n('1-1-2', <CallBtn icon="filled/dialpad" label="수동다이얼" disabled={on} onClick={onDial} />)}
              {n('1-1-3', <CallBtn icon="filled/more-horizontal" label="더보기" onClick={onMore} />)}
            </Row>,
          )}
          {menu}
        </div>
        <Divider length="100%" />
        {n('1-2', <div><Tab1 value={tab} onChange={onTab} /></div>)}
        {tab !== 'ai' ? (
          children
        ) : !on ? (
          <div style={{ flex: '1 1 0', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
            <Text size={14} tone="faint">
              진행 중인 상담이 없습니다.
            </Text>
          </div>
        ) : (
          <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', gap: tok('space-24'), paddingTop: tok('space-12') }}>
            {n(
              '1-3',
              <Row gap={8} style={{ alignSelf: 'flex-start' }}>
                <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: tok('size-28'), height: tok('size-28'), boxSizing: 'border-box', borderRadius: tok('radius-full'), border: `${tok('border-width-2')} solid ${tok('color-green-200')}`, background: tok('color-bg-neutral-muted') }}>
                  <Icon name="filled/user" size={tok('size-14')} color={tok('color-fg-neutral-faint')} />
                </span>
                <Text size={14} weight={600}>
                  김*훈 고객님
                </Text>
                <Text size={14} weight={600} style={{ color: tok('color-green-500') }}>
                  상담중
                </Text>
              </Row>,
            )}
            {area(
              n,
              '1-4',
              <>
                <div style={{ display: 'flex' }}>{n('1-4-1', <div><Tab2 value={sub} onChange={onSub} /></div>)}</div>
                <div style={{ flex: '1 1 0', minHeight: 0, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: tok('space-10'), scrollbarWidth: 'thin' }}>
                  {sub === 'ctx' ? (
                    <>
                      <RequestCard r={ARS} open={opened.includes('ars')} n={n} onToggle={() => onToggle?.('ars')} onAction={onAction} />
                      <Text size={12} style={{ alignSelf: 'center', flexShrink: 0, margin: `${tok('space-20')} 0 ${tok('space-6')}`, padding: `${tok('space-6')} ${tok('space-14')}`, borderRadius: tok('radius-full'), background: tok('color-bg-neutral-faint') }}>
                        고객 대화에서 추출된 요청사항입니다
                      </Text>
                      {REQUESTS.map((r) => (
                        <RequestCard key={r.id} r={r} open={opened.includes(r.id)} onToggle={() => onToggle?.(r.id)} onAction={onAction} />
                      ))}
                    </>
                  ) : sub === 'ai' ? (
                    <>
                      <Callout tone="highlight" layout="vertical" title="추천 답변" description="최근 3개월 데이터 사용량이 평균 8GB입니다. 5G 슬림 요금제로 바꾸면 월 26,000원을 줄일 수 있습니다." showClose={false} />
                      <Callout tone="neutral" layout="vertical" title="확인할 것" description="약정 할인 잔여 기간과 결합 할인 유지 여부를 먼저 안내해 주세요." showClose={false} />
                    </>
                  ) : (
                    TALK.map(([who, at, msg]) => (
                      <Stack key={at} gap={4} align={who === '고객' ? 'flex-start' : 'flex-end'}>
                        <Text size={12} tone="faint">
                          {who} {at}
                        </Text>
                        <Text size={14} style={{ maxWidth: '85%', padding: `${tok('space-8')} ${tok('space-12')}`, borderRadius: tok('radius-12'), background: tok(who === '고객' ? 'color-bg-neutral-muted' : 'color-bg-brand-faint-default') }}>
                          {msg}
                        </Text>
                      </Stack>
                    ))
                  )}
                </div>
              </>,
              { flex: '1 1 0', minHeight: 0, display: 'flex', flexDirection: 'column', gap: tok('space-20') },
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- 본문 공통 부품 (layout_body · detail_page) ----------

/** 레이블 14/400 · 값 14/600, 사이 12 (Figma DataItem) */
const Item = ({ k, v }: { k: string; v: string }) => (
  <Row gap={12}>
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap' }}>
      {k}
    </Text>
    <Text size={14} weight={600} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
      {v || '-'}
    </Text>
  </Row>
);
/** 상세정보 토글 (Figma [#b-ps-detail] v2.6: Button text · base · fixed + 뒤 아이콘 chevron, 닫힘 '열기' · 열림 '접기') */
export const InfoToggle = ({ open, onToggle }: { open: boolean; onToggle?: () => void }) => (
  <Button type="text" appearance="base" label={open ? '접기' : '열기'} showTrailingIcon trailingIcon={open ? 'line/chevron-up' : 'line/chevron-down'} aria-expanded={open} onClick={onToggle} style={{ flexShrink: 0 }} />
);
/** 상세정보 (Figma [#b-ps-detail] v2.6, 여백 16 · 둥글기 12): 요약 줄 + 오른쪽 끝 토글(tk) → 펼치면 옅은 바탕(여백 16 · 20, 둥글기 8)에 열마다 값 2개(사이 8), 열 사이 세로 구분선 */
export const Info = ({ open, summary, detail, n = off, tk = '', onToggle }: { open: boolean; summary: [string, string][]; detail: [string, string][][]; n?: Nf; tk?: string; onToggle?: () => void }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-16'), padding: tok('space-16'), border: line, borderRadius: tok('radius-12'), background: tok('color-bg-base'), minWidth: 0 }}>
    <Row gap={32} wrap style={{ padding: `${tok('space-4')} ${tok('space-6')}`, rowGap: tok('space-12') }}>
      {summary.map(([k, v]) => (
        <Item key={k} k={k} v={v} />
      ))}
      <span style={{ marginLeft: 'auto', display: 'flex' }}>{n(tk, <InfoToggle open={open} onToggle={onToggle} />)}</span>
    </Row>
    {open ? (
      <div style={{ display: 'flex', alignItems: 'stretch', gap: tok('space-20'), padding: `${tok('space-16')} ${tok('space-20')}`, borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint'), minWidth: 0 }}>
        {detail.map((col, i) => (
          <Fragment key={i}>
            {i ? <Divider direction="vertical" length="auto" style={{ alignSelf: 'stretch' }} /> : null}
            <Stack gap={8} align="flex-start" style={{ flex: '1 1 0' }}>
              {col.map(([k, v]) => (
                <Item key={k} k={k} v={v} />
              ))}
            </Stack>
          </Fragment>
        ))}
      </div>
    ) : null}
  </div>
);
export const SUMMARY: [string, string][] = [['회선번호', '010-1234-5678'], ['고객명', '홍길동'], ['요금제', '5G 프리미엄']];
export const DETAIL: [string, string][][] = [
  [['고객등급', 'VIP'], ['가입일', '2021.03.15']],
  [['약정', '24개월'], ['약정종료일', '2027.03.14']],
  [['납부방법', '자동이체'], ['월 청구액', '59,000원']],
  [['담당자', '김상담'], ['처리건수', '22건']],
];
/** 상세페이지 견본의 상세정보: 요약 3쌍 + 3열 × 2행 (Figma [#b-ps-detailPage] 안 [#b-ps-detail]) */
export const DETAIL3: [string, string][][] = DETAIL.slice(0, 3);

export type Ev = [no: string, item: string, kind: string, store: string, by: string, at: string, st: string];
const ITEMS = ['요금제 변경', '부가서비스', '기기변경', '명의변경', '청구지 변경', '일시정지'];
/** 처리 이력 22건 (예시) */
export const EVENTS: Ev[] = Array.from({ length: 22 }, (_, i) => [String(i + 1), ITEMS[i % 6], ['A', 'B', 'C'][i % 3], ['강남점', '고객센터', '온라인'][i % 3], ['김상담', '이지원', '박처리'][i % 3], `2026.${String(12 - Math.floor(i / 5)).padStart(2, '0')}.${String(28 - (i % 5) * 4).padStart(2, '0')}`, ['완료', '진행중', '완료', '대기'][i % 4]]);
export const statusBadge = (s: string) => <Badge size="medium" emphasis="subtle" tone={s === '완료' ? 'success' : s === '진행중' ? 'info' : 'neutral'} label={s} />;
const evCells = (r: Ev, act?: (r: Ev) => ReactNode): CellValue[] => [r[0], r[1], `유형${r[2]}`, r[3], r[4], r[5], statusBadge(r[6]), act ? act(r) : <Button appearance="base" size="medium" label="상세" />];
export const EV_COLS = [
  { label: 'No.', align: 'center' as const, w: `calc(${tok('size-32')} * 2)` },
  { label: '처리항목' },
  { label: '유형' },
  { label: '처리점' },
  { label: '처리자' },
  { label: '처리일' },
  { label: '상태', align: 'center' as const, w: w(2.5) },
  { label: '관리', align: 'center' as const, w: w(2.5) },
];
export interface Applied {
  id: string;
  label: string;
}
const APPLIED: Applied[] = [
  { id: 'store', label: '처리점 : 강남점' },
];

/** 컨텐트 (Figma #b-ps-content): 타이틀 띠 60 → 안내 48 → 상세 조회 56 → 유형 칩 · 적용 조건 · 엑셀 72 → 표 → 스테이터스 바 64. body를 주면 표 대신 (로딩 · 결과 없음 · 오류) */
export function Content({
  n = off,
  k = '',
  title = '처리 이력',
  rows,
  total,
  size = 5,
  page = 1,
  type = '전체',
  applied = APPLIED,
  selected,
  search = true,
  folded = false,
  body,
  act,
  onFold,
  onType,
  onRemove,
  onClear,
  onPage = noop,
}: {
  n?: Nf;
  k?: string;
  title?: string;
  rows: Ev[];
  total: number;
  size?: number;
  page?: number;
  type?: string;
  applied?: Applied[];
  selected?: number[];
  search?: boolean;
  folded?: boolean;
  body?: ReactNode;
  act?: (r: Ev) => ReactNode;
  onFold?: () => void;
  onType?: (t: string) => void;
  onRemove?: (id: string) => void;
  onClear?: () => void;
  onPage?: (p: number) => void;
}) {
  const pad = (y: 'space-10' | 'space-12' | 'space-16') => `${tok(y)} ${tok('space-24')}`;
  return (
    <Card pad={0} style={{ overflow: 'hidden', borderRadius: tok('radius-12') }}>
      <Row justify="space-between" style={{ minHeight: `calc(${tok('size-20')} * 3)`, boxSizing: 'border-box', padding: pad('space-12'), background: tok('color-bg-neutral-muted') }}>
        <span style={{ ...textStyle('title-16-700'), color: tok(strong) }}>{title}</span>
        {n(`${k}-1`, <Accordion type="text" size="fixed" title={folded ? '열기' : '접기'} listState={folded ? 'collapsed' : 'expanded'} onListStateChange={onFold} />)}
      </Row>
      {folded ? null : (
        <>
          {search ? (
            <>
              <div style={{ borderBottom: line }}>
                <Callout tone="info" title="최근 1년 이력만 조회됩니다." showDescription={false} showBackground={false} showClose={false} />
              </div>
              <Row gap={16} wrap style={{ padding: pad('space-10'), borderBottom: line }}>
                <Row gap={10} wrap>
                  <Select size="medium" importance="none" aria-label="처리항목" options={ITEMS} placeholder="처리항목" width={w(3)} minWidth={0} />
                  <DatePicker mode="dateRange" showCalendar={false} size="medium" importance="none" defaultValue={{ date: '2026.01.01', endDate: '2026.12.31' }} width={w(6)} />
                  <RadioGroup size="medium" aria-label="정렬" defaultValue="new" options={[{ value: 'new', label: '최신순' }, { value: 'old', label: '오래된순' }]} />
                </Row>
                <Row gap={8} style={{ marginLeft: 'auto' }}>
                  <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" />
                  {n(`${k}-2`, <Button appearance="base" size="medium" label="상세조회" showLeadingIcon leadingIcon="line/search" />)}
                </Row>
              </Row>
            </>
          ) : null}
          <Row gap={10} wrap style={{ padding: pad('space-16') }}>
            {n(
              `${k}-3`,
              <Row gap={10}>
                {['전체', '유형A', '유형B', '유형C'].map((t) => (
                  <FilterChip key={t} size="medium" label={t} selection={t === type ? 'selected' : 'unselected'} onSelectionChange={() => onType?.(t)} />
                ))}
              </Row>,
            )}
            {applied.length
              ? n(
                  `${k}-4`,
                  <Row gap={10}>
                    {applied.map((a) => (
                      <RemoveChip key={a.id} label={a.label} onRemove={() => onRemove?.(a.id)} removeLabel={`${a.label} 조건 해제`} />
                    ))}
                    <Button type="text" appearance="base" label="전체 해제" showLeadingIcon leadingIcon="line/retry" onClick={onClear} />
                  </Row>,
                )
              : null}
            <span style={{ marginLeft: 'auto', display: 'flex' }}>{n(`${k}-5`, <Button appearance="secondary" size="medium" label="엑셀 다운로드" showLeadingIcon leadingIcon="line/download" disabled={!!body} />)}</span>
          </Row>
          {body ?? <DataGrid cols={EV_COLS} rows={rows.map((r, i) => evCells([String((page - 1) * size + i + 1), ...r.slice(1)] as unknown as Ev, act))} selected={selected} />}
          {body ? null : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: tok('space-16'), minHeight: `calc(${tok('size-32')} * 2)`, boxSizing: 'border-box', padding: `0 ${tok('space-24')}`, borderTop: line }}>
              <Text size={14} weight={500}>
                총{' '}
                <Text size={14} weight={500} tone="brand">
                  {total}
                </Text>
                건
              </Text>
              {n(`${k}-6`, <Pagination page={page} total={Math.max(1, Math.ceil(total / size))} showBoundaryControls={false} onPageChange={onPage} />)}
              <Row gap={8} justify="flex-end">
                <Select size="medium" importance="none" aria-label="목록 개수" options={['5개씩 보기', '10개씩 보기', '20개씩 보기']} defaultValue="5개씩 보기" width={w(3.5)} minWidth={0} />
                <Button type="icon" appearance="base" size="medium" icon="line/search" label="검색" />
                <Button type="icon" appearance="base" size="medium" icon="line/fullscreen" label="전체보기" />
              </Row>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
/** 표 자리 로딩: 스켈레톤 줄 */
export const LoadingRows = ({ rows = 5 }: { rows?: number }) => (
  <div role="status" aria-label="불러오는 중" style={{ borderTop: line }}>
    {Array.from({ length: rows }, (_, i) => (
      <GridCell key={i} width="100%" align="left">
        <Skeleton width="100%" height={tok('size-16')} />
      </GridCell>
    ))}
  </div>
);
/** 가운데 안내 (결과 없음 · 오류) */
export const Empty = ({ icon, color = 'color-fg-neutral-faint', title, desc, children }: { icon: string; color?: string; title: string; desc: string; children?: ReactNode }) => (
  <Stack gap={8} align="center" style={{ padding: `${tok('space-40')} ${tok('space-24')}`, borderTop: line, textAlign: 'center' }}>
    <Icon name={icon} size={tok('size-32')} color={tok(color)} />
    <Text size={16} weight={600}>
      {title}
    </Text>
    <Text size={14} tone="muted">
      {desc}
    </Text>
    {children ? <div style={{ paddingTop: tok('space-16') }}>{children}</div> : null}
  </Stack>
);

export const PageTitle = ({ children }: { children: ReactNode }) => <h1 style={{ margin: 0, padding: `${tok('space-6')} 0`, ...textStyle('heading-24-700'), color: tok(strong) }}>{children}</h1>;

/** 화면 전체 조회조건 (여백 16 · 24, 둥글기 12, 필드 40) */
export const SearchPanel = ({ n = off, name, onName, onReset, onSearch }: { n?: Nf; name?: string; onName?: (v: string) => void; onReset?: () => void; onSearch?: () => void }) => (
  <Row gap={16} wrap style={{ padding: `${tok('space-16')} ${tok('space-24')}`, borderRadius: tok('radius-12'), background: tok('color-bg-neutral-muted') }}>
    <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
      조회조건
    </Text>
    <Row gap={10} wrap>
      <RadioGroup size="large" aria-label="고객 구분" defaultValue="p" options={[{ value: 'p', label: '개인' }, { value: 'c', label: '법인' }]} />
      <Select size="large" importance="required" options={['이용중', '해지']} defaultValue="이용중" width={w(2.6)} minWidth={0} aria-label="회선 상태" />
      <Select size="large" importance="required" options={['고객명', '서비스번호', '계약번호']} defaultValue="고객명" width={w(2.6)} minWidth={0} aria-label="조회 기준" />
      <TextField size="large" importance="required" aria-label="조회 값" placeholder="조회 값 입력" {...(onName ? { value: name, onChange: onName } : { defaultValue: '홍길동' })} width={w(3.5)} />
    </Row>
    <Row gap={8} style={{ marginLeft: 'auto' }}>
      {n('1-3-1', <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" onClick={onReset} />)}
      {n('1-3-2', <Button appearance="primary" size="large" label="조회" showLeadingIcon leadingIcon="line/search" onClick={onSearch} />)}
    </Row>
  </Row>
);
export const BODY_TABS: TabItem[] = [
  { value: '0', label: '처리 이력', count: 22 },
  { value: '1', label: '청구 내역', count: 12 },
  { value: '2', label: '상담 이력', count: 8 },
];

/** 하위 화면 콘텍스트 바 40: [뒤로] + 구분선 + 브레드크럼, 아래 선 */
export const ContextBar = ({ n = off, onBack }: { n?: Nf; onBack?: () => void }) => (
  <Bar top={false} bottom pad={10} style={{ paddingLeft: tok('space-6'), paddingRight: tok('space-6'), gap: tok('space-10') }}>
    {n('1-1-1', <Button type="text" appearance="base" label="뒤로" showLeadingIcon leadingIcon="line/chevron-left" onClick={onBack} />)}
    <Divider direction="vertical" length={tok('size-16')} style={{ marginRight: tok('space-14') }} />
    {n('1-1-2', <div><Breadcrumb items={[{ label: 'Home', href: '#' }, { label: '고객', href: '#' }, { label: '고객정보', href: '#' }, { label: '고객정보 조회' }]} onNavigate={(_, __, e) => e.preventDefault()} /></div>)}
  </Bar>
);
/** 레코드 타이틀 60 (Figma TB-ps-detailTitle): 레코드명 20/700 · 배지 · 기준 값 | 드롭다운 · 버튼 */
export const RecordTitle = ({ n = off, title = '홍길동', phone = '010-1234-5678', onHistory }: { n?: Nf; title?: string; phone?: string; onHistory?: () => void }) => (
  <Row gap={24} wrap style={{ padding: `${tok('space-12')} ${tok('space-24')}`, borderRadius: tok('radius-12'), background: tok('color-bg-neutral-muted') }}>
    <Row gap={8}>
      <h1 style={{ margin: 0, ...textStyle('title-20-700'), color: tok(strong), whiteSpace: 'nowrap' }}>{title}</h1>
      <Badge tone="info" emphasis="subtle" size="medium" label="이용중" />
    </Row>
    <Row gap={20}>
      <Item k="회선번호" v={phone} />
      <Item k="계약번호" v="C-2021-0315" />
    </Row>
    <Row gap={8} style={{ marginLeft: 'auto' }}>
      {n('1-2-1', <Select size="medium" importance="none" aria-label="계약 차수" options={['3차 계약', '2차 계약', '1차 계약']} defaultValue="3차 계약" width={w(3.5)} minWidth={0} />)}
      {n('1-2-2', <Button appearance="primary" size="medium" label="변경 이력" onClick={onHistory} />)}
    </Row>
  </Row>
);

/** 페이지 CTA (Figma [#b-ps-detailPage] 맨 아래 [#b-ps-footerAction] · FooterAction, 여백 16 · 32, 사이 40): 왼쪽 안내 문구, 오른쪽 끝 [취소] · [저장].
 *  저장 범위가 페이지 전체일 때만 본문 맨 아래에 고정한다. Figma는 글자 · 버튼 자리(text · Button · Button)만 있어 문구 · 버튼은 전제로 그린다(TBD) */
export const PAGE_CTA_MSG = '저장하면 이 화면의 변경 내용이 모두 함께 반영됩니다.';
export const PageCta = ({ n = off, onCancel, onSave }: { n?: Nf; onCancel?: () => void; onSave?: () => void }) => (
  <Row gap={40} wrap style={{ padding: `${tok('space-16')} ${tok('space-32')}`, border: line, borderRadius: tok('radius-12'), background: tok('color-bg-base'), rowGap: tok('space-12') }}>
    <Text size={14} weight={500}>
      {PAGE_CTA_MSG}
    </Text>
    <Row gap={8} style={{ marginLeft: 'auto' }}>
      {n('1-5-1', <Button appearance="secondary" size="xlarge" label="취소" onClick={onCancel} />)}
      {n('1-5-2', <Button appearance="primary" size="xlarge" label="저장" onClick={onSave} />)}
    </Row>
  </Row>
);

/** 화면 한 장: 본문 여백 24, 블록 사이 10 (번호를 켠 그림은 배지가 앉을 만큼 넓힌다) */
export const Page = ({ children, wide }: { children: ReactNode; wide?: boolean }) => (
  <Card pad={24} style={{ borderRadius: tok('radius-12') }}>
    <Stack gap={wide ? 24 : 10}>{children}</Stack>
  </Card>
);

// ---------- 전역 예외 화면 (error_screen) ----------

export type ErrKind = 'session' | 'locked' | 'request' | 'transfer' | 'waiting' | 'waitTransfer' | 'server' | 'network';
type Cta = [label: string, appearance: 'primary' | 'secondary', icon?: string];
const LOCK = { icon: 'colored/warning', bg: 'color-bg-warning-faint', title: '접근 권한이 없습니다.', code: 'CODE 403' };
const EXT = 'line/external-link';
export const ERRORS: Record<ErrKind, { icon: string; bg: string; title: string; desc: string[]; cta: Cta[]; code: string; badge?: string }> = {
  session: { icon: 'colored/info', bg: 'color-bg-info-faint', title: '세션이 만료되었습니다.', desc: ['보안을 위해 로그아웃 되었습니다.', '다시 로그인해 주세요.'], cta: [['다시 로그인', 'primary']], code: 'CODE 401' },
  locked: { ...LOCK, desc: ['이 화면을 볼 권한이 없습니다.', '관리자에게 문의해 주세요.'], cta: [['이전으로', 'secondary']] },
  request: { ...LOCK, desc: ['이 화면을 볼 권한이 없습니다.', '권한을 요청할 수 있습니다.'], cta: [['이전으로', 'secondary'], ['권한 요청', 'primary', EXT]] },
  transfer: { ...LOCK, desc: ['이 화면을 볼 권한이 없습니다.', '권한을 요청하거나 담당자에게 넘길 수 있습니다.'], cta: [['이전으로', 'secondary'], ['권한 요청', 'secondary', EXT], ['업무 이관', 'primary', EXT]] },
  waiting: { ...LOCK, desc: ['이 화면을 볼 권한이 없습니다.', '요청한 권한의 승인을 기다리고 있습니다.'], cta: [['이전으로', 'secondary']], badge: '승인 대기중' },
  waitTransfer: { ...LOCK, desc: ['이 화면을 볼 권한이 없습니다.', '요청한 권한의 승인을 기다리고 있습니다.'], cta: [['이전으로', 'secondary'], ['업무 이관', 'secondary', EXT]], badge: '승인 대기중' },
  server: { icon: 'colored/error', bg: 'color-bg-danger-faint', title: '일시적인 오류가 발생했습니다.', desc: ['잠시 후 다시 시도하세요.', '계속되면 문의해 주세요.'], cta: [['다시 시도', 'primary']], code: 'CODE 500' },
  network: { icon: 'colored/error', bg: 'color-bg-danger-faint', title: '네트워크에 연결할 수 없습니다.', desc: ['연결 상태를 확인한 뒤 다시 시도해 주세요.'], cta: [['다시 시도', 'primary']], code: '연결 실패' },
};
const CTA_NO: Record<string, string> = { '다시 로그인': '1-3-1', 이전으로: '1-3-2', '권한 요청': '1-3-3', '업무 이관': '1-3-4', '다시 시도': '1-3-5' };
/** 예외 내용: 이미지 96 → 제목 24/700 · 설명 → 복구 CTA 40 → 에러코드 (가운데 정렬, 사이 20) */
export const ErrorBody = ({ kind, n = off, busy, onCta }: { kind: ErrKind; n?: Nf; busy?: boolean; onCta?: (label: string) => void }) => {
  const e = ERRORS[kind];
  const d = `calc(${tok('size-24')} * 4)`;
  return (
    <Stack gap={20} align="center" style={{ padding: `${tok('space-40')} ${tok('space-24')}`, textAlign: 'center' }}>
      {n(
        '1-1',
        <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: d, height: d, borderRadius: tok('radius-full'), background: tok(e.bg) }}>
          <Icon name={e.icon} size={tok('size-32')} />
        </span>,
      )}
      {n(
        '1-2',
        <Stack gap={20} align="center">
          <span style={{ ...textStyle('heading-24-700'), color: tok(strong) }}>{e.title}</span>
          <Stack gap={4} align="center">
            {e.desc.map((t) => (
              <Text key={t} size={16} tone="muted">
                {t}
              </Text>
            ))}
          </Stack>
        </Stack>,
      )}
      {n(
        '1-3',
        <Stack gap={8} align="center" style={n === off ? undefined : { padding: `${tok('space-12')} ${tok('space-40')}` }}>
          {e.badge ? <Badge tone="highlight" emphasis="subtle" size="medium" label={e.badge} /> : null}
          <Row gap={8} justify="center">
            {e.cta.map(([label, appearance, icon]) => (
              <Fragment key={label}>{n(CTA_NO[label], <Button appearance={appearance} size="large" label={busy ? '다시 시도 중' : label} showLeadingIcon={!!icon} leadingIcon={icon} disabled={busy} onClick={() => onCta?.(label)} />)}</Fragment>
            ))}
          </Row>
        </Stack>,
      )}
      {n(
        '1-4',
        <Text size={16} style={{ color: tok('color-fg-neutral-disabled') }}>
          {e.code}
        </Text>,
      )}
    </Stack>
  );
};
/** 본문만 덮는 예외: 남겨 두는 셸(GNB · 사이드 내비게이션 바 · 브레드크럼 · 커뮤니케이터)은 자리만 */
export const ShellFrame = ({ children }: { children: ReactNode }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `${w(2)} minmax(0, 1fr) ${w(3)}`, gap: tok('space-8'), padding: tok('space-8'), borderRadius: tok('radius-12'), background: shellBg }}>
    <Slot style={{ gridRow: 'span 2', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>사이드 내비게이션 바</Slot>
    <Slot style={{ gridColumn: 'span 2' }}>GNB</Slot>
    <div style={{ borderRadius: tok('radius-8'), background: tok('color-bg-base'), minWidth: 0 }}>
      <div style={{ padding: `${tok('space-10')} ${tok('space-16')}`, borderBottom: line }}>
        <Breadcrumb items={[{ label: 'Home', href: '#' }, { label: '고객', href: '#' }, { label: '고객정보 조회' }]} onNavigate={(_, __, e) => e.preventDefault()} />
      </div>
      {children}
    </div>
    <Slot style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>커뮤니케이터</Slot>
  </div>
);

// ---------- GNB (b-gnb) ----------

export type TaskState = 'progress' | 'wait' | 'done' | 'blocked' | 'refresh';
const TASK_COLOR: Record<TaskState, string> = { progress: 'color-green-500', wait: 'color-yellow-500', done: 'color-blue-400', blocked: 'color-red-500', refresh: 'color-orange-500' };
export const TASK_NAME: Record<TaskState, string> = { progress: '진행 중', wait: '대기 중', done: '완료', blocked: '불가', refresh: '갱신' };
export interface Task {
  id: string;
  label: string;
  st?: TaskState;
}
export interface Session {
  id: string;
  name: string;
  verified?: boolean;
  /** 지원업무세션 (업무 대상 없음 · HOME 고정, GNB 오른쪽 끝) */
  support?: boolean;
  tasks: Task[];
}
export const SESSIONS: Session[] = [
  { id: 's1', name: '전동민', verified: true, tasks: [{ id: 'a', label: '소액결제 차단', st: 'wait' }] },
  { id: 's2', name: '김지훈', verified: true, tasks: [{ id: 'b', label: '통합고객정보', st: 'progress' }, { id: 'c', label: '요금제변경', st: 'wait' }] },
  { id: 'sup', name: '지원업무', support: true, tasks: [{ id: 'home', label: 'HOME' }, { id: 'd', label: '공지사항' }] },
];
const H46 = sum('size-40', 'size-6');
const H30 = sum('size-24', 'size-6');
const pill: CSSProperties = { display: 'flex', alignItems: 'center', gap: tok('space-16'), height: H46, padding: `0 ${tok('space-24')}`, boxSizing: 'border-box', borderRadius: tok('radius-full'), flexShrink: 0, whiteSpace: 'nowrap' };
const X = ({ label, color, size = 'size-16', onClick }: { label: string; color: string; size?: string; onClick?: () => void }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} style={{ ...bare, color: tok(color) }}>
    <Icon name="line/close" size={tok(size)} />
  </button>
);

/** 세션 하나 (높이 46): 펼침 = 브랜드 바탕 + 상태 점 · 업무 탭 30 · 업무 추가 · 닫기 / 접힘 = 흰 바탕 + 마지막 업무명 · 열린 업무 수. k = 번호 앞부분 */
const SessionPill = ({ s, open, task, n, k, onOpen, onTask, onCloseTask, onAdd, onClose }: { s: Session; open: boolean; task?: string; n: Nf; k: string; onOpen?: () => void; onTask?: (id: string) => void; onCloseTask?: (id: string) => void; onAdd?: () => void; onClose?: () => void }) => {
  const last = s.tasks[s.tasks.length - 1];
  const mark = s.verified ? 'filled/verify' : 'filled/verify-off';
  const cnt = s.tasks.filter((t) => t.id !== 'home').length;
  if (!open)
    return (
      <div style={{ ...pill, background: tok('color-bg-base') }}>
        <button type="button" onClick={onOpen} aria-expanded={false} style={{ ...bare, gap: tok('space-8') }}>
          {s.support ? null : (
            <>
              <Icon name={mark} size={tok('size-24')} color={tok('color-t-blue-400')} />
              <Text size={16} weight={600}>
                {s.name}
              </Text>
              <Divider direction="vertical" length={tok('size-24')} />
            </>
          )}
          <T13 weight={500}>{last?.label ?? 'Workspace'}</T13>
          <Badge type="count" tone="neutral" emphasis="strong" size="small" count={String(cnt)} />
        </button>
        {n(`${k}-1`, <X label={`${s.name} 세션 닫기`} color="color-fg-neutral-faint" onClick={onClose} />)}
      </div>
    );
  const st = s.tasks.find((t) => t.id === task)?.st;
  const edge = `${tok('border-width-1')} solid ${tok('color-t-blue-300')}`;
  return (
    <div style={{ ...pill, background: tok('color-bg-brand-strongest-default') }}>
      {s.support
        ? null
        : n(
            `${k}-1`,
            <button type="button" aria-expanded title={`${s.name} Workspace`} style={{ ...bare, gap: tok('space-8') }} onClick={onOpen}>
              <Icon name={mark} size={tok('size-24')} color={tok('color-t-blue-100')} />
              <Text size={16} weight={600} style={{ color: tok(white) }}>
                {s.name}
              </Text>
              {st ? <span role="img" aria-label={TASK_NAME[st]} title={TASK_NAME[st]} style={{ width: tok('size-8'), height: tok('size-8'), borderRadius: tok('radius-full'), background: tok(TASK_COLOR[st]) }} /> : null}
            </button>,
          )}
      <Row gap={6}>
        {n(
          `${k}-${s.support ? 1 : 2}`,
          <div role="tablist" aria-label={`${s.name} 업무`} style={{ display: 'flex', gap: tok('space-6') }}>
            {s.tasks.map((t) => {
              const cur = t.id === task;
              const c = cur ? strong : white;
              return (
                <span key={t.id} style={{ display: 'flex', alignItems: 'center', gap: tok('space-6'), height: H30, padding: `0 ${tok('space-12')}`, boxSizing: 'border-box', borderRadius: tok('radius-full'), border: edge, background: cur ? tok('color-bg-base') : 'transparent' }}>
                  <button type="button" role="tab" aria-selected={cur} onClick={() => onTask?.(t.id)} style={bare}>
                    <T13 weight={500} color={c}>
                      {t.label}
                    </T13>
                  </button>
                  {t.id === 'home' ? null : <X label={`${t.label} 닫기`} size="size-14" color={cur ? 'color-fg-neutral-faint' : 'color-t-blue-200'} onClick={() => onCloseTask?.(t.id)} />}
                </span>
              );
            })}
          </div>,
        )}
        {s.support
          ? null
          : n(
              `${k}-3`,
              <button type="button" aria-label="업무 추가" title="업무 추가" onClick={onAdd} style={{ ...bare, justifyContent: 'center', width: H30, height: H30, boxSizing: 'border-box', borderRadius: tok('radius-full'), border: edge, color: tok(white) }}>
                <Icon name="line/plus" size={tok('size-14')} />
              </button>,
            )}
      </Row>
      {n(`${k}-${s.support ? 2 : 4}`, <X label={`${s.name} 세션 닫기`} color={white} onClick={onClose} />)}
    </div>
  );
};

/** GNB (높이 86, 여백 20 · 16): 업무 대상 목록 → 업무세션들 | 구분선 → 지원업무세션. no = 세션 id → 번호 앞부분 */
export function Gnb({ sessions, open, task, listOpen, n = off, no = {}, onList, onPick, onNew, onOpen, onTask, onCloseTask, onAdd, onClose }: { sessions: Session[]; open: string; task: string; listOpen?: boolean; n?: Nf; no?: Record<string, string>; onList?: () => void; onPick?: (id: string) => void; onNew?: () => void; onOpen?: (id: string) => void; onTask?: (id: string, t: string) => void; onCloseTask?: (id: string, t: string) => void; onAdd?: (id: string) => void; onClose?: (id: string) => void }) {
  const people = sessions.filter((s) => !s.support);
  const show = (s: Session) => {
    const el = (
      <div style={{ display: 'flex', flexShrink: 0 }}>
        <SessionPill s={s} open={s.id === open} task={task} n={no[s.id] ? n : off} k={no[s.id] || ''} onOpen={() => onOpen?.(s.id)} onTask={(t) => onTask?.(s.id, t)} onCloseTask={(t) => onCloseTask?.(s.id, t)} onAdd={() => onAdd?.(s.id)} onClose={() => onClose?.(s.id)} />
      </div>
    );
    return <Fragment key={s.id}>{no[s.id] ? n(no[s.id], el) : el}</Fragment>;
  };
  const half: CSSProperties = { ...bare, height: '100%', gap: tok('space-8') };
  const support = sessions.filter((s) => s.support);
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: tok('space-16'), padding: `${tok('space-20')} ${tok('space-16')}`, background: shellBg }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-10'), minWidth: 0, flex: '1 1 0', overflowX: 'auto', scrollbarWidth: 'none' }}>
          {n(
            '1-1',
            <div style={{ display: 'flex', alignItems: 'center', height: H46, flexShrink: 0, borderRadius: tok('radius-full'), background: tok('color-gray-200') }}>
              {n(
                '1-1-1',
                <button type="button" aria-haspopup="listbox" aria-expanded={!!listOpen} aria-label="업무 대상 목록" onClick={onList} style={{ ...half, padding: `0 ${tok('space-12')} 0 ${tok('space-20')}` }}>
                  <Icon name="filled/user" size={tok('size-20')} color={tok(strong)} />
                  <Text size={16} weight={600}>
                    {people.length}
                  </Text>
                  <Icon name={listOpen ? 'line/chevron-up' : 'line/chevron-down'} size={tok('size-14')} color={tok(strong)} />
                </button>,
              )}
              <Divider direction="vertical" length="100%" />
              {n(
                '1-1-2',
                <button type="button" aria-label="업무 대상 추가" title="업무 대상 추가" onClick={onNew} style={{ ...half, padding: `0 ${tok('space-16')} 0 ${tok('space-12')}`, color: tok('color-fg-neutral-faint') }}>
                  <Icon name="line/plus" size={tok('size-16')} />
                </button>,
              )}
            </div>,
          )}
          {people.map(show)}
        </div>
        {support.length ? (
          <Row gap={16} style={{ flexShrink: 0 }}>
            <Divider direction="vertical" length={H46} />
            {support.map(show)}
          </Row>
        ) : null}
      </div>
      {listOpen ? (
        <div role="listbox" aria-label="업무 대상 목록" style={{ position: 'absolute', zIndex: 1, top: tok('size-72'), left: tok('space-16'), width: tok('size-274'), padding: tok('space-6'), boxSizing: 'border-box', border: line, borderRadius: tok('radius-8'), background: tok('color-bg-base'), boxShadow: tok('shadow-medium') }}>
          {people.map((s) => (
            <button key={s.id} type="button" role="option" aria-selected={s.id === open} onClick={() => onPick?.(s.id)} style={{ ...bare, width: '100%', boxSizing: 'border-box', gap: tok('space-8'), padding: `${tok('space-8')} ${tok('space-10')}`, borderRadius: tok('radius-6'), background: s.id === open ? tok('color-bg-brand-faint-default') : 'transparent' }}>
              <Icon name={s.verified ? 'filled/verify' : 'filled/verify-off'} size={tok('size-16')} color={tok('color-t-blue-400')} />
              <Text size={14} weight={500}>
                {s.name}
              </Text>
              <Text size={12} tone="muted" style={{ marginLeft: 'auto' }}>
                {s.tasks[s.tasks.length - 1]?.label ?? 'Workspace'}
              </Text>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ---------- 사이드 내비게이션 바 (b-lnb) ----------

export interface NavEntry {
  id: string;
  label: string;
  icon: string;
  rows: string[];
}
export const NAV_TOP: NavEntry[] = [
  { id: 'menu', label: '메뉴 검색', icon: 'line/search', rows: ['고객정보 조회', '요금제 변경', '부가서비스 가입', '청구 내역 조회'] },
  { id: 'fav', label: '즐겨찾기', icon: 'line/star', rows: ['고객정보 조회', '미납 관리'] },
  { id: 'util', label: '유틸리티', icon: 'line/layers', rows: ['계산기', '우편번호 찾기', '문자 발송'] },
  { id: 'todo', label: 'To-Do', icon: 'line/bookmark', rows: ['요금제 변경 승인 대기', '명의변경 서류 확인', '콜백 요청 1건'] },
];
export const NAV_USER: NavEntry[] = [
  { id: 'me', label: '프로필', icon: 'line/user', rows: ['내 정보', '로그아웃'] },
  { id: 'set', label: '설정', icon: 'line/settings', rows: ['화면 설정', '알림 설정'] },
];
const NavBtn = ({ label, icon, count, on, boxed, onClick }: { label: string; icon: string; count?: string; on?: boolean; boxed?: boolean; onClick?: () => void }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    aria-expanded={boxed ? undefined : !!on}
    onClick={onClick}
    style={{ ...bare, position: 'relative', justifyContent: 'center', ...(boxed ? { width: tok('size-40'), height: tok('size-40'), boxSizing: 'border-box', borderRadius: tok('radius-12'), border: `${tok('border-width-2')} solid ${tok('color-border-neutral-strong')}` } : null) }}
  >
    <Icon name={icon} size={tok('size-32')} color={tok(on ? 'color-fg-brand-strong-default' : strong)} />
    {count ? (
      <span style={{ position: 'absolute', left: '60%', bottom: '60%', display: 'flex' }}>
        <Badge type="count" tone="highlight" emphasis="strong" size="small" count={count} />
      </span>
    ) : null}
  </button>
);
/** 사이드 내비게이션 바 (폭 98, 위아래 32, 아이콘 32 · 사이 48) + 항목을 열면 바로 옆 패널 */
export function Lnb({ open, external, todo, dark, n = off, onOpen, onRow, onMode }: { open?: string; external?: boolean; todo?: string; dark?: boolean; n?: Nf; onOpen?: (id: string) => void; onRow?: (label: string) => void; onMode?: () => void }) {
  const cur = [...NAV_TOP, ...NAV_USER].find((e) => e.id === open);
  const g: CSSProperties = { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tok('space-40') };
  return (
    <div style={{ display: 'flex', width: 'max-content' }}>
      <nav aria-label="사이드 내비게이션 바" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tok('space-32'), width: sum('size-82', 'size-16'), minHeight: h82(9), boxSizing: 'border-box', padding: `${tok('space-32')} 0`, borderRadius: tok('radius-20'), background: shellBg }}>
        {n(
          '1-1',
          <Stack gap={6} align="center" style={{ padding: `${tok('space-24')} 0` }}>
            <Icon name="colored/logo" size={tok('size-36')} />
            {external ? <Badge tone="attention" emphasis="subtle" size="small" label="외부 접속" /> : null}
          </Stack>,
        )}
        {n(
          '1-2',
          <div style={g}>
            {NAV_TOP.map((e, i) => (
              <Fragment key={e.id}>{n(`1-2-${i + 1}`, <NavBtn {...e} count={e.id === 'todo' ? todo : undefined} on={e.id === open} onClick={() => onOpen?.(e.id)} />)}</Fragment>
            ))}
          </div>,
        )}
        <div style={{ marginTop: 'auto' }}>
          {n(
            '1-3',
            <div style={g}>
              {NAV_USER.map((e, i) => (
                <Fragment key={e.id}>{n(`1-3-${i + 1}`, <NavBtn {...e} on={e.id === open} onClick={() => onOpen?.(e.id)} />)}</Fragment>
              ))}
              {n('1-3-3', <NavBtn boxed label={dark ? '밝은 화면으로' : '어두운 화면으로'} icon={dark ? 'filled/view-mode' : 'filled/light-mode'} onClick={onMode} />)}
            </div>,
          )}
        </div>
      </nav>
      {cur ? (
        <section aria-label={cur.label} style={{ width: tok('size-274'), boxSizing: 'border-box', marginLeft: tok('space-8'), padding: `${tok('space-24')} ${tok('space-12')}`, border: line, borderRadius: tok('radius-12'), background: tok('color-bg-base') }}>
          <Row justify="space-between" style={{ padding: `0 ${tok('space-10')} ${tok('space-16')}` }}>
            <Text size={16} weight={600}>
              {cur.label}
            </Text>
            <Button type="iconPlain" size="medium" icon="line/close" label={`${cur.label} 닫기`} onClick={() => onOpen?.(cur.id)} />
          </Row>
          {cur.rows.map((r) => (
            <button key={r} type="button" onClick={() => onRow?.(r)} style={{ ...bare, width: '100%', boxSizing: 'border-box', padding: tok('space-10') }}>
              <Text size={14}>{r}</Text>
            </button>
          ))}
        </section>
      ) : null}
    </div>
  );
}

export const shell: Record<string, FC> = {
  communicator: () => (
    <States
      all
      note="앱 셸 오른쪽 고정 슬롯(폭 400). 콜 제어 → 1뎁스 탭 → 상담 대상 → 2뎁스 탭과 내용 순서이며, 폭과 위치는 화면마다 바꾸지 않는다."
      items={[
        ['1. 상담 중 · 상담 컨텍스트 — 인입 정보와 대화에서 추출한 요청사항', <Communicator n={mk(true)} />],
        ['2. 상담 중 · STT — 대화 내용을 순서대로 노출 (Figma에 없음, 내용 모양 TBD)', <Communicator sub="stt" />],
        ['3. 콜 대기 · 진행 중인 상담 없음 — [상담종료] 비활성, [수동다이얼] 활성 (Figma에 없음, TBD)', <Communicator call="idle" />],
      ]}
    />
  ),

  layout_body: () => {
    const body = (open: boolean, n: Nf) => (
      <Page wide={n !== off}>
        {area(n, '1-1', <PageTitle>고객정보 조회</PageTitle>)}
        {area(n, '1-2', <Callout tone="info" title="개인정보가 포함된 화면입니다. 업무 목적으로만 조회해 주세요." showDescription={false} showClose={false} />)}
        {area(n, '1-3', <SearchPanel n={n} />)}
        {area(n, '1-4', <Info open={open} summary={SUMMARY} detail={DETAIL} n={n} tk="1-4-1" />)}
        {area(n, '1-5', <Tabs type="underline" size="large" items={BODY_TABS} defaultValue="0" />)}
        {area(n, '1-6', <Content n={n} k="1-6" rows={EVENTS.filter((r) => r[3] === '강남점').slice(0, 5)} total={22} selected={[1]} />)}
      </Page>
    );
    return (
      <States
        all
        note="일반형 업무 화면의 본문. 페이지 타이틀 → 사용 안내 → 조회조건 → 상세정보 → 탭 → 컨텐트 순서를 지킨다. 사용 안내 · 조회조건 · 상세정보 · 탭은 필요할 때만 둔다."
        items={[
          ['1. 상세정보 펼침 · 컨텐트가 아래로 밀리고 페이지 전체에 세로 스크롤 (Figma 견본)', body(true, mk(true))],
          ['2. 처음 상태 · 상세정보 접힘 — 한 화면에 담고 결과는 컨텐트 안에서 넘긴다 (Figma에 없음, 스펙 근거)', body(false, off)],
          [
            '3. 선택 블록 생략 · 화면 전체 조건과 마스터 정보가 없는 화면은 페이지 타이틀 → 컨텐트만 (Figma에 없음)',
            <Page>
              <PageTitle>처리 이력</PageTitle>
              <Content rows={EVENTS.slice(0, 3)} total={3} search={false} applied={[]} />
            </Page>,
          ],
        ]}
      />
    );
  },

  detail_page: () => {
    const page = (body: ReactNode | undefined, n: Nf, open = true) => (
      <Page wide={n !== off}>
        {area(n, '1-1', <ContextBar n={n} />, { paddingTop: tok('space-14') })}
        {area(n, '1-2', <RecordTitle n={n} />, { paddingTop: tok('space-14') })}
        {area(n, '1-3', <Info open={open} summary={[['고객명', '홍길동'], ['생년월일', '1988.**.**'], ['요금제', '5G 프리미엄']]} detail={DETAIL3} n={n} tk="1-3-1" />)}
        {area(n, '1-4', <Content n={n} k="1-4" search={!body} rows={EVENTS.filter((r) => r[3] === '강남점').slice(0, 5)} total={22} selected={[1]} applied={body ? [] : undefined} body={body} />)}
        {area(n, '1-5', <PageCta n={n} />)}
      </Page>
    );
    return (
      <States
        all
        note="목록에서 고른 레코드로 본문을 통째로 바꾼 화면. GNB와 사이드 내비게이션 바는 그대로 두고, [뒤로]나 Esc로 돌아가면 목록의 조회조건 · 스크롤 위치 · 페이지를 유지한다. 저장 범위가 페이지 전체이면 맨 아래에 페이지 CTA를 하나 고정한다."
        items={[
          ['1. 기본 · 상세정보 펼침 — 콘텍스트 바 [뒤로] → 레코드 타이틀 → 상세정보 → 컨텐트 → 페이지 CTA (Figma 견본, CTA 문구 · 버튼 TBD)', page(undefined, mk(true))],
          [
            '2. 불러오는 중 · 레코드명은 목록에서 넘겨받아 먼저 노출, 나머지는 스켈레톤 (Figma에 없음)',
            <Page>
              <ContextBar />
              <RecordTitle />
              <div style={{ padding: tok('space-20'), border: line, borderRadius: tok('radius-12') }}>
                <Skeleton width="60%" height={tok('size-20')} />
              </div>
              <Content search={false} applied={[]} rows={[]} total={0} body={<LoadingRows />} />
              <PageCta />
            </Page>,
          ],
          ['3. 결과 없음 · 표 자리에 안내 (Figma에 없음, 문구 TBD)', page(<Empty icon="line/search" title="처리 이력이 없습니다." desc="이 회선에 등록된 처리 이력이 없습니다." />, off, false)],
          [
            '4. 불러오기 실패 · 오류 안내와 [다시 시도] (Figma에 없음, 문구 TBD)',
            page(
              <Empty icon="colored/error" title="처리 이력을 불러오지 못했습니다." desc="잠시 후 다시 시도해 주세요.">
                {mk(true)('1-4-7', <Button appearance="base" size="medium" label="다시 시도" showLeadingIcon leadingIcon="line/retry" />)}
              </Empty>,
              off,
              false,
            ),
          ],
        ]}
      />
    );
  },

  error_screen: () => {
    const inBody = (k: ErrKind, n: Nf = off) => (
      <ShellFrame>
        <ErrorBody kind={k} n={n} />
      </ShellFrame>
    );
    return (
      <States
        all
        note="화면 자체를 쓸 수 없을 때. 세션 만료는 전체 뷰포트를 덮고, 권한 없음 · 서버 오류 · 네트워크 끊김은 본문만 덮어 GNB · 사이드 내비게이션 바 · 커뮤니케이터 · 브레드크럼을 남긴다."
        items={[
          ['1. 세션 만료 · 전체 뷰포트를 덮음', <Card pad={0}><ErrorBody kind="session" n={mk(['1-1', '1-2', '1-3', '1-3-1', '1-4'])} /></Card>],
          ['2. 권한 없음 · 요청할 수단 없음 — [이전으로]만', inBody('locked')],
          ['3. 권한 없음 · 권한 요청 가능', inBody('request')],
          ['4. 권한 없음 · 권한 요청 또는 업무 이관 가능', inBody('transfer', mk(['1-3-2', '1-3-3', '1-3-4']))],
          ['5. 권한 없음 · 승인 대기중', inBody('waiting')],
          ['6. 권한 없음 · 승인 대기중, 업무 이관 가능', inBody('waitTransfer')],
          ['7. 서버 오류', inBody('server', mk(['1-3-5']))],
          ['8. 네트워크 끊김 · 에러코드 대신 상태 문구', inBody('network')],
        ]}
      />
    );
  },

  'b-gnb': () => (
    <States
      all
      note="화면 맨 위 고정(높이 86). 세션은 한 번에 하나만 펼치고, 접힌 세션은 업무 대상명 · 마지막 업무명 · 열린 업무 수만 보인다. 지원업무세션은 오른쪽 끝에 구분선으로 나눠 둔다."
      items={[
        ['1. 업무세션 펼침 · 김지훈 고객의 업무 탭 2개, 지원업무세션 접힘', <Gnb sessions={SESSIONS.slice(1)} open="s2" task="b" n={mk(true)} no={{ s2: '1-2', sup: '1-4' }} />],
        ['2. 지원업무세션 펼침, 업무세션 접힘 · HOME 탭은 맨 왼쪽 고정, 닫기 없음 (Figma에 없음, 스펙 근거)', <Gnb sessions={[SESSIONS[0], SESSIONS[2]]} open="sup" task="home" n={mk(['1-3', '1-3-1', '1-5', '1-5-1', '1-5-2'])} no={{ s1: '1-3', sup: '1-5' }} />],
        [
          '3. 업무 대상 목록 열림 · 고르면 그 업무 대상으로 이동 (Figma에 없음, 목록 모양 TBD)',
          <div style={{ paddingBottom: w(1.5) }}>
            <Gnb sessions={[SESSIONS[0], { ...SESSIONS[1], tasks: SESSIONS[1].tasks.slice(0, 1) }]} open="s2" task="b" listOpen />
          </div>,
        ],
        ['4. 미인증 고객 · 인증 표시가 꺼지고 이름을 마스킹 (Figma에 없음, 스펙 근거)', <Gnb sessions={[{ id: 'x', name: '이*영', tasks: [{ id: 'q', label: '통합고객정보', st: 'progress' }] }]} open="x" task="q" />],
      ]}
    />
  ),

  'b-lnb': () => (
    <States
      all
      note="화면 왼쪽 고정(폭 98). 로고 → 업무 항목 → 사용자 항목 순서이며 한 번에 하나만 연다. 연 항목은 아이콘 색으로만 강조한다."
      items={[
        ['1. 기본 · 열린 항목 없음', <Lnb n={mk(true)} />],
        ['2. 항목 열림 · 메뉴 검색 패널, 처리할 To-Do 3건 배지 (Figma에 없음, 패널 · 배지 모양 TBD)', <Lnb open="menu" todo="3" />],
        ['3. 외부망 접속 · 로고 아래 외부 접속 배지 (Figma에 없음, 스펙 근거)', <Lnb external />],
      ]}
    />
  ),
};
