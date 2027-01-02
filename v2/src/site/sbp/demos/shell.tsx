// SB 블록 직접 해보기 · 앱 셸 · 화면 틀 (커뮤니케이터 · 본문 · 상세페이지 · 오류 화면 · GNB · 사이드 내비게이션 바). 틀과 규칙은 ./kit.tsx
// 모양은 상태 그림(previews/shell.tsx)의 부품을 그대로 쓰고, 여기서는 상태와 동작만 붙인다.
import { useEffect, useRef, useState } from 'react';
import type { FC, KeyboardEvent, ReactNode } from 'react';
import { Badge, Button, Callout, Dialog, FilterChip, Tabs, Toast, tok } from '../../../ds';
import { DataGrid, Row, Stack, Text } from '../kit';
import { BODY_TABS, Communicator, Content, ContextBar, DETAIL, DETAIL3, ERRORS, EVENTS, Empty, ErrorBody, Gnb, Info, LoadingRows, Lnb, Page, PageCta, PageTitle, RecordTitle, SESSIONS, SUMMARY, SearchPanel, ShellFrame, TASK_NAME } from '../previews/shell';
import type { ErrKind, Session } from '../previews/shell';
import { Try } from './kit';

const h82 = (n: number) => `calc(${tok('size-82')} * ${n})`;
const line = `${tok('border-width-1')} solid ${tok('color-border-neutral-muted')}`;

/** 처리 결과 한 줄 (화면 안에서만 흉내 낸 것) */
const Log = ({ children }: { children: ReactNode }) => (
  <div aria-live="polite" style={{ minHeight: tok('size-20') }}>
    <Text size={12} tone="muted">
      {children}
    </Text>
  </div>
);
/** 예시 영역 위에 뜨는 확인 창 (감싼 상자는 position: relative) */
const Confirm = ({ title, message, ok, danger, onOk, onCancel }: { title: string; message: string; ok: string; danger?: boolean; onOk: () => void; onCancel: () => void }) => (
  <div style={{ position: 'absolute', inset: 0, zIndex: 3, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: tok('space-24'), background: tok('color-bg-backdrop') }}>
    <Dialog title={title} message={message} primaryLabel={ok} primaryVariants={danger ? 'danger' : 'primary'} secondaryLabel="취소" onPrimary={onOk} onSecondary={onCancel} onClose={onCancel} />
  </div>
);
/** 잠깐 뒤에 실행 (조회 · 재시도 흉내). 화면을 떠나면 멈춘다 */
function useLater() {
  const t = useRef<number>();
  useEffect(() => () => window.clearTimeout(t.current), []);
  return (fn: () => void, ms = 700) => {
    window.clearTimeout(t.current);
    t.current = window.setTimeout(fn, ms);
  };
}

// ---------- 커뮤니케이터 ----------

function CommunicatorDemo() {
  const [call, setCall] = useState<'on' | 'idle'>('on');
  const [sec, setSec] = useState(210);
  const [tab, setTab] = useState('ai');
  const [sub, setSub] = useState('ctx');
  const [opened, setOpened] = useState(['ars', 'plan']);
  const [ask, setAsk] = useState(false);
  const [more, setMore] = useState(false);
  const [log, setLog] = useState('');
  useEffect(() => {
    if (call !== 'on') return;
    const t = window.setInterval(() => setSec((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [call]);
  return (
    <Stack gap={12}>
      <div style={{ position: 'relative', width: 'max-content', maxWidth: '100%' }}>
        <Communicator
          call={call}
          time={`+${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`}
          tab={tab}
          sub={sub}
          opened={opened}
          onTab={setTab}
          onSub={setSub}
          onToggle={(id) => setOpened((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))}
          onAction={(a) => setLog(`'${a}' 업무 탭을 본문에 엽니다. 커뮤니케이터는 그대로 있습니다.`)}
          onEnd={() => setAsk(true)}
          onDial={() => {
            setSec(0);
            setCall('on');
            setLog('수동다이얼로 새 콜을 시작했습니다.');
          }}
          onMore={() => setMore((m) => !m)}
          menu={
            more ? (
              <div style={{ position: 'absolute', zIndex: 2, right: 0, top: '100%', padding: `${tok('space-10')} ${tok('space-14')}`, border: line, borderRadius: tok('radius-8'), background: tok('color-bg-base'), boxShadow: tok('shadow-medium') }}>
                <Text size={14} tone="muted">
                  (TBD) 더보기 메뉴 항목
                </Text>
              </div>
            ) : null
          }
        >
          <Text size={14} tone="muted" style={{ padding: tok('space-24'), textAlign: 'center' }}>
            {tab === 'box' ? '수/발신함' : '동료채팅'} 내용이 들어갈 자리입니다. (TBD)
          </Text>
        </Communicator>
        {ask ? (
          <Confirm
            title="상담 종료"
            message="진행 중인 상담을 종료하시겠습니까?"
            ok="상담종료"
            onOk={() => {
              setAsk(false);
              setCall('idle');
              setLog('상담을 종료했습니다.');
            }}
            onCancel={() => setAsk(false)}
          />
        ) : null}
      </div>
      <Log>{log}</Log>
    </Stack>
  );
}

// ---------- 본문 · 상세페이지 공통: 유형 칩 · 조건 해제 · 페이지 이동이 되는 컨텐트 ----------

const APPLIED = [{ id: 'store', label: '처리점 : 강남점' }];
/** 거르고 넘기는 컨텐트 */
function LiveContent({ title, loading, search }: { title?: string; loading?: boolean; search?: boolean }) {
  const [type, setType] = useState('전체');
  const [applied, setApplied] = useState(APPLIED);
  const [page, setPage] = useState(1);
  const [folded, setFolded] = useState(false);
  const rows = EVENTS.filter((r) => (type === '전체' || `유형${r[2]}` === type) && (!applied.length || r[3] === '강남점'));
  const clear = () => {
    setApplied([]);
    setPage(1);
  };
  return (
    <Content
      title={title}
      search={search}
      rows={rows.slice((page - 1) * 5, page * 5)}
      total={rows.length}
      page={page}
      type={type}
      applied={applied}
      folded={folded}
      onFold={() => setFolded((f) => !f)}
      onType={(t) => {
        setType(t);
        setPage(1);
      }}
      onRemove={clear}
      onClear={clear}
      onPage={setPage}
      body={loading ? <LoadingRows /> : rows.length ? undefined : <Empty icon="line/search" title="조건에 맞는 이력이 없습니다." desc="적용한 조건을 해제하거나 다른 유형을 선택해 주세요." />}
    />
  );
}

function BodyDemo() {
  const [name, setName] = useState('홍길동');
  const [who, setWho] = useState('홍길동');
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('0');
  const [loading, setLoading] = useState(false);
  const [round, setRound] = useState(0);
  const [err, setErr] = useState('');
  const later = useLater();
  const search = () => {
    if (!name.trim()) return setErr('조회할 값을 입력해 주세요.');
    setErr('');
    setLoading(true);
    later(() => {
      setWho(name.trim());
      setLoading(false);
      setRound((r) => r + 1);
    });
  };
  return (
    <div style={{ height: h82(9), overflowY: 'auto', borderRadius: tok('radius-12') }}>
      <Page>
        <PageTitle>고객정보 조회</PageTitle>
        <Callout tone="info" title="개인정보가 포함된 화면입니다. 업무 목적으로만 조회해 주세요." showDescription={false} showClose={false} />
        <SearchPanel name={name} onName={setName} onReset={() => { setName(''); setErr(''); }} onSearch={search} />
        {err ? <Callout tone="danger" title={err} showDescription={false} showClose={false} /> : null}
        <Info open={open} summary={SUMMARY.map(([k, v]) => [k, k === '고객명' ? who : v])} detail={DETAIL} onToggle={() => setOpen((o) => !o)} />
        <Tabs type="underline" size="large" items={BODY_TABS} value={tab} onValueChange={setTab} />
        <LiveContent key={`${tab}-${round}`} title={BODY_TABS[Number(tab)].label} loading={loading} />
      </Page>
    </div>
  );
}

const PEOPLE = ['홍길동', '이서연', '박민준', '최지우', '정하윤', '강도현', '조예은', '윤시우', '장수아', '임건우', '한지민', '오세훈'].map((n, i) => ({ name: n, phone: `010-${1234 + i * 101}-${5678 - i * 37}`, plan: ['5G 프리미엄', '5G 스탠다드', '5G 슬림'][i % 3] }));
/** 목록 ↔ 상세: 목록으로 돌아오면 유형 · 스크롤 위치가 그대로다. 상세 화면 맨 아래 페이지 CTA는 스크롤해도 아래에 붙어 있다 */
function DetailDemo() {
  const [plan, setPlan] = useState('전체');
  const [cur, setCur] = useState<(typeof PEOPLE)[number] | null>(null);
  const [open, setOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [hist, setHist] = useState(false);
  const [log, setLog] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const top = useRef(0);
  const later = useLater();
  const go = (p: (typeof PEOPLE)[number]) => {
    top.current = box.current?.scrollTop || 0;
    setCur(p);
    setHist(false);
    setLog('');
    setLoading(true);
    later(() => setLoading(false));
  };
  const back = () => setCur(null);
  useEffect(() => {
    if (!box.current) return;
    box.current.scrollTop = cur ? 0 : top.current;
    if (cur) box.current.focus({ preventScroll: true });
  }, [cur]);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && cur) {
      e.stopPropagation();
      back();
    }
  };
  return (
    <Stack gap={12}>
      <div ref={box} tabIndex={-1} onKeyDown={onKey} style={{ height: h82(6), overflowY: 'auto', borderRadius: tok('radius-12'), outline: 'none' }}>
        {cur ? (
          <Page>
            <ContextBar onBack={back} />
            <RecordTitle title={cur.name} phone={cur.phone} onHistory={() => setHist((h) => !h)} />
            {hist ? <Callout tone="neutral" title="변경 이력" description="2026.11.02 요금제 변경 · 2026.08.14 청구지 변경" onClose={() => setHist(false)} /> : null}
            <Info open={open} summary={[['고객명', cur.name], ['생년월일', '1988.**.**'], ['요금제', cur.plan]]} detail={DETAIL3} onToggle={() => setOpen((o) => !o)} />
            <LiveContent loading={loading} search={false} />
            {/* 페이지 CTA: 본문 맨 아래 고정 (스크롤 상자 아래에 붙는다) */}
            <div style={{ position: 'sticky', bottom: 0, zIndex: 1 }}>
              <PageCta onCancel={() => setLog('저장하지 않은 변경 내용을 되돌렸습니다. (흉내)')} onSave={() => setLog(`${cur.name} 화면 전체의 변경 내용을 저장했습니다. (흉내)`)} />
            </div>
          </Page>
        ) : (
          <Page>
            <PageTitle>고객정보 조회</PageTitle>
            <Row gap={8} style={{ padding: `${tok('space-10')} 0` }}>
              {['전체', '5G 프리미엄', '5G 스탠다드', '5G 슬림'].map((t) => (
                <FilterChip key={t} size="medium" label={t} selection={t === plan ? 'selected' : 'unselected'} onSelectionChange={() => setPlan(t)} />
              ))}
            </Row>
            <DataGrid
              cols={[{ label: '고객명' }, { label: '회선번호' }, { label: '요금제' }, { label: '상세', align: 'center' }]}
              rows={PEOPLE.filter((p) => plan === '전체' || p.plan === plan).map((p) => [p.name, p.phone, p.plan, <Button type="iconPlain" size="medium" icon="line/arrow-right" label={`${p.name} 상세로 이동`} onClick={() => go(p)} />])}
            />
          </Page>
        )}
      </div>
      <Log>{cur ? log : ''}</Log>
    </Stack>
  );
}

// ---------- 전역 예외 화면 ----------

const KINDS: [ErrKind, string][] = [
  ['session', '세션 만료'],
  ['transfer', '권한 없음'],
  ['server', '서버 오류'],
  ['network', '네트워크 끊김'],
];
function ErrorDemo() {
  const [kind, setKind] = useState<ErrKind>('session');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState('');
  const later = useLater();
  const pick = (k: ErrKind) => {
    setKind(k);
    setDone('');
    setBusy(false);
  };
  const cta = (l: string) => {
    if (l === '권한 요청') setKind('waitTransfer');
    else if (l === '다시 시도') {
      setBusy(true);
      later(() => {
        setBusy(false);
        setDone('화면을 다시 불러왔습니다.');
      });
    } else setDone({ '다시 로그인': '로그인 화면으로 이동합니다.', 이전으로: '이전 화면으로 돌아갑니다.', '업무 이관': '업무 이관 화면을 엽니다. (TBD)' }[l] || '');
  };
  const group = ERRORS[kind].code === 'CODE 403' ? 'transfer' : kind;
  const body = done ? (
    <Stack gap={16} align="center" style={{ padding: `${tok('space-40')} ${tok('space-24')}` }}>
      <Text size={16} weight={600}>
        {done}
      </Text>
      <Button appearance="base" size="medium" label="예외 화면 다시 보기" onClick={() => pick(group)} />
    </Stack>
  ) : (
    <ErrorBody kind={kind} busy={busy} onCta={cta} />
  );
  return (
    <Stack gap={16}>
      <Row gap={8}>
        {KINDS.map(([k, l]) => (
          <FilterChip key={k} size="medium" label={l} selection={k === group ? 'selected' : 'unselected'} onSelectionChange={() => pick(k)} />
        ))}
      </Row>
      {kind === 'session' ? <div style={{ border: line, borderRadius: tok('radius-12') }}>{body}</div> : <ShellFrame>{body}</ShellFrame>}
    </Stack>
  );
}

// ---------- GNB ----------

const NEW_TASKS = ['부가서비스', '기기변경', '청구내역'];
function GnbDemo() {
  const [ss, setSs] = useState<Session[]>(SESSIONS);
  const [open, setOpen] = useState('s2');
  const [task, setTask] = useState('b');
  const [list, setList] = useState(false);
  const [ask, setAsk] = useState<Session | null>(null);
  const [log, setLog] = useState('');
  const seq = useRef(0);
  const show = (id: string, L = ss) => {
    const s = L.find((x) => x.id === id);
    setOpen(id);
    setTask(s ? (s.support ? 'home' : s.tasks[s.tasks.length - 1]?.id || '') : '');
    setList(false);
  };
  const drop = (s: Session) => {
    const L = ss.filter((x) => x.id !== s.id);
    setSs(L);
    setAsk(null);
    if (open === s.id) show(L[0]?.id || '', L);
    setLog(`${s.name} 세션을 닫았습니다.`);
  };
  const close = (id: string) => {
    const s = ss.find((x) => x.id === id)!;
    if (s.support) {
      setSs(ss.map((x) => (x.id === id ? { ...x, tasks: x.tasks.filter((t) => t.id === 'home') } : x)));
      if (open === id) setTask('home');
      setLog('HOME을 제외한 지원업무 탭을 모두 닫았습니다.');
    } else if (s.tasks.some((t) => t.st === 'progress' || t.st === 'wait')) setAsk(s);
    else drop(s);
  };
  const closeTask = (id: string, t: string) => {
    const s = ss.find((x) => x.id === id)!;
    const rest = s.tasks.filter((x) => x.id !== t);
    setSs(ss.map((x) => (x.id === id ? { ...x, tasks: rest } : x)));
    if (task === t) setTask(rest[rest.length - 1]?.id || '');
    setLog(`${s.tasks.find((x) => x.id === t)?.label} 탭을 닫았습니다.`);
  };
  const cur = ss.find((s) => s.id === open);
  const ct = cur?.tasks.find((t) => t.id === task);
  return (
    <Stack gap={12}>
      <div style={{ position: 'relative' }}>
        <Gnb
          sessions={ss}
          open={open}
          task={task}
          listOpen={list}
          onList={() => setList((x) => !x)}
          onPick={(id) => show(id)}
          onNew={() => {
            const id = `n${++seq.current}`;
            const L = [...ss];
            L.splice(L.filter((s) => !s.support).length, 0, { id, name: `신규고객${seq.current}`, tasks: [{ id: `${id}t`, label: '통합고객정보', st: 'progress' }] });
            setSs(L);
            show(id, L);
            setLog('미인증 업무 대상을 추가했습니다.');
          }}
          onOpen={(id) => (id === open ? setLog(`${cur?.name} Workspace로 이동합니다.`) : show(id))}
          onTask={(_, t) => setTask(t)}
          onCloseTask={closeTask}
          onAdd={(id) => {
            const k = ++seq.current;
            setSs(ss.map((s) => (s.id === id ? { ...s, tasks: [...s.tasks, { id: `t${k}`, label: NEW_TASKS[k % 3], st: 'progress' }] } : s)));
            setTask(`t${k}`);
          }}
          onClose={close}
        />
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: tok('space-8'), height: h82(3), border: line }}>
          <Text size={14} tone="muted">
            {cur ? `${cur.name} · ${ct?.label ?? 'Workspace'}` : '열린 업무가 없습니다.'}
          </Text>
          {ct?.st ? <Badge tone="neutral" emphasis="subtle" size="medium" label={TASK_NAME[ct.st]} /> : null}
        </div>
        {ask ? <Confirm title="업무세션 닫기" message={`진행 중인 업무가 있습니다. (${ask.tasks.map((t) => t.label).join(', ')}) 세션을 닫으시겠습니까?`} ok="닫기" danger onOk={() => drop(ask)} onCancel={() => setAsk(null)} /> : null}
      </div>
      <Log>{log}</Log>
    </Stack>
  );
}

// ---------- 사이드 내비게이션 바 ----------

function LnbDemo() {
  const [open, setOpen] = useState('');
  const [dark, setDark] = useState(false);
  const [ext, setExt] = useState(false);
  const [msg, setMsg] = useState('');
  return (
    <Stack gap={16}>
      <Row gap={8}>
        <FilterChip size="medium" label="외부망 접속" selection={ext ? 'selected' : 'unselected'} onSelectionChange={() => setExt((x) => !x)} />
      </Row>
      <Row gap={24} align="flex-start">
        <Lnb open={open} external={ext} dark={dark} todo="3" onOpen={(id) => setOpen((o) => (o === id ? '' : id))} onMode={() => { setDark((d) => !d); setMsg(dark ? '밝은 화면으로 바꿨습니다.' : '어두운 화면으로 바꿨습니다.'); }} onRow={(r) => { setMsg(`'${r}' 화면을 엽니다.`); setOpen(''); }} />
        {msg ? <Toast message={msg} /> : null}
      </Row>
    </Stack>
  );
}

export const shell: Record<string, FC> = {
  communicator: () => (
    <Try hint="탭을 바꾸고, 요청사항을 펼치고, [상담종료]와 [수동다이얼]을 눌러 보세요. 통화 시간은 계속 올라갑니다. 종료 확인 창은 (TBD)입니다.">
      <CommunicatorDemo />
    </Try>
  ),
  layout_body: () => (
    <Try hint="[조회]로 다시 불러오고, 상세정보를 [열기]로 펼치면 컨텐트가 아래로 밀립니다. 탭 · 유형 칩 · 적용 조건 · 페이지도 눌러 보세요. 이 상자 안이 한 화면입니다.">
      <BodyDemo />
    </Try>
  ),
  detail_page: () => (
    <Try hint="목록을 조금 내린 뒤 행의 화살표를 눌러 상세로 들어가고, [뒤로]나 Esc로 돌아와 보세요. 고른 요금제와 스크롤 위치가 그대로 있습니다. 상세에서는 상세정보 [접기] · [열기]와, 내려도 맨 아래에 붙어 있는 페이지 CTA [취소] · [저장]도 눌러 보세요.">
      <DetailDemo />
    </Try>
  ),
  error_screen: () => (
    <Try hint="예외 유형을 바꿔 보고 복구 버튼을 눌러 보세요. 권한 없음에서 [권한 요청]을 누르면 승인 대기중으로 바뀝니다.">
      <ErrorDemo />
    </Try>
  ),
  'b-gnb': () => (
    <Try hint="접힌 세션을 눌러 펼치고, 업무 탭을 추가하거나 닫아 보세요. 진행 중이거나 대기 중인 업무가 있는 세션을 닫으면 확인을 받습니다.">
      <GnbDemo />
    </Try>
  ),
  'b-lnb': () => (
    <Try hint="항목을 누르면 패널이 열리고, 다른 항목을 누르면 앞서 연 패널은 닫힙니다. 외부망 접속을 켜면 로고 아래에 배지가 붙습니다.">
      <LnbDemo />
    </Try>
  ),
};
