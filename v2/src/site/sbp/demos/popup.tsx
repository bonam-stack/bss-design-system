// SB 블록 직접 해보기 · 팝업 · 표 도구 (유틸리티 팝업 · 주소 찾기 · 파일 · 엑셀 · 크게 보기 · 자동완성 · 텍스트 검색). 틀과 규칙은 ./kit.tsx
// 상태 그림(previews/popup.tsx)과 같은 블록 컴포넌트에 화면 안 상태만 이어 실제로 움직이게 했다. 서버 전송 · 다운로드는 흉내만 낸다.
import { useEffect, useRef, useState } from 'react';
import type { FC, ReactNode } from 'react';
import { Button, SearchField, TextArea, Toast, tok } from '../../../ds';
import { Card, Row, Stack, Stage, Text } from '../kit';
import { ADDRS, AddrDataRow, AddrEditPanel, AddrEditRow, AddressPop, BILLS, BILL_ADDR, DownPop, ExcelPop, FILE_MAX, FIND_COLS, FileCardPop, FileListPop, FindBar, FindTable, FullPop, KeyboardPop, PLANS, PlanCalc, Pop, WinButtons, XROWS, findHits, wonText } from '../previews/popup';
import type { Addr, UFile, XFilter } from '../previews/popup';
import { Try } from './kit';

/** 뒤 화면: 팝업을 여는 자리 */
const Host = ({ children }: { children: ReactNode }) => (
  <Card>
    <Row gap={12} wrap>
      {children}
    </Row>
  </Card>
);
/** 잠깐 보이는 토스트 (3초) */
function useToast(): [ReactNode, (m: string) => void] {
  const [msg, setMsg] = useState<{ t: string; k: number } | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = window.setTimeout(() => setMsg(null), 3000);
    return () => window.clearTimeout(id);
  }, [msg]);
  return [
    <div aria-live="polite" style={{ display: 'flex', justifyContent: 'center', minHeight: tok('size-52') }}>
      {msg ? <Toast key={msg.k} message={msg.t} /> : null}
    </div>,
    (t) => setMsg((m) => ({ t, k: (m?.k ?? 0) + 1 })),
  ];
}
/** on인 동안 ms마다 fn (마지막에 넘긴 fn을 부른다) */
function useTick(on: boolean, ms: number, fn: () => void) {
  const last = useRef(fn);
  last.current = fn;
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => last.current(), ms);
    return () => window.clearInterval(id);
  }, [on, ms]);
}

// ---------- 유틸리티 팝업 ----------

/** 도구 창 하나: 헤더를 끌어 옮긴다. 닫기는 그 창만 */
function ToolWin({ title, at, onClose, children }: { title: string; at: number; onClose: () => void; children: ReactNode }) {
  const [pos, setPos] = useState({ x: at, y: at });
  const [min, setMin] = useState(false);
  const [max, setMax] = useState(false);
  const from = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      onPointerDown={(e) => {
        const t = e.target as HTMLElement;
        if (max || !t.closest('.ds-modal__header') || t.closest('button')) return;
        from.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => from.current && setPos({ x: Math.max(0, e.clientX - from.current.x), y: Math.max(0, e.clientY - from.current.y) })}
      onPointerUp={() => (from.current = null)}
      style={{ position: 'absolute', left: max ? 0 : pos.x, top: max ? 0 : pos.y, width: max ? '100%' : `calc(${tok('size-360')} + ${tok('size-274')})`, maxWidth: '100%' }}
    >
      <Pop size={max ? 'large' : 'small'} title={title} onClose={onClose} actions={<WinButtons max={max} onMin={() => setMin(!min)} onMax={() => (setMin(false), setMax(!max))} />}>
        {min ? undefined : children}
      </Pop>
    </div>
  );
}
function UtilityDemo() {
  const [open, setOpen] = useState<string[]>(['calc']);
  const [menu, setMenu] = useState('요금 조회');
  const [plan, setPlan] = useState<string>(PLANS[0][0]);
  const [lines, setLines] = useState(2);
  const [sale, setSale] = useState('선택약정 25%');
  const [total, setTotal] = useState<string>();
  const [memo, setMemo] = useState('');
  const show = (k: string) => setOpen((o) => (o.includes(k) ? o : [...o, k]));
  const close = (k: string) => setOpen((o) => o.filter((x) => x !== k));
  return (
    <Stack gap={12}>
      <Host>
        <Text weight={600}>유틸리티</Text>
        <Button appearance="secondary" size="medium" label="요금제 계산기" onClick={() => show('calc')} />
        <Button appearance="secondary" size="medium" label="메모장" onClick={() => show('memo')} />
        <Text weight={600}>업무 메뉴</Text>
        {['요금 조회', '회선 관리'].map((m) => (
          <Button key={m} appearance={m === menu ? 'accent' : 'base'} size="medium" label={m} onClick={() => setMenu(m)} />
        ))}
      </Host>
      <div style={{ position: 'relative', overflow: 'hidden', height: `calc(${tok('size-82')} * 6)`, padding: tok('space-16'), borderRadius: tok('radius-8'), background: tok('color-bg-neutral-faint') }}>
        <Text tone="faint">{`${menu} 화면 — 메뉴를 바꿔도 도구 창은 남습니다`}</Text>
        {open.map((k) =>
          k === 'calc' ? (
            <ToolWin key={k} title="요금제 계산기" at={48} onClose={() => close(k)}>
              <PlanCalc plan={plan} lines={lines} sale={sale} total={total} onPlan={setPlan} onLines={setLines} onSale={setSale} onCalc={() => setTotal(wonText(Math.round((PLANS.find((p) => p[0] === plan)?.[1] ?? 0) * lines * (sale === '없음' ? 1 : 0.75))))} />
            </ToolWin>
          ) : (
            <ToolWin key={k} title="메모장" at={96} onClose={() => close(k)}>
              <TextArea aria-label="메모" value={memo} onChange={setMemo} placeholder="메모 입력" width="100%" />
            </ToolWin>
          ),
        )}
      </div>
    </Stack>
  );
}

// ---------- 주소찾기 ----------

/** 주소찾기 팝업 한 벌: 검색 → 주소 선택 → 상세 주소 → 적용. [팝업, 열기, 닫기]를 돌려주고, 적용하면 onApply에 '(우편번호) 주소, 상세 주소'를 넘긴다 */
function useAddressPop(onApply: (v: string) => void): [ReactNode, () => void, () => void] {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<'default' | 'result' | 'noResult' | 'detail'>('default');
  const [q, setQ] = useState('');
  const [list, setList] = useState<Addr[]>([]);
  const [picked, setPicked] = useState<{ zip: string; main: string; sub: string }>();
  const [detail, setDetail] = useState('');
  const start = () => {
    setStep('default');
    setQ('');
    setDetail('');
    setOpen(true);
  };
  const search = () => {
    const words = q.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;
    const hit = ADDRS.filter((a) => words.every((w) => `${a.road} ${a.jibun}`.includes(w)));
    setList(hit);
    setStep(hit.length ? 'result' : 'noResult');
  };
  const pop = open ? (
    <AddressPop
      step={step}
      q={q}
      list={list}
      picked={picked}
      detail={detail}
      onQ={setQ}
      onSearch={search}
      onPick={(a, jibun) => {
        setPicked(jibun ? { zip: a.zip, main: a.jibun, sub: `(도로명) ${a.road}` } : { zip: a.zip, main: a.road, sub: `(지번) ${a.jibun}` });
        setStep('detail');
      }}
      onDetail={setDetail}
      onBack={() => setStep('default')}
      onApply={() => {
        onApply(`(${picked?.zip}) ${picked?.main}${detail.trim() ? `, ${detail.trim()}` : ''}`);
        setOpen(false);
      }}
      onClose={() => setOpen(false)}
    />
  ) : null;
  return [pop, start, () => setOpen(false)];
}
/** ① 입력폼 · 인라인 편집: 셀의 [주소찾기] → 팝업 → 적용하면 그 셀에 */
function AddressEditDemo() {
  const [addr, setAddr] = useState('');
  const [pop, find] = useAddressPop(setAddr);
  return (
    <Stack gap={12}>
      <AddrEditRow addr={addr} onFind={find} />
      {pop ? <Stage>{pop}</Stage> : null}
    </Stack>
  );
}
/** ② 데이터행: 플로팅 버튼 → 편집 사이드 패널 → [주소찾기] → 팝업 → 패널의 청구주소, [저장]하면 행에 반영 · [취소]하면 버린다 */
function AddressRowDemo() {
  const [addr, setAddr] = useState(BILL_ADDR);
  const [draft, setDraft] = useState<string | null>(null);
  const [pop, find, shut] = useAddressPop((v) => setDraft(v));
  const [toast, say] = useToast();
  // 패널을 닫으면 그 위에 연 주소찾기 팝업도 닫는다
  const close = () => {
    shut();
    setDraft(null);
  };
  return (
    <Stack gap={12}>
      <AddrDataRow addr={addr} onEdit={() => setDraft(addr)} />
      {draft !== null ? (
        <Row gap={12} align="flex-start">
          <AddrEditPanel
            addr={draft}
            onFind={find}
            onCancel={close}
            onClose={close}
            onSave={() => {
              setAddr(draft);
              close();
              say('청구 계정을 저장했습니다.');
            }}
          />
          {pop ? <Stage style={{ flex: '1 1 0', minWidth: 0 }}>{pop}</Stage> : null}
        </Row>
      ) : null}
      {toast}
    </Stack>
  );
}
function AddressDemo() {
  const [row, setRow] = useState(false);
  return (
    <Stack gap={12}>
      <Row gap={8}>
        <Button appearance={row ? 'base' : 'accent'} size="medium" label="입력폼 · 인라인 편집" aria-pressed={!row} onClick={() => setRow(false)} />
        <Button appearance={row ? 'accent' : 'base'} size="medium" label="데이터행 (플로팅 버튼)" aria-pressed={row} onClick={() => setRow(true)} />
      </Row>
      {row ? <AddressRowDemo /> : <AddressEditDemo />}
    </Stack>
  );
}

// ---------- 파일 업로드 ----------

/** [파일 선택]을 누를 때마다 차례로 담는 예시 파일 (이름, MB) */
const SAMPLES: [string, number][] = [
  ['가입신청서.pdf', 1.2],
  ['사본.zip', 0.5],
  ['신분증_사본.jpg', 0.8],
  ['매장도면.pdf', 24],
  ['위임장.pdf', 0.4],
  ['통장사본.png', 1.1],
];
const PHOTOS: [string, number][] = [
  ['전면.jpg', 1.1],
  ['후면.jpg', 1.4],
  ['설명서.pdf', 0.6],
  ['측면.png', 0.9],
];
function FileDemo({ card, inline }: { card?: boolean; inline?: boolean }) {
  const [files, setFiles] = useState<UFile[]>([]);
  const [reject, setReject] = useState('');
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(true);
  const seq = useRef(0);
  const [toast, say] = useToast();
  // 인라인 카드형은 줄이 넘쳐 가로 스크롤되는 것까지 보이게 개수 상한을 넉넉히 둔다
  const max = inline && card ? 10 : FILE_MAX;
  const sending = files.some((f) => f.st === 'up');
  const add = (list: [string, number][]) => {
    const okExt = card ? /\.(jpe?g|png)$/i : /\.(pdf|jpe?g|png)$/i;
    const out: string[] = [];
    const next = [...files];
    for (const [name, mb] of list) {
      if (!okExt.test(name)) out.push(`${name}은(는) 지원하지 않는 형식이라 제외했습니다.`);
      else if (mb > 10) out.push(`${name}은(는) 파일당 최대 10MB를 초과해 제외했습니다.`);
      else if (next.length >= max) out.push(`최대 ${max}개까지 첨부할 수 있어 ${name}을(를) 제외했습니다.`);
      else next.push({ id: ++seq.current, name, mb: `${mb.toFixed(1)}MB`, st: 'wait' });
    }
    setFiles(next);
    setReject(out.join(' '));
  };
  const turn = useRef(0);
  const pick = () => {
    const S = card ? PHOTOS : SAMPLES;
    add([S[turn.current++ % S.length]]);
  };
  useTick(sending, 300, () => setFiles((L) => L.map((f) => (f.st !== 'up' ? f : (f.pct ?? 0) >= 80 ? { ...f, st: 'done', pct: 100 } : { ...f, pct: (f.pct ?? 0) + 20 }))));
  const close = () => {
    setOpen(false);
    setFiles([]);
    setReject('');
  };
  // 팝업은 [확인], 인라인은 화면의 [저장]으로 '대기' 파일을 함께 보낸다
  const ready = !sending && files.some((f) => f.st === 'wait');
  const send = () => setFiles((L) => L.map((f) => (f.st === 'wait' ? { ...f, st: 'up', pct: 0 } : f)));
  const props = {
    files,
    reject: reject || undefined,
    over,
    ready,
    inline,
    max,
    onPick: pick,
    onClose: close,
    onOk: send,
    onRemove: (id: number) => setFiles((L) => L.filter((f) => f.id !== id)),
    onView: (f: UFile) => say(`${f.name} 미리보기 팝업을 엽니다.`),
  };
  const block = card ? <FileCardPop {...props} /> : <FileListPop {...props} />;
  return (
    <Stack gap={12}>
      <Host>
        {inline ? (
          <>
            <Text weight={600}>신청서 화면</Text>
            <Text tone="muted">첨부 블록에는 전송 버튼이 없고, 화면의 [저장]을 누를 때 함께 보냅니다.</Text>
            <Button appearance="primary" size="medium" label="저장" disabled={!ready} onClick={send} />
          </>
        ) : (
          <Button appearance="secondary" size="medium" label={card ? '이미지 첨부' : '서류 첨부'} onClick={() => setOpen(true)} />
        )}
      </Host>
      {inline || open ? (
        <div
          onDragOver={(e) => (e.preventDefault(), setOver(files.length < max))}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            add([...e.dataTransfer.files].map((f) => [f.name, f.size / 1048576]));
          }}
        >
          {inline ? block : <Stage>{block}</Stage>}
        </div>
      ) : null}
      {toast}
    </Stack>
  );
}
/** 유형 고르기: 목록형 · 카드형 × 팝업 · 인라인 (Figma listPopup · list · cardPopup · card) */
const KINDS = [
  ['목록형 팝업', false, false],
  ['목록형 인라인', false, true],
  ['카드형 팝업', true, false],
  ['카드형 인라인', true, true],
] as const;
function FileDemos() {
  const [kind, setKind] = useState(0);
  const [, card, inline] = KINDS[kind];
  return (
    <Stack gap={12}>
      <Row gap={8} wrap>
        {KINDS.map(([label], i) => (
          <Button key={label} appearance={i === kind ? 'accent' : 'base'} size="medium" label={label} aria-pressed={i === kind} onClick={() => setKind(i)} />
        ))}
      </Row>
      <FileDemo key={kind} card={card} inline={inline} />
    </Stack>
  );
}

// ---------- 엑셀 업로드 ----------

function ExcelDemo() {
  const [step, setStep] = useState<'default' | 'validating' | 'result' | 'error'>('default');
  const [guide, setGuide] = useState(true);
  const [mode, setMode] = useState('except');
  const [dup, setDup] = useState('error');
  const [file, setFile] = useState('');
  const [pct, setPct] = useState(0);
  const [filter, setFilter] = useState<XFilter>('전체');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(true);
  const [toast, say] = useToast();
  const busy = step === 'validating';
  // 무결성 검증 방식은 첫 오류(4행)에서 멈춘다
  const strict = mode === 'strict';
  useTick(busy, 350, () => {
    const next = pct + 10;
    setPct(next);
    if (next < (strict ? 20 : 100)) return;
    setStep(strict ? 'error' : 'result');
    setFilter(strict ? '오류' : '전체');
    setPage(1);
    if (!open) say(strict ? '엑셀 유효성 검사가 오류로 중단되었습니다.' : '엑셀 유효성 검사가 끝났습니다.');
  });
  return (
    <Stack gap={12}>
      <Host>
        <Button appearance="secondary" size="medium" label="엑셀 업로드" onClick={() => setOpen(true)} />
        {busy ? <Text tone="brand" weight={500}>{`유효성 검사 진행 중 ${pct}%`}</Text> : null}
      </Host>
      {open ? (
        <Stage>
          <ExcelPop
            step={step}
            open={guide}
            file={file}
            mode={mode}
            dup={dup}
            pct={pct}
            filter={filter}
            page={page}
            rows={step === 'error' ? XROWS.slice(0, 4) : XROWS}
            onOpen={() => setGuide(!guide)}
            onMode={setMode}
            onDup={setDup}
            onFile={() => {
              setFile('회선수제한예외처리_업로드.xlsx');
              setStep('default');
            }}
            onCheck={() => {
              setPct(0);
              setGuide(false);
              setStep('validating');
            }}
            onStop={() => {
              setStep('default');
              say('유효성 검사를 멈췄습니다.');
            }}
            onBack={() => setOpen(false)}
            onFilter={(f) => {
              setFilter(f);
              setPage(1);
            }}
            onPage={setPage}
            onUpload={() => {
              setOpen(false);
              setStep('default');
              setFile('');
              say('정상 17건을 업로드했습니다.');
            }}
            onDown={(x) => say(`${x} 파일을 내려받습니다.`)}
            onClose={() => setOpen(false)}
          />
        </Stage>
      ) : null}
      {toast}
    </Stack>
  );
}

// ---------- 다운로드 설정 ----------

function DownDemo() {
  const [open, setOpen] = useState(true);
  const [mask, setMask] = useState('mask');
  const [reason, setReason] = useState('');
  const [why, setWhy] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [toast, say] = useToast();
  const reset = () => {
    setMask('mask');
    setReason('');
    setWhy('');
    setPw('');
    setPw2('');
  };
  const close = () => {
    setOpen(false);
    reset();
  };
  return (
    <Stack gap={12}>
      <Host>
        <Button appearance="secondary" size="medium" showLeadingIcon leadingIcon="line/download" label="엑셀 다운로드" onClick={() => setOpen(true)} />
      </Host>
      {open ? (
        <Stage>
          <DownPop
            mask={mask}
            reason={reason}
            why={why}
            pw={pw}
            pw2={pw2}
            onMask={setMask}
            onReason={setReason}
            onWhy={setWhy}
            onPw={setPw}
            onPw2={setPw2}
            onOk={() => {
              // 즉시형은 받은 뒤 메시지를 띄우지 않는다. 요청형만 알린다
              if (mask === 'raw') say('다운로드를 요청했습니다. 준비되면 알림에서 받을 수 있습니다.');
              close();
            }}
            onClose={close}
          />
        </Stage>
      ) : null}
      {toast}
    </Stack>
  );
}

// ---------- 테이블 전체보기 ----------

function FullDemo() {
  const [open, setOpen] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [st, setSt] = useState('');
  const [q, setQ] = useState('');
  const [cond, setCond] = useState({ st: '', q: '' });
  const [kind, setKind] = useState('전체');
  const [page, setPage] = useState(1);
  const [per, setPer] = useState(10);
  const [toast, say] = useToast();
  const rows = BILLS.filter((b) => (!cond.st || b.st === cond.st) && (!cond.q || b.name.includes(cond.q)) && (kind === '전체' || b.type === kind));
  return (
    <Stack gap={12}>
      <Host>
        <Text>{`청구 내역 목록 · 총 ${BILLS.length}건`}</Text>
        <Button type="icon" size="medium" icon="line/fullscreen" label="전체보기" onClick={() => setOpen(true)} />
      </Host>
      {open ? (
        <Stage>
          <FullPop
            zoom={zoom}
            st={st}
            q={q}
            kind={kind}
            page={page}
            per={per}
            rows={rows}
            onZoom={(v) => setZoom(Math.max(50, Math.min(200, v)))}
            onSt={setSt}
            onQ={setQ}
            onReset={() => {
              setSt('');
              setQ('');
              setCond({ st: '', q: '' });
              setPage(1);
            }}
            onSearch={() => {
              setCond({ st, q: q.trim() });
              setPage(1);
            }}
            onKind={(k) => {
              setKind(k);
              setPage(1);
            }}
            onPage={setPage}
            onPer={(v) => {
              setPer(v);
              setPage(1);
            }}
            onAct={(x) => say(`${x}: 원본 목록과 같은 동작입니다.`)}
            onClose={() => setOpen(false)}
          />
        </Stage>
      ) : null}
      {toast}
    </Stack>
  );
}

// ---------- 가상 키보드용 자동완성 ----------

function KeyboardDemo() {
  const [open, setOpen] = useState(true);
  const [q, setQ] = useState('요금');
  const [tab, setTab] = useState('0');
  const box = useRef<HTMLDivElement>(null);
  const show = () => {
    setTab('0');
    setOpen(true);
  };
  // 입력란을 눌러 열면 팝업 입력란으로 포커스를 옮긴다 (처음 화면에서는 옮기지 않는다)
  const first = useRef(true);
  useEffect(() => {
    if (!first.current && open) box.current?.querySelector('input')?.focus();
    first.current = false;
  }, [open]);
  return (
    <Stack gap={12}>
      <Host>
        <Text weight={500}>업무 추가</Text>
        <span onClick={show}>
          <SearchField size="medium" aria-label="업무 추가" value={open ? '' : q} onChange={setQ} placeholder="눌러서 검색" width={tok('size-274')} />
        </span>
      </Host>
      {open ? (
        <div ref={box}>
          <Stage>
            <KeyboardPop
              q={q}
              tab={tab}
              onQ={setQ}
              onTab={setTab}
              onPick={(name) => {
                setQ(name);
                setOpen(false);
              }}
              onClose={() => setOpen(false)}
            />
          </Stage>
        </div>
      ) : null}
    </Stack>
  );
}

// ---------- 텍스트 검색 바 ----------

function FindDemo() {
  const [open, setOpen] = useState(true);
  const [q, setQ] = useState('5G');
  const [col, setCol] = useState<number | null>(null);
  const [i, setI] = useState(0);
  const [toast, say] = useToast();
  const hits = findHits(q, col);
  const none = '1페이지에서 결과를 찾을 수 없습니다. Enter를 누르면 다음 페이지에서 찾습니다.';
  const find = (nq: string, nc: number | null) => {
    setQ(nq);
    setCol(nc);
    setI(0);
    if (nq && !findHits(nq, nc).length) say(none);
  };
  const close = () => {
    setOpen(false);
    setQ('');
    setCol(null);
    setI(0);
  };
  const box = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={box}
      tabIndex={-1}
      onKeyDown={(e) => {
        if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'f') {
          e.preventDefault();
          setOpen(true);
        }
      }}
      style={{ outline: 'none' }}
    >
      <Stack gap={12}>
        <FindTable
          q={open ? q : ''}
          col={col}
          cur={hits[i]}
          onOpen={() => (open ? close() : setOpen(true))}
          onCell={open && col === null ? (ci) => find(q, ci) : undefined}
          bar={
            open ? (
              <FindBar
                q={q}
                pos={hits.length ? `${i + 1} / ${hits.length}+` : '0 / 0'}
                col={col === null ? undefined : FIND_COLS[col]}
                onQ={(v) => find(v, col)}
                onCol={() => find(q, null)}
                onPrev={() => hits.length && setI((i - 1 + hits.length) % hits.length)}
                onNext={() => {
                  if (!hits.length) return void (q && say(none));
                  if (i + 1 < hits.length) return setI(i + 1);
                  say('1페이지의 마지막 결과입니다. Enter를 누르면 다음 페이지에서 찾습니다.');
                }}
                onClose={close}
              />
            ) : undefined
          }
        />
        {toast}
      </Stack>
    </div>
  );
}

export const popup: Record<string, FC> = {
  popup_utility: () => (
    <Try hint="헤더를 끌어 창을 옮기고, 최소화 · 최대화를 눌러 보세요. 메모장을 함께 열거나 업무 메뉴를 바꿔도 도구 창은 닫히지 않습니다.">
      <UtilityDemo />
    </Try>
  ),
  address_search: () => (
    <Try hint="쓰는 자리를 골라 [주소찾기]를 눌러 보세요(데이터행은 행 오른쪽 플로팅 버튼으로 편집 사이드 패널을 먼저 엽니다). '강남구'나 '역삼동 737'로 검색하고 도로명 · 지번 중 하나를 고른 뒤 상세 주소를 적용하면 셀 · 패널에 들어갑니다. 데이터행은 패널 [저장]을 눌러야 행에 반영됩니다.">
      <AddressDemo />
    </Try>
  ),
  file_upload: () => (
    <Try hint="유형을 골라 [파일 선택](카드형은 [추가])을 누를 때마다 예시 파일이 담깁니다(형식 · 용량에 어긋나면 사유 표시). 내 파일을 끌어다 놓아도 되며 밖으로 보내지 않습니다. 팝업은 [확인], 인라인은 화면의 [저장]을 누르면 전송이 시작됩니다.">
      <FileDemos />
    </Try>
  ),
  excel_upload: () => (
    <Try hint="파일을 고르고 [유효성 검사]를 눌러 보세요. 검사 중 [백그라운드에서 진행]으로 닫아도 계속됩니다. 무결성 검증 방식을 고르면 첫 오류에서 멈춥니다.">
      <ExcelDemo />
    </Try>
  ),
  file_download: () => (
    <Try hint="사유와 비밀번호를 채우면 [다운로드]가 켜집니다. 해제한 파일을 고르면 [다운로드 요청]으로, 기타 사유를 고르면 상세 사유가 필수로 바뀝니다. 실제 비밀번호는 넣지 마세요.">
      <DownDemo />
    </Try>
  ),
  table_fullview: () => (
    <Try hint="표 위에서 Ctrl + 마우스 휠을 돌리거나 + · −를 눌러 배율을 바꿔 보세요. 조회 · 필터 · 페이지는 이 팝업 안에서만 바뀝니다.">
      <FullDemo />
    </Try>
  ),
  autocomplete_keyboard: () => (
    <Try hint="글자를 바꾸면 일치하는 부분이 강조됩니다. 탭으로 좁히고 결과를 누르면 팝업이 닫히며 입력란에 값이 들어갑니다.">
      <KeyboardDemo />
    </Try>
  ),
  text_search: () => (
    <Try hint="Enter · ↓는 다음, Shift+Enter · ↑는 이전 결과입니다. 표의 열을 누르면 그 열에서만 찾고, Esc로 닫으면 칠한 표시가 지워집니다.">
      <FindDemo />
    </Try>
  ),
};
