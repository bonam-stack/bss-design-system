# @bss/ds

BSS 디자인 시스템 React 컴포넌트 묶음입니다. 원본은 저장소 `v2/src/ds`이고, Figma `BSS_DS_Library_Component`를 기준으로 만듭니다. 디자인 포털(`<사이트>/v2/`)의 컴포넌트 문서와 같은 코드입니다.

- React 18.2 이상 (19 포함)
- ESM · 타입(d.ts) 포함. 아이콘은 묶음 안에 들어 있어서 번들러(Vite · webpack · Next · esbuild)와 상관없이 동작합니다.
- 스타일은 CSS 변수(`var(--토큰)`)로만 씁니다. **토큰 CSS를 먼저 올려야** 색 · 치수 · 글자가 나옵니다.

## 설치

npm 레지스트리에는 올리지 않았습니다. 배포 사이트의 묶음 파일을 바로 설치합니다.

```bash
npm install https://<사이트>/v2/ds/bss-ds.tgz
```

저장소를 받아 직접 만들 때는 다음 명령을 씁니다. 결과는 `v2/package/dist`와 `dist/v2/ds/bss-ds.tgz`에 생깁니다.

```bash
npm run build:ds
```

## 쓰기

앱 진입점에서 스타일을 한 번 불러옵니다. 디자인 토큰과 Pretendard 글꼴이 함께 들어 있습니다.

```tsx
import '@bss/ds/styles.css'; // 토큰 + 글꼴 (글꼴을 따로 쓰면 '@bss/ds/tokens.css'만)
import { Button, TextField, Modal } from '@bss/ds';
```

### ref · 이벤트

모든 컴포넌트는 `ref`를 받습니다. 사용자의 `onClick` · `onFocus` · `onBlur` · `onKeyDown` 같은 핸들러는 컴포넌트 안의 동작을 덮어쓰지 않고 함께 불립니다.

| 컴포넌트 | ref가 가리키는 요소 |
|---|---|
| TextField · TextArea · SearchField · PasswordField · LookupField · Stepper · Checkbox · Radio · Switch | 입력 요소(`input` · `textarea`) |
| Button · Select · FilterChip | `button` |
| DateField | 시작 날짜 입력 |
| Modal · Dialog · ViewerModal · SidePanel | 팝업 상자(`role="dialog"`) |
| 그 밖 | 바깥 요소 |

```tsx
const input = useRef<HTMLInputElement>(null);
<TextField ref={input} label="이름" onBlur={check} />;
```

### 팝업 (Modal · Dialog · ViewerModal · SidePanel)

기본값은 놓인 자리에 그대로 그리는 것입니다. 포털 문서의 미리보기가 이 방식을 씁니다. 실제 화면에서는 `portal`을 켭니다.

```tsx
const [open, setOpen] = useState(false);
<Button label="수정" onClick={() => setOpen(true)} />
<Modal open={open} portal title="수정" onClose={() => setOpen(false)} content={<Form />} />
```

`portal`을 켜면 다음처럼 동작합니다.

- `document.body` 위에 화면 고정 레이어로 뜹니다. 요소를 넘기면 그 요소 안에 뜹니다.
- Modal · Dialog · ViewerModal에는 뒤 배경(Dim)이 깔립니다. 배경을 누르거나 Esc를 누르면 `onClose`가 불립니다. 배경 클릭은 `closeOnBackdrop={false}`로 끌 수 있습니다.
- 포커스가 팝업 안으로 옮겨지고, Tab · Shift+Tab이 팝업 안에서만 돕니다. 이 동작은 `trapFocus={false}`로 끌 수 있습니다.
- 처음 포커스할 요소는 `initialFocus={ref}`로 정합니다.
- 닫히면 열기 전에 포커스가 있던 요소로 포커스가 돌아갑니다(`restoreFocus`).
- 뒤 화면 스크롤을 막습니다.
- SidePanel은 화면 오른쪽에 붙습니다. 뒤 화면을 계속 조작할 수 있으므로 포커스를 가두지 않습니다.

### 목록 · 달력이 잘릴 때 (Select · DatePicker)

팝업 상자처럼 넘침을 자르는 상자 안에서는 Select 목록이나 DatePicker 달력이 잘릴 수 있습니다. 이때는 `portal`을 켜면 목록이 화면 위 레이어로 뜹니다.

```tsx
<Modal open portal content={<Select portal options={['A', 'B']} />} />
```

## 글꼴

- `@bss/ds/styles.css` 하나만 불러오면 포털과 **같은 Pretendard 글꼴 파일**(가변 글꼴, 굵기 45–920)과 같은 글자 스타일 토큰이 함께 들어옵니다. 그래서 글자가 포털 문서와 똑같이 보입니다.
- 컴포넌트 글자는 모두 글자 스타일 토큰(`--font-…-family` → Pretendard)으로 그립니다. 그래서 앱이 다른 글꼴을 쓰더라도 컴포넌트 글자는 Pretendard로 나옵니다. 동작 검사는 일부러 앱 글꼴을 serif로 바꿔 놓고 이것을 확인합니다.
- 글꼴 파일을 직접 관리한다면 `@bss/ds/tokens.css`만 불러오고, `font-family: 'Pretendard'`로 같은 파일을 올리세요.

## 알아 둘 점

- 글 속성의 기본값(`label="Label"`, `placeholder="Placeholder"` 등)은 Figma 컴포넌트의 예시 글입니다. 화면에서는 꼭 실제 글을 넘기세요.
- 토큰 값은 DS 전달본(`v2/tokens/ds/tokens.css`)이 정합니다. 테마를 바꾸려면 같은 이름의 CSS 변수를 덮어쓰세요. 움직임의 시간 · 곡선(`--motion-*`)만 포털이 관리하는 제안값입니다(아래).

## 0.6.1에서 바뀐 점

- 토큰: DS 컴포넌트 토큰 명세 v2.0.1(2026-11-27)을 반영했습니다. `tokens.css`에 변수 21개가 늘었고 지운 변수는 없습니다. Context Menu 항목 모서리가 6px → 4px, 항목 포커스 링이 8px → 6px로 바뀌었습니다.
- Radio: 사용 불가 상태의 설명 문구(description) 색이 Figma 연결 변수대로 더 연해졌습니다(#8B949E → #B3B9C0).
- Button: 문서에 없는 조합(`size="fixed"`를 text가 아닌 type에, `appearance` strong · subtle을 square · round · icon에)은 각각 medium · base로 그립니다. 전에는 없는 토큰을 가리켜 높이 · 색이 비었습니다.
- DateField(DatePicker 안 날짜 칸): 날짜+시간(`dateTime` · `dateTimeRange`)에서 시간 글자(00:00:00)가 잘리던 것을 고쳤습니다. 날짜 칸을 Figma처럼 글자 폭에 맞춰, 기본 폭(large 212)에서도 시간이 다 보입니다.

## 움직임 (0.6.0부터)

- 상태가 바뀔 때 색이 부드럽게 바뀝니다. 지금은 Button(text 제외)에만 들어 있습니다. 시간과 곡선은 `tokens.css`의 `--motion-duration-state` · `--motion-easing-state`가 정합니다.
- 사용자가 운영체제에서 '동작 줄이기'를 켜면 시간이 0이 됩니다. 앱에서 따로 처리하지 않아도 됩니다.
- 앱에서 시간을 바꾸려면 동작 줄이기 구역도 함께 적으세요. 빼면 동작 줄이기를 켠 사용자에게도 움직입니다.

```css
:root { --motion-duration-state: 150ms; }
@media (prefers-reduced-motion: reduce) {
  :root { --motion-duration-state: 0ms; }
}
```

- 화면을 자동으로 검사(스크린샷 · 색 비교)한다면 브라우저를 `prefers-reduced-motion: reduce`로 여세요. 색이 바뀌는 도중에 찍히지 않습니다.
- 규칙과 전체 토큰은 디자인 포털의 모션 문서(`<사이트>/v2/#motion`)에 있습니다.
