// 등록 UI 패턴 미리보기 · 테이블 · 스테이터스 바 (DS 컴포넌트 + sbp/kit 틀)
import { Fragment } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import {
  Badge,
  Button,
  Checkbox,
  Divider,
  GridCell,
  GridHeader,
  GridNumber,
  GridRowHeader,
  GridText,
  Icon,
  LookupField,
  Pagination,
  Scrollbar,
  Select,
  TableCell,
  TableCellText,
  TableHeader,
  tok,
} from '../../../ds';
import type { GridCellProps } from '../../../ds';
import { Bar, Card, DataGrid, Grow, Mock, Row, Slot, Stack, Text } from '../kit';

const st = (label: string, tone: 'info' | 'neutral' | 'success') => <Badge type="basic" tone={tone} size="medium" emphasis="subtle" label={label} />;

// ---------- 표 조각 (GridHeader · GridCell · GridRowHeader를 CSS grid에 직접 배치) ----------

type Align = 'left' | 'center' | 'right';
type CellState = GridCellProps['state'];

/** 열 너비: size-40 배수 */
const W = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 남는 폭 */
const FR = 'minmax(0, 1fr)';

/** CSS grid 틀 (rows: 행마다 칸 배열) */
function Grid({ cols, head, rows, style }: { cols: string[]; head?: ReactNode[]; rows: ReactNode[][]; style?: CSSProperties }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: cols.join(' '), minWidth: 0, ...style }}>
      {head?.map((h, i) => <Fragment key={`h${i}`}>{h}</Fragment>)}
      {rows.map((r, ri) => (
        <Fragment key={ri}>
          {r.map((c, ci) => (
            <Fragment key={ci}>{c}</Fragment>
          ))}
        </Fragment>
      ))}
    </div>
  );
}

/** 머리글 (정렬 버튼은 sort일 때만) */
const H = (label: string, align: Align = 'left', sort = false, style?: CSSProperties) => (
  <GridHeader label={label} align={align} showSort={sort} showLeadingSpace={align === 'left'} showTrailingSpace={align === 'right'} width="100%" style={style} />
);

/** 글자 칸 */
const T = (v: ReactNode, o: { align?: Align; state?: CellState; strong?: boolean; style?: CSSProperties } = {}) => {
  const align = o.align ?? 'left';
  return (
    <GridCell align={align} state={o.state} showLeadingSpace={align === 'left'} showTrailingSpace={align === 'right'} width="100%" style={o.style}>
      {typeof v === 'string' ? <GridText text={v} align={align} emphasis={o.strong ? 'strong' : 'default'} /> : v}
    </GridCell>
  );
};

/** 숫자 칸 (오른쪽 정렬 · 음수는 trend negative) */
const N = (v: string, o: { state?: CellState; strong?: boolean; trend?: 'none' | 'negative' | 'positive' } = {}) => (
  <GridCell align="right" state={o.state} showTrailingSpace width="100%">
    <GridNumber value={v} emphasis={o.strong ? 'strong' : 'default'} trend={o.trend ?? (v.startsWith('-') ? 'negative' : 'none')} />
  </GridCell>
);

/** 빈 칸 */
const E = (state?: CellState) => T(<GridText text="" />, { state });

/** 스테이터스 바 우측 전체보기 (아이콘 버튼 OutlinedFullscreen) */
const FullView = () => <Button type="icon" appearance="base" size="medium" icon="line/fullscreen" label="전체보기" />;

/** 강조 숫자 (브랜드 글자색) */
const Em = ({ children }: { children: ReactNode }) => (
  <Text size={14} weight={600} tone="brand">
    {children}
  </Text>
);

/** 표 아래 스테이터스 바 (높이 56 · 좌우 24) */
const StatusBar = ({ children }: { children: ReactNode }) => (
  <Bar style={{ minHeight: tok('size-56'), boxSizing: 'border-box', padding: `${tok('space-12')} ${tok('space-24')}` }}>{children}</Bar>
);

/** 드래그 손잡이 (DS 아이콘에 grip-vertical이 없어 점 2 × 3을 토큰으로 그린다) */
const Grip = ({ lifted }: { lifted?: boolean }) => (
  <span
    role="button"
    tabIndex={0}
    aria-label="끌어서 순서 변경"
    title="끌어서 순서 변경"
    style={{
      display: 'grid',
      gridTemplateColumns: `${tok('size-dot-small')} ${tok('size-dot-small')}`,
      gap: `${tok('space-4')} ${tok('space-4')}`,
      padding: tok('space-6'),
      borderRadius: tok('radius-6'),
      cursor: lifted ? 'grabbing' : 'grab',
      background: lifted ? tok('color-bg-neutral-muted') : undefined,
    }}
  >
    {Array.from({ length: 6 }, (_, i) => (
      <span key={i} style={{ width: tok('size-dot-small'), height: tok('size-dot-small'), borderRadius: tok('radius-full'), background: tok(lifted ? 'color-fg-brand-strong-default' : 'color-fg-neutral-muted-default') }} />
    ))}
  </span>
);

/** 고정 열 오른쪽 경계선 */
const pinEdge = `inset calc(${tok('border-width-1')} * -1) 0 0 ${tok('color-border-neutral-muted')}`;
const pinned: CSSProperties = { position: 'sticky', left: 0, zIndex: 1, boxShadow: pinEdge };

export const table: Record<string, FC> = {
  table_basic: () => (
    <Mock note="일반 목록 · 게시판 그리드. 모든 헤더 = GridHeader, 본문 = GridCell. 정렬 · 페이지 이동으로 좁혀 본다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <DataGrid
          cols={[{ label: '번호', sort: true, w: tok('size-72') }, { label: '상품명', sort: true }, { label: '상태' }, { label: '금액(원)', sort: true, align: 'right' }, { label: '등록일', sort: true }]}
          rows={[
            ['1024', '5G 프리미엄', st('운영중', 'info'), '#59,000', '2026.09.01'],
            ['1023', '5G 스탠다드', st('운영중', 'info'), '#45,000', '2026.08.21'],
            ['1022', '인터넷 500M', st('대기', 'neutral'), '#33,000', '2026.08.14'],
            ['1021', '로밍 패스', st('신설', 'success'), '#11,000', '2026.08.02'],
          ]}
        />
      </Card>
    </Mock>
  ),
  statusbar_paging: () => (
    <Mock note="일반 테이블 하단 스테이터스 바. 건수 · 페이지 이동 · 목록 개수. 테이블 바로 아래에 한 박스처럼 붙는다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Slot h="medium" style={{ border: 0, borderRadius: 0 }}>table_basic</Slot>
        <Bar>
          <Text size={14} tone="muted">
            총 <b>128</b>건 · 10개씩
          </Text>
          <Grow />
          <Pagination total={4} defaultPage={1} />
          <Grow />
          <Button type="text" appearance="base" size="small" label="관련 업무" showTrailingIcon trailingIcon="line/chevron-down" />
        </Bar>
      </Card>
    </Mock>
  ),

  table_big: () => {
    const rows = [
      ['홍길동', '010-1111-2222', '5G 프리미엄', '정상', '24', '59,000', '2026.07.01', '김담당'],
      ['이영희', '010-3333-4444', '5G 스탠다드', '정상', '12', '45,000', '2026.06.18', '박담당'],
    ];
    return (
      <Mock maxWidth={W(17)} note="열이 많아 좌우 스크롤이 필요한 빅테이블. 핵심 열(고객명)을 왼쪽에 고정하고 나머지를 가로 스크롤.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto', scrollbarWidth: 'none' }}>
            <Grid
              cols={[W(3), W(3.5), W(3.5), W(2.5), W(2), W(2.5), W(3), W(2.5)]}
              style={{ width: 'max-content' }}
              head={[
                H('고객명', 'left', false, { ...pinned, zIndex: 2 }),
                H('회선번호'),
                H('상품'),
                H('상태'),
                H('약정', 'right'),
                H('월정액', 'right'),
                H('개통일'),
                H('담당자'),
              ]}
              rows={rows.map(([name, tel, prod, s, term, fee, date, who]) => [
                T(name, { style: pinned }),
                T(tel),
                T(prod),
                T(st(s, 'info')),
                N(term),
                N(fee),
                T(date),
                T(who),
              ])}
            />
          </div>
          <Row justify="flex-end" style={{ padding: `${tok('space-2')} ${tok('space-4')}` }}>
            <Scrollbar direction="horizontal" size="medium" length="100%" thumbRatio={70} position={0} />
          </Row>
        </Card>
      </Mock>
    );
  },

  table_form_drag: () => {
    const cols = [W(1.25), W(1.5), FR, W(1.5)];
    const row = (no: string, label: string, on: boolean, lifted?: boolean) => {
      const state: CellState = lifted ? 'hover' : 'default';
      return (
        <div
          key={no}
          style={{ display: 'grid', gridTemplateColumns: cols.join(' '), position: 'relative', zIndex: lifted ? 1 : undefined, boxShadow: lifted ? tok('shadow-medium') : undefined }}
        >
          <GridCell align="center" state={state} showLeadingSpace width="100%">
            <Grip lifted={lifted} />
          </GridCell>
          {T(no, { align: 'center', state })}
          {T(label, { state })}
          <GridCell align="center" state={state} width="100%">
            <Checkbox size="medium" showLabel={false} selection={on ? 'checked' : 'unchecked'} aria-label={`${label} 표시`} />
          </GridCell>
        </div>
      );
    };
    return (
      <Mock note="행 순서를 드래그로 정하면서 값을 받는 폼 안 순서 편집 테이블.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: cols.join(' ') }}>
            {H('', 'center')}
            {H('순서', 'center')}
            {H('노출 항목')}
            {H('표시', 'center')}
          </div>
          {row('1', '대표 이미지', true)}
          {row('2', '상품 설명 (이동 중)', true, true)}
          {row('3', '약관 동의', false)}
        </Card>
      </Mock>
    );
  },

  table_form_expand: () => (
    <Mock note="행을 펼쳐 해당 행의 상세 입력을 그 자리에서 받는 폼 안 확장 테이블.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Grid
          cols={[FR, W(3), W(3.5)]}
          head={[H('상품'), H('상태'), H('금액(원)', 'right')]}
          rows={[
            [<GridRowHeader type="tree" depth="1" expanded label="5G 프리미엄" count="" state="selected" width="100%" />, T(st('운영중', 'info'), { state: 'selected' }), N('59,000', { state: 'selected' })],
            [
              <div
                style={{
                  gridColumn: '1 / -1',
                  display: 'grid',
                  gridTemplateColumns: `${FR} ${FR}`,
                  gap: tok('space-12'),
                  padding: `${tok('space-14')} ${tok('space-16')}`,
                  background: tok('color-bg-neutral-faint'),
                  borderBottom: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`,
                }}
              >
                <Select size="medium" showLabel label="데이터 옵션" options={['기본 제공', '추가 5GB', '무제한']} defaultValue="기본 제공" width="100%" />
                <Select size="medium" showLabel label="부가 할인" options={['선택안함', '가족결합', '장기고객']} defaultValue="선택안함" width="100%" />
              </div>,
            ],
            [<GridRowHeader type="tree" depth="1" label="5G 스탠다드" count="" width="100%" />, T(st('운영중', 'info')), N('45,000')],
          ]}
        />
      </Card>
    </Mock>
  ),

  table_form_inline: () => {
    const sel = (opts: string[], v: string) => <Select size="small" options={opts} defaultValue={v} width="100%" />;
    const del = <Button type="iconPlain" appearance="base" size="small" icon="line/delete" label="행 삭제" />;
    return (
      <Mock note="폼 안 입력 테이블. 셀이 입력 상자(select·textField). 저장 버튼 없이 레이아웃 CTA로 함께 확정, 셀 오류는 인라인 표시.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Grid
            cols={[FR, FR, FR, W(3), W(1.25)]}
            head={[H('회선번호'), H('결합 역할'), H('할인'), H('월 할인액', 'right'), H('', 'center')]}
            rows={[
              [
                T(<LookupField size="small" defaultValue="010-1111-0002" width="100%" />),
                T(sel(['대표회선', '일반'], '대표회선')),
                T(sel(['-', '가족결합'], '가족결합')),
                N('-11,000', { trend: 'none' }),
                T(del, { align: 'center' }),
              ],
              [
                T(<LookupField size="small" invalid placeholder="선택" width="100%" />),
                T(sel(['대표회선', '일반'], '일반')),
                T(sel(['-', '가족결합'], '-')),
                N('0'),
                T(del, { align: 'center' }),
              ],
            ]}
          />
          <Bar top={false} pad={8}>
            <Button type="text" appearance="accent" label="행 추가" showLeadingIcon leadingIcon="line/plus" />
          </Bar>
        </Card>
      </Mock>
    );
  },

  table_multi_select: () => (
    <Mock note="여러 행을 체크박스로 골라 한꺼번에 처리. 선택 집계·선택 묶음 액션을 액션 영역과 연동한다.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <DataGrid
          select
          selected={[0, 1, 3]}
          cols={[{ label: '항목' }, { label: '구분' }, { label: '수량', align: 'right' }, { label: '금액(원)', align: 'right' }]}
          rows={[
            ['항목 06', 'A2', '#120', '#212,000'],
            ['항목 14', 'A2', '#86', '#184,000'],
            ['항목 10', 'A3', '#54', '#120,000'],
            ['항목 02', 'A4', '#98', '#240,000'],
          ]}
        />
        <Bar top={false}>
          <Text size={14}>
            <Em>8건</Em> 선택됨
          </Text>
          <Button type="text" appearance="base" label="선택 해제" />
          <Grow />
          <Text size={14} tone="muted">
            선택 합계 <Text size={14} weight={600}>636,000원</Text>
          </Text>
          <Button type="square" appearance="danger" size="small" label="선택 삭제" showLeadingIcon leadingIcon="line/delete" />
        </Bar>
      </Card>
    </Mock>
  ),

  table_pivot: () => {
    const sum = (v: string[], state?: CellState, strongLast?: boolean) => v.map((x, i) => N(x, { state, strong: strongLast && i === v.length - 1 }));
    const leaf = (label: string, v: string[]) => [
      <GridRowHeader type="leaf" depth="1" width="100%">
        <GridText text={label} />
      </GridRowHeader>,
      ...sum(v, undefined, true),
    ];
    return (
      <Mock note="피벗형. 총계 → 그룹 소계(그리드셀대표) → leaf의 3계층. 그룹 접기/펼치기, 축 전환, 고정 헤더·총계.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Grid
            cols={[FR, FR, FR, FR, FR]}
            head={[H('그룹 기준 / 항목'), H('지표 1', 'right'), H('지표 2', 'right'), H('지표 3', 'right'), H('합계', 'right', true)]}
            rows={[
              [<GridRowHeader type="total" label="총계" showSecondLabel={false} width="100%" />, ...['1,284,500', '862,300', '+42,180', '2,146,800'].map((v) => <GridCell type="total" value={v} showTrailingSpace width="100%" />)],
              [<GridRowHeader type="tree" depth="1" expanded label="A2" count="" state="selected" width="100%" />, ...sum(['412,600', '286,400', '+18,420', '699,000'], 'selected')],
              leaf('항목 14', ['180,200', '120,400', '+9,120', '300,600']),
              leaf('항목 06', ['120,500', '86,300', '+5,400', '206,800']),
              leaf('항목 10', ['62,900', '45,200', '-125', '108,100']),
              [<GridRowHeader type="tree" depth="1" label="A3" count="" width="100%" />, ...sum(['356,200', '241,800', '+12,960', '598,000'])],
              [<GridRowHeader type="tree" depth="1" label="A4" count="" width="100%" />, ...sum(['298,400', '198,600', '-3,240', '497,000'])],
            ]}
          />
        </Card>
      </Mock>
    );
  },

  table_sum: () => {
    const rows = [
      ['항목 06', '812', '24,860,000', '+6.2%', '26.0%'],
      ['항목 14', '745', '22,540,000', '+8.1%', '23.6%'],
      ['항목 05', '631', '19,320,000', '-1.4%', '20.2%'],
      ['항목 13', '528', '16,410,000', '+0.5%', '17.2%'],
      ['항목 01', '442', '12,498,000', '+2.3%', '13.0%'],
    ];
    return (
      <Mock note="합계통계형. 개별 항목 + 하단 고정 집계 상태바(평균·총계). 정렬·필터해도 전량/부분집합 기준 집계 유지.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Grid
            cols={[FR, FR, FR, FR, FR]}
            head={[H('항목명'), H('수량', 'right', true), H('금액', 'right', true), H('증감률', 'right', true), H('구성비', 'right', true)]}
            rows={[
              ...rows.map(([name, ...v]) => [T(name), ...v.map((x) => N(x))]),
              [
                <GridRowHeader type="average" size="large" label="평균" showTopDivider width="100%" />,
                ...['632', '19,125,600', '+3.9%', '20.0%'].map((v) => <GridCell type="average" size="large" value={v} showTopDivider showTrailingSpace width="100%" />),
              ],
              [
                <GridRowHeader type="total" size="large" label="총계" secondLabel="유형 A · 5개 항목" width="100%" />,
                ...['3,158', '95,628,000', '+5.8%', '100.0%'].map((v) => <GridCell type="total" size="large" value={v} showTrailingSpace width="100%" />),
              ],
            ]}
          />
        </Card>
      </Mock>
    );
  },

  table_tree: () => {
    const group = (depth: '1' | '2', label: string, count: string, expanded: boolean, people: string, budget: string) => {
      const s: CellState = expanded ? 'selected' : 'default';
      return [<GridRowHeader type="tree" depth={depth} expanded={expanded} label={label} count={count} state={s} width="100%" />, E(s), E(s), N(people, { state: s, strong: true }), E(s), E(s), N(budget, { state: s, strong: true })];
    };
    const leaf = (label: string, code: string, lead: string, people: string, budget: string) => [
      <GridRowHeader type="leaf" depth="3" width="100%">
        <GridText text={label} />
      </GridRowHeader>,
      T(code),
      T(lead),
      N(people),
      T(st('운영중', 'info'), { align: 'center' }),
      T('0000.00.00'),
      N(budget),
    ];
    return (
      <Mock note="트리형. 상위·하위 계층(최대 3레벨), 그리드셀대표 행에 하위 합계·개수. 뎁스 들여쓰기·접기/펼치기.">
        <Card pad={0} style={{ overflow: 'hidden' }}>
          <Grid
            cols={[W(5), W(3.25), W(2), W(2.75), W(2.25), W(2.75), FR]}
            head={[H('조직', 'left', true), H('팀코드'), H('팀장'), H('구성원수', 'right', true), H('상태', 'center'), H('개설일'), H('예산(원)', 'right')]}
            rows={[
              group('1', '영업본부', '(9)', true, '142', '820,000,000'),
              group('2', '수도권지사', '(2)', true, '48', '280,000,000'),
              leaf('수도권1팀', 'TEAM-0001', '김영업', '26', '150,000,000'),
              leaf('수도권2팀', 'TEAM-0002', '이영업', '22', '130,000,000'),
              group('2', '중부지사', '(3)', false, '58', '300,000,000'),
              group('1', '기술본부', '(9)', false, '96', '540,000,000'),
            ]}
          />
        </Card>
      </Mock>
    );
  },

  table_vertical: () => {
    const rows: { label: string; v: string | string[]; req?: boolean; info?: boolean }[] = [
      { label: '법인/기관명', v: '주식회사 넥스트', req: true },
      { label: '계약번호', v: '2026-001234' },
      { label: '상품명', v: '5G 프리미엄' },
      { label: '가입일', v: '2026.10.20' },
      { label: '부가서비스', v: ['데이터 추가 5GB', '해외 로밍'], info: true },
    ];
    return (
      <Mock note="항목명(머리 칸)-값(내용 칸)을 한 줄씩 짝지어 세로로 나열하는 폼형 상세 정보 표. 머리 칸은 공통 폭.">
        <div style={{ display: 'grid', gridTemplateColumns: `max-content ${FR}` }}>
          {rows.map((r, i) => (
            <Fragment key={r.label}>
              <TableHeader label={r.label} showSecondLabel={false} showRequired={!!r.req} showInfo={!!r.info} showTopDivider={i === 0} width="100%" />
              <TableCell showTopDivider={i === 0} width="100%">
                {Array.isArray(r.v) ? (
                  <Stack gap={4}>
                    {r.v.map((x) => (
                      <TableCellText key={x} type="bullet" text={x} style={{ width: 'auto' }} />
                    ))}
                  </Stack>
                ) : (
                  <TableCellText text={r.v} style={{ width: 'auto' }} />
                )}
              </TableCell>
            </Fragment>
          ))}
        </div>
      </Mock>
    );
  },

  statusbar_pivot: () => (
    <Mock note="피벗형 전용. 전체 펼치기·접기, 요약 카운트, 전체보기. 페이지네이션 없음.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Slot h="medium" style={{ border: 0, borderRadius: 0 }}>table_pivot</Slot>
        <StatusBar>
          <Button type="text" appearance="base" label="전체 펼치기" />
          <Text size={14} tone="faint">·</Text>
          <Button type="text" appearance="base" label="전체 접기" state="disabled" />
          <Divider direction="vertical" length={tok('size-16')} />
          <Text size={14} weight={500}>
            그룹 <Em>4</Em> · 항목 <Em>128</Em>
          </Text>
          <Grow />
          <FullView />
        </StatusBar>
      </Card>
    </Mock>
  ),

  statusbar_scroll: () => (
    <Mock note="스크롤 로드형 스테이터스 바. 페이지네이션 대신 로딩 인디케이터와 누적 건수를 표시.">
      <Card pad={0} style={{ overflow: 'hidden' }}>
        <Slot h="medium" style={{ border: 0, borderRadius: 0 }}>무한 스크롤 목록</Slot>
        <StatusBar>
          <Row gap={8} style={{ flex: '1 1 0' }}>
            <Text size={14} weight={500}>
              총 1,284건 중 <Em>60</Em>건 표시
            </Text>
          </Row>
          <Row gap={6}>
            <Icon name="line/retry" size={tok('size-icon-small')} color={tok('color-fg-neutral-faint')} />
            <Text size={14} tone="faint">
              불러오는 중…
            </Text>
          </Row>
          <Row justify="flex-end" style={{ flex: '1 1 0' }}>
            <FullView />
          </Row>
        </StatusBar>
      </Card>
    </Mock>
  ),

  statusbar_tree: () => (
    <Mock note="트리형 전용. 좌측 펼침 레벨 선택·총 건수, 중앙 스크롤 로드, 우측 전체보기.">
      <Card pad={0} style={{ overflow: 'visible' }}>
        <Slot h="medium" style={{ border: 0, borderRadius: `${tok('radius-8')} ${tok('radius-8')} 0 0` }}>table_tree</Slot>
        <StatusBar>
          <Row gap={12} style={{ flex: '1 1 0' }}>
            <Text size={14} tone="muted">
              펼침 레벨
            </Text>
            <Select size="medium" state="selected" options={['1단계', '2단계', '전체']} defaultValue="2단계" width={W(3)} />
            <Text size={14} weight={500}>
              총 <Em>27</Em>건
            </Text>
          </Row>
          <Text size={14} tone="faint">
            아래로 스크롤하면 이어서 불러옵니다
          </Text>
          <Row justify="flex-end" style={{ flex: '1 1 0' }}>
            <FullView />
          </Row>
        </StatusBar>
      </Card>
    </Mock>
  ),
};
