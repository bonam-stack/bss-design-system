# 어떤 시안을 빌드하나: env SIAN(기본 6) · OUTD(기본 sian<번호>)
#   6 = 시안 6(게시본 그대로)
#   7 = 시안 6 + 포인트 색 검정(ds/sian7.py · ds/sian7-tokens.css). 원본 · 빌드 단계는 시안 6과 같고 마지막에 색만 덮어씀
#   8 = 시안 7과 같은 방식 · 포인트 색만 남색(ds/sian7.py · ds/sian8-tokens.css — 12/06 시안 7 · 8 두 안 컨펌용)
import os, re, glob

SIAN = os.environ.get('SIAN', '6')
assert SIAN in ('6', '7', '8'), ('SIAN은 6 · 7 · 8', SIAN)
OUTD = os.environ.get('OUTD', 'sian' + SIAN)  # 점검이 돌고 있을 때 다른 폴더로(예: sian6n)
_m = re.match(r'sian(\d+)', OUTD)
assert not _m or _m.group(1) == SIAN, ('폴더 이름의 시안 번호와 SIAN이 다름(다른 시안 폴더를 덮어쓰지 않게)', OUTD, SIAN)
PAGE = 'sbstudio-sian%s.html' % SIAN


def page_in(folder):
    """빌드 폴더 안 한 파일 시안(sbstudio-sian*.html) — wrap.py처럼 폴더만 받는 도구용"""
    hits = glob.glob(os.path.join(folder, 'sbstudio-sian*.html'))
    assert len(hits) == 1, ('빌드 폴더에 시안 파일이 하나가 아님', folder, hits)
    return hits[0]
