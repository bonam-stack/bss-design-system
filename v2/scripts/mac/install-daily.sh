#!/bin/bash
# 맥에서 디자인 포털 v2를 자동으로 띄우고 최신으로 유지하게 등록한다 (launchd · 이 맥 사용자에게만).
#  - 매일 아침 정한 시각: 최신 받기 → 개발 서버 켜기 → 브라우저 열기 (daily-dev.sh)
#  - 1분마다: 화면 서버가 꺼져 있으면 다시 켜기 · 지금 브랜치에 새로 올라온 변경 받기 → 켜 둔 화면에 바로 반영 (sync.sh)
#   등록: bash v2/scripts/mac/install-daily.sh          (기본 매일 8시 30분)
#         bash v2/scripts/mac/install-daily.sh 9 0      (매일 9시 0분)
#   끄기: bash v2/scripts/mac/install-daily.sh off
# 받는 브랜치는 이 폴더에서 지금 고른 브랜치다 (git checkout <브랜치>로 바꾼다).
# 맥이 잠자기 중이면 깨어날 때 실행된다. 기록: ~/Library/Logs/bss-portal-v2.log
REPO="$(cd "$(dirname "$0")/../../.." && pwd)"
DIR="$REPO/v2/scripts/mac"
LOG="$HOME/Library/Logs/bss-portal-v2.log"
AGENTS="$HOME/Library/LaunchAgents"
DAILY=com.bss.portal-v2.daily
SYNC=com.bss.portal-v2.sync

for L in $DAILY $SYNC; do launchctl bootout "gui/$(id -u)/$L" 2>/dev/null; done
if [ "$1" = "off" ]; then
  rm -f "$AGENTS/$DAILY.plist" "$AGENTS/$SYNC.plist"
  echo "자동 실행(매일 아침 · 1분마다 받기)을 껐어요."
  exit 0
fi

HOUR=${1:-8}
MIN=${2:-30}
mkdir -p "$AGENTS" "$HOME/Library/Logs"

# $1 = 이름, $2 = 스크립트, $3 = 언제 (plist 조각)
write() {
  cat > "$AGENTS/$1.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$1</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$2</string></array>
  $3
  <key>AbandonProcessGroup</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
PLIST
}
write $DAILY "$DIR/daily-dev.sh" "<key>StartCalendarInterval</key><dict><key>Hour</key><integer>$HOUR</integer><key>Minute</key><integer>$MIN</integer></dict>"
write $SYNC "$DIR/sync.sh" "<key>StartInterval</key><integer>60</integer>"

ok=1
for L in $DAILY $SYNC; do launchctl bootstrap "gui/$(id -u)" "$AGENTS/$L.plist" || ok=0; done
if [ $ok = 1 ]; then
  printf '등록했어요.\n- 매일 %d시 %02d분: 최신 받기 → 포털 v2 켜기 → 브라우저 열기\n- 1분마다: 화면 서버가 꺼져 있으면 다시 켜기 · 새로 올라온 변경 받기 (켜 둔 화면에 바로 반영)\n' "$HOUR" "$MIN"
  echo "- 받는 브랜치: $(git -C "$REPO" rev-parse --abbrev-ref HEAD)"
  echo "지금 바로 켜려면: bash \"$DIR/daily-dev.sh\""
else
  echo "!! 등록에 실패했어요. 위 오류 메시지를 확인해 주세요."
  exit 1
fi
