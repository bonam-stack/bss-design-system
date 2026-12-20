// 동작 검사 화면: 빌드한 @bss/ds 묶음(v2/package/dist)을 그대로 가져와 장면(scenario)마다 그린다.
// behavior.mjs가 esbuild로 묶어 브라우저에 올리고, Playwright로 실제 클릭 · 키보드를 보내 결과를 본다.
import { Component, useRef, useState } from 'react';
import type { ReactNode } from 'react';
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

const SCENES: Record<string, () => ReactNode> = { refs: () => <Refs />, events: () => <Events />, popups: () => <Popups /> };
let root: Root | null = null;
Object.assign(window, {
  log,
  mount(name: string) {
    log.length = 0;
    root?.unmount();
    root = createRoot(document.getElementById('root')!);
    root.render(<Guard name={name}>{SCENES[name]()}</Guard>);
  },
  refCount: refComponents.length,
});
