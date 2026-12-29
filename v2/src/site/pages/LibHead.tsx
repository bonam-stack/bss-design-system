// DS라이브러리 컴포넌트 문서 머리 (2026-12-29 사용자 '라이브러리가 너무 개발화면같아' → 시안 추천안 승인 '옮겨서 5173에 올린다음 메인에 배포도 해죠').
// 왼쪽 제목 · 설명, 오른쪽 숫자 칸(속성 · 상태 · 사용 기준 · 쓰는 SB 블록 — 누르면 그 섹션 제목으로), 아래 확인 칩 한 줄(Figma ↗ · 사용 가이드 · 게시 | 디스크립션 · 정책과 다른 점).
// 범위 클래스 .lib-doc을 본문(main.content)에 붙여 portal.css 'DS라이브러리 컴포넌트 문서' 구역 규칙이 이 문서에만 걸리게 한다 (v2/PAGE_RULES.md §1).
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export interface LibStat {
  /** 칸 이름 (속성 · 상태 · 사용 기준 · 쓰는 SB 블록) */
  label: string;
  n: number;
  /** 누르면 굴러갈 섹션 제목 — 목차가 가리키는 그 요소 (누를 때 찾는다: 목차 id는 그린 뒤에 붙는다) */
  find: () => HTMLElement | null;
}

/** 본문에서 그 섹션 제목 찾기: id가 있으면 id로, 없으면 바로 앞 형제가 제목인 요소(예: 쓰는 SB 블록 칩 줄)로 */
export const byId = (id: string) => () => document.getElementById(id);
export const headBefore = (sel: string) => () => {
  const el = document.querySelector<HTMLElement>(`.content ${sel}`)?.previousElementSibling;
  return el instanceof HTMLElement && /^H[23]$/.test(el.tagName) ? el : null;
};
/** 본문에서 글이 이것으로 시작하는 섹션 제목(h2 · h3) — id가 없는 공용 제목(예: RulesBlock '사용 규칙')용 */
export const headText = (t: string) => () => [...document.querySelectorAll<HTMLElement>('.content h2, .content h3')].find((h) => h.textContent!.trim().startsWith(t)) || null;

/** 그 제목으로 굴러가고 포커스도 옮긴다 (키보드 · 화면 읽기로 이어 읽게, 굴림은 한 번만).
 *  가장 가까운 본문 스크롤 칸(.layout)만 굴린다. 판(.studio-panel)은 overflow hidden이라, 판 안에 넘침이 생기면 scrollIntoView가 판까지 굴려
 *  포털 머리가 가려진다 — 넘침 자체는 portal.css가 막고(화면 읽기 글 .sr의 위치 기준), 여기서는 판을 건드리지 않게 한 번 더 막는다 */
function go(find: () => HTMLElement | null) {
  const el = find();
  if (!el) return;
  const behavior: ScrollBehavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  let box: HTMLElement | null = el.parentElement;
  while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement;
  if (box) box.scrollTo({ top: el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0), behavior });
  else el.scrollIntoView({ behavior, block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

export function LibHero({ title, lead, stats, children }: { title: ReactNode; lead: ReactNode; stats: LibStat[]; /** 확인 칩 줄 (CompChecks · bk-facts) */ children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // 본문에 범위 클래스: 페이지를 떠나면 뗀다. main의 className은 App이 바꾸지 않아(늘 'content') React가 덮어쓰지 않는다
  useLayoutEffect(() => {
    const main = ref.current?.closest('.content');
    main?.classList.add('lib-doc');
    return () => main?.classList.remove('lib-doc');
  }, []);
  const shown = stats.filter((s) => s.n > 0);
  return (
    <header className="lib-hero" ref={ref}>
      <div className="lib-hero-top">
        <div className="lib-hero-title">
          {title}
          {lead}
        </div>
        {shown.length ? (
          <nav className="lib-stats" aria-label="한눈에 보기 · 누르면 그 섹션으로">
            {shown.map((s) => (
              <button key={s.label} type="button" className="lib-stat" onClick={() => go(s.find)}>
                <b className="lib-stat-n">{s.n}</b>
                <span className="lib-stat-t">{s.label}</span>
              </button>
            ))}
          </nav>
        ) : null}
      </div>
      {children ? <div className="lib-meta">{children}</div> : null}
    </header>
  );
}

/** 확인 칩 줄의 가운데 세로선 (확인 표시 | 값 칩) */
export const MetaSep = () => <span className="lib-meta-sep" aria-hidden="true" />;
