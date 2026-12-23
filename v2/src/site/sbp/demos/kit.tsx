// 등록 UI 패턴 동작 예시(직접 해보기) 공통 틀.
// 상태 그림(previews/)은 스펙의 State 조합을 정지 화면으로 나란히 그린 것이고, 여기 동작 예시는 같은 블록을 실제로 눌러 보고 끌어 볼 수 있게 만든 것이다.
// 규칙: DS 컴포넌트(../../../ds)로 그리고, 색 · 치수 · 글자는 tok()만 쓴다(헥스 · px 금지). 화면 문구는 한국어. 서버 호출 없이 화면 안 상태(useState)로만 흉내 낸다.
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Button, tok } from '../../../ds';
import { Text } from '../kit';

/**
 * 동작 예시 하나: 위에 '해 볼 것' 안내(무엇을 눌러 보면 무엇이 바뀌는지)와 [처음 상태로] 단추, 아래에 예시.
 * [처음 상태로]는 예시를 새로 그려 처음 상태로 돌린다.
 */
export function Try({ hint, children }: { hint: ReactNode; children: ReactNode }) {
  const [k, setK] = useState(0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: tok('space-12'), minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: tok('space-12'), justifyContent: 'space-between' }}>
        <Text size={14} tone="muted">
          {hint}
        </Text>
        <Button type="square" appearance="secondary" size="small" label="처음 상태로" onClick={() => setK((x) => x + 1)} />
      </div>
      <div key={k} style={{ minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
}

/**
 * 그룹(Accordion)을 펼친 뒤 그 자리로 스크롤할 때 쓴다. root 안에서 펼쳐지는 움직임이 다 끝난 다음 fn을 부른다.
 * 펼쳐지는 동안에는 본문 높이가 모자라 스크롤이 덜 간다. 이미 펼쳐져 있거나 동작 줄이기면 바로 부른다
 */
export function afterOpen(root: HTMLElement | null, fn: () => void) {
  requestAnimationFrame(() => {
    const folds = (root?.getAnimations({ subtree: true }) ?? []).filter((a) => (a as CSSTransition).transitionProperty === 'grid-template-rows');
    Promise.allSettled(folds.map((a) => a.finished)).then(fn);
  });
}
