// 등록 UI 패턴 미리보기 · 검색 · 조회조건 (DS 컴포넌트 + sbp/kit 틀)
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Button, Callout, DateField, FilterChip, LookupField, RemoveChip, SearchField, Select, TextField, tok } from '../../../ds';
import { Bar, Card, Grow, Mock, Row, Text, VLine } from '../kit';
import { useVars } from '../vars';
import type { VarDefs } from '../vars';

/** '조회조건' 타이틀 (컴포넌트 미정의 · 한 줄 글자). 입력 칸 높이(medium)의 세로 가운데에 놓아,
 *  라벨이 위에 붙은 필드와 한 줄(align flex-end)에 두어도 입력 칸과 같은 줄에 선다 */
const Title = ({ style }: { style?: CSSProperties }) => (
  <Text size={12} weight={600} tone="muted" style={{ display: 'flex', alignItems: 'center', alignSelf: 'flex-end', height: tok('text-field-medium-size-height'), whiteSpace: 'nowrap', flexShrink: 0, ...style }}>
    조회조건
  </Text>
);

/** 도움말이 붙은 필드 옆 요소(타이틀 · 버튼)를 입력 칸 줄에 맞춘다: 위에서 라벨 높이 + 라벨 간격만큼 내려 입력 칸 높이로 */
const AtInput = ({ children, gap = 8 }: { children: ReactNode; gap?: number }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap, alignSelf: 'flex-start', flexShrink: 0, height: tok('text-field-medium-size-height'), marginTop: `calc(${tok('font-label-14-500-line-height')} + ${tok('text-field-label-space-gap')})` }}>{children}</div>
);

/** 남는 폭을 채우되 최소 폭(size-40 × n) 아래로 줄지 않는 자리 */
const Fill = ({ min = 5, children }: { min?: number; children: ReactNode }) => (
  <div style={{ flex: `1 1 calc(${tok('size-40')} * ${min})`, minWidth: 0 }}>{children}</div>
);

const reset = <Button type="text" appearance="accent" size="small" label="초기화" showLeadingIcon leadingIcon="line/retry" />;

export const search: Record<string, FC> = {
  search_input: () => {
    const v = useVars();
    const st = v('입력값');
    const val = st === '빈 값' || st === '빈 값 오류' ? '' : st === '형식 오류' ? '12-345' : '000-00-00000';
    const err = st === '빈 값 오류' ? '조회할 값을 입력해 주세요.' : st === '형식 오류' ? '입력한 값의 형식을 확인해 주세요.' : '';
    return (
      <Mock note="입력값 패턴만으로 대상이 판별되는 조회(사업자번호 · 회선번호 등). 목록 선택 · 보조 검색이 필요 없을 때.">
        <Card tone="faint">
          <Row gap={16} wrap align="flex-start">
            <AtInput>
              <Title style={{ alignSelf: 'auto' }} />
            </AtInput>
            <div style={{ flex: `1 1 calc(${tok('size-44')} * 5)`, minWidth: 0 }}>
              <TextField size="medium" label="사업자등록번호" showLabel placeholder="사업자등록번호 입력" defaultValue={val} invalid={!!err} helperText={err || '입력값 형식으로 대상을 판별합니다.'} showHelperText width="100%" />
            </div>
            <AtInput>
              <Button appearance="secondary" size="medium" label="초기화" />
              <Button appearance="primary" size="medium" label="조회" />
            </AtInput>
          </Row>
        </Card>
      </Mock>
    );
  },

  search_assist: () => {
    const st = useVars()('대상');
    const err = st === '빈 값 오류';
    return (
      <Mock note="검색해서 찾는 대상 지정(입력 보조형). searchField(자동완성) + 사이드 패널에서 확정한 값 표시 필드.">
        <Card tone="faint" pad={14}>
          <Row gap={16} wrap>
            <Title />
            <Row gap={10} style={{ flex: '1 1 0' }}>
              <Fill min={6}>
                <SearchField size="medium" importance="required" placeholder="고객명·회선번호 검색(자동완성)" defaultValue={st === '후보 없음' ? '홍길순' : ''} invalid={st === '후보 없음' || err} helperText={st === '후보 없음' ? '일치하는 항목이 없습니다.' : '조회 대상을 지정해 주세요.'} showHelperText={st === '후보 없음' || err} width="100%" />
              </Fill>
              <LookupField size="medium" importance="required" placeholder="검색 패널에서 확정" state={st === '값 확정' ? 'selected' : undefined} defaultValue={st === '값 확정' ? '계약 ABC-2026-001' : ''} invalid={err} width={`calc(${tok('size-40')} * 6)`} />
            </Row>
            <Button appearance="primary" size="medium" label="조회" />
          </Row>
        </Card>
      </Mock>
    );
  },

  search_multi_toggle: () => {
    const v = useVars();
    const err = v('필수 조건') === '빈 값 오류';
    const open = v('상세조건') === '펼침';
    return (
      <Mock note="필수 조건이 2개 이상인 조회. 첫 줄에 필수 조건, 부가 조건은 토글(상세조건)로 접어 둔다.">
        <Card tone="faint" pad={14}>
          <Row gap={12} wrap align="flex-start" justify="space-between">
            <Row gap={12} wrap align="flex-start">
              <Select size="medium" label="조회기준" showLabel showRequired importance="required" state={err ? undefined : 'selected'} options={['계약', '고객', '회선']} defaultValue={err ? '' : '계약'} placeholder="선택" invalid={err} helperText="조회기준을 선택해 주세요." showHelperText={err} />
              <SearchField size="medium" label="대상" showLabel importance="required" placeholder="통합검색어 입력" />
              <AtInput>
                <Accordion type="text" size="fixed" title={open ? '접기' : '상세조건'} defaultListState={open ? 'expanded' : 'collapsed'} />
              </AtInput>
            </Row>
            <AtInput>
              <Button appearance="secondary" size="medium" label="초기화" />
              <Button appearance="primary" size="medium" label="조회" />
            </AtInput>
          </Row>
          {open ? (
            <Row gap={12} wrap align="flex-start" style={{ marginTop: tok('space-12') }}>
              <Select size="medium" label="상태" showLabel state="selected" options={['전체', '운영중', '대기', '종료']} defaultValue="전체" />
              <DateField size="medium" mode="dateRange" label="기간" showLabel defaultValue={{ date: '2026.10.01', endDate: '2026.10.31' }} />
            </Row>
          ) : null}
        </Card>
      </Mock>
    );
  },

  search_multi_wrap: () => {
    const err = useVars()('필수 조건') === '빈 값 오류';
    return (
      <Mock note="필수 조건이 여러 개이고 조건 수가 많아 여러 줄로 감싸 배치(wrap)하는 조회조건.">
        <Card tone="faint" pad={14}>
          <Row gap={12} wrap align="flex-start">
            <Select size="medium" label="상품군" showLabel showRequired importance="required" state={err ? undefined : 'selected'} options={['모바일', '인터넷', 'TV']} defaultValue={err ? '' : '모바일'} placeholder="선택" invalid={err} helperText="상품군을 선택해 주세요." showHelperText={err} />
            <Select size="medium" label="상태" showLabel state="selected" options={['전체', '운영중', '대기', '종료']} defaultValue="전체" />
            <DateField size="medium" mode="dateRange" label="기간" showLabel importance="required" defaultValue={err ? {} : { date: '2026.10.01', endDate: '2026.10.31' }} invalid={err} helperText="조회 기간을 입력해 주세요." showHelperText={err} />
            <SearchField size="medium" label="검색어" showLabel placeholder="명칭·코드" />
            <div style={{ marginLeft: 'auto', alignSelf: 'flex-start' }}>
              <AtInput>
                <Button appearance="secondary" size="medium" label="초기화" />
                <Button appearance="primary" size="medium" label="조회" />
              </AtInput>
            </div>
          </Row>
        </Card>
      </Mock>
    );
  },

  search_select: () => {
    const err = useVars()('대상') === '빈 값 오류';
    return (
      <Mock note="정해진 목록에서 골라 대상을 지정하는 조회(셀렉트 중심).">
        <Card tone="faint" pad={14}>
          <Row gap={16} wrap align="flex-start">
            <AtInput>
              <Title style={{ alignSelf: 'auto' }} />
            </AtInput>
            <Select size="medium" label="대상 선택" showLabel showRequired importance="required" state={err ? undefined : 'selected'} options={['전체 상품', '모바일', '인터넷', 'TV']} defaultValue={err ? '' : '전체 상품'} placeholder="선택" invalid={err} helperText="대상을 선택해 주세요." showHelperText={err} />
            <AtInput>
              <Button appearance="primary" size="medium" label="조회" />
            </AtInput>
          </Row>
        </Card>
      </Mock>
    );
  },

  search_select_target: () => {
    const st = useVars()('대상');
    const err = st !== '선택됨';
    return (
      <Mock note="조직·매장처럼 트리/목록에서 고르는 대상 선택형. 사이드 패널·팝업으로 대상을 고른다.">
        <Card tone="faint" pad={14}>
          <Row gap={16} wrap align="flex-start">
            <AtInput>
              <Title style={{ alignSelf: 'auto' }} />
            </AtInput>
            <LookupField size="medium" label="조직·매장" showLabel importance="required" placeholder="매장명·코드 입력" state={err ? undefined : 'selected'} defaultValue={err ? '' : '수도권본부 / 강남지점'} invalid={err} helperText={st === '선택 항목 없음' ? '선택할 항목이 없습니다.' : '매장을 선택해 주세요.'} showHelperText={err} width={`calc(${tok('size-40')} * 6)`} />
            <AtInput>
              <Button appearance="secondary" size="medium" label="초기화" />
              <Button appearance="primary" size="medium" label="조회" />
            </AtInput>
          </Row>
        </Card>
      </Mock>
    );
  },

  search_sub_assist: () => {
    const st = useVars()('입력값');
    return (
      <Mock note="입력 보조(자동완성)형 상세검색. 대상을 찾아 바로 컨텐트를 좁힌다.">
        <Card tone="faint" pad={14}>
          <Row gap={12} wrap>
            <Fill min={6}>
              <SearchField size="medium" defaultValue={st === '빈 값' ? '' : st === '후보 없음' ? '홍길순' : '홍길동'} invalid={st === '후보 없음'} helperText="일치하는 항목이 없습니다." showHelperText={st === '후보 없음'} placeholder="고객명·회선번호 검색" width="100%" />
            </Fill>
            {reset}
            <Button appearance="secondary" size="medium" label="상세조회" />
          </Row>
          <Callout tone="info" title="안내" showClose={false} description="자동완성으로 대상을 찾아 바로 목록을 좁힙니다." style={{ marginTop: tok('space-10') }} />
        </Card>
      </Mock>
    );
  },

  search_sub_general: () => {
    const on = useVars()('조건') === '입력함';
    return (
      <Mock note="컨텐트 유틸리티 상세검색(일반형). searchField + 초기화·상세조회. 테이블 바로 위에 붙는다.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Bar top={false} pad={10} style={{ gap: tok('space-12') }}>
            <Fill>
              <SearchField size="medium" placeholder="회선번호·명칭 검색" defaultValue={on ? '강남' : ''} width="100%" />
            </Fill>
            {reset}
            <Button appearance="secondary" size="medium" label="상세조회" showTrailingIcon trailingIcon="line/chevron-down" />
          </Bar>
          {on ? (
            <Bar pad={8}>
              <Text size={12} tone="faint">
                적용:
              </Text>
              <RemoveChip appearance="outlined" label="검색어: 강남" removeLabel="검색어 조건 해제" showLeadingIcon={false} showCount={false} />
              <Button type="text" appearance="base" size="small" label="전체 해제" />
            </Bar>
          ) : null}
          <Bar pad={6}>
            <Text size={12} tone="faint">
              bottomLine — 아래 액션 영역과 경계 구분
            </Text>
          </Bar>
        </Card>
      </Mock>
    );
  },

  search_sub_instant: () => {
    const none = useVars()('필터 칩') === '선택 없음';
    return (
      <Mock note="입력·선택 즉시 결과에 반영되는 상세검색(즉시 적용형). 상태 필터 칩을 함께 둔다.">
        <Card tone="faint" pad={14}>
          <Row gap={10} wrap>
            <Fill min={5}>
              <SearchField size="medium" placeholder="즉시 검색" width="100%" />
            </Fill>
            <Row gap={8} style={{ flexShrink: 0 }}>
              <FilterChip size="medium" label="운영중" defaultSelection={none ? 'unselected' : 'selected'} />
              <FilterChip size="medium" label="대기" />
              <FilterChip size="medium" label="종료" />
            </Row>
          </Row>
        </Card>
      </Mock>
    );
  },

  search_sub_multi: () => {
    const v = useVars();
    const open = v('상세 조건') === '펼침';
    const on = v('적용 필터') === '있음';
    return (
      <Mock note="상세검색 다중 필터형. 콜아웃 + 조건 입력 + 필터 상태 줄. 조건 4개↑·멀티셀렉트·펼치기가 필요할 때.">
        <Card tone="faint" pad={0} style={{ overflow: 'hidden' }}>
          <Bar top={false} bottom style={{ padding: 0 }}>
            <Callout tone="info" title="안내" showClose={false} showBackground={false} description="이 목록에만 적용되는 상세 검색입니다." />
          </Bar>
          <Row gap={12} wrap style={{ padding: `${tok('space-12')} ${tok('space-14')}` }}>
            <Select size="medium" placeholder="상태" options={['운영중', '대기', '종료']} state={on ? 'selected' : undefined} defaultValue={on ? '운영중' : ''} width={`calc(${tok('size-40')} * 3)`} />
            <VLine />
            <DateField size="medium" mode="dateRange" />
            <VLine />
            <Fill min={4}>
              <SearchField size="medium" placeholder="검색어" width="100%" />
            </Fill>
            <Accordion type="text" size="fixed" title={open ? '접기' : '펼치기'} defaultListState={open ? 'expanded' : 'collapsed'} />
            <Grow />
            <Row gap={8}>
              <Button appearance="secondary" size="medium" label="초기화" />
              <Button appearance="primary" size="medium" label="검색" />
            </Row>
          </Row>
          {open ? (
            <Row gap={12} wrap style={{ padding: `0 ${tok('space-14')} ${tok('space-12')}` }}>
              <Select size="medium" placeholder="상품군" options={['모바일', '인터넷', 'TV']} width={`calc(${tok('size-40')} * 3)`} />
              <Select size="medium" placeholder="채널" options={['매장', '온라인', '콜센터']} width={`calc(${tok('size-40')} * 3)`} />
            </Row>
          ) : null}
          {on ? (
            <Bar pad={8}>
              <Text size={12} tone="faint">
                적용:
              </Text>
              <RemoveChip appearance="outlined" label="상태: 운영중" removeLabel="상태 조건 해제" showLeadingIcon={false} showCount={false} />
              <RemoveChip appearance="outlined" label="기간: 2026.10.01 - 2026.10.31" removeLabel="기간 조건 해제" showLeadingIcon={false} showCount={false} />
              <Button type="text" appearance="base" size="small" label="전체 해제" />
            </Bar>
          ) : null}
        </Card>
      </Mock>
    );
  },
};

/** 케이스(베리언트): 디스크립션의 (조건)에서 고른 상태. 첫 값이 기본 */
export const searchVars: VarDefs = {
  search_input: [{ name: '입력값', options: ['채워짐', '빈 값', '빈 값 오류', '형식 오류'] }],
  search_assist: [{ name: '대상', options: ['값 확정', '빈 값', '후보 없음', '빈 값 오류'] }],
  search_multi_toggle: [
    { name: '필수 조건', options: ['채워짐', '빈 값 오류'] },
    { name: '상세조건', options: ['접힘', '펼침'] },
  ],
  search_multi_wrap: [{ name: '필수 조건', options: ['채워짐', '빈 값 오류'] }],
  search_select: [{ name: '대상', options: ['선택됨', '빈 값 오류'] }],
  search_select_target: [{ name: '대상', options: ['선택됨', '빈 값 오류', '선택 항목 없음'] }],
  search_sub_assist: [{ name: '입력값', options: ['값 있음', '빈 값', '후보 없음'] }],
  search_sub_general: [{ name: '조건', options: ['빈 값', '입력함'] }],
  search_sub_instant: [{ name: '필터 칩', options: ['선택 있음', '선택 없음'] }],
  search_sub_multi: [
    { name: '적용 필터', options: ['있음', '없음'] },
    { name: '상세 조건', options: ['접힘', '펼침'] },
  ],
};
