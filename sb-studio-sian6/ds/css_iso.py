# 시안 화면 CSS(시안 5 본체의 <style> 묶음)가 DS 부품의 모양을 바꾸지 못하게 하는 빌드 변환.
# 규칙마다 선언을 둘로 나눔:
#   배치(위치 · 바깥 여백 · flex 자리 · 비율 폭 · 숨김 · 움직임) → 원래 선택자 그대로 (DS 부품에도 적용: React에서 style/className으로 자리 잡는 것과 같음)
#   모양(색 · 글자 · 테두리 · 모서리 · 안 여백 · 크기 · 그림자 …)   → 선택자 끝에 :where(:not(DS 부품)) 를 붙여 DS 부품은 빠짐
# :where()는 우선순위(specificity)를 바꾸지 않으므로 시안 화면 요소끼리의 겹침 순서는 그대로다.
# DS 부품 = ds- 클래스가 있는 요소 · Dim(data-part="dim") · 잎 컴포넌트(Button · Tabs · Checkbox …) 안의 모든 요소
import re

LEAF = ['button', 'snackbar', 'tabs', 'checkbox', 'radio', 'switch', 'text-field', 'search-field', 'text-area', 'password-field', 'filter-chip', 'tag', 'badge', 'tooltip', 'toast', 'select', 'date-field', 'date-picker', 'calendar']
_IN = ':is(' + ','.join('.ds-%s__root' % x for x in LEAF) + ') *'
# 모양 선언이 빠지는 곳: ds- 클래스가 있는 요소 · Dim · 잎 컴포넌트 안 모든 요소
LOOK_EXC = ':where(:not([class^="ds-"],[class*=" ds-"],[data-part="dim"],%s))' % _IN
# 배치 선언도 빠지는 곳: 컴포넌트 뿌리(ds-*__root · Dim)가 아닌 DS 부품 · 잎 컴포넌트 안 모든 요소 → 배치는 뿌리에만
PLACE_EXC = ':where(:not(:is([class^="ds-"],[class*=" ds-"]):not([class*="__root"]),%s))' % _IN
# DS 컴포넌트 뿌리만(잎 컴포넌트 안 제외)
ROOT_ONLY = ':where([class*="__root"]:is([class^="ds-"],[class*=" ds-"]):not(%s))' % _IN

PLACE = {'position', 'top', 'right', 'bottom', 'left', 'inset', 'inset-block', 'inset-inline', 'z-index',
         'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left', 'margin-block', 'margin-inline', 'margin-inline-start', 'margin-inline-end',
         'flex', 'flex-grow', 'flex-shrink', 'flex-basis', 'align-self', 'justify-self', 'order', 'grid-area', 'grid-column', 'grid-row',
         'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end', 'place-self',
         'visibility', 'transform', 'translate', 'rotate', 'scale', 'transform-origin',
         'pointer-events', 'will-change', 'contain', 'scroll-margin', 'scroll-margin-top', 'isolation', 'touch-action', 'max-height', 'overscroll-behavior'}
# 폭은 비율 · 자동 값만 배치로 본다(고정 폭은 부품 크기 = 모양). display는 none(숨김)만 배치
FLUID = re.compile(r'^(auto|100%|fit-content|max-content|min-content|stretch|-webkit-fill-available|\d+(\.\d+)?%|calc\(100%[^;]*\))(\s*!important)?$', re.I)
TOKEN_NAMES = set()  # DS 토큰 이름(빌드가 채움): 시안이 다시 선언하면 보고
TOKEN_HITS = []


def _split_top(s, sep):
    out, cur, d, q = [], '', 0, None
    for ch in s:
        if q:
            cur += ch
            if ch == q:
                q = None
            continue
        if ch in '"\'':
            q = ch
        elif ch in '([':
            d += 1
        elif ch in ')]':
            d -= 1
        if ch == sep and d == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    out.append(cur)
    return out


PSEUDO_EL = re.compile(r'(::?(?:before|after|placeholder|marker|selection|first-line|first-letter|backdrop|-webkit-[a-z-]+)(?:\([^)]*\))?)+\s*$', re.I)


def _iso_sel(sel, exc):
    s = sel.rstrip()
    m = PSEUDO_EL.search(s)
    if m:
        return s[:m.start()] + exc + s[m.start():]
    return s + exc


def _place(prop, val):
    p = prop.strip().lower()
    if p in PLACE:
        return True
    if p == 'display':
        return val.strip().lower().replace('!important', '').strip() == 'none'
    if p in ('width', 'max-width'):
        return bool(FLUID.match(val.strip()))
    return False


def _rule(sel, body):
    decls = [d for d in _split_top(body, ';') if d.strip()]
    var, pl, lk = [], [], []
    for d in decls:
        if ':' not in d:
            lk.append(d)
            continue
        k, v = d.split(':', 1)
        if k.strip().startswith('--'):
            var.append(d)  # 변수: 그대로(DS 토큰 이름이면 기록)
            if k.strip() in TOKEN_NAMES:
                TOKEN_HITS.append((sel.strip()[:80], k.strip()))
        elif _place(k, v):
            pl.append(d)
        else:
            lk.append(d)
    sels = _split_top(sel, ',')
    if all(PSEUDO_EL.search(x.rstrip()) for x in sels):  # ::before · ::after 같은 덧그림은 전부 모양
        lk, pl = pl + lk, []
    out = ''
    if var:
        out += sel + '{' + ';'.join(var) + '}'
    if pl:
        out += ','.join(_iso_sel(x, PLACE_EXC) for x in sels) + '{' + ';'.join(pl) + '}'
    if lk:
        out += ','.join(_iso_sel(x, LOOK_EXC) for x in sels) + '{' + ';'.join(lk) + '}'
        # 보이기(display: none 아닌 값)는 DS 뿌리에서 'DS 값으로 되돌리기'(revert-layer): 시안의 숨김 규칙을 풀어 주는 규칙이 DS 뿌리에도 같은 조건으로 걸리게
        shows = [d for d in lk if ':' in d and d.split(':', 1)[0].strip().lower() == 'display']
        if shows and not all(PSEUDO_EL.search(x.rstrip()) for x in sels):
            imp = ' !important' if any('!important' in d for d in shows) else ''
            out += ','.join(_iso_sel(x, ROOT_ONLY) for x in sels if not PSEUDO_EL.search(x.rstrip())) + '{display:revert-layer' + imp + '}'
    return out


def iso_css(css):
    """CSS 글 하나를 변환. 주석은 남김. @media · @supports · @layer · @container 안은 다시 돌고, @font-face · @keyframes · @page는 그대로"""
    out, i, n = [], 0, len(css)
    while i < n:
        if css.startswith('/*', i):
            j = css.find('*/', i + 2)
            j = n if j < 0 else j + 2
            out.append(css[i:j])
            i = j
            continue
        if css[i].isspace():
            out.append(css[i])
            i += 1
            continue
        # 다음 { 또는 ; (문자열 · 괄호 안 제외)
        j, d, q = i, 0, None
        while j < n:
            ch = css[j]
            if q:
                if ch == '\\':
                    j += 2
                    continue
                if ch == q:
                    q = None
            elif css.startswith('/*', j):
                k = css.find('*/', j + 2)
                j = n if k < 0 else k + 2
                continue
            elif ch in '"\'':
                q = ch
            elif ch == '(':
                d += 1
            elif ch == ')':
                d -= 1
            elif d == 0 and ch in '{;}':
                break
            j += 1
        if j >= n:
            out.append(css[i:])
            break
        head = css[i:j]
        if css[j] == ';' or css[j] == '}':  # @import · @charset 같은 문장, 또는 짝 없는 }
            out.append(css[i:j + 1])
            i = j + 1
            continue
        # 블록 끝 찾기
        k, d, q = j + 1, 1, None
        while k < n and d:
            ch = css[k]
            if q:
                if ch == '\\':
                    k += 2
                    continue
                if ch == q:
                    q = None
            elif css.startswith('/*', k):
                e = css.find('*/', k + 2)
                k = n if e < 0 else e + 2
                continue
            elif ch in '"\'':
                q = ch
            elif ch == '{':
                d += 1
            elif ch == '}':
                d -= 1
            k += 1
        body = css[j + 1:k - 1]
        h = head.strip()
        if h.startswith('@'):
            kw = h[1:].split(None, 1)[0].lower() if len(h) > 1 else ''
            if kw in ('media', 'supports', 'layer', 'container', 'document', '-moz-document'):
                out.append(head + '{' + iso_css(body) + '}')
            else:
                out.append(css[i:k])
        else:
            # 앞쪽 주석은 남기고 선택자만 변환
            lead = re.match(r'^(\s*(?:/\*.*?\*/\s*)*)', head, re.S).group(1)
            sel = head[len(lead):].strip()
            out.append(lead + _rule(sel, body))
        i = k
    return ''.join(out)


def run(html, skip_ids=()):
    """HTML 안 <style> 묶음(스크립트 밖에 있는 것만)을 변환"""
    scripts = [(m.start(), m.end()) for m in re.finditer(r'<script\b[^>]*>.*?</script>', html, re.S)]
    inside = lambda p: any(a <= p < b for a, b in scripts)
    out, last, n = [], 0, 0
    for m in re.finditer(r'(<style\b([^>]*)>)(.*?)(</style>)', html, re.S):
        if inside(m.start()):
            continue
        attrs = m.group(2)
        idm = re.search(r'id="([^"]+)"', attrs)
        if idm and idm.group(1) in skip_ids:
            continue
        body = m.group(3)
        if '@font-face' in body[:200] and body.count('{') == body.count('@font-face'):
            continue  # 글꼴만 있는 묶음
        out.append(html[last:m.start(3)])
        out.append(iso_css(body))
        last = m.end(3)
        n += 1
    out.append(html[last:])
    return ''.join(out), n


if __name__ == '__main__':
    t = '.a{color:red;margin:0;display:flex}.m[hidden]{display:none}.b::before{content:"x"}@media (max-width:10px){.c .d{padding:0;position:absolute}}button,.x:hover{font:inherit;width:100%;height:20px}/*k*/.y>span{display:block}'
    print(iso_css(t))
