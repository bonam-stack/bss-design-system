import dsm  # DS 마크업 도우미
# 시안 6: 본체(s5) 코드에 붙이는 작은 연결. 각 기준 문구가 꼭 한 번 있어야 함(없으면 빌드 멈춤)
import re, json

def _svg_in(path):
    v = open(path).read()
    return re.sub(r'^.*?<svg[^>]*>|</svg>\s*$', '', v.strip(), flags=re.S).replace('\n', '')

def _one(s, old, new):
    n = s.count(old)
    assert n == 1, ('patch6 기준 문구 %d번: %r' % (n, old[:70]))
    return s.replace(old, new, 1)

def run(s, delete_svg):
    # 1) 위쪽 '내 할 일' → '내 알림', 아이콘은 포털 filled/bell(포털에 line 종 아이콘 없음)
    #    댓글 5df402bd(12/04): 포털에 라인 종이 없어(Filled Bell뿐) 임시 라인 종을 그림. 포털 Filled Bell 비례 · 다크 모드 달과 같은 방식(16 격자 · 선 1 · 둥근 끝)
    #    디자이너가 포털에 라인 종을 올리면 교체. DS 미사용 표시 '임시 아이콘' 줄에 종 추가(아이콘만 주황 점선, 단추는 '알림 단추' 빨간 점선 그대로)
    bell_line = ('<path d="M2.2 12.4C3.2 11.5 4 10 4 7.3a4 4 0 0 1 8 0c0 2.7.8 4.2 1.8 5.1Z M8 3.3V1.9 M6.5 13.9a1.5 1.5 0 0 0 3 0" '
                 'fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>')
    s = _one(s, '["header.top .td-b", "line/check-box"]', '["header.top .td-b", "draft/bell"]')
    s = _one(s, '  var ICONS = {', '  var ICONS = {"draft/bell": ' + json.dumps({'vb': '0 0 16 16', 'in': bell_line}, ensure_ascii=False) + ', ')
    s = _one(s, "'임시 아이콘 · Claude 1차(달 · 비교", "'임시 아이콘 · Claude 1차(달 · 종 · 비교")
    s = _one(s, "['header.top .dm-b, .ud-b", "['header.top .dm-b, header.top .td-b > svg, .ud-b")
    s = s.replace('내 할 일', '내 알림')

    # 2) 내 업무 SB 삭제 · 되돌리기(업무 영역 1뎁스는 지우지 않음). 지운 SB 키는 localStorage 'bss-poc01-sbusr'의 del
    s = _one(s, "    if (u && u.ovr && typeof u.ovr === 'object' && !Array.isArray(u.ovr)) usr.ovr = u.ovr;",
             "    if (u && u.ovr && typeof u.ovr === 'object' && !Array.isArray(u.ovr)) usr.ovr = u.ovr;\n"
             "    if (u && Array.isArray(u.del)) usr.del = u.del.filter(x => typeof x === 'string'); /* 시안 6: 지운 SB 키 */")
    s = _one(s, "  const ovr = (key, o) => { usr.ovr[key] = Object.assign({}, usr.ovr[key], o); saveUsr(); };",
             "  /* 시안 6: 지운 SB는 목록에서 뺌 */\n"
             "  (usr.del || []).forEach(k => { const i = SB.findIndex(r => r.key === k); if (i >= 0) SB.splice(i, 1); });\n"
             "  const ovr = (key, o) => { usr.ovr[key] = Object.assign({}, usr.ovr[key], o); saveUsr(); };")
    s = _one(s, "  function sbRow(r) {",
             "  /* 시안 6: SB 줄 삭제 단추(업무 영역 1뎁스에는 없음). 내가 만든 SB만 삭제, AI가 분석하거나 화면을 만드는 중이면 잠금 */\n"
             "  const busy6 = r => r.st === 'analyzing' || r.st === 'generating';\n"
             "  /* 내 업무 · 전체 업무 공통. 남이 만든 SB는 삭제 기능이 없어 휴지통을 그리지 않음 */\n"
             "  const why6 = r => busy6(r) ? 'AI 작업 중인 SB · 작업이 끝난 뒤 삭제 가능' : '';\n"
             "  /* DS Button iconPlain small(휴지통). 잠긴 SB는 disabled + 이유(data-sb-why · 툴팁) */\n"
             "  const delB6 = r => { if (!mine(r)) return ''; const w = why6(r); return `" + dsm.button(type='iconPlain', size='medium', aria='${esc(r.title)} 삭제', icon_name='line/delete', cls='sb-del-b', attrs='data-sb-del="${esc(r.key)}"${w ? ` disabled data-sb-why="${esc(w)}"` : \' data-sb-title="SB 삭제"\'}') + "`; };\n"
             "  function sbRow(r) {")
    s = _one(s, "<span class=\"st ${cl}\">${esc(lb)}</span></button></li>`;",
             "<span class=\"st ${cl}\">${esc(lb)}</span></button>${delB6(r)}</li>`;")
    s = _one(s, "    ul.innerHTML = html || `<li class=\"mk-none\">${qq ? '검색에 맞는 SB 없음' : tab === 'mine' ? '내가 만든 SB 없음' : 'SB 없음'}</li>`;",
             "    const rs6 = !qq && (usr.del || []).length ? `<li class=\"sb-del-rs\">" + dsm.button('삭제한 SB ${usr.del.length}개 되돌리기', 'text', 'base', attrs='data-sb-rs="all"', cls='sb-del-rs__b') + "</li>` : '';\n"
             "    ul.innerHTML = (html || `<li class=\"mk-none\">${qq ? '검색에 맞는 SB 없음' : tab === 'mine' ? '내가 만든 SB 없음' : 'SB 없음'}</li>`) + rs6;")
    s = _one(s, "  window.mkTree = {",
             "  window.mkTree = {\n"
             "    /* 시안 6: SB 삭제. 지운 SB 정보(되돌리기용) 또는 null. 열려 있던 SB면 was = true */\n"
             "    removeSB(k) {\n"
             "      const i = SB.findIndex(r => r.key === String(k)); if (i < 0) return null;\n"
             "      const r = SB[i]; if (!mine(r) || busy6(r)) return null;\n"
             "      SB.splice(i, 1); usr.del = (usr.del || []).filter(x => x !== r.key).concat(r.key); saveUsr();\n"
             "      const was = sel === r.key; if (was) sel = null;\n"
             "      render(); if (was) tellSB();\n"
             "      return { key: r.key, title: r.title, area: r.area, n: r.n, was };\n"
             "    },\n"
             "    /* 시안 6: 지운 SB 되돌리기(키 또는 'all'). 원래 순서 자리로 돌아감. 되돌린 수 */\n"
             "    restoreSB(k) {\n"
             "      const keys = k === 'all' ? (usr.del || []).slice() : [String(k)]; let n = 0;\n"
             "      const src = (D.sb || []).filter(ok).map(norm).concat(usr.add);\n"
             "      keys.forEach(key => {\n"
             "        usr.del = (usr.del || []).filter(x => x !== key); if (byKey(key)) return;\n"
             "        const f = src.find(r => r.key === key); if (!f) return;\n"
             "        const r = Object.assign({}, f), o = usr.ovr[key];\n"
             "        if (o && typeof o === 'object') { if (ST[o.st]) r.st = o.st; if (o.n != null && isFinite(+o.n)) r.n = +o.n; if (typeof o.private === 'boolean') r.private = o.private; if (typeof o.title === 'string' && o.title.trim()) r.title = o.title.trim(); }\n"
             "        SB.push(r); n++;\n"
             "      });\n"
             "      const L = src.map(r => r.key), ix = key => { const i = L.indexOf(key); return i < 0 ? L.length : i; };\n"
             "      SB.sort((a, b) => ix(a.key) - ix(b.key));\n"
             "      saveUsr(); render(); return n;\n"
             "    },\n"
             "    deleted: () => (usr.del || []).length,\n"
             "    /* 시안 6(댓글 3f0c95c7 · 12/04): 내 업무 '삭제' 버튼 · 볼 수 있는 내 SB 수(0이면 버튼 흐림 · 삭제 모드 끝) */\n"
             "    mineN: () => SB.filter(r => canSee(r) && mine(r)).length,")
    # 열린 SB를 지운 뒤 빈 화면(로그인 뒤 처음)으로 돌아가기
    s = _one(s, "  function base() {\n    S = blank();",
             "  window.mkBase6 = () => base(); /* 시안 6: 열린 SB를 지운 뒤 빈 화면으로 */\n  function base() {\n    S = blank();")

    # 3) 화면 목록 확인: 줄 끌어 옮기기(j번 줄을 k번 자리로). ↑↓ 단추는 그대로
    s = _one(s, "    if (a === 'del') { sl.del.push(sl.rows.splice(j, 1)[0]);",
             "    if (a === 'mv') { const k = +b.dataset.slTo; if (!sl.rows[j] || !(k >= 0) || k >= sl.rows.length || k === j) return; const r = sl.rows.splice(j, 1)[0]; sl.rows.splice(k, 0, r); repaint(i); cardPaint(); return; } /* 시안 6: 줄 끌기 */\n"
             "    if (a === 'del') { sl.del.push(sl.rows.splice(j, 1)[0]);")
    s = _one(s, '<div class="mk-sl21-ad"><button type="button" class="pill" data-sl="add">+ 화면 추가</button>',
             '<div class="mk-sl21-ad"><button type="button" class="pill" data-sl="add">+ 화면 추가</button><span class="sb-sl-hint">줄을 끌어 순서 변경</span>')

    # 4) IA 삭제 확인 창: '삭제'(되돌릴 수 없음)는 DS Dialog 규격대로 danger, '미분류로 옮기기'는 primary
    s = _one(s, "    const ok = $('mk-ia-del-ok'); ok.querySelector('.ds-button__label').textContent = k ? '미분류로 옮기기' : '삭제';",
             "    const ok = $('mk-ia-del-ok'); ok.querySelector('.ds-button__label').textContent = k ? '미분류로 옮기기' : '삭제';\n"
             "    ok.classList.toggle('ds-button--danger', !k); ok.classList.toggle('ds-button--primary', !!k); /* 시안 6: 삭제는 danger */")

    # 5) 떠 있는 창 여러 개(v38 '내용 확인' 복사본 창): 시안 6에서 상자가 DS Modal로 바뀌어 옛 .modal-c를 찾다 에러 나던 것
    s = _one(s, "const mb=m.querySelector('.modal-c'),cb=c.querySelector('.modal-c');",
             "const mb=m.querySelector('.ds-modal__root'),cb=c.querySelector('.ds-modal__root');")

    # 6) 내 업무 머리 설명 문구 삭제(댓글 0b1b6c25 · 12/04). 설명이 빈 묶음은 문구 칸 · title을 그리지 않음. 전체 업무 '업무 영역 11종'은 그대로
    s = _one(s, ' title="${sub}"><span class="mk-tt-t">${nm}</span><span class="mk-tt-s">${sub}</span>',
             "${sub ? ` title=\"${sub}\"` : ''}><span class=\"mk-tt-t\">${nm}</span>${sub ? `<span class=\"mk-tt-s\">${sub}</span>` : ''}")
    s = _one(s, "tt('mine', '내 업무', '내가 만든 SB가 있는 업무 영역')", "tt('mine', '내 업무', '')")

    # 7) 업무 영역 줄 SB 수: 'SB 2' 태그 → 숫자만 짧은 글자(댓글 71d30a85 · 12/04). 'SB n개'는 줄 title에 그대로
    s = _one(s, "<span class=\"mk-sbn${rows.length ? '' : ' is-zero'}\">SB ${rows.length}</span>",
             "<span class=\"mk-sbn${rows.length ? '' : ' is-zero'}\">${rows.length}</span>")

    # 8) 새 SB 만들기 업무자료 줄: '열기'(디렉토리 모두 펼치기)와 '버전업만' 자리 바꿈(댓글 5a82cf78 · 12/04) → 검색 · 기준 · 버전업만 · 열기
    pat = re.compile(r'(      `<button type="button" class="mk-btn mk-ws-b" data-mk="fold-all" id="mk-nw-fa"></button>)` \+\n(      `<button type="button" class="mk-btn mk-ws-r[^\n]*?</button>)</div>` \+\n')
    s, n = pat.subn(lambda m: m.group(2) + '` +\n' + m.group(1) + '</div>` +\n', s)
    assert n == 1, ('patch6 업무자료 줄 버튼', n)

    # 9) 포털에 없는 아이콘 1차(검수 기준 '아이콘 메타포' · 12/04): 포털 라인 규격(16 격자 · 선 1 · 둥근 끝)으로 그림
    #    실행 취소 · 다시 실행(둥근 화살표 Retry가 새로 고침으로 읽힘)
    #    (v32 · 댓글 4d79e2a8: SB 화면 도구 줄 '산출물로 그리기'는 그리기가 아니라 내보내기 → 이름 '내보내기', 아이콘 포털 line/upload. 임시 펜촉 아이콘은 뺌)
    #    입력 자료(겹친 종이가 복사로 읽힘 → 폴더) · 화면 맞춤([ ]가 전체 화면으로 읽힘 → 모서리 + 안쪽 화면) · 디스크립션((i)가 옆 (?)와 겹침 → 문서)
    #    'DS 미사용 표시' 임시 아이콘 줄에 올림(주황 점선). 디자이너가 포털에 올리면 교체
    def _ln(*ds):
        return ''.join('<path d="%s" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"/>' % d for d in ds)
    NEW = {
        'draft/undo': _ln('M5.5 9 2.5 6l3-3', 'M2.5 6H10a3.25 3.25 0 0 1 0 6.5H7'),
        'draft/redo': _ln('M10.5 9 13.5 6l-3-3', 'M13.5 6H6a3.25 3.25 0 0 0 0 6.5H9'),
        'draft/folder': _ln('M1.5 4v8a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1H8L6.5 3h-4a1 1 0 0 0-1 1Z'),
        'draft/fit': _ln('M1.5 5V2.5a1 1 0 0 1 1-1H5', 'M11 1.5h2.5a1 1 0 0 1 1 1V5', 'M14.5 11v2.5a1 1 0 0 1-1 1H11', 'M5 14.5H2.5a1 1 0 0 1-1-1V11',
                         'M5.5 5.5h5a.5.5 0 0 1 .5.5v4a.5.5 0 0 1-.5.5h-5a.5.5 0 0 1-.5-.5V6a.5.5 0 0 1 .5-.5Z'),
        'draft/description': _ln('M3.5 1.5h9a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z', 'M5.5 5h5', 'M5.5 8h5', 'M5.5 11h3'),
    }
    s = _one(s, '  var ICONS = {', '  var ICONS = {' + ''.join(json.dumps(k) + ': ' + json.dumps({'vb': '0 0 16 16', 'in': v}, ensure_ascii=False) + ', ' for k, v in NEW.items()))
    s = _one(s, '[".ud-b[aria-label=\\"실행 취소\\"]", "line/retry"]', '[".ud-b[aria-label=\\"실행 취소\\"]", "draft/undo"]')
    s = _one(s, '[".ud-b[aria-label=\\"다시 실행\\"]", "line/retry"]', '[".ud-b[aria-label=\\"다시 실행\\"]", "draft/redo"]')
    s = _one(s, '[".mk-sx-tg[aria-label=\\"입력 자료\\"]", "draft/files"]', '[".mk-sx-tg[aria-label=\\"입력 자료\\"]", "draft/folder"]')
    s = _one(s, '[".mk-sx-tg.dsc-tg", "line/info"]', '[".mk-sx-tg.dsc-tg", "draft/description"]')
    s = _one(s, '[".status .ln .ic, .gf-ck, .gd-ck, .gr-n", "line/check"]',
             '[".status .ln .ic, .gf-ck, .gd-ck, .gr-n", "line/check"], [".s5-outb", "line/upload"], ["[aria-label=\\"화면 맞춤\\"]", "draft/fit"]')
    #    표시 규칙은 DS 버튼(ds-…__root)을 건너뛰므로 버튼 안 아이콘(svg)에 표시. 전부터 있던 달 · 비교 · 자물쇠 · 캔버스 · 입력 자료도 같은 이유로 안 보이던 것 함께 고침
    s = _one(s, "['header.top .dm-b, header.top .td-b > svg, .ud-b[aria-label*=\"비교\"], .mk-lock, [aria-label=\"SB 캔버스\"], .mk-sx-bar .mk-sx-tg[aria-label=\"입력 자료\"]'",
             "['header.top .dm-b svg.dm-moon, header.top .td-b > svg, .ud-b[aria-label*=\"비교\"] svg, .mk-lock svg, svg.mk-lock, [aria-label=\"SB 캔버스\"] svg, .mk-sx-bar .mk-sx-tg[aria-label=\"입력 자료\"] svg, "
             ".ud-b[aria-label=\"실행 취소\"] svg, .ud-b[aria-label=\"다시 실행\"] svg, [aria-label=\"화면 맞춤\"] svg, .mk-sx-tg.dsc-tg > svg'")
    s = _one(s, '캔버스 · 자료 묶음)', '캔버스 · 자료 폴더 · 실행 취소 · 다시 실행 · 화면 맞춤 · 디스크립션)')
    # 10) v31 · 12/04
    #  a) 왼쪽 업무 목록 '내 업무 · 전체 업무' 묶음(아코디언) → DS Tabs underline medium(사용자 '우리 탭으로'). 전환은 기존 data-mk-tab 그대로.
    #     묶음 머리 · SB 수 · '업무 영역 11종'은 탭에 자리가 없어 뺌. ← → · Home · End로 탭 이동(바로 전환). 묶음 = role=tabpanel
    #  b) 목록 아래 출처 문구('예시 SB(… 목업 자료 기준) · 업무 영역 › SB') 삭제(댓글 845d4b5e)
    #  c) 화면 목록 확인 '+ 화면 추가'를 표 위 도구 줄로(표 기능 · 사용자 요청). 왼쪽 끌기 안내 · 되돌리기, 오른쪽 화면 추가
    pat = re.compile(r"  const tt = \(k, nm, sub\) => [^\n]*\n[^\n]*\n[^\n]*\n")
    s, n = pat.subn(lambda m: "  const tt = k => `<section class=\"mk-tt mk-tt-${k}\" role=\"tabpanel\" id=\"mk-tp-${k}\" aria-labelledby=\"mk-tab-${k}\">` +\n"
                    "    `<div class=\"mk-tt-b\" id=\"mk-tt-b-${k}\"></div></section>`;\n", s)
    assert n == 1, ('patch6 tt', n)
    s = _one(s, "tt('mine', '내 업무', '') + tt('all', '전체 업무', '업무 영역 11종')", "tt('mine') + tt('all')")
    s = _one(s, "    '<div class=\"mk-tts\">' + tt('mine') + tt('all') + '</div>' +",
             "    '<div class=\"mk-sb-tabbar\">' + DSM.tabs([{ label: '내 업무', attrs: 'id=\"mk-tab-mine\" data-mk-tab=\"mine\" aria-controls=\"mk-tp-mine\"', selected: tab === 'mine' },\n"
             "      { label: '전체 업무', attrs: 'id=\"mk-tab-all\" data-mk-tab=\"all\" aria-controls=\"mk-tp-all\"', selected: tab === 'all' }], 'underline', 'medium', 'aria-label=\"업무 목록\"') + '</div>' +\n"
             "    '<div class=\"mk-sb-stf\" role=\"group\" aria-label=\"내 업무 진행 상태\">' + [['all', '전체'], ['ing', '진행중'], ['done', '완료']].map(([k, nm]) => DSM.filterChip(nm, stf === k, 'small', `data-mk-stf=\"${k}\"`)).join('') + '</div>' +\n"
             "    '<div class=\"mk-tts\">' + tt('mine') + tt('all') + '</div>' +")
    s = _one(s, "</ul>' +\n    '<p class=\"mk-sb-src\">예시 SB(' + esc(D.at || '') + ' 목업 자료 기준) · 업무 영역 › SB</p>';", "</ul>';")
    s = _one(s, "    sec.querySelectorAll('[data-mk-tab]').forEach(b => b.setAttribute('aria-expanded', String(b.dataset.mkTab === tab)));",
             "    sec.querySelectorAll('[role=\"tab\"][data-mk-tab]').forEach(b => { if (b.dataset.mkTab === tab && b.getAttribute('aria-selected') !== 'true') DSM.selectTab(b); });")
    s = _one(s, "    /* 묶음 머리 SB 수: 내 업무 = 볼 수 있는 내 SB, 전체 업무 = 볼 수 있는 SB 전부 */\n    const vis = SB.filter(canSee);\n"
                "    sec.querySelector('#mk-tt-n-mine').textContent = `SB ${vis.filter(mine).length}`;\n    sec.querySelector('#mk-tt-n-all').textContent = `SB ${vis.length}`;\n", "")
    s = _one(s, "  sec.addEventListener('click', e => {\n    const tb = e.target.closest('[data-mk-tab]');",
             "  /* 탭(내 업무 · 전체 업무): ← → · Home · End로 옮기며 바로 전환 */\n  sec.addEventListener('keydown', e => {\n"
             "    const t = e.target.closest && e.target.closest('[role=\"tab\"][data-mk-tab]'); if (!t) return;\n"
             "    const all = [...t.parentElement.querySelectorAll('[role=\"tab\"]')], i = all.indexOf(t), n = all.length;\n"
             "    const j = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];\n"
             "    if (j === undefined) return;\n    e.preventDefault(); all[j].focus(); all[j].click();\n  });\n"
             "  sec.addEventListener('click', e => {\n    const tb = e.target.closest('[data-mk-tab]');")
    pat = re.compile(r"(      `<div class=\"mk-sl21-tw\">[^\n]*\n      `<tbody>[^\n]*\n)      `<div class=\"mk-sl21-ad\">(<button type=\"button\" class=\"pill\" data-sl=\"add\">\+ 화면 추가</button>)(<span class=\"sb-sl-hint\">줄을 끌어 순서 변경</span>)` \+\n(      \(sl\.del\.length \? [^\n]*? : ''\)) \+ '</div>' \+\n")
    s, n = pat.subn(lambda m: "      `<div class=\"mk-sl21-ad\">" + m.group(3) + "` +\n" + m.group(4) + " + '" + m.group(2) + "</div>' +\n" + m.group(1), s)
    assert n == 1, ('patch6 화면 추가 위로', n)
    # 11) v32 · 12/04 SB 화면 도구 줄 '산출물로 그리기' → '내보내기'(댓글 4d79e2a8 · 그리기가 아니라 내보내기). 이름표(aria-label) · 툴팁만 바꿈,
    #     펼친 메뉴 항목(Figma로 그리기 · HTML 목업으로 그리기)과 동작은 그대로
    s = _one(s, "iconize(ob, 'out', '산출물로 그리기'); ob.dataset.tip = '산출물로 그리기 (Figma · HTML 목업)';",
             "iconize(ob, 'out', '내보내기'); ob.dataset.tip = '내보내기 (Figma · HTML 목업)';")
    # 12) v32 · 12/04 업무 목록
    #  a) 검색 칸을 탭 위(맨 위)로 · 검색은 두 탭 공통(댓글 b4c17250). 검색 중이면 탭마다 맞는 SB 수(DS Tabs countBadge)
    #  b) 내 업무 아래 진행 상태 거름: 전체 · 진행중(완료 아닌 모든 상태) · 완료(댓글 361f82d5). DS FilterChip small, 내 업무 탭에서만, 고른 값 기억
    s = _one(s, "  let tab = get(LS.tab, 'mine'); if (tab !== 'mine' && tab !== 'all') tab = 'mine';",
             "  let tab = get(LS.tab, 'mine'); if (tab !== 'mine' && tab !== 'all') tab = 'mine';\n"
             "  let stf = get('bss-poc01-sbstf', 'all'); if (!['all', 'ing', 'done'].includes(stf)) stf = 'all'; /* 내 업무 진행 상태 거름(v32) */\n"
             "  const okSt = r => stf === 'all' || (r.st === 'done') === (stf === 'done');")
    s = _one(s, "    const list = SB.filter(r => canSee(r) && (tab === 'all' || mine(r)));",
             "    sec.querySelector('.mk-sb-stf').hidden = tab !== 'mine';\n"
             "    sec.querySelectorAll('[data-mk-stf]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mkStf === stf)));\n"
             "    const list = SB.filter(r => canSee(r) && (tab === 'all' || (mine(r) && okSt(r))));")
    s = _one(s, "tab === 'mine' ? '내가 만든 SB 없음'", "tab === 'mine' ? (stf === 'done' ? '완료한 내 SB 없음' : stf === 'ing' ? '진행중인 내 SB 없음' : '내가 만든 SB 없음')")
    s = _one(s, "    sec.dataset.sum = `업무 영역 ${nArea}개 · SB ${nSb}개`;",
             "    /* 검색 중: 탭마다 맞는 SB 수(내 업무는 진행 상태 거름 반영). 검색어가 없으면 숫자 없음 */\n"
             "    const hit = r => !qq || r.title.toLowerCase().includes(qq) || r.desc.toLowerCase().includes(qq);\n"
             "    [['mine', SB.filter(r => canSee(r) && mine(r) && okSt(r) && hit(r)).length], ['all', SB.filter(r => canSee(r) && hit(r)).length]].forEach(([k, n]) => {\n"
             "      const t = sec.querySelector(`#mk-tab-${k}`); if (!t) return; let c = t.querySelector('[data-part=\"countBadge\"]');\n"
             "      if (!qq) { if (c) c.remove(); return; }\n"
             "      if (!c) { c = document.createElement('span'); c.dataset.part = 'countBadge'; t.querySelector('[data-part=\"label\"]').after(c); }\n"
             "      if (c.textContent !== String(n)) c.textContent = n;\n"
             "    });\n"
             "    sec.dataset.sum = `업무 영역 ${nArea}개 · SB ${nSb}개`;")
    s = _one(s, "  sec.addEventListener('click', e => {\n    const tb = e.target.closest('[data-mk-tab]');",
             "  sec.addEventListener('click', e => {\n"
             "    const sf = e.target.closest('[data-mk-stf]');\n"
             "    if (sf) { if (stf !== sf.dataset.mkStf) { stf = sf.dataset.mkStf; put('bss-poc01-sbstf', stf); render(); ul.scrollTop = 0; } return; }\n"
             "    const tb = e.target.closest('[data-mk-tab]');")
    #  c) 아이콘 버튼 툴팁은 DS 툴팁(#sb-tooltip) 하나만: 옛 툴팁(.s5-tip)은 DS 툴팁이 맡는 버튼을 건너뜀(두 개 겹쳐 뜨던 것)
    s = _one(s, "  function showTip(el) {\n    var t = tipOf(el); if (!t) return;",
             "  function showTip(el) {\n    if (window.sbTipCand && window.sbTipCand(el)) return; /* v32: DS 툴팁이 맡는 아이콘 버튼 */\n    var t = tipOf(el); if (!t) return;")
    # 13) v33 · 12/04
    #  a) GNB '내 정보'를 계정(홍길동) 메뉴로 합침(채팅): GNB 묶음에서 빼고, 계정 메뉴에 '내 정보'(마이페이지 · 이용가이드 · 알림) 칸.
    #     화면 이동은 GNB와 같은 순서(GNB 닫기 · 공통 관리/IA 화면 닫기 · mkPgOpen). 화면 왼쪽 메뉴(mk_pg23 NAV)는 그대로
    s = _one(s, "    ['001004000', '내 정보', [['001004001', '마이페이지', '/mypage'], ['001004002', '이용가이드', '/mypage/guide'], ['001004003', '알림', '/notifications']]],\n    ['001005000', '관리자'",
             "    ['001005000', '관리자'")
    #  b) 계정 메뉴 안 다크 모드 토글(댓글 66bc01f3). DS에 Switch 컴포넌트가 없어 DS 토큰(--switch-*)으로 그림. GNB 달 버튼은 없앰
    s = _one(s, "  const ME = {name:'홍길동', no:'P123456', corp:'SK텔레콤', org:'NOVA 기획', mail:'skt.P123456@partner.sk.com'};",
             "  const ME = {name:'홍길동', no:'P123456', corp:'SK텔레콤', org:'NOVA 기획', mail:'skt.P123456@partner.sk.com'};\n"
             "  const MY = [['001004001', '마이페이지'], ['001004002', '이용가이드'], ['001004003', '알림']]; /* GNB '내 정보' 하위 메뉴(v33) */\n"
             "  const myBtn = ([id, nm]) => window.DSM ? DSM.button({ type: 'text', app: 'base', label: esc(nm), attrs: `data-acc64-go=\"${id}\"` }) : `<button type=\"button\" data-acc64-go=\"${id}\">${esc(nm)}</button>`;")
    s = _one(s, "      <p>SSO 로그인 때 시스템이 가져오는 계정 정보 · 시연용 예시 값</p></div></div>`;",
             "      <p>SSO 로그인 때 시스템이 가져오는 계정 정보 · 시연용 예시 값</p>\n"
             "      <div class=\"acc64-sec acc64-my\"><h4>내 정보</h4><div class=\"acc64-go\">${MY.map(myBtn).join('')}</div></div>\n"
             "      <div class=\"acc64-sec acc64-dm\"><span class=\"acc64-dm-l\" id=\"acc64-dm-l\">다크 모드</span><button type=\"button\" role=\"switch\" class=\"acc64-sw\" data-acc64=\"dark\" aria-labelledby=\"acc64-dm-l\" aria-checked=\"${document.documentElement.getAttribute('data-theme') === 'dark'}\"><span aria-hidden=\"true\"></span></button></div></div></div>`;")
    s = _one(s, "    if(sw){ open(false); const lo = $('#me-lo55'); if(lo) lo.click(); return; }",
             "    if(sw){ open(false); const lo = $('#me-lo55'); if(lo) lo.click(); return; }\n"
             "    const dk = e.target.closest('[data-acc64=\"dark\"]');\n"
             "    if(dk){ const on = dk.getAttribute('aria-checked') !== 'true'; if(window.sbTheme) window.sbTheme.set(on ? 'dark' : 'light'); dk.setAttribute('aria-checked', String(on)); return; }\n"
             "    const go = e.target.closest('[data-acc64-go]');\n"
             "    if(go){ open(false); if(window.mkGnb) window.mkGnb.close(); if(typeof window.mkGsClose === 'function') window.mkGsClose(); if(typeof window.mkIaClose === 'function') window.mkIaClose(); if(typeof window.mkPgOpen === 'function') window.mkPgOpen(go.dataset.acc64Go); return; }")
    pat = re.compile(r"  place\(\);\n  /\* 계정 버튼 등이 나중에 붙거나 다시 그려져도 자리를 지킴 \*/\n  const r = document\.querySelector\('\.top'\);\n  if \(r\) new MutationObserver\([^\n]*\n")
    s, n = pat.subn(lambda m: "  window.sbTheme = { get, set }; /* v33: 다크 모드는 계정(홍길동) 메뉴 토글에서 바꿈. GNB 달 버튼은 두지 않음(댓글 66bc01f3) */\n", s)
    assert n == 1, ('patch6 달 버튼', n)
    #  c) GNB 연필(새 SB 생성) 삭제(채팅). 새 SB는 업무 목록 '새 SB 생성'으로
    pat = re.compile(r"        <button class=\"gbtn\" data-act=\"new\" aria-label=\"새 대화\">[^\n]*</button>\n")
    s, n = pat.subn('', s)
    assert n == 1, ('patch6 연필', n)
    #  d) DS 미사용 표시 목록: 달 아이콘 빠짐, 다크 모드 토글 = DS Switch 없음(토큰만)
    s = _one(s, "['header.top .dm-b svg.dm-moon, header.top .td-b > svg, ", "['header.top .td-b > svg, ")
    s = _one(s, "'임시 아이콘 · Claude 1차(달 · 종 · 비교", "'임시 아이콘 · Claude 1차(종 · 비교")
    #     (다크 모드 토글 · '산출물' 단추 줄은 build.py의 DS 미사용 목록(_nods)에 적음)
    #  e) GNB '대화' 탭 = 에이전트와 같은 AI 대화(댓글 3befee53) → '대화'는 숨기고(좁은 화면 에이전트 단추가 이것으로 대화 화면을 엶)
    #     '산출물'은 켜고 끄는 단추 하나. 동작은 s6-layer
    s = _one(s, "      <div class=\"seg\" role=\"tablist\" aria-label=\"화면 전환\">\n        <button role=\"tab\" class=\"on\" data-view=\"chat\">대화</button>\n        <button role=\"tab\" data-view=\"outputs\">산출물</button>",
             "      <div class=\"seg\">\n        <button type=\"button\" class=\"on\" data-view=\"chat\" tabindex=\"-1\">대화</button>\n        <button type=\"button\" data-view=\"outputs\" aria-pressed=\"false\">산출물</button>")
    #  f) SB 화면 '화면별 · 전체 화면 캔버스' = DS Tabs underline medium(댓글 9cf1db53)
    s = _one(s, "    return `<div class=\"mk-cv-view\" role=\"group\" aria-label=\"SB 화면 보기 방식\"><button type=\"button\" data-cv-view=\"one\" aria-pressed=\"${!CV.on}\">화면별</button>",
             "    if (window.DSM) return '<div class=\"mk-cv-view\">' + DSM.tabs([{ label: '화면별', attrs: 'data-cv-view=\"one\"', selected: !CV.on }, { label: '전체 화면 캔버스', attrs: 'data-cv-view=\"all\"', selected: CV.on }], 'underline', 'medium', 'aria-label=\"SB 화면 보기 방식\"') + '</div>'; /* v33 DS Tabs */\n"
             "    return `<div class=\"mk-cv-view\" role=\"group\" aria-label=\"SB 화면 보기 방식\"><button type=\"button\" data-cv-view=\"one\" aria-pressed=\"${!CV.on}\">화면별</button>")
    # 14) v44 · 12/05
    #  a) GNB '에이전트' 단추 삭제(채팅 '에이전트 따로 필요없을것 같아' · 질문 답 B안). 다른 메뉴(업무자료 · 게시판 · 디자인 포털 · 공통 관리)는 화면이
    #     대화 칸을 덮어 눌러도 반응이 없던 단추. 에이전트는 스토리보드 작업 화면 안에서만: 대화 칸 ✕ · 오른쪽 아래 ✦ · SB 화면 ✦(767 이하 포함, s6-layer)
    #     오른쪽 묶음(.mk-gr)의 카탈로그 판 글자(#mk-gr-cat) 갱신은 그대로 · agB를 쓰는 곳은 단추가 없으면 건너뜀
    s = _one(s, "  gr.innerHTML = '<span class=\"mk-gr-cat\" id=\"mk-gr-cat\"></span>' +\n    `<button type=\"button\" class=\"mk-gr-ag\" id=\"mk-gr-ag\" aria-pressed=\"false\" title=\"에이전트 패널 열기/접기\">${AI_IC}<span class=\"mk-gr-agt\">에이전트</span></button>`;",
             "  gr.innerHTML = '<span class=\"mk-gr-cat\" id=\"mk-gr-cat\"></span>'; /* v44: GNB '에이전트' 단추 삭제(에이전트는 스토리보드 안 ✦ · ✕로) */")
    s = _one(s, "  agB.addEventListener('click', () => {", "  if (agB) agB.addEventListener('click', () => {")
    s = _one(s, "    const v = String(chatOpen()); if (agB.getAttribute('aria-pressed') !== v) agB.setAttribute('aria-pressed', v);",
             "    if (agB) { const v = String(chatOpen()); if (agB.getAttribute('aria-pressed') !== v) agB.setAttribute('aria-pressed', v); }")
    # 15) v45 · 12/05
    #  a) 계정 메뉴 다크 모드 토글 = 포털 DS Switch(채팅 '도글은 디자인 포탈에 있는걸로 바꿔죠'). v33 때는 포털에 Switch가 없어 토큰으로 그렸음(13b).
    #     크기 medium(50×28) = v33 토글과 같은 크기(포털 기본값은 large 58×32). 글자 '다크 모드'는 컴포넌트 밖 옆 글(aria-labelledby) — 포털 가이드대로
    #     마크업 DSM.switch(React Switch.tsx와 같은 구조 · ds/t112.js 대조), 모양 harvest 생성 CSS(.ds-switch__root, React 계산값 대조)
    s = _one(s, "  const myBtn = ([id, nm]) => window.DSM ? DSM.button({ type: 'text', app: 'base', label: esc(nm), attrs: `data-acc64-go=\"${id}\"` }) : `<button type=\"button\" data-acc64-go=\"${id}\">${esc(nm)}</button>`;",
             "  const myBtn = ([id, nm]) => window.DSM ? DSM.button({ type: 'text', app: 'base', label: esc(nm), attrs: `data-acc64-go=\"${id}\"` }) : `<button type=\"button\" data-acc64-go=\"${id}\">${esc(nm)}</button>`;\n"
             "  /* v45: 다크 모드 = 포털 DS Switch medium(v33 토글과 같은 50×28). 켬 = 지금 다크 */\n"
             "  const darkSw = () => { const on = document.documentElement.getAttribute('data-theme') === 'dark', at = 'data-acc64=\"dark\" aria-labelledby=\"acc64-dm-l\"'; return window.DSM && DSM.switch ? DSM.switch(at, 'medium', on) : `<input type=\"checkbox\" role=\"switch\" ${at}${on ? ' checked' : ''}>`; };")
    s = _one(s, "<span class=\"acc64-dm-l\" id=\"acc64-dm-l\">다크 모드</span><button type=\"button\" role=\"switch\" class=\"acc64-sw\" data-acc64=\"dark\" aria-labelledby=\"acc64-dm-l\" aria-checked=\"${document.documentElement.getAttribute('data-theme') === 'dark'}\"><span aria-hidden=\"true\"></span></button></div>",
             "<span class=\"acc64-dm-l\" id=\"acc64-dm-l\">다크 모드</span>${darkSw()}</div>")
    #  b) 켜고 끄기는 click이 아니라 change로: Switch 뿌리가 label이라 트랙을 누르면 click이 두 번(label → 안쪽 input) 옴. Space 키도 change
    s = _one(s, "    const dk = e.target.closest('[data-acc64=\"dark\"]');\n"
                "    if(dk){ const on = dk.getAttribute('aria-checked') !== 'true'; if(window.sbTheme) window.sbTheme.set(on ? 'dark' : 'light'); dk.setAttribute('aria-checked', String(on)); return; }\n", "")
    s = _one(s, "  document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('#acc64-p') && !$('#acc64-p').hidden){ open(false); $('#acc64').focus(); } });\n",
             "  document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('#acc64-p') && !$('#acc64-p').hidden){ open(false); $('#acc64').focus(); } });\n"
             "  document.addEventListener('change', e => { const dk = e.target.closest && e.target.closest('#acc64-p input[data-acc64=\"dark\"]'); if(dk && window.sbTheme) window.sbTheme.set(dk.checked ? 'dark' : 'light'); }); /* v45: DS Switch 켬 · 끔 = 다크 · 라이트 */\n")
    #  c) 옛 토글 CSS(.acc64-sw)는 sb-placement.css에서 지움 · DS 미사용 표시 목록(build.py _nods)에서 '다크 모드 토글' 줄 뺌
    # 16) 12/06 · 시안 7 댓글 20eb3efa('ID 검색' 창 — 포털 Modal 디자인으로, X 버튼)
    #  a) 'ID 검색' 창을 포털 Modal small 구조로(Modal.tsx: 머리 = 제목 h2 + 닫기 OverlayClose 28 · 내용 칸 · 아래 버튼 영역 없음).
    #     시안 5는 같은 모양을 옛 상자(.sk-box)에 CSS로 흉내 냈고(제목 = .sk-in::before 글자 · 닫기 = 열 때 붙이는 .sk-x), 시안 6 DS 변환표가 그 닫기를
    #     테두리 있는 icon base medium(36 · 흰 바탕 · 테두리)으로 바꿔 포털 Modal의 테두리 없는 X와 달랐음 · 검색 칸도 닫기 칸만큼 짧았음.
    #     .sk-box · .sk-in · .sk-l · .sk-f · .sk-x 이름은 동작(창 끌기 · 목록 그리기 · 닫기 · DS 미사용 표시)용으로 남김. 옛 흉내 CSS는 s6-layer(s6-modal-css)가 끔
    sk_close = '<span class="ds-modal__close">' + dsm.button(type='iconPlain', size='large', aria='닫기', attrs='data-act="sk-close"', icon_name='line/close', cls='sk-x') + '</span>'
    sk_body = ('<div class="sk-in">${IC34.find}<input type="text" placeholder="화면 ID·정책 ID·요구사항 ID·화면 요소·문구 검색" aria-label="검색어"><kbd>Esc</kbd></div>'
               '<ul class="sk-l" role="listbox"></ul><p class="sk-f">↑↓ 항목 이동 · Enter 선택 · Esc로 닫음 · ${MOD}+K로 열림</p>')
    s = _one(s, '<div class="sk-box" role="dialog" aria-modal="true" aria-label="ID 검색">' + sk_body + '</div></div>`',
             dsm.modal('small', dsm.title('modal', 'ID 검색', 'sk-t'), sk_body, close_html=sk_close,
                       root_attrs='role="dialog" aria-modal="true" aria-labelledby="sk-t"', root_cls='sk-box', footer=False) + '</div>`')
    #  b) 닫기가 틀(머리)에 생겼으므로, 열 때마다 검색 줄 kbd 뒤에 .sk-x를 붙이던 시안 5 덧코드는 뺌
    s = _one(s, "const _sko55=skOpen;skOpen=function(){_sko55.apply(this,arguments);const o=$('#sk-ov');if(o&&!o.querySelector('.sk-x')){const k=o.querySelector('.sk-in kbd');if(k)k.insertAdjacentHTML('afterend','<button type=\"button\" class=\"gbtn sk-x\" data-act=\"sk-close\" aria-label=\"닫기\" title=\"닫기\"><svg width=\"14\" height=\"14\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\" aria-hidden=\"true\"><path d=\"M6 6l12 12M18 6 6 18\"/></svg></button>');}};",
             "/* 12/06: ID 검색 닫기는 창 틀(포털 Modal 머리)에 있음 */")
    #  c) 검색 줄 kbd 뒤에 붙던 때의 닫기 간격(.sk-x 왼쪽 4)도 뺌 — 바깥 여백은 배치로 DS 단추에 남아 머리 닫기 칸(28) 안에서 2 치우쳤음
    s = _one(s, '.sk-x{margin-left:4px}', '')
    # 17) 12/06 · 시안 7 댓글 c8ae0f6f('이 아이콘만 filled이지? … info로 하쟈'): SB 화면 도구 줄 '확인 필요' 아이콘 = 포털 아이콘 line/info.
    #     시안 5는 경고 삼각형(포털 filled/warning)을 써서 도구 줄에서 혼자 채운 아이콘이었음. IC_INFO는 같은 묶음에 이미 있는 포털 line/info와 같은 모양
    #     ('편집 방법'은 물음표 IC_Q 그대로 · 개수 표시 .td-n 그대로)
    s = _one(s, "qb.innerHTML = IC_W + '<span class=\"td-n\" aria-hidden=\"true\">'", "qb.innerHTML = IC_INFO + '<span class=\"td-n\" aria-hidden=\"true\">'")
    # 18) 12/06 · 시안 7 댓글 96931b02('멘트 한번 더 수정해주고 서브텍스트영역을 길게 잡아죠' · '원하시는 프로젝트를 선택해주세요 같은 워딩으로 해죠'):
    #     대문 제목 = 사용자가 준 문구. 서브텍스트 = 세 줄 목록(짧은 줄 셋)을 같은 내용의 한 문단으로(컨테이너 폭 880만큼 넓게 흐름).
    #     어투는 포털 UX 가이드처럼 '~합니다', '도구' → 제목과 같은 '프로젝트'. 내용(종류에 맞게 고르면 그 SB 목록으로 · 왼쪽 위 로고로 바꿈 · 첫 화면만 함께, 절차 · 설정 · 권한은 따로) 그대로
    s = _one(s, '`<h1 id="mk-gate-t" tabindex="-1">만들 것을 고르세요</h1>`', '`<h1 id="mk-gate-t" tabindex="-1">원하시는 프로젝트를 선택해주세요</h1>`')
    s = _one(s, '`<ul class="mk-gt-lead"><li>작성할 SB 종류에 맞는 도구 선택 → 그 도구의 SB 목록으로 이동</li><li>도구 변경: 위 왼쪽 로고(BSS SB Studio ⌄)를 눌러 BSS · BO 선택</li><li>첫 화면만 함께 쓰고 작업 절차·설정·권한은 도구별 관리</li></ul>`',
             '`<p class="mk-gt-lead">작성할 SB 종류에 맞는 프로젝트를 선택하면 해당 프로젝트의 SB 목록으로 이동합니다. 프로젝트는 왼쪽 위 로고(BSS SB Studio ⌄)를 눌러 언제든 바꿀 수 있으며, 첫 화면만 함께 쓰고 작업 절차 · 설정 · 권한은 프로젝트별로 관리합니다.</p>`')
    # 19) 12/06 · 시안 7 댓글 57fdc5f0('메뉴인데. 왜 이렇게 나오지? 지금 페이지에 대한 부분이 이상한것같아'): 정보구조(IA)는 GNB '스토리보드 › 정보구조(IA)' 메뉴 화면인데
    #     창처럼 '머리(제목 · 설명 · 닫기)'만 있고 다른 메뉴 화면(업무자료 · 게시판 · 내 정보 = .pt-top 메뉴 머리)과 달랐음 → 같은 메뉴 머리로:
    #     위 줄 = 메뉴 이름 '정보구조(IA)' · 경로 '스토리보드 › 정보구조(IA)' · 닫기(같은 .gbtn 닫기 = DS iconPlain large X). 'BSS IA' 제목 · 설명 · 'ID 규칙 보기'는 본문 첫 줄에 그대로.
    #     ID 규칙 보기 화면도 같은 위 줄(경로 끝에 'ID 규칙'), 본문 머리는 돌아가기 · 'ID 규칙' · 설명 그대로. 폭(전체 덮기)은 s6-layer.
    #     열 때 초점: 닫기 버튼(초점 테두리 · '화면 닫기' 툴팁이 바로 떠 보였음) → 대문 제목처럼 위 줄 제목(tabindex -1)
    IA_TOP = ('`<div class="pt-top mk-ia-pt"><div><b id="mk-ia-t" tabindex="-1">정보구조(IA)</b><span>스토리보드 › 정보구조(IA)%s</span></div>'
              '<button type="button" class="gbtn" data-ia="close" aria-label="정보구조(IA) 화면 닫기" title="닫기">${IC.x}</button></div>` + ')
    s = _one(s, """    o.innerHTML = `<div class="mk-ia-in"><header class="mk-ia-hd"><div class="mk-ia-ht"><h2 id="mk-ia-t">BSS IA</h2><p>${h(DESC)}</p></div>`
      + `<div class="mk-ia-ha"><button type="button" class="mk-btn" data-ia="rules">${IC.file}ID 규칙 보기</button><button type="button" class="mk-ia-x" data-ia="close" aria-label="정보구조(IA) 화면 닫기" title="닫기">${IC.x}</button></div></header>`""",
             """    o.innerHTML = """ + IA_TOP % '' + """`<div class="mk-ia-in"><header class="mk-ia-hd"><div class="mk-ia-ht"><h2>BSS IA</h2><p>${h(DESC)}</p></div>`
      + `<div class="mk-ia-ha"><button type="button" class="mk-btn" data-ia="rules">${IC.file}ID 규칙 보기</button></div></header>`""")
    s = _one(s, """    return `<div class="mk-ia-in"><header class="mk-ia-hd"><button type="button" class="mk-ia-x" data-ia="rules-x" aria-label="IA 화면으로 이동" title="IA 화면으로 이동">${IC.back}</button>`
      + `<div class="mk-ia-ht"><h2 id="mk-ia-t">ID 규칙</h2>""",
             """    return """ + IA_TOP % ' › ID 규칙' + """`<div class="mk-ia-in"><header class="mk-ia-hd"><button type="button" class="mk-ia-x" data-ia="rules-x" aria-label="IA 화면으로 이동" title="IA 화면으로 이동">${IC.back}</button>`
      + `<div class="mk-ia-ht"><h2>ID 규칙</h2>""")
    s = _one(s, """      + `<div class="mk-ia-ha"><button type="button" class="mk-ia-x" data-ia="close" aria-label="정보구조(IA) 화면 닫기" title="닫기">${IC.x}</button></div></header>`
      + `<p class="mk-ia-msg mk-m-info">""", """      + `</header>`
      + `<p class="mk-ia-msg mk-m-info">""")
    s = _one(s, """    const x = o.querySelector('[data-ia="close"]'); if (x) x.focus({ preventScroll: true });""",
             """    const x = o.querySelector('#mk-ia-t'); if (x) x.focus({ preventScroll: true });""")

    # 20) 12/07 · 시안 A 댓글 74c13938('여기 편집할수있게 하고 싶어. 잘못 적을수가 있어서') · 채팅 '시안 7/8 다 적용해야해': SB 화면 머리의 SB 이름 바꾸기
    #  a) 왼쪽 업무 목록(mk_tree): 이름도 덮어쓰기 값(usr.ovr[키].title, localStorage 'bss-poc01-sbusr')으로 저장 → 다시 열어도 · 지웠다 되돌려도(2번 restoreSB) 바뀐 이름
    #     window.mkTree.setTitle(키, 이름): 공개 전환(setPrivate)과 같은 권한(소유자 · 관리자). 내가 볼 수 있는 다른 SB와 이름이 같으면 'dup'
    #     (목록에서 SB를 고를 때 '지금 열린 SB인지'를 이름으로 맞춰 보므로(choose · 삭제 확인 openKey) 같은 이름 둘은 막음. 새 SB 만들기에는 이 검사가 없음)
    s = _one(s, "    if (typeof o.private === 'boolean') r.private = o.private;",
             "    if (typeof o.private === 'boolean') r.private = o.private;\n"
             "    if (typeof o.title === 'string' && o.title.trim()) r.title = o.title.trim(); /* 시안 6: 바꾼 SB 이름 */")
    s = _one(s, "    sb: info,\n    isAdmin,",
             "    /* 시안 6(12/07 댓글 74c13938): SB 이름 바꾸기. 소유자 · 관리자만. true · 'dup'(볼 수 있는 다른 SB와 같은 이름) · false(권한 없음 · 없는 SB · 빈 이름) */\n"
             "    setTitle(key, title) {\n"
             "      const r = seeKey(key); title = String(title || '').trim().replace(/\\s+/g, ' ');\n"
             "      if (!r || !title || !(mine(r) || isAdmin())) return false;\n"
             "      if (r.title === title) return true;\n"
             "      if (SB.some(x => x !== r && x.title === title && canSee(x))) return 'dup';\n"
             "      r.title = title; ovr(r.key, { title }); render();\n"
             "      if (sel === r.key) tellSB();\n"
             "      return true;\n"
             "    },\n"
             "    sb: info,\n    isAdmin,")
    #  b) SB 화면 머리: 제목 끝에 연필(DS Button iconPlain large · 포털 아이콘 line/edit · 툴팁 'SB 이름 바꾸기'). 자물쇠와 같은 권한(mkCanEdit)일 때만 보임
    #     누르면 제목 자리(제목 · 상태 배지 · AI 질문 배지는 잠깐 숨김)에 DS TextField small(28 · 머리 버튼 28과 같은 높이) + 취소(Base) · 저장(Primary) DS Button square small
    #     Enter 저장 · Esc 취소(한글 조합 중 Enter는 넘김 · Esc는 SB 화면 닫기 등 다른 단축키로 안 넘김) · 빈 이름 = 오류 도움말 'SB 이름 입력 필요' · 바뀐 것 없으면 그냥 닫음
    #     저장 = 목록(a) · 이 SB 상태(S.title · S.mkName · 새로 만든 작업 메뉴 이름) → 머리 · 가운데 닫힘 안내 · 산출물 파일 이름 등 S.title을 쓰는 곳 다시 그림 · 토스트
    #     편집 중에 SB 화면을 닫거나 다른 SB를 열면 저장하지 않고 닫음. 편집 칸 높이는 열 때의 제목 높이(390 두 줄 제목도 머리 높이가 안 흔들림). 배치 CSS는 s6-layer(s6-modal-css 10)
    s = _one(s, "  window.mkSbKey = () => (S ? sbKey() : null);",
             "  window.mkSbKey = () => (S ? sbKey() : null);\n" + r"""
  /* ── 시안 6(12/07 시안 A 댓글 74c13938): SB 화면 머리 SB 이름 바꾸기(ds/patch6.py 20) */
  const NM = { on: false, t0: '' };
  const nmBtn = (app, label, k) => window.DSM ? DSM.button({ type: 'square', app, size: 'small', label, attrs: `data-s6-nm="${k}"` }) : `<button type="button" data-s6-nm="${k}">${label}</button>`;
  function nmPaint() {
    const ti = document.getElementById('vw-title'); if (!ti) return;
    if (NM.on && (!S || !S.viewer || !S.screens.length || S.title !== NM.t0)) nmClose(false);
    ti.querySelectorAll('.s6-nm-bw').forEach(x => x.remove());
    if (!S || !S.viewer || !S.screens.length || NM.on || !mkCanEdit()) return;
    ti.insertAdjacentHTML('beforeend', '<span class="s6-nm-bw">' + (window.DSM ? DSM.button({ type: 'iconPlain', size: 'large', aria: 'SB 이름 바꾸기', icon: 'line/edit', attrs: 'data-s6-nm="edit"' })
      : '<button type="button" data-s6-nm="edit" aria-label="SB 이름 바꾸기">✎</button>') + '</span>');
  }
  function nmOpen() {
    if (!S || !S.viewer || NM.on) return;
    if (!mkCanEdit()) { toast('SB 이름을 바꿀 권한이 없습니다.'); return; }
    const ti = document.getElementById('vw-title'), vt = ti && ti.parentElement; if (!vt) return;
    const h = ti.offsetHeight;
    NM.on = true; NM.t0 = S.title;
    const f = window.DSM ? DSM.field('text', { size: 'small', value: S.title, placeholder: 'SB 이름', attrs: 'id="s6-nm-in" maxlength="200" aria-label="SB 이름" autocomplete="off" spellcheck="false"' })
      : `<input id="s6-nm-in" maxlength="200" aria-label="SB 이름" value="${esc(S.title)}">`;
    ti.insertAdjacentHTML('afterend', `<span class="s6-nm" role="group" aria-label="SB 이름 바꾸기"><span class="s6-nm-f">${f}</span><span class="s6-nm-a">${nmBtn('base', '취소', 'cancel')}${nmBtn('primary', '저장', 'save')}</span></span>`);
    vt.classList.add('s6-nm-on');
    const ed = vt.querySelector(':scope > .s6-nm'); if (ed && h) ed.style.minHeight = h + 'px';
    const i = document.getElementById('s6-nm-in'); if (i) { i.focus({ preventScroll: true }); i.select(); }
  }
  function nmClose(back) {
    NM.on = false;
    document.querySelectorAll('#viewer .s6-nm').forEach(x => x.remove());
    document.querySelectorAll('#viewer .vw-t.s6-nm-on').forEach(x => x.classList.remove('s6-nm-on'));
    if (back) { nmPaint(); const b = document.querySelector('#viewer [data-s6-nm="edit"]'); if (b) b.focus({ preventScroll: true }); }
  }
  function nmErr(msg) {
    const i = document.getElementById('s6-nm-in'); if (!i) return;
    const g = i.closest('.ds-text-field__root'), w = g && g.firstElementChild; let hp = document.getElementById('s6-nm-help');
    if (!msg) { i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); if (hp) hp.remove(); return; }
    i.setAttribute('aria-invalid', 'true');
    if (!hp && w) { w.insertAdjacentHTML('beforeend', '<div id="s6-nm-help" data-part="helperText"><div><span data-part="text"></span></div></div>'); hp = document.getElementById('s6-nm-help'); }
    if (hp) hp.querySelector('[data-part="text"]').textContent = msg;
    i.setAttribute('aria-describedby', 's6-nm-help'); i.focus({ preventScroll: true });
  }
  function nmSave() {
    const i = document.getElementById('s6-nm-in'); if (!i || !S) return;
    const v = i.value.trim().replace(/\s+/g, ' ');
    if (!v) { nmErr('SB 이름 입력 필요'); return; }
    if (v === S.title) { nmClose(true); return; }
    const t = mkTreeSB(), tr = window.mkTree;
    if (t && tr && typeof tr.setTitle === 'function') {
      let r = false; try { r = tr.setTitle(t.key, v); } catch (e) { r = false; }
      if (r === 'dup') { nmErr('같은 이름의 SB 있음'); return; }
      if (r !== true) { nmErr('SB 이름을 바꾸지 못했습니다.'); return; }
    }
    const li = S.wkId && WI[S.wkId]; if (li && li.dataset.custom) li.dataset.nm = v; /* 새로 만든 작업 메뉴 이름(wkTitle)이 되돌리지 않게 */
    S.title = v; if (S.mkName) S.mkName = v;
    nmClose(false);
    try { renderTeam(); } catch (e) { }
    renderViewer();
    try { renderOutputs(); } catch (e) { }
    const b = document.querySelector('#viewer [data-s6-nm="edit"]'); if (b) b.focus({ preventScroll: true });
    toast(`SB 이름 변경 · ${v}`);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#viewer [data-s6-nm]'); if (!b) return;
    const k = b.dataset.s6Nm; if (k === 'edit') nmOpen(); else if (k === 'save') nmSave(); else if (k === 'cancel') nmClose(true);
  });
  window.addEventListener('keydown', e => {
    if (!NM.on || !e.target || e.target.id !== 's6-nm-in') return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); nmClose(true); return; }
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); e.stopImmediatePropagation(); nmSave(); return; }
    if (e.key !== 'Tab') e.stopImmediatePropagation(); /* 입력 중 글자 · 화살표 · Ctrl+Z가 SB 화면 단축키(화면 이동 · 실행 취소)로 넘어가지 않게(입력 칸 안 기본 동작은 그대로) */
  }, true);
  document.addEventListener('input', e => { if (e.target && e.target.id === 's6-nm-in' && e.target.getAttribute('aria-invalid')) nmErr(''); });
  const _rvNM = renderViewer;
  renderViewer = function () { const r = _rvNM.apply(this, arguments); nmPaint(); return r; };""")
    return s
