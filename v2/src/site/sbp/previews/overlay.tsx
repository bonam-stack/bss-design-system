// 등록 UI 패턴 미리보기 · 폼 · 탭 · 팝업 · 사이드 패널 · 피드백 (DS 컴포넌트 + sbp/kit 틀)
// 디스크립션 번호(1 · 1-1 …)는 kit의 N으로 감싸 붙인다. 같은 그림이 여러 상태에 나오면 첫 상태에만 붙인다.
// DS 컴포넌트 안쪽 요소(닫기 · 버튼 · 배지 등 슬롯이 아닌 자리)는 Pin으로 그 자리를 재어 번호를 붙인다.
import { Fragment, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, FC, ReactNode } from 'react';
import {
  Accordion,
  Alert,
  Badge,
  Button,
  Callout,
  DatePicker,
  Dialog,
  GridCell,
  GridHeader,
  GridRowHeader,
  GridText,
  Icon,
  Modal,
  RadioGroup,
  SearchField,
  Select,
  SidePanel,
  Snackbar,
  TableCell,
  TableCellText,
  TableHeader,
  Tabs,
  TextField,
  Toast,
  tok,
} from '../../../ds';
import type { CheckboxSelection } from '../../../ds';
import type { BadgeTone } from '../../../ds/components/Badge';
import { ContentPlaceholder, OverlayClose, overlayTitle } from '../../../ds/components/Modal';
import { Bar, Card, Grow, Mock, N, Row, Slot, Stack, Stage, Text, useCases, useTableEdge } from '../kit';

// ---------- 공통 도우미 ----------

/** 디스크립션 번호: true면 모두, 배열이면 그 번호만 N으로 감싸고 나머지는 그대로 (번호는 그 그림이 처음 나오는 상태에만) */
const mk = (on: boolean | string[]) => (k: string, el: ReactNode) => (on === true || (Array.isArray(on) && on.includes(k)) ? <N n={k}>{el}</N> : el);
/** 이 상태에 붙일 번호인지 */
const has = (on: boolean | string[], k: string) => on === true || (Array.isArray(on) && on.includes(k));

/** 상태 하나: 캡션("{번호}. {상태명} · {설명}") + 그림. 그림 위쪽 끝에 붙는 하위 번호 배지가 캡션을 가리지 않게 사이를 띄운다 */
const State = ({ cap, children }: { cap: string; children: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-20'), minWidth: 0 }}>
    <Text size={12} weight={500} tone="muted">
      {cap}
    </Text>
    {children}
  </div>
);

/** 상태 여러 개를 세로 나열. all이면 번호 '1'(블록 전체)을 모든 상태를 합친 영역(둘레 여백 포함)에 붙인다 */
const States = ({ note, items, all }: { note: string; items: [string, ReactNode][]; all?: boolean }) => {
  const list = useCases(items).map(([cap, el]) => (
    <State key={cap} cap={cap}>
      {el}
    </State>
  ));
  return (
    <Mock note={note}>
      {all ? (
        <N n="1">
          <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), padding: tok('space-12') }}>{list}</div>
        </N>
      ) : (
        list
      )}
    </Mock>
  );
};

type Rect = { x: number; y: number; w: number; h: number };
/**
 * 번호 상자 모양: true = 작은 요소(닫기 · 배지 · 체크박스)라 사방 space-6 넓힌다 /
 * 'out' = 바로 위가 글자라 배지가 그 글자를 가리지 않게 상자 왼쪽을 space-32 늘려 배지를 왼쪽 바깥에 앉힌다 /
 * 'top' = 상자 위쪽을 Pin 상자 맨 위까지 늘려 배지를 그림 위 바깥에 앉힌다
 */
type Mode = true | 'out' | 'top';
/** [번호, 안쪽 요소 선택자(처음 맞는 것), 상자 모양] */
type Mark = [string, string, Mode?];
/**
 * DS 컴포넌트 안쪽 요소에 번호 붙이기: 감싼 상자 안에서 안쪽 요소(CSS 선택자, 처음 맞는 것)의 자리를 재고,
 * 같은 자리에 투명 상자를 겹쳐 그 상자를 N으로 감싼다.
 * DS 컴포넌트는 그대로 두고 번호 자리만 맞춘다.
 * marks가 비면 재지 않는다 (번호를 붙이지 않는 상태).
 */
function Pin({ marks, children, style }: { marks: Mark[]; children: ReactNode; style?: CSSProperties }) {
  const root = useRef<HTMLDivElement>(null);
  const [rects, setRects] = useState<(Rect | null)[]>([]);
  const key = marks.map((m) => m.join('=')).join('|');
  useLayoutEffect(() => {
    const el = root.current;
    if (!el || !marks.length) return;
    const place = () => {
      const base = el.getBoundingClientRect();
      setRects(
        marks.map(([, sel]) => {
          const t = el.querySelector(sel);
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
      {marks.map(([n, , mode], i) => {
        const r = rects[i];
        if (!r) return null;
        const grow =
          mode === true
            ? { boxSizing: 'content-box' as const, padding: tok('space-6'), margin: `calc(-1 * ${tok('space-6')})` }
            : mode === 'out'
              ? { boxSizing: 'content-box' as const, paddingLeft: tok('space-32'), marginLeft: `calc(-1 * ${tok('space-32')})` }
              : null;
        const top = mode === 'top' ? { top: 0, height: r.y + r.h } : { top: r.y, height: r.h };
        return (
          <N key={n} n={n}>
            <span aria-hidden="true" style={{ position: 'absolute', left: r.x, width: r.w, ...top, ...grow, pointerEvents: 'none' }} />
          </N>
        );
      })}
    </div>
  );
}

/** 번호 표 → Pin marks (이 상태에 붙일 번호만) */
const pins = (on: boolean | string[], list: Mark[]) => list.filter(([k]) => has(on, k));

/** 얇은 중립 구분선 */
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;
const tabs = (labels: string[]) => labels.map((label, i) => ({ value: String(i), label }));
/** 폭: size-40 × n */
const w = (n: number) => `calc(${tok('size-40')} * ${n})`;
/** 카드 폭 (원본 약 420) */
const CARD_W = `calc(${tok('size-360')} + ${tok('size-64')})`;

/** 레이블(보조 톤) – 값(본문 톤 · 굵게) 한 줄. between이면 양 끝 정렬 */
const Pair = ({ k, v, between, tone }: { k: string; v: string; between?: boolean; tone?: 'danger' | 'brand' }) => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: between ? 'space-between' : undefined, gap: tok('space-8'), minWidth: 0 }}>
    <Text size={14} weight={500} tone="muted" style={{ whiteSpace: 'nowrap' }}>
      {k}
    </Text>
    <Text size={14} weight={600} tone={tone} style={{ whiteSpace: 'nowrap' }}>
      {v}
    </Text>
  </div>
);

/** 컨트롤에 상단 라벨이 없는 필드의 라벨 텍스트 (보조 톤 · 중간 굵기, 필수면 뒤에 위험색 점) */
const FieldLabel = ({ children, req }: { children: string; req?: boolean }) => (
  <span style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-4') }}>
    <Text size={14} weight={500} tone="muted">
      {children}
    </Text>
    {req ? <span aria-label="필수" style={{ width: tok('size-4'), height: tok('size-4'), borderRadius: tok('radius-full'), background: tok('color-fg-danger-strong') }} /> : null}
  </span>
);

/** 표 한 벌 (GridHeader · GridRowHeader · GridCell). check: 맨 앞 체크박스 열, rows[i].sel 선택 · off 비활성, widths: 열 너비(기본 1fr, 'max-content'면 줄바꿈 없이 내용 폭) */
const Grid = ({ cols, rows, check, widths }: { cols: string[]; rows: { cells: ReactNode[]; sel?: boolean; off?: boolean }[]; check?: boolean; widths?: string[] }) => {
  const picked = rows.filter((r) => r.sel).length;
  const all: CheckboxSelection = picked === 0 ? 'unchecked' : picked === rows.filter((r) => !r.off).length ? 'checked' : 'indeterminate';
  const tmpl = [check ? tok('size-44') : null, ...cols.map((_, i) => widths?.[i] ?? 'minmax(0, 1fr)')].filter(Boolean).join(' ');
  const [edgeRef, edge] = useTableEdge();
  return (
    <div ref={edgeRef} style={{ display: 'grid', gridTemplateColumns: tmpl, minWidth: 0, ...edge }}>
      {check ? <GridHeader content="checkbox" align="center" selection={all} width="100%" /> : null}
      {cols.map((c) => (
        <GridHeader key={c} label={c} showSort={false} width="100%" />
      ))}
      {rows.map((r, ri) => {
        const st = r.off ? 'disabled' : r.sel ? 'selected' : 'default';
        return [
          check ? <GridRowHeader key={`h${ri}`} type="checkbox" state={st} selection={r.sel ? 'checked' : 'unchecked'} width="100%" /> : null,
          ...r.cells.map((c, ci) => (
            <GridCell key={`${ri}-${ci}`} state={st} width="100%">
              {typeof c === 'string' ? <GridText text={c} /> : c}
            </GridCell>
          )),
        ];
      })}
    </div>
  );
};

/** 팝업 헤더 (제목 + 보조 배지 + 닫기). DS Modal 머리에는 배지 자리가 없어, 머리를 끈 Modal의 content 슬롯 맨 위에 Modal 머리와 같은 글자 · 닫기로 다시 그린다 */
const PopHead = ({ title, badge, tone }: { title: string; badge: string; tone: BadgeTone }) => (
  <div data-pin="head" style={{ display: 'flex', alignItems: 'center', gap: tok('overlay-header-space-gap'), marginTop: `calc(-1 * ${tok('modal-content-space-gap')})` }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), flex: 1, minWidth: 0 }}>
      <h2 style={{ ...overlayTitle, flex: '0 1 auto' }}>{title}</h2>
      <span data-pin="badge" style={{ display: 'flex' }}>
        <Badge type="basic" size="fixed" emphasis="strong" tone={tone} label={badge} showLeadingIcon={false} />
      </span>
    </div>
    <OverlayClose className="ds-modal__close" />
  </div>
);

/** 팝업 · 사이드 패널 · 다이얼로그 공통 번호: 섹션 0 머리 · 1 본문 · 999 하단 버튼 */
const POP_MARKS: Mark[] = [
  ['0', '[data-pin="head"]'],
  ['0-1', '[data-pin="head"] h2'],
  ['0-2', '[data-pin="badge"]', true],
  ['0-3', '.ds-modal__close', true],
  ['1', '[data-pin="body"]'],
  ['1-1', '[data-part="contentPlaceholder"]'],
  ['999', '.ds-modal__footer'],
];

/** 팝업 한 장: 헤더(PopHead) · 본문(자리표시) · 푸터 오른쪽 그룹 버튼. on: 이 상태에 붙일 번호, foot: [번호, 버튼] */
const Popup = ({ on, size, title, badge, tone, body, foot, h }: { on: boolean | string[]; size: 'small' | 'large'; title: string; badge: string; tone: BadgeTone; body: string; foot: [string, ReactNode][]; h: string }) => {
  const n = mk(on);
  return (
    <Pin marks={pins(on, POP_MARKS)} style={{ width: '100%', maxWidth: tok(`modal-${size}-size-width`) }}>
      <Modal
        size={size}
        title=""
        aria-label={title}
        aria-labelledby={undefined}
        showClose={false}
        style={{ width: '100%' }}
        content={
          <>
            <PopHead title={title} badge={badge} tone={tone} />
            <div data-pin="body" style={{ display: 'flex', flexDirection: 'column', marginTop: tok('modal-content-space-gap') }}>
              <ContentPlaceholder label={body} minHeight={h} />
            </div>
          </>
        }
        trailingActions={foot.map(([k, b]) => <Fragment key={k}>{n(k, b)}</Fragment>)}
      />
    </Pin>
  );
};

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

/** 사이드 패널 머리 · 본문 · 푸터 자리 (DS SidePanel 안쪽 요소) */
const SP_MARKS: Mark[] = [
  ['0', '.ds-side-panel__header'],
  ['0-1', '.ds-side-panel__title'],
  ['0-2', '.ds-side-panel__badge', true],
  ['0-3', '.ds-side-panel__close', true],
  ['1', '.ds-side-panel__content'],
  ['999', '.ds-side-panel__footer'],
];

/** 탭 항목 k번째(1부터) 선택자 */
const tabAt = (scope: string, k: number) => `${scope} [role="tab"]:nth-child(${k})`;
/** 탭 항목 번호 표: 앞부분(예: '1-1') + 탭 수 → [번호-k, k번째 탭] */
const tabMarks = (scope: string, pre: string, count: number): Mark[] => Array.from({ length: count }, (_, i): Mark => [`${pre}-${i + 1}`, tabAt(scope, i + 1)]);

export const overlay: Record<string, FC> = {
  form_input: () => {
    // 스펙: 단순형 = 카드 헤더(제목 + 처리 버튼) → 한 열 입력(size large, 모두 같은 폭) → 하단 스테이터스 바(부가 정보).
    // 그룹형 = 그룹 바로가기(tab_anchor) → 아코디언 폼 그룹(필수 배지, 앞쪽 두 그룹 펼침, 2열) → 하단 스테이터스 바(입력 보조 버튼)
    // 번호: 섹션 1 카드 헤더 · 2 입력 본문(단순형) · 3 그룹 바로가기 · 4 폼 그룹 · 5 상태바(그룹형 그림에 대표로) · 100 모듈 공통
    const simple = (
      <Pin
        marks={[
          ['1', '[data-pin="head"]'],
          ['1-1', '[data-pin="title"]'],
          ['1-2', '[data-pin="send"]'],
          ['2', '[data-pin="body"]'],
          ['2-1', '[data-pin="f1"]'],
          ['2-2', '[data-pin="f2"]'],
          ['2-3', '[data-pin="f3"]'],
        ]}
        style={{ maxWidth: CARD_W, width: '100%' }}
      >
        <Card pad={0}>
          <div data-pin="head">
            <Bar top={false} bottom>
              <span data-pin="title">
                <Text size={16} weight={600}>
                  발급 정보 입력
                </Text>
              </span>
              <Grow />
              <span data-pin="send" style={{ display: 'flex' }}>
                <Button appearance="primary" size="medium" label="송신" />
              </span>
            </Bar>
          </div>
          <Stack gap={20} style={{ padding: tok('space-16') }}>
            <div data-pin="body" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-20') }}>
              <div data-pin="f1">
                <TextField size="large" label="신청자명" showLabel importance="required" showRequired placeholder="신청자명 입력" width="100%" />
              </div>
              <div data-pin="f2">
                <Select size="large" label="증빙자료 유형" showLabel importance="required" showRequired state="selected" options={['사업자등록증', '법인등기부등본', '신분증 사본']} defaultValue="사업자등록증" width="100%" showScrollbar={false} />
              </div>
              <div data-pin="f3">
                <DatePicker showCalendar={false} mode="date" size="large" label="발급일" showLabel importance="required" width="100%" style={{ width: '100%' }} />
              </div>
            </div>
          </Stack>
          <Bar pad={10}>
            <Pair k="담당자 연락처" v="010-1234-5678" />
          </Bar>
        </Card>
      </Pin>
    );
    const GROUPS: [string, boolean, boolean][] = [
      ['고객 정보', true, true],
      ['상품/요금제', true, true],
      ['부가서비스', false, false],
      ['단말/할부', false, false],
      ['결제/청구', true, false],
      ['함께 가입 회선', false, false],
      ['약정/동의', true, false],
    ];
    const grid2: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: tok('space-24'), rowGap: tok('space-20') };
    const fields: Record<string, ReactNode> = {
      '고객 정보': (
        <div style={grid2}>
          <div data-pin="name">
            <TextField size="medium" label="고객명" showLabel importance="required" showRequired defaultValue="홍길동" width="100%" />
          </div>
          <div data-pin="sex">
            <Stack gap={8}>
              <FieldLabel>성별</FieldLabel>
              <RadioGroup size="medium" defaultValue="f" options={[{ value: 'm', label: '남' }, { value: 'f', label: '여' }]} aria-label="성별" />
            </Stack>
          </div>
          <div data-pin="birth">
            <DatePicker showCalendar={false} mode="date" size="medium" label="생년월일" showLabel importance="required" defaultValue={{ date: '2026.08.12' }} width="100%" style={{ width: '100%' }} />
          </div>
          <div data-pin="phone">
            <TextField size="medium" label="휴대폰" showLabel placeholder="'-' 없이 입력" width="100%" />
          </div>
        </div>
      ),
      '상품/요금제': (
        <div style={grid2}>
          <div data-pin="planField">
            <Stack gap={8}>
              <FieldLabel req>요금제 선택</FieldLabel>
              <Row gap={8}>
                <div style={{ flex: '1 1 0', minWidth: 0 }}>
                  <TextField size="medium" importance="required" placeholder="요금제 선택" width="100%" />
                </div>
                <span data-pin="pick" style={{ display: 'flex', flexShrink: 0 }}>
                  <Button appearance="base" size="medium" label="선택" showLeadingIcon leadingIcon="line/side-panel" />
                </span>
              </Row>
            </Stack>
          </div>
          <div data-pin="term">
            <Select size="medium" label="약정" showLabel state="selected" options={['24개월', '12개월', '무약정']} defaultValue="24개월" width="100%" showScrollbar={false} />
          </div>
        </div>
      ),
    };
    const head = (i: number) => `[data-pin="g${i}"] [data-part="header"]`;
    const group = (
      <Pin
        marks={[
          ['3', '[data-pin="anchor"]'],
          ['3-1', '[data-pin="anchor"] [role="tablist"]', 'top'],
          ...tabMarks('[data-pin="anchor"]', '3-1', GROUPS.length),
          ['4', '[data-pin="groups"]'],
          ['4-1', head(0)],
          ['4-2', '[data-pin="name"]'],
          ['4-3', '[data-pin="sex"]'],
          ['4-3-1', '[data-pin="sex"] [data-part="radio"]:nth-child(1)', true],
          ['4-3-2', '[data-pin="sex"] [data-part="radio"]:nth-child(2)', true],
          ['4-4', '[data-pin="birth"]'],
          ['4-5', '[data-pin="phone"]'],
          ['4-6', head(1)],
          ['4-7', '[data-pin="planField"]'],
          ['4-8', '[data-pin="pick"]'],
          ['4-9', '[data-pin="term"]'],
          ['4-10', head(2)],
          ['4-11', head(3)],
          ['4-12', head(4)],
          ['4-13', head(5)],
          ['4-14', head(6)],
          ['5', '[data-pin="bar"]'],
          ['5-1', '[data-pin="info"]'],
          ['5-2', '[data-pin="auth"]'],
          ['5-3', '[data-pin="check"]'],
        ]}
      >
        <Card pad={0}>
          <div data-pin="anchor" style={{ padding: `${tok('space-20')} ${tok('space-16')} 0`, overflowX: 'auto', scrollbarWidth: 'none' }}>
            <Tabs type="anchor" size="small" items={tabs(GROUPS.map(([g]) => g))} defaultValue="0" aria-label="그룹 바로가기" />
          </div>
          <div data-pin="groups">
            {GROUPS.map(([g, req, open], i) => (
              <div key={g} data-pin={`g${i}`}>
                <Accordion type="basic" size="large" title={g} showBadge={req} badgeLabel="필수" defaultListState={open ? 'expanded' : 'collapsed'} width="100%">
                  {fields[g]}
                </Accordion>
              </div>
            ))}
          </div>
          <div data-pin="bar">
            <Bar pad={10}>
              <span data-pin="info">
                <Pair k="가입 상담" v="0000-0000" />
              </span>
              <Row gap={8} style={{ marginLeft: 'auto' }}>
                <span data-pin="auth" style={{ display: 'flex' }}>
                  <Button appearance="base" size="medium" label="고객인증" />
                </span>
                <span data-pin="check" style={{ display: 'flex' }}>
                  <Button appearance="base" size="medium" label="적격심사" />
                </span>
              </Row>
            </Bar>
          </div>
        </Card>
      </Pin>
    );
    return (
      <States
        note="단순형: 카드 헤더(제목 + 처리 버튼) → 한 열 입력 본문(모든 컨트롤 같은 폭) → 하단 스테이터스 바. 그룹형: 그룹 바로가기 → 아코디언 폼 그룹(2열) → 하단 스테이터스 바(입력 보조 버튼)."
        items={[
          ['1. 단순형 · 처리 대기 · 헤더 오른쪽 처리 버튼, 필수 3개를 한 열로, 하단에 부가 정보', simple],
          ['2. 그룹형 · 기본 상태 · 첫 바로가기 선택, 앞쪽 두 그룹 펼침, 하단 오른쪽 입력 보조 버튼', group],
        ]}
      />
    );
  },

  form_input_transfer: () => {
    // 스펙: 담는 쪽(검색 영역 + table_multi_select) → 옮기기 버튼 열(› 담기 / ‹ 빼기, icon · base · medium) → 담기는 쪽(table_multi_select + 결합 역할 select)
    // 담고 입력 유형이라 입력 칸이 있는 담기는 쪽을 조금 넓게 둔다 (스펙: 입력 칸이 많으면 담기는 쪽을 더 넓게 둘 수 있다)
    // 번호: 섹션 1 필드 라벨 · 2 담는 쪽 · 3 옮기기 버튼 · 4 담기는 쪽 · 100 공통. 체크박스 · 빈 목록 안내는 2번 상태에 붙인다
    const side = (pin: string, head: string, body: ReactNode, grow = 1) => (
      <Card pad={0} style={{ flex: `${grow} 1 0`, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div data-pin={pin} style={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto' }}>
          <Bar top={false} bottom pad={10} style={{ background: tok('color-bg-neutral-faint') }}>
            <span data-pin={`${pin}-title`}>
              <Text size={12} weight={600} tone="muted">
                {head}
              </Text>
            </span>
          </Bar>
          {body}
        </div>
      </Card>
    );
    const search = (
      // 폭이 좁으면 버튼 묶음이 다음 줄 오른쪽 끝(우하단)으로 넘어간다
      <Row gap={8} wrap style={{ padding: tok('space-8'), borderBottom: line }}>
        <div data-pin="search" style={{ flex: `1 1 ${w(4)}`, minWidth: w(4) }}>
          <SearchField size="medium" placeholder="회선번호 입력" width="100%" />
        </div>
        <Row gap={12} style={{ flexShrink: 0, marginLeft: 'auto' }}>
          <span data-pin="reset" style={{ display: 'flex' }}>
            <Button type="text" appearance="base" label="초기화" showLeadingIcon leadingIcon="line/retry" />
          </span>
          <span data-pin="detail" style={{ display: 'flex' }}>
            <Button appearance="base" size="medium" label="상세조회" />
          </span>
        </Row>
      </Row>
    );
    const role = (v: string) => <Select size="medium" importance="required" state="selected" options={['대표 회선', '일반']} defaultValue={v} width="100%" minWidth={0} showScrollbar={false} />;
    const view = (on: string[], filled: boolean) => (
      <Pin
        marks={pins(on, [
          ['1', '[data-pin="label"]'],
          ['1-1', '[data-pin="label"] > *'],
          ['2', '[data-pin="from"]'],
          ['2-1', '[data-pin="from-title"]'],
          ['2-2', '[data-pin="search"]', 'out'],
          ['2-3', '[data-pin="reset"]'],
          ['2-4', '[data-pin="detail"]'],
          ['2-5', '[data-pin="from-grid"]', 'out'],
          ['2-5-1', '[data-pin="from-grid"] > div > :nth-child(1)', 'out'],
          ['2-5-2', '[data-pin="from-grid"] > div > :nth-child(4)', 'out'],
          ['3', '[data-pin="move"]'],
          ['3-1', '[data-pin="put"]'],
          ['3-2', '[data-pin="pull"]'],
          ['4', '[data-pin="to"]'],
          ['4-1', '[data-pin="to-title"]'],
          ['4-2', '[data-pin="to-grid"]', 'out'],
          ['4-2-1', '[data-pin="to-grid"] > div > :nth-child(4)', true],
          ['4-2-2', '[data-pin="to-grid"] > div > :nth-child(6)', 'out'],
          ['4-3', '[data-pin="empty"]'],
        ])}
      >
        <Stack gap={20}>
          <div data-pin="label" style={{ display: 'flex' }}>
            <FieldLabel req>결합 회선</FieldLabel>
          </div>
          <Row gap={16} align="stretch">
            {side(
              'from',
              '보유 회선 3건',
              <>
                {search}
                <div data-pin="from-grid">
                  <Grid
                    check
                    cols={['회선번호', '요금제']}
                    widths={['max-content', 'minmax(max-content, 1fr)']}
                    rows={
                      filled
                        ? [
                            { cells: ['010-1234-5678', '5G 프리미엄'], sel: true },
                            { cells: ['010-2345-6789', 'LTE 세이브'] },
                            { cells: ['010-3456-7890', '5G 베이직'], off: true },
                          ]
                        : [{ cells: ['010-1234-5678', '5G 프리미엄'] }, { cells: ['010-2345-6789', 'LTE 세이브'] }, { cells: ['010-3456-7890', '5G 베이직'] }]
                    }
                  />
                </div>
              </>,
            )}
            <div data-pin="move" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8'), alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span data-pin="put" style={{ display: 'flex' }}>
                <Button type="icon" appearance="base" size="medium" icon="line/chevron-right" label="선택 항목 담기" disabled={!filled} />
              </span>
              <span data-pin="pull" style={{ display: 'flex' }}>
                <Button type="icon" appearance="base" size="medium" icon="line/chevron-left" label="선택 항목 빼기" disabled />
              </span>
            </div>
            {side(
              'to',
              filled ? '결합 회선 1건 · 최대 5개' : '결합 회선 0건 · 최대 5개',
              filled ? (
                <div data-pin="to-grid">
                  <Grid check cols={['회선번호', '결합 역할']} widths={['max-content']} rows={[{ cells: ['010-3456-7890', role('대표 회선')] }]} />
                </div>
              ) : (
                <div style={{ display: 'flex', flex: '1 1 0', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), textAlign: 'center' }}>
                  <span data-pin="empty">
                    <Text size={14} tone="faint">
                      왼쪽 목록에서 항목을 골라 담아 주세요.
                    </Text>
                  </span>
                </div>
              ),
              1.2,
            )}
          </Row>
        </Stack>
      </Pin>
    );
    return (
      <States
        note="담는 쪽 → 옮기기(› 담기 / ‹ 빼기) → 담기는 쪽. ‘담고 입력’형은 담긴 항목마다 입력 칸(결합 역할 등)을 둔다. 저장 버튼 없이 제출 버튼으로 함께 확정한다."
        items={[
          ['1. 담고 입력 · 담는 쪽 선택 1건 · 담기 활성, 이미 담긴 항목은 선택 불가', view(['1', '1-1', '2', '2-1', '2-2', '2-3', '2-4', '2-5', '3', '3-1', '3-2', '4', '4-1', '4-2', '4-2-1', '4-2-2'], true)],
          ['2. 처음 · 담긴 항목 없음 · 담기는 쪽 가운데 안내, 옮기기 버튼 모두 비활성', view(['2-5-1', '2-5-2', '4-3'], false)],
        ]}
      />
    );
  },

  form_preview: () => {
    // 스펙: 실시간 프리뷰형 = 요약 헤더 → 본문(요약 값 내역 · 신청 요약 · 제출 전 확인) → 제출 바(미충족 n건 · 예상청구서 · 임시저장 · 제출)
    //       처리 결과형 = 상단 액션 바(강제 처리 · 승인요청) → 본문(결과 callout → 결과 테이블)
    // 번호: 섹션 1 요약 헤더 · 2 프리뷰 본문 · 3 제출 바 · 4 상단 액션 바 · 5 결과 본문 · 100 공통. 요약 행은 같은 구조의 목록이라 목록 하나에 번호 하나
    const sect: CSSProperties = { padding: `${tok('space-12')} ${tok('space-16')}`, borderBottom: line };
    const live = (
      <Pin
        marks={[
          ['1', '[data-pin="head"]'],
          ['1-1', '[data-pin="head"] > *'],
          ['2', '[data-pin="body"]'],
          ['2-1', '[data-pin="sum"]', 'out'],
          ['2-2', '[data-pin="apply"]', 'out'],
          ['2-3', '[data-pin="check"]', 'out'],
          ['2-3-1', '[data-pin="miss0"]', 'out'],
          ['2-3-2', '[data-pin="miss1"]', 'out'],
          ['3', '[data-pin="bar"]'],
          ['3-1', '[data-pin="unmet"]'],
          ['3-2', '[data-pin="bill"]'],
          ['3-3', '[data-pin="temp"]'],
          ['3-4', '[data-pin="submit"]'],
        ]}
        style={{ maxWidth: CARD_W, width: '100%' }}
      >
        <Card pad={0}>
          <div data-pin="head">
            <Bar top={false} bottom>
              <Text size={14} tone="brand">
                예상 월 청구액
              </Text>
              <Grow />
              <Text size={16} weight={600} tone="brand">
                15,000원
              </Text>
            </Bar>
          </div>
          <div data-pin="body">
            <div data-pin="sum">
              <Stack gap={6} style={sect}>
                <Pair between k="요금제" v="20,000" />
                <Pair between k="부가서비스" v="0" />
                <Pair between k="약정할인" v="-5,000" />
                <Pair between k="단말 월 할부금" v="0" />
              </Stack>
            </div>
            <div data-pin="apply">
              <Stack gap={6} style={sect}>
                <Text size={12} weight={600} tone="faint">
                  신청 요약
                </Text>
                <Pair between k="가입유형" v="번호 이동(MNP)" />
                <Pair between k="고객명" v="홍길동" />
                <Pair between k="요금제" v="요금제 4" />
                <Pair between k="약정" v="24개월" />
                <Pair between k="결제수단" v="-" />
              </Stack>
            </div>
            <div data-pin="check">
              <Stack gap={8} style={{ padding: `${tok('space-12')} ${tok('space-16')}` }}>
                <Text size={12} weight={600} tone="faint">
                  제출 전 확인
                </Text>
                {['결제수단 미입력', '약정 · 동의 미완료'].map((t, i) => (
                  <div key={t} data-pin={`miss${i}`}>
                    <Row gap={8}>
                      <Icon name="filled/danger" size={tok('size-16')} color={tok('color-fg-danger-strong')} />
                      <Text size={14} tone="danger">
                        {t}
                      </Text>
                    </Row>
                  </div>
                ))}
              </Stack>
            </div>
          </div>
          <div data-pin="bar">
            <Bar pad={10}>
              <span data-pin="unmet">
                <Text size={14} weight={500} style={{ whiteSpace: 'nowrap' }}>
                  미충족{' '}
                  <Text size={14} weight={600} tone="danger">
                    2
                  </Text>
                  건
                </Text>
              </span>
              <Row gap={8} style={{ marginLeft: 'auto' }}>
                <span data-pin="bill" style={{ display: 'flex' }}>
                  <Button appearance="base" size="medium" label="예상청구서" />
                </span>
                <span data-pin="temp" style={{ display: 'flex' }}>
                  <Button appearance="base" size="medium" label="임시저장" />
                </span>
                <span data-pin="submit" style={{ display: 'flex' }}>
                  <Button appearance="primary" size="medium" label="제출" disabled />
                </span>
              </Row>
            </Bar>
          </div>
        </Card>
      </Pin>
    );
    const resultRow = (k: string, v: string, detail?: string) => (
      <>
        <TableHeader label={k} showSecondLabel={false} showRequired={false} width="100%" />
        <TableCell width="100%">
          <Row gap={8} justify="space-between" style={{ width: '100%' }}>
            <TableCellText text={v} style={{ width: 'auto' }} />
            {detail ? (
              <span data-pin={detail} style={{ display: 'flex' }}>
                <Button type="text" appearance="base" label="상세" />
              </span>
            ) : null}
          </Row>
        </TableCell>
      </>
    );
    const result = (
      <Pin
        marks={[
          ['4', '[data-pin="actions"]'],
          ['4-1', '[data-pin="force"]'],
          ['4-2', '[data-pin="approve"]'],
          ['5', '[data-pin="result"]'],
          ['5-1', '[data-pin="callout"]'],
          ['5-2', '[data-pin="table"]'],
          ['5-2-1', '[data-pin="d1"]', 'out'],
          ['5-2-2', '[data-pin="d2"]', 'out'],
        ]}
        style={{ maxWidth: w(14), width: '100%' }}
      >
        <Card pad={0}>
          <div data-pin="actions">
            <Bar top={false} bottom style={{ justifyContent: 'flex-end' }}>
              <span data-pin="force" style={{ display: 'flex' }}>
                <Button appearance="secondary" size="medium" label="강제 처리" disabled />
              </span>
              <span data-pin="approve" style={{ display: 'flex' }}>
                <Button appearance="primary" size="medium" label="승인요청" showTrailingIcon trailingIcon="line/side-panel" />
              </span>
            </Bar>
          </div>
          <div data-pin="result">
            <Stack gap={32} style={{ padding: `${tok('space-16')} ${tok('space-16')} ${tok('space-20')}` }}>
              <div data-pin="callout">
                <Callout tone="success" title="처리 가능" description="승인요청을 진행할 수 있습니다." showClose={false} />
              </div>
              <div data-pin="table" style={{ display: 'grid', gridTemplateColumns: `${w(3)} minmax(0, 1fr)` }}>
                {resultRow('처리일', '0000.00.00')}
                {resultRow('변경 요금제', '5G 프리미엄', 'd1')}
                {resultRow('기존 요금제', '홍길동', 'd2')}
              </div>
            </Stack>
          </div>
        </Card>
      </Pin>
    );
    return (
      <States
        note="입력 결과 · 요약 · 미충족 확인 모듈. 실시간 프리뷰형(입력할 때마다 갱신) / 처리 결과형(송신 후 결과) 두 변형. 미충족 항목을 누르면 해당 입력 필드로 이동."
        items={[
          ['1. 실시간 프리뷰형 · 미충족 2건 · 제출 전 확인 목록, 제출 비활성(맨 오른쪽)', live],
          ['2. 처리 결과형 · 송신 성공(처리 가능) · 성공 콜아웃 → 결과 테이블, 승인요청만 활성', result],
        ]}
      />
    );
  },

  tab_anchor: () => {
    // 스펙: 탭 영역 = 가로 폭 가득 + 하단 구분선, tabs(anchor · small) 하나, 7개, 첫 탭 선택, 배지 없음.
    // 2번 상태는 스크롤 연동(보이는 섹션의 탭이 선택됨)을 보여 주려고 더한 그림이다
    const labels = ['고객 정보', '상품 · 요금제', '부가서비스', '단말 · 할부', '결제 · 청구', '함께 가입 회선', '약정 · 동의'];
    const bar = (sel: number, on: boolean) => (
      <Pin marks={on ? [['1', '[data-pin="area"]'], ['1-1', '[role="tablist"]', 'out'], ...tabMarks('', '1-1', labels.length)] : []}>
        <div data-pin="area" style={{ borderBottom: line, overflowX: 'auto', scrollbarWidth: 'none' }}>
          <div style={{ width: 'max-content' }}>
            <Tabs type="anchor" size="small" items={tabs(labels)} defaultValue={String(sel)} aria-label="섹션 바로가기" />
          </div>
        </div>
      </Pin>
    );
    return (
      <States
        note="긴 화면의 섹션 바로가기(앵커 내비게이션). 탭을 누르면 해당 섹션 시작 위치로 스크롤하고, 화면을 스크롤하면 보이는 섹션의 탭이 선택된다."
        items={[
          ['1. 기본 · 탭 7개, 첫 탭(고객 정보) 선택, 배지 없음, 하단 구분선', bar(0, true)],
          ['2. 화면 스크롤 · 보이는 섹션(결제 · 청구)의 탭으로 선택이 바뀐다', bar(4, false)],
        ]}
      />
    );
  },

  tab_content: () => {
    // 스펙: 탭 줄(tabs contained · medium, 배지 없음) 바로 아래에 탭 패널 면을 붙인다(윗변 테두리 없음). 면 안은 헤더 슬롯 · 본문 슬롯
    const labels = ['기본정보', '청구', '이력'];
    const view = (sel: number, on: boolean) => (
      <Pin marks={on ? [['1', '[data-pin="area"]'], ['1-1', '[role="tablist"]', 'out'], ...tabMarks('', '1-1', labels.length), ['1-2', '[data-pin="panel"]']] : []}>
        <div data-pin="area" style={{ display: 'flex', flexDirection: 'column' }}>
          <Tabs type="contained" size="medium" items={tabs(labels)} defaultValue={String(sel)} />
          <div data-pin="panel">
            <Card style={{ borderTop: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 }}>
              <Stack gap={12}>
                <Slot>헤더 슬롯 · {labels[sel]}</Slot>
                <Slot h="large">본문 슬롯 · {labels[sel]}</Slot>
              </Stack>
            </Card>
          </div>
        </div>
      </Pin>
    );
    return (
      <States
        note="같은 대상을 성격별로 나눠 같은 영역에서 전환하는 탭. 탭을 바꾸면 아래 패널 내용만 바뀐다."
        items={[
          ['1. 기본 · 기본정보(선택) / 청구 / 이력, 아래 면에 기본정보', view(0, true)],
          ['2. 두 번째 탭 선택 · 청구 선택, 아래 면에 청구', view(1, false)],
        ]}
      />
    );
  },

  tab_page: () => {
    // 스펙: tabs(underline · large) + 탭별 배지(건수 / 상태) → 바로 아래 선택된 탭의 컨텐트 모듈 자리
    const labels = ['상품', '부가서비스', '할인', '청구'];
    const counts = ['42', '8', '3', '0'];
    const view = (sel: number, kind: 'count' | 'status', on: boolean) => {
      const items = labels.map((label, i) => ({ value: String(i), label, count: kind === 'count' ? counts[i] : i === 1 ? 'N' : undefined }));
      return (
        <Pin marks={on ? [['1', '[data-pin="area"]'], ['1-1', '[role="tablist"]', 'out'], ...tabMarks('', '1-1', labels.length), ['1-2', '[data-pin="module"]']] : []}>
          <div data-pin="area">
            <Stack gap={12}>
              <div style={{ alignSelf: 'flex-start' }}>
                <Tabs type="underline" size="large" showCount items={items} defaultValue={String(sel)} />
              </div>
              <div data-pin="module">
                <Slot h="medium">{labels[sel]} 컨텐트 모듈</Slot>
              </div>
            </Stack>
          </div>
        </Pin>
      );
    };
    return (
      <States
        note="화면(컨텐트 모듈) 단위 전환 탭. 상세정보(없으면 조회조건) 아래, 컨텐트 모듈 바로 위에 둔다. 다시 조회하면 모든 탭의 건수를 함께 갱신한다."
        items={[
          ['1. 기본 · 건수 배지 · 상품 42(선택) / 부가서비스 8 / 할인 3 / 청구 0, 아래 상품 컨텐트 모듈', view(0, 'count', true)],
          ['2. 두 번째 탭 선택 · 부가서비스 선택, 아래 컨텐트 모듈이 부가서비스로 교체', view(1, 'count', false)],
          ['3. 상태 배지 · 알릴 탭(부가서비스)에만 N, 첫 탭 선택', view(0, 'status', false)],
        ]}
      />
    );
  },

  popup_full: () => {
    // 스펙: modal(large) · 헤더(제목 + 보조 배지 + 닫기) · 본문 Contents Area(상단 툴바 · 헤더 고정 표 · 하단 페이징 바) · 푸터 오른쪽 그룹(닫기 [+ 변경 적용])
    // 번호: 섹션 0 머리 · 1 본문 · 999 푸터 · 100 화면 공통(그림 없음)
    const h = w(5);
    const close = <Button appearance="base" size="xlarge" label="닫기" />;
    return (
      <States
        note="화면의 약 96% 너비 × 92% 높이를 쓰는 전체 화면 팝업. 넓은 공간이 필요한 검토 · 처리(대용량 목록 · 리포트 · 일괄 처리). 딤 클릭으로 닫히지 않는다."
        items={[
          [
            '1. 대용량 목록 검토 · 보조 배지 조회(neutral), 푸터 닫기 1개',
            <Stage style={{ padding: tok('space-16') }}>
              <Popup on={true} size="large" title="가입자 목록" badge="조회" tone="neutral" body="Contents Area (상단 툴바 · 헤더 고정 표 · 하단 페이징 바)" h={h} foot={[['999-1', close]]} />
            </Stage>,
          ],
          [
            '2. 선택 · 일괄 처리 · 보조 배지 조회/수정(attention), 푸터 닫기 + 변경 적용',
            <Stage style={{ padding: tok('space-16') }}>
              <Popup
                on={['999-2']}
                size="large"
                title="요금제 일괄 변경 대상"
                badge="조회/수정"
                tone="attention"
                body="Contents Area (상단 툴바: 선택 건수 · 합계 + 선택 이동 · 일괄 삭제 · 헤더 고정 표 · 하단 페이징 바)"
                h={h}
                foot={[
                  ['999-1', close],
                  ['999-2', <Button appearance="primary" size="xlarge" label="변경 적용" />],
                ]}
              />
            </Stage>,
          ],
        ]}
      />
    );
  },

  sidepanel_basic: () => {
    // 스펙: sidePanel(헤더 제목 + 상태 배지 + 닫기) · 본문(섹션 N개면 accordion basic · medium, 먼저 볼 섹션만 펼침) · Footer(보조 + 주 동작, flex-1)
    // 번호: 섹션 0 머리 · 1 본문 · 999 Footer · 100 화면 공통(그림 없음)
    const edit = (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div data-pin="sec1">
          <Accordion type="basic" size="medium" title="기본 정보" defaultListState="expanded" width="100%">
            <Stack gap={16}>
              <div data-pin="planName">
                <TextField size="medium" label="요금제명" showLabel importance="required" defaultValue="5G 프리미엄" width="100%" />
              </div>
              <div data-pin="status">
                <Select size="medium" label="상태" showLabel importance="required" state="selected" options={['운영중', '대기', '중지']} defaultValue="운영중" width="100%" showScrollbar={false} />
              </div>
            </Stack>
          </Accordion>
        </div>
        <div data-pin="sec2">
          <Accordion type="basic" size="medium" title="부가 정보" defaultListState="collapsed" width="100%" />
        </div>
      </div>
    );
    const view = (
      <PanelBody>
        <Pair k="요금제명" v="5G 프리미엄" />
        <Pair k="상태" v="운영중" />
        <Pair k="월정액" v="59,000원" />
      </PanelBody>
    );
    return (
      <States
        note="맥락을 유지한 채(딤 없음) 기준 화면 오른쪽에 붙어 상세를 확인 · 편집하는 사이드 패널. 헤더와 Footer는 고정, 본문만 스크롤한다."
        items={[
          [
            '1. 편집 · 상태 배지 편집, 섹션 2개(첫 섹션만 펼침), Footer 취소 + 저장',
            <PanelStage>
              <Pin
                marks={[
                  ...SP_MARKS,
                  ['1-1', '[data-pin="sec1"] [data-part="header"]'],
                  ['1-2', '[data-pin="planName"]'],
                  ['1-3', '[data-pin="status"]'],
                  ['1-4', '[data-pin="sec2"] [data-part="header"]'],
                ]}
              >
                <SidePanel
                  title="요금제 정보"
                  showBadge
                  badgeLabel="편집"
                  style={{ height: 'auto' }}
                  content={edit}
                  actions={
                    <>
                      <N n="999-1">
                        <Button appearance="base" size="xlarge" label="취소" style={{ flex: 1 }} />
                      </N>
                      <N n="999-2">
                        <Button appearance="primary" size="xlarge" label="저장" style={{ flex: 1 }} />
                      </N>
                    </>
                  }
                />
              </Pin>
            </PanelStage>,
          ],
          [
            '2. 조회 · 상태 배지 조회, Footer 닫기 하나',
            <PanelStage>
              <SidePanel title="요금제 정보" showBadge badgeLabel="조회" style={{ height: 'auto' }} content={view} actions={<Button appearance="base" size="xlarge" label="닫기" style={{ flex: 1 }} />} />
            </PanelStage>,
          ],
        ]}
      />
    );
  },

  sidepanel_search: () => {
    // 스펙: sidePanel 제목 '{대상} 선택' · 단계마다 accordion(basic · medium) 한 칸, 한 번에 한 단계만 펼침.
    // 1. 조건 입력 = textField(medium) + '검색'(square · base · medium) / 선택 단계 = 표(단건 table_basic · 다건 table_multi_select, 정렬 없음).
    // 마친 단계 · 열 수 없는 단계는 접힘 · 비활성, 선택한 값은 접힌 헤더 제목 오른쪽(배지 자리). Footer = 초기화(단건은 전체 폭) [+ 조회(다건)]
    // 번호: 섹션 0 머리 · 1 단계 목록 · 999 Footer · 100 화면 공통(그림 없음)
    const step = (pin: string, title: string, open: boolean, value?: string, body?: ReactNode) => (
      <div data-pin={pin}>
        <Accordion type="basic" size="medium" title={title} listState={open ? 'expanded' : 'collapsed'} state={open ? 'default' : 'disabled'} showBadge={!!value} badgeLabel={value} width="100%">
          {body}
        </Accordion>
      </div>
    );
    const cond = (
      <Row gap={8}>
        <div data-pin="cond" style={{ flex: '1 1 0', minWidth: 0 }}>
          <TextField size="medium" placeholder="전화번호 입력" width="100%" />
        </div>
        <span data-pin="find" style={{ display: 'flex', flexShrink: 0 }}>
          <Button appearance="base" size="medium" label="검색" />
        </span>
      </Row>
    );
    const customers = (
      <div data-pin="custs">
        <Grid
          cols={['고객명', '고객 유형', '가입일']}
          rows={[
            { cells: ['홍*동', '개인', '2019.03.02'] },
            { cells: ['홍*순', '개인', '2021.11.15'] },
            { cells: ['홍*기업', '법인', '2016.06.30'] },
            { cells: ['홍*민', '개인', '2023.01.09'], off: true },
            { cells: ['홍*희', '개인', '2024.07.21'] },
          ]}
        />
      </div>
    );
    const contracts = (
      <div data-pin="contracts">
        <Grid
          check
          cols={['계약번호', '상태', '상품']}
          rows={[
            { cells: ['C-1001', '사용중', '5G'], sel: true },
            { cells: ['C-1002', '사용중', '인터넷'], sel: true },
            { cells: ['C-1003', '정지', 'IPTV'] },
            { cells: ['C-1004', '해지', 'LTE'], off: true },
            { cells: ['C-1005', '사용중', '로밍'] },
          ]}
        />
      </div>
    );
    const reset = <Button appearance="base" size="xlarge" label="초기화" style={{ flex: 1 }} />;
    const query = <Button appearance="primary" size="xlarge" label="조회" style={{ flex: 1 }} />;
    const head = (pin: string) => `[data-pin="${pin}"] [data-part="header"]`;
    const MARKS: Mark[] = [
      ['0', '.ds-side-panel__header'],
      ['0-1', '.ds-side-panel__title'],
      ['0-2', '.ds-side-panel__close', true],
      ['1', '.ds-side-panel__content'],
      ['1-1', head('s1')],
      ['1-2', '[data-pin="cond"]'],
      ['1-3', '[data-pin="find"]'],
      ['1-4', head('s2')],
      ['1-5', '[data-pin="custs"]', 'out'],
      ['1-6', head('s3')],
      ['1-7', '[data-pin="contracts"]', 'out'],
      ['1-7-1', '[data-pin="contracts"] > div > :nth-child(1)', true],
      ['1-7-2', '[data-pin="contracts"] > div > :nth-child(5)', true],
      ['999', '.ds-side-panel__footer'],
    ];
    const panel = (on: string[], steps: ReactNode, multi: boolean) => {
      const n = mk(on);
      return (
        <PanelStage>
          <Pin marks={pins(on, MARKS)}>
            <SidePanel
              title="계약 선택"
              style={{ height: 'auto' }}
              content={<div style={{ display: 'flex', flexDirection: 'column' }}>{steps}</div>}
              actions={
                <>
                  {n('999-1', reset)}
                  {multi ? n('999-2', query) : null}
                </>
              }
            />
          </Pin>
        </PanelStage>
      );
    };
    return (
      <States
        note="검색 · 뎁스 선택으로 대상을 단계별로 좁혀 조회조건에 담는 사이드 패널(단계 = 아코디언 한 칸, 한 번에 한 단계만 펼침)."
        items={[
          [
            '1. 처음부터 · 조건 입력 단계만 펼침, 다음 단계는 접힘 · 비활성, Footer 초기화(전체 폭)',
            panel(
              ['0', '0-1', '0-2', '1', '1-1', '1-2', '1-3', '1-4', '1-6', '999', '999-1'],
              <>
                {step('s1', '1. 조건 입력', true, undefined, cond)}
                {step('s2', '2. 고객 선택', false)}
                {step('s3', '3. 계약 선택', false)}
              </>,
              false,
            ),
          ],
          [
            '2. 고객 선택 · 조건 입력을 마치고 접힌 헤더에 입력 값, 고객 목록 펼침(행 선택, 쓸 수 없는 행 비활성)',
            panel(
              ['1-5'],
              <>
                {step('s1', '1. 조건 입력', false, '010-1234-5678')}
                {step('s2', '2. 고객 선택', true, undefined, customers)}
                {step('s3', '3. 계약 선택', false)}
              </>,
              false,
            ),
          ],
          [
            '3. 다건 선택(다건 업무만) · 마지막 단계에서 체크박스로 여러 건 선택, Footer 초기화 + 조회',
            panel(
              ['1-7', '1-7-1', '1-7-2', '999-2'],
              <>
                {step('s1', '1. 조건 입력', false, '010-1234-5678')}
                {step('s2', '2. 고객 선택', false, '홍*동')}
                {step('s3', '3. 계약 선택', true, undefined, contracts)}
              </>,
              true,
            ),
          ],
        ]}
      />
    );
  },

  alert: () => (
    // 스펙: 제목 · 본문 · 확인 1개(square · primary · large, 오른쪽 끝). 취소 · 닫기 X 없음
    // 번호: 섹션 0 제목 · 1 본문 · 999 확인 버튼 · 100 화면 공통(그림 없음)
    <Mock note="결정 없이 인지만 시키는 정보 Alert. 제목 · 본문 · 확인 1개(취소 · 닫기 X 없음). 딤 클릭 · Esc · 확인 모두 닫힘.">
      <Stage>
        <Pin
          marks={[
            ['0', '.ds-alert__title'],
            ['0-1', '.ds-alert__title'],
            ['1', '.ds-alert__message'],
            ['1-1', '.ds-alert__message', 'out'],
            ['999', '.ds-alert__actions'],
            ['999-1', '.ds-alert__actions > *'],
          ]}
        >
          <Alert title="일괄 처리 결과" message="총 20건 중 18건 처리, 2건 실패. 실패 건은 목록에서 확인 후 다시 시도하세요." actionLabel="확인" />
        </Pin>
      </Stage>
    </Mock>
  ),

  dialog: () => {
    // 스펙: 헤더(제목 + 닫기 X) · 본문 · 푸터(취소 base + 실행: 위험은 danger, 확인은 primary)
    // 번호: 섹션 0 머리 · 1 본문 · 999 푸터 · 100 화면 공통(그림 없음)
    const marks: Mark[] = [
      ['0', '.ds-dialog__header'],
      ['0-1', '.ds-dialog__title'],
      ['0-2', '.ds-dialog__close', true],
      ['1', '.ds-dialog__message'],
      ['1-1', '.ds-dialog__message', 'out'],
      ['999', '.ds-dialog__actions'],
      ['999-1', '.ds-dialog__secondaryAction'],
      ['999-2', '.ds-dialog__primaryAction'],
    ];
    return (
      <States
        note="실행 전에 의사를 묻는 다이얼로그. 딤 클릭으로 닫히지 않고 취소 · 닫기(X) · Esc로만 닫는다."
        items={[
          [
            '1. 위험 Dialog · 되돌릴 수 없는 동작, 실행 버튼 danger',
            <Stage>
              <Pin marks={marks}>
                <Dialog title="항목 삭제" message="선택한 12건이 삭제되며 복구할 수 없습니다." secondaryLabel="취소" primaryLabel="삭제" primaryVariants="danger" />
              </Pin>
            </Stage>,
          ],
          [
            '2. 확인 Dialog · 실행 여부 결정, 실행 버튼 primary',
            <Stage>
              <Dialog
                title="항목 이동"
                message="선택한 3개 항목을 ‘법인 요금제 그룹’으로 이동합니다. 이동하면 대상 그룹의 요금 조건이 함께 적용되며 이전 그룹으로 되돌리려면 다시 이동해야 합니다."
                secondaryLabel="취소"
                primaryLabel="이동"
              />
            </Stage>,
          ],
        ]}
      />
    );
  },

  snackbar: () => {
    // 스펙: 1. Normal · 알림만(버튼 없음) / 2. Action · 전건 성공 · 실행 취소 / 3. Action · 부분 실패 · 오류 내역 보기
    // 번호: 섹션 1 스낵바. 제목과 처리 현황 첫 칸이 같은 왼쪽 끝이라 제목은 1번 그림, 처리 현황 · 액션 · 닫기는 2번 그림에 붙인다
    const st = (first: string, ok: number, err: number) => [
      { tone: 'info' as const, label: first, count: 10 },
      { tone: 'success' as const, label: '정상처리 건수', count: ok },
      { tone: 'danger' as const, label: '오류 건수', count: err },
    ];
    return (
      <States
        note="처리 현황(건수)과 후속 동작(실행 취소 · 오류 내역)이 필요할 때. 알리고 끝나면 토스트를 쓴다. 알림만은 8초 뒤 닫히고, 액션 포함은 닫기 전까지 유지된다."
        items={[
          [
            '1. 알림만(Normal) · 처리 현황만, 버튼 없음',
            <div style={{ display: 'flex' }}>
              <Pin
                marks={[
                  ['1', '[data-part="snackbar"]'],
                  ['1-1', '[data-part="title"]'],
                ]}
              >
                <Snackbar title="요금제 이용 현황" statuses={st('신청 건수', 10, 10)} showAction={false} showClose={false} />
              </Pin>
            </div>,
          ],
          [
            '2. 액션 포함 · 전건 성공 · 오류 0건이면 실행 취소',
            <div style={{ display: 'flex' }}>
              <Pin
                marks={[
                  ['1-2', '[data-part="statusContent"]', 'out'],
                  ['1-2-1', '[data-part="status"]:nth-child(1)', 'top'],
                  ['1-2-2', '[data-part="status"]:nth-child(2)', 'top'],
                  ['1-2-3', '[data-part="status"]:nth-child(3)', 'top'],
                  ['1-3', '[data-part="actionGroup"] > button'],
                  ['1-4', '[data-part="closeBox"]', true],
                ]}
              >
                <Snackbar title="보관 처리 현황" statuses={st('선택 건수', 10, 0)} actionLabel="실행 취소" />
              </Pin>
            </div>,
          ],
          [
            '3. 액션 포함 · 부분 실패 · 오류가 있으면 오류 내역 보기',
            <div style={{ display: 'flex' }}>
              <Snackbar title="보관 처리 현황" statuses={st('선택 건수', 9, 1)} actionLabel="오류 내역 보기" />
            </div>,
          ],
        ]}
      />
    );
  },

  toast: () => (
    // 스펙: toast 컴포넌트를 status 순서(default · success · warning · loading)로 세로 나열, 각 위에 status 캡션. danger는 제외
    // 번호: 섹션 1 토스트(모든 상태를 합친 영역) · 1-1 상태 아이콘(성공 그림) · 1-2 메시지(기본 그림)
    <States
      all
      note="화면을 막지 않고 처리 결과를 한 줄로 알리고 4초 뒤 사라진다. 닫기 · 액션 버튼 없음. 실패는 얼럿, 건수가 갈리면 스낵바."
      items={(
        [
          [[['1-2', '[data-part="message"]']], '1. 기본(default) · 안내 · 진행 시작', 'default', '내려받기를 시작했습니다.'],
          [[['1-1', '[data-part="icon"]', true]], '2. 성공(success) · 저장 · 전송 완료', 'success', '저장했습니다.'],
          [[], '3. 경고(warning) · 일부 제외, 더 할 일 없음', 'warning', '이미 적용된 3건은 제외했습니다.'],
          [[], '4. 로딩(loading) · 처리 진행 중', 'loading', '요금을 다시 계산하고 있습니다.'],
        ] as [Mark[], string, 'default' | 'success' | 'warning' | 'loading', string][]
      ).map(([marks, cap, status, message]): [string, ReactNode] => [
        cap,
        <div style={{ display: 'flex' }}>
          <Pin marks={marks}>
            <Toast status={status} message={message} />
          </Pin>
        </div>,
      ])}
    />
  ),

  popup_fixed: () => {
    // 스펙: modal(small) · 헤더(제목 + 보조 배지 + 닫기) · 본문 Contents Area · 푸터 오른쪽 그룹(상태별 버튼, square · xlarge)
    // 번호: 섹션 0 머리 · 1 본문 · 999 푸터 · 100 화면 공통(그림 없음)
    const h = w(3);
    const btn = (label: string, appearance: 'base' | 'primary' | 'danger') => <Button appearance={appearance} size="xlarge" label={label} />;
    const rows: [string, string, string, BadgeTone, [string, ReactNode][], boolean | string[]][] = [
      ['1. 조회 · 보조 배지 조회(neutral), 푸터 닫기 1개', '전시정보', '조회', 'neutral', [['999-1', btn('닫기', 'base')]], true],
      ['2. 신규 · 보조 배지 신규(info), 푸터 취소 + 등록', '메모', '신규', 'info', [['999-1', btn('취소', 'base')], ['999-2', btn('등록', 'primary')]], ['999-2']],
      ['3. 조회/수정 · 보조 배지 조회/수정(attention), 푸터 취소 + 저장', '전시정보', '조회/수정', 'attention', [['999-1', btn('취소', 'base')], ['999-2', btn('저장', 'primary')]], false],
      ['4. 조회 · 선택 삭제 · 보조 배지 조회(neutral), 푸터 취소 + 삭제(danger)', '전시정보 이력', '조회', 'neutral', [['999-1', btn('취소', 'base')], ['999-2', btn('삭제', 'danger')]], false],
    ];
    return (
      <States
        note="화면 가운데 작은 고정 팝업(화면 너비 약 50%). 보조 정보 확인 · 가벼운 작업. 딤 클릭으로 닫히지 않음. 상태별 배지 · 푸터 버튼 구성."
        items={rows.map(([cap, title, badge, tone, foot, on]): [string, ReactNode] => [
          cap,
          <Stage>
            <Popup on={on} size="small" title={title} badge={badge} tone={tone} body="Contents Area" h={h} foot={foot} />
          </Stage>,
        ])}
      />
    );
  },
};
