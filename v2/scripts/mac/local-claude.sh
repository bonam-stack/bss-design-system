#!/bin/bash
# 맥에서 Claude Code(로컬)를 작업용 복사본에서 Chrome 연결로 켠다.
# 로그인이 필요한 사이트(예: mocks.caumuse.kr UX 패턴 가이드)는 평소 쓰는 Chrome의 로그인으로 읽는다.
#  - 처음 한 번: 작업용 복사본을 따로 만든다 (기본 ~/bss-claude-local). 1분마다 받는 보기용 폴더(이 스크립트가 있는 폴더)는 그대로 둔다.
#  - 매번: 작업 브랜치 최신 받기 → claude --chrome
#  - 로컬 Claude와 클라우드 Claude는 같은 작업 브랜치에 커밋 · 푸시해서 서로의 작업을 받는다 (규칙은 CLAUDE.md "작업 방식").
# 실행: bash v2/scripts/mac/local-claude.sh               (기본 폴더 ~/bss-claude-local)
#       bash v2/scripts/mac/local-claude.sh ~/work/bss    (폴더 지정)
export PATH="$HOME/.local/bin:/usr/local/bin:/opt/homebrew/bin:$HOME/.volta/bin:/usr/bin:/bin:/usr/sbin:/sbin:$PATH"
SRC="$(cd "$(dirname "$0")/../../.." && pwd)"
DEST="${1:-$HOME/bss-claude-local}"
BRANCH="claude/optimistic-planck-j1dehr"

command -v git >/dev/null || { echo "!! git이 없어요."; exit 1; }
command -v claude >/dev/null || { echo "!! claude 명령이 없어요. 먼저 설치하세요: curl -fsSL https://claude.ai/install.sh | bash"; exit 1; }

if [ ! -d "$DEST/.git" ]; then
  URL=$(git -C "$SRC" remote get-url origin) || { echo "!! $SRC 의 원격 주소를 읽지 못했어요."; exit 1; }
  echo "작업용 복사본을 만들어요: $DEST"
  # 보기용 폴더에서 복사하면 빠르다. 그 뒤 원격을 GitHub로 바꾼다
  git clone -q "$SRC" "$DEST" || exit 1
  git -C "$DEST" remote set-url origin "$URL"
  git -C "$DEST" fetch -q origin "$BRANCH" || { echo "!! 작업 브랜치를 받지 못했어요."; exit 1; }
  git -C "$DEST" checkout -q -B "$BRANCH" "origin/$BRANCH"
  git -C "$DEST" branch -q --set-upstream-to="origin/$BRANCH"
  if command -v npm >/dev/null; then (cd "$DEST" && npm install --no-audit --no-fund); else echo "!! npm이 없어 패키지 설치를 건너뛰었어요 (검사 · 개발 서버에 필요)."; fi
fi

cd "$DEST" || exit 1
mkdir -p v2/guides/ux-pattern/_inbox
[ "$(git rev-parse --abbrev-ref HEAD)" != "$BRANCH" ] && git checkout -q "$BRANCH"
git checkout -- package-lock.json 2>/dev/null
git pull -q --rebase --autostash origin "$BRANCH" || echo "!! 최신 받기 실패: 이 폴더에서 git status로 확인하세요."
echo "Claude Code를 Chrome 연결로 켜요 ($DEST · $BRANCH)"
exec claude --chrome
