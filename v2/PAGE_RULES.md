# 포털 페이지 제작 규칙

v2 디자인 포털에 페이지를 만들거나 고칠 때 지키는 틀이다. 페이지마다 따로 짜지 않고, 아래 틀을 코드가 대부분 대신 지킨다. 지켜지는지는 검사가 본다(§6).

참고한 공개 디자인 시스템: 당근 SEED Design(한 페이지에 Anatomy → Properties → Guidelines → 스펙), Material 3(Overview · Specs · Guidelines · Accessibility). 우리는 SEED처럼 한 페이지에 쭉 쓰고, AI와 SB Studio가 읽는 칸(핵심 요약 · Usage)을 더한다.

## 1. 공통 머리 (모든 페이지)

위에서 아래로 이 순서다. `Head`(v2/src/site/ui.tsx)가 그린다.

| 순서 | 칸 | 규칙 |
|---|---|---|
| 1 | 분류 줄 | **왼쪽 목록에서 이 페이지가 든 소제목 경로**. 소제목이 없으면 2뎁스 탭 이름. 페이지에 적지 않고 메뉴에서 만든다(`crumbOf` · `Crumb`, v2/src/site/nav.tsx). 클릭하는 현재 위치(브레드크럼)는 두지 않는다 |
| 2 | 제목 (h1) | 페이지에 **하나**. 이름은 **원본 그대로** 쓴다. Figma에서 온 영문 이름(Radio · table_basic …)은 절대 바꾸거나 번역하지 않는다 |
| 3 | 한 줄 설명 | 무엇인지 한 문장 (`lead`) |
| 4 | 정보 줄 | 있을 때만: 확인 표시(Figma · 가이드 · 게시 · 준비 중), 출처(`gd-source`), 버전. 설명 바로 아래. **블록 문서**(SB 블록 `sbp-` · DS라이브러리 블록 `b-` · 임시 블록 `tb-`)는 확인 표시를 Figma 원본 ↗ · UX 패턴 가이드(DS라이브러리 · 임시 블록은 + 게시 상태)만 두고, 그 아래 회색 정보 줄(`bk-facts`)에 칸마다 이름 · 값으로 레이어 ID · 디스크립션(AI 판단 · 추후 결정 수, 열기) · DS · UX 다른 점(SB 블록만, 충돌 · 확인 수, 보기) · DS에 없어 직접 그린 것(개수, 보기)을 둔다. 레이어 ID 칸은 자료가 없어도 늘 둔다. 값이 없으면 '없음'. **컴포넌트 문서**는 확인 표시 아래 같은 회색 정보 줄에 디스크립션 칸(AI 판단 · 추후 결정 수, 열기)만 둔다(레이어 ID는 블록에만). 디스크립션 원본은 `v2/catalog/ds-descriptions/c-<key>.json`(SB 블록 디스크립션과 같은 형식, 번호 1 = 컴포넌트 · 1-n = Anatomy 부품 순서, 제목의 영문 이름은 부품 이름 그대로) |
| 5 | 목차 | 오른쪽(좁은 화면은 머리 아래 접힘). 본문 h2 · h3에서 자동 |

맨 아래에는 업데이트 날짜와 이전 · 다음 문서가 자동으로 붙는다.

## 2. 페이지 종류

종류는 `pageKind(route)`(v2/src/site/nav.tsx) 한 곳에서 정하고, 본문 `<main class="content" data-kind="…">`에 붙는다. 새 페이지를 만들면 먼저 종류를 정한다.

| 종류 | `data-kind` | 해당 페이지 | 본문 틀 |
|---|---|---|---|
| 홈 | `home` | 개요 · 업데이트 | 자유 |
| 목록 | `list` | 디자인 토큰 · 컴포넌트 · 블록 · 아이콘 · 용어사전 · UX 패턴 가이드 개요 | §3-A |
| 항목 문서 | `item` | 컴포넌트(c-) · 블록(b-) · SB 블록(sbp-) · 컴포넌트 가이드 · Figma 비교 | §3-B |
| 기준 문서 | `doc` | 디자인 에셋 개요 · 컬러 · 여백 · 크기 · 모서리 · 선 두께 · 그림자 · 타이포그래피 · 모션 · 토큰 개발 가이드 · UX 패턴 가이드 문서(g-) · Figma 작성 기준 | §3-C |
| 도구 | `tool` | 매핑표 · Workboard · 역할별 작업 화면 | §3-D |
| 준비 중 | `pending` | 문구 · UI 규칙 · 디자인 검수 기준 | §3-E |

## 3. 종류별 본문 틀

### A. 목록
- 안내 한 단락 → 묶음별 카드나 표.
- 묶음 제목(h2) 옆에 개수. 섹션 번호는 붙이지 않는다.

### B. 항목 문서
순서가 고정이다. 없는 섹션은 빼고, 번호는 남은 것끼리 차례로 매긴다. 섹션 이름은 아래 영문 · 한글 그대로 쓴다.

| 섹션 | 번호 | 담는 것 |
|---|---|---|
| 미리보기 | 없음 | 상태 그림 · 직접 해보기 · 케이스 · 코드 |
| 핵심 요약 | 없음 | 무엇 · 쓸 때 · 꼭 지킬 기준 · 관련 항목. AI가 먼저 읽는 칸 (`section.ai-sum`). 미리보기 바로 아래, Anatomy 위에 둔다 |
| **Anatomy** | 01 | 구성 그림과 번호(1, 1-1 …) · 슬롯 · 구성표 |
| **Properties** | 02 | 속성 · 상태 · 변형 · 동작(조건 → 동작) |
| **Guidelines** | 03 | 사용 정책 · 권장 · 금지 · 규칙 → 고정 칸 **접근성**(`a11y`) → **비슷한 컴포넌트와 차이**(`compare`) |
| **개발 정보** | 04 | 코드 · Figma 정보 · 변형 표 · 연결된 토큰 · 스타일 · DS라이브러리 연결 · 사용 컴포넌트 (모두 h3 이하) |
| **Usage** | 05 | 이 항목을 쓰는 블록 · SB 블록 |

- 번호는 `<h2 className="sec-n">`이 CSS로 붙인다. 글에 `01`을 직접 쓰지 않는다.
- **SB 블록 문서의 소제목(h3)은 정해져 있다.** 아래 이름 · 차례 그대로 쓰고 없는 것은 뺀다(`v2/src/site/pages/SbPatternPage.tsx` PatternBody, 검사가 본다). DS라이브러리 블록(b-) 문서도 같은 이름을 쓴다(Figma 마스터가 있으면 02 › 속성 목록, 04 › Figma 정보).

  | 섹션 | 소제목(h3) 차례 |
  |---|---|
  | Anatomy | 구성표(디스크립션 번호 · 이름 원문, 번호를 누르면 그림 · 디스크립션의 그 번호) → 배치 → 구성 → 안에 넣는 SB 블록 |
  | Properties | 상태별 화면 → 동작 → 인터랙션 정책 → 필수값 설정 → 속성 목록(Figma 마스터 변형 · 속성 + 스펙의 …옵션) |
  | Guidelines | 사용 정책 → UX 패턴 가이드 → 사용 규칙 |
  | 개발 정보 | (첫 줄 block.json 받기) → Figma 정보 → DS라이브러리 연결 → DS에 없어 직접 그린 것 → DS · UX 패턴과 다른 점 |
  | Usage | 쓰는 SB 블록 |

- SB 블록 스펙 글은 고치지 않고 자리만 옮긴다(`v2/src/site/sbp/SpecNeat.tsx` groupOf · splitSec): 사용 상황 → 사용 정책, 슬롯 · 배치 · 위치 → 배치, 영역 구성 · 구조 → 구성, UI 패턴 → 안에 넣는 SB 블록, State · 케이스 · 예시 → 상태별 화면, 동작 → 동작, …옵션 → 속성 목록, UX 사용 규칙 → 사용 규칙(굵은 머리마다 나눔), 사용되는 UI Component · 아이콘 → DS라이브러리 연결. 한 섹션 안의 굵은 머리 덩어리(State 조합 · 화면 생성 케이스, 패턴을 사용하는 상황 안의 패턴 구조와 동작 · …구성)는 떼어 맞는 소제목으로 옮기고 원래 섹션 이름을 '…에서'로 단다. 마크업 지시(클래스 · 속성 나열)가 대부분인 줄만 '개발 참고'로 접고, 기획 글이 섞인 줄은 그대로 보인다. 원문의 '(컴포넌트 미정의)'는 회색 배지로 보인다.
- SB 블록 미리보기는 이미지(캡처)도 Figma 좌표 그림도 쓰지 않는다. Figma 소스의 구조 · 간격 · 토큰을 따라 DS라이브러리 컴포넌트로 조립하고(본보기 `layout_form_stack`), 상태별 케이스 · 번호(1 → 1-1 → 1-1-1) · 직접 해보기를 갖춘다. 그림의 번호는 디스크립션 번호와 1:1이다. Figma에 없는 상태는 캡션에 밝힌다. 레이어 ID(`#b-ps-…` PC · `#b-ms-…` 모바일 · `#TB-ps-…`)는 Figma Block List 표기 그대로 머리 정보 줄의 레이어 ID 칸에 둔다. 블록 이름이 이 규칙으로 정해지므로 바꾸거나 새로 짓지 않고, Figma에 없으면 비워 둔다. 따로 목록 메뉴를 만들지 않고 맞는 블록 문서에 넣는다.
- 미리보기 안에서 연 목록 · 달력 창은 잘리지 않아야 한다. 상태 그림 · 직접 해보기 틀은 넘친 창만큼 아래로 늘어나고(`SbPatternPage` fitLayers), 직접 해보기에서 눌러 여는 Select · DatePicker 창은 문서 맨 위층에 뜬다. previews · demos는 Select · DatePicker를 `../../../ds`가 아니라 `../pick`에서 가져온다(DS 컴포넌트 그대로, 띄우는 자리만 고름).
- 섹션 안 소제목(h3)은 자유(블록 문서는 위 표대로). 단 섹션(h2)은 위 다섯 개 말고 만들지 않는다.
- SB 블록이 DS라이브러리(컴포넌트 · 블록) · UX 패턴 가이드와 다른 곳은 `v2/catalog/sb-ds-check.json`에 적고, 화면은 머리 정보 줄의 DS · UX 다른 점 칸(충돌 · 확인 수 · 보기)과 04 개발 정보 › **DS · UX 패턴과 다른 점**(h3, 04 맨 끝)에 저절로 나온다. SB라이브러리는 기획자가 쓴 스펙이라 확인용으로 표시만 하고 SB 원문은 고치지 않는다. 인용은 원문 그대로 적는다(검사가 원문에 있는지 본다).
- SB 블록의 **인터랙션 정책** · **필수값 설정**(02 Properties, h3)은 SB 디스크립션의 `<인터랙션>` (조건) · (이벤트) · (액션) · (대상/값) 묶음과 '필수'가 든 줄을 그대로 나눠 보인다(`v2/src/site/sbp/blockjson.ts`, 글을 고치지 않음). 필수값 구분은 글자로 나눈다: 필수 · 선택('필수 조건으로 표시하지 않는다'처럼 필수를 부정하면 선택) · 규칙('… → 적용한다 / 적용하지 않는다' 같은 적용 조건) · 확정 필요((TBD)). **DS라이브러리 연결**(04 개발 정보, h3)은 바탕 DS와, 블록이 쓰는 DS 컴포넌트를 성격별로 묶은 한 표다: 컴포넌트 · 출처(스펙의 사용되는 UI Component · 블록 목록 · Figma 마스터) · Figma 컴포넌트 세트 키 · 스펙의 속성 조합에 맞는 변형 키(`v2/catalog/sb-keys.json` = v2 폴더에서 `node scripts/build_sb_keys.mjs`로 만듦, 손으로 고치지 않음, 맞는 변형이 없으면 'DS 변형 없음'). 표 아래에 사용되는 아이콘과 스펙 원문(사용되는 UI Component, 접힘)을 둔다. 04 개발 정보 첫 줄 **block.json 받기**가 레이어 ID · 마스터 · 컴포넌트 키 · 인터랙션 정책 · 필수값 설정을 한 파일로 내려 준다.
- SB 블록 미리보기에서 DS라이브러리에 없어 토큰으로 직접 그린 부분은 `v2/catalog/sb-ds-missing.json`에 적는다(블록마다 이름 · level `none` 컴포넌트 없음 | `shape` 이 모양 없음(near = 비슷한 컴포넌트) | `swap` 색 · 아이콘 대신 씀 · 그림 번호 · 설명). 화면은 머리 정보 줄의 DS에 없어 직접 그린 것 칸(개수 · 보기), 04 개발 정보 › **DS에 없어 직접 그린 것** 표(구분 · 이름 · 설명 · 비슷한 컴포넌트 · 그림 번호, 번호를 누르면 그림 · 디스크립션의 그 번호), 주황색 그림 번호 · 디스크립션 배지로 보인다. 매핑표 › DS에 없는 것 탭은 이름으로 묶어 모으므로 같은 부품은 이름을 똑같이 적는다. 단순 배치(여백 · 상자)는 적지 않는다. DS에 생기면 미리보기를 그 컴포넌트로 바꾸고 줄을 뺀다.

### C. 기준 문서
- 본문 h2마다 차례 번호가 **자동으로** 붙는다(`data-kind="doc"`). 원본 문서에 `## 1. 제목`처럼 손번호가 있으면 화면에서 뗀다(`unnum`, TokenDocs.tsx). DS 전달본 원본은 고치지 않는다.
- 끝에는 있으면 Do · Don't → 함께 보기.

### D. 도구
- 읽는 법 → 거르기 줄 → 표나 목록. 섹션 번호 없음.

### E. 준비 중
- 머리(확인 표시 "준비 중") + "채울 내용" 하나.

## 4. 이름과 글

- **원본 이름은 고치지 않는다:** Figma 컴포넌트 · 속성 · 선택지 이름, SB 블록 아이디(table_basic …), 레이어 ID(#b-ps-body …), UX 패턴 가이드 섹션 이름(Overview …)은 원본 그대로 둔다.
- 화면 문구는 한국어. 판정 코드(규칙 ID · 권장 · 금지 번호)는 보이게 둔다.
- 컴포넌트 · 블록을 추가하거나 내용을 고치면 `v2/catalog/updates.json`에 한 줄 더한다.

## 5. 컴포넌트 소스 스키마

컴포넌트 하나 = `v2/components/<key>/` 폴더의 세 파일. 모양은 JSON 스키마로 정해져 있다.

| 파일 | 스키마 | 누가 쓰나 | 핵심 |
|---|---|---|---|
| `component.json` | `v2/components/schema/component.schema.json` | Figma에서 다시 읽는다 (사람이 고치지 않음, 설명 `v2/components/SCHEMA.md`) | 가벼운 본문: schemaVersion 2 · key(폴더 이름과 같음) · name · figma(fileKey · nodeId · componentKey …) · props · variants(nodeId · key · props · size) · tokens · textStyles · otherStyles. AI · Studio가 읽는 파일 |
| `layers.json` | (합친 모양을 위 스키마로 검사) | Figma에서 다시 읽는다 | 변형별 Figma 레이어 원본 `{ key, layers: { nodeId: 레이어 } }`. 나누기 · 합치기는 `v2/scripts/lib/component-files.mjs` |
| `guide.json` | `v2/components/schema/guide.schema.json` | 가이드 원본에서 옮기고 사람이 다듬는다 | group(catalog meta.compGroups 중 하나) · overview · anatomy(parts 번호) · states · variants · spec · policy · notes · a11y · compare |

- 페이지 섹션과의 대응: anatomy → 01 Anatomy, states · variants → 02 Properties, overview · policy · notes · a11y · compare → 03 Guidelines, component.json → 04 개발 정보.
- 그 밖에 컴포넌트마다 있어야 하는 것: React 파일 `v2/src/ds/components/<Name>.tsx`(`<Name>.meta` 포함) · `v2/src/ds/index.ts` 내보내기 · `v2/catalog/catalog.json` 항목.

## 6. 검사

| 검사 | 보는 것 | 돌리는 법 |
|---|---|---|
| 소스 점검 | 두 JSON이 스키마에 맞는지 · key = 폴더 이름 · 묶음이 compGroups에 있는지 (+ 토큰 · 아이콘 · 속성) | `node v2/scripts/check/run.mjs --fast` |
| SB 블록 | `sb-ds-check.json`의 인용이 원문(SB 스펙 · 디스크립션 · DS 컴포넌트 · 블록 · UX 가이드)에 그대로 있는지(원문이 바뀌면 실패 → 그 블록을 다시 점검) · 레이어 ID가 Figma 규칙 모양(`#b-ps-` · `#b-ms-` · `#TB-ps-`)인지 · 겹치지 않는지 · 마스터 파일이 설정과 같은지 · `sb-keys.json`이 지금 원문으로 만든 것과 같은지 | `node v2/scripts/check/run.mjs --fast` |
| DS에 없어 직접 그린 것 | `sb-ds-missing.json`의 블록 · 번호 · near가 실제로 있는지 · 빠진 칸 | `node v2/scripts/check/run.mjs --fast` |
| 컴포넌트 디스크립션 | `catalog/ds-descriptions`에 모든 컴포넌트가 하나씩 있는지 · 번호가 1 → Anatomy 부품 순서(1-n)인지 · 제목의 영문 이름이 부품 이름 그대로인지 · `[@n]` 참조 · 섹션 태그 차례 · 숫자 값(px · ms · 헥스) 없음 | `node v2/scripts/check/run.mjs --fast` |
| 인터랙션 토큰 · 토큰 추적 | `tokens/interaction`의 원본 ↔ CSS가 같은지 · 이름 · 짝 · 동작 줄이기 · 컴포넌트가 `MOTION-` 규칙(검사가 확인하는 것)을 지키는지 · 모든 컴포넌트가 연결 현황에 있는지 · `catalog/token-usage.json`이 지금 코드와 같은지 | `node v2/scripts/check/run.mjs --fast` |
| 다크 모드 | 대표 쪽을 라이트 · 다크로 열어: 라이트에는 다크 규칙이 안 걸림 · 다크에서 포털 판이 어두움 · 미리보기 범위 안 색이 라이트와 같음 · 쪽마다 미리보기 안쪽 요소가 라이트 값을 받음 · 포털 화면에 밝은 면(허용 자리 밖)이 없음 · 글자 대비 3:1 이상 · 직접 해보기 목록이 라이트 층에 뜸 (§7) | `npm run check:v2` (배포 때 GitHub Actions가 돌림) |
| 화면 검사 | 제목 하나 · 분류 줄 · 항목 문서 섹션 순서와 번호 · 정해지지 않은 섹션 없음 · 기준 문서 손번호 없음 (주요 페이지 · 컴포넌트 · 블록 · SB 블록 전부) · 블록 문서 머리(확인 줄 Figma · UX 패턴 가이드 → 정보 줄 레이어 ID …) · SB 블록 소제목 이름과 차례 · 다른 점 · 직접 그린 것이 04 개발 정보 안 | `npm run check:v2` (배포 때 GitHub Actions가 돌림) |

검사 코드: `v2/scripts/check/source.mjs` · `schema.mjs` · `interaction.mjs` · `pages.mjs` · `dark.mjs` · `sbcheck.mjs` · `sbnods.mjs` · `dsdesc.mjs`.

## 7. 다크 모드 (포털 화면만)

- 스튜디오와 같은 방식이다: 계정(보기) 팝업 맨 아래 '다크 모드' 스위치 → `html[data-theme="dark"]` · 저장값 `localStorage 'sbstudio-theme'` · 기본 라이트(OS 설정은 따르지 않음). 다크 값은 `v2/src/site/styles/dark.css`(DS 토큰 = 스튜디오 다크 값, 포털 셸 = 스튜디오 셸 값)에만 둔다.
- 포털 화면 CSS는 색을 DS 의미 토큰(`--color-bg-…` · `--color-fg-…` · `--color-border-…`)이나 포털 변수(`--fg` · `--bg` · `--border` · `--shell-…`)로 쓴다. 원시 색(`--color-gray-600` …) · 헥스 · `#fff`를 쓰면 다크에서 밝은 채로 남는다.
- 컴포넌트 · 블록 미리보기와 견본은 다크가 없다(원소스 그대로). 새 미리보기 영역을 만들면 그 뿌리 클래스를 `v2/src/site/theme.ts`의 `LIGHT_SCOPE`에 넣는다(그 안은 DS 라이트 값을 다시 받는다). 미리보기 안에서 띄우는 팝업(목록 · 달력 · 모달)은 `portal={lightLayerHost()}`로 띄운다.
- 미리보기 칸이 스스로 바탕을 칠하지 않으면(표 칸 등) dark.css 4번에 흰 바탕을 더한다.
- 범위 안 요소를 겨냥한 다크 규칙의 `var()`는 라이트 값으로 풀린다. 범위 뿌리 둘레처럼 어두운 바닥에 그려지는 고리 · 선은 리터럴이나 dark.css의 다크 전용 변수(`--dk-…`)로 쓴다(예: 아이콘 타일 포커스 고리, 표 안 미리보기 칸 밑줄).
- dark.css 다크 블록(`:root[data-theme="dark"] { … }`)에 넣는 이름은 라이트 값(`tokens.css` · `site.css` · `portal.css`의 `:root`)이 있어야 미리보기 범위가 라이트로 되돌린다. 라이트 값이 없는 다크 전용 값은 `--dk-` 이름으로 쓴다. 다른 선택자에 둔 토큰 값은 미리보기 안으로 샌다.
- 다크 검사(§6)가 대표 쪽을 라이트 · 다크로 열어 본다. 새 미리보기 영역을 만들면 `v2/scripts/check/dark.mjs`의 ROUTES에 그 안쪽 요소를 더한다. 다크 블록 이름이 모두 미리보기에서 라이트로 다시 선언되는지도 같은 검사가 본다.
