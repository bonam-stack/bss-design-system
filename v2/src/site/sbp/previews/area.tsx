// 등록 UI 패턴 미리보기 · 영역 · 레이아웃 · 페이지 헤더 · 액션 · 상세정보 (DS 컴포넌트 + sbp/kit 틀)
// 디스크립션 번호는 SB스튜디오 채번 규칙의 3단 구조: 섹션 '1'(블록 전체) → 컴포넌트 1-n(부품 하나하나, 레이아웃이면 슬롯에 넣은 블록 하나하나)
// → 동작 1-n-m(그 컴포넌트 안에서 동작이 있는 하위 요소만). 순서는 위 → 아래, 같은 줄은 왼 → 오. 여러 상태 그림이면 대표 그림 한 곳에만 붙인다.
// 번호는 kit의 N으로 감싸 붙이고, DS 컴포넌트 안쪽 요소(탭 하나 · 브레드크럼 링크 · 표 열 · 닫기 등)는 Pin으로 그 자리를 재어 붙인다.
// 컴포넌트 상자 왼쪽 위에 바로 동작 요소가 오거나 촘촘한 세로 목록(내비게이션 항목)이면 Out(왼쪽 바깥으로 내민 번호 상자)으로 배지가 겹치거나 글자를 가리지 않게 한다.
import { Fragment, useEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Badge, Breadcrumb, Button, Callout, Divider, FilterChip, Icon, LookupField, Pagination, RemoveChip, SearchField, Tabs, TextField, tok } from '../../../ds';
import { DatePicker, Select } from '../pick';
import type { CalloutProps } from '../../../ds';
import { Bar, Card, DataGrid, Grow, Mock, N, Row, Slot, Stack, Text } from '../kit';

import { mk, off, line, w, px24, pad1224, tabs, grid12, States, Out, Pin, seq, gridCol, Pair, Hint, Frame } from './parts';
import type { Nf } from './parts';

// ---------- 액션 (action_basic · action_bottom) ----------

/** 액션 영역 띠 (높이 60 · 상하 12 · 좌우 24, 자체 테두리 · 바탕 없음). 줄이 넘어가도 오른쪽 묶음은 우하단(margin-left auto) */
const actionBar: CSSProperties = { padding: pad1224, minHeight: `calc(${tok('size-20')} * 3)`, boxSizing: 'border-box', flexWrap: 'wrap', gap: tok('space-16') };

/** '관련 기능' 메뉴 패널 (메뉴 컴포넌트 미정의 → 틀로 그림). 제목 + 설명 2줄, 아이콘 · 구분선 없음. 항목마다 번호(n, 앞부분 k).
 *  z-index를 두지 않는다: 위치 지정 요소라 아래 표 자리 위에 그려지고, 미리보기 번호 층(뒤에 오는 형제)이 패널 위에 보이게 */
const MENU = [
  ['이력 조회', '변경 이력을 확인합니다.'],
  ['담당자 지정', '담당자를 지정·변경합니다.'],
  ['알림 발송', '관련자에게 알림을 보냅니다.'],
  ['복사', '선택 항목을 복사합니다.'],
  ['내보내기', '외부 포맷으로 내보냅니다.'],
];
const MenuPanel = ({ n, k }: { n: Nf; k: string }) => (
  <div
    role="menu"
    style={{
      position: 'absolute',
      top: '100%',
      left: 0,
      marginTop: tok('space-4'),
      width: tok('size-274'),
      padding: `${tok('space-24')} ${tok('space-6')} ${tok('space-6')}`,
      background: tok('color-bg-base'),
      border: line,
      borderRadius: tok('radius-8'),
      boxShadow: tok('shadow-medium'),
      display: 'flex',
      flexDirection: 'column',
      gap: tok('space-20'),
    }}
  >
    {MENU.map(([t, d], i) => (
      <Fragment key={t}>
        {n(
        `${k}-${i + 1}`,
        <Stack gap={2} style={{ padding: `${tok('space-4')} ${tok('space-10')}` }}>
          <Text size={14} weight={600}>
            {t}
          </Text>
          <Text size={12} tone="muted">
            {d}
          </Text>
        </Stack>,
        )}
      </Fragment>
    ))}
  </div>
);

/** '관련 기능' 버튼 그룹 트리거: 누르면 메뉴가 열리고(트리거 강조), 다시 누르거나 바깥을 누르거나 Esc로 닫힌다. 드롭다운 화살표는 붙이지 않는다 */
function RelatedMenu({ defaultOpen = false, n = off, k = '' }: { defaultOpen?: boolean; n?: Nf; k?: string }) {
  const [open, setOpen] = useState(defaultOpen);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault(); // 처리한 Esc 표시 (디스크립션 창이 함께 닫히지 않게)
      setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <span ref={box} style={{ position: 'relative', display: 'inline-flex' }}>
      {n(
        k,
        <Button
          appearance="accent"
          size="medium"
          label="관련 기능"
          showLeadingIcon
          leadingIcon="line/layers"
          state={open ? 'pressed' : undefined}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        />,
      )}
      {open ? <MenuPanel n={n} k={k} /> : null}
    </span>
  );
}

/** action_basic 한 줄: 좌측 선택 처리(1-1 ~ 1-4) / 우측 집계 · 비선택 · CTA(1-5 ~ 1-8) */
const ActionBasic = ({ sel, open, n = off }: { sel: number; open?: boolean; n?: Nf }) => (
  <Bar top={false} bottom style={actionBar}>
    <Row gap={12} wrap>
      {n(
        '1-1',
        <Text size={14}>
          <Text size={14} weight={600} tone="brand">
            {sel}건
          </Text>{' '}
          선택됨
        </Text>,
      )}
      {n('1-2', <Button type="text" appearance="base" label={sel ? '선택 해제' : '전체 선택'} />)}
      {n('1-3', <Button appearance="secondary" size="medium" label="일괄 적용" disabled={!sel} />)}
      {n('1-4', <Button appearance="danger" size="medium" label="선택 삭제" showLeadingIcon leadingIcon="line/delete" disabled={!sel} />)}
    </Row>
    <Row gap={12} wrap justify="flex-end" style={{ marginLeft: 'auto' }}>
      {n(
        '1-5',
        <Text size={14} tone="muted">
          선택 합계{' '}
          <Text size={14} weight={600}>
            {sel ? '636,000원' : '0원'}
          </Text>
        </Text>,
      )}
      <RelatedMenu defaultOpen={open} n={n} k="1-6" />
      {n('1-7', <Button appearance="secondary" size="medium" label="엑셀 다운로드" showLeadingIcon leadingIcon="line/download" />)}
      {n('1-8', <Button appearance="primary" size="medium" label="저장" />)}
    </Row>
  </Bar>
);

/** 제출 바 (action_bottom): 높이 64 · 좌우 24 · 모서리 12. 왼쪽 상태 메시지, 오른쪽 끝 [임시저장] · [신청제출]. ks = [상태 메시지, 임시저장, 신청제출] 번호 */
const SubmitBar = ({ unmet, n = off, ks = ['1-1', '1-2', '1-3'] }: { unmet?: number; n?: Nf; ks?: (string | null)[] }) => {
  const at = (k: string | null, el: ReactNode) => (k ? n(k, el) : el);
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: tok('space-8'),
        minHeight: tok('size-64'),
        boxSizing: 'border-box',
        padding: `${tok('space-8')} ${tok('space-24')}`,
        border: line,
        borderRadius: tok('radius-12'),
        background: tok('color-bg-base'),
      }}
    >
      {unmet
        ? at(
            ks[0],
            <Row gap={8}>
              <Icon name="colored/error" size={tok('size-20')} />
              <Text size={14} weight={500}>
                미충족 항목이{' '}
                <Text size={14} weight={500} tone="danger">
                  {unmet}건
                </Text>{' '}
                있습니다
              </Text>
            </Row>,
          )
        : null}
      <Row gap={8} style={{ marginLeft: 'auto', flexShrink: 0 }}>
        {at(ks[1], <Button appearance="secondary" size="large" label="임시저장" />)}
        {at(ks[2], <Button appearance="primary" size="large" label="신청제출" showLeadingIcon leadingIcon="line/check" disabled={!!unmet} />)}
      </Row>
    </div>
  );
};

// ---------- 상세정보 (detail_info) ----------

const SUMMARY = [
  ['회선번호', '010-0000-0000'],
  ['고객명', '홍길동'],
  ['코드', '0000-0000'],
  ['등록일', '0000.00.00'],
];
/** 상세 영역 예시: SB 원문 전제(4열 2행 · 구분/등록일 … 담당자/건수) 그대로. 마스터의 상세 영역은 슬롯(Data group detail)이라 견본 3열은 내용 예시일 뿐 열 수 규칙이 아니다 */
const DETAIL = [
  [['구분', '옵션 1'], ['등록일', '0000.00.00']],
  [['등급', '옵션 2'], ['변경일시', '0000.00.00 00:00:00']],
  [['채널', '옵션 3'], ['금액', '10,000원']],
  [['담당자', '홍길동'], ['건수', '000']],
];

/** 레이블-값 쌍 (Figma DataItem: 레이블 14/400 · 값 14/600, 사이 12). 값이 길면 말줄임 + 툴팁 */
const DataPair = ({ k, v }: { k: string; v: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-12'), minWidth: 0, maxWidth: '100%' }}>
    <Text size={14} tone="muted" style={{ whiteSpace: 'nowrap', flexShrink: 0 }}>
      {k}
    </Text>
    <span title={v} style={{ display: 'flex', minWidth: 0 }}>
      <Text size={14} weight={600} style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {v || '-'}
      </Text>
    </span>
  </div>
);

/**
 * 상세정보 모듈 (Figma 마스터 [#b-ps-detail] v2.6): 외곽선 · 모서리 12 · 바탕 없음 · 안쪽 여백 16, 요약과 상세 사이 16.
 * 요약 줄(위아래 4 · 왼쪽 6) = 쌍 그룹(1-1, 쌍 사이 32) + 줄 오른쪽 끝 토글(1-2, Button text · base · fixed + 뒤 아이콘 chevron, 닫힘 '열기' · 열림 '접기')
 * → 펼침이면 상세 영역(1-3, 옅은 바탕 · 모서리 8 · 여백 16 · 20, 열마다 쌍 2개(사이 8) · 열 사이 세로 구분선). 마스터의 타이틀(showTitle)은 SB 원문에 없어 끈다
 */
const InfoModule = ({ open, n }: { open: boolean; n: Nf }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-16'), padding: tok('space-16'), border: line, borderRadius: tok('radius-12'), minWidth: 0 }}>
    <Row gap={16} wrap style={{ padding: `${tok('space-4')} 0 ${tok('space-4')} ${tok('space-6')}`, rowGap: tok('space-12') }}>
      {n(
        '1-1',
        <Row gap={32} wrap style={{ rowGap: tok('space-12') }}>
          {SUMMARY.map(([k, v]) => (
            <DataPair key={k} k={k} v={v} />
          ))}
        </Row>,
      )}
      <span style={{ marginLeft: 'auto', display: 'flex' }}>
        {n('1-2', <Button type="text" appearance="base" label={open ? '접기' : '열기'} showTrailingIcon trailingIcon={open ? 'line/chevron-up' : 'line/chevron-down'} aria-expanded={open} style={{ flexShrink: 0 }} />)}
      </span>
    </Row>
    {open
      ? n(
          '1-3',
          <div style={{ display: 'flex', alignItems: 'stretch', gap: tok('space-20'), padding: `${tok('space-16')} ${tok('space-20')}`, borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint'), minWidth: 0 }}>
            {DETAIL.map((col, i) => (
              <Fragment key={i}>
                {i ? <Divider direction="vertical" length="auto" style={{ alignSelf: 'stretch' }} /> : null}
                <Stack gap={8} align="flex-start" style={{ flex: '1 1 0' }}>
                  {col.map(([k, v]) => (
                    <DataPair key={k} k={k} v={v} />
                  ))}
                </Stack>
              </Fragment>
            ))}
          </div>,
        )
      : null}
  </div>
);

// ---------- 폼 레이아웃 (layout_form_big · layout_form_stack) ----------

/** 슬롯 카드: 헤더(또는 상단 바) · 본문 · 하단 바를 세로로 */
const SlotCard = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <Card pad={0} style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', height: '100%', boxSizing: 'border-box', ...style }}>
    {children}
  </Card>
);
const SlotHead = ({ title, children }: { title: ReactNode; children?: ReactNode }) => (
  <Bar top={false} bottom style={{ padding: pad1224, flexWrap: 'wrap' }}>
    <Text size={16} weight={600}>
      {title}
    </Text>
    {children ? <Row gap={8} style={{ marginLeft: 'auto' }}>{children}</Row> : null}
  </Bar>
);
const SlotFoot = ({ children }: { children: ReactNode }) => (
  <Bar pad={12} style={{ padding: pad1224, flexWrap: 'wrap', marginTop: 'auto' }}>
    {children}
  </Bar>
);
const body: CSSProperties = { padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-16')}` };

/** 입력 슬롯 · form_input 단순형: 헤더 오른쪽 끝 [송신](k-1, 항상 활성) → 한 열 입력(k-2 · k-3) → 하단 상태 바 */
const InputBasic = ({ size, n = off, k = '' }: { size: 'large' | 'medium'; n?: Nf; k?: string }) => (
  <>
    <SlotHead title="발급 정보 입력">{n(`${k}-1`, <Button appearance="primary" size="medium" label="송신" />)}</SlotHead>
    <Stack gap={24} style={body}>
      {n(`${k}-2`, <TextField size={size} label="신청자명" showLabel importance="required" showRequired defaultValue="홍길동" width="100%" />)}
      {n(`${k}-3`, <LookupField size="medium" label="요금제" showLabel importance="required" actionType="square" actionLabel="검색" defaultValue="5G 프리미엄" width="100%" />)}
    </Stack>
    <SlotFoot>
      <Text size={12} tone="muted">
        담당자 연락처
      </Text>
      <Text size={12} weight={600}>
        010-1234-5678
      </Text>
    </SlotFoot>
  </>
);

/** 결과 슬롯 · form_preview 처리 결과형 (처리 대기): 상단 액션 바 후속 버튼(보조 k-1 → 주 k-2) 비활성 + 처리 대기 안내 */
const ResultBasic = ({ n = off, k = '' }: { n?: Nf; k?: string }) => (
  <>
    <Bar top={false} bottom style={{ padding: pad1224, flexWrap: 'wrap' }}>
      <Text size={16} weight={600}>
        처리 결과
      </Text>
      <Row gap={8} style={{ marginLeft: 'auto' }}>
        {n(`${k}-1`, <Button appearance="secondary" size="medium" label="반려" disabled />)}
        {n(`${k}-2`, <Button appearance="primary" size="medium" label="승인요청" disabled />)}
      </Row>
    </Bar>
    <Hint>처리 대기 · 입력값을 송신하면 처리 결과가 여기에 표시됩니다.</Hint>
  </>
);

/** 폼 그룹 [이름, 필수, 펼침] (빅 폼 조합 · 그룹 조합 예시) */
const GROUPS: [string, boolean, boolean][] = [
  ['고객 정보', true, true],
  ['상품/요금제', true, true],
  ['부가서비스', false, false],
  ['단말/할부', false, false],
  ['결제/청구', true, false],
  ['함께 가입 회선', false, false],
  ['약정/동의', true, false],
];

/**
 * 입력 슬롯 · form_input 그룹형: 상단 그룹 바로가기(k-1, tab_anchor · 하단 라인) → 폼 그룹(k-2, accordion · 필수 배지, 그룹 안 필드 k-3 ~ k-5)
 * → 하단 상태 바(입력 보조 버튼 k-6 · k-7 오른쪽)
 */
const InputGroup = ({ n = off, k = '' }: { n?: Nf; k?: string }) => {
  const fields: Record<string, ReactNode> = {
    '고객 정보': (
      <>
        {n(`${k}-3`, <TextField size="medium" label="고객명" showLabel importance="required" showRequired defaultValue="홍길동" width="100%" />)}
        {n(`${k}-4`, <TextField size="medium" label="생년월일" showLabel importance="required" showRequired width="100%" />)}
      </>
    ),
    '상품/요금제': <div style={{ gridColumn: 'span 2' }}>{n(`${k}-5`, <LookupField size="medium" label="요금제" showLabel importance="required" actionType="square" actionLabel="검색" width="100%" />)}</div>,
  };
  return (
    <>
      <div style={{ borderBottom: line, paddingTop: tok('space-24'), overflowX: 'auto', scrollbarWidth: 'none' }}>
        <div style={{ padding: px24, width: 'max-content' }}>{n(`${k}-1`, <Tabs type="anchor" size="small" items={tabs(GROUPS.map(([g]) => g))} defaultValue="0" />)}</div>
      </div>
      <div style={{ paddingTop: tok('space-20') }}>
        {n(
        `${k}-2`,
        <div>
          {GROUPS.map(([g, req, open]) => (
            <Accordion key={g} type="basic" size="large" title={g} showBadge={req} badgeLabel="필수" defaultListState={open ? 'expanded' : 'collapsed'} width="100%">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: tok('space-16'), paddingTop: tok('space-12') }}>
                {fields[g] ?? (
                  <Text size={14} tone="faint">
                    입력 항목
                  </Text>
                )}
              </div>
            </Accordion>
          ))}
        </div>,
        )}
      </div>
      <SlotFoot>
        <Text size={12} tone="muted">
          필수 그룹 4개 중 2개 입력
        </Text>
        <Row gap={8} style={{ marginLeft: 'auto' }}>
          {n(`${k}-6`, <Button appearance="base" size="medium" label="고객인증" />)}
          {n(`${k}-7`, <Button appearance="base" size="medium" label="적격심사" />)}
        </Row>
      </SlotFoot>
    </>
  );
};

/**
 * 결과 슬롯 · form_preview 실시간 프리뷰형 (입력 중 · 미충족 2건): 요약 · 제출 전 확인(k-1) → 제출 바
 * (count: 미충족 건수 k-2 · 결과 보조 · 임시저장 · 제출 비활성, 번호는 차례로 이어진다)
 */
const ResultGroup = ({ n = off, k = '', count }: { n?: Nf; k?: string; count?: boolean }) => {
  const o = count ? 1 : 0;
  return (
    <>
      <SlotHead title="신청 요약">
        <Badge type="basic" tone="attention" label="미충족 2건" />
      </SlotHead>
      <Stack gap={12} style={body}>
        <Row justify="space-between">
          <Text size={14} tone="muted">
            월 예상 요금
          </Text>
          <Text size={16} weight={600}>
            59,000원
          </Text>
        </Row>
        <Pair k="고객명" v="홍길동" />
        <Pair k="요금제" v="-" />
        <Stack gap={6} style={{ borderTop: line, paddingTop: tok('space-10') }}>
          <Text size={12} tone="faint">
            제출 전 확인
          </Text>
          <div style={{ paddingTop: tok('space-12') }}>{n(`${k}-1`, <Callout tone="danger" title="생년월일 · 요금제 미입력" showDescription={false} showClose={false} />)}</div>
        </Stack>
      </Stack>
      <SlotFoot>
        {count
          ? n(
              `${k}-2`,
              <Text size={14} weight={500}>
                미충족{' '}
                <Text size={14} weight={500} tone="danger">
                  2건
                </Text>
              </Text>,
            )
          : null}
        <Row gap={12} wrap justify="flex-end" style={{ marginLeft: 'auto', rowGap: tok('space-24') }}>
          {n(`${k}-${2 + o}`, <Button appearance="base" size="medium" label="예상청구서" />)}
          {n(`${k}-${3 + o}`, <Button appearance="base" size="medium" label="임시저장" />)}
          {n(`${k}-${4 + o}`, <Button appearance="primary" size="medium" label="제출" disabled />)}
        </Row>
      </SlotFoot>
    </>
  );
};

// ---------- 분할 영역 (layout_form_split) ----------

/** 세로 탭 · 다단 탭 항목 (tabs 세로 배치를 틀로 그림): 라벨(말줄임) + 오른쪽 끝 건수. 선택 = 브랜드 글자 · 옅은 브랜드 바탕 · 안쪽 강조 선 */
const NavItem = ({ label, count, on, inner }: { label: string; count?: string; on?: boolean; inner?: boolean }) => (
  <div
    role="tab"
    aria-selected={!!on}
    style={{
      display: 'flex',
      alignItems: 'center',
      gap: tok('space-8'),
      height: tok('size-44'),
      padding: `0 ${tok('space-12')} 0 ${tok(inner ? 'space-12' : 'space-24')}`,
      background: on ? tok('color-bg-brand-faint-default') : undefined,
      boxShadow: on ? `inset ${tok('border-width-2')} 0 0 ${tok('color-border-brand-strong-default')}` : undefined,
    }}
  >
    <Text size={14} weight={on ? 600 : 400} tone={on ? 'brand' : 'strong'} style={{ display: 'block', flex: '1 1 0', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
      {label}
    </Text>
    {count ? <Badge type="count" tone="neutral" emphasis="subtle" size="small" count={count} /> : null}
  </div>
);

type StepSt = 'completed' | 'current' | 'upcoming' | 'error';
/** 단계형 항목 (steps 세로 배치를 틀로 그림): 단계 표시(원) → 단계 이름 → 보조 상태 문구, 단계 사이 세로 연결선 */
function StepNav({ n, name, sub, status, last }: { n: number; name: string; sub: string; status: StepSt; last?: boolean }) {
  const err = status === 'error';
  const ind = err ? 'color-bg-danger-strong' : `steps-${status}-indicator-color-bg-default`;
  const fg = err ? 'color-fg-neutral-on-inverse' : `steps-${status}-indicator-color-fg-default`;
  return (
    <div aria-current={status === 'current' ? 'step' : undefined} aria-disabled={status === 'upcoming' || undefined} style={{ display: 'flex', gap: tok('space-10'), padding: `${tok('space-8')} ${tok('space-12')} 0 ${tok('space-24')}` }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', flexShrink: 0 }}>
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: tok('steps-indicator-size'),
            height: tok('steps-indicator-size'),
            borderRadius: tok('steps-indicator-radius'),
            background: tok(ind),
            color: tok(fg),
          }}
        >
          {status === 'completed' || err ? (
            <Icon name={err ? 'line/danger' : 'line/check'} size={tok('steps-icon-size')} color={tok(fg)} />
          ) : (
            <Text size={12} weight={600} style={{ color: tok(fg) }}>
              {n}
            </Text>
          )}
        </span>
        {last ? null : <span style={{ flex: '1 1 auto', minHeight: tok('space-8'), borderLeft: `${tok('steps-connector-border-width')} solid ${tok('steps-connector-color-border-default')}` }} />}
      </div>
      <Stack gap={2} style={{ paddingBottom: tok('space-12'), minWidth: 0 }}>
        <Text size={14} weight={status === 'current' ? 600 : 400} tone={status === 'current' ? 'brand' : status === 'upcoming' ? 'faint' : err ? 'danger' : 'strong'}>
          {name}
        </Text>
        <Text size={12} tone={err ? 'danger' : 'faint'}>
          {sub}
        </Text>
      </Stack>
    </div>
  );
}

/** 컨텐트 쪽 표 (table_basic 자리). cols: 열 번호(왼쪽부터, 비우면 번호 없음) · narrow: 상세 패널을 함께 둘 때 등록일 열을 빼고(패널로 옮김) 첫 행을 고른 상태 */
const SplitTable = ({ edit, cols = [], narrow }: { edit?: boolean; cols?: string[]; narrow?: boolean }) => {
  const all = [{ label: '상품명', sort: true }, { label: '월정액', align: 'right' as const, sort: true }, { label: '상태', sort: true, w: `calc(${tok('size-40')} * 2.25)` }, { label: '등록일', sort: true, w: `calc(${tok('size-40')} * 3)` }];
  const rows = [
    ['5G 프리미엄', '#59,000', '운영중', '2026.08.21'],
    ['5G 스탠다드', '#45,000', '운영중', '2026.08.14'],
    ['5G 슬림', '#33,000', '대기', '2026.08.02'],
  ];
  return (
    <Pin marks={cols.map((n, i) => ({ n, sel: gridCol(i + 1), mode: 'col' as const }))}>
      <DataGrid cols={narrow ? all.slice(0, 3) : all} rows={narrow ? rows.map((r) => r.slice(0, 3)) : rows} selected={narrow ? [0] : undefined} active={edit ? { 0: 'edit' } : undefined} />
    </Pin>
  );
};

/**
 * 상세 패널 (Figma 분할블록 List의 <탭> · <다단 탭> 견본 오른쪽 P-Detail Panel 400 × 738, 속성 1=조회후). SB 원문(layout_form_split)에는 없는 영역이라 번호를 붙이지 않는다.
 * 위 Title Area(높이 60, 오른쪽 버튼 2개) → Container(여백 24, 묶음 사이 24: 타이틀 · 텍스트 / FilterChip 3개 / 청구액 / 타이틀 + Label · Text 쌍) → footer(여백 16 · 24, '레이블 : 값')
 * 버튼 · 칩 · 값 문구는 Figma 자리 글자(Button · 유형A · Label/Text)를 예시 값으로 채운 것(TBD)
 */
const DetailPanelTitle = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={600}>
    {children}
  </Text>
);
const SplitDetail = () => (
  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minWidth: 0 }}>
    <Bar top={false} bottom style={{ padding: `${tok('space-12')} ${tok('space-24')}` }}>
      <Row gap={8} style={{ marginLeft: 'auto' }}>
        <Button appearance="secondary" size="medium" label="복사" />
        <Button appearance="primary" size="medium" label="수정" />
      </Row>
    </Bar>
    <Stack gap={24} style={{ padding: tok('space-24'), flex: '1 1 auto' }}>
      <Stack gap={4}>
        <DetailPanelTitle>상품 요약</DetailPanelTitle>
        <Text size={14} tone="muted">
          모바일 › 5G · 5G 프리미엄
        </Text>
      </Stack>
      <Row gap={8} wrap>
        {['전체', '개인', '법인'].map((t, i) => (
          <FilterChip key={t} size="medium" label={t} selection={i === 0 ? 'selected' : 'unselected'} />
        ))}
      </Row>
      <Row gap={12}>
        <Text size={14} tone="muted">
          청구액
        </Text>
        <Text size={16} weight={600} style={{ marginLeft: 'auto' }}>
          59,000원
        </Text>
      </Row>
      <Stack gap={8}>
        <DetailPanelTitle>기본 정보</DetailPanelTitle>
        <DataPair k="상품명" v="5G 프리미엄" />
        <DataPair k="분류" v="모바일 › 5G" />
        <DataPair k="월정액" v="59,000원" />
      </Stack>
      <Stack gap={8}>
        <DetailPanelTitle>판매 정보</DetailPanelTitle>
        <DataPair k="상태" v="운영중" />
        <DataPair k="등록일" v="2026.08.21" />
      </Stack>
    </Stack>
    <Bar style={{ padding: `${tok('space-16')} ${tok('space-24')}`, marginTop: 'auto' }}>
      <Text size={14} tone="muted">
        상품 코드 : P-0001
      </Text>
    </Bar>
  </div>
);

/** 분할 영역: 12 그리드, 카드 없이 세로 구분선 하나로 내비게이션 | 컨텐트. nk · ck = 내비게이션 · 컨텐트 컴포넌트 번호(없으면 번호 없음)
 *  detail: 오른쪽 상세 패널(Figma 견본 P-Detail Panel)을 dspan칸으로 더한다 — 컨텐트와도 세로 구분선 하나로 나눈다 */
const Split = ({ nav, span, nk, ck, detail, dspan = 4, children }: { nav: ReactNode; span: number; nk?: string; ck?: string; detail?: ReactNode; dspan?: number; children: ReactNode }) => {
  const navBox = <div style={{ borderRight: line, paddingTop: tok('space-24'), paddingBottom: tok('space-8'), minWidth: 0, height: '100%', boxSizing: 'border-box' }}>{nav}</div>;
  const content = <div style={{ minWidth: 0, height: '100%' }}>{children}</div>;
  const rest = 12 - span - (detail ? dspan : 0);
  return (
    <Card pad={0}>
      <div style={grid12}>
        {nk ? (
          <Out n={nk} style={{ gridColumn: `span ${span}` }}>
            {navBox}
          </Out>
        ) : (
          <div style={{ gridColumn: `span ${span}`, minWidth: 0 }}>{navBox}</div>
        )}
        {ck ? (
          <Out n={ck} style={{ gridColumn: `span ${rest}` }}>
            {content}
          </Out>
        ) : (
          <div style={{ gridColumn: `span ${rest}`, minWidth: 0 }}>{content}</div>
        )}
        {detail ? <div style={{ gridColumn: `span ${dspan}`, borderLeft: line, minWidth: 0 }}>{detail}</div> : null}
      </div>
    </Card>
  );
};

// ---------- 다단 영역 (layout_content_columns) ----------

const COL_HINT = '탭을 포함해 등록된 어떤 UI 패턴 · 컴포넌트로도 채울 수 있음';
/** 단 하나의 빈 컨텐트 슬롯 */
const ColSlot = ({ children = COL_HINT }: { children?: ReactNode }) => (
  <Slot h="large" style={{ border: 0, borderRadius: 0, height: '100%', boxSizing: 'border-box' }}>
    {children}
  </Slot>
);
/** 세트 액션 없음: 단마다 테두리 카드(안쪽 여백 없음), 단 사이 간격 12 */
const ColCards = ({ a, b }: { a: ReactNode; b: ReactNode }) => (
  <div style={{ ...grid12, gap: tok('space-12'), alignItems: 'stretch' }}>
    <Card pad={0} style={{ gridColumn: 'span 5', overflow: 'hidden' }}>
      {a}
    </Card>
    <Card pad={0} style={{ gridColumn: 'span 7', overflow: 'hidden' }}>
      {b}
    </Card>
  </div>
);

// ---------- 상세 검색 (layout_content_basic 슬롯 2 · search_sub_general) ----------

/** 적용 상태 칩: RemoveChip(선택한 값 + × 버튼) */
const Applied = ({ label, name }: { label: string; name: string }) => (
  <RemoveChip label={label} removeLabel={`${name} 조건 해제`} />
);

// ---------- 콜아웃 성격 (page_callout) ----------

const TONES: [NonNullable<CalloutProps['tone']>, string][] = [
  ['info', '안내'],
  ['attention', '주의'],
  ['success', '정상'],
  ['warning', '경고'],
  ['danger', '오류'],
  ['neutral', '메모'],
  ['highlight', 'AI'],
];

export const area: Record<string, FC> = {
  detail_info: () => (
    <States
      all
      note="마스터 성격 대상 하나의 핵심 속성 요약. 요약(최대 4쌍) 줄 오른쪽 끝 토글, 펼치면 상세(1~4열, 열 사이 세로 구분선). 값은 모두 읽기 전용. 실제 화면은 둘 중 한 상태만 쓴다. 토글 · 여백 · 간격은 Figma 마스터(v2.6) 기준이며, SB 원문과 다른 점은 개발 정보에 표시한다."
      items={[
        ['1. 펼침 · 단독 용도, 요약 + 상세 영역(4열 × 2행) 노출 · 토글 ‘접기’', <InfoModule open n={mk(true)} />],
        ['2. 접힘 · 검색결과와 함께 보는 용도, 요약 영역만 노출 · 토글 ‘열기’', <InfoModule open={false} n={off} />],
      ]}
    />
  ),

  layout_content_basic: () => {
    // 슬롯(컴포넌트 1-1 ~ 1-5)은 Out으로 카드 왼쪽 바깥에 배지, 슬롯 안 동작 요소(1-n-m)는 그 자리에
    const n = mk(true);
    const ctrlRow: CSSProperties = { padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-12')}` };
    return (
      <Mock note="단일형 컨텐트 영역. 테두리 카드 하나에 슬롯을 고정 순서(탭 → 상세 검색 → 액션영역 → 컨텐트 → 상태바)로 간격 없이 쌓는다. 쓰지 않는 슬롯은 빼고 순서는 유지. 기본 조합: tab_anchor → search_sub_general → action_basic → table_basic → statusbar_paging.">
        <N n="1">
          <div style={{ padding: `${tok('space-24')} ${tok('space-12')} ${tok('space-12')} ${tok('space-40')}` }}>
            <Card pad={0} style={{ overflow: 'visible', paddingTop: tok('space-12'), display: 'flex', flexDirection: 'column' }}>
              <Out n="1-1">
                <Pin marks={seq(['1-1-1', '1-1-2', '1-1-3'], '[role="tab"]')} style={{ padding: px24, borderBottom: line }}>
                  <Tabs type="anchor" size="small" items={tabs(['요금 정보', '부가서비스', '할인 내역'])} defaultValue="0" />
                </Pin>
              </Out>
              <Out n="1-2">
                {/* 상세 검색: 콜아웃 + 콜아웃 구분선 → 입력 줄 → 필터 상태 줄, 바로 아래에 액션영역이 이어져 하단 구분선(bottomLine) */}
                <div style={{ borderBottom: line }}>
                  <div style={{ padding: `${tok('space-6')} ${tok('space-24')} 0`, borderBottom: line }}>
                    <Callout tone="highlight" layout="horizontal" showBackground={false} showClose={false} title="안내" description="이 목록에만 적용되는 상세 검색입니다." />
                  </div>
                  <Row gap={16} wrap style={ctrlRow}>
                    <Row gap={12} align="flex-start" style={{ minWidth: 0 }}>
                      {n('1-2-1', <SearchField size="medium" placeholder="상품명 · 코드 검색" width={w(5)} />)}
                      {n('1-2-2', <DatePicker showCalendar={false} size="medium" mode="dateRange" defaultValue={{ date: '2026.08.01', endDate: '2026.08.31' }} />)}
                    </Row>
                    <Row gap={16} style={{ marginLeft: 'auto' }}>
                      {n('1-2-3', <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" />)}
                      {n('1-2-4', <Button appearance="base" size="medium" label="상세조회" />)}
                    </Row>
                  </Row>
                  <Row gap={8} wrap style={{ ...ctrlRow, paddingTop: tok('space-20'), rowGap: tok('space-24') }}>
                    {n('1-2-5', <Applied label="등록일: 2026.08.01 - 2026.08.31" name="등록일" />)}
                    {n('1-2-6', <Applied label="상태: 운영중" name="상태" />)}
                    {n('1-2-7', <Button type="text" appearance="base" label="전체 해제" showLeadingIcon leadingIcon="line/retry" />)}
                  </Row>
                </div>
              </Out>
              <Out n="1-3">
                <Row gap={12} wrap style={{ padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-12')}`, boxSizing: 'border-box' }}>
                  <Text size={14}>
                    <Text size={14} weight={600} tone="brand">
                      2건
                    </Text>{' '}
                    선택됨
                  </Text>
                  {n('1-3-1', <Button type="text" appearance="base" label="선택 해제" />)}
                  <Row gap={12} style={{ marginLeft: 'auto' }}>
                    {n('1-3-2', <Button appearance="secondary" size="medium" label="엑셀 다운로드" showLeadingIcon leadingIcon="line/download" />)}
                    {n('1-3-3', <Button appearance="primary" size="medium" label="저장" />)}
                  </Row>
                </Row>
              </Out>
              <Out n="1-4" style={{ paddingTop: tok('space-12') }}>
                <Pin marks={['1-4-1', '1-4-2', '1-4-3', '1-4-4', '1-4-5', '1-4-6'].map((k, i) => ({ n: k, sel: gridCol(i + 1), mode: 'col' as const }))}>
                  <DataGrid
                    select
                    selected={[0, 1]}
                    cols={[
                      { label: '상품코드', sort: true, w: `calc(${tok('size-40')} * 2.75)` },
                      { label: '상품명', sort: true },
                      { label: '상태', sort: true, w: `calc(${tok('size-40')} * 2.25)` },
                      { label: '월정액', align: 'right', sort: true, w: `calc(${tok('size-40')} * 2.5)` },
                      { label: '등록일', sort: true, w: `calc(${tok('size-40')} * 3)` },
                    ]}
                    rows={[
                      ['1024', '5G 프리미엄', '운영중', '#59,000', '2026.08.21'],
                      ['1023', '5G 스탠다드', '운영중', '#45,000', '2026.08.14'],
                      ['1022', '인터넷 500M', '대기', '#33,000', '2026.08.02'],
                    ]}
                  />
                </Pin>
              </Out>
              <Out n="1-5">
                <Bar style={{ padding: `${tok('space-24')} ${tok('space-24')} ${tok('space-12')}`, flexWrap: 'wrap', gap: tok('space-16') }}>
                  <Text size={14} tone="muted">
                    총 <b>128</b>건
                  </Text>
                  <Grow />
                  {n('1-5-1', <Pagination total={4} defaultPage={1} showBoundaryControls={false} />)}
                  <Grow />
                  {n('1-5-2', <Select size="medium" importance="none" options={['10개씩 보기', '20개씩 보기', '30개씩 보기', '50개씩 보기']} defaultValue="10개씩 보기" width={w(3.5)} minWidth={0} />)}
                  <Pin marks={[{ n: '1-5-3', sel: 'button', mode: 'small' }]}>
                    <Button type="icon" appearance="base" size="medium" icon="line/fullscreen" label="전체보기" />
                  </Pin>
                </Bar>
              </Out>
            </Card>
          </div>
        </N>
      </Mock>
    );
  },

  layout_content_columns: () => (
    <States
      all
      note="다단 영역(12 그리드, 세로 2줄까지). 단마다 독립 작업 공간이며 같은 줄의 단은 높이가 같다. 세트 액션이 있으면 세트 라인 하나로 감싸고 구분선으로만 가른다. 미리보기 단은 컨텐트 슬롯 하나만 둔 빈 슬롯."
      items={[
        [
          '1. 세트 액션 있음 · 세트 라인 하나 안에 세트 액션(action_basic: 서브 타이틀 · 저장) → 구분선 → 좌우 2단 5·7(세로 구분선)',
          <Card pad={0} style={{ overflow: 'visible' }}>
            <N n="1-1">
              <Bar top={false} bottom style={actionBar}>
                <Text size={16} weight={600}>
                  요금제 일괄 변경
                </Text>
                <Row gap={12} style={{ marginLeft: 'auto' }}>
                  <N n="1-1-1">
                    <Button appearance="primary" size="medium" label="저장" />
                  </N>
                </Row>
              </Bar>
            </N>
            <div style={{ ...grid12, paddingTop: tok('space-24') }}>
              <div style={{ gridColumn: 'span 5' }}>
                <N n="1-2">
                  <ColSlot>앞 단 · {COL_HINT}</ColSlot>
                </N>
              </div>
              <div style={{ gridColumn: 'span 7', borderLeft: line }}>
                <N n="1-3">
                  <ColSlot>뒤 단 · {COL_HINT}</ColSlot>
                </N>
              </div>
            </div>
          </Card>,
        ],
        [
          '2. 세트 액션 없음 · 좌우 2단 5·7, 단마다 카드(간격 12) + 단 그리드 맨 아래 하단 액션(action_bottom)',
          <Stack gap={32}>
            <ColCards a={<ColSlot />} b={<ColSlot />} />
            <N n="1-4">
              <SubmitBar unmet={5} n={mk(true)} ks={[null, '1-4-1', '1-4-2']} />
            </N>
          </Stack>,
        ],
        [
          '3. 단 연동 · 종속 — 앞 단 행 선택 전, 뒤 단은 데이터 없이 선택 대기 안내',
          <ColCards
            a={
              <DataGrid
                cols={[{ label: '상품명' }, { label: '상태', w: tok('size-82') }]}
                rows={[
                  ['5G 프리미엄', '운영중'],
                  ['5G 스탠다드', '운영중'],
                  ['인터넷 500M', '대기'],
                ]}
              />
            }
            b={<Hint style={{ height: '100%', boxSizing: 'border-box' }}>상품을 선택해주세요</Hint>}
          />,
        ],
        ['4. 단 연동 · 동위 — 조회 전, 모든 단에 조회조건 입력 안내(한 번의 조회로 모든 단을 채움)', <ColCards a={<Hint>조회조건을 입력한 뒤 조회해 주세요.</Hint>} b={<Hint>조회조건을 입력한 뒤 조회해 주세요.</Hint>} />],
      ]}
    />
  ),

  layout_form_big: () => {
    const n = mk(true);
    return (
      <States
        all
        note="입력(왼쪽) ↔ 결과(오른쪽) 좌우 배치, 두 슬롯은 각각 독립 카드(공통 카드 · 구분선 없음). 별도 액션영역 없이 버튼은 슬롯 안. 폭이 부족하면 입력 위 · 결과 아래로 쌓는다."
        items={[
          [
            '1. 기본 조합 · 처리 대기 — 입력(단순형, 헤더 [송신]) | 결과(처리 결과형, 후속 버튼 비활성)',
            <Row gap={40} align="stretch" wrap style={{ rowGap: tok('space-40') }}>
              <Out n="1-1" style={{ flex: `0 0 ${w(8)}`, maxWidth: '100%' }}>
                <SlotCard>
                  <InputBasic size="large" n={n} k="1-1" />
                </SlotCard>
              </Out>
              <Out n="1-2" style={{ flex: `1 1 ${w(8)}` }}>
                <SlotCard>
                  <ResultBasic n={n} k="1-2" />
                </SlotCard>
              </Out>
            </Row>,
          ],
          [
            '2. 빅 폼 조합 · 입력 중(미충족 2건) — 입력(그룹형, 그룹 바로가기 · 폼 그룹) | 결과 레일(실시간 프리뷰형, 제출 바)',
            <Row gap={40} align="stretch" wrap style={{ rowGap: tok('space-40') }}>
              <Out n="1-3" style={{ flex: `999 1 ${w(12)}` }}>
                <SlotCard>
                  <InputGroup n={n} k="1-3" />
                </SlotCard>
              </Out>
              <Out n="1-4" style={{ flex: `1 0 ${w(8)}` }}>
                <SlotCard>
                  <ResultGroup n={n} k="1-4" />
                </SlotCard>
              </Out>
            </Row>,
          ],
        ]}
      />
    );
  },

  layout_form_split: () => {
    const n = mk(true);
    return (
      <States
        all
        note="좌우 분할: 내비게이션 | 컨텐트(12 그리드, 기본 3·9 · 다단 탭 4·8). 하나의 이어지는 컨텐트를 묶음 · 단계로 나눠 오가며, 두 영역은 카드 없이 세로 구분선 하나로 나눈다."
        items={[
          [
            '1. 세로 탭 + table_basic · 내비게이션 3 : 컨텐트 9, ‘모바일’ 선택',
            <Split
              nk="1-1"
              ck="1-2"
              span={3}
              nav={[['전체 상품', '128'], ['모바일', '64'], ['인터넷', '32'], ['로밍', '20'], ['부가서비스', '12']].map(([l, c], i) => <Out key={l} n={`1-1-${i + 1}`}>
                  <NavItem label={l} count={c} on={l === '모바일'} />
                </Out>)}
            >
              <SplitTable cols={['1-2-1', '1-2-2', '1-2-3', '1-2-4']} />
            </Split>,
          ],
          [
            '2. 다단 탭 + table_basic · 내비게이션 4(상위 2 + 하위 2) : 컨텐트 8, ‘모바일’ › ‘5G’ 선택',
            <Split
              nk="1-3"
              span={4}
              nav={
                // 번호는 위 → 아래, 같은 줄은 왼(상위 열) → 오(하위 열)
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', height: '100%' }}>
                  <div style={{ borderRight: line }}>
                    {['모바일', '인터넷', '로밍'].map((l, i) => <Out key={l} n={`1-3-${i * 2 + 1}`}>
                        <NavItem label={l} on={l === '모바일'} />
                      </Out>)}
                  </div>
                  <div>{['5G', 'LTE', '데이터 쉐어링'].map((l, i) => <Out key={l} n={`1-3-${i * 2 + 2}`}>
                        <NavItem label={l} on={l === '5G'} inner />
                      </Out>)}</div>
                </div>
              }
            >
              <SplitTable />
            </Split>,
          ],
          [
            '3. 단계형 + table_form_inline · 내비게이션 3 : 컨텐트 9, 2단계 진행 중 — 컨텐트 안 액션영역 오른쪽 [이전] · [다음 단계]',
            <Split
              nk="1-4"
              span={3}
              nav={
                <>
                  {n('1-4-1', <StepNav n={1} name="기본 정보" sub="완료" status="completed" />)}
                  <StepNav n={2} name="회선 정보" sub="진행 중" status="current" />
                  <StepNav n={3} name="부가서비스" sub="대기" status="upcoming" />
                  <StepNav n={4} name="확인" sub="대기" status="upcoming" last />
                </>
              }
            >
              <N n="1-5">
                <Bar top={false} bottom style={actionBar}>
                  <Row gap={12} style={{ marginLeft: 'auto' }}>
                    {n('1-5-1', <Button appearance="secondary" size="medium" label="이전" />)}
                    {n('1-5-2', <Button appearance="primary" size="medium" label="다음 단계" showTrailingIcon trailingIcon="line/arrow-right" />)}
                  </Row>
                </Bar>
              </N>
              <SplitTable edit />
            </Split>,
          ],
          [
            '4. 세로 탭 + table_basic + 상세 패널(조회 후) · 내비게이션 3 : 컨텐트 5 : 상세 패널 4, 고른 행의 상세를 오른쪽에 노출 (Figma 견본 · SB 원문에 없음, 다단 탭도 같은 패널을 둔다)',
            <Split
              span={3}
              detail={<SplitDetail />}
              nav={[['전체 상품', '128'], ['모바일', '64'], ['인터넷', '32'], ['로밍', '20'], ['부가서비스', '12']].map(([l, c]) => <NavItem key={l} label={l} count={c} on={l === '모바일'} />)}
            >
              <SplitTable narrow />
            </Split>,
          ],
        ]}
      />
    );
  },

  layout_form_stack: () => {
    const n = mk(true);
    return (
      <States
        all
        note="입력(위) → 결과(아래) 상하 배치, 두 슬롯 모두 전체 폭 · 독립 카드. 카드 안 스크롤 없이 컨텐트영역 전체를 스크롤하며, 그룹 조합은 그룹 바로가기(상단)와 제출 바(하단)를 고정한다."
        items={[
          [
            '1. 기본 조합 · 처리 대기 — 입력(단순형, 헤더 [송신]) → 결과(처리 결과형, 후속 버튼 비활성)',
            <Stack gap={40}>
              <Out n="1-1">
                <SlotCard>
                  <InputBasic size="large" n={n} k="1-1" />
                </SlotCard>
              </Out>
              <Out n="1-2">
                <SlotCard>
                  <ResultBasic n={n} k="1-2" />
                </SlotCard>
              </Out>
            </Stack>,
          ],
          [
            '2. 그룹 조합 · 입력 중(미충족 2건) — 입력(그룹형, 그룹 바로가기 상단 고정) → 결과(실시간 프리뷰형, 제출 바 하단 고정)',
            <Stack gap={40}>
              <Out n="1-3">
                <SlotCard>
                  <InputGroup n={n} k="1-3" />
                </SlotCard>
              </Out>
              <Out n="1-4">
                <SlotCard>
                  <ResultGroup n={n} k="1-4" count />
                </SlotCard>
              </Out>
            </Stack>,
          ],
        ]}
      />
    );
  },

  contextbar_basic: () => (
    <Mock note="일반형 화면 최상단, 페이지 타이틀 위. 왼쪽 브레드크럼(Home부터 현재 화면까지, 이전 버튼 없음) · 오른쪽 편의 기능 영역(지금은 비워 둠). 하단 구분선 아래 20 간격.">
      <Frame style={{ paddingBottom: 0, paddingLeft: tok('space-40') }}>
        {/* 바 아래 20 간격까지가 블록 */}
        <div style={{ paddingBottom: tok('space-20') }}>
          <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 0 }}>
            <Out n="1-1" far style={{ flexShrink: 0 }}>
              <Pin marks={seq(['1-1-1', '1-1-2'], '[data-part="item"]', 'small')}>
                <Breadcrumb items={[{ label: 'Home', href: '#' }, { label: '고객', href: '#' }, { label: '고객정보' }]} />
              </Pin>
            </Out>
            <N n="1-2">
              <div data-slot="convenience" style={{ flex: '1 1 0', alignSelf: 'stretch', display: 'flex', justifyContent: 'flex-end', alignItems: 'center' }} />
            </N>
          </Bar>
        </div>
      </Frame>
    </Mock>
  ),

  contextbar_sub: () => (
    <Mock note="목록 · 다른 화면에서 하위로 진입한 화면. 좌측 [뒤로] 버튼 + 세로 구분선 + 브레드크럼(마지막 항목 = 하위 화면명).">
      <Frame>
        <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 0, gap: tok('space-12') }}>
          <N n="1-1">
            <Button type="text" appearance="base" label="뒤로" showLeadingIcon leadingIcon="line/chevron-left" />
          </N>
          <Divider direction="vertical" length={tok('size-16')} />
          <Out n="1-2" far>
            <Pin marks={seq(['1-2-1', '1-2-2', '1-2-3'], '[data-part="item"]', 'small')}>
              <Breadcrumb items={[{ label: '고객', href: '#' }, { label: '고객정보', href: '#' }, { label: '고객정보 조회', href: '#' }, { label: '고객 상세' }]} />
            </Pin>
          </Out>
        </Bar>
      </Frame>
    </Mock>
  ),

  page_title: () => (
    <Mock note="화면당 하나의 h1. 제목 텍스트 외 브레드크럼 · 부제 · 버튼 · 배지 · 탭을 두지 않는다.">
      <Frame style={{ paddingBottom: 0 }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: tok('space-8'), padding: `${tok('space-6')} 0 ${tok('space-16')}` }}>
          <N n="1-1">
            <h1 style={{ margin: 0, font: tok('font-heading-24-700'), letterSpacing: tok('font-heading-24-700-letter-spacing'), color: tok('color-fg-neutral-strong-default') }}>페이지 타이틀</h1>
          </N>
        </div>
      </Frame>
    </Mock>
  ),

  page_callout: () => (
    <States
      all
      note="callout 컴포넌트 하나. 아이콘 - 타이틀 - 디스크립션 - 닫기 순서 고정, 놓인 영역의 가로를 가득 채운다. 상시 콜아웃은 화면 전체 기준 한 곳만, 한시적 콜아웃은 함께 노출 가능."
      items={[
        [
          '1. 한시적 콜아웃 · 오류 안내, [닫기] 노출 — 누르면 사라지고 아래 블록이 위로 올라온다 (대표 예시)',
          <N n="1-1">
            <Pin marks={[{ n: '1-1-1', sel: '[data-part="closeBox"]', mode: 'small' }]}>
              <Callout tone="danger" layout="horizontal" title="조회 오류" description="조회에 실패했습니다. 잠시 후 다시 조회해 주세요." />
            </Pin>
          </N>,
        ],
        [
          '2. 상시 콜아웃 · 가로형(기본) · 안내 — 디스크립션이 길면 타이틀 아래로 내리지 않고 줄바꿈, [닫기] 없음',
          <Callout
            tone="info"
            layout="horizontal"
            title="트리형(로우 그룹핑)"
            description="평면 데이터(팀 목록)를 본부∙지사 기준으로 묶어 계층으로 보여주는 그룹핑 그리드입니다. 그룹 행에는 하위 집계(구성원수∙예산 합계, 팀 수)가 펼치면 실제 팀 행이 나옵니다. 최상위(본부) 단위로 스크롤 로드됩니다."
            showClose={false}
          />,
        ],
        [
          '3. 성격 7종 · 안내 · 주의 · 정상 · 경고 · 오류 · 메모 · AI (성격별 색 · 아이콘)',
          <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${w(3)}, 1fr))`, gap: tok('space-8') }}>
            {TONES.map(([t, l]) => (
              <Callout key={t} tone={t} title={l} showDescription={false} showClose={false} />
            ))}
          </div>,
        ],
        [
          '4. 세로형 · 디스크립션이 2줄을 넘거나 여러 문장이면 타이틀 아래에 쌓는다',
          <Callout
            tone="info"
            layout="vertical"
            title="이용 안내"
            description="이 화면은 영업지원팀 전용입니다. 조회한 결과는 최대 1,000건까지 표시되며, 그 이상은 조회조건을 좁혀 다시 조회해 주세요. 변경한 값은 저장 후 다음 날 반영됩니다."
            showClose={false}
          />,
        ],
      ]}
    />
  ),

  action_basic: () => (
    <States
      all
      note="좌측 = 선택 처리(선택 건수 · 선택 해제 · 선택 묶음 액션) / 우측 = 선택 집계 · 비선택 액션 · 대표 CTA(Primary 1개, 맨 오른쪽). 높이 60 고정, ‘관련 기능’ 메뉴는 최상위 레이어로 떠서 높이를 바꾸지 않는다."
      items={[
        [
          '1. 행 선택 · ‘관련 기능’ 메뉴 열림(트리거 강조) — 대표 예시',
          <Card pad={0}>
            <ActionBasic sel={8} open n={mk(true)} />
            <Slot h="large" style={{ border: 0, borderRadius: 0, minHeight: `calc(${tok('size-82')} * 5)` }}>
              table_basic
            </Slot>
          </Card>,
        ],
        [
          '2. 선택 0건 · 선택 묶음 액션 비활성, 선택과 무관한 버튼은 활성',
          <Card pad={0}>
            <ActionBasic sel={0} />
            <Slot h="medium" style={{ border: 0, borderRadius: 0 }}>
              table_basic
            </Slot>
          </Card>,
        ],
      ]}
    />
  ),

  action_bottom: () => (
    <States
      all
      note="폼 하단 제출 바. 왼쪽 = 미충족 건수 안내, 오른쪽 끝 = [임시저장] · [신청제출](대표 CTA). 미충족 항목이 있으면 [신청제출] 비활성."
      items={[
        ['1. 미충족 항목 있음 · 상태 메시지 노출, [신청제출] 비활성', <SubmitBar unmet={5} n={mk(true)} />],
        ['2. 모두 충족 · 상태 메시지 숨김(빈 영역), [신청제출] 활성', <SubmitBar />],
      ]}
    />
  ),
};
