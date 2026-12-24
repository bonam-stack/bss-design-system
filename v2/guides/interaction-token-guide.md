## 인터랙션 토큰

움직임의 시간과 곡선을 정한 토큰입니다. **DS 전달본에는 아직 없어서 포털이 따로 관리하는 제안값**이고, DS가 정하면 그 값과 이름으로 바꿉니다. 값 · 규칙 · 직접 해보기와 전체 목록은 [모션](#motion)에서 봅니다 (DS 토큰의 [토큰 목록](#tokens)에는 넣지 않습니다).

### 받는 파일

| 파일 | 내용 | 고치는 곳 |
| --- | --- | --- |
| `v2/tokens/interaction/interaction.tokens.json` | 원본. 전달본의 원본과 같은 DTCG 형식(`duration` · `cubicBezier`) | 값을 바꿀 때 여기만 고친다 |
| `v2/tokens/interaction/interaction.css` | 원본에서 만든 CSS 변수 | 고치지 않는다 |
| `@bss/ds/tokens.css` | DS 전달본 토큰 뒤에 위 CSS를 이어 붙인 것 | 고치지 않는다 |

값을 바꾼 뒤에는 `v2` 폴더에서 `node scripts/build_interaction_tokens.mjs`를 돌립니다. CSS가 원본과 다르면 검사가 실패합니다.

### 이름 규칙

`motion` – 종류(`duration` 시간 · `easing` 곡선) – 원값 또는 역할

| 층 | 예 | 쓰는 곳 |
| --- | --- | --- |
| Primitive | `--motion-duration-100` · `--motion-easing-out-quad` | 직접 쓰지 않는다. Semantic이 가리키는 값 |
| Semantic | `--motion-duration-state` · `--motion-easing-state` | 컴포넌트와 화면에서 쓴다. 같은 역할의 시간과 곡선을 짝으로 쓴다 |

Component 층은 두지 않습니다. 컴포넌트마다 속도가 달라지지 않게 하기 위해서입니다.

### 상태

- **적용 중**: CSS에 있고 컴포넌트가 쓰고 있습니다. 지금은 여덟 역할(state · move · expand · enter-small · exit-small · enter-large · exit-large · dim)이 모두 적용 중입니다.
- **예정**: 이름과 값만 정해 둔 것입니다. CSS에 없으므로 쓰면 움직이지 않고, 컴포넌트 코드에서 쓰면 검사가 실패합니다. 새 역할을 더할 때 씁니다.

### 쓰는 법

컴포넌트 코드에서는 `motion('state', 'background-color', 'color')`로 씁니다. 나타나고 사라지는 층은 `v2/src/ds/parts/Presence.tsx`의 `usePresence`와 `fadeSmall`(작은 층) · `popLarge`(모달 · 다이얼로그 · 얼럿: 제자리에서 커지며) · `slideLarge`(사이드 패널: 붙은 쪽에서 밀려 들어오며) · `fadeDim`(뒤 배경)을 쓰고, 접히는 내용은 `useFold`(expand)를 씁니다. 시간과 곡선을 다시 적지 않아도 되고, 닫힌 뒤 화면에서 빠지는 때도 이 부품이 맞춥니다.

업무 화면에서는 팝오버 · 툴팁 · 알림 · 얼럿 · 모달을 `open`으로 여닫습니다. 조건을 걸어 넣고 빼면(`{open ? <Toast /> : null}`) 팝오버 · 툴팁 · 알림 · 얼럿은 나타날 때도 사라질 때도 움직이지 않고, 화면 위로 띄운 모달 · 사이드 패널은 닫히는 움직임만 없습니다.

```tsx
<Toast open={saved} status="success" message="저장했습니다." />
```

화면에서 직접 만든 요소에는 CSS 변수로 씁니다.

```css
.my-card {
  transition: background-color var(--motion-duration-state) var(--motion-easing-state);
}
```

사용자가 운영체제에서 '동작 줄이기'를 켜면 `--motion-duration-*` 역할 토큰이 `0ms`가 됩니다. 화면마다 따로 처리하지 않습니다. 앱에서 시간을 덮어쓸 때는 동작 줄이기 구역도 함께 적어야 합니다.

```css
:root {
  --motion-duration-state: 150ms;
}
@media (prefers-reduced-motion: reduce) {
  :root {
    --motion-duration-state: 0ms;
  }
}
```

## 토큰이 쓰이는 곳 찾기

[토큰 목록](#tokens)의 '쓰는 곳'에서 토큰마다 바로 쓰는 컴포넌트, 다른 토큰을 거쳐 쓰는 컴포넌트, 그 토큰을 가리키는 토큰을 봅니다. 값을 바꾸기 전에 어디까지 바뀌는지 확인할 때 씁니다.

- 컴포넌트를 변형 · 속성 · 상태(마우스 올림 · 누름 · 포커스 · 열림)마다 실제로 그려, 그때 쓰인 토큰을 그 요소를 만든 컴포넌트에 적습니다. 자료는 `v2/catalog/token-usage.json`이고 손으로 고치지 않습니다.
- 모달 안 버튼의 토큰은 Modal이 아니라 Button에 적습니다. 다른 컴포넌트의 스타일을 가져다 쓰면(Dialog가 Modal의 상자 스타일) 가져다 쓴 쪽에도 적습니다.
- 컴포넌트를 고친 뒤에는 `v2` 폴더에서 `node scripts/build_token_usage.mjs`를 돌리고 바뀐 자료를 함께 커밋합니다. 빠뜨리면 `node v2/scripts/check/run.mjs --fast`가 잡습니다. 배포할 때는 빌드가 다시 만듭니다.
- 업무 화면에서 토큰을 직접 쓰는 것은 모으지 못합니다. '쓰는 곳 없음'은 DS 컴포넌트가 쓰지 않는다는 뜻입니다.
