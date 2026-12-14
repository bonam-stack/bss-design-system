#!/bin/bash
# 맥에서 매일 아침 디자인 포털 v2를 자동으로 띄우게 등록한다 (launchd · 이 맥 사용자에게만).
#   등록: bash v2/scripts/mac/install-daily.sh          (기본 매일 9시 0분)
#         bash v2/scripts/mac/install-daily.sh 8 30     (매일 8시 30분)
#   끄기: bash v2/scripts/mac/install-daily.sh off
# 맥이 잠자기 중이면 깨어날 때 실행된다. 기록: ~/Library/Logs/bss-portal-v2.log
LABEL=com.bss.portal-v2.daily
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
REPO="$(cd "$(dirname "$0")/../../.." && pwd)"
RUN="$REPO/v2/scripts/mac/daily-dev.sh"
LOG="$HOME/Library/Logs/bss-portal-v2.log"

launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null
if [ "$1" = "off" ]; then
  rm -f "$PLIST"
  echo "매일 아침 자동 실행을 껐어요."
  exit 0
fi

HOUR=${1:-9}
MIN=${2:-0}
mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>$LABEL</string>
  <key>ProgramArguments</key>
  <array><string>/bin/bash</string><string>$RUN</string></array>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>$HOUR</integer><key>Minute</key><integer>$MIN</integer></dict>
  <key>AbandonProcessGroup</key><true/>
  <key>StandardOutPath</key><string>$LOG</string>
  <key>StandardErrorPath</key><string>$LOG</string>
</dict>
</plist>
PLIST

if launchctl bootstrap "gui/$(id -u)" "$PLIST"; then
  printf '등록했어요: 매일 %d시 %02d분에 최신 내용을 받고 포털 v2를 브라우저로 엽니다.\n' "$HOUR" "$MIN"
  echo "지금 바로 한 번 해 보려면: bash \"$RUN\""
else
  echo "!! 등록에 실패했어요. 위 오류 메시지를 확인해 주세요."
  exit 1
fi
