"""시안 7 v117(12/10) — 게시본(빌드 결과 폴더)에 바로 얹는 고침. v116(sian7-v116.py) 다음에 씀.
쓰는 법: python3 ds/sian7-v117.py <빌드 폴더>   (index.html · css/layout.css · guide.html을 고쳐 씀, 바꿀 자리마다 한 번만 있는지 확인)
 채팅 캡처 'UI 교체 · 목록 표 — 이건 뜰 때 뒤에 애랑 겹치네'
 ① UI 교체 '최대 크기'가 예전 GNB 높이 기준(위 88 + 12 · 좌우 12)이라 뒤 세 패널(위 96 · 좌우 24) 윗부분과 모서리가 창 위로 삐져나옴
    → 최대 크기 = 전체 화면 모달 자리(M-02 ①: GNB 아래 · 좌우 · 아래 24 · 모서리 20, 휴대폰 폭 --s4-hd · 10 · 20)
 ② 떠 있는 창(UI 교체 · 디스크립션 · 입력 자료 · 상세 업무)을 머리로 끌어 위로 올리면 GNB를 덮던 것
    (끌기 위 끝이 예전 GNB 높이 44 · 48에 맞춰져 있었음) → 위 끝은 GNB 아래(패널 윗선)에서 멈춤
    (처음 뜰 때 · 모서리로 키울 때는 기존 CSS가 이미 GNB 아래로 막고 있어 그대로)
 ③ 공통 지침 M-06 · P-09에 같은 내용
"""
import os, sys

D = sys.argv[1] if len(sys.argv) > 1 else None
H = ''.join(f':not(#_{c})' for c in 'abcdefghijklmnop')
H4 = H * 4


def rd(p):
    return open(os.path.join(D, p), encoding='utf-8').read()


def wr(p, s):
    open(os.path.join(D, p), 'w', encoding='utf-8').write(s)


def rep(s, a, b, tag):
    n = s.count(a)
    assert n == 1, f'{tag}: {n}'
    return s.replace(a, b)


# ---------- ① ② CSS ----------
TOP = 'calc(var(--space-24) * 2 + var(--size-control-xlarge))'
MAXW = f'html body #swp.swp-pop.sw45-max{H4}'
CSS = f"""
/* v117(12/10 채팅 'UI 교체 뜰 때 뒤 패널과 겹침'): UI 교체 '최대 크기' = 전체 화면 모달 자리(M-02 ①) — 뒤 세 패널을 딱 덮음.
   떠 있을 때 자리 · 최대 높이는 기존 규칙(위 --s4-hd + 16 · 높이 100vh - --s4-hd - 32) 그대로 */
{MAXW} {{ top: {TOP} !important; left: var(--space-24) !important; right: var(--space-24) !important; bottom: var(--space-24) !important; width: auto !important; height: auto !important; min-width: 0 !important; min-height: 0 !important; max-width: none !important; max-height: none !important; border-radius: var(--s4-r-xl) !important; resize: none !important; }}
@media (max-width:767px) {{
  {MAXW} {{ top: var(--s4-hd) !important; left: var(--space-10) !important; right: var(--space-10) !important; bottom: var(--space-20) !important; }}
}}
"""

# ---------- ② JS: 위 끝 = GNB 아래 ----------
G = "typeof gnbB117==='function'?gnbB117():"
GNBFN = """<script id="v117-gnb">
/* v117: 떠 있는 창의 위 끝 = GNB 아래(패널 윗선). GNB(header.top)가 안 보이면(대문 등) 12 */
function gnbB117() { var h = document.querySelector('header.top'), r = h && h.getBoundingClientRect(); return r && r.height ? Math.round(r.bottom) : 12; }
</script>
"""
JS = [
    # UI 교체 머리 끌기
    ("y = Math.max(48, Math.min(innerHeight - 56, pos.y))",
     "y = Math.max(typeof gnbB117 === 'function' ? gnbB117() : 48, Math.min(innerHeight - 56, pos.y))",
     'swp-drag'),
    # 디스크립션 · 입력 자료 · 상세 업무 끌기
    ("p.y = Math.max(GNB + 4, Math.min(my, p.y))",
     "p.y = Math.max(typeof gnbB117 === 'function' ? gnbB117() : GNB + 4, Math.min(my, p.y))",
     'ds-float'),
    ('<script id="ds-float">', GNBFN + '<script id="ds-float">', 'gnbfn'),
]

# ---------- ③ 지침 ----------
GUIDE = [
    ('떠 있는 창(디스크립션 · UI 교체 · 입력 자료)은 화면을 덮지 않고 뒤 화면을 그대로 쓸 수 있습니다. 이런 창에는 딤을 두지 않습니다(딤을 두면 M-03 모달).</td>',
     '떠 있는 창(디스크립션 · UI 교체 · 입력 자료)은 화면을 덮지 않고 뒤 화면을 그대로 쓸 수 있습니다. 이런 창에는 딤을 두지 않습니다(딤을 두면 M-03 모달). UI 교체의 \'최대 크기\'는 전체 화면 모달(M-02 ①)과 같은 자리(GNB 아래 · 좌우 · 아래 24 · 모서리 20)로 커져 뒤 패널을 딱 덮습니다.</td>',
     'M-06'),
    ('<td class="src">12/10 채팅(전체 화면을 덮는 모달)</td><td><span class="st a">적용</span></td></tr>',
     '<td class="src">12/10 채팅(전체 화면을 덮는 모달 · UI 교체 최대 크기가 뒤 패널과 겹침)</td><td><span class="st a">적용</span></td></tr>',
     'M-06 src'),
    ('떠 있는 창(디스크립션 · 입력 자료 · 상세 업무)은 끌어서 옮길 수 있고, 아래 끝은 패널 아래 20 안쪽에서 멈춥니다.</td><td class="tok"><code>space-20</code></td>',
     '떠 있는 창(디스크립션 · 입력 자료 · 상세 업무)은 끌어서 옮길 수 있고, 아래 끝은 패널 아래 20 안쪽에서 멈춥니다. 위 끝은 GNB 아래(패널 윗선)에서 멈춥니다 — UI 교체 창도 같습니다.</td><td class="tok"><code>space-20</code> · 위 끝 = GNB 높이(96, 휴대폰 폭 88)</td>',
     'P-09'),
    ('<td class="src">32e11bcd · 12/09 채팅</td>',
     '<td class="src">32e11bcd · 12/09 채팅 · 12/10 채팅(UI 교체가 뜰 때 뒤와 겹침)</td>',
     'P-09 src'),
]


def patch_index(s):
    for a, b, t in JS:
        s = rep(s, a, b, t)
    return s


def patch_guide(s):
    for a, b, t in GUIDE:
        s = rep(s, a, b, t)
    return s


if __name__ == '__main__':
    wr('css/layout.css', rd('css/layout.css').rstrip('\n') + '\n' + CSS)
    wr('index.html', patch_index(rd('index.html')))
    wr('guide.html', patch_guide(rd('guide.html')))
    print('ok')
