// 동작 검사 화면: 빌드한 @bss/ds 묶음(v2/package/dist)을 그대로 가져와 장면(scenario)마다 그린다.
// behavior.mjs가 esbuild로 묶어 브라우저에 올리고, Playwright로 실제 클릭 · 키보드를 보내 결과를 본다.
import { Component, StrictMode, useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import * as DS from '../../../package/dist/index.js';

const log: string[] = [];
const push = (s: string) => log.push(s);

class Guard extends Component<{ name: string; children: ReactNode }, { error?: string }> {
  state: { error?: string } = {};
  static getDerivedStateFromError(e: Error) {
    return { error: e.message };
  }
  render() {
    if (this.state.error) push(`error:${this.props.name}:${this.state.error}`);
    return this.state.error ? null : this.props.children;
  }
}

const FWD = Symbol.for('react.forward_ref');
/** 묶음이 내보내는 컴포넌트 중 ref를 받는 것 (forwardRef) */
const refComponents = Object.entries(DS).filter(([, v]) => !!v && typeof v === 'object' && (v as { $$typeof?: symbol }).$$typeof === FWD) as [string, React.ComponentType<{ ref?: (el: Element | null) => void }>][];

/** ref: 모든 컴포넌트가 기본 속성만으로 그려지고 ref에 DOM 요소를 준다 */
function Refs() {
  const out: Record<string, string> = ((window as unknown as { refs: Record<string, string> }).refs = {});
  return (
    <>
      {refComponents.map(([name, C]) => (
        <Guard key={name} name={name}>
          <div data-c={name}>
            <C ref={(el) => (el ? (out[name] = el instanceof HTMLElement ? el.tagName : `not-element:${String(el)}`) : undefined)} />
          </div>
        </Guard>
      ))}
    </>
  );
}

/** 사용자 핸들러가 안의 상태(호버 · 포커스)를 덮지 않고 함께 불린다 */
function Events() {
  const [v, setV] = useState('');
  return (
    <>
      <DS.Button id="btn" label="Button" onClick={() => push('click')} onFocus={() => push('focus')} onBlur={() => push('blur')} onPointerEnter={() => push('enter')} onPointerLeave={() => push('leave')} />
      <DS.TextField id="tf" label="이름" showLabel value={v} onChange={(x: string) => (setV(x), push(`change:${x}`))} onFocus={() => push('tf-focus')} onBlur={() => push('tf-blur')} />
      <DS.Checkbox id="cb" label="동의" onSelectionChange={(s: string) => push(`cb:${s}`)} onFocus={() => push('cb-focus')} />
      <DS.Switch id="sw" label="알림" onSelectionChange={(s: string) => push(`sw:${s}`)} />
      <DS.Tabs id="tabs" type="underline" items={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }, { value: 'c', label: 'C' }]} defaultValue="a" onValueChange={(x: string) => push(`tab:${x}`)} />
      <DS.Select id="sel" options={['사과', '배', '귤']} onChange={(x: string) => push(`select:${x}`)} onFocus={() => push('sel-focus')} />
    </>
  );
}

/** 팝업: portal · 포커스 가두기 · Esc · 포커스 복귀 · 배경 누르면 닫기 · 팝업 안 Select 목록 */
function Popups() {
  const [m, setM] = useState(false);
  const [d, setD] = useState(false);
  const [p, setP] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  return (
    <>
      <button id="open-modal" onClick={() => setM(true)}>모달</button>
      <button id="open-dialog" onClick={() => setD(true)}>다이얼로그</button>
      <button id="open-panel" onClick={() => setP(true)}>패널</button>
      <DS.Modal
        id="modal"
        open={m}
        portal
        title="수정"
        initialFocus={first}
        onClose={() => (setM(false), push('modal-close'))}
        content={
          <div>
            <input id="m-a" ref={first} />
            <input id="m-b" />
            <DS.Select id="m-sel" portal options={['A', 'B', 'C']} onChange={(x: string) => push(`m-select:${x}`)} />
          </div>
        }
        trailingActions={<DS.Button id="m-save" label="저장" onClick={() => push('m-save')} />}
      />
      <DS.Dialog id="dialog" open={d} portal title="삭제할까요?" onClose={() => (setD(false), push('dialog-close'))} onSecondary={() => setD(false)} onPrimary={() => (setD(false), push('dialog-ok'))} />
      <DS.SidePanel id="panel" open={p} portal title="상세" onClose={() => (setP(false), push('panel-close'))} />
    </>
  );
}

/** 모달 안에서 띄우는 확인 창: 확인을 누르면 바깥 모달까지 닫는다 (열림 값은 안쪽이 들고 있다) */
function Ask({ done }: { done: () => void }) {
  const [ask, setAsk] = useState(false);
  return (
    <>
      <button id="open-ask" onClick={() => setAsk(true)}>확인</button>
      <DS.Dialog id="ask" open={ask} portal title="저장할까요?" onPrimary={() => (push('ask-ok'), done())} onClose={() => setAsk(false)} />
    </>
  );
}

/** 움직임: 열림 · 닫힘이 전환으로 걸리는지, 닫히는 동안의 내용 · 포커스 · 스크롤, 다시 열었을 때 (behavior.mjs가 transitionend를 모아 본다) */
function Moves() {
  const [row, setRow] = useState<string | null>(null);
  const [next, setNext] = useState(false);
  const [toast, setToast] = useState('');
  const [fold, setFold] = useState(false);
  const [side, setSide] = useState(false);
  return (
    <>
      <button id="open-row" onClick={() => setRow('가')}>열기</button>
      <button id="side-on" onClick={() => setSide(true)}>패널</button>
      <button id="toast-on" onClick={() => setToast('저장했습니다.')}>알림</button>
      <button id="toast-off" onClick={() => setToast('')}>알림 닫기</button>
      <DS.Modal id="row" open={row !== null} portal title={row ?? ''} onClose={() => setRow(null)} content={<><input id="row-in" onBlur={() => push('row-blur')} /><Ask done={() => setRow(null)} /></>} trailingActions={<><button id="to-next" onClick={() => (setRow(null), setNext(true))}>다음</button><button id="to-both" onClick={() => setNext(true)}>겹쳐 열기</button></>} />
      <DS.Dialog id="next" open={next} portal title="다음" onClose={() => setNext(false)} onPrimary={() => (setNext(false), setRow(null))} />
      {/* 값이 아직 없는 열림(null)은 닫힌 것 */}
      <DS.Modal id="none" open={null as unknown as boolean} portal title="없음" />
      <DS.Toast open={!!toast} message={toast} />
      <DS.Toast message="놓인 알림" className="static-toast" />
      <DS.Select id="m-list" options={['A', 'B']} />
      <DS.Accordion title="펼침" listState={fold ? 'expanded' : 'collapsed'} onListStateChange={(s: string) => setFold(s === 'expanded')}>
        {fold ? <div id="fold-in" style={{ height: 40 }}>내용</div> : null}
      </DS.Accordion>
      <DS.Switch id="m-sw" />
      <DS.SidePanel id="side" open={side} portal title="패널" onClose={() => setSide(false)} />
    </>
  );
}

/** 트리거에 붙어 뜨는 목록 · 달력(portal): 화면 아래쪽이면 위로 뒤집기 · 달력 포커스 · Esc · 처리한 Esc 표시(defaultPrevented) */
function Anchored() {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && push(`esc:${e.defaultPrevented}`);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  return (
    <>
      <input id="a-before" />
      <div id="dp-top" style={{ position: 'fixed', left: 20, top: 8 }}>
        <DS.DatePicker portal showCalendar={false} mode="dateTime" today="2026.10.08" monthLabel="2026.10" />
      </div>
      <div id="dp-low" style={{ position: 'fixed', left: 20, bottom: 8 }}>
        <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" />
      </div>
      <div id="sel-low" style={{ position: 'fixed', left: 480, bottom: 8 }}>
        <DS.Select portal options={['A', 'B', 'C', 'D', 'E']} />
      </div>
      <input id="a-after" />
    </>
  );
}

/** 칸에 붙어 뜨는 목록 · 달력 2: 라벨 · 도움말이 있는 칸의 뒤집기 간격 · 막힌 날 · 스크롤 따라가기 · 화면 가운데(위아래 모두 모자람) */
function Anchored2() {
  return (
    <div style={{ position: 'relative', height: 1700 }}>
      <div id="sel-mid" style={{ position: 'absolute', left: 20, top: 420, width: 200 }}>
        <DS.Select portal options={['A', 'B', 'C', 'D']} />
      </div>
      <div id="dp-min" style={{ position: 'absolute', left: 300, top: 420 }}>
        <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" min="2026.10.20" />
      </div>
      <div id="sel-lab" style={{ position: 'fixed', left: 600, bottom: 8, width: 240 }}>
        <DS.Select portal showLabel label="라벨" showHelperText helperText="도움말" options={['A', 'B', 'C', 'D', 'E']} />
      </div>
      <div id="sel-in" style={{ position: 'fixed', left: 900, bottom: 8, width: 240 }}>
        <DS.Select showLabel label="라벨" showHelperText helperText="도움말" options={['A', 'B', 'C', 'D', 'E']} />
      </div>
      <div id="dp-band" style={{ position: 'fixed', left: 20, top: 'calc(50% - 20px)' }}>
        <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" />
      </div>
    </div>
  );
}

/** 모달 안의 목록 · 달력: 안쪽에서 처리한 Esc는 모달을 닫지 않고, 모달 끝의 portal 달력에서 Tab은 모달 안에 머문다 */
function ModalPop() {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && push(`esc:${e.defaultPrevented}`);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  return (
    <>
      <button id="mp-before">앞</button>
      <DS.Modal
        id="mp"
        open={open}
        portal
        title="창"
        showAction={false}
        onClose={() => (push('mp-close'), setOpen(false))}
        content={
          <div style={{ padding: 8 }}>
            <DS.Select id="mp-sel" options={['A', 'B', 'C']} />
            <DS.Select id="mp-sel-p" portal options={['A', 'B', 'C']} />
            <div id="mp-dp"><DS.DatePicker portal mode="dateTime" showCalendar={false} today="2026.10.08" monthLabel="2026.10" /></div>
          </div>
        }
      />
      <button id="mp-after">뒤</button>
    </>
  );
}

/** 칸에 붙어 뜨는 목록 · 달력 3: 위로 뒤집힌 dateTime 달력의 시간 목록 · 자르는 상자 맨 위 제자리 목록 · CSS zoom · 가려져 숨긴 달력의 Tab · onOpenChange 한 번 · PageUp */
function Anchored3() {
  return (
    <div style={{ position: 'relative', height: 1200 }}>
      <button id="a3-before">앞</button>
      <div id="tt" style={{ position: 'fixed', left: 20, top: 600 }}>
        <DS.DatePicker portal mode="dateTime" showCalendar={false} today="2026.10.08" monthLabel="2026.10" />
      </div>
      <div id="clipsel" style={{ position: 'fixed', left: 520, top: 'calc(100% - 120px)', width: 240, height: 400, overflow: 'hidden' }}>
        <DS.Select options={['A', 'B', 'C', 'D', 'E', 'F', 'G']} />
      </div>
      <div style={{ position: 'fixed', left: 820, bottom: 16 }}>
        <div id="zoomsel" style={{ zoom: 2 } as CSSProperties}>
          <DS.Select width={120} options={['A', 'B', 'C', 'D', 'E']} />
        </div>
      </div>
      <div id="hidbox" style={{ position: 'absolute', left: 20, top: 40, width: 360, height: 120, overflow: 'auto' }}>
        <div style={{ height: 480, paddingTop: 8 }}>
          <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" onOpenChange={(o: boolean) => push(`oc:${o}`)} />
        </div>
      </div>
      <button id="hid-after">뒤</button>
      <div id="pg" style={{ position: 'absolute', left: 420, top: 40 }}>
        <DS.Calendar monthLabel="2026.10" today="2026.10.31" showTime={false} />
      </div>
    </div>
  );
}

/** 모달 끝 요소가 펼친 제자리 Select · 펼친 Accordion 머리여도 Tab은 모달 안에서 돈다 (가리키는 것이 모달 안이면 모달이 가둔다) */
function ModalEnd({ last }: { last: 'sel' | 'acc' }) {
  return (
    <>
      <button id="me-before">앞</button>
      <DS.Modal
        id="me"
        open
        portal
        title="창"
        showAction={false}
        content={
          <div style={{ padding: 8 }}>
            <input id="me-first" />
            {last === 'sel' ? (
              <DS.Select id="me-sel" options={['A', 'B', 'C']} />
            ) : (
              <div id="me-acc">
                <DS.Accordion title="펼침" listState="expanded">
                  <div style={{ height: 40 }}>내용</div>
                </DS.Accordion>
              </div>
            )}
          </div>
        }
      />
      <button id="me-after">뒤</button>
    </>
  );
}

/**
 * 위아래 모두 모자랄 때(창 높이 700, 칸이 가운데쯤) 열면 화면을 굴려 자리를 만든다: 문서 가운데 · 문서 위 끝 근처 · 문서 아래 끝 · 안쪽 굴림 상자 ·
 * overflow hidden 상자(굴리지 않음) · sticky로 붙은 칸(굴려도 안 움직임) · 처음부터 펼친 달력(사용자가 열지 않음) · 모달(뒤 화면 스크롤 막힘) · portal Select
 */
function Anchored4() {
  const [prog, setProg] = useState(false);
  const [modal, setModal] = useState(false);
  const dp = <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" />;
  return (
    <div style={{ position: 'relative', height: 2600 }}>
      <div id="rm-sticky" style={{ position: 'sticky', top: 330, marginLeft: 1040, width: 220, zIndex: 1 }}>
        {dp}
      </div>
      <div id="rm-top" style={{ position: 'absolute', left: 20, top: 340 }}>
        {dp}
      </div>
      <div id="rm-a" style={{ position: 'absolute', left: 20, top: 1000 }}>
        {dp}
      </div>
      <div id="rm-sel" style={{ position: 'absolute', left: 340, top: 1000, width: 200 }}>
        <DS.Select portal showScrollbar={false} options={Array.from({ length: 12 }, (_, i) => `옵션 ${i + 1}`)} />
      </div>
      <button id="rm-prog-btn" style={{ position: 'absolute', left: 340, top: 1200 }} onClick={() => setProg(true)}>
        처음부터 펼친 달력
      </button>
      {prog ? (
        <div id="rm-prog" style={{ position: 'absolute', left: 340, top: 1300 }}>
          <DS.DatePicker portal today="2026.10.08" monthLabel="2026.10" />
        </div>
      ) : null}
      <button id="rm-modal-btn" style={{ position: 'absolute', left: 340, top: 1700 }} onClick={() => setModal(true)}>
        모달
      </button>
      {modal ? <DS.Modal id="rm-modal" open portal title="창" showAction={false} onClose={() => setModal(false)} content={<div id="rm-mdp" style={{ padding: 8 }}>{dp}</div>} /> : null}
      <div id="rm-box" style={{ position: 'absolute', left: 660, top: 1500, width: 300, height: 560, overflow: 'auto' }}>
        <div style={{ position: 'relative', height: 1600 }}>
          <div id="rm-in" style={{ position: 'absolute', left: 10, top: 700 }}>
            {dp}
          </div>
        </div>
      </div>
      <div id="rm-hid" style={{ position: 'absolute', left: 660, top: 600, width: 300, height: 400, overflow: 'hidden' }}>
        <div style={{ position: 'relative', height: 1200 }}>
          <div id="rm-hin" style={{ position: 'absolute', left: 10, top: 400 }}>
            {dp}
          </div>
        </div>
      </div>
      <div id="rm-end" style={{ position: 'absolute', left: 20, bottom: 340 }}>
        {dp}
      </div>
    </div>
  );
}

/** 굴려서 볼 수 없는 제자리 목록(overflow hidden 상자) · 굴림 상자 안(전처럼 아래로) · 키보드로 옮긴 옵션 따라 목록 굴리기 · 주말이 막힌 달력의 PageUp · PageDown */
const OPTS12 = Array.from({ length: 12 }, (_, i) => `옵션 ${i + 1}`);
const weekend = (k: string) => {
  const [y, m, d] = k.split('.').map(Number);
  const w = new Date(y, m - 1, d).getDay();
  return w === 0 || w === 6;
};
function Anchored5() {
  return (
    <div style={{ position: 'relative', height: 1400 }}>
      <div id="hb" style={{ position: 'absolute', left: 20, top: 40, width: 260, height: 300, overflow: 'hidden' }}>
        <div id="hb-sel" style={{ position: 'absolute', left: 10, top: 120 }}>
          <DS.Select showScrollbar={false} options={OPTS12} />
        </div>
      </div>
      <div id="sb" style={{ position: 'absolute', left: 320, top: 40, width: 260, height: 300, overflow: 'auto' }}>
        <div style={{ position: 'relative', height: 600 }}>
          <div id="sb-sel" style={{ position: 'absolute', left: 10, top: 120 }}>
            <DS.Select options={OPTS12} />
          </div>
        </div>
      </div>
      <div id="kb-sel" style={{ position: 'absolute', left: 620, top: 40 }}>
        <DS.Select options={OPTS12} />
      </div>
      <div id="pgw" style={{ position: 'absolute', left: 900, top: 40 }}>
        <DS.Calendar monthLabel="2026.03" today="2026.03.31" showTime={false} isDateDisabled={weekend} />
      </div>
      <div id="pgw2" style={{ position: 'absolute', left: 900, top: 480 }}>
        <DS.Calendar monthLabel="2026.07" today="2026.07.01" showTime={false} isDateDisabled={weekend} />
      </div>
    </div>
  );
}
/** 화면 아래에 고정된 띠 안의 제자리 Select (띠는 넘침 상자가 없어 아래로 넘치면 화면 밖 — 굴려서 볼 수 없다) */
function FixedBand() {
  return (
    <div id="fb" style={{ position: 'fixed', left: 0, right: 0, bottom: 8, padding: 8, display: 'flex', gap: 40 }}>
      <div id="fb-sel">
        <DS.Select options={OPTS12} />
      </div>
      <div id="fb-sel2">
        <DS.Select showScrollbar={false} options={OPTS12} />
      </div>
    </div>
  );
}
/**
 * sticky인데 스스로 넘침 상자인 것: sticky 사이드바(overflow-y auto) 안의 칸은 사이드바를 굴리고 문서는 그대로 ·
 * overflow hidden인 sticky 카드 안의 칸은 아무것도 굴리지 않음 · portal Select(옵션 12개 · 7개까지)는 열자마자 스크롤바 · 옵션이 없는 Select는 열지 않음
 */
function Anchored6() {
  const dp = <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" />;
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start' }}>
      <nav id="ss-side" style={{ position: 'sticky', top: 0, height: '100vh', overflowY: 'auto', width: 300, flex: 'none' }}>
        <div style={{ position: 'relative', height: 1900 }}>
          <div id="ss-a" style={{ position: 'absolute', left: 12, top: 800 }}>
            {dp}
          </div>
        </div>
      </nav>
      <main style={{ flex: 1, height: 3600, position: 'relative' }}>
        <div id="ss-card" style={{ position: 'sticky', top: 330, width: 320, overflow: 'hidden' }}>
          <div id="ss-b">{dp}</div>
        </div>
        <div id="ss-sel" style={{ position: 'absolute', left: 400, top: 40, width: 200 }}>
          <DS.Select portal options={OPTS12} />
        </div>
        <div id="ss-empty" style={{ position: 'absolute', left: 660, top: 40, width: 200 }}>
          <DS.Select options={[]} />
        </div>
      </main>
    </div>
  );
}
/** CSS zoom 0.5 안의 굴림 상자(테두리 · 맨 아래까지 굴림, 문서는 굴릴 수 없음): 칸을 상자 밖으로 굴려 보내 달력이 숨으면 안 된다 */
function ZoomBox() {
  return (
    <div style={{ zoom: 0.5, position: 'absolute', top: 20, left: 20 } as CSSProperties}>
      <div id="zm-box" style={{ height: 684, width: 420, overflowY: 'auto', border: '1px solid' }}>
        <div style={{ position: 'relative', height: 1600 }}>
          <div id="zm-a" style={{ position: 'absolute', left: 10, top: 1500 }}>
            <DS.DatePicker portal showCalendar={false} today="2026.10.08" monthLabel="2026.10" />
          </div>
        </div>
      </div>
    </div>
  );
}
/** 숨긴 라벨 대신 넘긴 이름(aria-label)이 이김 · 키보드로 누른 지우기 단추는 포커스를 입력 칸으로 · NumberField 입력 중 −/+ · 방향키가 흐려질 때 되돌아가지 않음 */
function Fixes4() {
  return (
    <div style={{ padding: 24, display: 'grid', gap: 24, justifyItems: 'start' }}>
      <div id="f4-gh">
        <DS.GridHeader content="checkbox" />
      </div>
      <div id="f4-grh">
        <DS.GridRowHeader type="checkbox" />
      </div>
      <div id="f4-cb">
        <DS.Checkbox showLabel={false} aria-label="약관 동의" />
      </div>
      <div id="f4-rd">
        <DS.Radio showLabel={false} aria-label="개인" />
      </div>
      <div id="f4-tf">
        <DS.TextField defaultValue="abc" />
      </div>
      <div id="f4-sf">
        <DS.SearchField defaultValue="abc" />
      </div>
      <div id="f4-st">
        <DS.NumberField defaultValue={3} suffix="개" />
      </div>
      <div id="f4-st2">
        <DS.NumberField defaultValue={3} />
      </div>
      <div id="f4-st3">
        <DS.NumberField min={0} defaultValue={0} />
      </div>
      <div id="f4-st4">
        <DS.NumberField max={10} defaultValue={10} />
      </div>
      <div id="f4-tf2">
        <DS.TextField defaultValue="abc" />
      </div>
      <div id="f4-sf2">
        <DS.SearchField defaultValue="abc" />
      </div>
      <div id="f4-btn">
        <DS.Button type="iconPlain" icon="line/zoom-in" aria-label="범례 접기" />
      </div>
      <div id="f4-btn2">
        <DS.Button type="icon" icon="line/close" label="닫기" />
      </div>
      <div id="f4-cb2">
        <DS.Checkbox label="이용약관 동의" aria-label="약관" />
      </div>
      <button id="f4-after">뒤</button>
    </div>
  );
}

const SCENES: Record<string, () => ReactNode> = { moves: () => <Moves />, refs: () => <Refs />, events: () => <Events />, popups: () => <Popups />, anchored: () => <Anchored />, anchored2: () => <Anchored2 />, anchored3: () => <Anchored3 />, anchored4: () => <Anchored4 />, anchored5: () => <Anchored5 />, anchored6: () => <Anchored6 />, zoomBox: () => <ZoomBox />, fixes4: () => <Fixes4 />, fixedBand: () => <FixedBand />, modalPop: () => <ModalPop />, modalEndSel: () => <ModalEnd last="sel" />, modalEndAcc: () => <ModalEnd last="acc" /> };
let root: Root | null = null;
Object.assign(window, {
  log,
  /** strict: 쓰는 쪽 개발 화면처럼 StrictMode로 (효과를 두 번 돌려도 끝없이 다시 그리지 않는지) */
  mount(name: string, strict = false) {
    log.length = 0;
    root?.unmount();
    window.scrollTo(0, 0);
    root = createRoot(document.getElementById('root')!);
    const el = <Guard name={name}>{SCENES[name]()}</Guard>;
    root.render(strict ? <StrictMode>{el}</StrictMode> : el);
  },
  refCount: refComponents.length,
});
