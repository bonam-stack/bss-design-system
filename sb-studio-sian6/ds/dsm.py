# DS 마크업 도우미(빌드 때 쓰는 Python 판). 포털 v2 React 컴포넌트가 그리는 DOM과 같은 구조 · 클래스 · data-part를 글자로 만든다.
# 같은 규칙의 브라우저 판 = ds/dsm.js (window.DSM). 둘 다 ds/t112.js가 React 렌더(harvest/out/rows.json)와 구조를 대조한다.
# 모양은 전부 ds/ds-components.css(React 인라인 스타일에서 생성)가 정한다. 여기에는 style 속성이 없다.
import re

from paths import V2  # 디자인 포털 v2 폴더(읽기만) — ds/paths.py
ICON_DIR = V2 + 'icons/svg/'
_cache = {}


def svg(name):
    """v2 아이콘 파일 그대로(크기만 100%로 · React Icon과 같음)"""
    if name not in _cache:
        raw = open(ICON_DIR + name + '.svg').read().strip().replace('\n', '')
        _cache[name] = re.sub(r'width="\d+" height="\d+"', 'width="100%" height="100%"', raw, 1)
    return _cache[name]


def icon(name):
    return '<span aria-hidden="true">' + svg(name) + '</span>'


FOCUS = '<span aria-hidden="true" data-part="focusRing" class="ds-button__focusring"></span>'


def _a(attrs):
    return (' ' + attrs.strip()) if attrs and attrs.strip() else ''


def button(label='', type='square', app='base', size='xlarge', attrs='', cls='', lead=None, trail=None, icon_name='line/search', aria=None, tag_extra=''):
    """Button. type: square · round · icon · iconPlain · text / app: primary · secondary · base · accent · danger
       square · round · text: label + (lead · trail 아이콘) / icon · iconPlain: aria(=aria-label) + icon_name"""
    k = {'iconPlain': 'icon-plain'}.get(type, type)
    mods = ' ds-button--' + k
    if type != 'iconPlain':
        mods += ' ds-button--' + app
    if type != 'text':
        mods += ' ds-button--' + size
    al = ' aria-label="%s"' % aria if aria and type in ('icon', 'iconPlain') else ''
    head = '<button type="button"%s class="ds-button__root%s%s"%s>' % (al, (' ' + cls.strip()) if cls.strip() else '', mods, _a(attrs))
    if type in ('icon', 'iconPlain'):
        return head + icon(icon_name) + FOCUS + '</button>'
    body = ''
    if lead:
        body += '<span class="ds-button__iconslot">' + icon(lead) + '</span>'
    lab = '<span class="ds-button__label">' + label + '</span>'
    body += ('<span>' + lab + '</span>') if type == 'text' else lab
    if trail:
        body += '<span class="ds-button__trailing">' + icon(trail) + '</span>'
    return head + body + FOCUS + '</button>'


def close(comp, attrs='', size='large', label='닫기'):
    """OverlayClose(Modal · Dialog · Popover · ViewerModal): <span class=ds-<comp>__close> + iconPlain"""
    return '<span class="ds-%s__close">' % comp + button(type='iconPlain', size=size, aria=label, attrs=attrs, icon_name='line/close') + '</span>'


def modal(size, title_html, content_html, leading_html='', actions_html='', close_html='', root_attrs='', root_cls='', footer=True, comp='modal'):
    """Modal(comp='modal', size small · medium · large) · ViewerModal(comp='viewer-modal', size=None)"""
    sz = (' ds-%s--%s' % (comp, size)) if size else ''
    body_cls = 'ds-viewer-modal__viewport' if comp == 'viewer-modal' else 'ds-modal__content'
    out = ('<div%s class="ds-%s__root%s%s">' % (_a(root_attrs), comp, sz, (' ' + root_cls.strip()) if root_cls.strip() else '')
           + '<div class="ds-%s__contents"><div class="ds-%s__header">%s%s</div>' % (comp, comp, title_html, close_html)
           + '<div class="%s">%s</div></div>' % (body_cls, content_html))
    if footer:
        out += '<div class="ds-%s__footer"><div>%s</div><div class="ds-%s__actions">%s</div></div>' % (comp, leading_html, comp, actions_html)
    return out + '</div>'


def title(comp, text, id_, tag='h2'):
    return '<%s id="%s" class="ds-%s__title">%s</%s>' % (tag, id_, comp, text, tag)


def dialog(title_id, title_text, msg_id, msg_html, sec_label, pri_label, sec_attrs='', pri_attrs='', close_attrs='', root_attrs='', pri_app='primary'):
    return ('<div%s class="ds-dialog__root"><div class="ds-dialog__contents"><div class="ds-dialog__header">' % _a(root_attrs)
            + title('dialog', title_text, title_id) + close('dialog', close_attrs)
            + '</div><p id="%s" class="ds-dialog__message">%s</p></div><div class="ds-dialog__actions">' % (msg_id, msg_html)
            + button(sec_label, 'square', 'base', 'xlarge', sec_attrs, 'ds-dialog__secondaryAction')
            + button(pri_label, 'square', pri_app, 'xlarge', pri_attrs, 'ds-dialog__primaryAction')
            + '</div></div>')


def popover(placement, title_html, content_html, close_html='', footer_html=None, root_attrs='', root_cls='', arrow=True):
    out = ('<div%s class="ds-popover__root ds-popover--%s%s">' % (_a(root_attrs), placement, (' ' + root_cls.strip()) if root_cls.strip() else '')
           + '<div class="ds-popover__contents"><div class="ds-popover__header">%s%s</div>' % (title_html, close_html)
           + '<div class="ds-popover__content">%s</div>' % content_html)
    if footer_html is not None:
        out += '<div class="ds-popover__footer">%s</div>' % footer_html
    out += '</div>'
    if arrow:
        out += '<span aria-hidden="true" class="ds-popover__arrow"></span>'
    return out + '</div>'


CLEAR = lambda: button(type='iconPlain', size='medium', aria='지우기', attrs='data-part="clearButton"', icon_name='filled/close-circle').replace('<button type="button" aria-label="지우기" class="ds-button__root ds-button--icon-plain ds-button--medium" data-part="clearButton">', '<button data-part="clearButton" type="button" aria-label="지우기" class="ds-button__root ds-button--icon-plain ds-button--medium">')


def field(kind='text', size='medium', importance='none', input_attrs='', placeholder='', value_attr=''):
    """TextField(kind=text) · SearchField(kind=search) · TextArea(kind=area). 값 유무는 placeholder=" " + :placeholder-shown이 판정.
       자리표시 글은 span[data-part=placeholder]가 보여 준다(입력 칸의 진짜 placeholder는 공백 한 칸)."""
    comp = {'text': 'text-field', 'search': 'search-field', 'area': 'text-area'}[kind]
    sz = '' if kind == 'area' else ' ds-%s--%s' % (comp, size)
    ia = _a(input_attrs)
    ph = '<span aria-hidden="true" data-part="placeholder">%s</span>' % placeholder
    if kind == 'area':
        inner = '<span><textarea%s data-part="inputText" placeholder=" ">%s</textarea>%s</span>' % (ia, value_attr, ph)
        inner += ('<button data-part="resizeHandle" tabindex="-1" aria-hidden="true" type="button" aria-label="크기 조절" class="ds-button__root ds-button--icon-plain ds-button--medium">'
                  + icon('line/drag-handle') + FOCUS + '</button>')
        box = '<div data-part="inputBox">' + inner + '</div>'
    else:
        typ = ' type="text" role="searchbox" enterKeyHint="search"' if kind == 'search' else ''
        inp = '<input%s%s data-part="inputText" placeholder=" "%s>' % (typ, ia, value_attr)
        sb = ''
        if kind == 'search':
            sb = ('<button data-part="searchButton" type="button" aria-label="검색" class="ds-button__root ds-button--icon-plain ds-button--medium">'
                  + icon('line/search') + FOCUS + '</button>')
        box = ('<div%s data-part="inputBox">' % (' role="search"' if kind == 'search' else '')) + sb + '<span>' + inp + ph + '</span>' + CLEAR().replace('</button>', '</button>') + '</div>'
    return '<div class="ds-%s__root%s ds-%s--%s"><div><div>%s</div></div></div>' % (comp, sz, comp, importance, box)


FR = '<span aria-hidden="true" data-part="focusRing"></span>'  # Checkbox · Radio · Tabs · FilterChip의 포커스 링(클래스 없음)


def checkbox(label, input_attrs='', size='medium', kind='checkbox'):
    """Checkbox · Radio(kind='radio'). 체크 표시 · 라디오 점은 늘 두고 CSS가 :checked로 보이고 숨김"""
    if kind == 'radio':
        mark = '<span class="ds-radio__radio"><span></span></span>'
        return ('<label data-part="radio" class="ds-radio__root ds-radio--%s"><input type="radio"%s>%s<span class="ds-radio__label">%s</span>%s</label>'
                % (size, _a(input_attrs), mark, label, FR))
    mark = '<span class="ds-checkbox__checkbox">' + icon('line/check-box') + '</span>'
    return ('<label class="ds-checkbox__root ds-checkbox--%s"><input type="checkbox"%s>%s<span class="ds-checkbox__label">%s</span>%s</label>'
            % (size, _a(input_attrs), mark, label, FR))


def tabs(items, type='underline', size='medium', attrs=''):
    """items: [(label_html, attrs, selected)] — 고른 탭은 data-part=indicator, 마지막 탭은 data-last"""
    out = '<div role="tablist" aria-orientation="horizontal"%s class="ds-tabs__root ds-tabs--%s ds-tabs--%s">' % (_a(attrs), type, size)
    n = len(items)
    for i, (lab, a, sel) in enumerate(items):
        out += ('<button type="button" role="tab" aria-selected="%s" tabindex="%s"%s%s%s><span data-part="label">%s</span>%s</button>'
                % ('true' if sel else 'false', '0' if sel else '-1', ' data-part="indicator"' if sel else '',
                   ' data-last="true"' if i == n - 1 and n > 1 else '', _a(a), lab, FR))
    return out + '</div>'


def filter_chip(label, pressed=False, size='medium', attrs=''):
    return ('<button type="button" data-part="root" aria-pressed="%s"%s class="ds-filter-chip__root ds-filter-chip--%s"><span data-part="label">%s</span>%s</button>'
            % ('true' if pressed else 'false', _a(attrs), size, label, FR))


def tag(label, type='basic', app='filled', tone='highlight', attrs=''):
    return '<span data-part="root"%s class="ds-tag__root ds-tag--%s ds-tag--%s ds-tag--%s"><span data-part="label">%s</span></span>' % (_a(attrs), type, app, tone, label)


def tooltip(text, placement='bottom', align='center', state='default', attrs=''):
    return ('<div role="tooltip"%s class="ds-tooltip__root ds-tooltip--%s ds-tooltip--%s ds-tooltip--%s"><span class="ds-tooltip__body">%s</span><span aria-hidden="true" class="ds-tooltip__arrow"></span></div>'
            % (_a(attrs), state, placement, align, text))


def toast(message, status='default', attrs=''):
    return '<div role="status" data-part="toast"%s class="ds-toast__root ds-toast--%s"><span data-part="message">%s</span></div>' % (_a(attrs), status, message)


def snackbar(title, action_label, action_attrs='', close_attrs=None, attrs=''):
    """Snackbar(처리 현황 없음): 제목 + 후속 버튼(round base large) + 닫기(선택)"""
    if action_label is None:  # 후속 영역 없음(React showAction=false)
        return ('<div role="status" data-part="snackbar"%s class="ds-snackbar__root"><div data-part="contentGroup"><span data-part="title">%s</span></div></div>' % (_a(attrs), title))
    act = button(action_label, 'round', 'base', 'large', action_attrs)
    if close_attrs is not None:
        act += '<span data-part="closeBox">' + button(type='iconPlain', size='medium', aria='닫기', attrs=close_attrs, icon_name='line/close') + '</span>'
    return ('<div role="status" data-part="snackbar"%s class="ds-snackbar__root"><div data-part="contentGroup"><span data-part="title">%s</span></div><div data-part="actionGroup">%s</div></div>'
            % (_a(attrs), title, act))


def badge(label, tone='highlight', attrs='', cls=''):
    """Badge basic"""
    return '<span data-part="root"%s class="ds-badge__root ds-badge--basic ds-badge--%s%s"><span data-part="label">%s</span></span>' % (_a(attrs), tone, (' ' + cls) if cls else '', label)
