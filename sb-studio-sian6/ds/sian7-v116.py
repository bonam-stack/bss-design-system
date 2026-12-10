"""시안 7 v116(12/10) — 게시본(빌드 결과 폴더)에 바로 얹는 고침.
쓰는 법: python3 ds/sian7-v116.py <빌드 폴더>   (index.html · css/layout.css · guide.html을 고쳐 씀, 바꿀 자리마다 한 번만 있는지 확인)
 ① 채팅 '풀팝업 위치 너무 화면을 다 가려서 GNB 아래로 · 규칙도 같이' — 전체 화면 모달을 GNB 아래 작업 영역(세 패널 자리)으로, 지침 M-02 · M-03 · P-06 고침
 ② 채팅 캡처(전체 화면 캔버스 떠 있는 막대 · 탭 줄 아이콘이 따로 놂) — 화면에 고정한 단추가 배치 · 배율이 바뀐 뒤 제자리로 돌아오게
 ③ 같은 캡처(업무 목록 위 회색 글 상자) — 'DS 미사용 표시'를 꺼도 브라우저 툴팁이 뜨던 것: 켰을 때만 툴팁
"""
import os, re, sys

D = sys.argv[1]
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


# ---------- ① CSS ----------
FULL = f'html body :is(.pt7:not(.lg55), #shell > #mk-ia, #cv.cv, #pv-ov.pv-ov, #mk-guide){H4}, html body #shell.shell > section#viewer.viewer.max{H4}'
HALF = f'html body #shell.shell:not(.mk-cx) > section#viewer.viewer.max{H4}'
CSS = f'''
/* ===== v116(12/10) 채팅 '이거 풀팝업 위치 너무 화면을 다 가려서 GNB 아래로 해죠. 그게 맞는 거 같아' · '규칙도 같이 바꿔야 해' — 지침 M-02 ① · M-03 · M-04 · P-06 =====
   전체 화면 모달(①: GNB 메뉴 화면 · 정보구조(IA) · 승격 요청 · HTML 목업 · SB 캔버스 · 이전 버전 화면 · SB 화면 확대 · 공통 지침)이 v113부터 GNB까지 화면 전체(0부터 · 모서리 0)를 덮었음
   → GNB 아래 작업 영역(세 패널 자리)을 덮는 판: 위 = GNB 높이(24 + 48 + 24 = 96, 셸 안팎 --s4-hd 값이 달라 식을 바로 씀), 좌우 · 아래 = 패널 바깥 여백 24, 모서리 --s4-r-xl(P-01과 같음). 휴대폰 폭은 패널처럼 위 --s4-hd · 좌우 10 · 아래 20.
   아래 왼쪽 'DS 미사용 표시' 검수 막대는 시안 확인용이라 모든 판 위(M-03) — 공통 지침 판(8501)보다 위로
   GNB는 판 위에 그대로 남아 누름(메뉴 드롭다운 · 검색 · 알림 · 계정). 대화 모달(②)과 휴대폰 서랍의 딤은 그대로 GNB까지(M-03). 확대 중 대화를 열면 판 오른쪽 끝 = 대화 칸 앞 24(--mk-cw) */
{FULL} {{ top: calc(var(--space-24) * 2 + var(--size-control-xlarge)) !important; left: var(--space-24) !important; right: var(--space-24) !important; bottom: var(--space-24) !important; width: auto !important; height: auto !important; border-radius: var(--s4-r-xl) !important; overflow: hidden !important; }}
{HALF} {{ right: var(--mk-cw) !important; }}
html body .vw-dim{H4} {{ top: calc(var(--space-24) * 2 + var(--size-control-xlarge)) !important; }}
html body #s4-nods-lg{H4} {{ z-index: 8502 !important; }}
@media (max-width: 767px) {{
  {FULL}, {HALF} {{ top: var(--s4-hd) !important; left: var(--space-10) !important; right: var(--space-10) !important; bottom: var(--space-20) !important; }}
  html body .vw-dim{H4} {{ top: var(--s4-hd) !important; }}
}}
'''

# ---------- ② 떠 있는 막대 단추(ds/sian78.js 막대 IIFE와 같은 고침) ----------
BAR = [
    ("let pinned = new Set(), q = 0, noFit = '', memo = null;",
     "let pinned = new Set(), q = 0, noFit = '', memo = null, pairs = [], wd = '';"),
    ("    memo = null;\n    pinned.forEach(unpin); pinned = new Set();",
     "    memo = null; pairs = [];\n    pinned.forEach(unpin); pinned = new Set();"),
    ("    slots.forEach(([e, s], i) => { if (Math.round(R2[i].left) !== Math.round(R1[i].left) || Math.round(R2[i].top) !== Math.round(R1[i].top)) pin(e, R2[i], cls(s)); });\n    SZ = null;",
     "    slots.forEach(([e, s], i) => { if (Math.round(R2[i].left) !== Math.round(R1[i].left) || Math.round(R2[i].top) !== Math.round(R1[i].top)) pin(e, R2[i], cls(s)); });\n"
     "    /* v116 채팅 캡처('에러 났네': 막대 알약은 비고 단추 글자는 알약 위 오른쪽에, 탭 줄 아이콘은 아래로 내려와 화면 정보 칸 머리와 겹침):\n"
     "       칸 자리(화면상 좌표)를 그대로 left · top(px)에 쓰면 화면 배율(zoom 등)이 걸린 곳에서는 배율만큼 어긋남(1.16배: 칸 348 ↔ 단추 404)\n"
     "       → 붙인 뒤 단추 실제 자리를 다시 재서 칸과 1px 넘게 다르면 그 차이를 배율(화면상 폭 ÷ 레이아웃 폭)로 나눠 옮김. 한꺼번에 읽고 씀 */\n"
     "    const R3 = slots.map(([e, s]) => [s.getBoundingClientRect(), e.getBoundingClientRect(), e.offsetWidth]);\n"
     "    slots.forEach(([e], i) => { const [t, a, w] = R3[i], dx = t.left - a.left, dy = t.top - a.top; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;\n"
     "      const k = w && a.width ? a.width / w : 1; setI(e, 'left', Math.round((parseFloat(e.style.left) || 0) + dx / k) + 'px'); setI(e, 'top', Math.round((parseFloat(e.style.top) || 0) + dy / k) + 'px'); });\n"
     "    pairs = slots.slice(); wd = '';\n"
     "    SZ = null;"),
    ("  function later() { if (!q) q = requestAnimationFrame(lay); }\n  new MutationObserver(later)",
     "  function later() { if (!q) q = requestAnimationFrame(lay); }\n"
     "  /* v116: 바뀜 감시 · 창 크기 · 판 크기 알림 없이 칸이 움직이면(글꼴 늦게 옴 · 배율 · 스크롤 등) 붙인 단추가 옛 자리에 남았음\n"
     "     → 0.7초마다 붙인 단추와 칸 자리를 비교해 2px 넘게 다르면 다시 잼. 다시 재도 같은 어긋남이면 되풀이하지 않음 */\n"
     "  setInterval(() => {\n"
     "    if (document.hidden || q || !pairs.length) return;\n"
     "    let bad = '';\n"
     "    for (const [e, s] of pairs) { if (!e.isConnected || !s.isConnected) { bad = 'x'; break; } const a = e.getBoundingClientRect(), t = s.getBoundingClientRect(); if (Math.abs(a.left - t.left) >= 2 || Math.abs(a.top - t.top) >= 2) bad += Math.round(t.left) + ',' + Math.round(t.top) + ';'; }\n"
     "    if (!bad) { wd = ''; return; }\n"
     "    if (bad !== wd) { wd = bad; later(); }\n"
     "  }, 700);\n"
     "  new MutationObserver(later)"),
]
# ---------- ③ DS 미사용 툴팁은 켰을 때만 ----------
TIP = [
    ("  function mark() {\n    [['none', NONE], ['todo', TODO]].forEach(function (g) {",
     "  function mark() {\n    var ON = on(); /* v116: 툴팁은 'DS 미사용 표시'를 켰을 때만(꺼도 GNB · 새 SB 만들기 창 등에 회색 툴팁이 떴음). 우리가 단 툴팁만 data-nods-t로 표시해 끌 때 지움 */\n    [['none', NONE], ['todo', TODO]].forEach(function (g) {"),
    ("if (el.getAttribute('data-nods') !== g[0]) { el.setAttribute('data-nods', g[0]); if (!el.title) el.title = 'DS 미사용 · ' + r[1] + ' · ' + r[2]; }",
     "if (el.getAttribute('data-nods') !== g[0]) el.setAttribute('data-nods', g[0]);\n"
     "          if (ON) { if (!el.title) { el.title = 'DS 미사용 · ' + r[1] + ' · ' + r[2]; el.setAttribute('data-nods-t', ''); } }\n"
     "          else if (el.hasAttribute('data-nods-t')) { el.removeAttribute('title'); el.removeAttribute('data-nods-t'); }"),
    ("function paint() { var o = on(); document.documentElement.classList.toggle('s4-nods-on', o); t.textContent = o ? '끄기' : '켜기'; }",
     "function paint() { var o = on(); document.documentElement.classList.toggle('s4-nods-on', o); t.textContent = o ? '끄기' : '켜기'; mark(); }"),
]
# ---------- ① 검수 막대('DS 미사용 표시')는 판 위: 창 쌓기(lift)가 공통 지침 판을 막대보다 위(8501)로 올리던 것 → 막대를 쌓기 계산에서 뺌 ----------
LIFT = [
    ("  var SKIP = '#sb-tooltip, [role=\"tooltip\"], .sb-snack, #toast, #mk-dv-btn';",
     "  var SKIP = '#sb-tooltip, [role=\"tooltip\"], .sb-snack, #toast, #mk-dv-btn, #s4-nods-lg'; /* v116: 검수 막대는 판 위(M-03) — 쌓기 계산에서 뺌 */"),
]
# ---------- ① 판 겹침: GNB가 눌리게 되어, 공통 지침 · 정보구조(IA) 판이 열린 채 다른 판이 열리면 그 판을 닫음 ----------
GNBJS = r"""
<script id="v116-full">
/* v116(12/10) 전체 화면 모달(①)이 GNB 아래로 내려와 GNB · 계정 메뉴 · 알림을 누를 수 있게 됨.
   공통 지침(쌓임 8501)이나 정보구조(IA, 1010)가 열린 채 다른 ① 화면(업무자료 · 게시판 · 내 정보 · 공통 관리 · SB 캔버스 · 확대 · 정보구조)이 새로 열리면
   새 화면이 그 판 밑에 깔렸음 → 새 ① 화면이 열리면 공통 지침 · 정보구조 판을 닫음(같은 판을 다시 여는 것은 제외) */
(function () {
  var W = '.pt7:not(.lg55), #mk-gs, #mk-ia, #cv, #pv-ov', q = 0, base = null;
  function shown(e) { return e && !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'; }
  function list() { var a = [].slice.call(document.querySelectorAll(W)).filter(shown), v = document.getElementById('viewer'); if (v && v.classList.contains('max')) a.push(v); return a; }
  function chk() {
    q = 0;
    var g = document.getElementById('mk-guide'), ia = document.getElementById('mk-ia'), gOn = shown(g), iaOn = shown(ia);
    if (!gOn && !iaOn) { base = null; return; }
    var now = list(); if (gOn) now.push(g);
    if (!base) { base = now; return; }
    var fresh = now.filter(function (e) { return base.indexOf(e) < 0; }); base = now;
    if (!fresh.length) return;
    if (gOn && fresh.indexOf(g) < 0) { var x = g.querySelector('[data-act="guide-close"]'); if (x) x.click(); }
    if (iaOn && fresh.some(function (e) { return e !== ia && e !== g; }) && typeof window.mkIaClose === 'function') window.mkIaClose();
    base = null;
  }
  new MutationObserver(function () { if (!q) q = requestAnimationFrame(chk); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden', 'class'] });
})();
</script>
"""
# ---------- ① 지침(guide.html) ----------
GUIDE = [
    ("<b>① 전체 화면 모달</b>: 따로 일하는 화면. 화면 전체를 덮고 모서리 0 — GNB 메뉴 화면(정보구조(IA) · 업무자료 · 게시판 · 디자인 포털 · 공통 관리), 승격 요청, HTML 목업, SB 캔버스, SB 화면 확대, 공통 지침.",
     "<b>① 전체 화면 모달</b>: 따로 일하는 화면. <b>GNB 아래</b> 작업 영역(세 패널 자리)을 덮는 판이고, GNB는 위에 그대로 보이고 눌립니다 — GNB 메뉴 화면(정보구조(IA) · 업무자료 · 게시판 · 디자인 포털 · 공통 관리), 승격 요청, HTML 목업, SB 캔버스, 이전 버전 화면, SB 화면 확대, 공통 지침."),
    ("<td class=\"tok\">① 모서리 0 · 바탕 <code>color-bg-base</code><br>②",
     "<td class=\"tok\">① 위 = GNB 높이(<code>space-24</code> × 2 + <code>size-control-xlarge</code> = 96, 휴대폰 폭 <code>--s4-hd</code> 88) · 좌우 · 아래 <code>space-24</code>(휴대폰 폭 10 · 20) · 모서리 <code>--s4-r-xl</code>(20) · 바탕 <code>color-bg-base</code><br>②"),
    ("대화 모달 안쪽은 DS 값(P-07 · G-06)</td><td class=\"src\">12/10 채팅(전체 화면을 덮는 모달) · 12/06 채팅(모달 버튼 통일)",
     "대화 모달 안쪽은 DS 값(P-07 · G-06). ① 판이 열린 채 GNB 메뉴 · 계정 메뉴로 다른 ① 화면을 열면 공통 지침 · 정보구조 판은 닫힘(새 화면이 밑에 깔리지 않게)</td><td class=\"src\">12/10 채팅(풀팝업이 화면을 다 가려 GNB 아래로) · 12/06 채팅(모달 버튼 통일)"),
    ("전체 화면 모달은 딤 없이 바탕색으로 화면 전체를 덮습니다.</td>",
     "전체 화면 모달은 딤 없이 GNB 아래 판으로 뜨고, GNB는 가리지 않습니다(M-02 ①).</td>"),
    ("쌓임: GNB 800 &lt; 산출물 850 &lt; 대화 모달 900~ &lt; 전체 화면 모달 1002 &lt; 서랍 1010 &lt; 새 SB 만들기 9000",
     "쌓임: GNB 800 &lt; 산출물 850 &lt; 대화 모달 900~ &lt; 전체 화면 모달 1002~ &lt; 서랍 1010 &lt; 새 SB 만들기 9000. 전체 화면 모달은 GNB 아래라 GNB와 겹치지 않고, GNB 펼침 메뉴 · 계정 메뉴 · 알림 창은 판 위로 열림"),
    ("12/10 채팅(전체 화면을 덮는 모달 · 딤은 GNB까지 · JSON 지시서",
     "12/10 채팅(풀팝업은 GNB 아래 · 딤은 GNB까지 · JSON 지시서"),
    ("<td class=\"id\">M-04</td><td>전체 화면 모달 머리: 위 24",
     "<td class=\"id\">M-04</td><td>전체 화면 모달 머리(판 안쪽 위): 위 24"),
    ("확대(전체 보기): 전체 화면 모달(M-02)로 GNB까지 덮고 모서리 0입니다. 뒤 흐림은 검정이 아니라 화면 바탕 회색이고, 대화 패널은 닫힙니다.",
     "확대(전체 보기): 전체 화면 모달(M-02 ①)로 GNB 아래 작업 영역을 덮는 판(모서리 20)입니다. 뒤 흐림은 검정이 아니라 화면 바탕 회색(GNB 아래부터)이고, 대화 패널은 닫힙니다."),
    ("<td class=\"src\">2aa3d389 · 5d84eb1b · 86183b64 · 12/10 채팅</td>",
     "<td class=\"src\">2aa3d389 · 5d84eb1b · 86183b64 · 12/10 채팅(풀팝업은 GNB 아래)</td>"),
]


def patch_js(s, pairs, tag):
    for i, (a, b) in enumerate(pairs):
        s = rep(s, a, b, f'{tag}{i}')
    return s


if __name__ == '__main__':
    s = rd('css/layout.css')
    assert 'v116(12/10)' not in s
    wr('css/layout.css', s.rstrip('\n') + '\n' + CSS)
    s = rd('index.html')
    assert 'v116-full' not in s
    s = patch_js(s, BAR, 'bar')
    s = patch_js(s, TIP, 'tip')
    s = patch_js(s, LIFT, 'lift')
    s = s.rstrip('\n') + '\n' + GNBJS
    wr('index.html', s)
    s = rd('guide.html')
    s = patch_js(s, GUIDE, 'guide')
    wr('guide.html', s)
    print('ok')

