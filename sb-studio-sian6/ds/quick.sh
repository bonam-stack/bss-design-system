#!/bin/bash
# 단순 수정 흐름: 게시 빌드 1번 → 스타일가이드 CSS 5개 변경 추적 → 첫 화면 에러 수
#   bash ds/quick.sh            빌드 · CSS 비교(지난 게시본 ds/css-pub) · 에러 확인
#   bash ds/quick.sh pub 'v24 메모'  게시한 뒤: CSS 바뀐 규칙을 ds/css-log.txt에 적고 기준(ds/css-pub)을 새로 맞춤
#   시안 6 전용(시안 7은 README의 SIAN=7 빌드 · 점검)
cd "$(dirname "$0")/.." || exit 1
diffrules() { diff <(tr '}' '\n' < "ds/css-pub/$1.css") <(tr '}' '\n' < "sian6/css/$1.css") | grep '^[<>]' ; }
if [ "$1" = pub ]; then
  for f in fonts tokens components studio layout; do
    cmp -s "sian6/css/$f.css" "ds/css-pub/$f.css" && continue
    { echo "## $(date +%F) $2 · $f.css"; diffrules "$f" | sed 's/^>/+ /; s/^</- /' | cut -c1-300; } >> ds/css-log.txt
  done
  mkdir -p ds/css-pub; cp sian6/css/*.css ds/css-pub/; echo "CSS 기준 갱신"; exit 0
fi
t0=$(date +%s)
if [ -z "$SKIP_BUILD" ]; then
  (SIAN=6 OUTD=sian6 python3 ds/build.py && python3 ds/wrap.py sian6) > ds/_quick.log 2>&1 || { tail -15 ds/_quick.log; exit 1; }
fi
echo "빌드 $(( $(date +%s) - t0 ))초"
if [ ! -d ds/css-pub ]; then mkdir -p ds/css-pub && cp sian6/css/*.css ds/css-pub/ && echo "비교 기준(ds/css-pub)이 없어 이번 빌드를 기준으로 잡음"; fi
n=0
for f in fonts tokens components studio layout; do
  cmp -s "sian6/css/$f.css" "ds/css-pub/$f.css" && continue
  n=1; echo "스타일가이드 CSS 바뀜: $f.css (규칙 $(diffrules "$f" | wc -l)줄)"; diffrules "$f" | head -6 | cut -c1-160
done
[ $n = 0 ] && echo "스타일가이드 CSS 변경 없음"
node ds/_smoke.js
