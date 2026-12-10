# 시안 7 = 시안 6 결과물 + 포인트 색 검정. build.py가 split.py 다음에 부른다(SIAN=7 python3 ds/build.py).
#   1) css/tokens.css 끝에 9번 구역(ds/sian7-tokens.css)을 붙이고 머리 차례에 한 줄 더함
#   2) studio.css · layout.css: '포인트(진한 보라) 바탕' 위 흰 글자 · 아이콘 토큰 → var(--sb-fg-on-brand)
#      라이트는 흰색 그대로(시안 6과 같은 색), 다크는 포인트가 밝은 색이 되므로 어두운 바탕색.
#      (a) 같은 규칙이 포인트 바탕을 칠하는 곳: 자동으로 찾음
#      (b) 바탕은 다른 규칙(부모)이 칠하는 곳: ON_BRAND 목록 — 화면 점검(ds/_s7scan.js)으로 찾은 것
#   (4 · 5 · 6 · 7 · 8 · 9) 시안 A · B 전용 동작(ds/sian78.js) · 화면 정보 표 '제공 채널' 값을 배지 대신 글자로 · 모달 아래 CTA 버튼 40(large) · 대문 버튼 모두 면 · 업무 목록 '삭제'를 휴지통 아이콘으로 · 대문 BO 카드 설명 글 — run() 안 설명
#   3) SB 시안을 그리는 곳은 시안 6 색 그대로(12-05 '미리보기 안에 SB 시안으로 되어 있는 건 바뀌는 게 아니야'):
#      SB 화면 카드(.screen)는 1번 구역 값을 다시 받아 원래 그대로다 — SB 화면 위에 겹쳐 그리는 표시(배지 연결영역 점선 ·
#      옮길 자리 선 · 교체 테두리 등)도 시안 6 그대로 둔다(첫 판은 검정으로 바꿨었음). 카드 밖 SB 미리보기(SB_PV)는 쉘(:root) 값을 물려받으므로,
#      9번 구역이 바꾼 토큰과 그 토큰을 쓰는 토큰(컴포넌트 토큰 등)을 시안 6 tokens.css 글 그대로 그 자리에 다시 적는다(9-4, 라이트 · 다크).
#      9-3처럼 요소에 바로 토큰을 적는 규칙도 SB 미리보기 안에서는 시안 6 값으로 되돌리는 규칙을 짝으로 만든다.
#      내보내기(SB 산출물 HTML)는 원색 · 문서 색 토큰만 풀어 넣으므로 9번 구역과 겹치지 않는다(시안 6과 같음)
#   시안 6 파일 · 원본(s5 · s6-layer · patch6)은 건드리지 않는다. 바뀌는 것은 빌드 폴더(sian7/)의 css뿐.
# 시안 8(SIAN=8)도 같은 단계 · 같은 SB_PV · ON_BRAND로 돌고 9번 구역만 ds/sian8-tokens.css(포인트 남색)를 붙인다.
#   시안 8은 --sb-fg-on-brand가 라이트 · 다크 모두 흰색이라 2)의 교체는 색이 그대로다.
import os, re, sys
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
from cssspan import scan, dscan, walk, apply
from cssp import split_sel, strip_comments

# SB 화면 카드 밖에서 SB 시안을 그리는 자리(ds/_s7same.js도 이 줄을 읽음)
#   .swp-pv              UI 교체 후보 · 변경 전 · 후 미리보기
#   .bpg-pv · .bp68-pv   버튼 속성 고르기 타일 · 큰 미리보기와 variants 비교
#   .nd-zw               노드형 SB 화면(노드형은 .screen 카드 대신 이 틀에 그림, 축소 화면도 같음)
#   .mk-sx-info          화면 정보 표(일반형은 .screen 안이라 그대로, 노드형은 카드 밖)
SB_PV = ['.swp-pv', '.bpg-pv', '.bp68-pv', '.nd-zw', '.mk-sx-info']
SBSEL = ':is(%s):not(.screen *)' % ', '.join(SB_PV)
# SB 화면 카드 안이지만 스튜디오가 얹는 고정 요소(12/07 채팅 '블록과 화면명 고정인 애들은 구분'): 시안 키 컬러(9-3 · 9-5)라
# 시안 6과 색이 달라도 맞음 — ds/_s7same.js가 이 줄을 읽어 비교에서 뺌(요소 안 전부). 블록 요소(.el)의 테두리는
# 9-5가 그리므로(12/07 댓글 '블록만 감싸주면') _s7same.js가 그 속성만 뺌
FIX = ['.s5-blk', '.mk-sx-info']
VAR = re.compile(r'var\(\s*(--[\w-]+)')


def tokmaps(css):
    """tokens.css → (라이트에서 :root가 받는 글, 다크에서 :root가 받는 글, 다크 구역에만 적힌 글) — 이름: 값 글"""
    L, Dk = {}, {}
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule' or ctx:
            continue
        sels = [x.strip() for x in split_sel(nd['head'])]
        tgt = L if ':root' in sels else (Dk if sels == [':root[data-theme="dark"]'] else None)
        if tgt is None:
            continue
        for d in dscan(css, nd['o'] + 1, nd['c']):
            if d[3].startswith('--'):
                tgt[d[3]] = strip_comments(css[d[4]:d[5]]).strip()
    Dm = dict(L); Dm.update(Dk)
    return L, Dm, Dk


def closure(seed, M):
    """seed 토큰과, 그것을 (줄줄이) var()로 쓰는 토큰 전부"""
    rev = {}
    for t, v in M.items():
        for r in VAR.findall(v):
            rev.setdefault(r, set()).add(t)
    out, st = set(seed), list(seed)
    while st:
        for y in rev.get(st.pop(), ()):
            if y not in out:
                out.add(y); st.append(y)
    return out


def scoped(css):
    """9-3처럼 :root 밖 요소에 토큰을 바로 적는 규칙 → [(다크 머리 또는 '', 나머지 선택자, 토큰 이름들)]"""
    out = []
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule' or ctx:
            continue
        sels = [x.strip() for x in split_sel(nd['head'])]
        if ':root' in sels or sels == [':root[data-theme="dark"]']:
            continue
        props = [d[3] for d in dscan(css, nd['o'] + 1, nd['c']) if d[3].startswith('--')]
        for x in sels:
            m = re.match(r'(:root\[data-theme="dark"\]\s+)(.+)$', x)
            assert m or not x.startswith(':root'), ('알 수 없는 범위 선택자', x)
            out.append((m.group(1) if m else '', m.group(2) if m else x, props))
    return out


def restore(tok6, add):
    """9-4 구역 글: 카드 밖 SB 미리보기에 9번 구역이 바꾼 값(과 그 값을 쓰는 토큰)을 시안 6 글 그대로 다시 적음"""
    L, Dm, _ = tokmaps(tok6)
    A1, _, A2 = tokmaps(add)
    O1, O2 = set(A1), set(A2)
    C1 = closure(O1 & set(L), L)                 # 라이트: 9-1이 바꾼 것 + 그걸 쓰는 것
    CD = closure((O1 | O2) & set(Dm), Dm) | C1   # 다크: 9-1 · 9-2가 바꾼 것 + 그걸 쓰는 것(라이트 칸 글을 다크 값으로 덮게 C1도)
    o = ['',
         '/* 9-4. SB 시안 미리보기(SB 화면 카드 밖) — 시안 6 색 그대로. ds/sian7.py가 시안 6 tokens.css에서 만든다(손으로 고치지 않음)',
         '   자리: ' + ' · '.join(SB_PV) + ' (SB 화면 카드 .screen 안은 1번 구역 값을 다시 받아 원래 그대로)',
         '   포인트 바탕 위 글자(--sb-fg-on-brand)는 시안 6처럼 흰색. 9-3 부분 범위 규칙은 이 안에서 시안 6 값으로 되돌림 */',
         '.screen, %s {' % SBSEL,
         '  --sb-fg-on-brand: var(--color-fg-on-strongest);',
         '}',
         '%s {' % SBSEL]
    o += ['  %s: %s;' % (t, L[t]) for t in sorted(C1)]
    o += ['}', ':root[data-theme="dark"] %s {' % SBSEL]
    o += ['  %s: %s;' % (t, Dm[t]) for t in sorted(CD)]
    o += ['}']
    for pre, rest, props in scoped(add):
        M = Dm if pre else L
        miss = [t for t in props if t not in M]
        assert not miss, ('9-3 규칙의 토큰이 시안 6 tokens.css에 없음', rest, miss)
        o += ['%s%s %s {' % (pre, SBSEL, rest)] + ['  %s: %s;' % (t, M[t]) for t in props] + ['}']
    o += ['']
    return '\n'.join(o), len(C1), len(CD)

# 포인트 바탕(진한 보라 · 옛 이름 포함). color-mix(…%)로 옅게 섞은 바탕은 포인트가 아님
SOLID = re.compile(r'var\(--(brand|brand-contrast|color-bg-brand-strongest-(?:default|hover|pressed))\)')
MIX = re.compile(r'color-mix\((?:[^()]|\([^()]*\))*\)')
# 흰 글자 · 아이콘으로 쓰는 토큰
INV = re.compile(r'var\(--(content-inverse|color-fg-on-strongest|color-bg-on-strongest|color-white|color-fg-on-inverse)\)')
FG_PROPS = ('color', 'fill', 'stroke', '-webkit-text-fill-color', 'caret-color')
TO = 'var(--sb-fg-on-brand)'

# (b) 부모가 포인트 바탕을 칠하는 규칙: (파일, 선택자 앞부분, 속성들). 선택자 앞부분은 규칙 머리가 이것으로 시작하는지로 찾음
ON_BRAND = [
    ('studio', '.gs-h .gs-no', FG_PROPS),  # 단계 번호 동그라미(.gs-no 바탕 = 포인트) 안 숫자 · '단계' 글자
    ('studio', '[data-theme="dark"] .pt-sn:not(.screen *)', FG_PROPS),  # 진행 번호(.pt-sn 바탕 = 포인트)의 다크 전용 흰 글자
]


def _solid(v):
    return bool(SOLID.search(MIX.sub('', v)))


def rewrite(css, where, extra):
    edits, hits = [], []
    used = set()
    for ctx, nd in walk(scan(css)):
        if nd['k'] != 'rule':
            continue
        ds = dscan(css, nd['o'] + 1, nd['c'])
        props = None
        if any(d[3].lower().startswith('background') and _solid(css[d[4]:d[5]]) for d in ds):
            props = FG_PROPS
        else:
            for i, (f, head, ps) in enumerate(extra):
                if f == where and nd['head'].startswith(head):
                    props = ps; used.add(i)
                    break
        if not props:
            continue
        for d in ds:
            if d[3].lower() not in props:
                continue
            v = css[d[4]:d[5]]
            nv = INV.sub(TO, v)
            if nv != v:
                edits.append((d[4], d[5], nv)); hits.append((nd['head'][:70], d[3]))
    return apply(css, edits), hits, used


TOC9 = {'7': '   9. 시안 7 — 포인트 색 검정(라이트 · 다크 · 부분 범위 · SB 시안 미리보기는 시안 6 그대로)\n',
        '8': '   9. 시안 8 — 포인트 색 남색(라이트 · 다크 · SB 시안 미리보기는 시안 6 그대로)\n'}


# 단계 (10)에서 쓰는 (옛 글 → 새 글) 쌍 — 12/10 갈라진 세션이 게시본에 올린 index.html 변경
# v81(12/10) 갈라진 세션이 게시본에 올린 index.html 변경(댓글 efb42923 제목 편집 커서 끝 · fd1f5b53 진행 기록 단추를 진행 상태 카드 머리 ∨ 앞으로)을 원본으로 옮김
P11 = [("    const i = document.getElementById('s6-nm-in'); if (i) { i.focus({ preventScroll: true }); i.select(); }", "    /* v81(12/10) 댓글 efb42923('수정 시 현 상태에서 수정하게 — 지금 셀렉트가 나와서 과한 것 같아'): 글자 전체 선택(i.select()) 대신 커서를 글자 끝에 */\n    const i = document.getElementById('s6-nm-in'); if (i) { i.focus({ preventScroll: true }); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) {} }"), ('  var HV = null, HVK = \'\';\n  if (hd) {\n    var ht = document.createElement(\'template\');\n    ht.innerHTML = DSM.button({ type: \'iconPlain\', size: \'large\', icon: \'line/fullscreen\', aria: \'진행 기록 크게 보기\', cls: \'mk-ch-v\', attrs: \'id="mk-ch-v" title="진행 기록 크게 보기" hidden\' });\n    HV = ht.content.firstElementChild;\n    HV.insertAdjacentHTML(\'beforeend\', \'<span class="mk-ch-vn ds-badge__root ds-badge--count ds-badge--small ds-badge--strong ds-badge--highlight ds-badge--default" data-part="root" hidden><span data-part="count"></span></span>\');\n    var hx = $(\'mk-ch-x\'); if (hx && hx.parentNode === hd) hd.insertBefore(HV, hx); else hd.appendChild(HV);', '  /* v81(12/10) 댓글 fd1f5b53(\'이건 삭제하고 다른 방법 — X 버튼 옆에 있는 건 좋지 않아\'): 단추를 대화 머리(닫기 옆)에서 빼서 진행 상태 카드 머리 줄 오른쪽(∨ 앞)으로.\n     카드 머리(.s6-pg-h)가 버튼이라 그 안에 넣지 못해 카드(#s6-pg)의 형제로 두고 CSS로 머리 줄 위 ∨ 앞에 겹쳐 놓음(layout.css v81). 크기 iconPlain medium */\n  var HV = null, HVK = \'\';\n  {\n    var ht = document.createElement(\'template\');\n    ht.innerHTML = DSM.button({ type: \'iconPlain\', size: \'medium\', icon: \'line/fullscreen\', aria: \'진행 기록 크게 보기\', cls: \'mk-ch-v\', attrs: \'id="mk-ch-v" title="진행 기록 크게 보기" hidden\' });\n    HV = ht.content.firstElementChild;\n    HV.insertAdjacentHTML(\'beforeend\', \'<span class="mk-ch-vn ds-badge__root ds-badge--count ds-badge--small ds-badge--strong ds-badge--highlight ds-badge--default" data-part="root" hidden><span data-part="count"></span></span>\');\n    pg.querySelector(\'.s6-pg-h\').after(HV);'), ('    vn.hidden = !(c > 0); if (c > 0 && vn.firstChild.textContent !== String(c)) vn.firstChild.textContent = String(c);', "    vn.hidden = !(c > 0); if (vn.firstChild.textContent !== (c > 0 ? String(c) : '')) vn.firstChild.textContent = c > 0 ? String(c) : ''; /* v81: 숨긴 배지에 수가 남으면 말풍선이 'SB 화면 보기 (16건)'처럼 붙여서 비움 */")]

P12 = [("  fin.accept = '.html,.md,.bpmn,.xml,.svg';", "  /* v82(12/10) 댓글 52eca20f '스튜디오 파일 첨부의 규칙은 동일하게': 고르는 형식을 대화 입력창 자료 첨부(input#file accept)와 같은 16종으로 */\n  fin.accept = '.json,.xlsx,.xls,.csv,.md,.bpmn,.xml,.txt,.pptx,.docx,.html,.htm,.fig,.pdf,.png,.jpg';"), ('  const FMT_OK = /\\.(html|md|bpmn|xml|svg)$/i, MB5 = 5 * 1024 * 1024;', '  /* v82(12/10) 댓글 52eca20f: 형식만 대화 입력창 첨부와 같은 16종으로(전: html·md·bpmn·xml·svg). 파일당 5MB · 빈 내용 거절은 그대로 */\n  const FMT_OK = /\\.(json|xlsx|xls|csv|md|bpmn|xml|txt|pptx|docx|html|htm|fig|pdf|png|jpg)$/i, MB5 = 5 * 1024 * 1024;'), ('return `${x.name} — html, md, bpmn, svg 파일만 업로드할 수 있습니다.`;', 'return `${x.name} — json, xlsx, xls, csv, md, bpmn, xml, txt, pptx, docx, html, htm, fig, pdf, png, jpg 파일만 업로드할 수 있습니다.`;'), ('업무자료 등록 검사와 같음(형식 html·md·bpmn·xml·svg, 파일당 5MB 이하, 빈 내용 거절)', '형식은 대화 입력창 첨부와 같은 16종, 파일당 5MB 이하, 빈 내용 거절'), ('<button type="button" class="mk-btn" data-mk="file">파일 첨부</button>', '<button type="button" class="gbtn mk-nw-att" data-mk="file" title="파일 첨부" aria-label="파일 첨부"><svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false" data-pi="line/plus"><path d="M8 1.5C8.27614 1.5 8.5 1.72386 8.5 2V7.5H14C14.2761 7.5 14.5 7.72386 14.5 8C14.5 8.27614 14.2761 8.5 14 8.5H8.5V14C8.5 14.2761 8.27614 14.5 8 14.5C7.72386 14.5 7.5 14.2761 7.5 14V8.5H2C1.72386 8.5 1.5 8.27614 1.5 8C1.5 7.72386 1.72386 7.5 2 7.5H7.5V2C7.5 1.72386 7.72386 1.5 8 1.5Z" fill="currentColor"/></svg></button>'), ("(shut ? '열기' : '닫기')", "(shut ? '모두 펼치기' : '모두 접기')"), ("    ['.mk-btn.pri', 'square', 'primary', 'medium'],", "    /* v82(12/10) 댓글 dfcc51de '이거 다르게 표현할 수 없어?': 업무자료 트리 상자 안 '열기 · 닫기'(테두리 단추) → DS 글자 단추(text · base) '모두 펼치기 · 모두 접기' */\n    ['#mk-nw-fa', 'text', 'base'],\n    ['.mk-btn.pri', 'square', 'primary', 'medium'],")]
P10 = [
    ("    /* 업무 영역 줄 SB 수(.mk-sbn)는 태그가 아니라 짧은 글자(댓글 71d30a85 · 12/04) → 대응표에서 뺌 */\n    ['.mk-gt-tag, .mk-ul-k.p', 'tag', 'highlight'],",
     "    /* 업무 영역 줄 SB 수(.mk-sbn)는 태그가 아니라 짧은 글자(댓글 71d30a85 · 12/04) → 대응표에서 뺌 */\n    /* v74(12/10) 메모 6120b8a5('BO 케이스도 만들어줘 파란색 포인트로'): 첫 화면 최근 작업 SB의 BO 줄 태그 = Tag info(파랑). BSS 줄은 highlight 그대로 · 아래 줄보다 먼저 맞춰야 함 */\n    ['.mk-gt-tag.is-bo', 'tag', 'info'],\n    ['.mk-gt-tag, .mk-ul-k.p', 'tag', 'highlight'],"),
    ('    const nCheck = todoN();\n    const recent = list.slice().sort((a, b) => String(b.d).localeCompare(String(a.d)) || String(a.key).localeCompare(String(b.key))).slice(0, 3);\n    const rows = recent.length ? recent.map(r => {',
     "    const nCheck = todoN();\n    /* v74(12/10) 메모 6120b8a5: 최근 작업 SB에 BO Studio 줄(예시) 추가 — 두 프로젝트 SB를 날짜순으로 섞어 최근 4건. BO 줄 = 파란 태그 'BO'(Tag info),\n       누르면 BO Studio 시작과 같은 안내(BO Studio 작업 화면은 PoC에 없음) */\n    const BO_RECENT = [{ bo: 1, key: 'BO-MNG-ETC', title: '요금제 비교 관리 SB_1', status: 'generating', d: '2026-11-21', meta: 'BO Studio · BO-MNG-ETC · 채널 BO admin · 화면 6개' }];\n    const recent = list.concat(BO_RECENT).sort((a, b) => String(b.d).localeCompare(String(a.d)) || String(a.key).localeCompare(String(b.key))).slice(0, 4);\n    const rows = recent.length ? recent.map(r => {"),
    ('      const [sl, sc] = ST[r.status] || [r.status, \'wait\'];\n      return `<li><button type="button" class="mk-gt-rr" data-gate-sb="${h(r.key)}" title="${h(r.title)} · SB 작업 화면으로 이동">` +',
     '      const [sl, sc] = ST[r.status] || [r.status, \'wait\'];\n      if (r.bo) return `<li><button type="button" class="mk-gt-rr is-bo" data-gate-bo="${h(r.key)}" title="${h(r.title)} · BO Studio 작업 화면(PoC에 없는 화면)">` +\n        `<span class="mk-gt-tag is-bo">BO</span><span class="mk-gt-rn">${h(r.title)}</span><span class="mk-gt-rm">${h(r.meta)}</span>` +\n        `<span class="st ${h(sc)}">${h(sl)}</span><span class="mk-gt-rd">${h(r.d)}</span></button></li>`;\n      return `<li><button type="button" class="mk-gt-rr" data-gate-sb="${h(r.key)}" title="${h(r.title)} · SB 작업 화면으로 이동">` +'),
    ('      `</div>` +\n      `<section class="mk-gt-recent" aria-labelledby="mk-gt-rt"><div class="mk-gt-rh"><h2 id="mk-gt-rt">최근 작업 SB</h2><span>최근 3건 · 누르면 그 SB 작업 화면으로 바로 이동</span></div><ul>${rows}</ul></section>` +\n      `</div>`;',
     '      `</div>` +\n      `<section class="mk-gt-recent" aria-labelledby="mk-gt-rt"><div class="mk-gt-rh"><h2 id="mk-gt-rt">최근 작업 SB</h2><span>최근 ${recent.length}건 · 누르면 그 SB 작업 화면으로 바로 이동</span></div><ul>${rows}</ul></section>` +\n      `</div>`;'),
    ("    }\n    const r = e.target.closest('[data-gate-sb]');",
     "    }\n    if (e.target.closest('[data-gate-bo]')) { say('BO Studio · PoC에 없는 화면(BO Studio 현행 SB 목록 화면 주소 확인 필요)'); return; }\n    const r = e.target.closest('[data-gate-sb]');"),
    ("  var hd = $('mk-ch'); if (hd) hd.after(pg); else vc.prepend(pg);\n  var OPEN = false;",
     '  var hd = $(\'mk-ch\'); if (hd) hd.after(pg); else vc.prepend(pg);\n  /* v74(12/10) 댓글 9c315271(\'SB 화면 보기\' — 여기 있지말고 다르게): 카드 아래 버튼 줄(진행 기록 크게 보기 · 단계 상세/화면 목록 확인 보기 · SB 화면 보기)을\n     대화 머리 오른쪽(닫기 앞) 아이콘 단추 하나로 옮김(SB 화면 머리의 크게 보기 · 닫기와 같은 iconPlain large).\n     대화가 옆 칸일 때 = 크게 보기(line/fullscreen · 새 결과 수 배지), 크게 보는 중 · 대화만 있을 때 = 옆 칸으로(line/side-panel · 단계 상세 보기 / 화면 목록 확인 보기 / SB 화면 보기).\n     아래 줄은 DOM에 두고 숨김 — 머리 단추가 그 단추를 대신 누름(동작 · 보이는 조건은 그대로) */\n  var HV = null, HVK = \'\';\n  if (hd) {\n    var ht = document.createElement(\'template\');\n    ht.innerHTML = DSM.button({ type: \'iconPlain\', size: \'large\', icon: \'line/fullscreen\', aria: \'진행 기록 크게 보기\', cls: \'mk-ch-v\', attrs: \'id="mk-ch-v" title="진행 기록 크게 보기" hidden\' });\n    HV = ht.content.firstElementChild;\n    HV.insertAdjacentHTML(\'beforeend\', \'<span class="mk-ch-vn ds-badge__root ds-badge--count ds-badge--small ds-badge--strong ds-badge--highlight ds-badge--default" data-part="root" hidden><span data-part="count"></span></span>\');\n    var hx = $(\'mk-ch-x\'); if (hx && hx.parentNode === hd) hd.insertBefore(HV, hx); else hd.appendChild(HV);\n    HV.addEventListener(\'click\', function () { var o = HVK && pg.querySelector(\'.s6-pg-f > [data-s6="\' + HVK + \'"]\'); if (o) o.click(); });\n  }\n  var OPEN = false;'),
    ("  var OPEN = false;\n  pg.querySelector('.s6-pg-h').addEventListener('click', function () { if (shell.classList.contains('s6-solo')) return; OPEN = !OPEN; paintOpen(); });\n  /* 넓을 때는 세로 목록 대신 단계 줄에 이름이 보여서 '펼침' 아님 */\n  function paintOpen() { pg.classList.toggle('is-open', OPEN); pg.querySelector('.s6-pg-h').setAttribute('aria-expanded', String(OPEN && !shell.classList.contains('s6-solo'))); }\n",
     "  var OPEN = false;\n  /* v74(12/10) 댓글 ac50a876: 넓을 때(대화만 있을 때)도 머리를 눌러 접고 펼침(펼치면 단계 줄 · 원 아래 이름) — 전에는 넓으면 펼침 없음 + 단계 줄은 펼쳤을 때만(f63ce02d)이라 단계가 아예 안 보였음 */\n  pg.querySelector('.s6-pg-h').addEventListener('click', function () { OPEN = !OPEN; paintOpen(); });\n  function paintOpen() { pg.classList.toggle('is-open', OPEN); pg.querySelector('.s6-pg-h').setAttribute('aria-expanded', String(OPEN)); }\n"),
    ("    pg.hidden = !has || !shell.classList.contains('s6-on');\n    if (!has) return;",
     "    pg.hidden = !has || !shell.classList.contains('s6-on');\n    paintHV();\n    if (!has) return;"),
    ("    pg.classList.toggle('can-replay', f.wide || f.back || f.sb || f.replay);\n  }",
     "    pg.classList.toggle('can-replay', f.wide || f.back || f.sb || f.replay);\n    LASTF = { k: wide ? (f.back ? 'back' : f.sb ? 'sb' : '') : (f.wide ? 'wide' : f.sb ? 'sb' : ''), bt: bt, n: n };\n    paintHV();\n  }\n  /* 머리 단추 하나 = 지금 가장 먼저 할 화면 바꾸기(크게 보는 중이면 돌아가기 → SB 화면 보기, 아니면 크게 보기 → SB 화면 보기) */\n  var LASTF = null;\n  function paintHV() {\n    if (!HV) return;\n    var k = !pg.hidden && LASTF ? LASTF.k : '';\n    HV.hidden = !k; HVK = k; if (!k) return;\n    var lb = k === 'wide' ? '진행 기록 크게 보기' : k === 'back' ? LASTF.bt : 'SB 화면 보기', ic = k === 'wide' ? 'line/fullscreen' : 'line/side-panel';\n    if (HV.getAttribute('aria-label') !== lb) { HV.setAttribute('aria-label', lb); HV.title = lb; }\n    var sp = HV.firstElementChild, sv = sp && sp.querySelector('svg');\n    if (sp && (!sv || sv.getAttribute('data-pi') !== ic)) { sp.innerHTML = DSM.svg(ic); var nv = sp.querySelector('svg'); if (nv) nv.setAttribute('data-pi', ic); }\n    var vn = HV.querySelector('.mk-ch-vn'), c = k === 'wide' ? LASTF.n : 0;\n    vn.hidden = !(c > 0); if (c > 0 && vn.firstChild.textContent !== String(c)) vn.firstChild.textContent = String(c);\n    if (c > 0) HV.setAttribute('aria-label', lb + ' · 새 결과 ' + c + '건');\n  }"),
]


# v83(12/10) 댓글 1f4a56e9 '업무목록 min width … 최소 350은 해야할것같아': 업무 목록 폭 끌기의 최소 · 최대를 흰 패널 폭 기준으로(전에는 바깥 여백 포함 열 폭)
P13 = [
    ("""  const MIN = 200;
  const maxW = () => Math.max(MIN, Math.min(560, Math.round(window.innerWidth * 0.5)));
  const setW = w => {
    if (w == null) { shell.style.removeProperty('--mk-lw'); put(LS.lw, null); }
    else { w = Math.round(Math.max(MIN, Math.min(maxW(), w))); shell.style.setProperty('--mk-lw', w + 'px'); put(LS.lw, String(w)); }
    rs.setAttribute('aria-valuenow', String(Math.round(dr.getBoundingClientRect().width)));
  };
  rs.setAttribute('aria-valuemin', String(MIN));
  rs.setAttribute('aria-valuemax', '560');
  const saved = +get(LS.lw, 0); if (saved) setW(saved);""",
     """  /* v83(12/10) 댓글 1f4a56e9('업무목록 최소 350은 해야할것같아'): 최소 · 최대를 열 폭(바깥 여백 24 × 2 포함)이 아니라 흰 패널 폭에 검.
     패널 최소 350 · 최대 560(열은 화면 폭 절반 이하) · 기본 350(CSS: 열 폭 --mk-lw = 패널 --mk-lp + 여백). 끌기 · 방향키 · 저장 값 모두 패널 폭.
     전에는 200 · 560이 열 폭에 걸려 실제 패널이 152 ~ 512였고, 방향키는 패널 폭을 열 폭으로 넘겨 누르면 48 줄던 것도 함께 고침.
     저장 키를 바꿈 — 열 폭으로 저장된 옛 값은 버리고 모두 기본 350에서 시작 */
  const MIN = 350, MAX = 560, LW = LS.lw + '-p';
  put(LS.lw, null);
  const gut = () => { const c = parseFloat(getComputedStyle(shell).gridTemplateColumns), w = dr.getBoundingClientRect().width; return c > w && w > 0 ? c - w : 48; };
  const maxW = () => Math.max(MIN, Math.min(MAX, Math.round(window.innerWidth * 0.5) - gut()));
  const setW = w => {
    if (w == null) { shell.style.removeProperty('--mk-lp'); put(LW, null); }
    else { w = Math.round(Math.max(MIN, Math.min(maxW(), w))); shell.style.setProperty('--mk-lp', w + 'px'); put(LW, String(w)); }
    rs.setAttribute('aria-valuenow', String(Math.round(dr.getBoundingClientRect().width)));
  };
  rs.setAttribute('aria-valuemin', String(MIN));
  rs.setAttribute('aria-valuemax', String(MAX));
  const saved = +get(LW, 0); if (saved) setW(saved);"""),
    ("""    const left = shell.getBoundingClientRect().left;
    const mv = ev => setW(ev.clientX - left);""",
     """    /* v83: 패널 폭으로 끎 — 누른 자리와 패널 오른쪽 끝의 차이를 지켜 끌기 시작할 때 튀지 않게 */
    const r0 = dr.getBoundingClientRect(), off = e.clientX - r0.right;
    const mv = ev => setW(ev.clientX - off - r0.left);"""),
]


# v84(12/10) 채팅 '여기 아이콘 레벨 맞춰요'(SB 화면 도구 막대): 실행 취소 · 다시 실행(draft) 그림이 다른 아이콘(13 × 13 안팎)보다 작음(10.8 × 9.5)
#   → 같은 모양 · 같은 선 굵기 1로 12.75 × 12까지 키움(화살촉 4 · 곡선 반지름 4). 아이콘 표(ICONS)의 글만 바꿈 — 쓰는 곳 전부 같이 바뀜
P14 = [
    ('<path d=\\"M5.5 9 2.5 6l3-3\\"', '<path d=\\"M5.5 10 1.5 6l4-4\\"'),
    ('<path d=\\"M2.5 6H10a3.25 3.25 0 0 1 0 6.5H7\\"', '<path d=\\"M1.5 6h8.75a4 4 0 0 1 0 8H7\\"'),
    ('<path d=\\"M10.5 9 13.5 6l-3-3\\"', '<path d=\\"M10.5 10 14.5 6l-4-4\\"'),
    ('<path d=\\"M13.5 6H6a3.25 3.25 0 0 0 0 6.5H9\\"', '<path d=\\"M14.5 6H5.75a4 4 0 0 0 0 8H9\\"'),
]


# 12/10 갈라진 세션('시안 7')이 게시본(1796875314-88fe)에 바로 올린 변경을 원본으로 옮김 — 댓글 9f1b0d3d '편집방법은 따로 안내하지말자 삭제해죠': '편집 방법'(?) 단추를 만들지 않음(내용은 그 세션 것 그대로)
P15 = [
    ('    var d = data(), t = tips();\n',
     '    var d = data();\n'),
    ('    if (t.length) {\n      if (!hb) { hb = document.createElement(\'button\'); hb.type = \'button\'; hb.className = \'s5-qb\'; hb.dataset.s5 = \'h\'; hb.setAttribute(\'aria-label\', \'편집 방법\'); hb.title = \'편집 방법\'; hb.setAttribute(\'aria-haspopup\', \'dialog\'); hb.innerHTML = IC_Q || IC_INFO; }\n      hb.setAttribute(\'aria-pressed\', open === \'h\' ? \'true\' : \'false\');\n      var ref = bar.querySelector(\'.s5-qb[data-s5="q"]\') || after;\n      if (hb.parentNode !== bar || hb.previousElementSibling !== ref) ref && ref.after(hb);\n    } else if (hb) hb.remove();',
     "    /* v84(12/10) 댓글 9f1b0d3d '편집방법은 따로 안내하지말자 삭제해죠': '편집 방법'(?) 단추를 만들지 않음 — 도구 막대 · 좁은 화면 도구 줄 모두.\n       원래 안내 줄(.swp-tip)은 전부터 숨김이라 화면 어디에도 편집 방법 안내가 남지 않음 */\n    if (hb) hb.remove();"),
]


# (16) v86(12/10) 채팅 이미지 '번호는 없지만 이런형태로 하는건 어때? 영역이 넓고 시원해 보이거든': 업무 목록 SB 줄을 두 줄로 —
#      첫 줄 SB 이름, 둘째 줄 회색 'SB ID · 화면 n개'(이미 말풍선(title)에 있는 값, 새 내용 아님)
P16 = [
    ('<span class="mk-sbt">${esc(r.title)}</span><span class="st ${cl}">',
     '<span class="mk-sbt">${esc(r.title)}</span><span class="mk-sbm">${esc(r.key)} · 화면 ${esc(r.n)}개</span><span class="st ${cl}">'),
]

# (17) 갈라진 세션 게시본(1796877251-d7db) 변경: 댓글 32e11bcd 'SB 화면 ↔ 에이전트 대화 사이 틈도 움직일 수 있게' — 틈에서도 대화 폭 끌기 · 잡은 자리 기준으로 끎
P17 = [
    ("    crs.addEventListener('pointerdown', e => {\n      if (e.button !== 0) return;\n      e.preventDefault(); crs.setPointerCapture(e.pointerId); shell.classList.add('mk-cdrag');\n      const right = shell.getBoundingClientRect().right;\n      const mv = ev => setCW(right - ev.clientX);\n      const up = () => { shell.classList.remove('mk-cdrag'); crs.removeEventListener('pointermove', mv); crs.removeEventListener('pointerup', up); crs.removeEventListener('pointercancel', up); };\n      crs.addEventListener('pointermove', mv); crs.addEventListener('pointerup', up); crs.addEventListener('pointercancel', up);\n    });\n",
     "    /* v86 댓글 32e11bcd: SB 화면이 열려 있을 때 SB 화면과 대화 사이 틈(#shell 바탕)에서도 대화 폭을 끌어 바꿈.\n       손잡이(#mk-crs)는 대화 칸(overflow: hidden) 안이라 틈까지 넓히면 잘려서 안 잡힘 → 틈 위치를 재서 받음(#shell.mk-crs-gap).\n       SB 화면이 열려 있을 때는 대화 칸 둘레 여백 때문에 '오른쪽 끝 − 포인터'로 폭을 정하면 잡는 순간 24 튀었음 → 잡은 자리 기준으로 끎(손잡이 · 틈 · 화살표 키 모두).\n       SB 화면이 없을 때(업무 목록 옆)는 예전 그대로 */\n    const vw = document.getElementById('viewer');\n    const sbOn = () => !!(vw && !vw.hidden && vw.getClientRects().length);\n    const cwNow = () => { const t = parseFloat(getComputedStyle(shell).gridTemplateColumns.split(' ').pop()); return t > 0 ? t : (+crs.getAttribute('aria-valuenow') || CW.def); };\n    const inGap = e => {\n      if (e.target !== shell || !sbOn() || shell.classList.contains('mk-cx')) return false;\n      const v = vw.getBoundingClientRect(), c = vc.getBoundingClientRect();\n      return v.width > 0 && c.width > 0 && v.right <= c.left && e.clientX >= v.right && e.clientX <= c.left && e.clientY >= c.top && e.clientY <= c.bottom;\n    };\n    const drag = (cap, e) => {\n      e.preventDefault(); cap.setPointerCapture(e.pointerId); shell.classList.add('mk-cdrag');\n      const right = shell.getBoundingClientRect().right, x0 = e.clientX, w0 = sbOn() ? cwNow() : 0;\n      const mv = ev => setCW(w0 ? w0 + x0 - ev.clientX : right - ev.clientX);\n      const up = ev => {\n        shell.classList.remove('mk-cdrag'); if (cap === shell) shell.classList.toggle('mk-crs-gap', inGap(ev));\n        cap.removeEventListener('pointermove', mv); cap.removeEventListener('pointerup', up); cap.removeEventListener('pointercancel', up);\n      };\n      cap.addEventListener('pointermove', mv); cap.addEventListener('pointerup', up); cap.addEventListener('pointercancel', up);\n    };\n    crs.addEventListener('pointerdown', e => { if (e.button === 0) drag(crs, e); });\n"),
    ('      const w = vc.getBoundingClientRect().width;\n',
     '      const w = sbOn() ? cwNow() : vc.getBoundingClientRect().width;\n'),
    ("      if (e.key === 'ArrowLeft') { e.preventDefault(); setCW(w + 16); }\n      else if (e.key === 'ArrowRight') { e.preventDefault(); setCW(w - 16); }\n      else if (e.key === 'Enter') { e.preventDefault(); setCW(null); }\n    });\n",
     "      if (e.key === 'ArrowLeft') { e.preventDefault(); setCW(w + 16); }\n      else if (e.key === 'ArrowRight') { e.preventDefault(); setCW(w - 16); }\n      else if (e.key === 'Enter') { e.preventDefault(); setCW(null); }\n    });\n    shell.addEventListener('pointermove', e => { if (!shell.classList.contains('mk-cdrag')) shell.classList.toggle('mk-crs-gap', inGap(e)); });\n    shell.addEventListener('pointerleave', () => { if (!shell.classList.contains('mk-cdrag')) shell.classList.remove('mk-crs-gap'); });\n    shell.addEventListener('pointerdown', e => { if (e.button === 0 && inGap(e)) { shell.classList.add('mk-crs-gap'); drag(shell, e); } });\n    shell.addEventListener('dblclick', e => { if (inGap(e)) setCW(null); });\n"),
]

# (18) v88(12/10 댓글 5d0c3a77 '편집가능하게 부탁해' — 화면별 화면 정보 표 '화면 ID' BO-MNG-ETC-PG001): 화면 ID 바꾸기
#      SB 이름 바꾸기(ds/patch6.py 20 · 74c13938)와 같은 모양 · 같은 동작: 연필 → 그 자리 입력 칸(DS TextField small) + 취소 · 저장(small) · Enter 저장 · Esc 취소
#      저장 = 화면에 보이는 화면 ID만 바꿈(sc.mkIdOv). 화면을 찾는 열쇠(sc.id — 디스크립션 · 확인 필요 · 연결선 · 케이스가 씀)는 그대로라 기록이 끊기지 않음.
#      화면 ID를 보이는 곳(화면 정보 표 · 화면 카드 배지 · 툴팁 · 전체 화면 캔버스 노드)은 모두 mkCodeOf를 거쳐서 함께 바뀜
P18_AT = "  renderViewer = function () { const r = _rvNM.apply(this, arguments); nmPaint(); return r; };"
P18_JS = r"""
  /* ── 시안 A · B v88(12/10 댓글 5d0c3a77): 화면 정보 표 '화면 ID' 바꾸기(ds/sian7.py P18) — SB 이름 바꾸기와 같은 모양 · 동작 */
  const ID = { on: false, sc: null };
  function idOv() {
    if (typeof mkCodeOf !== 'function' || mkCodeOf.mkOrig) return;
    const o = mkCodeOf, f = function (sc) { return sc && sc.mkIdOv ? sc.mkIdOv : o(sc); }; f.mkOrig = o;
    mkCodeOf = f; /* 전역 함수 — 화면 ID를 보이는 곳(codeOf)이 모두 이 이름으로 부름 */
  }
  const idDd = () => { const dt = [...document.querySelectorAll('#vw-b .mk-sx-info dt')].find(x => x.textContent.trim() === '화면 ID'); return dt ? dt.nextElementSibling : null; };
  const idSc = () => (S && S.viewer && S.screens && S.screens[S.active]) || null;
  /* 표 한 칸이라 폭이 좁음 — 취소 · 저장은 글자 단추 대신 DS 아이콘 단추(small 28×28, ✕ base · ✓ accent — DS 아이콘 단추에는 primary가 없음)로 입력 칸 폭을 확보. 이름은 aria-label */
  const idBtn = (app, label, k, ic) => window.DSM ? DSM.button({ type: 'icon', app, size: 'small', aria: label, icon: ic, attrs: `data-mk-id="${k}" title="${label}"` }) : `<button type="button" data-mk-id="${k}">${label}</button>`;
  function idPaint() {
    idOv();
    const dd = idDd(), sc = idSc();
    if (ID.on && (!sc || sc !== ID.sc)) idClose(false);
    if (!dd || !sc || ID.on || !mkCanEdit() || dd.querySelector('.mk-id-bw')) return;
    const w = document.createElement('span'); w.className = 'mk-id-bw';
    w.innerHTML = window.DSM ? DSM.button({ type: 'iconPlain', size: 'medium', aria: '화면 ID 바꾸기', icon: 'line/edit', attrs: 'data-mk-id="edit" title="화면 ID 바꾸기"' }) : '<button type="button" data-mk-id="edit" aria-label="화면 ID 바꾸기">✎</button>';
    if (dd.firstChild) dd.firstChild.after(w); else dd.appendChild(w); /* 화면 ID 글자 바로 뒤(케이스 지정 · 하위 화면 안내 앞) */
  }
  function idOpen() {
    const dd = idDd(), sc = idSc(); if (!dd || !sc || ID.on) return;
    if (!mkCanEdit()) { toast('화면 ID를 바꿀 권한이 없습니다.'); return; }
    idOv();
    ID.on = true; ID.sc = sc;
    const f = window.DSM ? DSM.field('text', { size: 'small', value: mkCodeOf(sc), placeholder: '화면 ID', attrs: 'id="mk-id-in" maxlength="60" aria-label="화면 ID" autocomplete="off" spellcheck="false"' })
      : `<input id="mk-id-in" maxlength="60" aria-label="화면 ID" value="${esc(mkCodeOf(sc))}">`;
    /* 칸 안 원래 내용(화면 ID 글자 · 연필 · 케이스 지정)은 지우지 않고 감싸 숨김 — 지우면 케이스 지정을 붙이는 쪽이 다시 붙여 두 줄이 됨 */
    const v = document.createElement('span'); v.className = 'mk-id-v'; while (dd.firstChild) v.appendChild(dd.firstChild);
    dd.appendChild(v); dd.classList.add('mk-id-on');
    dd.insertAdjacentHTML('beforeend', `<span class="mk-id-ed" role="group" aria-label="화면 ID 바꾸기"><span class="mk-id-f">${f}</span><span class="mk-id-a">${idBtn('base', '취소', 'cancel', 'line/close')}${idBtn('accent', '저장', 'save', 'line/check')}</span></span>`);
    const i = document.getElementById('mk-id-in'); if (i) { i.focus({ preventScroll: true }); const n = i.value.length; try { i.setSelectionRange(n, n); } catch (e) { } }
  }
  function idClose(back) {
    const dd = document.querySelector('#vw-b .mk-sx-info dd.mk-id-on');
    if (dd) { const ed = dd.querySelector(':scope > .mk-id-ed'), v = dd.querySelector(':scope > .mk-id-v'); if (ed) ed.remove(); if (v) { while (v.firstChild) dd.insertBefore(v.firstChild, v); v.remove(); } dd.classList.remove('mk-id-on'); }
    ID.on = false; ID.sc = null;
    if (back) { idPaint(); const b = document.querySelector('#viewer [data-mk-id="edit"]'); if (b) b.focus({ preventScroll: true }); }
  }
  function idErr(msg) {
    const i = document.getElementById('mk-id-in'); if (!i) return;
    const g = i.closest('.ds-text-field__root'), w = g && g.firstElementChild; let hp = document.getElementById('mk-id-help');
    if (!msg) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); if (hp) hp.remove(); return; }
    i.setAttribute('aria-invalid', 'true');
    if (!hp && w) { w.insertAdjacentHTML('beforeend', '<div id="mk-id-help" data-part="helperText"><div><span data-part="text"></span></div></div>'); hp = document.getElementById('mk-id-help'); }
    if (hp) hp.querySelector('[data-part="text"]').textContent = msg;
    i.setAttribute('aria-describedby', 'mk-id-help'); i.focus({ preventScroll: true });
  }
  function idSave() {
    const i = document.getElementById('mk-id-in'), sc = ID.sc; if (!i || !sc || !S) return;
    const v = i.value.trim().replace(/\s+/g, '');
    if (!v) { idErr('화면 ID 입력 필요'); return; }
    if (v === mkCodeOf(sc)) { idClose(true); return; }
    if (S.screens.some(o => o !== sc && (mkCodeOf(o) === v || o.id === v))) { idErr('같은 화면 ID 있음'); return; }
    const o = mkCodeOf.mkOrig ? mkCodeOf.mkOrig(sc) : sc.id;
    if (v === o) delete sc.mkIdOv; else sc.mkIdOv = v;
    ID.on = false; ID.sc = null;
    renderViewer();
    idPaint();
    const b = document.querySelector('#viewer [data-mk-id="edit"]'); if (b) b.focus({ preventScroll: true });
    toast(`화면 ID 변경 · ${v}`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#viewer [data-mk-id]'); if (!b) return;
    const k = b.dataset.mkId; if (k === 'edit') idOpen(); else if (k === 'save') idSave(); else if (k === 'cancel') idClose(true);
  });
  window.addEventListener('keydown', e => {
    if (!ID.on || !e.target || e.target.id !== 'mk-id-in') return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); idClose(true); return; }
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); e.stopImmediatePropagation(); idSave(); return; }
    if (e.key !== 'Tab') e.stopImmediatePropagation(); /* 입력 중 글자 · 화살표 · Ctrl+Z가 SB 화면 단축키로 넘어가지 않게 */
  }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 'mk-id-in' && e.target.getAttribute('aria-invalid')) idErr(''); });
  /* 화면 정보 표는 화면별 꾸미기(decorate)가 따로 그림 → 그려진 뒤 연필을 붙임(이미 있으면 그대로 — 바뀜 감시가 되풀이하지 않음) */
  let idQ = 0;
  new MutationObserver(() => { if (!idQ) idQ = requestAnimationFrame(() => { idQ = 0; idPaint(); }); }).observe(document.getElementById('viewer') || document.body, { childList: true, subtree: true });"""
P18 = [(P18_AT, P18_AT + P18_JS)]

def run(outd, sian='7'):
    cssd = os.path.join(outd, 'css')
    # 1) 토큰
    tp = os.path.join(cssd, 'tokens.css')
    tok = open(tp).read()
    assert '/* ── 9. 시안' not in tok, '이미 9번 구역이 있음(두 번 덧붙임)'
    toc = '   8. 부분 범위 토큰(.hx-pop · .shell)\n'
    assert tok.count(toc) == 1, '차례 줄이 바뀜'
    add = open(os.path.join(D, 'sian%s-tokens.css' % sian)).read()
    assert add.lstrip().startswith('/* ── 9. 시안 %s' % sian), ('토큰 파일 머리가 시안 번호와 다름', sian)
    rs, n1, nd = restore(tok, add)  # 시안 6 tokens.css(9번 구역 붙이기 전)에서 만듦
    tok = tok.replace(toc, toc + TOC9[sian])
    tok = tok.rstrip('\n') + '\n' + add + rs
    open(tp, 'w').write(tok)
    print('[sian7] SB 시안 미리보기 되돌림 토큰: 라이트 %d · 다크 %d' % (n1, nd))
    # 2) 포인트 바탕 위 글자
    used_all, n = set(), {}
    for nm in ('studio', 'layout'):
        p = os.path.join(cssd, nm + '.css')
        css, hits, used = rewrite(open(p).read(), nm, ON_BRAND)
        open(p, 'w').write(css)
        used_all |= used; n[nm] = len(hits)
        if os.environ.get('V'):
            for h in hits: print('  [sian7]', nm, h)
    # 3) 9-5: SB 화면 카드 — 블록만 테두리로 감쌈(화면 정보 표 · 화면 제목 줄은 안 감쌈) — 시안 7 · 8 같은 글, layout.css 끝에 붙임
    lp = os.path.join(cssd, 'layout.css')
    lay = open(lp).read()
    assert '/* ── 9-5.' not in lay, '이미 9-5가 있음(두 번 덧붙임)'
    fix = open(os.path.join(D, 'sian78-layout.css')).read().replace('§', ''.join(':not(#_%s)' % c for c in 'abcdefghijklmnop'))
    open(lp, 'w').write(lay.rstrip('\n') + '\n' + fix)
    # 4) 시안 A · B 전용 동작(ds/sian78.js · 12/07 댓글 'SB 화면 확대 시 에이전트 닫고 전체로') — 페이지 끝(</body> 앞)에 붙임
    hp = os.path.join(outd, 'sbstudio-sian%s.html' % sian)
    pg = open(hp).read()
    assert 'id="s78-js"' not in pg, '이미 시안 A · B 스크립트가 있음(두 번 덧붙임)'
    i = pg.rindex('</body>')
    pg = pg[:i] + '<script id="s78-js">\n' + open(os.path.join(D, 'sian78.js')).read() + '</script>\n' + pg[i:]
    # 5) 화면 정보 표 '제공 채널' 값: 배지(.s5-chb → DS Badge)로 감싸지 않고 다른 칸(화면명 · 화면 경로 · 화면 ID)처럼 글자로
    #    (12/08 컨펌 페이지 댓글 4e4db765 '꼭 뱃지로 해야 해? 그냥 글자로 넣으면 안 되나?' — 전: 12/07 연보라 배지)
    #    채널이 여럿이면(· , / 로 나뉜 값) ' · '로 이어 한 줄. 값이 같으면 다시 쓰지 않음(관찰자 되풀이 방지)
    old5 = ("        v.innerHTML = s.split(/\\s*[·,\\/]\\s*/).filter(Boolean).map(function (x) { return '<span class=\"s5-chb\">' + x.replace(/[&<>\"]/g, "
            "function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;' }[c]; }) + '</span>'; }).join('');")
    assert pg.count(old5) == 1, ('제공 채널 배지로 감싸는 줄을 못 찾음', pg.count(old5))
    pg = pg.replace(old5, "        var nt = s.split(/\\s*[·,\\/]\\s*/).filter(Boolean).join(' · '); if (nt !== s) v.textContent = nt;")
    # 6) 모달 · 다이얼로그 아래 CTA 버튼 높이 48(DS Button xlarge = 포털 Modal · Dialog 규격) → 40(large) (12/07 요청 '모달 내 cta 버튼 40px · 시안 7 · 8 둘 다')
    #    대상 = 창 아래 버튼뿐: 글로 적힌 버튼 17개(공통 안내 창 · UI 변경 저장 확인 · 기획 문서 4종 · 같은 메뉴 SB 연계 · 현업 확인 공유 · 스토리보드 가져오기
    #    · 아틀라스 결과 확인 · IA 삭제 확인 · 케이스 ID 발급) + DS 대응 줄 2개(새 SB 만들기 · 업무 미리보기) + SB 삭제 확인 창(DSM.button 기본 xlarge → size 'large')
    #    DSM 기본값 · 크기 표(SIZES · SZ · ALLOW_S) · 아이콘 크기 규칙 · CSS 선택자는 그대로. 시안 6 · 공용 원본(ds/convert.py · dsm.py · dsup.js)은 안 고침
    n6 = len(re.findall(r'(?<= )ds-button--xlarge(?=["\\ ])', pg))
    assert n6 == 17, ('모달 아래 xlarge 버튼 수가 다름', n6)
    pg = re.sub(r'(?<= )ds-button--xlarge(?=["\\ ])', 'ds-button--large', pg)
    for a in ("['#mk-new .mk-nw-sub > .mk-btn.pri', 'square', 'primary', 'xlarge'],",
              "['#mk-new .mk-nw-sub > .mk-btn, .mk-pv-f > .mk-btn', 'square', 'secondary', 'xlarge'],"):
        assert pg.count(a) == 1, ('모달 아래 버튼 DS 대응 줄을 못 찾음', a)
        pg = pg.replace(a, a.replace("'xlarge'],", "'large'],"))
    for a in ("DSM.button({ app: 'base', label: '취소', cls: 'ds-dialog__secondaryAction'",
              "DSM.button({ app: 'danger', label: '삭제', cls: 'ds-dialog__primaryAction'"):
        assert pg.count(a) == 1, ('SB 삭제 확인 창 버튼을 못 찾음', a)
        pg = pg.replace(a, a.replace('DSM.button({ ', "DSM.button({ size: 'large', "))
    for a, b in (("포털 Modal 아래 버튼(xlarge 48 · ", "포털 Modal 아래 버튼(시안 A · B는 large 40 — 12/07 요청 · "),
                 ("취소(base) · 삭제(danger) xlarge 반반", "취소(base) · 삭제(danger) large 40 반반(시안 A · B · 12/07 요청)")):
        assert pg.count(a) == 1, ('주석을 못 찾음', a)
        pg = pg.replace(a, b)
    # 7) 대문 카드 버튼: 'BO Studio 시작'(DS Button secondary · 테두리)도 'BSS Studio 시작'처럼 primary(면)로
    #    (12/09 시안 7 댓글 68ce6f3d '버튼 면으로 다 해죠'). 크기 medium · 누를 때 동작('PoC에 없는 화면' 안내)은 그대로
    old7 = "['.mk-gt-go.is-sub', 'square', 'secondary', 'medium'],"
    assert pg.count(old7) == 1, ('대문 BO Studio 시작 버튼 대응 줄을 못 찾음', pg.count(old7))
    pg = pg.replace(old7, "['.mk-gt-go.is-sub', 'square', 'primary', 'medium'],")
    # (8) 댓글 d7dc246d '삭제 아이콘으로': 업무 목록 탭 줄 오른쪽 '삭제' 글자 버튼 → DS Button iconPlain large(line/delete, 줄 휴지통과 같은 아이콘)
    #     툴팁은 아이콘 버튼 공통 툴팁(aria-label '내가 만든 SB 삭제'). 삭제 모드에서는 끝내는 '완료'(text · accent) 글자 버튼 그대로
    old8a = "DSM.button({ type: 'text', app: 'base', label: '삭제', cls: 'sb-delmode-b', attrs: 'aria-label=\"내가 만든 SB 삭제\" aria-controls=\"mk-sb-tree\"' })"
    assert pg.count(old8a) == 1, ('삭제 모드 버튼 생성 줄을 못 찾음', pg.count(old8a))
    pg = pg.replace(old8a, "DSM.button({ type: 'iconPlain', size: 'large', aria: '내가 만든 SB 삭제', icon: 'line/delete', cls: 'sb-delmode-b', attrs: 'aria-controls=\"mk-sb-tree\"' })")
    old8b = ("    var lb = on ? '완료' : '삭제', al = on ? '삭제 완료' : '내가 만든 SB 삭제', l = mb.querySelector('.ds-button__label');\n"
             "    if (l && l.textContent !== lb) DSM.setLabel(mb, lb);\n"
             "    if (mb.getAttribute('aria-label') !== al) mb.setAttribute('aria-label', al);\n"
             "    if (mb.classList.contains('ds-button--accent') !== on) { mb.classList.toggle('ds-button--accent', on); mb.classList.toggle('ds-button--base', !on); }")
    assert pg.count(old8b) == 1, ('삭제 모드 버튼 바꿈 줄을 못 찾음', pg.count(old8b))
    pg = pg.replace(old8b,
             "    var al = on ? '삭제 완료' : '내가 만든 SB 삭제';\n"
             "    if (mb.classList.contains('ds-button--text') !== on) { var t8 = document.createElement('div'); t8.innerHTML = on ? DSM.button({ type: 'text', app: 'accent', label: '완료', cls: 'sb-delmode-b' }) : DSM.button({ type: 'iconPlain', size: 'large', aria: al, icon: 'line/delete', cls: 'sb-delmode-b' }); mb.className = t8.firstChild.className; mb.innerHTML = t8.firstChild.innerHTML; }\n"
             "    if (mb.getAttribute('aria-label') !== al) mb.setAttribute('aria-label', al);")
    # (9) 댓글 8313b180: 대문 BO admin 카드 설명 글 — '정책서에서 기능과 화면을 뽑아 BO(백오피스, 내부 운영 화면)·채널 화면 SB 작성'
    #     → '정책서에서 기능과 화면을 뽑아 BO채널 화면 SB 작성'(댓글 글 그대로)
    old9 = '<p class="mk-gt-d">정책서에서 기능과 화면을 뽑아 BO(백오피스, 내부 운영 화면)·채널 화면 SB 작성</p>'
    assert pg.count(old9) == 1, ('대문 BO 카드 설명 글을 못 찾음', pg.count(old9))
    pg = pg.replace(old9, '<p class="mk-gt-d">정책서에서 기능과 화면을 뽑아 BO채널 화면 SB 작성</p>')
    # (10) 12/10 갈라진 세션('시안 7')이 게시본에 바로 올린 v74 변경을 원본으로 옮김(게시본 1796865734-d7e0 기준 · 내용은 그 세션 것 그대로)
    #      메모 6120b8a5 최근 작업 SB에 BO 줄(Tag info) · 댓글 9c315271 진행 카드 아래 버튼 줄 → 대화 머리 아이콘 단추(#mk-ch-v)
    #      댓글 ac50a876 진행 상태 카드 — 넓을 때(대화만)도 머리를 눌러 접고 펼침
    for a10, b10 in P10:
        assert pg.count(a10) == 1, ('v74 옮김 자리를 못 찾음', a10[:80], pg.count(a10))
        pg = pg.replace(a10, b10)
    for a11, b11 in P11:
        assert pg.count(a11) == 1, ('v81 옮김 자리를 못 찾음', a11[:80], pg.count(a11))
        pg = pg.replace(a11, b11)
    # (12) v82(12/10) 새 SB 만들기 댓글 52eca20f(파일 첨부 = 대화 입력창 첨부와 같은 둥근 + 아이콘 단추 · 같은 16종 형식) · dfcc51de('열기' → DS 글자 단추 '모두 펼치기')
    for a12, b12 in P12:
        assert pg.count(a12) == 1, ('v82 자리를 못 찾음', a12[:80], pg.count(a12))
        pg = pg.replace(a12, b12)
    # (13) v83(12/10) 댓글 1f4a56e9 업무 목록 최소 폭 350(패널 기준)
    for a13, b13 in P13:
        assert pg.count(a13) == 1, ('v83 자리를 못 찾음', a13[:80], pg.count(a13))
        pg = pg.replace(a13, b13)
    # (14) v84(12/10) 실행 취소 · 다시 실행 아이콘 크기를 다른 도구 아이콘과 맞춤
    for a14, b14 in P14:
        assert pg.count(a14) == 1, ('v84 아이콘 자리를 못 찾음', a14[:80], pg.count(a14))
        pg = pg.replace(a14, b14)
    # (15) 갈라진 세션 게시본(1796875314-88fe) 변경: 댓글 9f1b0d3d '편집 방법' 단추 삭제
    for a15, b15 in P15:
        assert pg.count(a15) == 1, ('편집 방법 단추 자리를 못 찾음', a15[:80], pg.count(a15))
        pg = pg.replace(a15, b15)
    # (16) v86 업무 목록 두 줄(SB 이름 · 'SB ID · 화면 n개')
    for a16, b16 in P16:
        assert pg.count(a16) == 1, ('v86 업무 목록 줄 자리를 못 찾음', a16[:80], pg.count(a16))
        pg = pg.replace(a16, b16)
    # (17) 갈라진 세션 v86: 댓글 32e11bcd SB 화면 ↔ 대화 사이 틈 끌기
    for a17, b17 in P17:
        assert pg.count(a17) == 1, ('틈 끌기 자리를 못 찾음', a17[:80], pg.count(a17))
        pg = pg.replace(a17, b17)
    # (18) v88: 화면 정보 표 '화면 ID' 바꾸기(댓글 5d0c3a77)
    for a18, b18 in P18:
        assert pg.count(a18) == 1, ('화면 ID 바꾸기 자리를 못 찾음', a18[:80], pg.count(a18))
        pg = pg.replace(a18, b18)
    open(hp, 'w').write(pg)
    miss = [ON_BRAND[i] for i in range(len(ON_BRAND)) if i not in used_all]
    assert not miss, ('ON_BRAND 선택자를 못 찾음', miss)
    print('[sian7] 토큰 9번 구역 붙임 · 포인트 바탕 위 글자 토큰 교체', n, '· 목록(부모 바탕)', len(ON_BRAND))
