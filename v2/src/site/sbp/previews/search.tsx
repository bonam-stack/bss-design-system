// 등록 UI 패턴 미리보기 · 검색 · 조회조건 (DS 컴포넌트 + sbp/kit 틀)
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Button, Callout, DateField, FilterChip, LookupField, RemoveChip, SearchField, Select, tok } from '../../../ds';
import { Bar, Card, Grow, Mock, N, Row, Text, VLine } from '../kit';

/** '조회조건' 타이틀 (컴포넌트 미정의 · 한 줄 글자). 입력 칸 높이(medium)의 세로 가운데에 놓아,
 *  라벨이 위에 붙은 필드와 한 줄(align flex-end)에 두어도 입력 칸과 같은 줄에 선다 */
const Title = ({ style }: { style?: CSSProperties }) => (
  <Text size={12} weight={600} tone="muted" style={{ display: 'flex', alignItems: 'center', alignSelf: 'flex-end', height: tok('text-field-medium-size-height'), whiteSpace: 'nowrap', flexShrink: 0, ...style }}>
    조회조건
  </Text>
);


/** 남는 폭을 채우되 최소 폭(size-40 × n) 아래로 줄지 않는 자리 */
const Fill = ({ min = 5, children }: { min?: number; children: ReactNode }) => (
  <div style={{ flex: `1 1 calc(${tok('size-40')} * ${min})`, minWidth: 0 }}>{children}</div>
);

const reset = <Button type="text" appearance="accent" size="small" label="초기화" showLeadingIcon leadingIcon="line/retry" />;

export const search: Record<string, FC> = {
  search_input: () => {
    // 스펙(Storyboard › 등록 UI 패턴 search_input): searchField 하나(required · medium · 라벨 없음 · 안내는 placeholder),
    // 초기화 = text · base · fixed + 앞 아이콘 retry, 조회 = square · primary · medium. 패널 바탕 neutral 80 · 큰 모서리.
    // 평소 한 줄 가운데 정렬, 오류 문구가 나오면 위쪽 맞춤 · 타이틀은 입력 줄 가운데 · 액션은 우하단(self-end).
    const ph = '서비스번호, 고객명, 계약번호 입력';
    // 디스크립션 번호(1 패널 · 1-1 대상 입력 필드 · 1-2 초기화 · 1-3 조회)는 첫 상태에만 붙인다
    const panel = (field: ReactNode, error: boolean, num = false) => {
      const n = (k: string, el: ReactNode) => (num ? <N n={k}>{el}</N> : el);
      return n(
        '1',
        <Card style={{ background: tok('color-bg-neutral-muted'), borderRadius: tok('radius-large') }}>
          <Row gap={16} wrap align={error ? 'flex-start' : 'center'} justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title style={{ alignSelf: 'flex-start' }} />
              {n('1-1', field)}
            </Row>
            <Row gap={16} style={{ alignSelf: error ? 'flex-end' : 'center', height: tok('text-field-medium-size-height') }}>
              {n('1-2', <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" />)}
              {n('1-3', <Button appearance="primary" size="medium" label="조회" />)}
            </Row>
          </Row>
        </Card>,
      );
    };
    const w = `calc(${tok('size-40')} * 7)`;
    const states: [string, ReactNode, boolean][] = [
      ['1. 값 없이 진입 · 플레이스홀더 표시, 포커스', <SearchField size="medium" importance="required" placeholder={ph} showFocus width={w} />, false],
      ['2. 업무세션 값으로 진입 · 채워진 값으로 바로 조회', <SearchField size="medium" importance="required" state="entered" defaultValue="010-1234-5678" placeholder={ph} width={w} />, false],
      ['3. 필수 미입력 오류 · 입력란 아래 오류 문구, 액션은 우하단', <SearchField size="medium" importance="required" invalid placeholder={ph} helperText="조회할 값을 입력해 주세요." showHelperText width={w} />, true],
      ['4. 형식 판별 실패 · 입력란 아래 오류 문구, 액션은 우하단', <SearchField size="medium" importance="required" invalid state="entered" defaultValue="12ab" placeholder={ph} helperText="입력한 값의 형식을 확인해 주세요." showHelperText width={w} />, true],
    ];
    return (
      <Mock note="입력값 패턴만으로 대상 종류가 판별되는 최소형 조회조건(서비스번호 · 고객명 · 계약번호 등). 분류 셀렉트 · 목록 선택 · 보조 검색이 필요 없을 때.">
        {states.map(([cap, field, error], i) => (
          <div key={cap} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-6') }}>
            <Text size={12} weight={500} tone="muted">{cap}</Text>
            {panel(field, error, i === 0)}
          </div>
        ))}
      </Mock>
    );
  },

  search_assist: () => (
    <Mock note="검색해서 찾는 대상 지정(입력 보조형). searchField(자동완성) + 사이드 패널에서 확정한 값 표시 필드.">
      <Card tone="faint" pad={14}>
        <Row gap={16} wrap>
          <Title />
          <Row gap={10} style={{ flex: '1 1 0' }}>
            <Fill min={6}>
              <SearchField size="medium" importance="required" placeholder="고객명·회선번호 검색(자동완성)" width="100%" />
            </Fill>
            <LookupField size="medium" importance="required" state="selected" defaultValue="계약 ABC-2026-001" width={`calc(${tok('size-40')} * 6)`} />
          </Row>
          <Button appearance="primary" size="medium" label="조회" />
        </Row>
      </Card>
    </Mock>
  ),

  search_multi_toggle: () => (
    <Mock note="필수 조건이 2개 이상인 조회. 첫 줄에 필수 조건, 부가 조건은 토글(상세조건)로 접어 둔다.">
      <Card tone="faint" pad={14}>
        <Row gap={12} wrap align="flex-end" justify="space-between">
          <Row gap={12} wrap align="flex-end">
            <Select size="medium" label="조회기준" showLabel showRequired importance="required" state="selected" options={['계약', '고객', '회선']} defaultValue="계약" />
            <SearchField size="medium" label="대상" showLabel importance="required" placeholder="검색" />
            <div style={{ display: 'flex', alignItems: 'center', height: tok('size-40') }}>
              <Accordion type="text" size="fixed" title="상세조건" defaultListState="collapsed" />
            </div>
          </Row>
          <Row gap={8}>
            <Button appearance="secondary" size="medium" label="초기화" />
            <Button appearance="primary" size="medium" label="조회" />
          </Row>
        </Row>
      </Card>
    </Mock>
  ),

  search_multi_wrap: () => (
    <Mock note="필수 조건이 여러 개이고 조건 수가 많아 여러 줄로 감싸 배치(wrap)하는 조회조건.">
      <Card tone="faint" pad={14}>
        <Row gap={12} wrap align="flex-end">
          <Select size="medium" label="상품군" showLabel showRequired importance="required" state="selected" options={['모바일', '인터넷', 'TV']} defaultValue="모바일" />
          <Select size="medium" label="상태" showLabel state="selected" options={['전체', '운영중', '대기', '종료']} defaultValue="전체" />
          <DateField size="medium" mode="dateRange" label="기간" showLabel importance="required" defaultValue={{ date: '2026.10.01', endDate: '2026.10.31' }} />
          <SearchField size="medium" label="검색어" showLabel placeholder="명칭·코드" />
          <Row gap={8} style={{ marginLeft: 'auto' }}>
            <Button appearance="secondary" size="medium" label="초기화" />
            <Button appearance="primary" size="medium" label="조회" />
          </Row>
        </Row>
      </Card>
    </Mock>
  ),

  search_select: () => (
    <Mock note="정해진 목록에서 골라 대상을 지정하는 조회(셀렉트 중심).">
      <Card tone="faint" pad={14}>
        <Row gap={16} wrap align="flex-end">
          <Title />
          <Select size="medium" label="대상 선택" showLabel showRequired importance="required" state="selected" options={['전체 상품', '모바일', '인터넷', 'TV']} defaultValue="전체 상품" />
          <Button appearance="primary" size="medium" label="조회" />
        </Row>
      </Card>
    </Mock>
  ),

  search_select_target: () => (
    <Mock note="조직·매장처럼 트리/목록에서 고르는 대상 선택형. 사이드 패널·팝업으로 대상을 고른다.">
      <Card tone="faint" pad={14}>
        <Row gap={16} wrap align="flex-end">
          <Title />
          <LookupField size="medium" label="조직·매장" showLabel importance="required" state="selected" defaultValue="수도권본부 / 강남지점" width={`calc(${tok('size-40')} * 6)`} />
          <Button appearance="secondary" size="medium" label="초기화" />
          <Button appearance="primary" size="medium" label="조회" />
        </Row>
      </Card>
    </Mock>
  ),

  search_sub_assist: () => (
    <Mock note="입력 보조(자동완성)형 상세검색. 대상을 찾아 바로 컨텐트를 좁힌다.">
      <Card tone="faint" pad={14}>
        <Row gap={12} wrap>
          <Fill min={6}>
            <SearchField size="medium" defaultValue="홍길동" placeholder="고객명·회선번호 검색" width="100%" />
          </Fill>
          {reset}
          <Button appearance="secondary" size="medium" label="상세조회" />
        </Row>
        <Callout tone="info" title="안내" showClose={false} description="자동완성으로 대상을 찾아 바로 목록을 좁힙니다." style={{ marginTop: tok('space-10') }} />
      </Card>
    </Mock>
  ),

  search_sub_general: () => (
    <Mock note="컨텐트 유틸리티 상세검색(일반형). searchField + 초기화·상세조회. 테이블 바로 위에 붙는다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Bar top={false} pad={10} style={{ gap: tok('space-12') }}>
          <Fill>
            <SearchField size="medium" placeholder="회선번호·명칭 검색" width="100%" />
          </Fill>
          {reset}
          <Button appearance="secondary" size="medium" label="상세조회" showTrailingIcon trailingIcon="line/chevron-down" />
        </Bar>
        <Bar pad={6}>
          <Text size={12} tone="faint">
            bottomLine — 아래 액션 영역과 경계 구분
          </Text>
        </Bar>
      </Card>
    </Mock>
  ),

  search_sub_instant: () => (
    <Mock note="입력·선택 즉시 결과에 반영되는 상세검색(즉시 적용형). 상태 필터 칩을 함께 둔다.">
      <Card tone="faint" pad={14}>
        <Row gap={10} wrap>
          <Fill min={5}>
            <SearchField size="medium" placeholder="즉시 검색" width="100%" />
          </Fill>
          <Row gap={8} style={{ flexShrink: 0 }}>
            <FilterChip size="medium" label="운영중" defaultSelection="selected" />
            <FilterChip size="medium" label="대기" />
            <FilterChip size="medium" label="종료" />
          </Row>
        </Row>
      </Card>
    </Mock>
  ),

  search_sub_multi: () => (
    <Mock note="상세검색 다중 필터형. 콜아웃 + 조건 입력 + 필터 상태 줄. 조건 4개↑·멀티셀렉트·펼치기가 필요할 때.">
      <Card tone="faint" pad={0} style={{ overflow: 'hidden' }}>
        <Bar top={false} bottom style={{ padding: 0 }}>
          <Callout tone="info" title="안내" showClose={false} showBackground={false} description="이 목록에만 적용되는 상세 검색입니다." />
        </Bar>
        <Row gap={12} wrap style={{ padding: `${tok('space-12')} ${tok('space-14')}` }}>
          <Select size="medium" placeholder="상태" options={['운영중', '대기', '종료']} width={`calc(${tok('size-40')} * 3)`} />
          <VLine />
          <DateField size="medium" mode="dateRange" />
          <VLine />
          <Fill min={4}>
            <SearchField size="medium" placeholder="검색어" width="100%" />
          </Fill>
          <Accordion type="text" size="fixed" title="펼치기" defaultListState="collapsed" />
          <Grow />
          <Row gap={8}>
            <Button appearance="secondary" size="medium" label="초기화" />
            <Button appearance="primary" size="medium" label="검색" />
          </Row>
        </Row>
        <Bar pad={8}>
          <Text size={12} tone="faint">
            적용:
          </Text>
          <RemoveChip appearance="outlined" label="상태 운영중" showLeadingIcon={false} showCount={false} />
          <RemoveChip appearance="outlined" label="기간 10월" showLeadingIcon={false} showCount={false} />
        </Bar>
      </Card>
    </Mock>
  ),
};
