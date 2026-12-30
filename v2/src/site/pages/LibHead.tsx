// DS라이브러리 컴포넌트 문서 머리 (2026-12-29 사용자 '라이브러리가 너무 개발화면같아' → 시안 추천안 승인 '옮겨서 5173에 올린다음 메인에 배포도 해죠').
// 제목 · 설명, 아래 확인 칩 한 줄(Figma ↗ · 사용 가이드 · 게시 | 디스크립션 · 정책과 다른 점).
// 오른쪽 숫자 칸(속성 · 상태 · 사용 기준 · 쓰는 SB 블록)은 뺐다 — 12-30 사용자 '이게 그렇게 중요할까?': 아래 섹션에 그대로 있는 수라 머리에서 되풀이하지 않는다.
// 범위 클래스 .lib-doc을 본문(main.content)에 붙여 portal.css 'DS라이브러리 컴포넌트 문서' 구역 규칙이 이 문서에만 걸리게 한다 (v2/PAGE_RULES.md §1).
import { useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';

export function LibHero({ title, lead, children }: { title: ReactNode; lead: ReactNode; /** 확인 칩 줄 (CompChecks · bk-facts) */ children?: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // 본문에 범위 클래스: 페이지를 떠나면 뗀다. main의 className은 App이 바꾸지 않아(늘 'content') React가 덮어쓰지 않는다
  useLayoutEffect(() => {
    const main = ref.current?.closest('.content');
    main?.classList.add('lib-doc');
    return () => main?.classList.remove('lib-doc');
  }, []);
  return (
    <header className="lib-hero" ref={ref}>
      <div className="lib-hero-top">
        <div className="lib-hero-title">
          {title}
          {lead}
        </div>
      </div>
      {children ? <div className="lib-meta">{children}</div> : null}
    </header>
  );
}

/** 확인 칩 줄의 가운데 세로선 (확인 표시 | 값 칩) */
export const MetaSep = () => <span className="lib-meta-sep" aria-hidden="true" />;
