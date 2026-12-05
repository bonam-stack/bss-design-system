# 원문 위치를 남기는 CSS 훑개(주석 · 문자열 · 괄호 안전) — 글자를 그대로 두고 필요한 곳만 고치려고 씀
from cssp import strip_comments

def _skip_str(t, i, n):
    q = t[i]; j = i + 1
    while j < n and t[j] != q:
        j += 2 if t[j] == '\\' else 1
    return j + 1

def _skip_cmt(t, i, n):
    j = t.find('*/', i + 2)
    return n if j < 0 or j >= n else j + 2

def _ws(t, i, n):
    while i < n:
        if t[i] in ' \t\r\n': i += 1
        elif t.startswith('/*', i): i = _skip_cmt(t, i, n)
        else: break
    return i

def _head_end(t, i, n):
    while i < n:
        c = t[i]
        if c in '"\'': i = _skip_str(t, i, n); continue
        if t.startswith('/*', i): i = _skip_cmt(t, i, n); continue
        if c == '(':
            d = 1; i += 1
            while i < n and d:
                if t[i] in '"\'': i = _skip_str(t, i, n); continue
                if t[i] == '(': d += 1
                elif t[i] == ')': d -= 1
                i += 1
            continue
        if c in '{;}': return i
        i += 1
    return n

def _brace(t, i, n):
    d = 0
    while i < n:
        c = t[i]
        if c in '"\'': i = _skip_str(t, i, n); continue
        if t.startswith('/*', i): i = _skip_cmt(t, i, n); continue
        if c == '{': d += 1
        elif c == '}':
            d -= 1
            if d == 0: return i
        i += 1
    return n - 1

CONT = ('@media', '@supports', '@layer', '@container', '@scope', '@document')

def scan(t, a=0, b=None):
    """[{k: rule|at|stmt, hs: 머리 시작, o: '{', c: '}', head: 주석 뺀 머리, kids}]"""
    n = len(t) if b is None else b
    out, i = [], a
    while True:
        i = _ws(t, i, n)
        if i >= n: break
        if t[i] in ';}': i += 1; continue
        j = _head_end(t, i, n)
        head = strip_comments(t[i:j]).strip()
        if j >= n or t[j] in ';}':
            out.append({'k': 'stmt', 'hs': i, 'e': min(j + 1, n), 'head': head}); i = j + 1; continue
        e = _brace(t, j, n)
        nd = {'k': 'at' if head.startswith('@') else 'rule', 'hs': i, 'o': j, 'c': e, 'head': head}
        name = head.split()[0].lower() if head.startswith('@') and head.split() else ''
        if name in CONT or name.endswith('keyframes'):
            nd['kids'] = scan(t, j + 1, e)
        out.append(nd); i = e + 1
    return out

def dscan(t, a, b):
    """본문 t[a:b] 선언 → [(s, e, semi, prop, vs, ve)] · s=선언 시작 · e=값 끝 · semi=';' 뒤"""
    res, i = [], a
    while i < b:
        i = _ws(t, i, b)
        if i >= b: break
        s, d, colon = i, 0, -1
        while i < b:
            c = t[i]
            if c in '"\'': i = _skip_str(t, i, b); continue
            if t.startswith('/*', i): i = _skip_cmt(t, i, b); continue
            if c in '([': d += 1
            elif c in ')]': d -= 1
            elif c == ':' and colon < 0 and d == 0: colon = i
            elif c == ';' and d == 0: break
            elif c == '{' and d == 0: raise ValueError('nested rule at %d: %r' % (i, t[s:i + 40]))
            i += 1
        e = i; semi = i + 1 if i < b else i
        if colon > 0:
            res.append((s, e, semi, strip_comments(t[s:colon]).strip(), colon + 1, e))
        i = semi
    return res

def walk(nodes, ctx=()):
    for nd in nodes:
        yield ctx, nd
        if nd.get('kids') is not None:
            yield from walk(nd['kids'], ctx + (nd['head'],))

def apply(t, edits):
    """edits [(s, e, new)] 겹치지 않게 뒤에서부터"""
    for s, e, new in sorted(edits, key=lambda x: -x[0]):
        t = t[:s] + new + t[e:]
    return t
