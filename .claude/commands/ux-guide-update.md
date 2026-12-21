---
description: UX 패턴 가이드 새 릴리스를 Chrome으로 읽어 v2 포털에 반영한다 (맥의 로컬 Claude용)
argument-hint: <릴리스 버전 이력 주소, 예: https://mocks.caumuse.kr/release/20261218/pages/version-history.html>
---

UX 패턴 가이드 새 릴리스를 v2 포털에 반영한다. 대상: $ARGUMENTS

이 작업은 Chrome 연결(`claude --chrome`)이 필요하다. 가이드 사이트는 로그인이 필요해서 사용자의 Chrome 로그인으로만 읽힌다. 로그인 화면이 나오면 사용자에게 Chrome에서 로그인해 달라고 하고 기다린다. 비밀번호를 묻거나 입력하지 않는다.

1. `git pull --rebase`로 작업 브랜치 최신을 받는다.
2. Chrome 새 탭에서 버전 이력 페이지를 열고, 맨 위 릴리스의 버전(예: 2.6) · 날짜(릴리스 폴더 이름, 예: 20261218) · 신규/업데이트 문서 목록(각 문서 링크의 `pages/<id>.html`)을 읽는다.
3. 같은 탭에서 JavaScript로 업데이트 파일 하나를 만들어 내려받는다. 문서마다 `fetch('/release/<날짜>/pages/<id>.html')` → `DOMParser`로 열어 본문 `.uxg-prose`를 찾고, `<section id="page-<id>"><div class="uxg-prose">…</div></section>`로 감싸 이어 붙인 뒤, Blob으로 `ux-guide-<날짜>-update.html`을 내려받게 한다. 글은 대화로 옮기지 않는다. `.uxg-prose`가 없는 문서가 있으면 멈추고 사용자에게 알린다.
4. 내려받은 파일을 `~/Downloads`에서 `v2/guides/ux-pattern/_inbox/`로 옮긴다. 이 폴더는 커밋되지 않는다.
5. `python3 v2/scripts/ux_guide_update.py v2/guides/ux-pattern/_inbox/ux-guide-<날짜>-update.html <날짜> <버전>`을 실행한다.
   - "자리를 정하지 않은 새 문서"로 멈추면, Chrome에서 가이드 왼쪽 메뉴를 보고 그 문서가 놓인 경로를 스크립트의 `PLACE`에 적은 뒤 다시 실행한다.
   - `structure_ux_guide.py` · `sync_component_policy.py`가 절 이름 때문에 실패하면, 새 문서의 절 이름에 맞춰 그 스크립트의 참조를 고친다.
6. `git diff --stat`로 바뀐 컴포넌트(`v2/components/*/guide.json`)를 보고, `v2/catalog/updates.json`의 그 코드 항목 note 끝에 ` · UX 패턴 가이드 v<버전>(<날짜>) 반영: …`을 덧붙이고 at을 오늘로 바꾼다. 기존 note는 지우지 않는다.
7. `npx tsc --noEmit -p .`와 `node v2/scripts/check/run.mjs --fast`를 돌린다.
8. 작업 브랜치에 커밋 · 푸시한다. main에는 올리지 않는다. 사용자에게 신규 · 업데이트 문서 수, 자리를 정한 새 문서, 바뀐 컴포넌트를 짧게 알린다.
