# python3 ds/wrap.py [OUTD] → 게시 서비스가 하듯 기본 틀을 앞에 붙인 시험본: <OUTD>/wrapped/index.html (+ css/)
# 게시본은 <!doctype html><html><head>…기본 스타일…</head><body> 뒤에 우리 문서가 통째로 붙음 → 우리 <head> 안 링크 · 스크립트가 <body> 안에 놓임
import os, sys, shutil
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
sys.path.insert(0, B + 'ds')
import sian  # ds/sian.py
OUTD = sys.argv[1] if len(sys.argv) > 1 else sian.OUTD
SKEL = ('<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover">'
        '<style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}'
        'html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}'
        'img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n')
# 게시본에서 가져온 틀과 같은지 확인(있으면)
ref = B + 'artifact-files/9fad5b09-5d07-430f-b6f8-e9a7e46d63d3/index.html'
if os.path.exists(ref):
    assert open(ref).read().startswith(SKEL), '게시본 기본 틀이 달라짐 — wrap.py의 SKEL 갱신 필요'
W = B + OUTD + '/wrapped/'
os.makedirs(W, exist_ok=True)
# v45(2026-12-05)부터 게시 서비스가 문서 끝에 닫는 태그를 붙여 저장함(화면 영향 없음 · 파서가 끝에서 어차피 닫음)
TAIL = '\n</body></html>'
open(W + 'index.html', 'w').write(SKEL + open(sian.page_in(B + OUTD)).read() + TAIL)
shutil.rmtree(W + 'css', ignore_errors=True); shutil.copytree(B + OUTD + '/css', W + 'css')
print('[wrap]', W + 'index.html')
