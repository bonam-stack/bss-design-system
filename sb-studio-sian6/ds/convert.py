# 시안 5 원본(s5.html)의 창 마크업을 포털 v2 컴포넌트 구조(ds-*)로 바꾼다.
# 규칙: ds-* = 포털 v2 React 컴포넌트와 같은 클래스 · 구조 / sb-* = 시안(SB Studio) 전용 보조 클래스
import sys

import dsm  # DS 마크업 도우미(React DOM과 같은 구조 · ds/t112.js가 대조)


def close(comp, attrs, size='large', label='닫기'):
    """OverlayClose: <span class=ds-<comp>__close> + Button iconPlain (포커스 링 · 아이콘 span 포함)"""
    return dsm.close(comp, attrs, size, label)


def btn(label, attrs='', app='secondary', size='xlarge'):
    """Button type=square"""
    return dsm.button(label, 'square', app, size, attrs)


def modal(comp, size_cls, title_html, close_html, content_html, actions_html='', leading_html='', extra_root='', root_attrs='', before_content=''):
    """Modal · ViewerModal. 부제 · 탭처럼 머리 아래 붙는 시안 요소는 내용 슬롯(content · viewport) 맨 앞에 둔다(React 구조에 머리 아래 자리가 없음)"""
    size = size_cls.strip().replace('ds-%s--' % comp, '') or None
    return dsm.modal(size, title_html, before_content + content_html, leading_html, actions_html, close_html, root_attrs, extra_root,
                     footer=bool(actions_html or leading_html), comp=comp)


def run(s):
    n_total = [0]

    def rep(old, new, count=1):
        c = s_[0].count(old)
        assert c == count, (c, old[:120])
        s_[0] = s_[0].replace(old, new)
        n_total[0] += 1

    s_ = [s]

    # ── #modal (안내 · 복사): Modal small
    rep('''<div class="modal" id="modal" hidden role="dialog" aria-modal="true" aria-labelledby="modal-t">
  <div class="modal-c"><div class="modal-h"><b id="modal-t"></b><button class="gbtn" data-act="modal-close" aria-label="닫기"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <pre id="modal-pre"></pre><div class="modal-f"><button class="pill" data-act="modal-copy">복사</button><button class="pill dark" data-act="modal-close">닫기</button></div></div>
</div>''',
        '<div class="sb-overlay modal" data-part="dim" id="modal" hidden>' + modal(
            'modal', ' ds-modal--small', '<h2 class="ds-modal__title" id="modal-t"></h2>', close('modal', 'data-act="modal-close"'),
            '<pre id="modal-pre"></pre>',
            btn('복사', 'data-act="modal-copy"', 'secondary') + btn('닫기', 'data-act="modal-close"', 'primary'),
            root_attrs='role="dialog" aria-modal="true" aria-labelledby="modal-t"') + '</div>')

    # ── #scn (시연 시나리오): Modal small, 버튼 영역 없음(showAction=false)
    rep('''<div class="modal scn" id="scn" hidden role="dialog" aria-modal="true" aria-labelledby="scn-t">
  <div class="modal-c"><div class="modal-h"><b id="scn-t">시연 시나리오</b><button class="gbtn" data-act="scen-close" aria-label="닫기"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <p class="scn-lead">''',
        '<div class="sb-overlay modal scn" data-part="dim" id="scn" hidden>'
        '<div class="ds-modal__root ds-modal--small" role="dialog" aria-modal="true" aria-labelledby="scn-t"><div class="ds-modal__contents">'
        '<div class="ds-modal__header"><h2 class="ds-modal__title" id="scn-t">시연 시나리오</h2>' + close('modal', 'data-act="scen-close"') + '</div>'
        '<div class="ds-modal__content">\n  <p class="scn-lead">')
    rep('''  <ol class="scn-list" id="scn-list"></ol></div>
</div>''', '''  <ol class="scn-list" id="scn-list"></ol></div></div></div>
</div>''')

    # ── #swp (UI 교체): 바꾸지 않음. 끌어 옮기기 · 크기 조절 · 오른쪽 고정이 붙은 패널이라 Popover가 아님(포털 Side Panel 후보) → 따로 정리
    # ── #swc (UI 변경 저장 확인): Modal small · 변경 목록과 영향 단계를 함께 보여 줘서 Dialog가 아닌 Modal
    rep('''<div class="modal swc" id="swc" hidden role="dialog" aria-modal="true" aria-labelledby="swc-t">
  <div class="modal-c"><div class="modal-h"><b id="swc-t">UI 변경 저장 확인</b><button class="gbtn" data-act="swc-close" aria-label="닫기"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
  <div class="swc-b" id="swc-b"></div><div class="modal-f"><button class="pill" data-act="swc-close">취소</button><button class="pill dark" data-act="swap-commit">저장</button></div></div>
</div>''',
        '<div class="sb-overlay modal swc" data-part="dim" id="swc" hidden>' + modal(
            'modal', ' ds-modal--small', '<h2 class="ds-modal__title" id="swc-t">UI 변경 저장 확인</h2>', close('modal', 'data-act="swc-close"'),
            '<div class="swc-b" id="swc-b"></div>',
            btn('취소', 'data-act="swc-close"', 'secondary') + btn('저장', 'data-act="swap-commit"', 'primary'),
            root_attrs='role="dialog" aria-modal="true" aria-labelledby="swc-t"') + '</div>')

    # ── #hx-pop (버전 목록): Modal medium 960
    rep('''<div class="hx-pop" id="hx-pop" hidden><div class="hx-box" role="dialog" aria-modal="true" aria-labelledby="hx-pop-t"><div class="hx-top"><div><b id="hx-pop-t">버전 목록</b><span class="hx-st">버전 선택 시 변경 내용 표시, 본문 보관 버전은 그 버전 화면 실행</span></div><button type="button" class="hx-x" data-hx-close aria-label="닫기">×</button></div><div class="pv-now">''',
        '<div class="sb-overlay hx-pop" data-part="dim" id="hx-pop" hidden><div class="ds-modal__root ds-modal--medium" role="dialog" aria-modal="true" aria-labelledby="hx-pop-t"><div class="ds-modal__contents">'
        '<div class="ds-modal__header"><h2 class="ds-modal__title" id="hx-pop-t">버전 목록</h2>' + close('modal', 'data-hx-close') + '</div>'
        '<div class="ds-modal__content"><div class="sb-hx"><p class="sb-sub">버전 선택 시 변경 내용 표시, 본문 보관 버전은 그 버전 화면 실행</p><div class="pv-now">')
    # hx 닫는 태그: 버전 목록 끝(</ol>) 뒤 box 닫힘 → contents · content 두 겹 더 닫기
    i = s_[0].find('id="hx-pop"')
    j = s_[0].find('</div></div>', s_[0].find('</ol>', i))
    seg = s_[0][j:j + 40]
    assert seg.startswith('</div></div>'), seg
    s_[0] = s_[0][:j] + '</div></div></div></div></div>' + s_[0][j + len('</div></div>'):]  # 시안 내용 감싸개(sb-hx) 한 겹 더

    # ── #dc-ov (기획 문서 4종): Viewer Modal 1280 (문서 크게 보기 · 툴바 없음)
    rep('''<div class="dc-ov" id="dc-ov" hidden><div class="dc-box" role="dialog" aria-modal="true" aria-labelledby="dc-t">
 <div class="dc-top"><div><b id="dc-t">기획 문서 4종</b><span class="dc-sub" id="dc-sub"></span></div><button type="button" class="dc-x" data-act="dc-close" aria-label="닫기">×</button></div>
 <div class="dc-tabs" role="tablist">${DOCS.map(([k,n])=>`<button type="button" role="tab" data-act="dc-tab" data-k="${k}">${n}</button>`).join('')}</div>
 <iframe class="dc-fr" id="dc-fr" title="기획 문서 미리보기"></iframe>
 <div class="dc-acts"><button type="button" class="pill dark" data-act="dc-dl">이 문서 다운로드</button><button type="button" class="pill" data-act="dc-zip">4종 ZIP 다운로드</button></div></div></div>`);}''',
        '<div class="sb-overlay dc-ov" data-part="dim" id="dc-ov" hidden>' + modal(
            'viewer-modal', '', '<h2 class="ds-viewer-modal__title" id="dc-t">기획 문서 4종</h2>', close('viewer-modal', 'data-act="dc-close"'),
            '<iframe class="dc-fr" id="dc-fr" title="기획 문서 미리보기"></iframe>',
            btn('4종 ZIP 다운로드', 'data-act="dc-zip"', 'secondary') + btn('이 문서 다운로드', 'data-act="dc-dl"', 'primary'),
            root_attrs='role="dialog" aria-modal="true" aria-labelledby="dc-t"',
            before_content='<p class="sb-sub" id="dc-sub"></p><div role="tablist" aria-orientation="horizontal" class="ds-tabs__root ds-tabs--underline ds-tabs--medium dc-tabs">${DOCS.map(([k,n],i)=>`<button type="button" role="tab" aria-selected="false" tabindex="-1" data-act="dc-tab" data-k="${k}"${i===DOCS.length-1?\' data-last="true"\':\'\'}><span data-part="label">${n}</span>' + dsm.FR + '</button>`).join(\'\')}</div>')
        + '</div>`);}')

    rep("b.classList.toggle('on',on);b.setAttribute('aria-selected',on?'true':'false');});$('#dc-fr').srcdoc=d[2]();}",
        "b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;if(on)b.setAttribute('data-part','indicator');else b.removeAttribute('data-part');});$('#dc-fr').srcdoc=d[2]();}")

    # ── #lk-ov (같은 메뉴 SB 연계): Modal large 1280
    rep('''<div class="lk-ov" id="lk-ov" hidden><div class="lk-box" role="dialog" aria-modal="true" aria-labelledby="lk-t"></div></div>''',
        '<div class="sb-overlay lk-ov" data-part="dim" id="lk-ov" hidden><div class="ds-modal__root ds-modal--large sb-lk" role="dialog" aria-modal="true" aria-labelledby="lk-t"></div></div>')
    rep("$('#lk-ov .lk-box').innerHTML=`<div class=\"lk-top\"><div><b id=\"lk-t\">같은 메뉴 SB 연계 · ${esc(L.group)}</b><span class=\"lk-sub\">",
        "$('#lk-ov .ds-modal__root').innerHTML=`<div class=\"ds-modal__contents\"><div class=\"ds-modal__header\"><h2 class=\"ds-modal__title\" id=\"lk-t\">같은 메뉴 SB 연계 · ${esc(L.group)}</h2>"
        + close('modal', 'data-act="lk-close"') + "</div><div class=\"ds-modal__content\"><div class=\"sb-lk-body\"><p class=\"sb-sub lk-sub\">")
    rep('''확인 필요 ${nImp}건 · 연결을 찾는 처리 주체와 방식 미결(M-10)</span></div><button type="button" class="dc-x" data-act="lk-close" aria-label="닫기">×</button></div>`+''',
        '''확인 필요 ${nImp}건 · 연결을 찾는 처리 주체와 방식 미결(M-10)</p>`+''')
    rep('''`<div class="lk-acts"><button type="button" class="pill" data-act="lk-replay">다시 재생</button><button type="button" class="pill dark" data-act="lk-req"${S.lkReq?' disabled':''}>${S.lkReq?'현업 확인 요청 완료':'현업 확인 요청 등록'}</button></div>`;''',
        '''`</div></div></div><div class="ds-modal__footer"><div></div><div class="ds-modal__actions">'''
        + btn('다시 재생', 'data-act="lk-replay"', 'secondary')
        + '''<button type="button" class="ds-button__root ds-button--square ds-button--primary ds-button--xlarge" data-act="lk-req"${S.lkReq?' disabled':''}><span class="ds-button__label">${S.lkReq?'현업 확인 요청 완료':'현업 확인 요청 등록'}</span>''' + dsm.FOCUS + '''</button></div></div>`;''')

    # ── #df-ov (SB 버전 비교): Modal large 1280
    rep('''<div class="df-ov" id="df-ov" hidden><div class="df-box" role="dialog" aria-modal="true" aria-labelledby="df-t"></div></div>''',
        '<div class="sb-overlay df-ov" data-part="dim" id="df-ov" hidden><div class="ds-modal__root ds-modal--large sb-df" role="dialog" aria-modal="true" aria-labelledby="df-t"></div></div>')
    rep('''o.querySelector('.df-box').innerHTML=`<div class="df-top"><div><b id="df-t">SB 버전 비교</b><span class="df-sub">${esc(S.title)} · 바뀐 화면 요소를 두 버전에 같은 색으로 표시</span></div><button type="button" class="dc-x" data-act="df-close" aria-label="닫기">×</button></div>`+''',
        '''o.querySelector('.ds-modal__root').innerHTML=`<div class="ds-modal__contents"><div class="ds-modal__header"><h2 class="ds-modal__title" id="df-t">SB 버전 비교</h2>'''
        + close('modal', 'data-act="df-close"') + '''</div><div class="ds-modal__content"><div class="sb-df-body"><p class="sb-sub df-sub">${esc(S.title)} · 바뀐 화면 요소를 두 버전에 같은 색으로 표시</p>`+''')
    # df 본문 끝: innerHTML 대입 문장의 마지막 `;` 앞에 두 겹 닫기
    i = s_[0].find("o.querySelector('.ds-modal__root').innerHTML=`<div class=\"ds-modal__contents\"><div class=\"ds-modal__header\"><h2 class=\"ds-modal__title\" id=\"df-t\">")
    j = s_[0].find('`;', s_[0].find('df-main', i))
    s_[0] = s_[0][:j] + '</div></div></div>' + s_[0][j:]  # 시안 내용 감싸개(sb-df-body) · content · contents
    rep("document.querySelector('.df-box')", "document.querySelector('#df-ov .ds-modal__root')", 3)

    # ── #rv-ov (현업 확인 공유, 댓글 ba85f55c '디자인포털 팝업 기준'): Modal small 720 · 머리 = 제목(heading-20-700) + 닫기(iconPlain large)
    #    · 내용 칸 안 감싸개(.sb-rv-body)에 부제 · 입력 칸 · 안내 · 아래 = 취소(secondary) + 보기 전용 링크 생성(primary) xlarge
    #    입력 · 제출을 한 form에 담아야 해서 DS Modal 뿌리를 form으로 그림(클래스 · 구조는 React Modal과 같음)
    rep('''<div class="rv-ov" id="rv-ov" hidden><form class="rv-box" role="dialog" aria-modal="true" aria-labelledby="rv-t" novalidate></form></div>''',
        '<div class="sb-overlay rv-ov" data-part="dim" id="rv-ov" hidden><form class="ds-modal__root ds-modal--small" role="dialog" aria-modal="true" aria-labelledby="rv-t" novalidate></form></div>')
    rep('''o.querySelector('.rv-box').innerHTML=`<div class="dc-top"><div><b id="rv-t">현업 확인 공유</b><span class="dc-sub">${esc(S.title)} · SB v${S.ver} · 보기 전용 SB 캔버스로 화면별 확인·의견 요청</span></div><button type="button" class="dc-x" data-act="rv-close" aria-label="닫기">×</button></div>`+''',
        '''o.querySelector('.ds-modal__root').innerHTML=`<div class="ds-modal__contents"><div class="ds-modal__header"><h2 class="ds-modal__title" id="rv-t">현업 확인 공유</h2>'''
        + close('modal', 'data-act="rv-close"') + '''</div><div class="ds-modal__content"><div class="sb-rv-body"><p class="sb-sub">${esc(S.title)} · SB v${S.ver} · 보기 전용 SB 캔버스로 화면별 확인·의견 요청</p>`+''')
    rep('''`<div class="dc-acts"><button type="button" class="pill" data-act="rv-close">취소</button><button type="submit" class="pill dark">보기 전용 링크 생성</button></div>`;''',
        '''`</div></div></div><div class="ds-modal__footer"><div></div><div class="ds-modal__actions">'''
        + btn('취소', 'data-act="rv-close"', 'secondary')
        + '''<button type="submit" class="ds-button__root ds-button--square ds-button--primary ds-button--xlarge"><span class="ds-button__label">보기 전용 링크 생성</span>''' + dsm.FOCUS + '''</button></div></div>`;''')

    # ── 끌어서 이동(v38 pw-free) 대상: 상자 · 머리 선택자를 ds 구조로
    rep("{r:'#rv-ov',b:'.rv-box',h:'.dc-top'},", "{r:'#rv-ov',b:'.ds-modal__root',h:'.ds-modal__header'},")
    rep("{r:'#td-pn',h:'.td-h'},{r:'#as-pn',h:'.td-h'},{r:'.src-pn',h:'.src-h'},",
        "{r:'#td-pn',h:'.ds-popover__header'},{r:'#as-pn',h:'.td-h'},{r:'.src-pn',h:'.ds-popover__header'},")
    rep("{r:'#dc-ov',b:'.dc-box',h:'.dc-top'},{r:'#lk-ov',b:'.lk-box',h:'.lk-top'},{r:'#df-ov',b:'.df-box',h:'.df-top'},",
        "{r:'#dc-ov',b:'.ds-viewer-modal__root',h:'.ds-viewer-modal__header'},{r:'#lk-ov',b:'.ds-modal__root',h:'.ds-modal__header'},{r:'#df-ov',b:'.ds-modal__root',h:'.ds-modal__header'},")
    rep("{r:'#modal,.pw-copy',b:'.modal-c',h:'.modal-h'},{r:'#scn',b:'.modal-c',h:'.modal-h'},",
        "{r:'#modal,.pw-copy',b:'.ds-modal__root',h:'.ds-modal__header'},{r:'#scn',b:'.ds-modal__root',h:'.ds-modal__header'},")
    rep("{r:'#hx-pop',b:'.hx-box',h:'.hx-top'},{r:'#swc',b:'.modal-c',h:'.modal-h',lock:true}];",
        "{r:'#hx-pop',b:'.ds-modal__root',h:'.ds-modal__header'},{r:'#swc',b:'.ds-modal__root',h:'.ds-modal__header',lock:true}];")

    # ── #mk-cs (케이스 ID 발급): Modal small
    rep('''<div class="modal mk-ia-dlg mk-cs" id="mk-cs" role="dialog" aria-modal="true" aria-labelledby="mk-cs-t" hidden><div class="modal-c">'
        + `<div class="modal-h"><b id="mk-cs-t">케이스 ID 발급</b><button type="button" class="gbtn" data-cs="x" aria-label="케이스 ID 발급 창 닫기">${IC.x}</button></div>`
        + '<div class="mk-ia-dlg-b" id="mk-cs-b"></div><div class="modal-f"><button type="button" class="pill" data-cs="x">취소</button><button type="button" class="pill dark" data-cs="ok" id="mk-cs-ok" disabled>발급</button></div></div></div>');''',
        "<div class=\"sb-overlay modal mk-cs\" data-part=\"dim\" id=\"mk-cs\" hidden>'\n        + '" + modal(
            'modal', ' ds-modal--small', '<h2 class="ds-modal__title" id="mk-cs-t">케이스 ID 발급</h2>',
            close('modal', 'data-cs="x"', label='케이스 ID 발급 창 닫기'),
            '<div class="mk-ia-dlg-b" id="mk-cs-b"></div>',
            btn('취소', 'data-cs="x"', 'secondary') + btn('발급', 'data-cs="ok" id="mk-cs-ok" disabled', 'primary'),
            root_attrs='role="dialog" aria-modal="true" aria-labelledby="mk-cs-t"') + "</div>');")

    # ── #mk-imp (새 SB 만들기 › 스토리보드 가져오기 이름 확인): Modal small — 같은 묶음(케이스 ID 발급)과 같은 모양
    rep('''document.body.insertAdjacentHTML('beforeend', '<div class="modal mk-ia-dlg mk-imp" id="mk-imp" role="dialog" aria-modal="true" aria-labelledby="mk-imp-t" hidden><div class="modal-c"><div class="mk-ia-dlg-b">'
        + '<b id="mk-imp-t">스토리보드 가져오기</b><p>새로 만들 스토리보드의 이름을 확인하거나 변경하세요.</p><input class="mk-in" id="mk-imp-n" maxlength="200" placeholder="스토리보드 이름" aria-label="스토리보드 이름" autocomplete="off"></div>'
        + '<div class="modal-f"><button type="button" class="pill" data-imp="x">취소</button><button type="button" class="pill dark" data-imp="ok" id="mk-imp-ok">가져오기</button></div></div></div>');''',
        "document.body.insertAdjacentHTML('beforeend', '<div class=\"sb-overlay modal mk-imp\" data-part=\"dim\" id=\"mk-imp\" hidden>" + modal(
            'modal', ' ds-modal--small', '<h2 class="ds-modal__title" id="mk-imp-t">스토리보드 가져오기</h2>',
            close('modal', 'data-imp="x"', label='스토리보드 가져오기 창 닫기'),
            '<div class="mk-ia-dlg-b"><p id="mk-imp-d">새로 만들 스토리보드의 이름을 확인하거나 변경하세요.</p><input class="mk-in" id="mk-imp-n" maxlength="200" placeholder="스토리보드 이름" aria-label="스토리보드 이름" autocomplete="off"></div>',
            btn('취소', 'data-imp="x"', 'secondary') + btn('가져오기', 'data-imp="ok" id="mk-imp-ok"', 'primary'),
            root_attrs='role="dialog" aria-modal="true" aria-labelledby="mk-imp-t" aria-describedby="mk-imp-d"') + "</div>');")

    # ── #mk-ia-del (폴더 삭제 · 미분류로 옮기기 확인): Dialog 360 · 삭제는 Danger
    rep('''<div class="modal mk-ia-dlg" id="mk-ia-del" role="alertdialog" aria-modal="true" aria-labelledby="mk-ia-del-t" hidden><div class="modal-c"><div class="mk-ia-dlg-b" id="mk-ia-del-b"></div>'
        + '<div class="modal-f"><button type="button" class="pill" data-ia-del="x">취소</button><button type="button" class="pill dark" data-ia-del="ok" id="mk-ia-del-ok"></button></div></div></div>');''',
        '''<div class="sb-overlay modal" data-part="dim" id="mk-ia-del" hidden><div class="ds-dialog__root" role="alertdialog" aria-modal="true" aria-labelledby="mk-ia-del-t" aria-describedby="mk-ia-del-m">'
        + '<div class="ds-dialog__contents"><div class="ds-dialog__header"><h2 class="ds-dialog__title" id="mk-ia-del-t"></h2>'''
        + close('dialog', 'data-ia-del="x"') + '''</div><p class="ds-dialog__message" id="mk-ia-del-m"></p></div>'
        + '<div class="ds-dialog__actions"><button type="button" class="ds-button__root ds-button--square ds-button--base ds-button--xlarge ds-dialog__secondaryAction" data-ia-del="x"><span class="ds-button__label">취소</span>''' + dsm.FOCUS + '''</button>'
        + '<button type="button" class="ds-button__root ds-button--square ds-button--primary ds-button--xlarge ds-dialog__primaryAction" data-ia-del="ok" id="mk-ia-del-ok"><span class="ds-button__label"></span>''' + dsm.FOCUS + '''</button></div></div></div>');''')
    rep('''$('mk-ia-del-b').innerHTML = `<b id="mk-ia-del-t">${h(k ? `"${lb}" 폴더를 미분류로 옮길까요?` : `"${lb}" 폴더를 삭제할까요?`)}</b><p>${h(k ? '삭제되지 않고 그대로 "미분류" 폴더의 하위 폴더로 옮겨져요. 안의 구조와 화면은 그대로 유지돼요.' : '삭제하면 되돌릴 수 없어요.')}</p>`;
    const ok = $('mk-ia-del-ok'); ok.textContent = k ? '미분류로 옮기기' : '삭제'; ok.classList.toggle('mk-neg', !k);''',
        '''$('mk-ia-del-t').textContent = k ? `"${lb}" 폴더를 미분류로 옮길까요?` : `"${lb}" 폴더를 삭제할까요?`;
    $('mk-ia-del-m').textContent = k ? '삭제되지 않고 그대로 "미분류" 폴더의 하위 폴더로 옮겨져요. 안의 구조와 화면은 그대로 유지돼요.' : '삭제하면 되돌릴 수 없어요.';
    const ok = $('mk-ia-del-ok'); ok.querySelector('.ds-button__label').textContent = k ? '미분류로 옮기기' : '삭제';
    ok.classList.toggle('ds-button--danger', !k); ok.classList.toggle('ds-button--primary', !!k);''')

    # ── #td-pn (내 할 일): Popover
    rep('''<div class="td-pn" id="td-pn" role="dialog" aria-label="내 할 일" hidden></div>''',
        '''<div class="ds-popover__root sb-pop td-pn" id="td-pn" role="dialog" aria-labelledby="td-t" hidden></div>''')
    rep('''p.innerHTML=`<div class="td-h"><b>내 할 일</b><span>${me.length}건</span><button type="button" class="src-x" data-act="td-close" aria-label="닫기">×</button></div>`+''',
        '''p.innerHTML=`<div class="ds-popover__contents"><div class="ds-popover__header"><h3 class="ds-popover__title" id="td-t">내 할 일 <span class="sb-count">${me.length}건</span></h3>'''
        + close('popover', 'data-act="td-close"', 'small') + '''</div><div class="ds-popover__content">`+''')
    i = s_[0].find('id="td-t">내 할 일')
    j = s_[0].find("'<p class=\"td-e\">확인 대기 없음</p>'}`;", i)
    assert j > 0
    s_[0] = s_[0][:j] + "'<p class=\"td-e\">확인 대기 없음</p>'}</div></div>`;" + s_[0][j + len("'<p class=\"td-e\">확인 대기 없음</p>'}`;"):]
    rep('''const f=p.querySelector('[data-act="td-go"],.src-x');''', '''const f=p.querySelector('[data-act="td-go"],[data-act="td-close"]');''')

    # ── .src-pn (출처 원문): Popover
    rep('''<aside class="src-pn" id="src-pn" role="dialog" aria-modal="false" aria-labelledby="src-t" hidden></aside>''',
        '''<div class="ds-popover__root sb-pop src-pn" id="src-pn" role="dialog" aria-modal="false" aria-labelledby="src-t" hidden></div>''')  # React Popover 뿌리는 div
    rep('''p.innerHTML=`<div class="src-h"><div><span class="src-g">${esc(x.grp)} 원문</span><b id="src-t">${esc(x.id)} ${esc(x.title)}</b></div><button type="button" class="src-x" data-act="src-close" aria-label="닫기">×</button></div>`+''',
        '''p.innerHTML=`<div class="ds-popover__contents"><div class="ds-popover__header"><h3 class="ds-popover__title" id="src-t"><span class="src-g">${esc(x.grp)} 원문</span> ${esc(x.id)} ${esc(x.title)}</h3>'''
        + close('popover', 'data-act="src-close"', 'small') + '''</div><div class="ds-popover__content">`+''')
    rep('''  '<p class="src-note">시연용 예시 입력 자료 기준 원문</p>';p.hidden=false;p.querySelector('.src-x').focus();}''',
        '''  '<p class="src-note">시연용 예시 입력 자료 기준 원문</p></div></div>';p.hidden=false;p.querySelector('[data-act="src-close"]').focus();}''')

    # ── #acc64-p (계정 정보): Popover
    rep('''<div class="acc64-p" id="acc64-p" role="dialog" aria-label="계정 정보" hidden></div>''',
        '''<div class="ds-popover__root sb-pop acc64-p" id="acc64-p" role="dialog" aria-label="계정 정보" hidden></div>''')
    rep('''    p.innerHTML = `<div class="acc64-h">''', '''    p.innerHTML = `<div class="ds-popover__contents"><div class="ds-popover__header"><h3 class="ds-popover__title">계정 정보</h3></div><div class="ds-popover__content"><div class="acc64-h">''')
    rep('''      <div class="acts"><button type="button" class="pill sm" data-acc64="switch">계정 전환(시연용)</button></div></div>
      <p>SSO 로그인 때 시스템이 가져오는 계정 정보 · 시연용 예시 값</p>`;''',
        '''</div>
      <p>SSO 로그인 때 시스템이 가져오는 계정 정보 · 시연용 예시 값</p></div></div>`;''')  # 계정 전환 버튼은 이후 레이어에서 숨김(display:none) → showFooter=false
    # 시안 4 자동 저장 칸: Popover 뿌리 대신 내용 칸(ds-popover__content) 안에 붙임 · 열기 전(내용 칸 없음)에는 붙이지 않음
    rep('''    if (!pn || !ab) return;
    var sec = pn.querySelector('.s4-as');''', '''    var ct = pn && pn.querySelector('.ds-popover__content');
    if (!pn || !ab || !ct) return;
    var sec = pn.querySelector('.s4-as');''')
    rep('''      pn.appendChild(sec);
      sec.querySelector('.s4-as-b')''', '''      ct.appendChild(sec);
      sec.querySelector('.s4-as-b')''')
    # ── #toast (짧은 안내): DS Toast default. 글자는 message 칸에만 넣음(뿌리 textContent를 바꾸면 구조가 깨짐)
    rep('<div class="toast" id="toast" role="status" hidden></div>',
        '<div role="status" data-part="toast" id="toast" hidden class="ds-toast__root ds-toast--default toast"><span data-part="message"></span></div>')
    rep("function toast(t){const el=$('#toast');el.textContent=t;", "function toast(t){const el=$('#toast');el.querySelector('[data-part=\"message\"]').textContent=t;")
    rep("const toast = t => { const el = document.getElementById('toast'); if (!el) return; el.textContent = t;",
        "const toast = t => { const el = document.getElementById('toast'); if (!el) return; el.querySelector('[data-part=\"message\"]').textContent = t;")
    print('replacements', n_total[0], file=sys.stderr)
    return rename_preview(s_[0])


# 댓글: '미리보기' 명칭을 'SB 화면'으로 통일. 업무자료 · 기획 문서 · 파일 원문 미리보기(SB가 아닌 자료 보기)는 그대로 둔다.
KEEP = ["\\'미리보기\\' → 자료 미리보기", '자료 미리보기', '원문 미리보기', '이전 버전 미리보기', '기획 문서 미리보기',
        'data-mk-pv="${m.id}">미리보기', "btn('f-pv', '미리보기'", "btn('f-old', '미리보기'", '펼쳐서 미리보기·']
NAMED = [('미리보기/수정', 'SB 화면/수정'), ('미리보기로 확인', 'SB 화면으로 확인'), ('SB 미리보기', 'SB 화면'), ('미리보기', 'SB 화면')]
def rename_preview(s):
    hold = []
    for i, k in enumerate(KEEP):
        assert k in s, k
        s = s.replace(k, '\x00%d\x00' % i)
    for a, b in NAMED:
        s = s.replace(a, b)
    for i, k in enumerate(KEEP):
        s = s.replace('\x00%d\x00' % i, k)
    s = s.replace('SB SB 화면', 'SB 화면')
    return s


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    open(out, 'w').write(run(open(src).read()))
