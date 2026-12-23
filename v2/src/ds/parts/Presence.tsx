// 열림 · 닫힘 움직임: 뜨는 층(모달 · 목록 · 툴팁 · 알림)의 나타남 · 사라짐과 접힌 내용의 펼침 · 접힘.
// 시간 · 곡선은 인터랙션 토큰의 역할(enter-* · exit-*)로만 정한다. 모양 · 위치는 바꾸지 않고 투명도(펼침은 높이)만 움직인다 (Figma 모션 가이드의 Fade · 섹션 펼침).
// 처음부터 열린 채로 놓인 것(문서 미리보기 · Figma 비교)은 움직이지 않는다.
import { createContext, Fragment, useContext, useRef, useState } from 'react';
import type { CSSProperties, ReactNode, RefObject } from 'react';
import { motion, useIsoLayoutEffect } from '../shared';

export interface Presence {
  /** 화면에 있어야 하는지 (닫힌 뒤 사라지는 동안도 포함) */
  mounted: boolean;
  /** 다 보이는 모습으로 그릴지 (false면 투명 · 접힌 모습) */
  on: boolean;
  /** 사라지는 중 */
  leaving: boolean;
  /** 움직임을 거는지. 처음부터 놓여 있기만 한 것에는 아무것도 걸지 않는다 (쓰는 쪽이 className으로 건 움직임을 덮지 않게) */
  moves: boolean;
  /** 몇 번째로 연 것인지 (Inside의 key) */
  round: number;
}

/** open 속성 → 열림. 넘기지 않으면 열린 것으로, null처럼 빈 값은 닫힌 것으로 본다 */
export const isOpen = (open?: boolean | null) => open === undefined || !!open;

const Leaving = createContext(false);
/** 이것을 담은 바깥 층이 사라지는 중인지. 화면 위로 따로 뜬 안쪽 층(모달 안에서 연 다이얼로그 · 목록)도 함께 닫히게 한다 */
export const useOuterLeaving = () => useContext(Leaving);

/**
 * 층의 안쪽 내용을 감싼다.
 * - 사라지는 동안 다시 열면 내용을 새로 시작한다: 다 사라진 뒤에 연 것과 같게 (앞에 입력하던 값이 남지 않는다)
 * - 안에서 띄운 다른 층에 바깥이 사라지는 중임을 알린다
 */
export function Inside({ p, children }: { p: Pick<Presence, 'leaving' | 'round'>; children: ReactNode }) {
  const outer = useOuterLeaving();
  return (
    <Leaving.Provider value={outer || p.leaving}>
      <Fragment key={p.round}>{children}</Fragment>
    </Leaving.Provider>
  );
}

/** 요소에 실제로 걸린 전환 시간 (동작 줄이기 · 앱에서 덮어쓴 값까지 반영). 읽을 수 없으면 0 = 바로 */
const moveTime = (el: Element) => Math.max(0, ...getComputedStyle(el).transitionDuration.split(',').map((d) => parseFloat(d) * (/\dms/.test(d) ? 1 : 1000) || 0));

/** el의 움직임이 끝나면 done. 시간이 0이면 바로 부르고, 전환이 걸리지 않았어도(이미 그 모습일 때) 시간이 지나면 부른다. 돌려주는 함수로 그만둔다 */
function afterMove(el: HTMLElement | null, done: () => void): (() => void) | undefined {
  const time = el ? moveTime(el) : 0;
  if (!el || !time) {
    done();
    return undefined;
  }
  const end = (e: TransitionEvent) => {
    if (e.target === el && !el.getAnimations().length) done();
  };
  el.addEventListener('transitionend', end);
  const id = setTimeout(done, time + 100);
  return () => {
    clearTimeout(id);
    el.removeEventListener('transitionend', end);
  };
}

/**
 * 열림 값에 맞춰 나타나고 사라지게 한다. 닫히면 사라지는 시간만큼 기다렸다가 화면에서 뺀다 (시간이 0이면 바로).
 * ref: 움직이는 요소 · appear: 처음부터 열려 있을 때도 나타나는 움직임을 할지
 */
export function usePresence(ref: RefObject<HTMLElement>, open: boolean, appear: boolean): Presence {
  const [stay, setStay] = useState({ open, gone: !open, round: 0 });
  if (stay.open !== open) setStay({ open, gone: !open && stay.gone, round: stay.round + (open ? 1 : 0) });
  const [ready, setReady] = useState(open && !appear);
  const mounted = open || !stay.gone;
  const leaving = mounted && !open;

  // 열림: 투명한 모습을 먼저 계산하게 한 뒤 보이게 바꿔야 전환이 걸린다. 화면에 그리기 전에 끝나 깜빡이지 않는다
  useIsoLayoutEffect(() => {
    if (!open || ready || !ref.current) return;
    ref.current.getBoundingClientRect();
    setReady(true);
  });

  // 닫힘: 사라지는 동안은 누르거나 포커스할 수 없고 화면 낭독기도 읽지 않는다.
  // 포커스를 돌려줄 때 안쪽 입력 칸의 onBlur가 불리지 않게 막는다 (바로 빠지던 때와 같게: Esc로 취소했는데 blur로 저장 · 검증되지 않는다)
  useIsoLayoutEffect(() => {
    if (!leaving) return;
    const el = ref.current;
    const hush = (e: Event) => {
      if (e.target instanceof Node && el?.contains(e.target)) e.stopPropagation();
    };
    if (el) el.inert = true;
    for (const t of ['focusout', 'blur']) window.addEventListener(t, hush, true);
    const stop = afterMove(el, () => {
      setStay((s) => ({ ...s, gone: true }));
      setReady(false);
    });
    return () => {
      stop?.();
      for (const t of ['focusout', 'blur']) window.removeEventListener(t, hush, true);
      if (el) el.inert = false;
    };
  }, [leaving]);

  return { mounted, on: open && ready, leaving, moves: appear || leaving || stay.round > 0, round: stay.round };
}

/** 작은 층: 목록 · 달력 · 팝오버 · 툴팁 · 토스트 · 스낵바 · 스트라이프 */
export const fadeSmall = (p: Presence): CSSProperties => (p.moves ? { opacity: p.on ? undefined : 0, transition: p.leaving ? motion('exit-small', 'opacity') : motion('enter-small', 'opacity') } : {});

/** 큰 층: 모달 · 다이얼로그 · 얼럿 · 사이드 패널 */
export const fadeLarge = (p: Presence): CSSProperties => (p.moves ? { opacity: p.on ? undefined : 0, transition: p.leaving ? motion('exit-large', 'opacity') : motion('enter-large', 'opacity') } : {});

/** 큰 층의 뒤 배경(딤): 상자와 같은 시간으로 색만 나타난다. 사라지는 동안은 뒤 화면을 바로 누를 수 있다 */
export const fadeDim = (p: Presence, color: string): CSSProperties => ({
  background: p.on ? color : 'transparent',
  transition: p.leaving ? motion('exit-large', 'background-color') : motion('enter-large', 'background-color'),
  pointerEvents: p.leaving ? 'none' : undefined,
});

/** 닫히는 동안 마지막으로 열려 있던 속성을 그대로 쓴다: 쓰는 쪽이 닫으면서 글 · 내용을 비워도 빈 상자가 사라지지 않게 */
export function useHeld<P extends { open?: boolean }>(props: P): P {
  const last = useRef(props);
  if (isOpen(props.open)) {
    last.current = props;
    return props;
  }
  return { ...last.current, open: false };
}

/**
 * 접힌 내용의 펼침 · 접힘. 바깥 요소에 ref · outer, 그 안 요소에 inner를 건다.
 * 움직이는 동안만 높이를 자르고, 다 펼쳐지면 아무것도 걸지 않는다 (안쪽 목록 · 포커스 링이 잘리지 않게)
 */
export function useFold(ref: RefObject<HTMLElement>, open: boolean) {
  const p = usePresence(ref, open, false);
  const [still, setStill] = useState(open);
  useIsoLayoutEffect(() => {
    if (!p.on) return setStill(false);
    return afterMove(ref.current, () => setStill(true));
  }, [p.on]);
  const moving = !p.on || !still;
  const outer: CSSProperties = {
    display: moving ? 'grid' : undefined,
    gridTemplateColumns: 'minmax(0, 1fr)',
    gridTemplateRows: p.on ? '1fr' : '0fr',
    transition: p.leaving ? motion('exit-small', 'grid-template-rows') : motion('enter-small', 'grid-template-rows'),
  };
  const inner: CSSProperties | undefined = moving ? { minHeight: 0, overflow: 'hidden' } : undefined;
  return { ...p, outer, inner };
}
