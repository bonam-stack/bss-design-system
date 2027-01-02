// SB 블록 미리보기 · 컨텐트 부품 (열 설정 · 값 찾기 · 값 복사 · 처리 대기 · 입력 스택 · 목록 · 카드 · 그래프 · 진행). DS 컴포넌트 + kit · parts 틀로 조립한다.
// 구성 · 간격 · 둥글기 · 버튼 종류는 Figma BSS Block List(catalog/sb-masters)의 값을 토큰으로 옮겼다. Figma에 없는 상태는 캡션에 '(Figma에 없음)'으로 적는다.
// 여기 부품은 상태를 스스로 갖고 있어 직접 해보기(demos/content.tsx)도 그대로 쓴다. 번호는 n(기본 off)을 넘길 때만 붙는다.
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import type { CSSProperties, FC, KeyboardEvent, ReactNode } from 'react';
import { Accordion, Badge, Button, Checkbox, Divider, FilterChip, GridCell, GridHeader, GridText, HelperText, Icon, Label, OptionList, ProgressBar, RemoveChip, SearchField, Select, Switch, TextField, Toast, Tooltip, tok } from '../../../ds';
import type { ProgressBarStatus } from '../../../ds';
import { fieldColors } from '../../../ds/field';
import { textStyle } from '../../../ds/shared';
import { DataGrid, Row, Stack, Text } from '../kit';
import { Out, States, line, mk, off, w } from './parts';
import type { Nf } from './parts';

// ---------- 공통 ----------

/** 견본 상자 (폭 500 · 둥글기 12 · 여백 24) */
const W500 = w(12.5);
export const Box = ({ children, tone = 'base', gap = 'space-32', style }: { children: ReactNode; tone?: 'base' | 'faint'; gap?: string; style?: CSSProperties }) => (
  <div style={{ boxSizing: 'border-box', width: W500, maxWidth: '100%', padding: tok('space-24'), border: line, borderRadius: tok('radius-12'), background: tok(tone === 'faint' ? 'color-bg-neutral-faint' : 'color-bg-base'), display: 'flex', flexDirection: 'column', gap: tok(gap), ...style }}>{children}</div>
);
const bareBtn: CSSProperties = { margin: 0, padding: 0, border: 0, background: 'transparent', font: 'inherit', textAlign: 'left', cursor: 'pointer', boxSizing: 'border-box' };
/** 가로 구분선 (줄 높이가 끼지 않게 상자로 감쌈) */
const Hr = () => <div style={{ display: 'flex', width: '100%' }}><Divider length="100%" /></div>;
const T13 = ({ children, tone = 'color-fg-neutral-muted-default', w: wt = 400, style }: { children: ReactNode; tone?: string; w?: 400 | 500; style?: CSSProperties }) => <span style={{ ...textStyle(`label-13-${wt}`), color: tok(tone), whiteSpace: 'nowrap', ...style }}>{children}</span>;
/** 라벨 · 값 (dataItem 토큰, 가로는 라벨 폭 고정) */
export const Item = ({ k, v, column, children }: { k: string; v?: ReactNode; column?: boolean; children?: ReactNode }) => (
  <div style={{ display: 'flex', flexDirection: column ? 'column' : 'row', alignItems: column ? 'flex-start' : 'center', gap: tok(column ? 'space-4' : 'space-12'), minWidth: 0 }}>
    <span style={{ ...textStyle('label-14-400'), color: tok('data-item-label-color-fg-default'), width: column ? undefined : tok('size-72'), flexShrink: 0 }}>{k}</span>
    <span style={{ ...textStyle('label-14-600'), color: tok('data-item-value-color-fg-default'), minWidth: 0, display: 'flex', alignItems: 'center', gap: tok('space-4') }}>{v ?? '-'}{children}</span>
  </div>
);

// ---------- column_setting ----------

export const COLUMNS = ['서비스번호', '고객명', '요금제', '가입일', '상태', '약정', '단말', '회선번호', '할인', '납부방법', '청구지', '개통점', '비고'];
export const FIXED_COLS = ['서비스번호', '고객명'];
export const BASE_COLS = COLUMNS.slice(0, 7);
/** 컬럼 표시 설정 팝오버 (폭 274 · 높이 400): 제목 · 개수 / 전체 선택 / 목록(안에서 스크롤) / 초기화 · 취소 · 적용 */
export function ColumnPanel({ applied = BASE_COLS, initial, onApply, onCancel, n = off }: { applied?: string[]; initial?: string[]; onApply?: (cols: string[]) => void; onCancel?: () => void; n?: Nf }) {
  const [sel, setSel] = useState(initial ?? applied);
  const same = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  const free = COLUMNS.filter((c) => !FIXED_COLS.includes(c));
  const picked = free.filter((c) => sel.includes(c)).length;
  return (
    <div role="dialog" aria-label="컬럼 표시 설정" style={{ boxSizing: 'border-box', width: tok('size-274'), height: w(10), display: 'flex', flexDirection: 'column', background: tok('color-bg-base'), border: line, borderRadius: tok('radius-6'), boxShadow: tok('shadow-medium'), overflow: 'hidden' }}>
      {n(
        '1-1',
        <Row justify="space-between" style={{ padding: `${tok('space-16')} ${tok('space-16')} ${tok('space-12')}` }}>
          <span style={{ ...textStyle('title-16-700'), color: tok('color-fg-neutral-strongest') }}>컬럼 표시 설정</span>
          <Text size={14} weight={500}>
            {COLUMNS.length}개 중 <Text size={14} weight={500} tone="brand">{sel.length}</Text>개
          </Text>
        </Row>,
      )}
      <div style={{ position: 'relative', flex: '1 1 0', minHeight: 0, display: 'flex' }}>
      {/* 목록 번호는 보이는 자리에만 (목록 자체는 안에서 스크롤되어 상자 밖까지 길다) */}
      {n('1-3', <span aria-hidden="true" style={{ position: 'absolute', left: tok('space-16'), right: tok('space-20'), top: tok('size-52'), bottom: 0, pointerEvents: 'none' }} />)}
      <div style={{ flex: '1 1 0', overflowY: 'auto', padding: `${tok('space-4')} ${tok('space-20')} ${tok('space-12')} ${tok('space-16')}` }}>
        {n(
          '1-2',
          <div style={{ padding: `${tok('space-6')} 0 ${tok('space-10')}` }}>
            <Checkbox label="전체 선택" selection={picked === 0 ? 'unchecked' : picked === free.length ? 'checked' : 'indeterminate'} onSelectionChange={() => setSel(picked === free.length ? FIXED_COLS : COLUMNS)} />
          </div>,
        )}
        <Hr />
        <Stack gap={12} align="flex-start" style={{ paddingTop: tok('space-12') }}>
            {COLUMNS.map((c) => {
              const box = <Checkbox label={c} disabled={FIXED_COLS.includes(c)} selection={sel.includes(c) ? 'checked' : 'unchecked'} onSelectionChange={(s) => setSel(s === 'checked' ? COLUMNS.filter((x) => x === c || sel.includes(x)) : sel.filter((x) => x !== c))} />;
              return <Fragment key={c}>{c === '상태' ? n('1-3-1', box) : box}</Fragment>;
            })}
        </Stack>
      </div>
      </div>
      {n(
        '1-4',
        <Row justify="space-between" style={{ borderTop: line, padding: `${tok('space-12')} ${tok('space-16')}` }}>
          {n('1-4-1', <Button type="text" appearance="base" size="medium" label="초기화" showLeadingIcon leadingIcon="line/retry" onClick={() => setSel(BASE_COLS)} />)}
          <Row gap={8}>
            {n('1-4-2', <Button appearance="base" size="medium" label="취소" onClick={onCancel} />)}
            {n('1-4-3', <Button appearance="primary" size="medium" label="적용" disabled={same(sel, applied)} onClick={() => onApply?.(sel)} />)}
          </Row>
        </Row>,
      )}
    </div>
  );
}

// ---------- value_find ----------

export type Org = { name: string; up: string; code: string };
export const ORGS: Org[] = [
  ['강남지점', '수도권본부', 'D1001'],
  ['강동지점', '수도권본부', 'D1002'],
  ['강북지점', '수도권본부', 'D1003'],
  ['강서영업센터', '수도권본부', 'D1010'],
  ['분당영업센터', '수도권본부', 'D1201'],
  ['부산지점', '영남본부', 'D2001'],
  ['대구지점', '영남본부', 'D2101'],
  ['광주지점', '호남본부', 'D3001'],
  ['대전지점', '충청본부', 'D4001'],
].map(([name, up, code]) => ({ name, up, code }));
/** 사용자 (승인자 찾기). Figma 값 찾아 입력하기_v2.6 예시(TC-AutoCompleteField · 라벨 '승인자')의 후보를 따름 — 같은 이름이 있어 소속으로 가린다 */
export const PEOPLE: Org[] = [
  ['홍길동', '고객지원팀', 'U0001'],
  ['홍길동', '영업1팀', 'U0002'],
  ['김민준', '영업2팀', 'U0003'],
  ['김민준', '부산고객센터', 'U0004'],
  ['김서연', '강남고객센터', 'U0005'],
  ['김지훈', '영업기획팀', 'U0006'],
  ['김하은', '고객지원팀', 'U0007'],
  ['이수진', '영업1팀', 'U0008'],
  ['박서준', '강남고객센터', 'U0009'],
].map(([name, up, code]) => ({ name, up, code }));
/** 명칭은 일부 일치, 코드는 앞부분 일치 (가이드 값 찾아 입력하기 › 자동완성 › 검색어) */
const hits = (q: string, data: Org[]) => data.filter((o) => !q || o.name.includes(q) || o.code.toLowerCase().startsWith(q.toLowerCase()));
/** 정해진 값의 표시: 명칭(기본). 같은 명칭이 있는 대상은 명칭 뒤에 구분값을 붙인다 (예. 홍길동 (고객지원팀)) — 코드는 구분값으로 쓰지 않는다 */
export const shown = (o: Org, data: Org[]) => (data.some((x) => x !== o && x.name === o.name) ? `${o.name} (${o.up})` : o.name);
/** 승인자 찾기 입력 (Figma 예시의 라벨 · 대상) */
export const APPROVER = { label: '승인자', data: PEOPLE, placeholder: '이름 또는 사용자 ID' };

/** 찾은 글자 강조 (글자 크기 · 색은 목록 항목을 그대로 받고 일치 구간만 브랜드 색) */
const Hit = ({ text, q }: { text: string; q: string }) => {
  const i = q ? text.indexOf(q) : -1;
  return <span style={{ whiteSpace: 'nowrap' }}>{i < 0 ? text : <>{text.slice(0, i)}<span style={{ color: tok('color-fg-brand-strong-default') }}>{q}</span>{text.slice(i + q.length)}</>}</span>;
};
/** 후보 한 줄: 명칭(일치 구간 강조) · 보조값(소속 · 상위 조직, 코드) · 이미 고른 후보의 '선택됨' */
const Cand = ({ o, q, on }: { o: Org; q: string; on: boolean }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: tok('space-8'), minWidth: 0 }}>
    <Hit text={o.name} q={q} />
    <span style={{ ...textStyle('label-14-400'), color: tok('color-fg-neutral-muted-default'), flex: '1 1 0', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.up} · {o.code}</span>
    {on ? <span style={{ ...textStyle('label-14-500'), color: tok('color-fg-brand-strong-default'), whiteSpace: 'nowrap' }}>선택됨</span> : null}
  </span>
);
/** 후보 최대 개수 (넘치면 [더 찾기]에 전체 건수) */
const MAX_CAND = 5;
/**
 * 자동완성 후보 목록: 후보는 DS OptionList(type suggestion · Figma _Item/AutoComplete/Option 자리), 목록 끝에 결과 없음 문구 · 구분선 · [더 찾기].
 * OptionList에 끝 줄 자리가 없어 같은 목록 토큰(select-list-*)의 틀로 감싸고, 안의 OptionList는 제 그림자 · 여백을 끈다.
 * act = 방향키로 가리킨 후보(-1 없음, 포커스는 입력란에 둔 채 aria-activedescendant로 알린다)
 */
function Options({ id, L, q, sel, act, onPick, onMore, n, float }: { id: string; L: Org[]; q: string; sel: string[]; act: number; onPick: (o: Org) => void; onMore?: () => void; n: Nf; float?: boolean }) {
  const top = L.slice(0, MAX_CAND);
  return (
    <div style={{ ...(float ? { position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 5 } : {}), boxSizing: 'border-box', display: 'flex', flexDirection: 'column', marginTop: tok('select-list-space-offset'), padding: `${tok('select-list-space-padding-y')} ${tok('select-list-space-padding-x')}`, borderRadius: tok('select-list-radius'), background: tok('select-list-color-bg-default'), boxShadow: tok('select-list-shadow') }}>
      {top.length ? (
        n(
          '1-1-1',
          <OptionList
            id={id}
            aria-label="후보"
            type="suggestion"
            size="large"
            width="100%"
            rows={0}
            tabIndex={-1}
            showScrollbar={false}
            options={top.map((o) => ({ value: o.code, label: o.name }))}
            activeIndex={act}
            onChange={(c) => {
              const o = top.find((x) => x.code === c);
              if (o) onPick(o);
            }}
            renderLabel={(_, i) => <Cand o={top[i]} q={q} on={sel.includes(top[i].code)} />}
            style={{ padding: 0, boxShadow: 'none' }}
          />,
        )
      ) : (
        <div role="status" style={{ padding: `${tok('space-12')} ${tok('select-option-space-padding-x')}` }}>
          <Text size={14} tone="faint">일치하는 항목이 없습니다</Text>
        </div>
      )}
      <Hr />
      <div style={{ padding: `${tok('space-8')} ${tok('select-option-space-padding-x')} ${tok('space-4')}` }} onMouseDown={(e) => e.preventDefault()}>
        {n('1-1-2', <Button type="text" appearance="accent" size="medium" label={L.length > MAX_CAND ? `더 찾기 (${L.length}건)` : '더 찾기'} onClick={onMore} />)}
      </div>
    </div>
  );
}

/**
 * 값 찾기 입력 (Figma TC-AutoCompleteField): 단일은 SearchField, 다중은 칩을 담는 입력란(DS에 다중 선택 입력란이 없어 field 토큰으로 그림) + 오른쪽 찾기 버튼.
 * 후보는 입력란 아래 OptionList(Options). 위 · 아래 방향키로 후보를 옮기고 Enter로 고르며, Esc는 후보 목록만 닫는다.
 * data = 찾는 대상(기본 조직), placeholder = 입력란 안내. 정해진 값은 명칭으로, 같은 명칭이 있으면 구분값을 붙여 보인다(shown).
 * onFind = 찾기 팝업 열기(입력한 글자를 넘긴다). 값 · 열림은 처음 값만 받고 스스로 바꾼다. sel · onSel로 밖에서 값을 정한다.
 */
export function ValueFind({ label = '담당 조직', data = ORGS, placeholder = '조직명 또는 코드', multi, sel, onSel, q0 = '', open0 = false, miss0 = false, expanded0 = false, onFind, noButton, float, n = off, chipN = off, state }: { label?: string; data?: Org[]; placeholder?: string; multi?: boolean; sel: string[]; onSel?: (codes: string[]) => void; q0?: string; open0?: boolean; miss0?: boolean; expanded0?: boolean; onFind?: (q: string) => void; noButton?: boolean; float?: boolean; n?: Nf; chipN?: Nf; state?: 'focus' }) {
  const [q, setQ] = useState(q0);
  const [open, setOpen] = useState(open0);
  const [miss, setMiss] = useState(miss0);
  const [wide, setWide] = useState(expanded0);
  // 방향키로 가리킨 후보 (-1 없음). 글자가 바뀌거나 목록이 닫히면 지운다
  const [act, setAct] = useState(-1);
  const listId = useId();
  // 값이 정해지면(찾기 팝업 포함) 입력하던 글자와 오류를 지운다
  const picked = sel.join();
  const [seen, setSeen] = useState(picked);
  useEffect(() => {
    if (picked === seen) return;
    setSeen(picked);
    if (picked) (setQ(''), setMiss(false));
  }, [picked, seen]);
  const names = sel.map((c) => data.find((o) => o.code === c)!).filter(Boolean);
  const set = (x: string[]) => onSel?.(x);
  const showList = open && (!!q || !!multi);
  const L = hits(q.trim(), data);
  const top = Math.min(L.length, MAX_CAND);
  // onSel이 없는 상태 그림은 읽기 전용: 고르기 · 찾기 · 더 보기 · Esc · 입력으로 그림이 바뀌지 않게 한다
  const pick = (o: Org) => {
    if (!onSel) return;
    setMiss(false);
    setAct(-1);
    if (multi) {
      set(sel.includes(o.code) ? sel.filter((c) => c !== o.code) : [...sel, o.code]);
      setQ('');
    } else {
      set([o.code]);
      setQ('');
      setOpen(false);
    }
  };
  const leave = () => {
    if (!onSel) return;
    setOpen(false);
    setWide(false);
    setAct(-1);
    const exact = data.find((o) => o.code.toLowerCase() === q.trim().toLowerCase());
    if (exact) (setMiss(false), setQ(''), set(multi ? [...new Set([...sel, exact.code])] : [exact.code]));
    else setMiss(!!q.trim());
  };
  /** Enter: 가리킨 후보가 있으면 그것, 없으면 아직 고르지 않은 첫 후보 */
  const enter = () => {
    if (showList && act >= 0 && act < top) return pick(L[act]);
    const first = L.find((o) => !sel.includes(o.code));
    if (q.trim() && first) pick(first);
  };
  /** 위 · 아래 방향키로 후보를 옮기고, Esc는 후보 목록만 닫는다 (처리한 Esc는 표시 — 디스크립션 창이 함께 닫히지 않게). 목록이 닫혀 있으면 바깥으로 */
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!onSel || e.nativeEvent.isComposing) return;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && showList && top) {
      e.preventDefault();
      const down = e.key === 'ArrowDown';
      setAct((a) => (down ? (a + 1) % top : a <= 0 ? top - 1 : a - 1));
    } else if (e.key === 'Escape' && showList) {
      e.preventDefault();
      setOpen(false);
      setAct(-1);
    }
  };
  const typed = (x: string) => (setQ(x), setOpen(!!x || !!multi), setMiss(false), setAct(-1));
  const find = () => {
    if (onSel) setOpen(false);
    onFind?.(q);
  };
  // 입력란과 후보 목록 잇기 (가리킨 후보는 포커스를 입력란에 둔 채 aria-activedescendant로)
  const combo = { 'aria-autocomplete': 'list' as const, 'aria-controls': showList && top ? listId : undefined, 'aria-activedescendant': showList && act >= 0 && act < top ? `${listId}-opt-${act}` : undefined };
  const few = !wide && !open && names.length > 2;
  const c = fieldColors(wide || open || state === 'focus' ? 'focus' : 'default', 'none', miss);
  const chips = (few ? names.slice(0, 2) : names).map((o, i) => {
    const chip = <RemoveChip label={shown(o, data)} removeLabel={`${shown(o, data)} 삭제`} onRemove={() => set(sel.filter((x) => x !== o.code))} />;
    return <Fragment key={o.code}>{i === 0 ? chipN('1-3-1', chip) : chip}</Fragment>;
  });
  // 번호를 붙이는 그림은 배지가 라벨을 가리지 않게 라벨과 입력란 사이를 조금 더 띄운다
  const field = multi ? (
    <Stack gap={chipN === off ? 8 : 24}>
      <Row gap={6}>
        <Label emphasis="subtle" label={label} />
        {names.length ? <T13 w={500} tone="color-fg-brand-strong-default">{names.length}곳 선택</T13> : null}
      </Row>
      {chipN(
        '1-3',
        <div
          onMouseDown={(e) => (e.target as HTMLElement).tagName !== 'INPUT' && e.preventDefault()}
          onClick={(e) => onSel && !(e.target as HTMLElement).closest('button') && (setWide(true), e.currentTarget.querySelector('input')?.focus())}
          style={{ boxSizing: 'border-box', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: tok('space-8'), minHeight: tok('size-40'), maxHeight: w(3.8), overflowY: 'auto', padding: `${tok('space-4')} ${tok('space-14')}`, borderRadius: tok('radius-6'), background: c.background, boxShadow: `inset 0 0 0 ${tok('border-width-1')} ${c.border}`, outline: c.ring }}
        >
          <Icon name="line/search" size={tok('size-icon-medium')} color={tok('color-fg-neutral-strong-default')} />
          {chips}
          {few ? chipN('1-3-2', <Button type="text" appearance="accent" size="medium" label={`+${names.length - 2}`} showTrailingIcon trailingIcon="line/chevron-down" aria-label={`${names.length - 2}곳 더 보기`} onClick={() => onSel && setWide(true)} />) : null}
          {few ? null : (
            <input
              aria-label={`${label} 찾기`}
              {...combo}
              autoFocus={wide && !!onSel}
              value={q}
              readOnly={!onSel}
              tabIndex={onSel ? undefined : -1}
              placeholder={names.length ? undefined : placeholder}
              onChange={(e) => typed(e.target.value)}
              onFocus={() => onSel && setOpen(true)}
              onBlur={leave}
              onKeyDown={(e) => (e.key === 'Enter' && !e.nativeEvent.isComposing ? enter() : keys(e))}
              style={{ ...textStyle('label-16-400'), flex: '1 1 0', minWidth: tok('size-64'), margin: 0, padding: 0, border: 0, outline: 'none', background: 'transparent', color: tok('color-fg-neutral-strong-default') }}
            />
          )}
        </div>,
      )}
      {miss ? <HelperText state="error" message="목록에서 선택해 주세요" /> : null}
    </Stack>
  ) : (
    <SearchField
      showLabel
      label={label}
      placeholder={placeholder}
      width="100%"
      size="large"
      state={state ? 'typing' : undefined}
      value={q || (names[0] ? shown(names[0], data) : '')}
      invalid={miss}
      showHelperText={miss}
      helperText="목록에서 선택해 주세요"
      {...combo}
      // 정해진 값을 고치기 시작하면 값을 풀고 다시 고르게 한다
      onChange={(x) => onSel && (typed(x), sel.length && set([]))}
      onSearch={enter}
      onBlur={leave}
      onKeyDown={keys}
    />
  );
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-8'), width: w(11.7), maxWidth: '100%' }}>
      {n(
        '1-1',
        <div style={{ position: 'relative', flex: '1 1 0', minWidth: 0 }}>
          {field}
          {showList ? <Options id={listId} L={L} q={q.trim()} sel={sel} act={act} onPick={pick} onMore={find} n={n} float={float} /> : null}
        </div>,
      )}
      {noButton ? null : (
        <div style={{ paddingTop: tok('size-28') }}>{n('1-2', <Button type="icon" appearance="secondary" size="large" icon="line/external-link" label="찾기" onClick={find} />)}</div>
      )}
    </div>
  );
}

// ---------- value_copy ----------

/** 값 뒤 복사 아이콘 (아이콘 16). 마우스를 올리면 툴팁 '복사' */
export function CopyIcon({ name, onCopy, tip = false }: { name: string; onCopy?: () => void; tip?: boolean }) {
  const [over, setOver] = useState(false);
  return (
    <span style={{ position: 'relative', display: 'inline-flex', flexShrink: 0 }} onMouseEnter={() => setOver(true)} onMouseLeave={() => setOver(false)} onFocus={() => setOver(true)} onBlur={() => setOver(false)}>
      <Button type="iconPlain" size="medium" icon="line/copy" label={`${name} 복사`} onClick={onCopy} />
      {over || tip ? (
        <span style={{ position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)', paddingBottom: tok('space-8'), zIndex: 5, whiteSpace: 'nowrap', pointerEvents: 'none' }}>
          <Tooltip text="복사" placement="top" align="center" />
        </span>
      ) : null}
    </span>
  );
}
type OnCopy = (v: string) => void;
export const COPY_ROWS = [
  ['강남지점', '02-1234-5678', '서울특별시 강남구 테헤란로 152 강남파이낸스센터 27층 고객지원팀'],
  ['분당영업센터', '031-9876-5432', '경기도 성남시 분당구 판교역로 166'],
  ['부산지점', '', '부산광역시 부산진구 중앙대로 640'],
];
export const CopyTable = ({ onCopy, n = off }: { onCopy?: OnCopy; n?: Nf }) => (
  <DataGrid
    cols={[{ label: '조직' }, { label: '대표번호' }, { label: '주소', w: 'minmax(0, 1.6fr)' }]}
    rows={COPY_ROWS.map((r, ri) =>
      r.map((v, i) => {
        if (!i) return v;
        if (!v) return '-';
        const icon = <CopyIcon name={i === 1 ? '대표번호' : '주소'} onCopy={() => onCopy?.(v)} />;
        return (
          <span key={i} style={{ display: 'flex', alignItems: 'center', gap: tok('space-4'), minWidth: 0 }}>
            <span title={v} style={{ ...textStyle('label-14-400'), color: tok('table-cell-color-fg-default'), minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v}</span>
            {ri === 0 && i === 1 ? n('1-1-1', icon) : icon}
          </span>
        );
      }),
    )}
  />
);
export const CopyItems = ({ onCopy, n = off, column, tip }: { onCopy?: OnCopy; n?: Nf; column?: boolean; tip?: boolean }) => (
  <Row gap={40} align="flex-start">
    {[['접수번호', 'REQ-20261222-0148'], ['문의처', '02-1234-5678']].map(([k, v], i) => (
      <Item key={k} k={k} v={v} column={column}>
        {i ? <CopyIcon name={k} onCopy={() => onCopy?.(v)} /> : n('1-2-1', <CopyIcon name={k} tip={tip} onCopy={() => onCopy?.(v)} />)}
      </Item>
    ))}
  </Row>
);
export function CopyField({ onCopy, n = off, state }: { onCopy?: OnCopy; n?: Nf; state?: 'typing' }) {
  const [v, setV] = useState('https://tshop.example/order/148');
  return (
    <div style={{ position: 'relative', width: w(6) }}>
      <TextField width="100%" size="large" label="신청 링크" showLabel value={v} onChange={setV} showClear={false} state={state} showHelperText helperText="고객에게 문자로 보낼 주소입니다." />
      {v ? (
        <span style={{ position: 'absolute', top: `calc(${tok('size-28')} + ${tok('space-4')})`, right: tok('space-4'), height: tok('size-32'), display: 'flex', alignItems: 'center', padding: `0 ${tok('space-8')}`, background: tok('color-bg-base') }}>{n('1-3-1', <CopyIcon name="신청 링크" onCopy={() => onCopy?.(v)} />)}</span>
      ) : null}
    </div>
  );
}

// ---------- form_input_wait ----------

export type WaitStatus = 'before' | 'wait' | 'done' | 'late';
export const clock = (s: number) => `${Math.floor(s / 60)} : ${String(s % 60).padStart(2, '0')}`;
const DoneBox = ({ children }: { children: ReactNode }) => (
  <div role="status" style={{ boxSizing: 'border-box', display: 'flex', alignItems: 'center', width: w(13), height: tok('size-40'), padding: `0 ${tok('space-14')}`, border: line, borderRadius: tok('radius-6'), background: tok('color-bg-success-faint') }}>
    <span style={{ ...textStyle('label-16-400'), color: tok('color-fg-success-strongest') }}>{children}</span>
  </div>
);
const Remain = ({ left, onResend, n, k }: { left: number; onResend?: () => void; n: Nf; k: string }) =>
  n(
    k,
    <Row gap={14} style={{ flexShrink: 0 }}>
      <T13 w={500} tone={left ? 'color-fg-brand-strong-default' : 'color-fg-danger-strong'}>{clock(left)}</T13>
      <Button type="text" appearance="base" size="medium" label="재발송" showUnderline onClick={onResend} />
    </Row>,
  );
/** 기본형: 입력란 + 버튼(인증번호 발송 → 인증 확인) + 남은 시간 · 재발송. 완료되면 입력란 자리가 '인증 완료' */
export function WaitField({ status, code = '', onCode, left = 0, error, onSend, onCheck, n = off }: { status: WaitStatus; code?: string; onCode?: (v: string) => void; left?: number; error?: string; onSend?: () => void; onCheck?: () => void; n?: Nf }) {
  if (status === 'done')
    return (
      <Stack gap={8}>
        <Label label="인증번호" />
        <DoneBox>인증 완료</DoneBox>
      </Stack>
    );
  const on = status !== 'before';
  return (
    <Stack gap={8}>
      <Label label="인증번호" />
      <Row gap={8} align="flex-start">
        {n('1-1-1', <TextField aria-label="인증번호" width={w(13)} size="large" placeholder="인증번호 6자리" inputMode="numeric" maxLength={6} disabled={!on || !left} value={code} onChange={(v) => onCode?.(v.replace(/\D/g, ''))} invalid={!!error} showHelperText={!!error} helperText={error} />)}
        {on ? n('1-1-3', <Button appearance="base" size="large" label="인증 확인" disabled={code.length < 6 || !left} onClick={onCheck} />) : n('1-1-2', <Button appearance="base" size="large" label="인증번호 발송" onClick={onSend} />)}
        {on ? <div style={{ height: tok('size-40'), display: 'flex', alignItems: 'center' }}><Remain left={left} onResend={onSend} n={n} k="1-1-4" /></div> : null}
      </Row>
    </Stack>
  );
}
export type WaitRow = { name: string; status: WaitStatus; code: string; left: number; error?: string };
const WAIT_BADGE = { before: ['neutral', '미인증'], wait: ['info', '진행 중'], late: ['danger', '시간 초과'], done: ['success', '완료'] } as const;
/** 약식: 테이블 셀 안에서 요청 → 입력 → 확인, 결과는 상태 열 */
export const WaitTable = ({ rows, onSend, onCode, onCheck, n = off }: { rows: WaitRow[]; onSend?: (i: number) => void; onCode?: (i: number, v: string) => void; onCheck?: (i: number) => void; n?: Nf }) => (
  <div style={{ display: 'grid', gridTemplateColumns: `${w(3.5)} minmax(0, 1fr) ${w(3.5)}`, minWidth: 0 }}>
    <GridHeader label="대상" showSort={false} width="100%" />
    <GridHeader label="인증" showSort={false} width="100%" />
    <GridHeader label="상태" align="center" showSort={false} width="100%" />
    {rows.map((r, i) => {
      const first = rows.findIndex((x) => x.status === r.status) === i ? n : off;
      return (
        <Fragment key={r.name}>
          <GridCell size="large" width="100%"><GridText text={r.name} /></GridCell>
          <GridCell size="large" width="100%" invalid={!!r.error}>
            {r.status === 'done' ? (
              <GridText text="인증 완료" />
            ) : r.status === 'before' ? (
              first('1-2-1', <Button appearance="base" size="medium" label="인증번호 요청" onClick={() => onSend?.(i)} />)
            ) : (
              <Row gap={8} style={{ flex: '1 1 0' }}>
                {(r.status === 'wait' ? first : off)('1-2-2', <TextField aria-label={`${r.name} 인증번호`} title={r.error} width={w(6)} size="medium" placeholder="인증번호 6자리" inputMode="numeric" maxLength={6} disabled={r.status === 'late'} invalid={!!r.error} value={r.code} onChange={(v) => onCode?.(i, v.replace(/\D/g, ''))} />)}
                {(r.status === 'wait' ? first : off)('1-2-3', <Button appearance="base" size="medium" label="확인" disabled={r.status === 'late' || r.code.length < 6} onClick={() => onCheck?.(i)} />)}
                <Remain left={r.left} onResend={() => onSend?.(i)} n={r.status === 'wait' ? first : off} k="1-2-4" />
                {r.error ? <T13 tone="color-fg-danger-strong">{r.error}</T13> : null}
              </Row>
            )}
          </GridCell>
          <GridCell size="large" align="center" width="100%">
            <span style={{ display: 'flex', justifyContent: 'center', width: '100%' }}><Badge type="basic" tone={WAIT_BADGE[r.status][0]} label={WAIT_BADGE[r.status][1]} /></span>
          </GridCell>
        </Fragment>
      );
    })}
  </div>
);

// ---------- form_input_stack ----------
// Figma: BSS Block List › 특이데이터입력 › <입력 스택> · <입력 테이블> (설명 글 없음 — 규칙은 UX 패턴 가이드 특이 데이터 입력 › 입력 스택 · 입력 테이블)
//   한 줄(list → gap 18): Select(required · medium 184, 첫 줄만 showLabel 'Label 1/5') · TextField(showClear · medium 173) · Button icon · danger · medium(36)
//   묶음 사이 ↓ gap 13. 입력 스택 끝 줄: Button secondary · small '추가'(앞 아이콘) + Label subtle '최대 5개'. 입력 테이블 끝: Button secondary · small '행 추가'(앞 아이콘) 오른쪽 정렬
//   간격 18 · 13은 토큰이 없어 가까운 space-16 · space-12로 둔다

/** 묶음(행) 하나: 고른 종류(셀렉트 · 필수) + 입력값 */
export type StackRow = { id: number; kind: string; text: string };
export const rowsOf = (L: [string, string][]): StackRow[] => L.map(([kind, text], i) => ({ id: i + 1, kind, text }));
/** 입력 스택 예시: 비상 연락처 (최소 1건 · 최대 5개 — Figma 예시 '최대 5개') */
export const STACK_MIN = 1;
export const STACK_MAX = 5;
const REL = ['배우자', '자녀', '부모', '형제자매', '기타'];
/** 입력 테이블 예시: 연락처 (가이드 예. 연락처 · 고정 행형은 휴대폰 · 자택 · 회사) */
export const TEL = ['휴대폰', '자택', '회사'];
const SEL_W = w(4.6);
/** 번호 상자: 내용 폭만큼 두고, 오른쪽 끝 삭제 버튼(36)보다 긴 하위 번호 배지가 상자 밖으로 나가지 않게 오른쪽을 조금 띄운다 */
const STACK_OUT: CSSProperties = { alignSelf: 'flex-start', paddingRight: tok('space-12') };
const TXT_W = w(4.3);

/** 새 묶음(행)을 더하거나 뺀 뒤 그 자리의 첫 필드로 포커스를 옮긴다 (가이드: '추가'를 누르면 빈 묶음이 생기고 첫 필드로 포커스) */
function useRowFocus(rows: StackRow[]) {
  const refs = useRef(new Map<number, HTMLElement>());
  const [want, setWant] = useState<number | null>(null);
  useEffect(() => {
    if (want === null) return;
    refs.current.get(want)?.focus();
    setWant(null);
  }, [want, rows]);
  const bind = (id: number) => (el: HTMLElement | null) => {
    if (el) refs.current.set(id, el);
    else refs.current.delete(id);
  };
  return { bind, focus: setWant };
}
/** 묶음 더하기 · 빼기 (onRows가 없으면 상태 그림 — 그대로 둔다) */
function rowOps(rows: StackRow[], onRows: ((r: StackRow[]) => void) | undefined, focus: (id: number) => void) {
  const add = () => {
    if (!onRows) return;
    const id = Math.max(0, ...rows.map((r) => r.id)) + 1;
    onRows([...rows, { id, kind: '', text: '' }]);
    focus(id);
  };
  const del = (i: number) => {
    if (!onRows) return;
    const next = rows.filter((_, k) => k !== i);
    onRows(next);
    if (next.length) focus(next[Math.min(i, next.length - 1)].id);
  };
  const put = (i: number, p: Partial<StackRow>) => onRows?.(rows.map((r, k) => (k === i ? { ...r, ...p } : r)));
  return { add, del, put };
}

/** 묶음(행) 한 줄: 셀렉트(필수) · 입력란(값 삭제 아이콘) · 삭제. label을 주면 셀렉트 위에 라벨(첫 묶음). 묶음마다 저장 버튼은 두지 않는다(받은 값은 화면 CTA로 확정) */
function StackLine({ name, row, label, kinds, kindName, textName, ph, canDel, bind, put, onDel, n = off, delK }: { name: string; row: StackRow; label?: string; kinds: string[]; kindName: string; textName: string; ph: string; canDel: boolean; bind: (el: HTMLElement | null) => void; put: (p: Partial<StackRow>) => void; onDel: () => void; n?: Nf; delK?: string }) {
  const del = <Button type="icon" appearance="danger" size="medium" icon="line/delete" label={`${name} 삭제`} disabled={!canDel} onClick={onDel} />;
  return (
    <Row gap={16} align="flex-end">
      <Select ref={bind} size="medium" importance="required" showLabel={!!label} label={label} aria-label={label ? undefined : `${name} ${kindName}`} options={kinds} placeholder={`${kindName} 선택`} value={row.kind} onChange={(kind) => put({ kind })} width={SEL_W} minWidth={0} />
      <TextField size="medium" aria-label={`${name} ${textName}`} placeholder={ph} inputMode="tel" value={row.text} onChange={(text) => put({ text })} width={TXT_W} />
      {delK ? n(delK, del) : del}
    </Row>
  );
}

/**
 * 입력 스택 (상한 있음 · max null이면 상한 없음): 같은 묶음을 위에서 아래로 쌓고 마지막 묶음 아래에 [추가] · 상한 표기. 첫 묶음 라벨에 지금 건수 / 상한.
 * 처음부터 최소 건수만큼 묶음을 두고, 최소 건수만큼 남으면 모든 삭제를, 상한에 이르면 [추가]를 비활성으로 둔다.
 */
export function InputStack({ rows, onRows, title = '비상 연락처', min = STACK_MIN, max = STACK_MAX, n = off }: { rows: StackRow[]; onRows?: (r: StackRow[]) => void; title?: string; min?: number; max?: number | null; n?: Nf }) {
  const { bind, focus } = useRowFocus(rows);
  const { add, del, put } = rowOps(rows, onRows, focus);
  // 상한 없음(max null): 첫 묶음 라벨은 지금 건수만, 상한 표기 없음, [추가]는 늘 활성 (AI 판단 — 가이드 기본 정책 4 'Title과 건수')
  const full = max != null && rows.length >= max;
  return (
    <div role="group" aria-label={title} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), width: 'max-content', maxWidth: '100%' }}>
      {rows.map((r, i) => {
        const el = <StackLine key={r.id} name={`${title} ${i + 1}`} row={r} label={i ? undefined : max != null ? `${title} ${rows.length}/${max}` : `${title} ${rows.length}건`} kinds={REL} kindName="관계" textName="휴대폰 번호" ph="휴대폰 번호" canDel={rows.length > min} bind={bind(r.id)} put={(p) => put(i, p)} onDel={() => del(i)} n={n} delK={i ? undefined : '1-1-2'} />;
        return i ? el : <Fragment key={r.id}>{n('1-1-1', el)}</Fragment>;
      })}
      <Row gap={12}>
        {n('1-1-3', <Button appearance="secondary" size="small" label="추가" showLeadingIcon leadingIcon="line/plus" disabled={full} onClick={add} />)}
        {max != null ? n('1-1-4', <Label emphasis="subtle" label={`최대 ${max}개`} />) : null}
      </Row>
    </div>
  );
}

/**
 * 입력 테이블: 표의 행마다 값을 받는다 (인라인 편집 테이블의 변형 — 편집 셀 · 셀 오류 · 정렬 제한은 table_form_inline을 따름).
 * 행 추가형 = 행 오른쪽 끝 삭제 + 표 아래 오른쪽 [행 추가] (받을 건수가 정해져 있지 않음). 고정 행형(fixed) = 정해진 행만, [행 추가] · 삭제 없음.
 * Figma 예시는 표 틀 없이 입력 스택과 같은 줄로 그렸다.
 */
export function InputTable({ rows, onRows, fixed, title = '연락처', n = off }: { rows: StackRow[]; onRows?: (r: StackRow[]) => void; fixed?: boolean; title?: string; n?: Nf }) {
  const { bind, focus } = useRowFocus(rows);
  const { add, del, put } = rowOps(rows, onRows, focus);
  const ids = useId();
  return (
    <div role="group" aria-label={title} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), width: 'max-content', maxWidth: '100%' }}>
      {rows.map((r, i) =>
        fixed ? (
          // 고정 행형: 행의 종류는 정해져 있어 고르지 않는다 (라벨 + 입력란)
          <Row key={r.id} gap={16}>
            <span style={{ display: 'flex', alignItems: 'center', width: SEL_W, height: tok('size-36') }}>
              <Label label={r.kind} htmlFor={`${ids}-${r.id}`} />
            </span>
            <TextField id={`${ids}-${r.id}`} size="medium" placeholder={`${r.kind} 번호`} inputMode="tel" value={r.text} onChange={(text) => put(i, { text })} width={TXT_W} />
          </Row>
        ) : (
          // 받을 건수가 정해져 있지 않아 행을 모두 지울 수는 있지만, 빈 표가 되지 않게 1행은 남긴다 (AI 판단)
          <StackLine key={r.id} name={`${title} ${i + 1}`} row={r} kinds={TEL} kindName="종류" textName="번호" ph="번호" canDel={rows.length > 1} bind={bind(r.id)} put={(p) => put(i, p)} onDel={() => del(i)} n={n} delK={i ? undefined : '1-2-1'} />
        ),
      )}
      {fixed ? null : <Row justify="flex-end">{n('1-2-2', <Button appearance="secondary" size="small" label="행 추가" showLeadingIcon leadingIcon="line/plus" onClick={add} />)}</Row>}
    </div>
  );
}

// ---------- content_list ----------

export const DataList = () => (
  <Box>
    <Stack gap={10}>
      <Item k="고객명" v="진서혁(010-****-5678)" />
      <Item k="납부방법" v="KB국민카드" />
      <Item k="납부주기" v="매달 15일" />
      <Item k="청구서" v="MMS(모바일) 청구서" />
      <Item k="추가 연락처" />
    </Stack>
    <Hr />
    <Stack gap={10}>
      <Item column k="설치 주소" v="서울특별시 강남구 테헤란로 152 강남파이낸스센터 27층" />
      <Item column k="가입 상품" v="5G 프리미엄 + 인터넷 500M + IPTV 베이직" />
      <Item column k="약정 기간" v="2024.11.20 ~ 2026.11.19" />
    </Stack>
  </Box>
);
export const ACTIVITIES = [
  ['변경', '요금제 변경', '홍길동 · 5G 스탠다드', '02.26 17:34'],
  ['발송', '안내 문자 발송', '자동 발송 · 변경 내용', '02.26 17:20'],
  ['접수', '해지 문의 접수', '이상담 · 안심 알림', '02.24 10:05'],
];
export const ActivityList = ({ rows = ACTIVITIES }: { rows?: string[][] }) => (
  <Box>
    <Stack gap={12} style={{ padding: tok('space-16') }}>
      {rows.map(([type, title, by, at], i) => (
        <Fragment key={title + at}>
          {i ? <Hr /> : null}
          <Row gap={16} align="flex-start">
            <Badge type="basic" tone="info" label={type} />
            <Stack gap={2} style={{ flex: '1 1 0' }}>
              <Text size={14} weight={600}>{title}</Text>
              <Text size={12} tone="muted">{by}</Text>
            </Stack>
            <Text size={12} tone="muted" style={{ whiteSpace: 'nowrap' }}>{at}</Text>
          </Row>
        </Fragment>
      ))}
    </Stack>
  </Box>
);
/** 진행 흐름: 차례대로 두고 선으로 잇는다 */
const FlowList = () => (
  <Box>
    <Stack gap={0} style={{ padding: tok('space-16') }}>
      {[['신청 접수', '홍길동 · 02.26 17:34', true], ['개통 심사', '자동 심사 · 02.26 17:40', true], ['개통 처리', '대기', false]].map(([t, d, done], i, L) => (
        <Row key={String(t)} gap={12} align="stretch">
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{ flexShrink: 0, width: tok('size-8'), height: tok('size-8'), marginTop: tok('space-6'), borderRadius: tok('radius-full'), background: tok(done ? 'color-bg-brand-strongest-default' : 'color-bg-neutral-stronger-default') }} />
            {i < L.length - 1 ? <span style={{ flex: '1 1 0', width: tok('border-width-1'), marginTop: tok('space-6'), background: tok('color-border-neutral-strong') }} /> : null}
          </div>
          <Stack gap={2} style={{ paddingBottom: i < L.length - 1 ? tok('space-16') : undefined }}>
            <Text size={14} weight={600} tone={done ? 'strong' : 'faint'}>{t}</Text>
            <Text size={12} tone="muted">{d}</Text>
          </Stack>
        </Row>
      ))}
    </Stack>
  </Box>
);
const NavRow = ({ children, onClick, pad }: { children: ReactNode; onClick?: () => void; pad?: boolean }) => (
  <button type="button" onClick={onClick} style={{ ...bareBtn, display: 'flex', alignItems: 'center', gap: tok('space-8'), width: '100%', padding: pad ? `${tok('space-14')} 0` : undefined }}>
    {children}
    <Icon name="line/chevron-right" size={tok('size-icon-small')} color={tok('color-fg-neutral-strong-default')} style={{ marginLeft: 'auto' }} />
  </button>
);
export const NavList = ({ n = off, onGo }: { n?: Nf; onGo?: (name: string) => void }) => (
  <Box>
    {n(
      '1-3-1',
      <Stack gap={8} style={{ padding: `${tok('space-16')} 0` }}>
        {[['가입 신청서', '2026.02.26 등록'], ['신분증 사본', '2026.02.24 등록']].map(([t, d], i) => (
          <Fragment key={t}>
            {i ? <Hr /> : null}
            <NavRow onClick={() => onGo?.(t)}>
              <Icon name="colored/paper" size={tok('size-icon-small')} />
              <Stack gap={2}>
                <Text size={14} weight={600}>{t}</Text>
                <Text size={12} tone="muted">{d}</Text>
              </Stack>
            </NavRow>
          </Fragment>
        ))}
      </Stack>,
    )}
    {n(
      '1-3-2',
      <Stack gap={0}>
        {['유통망 실시간 판매정책 단가표', '금일 기준 확정 판매정책안'].map((t, i) => (
          <Fragment key={t}>
            {i ? <Hr /> : null}
            <NavRow pad onClick={() => onGo?.(t)}>
              <Row gap={4}>
                <Text size={14} weight={600}>{t}</Text>
                <Badge type="notification" indicator="new" />
              </Row>
            </NavRow>
          </Fragment>
        ))}
      </Stack>,
    )}
  </Box>
);
export const BulletList = ({ items, ordered }: { items: string[]; ordered?: boolean }) => {
  const L = ordered ? 'ol' : 'ul';
  return (
    <L style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: tok('space-4') }}>
      {items.map((t, i) => (
        <li key={t} style={{ display: 'flex', gap: tok('space-4') }}>
          <span aria-hidden="true" style={{ flexShrink: 0, minWidth: tok(ordered ? 'size-16' : 'size-8'), display: 'flex', alignItems: 'center', justifyContent: ordered ? 'flex-start' : 'center' }}>
            {ordered ? <Text size={14}>{i + 1}.</Text> : <span style={{ width: tok('size-3'), height: tok('size-3'), borderRadius: tok('radius-full'), background: tok('color-fg-neutral-strong-default') }} />}
          </span>
          <Text size={14}>{t}</Text>
        </li>
      ))}
    </L>
  );
};
export const Bullets = () => (
  <Box>
    <BulletList items={['담보 계약기간 만료 전에 갱신하시기 바랍니다.', '고객정보 인증시 SMS가 발송됨을 안내 바랍니다.', '표준안내서 재발송 불가합니다.']} />
    <Hr />
    <BulletList ordered items={['신분증 원본을 확인합니다.', '본인 인증 결과를 저장합니다.', '가입 신청서를 등록합니다.']} />
  </Box>
);

// ---------- content_container ----------

const cardLine = (on?: boolean): CSSProperties => ({ boxSizing: 'border-box', width: '100%', borderRadius: tok('radius-12'), boxShadow: `inset 0 0 0 ${tok(on ? 'border-width-1p5' : 'border-width-1')} ${tok(on ? 'color-border-brand-strong-default' : 'color-border-neutral-muted')}`, background: tok(on ? 'color-bg-brand-faint-default' : 'color-bg-base') });
const Fit = ({ children }: { children: ReactNode }) => <div style={{ width: W500, maxWidth: '100%', minWidth: 0 }}>{children}</div>;
/** 사진 자리 (실제 화면에서 단말 이미지가 들어간다) */
const Photo = ({ width, height }: { width: string; height: string }) => <span role="img" aria-label="단말 이미지 자리" style={{ flexShrink: 0, width, height, borderRadius: tok('radius-4'), background: tok('color-bg-neutral-strong') }} />;

export const ValueCard = () => (
  <Fit>
    <div style={{ ...cardLine(), padding: tok('space-20'), display: 'flex', flexDirection: 'column', gap: tok('space-10') }}>
      <Item k="고객명" v="김민수" />
      <Item k="등급" v="VIP" />
      <Item k="가입일" v="2021.03.15" />
    </div>
  </Fit>
);
export const ImageCard = () => (
  <Fit>
    <Stack gap={14} align="center">
      <div style={{ ...cardLine(), background: tok('color-bg-neutral-faint'), position: 'relative', display: 'flex', justifyContent: 'center', padding: `${tok('space-12')} ${tok('space-16')}` }}>
        <Photo width={w(2)} height={tok('size-82')} />
        <span style={{ position: 'absolute', top: tok('space-12'), right: tok('space-16') }}><Badge type="basic" tone="success" label="재고 있음" /></span>
      </div>
      <Text size={14} weight={600}>iPhone 17 Pro · 티타늄 블루</Text>
    </Stack>
  </Fit>
);
export const MediaCard = () => (
  <Fit>
    <div style={{ ...cardLine(), display: 'flex', alignItems: 'center', gap: tok('space-12'), padding: `${tok('space-12')} ${tok('space-16')}` }}>
      <Photo width={tok('size-40')} height={tok('size-44')} />
      <Stack gap={4} align="flex-start">
        <Badge type="basic" tone="neutral" label="사용중" />
        <Stack gap={2}>
          <Text size={14} weight={600}>iPhone 14 Pro</Text>
          <Text size={12} tone="muted">256GB · 월 88,200원</Text>
        </Stack>
      </Stack>
    </div>
  </Fit>
);
export const LinkCard = ({ onGo }: { onGo?: () => void }) => (
  <Fit>
    <button type="button" onClick={onGo} style={{ ...bareBtn, ...cardLine(), display: 'flex', alignItems: 'center', gap: tok('space-8'), padding: tok('space-16') }}>
      <Icon name="colored/paper" size={tok('size-icon-small')} />
      <Stack gap={2} style={{ flex: '1 1 0' }}>
        <Text size={14} weight={600}>청구서 재발행</Text>
        <Text size={12} tone="muted">이메일/우편으로 다시 보냅니다.</Text>
      </Stack>
      <Icon name="line/chevron-right" size={tok('size-icon-small')} color={tok('color-fg-neutral-strong-default')} />
    </button>
  </Fit>
);
export const FigureCard = () => (
  <Fit>
    <Stack gap={4}>
      <Row justify="space-between">
        <Text size={14} weight={600}>예상 납부액</Text>
        <span style={{ ...textStyle('label-18-600'), color: tok('color-fg-brand-strong-default') }}>월 142,583원</span>
      </Row>
      <Text size={12} tone="muted" style={{ textAlign: 'right' }}>요금제 68,000 + 할부 74,583</Text>
    </Stack>
  </Fit>
);
const PLANS = [['추천 요금제', '5G 프리미엄', '89,000원'], ['현재 요금제', '5G 스탠다드', '68,000원']];
export function RadioCards({ n = off }: { n?: Nf }) {
  const [on, setOn] = useState(0);
  return (
    <Fit>
      <div role="radiogroup" aria-label="요금제" style={{ display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
        {PLANS.map(([k, v, won], i) => {
          const card = (
            <button type="button" role="radio" aria-checked={on === i} onClick={() => setOn(i)} style={{ ...bareBtn, ...cardLine(on === i), display: 'flex', alignItems: 'center', gap: tok('space-8'), padding: tok('space-16') }}>
              <span style={{ flex: '1 1 0' }}><Item column k={k} v={v} /></span>
              <Text size={14} weight={600}>{won}</Text>
              {on === i ? <Icon name="colored/check-badge" size={tok('size-icon-small')} /> : null}
            </button>
          );
          return <Fragment key={k}>{i ? card : n('1-6-1', card)}</Fragment>;
        })}
      </div>
    </Fit>
  );
}
const ADDONS: [string, string, string][] = [['안심 데이터', '속도유지', '5,000원'], ['T안심 보험', '파손·분실 보상', '8,200원']];
export function CheckCards({ n = off }: { n?: Nf }) {
  const [on, setOn] = useState<string[]>(['안심 데이터']);
  const flip = (t: string) => setOn(on.includes(t) ? on.filter((x) => x !== t) : [...on, t]);
  return (
    <Fit>
      <Stack gap={8}>
        {ADDONS.map(([t, d, won], i) => {
          const card = (
            <label style={{ ...cardLine(on.includes(t)), background: tok('color-bg-base'), display: 'flex', alignItems: 'center', gap: tok('space-8'), padding: `${tok('space-16')} ${tok('space-16')} ${tok('space-16')} ${tok('space-12')}`, cursor: 'pointer' }}>
              <Checkbox showLabel={false} label={t} selection={on.includes(t) ? 'checked' : 'unchecked'} onSelectionChange={() => flip(t)} />
              <Stack gap={2} style={{ flex: '1 1 0' }}>
                <Text size={14} weight={600}>{t}</Text>
                <Text size={14} tone="muted">{d}</Text>
              </Stack>
              <Text size={14} weight={600}>{won}</Text>
            </label>
          );
          return <Fragment key={t}>{i ? card : n('1-6-2', card)}</Fragment>;
        })}
      </Stack>
    </Fit>
  );
}
export const AddCard = ({ onAdd }: { onAdd?: () => void }) => (
  <Fit>
    <button type="button" onClick={onAdd} style={{ ...bareBtn, ...cardLine(), padding: tok('space-16') }}>
      <Item column k="추가 회선" v="회선 추가하기" />
    </button>
  </Fit>
);
/** 헤더 왼쪽에 기능(스위치 · 체크박스)을 둔 아코디언 줄: Accordion 머리에는 자리가 없어 왼쪽 여백을 주고 겹쳐 놓는다 (기능과 펼침은 따로 동작) */
const Lead = ({ control, size, children }: { control: ReactNode; size: string; children: (style: CSSProperties) => ReactNode }) => (
  <div style={{ position: 'relative' }}>
    {children({ paddingLeft: `calc(${tok(size)} + ${tok('space-8')})` })}
    <span style={{ position: 'absolute', left: tok('accordion-basic-medium-space-padding-x'), top: 0, height: tok('accordion-basic-medium-size-height'), display: 'flex', alignItems: 'center' }}>{control}</span>
  </div>
);
/** 단계형 아코디언: 고른 값을 헤더 배지에 남기고, 앞 단계를 고치면 뒤에서 고른 값을 지운다 */
export function AccordionGroup({ n = off }: { n?: Nf }) {
  const [auto, setAuto] = useState(true);
  const [lineOn, setLineOn] = useState(true);
  const [color, setColor] = useState('실버');
  const [vol, setVol] = useState('512GB');
  const chips = (name: string, list: string[], v: string, set: (x: string) => void, num?: string) => (
    <Stack gap={6}>
      <Text size={12} weight={500}>{name}</Text>
      {(num ? n : off)(
        num || '',
        <Row gap={4}>{list.map((x) => <FilterChip key={x} size="small" label={x} selection={v === x ? 'selected' : 'unselected'} onSelectionChange={() => set(x)} />)}</Row>,
      )}
    </Stack>
  );
  return (
    <Box>
      <Stack gap={0}>
        <Lead size="size-34" control={n('1-8-1', <Switch size="small" aria-label="자동이체" selection={auto ? 'checked' : 'unchecked'} onSelectionChange={(s) => setAuto(s === 'checked')} />)}>
          {(style) => (
            <Accordion size="medium" width="100%" style={style} title="자동이체">
              <Text size={14} tone="muted">{auto ? 'KB국민카드 · 매달 15일' : '자동이체를 쓰지 않습니다.'}</Text>
            </Accordion>
          )}
        </Lead>
        <Lead size="size-20" control={n('1-8-2', <Checkbox showLabel={false} label="회선 선택" selection={lineOn ? 'checked' : 'unchecked'} onSelectionChange={(s) => setLineOn(s === 'checked')} />)}>
          {(style) => (
            <Accordion size="medium" width="100%" style={style} title="회선 선택">
              <Text size={14} tone="muted">010-9999-0000</Text>
            </Accordion>
          )}
        </Lead>
        {n(
          '1-8-3',
          <Accordion size="medium" width="100%" title="단말 선택" defaultListState="expanded" showBadge={!!vol} badgeLabel={`${color} · ${vol}`}>
            <Stack gap={16}>
              {chips('색상', ['실버', '코스믹 오렌지', '딥 블루'], color, (x) => (setColor(x), setVol('')), '1-8-4')}
              {chips('용량', ['256GB', '512GB', '1TB'], vol, setVol)}
            </Stack>
          </Accordion>,
        )}
        <Accordion key={vol ? 'on' : 'off'} size="medium" width="100%" title="확인" disabled={!vol} defaultListState={vol ? 'expanded' : 'collapsed'}>
          <Text size={14} tone="muted">010-9999-0000 · {color} {vol}로 변경합니다.</Text>
        </Accordion>
        <Accordion size="medium" width="100%" title="완료" disabled />
      </Stack>
    </Box>
  );
}
const SLIDES = [['추천 요금제', '5G 프리미엄 · 89,000원'], ['가족 결합', '최대 30% 할인'], ['안심 데이터', '월 5,000원'], ['인터넷 결합', '500M · 33,000원'], ['IPTV 베이직', '월 16,500원'], ['로밍 요금제', '하루 11,000원'], ['단말 보험', '월 8,200원']];
export function CarouselBox({ n = off }: { n?: Nf }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((x) => (x + d + SLIDES.length) % SLIDES.length);
  return (
    <Box tone="faint">
      <div role="group" aria-roledescription="캐러셀" aria-label="추천 상품" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: tok('space-10'), padding: tok('space-16') }}>
        <Row gap={8}>
          {n('1-9-1', <Button type="icon" appearance="base" size="small" style={{ borderRadius: tok('radius-full') }} icon="line/chevron-left" label="이전" onClick={() => go(-1)} />)}
          <div aria-live="polite" style={{ boxSizing: 'border-box', width: w(4.5), height: w(2.75), padding: tok('space-12'), border: line, borderRadius: tok('radius-10'), background: tok('color-bg-base'), display: 'flex', flexDirection: 'column', gap: tok('space-6') }}>
            <Text size={14} weight={500}>{SLIDES[i][0]}</Text>
            <T13>{SLIDES[i][1]}</T13>
          </div>
          {n('1-9-2', <Button type="icon" appearance="base" size="small" style={{ borderRadius: tok('radius-full') }} icon="line/chevron-right" label="다음" onClick={() => go(1)} />)}
        </Row>
        {n(
          '1-9-3',
          <Row gap={4}>
            {SLIDES.map(([t], k) => (
              <button key={t} type="button" aria-label={`${k + 1}번째 ${t}`} aria-current={k === i || undefined} onClick={() => setI(k)} style={{ ...bareBtn, width: tok(k === i ? 'size-12' : 'size-6'), height: tok('size-6'), borderRadius: tok('radius-full'), background: tok(k === i ? 'color-bg-brand-strongest-default' : 'color-bg-neutral-stronger-default') }} />
            ))}
          </Row>,
        )}
      </div>
    </Box>
  );
}

// ---------- content_graph ----------
// DS에 그래프 컴포넌트가 없어 데이터에서 계산해 그린다. 색은 Figma 견본의 t-blue 단계(600 강조 · 500 · 400 · 300 · 200)를 토큰으로 쓰고, 글자는 글자색 토큰만 쓴다.

const C6 = tok('color-t-blue-600'), C5 = tok('color-t-blue-500'), C4 = tok('color-t-blue-400'), C3 = tok('color-t-blue-300'), C2 = tok('color-t-blue-200');
const pct = (v: number) => `${v}%`;
/** 그래프 카드 (Figma 폭 300 → 12px 글자가 겹치지 않게 360) */
export const ChartCard = ({ title, note, children, n = off, legend }: { title: string; note: string; children: ReactNode; n?: Nf; legend?: ReactNode }) => (
  <figure style={{ boxSizing: 'border-box', margin: 0, width: tok('size-360'), maxWidth: '100%', padding: `${tok('space-24')} ${tok('space-16')}`, borderRadius: tok('radius-12'), background: tok('color-bg-neutral-faint'), display: 'flex', flexDirection: 'column', gap: tok('space-8') }}>
    {n('1-1', <figcaption style={{ ...textStyle('label-14-700'), color: tok('color-fg-neutral-strongest'), alignSelf: 'flex-start' }}>{title}</figcaption>)}
    <div style={{ alignSelf: 'flex-end' }}>{n('1-2', <Text size={12} tone="muted" style={{ display: 'block' }}>{note}</Text>)}</div>
    {legend ? <div style={{ alignSelf: 'flex-end' }}>{legend}</div> : null}
    {children}
  </figure>
);
const Tip = ({ x, y, text }: { x: string; y: string; text: string }) => (
  <span style={{ position: 'absolute', left: x, bottom: y, transform: 'translateX(-50%)', paddingBottom: tok('space-6'), whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 2 }}>
    <Tooltip text={text} placement="top" align="center" />
  </span>
);
export type Pt = [string, number];
export const BARS: Pt[] = [['온라인', 89], ['지점', 72], ['대리점', 67], ['콜센터', 51], ['기타', 36]];
/** 바: 세로 막대. 값은 막대 안, 이름은 아래. 가장 큰 값(또는 가리킨 막대)을 강조 */
export function BarGraph({ data = BARS, hot0 = 0, n = off }: { data?: Pt[]; hot0?: number | null; n?: Nf }) {
  const [hot, setHot] = useState<number | null>(hot0);
  return (
    <div>
      <div style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${data.length}, 1fr)`, height: w(4), alignItems: 'end', paddingTop: tok('size-24'), borderBottom: line }}>
        {data.map(([k, v], i) => {
          const bar = (
            <div role="img" tabIndex={0} aria-label={`${k} ${pct(v)}`} onMouseEnter={() => setHot(i)} onFocus={() => setHot(i)} onMouseLeave={() => setHot(hot0)} onBlur={() => setHot(hot0)} style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', outline: 'none' }}>
              <span style={{ boxSizing: 'border-box', width: tok('size-34'), height: pct(v), borderRadius: `${tok('radius-4')} ${tok('radius-4')} 0 0`, background: hot === i ? C6 : C2, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: tok('space-4') }}>
                <span style={{ ...textStyle('label-12-600'), color: tok(hot === i ? 'color-fg-on-strongest' : 'color-fg-neutral-strongest') }}>{pct(v)}</span>
              </span>
              {hot === i ? <Tip x="50%" y={pct(v)} text={`${k} ${pct(v)}`} /> : null}
            </div>
          );
          return <Fragment key={k}>{i === 2 ? n('1-4', bar) : bar}</Fragment>;
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${data.length}, 1fr)`, paddingTop: tok('space-6') }}>
        {data.map(([k]) => <Text key={k} size={12} style={{ textAlign: 'center' }}>{k}</Text>)}
      </div>
    </div>
  );
}
export const LINES: Pt[] = [['신규 가입', 81.2], ['기기 변경', 66]];
/** 라인: 가로 막대. 이름 · 기준은 위 같은 줄, 기준 이상이면 짙은 색 */
export function LineGraph({ data = LINES, hot0 = 0 }: { data?: Pt[]; hot0?: number | null }) {
  const [hot, setHot] = useState<number | null>(hot0);
  return (
    <Stack gap={24} style={{ paddingTop: tok('space-16') }}>
      {data.map(([k, v], i) => (
        <div key={k} role="img" tabIndex={0} aria-label={`${k} ${pct(v)}`} onMouseEnter={() => setHot(i)} onFocus={() => setHot(i)} onMouseLeave={() => setHot(hot0)} onBlur={() => setHot(hot0)} style={{ outline: 'none' }}>
          <Row justify="space-between" style={{ paddingBottom: tok('space-4') }}>
            <Text size={12} weight={500}>{k}</Text>
            <Text size={12} weight={500}>{v >= 80 ? '80% 이상' : v >= 60 ? '60% 이상' : '60% 미만'}</Text>
          </Row>
          <div style={{ position: 'relative', height: tok('size-10'), borderRadius: tok('radius-full'), background: tok('color-bg-neutral-strong') }}>
            <span style={{ display: 'block', height: '100%', width: pct(v), borderRadius: tok('radius-full'), background: v >= 80 ? C5 : C3 }} />
            {hot === i ? <Tip x="50%" y="100%" text={`${k} ${pct(v)}`} /> : null}
          </div>
        </div>
      ))}
    </Stack>
  );
}
export const PIE: Pt[] = [['만족', 47], ['보통', 32], ['불만', 21]];
/** 파이: 반원 도넛. 가운데 대표 수치, 조각 이름 · 값은 아래 범례에 함께 */
export function PieGraph({ data = PIE, hot0 = null }: { data?: Pt[]; hot0?: number | null }) {
  const [hot, setHot] = useState<number | null>(hot0);
  const sum = data.reduce((a, [, v]) => a + v, 0);
  const R = 100, r = 60, cols = [C6, C4, C2];
  const at = (rad: number, t: number) => [R - rad * Math.cos(Math.PI * t), R - rad * Math.sin(Math.PI * t)];
  let acc = 0;
  const arcs = data.map(([k, v], i) => {
    const a = acc / sum, b = (acc += v) / sum;
    const [x1, y1] = at(R, a), [x2, y2] = at(R, b), [x3, y3] = at(r, b), [x4, y4] = at(r, a);
    return { k, v, i, mid: at(R, (a + b) / 2), d: `M${x1} ${y1}A${R} ${R} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 0 0 ${x4} ${y4}Z` };
  });
  const top = data[0];
  return (
    <Stack gap={12} align="center" style={{ paddingTop: tok('space-32') }}>
      <div style={{ position: 'relative', width: w(6), maxWidth: '100%', aspectRatio: '2 / 1' }}>
        <svg viewBox="0 0 200 100" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}>
          {arcs.map((a) => (
            <path key={a.k} d={a.d} role="img" aria-label={`${a.k} ${pct(a.v)}`} tabIndex={0} onMouseEnter={() => setHot(a.i)} onFocus={() => setHot(a.i)} onMouseLeave={() => setHot(hot0)} onBlur={() => setHot(hot0)} style={{ fill: cols[a.i], stroke: tok('color-bg-neutral-faint'), strokeWidth: 2, outline: 'none' }} />
          ))}
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', pointerEvents: 'none' }}>
          <span style={{ ...textStyle('heading-20-700'), color: tok('color-fg-neutral-strongest') }}>{pct(top[1])}</span>
          <Text size={12}>{top[0]}</Text>
        </div>
        {hot !== null ? <Tip x={`${arcs[hot].mid[0] / 2}%`} y={`${100 - arcs[hot].mid[1]}%`} text={`${arcs[hot].k} ${pct(arcs[hot].v)}`} /> : null}
      </div>
      <Row gap={16}>{data.map(([k, v], i) => <Key key={k} color={cols[i]} text={`${k} ${pct(v)}`} />)}</Row>
    </Stack>
  );
}
const Key = ({ color, text }: { color: string; text: string }) => (
  <Row gap={6}>
    <span style={{ width: tok('size-8'), height: tok('size-8'), borderRadius: tok('radius-full'), background: color }} />
    <Text size={12}>{text}</Text>
  </Row>
);
export const AREA = { x: ['1월', '2월', '3월', '4월', '5월'], a: [8, 22, 15, 31, 28], b: [25, 11, 30, 19, 33], goal: 20 };
const INK = tok('color-fg-neutral-strongest');
export const AreaLegend = ({ n = off }: { n?: Nf }) => <>{n('1-3', <Row gap={12}><Key color={C5} text="지점" /><Key color={INK} text="전국 평균" /></Row>)}</>;
/** 영역: 기준 값(지점)만 채우고 비교 대상(전국 평균)은 선, 목표는 점선과 라벨. 가까운 달을 따라 기준선 · 툴팁이 움직인다 */
export function AreaGraph({ data = AREA, hot0 = 3 }: { data?: typeof AREA; hot0?: number | null }) {
  const [hot, setHot] = useState<number | null>(hot0);
  const id = useId();
  const max = 40, last = data.x.length - 1;
  const X = (i: number) => (i / last) * 100, Y = (v: number) => 100 - (v / max) * 100;
  const path = (L: number[]) => L.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
  const st = { fill: 'none', strokeWidth: 2, strokeLinejoin: 'round' as const, vectorEffect: 'non-scaling-stroke' as const };
  return (
    <div style={{ padding: `${tok('space-24')} ${tok('space-12')} 0` }}>
      <div
        role="img"
        aria-labelledby={id}
        tabIndex={0}
        onMouseMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          setHot(Math.max(0, Math.min(last, Math.round(((e.clientX - b.left) / b.width) * last))));
        }}
        onMouseLeave={() => setHot(hot0)}
        onKeyDown={(e) => (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && (e.preventDefault(), setHot(Math.max(0, Math.min(last, (hot ?? 0) + (e.key === 'ArrowRight' ? 1 : -1)))))}
        style={{ position: 'relative', height: w(3), borderBottom: line }}
      >
        <span id={id} hidden>{data.x.map((x, i) => `${x} 지점 ${data.a[i]}, 전국 평균 ${data.b[i]}`).join(' / ')}</span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}>
          <path d={`${path(data.a)}L100 100L0 100Z`} style={{ fill: C5, opacity: 0.16 }} />
          <path d={`M0 ${Y(data.goal)}L100 ${Y(data.goal)}`} style={{ ...st, strokeWidth: 1, strokeDasharray: '4 4', stroke: tok('color-fg-info-strong') }} />
          <path d={path(data.b)} style={{ ...st, stroke: INK }} />
          <path d={path(data.a)} style={{ ...st, stroke: C5 }} />
        </svg>
        <Text size={12} style={{ position: 'absolute', right: tok('space-4'), top: `${Y(data.goal)}%`, color: tok('color-fg-info-strongest') }}>목표 {data.goal}</Text>
        {hot !== null ? (
          <>
            <span style={{ position: 'absolute', left: `${X(hot)}%`, top: 0, bottom: 0, width: tok('border-width-1'), background: tok('color-border-neutral-strong') }} />
            {[[data.b[hot], INK], [data.a[hot], C5]].map(([v, c], i) => (
              <span key={i} style={{ position: 'absolute', left: `${X(hot)}%`, top: `${Y(v as number)}%`, boxSizing: 'border-box', width: tok('size-10'), height: tok('size-10'), transform: 'translate(-50%, -50%)', borderRadius: tok('radius-full'), background: tok('color-bg-base'), border: `${tok('border-width-2')} solid ${c}` }} />
            ))}
            <Tip x={`${Math.max(18, Math.min(82, X(hot)))}%`} y={`${100 - Y(Math.max(data.a[hot], data.b[hot]))}%`} text={`${data.x[hot]} · 지점 ${data.a[hot]} / 전국 평균 ${data.b[hot]}`} />
          </>
        ) : null}
      </div>
      <Row justify="space-between" style={{ paddingTop: tok('space-6'), margin: `0 calc(-1 * ${tok('space-12')})` }}>
        {data.x.map((x) => <Text key={x} size={12} style={{ width: tok('size-24'), textAlign: 'center', whiteSpace: 'nowrap' }}>{x}</Text>)}
      </Row>
    </div>
  );
}

// ---------- content_progress ----------

/** 스피너 (DS에 없어 SVG로 그림 · 트랙 + 도는 호). 움직임 줄이기 설정이면 멈춘다 */
export const Spinner = ({ size = 'size-48', label }: { size?: string; label: string }) => {
  const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <span role="status" aria-label={label} style={{ display: 'inline-flex', width: tok(size), height: tok(size), flexShrink: 0 }}>
      <svg viewBox="0 0 48 48" width="100%" height="100%">
        <circle cx="24" cy="24" r="21.5" style={{ fill: 'none', stroke: tok('color-bg-neutral-strong'), strokeWidth: 5 }} />
        <path d="M24 2.5A21.5 21.5 0 0 1 34.8 42.6" style={{ fill: 'none', stroke: tok('color-bg-brand-strongest-default'), strokeWidth: 5 }}>
          {still ? null : <animateTransform attributeName="transform" type="rotate" from="0 24 24" to="360 24 24" dur="1s" repeatCount="indefinite" />}
        </path>
      </svg>
    </span>
  );
};
/** 진행 막대 한 장: 문구 · 진행률 + ProgressBar */
export const ProgressCard = ({ text, value, status = 'default', hidePct }: { text: string; value: number; status?: ProgressBarStatus; hidePct?: boolean }) => (
  <div style={{ boxSizing: 'border-box', width: '100%', padding: `${tok('space-20')} ${tok('space-24')}`, border: `${tok('border-width-1')} solid ${tok('color-border-neutral-strong')}`, borderRadius: tok('radius-12'), background: tok('color-bg-base'), display: 'flex', flexDirection: 'column', gap: tok('space-6') }}>
    <Row justify="space-between">
      <Text size={14}>{text}</Text>
      {hidePct ? null : <span style={{ ...textStyle('label-14-700'), color: tok(status === 'stopped' ? 'color-fg-neutral-faint' : 'color-fg-brand-strong-default') }}>{value}%</span>}
    </Row>
    <ProgressBar width="100%" value={value} status={status} label={text} />
  </div>
);

// ---------- 상태 그림 ----------

/** 왼쪽에 붙는 번호 상자. 그림 함수 안에서 만들면 다시 그릴 때마다 새 컴포넌트가 되어 카드가 지워졌다 생기기를 되풀이한다(화면이 멈춤) */
const O = ({ n, children }: { n: string; children: ReactNode }) => <Out n={n} style={{ alignSelf: 'flex-start' }}>{children}</Out>;
const nn = mk(true);
const only = (...ks: string[]) => mk(ks);
export const content: Record<string, FC> = {
  column_setting: () => (
    <States
      all
      note="고정 컬럼(서비스번호 · 고객명)은 체크된 채 비활성이다. 고른 구성은 [적용]을 눌러야 테이블에 반영되고, 바뀐 것이 없으면 [적용]은 비활성이다."
      items={[
        ['1. 기본 · 연 직후 — 13개 중 7개 표시, 바뀐 것이 없어 [적용] 비활성', <div key="a" style={{ width: tok('size-274') }}><ColumnPanel n={nn} /></div>],
        ['2. 바꾼 뒤 — 회선번호 · 할인을 더 고름, [적용] 활성 (Figma에 없음)', <ColumnPanel key="b" initial={COLUMNS.slice(0, 9)} />],
        [
          '3. 여는 자리 — 테이블 헤더 줄 오른쪽 끝 아이콘',
          <div key="c" style={{ position: 'relative' }}>
            <DataGrid cols={[...BASE_COLS.map((label) => ({ label, w: label === '서비스번호' ? 'minmax(0, 1.5fr)' : undefined })), { label: '', w: tok('size-44') }]} rows={[['010-1234-5678', '김민수', '5G 프리미엄', '2021.03.15', '정상', '24개월', 'iPhone 17', ''], ['010-9876-5432', '이서연', '5G 스탠다드', '2023.08.02', '정상', '무약정', '갤럭시 S26', '']]} />
            <span style={{ position: 'absolute', top: 0, right: 0, width: tok('size-44'), height: tok('size-40'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{nn('1-5', <Button type="iconPlain" size="medium" icon="line/customize" label="컬럼 표시 설정" />)}</span>
          </div>,
        ],
      ]}
    />
  ),
  value_find: () => {
    const M = ORGS.slice(0, 8).map((o) => o.code);
    return (
      <States
        all
        note="후보나 찾기 팝업에서 골라야 값이 정해진다. 정해진 값은 명칭으로 보이고, 같은 명칭이 있으면 뒤에 구분값(소속)을 붙인다. 다중 선택은 넘치면 '+N'으로 줄이고, 누르면 4줄까지 펼친다."
        items={[
          ['1. 단일 · 기본 — 빈 입력란 (Figma 값 찾아 입력하기_v2.6 · 승인자)', <ValueFind key="1" {...APPROVER} sel={[]} />],
          ['2. 단일 · 입력 중 — 일치하는 글자를 강조한 후보(명칭 · 소속 · ID)와 [더 찾기]', <ValueFind key="2" {...APPROVER} sel={[]} q0="김" open0 state="focus" n={nn} />],
          ['3. 단일 · 후보 없음 — "일치하는 항목이 없습니다"와 [더 찾기]', <ValueFind key="3" {...APPROVER} sel={[]} q0="ㄹ" open0 state="focus" />],
          ['4. 단일 · 선택됨 — 같은 이름이 있어 소속을 함께 표시', <ValueFind key="4" {...APPROVER} sel={['U0001']} />],
          ['5. 단일 · 고르지 않고 벗어남 — 입력한 글자는 그대로 둠 (Figma에 없음)', <ValueFind key="5" {...APPROVER} sel={[]} q0="김민" miss0 />],
          ['6. 다중 · 접힘 — 칩 2개와 +N', <ValueFind key="6" multi sel={M} chipN={only('1-3-1', '1-3-2', '1-3')} />],
          ['7. 다중 · 펼침 — 칩과 후보, 고른 후보는 "선택됨"', <ValueFind key="7" multi sel={M} expanded0 open0 />],
          ['8. 다중 · 이어서 입력', <ValueFind key="8" multi sel={['D1001']} q0="강" open0 />],
          ['9. 다중 · 후보 없음', <ValueFind key="9" multi sel={M} q0="릴" expanded0 open0 />],
        ]}
      />
    );
  },
  value_copy: () => (
    <States
      all
      note="보안상 복사해도 되는 값에만 둔다. 빈 값('-')과 마스킹 대상 개인정보에는 두지 않고, 입력칸에서는 값 삭제 아이콘과 함께 두지 않는다."
      items={[
        ['1. 테이블 셀 — 값 바로 뒤, 긴 값은 말줄임 뒤, 빈 값은 아이콘 없음', <Out key="1" n="1-1"><CopyTable n={nn} /></Out>],
        ['2. 데이터 항목 · 가로 — 값 바로 뒤', <Out key="2" n="1-2" style={{ alignSelf: 'flex-start' }}><CopyItems n={nn} /></Out>],
        ['3. 데이터 항목 · 세로 — 마우스를 올린 상태(툴팁 "복사")', <CopyItems key="3" column tip />],
        ['4. 입력칸 — 필드 안 오른쪽 끝 (Figma 견본에는 값 삭제 아이콘이 함께 있음 · 가이드 기준으로 뺌)', <Out key="4" n="1-3" style={{ alignSelf: 'flex-start' }}><CopyField n={nn} state="typing" /></Out>],
        ['5. 복사 후 토스트', <Out key="5" n="1-4" style={{ alignSelf: 'flex-start' }}><Toast message="복사했습니다." /></Out>],
      ]}
    />
  ),
  form_input_wait: () => (
    <States
      all
      note="요청 → 대기 → 입력 → 확인을 한 필드에서 끝낸다. 요청한 뒤에는 남은 시간과 재발송을 함께 보여 준다."
      items={[
        ['1. 기본 · 인증 전', <Out key="1" n="1-1"><WaitField status="before" n={only('1-1-2')} /></Out>],
        ['2. 기본 · 진행 중 — 인증번호를 입력함 (Figma 견본은 입력란이 비활성 · 입력할 수 있게 그림)', <WaitField key="2" status="wait" code="123456" left={178} n={nn} />],
        ['3. 기본 · 번호가 틀림 (Figma에 없음)', <WaitField key="3" status="wait" code="123450" left={152} error="인증번호가 맞지 않습니다. (TBD)" />],
        ['4. 기본 · 인증 완료', <WaitField key="4" status="done" />],
        ['5. 약식 · 테이블 셀 — 미인증 / 진행 중 / 시간 초과 / 완료', <Out key="5" n="1-2"><WaitTable n={nn} rows={[{ name: '김민수', status: 'before', code: '', left: 0 }, { name: '이서연', status: 'wait', code: '1234', left: 178 }, { name: '박지훈', status: 'late', code: '', left: 0 }, { name: '최유진', status: 'done', code: '', left: 0 }]} /></Out>],
      ]}
    />
  ),
  form_input_stack: () => (
    <States
      all
      note="같은 묶음을 여러 건 받는다. 묶음 · 행마다 저장하지 않고 화면의 CTA로 함께 확정한다. 입력 스택은 최소 건수만큼 남으면 삭제를, 상한에 이르면 [추가]를 막는다."
      items={[
        ['1. 입력 스택 · 상한 있음 — 묶음 3개, 첫 묶음 라벨에 건수 / 상한, [추가] 옆 상한 표기 (Figma <입력 스택>)', <Out key="1" n="1-1" style={STACK_OUT}><InputStack n={nn} rows={rowsOf([['배우자', '010-1234-5678'], ['자녀', '010-9876-5432'], ['', '']])} /></Out>],
        ['2. 입력 스택 · 처음 — 최소 1건만큼 빈 묶음 1개, 삭제 비활성 (Figma에 없음)', <InputStack key="2" rows={rowsOf([['', '']])} />],
        ['3. 입력 스택 · 상한에 이름 — 묶음 5개, [추가] 비활성 (Figma에 없음)', <InputStack key="3" rows={rowsOf([['배우자', '010-1234-5678'], ['자녀', '010-9876-5432'], ['자녀', '010-5555-0101'], ['부모', '010-2222-3434'], ['기타', '010-7777-1212']])} />],
        ['4. 입력 스택 · 상한 없음 — 첫 묶음 라벨에 건수만, 상한 표기 없음, [추가]는 늘 활성 (Figma에 없음 · 가이드 기준)', <InputStack key="4" max={null} rows={rowsOf([['배우자', '010-1234-5678'], ['', '']])} />],
        ['5. 입력 테이블 · 행 추가형 — 행 오른쪽 끝 삭제, 아래 오른쪽 [행 추가] (Figma <입력 테이블> · 표 틀 없이 줄로 그림)', <Out key="5" n="1-2" style={STACK_OUT}><InputTable n={nn} rows={rowsOf([['휴대폰', '010-1234-5678'], ['회사', '02-1234-5678'], ['', '']])} /></Out>],
        ['6. 입력 테이블 · 고정 행형 — 휴대폰 · 자택 · 회사, [행 추가] · 삭제 없음 (Figma에 없음 · 가이드 기준)', <InputTable key="6" fixed rows={rowsOf(TEL.map((k) => [k, k === '휴대폰' ? '010-1234-5678' : '']))} />],
      ]}
    />
  ),
  content_list: () => (
    <States
      all
      note="항목마다 구조를 같게 유지한다. 값이 비면 하이픈(-), 누를 수 있는 항목은 오른쪽 끝에 화살표를 둔다."
      items={[
        ['1. Data — 짧은 값은 라벨 옆, 긴 값은 라벨 아래', <Out key="1" n="1-1" style={{ alignSelf: 'flex-start' }}><DataList /></Out>],
        ['2. Activity — 최근 이력이 위', <Out key="2" n="1-2" style={{ alignSelf: 'flex-start' }}><ActivityList /></Out>],
        ['3. Activity · 진행 흐름 — 차례대로 두고 선으로 이음 (Figma에 없음)', <FlowList key="3" />],
        ['4. Navigation — 파일형 / 제목형(새 항목 배지)', <Out key="4" n="1-3" style={{ alignSelf: 'flex-start' }}><NavList n={nn} /></Out>],
        ['5. Bullet — 순서 없음은 점, 순서 있음은 번호(번호형은 Figma에 없음)', <Out key="5" n="1-4" style={{ alignSelf: 'flex-start' }}><Bullets /></Out>],
      ]}
    />
  ),
  content_container: () => {
    return (
      <States
        all
        note="카드 한 장에 대상 하나만 담는다. 고른 카드만 선택 색 테두리로 보이고, 사진 자리는 실제 단말 이미지가 들어간다."
        items={[
          ['1. 값 카드', <O key="1" n="1-1"><ValueCard /></O>],
          ['2. 이미지 카드', <O key="2" n="1-2"><ImageCard /></O>],
          ['3. 미디어 카드', <O key="3" n="1-3"><MediaCard /></O>],
          ['4. 바로가기 카드', <O key="4" n="1-4"><LinkCard /></O>],
          ['5. 수치 카드', <O key="5" n="1-5"><FigureCard /></O>],
          ['6. 선택 카드 — 하나(라디오) / 여럿(체크박스)', <O key="6" n="1-6"><Stack gap={32}><RadioCards n={nn} /><CheckCards n={nn} /></Stack></O>],
          ['7. 추가 카드', <O key="7" n="1-7"><AddCard /></O>],
          ['8. 아코디언 — 헤더: 기능(스위치 · 체크박스) · 제목 · 고른 값', <O key="8" n="1-8"><AccordionGroup n={nn} /></O>],
          ['9. 캐러셀', <O key="9" n="1-9"><CarouselBox n={nn} /></O>],
        ]}
      />
    );
  },
  content_graph: () => (
    <States
      all
      note="막대 · 조각 · 지점에 마우스를 올리면 이름과 값을 툴팁으로 보인다. 축은 0에서 시작하고, 그래프는 데이터에서 계산해 그린다."
      items={[
        ['1. 바 그래프 — 항목 간 크기 비교, 큰 값부터', <ChartCard key="1" n={nn} title="채널별 처리율" note="(단위: %, 채널별 접수 건=100% 기준)"><BarGraph n={nn} /></ChartCard>],
        ['2. 라인 그래프 — 기준(80%) 이상은 짙은 색', <ChartCard key="2" title="목표 달성률" note="(단위: %, 월 목표=100%)"><LineGraph /></ChartCard>],
        ['3. 파이 그래프 — 전체 대비 비율', <ChartCard key="3" title="상담 만족도" note="(단위: %, 전체 응답=100% 기준, N=200)"><PieGraph hot0={0} /></ChartCard>],
        ['4. 영역 그래프 — 기준 값만 채우고 비교 대상은 선, 목표는 점선', <ChartCard key="4" title="월별 개통 건수" note="(단위: 건)" legend={<AreaLegend n={nn} />}><AreaGraph /></ChartCard>],
      ]}
    />
  ),
  content_progress: () => (
    <States
      all
      note="진행 정도를 알 수 없으면 Spinner, 알 수 있으면 Progress Bar를 쓴다. 비활성(대기)은 막대를 채우지 않는다."
      items={[
        ['1. Spinner', <Out key="1" n="1-1" style={{ alignSelf: 'flex-start' }}><Box tone="faint"><Row gap={12}><Spinner label="처리 중" /><Text size={14} weight={600}>처리 중입니다.</Text></Row></Box></Out>],
        [
          '2. Progress Bar — 완료 / 진행 중 / 진행 중(수치 없음) / 오류 / 비활성',
          <Out key="2" n="1-2" style={{ alignSelf: 'flex-start' }}>
            <Box tone="faint" gap="space-20">
              <ProgressCard text="완료" value={100} status="completed" />
              <ProgressCard text="처리중" value={50} />
              <ProgressCard text="고객 정보를 불러오는 중" value={50} hidePct />
              <ProgressCard text="오류가 발생했습니다." value={32} status="error" />
              <ProgressCard text="대기" value={0} status="stopped" />
            </Box>
          </Out>,
        ],
      ]}
    />
  ),
};
