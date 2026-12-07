# BSS SB Studio POC 시안 6 · 7 · 8 — 원본 · 빌드 도구

BSS SB Studio POC 시안 6과, 시안 6에서 포인트 색(보라)만 검정으로 바꾼 시안 7, 같은 방식으로 남색으로 바꾼 시안 8을 만드는 원본과 도구다. 결과물은 아티팩트로 게시돼 있다.

- 시안 6 게시본: https://claude.ai/artifact/Lid4qEwC4i9vkUWhqhggYz (v45, 2026-12-05). 시안 7 넷째 판에서 고친 것(창 버튼 · 대문 문구 · IA 메뉴 화면 등)은 같은 원본을 쓰므로 지금 원본으로 시안 6을 빌드하면 v45와 다르다. 시안 6은 요청이 있을 때만 다시 게시한다.
- 시안 7 게시본: https://claude.ai/artifact/3UXxJmaPQGqxudqYV4mLyG (2026-12-05 · 시안 6 v45 + 포인트 색 검정. 둘째 판부터 SB 시안 미리보기는 시안 6 색 그대로, 셋째 판부터 토스트 · 스낵바 바탕도 검정 톤. 넷째 판(게시 버전 5 · 2026-12-06): 창 닫기 X · 아래 버튼을 DS 종류별(Modal · SidePanel · Popover · 전체 화면 창)로 통일, '확인 필요' info 아이콘, 정보구조(IA) 메뉴 화면 전체 폭 · 메뉴 머리, 대문 제목 · 서브텍스트 문구. 다섯째 판(게시 버전 6 · 2026-12-06): small 칩(DS FilterChip small) 묶음의 칩 사이를 전부 4로 — 내 업무 진행 상태 · 캔버스 화면 미러/도형 · 포털 창 거름 칩 · 현업 확인 확인/의견. 여섯째 판(게시 버전 7 · 2026-12-06): 강조(highlight) Badge basic · Tag basic은 검정 대신 DS 원래 강조색(인디고 = 시안 6 값) — 뱃지 색 1안. 숫자 뱃지는 검정 그대로). 일곱째 판(게시 버전 8 · 2026-12-07 · 컨펌 페이지 댓글 · 채팅): 쉘 전체 바탕(`--s4-page`)을 무채 회색 gray-100(#E8ECEF)으로(시안 8은 DS 기본 t-gray-100 #EBEEF6 그대로), 화면 목록 확인 표 간격 20% 줄임 · 표 위 '+ 화면 추가' small(28), 새 SB 만들기 '버전업만 (n)' 모서리 네모(6 · 9-3에서 이 칩만 토큰 바꿔 끼움). 여덟째 판(게시 버전 9 · 2026-12-07 · 댓글 74c13938): SB 화면 머리 제목 끝 연필로 SB 이름 바로 고치기(DS TextField small + 취소 · 저장 small · Enter 저장 · Esc 취소 · 빈 이름 · 같은 이름 오류 · 왼쪽 업무 목록 이름도 함께 바뀌고 이 브라우저에 저장). 소유자 · 관리자만(자물쇠와 같은 권한). 동작 ds/patch6.py 20 · 배치 s6-layer s6-modal-css 10 · 점검 ds/_sbname.js. 같은 판에 12/07 채팅 '디스크립션 개요 부분의 bg빼죠': 디스크립션 맨 위 '개요' 줄 옅은 바탕을 빼 패널 바탕 그대로(s6-modal-css 11 · 올려도 바탕 없음 · 줄 사이 선 그대로). 아홉째 판(게시 버전 10 · 2026-12-07 · 채팅 '시안 78 거기에 맞게 플래그 컬러' · '블록과 화면명 고정인 애들은 구분' → 답 '편집해도 안 바뀌는 영역'): SB 화면 요소의 블록 ID 플래그를 키 컬러로(블록 지정 = 검정 채움 · 흰 글자, 임시 = 옅은 회색 · 검정 글자, 미지정 = 옅은 빨강 · 빨강 글자 — tokens 9-3), 카드 머리 화면 정보 표를 고정 영역으로 구분(카드 바탕 gray-80 띠 · 블록 영역 흰 바탕 + 위 경계선 · 표 아래 여백 12 — ds/sian78-layout.css 9-5, 빌드가 layout.css 끝에 붙임), 표 안 '케이스 지정' 글자도 키 컬러. SB 화면 카드는 다크에서도 밝은 바탕이라 라이트 · 다크 같은 색. 스크롤 동작은 그대로. 노드형(표가 카드 밖)은 그대로. 열째 판(게시 버전 11 · 2026-12-07 · 시안 B 댓글 '블록만 감싸주면'): 화면 정보 표 띠를 빼고 블록 ID 플래그가 붙은 요소만 옅은 회색 실선 테두리(미지정 점선 · 마우스 올림 한 단계 진하게 · 선택 · 변경 상태와 배지 연결영역 · 패턴 간격보기 · 조립 보기 · 플래그 숨김일 때는 안 그림). 열한째 판(게시 버전 12 · 시안 B 댓글 '화면 아이디는 bg 위에 바로 · 이렇게 그룹핑하면 안돼'): 화면 정보 표를 카드 밖 바탕 위로(카드 바탕 · 테두리 · 모서리를 화면 본문 .sc-main으로, 표는 DOM상 카드 안 그대로) — 둘 다 ds/sian78-layout.css 9-5. 이 두 판은 점검(same · regress)을 나중에 하기로 함(사용자 요청, 열째 판 same 7만 통과) 열두째 판(게시 버전 13 · 2026-12-07 댓글 86183b64): SB 화면 확대 → 에이전트 대화 칸 닫고 화면 전체(확대 끝내면 전에 열려 있던 대화 다시 엶), 확대 중 대화를 열면 대화 칸 앞까지 반 · 대화 칸 쪽 모서리 20 · 아래 20 띄움(ds/sian78.js · ds/sian78-layout.css), SB 화면 본문 모서리 8 → 12. 점검은 확대 동작(1600 · 1280 · 900, A · B)만 함 — same · regress는 미룸. 게시 버전 14(2026-12-07): 내용 그대로 · 목록 이름 'index' → 'BSS SB Studio POC · 시안 7'(사용자 요청). 감싼 페이지는 <title>을 못 읽어 파일 이름이 이름이 되므로 다시 올릴 때 Artifact title에 이 이름을 넣음. 게시 버전 15(2026-12-07 채팅 참고 이미지 '이정도의 뱃지 라벨 · 톤다운'): 스튜디오 상태 뱃지를 톤다운 라벨로 — 완료 · 독립 검수 충족 파랑, 진행 중 주황, 입력 전 회색, 확인 필요 노랑, 미달 빨강(초록 안 씀 · SB 칩 · SB 미리보기는 그대로). 토큰 9-1 · 9-2의 --sb-st-* · --badge-basic-*(시안 7 · 8 같음). 게시 버전 16(2026-12-07): 화면 정보 표 '제공 채널' 배지 초록 → 연보라(컨펌 페이지 댓글 4e4db765 '여기 연보라색으로' → '더 연하게' → '다른 상태 뱃지랑 어울리는 값') — DS Badge basic highlight(빌드 5단계) + 9-5에서 색만 --sb-st-purple-*(라이트 #F4F0FC · #5E3B9B, 다크 #2C2640 · #B9A3E8, SB 화면 카드 안은 늘 라이트 값). 게시 버전 17(2026-12-07): 모달 · 다이얼로그 아래 CTA 버튼 48(xlarge, 포털 Modal · Dialog 규격) → 40(large)(채팅 요청 '모달 내 cta 버튼 40px · 시안 7 · 8 둘 다', 빌드 6단계 · 창 아래 버튼만) · 업무 목록 '삭제'(삭제 모드)를 누르면 휴지통 줄이 든 접힌 업무 영역을 펼치고 '완료'에 다시 접음(컨펌 페이지 댓글 f807b183, ds/sian78.js) · 계정 정보 · 내 알림 · 자동 저장 창 윗선을 뒤 카드 윗선(머리 아래)에 맞춤(댓글 19a0d56b, 9-5). 게시 버전 18(2026-12-07): 배지 밖 상태 표시(진행 상태 머리 아이콘 · '확인 필요'/'오류' 글자 · 적용할 자료 '부족:'/'충족' 안내 · 업무 영역 확인 안내)를 스튜디오 상태 배지 색(--sb-st-*)에 맞춤(채팅 '전부 맞춰죠', 9-5). 진행 중 · 대기 · 단계 원(포털 DS Steps)은 그대로.
- 시안 8 게시본: https://claude.ai/artifact/1M1VhD5VJpABuJ5R4eDvam (첫 판 · 2026-12-06 · 시안 7 여섯째 판과 같은 원본 + 포인트 색 남색. 12/06 '시안 7/8 두 안 컨펌' 요청). 키 컬러는 시안 1 · 2 · 3 컨펌 페이지 시안 3(신규 스타일)의 남색 — 라이트 #232750 · 올림 #1A1D3F · 누름 #14172F. 다크는 시안 6 6번 구역과 같은 짜임(채움 #5560C0 · 글자 · 선용 --brand #626ECB). 시안 7과 다른 곳은 토스트 · 스낵바 바탕(DS 남색 그대로)과 다크 포인트 위 글자(흰색 그대로). 둘째 판(게시 버전 2 · 2026-12-07): 시안 7 일곱째 판과 같은 표 · 버튼 변경 + 머리 로고 마크 'SB'를 남색 포인트로(9-3 · 라이트 #232750 · 다크 #5560C0). 쉘 전체 바탕은 바꾸지 않음(#EBEEF6). 셋째 판(게시 버전 3 · 2026-12-07): 시안 7 여덟째 판과 같은 SB 이름 바꾸기 · 디스크립션 '개요' 줄 바탕 뺌. 넷째 판(게시 버전 4 · 2026-12-07): 시안 7 아홉째 판과 같은 블록 ID 플래그 · 고정 영역 구분, 키 컬러만 남색(플래그 채움 #232750 · 임시 navy-80 바탕 · 고정 영역 띠 navy-50 #EEF0F6 · '케이스 지정' 남색). 다섯째 판(게시 버전 5) · 여섯째 판(게시 버전 6) · 2026-12-07: 시안 7 열째 · 열한째 판과 같은 블록 테두리 · 화면 정보 표 바탕 위로 일곱째 판(게시 버전 7 · 2026-12-07): 시안 7 열두째 판과 같은 수정(확대 동작 · 모서리). 게시 버전 8(2026-12-07): 내용 그대로 · 이름 'index' → 'BSS SB Studio POC · 시안 8'(다시 올릴 때 title에 이 이름). 게시 버전 9(2026-12-07): 시안 7 게시 버전 15와 같은 상태 뱃지 톤다운 라벨. 게시 버전 10(2026-12-07): 시안 7 게시 버전 16과 같은 '제공 채널' 연보라 배지. 게시 버전 11(2026-12-07): 시안 7 게시 버전 17과 같은 모달 CTA 40 · 삭제 모드 아코디언 · 머리 창 윗선. 게시 버전 12(2026-12-07): 시안 7 게시 버전 18과 같은 배지 밖 상태 표시 색.
- 시안 7 · 8 컨펌 페이지: https://claude.ai/artifact/YcHFnx8fe11Jy21rmLxa7Q (2026-12-06 · 시안 1 · 2 · 3 컨펌 페이지와 같은 형식. 목록 + 두 안 사본 `s7.html` · `s8.html`, 주소 끝 `#p1`~`#p5`로 주요 화면 5종 자동 이동 · 왼쪽 아래 이동 막대). 만들기는 아래 '시안 7 · 8 컨펌 페이지'. 2026-12-07 게시 버전 2: 이름을 시안 A(7) · 시안 B(8)로(파일 이름 s7 · s8은 그대로), 게시 버전 3: 시안 7 일곱째 판 · 시안 8 둘째 판으로 다시 만듦 · 대표 이미지 다시 찍음, 게시 버전 4: 시안 7 여덟째 판 · 시안 8 셋째 판(SB 이름 바꾸기 · 개요 바탕 뺌)으로 다시 만듦 · 대표 이미지 다시 찍음(머리 연필 · 디스크립션 개요), 게시 버전 5: 시안 7 아홉째 판 · 시안 8 넷째 판(블록 ID 플래그 키 컬러 · 화면 정보 표 고정 영역 구분)으로 다시 만듦 · 대표 이미지 다시 찍음, 게시 버전 6 · 7: 시안 7 열째 · 열한째 판 · 시안 8 다섯째 · 여섯째 판으로 다시 만듦 · 대표 이미지 다시 찍음 게시 버전 8(2026-12-07): A · B 사본을 확대 동작 수정판으로 바꿈. 게시 버전 9(2026-12-07): A · B 사본을 상태 뱃지 톤다운 라벨판으로. 게시 버전 10(2026-12-07): A · B 사본을 '제공 채널' 연보라 배지판으로 · 대표 이미지 다시 찍음. 게시 버전 11(2026-12-07): A · B 사본을 모달 CTA 40 · 삭제 모드 아코디언 · 머리 창 윗선판으로 · 대표 이미지 다시 찍음. 게시 버전 12(2026-12-07): A · B 사본을 배지 밖 상태 표시 색 맞춤판으로 · 대표 이미지 다시 찍음.
- 이 폴더는 작업 브랜치(`claude/vibrant-mccarthy-ix5xtz`)에만 둔다. **main에 합치지 않는다.**
- 디자인 포털 빌드(v1 · v2)와 상관없다. 포털 빌드 · 타입 검사는 이 폴더를 읽지 않는다.
- 포털 v2 폴더(`../v2`)는 **읽기만** 한다(토큰 · 아이콘 · React 컴포넌트). 포털 파일은 고치지 않는다.

## 폴더

| 경로 | 내용 |
|---|---|
| `s5.html` | 시안 5 원본(빌드 시작점) |
| `s6-layer.html` | 시안 6에서 고친 CSS · 동작. 선택자 안 `§`는 빌드 때 우선순위를 올리는 꼬리(`:not(#_a)…:not(#_p)`)로 바뀐다 |
| `ds/build.py` | 빌드: `s5.html` → `convert.py`(DS 마크업) → `patch6.py` → `s6-layer.html` 덧입힘 → `css_iso.py`(시안 CSS가 DS 부품 안쪽에 닿지 않게 격리) → `split.py`(CSS 5개로 나눔) |
| `ds/sb-placement.css` | DS 부품 안쪽에 닿아야 하는 배치 규칙. 격리 밖이고, 빌드하면 `layout.css`가 된다 |
| `ds/dsm.py` · `ds/dsm.js` · `ds/dsup.js` | DS 마크업 도우미(파이썬 · 브라우저). 포털 React와 같은 구조를 낸다 |
| `ds/paths.py` · `harvest/v2dir.cjs` | 포털 v2 폴더 찾기 |
| `ds/wrap.py` | 게시 서비스와 같은 틀을 씌운 시험본(`sian6/wrapped/index.html`)을 만든다 |
| `ds/sian.py` | 어떤 시안을 빌드하나: env `SIAN`(6 · 7 · 8, 기본 6) · `OUTD`(기본 `sian<번호>`). `build.py` · `split.py` · `wrap.py`가 함께 읽는다 |
| `ds/sian7.py` · `ds/sian7-tokens.css` · `ds/sian8-tokens.css` | 시안 7 · 8(`sian7.py`가 `SIAN` 번호의 `sian<번호>-tokens.css`를 붙임): 시안 6 빌드 결과의 CSS에 색만 덮어씀. `tokens.css` 끝에 9번 구역(포인트 색 · 쉘 연보라 · 토스트 · 스낵바 바탕)을 붙이고, 포인트 바탕 위 흰 글자 · 아이콘 토큰을 바꾼다. SB 시안은 그대로 — SB 화면 카드(.screen) 안은 겹쳐 그리는 표시까지 시안 6 색이고, 카드 밖 SB 미리보기(`SB_PV`: UI 교체 후보 · 버튼 속성 · 노드형 화면 · 화면 정보 표)에는 시안 6 토큰 값을 다시 적는다(9-4) |
| `ds/quick.sh` · `ds/srv.py` · `ds/_smoke.js` · `ds/regress.js` | 빠른 점검 · 회귀 점검 |
| `ds/t112.js` · `ds/t113.js` · `ds/_devgone.js` | DS 구조 대조 · 계산 스타일 대조 · 게시본에서 개발용 화면이 막혔는지 확인 |
| `ds/_s7scan.js` | (env `S2=8`이면 시안 8) 시안 6 · 7 개발용 빌드의 같은 화면을 나란히 열어 글자 대비 · 아이콘 대비 · 남은 보라(SB 시안 범위 밖)를 비교 |
| `ds/_s7same.js` | (env `S2=8`이면 시안 8) 시안 6 · 7 개발용 빌드에서 SB 시안 범위(SB 화면 카드 + `SB_PV`)의 계산된 색이 하나하나 같은지 비교하고, SB 조각(블록 템플릿 클래스)이 범위 밖에 보이는 곳을 센다 |
| `confirm/` | 시안 7 · 8 컨펌 페이지: `mkcf.py`(사본 · CSS 모으기) · `index.html`(목록) · `cf-hash.js` · `cf-share.js` · `cf-style.css`(시안 1 · 2 · 3 컨펌 페이지의 공유 모드 스크립트) · `thumbs.js`(대표 이미지) · `cfshots.js`(화면 5종 점검) |
| `ds/css-log.txt` | 게시할 때마다 바뀐 CSS 규칙 기록 |
| `harvest/` | 포털 v2 React 컴포넌트를 상태별로 그려 DS CSS(`out/gen2.css`)를 만든다 |
| `package.json` | 이 폴더의 `.js`를 CommonJS로 돌리기 위한 것. 저장소 루트가 ES 모듈이라 지우면 점검 스크립트가 멈춘다 |

## 준비

- Python 3, Node 18 이상, Playwright와 Chromium. 클라우드 세션에는 이미 설치돼 있다.
- 포털 v2 폴더는 이 폴더에서 위로 올라가며 저장소의 `v2/`를 찾는다. 다른 곳에 있으면 `V2_DIR=/path/to/v2`로 알려 준다.

## 빌드 · 점검 (이 폴더에서)

```bash
python3 ds/build.py && python3 ds/wrap.py
```

결과: `sian6/sbstudio-sian6.html`, `sian6/css/{fonts,tokens,components,studio,layout}.css`, 시험본 `sian6/wrapped/index.html`.

```bash
python3 ds/srv.py bash ds/quick.sh
```

빌드, 지난 게시본 대비 CSS 변경 요약, 첫 화면 오류 수를 한 번에 본다. 비교 기준(`ds/css-pub/`)이 없으면 이번 빌드를 기준으로 잡는다.

```bash
python3 ds/srv.py node ds/regress.js
```

폭 1600 · 1280 · 1024 · 900 · 390 × 라이트 · 다크 회귀 점검이다. `node ds/regress.js 1600,390`처럼 폭을 고를 수 있다.

`ds/srv.py`는 이 폴더를 `127.0.0.1:8765`로 잠깐 열고, 뒤에 준 명령이 끝나면 닫는다.

### 시안 7

```bash
SIAN=7 python3 ds/build.py && python3 ds/wrap.py sian7
```

결과: `sian7/sbstudio-sian7.html`, `sian7/css/*.css`, 시험본 `sian7/wrapped/index.html`. 원본과 빌드 단계는 시안 6과 같고, 마지막(`split.py` 다음)에 `ds/sian7.py`가 CSS의 색만 덮어쓴다. 시안 6 폴더는 건드리지 않는다(폴더 이름의 번호와 `SIAN`이 다르면 빌드가 멈춘다).

```bash
SIAN=7 python3 ds/srv.py node ds/regress.js
```

시안 6 · 7 색 비교(시간이 걸린다. 1600 · 라이트 · 다크에 약 8분):

```bash
OUTD=sian6n python3 ds/build.py && python3 ds/wrap.py sian6n
```

```bash
SIAN=7 OUTD=sian7n python3 ds/build.py && python3 ds/wrap.py sian7n
```

```bash
python3 ds/srv.py node ds/_s7scan.js light,dark 1600
```

```bash
python3 ds/srv.py node ds/_s7same.js light,dark 1600
```

- 개발용 화면 목록(`#dev/번호`)은 `OUTD`가 기본값(`sian6` · `sian7`)일 때만 지운다. 개발용 빌드(`sian6n` · `sian7n`)에는 남아 있어 점검이 화면 115개를 차례로 연다. 목록에 없는 상태도 함께 연다: `bp`(UI 교체 창에서 '속성 ›' → 버튼 속성 창), `node`(노드형 SB 확인 시연 → 노드형 SB 화면), `_s7same.js`는 `area` · `blk` · `gap`(SB 화면 보기 설정의 배지 연결영역 · 패턴/컴포넌트 보기 · 패턴 간격보기를 차례로 켬)까지. 노드형 SB 화면을 연 뒤에는 일반 SB 화면으로 돌아가지 못해 `node`는 늘 맨 끝에 연다.
- `_s7scan.js` 결과: 시안 7에서 글자 대비가 3:1 아래로 떨어진 곳(시안 6은 3:1 이상), 아이콘 · 점이 바탕과 2:1 아래가 된 곳, SB 시안 범위 밖에 남은 보라. 비활성 버튼은 따로 센다.
- `_s7same.js` 결과: SB 시안 범위에서 색이 다른 곳(0이 정상)과 범위 밖 SB 조각 수(0이 정상. 0이 아니면 그 자리를 `ds/sian7.py`의 `SB_PV`에 더한다). `SB_PV`는 두 점검 도구가 그대로 읽는다.
- 디스크립션 칸(`#vw-b .vw-r`: 머리 · 'UI 변경' 줄 · 표 · 고른 줄 · 수정 칸)은 SB 시안이 아니라 도구 화면으로 본다 — 시안 7에서 고른 줄 바탕 · 수정 칸 테두리 · '개요' 줄 바탕이 검정 쪽(회색)이다. SB 화면 쪽 고른 요소 강조는 시안 6 그대로. 표까지 SB 시안으로 보려면 `SB_PV`에 `.desc`를 더한다(수정 칸의 저장 · 취소 단추도 같이 시안 6 색이 됨).
- 새로 생긴 화면이 '포인트 바탕 위 흰 글자'인데 바탕을 부모 규칙이 칠하면 자동으로 못 찾는다. 점검에 걸리면 `ds/sian7.py`의 `ON_BRAND` 목록에 더한다.

### 시안 8

```bash
SIAN=8 python3 ds/build.py && python3 ds/wrap.py sian8
```

```bash
SIAN=8 python3 ds/srv.py node ds/regress.js
```

결과: `sian8/sbstudio-sian8.html`, `sian8/css/*.css`, 시험본 `sian8/wrapped/index.html`. 시안 7과 같은 `ds/sian7.py`가 돌고 9번 구역만 `ds/sian8-tokens.css`를 붙인다(SB 시안 되돌림 · `SB_PV` · `ON_BRAND`도 같음). 색 비교는 개발용 빌드 `SIAN=8 OUTD=sian8n`을 만든 뒤 `S2=8`을 붙여 돌린다:

```bash
SIAN=8 OUTD=sian8n python3 ds/build.py && python3 ds/wrap.py sian8n
```

```bash
S2=8 python3 ds/srv.py node ds/_s7scan.js light,dark 1600
```

```bash
S2=8 python3 ds/srv.py node ds/_s7same.js light,dark 1600
```

- `_s7scan.js`는 `S2=8`일 때 '남은 보라'를 색상 240~300°만 센다(남색은 약 235°, 시안 6 보라는 243~251°). 첫 판 결과: 글자 · 그림 대비 나빠짐 0, 남은 보라는 일부러 둔 강조 뱃지 · 태그 인디고뿐. `_s7same.js`(S2=8): SB 시안 범위 색이 시안 6과 다른 곳 0 · 범위 밖 SB 조각 0. 회귀 점검 오류 0.

### 시안 7 · 8 컨펌 페이지

시안 7 · 8 게시용 빌드(`sian7/` · `sian8/`)를 만든 뒤:

```bash
python3 confirm/mkcf.py
```

```bash
cd confirm/out && python3 -m http.server 8767 --bind 127.0.0.1
```

다른 창에서(서버를 연 채):

```bash
node confirm/thumbs.js && node confirm/cfshots.js light && node confirm/cfshots.js dark
```

- 결과 `confirm/out/`: 목록 `index.html`, 사본 `s7.html` · `s8.html`(게시본 시안 HTML에 공유 모드 스크립트를 넣고 CSS 경로만 `css7/` · `css8/`로 바꿈), 공통 `css/fonts.css` · `css/components.css`(두 안이 바이트까지 같음), `css7/` · `css8/`의 `tokens` · `studio` · `layout`, 대표 이미지 `s7-2.jpg` · `s8-2.jpg`.
- 공유 모드(`cf-share.js`)는 시안 1 · 2 · 3 컨펌 페이지의 것을 그대로 쓰고 바꾼 곳은 `mkcf.py`의 `R1`뿐: 시안 이름 · 목록(`s7` · `s8`), 막지 않는 GNB 단추(계정 메뉴 `#acc64` — 다크 모드 켜기), 03 화면(진행 상태의 '8단계 산출물 출력'을 눌러 가운데 단계 상세를 엶 — 이 시안은 가운데 보드 탭이 숨어 있음), 자동 이동 뒤 포커스 풀기. 컨펌 사본에서만 'DS 미사용 표시'는 끄고 패널을 숨긴다(열 때마다 저장값을 지우므로 켜진 채 열리고, 이동 막대와 자리가 겹침).
- 게시: 페이지 `confirm/out/index.html`, 나머지는 `files`로 같은 경로에(`s7.html` · `s8.html` · `s7-2.jpg` · `s8-2.jpg` · `css/…` · `css7/…` · `css8/…`). 시안 7 · 8을 다시 게시하면 컨펌 페이지도 다시 만들어 함께 올린다.

## 게시

1. 같은 아티팩트 주소에 덮어 게시한다. 페이지는 `sian6/sbstudio-sian6.html`, 함께 올릴 파일은 `sian6/css/*.css` 5개(게시 경로 `css/…`)다.
2. 게시한 뒤 `bash ds/quick.sh pub 'v번호 메모'`를 돌린다. 바뀐 CSS 규칙을 `ds/css-log.txt`에 적고 비교 기준을 새로 맞춘다.
3. 시안 7 · 8은 각각 따로 된 아티팩트(위 주소)에 같은 방식으로 올린다(시안 8은 `sian8/…`). 페이지 `sian7/sbstudio-sian7.html`, 파일 `sian7/css/*.css` 5개. `quick.sh` · `css-log.txt`는 시안 6 기준이다.
   - 세 아티팩트(시안 6 · 7 · 8) 모두 다운로드 기능(`capabilities: downloads`)과 실행 판(contract 0.2.100)을 선언해 두었다. 다시 올릴 때 `capabilities`를 빼면 그대로 이어진다.
4. 시안 6을 고치면 시안 7 · 8도 다시 빌드해 함께 올린다(같은 원본이라 시안 7 · 8은 시안 6 고친 내용 + 색). 컨펌 페이지도 다시 만든다.
5. 12/07 표 간격(`s6-layer.html` 9번)과 '+ 화면 추가' small(`ds/dsup.js`)은 같은 원본이라 시안 6 다음 빌드에도 들어간다(시안 6 게시본 v45에는 없음). 쉘 바탕 · '버전업만' 모서리 · 시안 8 로고는 `ds/sian7-tokens.css` · `ds/sian8-tokens.css`(9번 구역)에만 있어 시안 6과 상관없다.
   - 시안 화면 CSS(`s6-layer.html` 등)는 DS 부품의 모양(모서리 · 색 · 크기)을 못 바꾼다(`ds/css_iso.py`가 막고, DS 토큰을 `:root` 밖에서 다시 선언하면 `ds/build.py`가 멈춤). DS 부품 하나만 모양을 바꿀 때는 9번 구역의 9-3(부분 범위)에 그 요소 선택자로 토큰을 바꿔 끼운다 — 9-4가 SB 미리보기 안에서는 시안 6 값으로 되돌리는 짝 규칙을 만든다.

## 포털이 바뀌었을 때 (DS CSS 다시 만들기)

`harvest/`에서 차례로 돌린다.

```bash
npm ci
node build.mjs entry.tsx out/ds.cjs cjs node
GN=DSB node build.mjs entry-b.tsx out/dsb.js iife browser
node selharv.cjs
node gen2.cjs
node verify.cjs
```

- `entry.tsx` · `entry-b.tsx`의 `'@v2/…'`는 포털 v2 폴더를 가리킨다.
- `selharv.cjs`는 정적 렌더로 안 나오는 Select 상태(올림 · 누름 · 방향키 · 스크롤바)를 브라우저에서 모은다(`out/select-rows.json`).
- `gen2.cjs`가 `out/gen2.css`를 만든다. `verify.cjs`는 React 렌더와 생성 CSS의 계산값을 비교한다(`ONLY=button-square,tabs-tab node verify.cjs`처럼 일부만 볼 수 있다. 이름 목록은 `out/gen2-meta.json`).
- 다 만든 뒤 위의 빌드 · 점검을 다시 돌린다.

## 게시본 재현 기준

- 포털 main `1708c83`(2026-12-05) 상태에서 이 폴더를 빌드한 결과는 게시본 v45로 올린 파일과 바이트까지 같다(HTML 1개 · CSS 5개). 게시 서비스는 HTML 앞에 기본 틀을, 끝에 닫는 태그(`</body></html>`, v45부터)를 붙여 저장한다 — `ds/wrap.py`의 시험본이 게시본 `index.html`과 바이트까지 같다. harvest를 다시 돌려 만든 `gen2.css`도 같다.
- 시안 7 게시본(여섯째 판 · 게시 버전 7)도 같은 상태에서 `SIAN=7`로 빌드한 결과와 바이트까지 같다(HTML 1개 · CSS 5개, 시험본 `sian7/wrapped/index.html` = 게시본 `index.html`). 시안 6과 다른 것은 `tokens.css` · `studio.css` · `layout.css`와 HTML 제목뿐이다.
- 시안 8 게시본(첫 판 · 게시 버전 1)도 같은 상태에서 `SIAN=8`로 빌드한 결과와 바이트까지 같다(HTML 1개 · CSS 5개). 시안 7과 다른 것은 `tokens.css`(9번 구역 · 9-4 되돌림 토큰 수)와 HTML 제목뿐이다(`studio.css` · `layout.css`는 시안 7과 같음).
- 위 v45 재현은 시안 7 넷째 판 앞 커밋 기준이다. 넷째 판 커밋부터 이 폴더의 시안 6 빌드는 v45와 다르다(창 버튼 · 대문 문구 · IA 메뉴 화면이 시안 7과 같이 바뀜).
- `harvest/out/gen2.css`는 v45 생성본(v43 생성본에 Switch만 더해짐 · 다른 규칙은 그대로), `select-rows.json`은 v43 생성본이다. 포털이 바뀌어도 harvest를 다시 돌리기 전까지는 이 DS CSS를 쓴다. 토큰(`v2/tokens/ds/tokens.css`)과 아이콘은 빌드할 때마다 포털에서 바로 읽는다.
- Playwright는 Node가 찾는 첫 판을 쓴다. 저장소 루트에서 `npm install`을 해 판이 다른 Playwright가 생기면 브라우저를 못 찾을 수 있다.
