// 미리보기 조절 칸 (Figma 속성 패널처럼): 이름 왼쪽 · 값 오른쪽. 변형 = 드롭다운, 켜기/끄기 = 토글, 글 = 입력칸, 아이콘 = 아이콘 목록에서 고르기.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { Icon } from '../ds/shared';
import { Select } from '../ds/components/Select';
import { icons } from './data';

/** 아이콘 이름 (Icon name과 같은 꼴: line/search) */
const ICONS = icons.icons.filter((i) => i.file).map((i) => ({ name: i.file!.replace(/^svg\//, '').replace(/\.svg$/, ''), label: i.name, style: i.style }));

/** sub: 위 켜기/끄기에 딸린 하위 속성의 단 (1 = 한 단). Figma처럼 들여 쓰고 ㄴ자 선으로 잇는다 */
export function CtlRow({ name, hint, children, wide, sub = 0 }: { name: string; hint?: string; children: ReactNode; wide?: boolean; sub?: number }) {
  return (
    <div className={`ctl2${wide ? ' wide' : ''}${sub ? ' sub' : ''}`} style={sub ? ({ '--ctl-depth': sub } as CSSProperties) : undefined}>
      <span className="ctl2-name" title={name}>
        {/* 긴 속성 이름(showBoundaryControls)은 말줄임으로 자르지 않고 낱말 경계(소문자 → 대문자)에서 줄을 바꾼다 */}
        {name.split(/(?<=[a-z0-9])(?=[A-Z])/).flatMap((w, i) => (i ? [<wbr key={i} />, w] : [w]))}
        {hint ? <span className="ctl-hint">{hint}</span> : null}
      </span>
      <div className="ctl2-val">{children}</div>
    </div>
  );
}

export function CtlSelect({ sub, name, value, options, onChange }: { sub?: number; name: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <CtlRow name={name} sub={sub}>
      {/* 브라우저 기본 select는 펼치면 OS 메뉴(맥: 파란 줄)로 그려진다 → 스튜디오 공통 셀렉트 규칙(Y-113 · Y-118)대로 DS Select:
          목록 모양 · 키보드(방향키 · Enter · Esc)는 DS Select 그대로, 목록은 화면 맨 위 층에 칸 바로 아래 · 칸 폭으로 */}
      <span className="ctl2-select ctl2-select--ds">
        <Select aria-label={name} size="small" width="100%" minWidth={0} portal value={value} onChange={onChange} options={options} />
      </span>
    </CtlRow>
  );
}

export function CtlToggle({ sub, name, checked, onChange }: { sub?: number; name: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <CtlRow name={name} sub={sub}>
      <button type="button" role="switch" aria-checked={checked} aria-label={name} className="ctl2-toggle" onClick={() => onChange(!checked)}>
        <i aria-hidden="true" />
      </button>
    </CtlRow>
  );
}

export function CtlText({ sub, name, value, onChange }: { sub?: number; name: string; value: string; onChange: (v: string) => void }) {
  return (
    <CtlRow name={name} sub={sub}>
      <input className="ctl2-text" aria-label={name} value={value} onChange={(e) => onChange(e.target.value)} />
    </CtlRow>
  );
}

/** 아이콘 하나. 색 아이콘은 색이 고정이라 다크 목록 바닥에 묻혀서, 감싸개(.ctl2-ic-lt · 미리보기 범위)로 다크에서만 흰 받침을 깐다 */
function Glyph({ name, colored }: { name: string; colored: boolean }) {
  const g = <Icon name={name} size={16} />;
  return colored ? <span className="ctl2-ic-lt">{g}</span> : g;
}

/** 아이콘 고르기: 누르면 아이콘 목록(검색 · 모양 미리보기)이 열린다 */
export function CtlIcon({ sub, name, value, onChange }: { sub?: number; name: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [up, setUp] = useState(false);
  /** 닫고 포커스를 아이콘 단추로 돌려준다 (Esc · 고르기: 사라지는 목록과 함께 포커스가 body로 — 초안 미리보기 창 밖으로 — 빠지지 않게) */
  const shut = () => {
    const a = document.activeElement;
    const back = !a || a === document.body || !!box.current?.contains(a);
    setOpen(false);
    if (back) btn.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) {
        if (e.key !== 'Escape') return;
        // 처리한 Esc는 표시해 둔다: 초안 미리보기 창 · 디스크립션 창 등 바깥 Esc 처리가 함께 닫지 않게
        e.preventDefault();
        shut();
        return;
      }
      // 바깥을 누르면 닫기만 한다 (누른 곳의 포커스를 빼앗지 않는다)
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', close);
    // capture: 같은 document에 먼저 걸린 창의 Esc 처리(초안 미리보기 창)보다 먼저 받는다
    document.addEventListener('keydown', close, true);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close, true);
    };
  }, [open]);
  // 아래 자리(넘침을 자르는 상자 · 화면 아래 끝)가 모자라고 위에 들어가면 목록을 단추 위로 연다. 위에도 안 들어가면 아래 그대로 (위로 열면 맨 위 검색 칸이 상자에 잘린다).
  // 자리를 정한 다음에 검색 칸에 포커스한다 — 아래에 둔 채 포커스하면 스크롤 상자가 먼저 움직인 뒤 뒤집힌다
  useLayoutEffect(() => {
    const el = pop.current;
    const b = box.current;
    if (!open || !el || !b) return setUp(false);
    let top = 0;
    let bottom = document.documentElement.clientHeight;
    for (let p = b.parentElement; p && p !== document.body; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll|hidden|clip)/.test(`${cs.overflowX} ${cs.overflowY}`)) {
        const q = p.getBoundingClientRect();
        top = Math.max(top, q.top);
        bottom = Math.min(bottom, q.bottom);
      }
      if (cs.position === 'fixed') break;
    }
    const r = b.getBoundingClientRect();
    const h = el.offsetHeight + 4;
    const next = h > bottom - r.bottom && h <= r.top - top;
    el.classList.toggle('up', next);
    setUp(next);
    search.current?.focus();
  }, [open]);
  const L = useMemo(() => {
    const k = q.trim().toLowerCase();
    return k ? ICONS.filter((i) => i.name.includes(k) || i.label.toLowerCase().includes(k)) : ICONS;
  }, [q]);
  const cur = ICONS.find((i) => i.name === value);
  return (
    <CtlRow name={name} sub={sub}>
      <div
        className="ctl2-icon"
        ref={box}
        // 포커스가 상자(단추 · 목록) 밖으로 나가면 닫는다 (Tab · Shift+Tab — 위로 뒤집힌 목록이 다음 칸을 가린 채 남지 않게).
        // 어디로 가는지 모르면(목록이 사라지며 빠짐 · Safari 단추 누르기) 그대로 둔다 — 고르기 · 바깥 누르기가 닫는다
        onBlur={(e) => {
          const to = e.relatedTarget as Node | null;
          if (open && to && !e.currentTarget.contains(to)) setOpen(false);
        }}
      >
        <button ref={btn} type="button" className="ctl2-icon-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={`${name}: ${cur?.label || value}`} onClick={() => setOpen((o) => !o)}>
          <Glyph name={value} colored={cur?.style === 'colored'} />
          <span>{cur?.label || value}</span>
        </button>
        {open ? (
          // 포커스를 받지 않는 곳(안쪽 여백 · 목록 스크롤바 · '맞는 아이콘이 없습니다')을 눌러도 포커스가 검색칸에 남게 한다 — 바깥(main)으로 빠지면 위 onBlur가 닫아 버린다
          <div ref={pop} className={`ctl2-icon-pop${up ? ' up' : ''}`} onMouseDown={(e) => { if (!(e.target as Element).closest('input, button')) e.preventDefault(); }}>
            <input ref={search} className="ctl2-text" placeholder="아이콘 찾기" value={q} onChange={(e) => setQ(e.target.value)} aria-label="아이콘 찾기" />
            <div className="ctl2-icon-list" role="listbox" aria-label={`${name} 아이콘`}>
              {L.map((i) => (
                <button
                  key={i.name}
                  type="button"
                  role="option"
                  aria-selected={i.name === value}
                  title={`${i.label} · ${i.name}`}
                  onClick={() => {
                    onChange(i.name);
                    shut();
                  }}
                >
                  <Glyph name={i.name} colored={i.style === 'colored'} />
                  <span>{i.label}</span>
                  <em>{i.style}</em>
                </button>
              ))}
              {L.length ? null : <p className="muted">맞는 아이콘이 없습니다</p>}
            </div>
          </div>
        ) : null}
      </div>
    </CtlRow>
  );
}

export const CtlGroup = ({ children }: { children: ReactNode }) => <div className="ctl2-group">{children}</div>;
