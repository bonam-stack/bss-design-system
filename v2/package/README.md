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
| TextField · TextArea · SearchField · PasswordField · LookupField · NumberField(예전 이름 Stepper) · Checkbox · CheckboxCard · Radio · RadioCard · RadioChip · Switch | 입력 요소(`input` · `textarea`) |
| Button · Select · FilterChip · ImageAddButton | `button` |
| DateField | 시작 날짜 입력 |
| Modal · Dialog · ViewerModal · SidePanel | 팝업 상자(`role="dialog"`) |
| 그 밖 | 바깥 요소 |

```tsx
const input = useRef<HTMLInputElement>(null);
<TextField ref={input} label="이름" onBlur={check} />;
```

### 팝업 (Modal · Dialog · ViewerModal · SidePanel · Alert)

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
- Alert은 확인 버튼으로만 닫습니다. 배경을 눌러도 Esc를 눌러도 닫히지 않습니다. 배경 클릭으로 닫으려면 `closeOnBackdrop`을 켭니다(`onConfirm`이 불림).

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

## 0.7.0에서 바뀐 점

- 움직임을 모든 해당 컴포넌트에 넣었습니다. 색 · 크기 · 모양은 그대로입니다. 자세한 내용은 아래 '움직임'에 있습니다.
- Alert · Popover · Tooltip · Toast · Snackbar · Stripe에 `open`이 생겼습니다. 넘기지 않으면 전처럼 움직임 없이 놓인 자리에 보입니다. Stripe만은 `open` 없이 × · `duration`으로 스스로 닫힐 때도 사라지는 움직임이 있습니다.
- **닫은 뒤 화면에서 빠지는 때가 늦어집니다.** Modal · Dialog · ViewerModal · SidePanel의 `open`을 false로 바꾸거나 Select 목록 · DatePicker 달력 · Accordion · Stripe를 닫으면, 사라지는 움직임(기본 300ms)이 끝난 뒤 DOM에서 빠집니다. 닫자마자 요소가 없는지 보는 테스트는 기다리게 하거나 동작 줄이기로 여세요.
- 겹쳐 열린 팝업이 엇갈려 닫혀도 뒤 화면 스크롤 막기가 꼬이지 않습니다.

## 0.8.0에서 바뀐 점

Figma BSS DS Library의 확정 페이지(2026-12-30)를 반영했습니다. **모양이나 속성이 바뀐 컴포넌트가 있으니 올리기 전에 아래를 확인하세요.** 지운 속성은 대부분 `@deprecated` 별칭으로 계속 받습니다.

새 컴포넌트 16개
- 상태: `StatusText`(tone neutral · info · success · warning · danger, size medium · small) · `StatusTextGroup`(`items` 또는 children, `role="list"`).
- 고르기: `CheckboxGroup` · `CheckboxCard` · `CheckboxCardGroup`(여럿 고르기, `value: string[]` · `onValueChange`), `RadioCard` · `RadioCardGroup` · `RadioChip` · `RadioChipGroup`(하나 고르기, `role="radiogroup"` · 방향키 이동). 카드의 `value`는 화면에 보이는 값 글이고, 폼 · 그룹에서 고르는 값은 `formValue`로 줍니다. 그룹은 처음 값이 없으면 첫 항목을 고른 채로 시작합니다(RadioGroup과 같음).
- 칩 묶음: `FilterChipGroup`(type · size를 칩에 넘김, 여럿 고르기) · `RemoveChipGroup`(`onRemove(item, index)`, 칩은 스스로 사라지지 않으니 받은 쪽이 `items`에서 뺍니다. 키보드로 지우면 다음 칩으로 포커스가 이어집니다).
- 목록: `OptionList`(listbox, type select · suggestion, `options` · `value` · `onChange`, ↑↓ · Home · End · Enter · 첫 글자 찾기). 콤보박스로 쓸 때는 `tabIndex={-1}`과 `activeIndex`로 바깥에서 가리킨 항목을 조종합니다.
- 파일: `FileDropzone`(끌어 놓기 · [파일 선택], `onFiles(files)`) · `FileUploadItem`(status waiting · uploading · completed · error) · `ImageUploadItem`(`src`가 없으면 Figma 빈 썸네일) · `ImageAddButton`.

이름이 바뀐 것
- **Stepper → NumberField** (Figma 이름이 바뀜). `Stepper` · `StepperProps`는 별칭으로 남아 있습니다. 토큰 이름(`--stepper-*`)은 그대로입니다.

모양 · 속성이 바뀐 것
- **RemoveChip**: Figma 새 세트로 바뀌었습니다. 회색 바탕 · 높이 28 · 모서리 4 · 테두리 없음의 '고른 값' 칩에 지우기(×) 버튼, 속성은 `label` · `state` · `showFocus` · `onRemove`뿐입니다. `appearance` · `selection` · `showLeadingIcon` · `showCount` 등은 받기만 하고 무시합니다. 기본 글이 'Text' → 'Label'입니다. 칩 어디를 눌러도 `onRemove`가 불리고, 키보드는 × 버튼이 받습니다.
- **LookupField**: `actionType`이 icon · square · leadingSquare가 됐습니다. icon 기본 아이콘이 검색 → 사이드 패널(`actionIcon`으로 바꿈), 아이콘 버튼 이름이 '검색' → '찾기'입니다. 예전 round는 square(글자 버튼, 오른쪽), file은 leadingSquare(글자 버튼, 왼쪽)로 받습니다. `showActionButton` · `showSearchButton` · `showTrailingButton` · `fileLabel`은 `@deprecated`입니다. 버튼의 `data-part`가 searchButton → actionButton입니다.
- **SearchField**: 칸 안 앞쪽이 누르는 검색 버튼에서 누르지 않는 아이콘(`showLeadingIcon`)으로 바뀌었습니다. 마우스로 검색하게 하려면 `actionType` icon(아이콘 버튼) · round(글자 버튼, `actionLabel`)를 씁니다. `showTrailingButton`은 round로 받습니다. **`width`는 이제 조회 버튼까지 포함한 전체 폭**입니다.
- **TextField**: `actionType` square(옆 글자 버튼, `actionLabel` · `onAction`)가 생겼고 이때 `width`는 전체 폭입니다. 수정 표시는 `showEdited`(예전 `showModifiedMark`는 별칭), `showModifiedFill`은 없어졌습니다. `showClear`는 `@deprecated`입니다.
- **입력 칸 상태 이름**: TextField · PasswordField · TextArea · SearchField · NumberField의 `state="focus"`가 `"typing"`이 됐습니다(`focus`도 계속 받음). 모양은 같습니다.
- **필수 별표**: TextField · PasswordField · TextArea · SearchField · NumberField는 `importance="required"`여도 라벨 별표를 기본으로 그리지 않습니다(Figma 새 기준). 별표가 필요하면 `showRequired`를 켜세요. 대신 읽기 전용 · 비활성이 아니면 입력 요소에 `aria-required`를 자동으로 붙입니다.
- **TextArea**: 글자 수(0 / 최대)는 `maxLength`를 줄 때만 보입니다.
- **Select**: `showScrollbar`가 Figma에서 OptionList로 옮겨 가 `@deprecated`입니다. 스크롤바는 옵션이 7개를 넘을 때만 그립니다(짧은 목록에 `showScrollbar={false}`를 줄 필요가 없음). 문서 예시 `state="open"`의 첫 옵션이 hover가 아닙니다.
- **FilterChip**: `showCount` → `type="count"`(숫자는 medium에서만). `showCount`는 별칭입니다.
- **Checkbox**: `showTrailingAction`(라벨 뒤 아이콘 버튼, `trailingIcon` · `trailingActionLabel` · `onTrailingAction`)이 생겼습니다. 눌러도 체크는 바뀌지 않습니다. 켰을 때만 맨 바깥 요소가 `label` → `span`이 되어 `className` · `style`이 그쪽에 붙습니다.
- **RadioGroup**: 항목 자리의 `data-part`가 content → radioItems입니다.
- **Button**: `emphasis`(default · strong · subtle), `appearance` inverse(round · iconPlain) · overlay(icon), `size="xsmall"`이 생겼습니다. 예전 `appearance` strong · subtle은 base + emphasis로 그립니다. 앞 · 뒤 아이콘 기본값이 `line/blank`입니다.
- 토큰: Figma에만 있는 변수 10개(`--checkbox-group-space-gap`, `--chip-select-*`)를 `tokens.css` 끝 'Figma 보충'에 더했습니다.

## 0.7.2에서 바뀐 점

- Alert에 `portal` · `trapFocus` · `initialFocus` · `restoreFocus` · `closeOnBackdrop`이 생겼습니다(Dialog와 같은 팝업 층). `portal`을 켜면 화면 위 레이어로 뜨고, 뒤 배경이 깔리며, 포커스가 확인 버튼으로 옮겨져 창 안에서만 돌고, 닫히면 열기 전 요소로 돌아갑니다. 확인 버튼으로만 닫으므로 `closeOnBackdrop`의 기본값은 false입니다. `portal` 없이 쓰면 전처럼 놓인 자리에 그립니다(뒤 배경은 `showBackdrop`).

## 0.7.1에서 바뀐 점

- DatePicker · Select 자리: 아래 자리가 모자라면 달력 · 목록을 입력 상자 위로 뒤집어 띄웁니다(간격은 라벨이 아니라 입력 상자에서 4px). Select는 제자리(`portal` 없음) 목록도 사용자가 열면 뒤집습니다(문서 예시 `state="open"`은 그대로). 제자리 목록은 넘침을 자르는 상자(카드 · 패널 등) 안에서 자리를 재서 상자 밖으로 뒤집어 잘리지 않고, 위아래 모두 모자라면 아래로 엽니다(굴려서 볼 수 있게). 굴려서 볼 수 없는 자리 — 화면에 고정된 띠(`position: fixed`) · `overflow: hidden` 상자 안 — 에서는 넓은 쪽에 두고 그 자리에 맞게 목록 높이를 줄여 안에서 스크롤합니다(화면보다 긴 `portal` 목록도 같음). 키보드로 옮긴 옵션이 목록 스크롤 밖이면 목록을 굴려 보이게 합니다. CSS `zoom`으로 키우거나 줄인 화면 안에서도 간격이 맞습니다.
- 위아래 모두 모자라면(창이 낮고 필드가 가운데쯤): `portal` 달력 · 목록은 사용자가 열 때 화면을 필요한 만큼만 굴려 필드 아래(또는 위)에 자리를 만듭니다(필드를 덮지 않게). 덜 굴려도 되는 쪽으로, 안쪽 스크롤 상자부터 굴리고 필드는 화면 안에 남깁니다. overflow hidden 상자 · 스크롤을 막은 문서(모달이 열린 동안) · sticky로 붙은 필드의 스크롤 상자는 굴리지 않고, 처음부터 펼쳐 둔 달력(`showCalendar`)과 한 번 연 뒤의 스크롤 · 창 크기 변화로도 굴리지 않습니다. 더 굴릴 수 없을 때만 원래 크기 그대로, 자리가 넓은 쪽을 기준으로 화면 안으로 밀어 넣습니다(필드를 덮을 수 있음 — 달력이 잘리거나 안에서 스크롤되지 않게). DatePicker는 창 높이가 달력보다 낮을 때만 달력 높이를 줄여 안에서 스크롤합니다. 화면 오른쪽 끝에서는 왼쪽으로 당깁니다.
- 스크롤: 띄운 달력 · 목록은 필드에 붙어 함께 움직입니다(필드가 화면 밖으로 나가면 함께 나감). 달력 안 시간 목록을 열고 굴려도 달력은 필드에 붙어 있습니다. 넘침을 자르는 스크롤 상자(모달 본문 등)에 필드가 가려지면 숨기고, 달력 안에 있던 포커스는 달력 단추로 옮깁니다(거기서 Tab은 다음 요소로 가고 달력은 닫힘).
- DatePicker 포커스: 달력 단추로 열면 포커스가 달력 안으로 들어갑니다. 키보드로 열면 고른 날짜(→ 오늘 → 1일, 막힌 날은 건너뛰고 그달의 첫 고를 수 있는 날) 칸, 마우스로 열면 달력 자체입니다(화면은 움직이지 않음). Esc · 적용 · 취소로 닫으면 달력 단추로 돌아오고, 포커스가 필드 · 달력 밖으로 나가면 닫힙니다. 달력 단추에 `aria-expanded` · `aria-controls`가 붙습니다.
- DatePicker: `showCalendar`로 처음부터 펼쳐 둔 달력은 전처럼 포커스를 옮기지 않고, 한 번 닫히기 전까지 바깥을 눌러도 닫히지 않습니다.
- DatePicker(`portal`): Tab 순서가 제자리에 그린 것과 같습니다(달력 단추 → 달력 → 필드 다음 요소). 포커스를 가두는 창(Modal 등) 안이면 그 안에서 다음 요소로 가고, 창의 끝이면 창의 처음으로 갑니다(`trapFocus={false}`인 창은 문서 순서대로). 전에는 body 끝에 있는 달력을 건너뛰었습니다. Tab으로 달력을 떠나며 닫힐 때도 `onOpenChange(false)`는 한 번만 불립니다.
- DatePicker: 달력 안 시간 목록을 Esc로 닫으면 목록만 닫힙니다(달력 · 바깥 창은 그대로). Calendar의 키보드 이동(화살표 · PageUp/PageDown · Home/End)은 막힌 날을 건너뛰고, PageUp/PageDown으로 간 달에 같은 날이 없으면 그 달 마지막 날로 갑니다(10.31 → 9.30). 간 날이 막혔으면 그 달 안에서 고를 수 있는 날로 갑니다(옆 달로 넘어가지 않게, 주말이 막혔을 때 3.31 → 2.27).
- Select: Tab으로 다음 칸으로 가면 목록이 닫힙니다(값은 그대로) 옵션이 없으면(`options={[]}`) 눌러도 빈 목록을 열지 않고, 열린 목록은 옵션이 없어도 Esc · Tab으로 닫힙니다. 자리에 맞춰 줄인 목록도 7개 상한(`showScrollbar`)을 넘겨 늘어나지 않고, `portal` 목록도 옵션이 넘치면 열자마자 스크롤바가 보입니다.
- Checkbox · Radio: 라벨을 숨기면(`showLabel={false}`) 넘긴 `aria-label`이 이름이 됩니다(전에는 `label` 기본 글 'Label'로 덮여, GridHeader의 전체 선택 · GridRowHeader의 행 선택 체크박스가 'Label'로 읽혔음). 라벨을 보이면 전처럼 보이는 라벨이 이름입니다.
- Button(type `icon` · `iconPlain`): 넘긴 `aria-label`이 이름이 됩니다(전에는 `label` 기본 글 'Button'으로 덮였음). `aria-label` 없이 `label`만 주면 전처럼 그 글이 이름입니다.
- TextField · SearchField: 키보드로 지우기 단추를 누르면 값을 비우고 포커스를 입력 칸으로 돌려줍니다(전에는 단추가 사라지며 포커스가 문서로 빠짐). 마우스로 누르면 전처럼 포커스를 옮기지 않습니다.
- Stepper(지금 이름 NumberField): 입력 칸에 확정 전 글자가 있을 때 −/+ · 방향키는 그 수에서 증감하고 보이는 글자도 새 값으로 바꿉니다(전에는 흐려질 때 옛 글자로 다시 확정되어 증감이 되돌아갔고, `suffix`가 있으면 포커스 중 −/+가 화면에 보이지 않았음). −/+ 단추가 막히는 것도 그 수 기준입니다(값이 `min`이어도 5를 쳐 두면 −로 4).
- 화면을 굴려 자리 만들기: 스스로 넘침 상자인 sticky 요소(예: `position: sticky; overflow-y: auto` 사이드바) 안의 필드는 그 상자를 굴리고 문서는 굴리지 않습니다. `overflow: hidden`인 sticky 카드 안의 필드는 아무것도 굴리지 않습니다. 조상에 CSS `zoom`이 걸린 스크롤 상자도 상자 끝을 바르게 재어, 필드를 상자 밖으로 굴려 보내지 않습니다(전에는 zoom 1 미만에서 달력이 숨을 수 있었음).
- 움직임(인터랙션 토큰 0.3.0, 아래 '움직임' 표): Accordion은 펼칠 때와 접을 때 같은 곡선(`expand`)으로 높이와 내용 투명도가 함께 움직이고, 꺾쇠가 같은 시간으로 돕니다(아래쪽 꺾쇠 하나를 돌려 위쪽 모양을 만듭니다. 전에는 꺾쇠가 바로 바뀌고 접힐 때 끝에서 갑자기 멈췄습니다). Modal · Dialog · ViewerModal · Alert은 제자리에서 96% 크기에서 커지며 나타나고, 뒤 배경(딤)은 새 `dim` 역할(200ms, 고른 빠르기)로 어두워져 깜빡이지 않습니다. SidePanel은 오른쪽 바깥에서 밀려 들어오고 같은 쪽으로 나갑니다. 큰 층이 사라지는 시간은 300ms에서 200ms로 줄었습니다. 토큰 `--motion-duration-expand` · `--motion-easing-expand` · `--motion-duration-dim` · `--motion-easing-dim` · `--motion-duration-200` · `--motion-easing-linear`가 생기고 `--motion-easing-in-quart`는 없어졌습니다. 상자에 `style.transform`을 넘기면 커지는 · 밀려 들어오는 움직임은 빠집니다. 제자리(`portal` 없음)에 그린 SidePanel을 `open`으로 여닫으면 놓인 상자 안에서 오른쪽으로 밀려 나가므로, 그 상자에 `overflow: hidden`을 거세요(가로 스크롤이 잠깐 생기지 않게).
- Esc: Select 목록 · DatePicker 달력 · 시간 목록을 닫은 Esc에는 `preventDefault`가 걸려 있습니다. Modal · Dialog · ViewerModal · SidePanel · Popover는 이렇게 처리된 Esc로 닫히지 않습니다(전에는 모달 안 Select 목록을 Esc로 닫으면 모달까지 닫힘). 앱에서 창 전체에 Esc를 받는다면 `e.defaultPrevented`인 Esc는 건너뛰세요.
- Modal · Dialog · ViewerModal 포커스 가두기: 그 위에 portal로 띄운 달력 안의 Tab은 달력이 처리하고, 열린 달력의 단추에서 Tab은 달력 안으로 갑니다. 창 안의 열린 제자리 목록 · 펼친 Accordion이 마지막 요소여도 Tab은 창 안에서 돕니다. 펼침 단추(`<summary>`)도 순서에 들어가고, 열린 직후 Shift+Tab은 마지막 요소로, 밖으로 나간 포커스는 Tab 방향대로 처음 · 끝으로 돌아옵니다. 숨긴(`visibility: hidden`) 요소는 Tab 순서에서 빠집니다.

## 움직임

| 무엇이 | 컴포넌트 | 토큰 (`--motion-duration-…` · `--motion-easing-…`) | 시간 |
|---|---|---|---|
| 마우스 올림 · 누름 · 선택 · 사용 불가 색 | Button · Checkbox · Radio · Switch · Tabs · 칩 · Pagination · Breadcrumb · Accordion · Toolbar · Scrollbar, 입력 칸 바탕 | `state` | 100ms |
| 스위치 손잡이 | Switch | `move` | 150ms |
| 섹션 펼침 · 접힘(높이 · 내용 투명도 · 꺾쇠 회전, 펼칠 때와 접을 때 같은 곡선) | Accordion | `expand` | 300ms |
| 작은 층의 나타남 · 사라짐(투명도) | Select 목록 · DatePicker 달력 · Popover · Tooltip · Toast · Snackbar · Stripe | `enter-small` · `exit-small` | 300ms |
| 큰 층의 나타남 · 사라짐(투명도, 제자리에서 96%에서 커지고 작아짐) | Modal · Dialog · ViewerModal · Alert | `enter-large` · `exit-large` | 300ms · 200ms |
| 사이드 패널이 오른쪽 바깥에서 밀려 들어오고 같은 쪽으로 나감(투명도는 그대로) | SidePanel | `enter-large` · `exit-large` | 300ms · 200ms |
| 뒤 배경(딤)이 고르게 어두워지고 밝아짐 | Modal · Dialog · ViewerModal · Alert의 딤 | `dim` | 200ms |

- **`open`으로 여닫아야 움직입니다.** Alert · Popover · Tooltip · Toast · Snackbar · Stripe는 `open`을 넘기지 않으면 나타날 때도 움직이지 않습니다. 화면 위로 띄운(`portal`) Modal · Dialog · ViewerModal · SidePanel은 조건을 걸어 넣고 빼면(`{open ? <Modal portal /> : null}`) 닫히는 움직임만 없습니다.

```tsx
<Toast open={saved} status="success" message="저장했습니다." />
```

- 닫히는 동안에는 마지막으로 보이던 글과 내용이 그대로 남습니다. 닫으면서 `title` · `message`를 비워도 됩니다.
- 닫히는 동안에는 누르거나 포커스할 수 없고(`inert`), 모달은 닫는 즉시 포커스를 돌려줍니다. 사라지는 중에 다시 열면 안쪽 내용은 새로 시작합니다. 모달 안에서 띄운 다이얼로그 · 목록 · 달력은 모달과 함께 사라집니다.
- 코드로 Accordion을 펼치고 그 자리로 스크롤한다면, 다 펼쳐진 뒤(`transitionend`)에 스크롤하세요. 펼쳐지는 동안에는 높이가 모자라 덜 내려갑니다.
- 키보드 포커스 링, 입력 칸의 포커스 · 오류 테두리, 표 · 목록 · 달력 칸의 마우스 올림은 바로 바뀝니다.
- 사용자가 운영체제에서 '동작 줄이기'를 켜면 시간이 0이 됩니다. 앱에서 따로 처리하지 않아도 됩니다.
- 앱에서 시간을 바꾸려면 동작 줄이기 구역도 함께 적으세요. 빼면 동작 줄이기를 켠 사용자에게도 움직입니다. 닫힌 뒤 빠지는 때는 바꾼 시간을 따라갑니다.

```css
:root { --motion-duration-state: 150ms; }
@media (prefers-reduced-motion: reduce) {
  :root { --motion-duration-state: 0ms; }
}
```

- 화면을 자동으로 검사(스크린샷 · 색 비교)한다면 브라우저를 `prefers-reduced-motion: reduce`로 여세요. 움직이는 도중에 찍히지 않습니다.
- 규칙과 전체 토큰은 디자인 포털의 모션 문서(`<사이트>/v2/#motion`)에 있습니다.
