// 등록 UI 패턴 미리보기 · 검색 · 조회조건 (DS 컴포넌트 + sbp/kit 틀)
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Button, Callout, DatePicker, FilterChip, RemoveChip, SearchField, Select, TextField, tok } from '../../../ds';
import { Card, Mock, N, Row, Stack, Text, VLine, useCases } from '../kit';

/** '조회조건' 타이틀 (컴포넌트 미정의 · 한 줄 글자). 입력 칸 높이(medium)의 세로 가운데에 놓아,
 *  라벨이 위에 붙은 필드와 한 줄(align flex-end)에 두어도 입력 칸과 같은 줄에 선다 */
const Title = ({ style }: { style?: CSSProperties }) => (
  <Text size={12} weight={600} tone="muted" style={{ display: 'flex', alignItems: 'center', alignSelf: 'flex-end', height: tok('text-field-medium-size-height'), whiteSpace: 'nowrap', flexShrink: 0, ...style }}>
    조회조건
  </Text>
);

// ---------- 공통 도우미 (search_input 말고 나머지 블록이 쓴다) ----------

/** 디스크립션 번호: on이면 N으로 감싸고, 아니면 그대로 (번호는 그 그림이 처음 나오는 상태에만 붙인다) */
const mk = (on: boolean) => (k: string, el: ReactNode) => (on ? <N n={k}>{el}</N> : el);

/** 컨트롤 한 줄 높이 (medium 입력 칸) */
const ctrlH = tok('text-field-medium-size-height');
/** 폭: size-40 × n */
const w = (n: number) => `calc(${tok('size-40')} * ${n})`;

/** 조회조건 패널: 바탕 neutral 80 계열 · 큰 모서리 */
const Panel = ({ children }: { children: ReactNode }) => <Card style={{ background: tok('color-bg-neutral-muted'), borderRadius: tok('radius-large') }}>{children}</Card>;

/** 초기화: text · base · fixed + 앞 아이콘 retry */
const Reset = () => <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" />;
/** 조회: square · primary · medium (모듈 안 유일한 primary) */
const Query = () => <Button appearance="primary" size="medium" label="조회" />;
/** 상세조회: square · base · medium (primary 아님) */
const Detail = () => <Button appearance="base" size="medium" label="상세조회" />;
/** 검색 패널 열기: icon · base · medium, 아이콘 side-panel */
const PanelOpen = () => <Button type="icon" appearance="base" size="medium" icon="line/side-panel" label="검색 패널 열기" />;
/** 전체 해제: text · base · fixed, 밑줄 */
const ClearAll = () => <Button type="text" appearance="base" label="전체 해제" showUnderline />;

/** 액션 영역 (초기화 → 다음 버튼, gap-x-4). 컨트롤 한 줄 높이 안에서 세로 가운데.
 *  폭이 좁아 다음 줄로 넘어가도 오른쪽 끝(우하단)에 붙는다 (margin-left auto) */
const Actions = ({ n, k, last, style }: { n: ReturnType<typeof mk>; k: [string, string]; last: ReactNode; style?: CSSProperties }) => (
  <Row gap={16} style={{ flexShrink: 0, height: ctrlH, marginLeft: 'auto', ...style }}>
    {n(k[0], <Reset />)}
    {n(k[1], last)}
  </Row>
);

/** 상태 여러 개를 캡션("{번호}. {상태명} · {설명}")과 함께 세로 나열 */
const States = ({ note, items }: { note: string; items: [string, ReactNode][] }) => (
  <Mock note={note}>
    {useCases(items).map(([cap, el]) => (
      <div key={cap} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-6') }}>
        <Text size={12} weight={500} tone="muted">
          {cap}
        </Text>
        {el}
      </div>
    ))}
  </Mock>
);

/** 자동완성 후보 목록 (컴포넌트 미정의 · select 목록 토큰으로 그린 최상위 레이어). 필드를 감싼 relative 래퍼 바로 아래, 필드와 같은 폭 */
const Candidates = ({ items }: { items: string[] }) => (
  <div
    role="listbox"
    style={{
      position: 'absolute',
      top: '100%',
      left: 0,
      right: 0,
      zIndex: 1,
      display: 'flex',
      flexDirection: 'column',
      gap: tok('select-list-space-gap'),
      marginTop: tok('select-list-space-offset'),
      padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}`,
      border: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`,
      borderRadius: tok('select-list-radius'),
      background: tok('select-list-color-bg-default'),
      boxShadow: tok('select-list-shadow'),
    }}
  >
    {items.map((t, i) => (
      <div
        key={t}
        role="option"
        aria-selected={i === 0}
        style={{
          display: 'flex',
          alignItems: 'center',
          height: tok('select-medium-option-size-height'),
          padding: `0 ${tok('select-option-space-padding-x')}`,
          borderRadius: tok('select-option-radius'),
          background: tok(i === 0 ? 'select-option-color-bg-hover' : 'select-option-color-bg-default'),
        }}
      >
        <Text size={14} style={{ color: tok('select-option-color-fg-default'), whiteSpace: 'nowrap' }}>
          {t}
        </Text>
      </div>
    ))}
  </div>
);
/** 펼친 목록(후보 · select 옵션 n개)이 잘리지 않게 예시 아래에 두는 여백 */
const listRoom = (n: number) =>
  `calc(${tok('select-medium-option-size-height')} * ${n} + ${tok('select-list-space-gap')} * ${n - 1} + ${tok('select-list-space-padding-y')} * 2 + ${tok('select-list-space-offset')})`;

/** 상세검색 한 줄 (컴포넌트 미정의 · 바탕 패널 없음, 안쪽 여백 py-3 · px-6) */
const subPad = `${tok('space-12')} ${tok('space-24')}`;
/** 상세검색 콜아웃 영역: callout(layout horizontal · 바탕 투명 · 닫기 없음, 기본 tone highlight) + 아래 입력 줄과의 구분선 */
const SubCallout = () => (
  <div style={{ display: 'flex', alignItems: 'center', padding: `0 ${tok('space-24')}`, borderBottom: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}` }}>
    <Callout tone="highlight" layout="horizontal" showBackground={false} showClose={false} title="안내" description="이 목록에만 적용되는 상세 검색입니다." />
  </div>
);
/** 적용 상태 칩: removeChip(outlined · selected · 앞 아이콘 · 개수 없음) */
const Applied = ({ label, name }: { label: string; name: string }) => (
  <RemoveChip appearance="outlined" defaultSelection="selected" label={label} showLeadingIcon={false} showCount={false} removeLabel={`${name} 조건 해제`} />
);
/** 즉시 적용 filterChip 묶음 (개별 칩 나란히 · 단일 선택) */
const ChipGroup = ({ items, on = 0, label = '확인 상태' }: { items: string[]; on?: number; label?: string }) => (
  <div role="radiogroup" aria-label={label} style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}>
    {items.map((t, i) => (
      <FilterChip key={t} size="medium" label={t} defaultSelection={i === on ? 'selected' : 'unselected'} />
    ))}
  </div>
);
/** 필터 상태 줄 (flex-wrap · gap-2 · py-3 px-6) */
const FilterRow = ({ children }: { children: ReactNode }) => (
  <Row gap={8} wrap style={{ padding: subPad }}>
    {children}
  </Row>
);
/** 즉시 적용 select (importance none · selected) */
const InstantSelect = ({ v = '전체 보기' }: { v?: string }) => (
  <Select size="medium" state="selected" options={['전체 보기', '내 담당만']} defaultValue={v} showScrollbar={false} />
);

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

  search_assist: () => {
    // 스펙: 타이틀 → 자동완성 searchField(required) → 값 표시 textField(required · readOnly) + 패널 열기(icon · side-panel),
    // 액션 = 초기화(text · base) → 조회(primary). 라벨 없음 · 안내는 placeholder, 오류는 필드 아래 helperText만
    const panel = (field: ReactNode, value: ReactNode, error: boolean, num = false) => {
      const n = mk(num);
      return n(
        '1',
        <Panel>
          <Row gap={16} wrap align="flex-start" justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title style={{ alignSelf: 'flex-start' }} />
              <Row gap={10} align={error ? 'flex-start' : 'center'} style={{ minWidth: 0 }}>
                {n('1-1', field)}
                <Row gap={10} style={{ flexShrink: 0 }}>
                  {n('1-2', value)}
                  {n('1-3', <PanelOpen />)}
                </Row>
              </Row>
            </Row>
            <Actions n={n} k={['1-4', '1-5']} last={<Query />} />
          </Row>
        </Panel>,
      );
    };
    const sf = (p: { entered?: string; error?: boolean } = {}) => (
      <SearchField
        size="medium"
        importance="required"
        placeholder="상품명 입력"
        state={p.entered ? 'entered' : undefined}
        defaultValue={p.entered}
        invalid={p.error}
        showHelperText={p.error}
        helperText="조회 대상을 지정해 주세요."
        width={w(5)}
      />
    );
    const tf = (v?: string) => <TextField size="medium" importance="required" state="readOnly" readOnly placeholder="주소 검색" defaultValue={v} showClear={false} width={w(6)} />;
    return (
      <States
        note="검색해서 찾거나 여러 단계로 정하는 대상 지정(입력 보조형). 자동완성 searchField + 사이드 패널(sidepanel_search)에서 확정한 값을 보여 주는 읽기 전용 필드."
        items={[
          ['1. 값 없이 진입 · 빈 자동완성 필드와 값 표시 필드, 사이드 패널이 함께 열린다', panel(sf(), tf(), false, true)],
          [
            '2. 자동완성 후보 노출 · 후보 목록은 최상위 레이어, 검색영역 높이는 그대로',
            <div style={{ marginBottom: listRoom(4) }}>
              {panel(
                <div style={{ position: 'relative' }}>
                  {sf({ entered: '갤럭시' })}
                  <Candidates items={['갤럭시 S24', '갤럭시 S24 울트라', '갤럭시 Z플립6', '갤럭시 Z폴드6']} />
                </div>,
                tf(),
                false,
              )}
            </div>,
          ],
          ['3. 패널 값 반영 · 확정 값을 표시하고 바로 조회', panel(sf(), tf('서울시 강남구 테헤란로 123'), false)],
          ['4. 다건 확정 · 여러 값은 요약해 표시', panel(sf(), tf('서울시 강남구 외 2건'), false)],
          ['5. 필수 미입력 오류 · 대상 필드 아래 오류 문구, 액션 위치는 그대로', panel(sf({ error: true }), tf(), true)],
        ]}
      />
    );
  },

  search_multi_toggle: () => {
    // 스펙: 필수 select(required) 첫 줄 → 토글 accordion(text · fixed, 펼치기/접기) → 액션(초기화 text · 조회 primary).
    // 펼치면 둘째 줄에 선택 조건(select '전체' · '{항목명} 선택' · 통합검색어 searchField) + 액션 우하단
    const req = (v: string | null, ph: string, err?: string) => (
      <Select
        size="medium"
        importance="required"
        state={v ? 'selected' : 'default'}
        options={['강남지사', '서초지사', '강남역점', '역삼점']}
        defaultValue={v ?? undefined}
        placeholder={ph}
        invalid={!!err}
        showHelperText={!!err}
        helperText={err}
        showScrollbar={false}
      />
    );
    const toggle = (open: boolean) => (
      <div style={{ display: 'flex', alignItems: 'center', height: ctrlH, flexShrink: 0 }}>
        <Accordion type="text" size="fixed" title={open ? '접기' : '펼치기'} listState={open ? 'expanded' : 'collapsed'} />
      </div>
    );
    const collapsed = (ctrls: ReactNode, error: boolean, num = false) => {
      const n = mk(num);
      return n(
        '1',
        <Panel>
          <Row gap={16} wrap align={error ? 'flex-start' : 'center'} justify="space-between">
            <Row gap={16} align={error ? 'flex-start' : 'center'} style={{ minWidth: 0 }}>
              <Title style={{ alignSelf: 'flex-start' }} />
              {n(
                '1-1',
                <Row gap={10} align="flex-start" style={{ minWidth: 0 }}>
                  {ctrls}
                </Row>,
              )}
              {n('1-2', toggle(false))}
            </Row>
            <Actions n={n} k={['1-4', '1-5']} last={<Query />} style={{ alignSelf: 'flex-start' }} />
          </Row>
        </Panel>,
      );
    };
    const n2 = mk(true);
    const expanded = (
      <Panel>
        <Row gap={16} align="flex-start">
          <Title style={{ alignSelf: 'flex-start' }} />
          <Stack gap={12} style={{ flex: '1 1 0' }}>
            <Row gap={16} align="flex-start">
              <Row gap={10} align="flex-start">
                {req('강남지사', '지사 선택')}
                {req('강남역점', '매장 선택')}
              </Row>
              {toggle(true)}
            </Row>
            <Row gap={16} wrap justify="space-between">
              {n2(
                '1-3',
                <Row gap={10} style={{ minWidth: 0 }}>
                  <Select size="medium" state="selected" options={['전체', '오프라인', '온라인']} defaultValue="전체" showScrollbar={false} />
                  <Select size="medium" placeholder="판매채널 선택" options={['직영', '대리점']} showScrollbar={false} />
                  <SearchField size="medium" placeholder="통합검색어 입력" width={w(5)} />
                </Row>,
              )}
              <Actions n={mk(false)} k={['1-4', '1-5']} last={<Query />} style={{ alignSelf: 'flex-end' }} />
            </Row>
          </Stack>
        </Row>
      </Panel>
    );
    return (
      <States
        note="필수 조건이 2개 이상이고 한 줄에 들어가는 조회. 첫 줄에 필수 조건, 자주 쓰지 않는 선택 조건은 펼치기로 접어 둔다."
        items={[
          ['1. 접힌 상태 + 필수 미입력 오류 · 비어 있는 필수 select 아래 오류 문구, 위쪽 기준선 정렬', collapsed(<>{req('강남지사', '지사 선택')}{req(null, '매장 선택', '매장을 선택해 주세요.')}</>, true, true)],
          ['2. 펼친 상태 + 필수 입력 완료 · 둘째 줄에 선택 조건, 액션은 우하단', expanded],
          ['3. 업무세션 값으로 진입(접힌 상태) · 진입과 함께 조회', collapsed(<>{req('강남지사', '지사 선택')}{req('강남역점', '매장 선택')}</>, false)],
          [
            '4. 접힌 상태 + 필수 미입력 오류(기간 포함) · 비어 있는 필수 조건마다 오류 문구',
            collapsed(
              <>
                {req('강남지사', '지사 선택')}
                <DatePicker showCalendar={false} size="medium" mode="dateRange" importance="required" invalid showHelperText helperText="조회 기간을 입력해 주세요." />
                {req(null, '매장 선택', '매장을 선택해 주세요.')}
              </>,
              true,
            ),
          ],
        ]}
      />
    );
  },

  search_multi_wrap: () => {
    // 스펙: 타이틀 → 컨트롤 그룹(flex-wrap · 필수 select 여러 개 → 계약번호 textField, 모두 required · medium) → 액션 우하단(self-end).
    // 라벨 없음 · 토글 없음 · 오류는 해당 컨트롤 아래 helperText
    const sel = (v: string | null, ph: string, opts: string[], p: { err?: string; focus?: boolean } = {}) => (
      <Select
        size="medium"
        importance="required"
        state={v ? 'selected' : 'default'}
        options={opts}
        defaultValue={v ?? undefined}
        placeholder={ph}
        invalid={!!p.err}
        showHelperText={!!p.err}
        helperText={p.err}
        showFocus={p.focus}
        showScrollbar={false}
      />
    );
    const tf = (v?: string, err?: string) => (
      <TextField size="medium" importance="required" state={v ? 'entered' : undefined} defaultValue={v} placeholder="계약번호 입력" invalid={!!err} showHelperText={!!err} helperText={err} width={w(5)} />
    );
    const panel = (sels: ReactNode[], field: ReactNode, num = false) => {
      const n = mk(num);
      return n(
        '1',
        <Panel>
          <Row gap={16} align="flex-start">
            <Title style={{ alignSelf: 'flex-start' }} />
            <Row gap={10} wrap align="flex-start" style={{ flex: '1 1 0', rowGap: tok('space-12') }}>
              {sels.map((s, i) => (i === 0 ? <span key={i} style={{ display: 'contents' }}>{n('1-1', s)}</span> : <span key={i} style={{ display: 'contents' }}>{s}</span>))}
              {n('1-2', field)}
            </Row>
            <Actions n={n} k={['1-3', '1-4']} last={<Query />} style={{ alignSelf: 'flex-end' }} />
          </Row>
        </Panel>,
      );
    };
    const O = {
      branch: ['강남지사', '서초지사'],
      store: ['강남역점', '역삼점'],
      prod: ['5G 휴대폰', 'LTE 휴대폰'],
      plan: ['5GX 프라임', '5GX 스탠다드'],
      type: ['신규가입', '기기변경'],
    };
    return (
      <States
        note="필수 조건이 여러 개라 한 줄에 들어가지 않는 조회. 컨트롤을 이어 붙여 폭을 넘으면 다음 줄로 감싸고(wrap), 액션은 마지막 줄 오른쪽 끝."
        items={[
          [
            '1. 두 줄 · 입력 완료 · 필수 조건 6개가 폭을 넘어 다음 줄로, 액션은 우하단',
            panel(
              [sel('강남지사', '지사 선택', O.branch), sel('강남역점', '매장 선택', O.store), sel('5G 휴대폰', '상품 선택', O.prod), sel('5GX 프라임', '요금제 선택', O.plan), sel('신규가입', '판매유형 선택', O.type)],
              tf('1234-5678-9012'),
              true,
            ),
          ],
          [
            '2. 필수 미입력 오류 · 비어 있는 필수 입력란마다 아래 오류 문구, 버튼 위치는 그대로',
            panel(
              [sel('강남지사', '지사 선택', O.branch), sel('강남역점', '매장 선택', O.store), sel('5G 휴대폰', '상품 선택', O.prod), sel(null, '요금제 선택', O.plan, { err: '요금제를 선택해 주세요.' }), sel('신규가입', '판매유형 선택', O.type)],
              tf(undefined, '계약번호를 입력해 주세요.'),
            ),
          ],
          [
            '3. 업무세션 값 일부로 진입 · 채워진 값으로 진입, 첫 빈 필수 입력란(상품)에 포커스',
            panel(
              [sel('강남지사', '지사 선택', O.branch), sel('강남역점', '매장 선택', O.store), sel(null, '상품 선택', O.prod, { focus: true }), sel(null, '요금제 선택', O.plan), sel(null, '판매유형 선택', O.type)],
              tf(),
            ),
          ],
        ]}
      />
    );
  },

  search_select: () => {
    // 스펙: 타이틀 → 분류 select(importance none · 항상 값 선택, 서비스번호/고객명/계약번호) → 값 입력 searchField(required, '{분류명} 입력'),
    // 액션 = 초기화(text · base) → 조회(primary). 라벨 없음 · 오류는 searchField 아래 helperText
    const opts = ['서비스번호', '고객명', '계약번호'];
    const panel = (kind: string, field: ReactNode, error: boolean, p: { open?: boolean; num?: boolean } = {}) => {
      const n = mk(!!p.num);
      return n(
        '1',
        <Panel>
          <Row gap={16} wrap align={error ? 'flex-start' : 'center'} justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title style={{ alignSelf: 'flex-start' }} />
              <Row gap={10} align="flex-start" style={{ minWidth: 0 }}>
                {n('1-1', <Select size="medium" state={p.open ? 'open' : 'selected'} options={opts} defaultValue={kind} showScrollbar={false} />)}
                {n('1-2', field)}
              </Row>
            </Row>
            <Actions n={n} k={['1-3', '1-4']} last={<Query />} style={{ alignSelf: 'flex-start' }} />
          </Row>
        </Panel>,
      );
    };
    const sf = (kind: string, p: { v?: string; error?: boolean } = {}) => (
      <SearchField
        size="medium"
        importance="required"
        placeholder={`${kind} 입력`}
        state={p.v ? 'entered' : undefined}
        defaultValue={p.v}
        invalid={p.error}
        showHelperText={p.error}
        helperText={`${kind}를 입력해 주세요.`}
        width={w(5)}
      />
    );
    return (
      <States
        note="입력값의 성격(서비스번호 · 고객명 · 계약번호)을 사용자가 골라야 하는 조회. 분류 select가 입력값의 성격을 정하고, 필수 조건은 값 입력 1개."
        items={[
          ['1. 기본 · 분류 기본값 서비스번호, 값 입력은 빈 값', panel('서비스번호', sf('서비스번호'), false, { num: true })],
          [
            '2. 분류 옵션 목록 펼침 · 목록은 select 바로 아래 레이어, 패널 높이는 그대로',
            <div style={{ marginBottom: listRoom(3) }}>{panel('고객명', sf('고객명'), false, { open: true })}</div>,
          ],
          ['3. 업무세션 값으로 진입 · 채워진 값으로 바로 조회', panel('서비스번호', sf('서비스번호', { v: '010-1234-5678' }), false)],
          ['4. 필수 미입력 오류 · 입력란 아래 오류 문구, 버튼은 첫 줄 높이 유지', panel('서비스번호', sf('서비스번호', { error: true }), true)],
        ]}
      />
    );
  },

  search_select_target: () => {
    // 스펙: 타이틀 → 선행 select(importance none · 기본 '전체') → 후행 select(required · '{항목명} 선택') → 세분화 searchField(importance none),
    // 액션 = 초기화(text · base) → 조회(primary). 옵션 목록은 select state open 레이어 하나
    const stores = ['강남역점', '역삼점', '선릉점', '삼성점'];
    const panel = (lead: string, last: ReactNode, error: boolean, num = false) => {
      const n = mk(num);
      return n(
        '1',
        <Panel>
          <Row gap={16} wrap align="flex-start" justify="space-between">
            <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
              <Title style={{ alignSelf: 'flex-start' }} />
              <Row gap={10} align={error ? 'flex-start' : 'center'} style={{ minWidth: 0 }}>
                {n('1-1', <Select size="medium" state="selected" options={['전체', '강남지사', '서초지사']} defaultValue={lead} showScrollbar={false} />)}
                {n('1-2', last)}
                {n('1-3', <SearchField size="medium" placeholder="매장명·코드 입력" width={w(5)} />)}
              </Row>
            </Row>
            <Actions n={n} k={['1-4', '1-5']} last={<Query />} />
          </Row>
        </Panel>,
      );
    };
    const store = (p: { v?: string; open?: boolean; err?: boolean; focus?: boolean } = {}) => (
      <Select
        size="medium"
        importance="required"
        state={p.open ? 'open' : p.v ? 'selected' : 'default'}
        options={stores}
        defaultValue={p.v}
        placeholder="매장 선택"
        invalid={p.err}
        showHelperText={p.err}
        helperText="매장을 선택해 주세요."
        showFocus={p.focus}
        showScrollbar={false}
      />
    );
    return (
      <States
        note="조직 · 매장처럼 목록에서 대상을 연쇄로 고르는 조회(업무대상 선택형). 마지막 대상만 필수, 선행은 '전체' 기본값, 마지막 select 오른쪽에 세분화 입력."
        items={[
          ['1. 값 없이 진입 · 필수 select에 포커스, 컨텐트는 조회 전', panel('전체', store({ focus: true }), false, true)],
          [
            '2. 후행 옵션 목록 펼침 · 강남지사 소속 매장만, 선택 항목 강조',
            <div style={{ marginBottom: listRoom(4) }}>{panel('강남지사', store({ v: '역삼점', open: true }), false)}</div>,
          ],
          ['3. 업무세션 값으로 진입 · 진입과 함께 조회', panel('강남지사', store({ v: '강남역점' }), false)],
          ['4. 필수 미입력 오류 · 필수 select 아래 오류 문구, 액션 위치 · 정렬은 그대로', panel('강남지사', store({ err: true }), true)],
        ]}
      />
    );
  },

  search_sub_assist: () => {
    // 스펙: 바탕 패널 · 타이틀 없음. 입력 줄 = 자동완성 searchField → 값 표시 textField(readOnly) + 패널 열기(icon · side-panel),
    // 버튼 = 초기화(text · base) → 상세조회(square · base). 필터 상태 줄 = 적용 상태 칩 + 전체 해제, 또는 즉시 적용
    const sf = (v?: string) => <SearchField size="medium" placeholder="상품명∙코드 검색" state={v ? 'entered' : undefined} defaultValue={v} width={w(5)} />;
    const tf = (v?: string) => <TextField size="medium" state="readOnly" readOnly placeholder="주소 검색" defaultValue={v} showClear={false} width={w(6)} />;
    const mod = (field: ReactNode, value: ReactNode, filter: ReactNode, p: { num?: boolean; filterNum?: boolean } = {}) => {
      const n = mk(!!p.num);
      return n(
        '1',
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <Row gap={16} wrap align="flex-start" style={{ padding: subPad }}>
            <Row gap={12} align="flex-start" style={{ minWidth: 0 }}>
              {n('1-1', field)}
              <Row gap={6} style={{ flexShrink: 0 }}>
                {n('1-2', value)}
                {n('1-3', <PanelOpen />)}
              </Row>
            </Row>
            <Actions n={n} k={['1-4', '1-5']} last={<Detail />} style={{ marginLeft: 'auto' }} />
          </Row>
          {filter ? mk(!!p.filterNum)('1-6', <FilterRow>{filter}</FilterRow>) : null}
        </div>,
      );
    };
    return (
      <States
        note="입력 보조(자동완성 · 사이드 패널)형 상세검색. 대상 테이블 바로 위에 두며, 값은 채우기만 하고 [상세조회]로 적용한다."
        items={[
          ['1. 기본 · 빈 자동완성 필드와 값 표시 필드 + 패널 열기', mod(sf(), tf(), null, { num: true })],
          [
            '2. 자동완성 후보 노출 · 후보 목록은 필드와 같은 폭의 최상위 레이어',
            <div style={{ marginBottom: listRoom(3) }}>
              {mod(
                <div style={{ position: 'relative' }}>
                  {sf('갤럭시')}
                  <Candidates items={['갤럭시 S24', '갤럭시 Z플립6', '갤럭시 Z폴드6']} />
                </div>,
                tf(),
                null,
              )}
            </div>,
          ],
          ['3. 패널 값 반영(단건) · 상세조회 전이라 테이블에는 아직 적용 안 됨', mod(sf(), tf('서울시 강남구 테헤란로 123'), null)],
          ['4. 다건 확정 · 여러 값은 요약해 표시', mod(sf(), tf('서울시 강남구 외 2건'), null)],
          [
            '5. 필터 적용 상태 · 적용한 조건마다 칩 + 전체 해제',
            mod(
              sf('갤럭시 S24'),
              tf('서울시 강남구 외 2건'),
              <>
                <N n="1-6-1">
                  <Applied label="상품: 갤럭시 S24" name="상품" />
                  <Applied label="주소: 서울시 강남구 외 2건" name="주소" />
                </N>
                <N n="1-6-2">
                  <ClearAll />
                </N>
              </>,
              { filterNum: true },
            ),
          ],
          [
            '6. 즉시 적용 · 필터 상태 줄에 select → filterChip, 적용 상태 칩은 생략',
            mod(
              sf(),
              tf(),
              <>
                <N n="1-6-3">
                  <InstantSelect />
                  <ChipGroup items={['전체', '미확인', '확인']} />
                </N>
              </>,
            ),
          ],
        ]}
      />
    );
  },

  search_sub_general: () => {
    // 스펙: 바탕 패널 · 타이틀 없음. (선택) 안내 콜아웃 + 구분선 → 입력 줄(searchField → dateField/select, 3개 이하) + 초기화 → 상세조회(square · base)
    // → 필터 상태 줄(적용 상태 칩 + 전체 해제, 또는 즉시 적용). 오류는 해당 컨트롤 아래 helperText
    const sf = (ph = '명칭∙코드 검색') => <SearchField size="medium" placeholder={ph} width={w(5)} />;
    const df = (p: { from?: string; to?: string; err?: string } = {}) => (
      <DatePicker
        showCalendar={false}
        size="medium"
        mode="dateRange"
        defaultValue={p.from ? { date: p.from, endDate: p.to } : undefined}
        invalid={!!p.err}
        showHelperText={!!p.err}
        helperText={p.err}
      />
    );
    const status = (v?: string, open?: boolean) => (
      <Select size="medium" state={open ? 'open' : v ? 'selected' : 'default'} options={['전체', '접수', '처리중', '완료']} defaultValue={v} placeholder="상태 선택" showScrollbar={false} />
    );
    const mod = (ctrls: ReactNode, p: { callout?: boolean; filter?: ReactNode; num?: boolean; calloutNum?: boolean; filterNum?: boolean; error?: boolean } = {}) => {
      const n = mk(!!p.num);
      return n(
        '1',
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {p.callout ? mk(!!p.calloutNum)('1-1', <SubCallout />) : null}
          <Row gap={16} wrap align={p.error ? 'flex-start' : 'center'} style={{ padding: subPad }}>
            {n(
              '1-2',
              <Row gap={12} align="flex-start" style={{ minWidth: 0 }}>
                {ctrls}
              </Row>,
            )}
            <Actions n={n} k={['1-3', '1-4']} last={<Detail />} style={{ marginLeft: 'auto', alignSelf: 'flex-start' }} />
          </Row>
          {p.filter ? mk(!!p.filterNum)('1-5', <FilterRow>{p.filter}</FilterRow>) : null}
        </div>,
      );
    };
    return (
      <States
        note="컨텐트 유틸리티 상세검색(기본형). 대상 테이블 바로 위에 두며 바탕 패널 · 타이틀 없이 검색어 → 조건 순서, [상세조회]로 적용한다."
        items={[
          ['1. 검색어 + 기간(기본 예시) · 모두 빈 값', mod(<>{sf()}{df()}</>, { num: true })],
          ['2. 검색어 + 기간 + 분류 · 기간 입력, 분류는 빈 값', mod(<>{sf()}{df({ from: '2026.10.01', to: '2026.10.31' })}{status()}</>)],
          ['3. 검색어 단독', mod(sf('이름∙번호 검색'))],
          ['4. 조건 단독', mod(status('전체'))],
          ['5. select 옵션 목록 펼침 · 목록은 select 레이어, 모듈 높이는 그대로', <div style={{ marginBottom: listRoom(4) }}>{mod(<>{sf()}{status('처리중', true)}</>)}</div>],
          ['6. 기간 오류 · 입력란 아래 오류 문구, 버튼은 첫 줄 라인 유지', mod(<>{sf()}{df({ from: '2026.10.31', to: '2026.10.01', err: '시작일은 마감일보다 늦을 수 없습니다.' })}</>, { error: true })],
          [
            '7. 필터 적용 상태 · 적용한 조건마다 칩 + 전체 해제',
            mod(<>{sf()}{df({ from: '2026.10.01', to: '2026.10.31' })}{status('처리중')}</>, {
              filter: (
                <>
                  <N n="1-5-1">
                    <Applied label="등록일: 2026.10.01 - 2026.10.31" name="등록일" />
                    <Applied label="상태: 처리중" name="상태" />
                  </N>
                  <N n="1-5-2">
                    <ClearAll />
                  </N>
                </>
              ),
              filterNum: true,
            }),
          ],
          [
            '8. 즉시 적용 · 필터 상태 줄에 select → filterChip, 적용 상태 칩은 생략',
            mod(<>{sf()}{df()}</>, {
              filter: (
                <>
                  <N n="1-5-3">
                    <InstantSelect />
                    <ChipGroup items={['전체', '미확인', '확인']} />
                  </N>
                </>
              ),
            }),
          ],
          ['9. 안내 콜아웃 활성 · 필요한 화면에서만 입력 줄 위에 콜아웃(바탕 투명)과 구분선', mod(<>{sf()}{df()}</>, { callout: true, calloutNum: true })],
        ]}
      />
    );
  },

  search_sub_instant: () => {
    // 스펙: 입력 줄 · 초기화 · 상세조회 · 적용 상태 칩 없이 필터 상태 줄 하나에 select('전체 보기') → filterChip 묶음(단일 선택, 첫 옵션 '전체')
    const row = (sel: ReactNode, chips: ReactNode, num = false) => {
      const n = mk(num);
      return n(
        '1',
        <FilterRow>
          {sel ? n('1-1', sel) : null}
          {n('1-2', chips)}
        </FilterRow>,
      );
    };
    return (
      <States
        note="입력 · 선택 즉시 대상 테이블 1개에 반영되는 상세검색(즉시 적용형). 각 컨트롤의 첫 선택지 '전체'가 해제 수단."
        items={[
          ['1. 기본 · select "전체 보기", filterChip "전체" 선택', row(<InstantSelect />, <ChipGroup items={['전체', '미확인', '확인']} />, true)],
          ['2. 조건 적용 · select "내 담당만", filterChip "미확인" 선택, 선택과 동시에 반영', row(<InstantSelect v="내 담당만" />, <ChipGroup items={['전체', '미확인', '확인']} on={1} />)],
          ['3. filterChip 단독 · select 없이 칩 묶음만', row(null, <ChipGroup items={['전체', '접수', '처리중', '완료']} label="처리 상태" />)],
        ]}
      />
    );
  },

  search_sub_multi: () => {
    // 스펙: 바탕 패널 · 타이틀 없음. 첫 줄 = select | select | dateField | searchField (사이마다 세로 구분선, 모두 importance none)
    // → accordion(text · fixed) '상세 조건' → 초기화(text · base) · 상세조회(square · base). 펼치면 둘째 줄에 접힌 조건 + 버튼 우하단
    const sel = (ph: string, v?: string, text?: string) => (
      <Select size="medium" state={v ? 'selected' : 'default'} options={['개인', '법인', '외국인', '공공기관']} defaultValue={v} valueText={text} placeholder={ph} width={w(3)} showScrollbar={false} />
    );
    const df = (p: { from?: string; to?: string; err?: string } = {}) => (
      <DatePicker
        showCalendar={false}
        size="medium"
        mode="dateRange"
        defaultValue={p.from ? { date: p.from, endDate: p.to } : undefined}
        invalid={!!p.err}
        showHelperText={!!p.err}
        helperText={p.err}
      />
    );
    const first = (date: ReactNode) => (
      <>
        {sel('유형 선택')}
        <VLine />
        {sel('구분 선택')}
        <VLine />
        {date}
        <VLine />
        <SearchField size="medium" placeholder="명칭 검색" width={w(3)} />
      </>
    );
    const toggle = (open: boolean) => (
      <div style={{ display: 'flex', alignItems: 'center', height: ctrlH, flexShrink: 0 }}>
        <Accordion type="text" size="fixed" title="상세 조건" listState={open ? 'expanded' : 'collapsed'} />
      </div>
    );
    const mod = (p: { date?: ReactNode; open?: boolean; callout?: boolean; filter?: ReactNode; num?: boolean; calloutNum?: boolean; filterNum?: boolean } = {}) => {
      const n = mk(!!p.num);
      const line1 = (
        <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
          {n(
            '1-2',
            <Row gap={10} align="flex-start" style={{ flexShrink: 0 }}>
              {first(p.date ?? df())}
            </Row>,
          )}
          {n('1-3', toggle(!!p.open))}
        </Row>
      );
      const actions = <Actions n={n} k={['1-4', '1-5']} last={<Detail />} style={{ marginLeft: 'auto', alignSelf: p.open ? 'flex-end' : 'flex-start' }} />;
      return n(
        '1',
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {p.callout ? mk(!!p.calloutNum)('1-1', <SubCallout />) : null}
          <div style={{ padding: subPad }}>
            {p.open ? (
              <Stack gap={12}>
                {line1}
                <Row gap={32} wrap>
                  <Row gap={10}>
                    {sel('유형 선택', '개인', '개인 외 2')}
                    {sel('상태 선택')}
                  </Row>
                  {actions}
                </Row>
              </Stack>
            ) : (
              <Row gap={32} wrap align="flex-start">
                {line1}
                {actions}
              </Row>
            )}
          </div>
          {p.filter ? mk(!!p.filterNum)('1-6', <FilterRow>{p.filter}</FilterRow>) : null}
        </div>,
      );
    };
    return (
      <States
        note="상세검색 다중 필터형. 자주 쓰는 조건은 첫 줄(4개 이하 · 사이마다 세로 구분선), 부가 조건은 [상세 조건]으로 접어 둔다. [상세조회]로 적용."
        items={[
          ['1. 접힘(기본) · 모든 조건 빈 값, 우측 끝에 초기화 → 상세조회', mod({ num: true })],
          ['2. 펼침 · 둘째 줄에 접힌 조건(멀티 셀렉트 "개인 외 2"), 버튼은 우하단', mod({ open: true })],
          ['3. 기간 오류 · 입력란 아래 오류 문구, 버튼은 컨트롤 본체 줄에 맞춤', mod({ date: df({ from: '2026.10.31', to: '2026.10.01', err: '시작일은 마감일보다 늦을 수 없습니다.' }) })],
          [
            '4. 필터 적용 상태 · 유형 멀티 셀렉트를 적용한 칩 + 전체 해제',
            mod({
              filter: (
                <>
                  <N n="1-6-1">
                    <Applied label="유형: 개인, 법인, 외국인" name="유형" />
                  </N>
                  <N n="1-6-2">
                    <ClearAll />
                  </N>
                </>
              ),
              filterNum: true,
            }),
          ],
          [
            '5. 즉시 적용 · 필터 상태 줄에 select → filterChip, 적용 상태 칩은 생략',
            mod({
              filter: (
                <>
                  <N n="1-6-3">
                    <InstantSelect />
                    <ChipGroup items={['전체', '미확인', '확인']} />
                  </N>
                </>
              ),
            }),
          ],
          ['6. 안내 콜아웃 활성 · 필요한 화면에서만 맨 위에 콜아웃(바탕 투명)과 구분선', mod({ callout: true, calloutNum: true })],
        ]}
      />
    );
  },
};
