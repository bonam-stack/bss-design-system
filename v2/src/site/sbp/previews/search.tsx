// 등록 UI 패턴 미리보기 · 검색 · 조회조건 (DS 컴포넌트 + sbp/kit 틀)
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import { Accordion, Button, Callout, FilterChip, RemoveChip, SearchField, TextField, tok } from '../../../ds';
import { DatePicker, Select } from '../pick';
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
/** 디스크립션 번호: 고른 번호(ks)만 N으로 감싼다 (기능 번호를 여러 상태 그림에 나눠 한 번씩 붙일 때) */
const pick = (ks: string[]) => (k: string, el: ReactNode) => (ks.includes(k) ? <N n={k}>{el}</N> : el);
type Num = ReturnType<typeof pick>;

type Rect = { x: number; y: number; w: number; h: number };
/** [번호, 안쪽 요소 선택자, 몇 번째(querySelectorAll 순서)] */
type Mark = [string, string, number];
/**
 * DS 컴포넌트 안쪽 요소(펼친 목록의 옵션 · 입력란 안 지우기 버튼)에 번호 붙이기 (table.tsx · overlay.tsx의 Pin을 옮겨 고침).
 * 감싼 상자 안에서 선택자에 맞는 i번째 요소의 자리를 재고 투명 상자를 겹쳐 N으로 감싼다.
 * wide면 작은 요소(지우기 버튼)의 상자 폭을 배지 글자가 한 줄로 들어가게 넓힌다.
 * beside면 상자를 요소 오른쪽 바깥(아래 절반 높이 · 배지 글자가 한 줄로 들어가는 폭)에 두어, 배지가 위 옵션 글자를 가리지 않고 목록 오른쪽에 선다.
 */
function Pin({ marks, beside, wide, children, style }: { marks: Mark[]; beside?: boolean; wide?: boolean; children: ReactNode; style?: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<(Rect | null)[]>([]);
  const key = marks.map((m) => m.join('=')).join('|');
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !marks.length) return;
    const place = () => {
      const base = el.getBoundingClientRect();
      setRects(
        marks.map(([, sel, i]) => {
          const t = el.querySelectorAll(sel)[i];
          if (!t) return null;
          const r = t.getBoundingClientRect();
          return { x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height };
        }),
      );
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
    // marks는 key로 비교한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return (
    <div ref={root} style={{ position: 'relative', minWidth: 0, ...style }}>
      {children}
      {marks.map(([n], i) => {
        const r = rects[i];
        const box: CSSProperties | null = !r
          ? null
          : beside
            ? { left: `calc(${r.x + r.w}px + ${tok('space-12')})`, top: r.y + r.h / 2, width: `calc(${tok('size-40')} + ${tok('space-12')})`, height: r.h / 2 }
            : { left: r.x, top: r.y, width: r.w, height: r.h, ...(wide ? { minWidth: `calc(${tok('size-40')} + ${tok('space-12')})` } : null) };
        return box ? (
          <N key={n} n={n}>
            <span aria-hidden="true" style={{ position: 'absolute', ...box, pointerEvents: 'none' }} />
          </N>
        ) : null;
      })}
    </div>
  );
}
/** 펼친 목록 옵션 번호 marks: {앞부분}-1 … (옵션 순서대로) */
const optMarks = (head: string, count: number, sel = '[data-part="option"]'): Mark[] => Array.from({ length: count }, (_, i) => [`${head}-${i + 1}`, sel, i]);

/**
 * 칩 목록 번호: 칩들을 한 줄(gap-2 · 줄바꿈)로 묶고, 목록 번호 상자는 왼쪽으로 size-40만큼 넓혀
 * 목록 배지가 첫 칩 배지(동작 번호)와 겹치지 않게 한다
 */
const ChipList = ({ n, children }: { n: string; children: ReactNode }) => (
  <div style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tok('space-8') }}>
    {children}
    <N n={n}>
      <span aria-hidden="true" style={{ position: 'absolute', top: 0, bottom: 0, right: 0, left: `calc(-1 * ${tok('size-40')})`, pointerEvents: 'none' }} />
    </N>
  </div>
);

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
const Actions = ({ n, k, last, style }: { n: Num; k: [string, string]; last: ReactNode; style?: CSSProperties }) => (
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
/** n이 있으면 번호 상자를 콜아웃 왼쪽 여백(폭 size-40)에 위에서 space-20 내려 그려, 배지가 위 캡션 · 콜아웃 글자를 가리지 않는다 */
const SubCallout = ({ n }: { n?: string }) => (
  <div style={{ position: 'relative', display: 'flex', alignItems: 'center', padding: `0 ${tok('space-24')}`, borderBottom: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}` }}>
    <Callout tone="highlight" layout="horizontal" showBackground={false} showClose={false} title="안내" description="이 목록에만 적용되는 상세 검색입니다." />
    {n ? (
      <N n={n}>
        <span aria-hidden="true" style={{ position: 'absolute', top: tok('space-20'), bottom: 0, left: 0, width: tok('size-40'), pointerEvents: 'none' }} />
      </N>
    ) : null}
  </div>
);
/** 적용 상태 칩: removeChip(outlined · selected · 앞 아이콘 · 개수 없음) */
const Applied = ({ label, name }: { label: string; name: string }) => (
  <RemoveChip appearance="outlined" defaultSelection="selected" label={label} showLeadingIcon={false} showCount={false} removeLabel={`${name} 조건 해제`} />
);
/** 즉시 적용 filterChip 묶음 (개별 칩 나란히 · 단일 선택) */
const ChipGroup = ({ items, on = 0, label = '확인 상태', n }: { items: string[]; on?: number; label?: string; n?: string }) => {
  const chips = items.map((t, i) => {
    const c = <FilterChip key={t} size="medium" label={t} defaultSelection={i === on ? 'selected' : 'unselected'} />;
    return n ? (
      <N key={t} n={`${n}-${i + 1}`}>
        {c}
      </N>
    ) : (
      c
    );
  });
  return (
    <div role="radiogroup" aria-label={label} style={{ display: 'flex', alignItems: 'center', gap: tok('space-8') }}>
      {n ? <ChipList n={n}>{chips}</ChipList> : chips}
    </div>
  );
};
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
    // 디스크립션 번호: 1-1 자동완성 입력란 · 1-1-1~4 후보(2번 그림) · 1-2 값 표시란 · 1-3 검색 패널 열기 · 1-4 초기화 · 1-5 조회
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
                <Pin beside marks={optMarks('1-1', 4, '[role="option"]')}>
                  {sf({ entered: '갤럭시' })}
                  <Candidates items={['갤럭시 S24', '갤럭시 S24 울트라', '갤럭시 Z플립6', '갤럭시 Z폴드6']} />
                </Pin>,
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
    // 디스크립션 번호: 1-1 지사 · 1-2 매장 · 1-3 기간(4번 그림) · 1-4 펼치기/접기 · 1-5 초기화 · 1-6 조회 · 펼친 줄(2번 그림) 1-7 · 1-8 선택 드롭다운 · 1-9 통합검색어
    const collapsed = (ctrls: (n: Num) => ReactNode, error: boolean, nums: string[] = []) => {
      const n = pick(nums);
      return n(
        '1',
        <Panel>
          <Row gap={16} wrap align={error ? 'flex-start' : 'center'} justify="space-between">
            <Row gap={16} align={error ? 'flex-start' : 'center'} style={{ minWidth: 0 }}>
              <Title style={{ alignSelf: 'flex-start' }} />
              <Row gap={10} align="flex-start" style={{ minWidth: 0 }}>
                {ctrls(n)}
              </Row>
              {n('1-4', toggle(false))}
            </Row>
            <Actions n={n} k={['1-5', '1-6']} last={<Query />} style={{ alignSelf: 'flex-start' }} />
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
              <Row gap={10} style={{ minWidth: 0 }}>
                {n2('1-7', <Select size="medium" state="selected" options={['전체', '오프라인', '온라인']} defaultValue="전체" showScrollbar={false} />)}
                {n2('1-8', <Select size="medium" placeholder="판매채널 선택" options={['직영', '대리점']} showScrollbar={false} />)}
                {n2('1-9', <SearchField size="medium" placeholder="통합검색어 입력" width={w(5)} />)}
              </Row>
              <Actions n={mk(false)} k={['1-5', '1-6']} last={<Query />} style={{ alignSelf: 'flex-end' }} />
            </Row>
          </Stack>
        </Row>
      </Panel>
    );
    return (
      <States
        note="필수 조건이 2개 이상이고 한 줄에 들어가는 조회. 첫 줄에 필수 조건, 자주 쓰지 않는 선택 조건은 펼치기로 접어 둔다."
        items={[
          [
            '1. 접힌 상태 + 필수 미입력 오류 · 비어 있는 필수 select 아래 오류 문구, 위쪽 기준선 정렬',
            collapsed(
              (n) => (
                <>
                  {n('1-1', req('강남지사', '지사 선택'))}
                  {n('1-2', req(null, '매장 선택', '매장을 선택해 주세요.'))}
                </>
              ),
              true,
              ['1', '1-1', '1-2', '1-4', '1-5', '1-6'],
            ),
          ],
          ['2. 펼친 상태 + 필수 입력 완료 · 둘째 줄에 선택 조건, 액션은 우하단', expanded],
          ['3. 업무세션 값으로 진입(접힌 상태) · 진입과 함께 조회', collapsed(() => <>{req('강남지사', '지사 선택')}{req('강남역점', '매장 선택')}</>, false)],
          [
            '4. 접힌 상태 + 필수 미입력 오류(기간 포함) · 기간은 드롭다운 뒤 · 펼치기 앞, 비어 있는 필수 조건마다 오류 문구',
            collapsed(
              (n) => (
                <>
                  {req('강남지사', '지사 선택')}
                  {req(null, '매장 선택', '매장을 선택해 주세요.')}
                  {n('1-3', <DatePicker showCalendar={false} size="medium" mode="dateRange" importance="required" invalid showHelperText helperText="조회 기간을 입력해 주세요." />)}
                </>
              ),
              true,
              ['1-3'],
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
    // 디스크립션 번호: 1-1 지사 · 1-2 매장 · 1-3 상품 · 1-4 요금제 · 1-5 판매유형 선택란 · 1-6 계약번호 입력란 · 1-6-1 지우기 · 1-7 초기화 · 1-8 조회
    const panel = (sels: ReactNode[], field: ReactNode, num = false) => {
      const n = mk(num);
      return n(
        '1',
        <Panel>
          <Row gap={16} align="flex-start">
            <Title style={{ alignSelf: 'flex-start' }} />
            <Row gap={10} wrap align="flex-start" style={{ flex: '1 1 0', rowGap: tok('space-12') }}>
              {sels.map((s, i) => (
                <span key={i} style={{ display: 'contents' }}>
                  {n(`1-${i + 1}`, s)}
                </span>
              ))}
              {num ? <Pin wide marks={[['1-6-1', '[data-part="clearButton"]', 0]]}>{n('1-6', field)}</Pin> : n('1-6', field)}
            </Row>
            <Actions n={n} k={['1-7', '1-8']} last={<Query />} style={{ alignSelf: 'flex-end' }} />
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
                {p.open ? (
                  <Pin beside marks={optMarks('1-1', opts.length)}>
                    <Select size="medium" state="open" options={opts} defaultValue={kind} showScrollbar={false} />
                  </Pin>
                ) : (
                  n('1-1', <Select size="medium" state="selected" options={opts} defaultValue={kind} showScrollbar={false} />)
                )}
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
    // 2번 그림: 펼친 매장 목록의 옵션마다 1-2-1 ~ 1-2-4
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
            <div style={{ marginBottom: listRoom(4) }}>
              {panel(
                '강남지사',
                <Pin beside marks={optMarks('1-2', stores.length)}>
                  {store({ v: '역삼점', open: true })}
                </Pin>,
                false,
              )}
            </div>,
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
    // 디스크립션 번호: 1-1 자동완성 입력란 · 1-1-1~3 후보(2번 그림) · 1-2 값 표시란 · 1-3 검색 패널 열기 · 1-4 초기화 · 1-5 상세조회
    // · 필터 상태 줄: 1-6 적용 상태 칩 목록 · 1-6-n 칩 · 1-7 전체 해제(5번 그림) · 1-8 즉시 적용 선택란 · 1-9 즉시 적용 칩 목록 · 1-9-n 칩(6번 그림)
    const mod = (field: ReactNode, value: ReactNode, filter: ReactNode, p: { num?: boolean } = {}) => {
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
          {filter ? <FilterRow>{filter}</FilterRow> : null}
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
                <Pin beside marks={optMarks('1-1', 3, '[role="option"]')}>
                  {sf('갤럭시')}
                  <Candidates items={['갤럭시 S24', '갤럭시 Z플립6', '갤럭시 Z폴드6']} />
                </Pin>,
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
                <ChipList n="1-6">
                  <N n="1-6-1">
                    <Applied label="상품: 갤럭시 S24" name="상품" />
                  </N>
                  <N n="1-6-2">
                    <Applied label="주소: 서울시 강남구 외 2건" name="주소" />
                  </N>
                </ChipList>
                <N n="1-7">
                  <ClearAll />
                </N>
              </>,
            ),
          ],
          [
            '6. 즉시 적용 · 필터 상태 줄에 select → filterChip, 적용 상태 칩은 생략',
            mod(
              sf(),
              tf(),
              <>
                <N n="1-8">
                  <InstantSelect />
                </N>
                <ChipGroup items={['전체', '미확인', '확인']} n="1-9" />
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
    // 디스크립션 번호: 1-1 안내 콜아웃(9번 그림) · 1-2 검색어 · 1-3 기간 · 1-4 상태 선택란(2번 그림) · 1-4-n 옵션(5번 그림) · 1-5 초기화 · 1-6 상세조회
    // · 필터 상태 줄: 1-7 적용 상태 칩 목록 · 1-7-n 칩 · 1-8 전체 해제(7번 그림) · 1-9 즉시 적용 선택란 · 1-10 즉시 적용 칩 목록 · 1-10-n 칩(8번 그림)
    const mod = (ctrls: ReactNode, p: { callout?: boolean; filter?: ReactNode; num?: boolean; calloutNum?: boolean; error?: boolean } = {}) => {
      const n = mk(!!p.num);
      return n(
        '1',
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {p.callout ? <SubCallout n={p.calloutNum ? '1-1' : undefined} /> : null}
          <Row gap={16} wrap align={p.error ? 'flex-start' : 'center'} style={{ padding: subPad }}>
            <Row gap={12} align="flex-start" style={{ minWidth: 0 }}>
              {ctrls}
            </Row>
            <Actions n={n} k={['1-5', '1-6']} last={<Detail />} style={{ marginLeft: 'auto', alignSelf: 'flex-start' }} />
          </Row>
          {p.filter ? <FilterRow>{p.filter}</FilterRow> : null}
        </div>,
      );
    };
    return (
      <States
        note="컨텐트 유틸리티 상세검색(기본형). 대상 테이블 바로 위에 두며 바탕 패널 · 타이틀 없이 검색어 → 조건 순서, [상세조회]로 적용한다."
        items={[
          ['1. 검색어 + 기간(기본 예시) · 모두 빈 값', mod(<><N n="1-2">{sf()}</N><N n="1-3">{df()}</N></>, { num: true })],
          ['2. 검색어 + 기간 + 분류 · 기간 입력, 분류는 빈 값', mod(<>{sf()}{df({ from: '2026.10.01', to: '2026.10.31' })}<N n="1-4">{status()}</N></>)],
          ['3. 검색어 단독', mod(sf('이름∙번호 검색'))],
          ['4. 조건 단독', mod(status('전체'))],
          ['5. select 옵션 목록 펼침 · 목록은 select 레이어, 모듈 높이는 그대로', <div style={{ marginBottom: listRoom(4) }}>{mod(<>{sf()}<Pin beside marks={optMarks('1-4', 4)}>{status('처리중', true)}</Pin></>)}</div>],
          ['6. 기간 오류 · 입력란 아래 오류 문구, 버튼은 첫 줄 라인 유지', mod(<>{sf()}{df({ from: '2026.10.31', to: '2026.10.01', err: '시작일은 마감일보다 늦을 수 없습니다.' })}</>, { error: true })],
          [
            '7. 필터 적용 상태 · 적용한 조건마다 칩 + 전체 해제',
            mod(<>{sf()}{df({ from: '2026.10.01', to: '2026.10.31' })}{status('처리중')}</>, {
              filter: (
                <>
                  <ChipList n="1-7">
                    <N n="1-7-1">
                      <Applied label="등록일: 2026.10.01 - 2026.10.31" name="등록일" />
                    </N>
                    <N n="1-7-2">
                      <Applied label="상태: 처리중" name="상태" />
                    </N>
                  </ChipList>
                  <N n="1-8">
                    <ClearAll />
                  </N>
                </>
              ),
            }),
          ],
          [
            '8. 즉시 적용 · 필터 상태 줄에 select → filterChip, 적용 상태 칩은 생략',
            mod(<>{sf()}{df()}</>, {
              filter: (
                <>
                  <N n="1-9">
                    <InstantSelect />
                  </N>
                  <ChipGroup items={['전체', '미확인', '확인']} n="1-10" />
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
          {chips}
        </FilterRow>,
      );
    };
    return (
      <States
        note="입력 · 선택 즉시 대상 테이블 1개에 반영되는 상세검색(즉시 적용형). 각 컨트롤의 첫 선택지 '전체'가 해제 수단."
        items={[
          ['1. 기본 · select "전체 보기", filterChip "전체" 선택', row(<InstantSelect />, <ChipGroup items={['전체', '미확인', '확인']} n="1-2" />, true)],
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
    const first = (date: ReactNode, n: Num) => (
      <>
        {n('1-2', sel('유형 선택'))}
        <VLine />
        {n('1-3', sel('구분 선택'))}
        <VLine />
        {n('1-4', date)}
        <VLine />
        {n('1-5', <SearchField size="medium" placeholder="명칭 검색" width={w(3)} />)}
      </>
    );
    const toggle = (open: boolean) => (
      <div style={{ display: 'flex', alignItems: 'center', height: ctrlH, flexShrink: 0 }}>
        <Accordion type="text" size="fixed" title="상세 조건" listState={open ? 'expanded' : 'collapsed'} />
      </div>
    );
    // 디스크립션 번호: 1-1 안내 콜아웃(6번 그림) · 1-2 유형 · 1-3 구분 드롭다운 · 1-4 기간 · 1-5 검색어 · 1-6 상세 조건 · 1-7 초기화 · 1-8 상세조회
    // · 접힌 줄(2번 그림) 1-9 유형 멀티 선택란 · 1-10 상태 선택란 · 필터 상태 줄: 1-11 적용 상태 칩 목록 · 1-11-1 칩 · 1-12 전체 해제(4번 그림) · 1-13 즉시 적용 선택란 · 1-14 즉시 적용 칩 목록 · 1-14-n 칩(5번 그림)
    const mod = (p: { date?: ReactNode; open?: boolean; callout?: boolean; filter?: ReactNode; num?: boolean; openNum?: boolean; calloutNum?: boolean } = {}) => {
      const n = mk(!!p.num);
      const n2 = mk(!!p.openNum);
      const line1 = (
        <Row gap={16} align="flex-start" style={{ minWidth: 0 }}>
          <Row gap={10} align="flex-start" style={{ flexShrink: 0 }}>
            {first(p.date ?? df(), n)}
          </Row>
          {n('1-6', toggle(!!p.open))}
        </Row>
      );
      const actions = <Actions n={n} k={['1-7', '1-8']} last={<Detail />} style={{ marginLeft: 'auto', alignSelf: p.open ? 'flex-end' : 'flex-start' }} />;
      return n(
        '1',
        <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          {p.callout ? <SubCallout n={p.calloutNum ? '1-1' : undefined} /> : null}
          <div style={{ padding: subPad }}>
            {p.open ? (
              <Stack gap={12}>
                {line1}
                <Row gap={32} wrap>
                  <Row gap={10}>
                    {n2('1-9', sel('유형 선택', '개인', '개인 외 2'))}
                    {n2('1-10', sel('상태 선택'))}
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
          {p.filter ? <FilterRow>{p.filter}</FilterRow> : null}
        </div>,
      );
    };
    return (
      <States
        note="상세검색 다중 필터형. 자주 쓰는 조건은 첫 줄(4개 이하 · 사이마다 세로 구분선), 부가 조건은 [상세 조건]으로 접어 둔다. [상세조회]로 적용."
        items={[
          ['1. 접힘(기본) · 모든 조건 빈 값, 우측 끝에 초기화 → 상세조회', mod({ num: true })],
          ['2. 펼침 · 둘째 줄에 접힌 조건(멀티 셀렉트 "개인 외 2"), 버튼은 우하단', mod({ open: true, openNum: true })],
          ['3. 기간 오류 · 입력란 아래 오류 문구, 버튼은 컨트롤 본체 줄에 맞춤', mod({ date: df({ from: '2026.10.31', to: '2026.10.01', err: '시작일은 마감일보다 늦을 수 없습니다.' }) })],
          [
            '4. 필터 적용 상태 · 유형 멀티 셀렉트를 적용한 칩 + 전체 해제',
            mod({
              filter: (
                <>
                  <ChipList n="1-11">
                    <N n="1-11-1">
                      <Applied label="유형: 개인, 법인, 외국인" name="유형" />
                    </N>
                  </ChipList>
                  <N n="1-12">
                    <ClearAll />
                  </N>
                </>
              ),
            }),
          ],
          [
            '5. 즉시 적용 · 필터 상태 줄에 select → filterChip, 적용 상태 칩은 생략',
            mod({
              filter: (
                <>
                  <N n="1-13">
                    <InstantSelect />
                  </N>
                  <ChipGroup items={['전체', '미확인', '확인']} n="1-14" />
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
