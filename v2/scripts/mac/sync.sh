#!/bin/bash
# 1분마다 자동 실행 (install-daily.sh가 등록): 화면 서버가 꺼져 있으면 다시 켜고, 지금 브랜치에 새로 올라온 변경을 받는다.
# 켜 둔 개발 서버(npm run dev:v2)가 바뀐 파일을 바로 다시 그리므로, 올라오고 1분 안에 화면이 바뀐다.
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.volta/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
REPO="$(cd "$(dirname "$0")/../../.." && pwd)"
PORT=5173
LOG="$HOME/Library/Logs/bss-portal-v2.log"
cd "$REPO" || exit 1
# 화면 서버(http://localhost:5173/)가 꺼져 있으면(맥 재시작 · 잠자기 · 터미널 닫힘) 다시 켠다. 브라우저는 열지 않는다.
# 아침 스크립트(daily-dev.sh)가 서버를 새로 켜는 중이면(표시 파일이 3분 안) 건너뛴다. --force는 daily-dev.sh 설명 참고.
LOCK="$HOME/Library/Caches/bss-portal-v2.starting"
if ! lsof -ti tcp:$PORT -sTCP:LISTEN >/dev/null 2>&1 && [ -z "$(find "$LOCK" -mmin -3 2>/dev/null)" ]; then
  echo "$(date '+%m-%d %H:%M') 화면 서버가 꺼져 있어 다시 켬: http://localhost:$PORT/"
  nohup npm run dev:v2 -- --port $PORT --strictPort --force >> "$LOG" 2>&1 &
fi
git fetch -q origin 2>/dev/null || exit 0
UP=$(git rev-parse -q --verify '@{u}') || exit 0
[ "$(git rev-parse HEAD)" = "$UP" ] && exit 0
BEFORE=$(git rev-parse HEAD)
git checkout -- package-lock.json 2>/dev/null
if ! git merge -q --ff-only '@{u}'; then
  echo "$(date '+%m-%d %H:%M') !! 받기 실패: 이 폴더에서 직접 고친 파일이 있으면 멈춥니다 (git status로 확인)"
  exit 0
fi
echo "$(date '+%m-%d %H:%M') 받음: $(git log --oneline -1)"
# 패키지 목록이 바뀌었으면 맞춘다 (개발 서버 설정이 바뀐 경우만 서버를 다시 켜야 함)
if git diff --name-only "$BEFORE" HEAD | grep -qE '^package(-lock)?\.json$'; then npm install --no-audit --no-fund; fi
