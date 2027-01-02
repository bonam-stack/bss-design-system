# 작업 기준

- **포털은 v2만 고친다.** 작업 폴더는 `v2/`다 (`v2/src`, `v2/catalog`, `v2/components`, `v2/guides`, `v2/tokens`, `v2/icons`, `v2/patterns`, `v2/scripts`).
- 저장소 루트의 `src/` · `catalog/` · `components/` · `guides/` · `tokens/` · `icons/` · `patterns/`는 **v1이며 고치지 않는다** (배포 주소 `<사이트>/`에 그대로 남겨 둔다).
- v2 주소: `<사이트>/v2/` · 로컬 `npm run dev:v2` · 빌드 `npm run build`(v1 · v2 함께, 결과 `dist/` · `dist/v2/`).
- v2는 BSS SB Studio의 1뎁스 메뉴 "디자인 포털"이다. 위쪽 머리 = Studio 1뎁스(스토리보드 · 업무자료 · 게시판 · 디자인 포털 · 공통 관리 — SB Studio 시안 7 GNB, 디자인 포털 말고는 POC 밖), 그 아래 줄 = 포털 2뎁스 탭, 왼쪽 목록 = 고른 탭의 3뎁스 → 문서. 본문에 현재 위치(브레드크럼)는 두지 않는다.
- v2 2뎁스 메뉴(BSS DS 포털 사이트맵 기준): DS라이브러리(토큰 · 스타일 · 아이콘 · 컴포넌트 · 블록 · 레이아웃) · SB라이브러리(블록 · 임시 블록) · 거버넌스(UX 패턴 가이드: 개요 · 시작 · 화면 구조 · 화면 가이드 · 컴포넌트 공통 · 작성 · 용어 / UI 가이드라인: UI 규칙 · 디자인 검수 기준 · Figma 작성 기준) · Workboard. 컴포넌트 문서 섹션은 01 Anatomy · 02 Properties · 03 Guidelines · 04 개발 정보 · 05 Usage 순서(없는 섹션은 생략, 번호는 차례로).
- v2에는 UX 쪽 거버넌스(규칙 · 검증 규칙 · 슬롯 · 연동 규격 · 운영 절차)와 레이아웃 · 조립 구조 화면이 없다. 그 주소는 홈으로 보내고 링크는 글자만 남긴다. 데이터는 `v2/catalog` · `v2/guides`에 그대로 있다. UX 패턴 가이드 문서(#ux-guide · #g-… · #glossary)는 사이트맵대로 거버넌스 › UX 패턴 가이드에 있고, 컴포넌트 · 블록(모듈) 가이드는 그 컴포넌트 · 블록 문서 안에 있다. 가이드 컴포넌트 장 문서 중 딸린 컴포넌트가 없는 것(형식 입력 · 리스트 등 여러 컴포넌트에 같이 쓰는 가이드)은 거버넌스 › UX 패턴 가이드 › 컴포넌트 공통에 둔다.
- 화면 문구는 한국어. 판정 코드(규칙 ID · 검증 규칙 코드 · 가이드 권장 · 금지 번호)는 v1 · v2 모두 화면에 보인다(규칙 표 · 검증 규칙 · 컴포넌트 정책 · 가이드 Do · Don't · 핵심 요약).
- 판정 코드를 다시 보이게 한 것처럼 사용자가 v1을 지목해 요청하면 v1도 고친다.
- v2 컴포넌트 코드(`v2/src/ds`)는 색 · 치수 · 글자를 `tok('토큰-이름')`, 상태가 있는 속성은 `tokState('토큰-앞부분', 상태)`(상태 토큰이 없으면 -default)로만 쓴다. 헥스 색 · px 값을 적지 않는다. 글자는 글자 스타일 토큰(`textStyle('label-15-400')` · `font()`)으로만 쓰고 글꼴 이름 · `fontFamily`를 직접 적지 않는다(부모 글자를 그대로 쓰는 리셋만 `font: 'inherit'`). 글자가 보이는 모든 요소가 Pretendard로 그려져야 하며, 쓰는 쪽 앱 글꼴을 따라가면 안 된다(소스 검사 · 동작 검사가 잡는다). 토큰 값은 DS 전달본 `v2/tokens/ds/tokens.css`가 정하며 전달본은 고치지 않는다.
- v2에서 컴포넌트 · 블록을 추가하거나 내용을 고치면 `v2/catalog/updates.json`에 한 줄 더한다(code · flag `new`|`updated` · at 날짜 · note). 왼쪽 메뉴와 제목 옆에 at부터 `days`일 동안 표시된다(지금 1일).
- SB라이브러리의 블록 미리보기는 이미지도 Figma 좌표 그림도 쓰지 않는다. Figma 소스(마스터의 레이어 구조 · 간격 · 토큰)를 읽어 `v2/src/site/sbp/previews`(상태 그림 · 번호)와 `demos`(직접 해보기)에 DS라이브러리 컴포넌트(`v2/src/ds`)로 조립한다. 본보기는 `layout_form_stack`. 마스터 노드 · 레이어 ID · 들어갈 블록(`on`)은 `v2/catalog/sb-masters.config.json`에 적고 v2 폴더에서 `SB_LAYERS=<임시 폴더> node scripts/build_sb_masters.mjs [이름…]`으로 `catalog/sb-masters/*.json`(손으로 고치지 않음)과 레이어 값(커밋하지 않음)을 받는다. Block List에서 새로 나온 기능 블록의 스펙은 `v2/catalog/sb-blocks-figma.json`, 디스크립션은 `v2/catalog/sb-descriptions/figma-*.json`에 있다. DS라이브러리 블록(b-) 문서는 같은 SB 블록의 미리보기를 보인다(`sbp/data.ts` DS_PREVIEW).
- SB 블록의 레이어 ID는 Figma BSS Block List에 적힌 그대로 쓴다: `#b-ps-…`(PC 블록) · `#b-ms-…`(모바일 블록) · `#TB-ps-…`. 블록 목록 줄의 제목 글과 ID(레이어 · 컴포넌트에 붙은 ID)가 다르면 목록 글이 아니라 ID를 따르고, ID가 여럿이면 사용자에게 묻는다(01-02 사용자 '목록 말고 id기준으로' — 페이지 CTA `#b-ps-PageCTA`, 캔버스 컨트롤 바 `#TB-ps-canvasControlBar`). 블록 이름이 이 규칙으로 정해지므로 바꾸거나 새로 짓지 않고(대소문자 · 표기 그대로), Figma에 ID가 없는 블록은 비워 둔다. `sb-masters.config.json`의 `layer`에 적으며 검사가 모양을 확인한다.
- v2 페이지를 만들거나 고칠 때는 `v2/PAGE_RULES.md`(포털 페이지 제작 규칙)를 따른다: 공통 머리(분류 줄은 메뉴에서 자동 · 제목 하나 · 원본 영문 이름은 고치지 않음), 페이지 종류(`pageKind`)별 본문 틀, 컴포넌트 소스 스키마(`v2/components/schema/`). 검사가 어긋남을 잡는다.
- v2 React 컴포넌트는 `@bss/ds` 묶음으로도 나간다(`v2/package`, `npm run build:ds` → `dist/v2/ds/bss-ds.tgz`, 사용법 `v2/package/README.md`). 컴포넌트는 `export const X = ds<요소, XProps>(function X({…}, ref) {…})`로 만들어 ref를 rest 받는 요소에 걸고, 사용자 핸들러는 덮지 않고 함께 부른다. 팝업은 `parts/Layer`(portal · 포커스 가두기 · 복귀)를 쓴다. 동작 검사 `v2/scripts/check/behavior.mjs`가 이를 확인한다.

# 작업 방식 (클라우드 Claude · 맥의 로컬 Claude 공통)

- 답은 한국어로 하고, 시간은 KST(UTC+9)로 적는다.
- 작업 브랜치는 `claude/optimistic-planck-j1dehr` 하나다. 시작할 때 `git pull --rebase`로 최신을 받고, 고칠 때마다 바로 커밋 · 푸시한다. 맥의 보기용 폴더가 1분마다 이 브랜치를 받아 화면에 반영한다(`v2/scripts/mac/sync.sh`).
- 사용자가 보는 로컬 화면은 맥의 `http://localhost:5173/` **하나**다(보기용 폴더 · 작업 브랜치를 1분마다 받음). 두 Claude 모두 고치면 바로 커밋 · 푸시해야 이 화면에 나온다. 로컬 Claude는 작업 폴더(`~/bss-claude-local`)에서 개발 서버(5199 등)를 따로 켜지 않는다 — 화면이 둘이 되면 사용자가 서로 다른 내용을 보게 된다(12-22 '로컬이 두개 · 계속 꼬인다'). 화면 확인을 안내할 때는 5173으로 적는다.
- main(배포)에는 사용자가 "배포해"라고 하거나 승인했을 때만 올린다: `git fetch origin main && git merge-base --is-ancestor origin/main HEAD && git push origin HEAD:main`.
- 로컬 검사는 `npx tsc --noEmit -p .`, `node v2/scripts/check/run.mjs --fast`, 고친 곳에 맞는 개별 검사만 돌린다. 전체 검사는 main CI가 한다.
- 화면을 모바일용으로 바꾸지 않는다. GNB의 계정 자리는 역할 표시("보기") 그대로 둔다. Figma에서 온 영문 이름은 고치지 않는다.
- 임시 스크립트 · 스크린샷은 커밋하지 않고, 저장소 파일에 prettier를 돌리지 않는다. 비밀번호 · 토큰은 묻지도 저장하지도 않는다.
- 로그인이 필요한 사이트(예: mocks.caumuse.kr의 UX 패턴 가이드)는 클라우드에서 읽을 수 없다. 맥의 로컬 Claude가 Chrome 연결로 읽는다(`bash v2/scripts/mac/local-claude.sh`로 켬, 가이드 새 릴리스 반영은 `/ux-guide-update`). 받은 원본은 `v2/guides/ux-pattern/_inbox/`(커밋 안 됨)에 두고, 반영 결과만 커밋한다.
- 두 Claude가 같은 일을 함께 받는다(아티팩트 댓글 · 브랜치 변경). 겹치지 않게: 손대기 전에 `git pull --rebase`, 아티팩트는 다시 읽고 댓글 스레드에 다른 Claude 답이 이미 있으면 그 일은 하지 않는다. 아티팩트 게시가 "더 새 버전이 있다"로 거절되면 그 새 버전을 읽고 이미 된 일은 빼고 남은 것만 더한다. 한 일은 스레드나 커밋 메시지에 남겨 다른 쪽이 알 수 있게 한다.
