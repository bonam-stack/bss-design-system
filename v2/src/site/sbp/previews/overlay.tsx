// 등록 UI 패턴 미리보기 · 폼 · 탭 · 팝업 · 사이드 패널 · 피드백 (DS 컴포넌트 + sbp/kit 틀)
import type { FC, ReactNode } from 'react';
import { Alert, Badge, Button, Callout, Checkbox, DatePicker, Dialog, Modal, SearchField, Select, SidePanel, Snackbar, Tabs, TextArea, TextField, Toast, font, tok } from '../../../ds';
import { Bar, Card, DataItem, Grow, Mock, Row, Slot, Stack, Stage, Text } from '../kit';
import { useVars } from '../vars';
import type { VarDefs } from '../vars';

/** 예시 위 캡션 한 줄 */
const Cap = ({ children }: { children: ReactNode }) => (
  <Text size={12} style={font('label', 12, 600)} tone="muted">
    {children}
  </Text>
);

/** 사이드 패널이 붙는 기준 화면 자리 (딤 없음 · 옅은 바탕 오른쪽 끝) */
const PanelStage = ({ children }: { children: ReactNode }) => (
  <Card tone="faint" pad={14} style={{ display: 'flex', justifyContent: 'flex-end', border: 0 }}>
    {children}
  </Card>
);

/** 사이드 패널 본문 여백 (content 슬롯은 여백 없음) */
const PanelBody = ({ children, gap = 12 }: { children: ReactNode; gap?: 8 | 12 | 16 }) => (
  <Stack gap={gap} style={{ padding: `${tok('space-4')} ${tok('side-panel-header-space-padding-x')} ${tok('space-16')}` }}>
    {children}
  </Stack>
);

/** 카드 폭 (원본 약 420) */
const CARD_W = `calc(${tok('size-360')} + ${tok('size-64')})`;
/** 결합 역할 선택 칸 폭 */
const ROLE_W = `calc(${tok('size-64')} * 2)`;

const tabs = (labels: string[]) => labels.map((label, i) => ({ value: String(i), label }));

export const overlay: Record<string, FC> = {
  form_input: () => {
    const st = useVars()('입력 상태');
    const err = st === '필수 미입력 오류';
    const busy = st === '제출 중';
    return (
      <Mock note="단순형: 카드 헤더(제목+처리버튼) → 한 열 입력 본문(모든 컨트롤 전체 폭) → 하단 스테이터스 바. 그룹형은 폼 그룹·그룹 바로가기로 확장.">
        <Card pad={0} style={{ maxWidth: CARD_W, width: '100%' }}>
          <Bar top={false} bottom>
            <Text size={16} style={font('label', 16, 600)}>
              발급 정보 입력
            </Text>
            <Grow />
            <Button appearance="primary" size="medium" label="송신" disabled={busy} />
          </Bar>
          <Stack gap={16} style={{ padding: tok('space-16') }}>
            <TextField label="신청자명" showLabel importance="required" showRequired defaultValue={err ? '' : '홍길동'} placeholder="신청자명 입력" invalid={err} helperText="신청자명을 입력해 주세요." showHelperText={err} disabled={busy} width="100%" />
            <Select label="증빙자료 유형" showLabel importance="required" showRequired options={['사업자등록증', '법인등기부등본', '신분증 사본']} defaultValue="사업자등록증" disabled={busy} width="100%" />
            <DatePicker label="발급일" showLabel importance="required" showCalendar={false} disabled={busy} width="100%" />
          </Stack>
          <Bar pad={10}>
            <Text size={12} tone="muted">
              담당자 연락처
            </Text>
            <Text size={12} style={font('label', 12, 600)}>
              010-1234-5678
            </Text>
          </Bar>
        </Card>
      </Mock>
    );
  },

  form_input_transfer: () => {
    const side = (head: string, body: ReactNode) => (
      <Card pad={0} style={{ flex: '1 1 0' }}>
        <Bar top={false} bottom pad={10} style={{ background: tok('color-bg-neutral-faint') }}>
          <Text size={12} style={font('label', 12, 600)} tone="muted">
            {head}
          </Text>
        </Bar>
        <Stack gap={4} style={{ padding: tok('space-8') }}>
          {body}
        </Stack>
      </Card>
    );
    const line = (children: ReactNode) => <Row style={{ padding: `${tok('space-6')} ${tok('space-8')}`, minHeight: tok('size-36') }}>{children}</Row>;
    const v = useVars();
    const picked = v('담는 쪽 선택') === '있음';
    const empty = v('담기는 쪽') === '0건';
    return (
      <Mock note="담는 쪽 → 옮기기(›담기 / ‹빼기) → 담기는 쪽. ‘담고 입력’형은 담긴 항목마다 입력 칸(결합 역할 등)을 둔다.">
        <Row gap={12} align="stretch">
          {side(
            '보유 회선 5건',
            <>
              {line(<Checkbox size="medium" selection="unchecked" label="010-1111-0001" showLabel />)}
              {line(<Checkbox size="medium" selection={picked ? 'checked' : 'unchecked'} label="010-1111-0002" showLabel />)}
              {empty ? line(<Checkbox size="medium" selection="unchecked" label="010-1111-0003" showLabel />) : line(<Checkbox size="medium" selection="unchecked" label="010-1111-0003 (담김)" showLabel disabled />)}
            </>,
          )}
          <Stack gap={8} style={{ justifyContent: 'center' }}>
            <Button type="icon" appearance="secondary" size="medium" icon="line/chevron-right" label="담기" disabled={!picked} />
            <Button type="icon" appearance="secondary" size="medium" icon="line/chevron-left" label="빼기" disabled={empty} />
          </Stack>
          {side(
            empty ? '결합 회선 0건' : '결합 회선 2건',
            empty ? (
              <Row justify="center" style={{ padding: tok('space-16') }}>
                <Text size={14} tone="muted">
                  왼쪽 목록에서 항목을 골라 담아 주세요.
                </Text>
              </Row>
            ) : (
              <>
                {line(
                  <>
                    <Text size={14}>010-1111-0003</Text>
                    <Grow />
                    <Select size="small" options={['대표회선', '일반']} defaultValue="대표회선" width={ROLE_W} minWidth={0} />
                  </>,
                )}
                {line(
                  <>
                    <Text size={14}>010-1111-0005</Text>
                    <Grow />
                    <Select size="small" options={['대표회선', '일반']} defaultValue="일반" width={ROLE_W} minWidth={0} />
                  </>,
                )}
              </>
            ),
          )}
        </Row>
      </Mock>
    );
  },

  form_preview: () => {
    const r = useVars()('미충족');
    const done = r === '접수 완료';
    const ok = r === '0건';
    return (
      <Mock note="입력 결과·요약·미충족 확인 모듈. 처리 결과형 / 실시간 프리뷰형 두 변형. 미충족 항목 클릭 시 해당 입력 필드로 이동.">
        <Card pad={0} style={{ maxWidth: CARD_W, width: '100%' }}>
          <Bar top={false} bottom>
            <Text size={16} style={font('label', 16, 600)}>
              신청 요약
            </Text>
            {done ? <Badge type="basic" tone="success" label="접수 완료" /> : <Badge type="basic" tone={ok ? 'success' : 'attention'} label={ok ? '제출 가능' : '미충족 2건'} />}
          </Bar>
          <Stack gap={12} style={{ padding: tok('space-16') }}>
            {done ? <Callout tone="success" title="접수가 완료되었습니다." showDescription={false} showClose={false} /> : null}
            <Row justify="space-between">
              <Text size={14} tone="muted">
                월 예상 요금
              </Text>
              <Text size={16} style={font('label', 16, 600)}>
                59,000원
              </Text>
            </Row>
            <DataItem k="요금제" v="5G 프리미엄" />
            <DataItem k="약정" v="24개월" />
            {done ? null : (
              <Stack gap={6} style={{ borderTop: `${tok('border-width-1')} dashed ${tok('color-border-neutral-muted')}`, paddingTop: tok('space-10') }}>
                <Text size={12} tone="faint">
                  제출 전 확인
                </Text>
                {ok ? (
                  <Text size={14} tone="muted">
                    필수 항목을 모두 입력했습니다.
                  </Text>
                ) : (
                  <Callout tone="danger" title="생년월일 · 요금제 선택 미입력" showDescription={false} showClose={false} />
                )}
              </Stack>
            )}
          </Stack>
          {done ? null : (
            <Bar>
              <Grow />
              <Button appearance="secondary" size="large" label="임시저장" />
              <Button appearance="primary" size="large" label="제출" disabled={!ok} />
            </Bar>
          )}
        </Card>
      </Mock>
    );
  },

  tab_anchor: () => (
    <Mock note="폼 그룹 바로가기(앵커 내비게이션). 항목을 누르면 본문의 해당 그룹 위치로 스크롤, 스크롤 시 선택 항목 자동 변경.">
      <div style={{ borderBottom: `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}` }}>
        <Tabs type="anchor" size="small" items={tabs(['고객 정보', '상품/요금제', '부가서비스', '결제/청구', '약정/동의'])} defaultValue="0" />
      </div>
    </Mock>
  ),

  tab_content: () => (
    <Mock note="컨텐트 안에서 성격이 다른 묶음을 전환하는 탭. 탭 아래 영역만 바뀐다(건수 배지 포함).">
      <Stack gap={12}>
        <Tabs
          type="underline"
          size="medium"
          showCount
          items={[
            { value: 'all', label: '전체', count: 128 },
            { value: 'mobile', label: '모바일', count: 64 },
            { value: 'net', label: '인터넷', count: 32 },
            { value: 'roam', label: '로밍', count: 20 },
          ]}
          defaultValue="all"
        />
        <Slot h="medium">선택한 탭의 컨텐트 묶음</Slot>
      </Stack>
    </Mock>
  ),

  tab_page: () => {
    const v = useVars();
    const badge = v('탭 배지') === '건수';
    const zero = v('선택 탭 결과') === '0건';
    return (
      <Mock note="화면(페이지) 단위 전환 탭. 페이지 타이틀 아래, 컨텐트 영역 위에 둔다.">
        <Tabs
          type="underline"
          size="large"
          showCount={badge}
          items={[
            { value: '0', label: '조회', count: zero ? 0 : 12 },
            { value: '1', label: '신청 내역', count: 3 },
            { value: '2', label: '변경 이력', count: 0 },
          ]}
          defaultValue="0"
        />
        <Slot h="medium">{zero ? '조회 결과가 없습니다.' : '선택한 탭의 컨텐트 모듈'}</Slot>
      </Mock>
    );
  },

  popup_full: () => {
    const review = useVars()('구성') === '대용량 목록 검토';
    return (
      <Mock note="화면의 90% 이상을 쓰는 전체 화면 팝업. 넓은 공간이 필요한 검토·처리(대용량 목록·리포트·일괄 처리).">
        <Stage style={{ padding: tok('space-16') }}>
          <Modal
            size="large"
            title={review ? '대량 목록 검토' : '대량 목록 일괄 처리'}
            style={{ width: '100%' }}
            content={<Slot h="large">Contents Area (전체 화면 팝업 — 대용량 목록·리포트·일괄 처리)</Slot>}
            trailingActions={
              review ? (
                <Button appearance="base" size="xlarge" label="닫기" />
              ) : (
                <>
                  <Button appearance="base" size="xlarge" label="닫기" />
                  <Button appearance="primary" size="xlarge" label="적용" />
                </>
              )
            }
          />
        </Stage>
      </Mock>
    );
  },

  sidepanel_basic: () => {
    const v = useVars();
    const mode = v('패널 상태');
    const view = mode === '조회';
    const blank = v('필수 항목') === '비어 있음' && !view;
    const main: Record<string, ReactNode> = {
      편집: <Button appearance="primary" size="xlarge" label="저장" disabled={blank} style={{ flex: 1 }} />,
      신규: <Button appearance="primary" size="xlarge" label="등록" disabled={blank} style={{ flex: 1 }} />,
      삭제: <Button appearance="danger" size="xlarge" label="삭제" style={{ flex: 1 }} />,
    };
    return (
      <Mock note="맥락을 유지한 채(딤 없음) 기준 화면 오른쪽에 붙어 이어서 편집하는 사이드 패널.">
        <PanelStage>
          <SidePanel
            title="상세 편집"
            showBadge
            badgeLabel={mode}
            style={{ height: 'auto' }}
            content={
              <PanelBody>
                {view ? (
                  <>
                    <DataItem k="상태" v="운영중" dir="column" />
                    <DataItem k="메모" v="특이사항 없음" dir="column" />
                  </>
                ) : (
                  <>
                    <Select label="상태" showLabel importance="required" showRequired options={['운영중', '대기', '중지']} defaultValue={blank ? '' : '운영중'} placeholder="선택" disabled={mode === '삭제'} width="100%" />
                    <TextArea label="메모" showLabel placeholder="특이사항 입력" disabled={mode === '삭제'} width="100%" />
                  </>
                )}
              </PanelBody>
            }
            actions={
              view ? (
                <Button appearance="base" size="xlarge" label="닫기" style={{ flex: 1 }} />
              ) : (
                <>
                  <Button appearance="base" size="xlarge" label="취소" style={{ flex: 1 }} />
                  {main[mode]}
                </>
              )
            }
          />
        </PanelStage>
      </Mock>
    );
  },

  sidepanel_search: () => {
    const item = (label: string, on?: boolean) => (
      <div
        key={label}
        style={{
          padding: `${tok('space-8')} ${tok('space-10')}`,
          borderRadius: tok('radius-6'),
          background: on ? tok('color-bg-brand-faint-default') : undefined,
        }}
      >
        <Text size={14} weight={on ? 500 : 400} tone={on ? 'brand' : 'strong'}>
          {label}
        </Text>
      </div>
    );
    const r = useVars()('대상 선택');
    const none = r === '조회 결과 0건';
    const picked = r === '선택함';
    return (
      <Mock note="검색·뎁스 선택으로 값을 찾아 폼 필드에 담는 사이드 패널(저장은 필드에 담기만, 실제 저장은 레이아웃 CTA).">
        <PanelStage>
          <SidePanel
            title="요금제 선택"
            style={{ height: 'auto' }}
            content={
              <PanelBody gap={8}>
                <SearchField placeholder="검색" defaultValue={none ? '6G' : undefined} width="100%" />
                {none ? (
                  <Row justify="center" style={{ padding: tok('space-16') }}>
                    <Text size={14} tone="muted">
                      검색 결과가 없습니다.
                    </Text>
                  </Row>
                ) : (
                  <Stack gap={2}>
                    {item('5G 프리미엄 · 월 59,000원', picked)}
                    {item('5G 스탠다드 · 월 45,000원')}
                    {item('5G 라이트 · 월 33,000원')}
                  </Stack>
                )}
              </PanelBody>
            }
            actions={<Button appearance="primary" size="xlarge" label="저장" disabled={!picked} style={{ flex: 1 }} />}
          />
        </PanelStage>
      </Mock>
    );
  },

  alert: () => (
    <Mock note="결정 없이 인지만 시키는 정보 Alert. 제목·본문·확인 1개(취소·닫기 X 없음). 딤 클릭·Esc·확인 모두 닫힘.">
      <Stage>
        <Alert title="일괄 처리 결과" message="총 20건 중 18건 처리, 2건 실패. 실패 건은 목록에서 확인 후 다시 시도하세요." actionLabel="확인" />
      </Stage>
    </Mock>
  ),

  dialog: () => {
    const danger = useVars()('유형') === '위험 Dialog';
    return (
      <Mock>
        <Stack gap={8}>
          <Cap>{danger ? '위험 Dialog · 되돌릴 수 없는 동작' : '확인 Dialog · 실행 여부 결정'}</Cap>
          <Stage>
            {danger ? (
              <Dialog title="항목 삭제" message="선택한 12건이 삭제되며 복구할 수 없습니다." secondaryLabel="취소" primaryLabel="삭제" primaryVariants="danger" />
            ) : (
              <Dialog title="항목 이동" message="선택한 3개 항목을 ‘법인 요금제 그룹’으로 이동합니다. 이동하면 대상 그룹의 요금 조건이 함께 적용됩니다." secondaryLabel="취소" primaryLabel="이동" />
            )}
          </Stage>
        </Stack>
      </Mock>
    );
  },

  snackbar: () => {
    const t = useVars()('유형');
    const fail = t === '액션 포함 · 부분 실패';
    return (
      <Mock note="처리 현황·후속 동작(실행 취소, 오류 내역)이 필요할 때. 알리고 끝나면 토스트를 쓴다.">
        <Stack gap={8} align="flex-start">
          <Cap>{t}</Cap>
          <Snackbar
            title={fail ? '20건 중 2건 처리 실패' : '3건을 보관함으로 이동했습니다.'}
            statuses={
              fail
                ? [
                    { tone: 'info', label: '신청 건수', count: 20 },
                    { tone: 'success', label: '정상처리 건수', count: 18 },
                    { tone: 'danger', label: '오류 건수', count: 2 },
                  ]
                : [
                    { tone: 'info', label: '선택 건수', count: 3 },
                    { tone: 'success', label: '정상처리 건수', count: 3 },
                    { tone: 'danger', label: '오류 건수', count: 0 },
                  ]
            }
            showAction={t !== '알림만'}
            actionLabel={fail ? '오류 내역 보기' : '실행 취소'}
          />
        </Stack>
      </Mock>
    );
  },

  toast: () => {
    const TYPES = { 기본: ['default', '내려받기를 시작했습니다.'], 성공: ['success', '저장했습니다.'], 경고: ['warning', '이미 적용된 3건은 제외했습니다.'], 로딩: ['loading', '요금을 다시 계산하고 있습니다.'] } as const;
    const [status, message] = TYPES[useVars()('유형') as keyof typeof TYPES] ?? TYPES.기본;
    return (
      <Mock>
        <Stack gap={8} align="flex-start">
          <Cap>{status}</Cap>
          <Toast status={status} message={message} />
        </Stack>
      </Mock>
    );
  },

  popup_fixed: () => {
    const mode = useVars()('팝업 상태');
    const main: Record<string, ReactNode> = {
      신규: <Button appearance="primary" size="large" label="등록" />,
      '조회/수정': <Button appearance="primary" size="large" label="저장" />,
      '조회 · 선택 삭제': <Button appearance="danger" size="large" label="삭제" />,
    };
    return (
      <Mock note="화면 가운데 작은 고정 팝업(화면 너비 약 50%). 보조 정보 확인 · 가벼운 작업. 딤 클릭으로 닫히지 않음. 상태별 배지 · 푸터 버튼 구성.">
        <Stage>
          <Modal
            size="small"
            title="전시정보"
            trailingActions={
              mode === '조회' ? (
                <Button appearance="base" size="large" label="닫기" />
              ) : (
                <>
                  <Button appearance="base" size="large" label="취소" />
                  {main[mode]}
                </>
              )
            }
          />
        </Stage>
      </Mock>
    );
  },
};

/** 케이스(베리언트): 디스크립션의 (조건) · 선택지에서 고른 상태. 첫 값이 기본 */
export const overlayVars: VarDefs = {
  form_input: [{ name: '입력 상태', options: ['입력함', '필수 미입력 오류', '제출 중'] }],
  form_input_transfer: [
    { name: '담는 쪽 선택', options: ['있음', '없음'] },
    { name: '담기는 쪽', options: ['2건', '0건'] },
  ],
  form_preview: [{ name: '미충족', options: ['2건', '0건', '접수 완료'] }],
  tab_page: [
    { name: '탭 배지', options: ['없음', '건수'] },
    { name: '선택 탭 결과', options: ['있음', '0건'] },
  ],
  popup_full: [{ name: '구성', options: ['선택 · 일괄 처리', '대용량 목록 검토'] }],
  popup_fixed: [{ name: '팝업 상태', options: ['조회', '신규', '조회/수정', '조회 · 선택 삭제'] }],
  sidepanel_basic: [
    { name: '패널 상태', options: ['편집', '조회', '신규', '삭제'] },
    { name: '필수 항목', options: ['입력됨', '비어 있음'] },
  ],
  sidepanel_search: [{ name: '대상 선택', options: ['선택함', '선택 전', '조회 결과 0건'] }],
  dialog: [{ name: '유형', options: ['위험 Dialog', '확인 Dialog'] }],
  snackbar: [{ name: '유형', options: ['액션 포함 · 전건 성공', '액션 포함 · 부분 실패', '알림만'] }],
  toast: [{ name: '유형', options: ['기본', '성공', '경고', '로딩'] }],
};
