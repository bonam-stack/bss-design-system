// 등록 UI 패턴 동작 예시 · sidepanel_basic (사이드 패널) — 직접 해보기. 틀과 규칙은 ./kit.tsx (12-30 사용자 '직접 해보기 없는 것 대부분 만들어 줘')
// 스펙(sb-patterns-full sidepanel_basic) · 디스크립션(sb-descriptions/overlay.json)대로 화면 안 상태로만 흉내 낸다. 서버 호출 없음.
// - 여는 자리 4가지에 사이드 패널 아이콘: 텍스트 링크(요금제명) → 조회 · 행 hover 퀵 액션 → 편집 · 삭제 · 버튼(요금제 등록) → 신규 · 포인팅 링크(이메일 '미등록') → 부가 정보 섹션을 펼친 채 편집
// - 상태별 배지 문구 · 푸터(조회 닫기 단독 / 편집 취소 + 저장 / 신규 취소 + 등록 / 삭제 취소 + 위험 삭제) · 본문(섹션 1개 = 단일 목록, 2개 = 아코디언, 먼저 볼 섹션만 펼침)
// - 연 행은 배지 tone 계열 연한 바탕(neutral 회색 · warning 주황 · danger 빨강)으로 강조하고, 닫으면 되돌린다. 기준 화면은 딤 없이 계속 조작된다
// - 검증: 필수가 비면 주 동작 잠금 · 형식은 칸을 벗어날 때 · 서버 확인(중복 확인)은 칸 옆 버튼, 결과는 그 칸 도움말 · 값을 고치면 결과를 걷음
// - 저장 · 등록 성공 → 패널을 닫고 그 행만 갱신(바뀐 값 표시) · 처리 실패 → Alert · 삭제 → 위험 Dialog
// - 퀵 액션은 표가 좁아 가로로 넘칠 때도 보이는 표의 오른쪽 끝에 붙는다(sticky). 그 자리가 이메일 '미등록' 링크를 덮으면, 그 칸을 가리키는 동안은 퀵 액션이 비켜 준다
// - 저장 성공 뒤 포커스는 그 행 요금제명으로 간다(퀵 액션에서 열었으면 칩으로 돌아가면 칩이 바뀐 값을 덮으므로). 취소 · 닫기는 연 자리 그대로
// DS SidePanel 배지는 tone을 고를 수 없어(sb-ds-check 충돌 '상태 배지 색을 DS SidePanel에서 고를 수 없음') 배지 색은 늘 highlight이고, tone은 행 강조 색으로만 보인다.
// DS 도움말에는 성공 색이 없어(같은 충돌 목록) '쓸 수 있음' 결과는 기본 도움말 색으로 보인다.
// DS Scrollbar는 스크롤을 따라 움직이지 않는 장식이라 showScrollbar를 켜지 않고 본문은 기본 스크롤로 넘긴다(스펙 '본문이 넘칠 때 `showScrollbar:true`로 스크롤을 표시한다.'와 다름).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FC, HTMLAttributes, KeyboardEvent, ReactNode } from 'react';
import { Accordion, Alert, Button, Checkbox, Dialog, GridCell, GridHeader, GridText, Icon, SidePanel, TextField, tok } from '../../../ds';
import { Select } from '../pick';
import { Card, Grow, Row, Stack, Text } from '../kit';
import { Pair, w } from '../previews/parts';
import { afterOpen, Try } from './kit';

// ---------- 데이터 · 상태 ----------

type Plan = { code: string; name: string; st: string; fee: string; mail: string };
type Field = 'code' | 'name' | 'st' | 'mail';
const PLANS: Plan[] = [
  { code: 'P-101', name: '5G 프리미엄', st: '운영중', fee: '59,000원', mail: 'plan@sk.com' },
  { code: 'P-102', name: '5G 스탠다드', st: '운영중', fee: '49,000원', mail: '' },
  { code: 'P-103', name: 'LTE 베이직', st: '대기', fee: '33,000원', mail: '' },
];
const STATUS = ['운영중', '대기', '중지'];
const MAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// 오류 문구: 원인과 해결을 한 문장에 (스펙 예시 'example@sk.com 형식으로 입력해 주세요' 그대로)
const MAIL_MSG = 'example@sk.com 형식으로 입력해 주세요';
const CODE_MSG = { ok: '쓸 수 있는 요금제 코드입니다', dup: '이미 쓰는 요금제 코드입니다. 다른 코드를 입력해 주세요', need: '중복 확인을 눌러 쓸 수 있는지 확인해 주세요' } as const;

/** 패널이 하는 일 → 배지 문구 · tone(스펙 표) · 행 강조 바탕 · 주 동작 */
type Mode = 'view' | 'edit' | 'new' | 'del';
const MODE: Record<Mode, { badge: string; tone: string; color: string; bg?: string; primary?: string }> = {
  view: { badge: '조회', tone: 'neutral', color: '회색', bg: 'color-bg-neutral-muted' },
  edit: { badge: '편집', tone: 'warning', color: '주황', bg: 'color-bg-warning-faint', primary: '저장' },
  new: { badge: '신규', tone: 'success', color: '초록', primary: '등록' },
  del: { badge: '삭제', tone: 'danger', color: '빨강', bg: 'color-bg-danger-faint', primary: '삭제' },
};

/** 표 열: 행마다 따로 그리는 격자라 열 폭은 고정 값 · fr만 쓴다 (max-content는 행마다 달라진다) */
// 오른쪽 끝(퀵 액션이 덮는 자리)에는 누르는 것이 없는 열(상태 · 월정액)을 둔다 — 이메일 '미등록' 링크가 퀵 액션에 가리지 않게.
// 요금제명 · 이메일 열의 최소 폭은 글자가 한 줄에 들어가는 폭(요금제명 + 아이콘 · 'plan@sk.com'), 표 최소 폭(MIN_W)은 네 열 최소 폭의 합
const COLS = `minmax(${w(3)}, 1.5fr) minmax(${w(2.75)}, 1fr) ${w(2.25)} ${w(2.5)}`;
const MIN_W = w(3 + 2.75 + 2.25 + 2.5);
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

// ---------- 작은 부품 ----------

/** 표 안 글자 링크 + 사이드 패널 아이콘 (누르면 패널이 열린다는 표시) */
const OpenLink = ({ label, onClick, k, tag, strong }: { label: string; onClick: (el: HTMLElement) => void; k: string; tag: string; strong?: boolean }) => (
  <button
    type="button"
    data-link={`${tag}-${k}`}
    onClick={(e) => onClick(e.currentTarget)}
    style={{ display: 'inline-flex', alignItems: 'center', gap: tok('space-4'), padding: 0, border: 0, background: 'transparent', cursor: 'pointer', font: 'inherit', color: tok('color-fg-brand-strong-default'), textDecoration: 'underline', minWidth: 0 }}
  >
    <Text size={14} weight={strong ? 600 : 400} style={{ color: 'inherit', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
      {label}
    </Text>
    <Icon name="line/side-panel" size={tok('size-16')} />
  </button>
);

/** 표 칸 글자 한 줄 (넘치면 말줄임 + 툴팁 · 행 높이가 줄마다 달라지지 않게). strong = 방금 바뀐 값(굵은 강조색) */
const OneLine = ({ text, strong }: { text: string; strong?: boolean }) => (
  <span title={text} style={{ display: 'flex', flex: '1 1 0', minWidth: 0 }}>
    <Text
      size={14}
      weight={strong ? 600 : 400}
      tone={strong ? 'brand' : 'strong'}
      style={{ display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', ...(strong ? null : { color: tok('table-cell-color-fg-default') }) }}
    >
      {text}
    </Text>
  </span>
);

/** 사이드 패널 본문 여백 (상태 그림 previews/overlay.tsx PanelBody와 같은 값 · content 슬롯은 여백 없음) */
const PanelBody = ({ children }: { children: ReactNode }) => (
  <Stack gap={12} style={{ padding: `${tok('space-4')} ${tok('side-panel-header-space-padding-x')} ${tok('space-16')}` }}>
    {children}
  </Stack>
);

/** 예시 아래 한 줄: 방금 일어난 일 */
const Log = ({ children }: { children?: ReactNode }) => (
  <div aria-live="polite" style={{ minHeight: tok('size-20') }}>
    <Text size={14} tone="muted">
      {children ? <>최근 동작 · {children}</> : '\u00a0'}
    </Text>
  </div>
);

/** 딤 층 (예시 화면 전체 · 패널 위): 열 때 focus 선택자로 포커스, Tab 가두기, Esc, 닫히면 열기 전 자리로 포커스 복귀 */
function Dim({ children, focus, onEsc, onDim }: { children: ReactNode; focus: string; onEsc?: () => void; onDim?: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    box.current?.querySelector<HTMLElement>(focus)?.focus({ preventScroll: true });
    return () => {
      if (back?.isConnected) back.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      // Dialog는 자기 Esc 처리(닫기)가 먼저 돈다. 여기까지 오면(Alert) 확인과 같은 닫기, 뒤 패널까지 닫히지 않게 막는다
      e.preventDefault();
      e.stopPropagation();
      onEsc?.();
      return;
    }
    if (e.key !== 'Tab' || !box.current) return;
    const L = [...box.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.getClientRects().length > 0);
    if (!L.length) return;
    const [a, z] = [L[0], L[L.length - 1]];
    if (e.shiftKey && document.activeElement === a) (e.preventDefault(), z.focus());
    else if (!e.shiftKey && document.activeElement === z) (e.preventDefault(), a.focus());
  };
  return (
    <div
      ref={box}
      role="presentation"
      // 딤을 눌러도 포커스가 창 밖(페이지)으로 나가지 않게 기본 동작을 막는다 (Dialog는 딤으로 닫지 않고, Alert은 확인과 같은 닫기)
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return;
        e.preventDefault();
        onDim?.();
      }}
      onKeyDown={key}
      style={{ position: 'absolute', inset: 0, zIndex: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), background: tok('overlay-backdrop-color-bg-default') }}
    >
      {children}
    </div>
  );
}

// ---------- 예시 ----------

type Open = { mode: Mode; key: string | null; sec: 'basic' | 'extra'; n: number };
type Form = Record<Field, string>;
const EMPTY: Form = { code: '', name: '', st: '', mail: '' };

function SidePanelBasicDemo() {
  const [rows, setRows] = useState(PLANS);
  const [panel, setPanel] = useState<Open | null>(null);
  const [f, setF] = useState<Form>(EMPTY);
  const [secs, setSecs] = useState({ basic: true, extra: false });
  const [mailBad, setMailBad] = useState(false);
  const [code, setCode] = useState<keyof typeof CODE_MSG | null>(null);
  const [ask, setAsk] = useState<'del' | 'fail' | null>(null);
  const [fail, setFail] = useState(false);
  const [changed, setChanged] = useState<{ key: string; fields: Field[] } | null>(null);
  const [hov, setHov] = useState<string | null>(null);
  /** 퀵 액션 안에 포커스가 있는 행 (Tab으로 칩에 오면 보인다) */
  const [focQa, setFocQa] = useState<string | null>(null);
  /** 퀵 액션이 비켜 준 행: 좁은 폭에서 퀵 액션 자리가 이메일 '미등록' 링크를 덮을 때, 그 칸을 가리키는 동안 */
  const [yieldTo, setYieldTo] = useState<string | null>(null);
  const [log, setLog] = useState('');
  const panelRef = useRef<HTMLElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  /** 예시 틀 + 최근 동작 줄: 패널을 열면 푸터까지 보이게 화면 안으로 굴린다 */
  const viewRef = useRef<HTMLDivElement>(null);
  /** 패널을 연 자리 (닫으면 그리로 포커스) · 연 자리가 사라졌으면(삭제) 대신 갈 곳 */
  const trigger = useRef<HTMLElement | null>(null);
  const backSel = useRef<string | null>(null);
  const escNow = useRef(false);
  const [req, setReq] = useState<{ n: number; to: 'panel' | 'back'; sel?: string } | null>(null);
  const focusTo = (to: 'panel' | 'back', sel?: string) => setReq((r) => ({ n: (r?.n ?? 0) + 1, to, sel }));

  // 포커스 옮기기: 열면 패널 안(가리킨 칸 → 없으면 닫기 버튼), 닫으면 연 자리(사라졌으면 다음 행 링크 → 요금제 등록)
  useEffect(() => {
    if (!req) return;
    if (req.to === 'panel') {
      const root = panelRef.current;
      // 패널 푸터(닫기 · 저장 · 등록)까지 보이게 예시 틀을 화면 안으로 굴린다. 이미 다 보이면 그대로. 포커스는 옮기지 않는다(아래에서 패널 안으로)
      viewRef.current?.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      afterOpen(root, () => ((req.sel && root?.querySelector<HTMLElement>(req.sel)) || root?.querySelector<HTMLElement>('.ds-side-panel__close'))?.focus({ preventScroll: true }));
      return;
    }
    const t = trigger.current;
    const alt = backSel.current ? baseRef.current?.querySelector<HTMLElement>(backSel.current) : null;
    (t?.isConnected ? t : alt ?? addRef.current)?.focus({ preventScroll: true });
  }, [req]);

  const cur = panel?.key ? rows.find((r) => r.code === panel.key) : undefined;
  const mode = panel?.mode;
  const M = mode ? MODE[mode] : null;

  /** 패널 열기 (열린 채로 다른 행 · 다른 일을 누르면 그 내용으로 바뀐다) */
  const open = (m: Mode, key: string | null, el: HTMLElement, sec: 'basic' | 'extra' = 'basic') => {
    const r = key ? rows.find((x) => x.code === key) : undefined;
    trigger.current = el;
    backSel.current = null;
    setPanel((p) => ({ mode: m, key, sec, n: (p?.n ?? 0) + 1 }));
    setF(r ? { code: r.code, name: r.name, st: r.st, mail: r.mail } : EMPTY);
    setSecs({ basic: sec === 'basic', extra: sec === 'extra' });
    setMailBad(false);
    setCode(null);
    setChanged(null);
    const same = panel && panel.key === key && key !== null;
    if (same && panel.mode !== m) setLog(`같은 행에서 하는 일이 바뀜 · ${MODE[panel.mode].badge} → ${MODE[m].badge}: 배지 · 푸터 버튼 · 행 강조 색이 함께 바뀜`);
    else if (r) setLog(`${r.name} 행에서 ${MODE[m].badge} 상태로 열림 · 행 강조(${MODE[m].color}, ${MODE[m].tone})${sec === 'extra' ? ' · 가리킨 부가 정보 섹션을 펼친 채' : ''} · 표는 딤 없이 계속 조작됨`);
    else setLog(`[요금제 등록]으로 ${MODE[m].badge} 상태로 열림 (${MODE[m].tone}) · 푸터 취소 + 등록`);
    focusTo('panel', sec === 'extra' ? '[data-f="mail"] input' : undefined);
  };

  /** 닫기(닫기 X · Esc · 취소 · 닫기 · 저장 · 등록 · 삭제): 기준 화면의 하던 일은 그대로, 행 강조만 되돌리고 연 자리로 포커스.
   *  Esc는 DS SidePanel이 패널 안에 포커스가 있을 때 onClose로 부른다(논모달이라 기준 화면에서 누른 Esc로는 닫지 않는다) */
  const close = (how: string, note = '행 강조 해제 · 연 자리로 포커스 복귀') => {
    setPanel(null);
    setAsk(null);
    setLog(`${how} · 패널 닫힘 · ${note}`);
    focusTo('back');
  };

  const need: Field[] = mode === 'new' ? ['code', 'name', 'st'] : ['name', 'st'];
  const missing = need.some((k) => !f[k].trim());

  /** 주 동작(저장 · 등록): 필수는 버튼 잠금으로, 형식 · 서버 확인 · 종합 검사는 누를 때 그 칸 아래로 */
  const submit = () => {
    if (!panel || !mode) return;
    const badMail = !!f.mail && !MAIL.test(f.mail);
    const badCode = mode === 'new' && code !== 'ok';
    if (badMail || badCode) {
      if (badMail) setMailBad(true);
      if (badCode) setCode(code === 'dup' ? 'dup' : 'need');
      // 오류 문구가 보이도록 그 칸이 든 섹션을 펼치고 첫 오류 칸으로
      setSecs((s) => ({ basic: s.basic || badCode, extra: s.extra || badMail }));
      focusTo('panel', badCode ? '[data-f="code"] input' : '[data-f="mail"] input');
      setLog(`[${MODE[mode].primary}] 누름 · ${[badCode && '요금제 코드', badMail && '담당자 이메일'].filter(Boolean).join(' · ')} 칸 아래 인라인 오류로 알림 (요약 배너 없음)`);
      return;
    }
    if (fail) {
      setAsk('fail');
      setLog(`[${MODE[mode].primary}] 누름 · 처리 실패 → Alert (패널과 입력값은 그대로)`);
      return;
    }
    const v = { name: f.name.trim(), st: f.st, mail: f.mail.trim() };
    if (mode === 'edit' && cur) {
      const fields = (['name', 'st', 'mail'] as const).filter((k) => v[k] !== cur[k]);
      setRows((L) => L.map((r) => (r.code === cur.code ? { ...r, ...v } : r)));
      setChanged({ key: cur.code, fields: [...fields] });
      // 포커스는 그 행 요금제명으로: 퀵 액션 칩으로 돌아가면 칩이 보이는 채로 바뀐 값(상태 칸)을 덮는다.
      // 이메일 '미등록' 링크에서 열었으면 그 링크로(이메일을 넣어 링크가 사라졌으면 요금제명으로)
      const fromQa = !!trigger.current?.closest('[data-quick-action]');
      if (fromQa) trigger.current = null;
      backSel.current = `[data-link="name-${cur.code}"]`;
      const where = fromQa ? ' · 바뀐 값이 퀵 액션에 가리지 않게 그 행 요금제명으로 포커스' : '';
      close('[저장]', fields.length ? `${cur.name} 행만 갱신 · 바뀐 값(${fields.map((k) => ({ name: '요금제명', st: '상태', mail: '담당자 이메일' })[k]).join(' · ')})은 굵은 강조색으로 · 화면 전체 재조회 없음${where}` : `바뀐 값 없음 · 행 강조 해제${where}`);
    } else if (mode === 'new') {
      const c = f.code.trim();
      setRows((L) => [...L, { code: c, ...v, fee: '-' }]);
      setChanged({ key: c, fields: ['code', 'name', 'st', 'mail'] });
      close('[등록]', `목록에 ${v.name} 한 행만 추가(값은 굵은 강조색) · 화면 전체 재조회 없음 · [요금제 등록]으로 포커스 복귀`);
    }
  };

  /** 위험 Dialog에서 [삭제] 확인 */
  const remove = () => {
    if (!cur) return;
    if (fail) {
      setAsk('fail');
      setLog('삭제 확인 · 처리 실패 → Alert (패널은 그대로)');
      return;
    }
    const i = rows.findIndex((r) => r.code === cur.code);
    const next = rows[i + 1] ?? rows[i - 1];
    backSel.current = next ? `[data-link="name-${next.code}"]` : null;
    setRows((L) => L.filter((r) => r.code !== cur.code));
    close('삭제 확인', `${cur.name} 행만 목록에서 빠짐 · 연 자리가 사라져 ${next ? `다음 행(${next.name})` : '[요금제 등록]'}으로 포커스`);
  };

  // ---------- 패널 내용 ----------

  const codeField = (
    <Row gap={8} align="flex-start">
      <div data-f="code" style={{ flex: '1 1 0', minWidth: 0 }}>
        <TextField
          size="medium"
          label="요금제 코드"
          showLabel
          importance="required"
          placeholder="요금제 코드 입력"
          value={f.code}
          onChange={(x) => {
            setF({ ...f, code: x });
            // 값을 고치면 이전 확인 결과를 걷는다 · 최근 동작 줄도 함께 바꾼다
            if (code) (setCode(null), setLog('요금제 코드를 고침 · 이전 확인 결과 문구를 걷음 (다시 [중복 확인])'));
          }}
          invalid={code === 'dup' || code === 'need'}
          showHelperText={!!code}
          helperText={code ? CODE_MSG[code] : undefined}
          width="100%"
        />
      </div>
      {/* 서버 확인 버튼: 칸 옆, 입력 상자 높이에 맞춘다 (라벨 한 줄 + 라벨 간격 아래) */}
      <span style={{ display: 'flex', flexShrink: 0, marginTop: `calc(${tok('font-label-14-500-line-height')} + ${tok('text-field-label-space-gap')})` }}>
        <Button
          appearance="base"
          size="medium"
          label="중복 확인"
          disabled={!f.code.trim()}
          onClick={() => {
            const dup = rows.some((r) => r.code === f.code.trim());
            setCode(dup ? 'dup' : 'ok');
            setLog(`[중복 확인] · ${dup ? '쓸 수 없음 → 오류 문구' : '쓸 수 있음 → 확인 결과 문구'} (값을 고치면 결과를 걷음)`);
          }}
        />
      </span>
    </Row>
  );

  const form = (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <Accordion type="basic" size="medium" title="기본 정보" listState={secs.basic ? 'expanded' : 'collapsed'} onListStateChange={(s) => setSecs((x) => ({ ...x, basic: s === 'expanded' }))} width="100%">
        <Stack gap={16}>
          {mode === 'new' ? codeField : null}
          <div data-f="name">
            <TextField size="medium" label="요금제명" showLabel importance="required" placeholder="요금제명 입력" value={f.name} onChange={(x) => setF({ ...f, name: x })} width="100%" />
          </div>
          <div data-f="st">
            <Select size="medium" label="상태" showLabel importance="required" showRequired placeholder="상태 선택" options={STATUS} value={f.st} onChange={(x) => setF({ ...f, st: x })} width="100%" showScrollbar={false} />
          </div>
        </Stack>
      </Accordion>
      <Accordion type="basic" size="medium" title="부가 정보" listState={secs.extra ? 'expanded' : 'collapsed'} onListStateChange={(s) => setSecs((x) => ({ ...x, extra: s === 'expanded' }))} width="100%">
        <div data-f="mail">
          <TextField
            size="medium"
            label="담당자 이메일"
            showLabel
            placeholder="example@sk.com"
            value={f.mail}
            onChange={(x) => {
              setF({ ...f, mail: x });
              // 오류 상태에서 규칙을 만족하면 즉시 해제 (필수가 아니라 비워도 만족) · 최근 동작 줄도 함께 바꾼다
              if (mailBad && (!x || MAIL.test(x))) {
                setMailBad(false);
                setLog(x ? '담당자 이메일 형식을 맞춤 · 오류 문구 즉시 해제' : '담당자 이메일을 비움(필수 아님) · 오류 문구 즉시 해제');
              }
            }}
            onBlur={() => {
              if (f.mail && !MAIL.test(f.mail)) (setMailBad(true), setLog('담당자 이메일 칸을 벗어남 · 형식 오류를 그 칸 아래에 알림'));
            }}
            invalid={mailBad}
            showHelperText={mailBad}
            helperText={MAIL_MSG}
            width="100%"
          />
        </div>
      </Accordion>
    </div>
  );

  // 섹션 1개(조회 · 삭제) = 세로로 쌓은 단일 목록 / 섹션 2개(편집 · 신규) = 아코디언. key로 열 때마다 진입 상태(먼저 볼 섹션)부터
  const content = !panel ? null : (
    <div key={panel.n} style={{ display: 'flex', flexDirection: 'column' }}>
      {(mode === 'view' || mode === 'del') && cur ? (
        <PanelBody>
          <Pair k="요금제 코드" v={cur.code} />
          <Pair k="요금제명" v={cur.name} />
          <Pair k="상태" v={cur.st} />
          <Pair k="월정액" v={cur.fee} />
          <Pair k="담당자 이메일" v={cur.mail || '미등록'} />
        </PanelBody>
      ) : (
        form
      )}
    </div>
  );

  const fill = { flex: '1 1 0' };
  const actions = !mode ? null : mode === 'view' ? (
    <Button appearance="base" size="xlarge" label="닫기" style={fill} onClick={() => close('[닫기]')} />
  ) : (
    <>
      <Button appearance="base" size="xlarge" label="취소" style={fill} onClick={() => close('[취소]')} />
      <Button
        appearance={mode === 'del' ? 'danger' : 'primary'}
        size="xlarge"
        label={MODE[mode].primary}
        style={fill}
        disabled={mode !== 'del' && missing}
        onClick={() => (mode === 'del' ? (setAsk('del'), setLog('[삭제] 누름 · 위험 Dialog로 한 번 더 확인')) : submit())}
      />
    </>
  );

  // ---------- 기준 화면 (요금제 목록) ----------

  const rowBg = (key: string) => (panel?.key === key && M?.bg ? tok(M.bg) : undefined);
  // 방금 저장 · 등록한 행의 바뀐 값은 굵은 강조색으로 (다음에 패널을 열 때까지)
  const strong = (key: string, k: Field) => !!changed && changed.key === key && changed.fields.includes(k);
  // 이메일은 길 수 있어 한 줄 말줄임(줄바꿈되면 그 행만 높아진다)
  const cellText = (key: string, k: Field, text: string) => (strong(key, k) || k === 'mail' ? <OneLine text={text} strong={strong(key, k)} /> : <GridText text={text} />);

  return (
    <Stack gap={12}>
      <Row gap={8}>
        <Checkbox size="medium" label="저장 · 등록 · 삭제 실패로 흉내" selection={fail ? 'checked' : 'unchecked'} onSelectionChange={(s) => setFail(s === 'checked')} />
      </Row>
      {/* 아래 여백(scrollMarginBottom): 굴려 올릴 때 패널 푸터 버튼이 화면 오른쪽 아래 [디스크립션] 버튼에 가리지 않게 조금 더 올린다 */}
      <div ref={viewRef} style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), scrollMarginBottom: tok('space-32') }}>
      <div
        style={{ position: 'relative', height: w(15), overflow: 'hidden', borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint') }}
      >
        {/* 기준 화면: 패널이 붙는 오른쪽 자리를 비워 두어 열린 동안에도 표 전체가 보이고 조작된다 */}
        <div ref={baseRef} style={{ padding: tok('space-16'), maxWidth: `calc(100% - ${tok('side-panel-size-width')} - ${tok('space-16')})`, boxSizing: 'border-box' }}>
          <Card pad={0} style={{ overflow: 'hidden' }}>
            <Row gap={8} style={{ padding: `${tok('space-12')} ${tok('space-16')}` }}>
              <Text size={16} weight={600}>
                요금제 목록
              </Text>
              <Text size={14} tone="muted">
                총 {rows.length}건
              </Text>
              <Grow />
              <Button ref={addRef} appearance="primary" size="medium" label="요금제 등록" showLeadingIcon leadingIcon="line/side-panel" onClick={(e) => open('new', null, e.currentTarget)} />
            </Row>
            {/* 좁은 창에서는 열이 뭉개지지 않게 표만 가로로 스크롤한다 (1440 폭에서는 들어맞음). 퀵 액션은 스크롤해도 보이는 오른쪽 끝에 붙는다 */}
            <div style={{ overflowX: 'auto' }}>
            <div role="table" aria-label="요금제 목록" style={{ minWidth: MIN_W }}>
              <div role="row" style={{ display: 'grid', gridTemplateColumns: COLS }}>
                {['요금제명', '담당자 이메일', '상태', '월정액'].map((c) => (
                  <GridHeader key={c} label={c} showSort={false} width="100%" />
                ))}
              </div>
              {rows.map((r) => {
                const bg = rowBg(r.code);
                const look = bg ? undefined : hov === r.code ? 'hover' : 'default';
                // 마우스를 올린 행(비켜 준 동안 제외) 또는 Tab으로 칩에 온 행. 행의 링크에 포커스만 있을 때는 띄우지 않는다(바뀐 값 · 링크를 덮지 않게)
                const qa = (hov === r.code && yieldTo !== r.code) || focQa === r.code;
                // 칸은 1줄 i+1열에 못 박는다 (퀵 액션이 같은 줄 전체 칸을 차지해도 칸이 다음 줄로 밀리지 않게)
                const cell = (i: number, node: ReactNode, extra?: HTMLAttributes<HTMLDivElement>) => (
                  <GridCell key={i} width="100%" state={look} {...extra} style={{ gridRow: 1, gridColumn: i + 1, ...(bg ? { background: bg } : null) }}>
                    {node}
                  </GridCell>
                );
                // 좁은 폭: 퀵 액션 자리가 '미등록' 링크와 겹치면, 그 칸을 가리키는 동안 퀵 액션을 숨겨 링크를 누를 수 있게 한다 (넓은 폭에서는 겹치지 않아 그대로)
                const yieldProps: HTMLAttributes<HTMLDivElement> = {
                  onMouseEnter: (e) => {
                    const link = e.currentTarget.querySelector('[data-link]')?.getBoundingClientRect();
                    const bar = e.currentTarget.parentElement?.querySelector('[data-quick-action]')?.getBoundingClientRect();
                    if (link && bar && bar.left < link.right && bar.right > link.left) setYieldTo(r.code);
                  },
                  onMouseLeave: () => setYieldTo((y) => (y === r.code ? null : y)),
                };
                return (
                  <div
                    key={r.code}
                    role="row"
                    data-row={r.code}
                    onMouseEnter={() => setHov(r.code)}
                    onMouseLeave={() => (setHov((h) => (h === r.code ? null : h)), setYieldTo((y) => (y === r.code ? null : y)))}
                    style={{ display: 'grid', gridTemplateColumns: COLS }}
                  >
                    {cell(
                      0,
                      <OpenLink tag="name" k={r.code} label={r.name} strong={strong(r.code, 'name')} onClick={(el) => open('view', r.code, el)} />,
                    )}
                    {r.mail ? cell(1, cellText(r.code, 'mail', r.mail)) : cell(1, <OpenLink tag="mail" k={r.code} label="미등록" onClick={(el) => open('edit', r.code, el, 'extra')} />, yieldProps)}
                    {cell(2, cellText(r.code, 'st', r.st))}
                    {cell(3, <GridText text={r.fee} />)}
                    {/* 퀵 액션: 행에 마우스를 올리거나 Tab으로 칩에 오면 오른쪽 끝에 (숨긴 동안에도 Tab으로 갈 수 있다).
                        같은 줄 전체 칸을 차지하고 오른쪽에 붙되 sticky라, 표가 가로로 넘쳐도 보이는 표의 오른쪽 끝에 머문다 */}
                    <div
                      data-quick-action=""
                      onFocus={() => setFocQa(r.code)}
                      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node | null) && setFocQa((x) => (x === r.code ? null : x))}
                      style={{
                        gridRow: 1,
                        gridColumn: '1 / -1',
                        justifySelf: 'end',
                        alignSelf: 'stretch',
                        position: 'sticky',
                        right: 0,
                        zIndex: 1,
                        marginBottom: tok('table-border-width'),
                        display: 'flex',
                        alignItems: 'center',
                        gap: tok('space-4'),
                        padding: `0 ${tok('space-12')}`,
                        background: bg ?? tok('table-cell-color-bg-hover'),
                        boxShadow: tok('shadow-small'),
                        opacity: qa ? 1 : 0,
                        pointerEvents: qa ? undefined : 'none',
                      }}
                    >
                      <Button appearance="base" size="small" label="편집" aria-label={`${r.name} 편집`} showLeadingIcon leadingIcon="line/side-panel" onClick={(e) => open('edit', r.code, e.currentTarget)} />
                      <Button appearance="base" size="small" label="삭제" aria-label={`${r.name} 삭제`} showLeadingIcon leadingIcon="line/side-panel" onClick={(e) => open('del', r.code, e.currentTarget)} />
                    </div>
                  </div>
                );
              })}
              {!rows.length ? (
                <div style={{ padding: tok('space-24'), textAlign: 'center' }}>
                  <Text size={14} tone="faint">
                    등록된 요금제가 없습니다
                  </Text>
                </div>
              ) : null}
            </div>
            </div>
          </Card>
        </div>

        {/* 사이드 패널: 화면 오른쪽 끝, 위아래를 채워 붙는다(딤 없음). 헤더 · 푸터 고정, 본문만 스크롤 */}
        <div style={{ position: 'absolute', top: 0, right: 0, bottom: 0, display: 'flex', pointerEvents: panel ? undefined : 'none' }}>
          <SidePanel
            ref={panelRef}
            open={!!panel}
            title={mode === 'new' ? '요금제 등록 정보' : '요금제 정보'}
            showBadge
            badgeLabel={M?.badge}
            onKeyDownCapture={(e) => {
              escNow.current = e.key === 'Escape';
            }}
            onKeyDown={() => {
              escNow.current = false;
            }}
            onClose={() => close(escNow.current ? 'Esc' : '닫기(X)')}
            content={content}
            actions={actions}
          />
        </div>

        {ask === 'del' && cur ? (
          <Dim focus=".ds-dialog__secondaryAction">
            <Dialog
              title="요금제 삭제"
              message={`${cur.name} 요금제가 삭제되며 복구할 수 없습니다.`}
              secondaryLabel="취소"
              primaryLabel="삭제"
              primaryVariants="danger"
              onSecondary={() => (setAsk(null), setLog('Dialog [취소] · 삭제하지 않음, 패널 [삭제]로 포커스 복귀'))}
              onClose={() => (setAsk(null), setLog('Dialog 닫기(X · Esc) · 삭제하지 않음, 패널 [삭제]로 포커스 복귀'))}
              onPrimary={remove}
            />
          </Dim>
        ) : null}
        {ask === 'fail' && mode ? (
          <Dim focus=".ds-alert__actions button" onEsc={() => (setAsk(null), setLog('Alert Esc · 확인과 같은 닫기, 패널은 그대로'))} onDim={() => (setAsk(null), setLog('Alert 딤 클릭 · 확인과 같은 닫기, 패널은 그대로'))}>
            <Alert
              title={`${MODE[mode].primary}하지 못했습니다`}
              message={mode === 'del' ? '잠시 후 다시 시도해 주세요.' : '잠시 후 다시 시도해 주세요. 입력한 내용은 그대로 남아 있습니다.'}
              actionLabel="확인"
              onConfirm={() => (setAsk(null), setLog('Alert [확인] · 패널과 입력값은 그대로, 누른 버튼으로 포커스 복귀'))}
            />
          </Dim>
        ) : null}
      </div>
      <Log>{log}</Log>
      </div>
    </Stack>
  );
}

// ---------- 등록 ----------

export const sidepanel: Record<string, FC> = {
  sidepanel_basic: () => (
    <Try hint="요금제명(사이드 패널 아이콘)을 누르면 조회, 행에 마우스를 올리면 오른쪽 끝에 뜨는 퀵 액션 [편집] · [삭제]를 누르면 편집 · 삭제, [요금제 등록]을 누르면 신규 상태로 오른쪽 패널이 딤 없이 열립니다. 상태마다 배지 문구 · 푸터 버튼 · 연 행의 강조 색이 바뀌고, 이메일 '미등록'을 누르면 부가 정보 섹션을 펼친 채 엽니다. 필수를 비우면 주 동작이 잠기고, 이메일 형식은 칸을 벗어날 때 · 요금제 코드는 [중복 확인]으로 그 칸 아래에 알립니다. 저장 · 등록하면 패널이 닫히고 그 행만 바뀌며, 위 체크를 켜면 처리 실패 Alert이 뜹니다.">
      <SidePanelBasicDemo />
    </Try>
  ),
};
