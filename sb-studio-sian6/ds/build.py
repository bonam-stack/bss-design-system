# 시안 6 빌드: python3 ds/build.py   · 시안 7(포인트 검정): SIAN=7 python3 ds/build.py → sian7/ (ds/sian.py · ds/sian7.py)   · 시안 8(포인트 남색): SIAN=8 → sian8/
# s5.html(시안 5 본체) → convert(창을 DS 컴포넌트로) → patch6(시안 6 연결) → s6-layer(시안 6 층) → 토큰 · CSS 격리 → sian6/
# DS CSS 원본: harvest/out/gen2.css(포털 v2 React에서 생성 · harvest/verify.cjs로 React와 같음 확인) → sian6/ds/ds-components.css
import re, sys, json, os, shutil
B = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'  # 시안 원본 폴더
sys.path.insert(0, B + 'ds')
from paths import V2  # 디자인 포털 v2 폴더(읽기만) — ds/paths.py
import convert, patch6, css_iso, dsm
from sian import SIAN, OUTD, PAGE  # 시안 번호 · 빌드 폴더 · 파일 이름(env SIAN · OUTD) — ds/sian.py

s = open(B + 's5.html').read()
s = convert.run(s)
s = s.replace('<title>BSS SB Studio POC · 시안 5</title>', '<title>BSS SB Studio POC · 시안 %s</title>' % SIAN, 1)


def _ic(n):
    v = open(V2 + 'icons/svg/line/%s.svg' % n).read().strip()
    v = re.sub(r'\s(width|height)="16"', '', v).replace('<svg ', '<svg aria-hidden="true" focusable="false" ', 1).replace('\n', '')
    return v


V2IC = {n: _ic(n) for n in ['visibility-off', 'hashtag', 'layers', 'customize', 'expand', 'close', 'check']}
s = patch6.run(s, _ic('delete'))
lay = open(B + 's6-layer.html').read().replace('"@@V2ICONS@@"', json.dumps(V2IC, ensure_ascii=False)).replace('§', ''.join(':not(#_%s)' % c for c in 'abcdefghijklmnop'))
s += lay
s = s.replace('AI 대화', '에이전트 대화')  # 댓글: 대화 칸 이름을 '에이전트 대화'로 통일

# ── 첨부 파일 용량: DS 변환(dsup.js)이 형식 칩 <i>를 DS Tag(span.ds-tag__root)로 바꾸므로 용량 · 이름 붙이는 스크립트가 둘 다 찾게
for _a in ["var i = af.querySelector(':scope > i')", "var i = it.querySelector(':scope > i')"]:
    assert s.count(_a) == 1, _a
    s = s.replace(_a, _a[:-2] + ", :scope > .ds-tag__root')")

# ── 옛 TextField 흉내(한 줄 input에 테두리 · 지우기 그림을 입히던 CSS · JS) 은퇴: 입력 칸은 dsup.js가 DS TextField · SearchField · TextArea 구조로 바꿈
s, _n1 = re.subn(r'<style id="ds-text-field">.*?</style>\n?', '', s, flags=re.S)
s, _n2 = re.subn(r'<script id="ds-text-field-js">.*?</script>\n?', '', s, flags=re.S)
assert _n1 == 1 and _n2 == 1, (_n1, _n2)

# ── 옛 Select 흉내 은퇴: 네이티브 select 앞에 그리던 칸 · 목록(s4-sel CSS · JS)과 그보다 앞의 펼침 목록(ds-select JS · .ds-sel-list CSS) 대신
#    dsup.js가 DS Select(React <Select>) 마크업을 그리고 네이티브 select는 숨겨 값만 맞춤. 스튜디오 전환 칸('BSS Studio ▾') 모양 · 꺾쇠는 시안 그대로(DS Select 항목은 한 줄 글뿐)
s, _n3 = re.subn(r'/\* 선택 상자 닫힌 모양: v2 Select 아래 화살표 \*/\n.*?(?=/\* 디스크립션 패널 다듬기)', '', s, flags=re.S)
s, _n4 = re.subn(r'<script id="ds-select">.*?</script>\n?', '', s, flags=re.S)
_m = re.search(r'(<style id="s4-sel">\n)(.*?)(/\* 스튜디오 전환 목록)', s, re.S)
assert _m and '.s4-sel' in _m.group(2)
s = s[:_m.start(2)] + '/* 셀렉트: DS Select(dsup.js)로 바뀌어 네이티브 select는 값만 들고 숨김 */\nselect[data-sb-native] { display: none !important; }\n' + s[_m.end(2):]
_m = re.search(r'<script id="s4-sel-js">.*?</script>', s, re.S)
_ic_m = re.search(r'var ICON = ("(?:[^"\\]|\\.)*");', _m.group(0))
s = s[:_m.start()] + ('<script id="s4-sel-js">\n/* 스튜디오 전환 칸(\'BSS Studio ▾\') 꺾쇠 그림. 셀렉트는 DS Select(dsup.js) */\n(function () {\n  var ICON = ' + _ic_m.group(1) + ';\n'
  "  function f() { var sw = document.querySelector('header.top .mk-sw-b > i'); if (sw && !sw.querySelector('svg')) sw.innerHTML = ICON; }\n"
  "  function start() { f(); var q = 0; new MutationObserver(function () { if (q) return; q = requestAnimationFrame(function () { q = 0; f(); }); }).observe(document.body, { childList: true, subtree: true }); }\n"
  "  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();\n})();\n</script>") + s[_m.end():]
assert _n3 == 1 and _n4 == 1, (_n3, _n4)
# ── '진행 상태' 탭의 새 카드 수: 시안은 빈 span을 hidden으로 두고 글을 바꿈 → DS Tabs 개수 배지(React: 개수가 있을 때만 그림)처럼 있을 때만 넣고 없으면 뺌
_bd = [("진행 상태<span class=\"mk-bd-n\" hidden></span></button>'", "진행 상태</button>'"),
       ("t2 = $i('mk-bd-t2'), nb = t1.querySelector('.mk-bd-n');", "t2 = $i('mk-bd-t2');"),
       ("nb.hidden = !(ON && TAB === 2 && n > 0); nb.textContent = n > 0 ? `새 ${n}` : '';",
        "const nb = t1.querySelector('[data-part=\"countBadge\"], .mk-bd-n'), nt = `새 ${n}`; if (!(ON && TAB === 2 && n > 0)) { if (nb) nb.remove(); } else if (!nb) { const e = document.createElement('span'); e.className = 'mk-bd-n'; e.textContent = nt; t1.appendChild(e); } else { const c = nb.querySelector('[data-part=\"count\"]') || nb; if (c.textContent !== nt) c.textContent = nt; }")]
for a, b in _bd:
    assert s.count(a) == 1, a
    s = s.replace(a, b)

# ── 'DS 미사용 표시'(s4-nods) 목록을 지금 상태로: 바꾼 것(ID 검색 입력 → SearchField)은 빼고, DS에 없어 시안으로 남긴 것을 더함. DS 컴포넌트 뿌리는 표시하지 않음
_nods = [
    ("""    ['#comp textarea, #comp .go', '에이전트 대화 입력 · 보내기', '컴포저 없음(TextArea와 다름)']
  ];""",
     """    ['#comp textarea, #comp .go', '에이전트 대화 입력 · 보내기', '컴포저 없음(TextArea와 다름)'],
    ['.seg, .stabs', '산출물 켜고 끄기 · SB 화면 탭', '토글 단추 없음 · 번호와 특수형 표시가 든 탭 없음(Tabs 항목은 글 + 개수)'],
    ['button[aria-pressed]:not([class*="ds-"])', '켜고 끄는 단추(패널 · 전체 화면 · 근거 보기 등)', '토글 단추 없음(Button은 눌림 상태가 없음)'],
    ['header.top .mk-sw-b', '스튜디오 전환 칸', '두 줄 항목 메뉴 없음(Select 옵션은 한 줄 글)'],
    ['header.top .mk-gnb-b', '위쪽 메뉴(GNB)', '펼침 메뉴가 있는 사이트 메뉴(포털 v2도 DS Tabs가 아닌 사이트 링크)'],
    ['header.top .td-b', '알림 단추(건수 배지)', 'Button 안에 배지 칸 없음(React: Button + Badge를 감싸개로 겹침)'],
    ['.mk-gs-tip', '자료 기준 · 속성 설명 말풍선', '굵은 제목 + 여러 줄 목록 말풍선 없음(Tooltip은 글 한 덩이)'],
    ['#vw-b .vw-r.flt > .dsc-head', '떠 있는 디스크립션 창', '끌어 옮기는 떠 있는 창 없음(SidePanel은 옆 고정)'],
    ['.box.gen .g-rail, .box.gen .gf-ck, .box.gen .gf-st, #vw-b .mk-sx-info, #mk-new .mk-bar', '생성 단계 줄 · 숫자 칸 · 화면 정보 · 상태 줄', 'Steps에 단계 이름 칸 없음 · DataItem 컴포넌트 없음'],
    ['#mk-nw-dom > .mk-dom', '업무 영역 표시 · 변경', '값 표시 + 변경 단추 조합 없음(Select와 다름)'],
    ['#bp68-pane .bpg-t, #bp68-pane .bp68-case', '버튼 속성 고르기 타일(미리보기 · 이름 · 설명)', '미리보기를 품은 선택 타일 없음(FilterChip 라벨은 글자만)']
  ];"""),
    ("""  var TODO = [
    ['#sk-ov input[type="text"]',""", """  var TODO = [
    ['#mk-new.nsb-modal', '새 SB 만들기 창 틀', 'DS Modal 있음 · 작업 칸을 겹창으로 띄우는 구조라 Modal 틀(머리 · 내용 · 아래 버튼)로 옮기려면 창 구조 재구성 필요'],
    ['table.t, table.mk-sl21-t, table.mk-sw-t, table.mk-atl21-t, .desc-h', '표 · 디스크립션 목록 머리', 'DS TableCell · TableHeader 있음 · 시안 생성기(ds-components.css)에 아직 안 넣음'],
    ['#sk-ov input[type="text"]',"""),
    ("""    ['#sk-ov input[type="text"]', 'ID 검색 입력', 'SearchField로 바꿀 수 있음'],
""", ""),
    ("""          if (el.closest('.screen, .mk-cv-node, #s4-nods-lg')) return;""",
     """          if ((el.closest('.screen, .mk-cv-node, #s4-nods-lg') && !el.closest('.screen > .mk-sx-info')) || /(^|\\s)ds-[a-z0-9-]+__root(\\s|$)/.test(el.getAttribute('class') || '')) return; /* DS 컴포넌트는 표시 안 함 · v42: 화면 카드 안으로 옮긴 화면 정보 표는 SB 화면 내용이 아니라 그대로 표시 */"""),
]
for a, b in _nods:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)

# ── 옛 Button 흉내 은퇴(s4-cmt 4 · 5): 확인 필요 띠 화면 ID(숨은 원본) · 보기 방식(DS FilterChip) · 도구 줄 아이콘(DS Button icon)은 모두 DS로 바뀌어 쓰이지 않는 CSS
s, _n5 = re.subn(r'/\* 4\. 확인 필요 띠의 화면 ID = 포털 Button text.*?(?=/\* 6\. 생성 2~6단계)', '', s, flags=re.S)
assert _n5 == 1, _n5

# ── 'Swing 전환 SB 여부': 버튼으로 흉내 낸 라디오(role=radio) → 같은 창 '화면 유형'처럼 label + input 라디오(dsup.js가 DS Radio · RadioGroup으로)
_sw = [("""`<div class="mk-seg" role="radiogroup" aria-label="Swing 전환 SB 여부"><button type="button" role="radio" aria-checked="${!w.on}" data-mk-sw="off">Swing 전환 아님</button><button type="button" role="radio" aria-checked="${w.on}" data-mk-sw="on">Swing 전환 SB</button></div>`""",
        """`<div class="mk-rad" role="radiogroup" aria-label="Swing 전환 SB 여부">` + [['off', 'Swing 전환 아님'], ['on', 'Swing 전환 SB']].map(([k, nm]) => `<label class="mk-rad-o"><input type="radio" name="mk-nw-swon" value="${k}" data-mk-swon="${k}"${(k === 'on') === !!w.on ? ' checked' : ''}><span>${nm}</span></label>`).join('') + `</div>`"""),
       ("""    else if (d.mkSwp != null) swingPick(d.mkSwp);""",
        """    else if (d.mkSwon != null) { f.swing.on = x.value === 'on'; if (!f.swing.on) { f.swing.pick = null; f.swing.biz = ''; f.files = f.files.filter(y => y.src !== '아틀라스'); } paint(); paintPick(); flash(['swing']); sync(); const v = x.value; setTimeout(() => { const t = el.querySelector(`[data-mk-swon="${v}"]`); if (t) t.focus({ preventScroll: true }); }, 0); }
    else if (d.mkSwp != null) swingPick(d.mkSwp);"""),
       ("""    else if (d.mkType != null) { f.type = x.value; paint(); }""",
        """    else if (d.mkType != null) { f.type = x.value; paint(); const v = x.value; setTimeout(() => { const t = el.querySelector(`[data-mk-type="${v}"]`); if (t) t.focus({ preventScroll: true }); }, 0); }"""),
       ("""'data-mk-swp', 'data-mk-type', 'data-mk'];""", """'data-mk-swp', 'data-mk-type', 'data-mk-swon', 'data-mk'];""")]
for a, b in _sw:
    assert s.count(a) == 1, a[:60]
    s = s.replace(a, b)

# ── 진행 막대 → DS ProgressBar(React <ProgressBar value status width="100%">): 뿌리 · indicator 폭은 React처럼 인라인 값.
#    React는 값 0이면 indicator를 안 그리지만 정적 HTML은 늘 두고 폭 0%(화면은 같음). 상태: 생성 완료 completed · 그 밖 default
#    (진행 패널: 완료 completed · 반려 error · 보류 stopped · 진행/대기 default)
s, _n6 = re.subn(r'<div class="g-bar" aria-hidden="true"><b style="width:\$\{([^}]+)\}%"></b></div>',
                 lambda m: ('<div class="g-bar ds-progress-bar__root ds-progress-bar--${d.fin?\'completed\':\'default\'}" role="progressbar" data-part="root" aria-label="생성 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${%s}" style="width:100%%">'
                            '<span data-part="indicator" style="width:${%s}%%"></span></div>') % (m.group(1), m.group(1)), s)
assert _n6 == 3, _n6
_pb = [("const b=box.querySelector('.g-bar b');if(b)b.style.width=genPct(d)+'%';}",
        "const b=box.querySelector('.g-bar > [data-part=\"indicator\"]');if(b){b.style.width=genPct(d)+'%';b.parentNode.setAttribute('aria-valuenow',genPct(d));}}", 1),
       ("b=box.querySelector('.g-bar b'),p=box.querySelector('.g-pct');if(b)b.style.width=pct+'%';",
        "b=box.querySelector('.g-bar > [data-part=\"indicator\"]'),p=box.querySelector('.g-pct');if(b){b.style.width=pct+'%';b.parentNode.setAttribute('aria-valuenow',pct);}", 2)]
# (시안 6 진행 카드의 진행 막대는 댓글 675e1152로 포털 Steps 단계 줄이 됨 → s6-layer.html에서 바로 그림. 여기서 바꾸던 ProgressBar 변환 2개 뺌)

# ── 떠 있는 창 겹침 순서(시안 5 v39): 창 안을 누르면 다음 차례(setTimeout 0)에 그 창을 맨 위로 올리는데, 그 누름으로 새 창이 열리면
#    (예: SB 캔버스 '현업 공유') 빠른 누름에서는 새 창이 먼저 오르고 누른 창이 다시 그 위로 올라 새 창이 가려짐 → 그 사이 다른 창이 올랐으면 누른 창은 그대로
_zr = ("    if (w) setTimeout(function () { raise(w); }, 0);",
       "    if (w) { var z0 = ZN; setTimeout(function () { if (ZN === z0) raise(w); }, 0); }")
assert s.count(_zr[0]) == 1, _zr[0]
s = s.replace(*_zr)
# ── 위쪽 메뉴(GNB) 접기 판단(시안 5 fit): 메뉴를 그린 직후 '포털'(56)로 재고, 그 뒤 따로 도는 이름 바꾸기가 '디자인 포털'(95)로 바꿈
#    → 창을 줄일 때 1050~1080 사이에서 '들어간다'로 잘못 판단해 오른쪽 묶음(대화 · 산출물 ~ 홍길동)이 메뉴 위로 겹침(댓글 e257183a '틀어짐')
#    ① 재기 전에 같은 이름 바꾸기를 먼저 함(보이는 이름 그대로) ② 메뉴 흰 알약의 오른쪽 안쪽 여백(댓글 b9b4b14f로 16)까지 넣어 잼
_gf = [("    const l = nav.querySelector('.mk-gnb-l'); if (!l) return;",
        "    const l = nav.querySelector('.mk-gnb-l'); if (!l) return;\n"
        "    nav.querySelectorAll('.mk-gnb-b[data-gnb-grp=\"001003000\"]').forEach(b => { if (b.textContent.trim() === '포털') b.textContent = '디자인 포털'; });"),
       ("    const fits = () => nav.clientWidth > 0 && Math.ceil(used()) <= nav.clientWidth;",
        "    const fits = () => nav.clientWidth > 0 && Math.ceil(used() + (parseFloat(getComputedStyle(l).paddingRight) || 0)) <= nav.clientWidth;")]
for a, b in _gf:
    assert s.count(a) == 1, (a[:60], s.count(a))
    s = s.replace(a, b)
# ── 새 SB 만들기 '스토리보드' 탭 안내 줄 삭제(댓글 2252f97e '필요없는 단어') · '빈 스토리보드' 탭 안내는 그대로
#    안내가 빈 탭에서는 그 줄을 그리지 않음(빈 줄 · 간격이 남지 않게). 관리자 '가져오기' 버튼만 남으면 오른쪽 자리 유지는 시안 6 CSS
#    탭 안내는 탭 위 줄이 아니라 고른 탭 안(입력 카드 맨 위)에 둠(댓글 68075fe4 · 12/04 '빈 스토리보드 하위로'). 지금 안내가 있는 탭은 '빈 스토리보드'뿐
_nw = [("    ai: '스토리보드 이름을 입력하면 AI가 화면 구성과 섹션을 초안으로 작성해요.',", "    ai: '',"),
       ('<p class="mk-nw-note">${h(NOTE[f.tab])}</p>', ''),
       ('role="tabpanel" aria-labelledby="mk-nw-tab-${f.tab}">` +',
        'role="tabpanel" aria-labelledby="mk-nw-tab-${f.tab}">` +\n'
        "      (NOTE[f.tab] ? `<p class=\"mk-nw-note\">${h(NOTE[f.tab])}</p>` : '') + /* 시안 6: 탭 안내는 고른 탭 안 맨 위 */")]
for a, b in _nw:
    assert s.count(a) == 1, (a[:60], s.count(a))
    s = s.replace(a, b)
# ── 새 SB 만들기 머리 안내 문장 삭제(댓글 34a93298 · 12/04 '이 내용 삭제'). 제목 · 단계 · 버전 줄은 그대로
s, _n = re.subn(r"<p>입력 칸을 직접 채우거나 [^<]*</p>", '', s)
assert _n == 1, ('새 SB 만들기 머리 안내', _n)
# ── SB 화면 머리 부제('n개 화면 · JSON 지시서 렌더 화면(HTML)') 삭제(댓글 080bef57 · 12/04 '이거 멘트 삭제'). 제목 · 독립 검수 배지 · AI 질문 배지는 그대로
#    부제 칸(span#vw-sub) · 글 넣는 줄 · 부제를 제목 아래 줄로 내리던 시안 5 CSS를 함께 뺌 → 머리는 제목 한 줄 높이(빈 줄 · 간격이 남지 않게)
#    단계 상세 머리의 부제(#sp-sub: 'k / n 단계 · 상태 · 시작 …')는 다른 정보라 그대로
for a, b in [('<b id="vw-title">SB</b><span id="vw-sub"></span>', '<b id="vw-title">SB</b>'),
             (" $('#vw-sub').textContent=`${S.screens.length}개 화면 · JSON 지시서 렌더 화면(HTML)`;", '')]:
    assert s.count(a) == 1, (a[:60], s.count(a))
    s = s.replace(a, b)
s, _n = re.subn(r'html body #viewer > header\.vw-top > \.vw-t > #vw-sub[^\n]*\n', '', s)
assert _n == 1 and 'vw-sub' not in s, ('SB 화면 머리 부제', _n, s.count('vw-sub'))
# ── v41 SB 화면 그림 머리(화면명 오른쪽)의 화면 ID 글자 삭제(댓글 96635e20 · 12/04 '화면아이디 같아서 삭제해도 될것같아')
#    화면별 그림과 전체 화면 캔버스 미러가 같은 머리라 둘 다 뺌. 케이스 화면이면 그 글자를 케이스 ID로 바꿔 넣던 decorate() 코드, 그 글자 CSS(시안 5 · DS 판)도 함께 뺌
#    화면 ID는 그림 위 화면 정보 표 '화면 ID' 줄 · 캔버스 프레임 이름표 · 확인 필요 목록 머리 · 디스크립션 글에는 그대로(다른 정보)
for a, b in [('<div class="sc-title"><b>${esc(sc.name)}</b><span>${sc.id}</span></div>', '<div class="sc-title"><b>${esc(sc.name)}</b></div>'),
             ('<div class="sc-title"><b>${e_(sc.name)}</b><span>${e_(sc.id)}</span></div>', '<div class="sc-title"><b>${e_(sc.name)}</b></div>'),
             ("    /* 그려진 화면 머리의 화면 ID: 케이스 화면은 케이스 ID(목업 화면 정보 표 '화면 ID'와 같음) */\n"
              "    const tid = l.querySelector(':scope > .screen .sc-title > span'), code = codeOf(sc);\n"
              "    if (tid && tid.textContent !== code) tid.textContent = code;\n", ''),
             (' .sc-title span{font-size:11px;color:var(--content-subtle)}', ''),
             ('\n.sc-title span{color:var(--color-fg-neutral-muted-default);font:var(--font-caption-11-400);letter-spacing:var(--font-caption-11-400-letter-spacing)}', '')]:
    assert s.count(a) == 1, ('화면 ID 글자', a[:60], s.count(a))
    s = s.replace(a, b)
assert 'sc-title > span' not in s and '.sc-title span' not in s, ('화면 ID 글자 남음', s.count('sc-title > span'), s.count('.sc-title span'))
# ── v42 화면 정보 표(.mk-sx-info: 화면명 · 화면 경로 · 제공 채널 · 화면 ID)를 화면 카드(.screen) 안 맨 위로(채팅 12/04 '화면이 여기까지 포함이여야 하지 않을까?')
#    카드 밖(앞)에 따로 있던 표 → 카드 테두리 안에 들어가고, 화면 확대 · 축소(.screen zoom)도 표와 함께. 노드형 화면(.nd-zw)은 카드가 아니므로 그대로 앞에 둠
_a = "    if (scr) { scr.insertAdjacentHTML('beforebegin', cardHTML(sc) + infoHTML(sc)); scr.insertAdjacentHTML('afterend', qListHTML(sc)); }"
_b = ("    if (scr) { const inScr = scr.classList.contains('screen'); scr.insertAdjacentHTML('beforebegin', cardHTML(sc) + (inScr ? '' : infoHTML(sc)));"
      " if (inScr) scr.insertAdjacentHTML('afterbegin', infoHTML(sc)); scr.insertAdjacentHTML('afterend', qListHTML(sc)); }")
assert s.count(_a) == 1, ('화면 정보 표 위치', s.count(_a))
s = s.replace(_a, _b)
# ── v42 전체 화면 캔버스 도구 줄의 '화면 n개 · 화면 이동 n건' 글자 삭제(댓글 4c9a961c · 12/04 '불필요한 부분같아'). 화면 수 · 이동은 캔버스의 화면 · 연결선으로 보임
#    이동이 0건일 때만 '디스크립션에 이동 화면 ID 없음'을 남김(연결선 표시를 켜도 선이 없는 까닭). 글자 자리 CSS(.mk-cv-info)는 그대로 씀
_a = "<span class=\"mk-cv-info\">화면 ${g.N.length}개 · 화면 이동 ${g.E.length}건${g.E.length ? '' : ' · 디스크립션에 이동 화면 ID 없음'}</span>"
_b = "${g.E.length ? '' : '<span class=\"mk-cv-info\">디스크립션에 이동 화면 ID 없음</span>'}"
assert s.count(_a) == 1, ('캔버스 도구 줄 글자', s.count(_a))
s = s.replace(_a, _b)
for a, b, n in _pb:
    assert s.count(a) == n, (a[:50], s.count(a))
    s = s.replace(a, b)
assert '.g-bar b' not in re.sub(r'<style\b.*?</style>', '', s, flags=re.S), 'g-bar b 참조 남음'

# ── 아틀라스 결과 확인 창: 시안이 직접 그리던 겹창(.mk-atl21 · .mk-atl21-box) → DS Dim + Modal large(다른 창과 같은 dsm 마크업).
#    '반영 · 제외' 고르기: 버튼으로 흉내 낸 라디오 → label + input 라디오(dsup.js가 DS Radio · RadioGroup으로). 다시 그린 뒤 고른 라디오로 초점
_atl_close = dsm.close('modal', 'data-atl21-x', 'large', '아틀라스 결과 확인 닫기')
_atl_html = dsm.modal('large', '<h2 class="ds-modal__title" id="mk-atl21-h">아틀라스 결과 확인</h2>', '@@C@@', '',
                      dsm.button('닫기', 'square', 'primary', 'xlarge', 'data-atl21-x'), _atl_close,
                      'role="dialog" aria-modal="true" aria-labelledby="mk-atl21-h"')
_atl_a, _atl_b = _atl_html.split('@@C@@')
_atl = [
    ("""    return '<div class="mk-atl21-box" role="dialog" aria-modal="true" aria-labelledby="mk-atl21-h">' +
      `<div class="mk-atl21-hd"><div><h2 id="mk-atl21-h">아틀라스 결과 확인</h2><p>""",
     """    return %s + '<div class="sb-atl21-body">' +
      `<p class="sb-sub">""" % json.dumps(_atl_a, ensure_ascii=False)),
    ("""받은 절: 권한 조건, 화면 입력 항목, 예외 처리, 분기 조건</p></div>` +""", """받은 절: 권한 조건, 화면 입력 항목, 예외 처리, 분기 조건</p>` +"""),
    ("""<button type="button" class="mk-atl21-x" data-atl21-x aria-label="아틀라스 결과 확인 닫기" title="닫기"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +""", """' +"""),
    ("""      '<div class="mk-atl21-ft"><button type="button" class="pill dark" data-atl21-x>닫기</button></div></div>';""",
     """      '</div>' + %s;""" % json.dumps(_atl_b, ensure_ascii=False)),
    ("""`<span class="mk-atl21-seg" role="radiogroup" aria-label="${r[0]} 반영 여부"><button type="button" role="radio" aria-checked="${v === 'in'}" data-atl21-p="${r[0]}" data-v="in">반영</button><button type="button" role="radio" aria-checked="${v === 'out'}" data-atl21-p="${r[0]}" data-v="out">제외</button></span>`""",
     """`<span class="mk-atl21-seg" role="radiogroup" aria-label="${r[0]} 반영 여부">${[['in', '반영'], ['out', '제외']].map(([k, t]) => `<label class="mk-rad-o"><input type="radio" name="mk-atl21-${r[0]}" value="${k}" data-atl21-p="${r[0]}" data-v="${k}"${v === k ? ' checked' : ''}><span>${t}</span></label>`).join('')}</span>`"""),
    ("""      DLG = document.createElement('div'); DLG.className = 'mk-atl21'; DLG.id = 'mk-atl21';""",
     """      DLG = document.createElement('div'); DLG.className = 'sb-overlay mk-atl21'; DLG.id = 'mk-atl21'; DLG.setAttribute('data-part', 'dim');"""),
    ("""        const b = e.target.closest('[data-atl21-p]'); if (!b) return;""",
     """        const b = e.target.closest('input[data-atl21-p]'); if (!b) return;"""),
    ("""        const f = DLG.querySelector(`[data-atl21-p="${b.dataset.atl21P}"][data-v="${b.dataset.v}"]`); f && f.focus();""",
     """        const p = b.dataset.atl21P, v = b.dataset.v; setTimeout(() => { const f = DLG.querySelector(`[data-atl21-p="${p}"][data-v="${v}"]`); f && f.focus(); }, 0);"""),
    ("""    const f = DLG.querySelector('.mk-atl21-x'); f && f.focus();""", """    const f = DLG.querySelector('[data-atl21-x]'); f && f.focus();"""),
]
for a, b in _atl:
    assert s.count(a) == 1, (a[:70], s.count(a))
    s = s.replace(a, b)
# 창 공통 코드: 대화상자 역할은 이제 DS Modal 뿌리(role=dialog)에 있으니 겹창(Dim)에 또 붙이지 않음 · Esc 닫기 단추는 DS 닫기(.ds-modal__close button 기본값)
_atl2 = [
    ("""  var DLG = { 'mk-pv': 'mk-pv-t', 'mk-atl21': 'mk-atl21-h' };""", """  var DLG = { 'mk-pv': 'mk-pv-t' };"""),
    ("""'mk-pv': '.mk-pv-x', 'mk-atl21': '.mk-atl21-x' };""", """'mk-pv': '.mk-pv-x' };"""),
    (""", [data-act$="-close"], .mk-pv-x, .mk-atl21-x') || b.querySelector('button');""", """, [data-act$="-close"], .mk-pv-x') || b.querySelector('button');"""),
    # 옛 겹창 · 상자 · 머리 · 닫기 · 반영/제외 단추 · 아래 줄 CSS(이제 DS Dim · Modal · Radio · Button이 그림)
    (""".mk-atl21[hidden] { display: none; }\n""", ''),
    (""".mk-atl21 { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; padding: 24px; background: var(--overlay-backdrop-color-bg-default); }\n""", ''),
    ("""@media (max-width: 767px) { .mk-atl21 { padding: 0; align-items: stretch; } .mk-atl21-box { border-radius: 0; padding: 16px; } }\n""", ''),
    (""".modal-c, .hx-box, .dc-box, .lk-box, .df-box, .sk-box, .rv-box, .mk-atl21-box {""", """.modal-c, .hx-box, .dc-box, .lk-box, .df-box, .sk-box, .rv-box {"""),
]
for a, b in _atl2:
    assert s.count(a) == 1, (a[:70], s.count(a))
    s = s.replace(a, b)
for _sel in [r'\.mk-atl21-box', r'\.mk-atl21-hd', r'\.mk-atl21-hd h2', r'\.mk-atl21-hd p', r'\.mk-atl21-x', r'\.mk-atl21-x:hover',
             r'\.mk-atl21-x:focus-visible, \.mk-atl21-seg button:focus-visible', r'\.mk-atl21-seg button', r'\.mk-atl21-seg button:hover',
             r'\.mk-atl21-seg button\[aria-checked="true"\]', r'\.mk-atl21-ft']:
    s, _n = re.subn(r'\n' + _sel + r' \{[^}]*\}(?=\n)', '', s); assert _n == 1, (_sel, _n)

# ── 현업 확인 공유 '확인 기한' → DS DatePicker(ds/dsup.js upDate): 값이 YYYY.MM.DD 글자라 자동 시연 예시 값도 같은 형식,
#    기한 검사는 '날짜로 맞는지'(예전 브라우저 날짜 칸이 덜 친 값을 ''로 주어 같은 안내가 뜨던 것과 같게)
_dt = [("const dPlus=n=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};",
        "const dPlus=n=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}.${String(d.getMonth()+1).padStart(2,'0')}.${String(d.getDate()).padStart(2,'0')}`;};"),
       ("if(!due){toast('확인 기한 입력 필요');", "if(!DSM.dateOk(due)){toast('확인 기한 입력 필요');")]
for a, b in _dt:
    assert s.count(a) == 1, (a[:60], s.count(a))
    s = s.replace(a, b)

# ── 시안이 흉내 낸 가짜 ds- 클래스 → sb- (ds- 는 DS 컴포넌트만 쓴다)
FAKE = {}
def _fake(m):
    FAKE[m.group(0)] = FAKE.get(m.group(0), 0) + 1
    return 'sb-' + m.group(1)
s = re.sub(r'(?<![\w-])ds-(tf-xhot|tf|top|sel-list)(?![\w-])', _fake, s)

# ── 토큰: 시안이 DS 토큰 값을 :root에서 덮지 않게(DS 컴포넌트 값이 DS와 같아야 함)
tok = open(V2 + 'tokens/ds/tokens.css').read()
css_iso.TOKEN_NAMES = set(re.findall(r'^\s*(--[a-z0-9-]+)\s*:', tok, re.M))
# (1) ds-skin: 예전 파운데이션 값으로 DS 토큰 3개를 덮던 것 삭제(DS 값 그대로)
for line in ['  --font-family-pretendard: var(--ds-font-family);\n', '  --color-border-focus-ring: var(--ds-color-border-focusRing);\n', '  --color-fg-on-inverse: var(--ds-color-fg-onInverse);\n']:
    assert s.count(line) == 1, line
    s = s.replace(line, '')
# (2) lt-bg: 연보라 바탕을 DS 토큰 대신 시안 변수(--sb-bg-neutral-*)로. 시안 CSS의 사용처만 바꿈 · SB 화면(.screen)은 DS 값
LT_OLD = ''':root:not([data-theme="dark"]){
  --color-bg-neutral-faint:#FCFBFF;
  --color-bg-neutral-muted:#F9F8FF;
  --color-bg-neutral-strong:#F2F1FF;
}'''
LT_NEW = ''':root:not([data-theme="dark"]){--sb-bg-neutral-faint:#FCFBFF;--sb-bg-neutral-muted:#F9F8FF;--sb-bg-neutral-strong:#F2F1FF}
:root[data-theme="dark"],.screen{--sb-bg-neutral-faint:var(--color-bg-neutral-faint);--sb-bg-neutral-muted:var(--color-bg-neutral-muted);--sb-bg-neutral-strong:var(--color-bg-neutral-strong)}'''
assert s.count(LT_OLD) == 1
s = s.replace(LT_OLD, LT_NEW)
TOKEN_BLOCKS = ('ds-v2-tokens', 'dm-sb-light', 'lt-bg')  # 토큰만 있는 묶음(dm-style은 모양 규칙도 있어 격리, 다크 토큰 선언은 허용)


def _lt(css):
    for k in ('faint', 'muted', 'strong'):
        css = css.replace('var(--color-bg-neutral-%s)' % k, 'var(--sb-bg-neutral-%s)' % k)
    return css


# ── CSS 격리: 시안 CSS(모든 <style>)의 모양 선언은 DS 부품을 빼고, 배치 선언은 DS 뿌리에만 (ds/css_iso.py)
scripts = [(m.start(), m.end()) for m in re.finditer(r'<script\b[^>]*>.*?</script>', s, re.S)]
out, last, nb = [], 0, 0
# 스크립트 안 글자 '<style>'(개발용 데이터 JSON의 내보내기 HTML 등)는 건너뛰되, 찾기를 그 스크립트 끝에서 다시 시작.
# (예전: finditer가 JSON 안 '<style>'부터 다음 진짜 </style>까지 한 덩어리로 잡고 통째로 건너뛰어, 뒤에 붙은 v68 버튼 속성 CSS가 격리 없이 남음)
_stp, _sp = re.compile(r'(<style\b([^>]*)>)(.*?)(</style>)', re.S), 0
def _styles():
    global _sp
    while True:
        m = _stp.search(s, _sp)
        if not m:
            return
        sc = next(((a, b) for a, b in scripts if a <= m.start() < b), None)
        if sc:
            _sp = sc[1]
            continue
        _sp = m.end()
        yield m
for m in _styles():
    idm = re.search(r'id="([^"]+)"', m.group(2))
    sid = idm.group(1) if idm else ''
    body = m.group(3)
    if sid in TOKEN_BLOCKS:
        continue
    body = _lt(body)
    out.append(s[last:m.start(3)]); out.append(css_iso.iso_css(body)); last = m.end(3); nb += 1
out.append(s[last:])
s = ''.join(out)
# 남은 DS 토큰 다시 선언: 예전 토큰 묶음(:root, 뒤의 ds-v2-tokens가 모두 덮음)만 허용
hits = [h for h in css_iso.TOKEN_HITS if h[0] != ':root' and 'data-theme="dark"' not in h[0]]
DARK = sorted({h[1] for h in css_iso.TOKEN_HITS if 'data-theme="dark"' in h[0]})
assert not hits, hits[:10]

# ── DS 마크업 도우미(window.DSM, ds/dsm.js) · 쓰는 아이콘만 실음. 다른 스크립트보다 먼저(<head>)
names = set(re.findall(r'(?:line|filled)/[a-z0-9-]+', s)) | {'line/user', 'line/plus', 'line/close', 'line/search', 'filled/close-circle', 'line/drag-handle', 'line/check-box', 'line/asterisk', 'line/visibility', 'line/visibility-off', 'line/chevron-down', 'line/chevron-up', 'line/calendar', 'line/calendar-time', 'line/chevron-left', 'line/chevron-right'}  # 날짜 칸 · 달력(DSM이 그림)
icons = {n: dsm.svg(n) for n in sorted(names) if os.path.exists(V2 + 'icons/svg/' + n + '.svg')}
dsmjs = open(B + 'ds/dsm.js').read().replace('"@@DSICONS@@"', json.dumps(icons, ensure_ascii=False))
dsmjs += '\n' + open(B + 'ds/dsup.js').read()  # 시안 컨트롤 → DS 마크업 변환기(대응표)
i = s.index('</head>')
s = s[:i] + '<script id="sb-dsm">\n' + dsmjs + '</script>\n' + s[i:]

# ── 파일: DS 전달본 토큰 · DS 컴포넌트 CSS(생성) · 시안 배치
os.makedirs(B + OUTD, exist_ok=True)
shutil.rmtree(B + OUTD + '/ds', ignore_errors=True)   # 예전 ds/ 파일은 css/로 옮김
shutil.copy(B + 'harvest/out/gen2.css', B + 'ds/ds-components.css')  # 점검 도구(t113 등)가 읽는 사본
s += ('\n<!-- BSS DS v2 컴포넌트 CSS (개발 전달용 파일): ds/tokens.css(DS 전달본 · 페이지에는 이미 들어 있음) → ds/ds-components.css(포털 v2 React에서 생성) → ds/sb-placement.css(시안 전용) -->\n'
      '<style id="sb-ds-layer">/* DS 컴포넌트 CSS는 파일 그대로 · 계층(layer ds)으로만 불러옴: 시안 배치 규칙(숨김 · 위치 · 바깥 여백)이 DS 기본값보다 앞서게. 모양 규칙은 빌드 때 DS 부품에서 빠짐 */\n@import url("ds/ds-components.css") layer(ds);\n</style>\n<link rel="stylesheet" href="ds/sb-placement.css">\n')
open(B + OUTD + '/' + PAGE, 'w').write(s)
print('dark-mode token overrides', len(DARK)); print('bytes', len(s), 'style blocks isolated', nb, 'fake ds- renamed', FAKE, 'icons', len(icons))

# ── CSS를 공통 파일로 나눔: css/fonts · tokens(색 · 크기 값의 유일한 출처) · components · studio · layout — ds/split.py
import runpy
runpy.run_path(B + 'ds/split.py', run_name='__main__')

# ── 시안 7 · 8: 시안 6과 같은 결과물 위에 포인트 색(보라 → 검정 · 남색)만 덮어씀 — ds/sian7.py · ds/sian<번호>-tokens.css
if SIAN in ('7', '8'):
    import sian7
    sian7.run(B + OUTD, SIAN)

# ── 게시본(OUTD=sian6 · sian7 · sian8)만: 개발용 화면 목록 삭제(사용자 요청 · 12-04). 어떤 주소(#dev · #dev/번호 포함)로 열어도 일반 화면 · 대문부터.
#    예시 SB 상태 자료(mk-dev-data)는 왼쪽 목록 예시 SB 열기(23차)가 쓰므로 그대로 둠. 점검용 빌드(OUTD=sian6n)는 개발용 목록 유지
if OUTD == 'sian' + SIAN:
    P_ = B + OUTD + '/' + PAGE
    pg = open(P_).read()
    def sub1(rx, new, n=1):
        global pg
        found = len(re.findall(rx, pg))
        assert found == n, ('dev 삭제 대상 수가 다름', rx[:60], found)
        pg = re.sub(rx, lambda m: new, pg)
    sub1(r"const devHash = \(\) => /\^#dev\(\\/\|\$\)/\.test\(location\.hash\);",
         "const devHash = () => false; /* 게시본: 개발용 화면 목록 삭제 · 어떤 주소로 열어도 대문부터 */")
    sub1(r"const h = location\.hash\.slice\(1\);\s*if \(h === 'dev'\) \{ showList\(\); return; \}\s*const m = h\.match\(/\^dev\\/\(\\d\+\)\$/\);\s*if \(m\) \{ go\(\+m\[1\]\); return; \}\s*off\(\);",
         "off(); /* 게시본: 개발용 화면 목록 삭제(#dev 주소도 일반 화면) */")
    sub1(r"if \(!/\^#dev/\.test\(location\.hash\)\)", "if (true)")
    sub1(r"if \(/\^#dev/\.test\(location\.hash\)\) return null;", "")
    sub1(r"var m = location\.hash\.match\(/\^#dev\\/\(\\d\+\)\$/\);", "var m = null;")
    # 남은 '#dev' 글자는 목록 안 단추(목록을 만들지 않으므로 닿지 않음)뿐 — 실제로 막혔는지는 #dev · #dev/5로 열어 확인(ds/_devgone.js)
    open(P_, 'w').write(pg)
    print('[publish] 개발용 화면 목록 삭제 · #dev 진입 5곳 막음')
