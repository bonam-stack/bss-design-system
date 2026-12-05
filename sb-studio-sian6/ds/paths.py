# 경로: B = 시안 원본 폴더(이 ds/의 부모) · V2 = 디자인 포털 v2 폴더(토큰 · 아이콘 · 컴포넌트를 읽기만 함)
# V2 찾는 순서: 환경 변수 V2_DIR → 이 폴더에서 위로 올라가며 처음 만나는 v2/(저장소 안 <저장소>/sb-studio-sian6/ → <저장소>/v2)
#              → /home/user/bss-design-system/v2(클라우드 세션의 저장소 자리)
import os
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'


def _ups(d):
    d = os.path.abspath(d)
    while True:
        yield os.path.join(d, 'v2')
        p = os.path.dirname(d)
        if p == d:
            return
        d = p


def _v2():
    for c in (os.environ.get('V2_DIR'), *_ups(B), '/home/user/bss-design-system/v2'):
        if c and os.path.isfile(os.path.join(c, 'tokens', 'ds', 'tokens.css')):
            return os.path.normpath(c) + '/'
    raise SystemExit('디자인 포털 v2 폴더를 찾지 못함 — V2_DIR 환경 변수로 알려 주세요 (예: V2_DIR=/path/to/bss-design-system/v2)')


V2 = _v2()
