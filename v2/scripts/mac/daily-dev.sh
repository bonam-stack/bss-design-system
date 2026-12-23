#!/bin/bash
# 맥 매일 아침 자동 실행 (install-daily.sh가 등록): 지금 브랜치의 최신 받기 → 패키지 맞추기 → v2 개발 서버 켜기 → 브라우저 열기
# 받는 브랜치 = 이 폴더에서 지금 고른 브랜치 (작업 확인용이면 작업 브랜치, 배포본이면 main)
# 손으로 바로 해 보려면: bash v2/scripts/mac/daily-dev.sh
export PATH="/usr/local/bin:/opt/homebrew/bin:$HOME/.volta/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
REPO="$(cd "$(dirname "$0")/../../.." && pwd)"
PORT=5173
URL="http://localhost:$PORT/"
LOG="$HOME/Library/Logs/bss-portal-v2.log"
cd "$REPO" || exit 1
echo "=== $(date '+%Y-%m-%d %H:%M') 시작 ($REPO)"

# npm install이 고쳐 둔 package-lock.json 때문에 받기가 멈추지 않게 되돌린 뒤 받는다
git checkout -- package-lock.json 2>/dev/null
git pull --ff-only || echo "!! git pull 실패: 이 폴더에서 직접 고친 파일이 있으면 받기가 멈춥니다 (git status로 확인)"
npm install --no-audit --no-fund

# 어제 켜 둔 서버가 있으면 끄고 새로 켠다. 켜는 동안에는 1분 받기(sync.sh)가 서버를 하나 더 켜지 않게 표시해 둔다.
# 끌 때는 5173을 '여는' 서버만 고른다 (LISTEN 없이 고르면 5173에 붙어 있는 브라우저까지 꺼진다).
# --force: 패키지 미리 묶음(node_modules/.vite)을 새로 만든다. 묶음이 꼬이면 화면이 하얗게 나온다(Outdated Optimize Dep).
LOCK="$HOME/Library/Caches/bss-portal-v2.starting"
mkdir -p "$(dirname "$LOCK")" && touch "$LOCK"
PIDS=$(lsof -ti tcp:$PORT -sTCP:LISTEN)
[ -n "$PIDS" ] && kill $PIDS && sleep 1
nohup npm run dev:v2 -- --port $PORT --strictPort --force >> "$LOG" 2>&1 &

# 서버가 뜰 때까지 기다렸다가 브라우저로 연다
for i in $(seq 1 60); do curl -s -o /dev/null "$URL" && break; sleep 1; done
rm -f "$LOCK"
open "$URL"
echo "=== 열었어요: $URL"
