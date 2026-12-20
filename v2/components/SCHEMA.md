# component.json 추출 규칙 (schemaVersion 2)

Figma 컴포넌트(세트)를 포털 데이터 `v2/components/<key>/component.json`으로 바꾸는 규칙이다.
규칙은 **`v2/src/site/figma-extract.js` 한 곳**에만 있고, 이 문서는 그 내용을 사람이 읽게 적은 것이다. 둘이 다르면 코드가 기준이다.

## 어디서 읽나

| 경로 | 누가 | 읽는 방법 |
|---|---|---|
| 포털 소스 변환 (DS 작업 › 소스 변환, 컴포넌트 페이지 › 편집 › Figma에서 다시 읽기) | DS 담당자 | 사이트가 Figma REST API를 바로 부른다 |
| 저장소 파일 쓰기 (`FIGMA_TOKEN=… node v2/scripts/figma-rest-extract.mjs <세트 id>[@<페이지 id>] …`) | 개발 | 포털과 같은 REST API · 같은 변환기로 `component.json` · `layers.json`을 바로 쓴다 |
| 개발 검증 (`v2/scripts/figma-plugin-extract.mjs`) | 개발 | 같은 변환기를 Figma 안에서 돌려 저장소 파일과 비교 (`compare-extract.mjs`) |

포털은 두 API를 부른다. 개인 토큰은 그 사람 브라우저에만 저장한다.

- `GET /v1/files/:file/nodes?ids=<세트 id>`: 노드 트리 · 컴포넌트 키 · 글자 스타일 (모든 플랜)
- `GET /v1/files/:file/variables/local`: 변수 이름 · 컬렉션 · 값 · 별칭 · 키 (**Enterprise 플랜**, 토큰에 `file_variables:read`)

노드 응답에는 변수가 **ID로만** 온다(`VariableID:7111:3`). 변수 API로 이름(`button/primary/color/bg/default`)을 얻고, 이름 규칙으로 우리 토큰(`--button-primary-color-bg-default`)에 잇는다.

## 두 파일로 나눠 둔다

| 파일 | 담는 것 | 누가 읽나 |
|---|---|---|
| `component.json` | 아래 표의 모든 필드. 단 `variants[]`에는 `layer`가 없다 (nodeId · key · props · size만) | AI · SB Studio · 포털 문서 (가벼움, 컴포넌트 하나 수십 KB) |
| `layers.json` | `{ key, layers: { <변형 nodeId>: 레이어 } }` — 변형별 Figma 레이어 원본 | Figma 원본 그리기 · Figma 비교 · 변환기 검사 (무거움) |

둘을 합치면(`variants[i].layer = layers[nodeId]`) 아래 표 그대로의 한 덩어리가 된다. 나누기 · 합치기는 `v2/scripts/lib/component-files.mjs`(`writeComponent` · `readComponent`) 하나로 하고, 포털은 `v2/src/site/data.ts`가 읽을 때 합친다. 스키마(`component.schema.json`)는 합친 모양을 검사한다.

## 파일 구조 (합친 모양)

| 필드 | 내용 | Figma에서 |
|---|---|---|
| `schemaVersion` | 2 | |
| `key` | `text-field` | 세트 이름에서 `❖ ` 떼고 낱말 사이를 `-`로, 소문자 |
| `name` | `TextField` | 세트 이름에서 `❖ ` 뗌 |
| `description` | 설명 | 세트 디스크립션 |
| `figma` | `fileKey · nodeId · url · page · type · componentKey · extractedAt` | 세트 키 = `componentKey` |
| `props[]` | `name · figmaName · type · default · options? · preferredValues?` | 속성 정의. `name`은 `figmaName`에서 `#id`를 뗀 것 (`showLabel#123:4` → `showLabel`). `type`: boolean · text · variant · instance · slot |
| `variants[]` | `nodeId · key · props · size · layer` | 세트 안 변형마다. `props`는 변형 이름 `a=b, c=d`를 나눈 것 |
| `tokens[]` | `figma · css · collection · type · value · alias? · key?` | 레이어가 쓰는 변수 전부 (이름순). `value`는 별칭을 끝까지 따라간 값 |
| `textStyles[]` | `name · type · key · remote` | 글자 레이어가 쓰는 텍스트 스타일 (이름순) |
| `otherStyles[]` | 같은 꼴 | 그 밖의 스타일 (채움 · 효과 …) |

### 레이어 (`layer`)

| 필드 | 규칙 |
|---|---|
| `id · name · type` | Figma 그대로. 인스턴스 안 레이어는 `I<인스턴스>;<원본 레이어>` |
| `visible` | 숨김일 때만 `false` |
| `size` | `[너비, 높이]`, 소수 둘째 자리 |
| `position · constraints` | 부모에 가로 · 세로 오토 레이아웃이 없거나(그리드 오토 레이아웃은 없는 것으로 본다) 절대 위치일 때만. 부모 기준 `[x, y]`, 제약은 `MIN · MAX · CENTER · STRETCH · SCALE` |
| `layout` | 오토 레이아웃일 때 `{ mode, wrap?, gap, padding: [위, 오른쪽, 아래, 왼쪽], align: [주축, 교차축] }` |
| `sizing` | `[가로, 세로]` = `FIXED · HUG · FILL` |
| `minMaxWidth · minMaxHeight` | 최소 · 최대 크기가 있을 때 |
| `radius` | 숫자, 모서리마다 다르면 `[좌상, 우상, 우하, 좌하]` |
| `fills · strokes` | `{ type, color: #RRGGBB(AA), variable?, visible? }`. 선은 `strokeWeight`(변마다 다르면 배열) · `strokeAlign` · `dash?` |
| `effects · opacity · clips` | 그림자 · 흐림, 불투명도(1 미만), 내용 자르기 |
| `text · styles.text` | 글자 레이어: 글 · 글꼴 · 굵기 · 크기 · 줄 높이 · 자간(px) · 정렬 · 자동 크기 · 대소문자 · 밑줄 · 말줄임, 텍스트 스타일 이름 |
| `main` | 인스턴스의 원본 `{ id, name, key, set? }` |
| `propRefs` | 이 레이어에 걸린 속성 (`visible` ← `showLabel#…`, `characters` ← `label#…`, `mainComponent` ← 아이콘 교체) |
| `variables` | 크기 · 여백 · 모서리 · 선 두께 · 글자 등에 걸린 변수 이름 (`paddingLeft`, `itemSpacing`, `fontSize[0]` …) |
| `children` | 자식. **숨긴 레이어의 자식도 담는다** (켜면 바로 그릴 수 있게) |

### 이름 규칙

- **변수 → CSS 토큰:** `/`는 `-`로, 대문자 앞에 `-`를 넣고 모두 소문자로 쓴다.
  - 예: `button/iconOnly/medium/icon/size` → `--button-icon-only-medium-icon-size`
  - 이 이름의 값은 토큰 전달본 `v2/tokens/ds/tokens.css`에 있다.
- **세트 이름 → key:** `❖ Radio Group` · `RadioGroup` → `radio-group`

## 다시 읽을 때 비교 (초안의 "바뀐 점")

| 바뀐 것 | 버전 |
|---|---|
| 속성 삭제 · 선택지 삭제 · 기본값 변경 · 변형 수 줄어듦 | MAJOR (이미 만든 SB 재검수) |
| 속성 추가 · 선택지 추가 · 변형 수 늘어남 | MINOR |
| 설명 수정 | PATCH |
| 모양(레이어)이 바뀐 변형 수 · 토큰 연결 추가 · 삭제 | 바뀐 점 줄에 함께 적음 |
| 이름을 모르는 변수 (다른 파일의 변수) | "토큰 연결 확인 필요"로 알림 |

## 저장

- 초안과 게시본의 전체 데이터(레이어 포함, 수 MB)는 브라우저 IndexedDB(`bss-ds-v2.big`)에 둔다.
- 포털 상태(localStorage)에는 그 키(`fullRef`)만 남긴다.
- 게시하면 컴포넌트 페이지와 Figma 비교 화면이 그 데이터로 그려진다.
- 저장소 파일로 옮길 때는 같은 형식이라 그대로 `component.json`에 쓰면 된다.

## 검증

- **저장소 데이터와 맞춰 보기:** `node v2/scripts/figma-plugin-extract.mjs hash <세트 id> …`의 출력을 Figma 플러그인 콘솔에서 돌린다. 결과를 파일로 저장한 뒤 `node v2/scripts/compare-extract.mjs <결과>`로 비교한다.
- **2026-11-30 결과:** Button · Checkbox · Radio · RadioGroup · Divider · TextField · TextArea · PasswordField · HelperText 9개에서 변형 · 속성 · 토큰 · 글자 스타일이 같았다. 다른 곳은 아래뿐이었다.
  - HelperText 아이콘 위치: 저장소 쪽이 틀려서 고쳤다.
  - RadioGroup 슬롯 속성의 `preferredValues`: 변환기에 더했다.
- **2026-12-01:** Steps · Pagination · Toolbar · Callout · Toast · Snackbar(BSS DS Library v2.0.1)를 같은 변환기로 추출했다.
  - Steps · Pagination · Toolbar · Snackbar는 세트가 아닌 **단일 컴포넌트**(`figma.type: COMPONENT`)다. 변형은 컴포넌트 자신 하나(`props: {}`)이고, 속성 정의는 컴포넌트에서 읽는다(플러그인 shim · 추출 검사가 이 경우를 처리한다).
  - 플러그인 결과는 한 번에 48KB까지라, 결과를 압축해 받아 풀었다.
