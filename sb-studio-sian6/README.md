# BSS SB Studio POC 시안 6 — 원본 · 빌드 도구

BSS SB Studio POC 시안 6을 만드는 원본과 도구다. 결과물은 아티팩트로 게시돼 있다.

- 게시본: https://claude.ai/artifact/Lid4qEwC4i9vkUWhqhggYz (v45, 2026-12-05)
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
| `ds/quick.sh` · `ds/srv.py` · `ds/_smoke.js` · `ds/regress.js` | 빠른 점검 · 회귀 점검 |
| `ds/t112.js` · `ds/t113.js` · `ds/_devgone.js` | DS 구조 대조 · 계산 스타일 대조 · 게시본에서 개발용 화면이 막혔는지 확인 |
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

## 게시

1. 같은 아티팩트 주소에 덮어 게시한다. 페이지는 `sian6/sbstudio-sian6.html`, 함께 올릴 파일은 `sian6/css/*.css` 5개(게시 경로 `css/…`)다.
2. 게시한 뒤 `bash ds/quick.sh pub 'v번호 메모'`를 돌린다. 바뀐 CSS 규칙을 `ds/css-log.txt`에 적고 비교 기준을 새로 맞춘다.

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
- `harvest/out/gen2.css`는 v45 생성본(v43 생성본에 Switch만 더해짐 · 다른 규칙은 그대로), `select-rows.json`은 v43 생성본이다. 포털이 바뀌어도 harvest를 다시 돌리기 전까지는 이 DS CSS를 쓴다. 토큰(`v2/tokens/ds/tokens.css`)과 아이콘은 빌드할 때마다 포털에서 바로 읽는다.
- Playwright는 Node가 찾는 첫 판을 쓴다. 저장소 루트에서 `npm install`을 해 판이 다른 Playwright가 생기면 브라우저를 못 찾을 수 있다.
