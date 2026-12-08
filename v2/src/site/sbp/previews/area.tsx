// 등록 UI 패턴 미리보기 · 영역 · 레이아웃 · 페이지 헤더 · 액션 · 상세정보 (DS 컴포넌트 + sbp/kit 틀)
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { Badge, Breadcrumb, Button, Callout, Divider, Icon, LookupField, TextField, tok } from '../../../ds';
import { Bar, Card, DataItem, Grow, Mock, Row, Slot, Stack, Text } from '../kit';

/** 슬롯 이름표 (영역 구조도의 슬롯 · 패턴 이름) */
const tag = (label: string) => <Badge type="basic" tone="info" emphasis="subtle" size="medium" label={label} />;

/** 영역 구조도 한 줄: 슬롯 이름표 + 들어가는 패턴 */
const FlowRow = ({ name, children, tall }: { name: string; children: ReactNode; tall?: boolean }) => (
  <Card pad={10} style={tall ? { paddingTop: tok('space-20'), paddingBottom: tok('space-20') } : undefined}>
    <Row gap={8}>
      {tag(name)}
      <Text size={12}>{children}</Text>
    </Row>
  </Card>
);

/** 단 머리말 (입력 · 결과 카드 위 작은 제목) */
const ColLabel = ({ children }: { children: ReactNode }) => (
  <Text size={12} weight={500} tone="faint">
    {children}
  </Text>
);

/** 카드 머리 띠 (제목 + 오른쪽 버튼) */
const CardHead = ({ title, children }: { title: string; children?: ReactNode }) => (
  <Bar top={false} bottom pad={12}>
    <Text size={14} weight={600}>
      {title}
    </Text>
    <Grow />
    {children}
  </Bar>
);

/** 액션 영역 띠 (높이 60 · 상하 12 · 좌우 24) */
const actionBar: CSSProperties = { padding: `${tok('space-12')} ${tok('space-24')}`, justifyContent: 'space-between', flexWrap: 'wrap', gap: tok('space-16') };

/** 단계형 내비게이션 한 항목 (컴포넌트 미정의 → 틀로 그림) */
function StepNav({ n, name, sub, status }: { n: number; name: string; sub: string; status: 'completed' | 'current' | 'upcoming' }) {
  const done = status === 'completed';
  const cur = status === 'current';
  return (
    <div
      aria-current={cur ? 'step' : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: tok('space-8'),
        padding: `${tok('space-8')} ${tok('space-10')}`,
        borderRadius: tok('radius-6'),
        background: done ? tok('color-bg-brand-faint-default') : undefined,
        borderLeft: cur ? `${tok('border-width-2')} solid ${tok('color-border-brand-strong-default')}` : undefined,
      }}
    >
      <Text size={14} weight={600} tone={status === 'upcoming' ? 'faint' : 'brand'}>
        {n}
      </Text>
      <Text size={14} weight={status === 'upcoming' ? 400 : 600} tone={status === 'upcoming' ? 'faint' : 'brand'}>
        {name}
      </Text>
      {done ? <Icon name="line/check" size={tok('size-14')} color={tok('color-fg-brand-strong-default')} /> : null}
      <Text size={12} tone={cur ? 'brand' : 'faint'}>
        · {sub}
      </Text>
    </div>
  );
}

/** '관련 기능' 메뉴 패널 (메뉴 컴포넌트 미정의 → 틀로 그림) */
const MENU = [
  ['이력 조회', '변경 이력을 확인합니다.'],
  ['담당자 지정', '담당자를 지정·변경합니다.'],
  ['알림 발송', '관련자에게 알림을 보냅니다.'],
];
const MenuPanel = () => (
  <div
    role="menu"
    style={{
      position: 'absolute',
      top: '100%',
      left: 0,
      zIndex: 1,
      marginTop: tok('space-4'),
      width: tok('size-274'),
      padding: tok('space-6'),
      background: tok('color-bg-base'),
      border: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`,
      borderRadius: tok('radius-8'),
      boxShadow: tok('shadow-medium'),
    }}
  >
    {MENU.map(([t, d]) => (
      <Stack key={t} gap={2} style={{ padding: `${tok('space-8')} ${tok('space-10')}` }}>
        <Text size={14} weight={600}>
          {t}
        </Text>
        <Text size={12} tone="muted">
          {d}
        </Text>
      </Stack>
    ))}
  </div>
);

/** '관련 기능' 버튼: 누르면 메뉴가 열리고, 다시 누르거나 바깥을 누르거나 Esc로 닫힌다 */
function RelatedMenu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => box.current && !box.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  return (
    <span ref={box} style={{ position: 'relative', display: 'inline-flex' }}>
      <Button
        appearance="accent"
        size="medium"
        label="관련 기능"
        showLeadingIcon
        leadingIcon="line/layers"
        showTrailingIcon
        trailingIcon={open ? 'line/chevron-up' : 'line/chevron-down'}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      />
      {open ? <MenuPanel /> : null}
    </span>
  );
}

/** 제출 바 (action_bottom) */
const SubmitBar = ({ unmet }: { unmet?: number }) => (
  <Card pad={0}>
    <Bar top={false} style={actionBar}>
      {unmet ? (
        <Row gap={8}>
          <Icon name="filled/danger" size={tok('size-16')} color={tok('color-fg-danger-strong')} />
          <Text size={14}>
            미충족 항목이{' '}
            <Text size={14} weight={600} tone="danger">
              {unmet}건
            </Text>{' '}
            있습니다
          </Text>
        </Row>
      ) : (
        <span />
      )}
      <Row gap={12}>
        <Button appearance="secondary" size="large" label="임시저장" />
        <Button appearance="primary" size="large" label="신청제출" showLeadingIcon leadingIcon="line/check" disabled={!!unmet} />
      </Row>
    </Bar>
  </Card>
);

export const area: Record<string, FC> = {
  detail_info: () => (
    <Mock note="마스터 성격 대표 정보. 요약(최대 4쌍) + 더보기 토글, 펼치면 상세(1~4열) 노출. 값은 모두 읽기 전용.">
      <Card pad={20}>
        <Row gap={32} wrap>
          <DataItem k="회선번호" v="010-0000-0000" />
          <DataItem k="고객명" v="홍길동" />
          <DataItem k="코드" v="0000-0000" />
          <DataItem k="등록일" v="0000.00.00" />
          <Grow />
          <Button type="text" appearance="base" size="small" label="접기" showTrailingIcon trailingIcon="line/chevron-up" />
        </Row>
        <Card tone="faint" pad={14} style={{ marginTop: 'var(--space-14)', border: 0 }}>
          <Row gap={24} wrap align="flex-start">
            {[
              ['구분', '옵션 1', '등록일', '0000.00.00'],
              ['등급', '옵션 2', '변경일시', '0000.00.00 00:00:00'],
              ['채널', '옵션 3', '금액', '10,000원'],
              ['담당자', '홍길동', '건수', '000'],
            ].map(([a, b, c, d]) => (
              <Stack key={a} gap={12} style={{ flex: `1 1 calc(${tok('size-40')} * 3)` }}>
                <DataItem k={a} v={b} />
                <DataItem k={c} v={d} />
              </Stack>
            ))}
          </Row>
        </Card>
      </Card>
    </Mock>
  ),

  layout_content_basic: () => (
    <Mock note="단일형 컨텐트 영역. 고정 슬롯 순서 tab → utility → action → content → statusbar(모두 조건부). 테두리 카드 하나.">
      <Card pad={12}>
        <Stack gap={8}>
          <FlowRow name="tab">tab_anchor</FlowRow>
          <FlowRow name="utility">search_sub_general (콜아웃)</FlowRow>
          <FlowRow name="action">action_basic</FlowRow>
          <FlowRow name="content" tall>
            table_basic
          </FlowRow>
          <FlowRow name="statusbar">statusbar_paging</FlowRow>
        </Stack>
      </Card>
    </Mock>
  ),

  layout_content_columns: () => (
    <Mock note="다단 영역(12 그리드, 세로 2줄까지). 단마다 독립 작업 공간. 세트 액션은 세트 최상단에 한 번만.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Bar top={false} bottom pad={10}>
          {tag('set-action')}
          <Text size={12} tone="muted">
            action_basic
          </Text>
          <Grow />
          <Button appearance="primary" size="small" label="저장" />
        </Bar>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
          {[5, 7].map((n, i) => (
            <Stack
              key={n}
              gap={8}
              style={{
                gridColumn: `span ${n}`,
                padding: tok('space-12'),
                borderLeft: i ? `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}` : undefined,
              }}
            >
              <Slot>column · {n}</Slot>
              <Slot h="large">content</Slot>
            </Stack>
          ))}
        </div>
      </Card>
    </Mock>
  ),

  layout_form_big: () => (
    <Mock note="입력(왼쪽) ↔ 결과(오른쪽) 좌우 배치. 기본 조합(단순형+처리결과형) / 빅 폼 조합(그룹형+실시간 프리뷰형).">
      <Row gap={16} align="stretch">
        <Card pad={16} style={{ flex: '1 1 0' }}>
          <Stack gap={12}>
            <ColLabel>form_input (입력)</ColLabel>
            <TextField size="medium" label="고객명" showLabel importance="required" defaultValue="홍길동" width="100%" />
            <LookupField size="medium" label="요금제" showLabel importance="required" actionType="round" showActionButton actionLabel="검색" defaultValue="5G 프리미엄" width="100%" />
          </Stack>
        </Card>
        <Card pad={16} style={{ flex: '1 1 0' }}>
          <Stack gap={12}>
            <ColLabel>form_preview (결과)</ColLabel>
            <Row>
              <Text size={14} tone="muted">
                월 예상
              </Text>
              <Grow />
              <Text size={14} weight={600}>
                59,000원
              </Text>
            </Row>
            <Callout tone="attention" title="미충족 2건" showDescription={false} showClose={false} />
            <Row justify="flex-end">
              <Button appearance="primary" size="medium" label="제출" />
            </Row>
          </Stack>
        </Card>
      </Row>
    </Mock>
  ),

  layout_form_split: () => (
    <Mock note="좌우 분할: 내비게이션(세로 탭·다단 탭·단계형) | 컨텐트. 하나의 이어지는 컨텐트를 묶음·단계로 나눠 오간다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))' }}>
          <Stack gap={4} style={{ gridColumn: 'span 4', padding: tok('space-10'), borderRight: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}` }}>
            <StepNav n={1} name="기본 정보" sub="완료" status="completed" />
            <StepNav n={2} name="회선 정보" sub="진행 중" status="current" />
            <StepNav n={3} name="부가서비스" sub="대기" status="upcoming" />
            <StepNav n={4} name="확인" sub="대기" status="upcoming" />
          </Stack>
          <div style={{ gridColumn: 'span 8', padding: tok('space-14') }}>
            <Slot h="large">content (table_form_inline · 이전 · 다음 단계)</Slot>
          </div>
        </div>
      </Card>
    </Mock>
  ),

  layout_form_stack: () => (
    <Mock note="입력(위) → 결과(아래) 상하 배치. 좌우 폭이 부족하거나 결과 테이블이 넓을 때." maxWidth={tok('size-720')}>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <CardHead title="입력 (form_input)">
          <Button appearance="primary" size="small" label="송신" />
        </CardHead>
        <div style={{ padding: tok('space-16') }}>
          <Slot h="medium">입력 영역</Slot>
        </div>
      </Card>
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <CardHead title="결과 (form_preview)" />
        <div style={{ padding: tok('space-16') }}>
          <Slot h="medium">결과·프리뷰</Slot>
        </div>
      </Card>
    </Mock>
  ),

  contextbar_basic: () => (
    <Mock note="일반형 화면 최상단, 페이지 타이틀 위. 메뉴 첫 진입 경로를 브레드크럼으로 표시(이전 버튼 없음).">
      <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 0 }}>
        <Breadcrumb items={[{ label: 'Home', href: '#' }, { label: '고객', href: '#' }, { label: '고객정보' }]} />
        <Grow />
        <Text size={12} tone="faint">
          편의 기능 영역
        </Text>
      </Bar>
    </Mock>
  ),

  contextbar_sub: () => (
    <Mock note="목록·다른 화면에서 하위로 진입한 화면. 좌측 ‘뒤로’ 버튼 + 세로 구분선 + 브레드크럼.">
      <Bar top={false} bottom pad={10} style={{ paddingLeft: 0, paddingRight: 0, paddingTop: 0, gap: tok('space-12') }}>
        <Button type="text" appearance="base" label="뒤로" showLeadingIcon leadingIcon="line/chevron-left" />
        <Divider direction="vertical" length={tok('size-16')} />
        <Breadcrumb items={[{ label: '고객', href: '#' }, { label: '고객정보', href: '#' }, { label: '고객정보 조회', href: '#' }, { label: '고객 상세' }]} />
      </Bar>
    </Mock>
  ),

  page_title: () => (
    <Mock note="화면당 하나의 h1. 제목 텍스트 외 브레드크럼·부제·버튼·배지·탭을 두지 않는다.">
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: tok('space-8'), padding: `${tok('space-6')} 0 ${tok('space-16')}` }}>
        <h1 style={{ margin: 0, font: tok('font-heading-24-700'), letterSpacing: tok('font-heading-24-700-letter-spacing'), color: tok('color-fg-neutral-strong-default') }}>페이지 타이틀</h1>
      </div>
    </Mock>
  ),

  page_callout: () => (
    <Mock note="tone 7종(info·attention·success·warning·danger·neutral·highlight). 아이콘-타이틀-디스크립션-닫기 순서 고정.">
      <Callout
        tone="info"
        title="트리형(로우 그룹핑)"
        description="평면 데이터(팀 목록)를 본부·지사 기준으로 묶어 계층으로 보여주는 그룹핑 그리드입니다. 그룹 행에는 하위 집계가, 펼치면 실제 팀 행이 나옵니다."
        showClose={false}
      />
      <Row gap={10} wrap align="stretch">
        <Callout tone="attention" title="주의" description="저장 전 필수 항목을 확인하세요." showClose={false} style={{ flex: `1 1 ${tok('size-274')}` }} />
        <Callout tone="danger" title="오류" description="조회에 실패했습니다." style={{ flex: `1 1 ${tok('size-274')}` }} />
      </Row>
    </Mock>
  ),

  action_basic: () => (
    <Mock note="좌측 = 선택 상태·선택 묶음 액션 / 우측 = 집계·비선택 액션·대표 CTA. 높이 60px 고정. ‘관련 기능’을 누르면 메뉴가 열린다.">
      <Card pad={0}>
        <Bar top={false} bottom style={actionBar}>
          <Row gap={12} wrap>
            <Text size={14}>
              <Text size={14} weight={600} tone="brand">
                8건
              </Text>{' '}
              선택됨
            </Text>
            <Button type="text" appearance="base" label="선택 해제" />
            <Button appearance="secondary" size="medium" label="일괄 적용" />
            <Button appearance="danger" size="medium" label="선택 삭제" showLeadingIcon leadingIcon="line/delete" />
          </Row>
          <Row gap={12} wrap justify="flex-end">
            <Text size={14} tone="muted">
              선택 합계{' '}
              <Text size={14} weight={600}>
                636,000원
              </Text>
            </Text>
            <RelatedMenu />
            <Button appearance="secondary" size="medium" label="엑셀 다운로드" showLeadingIcon leadingIcon="line/download" />
            <Button appearance="primary" size="medium" label="저장" />
          </Row>
        </Bar>
        <Slot h="large" style={{ border: 0, borderRadius: 0, minHeight: `calc(${tok('size-82')} * 2)` }}>
          table_basic
        </Slot>
      </Card>
    </Mock>
  ),

  action_bottom: () => (
    <Mock note="폼 하단 제출 바. 왼쪽 = 미충족 건수 안내, 오른쪽 끝 = 임시저장 · 신청제출(대표 CTA). 미충족 항목이 있으면 신청제출 비활성.">
      <Stack gap={6}>
        <Text size={12} tone="faint">
          미충족 항목 있음
        </Text>
        <SubmitBar unmet={5} />
      </Stack>
      <Stack gap={6}>
        <Text size={12} tone="faint">
          모두 충족
        </Text>
        <SubmitBar />
      </Stack>
    </Mock>
  ),
};
